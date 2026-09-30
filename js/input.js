'use strict';
// keyboard and mouse state

// actions the settings can rebind; the arrow keys (movement) and escape (pause, cancel) always work as well
const KEY_DEFAULTS = { up: 'KeyW', down: 'KeyS', left: 'KeyA', right: 'KeyD', dash: 'Space', ability: 'KeyE', autofire: 'KeyF', pause: 'KeyP', fullscreen: 'KeyU' };

const Input = {
  keys: Object.create(null),
  pressed: Object.create(null),
  mouse: { x: VIEW_W / 2, y: VIEW_H / 2, down: false, pressed: false },
  canvas: null,
  blockCodes: new Set(['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab']),
  // the action waiting for its new key in the settings, or null
  capture: null,

  // the key bound to an action; read live, so a change in the settings applies at once
  key(action) {
    const k = typeof SaveSystem !== 'undefined' && SaveSystem.data && SaveSystem.data.settings.keys;
    return (k && k[action]) || KEY_DEFAULTS[action];
  },

  toggleFullscreen() {
    if (document.fullscreenElement) document.exitFullscreen();
    else if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(() => {});
  },

  init(canvas) {
    this.canvas = canvas;
    window.addEventListener('keydown', (e) => {
      // arrow keys fine-tune a focused settings slider, also from the pause menu
      const slider = e.code.startsWith('Arrow') && e.target.type === 'range' && UI.current === 'settings';
      if (this.blockCodes.has(e.code) && Game.state !== 'menu' && !slider) e.preventDefault();
      if (this.capture) {
        e.preventDefault();
        if (!e.repeat) UI.finishRebind(e.code);
        return;
      }
      if (e.repeat) return;
      // right in the key event: browsers only allow fullscreen from a user gesture
      if (e.code === this.key('fullscreen') && !/^(INPUT|TEXTAREA)$/.test(e.target.tagName || '')) this.toggleFullscreen();
      this.keys[e.code] = true;
      this.pressed[e.code] = true;
      AudioSys.unlock();
    });
    window.addEventListener('keyup', (e) => { this.keys[e.code] = false; });
    window.addEventListener('blur', () => this.reset());
    window.addEventListener('mousemove', (e) => this.updateMouse(e));
    window.addEventListener('mousedown', (e) => {
      this.updateMouse(e);
      AudioSys.unlock();
      if (e.button === 0 && e.target === canvas) {
        this.mouse.down = true;
        this.mouse.pressed = true;
      }
    });
    window.addEventListener('mouseup', (e) => { if (e.button === 0) this.mouse.down = false; });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  },

  updateMouse(e) {
    const r = this.canvas.getBoundingClientRect();
    if (r.width <= 0 || r.height <= 0) return;
    this.mouse.x = (e.clientX - r.left) / r.width * VIEW_W;
    this.mouse.y = (e.clientY - r.top) / r.height * VIEW_H;
  },

  down(code) { return !!this.keys[code]; },
  anyDown(codes) {
    for (let i = 0; i < codes.length; i++) if (this.keys[codes[i]]) return true;
    return false;
  },
  wasPressed(code) { return !!this.pressed[code]; },
  reset() {
    for (const k in this.keys) this.keys[k] = false;
    this.mouse.down = false;
  },
  endFrame() {
    for (const k in this.pressed) delete this.pressed[k];
    this.mouse.pressed = false;
  },
};
