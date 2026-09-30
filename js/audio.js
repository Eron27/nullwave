'use strict';
// procedural sound effects and generative music, no audio files needed

// sound effects per second the shared budget allows, and how many may burst at once
const VOICE_RATE = 45;
const VOICE_BURST = 24;
// sounds heard hundreds of times a run: every shot varies in pitch, level and brightness so volleys never repeat
const SFX_WEAPON = new Set(['pistol', 'rifle', 'shotgun', 'rail', 'zap', 'blade', 'drone', 'missile', 'blackhole']);
const SFX_PRIO = new Set(['levelup', 'select', 'uiHover', 'uiClick', 'uiBack', 'uiError', 'purchase', 'bossIntro', 'playerHurt', 'shieldBreak',
  'laserWarn', 'sniperAim', 'revive', 'warning', 'alarm', 'portal', 'phase', 'bossDeath', 'gameOver', 'victory', 'chest', 'ability']);

const AudioSys = {
  ctx: null,
  master: null,
  sfxBus: null,
  musicBus: null,
  noiseBuf: null,
  vol: { master: 0.8, music: 0.5, sfx: 0.8 },
  lastPlayed: Object.create(null),
  ducked: false,
  tokens: VOICE_BURST,
  tokenT: 0,
  // reusable options for sounds played per kill or pickup, so hot paths build no object
  opt: { big: false, pitch: 0, lvl: 1, evo: false },
  // per-play variation read by tone and noise: pitch, gain and filter multipliers, and how often the sound played
  pv: 1,
  gv: 1,
  lv: 1,
  count: 0,
  counts: Object.create(null),

  init() {
    if (this.ctx) return true;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    try { this.ctx = new AC(); } catch (e) { return false; }
    const c = this.ctx;
    const comp = c.createDynamicsCompressor();
    comp.threshold.value = -12;
    comp.knee.value = 10;
    comp.ratio.value = 5;
    comp.attack.value = 0.003;
    comp.release.value = 0.18;
    this.master = c.createGain();
    this.sfxBus = c.createGain();
    this.musicBus = c.createGain();
    this.sfxBus.connect(this.master);
    this.musicBus.connect(this.master);
    this.master.connect(comp);
    comp.connect(c.destination);
    const len = c.sampleRate;
    this.noiseBuf = c.createBuffer(1, len, c.sampleRate);
    const d = this.noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    this.applyVolumes();
    return true;
  },

  unlock() {
    if (!this.init()) return;
    this.wake();
  },

  // with nothing audible the context is suspended, so the audio thread and the sound device can rest
  silent() {
    return this.vol.master <= 0 || (this.vol.music <= 0 && this.vol.sfx <= 0);
  },

  sleep() {
    if (this.ctx && this.ctx.state === 'running') this.ctx.suspend();
  },

  wake() {
    const c = this.ctx;
    if (!c || document.hidden || this.silent()) return;
    // the music scheduler stops itself on a suspended context, so it restarts once the context really runs
    const go = () => { if (Music.wanted && !Music.timer) Music.start(); };
    if (c.state !== 'running') {
      const p = c.resume();
      if (p && p.then) p.then(go, () => {});
    } else go();
  },

  setVolumes(v) {
    Object.assign(this.vol, v);
    this.applyVolumes();
  },

  applyVolumes() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.master.gain.setTargetAtTime(this.vol.master, t, 0.02);
    this.sfxBus.gain.setTargetAtTime(this.vol.sfx * 0.9, t, 0.02);
    this.musicBus.gain.setTargetAtTime(this.vol.music * 0.5 * (this.ducked ? 0.35 : 1), t, 0.12);
    if (this.silent()) this.sleep();
    else this.wake();
  },

  duck(on) {
    this.ducked = on;
    this.applyVolumes();
  },

  env(g, t0, vol, attack, dur) {
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t0 + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + Math.max(dur, attack + 0.01));
  },

  tone(o) {
    const c = this.ctx;
    const t0 = o.at !== undefined ? o.at : c.currentTime + (o.delay || 0);
    const osc = c.createOscillator();
    osc.type = o.type || 'sine';
    const pv = o.bus ? 1 : this.pv;
    osc.frequency.setValueAtTime(o.f * pv, t0);
    if (o.f2) osc.frequency.exponentialRampToValueAtTime(Math.max(1, o.f2 * pv), t0 + (o.slide || o.dur));
    if (o.detune) osc.detune.value = o.detune;
    const g = c.createGain();
    this.env(g, t0, (o.vol === undefined ? 0.2 : o.vol) * (o.bus ? 1 : this.gv), o.attack || 0.004, o.dur);
    let node = osc;
    if (o.lp) {
      const fl = c.createBiquadFilter();
      fl.type = 'lowpass';
      fl.frequency.setValueAtTime(o.lp * (o.bus ? 1 : this.lv), t0);
      if (o.lp2) fl.frequency.exponentialRampToValueAtTime(o.lp2, t0 + o.dur);
      fl.Q.value = o.q || 0.7;
      node.connect(fl);
      node = fl;
    }
    node.connect(g);
    g.connect(o.bus || this.sfxBus);
    osc.start(t0);
    osc.stop(t0 + o.dur + 0.05);
  },

  noise(o) {
    const c = this.ctx;
    const t0 = o.at !== undefined ? o.at : c.currentTime + (o.delay || 0);
    const src = c.createBufferSource();
    src.buffer = this.noiseBuf;
    src.loop = true;
    const fl = c.createBiquadFilter();
    fl.type = o.filter || 'lowpass';
    const fv = o.bus ? 1 : this.lv;
    fl.frequency.setValueAtTime((o.f || 2000) * fv, t0);
    if (o.f2) fl.frequency.exponentialRampToValueAtTime(o.f2 * fv, t0 + o.dur);
    fl.Q.value = o.q || 0.8;
    const g = c.createGain();
    this.env(g, t0, (o.vol === undefined ? 0.2 : o.vol) * (o.bus ? 1 : this.gv), o.attack || 0.004, o.dur);
    src.connect(fl);
    fl.connect(g);
    g.connect(o.bus || this.sfxBus);
    src.start(t0, Math.random() * 0.5);
    src.stop(t0 + o.dur + 0.05);
  },

  play(name, opts) {
    const c = this.ctx;
    if (!c || c.state !== 'running') return;
    if (this.vol.master <= 0 || this.vol.sfx <= 0) return;
    const def = SFX[name];
    if (!def) return;
    // menu sounds (ui*) have their own switch; read live here so no caller can miss it
    if (name.startsWith('ui') && typeof SaveSystem !== 'undefined' && SaveSystem.data && SaveSystem.data.settings.uiSounds === false) return;
    const now = c.currentTime;
    const gap = def.gap === undefined ? 0.02 : def.gap;
    const last = this.lastPlayed[name];
    if (last !== undefined && now - last < gap) return;
    // one budget for all effects: a dense fight asked for about a thousand audio nodes a second, far past what anyone
    // can hear apart. warnings, menus and big moments always play
    if (!SFX_PRIO.has(name)) {
      this.tokens = Math.min(VOICE_BURST, this.tokens + (now - this.tokenT) * VOICE_RATE);
      this.tokenT = now;
      if (this.tokens < 1) return;
      this.tokens--;
    }
    this.lastPlayed[name] = now;
    // menus stay exact, weapons vary most, everything else a little
    const k = name.startsWith('ui') ? 0 : SFX_WEAPON.has(name) ? 1 : 0.5;
    this.pv = 1 + (Math.random() * 2 - 1) * 0.055 * k;
    this.gv = 1 + (Math.random() * 2 - 1) * 0.16 * k;
    this.lv = 1 + (Math.random() * 2 - 1) * 0.25 * k;
    this.count = this.counts[name] = (this.counts[name] || 0) + 1;
    try { def.fn(this, opts || {}); } catch (e) { /* ignore audio glitches */ }
    this.pv = this.gv = this.lv = 1;
  },

  // a weapon's options for its shot sound, reusing one object: higher levels and evolutions sound heavier
  wopt(w) {
    const o = this.opt;
    o.big = false;
    o.pitch = 0;
    o.lvl = w ? w.level : 1;
    o.evo = !!(w && w.evolved);
    return o;
  },

  heavy(o) { return 1 - 0.035 * ((o.lvl || 1) - 1) - (o.evo ? 0.12 : 0); },
};

const SFX = {
  // weapons: the base shot plus layers that come and go (a mechanism click every few shots, a heavier body with
  // level and evolution), so a long volley has a rhythm instead of one repeated tone
  pistol: { gap: 0.03, fn: (A, o) => {
    const h = A.heavy(o);
    A.tone({ type: A.count % 3 ? 'square' : 'triangle', f: 920 * h, f2: 340 * h, dur: 0.09, vol: 0.05, lp: 3000 });
    A.tone({ type: 'sine', f: 1800 * h, f2: 700 * h, dur: 0.05, vol: 0.04 });
    if (A.count % 4 === 0) A.noise({ filter: 'highpass', f: 5200, dur: 0.025, vol: 0.035 });
    if (o.evo) A.tone({ type: 'sine', f: 240, f2: 80, dur: 0.12, vol: 0.07 });
  } },
  rifle: { gap: 0.045, fn: (A, o) => {
    const h = A.heavy(o);
    A.tone({ type: A.count % 2 ? 'sawtooth' : 'square', f: (1300 + Math.random() * 200) * h, f2: 420 * h, dur: 0.06, vol: 0.03, lp: 2600 });
    if (A.count % 5 === 0) A.noise({ filter: 'bandpass', f: 2600, dur: 0.04, vol: 0.035, q: 3 });
    if (o.lvl >= 4 && A.count % 3 === 0) A.tone({ type: 'sine', f: 160, f2: 70, dur: 0.05, vol: 0.035 });
    if (o.evo) A.tone({ type: 'sine', f: 2600, f2: 1900, dur: 0.04, vol: 0.016 });
  } },
  shotgun: { gap: 0.08, fn: (A, o) => {
    const h = A.heavy(o);
    A.noise({ f: 3200, f2: 300, dur: 0.22, vol: 0.28 });
    A.tone({ type: 'square', f: 180 * h, f2: 55 * h, dur: 0.14, vol: 0.1, lp: 900 });
    // the pump: a two-part mechanical rack after every blast
    A.noise({ filter: 'bandpass', f: 1700, dur: 0.04, vol: 0.05, q: 4, delay: 0.2 });
    A.noise({ filter: 'bandpass', f: 1200, dur: 0.05, vol: 0.05, q: 4, delay: 0.27 });
    if (o.evo) A.tone({ type: 'sine', f: 90, f2: 32, dur: 0.3, vol: 0.18 });
  } },
  rail: { gap: 0.1, fn: (A, o) => {
    const h = A.heavy(o);
    A.tone({ type: 'sawtooth', f: 180 * h, f2: 2400 * h, dur: 0.07, vol: 0.08, lp: 5000 });
    A.noise({ filter: 'highpass', f: 1200, f2: 5000, dur: 0.35, vol: 0.14, delay: 0.03 });
    A.tone({ type: 'sine', f: 110 * h, f2: 38, dur: 0.4, vol: 0.32, delay: 0.02 });
    // the coils recharging after the shot
    A.tone({ type: 'sine', f: 300, f2: 900, dur: 0.5, vol: 0.02, delay: 0.25 });
    if (o.evo) A.noise({ filter: 'bandpass', f: 700, f2: 200, dur: 0.5, vol: 0.12, q: 1.2, delay: 0.05 });
  } },
  zap: { gap: 0.06, fn: (A, o) => {
    A.tone({ type: 'square', f: (2200 + Math.random() * 600) * A.heavy(o), f2: 260, dur: 0.14, vol: 0.05, lp: 6000 });
    A.noise({ filter: 'bandpass', f: 3000 + Math.random() * 2400, dur: 0.1, vol: 0.08, q: 2 });
    if (A.count % 3 === 0) A.noise({ filter: 'highpass', f: 6000, dur: 0.06, vol: 0.04, delay: 0.04 });
  } },
  blade: { gap: 0.07, fn: (A) => {
    A.tone({ type: 'triangle', f: 700 + Math.random() * 200, f2: 1100, dur: 0.05, vol: 0.035 });
  } },
  drone: { gap: 0.06, fn: (A) => {
    A.tone({ type: 'square', f: 1500, f2: 900, dur: 0.035, vol: 0.022, lp: 4000 });
  } },
  missile: { gap: 0.07, fn: (A) => {
    A.noise({ filter: 'bandpass', f: 1400, f2: 700, dur: 0.22, vol: 0.06, q: 1.5 });
  } },
  blackhole: { gap: 0.2, fn: (A) => {
    A.tone({ type: 'sine', f: 320, f2: 45, dur: 0.9, vol: 0.2 });
    A.noise({ f: 900, f2: 80, dur: 0.9, vol: 0.12 });
  } },
  implode: { gap: 0.12, fn: (A) => {
    A.tone({ type: 'sine', f: 70, f2: 28, dur: 0.5, vol: 0.35 });
    A.noise({ f: 1800, f2: 120, dur: 0.4, vol: 0.2 });
  } },
  hit: { gap: 0.035, fn: (A) => {
    A.tone({ type: 'square', f: 260 + Math.random() * 120, f2: 110, dur: 0.05, vol: 0.035, lp: 1800 });
  } },
  crit: { gap: 0.05, fn: (A) => {
    A.tone({ type: 'triangle', f: 1900, f2: 900, dur: 0.09, vol: 0.06 });
    A.tone({ type: 'square', f: 420, f2: 140, dur: 0.06, vol: 0.04, lp: 2000 });
  } },
  block: { gap: 0.07, fn: (A) => {
    A.tone({ type: 'square', f: 2600, f2: 2100, dur: 0.05, vol: 0.035, lp: 6000 });
    A.tone({ type: 'triangle', f: 1250, dur: 0.12, vol: 0.04 });
  } },
  // juice: a slight random detune keeps rapid kills from sounding like one looped sample, a streak lifts the pitch
  // up to half an octave and big frames get a low body
  enemyDie: { gap: 0.035, fn: (A, o) => {
    const k = Math.pow(2, (Math.min(40, o.pitch || 0) / 80) + (Math.random() - 0.5) * 0.12);
    A.noise({ filter: 'bandpass', f: 1500 * k, f2: 260, dur: 0.16, vol: 0.09, q: 1.2 });
    A.tone({ type: 'square', f: 480 * k, f2: 70, dur: 0.12, vol: 0.035, lp: 1600 });
    if (o.big) A.tone({ type: 'sine', f: 140, f2: 45, dur: 0.22, vol: 0.18 });
  } },
  eliteDie: { gap: 0.1, fn: (A) => {
    A.tone({ type: 'sine', f: 110, f2: 30, dur: 0.55, vol: 0.42 });
    A.noise({ f: 4200, f2: 120, dur: 0.45, vol: 0.26 });
    A.tone({ type: 'triangle', f: 1760, f2: 880, dur: 0.18, vol: 0.06, delay: 0.02 });
  } },
  explosion: { gap: 0.06, fn: (A, o) => {
    const big = o.big ? 1.6 : 1;
    A.noise({ f: 2600, f2: 90, dur: 0.5 * big, vol: 0.3 * Math.min(1.3, big) });
    A.tone({ type: 'sine', f: 130, f2: 32, dur: 0.45 * big, vol: 0.38 });
  } },
  playerHurt: { gap: 0.15, fn: (A) => {
    A.tone({ type: 'sawtooth', f: 240, f2: 70, dur: 0.28, vol: 0.14, lp: 1400 });
    A.noise({ f: 1500, f2: 200, dur: 0.2, vol: 0.14 });
  } },
  shieldBreak: { gap: 0.15, fn: (A) => {
    A.tone({ type: 'triangle', f: 1800, f2: 400, dur: 0.3, vol: 0.12 });
    A.noise({ filter: 'highpass', f: 3000, dur: 0.25, vol: 0.1 });
  } },
  dash: { gap: 0.08, fn: (A) => {
    A.noise({ filter: 'bandpass', f: 700, f2: 3200, dur: 0.18, vol: 0.14, q: 1.4 });
    A.tone({ type: 'sine', f: 320, f2: 720, dur: 0.1, vol: 0.04 });
  } },
  // quick successive pickups climb two octaves in semitone steps; every fourth adds a quiet octave sparkle
  pickup: { gap: 0.025, fn: (A, o) => {
    const p = Math.min(24, o.pitch || 0);
    const f = 660 * Math.pow(2, p / 12);
    A.tone({ type: 'sine', f, dur: 0.07, vol: 0.035 });
    if (p > 0 && p % 4 === 0) A.tone({ type: 'triangle', f: f * 2, dur: 0.09, vol: 0.018, delay: 0.02 });
  } },
  heal: { gap: 0.2, fn: (A) => {
    A.tone({ type: 'sine', f: 520, f2: 1040, dur: 0.28, vol: 0.09 });
    A.tone({ type: 'triangle', f: 780, f2: 1560, dur: 0.24, vol: 0.05, delay: 0.06 });
  } },
  shard: { gap: 0.05, fn: (A) => {
    A.tone({ type: 'triangle', f: 1320, dur: 0.1, vol: 0.06 });
    A.tone({ type: 'triangle', f: 1760, dur: 0.14, vol: 0.05, delay: 0.05 });
  } },
  levelup: { gap: 0.3, fn: (A) => {
    [523, 659, 784, 1046, 1318].forEach((f, i) => A.tone({ type: 'triangle', f, dur: 0.22, vol: 0.1, delay: i * 0.055 }));
    A.noise({ filter: 'highpass', f: 2000, f2: 8000, dur: 0.5, vol: 0.05 });
  } },
  select: { gap: 0.1, fn: (A, o) => {
    const r = o.rarity || 'common';
    const base = r === 'legendary' ? 660 : r === 'epic' ? 587 : r === 'rare' ? 523 : 440;
    [1, 1.25, 1.5, 2].forEach((m, i) => A.tone({ type: 'triangle', f: base * m, dur: 0.18, vol: 0.08, delay: i * 0.045 }));
    if (r === 'legendary') A.noise({ filter: 'highpass', f: 4000, f2: 9000, dur: 0.8, vol: 0.07 });
  } },
  uiHover: { gap: 0.04, fn: (A) => { A.tone({ type: 'sine', f: 1400, dur: 0.03, vol: 0.02 }); } },
  uiClick: { gap: 0.05, fn: (A) => { A.tone({ type: 'square', f: 700, f2: 1300, dur: 0.06, vol: 0.04, lp: 3000 }); } },
  uiBack: { gap: 0.05, fn: (A) => { A.tone({ type: 'triangle', f: 700, f2: 380, dur: 0.09, vol: 0.06 }); } },
  uiError: { gap: 0.1, fn: (A) => { A.tone({ type: 'square', f: 180, dur: 0.15, vol: 0.05, lp: 900 }); } },
  purchase: { gap: 0.1, fn: (A) => {
    [880, 1175, 1568].forEach((f, i) => A.tone({ type: 'triangle', f, dur: 0.16, vol: 0.08, delay: i * 0.05 }));
  } },
  bossIntro: { gap: 1, fn: (A) => {
    A.tone({ type: 'sine', f: 55, dur: 2.6, vol: 0.4, attack: 0.6 });
    A.tone({ type: 'sawtooth', f: 55, f2: 110, dur: 2.2, vol: 0.06, attack: 1.2, lp: 400, lp2: 1800 });
    A.noise({ filter: 'highpass', f: 200, f2: 6000, dur: 2.0, vol: 0.08, attack: 1.6 });
    A.tone({ type: 'sine', f: 90, f2: 30, dur: 1.2, vol: 0.5, delay: 2.1 });
    A.noise({ f: 1800, f2: 60, dur: 1.0, vol: 0.3, delay: 2.1 });
  } },
  slam: { gap: 0.2, fn: (A) => {
    A.tone({ type: 'sine', f: 95, f2: 28, dur: 0.7, vol: 0.5 });
    A.noise({ f: 700, f2: 60, dur: 0.6, vol: 0.35 });
  } },
  charge: { gap: 0.3, fn: (A) => {
    A.tone({ type: 'sawtooth', f: 90, f2: 420, dur: 0.7, vol: 0.08, lp: 600, lp2: 3000 });
  } },
  laserWarn: { gap: 0.3, fn: (A) => {
    A.tone({ type: 'sawtooth', f: 220, f2: 1400, dur: 0.9, vol: 0.05, lp: 800, lp2: 4000 });
  } },
  laser: { gap: 0.3, fn: (A, o) => {
    const d = o.dur || 1.5;
    A.tone({ type: 'sawtooth', f: 92, dur: d, vol: 0.09, lp: 1000, attack: 0.05 });
    A.tone({ type: 'square', f: 184, dur: d, vol: 0.03, lp: 1600, attack: 0.05 });
  } },
  teleport: { gap: 0.1, fn: (A) => {
    A.tone({ type: 'sine', f: 2200, f2: 180, dur: 0.22, vol: 0.08 });
    A.tone({ type: 'square', f: 120, f2: 1400, dur: 0.16, vol: 0.025, lp: 3000 });
  } },
  enemyShoot: { gap: 0.06, fn: (A) => {
    A.tone({ type: 'square', f: 640, f2: 260, dur: 0.08, vol: 0.022, lp: 1800 });
  } },
  sniperAim: { gap: 0.4, fn: (A) => {
    A.tone({ type: 'sine', f: 900, f2: 2200, dur: 1.0, vol: 0.025, attack: 0.3 });
  } },
  sniperShot: { gap: 0.12, fn: (A) => {
    A.noise({ filter: 'highpass', f: 2500, dur: 0.14, vol: 0.12 });
    A.tone({ type: 'square', f: 1900, f2: 180, dur: 0.12, vol: 0.05, lp: 5000 });
  } },
  mortar: { gap: 0.15, fn: (A) => {
    A.tone({ type: 'sine', f: 180, f2: 420, dur: 0.18, vol: 0.08 });
  } },
  revive: { gap: 0.5, fn: (A) => {
    A.tone({ type: 'sine', f: 300, f2: 620, dur: 1.1, vol: 0.05, attack: 0.3 });
  } },
  warning: { gap: 0.8, fn: (A) => {
    A.tone({ type: 'square', f: 460, dur: 0.1, vol: 0.05, lp: 1500 });
    A.tone({ type: 'square', f: 460, dur: 0.1, vol: 0.05, lp: 1500, delay: 0.16 });
  } },
  alarm: { gap: 1, fn: (A) => {
    for (let i = 0; i < 3; i++) {
      A.tone({ type: 'sawtooth', f: 880, dur: 0.16, vol: 0.06, lp: 2500, delay: i * 0.36 });
      A.tone({ type: 'sawtooth', f: 660, dur: 0.16, vol: 0.06, lp: 2500, delay: i * 0.36 + 0.18 });
    }
  } },
  portal: { gap: 0.5, fn: (A) => {
    A.tone({ type: 'sine', f: 180, f2: 900, dur: 1.2, vol: 0.15 });
    A.tone({ type: 'triangle', f: 360, f2: 1800, dur: 1.0, vol: 0.06, delay: 0.1 });
    A.noise({ filter: 'highpass', f: 1000, f2: 8000, dur: 1.2, vol: 0.06 });
  } },
  phase: { gap: 1, fn: (A) => {
    A.tone({ type: 'sine', f: 42, dur: 1.6, vol: 0.5 });
    A.noise({ f: 4000, f2: 80, dur: 1.2, vol: 0.3 });
    A.tone({ type: 'sawtooth', f: 800, f2: 60, dur: 1.0, vol: 0.08, lp: 3000 });
  } },
  bossDeath: { gap: 1, fn: (A) => {
    A.tone({ type: 'sine', f: 120, f2: 25, dur: 2.2, vol: 0.55 });
    A.noise({ f: 5000, f2: 50, dur: 2.4, vol: 0.4 });
  } },
  gameOver: { gap: 1, fn: (A) => {
    A.tone({ type: 'sawtooth', f: 440, f2: 50, dur: 1.6, vol: 0.12, lp: 2000, lp2: 200 });
    A.tone({ type: 'sine', f: 220, f2: 40, dur: 1.8, vol: 0.2 });
  } },
  victory: { gap: 1, fn: (A) => {
    [523, 659, 784, 1046, 784, 1046, 1318, 1568].forEach((f, i) => A.tone({ type: 'triangle', f, dur: 0.4, vol: 0.09, delay: i * 0.11 }));
    A.tone({ type: 'sine', f: 130, dur: 2.2, vol: 0.2, attack: 0.1, delay: 0.1 });
  } },
  streak: { gap: 0.3, fn: (A) => {
    A.tone({ type: 'square', f: 660, f2: 1320, dur: 0.12, vol: 0.05, lp: 4000 });
    A.tone({ type: 'square', f: 990, f2: 1980, dur: 0.12, vol: 0.04, lp: 4000, delay: 0.08 });
  } },
  ability: { gap: 0.2, fn: (A) => {
    A.tone({ type: 'sawtooth', f: 160, f2: 60, dur: 0.5, vol: 0.14, lp: 1500 });
    A.noise({ f: 5000, f2: 200, dur: 0.45, vol: 0.2 });
    A.tone({ type: 'sine', f: 1200, f2: 300, dur: 0.3, vol: 0.06 });
  } },
  chest: { gap: 0.3, fn: (A) => {
    [784, 988, 1175, 1568].forEach((f, i) => A.tone({ type: 'triangle', f, dur: 0.2, vol: 0.08, delay: i * 0.07 }));
  } },
  corrupt: { gap: 0.25, fn: (A) => {
    A.tone({ type: 'square', f: 90 + Math.random() * 60, f2: 45, dur: 0.25, vol: 0.05, lp: 700 });
    A.noise({ filter: 'bandpass', f: 600, dur: 0.2, vol: 0.05, q: 3 });
  } },
};

const CHORDS = {
  min: [0, 3, 7], maj: [0, 4, 7], sus: [0, 5, 7], dim: [0, 3, 6],
  min7: [0, 3, 7, 10], maj7: [0, 4, 7, 11], sus2: [0, 2, 7], min9: [0, 3, 10, 14], add9: [0, 4, 7, 14],
};

// scale steps the lead is allowed to use, relative to the chord root
const LEAD_SCALES = {
  min: [0, 2, 3, 5, 7, 10], min7: [0, 2, 3, 5, 7, 10], min9: [0, 2, 3, 5, 7, 10], dim: [0, 3, 6, 10],
  maj: [0, 2, 4, 7, 9], maj7: [0, 2, 4, 7, 11], add9: [0, 2, 4, 7, 9], sus: [0, 2, 5, 7, 10], sus2: [0, 2, 5, 7, 9],
};

// four bar phrases, -1 is a rest; picked per mood so each district has its own hook
const LEAD_PHRASES = [
  [0, -1, 2, 3, -1, 2, 0, -1, -1, 4, 3, 2, -1, 0, -1, -1],
  [4, 3, 2, -1, 3, -1, 1, 0, -1, -1, 2, 3, 4, -1, 2, -1],
  [0, 2, -1, 4, -1, 3, -1, 2, 1, -1, 0, -1, -1, 2, -1, -1],
  [2, -1, -1, 0, 1, 2, 3, -1, 4, -1, 3, 2, -1, 1, -1, 0],
  [0, -1, 0, 2, -1, 4, -1, 5, -1, 4, -1, 2, 0, -1, -1, -1],
];

const Music = {
  wanted: false,
  timer: null,
  mood: 'menu',
  step: 0,
  nextTime: 0,
  intensity: 0,
  target: 0,

  moods: {
    menu: {
      bpm: 80, pad: 1, bass: 'long', arp: 'slow', kick: 0, hat: 0, snare: 0, lead: 0, calm: true,
      prog: [[57, 'min9'], [53, 'maj7'], [48, 'add9'], [55, 'sus2']],
    },
    streets: {
      bpm: 102, pad: 1, bass: 'eighth', arp: 'sixteenth', kick: 1, hat: 1, snare: 0, lead: 0, leadWave: 'square',
      prog: [[57, 'min'], [53, 'maj'], [48, 'maj'], [55, 'maj'], [57, 'min'], [53, 'maj'], [50, 'min7'], [55, 'sus']],
    },
    factory: {
      bpm: 110, pad: 1, bass: 'drive', arp: 'sixteenth', kick: 1, hat: 1, snare: 1, lead: 1, leadWave: 'sawtooth',
      prog: [[52, 'min'], [48, 'maj'], [50, 'min7'], [47, 'sus'], [52, 'min'], [55, 'dim'], [50, 'min'], [48, 'maj7']],
    },
    sublevel: {
      bpm: 96, pad: 1, bass: 'long', arp: 'slow', kick: 1, hat: 1, snare: 0, lead: 2, leadWave: 'triangle',
      prog: [[50, 'min9'], [45, 'maj7'], [48, 'sus2'], [43, 'min'], [50, 'min9'], [46, 'maj'], [48, 'sus'], [43, 'min7']],
    },
    spire: {
      bpm: 126, pad: 1, bass: 'drive', arp: 'sixteenth', kick: 1, hat: 2, snare: 1, lead: 3, leadWave: 'square',
      prog: [[59, 'min'], [55, 'maj'], [57, 'sus2'], [54, 'maj7'], [59, 'min7'], [57, 'maj'], [52, 'min'], [55, 'add9']],
    },
    datacenter: {
      bpm: 116, pad: 1, bass: 'drive', arp: 'sixteenth', kick: 1, hat: 2, snare: 1, lead: 4, leadWave: 'square',
      prog: [[54, 'min'], [50, 'maj'], [57, 'maj7'], [52, 'sus'], [54, 'min7'], [49, 'dim'], [57, 'maj'], [52, 'min']],
    },
    abyss: {
      bpm: 122, pad: 1, bass: 'drive', arp: 'sixteenth', kick: 1, hat: 2, snare: 1, lead: 1, leadWave: 'sawtooth',
      prog: [[57, 'min'], [58, 'maj'], [57, 'min'], [52, 'maj'], [57, 'min7'], [56, 'dim'], [53, 'min'], [52, 'maj']],
    },
    boss: {
      bpm: 134, pad: 1, bass: 'drive', arp: 'sixteenth', kick: 2, hat: 2, snare: 1, lead: 3, leadWave: 'sawtooth', floor: 0.62,
      prog: [[52, 'min'], [52, 'min'], [48, 'maj'], [50, 'maj'], [52, 'min7'], [51, 'dim'], [48, 'maj'], [50, 'sus']],
    },
    final: {
      bpm: 142, pad: 1, bass: 'drive', arp: 'sixteenth', kick: 2, hat: 2, snare: 1, lead: 4, leadWave: 'sawtooth', floor: 0.78,
      prog: [[57, 'min'], [58, 'maj'], [55, 'min'], [56, 'dim'], [57, 'min7'], [58, 'maj7'], [53, 'min'], [56, 'dim']],
    },
    calm: {
      bpm: 90, pad: 1, bass: 'long', arp: 'slow', kick: 0, hat: 1, snare: 0, lead: 2, leadWave: 'triangle', calm: true,
      prog: [[57, 'sus2'], [53, 'maj7'], [60, 'add9'], [55, 'maj']],
    },
  },

  start() {
    this.wanted = true;
    const c = AudioSys.ctx;
    if (!c || this.timer) return;
    this.nextTime = c.currentTime + 0.1;
    // 50 ms wakeups with 200 ms of lookahead, a 25 ms timer kept the CPU from ever settling
    this.timer = setInterval(() => this.tick(), 50);
  },

  stop() {
    this.wanted = false;
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
  },

  // 0 = quiet exploration, 1 = everything is on fire
  setIntensity(v) {
    this.target = U.clamp(v, 0, 1);
  },

  updateIntensity(dt) {
    const rise = this.target > this.intensity ? 2.2 : 0.55;
    this.intensity += (this.target - this.intensity) * Math.min(1, rise * dt);
  },

  setMood(m) {
    if (!this.moods[m] || this.mood === m) return;
    this.mood = m;
    this.step = Math.ceil(this.step / 16) * 16;
  },

  tick() {
    const c = AudioSys.ctx;
    // a suspended or muted context needs no scheduler, AudioSys.wake() starts it again
    if (!c || c.state !== 'running' || AudioSys.vol.music <= 0 || AudioSys.vol.master <= 0) {
      clearInterval(this.timer);
      this.timer = null;
      return;
    }
    if (this.nextTime < c.currentTime - 0.2) this.nextTime = c.currentTime + 0.05;
    let guard = 0;
    while (this.nextTime < c.currentTime + 0.2 && guard++ < 16) {
      this.schedule(this.step, this.nextTime);
      this.nextTime += 60 / this.moods[this.mood].bpm / 4;
      this.step++;
    }
  },

  freq(n) { return 440 * Math.pow(2, (n - 69) / 12); },

  schedule(step, t) {
    const A = AudioSys, bus = A.musicBus;
    const m = this.moods[this.mood];
    const s16 = 60 / m.bpm / 4;
    const bs = step % 16;
    const bar = Math.floor(step / 16);
    const [root, type] = m.prog[bar % m.prog.length];
    const iv = CHORDS[type] || CHORDS.min;
    // a mood can insist on a minimum energy, boss music never drops to a whisper
    const it = Math.max(m.floor || 0, m.calm ? Math.min(this.intensity, 0.45) : this.intensity);

    if (bs === 0 && m.pad) {
      const padVol = 0.016 + 0.012 * it;
      for (const i of iv) {
        const f = this.freq(root + i);
        A.tone({ at: t, type: 'sawtooth', f, dur: s16 * 16, vol: padVol, attack: 0.6, lp: 700 + 700 * it, detune: -9, bus });
        A.tone({ at: t, type: 'sawtooth', f, dur: s16 * 16, vol: padVol, attack: 0.6, lp: 700 + 700 * it, detune: 9, bus });
      }
    }

    // bass: sparse when calm, driving when the screen is full
    if (m.bass === 'long' && bs === 0) {
      A.tone({ at: t, type: 'triangle', f: this.freq(root - 12), dur: s16 * 15, vol: 0.11 + 0.04 * it, attack: 0.2, bus });
      if (it > 0.5 && bs === 0) A.tone({ at: t + s16 * 8, type: 'triangle', f: this.freq(root - 12 + 7), dur: s16 * 6, vol: 0.07, attack: 0.15, bus });
    } else if (m.bass === 'eighth' && bs % 2 === 0) {
      const n = bs % 8 === 6 ? root - 12 + 7 : root - 12;
      A.tone({ at: t, type: 'sawtooth', f: this.freq(n), dur: s16 * 1.7, vol: 0.06 + 0.03 * it, lp: 600 + 500 * it, lp2: 200, q: 3, bus });
    } else if (m.bass === 'drive') {
      const pat = [0, 0, 12, 0, 0, 7, 0, 12];
      if (bs % 2 === 0 || it > 0.7) {
        A.tone({ at: t, type: 'sawtooth', f: this.freq(root - 24 + pat[step % 8]), dur: s16 * 0.9, vol: 0.06 + 0.03 * it, lp: 700 + 500 * it, lp2: 180, q: 4, bus });
      }
    }

    // arp only joins once things pick up
    if (it > 0.22) {
      if (m.arp === 'slow' && bs % 4 === 0) {
        const n = root + 12 + iv[(bs / 4) % iv.length] + (bs >= 8 ? 12 : 0);
        A.tone({ at: t, type: 'triangle', f: this.freq(n), dur: s16 * 4, vol: 0.022 + 0.016 * it, bus });
      } else if (m.arp === 'sixteenth') {
        const idx = [0, 1, 2, 1, 0, 2, 1, 2][step % 8] % iv.length;
        const n = root + 12 + iv[idx] + (bs >= 8 ? 12 : 0);
        A.tone({ at: t, type: 'square', f: this.freq(n), dur: s16 * 0.8, vol: 0.012 + 0.01 * it, lp: 1800 + 1400 * it, bus });
      }
    }

    // lead melody, the part you actually hum, held back until the fight is on
    if (it > 0.34 || m.calm) {
      const phrase = LEAD_PHRASES[(m.lead || 0) % LEAD_PHRASES.length];
      const degree = phrase[step % 16];
      if (degree >= 0 && (bar % 4 !== 3 || bs < 8)) {
        const scale = LEAD_SCALES[type] || LEAD_SCALES.min;
        const oct = bar % 8 >= 4 ? 12 : 0;
        const n = root + 12 + oct + scale[degree % scale.length];
        const long = phrase[(step + 1) % 16] === -1;
        A.tone({
          at: t, type: m.leadWave || 'square', f: this.freq(n),
          dur: s16 * (long ? 2.6 : 1.1), vol: (m.calm ? 0.03 : 0.026 + 0.022 * it),
          attack: 0.02, lp: 2600 + 1800 * it, bus,
        });
        if (it > 0.7) {
          A.tone({ at: t + s16 * 0.5, type: m.leadWave || 'square', f: this.freq(n), dur: s16 * 0.5, vol: 0.012, lp: 2600, detune: 6, bus });
        }
      }
    }

    // drums
    if (m.kick && it > 0.1 && (bs % 4 === 0 || (m.kick === 2 && bs === 14) || (it > 0.75 && bs === 10))) {
      A.tone({ at: t, type: 'sine', f: 150, f2: 42, slide: 0.11, dur: 0.24, vol: 0.24 + 0.07 * it, bus });
    }
    if (m.hat === 1 && bs % 4 === 2) A.noise({ at: t, filter: 'highpass', f: 8000, dur: 0.04, vol: 0.03, bus });
    if (m.hat === 2 && bs % 2 === 0) A.noise({ at: t, filter: 'highpass', f: 8000, dur: 0.035, vol: bs % 4 === 2 ? 0.032 : 0.016, bus });
    if (it > 0.62 && m.hat && bs % 2 === 1) A.noise({ at: t, filter: 'highpass', f: 9500, dur: 0.025, vol: 0.012, bus });
    if (m.snare && it > 0.3 && (bs === 4 || bs === 12)) {
      A.noise({ at: t, filter: 'bandpass', f: 1700, dur: 0.15, vol: 0.07 + 0.02 * it, q: 0.9, bus });
      A.tone({ at: t, type: 'triangle', f: 190, f2: 120, dur: 0.08, vol: 0.05, bus });
    }
    // tom fill closing every fourth bar, only when the music is already loud
    if (it > 0.55 && bar % 4 === 3 && bs >= 12) {
      const f = [200, 170, 145, 120][bs - 12];
      A.tone({ at: t, type: 'triangle', f, f2: f * 0.6, dur: 0.12, vol: 0.07, bus });
      A.noise({ at: t, filter: 'bandpass', f: 1400, dur: 0.07, vol: 0.03, q: 1.2, bus });
    }
  },
};
