'use strict';
// regression: the guns mounted on the chassis sit beside the aim line. shots used to start at their muzzle and flew
// parallel to the aim, so they passed beside small enemies the player aimed straight at. now a shot keeps its
// gameplay origin and path on the centre line and is only drawn leaving the muzzle of the gun that fired it
const test = require('node:test');
const assert = require('node:assert/strict');
const { load } = require('./helpers.js');

// one case in the game realm: player at the map centre aiming along +x at a frozen swarm bot c.dist px away, the
// tested weapon in mount slot c.slot (weapons that never fire fill the slots before it), auto-fire until it hits
const CASE = `globalThis.muzzleCase = function (c) {
  const G = Game, S = SaveSystem.data;
  if (!S.unlockedCharacters.includes(c.ch)) S.unlockedCharacters.push(c.ch);
  S.selected.character = c.ch;
  G.startRun();
  G.levelQueue = 0;
  G.pendingAnomaly = false;
  G.god = true;
  G.updateDirector = function () {};
  const p = G.player;
  p.level = c.lvl;
  p.weapons.length = 0;
  p.stats.slots = 5;
  if (c.mirror) p.upgrades.mirror = 1;
  const fill = ['arc', 'blackhole', 'railgun', 'pistol', 'rifle', 'shotgun'].filter(id => id !== c.weapon);
  for (let i = 0; i < c.slot; i++) p.addWeapon(fill[i]);
  const w = p.addWeapon(c.weapon);
  Enemies.clear();
  World.clearArea(p.x + c.dist / 2, p.y, c.dist / 2 + 60);
  const e = Enemies.spawn('swarm', p.x + c.dist, p.y, {});
  e.hp = e.maxHp = 1e9;
  e.speed = 0;
  // already there: the railgun's first beam comes before a fresh spawn could be hit
  e.spawnT = 0;
  G.autoFire = true;
  const shots = [];
  const fire = Projectiles.firePlayer;
  Projectiles.firePlayer = function (o) {
    const pr = fire.apply(this, arguments);
    if (o.weapon === w) shots.push({ pr, x: o.x, y: o.y });
    return pr;
  };
  let first = null, muzzle = null;
  try {
    for (let f = 0; f < c.frames && (!first || e.hp === 1e9); f++) {
      for (const o of p.weapons) if (o !== w) o.t = 1e9;
      e.x = p.x + c.dist; e.y = p.y; e.vx = 0; e.vy = 0;
      Input.mouse.x = VIEW_W / 2 + (p.x - G.cam.x) + c.cursor;
      Input.mouse.y = VIEW_H / 2 + (p.y - G.cam.y);
      const n0 = shots.length;
      G.update(1 / 60);
      Input.endFrame();
      if (G.state !== 'playing') G.state = 'playing';
      if (!first && shots.length > n0) {
        const m = Armory.muzzle(p, w, p.aim, 0, [0, 0]);
        const c0 = Math.cos(p.aim), s0 = Math.sin(p.aim);
        muzzle = { lateral: -s0 * (m[0] - p.x) + c0 * (m[1] - p.y) };
        first = shots.slice(n0).map(s => {
          const a = Math.atan2(s.pr.vy, s.pr.vx), ca = Math.cos(a), sa = Math.sin(a);
          return {
            back: ca * c0 + sa * s0 < 0,
            // distance of the spawn point and of the first frame's position from the line through the player along the shot
            lateral: Math.abs(-sa * (s.x - p.x) + ca * (s.y - p.y)),
            lateralNow: Math.abs(-sa * (s.pr.x - p.x) + ca * (s.pr.y - p.y)),
            // where the offset draws the shot at its spawn, relative to the gun's muzzle
            gun: Math.hypot(s.x + s.pr.vox - m[0], s.y + s.pr.voy - m[1]),
            offset: Math.hypot(s.pr.vox, s.pr.voy),
            vt: s.pr.vt,
          };
        });
      }
    }
  } finally {
    Projectiles.firePlayer = fire;
  }
  return { dmg: 1e9 - e.hp, first, muzzle };
};`;

// each gun at distances inside its reach (the shotgun's pellets die after ~250 px, the rifle's bolts after ~700 px)
const GUNS = { pistol: [160, 400, 800], rifle: [160, 400], shotgun: [160] };

for (const ch of ['unit07', 'titan']) {
  test(`${ch}: shots from every mount hit a small enemy on the aim line and are drawn from their gun`, () => {
    const { run } = load({ seed: 7 });
    run(CASE);
    for (const lvl of [1, 38]) {
      for (let slot = 0; slot < 5; slot++) {
        for (const weapon in GUNS) {
          for (const dist of GUNS[weapon]) {
            // the shotgun's even pellet count leaves none exactly on the aim line, so a volley can miss by chance: allow three
            const frames = weapon === 'shotgun' ? 160 : Math.ceil(dist / 12) + 40;
            const c = { ch, lvl, slot, weapon, dist, cursor: 160, frames };
            const r = run(`muzzleCase(${JSON.stringify(c)})`);
            const at = `${weapon} lv${lvl} slot${slot} @${dist}`;
            assert.ok(r.dmg > 0, `${at}: no damage`);
            assert.ok(r.first && r.first.length > 0, `${at}: no shot`);
            // arm and shoulder guns sit well beside the aim line, the chin gun on it
            if (slot < 4) assert.ok(Math.abs(r.muzzle.lateral) > 5, `${at}: muzzle lateral ${r.muzzle.lateral}`);
            else assert.ok(Math.abs(r.muzzle.lateral) < 0.5, `${at}: chin muzzle lateral ${r.muzzle.lateral}`);
            for (const s of r.first) {
              assert.ok(s.lateral < 0.5 && s.lateralNow < 0.5, `${at}: shot off the centre line by ${s.lateral.toFixed(2)} px`);
              assert.ok(s.gun < 0.01, `${at}: drawn ${s.gun.toFixed(2)} px away from the muzzle`);
              assert.ok(s.vt > 0, `${at}: offset already gone in the first frame`);
            }
          }
        }
        // the railgun's damage line stays on the aim line too
        const rail = run(`muzzleCase(${JSON.stringify({ ch, lvl, slot, weapon: 'railgun', dist: 400, cursor: 160, frames: 30 })})`);
        assert.ok(rail.dmg > 0, `railgun lv${lvl} slot${slot}: no damage`);
      }
    }
  });
}

test('shots the mirror upgrade fires backwards are not drawn from a gun', () => {
  const { run } = load({ seed: 7 });
  run(CASE);
  const r = run(`muzzleCase(${JSON.stringify({ ch: 'unit07', lvl: 38, slot: 0, weapon: 'pistol', dist: 160, cursor: 160, frames: 60, mirror: true })})`);
  const back = r.first.filter(s => s.back), front = r.first.filter(s => !s.back);
  assert.ok(back.length > 0 && front.length > 0);
  for (const s of back) assert.equal(s.offset, 0);
  for (const s of front) assert.ok(s.offset > 5);
});
