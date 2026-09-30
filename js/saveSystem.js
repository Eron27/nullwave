'use strict';
// localstorage persistence with graceful recovery

const SAVE_KEY = 'nullwave.save.v1';
const RUN_KEY = 'nullwave.run.v1';
// the game was called neon abyss before, old progress is carried over once
const LEGACY_KEYS = [['neonAbyssLastSignal.save.v1', SAVE_KEY], ['neonAbyssLastSignal.run.v1', RUN_KEY]];

const SaveSystem = {
  data: null,
  corrupted: false,
  migrated: false,
  storageOk: true,

  defaults() {
    return {
      version: 1,
      shards: 0,
      meta: {},
      unlockedWeapons: ['pistol', 'rifle', 'shotgun', 'blades'],
      unlockedCharacters: ['unit07'],
      unlockedAbilities: [],
      selected: { character: 'unit07', ability: '', weapon: 'pistol' },
      settings: {
        master: 0.8,
        music: 0.5,
        sfx: 0.8,
        uiSounds: true,
        shake: 1,
        damageNumbers: true,
        autoFire: false,
        particles: 'auto',
        qualityMode: 'auto',
        qualityTier: 6,
        showFps: false,
        scanlines: 1,
        brightness: 1,
        contrast: 1,
        saturation: 1,
        bloom: 1,
        vignette: 1,
        flashes: 1,
        resolution: 'auto',
        fpsLimit: 0,
        powerSaver: true,
        aspect: '16:9',
        language: '',
        keys: Object.assign({}, KEY_DEFAULTS),
      },
      stats: {
        runs: 0,
        victories: 0,
        deaths: 0,
        kills: 0,
        bossKills: 0,
        totalDamage: 0,
        highestHit: 0,
        bestTime: 0,
        fastestVictory: 0,
        shardsEarned: 0,
        maxLevel: 0,
        bestDistrict: 0,
        playTime: 0,
        evolutions: 0,
      },
      bosses: { warden: 0, swarmmind: 0, conductor: 0, halo: 0, null: 0 },
      achievements: {},
      seenHowTo: false,
      // where AUTO settled last session, so the next one starts there instead of searching again
      perf: { t: -1, r: -1, hz: 0 },
    };
  },

  // saves from before the seven effect tiers only know auto, low, medium and high
  migrateQuality(raw, s) {
    if (!raw || typeof raw !== 'object' || raw.qualityMode !== undefined) return;
    const tier = { low: 2, medium: 4, high: 6 }[raw.particles];
    s.qualityMode = tier === undefined ? 'auto' : 'fixed';
    s.qualityTier = tier === undefined ? 6 : tier;
  },

  // a fixed render resolution is saved as a number while the default is the text 'auto', which merge would throw away
  keepResolution(raw, s) {
    if (raw && typeof raw === 'object' && typeof raw.resolution === 'number') s.resolution = raw.resolution;
  },

  // moves a save written under the previous game name across, once
  migrateLegacy() {
    for (const [oldKey, newKey] of LEGACY_KEYS) {
      try {
        if (localStorage.getItem(newKey) !== null) continue;
        const old = localStorage.getItem(oldKey);
        if (old === null) continue;
        localStorage.setItem(newKey, old);
        localStorage.removeItem(oldKey);
        this.migrated = true;
      } catch (e) {
        return;
      }
    }
  },

  load() {
    this.migrateLegacy();
    const def = this.defaults();
    let raw = null;
    try {
      raw = localStorage.getItem(SAVE_KEY);
    } catch (e) {
      this.storageOk = false;
    }
    if (!raw) {
      this.data = def;
      this.save();
      return;
    }
    try {
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('invalid root');
      this.data = this.merge(def, parsed);
      this.migrateQuality(parsed.settings, this.data.settings);
      this.keepResolution(parsed.settings, this.data.settings);
      this.sanitize();
    } catch (e) {
      console.warn('[save] corrupted save data, starting fresh', e);
      try { localStorage.setItem(SAVE_KEY + '.corrupt', raw); } catch (_) { /* ignore */ }
      this.data = def;
      this.corrupted = true;
      this.save();
    }
  },

  // copy known keys with matching types, keep open dictionaries
  merge(def, src) {
    const out = {};
    for (const k of Object.keys(def)) {
      const d = def[k], s = src[k];
      if (s === undefined || s === null) { out[k] = d; continue; }
      if (Array.isArray(d)) {
        out[k] = Array.isArray(s) ? s.filter(x => typeof x === 'string') : d;
      } else if (d && typeof d === 'object') {
        if (typeof s !== 'object' || Array.isArray(s)) { out[k] = d; continue; }
        if (Object.keys(d).length) { out[k] = this.merge(d, s); continue; }
        // free-form maps (meta, achievements) copy own keys only: a "__proto__" key from JSON would swap the prototype
        const m = {};
        for (const key of Object.keys(s)) if (key !== '__proto__') m[key] = s[key];
        out[k] = m;
      } else {
        out[k] = typeof s === typeof d ? s : d;
      }
    }
    return out;
  },

  sanitize() {
    const d = this.data;
    const num = (v, lo, hi, fb) => (typeof v === 'number' && isFinite(v)) ? U.clamp(v, lo, hi) : fb;
    d.shards = Math.floor(num(d.shards, 0, 1e9, 0));
    for (const k of Object.keys(d.meta)) d.meta[k] = Math.floor(num(d.meta[k], 0, 20, 0));
    for (const k of Object.keys(d.stats)) d.stats[k] = num(d.stats[k], 0, 1e12, 0);
    for (const k of Object.keys(d.bosses)) d.bosses[k] = Math.floor(num(d.bosses[k], 0, 1e9, 0));
    const s = d.settings;
    s.master = num(s.master, 0, 1, 0.8);
    s.music = num(s.music, 0, 1, 0.5);
    s.sfx = num(s.sfx, 0, 1, 0.8);
    s.uiSounds = s.uiSounds !== false;
    s.shake = num(s.shake, 0, 2, 1);
    if (!['auto', 'low', 'medium', 'high'].includes(s.particles)) s.particles = 'auto';
    if (!['auto', 'fixed'].includes(s.qualityMode)) s.qualityMode = 'auto';
    s.qualityTier = Math.round(num(s.qualityTier, 0, 6, 6));
    const pf = d.perf;
    pf.t = Math.round(num(pf.t, -1, 6, -1));
    pf.r = Math.round(num(pf.r, -1, 6, -1));
    pf.hz = num(pf.hz, 0, 1000, 0);
    // 0 is unlimited, anything else is a cap in whole frames the slider can reach
    s.fpsLimit = s.fpsLimit === 0 ? 0 : Math.round(num(s.fpsLimit, 30, 360, 0));
    s.powerSaver = s.powerSaver !== false;
    if (!['16:9', '21:9', 'auto'].includes(s.aspect)) s.aspect = '16:9';
    if (!['', 'de', 'en'].includes(s.language)) s.language = '';
    // a fresh object: only known actions, key codes as plain words, escape stays reserved for pause and cancel
    const keys = {};
    for (const a of Object.keys(KEY_DEFAULTS)) {
      const v = s.keys && Object.hasOwn(s.keys, a) ? s.keys[a] : null;
      keys[a] = typeof v === 'string' && /^[A-Za-z0-9]{1,24}$/.test(v) && v !== 'Escape' ? v : KEY_DEFAULTS[a];
    }
    s.keys = keys;
    // every graphics slider is a multiplier: 1 is the default, 0 is off, 2 is double
    if (typeof s.scanlines === 'boolean') s.scanlines = s.scanlines ? 1 : 0;
    if (Math.abs(s.scanlines - 0.55) < 0.001) s.scanlines = 1;
    s.scanlines = num(s.scanlines, 0, 2, 1);
    s.brightness = num(s.brightness, 0, 2, 1);
    s.contrast = num(s.contrast, 0, 2, 1);
    s.saturation = num(s.saturation, 0, 2, 1);
    s.bloom = num(s.bloom, 0, 2, 1);
    s.vignette = num(s.vignette, 0, 2, 1);
    s.flashes = num(s.flashes, 0, 2, 1);
    if (!['auto', 1280, 1600, 1920, 2560, 3840].includes(s.resolution)) s.resolution = 'auto';
    if (!d.unlockedWeapons.includes('pistol')) d.unlockedWeapons.unshift('pistol');
    if (!d.unlockedCharacters.includes('unit07')) d.unlockedCharacters.unshift('unit07');
    d.unlockedWeapons = [...new Set(d.unlockedWeapons)];
    d.unlockedCharacters = [...new Set(d.unlockedCharacters)];
    d.unlockedAbilities = [...new Set(d.unlockedAbilities)];
  },

  save() {
    if (!this.data) return;
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(this.data));
      this.storageOk = true;
    } catch (e) {
      this.storageOk = false;
    }
  },

  reset() {
    try { localStorage.removeItem(SAVE_KEY); } catch (e) { /* ignore */ }
    this.clearRun();
    this.data = this.defaults();
    this.save();
  },

  // suspended run in progress, stored separately from permanent progression
  // the one check for a stored or imported run, so import never accepts what loading would throw away
  validRun(s) {
    return !!(s && typeof s === 'object' && s.version === 1 && s.run && typeof s.run === 'object' &&
      s.player && typeof s.player === 'object' && s.director && typeof s.director === 'object');
  },

  saveRun(snap) {
    try {
      localStorage.setItem(RUN_KEY, JSON.stringify(snap));
      return true;
    } catch (e) {
      return false;
    }
  },

  loadRun() {
    let raw = null;
    try { raw = localStorage.getItem(RUN_KEY); } catch (e) { return null; }
    if (!raw) return null;
    try {
      const s = JSON.parse(raw);
      if (!this.validRun(s)) throw new Error('invalid run snapshot');
      return s;
    } catch (e) {
      console.warn('[save] discarding unreadable saved run', e);
      this.clearRun();
      return null;
    }
  },

  clearRun() {
    try { localStorage.removeItem(RUN_KEY); } catch (e) { /* ignore */ }
  },

  // ---------- transfer between browsers ----------
  // localstorage is bound to one browser and one address, so progress travels as text

  exportCode() {
    // loadRun validates, a damaged run key would otherwise make the export throw
    const payload = { v: 1, app: 'nullwave', save: this.data, run: this.loadRun() };
    const json = JSON.stringify(payload);
    const bytes = new TextEncoder().encode(json);
    let bin = '';
    for (let i = 0; i < bytes.length; i += 4096) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 4096));
    return 'NA1-' + btoa(bin).replace(/=+$/, '');
  },

  importCode(code) {
    const raw = String(code || '').trim().replace(/\s+/g, '');
    if (!raw) return { ok: false, reason: 'empty' };
    if (raw.slice(0, 4) !== 'NA1-') return { ok: false, reason: 'format' };
    let payload;
    try {
      const bin = atob(raw.slice(4));
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      payload = JSON.parse(new TextDecoder().decode(bytes));
    } catch (e) {
      return { ok: false, reason: 'format' };
    }
    if (!payload || (payload.app !== 'nullwave' && payload.app !== 'neonAbyss') || !payload.save) return { ok: false, reason: 'format' };
    // same path a normal load takes, so a tampered code cannot inject junk
    this.data = this.merge(this.defaults(), payload.save);
    this.migrateQuality(payload.save.settings, this.data.settings);
    this.keepResolution(payload.save.settings, this.data.settings);
    this.sanitize();
    this.save();
    const hadRun = this.validRun(payload.run);
    if (hadRun) this.saveRun(payload.run);
    else this.clearRun();
    return { ok: true, hadRun };
  },
};
