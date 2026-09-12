'use strict';
// enemy roster, prerendered sprites, spawning and behaviours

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
      if (Math.random() < 0.6) Particles.trail(e.x, e.y, '#ff5a36', 9, 0.25);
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
      if (Math.random() < 0.7) Particles.add(c.x + U.rand(-10, 10), c.y + U.rand(-10, 10), (e.x - c.x) * 1.4, (e.y - c.y) * 1.4, 0.5, 5, '#5dff9a', 0, 0, 0);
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
      Particles.trail(e.x, e.y, e.def.color, e.r, 0.2);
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
  tmp: [],

  init() { this.buildSprites(); },

  clear() { this.list.length = 0; },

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
    };
    e.baseSpeed = e.speed;
    e.hp = e.maxHp * (o.hpFrac || 1);
    e.baseContact = e.contact;
    if (type === 'wraith') e.st = U.rand(1.5, 2.5);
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
    for (let i = 0; i < list.length; i++) {
      const e = list[i];
      if (e.dead) continue;
      const edt = dt * ets;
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
        if (Math.random() < 0.15) Particles.add(e.x + U.rand(-8, 8), e.y + U.rand(-8, 8), 0, -40, 0.3, 4, '#7d5aff', 0, 0, 1);
      } else if (e.baseSpeed && e.speed !== e.baseSpeed) e.speed = e.baseSpeed;

      if (e.isBoss) e.boss.update(edt, g);
      else if (!stunned && p && !p.dead) AI[e.type](e, edt, g, p);
      else { e.vx *= 0.85; e.vy *= 0.85; }
      if (e.dead) continue;

      e.x += e.vx * edt + e.kx * dt;
      e.y += e.vy * edt + e.ky * dt;
      const kd = Math.exp(-7 * dt);
      e.kx *= kd;
      e.ky *= kd;

      if (e.speed > 0 && !e.isBoss && World.resolveCircle(e) && p) {
        const tx = -e._ny, ty = e._nx;
        const sgn = tx * (p.x - e.x) + ty * (p.y - e.y) >= 0 ? 1 : -1;
        e.x += tx * sgn * e.speed * 0.55 * edt;
        e.y += ty * sgn * e.speed * 0.55 * edt;
      }
      if (g.arena && e.type !== 'pylon') g.clampToArena(e);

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

  separate(g) {
    const list = this.list, tmp = this.tmp;
    for (let i = 0; i < list.length; i++) {
      const e = list[i];
      if (e.dead || e.spawnT > 0 || e.isBoss || e.type === 'pylon') continue;
      const near = g.grid.query(e.x, e.y, e.r * 2, tmp);
      for (let k = 0; k < near.length; k++) {
        const o = near[k];
        if (o === e || o.dead || o.spawnT > 0 || o.type === 'pylon') continue;
        if (!o.isBoss && o.id < e.id) continue;
        const dx = o.x - e.x, dy = o.y - e.y;
        const rr = e.r + o.r;
        const d2 = dx * dx + dy * dy;
        if (d2 >= rr * rr) continue;
        if (d2 < 0.01) { e.x += U.rand(-1, 1); e.y += U.rand(-1, 1); continue; }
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
      }
    }
  },

  // ---------- rendering ----------

  draw(ctx, g, v) {
    const t = g.time;
    for (const e of this.list) {
      if (e.dead) continue;
      const m = e.r * 3 + 40;
      if (e.x + m < v.x0 || e.x - m > v.x1 || e.y + m < v.y0 || e.y - m > v.y1) {
        if (!(e.type === 'sniper' && e.state === 'aim')) continue;
      }
      if (e.isBoss) { e.boss.draw(ctx, g); continue; }
      this.drawOne(ctx, e, t, g);
    }
  },

  drawOne(ctx, e, t, g) {
    const d = e.def;
    const spr = this.sprites[d.shape];
    let scale = e.r / d.r;
    let alpha = 1;

    if (e.type === 'sniper' && e.state === 'aim') {
      const k = 1 - e.st / 1.15;
      const locked = e.st <= 0.3;
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = locked ? '#ffffff' : '#ff4df0';
      ctx.globalAlpha = locked ? (Math.sin(t * 60) > 0 ? 0.9 : 0.4) : 0.15 + k * 0.4;
      ctx.lineWidth = locked ? 2.5 : 1.5;
      ctx.beginPath();
      ctx.moveTo(e.x, e.y);
      ctx.lineTo(e.x + Math.cos(e.aimA) * 1500, e.y + Math.sin(e.aimA) * 1500);
      ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
    }
    if (e.type === 'necro' && e.state === 'channel' && e.corpse) {
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = '#5dff9a';
      ctx.globalAlpha = 0.4 + 0.3 * Math.sin(t * 20);
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(e.x, e.y);
      ctx.lineTo(e.corpse.x, e.corpse.y);
      ctx.stroke();
      ctx.globalAlpha = 0.6;
      ctx.drawImage(Glow.get('#5dff9a'), e.corpse.x - 26, e.corpse.y - 26, 52, 52);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
    }
    if (e.type === 'teleporter' && e.state === 'blinkOut') {
      alpha = Math.max(0.05, e.st / 0.6);
      const k = 1 - e.st / 0.6;
      ctx.strokeStyle = d.color;
      ctx.globalAlpha = 0.5 + 0.4 * Math.sin(t * 30);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(e.tx, e.ty, e.r * (2.4 - k * 1.4), 0, TAU);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(e.tx - 10, e.ty); ctx.lineTo(e.tx + 10, e.ty);
      ctx.moveTo(e.tx, e.ty - 10); ctx.lineTo(e.tx, e.ty + 10);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    if (e.type === 'pylon' && e.owner && !e.owner.dead) {
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = '#7dff5a';
      ctx.globalAlpha = 0.35 + 0.2 * Math.sin(t * 15 + e.id);
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(e.x, e.y);
      ctx.lineTo(e.owner.x, e.owner.y);
      ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
    }

    if (e.spawnT > 0) {
      const k = 1 - e.spawnT / 0.45;
      alpha = k;
      scale *= 0.4 + 0.6 * k;
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = d.color;
      ctx.globalAlpha = (1 - k) * 0.6;
      ctx.fillRect(e.x - e.r * 0.4, e.y - 220 * (1 - k), e.r * 0.8, 220 * (1 - k));
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
    }
    if (e.type === 'wraith' && e.phased) alpha = 0.3 + 0.12 * Math.sin(t * 30);

    if (e.r >= 14) {
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.beginPath();
      ctx.ellipse(e.x + 3, e.y + e.r * 0.85, e.r * 1.05, e.r * 0.4, 0, 0, TAU);
      ctx.fill();
    }

    if (e.elite || e.revived) {
      const col = e.elite ? '#ffc83d' : '#5dff9a';
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = e.elite ? 0.45 + 0.15 * Math.sin(t * 5) : 0.3;
      ctx.drawImage(Glow.soft(col), e.x - e.r * 3, e.y - e.r * 3, e.r * 6, e.r * 6);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
      if (e.elite) {
        ctx.strokeStyle = col;
        ctx.lineWidth = 2;
        ctx.setLineDash([10, 8]);
        ctx.lineDashOffset = -t * 40;
        ctx.beginPath();
        ctx.arc(e.x, e.y, e.r + 10, 0, TAU);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.lineDashOffset = 0;
      }
    }

    const size = spr.size * scale;
    ctx.globalAlpha = alpha;
    const img = e.flash > 0 ? spr.flash : spr.img;
    const glitchX = e.type === 'wraith' && Math.random() < 0.15 ? U.rand(-6, 6) : 0;
    ctx.save();
    ctx.translate(e.x + glitchX, e.y);
    ctx.rotate(e.angle);
    ctx.drawImage(img, -size / 2, -size / 2, size, size);
    ctx.restore();
    ctx.globalAlpha = 1;

    if (e.type === 'shield') {
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = '#7ad7ff';
      ctx.globalAlpha = 0.3;
      ctx.lineWidth = 12;
      ctx.beginPath();
      ctx.arc(e.x, e.y, e.r + 10, e.angle - 1, e.angle + 1);
      ctx.stroke();
      ctx.globalAlpha = 0.95;
      ctx.lineWidth = 3.5;
      ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
    } else if (e.type === 'drone' && e.cd < 0.3) {
      ctx.globalCompositeOperation = 'lighter';
      ctx.drawImage(Glow.get('#ff2a55'), e.x + Math.cos(e.angle) * e.r - 9, e.y + Math.sin(e.angle) * e.r - 9, 18, 18);
      ctx.globalCompositeOperation = 'source-over';
    } else if (e.type === 'bomber' && e.state !== 'move') {
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = Math.sin(t * 40) > 0 ? 0.9 : 0.3;
      ctx.drawImage(Glow.get('#ff2a2a'), e.x - e.r * 2.2, e.y - e.r * 2.2, e.r * 4.4, e.r * 4.4);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
    } else if (e.type === 'hunter' && e.state === 'windup') {
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.8;
      ctx.drawImage(Glow.get('#ffe23d'), e.x - e.r * 2.5, e.y - e.r * 2.5, e.r * 5, e.r * 5);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
    }

    if (e.freeze > 0 || e.burn > 0 || e.shock > 0) {
      ctx.globalCompositeOperation = 'lighter';
      if (e.freeze > 0) {
        ctx.globalAlpha = 0.7;
        ctx.drawImage(Glow.get('#9fe8ff'), e.x - e.r * 1.6, e.y - e.r * 1.6, e.r * 3.2, e.r * 3.2);
      }
      if (e.burn > 0) {
        ctx.globalAlpha = 0.35 + 0.2 * Math.sin(t * 20 + e.id);
        ctx.drawImage(Glow.get('#ff7a1a'), e.x - e.r * 1.3, e.y - e.r * 1.5, e.r * 2.6, e.r * 2.6);
      }
      if (e.shock > 0 && Math.random() < 0.25) Particles.sparks(e.x, e.y, 1, '#b9a2ff', null, TAU, 200, 0.12, 1.5);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
    }

    if ((e.elite || e.maxHp >= 120 || e.type === 'pylon' || e.type === 'clone') && e.hp < e.maxHp) {
      const w = Math.max(30, e.r * 2.4), h = 4;
      const bx = e.x - w / 2, by = e.y - e.r - 16;
      ctx.fillStyle = 'rgba(0,0,0,0.7)';
      ctx.fillRect(bx - 1, by - 1, w + 2, h + 2);
      ctx.fillStyle = e.elite ? '#ffc83d' : d.color;
      ctx.fillRect(bx, by, w * U.clamp(e.hp / e.maxHp, 0, 1), h);
    }
    if (e.elite) {
      ctx.font = '700 11px ' + FONT_MONO;
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffc83d';
      ctx.fillText(Lang.t('msg.elitePrefix', { name: d.name.replace(/^Elite[- ]/i, '').toUpperCase() }), e.x, e.y - e.r - 24);
    }
  },

  buildSprites() {
    const SS = 2;
    const make = (shape, r, color, flash) => {
      const pad = 16;
      const size = Math.ceil(r * 2.8 + pad * 2);
      const c = document.createElement('canvas');
      c.width = c.height = size * SS;
      const g = c.getContext('2d');
      g.scale(SS, SS);
      g.translate(size / 2, size / 2);
      g.lineJoin = 'round';
      g.lineCap = 'round';
      SHAPES[shape](g, r, color, flash);
      return { c, size };
    };
    for (const key in ENEMY_DEFS) {
      const d = ENEMY_DEFS[key];
      const a = make(d.shape, d.r, d.color, false);
      const b = make(d.shape, d.r, d.color, true);
      this.sprites[d.shape] = { img: a.c, flash: b.c, size: a.size };
    }
  },
};

function shapeStyle(g, color, flash) {
  g.fillStyle = flash ? '#ffffff' : U.mix(color, '#000000', 0.82);
  g.strokeStyle = flash ? '#ffffff' : color;
  g.lineWidth = 2.2;
  g.shadowColor = color;
  g.shadowBlur = flash ? 12 : 9;
}

function polyPath(g, pts) {
  g.beginPath();
  g.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
  g.closePath();
}

function coreDot(g, x, y, r, color, flash) {
  g.shadowBlur = 12;
  g.fillStyle = flash ? '#ffffff' : color;
  g.beginPath();
  g.arc(x, y, r, 0, TAU);
  g.fill();
}

const SHAPES = {
  crawler(g, r, color, flash) {
    shapeStyle(g, color, flash);
    g.beginPath();
    for (const side of [-1, 1]) {
      for (const k of [-1, 0, 1]) {
        g.moveTo(k * r * 0.45, side * r * 0.3);
        g.lineTo(k * r * 0.65 - r * 0.25, side * r * 1.08);
      }
    }
    g.stroke();
    g.beginPath();
    g.ellipse(0, 0, r * 0.95, r * 0.68, 0, 0, TAU);
    g.fill();
    g.stroke();
    g.beginPath();
    g.moveTo(r * 0.7, -r * 0.3); g.lineTo(r * 1.3, -r * 0.08);
    g.moveTo(r * 0.7, r * 0.3); g.lineTo(r * 1.3, r * 0.08);
    g.stroke();
    coreDot(g, r * 0.42, 0, r * 0.2, color, flash);
  },
  swarm(g, r, color, flash) {
    shapeStyle(g, color, flash);
    polyPath(g, [[r * 1.25, 0], [-r * 0.8, r * 0.85], [-r * 0.35, 0], [-r * 0.8, -r * 0.85]]);
    g.fill();
    g.stroke();
    coreDot(g, 0, 0, r * 0.22, color, flash);
  },
  drone(g, r, color, flash) {
    shapeStyle(g, color, flash);
    g.beginPath();
    g.arc(0, 0, r * 0.75, 0, TAU);
    g.fill();
    g.stroke();
    for (const s of [-1, 1]) {
      g.beginPath();
      g.arc(0, s * r * 0.98, r * 0.36, 0, TAU);
      g.stroke();
    }
    coreDot(g, r * 0.4, 0, r * 0.22, color, flash);
  },
  tank(g, r, color, flash) {
    shapeStyle(g, color, flash);
    g.fillRect(-r, -r, r * 2, r * 0.45);
    g.strokeRect(-r, -r, r * 2, r * 0.45);
    g.fillRect(-r, r * 0.55, r * 2, r * 0.45);
    g.strokeRect(-r, r * 0.55, r * 2, r * 0.45);
    g.fillRect(-r * 0.78, -r * 0.62, r * 1.56, r * 1.24);
    g.strokeRect(-r * 0.78, -r * 0.62, r * 1.56, r * 1.24);
    g.beginPath();
    g.arc(0, 0, r * 0.45, 0, TAU);
    g.fill();
    g.stroke();
    g.fillRect(r * 0.2, -r * 0.13, r * 0.95, r * 0.26);
    g.strokeRect(r * 0.2, -r * 0.13, r * 0.95, r * 0.26);
    coreDot(g, 0, 0, r * 0.16, color, flash);
  },
  bomber(g, r, color, flash) {
    shapeStyle(g, color, flash);
    g.beginPath();
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * TAU;
      g.moveTo(Math.cos(a) * r * 0.8, Math.sin(a) * r * 0.8);
      g.lineTo(Math.cos(a) * r * 1.2, Math.sin(a) * r * 1.2);
    }
    g.stroke();
    g.beginPath();
    g.arc(0, 0, r * 0.85, 0, TAU);
    g.fill();
    g.stroke();
    coreDot(g, 0, 0, r * 0.42, color, flash);
  },
  sniper(g, r, color, flash) {
    shapeStyle(g, color, flash);
    g.beginPath();
    g.moveTo(r * 0.5, 0);
    g.lineTo(r * 1.9, 0);
    g.stroke();
    polyPath(g, [[r * 1.0, 0], [0, r * 0.62], [-r * 0.95, 0], [0, -r * 0.62]]);
    g.fill();
    g.stroke();
    coreDot(g, r * 0.2, 0, r * 0.18, color, flash);
  },
  shield(g, r, color, flash) {
    shapeStyle(g, color, flash);
    const pts = [];
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * TAU;
      pts.push([Math.cos(a) * r * 0.92, Math.sin(a) * r * 0.92]);
    }
    polyPath(g, pts);
    g.fill();
    g.stroke();
    g.beginPath();
    g.arc(0, 0, r * 0.45, 0, TAU);
    g.stroke();
    coreDot(g, r * 0.1, 0, r * 0.18, color, flash);
  },
  teleporter(g, r, color, flash) {
    shapeStyle(g, color, flash);
    polyPath(g, [[r * 1.05, 0], [0, r * 1.05], [-r * 1.05, 0], [0, -r * 1.05]]);
    g.fill();
    g.stroke();
    g.strokeRect(-r * 0.42, -r * 0.42, r * 0.84, r * 0.84);
    coreDot(g, 0, 0, r * 0.2, color, flash);
  },
  necro(g, r, color, flash) {
    shapeStyle(g, color, flash);
    g.beginPath();
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * TAU;
      g.moveTo(Math.cos(a - 0.2) * r * 0.85, Math.sin(a - 0.2) * r * 0.85);
      g.lineTo(Math.cos(a) * r * 1.3, Math.sin(a) * r * 1.3);
      g.lineTo(Math.cos(a + 0.2) * r * 0.85, Math.sin(a + 0.2) * r * 0.85);
    }
    g.stroke();
    g.beginPath();
    g.arc(0, 0, r * 0.82, 0, TAU);
    g.fill();
    g.stroke();
    g.fillStyle = flash ? '#ffffff' : color;
    g.fillRect(r * 0.15, -r * 0.4, r * 0.35, r * 0.18);
    g.fillRect(r * 0.15, r * 0.22, r * 0.35, r * 0.18);
  },
  hunter(g, r, color, flash) {
    shapeStyle(g, color, flash);
    polyPath(g, [[r * 1.35, 0], [-r * 0.6, r * 1.0], [-r * 0.15, 0], [-r * 0.6, -r * 1.0]]);
    g.fill();
    g.stroke();
    g.beginPath();
    g.moveTo(-r * 0.2, r * 0.7); g.lineTo(r * 1.1, r * 0.95);
    g.moveTo(-r * 0.2, -r * 0.7); g.lineTo(r * 1.1, -r * 0.95);
    g.stroke();
    coreDot(g, r * 0.3, 0, r * 0.22, color, flash);
  },
  mortar(g, r, color, flash) {
    shapeStyle(g, color, flash);
    g.fillRect(-r * 0.85, -r * 0.85, r * 1.7, r * 1.7);
    g.strokeRect(-r * 0.85, -r * 0.85, r * 1.7, r * 1.7);
    g.beginPath();
    g.arc(r * 0.1, 0, r * 0.55, 0, TAU);
    g.fill();
    g.stroke();
    g.beginPath();
    g.arc(r * 0.1, 0, r * 0.3, 0, TAU);
    g.stroke();
    coreDot(g, -r * 0.55, -r * 0.55, r * 0.12, color, flash);
  },
  splitter(g, r, color, flash) {
    shapeStyle(g, color, flash);
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * TAU;
      g.beginPath();
      g.arc(Math.cos(a) * r * 0.42, Math.sin(a) * r * 0.42, r * 0.56, 0, TAU);
      g.fill();
      g.stroke();
    }
    coreDot(g, 0, 0, r * 0.22, color, flash);
  },
  wraith(g, r, color, flash) {
    shapeStyle(g, color, flash);
    polyPath(g, [
      [r * 1.15, 0], [r * 0.5, r * 0.7], [-r * 0.2, r * 0.55], [-r * 0.6, r * 0.9], [-r * 0.8, r * 0.3],
      [-r * 1.35, r * 0.1], [-r * 0.85, -r * 0.2], [-r * 1.2, -r * 0.75], [-r * 0.3, -r * 0.55], [r * 0.5, -r * 0.7],
    ]);
    g.fill();
    g.stroke();
    coreDot(g, r * 0.45, 0, r * 0.2, color, flash);
  },
  pylon(g, r, color, flash) {
    shapeStyle(g, color, flash);
    g.beginPath();
    g.arc(0, 0, r * 0.95, 0, TAU);
    g.stroke();
    polyPath(g, [[0, -r * 1.3], [r * 0.6, 0], [0, r * 1.3], [-r * 0.6, 0]]);
    g.fill();
    g.stroke();
    coreDot(g, 0, 0, r * 0.25, color, flash);
  },
  leech(g, r, color, flash) {
    shapeStyle(g, color, flash);
    g.beginPath();
    g.moveTo(r * 1.15, 0);
    g.lineTo(0, -r * 0.8);
    g.lineTo(-r * 0.9, 0);
    g.lineTo(0, r * 0.8);
    g.closePath();
    g.fill();
    g.stroke();
    g.beginPath();
    for (const side of [-1, 1]) {
      g.moveTo(r * 0.9, side * r * 0.25);
      g.lineTo(r * 1.5, side * r * 0.55);
    }
    g.stroke();
    coreDot(g, 0, 0, r * 0.28, color, flash);
  },
  turret(g, r, color, flash) {
    shapeStyle(g, color, flash);
    g.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU;
      if (i === 0) g.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else g.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    g.closePath();
    g.fill();
    g.stroke();
    g.fillRect(r * 0.2, -r * 0.26, r * 1.25, r * 0.52);
    g.strokeRect(r * 0.2, -r * 0.26, r * 1.25, r * 0.52);
    g.beginPath();
    g.arc(0, 0, r * 0.55, 0, TAU);
    g.stroke();
    coreDot(g, 0, 0, r * 0.3, color, flash);
  },
  howler(g, r, color, flash) {
    shapeStyle(g, color, flash);
    g.beginPath();
    g.arc(0, 0, r * 0.8, 0, TAU);
    g.fill();
    g.stroke();
    for (let k = 1; k <= 3; k++) {
      g.globalAlpha = 0.9 - k * 0.22;
      g.beginPath();
      g.arc(-r * 0.2, 0, r * (0.5 + k * 0.42), -0.9, 0.9);
      g.stroke();
    }
    g.globalAlpha = 1;
    g.beginPath();
    g.moveTo(-r * 1.2, -r * 0.5);
    g.lineTo(-r * 0.5, 0);
    g.lineTo(-r * 1.2, r * 0.5);
    g.stroke();
    coreDot(g, 0, 0, r * 0.3, color, flash);
  },
  clone(g, r, color, flash) {
    shapeStyle(g, color, flash);
    g.beginPath();
    g.ellipse(-r * 0.1, 0, r * 0.5, r * 0.95, 0, 0, TAU);
    g.fill();
    g.stroke();
    g.beginPath();
    g.arc(r * 0.3, 0, r * 0.38, 0, TAU);
    g.fill();
    g.stroke();
    g.beginPath();
    g.moveTo(0, r * 0.8); g.lineTo(r * 1.1, r * 0.65);
    g.moveTo(0, -r * 0.8); g.lineTo(r * 1.1, -r * 0.65);
    g.stroke();
    coreDot(g, r * 0.4, 0, r * 0.14, color, flash);
  },
};
