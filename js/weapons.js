'use strict';
// the eight weapons, their level curves, evolutions and firing logic

const WEAPON_DEFS = {
  pistol: {
    id: 'pistol', name: 'Energy Pistol', rarity: 'common', kind: 'aimed', color: '#29e7ff', heavy: false,
    desc: 'Reliable semi-automatic energy sidearm. Accurate and steady.',
    base: { dmg: 14, cd: 0.34, speed: 980, count: 1, spread: 0.1, pierce: 0, size: 5, life: 0.85, kb: 150 },
    levels: [
      { text: '+5 damage.', dmg: 5 },
      { text: '+1 projectile.', count: 1 },
      { text: 'Fires 33% faster.', cdMult: 0.75 },
      { text: '+1 pierce and +6 damage.', pierce: 1, dmg: 6 },
    ],
    evo: { req: 'cycler', name: 'Nova Repeater', desc: 'Fires 3-round bursts of seeking novas that detonate on impact.' },
  },
  rifle: {
    id: 'rifle', name: 'Plasma Rifle', rarity: 'common', kind: 'aimed', color: '#7dff5a', heavy: false,
    desc: 'Rapid-fire plasma stream. Low damage per bolt, relentless pressure.',
    base: { dmg: 6, cd: 0.1, speed: 1080, count: 1, spread: 0.08, jitter: 0.07, pierce: 0, size: 4, life: 0.65, kb: 45 },
    levels: [
      { text: '+2 damage.', dmg: 2 },
      { text: 'Fires 18% faster.', cdMult: 0.85 },
      { text: '+1 projectile.', count: 1 },
      { text: '+1 pierce and +3 damage.', pierce: 1, dmg: 3 },
    ],
    evo: { req: 'velocity', name: 'Photon Storm', desc: 'Twin plasma streams whose bolts ricochet between enemies.' },
  },
  shotgun: {
    id: 'shotgun', name: 'Plasma Shotgun', rarity: 'rare', kind: 'aimed', color: '#ffb13d', heavy: true,
    desc: 'Short-range spread of plasma pellets with brutal knockback.',
    base: { dmg: 9, cd: 0.82, speed: 880, count: 6, spread: 0.6, pierce: 0, size: 5, life: 0.34, kb: 300, drag: 2.2 },
    levels: [
      { text: '+2 pellets.', count: 2 },
      { text: '+4 damage per pellet.', dmg: 4 },
      { text: 'Fires 25% faster.', cdMult: 0.8 },
      { text: '+1 pierce and +2 pellets.', pierce: 1, count: 2 },
    ],
    evo: { req: 'multishot', name: 'Nova Scatter', desc: 'Piercing pellets that burst into plasma explosions.' },
  },
  railgun: {
    id: 'railgun', name: 'Railgun', rarity: 'epic', kind: 'aimed', color: '#c9f1ff', heavy: true,
    desc: 'Hyper-velocity slug. Pierces everything in a line, including shields.',
    base: { dmg: 110, cd: 1.7, range: 1500, width: 16, kb: 420 },
    levels: [
      { text: '+50 damage.', dmg: 50 },
      { text: 'Fires 25% faster.', cdMult: 0.8 },
      { text: '+60% beam width.', widthMult: 1.6 },
      { text: '+90 damage.', dmg: 90 },
    ],
    evo: { req: 'hollow', name: 'Annihilator', desc: 'The beam detonates along its path. Critical hits deal triple damage.' },
  },
  arc: {
    id: 'arc', name: 'Arc Lightning', rarity: 'rare', kind: 'aimed', color: '#9d7bff', heavy: false,
    desc: 'Electricity that leaps between nearby enemies. Shocked enemies take extra damage.',
    base: { dmg: 16, cd: 0.8, chains: 3, jump: 200, range: 520 },
    levels: [
      { text: '+2 chain jumps.', chains: 2 },
      { text: '+8 damage.', dmg: 8 },
      { text: 'Fires 25% faster.', cdMult: 0.8 },
      { text: '+3 chain jumps and +6 damage.', chains: 3, dmg: 6 },
    ],
    evo: { req: 'static', name: 'Tesla Tempest', desc: 'Every jump forks into a second arc. Shocked enemies take +30% damage.' },
  },
  blades: {
    id: 'blades', name: 'Orbiting Blades', rarity: 'rare', kind: 'auto', color: '#ff3df2', heavy: false,
    desc: 'Plasma blades orbit your chassis and shred anything that gets close.',
    base: { dmg: 12, count: 2, radius: 95, rot: 3.2, size: 15, hitCd: 0.36, kb: 170 },
    levels: [
      { text: '+1 blade.', count: 1 },
      { text: '+6 damage.', dmg: 6 },
      { text: '+1 blade and +25% rotation speed.', count: 1, rotMult: 1.25 },
      { text: '+1 blade and +30% orbit radius.', count: 1, radiusMult: 1.3 },
    ],
    evo: { req: 'emitters', name: 'Buzzsaw Halo', desc: 'Eight pulsing saws that sweep outward and shred enemy projectiles.' },
  },
  drones: {
    id: 'drones', name: 'Drone Swarm', rarity: 'epic', kind: 'auto', color: '#ffe066', heavy: false,
    desc: 'Autonomous combat drones that hunt the nearest enemies.',
    base: { dmg: 8, count: 2, cd: 0.55, range: 480, speed: 950, pierce: 0 },
    levels: [
      { text: '+1 drone.', count: 1 },
      { text: '+4 damage.', dmg: 4 },
      { text: 'Drones fire 33% faster.', cdMult: 0.75 },
      { text: '+1 drone and shots pierce 1 enemy.', count: 1, pierce: 1 },
    ],
    evo: { req: 'combatdrone', name: 'Hive Fleet', desc: 'Drones launch seeking micro-missiles that explode on impact.' },
  },
  blackhole: {
    id: 'blackhole', name: 'Black Hole Generator', rarity: 'legendary', kind: 'aimed', color: '#b84dff', heavy: true,
    desc: 'Launches a gravity well that drags enemies together, grinds them down, then collapses.',
    base: { dmg: 7, cd: 4.6, radius: 145, dur: 2.6, pull: 560, burst: 50, range: 540, count: 1 },
    levels: [
      { text: '+25% radius.', radiusMult: 1.25 },
      { text: '+4 tick damage and +40 collapse damage.', dmg: 4, burst: 40 },
      { text: 'Recharges 25% faster.', cdMult: 0.8 },
      { text: '+1 black hole.', count: 1 },
    ],
    evo: { req: 'gravity', name: 'Event Horizon', desc: 'Massive, long-lasting singularities. Enemies destroyed inside them explode.' },
  },
};

class Weapon {
  constructor(id) {
    this.id = id;
    this.def = WEAPON_DEFS[id];
    this.level = 1;
    this.evolved = false;
    this.t = 0.15;
    this.cdNow = 1;
    this.state = {};
    this.burst = 0;
    this.burstT = 0;
    // cosmetic: time of the last shot (recoil and muzzle heat of the mounted model) and the model Armory drew last
    this.kickT = -9;
    this.armSpec = null;
    this.armKey = 0;
    this.compute();
  }

  get maxLevel() { return this.def.levels.length + 1; }

  compute() {
    const d = this.def;
    const s = Object.assign({}, d.base);
    for (let i = 0; i < this.level - 1; i++) {
      const L = d.levels[i];
      for (const k in L) {
        if (k === 'text') continue;
        if (k.endsWith('Mult')) {
          const key = k.slice(0, -4);
          s[key] = (s[key] || 0) * L[k];
        } else {
          s[k] = (s[k] || 0) + L[k];
        }
      }
    }
    if (this.evolved) {
      switch (this.id) {
        case 'pistol': s.dmg *= 1.5; s.cd *= 1.5; break;
        case 'rifle': s.dmg += 3; s.cd *= 0.9; break;
        case 'shotgun': s.count += 4; s.pierce += 2; s.dmg *= 1.2; break;
        case 'railgun': s.dmg *= 1.4; s.width *= 1.4; break;
        case 'arc': s.chains += 3; s.dmg *= 1.2; break;
        case 'blades': s.dmg *= 1.6; s.size *= 1.4; break;
        case 'drones': s.count += 2; s.dmg *= 1.8; s.cd *= 1.25; break;
        case 'blackhole': s.radius *= 1.5; s.dur *= 1.6; s.burst *= 3; s.pull *= 1.3; break;
      }
    }
    this.s = s;
  }

  canEvolve(p) {
    return !this.evolved && this.level >= this.maxLevel && p.has(this.def.evo.req) > 0;
  }

  update(dt, g, p, firing) {
    Weapons.fire[this.id](this, dt, g, p, firing);
  }

  readiness() {
    if (this.def.kind === 'auto') return 1;
    return 1 - U.clamp(this.t / (this.cdNow || 1), 0, 1);
  }
}

// cosmetic emitters are tuned per 60 fps frame; rates scale with dt so every refresh rate looks the same
const WEAPON_FX_FPS = 60;

const Weapons = {
  tmp: [],
  tmp2: [],
  anglesBuf: [0, 0],
  // shared out buffers for Armory.muzzle: shot visuals and the muzzle flash
  mz: [0, 0],
  flashAt: [0, 0],

  angles(p) {
    const b = this.anglesBuf;
    b.length = 1;
    b[0] = p.aim;
    if (p.has('mirror')) { b.length = 2; b[1] = p.aim + Math.PI; }
    return b;
  },

  // cooldown driver that carries remainder time so fast weapons keep their true rate
  tick(w, dt, g, p, firing, shoot) {
    w.t -= dt;
    if (firing) {
      let guard = 0;
      while (w.t <= 0 && guard++ < 4) {
        const cd = w.s.cd / p.attackSpeedMult();
        w.cdNow = cd;
        w.t += cd;
        if (shoot(w, g, p) === false) { w.t = Math.min(w.t, 0.12); break; }
        w.kickT = g.time;
      }
    } else if (w.t < 0) {
      w.t = 0;
    }
  },

  // flash at the muzzle of the weapon's model (behind the player for mirrored shots)
  muzzle(p, w, color, size, a) {
    const ang = a === undefined ? p.aim : a;
    const m = Armory.muzzle(p, w, ang, p.r + 12, this.flashAt);
    Particles.flash(m[0], m[1], size * 2.2, color, 0.08);
    Particles.sparks(m[0], m[1], 2, color, ang, 0.5, 380, 0.12, 1.5);
  },

  // a shot keeps its gameplay origin on the centre line; it is only drawn leaving the muzzle of the gun that fired it
  // (fading offset, see PROJ_VIS_T). mirrored shots get no offset
  fromGun(pr, p, w, a, fwd) {
    const m = Armory.muzzle(p, w, a, fwd, this.mz);
    pr.vox = m[0] - pr.x;
    pr.voy = m[1] - pr.y;
    pr.vt = PROJ_VIS_T;
    return pr;
  },

  fire: {
    pistol(w, dt, g, p, firing) {
      if (w.burst > 0) {
        w.burstT -= dt;
        if (w.burstT <= 0) {
          w.burst--;
          w.burstT = 0.075;
          w.kickT = g.time;
          Weapons.pistolShot(w, g, p);
        }
      }
      Weapons.tick(w, dt, g, p, firing, Weapons.shoot.pistol);
    },

    rifle(w, dt, g, p, firing) {
      Weapons.tick(w, dt, g, p, firing, Weapons.shoot.rifle);
    },

    shotgun(w, dt, g, p, firing) {
      Weapons.tick(w, dt, g, p, firing, Weapons.shoot.shotgun);
    },

    railgun(w, dt, g, p, firing) {
      Weapons.tick(w, dt, g, p, firing, Weapons.shoot.railgun);
    },

    arc(w, dt, g, p, firing) {
      Weapons.tick(w, dt, g, p, firing, Weapons.shoot.arc);
    },

    blades(w, dt, g, p) {
      const s = w.s, st = p.stats, state = w.state;
      state.a = (state.a || 0) + s.rot * Math.sqrt(p.attackSpeedMult()) * dt;
      const count = w.evolved ? 8 + st.projCount : s.count + st.projCount;
      let radius = s.radius * st.area;
      if (w.evolved) radius *= 1.2 + 0.6 * (0.5 + 0.5 * Math.sin(g.time * 2.2));
      const size = s.size * st.size;
      const dmg = s.dmg * p.weaponDamageMult(w);
      const hitCd = Math.max(0.12, (s.hitCd * 2) / count);
      if (!state.pos) state.pos = [];
      const pos = state.pos;
      while (pos.length < count) pos.push({ x: 0, y: 0, a: 0 });
      pos.length = count;
      for (let i = 0; i < count; i++) {
        const a = state.a + (i / count) * TAU;
        const bx = p.x + Math.cos(a) * radius, by = p.y + Math.sin(a) * radius;
        pos[i].x = bx; pos[i].y = by; pos[i].a = a;
        const list = g.grid.query(bx, by, size, Weapons.tmp);
        for (let k = 0; k < list.length; k++) {
          const e = list[k];
          if (e.dead || e.spawnT > 0 || e.untargetable) continue;
          const rr = size + e.r;
          if (U.dist2(bx, by, e.x, e.y) > rr * rr) continue;
          if (e.bladeT > g.time) continue;
          e.bladeT = g.time + hitCd;
          const dx = e.x - p.x, dy = e.y - p.y, dl = Math.hypot(dx, dy) || 1;
          g.damageEnemy(e, dmg, { source: 'blades', weapon: w, kb: s.kb * st.knockback, dirX: dx / dl, dirY: dy / dl, color: w.def.color });
          Particles.sparks(bx, by, 3, w.def.color, a + Math.PI / 2, 0.8, 320, 0.2, 2);
          AudioSys.play('blade');
        }
        if (w.evolved) Projectiles.eraseEnemy(bx, by, size + 8);
      }
    },

    drones(w, dt, g, p) {
      const s = w.s, st = p.stats, state = w.state;
      const count = s.count + st.projCount;
      if (!state.list) state.list = [];
      const list = state.list;
      while (list.length < count) list.push({ x: p.x, y: p.y, t: Math.random() * s.cd, a: 0, phase: Math.random() * TAU, target: null, rt: 0 });
      list.length = count;
      for (let i = 0; i < count; i++) {
        const d = list[i];
        const oa = g.time * 1.3 + (i / count) * TAU;
        const orbit = 62 + 10 * Math.sin(g.time * 2 + d.phase);
        d.x = U.damp(d.x, p.x + Math.cos(oa) * orbit, 7, dt);
        d.y = U.damp(d.y, p.y + Math.sin(oa) * orbit - 8, 7, dt);
        d.rt -= dt;
        if (d.rt <= 0 || !d.target || d.target.dead) {
          d.rt = 0.15;
          d.target = Projectiles.nearestEnemy(g, d.x, d.y, s.range * st.range);
        }
        const tgt = d.target;
        if (tgt && !tgt.dead) d.a = Math.atan2(tgt.y - d.y, tgt.x - d.x);
        d.t -= dt * p.attackSpeedMult();
        if (d.t <= 0) {
          if (!tgt || tgt.dead) { d.t = 0; continue; }
          d.t = s.cd;
          const sp = s.speed * st.projSpeed * (w.evolved ? 0.6 : 1);
          const lead = U.lead(d.x, d.y, tgt.x, tgt.y, tgt.vx || 0, tgt.vy || 0, sp, 0.8);
          const a = Math.atan2(lead[1] - d.y, lead[0] - d.x);
          const dmg = s.dmg * p.weaponDamageMult(w);
          Projectiles.firePlayer({
            x: d.x, y: d.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
            r: w.evolved ? 5 : 3.5, dmg, pierce: s.pierce + st.pierce, life: w.evolved ? 1.4 : 0.8,
            color: w.def.color, weapon: w, kb: 40, homing: w.evolved ? 7 : 0,
            explode: w.evolved ? 62 * st.area : 0, explodeDmg: dmg * 0.8, style: w.evolved ? 'missile' : 'bolt',
          });
          AudioSys.play(w.evolved ? 'missile' : 'drone');
        }
      }
    },

    blackhole(w, dt, g, p, firing) {
      Weapons.tick(w, dt, g, p, firing, Weapons.shoot.blackhole);
    },
  },

  // one volley per cooldown; plain functions so tick needs no closure per weapon per frame
  shoot: {
    pistol(w, g, p) {
      if (w.evolved) { w.burst = 2; w.burstT = 0.075; }
      Weapons.pistolShot(w, g, p);
    },

    rifle(w, g, p) {
      const s = w.s, st = p.stats;
      const count = s.count + st.projCount;
      const dmg = s.dmg * p.weaponDamageMult(w);
      const streams = w.evolved ? 2 : 1;
      const sp = s.speed * st.projSpeed;
      for (const base of Weapons.angles(p)) {
        for (let k = 0; k < streams; k++) {
          const off = streams > 1 ? (k === 0 ? -9 : 9) : 0;
          const ox = Math.cos(base + Math.PI / 2) * off, oy = Math.sin(base + Math.PI / 2) * off;
          for (let i = 0; i < count; i++) {
            const a = base + (i - (count - 1) / 2) * s.spread + U.rand(-s.jitter, s.jitter);
            const pr = Projectiles.firePlayer({
              x: p.x + Math.cos(a) * (p.r + 10) + ox, y: p.y + Math.sin(a) * (p.r + 10) + oy,
              vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
              r: s.size * st.size, dmg, pierce: s.pierce + st.pierce, bounce: st.bounce + (w.evolved ? 2 : 0),
              life: s.life * st.range, color: w.evolved ? '#b8ff9a' : w.def.color, weapon: w, kb: s.kb * st.knockback, len: 1.6,
            });
            // the twin streams leave the model's twin barrels (a third of their real spacing) and spread out
            Weapons.fromGun(pr, p, w, a, p.r + 10);
            pr.vox += ox * 0.35;
            pr.voy += oy * 0.35;
          }
        }
        Weapons.muzzle(p, w, w.def.color, 4, base);
      }
      AudioSys.play('rifle', AudioSys.wopt(w));
    },

    shotgun(w, g, p) {
      const s = w.s, st = p.stats;
      const count = s.count + st.projCount * 2;
      const dmg = s.dmg * p.weaponDamageMult(w);
      for (const base of Weapons.angles(p)) {
        for (let i = 0; i < count; i++) {
          const a = base + (count > 1 ? (i / (count - 1) - 0.5) * s.spread : 0) + U.rand(-0.04, 0.04);
          const sp = s.speed * U.rand(0.85, 1.15) * st.projSpeed;
          const pr = Projectiles.firePlayer({
            x: p.x + Math.cos(a) * (p.r + 10), y: p.y + Math.sin(a) * (p.r + 10),
            vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, drag: s.drag,
            r: s.size * st.size, dmg, pierce: s.pierce + st.pierce, bounce: st.bounce,
            life: s.life * st.range * U.rand(0.9, 1.1), color: w.def.color, weapon: w, kb: s.kb * st.knockback, len: 0.8,
            explode: w.evolved ? 44 * st.area : 0, explodeDmg: dmg * 0.5,
          });
          Weapons.fromGun(pr, p, w, a, p.r + 10);
        }
        Weapons.muzzle(p, w, w.def.color, 10, base);
      }
      p.vx -= Math.cos(p.aim) * 60;
      p.vy -= Math.sin(p.aim) * 60;
      g.shake(0.1);
      AudioSys.play('shotgun', AudioSys.wopt(w));
    },

    railgun(w, g, p) {
      const s = w.s, st = p.stats;
      // multishot never added beams, so it strengthens the one beam instead
      const dmg = s.dmg * p.weaponDamageMult(w) * (1 + 0.2 * st.projCount);
      for (const a of Weapons.angles(p)) {
        const cx = Math.cos(a), cy = Math.sin(a);
        const x1 = p.x + cx * (p.r + 6), y1 = p.y + cy * (p.r + 6);
        const len = s.range * st.range;
        const x2 = x1 + cx * len, y2 = y1 + cy * len;
        const width = s.width * st.size;
        const hits = g.enemiesOnSegment(x1, y1, x2, y2, width / 2);
        for (const e of hits) {
          g.damageEnemy(e, dmg, { source: 'railgun', weapon: w, kb: s.kb * st.knockback, dirX: cx, dirY: cy, pierceShield: true, critMult: w.evolved ? 3 : 0, color: w.def.color });
        }
        // the damage line runs from the centre line, the beam is drawn from the gun's muzzle to the same end
        const m = Armory.muzzle(p, w, a, p.r + 6, Weapons.mz);
        g.addBeamFx(m[0], m[1], x2, y2, width, w.evolved ? '#ffd88a' : w.def.color);
        if (w.evolved) {
          for (let d = 120, k = 0; d < len; d += 150, k++) {
            g.queueExplosion(x1 + cx * d, y1 + cy * d, 75 * st.area, dmg * 0.35, { color: '#ffd88a', source: 'railgun', small: true }, k * 0.02);
          }
        }
        Weapons.muzzle(p, w, w.def.color, 14, a);
      }
      p.vx -= Math.cos(p.aim) * 150;
      p.vy -= Math.sin(p.aim) * 150;
      g.shake(0.22);
      AudioSys.play('rail', AudioSys.wopt(w));
    },

    arc(w, g, p) {
      const s = w.s, st = p.stats;
      const dmg = s.dmg * p.weaponDamageMult(w);
      let any = false;
      for (const base of Weapons.angles(p)) {
        const first = Weapons.arcTarget(g, p, base, s.range * st.range);
        if (!first) continue;
        any = true;
        // the bolt starts at the gun's muzzle; the chain's targets and damage do not depend on it
        const m = Armory.muzzle(p, w, base, p.r, Weapons.mz);
        Weapons.chain(g, w, m[0], m[1], first, s.chains + st.projCount, dmg, s.jump * st.area, w.evolved);
      }
      if (!any) return false;
      AudioSys.play('zap', AudioSys.wopt(w));
    },

    blackhole(w, g, p) {
      const s = w.s, st = p.stats;
      const grav = p.has('gravity');
      const dmgM = p.weaponDamageMult(w);
      const dist = U.clamp(U.dist(p.x, p.y, g.mouseWorld.x, g.mouseWorld.y), 140, s.range * st.range);
      for (const base of Weapons.angles(p)) {
        for (let i = 0; i < s.count; i++) {
          const a = base + (i - (s.count - 1) / 2) * 0.55;
          // the well flies from the projector to the same target point
          const m = Armory.muzzle(p, w, a, 20, Weapons.mz);
          Weapons.spawnWell(g, w, m[0], m[1], p.x + Math.cos(a) * dist, p.y + Math.sin(a) * dist, {
            r: s.radius * st.area * (1 + 0.3 * grav),
            dur: s.dur,
            dmg: s.dmg * dmgM * (1 + 0.25 * grav),
            burst: s.burst * dmgM * (1 + 0.6 * grav),
            pull: s.pull * (1 + 0.4 * grav),
            evolved: w.evolved,
          });
        }
      }
      AudioSys.play('blackhole');
    },
  },

  pistolShot(w, g, p) {
    const s = w.s, st = p.stats;
    const count = s.count + st.projCount;
    const dmg = s.dmg * p.weaponDamageMult(w);
    const sp = s.speed * st.projSpeed * (w.evolved ? 0.8 : 1);
    for (const base of Weapons.angles(p)) {
      for (let i = 0; i < count; i++) {
        const a = base + (i - (count - 1) / 2) * s.spread;
        const pr = Projectiles.firePlayer({
          x: p.x + Math.cos(a) * (p.r + 8), y: p.y + Math.sin(a) * (p.r + 8),
          vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
          r: s.size * st.size * (w.evolved ? 1.3 : 1), dmg, pierce: s.pierce + st.pierce, bounce: st.bounce,
          life: s.life * st.range * (w.evolved ? 1.3 : 1), color: w.evolved ? '#8ff8ff' : w.def.color, weapon: w,
          kb: s.kb * st.knockback, homing: w.evolved ? 6 : 0,
          explode: w.evolved ? 55 * st.area : 0, explodeDmg: dmg * 0.6, style: w.evolved ? 'nova' : 'bolt', len: 1.2,
        });
        Weapons.fromGun(pr, p, w, a, p.r + 8);
      }
      Weapons.muzzle(p, w, w.def.color, 6, base);
    }
    AudioSys.play('pistol', AudioSys.wopt(w));
  },

  arcTarget(g, p, aim, range) {
    const list = g.grid.query(p.x, p.y, range, this.tmp);
    let best = null, bestScore = Infinity;
    for (const e of list) {
      if (e.dead || e.spawnT > 0 || e.untargetable) continue;
      const d = U.dist(p.x, p.y, e.x, e.y);
      if (d > range) continue;
      const ad = Math.abs(U.angleDiff(aim, Math.atan2(e.y - p.y, e.x - p.x)));
      const score = ad > 0.75 ? (d < range * 0.45 ? 5000 + d : Infinity) : ad * 420 + d * 0.5;
      if (score < bestScore) { bestScore = score; best = e; }
    }
    return best;
  },

  chain(g, w, sx, sy, first, jumps, dmg, jumpR, fork) {
    const hit = [first.id];
    const pts = [[sx, sy]];
    let cur = first, k = 1;
    for (let i = 0; i <= jumps && cur; i++) {
      if (k === 1) pts.push([cur.x, cur.y]);
      const cx = cur.x, cy = cur.y;
      g.damageEnemy(cur, dmg * k, { source: 'arc', weapon: w, kb: 40, elem: 'shock', color: w.def.color });
      if (fork && i < jumps) {
        const f = Projectiles.nearestEnemy(g, cx, cy, jumpR, hit);
        if (f) {
          hit.push(f.id);
          g.addBolt([[cx, cy], [f.x, f.y]], w.def.color, 2);
          g.damageEnemy(f, dmg * 0.7, { source: 'arc', weapon: w, kb: 30, elem: 'shock', color: w.def.color });
        }
      }
      const next = Projectiles.nearestEnemy(g, cx, cy, jumpR, hit);
      if (next) {
        hit.push(next.id);
        cur = next;
        k = 1;
      } else if (cur.dead || cur.untargetable) {
        cur = null;
      } else {
        // nothing left to jump to: the remaining jumps hit the same target at 40 %, so a lone enemy or boss still takes real damage
        k = 0.4;
      }
    }
    g.addBolt(pts, w.def.color, 3);
  },

  spawnWell(g, w, x, y, tx, ty, o) {
    g.wells.push({
      x, y, tx, ty, phase: 'fly', t: 0, rot: 0, tick: 0, fx: 0.5, w,
      r: o.r * (o.evolved ? 1 : 1), dur: o.dur, dmg: o.dmg, burst: o.burst, pull: o.pull, evolved: !!o.evolved,
    });
  },

  updateWells(dt, g) {
    for (let i = g.wells.length - 1; i >= 0; i--) {
      const h = g.wells[i];
      h.t += dt;
      h.rot += dt * 5;
      if (h.phase === 'fly') {
        const d = U.dist(h.x, h.y, h.tx, h.ty), step = 950 * dt;
        if (d <= step || World.pointBlocked(h.x, h.y)) {
          h.phase = 'active';
          h.t = 0;
          Particles.ring(h.x, h.y, h.r * 1.4, h.r * 0.3, '#b84dff', 0.35, 5);
        } else {
          h.x += ((h.tx - h.x) / d) * step;
          h.y += ((h.ty - h.y) / d) * step;
          // one trail blob per 60 fps frame, carried as a rate so faster displays do not double it
          h.fx += WEAPON_FX_FPS * dt;
          while (h.fx >= 1) {
            h.fx -= 1;
            Particles.trail(h.x, h.y, '#b84dff', 10, 0.25);
          }
        }
        continue;
      }
      const R = h.r * 1.7;
      const list = g.grid.query(h.x, h.y, R, Weapons.tmp2);
      h.tick -= dt;
      const doTick = h.tick <= 0;
      if (doTick) h.tick = 0.25;
      for (let k = 0; k < list.length; k++) {
        const e = list[k];
        if (e.dead || e.spawnT > 0) continue;
        const dx = h.x - e.x, dy = h.y - e.y;
        const d = Math.hypot(dx, dy) || 1;
        if (d > R) continue;
        const resist = e.isBoss ? 0.06 : 1 - (e.def.kbRes || 0) * 0.7;
        const f = h.pull * (1 - d / R) * resist;
        const move = Math.min(d, f * dt);
        e.x += (dx / d) * move;
        e.y += (dy / d) * move;
        if (doTick && d < h.r) g.damageEnemy(e, h.dmg, { source: 'blackhole', weapon: h.w, kb: 0, color: '#b84dff', inWell: h.evolved, quiet: true });
      }
      // swirl motes: two per 60 fps frame (one on low quality), spawned per sim second
      h.fx += (Particles.quality > 0.5 ? 2 : 1) * WEAPON_FX_FPS * dt;
      while (h.fx >= 1) {
        h.fx -= 1;
        const a = Math.random() * TAU, rr = R * U.rand(0.6, 1);
        const px = h.x + Math.cos(a) * rr, py = h.y + Math.sin(a) * rr;
        const tang = a + Math.PI / 2;
        const pp = Particles.add(px, py, Math.cos(tang) * 160 - Math.cos(a) * 180, Math.sin(tang) * 160 - Math.sin(a) * 180, 0.6, 4, Math.random() < 0.3 ? '#ffffff' : '#b84dff', 0, 0, 0.5);
        if (pp) pp.alpha = 0.8;
      }
      if (h.t >= h.dur) {
        g.damageEnemiesInRadius(h.x, h.y, h.r * 1.25, h.burst, { source: 'blackhole', weapon: h.w, kb: 420, color: '#b84dff', inWell: h.evolved });
        Particles.explosion(h.x, h.y, h.r, '#b84dff');
        Particles.ring(h.x, h.y, h.r * 0.2, h.r * 1.5, '#ffffff', 0.35, 4);
        AudioSys.play('implode');
        g.shake(h.evolved ? 0.35 : 0.2);
        g.wells.splice(i, 1);
      }
    }
  },

  updateSupportDrones(dt, g, p) {
    const n = p.has('combatdrone') + 2 * p.has('m_combatdrone');
    const list = p.supportDrones;
    if (!n) { list.length = 0; return; }
    while (list.length < n) list.push({ x: p.x, y: p.y, t: Math.random(), a: 0, phase: Math.random() * TAU, target: null, rt: 0 });
    for (let i = 0; i < list.length; i++) {
      const d = list[i];
      const oa = -g.time * 0.9 + (i / list.length) * TAU;
      d.x = U.damp(d.x, p.x + Math.cos(oa) * 95, 5, dt);
      d.y = U.damp(d.y, p.y + Math.sin(oa) * 95, 5, dt);
      d.rt -= dt;
      if (d.rt <= 0 || !d.target || d.target.dead) {
        d.rt = 0.2;
        d.target = Projectiles.nearestEnemy(g, d.x, d.y, 430);
      }
      const tgt = d.target;
      if (tgt && !tgt.dead) d.a = Math.atan2(tgt.y - d.y, tgt.x - d.x);
      d.t -= dt * p.attackSpeedMult();
      if (d.t <= 0 && tgt && !tgt.dead) {
        d.t = 0.7;
        const sp = 900 * p.stats.projSpeed;
        Projectiles.firePlayer({
          x: d.x, y: d.y, vx: Math.cos(d.a) * sp, vy: Math.sin(d.a) * sp,
          r: 4, dmg: (10 + p.level * 0.8) * p.stats.dmg, pierce: p.stats.pierce, life: 0.7,
          color: '#5dffea', weapon: null, kb: 60,
        });
        AudioSys.play('drone');
      } else if (d.t < 0) d.t = 0;
    }
  },

  draw(ctx, g, p) {
    const t = g.time;
    for (const h of g.wells) {
      if (h.phase === 'fly') {
        ctx.globalCompositeOperation = 'lighter';
        ctx.drawImage(Glow.get('#b84dff'), h.x - 18, h.y - 18, 36, 36);
        ctx.globalCompositeOperation = 'source-over';
        continue;
      }
      const grow = Math.min(1, h.t / 0.25) * (h.t > h.dur - 0.2 ? Math.max(0.2, (h.dur - h.t) / 0.2) : 1);
      const r = h.r * grow;
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.5;
      ctx.drawImage(Glow.soft('#b84dff'), h.x - r * 1.8, h.y - r * 1.8, r * 3.6, r * 3.6);
      ctx.strokeStyle = '#d9a8ff';
      ctx.lineWidth = 3;
      for (let k = 0; k < 3; k++) {
        ctx.globalAlpha = 0.5 - k * 0.12;
        ctx.beginPath();
        ctx.arc(h.x, h.y, r * (0.55 + k * 0.22), h.rot * (1 + k * 0.3) + k, h.rot * (1 + k * 0.3) + k + 2.2);
        ctx.stroke();
      }
      ctx.globalAlpha = 0.35;
      ctx.strokeStyle = '#b84dff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(h.x, h.y, r, 0, TAU);
      ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = '#000000';
      ctx.beginPath();
      ctx.arc(h.x, h.y, r * 0.3, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.globalAlpha = 0.8;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    if (!p || p.dead) return;
    let blades = null, drones = null;
    const ws = p.weapons;
    for (let i = 0; i < ws.length; i++) {
      const w = ws[i];
      if (w.id === 'blades' && w.state.pos) blades = w;
      else if (w.id === 'drones' && w.state.list) drones = w;
    }
    const sup = p.supportDrones;
    if (!blades && !drones && !sup.length) return;
    // one setTransform per sprite composed from the camera matrix, instead of save/translate/rotate/restore
    const m = ctx.getTransform();
    this.ma = m.a; this.mb = m.b; this.mc = m.c; this.md = m.d; this.me = m.e; this.mf = m.f;
    const bl = blades ? blades.state.pos : null, dl = drones ? drones.state.list : null;
    const bSize = blades ? blades.s.size * p.stats.size : 0;
    const dSize = drones && drones.evolved ? 9 : 7;
    const dColor = WEAPON_DEFS.drones.color, sColor = '#5dffea';

    // halos under everything
    ctx.globalCompositeOperation = 'lighter';
    if (bl) {
      const img = Glow.get(blades.evolved ? '#ff3df2' : blades.def.color), r = bSize * 1.8;
      ctx.globalAlpha = blades.evolved ? 0.5 : 0.4;
      for (let i = 0; i < bl.length; i++) ctx.drawImage(img, bl[i].x - r, bl[i].y - r, r * 2, r * 2);
    }
    if (dl) {
      const img = Glow.get(dColor), r = dSize * 1.8;
      ctx.globalAlpha = 0.35;
      for (let i = 0; i < dl.length; i++) ctx.drawImage(img, dl[i].x - r, dl[i].y - r, r * 2, r * 2);
    }
    if (sup.length) {
      const img = Glow.get(sColor), r = 14;
      ctx.globalAlpha = 0.35;
      for (let i = 0; i < sup.length; i++) ctx.drawImage(img, sup[i].x - r, sup[i].y - r, r * 2, r * 2);
    }

    // solid bodies: saws, drones
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    if (bl && blades.evolved) {
      const f = Armory.field('saw'), k = bSize / f.unit;
      for (let i = 0; i < bl.length; i++) this.put(ctx, f, bl[i].x, bl[i].y, t * 18 + i, k);
    }
    if (dl) {
      const f = Armory.field(drones.evolved ? 'hive' : 'drone'), k = dSize / f.unit;
      for (let i = 0; i < dl.length; i++) this.put(ctx, f, dl[i].x, dl[i].y, dl[i].a, k);
    }
    if (sup.length) {
      const f = Armory.field('escort');
      for (let i = 0; i < sup.length; i++) this.put(ctx, f, sup[i].x, sup[i].y, sup[i].a, 1);
    }

    // plasma blades and lights on top
    ctx.setTransform(this.ma, this.mb, this.mc, this.md, this.me, this.mf);
    ctx.globalCompositeOperation = 'lighter';
    if (dl) {
      // a flash at the gun right after a shot, otherwise a slow blink
      const img = Glow.get(drones.evolved ? '#ff5a3d' : dColor), cd = drones.s.cd;
      for (let i = 0; i < dl.length; i++) {
        const d = dl[i], fired = d.t > cd - 0.1;
        const r = fired ? dSize * 1.3 : dSize * 0.55, off = fired ? dSize * 1.3 : dSize * 0.3;
        ctx.globalAlpha = fired ? 0.9 : 0.35 + 0.35 * Math.sin(t * 6 + d.phase);
        ctx.drawImage(img, d.x + Math.cos(d.a) * off - r, d.y + Math.sin(d.a) * off - r, r * 2, r * 2);
      }
    }
    if (bl && !blades.evolved) {
      const f = Armory.field('blade'), k = bSize / f.unit;
      ctx.globalAlpha = 1;
      for (let i = 0; i < bl.length; i++) this.put(ctx, f, bl[i].x, bl[i].y, bl[i].a + Math.PI / 2, k);
    }
    ctx.setTransform(this.ma, this.mb, this.mc, this.md, this.me, this.mf);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  },

  // camera matrix of the current Weapons.draw, kept as numbers so composing a sprite transform allocates nothing
  ma: 1, mb: 0, mc: 0, md: 1, me: 0, mf: 0,

  // draws a centred orbit sprite at x, y turned by ang and scaled by k
  put(ctx, f, x, y, ang, k) {
    const ma = this.ma, mb = this.mb, mc = this.mc, md = this.md;
    const cos = Math.cos(ang) * k, sin = Math.sin(ang) * k;
    ctx.setTransform(ma * cos + mc * sin, mb * cos + md * sin, mc * cos - ma * sin, md * cos - mb * sin, ma * x + mc * y + this.me, mb * x + md * y + this.mf);
    ctx.drawImage(f.c, f.off, f.off, f.size, f.size);
  },
};
