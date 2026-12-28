'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { Siege, maps, ships, pieces, W, H, id, point, cellAt, land, territory } = require('../src/game.js');

// Find placements using the same queue, steering and rotations as the player.
// Prefer moves that close more of the requested gaps for less stone.
function place(s,x,y) {
  const next=s.next,moves=s.history.length;
  assert.equal(s.build(x,y),'');
  assert.equal(s.piece,next);
  assert.equal(s.history.length,moves+1);
}
function cover(s,targets) {
  const needed=new Set(targets);
  while(needed.size) {
    for(const i of needed)if(s.walls[i])needed.delete(i);
    if(!needed.size)break;
    let best=null;
    for(let skip=0;!best && skip<14;skip++) {
      for(let turn=0;turn<4;turn++){
        for(const i of needed)for(const [dx,dy] of s.shape.cells) {
          const x=i%W-dx,y=Math.floor(i/W)-dy;
          const {error,add}=s.preview(x,y);
          if(error)continue;
          const value=add.filter(j=>needed.has(j)).length*10-add.length;
          if(!best || value>best.value)best={turn,x,y,value};
        }
        s.rotate();
      }
      if(!best)s.skip();
    }
    assert.ok(best,'no placements for '+s.config.art+' wave '+s.wave+' at '+[...needed]);
    for(let k=0;k<best.turn;k++)s.rotate();
    place(s,best.x,best.y);
  }
}
function repair(s) {
  // Enclose the whole burning tile where necessary, leaving it untouched.
  const tiles=[];
  s.ruins.forEach((broken,i)=>{
    if(!broken)return;
    if(!s.burning[i])tiles.push(i);
    else tiles.push(i-1,i+1,i-W,i+W);
  });
  cover(s,tiles);
  assert.equal(s.secure,true);
}

function battle(map = 0, seed = 37) {
  const s = new Siege(map, seed);
  repair(s);
  s.arm();
  s.battle();
  assert.equal(s.phase, 'battle');
  return s;
}

function advanceBattle(s, action = () => {}) {
  const step = 1 / 30;
  const limit = Math.ceil((s.limit + 4) / step);
  for (let frame = 0; frame < limit && s.phase === 'battle'; frame++) {
    action(s, frame);
    s.tick(step);
  }
  assert.notEqual(s.phase, 'battle', 'combat should resolve after the last shell lands');
}

test('grid centres round-trip at all edges', () => {
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    assert.deepEqual(cellAt(...point(id(x, y))), [x, y]);
  }
});

test('a 24 by 19 board, eight different coasts, and land under every fort and wall', () => {
  assert.deepEqual([W,H],[24,19]);
  assert.equal(new Set(maps.map(m=>JSON.stringify(m.shore))).size,8);
  for(const [index,map] of maps.entries()){
    const s=new Siege(index,42);
    assert.equal(map.shore.length,H);
    for(const i of s.forts)assert.ok(land(index,i%W,Math.floor(i/W)));
    for(const [i,wall] of s.walls.entries()){
      if(wall || s.ruins[i])assert.ok(land(index,i%W,Math.floor(i/W)));
    }
    for(const [y,[left,right]] of map.shore.entries()){
      assert.ok(!land(index,left-1,y) && !land(index,right+1,y));
      assert.ok(land(index,left,y) && land(index,right,y));
    }
    assert.equal(s.secure,false);
    assert.equal(s.towers,0);
    assert.equal(s.preview(...map.holes[0]).add.length,4);
    repair(s);
    s.arm();
    assert.ok(s.mount(-1,0));
    assert.ok(s.mount(W-1,0));
  }
});

test('a piece straddling the shore cannot be partially built',()=>{
  const s=new Siege(0,9);
  const before=s.snapshot();
  assert.ok(s.build(21,0));
  assert.equal(s.snapshot(),before);
});

test('only sealed regions containing their own fort are powered', () => {
  const walls = Array(W * H).fill(0);
  const forts = [id(3, 3), id(9, 3)];
  for (const cx of [3, 9]) {
    for (let d = -2; d <= 2; d++) for (const sign of [-2, 2]) {
      walls[id(cx + d, 3 + sign)] = walls[id(cx + sign, 3 + d)] = 1;
    }
  }
  assert.equal(territory(walls, [forts[0]])[forts[1]], 0);
  walls[id(1, 1)] = 0; // A diagonal opening cannot flood the interior.
  assert.equal(territory(walls, forts)[id(2, 2)], 1);
  walls[id(1, 2)] = 0;
  const zones = territory(walls, forts);
  assert.equal(zones[forts[0]], -1);
  assert.equal(zones[forts[1]], 1);
  assert.equal(zones[id(7, 2)], 0);
});

test('each bag contains all seven tetrominoes with four connected blocks',()=>{
  const s=new Siege(0,1);
  assert.equal(pieces.length,7);
  assert.equal(s.piece,0);
  for(let n=0;n<4;n++){
    const seen=new Set();
    for(let k=0;k<7;k++){
      seen.add(s.piece);
      const original=s.shape;
      for(let i=0;i<4;i++){
        const cells=s.shape.cells.map(p=>id(...p));
        assert.equal(new Set(cells).size,4);
        const reached=new Set([cells[0]]);
        for(const a of reached)for(const b of cells)
          if([1,W].includes(Math.abs(a-b)))reached.add(b);
        assert.equal(reached.size,4);
        s.rotate();
      }
      assert.equal(s.shape,original);
      const next=s.next;
      s.skip();
      assert.equal(s.piece,next);
    }
    assert.equal(seen.size,7);
  }
});

test('idle time moves no pieces, even at the edge or at timeout',()=>{
  for(const map of [0,7]){
    const s=new Siege(map,1);
    s.steer(8,H-4);
    const before=JSON.parse(s.snapshot());
    s.tick(20);
    assert.deepEqual(JSON.parse(s.snapshot()),{...before,timer:before.timer-20});
    s.tick(s.limit);
    assert.equal(s.phase,'lost');
    assert.equal(s.history.length,0);
    assert.equal(s.piece,before.piece);
    assert.equal(s.next,before.queue[0]);
    assert.deepEqual(s.walls,before.walls);
  }
});

test('move freely up and down, rotate at the edges and place without a timer tick',()=>{
  const s=new Siege(0,17);
  const next=s.next, stock=s.stock;
  s.steer(23,18);
  assert.deepEqual([s.column,s.row],[23,15]);
  s.rotate();
  assert.deepEqual([s.column,s.row],[20,15]);
  s.steer(20,18);
  s.rotate();
  assert.deepEqual([s.column,s.row],[20,15]);
  s.steer(7,1);
  assert.deepEqual([s.column,s.row],[7,1]);
  s.steer(14,7);
  assert.equal(s.lock(),'');
  assert.ok(s.secure);
  assert.equal(s.stock,stock-4);
  assert.equal(s.piece,next);
  s.steer(6,15);
  const a=Siege.restore(s.snapshot());
  assert.deepEqual([a.column,a.row],[6,15]);
  a.undo();
  assert.deepEqual([a.column,a.row,a.rot],[14,7,2]);
  assert.equal(a.secure,false);
  assert.equal(a.stock,stock);
  assert.equal(a.next,next);
  assert.equal(a.piece,0);
  a.rotate();
  place(a,12,4);
  assert.equal(a.stock,stock-1);
  a.undo();
  assert.equal(a.rot,3);
  assert.equal(a.stock,stock);
});

test('Space places exactly the previewed cells, charging only for new wall sections',()=>{
  const s=new Siege(0,9);
  s.steer(14,6);
  s.tick(4.7);
  assert.equal(s.row,6);
  const stone=s.stock;
  assert.equal(s.lock(),'');
  assert.equal(s.stock,stone-3);
  assert.equal(s.ruins.filter(Boolean).length,1);
});

test('1.1.0 saves resume with a stationary preview and the same queue',()=>{
  for(const dropTo of [null,7]){
    const old=JSON.parse(new Siege(0,4).snapshot());
    delete old.row;
    Object.assign(old,{dropTo,fall:3.4,entry:0,serial:1});
    const game=Siege.restore(JSON.stringify(old));
    game.tick(12);
    assert.equal(game.row,dropTo??3);
    assert.equal(game.history.length,0);
    assert.deepEqual(game.queue,old.queue);
    assert.equal(game.secure,false);
    assert.ok(!('fall' in game || 'dropTo' in game));
    game.steer(14,7);
    game.lock();
    assert.ok(game.secure);
    assert.equal(game.piece,old.queue[0]);
  }
});

test('invalid placement does not spend stone or advance the queue',()=>{
  const s=new Siege(0,111);
  s.steer(...s.config.home);
  const before=s.snapshot();
  assert.ok(s.lock());
  assert.equal(s.snapshot(),before);
});

test('both watchtowers on each map grant capacity, including after undo',()=>{
  for(const [index,map] of maps.entries()){
    const s=new Siege(index,99);
    repair(s);
    for(const [x,y] of map.towers){
      const i=id(x,y),capacity=s.capacity;
      const loop=[i+1,i-1,i-W,i+W];
      cover(s,loop);
      assert.equal(s.capacity,capacity+1);
      s.undo();
      assert.equal(s.capacity,capacity);
      cover(s,loop);
    }
    s.arm();
    assert.ok(s.mount(...s.config.home));
    s.battle();
    assert.equal(s.active.length,5);
    assert.equal(new Set(s.guns.map(g=>g.i)).size,s.capacity);
    assert.ok(s.guns.every(g=>s.zone[g.i]===1 && !s.forts.includes(g.i)));
  }
});

test('a tiny enclosure with no room for a gun cannot start a battle',()=>{
  const s=new Siege(0,11),i=s.forts[0];
  cover(s,[i+1,i-1,i+W,i-W]);
  s.arm();
  s.battle();
  assert.equal(s.phase,'lost');
});

test('thunder strikes nearby ships once, spends its charge and cannot score twice', () => {
  const s = battle();
  const [target, near, far] = s.fleet;
  near.x = target.x + 100;
  near.y = target.y;
  far.y = target.y + 400;
  assert.equal(s.thunder(target.x, target.y), true);
  assert.equal(target.hp, 0);
  assert.equal(near.hp, Math.max(0, near.max - 2));
  assert.equal(far.hp, far.max);
  const score = s.score;
  assert.equal(s.thunder(far.x, far.y), false);
  assert.equal(s.score, score);
  assert.equal(score, s.fleet.reduce((v, ship) => v + (ship.hp ? 0 : ships[ship.kind].value), 0));
});

test('hardened shot doubles every third projectile',()=>{
  const s=battle();
  s.perks.ball=1;
  assert.equal(s.fire(180,220),false);
  for(const expected of [1,1,2]){
    assert.ok(s.fire(1100,210));
    assert.equal(s.projectiles.at(-1).damage,expected);
    s.tick(1);
  }
  assert.equal(s.shotsFired,3);
});

test('idle defence loses to a breakthrough and terminal states are final', () => {
  const s = battle();
  advanceBattle(s);
  assert.equal(s.phase, 'lost');
  assert.equal(s.hp, 0);
  const state = s.snapshot();
  s.tick(20);
  s.battle();
  s.choose('heart');
  assert.equal(s.snapshot(), state);
  assert.throws(() => Siege.restore(state));
  assert.throws(() => Siege.restore('{}'));
  assert.throws(() => Siege.restore('invalid'));
});

test('restoring live shots preserves the random stream without replaying events', () => {
  const a = battle(1);
  const b = battle(1);
  assert.equal(a.snapshot(), b.snapshot());
  a.tick(3.2);
  a.fire(a.fleet[0].x, a.fleet[0].y);
  const c = Siege.restore(a.snapshot());
  assert.deepEqual(c.events, []);
  assert.ok(c.projectiles.length);
  for (let i = 0; i < 150; i++) {
    for (const state of [a, c]) {
      if (i === 10) state.thunder(1200, 240);
      state.tick(1 / 30);
    }
  }
  assert.equal(c.snapshot(), a.snapshot());
});

test('incomplete and incompatible saves fail at load time', () => {
  const bad = {map: 0, walls: Array(W * H).fill(0), forts: [], phase: 'battle'};
  assert.throws(() => Siege.restore(JSON.stringify(bad)), /Invalid save/);
  const snapshot = battle().snapshot();
  for (const corrupt of [
    s => { delete s.guns; },
    s => { s.queue=[]; },
    s => { s.column=W; },
    s => { s.row=H; },
    s => { s.row=0.5; },
    s => { s.burning[0]=1; },
    s => { s.fleet[0].kind = 99; },
    s => { s.forts[0] = 0; },
    s => { s.walls[0] = 1; },
    s => { s.ruins.length--; },
    s => { s.timer = null; },
    s => { s.projectiles.push({}); },
    s => { s.perks = {}; },
    s => { s.tick = 'bad'; },
    s => { s.phase = 'reward'; s.offers = ['speed', 'heart', 'unknown']; }
  ]) {
    const raw = JSON.parse(snapshot);
    corrupt(raw);
    assert.throws(() => Siege.restore(JSON.stringify(raw)), /Invalid save/);
  }
});

test('save and undo survive construction and placement', () => {
  const s = new Siege(0, 123);
  place(s,...s.config.holes[0]);
  const building = Siege.restore(s.snapshot());
  building.undo();
  assert.equal(building.secure, false);
  assert.equal(building.ruins.filter(Boolean).length, 4);
  s.arm();
  s.mount(5, 5);
  const armed = Siege.restore(s.snapshot());
  armed.undo();
  assert.equal(armed.guns.length, 0);
});

test('the flagship grows stronger and must sink even with spare lives', () => {
  let lastHp = 0;
  for (const [index, map] of maps.entries()) {
    const s = new Siege(index, 42);
    s.wave = map.waves;
    s.beginBuild();
    repair(s);
    s.arm();
    s.battle();
    const boss = s.fleet.find(ship => ship.kind === 2);
    assert.ok(boss.hp > lastHp);
    lastHp = boss.hp;
    for (const ship of s.fleet) if (ship !== boss) s.hit(ship, ship.hp);
    advanceBattle(s);
    assert.ok(s.hp > 0);
    assert.equal(s.escaped, 1);
    assert.equal(s.phase, 'lost');
    assert.match(s.reason, /флагман/i);
  }
});

// The test pilot leads shots by iterating time of flight. No target ID or
// tracking is passed to the actual game.
function pilot(game){
  const live=game.fleet.filter(t=>t.hp);
  if(!live.length)return;
  const t=live.at(-1);
  if(game.bolts){game.thunder(t.x,t.y);return;}
  if(game.shootDelay || !game.guns.some(g=>!g.cool))return;
  let x=t.x,y=t.y;
  for(let k=0;k<4;k++)[x,y]=game.shipPosition(t,game.elapsed+game.flight(x,y));
  game.fire(x,y);
}

for(const first of [0,3]){
  test('campaign from coast '+first+' to its finale using only player commands',()=>{
    let s=new Siege(first,42);
    const end=first===0?2:7;
    let score=0,fire=false;
    for(let i=first;i<=end;i++){
      assert.equal(s.map,i);
      assert.equal(s.campaignScore,score);
      assert.equal(s.score,0);
      for(let wave=1;wave<=maps[i].waves;wave++){
        assert.equal(s.wave,wave);
        assert.equal(s.phase,'build');
        fire ||= s.burning.some(Boolean);
        repair(s);
        s.arm();
        s=Siege.restore(s.snapshot());
        s.battle();
        advanceBattle(s,pilot);
        if(wave<maps[i].waves){
          assert.equal(s.phase,'reward');
          s=Siege.restore(s.snapshot());
          assert.equal(new Set(s.offers).size,3);
          s.choose(s.offers[0]);
        }
      }
      assert.equal(s.phase,'won');
      assert.ok(s.hp>0 && s.score>0);
      score+=s.score;
      assert.ok(s.events.some(e=>e.name==='win'));
      s=s.nextStage();
    }
    assert.equal(fire,first===3);
    assert.equal(s,null);
  });
}
