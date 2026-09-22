'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { load, ROOT } = require('./helpers.js');

const placeholders = s => [...String(s).matchAll(/\{(\w+)\}/g)].map(m => m[1]).sort();

// read the table list out of applyData, so a newly translated table is covered without touching this test
function dataTables(run) {
  const specs = [...run('Lang.applyData.toString()').matchAll(/\['(\w+)', (byId\()?(\w+)/g)];
  assert.ok(specs.length >= 10, 'applyData table list not found');
  return specs.map(([, group, byId, name]) => {
    const table = run(name);
    return { group, name, ids: byId ? table.map(x => x.id) : Object.keys(table) };
  });
}

test('every english string has a german one with the same placeholders', () => {
  const { run } = load();
  const en = run('STRINGS_EN'), de = run('STRINGS_DE');
  for (const key of Object.keys(en)) {
    assert.ok(Object.hasOwn(de, key), `missing in STRINGS_DE: ${key}`);
    assert.deepEqual(placeholders(de[key]), placeholders(en[key]), `placeholders differ: ${key}`);
  }
});

test('DATA_DE covers every id of the tables applyData translates', () => {
  const { run } = load();
  const de = run('DATA_DE');
  // overdrive and mastery names are generated from their base card
  const generated = new Set([...Object.keys(run('OVERDRIVE_DEFS')), ...Object.keys(run('MASTERY_DEFS'))]);
  for (const { group, ids } of dataTables(run)) {
    for (const id of ids) {
      if (group === 'upgrades' && generated.has(id)) continue;
      assert.ok(de[group] && Object.hasOwn(de[group], id), `missing DATA_DE.${group}.${id}`);
    }
  }
});

test('every data-i18n key in index.html has a german string', () => {
  const { run } = load();
  const de = run('STRINGS_DE');
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const keys = [...html.matchAll(/data-i18n="([^"]+)"/g)].map(m => m[1]);
  assert.ok(keys.length > 0);
  for (const key of keys) assert.ok(Object.hasOwn(de, key), `missing in STRINGS_DE: ${key}`);
});

test('switching to german and back restores the english data texts exactly', () => {
  const { run } = load();
  const names = dataTables(run).map(t => t.name).join(', ');
  // _en is the cache applyData adds itself; some descriptions are functions, their source stands in for the text
  const texts = () => run(`JSON.stringify([${names}], (k, v) => (k === '_en' ? undefined : typeof v === 'function' ? String(v) : v))`);
  // boot applies the data once in the start language, that is the state players see
  run(`Lang.set('en'); Lang.applyData();`);
  const en = texts();
  run(`Lang.set('de'); Lang.applyData();`);
  assert.notEqual(texts(), en, 'german did not change any text');
  run(`Lang.set('en'); Lang.applyData();`);
  assert.equal(texts(), en);
});
