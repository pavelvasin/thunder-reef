'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { Siege, maps, ships, W, H, id, point, cellAt, land, territory } = require('../src/game.js');

function repair(s) {
  s.select(3);
  for (const [i, broken] of s.ruins.entries()) {
    if (broken) assert.equal(s.build(i % W, Math.floor(i / W)), '');
  }
  assert.equal(s.secure, true);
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

test('each shoreline permits its own headlands and rejects rock and sea tiles', () => {
  assert.deepEqual(maps.map((_, i) => land(i, 16, 9)), [true, false, false]);
  assert.deepEqual(maps.map((_, i) => land(i, 4, 11)), [true, true, true]);
  assert.deepEqual(maps.map((_, i) => land(i, 17, 0)), [false, false, true]);
  for (const [index, map] of maps.entries()) {
    const s = new Siege(index, 42);
    s.select(3);
    for (const i of s.forts) assert.ok(land(index, i % W, Math.floor(i / W)));
    for (const [i, wall] of s.walls.entries()) {
      if (wall || s.ruins[i]) assert.ok(land(index, i % W, Math.floor(i / W)));
    }
    assert.equal(map.shore.length, H);
    for (const [y, [left, right]] of map.shore.entries()) {
      assert.ok(s.build(left - 1, y));
      assert.ok(s.build(right + 1, y));
      if(!s.walls[id(right,y)]) assert.equal(s.zone[id(right, y)], -1);
      if (!s.walls[id(right, y)] && !s.forts.includes(id(right, y)) && !s.ruins[id(right, y)]) {
        assert.equal(s.build(right, y), '');
        s.undo();
      }
    }
    assert.equal(s.stock, 22);
    repair(s);
    s.arm();
    assert.ok(s.mount(0, 0));
    assert.ok(s.mount(W - 1, 0));
  }
});

test('a piece straddling the shore cannot be partially built', () => {
  const s = new Siege(0, 9);
  s.select(1);
  const before = s.snapshot();
  assert.ok(s.preview(13, 1).error);
  assert.ok(s.build(13, 1));
  assert.equal(s.snapshot(), before);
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

test('invalid attempts leave the first timer idle, a valid build starts it', () => {
  const s = new Siege(0, 1);
  s.arm();
  assert.equal(s.phase, 'build');
  for (const [x, y] of [[0, H - 1], s.config.home, s.config.towers[0]]) {
    assert.ok(s.build(x, y));
  }
  s.tick(120);
  assert.equal(s.timer, s.limit);
  assert.equal(s.history.length, 0);
  s.select(3);
  assert.equal(s.build(...s.config.holes[0]), '');
  s.tick(s.limit);
  assert.equal(s.phase, 'lost');
  assert.ok(s.events.some(e => e.name === 'loss'));
});

test('rotation, overlap, undo and stock charge only newly placed stones', () => {
  const s = new Siege(0, 7);
  const [x, y] = s.config.holes[0];
  const oldStock = s.stock;
  const oldRuins = s.ruins.slice();
  s.rotate();
  assert.equal(s.preview(x, y).cells[1][1], y);
  s.rotate();
  assert.equal(s.preview(x, y).add.length, 1);
  assert.equal(s.build(x, y), '');
  assert.equal(s.stock, oldStock - 1);
  assert.ok(s.build(x, y));
  s.undo();
  assert.deepEqual(s.ruins, oldRuins);
  assert.equal(s.stock, oldStock);
  assert.equal(s.secure, false);
  s.select(0);
  s.stock = 1;
  assert.ok(s.build(x, y));
  assert.deepEqual(s.ruins, oldRuins);
  s.stock = oldStock;
  assert.equal(s.build(x, y), '');
  assert.equal(s.secure, true);
  s.tick(s.limit);
  assert.equal(s.phase, 'arm');
  s.tick(120);
  assert.equal(s.phase, 'arm');
});

test('watchtower capture adds capacity, undo removes it, battle fills empty slots', () => {
  const s = new Siege(0, 99);
  repair(s);
  const capacity = s.capacity;
  const [x, y] = s.config.towers[0];
  const closeTower = () => assert.equal(s.build(x, y + 1), '');
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, -1]]) assert.equal(s.build(x + dx, y + dy), '');
  closeTower();
  assert.equal(s.capacity, capacity + 1);
  s.undo();
  assert.equal(s.capacity, capacity);
  closeTower();
  s.arm();
  const available = s.spare;
  assert.ok(s.mount(...s.config.home));
  assert.ok(s.mount(-1, 3));
  assert.ok(s.mount(0, 0));
  assert.equal(s.mount(5, 5), '');
  assert.ok(s.mount(5, 5));
  assert.equal(s.spare, available - 1);
  s.undo();
  assert.equal(s.spare, available);
  s.battle();
  assert.equal(s.active.length, s.capacity);
  assert.equal(new Set(s.guns.map(g => g.i)).size, s.capacity);
  assert.ok(s.guns.every(g => s.zone[g.i] === 1 && !s.forts.includes(g.i)));
});

test('a tiny enclosure with no room for a gun cannot start a battle', () => {
  const s = new Siege(0, 11);
  const [x, y] = s.config.home;
  s.select(3);
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    assert.equal(s.build(x + dx, y + dy), '');
  }
  s.arm();
  s.battle();
  assert.equal(s.phase, 'lost');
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

test('cooldowns throttle shots and the third upgraded shell does double damage', () => {
  const s = battle();
  s.perks.ball = 1;
  s.fire(180, 220);
  assert.equal(s.shotsFired, 0);
  const target = s.fleet[0];
  for (const expected of [1, 1, 2]) {
    s.fire(target.x, target.y);
    s.fire(target.x, target.y);
    assert.equal(s.projectiles.at(-1).damage, expected);
    s.tick(.3);
  }
  assert.equal(s.shotsFired, 3);
  for (let i = 0; i < 30; i++) s.tick(1 / 30);
  assert.equal(s.kills, 1);
});

test('a shot already in flight at timeout counts before assessing escaped ships', () => {
  const s = battle();
  const target = s.fleet[0];
  target.hp = 1;
  s.timer = .01;
  s.fire(target.x, target.y);
  s.tick(.02);
  assert.equal(s.phase, 'battle');
  assert.equal(s.thunder(target.x, target.y), false);
  advanceBattle(s);
  assert.equal(s.phase, 'reward');
  assert.equal(s.hp, 1);
  assert.ok(s.offers.includes('heart'));
  s.choose('bogus');
  assert.equal(s.phase, 'reward');
  s.choose('heart');
  assert.equal(s.wave, 2);
  assert.equal(s.hp, 3);
  assert.equal(s.maxHp, 4);
  s.tick(1);
  assert.equal(s.timer, s.limit - 1);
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
  s.build(...s.config.holes[0]);
  const building = Siege.restore(s.snapshot());
  building.undo();
  assert.equal(building.secure, false);
  assert.equal(building.ruins.filter(Boolean).length, 2);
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

for (const [index, map] of maps.entries()) {
  test('campaign can be won through normal controls: ' + map.name, () => {
    let s = new Siege(index, 42);
    for (let wave = 1; wave <= map.waves; wave++) {
      assert.equal(s.wave, wave);
      assert.equal(s.phase, 'build');
      repair(s);
      s.arm();
      s = Siege.restore(s.snapshot());
      s.battle();
      if (wave === map.waves) assert.ok(s.fleet.some(ship => ship.kind === 2));
      advanceBattle(s, (game, frame) => {
        if (frame % 10) return;
        const survivors = game.fleet.filter(t => t.hp);
        const target = survivors.find(t => t.hp > game.projectiles.filter(p => p.target === t.uid).length)
          || survivors[0];
        if (!target) return;
        if (game.bolts) game.thunder(target.x, target.y);
        else game.fire(target.x, target.y);
      });
      if (wave < map.waves) {
        assert.equal(s.phase, 'reward');
        s = Siege.restore(s.snapshot());
        assert.equal(new Set(s.offers).size, 3);
        s.choose(s.offers[0]);
      }
    }
    assert.equal(s.phase, 'won');
    assert.ok(s.hp > 0 && s.score > 0);
    assert.ok(s.events.some(e => e.name === 'win'));
  });
}

test('only Cinder Gulf allows the vanguard to sail and take fire inside the inlet', () => {
  const shots = [];
  for (let index=0;index<maps.length;index++) {
    const s=battle(index);
    for(let frame=0;frame<360;frame++)s.tick(1/60);
    const lead=s.fleet.reduce((a,b)=>a.x<b.x?a:b);
    assert.equal(lead.x<700,index===2);
    assert.equal(s.canAim(lead.x,lead.y),true);
    s.fire(595,425);
    shots.push(s.shotsFired);
  }
  assert.deepEqual(shots,[0,0,1]);
});

test('both outlying towers can be enclosed on every shoreline', () => {
  for(const [index,config] of maps.entries()){
    const s=new Siege(index);
    repair(s);
    for(const [x,y] of config.towers){
      for(const [u,v] of [[x-1,y],[x+1,y],[x,y-1],[x,y+1]]){
        assert.ok(land(index,u,v));
        if(!s.walls[id(u,v)])assert.equal(s.build(u,v),'');
      }
    }
    assert.equal(s.towers,2);
    assert.equal(s.capacity,5);
  }
});
