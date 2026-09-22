'use strict';
// regression: a new run built its player while Game.run still held the old run
const test = require('node:test');
const assert = require('node:assert/strict');
const { load } = require('./helpers.js');

const STATS = ['maxHp', 'dmg', 'atkSpd', 'crit', 'regen', 'pickup', 'xpMult'];
const pick = s => Object.fromEntries(STATS.map(k => [k, s[k]]));

test('retry starts without the boons of the previous run', () => {
  const { run } = load();
  const G = run('Game');
  G.startRun();
  const fresh = pick(G.player.stats);
  G.loadDistrict(1);
  run('Anomalies').choose(G, 'overclock');
  G.player.dead = true;
  G.endRun(false);
  G.startRun();
  assert.deepEqual(pick(G.player.stats), fresh);
});

test('max hp returns once the drained district is left', () => {
  const { run } = load();
  const G = run('Game');
  G.startRun();
  const base = G.player.stats.maxHp;
  G.loadDistrict(1);
  run('Anomalies').choose(G, 'drained');
  assert.equal(G.player.stats.maxHp, Math.round(base * 0.8));
  G.loadDistrict(2);
  assert.equal(G.player.stats.maxHp, base);
});
