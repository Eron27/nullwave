'use strict';
// a chosen render resolution is the ceiling: AUTO quality may step below it under load, fixed quality keeps it exact
const test = require('node:test');
const assert = require('node:assert/strict');
const { load } = require('./helpers.js');

test('a fixed 4k resolution steps down with AUTO quality and stays exact with fixed quality', () => {
  const { run } = load();
  const G = run('Game'), s = run('SaveSystem.data.settings');
  s.resolution = 3840;
  s.qualityMode = 'auto';
  assert.equal(G.renderWidth(6), 3840);
  assert.ok(G.renderWidth(5) < 3840 && G.renderWidth(5) > 3000, 'first step is small');
  assert.ok(G.renderWidth(0) < G.renderWidth(3));
  s.qualityMode = 'fixed';
  assert.equal(G.renderWidth(3), 3840);
});
