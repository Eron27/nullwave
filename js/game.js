'use strict';
// core loop, run flow, spawn director, combat pipeline and rendering

// ponytail: one object runs loop, run flow, combat, pickups, fx and rendering; move damageEnemy/killEnemy/explode into a Combat object when the next bigger combat feature lands or this file passes ~2600 lines
const Game = {
  canvas: null,
  ctx: null,
  state: 'boot',
  time: 0,
  dt: 0,
  last: 0,
  fps: 60,
  fpsAcc: 0,
  fpsFrames: 0,
  scale: 1,
  tier: 6,
  resTier: 6,
  fx: QUALITY_TIERS[6],
  autoLevel: 'high',
  qualityKey: '',
  nextDraw: 0,
  lastDrawTs: 0,
  frameState: '',
  frozen: '',
  redraw: true,
  cssW: 0,
  cssH: 0,
  cssView: 0,
  resizeTimer: 0,
  benchText: '',
  musicT: 0,
  renderMode: 'auto',
  pendingAnomaly: false,
  refreshHz: 0,
  refreshMs: 0,
  cam: { x: 0, y: 0, trauma: 0, sx: 0, sy: 0, lag: 0 },
  view: { x0: 0, y0: 0, x1: VIEW_W, y1: VIEW_H },
  mouseWorld: { x: 0, y: 0 },
  grid: new SpatialGrid(100),
  player: null,
  run: null,
  director: null,
  wells: [],
  trails: [],
  bolts: [],
  beams: [],
  pickups: [],
  corpses: [],
  shells: [],
  pendingExplosions: [],
  banners: [],
  callouts: [],
  arena: null,
  boss: null,
  portal: null,
  bossDeath: null,
  bossIntro: null,
  enemyTimeScale: 1,
  chronoT: 0,
  slowmo: 0,
  hurtFlash: 0,
  flashA: 0,
  flashColor: '#ffffff',
  glitchT: 0,
  cinematic: 0,
  autoFire: false,
  levelQueue: 0,
  pendingChest: 0,
  deathT: 0,
  victoryT: 0,
  bossHitTaken: false,
  pickupPitch: 0,
  pickupPitchT: 0,
  cursorHidden: false,
  debug: false,
  god: false,
  lastErr: '',
  queryDepth: 0,
  queryLists: [],
  segSeen: new Set(),
  segTmp: [],
  hitOpts: { source: '', weapon: null, kb: 0, dirX: 0, dirY: 0, color: '', critBonus: 0 },
  boltPool: [],
  gemSizes: [5, 7, 9],
  gemColors: ['#29e7ff', '#5dff9a', '#c77dff'],
  gemCache: [],
  xpBuckets: new Map(),
  xpCompactT: -1,

  boot() {
    this.canvas = document.getElementById('game');
    this.ctx = this.canvas.getContext('2d', { alpha: false });
    this.debug = /[?&]debug/.test(location.search);
    SaveSystem.load();
    Progression.sanitize();
    Lang.set(SaveSystem.data.settings.language || Lang.detect());
    Lang.applyData();
    Lang.applyDom();
    Input.init(this.canvas);
    World.init();
    Enemies.init();
    UI.init();
    this.startQuality();
    this.applySettings();
    // resize events come in bursts, and every canvas reallocation costs a hitch
    window.addEventListener('resize', () => {
      clearTimeout(this.resizeTimer);
      this.resizeTimer = setTimeout(() => this.resize(), 150);
    });
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) { AudioSys.wake(); return; }
      this.pause();
      AudioSys.sleep();
      this.saveRunSnapshot();
      this.savePerf();
    });
    window.addEventListener('blur', () => this.pause());
    window.addEventListener('pagehide', () => {
      this.saveRunSnapshot();
      this.savePerf();
    });
    this.resize();
    this.state = 'menu';
    Splash.visit();
    UI.show('title');
    Music.setMood('menu');
    Music.start();
    if (SaveSystem.corrupted) UI.toast(Lang.t('toast.saveCorrupted'), 'warn');
    if (!SaveSystem.storageOk) UI.toast(Lang.t('toast.noStorage'), 'warn');
    this.last = performance.now();
    requestAnimationFrame((t) => this.loop(t));
    window.NA = this;
    // only in debug mode: the benchmark starts a run, which clears a saved one, so a shared ?bench link must not reach it
    if (this.debug && /[?&]bench/.test(location.search)) setTimeout(() => this.runBench(), 600);
  },

  // the old three step name of the tier in use, for code that still thinks in low, medium and high
  effectiveQuality() {
    return QUALITY_LEGACY[this.tier];
  },

  applySettings() {
    const s = SaveSystem.data.settings;
    AudioSys.setVolumes({ master: s.master, music: s.music, sfx: s.sfx });
    FloatText.enabled = s.damageNumbers;
    this.applyQualityMode();
    this.applyTier();
    this.applyDisplay(s);
    if (this.run) this.autoFire = s.autoFire;
    this.redraw = true;
  },

  // AUTO starts where the last session settled, a fixed choice uses its tier for effects and resolution
  startQuality() {
    const s = SaveSystem.data.settings, perf = SaveSystem.data.perf;
    this.qualityKey = s.qualityMode + s.qualityTier + s.powerSaver;
    if (s.qualityMode === 'fixed') {
      this.tier = this.resTier = s.qualityTier;
      return;
    }
    const saved = perf.t >= 0 && perf.r >= 0, ceil = this.autoCeiling();
    this.tier = Math.min(saved ? perf.t : 4, ceil);
    this.resTier = Math.min(saved ? perf.r : ceil, ceil);
  },

  // AUTO climbs as long as frames have headroom, but it only sees the CPU side of a frame. energy saving stops it
  // one tier short of the top, where the last step buys particles nobody can count and a lot of GPU fill
  autoCeiling() {
    const s = SaveSystem.data.settings;
    return s.powerSaver ? Math.min(s.qualityTier, POWER_SAVE.tier) : s.qualityTier;
  },

  applyQualityMode() {
    const s = SaveSystem.data.settings;
    const key = s.qualityMode + s.qualityTier + s.powerSaver;
    if (key === this.qualityKey) return;
    this.qualityKey = key;
    Governor.clear();
    if (s.qualityMode === 'fixed') {
      this.tier = this.resTier = s.qualityTier;
    } else {
      const ceil = this.autoCeiling();
      this.tier = Math.min(this.tier, ceil);
      this.resTier = Math.min(this.resTier, ceil);
    }
    // older builds only read the three step setting
    s.particles = s.qualityMode === 'auto' ? 'auto' : QUALITY_LEGACY[s.qualityTier];
    this.applyRenderSize();
  },

  setTier(t) {
    this.tier = t;
    this.applyTier();
  },

  setResTier(r) {
    this.resTier = r;
    this.applyRenderSize();
  },

  // hands the tier's knobs to every system that reads them
  applyTier() {
    const fx = QUALITY_TIERS[this.tier];
    this.fx = fx;
    this.autoLevel = QUALITY_LEGACY[this.tier];
    Particles.setTier(fx);
    FloatText.max = fx.texts;
    const sc = document.getElementById('scanlines');
    if (sc) sc.hidden = !fx.scanlines;
    this.redraw = true;
  },

  savePerf() {
    if (SaveSystem.data.settings.qualityMode !== 'auto') return;
    const p = SaveSystem.data.perf;
    p.t = this.tier;
    p.r = this.resTier;
    p.hz = Refresh.hz;
    SaveSystem.save();
  },

  // brightness, contrast and colour ride on the compositor as a css filter. that is an extra pass over the canvas on
  // every frame it changes, so neutral values leave the filter off entirely
  applyDisplay(s) {
    Glow.setStrength(s.bloom);
    if (this.canvas) {
      const plain = Math.abs(s.brightness - 1) < 0.01 && Math.abs(s.contrast - 1) < 0.01 && Math.abs(s.saturation - 1) < 0.01;
      this.canvas.style.filter = plain ? '' :
        'brightness(' + s.brightness.toFixed(2) + ') contrast(' + s.contrast.toFixed(2) + ') saturate(' + s.saturation.toFixed(2) + ')';
    }
    const sc = document.getElementById('scanlines');
    if (sc) sc.style.opacity = String(Math.min(1, 0.55 * s.scanlines));
    if (this.renderMode !== s.resolution) {
      this.renderMode = s.resolution;
      if (this.canvas) this.resize();
    }
  },

  resize() {
    const ww = window.innerWidth, wh = window.innerHeight;
    this.applyAspect(ww, wh);
    const s = Math.min(ww / VIEW_W, wh / VIEW_H);
    const cw = Math.max(320, Math.floor(VIEW_W * s)), ch = Math.max(180, Math.floor(VIEW_H * s));
    if (cw !== this.cssW || ch !== this.cssH || VIEW_W !== this.cssView) {
      this.cssW = cw;
      this.cssH = ch;
      this.cssView = VIEW_W;
      const app = document.getElementById('app');
      app.style.width = cw + 'px';
      app.style.height = ch + 'px';
      this.canvas.style.width = cw + 'px';
      this.canvas.style.height = ch + 'px';
      UI.setScale(cw / VIEW_W);
    }
    this.applyRenderSize();
  },

  // the canvas renders at its own resolution and the browser scales it to the window
  renderWidth(r) {
    const res = SaveSystem.data.settings.resolution;
    // a chosen resolution is the ceiling: the top tier renders it exactly, lower tiers step down in fine 7.5 % steps,
    // so under load AUTO quality can drop a few pixels for a moment instead of dropping frames (4k at 180 hz on a
    // laptop gpu). with fixed quality the tier never moves and the choice stays exact
    if (res !== 'auto') {
      const base = Math.max(320, Math.round(Number(res) / 2) * 2);
      if (r >= QUALITY_TIERS.length - 1 || SaveSystem.data.settings.qualityMode === 'fixed') return base;
      return Math.max(320, Math.round((base * (0.55 + 0.075 * r)) / 2) * 2);
    }
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let w = Math.min(Math.round(this.cssW * dpr), QUALITY_TIERS[r].width);
    // energy saving: beyond about 1.5 canvas pixels per css pixel the picture barely sharpens, but every pass fills more
    if (SaveSystem.data.settings.powerSaver) w = Math.min(w, POWER_SAVE.width, Math.round(this.cssW * POWER_SAVE.dpr));
    return Math.max(320, w);
  },

  // energy saving: menus and still pictures do not need the display rate, and a window in the background even less
  calmFps() {
    if (!SaveSystem.data.settings.powerSaver) return 0;
    const st = this.state;
    if (st !== 'menu' && !((st === 'paused' || st === 'levelup' || st === 'results') && this.frozen === st)) return 0;
    return document.hasFocus() ? POWER_SAVE.calmFps : POWER_SAVE.awayFps;
  },

  // only touches the canvas when its size really changes, a reallocation is a visible hitch
  applyRenderSize() {
    if (!this.canvas || !this.cssW) return;
    const pw = this.renderWidth(this.resTier);
    // height follows the window shape, or the view aspect for a chosen resolution
    const ph = Math.max(180, SaveSystem.data.settings.resolution === 'auto'
      ? Math.round((pw * this.cssH) / this.cssW)
      : Math.round((pw * VIEW_H) / VIEW_W / 2) * 2);
    if (this.canvas.width !== pw || this.canvas.height !== ph) {
      this.canvas.width = pw;
      this.canvas.height = ph;
      this.redraw = true;
    }
    this.scale = pw / VIEW_W;
  },

  // 16:9, 21:9 or simply the window shape
  applyAspect(ww, wh) {
    const mode = SaveSystem.data.settings.aspect;
    const fixed = { '16:9': 16 / 9, '21:9': 21 / 9 };
    const r = fixed[mode] || U.clamp(ww / Math.max(1, wh), 16 / 9, 32 / 9);
    const w = Math.round((VIEW_H * r) / 2) * 2;
    if (w === VIEW_W) return;
    VIEW_W = w;
    if (UI.root) UI.root.style.width = VIEW_W + 'px';
    World.initWeather(World.weatherKind);
  },

  loop(ts) {
    // what the display really delivers, measured on raw frames so the fps limit cannot skew it
    Refresh.sample(ts, this.state !== 'playing');
    this.refreshHz = Refresh.hz;
    this.refreshMs = Refresh.ms;
    const V = this.refreshMs || 16.7;
    // frames follow an ideal schedule, so a limit the display cannot divide still averages out exactly;
    // half a display frame of slack absorbs timestamp jitter. AUTO's half rate lock uses the same schedule.
    const limit = SaveSystem.data.settings.fpsLimit | 0;
    const calm = this.calmFps();
    let late;
    if (limit > 0 || Governor.pace > 1 || calm > 0) {
      const interval = Math.max(limit > 0 ? 1000 / limit : 0, V * Governor.pace, calm > 0 ? 1000 / calm : 0);
      if (ts < this.nextDraw - V * 0.5) {
        requestAnimationFrame((t) => this.loop(t));
        return;
      }
      late = ts > this.nextDraw + V * 0.75;
      this.nextDraw += interval;
      // fell behind (slow display, stalled tab): restart the schedule instead of catching up
      if (this.nextDraw < ts) this.nextDraw = ts + interval;
    } else {
      // at least one refresh was skipped since the previous frame
      late = ts - this.lastDrawTs > V * 1.75;
    }
    const gap = ts - this.lastDrawTs;
    this.lastDrawTs = ts;
    let dt = (ts - this.last) / 1000;
    this.last = ts;
    if (!(dt >= 0)) dt = 0;
    if (dt > 0.1) dt = 0.1;
    this.fpsAcc += dt;
    this.fpsFrames++;
    if (this.fpsAcc >= 0.5) {
      this.fps = Math.round(this.fpsFrames / this.fpsAcc);
      this.fpsAcc = 0;
      this.fpsFrames = 0;
    }
    const work0 = performance.now();
    try {
      this.update(Math.min(dt, 1 / 30));
      this.render();
    } catch (err) {
      const msg = String(err && err.stack || err);
      if (msg !== this.lastErr) { console.error(err); this.lastErr = msg; }
    }
    if (this.state !== this.frameState) {
      this.frameState = this.state;
      Governor.settle(ts);
    } else if (this.state === 'playing' && !document.hidden) {
      Governor.record(ts, gap, performance.now() - work0, late);
    }
    if (SaveSystem.data.settings.qualityMode === 'auto') Governor.update(ts, this);
    Input.endFrame();
    const hide = this.state === 'playing';
    if (hide !== this.cursorHidden) {
      this.cursorHidden = hide;
      document.body.classList.toggle('hide-cursor', hide);
    }
    requestAnimationFrame((t) => this.loop(t));
  },

  update(dt) {
    this.time += dt;
    this.dt = dt;
    this.updateMusicIntensity(dt);
    UI.update(dt);
    switch (this.state) {
      case 'menu':
        World.updateMenu(dt);
        break;
      case 'playing':
        this.updatePlaying(dt);
        break;
      case 'paused':
        // p always leaves the pause menu, escape steps back one screen at a time
        if (Input.wasPressed(Input.key('pause'))) {
          if (UI.modal.classList.contains('active')) UI.closeModal();
          else this.resume();
        } else if (Input.wasPressed('Escape')) {
          if (UI.modal.classList.contains('active')) UI.closeModal();
          else if (UI.current !== 'pause') UI.show('pause');
          else this.resume();
        }
        break;
    }
  },

  // music follows the fight: quiet while exploring, full arrangement in a crowd
  updateMusicIntensity(dt) {
    this.musicT -= dt;
    if (this.musicT <= 0) {
      this.musicT = 0.25;
      let v = 0;
      const p = this.player;
      if (this.state === 'playing' && p && !p.dead) {
        let near = 0;
        const r2 = 760 * 760;
        for (const e of Enemies.list) {
          if (e.dead || e.spawnT > 0 || e.type === 'pylon') continue;
          if (U.dist2(e.x, e.y, p.x, p.y) < r2) near++;
        }
        // measured against what this district normally throws at you, so late
        // districts do not sit pinned at maximum for twenty minutes
        const dist = DISTRICTS[this.run.district];
        const capNow = U.lerp(dist.cap[0], dist.cap[1], this.districtProgress());
        const scale = Math.max(30, capNow * 0.62);
        v = Math.pow(U.clamp(near / scale, 0, 1), 1.25);
        if (this.boss && !this.boss.dead) v = Math.max(v, 0.72);
        if (p.stats.maxHp > 0 && p.hp / p.stats.maxHp < 0.3) v = Math.max(v, 0.78);
        if (this.run && this.run.streak > 40) v = Math.max(v, 0.6);
        if (Contracts.active && Contracts.active.state === 'run') v = Math.max(v, 0.45);
      } else if (this.state === 'paused') {
        v = 0.15;
      }
      Music.setIntensity(v);
    }
    Music.updateIntensity(dt);
  },

  // ---------- run flow ----------

  newRunState(charId) {
    return {
      time: 0, district: 0, districtTime: 0, kills: 0, damage: 0, highestHit: 0,
      bossesKilled: [], levelsGained: 0, elites: 0, shardsCollected: 0, districtsCleared: 0,
      victory: false, evolutions: 0, streak: 0, streakT: 0, maxStreak: 0, nextMilestone: 25,
      damageTaken: 0, noHitBoss: false, upgradesTaken: 0, abilitiesUsed: 0,
      rerolls: Progression.meta('reroll'), character: charId, level: 1,
      dmgSamples: [], sampleT: 0, seed: 0, contractsDone: 0, contractsFailed: 0,
      anomaly: null, boons: {}, anomaliesTaken: [],
    };
  },

  resetTransient() {
    this.levelQueue = 0;
    this.pendingChest = 0;
    this.pendingAnomaly = false;
    this.deathT = 0;
    this.victoryT = 0;
    this.slowmo = 0;
    this.chronoT = 0;
    this.cinematic = 0;
    this.hurtFlash = 0;
    this.flashA = 0;
    this.glitchT = 0;
    this.banners.length = 0;
    this.callouts.length = 0;
    this.bossIntro = null;
  },

  startRun() {
    const s = SaveSystem.data;
    const charId = Progression.isCharUnlocked(s.selected.character) ? s.selected.character : 'unit07';
    SaveSystem.clearRun();
    // the run comes first: Player.recalc reads Game.run, and after a death the old run with its boons is still there
    this.run = this.newRunState(charId);
    this.player = new Player(charId);
    this.player.addWeapon(Progression.selectedWeapon());
    Contracts.reset(this.run);
    Anomalies.reset(this.run);
    this.autoFire = s.settings.autoFire;
    this.resetTransient();
    this.loadDistrict(0);
    const qs = Progression.meta('quickstart');
    for (let i = 0; i < qs; i++) {
      this.player.level++;
      this.levelQueue++;
    }
    this.player.xpNext = Player.xpFor(this.player.level);
    this.enterPlay();
  },

  enterPlay() {
    this.setPlaying();
    AudioSys.unlock();
    Input.reset();
  },

  // every way back into play goes through here. the key that closed a screen is used up, so skipping the district
  // screen with space does not also dash in the same frame
  setPlaying() {
    UI.hideAll();
    this.state = 'playing';
    AudioSys.duck(false);
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    Input.endFrame();
  },

  // ---------- suspend and resume ----------

  canSaveRun() {
    const p = this.player;
    const st = this.state;
    return !!(this.run && p && !p.dead && this.victoryT <= 0 && !this.bossDeath &&
      (st === 'playing' || st === 'paused' || st === 'levelup' || st === 'transition'));
  },

  // compact description of the run; the field itself (enemies, shots) is not stored
  snapshot() {
    if (!this.canSaveRun()) return null;
    const run = this.run, p = this.player, d = this.director;
    let levelQueue = this.levelQueue, pendingChest = this.pendingChest, pendingAnomaly = this.pendingAnomaly;
    // an open level-up screen was already taken from the queue, an open anomaly pick from the flag
    if (this.state === 'levelup' && UI.levelCards) {
      if (UI.levelInfo && UI.levelInfo.anomaly) pendingAnomaly = true;
      else if (UI.levelInfo && UI.levelInfo.chest) pendingChest++;
      else levelQueue++;
    }
    let bonusXp = 0, bonusShards = 0;
    for (const k of this.pickups) {
      if (k.type === 'xp') bonusXp += k.value;
      else if (k.type === 'shard') bonusShards += k.value;
      else if (k.type === 'chest') pendingChest++;
    }
    const b = this.boss && !this.boss.dead ? this.boss : null;
    return {
      version: 1,
      savedAt: Date.now(),
      enterNext: this.state === 'transition',
      run: Object.assign({}, run, {
        shardsCollected: run.shardsCollected + bonusShards,
        bossesKilled: run.bossesKilled.slice(),
        dmgSamples: run.dmgSamples.map(s => s.slice()),
      }),
      director: { stage: d.stage, eventIdx: d.eventIdx, eliteIdx: d.eliteIdx },
      player: {
        char: p.char.id, x: p.x, y: p.y, hp: p.hp, energy: p.energy, level: p.level, xp: p.xp,
        bonusXp: bonusXp * p.stats.xpMult, upgrades: Object.assign({}, p.upgrades),
        weapons: p.weapons.map(w => ({ id: w.id, level: w.level, evolved: w.evolved })),
        ability: p.abilityId, revives: p.revives, shield: p.shield,
      },
      boss: b ? { id: b.bossId, hp: b.hp, maxHp: b.maxHp } : null,
      portal: this.portal ? { x: this.portal.x, y: this.portal.y } : null,
      levelQueue,
      pendingChest,
      pendingAnomaly,
      bossHitTaken: this.bossHitTaken,
      autoFire: this.autoFire,
    };
  },

  saveRunSnapshot() {
    const snap = this.snapshot();
    return snap ? SaveSystem.saveRun(snap) : false;
  },

  resumeRun(snap) {
    const sp = snap.player;
    const charId = Object.hasOwn(CHARACTERS, sp.char) ? sp.char : 'unit07';
    // the run comes first, Player.recalc reads its anomaly and boons
    const run = this.run = this.restoreRunState(charId, snap.run);
    const p = this.player = new Player(charId);
    for (const id in sp.upgrades || {}) {
      if (Object.hasOwn(UPGRADE_DEFS, id)) p.upgrades[id] = U.clamp(Math.floor(sp.upgrades[id]) || 0, 0, UPGRADE_DEFS[id].max);
    }
    p.recalc();
    for (const w of sp.weapons || []) {
      if (!w || !Object.hasOwn(WEAPON_DEFS, w.id)) continue;
      const inst = p.addWeapon(w.id);
      if (!inst) continue;
      inst.level = U.clamp(Math.floor(w.level) || 1, 1, inst.maxLevel);
      inst.evolved = !!w.evolved && inst.level >= inst.maxLevel;
      inst.compute();
    }
    if (!p.weapons.length) p.addWeapon('pistol');
    // caps far above anything a run reaches: a hand edited 1e308 would freeze the level-up queue or the xp math
    p.level = U.clamp(Math.floor(sp.level) || 1, 1, 999);
    p.xp = U.clamp(Number(sp.xp) || 0, 0, 1e9);
    p.xpNext = Player.xpFor(p.level);
    p.hp = U.clamp(Number(sp.hp) || 1, 1, p.stats.maxHp);
    p.hpTrail = p.hp;
    p.energy = U.clamp(Number(sp.energy) || 0, 0, 100);
    if (Object.hasOwn(ABILITIES, sp.ability)) p.abilityId = sp.ability;
    p.revives = U.clamp(Math.floor(sp.revives) || 0, 0, 3);
    p.shield = sp.shield ? 1 : 0;

    run.streak = 0;
    run.streakT = 0;
    this.resetTransient();
    this.autoFire = !!snap.autoFire;

    const next = !!snap.enterNext;
    const district = U.clamp((Math.floor(run.district) || 0) + (next ? 1 : 0), 0, DISTRICTS.length - 1);
    const dist = DISTRICTS[district];
    this.loadDistrict(district, next ? {} : { seed: run.seed, resume: true });
    if (!next) {
      const d = this.director, sd = snap.director;
      run.districtTime = Number(snap.run.districtTime) || 0;
      d.eventIdx = U.clamp(Math.floor(sd.eventIdx) || 0, 0, dist.events.length);
      d.eliteIdx = U.clamp(Math.floor(sd.eliteIdx) || 0, 0, dist.elites.length);
      p.x = U.clamp(Number(sp.x) || World.size / 2, 100, World.size - 100);
      p.y = U.clamp(Number(sp.y) || World.size / 2, 100, World.size - 100);
      World.resolveCircle(p);
      this.cam.x = p.x;
      this.cam.y = p.y;
      if (sd.stage === 'boss') {
        const id = snap.boss && Object.hasOwn(BOSS_DEFS, snap.boss.id) ? snap.boss.id : dist.boss;
        if (id) {
          this.startBoss(id);
          this.bossHitTaken = !!snap.bossHitTaken;
          if (snap.boss && snap.boss.id === id) {
            const b = this.boss;
            b.maxHp = Math.max(1, Number(snap.boss.maxHp) || b.maxHp);
            b.hp = U.clamp(Number(snap.boss.hp) || b.maxHp, 1, b.maxHp);
          }
        }
      } else if (sd.stage === 'surge' && dist.surge) {
        this.startSurge(dist);
      } else if (sd.stage === 'portal') {
        const pt = snap.portal || { x: p.x + 320, y: p.y };
        d.stage = 'portal';
        World.clearArea(pt.x, pt.y, 110);
        this.portal = { x: pt.x, y: pt.y, t: 0, r: 58, open: 0 };
        Music.setMood('calm');
      }
      this.banner(Lang.t('msg.resumed'), dist.code + ' · ' + dist.name, '#29e7ff', 2.6);
      this.pendingAnomaly = !!snap.pendingAnomaly;
    }
    this.levelQueue = U.clamp(Math.floor(snap.levelQueue) || 0, 0, 50);
    this.pendingChest = U.clamp(Math.floor(snap.pendingChest) || 0, 0, 50);
    if (sp.bonusXp > 0) this.addXp(Math.min(sp.bonusXp, 1e9));
    this.enterPlay();
    this.pause();
  },

  // ends a saved run without playing it, crediting its data shards like an abandoned run
  discardSavedRun() {
    const snap = SaveSystem.loadRun();
    if (!snap) return null;
    SaveSystem.clearRun();
    const sp = snap.player;
    const charId = Object.hasOwn(CHARACTERS, sp.char) ? sp.char : 'unit07';
    const run = this.restoreRunState(charId, snap.run);
    run.victory = false;
    run.abandoned = true;
    run.level = Math.max(1, Math.floor(sp.level) || 1);
    return Progression.finishRun(run);
  },

  // stored run data merged over fresh defaults, with types kept intact
  restoreRunState(charId, data) {
    const base = this.newRunState(charId);
    const run = Object.assign({}, base);
    // own keys only, a "__proto__" key from JSON would swap the prototype
    if (data && typeof data === 'object') for (const k of Object.keys(data)) if (k !== '__proto__') run[k] = data[k];
    for (const k in base) {
      if (typeof base[k] === 'number') {
        const v = Number(run[k]);
        run[k] = isFinite(v) ? U.clamp(v, 0, 1e12) : base[k];
      } else if (typeof base[k] === 'boolean') {
        run[k] = !!run[k];
      }
    }
    run.district = U.clamp(Math.floor(run.district), 0, DISTRICTS.length - 1);
    run.bossesKilled = Array.isArray(run.bossesKilled) ? run.bossesKilled.filter(id => Object.hasOwn(BOSS_DEFS, id)) : [];
    run.dmgSamples = Array.isArray(run.dmgSamples)
      ? run.dmgSamples.filter(s => Array.isArray(s) && s.length === 2 && isFinite(s[0]) && isFinite(s[1]))
      : [];
    run.character = charId;
    // a hand edited save must not be able to inject arbitrary bonuses
    run.anomaly = Object.hasOwn(ANOMALY_DEFS, run.anomaly) ? run.anomaly : null;
    run.anomaliesTaken = Array.isArray(run.anomaliesTaken) ? run.anomaliesTaken.filter(id => Object.hasOwn(ANOMALY_DEFS, id)).slice(0, 12) : [];
    const boons = {};
    if (run.boons && typeof run.boons === 'object') {
      for (const k of ['dmg', 'atkSpd', 'crit', 'pickup', 'regen', 'xp', 'area', 'shards', 'choices']) {
        const v = Number(run.boons[k]);
        if (isFinite(v) && v > 0) boons[k] = U.clamp(v, 0, k === 'choices' ? 6 : 4);
      }
    }
    run.boons = boons;
    return run;
  },

  loadDistrict(i, opts) {
    opts = opts || {};
    const run = this.run;
    run.district = i;
    run.districtTime = 0;
    run.seed = opts.seed !== undefined ? opts.seed : (Math.random() * 1e9) | 0;
    World.generate(i, run.seed);
    this.grid.resize(World.size, World.size);
    Enemies.clear();
    Projectiles.clear();
    Hazards.clear();
    Particles.clear();
    FloatText.clear();
    for (const arr of [this.wells, this.trails, this.bolts, this.beams, this.pickups, this.corpses, this.shells, this.pendingExplosions]) arr.length = 0;
    this.arena = null;
    this.boss = null;
    this.portal = null;
    this.bossDeath = null;
    this.director = { stage: 'waves', acc: 0, eventIdx: 0, eliteIdx: 0, surgeElites: [] };
    const p = this.player;
    p.x = World.size / 2;
    p.y = World.size / 2;
    p.vx = 0;
    p.vy = 0;
    this.cam.x = p.x;
    this.cam.y = p.y;
    const d = DISTRICTS[i];
    Music.setMood(d.music);
    Contracts.districtStart(this, !!opts.resume);
    if (opts.resume) { Anomalies.applyDistrict(this); return; }
    // the last district's anomaly ends here, recalc so its cost (drained max hp) ends before the entry heal
    this.run.anomaly = null;
    p.recalc();
    this.pendingAnomaly = i > 0;
    this.banner(d.code, d.name, d.pal.edge, 3.2);
    if (i > 0) p.heal(p.stats.maxHp * 0.25);
  },

  pause() {
    if (this.state !== 'playing') return;
    this.state = 'paused';
    this.saveRunSnapshot();
    UI.show('pause');
    AudioSys.duck(true);
    // a long pause lets the audio device rest, resuming wakes it through the volume update
    clearTimeout(this.sleepTimer);
    this.sleepTimer = setTimeout(() => { if (this.state === 'paused') AudioSys.sleep(); }, 20000);
  },

  resume() {
    if (this.state !== 'paused') return;
    clearTimeout(this.sleepTimer);
    this.setPlaying();
  },

  abandonRun() {
    if (!this.run || this.state === 'results') return;
    // NULL is down and the victory sequence runs: giving up now (pause, window blur) still counts as the win
    const won = this.victoryT > 0 || !!(this.bossDeath && this.bossDeath.id === 'null');
    UI.hideAll();
    this.endRun(won, !won);
  },

  endRun(victory, abandoned) {
    if (this.state === 'results') return;
    SaveSystem.clearRun();
    const run = this.run, p = this.player;
    run.victory = victory;
    run.abandoned = !!abandoned;
    run.level = p.level;
    run.character = p.char.id;
    const result = Progression.finishRun(run);
    this.state = 'results';
    AudioSys.duck(false);
    Music.setMood(victory ? 'calm' : 'menu');
    UI.showResults(run, result, victory);
  },

  toMenu() {
    this.state = 'menu';
    this.player = null;
    this.run = null;
    Enemies.clear();
    Projectiles.clear();
    Hazards.clear();
    Particles.clear();
    FloatText.clear();
    this.pickups.length = 0;
    this.wells.length = 0;
    World.initWeather('rain');
    Splash.visit();
    UI.show('title');
    Music.setMood('menu');
    AudioSys.duck(false);
  },

  onPlayerDeath() {
    SaveSystem.clearRun();
    const p = this.player;
    Particles.explosion(p.x, p.y, 130, p.char.color);
    Particles.shards(p.x, p.y, 40, p.char.color, 500, 1.2, 8);
    this.shake(0.9);
    this.flash('#ff2a55', 0.45);
    this.glitch(1.2);
    AudioSys.play('gameOver');
    this.slowmo = 1.6;
    this.deathT = 1.8;
    this.banner(Lang.t('msg.unitOffline'), Lang.t('msg.signalLost'), '#ff2e63', 2);
  },

  victory() {
    this.victoryT = 3.2;
    this.flash('#ffffff', 1);
    AudioSys.play('victory');
    Music.setMood('calm');
    this.banner(Lang.t('msg.signalRestored'), Lang.t('msg.abyssSilent'), '#29e7ff', 3.2);
  },

  // ---------- main gameplay update ----------

  updatePlaying(rawDt) {
    if (Input.wasPressed(Input.key('pause')) || Input.wasPressed('Escape')) { this.pause(); return; }
    if (Input.wasPressed(Input.key('autofire'))) {
      this.autoFire = !this.autoFire;
      this.callout(Lang.t(this.autoFire ? 'msg.autoFireOn' : 'msg.autoFireOff'), '#29e7ff');
    }
    if (this.debug) this.debugKeys();

    let ts = 1;
    if (this.slowmo > 0) {
      this.slowmo -= rawDt;
      ts = 0.3;
    }
    const dt = rawDt * ts;
    const run = this.run, p = this.player;
    run.time += dt;
    run.sampleT -= dt;
    if (run.sampleT <= 0) {
      run.sampleT = 5;
      run.dmgSamples.push([run.time, run.damage]);
      if (run.dmgSamples.length > 13) run.dmgSamples.shift();
    }
    if (this.cinematic > 0) this.cinematic -= rawDt;
    this.chronoT = Math.max(0, this.chronoT - dt);
    this.enemyTimeScale = this.chronoT > 0 ? 0.3 : 1;
    this.mouseWorld.x = this.cam.x + Input.mouse.x - VIEW_W / 2;
    this.mouseWorld.y = this.cam.y + Input.mouse.y - VIEW_H / 2;

    World.update(dt, this);
    if (!p.dead) p.update(dt, this);
    if (!p.dead && this.victoryT <= 0) this.updateDirector(dt);
    if (!p.dead && this.victoryT <= 0) Contracts.update(dt, this);
    Enemies.update(dt, this);
    this.rebuildGrid();
    Projectiles.update(dt, this);
    Weapons.updateWells(dt, this);
    this.updateTrails(dt);
    this.updateExplosionQueue(dt);
    Hazards.update(dt * this.enemyTimeScale, this);
    this.updatePickups(dt);
    this.updateArena(dt);
    this.updatePortal(dt);
    this.updateBossDeath(rawDt);
    this.updateFx(dt, rawDt);
    this.updateStreak(dt);
    Particles.update(dt);
    FloatText.update(dt);
    this.updateCamera(rawDt);

    if (p.dead) {
      this.deathT -= rawDt;
      if (this.deathT <= 0) this.endRun(false);
      return;
    }
    if (this.victoryT > 0) {
      this.victoryT -= rawDt;
      if (Math.random() < rawDt * 8) {
        const v = this.view;
        Particles.explosion(U.rand(v.x0 + 200, v.x1 - 200), U.rand(v.y0 + 150, v.y1 - 150), U.rand(40, 110), U.pick(['#29e7ff', '#ff2e88', '#ffc83d', '#b84dff']));
      }
      if (this.victoryT <= 0) this.endRun(true);
      return;
    }
    if (this.state !== 'playing' || this.bossDeath || this.cinematic > 0) return;
    if (this.pendingAnomaly) this.openAnomaly();
    else if (this.levelQueue > 0) this.openLevelUp(false);
    else if (this.pendingChest > 0) this.openLevelUp(true);
  },

  // stress test for real hardware: ?debug&bench in the address bar. Plays the late, densest part of
  // several districts with a fixed seed and fixed steps, so two runs on the same machine compare directly.
  // Reports cpu time per frame (update and render) and canvas calls per frame; gpu raster is not included.
  // options: &scenes=0,2,3,4,5 (district indices, at most 8) &w=1920 (canvas width) &hz=120 &frames=480 &tier=0-6 (fixed effect tier, default 6)
  async runBench() {
    const q = new URLSearchParams(location.search);
    // 3 and 4 draw the most (data center floor, spire bullets), leaving them out hid their cost
    const scenes = (q.get('scenes') || '0,2,3,4,5').split(',').map(Number).filter(i => i >= 0 && i < DISTRICTS.length).slice(0, 8);
    const w = U.clamp(Number(q.get('w')) || 1920, 320, 7680);
    const hz = U.clamp(Number(q.get('hz')) || 120, 30, 360);
    const frames = U.clamp(Number(q.get('frames')) || 480, 60, 5000);
    const s = SaveSystem.data.settings;
    const mode = s.qualityMode, tierSetting = s.qualityTier, saver = s.powerSaver;
    // a fixed tier keeps AUTO from changing the scene while it is measured, and energy saving would cap its resolution
    const forced = Number(q.get('tier'));
    s.qualityMode = 'fixed';
    s.powerSaver = false;
    s.qualityTier = q.get('tier') !== null && forced >= 0 && forced <= 6 ? Math.round(forced) : 6;
    this.applySettings();
    const raf = () => new Promise(r => requestAnimationFrame(r));
    const pct = (a, p) => { const b = a.slice().sort((x, y) => x - y); return +b[Math.min(b.length - 1, Math.floor(b.length * p))].toFixed(2); };
    const seeded = (seed) => () => {
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    const real = { random: Math.random, loop: this.loop, play: AudioSys.play, save: SaveSystem.save, snapshot: this.saveRunSnapshot, levelUp: this.openLevelUp, anomaly: this.openAnomaly };
    // the normal loop idles while the bench drives every frame; cards, anomalies, sound and saving stay out of the way
    this.loop = function () { requestAnimationFrame((t) => this.loop(t)); };
    AudioSys.play = () => {};
    SaveSystem.save = () => {};
    this.saveRunSnapshot = () => {};
    this.openLevelUp = function () { this.levelQueue = 0; this.pendingChest = 0; };
    this.openAnomaly = function () { this.pendingAnomaly = false; };
    const step = (dt) => {
      this.update(dt);
      Input.endFrame();
      if (this.state !== 'playing') this.state = 'playing';
    };
    const out = [];
    this.benchText = 'BENCHMARK RUNNING';
    try {
      for (const di of scenes) {
        Math.random = seeded(1337 + di);
        this.startRun();
        this.god = true;
        this.autoFire = true;
        const p = this.player;
        for (let i = 0; i < 25; i++) {
          p.level++;
          const cards = Upgrades.roll(p, this, 3, null);
          if (cards[0]) this.chooseCardSilent(cards[0]);
        }
        p.xpNext = Player.xpFor(p.level);
        if (di > 0) this.loadDistrict(di);
        this.resetTransient();
        this.run.districtTime = Math.max(0, DISTRICTS[di].duration - 65);
        Input.mouse.x = VIEW_W * 0.7;
        Input.mouse.y = VIEW_H * 0.35;
        this.canvas.width = w;
        this.canvas.height = Math.round((w * VIEW_H) / VIEW_W / 2) * 2;
        this.scale = w / VIEW_W;
        // 45 simulated seconds let the director fill the district up to its cap
        for (let i = 0; i < 45 * 60; i++) step(1 / 60);
        const upd = [], rnd = [], tot = [];
        for (let f = 0; f < frames; f++) {
          await raf();
          const t0 = performance.now();
          step(1 / hz);
          const t1 = performance.now();
          this.render();
          const t2 = performance.now();
          upd.push(t1 - t0);
          rnd.push(t2 - t1);
          tot.push(t2 - t0);
        }
        const counts = this.benchCountCalls(60, () => { step(1 / hz); this.render(); });
        out.push({
          district: di + 1, res: w + 'x' + this.canvas.height, hz, tier: this.tier,
          enemies: Enemies.list.length, projectiles: Projectiles.player.length + Projectiles.enemy.length,
          particles: Particles.count, pickups: this.pickups.length,
          update: [pct(upd, 0.5), pct(upd, 0.95)],
          render: [pct(rnd, 0.5), pct(rnd, 0.95)],
          frame: [pct(tot, 0.5), pct(tot, 0.95), pct(tot, 0.99)],
          overBudget: +((tot.filter(v => v > 1000 / hz).length / frames) * 100).toFixed(1),
          calls: counts.calls, stateSets: counts.sets,
        });
        this.benchText = 'BENCH ' + out.map(o => 'D' + o.district + ' ' + o.frame[0] + '/' + o.frame[1] + ' ms').join('   |   ');
      }
    } finally {
      Math.random = real.random;
      this.loop = real.loop;
      AudioSys.play = real.play;
      SaveSystem.save = real.save;
      this.saveRunSnapshot = real.snapshot;
      this.openLevelUp = real.levelUp;
      this.openAnomaly = real.anomaly;
      s.qualityMode = mode;
      s.qualityTier = tierSetting;
      s.powerSaver = saver;
      this.applySettings();
      this.resize();
    }
    const line = out.map(o => 'D' + o.district + ' ' + o.res + ' T' + o.tier + ' e' + o.enemies + ' p' + o.projectiles + ' fx' + o.particles + ' xp' + o.pickups +
      ' | upd ' + o.update.join('/') + ' rnd ' + o.render.join('/') + ' frame ' + o.frame.join('/') + ' ms | over ' + o.overBudget + '% | calls ' + o.calls + ' sets ' + o.stateSets).join('\n');
    this.benchText = 'BENCH @' + hz + ' Hz (cpu ms p50/p95/p99)   ' + out.map(o => 'D' + o.district + ' ' + o.frame.join('/') + ' · ' + o.calls + ' calls').join('   |   ');
    window.benchResult = out;
    console.log('[bench]\n' + line);
    // the local dev server logs the request line, so the result can be read without the page; never sent to a real host
    if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) {
      try { fetch('/bench?hz=' + hz + '&r=' + encodeURIComponent(line) + '&ua=' + encodeURIComponent(navigator.userAgent)); } catch (e) { /* ignore */ }
    }
    return out;
  },

  // canvas calls and state changes per frame, counted by briefly wrapping the 2d context prototype
  benchCountCalls(n, frame) {
    const proto = CanvasRenderingContext2D.prototype;
    const saved = [];
    let calls = 0, sets = 0;
    for (const k of Object.getOwnPropertyNames(proto)) {
      const d = Object.getOwnPropertyDescriptor(proto, k);
      if (!d.configurable || k === 'constructor') continue;
      if (typeof d.value === 'function') {
        const f = d.value;
        saved.push([k, d]);
        Object.defineProperty(proto, k, Object.assign({}, d, { value: function () { calls++; return f.apply(this, arguments); } }));
      } else if (d.set) {
        const set = d.set;
        saved.push([k, d]);
        Object.defineProperty(proto, k, Object.assign({}, d, { set: function (v) { sets++; set.call(this, v); } }));
      }
    }
    try {
      for (let i = 0; i < n; i++) frame();
    } finally {
      for (const [k, d] of saved) Object.defineProperty(proto, k, d);
    }
    return { calls: Math.round(calls / n), sets: Math.round(sets / n) };
  },

  // used by the benchmark so a card can be applied without the menu
  chooseCardSilent(card) {
    if (card) Upgrades.apply(this.player, this, card);
  },

  debugKeys() {
    const d = this.director, run = this.run, p = this.player;
    if (Input.wasPressed('KeyB') && d.stage === 'waves') run.districtTime = DISTRICTS[run.district].duration;
    if (Input.wasPressed('KeyL')) this.addXp(p.xpNext - p.xp + 0.01);
    if (Input.wasPressed('KeyK')) for (const e of Enemies.list.slice()) if (!e.isBoss && !e.dead) this.killEnemy(e, {}, false);
    if (Input.wasPressed('KeyG')) { this.god = !this.god; this.callout('GOD MODE ' + (this.god ? 'ON' : 'OFF'), '#ff3df2'); }
    if (Input.wasPressed('KeyH') && this.boss) this.damageEnemy(this.boss, this.boss.maxHp * 0.1, { noCrit: true, noProc: true });
    if (Input.wasPressed('KeyN') && d.stage !== 'portal') {
      if (this.boss) { this.boss.invuln = 0; this.damageEnemy(this.boss, this.boss.hp + 1, { noCrit: true, noProc: true }); }
      else this.districtCleared(p.x, p.y + 160);
    }
  },

  // ---------- director ----------

  updateDirector(dt) {
    const d = this.director, run = this.run, dist = DISTRICTS[run.district];
    if (d.stage === 'waves') {
      run.districtTime += dt;
      const t = run.districtTime, prog = Math.min(1, t / dist.duration);
      const rate = U.lerp(dist.rate[0], dist.rate[1], prog) * (1 + 0.3 * Math.sin(t * 0.35));
      const cap = U.lerp(dist.cap[0], dist.cap[1], prog);
      d.acc += rate * dt;
      while (d.acc >= 1) {
        d.acc -= 1;
        if (Enemies.list.length >= cap) { d.acc = 0; break; }
        this.spawnFromTable(dist, t);
      }
      while (d.eventIdx < dist.events.length && dist.events[d.eventIdx].t <= t) this.runEvent(dist.events[d.eventIdx++]);
      while (d.eliteIdx < dist.elites.length && dist.elites[d.eliteIdx].t <= t) this.spawnElitePack(dist.elites[d.eliteIdx++]);
      if (t >= dist.duration) {
        if (dist.boss) this.startBoss(dist.boss);
        else this.startSurge(dist);
      }
    } else if (d.stage === 'surge') {
      d.acc += 1.6 * dt;
      while (d.acc >= 1) {
        d.acc -= 1;
        if (Enemies.list.length < 130) this.spawnFromTable(dist, dist.duration);
      }
      if (d.surgeElites.every(e => e.dead)) this.districtCleared(this.player.x, this.player.y);
    }
  },

  spawnPoint(minD, maxD) {
    const p = this.player;
    const auto = minD === undefined;
    for (let i = 0; i < 16; i++) {
      const a = Math.random() * TAU;
      let x, y;
      if (auto) {
        // just outside the visible area, whatever its shape
        x = p.x + Math.cos(a) * (VIEW_W / 2 + U.rand(90, 280));
        y = p.y + Math.sin(a) * (VIEW_H / 2 + U.rand(90, 280));
      } else {
        const d = U.rand(minD, maxD);
        x = p.x + Math.cos(a) * d * 1.05;
        y = p.y + Math.sin(a) * d * 0.72;
      }
      if (x < 70 || y < 70 || x > World.size - 70 || y > World.size - 70) continue;
      if (World.circleBlocked(x, y, 22)) continue;
      return [x, y];
    }
    return null;
  },

  spawnFromTable(dist, t) {
    const avail = dist.spawns.filter(s => s.from <= t);
    const s = U.weighted(avail, x => x.w);
    if (!s) return;
    const pos = this.spawnPoint();
    if (!pos) return;
    const pack = s.type === 'swarm' ? U.randInt(4, 7) : s.type === 'crawler' ? U.randInt(1, 3) : 1;
    for (let i = 0; i < pack; i++) {
      const a = Math.random() * TAU, r = i ? U.rand(12, 55) : 0;
      Enemies.spawn(s.type, pos[0] + Math.cos(a) * r, pos[1] + Math.sin(a) * r);
    }
  },

  runEvent(ev) {
    const p = this.player, S = World.size;
    const ok = (x, y) => x > 70 && y > 70 && x < S - 70 && y < S - 70 && !World.circleBlocked(x, y, 16);
    if (ev.kind === 'incident') { this.runIncident(ev.id); return; }
    if (ev.kind === 'ring') {
      for (let i = 0; i < ev.count; i++) {
        const a = (i / ev.count) * TAU;
        const x = p.x + Math.cos(a) * VIEW_W * 0.39, y = p.y + Math.sin(a) * VIEW_H * 0.47;
        if (ok(x, y)) Enemies.spawn(ev.type, x, y);
      }
      this.callout(Lang.t('msg.ambush'), '#ff2e88');
      AudioSys.play('charge');
    } else {
      const a = Math.random() * TAU;
      const cx = p.x + Math.cos(a) * VIEW_W * 0.61, cy = p.y + Math.sin(a) * VIEW_H * 0.76;
      const px = -Math.sin(a), py = Math.cos(a);
      for (let i = 0; i < ev.count; i++) {
        const off = (i - ev.count / 2) * 44;
        const x = cx + px * off + U.rand(-20, 20), y = cy + py * off + U.rand(-20, 20);
        if (ok(x, y)) Enemies.spawn(ev.type, x, y, { noSpawnAnim: true });
      }
      this.callout(Lang.t('msg.horde'), '#ff8a3d');
      AudioSys.play('charge');
    }
  },

  // district incidents: announced, they hurt the player moderately (a share of max hp, a dash or leaving the stripe
  // avoids them) and hit the enemies too. runners only use a straight line with nothing built on it
  runIncident(id) {
    const p = this.player, S = World.size;
    if (!p || p.dead) return;
    const dmg = Math.round(p.stats.maxHp * 0.12), edmg = 60 * this.enemyHpScale();
    let any = false;
    if (id === 'train' || id === 'convoy') {
      const hw = id === 'train' ? 32 : 25;
      const L = this.freeLine(hw);
      if (L) {
        any = true;
        Hazards.train(L[0], L[1], L[2], L[3], id === 'train'
          ? { cars: 6, carLen: 120, width: hw * 2, speed: 1500, warn: 2, dmg, edmg: edmg * 3, color: '#3dd6ff' }
          : { cars: 3, carLen: 80, width: hw * 2, speed: 1800, warn: 1.6, dmg, edmg: edmg * 2, color: '#ff2e88' });
      }
    } else if (id === 'crane') {
      // a crane loses its load: a line of molten drops across the player's path
      const a = Math.random() * TAU;
      for (let k = -3; k <= 3; k++) {
        const x = p.x + Math.cos(a) * k * 85, y = p.y + Math.sin(a) * k * 85;
        if (x < 60 || y < 60 || x > S - 60 || y > S - 60) continue;
        any = true;
        Hazards.circle(x, y, 72, 1.3 + (k + 3) * 0.12, dmg, { both: true, edmg, color: '#ff7a1a', shake: 0.08 });
      }
    } else if (id === 'storm') {
      for (let k = 0; k < 7; k++) {
        const a = Math.random() * TAU, d = k === 0 ? 0 : U.rand(90, 320);
        any = true;
        Hazards.circle(p.x + Math.cos(a) * d, p.y + Math.sin(a) * d, 66, U.rand(1.1, 1.9), dmg, { both: true, edmg, beam: true, color: '#ffd23f', shake: 0.1 });
      }
    } else if (id === 'purge' || id === 'rift') {
      // the floor itself turns hostile for a while: corrupted sectors in the data center, open rifts in the abyss
      for (let k = 0; k < 4; k++) {
        const vert = Math.random() < 0.5, w = vert ? 110 : 320, h = vert ? 320 : 110;
        const x = U.clamp(p.x + U.rand(-360, 360) - w / 2, 40, S - 40 - w), y = U.clamp(p.y + U.rand(-260, 260) - h / 2, 40, S - 40 - h);
        any = true;
        Hazards.zone(x, y, w, h, 1.4 + k * 0.2, 6, dmg, { color: id === 'purge' ? '#2dffc4' : '#b84dff' });
      }
    }
    if (!any) return;
    this.banner(Lang.t('ev.' + id), Lang.t('ev.' + id + 'Sub'), World.d.pal.edge, 2.2);
    AudioSys.play('alarm');
  },

  // a straight free stretch of at least 900 px near the player with room for a body of half width hw, preferring a
  // laid track. the runner appears and vanishes at the ends of the stretch, so it never drives through a building
  freeLine(hw) {
    const p = this.player, S = World.size;
    let best = null, bestD = Infinity;
    const tryLine = (x1, y1, x2, y2) => {
      const len = Math.hypot(x2 - x1, y2 - y1), dx = (x2 - x1) / len, dy = (y2 - y1) / len;
      // the point of the line closest to the player, then outwards until something is in the way
      const s0 = U.clamp((p.x - x1) * dx + (p.y - y1) * dy, 0, len);
      const dist = Math.abs((p.x - x1) * -dy + (p.y - y1) * dx);
      if (dist > 520 || dist >= bestD || World.circleBlocked(x1 + dx * s0, y1 + dy * s0, hw)) return;
      let a = s0, b = s0;
      while (a > 30 && !World.circleBlocked(x1 + dx * (a - 30), y1 + dy * (a - 30), hw)) a -= 30;
      while (b < len - 30 && !World.circleBlocked(x1 + dx * (b + 30), y1 + dy * (b + 30), hw)) b += 30;
      if (b - a < 900) return;
      best = [x1 + dx * a, y1 + dy * a, x1 + dx * b, y1 + dy * b];
      bestD = dist;
    };
    for (const d of World.decor) {
      if (d.kind === 'lane' && d.x2 !== undefined && Math.hypot(d.x2 - d.x1, d.y2 - d.y1) > 900) tryLine(d.x1, d.y1, d.x2, d.y2);
    }
    for (let k = 0; k < 24 && !best; k++) {
      const vert = k % 2 === 1, c = (vert ? p.x : p.y) + U.rand(-420, 420);
      if (c > 80 && c < S - 80) tryLine(vert ? c : 0, vert ? 0 : c, vert ? c : S, vert ? S : c);
    }
    if (best && Math.random() < 0.5) best = [best[2], best[3], best[0], best[1]];
    return best;
  },

  lineFree(x1, y1, x2, y2, hw) {
    const n = Math.ceil(Math.hypot(x2 - x1, y2 - y1) / 30);
    for (let i = 0; i <= n; i++) if (World.circleBlocked(x1 + ((x2 - x1) * i) / n, y1 + ((y2 - y1) * i) / n, hw)) return false;
    return true;
  },

  spawnElitePack(ev) {
    const p = this.player;
    const pos = this.spawnPoint(640, 760) || [U.clamp(p.x + 600, 100, World.size - 100), p.y];
    this.banner(Lang.t('msg.elite'), Lang.t('msg.eliteSub'), '#ffc83d', 2.4);
    AudioSys.play('alarm');
    for (const item of ev.pack) {
      const n = item.count || 1;
      for (let i = 0; i < n; i++) {
        Enemies.spawn(item.type, pos[0] + U.rand(-70, 70), pos[1] + U.rand(-70, 70), { elite: !!item.elite });
      }
    }
  },

  startSurge(dist) {
    const d = this.director;
    d.stage = 'surge';
    this.banner(Lang.t('msg.breach'), Lang.t('msg.breachSub'), '#ff2e88', 2.8);
    AudioSys.play('alarm');
    Music.setMood('boss');
    d.surgeElites = [];
    for (const item of dist.surge) {
      const pos = this.spawnPoint(560, 760) || [this.player.x + 500, this.player.y];
      d.surgeElites.push(Enemies.spawn(item.type, pos[0], pos[1], { elite: true }));
    }
    this.runEvent({ kind: 'ring', type: 'swarm', count: 40 });
  },

  startBoss(id) {
    const d = this.director;
    d.stage = 'boss';
    const p = this.player, S = World.size;
    const R = 720;
    const cx = U.clamp(p.x, R + 90, S - R - 90), cy = U.clamp(p.y, R + 90, S - R - 90);
    this.arena = { x: cx, y: cy, r: R * 1.5, baseR: R, targetR: R, dissolve: false, alpha: 1 };
    World.clearArea(cx, cy, R + 60);
    for (const e of Enemies.list) {
      if (e.dead) continue;
      Particles.death(e.x, e.y, e.def.color, e.r);
      if (e.xp) this.dropXp(e.x, e.y, e.xp * 0.5 * DISTRICTS[this.run.district].xp);
      e.dead = true;
    }
    Enemies.list.length = 0;
    Projectiles.eraseEnemy(p.x, p.y, 5000);
    Hazards.clear();
    for (const k of this.pickups) if (k.type === 'xp') k.magnet = true;
    this.boss = Bosses.spawn(id, cx, cy - 250, this);
    this.boss.invuln = 2.8;
    this.cinematic = 2.8;
    this.bossHitTaken = false;
    const def = BOSS_DEFS[id];
    this.bossIntro = { def, t: 0, dur: 2.8 };
    AudioSys.play('bossIntro');
    Music.setMood(def.music);
    this.shake(0.4);
    Particles.ring(cx, cy, R * 1.6, R, def.color, 1.0, 10);
  },

  onBossKilled(e) {
    const id = e.bossId;
    const def = BOSS_DEFS[id];
    this.run.bossesKilled.push(id);
    if (!this.bossHitTaken) this.run.noHitBoss = true;
    this.bossDeath = { x: e.x, y: e.y, t: 0, dur: id === 'null' ? 3.2 : 2.2, id, r: e.r, color: def.color, boomT: 0 };
    this.boss = null;
    Projectiles.eraseEnemy(e.x, e.y, 5000);
    Hazards.clear();
    for (const o of Enemies.list) {
      if (o.dead) continue;
      Particles.death(o.x, o.y, o.def.color, o.r);
      o.dead = true;
    }
    this.slowmo = 1.4;
    this.cinematic = this.bossDeath.dur + 0.4;
    AudioSys.play('bossDeath');
    this.flash(def.color, 0.4);
    this.shake(0.7);
  },

  updateBossDeath(rawDt) {
    const b = this.bossDeath;
    if (!b) return;
    b.t += rawDt;
    b.boomT -= rawDt;
    if (b.boomT <= 0 && b.t < b.dur) {
      b.boomT = 0.12;
      Particles.explosion(b.x + U.rand(-b.r, b.r) * 1.3, b.y + U.rand(-b.r, b.r) * 1.3, U.rand(40, 95), U.pick([b.color, '#ffffff', '#ffb627']));
      AudioSys.play('explosion');
      this.shake(0.25);
      if (b.id === 'null') this.glitch(0.3);
    }
    if (b.t >= b.dur) {
      this.bossDeath = null;
      Particles.explosion(b.x, b.y, 340, b.color);
      Particles.ring(b.x, b.y, 20, 1000, '#ffffff', 0.9, 14);
      Particles.shards(b.x, b.y, 60, b.color, 900, 1.4, 10);
      this.flash('#ffffff', 0.7);
      this.shake(1);
      AudioSys.play('explosion', { big: true });
      this.banner(Lang.t('msg.neutralized'), BOSS_DEFS[b.id].name, b.color, 2.6);
      if (b.id === 'null') {
        this.victory();
        return;
      }
      const xp = DISTRICTS[this.run.district].xp;
      for (let i = 0; i < 45; i++) this.spawnPickup('xp', b.x + U.rand(-90, 90), b.y + U.rand(-90, 90), 10 * xp, 500);
      this.spawnPickup('shard', b.x, b.y, b.id === 'warden' ? 25 : 40, 300);
      this.spawnPickup('chest', b.x + 70, b.y, 1, 200);
      this.spawnPickup('battery', b.x - 70, b.y, 1, 200);
      this.player.heal(this.player.stats.maxHp * 0.3);
      const a = this.arena;
      this.districtCleared(a ? a.x : b.x, a ? a.y + 60 : b.y + 140);
    }
  },

  districtCleared(x, y) {
    if (this.director.stage === 'portal') return;
    this.run.districtsCleared++;
    this.director.stage = 'portal';
    // keep the gate away from the player so leftover loot can be collected first
    const p = this.player;
    if (U.dist(x, y, p.x, p.y) < 280) {
      const a = Math.atan2(y - p.y, x - p.x);
      x = p.x + Math.cos(a) * 320;
      y = p.y + Math.sin(a) * 320;
    }
    x = U.clamp(x, 160, World.size - 160);
    y = U.clamp(y, 160, World.size - 160);
    if (World.circleBlocked(x, y, 70)) {
      const pt = World.randomOpenPoint(x, y, 120, 320, 70, 30);
      if (pt) { x = pt[0]; y = pt[1]; }
    }
    this.portal = { x, y, t: 0, r: 58, open: 0 };
    if (this.arena) this.arena.dissolve = true;
    this.banner(Lang.t('msg.gateOpen'), Lang.t('msg.gateOpenSub'), '#29e7ff', 3);
    AudioSys.play('portal');
    Music.setMood('calm');
  },

  updatePortal(dt) {
    const pt = this.portal;
    if (!pt) return;
    pt.t += dt;
    pt.open = Math.min(1, pt.t / 1.2);
    // per second rather than per frame, as dense as at 60 fps
    if (Math.random() < 0.8 * 60 * dt) {
      const a = Math.random() * TAU;
      Particles.add(pt.x + Math.cos(a) * 110, pt.y + Math.sin(a) * 110, -Math.cos(a) * 160, -Math.sin(a) * 160, 0.6, 5, Math.random() < 0.5 ? '#29e7ff' : '#ff2e88', 0, 0, 0.5);
    }
    const p = this.player;
    if (pt.open >= 1 && !p.dead && U.dist(p.x, p.y, pt.x, pt.y) < pt.r + p.r && this.levelQueue === 0 && this.pendingChest === 0) this.enterPortal();
  },

  enterPortal() {
    // everything still lying around is pulled along through the gate
    const loot = this.pickups;
    this.pickups = [];
    for (const k of loot) this.collect(k);
    this.portal = null;
    AudioSys.play('portal');
    const next = this.run.district + 1;
    this.state = 'transition';
    UI.showTransition(DISTRICTS[this.run.district], DISTRICTS[next], this.run, () => {
      this.loadDistrict(next);
      this.setPlaying();
      this.saveRunSnapshot();
    });
  },

  updateArena(dt) {
    const a = this.arena;
    if (!a) return;
    a.r = U.damp(a.r, a.targetR, 3, dt);
    if (a.dissolve) {
      a.alpha -= dt * 0.8;
      if (a.alpha <= 0) this.arena = null;
    }
  },

  clampToArena(e) {
    const a = this.arena;
    if (!a || a.dissolve) return;
    const dx = e.x - a.x, dy = e.y - a.y, d = Math.hypot(dx, dy), max = a.r - e.r;
    if (d > max && d > 0) {
      e.x = a.x + (dx / d) * max;
      e.y = a.y + (dy / d) * max;
    }
  },

  clampPointToArena(x, y, m) {
    const a = this.arena;
    if (!a) return [x, y];
    const dx = x - a.x, dy = y - a.y, d = Math.hypot(dx, dy), max = a.r - (m || 0);
    if (d > max && d > 0) return [a.x + (dx / d) * max, a.y + (dy / d) * max];
    return [x, y];
  },

  bossPhase(e, title, sub) {
    const color = e.def.color;
    this.banner(title, sub, color, 2.2);
    this.flash(color, 0.35);
    this.shake(0.6);
    AudioSys.play('phase');
    Particles.ring(e.x, e.y, 20, 700, color, 0.8, 12);
  },

  // ---------- scaling ----------

  districtProgress() {
    if (!this.run) return 0;
    const d = DISTRICTS[this.run.district];
    if (!this.director || this.director.stage !== 'waves') return 1;
    return Math.min(1, this.run.districtTime / d.duration);
  },

  enemyHpScale() {
    if (!this.run) return 1;
    return DISTRICTS[this.run.district].hp * (1 + 0.6 * this.districtProgress()) * (1 + Anomalies.mod(this, 'enemyHp'));
  },

  enemyDmgScale() {
    if (!this.run) return 1;
    return DISTRICTS[this.run.district].dmg * (1 + 0.2 * this.districtProgress());
  },

  bossDmg() {
    return this.run ? DISTRICTS[this.run.district].dmg : 1;
  },

  // average damage per second over roughly the last minute
  recentDps() {
    const run = this.run;
    if (!run || run.dmgSamples.length < 2) return 0;
    const first = run.dmgSamples[0];
    return (run.damage - first[1]) / Math.max(1, run.time - first[0]);
  },

  // ---------- combat ----------

  rebuildGrid() {
    const g = this.grid;
    g.clear();
    const list = Enemies.list;
    for (let i = 0; i < list.length; i++) {
      const e = list[i];
      if (!e.dead && e.spawnT <= 0) g.insert(e);
    }
  },

  projectileHit(p, e) {
    if (e.type === 'shield') {
      const hitA = Math.atan2(p.y - e.y, p.x - e.x);
      if (Math.abs(U.angleDiff(e.angle, hitA)) < 1.0) {
        Particles.sparks(p.x, p.y, 5, '#7ad7ff', hitA, 1.0, 320, 0.2, 2);
        AudioSys.play('block');
        return 'blocked';
      }
    }
    const sp = Math.hypot(p.vx, p.vy) || 1;
    // projectile hits never nest, so one options object serves all of them
    const hit = this.hitOpts;
    hit.source = p.weapon ? p.weapon.id : 'drone';
    hit.weapon = p.weapon;
    hit.kb = p.kb;
    hit.dirX = p.vx / sp;
    hit.dirY = p.vy / sp;
    hit.color = p.color;
    hit.critBonus = p.critBonus;
    this.damageEnemy(e, p.dmg, hit);
    const pl = this.player;
    const qs = pl.has('quantumsplit');
    if (qs && p.canSplit && Math.random() < 0.25 * qs) {
      for (let side = -1; side <= 1; side += 2) {
        const a = Math.atan2(p.vy, p.vx) + side * 0.55;
        const child = Projectiles.firePlayer({
          x: p.x, y: p.y, vx: Math.cos(a) * sp * 0.9, vy: Math.sin(a) * sp * 0.9,
          r: p.r * 0.8, dmg: p.dmg * 0.5, life: 0.4, color: p.color, weapon: p.weapon, kb: p.kb * 0.5, canSplit: false,
        });
        child.hits = [e.id];
      }
    }
    // split children do not advance the count, and at most one well opens every 0.6 s
    if (pl.has('singularity') && p.canSplit) {
      pl.hitCounter++;
      if (pl.hitCounter >= 15 && !(this.time - pl.singT < 0.6)) {
        pl.hitCounter = 0;
        pl.singT = this.time;
        const dm = 1 + this.run.district * 0.8;
        Weapons.spawnWell(this, null, e.x, e.y, e.x, e.y, { r: 95 * pl.stats.area, dur: 1.5, dmg: 5 * pl.stats.dmg * dm, burst: 45 * pl.stats.dmg * dm, pull: 520 });
      }
    }
    return 'hit';
  },

  damageEnemy(e, amount, o) {
    if (e.dead || e.untargetable) return false;
    o = o || {};
    const pl = this.player, run = this.run;
    if (e.invuln > 0) {
      if (!o.quiet && Math.random() < 0.25) Particles.sparks(e.x + U.rand(-e.r, e.r) * 0.6, e.y + U.rand(-e.r, e.r) * 0.6, 2, '#ffffff', null, TAU, 200, 0.15, 1.5);
      return false;
    }
    let dmg = amount;
    let crit = false;
    if (!o.noCrit && (pl.critT > 0 || Math.random() < pl.stats.crit + (o.critBonus || 0))) {
      crit = true;
      dmg *= o.critMult ? Math.max(o.critMult, pl.stats.critDmg) : pl.stats.critDmg;
    }
    if (e.freeze > 0) dmg *= 1.25;
    if (e.shock > 0) {
      let evolved = false;
      for (let i = 0; i < pl.weapons.length; i++) if (pl.weapons[i].id === 'arc') { evolved = !!pl.weapons[i].evolved; break; }
      dmg *= evolved ? 1.3 : 1.15;
    }
    if (e.vulnerable > 0) dmg *= 1.5;
    if (e.shielded) dmg *= 0.45;
    if (e.isBoss && pl.has('execution') && e.hp / e.maxHp < 0.2) dmg *= 1.25;

    e.hp -= dmg;
    e.flash = 0.08;
    run.damage += dmg;
    if (dmg > run.highestHit) run.highestHit = dmg;

    let executed = false;
    if (!e.isBoss && e.hp > 0 && pl.has('execution') && e.hp < e.maxHp * 0.1) {
      run.damage += e.hp;
      e.hp = 0;
      executed = true;
    }

    if (o.kb && !e.isBoss) {
      const res = 1 - (e.def.kbRes || 0);
      let dx = o.dirX, dy = o.dirY;
      if (dx === undefined) {
        const a = Math.atan2(e.y - pl.y, e.x - pl.x);
        dx = Math.cos(a);
        dy = Math.sin(a);
      }
      e.kx += dx * o.kb * res;
      e.ky += dy * o.kb * res;
    }
    if (o.elem === 'shock') e.shock = 2;
    if (o.stun && !e.isBoss) e.stun = Math.max(e.stun, o.stun);

    if (!o.noProc) {
      const inc = pl.has('incendiary');
      if (inc) {
        const dps = dmg * 0.1 * inc;
        if (e.burn <= 0 || dps > e.burnDps) e.burnDps = dps;
        e.burn = 3;
      }
      const cryo = pl.has('cryo');
      if (cryo && !e.isBoss && Math.random() < 0.1 * cryo) {
        if (e.freeze <= 0) Particles.shards(e.x, e.y, 5, '#9fe8ff', 140, 0.4, 5);
        e.freeze = 1.2;
      }
      const cond = pl.has('conductor');
      if (cond && o.source !== 'arc' && Math.random() < 0.15) this.conduct(e, dmg * 0.4 * cond);
      if (crit && pl.has('bloodcircuit') && pl.bloodBudget >= 1) {
        pl.bloodBudget -= 1;
        pl.hp = Math.min(pl.stats.maxHp, pl.hp + pl.has('bloodcircuit'));
      }
    }

    if (FloatText.enabled) {
      const lt = e.lastText;
      if (!crit && lt && lt.life > 0 && lt.age < 0.3 && !lt.crit) FloatText.bump(lt, dmg);
      else if (!o.quiet || crit) e.lastText = FloatText.add(e.x, e.y - e.r - 6, dmg, crit ? '#ffe23d' : '#ffffff', crit ? 24 : 15, crit);
    }
    if (executed) FloatText.add(e.x, e.y - e.r - 26, Lang.t('msg.executed'), '#ff3b6b', 14, false);

    if (!o.quiet) {
      const dir = o.dirX !== undefined ? Math.atan2(o.dirY, o.dirX) : null;
      Particles.hit(e.x, e.y, dir, o.color || '#ffffff', crit, e.r);
      AudioSys.play(crit ? 'crit' : 'hit');
    }
    if (dmg > 900) this.shake(0.12);

    if (e.hp <= 0) {
      this.killEnemy(e, o, crit);
      return true;
    }
    return false;
  },

  killEnemy(e, o, crit) {
    if (e.dead) return;
    e.dead = true;
    o = o || {};
    const run = this.run, pl = this.player;
    if (e.isBoss) { this.onBossKilled(e); return; }
    run.kills++;
    if (e.elite) run.elites++;
    Contracts.onKill(e, this);
    // volatile anomaly: every corpse leaves a delayed blast
    if (Anomalies.mod(this, 'volatile')) {
      Hazards.circle(e.x, e.y, 62 + e.r * 1.4, 0.35, 9 * this.enemyDmgScale(), { color: '#ffb627', sound: null, shake: 0 });
    }

    // juice: debris follows the killing blow; elites go down with a white snap and their own sound,
    // kill sounds climb with the streak (reused options object, no allocation per kill)
    Particles.death(e.x, e.y, e.def.color, e.r, o.dirX, o.dirY);
    if (e.elite || e.r > 22) {
      Particles.explosion(e.x, e.y, e.r * 2.6, e.def.color);
      this.shake(e.elite ? 0.3 : 0.1);
    }
    if (e.elite) {
      Particles.impact(e.x, e.y, e.r, e.def.color);
      this.flash('#ffffff', 0.1);
      AudioSys.play('eliteDie');
    } else {
      const so = AudioSys.opt;
      so.big = e.r > 20;
      so.pitch = run.streak;
      AudioSys.play('enemyDie', so);
    }

    const dxp = DISTRICTS[run.district].xp;
    if (e.xp > 0 && (!e.def.xpChance || Math.random() < e.def.xpChance)) this.dropXp(e.x, e.y, e.xp * dxp);
    if (Math.random() < 0.012 + 0.006 * pl.has('scavenger')) this.spawnPickup('battery', e.x, e.y);
    if (Math.random() < 0.004) this.spawnPickup('magnet', e.x, e.y);
    if (e.elite) {
      this.spawnPickup('chest', e.x, e.y, 1, 150);
      this.spawnPickup('shard', e.x + 24, e.y, 5 + run.district * 3, 150);
      this.spawnPickup('battery', e.x - 24, e.y, 1, 150);
      this.callout(Lang.t('msg.eliteDown'), '#ffc83d');
    }
    if (!e.revived && !e.def.noCorpse && e.type !== 'swarm' && e.type !== 'necro') {
      this.corpses.push({ type: e.type, x: e.x, y: e.y, t: this.time, used: false });
      if (this.corpses.length > 60) this.corpses.shift();
    }
    Enemies.onDeath(e, this);

    pl.energy = Math.min(100, pl.energy + 0.6);
    if (pl.has('frenzy')) {
      pl.frenzy = Math.min(20, pl.frenzy + 1);
      pl.frenzyT = 4;
    }
    const vol = pl.has('volatile');
    // chained blasts stop after three generations instead of sweeping a whole late crowd
    const gen = o.gen || 0;
    const chain = o.explosion && gen < 3 && pl.has('chainreaction') && Math.random() < 0.35;
    if ((vol && Math.random() < 0.1 * vol) || chain) {
      this.queueExplosion(e.x, e.y, 80 * pl.stats.explosionMult * pl.stats.area, (18 + pl.level * 2.2) * pl.stats.dmg * (1 + run.district * 0.5), { color: '#ff8a3d', source: 'explosion', gen: chain ? gen + 1 : 0 }, chain ? 0.1 : 0.05);
    }
    if (o.inWell) {
      this.queueExplosion(e.x, e.y, 70 * pl.stats.area * pl.stats.explosionMult, (20 + pl.level * 2) * pl.stats.dmg * (1 + run.district * 0.5), { color: '#b84dff', source: 'explosion' }, 0.08);
    }

    run.streak++;
    run.streakT = 2.5;
    if (run.streak > run.maxStreak) run.maxStreak = run.streak;
  },

  // reusable arrays for grid queries; nested calls (a kill inside a blast that damages again) get their own level
  takeList() {
    const d = this.queryDepth++;
    return this.queryLists[d] || (this.queryLists[d] = []);
  },

  dropList() {
    this.queryLists[--this.queryDepth].length = 0;
  },

  explode(x, y, r, dmg, o) {
    o = o || {};
    this.damageEnemiesInRadius(x, y, r, dmg, {
      source: o.source || 'explosion', explosion: true, gen: o.gen || 0, kb: o.kb === undefined ? 240 : o.kb,
      color: o.color, quiet: true, exclude: o.exclude,
    });
    const col = o.color || '#ff8a3d';
    if (o.small) {
      Particles.flash(x, y, r, col, 0.14);
      Particles.ring(x, y, r * 0.3, r, col, 0.25, 3);
      Particles.burst(x, y, 5, col, r * 3, 0.3, 4);
    } else {
      Particles.explosion(x, y, r, col);
      this.shake(Math.min(0.3, r / 600));
    }
    AudioSys.play('explosion', { big: o.big });
  },

  queueExplosion(x, y, r, dmg, o, delay) {
    if (this.pendingExplosions.length > 60) return;
    this.pendingExplosions.push({ x, y, r, dmg, o, t: delay || 0 });
  },

  updateExplosionQueue(dt) {
    let budget = 14;
    const q = this.pendingExplosions;
    let i = 0;
    while (i < q.length && budget > 0) {
      const ex = q[i];
      ex.t -= dt;
      if (ex.t <= 0) {
        q.splice(i, 1);
        budget--;
        this.explode(ex.x, ex.y, ex.r, ex.dmg, ex.o);
      } else {
        i++;
      }
    }
  },

  damageEnemiesInRadius(x, y, r, dmg, o) {
    const list = this.takeList();
    this.grid.query(x, y, r, list);
    // one copy per call carries the direction, the caller's options stay untouched
    const hit = Object.assign({}, o);
    let n = 0;
    try {
      for (let i = 0; i < list.length; i++) {
        const e = list[i];
        if (e.dead || e === o.exclude) continue;
        const rr = r + e.r;
        if (U.dist2(x, y, e.x, e.y) > rr * rr) continue;
        // phase dash nodes overlap on big targets, so one enemy takes trail damage at most every 0.2 s
        if (o.trail) {
          if (e.trailT > this.time) continue;
          e.trailT = this.time + 0.2;
        }
        const a = Math.atan2(e.y - y, e.x - x);
        hit.dirX = Math.cos(a);
        hit.dirY = Math.sin(a);
        this.damageEnemy(e, dmg, hit);
        n++;
      }
    } finally {
      this.dropList();
    }
    return n;
  },

  enemiesOnSegment(x1, y1, x2, y2, halfW) {
    const out = [];
    const seen = this.segSeen;
    seen.clear();
    const len = Math.hypot(x2 - x1, y2 - y1);
    const steps = Math.max(1, Math.ceil(len / 180));
    const tmp = this.segTmp;
    for (let i = 0; i <= steps; i++) {
      const px = x1 + ((x2 - x1) * i) / steps, py = y1 + ((y2 - y1) * i) / steps;
      this.grid.query(px, py, 130 + halfW, tmp);
      for (const e of tmp) {
        if (seen.has(e) || e.dead || e.untargetable || e.spawnT > 0) continue;
        const rr = halfW + e.r;
        if (U.pointSegDist2(e.x, e.y, x1, y1, x2, y2) < rr * rr) {
          seen.add(e);
          out.push(e);
        }
      }
    }
    seen.clear();
    tmp.length = 0;
    return out;
  },

  damageEnemiesOnSegment(x1, y1, x2, y2, halfW, dmg, o) {
    const a = Math.atan2(y2 - y1, x2 - x1);
    const hit = Object.assign({}, o, { dirX: Math.cos(a), dirY: Math.sin(a) });
    for (const e of this.enemiesOnSegment(x1, y1, x2, y2, halfW)) this.damageEnemy(e, dmg, hit);
  },

  pushEnemies(x, y, r, force) {
    const list = this.takeList();
    this.grid.query(x, y, r, list);
    for (let i = 0; i < list.length; i++) {
      const e = list[i];
      if (e.dead || e.isBoss) continue;
      const dx = e.x - x, dy = e.y - y, d = Math.hypot(dx, dy) || 1;
      if (d > r + e.r) continue;
      e.x += (dx / d) * force;
      e.y += (dy / d) * force;
    }
    this.dropList();
  },

  lightningStrikes(x, y, n, range, dmg) {
    const list = this.grid.query(x, y, range, []).filter(e => !e.dead && !e.untargetable && e.spawnT <= 0 && U.dist2(x, y, e.x, e.y) < range * range);
    U.shuffle(list);
    const k = Math.min(n, list.length);
    for (let i = 0; i < k; i++) {
      const e = list[i];
      this.addBoltLine(e.x + U.rand(-50, 50), e.y - 560, e.x, e.y, '#b9a2ff', 4);
      Particles.flash(e.x, e.y, 70, '#b9a2ff', 0.2);
      Particles.sparks(e.x, e.y, 8, '#e0d6ff', null, TAU, 320, 0.3, 2);
      this.damageEnemy(e, dmg, { source: 'storm', kb: 120, elem: 'shock', color: '#b9a2ff' });
    }
    if (k) AudioSys.play('zap');
  },

  conduct(src, dmg) {
    const list = this.takeList();
    this.grid.query(src.x, src.y, 190, list);
    let n = 0;
    try {
      for (let i = 0; i < list.length && n < 2; i++) {
        const e = list[i];
        if (e === src || e.dead || e.untargetable || e.spawnT > 0) continue;
        if (U.dist2(src.x, src.y, e.x, e.y) > 190 * 190) continue;
        this.addBoltLine(src.x, src.y, e.x, e.y, '#b9a2ff', 2);
        this.damageEnemy(e, dmg, { source: 'conductor', kb: 20, elem: 'shock', noProc: true, color: '#b9a2ff', quiet: true });
        n++;
      }
    } finally {
      this.dropList();
    }
  },

  findCorpse(x, y, r) {
    for (let i = this.corpses.length - 1; i >= 0; i--) {
      const c = this.corpses[i];
      if (c.used || this.time - c.t > 10) continue;
      if (U.dist2(x, y, c.x, c.y) < r * r) return c;
    }
    return null;
  },

  // ---------- visual helpers ----------

  shake(v) { this.cam.trauma = Math.min(1, this.cam.trauma + v); },
  flash(color, a) { this.flashColor = color; this.flashA = Math.max(this.flashA, a); },
  glitch(d) { this.glitchT = Math.max(this.glitchT, d); },

  banner(title, sub, color, dur) {
    if (this.banners.length > 3) this.banners.splice(1, 1);
    this.banners.push({ title, sub, color, dur: dur || 2.4, t: 0 });
  },

  callout(text, color) {
    this.callouts.push({ text, color, t: 0, dur: 1.8 });
    if (this.callouts.length > 4) this.callouts.shift();
  },

  // bolt points are stored flat (x, y, x, y, ...) in pooled arrays
  addBolt(pts, color, width) {
    const jag = this.boltPoints();
    for (let i = 0; i < pts.length - 1; i++) this.jagSegment(jag, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]);
    const last = pts[pts.length - 1];
    this.pushBolt(jag, last[0], last[1], color, width);
  },

  // a two point bolt without building a points array first
  addBoltLine(x1, y1, x2, y2, color, width) {
    const jag = this.boltPoints();
    this.jagSegment(jag, x1, y1, x2, y2);
    this.pushBolt(jag, x2, y2, color, width);
  },

  boltPoints() {
    const jag = this.boltPool.pop() || [];
    jag.length = 0;
    return jag;
  },

  jagSegment(jag, x1, y1, x2, y2) {
    const len = Math.hypot(x2 - x1, y2 - y1) || 1;
    const segs = Math.max(2, Math.floor(len / 26));
    const nx = -(y2 - y1) / len, ny = (x2 - x1) / len;
    for (let k = 0; k < segs; k++) {
      const tt = k / segs;
      const off = k === 0 ? 0 : U.rand(-1, 1) * Math.min(18, len * 0.12);
      jag.push(x1 + (x2 - x1) * tt + nx * off, y1 + (y2 - y1) * tt + ny * off);
    }
  },

  pushBolt(jag, x, y, color, width) {
    jag.push(x, y);
    if (this.bolts.length > this.fx.bolts) this.recycleBolt(this.bolts.shift());
    this.bolts.push({ pts: jag, color, width, life: 0.18, max: 0.18 });
  },

  recycleBolt(b) {
    if (this.boltPool.length < 64) this.boltPool.push(b.pts);
  },

  addBeamFx(x1, y1, x2, y2, width, color) {
    if (this.beams.length >= this.fx.beams) this.beams.shift();
    this.beams.push({ x1, y1, x2, y2, width, color, life: 0.24, max: 0.24 });
    Particles.sparks(x1, y1, 6, color, Math.atan2(y2 - y1, x2 - x1), 0.4, 700, 0.25, 2);
  },

  addShell(x1, y1, x2, y2, dur, color) {
    this.shells.push({ x1, y1, x2, y2, dur, color, t: 0 });
  },

  addTrail(x, y, dmg) {
    if (this.trails.length > 90) return;
    this.trails.push({ x, y, life: 1.1, dmg, tick: 0 });
  },

  updateTrails(dt) {
    if (!this.trails.length) return;
    const r = 38 * this.player.stats.area;
    for (let i = this.trails.length - 1; i >= 0; i--) {
      const tr = this.trails[i];
      tr.life -= dt;
      tr.tick -= dt;
      if (tr.tick <= 0) {
        tr.tick = 0.25;
        this.damageEnemiesInRadius(tr.x, tr.y, r, tr.dmg, { source: 'phasedash', kb: 0, quiet: true, trail: true, color: this.player.char.color });
      }
      if (tr.life <= 0) this.trails.splice(i, 1);
    }
  },

  updateFx(dt, rawDt) {
    for (let i = this.bolts.length - 1; i >= 0; i--) {
      this.bolts[i].life -= dt;
      if (this.bolts[i].life <= 0) this.recycleBolt(this.bolts.splice(i, 1)[0]);
    }
    for (let i = this.beams.length - 1; i >= 0; i--) {
      this.beams[i].life -= dt;
      if (this.beams[i].life <= 0) this.beams.splice(i, 1);
    }
    for (let i = this.shells.length - 1; i >= 0; i--) {
      const s = this.shells[i];
      const sdt = dt * this.enemyTimeScale;
      s.t += sdt;
      if (s.t >= s.dur) { this.shells.splice(i, 1); continue; }
      // trail sparks per second instead of per drawn frame, as dense as at 60 fps
      if (Math.random() < 0.4 * 60 * sdt) {
        const k = s.t / s.dur;
        Particles.trail(U.lerp(s.x1, s.x2, k), U.lerp(s.y1, s.y2, k) - Math.sin(k * Math.PI) * 240, s.color, 6, 0.25);
      }
    }
    this.hurtFlash = Math.max(0, this.hurtFlash - rawDt * 1.8);
    this.flashA = Math.max(0, this.flashA - rawDt * 2.2);
    this.glitchT = Math.max(0, this.glitchT - rawDt);
    if (this.fx.glitch && this.run.district >= 2 && Math.random() < rawDt * 0.1) this.glitch(0.18);
    if (this.banners.length) {
      const b = this.banners[0];
      b.t += rawDt;
      if (b.t >= b.dur) this.banners.shift();
    }
    for (let i = this.callouts.length - 1; i >= 0; i--) {
      this.callouts[i].t += rawDt;
      if (this.callouts[i].t >= this.callouts[i].dur) this.callouts.splice(i, 1);
    }
    if (this.bossIntro) {
      this.bossIntro.t += rawDt;
      if (this.bossIntro.t >= this.bossIntro.dur) this.bossIntro = null;
    }
    while (this.corpses.length && this.time - this.corpses[0].t > 10) this.corpses.shift();
    this.pickupPitchT -= rawDt;
    if (this.pickupPitchT <= 0) this.pickupPitch = 0;
  },

  updateStreak(dt) {
    const run = this.run;
    if (run.streak > 0) {
      run.streakT -= dt;
      if (run.streakT <= 0) {
        run.streak = 0;
        run.nextMilestone = 25;
      }
    }
    if (run.streak >= run.nextMilestone) {
      const m = run.nextMilestone;
      this.callout(Lang.t('msg.streak', { n: m }), m >= 100 ? '#ff3df2' : '#ffb627');
      AudioSys.play('streak');
      const p = this.player;
      p.energy = Math.min(100, p.energy + 25);
      if (m >= 100) p.heal(p.stats.maxHp * 0.08);
      run.nextMilestone = m < 50 ? 50 : m < 100 ? 100 : m + 100;
    }
  },

  updateCamera(dt) {
    const p = this.player, c = this.cam;
    let tx = p.x + (Input.mouse.x - VIEW_W / 2) * 0.12;
    let ty = p.y + (Input.mouse.y - VIEW_H / 2) * 0.12;
    if (this.bossDeath) {
      tx = U.lerp(tx, this.bossDeath.x, 0.6);
      ty = U.lerp(ty, this.bossDeath.y, 0.6);
    }
    // the camera stops at the map edge, so it chases the goal clamped to that edge. chasing the raw goal left a
    // standing "lag" of ~500 px near the edge, which the aim read as camera lag and froze inside a ~1000 px dead zone
    const m = 140;
    tx = U.clamp(tx, VIEW_W / 2 - m, World.size - VIEW_W / 2 + m);
    ty = U.clamp(ty, VIEW_H / 2 - m, World.size - VIEW_H / 2 + m);
    c.x = U.damp(c.x, tx, 8, dt);
    c.y = U.damp(c.y, ty, 8, dt);
    // how far the camera trails its goal. the aim uses it to tell a cursor offset from lag
    c.lag = Math.hypot(c.x - tx, c.y - ty);
    // only matters when the view or the map just changed size
    c.x = U.clamp(c.x, VIEW_W / 2 - m, World.size - VIEW_W / 2 + m);
    c.y = U.clamp(c.y, VIEW_H / 2 - m, World.size - VIEW_H / 2 + m);
    c.trauma = Math.max(0, c.trauma - dt * 1.5);
    const amt = c.trauma * c.trauma * 30 * SaveSystem.data.settings.shake;
    c.sx = (Math.random() * 2 - 1) * amt;
    c.sy = (Math.random() * 2 - 1) * amt;
    // the glitch jolts the picture sideways instead of copying strips of the canvas onto itself
    if (this.glitchT > 0 && SaveSystem.data.settings.flashes > 0.15) c.sx += (Math.random() * 2 - 1) * 7 * Math.min(1, this.glitchT * 2);
  },

  // ---------- pickups and experience ----------

  spawnPickup(type, x, y, value, burst) {
    const a = Math.random() * TAU, s = U.rand(0.3, 1) * (burst || 90);
    this.pickups.push({ type, x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, value: value || 1, t: 0, magnet: false, pull: 0 });
  },

  dropXp(x, y, value) {
    let v = value;
    let guard = 0;
    while (v > 0.01 && guard++ < 30) {
      const piece = v >= 50 ? 25 : v >= 10 ? 5 : v;
      this.spawnPickup('xp', x + U.rand(-8, 8), y + U.rand(-8, 8), piece, v > 5 ? 120 : 40);
      v -= piece;
    }
    if (this.pickups.length > 380 && Math.abs(this.time - this.xpCompactT) > 0.5) this.compactXp();
  },

  // merges resting gems that share a 220 px cell, in place and at most twice a second. only gems outside the view merge, so no
  // gem ever vanishes in front of the player; when the visible ones alone still flood the list, the surplus flies to the player
  compactXp() {
    this.xpCompactT = this.time;
    const buckets = this.xpBuckets, list = this.pickups, v = this.view;
    const x0 = v.x0 - 40, x1 = v.x1 + 40, y0 = v.y0 - 40, y1 = v.y1 + 40;
    let w = 0;
    for (let i = 0; i < list.length; i++) {
      const k = list[i];
      if (k.type === 'xp' && !k.magnet && (k.x < x0 || k.x > x1 || k.y < y0 || k.y > y1)) {
        const key = Math.floor(k.x / 220) * 10000 + Math.floor(k.y / 220);
        const b = buckets.get(key);
        if (b) { b.value += k.value; continue; }
        buckets.set(key, k);
      }
      list[w++] = k;
    }
    list.length = w;
    buckets.clear();
    let surplus = w - 380;
    for (let i = 0; i < w && surplus > 0; i++) {
      const k = list[i];
      if (k.type === 'xp' && !k.magnet) { k.magnet = true; surplus--; }
    }
  },

  addXp(v) {
    const p = this.player;
    p.xp += v;
    let guard = 0;
    while (p.xp >= p.xpNext && guard++ < 50) {
      p.xp -= p.xpNext;
      p.level++;
      p.xpNext = Player.xpFor(p.level);
      this.levelQueue++;
      this.run.levelsGained++;
    }
  },

  updatePickups(dt) {
    const p = this.player;
    if (p.dead) return;
    const radius = p.stats.pickup;
    const r2 = radius * radius, chestR2 = r2 * 0.36;
    const list = this.pickups;
    const drag = Math.exp(-5 * dt);
    for (let i = list.length - 1; i >= 0; i--) {
      const k = list[i];
      k.t += dt;
      const dx = p.x - k.x, dy = p.y - k.y;
      const d2 = dx * dx + dy * dy;
      if (!k.magnet && k.t > 0.3 && d2 < (k.type === 'chest' ? chestR2 : r2)) k.magnet = true;
      if (k.magnet && k.t > 0.15) {
        const d = Math.sqrt(d2) || 1;
        k.pull += dt * 1800;
        const sp = 420 + k.pull;
        k.vx = (dx / d) * sp;
        k.vy = (dy / d) * sp;
      } else {
        k.vx *= drag;
        k.vy *= drag;
      }
      k.x += k.vx * dt;
      k.y += k.vy * dt;
      if (k.t > 0.15 && d2 < (p.r + 14) * (p.r + 14)) {
        this.collect(k);
        list[i] = list[list.length - 1];
        list.pop();
      }
    }
  },

  collect(k) {
    const p = this.player, run = this.run;
    switch (k.type) {
      case 'xp':
        this.addXp(k.value * p.stats.xpMult);
        this.pickupPitch = Math.min(24, this.pickupPitch + 1);
        this.pickupPitchT = 0.45;
        AudioSys.opt.pitch = this.pickupPitch;
        AudioSys.play('pickup', AudioSys.opt);
        // juice: collect pop in the gem's colour, rate limited inside pop
        Particles.pop(k.x, k.y, this.gemColors[k.value >= 12 ? 2 : k.value >= 3 ? 1 : 0], k.value >= 12 ? 26 : 18);
        break;
      case 'battery':
        p.heal(Math.max(15, p.stats.maxHp * 0.2));
        AudioSys.play('heal');
        Particles.ring(p.x, p.y, 10, 60, '#5dff9a', 0.4, 3);
        break;
      case 'magnet':
        for (const o of this.pickups) if (o.type === 'xp') o.magnet = true;
        this.callout(Lang.t('msg.magnet'), '#3da5ff');
        AudioSys.play('portal');
        break;
      case 'shard':
        run.shardsCollected += k.value;
        FloatText.add(p.x, p.y - 44, '+' + k.value + ' ◆', '#ffc83d', 20, true);
        AudioSys.play('shard');
        Particles.flash(k.x, k.y, 40, '#ffc83d', 0.2);
        Particles.ring(k.x, k.y, 8, 70, '#ffc83d', 0.3, 3);
        break;
      case 'chest':
        this.pendingChest++;
        AudioSys.play('chest');
        Particles.burst(k.x, k.y, 30, '#ffb627', 420, 0.6, 7);
        // juice: the cache bursts open, white snap and a gold shock ring
        Particles.flash(k.x, k.y, 90, '#ffffff', 0.18);
        Particles.ring(k.x, k.y, 12, 150, '#ffb627', 0.45, 6);
        break;
    }
  },

  openLevelUp(chest) {
    const p = this.player;
    if (chest) this.pendingChest--;
    else this.levelQueue--;
    const n = 3 + Progression.meta('choices') + Anomalies.boon(this.run, 'choices');
    const cards = Upgrades.roll(p, this, n, chest ? 'rare' : null);
    this.state = 'levelup';
    AudioSys.play(chest ? 'chest' : 'levelup');
    AudioSys.duck(true);
    Particles.ring(p.x, p.y, 10, 170, chest ? '#ffb627' : '#29e7ff', 0.6, 6);
    UI.showLevelUp(cards, { level: p.level, chest });
  },

  openAnomaly() {
    this.pendingAnomaly = false;
    const cards = Anomalies.roll(this);
    if (!cards.length) return;
    this.state = 'levelup';
    AudioSys.play('chest');
    AudioSys.duck(true);
    UI.showLevelUp(cards, { anomaly: true, level: this.player.level });
  },

  chooseCard(card) {
    if (this.state !== 'levelup') return;
    Upgrades.apply(this.player, this, card);
    AudioSys.play('select', { rarity: card.rarity });
    UI.levelCards = null;
    this.setPlaying();
    this.player.invuln = Math.max(this.player.invuln, 0.6);
  },

  reroll() {
    if (this.state !== 'levelup' || !this.run || this.run.rerolls <= 0 || UI.picked || !UI.levelCards) return;
    // anomalies are a forced pick; R used to turn them into ordinary upgrade cards
    if (UI.levelCards[0] && UI.levelCards[0].type === 'anomaly') return;
    this.run.rerolls--;
    UI.levelCards = Upgrades.roll(this.player, this, UI.levelCards.length, UI.levelInfo.chest ? 'rare' : null);
    UI.levelOpenedAt = performance.now() - 150;
    UI.renderCards();
    AudioSys.play('uiClick');
  },

  // ---------- rendering ----------

  render() {
    const ctx = this.ctx, S = this.scale;
    // behind pause, cards, transition and results the picture stands still, so it is drawn once and left alone
    const still = this.state === 'paused' || this.state === 'levelup' || this.state === 'transition' || this.state === 'results';
    if (still && this.player && this.frozen === this.state && !this.redraw) return;
    this.frozen = still ? this.state : '';
    this.redraw = false;
    if (this.state === 'menu' || !this.player) {
      ctx.setTransform(S, 0, 0, S, 0, 0);
      World.drawMenu(ctx, this.time);
      World.drawWeather(ctx);
      ctx.drawImage(World.vignette, 0, 0, VIEW_W, VIEW_H);
      return;
    }
    this.renderGame(ctx);
    // the picture behind pause, cards and results is blurred once here, a backdrop filter redid it on every composite
    if (still && this.fx.blur && 'filter' in ctx) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.filter = 'blur(' + ((4 * this.canvas.width) / this.cssW).toFixed(1) + 'px)';
      ctx.drawImage(this.canvas, 0, 0);
      ctx.filter = 'none';
    }
  },

  renderGame(ctx) {
    const S = this.scale, c = this.cam, t = this.time;
    const camX = c.x + c.sx, camY = c.y + c.sy;
    const v = this.view;
    v.x0 = camX - VIEW_W / 2 - 80;
    v.x1 = camX + VIEW_W / 2 + 80;
    v.y0 = camY - VIEW_H / 2 - 80;
    v.y1 = camY + VIEW_H / 2 + 80;
    ctx.setTransform(S, 0, 0, S, (VIEW_W / 2 - camX) * S, (VIEW_H / 2 - camY) * S);

    World.drawGround(ctx, v);
    this.drawTrails(ctx);
    Hazards.drawLow(ctx, t);
    this.drawPickups(ctx, v);
    World.drawObstacles(ctx, v);
    this.drawPortal(ctx);
    Contracts.draw(ctx, this);
    Enemies.draw(ctx, this, v);
    this.player.draw(ctx, this);
    Weapons.draw(ctx, this, this.player);
    Projectiles.draw(ctx, v);
    this.drawShells(ctx);
    this.drawBeams(ctx);
    this.drawBolts(ctx);
    Hazards.drawHigh(ctx, t);
    this.drawArena(ctx);
    Particles.draw(ctx, v);
    if (SaveSystem.data.settings.damageNumbers) FloatText.draw(ctx);

    ctx.setTransform(S, 0, 0, S, 0, 0);
    this.drawScreenFx(ctx);
    UI.drawHUD(ctx, this);
    Contracts.drawHud(ctx, this);
    this.drawCursor(ctx);
  },


  drawScreenFx(ctx) {
    const st = SaveSystem.data.settings;
    const vig = st.vignette, fl = st.flashes;
    World.drawWeather(ctx);
    if (vig > 0 && this.fx.vignette) {
      ctx.globalAlpha = Math.min(1, vig);
      ctx.drawImage(World.vignette, 0, 0, VIEW_W, VIEW_H);
      // above 100 % the darkening is layered a second time with the excess, so the slider keeps working up to 200 %
      if (vig > 1) {
        ctx.globalAlpha = Math.min(1, vig - 1);
        ctx.drawImage(World.vignette, 0, 0, VIEW_W, VIEW_H);
      }
      ctx.globalAlpha = 1;
    }
    if (Anomalies.mod(this, 'blackout')) {
      ctx.globalAlpha = 0.72;
      ctx.drawImage(World.vignette, 0, 0, VIEW_W, VIEW_H);
      ctx.drawImage(World.vignette, 0, 0, VIEW_W, VIEW_H);
      ctx.globalAlpha = 1;
    }
    if (World.flashA > 0 && fl > 0) {
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = World.d.pal.edge;
      ctx.globalAlpha = World.flashA * 0.2 * fl;
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
    }
    const p = this.player;
    const low = !p.dead && p.hp / p.stats.maxHp < 0.3;
    const hurtA = Math.max(this.hurtFlash, low ? 0.3 + 0.22 * Math.sin(this.time * 6) : 0);
    if (hurtA > 0) {
      ctx.globalAlpha = Math.min(1, hurtA) * Math.max(0.25, fl);
      ctx.drawImage(World.hurtVignette, 0, 0, VIEW_W, VIEW_H);
      ctx.globalAlpha = 1;
    }
    if (this.chronoT > 0) {
      ctx.fillStyle = 'rgba(70,110,255,0.12)';
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    }
    if (this.flashA > 0 && fl > 0) {
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = this.flashColor;
      ctx.globalAlpha = Math.min(1, this.flashA) * fl;
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
    }
    if (this.glitchT > 0 && fl > 0.15) this.drawGlitch(ctx);
  },

  // torn bands in red and cyan; reading the canvas back into itself forced the browser to finish and copy the whole frame
  drawGlitch(ctx) {
    const k = Math.min(1, this.glitchT * 2);
    if (Math.random() > 0.35 + 0.5 * k) return;
    ctx.globalCompositeOperation = 'lighter';
    const n = 1 + Math.floor(Math.random() * this.fx.glitchBands * k);
    for (let i = 0; i < n; i++) {
      const h = U.rand(4, 36);
      const y = Math.random() * (VIEW_H - h);
      const dx = U.rand(-28, 28) * k;
      ctx.fillStyle = 'rgba(255,0,68,0.1)';
      ctx.fillRect(dx, y, VIEW_W, h);
      ctx.fillStyle = 'rgba(0,229,255,0.1)';
      ctx.fillRect(-dx, y + h * 0.3, VIEW_W, h * 0.6);
    }
    ctx.fillStyle = Math.random() < 0.5 ? 'rgba(255,0,68,0.12)' : 'rgba(0,229,255,0.12)';
    ctx.fillRect(0, Math.random() * VIEW_H, VIEW_W, U.rand(2, 10));
    ctx.globalCompositeOperation = 'source-over';
  },

  drawCursor(ctx) {
    if (this.state !== 'playing') return;
    const m = Input.mouse, p = this.player;
    let ready = 1;
    for (let i = 0; i < p.weapons.length; i++) {
      if (p.weapons[i].def.kind === 'aimed') { ready = p.weapons[i].readiness(); break; }
    }
    ctx.strokeStyle = '#29e7ff';
    ctx.lineWidth = 2;
    ctx.globalAlpha = 0.9;
    ctx.beginPath();
    ctx.arc(m.x, m.y, 11, 0, TAU);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(m.x + 6, m.y);
    ctx.lineTo(m.x + 18, m.y);
    ctx.moveTo(m.x - 6, m.y);
    ctx.lineTo(m.x - 18, m.y);
    ctx.moveTo(m.x, m.y + 6);
    ctx.lineTo(m.x, m.y + 18);
    ctx.moveTo(m.x, m.y - 6);
    ctx.lineTo(m.x, m.y - 18);
    ctx.stroke();
    if (ready < 1) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(m.x, m.y, 22, -Math.PI / 2, -Math.PI / 2 + TAU * ready);
      ctx.stroke();
    }
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(m.x - 1.5, m.y - 1.5, 3, 3);
    ctx.globalAlpha = 1;
  },

  drawTrails(ctx) {
    if (!this.trails.length) return;
    const img = Glow.get(this.player.char.color);
    ctx.globalCompositeOperation = 'lighter';
    for (const tr of this.trails) {
      ctx.globalAlpha = Math.min(1, tr.life) * 0.55;
      ctx.drawImage(img, tr.x - 28, tr.y - 28, 56, 56);
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  },

  // glow and diamond baked together per gem tier; rebuilt when the render scale or the glow sprites change
  gemSprite(tier) {
    const s = this.gemSizes[tier], col = this.gemColors[tier], glow = Glow.get(col);
    const px = Math.max(8, Math.ceil(s * 4 * this.scale));
    const c = this.gemCache[tier];
    if (c && c.glow === glow && c.px === px) return c.cv;
    const cv = c ? c.cv : document.createElement('canvas');
    cv.width = cv.height = px;
    const g = cv.getContext('2d');
    const k = px / (s * 4);
    g.setTransform(k, 0, 0, k, px / 2, px / 2);
    g.globalCompositeOperation = 'lighter';
    g.globalAlpha = 0.7;
    g.drawImage(glow, -s * 2, -s * 2, s * 4, s * 4);
    g.globalAlpha = 1;
    g.fillStyle = col;
    g.beginPath();
    g.moveTo(0, -s);
    g.lineTo(s * 0.7, 0);
    g.lineTo(0, s);
    g.lineTo(-s * 0.7, 0);
    g.closePath();
    g.fill();
    this.gemCache[tier] = { cv, glow, px };
    return cv;
  },

  drawPickups(ctx, v) {
    const t = this.time, list = this.pickups;
    if (!list.length) return;
    ctx.globalCompositeOperation = 'lighter';
    // experience gems first, one image each, so hundreds of them stay consecutive draws of three textures
    const g0 = this.gemSprite(0), g1 = this.gemSprite(1), g2 = this.gemSprite(2);
    for (let i = 0; i < list.length; i++) {
      const k = list[i];
      if (k.type !== 'xp' || k.x < v.x0 || k.x > v.x1 || k.y < v.y0 || k.y > v.y1) continue;
      const tier = k.value >= 12 ? 2 : k.value >= 3 ? 1 : 0;
      // juice: gems pop in slightly oversized, then spin (width follows a cosine) and bob; still one image each
      const s = this.gemSizes[tier] * (k.t < 0.2 ? 0.4 + k.t * 3.6 : 1);
      const sw = s * (0.45 + 0.55 * Math.abs(Math.cos(t * 3 + k.x * 0.07)));
      ctx.drawImage(tier === 2 ? g2 : tier === 1 ? g1 : g0, k.x - sw * 2, k.y - s * 2 + Math.sin(t * 4 + k.x * 0.05) * 2, sw * 4, s * 4);
    }
    for (let i = 0; i < list.length; i++) {
      const k = list[i];
      if (k.type === 'xp' || k.x < v.x0 || k.x > v.x1 || k.y < v.y0 || k.y > v.y1) continue;
      const bob = Math.sin(t * 4 + k.x * 0.05) * 2;
      if (k.type === 'battery') {
        ctx.drawImage(Glow.get('#5dff9a'), k.x - 20, k.y - 20 + bob, 40, 40);
        ctx.fillStyle = '#eafff1';
        ctx.fillRect(k.x - 3, k.y - 9 + bob, 6, 18);
        ctx.fillRect(k.x - 9, k.y - 3 + bob, 18, 6);
      } else if (k.type === 'magnet') {
        ctx.drawImage(Glow.get('#3da5ff'), k.x - 22, k.y - 22 + bob, 44, 44);
        ctx.strokeStyle = '#dff0ff';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(k.x, k.y + bob, 8, Math.PI, 0, true);
        ctx.stroke();
      } else if (k.type === 'shard') {
        ctx.globalAlpha = 0.8 + 0.2 * Math.sin(t * 6);
        ctx.drawImage(Glow.get('#ffc83d'), k.x - 26, k.y - 26 + bob, 52, 52);
        ctx.globalAlpha = 1;
        ctx.fillStyle = '#fff3c4';
        // juice: the shard spins like the gems
        const sw = 9 * (0.3 + 0.7 * Math.abs(Math.cos(t * 2.6 + k.x * 0.07)));
        ctx.beginPath();
        ctx.moveTo(k.x, k.y - 12 + bob);
        ctx.lineTo(k.x + sw, k.y + bob);
        ctx.lineTo(k.x, k.y + 12 + bob);
        ctx.lineTo(k.x - sw, k.y + bob);
        ctx.closePath();
        ctx.fill();
      } else if (k.type === 'chest') {
        ctx.fillStyle = '#ffb627';
        ctx.globalAlpha = 0.14 + 0.06 * Math.sin(t * 4);
        ctx.fillRect(k.x - 16, k.y - 420, 32, 420);
        ctx.globalAlpha = 0.9;
        ctx.drawImage(Glow.get('#ffb627'), k.x - 40, k.y - 40 + bob, 80, 80);
        ctx.globalAlpha = 1;
        ctx.globalCompositeOperation = 'source-over';
        ctx.fillStyle = '#2a1a04';
        ctx.fillRect(k.x - 15, k.y - 12 + bob, 30, 24);
        ctx.strokeStyle = '#ffd98a';
        ctx.lineWidth = 2;
        ctx.strokeRect(k.x - 15, k.y - 12 + bob, 30, 24);
        ctx.fillStyle = '#ffb627';
        ctx.fillRect(k.x - 15, k.y - 3 + bob, 30, 4);
        UI.text(ctx, Lang.t('msg.cache'), k.x, k.y - 30 + bob, 11, '#ffc83d', 'center', 800, FONT_MONO);
        ctx.globalCompositeOperation = 'lighter';
      }
    }
    ctx.globalCompositeOperation = 'source-over';
  },

  drawPortal(ctx) {
    const pt = this.portal;
    if (!pt) return;
    const t = this.time, o = U.easeOutCubic(pt.open);
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.18 * o;
    ctx.fillStyle = '#29e7ff';
    ctx.fillRect(pt.x - 34, pt.y - 700, 68, 700);
    ctx.globalAlpha = 0.6 * o;
    ctx.drawImage(Glow.soft('#29e7ff'), pt.x - 200, pt.y - 200, 400, 400);
    for (let k = 0; k < 4; k++) {
      ctx.strokeStyle = k % 2 ? '#ff2e88' : '#29e7ff';
      ctx.globalAlpha = 0.8 * o;
      ctx.lineWidth = 4 - k * 0.6;
      const r = (pt.r + k * 16) * o;
      const a0 = t * (1.5 + k * 0.6) * (k % 2 ? -1 : 1);
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, Math.max(1, r), a0, a0 + 4.2);
      ctx.stroke();
    }
    ctx.globalAlpha = o;
    ctx.drawImage(Glow.get('#ffffff'), pt.x - 34, pt.y - 34, 68, 68);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    UI.text(ctx, Lang.t('msg.gate'), pt.x, pt.y - pt.r - 58, 14, '#29e7ff', 'center', 800, FONT_MONO);
  },

  drawArena(ctx) {
    const a = this.arena;
    if (!a) return;
    const alpha = a.dissolve ? Math.max(0, a.alpha) : 1;
    const col = this.boss ? this.boss.def.color : '#29e7ff';
    const t = this.time;
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = col;
    ctx.globalAlpha = 0.22 * alpha;
    ctx.lineWidth = 30;
    ctx.beginPath();
    ctx.arc(a.x, a.y, a.r, 0, TAU);
    ctx.stroke();
    ctx.globalAlpha = 0.95 * alpha;
    ctx.lineWidth = 3.5;
    ctx.stroke();
    ctx.globalAlpha = 0.45 * alpha;
    ctx.lineWidth = 2;
    ctx.setLineDash([30, 22]);
    ctx.lineDashOffset = -t * 60;
    ctx.beginPath();
    ctx.arc(a.x, a.y, a.r - 16, 0, TAU);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.lineDashOffset = 0;
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  },

  drawBolts(ctx) {
    if (!this.bolts.length) return;
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    for (const b of this.bolts) {
      const a = b.life / b.max;
      ctx.beginPath();
      ctx.moveTo(b.pts[0], b.pts[1]);
      for (let i = 2; i < b.pts.length; i += 2) ctx.lineTo(b.pts[i], b.pts[i + 1]);
      ctx.strokeStyle = b.color;
      ctx.globalAlpha = 0.3 * a;
      ctx.lineWidth = b.width * 3.5;
      ctx.stroke();
      ctx.globalAlpha = a;
      ctx.lineWidth = b.width;
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = b.width * 0.4;
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.lineCap = 'butt';
    ctx.globalCompositeOperation = 'source-over';
  },

  drawBeams(ctx) {
    if (!this.beams.length) return;
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';
    for (const b of this.beams) {
      const a = b.life / b.max;
      ctx.beginPath();
      ctx.moveTo(b.x1, b.y1);
      ctx.lineTo(b.x2, b.y2);
      ctx.strokeStyle = b.color;
      ctx.globalAlpha = 0.25 * a;
      ctx.lineWidth = b.width * 3 * (0.6 + a * 0.4);
      ctx.stroke();
      ctx.globalAlpha = 0.9 * a;
      ctx.lineWidth = b.width * a;
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.globalAlpha = a;
      ctx.lineWidth = b.width * 0.35 * a;
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.lineCap = 'butt';
    ctx.globalCompositeOperation = 'source-over';
  },

  drawShells(ctx) {
    if (!this.shells.length) return;
    ctx.globalCompositeOperation = 'lighter';
    for (const s of this.shells) {
      const k = s.t / s.dur;
      const x = U.lerp(s.x1, s.x2, k), y = U.lerp(s.y1, s.y2, k) - Math.sin(k * Math.PI) * 240;
      ctx.drawImage(Glow.get(s.color), x - 13, y - 13, 26, 26);
    }
    ctx.globalCompositeOperation = 'source-over';
  },
};

window.addEventListener('load', () => Game.boot());
