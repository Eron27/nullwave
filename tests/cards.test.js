'use strict';
// card texts must state the numbers the code applies; "somewhere in the text" keeps secondary numbers from tripping it
const test = require('node:test');
const assert = require('node:assert/strict');
const { load } = require('./helpers.js');

// numbers written as words in the card texts
const WORDS = { one: 1, eine: 1, halved: 50, halbiert: 50 };

function numbers(text) {
  const out = [...text.matchAll(/\d+(?:[.,]\d+)?/g)].map(m => Number(m[0].replace(',', '.')));
  for (const w of text.toLowerCase().match(/[a-zäöüß]+/g) || []) if (Object.hasOwn(WORDS, w)) out.push(WORDS[w]);
  return out;
}

// a change can be written as a raw amount, as percentage points or as a relative change
function mentions(text, before, after) {
  const d = Math.abs(after - before);
  const forms = [d, d * 100, Math.abs(after / before - 1) * 100];
  return numbers(text).some(n => forms.some(f => Math.abs(n - f) < 0.01));
}

test('passive card texts state the stat change Player.recalc applies', () => {
  const { run } = load();
  const defs = run('UPGRADE_DEFS'), de = run('DATA_DE.upgrades');
  const fresh = run('new Player("unit07")');
  const base = fresh.stats;
  const text = d => (typeof d.desc === 'function' ? d.desc(fresh) : d.desc);
  let checked = 0;
  for (const id of Object.keys(defs)) {
    const p = run('new Player("unit07")');
    p.upgrades[id] = 1;
    p.recalc();
    const changed = Object.keys(base).filter(k => p.stats[k] !== base[k]);
    // procs and pick effects live in damageEnemy, killEnemy or onPick, not in recalc
    if (!changed.length) continue;
    checked++;
    for (const k of changed) {
      assert.ok(mentions(text(defs[id]), base[k], p.stats[k]), `${id}.${k}: ${base[k]} -> ${p.stats[k]} not in "${text(defs[id])}"`);
      assert.ok(Object.hasOwn(de, id), `DATA_DE.upgrades.${id} missing`);
      assert.ok(mentions(text(de[id]), base[k], p.stats[k]), `${id}.${k}: ${base[k]} -> ${p.stats[k]} not in "${text(de[id])}"`);
    }
  }
  // guards against recalc silently moving elsewhere and this test checking nothing
  assert.ok(checked >= 30, `only ${checked} upgrades change stats`);
});

test('anomaly boon texts state the boon values', () => {
  const { run } = load();
  const defs = run('ANOMALY_DEFS'), en = run('STRINGS_EN'), de = run('STRINGS_DE');
  for (const id of Object.keys(defs)) {
    for (const [k, v] of Object.entries(defs[id].boons)) {
      for (const [lang, strings] of [['en', en], ['de', de]]) {
        const text = strings[`anom.${id}.boon`];
        assert.ok(text !== undefined && mentions(text, 0, v), `${id}.${k} = ${v} not in ${lang} "${text}"`);
      }
    }
  }
});
