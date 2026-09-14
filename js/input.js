'use strict';
// keyboard and mouse state

const Input = {
  keys: Object.create(null),
  pressed: Object.create(null),
  mouse: { x: VIEW_W / 2, y: VIEW_H / 2, down: false, pressed: false },
  canvas: null,
  blockCodes: new Set(['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab']),

  init(canvas) {
    this.canvas = canvas;
    window.addEventListener('keydown', (e) => {
      // arrow keys fine-tune a focused settings slider, also from the pause menu
      const slider = e.code.startsWith('Arrow') && e.target.type === 'range' && UI.current === 'settings';
      if (this.blockCodes.has(e.code) && Game.state !== 'menu' && !slider) e.preventDefault();
      if (e.repeat) return;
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
