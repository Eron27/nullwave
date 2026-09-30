'use strict';
// the chassis look: a new model every five levels with pips between, and the flourish only on a real level-up
const test = require('node:test');
const assert = require('node:assert/strict');
const { load } = require('./helpers.js');

test('models change at levels 5, 10 … 35 and the pips count the levels between', () => {
  const { run } = load();
  const C = run('Chassis');
  const cases = [[1, 0, 0], [4, 0, 3], [5, 1, 0], [9, 1, 4], [10, 2, 0], [34, 6, 4], [35, 7, 0], [39, 7, 4], [60, 7, 4]];
  for (const [level, tier, pips] of cases) {
    assert.equal(C.tier(level), tier, 'model at level ' + level);
    assert.equal(C.pips(level), pips, 'pips at level ' + level);
  }
  assert.equal(run('CHASSIS_MK').length, run('CHASSIS_TIERS').length);
});

test('the body grows with the model while the hitbox stays', () => {
  const { run } = load();
  const G = run('Game'), C = run('Chassis');
  G.startRun();
  const p = G.player, r = p.r;
  const first = C.bodyR(p);
  p.level = 40;
  assert.ok(C.bodyR(p) > first * 1.3);
  assert.equal(p.r, r);
});

test('a restored level shows its model without the level-up flourish, a real level-up assembles the new model', () => {
  const { run } = load();
  const G = run('Game'), C = run('Chassis');
  G.startRun();
  const p = G.player;
  p.level = 23;
  const F = { get list() { return G.banners.filter(b => /MK/.test(b.title)); } };
  G.banners.length = 0;
  C.update(p, G, 1 / 60);
  assert.equal(p.lookLevel, 23);
  assert.equal(p.morphT, -1);
  assert.equal(F.list.length, 0, 'resume or quick start must not announce a model');

  C.bodyFor(p);
  const old = C.sprite;
  p.level = 25;
  C.update(p, G, 1 / 60);
  assert.equal(p.lookLevel, 25);
  assert.ok(p.morphT >= 0, 'the assembly starts');
  assert.equal(C.held, old, 'the outgoing model stays on screen during the assembly');
  assert.equal(F.list.length, 0, 'the model announces itself once it is complete');
  let steps = 0;
  while (p.morphT >= 0 && steps++ < 200) C.update(p, G, 1 / 60);
  assert.equal(p.morphT, -1);
  assert.equal(C.held, null);
  assert.equal(F.list.length, 1);
  assert.match(F.list[0].title, /MK VI\b/);
  assert.ok(p.mkFlashT > 0, 'the hud label flashes');

  p.level = 26;
  C.update(p, G, 1 / 60);
  assert.equal(p.morphT, -1, 'a level inside a model only lights a pip');
  assert.ok(p.pipT > 0);
  assert.equal(p.pipIdx, 0);
  assert.equal(F.list.length, 1);
});

test('the deflector shield boots up when picked and records where it was broken', () => {
  const { run } = load();
  const G = run('Game');
  G.startRun();
  const p = G.player;
  run('Upgrades').apply(p, G, { type: 'passive', id: 'deflector' });
  assert.equal(p.shield, 1);
  assert.ok(p.shieldUpT > 0, 'boot-up animation');
  p.invuln = 0;
  p.takeDamage(10, { x: p.x + 50, y: p.y });
  assert.equal(p.shield, 0);
  assert.ok(p.shieldBreakT > 0, 'shatter animation');
  assert.ok(Math.abs(p.shieldHitA) < 1e-9, 'the hit came from the right');
});

test('every operative has a complete chassis design', () => {
  const { run } = load();
  const ids = run('Object.keys(CHARACTERS)');
  for (const id of ids) {
    const d = run('CHASSIS_DEFS')[id];
    assert.ok(d, 'design for ' + id);
    for (const k of ['hull', 'lines', 'shoulder', 'stripes', 'fin', 'wing', 'wing2', 'crest', 'veins', 'lights', 'nozzles', 'tips', 'ascend']) {
      assert.ok(d[k] && d[k].length, id + '.' + k);
    }
    assert.equal(d.nozzles.length, 4, id + ' has two nozzle pairs');
  }
});
