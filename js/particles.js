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

  setQuality(q) {
    this.quality = q === 'low' ? 0.35 : q === 'medium' ? 0.65 : 1;
    this.max = Math.round(2800 * this.quality) + 200;
    while (this.pool.length < this.max) {
      this.pool.push({ x: 0, y: 0, vx: 0, vy: 0, life: 0, maxLife: 1, size: 1, size2: 0, color: '#ffffff', drag: 0, grav: 0, kind: 0, w: 2, alpha: 1 });
    }
    if (this.count > this.max) this.count = this.max;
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
    p.kind = kind || 0;
    p.drag = drag === undefined ? 2 : drag;
    p.alpha = alpha === undefined ? 1 : alpha;
    p.grav = 0;
    p.w = 2;
    return p;
  },

  update(dt) {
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

  draw(ctx, view) {
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < this.count; i++) {
      const p = this.pool[i];
      if (p.kind !== 2 && (p.x < view.x0 || p.x > view.x1 || p.y < view.y0 || p.y > view.y1)) continue;
      const t = p.life / p.maxLife;
      ctx.globalAlpha = p.alpha * (t < 0.3 ? t / 0.3 : 1);
      switch (p.kind) {
        case 0: {
          const s = p.size2 + (p.size - p.size2) * t;
          ctx.drawImage(Glow.get(p.color), p.x - s, p.y - s, s * 2, s * 2);
          break;
        }
        case 1: {
          ctx.strokeStyle = p.color;
          ctx.lineWidth = p.w * (0.35 + t * 0.65);
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x - p.vx * 0.04, p.y - p.vy * 0.04);
          ctx.stroke();
          break;
        }
        case 2: {
          const r = p.size + (p.size2 - p.size) * U.easeOutCubic(1 - t);
          ctx.strokeStyle = p.color;
          ctx.lineWidth = p.w * t + 0.5;
          ctx.beginPath();
          ctx.arc(p.x, p.y, Math.max(0.1, r), 0, TAU);
          ctx.stroke();
          break;
        }
        case 3: {
          const s = p.size * t + 0.6;
          ctx.fillStyle = p.color;
          ctx.fillRect(p.x - s / 2, p.y - s / 2, s, s);
          break;
        }
        case 4: {
          const s = p.size2 + (p.size - p.size2) * t;
          ctx.drawImage(Glow.soft(p.color), p.x - s, p.y - s, s * 2, s * 2);
          break;
        }
      }
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  },

  n(count) { return Math.max(1, Math.round(count * this.quality)); },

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

  death(x, y, color, r) {
    this.flash(x, y, r * 2.2, color, 0.16);
    this.burst(x, y, 5 + r * 0.45, color, 120 + r * 8, 0.45, 3 + r * 0.22);
    this.shards(x, y, 3 + r * 0.25, color, 180 + r * 6, 0.55, 3 + r * 0.2);
  },

  trail(x, y, color, size, life) {
    this.add(x, y, 0, 0, life || 0.25, size, color, 0, 0, 0, 0.6);
  },
};

const FloatText = {
  list: [],
  max: 110,
  enabled: true,

  add(x, y, value, color, size, crit) {
    if (this.list.length >= this.max) this.list.shift();
    const o = {
      x: x + U.rand(-8, 8), y,
      vx: U.rand(-30, 30), vy: crit ? -120 : -85,
      life: crit ? 0.9 : 0.62, maxLife: 0, age: 0,
      value: typeof value === 'number' ? value : 0,
      text: typeof value === 'number' ? String(Math.max(1, Math.round(value))) : value,
      color: color || '#ffffff', size: size || 16, crit: !!crit,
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
      if (o.life <= 0) { this.list.splice(i, 1); continue; }
      o.x += o.vx * dt;
      o.y += o.vy * dt;
      o.vy += 150 * dt;
      o.vx *= 0.95;
    }
  },

  draw(ctx) {
    if (!this.list.length) return;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    for (const o of this.list) {
      const t = o.life / o.maxLife;
      const pop = o.age < 0.12 ? 1 + (1 - o.age / 0.12) * (o.crit ? 0.9 : 0.35) : 1;
      const size = Math.round(o.size * pop);
      ctx.globalAlpha = t < 0.35 ? t / 0.35 : 1;
      ctx.font = (o.crit ? '900 ' : '700 ') + size + 'px ' + FONT_UI;
      ctx.lineWidth = o.crit ? 5 : 4;
      ctx.strokeStyle = 'rgba(0,0,0,0.8)';
      ctx.strokeText(o.text, o.x, o.y);
      ctx.fillStyle = o.color;
      ctx.fillText(o.text, o.x, o.y);
    }
    ctx.globalAlpha = 1;
  },

  clear() { this.list.length = 0; },
};
