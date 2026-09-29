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

test('a restored level shows its model without the level-up flourish, a real level-up plays it', () => {
  const { run } = load();
  const G = run('Game'), C = run('Chassis'), F = run('FloatText');
  G.startRun();
  const p = G.player;
  p.level = 23;
  F.list.length = 0;
  C.update(p, G, 1 / 60);
  assert.equal(p.lookLevel, 23);
  assert.equal(F.list.length, 0, 'resume or quick start must not announce a model');
  p.level = 25;
  C.update(p, G, 1 / 60);
  assert.equal(p.lookLevel, 25);
  assert.equal(F.list.length, 1);
  assert.match(F.list[0].text, /MK VI\b/);
  p.level = 26;
  C.update(p, G, 1 / 60);
  assert.equal(F.list.length, 1, 'a level inside a model only lights a pip');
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
