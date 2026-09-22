'use strict';
// regression: abandoning during the victory sequence counted the win as a death
const test = require('node:test');
const assert = require('node:assert/strict');
const { load } = require('./helpers.js');

function abandon(setup) {
  const { run } = load();
  const G = run('Game');
  G.startRun();
  setup(G);
  G.state = 'paused';
  G.abandonRun();
  return { r: G.run, stats: run('SaveSystem.data.stats') };
}

function assertVictory({ r, stats }) {
  assert.equal(r.victory, true);
  assert.equal(r.abandoned, false);
  assert.equal(stats.victories, 1);
  assert.equal(stats.deaths, 0);
}

test('abandoning during the victory countdown counts as a victory', () => {
  assertVictory(abandon(G => { G.victoryT = 2; }));
});

test('abandoning during the NULL death sequence counts as a victory', () => {
  assertVictory(abandon(G => {
    G.bossDeath = { id: 'null', t: 0, dur: 3.2, x: 0, y: 0, r: 40, color: '#fff', boomT: 0 };
    G.victoryT = 0;
  }));
});

test('abandoning a normal run counts as an abandoned death', () => {
  const { r, stats } = abandon(() => {});
  assert.equal(r.victory, false);
  assert.equal(r.abandoned, true);
  assert.equal(stats.deaths, 1);
});
