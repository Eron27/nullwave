'use strict';
// the bosses: warden, swarm mind, conductor, halo and null

// cosmetic emitters are tuned per 60 fps frame; rates scale with dt so every refresh rate looks the same
const BOSS_FX_FPS = 60;

const BOSS_DEFS = {
  warden: { id: 'warden', name: 'THE WARDEN', title: 'Security Protocol Omega', hp: 20000, fightTime: 20, r: 64, color: '#ff5a36', contact: 20, music: 'boss' },
  swarmmind: { id: 'swarmmind', name: 'THE SWARM MIND', title: 'Corrupted Hive Intelligence', hp: 50000, fightTime: 16, r: 56, color: '#7dff5a', contact: 20, music: 'boss' },
  conductor: { id: 'conductor', name: 'THE CONDUCTOR', title: 'Transit Authority Ghost', hp: 90000, fightTime: 22, r: 58, color: '#3dd6ff', contact: 22, music: 'boss' },
  halo: { id: 'halo', name: 'HALO', title: 'Orbital Relay, Still Listening', hp: 115000, fightTime: 30, r: 52, color: '#ff5ad8', contact: 24, music: 'boss' },
  null: { id: 'null', name: 'NULL', title: 'The Voice of the Abyss', hp: 250000, fightTime: 34, r: 30, color: '#ff0044', contact: 26, music: 'final' },
};

class BossBase {
  constructor(e, def) {
    this.e = e;
    this.def = def;
    this.phase = 1;
    this.co = null;
    this.rest = 0.8;
    this.intro = 2.8;
    this.last = '';
    this.count = 0;
    this.hidden = 0;
    this.marker = null;
  }

  hpFrac() { return this.e.hp / this.e.maxHp; }

  introAlpha() { return this.intro > 0 ? U.clamp(1 - this.intro / 2.8, 0, 1) : 1; }

  pick(opts) {
    let c = U.pick(opts), guard = 0;
    while (c === this.last && opts.length > 1 && guard++ < 10) c = U.pick(opts);
    this.last = c;
    return c;
  }

  update(dt, g) {
    const e = this.e;
    if (this.intro > 0) {
      this.intro -= dt;
      e.vx = 0;
      e.vy = 0;
      return;
    }
    this.checkPhase(g);
    if (this.co) {
      const k = Math.exp(-6 * dt);
      e.vx *= k;
      e.vy *= k;
      if (this.co.step(dt)) {
        this.co = null;
        this.rest = this.restTime();
      }
    } else {
      this.idle(dt, g);
      this.rest -= dt;
      if (this.rest <= 0) {
        this.count++;
        this.co = new Coroutine(this.nextAttack(g));
      }
    }
    this.tick(dt, g);
  }

  checkPhase() {}
  tick() {}

  drawMarker(ctx, t, color) {
    if (!this.marker) return;
    const m = this.marker;
    ctx.strokeStyle = color;
    ctx.globalAlpha = 0.55 + 0.4 * Math.sin(t * 30);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(m.x, m.y, this.e.r * 1.2, 0, TAU);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(m.x - 18, m.y); ctx.lineTo(m.x + 18, m.y);
    ctx.moveTo(m.x, m.y - 18); ctx.lineTo(m.x, m.y + 18);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  drawFlash(ctx) {
    const e = this.e;
    if (e.flash <= 0) return;
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = Math.min(0.6, e.flash * 6);
    ctx.drawImage(Glow.get('#ffffff'), e.x - e.r * 1.2, e.y - e.r * 1.2, e.r * 2.4, e.r * 2.4);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }
}

// ---------------------------------------------------------------- the warden

class Warden extends BossBase {
  constructor(e, def) {
    super(e, def);
    e.turret = Math.PI / 2;
    this.lift = 0;
  }

  restTime() { return this.phase === 1 ? U.rand(0.9, 1.4) : U.rand(0.5, 0.85); }

  checkPhase(g) {
    if (this.phase === 1 && this.hpFrac() < 0.5) {
      this.phase = 2;
      g.bossPhase(this.e, Lang.t('boss.phase2'), Lang.t('boss.lockdown'));
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * TAU;
        const [x, y] = g.clampPointToArena(this.e.x + Math.cos(a) * 240, this.e.y + Math.sin(a) * 240, 40);
        Enemies.spawn('crawler', x, y, {});
      }
    }
  }

  idle(dt, g) {
    const e = this.e, p = g.player;
    const dx = p.x - e.x, dy = p.y - e.y, d = Math.hypot(dx, dy) || 1;
    const want = d > 330 ? 1 : d < 200 ? -0.6 : 0;
    const sp = this.phase === 1 ? 75 : 105;
    e.vx = U.damp(e.vx, (dx / d) * sp * want, 3, dt);
    e.vy = U.damp(e.vy, (dy / d) * sp * want, 3, dt);
  }

  tick(dt, g) {
    const p = g.player;
    this.e.turret = U.rotateTowards(this.e.turret, Math.atan2(p.y - this.e.y, p.x - this.e.x), 2.2 * dt);
  }

  nextAttack(g) {
    return this[this.pick(['slam', 'laser', 'missiles', 'charge'])](g);
  }

  *slam(g) {
    const e = this.e, bd = g.bossDmg();
    Hazards.circle(e.x, e.y, 250, 0.8, 24 * bd, { color: '#ff5a36', sound: null, shake: 0 });
    AudioSys.play('charge');
    let t = 0;
    while (t < 0.8) {
      const dt = yield;
      t += dt;
      this.lift = t / 0.8;
      e.vx = 0;
      e.vy = 0;
    }
    this.lift = 0;
    AudioSys.play('slam');
    g.shake(0.6);
    Hazards.wave(e.x, e.y, 520, 850, 28, 17 * bd, { color: '#ff5a36' });
    Particles.ring(e.x, e.y, 30, 280, '#ffb627', 0.5, 10);
    Particles.shards(e.x, e.y, 24, '#ff8a3d', 500, 0.8, 8);
    if (this.phase === 2) {
      yield 0.4;
      Hazards.wave(e.x, e.y, 620, 850, 28, 17 * bd, { color: '#ffb627' });
      AudioSys.play('slam');
      g.shake(0.4);
    }
    yield 0.4;
  }

  *laser(g) {
    const e = this.e, p = g.player, bd = g.bossDmg();
    const n = this.phase === 1 ? 2 : 4;
    const base = Math.atan2(p.y - e.y, p.x - e.x) + Math.PI / n;
    const rot = (Math.random() < 0.5 ? -1 : 1) * (this.phase === 1 ? 0.75 : 0.95);
    const dur = this.phase === 1 ? 3.4 : 4.2;
    AudioSys.play('laserWarn');
    for (let k = 0; k < n; k++) {
      Hazards.beam({ owner: e, angle: base + (k / n) * TAU, len: 1100, width: 30, warm: 1.0, dur, dmg: 18 * bd, rot, color: '#ff2a55', offset: e.r * 0.5 });
    }
    let t = 0;
    let played = false;
    while (t < dur + 1.0) {
      const dt = yield;
      t += dt;
      e.vx = 0;
      e.vy = 0;
      if (!played && t > 1.0) { played = true; AudioSys.play('laser', { dur }); }
    }
    yield 0.3;
  }

  *missiles(g) {
    const e = this.e, p = g.player, bd = g.bossDmg();
    const n = this.phase === 1 ? 9 : 14;
    for (let i = 0; i < n; i++) {
      const lead = i % 3 === 0 ? 0.8 : 0;
      const [tx, ty] = g.clampPointToArena(p.x + p.vx * lead + U.rand(-210, 210), p.y + p.vy * lead + U.rand(-210, 210), 50);
      const delay = 1.1 + i * 0.05;
      Hazards.circle(tx, ty, 74, delay, 14 * bd, { color: '#ff8a3d', shake: 0.06 });
      const side = i % 2 ? 1 : -1;
      g.addShell(e.x + side * e.r * 0.62, e.y - e.r * 0.3, tx, ty, delay, '#ff8a3d');
      AudioSys.play('missile');
      Particles.sparks(e.x + side * e.r * 0.62, e.y - e.r * 0.3, 4, '#ffb627', -Math.PI / 2, 0.8, 400, 0.3, 2);
      yield 0.08;
    }
    yield 0.8;
  }

  *charge(g) {
    const e = this.e, p = g.player, bd = g.bossDmg();
    const reps = this.phase === 1 ? 1 : 2;
    for (let r = 0; r < reps; r++) {
      let a = Math.atan2(p.y - e.y, p.x - e.x);
      AudioSys.play('charge');
      const line = Hazards.line(e.x, e.y, e.x, e.y, e.r * 1.8, 0.75, '#ff5a36');
      let t = 0;
      while (t < 0.75) {
        const dt = yield;
        t += dt;
        e.vx = 0;
        e.vy = 0;
        if (t < 0.45) a = Math.atan2(p.y - e.y, p.x - e.x);
        line.x1 = e.x;
        line.y1 = e.y;
        line.x2 = e.x + Math.cos(a) * 1500;
        line.y2 = e.y + Math.sin(a) * 1500;
      }
      t = 0;
      let wall = false, fx = 0.5;
      while (t < 1.5) {
        const dt = yield;
        t += dt;
        e.vx = Math.cos(a) * 960;
        e.vy = Math.sin(a) * 960;
        // one spark pair per 60 fps frame, carried as a rate
        fx += BOSS_FX_FPS * dt;
        while (fx >= 1) {
          fx -= 1;
          Particles.sparks(e.x - Math.cos(a) * e.r, e.y - Math.sin(a) * e.r, 2, '#ffb627', a + Math.PI, 0.6, 300, 0.3, 3);
        }
        if (g.arena && U.dist(e.x, e.y, g.arena.x, g.arena.y) > g.arena.r - e.r - 6) { wall = true; break; }
      }
      e.vx = 0;
      e.vy = 0;
      g.shake(0.55);
      AudioSys.play('slam');
      Hazards.wave(e.x, e.y, 480, 400, 24, 14 * bd, { color: '#ffb627' });
      Particles.shards(e.x, e.y, 20, '#ffb627', 400, 0.7, 7);
      const stun = wall ? 1.4 : 0.35;
      if (wall) {
        e.vulnerable = stun;
        g.callout(Lang.t('boss.stunned'), '#ffe23d');
      }
      let s = 0;
      while (s < stun) {
        const dt = yield;
        s += dt;
        e.vx = 0;
        e.vy = 0;
        if (wall && Math.random() < 0.4 * BOSS_FX_FPS * dt) Particles.sparks(e.x + U.rand(-e.r, e.r), e.y + U.rand(-e.r, e.r), 2, '#ffe23d', null, TAU, 220, 0.3, 2);
      }
    }
    yield 0.2;
  }

  octPath(ctx, rad) {
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU + Math.PI / 8;
      if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
      else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
    }
    ctx.closePath();
  }

  draw(ctx, g) {
    const e = this.e, t = g.time, r = e.r;
    const k = this.introAlpha();
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.beginPath();
    ctx.ellipse(e.x + 10, e.y + r * 0.85, r * 1.25, r * 0.5, 0, 0, TAU);
    ctx.fill();

    ctx.save();
    ctx.translate(e.x, e.y);
    const s = (1 + this.lift * 0.18) * (0.55 + 0.45 * k);
    ctx.scale(s, s);
    ctx.globalAlpha = k;
    const moving = Math.abs(e.vx) + Math.abs(e.vy) > 10;
    ctx.lineWidth = 3;
    // counted loops and a path method instead of literal arrays and a closure, so drawing allocates nothing
    for (let ly = -1; ly <= 1; ly += 2) {
      for (let lx = -1; lx <= 1; lx += 2) {
        const step = moving ? Math.sin(t * 7 + lx * 2 + ly) * 5 : 0;
        ctx.fillStyle = '#140a08';
        ctx.strokeStyle = '#8a2e1a';
        ctx.fillRect(lx * r * 0.88 - 15, ly * r * 0.88 - 15 + step, 30, 30);
        ctx.strokeRect(lx * r * 0.88 - 15, ly * r * 0.88 - 15 + step, 30, 30);
      }
    }
    this.octPath(ctx, r);
    ctx.fillStyle = '#1d100c';
    ctx.fill();
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = '#ff5a36';
    ctx.globalAlpha = 0.25 * k;
    ctx.lineWidth = 14;
    ctx.stroke();
    ctx.globalAlpha = k;
    ctx.lineWidth = 3.5;
    ctx.stroke();
    ctx.globalCompositeOperation = 'source-over';
    this.octPath(ctx, r * 0.7);
    ctx.strokeStyle = 'rgba(255,140,80,0.3)';
    ctx.lineWidth = 2;
    ctx.stroke();
    for (let side = -1; side <= 1; side += 2) {
      const px = side * r * 0.62 - r * 0.18, py = -r * 0.6;
      ctx.fillStyle = '#2a1510';
      ctx.fillRect(px, py, r * 0.36, r * 0.72);
      ctx.strokeStyle = '#ff8a3d';
      ctx.lineWidth = 2;
      ctx.strokeRect(px, py, r * 0.36, r * 0.72);
      ctx.globalCompositeOperation = 'lighter';
      for (let m = 0; m < 3; m++) ctx.drawImage(Glow.get('#ff8a3d'), px + r * 0.18 - 6, py + 8 + m * r * 0.2 - 6, 12, 12);
      ctx.globalCompositeOperation = 'source-over';
    }
    ctx.rotate(e.turret);
    ctx.fillStyle = '#2b140d';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.42, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = '#ff5a36';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = '#3a1c12';
    ctx.fillRect(r * 0.2, -10, r * 0.95, 20);
    ctx.strokeRect(r * 0.2, -10, r * 0.95, 20);
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = k * (0.7 + 0.3 * Math.sin(t * 8));
    ctx.drawImage(Glow.get('#ff2a2a'), r * 0.1 - r * 0.45, -r * 0.45, r * 0.9, r * 0.9);
    ctx.globalCompositeOperation = 'source-over';
    ctx.restore();
    ctx.globalAlpha = 1;

    if (e.vulnerable > 0) {
      ctx.font = '800 16px ' + FONT_MONO;
      ctx.textAlign = 'center';
      ctx.fillStyle = Math.sin(t * 20) > 0 ? '#ffe23d' : '#ffffff';
      ctx.fillText(Lang.t('boss.vulnerable'), e.x, e.y - r - 30);
    }
    this.drawFlash(ctx);
  }
}

// ---------------------------------------------------------------- the swarm mind

class SwarmMind extends BossBase {
  constructor(e, def) {
    super(e, def);
    this.orbitA = Math.random() * TAU;
    this.shielded = false;
    this.pylons = [];
    this.trickle = 3;
  }

  restTime() { return this.phase === 1 ? U.rand(0.8, 1.3) : U.rand(0.45, 0.8); }

  checkPhase(g) {
    if (this.phase === 1 && this.hpFrac() < 0.5) {
      this.phase = 2;
      g.bossPhase(this.e, Lang.t('boss.phase2'), Lang.t('boss.overload'));
    }
  }

  idle(dt, g) {
    const e = this.e, a = g.arena;
    this.orbitA += dt * 0.35;
    const tx = a.x + Math.cos(this.orbitA) * a.r * 0.36, ty = a.y + Math.sin(this.orbitA * 1.3) * a.r * 0.28;
    e.vx = U.damp(e.vx, (tx - e.x) * 1.2, 2, dt);
    e.vy = U.damp(e.vy, (ty - e.y) * 1.2, 2, dt);
  }

  tick(dt, g) {
    if (this.hidden > 0 || this.intro > 0) return;
    this.trickle -= dt;
    if (this.trickle <= 0) {
      this.trickle = this.phase === 1 ? 3.5 : 2.2;
      const e = this.e;
      for (let k = 0; k < 3; k++) {
        const a = Math.random() * TAU;
        const s = Enemies.spawn('swarm', e.x + Math.cos(a) * (e.r + 20), e.y + Math.sin(a) * (e.r + 20), { noSpawnAnim: true });
        s.kx = Math.cos(a) * 240;
        s.ky = Math.sin(a) * 240;
      }
    }
  }

  nextAttack(g) {
    if (this.count % (this.phase === 1 ? 4 : 3) === 0) return this.shield(g);
    return this[this.pick(['droneWave', 'spiral', 'teleport', 'reinforce', 'spiral'])](g);
  }

  *droneWave(g) {
    const e = this.e;
    const n = this.phase === 1 ? 12 : 18;
    AudioSys.play('charge');
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU;
      const s = Enemies.spawn('swarm', e.x + Math.cos(a) * (e.r + 24), e.y + Math.sin(a) * (e.r + 24), { noSpawnAnim: true });
      s.kx = Math.cos(a) * 340;
      s.ky = Math.sin(a) * 340;
    }
    if (this.phase === 2) {
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * TAU + 0.4;
        Enemies.spawn('drone', e.x + Math.cos(a) * (e.r + 40), e.y + Math.sin(a) * (e.r + 40), {});
      }
    }
    Particles.ring(e.x, e.y, e.r, e.r + 140, '#7dff5a', 0.4, 6);
    yield 0.9;
  }

  *spiral(g) {
    const e = this.e, bd = g.bossDmg();
    const arms = this.phase === 1 ? 4 : 6;
    const dur = this.phase === 1 ? 3 : 3.6;
    const dir = Math.random() < 0.5 ? 1 : -1;
    let a0 = Math.random() * TAU, t = 0, emit = 0;
    while (t < dur) {
      const dt = yield;
      t += dt;
      emit -= dt;
      a0 += dt * 1.9 * dir;
      if (emit <= 0) {
        emit = this.phase === 1 ? 0.09 : 0.075;
        for (let k = 0; k < arms; k++) {
          const a = (k % 2 === 0 || this.phase === 1 ? a0 : -a0) + (k / arms) * TAU;
          Projectiles.fireEnemy({ x: e.x + Math.cos(a) * e.r, y: e.y + Math.sin(a) * e.r, vx: Math.cos(a) * 230, vy: Math.sin(a) * 230, r: 7, dmg: 12 * bd, color: '#9dff3d', life: 4.5 });
        }
        AudioSys.play('enemyShoot');
      }
    }
    yield 0.4;
  }

  // polled every step of the shield attack, so a loop instead of every() with a fresh closure
  pylonsDown() {
    for (let i = 0; i < this.pylons.length; i++) if (!this.pylons[i].dead) return false;
    return true;
  }

  *shield(g) {
    const e = this.e, p = g.player, bd = g.bossDmg();
    this.shielded = true;
    e.invuln = 99;
    this.pylons = [];
    const n = 3;
    for (let k = 0; k < n; k++) {
      const py = Enemies.spawn('pylon', e.x, e.y, { hpScale: g.enemyHpScale() * (this.phase === 1 ? 1 : 1.3) });
      py.owner = e;
      py.orbitA = (k / n) * TAU;
      this.pylons.push(py);
    }
    AudioSys.play('block');
    g.callout(Lang.t('boss.pylons'), '#7dff5a');
    let t = 0, shot = 0.6;
    while (t < 12) {
      const dt = yield;
      t += dt;
      shot -= dt;
      if (this.pylonsDown()) break;
      if (shot <= 0) {
        shot = this.phase === 1 ? 1.2 : 0.8;
        const base = Math.atan2(p.y - e.y, p.x - e.x);
        for (let k = 0; k < 5; k++) {
          const a = base + (k - 2) * 0.16;
          Projectiles.fireEnemy({ x: e.x, y: e.y, vx: Math.cos(a) * 300, vy: Math.sin(a) * 300, r: 7, dmg: 12 * bd, color: '#9dff3d' });
        }
        AudioSys.play('enemyShoot');
      }
    }
    const broken = this.pylonsDown();
    for (const q of this.pylons) {
      if (!q.dead) {
        q.dead = true;
        Particles.explosion(q.x, q.y, 50, '#7dff5a');
      }
    }
    this.shielded = false;
    e.invuln = 0;
    if (broken) {
      e.vulnerable = 3;
      g.callout(Lang.t('boss.shieldBroken'), '#7dff5a');
      Particles.ring(e.x, e.y, e.r * 1.4, e.r * 3, '#7dff5a', 0.5, 8);
      AudioSys.play('shieldBreak');
      yield 2.4;
    } else {
      for (let k = 0; k < 40; k++) {
        const a = (k / 40) * TAU;
        Projectiles.fireEnemy({ x: e.x, y: e.y, vx: Math.cos(a) * 270, vy: Math.sin(a) * 270, r: 8, dmg: 15 * bd, color: '#9dff3d' });
      }
      AudioSys.play('explosion', { big: true });
      g.shake(0.3);
      yield 0.6;
    }
  }

  *teleport(g) {
    const e = this.e, p = g.player, a = g.arena, bd = g.bossDmg();
    e.untargetable = true;
    AudioSys.play('teleport');
    Particles.burst(e.x, e.y, 30, '#7dff5a', 400, 0.6, 8);
    let tx = a.x, ty = a.y;
    for (let i = 0; i < 14; i++) {
      const ang = Math.random() * TAU, d = Math.random() * (a.r - 160);
      tx = a.x + Math.cos(ang) * d;
      ty = a.y + Math.sin(ang) * d;
      if (U.dist(tx, ty, p.x, p.y) > 330) break;
    }
    this.marker = { x: tx, y: ty };
    let t = 0;
    while (t < 0.7) {
      const dt = yield;
      t += dt;
      this.hidden = Math.min(1, t / 0.2);
      e.vx = 0;
      e.vy = 0;
    }
    e.x = tx;
    e.y = ty;
    this.marker = null;
    t = 0;
    while (t < 0.25) {
      const dt = yield;
      t += dt;
      this.hidden = Math.max(0, 1 - t / 0.25);
      e.vx = 0;
      e.vy = 0;
    }
    this.hidden = 0;
    e.untargetable = false;
    const n = this.phase === 1 ? 20 : 30;
    for (let k = 0; k < n; k++) {
      const ang = (k / n) * TAU;
      Projectiles.fireEnemy({ x: e.x, y: e.y, vx: Math.cos(ang) * 240, vy: Math.sin(ang) * 240, r: 7, dmg: 12 * bd, color: '#9dff3d' });
    }
    AudioSys.play('explosion');
    g.shake(0.2);
    yield 0.6;
  }

  *reinforce(g) {
    const a = g.arena;
    const types = this.phase === 1 ? ['shield', 'shield', 'sniper'] : ['shield', 'sniper', 'drone', 'drone', 'necro'];
    for (const type of types) {
      const ang = Math.random() * TAU;
      Enemies.spawn(type, a.x + Math.cos(ang) * (a.r - 90), a.y + Math.sin(ang) * (a.r - 90), {});
    }
    AudioSys.play('alarm');
    g.callout(Lang.t('boss.reinforcements'), '#7dff5a');
    yield 1.0;
  }

  hexPath(ctx, cx, cy, rad) {
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU;
      if (i === 0) ctx.moveTo(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad);
      else ctx.lineTo(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad);
    }
    ctx.closePath();
  }

  draw(ctx, g) {
    const e = this.e, t = g.time, r = e.r, p = g.player;
    this.drawMarker(ctx, t, '#7dff5a');
    const alpha = this.introAlpha() * (1 - this.hidden);
    if (alpha <= 0.02) return;

    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = alpha * 0.5;
    ctx.drawImage(Glow.soft('#7dff5a'), e.x - r * 3, e.y - r * 3, r * 6, r * 6);
    ctx.globalAlpha = alpha;
    const sat = Glow.get('#7dff5a');
    for (let k = 0; k < 10; k++) {
      const a = t * 0.8 + (k / 10) * TAU;
      ctx.drawImage(sat, e.x + Math.cos(a) * r * 1.5 - 9, e.y + Math.sin(a) * r * 1.5 - 9, 18, 18);
    }
    ctx.globalCompositeOperation = 'source-over';

    ctx.fillStyle = '#0b1a08';
    ctx.strokeStyle = '#7dff5a';
    ctx.lineWidth = 2.5;
    for (let k = 0; k < 7; k++) {
      const a = (k / 6) * TAU + t * 0.2;
      const d = k === 6 ? 0 : r * 0.6;
      const pulse = 1 + 0.08 * Math.sin(t * 3 + k);
      this.hexPath(ctx, e.x + Math.cos(a) * d, e.y + Math.sin(a) * d, r * 0.38 * pulse);
      ctx.fill();
      ctx.stroke();
    }
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = alpha * (0.75 + 0.25 * Math.sin(t * 5));
    ctx.drawImage(Glow.get('#d4ff7a'), e.x - r * 0.6, e.y - r * 0.6, r * 1.2, r * 1.2);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = alpha;
    const la = Math.atan2(p.y - e.y, p.x - e.x);
    ctx.fillStyle = '#031000';
    ctx.beginPath();
    ctx.arc(e.x + Math.cos(la) * 7, e.y + Math.sin(la) * 7, r * 0.12, 0, TAU);
    ctx.fill();

    if (this.shielded) {
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.18 + 0.06 * Math.sin(t * 8);
      ctx.fillStyle = '#7dff5a';
      ctx.beginPath();
      ctx.arc(e.x, e.y, r * 1.35, 0, TAU);
      ctx.fill();
      ctx.globalAlpha = 0.9;
      ctx.strokeStyle = '#b8ff9a';
      ctx.lineWidth = 3;
      ctx.setLineDash([16, 10]);
      ctx.lineDashOffset = -t * 40;
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.lineDashOffset = 0;
      ctx.globalCompositeOperation = 'source-over';
    }
    ctx.globalAlpha = 1;
    this.drawFlash(ctx);
  }
}

// ---------------------------------------------------------------- null

class NullBoss extends BossBase {
  constructor(e, def) {
    super(e, def);
    this.corruptT = 2;
    this.transitioning = false;
    this.moteFx = 0;
  }

  restTime() { return this.phase === 1 ? U.rand(0.6, 1.0) : this.phase === 2 ? U.rand(0.45, 0.75) : U.rand(0.25, 0.5); }

  checkPhase(g) {
    const f = this.hpFrac();
    if (this.phase === 1 && f <= 0.66) this.startPhase(2, g);
    else if (this.phase === 2 && f <= 0.33) this.startPhase(3, g);
  }

  startPhase(n, g) {
    const e = this.e;
    this.phase = n;
    this.hidden = 0;
    this.marker = null;
    e.untargetable = false;
    e.invuln = 3;
    this.co = new Coroutine(this.phaseShift(g, n));
  }

  *phaseShift(g, n) {
    const e = this.e, a = g.arena;
    this.transitioning = true;
    g.bossPhase(e, Lang.t(n === 2 ? 'boss.phase2' : 'boss.phase3'), Lang.t(n === 2 ? 'boss.fragmentation' : 'boss.corruption'));
    g.glitch(1.4);
    Projectiles.eraseEnemy(e.x, e.y, 4000);
    for (const h of Hazards.list) if (h.kind === 'beam' || h.kind === 'sector') h.t = 999;
    let t = 0, fx = 0.5;
    while (t < 2.2) {
      const dt = yield;
      t += dt;
      e.vx = (a.x - e.x) * 3;
      e.vy = (a.y - e.y) * 3;
      // inward shards: 0.8 per 60 fps frame, carried as a rate since it can pass one per step at low fps
      fx += 0.8 * BOSS_FX_FPS * dt;
      while (fx >= 1) {
        fx -= 1;
        const ang = Math.random() * TAU;
        Particles.add(e.x + Math.cos(ang) * 260, e.y + Math.sin(ang) * 260, -Math.cos(ang) * 420, -Math.sin(ang) * 420, 0.6, 6, Math.random() < 0.5 ? '#ff0044' : '#00e5ff', 3, 0, 0);
      }
    }
    if (n === 3) {
      a.targetR = a.baseR * 0.84;
      g.callout(Lang.t('boss.collapsing'), '#ff0044');
    }
    e.invuln = 0;
    this.transitioning = false;
    yield 0.3;
  }

  idle(dt, g) {
    const e = this.e, p = g.player;
    const dx = p.x - e.x, dy = p.y - e.y, d = Math.hypot(dx, dy) || 1;
    const want = d > 360 ? 1 : d < 220 ? -1 : 0;
    const sp = this.phase === 3 ? 250 : 170;
    const sway = Math.sin(g.time * 1.3);
    e.vx = U.damp(e.vx, ((dx / d) * want - (dy / d) * sway) * sp, 4, dt);
    e.vy = U.damp(e.vy, ((dy / d) * want + (dx / d) * sway) * sp, 4, dt);
  }

  tick(dt, g) {
    const e = this.e;
    if (this.hidden < 0.5) {
      // body motes: 0.6 per 60 fps frame, carried as a rate
      this.moteFx += 0.6 * BOSS_FX_FPS * dt;
      while (this.moteFx >= 1) {
        this.moteFx -= 1;
        Particles.add(e.x + U.rand(-e.r, e.r), e.y + U.rand(-e.r, e.r), U.rand(-50, 50), U.rand(-50, 50), 0.6, 5, Math.random() < 0.5 ? '#ff0044' : '#00e5ff', 3, 0, 1);
      }
    }
    if (this.phase === 3 && !this.transitioning) {
      this.corruptT -= dt;
      if (this.corruptT <= 0) {
        this.corruptT = 2.1;
        const a = g.arena, bd = g.bossDmg();
        const active = Hazards.list.filter(h => h.kind === 'zone').length;
        const n = Math.min(3, 13 - active);
        for (let k = 0; k < n; k++) {
          const s = 120;
          const ang = Math.random() * TAU, dist = Math.random() * (a.r - s);
          const x = Math.round((a.x + Math.cos(ang) * dist) / s) * s - s / 2;
          const y = Math.round((a.y + Math.sin(ang) * dist) / s) * s - s / 2;
          Hazards.zone(x, y, s, s, 1.0, 6, 16 * bd, { color: '#ff0044' });
        }
        AudioSys.play('corrupt');
      }
    }
  }

  nextAttack(g) {
    if (this.phase === 1) return this[this.pick(['teleStrike', 'volley', 'dashSlash'])](g);
    if (this.phase === 2) return this[this.pick(['teleStrike', 'bulletFlower', 'ringBurst', 'gridStrike', 'clones', 'volley', 'nullWave'])](g);
    return this[this.pick(['teleStrike', 'bulletFlower', 'ringBurst', 'gridStrike', 'nullWave', 'dashSlash', 'clones'])](g);
  }

  *teleStrike(g) {
    const e = this.e, p = g.player, bd = g.bossDmg();
    const combo = this.phase === 3 ? 4 : 3;
    const tele = this.phase === 3 ? 0.32 : 0.42;
    const windup = this.phase === 3 ? 0.3 : 0.38;
    for (let i = 0; i < combo; i++) {
      e.untargetable = true;
      this.hidden = 1;
      Particles.burst(e.x, e.y, 18, '#ff0044', 320, 0.4, 6);
      AudioSys.play('teleport');
      const ang = Math.random() * TAU;
      const [tx, ty] = g.clampPointToArena(p.x + Math.cos(ang) * 125, p.y + Math.sin(ang) * 125, 40);
      this.marker = { x: tx, y: ty };
      yield tele;
      e.x = tx;
      e.y = ty;
      this.marker = null;
      this.hidden = 0;
      e.untargetable = false;
      const a = Math.atan2(p.y - e.y, p.x - e.x);
      Hazards.sector(e.x, e.y, a, 2.1, 175, windup, 26 * bd, { color: '#ff0044', owner: e });
      let t = 0;
      while (t < windup + 0.12) {
        const dt = yield;
        t += dt;
        e.vx = 0;
        e.vy = 0;
      }
      if (this.phase >= 2) {
        for (let k = 0; k < 3; k++) {
          const b = a + (k - 1) * 0.25;
          Projectiles.fireEnemy({ x: e.x, y: e.y, vx: Math.cos(b) * 380, vy: Math.sin(b) * 380, r: 7, dmg: 14 * bd, color: '#ff0044' });
        }
      }
    }
    yield 0.35;
  }

  *volley(g) {
    const e = this.e, p = g.player, bd = g.bossDmg();
    const bursts = this.phase === 1 ? 3 : 4;
    for (let b = 0; b < bursts; b++) {
      const sp = 520;
      const lead = U.lead(e.x, e.y, p.x, p.y, p.vx, p.vy, sp, 0.7);
      const base = Math.atan2(lead[1] - e.y, lead[0] - e.x);
      for (let k = 0; k < 5; k++) {
        const a = base + (k - 2) * 0.13;
        Projectiles.fireEnemy({ x: e.x, y: e.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r: 7, dmg: 16 * bd, color: '#ff0044' });
      }
      AudioSys.play('enemyShoot');
      yield 0.35;
    }
    yield 0.3;
  }

  *dashSlash(g) {
    const e = this.e, p = g.player, bd = g.bossDmg();
    const a = Math.atan2(p.y - e.y, p.x - e.x);
    const len = Math.min(950, U.dist(e.x, e.y, p.x, p.y) + 260);
    Hazards.line(e.x, e.y, e.x + Math.cos(a) * len, e.y + Math.sin(a) * len, 56, 0.5, '#ff0044');
    AudioSys.play('charge');
    yield 0.5;
    const sx = e.x, sy = e.y;
    const dur = len / 1600;
    let t = 0, fx = 0.5;
    while (t < dur) {
      const dt = yield;
      t += dt;
      e.vx = Math.cos(a) * 1600;
      e.vy = Math.sin(a) * 1600;
      fx += BOSS_FX_FPS * dt;
      while (fx >= 1) {
        fx -= 1;
        Particles.trail(e.x, e.y, '#ff0044', 18, 0.3);
      }
    }
    e.vx = 0;
    e.vy = 0;
    const n = Math.floor(len / 70);
    for (let k = 1; k < n; k++) {
      const px = sx + Math.cos(a) * k * 70, py = sy + Math.sin(a) * k * 70;
      for (const side of [-1, 1]) {
        const b = a + side * Math.PI / 2;
        Projectiles.fireEnemy({ x: px, y: py, vx: Math.cos(b) * 200, vy: Math.sin(b) * 200, r: 6, dmg: 12 * bd, color: '#ff3df2', delay: 0.4 + k * 0.03 });
      }
    }
    g.shake(0.3);
    AudioSys.play('slam');
    yield 0.5;
  }

  *bulletFlower(g) {
    const e = this.e, bd = g.bossDmg();
    const arms = this.phase === 3 ? 7 : 5;
    const dur = 3.2;
    let t = 0, emit = 0, a0 = Math.random() * TAU;
    while (t < dur) {
      const dt = yield;
      t += dt;
      emit -= dt;
      a0 += dt * 1.4;
      if (emit <= 0) {
        emit = this.phase === 3 ? 0.09 : 0.11;
        for (let k = 0; k < arms; k++) {
          const a = a0 + (k / arms) * TAU;
          Projectiles.fireEnemy({ x: e.x, y: e.y, vx: Math.cos(a) * 200, vy: Math.sin(a) * 200, r: 7, dmg: 13 * bd, color: '#ff0044', turn: 0.55, life: 5 });
          const b = -a0 + (k / arms) * TAU;
          Projectiles.fireEnemy({ x: e.x, y: e.y, vx: Math.cos(b) * 170, vy: Math.sin(b) * 170, r: 7, dmg: 13 * bd, color: '#b84dff', turn: -0.55, life: 5 });
        }
        AudioSys.play('enemyShoot');
      }
    }
    yield 0.5;
  }

  *ringBurst(g) {
    const e = this.e, p = g.player, bd = g.bossDmg();
    const waves = this.phase === 3 ? 7 : 5;
    for (let w = 0; w < waves; w++) {
      const n = 36;
      const gapA = Math.atan2(p.y - e.y, p.x - e.x) + (w % 2 ? 0.7 : -0.7);
      const off = w % 2 ? Math.PI / n : 0;
      for (let k = 0; k < n; k++) {
        const a = (k / n) * TAU + off;
        if (Math.abs(U.angleDiff(a, gapA)) < 0.32) continue;
        Projectiles.fireEnemy({ x: e.x, y: e.y, vx: Math.cos(a) * 250, vy: Math.sin(a) * 250, r: 7, dmg: 14 * bd, color: w % 2 ? '#00e5ff' : '#ff0044' });
      }
      AudioSys.play('enemyShoot');
      yield this.phase === 3 ? 0.42 : 0.55;
    }
    yield 0.4;
  }

  *gridStrike(g) {
    const a = g.arena, bd = g.bossDmg();
    const sp = 190, warm = 1.15;
    const offX = Math.random() * sp, offY = Math.random() * sp;
    for (let x = a.x - a.r + offX; x < a.x + a.r; x += sp) {
      Hazards.beam({ x, y: a.y - a.r - 30, angle: Math.PI / 2, len: a.r * 2 + 60, width: 26, warm, dur: 0.35, dmg: 24 * bd, color: '#ff0044' });
    }
    for (let y = a.y - a.r + offY; y < a.y + a.r; y += sp) {
      Hazards.beam({ x: a.x - a.r - 30, y, angle: 0, len: a.r * 2 + 60, width: 26, warm, dur: 0.35, dmg: 24 * bd, color: '#ff0044' });
    }
    AudioSys.play('laserWarn');
    yield warm;
    AudioSys.play('laser', { dur: 0.4 });
    g.shake(0.35);
    yield 0.7;
  }

  *nullWave(g) {
    const a = g.arena, bd = g.bossDmg();
    const dir = U.randInt(0, 3);
    const horizontal = dir < 2;
    const sign = dir % 2 === 0 ? 1 : -1;
    const gaps = this.phase === 3 ? 1 : 2;
    const centers = [];
    for (let k = 0; k < gaps; k++) centers.push(U.rand(-a.r * 0.6, a.r * 0.6));
    const spacing = 34, speed = 290;
    const start = a.r + 30;
    const slots = [];
    for (let s = -a.r; s <= a.r; s += spacing) {
      if (centers.some(c => Math.abs(s - c) < 75)) continue;
      slots.push(s);
    }
    for (const s of slots) {
      const x = horizontal ? a.x - sign * start : a.x + s;
      const y = horizontal ? a.y + s : a.y - sign * start;
      const x2 = horizontal ? x + sign * 160 : x;
      const y2 = horizontal ? y : y + sign * 160;
      Hazards.line(x, y, x2, y2, 18, 0.9, '#ff0044');
    }
    AudioSys.play('laserWarn');
    g.callout(Lang.t('boss.nullWave'), '#ff0044');
    yield 0.9;
    for (const s of slots) {
      const x = horizontal ? a.x - sign * start : a.x + s;
      const y = horizontal ? a.y + s : a.y - sign * start;
      Projectiles.fireEnemy({
        x, y, vx: horizontal ? sign * speed : 0, vy: horizontal ? 0 : sign * speed,
        r: 12, dmg: 22 * bd, color: '#ff0044', life: (start * 2 + 40) / speed, free: true,
      });
    }
    AudioSys.play('laser', { dur: 0.6 });
    yield 1.2;
  }

  *clones(g) {
    const e = this.e, a = g.arena;
    g.callout(Lang.t('boss.echoes'), '#ff0044');
    for (let k = 0; k < 2; k++) {
      const ang = Math.random() * TAU;
      const c = Enemies.spawn('clone', a.x + Math.cos(ang) * a.r * 0.55, a.y + Math.sin(ang) * a.r * 0.55, { hpScale: 10 });
      c.owner = e;
      c.life = 12;
      c.cd = 1 + k * 0.7;
    }
    AudioSys.play('teleport');
    yield 0.8;
  }

  figure(ctx, x, y, a, r, stroke, fill, lw, t) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(a);
    ctx.lineWidth = lw;
    ctx.strokeStyle = stroke;
    ctx.beginPath();
    ctx.moveTo(-r * 0.6, -r * 0.75);
    ctx.lineTo(-r * 1.8, -r * 0.35 + Math.sin(t * 6) * r * 0.2);
    ctx.lineTo(-r * 1.3, 0);
    ctx.lineTo(-r * 1.8, r * 0.35 + Math.cos(t * 6) * r * 0.2);
    ctx.lineTo(-r * 0.6, r * 0.75);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(-r * 0.12, 0, r * 0.55, r * 1.0, 0, 0, TAU);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(r * 0.3, 0, r * 0.4, 0, TAU);
    if (fill) ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-r * 0.1, r * 0.85); ctx.lineTo(r * 0.8, r * 1.05); ctx.lineTo(r * 1.7, r * 0.65);
    ctx.moveTo(-r * 0.1, -r * 0.85); ctx.lineTo(r * 0.8, -r * 1.05); ctx.lineTo(r * 1.7, -r * 0.65);
    ctx.stroke();
    ctx.restore();
  }

  draw(ctx, g) {
    const e = this.e, t = g.time, r = e.r, p = g.player;
    this.drawMarker(ctx, t, '#ff0044');
    const alpha = this.introAlpha() * (1 - this.hidden);
    if (alpha <= 0.02) return;
    const a = Math.atan2(p.y - e.y, p.x - e.x);
    const gx = Math.random() < 0.12 ? U.rand(-7, 7) : 0;

    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = alpha * 0.55;
    ctx.drawImage(Glow.soft(this.phase === 3 ? '#ff0044' : '#b84dff'), e.x - r * 5, e.y - r * 5, r * 10, r * 10);
    ctx.globalAlpha = alpha * 0.6;
    this.figure(ctx, e.x - 3 + gx, e.y, a, r, '#00e5ff', null, 3, t);
    this.figure(ctx, e.x + 3 + gx, e.y, a, r, '#ff0044', null, 3, t);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = alpha;
    this.figure(ctx, e.x + gx, e.y, a, r, '#f4f4ff', '#07000a', 2, t);

    ctx.globalCompositeOperation = 'lighter';
    for (let k = 0; k < 10; k++) {
      const ang = t * (this.phase === 3 ? 2.5 : 1.5) + (k / 10) * TAU;
      const rr = r * (1.9 + 0.2 * Math.sin(t * 3 + k));
      ctx.fillStyle = k % 2 ? '#ff0044' : '#00e5ff';
      ctx.globalAlpha = alpha * 0.8;
      ctx.fillRect(e.x + Math.cos(ang) * rr - 3, e.y + Math.sin(ang) * rr - 3, 6, 6);
    }
    ctx.globalAlpha = alpha * (0.8 + 0.2 * Math.sin(t * 10));
    ctx.drawImage(Glow.get('#ffffff'), e.x + Math.cos(a) * r * 0.3 - 10, e.y + Math.sin(a) * r * 0.3 - 10, 20, 20);
    if (e.invuln > 0) {
      ctx.strokeStyle = '#ffffff';
      ctx.globalAlpha = 0.4 + 0.3 * Math.sin(t * 25);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(e.x, e.y, r * 2.4, 0, TAU);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    this.drawFlash(ctx);
  }
}


// ---------------------------------------------------------------- the conductor

class Conductor extends BossBase {
  constructor(e, def) {
    super(e, def);
    this.rails = [];
    this.hop = 0;
  }

  restTime() { return this.phase === 1 ? U.rand(0.8, 1.25) : U.rand(0.45, 0.8); }

  checkPhase(g) {
    if (this.phase === 1 && this.hpFrac() < 0.55) {
      this.phase = 2;
      g.bossPhase(this.e, Lang.t('boss.phase2'), Lang.t('boss.lastTrain'));
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * TAU;
        const [x, y] = g.clampPointToArena(this.e.x + Math.cos(a) * 230, this.e.y + Math.sin(a) * 230, 40);
        Enemies.spawn('leech', x, y, {});
      }
    }
  }

  idle(dt, g) {
    const e = this.e, p = g.player;
    const dx = p.x - e.x, dy = p.y - e.y, d = Math.hypot(dx, dy) || 1;
    const want = d > 400 ? 1 : d < 260 ? -0.7 : 0;
    const sp = this.phase === 1 ? 90 : 125;
    e.vx = U.damp(e.vx, (dx / d) * sp * want, 3, dt);
    e.vy = U.damp(e.vy, (dy / d) * sp * want, 3, dt);
    this.hop = Math.sin(g.time * 4) * 4;
  }

  tick(dt, g) {
    for (let i = this.rails.length - 1; i >= 0; i--) {
      const r = this.rails[i];
      r.t -= dt;
      if (r.t <= 0) this.rails.splice(i, 1);
    }
  }

  nextAttack(g) {
    const opts = this.phase === 1 ? ['railLine', 'sweep', 'carriages'] : ['railLine', 'sweep', 'carriages', 'crossing'];
    return this[this.pick(opts)](g);
  }

  // a telegraphed rail that the boss then rides straight through
  *railLine(g) {
    const e = this.e, p = g.player, bd = g.bossDmg();
    const a = Math.atan2(p.y - e.y, p.x - e.x);
    const len = 1500;
    const x2 = e.x + Math.cos(a) * len, y2 = e.y + Math.sin(a) * len;
    Hazards.line(e.x, e.y, x2, y2, 46, 0.9, '#3dd6ff');
    this.rails.push({ x1: e.x, y1: e.y, x2, y2, t: 1.6 });
    AudioSys.play('charge');
    let t = 0;
    while (t < 0.9) { const dt = yield; t += dt; }
    const sx = e.x, sy = e.y;
    Hazards.circle(e.x, e.y, 120, 0.05, 16 * bd, { color: '#3dd6ff', shake: 0.2 });
    let travelled = 0, fx = 0.5;
    while (travelled < len * 0.8) {
      const dt = yield;
      const step = 1450 * dt;
      travelled += step;
      e.x += Math.cos(a) * step;
      e.y += Math.sin(a) * step;
      g.clampToArena(e);
      fx += BOSS_FX_FPS * dt;
      while (fx >= 1) {
        fx -= 1;
        Particles.trail(e.x, e.y, '#3dd6ff', 16, 0.35);
      }
      if (U.dist(e.x, e.y, p.x, p.y) < e.r + p.r + 10) p.takeDamage(26 * bd, e);
      if (U.dist(e.x, e.y, sx, sy) > 1000) break;
    }
    g.shake(0.35);
    Particles.ring(e.x, e.y, 20, 160, '#3dd6ff', 0.5, 6);
    let r = 0;
    while (r < 0.5) { const dt = yield; r += dt; }
  }

  // a rotating beam that forces the player to keep circling
  *sweep(g) {
    const e = this.e, bd = g.bossDmg();
    const p = g.player;
    const a0 = Math.atan2(p.y - e.y, p.x - e.x);
    const dir = Math.random() < 0.5 ? 1 : -1;
    Hazards.beam({ owner: e, angle: a0 - dir * 0.8, len: 1100, width: 30, warm: 0.75, dur: 2.4, dmg: 22 * bd, rot: dir * 1.25, color: '#3dd6ff' });
    AudioSys.play('laserCharge');
    let t = 0;
    while (t < 3.2) { const dt = yield; t += dt; }
  }

  // walls of projectiles with one gap, like a train passing
  *carriages(g) {
    const e = this.e, p = g.player, bd = g.bossDmg();
    const rows = this.phase === 1 ? 3 : 4;
    for (let row = 0; row < rows; row++) {
      const a = Math.atan2(p.y - e.y, p.x - e.x) + U.rand(-0.25, 0.25);
      const px = -Math.sin(a), py = Math.cos(a);
      const gap = U.randInt(-3, 3);
      for (let k = -7; k <= 7; k++) {
        if (k === gap || k === gap + 1) continue;
        Projectiles.fireEnemy({
          x: e.x + px * k * 46, y: e.y + py * k * 46,
          vx: Math.cos(a) * 300, vy: Math.sin(a) * 300,
          r: 8, dmg: 13 * bd, color: '#3dd6ff', life: 4,
        });
      }
      AudioSys.play('enemyShoot');
      let t = 0;
      while (t < 0.75) { const dt = yield; t += dt; }
    }
  }

  // four rails cross the arena at once
  *crossing(g) {
    const e = this.e, bd = g.bossDmg();
    const a = g.arena;
    const cx = a ? a.x : e.x, cy = a ? a.y : e.y, rad = a ? a.r : 700;
    const base = Math.random() * TAU;
    for (let k = 0; k < 4; k++) {
      const ang = base + (k / 4) * Math.PI;
      const x1 = cx - Math.cos(ang) * rad, y1 = cy - Math.sin(ang) * rad;
      const x2 = cx + Math.cos(ang) * rad, y2 = cy + Math.sin(ang) * rad;
      Hazards.line(x1, y1, x2, y2, 40, 1.1, '#c2ff3d');
      this.rails.push({ x1, y1, x2, y2, t: 1.5, color: '#c2ff3d' });
    }
    AudioSys.play('charge');
    let t = 0;
    while (t < 1.1) { const dt = yield; t += dt; }
    for (let k = 0; k < 4; k++) {
      const ang = base + (k / 4) * Math.PI;
      const x1 = cx - Math.cos(ang) * rad, y1 = cy - Math.sin(ang) * rad;
      for (let i = 0; i < 26; i++) {
        const f = i / 25;
        const px = x1 + Math.cos(ang) * rad * 2 * f, py = y1 + Math.sin(ang) * rad * 2 * f;
        Hazards.circle(px, py, 58, 0.06 + f * 0.3, 18 * bd, { color: '#c2ff3d', sound: null, shake: 0 });
      }
    }
    g.shake(0.4);
    let r = 0;
    while (r < 1.2) { const dt = yield; r += dt; }
  }

  draw(ctx, g) {
    const e = this.e, t = g.time, r = e.r;
    const k = this.introAlpha();
    for (const rail of this.rails) {
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.25 * Math.min(1, rail.t);
      ctx.strokeStyle = rail.color || '#3dd6ff';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(rail.x1, rail.y1);
      ctx.lineTo(rail.x2, rail.y2);
      ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
    }
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.beginPath();
    ctx.ellipse(e.x + 8, e.y + r * 0.9, r * 1.15, r * 0.42, 0, 0, TAU);
    ctx.fill();

    ctx.save();
    ctx.translate(e.x, e.y + this.hop);
    ctx.globalAlpha = k;
    ctx.scale(0.6 + 0.4 * k, 0.6 + 0.4 * k);
    ctx.lineJoin = 'round';
    // chassis
    ctx.fillStyle = '#061a26';
    ctx.strokeStyle = '#3dd6ff';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(-r * 1.15, -r * 0.55);
    ctx.lineTo(r * 0.8, -r * 0.75);
    ctx.lineTo(r * 1.2, 0);
    ctx.lineTo(r * 0.8, r * 0.75);
    ctx.lineTo(-r * 1.15, r * 0.55);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // lamps
    ctx.globalCompositeOperation = 'lighter';
    for (let side = -1; side <= 1; side += 2) {
      ctx.globalAlpha = k * (0.5 + 0.5 * Math.sin(t * 5 + side));
      ctx.drawImage(Glow.get('#c2ff3d'), r * 0.55, side * r * 0.36 - 13, 26, 26);
    }
    ctx.globalAlpha = k * 0.35;
    ctx.drawImage(Glow.soft('#3dd6ff'), -r * 1.6, -r * 1.6, r * 3.2, r * 3.2);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = k;
    // ribs
    ctx.strokeStyle = 'rgba(61,214,255,0.45)';
    ctx.lineWidth = 2;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(i * r * 0.4, -r * 0.62);
      ctx.lineTo(i * r * 0.4, r * 0.62);
      ctx.stroke();
    }
    // eye
    ctx.fillStyle = e.flash > 0 ? '#ffffff' : '#c2ff3d';
    ctx.beginPath();
    ctx.arc(r * 0.35, 0, r * 0.26, 0, TAU);
    ctx.fill();
    ctx.restore();
    this.drawFlash(ctx);
    this.drawMarker(ctx, t, '#3dd6ff');
  }
}

// ---------------------------------------------------------------- halo

class Halo extends BossBase {
  constructor(e, def) {
    super(e, def);
    this.ringA = 0;
    this.satellites = [];
    this.shieldT = 0;
  }

  restTime() { return this.phase === 1 ? U.rand(0.85, 1.3) : U.rand(0.5, 0.9); }

  checkPhase(g) {
    if (this.phase === 1 && this.hpFrac() < 0.5) {
      this.phase = 2;
      g.bossPhase(this.e, Lang.t('boss.phase2'), Lang.t('boss.uplinkOpen'));
      this.spawnSatellites(g, 3);
    }
  }

  spawnSatellites(g, n) {
    this.satellites = [];
    for (let k = 0; k < n; k++) {
      const a = (k / n) * TAU;
      const [x, y] = g.clampPointToArena(this.e.x + Math.cos(a) * 210, this.e.y + Math.sin(a) * 210, 40);
      const t = Enemies.spawn('turret', x, y, { hpScale: Math.max(1, g.recentDps() * 1.2 / ENEMY_DEFS.turret.hp) });
      this.satellites.push(t);
    }
    g.callout(Lang.t('boss.sentries'), '#ffb0f0');
  }

  idle(dt, g) {
    const e = this.e, p = g.player;
    const dx = p.x - e.x, dy = p.y - e.y, d = Math.hypot(dx, dy) || 1;
    const want = d > 460 ? 1 : d < 300 ? -0.8 : 0;
    const sp = this.phase === 1 ? 80 : 110;
    e.vx = U.damp(e.vx, (dx / d) * sp * want, 3, dt);
    e.vy = U.damp(e.vy, (dy / d) * sp * want, 3, dt);
  }

  tick(dt, g) {
    this.ringA += dt * (this.phase === 1 ? 0.7 : 1.3);
    // compact in place rather than filter() so the fight allocates nothing per step
    const sats = this.satellites;
    let n = 0;
    for (let i = 0; i < sats.length; i++) if (sats[i] && !sats[i].dead) sats[n++] = sats[i];
    sats.length = n;
    // while sentries stand the core takes only a quarter of incoming damage
    this.e.shielded = n > 0;
  }

  nextAttack(g) {
    const opts = this.phase === 1 ? ['sweepLaser', 'rain', 'spokes'] : ['sweepLaser', 'rain', 'spokes', 'collapse'];
    return this[this.pick(opts)](g);
  }

  // orbital laser that tracks the player before it fires
  *sweepLaser(g) {
    const e = this.e, p = g.player, bd = g.bossDmg();
    const shots = this.phase === 1 ? 3 : 5;
    for (let k = 0; k < shots; k++) {
      this.marker = { x: p.x, y: p.y };
      let t = 0;
      while (t < 0.55) {
        const dt = yield;
        t += dt;
        this.marker.x = U.damp(this.marker.x, p.x, 6, dt);
        this.marker.y = U.damp(this.marker.y, p.y, 6, dt);
      }
      Hazards.circle(this.marker.x, this.marker.y, 130, 0.28, 26 * bd, { color: '#ffb0f0', shake: 0.25 });
      AudioSys.play('laserCharge');
      let w = 0;
      while (w < 0.34) { const dt = yield; w += dt; }
    }
    this.marker = null;
  }

  // debris falls across the whole arena
  *rain(g) {
    const e = this.e, bd = g.bossDmg();
    const a = g.arena;
    const cx = a ? a.x : e.x, cy = a ? a.y : e.y, rad = (a ? a.r : 700) * 0.92;
    const drops = this.phase === 1 ? 16 : 26;
    for (let k = 0; k < drops; k++) {
      const ang = Math.random() * TAU, rr = Math.sqrt(Math.random()) * rad;
      Hazards.circle(cx + Math.cos(ang) * rr, cy + Math.sin(ang) * rr, 86, 0.75 + k * 0.055, 20 * bd, { color: '#ffd23f', sound: null, shake: 0.05 });
      if (k % 4 === 0) AudioSys.play('charge');
      let t = 0;
      while (t < 0.07) { const dt = yield; t += dt; }
    }
    let r = 0;
    while (r < 1.3) { const dt = yield; r += dt; }
  }

  // rotating spokes of projectiles
  *spokes(g) {
    const e = this.e, bd = g.bossDmg();
    const arms = this.phase === 1 ? 5 : 7;
    const dir = Math.random() < 0.5 ? 1 : -1;
    let base = Math.random() * TAU;
    for (let wave = 0; wave < 14; wave++) {
      for (let k = 0; k < arms; k++) {
        const a = base + (k / arms) * TAU;
        Projectiles.fireEnemy({
          x: e.x + Math.cos(a) * e.r, y: e.y + Math.sin(a) * e.r,
          vx: Math.cos(a) * 270, vy: Math.sin(a) * 270,
          r: 7, dmg: 12 * bd, color: '#ff5ad8', life: 4,
        });
      }
      base += dir * 0.26;
      if (wave % 3 === 0) AudioSys.play('enemyShoot');
      let t = 0;
      while (t < 0.16) { const dt = yield; t += dt; }
    }
  }

  // the ring closes in and only the centre is safe
  *collapse(g) {
    const e = this.e, bd = g.bossDmg();
    const a = g.arena;
    const cx = a ? a.x : e.x, cy = a ? a.y : e.y, rad = (a ? a.r : 700);
    AudioSys.play('charge');
    for (let step = 0; step < 5; step++) {
      const rr = rad * (1 - step * 0.16);
      const n = Math.max(10, Math.round(rr / 46));
      for (let k = 0; k < n; k++) {
        const ang = (k / n) * TAU;
        Hazards.circle(cx + Math.cos(ang) * rr, cy + Math.sin(ang) * rr, 62, 0.5 + step * 0.28, 18 * bd, { color: '#ff5ad8', sound: null, shake: 0 });
      }
      let t = 0;
      while (t < 0.28) { const dt = yield; t += dt; }
    }
    let r = 0;
    while (r < 1.4) { const dt = yield; r += dt; }
  }

  draw(ctx, g) {
    const e = this.e, t = g.time, r = e.r;
    const k = this.introAlpha();
    for (const s of this.satellites) {
      if (!s || s.dead) continue;
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.35;
      ctx.strokeStyle = '#ffb0f0';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(e.x, e.y);
      ctx.lineTo(s.x, s.y);
      ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
    }
    ctx.save();
    ctx.translate(e.x, e.y);
    ctx.globalAlpha = k;
    ctx.scale(0.6 + 0.4 * k, 0.6 + 0.4 * k);
    // outer halo rings
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 3; i++) {
      const rr = r * (1.25 + i * 0.38);
      ctx.globalAlpha = k * (0.55 - i * 0.13);
      ctx.strokeStyle = i % 2 ? '#ffd23f' : '#ff5ad8';
      ctx.lineWidth = 5 - i;
      const a0 = this.ringA * (i % 2 ? -1 : 1) + i;
      ctx.beginPath();
      ctx.ellipse(0, 0, rr, rr * (0.36 + i * 0.1), a0, 0, TAU);
      ctx.stroke();
    }
    ctx.globalAlpha = k * 0.4;
    ctx.drawImage(Glow.soft('#ff5ad8'), -r * 2.2, -r * 2.2, r * 4.4, r * 4.4);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = k;
    // core
    ctx.fillStyle = '#1a0a18';
    ctx.strokeStyle = this.e.shielded ? '#ffd23f' : '#ff5ad8';
    ctx.lineWidth = 4;
    ctx.beginPath();
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU;
      const rad = r * (i % 2 ? 0.72 : 1);
      if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
      else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = e.flash > 0 ? '#ffffff' : '#ffd23f';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.3 + Math.sin(t * 4) * 2, 0, TAU);
    ctx.fill();
    ctx.restore();
    this.drawFlash(ctx);
    this.drawMarker(ctx, t, '#ff5ad8');
  }
}

const BOSS_CLASSES = { warden: Warden, swarmmind: SwarmMind, conductor: Conductor, halo: Halo, null: NullBoss };

const Bosses = {
  spawn(id, x, y, g) {
    const d = BOSS_DEFS[id];
    // boss health follows the build's recent damage output, within fixed bounds; the upper bound used to be
    // reached from the second boss on, which left strong late builds with fights of a few seconds
    const dps = g.recentDps ? g.recentDps() : 0;
    const hp = Math.round(U.clamp(dps * d.fightTime, d.hp * 0.45, d.hp * 1.6));
    const e = {
      id: ++Enemies.nextId, type: 'boss', bossId: id,
      def: { name: d.name, color: d.color, kbRes: 1, xp: 0, r: d.r, shape: 'boss', noCorpse: true },
      x, y, vx: 0, vy: 0, kx: 0, ky: 0, r: d.r, speed: 1,
      maxHp: hp, hp, contact: d.contact * g.bossDmg(), baseContact: d.contact * g.bossDmg(), xp: 0,
      elite: false, revived: false, dead: false, isBoss: true, untargetable: false,
      flash: 0, spawnT: 0, t: 0, state: 'boss', st: 0, cd: 0, cd2: 0, angle: 0, strafe: 1,
      burn: 0, burnDps: 0, burnTick: 0, freeze: 0, stun: 0, shock: 0, bladeT: 0, lastText: null,
      invuln: 0, vulnerable: 0, orbitA: 0, owner: null, life: 0, phased: false,
    };
    e.boss = new BOSS_CLASSES[id](e, d);
    Enemies.list.push(e);
    return e;
  },
};
