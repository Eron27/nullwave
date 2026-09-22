'use strict';
// loads the game scripts into a fresh node:vm context, so tests run the real code without a browser

const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.join(__dirname, '..');
// index.html is the source of truth for load order, so new scripts are picked up without touching this file
const SCRIPTS = [...fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8').matchAll(/<script\s+src="([^"]+)"/g)].map(m => m[1]);
const SOURCES = SCRIPTS.map(f => [f, fs.readFileSync(path.join(ROOT, f), 'utf8')]);

// every property and every call returns the proxy again, enough for dom code that only runs at load or in ui
const any = new Proxy(function () {}, {
  get: (t, k) => (k === Symbol.toPrimitive ? () => '' : any),
  set: () => true,
  apply: () => any,
  construct: () => any,
});

function load({ seed = 1, storage = new Map() } = {}) {
  const ctx = vm.createContext({
    window: any,
    document: any,
    localStorage: {
      getItem: k => (storage.has(k) ? storage.get(k) : null),
      setItem: (k, v) => { storage.set(k, String(v)); },
      removeItem: k => { storage.delete(k); },
    },
    navigator: { language: 'en-US', userAgent: 'node-test' },
    // expected warnings from the corrupt-save tests would drown the test report
    console: Object.assign(Object.create(console), { warn() {} }),
    btoa, atob, TextEncoder, TextDecoder,
    // timers never fire: the logic under test does not need them and a pending one would keep node alive
    setTimeout: () => 0,
    clearTimeout: () => {},
    performance,
    requestAnimationFrame: () => 0,
  });
  const run = code => vm.runInContext(code, ctx);
  let seeded = false;
  for (const [file, src] of SOURCES) {
    vm.runInContext(src, ctx, { filename: file });
    // seed as soon as makeRng exists, so load-time randomness is deterministic too
    if (!seeded && run('typeof makeRng') === 'function') {
      run(`Math.random = makeRng(${seed}).next`);
      seeded = true;
    }
  }
  run(`
    for (const k of Object.keys(UI)) if (typeof UI[k] === 'function') UI[k] = () => {};
    UI.showLevelUp = (cards, info) => { UI.levelCards = cards; UI.levelInfo = info; };
    // the pool starts empty and is only filled by setTier
    Particles.setTier(QUALITY_TIERS[0]);
    // same order as Game.boot
    SaveSystem.load();
    Progression.sanitize();
  `);
  return { ctx, run, storage };
}

// objects from the vm realm have their own prototypes, which deepStrictEqual would reject
const plain = x => JSON.parse(JSON.stringify(x));

// hands a value to the game the way localStorage would: as json parsed inside the game realm
const toCtx = (run, x) => run('JSON.parse')(JSON.stringify(x));

module.exports = { load, plain, toCtx, ROOT };
