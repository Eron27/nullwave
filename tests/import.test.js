'use strict';
// regression: import codes could lose the run or smuggle in inherited ids, huge numbers and prototypes
const test = require('node:test');
const assert = require('node:assert/strict');
const { load, plain, toCtx } = require('./helpers.js');

// same format as SaveSystem.exportCode: NA1- and the base64 of the utf-8 json, padding stripped
const encode = json => 'NA1-' + Buffer.from(json, 'utf8').toString('base64').replace(/=+$/, '');
const codeFor = (save, run = null) => encode(JSON.stringify({ v: 1, app: 'nullwave', save, run }));

// a fresh run and its snapshot as plain json, ready to be edited
function startedRun() {
  const ctx = load();
  const G = ctx.run('Game');
  G.startRun();
  return Object.assign(ctx, { G, snap: plain(G.snapshot()) });
}

test('a run without director is not imported, since loading would throw it away', () => {
  const { run, snap } = startedRun();
  delete snap.director;
  const res = run('SaveSystem').importCode(codeFor(plain(run('SaveSystem.data')), snap));
  assert.deepEqual(plain(res), { ok: true, hadRun: false });
  assert.equal(run('SaveSystem.loadRun()'), null);
});

test('export survives garbage under the run key', () => {
  const { run, storage } = load();
  storage.set('nullwave.run.v1', '{"run": oops');
  let code;
  assert.doesNotThrow(() => { code = run('SaveSystem').exportCode(); });
  assert.ok(code.startsWith('NA1-'));
});

test('inherited names like constructor are not accepted as unlocks', () => {
  const storage = new Map();
  const { run } = load({ storage });
  const save = plain(run('SaveSystem.data'));
  save.unlockedCharacters = ['unit07', 'constructor'];
  save.selected.character = 'constructor';
  save.unlockedWeapons = ['pistol', 'constructor'];
  save.selected.weapon = 'constructor';
  run('SaveSystem').importCode(codeFor(save));
  const d = plain(load({ storage }).run('SaveSystem.data'));
  assert.ok(!d.unlockedCharacters.includes('constructor'));
  assert.ok(!d.unlockedWeapons.includes('constructor'));
  assert.equal(d.selected.character, 'unit07');
  assert.equal(d.selected.weapon, 'pistol');
});

test('resuming a run with inherited names falls back to real ids', () => {
  const { run, G, snap } = startedRun();
  snap.player.char = 'constructor';
  snap.player.weapons = [{ id: 'constructor', level: 1 }];
  snap.player.ability = 'constructor';
  snap.player.upgrades = { constructor: 3 };
  snap.director.stage = 'boss';
  snap.boss = { id: 'constructor', hp: 1, maxHp: 1 };
  assert.doesNotThrow(() => G.resumeRun(toCtx(run, snap)));
  const p = G.player;
  assert.equal(p.char.id, 'unit07');
  assert.ok(!p.weapons.some(w => w.id === 'constructor'));
  assert.notEqual(p.abilityId, 'constructor');
  assert.equal(Object.hasOwn(p.upgrades, 'constructor'), false);
});

test('huge numbers in a run are capped on resume', () => {
  const { run, G, snap } = startedRun();
  snap.player.level = 1e308;
  snap.player.revives = 1e308;
  snap.levelQueue = 1e308;
  snap.pendingChest = 1e308;
  snap.run.time = 1e308;
  G.resumeRun(toCtx(run, snap));
  assert.ok(G.player.level <= 999, `level ${G.player.level}`);
  assert.ok(G.player.revives <= 3, `revives ${G.player.revives}`);
  assert.ok(G.levelQueue <= 50, `levelQueue ${G.levelQueue}`);
  assert.ok(G.pendingChest <= 50, `pendingChest ${G.pendingChest}`);
  assert.ok(G.run.time <= 1e12, `time ${G.run.time}`);
});

test('a __proto__ key in meta does not replace the prototype', () => {
  const { run } = load();
  // written as text, so __proto__ is an own key of the parsed object like in a hand made code
  run('SaveSystem').importCode(encode('{"v":1,"app":"nullwave","save":{"version":1,"meta":{"__proto__":{"choices":1000000000}}},"run":null}'));
  // compared inside the game realm, its Object.prototype is not ours
  assert.equal(run('Object.getPrototypeOf(SaveSystem.data.meta) === Object.prototype'), true);
  assert.equal(run(`Progression.meta('choices')`), 0);
});

test('achievement values from a code become numbers and stay unlocked', () => {
  const storage = new Map();
  const { run } = load({ storage });
  const save = plain(run('SaveSystem.data'));
  save.achievements = { firstRun: '<img src=x>' };
  run('SaveSystem').importCode(codeFor(save));
  const v = load({ storage }).run('SaveSystem.data.achievements.firstRun');
  assert.equal(typeof v, 'number');
  assert.ok(v);
});
