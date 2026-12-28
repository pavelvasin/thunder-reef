'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {Siege,maps,ships,land,id,W,point,cellAt}=require('../src/game.js');

// Skip the construction clock and give each test a freshly sealed battery.
function battle(map=0,wave=1,seed=37) {
  const game=new Siege(map,seed);
  game.wave=wave;
  game.beginBuild();
  for(const [i,broken] of game.ruins.entries())if(broken) {
    game.walls[i]=1;
    game.ruins[i]=0;
  }
  game.scan();
  game.arm();
  game.battle();
  assert.equal(game.phase,'battle');
  return game;
}

test('range determines flight time and parabolic apex for both batteries',()=>{
  const close=battle(),far=battle();
  const y=point(close.guns[0].i)[1];
  const nearTime=close.flight(915,y), farTime=far.flight(1490,y);
  assert.ok(farTime>nearTime+.6);
  assert.ok(close.fire(915,y));
  assert.ok(far.fire(1490,y));
  const [a]=close.projectiles,[b]=far.projectiles;
  assert.equal(a.duration,nearTime);
  assert.equal(b.duration,farTime);
  assert.ok(b.height>a.height);
  far.enemy(far.fleet[0]);
  for(const p of [b,far.projectiles[1]]) {
    assert.ok(Math.abs(p.height/p.duration**2-a.height/a.duration**2)<1e-9);
  }
});

test('staggered volleys enforce global and individual reloads',()=>{
  const s=battle();
  assert.ok(s.guns.length>=2);
  assert.ok(s.fire(1100,375));
  assert.ok(s.guns[0].cool>=3);
  assert.equal(s.guns[0].cool,s.reloadTime());
  s.tick(.8);
  assert.ok(!s.fire(1100,375));
  s.tick(.2);
  assert.ok(s.fire(1100,375));
  assert.ok(s.guns[0].cool>0);
  assert.equal(s.guns[1].cool,s.reloadTime());
  assert.equal(s.shotsFired,2);
  s.guns=s.guns.slice(0,1);
  s.tick(1);
  assert.ok(!s.fire(1100,375));
  s.tick(s.guns[0].cool+.001);
  assert.ok(s.fire(1100,375));
});

test('a moving hull escapes a direct shot but a shot ahead hits it at impact',()=>{
  const s=battle(), ship=s.fleet[0];
  const x=ship.x+3,y=ship.y-2;
  assert.ok(s.targetAt(x,y)===ship);
  assert.ok(s.fire(x,y));
  const [p]=s.projectiles;
  assert.deepEqual([p.x,p.y],[x,y]);
  assert.equal(p.target,undefined);
  s.tick(p.duration+.001);
  assert.equal(ship.hp,ship.max);
  assert.ok(s.events.some(e=>e.name==='splash' && e.x===x && e.y===y));

  const leading=battle(),runner=leading.fleet[0];
  const [tx,ty]=leading.shipPosition(runner,leading.flight(runner.x,runner.y));
  assert.ok(!leading.targetAt(tx,ty));
  assert.ok(leading.fire(tx,ty));
  const {duration}=leading.projectiles[0];
  leading.tick(duration-.02);
  assert.equal(runner.hp,runner.max);
  leading.tick(.021);
  assert.equal(runner.hp,runner.max-1);
});

test('the last shell still lands after the timer runs out',()=>{
  const s=battle(), ship=s.fleet[0];
  for(const other of s.fleet)other.hp=0;
  ship.hp=1;
  const aim=s.shipPosition(ship,s.flight(ship.x,ship.y));
  assert.ok(s.fire(...aim));
  s.timer=.01;
  s.tick(.02);
  assert.equal(s.phase,'battle');
  assert.ok(!s.fire(...aim));
  s.tick(3);
  assert.equal(s.phase,'reward');
  assert.equal(s.escaped,0);
});

test('ships stay in navigable, aimable water on every campaign map',()=>{
  for(const [map,m] of maps.entries())for(let wave=1;wave<=m.waves;wave++) {
    const s=battle(map,wave);
    if(map<3)assert.ok(!s.fleet.some(ship=>ship.kind===3));
    if(map>=3 && wave>=2)assert.ok(s.fleet.some(ship=>ship.kind===3));
    for(let t=0;t<30;t+=.35) {
      const positions=s.fleet.map(ship=>s.shipPosition(ship,t));
      positions.forEach(([x,y],i)=>{
        assert.ok(s.canAim(x,y) && !land(map,...cellAt(x,y)),`map ${map}, ship ${i} at ${x}, ${y}`);
        if(map===7)assert.ok(x>=1155);
        for(let j=0;j<i;j++) {
          const [u,v]=positions[j];
          const minDist=(ships[s.fleet[i].kind].size+ships[s.fleet[j].kind].size)/2;
          assert.ok(Math.hypot(x-u,y-v)>=minDist,`map ${map}, wave ${wave}, ships ${i} and ${j} overlap`);
        }
      });
    }
  }
});

test('incendiary salvos reserve safe cells and apply their cap even while in flight',()=>{
  for(const [map,wave,limit] of [[3,2,1],[7,2,1],[7,3,2]]) {
    const s=battle(map,wave),fireShip=s.fleet.find(ship=>ship.kind===3);
    for(let j=0;j<4;j++)s.enemy(fireShip);
    const hot=s.projectiles.filter(p=>p.incendiary);
    assert.equal(hot.length,limit);
    assert.ok(s.burning.every(v=>!v));
    for(const {wall:i} of hot) {
      const x=i%W,y=Math.floor(i/W);
      for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++) {
        assert.ok(land(map,x+dx,y+dy));
        assert.ok(!s.forts.includes(id(x+dx,y+dy)));
      }
    }
    for(const p of s.projectiles)s.impact(p);
    assert.equal(s.burning.filter(Boolean).length,limit);
    for(const p of s.projectiles) {
      assert.equal(s.walls[p.wall],0);
      assert.equal(s.burning[p.wall],p.incendiary?s.wave+1:0);
    }
  }
});

test('an incendiary hit survives a save, forces a detour and expires after one repair',()=>{
  // This volley hits a straight wall on Cape Saffron. The next vertical
  // piece can bridge the gap one column seaward.
  const game=battle(3,2,37);
  game.enemy(game.fleet.find(ship=>ship.kind===3));
  const [p]=game.projectiles;
  assert.ok(p.incendiary);
  game.tick(p.duration/2);
  const s=Siege.restore(game.snapshot());
  for(const ship of s.fleet)ship.hp=0;
  s.tick(3);
  assert.equal(s.phase,'reward');
  s.choose(s.offers[0]);
  assert.equal(s.wave,3);
  assert.equal(s.burning[p.wall],s.wave);
  const x=p.wall%W, y=Math.floor(p.wall/W);
  assert.match(s.build(x,y),/горит/);
  assert.equal(s.build(x+1,y-1),'');
  s.tick(1);
  assert.ok(s.secure);
  s.arm();
  assert.equal(s.burning[p.wall],s.wave);
  s.battle();
  assert.equal(s.phase,'battle');
  assert.equal(s.burning[p.wall],0);
});
