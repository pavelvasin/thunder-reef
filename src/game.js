// Deterministic game rules. All positions are in a 1600 × 900 logical viewport.
(function (root) {
  'use strict';
  const W = 24, H = 19, CELL = 33, LEFT = 48, TOP = 124;
  const id = (x,y) => y*W+x;
  const valid = (x,y) => Number.isInteger(x) && Number.isInteger(y) && x>=0 && y>=0 && x<W && y<H;
  const point = i => [LEFT+(i%W+.5)*CELL, TOP+(Math.floor(i/W)+.5)*CELL];
  const cellAt = (x,y) => [Math.floor((x-LEFT)/CELL),Math.floor((y-TOP)/CELL)];
  // Inclusive buildable columns, traced along the actual coastline of each map.
  // A gap of four always fits the opening I. Other gaps allow several solutions.
  const gap=(x,y)=>Array.from({length:4},(_,k)=>[x,y+k]);
  const maps = [
    {art:'green', name:'Янтарная бухта', level:'Легко', waves:3, seconds:68, bossHp:5, reload:3.5, enemyRate:1,
      outline:[[4,4],[14,4],[14,14],[4,14]],
      home:[9,9], towers:[[17,9],[8,2]], holes:gap(14,7),
      shore:[[2,21],[1,20],[0,19],[0,19],[0,20],[0,22],[0,21],[0,20],[0,20],
        [0,20],[0,21],[0,22],[0,22],[0,20],[0,19],[1,19],[2,19],[1,19],[2,20]],
      hint:'Спокойное море и попутный ветер.'},
    {art:'ice', name:'Остров Инея', level:'Легко', waves:3, seconds:65, bossHp:6, reload:3.5*1.15, enemyRate:1,
      outline:[[5,3],[13,3],[13,5],[15,5],[15,12],[12,12],[12,14],[5,14]],
      home:[10,9], towers:[[2,8],[11,1]], holes:[...gap(15,7),[7,3],[8,3]],
      shore:[[5,17],[3,18],[3,18],[2,19],[2,19],[1,20],[1,20],[0,20],[0,20],
        [1,19],[1,19],[2,18],[4,18],[5,17],[5,16],[5,16],[6,13],[7,11],[9,10]],
      hint:'Мороз замедляет перезарядку на 15%.'},
    {art:'lava', name:'Пепельный залив', level:'Легко', waves:4, seconds:62, bossHp:7, reload:3.5, enemyRate:1.2,
      outline:[[1,3],[4,3],[4,1],[10,1],[10,3],[7,3],[7,14],[11,14],[11,17],[4,17],[4,14],[1,14]],
      home:[4,9], towers:[[12,1],[14,16]], holes:[...gap(7,7),[6,1],[7,1],[8,17],[9,17]],
      shore:[[4,23],[2,23],[1,13],[0,12],[0,10],[0,9],[0,8],[0,8],[0,7],
        [0,8],[0,9],[0,9],[0,10],[0,12],[0,13],[0,15],[0,16],[1,20],[4,22]],
      hint:'Флот стреляет на 20% чаще.'},
    {art:'dunes', name:'Мыс Шафрана', level:'Средне', waves:4, seconds:57, bossHp:8, reload:3.5, enemyRate:1,
      outline:[[3,3],[11,3],[11,5],[15,5],[15,12],[11,12],[11,15],[3,15]],
      home:[9,9], towers:[[18,9],[8,1]], holes:[...gap(15,7),[6,3],[7,3],[3,11],[3,12]],
      shore:[[3,13],[2,13],[2,15],[1,18],[0,19],[0,19],[0,21],[0,22],[0,23],
        [0,23],[0,21],[0,19],[0,18],[0,17],[0,16],[1,14],[2,14],[3,13],[4,13]],
      hint:'Со второй волны ждите зажигательных ядер.'},
    {art:'delta', name:'Коралловая дельта', level:'Средне', waves:5, seconds:55, bossHp:9, reload:3.5, enemyRate:1.12,
      outline:[[2,3],[10,3],[10,8],[14,8],[14,14],[6,14],[6,12],[2,12]],
      home:[6,8], towers:[[13,2],[16,11]], holes:[...gap(10,4),[2,8],[2,9],[8,14],[9,14]],
      shore:[[3,16],[2,16],[1,16],[0,14],[0,13],[0,12],[0,12],[0,13],[0,15],
        [0,17],[0,18],[0,19],[0,19],[0,18],[0,16],[0,14],[0,11],[6,9],[1,4]],
      hint:'В дельте флот стреляет на 12% чаще.'},
    {art:'jade', name:'Нефритовые скалы', level:'Сложно', waves:5, seconds:53, bossHp:10, reload:3.5*.9, enemyRate:1.16,
      outline:[[3,2],[10,2],[10,8],[12,8],[12,14],[3,14]],
      home:[7,9], towers:[[15,1],[7,16]], holes:[...gap(10,3),[3,8],[3,9],[8,14],[9,14],[10,14]],
      shore:[[2,21],[2,21],[1,20],[1,14],[0,12],[0,11],[1,11],[2,11],[1,12],
        [0,15],[0,14],[0,13],[0,13],[0,13],[0,13],[1,13],[1,13],[1,13],[2,12]],
      hint:'Попутный ветер ускоряет перезарядку на 10%.'},
    {art:'amethyst', name:'Аметистовые ступени', level:'Сложно', waves:6, seconds:52, bossHp:12, reload:3.5, enemyRate:1.2,
      outline:[[2,3],[8,3],[8,7],[12,7],[12,12],[15,12],[15,16],[5,16],[5,13],[2,13]],
      home:[7,10], towers:[[1,15],[17,16]], holes:[...gap(12,8),[5,3],[6,3],[2,11],[2,12],[9,16],[10,16]],
      shore:[[0,7],[0,8],[0,11],[0,10],[0,9],[0,9],[0,11],[0,14],[0,14],
        [0,13],[0,13],[0,17],[0,16],[0,15],[0,16],[0,18],[0,20],[0,19],[1,18]],
      hint:'С третьей волны могут гореть сразу две клетки.'},
    {art:'squall', name:'Край шторма', level:'Сложно', waves:6, seconds:49, bossHp:14, reload:3.5, enemyRate:1.25,
      outline:[[3,5],[10,5],[10,6],[18,6],[18,11],[13,11],[13,13],[3,13]],
      home:[10,10], towers:[[4,2],[21,9]], holes:[...gap(18,7),[7,5],[8,5],[3,9],[3,10],[8,13],[9,13],[10,13]],
      shore:[[0,9],[0,6],[0,5],[0,6],[0,18],[0,23],[0,23],[0,23],[0,23],
        [0,23],[0,23],[0,23],[0,19],[0,15],[0,6],[0,5],[0,6],[1,11],[2,16]],
      hint:'В шторм флот стреляет на 25% чаще.'}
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
  // I, O, T, J, L, S, Z. The cursor references the top left of the bounding box.
  const pieces = [
    [[0,0],[0,1],[0,2],[0,3]], [[0,0],[1,0],[0,1],[1,1]],
    [[0,0],[1,0],[2,0],[1,1]], [[0,0],[0,1],[1,1],[2,1]],
    [[2,0],[0,1],[1,1],[2,1]], [[1,0],[2,0],[0,1],[1,1]], [[0,0],[1,0],[1,1],[2,1]]
  ];
  const shapes=pieces.map(piece=>Array.from({length:4},(_,turn)=>{
    const pts=piece.map(([x,y])=>{
      for(let k=0;k<turn;k++)[x,y]=[-y,x];
      return [x,y];
    });
    const left=Math.min(...pts.map(p=>p[0])),top=Math.min(...pts.map(p=>p[1]));
    const cells=pts.map(([x,y])=>[x-left,y-top]);
    return {cells,width:1+Math.max(...cells.map(p=>p[0])),height:1+Math.max(...cells.map(p=>p[1]))};
  }));
  const ships = [
    {hp:2, size:111, speed:64, period:7.5, value:100},
    {hp:4, size:139, speed:40, period:6.2, value:180},
    {hp:10,size:195, speed:25, period:4.9, value:500},
    {hp:3, size:129, speed:54, period:10, value:250}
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
      this.burning=Array(W*H).fill(0);
      this.campaignScore=this.serial=0;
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
    get next(){return this.queue[0];}
    get shape(){return shapes[this.piece][this.rot];}
    get row(){return Math.floor(this.fall);}
    get opening(){return !this.started && this.row<=this.config.holes[0][1];}
    beginBuild() {
      this.phase='build';
      this.scan();
      this.guns=this.active;
      this.guns.forEach(g=>g.cool=0);
      this.stock=(this.map<3?56:48)+3*this.perks.stone;
      this.history=[];
      this.timer=this.limit=this.config.seconds+6*this.perks.stone;
      this.started=this.wave!==1;
      this.bolts=1+this.perks.storm;
      this.projectiles=[];
      this.fleet=this.makeFleet();
      this.shootDelay=this.elapsed=this.resolving=0;
      this.queue=[];
      this.column=this.config.holes[0][0];
      this.spawn();
    }
    spawn() {
      // Deal one of each before repeating. Only the first bag starts with I.
      if(this.queue.length<2){
        const bag=pieces.map((_,i)=>i);
        const first=this.queue.length===0?1:0;
        for(let i=bag.length-1;i>first;i--){
          const j=first+Math.floor(this.random()*(i-first+1));
          [bag[i],bag[j]]=[bag[j],bag[i]];
        }
        this.queue.push(...bag);
      }
      this.piece=this.queue.shift();
      this.rot=this.fall=0;
      // A brief entry delay makes repairs at the very top reachable by keyboard.
      this.entry=this.started?1:0;
      this.dropTo=null;
      this.column=Math.min(this.column,W-this.shape.width);
      this.serial++;
    }
    steer(x){
      if(this.phase==='build' && this.dropTo===null && Number.isInteger(x))
        this.column=Math.max(0,Math.min(W-this.shape.width,x));
    }
    rotate() {
      if(this.phase!=='build' || this.dropTo!==null)return;
      const rot=(this.rot+1)%4;
      if(this.row+shapes[this.piece][rot].height>H)return;
      this.rot=rot;
      this.steer(this.column);
      this.started=true;
      this.event('rotate');
    }
    skip(){
      if(this.phase!=='build' || this.dropTo!==null)return;
      this.started=true;
      this.spawn();
    }
    preview(x,y) {
      const cells=this.shape.cells.map(([a,b])=>[x+a,y+b]);
      const ids=cells.map(([a,b])=>id(a,b));
      const add=ids.filter(i=>!this.walls[i]);
      let error='';
      if(cells.some(([a,b])=>!valid(a,b))) error='Стройте внутри сетки';
      else if(y<this.row) error='Фигура уже прошла этот ряд';
      else if(cells.some(([a,b])=>!land(this.map,a,b))) error='Выберите ровный участок суши';
      else if(ids.some(i=>this.burning[i])) error='Клетка горит до конца ремонта';
      else if(ids.some(i=>this.forts.includes(i)||this.guns.some(g=>g.i===i))) error='Место занято';
      else if(!add.length) error='Стена уже стоит';
      else if(add.length>this.stock) error='Не хватает камня';
      return {cells,add,error};
    }
    // A piece descends above the fort. It can be set on any clear patch
    // below it, or left to land automatically at the last buildable row.
    landing(){
      for(let y=H-this.shape.height;y>=this.row;y--)
        if(!this.preview(this.column,y).error)return y;
      return null;
    }
    aimRow(x,y){
      const [a,b]=this.config.holes[0];
      if(this.opening && x===a && y>=b && y<b+4)return b;
      return y;
    }
    build(x,y) {
      if(this.phase!=='build' || this.dropTo!==null)return;
      y=this.aimRow(x,y);
      const {error}=this.preview(x,y);
      if(error)return error;
      this.column=x;
      this.dropTo=y;
      if(y===this.row)return this.lock();
      return '';
    }
    lock(){
      if(this.phase!=='build' || (this.dropTo!==null && this.row!==this.dropTo))return;
      const {add,error}=this.preview(this.column,this.row);
      if(error)return error;
      const before=this.secure, towers=this.towers;
      this.history.push({piece:this.piece,rot:this.rot,change:add.map(i=>[i,this.ruins[i]])});
      add.forEach(i=>{this.walls[i]=1;this.ruins[i]=0;});
      this.stock-=add.length;
      this.started=true;
      this.scan();
      this.event('place',...point(add[0]));
      if(!before && this.secure)this.event('repair',...point(this.forts[0]),'Маяк защищён');
      if(towers<this.towers)this.event('repair',...point(add[0]),'+1 пушка');
      this.spawn();
      return '';
    }
    tickBuild(dt,fast){
      if(fast || this.dropTo!==null)this.entry=0;
      if(this.entry>0){
        const delay=Math.min(this.entry,dt);
        this.entry-=delay;
        dt-=delay;
        if(!dt)return;
      }
      const target=this.dropTo??this.landing();
      const floor=target??(H-this.shape.height);
      const speed=this.dropTo!==null?60:fast?12:!this.started?1.32:this.map<3?1.95:2.55;
      this.fall+=dt*speed;
      // A short locking delay leaves time to slide or rotate at the bottom.
      if(this.fall>=floor+(this.dropTo===null ? .92 : 0)) {
        this.fall=floor;
        if(target===null)this.skip();
        else this.lock();
      }
    }
    undo(){
      if(this.phase==='build' && this.dropTo!==null){this.dropTo=null;return;}
      if(this.phase==='build' && this.history.length) {
        const {piece,rot,change}=this.history.pop();
        change.forEach(([i,r])=>{this.walls[i]=0;this.ruins[i]=r;});
        this.stock+=change.length;
        this.queue.unshift(this.piece);
        this.piece=piece;
        this.rot=rot;
        this.fall=0;
        this.entry=1;
        this.serial++;
        this.steer(this.column);
        this.scan();
      } else if(this.phase==='arm' && this.history.length) {
        this.history.pop();
        this.guns.pop();
      }
    }
    arm(){
      if(this.phase!=='build'||!this.secure || this.dropTo!==null)return;
      this.guns=this.active;
      this.history=[];
      this.phase='arm';
      this.timer=this.limit=0;
      this.event('coin');
    }
    canMount(i){return !this.burning[i] && this.zone[i]===1 && land(this.map,i%W,Math.floor(i/W)) && !this.forts.includes(i) && !this.guns.some(g=>g.i===i);}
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
      this.burning.fill(0);
      this.limit=this.timer=this.battleDuration();
      this.event('wave');
    }
    nextStage(){
      if(this.phase!=='won' || this.map===2 || this.map===maps.length-1)return null;
      const next=new Siege(this.map+1,this.seed);
      next.campaignScore=this.campaignScore+this.score;
      return next;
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
    tick(dt,fast=false) {
      if(!['build','battle'].includes(this.phase))return;
      const before=Math.ceil(this.timer);
      this.timer=Math.max(0,this.timer-dt);
      if(before<=6 && Math.ceil(this.timer)!==before)this.event('tick');
      if(this.phase==='build') {
        this.tickBuild(dt,fast);
        if(!this.timer){
          if(this.secure)this.arm();
          else this.lose('Стена вокруг маяка осталась разомкнутой');
        }
        return;
      }
      this.tickBattle(dt);
    }
    snapshot(){return JSON.stringify({...this,events:[]});}
    static restore(data) {
      const s=JSON.parse(data);
      if(!validSave(s))throw Error('Invalid save');
      Object.setPrototypeOf(s,Siege.prototype);
      s.events=[];
      if(s.dropTo!==null && s.preview(s.column,s.dropTo).error)throw Error('Invalid save');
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
      || !['score','campaignScore','serial','kills','shotsFired','stock','bolts'].every(k=>int(s[k]))
      || !finite(s,['timer','limit','shootDelay','elapsed','resolving']) || s.timer<0 || s.timer>s.limit
      || !upgrades.every(u=>int(s.perks?.[u.key],0,u.key==='ball'?1:2)))return false;
    const shape=shapes[s.piece][s.rot];
    if(!int(s.column,0,W-shape.width) || !Number.isFinite(s.entry) || s.entry<0 || s.entry>1
      || !Number.isFinite(s.fall) || s.fall<0 || Math.floor(s.fall)>H-shape.height
      || !Array.isArray(s.queue) || !s.queue.length || !s.queue.every(n=>int(n,0,pieces.length-1))
      || (s.dropTo!==null && (s.phase!=='build' || !int(s.dropTo,Math.floor(s.fall),H-shape.height)))
      || !list(s.burning,W*H) || !s.burning.every((v,i)=>v===0 ||
        (v===s.wave+Number(['battle','reward'].includes(s.phase)) && onLand(i) && s.ruins?.[i]===1)))return false;
    if(!list(s.forts,3) || ![m.home,...m.towers].every((xy,j)=>s.forts[j]===id(...xy))
      || ![s.walls,s.ruins].every(v=>list(v,W*H) && v.every((bit,i)=>bit===0 || (bit===1 && onLand(i) && !s.forts.includes(i))))
      || !Array.isArray(s.guns) || !s.guns.every(g=>onLand(g?.i) && !s.walls[g.i] && !s.forts.includes(g.i) && Number.isFinite(g.cool))
      || !Array.isArray(s.history))return false;
    if(s.phase==='build' && !s.history.every(move=>int(move?.piece,0,6) && int(move.rot,0,3)
      && Array.isArray(move.change) && move.change.every(pair=>
      list(pair,2) && onLand(pair[0]) && s.walls[pair[0]] && int(pair[1],0,1))))return false;
    if(s.phase==='arm' && !s.history.every((i,j)=>i===s.guns[s.guns.length-s.history.length+j]?.i))return false;
    if(!list(s.fleet,Siege.prototype.fleetSize.call(s)) || !s.fleet.every((ship,j)=>
      finite(ship,['x','y','x0','y0','target','flash','delay','offset','wind']) && ship.uid===j+1
      && int(ship.salvos) && int(ship.kind,0,3) && (ship.kind===2)===(s.wave===m.waves && j===1)
      && ship.max===(ship.kind===2?m.bossHp:ships[ship.kind].hp) && int(ship.hp,0,ship.max)))return false;
    if(!Array.isArray(s.projectiles) || !s.projectiles.every(p=>
      finite(p,['x','y','sx','sy','t','duration','height']) && p.height>0 && p.duration>0 && p.t>=0 && p.t<1
      && (p.wall==null ? int(p.damage,1,2) : onLand(p.wall))))return false;
    return s.phase!=='reward' || (s.wave<m.waves && int(s.escaped,0,8) && list(s.offers,3)
      && s.offers.every(key=>upgrades.some(u=>u.key===key)));
  }
  const combat=typeof module!=='undefined'?require('./combat.js'):root.ReefCombat;
  Object.assign(Siege.prototype,combat({point,ships,maps,land,cellAt,W,H}));
  const api={Siege,ships,maps,upgrades,pieces,id,valid,land,point,cellAt,W,H,CELL,LEFT,TOP,territory};
  if(typeof module!=='undefined')module.exports=api;
  else root.Reef=api;
})(globalThis);
