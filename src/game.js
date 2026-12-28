// Deterministic game rules. All positions are in a 1600 × 900 logical viewport.
(function (root) {
  'use strict';
  const W = 18, H = 14, CELL = 42, LEFT = 88, TOP = 136;
  const id = (x,y) => y*W+x;
  const valid = (x,y) => Number.isInteger(x) && Number.isInteger(y) && x>=0 && y>=0 && x<W && y<H;
  const point = i => [LEFT+(i%W+.5)*CELL, TOP+(Math.floor(i/W)+.5)*CELL];
  const cellAt = (x,y) => [Math.floor((x-LEFT)/CELL),Math.floor((y-TOP)/CELL)];
  // Inclusive buildable columns, traced row by row from the three backgrounds.
  // Everything outside each span is open to the edge flood, never a free wall.
  const maps = [
    {art:'green', name:'Янтарная бухта', level:'Легко', waves:4, seconds:36, bossHp:10,
      outline:[[2,3],[10,3],[10,11],[2,11]],
      home:[6,7], towers:[[12,7],[6,1]], holes:[[10,6],[10,7]],
      shore:[[1,14],[1,13],[0,13],[0,15],[0,16],[0,15],[0,14],
             [0,14],[0,15],[0,16],[0,15],[0,14],[1,13],[1,13]],
      hint:'Спокойное море и попутный ветер.'},
    {art:'ice', name:'Остров Инея', level:'Средне', waves:5, seconds:29, bossHp:14,
      outline:[[4,2],[10,2],[10,3],[12,3],[12,8],[10,8],[10,9],[4,9]],
      home:[8,6], towers:[[2,5],[7,11]], holes:[[6,2],[7,2],[4,5],[4,6]],
      shore:[[2,12],[2,13],[2,13],[1,13],[0,14],[0,13],[0,13],
             [1,13],[2,13],[2,12],[3,12],[4,11],[4,9],[7,9]],
      hint:'Мороз замедляет перезарядку на 15%.'},
    {art:'lava', name:'Пепельный залив', level:'Сложно', waves:6, seconds:24, bossHp:18,
      outline:[[0,3],[2,3],[2,1],[6,1],[6,3],[4,3],[4,10],[6,10],[6,12],[2,12],[2,10],[0,10]],
      home:[2,6], towers:[[8,1],[8,12]], holes:[[3,1],[4,1],[4,5],[4,6],[2,11],[2,12]],
      shore:[[4,17],[0,10],[0,9],[0,6],[0,5],[0,5],[0,4],
             [0,4],[0,5],[0,5],[0,6],[0,9],[1,10],[2,11]],
      hint:'Флот стреляет на 20% чаще.'}
  ];
  function land(mapIndex,x,y) {
    if(!valid(x,y))return false;
    const span=maps[mapIndex]?.shore?.[y];
    return !!span && x>=span[0] && x<=span[1];
  }
  const upgrades = [
    {key:'speed', name:'Быстрый фитиль', icon:'fire', text:'Пушки перезаряжаются на 18% быстрее.'},
    {key:'storm', name:'Грозовой глаз', icon:'bolt', text:'Ещё один удар молнии в каждой волне.'},
    {key:'stone', name:'Артель каменщиков', icon:'wall', text:'Ещё 6 секунд на ремонт и 3 секции стены.'},
    {key:'ball', name:'Калёные ядра', icon:'target', text:'Каждое третье ядро наносит двойной урон.'},
    {key:'heart', name:'Светоч', icon:'heart', text:'Маяк восстанавливает 2 жизни. Предел растёт на 1.'},
    {key:'gun', name:'Пушечный двор', icon:'cannon', text:'Ещё одна пушка без захвата башни.'}
  ];
  const pieces = [[[0,0],[0,1]],[[0,0],[1,0],[0,1]],[[0,0],[1,0],[2,0],[-1,0]],[[0,0]]];
  const ships = [
    {hp:2, size:111, speed:64, period:7.5, value:100},
    {hp:4, size:139, speed:40, period:6.2, value:180},
    {hp:10,size:195, speed:25, period:4.9, value:500}
  ];
  const directions = [[1,0],[-1,0],[0,1],[0,-1]];

  // Label components twice. Water reaches open land from every outer edge.
  // A sealed component also needs its own beacon or watchtower to power guns.
  function territory(walls, forts) {
    const zone = Array(W*H).fill(0);
    function flood(start, tag) {
      if (zone[start] || walls[start]) return;
      const queue=[start];
      zone[start]=tag;
      for (let p=0;p<queue.length;p++) {
        const i=queue[p], x=i%W, y=Math.floor(i/W);
        for (const [dx,dy] of directions) {
          const j=id(x+dx,y+dy);
          if(valid(x+dx,y+dy) && !zone[j] && !walls[j]) {
            queue.push(j); zone[j]=tag;
          }
        }
      }
    }
    for(let x=0;x<W;x++){flood(id(x,0),-1);flood(id(x,H-1),-1);}
    for(let y=0;y<H;y++){flood(id(0,y),-1);flood(id(W-1,y),-1);}
    forts.forEach(i=>flood(i,1));
    return zone;
  }

  class Siege {
    constructor(index=0, seed=Date.now()) {
      this.map=index;
      this.seed=seed>>>0;
      const m=maps[index];
      this.forts=[m.home,...m.towers].map(([x,y])=>id(x,y));
      this.wave=1;
      this.hp=this.maxHp=3;
      this.score=this.kills=this.shotsFired=0;
      this.perks=Object.fromEntries(upgrades.map(u=>[u.key,0]));
      this.walls=Array(W*H).fill(0);
      this.ruins=Array(W*H).fill(0);
      m.outline.forEach(([x,y],k)=>{
        const [a,b]=m.outline[(k+1)%m.outline.length];
        const dx=Math.sign(a-x),dy=Math.sign(b-y);
        for(let d=0;d<Math.abs(a-x)+Math.abs(b-y);d++)this.walls[id(x+dx*d,y+dy*d)]=1;
      });
      for(const [x,y] of m.holes){this.walls[id(x,y)]=0;this.ruins[id(x,y)]=1;}
      this.guns=[];
      this.events=[];
      this.beginBuild();
    }
    random() {
      this.seed=(1664525*this.seed+1013904223)>>>0;
      return this.seed/4294967296;
    }
    get config(){return maps[this.map];}
    get secure(){return this.zone[this.forts[0]]===1;}
    get towers(){return this.forts.slice(1).filter(i=>this.zone[i]===1).length;}
    get capacity(){return 3+this.towers+this.perks.gun;}
    get active(){return this.guns.filter(g=>this.zone[g.i]===1).slice(0,this.capacity);}
    get spare(){return this.capacity-this.active.length;}
    event(name,x,y,data) {this.events.push({name,x,y,data});}
    scan(){this.zone=territory(this.walls,this.forts);}
    beginBuild() {
      this.phase='build';
      this.scan();
      // Recover orphaned guns into inventory. A veteran can re-deploy them.
      this.guns=this.active;
      this.guns.forEach(g=>g.cool=0);
      this.piece=0;
      this.rot=0;
      this.stock=22+3*this.perks.stone;
      this.history=[];
      this.timer=this.config.seconds+6*this.perks.stone;
      this.limit=this.timer;
      this.started=this.wave!==1;
      this.bolts=1+this.perks.storm;
      this.projectiles=[];
      this.fleet=this.makeFleet();
      this.shootDelay=0;
      this.elapsed=0;
      this.resolving=0;
    }
    makeFleet() {
      const final=this.wave===this.config.waves;
      const count=Math.min(8,2+this.wave+this.map);
      const order=[0,3,1,4,2,5,6,7].filter(i=>i<count);
      return order.map((lane,j)=>{
        const kind=final && j===1 ? 2 : (j < Math.floor((this.wave+this.map)/2) + (final?1:0) ? 1 : 0);
        const spec=ships[kind];
        let y=218+423*lane/(count-1);
        let target=983+((lane+1)%2)*263+this.random()*35;
        let x=target+156+this.random()*52;
        // A curved line off the island. In the gulf the vanguard sails
        // between the two capes while the rear guard protects its mouth.
        if(this.map===1){
          target-=95+60*Math.abs(lane/(count-1)-.5);
          x=target+160+this.random()*48;
        } else if(this.map===2) {
          const formations=[[1320,1170,205],[1070,750,302],[1430,1240,405],
            [845,570,425],[1170,820,551],[1435,1270,632],[1125,952,430],[1445,1360,299]];
          [x,target,y]=formations[lane];
          x+=this.random()*18;
        }
        const hp=kind===2?this.config.bossHp:spec.hp;
        return {kind,uid:j+1,x,y,y0:y,target,hp,max:hp,flash:0,
          delay:2+this.random()*2+j*.25,offset:this.random()*6,wind:1+this.random()*.26};
      });
    }
    select(n){if(this.phase==='build' && pieces[n]){this.piece=n; this.rot=0;}}
    rotate() {if(this.phase==='build'){this.rot=(this.rot+1)%4;this.event('rotate');}}
    preview(x,y) {
      const cells=pieces[this.piece].map(([dx,dy])=>{
        for(let k=0;k<this.rot;k++) [dx,dy]=[-dy,dx];
        return [x+dx,y+dy];
      });
      const ids=cells.map(([a,b])=>id(a,b));
      const add=ids.filter(i=>!this.walls[i]);
      let error='';
      if(cells.some(([a,b])=>!valid(a,b))) error='Стройте внутри сетки';
      else if(cells.some(([a,b])=>!land(this.map,a,b))) error='Выберите ровный участок суши';
      else if(ids.some(i=>this.forts.includes(i)||this.guns.some(g=>g.i===i))) error='Место занято';
      else if(!add.length) error='Стена уже стоит';
      else if(add.length>this.stock) error='Не хватает камня';
      return {cells,add,error};
    }
    build(x,y) {
      if(this.phase!=='build')return;
      const {add,error}=this.preview(x,y);
      if(error)return error;
      const before=this.secure, towers=this.towers;
      this.history.push(add.map(i=>[i,this.ruins[i]]));
      add.forEach(i=>{this.walls[i]=1;this.ruins[i]=0;});
      this.stock-=add.length;
      this.started=true;
      this.scan();
      this.event('place',...point(add[0]));
      if(!before && this.secure)this.event('repair',...point(this.forts[0]),'Маяк защищён');
      if(towers<this.towers)this.event('repair',...point(add[0]),'+1 пушка');
      return '';
    }
    undo(){
      if(this.phase==='build' && this.history.length) {
        const change=this.history.pop();
        change.forEach(([i,r])=>{this.walls[i]=0;this.ruins[i]=r;});
        this.stock+=change.length;
        this.scan();
      } else if(this.phase==='arm' && this.history.length) {
        this.history.pop();
        this.guns.pop();
      }
    }
    arm(){
      if(this.phase!=='build'||!this.secure)return;
      this.guns=this.active;
      this.history=[];
      this.phase='arm';
      this.timer=this.limit=0;
      this.event('coin');
    }
    canMount(i){return this.zone[i]===1 && land(this.map,i%W,Math.floor(i/W)) && !this.forts.includes(i) && !this.guns.some(g=>g.i===i);}
    mount(x,y){
      if(this.phase!=='arm')return;
      if(!this.spare)return 'Все пушки на позициях';
      const i=id(x,y);
      if(!valid(x,y)||!this.canMount(i))return 'Поставьте пушку в защищённой зоне';
      this.guns.push({i,cool:0});this.history.push(i);
      this.event('place',...point(i));
      return '';
    }
    battle() {
      if(this.phase!=='arm')return;
      // Blank slots are assigned automatically, starting on the seaward side.
      const available=this.zone.map((_,i)=>i).filter(i=>this.canMount(i));
      while(this.spare && available.length) {
        const distance=i=>Math.min(...[...this.forts,...this.guns.map(g=>g.i)].map(j=>Math.hypot(i%W-j%W,Math.floor(i/W)-Math.floor(j/W))))+i%W*.1;
        available.sort((a,b)=>distance(b)-distance(a));
        this.guns.push({i:available.shift(),cool:0});
      }
      if(!this.guns.length){this.lose('Не осталось места для орудий');return;}
      this.phase='battle';this.history=[];
      this.limit=this.timer=24+this.wave*2;
      this.event('wave');
    }
    targetAt(x,y,extra=0) {
      let best=null,dist=Infinity;
      for(const s of this.fleet){
        const d=Math.hypot(x-s.x,(y-s.y)*1.1);
        if(s.hp>0 && d<dist && d<ships[s.kind].size*.6+extra){best=s;dist=d;}
      }
      return best;
    }
    canAim(x,y) {
      if(this.map===2)return x>=(y<230 || y>628?800:390);
      return x>=(this.map===1?740:795);
    }
    fire(x,y) {
      if(this.phase!=='battle' || this.resolving || !this.canAim(x,y) || this.shootDelay>0)return;
      const gun=this.guns.find(g=>g.cool<=0);
      if(!gun)return;
      const [sx,sy]=point(gun.i);
      gun.cool=(this.map===1?2.185:1.9)*.82**this.perks.speed;
      this.shootDelay=.28;
      this.shotsFired++;
      const target=this.targetAt(x,y,10);
      const damage=1+Number(this.perks.ball>0 && this.shotsFired%3===0);
      this.projectiles.push({sx:sx+19,sy:sy-12,x:target?target.x:x,y:target?target.y:y,
        target:target?.uid,damage,t:0,duration:Math.hypot(sx-x,sy-y)/1480+.09});
      this.event('fire',sx+19,sy-12);
    }
    thunder(x,y) {
      if(this.phase!=='battle'||this.resolving||!this.bolts)return false;
      const target=this.targetAt(x,y,110) || this.fleet.filter(s=>s.hp>0).sort((a,b)=>b.hp-a.hp)[0];
      if(!target)return false;
      this.bolts--;
      this.event('thunder',target.x,target.y);
      for(const s of this.fleet)if(s.hp>0 && Math.hypot(s.x-target.x,s.y-target.y)<245)this.hit(s,s===target?4:2);
      return true;
    }
    hit(s,damage) {
      s.hp=Math.max(0,s.hp-damage);s.flash=.18;
      this.event('hit',s.x,s.y,-damage);
      if(!s.hp) {
        const points=ships[s.kind].value;
        this.kills++;this.score+=points;
        this.event('sink',s.x,s.y,{kind:s.kind,points});
      }
    }
    enemy(s) {
      const chosen=this.walls.map((v,i)=>v?i:-1).filter(i=>i>=0 && !this.projectiles.some(p=>p.wall===i));
      if(!chosen.length)return;
      const i=chosen[Math.floor(this.random()*chosen.length)];
      const [x,y]=point(i);
      this.projectiles.push({sx:s.x-25,sy:s.y+20,x,y,t:0,duration:1.18,wall:i,big:s.kind===2});
      this.event('enemy',s.x-25,s.y+20);
    }
    impact(p) {
      if(p.wall!=null) {
        for(const i of (p.big && p.wall%W<W-1?[p.wall,p.wall+1]:[p.wall])) {
          if(!this.walls[i])continue;
          this.walls[i]=0;this.ruins[i]=1;
          this.event('breach',...point(i));
        }
        this.scan();
      } else {
        const s=this.fleet.find(t=>t.uid===p.target && t.hp) || this.targetAt(p.x,p.y);
        if(s)this.hit(s,p.damage);
        else this.event('splash',p.x,p.y);
      }
    }
    lose(reason) {this.phase='lost';this.reason=reason;this.event('loss');}
    finish() {
      const escaped=this.fleet.filter(s=>s.hp).length;
      this.escaped=escaped;
      this.hp=Math.max(0,this.hp-escaped);
      this.projectiles=[];
      if(this.fleet.some(s=>s.kind===2 && s.hp>0)){this.lose('Флагман прорвался к маяку');return;}
      if(!this.hp){this.lose('Корабли прорвались к маяку');return;}
      this.score+=Math.ceil(this.timer)*5+this.towers*50;
      if(this.wave===this.config.waves) {
        this.phase='won';this.score+=this.hp*150;this.event('win');return;
      }
      this.phase='reward';
      this.event('coin');
      const options=upgrades.filter(u=>this.perks[u.key]<(u.key==='ball'?1:2));
      this.offers=[];
      if(this.hp<3 && options.some(u=>u.key==='heart'))this.offers.push(options.splice(options.findIndex(u=>u.key==='heart'),1)[0].key);
      while(this.offers.length<3 && options.length)this.offers.push(options.splice(Math.floor(this.random()*options.length),1)[0].key);
    }
    choose(key) {
      if(this.phase!=='reward'||!this.offers.includes(key))return;
      this.perks[key]++;
      if(key==='heart'){this.maxHp++;this.hp=Math.min(this.hp+2,this.maxHp);}
      this.wave++;this.beginBuild();this.event('repair');
    }
    tick(dt) {
      if(this.phase==='build' && !this.started)return;
      if(!['build','battle'].includes(this.phase))return;
      const before=Math.ceil(this.timer);
      this.timer=Math.max(0,this.timer-dt);
      if(before<=6 && Math.ceil(this.timer)!==before)this.event('tick');
      if(this.phase==='build') {
        if(!this.timer){
          if(this.secure)this.arm();
          else this.lose('Стена вокруг маяка осталась разомкнутой');
        }
        return;
      }
      this.elapsed+=dt;
      this.shootDelay=Math.max(0,this.shootDelay-dt);
      for(const g of this.guns)g.cool=Math.max(0,g.cool-dt);
      for(const s of this.fleet) {
        if(!s.hp)continue;
        s.flash=Math.max(0,s.flash-dt);
        const anchor=s.target+12*Math.cos(this.elapsed*.73+s.offset);
        s.x=Math.max(anchor,s.x-ships[s.kind].speed*dt*s.wind);
        s.y=s.y0+Math.sin(this.elapsed*.8+s.offset)*(this.fleet.length>=6?9:22);
        s.delay-=dt;
        if(s.delay<=0 && this.timer && !this.resolving) {
          this.enemy(s);
          s.delay=ships[s.kind].period/(this.map===2?1.2:1);
        }
      }
      this.projectiles=this.projectiles.filter(p=>{
        p.t=Math.min(1,p.t+dt/p.duration);
        if(p.t>=1){this.impact(p);return false;}
        return true;
      });
      if(!this.resolving && (!this.timer || this.fleet.every(s=>!s.hp)))this.resolving=.7;
      if(this.resolving) {
        this.resolving=Math.max(.001,this.resolving-dt);
        if(this.resolving<=.001 && !this.projectiles.length)this.finish();
      }
    }
    snapshot(){return JSON.stringify({...this,events:[]});}
    static restore(data) {
      const s=JSON.parse(data);
      if(!validSave(s))throw Error('Invalid save');
      Object.setPrototypeOf(s,Siege.prototype);
      s.events=[];
      s.scan();
      return s;
    }
  }

  // Validate before resuming timers. Recompute territory and discard transient effects.
  function validSave(s) {
    const int=(n,lo=0,hi=Number.MAX_SAFE_INTEGER)=>Number.isSafeInteger(n) && n>=lo && n<=hi;
    const finite=(obj,fields)=>fields.every(k=>Number.isFinite(obj?.[k]));
    const list=(v,n)=>Array.isArray(v) && v.length===n;
    if(!s || !int(s.map,0,maps.length-1) || Object.keys(s).some(k=>k in Siege.prototype))return false;
    const m=maps[s.map];
    const onLand=i=>int(i,0,W*H-1) && land(s.map,i%W,Math.floor(i/W));
    if(!['build','arm','battle','reward'].includes(s.phase) || !int(s.wave,1,m.waves)
      || !int(s.seed,0,4294967295) || !int(s.maxHp,3,5) || !int(s.hp,1,s.maxHp)
      || !int(s.piece,0,pieces.length-1) || !int(s.rot,0,3) || typeof s.started!=='boolean'
      || !['score','kills','shotsFired','stock','bolts'].every(k=>int(s[k]))
      || !finite(s,['timer','limit','shootDelay','elapsed','resolving']) || s.timer<0 || s.timer>s.limit
      || !upgrades.every(u=>int(s.perks?.[u.key],0,u.key==='ball'?1:2)))return false;
    if(!list(s.forts,3) || ![m.home,...m.towers].every((xy,j)=>s.forts[j]===id(...xy))
      || ![s.walls,s.ruins].every(v=>list(v,W*H) && v.every((bit,i)=>bit===0 || (bit===1 && onLand(i) && !s.forts.includes(i))))
      || !Array.isArray(s.guns) || !s.guns.every(g=>onLand(g?.i) && !s.walls[g.i] && !s.forts.includes(g.i) && Number.isFinite(g.cool))
      || !Array.isArray(s.history))return false;
    if(s.phase==='build' && !s.history.every(move=>Array.isArray(move) && move.every(pair=>
      list(pair,2) && onLand(pair[0]) && s.walls[pair[0]] && int(pair[1],0,1))))return false;
    if(s.phase==='arm' && !s.history.every((i,j)=>i===s.guns[s.guns.length-s.history.length+j]?.i))return false;
    if(!list(s.fleet,Math.min(8,2+s.wave+s.map)) || !s.fleet.every((ship,j)=>
      finite(ship,['x','y','y0','target','flash','delay','offset','wind']) && ship.uid===j+1
      && int(ship.kind,0,2) && (ship.kind===2)===(s.wave===m.waves && j===1)
      && ship.max===(ship.kind===2?m.bossHp:ships[ship.kind].hp) && int(ship.hp,0,ship.max)))return false;
    if(!Array.isArray(s.projectiles) || !s.projectiles.every(p=>
      finite(p,['x','y','sx','sy','t','duration']) && p.duration>0 && p.t>=0 && p.t<1
      && (p.wall==null ? int(p.damage,1,2) : onLand(p.wall))))return false;
    return s.phase!=='reward' || (s.wave<m.waves && int(s.escaped,0,8) && list(s.offers,3)
      && s.offers.every(key=>upgrades.some(u=>u.key===key)));
  }
  const api={Siege,ships,maps,upgrades,pieces,id,valid,land,point,cellAt,W,H,CELL,LEFT,TOP,territory};
  if(typeof module!=='undefined')module.exports=api;
  else root.Reef=api;
})(globalThis);
