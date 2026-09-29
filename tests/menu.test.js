'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { load } = require('./helpers.js');

const SAVE_KEY = 'nullwave.save.v1';

test('an old save without the menu sound switch loads with menu sounds on', () => {
  const { run } = load({ storage: new Map([[SAVE_KEY, JSON.stringify({ version: 1, shards: 7, settings: { sfx: 0.5 } })]]) });
  assert.equal(run('SaveSystem.data.settings.uiSounds'), true);
  assert.equal(run('SaveSystem.data.shards'), 7);
});

test('menu sounds switched off stay off after a reload', () => {
  const storage = new Map();
  load({ storage }).run('SaveSystem.data.settings.uiSounds = false; SaveSystem.save()');
  assert.equal(load({ storage }).run('SaveSystem.data.settings.uiSounds'), false);
});

test('the menu sound switch silences only ui sounds', () => {
  const { run } = load();
  run(`
    var played = [];
    AudioSys.ctx = { state: 'running', currentTime: 10 };
    AudioSys.tokens = 99;
    for (const k of ['uiClick', 'uiHover', 'purchase']) SFX[k] = { gap: 0, fn: () => played.push(k) };
    SaveSystem.data.settings.uiSounds = false;
    AudioSys.play('uiClick'); AudioSys.play('uiHover'); AudioSys.play('purchase');
    SaveSystem.data.settings.uiSounds = true;
    AudioSys.ctx.currentTime = 11;
    AudioSys.play('uiClick');
  `);
  assert.deepEqual([...run('played')], ['purchase', 'uiClick']);
});

test('every splash line has a known mood and every pick sets one', () => {
  const { run } = load();
  const moods = new Set(run('SPLASH_MOODS'));
  const lines = run('SPLASH_LINES');
  for (const l of lines) {
    assert.equal(l.length, 3, 'line without mood: ' + l[1]);
    assert.ok(moods.has(l[2]), 'unknown mood ' + l[2] + ': ' + l[1]);
  }
  for (let i = 0; i < 400; i++) {
    const text = run('Splash.next()');
    assert.ok(text);
    assert.ok(moods.has(run('Splash.mood')), 'no mood for: ' + text);
  }
});
