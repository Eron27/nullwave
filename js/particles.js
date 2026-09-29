'use strict';
// pooled particles, cached glow sprites and floating combat text

const Glow = {
  cache: new Map(),
  strength: 1,

  // bloom setting rebuilds the sprites, so every glow in the game follows it
  setStrength(v) {
    const n = U.clamp(v, 0, 2);
    if (Math.abs(n - this.strength) < 0.01) return;
    this.strength = n;
    this.cache.clear();
  },

  get(color) {
    let c = this.cache.get(color);
    if (c) return c;
    c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d');
    const [r, gg, b] = U.hexToRgb(color);
    const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    // the centre stays solid at any setting, only the halo follows the slider
    const k = this.strength;
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.13, `rgba(${r},${gg},${b},${Math.max(0.85, Math.min(1, 0.95 * k))})`);
    grad.addColorStop(0.3, `rgba(${r},${gg},${b},${Math.max(0.12, 0.6 * k)})`);
    grad.addColorStop(0.42, `rgba(${r},${gg},${b},${0.32 * k})`);
    grad.addColorStop(1, `rgba(${r},${gg},${b},0)`);
    g.fillStyle = grad;
    g.fillRect(0, 0, 64, 64);
    this.cache.set(color, c);
    return c;
  },
  soft(color) {
    const key = 's' + color;
    let c = this.cache.get(key);
    if (c) return c;
    c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d');
    const [r, gg, b] = U.hexToRgb(color);
    const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    const k = this.strength;
    grad.addColorStop(0, `rgba(${r},${gg},${b},${0.55 * k})`);
    grad.addColorStop(0.5, `rgba(${r},${gg},${b},${0.18 * k})`);
    grad.addColorStop(1, `rgba(${r},${gg},${b},0)`);
    g.fillStyle = grad;
    g.fillRect(0, 0, 64, 64);
    this.cache.set(key, c);
    return c;
  },
};

// kinds: 0 glow dot, 1 spark streak, 2 ring, 3 square shard, 4 soft blob
const Particles = {
  pool: [],
  count: 0,
  max: 3000,
  quality: 1,
  // colours get small ids, so draw can group particles without any string work
  colorIds: new Map(),
  colors: [],
  glowBuckets: [],
  softBuckets: [],
  sparkBuckets: [],
  shardBuckets: [],
  used: [],

  // share of burst particles and the live cap both come from the effect tier
  setTier(fx) {
    this.quality = fx.particles;
    this.max = fx.pool;
    while (this.pool.length < this.max) {
      this.pool.push({ x: 0, y: 0, vx: 0, vy: 0, life: 0, maxLife: 1, size: 1, size2: 0, color: '#ffffff', cid: 0, drag: 0, grav: 0, kind: 0, w: 2, alpha: 1 });
    }
    if (this.count > this.max) this.count = this.max;
  },

  colorId(color) {
    let id = this.colorIds.get(color);
    if (id === undefined) {
      // the game uses a fixed palette; anything beyond it is drawn ungrouped
      if (this.colors.length >= 250) return -1;
      id = this.colors.length;
      this.colors.push(color);
      this.colorIds.set(color, id);
    }
    return id;
  },

  clear() { this.count = 0; },

  add(x, y, vx, vy, life, size, color, kind, size2, drag, alpha) {
    if (this.count >= this.max) return null;
    const p = this.pool[this.count++];
    p.x = x; p.y = y; p.vx = vx; p.vy = vy;
    p.life = p.maxLife = life;
    p.size = size;
    p.size2 = size2 || 0;
    p.color = color;
    p.cid = this.colorId(color);
    p.kind = kind || 0;
    p.drag = drag === undefined ? 2 : drag;
    p.alpha = alpha === undefined ? 1 : alpha;
    p.grav = 0;
    p.w = 2;
    return p;
  },

  update(dt) {
    this.ringCool -= dt;
    this.popCool -= dt;
    let i = 0;
    while (i < this.count) {
      const p = this.pool[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.count--;
        this.pool[i] = this.pool[this.count];
        this.pool[this.count] = p;
        continue;
      }
      const k = Math.max(0, 1 - p.drag * dt);
      p.vx *= k;
      p.vy = p.vy * k + p.grav * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      i++;
    }
  },

  // grouped draw: rings right away, then one run per glow colour, spark bucket and shard bucket, so consecutive
  // calls share texture and paint. everything here is additive, so the order does not change the picture.
  draw(ctx, view) {
    const pool = this.pool, x0 = view.x0, x1 = view.x1, y0 = view.y0, y1 = view.y1;
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < this.count; i++) {
      const p = pool[i];
      const t = p.life / p.maxLife;
      const a = p.alpha * (t < 0.3 ? t / 0.3 : 1);
      if (p.kind === 2) {
        const r = p.size + (p.size2 - p.size) * U.easeOutCubic(1 - t);
        const reach = r + p.w;
        if (p.x + reach < x0 || p.x - reach > x1 || p.y + reach < y0 || p.y - reach > y1) continue;
        ctx.globalAlpha = a;
        ctx.strokeStyle = p.color;
        ctx.lineWidth = p.w * t + 0.5;
        ctx.beginPath();
        ctx.arc(p.x, p.y, Math.max(0.1, r), 0, TAU);
        ctx.stroke();
        continue;
      }
      if (p.x < x0 || p.x > x1 || p.y < y0 || p.y > y1) continue;
      if (p.cid < 0) {
        this.drawOne(ctx, p, t, a);
      } else if (p.kind === 0) {
        this.bucket(this.glowBuckets, p.cid, 0).push(i);
      } else if (p.kind === 4) {
        this.bucket(this.softBuckets, p.cid, 4).push(i);
      } else {
        // alpha in eighths and streak width in half pixels, too fine to see on something alive for a split second
        const ai = Math.round(a * 8);
        if (ai <= 0) continue;
        if (p.kind === 1) {
          const wi = U.clamp(Math.round(p.w * (0.35 + t * 0.65) * 2) - 1, 0, 7);
          this.bucket(this.sparkBuckets, (p.cid * 8 + wi) * 8 + ai - 1, 1).push(i);
        } else {
          this.bucket(this.shardBuckets, p.cid * 8 + ai - 1, 3).push(i);
        }
      }
    }
    const used = this.used;
    for (let u = 0; u < used.length; u++) {
      const b = used[u];
      if (b.kind === 0 || b.kind === 4) {
        const img = b.kind === 0 ? Glow.get(this.colors[b.key]) : Glow.soft(this.colors[b.key]);
        for (let k = 0; k < b.length; k++) {
          const p = pool[b[k]], t = p.life / p.maxLife;
          ctx.globalAlpha = p.alpha * (t < 0.3 ? t / 0.3 : 1);
          const s = p.size2 + (p.size - p.size2) * t;
          ctx.drawImage(img, p.x - s, p.y - s, s * 2, s * 2);
        }
      } else if (b.kind === 1) {
        // one path and one stroke for every streak in the bucket
        ctx.globalAlpha = ((b.key % 8) + 1) / 8;
        ctx.lineWidth = (((b.key >> 3) % 8) + 1) * 0.5;
        ctx.strokeStyle = this.colors[b.key >> 6];
        ctx.beginPath();
        for (let k = 0; k < b.length; k++) {
          const p = pool[b[k]];
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x - p.vx * 0.04, p.y - p.vy * 0.04);
        }
        ctx.stroke();
      } else {
        ctx.globalAlpha = ((b.key % 8) + 1) / 8;
        ctx.fillStyle = this.colors[b.key >> 3];
        for (let k = 0; k < b.length; k++) {
          const p = pool[b[k]], s = p.size * (p.life / p.maxLife) + 0.6;
          ctx.fillRect(p.x - s / 2, p.y - s / 2, s, s);
        }
      }
      b.length = 0;
    }
    used.length = 0;
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  },

  bucket(list, key, kind) {
    let b = list[key];
    if (!b) {
      b = list[key] = [];
      b.kind = kind;
      b.key = key;
    }
    if (!b.length) this.used.push(b);
    return b;
  },

  // ungrouped fallback for colours outside the palette
  drawOne(ctx, p, t, a) {
    ctx.globalAlpha = a;
    if (p.kind === 1) {
      ctx.strokeStyle = p.color;
      ctx.lineWidth = p.w * (0.35 + t * 0.65);
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x - p.vx * 0.04, p.y - p.vy * 0.04);
      ctx.stroke();
    } else if (p.kind === 3) {
      const s = p.size * t + 0.6;
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x - s / 2, p.y - s / 2, s, s);
    } else {
      const s = p.size2 + (p.size - p.size2) * t;
      ctx.drawImage(p.kind === 4 ? Glow.soft(p.color) : Glow.get(p.color), p.x - s, p.y - s, s * 2, s * 2);
    }
  },

  // on the lowest tiers a burst may round down to nothing, so the average density still matches the tier
  n(count) {
    const v = count * this.quality;
    if (this.quality >= 0.35) return Math.max(1, Math.round(v));
    const f = Math.floor(v);
    return f + (Math.random() < v - f ? 1 : 0);
  },

  burst(x, y, count, color, speed, life, size) {
    speed = speed || 220; life = life || 0.45; size = size || 6;
    const n = this.n(count);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * TAU, s = speed * (0.25 + Math.random() * 0.75);
      this.add(x, y, Math.cos(a) * s, Math.sin(a) * s, life * (0.6 + Math.random() * 0.6), size * (0.6 + Math.random() * 0.6), color, 0, 0, 3);
    }
  },

  sparks(x, y, count, color, dir, spread, speed, life, width) {
    const n = this.n(count);
    speed = speed || 400; life = life || 0.3; width = width || 2;
    for (let i = 0; i < n; i++) {
      const a = dir === null || dir === undefined ? Math.random() * TAU : dir + (Math.random() - 0.5) * spread;
      const s = speed * (0.4 + Math.random() * 0.8);
      const p = this.add(x, y, Math.cos(a) * s, Math.sin(a) * s, life * (0.5 + Math.random() * 0.7), 0, color, 1, 0, 5);
      if (p) p.w = width;
    }
  },

  ring(x, y, r0, r1, color, life, width) {
    const p = this.add(x, y, 0, 0, life || 0.35, r0, color, 2, r1, 0);
    if (p) p.w = width || 4;
    return p;
  },

  shards(x, y, count, color, speed, life, size) {
    const n = this.n(count);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * TAU, s = (speed || 260) * (0.3 + Math.random() * 0.8);
      this.add(x, y, Math.cos(a) * s, Math.sin(a) * s, (life || 0.6) * (0.5 + Math.random() * 0.8), (size || 6) * (0.5 + Math.random() * 0.8), color, 3, 0, 2.5);
    }
  },

  flash(x, y, radius, color, life) {
    this.add(x, y, 0, 0, life || 0.18, radius, color || '#ffffff', 0, radius * 0.3, 0, 0.9);
  },

  explosion(x, y, radius, color) {
    this.flash(x, y, radius * 1.2, '#ffffff', 0.2);
    this.add(x, y, 0, 0, 0.35, radius * 1.3, color, 4, radius * 0.6, 0, 1);
    this.ring(x, y, radius * 0.25, radius * 1.1, color, 0.4, 7);
    this.burst(x, y, 10 + radius / 7, color, radius * 3, 0.5, 3 + radius / 12);
    this.sparks(x, y, 8 + radius / 10, '#ffe2b0', null, TAU, radius * 6, 0.32, 2.5);
  },

  // dx, dy: direction of the killing blow, the debris follows it as streaks, which share one path per bucket. about two
  // glow dots and shards fewer than before pay for the white core, so a kill costs fewer draw calls than it used to
  death(x, y, color, r, dx, dy) {
    this.flash(x, y, r * 2.2, color, 0.16);
    this.flash(x, y, r * 1.1, '#ffffff', 0.09);
    this.burst(x, y, 4 + r * 0.4, color, 120 + r * 8, 0.45, 3 + r * 0.22);
    this.shards(x, y, 2 + r * 0.22, color, 180 + r * 6, 0.55, 3 + r * 0.2);
    if (dx || dy) this.spray(x, y, 3 + r * 0.15, color, 1, Math.atan2(dy, dx), 1.1, 300 + r * 9, 0.3, 0, 2);
  },

  // ---- juice ----
  // cosmetic dice: the effects below roll here, so adding or tuning eye candy never shifts the gameplay's
  // Math.random sequence (seeded benchmark scenes stay the same scenes)
  seed: 0x2f6b1a3d,
  ringCool: 0,
  popCool: 0,

  rnd() {
    let s = this.seed;
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    this.seed = s;
    return (s >>> 0) / 4294967296;
  },

  // one emitter for the juice effects; count follows the effect tier like every burst
  spray(x, y, count, color, kind, dir, spread, speed, life, size, width) {
    const v = count * this.quality;
    let n = Math.floor(v);
    if (this.rnd() < v - n) n++;
    for (let i = 0; i < n; i++) {
      const a = dir + (this.rnd() - 0.5) * spread;
      const s = speed * (0.35 + this.rnd() * 0.85);
      const p = this.add(x, y, Math.cos(a) * s, Math.sin(a) * s, life * (0.55 + this.rnd() * 0.7), size * (0.6 + this.rnd() * 0.7), color, kind, 0, kind === 1 ? 5 : 3);
      if (!p) return;
      p.w = width;
    }
  },

  // a landed hit: sparks leave the struck side of the target. crits add a white core and, at most every 60 ms, a snap ring
  hit(x, y, dir, color, crit, r) {
    const d = dir === null || dir === undefined ? this.rnd() * TAU : dir;
    const ix = x - Math.cos(d) * r * 0.55, iy = y - Math.sin(d) * r * 0.55;
    this.spray(ix, iy, crit ? 6 : 3, color, 1, d, 1.3, 330, 0.22, 0, 2);
    if (!crit) return;
    this.spray(ix, iy, 3, '#ffffff', 1, d + Math.PI, 1.6, 260, 0.16, 0, 1.5);
    this.flash(ix, iy, 10 + r * 0.9, '#ffffff', 0.08);
    if (this.ringCool <= 0) {
      this.ringCool = 0.06;
      this.ring(x, y, r * 0.5, r * 1.9, '#ffe23d', 0.16, 3);
    }
  },

  // elite or big kill: a hard white snap on top of the usual explosion
  impact(x, y, r, color) {
    this.flash(x, y, r * 3.2, '#ffffff', 0.12);
    this.ring(x, y, r * 0.8, r * 5.5, '#ffffff', 0.28, 5);
    this.ring(x, y, r * 0.4, r * 3.4, color, 0.42, 9);
    this.spray(x, y, 18, '#ffffff', 1, 0, TAU, 900, 0.3, 0, 2.5);
    this.spray(x, y, 10, color, 3, 0, TAU, 420, 0.7, 7, 0);
  },

  // collect pop at the pickup's last spot; a magnet pulling hundreds of gems still spawns at most 50 pops a second
  pop(x, y, color, size) {
    if (this.popCool > 0) return;
    this.popCool = 0.02;
    this.add(x, y, 0, 0, 0.16, size, color, 0, size * 0.2, 0, 0.9);
  },

  trail(x, y, color, size, life) {
    this.add(x, y, 0, 0, life || 0.25, size, color, 0, 0, 0, 0.6);
  },
};

// each number is rendered once into its own small canvas and re-rendered only when its text changes,
// instead of stroking and filling text for every number on every frame
const FloatText = {
  list: [],
  max: 110,
  enabled: true,
  spare: [],

  add(x, y, value, color, size, crit) {
    if (this.list.length >= this.max) this.release(this.list.shift());
    const o = {
      x: x + U.rand(-8, 8), y,
      vx: U.rand(-30, 30), vy: crit ? -120 : -85,
      life: crit ? 0.9 : 0.62, maxLife: 0, age: 0,
      value: typeof value === 'number' ? value : 0,
      text: typeof value === 'number' ? String(Math.max(1, Math.round(value))) : value,
      color: color || '#ffffff', size: size || 16, crit: !!crit,
      cv: null, cw: 0, ch: 0, cvText: '', cvScale: 0,
    };
    o.maxLife = o.life;
    this.list.push(o);
    return o;
  },

  // merge rapid small hits on one target into one rising number
  bump(o, value) {
    o.value += value;
    o.text = String(Math.round(o.value));
    o.age = 0.04;
    o.life = Math.max(o.life, 0.5);
  },

  update(dt) {
    for (let i = this.list.length - 1; i >= 0; i--) {
      const o = this.list[i];
      o.age += dt;
      o.life -= dt;
      if (o.life <= 0) { this.release(this.list.splice(i, 1)[0]); continue; }
      o.x += o.vx * dt;
      o.y += o.vy * dt;
      o.vy += 150 * dt;
      o.vx *= 0.95;
    }
  },

  // hands the number's canvas back for the next one
  release(o) {
    if (o && o.cv) {
      if (this.spare.length < 128) this.spare.push(o.cv);
      o.cv = null;
    }
  },

  // renders at device resolution with the same font, outline and colour the old per frame text used
  render(o, S) {
    let cv = o.cv;
    if (!cv) cv = o.cv = this.spare.pop() || document.createElement('canvas');
    let g = cv.getContext('2d');
    const font = (o.crit ? '900 ' : '700 ') + Math.round(o.size * S) + 'px ' + FONT_UI;
    const lw = (o.crit ? 5 : 4) * S;
    g.font = font;
    const w = Math.ceil(g.measureText(o.text).width + lw + 4);
    const h = Math.ceil(o.size * S * 1.4 + lw + 4);
    if (cv.width < w || cv.height < h) {
      cv.width = Math.max(cv.width, w);
      cv.height = Math.max(cv.height, h);
      g = cv.getContext('2d');
      g.font = font;
    }
    g.clearRect(0, 0, w + 2, h + 2);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.lineJoin = 'round';
    g.lineWidth = lw;
    g.strokeStyle = 'rgba(0,0,0,0.8)';
    g.strokeText(o.text, w / 2, h / 2);
    g.fillStyle = o.color;
    g.fillText(o.text, w / 2, h / 2);
    o.cw = w;
    o.ch = h;
    o.cvText = o.text;
    o.cvScale = S;
  },

  draw(ctx) {
    if (!this.list.length) return;
    const S = Game.scale || 1;
    // the camera transform, read once, lets resting numbers land on whole device pixels and stay as crisp as text
    const m = ctx.getTransform();
    for (let i = 0; i < this.list.length; i++) {
      const o = this.list[i];
      if (o.cvText !== o.text || o.cvScale !== S || !o.cv) this.render(o, S);
      const t = o.life / o.maxLife;
      const pop = o.age < 0.12 ? 1 + (1 - o.age / 0.12) * (o.crit ? 0.9 : 0.35) : 1;
      const dw = (o.cw / S) * pop, dh = (o.ch / S) * pop;
      let dx = o.x - dw / 2, dy = o.y - dh / 2;
      if (pop === 1) {
        dx = (Math.round(dx * m.a + m.e) - m.e) / m.a;
        dy = (Math.round(dy * m.d + m.f) - m.f) / m.d;
      }
      ctx.globalAlpha = t < 0.35 ? t / 0.35 : 1;
      ctx.drawImage(o.cv, 0, 0, o.cw, o.ch, dx, dy, dw, dh);
    }
    ctx.globalAlpha = 1;
  },

  clear() {
    for (let i = 0; i < this.list.length; i++) this.release(this.list[i]);
    this.list.length = 0;
  },
};
