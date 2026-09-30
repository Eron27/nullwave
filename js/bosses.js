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

// ---------------------------------------------------------------- boss art

// static boss layers are painted once into canvases at twice world scale (the render scale tops out at 1.6).
// only the boss on screen keeps its layers, so the cache never holds more than one boss worth of canvases
const BOSS_ART_SS = 2;
const BOSS_NO_DASH = [];
const BOSS_SHIELD_DASH = [16, 10];
const BOSS_TIE_DASH = [5, 17];
const BOSS_AIM_DASH = [6, 12];

const BossArt = {
  id: '',
  layers: new Map(),

  // w, h: layer size in world units; ox, oy: where the painter's origin sits inside it
  get(boss, key, w, h, ox, oy) {
    if (this.id !== boss.def.id) {
      this.layers.clear();
      this.id = boss.def.id;
    }
    let l = this.layers.get(key);
    if (l) return l;
    const c = document.createElement('canvas');
    c.width = Math.ceil(w * BOSS_ART_SS);
    c.height = Math.ceil(h * BOSS_ART_SS);
    const ctx = c.getContext('2d');
    ctx.setTransform(BOSS_ART_SS, 0, 0, BOSS_ART_SS, ox * BOSS_ART_SS, oy * BOSS_ART_SS);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    boss['paint_' + key](ctx, boss.def.r);
    l = { c, w, h, ox, oy };
    this.layers.set(key, l);
    return l;
  },

  // layer origin at x, y, scaled by s
  blit(ctx, l, x, y, s) {
    ctx.drawImage(l.c, x - l.ox * s, y - l.oy * s, l.w * s, l.h * s);
  },

  // rotated by a around the origin; sx stretches along the layer's axis, sy across it (legs stepping, panels turning)
  blitRot(ctx, l, x, y, a, sx, sy) {
    ctx.translate(x, y);
    ctx.rotate(a);
    ctx.drawImage(l.c, -l.ox * sx, -l.oy * sy, l.w * sx, l.h * sy);
    ctx.rotate(-a);
    ctx.translate(-x, -y);
  },

  // an atlas of square cells: pre-rotated copies of small sprites, so each copy is one plain drawImage
  atlasPx(cell) { return Math.ceil(cell * BOSS_ART_SS); },

  atlas(boss, key, cell, cols, rows) {
    const w = this.atlasPx(cell) / BOSS_ART_SS;
    return this.get(boss, key, w * cols, w * rows, 0, 0);
  },

  // the cell nearest to angle a in row `row` of an atlas with `cols` angles, centred at x, y
  frame(ctx, l, cell, cols, row, a, x, y) {
    const px = this.atlasPx(cell), w = px / BOSS_ART_SS;
    let c = Math.round((a / TAU) * cols) % cols;
    if (c < 0) c += cols;
    ctx.drawImage(l.c, c * px, row * px, px, px, x - w / 2, y - w / 2, w, w);
  },

  // a glow sprite stretched along angle a, centred at x, y
  streak(ctx, img, x, y, a, len, wid) {
    ctx.translate(x, y);
    ctx.rotate(a);
    ctx.drawImage(img, -len / 2, -wid / 2, len, wid);
    ctx.rotate(-a);
    ctx.translate(-x, -y);
  },
};

// cheap deterministic flicker in 0..1, so drawing never touches Math.random (and the gameplay rng stays untouched)
function bossNoise(n) {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}

// prerender helpers below run once per layer, so they may allocate. light falls from the upper left everywhere

function artShade(dark, light, nx, ny) {
  return U.mix(dark, light, U.clamp(0.5 - 0.3 * nx - 0.4 * ny, 0, 1));
}

function artPoly(ctx, n, rad, rot, cx, cy) {
  ctx.beginPath();
  for (let i = 0; i < n; i++) {
    const a = rot + (i / n) * TAU;
    if (i === 0) ctx.moveTo(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad);
    else ctx.lineTo(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad);
  }
  ctx.closePath();
}

// a bevelled regular polygon rim, every face shaded by where it points
function artBevel(ctx, n, rOut, rIn, rot, dark, light, cx = 0, cy = 0) {
  for (let i = 0; i < n; i++) {
    const a0 = rot + (i / n) * TAU, a1 = rot + ((i + 1) / n) * TAU, am = (a0 + a1) / 2;
    ctx.fillStyle = artShade(dark, light, Math.cos(am), Math.sin(am));
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a0) * rOut, cy + Math.sin(a0) * rOut);
    ctx.lineTo(cx + Math.cos(a1) * rOut, cy + Math.sin(a1) * rOut);
    ctx.lineTo(cx + Math.cos(a1) * rIn, cy + Math.sin(a1) * rIn);
    ctx.lineTo(cx + Math.cos(a0) * rIn, cy + Math.sin(a0) * rIn);
    ctx.closePath();
    ctx.fill();
  }
}

// a bevelled box: four shaded rim faces around a flat top
function artBox(ctx, x, y, w, h, b, dark, light, top) {
  const faces = [[0, -1, x, y, x + w, y, x + w - b, y + b, x + b, y + b], [1, 0, x + w, y, x + w, y + h, x + w - b, y + h - b, x + w - b, y + b],
    [0, 1, x + w, y + h, x, y + h, x + b, y + h - b, x + w - b, y + h - b], [-1, 0, x, y + h, x, y, x + b, y + b, x + b, y + h - b]];
  for (const f of faces) {
    ctx.fillStyle = artShade(dark, light, f[0], f[1]);
    ctx.beginPath();
    ctx.moveTo(f[2], f[3]); ctx.lineTo(f[4], f[5]); ctx.lineTo(f[6], f[7]); ctx.lineTo(f[8], f[9]);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = top;
  ctx.fillRect(x + b, y + b, w - 2 * b, h - 2 * b);
}

// an engraved line: a dark cut with a lit lower lip
function artSeam(ctx, x1, y1, x2, y2, lit) {
  ctx.lineWidth = 1.4;
  ctx.strokeStyle = 'rgba(0,0,0,0.6)';
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  ctx.lineWidth = 0.8;
  ctx.strokeStyle = lit;
  ctx.beginPath(); ctx.moveTo(x1 + 0.7, y1 + 0.9); ctx.lineTo(x2 + 0.7, y2 + 0.9); ctx.stroke();
}

function artRivet(ctx, x, y, rr) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.beginPath(); ctx.arc(x + rr * 0.35, y + rr * 0.45, rr, 0, TAU); ctx.fill();
  ctx.fillStyle = '#6d5a50';
  ctx.beginPath(); ctx.arc(x, y, rr, 0, TAU); ctx.fill();
  ctx.fillStyle = 'rgba(255,235,220,0.55)';
  ctx.beginPath(); ctx.arc(x - rr * 0.3, y - rr * 0.3, rr * 0.4, 0, TAU); ctx.fill();
}

// hazard stripes inside the current clip
function artStripes(ctx, x, y, w, h, step, dark) {
  ctx.fillStyle = dark;
  for (let sx = x - h; sx < x + w; sx += step * 2) {
    ctx.beginPath();
    ctx.moveTo(sx, y + h); ctx.lineTo(sx + step, y + h); ctx.lineTo(sx + step + h, y); ctx.lineTo(sx + h, y);
    ctx.closePath();
    ctx.fill();
  }
}

// branching cracks with a glowing core; returns the crack tips so sparks can find them
function artCracks(ctx, seed, n, rad, glow, clipR) {
  const rng = makeRng(seed), tips = [];
  for (let i = 0; i < n; i++) {
    const a0 = rng.next() * TAU, d0 = rad * (0.2 + 0.55 * rng.next());
    let x = Math.cos(a0) * d0, y = Math.sin(a0) * d0, a = rng.next() * TAU;
    // a soot scorch under each crack
    const sc = ctx.createRadialGradient(x, y, 0, x, y, rad * 0.32);
    sc.addColorStop(0, 'rgba(0,0,0,0.5)');
    sc.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = sc;
    ctx.fillRect(x - rad * 0.32, y - rad * 0.32, rad * 0.64, rad * 0.64);
    const pts = [x, y];
    for (let s = 0; s < 5; s++) {
      a += (rng.next() - 0.5) * 1.3;
      x += Math.cos(a) * rad * 0.11;
      y += Math.sin(a) * rad * 0.11;
      if (Math.hypot(x, y) > clipR) break;
      pts.push(x, y);
    }
    tips.push(pts[pts.length - 2], pts[pts.length - 1]);
    for (let pass = 0; pass < 2; pass++) {
      ctx.strokeStyle = pass ? glow : 'rgba(0,0,0,0.85)';
      ctx.lineWidth = pass ? 1 : 3.2;
      ctx.shadowColor = glow;
      ctx.shadowBlur = pass ? 8 : 0;
      ctx.beginPath();
      ctx.moveTo(pts[0], pts[1]);
      for (let j = 2; j < pts.length; j += 2) ctx.lineTo(pts[j], pts[j + 1]);
      ctx.stroke();
    }
    ctx.shadowBlur = 0;
  }
  return new Float32Array(tips);
}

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
    // cosmetic only: time of the last draw, for easing parts like hatches and headings
    this.artT = -1;
  }

  hpFrac() { return this.e.hp / this.e.maxHp; }

  // seconds since the previous draw, 0 on the first one
  artStep(g) {
    const dt = this.artT < 0 ? 0 : U.clamp(g.time - this.artT, 0, 0.1);
    this.artT = g.time;
    return dt;
  }

  // soft contact shadow, stretched per boss
  paint_shadow(ctx, r) {
    const gr = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
    gr.addColorStop(0, 'rgba(0,0,0,0.78)');
    gr.addColorStop(0.55, 'rgba(0,0,0,0.5)');
    gr.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = gr;
    ctx.fillRect(-r, -r, 2 * r, 2 * r);
  }

  drawShadow(ctx, x, y, w, h, alpha) {
    const l = BossArt.get(this, 'shadow', this.def.r * 2, this.def.r * 2, this.def.r, this.def.r);
    ctx.globalAlpha = alpha;
    ctx.drawImage(l.c, x - w / 2, y - h / 2, w, h);
    ctx.globalAlpha = 1;
  }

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
    this.podOpen = 0;
    this.sparkPts = null;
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

  // ---- art: a four legged security walker. hull, legs, pods, hatches and turret are prerendered once

  paint_hull(ctx, r) {
    const rot = Math.PI / 8;
    // hull thickness: a dark skirt shifted down and right
    ctx.fillStyle = '#050202';
    artPoly(ctx, 8, r * 1.01, rot, 2, 4);
    ctx.fill();
    artBevel(ctx, 8, r, r * 0.84, rot, '#0f0908', '#8f6e60');
    // rear bumper in hazard stripes on the rim face that points down
    const a0 = rot + TAU / 8, a1 = rot + (2 * TAU) / 8;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(Math.cos(a0) * r, Math.sin(a0) * r);
    ctx.lineTo(Math.cos(a1) * r, Math.sin(a1) * r);
    ctx.lineTo(Math.cos(a1) * r * 0.84, Math.sin(a1) * r * 0.84);
    ctx.lineTo(Math.cos(a0) * r * 0.84, Math.sin(a0) * r * 0.84);
    ctx.closePath();
    ctx.clip();
    ctx.fillStyle = '#8a5e12';
    ctx.fillRect(-r, r * 0.7, r * 2, r * 0.35);
    artStripes(ctx, -r, r * 0.7, r * 2, r * 0.35, r * 0.09, '#0c0604');
    ctx.restore();
    // deck
    const gr = ctx.createLinearGradient(-r * 0.5, -r * 0.84, r * 0.5, r * 0.84);
    gr.addColorStop(0, '#4a3831');
    gr.addColorStop(0.55, '#271c18');
    gr.addColorStop(1, '#130d0b');
    ctx.fillStyle = gr;
    artPoly(ctx, 8, r * 0.84, rot, 0, 0);
    ctx.fill();
    const lit = 'rgba(255,170,130,0.16)';
    for (let i = 0; i < 8; i++) {
      const a = rot + (i / 8) * TAU, c = Math.cos(a), s = Math.sin(a);
      artSeam(ctx, c * r * 0.52, s * r * 0.52, c * r * 0.83, s * r * 0.83, lit);
    }
    for (let i = 0; i < 8; i++) {
      const b0 = rot + (i / 8) * TAU, b1 = rot + ((i + 1) / 8) * TAU;
      artSeam(ctx, Math.cos(b0) * r * 0.66, Math.sin(b0) * r * 0.66, Math.cos(b1) * r * 0.66, Math.sin(b1) * r * 0.66, lit);
    }
    // heat vents up front
    ctx.fillStyle = '#070302';
    ctx.fillRect(-r * 0.26, -r * 0.74, r * 0.52, r * 0.2);
    for (let j = 0; j < 4; j++) {
      ctx.fillStyle = '#3a1c10';
      ctx.fillRect(-r * 0.23, -r * 0.71 + j * r * 0.048, r * 0.46, r * 0.018);
    }
    ctx.strokeStyle = 'rgba(255,170,130,0.2)';
    ctx.lineWidth = 1;
    ctx.strokeRect(-r * 0.26, -r * 0.74, r * 0.52, r * 0.2);
    // warning chevrons and beacon housings at the back
    ctx.fillStyle = '#a0741a';
    for (let j = -1; j <= 1; j += 2) {
      ctx.beginPath();
      ctx.moveTo(-r * 0.1, r * 0.56 + j * 0.0);
      ctx.lineTo(0, r * 0.64);
      ctx.lineTo(r * 0.1, r * 0.56);
      ctx.lineTo(r * 0.1, r * 0.6);
      ctx.lineTo(0, r * 0.68);
      ctx.lineTo(-r * 0.1, r * 0.6);
      ctx.closePath();
      ctx.fill();
      ctx.translate(0, r * 0.08);
    }
    ctx.translate(0, -r * 0.16);
    for (let side = -1; side <= 1; side += 2) {
      ctx.fillStyle = '#080302';
      ctx.beginPath();
      ctx.arc(side * r * 0.4, r * 0.6, r * 0.11, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = '#6a3a28';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.fillStyle = '#3a0c08';
      ctx.beginPath();
      ctx.arc(side * r * 0.4, r * 0.6, r * 0.065, 0, TAU);
      ctx.fill();
    }
    for (let i = 0; i < 8; i++) {
      const a = rot + ((i + 0.5) / 8) * TAU;
      artRivet(ctx, Math.cos(a) * r * 0.75, Math.sin(a) * r * 0.75, r * 0.028);
    }
    // turret race: a recessed ring with bolts
    ctx.fillStyle = '#0b0504';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.5, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = '#2e221d';
    ctx.lineWidth = r * 0.05;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.45, 0, TAU);
    ctx.stroke();
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * TAU;
      artRivet(ctx, Math.cos(a) * r * 0.45, Math.sin(a) * r * 0.45, r * 0.016);
    }
    ctx.strokeStyle = 'rgba(255,110,60,0.75)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.5, 0, TAU);
    ctx.stroke();
    // neon edge
    ctx.strokeStyle = '#ff7a4a';
    ctx.lineWidth = 2;
    artPoly(ctx, 8, r, rot, 0, 0);
    ctx.stroke();
  }

  paint_trim(ctx, r) { this.trimArt(ctx, r, '#ff5a36'); }
  paint_trimRage(ctx, r) { this.trimArt(ctx, r, '#ff1f3a'); }

  trimArt(ctx, r, col) {
    ctx.strokeStyle = col;
    ctx.shadowColor = col;
    ctx.shadowBlur = 22;
    ctx.lineWidth = 4;
    for (let pass = 0; pass < 2; pass++) {
      artPoly(ctx, 8, r, Math.PI / 8, 0, 0);
      ctx.stroke();
    }
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.5, 0, TAU);
    ctx.stroke();
  }

  paint_leg(ctx, r) {
    // upper strut
    const gr = ctx.createLinearGradient(0, -r * 0.15, 0, r * 0.15);
    gr.addColorStop(0, '#76625a');
    gr.addColorStop(0.4, '#352a26');
    gr.addColorStop(1, '#0b0807');
    ctx.fillStyle = gr;
    ctx.beginPath();
    ctx.moveTo(-r * 0.1, -r * 0.15);
    ctx.lineTo(r * 0.52, -r * 0.1);
    ctx.lineTo(r * 0.52, r * 0.1);
    ctx.lineTo(-r * 0.1, r * 0.15);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#060202';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    // hydraulic ram
    ctx.fillStyle = '#140907';
    ctx.fillRect(r * 0.02, -r * 0.05, r * 0.28, r * 0.1);
    const rod = ctx.createLinearGradient(0, -r * 0.03, 0, r * 0.03);
    rod.addColorStop(0, '#f0e6dc');
    rod.addColorStop(0.5, '#8a7a70');
    rod.addColorStop(1, '#3a302a');
    ctx.fillStyle = rod;
    ctx.fillRect(r * 0.3, -r * 0.028, r * 0.2, r * 0.056);
    // shin and foot
    ctx.fillStyle = '#262020';
    ctx.beginPath();
    ctx.moveTo(r * 0.56, -r * 0.08);
    ctx.lineTo(r * 0.78, -r * 0.06);
    ctx.lineTo(r * 0.78, r * 0.06);
    ctx.lineTo(r * 0.56, r * 0.08);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#b8a090';
    for (let j = -1; j <= 1; j++) {
      ctx.beginPath();
      ctx.moveTo(r * 0.9, j * r * 0.12 - r * 0.04);
      ctx.lineTo(r * 1.02, j * r * 0.13);
      ctx.lineTo(r * 0.9, j * r * 0.12 + r * 0.04);
      ctx.closePath();
      ctx.fill();
    }
    const fg = ctx.createLinearGradient(r * 0.66, -r * 0.18, r * 0.9, r * 0.18);
    fg.addColorStop(0, '#64524a');
    fg.addColorStop(1, '#141010');
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.moveTo(r * 0.68, -r * 0.18);
    ctx.lineTo(r * 0.86, -r * 0.18);
    ctx.lineTo(r * 0.93, -r * 0.08);
    ctx.lineTo(r * 0.93, r * 0.08);
    ctx.lineTo(r * 0.86, r * 0.18);
    ctx.lineTo(r * 0.68, r * 0.18);
    ctx.lineTo(r * 0.63, 0);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#060202';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    artSeam(ctx, r * 0.72, -r * 0.13, r * 0.72, r * 0.13, 'rgba(255,190,160,0.2)');
    ctx.fillStyle = '#ff8a3d';
    ctx.fillRect(r * 0.8, -r * 0.1, r * 0.03, r * 0.2);
    // knee joint with a status light
    const kg = ctx.createRadialGradient(r * 0.5, -r * 0.05, 0, r * 0.54, 0, r * 0.12);
    kg.addColorStop(0, '#806a60');
    kg.addColorStop(1, '#181210');
    ctx.fillStyle = kg;
    ctx.beginPath();
    ctx.arc(r * 0.54, 0, r * 0.12, 0, TAU);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ff8a3d';
    ctx.shadowColor = '#ff5a36';
    ctx.shadowBlur = 6;
    ctx.beginPath();
    ctx.arc(r * 0.54, 0, r * 0.035, 0, TAU);
    ctx.fill();
    ctx.shadowBlur = 0;
  }

  paint_pod(ctx, r) {
    const w = r * 0.36, h = r * 0.72, x = -w / 2, y = -h / 2;
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(x + 2, y + 3, w, h);
    artBox(ctx, x, y, w, h, r * 0.045, '#0f0908', '#8f6e60', '#2a1f1b');
    for (let m = -1; m <= 1; m++) {
      const cy = m * r * 0.22;
      ctx.fillStyle = '#1c0e0a';
      ctx.beginPath();
      ctx.arc(0, cy, r * 0.09, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#030101';
      ctx.beginPath();
      ctx.arc(0, cy, r * 0.068, 0, TAU);
      ctx.fill();
      const ng = ctx.createRadialGradient(-r * 0.015, cy - r * 0.015, 0, 0, cy, r * 0.045);
      ng.addColorStop(0, '#ffb08a');
      ng.addColorStop(0.4, '#d8401e');
      ng.addColorStop(1, '#4a0e06');
      ctx.fillStyle = ng;
      ctx.beginPath();
      ctx.arc(0, cy, r * 0.045, 0, TAU);
      ctx.fill();
    }
    ctx.strokeStyle = '#ff8a3d';
    ctx.lineWidth = 1.3;
    ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  }

  paint_hatch(ctx, r) {
    const w = r * 0.3, h = r * 0.68, x = -w / 2, y = -h / 2;
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(x + 2, y + 2, w, h);
    artBox(ctx, x, y, w, h, r * 0.03, '#140d0b', '#a88a7c', '#382a25');
    ctx.save();
    ctx.beginPath();
    ctx.rect(x + r * 0.03, y + r * 0.03, w - r * 0.06, r * 0.1);
    ctx.rect(x + r * 0.03, y + h - r * 0.13, w - r * 0.06, r * 0.1);
    ctx.clip();
    ctx.fillStyle = '#9a6a16';
    ctx.fillRect(x, y, w, h);
    artStripes(ctx, x, y, w, h, r * 0.045, '#0c0604');
    ctx.restore();
    artSeam(ctx, x + r * 0.07, 0, x + w - r * 0.07, 0, 'rgba(255,170,130,0.2)');
    artSeam(ctx, x + r * 0.07, -r * 0.1, x + w - r * 0.07, -r * 0.1, 'rgba(255,170,130,0.2)');
    artSeam(ctx, x + r * 0.07, r * 0.1, x + w - r * 0.07, r * 0.1, 'rgba(255,170,130,0.2)');
  }

  paint_turret(ctx, r) {
    // counterweight with vent slats
    artBox(ctx, -r * 0.62, -r * 0.26, r * 0.34, r * 0.52, r * 0.04, '#0f0908', '#8f6e60', '#2a1f1b');
    ctx.fillStyle = '#070302';
    for (let j = 0; j < 4; j++) ctx.fillRect(-r * 0.56 + j * r * 0.065, -r * 0.18, r * 0.03, r * 0.36);
    // barrels under the mantlet
    for (let side = -1; side <= 1; side += 2) {
      const yc = side * r * 0.11;
      const bg = ctx.createLinearGradient(0, yc - r * 0.06, 0, yc + r * 0.06);
      bg.addColorStop(0, '#15100e');
      bg.addColorStop(0.3, '#b09a90');
      bg.addColorStop(0.6, '#3a2e2a');
      bg.addColorStop(1, '#070505');
      ctx.fillStyle = bg;
      ctx.fillRect(r * 0.5, yc - r * 0.06, r * 0.62, r * 0.12);
      ctx.fillStyle = 'rgba(0,0,0,0.6)';
      for (let j = 0; j < 5; j++) {
        ctx.beginPath();
        ctx.arc(r * (0.7 + j * 0.07), yc, r * 0.018, 0, TAU);
        ctx.fill();
      }
      artBox(ctx, r * 1.06, yc - r * 0.085, r * 0.2, r * 0.17, r * 0.025, '#0f0908', '#a88a7c', '#352823');
      ctx.fillStyle = '#070302';
      ctx.fillRect(r * 1.11, yc - r * 0.06, r * 0.025, r * 0.12);
      ctx.fillRect(r * 1.18, yc - r * 0.06, r * 0.025, r * 0.12);
    }
    // dome
    const dg = ctx.createRadialGradient(0, 0, r * 0.05, 0, 0, r * 0.42);
    dg.addColorStop(0, '#54433c');
    dg.addColorStop(0.7, '#281d19');
    dg.addColorStop(1, '#110c0a');
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.beginPath();
    ctx.arc(2, 3, r * 0.43, 0, TAU);
    ctx.fill();
    ctx.fillStyle = dg;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.42, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = '#060202';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,170,130,0.14)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.35, 0, TAU);
    ctx.stroke();
    // commander hatch
    ctx.fillStyle = '#1a1311';
    ctx.beginPath();
    ctx.arc(-r * 0.15, 0, r * 0.13, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.7)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * TAU + 0.4;
      artRivet(ctx, -r * 0.15 + Math.cos(a) * r * 0.09, Math.sin(a) * r * 0.09, r * 0.018);
    }
    // cheek armour and a sensor cluster
    ctx.strokeStyle = 'rgba(0,0,0,0.6)';
    ctx.lineWidth = 1.4;
    for (let side = -1; side <= 1; side += 2) {
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.42, side * 0.9, side * 1.9, side < 0);
      ctx.lineTo(Math.cos(side * 1.9) * r * 0.3, Math.sin(side * 1.9) * r * 0.3);
      ctx.arc(0, 0, r * 0.3, side * 1.9, side * 0.9, side > 0);
      ctx.closePath();
      ctx.fillStyle = '#3a2d28';
      ctx.fill();
      ctx.stroke();
    }
    for (let j = 0; j < 3; j++) {
      const lx = -r * 0.02 + j * r * 0.075, ly = -r * 0.26 + Math.abs(j - 1) * r * 0.03;
      ctx.fillStyle = '#050303';
      ctx.beginPath();
      ctx.arc(lx, ly, r * 0.03, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = '#ff8a3d';
      ctx.lineWidth = 0.8;
      ctx.stroke();
    }
    // visor slit the scanner eye runs along
    ctx.strokeStyle = '#050101';
    ctx.lineWidth = r * 0.085;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.27, -0.6, 0.6);
    ctx.stroke();
    ctx.strokeStyle = '#4a0a08';
    ctx.lineWidth = r * 0.025;
    ctx.stroke();
    // mantlet
    artBox(ctx, r * 0.38, -r * 0.25, r * 0.22, r * 0.5, r * 0.04, '#0f0908', '#a08072', '#2e2320');
    ctx.fillStyle = '#ff8a3d';
    ctx.fillRect(r * 0.47, -r * 0.2, r * 0.05, r * 0.03);
    ctx.fillRect(r * 0.47, r * 0.17, r * 0.05, r * 0.03);
    // neon ring
    ctx.strokeStyle = '#ff5a36';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.42, 0, TAU);
    ctx.stroke();
  }

  paint_cone(ctx, r) {
    const gr = ctx.createRadialGradient(0, 0, 0, 0, 0, r * 1.25);
    gr.addColorStop(0, 'rgba(255,70,60,0.75)');
    gr.addColorStop(0.35, 'rgba(255,40,40,0.3)');
    gr.addColorStop(1, 'rgba(255,30,30,0)');
    ctx.fillStyle = gr;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, r * 1.25, -0.38, 0.38);
    ctx.closePath();
    ctx.fill();
  }

  paint_cracks(ctx, r) {
    ctx.save();
    artPoly(ctx, 8, r * 0.84, Math.PI / 8, 0, 0);
    ctx.clip();
    this.sparkPts = artCracks(ctx, 11, 7, r * 0.84, '#ff8a3d', r * 0.8);
    ctx.restore();
  }

  draw(ctx, g) {
    const e = this.e, t = g.time, r = e.r;
    const k = this.introAlpha();
    const dt = this.artStep(g);
    const rage = this.phase === 2, stunned = e.vulnerable > 0;
    const hurt = U.clamp((0.8 - this.hpFrac()) / 0.5, 0, 1);
    this.podOpen = U.damp(this.podOpen, this.co && this.last === 'missiles' ? 1 : 0, 9, dt);
    const speed = Math.hypot(e.vx, e.vy), lift = this.lift;
    const s = (1 + lift * 0.18) * (0.55 + 0.45 * k);

    // lifting for a slam, the shadow falls further away and fades
    this.drawShadow(ctx, e.x + 6 + lift * r * 0.3, e.y + r * 0.42 + lift * r * 0.45, r * 3 * (1 - 0.2 * lift) * s, r * 2 * (1 - 0.2 * lift) * s, k * (0.85 - 0.4 * lift));

    const hull = BossArt.get(this, 'hull', r * 2.1, r * 2.1, r * 1.05, r * 1.05);
    const leg = BossArt.get(this, 'leg', r * 1.18, r * 0.52, r * 0.14, r * 0.26);
    ctx.save();
    ctx.translate(e.x, e.y);
    ctx.scale(s, s);

    // a charge leaves heat ghosts behind
    if (speed > 400) {
      for (let j = 2; j >= 1; j--) {
        ctx.globalAlpha = (0.2 / j) * k;
        BossArt.blit(ctx, hull, -e.vx * 0.028 * j, -e.vy * 0.028 * j, 1);
      }
    }
    ctx.globalAlpha = k;
    // legs step in diagonal pairs while walking and tuck in for a slam
    const walk = speed > 10 && speed < 400;
    for (let i = 0; i < 4; i++) {
      const a = Math.PI / 4 + (i * Math.PI) / 2;
      const step = walk ? Math.sin(t * 7 + (i & 1) * Math.PI) : 0;
      const len = (1 + 0.07 * step + 0.015 * Math.sin(t * 2 + i)) * (1 - 0.22 * lift);
      BossArt.blitRot(ctx, leg, Math.cos(a) * r * 0.56, Math.sin(a) * r * 0.56, a + step * 0.13, len, 1);
    }
    ctx.globalCompositeOperation = 'lighter';
    if (lift > 0) {
      const jet = Glow.get('#ffb627');
      ctx.globalAlpha = k * lift;
      for (let i = 0; i < 4; i++) {
        const a = Math.PI / 4 + (i * Math.PI) / 2, js = r * (0.35 + 0.5 * lift);
        ctx.drawImage(jet, Math.cos(a) * r * 0.62 - js / 2, Math.sin(a) * r * 0.62 - js / 2, js, js);
      }
    }
    if (speed > 400) {
      const ma = Math.atan2(e.vy, e.vx);
      ctx.globalAlpha = k * (0.7 + 0.3 * bossNoise(t * 31));
      BossArt.streak(ctx, Glow.get('#ffb627'), -Math.cos(ma) * r * 1.05, -Math.sin(ma) * r * 1.05, ma, r * 1.3, r * 0.75);
    }
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = k;
    BossArt.blit(ctx, hull, 0, 0, 1);
    if (hurt > 0) {
      const cr = BossArt.get(this, 'cracks', r * 1.8, r * 1.8, r * 0.9, r * 0.9);
      ctx.globalAlpha = k * hurt;
      BossArt.blit(ctx, cr, 0, 0, 1);
    }

    ctx.globalCompositeOperation = 'lighter';
    // vents run hotter while it works and once it is angry
    ctx.globalAlpha = k * U.clamp(0.3 + 0.15 * Math.sin(t * 3) + (rage ? 0.35 : 0) + (this.co ? 0.15 : 0), 0, 1);
    ctx.drawImage(Glow.get('#ff5a36'), -r * 0.38, -r * 0.8, r * 0.76, r * 0.34);
    const trim = rage ? BossArt.get(this, 'trimRage', r * 2.5, r * 2.5, r * 1.25, r * 1.25) : BossArt.get(this, 'trim', r * 2.5, r * 2.5, r * 1.25, r * 1.25);
    let ta = rage ? 0.6 + 0.3 * Math.sin(t * 9) : 0.42 + 0.14 * Math.sin(t * 2.5);
    if (stunned) ta *= bossNoise(Math.floor(t * 24)) > 0.45 ? 0.12 : 0.55;
    ctx.globalAlpha = k * ta;
    BossArt.blit(ctx, trim, 0, 0, 1);
    // sparks from the cracks once it is torn up
    if (hurt > 0.3 && this.sparkPts) {
      const pts = this.sparkPts, n = pts.length >> 1, spark = Glow.get('#ffe23d');
      for (let j = 0; j < 2; j++) {
        const f = Math.floor(t * 11) + j * 17;
        if (bossNoise(f) > (rage ? 0.35 : 0.7)) {
          const q = Math.floor(bossNoise(f + 0.5) * n) * 2, ss = r * (0.2 + 0.25 * bossNoise(f + 0.25));
          ctx.globalAlpha = k * hurt;
          ctx.drawImage(spark, pts[q] - ss / 2, pts[q + 1] - ss / 2, ss, ss);
        }
      }
    }

    // beacons: amber idle blink, red sweeping lights on lockdown
    const cone = rage ? BossArt.get(this, 'cone', r * 1.3, r * 1.1, r * 0.05, r * 0.55) : null;
    for (let side = -1; side <= 1; side += 2) {
      const bx = side * r * 0.4, by = r * 0.6;
      if (cone) {
        const ca = t * 7 * side + side;
        ctx.globalAlpha = k * 0.55;
        BossArt.blitRot(ctx, cone, bx, by, ca, 1, 1);
        BossArt.blitRot(ctx, cone, bx, by, ca + Math.PI, 1, 1);
        ctx.globalAlpha = k;
        ctx.drawImage(Glow.get('#ff2a2a'), bx - r * 0.22, by - r * 0.22, r * 0.44, r * 0.44);
      } else {
        ctx.globalAlpha = k * (0.2 + 0.6 * Math.max(0, Math.sin(t * 2.4 + side)));
        ctx.drawImage(Glow.get('#ffb627'), bx - r * 0.14, by - r * 0.14, r * 0.28, r * 0.28);
      }
    }

    // pods: hatches slide aside for a salvo and the warheads light up
    ctx.globalCompositeOperation = 'source-over';
    const pod = BossArt.get(this, 'pod', r * 0.46, r * 0.82, r * 0.23, r * 0.41);
    const hatch = BossArt.get(this, 'hatch', r * 0.36, r * 0.74, r * 0.18, r * 0.37);
    const open = this.podOpen;
    for (let side = -1; side <= 1; side += 2) {
      const px = side * r * 0.62, py = -r * 0.24;
      ctx.globalAlpha = k;
      BossArt.blit(ctx, pod, px, py, 1);
      if (open > 0.05) {
        ctx.globalCompositeOperation = 'lighter';
        const war = Glow.get('#ff8a3d');
        for (let m = -1; m <= 1; m++) {
          ctx.globalAlpha = k * open * (0.55 + 0.45 * bossNoise(t * 30 + m * 3 + side));
          ctx.drawImage(war, px - r * 0.17, py + m * r * 0.22 - r * 0.17, r * 0.34, r * 0.34);
        }
        ctx.globalCompositeOperation = 'source-over';
        ctx.globalAlpha = k;
      }
      BossArt.blit(ctx, hatch, px + side * open * r * 0.3, py, 1);
    }

    // beams leave through emitters in the hull ring
    ctx.globalCompositeOperation = 'lighter';
    const hl = Hazards.list;
    let lasing = 0;
    for (let i = 0; i < hl.length; i++) {
      const h = hl[i];
      if (h.kind !== 'beam' || h.owner !== e) continue;
      const warm = h.t < h.warm ? h.t / h.warm : 1;
      lasing = Math.max(lasing, warm);
      const es = r * (0.3 + 0.35 * warm);
      ctx.globalAlpha = k * (0.45 + 0.55 * warm);
      ctx.drawImage(Glow.get('#ff2a55'), Math.cos(h.angle) * r * 0.5 - es / 2, Math.sin(h.angle) * r * 0.5 - es / 2, es, es);
    }
    if (lasing > 0) {
      ctx.globalAlpha = k * lasing * (0.6 + 0.3 * Math.sin(t * 30));
      ctx.strokeStyle = '#ff2a55';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.5, 0, TAU);
      ctx.stroke();
    }

    // turret tracks the player; its scanner eye sweeps the visor
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = k;
    const tur = BossArt.get(this, 'turret', r * 1.94, r * 1.0, r * 0.64, r * 0.5);
    BossArt.blitRot(ctx, tur, 0, 0, e.turret, 1, 1);
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = k * 0.22;
    ctx.drawImage(Glow.get('#ffffff'), -r * 0.32, -r * 0.33, r * 0.32, r * 0.32);
    const eyeOn = stunned ? (bossNoise(Math.floor(t * 18) + 3) > 0.6 ? 0.5 : 0.08) : 1;
    const red = Glow.get('#ff2a2a');
    ctx.globalAlpha = k * eyeOn * 0.35;
    ctx.drawImage(red, Math.cos(e.turret) * r * 0.27 - r * 0.3, Math.sin(e.turret) * r * 0.27 - r * 0.3, r * 0.6, r * 0.6);
    const ea = e.turret + Math.sin(t * (rage ? 7 : 3.2)) * 0.5, es = r * (rage ? 0.46 : 0.34);
    ctx.globalAlpha = k * eyeOn;
    ctx.drawImage(red, Math.cos(ea) * r * 0.27 - es / 2, Math.sin(ea) * r * 0.27 - es / 2, es, es);
    if (stunned) {
      const spark = Glow.get('#ffe23d');
      for (let j = 0; j < 2; j++) {
        const f = Math.floor(t * 16) + j * 5;
        if (bossNoise(f) < 0.5) continue;
        const ss = r * 0.3;
        ctx.globalAlpha = 1;
        ctx.drawImage(spark, (bossNoise(f + 0.3) * 2 - 1) * r * 0.75 - ss / 2, (bossNoise(f + 0.6) * 2 - 1) * r * 0.75 - ss / 2, ss, ss);
      }
    }
    ctx.restore();

    if (stunned) {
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

  // ---- art: chitin cells with an eye each around one great eye; drones orbit and cables writhe behind

  paint_cell(ctx, r) {
    const R = r * 0.38;
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    artPoly(ctx, 6, R, 0, 2, 3);
    ctx.fill();
    artBevel(ctx, 6, R, R * 0.8, 0, '#03100a', '#5a9e3e');
    const gr = ctx.createRadialGradient(-R * 0.2, -R * 0.25, 0, 0, 0, R * 0.8);
    gr.addColorStop(0, '#27501c');
    gr.addColorStop(1, '#0a1807');
    ctx.fillStyle = gr;
    artPoly(ctx, 6, R * 0.8, 0, 0, 0);
    ctx.fill();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU + Math.PI / 6;
      artSeam(ctx, Math.cos(a) * R * 0.5, Math.sin(a) * R * 0.5, Math.cos(a) * R * 0.74, Math.sin(a) * R * 0.74, 'rgba(160,255,120,0.14)');
    }
    // eye socket, its far wall catches the light
    const sg = ctx.createRadialGradient(0, 0, 0, 0, 0, R * 0.46);
    sg.addColorStop(0, '#061a04');
    sg.addColorStop(0.75, '#010400');
    sg.addColorStop(1, '#000000');
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.arc(0, 0, R * 0.46, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = 'rgba(125,255,90,0.3)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(0, 0, R * 0.42, -0.3, 1.9);
    ctx.stroke();
    ctx.strokeStyle = '#7dff5a';
    ctx.lineWidth = 1.4;
    artPoly(ctx, 6, R * 0.97, 0, 0, 0);
    ctx.stroke();
  }

  paint_cellRim(ctx, r) {
    ctx.strokeStyle = '#c8ff8a';
    ctx.shadowColor = '#7dff5a';
    ctx.shadowBlur = 16;
    ctx.lineWidth = 3;
    artPoly(ctx, 6, r * 0.37, 0, 0, 0);
    ctx.stroke();
    ctx.stroke();
  }

  paint_core(ctx, r) {
    const R = r * 0.47;
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    artPoly(ctx, 6, R, 0, 2, 3);
    ctx.fill();
    artBevel(ctx, 6, R, R * 0.84, 0, '#03100a', '#6aae4a');
    ctx.fillStyle = '#10240b';
    artPoly(ctx, 6, R * 0.84, 0, 0, 0);
    ctx.fill();
    // the chamber the great eye sits in, lined with small nodes
    const cg = ctx.createRadialGradient(0, 0, R * 0.5, 0, 0, R * 0.76);
    cg.addColorStop(0, '#020600');
    cg.addColorStop(1, '#0c1e08');
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.arc(0, 0, R * 0.76, 0, TAU);
    ctx.fill();
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU;
      ctx.fillStyle = i % 2 ? '#2a5a18' : '#4e9a2a';
      ctx.beginPath();
      ctx.arc(Math.cos(a) * R * 0.8, Math.sin(a) * R * 0.8, R * 0.05, 0, TAU);
      ctx.fill();
    }
    ctx.strokeStyle = '#7dff5a';
    ctx.lineWidth = 1.6;
    artPoly(ctx, 6, R * 0.97, 0, 0, 0);
    ctx.stroke();
  }

  paint_sclera(ctx, r) {
    const R = r * 0.3;
    const gr = ctx.createRadialGradient(-R * 0.25, -R * 0.25, 0, 0, 0, R);
    gr.addColorStop(0, '#f6ffe0');
    gr.addColorStop(0.4, '#c6ff8a');
    gr.addColorStop(0.75, '#5fcf2a');
    gr.addColorStop(1, '#123a08');
    ctx.fillStyle = gr;
    ctx.beginPath();
    ctx.arc(0, 0, R, 0, TAU);
    ctx.fill();
    const rng = makeRng(5);
    ctx.strokeStyle = 'rgba(30,80,8,0.55)';
    ctx.lineWidth = 0.8;
    for (let i = 0; i < 9; i++) {
      let a = rng.next() * TAU, d = R * 0.97;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * d, Math.sin(a) * d);
      for (let s = 0; s < 3; s++) {
        a += (rng.next() - 0.5) * 0.5;
        d -= R * 0.13;
        ctx.lineTo(Math.cos(a) * d, Math.sin(a) * d);
      }
      ctx.stroke();
    }
    const sh = ctx.createRadialGradient(0, 0, R * 0.6, 0, 0, R);
    sh.addColorStop(0, 'rgba(0,0,0,0)');
    sh.addColorStop(1, 'rgba(0,10,0,0.6)');
    ctx.fillStyle = sh;
    ctx.beginPath();
    ctx.arc(0, 0, R, 0, TAU);
    ctx.fill();
  }

  paint_iris(ctx, r) {
    const R = r * 0.16;
    const gr = ctx.createRadialGradient(0, 0, 0, 0, 0, R);
    gr.addColorStop(0, '#fff27a');
    gr.addColorStop(0.35, '#c8ff2a');
    gr.addColorStop(0.85, '#3f8a0a');
    gr.addColorStop(1, '#0a2002');
    ctx.fillStyle = gr;
    ctx.beginPath();
    ctx.arc(0, 0, R, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = 'rgba(10,40,0,0.4)';
    ctx.lineWidth = 0.6;
    ctx.beginPath();
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * TAU;
      ctx.moveTo(Math.cos(a) * R * 0.3, Math.sin(a) * R * 0.3);
      ctx.lineTo(Math.cos(a) * R * 0.92, Math.sin(a) * R * 0.92);
    }
    ctx.stroke();
    ctx.strokeStyle = '#061400';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(0, 0, R, 0, TAU);
    ctx.stroke();
  }

  // 24 headings times two wing frames, each drone on its own glow
  paint_drones(ctx, r) {
    const w = BossArt.atlasPx(r * 0.6) / BOSS_ART_SS;
    for (let row = 0; row < 2; row++) {
      for (let c = 0; c < 24; c++) {
        ctx.save();
        ctx.translate((c + 0.5) * w, (row + 0.5) * w);
        const gg = ctx.createRadialGradient(0, 0, 0, 0, 0, w * 0.5);
        gg.addColorStop(0, 'rgba(220,255,170,0.55)');
        gg.addColorStop(0.35, 'rgba(125,255,90,0.22)');
        gg.addColorStop(1, 'rgba(125,255,90,0)');
        ctx.fillStyle = gg;
        ctx.fillRect(-w / 2, -w / 2, w, w);
        ctx.rotate((c / 24) * TAU);
        this.droneArt(ctx, r, row ? 2.6 : 1.9);
        ctx.restore();
      }
    }
  }

  droneArt(ctx, r, wing) {
    const u = r * 0.1;
    ctx.fillStyle = 'rgba(210,255,190,0.35)';
    ctx.strokeStyle = 'rgba(220,255,200,0.75)';
    ctx.lineWidth = 0.6;
    for (let side = -1; side <= 1; side += 2) {
      const a = side * wing;
      ctx.beginPath();
      ctx.ellipse(Math.cos(a) * u * 1.3, Math.sin(a) * u * 1.3, u * 1.5, u * 0.5, a, 0, TAU);
      ctx.fill();
      ctx.stroke();
    }
    const ag = ctx.createLinearGradient(0, -u, 0, u);
    ag.addColorStop(0, '#3c7a24');
    ag.addColorStop(1, '#061204');
    ctx.fillStyle = ag;
    ctx.beginPath();
    ctx.ellipse(-u * 1.2, 0, u * 1.3, u * 0.8, 0, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = '#9dff3d';
    ctx.lineWidth = 0.7;
    for (let j = 0; j < 2; j++) {
      ctx.beginPath();
      ctx.arc(-u * (0.8 + j * 0.7), 0, u * 0.7, -1, 1);
      ctx.stroke();
    }
    ctx.fillStyle = '#16300e';
    ctx.beginPath();
    ctx.arc(0, 0, u * 0.7, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#0c1c08';
    ctx.beginPath();
    ctx.arc(u * 0.95, 0, u * 0.55, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#e4ff7a';
    for (let side = -1; side <= 1; side += 2) {
      ctx.beginPath();
      ctx.arc(u * 1.15, side * u * 0.3, u * 0.2, 0, TAU);
      ctx.fill();
    }
  }

  paint_lattice(ctx, r) {
    const R = r * 1.38, cell = r * 0.2, h = Math.sqrt(3) * cell;
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, R, 0, TAU);
    ctx.clip();
    ctx.strokeStyle = '#8dff6a';
    ctx.lineWidth = 1.2;
    let col = 0;
    for (let cx = -R - cell; cx <= R + cell; cx += 1.5 * cell, col++) {
      for (let cy = -R - h + (col % 2 ? h / 2 : 0); cy <= R + h; cy += h) {
        const d = Math.min(1, Math.hypot(cx, cy) / R);
        ctx.globalAlpha = 0.12 + 0.8 * d * d * d;
        artPoly(ctx, 6, cell * 0.9, 0, cx, cy);
        ctx.stroke();
      }
    }
    ctx.restore();
    ctx.strokeStyle = '#c8ffb0';
    ctx.shadowColor = '#7dff5a';
    ctx.shadowBlur = 16;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, R, 0, TAU);
    ctx.stroke();
  }

  paint_spike(ctx, r) {
    const gr = ctx.createLinearGradient(0, 0, r * 0.52, 0);
    gr.addColorStop(0, '#0a1a06');
    gr.addColorStop(0.55, '#3a7a22');
    gr.addColorStop(1, '#eaffa0');
    ctx.fillStyle = gr;
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.08);
    ctx.quadraticCurveTo(r * 0.3, -r * 0.05, r * 0.52, 0);
    ctx.quadraticCurveTo(r * 0.3, r * 0.05, 0, r * 0.08);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(200,255,150,0.55)';
    ctx.lineWidth = 0.8;
    ctx.stroke();
  }

  draw(ctx, g) {
    const e = this.e, t = g.time, r = e.r, p = g.player;
    this.drawMarker(ctx, t, '#7dff5a');
    const alpha = this.introAlpha() * (1 - this.hidden);
    if (alpha <= 0.02) return;
    const hot = this.phase === 2;
    const lit = hot ? '#d4ff3a' : '#7dff5a';
    // teleporting scatters the cells and drones outward while they fade
    const spread = 1 + this.hidden * 1.3;
    const la = Math.atan2(p.y - e.y, p.x - e.x);
    const look = Math.min(1, Math.hypot(p.x - e.x, p.y - e.y) / 300);
    const ring = t * (hot ? 0.32 : 0.2);

    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = alpha * (hot ? 0.55 : 0.42);
    ctx.drawImage(Glow.soft(lit), e.x - r * 1.8, e.y - r * 1.8, r * 3.6, r * 3.6);
    // the pylons feed the shield along visible lines
    if (this.shielded) {
      ctx.globalAlpha = 0.35;
      ctx.strokeStyle = '#7dff5a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i < this.pylons.length; i++) {
        const q = this.pylons[i];
        if (q.dead) continue;
        ctx.moveTo(q.x, q.y);
        ctx.lineTo(e.x, e.y);
      }
      ctx.stroke();
      const pulse = Glow.get('#b8ff9a');
      ctx.globalAlpha = 0.9;
      for (let i = 0; i < this.pylons.length; i++) {
        const q = this.pylons[i];
        if (q.dead) continue;
        for (let j = 0; j < 2; j++) {
          const f = (t * 1.1 + j * 0.5 + i * 0.17) % 1;
          ctx.drawImage(pulse, q.x + (e.x - q.x) * f - 9, q.y + (e.y - q.y) * f - 9, 18, 18);
        }
      }
    }
    ctx.globalCompositeOperation = 'source-over';
    this.drawShadow(ctx, e.x + 6, e.y + r * 0.35, r * 2.7 * spread, r * 2.2 * spread, alpha * 0.7);

    ctx.save();
    ctx.translate(e.x, e.y);
    ctx.rotate(ring);
    // cables writhe out from behind the cells
    ctx.beginPath();
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * TAU, c = Math.cos(a), s = Math.sin(a);
      const r0 = r * 0.8 * spread, r1 = r * (1.42 + 0.08 * Math.sin(t * 1.9 + k)) * spread, rm = (r0 + r1) / 2;
      const w = Math.sin(t * 2.3 + k * 1.7) * r * 0.24, w2 = Math.sin(t * 1.7 + k * 2.3) * r * 0.16;
      ctx.moveTo(c * r0, s * r0);
      ctx.quadraticCurveTo(c * rm - s * w, s * rm + c * w, c * r1 - s * w2, s * r1 + c * w2);
    }
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = '#061404';
    ctx.lineWidth = 9;
    ctx.stroke();
    ctx.strokeStyle = '#2d5e1a';
    ctx.lineWidth = 4.5;
    ctx.stroke();
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = lit;
    ctx.globalAlpha = alpha * 0.5;
    ctx.lineWidth = 1.3;
    ctx.stroke();
    const tip = Glow.get(lit);
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * TAU, r1 = r * (1.42 + 0.08 * Math.sin(t * 1.9 + k)) * spread, w2 = Math.sin(t * 1.7 + k * 2.3) * r * 0.16;
      const x = Math.cos(a) * r1 - Math.sin(a) * w2, y = Math.sin(a) * r1 + Math.cos(a) * w2;
      ctx.globalAlpha = alpha * (0.6 + 0.4 * Math.sin(t * 4 + k * 2));
      ctx.drawImage(tip, x - r * 0.14, y - r * 0.14, r * 0.28, r * 0.28);
    }
    // neural links between the cells pulse with its thoughts
    ctx.globalAlpha = alpha * (0.4 + 0.25 * Math.sin(t * (hot ? 9 : 5)));
    ctx.strokeStyle = lit;
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * TAU, b = ((k + 1) / 6) * TAU, d = r * 0.6 * spread;
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * d, Math.sin(a) * d);
      ctx.lineTo(Math.cos(b) * d, Math.sin(b) * d);
    }
    ctx.stroke();
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = alpha;
    // overloaded, thorns push out between the cells
    if (hot) {
      const sp = BossArt.get(this, 'spike', r * 0.56, r * 0.2, r * 0.02, r * 0.1);
      for (let k = 0; k < 6; k++) {
        const a = ((k + 0.5) / 6) * TAU, d = r * 0.62 * spread;
        BossArt.blitRot(ctx, sp, Math.cos(a) * d, Math.sin(a) * d, a, 0.85 + 0.2 * Math.sin(t * 6 + k), 1);
      }
    }
    const cell = BossArt.get(this, 'cell', r * 0.9, r * 0.9, r * 0.45, r * 0.45);
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * TAU, d = r * 0.6 * spread;
      BossArt.blit(ctx, cell, Math.cos(a) * d, Math.sin(a) * d, 1 + 0.06 * Math.sin(t * 3 + k));
    }
    // a wave of light runs round the cells
    ctx.globalCompositeOperation = 'lighter';
    const rim = BossArt.get(this, 'cellRim', r, r, r / 2, r / 2);
    for (let k = 0; k < 6; k++) {
      const w = Math.sin(t * (hot ? 5 : 3) - k * 1.05);
      if (w < 0.3) continue;
      const a = (k / 6) * TAU, d = r * 0.6 * spread;
      ctx.globalAlpha = alpha * w * w * w * (hot ? 1 : 0.8);
      BossArt.blit(ctx, rim, Math.cos(a) * d, Math.sin(a) * d, 1 + 0.06 * Math.sin(t * 3 + k));
    }
    // every cell watches the player; the hive loses eyes as it takes damage, and they blink now and then
    const closed = Math.floor((1 - this.hpFrac()) * 4.5);
    const pa = la - ring, px = Math.cos(pa) * r * 0.05 * look, py = Math.sin(pa) * r * 0.05 * look;
    const iris = Glow.get(hot ? '#e8ff5a' : '#b8ff5a');
    for (let k = 0; k < 6; k++) {
      if ((k * 5 + 2) % 6 < closed || bossNoise(Math.floor(t * 8) + k * 3.1) > 0.97) continue;
      const a = (k / 6) * TAU, d = r * 0.6 * spread;
      ctx.globalAlpha = alpha * (0.8 + 0.2 * Math.sin(t * 4 + k));
      ctx.drawImage(iris, Math.cos(a) * d - r * 0.17, Math.sin(a) * d - r * 0.17, r * 0.34, r * 0.34);
    }
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = alpha;
    ctx.fillStyle = '#021000';
    ctx.beginPath();
    for (let k = 0; k < 6; k++) {
      if ((k * 5 + 2) % 6 < closed || bossNoise(Math.floor(t * 8) + k * 3.1) > 0.97) continue;
      const a = (k / 6) * TAU, d = r * 0.6 * spread, x = Math.cos(a) * d + px, y = Math.sin(a) * d + py;
      ctx.moveTo(x + r * 0.05, y);
      ctx.arc(x, y, r * 0.05, 0, TAU);
    }
    ctx.fill();
    ctx.rotate(-ring);

    // the great eye in its chamber
    const core = BossArt.get(this, 'core', r * 1.1, r * 1.1, r * 0.55, r * 0.55);
    const cp = 1 + 0.035 * Math.sin(t * (hot ? 7 : 4));
    BossArt.blitRot(ctx, core, 0, 0, -ring * 0.5, cp, cp);
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = alpha * (0.5 + 0.25 * Math.sin(t * 5));
    ctx.drawImage(Glow.get(hot ? '#e8ff7a' : '#d4ff7a'), -r * 0.55, -r * 0.55, r * 1.1, r * 1.1);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = alpha;
    const bt = (t + 1.7) % 4.3, lid = Math.max(0.08, bt < 0.18 ? Math.abs(bt - 0.09) / 0.09 : 1);
    const scl = BossArt.get(this, 'sclera', r * 0.62, r * 0.62, r * 0.31, r * 0.31);
    ctx.drawImage(scl.c, -scl.ox, -scl.oy * lid, scl.w, scl.h * lid);
    const ir = BossArt.get(this, 'iris', r * 0.36, r * 0.36, r * 0.18, r * 0.18);
    const ix = Math.cos(la) * r * 0.1 * look, iy = Math.sin(la) * r * 0.1 * look * lid;
    ctx.drawImage(ir.c, ix - ir.ox, iy - ir.oy * lid, ir.w, ir.h * lid);
    // the slit pupil opens wide when the shield breaks
    const dil = e.vulnerable > 0 ? 3.2 : hot ? 1.7 : 1;
    ctx.fillStyle = '#000000';
    ctx.beginPath();
    ctx.ellipse(ix, iy, r * 0.026 * dil, r * 0.12 * lid, 0, 0, TAU);
    ctx.fill();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = alpha * 0.7 * lid;
    ctx.drawImage(Glow.get('#ffffff'), -r * 0.2, -r * 0.2, r * 0.16, r * 0.16);

    // drones on their orbit, wings a blur
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = alpha;
    const drones = BossArt.atlas(this, 'drones', r * 0.6, 24, 2), orbit = t * (hot ? 1.25 : 0.8), flap = Math.floor(t * 38);
    for (let k = 0; k < 10; k++) {
      const a = orbit + (k / 10) * TAU, rr = r * (1.5 + 0.08 * Math.sin(t * 3 + k)) * spread;
      BossArt.frame(ctx, drones, r * 0.6, 24, (flap + k) & 1, a + Math.PI / 2 + Math.sin(t * 5 + k) * 0.25, Math.cos(a) * rr, Math.sin(a) * rr);
    }

    if (this.shielded) {
      const lat = BossArt.get(this, 'lattice', r * 2.9, r * 2.9, r * 1.45, r * 1.45);
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.5 + 0.15 * Math.sin(t * 8);
      BossArt.blitRot(ctx, lat, 0, 0, t * 0.25, 1, 1);
      ctx.globalAlpha = 0.9;
      ctx.strokeStyle = '#b8ff9a';
      ctx.lineWidth = 3;
      ctx.setLineDash(BOSS_SHIELD_DASH);
      ctx.lineDashOffset = -t * 40;
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.35, 0, TAU);
      ctx.stroke();
      ctx.setLineDash(BOSS_NO_DASH);
      ctx.lineDashOffset = 0;
    }
    ctx.restore();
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

  // ---- art: a cloaked figure over an open abyss, facing the player. it splits into colour ghosts,
  // breaks into drifting bands in phase 2 and shows the void in its chest in phase 3

  // cloak, blade arms and hood as one outline, facing +x
  figurePath(ctx, r) {
    ctx.beginPath();
    ctx.moveTo(r * 0.15, -r * 0.55);
    ctx.quadraticCurveTo(r * 0.05, -r * 0.98, -r * 0.25, -r * 0.95);
    ctx.lineTo(-r * 1.12, -r * 0.74);
    ctx.lineTo(-r * 0.86, -r * 0.52);
    ctx.lineTo(-r * 1.26, -r * 0.36);
    ctx.lineTo(-r * 0.9, -r * 0.18);
    ctx.lineTo(-r * 1.32, 0);
    ctx.lineTo(-r * 0.9, r * 0.18);
    ctx.lineTo(-r * 1.26, r * 0.36);
    ctx.lineTo(-r * 0.86, r * 0.52);
    ctx.lineTo(-r * 1.12, r * 0.74);
    ctx.lineTo(-r * 0.25, r * 0.95);
    ctx.quadraticCurveTo(r * 0.05, r * 0.98, r * 0.15, r * 0.55);
    ctx.closePath();
    for (let side = -1; side <= 1; side += 2) {
      ctx.moveTo(-r * 0.1, side * r * 0.72);
      ctx.lineTo(r * 0.78, side * r * 0.95);
      ctx.lineTo(r * 1.78, side * r * 0.6);
      ctx.lineTo(r * 0.8, side * r * 1.12);
      ctx.lineTo(-r * 0.05, side * r * 0.95);
      ctx.closePath();
    }
    ctx.moveTo(r * 0.72, 0);
    ctx.arc(r * 0.3, 0, r * 0.42, 0, TAU);
  }

  paint_body(ctx, r) {
    const gr = ctx.createRadialGradient(-r * 0.2, -r * 0.2, 0, 0, 0, r * 1.3);
    gr.addColorStop(0, '#24102e');
    gr.addColorStop(1, '#040006');
    ctx.fillStyle = gr;
    this.figurePath(ctx, r);
    ctx.fill('nonzero');
    // cloak folds
    ctx.strokeStyle = 'rgba(120,60,160,0.45)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let q = -1; q <= 1; q++) {
      ctx.moveTo(-r * 0.2, q * r * 0.5);
      ctx.quadraticCurveTo(-r * 0.6, q * r * 0.45, -r * 0.95, q * r * 0.62);
    }
    ctx.stroke();
    ctx.strokeStyle = '#f4f4ff';
    ctx.lineWidth = 1.6;
    this.figurePath(ctx, r);
    ctx.stroke();
    // hood and the white mask on its front
    ctx.fillStyle = '#0a0010';
    ctx.beginPath();
    ctx.arc(r * 0.3, 0, r * 0.42, 0, TAU);
    ctx.fill();
    ctx.stroke();
    ctx.save();
    ctx.beginPath();
    ctx.arc(r * 0.3, 0, r * 0.4, 0, TAU);
    ctx.clip();
    const mg = ctx.createLinearGradient(r * 0.3, -r * 0.3, r * 0.72, r * 0.3);
    mg.addColorStop(0, '#fbf8ff');
    mg.addColorStop(1, '#9a90b0');
    ctx.fillStyle = mg;
    ctx.beginPath();
    ctx.ellipse(r * 0.52, 0, r * 0.24, r * 0.33, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#07000a';
    for (let side = -1; side <= 1; side += 2) {
      ctx.beginPath();
      ctx.moveTo(r * 0.47, side * r * 0.07);
      ctx.lineTo(r * 0.64, side * r * 0.1);
      ctx.lineTo(r * 0.6, side * r * 0.19);
      ctx.closePath();
      ctx.fill();
    }
    ctx.strokeStyle = 'rgba(20,0,20,0.7)';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(r * 0.72, -r * 0.02);
    ctx.lineTo(r * 0.6, r * 0.02);
    ctx.lineTo(r * 0.55, -r * 0.03);
    ctx.lineTo(r * 0.42, r * 0.04);
    ctx.stroke();
    ctx.restore();
    // the null sigil where the void sits
    ctx.strokeStyle = '#ff0044';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(-r * 0.25, 0, r * 0.12, 0, TAU);
    ctx.moveTo(-r * 0.36, r * 0.12);
    ctx.lineTo(-r * 0.14, -r * 0.12);
    ctx.stroke();
  }

  paint_rimC(ctx, r) { this.rimArt(ctx, r, '#00e5ff'); }
  paint_rimR(ctx, r) { this.rimArt(ctx, r, '#ff0044'); }

  rimArt(ctx, r, col) {
    ctx.strokeStyle = col;
    ctx.shadowColor = col;
    ctx.shadowBlur = 8;
    ctx.lineWidth = 2.4;
    this.figurePath(ctx, r);
    ctx.stroke();
  }

  paint_crack(ctx, r) {
    const rng = makeRng(13);
    ctx.strokeStyle = '#ff5a80';
    ctx.shadowColor = '#ff0044';
    ctx.shadowBlur = 10;
    ctx.lineWidth = 1.3;
    for (let i = 0; i < 7; i++) {
      let a = (i / 7) * TAU + rng.next() * 0.5, x = -r * 0.25, y = 0;
      ctx.beginPath();
      ctx.moveTo(x, y);
      for (let s = 0; s < 4; s++) {
        a += (rng.next() - 0.5) * 1.1;
        x += Math.cos(a) * r * 0.2;
        y += Math.sin(a) * r * 0.2;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(r * 0.72, -r * 0.02);
    ctx.lineTo(r * 0.6, r * 0.02);
    ctx.lineTo(r * 0.55, -r * 0.03);
    ctx.lineTo(r * 0.42, r * 0.04);
    ctx.lineTo(r * 0.3, -r * 0.02);
    ctx.stroke();
  }

  paint_pool(ctx, r) {
    const R = r * 2.5;
    const gr = ctx.createRadialGradient(0, 0, 0, 0, 0, R);
    gr.addColorStop(0, 'rgba(0,0,0,0.9)');
    gr.addColorStop(0.55, 'rgba(6,0,10,0.65)');
    gr.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = gr;
    ctx.fillRect(-R, -R, R * 2, R * 2);
  }

  // 24 headings; row 0 glows cyan, row 1 red
  paint_shards(ctx, r) {
    const w = BossArt.atlasPx(r * 0.6) / BOSS_ART_SS;
    for (let row = 0; row < 2; row++) {
      for (let c = 0; c < 24; c++) {
        ctx.save();
        ctx.translate((c + 0.5) * w, (row + 0.5) * w);
        const gg = ctx.createRadialGradient(0, 0, 0, 0, 0, w * 0.5);
        gg.addColorStop(0, row ? 'rgba(255,60,110,0.6)' : 'rgba(80,240,255,0.6)');
        gg.addColorStop(0.4, row ? 'rgba(255,0,68,0.22)' : 'rgba(0,229,255,0.22)');
        gg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = gg;
        ctx.fillRect(-w / 2, -w / 2, w, w);
        ctx.rotate((c / 24) * TAU);
        this.shardArt(ctx, r);
        ctx.restore();
      }
    }
  }

  shardArt(ctx, r) {
    ctx.fillStyle = '#0a0010';
    ctx.strokeStyle = '#f4f4ff';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(r * 0.22, 0);
    ctx.lineTo(-r * 0.12, -r * 0.1);
    ctx.lineTo(-r * 0.05, 0);
    ctx.lineTo(-r * 0.12, r * 0.1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  draw(ctx, g) {
    const e = this.e, t = g.time, r = e.r, p = g.player;
    this.drawMarker(ctx, t, '#ff0044');
    const alpha = this.introAlpha() * (1 - this.hidden);
    if (alpha <= 0.02) return;
    const ph = this.phase;
    const a = Math.atan2(p.y - e.y, p.x - e.x);
    // glitches come in bursts, more often the further the fight goes
    const gf = Math.floor(t * 17), glitchy = bossNoise(gf) > (ph === 3 ? 0.55 : ph === 2 ? 0.75 : 0.88);
    const x = e.x + (glitchy ? (bossNoise(gf + 0.3) - 0.5) * 14 : 0), y = e.y;
    const main = ph === 3 ? '#ff0044' : ph === 2 ? '#7a5dff' : '#b84dff';

    // the abyss opens under it
    ctx.globalAlpha = alpha * 0.85;
    BossArt.blit(ctx, BossArt.get(this, 'pool', r * 5, r * 5, r * 2.5, r * 2.5), e.x, e.y, (ph === 3 ? 1.3 : 1) * (1 + 0.05 * Math.sin(t * 2)));
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = alpha * 0.55;
    // aura sizes are fill cost at 4k: the soft sprite fades out towards its edge, so a tighter square loses little
    ctx.drawImage(Glow.soft(main), e.x - r * 3.2, e.y - r * 3.2, r * 6.4, r * 6.4);

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(a);
    // cloak ribbons stream out behind, wilder with every phase
    const amp = r * (ph === 3 ? 0.32 : ph === 2 ? 0.24 : 0.16), len = r * (ph === 1 ? 1.5 : 1.95);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = alpha * 0.92;
    ctx.fillStyle = '#07000a';
    ctx.beginPath();
    for (let q = 0; q < 5; q++) {
      const by = (q - 2) * r * 0.34;
      for (let i = 0; i <= 6; i++) {
        const f = i / 6, py = by * (1 + f * 0.5) + Math.sin(t * 4.2 - f * 5 + q * 1.3) * amp * f;
        if (i === 0) ctx.moveTo(-r * 0.8, py - r * 0.17);
        else ctx.lineTo(-r * 0.8 - f * len, py - r * 0.17 * (1 - f));
      }
      for (let i = 6; i >= 0; i--) {
        const f = i / 6, py = by * (1 + f * 0.5) + Math.sin(t * 4.2 - f * 5 + q * 1.3) * amp * f;
        ctx.lineTo(-r * 0.8 - f * len, py + r * 0.17 * (1 - f));
      }
      ctx.closePath();
    }
    ctx.fill();
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = ph === 3 ? '#ff0044' : ph === 2 ? '#00e5ff' : '#b84dff';
    ctx.globalAlpha = alpha * (ph === 1 ? 0.6 : 0.45);
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // colour ghosts pull apart further each phase and jump in a glitch
    const split = (ph === 1 ? 2 : ph === 2 ? 3.5 : 5) * (glitchy ? 2 : 1) * (0.7 + 0.3 * Math.sin(t * 9));
    ctx.globalAlpha = alpha * 0.7;
    BossArt.blit(ctx, BossArt.get(this, 'rimC', r * 3.3, r * 2.5, r * 1.35, r * 1.25), 0, -split, 1);
    BossArt.blit(ctx, BossArt.get(this, 'rimR', r * 3.3, r * 2.5, r * 1.35, r * 1.25), 0, split, 1);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = alpha;
    const body = BossArt.get(this, 'body', r * 3.2, r * 2.4, r * 1.3, r * 1.2);
    const frag = ph === 1 ? 0 : ph === 2 ? r * 0.09 : r * 0.14;
    if (frag === 0 && !glitchy) {
      BossArt.blit(ctx, body, 0, 0, 1);
    } else {
      // fragmentation: the figure breaks into bands that drift apart, and a glitch kicks them sideways
      const bh = body.h / 5, sh = body.c.height / 5;
      for (let i = 0; i < 5; i++) {
        let off = Math.sin(t * 1.7 + i * 2.1) * frag;
        if (glitchy) off += (bossNoise(gf + i * 0.13) - 0.5) * r * 0.5;
        ctx.drawImage(body.c, 0, i * sh, body.c.width, sh, off - body.ox, i * bh - body.oy, body.w, bh);
      }
    }
    ctx.globalCompositeOperation = 'lighter';
    if (ph >= 2) {
      ctx.globalAlpha = alpha * (ph === 3 ? 0.75 + 0.25 * bossNoise(gf + 0.7) : 0.4);
      BossArt.blit(ctx, BossArt.get(this, 'crack', r * 3.2, r * 2.4, r * 1.3, r * 1.2), 0, 0, 1);
      // the void in its chest shows through, wide open in phase 3
      const cx = -r * 0.25, cr = r * (ph === 3 ? 0.22 : 0.13);
      ctx.globalAlpha = alpha * (ph === 3 ? 0.9 : 0.5);
      ctx.drawImage(Glow.get('#ff0044'), cx - cr * 2.6, -cr * 2.6, cr * 5.2, cr * 5.2);
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = alpha;
      ctx.fillStyle = '#000000';
      ctx.beginPath();
      ctx.arc(cx, 0, cr, 0, TAU);
      ctx.fill();
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(cx, 0, cr * 1.3, t * 6, t * 6 + 2.2);
      ctx.stroke();
      ctx.strokeStyle = '#ff0044';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, 0, cr * 1.55, -t * 4, -t * 4 + 3);
      ctx.stroke();
    }
    // eyes behind the mask, and the voice rolling forward from it
    const eye = Glow.get(ph === 3 ? '#ff0044' : ph === 2 ? '#00e5ff' : '#ffffff');
    ctx.globalAlpha = alpha * (0.8 + 0.2 * Math.sin(t * 10));
    for (let side = -1; side <= 1; side += 2) ctx.drawImage(eye, r * 0.56 - r * 0.17, side * r * 0.13 - r * 0.17, r * 0.34, r * 0.34);
    ctx.strokeStyle = ph === 3 ? '#ff3a6a' : '#e8dcff';
    ctx.lineWidth = 1.5;
    const vs = this.co ? 1.6 : 0.9;
    for (let j = 0; j < 3; j++) {
      const f = (t * vs + j / 3) % 1;
      ctx.globalAlpha = alpha * (1 - f) * 0.6;
      ctx.beginPath();
      ctx.arc(r * 0.55, 0, r * (0.3 + f * 1.1), -0.6, 0.6);
      ctx.stroke();
    }
    ctx.restore();

    // a crown of shards orbits it; they scatter wider as it fragments
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = alpha;
    const spin = t * (ph === 3 ? 2.5 : 1.5), shards = BossArt.atlas(this, 'shards', r * 0.6, 24, 2);
    for (let k = 0; k < 8; k++) {
      const an = spin + (k / 8) * TAU, rr = r * (1.95 + 0.2 * Math.sin(t * 3 + k) + (ph === 2 ? 0.3 * Math.sin(t * 1.3 + k * 2) : 0));
      BossArt.frame(ctx, shards, r * 0.6, 24, k % 2 && ph !== 3 ? 0 : 1, an + t * (k % 2 ? 3 : -3), x + Math.cos(an) * rr, y + Math.sin(an) * rr);
    }
    // stray glitch blocks
    if (ph >= 2 || glitchy) {
      ctx.globalCompositeOperation = 'lighter';
      for (let j = 0; j < 4; j++) {
        const f = Math.floor(t * 12) + j * 7;
        if (bossNoise(f) < 0.45) continue;
        ctx.fillStyle = j % 2 ? '#ff0044' : '#00e5ff';
        ctx.globalAlpha = alpha * 0.8;
        ctx.fillRect(x + (bossNoise(f + 0.1) - 0.5) * r * 4.2, y + (bossNoise(f + 0.2) - 0.5) * r * 4.2, r * (0.1 + 0.45 * bossNoise(f + 0.3)), r * 0.09);
      }
    }
    if (e.invuln > 0) {
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = '#ffffff';
      ctx.globalAlpha = 0.4 + 0.3 * Math.sin(t * 25);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(e.x, e.y, r * 2.4, 0, TAU);
      ctx.stroke();
      const f = (t * 1.5) % 1;
      ctx.strokeStyle = '#ff0044';
      ctx.globalAlpha = f * 0.6;
      ctx.beginPath();
      ctx.arc(e.x, e.y, r * (3.4 - 2 * f), 0, TAU);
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
    // cosmetic heading and last drawn position
    this.face = null;
    this.artX = 0;
    this.artY = 0;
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

  // ---- art: a spectral bullet train. it turns to face the player, the rail it is about to ride or its beam

  trainPath(ctx, r, inset) {
    const W = r * 0.6 - inset, x0 = -r * 1.18 + inset, tip = r * 1.34 - inset, c = r * 0.12;
    ctx.beginPath();
    ctx.moveTo(x0, -W + c);
    ctx.quadraticCurveTo(x0, -W, x0 + c, -W);
    ctx.lineTo(r * 0.45, -W);
    ctx.bezierCurveTo(r * 0.95, -W, tip - r * 0.04, -r * 0.3, tip, 0);
    ctx.bezierCurveTo(tip - r * 0.04, r * 0.3, r * 0.95, W, r * 0.45, W);
    ctx.lineTo(x0 + c, W);
    ctx.quadraticCurveTo(x0, W, x0, W - c);
    ctx.closePath();
  }

  // window slots along both flanks
  windows(ctx, r, parity) {
    for (let side = -1; side <= 1; side += 2) {
      for (let i = 0; i < 6; i++) {
        if (parity >= 0 && (i & 1) !== parity) continue;
        ctx.fillRect(-r * 1.0 + i * r * 0.23, side * r * 0.41 - r * 0.045, r * 0.16, r * 0.09);
      }
    }
  }

  paint_body(ctx, r) {
    const W = r * 0.6;
    // bogies peek out under the flanks
    for (let b = 0; b < 2; b++) {
      const bx = b ? r * 0.02 : -r * 0.95;
      ctx.fillStyle = '#02070a';
      ctx.fillRect(bx, -W - r * 0.07, r * 0.42, W * 2 + r * 0.14);
      ctx.fillStyle = '#1f5a6e';
      for (let side = -1; side <= 1; side += 2) {
        for (let w = 0; w < 2; w++) ctx.fillRect(bx + r * (0.06 + w * 0.2), side * (W + r * 0.035) - r * 0.025, r * 0.1, r * 0.05);
      }
    }
    const gr = ctx.createLinearGradient(0, -W, 0, W);
    gr.addColorStop(0, '#08222e');
    gr.addColorStop(0.16, '#10405a');
    gr.addColorStop(0.36, '#2f8098');
    gr.addColorStop(0.5, '#1b5770');
    gr.addColorStop(0.8, '#0a2a38');
    gr.addColorStop(1, '#03111a');
    ctx.fillStyle = gr;
    this.trainPath(ctx, r, 0);
    ctx.fill();
    ctx.save();
    this.trainPath(ctx, r, 0);
    ctx.clip();
    // skirts and livery
    ctx.fillStyle = '#031219';
    ctx.fillRect(-r * 1.3, W - r * 0.13, r * 2.8, r * 0.13);
    ctx.fillStyle = '#0c3444';
    ctx.fillRect(-r * 1.3, -W, r * 2.8, r * 0.1);
    ctx.fillStyle = '#3dd6ff';
    ctx.fillRect(-r * 1.3, W - r * 0.17, r * 2.8, r * 0.03);
    ctx.fillRect(-r * 1.3, -W + r * 0.11, r * 2.8, r * 0.03);
    ctx.fillStyle = '#02080c';
    this.windows(ctx, r, -1);
    ctx.strokeStyle = '#1f7a96';
    ctx.lineWidth = 0.8;
    for (let side = -1; side <= 1; side += 2) {
      for (let i = 0; i < 6; i++) ctx.strokeRect(-r * 1.0 + i * r * 0.23, side * r * 0.41 - r * 0.045, r * 0.16, r * 0.09);
    }
    // roof: ridge, panel seams, a vent box, the pantograph and an air unit
    ctx.strokeStyle = 'rgba(170,240,255,0.22)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-r * 1.1, 0);
    ctx.lineTo(r * 0.45, 0);
    ctx.stroke();
    for (const x of [-0.72, -0.12, 0.38]) artSeam(ctx, x * r, -W + r * 0.15, x * r, W - r * 0.2, 'rgba(170,240,255,0.16)');
    artBox(ctx, -r * 1.06, -r * 0.17, r * 0.26, r * 0.34, r * 0.03, '#03121a', '#6ab8d0', '#0c3444');
    ctx.fillStyle = '#021016';
    for (let j = 0; j < 4; j++) ctx.fillRect(-r * 1.02 + j * r * 0.055, -r * 0.12, r * 0.025, r * 0.24);
    artBox(ctx, r * 0.02, -r * 0.16, r * 0.3, r * 0.32, r * 0.03, '#03121a', '#6ab8d0', '#0c3444');
    ctx.fillStyle = '#01070a';
    ctx.beginPath();
    ctx.arc(r * 0.17, 0, r * 0.1, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = '#3a8aa2';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    for (let j = 0; j < 4; j++) {
      const a = (j / 4) * TAU + 0.3;
      ctx.moveTo(r * 0.17, 0);
      ctx.lineTo(r * 0.17 + Math.cos(a) * r * 0.09, Math.sin(a) * r * 0.09);
    }
    ctx.stroke();
    ctx.strokeStyle = '#8fb4c2';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-r * 0.64, 0);
    ctx.lineTo(-r * 0.42, -r * 0.13);
    ctx.lineTo(-r * 0.2, 0);
    ctx.lineTo(-r * 0.42, r * 0.13);
    ctx.closePath();
    ctx.stroke();
    ctx.strokeStyle = '#d8f0f8';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-r * 0.42, -r * 0.3);
    ctx.lineTo(-r * 0.42, r * 0.3);
    ctx.stroke();
    ctx.fillStyle = '#1a2a30';
    for (let side = -1; side <= 1; side += 2) {
      ctx.beginPath();
      ctx.arc(-r * 0.64, side * r * 0.06, r * 0.035, 0, TAU);
      ctx.arc(-r * 0.2, side * r * 0.06, r * 0.035, 0, TAU);
      ctx.fill();
    }
    // route badge: the null line
    ctx.strokeStyle = '#3dd6ff';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.arc(r * 0.43, 0, r * 0.065, 0, TAU);
    ctx.moveTo(r * 0.38, r * 0.06);
    ctx.lineTo(r * 0.48, -r * 0.06);
    ctx.stroke();
    // cockpit glass with a reflection, and the ghost at the controls
    ctx.save();
    this.trainPath(ctx, r, r * 0.09);
    ctx.clip();
    const gg = ctx.createLinearGradient(r * 0.55, 0, r * 1.25, 0);
    gg.addColorStop(0, '#01101a');
    gg.addColorStop(1, '#0b5572');
    ctx.fillStyle = gg;
    ctx.beginPath();
    ctx.moveTo(r * 0.56, -W);
    ctx.quadraticCurveTo(r * 0.48, 0, r * 0.56, W);
    ctx.lineTo(r * 1.5, W);
    ctx.lineTo(r * 1.5, -W);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(200,250,255,0.16)';
    ctx.beginPath();
    ctx.moveTo(r * 0.72, -W);
    ctx.lineTo(r * 0.84, -W);
    ctx.lineTo(r * 1.1, W);
    ctx.lineTo(r * 0.98, W);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(150,240,255,0.22)';
    ctx.beginPath();
    ctx.arc(r * 0.66, 0, r * 0.2, 1.9, TAU - 1.9, true);
    ctx.fill();
    ctx.fillStyle = 'rgba(170,245,255,0.4)';
    ctx.beginPath();
    ctx.arc(r * 0.72, 0, r * 0.1, 0, TAU);
    ctx.fill();
    ctx.fillStyle = 'rgba(190,250,255,0.5)';
    ctx.beginPath();
    ctx.ellipse(r * 0.8, 0, r * 0.04, r * 0.13, 0, 0, TAU);
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = '#010608';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(r * 0.56, -W + r * 0.09);
    ctx.quadraticCurveTo(r * 0.48, 0, r * 0.56, W - r * 0.09);
    ctx.stroke();
    // lamp housings and tail lamps
    ctx.fillStyle = '#020a0e';
    ctx.strokeStyle = '#5aa8c0';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(r * 1.13, 0, r * 0.09, 0, TAU);
    ctx.fill();
    ctx.stroke();
    for (let side = -1; side <= 1; side += 2) {
      ctx.beginPath();
      ctx.ellipse(r * 0.9, side * r * 0.38, r * 0.07, r * 0.05, side * 0.6, 0, TAU);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#2a0608';
      ctx.fillRect(-r * 1.16, side * r * 0.42 - r * 0.05, r * 0.06, r * 0.1);
      ctx.fillStyle = '#020a0e';
    }
    ctx.restore();
    this.trainPath(ctx, r, 0);
    ctx.strokeStyle = '#010608';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.strokeStyle = '#3dd6ff';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  paint_aura(ctx, r) {
    ctx.strokeStyle = '#3dd6ff';
    ctx.shadowColor = '#3dd6ff';
    ctx.shadowBlur = 24;
    ctx.lineWidth = 3.5;
    this.trainPath(ctx, r, 0);
    ctx.stroke();
    ctx.stroke();
  }

  paint_trainShadow(ctx, r) {
    ctx.fillStyle = 'rgba(0,0,0,0.65)';
    ctx.shadowColor = '#000000';
    ctx.shadowBlur = 22;
    this.trainPath(ctx, r, -r * 0.05);
    ctx.fill();
  }

  paint_winA(ctx, r) { this.winArt(ctx, r, 0, '#d4f8ff', '#3dd6ff'); }
  paint_winB(ctx, r) { this.winArt(ctx, r, 1, '#d4f8ff', '#3dd6ff'); }
  paint_winRed(ctx, r) { this.winArt(ctx, r, -1, '#ff8a8a', '#ff2a3a'); }

  winArt(ctx, r, parity, col, glow) {
    ctx.fillStyle = col;
    ctx.shadowColor = glow;
    ctx.shadowBlur = 12;
    this.windows(ctx, r, parity);
    this.windows(ctx, r, parity);
  }

  paint_cone(ctx, r) {
    const gr = ctx.createRadialGradient(0, 0, 0, 0, 0, r * 2.4);
    gr.addColorStop(0, 'rgba(194,255,61,0.45)');
    gr.addColorStop(0.4, 'rgba(194,255,61,0.16)');
    gr.addColorStop(1, 'rgba(194,255,61,0)');
    ctx.fillStyle = gr;
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.08);
    ctx.lineTo(Math.cos(-0.32) * r * 2.4, Math.sin(-0.32) * r * 2.4);
    ctx.arc(0, 0, r * 2.4, -0.32, 0.32);
    ctx.lineTo(0, r * 0.08);
    ctx.closePath();
    ctx.fill();
  }

  paint_cracks(ctx, r) {
    ctx.save();
    this.trainPath(ctx, r, r * 0.02);
    ctx.clip();
    artCracks(ctx, 23, 7, r * 1.05, '#9af0ff', r * 1.4);
    ctx.restore();
  }

  draw(ctx, g) {
    const e = this.e, t = g.time, r = e.r, p = g.player;
    const k = this.introAlpha();
    const dt = this.artStep(g);
    const late = this.phase === 2;
    // the rails it telegraphs, drawn as track: sleepers and two running rails
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < this.rails.length; i++) {
      const rl = this.rails[i], fa = Math.min(1, rl.t);
      const dx = rl.x2 - rl.x1, dy = rl.y2 - rl.y1, L = Math.hypot(dx, dy) || 1, nx = (-dy / L) * 9, ny = (dx / L) * 9;
      ctx.strokeStyle = rl.color || '#3dd6ff';
      ctx.globalAlpha = 0.13 * fa;
      ctx.lineWidth = 30;
      ctx.setLineDash(BOSS_TIE_DASH);
      ctx.beginPath();
      ctx.moveTo(rl.x1, rl.y1);
      ctx.lineTo(rl.x2, rl.y2);
      ctx.stroke();
      ctx.setLineDash(BOSS_NO_DASH);
      ctx.globalAlpha = 0.32 * fa;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(rl.x1 + nx, rl.y1 + ny);
      ctx.lineTo(rl.x2 + nx, rl.y2 + ny);
      ctx.moveTo(rl.x1 - nx, rl.y1 - ny);
      ctx.lineTo(rl.x2 - nx, rl.y2 - ny);
      ctx.stroke();
    }
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;

    // heading: along the rail it is about to ride, along its sweeping beam, otherwise at the player
    let want = Math.atan2(p.y - e.y, p.x - e.x), beam = null;
    if (this.co && this.last === 'railLine' && this.rails.length) {
      const rl = this.rails[this.rails.length - 1];
      if (!rl.color) want = Math.atan2(rl.y2 - rl.y1, rl.x2 - rl.x1);
    }
    const hl = Hazards.list;
    for (let i = 0; i < hl.length; i++) {
      if (hl[i].kind === 'beam' && hl[i].owner === e) {
        beam = hl[i];
        want = beam.angle;
      }
    }
    this.face = this.face === null ? want : U.rotateTowards(this.face, want, (beam ? 9 : 5) * dt);
    // speed from the drawn movement, since the rail ride moves it directly
    const moved = dt > 0 ? Math.hypot(e.x - this.artX, e.y - this.artY) / dt : 0;
    this.artX = e.x;
    this.artY = e.y;
    const face = this.face, sc = 0.6 + 0.4 * k;

    // the shadow stays on the ground while the body bobs
    const sh = BossArt.get(this, 'trainShadow', r * 3, r * 1.9, r * 1.45, r * 0.95);
    ctx.globalAlpha = k * 0.6;
    BossArt.blitRot(ctx, sh, e.x + 8, e.y + r * 0.42, face, sc, sc);
    ctx.save();
    ctx.translate(e.x, e.y + this.hop);
    ctx.scale(sc, sc);
    ctx.rotate(face);
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = k * (0.3 + 0.1 * Math.sin(t * 6));
    ctx.drawImage(Glow.soft('#3dd6ff'), -r * 1.5, -r * 0.95, r * 3, r * 1.9);
    // spectral wisps peel off the tail
    const wisp = Glow.soft('#8aeeff');
    for (let j = 0; j < 3; j++) {
      for (let side = -1; side <= 1; side += 2) {
        const f = (t * 0.6 + j / 3 + (side > 0 ? 0.17 : 0)) % 1, ws = r * (0.4 + 0.9 * f);
        ctx.globalAlpha = k * (1 - f) * 0.55;
        ctx.drawImage(wisp, -r * 1.1 - f * r * 1.2 - ws / 2, side * r * (0.3 + 0.2 * f) + Math.sin(t * 3 + j * 2) * r * 0.14 * f - ws / 2, ws, ws);
      }
    }
    const aura = BossArt.get(this, 'aura', r * 3, r * 1.9, r * 1.45, r * 0.95);
    if (moved > 500) {
      for (let j = 3; j >= 1; j--) {
        ctx.globalAlpha = (k * 0.4) / j;
        BossArt.blit(ctx, aura, -j * r * 0.5, 0, 1);
      }
    }
    ctx.globalAlpha = k * (0.35 + 0.15 * Math.sin(t * 3.3) + (late ? 0.15 : 0));
    BossArt.blit(ctx, aura, 0, 0, 1);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = k;
    BossArt.blit(ctx, BossArt.get(this, 'body', r * 2.72, r * 1.5, r * 1.3, r * 0.75), 0, 0, 1);
    const hurt = U.clamp((0.8 - this.hpFrac()) / 0.5, 0, 1);
    if (hurt > 0) {
      ctx.globalAlpha = k * hurt;
      BossArt.blit(ctx, BossArt.get(this, 'cracks', r * 2.72, r * 1.5, r * 1.3, r * 0.75), 0, 0, 1);
    }

    // cabin lights flicker like a ghost train's; the last train runs on red emergency light
    ctx.globalCompositeOperation = 'lighter';
    const wA = BossArt.get(this, 'winA', r * 2.72, r * 1.5, r * 1.3, r * 0.75);
    const wB = BossArt.get(this, 'winB', r * 2.72, r * 1.5, r * 1.3, r * 0.75);
    const fl = Math.floor(t * 7);
    ctx.globalAlpha = k * (bossNoise(fl) > 0.2 ? 0.85 : 0.2) * (late ? 0.5 : 1);
    BossArt.blit(ctx, wA, 0, 0, 1);
    ctx.globalAlpha = k * (bossNoise(fl + 0.5) > 0.3 ? 0.75 : 0.15) * (late ? 0.5 : 1);
    BossArt.blit(ctx, wB, 0, 0, 1);
    if (late) {
      ctx.globalAlpha = k * (0.45 + 0.4 * Math.sin(t * 8));
      BossArt.blit(ctx, BossArt.get(this, 'winRed', r * 2.72, r * 1.5, r * 1.3, r * 0.75), 0, 0, 1);
    }
    // the ghost at the controls keeps its eyes on the player
    const la = Math.atan2(p.y - e.y, p.x - e.x) - face, ghostEye = Glow.get('#c2ff3d');
    ctx.globalAlpha = k * (0.7 + 0.3 * Math.sin(t * 7));
    for (let side = -1; side <= 1; side += 2) {
      ctx.drawImage(ghostEye, r * 0.76 + Math.cos(la) * r * 0.025 - r * 0.07, side * r * 0.045 + Math.sin(la) * r * 0.025 - r * 0.07, r * 0.14, r * 0.14);
    }
    // lamps; the headlight strobes before a rail ride and the beam leaves through it
    const lamp = Glow.get('#c2ff3d');
    for (let side = -1; side <= 1; side += 2) {
      ctx.globalAlpha = k * (0.5 + 0.5 * Math.sin(t * 5 + side));
      ctx.drawImage(lamp, r * 0.9 - r * 0.24, side * r * 0.38 - r * 0.24, r * 0.48, r * 0.48);
    }
    const riding = this.co && this.last === 'railLine';
    let cone = beam ? 0 : 0.22 + 0.06 * Math.sin(t * 4);
    if (riding) cone = Math.sin(t * 22) > 0 ? 0.75 : 0.3;
    if (cone > 0) {
      ctx.globalAlpha = k * cone;
      BossArt.blit(ctx, BossArt.get(this, 'cone', r * 2.5, r * 1.6, r * 0.05, r * 0.8), r * 1.1, 0, 1);
    }
    ctx.globalAlpha = k;
    const ms = r * (riding || beam ? 1 : 0.75);
    ctx.drawImage(e.flash > 0 ? Glow.get('#ffffff') : lamp, r * 1.13 - ms / 2, -ms / 2, ms, ms);
    // the pantograph arcs against a wire nobody can see, more often on the last train
    ctx.strokeStyle = '#e4faff';
    ctx.lineWidth = 1.5;
    for (let j = 0; j < (late ? 3 : 1); j++) {
      const f = Math.floor(t * 20) + j * 13;
      if (bossNoise(f) < (late ? 0.4 : 0.65)) continue;
      const side = bossNoise(f + 0.1) > 0.5 ? 1 : -1;
      let x = -r * 0.42, y = side * r * 0.3;
      ctx.globalAlpha = k * 0.9;
      ctx.drawImage(Glow.get('#bff4ff'), x - r * 0.16, y - r * 0.16, r * 0.32, r * 0.32);
      ctx.beginPath();
      ctx.moveTo(x, y);
      for (let q = 1; q <= 4; q++) {
        x += (bossNoise(f + q * 0.37) - 0.5) * r * 0.22;
        y += side * r * 0.07;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    // last train: crossing lights at the tail flash in turn
    if (late) {
      const red = Glow.get('#ff2a2a'), on = Math.floor(t * 5) & 1;
      for (let side = -1; side <= 1; side += 2) {
        if ((side > 0 ? 1 : 0) !== on) continue;
        ctx.globalAlpha = k;
        ctx.drawImage(red, -r * 1.13 - r * 0.38, side * r * 0.42 - r * 0.38, r * 0.76, r * 0.76);
      }
    }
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

  // ---- art: an orbital relay. a crown of antenna fins, a faceted core with a listening iris,
  // solar wings turning on their axis and two gyro rings that pass behind and in front of it

  starPath(ctx, r) {
    ctx.beginPath();
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU, rad = r * (i % 2 ? 0.7 : 0.98);
      if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
      else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
    }
    ctx.closePath();
  }

  paint_crown(ctx, r) {
    ctx.strokeStyle = '#1a0816';
    ctx.lineWidth = r * 0.07;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.88, 0, TAU);
    ctx.stroke();
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU + TAU / 24, c = Math.cos(a), s = Math.sin(a);
      // two faces per fin split along a ridge, each shaded by where it faces
      for (let f = -1; f <= 1; f += 2) {
        const b = a + f * 0.09;
        ctx.fillStyle = artShade('#1a0818', '#b86aa8', Math.cos(a + f * 1.2), Math.sin(a + f * 1.2));
        ctx.beginPath();
        ctx.moveTo(c * r * 0.84, s * r * 0.84);
        ctx.lineTo(Math.cos(b) * r * 0.86, Math.sin(b) * r * 0.86);
        ctx.lineTo(Math.cos(a + f * 0.035) * r * 1.16, Math.sin(a + f * 0.035) * r * 1.16);
        ctx.lineTo(c * r * 1.3, s * r * 1.3);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillStyle = '#ffd23f';
      ctx.beginPath();
      ctx.arc(c * r * 1.25, s * r * 1.25, r * 0.03, 0, TAU);
      ctx.fill();
    }
    ctx.strokeStyle = '#ff5ad8';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.88, 0, TAU);
    ctx.stroke();
  }

  paint_crownTips(ctx, r) {
    ctx.fillStyle = '#ffe89a';
    ctx.shadowColor = '#ffd23f';
    ctx.shadowBlur = 14;
    for (let pass = 0; pass < 2; pass++) {
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * TAU + TAU / 24;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * r * 1.25, Math.sin(a) * r * 1.25, r * 0.035, 0, TAU);
        ctx.fill();
      }
    }
  }

  paint_core(ctx, r) {
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.save();
    ctx.translate(2, 3);
    this.starPath(ctx, r);
    ctx.fill();
    ctx.restore();
    // a faceted star: every point is two faces shaded like cut metal
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU;
      for (let f = -1; f <= 1; f += 2) {
        const v = a + (f * TAU) / 12;
        ctx.fillStyle = artShade('#1a0616', '#c06aae', Math.cos(a + f * 1.05), Math.sin(a + f * 1.05));
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a) * r * 0.98, Math.sin(a) * r * 0.98);
        ctx.lineTo(Math.cos(v) * r * 0.7, Math.sin(v) * r * 0.7);
        ctx.closePath();
        ctx.fill();
      }
    }
    ctx.strokeStyle = '#ff5ad8';
    ctx.lineWidth = 1.6;
    this.starPath(ctx, r);
    ctx.stroke();
    // body disc with grooves and bolts
    const dg = ctx.createRadialGradient(-r * 0.12, -r * 0.14, 0, 0, 0, r * 0.58);
    dg.addColorStop(0, '#3e1838');
    dg.addColorStop(1, '#12050f');
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.beginPath();
    ctx.arc(1.5, 2.5, r * 0.58, 0, TAU);
    ctx.fill();
    ctx.fillStyle = dg;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.58, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.6)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.5, 0, TAU);
    ctx.stroke();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU + TAU / 12;
      artRivet(ctx, Math.cos(a) * r * 0.5, Math.sin(a) * r * 0.5, r * 0.025);
    }
    artBevel(ctx, 16, r * 0.42, r * 0.35, 0, '#12040f', '#a05a92');
    const lg = ctx.createRadialGradient(0, 0, 0, 0, 0, r * 0.35);
    lg.addColorStop(0, '#4a0c3a');
    lg.addColorStop(1, '#070005');
    ctx.fillStyle = lg;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.35, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = '#ff5ad8';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.58, 0, TAU);
    ctx.stroke();
  }

  paint_panel(ctx, r) {
    // truss arm
    ctx.strokeStyle = '#6a4a60';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(r * 0.55, -r * 0.06);
    ctx.lineTo(r * 0.96, -r * 0.06);
    ctx.moveTo(r * 0.55, r * 0.06);
    ctx.lineTo(r * 0.96, r * 0.06);
    for (let j = 0; j < 4; j++) {
      ctx.moveTo(r * (0.56 + j * 0.1), j % 2 ? r * 0.06 : -r * 0.06);
      ctx.lineTo(r * (0.66 + j * 0.1), j % 2 ? -r * 0.06 : r * 0.06);
    }
    ctx.stroke();
    // the panel: two rows of cells in a gold frame
    const x0 = r * 0.95, w = r * 0.9, h = r * 0.48;
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(x0 + 2, -h / 2 + 3, w, h);
    ctx.fillStyle = '#b8902a';
    ctx.fillRect(x0, -h / 2, w, h);
    for (let row = 0; row < 2; row++) {
      for (let c = 0; c < 6; c++) {
        const cx = x0 + r * 0.03 + c * (w - r * 0.06) / 6, cy = -h / 2 + r * 0.03 + row * (h - r * 0.06) / 2;
        const cw = (w - r * 0.06) / 6 - 1, ch = (h - r * 0.06) / 2 - 1;
        const cg = ctx.createLinearGradient(cx, cy, cx + cw, cy + ch);
        cg.addColorStop(0, '#3a2a8a');
        cg.addColorStop(1, '#120a3a');
        ctx.fillStyle = cg;
        ctx.fillRect(cx, cy, cw, ch);
      }
    }
    ctx.strokeStyle = 'rgba(255,160,230,0.25)';
    ctx.lineWidth = 0.6;
    ctx.beginPath();
    ctx.moveTo(x0 + r * 0.03, 0);
    ctx.lineTo(x0 + w - r * 0.03, 0);
    ctx.stroke();
  }

  paint_panelSheen(ctx, r) {
    const x0 = r * 0.95, w = r * 0.9, h = r * 0.48;
    const gr = ctx.createLinearGradient(x0, -h / 2, x0 + w, h / 2);
    gr.addColorStop(0, 'rgba(255,90,216,0.1)');
    gr.addColorStop(0.5, 'rgba(255,230,250,0.75)');
    gr.addColorStop(1, 'rgba(255,210,63,0.1)');
    ctx.fillStyle = gr;
    ctx.fillRect(x0 + r * 0.03, -h / 2 + r * 0.03, w - r * 0.06, h - r * 0.06);
  }

  paint_cracks(ctx, r) {
    ctx.save();
    this.starPath(ctx, r);
    ctx.clip();
    artCracks(ctx, 31, 6, r * 0.9, '#ff9ae8', r);
    ctx.restore();
  }

  // gyro rings in two halves, so each passes behind the core on one side and in front of it on the other
  gyro(ctx, r, k, front) {
    const nb = this.phase === 2 ? 6 : 4;
    for (let i = 0; i < 2; i++) {
      const rr = r * (1.36 + i * 0.36), minor = rr * (0.26 + 0.14 * Math.sin(this.ringA * 0.8 + i * 2.1));
      const rot = this.ringA * (i ? -0.5 : 0.35) + i * 1.2;
      const col = i ? '#ffd23f' : '#ff5ad8';
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = k * (front ? 0.95 : 0.7);
      ctx.strokeStyle = '#1e0a1c';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.ellipse(0, 0, rr, minor, rot, front ? 0 : Math.PI, front ? Math.PI : TAU);
      ctx.stroke();
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = col;
      ctx.globalAlpha = k * (front ? 0.85 : 0.35);
      ctx.lineWidth = 2;
      ctx.stroke();
      const bead = Glow.get(col), cr = Math.cos(rot), sr = Math.sin(rot), bs = r * (front ? 0.32 : 0.2);
      ctx.globalAlpha = k * (front ? 1 : 0.4);
      for (let j = 0; j < nb; j++) {
        const th = this.ringA * (i ? -2 : 2.4) + (j / nb) * TAU, sn = Math.sin(th);
        if (sn >= 0 !== front) continue;
        const lx = Math.cos(th) * rr, ly = sn * minor;
        ctx.drawImage(bead, lx * cr - ly * sr - bs / 2, lx * sr + ly * cr - bs / 2, bs, bs);
      }
    }
  }

  draw(ctx, g) {
    const e = this.e, t = g.time, r = e.r, p = g.player;
    const k = this.introAlpha(), sc = 0.6 + 0.4 * k;
    const open = this.phase === 2;
    ctx.globalCompositeOperation = 'lighter';
    // sentries feed the core along their tethers
    if (this.satellites.length) {
      ctx.globalAlpha = 0.35;
      ctx.strokeStyle = '#ffb0f0';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i < this.satellites.length; i++) {
        const s = this.satellites[i];
        if (!s || s.dead) continue;
        ctx.moveTo(e.x, e.y);
        ctx.lineTo(s.x, s.y);
      }
      ctx.stroke();
      const pulse = Glow.get('#ffd23f');
      ctx.globalAlpha = 0.9;
      for (let i = 0; i < this.satellites.length; i++) {
        const s = this.satellites[i];
        if (!s || s.dead) continue;
        for (let j = 0; j < 2; j++) {
          const f = (t * 0.9 + j * 0.5 + i * 0.21) % 1;
          ctx.drawImage(pulse, s.x + (e.x - s.x) * f - 9, s.y + (e.y - s.y) * f - 9, 18, 18);
        }
      }
    }
    // the uplink draws a targeting line to the spot it is about to strike
    if (this.marker) {
      ctx.globalAlpha = 0.45;
      ctx.strokeStyle = '#ff5ad8';
      ctx.lineWidth = 1.5;
      ctx.setLineDash(BOSS_AIM_DASH);
      ctx.lineDashOffset = -t * 80;
      ctx.beginPath();
      ctx.moveTo(e.x, e.y);
      ctx.lineTo(this.marker.x, this.marker.y);
      ctx.stroke();
      ctx.setLineDash(BOSS_NO_DASH);
      ctx.lineDashOffset = 0;
    }
    // still listening: short radar arcs roll out from the relay (broken arcs, so they never pass for a shockwave)
    ctx.strokeStyle = open ? '#ff8ae8' : '#ff5ad8';
    ctx.lineWidth = 1.5;
    for (let j = 0; j < 2; j++) {
      const f = (t * 0.55 + j * 0.5) % 1, rr = r * (1.3 + 1.2 * f), a0 = t * 0.4 + j;
      ctx.globalAlpha = k * (1 - f) * (1 - f) * 0.4;
      ctx.beginPath();
      for (let q = 0; q < 3; q++) {
        const b = a0 + (q / 3) * TAU;
        ctx.moveTo(e.x + Math.cos(b) * rr, e.y + Math.sin(b) * rr);
        ctx.arc(e.x, e.y, rr, b, b + 0.6);
      }
      ctx.stroke();
    }
    ctx.globalCompositeOperation = 'source-over';
    // it hovers, so its shadow lies further down and softer
    const hover = Math.sin(t * 1.6) * 3;
    this.drawShadow(ctx, e.x + 10, e.y + r * 0.75, r * 2.6 * sc, r * 1.5 * sc, k * 0.5);

    ctx.save();
    ctx.translate(e.x, e.y + hover);
    ctx.scale(sc, sc);
    this.gyro(ctx, r, k, false);
    ctx.globalAlpha = k * 0.4;
    ctx.drawImage(Glow.soft('#ff5ad8'), -r * 1.8, -r * 1.8, r * 3.6, r * 3.6);
    ctx.globalCompositeOperation = 'source-over';
    // solar wings turn on their axle; a glint crosses them once a turn
    const spin = this.ringA * 0.25, psi = t * 0.7, flip = Math.cos(psi), fw = Math.max(0.1, Math.abs(flip));
    const panel = BossArt.get(this, 'panel', r * 1.42, r * 0.62, -r * 0.5, r * 0.31);
    ctx.globalAlpha = k;
    BossArt.blitRot(ctx, panel, 0, 0, spin, 1, fw);
    BossArt.blitRot(ctx, panel, 0, 0, spin + Math.PI, 1, fw);
    const glint = Math.pow(Math.max(0, Math.cos(psi - 0.6)), 14);
    if (glint > 0.02) {
      const sheen = BossArt.get(this, 'panelSheen', r * 1.42, r * 0.62, -r * 0.5, r * 0.31);
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = k * glint;
      BossArt.blitRot(ctx, sheen, 0, 0, spin, 1, fw);
      BossArt.blitRot(ctx, sheen, 0, 0, spin + Math.PI, 1, fw);
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = k;
    }
    // crown of fins, gold tips pulse (flicker once the uplink is open)
    BossArt.blitRot(ctx, BossArt.get(this, 'crown', r * 2.7, r * 2.7, r * 1.35, r * 1.35), 0, 0, -this.ringA * 0.35, 1, 1);
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = k * (open ? 0.6 + 0.4 * bossNoise(Math.floor(t * 14)) : 0.55 + 0.35 * Math.sin(t * 3));
    BossArt.blitRot(ctx, BossArt.get(this, 'crownTips', r * 2.7, r * 2.7, r * 1.35, r * 1.35), 0, 0, -this.ringA * 0.35, 1, 1);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = k;
    const coreA = this.ringA * 0.15;
    BossArt.blitRot(ctx, BossArt.get(this, 'core', r * 2.1, r * 2.1, r * 1.05, r * 1.05), 0, 0, coreA, 1, 1);
    const hurt = U.clamp((0.8 - this.hpFrac()) / 0.5, 0, 1);
    if (hurt > 0) {
      ctx.globalAlpha = k * hurt;
      BossArt.blitRot(ctx, BossArt.get(this, 'cracks', r * 2, r * 2, r, r), 0, 0, coreA, 1, 1);
    }

    // the iris: light through the aperture leans toward the player, the blades open wide with the uplink
    const la = Math.atan2(p.y - e.y, p.x - e.x), lx = Math.cos(la) * r * 0.06, ly = Math.sin(la) * r * 0.06;
    const ap = r * ((open ? 0.24 + 0.04 * Math.sin(t * 3) : 0.12 + 0.03 * Math.sin(t * 2)) + (this.co ? 0.03 : 0));
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = k * 0.6;
    ctx.drawImage(Glow.get('#ff5ad8'), lx - ap * 2.6, ly - ap * 2.6, ap * 5.2, ap * 5.2);
    ctx.globalAlpha = k;
    ctx.drawImage(Glow.get(open ? '#fff0c0' : '#ffd23f'), lx - ap * 1.7, ly - ap * 1.7, ap * 3.4, ap * 3.4);
    ctx.globalCompositeOperation = 'source-over';
    const R = r * 0.35, tw = (ap / r) * 3;
    ctx.fillStyle = '#1c0818';
    ctx.beginPath();
    ctx.arc(0, 0, R, 0, TAU);
    for (let i = 0; i < 6; i++) {
      const a = tw + (i / 6) * TAU;
      if (i === 0) ctx.moveTo(Math.cos(a) * ap, Math.sin(a) * ap);
      else ctx.lineTo(Math.cos(a) * ap, Math.sin(a) * ap);
    }
    ctx.closePath();
    ctx.fill('evenodd');
    // blade edges run from each corner of the opening out to the rim
    ctx.strokeStyle = 'rgba(255,120,220,0.55)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = tw + (i / 6) * TAU, b = tw + ((i + 1) / 6) * TAU;
      const vx = Math.cos(a) * ap, vy = Math.sin(a) * ap;
      let dx = Math.cos(b) * ap - vx, dy = Math.sin(b) * ap - vy;
      const dl = Math.hypot(dx, dy) || 1;
      dx /= dl;
      dy /= dl;
      const bb = vx * dx + vy * dy, L = -bb + Math.sqrt(Math.max(0, bb * bb - ap * ap + R * R));
      ctx.moveTo(vx, vy);
      ctx.lineTo(vx + dx * L, vy + dy * L);
    }
    ctx.stroke();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = k * 0.3;
    ctx.drawImage(Glow.get('#ffffff'), -r * 0.26, -r * 0.28, r * 0.2, r * 0.2);

    // while sentries stand, a gold barrier turns around the core
    if (e.shielded) {
      ctx.globalAlpha = 0.3;
      ctx.drawImage(Glow.soft('#ffd23f'), -r * 1.3, -r * 1.3, r * 2.6, r * 2.6);
      ctx.strokeStyle = '#ffd23f';
      ctx.globalAlpha = 0.85;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      for (let j = 0; j < 3; j++) {
        const a0 = t * 1.4 + (j / 3) * TAU;
        ctx.moveTo(Math.cos(a0) * r * 1.1, Math.sin(a0) * r * 1.1);
        ctx.arc(0, 0, r * 1.1, a0, a0 + 1.4);
      }
      ctx.stroke();
      ctx.globalAlpha = 0.4;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.1, 0, TAU);
      ctx.stroke();
    }
    this.gyro(ctx, r, k, true);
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
