'use strict';
// regression: resume lost the anomaly state and the boss no-hit flag
const test = require('node:test');
const assert = require('node:assert/strict');
const { load, plain, toCtx } = require('./helpers.js');

// a snapshot as it comes back from localStorage
const saved = (run, G) => toCtx(run, G.snapshot());

test('an active anomaly survives resume without doubling its boons', () => {
  const { run } = load();
  const G = run('Game');
  G.startRun();
  G.loadDistrict(1);
  run('Anomalies').choose(G, 'hunted');
  const boons = plain(G.run.boons);
  G.resumeRun(saved(run, G));
  assert.equal(G.run.anomaly, 'hunted');
  assert.deepEqual(plain(G.run.boons), boons);
  assert.deepEqual(plain(G.run.anomaliesTaken), ['hunted']);
});

test('an open anomaly choice is saved as a pending anomaly, not as a level-up', () => {
  const { run } = load();
  const G = run('Game');
  G.startRun();
  G.loadDistrict(1);
  G.levelQueue = 0;
  G.pendingChest = 0;
  G.openAnomaly();
  const snap = G.snapshot();
  assert.equal(snap.levelQueue, 0);
  assert.equal(snap.pendingAnomaly, true);
  G.resumeRun(toCtx(run, snap));
  assert.equal(G.pendingAnomaly, true);
  assert.equal(G.levelQueue, 0);
});

test('saving on the transition screen still offers the anomaly and heals on entering', () => {
  const { run } = load();
  const G = run('Game');
  G.startRun();
  G.player.hp = 40;
  G.state = 'transition';
  const snap = G.snapshot();
  assert.equal(snap.enterNext, true);
  G.resumeRun(toCtx(run, snap));
  const maxHp = G.player.stats.maxHp;
  assert.equal(G.run.district, 1);
  assert.equal(G.pendingAnomaly, true);
  assert.equal(G.player.hp, Math.min(maxHp, 40 + 0.25 * maxHp));
});

for (const hit of [true, false]) {
  test(`the boss no-hit flag survives resume (${hit})`, () => {
    const { run } = load();
    const G = run('Game');
    G.startRun();
    G.startBoss(run('DISTRICTS[0].boss'));
    G.bossHitTaken = hit;
    G.resumeRun(saved(run, G));
    assert.equal(G.bossHitTaken, hit);
  });
}
