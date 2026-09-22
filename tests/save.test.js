'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { load, plain } = require('./helpers.js');

const SAVE_KEY = 'nullwave.save.v1';
const RUN_KEY = 'nullwave.run.v1';

test('a legacy neon abyss save migrates with its progress intact', () => {
  const legacy = {
    shards: 321,
    meta: { hp: 3, dmg: 2 },
    bosses: { warden: 2, swarmmind: 1 },
    achievements: { firstRun: 1700000000000, warden: 1700000000001 },
    settings: { particles: 'medium', scanlines: true },
  };
  const storage = new Map([['neonAbyssLastSignal.save.v1', JSON.stringify(legacy)]]);
  const { run } = load({ storage });
  const d = plain(run('SaveSystem.data'));
  assert.equal(d.shards, 321);
  assert.deepEqual(d.meta, legacy.meta);
  assert.deepEqual(d.bosses, { warden: 2, swarmmind: 1, conductor: 0, halo: 0, null: 0 });
  assert.deepEqual(d.achievements, legacy.achievements);
  // the old three step particle setting maps onto a fixed effect tier
  assert.equal(d.settings.qualityMode, 'fixed');
  assert.equal(d.settings.qualityTier, 4);
  assert.equal(d.settings.scanlines, 1);
  assert.equal(storage.has('neonAbyssLastSignal.save.v1'), false);
  assert.equal(JSON.parse(storage.get(SAVE_KEY)).shards, 321);
});

test('sanitize clamps numbers, drops unknown keys and bad types', () => {
  const raw = {
    shards: '999',
    meta: { hp: 99, foo: 1 },
    unlockedWeapons: [1, 'arc', 'arc'],
    settings: { master: 5, aspect: '4:3', resolution: 1920 },
  };
  const { run } = load({ storage: new Map([[SAVE_KEY, JSON.stringify(raw)]]) });
  const d = plain(run('SaveSystem.data'));
  // a string is not a shard count, the default wins
  assert.equal(d.shards, 0);
  assert.deepEqual(d.meta, { hp: 5 });
  assert.equal(d.unlockedWeapons.filter(w => w === 'arc').length, 1);
  assert.ok(d.unlockedWeapons.every(w => typeof w === 'string'));
  assert.ok(d.unlockedWeapons.includes('pistol'));
  assert.equal(d.settings.master, 1);
  assert.equal(d.settings.aspect, '16:9');
  assert.equal(d.settings.resolution, 1920);
});

for (const [name, raw] of [['broken json', '{"shards": 5'], ['an array root', '[1, 2, 3]']]) {
  test(`a save with ${name} is kept aside and replaced by defaults`, () => {
    const storage = new Map([[SAVE_KEY, raw]]);
    const { run } = load({ storage });
    assert.equal(run('SaveSystem.corrupted'), true);
    assert.equal(storage.get(SAVE_KEY + '.corrupt'), raw);
    assert.equal(run('SaveSystem.data.shards'), 0);
    assert.equal(JSON.parse(storage.get(SAVE_KEY)).version, 1);
  });
}

function addProgress(run) {
  const d = run('SaveSystem.data');
  d.shards = 1234;
  d.meta.hp = 2;
  d.bosses.warden = 1;
  d.achievements.firstRun = 1700000000000;
  d.settings.language = 'de';
  run('SaveSystem').save();
}

test('export and import round-trip progress and a saved run, unicode included', () => {
  const a = load({ seed: 3 });
  addProgress(a.run);
  a.run('Game').startRun();
  const snap = a.run('Game.snapshot()');
  // the save itself holds no free text, so the run carries text outside latin-1, which a plain btoa cannot encode
  snap.run.note = 'Grüße aus Köln · 数据 · 🚀';
  a.run('SaveSystem').saveRun(snap);
  const code = a.run('SaveSystem').exportCode();
  assert.ok(code.startsWith('NA1-'));

  const b = load({ seed: 4 });
  assert.deepEqual(plain(b.run('SaveSystem').importCode(code)), { ok: true, hadRun: true });
  assert.deepEqual(plain(b.run('SaveSystem.data')), plain(a.run('SaveSystem.data')));
  assert.deepEqual(JSON.parse(b.storage.get(RUN_KEY)), JSON.parse(a.storage.get(RUN_KEY)));
  assert.equal(b.run('SaveSystem.loadRun()').run.note, 'Grüße aus Köln · 数据 · 🚀');
});

test('importing a code without a run clears the saved run of the target', () => {
  const a = load({ seed: 3 });
  addProgress(a.run);
  const code = a.run('SaveSystem').exportCode();

  const b = load({ seed: 4 });
  b.run('Game').startRun();
  assert.equal(b.run('Game.saveRunSnapshot()'), true);
  assert.deepEqual(plain(b.run('SaveSystem').importCode(code)), { ok: true, hadRun: false });
  assert.equal(b.run('SaveSystem.loadRun()'), null);
  assert.deepEqual(plain(b.run('SaveSystem.data')), plain(a.run('SaveSystem.data')));
});

test('invalid codes are rejected and change nothing', () => {
  const { run, storage } = load();
  addProgress(run);
  run('Game').startRun();
  run('Game.saveRunSnapshot()');
  const save = storage.get(SAVE_KEY), saved = storage.get(RUN_KEY), data = JSON.stringify(run('SaveSystem.data'));
  for (const [code, reason] of [['', 'empty'], ['XYZ', 'format'], ['NA1-@@', 'format']]) {
    assert.deepEqual(plain(run('SaveSystem').importCode(code)), { ok: false, reason }, `code ${JSON.stringify(code)}`);
    assert.equal(JSON.stringify(run('SaveSystem.data')), data);
    assert.equal(storage.get(SAVE_KEY), save);
    assert.equal(storage.get(RUN_KEY), saved);
  }
});
