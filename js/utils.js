'use strict';
// shared constants and helpers

const TAU = Math.PI * 2;
// the visible play area; the width changes with the chosen aspect ratio
let VIEW_W = 1600;
const VIEW_H = 900;
const BASE_VIEW_W = 1600;
const FONT_UI = "'Segoe UI', 'SF Pro Display', -apple-system, 'Helvetica Neue', Arial, sans-serif";
const FONT_MONO = "'SF Mono', 'Cascadia Mono', Menlo, Consolas, 'Courier New', monospace";

const RARITY = {
  common: { name: 'COMMON', color: '#9fb6cc', weight: 100 },
  rare: { name: 'RARE', color: '#3da5ff', weight: 42 },
  epic: { name: 'EPIC', color: '#b84dff', weight: 16 },
  legendary: { name: 'LEGENDARY', color: '#ffb627', weight: 5 },
};

const U = {
  // safari reports itself as safari only when no other engine claims the ua
  isSafari() {
    const ua = navigator.userAgent;
    return /Safari/.test(ua) && !/Chrome|Chromium|Edg|OPR|Firefox/.test(ua);
  },

  rand(a, b) { return a + Math.random() * (b - a); },
  randInt(a, b) { return Math.floor(a + Math.random() * (b - a + 1)); },
  chance(p) { return Math.random() < p; },
  pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; },
  clamp(v, a, b) { return v < a ? a : v > b ? b : v; },
  lerp(a, b, t) { return a + (b - a) * t; },
  dist(ax, ay, bx, by) { return Math.hypot(bx - ax, by - ay); },
  dist2(ax, ay, bx, by) { const dx = bx - ax, dy = by - ay; return dx * dx + dy * dy; },
  angle(ax, ay, bx, by) { return Math.atan2(by - ay, bx - ax); },
  angleDiff(a, b) {
    let d = (b - a) % TAU;
    if (d > Math.PI) d -= TAU;
    else if (d < -Math.PI) d += TAU;
    return d;
  },
  rotateTowards(a, target, maxStep) {
    const d = U.angleDiff(a, target);
    return Math.abs(d) <= maxStep ? target : a + Math.sign(d) * maxStep;
  },
  approach(v, t, step) { return v < t ? Math.min(v + step, t) : Math.max(v - step, t); },
  damp(current, target, rate, dt) { return target + (current - target) * Math.exp(-rate * dt); },
  easeOutCubic(t) { return 1 - Math.pow(1 - t, 3); },
  easeInCubic(t) { return t * t * t; },
  easeInOut(t) { return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; },
  easeOutBack(t) {
    const c1 = 1.70158, c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  },

  weighted(items, weightOf) {
    let total = 0;
    for (const it of items) total += Math.max(0, weightOf(it));
    if (total <= 0) return null;
    let r = Math.random() * total;
    for (const it of items) {
      r -= Math.max(0, weightOf(it));
      if (r <= 0) return it;
    }
    return items[items.length - 1];
  },
  shuffle(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const t = arr[i]; arr[i] = arr[j]; arr[j] = t;
    }
    return arr;
  },

  formatTime(sec) {
    sec = Math.max(0, Math.floor(sec));
    const m = Math.floor(sec / 60), s = sec % 60;
    return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s;
  },
  formatNum(n) {
    n = Math.round(n);
    if (n >= 1e6) return (n / 1e6).toFixed(2) + 'M';
    if (n >= 1e5) return Math.round(n / 1e3) + 'k';
    if (n >= 1e4) return (n / 1e3).toFixed(1) + 'k';
    return String(n);
  },

  _rgbCache: new Map(),
  hexToRgb(hex) {
    let c = U._rgbCache.get(hex);
    if (c) return c;
    const h = hex.replace('#', '');
    const full = h.length === 3 ? h.split('').map(x => x + x).join('') : h;
    const n = parseInt(full, 16);
    c = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    U._rgbCache.set(hex, c);
    return c;
  },
  rgba(hex, a) {
    const c = U.hexToRgb(hex);
    return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')';
  },
  mix(hexA, hexB, t) {
    const a = U.hexToRgb(hexA), b = U.hexToRgb(hexB);
    const r = Math.round(U.lerp(a[0], b[0], t)), g = Math.round(U.lerp(a[1], b[1], t)), bl = Math.round(U.lerp(a[2], b[2], t));
    return '#' + ((1 << 24) | (r << 16) | (g << 8) | bl).toString(16).slice(1);
  },

  pointSegDist2(px, py, x1, y1, x2, y2) {
    const dx = x2 - x1, dy = y2 - y1;
    const len2 = dx * dx + dy * dy;
    let t = len2 > 0 ? ((px - x1) * dx + (py - y1) * dy) / len2 : 0;
    t = t < 0 ? 0 : t > 1 ? 1 : t;
    const cx = x1 + dx * t - px, cy = y1 + dy * t - py;
    return cx * cx + cy * cy;
  },

  // predictive aim: where to shoot so a projectile meets a moving target
  lead(sx, sy, tx, ty, tvx, tvy, speed, factor) {
    const d = Math.hypot(tx - sx, ty - sy);
    const t = d / Math.max(1, speed);
    const f = factor === undefined ? 1 : factor;
    return [tx + tvx * t * f, ty + tvy * t * f];
  },
};

// deterministic rng for map layouts
// ponytail: only map generation is seeded, gameplay calls Math.random directly; give each run its own seeded rng when replays or daily runs come
function makeRng(seed) {
  let s = seed >>> 0;
  const next = () => {
    s = (s + 0x6D2B79F5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    range: (a, b) => a + next() * (b - a),
    int: (a, b) => Math.floor(a + next() * (b - a + 1)),
    pick: arr => arr[Math.floor(next() * arr.length)],
    chance: p => next() < p,
  };
}

// uniform grid for fast neighbour lookups
class SpatialGrid {
  constructor(cellSize) {
    this.cs = cellSize;
    this.cols = 1;
    this.rows = 1;
    this.cells = [[]];
    this.used = [];
    this.stamp = 1;
  }
  resize(w, h) {
    this.cols = Math.ceil(w / this.cs) + 1;
    this.rows = Math.ceil(h / this.cs) + 1;
    this.cells = new Array(this.cols * this.rows);
    for (let i = 0; i < this.cells.length; i++) this.cells[i] = [];
    this.used.length = 0;
  }
  clear() {
    for (let i = 0; i < this.used.length; i++) this.cells[this.used[i]].length = 0;
    this.used.length = 0;
  }
  _push(i, e) {
    const cell = this.cells[i];
    if (cell.length === 0) this.used.push(i);
    cell.push(e);
  }
  insert(e) {
    const cs = this.cs, maxX = this.cols - 1, maxY = this.rows - 1;
    if (e.r <= 32) {
      const cx = U.clamp(Math.floor(e.x / cs), 0, maxX);
      const cy = U.clamp(Math.floor(e.y / cs), 0, maxY);
      this._push(cy * this.cols + cx, e);
      return;
    }
    const x0 = U.clamp(Math.floor((e.x - e.r) / cs), 0, maxX), x1 = U.clamp(Math.floor((e.x + e.r) / cs), 0, maxX);
    const y0 = U.clamp(Math.floor((e.y - e.r) / cs), 0, maxY), y1 = U.clamp(Math.floor((e.y + e.r) / cs), 0, maxY);
    for (let cy = y0; cy <= y1; cy++) {
      for (let cx = x0; cx <= x1; cx++) this._push(cy * this.cols + cx, e);
    }
  }
  query(x, y, r, out) {
    out.length = 0;
    const stamp = ++this.stamp;
    const cs = this.cs, rr = r + 32, maxX = this.cols - 1, maxY = this.rows - 1;
    const x0 = U.clamp(Math.floor((x - rr) / cs), 0, maxX), x1 = U.clamp(Math.floor((x + rr) / cs), 0, maxX);
    const y0 = U.clamp(Math.floor((y - rr) / cs), 0, maxY), y1 = U.clamp(Math.floor((y + rr) / cs), 0, maxY);
    for (let cy = y0; cy <= y1; cy++) {
      for (let cx = x0; cx <= x1; cx++) {
        const cell = this.cells[cy * this.cols + cx];
        for (let i = 0; i < cell.length; i++) {
          const e = cell[i];
          if (e._qs !== stamp) { e._qs = stamp; out.push(e); }
        }
      }
    }
    return out;
  }
}

// tiny coroutine runner used by boss attack patterns
class Coroutine {
  constructor(gen) {
    this.gen = gen;
    this.wait = 0;
    this.done = false;
  }
  step(dt) {
    if (this.done) return true;
    if (this.wait > 0) {
      this.wait -= dt;
      if (this.wait > 0) return false;
    }
    const r = this.gen.next(dt);
    if (r.done) { this.done = true; return true; }
    this.wait = typeof r.value === 'number' ? r.value : 0;
    return false;
  }
}
