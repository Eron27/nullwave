'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { load, plain } = require('./helpers.js');

function checkRoll(cards, p, n, chest, defs, seen) {
  assert.equal(cards.length, n);
  const ids = cards.filter(c => c.type !== 'fallback').map(c => c.id);
  assert.equal(new Set(ids).size, ids.length, `duplicate card in ${ids}`);
  for (const c of cards) {
    seen.add(defs[c.id] && defs[c.id].overdrive ? 'overdrive' : c.type);
    if (c.type === 'passive') {
      const d = defs[c.id];
      assert.ok(p.has(c.id) < d.max, `${c.id} offered above max`);
      assert.ok(!d.req || d.req(p), `${c.id} offered without its requirement`);
    }
    if (c.type === 'weaponLevel') {
      const w = p.getWeapon(c.id);
      assert.ok(w.level < w.maxLevel, `${c.id} offered above max level`);
    }
    if (chest) {
      assert.notEqual(c.rarity, 'common', `common ${c.id} in a chest`);
      assert.ok(!(defs[c.id] && defs[c.id].overdrive), `overdrive ${c.id} in a chest`);
    }
  }
}

test('Upgrades.roll keeps its rules over 200 seeded runs', () => {
  const { run } = load({ seed: 7 });
  const G = run('Game'), Upgrades = run('Upgrades'), defs = run('UPGRADE_DEFS');
  const rnd = run('makeRng(99)');
  // every weapon unlocked, so new weapon, level and evolution cards all take part
  run('SaveSystem.data.unlockedWeapons = Object.keys(WEAPON_DEFS)');
  const seen = new Set();
  for (let i = 0; i < 200; i++) {
    G.startRun();
    const p = G.player;
    // up to 120 picks, deep enough for maxed lines, masteries, overdrive and evolutions
    const picks = rnd.int(0, 120);
    for (let k = 0; k <= picks; k++) {
      // random hp lets hp gated cards like nanite repair come and go
      p.hp = Math.max(1, p.stats.maxHp * rnd.next());
      const chest = rnd.chance(0.3);
      const n = rnd.int(3, 5);
      const cards = Upgrades.roll(p, G, n, chest ? 'rare' : null);
      checkRoll(cards, p, n, chest, defs, seen);
      Upgrades.apply(p, G, cards[rnd.int(0, n - 1)]);
    }
  }
  // the rules above only mean something if every kind of card was actually offered
  for (const kind of ['passive', 'overdrive', 'weapon', 'weaponLevel', 'evolve']) assert.ok(seen.has(kind), `no ${kind} card was offered`);
});

test('an empty chest pool falls back to cache and full repair', () => {
  const { run } = load();
  const G = run('Game');
  G.startRun();
  const p = G.player;
  // every line at full rank and the only unlocked weapon maxed and evolved leaves nothing rare to offer
  run('for (const id in UPGRADE_DEFS) Game.player.upgrades[id] = UPGRADE_DEFS[id].max');
  run(`SaveSystem.data.unlockedWeapons = ['pistol']`);
  p.weapons[0].level = p.weapons[0].maxLevel;
  p.weapons[0].evolved = true;
  const cards = plain(run('Upgrades').roll(p, G, 2, 'rare'));
  assert.deepEqual(cards.map(c => [c.type, c.id]), [['fallback', 'cache'], ['fallback', 'fullrepair']]);
});

test('restoreRunState drops unknown anomalies and boons and clamps the rest', () => {
  const { run } = load();
  const r = run('Game').restoreRunState('unit07', {
    anomaly: 'evil', boons: { dmg: 999, hack: 5 }, district: 99, bossesKilled: ['x'],
  });
  assert.equal(r.anomaly, null);
  assert.equal(r.boons.dmg, 4);
  assert.equal(Object.hasOwn(r.boons, 'hack'), false);
  assert.equal(r.district, run('DISTRICTS.length') - 1);
  assert.deepEqual(plain(r.bossesKilled), []);
});

function simulate(seed) {
  const { run } = load({ seed });
  const G = run('Game');
  G.startRun();
  // the aimed start weapon only fires with auto fire, without it nothing dies and the comparison is empty
  G.autoFire = true;
  for (let i = 0; i < 600; i++) G.update(1 / 60);
  const r = G.run;
  return { time: r.time, kills: r.kills, damage: r.damage };
}

test('the same seed plays the same 10 seconds', () => {
  const a = simulate(42), b = simulate(42);
  assert.deepEqual(a, b);
  assert.ok(a.kills > 0, 'nothing happened, the comparison proves little');
});

test('a different seed plays differently, so the seed reaches the game', () => {
  assert.notDeepEqual(simulate(42), simulate(43));
});
