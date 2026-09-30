'use strict';
// dom menus, level-up cards, canvas hud and procedural icons

const Icons = {
  cache: {},

  canvas(key, color, size) {
    size = size || 64;
    const k = key + '|' + color + '|' + size;
    if (this.cache[k]) return this.cache[k];
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const g = c.getContext('2d');
    g.translate(size / 2, size / 2);
    g.scale(size / 64, size / 64);
    g.strokeStyle = color;
    g.fillStyle = color;
    g.lineWidth = 4;
    g.lineCap = 'round';
    g.lineJoin = 'round';
    g.shadowColor = color;
    g.shadowBlur = 8;
    this.draw(g, key, color);
    this.cache[k] = c;
    return c;
  },

  url(key, color, size) {
    const c = this.canvas(key, color, size);
    if (!c._url) c._url = c.toDataURL();
    return c._url;
  },

  poly(g, pts, fill) {
    g.beginPath();
    g.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
    g.closePath();
    if (fill) g.fill(); else g.stroke();
  },

  draw(g, key, color) {
    // operatives are drawn with their real chassis, 'c:<id>:<model>' picks a later model
    if (key.startsWith('c:')) {
      const parts = key.split(':');
      Chassis.drawPortrait(g, parts[1], Number(parts[2]) || 0);
      return;
    }
    const P = (pts, fill) => this.poly(g, pts, fill);
    const line = (x1, y1, x2, y2) => { g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); };
    const circle = (x, y, r, fill) => { g.beginPath(); g.arc(x, y, r, 0, TAU); if (fill) g.fill(); else g.stroke(); };
    switch (key) {
      case 'w:pistol':
        g.fillRect(-20, -10, 32, 12); g.fillRect(-18, 0, 10, 18); g.fillRect(12, -7, 12, 6); break;
      case 'w:rifle':
        g.fillRect(-28, -8, 46, 10); g.fillRect(-10, 0, 8, 14); g.fillRect(18, -5, 12, 4); g.fillRect(-28, -4, 8, 14); break;
      case 'w:shotgun':
        for (const a of [-0.4, 0, 0.4]) line(-22, 0, -22 + Math.cos(a) * 44, Math.sin(a) * 44);
        for (const a of [-0.4, 0, 0.4]) circle(-22 + Math.cos(a) * 44, Math.sin(a) * 44, 4, true);
        break;
      case 'w:railgun':
        line(-28, 0, 28, 0);
        for (const x of [-14, 0, 14]) { g.beginPath(); g.ellipse(x, 0, 4, 13, 0, 0, TAU); g.stroke(); }
        break;
      case 'w:arc':
        g.beginPath(); g.moveTo(-24, -22); g.lineTo(-4, -6); g.lineTo(-12, 2); g.lineTo(10, 14); g.lineTo(2, 18); g.lineTo(24, 24); g.stroke(); break;
      case 'w:blades':
        circle(0, 0, 7, true);
        g.lineWidth = 2; circle(0, 0, 22); g.lineWidth = 4;
        P([[0, -30], [6, -22], [0, -14], [-6, -22]], true);
        P([[0, 30], [6, 22], [0, 14], [-6, 22]], true);
        break;
      case 'w:drones':
        for (const [x, y] of [[-16, -14], [16, -10], [0, 16]]) P([[x + 10, y], [x - 7, y + 7], [x - 3, y], [x - 7, y - 7]], true);
        break;
      case 'w:blackhole':
        g.lineWidth = 3;
        for (let k = 0; k < 3; k++) { g.beginPath(); g.arc(0, 0, 10 + k * 8, k, k + 3.6); g.stroke(); }
        g.fillStyle = '#000'; g.shadowBlur = 0; circle(0, 0, 7, true);
        break;
      case 'a:emp': case 'emp':
        circle(0, 0, 6, true); g.lineWidth = 3; circle(0, 0, 16); g.lineWidth = 2; circle(0, 0, 26); break;
      case 'a:blink':
        g.setLineDash([6, 6]); line(-26, 10, 10, -6); g.setLineDash([]); P([[26, -14], [8, -14], [14, 0]], true); break;
      case 'a:fortress': case 'armor':
        P([[0, -26], [22, -14], [22, 6], [0, 26], [-22, 6], [-22, -14]]); circle(0, 0, 6, true); break;
      case 'a:nanite': case 'regen':
        g.fillRect(-5, -20, 10, 40); g.fillRect(-20, -5, 40, 10);
        for (const [x, y] of [[-20, -20], [20, -20], [-20, 20], [20, 20]]) circle(x, y, 3, true);
        break;
      case 'a:chrono': case 'time':
        circle(0, 0, 24); line(0, 0, 0, -15); line(0, 0, 11, 6); break;
      case 'a:orbital':
        circle(0, 10, 14); line(0, -30, 0, 10); line(-8, 10, 8, 10); circle(0, 10, 4, true); break;
      case 'dmg':
        P([[0, -28], [8, 6], [0, 2], [-8, 6]], true); line(-12, 12, 12, 12); line(0, 12, 0, 26); break;
      case 'atk':
        g.beginPath(); g.moveTo(-18, 4); g.lineTo(0, -12); g.lineTo(18, 4); g.stroke();
        g.beginPath(); g.moveTo(-18, 20); g.lineTo(0, 4); g.lineTo(18, 20); g.stroke();
        break;
      case 'speed':
        line(-26, 0, 20, 0); P([[28, 0], [14, -10], [14, 10]], true); line(-20, -12, 0, -12); line(-20, 12, 0, 12); break;
      case 'hp':
        g.fillRect(-6, -24, 12, 48); g.fillRect(-24, -6, 48, 12); break;
      case 'heal':
        circle(0, 0, 24); g.fillRect(-4, -14, 8, 28); g.fillRect(-14, -4, 28, 8); break;
      case 'magnet':
        g.lineWidth = 7; g.beginPath(); g.arc(0, 0, 16, Math.PI, 0, true); g.stroke();
        g.beginPath(); g.moveTo(-16, 0); g.lineTo(-16, -18); g.moveTo(16, 0); g.lineTo(16, -18); g.stroke();
        break;
      case 'crit':
        circle(0, 0, 18); circle(0, 0, 4, true); line(0, -28, 0, -12); line(0, 12, 0, 28); line(-28, 0, -12, 0); line(12, 0, 28, 0); break;
      case 'proj':
        for (const y of [-14, 0, 14]) { circle(14, y, 5, true); g.lineWidth = 2; line(-22, y, 6, y); g.lineWidth = 4; }
        break;
      case 'area':
        circle(0, 0, 6, true); g.lineWidth = 3; circle(0, 0, 16); g.globalAlpha = 0.6; circle(0, 0, 26); g.globalAlpha = 1; break;
      case 'dash':
        for (const x of [-18, -2, 14]) { g.beginPath(); g.moveTo(x, -14); g.lineTo(x + 12, 0); g.lineTo(x, 14); g.stroke(); }
        break;
      case 'energy': case 'shock':
        P([[6, -28], [-14, 4], [0, 4], [-6, 28], [14, -4], [0, -4]], true); break;
      case 'xp':
        P([[0, -26], [22, 0], [0, 26], [-22, 0]]); P([[0, -10], [10, 2], [-10, 2]], true); break;
      case 'pierce':
        line(-26, 0, 22, 0); P([[30, 0], [18, -9], [18, 9]], true); g.lineWidth = 3; line(0, -22, 0, 22); break;
      case 'multi':
        for (const a of [-0.5, 0, 0.5]) { line(-20, 0, -20 + Math.cos(a) * 40, Math.sin(a) * 40); }
        break;
      case 'shield':
        P([[0, -26], [22, -16], [18, 10], [0, 26], [-18, 10], [-22, -16]]); break;
      case 'cryo':
        for (let k = 0; k < 3; k++) { const a = (k / 3) * Math.PI; line(Math.cos(a) * -24, Math.sin(a) * -24, Math.cos(a) * 24, Math.sin(a) * 24); }
        circle(0, 0, 5, true);
        break;
      case 'fire':
        P([[0, -28], [14, -4], [12, 14], [0, 24], [-12, 14], [-14, -4], [-4, -12]], true); break;
      case 'blood':
        P([[0, -26], [16, 4], [10, 20], [0, 24], [-10, 20], [-16, 4]], true); break;
      case 'drone':
        P([[26, 0], [-16, 16], [-6, 0], [-16, -16]], true); break;
      case 'boom':
        for (let k = 0; k < 8; k++) { const a = (k / 8) * TAU; line(Math.cos(a) * 8, Math.sin(a) * 8, Math.cos(a) * 26, Math.sin(a) * 26); }
        circle(0, 0, 7, true);
        break;
      case 'split':
        line(-24, 0, 0, 0); line(0, 0, 22, -18); line(0, 0, 22, 18); circle(0, 0, 5, true); break;
      case 'skull':
        circle(0, -4, 20); line(-12, -10, -4, -2); line(-4, -10, -12, -2); line(4, -10, 12, -2); line(12, -10, 4, -2); line(-8, 22, 8, 22); break;
      case 'hole':
        g.lineWidth = 3;
        for (let k = 0; k < 3; k++) { g.beginPath(); g.arc(0, 0, 8 + k * 8, k * 2, k * 2 + 4); g.stroke(); }
        break;
      case 'bounce':
        g.beginPath(); g.moveTo(-26, -16); g.lineTo(-6, 16); g.lineTo(10, -8); g.lineTo(24, 10); g.stroke(); circle(24, 10, 4, true); break;
      case 'adrenal':
        g.beginPath(); g.moveTo(-28, 0); g.lineTo(-12, 0); g.lineTo(-6, -18); g.lineTo(2, 18); g.lineTo(8, 0); g.lineTo(28, 0); g.stroke(); break;
      case 'mirror':
        line(-24, 0, 24, 0); P([[30, 0], [18, -8], [18, 8]], true); P([[-30, 0], [-18, -8], [-18, 8]], true); break;
      case 'nova': case 'luck': {
        const pts = [];
        for (let k = 0; k < 8; k++) { const a = (k / 8) * TAU - Math.PI / 2, r = k % 2 ? 9 : 26; pts.push([Math.cos(a) * r, Math.sin(a) * r]); }
        P(pts, true);
        break;
      }
      case 'loop':
        g.beginPath(); g.ellipse(-11, 0, 12, 10, 0, 0, TAU); g.stroke(); g.beginPath(); g.ellipse(11, 0, 12, 10, 0, 0, TAU); g.stroke(); break;
      case 'shards':
        P([[0, -26], [18, -4], [0, 26], [-18, -4]]); line(-18, -4, 18, -4); line(0, -26, 0, 26); break;
      case 'reroll':
        g.beginPath(); g.arc(0, 0, 20, 0.4, 5.2); g.stroke(); P([[22, -14], [22, 2], [8, -6]], true); break;
      case 'choices':
        for (const x of [-18, 0, 18]) g.strokeRect(x - 7, -16, 14, 32); break;
      case 'revive':
        P([[0, 22], [-22, 0], [-14, -16], [0, -8], [14, -16], [22, 0]]); g.fillRect(-2, -6, 4, 16); g.fillRect(-8, 0, 16, 4); break;
      case 'quickstart':
        P([[0, -28], [12, -6], [12, 16], [-12, 16], [-12, -6]]); line(-12, 16, -20, 26); line(12, 16, 20, 26); break;
      case 'slots':
        for (const [x, y] of [[-14, -14], [14, -14], [-14, 14], [14, 14]]) g.strokeRect(x - 10, y - 10, 20, 20);
        break;
      case 'loadout':
        g.fillRect(-24, -8, 32, 12); g.fillRect(-20, 2, 8, 14); g.fillRect(14, -16, 4, 28); g.fillRect(2, -4, 28, 4); break;
      case 'dmgcore': case 'speedcore':
      default:
        P([[0, -24], [22, 0], [0, 24], [-22, 0]], true);
    }
  },
};

const UI = {
  root: null,
  screens: {},
  current: null,
  upgradeTab: 'systems',
  levelCards: null,
  levelOpenedAt: 0,
  // juice: last seen hud values and their effect timers, see drawHUD
  juice: { run: null, level: 0, xp: 0, hp: 0, xpGlow: 0, lvlT: 0, hitT: 0, healT: 0 },
  levelInfo: null,
  modalYes: null,
  transferMode: null,
  transitionCb: null,
  transitionT: 0,
  lastHover: null,

  init() {
    this.root = document.getElementById('ui');
    this.root.querySelectorAll('.screen').forEach(el => { this.screens[el.dataset.screen] = el; });
    this.modal = document.getElementById('modal');
    this.toasts = document.getElementById('toasts');

    this.root.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-action]');
      if (!btn || btn.disabled || btn.classList.contains('disabled')) return;
      AudioSys.unlock();
      this.action(btn.dataset.action, btn);
    });
    this.root.addEventListener('mouseover', (e) => {
      const btn = e.target.closest('button, .card, .option, .shop-item, .char-card:not(.locked)');
      if (btn && btn !== this.lastHover) {
        this.lastHover = btn;
        AudioSys.play('uiHover');
      }
    });
    this.root.addEventListener('input', (e) => {
      if (e.target.id === 'fpsSlider') { this.setFpsLimit(e.target); return; }
      if (e.target.id === 'qualitySlider') { this.setQualityTier(e.target); return; }
      const key = e.target.dataset.setting;
      if (key) this.setSetting(key, Number(e.target.value) / 100);
    });
  },

  setScale(s) {
    this.root.style.transform = 'scale(' + s + ')';
  },

  show(name) {
    for (const k in this.screens) this.screens[k].classList.toggle('active', k === name);
    this.current = name;
    const b = this['build_' + name];
    if (b) b.call(this);
    this.lastHover = null;
    this.enter(this.screens[name]);
  },

  // menu feel: lists stagger in only when a screen opens, not when a click rebuilds them (css .entering)
  enter(el) {
    if (!el) return;
    clearTimeout(this.enterTimer);
    for (const k in this.screens) this.screens[k].classList.remove('entering');
    el.classList.add('entering');
    this.enterTimer = setTimeout(() => el.classList.remove('entering'), 1300);
  },

  hideAll() {
    for (const k in this.screens) this.screens[k].classList.remove('active');
    this.current = null;
  },

  go(name) {
    AudioSys.play('uiClick');
    this.show(name);
  },

  back() {
    AudioSys.play('uiBack');
    if (Game.state === 'paused') this.show('pause');
    else if (this.current === 'characters' && this.cameFromPlay) { this.cameFromPlay = false; this.show('play'); }
    else this.show('title');
  },

  update(dt) {
    if (this.current === 'settings') this.refreshNote();
    if (this.current === 'levelup') this.levelupKeys();
    if (this.current === 'transition' && this.transitionCb) {
      this.transitionT += dt;
      const bar = this.screens.transition.querySelector('.transition-bar span');
      if (bar) bar.style.width = Math.min(100, (this.transitionT / 4) * 100) + '%';
      const skip = this.transitionT > 1 && (Input.wasPressed('Space') || Input.wasPressed('Enter'));
      if (this.transitionT >= 4 || skip) this.finishTransition();
    }
    const ae = document.activeElement;
    // a focused slider takes no text, so escape still steps back
    const typing = ae && (ae.tagName === 'TEXTAREA' || (ae.tagName === 'INPUT' && ae.type !== 'range'));
    if (!typing && Game.state === 'menu' && Input.wasPressed('Escape')) {
      if (this.modal.classList.contains('active')) this.closeModal();
      else if (this.current && this.current !== 'title') this.back();
    }
  },

  // ponytail: one switch for every data-action in index.html; a handler table once it passes ~60 cases
  action(a, el) {
    const s = SaveSystem.data;
    switch (a) {
      case 'play': case 'upgrades': case 'settings': case 'howto': case 'records':
        this.go(a);
        break;
      case 'characters':
        this.cameFromPlay = this.current === 'play';
        this.go('characters');
        break;
      case 'back': this.back(); break;
      case 'next-splash':
        AudioSys.play('uiClick');
        Splash.show(el, true);
        break;
      case 'deploy': {
        AudioSys.play('uiClick');
        const saved = SaveSystem.loadRun();
        if (!saved) { Game.startRun(); break; }
        this.confirm(Lang.t('dlg.endSavedTitle'), Lang.t('dlg.endSavedText', { label: this.runLabel(saved) }), Lang.t('dlg.endSavedYes'), () => {
          const r = Game.discardSavedRun();
          if (r) this.toast(Lang.t('toast.savedRunEnded', { n: r.total }), 'gold');
          Game.startRun();
        });
        break;
      }
      case 'continue-run': {
        const snap = SaveSystem.loadRun();
        if (!snap) {
          AudioSys.play('uiError');
          this.build_title();
          break;
        }
        AudioSys.play('uiClick');
        Game.resumeRun(snap);
        break;
      }
      case 'save-quit':
        if (Game.saveRunSnapshot()) {
          AudioSys.play('uiClick');
          Game.toMenu();
          this.toast(Lang.t('toast.runSaved'));
        } else {
          AudioSys.play('uiError');
          this.toast(Lang.t('toast.cannotSave'), 'warn');
        }
        break;
      case 'resume': Game.resume(); break;
      case 'pause-settings': this.go('settings'); break;
      case 'pause-howto': this.go('howto'); break;
      case 'abandon':
        this.confirm(Lang.t('dlg.abandonTitle'), Lang.t('dlg.abandonText'), Lang.t('dlg.abandonYes'), () => Game.abandonRun());
        break;
      case 'retry': Game.startRun(); break;
      case 'to-menu': Game.toMenu(); break;
      case 'results-upgrades': Game.toMenu(); this.show('upgrades'); break;
      case 'select-char': {
        const id = el.dataset.id;
        if (!Progression.isCharUnlocked(id)) { AudioSys.play('uiError'); break; }
        s.selected.character = id;
        SaveSystem.save();
        AudioSys.play('select', { rarity: 'rare' });
        this.build_characters();
        break;
      }
      case 'select-ability':
        s.selected.ability = el.dataset.id;
        SaveSystem.save();
        AudioSys.play('uiClick');
        this.build_play();
        break;
      case 'select-weapon':
        s.selected.weapon = el.dataset.id;
        SaveSystem.save();
        AudioSys.play('uiClick');
        this.build_play();
        break;
      case 'tab':
        this.upgradeTab = el.dataset.tab;
        AudioSys.play('uiClick');
        this.build_upgrades();
        break;
      case 'buy': {
        const kind = el.dataset.kind, id = el.dataset.id;
        const ok = kind === 'meta' ? Progression.buyMeta(id) : kind === 'weapon' ? Progression.buyWeapon(id) : Progression.buyAbility(id);
        if (ok) {
          AudioSys.play('purchase');
          this.build_upgrades();
          const item = this.screens.upgrades.querySelector('[data-item="' + kind + ':' + id + '"]');
          if (item) item.classList.add('bought');
        } else {
          AudioSys.play('uiError');
        }
        break;
      }
      case 'toggle-setting': {
        const key = el.dataset.setting;
        this.setSetting(key, !s.settings[key]);
        AudioSys.play('uiClick');
        this.build_settings();
        break;
      }
      case 'set-lang':
        this.setSetting('language', el.dataset.value);
        Lang.set(el.dataset.value);
        Lang.applyData();
        Lang.applyDom();
        AudioSys.play('uiClick');
        this.build_settings();
        break;
      case 'set-aspect':
        this.setSetting('aspect', el.dataset.value);
        Game.resize();
        AudioSys.play('uiClick');
        this.build_settings();
        break;
      case 'set-res': {
        const v = el.dataset.value;
        this.setSetting('resolution', v === 'auto' ? 'auto' : Number(v));
        AudioSys.play('uiClick');
        this.build_settings();
        break;
      }
      case 'set-quality-mode':
        this.setSetting('qualityMode', el.dataset.value);
        AudioSys.play('uiClick');
        this.build_settings();
        break;
      case 'rebind':
        Input.capture = el.dataset.bind;
        this.buildKeys();
        break;
      case 'keys-reset':
        SaveSystem.data.settings.keys = Object.assign({}, KEY_DEFAULTS);
        SaveSystem.save();
        this.buildKeys();
        break;
      case 'fullscreen':
        AudioSys.play('uiClick');
        Input.toggleFullscreen();
        break;
      case 'reset-save':
        this.confirm(Lang.t('dlg.resetTitle'), Lang.t('dlg.resetText'), Lang.t('dlg.resetYes'), () => {
          setTimeout(() => {
            this.confirm(Lang.t('dlg.reset2Title'), Lang.t('dlg.reset2Text'), Lang.t('dlg.reset2Yes'), () => {
              SaveSystem.reset();
              Splash.reset();
              Progression.sanitize();
              Game.applySettings();
              this.toast(Lang.t('toast.saveReset'), 'warn');
              this.build_settings();
            });
          }, 50);
        });
        break;
      case 'reset-graphics': {
        const d = SaveSystem.defaults().settings;
        for (const k of ['brightness', 'contrast', 'saturation', 'bloom', 'vignette', 'scanlines', 'flashes', 'resolution', 'shake', 'qualityMode', 'qualityTier', 'powerSaver']) s.settings[k] = d[k];
        SaveSystem.save();
        Game.applySettings();
        this.build_settings();
        AudioSys.play('uiClick');
        break;
      }
      case 'export-save':
        this.exportSave();
        break;
      case 'import-save':
        this.importSave();
        break;
      case 'modal-yes': {
        const cb = this.modalYes;
        this.closeModal();
        AudioSys.play('uiClick');
        if (cb) cb();
        break;
      }
      case 'modal-no':
        this.closeModal();
        AudioSys.play('uiBack');
        break;
      case 'pick-card':
        this.pickCard(Number(el.dataset.index));
        break;
      case 'reroll':
        Game.reroll();
        break;
      case 'continue':
        if (this.transitionT > 0.6) this.finishTransition();
        break;
    }
  },

  setSetting(key, value) {
    SaveSystem.data.settings[key] = value;
    SaveSystem.save();
    Game.applySettings();
    const label = this.root.querySelector('[data-value-for="' + key + '"]');
    if (label && typeof value === 'number') label.textContent = Math.round(value * 100) + '%';
  },

  // the far right end of the slider is unlimited, stored as 0
  setFpsLimit(input) {
    const v = Number(input.value);
    this.setSetting('fpsLimit', v >= Number(input.max) ? 0 : v);
    this.fpsLabel();
  },

  fpsLabel() {
    const val = document.getElementById('fpsVal');
    if (!val) return;
    const lim = SaveSystem.data.settings.fpsLimit;
    val.textContent = lim ? lim + ' FPS' : Lang.t('dom.fpsUnlimited');
  },

  // with AUTO the slider is the highest tier the governor may use, otherwise it is the tier itself
  setQualityTier(input) {
    this.setSetting('qualityTier', Math.round(Number(input.value)));
    this.qualityLabel();
  },

  qualityLabel() {
    const val = document.getElementById('qualityVal');
    if (!val) return;
    const st = SaveSystem.data.settings;
    const name = Lang.t('dom.qT' + st.qualityTier);
    val.textContent = st.qualityMode === 'auto' ? Lang.t('dom.qUpTo', { tier: name }) : name;
  },

  // ---------- progress transfer ----------

  transferEls() {
    return { box: document.getElementById('transferBox'), note: document.getElementById('transferNote') };
  },

  exportSave() {
    const { box, note } = this.transferEls();
    if (!box) return;
    const code = SaveSystem.exportCode();
    box.value = code;
    box.hidden = false;
    this.transferMode = 'export';
    box.focus();
    box.select();
    note.classList.remove('warn');
    AudioSys.play('uiClick');
    // the note says "copied" only once the clipboard said yes; a refusal falls back to execCommand, then to manual
    const done = (ok) => {
      note.textContent = Lang.t(ok ? 'dom.exportDone' : 'dom.exportManual');
      if (ok) this.toast(Lang.t('toast.exportCopied'), 'ok');
    };
    const legacy = () => { try { return document.execCommand('copy'); } catch (e) { return false; } };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      note.textContent = '';
      navigator.clipboard.writeText(code).then(() => done(true), () => { box.select(); done(legacy()); });
    } else {
      done(legacy());
    }
  },

  importSave() {
    const { box, note } = this.transferEls();
    if (!box) return;
    const code = box.value.trim();
    if (box.hidden || this.transferMode === 'export' || !code) {
      box.hidden = false;
      box.value = '';
      this.transferMode = 'import';
      box.focus();
      note.textContent = Lang.t('dom.importPrompt');
      note.classList.remove('warn');
      return;
    }
    this.confirm(Lang.t('dom.importTitle'), Lang.t('dom.importWarn'), Lang.t('dom.importBtn'), () => {
      const res = SaveSystem.importCode(code);
      if (!res.ok) {
        note.textContent = Lang.t('dom.importBad');
        note.classList.add('warn');
        AudioSys.play('uiError');
        return;
      }
      note.textContent = Lang.t('dom.importDone');
      note.classList.remove('warn');
      box.value = '';
      box.hidden = true;
      this.transferMode = null;
      this.toast(Lang.t('toast.importDone'), 'ok');
      setTimeout(() => location.reload(), 900);
    });
  },

  // ---------- modal and toasts ----------

  confirm(title, text, yesLabel, onYes) {
    this.modal.querySelector('.modal-title').textContent = title;
    this.modal.querySelector('.modal-text').textContent = text;
    this.modal.querySelector('[data-action="modal-yes"]').textContent = yesLabel;
    this.modalYes = onYes;
    this.modal.classList.add('active');
    AudioSys.play('uiError');
  },

  closeModal() {
    this.modal.classList.remove('active');
    this.modalYes = null;
  },

  toast(text, kind) {
    while (this.toasts.children.length >= 5) this.toasts.firstChild.remove();
    const el = document.createElement('div');
    el.className = 'toast ' + (kind || '');
    el.textContent = text;
    this.toasts.appendChild(el);
    setTimeout(() => el.classList.add('out'), 3600);
    setTimeout(() => el.remove(), 4200);
  },

  // ---------- menu builders ----------

  build_title() {
    Splash.show(this.screens.title.querySelector('#splash'));
    const el = this.screens.title.querySelector('#title-shards');
    if (el) el.textContent = '◆ ' + U.formatNum(SaveSystem.data.shards);
    const btn = this.screens.title.querySelector('[data-action="continue-run"]');
    const snap = SaveSystem.loadRun();
    btn.hidden = !snap;
    if (snap) btn.querySelector('em').textContent = this.runLabel(snap);
  },

  runLabel(snap) {
    const d = DISTRICTS[U.clamp(Math.floor(snap.run.district) || 0, 0, DISTRICTS.length - 1)];
    const c = Object.hasOwn(CHARACTERS, snap.player.char) ? CHARACTERS[snap.player.char] : CHARACTERS.unit07;
    return c.name + ' · ' + d.code + ' · ' + U.formatTime(Number(snap.run.time) || 0) + ' · ' + Lang.t('lv.short') + ' ' + (Math.floor(Number(snap.player.level)) || 1);
  },

  shardsHtml() {
    return '<div class="shards-display"><span class="diamond">◆</span>' + U.formatNum(SaveSystem.data.shards) + '<small>' + Lang.t('ui.dataShards') + '</small></div>';
  },

  build_play() {
    const s = SaveSystem.data;
    const el = this.screens.play;
    const c = CHARACTERS[s.selected.character] || CHARACTERS.unit07;
    el.querySelector('.head-right').innerHTML = this.shardsHtml();
    el.querySelector('#play-char').innerHTML =
      '<div class="portrait" style="--c:' + c.color + '"><img src="' + Icons.url('c:' + c.id, c.color, 160) + '" alt=""></div>' +
      '<div class="eyebrow">' + Lang.t('ui.operative') + '</div><h3 style="color:' + c.color + '">' + c.name + '</h3>' +
      '<div class="sub">' + c.title + '</div>' +
      '<ul class="traits">' + c.traits.map(t => '<li>' + t + '</li>').join('') + '</ul>' +
      '<button class="btn ghost small" data-action="characters">' + Lang.t('ui.changeOperative') + '</button>';

    const selAb = Progression.selectedAbility();
    const list = Progression.abilitiesFor(c.id);
    let ab = '';
    for (const id of Object.keys(ABILITIES)) {
      const a = ABILITIES[id];
      const available = list.includes(id);
      const isSignature = CHARACTERS[c.id].ability === id;
      if (!available && a.unlockCost === 0) continue;
      const lockText = available ? (isSignature ? Lang.t('ui.signature') : Lang.t('ui.unlocked')) : Lang.t('ui.unlockInUpgrades', { cost: a.unlockCost });
      ab += '<div class="option ' + (selAb === id ? 'selected ' : '') + (available ? '' : 'locked') + '" ' + (available ? 'data-action="select-ability" data-id="' + id + '"' : '') + '>' +
        '<img src="' + Icons.url('a:' + id, a.color, 64) + '" alt=""><div><b>' + a.name + '</b><span>' + a.desc + '</span><em>' + lockText + ' · ' + Lang.t('ui.cdEnergy', { cd: a.cd, cost: a.cost }) + '</em></div></div>';
    }
    el.querySelector('#play-abilities').innerHTML = ab;

    let wp = '';
    const canChoose = Progression.meta('loadout') > 0;
    const selW = Progression.selectedWeapon();
    for (const id of ['pistol', 'rifle', 'shotgun', 'railgun', 'arc', 'blackhole']) {
      const w = WEAPON_DEFS[id];
      const unlocked = s.unlockedWeapons.includes(id);
      const usable = unlocked && (canChoose || id === 'pistol');
      let note = w.desc;
      if (!unlocked) note = Lang.t('ui.weaponLocked');
      else if (!canChoose && id !== 'pistol') note = Lang.t('ui.needsLoadout');
      wp += '<div class="option ' + (selW === id ? 'selected ' : '') + (usable ? '' : 'locked') + '" ' + (usable ? 'data-action="select-weapon" data-id="' + id + '"' : '') + '>' +
        '<img src="' + Icons.url('w:' + id, w.color, 64) + '" alt=""><div><b>' + w.name + '</b><span>' + note + '</span></div></div>';
    }
    el.querySelector('#play-weapons').innerHTML = wp;
  },

  build_upgrades() {
    const s = SaveSystem.data;
    const el = this.screens.upgrades;
    el.querySelector('.head-right').innerHTML = this.shardsHtml();
    el.querySelectorAll('.tab').forEach(t => t.classList.toggle('active', t.dataset.tab === this.upgradeTab));
    let html = '';
    const costBtn = (kind, id, cost, maxed, extra) => {
      if (maxed) return '<button class="btn buy maxed" disabled>' + (extra || Lang.t('ui.maxed')) + '</button>';
      const afford = s.shards >= cost;
      return '<button class="btn buy ' + (afford ? '' : 'poor') + '" data-action="buy" data-kind="' + kind + '" data-id="' + id + '">◆ ' + cost + '</button>';
    };
    if (this.upgradeTab === 'systems') {
      for (const m of META_UPGRADES) {
        const lvl = Progression.meta(m.id);
        const cost = Progression.metaCost(m);
        let pips = '';
        for (let i = 0; i < m.max; i++) pips += '<i class="' + (i < lvl ? 'on' : '') + '"></i>';
        html += '<div class="shop-item" data-item="meta:' + m.id + '"><img src="' + Icons.url(m.icon, '#29e7ff', 64) + '" alt="">' +
          '<div class="shop-body"><b>' + m.name + '</b><span>' + m.per + (m.max > 1 ? Lang.t('ui.perRank') : '') + '</span><div class="pips">' + pips + '</div></div>' +
          costBtn('meta', m.id, cost, cost === null) + '</div>';
      }
    } else if (this.upgradeTab === 'arsenal') {
      for (const w of Object.values(WEAPON_DEFS)) {
        const unlocked = s.unlockedWeapons.includes(w.id);
        const cost = WEAPON_UNLOCK_COSTS[w.id];
        const r = RARITY[w.rarity];
        html += '<div class="shop-item" data-item="weapon:' + w.id + '"><img src="' + Icons.url('w:' + w.id, w.color, 64) + '" alt="">' +
          '<div class="shop-body"><b>' + w.name + ' <small style="color:' + r.color + '">' + r.name + '</small></b><span>' + w.desc + '</span>' +
          '<span class="evo">' + Lang.t('ui.evolvesInto', { evo: w.evo.name, req: UPGRADE_DEFS[w.evo.req].name }) + '</span></div>' +
          (cost === undefined ? '<button class="btn buy maxed" disabled>' + Lang.t('ui.standard') + '</button>' : costBtn('weapon', w.id, cost, unlocked, Lang.t('ui.unlockedBtn'))) + '</div>';
      }
    } else {
      for (const a of Object.values(ABILITIES)) {
        const unlocked = s.unlockedAbilities.includes(a.id);
        const sig = Object.values(CHARACTERS).find(c => c.ability === a.id);
        html += '<div class="shop-item" data-item="ability:' + a.id + '"><img src="' + Icons.url('a:' + a.id, a.color, 64) + '" alt="">' +
          '<div class="shop-body"><b>' + a.name + '</b><span>' + a.desc + '</span><span class="evo">' + Lang.t('ui.cdEnergy', { cd: a.cd, cost: a.cost }) + ' · ' + (sig ? Lang.t('ui.signatureOf', { name: sig.name }) : Lang.t('ui.everyOperative')) + '</span></div>' +
          (a.unlockCost ? costBtn('ability', a.id, a.unlockCost, unlocked, Lang.t('ui.unlockedBtn')) : '<button class="btn buy maxed" disabled>' + Lang.t('ui.signatureBtn') + '</button>') + '</div>';
      }
    }
    el.querySelector('#shop-list').innerHTML = html;
  },

  build_characters() {
    const s = SaveSystem.data;
    let html = '';
    for (const c of Object.values(CHARACTERS)) {
      const unlocked = Progression.isCharUnlocked(c.id);
      const selected = s.selected.character === c.id;
      const bar = (label, v) => '<div class="stat"><span>' + label + '</span><div class="statbar"><i style="width:' + Math.round(v * 100) + '%;background:' + c.color + '"></i></div></div>';
      html += '<div class="char-card ' + (selected ? 'selected ' : '') + (unlocked ? '' : 'locked') + '" style="--c:' + c.color + '">' +
        '<div class="portrait"><img src="' + Icons.url('c:' + c.id, c.color, 160) + '" alt=""></div>' +
        '<div class="evo-strip" title="' + Lang.t('ui.evoNote') + '">' + [0, 4, 7].map(k => '<figure><img src="' + Icons.url('c:' + c.id + ':' + k, c.color, 96) + '" alt=""><figcaption>' + CHASSIS_MK[k] + '</figcaption></figure>').join('<i>›</i>') + '</div>' +
        '<h3>' + c.name + '</h3><div class="sub">' + c.title + '</div><p>' + c.desc + '</p>' +
        bar(Lang.t('ui.barArmor'), c.bars.hp) + bar(Lang.t('ui.barSpeed'), c.bars.speed) + bar(Lang.t('ui.barCrit'), c.bars.crit) + bar(Lang.t('ui.barPower'), c.bars.power) +
        '<ul class="traits">' + c.traits.map(t => '<li>' + t + '</li>').join('') + '</ul>' +
        (unlocked
          ? '<button class="btn ' + (selected ? 'ghost' : '') + '" data-action="select-char" data-id="' + c.id + '">' + Lang.t(selected ? 'ui.selected' : 'ui.select') + '</button>'
          : '<div class="lock"><span>' + Lang.t('ui.locked') + '</span>' + c.unlock.text + '</div>') +
        '</div>';
    }
    this.screens.characters.querySelector('#char-list').innerHTML = html;
  },

  // tells the player what the browser really delivers, so a 60 hz cap is visible
  refreshNote() {
    const rh = document.getElementById('renderHint');
    if (rh && Game.canvas) {
      const cw = Math.round(Game.canvas.getBoundingClientRect().width * (window.devicePixelRatio || 1));
      let rt = Lang.t('dom.renderNote', { w: Game.canvas.width, h: Game.canvas.height, d: cw });
      let warn = false;
      if (Game.canvas.width > cw * 1.35) { rt += ' ' + Lang.t('dom.renderOver'); warn = true; }
      else if (Game.canvas.width < cw * 0.75) { rt += ' ' + Lang.t('dom.renderUnder'); warn = true; }
      if (rh.textContent !== rt) rh.textContent = rt;
      rh.hidden = false;
      rh.classList.toggle('warn', warn);
    }
    // the tier and backing resolution in use right now, which AUTO keeps adjusting
    const qn = document.getElementById('qualityNote');
    if (qn && Game.canvas) {
      let qt = Lang.t('dom.qualityNow', { tier: Lang.t('dom.qT' + Game.tier), w: Game.canvas.width, h: Game.canvas.height });
      if (Governor.pace > 1) qt += ' · ' + Lang.t('dom.qualityHalf');
      if (qn.textContent !== qt) qn.textContent = qt;
    }
    const el = document.getElementById('refreshNote');
    if (!el) return;
    const hz = Game.refreshHz | 0;
    // marks the display rate on the fps slider, a limit beyond it changes nothing
    const fs = document.getElementById('fpsSlider');
    if (fs && this.fpsTickHz !== hz) {
      this.fpsTickHz = hz;
      const p = (hz - Number(fs.min)) / (Number(fs.max) - Number(fs.min));
      if (p > 0 && p < 1) fs.style.setProperty('--tick', p.toFixed(4));
      else fs.style.removeProperty('--tick');
    }
    if (!hz) { el.textContent = ''; return; }
    const txt = Lang.t('dom.refreshNote', { hz: hz });
    if (el.textContent !== txt) el.textContent = txt;
    const slow = hz <= 65;
    el.classList.toggle('warn', slow);
    const hint = document.getElementById('fpsHint');
    if (!hint) return;
    hint.hidden = !slow;
    if (slow) {
      const key = U.isSafari() ? 'dom.fpsHintSafari' : 'dom.fpsHintGeneric';
      const h = Lang.t(key);
      if (hint.textContent !== h) hint.textContent = h;
    }
  },

  // short name of a key code for buttons and the hud, cached per language so the hud builds no strings per frame
  keyLabels: {},
  keyLabelLang: '',
  keyLabel(code) {
    if (this.keyLabelLang !== Lang.code) { this.keyLabels = {}; this.keyLabelLang = Lang.code; }
    let s = this.keyLabels[code];
    if (s !== undefined) return s;
    const arrows = { ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→' };
    if (code === 'Space') s = Lang.t('hud.keySpace');
    else if (Object.hasOwn(arrows, code)) s = arrows[code];
    else s = code.replace(/^(Key|Digit|Numpad)/, '').replace(/(Left|Right)$/, '').toUpperCase();
    this.keyLabels[code] = s;
    return s;
  },

  // rows for every rebindable action; a click waits for the next key, escape cancels
  buildKeys() {
    const box = document.getElementById('keyBinds');
    if (!box) return;
    let html = '';
    for (const a of Object.keys(KEY_DEFAULTS)) {
      const waiting = Input.capture === a;
      html += '<div class="set-row"><label>' + Lang.t('keys.' + a) + '</label><button class="btn small keybind' + (waiting ? ' on' : '') + '" data-action="rebind" data-bind="' + a + '">' +
        (waiting ? Lang.t('keys.press') : this.keyLabel(Input.key(a))) + '</button></div>';
    }
    box.innerHTML = html + '<div class="set-row"><label></label><button class="btn small" data-action="keys-reset">' + Lang.t('keys.reset') + '</button></div>';
  },

  finishRebind(code) {
    const a = Input.capture;
    Input.capture = null;
    if (a && code !== 'Escape' && /^[A-Za-z0-9]{1,24}$/.test(code)) {
      SaveSystem.data.settings.keys[a] = code;
      SaveSystem.save();
      AudioSys.play('uiClick');
    }
    this.buildKeys();
  },

  build_settings() {
    const st = SaveSystem.data.settings;
    const el = this.screens.settings;
    Input.capture = null;
    this.buildKeys();
    const box = document.getElementById('transferBox');
    if (box) { box.value = ''; box.hidden = true; }
    const tnote = document.getElementById('transferNote');
    if (tnote) { tnote.textContent = ''; tnote.classList.remove('warn'); }
    this.transferMode = null;
    for (const key of ['master', 'music', 'sfx', 'shake', 'brightness', 'contrast', 'saturation', 'bloom', 'vignette', 'scanlines', 'flashes']) {
      const input = el.querySelector('[data-setting="' + key + '"]');
      if (input) input.value = Math.round(st[key] * 100);
      const label = el.querySelector('[data-value-for="' + key + '"]');
      if (label) label.textContent = Math.round(st[key] * 100) + '%';
    }
    el.querySelectorAll('[data-action="toggle-setting"]').forEach(b => {
      const on = !!st[b.dataset.setting];
      b.classList.toggle('on', on);
      b.textContent = Lang.t(on ? 'ui.on' : 'ui.off');
    });
    el.querySelectorAll('[data-action="set-quality-mode"]').forEach(b => b.classList.toggle('on', b.dataset.value === st.qualityMode));
    const qs = document.getElementById('qualitySlider');
    if (qs) qs.value = st.qualityTier;
    this.qualityLabel();
    el.querySelectorAll('[data-action="set-lang"]').forEach(b => b.classList.toggle('on', b.dataset.value === Lang.code));
    el.querySelectorAll('[data-action="set-aspect"]').forEach(b => b.classList.toggle('on', b.dataset.value === st.aspect));
    const fps = document.getElementById('fpsSlider');
    if (fps) fps.value = st.fpsLimit || fps.max;
    this.fpsLabel();
    el.querySelectorAll('[data-action="set-res"]').forEach(b => {
      const v = b.dataset.value === 'auto' ? 'auto' : Number(b.dataset.value);
      b.classList.toggle('on', v === st.resolution);
    });
    // import reloads the page, and the pagehide autosave of the paused run would overwrite the imported one
    for (const row of el.querySelectorAll('.reset-row, .transfer-row')) row.style.display = Game.state === 'paused' ? 'none' : '';
  },

  build_howto() {
    SaveSystem.data.seenHowTo = true;
    SaveSystem.save();
  },

  build_records() {
    const s = SaveSystem.data, st = s.stats;
    const rows = [
      [Lang.t('rec.runs'), st.runs], [Lang.t('rec.victories'), st.victories], [Lang.t('rec.kills'), U.formatNum(st.kills)],
      [Lang.t('rec.bosses'), st.bossKills], [Lang.t('rec.damage'), U.formatNum(st.totalDamage)], [Lang.t('rec.highestHit'), U.formatNum(st.highestHit)],
      [Lang.t('rec.longest'), U.formatTime(st.bestTime)], [Lang.t('rec.fastest'), st.fastestVictory ? U.formatTime(st.fastestVictory) : '—'],
      [Lang.t('rec.maxLevel'), st.maxLevel], [Lang.t('rec.district'), st.bestDistrict ? Lang.t('rec.districtN', { n: st.bestDistrict }) : '—'],
      [Lang.t('rec.evolved'), st.evolutions], [Lang.t('rec.shards'), U.formatNum(st.shardsEarned)], [Lang.t('rec.playTime'), U.formatTime(st.playTime)],
    ];
    this.screens.records.querySelector('#records-stats').innerHTML = rows.map(r => '<div class="rec"><span>' + r[0] + '</span><b>' + r[1] + '</b></div>').join('');
    let ach = '';
    let done = 0;
    for (const a of ACHIEVEMENTS) {
      const got = !!s.achievements[a.id];
      if (got) done++;
      ach += '<div class="ach ' + (got ? 'got' : '') + '"><b>' + a.name + '</b><span>' + a.desc + '</span><em>' + (got ? Lang.t('ach.completed') : Lang.t('ach.reward', { n: a.reward })) + '</em></div>';
    }
    this.screens.records.querySelector('#records-ach').innerHTML = ach;
    this.screens.records.querySelector('#ach-count').textContent = done + ' / ' + ACHIEVEMENTS.length;
  },

  // ---------- in-run overlays ----------

  build_pause() {
    const g = Game, p = g.player, run = g.run;
    if (!p || !run) return;
    const el = this.screens.pause;
    const d = DISTRICTS[run.district];
    el.querySelector('#pause-run').innerHTML =
      '<div class="rec"><span>' + Lang.t('pause.district') + '</span><b>' + d.code + ' · ' + d.short + '</b></div>' +
      '<div class="rec"><span>' + Lang.t('pause.time') + '</span><b>' + U.formatTime(run.time) + '</b></div>' +
      '<div class="rec"><span>' + Lang.t('pause.level') + '</span><b>' + p.level + '</b></div>' +
      '<div class="rec"><span>' + Lang.t('pause.kills') + '</span><b>' + run.kills + '</b></div>' +
      '<div class="rec"><span>' + Lang.t('pause.damage') + '</span><b>' + U.formatNum(run.damage) + '</b></div>' +
      '<div class="rec"><span>' + Lang.t('pause.rerolls') + '</span><b>' + run.rerolls + '</b></div>' +
      '<div class="rec"><span>' + Lang.t('pause.autoFire') + '</span><b>' + Lang.t(g.autoFire ? 'ui.on' : 'ui.off') + '</b></div>';
    let w = '';
    for (const wp of p.weapons) {
      const evo = wp.evolved ? '<em class="gold">' + Lang.t('pause.evolved', { name: wp.def.evo.name }) + '</em>' :
        '<em>' + Lang.t('pause.evolvesAt', { lvl: wp.maxLevel, req: UPGRADE_DEFS[wp.def.evo.req].name }) + (p.has(wp.def.evo.req) ? ' ✓' : '') + '</em>';
      w += '<div class="build-weapon' + (wp.evolved ? ' evolved' : '') + '"><img src="' + Icons.url('w:' + wp.id, wp.def.color, 64) + '" alt=""><div><b>' + wp.def.name + ' <small>' + Lang.t('lv.short') + ' ' + wp.level + '</small></b>' + evo + '</div></div>';
    }
    el.querySelector('#pause-weapons').innerHTML = w || '<span class="muted">' + Lang.t('pause.noWeapons') + '</span>';
    let chips = '';
    for (const id in p.upgrades) {
      const def = UPGRADE_DEFS[id];
      if (!def || def.repeatable) continue;
      chips += '<span class="chip r-' + def.rarity + '">' + def.name + (def.max > 1 ? ' ×' + p.upgrades[id] : '') + '</span>';
    }
    el.querySelector('#pause-upgrades').innerHTML = chips || '<span class="muted">' + Lang.t('pause.noUpgrades') + '</span>';
    el.querySelector('[data-action="save-quit"]').disabled = !g.canSaveRun();
  },

  showLevelUp(cards, info) {
    this.levelCards = cards;
    this.levelInfo = info;
    this.levelOpenedAt = performance.now();
    this.picked = false;
    this.show('levelup');
    const el = this.screens.levelup;
    const titleKey = info.anomaly ? 'anom.title' : info.chest ? 'lvl.cacheTitle' : 'lvl.title';
    el.querySelector('.lvl-title').textContent = Lang.t(titleKey);
    el.querySelector('.lvl-sub').textContent = info.anomaly ? Lang.t('anom.sub')
      : info.chest ? Lang.t('lvl.cacheSub') : Lang.t('lvl.sub', { n: info.level });
    this.renderCards();
  },

  renderCards() {
    const el = this.screens.levelup;
    const p = Game.player;
    let html = '';
    this.levelCards.forEach((card, i) => {
      const info = Upgrades.info(card, p);
      const r = RARITY[card.rarity];
      let iconColor = r.color;
      if (card.type === 'weapon' || card.type === 'weaponLevel' || card.type === 'evolve') iconColor = WEAPON_DEFS[card.id].color;
      if (card.type === 'anomaly') iconColor = ANOMALY_DEFS[card.id].color;
      html += '<div class="card r-' + card.rarity + (card.type === 'evolve' ? ' evolve' : '') + '" data-action="pick-card" data-index="' + i + '" style="--i:' + i + ';--rc:' + (info.rarityColor || r.color) + '">' +
        '<div class="card-shine"></div>' +
        '<div class="card-top"><span class="rarity">' + (info.rarityName || r.name) + '</span>' + (info.badge ? '<span class="badge">' + info.badge + '</span>' : '') + '</div>' +
        '<div class="card-icon"><img src="' + Icons.url(info.icon, iconColor, 96) + '" alt=""></div>' +
        '<div class="card-cat">' + info.cat + '</div>' +
        '<div class="card-title">' + info.title + '</div>' +
        '<div class="card-desc">' + info.desc + '</div>' +
        '<div class="card-tag">' + info.tag + '</div>' +
        '<div class="card-key">' + (i + 1) + '</div>' +
        '</div>';
    });
    el.querySelector('#cards').innerHTML = html;
    const rr = el.querySelector('[data-action="reroll"]');
    const rerolls = Game.run.rerolls;
    rr.textContent = Lang.t('lvl.reroll', { n: rerolls });
    rr.disabled = rerolls <= 0;
    const isAnomaly = this.levelCards.length && this.levelCards[0].type === 'anomaly';
    rr.style.display = !isAnomaly && Progression.meta('reroll') > 0 ? '' : 'none';
    el.querySelector('.lvl-hint').textContent = Lang.t('lvl.hint', { n: this.levelCards.length }) + (!isAnomaly && Progression.meta('reroll') ? Lang.t('lvl.hintReroll') : '');
  },

  levelupKeys() {
    if (!this.levelCards || this.picked) return;
    for (let i = 0; i < this.levelCards.length; i++) {
      if (Input.wasPressed('Digit' + (i + 1)) || Input.wasPressed('Numpad' + (i + 1))) { this.pickCard(i); return; }
    }
    if (Input.wasPressed('KeyR')) Game.reroll();
  },

  pickCard(i) {
    if (this.picked || !this.levelCards || !this.levelCards[i]) return;
    if (performance.now() - this.levelOpenedAt < 380) return;
    this.picked = true;
    const cards = this.screens.levelup.querySelectorAll('.card');
    cards.forEach((c, k) => c.classList.add(k === i ? 'chosen' : 'faded'));
    const card = this.levelCards[i];
    setTimeout(() => Game.chooseCard(card), 260);
  },

  showTransition(from, to, run, cb) {
    this.transitionCb = cb;
    this.transitionT = 0;
    this.show('transition');
    const el = this.screens.transition;
    el.querySelector('.tr-cleared').textContent = Lang.t('tr.cleared', { code: from.code });
    el.querySelector('.tr-stats').textContent = Lang.t('tr.stats', { time: U.formatTime(run.time), kills: run.kills, lvl: Game.player.level });
    el.querySelector('.tr-code').textContent = Lang.t('tr.entering', { code: to.code });
    const name = el.querySelector('.tr-name');
    name.textContent = to.name;
    name.classList.toggle('long', to.name.length > 18);
    name.style.color = to.pal.edge;
    name.style.textShadow = '0 0 24px ' + to.pal.edge;
    el.querySelector('.tr-tag').textContent = to.tagline;
    // every later district heals on entry and opens with an anomaly pick, which the player should know beforehand
    let next = el.querySelector('.tr-next');
    if (!next) {
      next = document.createElement('div');
      next.className = 'tr-next';
      el.querySelector('.tr-tag').after(next);
    }
    next.textContent = Lang.t('tr.next');
  },

  finishTransition() {
    const cb = this.transitionCb;
    this.transitionCb = null;
    this.hideAll();
    if (cb) cb();
  },

  showResults(run, result, victory) {
    this.show('results');
    const el = this.screens.results;
    el.classList.toggle('victory', victory);
    const resTitle = el.querySelector('.res-title');
    resTitle.textContent = Lang.t(victory ? 'res.victory' : 'res.defeat');
    resTitle.classList.toggle('long', resTitle.textContent.length > 16);
    el.querySelector('.res-sub').textContent = victory
      ? Lang.t('res.victorySub')
      : Lang.t('res.defeatSub', { district: DISTRICTS[run.district].name });
    const stats = [
      [Lang.t('res.time'), U.formatTime(run.time), run.time, 'time'],
      [Lang.t('res.kills'), run.kills, run.kills, 'num'],
      [Lang.t('res.damage'), U.formatNum(run.damage), run.damage, 'big'],
      [Lang.t('res.bosses'), run.bossesKilled.length + ' / ' + Object.keys(BOSS_DEFS).length, null, ''],
      [Lang.t('res.highestHit'), U.formatNum(run.highestHit), run.highestHit, 'big'],
      [Lang.t('res.levels'), run.levelsGained, run.levelsGained, 'num'],
      [Lang.t('res.shards'), '◆ ' + result.total, result.total, 'shard'],
    ];
    el.querySelector('#res-stats').innerHTML = stats.map((s, i) =>
      '<div class="rec" style="--i:' + i + '"><span>' + s[0] + '</span><b data-count="' + (s[2] === null ? '' : s[2]) + '" data-fmt="' + s[3] + '">' + s[1] + '</b></div>').join('');
    let br = result.reward.parts.map(p => '<div class="rec small"><span>' + p.label + '</span><b>+' + p.value + '</b></div>').join('');
    if (result.reward.mult > 1) br += '<div class="rec small"><span>' + Lang.t('res.siphon') + '</span><b>×' + result.reward.mult.toFixed(2) + '</b></div>';
    if (result.bonus) br += '<div class="rec small"><span>' + Lang.t('res.achRewards') + '</span><b>+' + result.bonus + '</b></div>';
    el.querySelector('#res-breakdown').innerHTML = br || '<span class="muted">' + Lang.t('res.noShards') + '</span>';
    let un = '';
    for (const u of result.unlocks) un += '<div class="unlock">' + u + '</div>';
    for (const a of result.achieved) un += '<div class="unlock achv"><span>' + Lang.t('res.achievement', { name: a.name }) + '</span><em>◆ ' + a.reward + '</em></div>';
    el.querySelector('#res-unlocks').innerHTML = un;
    el.querySelectorAll('[data-count]').forEach(b => {
      const target = Number(b.dataset.count);
      if (!b.dataset.count || !isFinite(target)) return;
      const fmt = b.dataset.fmt;
      const start = performance.now();
      const step = () => {
        const k = Math.min(1, (performance.now() - start) / 1100);
        const v = target * U.easeOutCubic(k);
        b.textContent = fmt === 'time' ? U.formatTime(v) : fmt === 'big' ? U.formatNum(v) : fmt === 'shard' ? '◆ ' + Math.round(v) : Math.round(v);
        if (k < 1 && this.current === 'results') requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
    for (const a of result.achieved.slice(0, 3)) this.toast(Lang.t('toast.achievement', { name: a.name }), 'gold');
    if (result.achieved.length > 3) this.toast(Lang.t('toast.moreAchievements', { n: result.achieved.length - 3 }), 'gold');
  },

  // ---------- canvas hud ----------

  panel(ctx, x, y, w, h, color, alpha) {
    ctx.fillStyle = 'rgba(4,6,18,' + (alpha === undefined ? 0.72 : alpha) + ')';
    ctx.beginPath();
    ctx.moveTo(x + 12, y);
    ctx.lineTo(x + w, y);
    ctx.lineTo(x + w, y + h - 12);
    ctx.lineTo(x + w - 12, y + h);
    ctx.lineTo(x, y + h);
    ctx.lineTo(x, y + 12);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = color;
    ctx.globalAlpha = 0.45;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.globalAlpha = 1;
  },

  // HUD text is rendered once per distinct string and style and then drawn as an image, snapped to whole
  // device pixels. text with a size that animates every frame keeps drawing directly.
  textCache: new Map(),
  hudScale: 0,
  hudText: false,
  indicatorPts: [],

  text(ctx, str, x, y, size, color, align, weight, font) {
    if (this.hudText && Number.isInteger(size)) {
      const e = this.textSprite(ctx, str, size, color, weight, font);
      const S = this.hudScale;
      const left = align === 'center' ? x - e.w / 2 : align === 'right' ? x - e.w : x;
      ctx.drawImage(e.cv, 0, 0, e.cw, e.ch, Math.round(left * S - e.pad) / S, Math.round(y * S - e.ch / 2) / S, e.cw / S, e.ch / S);
      return;
    }
    ctx.font = (weight || 700) + ' ' + size + 'px ' + (font || FONT_UI);
    ctx.textAlign = align || 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = color;
    ctx.fillText(str, x, y);
  },

  textSprite(ctx, str, size, color, weight, font) {
    const S = Game.scale || 1;
    const cache = this.textCache;
    if (S !== this.hudScale) {
      cache.clear();
      this.hudScale = S;
    }
    const spacing = 'letterSpacing' in ctx ? ctx.letterSpacing : '0px';
    const key = (weight || 700) + '|' + size + '|' + (font || FONT_UI) + '|' + color + '|' + spacing + '|' + str;
    let e = cache.get(key);
    if (e) {
      // recently used entries move to the back, so eviction takes the oldest
      cache.delete(key);
      cache.set(key, e);
      return e;
    }
    let cv = null;
    if (cache.size >= 300) {
      const oldest = cache.keys().next().value;
      cv = cache.get(oldest).cv;
      cache.delete(oldest);
    }
    if (!cv) cv = document.createElement('canvas');
    const px = size * S, fontStr = (weight || 700) + ' ' + px + 'px ' + (font || FONT_UI);
    const sp = (parseFloat(spacing) || 0) * S + 'px';
    let g = cv.getContext('2d');
    g.font = fontStr;
    if ('letterSpacing' in g) g.letterSpacing = sp;
    const tw = g.measureText(str).width;
    const pad = 2 + Math.ceil(px * 0.1);
    const cw = Math.ceil(tw) + pad * 2, ch = Math.ceil(px * 1.6) + 2;
    if (cv.width < cw || cv.height < ch) {
      cv.width = Math.max(cv.width, cw);
      cv.height = Math.max(cv.height, ch);
      g = cv.getContext('2d');
      g.font = fontStr;
      if ('letterSpacing' in g) g.letterSpacing = sp;
    }
    g.clearRect(0, 0, cv.width, cv.height);
    g.textAlign = 'left';
    g.textBaseline = 'middle';
    g.fillStyle = color;
    g.fillText(str, pad, ch / 2);
    e = { cv, cw, ch, pad, w: tw / S };
    cache.set(key, e);
    return e;
  },

  buffTag(ctx, x, label, col) {
    const w = this.textSprite(ctx, label, 10, col, 700, FONT_MONO).w + 10;
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillRect(x, 96, w, 15);
    this.text(ctx, label, x + 5, 104, 10, col, 'left', 700, FONT_MONO);
    return x + w + 4;
  },

  drawHUD(ctx, g) {
    const p = g.player, run = g.run;
    if (!p || !run) return;
    const t = g.time, st = p.stats;
    const cc = p.char.color;
    this.hudText = true;

    // ---- juice: hud reactions (xp gain glow, level-up sweep, hp hit shake and flash, heal flash) ----
    const jz = this.juice, jdt = g.dt, jst = SaveSystem.data.settings;
    if (jz.run !== run) { jz.run = run; jz.level = p.level; jz.xp = p.xp; jz.hp = p.hp; jz.xpGlow = 0; jz.lvlT = 0; jz.hitT = 0; jz.healT = 0; }
    if (p.level > jz.level) jz.lvlT = 0.7;
    else if (p.xp > jz.xp) jz.xpGlow = Math.min(1, jz.xpGlow + 0.3);
    if (p.hp < jz.hp - 0.5) jz.hitT = 0.4;
    else if (p.hp > jz.hp + 0.5) jz.healT = 0.5;
    jz.level = p.level; jz.xp = p.xp; jz.hp = p.hp;
    jz.xpGlow = Math.max(0, jz.xpGlow - jdt * 2.5);
    jz.lvlT = Math.max(0, jz.lvlT - jdt);
    jz.hitT = Math.max(0, jz.hitT - jdt);
    jz.healT = Math.max(0, jz.healT - jdt);

    // xp bar
    ctx.fillStyle = 'rgba(3,5,14,0.85)';
    ctx.fillRect(0, 0, VIEW_W, 9);
    const xpF = U.clamp(p.xp / p.xpNext, 0, 1);
    ctx.fillStyle = '#29e7ff';
    ctx.fillRect(0, 0, VIEW_W * xpF, 9);
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.5;
    ctx.fillStyle = '#bff9ff';
    ctx.fillRect(0, 7, VIEW_W * xpF, 2);
    // bright head at the fill edge, flaring with every gem
    if (xpF > 0) {
      ctx.globalAlpha = 0.3 + 0.7 * jz.xpGlow;
      ctx.fillRect(VIEW_W * xpF - 22, 0, 22, 9);
      if (jz.xpGlow > 0.05) {
        ctx.globalAlpha = jz.xpGlow * 0.8;
        ctx.drawImage(Glow.get('#29e7ff'), VIEW_W * xpF - 34, -30, 68, 68);
      }
    }
    // level-up: the bar flashes white and a light sweep runs across it
    if (jz.lvlT > 0) {
      const k = jz.lvlT / 0.7;
      ctx.fillStyle = '#ffffff';
      ctx.globalAlpha = k * k * Math.max(0.3, jst.flashes);
      ctx.fillRect(0, 0, VIEW_W, 9);
      ctx.globalAlpha = k;
      ctx.drawImage(Glow.get('#bff9ff'), (1 - k) * (VIEW_W + 200) - 200, -60, 200, 130);
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';

    // player panel
    this.panel(ctx, 18, 22, 350, 96, cc);
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.beginPath();
    ctx.arc(62, 70, 30, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = cc;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(62, 70, 30, -Math.PI / 2, -Math.PI / 2 + TAU * xpF);
    ctx.stroke();
    this.text(ctx, Lang.t('lv.short'), 62, 56, 11, '#8fa6c8', 'center', 700, FONT_MONO);
    this.text(ctx, String(p.level), 62, 76, 24, '#ffffff', 'center', 800, FONT_MONO);
    this.text(ctx, p.char.name, 108, 40, 14, cc, 'left', 800, FONT_MONO);
    // the chassis model, it changes every five levels
    // a fresh model flashes in the operative's colour for a few seconds
    const mkHot = p.mkFlashT > 0 && Math.sin(t * 12) > -0.3;
    this.text(ctx, CHASSIS_MK[Chassis.tier(Chassis.lookOf(p))], 352, 40, mkHot ? 14 : 12, mkHot ? cc : '#8fa6c8', 'right', 800, FONT_MONO);

    const lowHp = p.hp / st.maxHp < 0.3;
    // juice: a hit knocks the bar sideways (screen shake setting) and flashes it (flashes setting)
    const hitK = jz.hitT / 0.4;
    const hx = 108 + (hitK > 0 ? Math.sin(jz.hitT * 80) * 5 * hitK * jst.shake : 0), hy = 54, hw = 244, hh = 18;
    ctx.fillStyle = 'rgba(0,0,0,0.65)';
    ctx.fillRect(hx, hy, hw, hh);
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.fillRect(hx, hy, hw * U.clamp(p.hpTrail / st.maxHp, 0, 1), hh);
    ctx.fillStyle = lowHp && Math.sin(t * 10) > 0 ? '#ff6b81' : '#ff2e63';
    ctx.fillRect(hx, hy, hw * U.clamp(p.hp / st.maxHp, 0, 1), hh);
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.fillRect(hx, hy, hw * U.clamp(p.hp / st.maxHp, 0, 1), 4);
    if (hitK > 0 || jz.healT > 0) {
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = hitK > 0 ? '#ffffff' : '#5dff9a';
      ctx.globalAlpha = (hitK > 0 ? hitK * hitK * 0.8 : (jz.healT / 0.5) * 0.6) * Math.max(0.3, jst.flashes);
      ctx.fillRect(hx - 2, hy - 2, hw + 4, hh + 4);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
    }
    this.text(ctx, Math.ceil(p.hp) + ' / ' + st.maxHp, hx + hw - 6, hy + hh / 2 + 1, 12, '#ffffff', 'right', 700, FONT_MONO);
    if (p.shield > 0) this.text(ctx, '◈', hx + 10, hy + hh / 2, 13, '#7ad7ff', 'left', 700);

    const ey = 80;
    ctx.fillStyle = 'rgba(0,0,0,0.65)';
    ctx.fillRect(hx, ey, hw, 8);
    ctx.fillStyle = '#29e7ff';
    ctx.fillRect(hx, ey, hw * (p.energy / 100), 8);
    const cost = ABILITIES[p.abilityId].cost * st.abilityCost;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(hx + hw * (cost / 100) - 1, ey - 2, 2, 12);

    let bx = hx;
    if (p.frenzy > 0) bx = this.buffTag(ctx, bx, Lang.t('hud.frenzy', { n: p.frenzy * 2 }), '#ff3b6b');
    if (p.adrenalT > 0) bx = this.buffTag(ctx, bx, Lang.t('hud.adrenal'), '#ff8a3d');
    if (p.critT > 0) bx = this.buffTag(ctx, bx, Lang.t('hud.crit'), '#ff3df2');
    if (p.naniteBuffT > 0) bx = this.buffTag(ctx, bx, Lang.t('hud.nanites'), '#5dff9a');
    if (g.chronoT > 0) bx = this.buffTag(ctx, bx, Lang.t('hud.timeSlow'), '#7aa8ff');
    if (p.revives > 0) this.buffTag(ctx, bx, Lang.t('hud.reboot'), '#5dff9a');

    // timer and objective
    const d = DISTRICTS[run.district];
    this.text(ctx, U.formatTime(run.time), VIEW_W / 2, 42, 32, '#ffffff', 'center', 800, FONT_MONO);
    this.text(ctx, d.code + ' · ' + d.short, VIEW_W / 2, 70, 12, d.pal.edge, 'center', 700, FONT_MONO);
    const stage = g.director ? g.director.stage : '';
    let obj = '';
    if (stage === 'waves') {
      const left = d.duration - run.districtTime;
      obj = Lang.t(d.boss ? 'hud.bossIn' : 'hud.breachIn', { t: U.formatTime(left) });
    } else if (stage === 'surge') obj = Lang.t('hud.guardians');
    else if (stage === 'portal') obj = Lang.t('hud.enterGate');
    if (obj && !(g.boss && !g.boss.dead)) this.text(ctx, obj, VIEW_W / 2, 88, 12, '#9fb6cc', 'center', 600, FONT_MONO);

    // right panel
    this.panel(ctx, VIEW_W - 238, 22, 220, 72, '#29e7ff');
    this.text(ctx, Lang.t('hud.kills'), VIEW_W - 222, 44, 11, '#8fa6c8', 'left', 700, FONT_MONO);
    this.text(ctx, U.formatNum(run.kills), VIEW_W - 32, 44, 18, '#ffffff', 'right', 800, FONT_MONO);
    this.text(ctx, Lang.t('hud.shards'), VIEW_W - 222, 72, 11, '#8fa6c8', 'left', 700, FONT_MONO);
    this.text(ctx, '◆ ' + run.shardsCollected, VIEW_W - 32, 72, 18, '#ffc83d', 'right', 800, FONT_MONO);
    let ry = 108;
    if (SaveSystem.data.settings.showFps) {
      const hz = g.refreshHz | 0;
      const label = Lang.t('hud.fps', { n: g.fps }) + (hz ? '  ·  ' + hz + ' Hz' : '');
      this.text(ctx, label, VIEW_W - 24, ry, 12, '#5dff9a', 'right', 700, FONT_MONO);
      ry += 18;
    }
    if (g.autoFire) { this.text(ctx, Lang.t('hud.autoFire'), VIEW_W - 24, ry, 12, '#29e7ff', 'right', 700, FONT_MONO); ry += 18; }
    if (Game.benchText) this.text(ctx, Game.benchText, VIEW_W / 2, 140, 13, '#5dff9a', 'center', 700, FONT_MONO);
    if (g.debug) this.text(ctx, 'DEBUG · E' + Enemies.list.length + ' P' + Projectiles.enemy.length + '/' + Projectiles.player.length + ' FX' + Particles.count, VIEW_W - 24, ry, 11, '#ff3df2', 'right', 700, FONT_MONO);

    // weapons
    const slots = st.slots, sz = 62, gap = 10, wy = VIEW_H - sz - 22;
    for (let i = 0; i < slots; i++) {
      const x = 22 + i * (sz + gap);
      const w = p.weapons[i];
      ctx.fillStyle = 'rgba(4,6,18,0.75)';
      ctx.fillRect(x, wy, sz, sz);
      if (!w) {
        ctx.strokeStyle = 'rgba(140,160,200,0.25)';
        ctx.setLineDash([5, 5]);
        ctx.lineWidth = 1.5;
        ctx.strokeRect(x + 1, wy + 1, sz - 2, sz - 2);
        ctx.setLineDash([]);
        continue;
      }
      ctx.drawImage(Icons.canvas('w:' + w.id, w.def.color, 64), x + 7, wy + 4, sz - 14, sz - 14);
      const ready = w.readiness();
      if (ready < 1) {
        ctx.fillStyle = 'rgba(0,0,0,0.55)';
        ctx.fillRect(x, wy, sz, sz * (1 - ready));
      }
      ctx.strokeStyle = w.evolved ? '#ffb627' : w.def.color;
      ctx.globalAlpha = w.evolved ? 1 : 0.6;
      ctx.lineWidth = w.evolved ? 2.5 : 1.5;
      ctx.strokeRect(x + 1, wy + 1, sz - 2, sz - 2);
      ctx.globalAlpha = 1;
      for (let k = 0; k < w.maxLevel; k++) {
        ctx.fillStyle = k < w.level ? (w.evolved ? '#ffb627' : w.def.color) : 'rgba(255,255,255,0.15)';
        ctx.fillRect(x + 6 + k * 11, wy + sz - 9, 8, 4);
      }
    }

    // ability and dash
    const ab = ABILITIES[p.abilityId];
    const ax = VIEW_W / 2 - 86, ay = VIEW_H - 96;
    this.cooldownBox(ctx, ax, ay, 74, Icons.canvas('a:' + p.abilityId, ab.color, 64), p.abilityCd / (ab.cd * st.abilityCd), p.energy >= cost, this.keyLabel(Input.key('ability')), ab.color);
    const dashF = p.dashCd / st.dashCd;
    this.cooldownBox(ctx, VIEW_W / 2 + 12, ay, 74, Icons.canvas('dash', cc, 64), dashF, true, this.keyLabel(Input.key('dash')), cc);

    // boss bar
    const b = g.boss;
    if (b && !b.dead && b.boss.intro < 0.3) {
      if (b.hpTrail === undefined) b.hpTrail = b.hp;
      b.hpTrail = b.hpTrail > b.hp ? U.approach(b.hpTrail, b.hp, b.maxHp * 0.3 * g.dt) : b.hp;
      const bw = 820, bxx = (VIEW_W - bw) / 2, byy = 118;
      this.text(ctx, BOSS_DEFS[b.bossId].name, bxx, byy - 12, 16, b.def.color, 'left', 800, FONT_MONO);
      const phaseTxt = b.boss.phase > 1 ? Lang.t('hud.phase', { n: ['I', 'II', 'III'][b.boss.phase - 1] }) : '';
      this.text(ctx, phaseTxt, bxx + bw, byy - 12, 12, '#ffffff', 'right', 700, FONT_MONO);
      ctx.fillStyle = 'rgba(0,0,0,0.75)';
      ctx.fillRect(bxx - 3, byy - 3, bw + 6, 22);
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.fillRect(bxx, byy, bw * U.clamp(b.hpTrail / b.maxHp, 0, 1), 16);
      ctx.fillStyle = b.invuln > 0 ? '#9fb6cc' : b.def.color;
      ctx.fillRect(bxx, byy, bw * U.clamp(b.hp / b.maxHp, 0, 1), 16);
      ctx.fillStyle = 'rgba(255,255,255,0.2)';
      ctx.fillRect(bxx, byy, bw * U.clamp(b.hp / b.maxHp, 0, 1), 4);
      const ticks = b.bossId === 'null' ? [0.66, 0.33] : [0.5];
      ctx.fillStyle = '#ffffff';
      for (const tk of ticks) ctx.fillRect(bxx + bw * tk - 1, byy - 3, 2, 22);
      if (b.invuln > 0 && b.invuln < 90) this.text(ctx, Lang.t('hud.invulnerable'), VIEW_W / 2, byy + 8, 11, '#000000', 'center', 800, FONT_MONO);
      if (b.boss.shielded) this.text(ctx, Lang.t('hud.shielded'), VIEW_W / 2, byy + 8, 11, '#031000', 'center', 800, FONT_MONO);
    }

    // kill streak
    if (run.streak >= 10) {
      const pulse = 1 + 0.08 * Math.sin(t * 12);
      const size = Math.min(40, 20 + run.streak / 10) * pulse;
      const col = run.streak >= 100 ? '#ff3df2' : run.streak >= 50 ? '#ffb627' : '#29e7ff';
      ctx.globalAlpha = U.clamp(run.streakT / 0.6, 0, 1);
      this.text(ctx, '×' + run.streak, VIEW_W - 40, 230, size, col, 'right', 900, FONT_MONO);
      this.text(ctx, Lang.t('hud.killStreak'), VIEW_W - 40, 230 + size * 0.75, 11, '#9fb6cc', 'right', 700, FONT_MONO);
      ctx.globalAlpha = 1;
    }

    this.drawIndicators(ctx, g);
    this.drawBanners(ctx, g);
    this.drawHints(ctx, g);
    this.drawBossIntro(ctx, g);
    this.hudText = false;
  },

  cooldownBox(ctx, x, y, s, icon, frac, usable, key, color) {
    ctx.fillStyle = 'rgba(4,6,18,0.78)';
    ctx.fillRect(x, y, s, s);
    ctx.globalAlpha = usable ? 1 : 0.35;
    ctx.drawImage(icon, x + 10, y + 8, s - 20, s - 20);
    ctx.globalAlpha = 1;
    if (frac > 0) {
      ctx.fillStyle = 'rgba(0,0,0,0.6)';
      ctx.save();
      ctx.beginPath();
      ctx.rect(x, y, s, s);
      ctx.clip();
      ctx.beginPath();
      ctx.moveTo(x + s / 2, y + s / 2);
      ctx.arc(x + s / 2, y + s / 2, s * 0.72, -Math.PI / 2, -Math.PI / 2 + TAU * U.clamp(frac, 0, 1));
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.strokeStyle = frac <= 0 && usable ? color : 'rgba(140,160,200,0.35)';
    ctx.lineWidth = frac <= 0 && usable ? 2.5 : 1.5;
    ctx.strokeRect(x + 1, y + 1, s - 2, s - 2);
    const kw = this.textSprite(ctx, key, 10, '#ffffff', 800, FONT_MONO).w + 8;
    ctx.fillStyle = 'rgba(0,0,0,0.85)';
    ctx.fillRect(x + s / 2 - kw / 2, y + s - 8, kw, 15);
    this.text(ctx, key, x + s / 2, y + s, 10, '#ffffff', 'center', 800, FONT_MONO);
  },

  drawIndicators(ctx, g) {
    const cam = g.cam;
    // flat x, y, colour triples in an array reused every frame
    const tg = this.indicatorPts;
    tg.length = 0;
    for (const e of Enemies.list) {
      if (e.dead) continue;
      if (e.elite) tg.push(e.x, e.y, '#ffc83d');
      else if (e.isBoss) tg.push(e.x, e.y, e.def.color);
    }
    if (g.portal) tg.push(g.portal.x, g.portal.y, '#29e7ff');
    for (const k of g.pickups) if (k.type === 'chest') tg.push(k.x, k.y, '#ffb627');
    for (let i = 0; i < tg.length; i += 3) {
      const tx = tg[i], ty = tg[i + 1], col = tg[i + 2];
      const sx = tx - cam.x + VIEW_W / 2, sy = ty - cam.y + VIEW_H / 2;
      if (sx > 30 && sx < VIEW_W - 30 && sy > 30 && sy < VIEW_H - 30) continue;
      const a = Math.atan2(sy - VIEW_H / 2, sx - VIEW_W / 2);
      const ex = U.clamp(VIEW_W / 2 + Math.cos(a) * 1000, 36, VIEW_W - 36);
      const ey = U.clamp(VIEW_H / 2 + Math.sin(a) * 1000, 150, VIEW_H - 130);
      ctx.save();
      ctx.translate(ex, ey);
      ctx.rotate(a);
      ctx.fillStyle = col;
      ctx.globalAlpha = 0.75 + 0.25 * Math.sin(g.time * 8);
      ctx.beginPath();
      ctx.moveTo(16, 0);
      ctx.lineTo(-8, 11);
      ctx.lineTo(-3, 0);
      ctx.lineTo(-8, -11);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      ctx.globalAlpha = 1;
    }
  },

  drawBanners(ctx, g) {
    const bn = g.banners[0];
    if (bn) {
      const k = bn.t / bn.dur;
      const alpha = k < 0.12 ? k / 0.12 : k > 0.8 ? (1 - k) / 0.2 : 1;
      const slide = k < 0.12 ? (1 - k / 0.12) * 40 : 0;
      ctx.globalAlpha = alpha;
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      ctx.fillRect(0, 178, VIEW_W, 92);
      ctx.fillStyle = bn.color;
      ctx.fillRect(0, 178, VIEW_W, 2);
      ctx.fillRect(0, 268, VIEW_W, 2);
      if ('letterSpacing' in ctx) ctx.letterSpacing = '8px';
      this.text(ctx, bn.title, VIEW_W / 2 + slide, 214, 40, bn.color, 'center', 900, FONT_UI);
      if ('letterSpacing' in ctx) ctx.letterSpacing = '2px';
      if (bn.sub) this.text(ctx, bn.sub, VIEW_W / 2 - slide, 250, 16, '#e6f0ff', 'center', 600, FONT_MONO);
      if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
      ctx.globalAlpha = 1;
    }
    let y = bn ? 300 : 200;
    for (const c of g.callouts) {
      const k = c.t / c.dur;
      ctx.globalAlpha = k > 0.75 ? (1 - k) / 0.25 : Math.min(1, k * 8);
      this.text(ctx, c.text, VIEW_W / 2, y - k * 12, 20, c.color, 'center', 800, FONT_MONO);
      ctx.globalAlpha = 1;
      y += 30;
    }
  },

  drawHints(ctx, g) {
    const run = g.run;
    const dur = SaveSystem.data.stats.runs === 0 ? 22 : 9;
    if (run.time > dur) return;
    const alpha = Math.min(1, (dur - run.time) / 1.5, run.time / 0.6);
    ctx.globalAlpha = alpha * 0.92;
    const K = (a) => this.keyLabel(Input.key(a));
    const items = [[K('up') + K('left') + K('down') + K('right'), Lang.t('hint.move')], [Lang.t('hint.keyMouse'), Lang.t('hint.aim')], [Lang.t('hint.keyLmb'), Lang.t('hint.fire')],
      [K('dash'), Lang.t('hint.dash')], [K('ability'), Lang.t('hint.ability')], [K('autofire'), Lang.t('hint.autoFire')], ['ESC', Lang.t('hint.pause')]];
    ctx.font = '700 12px ' + FONT_MONO;
    let total = 0;
    const widths = items.map(([k, v]) => { const w = ctx.measureText(k).width + ctx.measureText(v).width + 34; total += w; return w; });
    let x = VIEW_W / 2 - total / 2;
    const y = VIEW_H - 150;
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillRect(x - 12, y - 16, total + 24, 32);
    items.forEach(([k, v], i) => {
      ctx.font = '800 12px ' + FONT_MONO;
      const kw = ctx.measureText(k).width + 10;
      ctx.fillStyle = '#29e7ff';
      ctx.fillRect(x, y - 10, kw, 20);
      this.text(ctx, k, x + 5, y + 1, 12, '#02040c', 'left', 800, FONT_MONO);
      this.text(ctx, v, x + kw + 6, y + 1, 12, '#dfe8ff', 'left', 700, FONT_MONO);
      x += widths[i];
    });
    ctx.globalAlpha = 1;
  },

  drawBossIntro(ctx, g) {
    const bi = g.bossIntro;
    if (!bi) return;
    const k = bi.t / bi.dur;
    const inK = U.clamp(bi.t / 0.4, 0, 1);
    const outK = U.clamp((bi.dur - bi.t) / 0.5, 0, 1);
    const bars = 90 * U.easeOutCubic(Math.min(inK, outK));
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, VIEW_W, bars);
    ctx.fillRect(0, VIEW_H - bars, VIEW_W, bars);
    const a = Math.min(inK, outK);
    ctx.globalAlpha = a;
    const d = bi.def;
    const slide = (1 - U.easeOutCubic(inK)) * 200;
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(0, VIEW_H / 2 - 110, VIEW_W, 200);
    const warn = Math.sin(g.time * 14) > 0;
    this.text(ctx, Lang.t('boss.warning'), VIEW_W / 2, VIEW_H / 2 - 82, 16, warn ? '#ff2a55' : '#ffffff', 'center', 800, FONT_MONO);
    if ('letterSpacing' in ctx) ctx.letterSpacing = '14px';
    const gx = Math.random() < 0.15 ? U.rand(-8, 8) : 0;
    ctx.globalCompositeOperation = 'lighter';
    this.text(ctx, d.name, VIEW_W / 2 + slide + gx - 3, VIEW_H / 2 - 18, 72, '#00e5ff', 'center', 900, FONT_UI);
    this.text(ctx, d.name, VIEW_W / 2 + slide + gx + 3, VIEW_H / 2 - 18, 72, '#ff0044', 'center', 900, FONT_UI);
    ctx.globalCompositeOperation = 'source-over';
    this.text(ctx, d.name, VIEW_W / 2 + slide, VIEW_H / 2 - 18, 72, '#ffffff', 'center', 900, FONT_UI);
    if ('letterSpacing' in ctx) ctx.letterSpacing = '4px';
    this.text(ctx, d.title.toUpperCase(), VIEW_W / 2 - slide, VIEW_H / 2 + 44, 20, d.color, 'center', 700, FONT_MONO);
    if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
    ctx.globalAlpha = 1;
    void k;
  },
};
