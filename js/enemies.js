'use strict';
// enemy roster, prerendered sprites, spawning and behaviours

// particle emitters were tuned per 60 fps frame; they now run as rates so density does not follow the frame rate
const ENEMY_FX_FPS = 60;
// separation: regular bodies up to this radius share cells one interaction wide, larger ones query those cells
const SEP_SMALL_R = 26;
const SEP_CELL = SEP_SMALL_R * 2;
const ELITE_FONT = '700 11px ' + FONT_MONO;
// setLineDash copies its argument, so shared arrays avoid a fresh one per frame
const ELITE_DASH = [10, 8];
const NO_DASH = [];

// emitters skip bodies outside the last drawn view, their particles would never be seen
function fxInView(g, x, y) {
  const v = g.view;
  return x > v.x0 && x < v.x1 && y > v.y0 && y < v.y1;
}

// whole particles owed for this step at the given per-second rate; the remainder carries to the next step
function fxTicks(e, rate, dt) {
  e.fxAcc += rate * dt;
  const n = Math.floor(e.fxAcc);
  e.fxAcc -= n;
  return n;
}

const ENEMY_DEFS = {
  crawler: { name: 'Crawler', hp: 12, speed: 165, r: 12, contact: 7, xp: 1, color: '#ff3b6b', kbRes: 0, shape: 'crawler' },
  swarm: { name: 'Swarm Bot', hp: 4, speed: 150, r: 8, contact: 4, xp: 1, xpChance: 0.6, color: '#ff8a3d', kbRes: 0, shape: 'swarm' },
  drone: { name: 'Drone', hp: 18, speed: 140, r: 13, contact: 6, xp: 2, color: '#ffd23f', kbRes: 0.1, shape: 'drone' },
  tank: { name: 'Tank', hp: 150, speed: 62, r: 26, contact: 18, xp: 8, color: '#ff5a36', kbRes: 0.85, shape: 'tank' },
  bomber: { name: 'Bomber', hp: 22, speed: 115, r: 14, contact: 0, xp: 3, color: '#ff2a2a', kbRes: 0.1, shape: 'bomber' },
  sniper: { name: 'Sniper', hp: 26, speed: 120, r: 13, contact: 6, xp: 4, color: '#ff4df0', kbRes: 0.1, shape: 'sniper' },
  shield: { name: 'Shield Unit', hp: 70, speed: 78, r: 18, contact: 12, xp: 5, color: '#4da6ff', kbRes: 0.6, shape: 'shield' },
  teleporter: { name: 'Teleporter', hp: 34, speed: 90, r: 14, contact: 8, xp: 4, color: '#c77dff', kbRes: 0.2, shape: 'teleporter' },
  necro: { name: 'Necro Drone', hp: 50, speed: 105, r: 15, contact: 6, xp: 7, color: '#5dff9a', kbRes: 0.2, shape: 'necro' },
  hunter: { name: 'Elite Hunter', hp: 300, speed: 235, r: 17, contact: 16, xp: 30, color: '#ffe23d', kbRes: 0.7, shape: 'hunter', eliteHp: 3.5 },
  mortar: { name: 'Mortar Unit', hp: 46, speed: 70, r: 17, contact: 8, xp: 5, color: '#ffa53d', kbRes: 0.4, shape: 'mortar' },
  splitter: { name: 'Splitter', hp: 48, speed: 105, r: 17, contact: 10, xp: 4, color: '#3dffd8', kbRes: 0.2, shape: 'splitter' },
  wraith: { name: 'Glitch Wraith', hp: 60, speed: 150, r: 15, contact: 14, xp: 6, color: '#ff0055', kbRes: 0.2, shape: 'wraith' },
  pylon: { name: 'Shield Pylon', hp: 380, speed: 0, r: 20, contact: 0, xp: 10, color: '#7dff5a', kbRes: 1, shape: 'pylon', noCorpse: true },
  leech: { name: 'Leech', hp: 30, speed: 210, r: 11, contact: 5, xp: 3, color: '#c2ff3d', kbRes: 0.05, shape: 'leech' },
  turret: { name: 'Sentry Turret', hp: 210, speed: 0, r: 19, contact: 0, xp: 8, color: '#ff9d3d', kbRes: 1, shape: 'turret' },
  howler: { name: 'Howler', hp: 120, speed: 88, r: 21, contact: 10, xp: 7, color: '#7d5aff', kbRes: 0.5, shape: 'howler' },
  clone: { name: 'Null Echo', hp: 1400, speed: 0, r: 24, contact: 0, xp: 0, color: '#ff0044', kbRes: 1, shape: 'clone', noCorpse: true },
};

function steer(e, dx, dy, speed, dt, rate) {
  const l = Math.hypot(dx, dy) || 1;
  e.vx = U.damp(e.vx, (dx / l) * speed, rate, dt);
  e.vy = U.damp(e.vy, (dy / l) * speed, rate, dt);
}

const AI = {
  crawler(e, dt, g, p) {
    const dx = p.x - e.x, dy = p.y - e.y, d = Math.hypot(dx, dy) || 1;
    const nx = dx / d, ny = dy / d;
    const wig = Math.sin(e.t * 6 + e.id) * 0.55 * Math.min(1, d / 220);
    steer(e, nx - ny * wig, ny + nx * wig, e.speed, dt, 8);
    e.angle = Math.atan2(e.vy, e.vx);
  },

  swarm(e, dt, g, p) {
    const a = Math.atan2(p.y - e.y, p.x - e.x) + Math.sin(e.t * 2.2 + e.id * 0.7) * 0.7;
    steer(e, Math.cos(a), Math.sin(a), e.speed * (0.8 + 0.3 * Math.sin(e.t * 3 + e.id)), dt, 5);
    e.angle = Math.atan2(e.vy, e.vx);
  },

  drone(e, dt, g, p) {
    const dx = p.x - e.x, dy = p.y - e.y, d = Math.hypot(dx, dy) || 1;
    const nx = dx / d, ny = dy / d;
    const rad = d > 360 ? 1 : d < 250 ? -1 : 0;
    if (Math.random() < dt * 0.3) e.strafe *= -1;
    steer(e, nx * rad - ny * e.strafe * 0.8, ny * rad + nx * e.strafe * 0.8, e.speed, dt, 4);
    e.angle = Math.atan2(dy, dx);
    e.cd -= dt;
    if (e.cd <= 0 && d < 640) {
      e.cd = U.rand(2.0, 2.8);
      const sp = 330;
      const lead = U.lead(e.x, e.y, p.x, p.y, p.vx, p.vy, sp, 0.6);
      Enemies.shoot(e, Math.atan2(lead[1] - e.y, lead[0] - e.x), sp, 10);
    }
  },

  tank(e, dt, g, p) {
    const dx = p.x - e.x, dy = p.y - e.y, d = Math.hypot(dx, dy) || 1;
    if (e.state === 'stomp') {
      e.st -= dt;
      e.vx *= 0.85;
      e.vy *= 0.85;
      if (e.st <= 0) {
        e.state = 'move';
        Hazards.wave(e.x, e.y, 440, 200, 22, 14 * g.enemyDmgScale(), { color: e.def.color });
        Particles.ring(e.x, e.y, e.r, e.r * 3, e.def.color, 0.35, 6);
        g.shake(0.1);
        AudioSys.play('slam');
      }
      return;
    }
    steer(e, dx, dy, e.speed, dt, 3);
    e.angle = U.rotateTowards(e.angle, Math.atan2(dy, dx), 1.6 * dt);
    e.cd -= dt;
    if (e.cd <= 0 && d < 250) {
      e.cd = U.rand(4.5, 6);
      e.state = 'stomp';
      e.st = 0.8;
      Hazards.circle(e.x, e.y, 200, 0.8, 0, { color: e.def.color, noBlast: true });
    }
  },

  bomber(e, dt, g, p) {
    const dx = p.x - e.x, dy = p.y - e.y, d = Math.hypot(dx, dy) || 1;
    if (e.state === 'move') {
      steer(e, dx, dy, e.speed, dt, 5);
      e.angle = Math.atan2(dy, dx);
      if (d < 270) {
        e.state = 'prime';
        e.st = 0.55;
        e.chargeA = Math.atan2(dy, dx);
        AudioSys.play('charge');
      }
    } else if (e.state === 'prime') {
      e.vx *= 0.8;
      e.vy *= 0.8;
      e.st -= dt;
      e.chargeA = U.rotateTowards(e.chargeA, Math.atan2(dy, dx), 2.5 * dt);
      e.angle = e.chargeA;
      if (e.st <= 0) { e.state = 'charge'; e.st = 0.75; }
    } else {
      e.vx = Math.cos(e.chargeA) * 520;
      e.vy = Math.sin(e.chargeA) * 520;
      e.st -= dt;
      let n = fxTicks(e, 0.6 * ENEMY_FX_FPS, dt);
      // several owed puffs at low frame rates spread back along this step instead of stacking on one spot
      if (n > 0 && fxInView(g, e.x, e.y)) for (let k = 0; k < n; k++) Particles.trail(e.x - e.vx * dt * k / n, e.y - e.vy * dt * k / n, '#ff5a36', 9, 0.25);
      if (e.st <= 0 || d < e.r + p.r + 8) Enemies.detonate(e, g);
    }
  },

  sniper(e, dt, g, p) {
    const dx = p.x - e.x, dy = p.y - e.y, d = Math.hypot(dx, dy) || 1;
    const nx = dx / d, ny = dy / d;
    if (e.state === 'aim') {
      e.vx *= 0.85;
      e.vy *= 0.85;
      e.st -= dt;
      if (e.st > 0.3) e.aimA = Math.atan2(dy, dx);
      e.angle = e.aimA;
      if (e.st <= 0) {
        Enemies.shoot(e, e.aimA, 1500, 22, { r: 6, color: '#ff4df0' });
        AudioSys.play('sniperShot');
        Particles.sparks(e.x + Math.cos(e.aimA) * e.r, e.y + Math.sin(e.aimA) * e.r, 6, '#ff4df0', e.aimA, 0.4, 500, 0.2, 2);
        e.state = 'move';
        e.cd = U.rand(3.2, 4.2);
      }
      return;
    }
    const rad = d > 640 ? 1 : d < 430 ? -1.2 : 0;
    steer(e, nx * rad - ny * e.strafe * 0.4, ny * rad + nx * e.strafe * 0.4, e.speed, dt, 4);
    e.angle = Math.atan2(dy, dx);
    e.cd -= dt;
    if (e.cd <= 0 && d < 760) {
      e.state = 'aim';
      e.st = 1.15;
      e.aimA = e.angle;
      AudioSys.play('sniperAim');
    }
  },

  shield(e, dt, g, p) {
    const dx = p.x - e.x, dy = p.y - e.y;
    steer(e, dx, dy, e.speed, dt, 3);
    e.angle = U.rotateTowards(e.angle, Math.atan2(dy, dx), 1.6 * dt);
  },

  teleporter(e, dt, g, p) {
    const dx = p.x - e.x, dy = p.y - e.y, d = Math.hypot(dx, dy) || 1;
    if (e.state === 'blinkOut') {
      e.st -= dt;
      e.vx = 0;
      e.vy = 0;
      if (e.st <= 0) {
        e.x = e.tx;
        e.y = e.ty;
        e.state = 'blinkIn';
        e.st = 0.35;
        e.untargetable = false;
        Particles.burst(e.x, e.y, 14, e.def.color, 260, 0.35, 6);
        AudioSys.play('teleport');
      }
      return;
    }
    if (e.state === 'blinkIn') {
      e.st -= dt;
      e.vx = 0;
      e.vy = 0;
      if (e.st <= 0) {
        const n = e.elite ? 12 : 8;
        const off = Math.random() * TAU;
        for (let k = 0; k < n; k++) Enemies.shoot(e, off + (k / n) * TAU, 220, 10, { r: 6, color: '#c77dff', quiet: k > 0 });
        e.state = 'move';
        e.cd = U.rand(3.2, 4.4);
      }
      return;
    }
    const a = Math.atan2(dy, dx) + Math.sin(e.t * 1.7 + e.id) * 1.1;
    steer(e, Math.cos(a), Math.sin(a), e.speed, dt, 3);
    e.angle += dt * 3;
    e.cd -= dt;
    if (e.cd <= 0 && d < 900) {
      const pt = World.randomOpenPoint(p.x, p.y, 130, 200, e.r, 10);
      if (pt && (!g.arena || U.dist(pt[0], pt[1], g.arena.x, g.arena.y) < g.arena.r - e.r)) {
        e.tx = pt[0];
        e.ty = pt[1];
        e.state = 'blinkOut';
        e.st = 0.6;
        e.untargetable = true;
        AudioSys.play('teleport');
      } else {
        e.cd = 1;
      }
    }
  },

  necro(e, dt, g, p) {
    const dx = p.x - e.x, dy = p.y - e.y, d = Math.hypot(dx, dy) || 1;
    if (e.state === 'channel') {
      e.vx *= 0.8;
      e.vy *= 0.8;
      e.st -= dt;
      const c = e.corpse;
      // the motes fly from the corpse to the necro, so either end being visible is enough
      let n = fxTicks(e, 0.7 * ENEMY_FX_FPS, dt);
      if (n > 0 && (fxInView(g, c.x, c.y) || fxInView(g, e.x, e.y))) {
        while (n-- > 0) Particles.add(c.x + U.rand(-10, 10), c.y + U.rand(-10, 10), (e.x - c.x) * 1.4, (e.y - c.y) * 1.4, 0.5, 5, '#5dff9a', 0, 0, 0);
      }
      if (e.st <= 0) {
        Enemies.spawn(c.type, c.x, c.y, { revived: true, hpFrac: 0.6 });
        Particles.ring(c.x, c.y, 60, 6, '#5dff9a', 0.45, 3);
        AudioSys.play('revive');
        e.state = 'move';
        e.cd = U.rand(4.5, 6);
        if (e.elite) {
          const c2 = g.findCorpse(e.x, e.y, 420);
          if (c2) Enemies.spawn(c2.type, c2.x, c2.y, { revived: true, hpFrac: 0.6 });
        }
      }
      return;
    }
    const nx = dx / d, ny = dy / d;
    const rad = d > 520 ? 1 : d < 380 ? -1 : 0;
    steer(e, nx * rad - ny * e.strafe * 0.5, ny * rad + nx * e.strafe * 0.5, e.speed, dt, 3);
    e.angle = Math.atan2(dy, dx);
    e.cd -= dt;
    if (e.cd <= 0) {
      const c = g.findCorpse(e.x, e.y, 380);
      if (c) {
        e.state = 'channel';
        e.st = 1.2;
        e.corpse = c;
        c.used = true;
      } else {
        e.cd = 1;
      }
    }
  },

  hunter(e, dt, g, p) {
    const dx = p.x - e.x, dy = p.y - e.y, d = Math.hypot(dx, dy) || 1;
    const nx = dx / d, ny = dy / d;
    if (e.state === 'windup') {
      e.vx *= 0.8;
      e.vy *= 0.8;
      e.st -= dt;
      e.angle = e.dashA;
      if (e.st <= 0) {
        e.state = 'dash';
        e.st = 0.4;
        AudioSys.play('dash');
      }
      return;
    }
    if (e.state === 'dash') {
      e.vx = Math.cos(e.dashA) * 820;
      e.vy = Math.sin(e.dashA) * 820;
      e.st -= dt;
      let n = fxTicks(e, ENEMY_FX_FPS, dt);
      if (n > 0 && fxInView(g, e.x, e.y)) for (let k = 0; k < n; k++) Particles.trail(e.x - e.vx * dt * k / n, e.y - e.vy * dt * k / n, e.def.color, e.r, 0.2);
      if (e.st <= 0) {
        e.state = 'move';
        e.cd = U.rand(2.2, 3);
        e.vx *= 0.3;
        e.vy *= 0.3;
      }
      return;
    }
    const rad = d > 260 ? 1 : d < 180 ? -0.8 : 0;
    if (Math.random() < dt * 0.4) e.strafe *= -1;
    steer(e, nx * rad - ny * e.strafe, ny * rad + nx * e.strafe, e.speed, dt, 6);
    e.angle = Math.atan2(dy, dx);
    e.cd -= dt;
    e.cd2 -= dt;
    if (e.cd <= 0 && d < 420) {
      e.state = 'windup';
      e.st = 0.5;
      e.dashA = Math.atan2(dy, dx);
      Hazards.line(e.x, e.y, e.x + Math.cos(e.dashA) * 340, e.y + Math.sin(e.dashA) * 340, e.r * 2, 0.5, e.def.color);
    } else if (e.cd2 <= 0 && d < 620) {
      e.cd2 = U.rand(1.6, 2.4);
      const lead = U.lead(e.x, e.y, p.x, p.y, p.vx, p.vy, 430, 0.8);
      const a = Math.atan2(lead[1] - e.y, lead[0] - e.x);
      for (let k = 0; k < 3; k++) Enemies.shoot(e, a + (k - 1) * 0.12, 430, 12, { delay: k * 0.08, color: '#ffe23d', quiet: k > 0 });
    }
  },

  mortar(e, dt, g, p) {
    const dx = p.x - e.x, dy = p.y - e.y, d = Math.hypot(dx, dy) || 1;
    const nx = dx / d, ny = dy / d;
    const rad = d > 560 ? 1 : d < 380 ? -1 : 0;
    steer(e, nx * rad - ny * e.strafe * 0.3, ny * rad + nx * e.strafe * 0.3, e.speed, dt, 3);
    e.angle = Math.atan2(dy, dx);
    e.cd -= dt;
    if (e.cd <= 0 && d < 820) {
      e.cd = U.rand(3, 4);
      let tx = p.x + p.vx * 0.9 + U.rand(-40, 40), ty = p.y + p.vy * 0.9 + U.rand(-40, 40);
      if (g.arena) [tx, ty] = g.clampPointToArena(tx, ty, 40);
      Hazards.circle(tx, ty, 78, 1.15, 18 * g.enemyDmgScale(), { color: '#ffa53d', shake: 0.08 });
      g.addShell(e.x, e.y, tx, ty, 1.15, '#ffa53d');
      AudioSys.play('mortar');
    }
  },

  splitter(e, dt, g, p) {
    const dx = p.x - e.x, dy = p.y - e.y;
    const a = Math.atan2(dy, dx) + Math.sin(e.t * 2 + e.id) * 0.35;
    steer(e, Math.cos(a), Math.sin(a), e.speed, dt, 4);
    e.angle += dt * 1.5;
  },

  wraith(e, dt, g, p) {
    const dx = p.x - e.x, dy = p.y - e.y;
    e.st -= dt;
    if (e.st <= 0) {
      e.phased = !e.phased;
      e.st = e.phased ? 1.3 : U.rand(2, 2.6);
      e.untargetable = e.phased;
      Particles.burst(e.x, e.y, 10, e.def.color, 200, 0.3, 5);
      if (e.phased) AudioSys.play('corrupt');
    }
    const sp = e.speed * (e.phased ? 1.5 : 1);
    const a = Math.atan2(dy, dx) + (e.phased ? Math.sin(e.t * 5 + e.id) * 0.6 : 0);
    steer(e, Math.cos(a), Math.sin(a), sp, dt, 5);
    e.angle = a;
    e.contact = e.phased ? 0 : e.baseContact;
  },

  pylon(e, dt, g) {
    // contract jammers have no boss to orbit, they simply hold their spot
    if (!e.owner) {
      if (!e.contractTarget) { e.dead = true; return; }
      e.vx = 0;
      e.vy = 0;
      return;
    }
    if (e.owner.dead) { e.dead = true; return; }
    e.orbitA += dt * 0.8;
    e.x = e.owner.x + Math.cos(e.orbitA) * 175;
    e.y = e.owner.y + Math.sin(e.orbitA) * 175;
    e.vx = 0;
    e.vy = 0;
  },

  // clamps onto the player and drains until it is shaken off or destroyed
  leech(e, dt, g, p) {
    const dx = p.x - e.x, dy = p.y - e.y, d = Math.hypot(dx, dy) || 1;
    e.angle = Math.atan2(dy, dx);
    if (e.state === 'latched') {
      e.x = p.x + Math.cos(e.orbitA) * (p.r + 10);
      e.y = p.y + Math.sin(e.orbitA) * (p.r + 10);
      e.orbitA += dt * 1.6;
      e.vx = 0;
      e.vy = 0;
      e.st -= dt;
      e.cd -= dt;
      if (e.cd <= 0) {
        e.cd = 0.6;
        p.takeDamage(e.contact * 0.85, g);
        Particles.sparks(e.x, e.y, 4, '#c2ff3d', null, TAU, 220, 0.3, 2);
      }
      // a dash shakes it loose, which is the counterplay
      if (e.st <= 0 || p.dashT > 0 || p.dead) {
        e.state = 'move';
        e.cd2 = 1.6;
        const a2 = Math.random() * TAU;
        e.vx = Math.cos(a2) * 320;
        e.vy = Math.sin(a2) * 320;
      }
      return;
    }
    e.cd2 -= dt;
    steer(e, dx, dy, e.speed, dt, 7);
    if (d < p.r + e.r + 4 && e.cd2 <= 0) {
      e.state = 'latched';
      e.st = 3.2;
      e.cd = 0.25;
      e.orbitA = Math.atan2(e.y - p.y, e.x - p.x);
      AudioSys.play('enemyShoot');
    }
  },

  // static, but it leads its shots, so standing still is punished
  turret(e, dt, g, p) {
    e.vx = 0;
    e.vy = 0;
    const dx = p.x - e.x, dy = p.y - e.y, d = Math.hypot(dx, dy) || 1;
    e.angle = U.rotateTowards(e.angle, Math.atan2(dy, dx), 2.4 * dt);
    if (d > 900) return;
    e.cd -= dt;
    if (e.cd > 0) return;
    e.cd = U.rand(2.6, 3.6);
    e.state = 'fire';
    const bd = g.enemyDmgScale();
    const lead = d / 620;
    const tx = p.x + p.vx * lead, ty = p.y + p.vy * lead;
    const base = Math.atan2(ty - e.y, tx - e.x);
    Hazards.line(e.x, e.y, e.x + Math.cos(base) * 900, e.y + Math.sin(base) * 900, 2, 0.45, '#ff9d3d');
    for (let k = 0; k < 3; k++) {
      Projectiles.fireEnemy({
        x: e.x, y: e.y, vx: Math.cos(base) * 620, vy: Math.sin(base) * 620,
        r: 6, dmg: 9 * bd, color: '#ff9d3d', delay: 0.45 + k * 0.11,
      });
    }
    AudioSys.play('enemyShoot');
  },

  // pushes the player around and speeds up everything near it
  howler(e, dt, g, p) {
    const dx = p.x - e.x, dy = p.y - e.y, d = Math.hypot(dx, dy) || 1;
    e.angle = Math.atan2(dy, dx);
    const want = d > 360 ? 1 : d < 220 ? -0.7 : 0;
    steer(e, dx * want, dy * want, e.speed, dt, 3);
    e.cd -= dt;
    if (e.cd > 0) return;
    e.cd = U.rand(3.4, 4.6);
    Hazards.wave(e.x, e.y, 420, 330, 26, 8 * g.enemyDmgScale(), { color: '#7d5aff' });
    Particles.ring(e.x, e.y, 12, 60, '#7d5aff', 0.4, 5);
    AudioSys.play('charge');
    for (const o of Enemies.list) {
      if (o === e || o.dead || o.isBoss) continue;
      if (U.dist(o.x, o.y, e.x, e.y) < 340) o.haste = 2.6;
    }
  },

  clone(e, dt, g, p) {
    e.life -= dt;
    if (e.life <= 0 || !e.owner || e.owner.dead) {
      Particles.burst(e.x, e.y, 20, '#ff0044', 300, 0.5, 6);
      e.dead = true;
      return;
    }
    const dx = p.x - e.x, dy = p.y - e.y, d = Math.hypot(dx, dy) || 1;
    const nx = dx / d, ny = dy / d;
    const rad = d > 340 ? 1 : d < 240 ? -1 : 0;
    if (Math.random() < dt * 0.5) e.strafe *= -1;
    steer(e, nx * rad - ny * e.strafe * 0.7, ny * rad + nx * e.strafe * 0.7, 150, dt, 4);
    e.angle = Math.atan2(dy, dx);
    e.cd -= dt;
    if (e.cd <= 0) {
      e.cd = U.rand(1.6, 2.4);
      const bd = g.bossDmg();
      if (d < 230) {
        Hazards.sector(e.x, e.y, e.angle, 1.8, 160, 0.5, 18 * bd, { color: '#ff3d7a', owner: e });
      } else {
        for (let k = 0; k < 3; k++) {
          const a = e.angle + (k - 1) * 0.18;
          Projectiles.fireEnemy({ x: e.x, y: e.y, vx: Math.cos(a) * 320, vy: Math.sin(a) * 320, r: 7, dmg: 14 * bd, color: '#ff3d7a' });
        }
        AudioSys.play('enemyShoot');
      }
    }
  },
};

const Enemies = {
  list: [],
  nextId: 0,
  sprites: {},

  init() { this.buildSprites(); },

  // loadDistrict clears right after generating the new map, the natural moment to swap the district's sprite set
  clear() {
    this.list.length = 0;
    this.ensureSprites();
  },

  spawn(type, x, y, o) {
    o = o || {};
    const d = ENEMY_DEFS[type];
    const g = Game;
    const elite = !!o.elite;
    const hpScale = o.hpScale !== undefined ? o.hpScale : g.enemyHpScale();
    const e = {
      id: ++this.nextId, type, def: d,
      x, y, vx: 0, vy: 0, kx: 0, ky: 0,
      r: d.r * (elite ? 1.4 : 1),
      speed: d.speed * U.rand(0.92, 1.08) * (elite ? 1.1 : 1) * (1 + (g.run ? g.run.district : 0) * 0.06) * (1 + Anomalies.mod(g, 'enemySpeed')),
      maxHp: d.hp * hpScale * (elite ? d.eliteHp || 6 : 1), hp: 1,
      contact: d.contact * g.enemyDmgScale() * (elite ? 1.4 : 1),
      xp: d.xp * (elite ? 12 : 1),
      elite, revived: !!o.revived, dead: false, isBoss: false, untargetable: false,
      flash: 0, spawnT: o.noSpawnAnim ? 0 : 0.45, t: Math.random() * 10,
      state: 'move', st: 0, cd: U.rand(0.8, 2.2), cd2: U.rand(1, 2), angle: Math.random() * TAU,
      strafe: Math.random() < 0.5 ? 1 : -1,
      burn: 0, burnDps: 0, burnTick: 0, freeze: 0, stun: 0, shock: 0, bladeT: 0, lastText: null,
      invuln: 0, vulnerable: 0, orbitA: 0, owner: null, life: 0, phased: false, haste: 0,
      // emitter accumulator, starts half a particle in so a 60 fps step emits on its first frame
      fxAcc: 0.5,
    };
    e.baseSpeed = e.speed;
    e.hp = e.maxHp * (o.hpFrac || 1);
    e.baseContact = e.contact;
    if (type === 'wraith') e.st = U.rand(1.5, 2.5);
    // elite art is baked here, outside the draw pass; spriteSet stays empty in headless tests.
    // ponytail: an elite the district does not schedule bakes on its first spawn (~10 ms), prebake it in buildSprites if that hitch shows
    if (elite && this.spriteSet) {
      this.ensureSprites();
      if (!this.sprites[d.shape].elite) this.buildElite(d.shape);
    }
    this.list.push(e);
    return e;
  },

  shoot(e, a, speed, dmg, o) {
    o = o || {};
    Projectiles.fireEnemy({
      x: e.x + Math.cos(a) * (e.r + 4), y: e.y + Math.sin(a) * (e.r + 4),
      vx: Math.cos(a) * speed, vy: Math.sin(a) * speed,
      dmg: dmg * Game.enemyDmgScale() * (e.elite ? 1.3 : 1), r: o.r || 6, color: o.color || '#ff2a55', delay: o.delay || 0, life: o.life || 3.5,
    });
    if (!o.quiet) AudioSys.play('enemyShoot');
  },

  // bomber self-destruct: hurts the player and nearby enemies, no reward
  detonate(e, g) {
    if (e.dead) return;
    e.dead = true;
    const r = 95;
    const p = g.player;
    if (p && U.dist2(p.x, p.y, e.x, e.y) < Math.pow(r + p.r * 0.5, 2)) p.takeDamage(22 * g.enemyDmgScale(), e);
    g.damageEnemiesInRadius(e.x, e.y, r, 30 * g.enemyHpScale(), { source: 'explosion', kb: 300, color: '#ff5a36', exclude: e });
    Particles.explosion(e.x, e.y, r, '#ff5a36');
    g.shake(0.2);
    AudioSys.play('explosion');
  },

  onDeath(e, g) {
    if (e.type === 'bomber') {
      g.queueExplosion(e.x, e.y, 95 * g.player.stats.explosionMult, 30 * g.enemyHpScale(), { color: '#ff5a36', source: 'explosion' }, 0.05);
    } else if (e.type === 'splitter') {
      for (let k = 0; k < (e.elite ? 6 : 3); k++) {
        const a = (k / 3) * TAU + Math.random();
        const s = this.spawn('swarm', e.x + Math.cos(a) * 12, e.y + Math.sin(a) * 12, { noSpawnAnim: true });
        s.kx = Math.cos(a) * 260;
        s.ky = Math.sin(a) * 260;
      }
    } else if (e.type === 'clone') {
      const bd = g.bossDmg();
      for (let k = 0; k < 12; k++) {
        const a = (k / 12) * TAU;
        Projectiles.fireEnemy({ x: e.x, y: e.y, vx: Math.cos(a) * 230, vy: Math.sin(a) * 230, r: 7, dmg: 12 * bd, color: '#ff3d7a' });
      }
    }
  },

  update(dt, g) {
    const p = g.player;
    const ets = g.enemyTimeScale;
    const list = this.list;
    // per-call constants, not per enemy
    const edt = dt * ets;
    const kd = Math.exp(-7 * dt);
    for (let i = 0; i < list.length; i++) {
      const e = list[i];
      if (e.dead) continue;
      e.t += edt;
      if (e.flash > 0) e.flash -= dt;
      if (e.invuln > 0) e.invuln -= dt;
      if (e.vulnerable > 0) e.vulnerable -= dt;
      if (e.spawnT > 0) { e.spawnT -= dt; continue; }

      if (e.burn > 0) {
        e.burn -= dt;
        e.burnTick -= dt;
        if (e.burnTick <= 0) {
          e.burnTick = 0.33;
          g.damageEnemy(e, e.burnDps * 0.33, { source: 'burn', kb: 0, color: '#ff7a1a', noCrit: true, quiet: true, noProc: true });
          if (Math.random() < 0.6) Particles.add(e.x + U.rand(-e.r, e.r) * 0.6, e.y, 0, -60, 0.4, 6, '#ff7a1a', 0, 0, 1);
          if (e.dead) continue;
        }
      }
      if (e.shock > 0) e.shock -= dt;
      let stunned = false;
      if (e.freeze > 0) { e.freeze -= dt; stunned = true; }
      if (e.stun > 0) { e.stun -= dt; stunned = true; }
      if (e.isBoss) stunned = false;

      if (e.haste > 0) {
        e.haste -= dt;
        e.speed = e.baseSpeed * 1.45;
        if (Math.random() < 0.15 * ENEMY_FX_FPS * dt && fxInView(g, e.x, e.y)) Particles.add(e.x + U.rand(-8, 8), e.y + U.rand(-8, 8), 0, -40, 0.3, 4, '#7d5aff', 0, 0, 1);
      } else if (e.baseSpeed && e.speed !== e.baseSpeed) e.speed = e.baseSpeed;

      if (e.isBoss) e.boss.update(edt, g);
      else if (!stunned && p && !p.dead) AI[e.type](e, edt, g, p);
      else { e.vx *= 0.85; e.vy *= 0.85; }
      if (e.dead) continue;

      e.x += e.vx * edt + e.kx * dt;
      e.y += e.vy * edt + e.ky * dt;
      e.kx *= kd;
      e.ky *= kd;

      if (e.speed > 0 && !e.isBoss && World.resolveCircle(e) && p) {
        const tx = -e._ny, ty = e._nx;
        const sgn = tx * (p.x - e.x) + ty * (p.y - e.y) >= 0 ? 1 : -1;
        e.x += tx * sgn * e.speed * 0.55 * edt;
        e.y += ty * sgn * e.speed * 0.55 * edt;
      }
      if (g.arena && e.type !== 'pylon') g.clampToArena(e);
      // shock sparks used to come from drawing; bosses draw themselves and never emitted them
      if (e.shock > 0 && !e.isBoss && Math.random() < 0.25 * ENEMY_FX_FPS * dt && fxInView(g, e.x, e.y)) {
        Particles.sparks(e.x, e.y, 1, '#b9a2ff', null, TAU, 200, 0.12, 1.5);
      }

      if (e.contact > 0 && p && !p.dead && !stunned) {
        const rr = e.r + p.r * 0.75;
        if (U.dist2(e.x, e.y, p.x, p.y) < rr * rr) p.takeDamage(e.contact, e);
      }
    }
    this.separate(g);
    let w = 0;
    for (let i = 0; i < list.length; i++) if (!list[i].dead) list[w++] = list[i];
    list.length = w;
  },

  // separation buffers, grown when the crowd outgrows them and reused every step
  sepHead: new Int32Array(1024),
  sepNext: new Int32Array(512),
  sepCell: new Int32Array(512),
  sepBig: [],

  // pushes overlapping bodies apart. regular bodies go into a cell list built once per call; each scans its own
  // chain after itself plus four forward neighbour cells, so every pair is tested once. bosses and bodies wider
  // than SEP_SMALL_R look up the cells they can reach and test each other directly.
  separate(g) {
    const list = this.list, len = list.length;
    if (this.sepNext.length < len) {
      this.sepNext = new Int32Array(len * 2);
      this.sepCell = new Int32Array(len * 2);
    }
    const next = this.sepNext, cellOf = this.sepCell, big = this.sepBig;
    big.length = 0;
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity, smalls = 0;
    for (let i = 0; i < len; i++) {
      const e = list[i];
      cellOf[i] = -1;
      if (e.dead || e.spawnT > 0 || e.type === 'pylon') continue;
      if (e.isBoss || e.r > SEP_SMALL_R) { big.push(e); continue; }
      cellOf[i] = 0;
      smalls++;
      if (e.x < minX) minX = e.x;
      if (e.x > maxX) maxX = e.x;
      if (e.y < minY) minY = e.y;
      if (e.y > maxY) maxY = e.y;
    }
    if (smalls === 0 && big.length < 2) return;

    let head = this.sepHead, cols = 0, rows = 0, stride = 0, inv = 0;
    if (smalls > 0) {
      // cells stay at least one interaction wide; a very spread crowd gets coarser cells instead of a huge table.
      // an empty border column on both sides and an empty row below let the forward neighbours skip bounds checks
      inv = 1 / Math.max(SEP_CELL, (maxX - minX) / 255, (maxY - minY) / 255);
      cols = (((maxX - minX) * inv) | 0) + 1;
      rows = (((maxY - minY) * inv) | 0) + 1;
      stride = cols + 2;
      const cells = stride * (rows + 1);
      if (head.length < cells) head = this.sepHead = new Int32Array(Math.max(cells, head.length * 2));
      head.fill(-1, 0, cells);
      for (let i = 0; i < len; i++) {
        if (cellOf[i] < 0) continue;
        const e = list[i];
        // | 0 floors the non-negative offsets and sends a stray NaN to the first cell instead of breaking a chain
        const c = (((e.y - minY) * inv) | 0) * stride + (((e.x - minX) * inv) | 0) + 1;
        cellOf[i] = c;
        next[i] = head[c];
        head[c] = i;
      }
      for (let i = 0; i < len; i++) {
        const c = cellOf[i];
        if (c < 0) continue;
        const e = list[i];
        for (let k = 0; k < 5; k++) {
          // k 0: rest of the own chain, then right, below-left, below, below-right
          let j = k === 0 ? next[i] : head[k === 1 ? c + 1 : c + stride + k - 3];
          for (; j >= 0; j = next[j]) {
            const o = list[j];
            const dx = o.x - e.x, dy = o.y - e.y;
            const rr = e.r + o.r;
            const d2 = dx * dx + dy * dy;
            if (d2 >= rr * rr) continue;
            if (d2 < 0.01) {
              // the old pass nudged the lower id of a coincident pair
              const lo = e.id < o.id ? e : o;
              lo.x += U.rand(-1, 1);
              lo.y += U.rand(-1, 1);
              continue;
            }
            const d = Math.sqrt(d2);
            const push = (rr - d) * 0.6;
            const nx = dx / d, ny = dy / d;
            const we = o.r / rr, wo = e.r / rr;
            e.x -= nx * push * we;
            e.y -= ny * push * we;
            o.x += nx * push * wo;
            o.y += ny * push * wo;
          }
        }
      }
    }

    for (let b = 0; b < big.length; b++) {
      const B = big[b];
      if (smalls > 0) {
        const reach = B.r + SEP_SMALL_R;
        const x0 = Math.max(0, Math.floor((B.x - reach - minX) * inv)), x1 = Math.min(cols - 1, Math.floor((B.x + reach - minX) * inv));
        const y0 = Math.max(0, Math.floor((B.y - reach - minY) * inv)), y1 = Math.min(rows - 1, Math.floor((B.y + reach - minY) * inv));
        for (let cy = y0; cy <= y1; cy++) {
          for (let cx = x0; cx <= x1; cx++) {
            for (let j = head[cy * stride + cx + 1]; j >= 0; j = next[j]) this.sepPair(list[j], B);
          }
        }
      }
      for (let b2 = b + 1; b2 < big.length; b2++) {
        const o = big[b2];
        if (!B.isBoss) this.sepPair(B, o);
        else if (!o.isBoss) this.sepPair(o, B);
      }
    }
  },

  // one pair outside the cell list; e is never a boss, and a boss o pushes one-sided like before
  sepPair(e, o) {
    const dx = o.x - e.x, dy = o.y - e.y;
    const rr = e.r + o.r;
    const d2 = dx * dx + dy * dy;
    if (d2 >= rr * rr) return;
    if (d2 < 0.01) {
      const lo = o.isBoss || e.id < o.id ? e : o;
      lo.x += U.rand(-1, 1);
      lo.y += U.rand(-1, 1);
      return;
    }
    const d = Math.sqrt(d2);
    const push = (rr - d) * 0.6;
    const nx = dx / d, ny = dy / d;
    if (o.isBoss) {
      e.x -= nx * push * 1.6;
      e.y -= ny * push * 1.6;
    } else {
      const we = o.r / rr, wo = e.r / rr;
      e.x -= nx * push * we;
      e.y -= ny * push * we;
      o.x += nx * push * wo;
      o.y += ny * push * wo;
    }
  },

  // ---------- rendering ----------

  // reused every frame, so drawing allocates nothing once warm
  vis: [],
  eliteLabels: {},
  eliteLang: '',

  // regular enemies draw in passes, so each canvas state is set once per pass instead of per enemy.
  // layering, bottom to top: bosses, underlays (aim lines, channels, tethers, spawn beams, blink markers),
  // all shadows, elite and revived auras, elite rings, all sprites, additive overlays, hp bars, elite labels
  draw(ctx, g, v) {
    const t = g.time;
    const list = this.list, vis = this.vis;
    vis.length = 0;
    for (let i = 0; i < list.length; i++) {
      const e = list[i];
      if (e.dead) continue;
      const m = e.r * 3 + 40;
      if (e.x + m < v.x0 || e.x - m > v.x1 || e.y + m < v.y0 || e.y - m > v.y1) {
        if (!(e.type === 'sniper' && e.state === 'aim')) continue;
      }
      // bosses draw first with the camera transform, so adds around them stay readable on top
      if (e.isBoss) e.boss.draw(ctx, g);
      else vis.push(e);
    }
    const n = vis.length;
    if (n === 0) return;
    this.ensureSprites();
    // tracked locally so a pass only touches the canvas when a value really changes
    let lit = false, ga = 1;

    for (let i = 0; i < n; i++) {
      const e = vis[i], type = e.type;
      if (type === 'sniper' && e.state === 'aim') {
        if (!lit) { ctx.globalCompositeOperation = 'lighter'; lit = true; }
        const k = 1 - e.st / 1.15;
        const locked = e.st <= 0.3;
        ctx.strokeStyle = locked ? '#ffffff' : '#ff4df0';
        ga = locked ? (Math.sin(t * 60) > 0 ? 0.9 : 0.4) : 0.15 + k * 0.4;
        ctx.globalAlpha = ga;
        ctx.lineWidth = locked ? 2.5 : 1.5;
        ctx.beginPath();
        ctx.moveTo(e.x, e.y);
        ctx.lineTo(e.x + Math.cos(e.aimA) * 1500, e.y + Math.sin(e.aimA) * 1500);
        ctx.stroke();
      } else if (type === 'necro' && e.state === 'channel' && e.corpse) {
        if (!lit) { ctx.globalCompositeOperation = 'lighter'; lit = true; }
        ctx.strokeStyle = '#5dff9a';
        ctx.globalAlpha = 0.4 + 0.3 * Math.sin(t * 20);
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(e.x, e.y);
        ctx.lineTo(e.corpse.x, e.corpse.y);
        ctx.stroke();
        ctx.globalAlpha = ga = 0.6;
        ctx.drawImage(Glow.get('#5dff9a'), e.corpse.x - 26, e.corpse.y - 26, 52, 52);
      } else if (type === 'teleporter' && e.state === 'blinkOut') {
        if (lit) { ctx.globalCompositeOperation = 'source-over'; lit = false; }
        const k = 1 - e.st / 0.6;
        ctx.strokeStyle = e.def.color;
        ga = 0.5 + 0.4 * Math.sin(t * 30);
        ctx.globalAlpha = ga;
        ctx.lineWidth = 2;
        // ring and cross never overlap (the ring is at least 14 wide), so one stroke matches the old two
        ctx.beginPath();
        ctx.arc(e.tx, e.ty, e.r * (2.4 - k * 1.4), 0, TAU);
        ctx.moveTo(e.tx - 10, e.ty); ctx.lineTo(e.tx + 10, e.ty);
        ctx.moveTo(e.tx, e.ty - 10); ctx.lineTo(e.tx, e.ty + 10);
        ctx.stroke();
      } else if (type === 'pylon' && e.owner && !e.owner.dead) {
        if (!lit) { ctx.globalCompositeOperation = 'lighter'; lit = true; }
        ctx.strokeStyle = '#7dff5a';
        ga = 0.35 + 0.2 * Math.sin(t * 15 + e.id);
        ctx.globalAlpha = ga;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(e.x, e.y);
        ctx.lineTo(e.owner.x, e.owner.y);
        ctx.stroke();
      }
      if (e.spawnT > 0) {
        if (!lit) { ctx.globalCompositeOperation = 'lighter'; lit = true; }
        const k = 1 - e.spawnT / 0.45;
        const a = (1 - k) * 0.6;
        if (ga !== a) { ctx.globalAlpha = a; ga = a; }
        ctx.fillStyle = e.def.color;
        ctx.fillRect(e.x - e.r * 0.4, e.y - 220 * (1 - k), e.r * 0.8, 220 * (1 - k));
      }
    }
    if (lit) { ctx.globalCompositeOperation = 'source-over'; lit = false; }
    if (ga !== 1) { ctx.globalAlpha = 1; ga = 1; }

    if (g.fx.shadows) {
      // one path and one fill for every drop shadow; overlapping shadows merge instead of darkening further
      let any = false;
      ctx.beginPath();
      for (let i = 0; i < n; i++) {
        const e = vis[i], r = e.r;
        if (r < 14) continue;
        const cx = e.x + 3, cy = e.y + r * 0.85, rx = r * 1.05;
        ctx.moveTo(cx + rx, cy);
        ctx.ellipse(cx, cy, rx, r * 0.4, 0, 0, TAU);
        any = true;
      }
      if (any) {
        ctx.fillStyle = 'rgba(0,0,0,0.35)';
        ctx.fill();
      }
    }

    const eliteA = 0.45 + 0.15 * Math.sin(t * 5);
    let elites = 0, auraElite = null, auraRevived = null;
    for (let i = 0; i < n; i++) {
      const e = vis[i];
      if (!e.elite && !e.revived) continue;
      if (!lit) { ctx.globalCompositeOperation = 'lighter'; lit = true; }
      const r3 = e.r * 3;
      if (e.elite) {
        elites++;
        if (!auraElite) auraElite = Glow.soft('#ffc83d');
        if (ga !== eliteA) { ctx.globalAlpha = eliteA; ga = eliteA; }
        ctx.drawImage(auraElite, e.x - r3, e.y - r3, e.r * 6, e.r * 6);
      } else {
        if (!auraRevived) auraRevived = Glow.soft('#5dff9a');
        if (ga !== 0.3) { ctx.globalAlpha = 0.3; ga = 0.3; }
        ctx.drawImage(auraRevived, e.x - r3, e.y - r3, e.r * 6, e.r * 6);
      }
    }
    if (lit) { ctx.globalCompositeOperation = 'source-over'; lit = false; }
    if (ga !== 1) { ctx.globalAlpha = 1; ga = 1; }
    if (elites > 0) {
      // every elite ring in one dashed path; the dash restarts per ring, as it did per stroke
      ctx.strokeStyle = '#ffc83d';
      ctx.lineWidth = 2;
      ctx.setLineDash(ELITE_DASH);
      ctx.lineDashOffset = -t * 40;
      ctx.beginPath();
      for (let i = 0; i < n; i++) {
        const e = vis[i];
        if (!e.elite) continue;
        const R = e.r + 10;
        ctx.moveTo(e.x + R, e.y);
        ctx.arc(e.x, e.y, R, 0, TAU);
      }
      ctx.stroke();
      ctx.setLineDash(NO_DASH);
      ctx.lineDashOffset = 0;
    }

    // one setTransform per sprite composed from the camera matrix, instead of save/translate/rotate/restore
    const cam = ctx.getTransform();
    const ma = cam.a, mb = cam.b, mc = cam.c, md = cam.d, me = cam.e, mf = cam.f;
    const sprites = this.sprites;
    for (let i = 0; i < n; i++) {
      const e = vis[i];
      let spr = sprites[e.def.shape];
      if (e.elite) spr = spr.elite || this.buildElite(e.def.shape);
      let s = e.r / spr.r, alpha = 1, x = e.x;
      if (e.type === 'teleporter' && e.state === 'blinkOut') alpha = Math.max(0.05, e.st / 0.6);
      if (e.spawnT > 0) {
        const k = 1 - e.spawnT / 0.45;
        alpha = k;
        s *= 0.4 + 0.6 * k;
      }
      if (e.type === 'wraith') {
        if (e.phased) alpha = 0.3 + 0.12 * Math.sin(t * 30);
        if (Math.random() < 0.15) x += U.rand(-6, 6);
      }
      if (ga !== alpha) { ctx.globalAlpha = alpha; ga = alpha; }
      const cos = Math.cos(e.angle) * s, sin = Math.sin(e.angle) * s, y = e.y;
      ctx.setTransform(ma * cos + mc * sin, mb * cos + md * sin, mc * cos - ma * sin, md * cos - mb * sin, ma * x + mc * y + me, mb * x + md * y + mf);
      // two-frame animation, phase-shifted per enemy; frozen bodies hold still
      const img = e.flash > 0 ? spr.flash
        : e.freeze > 0 || ((e.t * spr.rate + e.id * 0.37) | 0) % 2 === 0 ? spr.f0 : spr.f1;
      ctx.drawImage(img, spr.off, spr.off, spr.size, spr.size);
    }
    ctx.setTransform(ma, mb, mc, md, me, mf);
    if (ga !== 1) { ctx.globalAlpha = 1; ga = 1; }

    // additive overlays. shield arcs gather into one path while the glows draw (drawImage leaves the path alone)
    const bomberA = Math.sin(t * 40) > 0 ? 0.9 : 0.3;
    let shields = 0, glowDrone = null, glowBomber = null, glowHunter = null, glowFreeze = null, glowBurn = null;
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const e = vis[i], type = e.type, r = e.r;
      if (type === 'shield') {
        const R = r + 10, a0 = e.angle - 1;
        ctx.moveTo(e.x + Math.cos(a0) * R, e.y + Math.sin(a0) * R);
        ctx.arc(e.x, e.y, R, a0, e.angle + 1);
        shields++;
      } else if (type === 'drone' && e.cd < 0.3) {
        if (!lit) { ctx.globalCompositeOperation = 'lighter'; lit = true; }
        if (!glowDrone) glowDrone = Glow.get('#ff2a55');
        if (ga !== 1) { ctx.globalAlpha = 1; ga = 1; }
        ctx.drawImage(glowDrone, e.x + Math.cos(e.angle) * r - 9, e.y + Math.sin(e.angle) * r - 9, 18, 18);
      } else if (type === 'bomber' && e.state !== 'move') {
        if (!lit) { ctx.globalCompositeOperation = 'lighter'; lit = true; }
        if (!glowBomber) glowBomber = Glow.get('#ff2a2a');
        if (ga !== bomberA) { ctx.globalAlpha = bomberA; ga = bomberA; }
        ctx.drawImage(glowBomber, e.x - r * 2.2, e.y - r * 2.2, r * 4.4, r * 4.4);
      } else if (type === 'hunter' && e.state === 'windup') {
        if (!lit) { ctx.globalCompositeOperation = 'lighter'; lit = true; }
        if (!glowHunter) glowHunter = Glow.get('#ffe23d');
        if (ga !== 0.8) { ctx.globalAlpha = 0.8; ga = 0.8; }
        ctx.drawImage(glowHunter, e.x - r * 2.5, e.y - r * 2.5, r * 5, r * 5);
      }
      if (e.freeze > 0) {
        if (!lit) { ctx.globalCompositeOperation = 'lighter'; lit = true; }
        if (!glowFreeze) glowFreeze = Glow.get('#9fe8ff');
        if (ga !== 0.7) { ctx.globalAlpha = 0.7; ga = 0.7; }
        ctx.drawImage(glowFreeze, e.x - r * 1.6, e.y - r * 1.6, r * 3.2, r * 3.2);
      }
      if (e.burn > 0) {
        if (!lit) { ctx.globalCompositeOperation = 'lighter'; lit = true; }
        if (!glowBurn) glowBurn = Glow.get('#ff7a1a');
        const a = 0.35 + 0.2 * Math.sin(t * 20 + e.id);
        if (ga !== a) { ctx.globalAlpha = a; ga = a; }
        ctx.drawImage(glowBurn, e.x - r * 1.3, e.y - r * 1.5, r * 2.6, r * 2.6);
      }
    }
    if (shields > 0) {
      if (!lit) { ctx.globalCompositeOperation = 'lighter'; lit = true; }
      ctx.strokeStyle = '#7ad7ff';
      ctx.globalAlpha = 0.3;
      ctx.lineWidth = 12;
      ctx.stroke();
      ctx.globalAlpha = ga = 0.95;
      ctx.lineWidth = 3.5;
      ctx.stroke();
    }
    if (lit) ctx.globalCompositeOperation = 'source-over';
    if (ga !== 1) ctx.globalAlpha = 1;

    // hp bars: all backgrounds first, then the fills, switching colour only when it changes
    let bars = 0;
    for (let i = 0; i < n; i++) {
      const e = vis[i];
      if (!hasHpBar(e)) continue;
      if (bars++ === 0) ctx.fillStyle = 'rgba(0,0,0,0.7)';
      const w = Math.max(30, e.r * 2.4);
      ctx.fillRect(e.x - w / 2 - 1, e.y - e.r - 17, w + 2, 6);
    }
    if (bars > 0) {
      let fill = '';
      for (let i = 0; i < n; i++) {
        const e = vis[i];
        if (!hasHpBar(e)) continue;
        const w = Math.max(30, e.r * 2.4);
        const col = e.elite ? '#ffc83d' : e.def.color;
        if (col !== fill) { ctx.fillStyle = col; fill = col; }
        ctx.fillRect(e.x - w / 2, e.y - e.r - 16, w * U.clamp(e.hp / e.maxHp, 0, 1), 4);
      }
    }

    if (elites > 0) {
      // labels only change with the language, so they are built once per type instead of every frame
      if (this.eliteLang !== Lang.code) {
        this.eliteLang = Lang.code;
        this.eliteLabels = {};
      }
      const labels = this.eliteLabels;
      ctx.font = ELITE_FONT;
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffc83d';
      for (let i = 0; i < n; i++) {
        const e = vis[i];
        if (!e.elite) continue;
        let label = labels[e.type];
        if (label === undefined) {
          label = Lang.t('msg.elitePrefix', { name: e.def.name.replace(/^Elite[- ]/i, '').toUpperCase() });
          labels[e.type] = label;
        }
        ctx.fillText(label, e.x, e.y - e.r - 24);
      }
    }
  },

  // ---------- sprite sets ----------

  // district id the current set was baked for; stays empty until init, so headless tests never touch a canvas
  spriteSet: '',

  // two animation frames and a white hit flash per type, in the faction look of the current district.
  // only that district's set is kept
  buildSprites() {
    const dist = World.d, set = dist.id, sprites = {};
    for (const key in ENEMY_DEFS) {
      const d = ENEMY_DEFS[key];
      if (!sprites[d.shape]) sprites[d.shape] = bakeSprite(d.shape, d.r, d.color, set, false);
    }
    this.sprites = sprites;
    this.spriteSet = set;
    // elites the district schedules are baked now, so no ~10 ms bake lands in a fight. anomalies and contracts
    // send elite hunters anywhere
    const lists = [[{ type: 'hunter', elite: true }], dist.surge || []];
    for (const e of dist.elites || []) lists.push(e.pack);
    for (const list of lists) {
      for (const item of list) {
        if (item.elite && Object.hasOwn(ENEMY_DEFS, item.type) && !sprites[ENEMY_DEFS[item.type].shape].elite) this.buildElite(ENEMY_DEFS[item.type].shape);
      }
    }
  },

  // a string compare per call; the rebuild itself runs once per district change
  ensureSprites() {
    if (this.spriteSet && this.spriteSet !== World.d.id) this.buildSprites();
  },

  // elites get their own art, baked at their real size so the sprite pass draws them unscaled
  buildElite(shape) {
    const spr = this.sprites[shape];
    for (const key in ENEMY_DEFS) {
      const d = ENEMY_DEFS[key];
      if (d.shape !== shape) continue;
      spr.elite = bakeSprite(shape, d.r * 1.4, d.color, this.spriteSet, true);
      break;
    }
    return spr.elite;
  },
};

// elites and big bodies show a health bar once damaged
function hasHpBar(e) {
  return (e.elite || e.maxHp >= 120 || e.type === 'pylon' || e.type === 'clone') && e.hp < e.maxHp;
}

// ---------- enemy art ----------
// everything below only runs while a sprite is baked (district change, first elite of a type), so it may allocate

const SPRITE_SS = 2;
const GOLD = '#ffc83d';
const GOLD_DK = '#6e4508';

// frame swaps per second of the two-frame animation (legs, rotors, flames, pulses)
// two-frame flips above ~8 per second read as flicker, not motion, so fast movers stay at a calm step rate
const SHAPE_FPS = {
  crawler: 6, swarm: 7, drone: 8, tank: 5, bomber: 3, sniper: 2.5, shield: 2, teleporter: 4, necro: 2.5,
  hunter: 7, mortar: 2, splitter: 2.5, wraith: 5, pylon: 3, leech: 5, turret: 2, howler: 4, clone: 5,
};

// how far a shape's art can reach, in body radii, before district add-ons and glow; sizes the bake canvas
const SHAPE_REACH = { sniper: 2.1, howler: 2.0, clone: 1.5 };

// district factions. every type keeps its silhouette and identity colour; the district picks the material, the
// outline treatment, the glow hue and the motifs painted around (under), onto (skin, clipped to the hull) and over
// each body. accent colours come from the district palette in world.js
const ENEMY_STYLES = {
  // 01: scrap bots patched from street junk, flickering neon tubes, gang graffiti, wires and bent antennas
  streets: { mat: 'matte', base: '#1a2140', tint: 0.26, spec: '#aebdff', glow: '', rim: 'broken', under: ['wires', 'antenna'], skin: ['patch', 'graffiti'], over: [] },
  // 02: heavy riveted plate steel in a dark frame, hazard paint, rust and hot exhausts
  factory: { mat: 'steel', base: '#4d4036', tint: 0.16, spec: '#ffe2bc', glow: '#ff8a2a', rim: 'frame', under: ['pipes'], skin: ['rust', 'hazard', 'rivets'], over: [] },
  // 03: corroded hulls with bioluminescent growth, water beads, trailing weed, fins and portholes
  sublevel: { mat: 'matte', base: '#14403e', tint: 0.18, spec: '#b8f8ff', glow: '#3dd6ff', rim: 'wet', under: ['fins', 'strands'], skin: ['corrosion', 'algae', 'droplets'], over: ['porthole'] },
  // 04: polished chrome with circuit traces, holo panels, a doubled hologram outline and pixel glitches
  datacenter: { mat: 'chrome', base: '#3c5056', tint: 0.12, spec: '#f0fdff', glow: '', rim: 'holo', under: [], skin: ['circuit', 'holo'], over: ['pixels'] },
  // 05: sleek corporate lacquer with pearl trim, swept winglets and a small halo emitter
  spire: { mat: 'lacquer', base: '#443352', tint: 0.18, spec: '#fff4fb', glow: '#ffd9f2', rim: 'pearl', under: ['halo', 'wings'], skin: ['sheen', 'pinstripe'], over: [] },
  // 06: corrupted flesh-metal with thorns, veins, glowing void cracks and extra eyes
  abyss: { mat: 'flesh', base: '#2e0c2a', tint: 0.26, spec: '#ff7ab0', glow: '#b84dff', rim: 'void', under: ['thorns'], skin: ['veins', 'cracks'], over: ['eyes'] },
};

function hashStr(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

function bakeSprite(shape, r, color, set, elite) {
  const style = Object.hasOwn(ENEMY_STYLES, set) ? ENEMY_STYLES[set] : ENEMY_STYLES.streets;
  const dist = DISTRICTS.find(d => d.id === set) || DISTRICTS[0];
  const rate = SHAPE_FPS[shape] || 0;
  const raw0 = bakeFrame(shape, r, color, style, dist.pal, 0, elite, set);
  const raw1 = rate > 0 ? bakeFrame(shape, r, color, style, dist.pal, 1, elite, set) : raw0;
  // both frames share one square, trimmed to what was really drawn
  const half = Math.max(spriteReach(raw0), rate > 0 ? spriteReach(raw1) : 0) + 1;
  const f0 = cropSprite(raw0, half), f1 = rate > 0 ? cropSprite(raw1, half) : f0;
  const size = (half * 2) / SPRITE_SS;
  // off is the centred draw offset, so the sprite pass does not halve the size per enemy
  return { f0, f1, flash: flashSprite(f0), size, off: -size / 2, r, rate, elite: null };
}

function bakeFrame(shape, r, color, style, pal, frame, elite, set) {
  const S = SPRITE_SS;
  const side = Math.ceil(r * (SHAPE_REACH[shape] || 1.5) + 8 + Math.max(8, r * 0.6)) * 2 * S;
  const art = document.createElement('canvas');
  art.width = art.height = side;
  const a = art.getContext('2d', { willReadFrequently: true });
  a.setTransform(S, 0, 0, S, side / 2, side / 2);
  a.lineJoin = 'round';
  a.lineCap = 'round';
  Art.begin(style, pal, color, r, frame, elite, hashStr(set + ':' + shape + (elite ? ':e' : '')), side / 2);
  SHAPES[shape](a, r, color, frame, elite);
  const out = document.createElement('canvas');
  out.width = out.height = side;
  const o = out.getContext('2d', { willReadFrequently: true });
  // one soft halo around the whole silhouette gives the neon look without blurring every part
  o.shadowColor = U.rgba(style.glow ? U.mix(color, style.glow, 0.45) : color, 0.5);
  o.shadowBlur = 6 * S;
  o.drawImage(art, 0, 0);
  return out;
}

// largest distance of a visible pixel from the centre, per axis, in canvas pixels
function spriteReach(c) {
  const w = c.width, mid = w / 2;
  const px = c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, w).data;
  let reach = 0;
  for (let y = 0; y < w; y++) {
    const row = y * w * 4;
    let x0 = -1, x1 = -1;
    for (let x = 0; x < w; x++) if (px[row + x * 4 + 3] > 3) { x0 = x; break; }
    if (x0 < 0) continue;
    for (let x = w - 1; x >= x0; x--) if (px[row + x * 4 + 3] > 3) { x1 = x; break; }
    reach = Math.max(reach, Math.abs(y + 0.5 - mid), mid - x0, x1 + 1 - mid);
  }
  if (reach >= mid - 1) console.warn('enemy sprite touches its bake canvas edge');
  return Math.ceil(reach);
}

function cropSprite(raw, half) {
  const c = document.createElement('canvas');
  c.width = c.height = half * 2;
  const o = raw.width / 2 - half;
  c.getContext('2d').drawImage(raw, o, o, half * 2, half * 2, 0, 0, half * 2, half * 2);
  return c;
}

// white over the whole silhouette and halo; a little of the art shows through so the flash keeps its shape
function flashSprite(src) {
  const c = document.createElement('canvas');
  c.width = c.height = src.width;
  const g = c.getContext('2d');
  g.drawImage(src, 0, 0);
  g.globalCompositeOperation = 'source-atop';
  g.fillStyle = 'rgba(255,255,255,0.86)';
  g.fillRect(0, 0, c.width, c.height);
  return c;
}

function pPoly(r, pts) {
  const p = new Path2D();
  p.moveTo(pts[0] * r, pts[1] * r);
  for (let i = 2; i < pts.length; i += 2) p.lineTo(pts[i] * r, pts[i + 1] * r);
  p.closePath();
  return p;
}

function pEll(x, y, rx, ry, rot) {
  const p = new Path2D();
  p.ellipse(x, y, rx, ry, rot || 0, 0, TAU);
  return p;
}

function pCirc(x, y, rad) {
  const p = new Path2D();
  p.arc(x, y, rad, 0, TAU);
  return p;
}

function pLine(pts) {
  const p = new Path2D();
  p.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) p.lineTo(pts[i], pts[i + 1]);
  return p;
}

// rounded rectangle by hand, Path2D.roundRect is missing in older browsers
function pRound(x, y, w, h, rad) {
  const p = new Path2D();
  p.moveTo(x + rad, y);
  p.arcTo(x + w, y, x + w, y + h, rad);
  p.arcTo(x + w, y + h, x, y + h, rad);
  p.arcTo(x, y + h, x, y, rad);
  p.arcTo(x, y, x + w, y, rad);
  p.closePath();
  return p;
}

// regular polygon, first corner at angle a0
function pNgon(x, y, rad, n, a0) {
  const p = new Path2D();
  for (let k = 0; k < n; k++) {
    const a = a0 + (k / n) * TAU;
    if (k === 0) p.moveTo(x + Math.cos(a) * rad, y + Math.sin(a) * rad);
    else p.lineTo(x + Math.cos(a) * rad, y + Math.sin(a) * rad);
  }
  p.closePath();
  return p;
}

// painting kit for one bake: palette, style and frame of the sprite being drawn
const Art = {
  st: null, P: null, f: 0, el: false, r: 0, rng: null, off: 0,

  begin(style, pal, color, r, frame, elite, seed, off) {
    this.st = style;
    this.f = frame;
    this.el = elite;
    this.r = r;
    this.off = off;
    this.rng = makeRng(seed);
    const b = style.base, t = style.tint;
    const d = U.mix(b, color, t * 0.55), m = U.mix(U.mix(b, style.spec, 0.08), color, t * 1.1);
    const l = U.mix(U.mix(b, style.spec, 0.28), color, t * 1.1 + 0.16), l2 = U.mix(l, style.spec, 0.35);
    this.P = {
      c: color, d, m, l, h: U.mix(color, '#ffffff', 0.5), w: U.mix(color, '#ffffff', 0.85),
      tones: [d, m, l, l2],
      edges: [U.mix(d, '#000000', 0.5), U.mix(m, '#000000', 0.45), U.mix(l, '#000000', 0.4)],
      spec: style.spec, bevel: U.rgba(style.spec, 0.4), shine: U.mix(l2, style.spec, 0.6),
      a1: pal.edge, a2: pal.edge2, a3: pal.line,
    };
  },

  // outline width grows gently with the body
  lw(r) { return 0.75 + r * 0.04; },

  glow(ctx, color, b) {
    ctx.shadowColor = color;
    ctx.shadowBlur = b * SPRITE_SS;
  },

  // canvas pixel test for a point in sprite units
  inside(ctx, path, x, y) {
    return ctx.isPointInPath(path, x * SPRITE_SS + this.off, y * SPRITE_SS + this.off);
  },

  // material fill of one body part. lvl 0 hull, 1 armour plate, 2 raised plate
  fill(ctx, path, x, y, rad, lvl) {
    const P = this.P, mat = this.st.mat;
    const lo = P.tones[lvl], hi = P.tones[lvl + 1], edge = P.edges[lvl];
    let g;
    if (mat === 'chrome') {
      // mirror bands read as polished metal
      g = ctx.createLinearGradient(x - rad * 0.35, y - rad, x + rad * 0.35, y + rad);
      g.addColorStop(0, edge);
      g.addColorStop(0.26, hi);
      g.addColorStop(0.38, P.shine);
      g.addColorStop(0.5, lo);
      g.addColorStop(0.78, hi);
      g.addColorStop(1, edge);
    } else {
      g = ctx.createRadialGradient(x + rad * 0.2, y - rad * 0.35, 0, x, y, rad * 1.25);
      const top = mat === 'flesh' ? U.mix(hi, P.a1, 0.3) : U.mix(hi, P.spec, mat === 'lacquer' ? 0.35 : 0.18);
      g.addColorStop(0, top);
      g.addColorStop(0.3, hi);
      g.addColorStop(0.72, lo);
      g.addColorStop(1, edge);
    }
    ctx.fillStyle = g;
    ctx.fill(path);
    ctx.save();
    ctx.clip(path);
    // soft specular spot, stronger on lacquer and chrome
    const k = mat === 'matte' || mat === 'flesh' ? 0.12 : 0.22;
    const sx = x - rad * 0.05, sy = y - rad * 0.5;
    const hl = ctx.createRadialGradient(sx, sy, 0, sx, sy, rad * 0.6);
    hl.addColorStop(0, U.rgba(P.spec, k));
    hl.addColorStop(1, U.rgba(P.spec, 0));
    ctx.fillStyle = hl;
    ctx.fillRect(sx - rad * 0.6, sy - rad * 0.6, rad * 1.2, rad * 1.2);
    // bevel: a light band just inside the outline
    ctx.strokeStyle = P.bevel;
    ctx.lineWidth = lvl ? 1.3 : 1.6;
    ctx.stroke(path);
    ctx.restore();
  },

  // neon outline in the identity colour; the district decides how the tube is mounted. gold and accent rims stay plain
  rim(ctx, path, w, color) {
    const P = this.P;
    let glow = color || P.c;
    if (!color || color === P.c) {
      color = P.c;
      switch (this.st.rim) {
        case 'frame':
          // a heavy steel frame round a thinner tube
          ctx.strokeStyle = '#17120f';
          ctx.lineWidth = w * 2.7;
          ctx.stroke(path);
          ctx.strokeStyle = U.rgba(P.spec, 0.4);
          ctx.lineWidth = w * 1.7;
          ctx.stroke(path);
          ctx.strokeStyle = '#2a211b';
          ctx.lineWidth = w * 1.1;
          ctx.stroke(path);
          w *= 0.7;
          break;
        case 'broken':
          // a flickering tube with dead stretches; a dim line keeps the outline whole
          this.stroke(ctx, path, U.rgba(color, 0.22), w, 0);
          ctx.setLineDash([w * 7, w * 2.6, w * 2.5, w * 2, w * 10, w * 3]);
          break;
        case 'holo':
          // hologram doubling: an accent ghost offset from a crisp line
          ctx.save();
          ctx.translate(0.9, 0.9);
          this.stroke(ctx, path, U.rgba(P.a1, 0.7), w * 0.6, 2);
          ctx.restore();
          w *= 0.85;
          break;
        case 'pearl':
          // pearl trim on both sides of the tube
          ctx.strokeStyle = 'rgba(255,246,252,0.95)';
          ctx.lineWidth = w * 2.1;
          ctx.stroke(path);
          ctx.strokeStyle = 'rgba(60,40,70,0.9)';
          ctx.lineWidth = w * 1.2;
          ctx.stroke(path);
          w *= 0.75;
          break;
        case 'wet':
          ctx.save();
          ctx.translate(-0.5, -0.6);
          this.stroke(ctx, path, 'rgba(210,252,255,0.75)', w * 0.45, 0);
          ctx.restore();
          break;
        case 'void':
          // scorched edge and a violet bleed round the tube
          ctx.strokeStyle = 'rgba(24,0,16,0.95)';
          ctx.lineWidth = w * 2.5;
          ctx.stroke(path);
          glow = P.a1;
          break;
      }
    }
    this.glow(ctx, glow, 2.2);
    ctx.strokeStyle = color;
    ctx.lineWidth = w;
    ctx.stroke(path);
    ctx.shadowBlur = 0;
    ctx.setLineDash(NO_DASH);
  },

  stroke(ctx, path, color, w, glow) {
    if (glow) this.glow(ctx, color, glow);
    ctx.strokeStyle = color;
    ctx.lineWidth = w;
    ctx.stroke(path);
    ctx.shadowBlur = 0;
  },

  // engraved panel line: dark cut with a thin lit lip beside it
  groove(ctx, path, w) {
    ctx.strokeStyle = 'rgba(0,0,0,0.6)';
    ctx.lineWidth = w || 1.1;
    ctx.stroke(path);
    ctx.save();
    ctx.translate(0.45, 0.55);
    ctx.strokeStyle = this.P.bevel;
    ctx.lineWidth = (w || 1.1) * 0.5;
    ctx.stroke(path);
    ctx.restore();
  },

  // emissive light; k below 1 dims it for the off frame of a pulse
  lamp(ctx, x, y, rad, color, k) {
    color = color || this.P.c;
    if (k === undefined) k = 1;
    const g = ctx.createRadialGradient(x, y, 0, x, y, rad);
    g.addColorStop(0, k > 0.7 ? '#ffffff' : U.mix(color, '#ffffff', 0.4));
    g.addColorStop(0.45, U.mix(color, '#ffffff', 0.45 * k));
    g.addColorStop(1, k >= 1 ? color : U.mix(color, '#000000', 0.55 * (1 - k)));
    this.glow(ctx, color, rad * (0.8 + 1.6 * k) + 1);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, rad, 0, TAU);
    ctx.fill();
    ctx.shadowBlur = 0;
  },

  // mechanical limb: dark casing, lit core and a neon line along it
  limb(ctx, path, w, color) {
    const P = this.P;
    ctx.strokeStyle = P.edges[0];
    ctx.lineWidth = w;
    ctx.stroke(path);
    ctx.strokeStyle = P.l;
    ctx.lineWidth = w * 0.5;
    ctx.stroke(path);
    this.stroke(ctx, path, color || P.c, Math.max(0.6, w * 0.22), 2);
  },

  leg(ctx, hx, hy, kx, ky, fx, fy, lw) {
    const P = this.P;
    this.limb(ctx, pLine([hx, hy, kx, ky, fx, fy]), lw * 1.7);
    ctx.fillStyle = P.tones[2];
    ctx.beginPath();
    ctx.arc(kx, ky, lw * 0.75, 0, TAU);
    ctx.fill();
    this.lamp(ctx, fx, fy, lw * 0.55, P.c, 0.8);
  },

  // cone spike from a base centre pointing along a; two shaded halves read as a 3d spike
  spike(ctx, x, y, a, len, w, tip) {
    const P = this.P, ca = Math.cos(a), sa = Math.sin(a);
    const tx = x + ca * len, ty = y + sa * len, nx = -sa * w, ny = ca * w;
    ctx.fillStyle = P.tones[2];
    ctx.fill(pLine([x + nx, y + ny, tx, ty, x, y]));
    ctx.fillStyle = P.edges[1];
    ctx.fill(pLine([x - nx, y - ny, tx, ty, x, y]));
    const edge = pLine([x + nx, y + ny, tx, ty, x - nx, y - ny]);
    this.stroke(ctx, edge, tip || P.c, 0.8, 2);
  },

  flame(ctx, x, y, len, w, color) {
    const g = ctx.createLinearGradient(x, y, x - len, y);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.22, U.mix(color, '#ffffff', 0.45));
    g.addColorStop(0.6, U.rgba(color, 0.55));
    g.addColorStop(1, U.rgba(color, 0));
    this.glow(ctx, color, 4);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(x + 0.5, y - w);
    ctx.quadraticCurveTo(x - len * 0.35, y - w * 0.95, x - len, y);
    ctx.quadraticCurveTo(x - len * 0.35, y + w * 0.95, x + 0.5, y + w);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
  },

  // shifts one horizontal strip of what is drawn so far, a pixel-level glitch
  glitch(ctx, y0, h, dx) {
    const S = SPRITE_SS, W = ctx.canvas.width;
    const py = Math.max(0, Math.round(y0 * S + this.off)), ph = Math.max(1, Math.round(h * S));
    const strip = ctx.getImageData(0, py, W, ph);
    ctx.clearRect(0, py, W, ph);
    ctx.putImageData(strip, Math.round(dx * S), py);
  },

  under(ctx, A) {
    const l = this.st.under;
    for (let i = 0; i < l.length; i++) ENEMY_FX[l[i]](ctx, A, this.P, this.rng, this.f);
  },

  skin(ctx, A) {
    const l = this.st.skin;
    ctx.save();
    ctx.clip(A.hull);
    for (let i = 0; i < l.length; i++) ENEMY_FX[l[i]](ctx, A, this.P, this.rng, this.f);
    ctx.restore();
  },

  over(ctx, A) {
    const l = this.st.over;
    for (let i = 0; i < l.length; i++) ENEMY_FX[l[i]](ctx, A, this.P, this.rng, this.f);
  },
};

// district motifs. A is the anchor of the main hull: path, centre x/y, radius, ellipse rx/ry, rear x, half width.
// random picks are drawn in the same order for both frames, so a motif never jumps between them
const ENEMY_FX = {
  // ---- 01 streets ----
  wires(ctx, A, P, rng, f) {
    for (let k = 0; k < 2; k++) {
      const s = k ? 1 : -1;
      const y0 = A.y + s * A.wid * rng.range(0.15, 0.4);
      const x1 = A.rear - A.rad * rng.range(0.3, 0.5), y1 = y0 + s * A.rad * rng.range(0.12, 0.35);
      const bend = A.rad * rng.range(0.2, 0.35);
      const p = new Path2D();
      p.moveTo(A.rear + A.rad * 0.3, y0);
      p.quadraticCurveTo((A.rear + x1) / 2, y0 + s * bend * (f ? 1 : -0.3), x1, y1);
      ctx.strokeStyle = 'rgba(0,0,0,0.85)';
      ctx.lineWidth = 1.7;
      ctx.stroke(p);
      Art.stroke(ctx, p, k ? P.a1 : P.a2, 0.8, 2);
      if ((k + f) & 1) Art.lamp(ctx, x1, y1, 0.9, P.a2, 1);
    }
  },

  // a bent scavenged antenna with a blinking tip
  antenna(ctx, A, P, rng, f) {
    const s = rng.chance(0.5) ? 1 : -1;
    const x0 = A.x - A.rx * rng.range(0.2, 0.45), y0 = A.y + s * A.ry * 0.45;
    const x1 = x0 - A.rad * rng.range(0.35, 0.55), y1 = A.y + s * (A.wid + A.rad * rng.range(0.25, 0.45));
    const x2 = x1 - A.rad * rng.range(0.25, 0.4), y2 = y1 + s * A.rad * 0.08;
    const p = pLine([x0, y0, x1, y1, x2, y2]);
    ctx.strokeStyle = '#05060c';
    ctx.lineWidth = Math.max(1.4, A.rad * 0.12);
    ctx.stroke(p);
    Art.stroke(ctx, p, P.shine, Math.max(0.6, A.rad * 0.05), 0);
    Art.lamp(ctx, x2, y2, Math.max(0.8, A.rad * 0.08), P.a1, f ? 1 : 0.3);
  },

  patch(ctx, A, P, rng) {
    const w = A.rx * rng.range(0.6, 0.8), h = A.ry * rng.range(0.5, 0.65);
    const x = A.x - A.rx * rng.range(0.05, 0.35), y = A.y + A.ry * rng.range(-0.35, 0.35), a = rng.range(-0.4, 0.4);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(a);
    ctx.fillStyle = U.mix(P.tones[1], P.a2, 0.2);
    ctx.fillRect(-w / 2, -h / 2, w, h);
    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(0,0,0,0.75)';
    ctx.strokeRect(-w / 2, -h / 2, w, h);
    ctx.strokeStyle = U.rgba(P.a2, 0.45);
    ctx.lineWidth = 0.6;
    ctx.beginPath();
    ctx.moveTo(-w / 2 + 0.7, -h / 2 + 0.7);
    ctx.lineTo(w / 2 - 0.7, -h / 2 + 0.7);
    ctx.stroke();
    const rv = Math.max(0.5, A.rad * 0.045), ix = w / 2 - rv * 2, iy = h / 2 - rv * 2;
    ctx.fillStyle = P.spec;
    for (let k = 0; k < 4; k++) {
      ctx.beginPath();
      ctx.arc(k & 1 ? ix : -ix, k & 2 ? iy : -iy, rv, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  },

  graffiti(ctx, A, P, rng) {
    const a = rng.range(0.6, 1.05) * (rng.chance(0.5) ? 1 : -1);
    const ox = A.x + A.rx * rng.range(-0.2, 0.3), w = Math.max(1.2, A.rad * 0.17), L = A.rad * 1.4;
    ctx.save();
    ctx.translate(ox, A.y);
    ctx.rotate(a);
    ctx.globalAlpha = 0.85;
    Art.stroke(ctx, pLine([-L, 0, L, 0]), P.a1, w, 3);
    Art.stroke(ctx, pLine([-L, w * 1.7, L, w * 1.7]), P.a2, w * 0.55, 2);
    // a sprayed tag zigzag
    Art.stroke(ctx, pLine([-w * 3, -w * 2.2, -w, -w * 3.6, w, -w * 2.2, w * 3, -w * 3.6]), P.a2, Math.max(0.6, w * 0.4), 1.5);
    ctx.restore();
  },

  // ---- 02 factory ----
  rust(ctx, A, P, rng) {
    for (let k = 0; k < 3; k++) {
      const x = A.x + A.rx * rng.range(-0.8, 0.7), y = A.y + A.ry * rng.range(-0.8, 0.8), rr = A.rad * rng.range(0.22, 0.4);
      const g = ctx.createRadialGradient(x, y, 0, x, y, rr);
      g.addColorStop(0, 'rgba(160,72,24,0.6)');
      g.addColorStop(0.55, 'rgba(118,48,16,0.32)');
      g.addColorStop(1, 'rgba(90,36,10,0)');
      ctx.fillStyle = g;
      ctx.fillRect(x - rr, y - rr, rr * 2, rr * 2);
      ctx.fillStyle = 'rgba(214,120,50,0.55)';
      for (let j = 0; j < 4; j++) ctx.fillRect(x + rng.range(-0.6, 0.6) * rr, y + rng.range(-0.6, 0.6) * rr, 0.8, 0.8);
    }
  },

  hazard(ctx, A, P) {
    const x0 = A.rear - 1, bw = Math.max(3.5, A.rad * 0.6), H = A.wid * 1.3 + A.rad * 0.3;
    const sw = Math.max(2, A.rad * 0.22);
    ctx.save();
    ctx.beginPath();
    ctx.rect(x0, A.y - H, bw, H * 2);
    ctx.clip();
    ctx.fillStyle = '#17110a';
    ctx.fillRect(x0, A.y - H, bw, H * 2);
    ctx.fillStyle = P.a3;
    ctx.beginPath();
    for (let y = A.y - H - bw; y < A.y + H; y += sw * 2) {
      ctx.moveTo(x0, y);
      ctx.lineTo(x0 + bw, y + bw);
      ctx.lineTo(x0 + bw, y + bw + sw);
      ctx.lineTo(x0, y + sw);
      ctx.closePath();
    }
    ctx.globalAlpha = 0.85;
    ctx.fill();
    ctx.restore();
    Art.groove(ctx, pLine([x0 + bw, A.y - H, x0 + bw, A.y + H]), 1.2);
  },

  rivets(ctx, A, P) {
    const n = Math.max(6, Math.min(14, Math.round(A.rad * 0.6))), rv = Math.max(0.6, A.rad * 0.065);
    for (let k = 0; k < n; k++) {
      const a = (k / n) * TAU + 0.3;
      const x = A.x + Math.cos(a) * A.rx * 0.8, y = A.y + Math.sin(a) * A.ry * 0.8;
      if (!Art.inside(ctx, A.hull, x, y)) continue;
      ctx.fillStyle = 'rgba(0,0,0,0.6)';
      ctx.beginPath();
      ctx.arc(x + 0.35, y + 0.4, rv * 1.15, 0, TAU);
      ctx.fill();
      ctx.fillStyle = P.shine;
      ctx.beginPath();
      ctx.arc(x, y, rv, 0, TAU);
      ctx.fill();
    }
  },

  pipes(ctx, A, P, rng, f) {
    const w = Math.max(1.5, A.rad * 0.17);
    for (let s = -1; s <= 1; s += 2) {
      const y = A.y + s * A.wid * 0.45, x0 = A.rear + A.rad * 0.35, x1 = A.rear - A.rad * 0.45;
      const g = ctx.createLinearGradient(0, y - w, 0, y + w);
      g.addColorStop(0, '#1a1410');
      g.addColorStop(0.35, '#8c7a66');
      g.addColorStop(1, '#120d0a');
      ctx.fillStyle = g;
      ctx.fillRect(x1, y - w, x0 - x1, w * 2);
      ctx.strokeStyle = 'rgba(0,0,0,0.7)';
      ctx.lineWidth = 0.8;
      ctx.strokeRect(x1, y - w, x0 - x1, w * 2);
      // collar and a glowing mouth
      ctx.fillStyle = '#3a2f26';
      ctx.fillRect(x1 + (x0 - x1) * 0.4, y - w * 1.2, w * 0.7, w * 2.4);
      ctx.fillStyle = '#050302';
      ctx.beginPath();
      ctx.ellipse(x1, y, w * 0.45, w * 0.85, 0, 0, TAU);
      ctx.fill();
      Art.lamp(ctx, x1, y, w * 0.55, P.a1, f ? 1 : 0.55);
    }
  },

  // ---- 03 sublevel ----
  corrosion(ctx, A, P, rng) {
    for (let k = 0; k < 9; k++) {
      const x = A.x + A.rx * rng.range(-0.9, 0.9), y = A.y + A.ry * rng.range(-0.9, 0.9), rr = A.rad * rng.range(0.06, 0.16);
      ctx.fillStyle = k & 1 ? 'rgba(70,170,150,0.3)' : 'rgba(10,40,40,0.5)';
      ctx.beginPath();
      ctx.ellipse(x, y, rr * 1.3, rr, rng.range(0, 3), 0, TAU);
      ctx.fill();
    }
  },

  algae(ctx, A, P, rng, f) {
    const s = rng.chance(0.5) ? 1 : -1, ang = s * rng.range(1.9, 2.6);
    const cx = A.x + Math.cos(ang) * A.rx * 0.75, cy = A.y + Math.sin(ang) * A.ry * 0.75, cr = A.rad * 0.38;
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, cr);
    g.addColorStop(0, 'rgba(40,110,50,0.8)');
    g.addColorStop(1, 'rgba(20,60,30,0)');
    ctx.fillStyle = g;
    ctx.fillRect(cx - cr, cy - cr, cr * 2, cr * 2);
    for (let k = 0; k < 6; k++) {
      const x = cx + rng.range(-0.6, 0.6) * cr, y = cy + rng.range(-0.6, 0.6) * cr, rr = Math.max(0.55, A.rad * rng.range(0.035, 0.07));
      Art.lamp(ctx, x, y, rr, P.a2, (k + f) & 1 ? 1 : 0.5);
    }
  },

  droplets(ctx, A, P, rng) {
    for (let k = 0; k < 4; k++) {
      const x = A.x + A.rx * rng.range(-0.6, 0.6), y = A.y + A.ry * rng.range(-0.6, 0.6), rr = Math.max(0.6, A.rad * rng.range(0.05, 0.09));
      ctx.fillStyle = 'rgba(0,10,20,0.45)';
      ctx.beginPath();
      ctx.arc(x + rr * 0.3, y + rr * 0.35, rr, 0, TAU);
      ctx.fill();
      ctx.fillStyle = 'rgba(200,250,255,0.75)';
      ctx.beginPath();
      ctx.arc(x - rr * 0.25, y - rr * 0.3, rr * 0.45, 0, TAU);
      ctx.fill();
    }
  },

  fins(ctx, A, P, rng, f) {
    for (let s = -1; s <= 1; s += 2) {
      const bx = A.x - A.rad * 0.1, by = A.y + s * A.wid * 0.75;
      const tx = A.x - A.rad * 1.05, ty = A.y + s * (A.wid + A.rad * (f ? 0.62 : 0.5));
      const rx = A.x - A.rad * 0.7, ry = A.y + s * A.wid * 0.5;
      const fin = pLine([bx, by, tx, ty, rx, ry]);
      fin.closePath();
      ctx.fillStyle = U.rgba(P.a1, 0.4);
      ctx.fill(fin);
      for (let k = 1; k <= 2; k++) {
        const q = k / 3;
        Art.stroke(ctx, pLine([bx + (rx - bx) * q, by + (ry - by) * q, tx, ty]), U.rgba(P.a1, 0.55), 0.6, 0);
      }
      Art.stroke(ctx, fin, U.rgba(P.a1, 0.9), 0.8, 2);
    }
  },

  // weed trailing from the stern, swaying between frames
  strands(ctx, A, P, rng, f) {
    for (let k = 0; k < 3; k++) {
      const y0 = A.y + A.wid * (k - 1) * 0.45, L = A.rad * rng.range(0.55, 0.9), sw = A.rad * rng.range(0.12, 0.22) * (f ? 1 : -1) * (k & 1 ? -1 : 1);
      const x0 = A.rear + A.rad * 0.2, x1 = A.rear - L;
      const p = new Path2D();
      p.moveTo(x0, y0);
      p.bezierCurveTo(x0 - L * 0.4, y0 + sw, x0 - L * 0.7, y0 - sw, x1, y0 + sw * 0.5);
      ctx.strokeStyle = 'rgba(8,30,20,0.9)';
      ctx.lineWidth = Math.max(1.3, A.rad * 0.1);
      ctx.stroke(p);
      Art.stroke(ctx, p, U.rgba(P.a2, 0.6), Math.max(0.5, A.rad * 0.04), 2);
      Art.lamp(ctx, x1, y0 + sw * 0.5, Math.max(0.6, A.rad * 0.06), P.a2, 0.9);
    }
  },

  porthole(ctx, A, P) {
    if (A.rad < 7) return;
    const x = A.x - A.rx * 0.3, y = A.y, pr = A.rad * 0.24;
    ctx.fillStyle = P.tones[2];
    ctx.beginPath();
    ctx.arc(x, y, pr * 1.4, 0, TAU);
    ctx.fill();
    Art.stroke(ctx, pCirc(x, y, pr * 1.4), 'rgba(0,0,0,0.6)', 0.8, 0);
    ctx.fillStyle = P.shine;
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * TAU;
      ctx.beginPath();
      ctx.arc(x + Math.cos(a) * pr * 1.2, y + Math.sin(a) * pr * 1.2, Math.max(0.35, pr * 0.1), 0, TAU);
      ctx.fill();
    }
    const g = ctx.createRadialGradient(x, y, 0, x, y, pr);
    g.addColorStop(0, U.mix(P.a1, '#021018', 0.4));
    g.addColorStop(1, '#010a10');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, pr, 0, TAU);
    ctx.fill();
    Art.stroke(ctx, pLine([x - pr * 0.55, y - pr * 0.1, x - pr * 0.1, y - pr * 0.55]), 'rgba(230,255,255,0.8)', Math.max(0.5, pr * 0.18), 0);
  },

  // ---- 04 data center ----
  circuit(ctx, A, P, rng) {
    const n = A.rad > 9 ? 4 : 2, w = Math.max(0.55, A.rad * 0.045);
    for (let k = 0; k < n; k++) {
      const x0 = A.x + A.rx * rng.range(-0.7, 0.2), y0 = A.y + A.ry * rng.range(-0.7, 0.7);
      const l1 = A.rad * rng.range(0.3, 0.6), l2 = A.rad * rng.range(0.2, 0.4), d = rng.chance(0.5) ? 1 : -1;
      const x1 = x0 + l1, x2 = x1 + l2 * 0.7, y2 = y0 + d * l2 * 0.7;
      Art.stroke(ctx, pLine([x0, y0, x1, y0, x2, y2]), U.rgba(P.a1, 0.8), w, 2);
      ctx.fillStyle = P.a1;
      ctx.beginPath();
      ctx.arc(x2, y2, w * 1.4, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#021010';
      ctx.beginPath();
      ctx.arc(x0, y0, w * 1.2, 0, TAU);
      ctx.fill();
      Art.stroke(ctx, pCirc(x0, y0, w * 1.2), U.rgba(P.a1, 0.8), w * 0.6, 0);
    }
  },

  holo(ctx, A, P, rng, f) {
    if (A.rad < 7) return;
    const w = A.rx * 0.55, h = A.ry * 0.42, x = A.x - A.rx * rng.range(0.15, 0.4), y = A.y + A.ry * rng.range(-0.3, 0.3);
    ctx.fillStyle = U.rgba(P.a2, 0.22);
    ctx.fillRect(x - w / 2, y - h / 2, w, h);
    ctx.fillStyle = U.rgba(P.a2, 0.55);
    for (let k = 0; k < 3; k++) ctx.fillRect(x - w / 2 + w * 0.12, y - h / 2 + h * (0.2 + k * 0.25), w * (k === 1 ? 0.5 : 0.75) * (f && k === 2 ? 0.6 : 1), Math.max(0.5, h * 0.1));
    Art.stroke(ctx, pLine([x - w / 2, y - h / 2, x + w / 2, y - h / 2, x + w / 2, y + h / 2, x - w / 2, y + h / 2, x - w / 2, y - h / 2]), U.rgba(P.a2, 0.8), 0.6, 2);
  },

  pixels(ctx, A, P, rng, f) {
    const ps = Math.max(1.4, A.rad * 0.15);
    const cols = [P.a1, P.a2, P.c, '#ffffff'];
    for (let k = 0; k < 5; k++) {
      const a = rng.range(0, TAU), d = A.rad * rng.range(0.85, 1.3);
      const x = A.x + Math.cos(a) * d, y = A.y + Math.sin(a) * d, s = ps * rng.range(0.6, 1.2);
      if ((k + f) % 3 === 2) continue;
      ctx.globalAlpha = 0.5;
      ctx.fillStyle = '#ff2a55';
      ctx.fillRect(x - s / 2 + s * 0.4, y - s / 2, s, s);
      ctx.globalAlpha = 0.9;
      Art.glow(ctx, cols[k & 3], 2);
      ctx.fillStyle = cols[k & 3];
      ctx.fillRect(x - s / 2, y - s / 2, s, s);
      ctx.shadowBlur = 0;
    }
    ctx.globalAlpha = 1;
    // one strip of the body tears sideways, a different strip on each frame
    const y0 = A.y + A.ry * rng.range(-0.7, 0.1), y1 = A.y + A.ry * rng.range(0.1, 0.7);
    const h = Math.max(1, A.rad * rng.range(0.1, 0.18));
    Art.glitch(ctx, f ? y1 : y0, h, (f ? -1 : 1) * Math.max(1, A.rad * 0.16));
  },

  // ---- 05 spire ----
  // swept pearl winglets with a gold leading edge
  wings(ctx, A, P, rng, f) {
    for (let s = -1; s <= 1; s += 2) {
      const bx = A.x + A.rad * 0.1, by = A.y + s * A.wid * 0.7;
      const tx = A.x - A.rad * 0.95, ty = A.y + s * (A.wid + A.rad * 0.42);
      const rx = A.x - A.rad * 0.55, ry = A.y + s * A.wid * 0.62;
      const wing = pLine([bx, by, tx, ty, rx, ry]);
      wing.closePath();
      const g = ctx.createLinearGradient(bx, by, tx, ty);
      g.addColorStop(0, '#f6eefb');
      g.addColorStop(1, '#8c7a9c');
      ctx.fillStyle = g;
      ctx.fill(wing);
      Art.stroke(ctx, pLine([bx, by, tx, ty]), P.a2, Math.max(0.6, A.rad * 0.05), 2);
      Art.stroke(ctx, pLine([tx, ty, rx, ry]), 'rgba(40,20,50,0.6)', 0.7, 0);
      Art.lamp(ctx, tx, ty, Math.max(0.6, A.rad * 0.055), P.a1, f ? 1 : 0.5);
    }
  },

  sheen(ctx, A) {
    const R = A.rad * 1.4;
    const g = ctx.createLinearGradient(A.x - R, A.y - R, A.x + R, A.y + R);
    g.addColorStop(0, 'rgba(255,240,250,0)');
    g.addColorStop(0.36, 'rgba(255,240,250,0)');
    g.addColorStop(0.44, 'rgba(255,240,250,0.26)');
    g.addColorStop(0.5, 'rgba(255,255,255,0.06)');
    g.addColorStop(0.56, 'rgba(255,240,250,0.14)');
    g.addColorStop(0.62, 'rgba(255,240,250,0)');
    ctx.fillStyle = g;
    ctx.fillRect(A.x - R, A.y - R, R * 2, R * 2);
  },

  pinstripe(ctx, A, P) {
    const k = 0.76;
    ctx.save();
    ctx.translate(A.x, A.y);
    ctx.scale(k, k);
    ctx.translate(-A.x, -A.y);
    Art.stroke(ctx, A.hull, 'rgba(255,246,236,0.85)', 0.75 / k, 2);
    ctx.restore();
    // corporate chevron mark in gold
    const x = A.x - A.rx * 0.2, s = Math.max(1.2, A.rad * 0.16);
    Art.stroke(ctx, pLine([x - s, A.y - s, x, A.y, x - s, A.y + s]), P.a2, Math.max(0.6, s * 0.35), 2);
  },

  // an edge-on halo ring floating behind the body, held by two emitters
  halo(ctx, A, P, rng, f) {
    const x = A.rear + A.rad * 0.12, rx = Math.max(1.2, A.rad * 0.26), ry = A.wid + A.rad * 0.3;
    const ring = pEll(x, A.y, rx, ry);
    ctx.globalAlpha = f ? 1 : 0.8;
    Art.stroke(ctx, ring, 'rgba(255,220,150,0.45)', Math.max(1.6, A.rad * 0.14), 5);
    Art.stroke(ctx, ring, '#fff8e8', Math.max(0.7, A.rad * 0.05), 3);
    ctx.globalAlpha = 1;
    for (let s = -1; s <= 1; s += 2) Art.lamp(ctx, x, A.y + s * ry, Math.max(0.8, A.rad * 0.08), P.a2, f ? 1 : 0.6);
  },

  // ---- 06 abyss ----
  veins(ctx, A, P, rng) {
    for (let k = 0; k < 4; k++) {
      const a = rng.range(0, TAU);
      const x0 = A.x + Math.cos(a) * A.rx, y0 = A.y + Math.sin(a) * A.ry;
      const x1 = A.x + A.rx * rng.range(-0.3, 0.3), y1 = A.y + A.ry * rng.range(-0.3, 0.3);
      const p = new Path2D();
      p.moveTo(x0, y0);
      p.quadraticCurveTo((x0 + x1) / 2 + A.rad * rng.range(-0.4, 0.4), (y0 + y1) / 2 + A.rad * rng.range(-0.4, 0.4), x1, y1);
      ctx.strokeStyle = 'rgba(30,2,16,0.85)';
      ctx.lineWidth = Math.max(1, A.rad * 0.1);
      ctx.stroke(p);
      Art.stroke(ctx, p, 'rgba(255,40,110,0.4)', Math.max(0.4, A.rad * 0.035), 0);
    }
  },

  cracks(ctx, A, P, rng, f) {
    for (let k = 0; k < 3; k++) {
      const a = rng.range(0, TAU), L = A.rad * rng.range(0.8, 1.2);
      const pts = [A.x + A.rx * rng.range(-0.25, 0.25), A.y + A.ry * rng.range(-0.25, 0.25)];
      for (let j = 1; j <= 4; j++) {
        const d = (L * j) / 4, aa = a + rng.range(-0.6, 0.6);
        pts.push(pts[0] + Math.cos(aa) * d, pts[1] + Math.sin(aa) * d);
      }
      const p = pLine(pts), col = k ? P.a1 : P.a2;
      ctx.globalAlpha = f ? 1 : 0.7;
      Art.stroke(ctx, p, col, Math.max(1.1, A.rad * 0.13), 4);
      Art.stroke(ctx, p, '#ffe0ec', Math.max(0.4, A.rad * 0.04), 0);
      ctx.globalAlpha = 1;
    }
  },

  thorns(ctx, A, P, rng) {
    const n = A.rad > 9 ? 8 : 4;
    for (let k = 0; k < n; k++) {
      const s = k & 1 ? 1 : -1, a = s * (1.0 + ((k >> 1) / Math.max(1, (n >> 1) - 1)) * 1.7 + rng.range(-0.15, 0.15));
      const x = A.x + Math.cos(a) * A.rx * 0.85, y = A.y + Math.sin(a) * A.ry * 0.85;
      Art.spike(ctx, x, y, a + s * 0.35, A.rad * rng.range(0.5, 0.72), A.rad * 0.12, P.a2);
    }
  },

  eyes(ctx, A, P, rng) {
    if (A.rad < 6) return;
    for (let k = 0; k < 2; k++) {
      const x = A.x - A.rx * rng.range(0.2, 0.55), y = A.y + A.ry * rng.range(-0.5, 0.5), er = Math.max(0.7, A.rad * 0.09);
      ctx.fillStyle = '#050006';
      ctx.beginPath();
      ctx.ellipse(x, y, er * 1.7, er * 1.2, 0, 0, TAU);
      ctx.fill();
      Art.lamp(ctx, x, y, er, P.a2, 1);
      ctx.fillStyle = '#000000';
      ctx.fillRect(x - er * 0.15, y - er * 0.8, er * 0.3, er * 1.6);
    }
  },
};

// one function per shape. facing is +x, r is the body radius, f the animation frame, el the elite variant.
// each builds its main hull anchor A so the district motifs land on the right spot
const SHAPES = {
  // insectoid bug: segmented carapace, tripod gait, mandibles
  crawler(ctx, r, c, f, el) {
    const P = Art.P, lw = Art.lw(r);
    const ab = pEll(-0.38 * r, 0, 0.66 * r, 0.56 * r);
    const A = { hull: ab, x: -0.38 * r, y: 0, rad: 0.6 * r, rx: 0.66 * r, ry: 0.56 * r, rear: -1.04 * r, wid: 0.56 * r };
    Art.under(ctx, A);
    // alternating tripods: front and back leg of one side swing with the middle leg of the other
    for (let s = -1; s <= 1; s += 2) {
      for (let k = 0; k < 3; k++) {
        const sw = (k + (s > 0 ? 1 : 0) + f) & 1 ? 1 : -1;
        const hx = (0.26 - k * 0.3) * r, hy = s * 0.3 * r;
        const fx = hx + ((1 - k) * 0.32 + sw * 0.14) * r, fy = s * 1.02 * r;
        const kx = hx + ((1 - k) * 0.12 + 0.1) * r, ky = s * 0.8 * r;
        Art.limb(ctx, pLine([hx, hy, kx, ky, fx, fy]), lw * 2.1);
        ctx.fillStyle = P.tones[3];
        ctx.beginPath();
        ctx.arc(kx, ky, lw * 0.85, 0, TAU);
        ctx.fill();
        // hooked claw tip
        Art.stroke(ctx, pLine([fx, fy, fx - (k - 0.5) * 0.12 * r, fy + s * 0.1 * r]), P.h, lw * 0.9, 2);
      }
    }
    if (el) {
      for (let s = -1; s <= 1; s += 2) {
        for (let k = 0; k < 3; k++) {
          const a = s * (1.75 + k * 0.42);
          Art.spike(ctx, A.x + Math.cos(a) * A.rx * 0.9, Math.sin(a) * A.ry * 0.9, a + s * 0.3, 0.36 * r, 0.1 * r, GOLD);
        }
      }
    }
    Art.fill(ctx, ab, A.x, 0, A.rad, 0);
    Art.skin(ctx, A);
    ctx.save();
    ctx.clip(ab);
    for (let k = 0; k < 3; k++) {
      const x = (-0.14 - k * 0.24) * r, p = new Path2D();
      p.moveTo(x, -0.62 * r);
      p.quadraticCurveTo(x - 0.18 * r, 0, x, 0.62 * r);
      Art.groove(ctx, p, 1.2);
    }
    ctx.restore();
    Art.rim(ctx, ab, lw);
    // bioluminescent strip along the back
    Art.stroke(ctx, pLine([-0.22 * r, 0, -0.8 * r, 0]), P.h, Math.max(0.9, r * 0.08), 4);
    // pincers snap with the gait
    for (let s = -1; s <= 1; s += 2) {
      const tx = (f ? 1.14 : 1.2) * r, ty = s * (f ? 0.06 : 0.2) * r;
      const m = new Path2D();
      m.moveTo(0.58 * r, s * 0.26 * r);
      m.quadraticCurveTo(1.02 * r, s * 0.5 * r, tx, ty);
      m.quadraticCurveTo(0.92 * r, s * 0.26 * r, 0.62 * r, s * 0.08 * r);
      m.closePath();
      Art.fill(ctx, m, 0.9 * r, s * 0.3 * r, 0.35 * r, 2);
      Art.rim(ctx, m, lw * 0.7, el ? GOLD : c);
    }
    const th = pEll(0.1 * r, 0, 0.3 * r, 0.38 * r);
    Art.fill(ctx, th, 0.1 * r, 0, 0.38 * r, 1);
    Art.groove(ctx, pLine([0.1 * r, -0.3 * r, 0.1 * r, 0.3 * r]), 0.9);
    Art.rim(ctx, th, lw * 0.8, el ? GOLD : c);
    const hd = pPoly(r, [0.72, -0.14, 0.62, -0.3, 0.36, -0.28, 0.32, 0, 0.36, 0.28, 0.62, 0.3, 0.72, 0.14]);
    Art.fill(ctx, hd, 0.52 * r, 0, 0.32 * r, 2);
    Art.rim(ctx, hd, lw * 0.8, el ? GOLD : c);
    Art.lamp(ctx, 0.6 * r, -0.15 * r, 0.1 * r);
    Art.lamp(ctx, 0.6 * r, 0.15 * r, 0.1 * r);
    if (el) {
      Art.lamp(ctx, 0.46 * r, -0.2 * r, 0.065 * r, GOLD);
      Art.lamp(ctx, 0.46 * r, 0.2 * r, 0.065 * r, GOLD);
    }
    Art.over(ctx, A);
  },

  // tiny dart: folded delta wing, cockpit eye, flickering exhaust
  swarm(ctx, r, c, f, el) {
    const P = Art.P, lw = Art.lw(r);
    const hull = pPoly(r, [1.3, 0, -0.75, 0.9, -0.42, 0.28, -0.58, 0, -0.42, -0.28, -0.75, -0.9]);
    const A = { hull, x: 0, y: 0, rad: 0.8 * r, rx: 0.9 * r, ry: 0.6 * r, rear: -0.58 * r, wid: 0.6 * r };
    Art.under(ctx, A);
    Art.flame(ctx, -0.45 * r, 0, (f ? 0.75 : 1.05) * r, 0.26 * r, c);
    if (el) {
      for (let s = -1; s <= 1; s += 2) Art.spike(ctx, 0.5 * r, s * 0.4 * r, s * 0.35, 0.55 * r, 0.1 * r, GOLD);
    }
    Art.fill(ctx, hull, 0.1 * r, 0, 0.9 * r, 0);
    // the upper wing catches more light, a folded paper-plane ridge
    ctx.save();
    ctx.clip(hull);
    ctx.fillStyle = U.rgba(P.spec, 0.12);
    ctx.fillRect(-r, -r, 2.4 * r, r);
    ctx.restore();
    Art.skin(ctx, A);
    Art.groove(ctx, pLine([1.1 * r, 0, -0.5 * r, 0]), 0.9);
    Art.rim(ctx, hull, lw, el ? GOLD : c);
    Art.lamp(ctx, 0.38 * r, 0, 0.2 * r);
    Art.lamp(ctx, -0.62 * r, -0.74 * r, 0.1 * r, c, f ? 1 : 0.5);
    Art.lamp(ctx, -0.62 * r, 0.74 * r, 0.1 * r, c, f ? 0.5 : 1);
    Art.over(ctx, A);
  },

  // hover drone: armoured octagon hull, two rotor rings, front lens and gun
  drone(ctx, r, c, f, el) {
    const P = Art.P, lw = Art.lw(r);
    const hull = pNgon(0, 0, 0.74 * r, 8, TAU / 16);
    const A = { hull, x: 0, y: 0, rad: 0.72 * r, rx: 0.72 * r, ry: 0.72 * r, rear: -0.72 * r, wid: 0.72 * r };
    Art.under(ctx, A);
    for (let s = -1; s <= 1; s += 2) {
      const py = s * 0.98 * r, pr = 0.42 * r;
      // arm
      const arm = pPoly(1, [-0.22 * r, s * 0.45 * r, 0.08 * r, s * 0.45 * r, 0.04 * r, py, -0.18 * r, py]);
      Art.fill(ctx, arm, -0.07 * r, s * 0.7 * r, 0.3 * r, 1);
      Art.stroke(ctx, arm, P.edges[0], 0.8, 0);
      if (el) Art.spike(ctx, -0.2 * r, py, Math.PI + s * 0.5, 0.36 * r, 0.1 * r, GOLD);
      // rotor: blurred disc, two blades that turn a quarter between frames
      const disc = ctx.createRadialGradient(-0.05 * r, py, 0, -0.05 * r, py, pr);
      disc.addColorStop(0, U.rgba(c, 0.05));
      disc.addColorStop(0.75, U.rgba(c, 0.2));
      disc.addColorStop(1, U.rgba(c, 0.05));
      ctx.fillStyle = disc;
      ctx.fill(pCirc(-0.05 * r, py, pr));
      const ba = (f ? Math.PI / 4 : 0) + s * 0.3;
      for (let k = 0; k < 2; k++) {
        const a = ba + k * Math.PI / 2, bx = Math.cos(a) * pr * 0.88, by = Math.sin(a) * pr * 0.88;
        Art.stroke(ctx, pLine([-0.05 * r - bx, py - by, -0.05 * r + bx, py + by]), U.rgba(P.spec, 0.55), Math.max(0.8, r * 0.07), 0);
      }
      const ring = pCirc(-0.05 * r, py, pr);
      ctx.strokeStyle = P.edges[0];
      ctx.lineWidth = lw * 2;
      ctx.stroke(ring);
      Art.rim(ctx, ring, lw * 0.8, el ? GOLD : c);
      ctx.fillStyle = P.tones[3];
      ctx.beginPath();
      ctx.arc(-0.05 * r, py, 0.1 * r, 0, TAU);
      ctx.fill();
    }
    // gun barrels
    const gy = el ? [-0.15 * r, 0.15 * r] : [0];
    for (let k = 0; k < gy.length; k++) {
      const b = pPoly(1, [0.5 * r, gy[k] - 0.08 * r, 1.04 * r, gy[k] - 0.08 * r, 1.04 * r, gy[k] + 0.08 * r, 0.5 * r, gy[k] + 0.08 * r]);
      Art.fill(ctx, b, 0.8 * r, gy[k], 0.2 * r, 1);
      Art.rim(ctx, b, 0.7, el ? GOLD : c);
    }
    Art.fill(ctx, hull, 0, 0, A.rad, 0);
    Art.skin(ctx, A);
    const top = pNgon(-0.06 * r, 0, 0.48 * r, 8, TAU / 16);
    Art.fill(ctx, top, -0.06 * r, 0, 0.48 * r, 1);
    Art.groove(ctx, top, 1);
    Art.rim(ctx, hull, lw, el ? GOLD : c);
    // lens: dark socket with a glowing iris
    ctx.fillStyle = '#05060a';
    ctx.beginPath();
    ctx.arc(0.36 * r, 0, 0.25 * r, 0, TAU);
    ctx.fill();
    Art.lamp(ctx, 0.38 * r, 0, 0.17 * r);
    Art.lamp(ctx, -0.5 * r, 0, 0.07 * r, c, f ? 1 : 0.4);
    Art.over(ctx, A);
  },

  // treaded heavy: rolling tread cleats, sloped glacis, engine deck and a turret with a braked barrel
  tank(ctx, r, c, f, el) {
    const P = Art.P, lw = Art.lw(r);
    const hull = pPoly(r, [-0.86, -0.6, 0.6, -0.6, 0.84, -0.38, 0.84, 0.38, 0.6, 0.6, -0.86, 0.6]);
    const A = { hull, x: -0.02 * r, y: 0, rad: 0.78 * r, rx: 0.85 * r, ry: 0.6 * r, rear: -0.86 * r, wid: 0.6 * r };
    Art.under(ctx, A);
    for (let s = -1; s <= 1; s += 2) {
      const y0 = s > 0 ? 0.58 * r : -1.0 * r, tr = pRound(-1.0 * r, y0, 1.98 * r, 0.42 * r, 0.14 * r);
      if (el) {
        for (let k = 0; k < 4; k++) Art.spike(ctx, (-0.7 + k * 0.45) * r, s * 0.98 * r, s * Math.PI / 2, 0.24 * r, 0.08 * r, GOLD);
      }
      ctx.fillStyle = P.edges[0];
      ctx.fill(tr);
      // cleats advance half a pitch per frame, so the tread rolls
      ctx.save();
      ctx.clip(tr);
      const pitch = 0.17 * r;
      for (let x = -1.1 * r + (f ? pitch / 2 : 0); x < r; x += pitch) {
        ctx.fillStyle = P.tones[1];
        ctx.fillRect(x, y0, pitch * 0.55, 0.42 * r);
        ctx.fillStyle = U.rgba(P.spec, 0.18);
        ctx.fillRect(x, y0, pitch * 0.14, 0.42 * r);
      }
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.fillRect(-r, y0 + 0.16 * r, 2 * r, 0.1 * r);
      ctx.restore();
      Art.rim(ctx, tr, lw * 0.8);
    }
    Art.fill(ctx, hull, 0, 0, 0.9 * r, 0);
    Art.skin(ctx, A);
    // engine deck with a vent grille
    const deck = pPoly(r, [-0.8, -0.42, -0.46, -0.42, -0.46, 0.42, -0.8, 0.42]);
    Art.fill(ctx, deck, -0.63 * r, 0, 0.4 * r, 1);
    for (let k = 0; k < 4; k++) Art.groove(ctx, pLine([(-0.74 + k * 0.08) * r, -0.34 * r, (-0.74 + k * 0.08) * r, 0.34 * r]), 1);
    const glacis = pPoly(r, [0.42, -0.5, 0.6, -0.5, 0.76, -0.34, 0.76, 0.34, 0.6, 0.5, 0.42, 0.5]);
    Art.fill(ctx, glacis, 0.6 * r, 0, 0.45 * r, 2);
    Art.groove(ctx, glacis, 1);
    Art.rim(ctx, hull, lw);
    if (el) Art.rim(ctx, glacis, lw * 0.7, GOLD);
    Art.lamp(ctx, -0.84 * r, -0.44 * r, 0.06 * r, c, f ? 1 : 0.5);
    Art.lamp(ctx, -0.84 * r, 0.44 * r, 0.06 * r, c, f ? 0.5 : 1);
    // barrel(s) with muzzle brake, then the turret on top
    const by = el ? [-0.15 * r, 0.15 * r] : [0];
    for (let k = 0; k < by.length; k++) {
      const y = by[k], bw = el ? 0.09 * r : 0.11 * r;
      const bar = pPoly(1, [0.26 * r, y - bw, 1.06 * r, y - bw, 1.06 * r, y + bw, 0.26 * r, y + bw]);
      const cg = ctx.createLinearGradient(0, y - bw, 0, y + bw);
      cg.addColorStop(0, P.edges[1]);
      cg.addColorStop(0.4, P.tones[3]);
      cg.addColorStop(1, P.edges[0]);
      ctx.fillStyle = cg;
      ctx.fill(bar);
      Art.rim(ctx, bar, 0.8, el ? GOLD : c);
      const brake = pPoly(1, [1.02 * r, y - bw * 1.5, 1.2 * r, y - bw * 1.5, 1.2 * r, y + bw * 1.5, 1.02 * r, y + bw * 1.5]);
      Art.fill(ctx, brake, 1.1 * r, y, 0.15 * r, 1);
      Art.rim(ctx, brake, 0.8);
      Art.lamp(ctx, 1.2 * r, y, bw * 0.6, c, 0.5);
    }
    const mant = pPoly(r, [0.18, -0.2, 0.4, -0.2, 0.4, 0.2, 0.18, 0.2]);
    Art.fill(ctx, mant, 0.3 * r, 0, 0.2 * r, 1);
    const tur = pCirc(-0.06 * r, 0, 0.42 * r);
    Art.fill(ctx, tur, -0.06 * r, 0, 0.42 * r, 2);
    Art.groove(ctx, pCirc(-0.06 * r, 0, 0.3 * r), 1);
    Art.rim(ctx, tur, lw, el ? GOLD : c);
    const hatch = pCirc(-0.2 * r, 0.12 * r, 0.12 * r);
    Art.fill(ctx, hatch, -0.2 * r, 0.12 * r, 0.12 * r, 1);
    Art.groove(ctx, hatch, 0.8);
    Art.lamp(ctx, 0.16 * r, -0.18 * r, 0.07 * r);
    Art.over(ctx, A);
  },

  // spiked mine: hazard band, blinking warning core and status leds
  bomber(ctx, r, c, f, el) {
    const P = Art.P, lw = Art.lw(r);
    const hull = pCirc(0, 0, 0.84 * r);
    const A = { hull, x: 0, y: 0, rad: 0.84 * r, rx: 0.84 * r, ry: 0.84 * r, rear: -0.84 * r, wid: 0.84 * r };
    Art.under(ctx, A);
    const n = el ? 12 : 8;
    for (let k = 0; k < n; k++) {
      const a = (k / n) * TAU + Math.PI / n;
      Art.spike(ctx, Math.cos(a) * 0.7 * r, Math.sin(a) * 0.7 * r, a, 0.52 * r, 0.14 * r, el ? GOLD : c);
    }
    Art.fill(ctx, hull, 0, 0, A.rad, 0);
    Art.skin(ctx, A);
    // hazard band: alternating segments on a ring
    const band = new Path2D();
    band.arc(0, 0, 0.66 * r, 0, TAU);
    band.arc(0, 0, 0.5 * r, 0, TAU, true);
    ctx.fillStyle = P.edges[0];
    ctx.fill(band);
    ctx.save();
    ctx.clip(band);
    ctx.fillStyle = el ? GOLD : c;
    ctx.globalAlpha = 0.85;
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * TAU;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, r, a, a + TAU / 16);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
    Art.stroke(ctx, band, 'rgba(0,0,0,0.6)', 0.8, 0);
    Art.rim(ctx, hull, lw);
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * TAU + Math.PI / 4;
      Art.lamp(ctx, Math.cos(a) * 0.75 * r, Math.sin(a) * 0.75 * r, 0.06 * r, '#ffffff', (k + f) & 1 ? 1 : 0.2);
    }
    // warning core: bright on one frame, a dimmer ember on the other
    ctx.fillStyle = '#050204';
    ctx.beginPath();
    ctx.arc(0, 0, 0.44 * r, 0, TAU);
    ctx.fill();
    Art.lamp(ctx, 0, 0, (f ? 0.28 : 0.36) * r, c, f ? 0.55 : 1);
    Art.over(ctx, A);
  },

  // long-barrelled rail sniper: kite hull, cloak fins, charging coils and a side scope
  sniper(ctx, r, c, f, el) {
    const P = Art.P, lw = Art.lw(r);
    const hull = pPoly(r, [0.95, 0, 0.2, -0.58, -0.55, -0.42, -0.95, 0, -0.55, 0.42, 0.2, 0.58]);
    const A = { hull, x: -0.05 * r, y: 0, rad: 0.7 * r, rx: 0.9 * r, ry: 0.55 * r, rear: -0.95 * r, wid: 0.55 * r };
    Art.under(ctx, A);
    // rail barrel(s)
    const by = el ? [-0.13 * r, 0.13 * r] : [0];
    for (let k = 0; k < by.length; k++) {
      const y = by[k];
      const rail = pPoly(1, [0.35 * r, y - 0.075 * r, 1.95 * r, y - 0.075 * r, 1.95 * r, y + 0.075 * r, 0.35 * r, y + 0.075 * r]);
      ctx.fillStyle = P.edges[0];
      ctx.fill(rail);
      Art.stroke(ctx, pLine([0.4 * r, y, 1.9 * r, y]), U.rgba(c, 0.6), 0.6, 2);
      Art.rim(ctx, rail, 0.75, el ? GOLD : c);
      for (let j = 0; j < 3; j++) {
        const x = (0.95 + j * 0.3) * r;
        const coil = pPoly(1, [x - 0.04 * r, y - 0.15 * r, x + 0.04 * r, y - 0.15 * r, x + 0.04 * r, y + 0.15 * r, x - 0.04 * r, y + 0.15 * r]);
        const lit = (j + f) & 1;
        ctx.fillStyle = lit ? (el ? GOLD : c) : P.tones[2];
        if (lit) Art.glow(ctx, c, 3);
        ctx.fill(coil);
        ctx.shadowBlur = 0;
      }
      Art.stroke(ctx, pLine([1.86 * r, y - 0.16 * r, 2.02 * r, y - 0.1 * r]), c, 0.9, 2);
      Art.stroke(ctx, pLine([1.86 * r, y + 0.16 * r, 2.02 * r, y + 0.1 * r]), c, 0.9, 2);
    }
    for (let s = -1; s <= 1; s += 2) {
      const fin = pPoly(r, [-0.25, s * 0.4, -1.05, s * (el ? 0.95 : 0.78), -0.72, s * 0.28]);
      Art.fill(ctx, fin, -0.6 * r, s * 0.5 * r, 0.4 * r, 1);
      Art.rim(ctx, fin, lw * 0.7, el ? GOLD : c);
    }
    Art.fill(ctx, hull, 0, 0, 0.9 * r, 0);
    Art.skin(ctx, A);
    const spine = pPoly(r, [0.7, 0, 0.1, -0.26, -0.62, -0.16, -0.62, 0.16, 0.1, 0.26]);
    Art.fill(ctx, spine, 0.05 * r, 0, 0.5 * r, 2);
    Art.groove(ctx, spine, 0.9);
    Art.rim(ctx, hull, lw);
    const scope = pPoly(r, [0.2, -0.4, 0.82, -0.4, 0.82, -0.2, 0.2, -0.2]);
    Art.fill(ctx, scope, 0.5 * r, -0.3 * r, 0.3 * r, 1);
    Art.rim(ctx, scope, 0.7, el ? GOLD : c);
    Art.lamp(ctx, 0.85 * r, -0.3 * r, 0.09 * r);
    Art.lamp(ctx, 0.42 * r, 0.1 * r, 0.1 * r, c, f ? 0.6 : 1);
    Art.over(ctx, A);
  },

  // hex shield carrier: six armour plates round a core, honeycomb shield slab in front
  shield(ctx, r, c, f, el) {
    const P = Art.P, lw = Art.lw(r);
    const hull = pNgon(0, 0, 0.92 * r, 6, 0);
    const A = { hull, x: 0, y: 0, rad: 0.88 * r, rx: 0.92 * r, ry: 0.8 * r, rear: -0.92 * r, wid: 0.8 * r };
    Art.under(ctx, A);
    Art.fill(ctx, hull, 0, 0, A.rad, 0);
    Art.skin(ctx, A);
    for (let k = 0; k < 6; k++) {
      const a0 = (k / 6) * TAU, a1 = ((k + 1) / 6) * TAU, R0 = 0.84 * r, R1 = 0.5 * r;
      const pl = pLine([Math.cos(a0) * R0, Math.sin(a0) * R0, Math.cos(a1) * R0, Math.sin(a1) * R0, Math.cos(a1) * R1, Math.sin(a1) * R1, Math.cos(a0) * R1, Math.sin(a0) * R1]);
      pl.closePath();
      const am = (a0 + a1) / 2;
      Art.fill(ctx, pl, Math.cos(am) * 0.67 * r, Math.sin(am) * 0.67 * r, 0.3 * r, k & 1 ? 1 : 2);
      Art.groove(ctx, pl, 1);
    }
    Art.rim(ctx, hull, lw, c);
    if (el) {
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * TAU;
        Art.spike(ctx, Math.cos(a) * 0.86 * r, Math.sin(a) * 0.86 * r, a, 0.26 * r, 0.12 * r, GOLD);
      }
      Art.rim(ctx, pNgon(0, 0, 0.72 * r, 6, 0), 0.8, GOLD);
    }
    ctx.fillStyle = '#04070d';
    ctx.beginPath();
    ctx.arc(0, 0, 0.36 * r, 0, TAU);
    ctx.fill();
    Art.stroke(ctx, pCirc(0, 0, 0.36 * r), P.tones[3], 1, 0);
    Art.lamp(ctx, 0, 0, (f ? 0.2 : 0.25) * r, c, f ? 0.7 : 1);
    // honeycomb slab carried in front
    const cr = 0.25 * r;
    for (let k = -1; k <= 1; k++) {
      const cx = (1.0 - Math.abs(k) * 0.1) * r, cy = k * 0.45 * r;
      const cell = pNgon(cx, cy, cr, 6, TAU / 12);
      ctx.fillStyle = U.rgba(c, (k + 1 + f) & 1 ? 0.45 : 0.22);
      ctx.fill(cell);
      ctx.strokeStyle = P.edges[0];
      ctx.lineWidth = lw * 1.4;
      ctx.stroke(cell);
      Art.rim(ctx, cell, lw * 0.6, el ? GOLD : P.h);
    }
    Art.over(ctx, A);
  },

  // phase crystal: faceted gem, glowing inner cell and orbiting shards (it spins, so it reads from every side)
  teleporter(ctx, r, c, f, el) {
    const P = Art.P, lw = Art.lw(r);
    const hull = pPoly(r, [1.05, 0, 0, 1.05, -1.05, 0, 0, -1.05]);
    const A = { hull, x: 0, y: 0, rad: 0.8 * r, rx: 0.75 * r, ry: 0.75 * r, rear: -1.0 * r, wid: 0.9 * r };
    Art.under(ctx, A);
    const ns = el ? 8 : 4;
    for (let k = 0; k < ns; k++) {
      const a = (k / ns) * TAU + Math.PI / 4 + (f ? 0.28 : 0), d = (f ? 1.22 : 1.3) * r;
      const x = Math.cos(a) * d, y = Math.sin(a) * d, ca = Math.cos(a), sa = Math.sin(a);
      const L = 0.16 * r, W = 0.08 * r;
      const sh = pLine([x + ca * L, y + sa * L, x - sa * W, y + ca * W, x - ca * L, y - sa * L, x + sa * W, y - ca * W]);
      sh.closePath();
      ctx.fillStyle = P.h;
      Art.glow(ctx, c, 3);
      ctx.fill(sh);
      ctx.shadowBlur = 0;
    }
    if (el) {
      const star = pPoly(r, [0.8, 0.8, 0, 0.5, -0.8, 0.8, -0.5, 0, -0.8, -0.8, 0, -0.5, 0.8, -0.8, 0.5, 0]);
      Art.fill(ctx, star, 0, 0, 0.9 * r, 1);
      Art.rim(ctx, star, lw * 0.8, GOLD);
    }
    // facets: each triangle a different tone, the gem look
    const tones = [P.tones[3], P.tones[2], P.tones[1], P.edges[1]];
    const V = [1.05, 0, 0, 1.05, -1.05, 0, 0, -1.05];
    for (let k = 0; k < 4; k++) {
      const j = (k + 1) & 3;
      const tri = pLine([0, 0, V[k * 2] * r, V[k * 2 + 1] * r, V[j * 2] * r, V[j * 2 + 1] * r]);
      tri.closePath();
      ctx.fillStyle = tones[(k + (f ? 1 : 0)) & 3];
      ctx.fill(tri);
    }
    Art.skin(ctx, A);
    Art.stroke(ctx, pLine([-1.05 * r, 0, 1.05 * r, 0]), U.rgba(P.spec, 0.35), 0.7, 0);
    Art.stroke(ctx, pLine([0, -1.05 * r, 0, 1.05 * r]), U.rgba(P.spec, 0.35), 0.7, 0);
    Art.rim(ctx, hull, lw, c);
    const cell = pPoly(r, [-0.4, -0.4, 0.4, -0.4, 0.4, 0.4, -0.4, 0.4]);
    ctx.fillStyle = U.rgba(c, 0.3);
    ctx.fill(cell);
    Art.rim(ctx, cell, lw * 0.8, el ? GOLD : P.h);
    Art.lamp(ctx, 0, 0, (f ? 0.24 : 0.2) * r);
    // glints hop between corners
    const gx = f ? 0 : 1.05 * r, gy = f ? -1.05 * r : 0, gs = 0.22 * r;
    Art.stroke(ctx, pLine([gx - gs, gy, gx + gs, gy]), '#ffffff', 0.8, 3);
    Art.stroke(ctx, pLine([gx, gy - gs, gx, gy + gs]), '#ffffff', 0.8, 3);
    Art.over(ctx, A);
  },

  // sinister reviver: skull cranium with slit eyes and teeth, writhing hooked tendrils
  necro(ctx, r, c, f, el) {
    const P = Art.P, lw = Art.lw(r);
    const hull = pEll(-0.08 * r, 0, 0.84 * r, 0.78 * r);
    const A = { hull, x: -0.2 * r, y: 0, rad: 0.7 * r, rx: 0.6 * r, ry: 0.7 * r, rear: -0.92 * r, wid: 0.78 * r };
    Art.under(ctx, A);
    // hooked tendrils writhe between frames
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * TAU + Math.PI / 6 + ((k & 1) === f ? 0.16 : -0.16);
      const p = new Path2D();
      p.moveTo(Math.cos(a) * 0.7 * r, Math.sin(a) * 0.7 * r);
      const ex = Math.cos(a + 0.35) * 1.3 * r, ey = Math.sin(a + 0.35) * 1.3 * r;
      p.quadraticCurveTo(Math.cos(a - 0.2) * 1.15 * r, Math.sin(a - 0.2) * 1.15 * r, ex, ey);
      p.lineTo(Math.cos(a + 0.5) * 1.12 * r, Math.sin(a + 0.5) * 1.12 * r);
      Art.limb(ctx, p, lw * 1.9, el ? GOLD : c);
      Art.lamp(ctx, ex, ey, 0.08 * r, c, 0.8);
    }
    if (el) {
      for (let s = -1; s <= 1; s += 2) {
        const h = new Path2D();
        h.moveTo(0.15 * r, s * 0.55 * r);
        h.quadraticCurveTo(-0.3 * r, s * 1.15 * r, -0.95 * r, s * 1.05 * r);
        h.quadraticCurveTo(-0.35 * r, s * 0.85 * r, -0.15 * r, s * 0.5 * r);
        h.closePath();
        Art.fill(ctx, h, -0.4 * r, s * 0.8 * r, 0.5 * r, 2);
        Art.rim(ctx, h, lw * 0.8, GOLD);
      }
    }
    // hooded cowl with a ribcage down its back
    Art.fill(ctx, hull, -0.1 * r, 0, 0.84 * r, 0);
    Art.skin(ctx, A);
    Art.groove(ctx, pLine([0.05 * r, 0, -0.8 * r, 0]), 1.3);
    for (let k = 0; k < 3; k++) {
      const x = (-0.12 - k * 0.2) * r, w = (0.5 - k * 0.08) * r;
      for (let s = -1; s <= 1; s += 2) {
        const rib = new Path2D();
        rib.moveTo(x, s * 0.05 * r);
        rib.quadraticCurveTo(x - 0.02 * r, s * w, x - 0.2 * r, s * w * 1.05);
        Art.stroke(ctx, rib, P.edges[0], lw * 1.6, 0);
        Art.stroke(ctx, rib, U.mix(P.w, P.l, 0.45), lw * 0.7, 0);
      }
    }
    Art.stroke(ctx, pLine([-0.1 * r, 0, -0.62 * r, 0]), U.rgba(c, 0.7), lw * 0.6, 3);
    Art.rim(ctx, hull, lw);
    // bone mask with hollow eyes and a grinning grille
    const mask = pPoly(r, [0.86, 0, 0.74, -0.34, 0.48, -0.5, 0.18, -0.44, 0.1, 0, 0.18, 0.44, 0.48, 0.5, 0.74, 0.34]);
    const mg = ctx.createRadialGradient(0.42 * r, -0.12 * r, 0, 0.45 * r, 0, 0.6 * r);
    mg.addColorStop(0, U.mix(P.w, '#ffffff', 0.4));
    mg.addColorStop(0.55, U.mix(P.w, P.l, 0.35));
    mg.addColorStop(1, U.mix(P.l, '#000000', 0.2));
    ctx.fillStyle = mg;
    ctx.fill(mask);
    Art.stroke(ctx, mask, P.edges[0], 0.9, 0);
    Art.rim(ctx, mask, lw * 0.6, el ? GOLD : c);
    for (let s = -1; s <= 1; s += 2) {
      const eye = pPoly(r, [0.62, s * 0.08, 0.54, s * 0.34, 0.3, s * 0.34, 0.3, s * 0.12]);
      ctx.fillStyle = '#020604';
      ctx.fill(eye);
      Art.lamp(ctx, 0.44 * r, s * 0.22 * r, (f ? 0.08 : 0.1) * r, el ? GOLD : c, f ? 0.7 : 1);
    }
    ctx.fillStyle = '#020604';
    ctx.fill(pPoly(r, [0.66, 0, 0.58, -0.05, 0.58, 0.05]));
    for (let k = -2; k <= 2; k++) Art.stroke(ctx, pLine([0.7 * r, k * 0.07 * r, 0.8 * r, k * 0.07 * r]), '#020604', 0.8, 0);
    Art.over(ctx, A);
  },

  // elite predator: two-tone chevron hull, forward-swept blades, v visor, twin thrusters
  hunter(ctx, r, c, f, el) {
    const P = Art.P, lw = Art.lw(r);
    const hull = pPoly(r, [1.38, 0, 0.15, -0.55, -0.62, -0.98, -0.22, -0.36, -0.5, 0, -0.22, 0.36, -0.62, 0.98, 0.15, 0.55]);
    const A = { hull, x: 0.1 * r, y: 0, rad: 0.72 * r, rx: 0.9 * r, ry: 0.58 * r, rear: -0.5 * r, wid: 0.58 * r };
    Art.under(ctx, A);
    for (let s = -1; s <= 1; s += 2) Art.flame(ctx, -0.42 * r, s * 0.24 * r, (f ? 0.5 : 0.78) * r * (el ? 1.2 : 1), 0.13 * r, c);
    if (el) {
      for (let s = -1; s <= 1; s += 2) {
        const rb = pPoly(r, [-0.35, s * 0.62, -1.15, s * 1.12, -0.55, s * 0.72]);
        Art.fill(ctx, rb, -0.7 * r, s * 0.8 * r, 0.4 * r, 1);
        Art.rim(ctx, rb, lw * 0.7, GOLD);
      }
    }
    for (let s = -1; s <= 1; s += 2) {
      const bl = pPoly(r, [-0.3, s * 0.6, 1.2, s * 0.98, 0.32, s * 0.86, -0.08, s * 0.78]);
      Art.fill(ctx, bl, 0.4 * r, s * 0.85 * r, 0.6 * r, 2);
      Art.rim(ctx, bl, lw * 0.7, el ? GOLD : c);
      Art.stroke(ctx, pLine([-0.2 * r, s * 0.62 * r, 1.2 * r, s * 0.98 * r]), '#ffffff', 0.6, 2);
    }
    Art.fill(ctx, hull, 0.1 * r, 0, 0.95 * r, 0);
    ctx.save();
    ctx.clip(hull);
    ctx.fillStyle = U.rgba(P.spec, 0.1);
    ctx.fillRect(-r, -r, 2.5 * r, r);
    ctx.restore();
    Art.skin(ctx, A);
    const ridge = pPoly(r, [1.1, 0, 0.2, -0.2, -0.36, 0, 0.2, 0.2]);
    Art.fill(ctx, ridge, 0.3 * r, 0, 0.5 * r, 2);
    Art.groove(ctx, ridge, 0.9);
    Art.rim(ctx, hull, lw, el ? GOLD : c);
    for (let s = -1; s <= 1; s += 2) {
      const nac = pPoly(r, [-0.2, s * 0.14, -0.46, s * 0.14, -0.46, s * 0.34, -0.2, s * 0.34]);
      Art.fill(ctx, nac, -0.33 * r, s * 0.24 * r, 0.18 * r, 1);
      Art.stroke(ctx, nac, P.edges[0], 0.7, 0);
    }
    const visor = pLine([0.38 * r, -0.17 * r, 0.64 * r, 0, 0.38 * r, 0.17 * r]);
    Art.stroke(ctx, visor, el ? GOLD : c, Math.max(1.6, r * 0.13), 4);
    Art.stroke(ctx, visor, '#ffffff', Math.max(0.6, r * 0.045), 0);
    Art.over(ctx, A);
  },

  // artillery: outrigger feet, armoured base, big mortar bore and an ammo rack
  mortar(ctx, r, c, f, el) {
    const P = Art.P, lw = Art.lw(r);
    const hull = pPoly(r, [-0.62, -0.85, 0.62, -0.85, 0.85, -0.62, 0.85, 0.62, 0.62, 0.85, -0.62, 0.85, -0.85, 0.62, -0.85, -0.62]);
    const A = { hull, x: 0, y: 0, rad: 0.85 * r, rx: 0.85 * r, ry: 0.85 * r, rear: -0.85 * r, wid: 0.85 * r };
    Art.under(ctx, A);
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * TAU + Math.PI / 4, ca = Math.cos(a), sa = Math.sin(a);
      Art.limb(ctx, pLine([ca * 0.7 * r, sa * 0.7 * r, ca * 1.28 * r, sa * 1.28 * r]), lw * 2.2, el ? GOLD : c);
      const pad = pCirc(ca * 1.3 * r, sa * 1.3 * r, 0.14 * r);
      Art.fill(ctx, pad, ca * 1.3 * r, sa * 1.3 * r, 0.14 * r, 1);
      Art.rim(ctx, pad, 0.8);
    }
    Art.fill(ctx, hull, 0, 0, 1.0 * r, 0);
    Art.skin(ctx, A);
    Art.groove(ctx, pPoly(r, [-0.68, -0.68, 0.68, -0.68, 0.68, 0.68, -0.68, 0.68]), 1);
    Art.rim(ctx, hull, lw);
    // ammo rack at the back
    for (let k = -1; k <= 1; k++) {
      const sx = -0.62 * r, sy = k * 0.3 * r;
      const sh = pCirc(sx, sy, 0.11 * r);
      Art.fill(ctx, sh, sx, sy, 0.11 * r, 2);
      Art.lamp(ctx, sx, sy, 0.05 * r, c, 0.8);
    }
    const ring = pCirc(0.12 * r, 0, 0.6 * r);
    Art.fill(ctx, ring, 0.12 * r, 0, 0.6 * r, 1);
    Art.rim(ctx, ring, lw * 0.8, el ? GOLD : c);
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * TAU;
      ctx.fillStyle = P.shine;
      ctx.beginPath();
      ctx.arc(0.12 * r + Math.cos(a) * 0.51 * r, Math.sin(a) * 0.51 * r, Math.max(0.5, 0.035 * r), 0, TAU);
      ctx.fill();
    }
    const tubes = el ? [[0.14 * r, -0.2 * r, 0.24 * r], [0.14 * r, 0.2 * r, 0.24 * r]] : [[0.14 * r, 0, 0.4 * r]];
    for (let k = 0; k < tubes.length; k++) {
      const [tx, ty, tr] = tubes[k];
      const tube = pCirc(tx, ty, tr);
      Art.fill(ctx, tube, tx, ty, tr, 2);
      Art.rim(ctx, tube, lw * 0.8, el ? GOLD : c);
      // hot bore
      const g = ctx.createRadialGradient(tx, ty, 0, tx, ty, tr * 0.68);
      g.addColorStop(0, U.rgba(c, f ? 0.9 : 0.55));
      g.addColorStop(0.5, U.mix(c, '#000000', 0.7));
      g.addColorStop(1, '#030101');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(tx, ty, tr * 0.68, 0, TAU);
      ctx.fill();
    }
    Art.lamp(ctx, -0.62 * r, -0.62 * r, 0.07 * r, c, f ? 1 : 0.3);
    Art.lamp(ctx, 0.62 * r, 0.62 * r, 0.07 * r, c, f ? 0.3 : 1);
    Art.over(ctx, A);
  },

  // cluster: three membrane pods, each carrying a dormant swarm dart, around a pulsing core
  splitter(ctx, r, c, f, el) {
    const P = Art.P, lw = Art.lw(r);
    const pr = (f ? 0.58 : 0.55) * r;
    const hull = new Path2D();
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * TAU;
      hull.moveTo(Math.cos(a) * 0.42 * r + pr, Math.sin(a) * 0.42 * r);
      hull.arc(Math.cos(a) * 0.42 * r, Math.sin(a) * 0.42 * r, pr, 0, TAU);
    }
    const A = { hull, x: 0, y: 0, rad: 0.85 * r, rx: 0.9 * r, ry: 0.85 * r, rear: -0.9 * r, wid: 0.85 * r };
    Art.under(ctx, A);
    if (el) {
      for (let k = 0; k < 3; k++) {
        const a = (k / 3) * TAU + Math.PI / 3, x = Math.cos(a) * 0.78 * r, y = Math.sin(a) * 0.78 * r;
        const sp = pCirc(x, y, 0.3 * r);
        Art.fill(ctx, sp, x, y, 0.3 * r, 1);
        Art.rim(ctx, sp, lw * 0.8, GOLD);
        Art.lamp(ctx, x, y, 0.1 * r, GOLD);
      }
    }
    // outline first, then the fill covers where the pods overlap, so only the outer edge glows
    ctx.strokeStyle = P.edges[0];
    ctx.lineWidth = lw * 3;
    ctx.stroke(hull);
    Art.rim(ctx, hull, lw * 1.6);
    Art.fill(ctx, hull, 0, 0, 0.95 * r, 0);
    Art.skin(ctx, A);
    // seams where the cells press together
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * TAU + Math.PI / 3;
      Art.groove(ctx, pLine([0, 0, Math.cos(a) * 0.72 * r, Math.sin(a) * 0.72 * r]), 1.3);
    }
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * TAU, x = Math.cos(a) * 0.42 * r, y = Math.sin(a) * 0.42 * r;
      const ca = Math.cos(a), sa = Math.sin(a);
      // glossy membrane: bright rim light, darker middle, lit nucleus
      const g = ctx.createRadialGradient(x + ca * pr * 0.2, y + sa * pr * 0.2, 0, x, y, pr * 0.8);
      g.addColorStop(0, U.rgba(P.h, 0.55));
      g.addColorStop(0.6, U.rgba(c, 0.2));
      g.addColorStop(1, U.rgba(c, 0.05));
      ctx.fillStyle = g;
      ctx.fill(pCirc(x, y, pr * 0.8));
      // dormant dart pointing out of its pod
      const d = 0.22 * r;
      const dart = pLine([x + ca * d * 1.3, y + sa * d * 1.3, x - ca * d * 0.8 - sa * d * 0.8, y - sa * d * 0.8 + ca * d * 0.8, x - ca * d * 0.3, y - sa * d * 0.3, x - ca * d * 0.8 + sa * d * 0.8, y - sa * d * 0.8 - ca * d * 0.8]);
      dart.closePath();
      ctx.fillStyle = P.edges[0];
      ctx.fill(dart);
      Art.stroke(ctx, dart, P.w, 0.8, 2);
      Art.lamp(ctx, x + ca * d * 0.35, y + sa * d * 0.35, Math.max(0.6, 0.06 * r), c, f ? 1 : 0.6);
      // specular arc on the membrane
      const sp = new Path2D();
      sp.arc(x, y, pr * 0.75, a - 2.2, a - 1.3);
      Art.stroke(ctx, sp, 'rgba(255,255,255,0.55)', Math.max(0.7, r * 0.05), 0);
    }
    const core = pNgon(0, 0, 0.24 * r, 3, Math.PI / 3);
    Art.fill(ctx, core, 0, 0, 0.24 * r, 2);
    Art.rim(ctx, core, lw * 0.6, el ? GOLD : P.h);
    Art.lamp(ctx, 0, 0, (f ? 0.14 : 0.11) * r, el ? GOLD : c);
    Art.over(ctx, A);
  },

  // glitch ghost: hooded head, tattered streamers, chromatic split and torn scan strips
  wraith(ctx, r, c, f, el) {
    const P = Art.P, lw = Art.lw(r);
    const w = f ? 0.12 : -0.08;
    const hull = new Path2D();
    hull.moveTo(1.15 * r, 0);
    hull.quadraticCurveTo(1.05 * r, -0.62 * r, 0.4 * r, -0.72 * r);
    hull.quadraticCurveTo(-0.1 * r, -0.72 * r, -0.4 * r, -0.62 * r);
    hull.lineTo(-1.15 * r, (-0.78 - w) * r);
    hull.lineTo(-0.72 * r, -0.28 * r);
    hull.lineTo(-1.35 * r, (0.05 + w) * r);
    hull.lineTo(-0.72 * r, 0.3 * r);
    hull.lineTo(-1.0 * r, (0.85 - w) * r);
    hull.lineTo(-0.3 * r, 0.62 * r);
    hull.quadraticCurveTo(0.2 * r, 0.74 * r, 0.4 * r, 0.72 * r);
    hull.quadraticCurveTo(1.05 * r, 0.62 * r, 1.15 * r, 0);
    hull.closePath();
    const A = { hull, x: 0.1 * r, y: 0, rad: 0.72 * r, rx: 0.8 * r, ry: 0.62 * r, rear: -0.75 * r, wid: 0.62 * r };
    Art.under(ctx, A);
    // chromatic split behind the body
    ctx.save();
    ctx.translate(0, f ? 1.6 : -1.2);
    Art.stroke(ctx, hull, 'rgba(0,229,255,0.55)', lw, 0);
    ctx.restore();
    ctx.save();
    ctx.translate(0, f ? -1.4 : 1.2);
    Art.stroke(ctx, hull, U.rgba(P.h, 0.6), lw, 0);
    ctx.restore();
    if (el) {
      for (let s = -1; s <= 1; s += 2) {
        const h = pPoly(r, [0.55, s * 0.55, -0.1, s * 1.12, 0.12, s * 0.62]);
        Art.fill(ctx, h, 0.2 * r, s * 0.8 * r, 0.4 * r, 2);
        Art.rim(ctx, h, lw * 0.8, GOLD);
      }
    }
    // the body fades toward the tail
    const g = ctx.createLinearGradient(1.15 * r, 0, -1.35 * r, 0);
    g.addColorStop(0, P.tones[2]);
    g.addColorStop(0.4, P.tones[0]);
    g.addColorStop(1, U.rgba(P.tones[0], 0.15));
    ctx.fillStyle = g;
    ctx.fill(hull);
    Art.skin(ctx, A);
    // scanlines through the body
    ctx.save();
    ctx.clip(hull);
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    for (let y = -r; y < r; y += 2.2) ctx.fillRect(-1.4 * r, y + (f ? 1.1 : 0), 2.6 * r, 0.9);
    ctx.restore();
    Art.rim(ctx, hull, lw);
    for (let s = -1; s <= 1; s += 2) {
      const eye = pPoly(r, [0.82, s * 0.08, 0.58, s * 0.34, 0.46, s * 0.24, 0.6, s * 0.1]);
      ctx.fillStyle = '#000000';
      ctx.fill(eye);
      Art.stroke(ctx, eye, el ? GOLD : P.w, Math.max(0.8, r * 0.07), 4);
    }
    Art.stroke(ctx, pLine([0.95 * r, -0.12 * r, 0.88 * r, -0.04 * r, 0.96 * r, 0.03 * r, 0.88 * r, 0.1 * r]), P.w, 0.7, 3);
    Art.glitch(ctx, (f ? 0.1 : -0.45) * r, 0.14 * r, (f ? -0.18 : 0.14) * r);
    Art.over(ctx, A);
  },

  // shield pylon: node ring with arcing links around a faceted emitter crystal
  pylon(ctx, r, c, f, el) {
    const P = Art.P, lw = Art.lw(r);
    const hull = pPoly(r, [0, -1.3, 0.55, 0, 0, 1.3, -0.55, 0]);
    const A = { hull, x: 0, y: 0, rad: 0.6 * r, rx: 0.55 * r, ry: 1.1 * r, rear: -0.55 * r, wid: 0.5 * r };
    Art.under(ctx, A);
    const ring = new Path2D();
    ring.arc(0, 0, 0.98 * r, 0, TAU);
    ring.arc(0, 0, 0.78 * r, 0, TAU, true);
    ctx.fillStyle = U.rgba(c, 0.07);
    ctx.fill(pCirc(0, 0, 0.78 * r));
    Art.fill(ctx, ring, 0, 0, 0.98 * r, 1);
    Art.stroke(ctx, pCirc(0, 0, 0.88 * r), 'rgba(0,0,0,0.5)', 1, 0);
    Art.rim(ctx, pCirc(0, 0, 0.98 * r), lw * 0.8, el ? GOLD : c);
    Art.rim(ctx, pCirc(0, 0, 0.78 * r), lw * 0.5, U.rgba(c, 0.8));
    // lightning between opposite node pairs, swapping each frame
    const nodes = [];
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * TAU + Math.PI / 4;
      nodes.push([Math.cos(a) * 0.88 * r, Math.sin(a) * 0.88 * r]);
    }
    const i0 = f ? 1 : 0, n0 = nodes[i0], n1 = nodes[i0 + 1];
    const zz = [n0[0], n0[1]];
    for (let j = 1; j < 5; j++) {
      const q = j / 5, nx = -(n1[1] - n0[1]), ny = n1[0] - n0[0], o = (j & 1 ? 0.12 : -0.12);
      zz.push(n0[0] + (n1[0] - n0[0]) * q + nx * o, n0[1] + (n1[1] - n0[1]) * q + ny * o);
    }
    zz.push(n1[0], n1[1]);
    Art.stroke(ctx, pLine(zz), P.h, 0.8, 4);
    for (let k = 0; k < 4; k++) {
      const [x, y] = nodes[k], s = 0.13 * r;
      const nd = pPoly(1, [x - s, y - s, x + s, y - s, x + s, y + s, x - s, y + s]);
      Art.fill(ctx, nd, x, y, s, 2);
      Art.stroke(ctx, nd, P.edges[0], 0.7, 0);
      Art.lamp(ctx, x, y, s * 0.55, el ? GOLD : c, k === i0 || k === i0 + 1 ? 1 : 0.4);
    }
    // crystal: lit and shaded halves
    ctx.fillStyle = P.tones[3];
    ctx.fill(pPoly(r, [0, -1.3, 0.55, 0, 0, 1.3]));
    ctx.fillStyle = P.tones[1];
    ctx.fill(pPoly(r, [0, -1.3, -0.55, 0, 0, 1.3]));
    Art.skin(ctx, A);
    Art.stroke(ctx, pLine([0, -1.2 * r, 0, 1.2 * r]), U.rgba(P.spec, 0.45), 0.8, 0);
    Art.rim(ctx, hull, lw);
    for (let s = -1; s <= 1; s += 2) {
      const cap = pPoly(r, [0, s * 1.3, 0.16, s * 0.95, -0.16, s * 0.95]);
      ctx.fillStyle = el ? GOLD_DK : P.edges[0];
      ctx.fill(cap);
      Art.rim(ctx, cap, 0.7, el ? GOLD : c);
    }
    Art.lamp(ctx, 0, 0, (f ? 0.28 : 0.23) * r, c, f ? 1 : 0.8);
    Art.over(ctx, A);
  },

  // parasite: wriggling segmented body, sucker mouth and sickle mandibles that snap shut
  leech(ctx, r, c, f, el) {
    const P = Art.P, lw = Art.lw(r);
    const wig = f ? 1 : -1;
    const segs = [[-1.02, 0.2 * wig, 0.26], [-0.7, -0.12 * wig, 0.36], [-0.3, 0.05 * wig, 0.46]];
    const head = pEll(0.3 * r, 0, 0.5 * r, 0.5 * r);
    const body = new Path2D();
    body.addPath(head);
    body.ellipse(segs[2][0] * r, segs[2][1] * r, segs[2][2] * 1.15 * r, segs[2][2] * r, 0, 0, TAU);
    const A = { hull: body, x: 0.02 * r, y: 0, rad: 0.62 * r, rx: 0.8 * r, ry: 0.5 * r, rear: -0.74 * r, wid: 0.48 * r };
    Art.under(ctx, A);
    // one continuous body: soft dark outline round each segment, the neon only on the back ridge
    for (let k = 0; k < 3; k++) {
      const [sx, sy, sr] = segs[k];
      if (el) Art.spike(ctx, sx * r - sr * 0.2 * r, sy * r, Math.PI + (k - 1) * 0.35, 0.34 * r, 0.09 * r, GOLD);
      const seg = pEll(sx * r, sy * r, sr * 1.2 * r, sr * r);
      ctx.strokeStyle = P.edges[0];
      ctx.lineWidth = lw * 2;
      ctx.stroke(seg);
      Art.fill(ctx, seg, sx * r, sy * r, sr * r, k & 1 ? 1 : 0);
      Art.stroke(ctx, seg, U.rgba(c, 0.55), lw * 0.6, 2);
      Art.lamp(ctx, sx * r, sy * r, Math.max(0.7, sr * 0.28 * r), c, (k + f) & 1 ? 1 : 0.45);
    }
    // sickle mandibles: open on one frame, snapped shut on the other
    for (let s = -1; s <= 1; s += 2) {
      const tipY = (f ? 0.12 : 0.52) * s * r, tipX = (f ? 1.34 : 1.4) * r;
      const m = new Path2D();
      m.moveTo(0.56 * r, s * 0.28 * r);
      m.quadraticCurveTo(1.12 * r, s * 0.76 * r, tipX, tipY);
      m.quadraticCurveTo(1.0 * r, s * 0.48 * r, 0.62 * r, s * 0.08 * r);
      m.closePath();
      Art.fill(ctx, m, 1.0 * r, s * 0.4 * r, 0.4 * r, 2);
      Art.rim(ctx, m, lw * 0.75, el ? GOLD : c);
    }
    ctx.strokeStyle = P.edges[0];
    ctx.lineWidth = lw * 2;
    ctx.stroke(head);
    Art.fill(ctx, head, 0.3 * r, 0, 0.5 * r, 1);
    Art.skin(ctx, A);
    Art.groove(ctx, pEll(0.26 * r, 0, 0.3 * r, 0.38 * r), 0.9);
    Art.rim(ctx, head, lw);
    // round sucker mouth ringed with teeth
    ctx.fillStyle = '#060802';
    ctx.beginPath();
    ctx.arc(0.68 * r, 0, 0.2 * r, 0, TAU);
    ctx.fill();
    Art.stroke(ctx, pCirc(0.68 * r, 0, 0.2 * r), P.tones[3], 0.8, 0);
    for (let k = 0; k < 7; k++) {
      const a = (k / 7) * TAU;
      ctx.fillStyle = P.w;
      ctx.beginPath();
      ctx.arc(0.68 * r + Math.cos(a) * 0.13 * r, Math.sin(a) * 0.13 * r, Math.max(0.4, 0.035 * r), 0, TAU);
      ctx.fill();
    }
    Art.lamp(ctx, 0.62 * r, 0, 0.06 * r, c, f ? 1 : 0.5);
    Art.lamp(ctx, 0.3 * r, -0.28 * r, 0.085 * r, el ? GOLD : c);
    Art.lamp(ctx, 0.3 * r, 0.28 * r, 0.085 * r, el ? GOLD : c);
    Art.over(ctx, A);
  },

  // sentry: anchored hex base, domed head, shrouded twin barrels and a scanning sensor
  turret(ctx, r, c, f, el) {
    const P = Art.P, lw = Art.lw(r);
    const hull = pNgon(0, 0, r, 6, 0);
    const A = { hull, x: 0, y: 0, rad: 0.92 * r, rx: r, ry: 0.87 * r, rear: -r, wid: 0.87 * r };
    Art.under(ctx, A);
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * TAU + Math.PI / 3, ca = Math.cos(a), sa = Math.sin(a);
      const foot = pLine([ca * 0.8 * r - sa * 0.22 * r, sa * 0.8 * r + ca * 0.22 * r, ca * 1.15 * r - sa * 0.14 * r, sa * 1.15 * r + ca * 0.14 * r, ca * 1.15 * r + sa * 0.14 * r, sa * 1.15 * r - ca * 0.14 * r, ca * 0.8 * r + sa * 0.22 * r, sa * 0.8 * r - ca * 0.22 * r]);
      foot.closePath();
      Art.fill(ctx, foot, ca * r, sa * r, 0.25 * r, 1);
      Art.rim(ctx, foot, 0.8, el ? GOLD : c);
    }
    Art.fill(ctx, hull, 0, 0, r, 0);
    Art.skin(ctx, A);
    Art.groove(ctx, pNgon(0, 0, 0.74 * r, 6, 0), 1);
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * TAU;
      ctx.fillStyle = P.shine;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * 0.86 * r, Math.sin(a) * 0.86 * r, Math.max(0.5, 0.04 * r), 0, TAU);
      ctx.fill();
    }
    Art.rim(ctx, hull, lw);
    if (el) {
      for (let s = -1; s <= 1; s += 2) {
        const pod = pPoly(r, [-0.35, s * 0.46, 0.15, s * 0.46, 0.15, s * 0.72, -0.35, s * 0.72]);
        Art.fill(ctx, pod, -0.1 * r, s * 0.59 * r, 0.3 * r, 2);
        Art.rim(ctx, pod, 0.8, GOLD);
        for (let j = 0; j < 2; j++) Art.lamp(ctx, 0.1 * r, s * (0.53 + j * 0.13) * r, 0.045 * r, GOLD);
      }
    }
    // counterweight, barrels, shroud, dome
    const cw = pPoly(r, [-0.66, -0.3, -0.3, -0.3, -0.3, 0.3, -0.66, 0.3]);
    Art.fill(ctx, cw, -0.48 * r, 0, 0.3 * r, 1);
    Art.groove(ctx, cw, 0.9);
    for (let s = -1; s <= 1; s += 2) {
      const y = s * 0.13 * r, bw = 0.075 * r;
      const bar = pPoly(1, [0.3 * r, y - bw, 1.42 * r, y - bw, 1.42 * r, y + bw, 0.3 * r, y + bw]);
      const cg = ctx.createLinearGradient(0, y - bw, 0, y + bw);
      cg.addColorStop(0, P.edges[1]);
      cg.addColorStop(0.4, P.tones[3]);
      cg.addColorStop(1, P.edges[0]);
      ctx.fillStyle = cg;
      ctx.fill(bar);
      Art.rim(ctx, bar, 0.7, el ? GOLD : c);
      Art.lamp(ctx, 1.42 * r, y, bw * 0.7, c, 0.6);
    }
    const shroud = pPoly(r, [0.3, -0.3, 0.74, -0.26, 0.74, 0.26, 0.3, 0.3]);
    Art.fill(ctx, shroud, 0.52 * r, 0, 0.3 * r, 1);
    for (let k = 0; k < 3; k++) Art.groove(ctx, pLine([(0.42 + k * 0.1) * r, -0.22 * r, (0.42 + k * 0.1) * r, 0.22 * r]), 0.8);
    Art.rim(ctx, shroud, 0.8, el ? GOLD : c);
    const dome = pCirc(0, 0, 0.5 * r);
    Art.fill(ctx, dome, 0, 0, 0.5 * r, 2);
    Art.groove(ctx, pCirc(0, 0, 0.34 * r), 0.9);
    Art.rim(ctx, dome, lw, el ? GOLD : c);
    Art.lamp(ctx, 0.2 * r, -0.26 * r, 0.1 * r, c, f ? 1 : 0.35);
    Art.lamp(ctx, 0.2 * r, 0.26 * r, 0.1 * r, c, f ? 0.35 : 1);
    Art.over(ctx, A);
  },

  // sonic emitter: speaker cone in front, outgoing sound arcs, resonator pods and tail fins
  howler(ctx, r, c, f, el) {
    const P = Art.P, lw = Art.lw(r);
    const hull = pCirc(0, 0, 0.8 * r);
    const A = { hull, x: 0, y: 0, rad: 0.8 * r, rx: 0.8 * r, ry: 0.8 * r, rear: -0.8 * r, wid: 0.8 * r };
    Art.under(ctx, A);
    // sound arcs move outward between frames
    for (let k = 0; k < 3; k++) {
      const R = (0.95 + k * 0.4 + (f ? 0.14 : 0)) * r;
      const arc = new Path2D();
      arc.arc(-0.2 * r, 0, R, -0.8, 0.8);
      ctx.globalAlpha = (0.85 - k * 0.25) * (f && k === 2 ? 0.6 : 1);
      Art.stroke(ctx, arc, c, Math.max(1.2, r * 0.08) * (1 - k * 0.15), 4);
      ctx.globalAlpha = 1;
    }
    for (let s = -1; s <= 1; s += 2) {
      const fin = pPoly(r, [-0.45, s * 0.5, -1.18, s * 0.72, -0.95, s * 0.3, -0.7, s * 0.2]);
      Art.fill(ctx, fin, -0.8 * r, s * 0.45 * r, 0.4 * r, 1);
      Art.rim(ctx, fin, lw * 0.8, el ? GOLD : c);
      if (el) Art.spike(ctx, -0.72 * r, s * 0.1 * r, Math.PI + s * 0.2, 0.46 * r, 0.1 * r, GOLD);
    }
    Art.fill(ctx, hull, 0, 0, A.rad, 0);
    Art.skin(ctx, A);
    // grille on the back half
    ctx.save();
    ctx.clip(hull);
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    for (let k = 0; k < 4; k++) ctx.fillRect((-0.72 + k * 0.1) * r, -0.3 * r, 0.05 * r, 0.6 * r);
    ctx.restore();
    Art.rim(ctx, hull, lw);
    for (let s = -1; s <= 1; s += 2) {
      const pod = pCirc(-0.12 * r, s * 0.76 * r, 0.2 * r);
      Art.fill(ctx, pod, -0.12 * r, s * 0.76 * r, 0.2 * r, 2);
      Art.rim(ctx, pod, lw * 0.7, el ? GOLD : c);
      Art.lamp(ctx, -0.12 * r, s * 0.76 * r, 0.08 * r, c, f ? 1 : 0.5);
    }
    const bez = pCirc(0.2 * r, 0, 0.56 * r);
    Art.fill(ctx, bez, 0.2 * r, 0, 0.56 * r, 1);
    Art.rim(ctx, bez, lw * 0.8, el ? GOLD : c);
    const cone = ctx.createRadialGradient(0.2 * r, 0, 0, 0.2 * r, 0, 0.46 * r);
    cone.addColorStop(0, U.mix(c, '#000000', 0.2));
    cone.addColorStop(0.35, '#07050f');
    cone.addColorStop(0.8, P.tones[1]);
    cone.addColorStop(1, P.tones[3]);
    ctx.fillStyle = cone;
    ctx.fill(pCirc(0.2 * r, 0, 0.46 * r));
    Art.groove(ctx, pCirc(0.2 * r, 0, 0.34 * r), 0.9);
    Art.groove(ctx, pCirc(0.2 * r, 0, 0.24 * r), 0.8);
    Art.lamp(ctx, 0.2 * r, 0, (f ? 0.17 : 0.13) * r, c, f ? 1 : 0.7);
    Art.over(ctx, A);
  },

  // null echo: a red hologram of the null boss figure with cape, arm blades and a chromatic split
  clone(ctx, r, c, f, el) {
    const P = Art.P, lw = Art.lw(r);
    const body = pEll(-0.12 * r, 0, 0.5 * r, 0.9 * r);
    const A = { hull: body, x: -0.12 * r, y: 0, rad: 0.7 * r, rx: 0.5 * r, ry: 0.9 * r, rear: -0.62 * r, wid: 0.9 * r };
    Art.under(ctx, A);
    const cw = f ? 0.08 : -0.04;
    const cape = pPoly(r, [-0.5, -0.72, -1.3, -0.4 - cw, -0.98, 0, -1.3, 0.4 + cw, -0.5, 0.72]);
    ctx.fillStyle = U.rgba(P.tones[0], 0.75);
    ctx.fill(cape);
    Art.rim(ctx, cape, lw * 0.7, U.rgba(c, 0.8));
    const arms = new Path2D();
    for (let s = -1; s <= 1; s += 2) {
      arms.moveTo(-0.1 * r, s * 0.8 * r);
      arms.lineTo(0.7 * r, s * 0.98 * r);
      arms.lineTo(1.35 * r, s * 0.62 * r);
    }
    // chromatic ghosts of the outline
    for (let k = 0; k < 2; k++) {
      ctx.save();
      ctx.translate(k ? 1.8 : -1.8, f ? 1 : -1);
      const col = k ? U.rgba(P.h, 0.5) : 'rgba(0,229,255,0.45)';
      Art.stroke(ctx, body, col, lw, 0);
      Art.stroke(ctx, arms, col, lw, 0);
      ctx.restore();
    }
    Art.limb(ctx, arms, lw * 2, el ? GOLD : c);
    Art.fill(ctx, body, -0.12 * r, 0, 0.9 * r, 0);
    Art.skin(ctx, A);
    ctx.save();
    ctx.clip(body);
    ctx.fillStyle = U.rgba(c, 0.16);
    for (let y = -r; y < r; y += 2.4) ctx.fillRect(-r, y + (f ? 1.2 : 0), 2 * r, 1);
    ctx.restore();
    Art.rim(ctx, body, lw, el ? GOLD : c);
    const head = pCirc(0.3 * r, 0, 0.36 * r);
    Art.fill(ctx, head, 0.3 * r, 0, 0.36 * r, 2);
    Art.rim(ctx, head, lw, el ? GOLD : c);
    Art.stroke(ctx, pLine([0.42 * r, -0.2 * r, 0.56 * r, 0, 0.42 * r, 0.2 * r]), P.w, Math.max(1, r * 0.06), 4);
    Art.lamp(ctx, 0.46 * r, 0, 0.1 * r, '#ffffff');
    Art.glitch(ctx, (f ? 0.3 : -0.55) * r, 0.12 * r, (f ? 0.14 : -0.1) * r);
    Art.over(ctx, A);
  },
};
