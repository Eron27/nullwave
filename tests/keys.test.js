'use strict';
// rebindable keys: old saves get the defaults, bad values from an import fall back, a rebound dash key dashes
const test = require('node:test');
const assert = require('node:assert/strict');
const { load, plain } = require('./helpers.js');

test('an old save without key bindings loads the defaults', () => {
  const storage = new Map();
  const { run } = load({ storage });
  const S = run('SaveSystem');
  delete S.data.settings.keys;
  S.save();
  const again = load({ storage }).run;
  assert.deepEqual(plain(again('SaveSystem.data.settings.keys')), plain(again('KEY_DEFAULTS')));
});

test('unknown actions, junk codes and escape are replaced by the defaults', () => {
  const storage = new Map();
  const { run } = load({ storage });
  run(`SaveSystem.data.settings.keys = { dash: 'ShiftLeft', ability: '<img>', pause: 'Escape', evil: 'KeyZ' }; SaveSystem.save();`);
  const r = load({ storage }).run;
  const k = plain(r('SaveSystem.data.settings.keys'));
  assert.equal(k.dash, 'ShiftLeft');
  assert.equal(k.ability, 'KeyE');
  assert.equal(k.pause, 'KeyP');
  assert.equal(k.evil, undefined);
});

test('a rebound dash key dashes and the old one no longer does', () => {
  const { run } = load();
  const G = run('Game'), I = run('Input');
  G.startRun();
  const p = G.player;
  run(`SaveSystem.data.settings.keys.dash = 'ShiftLeft'`);
  I.pressed.Space = true;
  p.update(1 / 60, G);
  assert.ok(!(p.dashBuffer > 0.1), 'space is free now');
  I.endFrame();
  I.pressed.ShiftLeft = true;
  p.update(1 / 60, G);
  assert.ok(p.dashT > 0 || p.dashBuffer > 0.1, 'shift dashes');
});
