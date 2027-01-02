(() => {
  'use strict';
  const {W,H,LEFT,TOP,CELL:S,id,point,cellAt,valid,ships}=Reef;
  const atlas=new Image(), fireship=new Image();
  function prepare(game){
    if(!atlas.src)atlas.src=Reef.artUrl('units');
    if(game?.map>=3 && !fireship.src)fireship.src=Reef.artUrl('fireship');
  }
  atlas.onload=fireship.onload=()=>window.ReefView.onImageLoad?.();
  const frames=[
    [21,67,441,379],[489,38,494,399],[996,18,531,433],
    [58,464,405,547],[652,518,269,475],[1059,595,430,385]
  ];
  const canvas=document.querySelector('#scene');
  let c=canvas.getContext('2d');
  const terrain=document.createElement('canvas');
  let cachedZone=null,cachedPhase,originX,originY;
  const gaps=[];
  const rnd=(a,b)=>a+Math.random()*(b-a);
  const sin=Math.sin, cos=Math.cos, tau=Math.PI*2;
  const glints=Array.from({length:118},()=>[rnd(920,1590),rnd(50,875),rnd(0,8),rnd(0,6)]);
  const sparks=Array.from({length:92},()=>[rnd(0,1600),rnd(0,900),rnd(6,30),rnd(.8,3)]);
  let time=0,fx=[],shake=0,flash=0,calm=false;
  function resize(k) {
    const scale=Math.max(.6,Math.min(2.4,devicePixelRatio*k));
    const width=Math.round(1600*scale),height=Math.round(900*scale);
    if(canvas.width===width && canvas.height===height && c.imageSmoothingQuality==='high')return;
    canvas.width=width;
    canvas.height=height;
    cachedZone=null;
    c.setTransform(canvas.width/1600,0,0,canvas.height/900,0,0);
    c.imageSmoothingQuality='high';
  }
  function sprite(ctx,index,x,y,w){
    if(index===6){
      if(fireship.naturalWidth){
        const h=w*fireship.naturalHeight/fireship.naturalWidth;
        ctx.drawImage(fireship,x-w/2,y-h/2,w,h);
        return;
      }
      index=1;
    }
    if(!atlas.naturalWidth)return;
    const f=frames[index],h=w*f[3]/f[2];
    ctx.drawImage(atlas,...f,x-w/2,y-h/2,w,h);
  }
  function ellipse(x,y,w,h,color,fill=true,lw=1) {
    c.beginPath();c.ellipse(x,y,w,h,0,0,tau);
    if(fill){c.fillStyle=color;c.fill();}
    else{c.lineWidth=lw;c.strokeStyle=color;c.stroke();}
  }
  function halo(x,y,r,color){
    const grad=c.createRadialGradient(x,y,0,x,y,r);
    grad.addColorStop(0,color);grad.addColorStop(1,'transparent');
    c.fillStyle=grad;c.fillRect(x-r,y-r,r*2,r*2);
  }
  function box(x,y,w,h,r,color,stroke,lw=1){
    c.beginPath();
    c.roundRect(x,y,w,h,r);
    if(color){c.fillStyle=color;c.fill();}
    if(stroke){c.lineWidth=lw;c.strokeStyle=stroke;c.stroke();}
  }
  function line(x,y,a,b,color,width) {
    c.beginPath();c.moveTo(x,y);c.lineTo(a,b);c.strokeStyle=color;c.lineWidth=width;c.stroke();
  }
  function label(x,y,text,size,color) {
    c.save();c.font='bold '+size+'px Georgia, serif';c.textAlign='center';
    c.lineJoin='round';c.strokeStyle='#071d2bdf';c.lineWidth=5;c.strokeText(text,x,y);
    c.fillStyle=color;c.fillText(text,x,y);c.restore();
  }
  function wind(map) {
    if(calm)return;
    for(const [x,y,v,r] of sparks){
      const px=(x+time*v)%1600;
      if(map===0)continue;
      if(map===7){
        const x0=1600-(x+time*9*v)%1600,y0=(y+time*16*v)%900;
        line(x0,y0,x0-6,y0+12,'#ddf3ff72',1.3);
      }else if(map===5 || map===6){
        const y0=(y+time*v*1.3)%900;
        if(px<825)ellipse(px+sin(y0/65)*20,y0,r*1.4,r*.73,map===5?'#ffc2dcbd':'#eacaffab');
      }
      if(map===1){
        const py=(y+time*v*1.9)%900;
        ellipse(px+sin(py/80)*18,py,r*.86,r,'#effbffac');
      } else {
        const py=900-((y+time*v)%900);
        if((map===2 && px<870) || (map===-1 && py>390)){
          c.globalAlpha=.45+.45*sin(v*time*.14+x);
          halo(px,py,r*3,'#ff8b12');
          ellipse(px,py,r*.55,r,'#ffdc8f');
        }
      }
    }
    c.globalAlpha=1;
  }
  function water(map) {
    if(calm)return;
    c.save();c.globalCompositeOperation='screen';
    for(const [x,y,k,r] of glints) {
      const t=time*(.95+k*.1)+k;
      const a=Math.max(0,sin(t));
      if(a<.22)continue;
      const px=(map===2 && y>305 && y<555 ? 540+(x-920)*1.48 : x)+cos(t)*11-7,py=y+sin(t)*2;
      c.globalAlpha=a*a*.55;
      ellipse(px,py,(2+r)*a,.95,'#ddffff');
      if(a>.9 && k<3){
        halo(px,py,12,'#a7e6ff');ellipse(px,py,.96,r*.7,'#f6ffff');
      }
    }
    c.restore();
    if(map===2)halo(21,843,122+sin(time)*10,'#ff5b005c');
  }
  // Ashlar blocks, with the same joints on both sides of every tile boundary.
  function wallTile(x,y,i,game) {
    const left=i%W && game.walls[i-1], right=i%W<W-1 && game.walls[i+1];
    const up=game.walls[i-W],down=game.walls[i+W];
    c.save();c.translate(x,y);c.scale(S/42,S/42);
    const l=left?-22:-18, r=right?22:18;
    const t=up?-27:-24, b=down?17:11;
    box(l,t+6,r-l,b-t+4,3,'#493229','#33251e',2);
    if(!down){
      for(let row=0;row<2;row++){
        for(let k=0;k<2;k++){
          const w=(r-l)/2;
          box(l+k*w,b+row*5,w-1,4,1,row?'#82654e':'#b2926e');
        }
      }
    }
    const g=c.createLinearGradient(0,t,0,b);
    g.addColorStop(0,'#fff1be');g.addColorStop(.2,'#e9d2aa');g.addColorStop(1,'#ab8a66');
    box(l,t,r-l,b-t,2,g,'#5a412e',1.6);
    box(l+2,t+2,r-l-4,b-t-4,2,'#9e8269','#fae8be',1);
    for(let k=0;k<3;k++){
      const py=t+3+(b-t-6)/3*k;
      box(l+3,py,r-l-6,(b-t-6)/3-1,.9,['#d9bf95','#cfb389','#c2a17b'][(i+k)%3]);
      line((k%2===0?6:-6),py,(k%2===0?6:-6),py+(b-t-6)/3,'#957359',1);
    }
    function tooth(a,z){
      box(a-6,z-3,12,12,2,'#83654b','#624e39',1);
      box(a-6,z-7,12,11,1.6,'#fae4ba','#967656',1);
      line(a-5,z-6,a+5,z-6,'#fff5da',1.6);
    }
    if(!up){tooth(-11,t+5);tooth(10,t+5);}
    if(!down){tooth(-11,b-3);tooth(10,b-3);}
    if(!left || !right){
      for(const h of [-15,4]){
        if(!left)tooth(-13,h);
        if(!right)tooth(13,h);
      }
    }
    c.restore();
  }
  function blaze(x,y,i){
    const pulse=calm?0:sin(9*time+i);
    box(x-S/2+1,y-S/2+1,S-2,S-2,4,'#45151b','#ff8147',2);
    halo(x,y-3,35+pulse*4,'#ff4900eb');
    c.save();c.translate(x,y+8);
    for(let j=-1;j<=1;j++){
      const a=7*j, h=j?16+pulse*j*4:26+pulse*2;
      c.beginPath();c.moveTo(a-6,0);
      c.quadraticCurveTo(a-7,-8,a+3*pulse,-h);
      c.bezierCurveTo(a+1,-h/2,a+12,-4,a+5,0);
      c.fillStyle=j?'#ff6b11':'#ffbf25';c.fill();
    }
    ellipse(0,-5,4,8,'#fff3a4');
    if(!calm)for(let j=0;j<4;j++){
      const a=(time*1.45+j*.25)%1;
      ellipse(9*sin(a*3+i+j),-12-25*a,1.7*(1-a),3*(1-a),'#fff68e');
    }
    c.restore();
  }
  function piecePreview(g) {
    const {cells,error}=g.preview(g.column,g.row);
    // Let the masonry, gaps and flames show through the four-cell footprint.
    const color=error?'#ff5049':'#21e8c3';
    for(const [a,b] of cells){
      const x=LEFT+a*S,y=TOP+b*S;
      const covered=g.walls[id(a,b)];
      box(x+1,y+1,S-2,S-2,5,color+(covered?'48':'7d'),'#042738c9',3);
      box(x+1,y+1,S-2,S-2,5,null,error?'#ffb1a0':'#e6fff0',1.9);
      if(!error && !covered)box(x+6,y+6,S-12,S-12,3,'#d3ffff44','#c3ffe5',1.2);
    }
  }
  function drawTerrain(g) {
    gaps.length=0;
    const build=g.phase==='build', arm=g.phase==='arm',dark=g.map===1;
    for(let i=0;i<W*H;i++) {
      const [x,y]=point(i);
      if(!Reef.land(g.map,i%W,Math.floor(i/W)))continue;
      if(!g.walls[i] && (build || (arm && g.zone[i]===1))) {
        const active=g.zone[i]===1;
        const color=active?'rgba(8,165,157,.28)':dark?'#0b395917':'#082b3619';
        box(x-S/2+1,y-S/2+1,S-2,S-2,4,color,active?'#b1fff483':dark?'#29445866':'#fcf3ba5b',1);
      }
      if(g.burning[i])continue;
      if(g.ruins[i]){
        ellipse(x,y+4,16,11,'#28161188');
        for(let j=0;j<6;j++)box(x+sin(i+j*5)*10-4,y+cos(j*9+i)*10-5,9,8,2,'#ab8660','#4d4034');
        if(build)gaps.push([x,y]);
        else if(g.phase==='battle'){
          halo(x,y,22,'#ff7b0080');
        }
      }
      if(g.walls[i])box(x-12,y-10,32,31,5,'#1e120f64');
    }
    g.walls.forEach((w,i)=>{if(w)wallTile(...point(i),i,g);});
  }
  function grid(g,mouse) {
    const build=g.phase==='build', arm=g.phase==='arm';
    const sx=canvas.width/1600,sy=canvas.height/900;
    // Siege.scan replaces zone on every wall edit, undo, hit and restore.
    // Cache just the board plus a one-tile margin, aligned to device pixels.
    if(cachedZone!==g.zone || cachedPhase!==g.phase){
      originX=Math.floor((LEFT-S)*sx);
      originY=Math.floor((TOP-S)*sy);
      const width=Math.ceil((W+2)*S*sx)+1,height=Math.ceil((H+2)*S*sy)+1;
      if(terrain.width!==width)terrain.width=width;
      if(terrain.height!==height)terrain.height=height;
      const scene=c;
      try{
        c=terrain.getContext('2d');
        c.resetTransform();
        c.clearRect(0,0,width,height);
        c.setTransform(sx,0,0,sy,-originX,-originY);
        drawTerrain(g);
        cachedZone=g.zone;
        cachedPhase=g.phase;
      }finally{c=scene;}
    }
    c.drawImage(terrain,originX/sx,originY/sy,terrain.width/sx,terrain.height/sy);
    if(gaps.length){
      c.globalAlpha=.84+.16*sin(time*4);
      for(const [x,y] of gaps){
        box(x-S/2+1,y-S/2+1,S-2,S-2,3,'#ff940aa0','#fff179',3);
        line(x-9,y,x+9,y,'#fff7c4',4);line(x,y-9,x,y+9,'#fff7c4',4);
      }
      c.globalAlpha=1;
    }
    g.forts.forEach((i,k)=>{
      const [x,y]=point(i),lit=g.zone[i]===1;
      const size=k?44:82;
      if(!k || lit)halo(x,y-15,size,lit?'#54fff6a8':'#ffb23577');
      ellipse(x+4,y+12,size*.55,size*.19,'#20140a80');
      sprite(c,k?4:3,x,y-(k?19:32),size);
      if(!k){
        c.save();c.globalCompositeOperation='screen';
        halo(x-4,y-55,31+sin(time*4)*4,'#ffc421dc');c.restore();
      }
      if(k && build && !lit){
        box(x-26,y+12,52,24,9,'#092333ed','#ffd67b',1.4);
        label(x-10,y+30,'+1',16,'#ffdf88');sprite(c,5,x+12,y+23,20);
      }
    });
    g.guns.forEach(gun=>{
      const [x,y]=point(gun.i);
      ellipse(x+3,y+11,24,9,'#1e0d0059');
      const recoil=gun.cool>g.reloadTime()-.15?5:0;
      sprite(c,5,x-recoil,y-6,48);
      if(g.phase==='battle'){
        const total=g.reloadTime();
        box(x-16,y+14,32,6,3,'#08222e');
        box(x-15,y+15,Math.max(1,30*(1-gun.cool/total)),4,2,gun.cool?'#e6b358':'#63ffe9');
      }
    });
    g.burning.forEach((v,i)=>{if(v)blaze(...point(i),i);});
    if(build){piecePreview(g);return;}
    if(!arm || !mouse)return;
    const [a,b]=cellAt(mouse.x,mouse.y);
    if(!valid(a,b))return;
    if(g.spare){
      const [x,y]=point(id(a,b));
      const ok=g.canMount(id(a,b));
      box(x-S/2,y-S/2,S,S,4,ok?'#2beeaa99':'#df372caa',ok?'#efffbb':'#ffad98',2);
      if(ok){c.globalAlpha=.82;sprite(c,5,x,y-5,48);c.globalAlpha=1;}
    }
  }
  function ship(s,g,mouse) {
    if(!s.hp)return;
    const w=ships[s.kind].size,x=s.x,y=s.y;
    const offset=calm?0:sin(time*2.4+s.offset)*3;
    c.save();c.translate(x,y);
    ellipse(5,w*.27,w*.48,w*.12,'#001c39ab');
    // Face the next leg of the patrol during the pause at each turn.
    c.save();
    if(g.outbound(s))c.scale(-1,1);
    if(!calm){
      for(let j=0;j<10;j++){
        const t=(time*1.5+j*.1)%1;
        c.globalAlpha=(1-t)*.5;
        ellipse(w*(.34+t*.73),w*(.26+sin(j*5)*.08+t*.2),21*t+1,3,'#a1fbff');
      }
      c.globalAlpha=1;
    }
    if(mouse && g.phase==='battle' && g.targetAt(mouse.x,mouse.y,10)===s){
      ellipse(0,w*.24,w*.55,w*.17,'#ffdd74',false,2.5);
      halo(0,0,w*.64,'#ffa50098');
    }
    c.save();c.translate(0,offset);c.rotate(offset*.008);
    sprite(c,s.kind===3?6:s.kind,0,0,w);
    if(s.flash){
      c.globalAlpha=s.flash*3.6;
      c.globalCompositeOperation='lighter';
      sprite(c,s.kind===3?6:s.kind,0,0,w);
    }
    c.restore();
    c.restore();
    if(s.kind===3)halo(0,w*.18,34+offset,'#ff7c00ae');
    if(s.hp<s.max*.6){halo(0,w*.15,25+offset,'#ff7c00ea');}
    const bar=s.kind===2?112:70, by=w*.44+6;
    box(-bar/2-2,by-2,bar+4,11,4,'#071422ed','#f9d496a3',1);
    box(-bar/2,by,bar*s.hp/s.max,7,2,'#ee5638');
    box(-bar/2,by,bar*s.hp/s.max,2,1,'#ffab62');
    for(let j=1;j<s.max;j++)line(-bar/2+bar*j/s.max,by,-bar/2+bar*j/s.max,by+7,'#311420',1.5);
    c.restore();
  }
  function shell(p){
    const height=t=>4*p.height*t*(1-t);
    const xy=t=>[p.sx+(p.x-p.sx)*t,p.sy+(p.y-p.sy)*t-height(t)];
    const [x,y]=xy(p.t),bad=p.wall!=null,hot=p.incendiary;
    if(!bad){
      const r=9+15*(1-p.t);
      ellipse(p.x,p.y,r,r*.65,'#072033cf',false,4);
      ellipse(p.x,p.y,r,r*.65,'#ffdfa0',false,1.8);
    }
    ellipse(x,y+height(p.t),9,4,'#020e2488');
    const [tx,ty]=xy(Math.max(0,p.t-(hot ? .15 : .087)/p.duration));
    const trail=c.createLinearGradient(tx,ty,x,y);
    trail.addColorStop(0,'#ffbf3900');trail.addColorStop(1,hot?'#ff8e11':bad?'#ff5430':'#fff6aa');
    line(tx,ty,x,y,trail,hot?13:6);
    halo(x,y,hot?40:24,bad?'#f82b0b':'#ffbb16');
    ellipse(x,y,hot?10:7,hot?10:7,hot?'#ff8000':'#261717');
    ellipse(x-2,y-2,hot?6:3,hot?6:3,hot?'#ffffab':bad?'#ff9e71':'#fff5cf');
  }
  function effect(ev) {
    const {name:n,x,y,data}=ev;
    if(x==null)return;
    const push=(kind,life,obj={})=>fx.push({kind,life,age:0,x,y,...obj});
    if(n==='sink'){
      push('wreck',.78,{ship:data.kind,outbound:data.outbound});push('text',1.1,{text:'+'+data.points});
    }
    if(n==='repair')push('text',1.4,{text:data});
    if(n==='thunder'){
      const path=Array.from({length:19},(_,k)=>[x+(k===18?0:rnd(-39,39)),y*k/18]);
      push('bolt',.38,{path});flash=.23;shake=6;
    }
    if(n==='place'){push('ring',.35);return;}
    if(['enemy','fire','hit','sink','splash','breach','thunder'].includes(n)){
      if(n==='sink'||n==='breach')shake=4;
      const splash=n==='splash', small=n==='fire'||n==='enemy';
      push('flash',.27,{small,splash});
      if(!small)push('ring',.57);
      if(calm)return;
      for(let j=0;j<(small?9:19);j++)push('chip',rnd(.28,.78),{
        vx:rnd(-119,119),vy:rnd(-208,-49),size:rnd(1.4,5),
        color:splash?'#beffff':j%2?'#ffdb52':'#ff7124'});
      if(!splash)for(let j=0;j<6;j++)push('smoke',rnd(.55,1.1),{vx:rnd(-34,48),vy:rnd(-54,-20),size:rnd(9,28)});
    }
  }
  function paintFX(dt){
    for(const f of fx) {
      f.age+=dt;
      const a=f.age,t=Math.min(1,a/f.life),r=1-t,{x,y}=f;
      c.save();c.globalAlpha=r;
      if(f.kind==='chip')ellipse(x+f.vx*a,y+f.vy*a+205*a*a,f.size,f.size,f.color);
      if(f.kind==='smoke')halo(x+f.vx*a,y+f.vy*a,f.size*(1+t*1.7),'#3a3130ab');
      if(f.kind==='flash'){c.globalCompositeOperation='lighter';halo(x,y,(f.small?45:86)*(.48+t),f.splash?'#bcfdff':'#ff9708');halo(x,y,29,'#fff5b1');}
      if(f.kind==='text'){c.globalAlpha=Math.min(1,r*3);label(x,y-40-51*t,f.text,27,'#ffe798');}
      if(f.kind==='wreck'){c.translate(x,y+t*58);if(f.outbound)c.scale(-1,1);c.rotate(-t*.58);sprite(c,f.ship===3?6:f.ship,0,0,ships[f.ship].size*(1-t*.4));}
      if(f.kind==='ring')ellipse(x,y,t*78,t*37,'#fdffe1',false,3*r);
      if(f.kind==='bolt'){
        c.beginPath();f.path.forEach(([a,b])=>c.lineTo(a,b));
        c.shadowColor='#01cdff';c.shadowBlur=32;
        for(const [w,color] of [[21,'#238bff8a'],[9,'#67eaff'],[4,'white']]){
          c.lineWidth=w;c.strokeStyle=color;c.stroke();
        }
      }
      c.restore();
    }
    fx=fx.filter(f=>f.age<f.life);
  }
  function crosshair(x,y,ready) {
    c.save();c.translate(x,y);
    for(const [width,col] of [[5,'#05131eb5'],[2.5,ready?'#ffedaa':'#f79771']]){
      ellipse(0,0,21,21,col,false,width);
      for(let i=0;i<4;i++){c.rotate(Math.PI/2);line(0,14,0,30,col,width);}
    }
    ellipse(0,0,3,3,'#fff5cc');c.restore();
  }
  function render(g,mouse,dt,lowMotion) {
    calm=lowMotion;
    if(!calm)time+=dt;
    c.clearRect(0,0,1600,900);
    if(!g){
      if(!calm){
        wind(-1);c.save();c.globalCompositeOperation='screen';
        halo(1298,116,100+sin(time*1.8)*17,'#ffc55186');
        halo(1072,490,51+sin(time*5)*8,'#ff9c2242');c.restore();
      }
      return;
    }
    c.save();
    if(!calm && shake>.3)c.translate(rnd(-shake,shake),rnd(-shake,shake));
    shake*=Math.exp(-11*dt);
    water(g.map);grid(g,mouse);
    g.fleet.forEach(s=>ship(s,g,mouse));
    g.projectiles.forEach(shell);
    paintFX(dt);wind(g.map);c.restore();
    if(flash>0 && !calm){c.fillStyle='rgba(178,239,255,'+flash+')';c.fillRect(0,0,1600,900);}
    flash=Math.max(0,flash-dt);
    if(g.phase==='battle' && mouse && g.canAim(mouse.x,mouse.y))crosshair(mouse.x,mouse.y,!g.shootDelay && g.guns.some(gun=>!gun.cool));
  }
  window.ReefView={prepare,resize,render,effect,sprite,reset(){
    fx=[];shake=flash=0;
    cachedZone=null;
    terrain.width=terrain.height=0;
  }};
})();
