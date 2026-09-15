'use strict';
// effect tiers, the display refresh estimate and the AUTO governor that moves between tiers

// tiers 2, 4 and 6 keep the resolution cap of the old low, medium and high
// particles: share of burst and emitter particles, pool: live particle cap, texts: damage numbers on screen,
// shadows: enemy drop shadows
const QUALITY_TIERS = [
  { width: 960, particles: 0.18, pool: 650, texts: 25, shadows: false, glitch: false, glitchBands: 1, vignette: false, scanlines: false, blur: false, bolts: 20, beams: 12 },
  { width: 1120, particles: 0.25, pool: 900, texts: 40, shadows: false, glitch: false, glitchBands: 1, vignette: true, scanlines: false, blur: false, bolts: 30, beams: 16 },
  { width: 1280, particles: 0.35, pool: 1180, texts: 55, shadows: true, glitch: true, glitchBands: 2, vignette: true, scanlines: true, blur: false, bolts: 40, beams: 20 },
  { width: 1600, particles: 0.5, pool: 1600, texts: 70, shadows: true, glitch: true, glitchBands: 3, vignette: true, scanlines: true, blur: false, bolts: 50, beams: 30 },
  { width: 1920, particles: 0.65, pool: 2020, texts: 85, shadows: true, glitch: true, glitchBands: 3, vignette: true, scanlines: true, blur: true, bolts: 60, beams: 40 },
  { width: 2240, particles: 0.82, pool: 2500, texts: 100, shadows: true, glitch: true, glitchBands: 3, vignette: true, scanlines: true, blur: true, bolts: 60, beams: 60 },
  { width: 2560, particles: 1, pool: 3000, texts: 110, shadows: true, glitch: true, glitchBands: 3, vignette: true, scanlines: true, blur: true, bolts: 60, beams: 1e9 },
];

// energy saving, on by default. a frame that fits its budget still costs power, and AUTO only sees the CPU half of it,
// so on a fast machine it would fill 2560 px wide pictures forever. width and dpr cap the render resolution,
// tier is where AUTO stops climbing, calmFps paces menus and still pictures, awayFps a window in the background
const POWER_SAVE = { width: 1920, dpr: 1.5, tier: 5, calmFps: 30, awayFps: 8 };

// the three step names older code and older builds understand
const QUALITY_LEGACY = ['low', 'low', 'low', 'medium', 'medium', 'high', 'high'];

const REFRESH_RATES = [48, 50, 60, 72, 75, 90, 100, 120, 144, 165, 180, 200, 240, 280, 300, 360];

// display rate from the fastest fifth of the last 90 raw frame gaps, snapped to a common rate. A faster rate is
// believed after 1 s. A slower one only from frames outside gameplay (menus, pause, cards), where the game draws
// little or nothing, so its own missed frames or a busy gpu cannot pass for a slow display.
const Refresh = {
  gaps: new Float32Array(90),
  sorted: new Float32Array(90),
  n: 0,
  i: 0,
  last: 0,
  evalT: 0,
  hz: 0,
  ms: 0,
  cand: 0,
  candT: 0,

  sample(ts, calm) {
    const d = ts - this.last;
    this.last = ts;
    if (!(d > 0.4) || d > 120) return;
    this.gaps[this.i] = d;
    this.i = (this.i + 1) % this.gaps.length;
    if (this.n < this.gaps.length) this.n++;
    if (this.n < 30 || ts - this.evalT < 250) return;
    this.evalT = ts;
    const s = this.sorted.subarray(0, this.n);
    s.set(this.gaps.subarray(0, this.n));
    s.sort();
    const raw = 1000 / s[Math.floor(this.n * 0.2)];
    let rate = Math.round(raw), best = Infinity;
    for (let k = 0; k < REFRESH_RATES.length; k++) {
      const diff = Math.abs(REFRESH_RATES[k] - raw);
      if (diff <= REFRESH_RATES[k] * 0.03 && diff < best) { best = diff; rate = REFRESH_RATES[k]; }
    }
    if (!this.hz) this.hz = rate;
    if (rate === this.hz || (rate < this.hz && !calm)) {
      this.cand = 0;
    } else if (rate !== this.cand) {
      this.cand = rate;
      this.candT = ts;
    } else if (ts - this.candT >= 1000) {
      this.hz = rate;
      this.cand = 0;
      Governor.displayChanged(ts);
    }
    this.ms = 1000 / this.hz;
  },
};

// AUTO: records gaps and cpu work of drawn frames while playing, then steps the effect tier or the render
// resolution. Down is fast, up is slow, and a tier that failed in the last 90 s must hold longer before it is
// tried again. At the floor it locks to half the display rate, a steady 60 on 120 Hz beats a wobbly 85.
const Governor = {
  size: 1024,
  t: new Float64Array(1024),
  gap: new Float32Array(1024),
  work: new Float32Array(1024),
  late: new Uint8Array(1024),
  buf: new Float32Array(1024),
  i: 0,
  n: 0,
  evalT: 0,
  stepAt: 0,
  settleUntil: 0,
  cooldownUntil: 0,
  goodMs: 0,
  strikes: 0,
  upAt: -1e9,
  lastRealloc: -1e9,
  pace: 1,
  pacedAt: 0,
  steps: [],
  failedFx: [[], [], [], [], [], [], []],
  failedRes: [[], [], [], [], [], [], []],
  count: 0,
  lateShare: 0,
  w90: 0,
  w95: 0,

  clear() {
    this.n = 0;
    this.goodMs = 0;
    this.strikes = 0;
    this.pace = 1;
    this.steps.length = 0;
    for (let k = 0; k < 7; k++) {
      this.failedFx[k].length = 0;
      this.failedRes[k].length = 0;
    }
  },

  // failures and steps were judged against the old frame budget, so they no longer count
  displayChanged(now) {
    this.steps.length = 0;
    this.pace = 1;
    for (let k = 0; k < 7; k++) {
      this.failedFx[k].length = 0;
      this.failedRes[k].length = 0;
    }
    this.stepAt = now;
    this.settle(now);
  },

  // frames right after a state change, a district load or a canvas reallocation say nothing about the tier
  settle(now) {
    this.settleUntil = now + 750;
    this.goodMs = 0;
  },

  record(now, gap, work, late) {
    if (now < this.settleUntil) return;
    const i = this.i;
    this.t[i] = now;
    this.gap[i] = gap;
    this.work[i] = work;
    this.late[i] = late ? 1 : 0;
    this.i = (i + 1) % this.size;
    if (this.n < this.size) this.n++;
  },

  // late share and work percentiles over the last ms, never reaching back before the latest step;
  // with spikes, up to three very long gaps (garbage collection, loading) are not counted as late
  measure(now, ms, spikes, T, withWork) {
    const from = Math.max(now - ms, this.stepAt);
    let count = 0, late = 0, skipped = 0, m = 0;
    for (let k = 0; k < this.n; k++) {
      const j = (this.i - 1 - k + this.size) % this.size;
      if (this.t[j] < from) break;
      count++;
      if (this.late[j]) {
        if (spikes && skipped < 3 && this.gap[j] > 4 * T) skipped++;
        else late++;
      }
      if (withWork) this.buf[m++] = this.work[j];
    }
    this.count = count;
    this.lateShare = count ? late / count : 0;
    if (m) {
      const b = this.buf.subarray(0, m);
      b.sort();
      this.w90 = b[Math.floor(m * 0.9)];
      this.w95 = b[Math.floor(m * 0.95)];
    } else {
      this.w90 = 0;
      this.w95 = 0;
    }
  },

  update(now, g) {
    if (now - this.evalT < 250) return;
    this.evalT = now;
    if (g.state !== 'playing' || document.hidden || now < this.settleUntil || now < this.cooldownUntil) return;
    const V = Refresh.ms || 16.7;
    const limit = SaveSystem.data.settings.fpsLimit | 0;
    const T = Math.max(V, limit > 0 ? 1000 / limit : 0) * this.pace;
    this.measure(now, 1000, false, T, false);
    // judge on at least half a second since the last step, however few frames a slow machine managed in it
    if (now - Math.max(this.stepAt, this.settleUntil) < 500 || this.count < 8) return;
    const late1 = this.lateShare;
    this.measure(now, 4000, false, T, false);
    const late4 = this.lateShare;
    this.measure(now, 2000, true, T, true);
    const late2 = this.lateShare, w90 = this.w90, w95 = this.w95;
    const cpu = w90 >= 0.7 * T;
    if (late1 >= 0.3 || w95 >= 1.25 * T) {
      this.strikes = 0;
      this.down(now, g, 2, cpu);
      this.cooldownUntil = now + 1500;
    } else if (late2 >= 0.06 || w90 >= 0.9 * T) {
      // two bad checks in a row, one cluster of hitches is not worth a step
      if (++this.strikes < 2) return;
      this.strikes = 0;
      this.down(now, g, 1, cpu);
      this.cooldownUntil = now + 2000;
    } else if (late4 <= 0.02 && w95 <= 0.75 * T) {
      this.strikes = 0;
      this.goodMs += 250;
      if (this.goodMs >= this.hold(now, g)) {
        this.goodMs = 0;
        if (this.up(now, g)) this.cooldownUntil = now + 3000;
      }
    } else {
      this.strikes = 0;
      this.goodMs = 0;
    }
  },

  down(now, g, n, cpu) {
    this.goodMs = 0;
    // failing within seconds of going up counts double, so borderline tiers stop being retried every few seconds
    const quick = now - this.upAt < 8000;
    this.stepAt = now;
    for (let k = 0; k < n; k++) {
      const r = this.lowerRes(g);
      // resolution first when the gpu is the bottleneck, effects first when the cpu is
      if (r >= 0 && (!cpu || g.tier === 0)) {
        // effects would barely help the gpu, so wait for the reallocation cooldown instead of dropping them
        if (now - this.lastRealloc < 2500) break;
        this.mark(this.failedRes[g.resTier], now, quick);
        this.steps.push({ kind: 'res', from: g.resTier });
        g.setResTier(r);
        this.lastRealloc = now;
        this.settle(now);
      } else if (g.tier > 0) {
        this.mark(this.failedFx[g.tier], now, quick);
        this.steps.push({ kind: 'fx', from: g.tier });
        g.setTier(g.tier - 1);
      } else if (this.pace === 1) {
        this.pace = 2;
        this.pacedAt = now;
        this.steps.push({ kind: 'pace', from: 1 });
        this.settle(now);
        break;
      } else {
        break;
      }
    }
    if (g.debug) g.callout('AUTO T' + g.tier + ' R' + g.resTier + (this.pace > 1 ? ' HALF RATE' : ''), '#5dff9a');
  },

  up(now, g) {
    const s = this.steps[this.steps.length - 1];
    const ceiling = g.autoCeiling();
    const autoRes = SaveSystem.data.settings.resolution === 'auto';
    if (s && s.kind === 'pace') {
      if (now - this.pacedAt < 30000) return false;
      this.pace = 1;
      this.settle(now);
    } else if (s && s.kind === 'res') {
      if (now - this.lastRealloc < 2500) return false;
      g.setResTier(Math.min(s.from, ceiling));
      this.lastRealloc = now;
      this.settle(now);
    } else if (g.tier < ceiling) {
      g.setTier(g.tier + 1);
    } else if (!s && autoRes && g.resTier < ceiling && g.renderWidth(ceiling) > g.renderWidth(g.resTier)) {
      if (now - this.lastRealloc < 2500) return false;
      g.setResTier(ceiling);
      this.lastRealloc = now;
      this.settle(now);
    } else {
      if (s) this.steps.pop();
      return false;
    }
    if (s) this.steps.pop();
    this.stepAt = now;
    this.upAt = now;
    if (g.debug) g.callout('AUTO T' + g.tier + ' R' + g.resTier + (this.pace > 1 ? ' HALF RATE' : ''), '#5dff9a');
    return true;
  },

  // next lower resolution tier that really renders fewer pixels, or -1
  lowerRes(g) {
    if (g.resTier <= 0 || SaveSystem.data.settings.resolution !== 'auto') return -1;
    const w = g.renderWidth(g.resTier);
    for (let r = g.resTier - 1; r >= 0; r--) if (g.renderWidth(r) < w) return r;
    return -1;
  },

  mark(list, now, quick) {
    while (list.length && now - list[0] > 180000) list.shift();
    list.push(now);
    if (quick) list.push(now);
  },

  // 5 s, doubled for every failure of the next tier in the last three minutes, at most a minute
  hold(now, g) {
    const s = this.steps[this.steps.length - 1];
    const list = s && s.kind === 'res' ? this.failedRes[s.from] : s && s.kind === 'pace' ? null : this.failedFx[Math.min(6, g.tier + 1)];
    if (!list) return 5000;
    let recent = 0;
    for (let k = 0; k < list.length; k++) if (now - list[k] < 180000) recent++;
    return Math.min(60000, 5000 * Math.pow(2, recent));
  },
};
