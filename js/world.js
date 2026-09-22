'use strict';
// districts, procedural layouts, obstacle collision and environment rendering

const DISTRICTS = [
  {
    id: 'streets', gen: 'genStreets', name: 'ABANDONED NEON STREETS', short: 'NEON STREETS', code: 'DISTRICT 01',
    tagline: 'The city still glows. Nothing human walks here anymore.',
    duration: 360, boss: 'warden', music: 'streets', size: 3400, weather: 'rain',
    rate: [1.0, 4.2], cap: [80, 190], hp: 1, dmg: 1, xp: 1,
    spawns: [
      { type: 'crawler', from: 0, w: 10 },
      { type: 'swarm', from: 25, w: 6 },
      { type: 'drone', from: 50, w: 4 },
      { type: 'bomber', from: 100, w: 3 },
      { type: 'tank', from: 160, w: 2 },
    ],
    events: [
      { t: 70, kind: 'ring', type: 'swarm', count: 28 },
      { t: 140, kind: 'rush', type: 'crawler', count: 22 },
      { t: 200, kind: 'ring', type: 'crawler', count: 30 },
      { t: 250, kind: 'rush', type: 'bomber', count: 8 },
      { t: 330, kind: 'ring', type: 'swarm', count: 44 },
    ],
    elites: [{ t: 285, pack: [{ type: 'hunter', elite: true }, { type: 'crawler', count: 8 }] }],
    pal: { bg: '#03040b', ground: '#070a16', slab: '#0b0f20', grid: '#1a2550', line: '#e8c547', wall: '#0a0d1c', roof: '#10142a', edge: '#ff2e88', edge2: '#29e7ff', tint: '#1a0630' },
  },
  {
    id: 'factory', gen: 'genFactory', name: 'INDUSTRIAL FACTORY', short: 'FACTORY', code: 'DISTRICT 02',
    tagline: 'The assembly lines never stopped. Now they build only hunters.',
    duration: 270, boss: 'swarmmind', music: 'factory', size: 3400, weather: 'embers',
    rate: [3.0, 5.6], cap: [150, 250], hp: 2.8, dmg: 1.5, xp: 1.5,
    spawns: [
      { type: 'crawler', from: 0, w: 5 },
      { type: 'swarm', from: 0, w: 5 },
      { type: 'drone', from: 0, w: 4 },
      { type: 'shield', from: 0, w: 4 },
      { type: 'bomber', from: 20, w: 4 },
      { type: 'tank', from: 40, w: 3 },
      { type: 'mortar', from: 30, w: 3 },
      { type: 'sniper', from: 90, w: 2 },
    ],
    events: [
      { t: 60, kind: 'ring', type: 'swarm', count: 30 },
      { t: 120, kind: 'rush', type: 'bomber', count: 10 },
      { t: 200, kind: 'ring', type: 'shield', count: 9 },
      { t: 245, kind: 'rush', type: 'crawler', count: 26 },
    ],
    elites: [{ t: 150, pack: [{ type: 'tank', elite: true }, { type: 'hunter', elite: true }, { type: 'shield', count: 4 }] }],
    pal: { bg: '#050404', ground: '#0e0b0a', slab: '#151111', grid: '#3a2918', line: '#ffb627', wall: '#161110', roof: '#1f1815', edge: '#ff7a1a', edge2: '#ffd23f', tint: '#2a1204' },
  },
  {
    id: 'sublevel', gen: 'genSublevel', name: 'FLOODED SUBLEVEL', short: 'SUBLEVEL', code: 'DISTRICT 03',
    tagline: 'Under the city the water rose, and something learned to live in it.',
    duration: 290, boss: 'conductor', music: 'sublevel', size: 3300, weather: 'drip',
    rate: [3.4, 6.0], cap: [170, 260], hp: 4.0, dmg: 1.7, xp: 1.8,
    spawns: [
      { type: 'leech', from: 0, w: 7 },
      { type: 'crawler', from: 0, w: 5 },
      { type: 'swarm', from: 0, w: 4 },
      { type: 'drone', from: 0, w: 3 },
      { type: 'howler', from: 25, w: 3 },
      { type: 'bomber', from: 40, w: 3 },
      { type: 'shield', from: 55, w: 3 },
      { type: 'mortar', from: 70, w: 2 },
      { type: 'tank', from: 95, w: 2 },
      { type: 'splitter', from: 120, w: 2 },
    ],
    events: [
      { t: 55, kind: 'ring', type: 'leech', count: 22 },
      { t: 115, kind: 'rush', type: 'howler', count: 6 },
      { t: 175, kind: 'ring', type: 'crawler', count: 34 },
      { t: 240, kind: 'rush', type: 'leech', count: 28 },
    ],
    elites: [
      { t: 90, pack: [{ type: 'howler', elite: true }, { type: 'leech', count: 10 }] },
      { t: 200, pack: [{ type: 'tank', elite: true }, { type: 'hunter', elite: true }] },
    ],
    pal: { bg: '#01060a', ground: '#04101a', slab: '#071a28', grid: '#123a52', line: '#3dd6ff', wall: '#061520', roof: '#0a2130', edge: '#3dd6ff', edge2: '#c2ff3d', tint: '#02202e' },
  },
  {
    id: 'datacenter', gen: 'genData', name: 'CORRUPTED DATA CENTER', short: 'DATA CENTER', code: 'DISTRICT 04',
    tagline: 'The Abyss was born here, one corrupted packet at a time.',
    duration: 240, boss: null, music: 'datacenter', size: 3200, weather: 'data',
    rate: [4.2, 7.0], cap: [200, 290], hp: 5.5, dmg: 1.95, xp: 2.1,
    spawns: [
      { type: 'swarm', from: 0, w: 6 },
      { type: 'splitter', from: 0, w: 5 },
      { type: 'teleporter', from: 0, w: 5 },
      { type: 'drone', from: 0, w: 3 },
      { type: 'crawler', from: 0, w: 3 },
      { type: 'shield', from: 0, w: 3 },
      { type: 'sniper', from: 20, w: 3 },
      { type: 'necro', from: 30, w: 2 },
      { type: 'bomber', from: 40, w: 3 },
      { type: 'tank', from: 60, w: 2 },
    ],
    events: [
      { t: 45, kind: 'ring', type: 'splitter', count: 14 },
      { t: 130, kind: 'ring', type: 'teleporter', count: 10 },
      { t: 210, kind: 'rush', type: 'swarm', count: 50 },
    ],
    elites: [
      { t: 85, pack: [{ type: 'teleporter', elite: true }, { type: 'necro', elite: true }] },
      { t: 170, pack: [{ type: 'hunter', elite: true }, { type: 'shield', elite: true }] },
    ],
    surge: [{ type: 'hunter', elite: true }, { type: 'necro', elite: true }, { type: 'splitter', elite: true }, { type: 'teleporter', elite: true }],
    pal: { bg: '#010808', ground: '#031012', slab: '#061719', grid: '#0e3a3d', line: '#2dffc4', wall: '#051315', roof: '#0a1e21', edge: '#2dffc4', edge2: '#29a3ff', tint: '#002a2a' },
  },
  {
    id: 'spire', gen: 'genSpire', name: 'SPIRE UPLINK', short: 'THE SPIRE', code: 'DISTRICT 05',
    tagline: 'Above the smog the antennas still pray to a dead satellite.',
    duration: 230, boss: 'halo', music: 'spire', size: 3100, weather: 'ash',
    rate: [4.6, 7.4], cap: [210, 300], hp: 7.5, dmg: 2.2, xp: 2.4,
    spawns: [
      { type: 'drone', from: 0, w: 6 },
      { type: 'turret', from: 0, w: 3 },
      { type: 'sniper', from: 0, w: 4 },
      { type: 'wraith', from: 0, w: 4 },
      { type: 'swarm', from: 0, w: 4 },
      { type: 'teleporter', from: 0, w: 3 },
      { type: 'shield', from: 20, w: 3 },
      { type: 'howler', from: 30, w: 3 },
      { type: 'necro', from: 45, w: 2 },
      { type: 'mortar', from: 60, w: 3 },
      { type: 'tank', from: 80, w: 2 },
    ],
    events: [
      { t: 40, kind: 'ring', type: 'turret', count: 9 },
      { t: 100, kind: 'ring', type: 'drone', count: 26 },
      { t: 160, kind: 'rush', type: 'wraith', count: 14 },
      { t: 205, kind: 'ring', type: 'swarm', count: 46 },
    ],
    elites: [
      { t: 70, pack: [{ type: 'sniper', elite: true }, { type: 'turret', count: 5 }] },
      { t: 145, pack: [{ type: 'hunter', elite: true }, { type: 'howler', elite: true }, { type: 'shield', elite: true }] },
    ],
    pal: { bg: '#060309', ground: '#120a16', slab: '#1b1024', grid: '#3d2352', line: '#ffb0f0', wall: '#170d1e', roof: '#22132c', edge: '#ff5ad8', edge2: '#ffd23f', tint: '#2a0a24' },
  },
  {
    id: 'abyss', gen: 'genAbyss', name: 'THE ABYSS', short: 'THE ABYSS', code: 'DISTRICT 06',
    tagline: 'Beyond the last firewall, the signal is screaming.',
    duration: 150, boss: 'null', music: 'abyss', size: 3000, weather: 'void',
    rate: [5.5, 8.5], cap: [250, 330], hp: 10, dmg: 2.5, xp: 2.7,
    spawns: [
      { type: 'wraith', from: 0, w: 6 },
      { type: 'swarm', from: 0, w: 5 },
      { type: 'crawler', from: 0, w: 4 },
      { type: 'splitter', from: 0, w: 3 },
      { type: 'teleporter', from: 0, w: 3 },
      { type: 'drone', from: 0, w: 3 },
      { type: 'bomber', from: 0, w: 3 },
      { type: 'sniper', from: 0, w: 2 },
      { type: 'shield', from: 0, w: 2 },
      { type: 'mortar', from: 0, w: 2 },
      { type: 'necro', from: 20, w: 2 },
      { type: 'tank', from: 20, w: 2 },
    ],
    events: [
      { t: 30, kind: 'ring', type: 'wraith', count: 16 },
      { t: 90, kind: 'ring', type: 'crawler', count: 40 },
      { t: 135, kind: 'rush', type: 'bomber', count: 16 },
    ],
    elites: [
      { t: 55, pack: [{ type: 'wraith', elite: true }, { type: 'hunter', elite: true }] },
      { t: 115, pack: [{ type: 'tank', elite: true }, { type: 'necro', elite: true }, { type: 'hunter', elite: true }] },
    ],
    pal: { bg: '#020005', ground: '#050109', slab: '#0e0417', grid: '#2c0c40', line: '#ff0044', wall: '#0b0312', roof: '#13061c', edge: '#b84dff', edge2: '#ff0044', tint: '#2a0033' },
  },
];

function hash01(seed, i) {
  const x = Math.sin(seed * 12.9898 + i * 78.233) * 43758.5453;
  return x - Math.floor(x);
}

// cosmetic emitters are tuned per 60 fps frame; rates scale with dt so every refresh rate looks the same
const WORLD_FX_FPS = 60;

const World = {
  d: DISTRICTS[0],
  index: 0,
  size: 3400,
  obstacles: [],
  decor: [],
  vents: [],
  grid: [],
  cols: 1,
  rows: 1,
  cell: 200,
  stamp: 1,
  tmp: [],
  t: 0,
  rng: null,
  drops: [],
  weatherKind: 'rain',
  flashA: 0,
  rainFx: 0,
  vignette: null,
  menuLayers: [],

  init() {
    this.buildOverlays();
    this.buildMenuLayers();
    this.initWeather('rain');
  },

  generate(index, seed) {
    this.index = index;
    this.d = DISTRICTS[index];
    this.size = this.d.size;
    this.obstacles = [];
    this.decor = [];
    this.vents = [];
    this.rng = makeRng(seed);
    (this[this.d.gen] || this.genStreets).call(this, this.rng);
    this.buildGrid();
    this.initWeather(this.d.weather);
  },

  // ---------- layout helpers ----------

  fits(x, y, w, h) {
    const c = this.size / 2, m = 90;
    if (x < m || y < m || x + w > this.size - m || y + h > this.size - m) return false;
    const cx = U.clamp(c, x, x + w), cy = U.clamp(c, y, y + h);
    return U.dist2(cx, cy, c, c) > 560 * 560;
  },

  addRect(x, y, w, h, style, extra) {
    if (w < 20 || h < 20 || !this.fits(x, y, w, h)) return null;
    const o = Object.assign({ kind: 'rect', x, y, w, h, style, seed: this.rng.next(), dead: false }, extra || {});
    this.obstacles.push(o);
    return o;
  },

  addCircle(x, y, r, style, extra) {
    if (!this.fits(x - r, y - r, r * 2, r * 2)) return null;
    const o = Object.assign({ kind: 'circle', x, y, r, style, seed: this.rng.next(), dead: false }, extra || {});
    this.obstacles.push(o);
    return o;
  },

  addDecor(kind, x, y, w, h, extra) {
    const o = Object.assign({ kind, x, y, w, h, seed: this.rng.next() }, extra || {});
    this.decor.push(o);
    return o;
  },

  // ---------- district generators ----------

  genStreets(rng) {
    const S = this.size, c = S / 2, block = 540, street = 220, cell = block + street;
    const n = Math.ceil(c / cell) + 1;
    const pal = this.d.pal;

    for (let gx = -n; gx <= n; gx++) {
      for (let gy = -n; gy <= n; gy++) {
        const bx = c + gx * cell - block / 2, by = c + gy * cell - block / 2;
        if (bx + block < 0 || by + block < 0 || bx > S || by > S) continue;
        this.addDecor('slab', bx - 18, by - 18, block + 36, block + 36);
        if (gx === 0 && gy === 0) {
          this.addDecor('glyph', c - 200, c - 200, 400, 400, { cx: c, cy: c, r: 180 });
          continue;
        }
        const roll = rng.next();
        if (roll < 0.62) this.fillBuildings(rng, bx, by, block);
        else if (roll < 0.8) this.fillPlaza(rng, bx, by, block);
        else this.fillParking(rng, bx, by, block);
        const corners = [[bx + 8, by + 8], [bx + block - 8, by + 8], [bx + 8, by + block - 8], [bx + block - 8, by + block - 8]];
        for (const [lx, ly] of corners) {
          if (rng.chance(0.5) && this.addCircle(lx, ly, 9, 'lamp')) {
            this.addDecor('lampglow', lx - 120, ly - 120, 240, 240, { color: rng.chance(0.5) ? pal.edge : pal.edge2 });
          }
        }
      }
    }
    for (let k = -n; k < n; k++) {
      const s = c + (k + 0.5) * cell;
      if (s <= 0 || s >= S) continue;
      this.addDecor('lane', s - 3, 0, 6, S, { x1: s, y1: 0, x2: s, y2: S });
      this.addDecor('lane', 0, s - 3, S, 6, { x1: 0, y1: s, x2: S, y2: s });
      for (let j = -n; j < n; j++) {
        const t2 = c + (j + 0.5) * cell;
        if (t2 <= 0 || t2 >= S) continue;
        if (rng.chance(0.55)) this.addDecor('cross', s - street / 2 + 10, t2 - street / 2 - 70, street - 20, 50, { dir: 'h' });
        if (rng.chance(0.55)) this.addDecor('cross', s - street / 2 - 70, t2 - street / 2 + 10, 50, street - 20, { dir: 'v' });
      }
    }
    const colors = [pal.edge, pal.edge2, '#b84dff'];
    for (let i = 0; i < 80; i++) {
      const k = rng.int(-n, n - 1);
      const along = rng.range(100, S - 100);
      const sc = c + (k + 0.5) * cell + rng.range(-70, 70);
      const vertical = rng.chance(0.5);
      const x = vertical ? sc : along, y = vertical ? along : sc;
      const rx = rng.range(40, 120), ry = rng.range(18, 46);
      const col = rng.pick(colors);
      this.addDecor('puddle', x - rx, y - ry, rx * 2, ry * 2, { cx: x, cy: y, rx, ry, fill: U.rgba(col, 0.06), stroke: U.rgba(col, 0.16) });
    }
  },

  fillBuildings(rng, bx, by, block) {
    const pal = this.d.pal;
    const m = rng.range(22, 42);
    const inner = block - m * 2;
    const gap = rng.range(55, 85);
    const layout = rng.int(0, 3);
    let rects;
    if (layout === 0) rects = [[0, 0, inner, inner]];
    else if (layout === 1) {
      const s = rng.range(0.35, 0.65) * (inner - gap);
      rects = [[0, 0, s, inner], [s + gap, 0, inner - s - gap, inner]];
    } else if (layout === 2) {
      const s = rng.range(0.35, 0.65) * (inner - gap);
      rects = [[0, 0, inner, s], [0, s + gap, inner, inner - s - gap]];
    } else {
      const s = (inner - gap) / 2;
      rects = [[0, 0, s, s], [s + gap, 0, s, s], [0, s + gap, s, s], [s + gap, s + gap, s, s]];
    }
    const neon = [pal.edge, pal.edge2, '#b84dff', '#ffcf3a'];
    for (const [rx, ry, rw, rh] of rects) {
      const sx = rng.range(0, 36), sy = rng.range(0, 36);
      this.addRect(bx + m + rx + sx / 2, by + m + ry + sy / 2, rw - sx, rh - sy, 'building', {
        neon: rng.pick(neon), sides: rng.int(1, 4), units: rng.int(1, 4), lights: rng.int(2, 6),
      });
    }
  },

  fillPlaza(rng, bx, by, block) {
    const pal = this.d.pal;
    const k = rng.int(3, 6);
    for (let i = 0; i < k; i++) {
      this.addCircle(bx + rng.range(90, block - 90), by + rng.range(90, block - 90), rng.range(16, 30), 'pillar', { color: rng.chance(0.5) ? pal.edge : pal.edge2 });
    }
    this.addDecor('glyph', bx + block / 2 - 110, by + block / 2 - 110, 220, 220, { cx: bx + block / 2, cy: by + block / 2, r: 90 });
  },

  fillParking(rng, bx, by, block) {
    const colors = ['#ff2e88', '#29e7ff', '#ffcf3a', '#9fb6cc'];
    for (let row = 0; row < 2; row++) {
      for (let col = 0; col < 6; col++) {
        if (!rng.chance(0.55)) continue;
        const x = bx + 60 + col * 72, y = by + 90 + row * 220;
        this.addRect(x + rng.range(-6, 6), y + rng.range(-10, 10), 40, 80, 'car', { color: rng.pick(colors) });
      }
    }
  },


  // flooded transit level: long platforms, pillars and standing water
  genSublevel(rng) {
    const S = this.size, c = S / 2, pal = this.d.pal;
    const cell = 560;
    const n = Math.floor(S / cell), off = (S - n * cell) / 2;
    for (let gx = 0; gx < n; gx++) {
      for (let gy = 0; gy < n; gy++) {
        const x0 = off + gx * cell, y0 = off + gy * cell;
        const cx = x0 + cell / 2, cy = y0 + cell / 2;
        this.addDecor('plate', x0 + 14, y0 + 14, cell - 28, cell - 28);
        if (U.dist(cx, cy, c, c) < 500) continue;
        const roll = rng.next();
        if (roll < 0.4) {
          // platform edges with pillars along them
          const vertical = rng.chance(0.5);
          const L = rng.range(300, 430);
          this.addDecor('stripes', vertical ? cx - 46 : cx - L / 2, vertical ? cy - L / 2 : cy - 46, vertical ? 92 : L, vertical ? L : 92);
          const k = rng.int(3, 5);
          for (let i = 0; i < k; i++) {
            const f = (i / (k - 1) - 0.5) * L;
            const px = vertical ? cx : cx + f, py = vertical ? cy + f : cy;
            this.addCircle(px, py, rng.range(20, 28), 'pillar', { color: rng.chance(0.5) ? pal.edge : pal.edge2 });
          }
        } else if (roll < 0.62) {
          const k = rng.int(3, 6);
          for (let i = 0; i < k; i++) {
            const sz = rng.range(48, 78);
            this.addRect(cx + rng.range(-180, 180) - sz / 2, cy + rng.range(-180, 180) - sz / 2, sz, sz, 'crate');
          }
        } else if (roll < 0.8) {
          const vertical = rng.chance(0.5), L = rng.range(340, 480);
          this.addRect(vertical ? cx - 15 : cx - L / 2, vertical ? cy - L / 2 : cy - 15, vertical ? 30 : L, vertical ? L : 30, 'pipe', { vertical });
          if (rng.chance(0.6)) this.addCircle(cx + rng.range(-160, 160), cy + rng.range(-160, 160), rng.range(40, 62), 'tank');
        } else {
          const w = rng.range(200, 320), h = rng.range(150, 250);
          const o = this.addRect(cx - w / 2, cy - h / 2, w, h, 'machine');
          if (o) this.addDecor('stripes', o.x - 24, o.y - 24, w + 48, h + 48);
        }
      }
    }
    // standing water everywhere, this is the level's signature
    for (let i = 0; i < 150; i++) {
      const x = rng.range(80, S - 80), y = rng.range(80, S - 80);
      const rx = rng.range(70, 210), ry = rng.range(40, 130);
      const col = rng.chance(0.7) ? pal.line : pal.edge2;
      this.addDecor('puddle', x - rx, y - ry, rx * 2, ry * 2, { cx: x, cy: y, rx, ry, fill: U.rgba(col, 0.07), stroke: U.rgba(col, 0.18) });
    }
    // rail lines running the length of the level
    for (let k = 0; k < 6; k++) {
      const along = rng.range(200, S - 200);
      const vertical = rng.chance(0.5);
      this.addDecor('lane', vertical ? along - 3 : 0, vertical ? 0 : along - 3, vertical ? 6 : S, vertical ? S : 6,
        { x1: vertical ? along : 0, y1: vertical ? 0 : along, x2: vertical ? along : S, y2: vertical ? S : along });
    }
    this.addDecor('glyph', c - 190, c - 190, 380, 380, { cx: c, cy: c, r: 170 });
  },

  // rooftop antenna field: open ground, clustered masts and service blocks
  genSpire(rng) {
    const S = this.size, c = S / 2, pal = this.d.pal;
    const cell = 600;
    const n = Math.floor(S / cell), off = (S - n * cell) / 2;
    for (let gx = 0; gx < n; gx++) {
      for (let gy = 0; gy < n; gy++) {
        const x0 = off + gx * cell, y0 = off + gy * cell;
        const cx = x0 + cell / 2, cy = y0 + cell / 2;
        this.addDecor('floor', x0 + 14, y0 + 14, cell - 28, cell - 28);
        if (U.dist(cx, cy, c, c) < 520) continue;
        const roll = rng.next();
        if (roll < 0.36) {
          // antenna cluster, thin and easy to weave through
          const k = rng.int(3, 6);
          for (let i = 0; i < k; i++) {
            const px = cx + rng.range(-190, 190), py = cy + rng.range(-190, 190);
            if (this.addCircle(px, py, rng.range(14, 22), 'pillar', { color: rng.chance(0.6) ? pal.edge : pal.edge2 })) {
              this.addDecor('lampglow', px - 110, py - 110, 220, 220, { color: rng.chance(0.5) ? pal.edge : pal.edge2 });
            }
          }
        } else if (roll < 0.58) {
          const w = rng.range(180, 300), h = rng.range(180, 300);
          this.addRect(cx - w / 2, cy - h / 2, w, h, 'building', {
            neon: rng.pick([pal.edge, pal.edge2, '#b84dff']), sides: rng.int(1, 3), units: rng.int(1, 3), lights: rng.int(2, 5),
          });
        } else if (roll < 0.76) {
          const rows = rng.int(2, 3), vertical = rng.chance(0.5);
          for (let r = 0; r < rows; r++) {
            const L = rng.range(220, 360), o2 = (r - (rows - 1) / 2) * 160;
            if (vertical) this.addRect(cx + o2 - 24, cy - L / 2, 48, L, 'rack', { vertical: true });
            else this.addRect(cx - L / 2, cy + o2 - 24, L, 48, 'rack', { vertical: false });
          }
        } else if (roll < 0.9) {
          const k = rng.int(2, 4);
          for (let i = 0; i < k; i++) this.addCircle(cx + rng.range(-160, 160), cy + rng.range(-160, 160), rng.range(38, 58), 'tank');
        } else {
          for (let i = 0; i < 3; i++) {
            const vx = cx + rng.range(-180, 180), vy = cy + rng.range(-180, 180);
            this.addDecor('vent', vx - 26, vy - 26, 52, 52, { cx: vx, cy: vy });
            this.vents.push({ x: vx, y: vy, t: rng.next() });
          }
        }
      }
    }
    // service walkways marked on the deck
    for (let k = 0; k < 10; k++) {
      const along = rng.range(150, S - 150);
      const vertical = rng.chance(0.5);
      this.addDecor('cross', vertical ? along - 26 : rng.range(0, S - 400), vertical ? rng.range(0, S - 400) : along - 26,
        vertical ? 52 : 400, vertical ? 400 : 52, { dir: vertical ? 'v' : 'h' });
    }
    this.addDecor('glyph', c - 210, c - 210, 420, 420, { cx: c, cy: c, r: 190 });
  },

  genFactory(rng) {
    const S = this.size, c = S / 2, cell = 620;
    const n = Math.floor(S / cell), off = (S - n * cell) / 2;
    for (let gx = 0; gx < n; gx++) {
      for (let gy = 0; gy < n; gy++) {
        const x0 = off + gx * cell, y0 = off + gy * cell;
        const cx = x0 + cell / 2, cy = y0 + cell / 2;
        this.addDecor('plate', x0 + 16, y0 + 16, cell - 32, cell - 32);
        if (U.dist(cx, cy, c, c) < 520) continue;
        const roll = rng.next();
        if (roll < 0.34) {
          const w = rng.range(220, 360), h = rng.range(180, 300);
          const o = this.addRect(cx - w / 2, cy - h / 2, w, h, 'machine');
          if (o) this.addDecor('stripes', o.x - 28, o.y - 28, w + 56, h + 56);
        } else if (roll < 0.52) {
          const k = rng.int(2, 3);
          for (let i = 0; i < k; i++) this.addCircle(cx + rng.range(-150, 150), cy + rng.range(-150, 150), rng.range(42, 72), 'tank');
        } else if (roll < 0.7) {
          const k = rng.int(3, 7);
          for (let i = 0; i < k; i++) {
            const s = rng.range(46, 72);
            this.addRect(cx + rng.range(-170, 170) - s / 2, cy + rng.range(-170, 170) - s / 2, s, s, 'crate');
          }
        } else if (roll < 0.86) {
          const vertical = rng.chance(0.5), L = rng.range(380, 540);
          this.addDecor('conveyor', vertical ? cx - 34 : cx - L / 2, vertical ? cy - L / 2 : cy - 34, vertical ? 68 : L, vertical ? L : 68, { vertical });
          if (rng.chance(0.65)) {
            this.addRect(vertical ? cx + 70 : cx - L / 2, vertical ? cy - L / 2 : cy + 70, vertical ? 26 : L, vertical ? L : 26, 'pipe', { vertical });
          }
        } else {
          for (let i = 0; i < 3; i++) {
            const vx = cx + rng.range(-190, 190), vy = cy + rng.range(-190, 190);
            this.addDecor('vent', vx - 28, vy - 28, 56, 56, { cx: vx, cy: vy });
            this.vents.push({ x: vx, y: vy, t: rng.next() });
          }
        }
      }
    }
  },

  genData(rng) {
    const S = this.size, c = S / 2, zone = 640;
    const n = Math.floor(S / zone), off = (S - n * zone) / 2;
    for (let gx = 0; gx < n; gx++) {
      for (let gy = 0; gy < n; gy++) {
        const x0 = off + gx * zone, y0 = off + gy * zone;
        const cx = x0 + zone / 2, cy = y0 + zone / 2;
        this.addDecor('floor', x0 + 12, y0 + 12, zone - 24, zone - 24);
        if (U.dist(cx, cy, c, c) < 520) continue;
        const roll = rng.next();
        if (roll < 0.55) {
          const vertical = rng.chance(0.5), rows = rng.int(2, 3);
          for (let r = 0; r < rows; r++) {
            const L = rng.range(260, 440), o2 = (r - (rows - 1) / 2) * 175;
            if (vertical) this.addRect(cx + o2 - 28, cy - L / 2, 56, L, 'rack', { vertical: true });
            else this.addRect(cx - L / 2, cy + o2 - 28, L, 56, 'rack', { vertical: false });
          }
        } else if (roll < 0.72) {
          const k = rng.int(2, 4);
          for (let i = 0; i < k; i++) this.addRect(cx + rng.range(-180, 120), cy + rng.range(-180, 120), 84, 84, 'cooler');
        } else if (roll < 0.86) {
          this.addCircle(cx, cy, 48, 'core');
        } else {
          this.addDecor('glitch', cx - 160, cy - 160, 320, 320);
        }
      }
    }
    for (let i = 0; i < 8; i++) {
      const vertical = rng.chance(0.5);
      const p = rng.range(200, S - 200);
      const a = rng.range(100, S / 2), b = rng.range(S / 2, S - 100);
      if (vertical) this.addDecor('trench', p - 12, a, 24, b - a, { x1: p, y1: a, x2: p, y2: b });
      else this.addDecor('trench', a, p - 12, b - a, 24, { x1: a, y1: p, x2: b, y2: p });
    }
  },

  genAbyss(rng) {
    const S = this.size;
    for (let i = 0; i < 95; i++) {
      const x = rng.range(80, S - 80), y = rng.range(80, S - 80), s = rng.range(120, 340);
      const k = rng.int(5, 7), pts = [];
      for (let j = 0; j < k; j++) {
        const a = (j / k) * TAU + rng.range(-0.3, 0.3), r = s * 0.5 * rng.range(0.7, 1.05);
        pts.push([x + Math.cos(a) * r, y + Math.sin(a) * r]);
      }
      this.addDecor('tile', x - s / 2, y - s / 2, s, s, { pts });
    }
    for (let i = 0; i < 28; i++) {
      let x = rng.range(100, S - 100), y = rng.range(100, S - 100);
      let a = rng.range(0, TAU);
      const pts = [[x, y]];
      const segs = rng.int(5, 10);
      let minX = x, minY = y, maxX = x, maxY = y;
      for (let j = 0; j < segs; j++) {
        a += rng.range(-0.8, 0.8);
        x += Math.cos(a) * rng.range(40, 90);
        y += Math.sin(a) * rng.range(40, 90);
        pts.push([x, y]);
        minX = Math.min(minX, x); minY = Math.min(minY, y); maxX = Math.max(maxX, x); maxY = Math.max(maxY, y);
      }
      this.addDecor('rift', minX - 10, minY - 10, maxX - minX + 20, maxY - minY + 20, { pts });
    }
    for (let i = 0; i < 44; i++) {
      const x = rng.range(120, S - 120), y = rng.range(120, S - 120), r = rng.range(26, 62);
      const k = rng.int(5, 7), pts = [];
      const rot = rng.range(0, TAU);
      for (let j = 0; j < k; j++) {
        const a = rot + (j / k) * TAU, rr = r * rng.range(0.9, 1.3);
        pts.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr]);
      }
      this.addCircle(x, y, r, 'monolith', { pts });
    }
  },

  // ---------- collision ----------

  buildGrid() {
    const cs = this.cell;
    this.cols = Math.ceil(this.size / cs) + 1;
    this.rows = this.cols;
    this.grid = new Array(this.cols * this.rows);
    for (let i = 0; i < this.grid.length; i++) this.grid[i] = [];
    for (const o of this.obstacles) {
      const b = this.bounds(o);
      const x0 = U.clamp(Math.floor(b.x0 / cs), 0, this.cols - 1), x1 = U.clamp(Math.floor(b.x1 / cs), 0, this.cols - 1);
      const y0 = U.clamp(Math.floor(b.y0 / cs), 0, this.rows - 1), y1 = U.clamp(Math.floor(b.y1 / cs), 0, this.rows - 1);
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) this.grid[y * this.cols + x].push(o);
    }
  },

  bounds(o) {
    return o.kind === 'rect'
      ? { x0: o.x, y0: o.y, x1: o.x + o.w, y1: o.y + o.h }
      : { x0: o.x - o.r, y0: o.y - o.r, x1: o.x + o.r, y1: o.y + o.r };
  },

  near(x, y, r) {
    const out = this.tmp;
    out.length = 0;
    const st = ++this.stamp, cs = this.cell;
    const x0 = U.clamp(Math.floor((x - r) / cs), 0, this.cols - 1), x1 = U.clamp(Math.floor((x + r) / cs), 0, this.cols - 1);
    const y0 = U.clamp(Math.floor((y - r) / cs), 0, this.rows - 1), y1 = U.clamp(Math.floor((y + r) / cs), 0, this.rows - 1);
    for (let cy = y0; cy <= y1; cy++) {
      for (let cx = x0; cx <= x1; cx++) {
        const cell = this.grid[cy * this.cols + cx];
        for (let i = 0; i < cell.length; i++) {
          const o = cell[i];
          if (o._qs !== st) {
            o._qs = st;
            if (!o.dead) out.push(o);
          }
        }
      }
    }
    return out;
  },

  pointBlocked(x, y) {
    if (x < 0 || y < 0 || x > this.size || y > this.size) return true;
    const cx = Math.floor(x / this.cell), cy = Math.floor(y / this.cell);
    const cell = this.grid[cy * this.cols + cx];
    if (!cell) return false;
    for (let i = 0; i < cell.length; i++) {
      const o = cell[i];
      if (o.dead) continue;
      if (o.kind === 'rect') {
        if (x > o.x && x < o.x + o.w && y > o.y && y < o.y + o.h) return true;
      } else if (U.dist2(x, y, o.x, o.y) < o.r * o.r) return true;
    }
    return false;
  },

  circleBlocked(x, y, r) {
    if (x < r || y < r || x > this.size - r || y > this.size - r) return true;
    const list = this.near(x, y, r);
    for (const o of list) {
      if (o.kind === 'rect') {
        const cx = U.clamp(x, o.x, o.x + o.w), cy = U.clamp(y, o.y, o.y + o.h);
        if (U.dist2(x, y, cx, cy) < r * r) return true;
      } else if (U.dist2(x, y, o.x, o.y) < (r + o.r) * (r + o.r)) return true;
    }
    return false;
  },

  // push a circle entity out of obstacles; stores the push normal on the entity
  resolveCircle(e) {
    const list = this.near(e.x, e.y, e.r);
    let pushed = false, nx = 0, ny = 0;
    for (let i = 0; i < list.length; i++) {
      const o = list[i];
      if (o.kind === 'rect') {
        const cx = U.clamp(e.x, o.x, o.x + o.w), cy = U.clamp(e.y, o.y, o.y + o.h);
        const dx = e.x - cx, dy = e.y - cy;
        const d2 = dx * dx + dy * dy;
        if (d2 >= e.r * e.r) continue;
        if (d2 > 0.0001) {
          const d = Math.sqrt(d2), push = e.r - d;
          nx = dx / d; ny = dy / d;
          e.x += nx * push;
          e.y += ny * push;
        } else {
          const left = e.x - o.x, right = o.x + o.w - e.x, top = e.y - o.y, bottom = o.y + o.h - e.y;
          const m = Math.min(left, right, top, bottom);
          if (m === left) { e.x = o.x - e.r; nx = -1; ny = 0; }
          else if (m === right) { e.x = o.x + o.w + e.r; nx = 1; ny = 0; }
          else if (m === top) { e.y = o.y - e.r; nx = 0; ny = -1; }
          else { e.y = o.y + o.h + e.r; nx = 0; ny = 1; }
        }
        pushed = true;
      } else {
        const dx = e.x - o.x, dy = e.y - o.y, rr = e.r + o.r;
        const d2 = dx * dx + dy * dy;
        if (d2 >= rr * rr) continue;
        const d = Math.sqrt(d2) || 0.001, push = rr - d;
        nx = dx / d; ny = dy / d;
        e.x += nx * push;
        e.y += ny * push;
        pushed = true;
      }
    }
    const m = 20 + e.r;
    if (e.x < m) { e.x = m; nx = 1; pushed = true; }
    else if (e.x > this.size - m) { e.x = this.size - m; nx = -1; pushed = true; }
    if (e.y < m) { e.y = m; ny = 1; pushed = true; }
    else if (e.y > this.size - m) { e.y = this.size - m; ny = -1; pushed = true; }
    e._nx = nx;
    e._ny = ny;
    return pushed;
  },

  // dissolve obstacles inside a boss arena
  clearArea(x, y, r) {
    for (const o of this.obstacles) {
      if (o.dead) continue;
      let hit;
      if (o.kind === 'rect') {
        const cx = U.clamp(x, o.x, o.x + o.w), cy = U.clamp(y, o.y, o.y + o.h);
        hit = U.dist2(x, y, cx, cy) < r * r;
      } else hit = U.dist2(x, y, o.x, o.y) < (r + o.r) * (r + o.r);
      if (!hit) continue;
      o.dead = true;
      const b = this.bounds(o);
      const cxm = (b.x0 + b.x1) / 2, cym = (b.y0 + b.y1) / 2;
      Particles.burst(cxm, cym, 10, this.d.pal.edge2, 160, 0.7, 7);
      Particles.shards(cxm, cym, 8, this.d.pal.edge, 200, 0.8, 8);
    }
  },

  randomOpenPoint(x, y, minD, maxD, r, tries) {
    for (let i = 0; i < (tries || 16); i++) {
      const a = Math.random() * TAU, d = U.rand(minD, maxD);
      const px = x + Math.cos(a) * d, py = y + Math.sin(a) * d;
      if (!this.circleBlocked(px, py, r)) return [px, py];
    }
    return null;
  },

  // ---------- environment update ----------

  update(dt, g) {
    this.t += dt;
    this.updateWeather(dt);
    const v = g.view;
    if (this.weatherKind === 'rain') {
      // splash rings: 0.9 per 60 fps frame, carried as a rate since it can pass one per step at low fps
      this.rainFx += 0.9 * Particles.quality * WORLD_FX_FPS * dt;
      while (this.rainFx >= 1) {
        this.rainFx -= 1;
        const p = Particles.add(U.rand(v.x0, v.x1), U.rand(v.y0, v.y1), 0, 0, 0.35, 1, '#6f8fff', 2, 10, 0, 0.3);
        if (p) p.w = 1.2;
      }
    }
    for (const vt of this.vents) {
      if (vt.x < v.x0 || vt.x > v.x1 || vt.y < v.y0 || vt.y > v.y1) continue;
      vt.t -= dt;
      if (vt.t <= 0) {
        // carry the remainder so puffs ignore frame rate; half a 60 fps frame stands in for the old rounding up
        vt.t += U.rand(0.08, 0.2) + 0.5 / WORLD_FX_FPS;
        Particles.add(vt.x + U.rand(-10, 10), vt.y, U.rand(-15, 15), U.rand(-60, -25), U.rand(0.8, 1.4), U.rand(14, 22), '#5a4a42', 4, 44, 0.5, 0.45);
      }
    }
    if (this.weatherKind === 'void' && Math.random() < dt * 0.2) this.flashA = 0.6;
    this.flashA = Math.max(0, this.flashA - dt * 2.2);
  },

  initWeather(kind) {
    this.weatherKind = kind;
    this.drops = [];
    const n = kind === 'rain' ? 180 : kind === 'drip' ? 110 : 80;
    for (let i = 0; i < n; i++) {
      this.drops.push({ x: Math.random() * VIEW_W, y: Math.random() * VIEW_H, l: U.rand(14, 32), s: U.rand(900, 1400), a: U.rand(0.3, 1), p: Math.random() * TAU });
    }
  },

  updateWeather(dt) {
    const k = this.weatherKind, t = this.t;
    for (const d of this.drops) {
      if (k === 'rain') {
        d.y += d.s * dt;
        d.x -= d.s * 0.2 * dt;
        if (d.y > VIEW_H + 40) { d.y = -40; d.x = Math.random() * (VIEW_W + 300); }
      } else if (k === 'embers') {
        d.y -= d.s * 0.05 * dt;
        d.x += Math.sin(t * 1.3 + d.p) * 25 * dt;
        if (d.y < -20) { d.y = VIEW_H + 20; d.x = Math.random() * VIEW_W; }
      } else if (k === 'data') {
        d.y += d.s * 0.07 * dt;
        if (d.y > VIEW_H + 20) { d.y = -20; d.x = Math.random() * VIEW_W; }
      } else if (k === 'drip') {
        d.y += d.s * 0.55 * dt;
        if (d.y > VIEW_H + 20) { d.y = -60 - Math.random() * 400; d.x = Math.random() * VIEW_W; }
      } else if (k === 'ash') {
        d.y += d.s * 0.06 * dt;
        d.x += (Math.sin(t * 0.5 + d.p) * 40 + 30) * dt;
        if (d.y > VIEW_H + 20) { d.y = -20; d.x = Math.random() * VIEW_W; }
        if (d.x > VIEW_W + 20) d.x = -20;
      } else {
        d.y -= d.s * 0.035 * dt;
        d.x += Math.sin(t * 0.7 + d.p) * 18 * dt;
        if (d.y < -20) { d.y = VIEW_H + 20; d.x = Math.random() * VIEW_W; }
      }
    }
  },

  drawWeather(ctx) {
    const k = this.weatherKind, q = Particles.quality;
    const n = Math.floor(this.drops.length * (0.4 + 0.6 * q));
    if (k === 'rain') {
      ctx.strokeStyle = 'rgba(150,180,255,0.2)';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      for (let i = 0; i < n; i++) {
        const d = this.drops[i];
        ctx.moveTo(d.x, d.y);
        ctx.lineTo(d.x + d.l * 0.2, d.y - d.l);
      }
      ctx.stroke();
      return;
    }
    ctx.globalCompositeOperation = 'lighter';
    const color = k === 'embers' ? '#ff8a1f' : k === 'data' ? '#2dffc4' : k === 'drip' ? '#3dd6ff' : k === 'ash' ? '#ffb0f0' : '#b84dff';
    const img = Glow.get(color);
    for (let i = 0; i < n; i++) {
      const d = this.drops[i];
      const flick = k === 'data' ? (Math.sin(this.t * 6 + d.p * 10) > 0 ? 1 : 0.2) : 0.6 + 0.4 * Math.sin(this.t * 3 + d.p);
      ctx.globalAlpha = 0.35 * d.a * flick;
      const s = k === 'data' ? 3 : 4 + d.a * 3;
      if (k === 'data') {
        ctx.fillStyle = color;
        ctx.fillRect(d.x, d.y, 3, 6 + d.a * 8);
      } else {
        ctx.drawImage(img, d.x - s, d.y - s, s * 2, s * 2);
      }
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  },

  // ---------- rendering ----------

  // ponytail: the static floor is rebuilt from vector paths every frame (14-26 % of canvas calls); prerender it into tiles once ?debug&bench p95 passes 4 ms on target hardware
  drawGround(ctx, v) {
    const pal = this.d.pal, S = this.size, t = this.t;
    ctx.fillStyle = pal.bg;
    ctx.fillRect(v.x0, v.y0, v.x1 - v.x0, v.y1 - v.y0);
    const gx0 = Math.max(0, v.x0), gy0 = Math.max(0, v.y0), gx1 = Math.min(S, v.x1), gy1 = Math.min(S, v.y1);
    if (gx1 <= gx0 || gy1 <= gy0) return;
    if (this.d.id !== 'abyss') {
      ctx.fillStyle = pal.ground;
      ctx.fillRect(gx0, gy0, gx1 - gx0, gy1 - gy0);
    }
    for (const d of this.decor) {
      if (d.x > v.x1 || d.y > v.y1 || d.x + d.w < v.x0 || d.y + d.h < v.y0) continue;
      this.drawDecor(ctx, d, t, v);
    }
    const gs = 100;
    ctx.strokeStyle = pal.grid;
    ctx.globalAlpha = this.d.id === 'abyss' ? 0.22 : 0.3;
    ctx.lineWidth = 1 / (Game.scale || 1);
    ctx.beginPath();
    for (let x = Math.ceil(gx0 / gs) * gs; x <= gx1; x += gs) { ctx.moveTo(x, gy0); ctx.lineTo(x, gy1); }
    for (let y = Math.ceil(gy0 / gs) * gs; y <= gy1; y += gs) { ctx.moveTo(gx0, y); ctx.lineTo(gx1, y); }
    ctx.stroke();
    ctx.globalAlpha = 1;

    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = pal.edge;
    ctx.globalAlpha = 0.18;
    ctx.lineWidth = 30;
    ctx.strokeRect(0, 0, S, S);
    ctx.globalAlpha = 0.8 + 0.2 * Math.sin(t * 3);
    ctx.lineWidth = 4;
    ctx.strokeRect(0, 0, S, S);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  },

  drawDecor(ctx, d, t, v) {
    const pal = this.d.pal;
    switch (d.kind) {
      case 'slab':
        ctx.fillStyle = pal.slab;
        ctx.fillRect(d.x, d.y, d.w, d.h);
        ctx.strokeStyle = 'rgba(140,160,255,0.07)';
        ctx.lineWidth = 2;
        ctx.strokeRect(d.x + 1, d.y + 1, d.w - 2, d.h - 2);
        break;
      case 'lane': {
        ctx.strokeStyle = pal.line;
        ctx.globalAlpha = 0.2;
        ctx.lineWidth = 4;
        ctx.setLineDash([46, 54]);
        ctx.beginPath();
        if (d.x1 === d.x2) {
          const ys = Math.max(v.y0, 0), ye = Math.min(v.y1, this.size);
          ctx.lineDashOffset = ys;
          ctx.moveTo(d.x1, ys);
          ctx.lineTo(d.x1, ye);
        } else {
          const xs = Math.max(v.x0, 0), xe = Math.min(v.x1, this.size);
          ctx.lineDashOffset = xs;
          ctx.moveTo(xs, d.y1);
          ctx.lineTo(xe, d.y1);
        }
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.lineDashOffset = 0;
        ctx.globalAlpha = 1;
        break;
      }
      case 'cross':
        ctx.fillStyle = '#d8e0ff';
        ctx.globalAlpha = 0.06;
        if (d.dir === 'h') for (let x = d.x; x < d.x + d.w - 8; x += 26) ctx.fillRect(x, d.y, 13, d.h);
        else for (let y = d.y; y < d.y + d.h - 8; y += 26) ctx.fillRect(d.x, y, d.w, 13);
        ctx.globalAlpha = 1;
        break;
      case 'puddle': {
        ctx.fillStyle = d.fill;
        ctx.beginPath();
        ctx.ellipse(d.cx, d.cy, d.rx, d.ry, 0, 0, TAU);
        ctx.fill();
        ctx.strokeStyle = d.stroke;
        ctx.lineWidth = 1.5;
        ctx.stroke();
        const rp = (t * 0.7 + d.seed * 10) % 1.8;
        if (rp < 1) {
          ctx.globalAlpha = (1 - rp) * 0.5;
          ctx.beginPath();
          ctx.ellipse(d.cx + (d.seed - 0.5) * d.rx, d.cy, rp * d.ry * 1.6 + 1, rp * d.ry * 0.8 + 1, 0, 0, TAU);
          ctx.stroke();
          ctx.globalAlpha = 1;
        }
        break;
      }
      case 'lampglow':
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = 0.5;
        ctx.drawImage(Glow.soft(d.color), d.x, d.y, d.w, d.h);
        ctx.globalAlpha = 1;
        ctx.globalCompositeOperation = 'source-over';
        break;
      case 'glyph': {
        ctx.strokeStyle = pal.edge2;
        ctx.globalAlpha = 0.16;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(d.cx, d.cy, d.r, 0, TAU);
        ctx.stroke();
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.arc(d.cx, d.cy, d.r * 0.78, t * 0.3, t * 0.3 + 1.2);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(d.cx, d.cy, d.r * 0.78, t * 0.3 + Math.PI, t * 0.3 + Math.PI + 1.2);
        ctx.stroke();
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(d.cx, d.cy, d.r * 0.5, -t * 0.5, -t * 0.5 + 4);
        ctx.stroke();
        ctx.beginPath();
        for (let k = 0; k < 24; k++) {
          const a = (k / 24) * TAU;
          ctx.moveTo(d.cx + Math.cos(a) * d.r * 1.05, d.cy + Math.sin(a) * d.r * 1.05);
          ctx.lineTo(d.cx + Math.cos(a) * d.r * 1.14, d.cy + Math.sin(a) * d.r * 1.14);
        }
        ctx.stroke();
        ctx.globalAlpha = 1;
        break;
      }
      case 'plate':
        ctx.fillStyle = pal.slab;
        ctx.fillRect(d.x, d.y, d.w, d.h);
        ctx.strokeStyle = 'rgba(255,170,90,0.07)';
        ctx.lineWidth = 2;
        ctx.strokeRect(d.x, d.y, d.w, d.h);
        ctx.fillStyle = 'rgba(255,190,120,0.12)';
        ctx.fillRect(d.x + 10, d.y + 10, 5, 5);
        ctx.fillRect(d.x + d.w - 15, d.y + 10, 5, 5);
        ctx.fillRect(d.x + 10, d.y + d.h - 15, 5, 5);
        ctx.fillRect(d.x + d.w - 15, d.y + d.h - 15, 5, 5);
        break;
      case 'stripes':
        ctx.strokeStyle = pal.line;
        ctx.globalAlpha = 0.2;
        ctx.lineWidth = 12;
        ctx.setLineDash([18, 18]);
        ctx.strokeRect(d.x + 6, d.y + 6, d.w - 12, d.h - 12);
        ctx.setLineDash([]);
        ctx.globalAlpha = 1;
        break;
      case 'conveyor': {
        ctx.fillStyle = '#0a0808';
        ctx.fillRect(d.x, d.y, d.w, d.h);
        ctx.strokeStyle = 'rgba(255,182,39,0.18)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        const off = (t * 60) % 40;
        if (d.vertical) {
          for (let y = d.y + off; y < d.y + d.h - 12; y += 40) {
            ctx.moveTo(d.x + 10, y); ctx.lineTo(d.x + d.w / 2, y + 12); ctx.lineTo(d.x + d.w - 10, y);
          }
        } else {
          for (let x = d.x + off; x < d.x + d.w - 12; x += 40) {
            ctx.moveTo(x, d.y + 10); ctx.lineTo(x + 12, d.y + d.h / 2); ctx.lineTo(x, d.y + d.h - 10);
          }
        }
        ctx.stroke();
        ctx.strokeStyle = 'rgba(255,255,255,0.07)';
        ctx.lineWidth = 2;
        ctx.strokeRect(d.x, d.y, d.w, d.h);
        break;
      }
      case 'vent': {
        ctx.fillStyle = '#060505';
        ctx.fillRect(d.x, d.y, d.w, d.h);
        ctx.strokeStyle = 'rgba(255,150,60,0.22)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let k = 1; k < 5; k++) {
          ctx.moveTo(d.x + 6, d.y + (k * d.h) / 5);
          ctx.lineTo(d.x + d.w - 6, d.y + (k * d.h) / 5);
        }
        ctx.stroke();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = 0.25 + 0.15 * Math.sin(t * 2 + d.seed * 9);
        ctx.drawImage(Glow.soft('#ff7a1a'), d.cx - 60, d.cy - 60, 120, 120);
        ctx.globalAlpha = 1;
        ctx.globalCompositeOperation = 'source-over';
        break;
      }
      case 'floor': {
        ctx.fillStyle = pal.slab;
        ctx.fillRect(d.x, d.y, d.w, d.h);
        ctx.strokeStyle = pal.grid;
        ctx.globalAlpha = 0.45;
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let x = d.x; x <= d.x + d.w; x += 61) { ctx.moveTo(x, d.y); ctx.lineTo(x, d.y + d.h); }
        for (let y = d.y; y <= d.y + d.h; y += 61) { ctx.moveTo(d.x, y); ctx.lineTo(d.x + d.w, y); }
        ctx.stroke();
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = pal.edge;
        for (let k = 0; k < 5; k++) {
          if (Math.sin(t * 1.6 + k * 1.7 + d.seed * 20) < 0.3) continue;
          ctx.globalAlpha = 0.05;
          const tx = Math.floor(hash01(d.seed, k) * Math.floor(d.w / 61)) * 61;
          const ty = Math.floor(hash01(d.seed, k + 9) * Math.floor(d.h / 61)) * 61;
          ctx.fillRect(d.x + tx, d.y + ty, 61, 61);
        }
        ctx.globalAlpha = 1;
        ctx.globalCompositeOperation = 'source-over';
        break;
      }
      case 'trench': {
        ctx.lineCap = 'butt';
        ctx.strokeStyle = '#020607';
        ctx.lineWidth = 20;
        ctx.beginPath();
        ctx.moveTo(d.x1, d.y1);
        ctx.lineTo(d.x2, d.y2);
        ctx.stroke();
        ctx.strokeStyle = pal.edge2;
        ctx.globalAlpha = 0.25;
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.globalAlpha = 1;
        const len = Math.hypot(d.x2 - d.x1, d.y2 - d.y1);
        const count = Math.floor(len / 170);
        ctx.globalCompositeOperation = 'lighter';
        const img = Glow.get(pal.edge);
        for (let k = 0; k < count; k++) {
          const s = (t * 240 + k * 170 + d.seed * 1000) % len;
          const px = d.x1 + ((d.x2 - d.x1) * s) / len, py = d.y1 + ((d.y2 - d.y1) * s) / len;
          if (px < v.x0 || px > v.x1 || py < v.y0 || py > v.y1) continue;
          ctx.drawImage(img, px - 9, py - 9, 18, 18);
        }
        ctx.globalCompositeOperation = 'source-over';
        break;
      }
      case 'glitch':
        if (Math.sin(t * 5 + d.seed * 40) > 0.2) {
          ctx.globalCompositeOperation = 'lighter';
          ctx.fillStyle = '#ff2e88';
          ctx.globalAlpha = 0.12;
          const f = Math.floor(t * 12);
          for (let k = 0; k < 7; k++) {
            ctx.fillRect(d.x + hash01(d.seed + f, k) * d.w * 0.8, d.y + hash01(d.seed + f, k + 20) * d.h, 20 + hash01(d.seed, k) * 90, 3 + hash01(d.seed + f, k + 40) * 10);
          }
          ctx.globalAlpha = 1;
          ctx.globalCompositeOperation = 'source-over';
        }
        break;
      case 'tile': {
        ctx.fillStyle = pal.slab;
        ctx.beginPath();
        ctx.moveTo(d.pts[0][0], d.pts[0][1]);
        for (let k = 1; k < d.pts.length; k++) ctx.lineTo(d.pts[k][0], d.pts[k][1]);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = pal.edge;
        ctx.globalAlpha = 0.22 + 0.12 * Math.sin(t * 1.5 + d.seed * 30);
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.globalAlpha = 1;
        break;
      }
      case 'rift': {
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = pal.edge2;
        ctx.globalAlpha = 0.3 + 0.25 * Math.sin(t * 3 + d.seed * 20);
        ctx.lineWidth = 4;
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(d.pts[0][0], d.pts[0][1]);
        for (let k = 1; k < d.pts.length; k++) ctx.lineTo(d.pts[k][0], d.pts[k][1]);
        ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.globalAlpha *= 0.6;
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.globalAlpha = 1;
        ctx.globalCompositeOperation = 'source-over';
        break;
      }
    }
  },

  visible(o, v) {
    if (o.kind === 'rect') return o.x < v.x1 && o.x + o.w > v.x0 && o.y < v.y1 && o.y + o.h > v.y0;
    return o.x + o.r > v.x0 && o.x - o.r < v.x1 && o.y + o.r > v.y0 && o.y - o.r < v.y1;
  },

  drawObstacles(ctx, v) {
    const t = this.t, pal = this.d.pal;
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.beginPath();
    for (const o of this.obstacles) {
      if (o.dead || !this.visible(o, v)) continue;
      if (o.kind === 'rect') ctx.rect(o.x + 12, o.y + 16, o.w, o.h);
      else { ctx.moveTo(o.x + 10 + o.r, o.y + 14); ctx.arc(o.x + 10, o.y + 14, o.r, 0, TAU); }
    }
    ctx.fill();
    for (const o of this.obstacles) {
      if (o.dead || !this.visible(o, v)) continue;
      switch (o.style) {
        case 'building': this.drawBuilding(ctx, o, t, pal); break;
        case 'car': this.drawCar(ctx, o); break;
        case 'lamp': this.drawLamp(ctx, o, t); break;
        case 'pillar': this.drawPillar(ctx, o, t); break;
        case 'machine': this.drawMachine(ctx, o, t, pal); break;
        case 'tank': this.drawTank(ctx, o, t, pal); break;
        case 'crate': this.drawCrate(ctx, o); break;
        case 'pipe': this.drawPipe(ctx, o, t, pal); break;
        case 'rack': this.drawRack(ctx, o, t, pal); break;
        case 'cooler': this.drawCooler(ctx, o, t, pal); break;
        case 'core': this.drawCore(ctx, o, t, pal); break;
        case 'monolith': this.drawMonolith(ctx, o, t, pal); break;
      }
    }
  },

  neonStroke(ctx, color, alpha, width) {
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = color;
    ctx.globalAlpha = alpha * 0.2;
    ctx.lineWidth = width * 5;
    ctx.stroke();
    ctx.globalAlpha = alpha;
    ctx.lineWidth = width;
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  },

  drawBuilding(ctx, o, t, pal) {
    ctx.fillStyle = pal.wall;
    ctx.fillRect(o.x, o.y, o.w, o.h);
    ctx.fillStyle = pal.roof;
    ctx.fillRect(o.x + 7, o.y + 7, o.w - 14, o.h - 14);
    ctx.strokeStyle = 'rgba(255,255,255,0.045)';
    ctx.lineWidth = 2;
    ctx.strokeRect(o.x + 20, o.y + 20, o.w - 40, o.h - 40);
    for (let i = 0; i < o.units; i++) {
      const ux = o.x + 30 + hash01(o.seed, i) * Math.max(0, o.w - 94);
      const uy = o.y + 30 + hash01(o.seed, i + 7) * Math.max(0, o.h - 86);
      ctx.fillStyle = '#1a1f38';
      ctx.fillRect(ux, uy, 34, 26);
      ctx.strokeStyle = 'rgba(130,150,220,0.16)';
      ctx.strokeRect(ux, uy, 34, 26);
      ctx.beginPath();
      ctx.arc(ux + 17, uy + 13, 8, t * 4 + i, t * 4 + i + 4.5);
      ctx.stroke();
    }
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < o.lights; i++) {
      const on = Math.sin(t * (0.6 + hash01(o.seed, i + 30)) + i * 3) > -0.4;
      if (!on) continue;
      const lx = o.x + 16 + hash01(o.seed, i + 50) * (o.w - 40);
      const ly = o.y + 16 + hash01(o.seed, i + 60) * (o.h - 36);
      ctx.fillStyle = hash01(o.seed, i + 70) > 0.5 ? o.neon : '#e8f0ff';
      ctx.globalAlpha = 0.28;
      ctx.fillRect(lx, ly, 10, 6);
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    const glitch = Math.sin(t * 13 + o.seed * 90) > 0.97 ? 0.25 : 1;
    const flick = (0.75 + 0.25 * Math.sin(t * 2.5 + o.seed * 40)) * glitch;
    ctx.beginPath();
    const x0 = o.x + 3, y0 = o.y + 3, x1 = o.x + o.w - 3, y1 = o.y + o.h - 3;
    if (o.sides >= 1) { ctx.moveTo(x0, y0); ctx.lineTo(x1, y0); }
    if (o.sides >= 2) { ctx.moveTo(x1, y0); ctx.lineTo(x1, y1); }
    if (o.sides >= 3) { ctx.moveTo(x1, y1); ctx.lineTo(x0, y1); }
    if (o.sides >= 4) { ctx.moveTo(x0, y1); ctx.lineTo(x0, y0); }
    this.neonStroke(ctx, o.neon, 0.85 * flick, 2.5);
  },

  drawCar(ctx, o) {
    ctx.fillStyle = '#121629';
    ctx.fillRect(o.x, o.y, o.w, o.h);
    ctx.fillStyle = '#20284a';
    ctx.fillRect(o.x + 5, o.y + o.h * 0.22, o.w - 10, o.h * 0.18);
    ctx.fillRect(o.x + 5, o.y + o.h * 0.68, o.w - 10, o.h * 0.12);
    ctx.strokeStyle = U.rgba(o.color, 0.35);
    ctx.lineWidth = 1.5;
    ctx.strokeRect(o.x + 1, o.y + 1, o.w - 2, o.h - 2);
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.8;
    const w = Glow.get('#fff6d8'), r = Glow.get('#ff2a55');
    ctx.drawImage(w, o.x + 2, o.y - 6, 14, 14);
    ctx.drawImage(w, o.x + o.w - 16, o.y - 6, 14, 14);
    ctx.drawImage(r, o.x + 2, o.y + o.h - 8, 12, 12);
    ctx.drawImage(r, o.x + o.w - 14, o.y + o.h - 8, 12, 12);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  },

  drawLamp(ctx, o, t) {
    ctx.fillStyle = '#1b2038';
    ctx.beginPath();
    ctx.arc(o.x, o.y, o.r, 0, TAU);
    ctx.fill();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.9;
    ctx.drawImage(Glow.get('#dfe8ff'), o.x - 14, o.y - 14, 28, 28);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  },

  drawPillar(ctx, o, t) {
    ctx.fillStyle = '#0d1126';
    ctx.beginPath();
    ctx.arc(o.x, o.y, o.r, 0, TAU);
    ctx.fill();
    this.neonStroke(ctx, o.color, 0.8, 2);
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = o.color;
    ctx.globalAlpha = 0.6;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(o.x, o.y, o.r * 0.55, t * 2 + o.seed * 9, t * 2 + o.seed * 9 + 3.6);
    ctx.stroke();
    ctx.globalAlpha = 0.35 + 0.2 * Math.sin(t * 3 + o.seed * 10);
    ctx.drawImage(Glow.get(o.color), o.x - o.r, o.y - o.r, o.r * 2, o.r * 2);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  },

  drawMachine(ctx, o, t, pal) {
    ctx.fillStyle = '#1a1512';
    ctx.fillRect(o.x, o.y, o.w, o.h);
    ctx.fillStyle = '#231c17';
    ctx.fillRect(o.x + 10, o.y + 10, o.w - 20, o.h - 20);
    ctx.strokeStyle = 'rgba(255,160,60,0.14)';
    ctx.lineWidth = 2;
    ctx.strokeRect(o.x + 10, o.y + 10, o.w * 0.45, o.h - 20);
    const fr = Math.min(o.w, o.h) * 0.2;
    const fx = o.x + o.w * 0.72, fy = o.y + o.h * 0.5;
    ctx.fillStyle = '#0c0a08';
    ctx.beginPath();
    ctx.arc(fx, fy, fr, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,190,120,0.25)';
    ctx.beginPath();
    for (let k = 0; k < 4; k++) {
      const a = t * 5 + (k * TAU) / 4;
      ctx.moveTo(fx, fy);
      ctx.lineTo(fx + Math.cos(a) * fr * 0.9, fy + Math.sin(a) * fr * 0.9);
    }
    ctx.stroke();
    ctx.globalCompositeOperation = 'lighter';
    const blink = Math.sin(t * 4 + o.seed * 20) > 0;
    ctx.drawImage(Glow.get(blink ? '#ff3b3b' : '#5dff9a'), o.x + 18, o.y + 18, 16, 16);
    ctx.drawImage(Glow.get(pal.edge2), o.x + 38, o.y + 18, 14, 14);
    ctx.globalCompositeOperation = 'source-over';
    ctx.beginPath();
    ctx.rect(o.x + 2, o.y + 2, o.w - 4, o.h - 4);
    this.neonStroke(ctx, pal.edge, 0.45, 2);
  },

  drawTank(ctx, o, t, pal) {
    ctx.fillStyle = '#1c1714';
    ctx.beginPath();
    ctx.arc(o.x, o.y, o.r, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,140,40,0.16)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(o.x, o.y, o.r * 0.7, 0, TAU);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(o.x, o.y, o.r * 0.38, 0, TAU);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(o.x, o.y, o.r - 2, 0, TAU);
    this.neonStroke(ctx, pal.edge, 0.5 + 0.2 * Math.sin(t * 2 + o.seed * 10), 2);
  },

  drawCrate(ctx, o) {
    ctx.fillStyle = '#231a12';
    ctx.fillRect(o.x, o.y, o.w, o.h);
    ctx.strokeStyle = '#5c3f1c';
    ctx.lineWidth = 2;
    ctx.strokeRect(o.x + 2, o.y + 2, o.w - 4, o.h - 4);
    ctx.beginPath();
    ctx.moveTo(o.x + 4, o.y + 4);
    ctx.lineTo(o.x + o.w - 4, o.y + o.h - 4);
    ctx.moveTo(o.x + o.w - 4, o.y + 4);
    ctx.lineTo(o.x + 4, o.y + o.h - 4);
    ctx.stroke();
  },

  drawPipe(ctx, o, t, pal) {
    ctx.fillStyle = '#2a2420';
    ctx.fillRect(o.x, o.y, o.w, o.h);
    ctx.fillStyle = 'rgba(255,255,255,0.07)';
    if (o.vertical) ctx.fillRect(o.x + o.w * 0.3, o.y, 3, o.h);
    else ctx.fillRect(o.x, o.y + o.h * 0.3, o.w, 3);
    ctx.fillStyle = '#16120f';
    const L = o.vertical ? o.h : o.w;
    for (let s = 40; s < L - 10; s += 90) {
      if (o.vertical) ctx.fillRect(o.x - 3, o.y + s, o.w + 6, 10);
      else ctx.fillRect(o.x + s, o.y - 3, 10, o.h + 6);
    }
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = pal.edge;
    ctx.globalAlpha = 0.14 + 0.08 * Math.sin(t * 2 + o.seed * 10);
    if (o.vertical) ctx.fillRect(o.x + o.w * 0.6, o.y, 2, o.h);
    else ctx.fillRect(o.x, o.y + o.h * 0.6, o.w, 2);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  },

  drawRack(ctx, o, t, pal) {
    ctx.fillStyle = '#06171a';
    ctx.fillRect(o.x, o.y, o.w, o.h);
    ctx.fillStyle = '#0b2226';
    ctx.fillRect(o.x + 5, o.y + 5, o.w - 10, o.h - 10);
    const L = o.vertical ? o.h : o.w;
    const step = 16;
    const f = Math.floor(t * 5);
    for (let s = 12, i = 0; s < L - 10; s += step, i++) {
      for (let lane = 0; lane < 2; lane++) {
        const on = hash01(o.seed + ((f + i * 3 + lane) % 13), i + lane * 50) > 0.45;
        if (!on) continue;
        ctx.fillStyle = (i + lane) % 5 === 0 ? '#ff2e88' : lane ? pal.edge2 : pal.edge;
        if (o.vertical) ctx.fillRect(o.x + 14 + lane * 22, o.y + s, 6, 3);
        else ctx.fillRect(o.x + s, o.y + 14 + lane * 22, 3, 6);
      }
    }
    ctx.beginPath();
    ctx.rect(o.x + 1, o.y + 1, o.w - 2, o.h - 2);
    this.neonStroke(ctx, pal.edge2, 0.4, 1.5);
  },

  drawCooler(ctx, o, t, pal) {
    ctx.fillStyle = '#081a1c';
    ctx.fillRect(o.x, o.y, o.w, o.h);
    const cx = o.x + o.w / 2, cy = o.y + o.h / 2, r = o.w * 0.34;
    ctx.fillStyle = '#031012';
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = U.rgba(pal.edge, 0.35);
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let k = 0; k < 3; k++) {
      const a = t * 7 + (k * TAU) / 3;
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(a) * r * 0.9, cy + Math.sin(a) * r * 0.9);
    }
    ctx.stroke();
    ctx.beginPath();
    ctx.rect(o.x + 1, o.y + 1, o.w - 2, o.h - 2);
    this.neonStroke(ctx, pal.edge, 0.35, 1.5);
  },

  drawCore(ctx, o, t, pal) {
    ctx.fillStyle = '#051416';
    ctx.beginPath();
    ctx.arc(o.x, o.y, o.r, 0, TAU);
    ctx.fill();
    ctx.globalCompositeOperation = 'lighter';
    const pulse = 0.5 + 0.5 * Math.sin(t * 2.4 + o.seed * 10);
    ctx.globalAlpha = 0.35 + pulse * 0.35;
    ctx.drawImage(Glow.get(pal.edge), o.x - o.r * 1.1, o.y - o.r * 1.1, o.r * 2.2, o.r * 2.2);
    ctx.globalAlpha = 0.7;
    ctx.strokeStyle = pal.edge2;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(o.x, o.y, o.r * 0.7, -t, -t + 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    ctx.beginPath();
    ctx.arc(o.x, o.y, o.r - 1, 0, TAU);
    this.neonStroke(ctx, pal.edge, 0.6, 2);
  },

  drawMonolith(ctx, o, t, pal) {
    ctx.fillStyle = '#0b0212';
    ctx.beginPath();
    ctx.moveTo(o.pts[0][0], o.pts[0][1]);
    for (let k = 1; k < o.pts.length; k++) ctx.lineTo(o.pts[k][0], o.pts[k][1]);
    ctx.closePath();
    ctx.fill();
    this.neonStroke(ctx, pal.edge, 0.55 + 0.25 * Math.sin(t * 1.8 + o.seed * 30), 2);
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = pal.edge2;
    ctx.globalAlpha = 0.3 + 0.3 * Math.sin(t * 4 + o.seed * 50);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(o.pts[0][0] * 0.5 + o.x * 0.5, o.pts[0][1] * 0.5 + o.y * 0.5);
    ctx.lineTo(o.x, o.y);
    ctx.lineTo(o.pts[2][0] * 0.6 + o.x * 0.4, o.pts[2][1] * 0.6 + o.y * 0.4);
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  },

  // ---------- screen overlays and menu scene ----------

  buildOverlays() {
    const v = document.createElement('canvas');
    v.width = 400;
    v.height = 225;
    const g = v.getContext('2d');
    const grad = g.createRadialGradient(200, 112, 70, 200, 112, 250);
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(0.6, 'rgba(0,0,0,0.25)');
    grad.addColorStop(1, 'rgba(0,0,0,0.78)');
    g.fillStyle = grad;
    g.fillRect(0, 0, 400, 225);
    this.vignette = v;

    const h = document.createElement('canvas');
    h.width = 400;
    h.height = 225;
    const hg = h.getContext('2d');
    const hgrad = hg.createRadialGradient(200, 112, 80, 200, 112, 240);
    hgrad.addColorStop(0, 'rgba(255,0,40,0)');
    hgrad.addColorStop(1, 'rgba(255,0,40,0.75)');
    hg.fillStyle = hgrad;
    hg.fillRect(0, 0, 400, 225);
    this.hurtVignette = h;

    const s = document.createElement('canvas');
    s.width = 4;
    s.height = 4;
    const sg = s.getContext('2d');
    sg.fillStyle = 'rgba(0,0,0,0.22)';
    sg.fillRect(0, 0, 4, 1);
    this.scanCanvas = s;
  },

  // ponytail: the three menu skyline canvases (~10 MB) stay allocated during runs; free them on startRun if memory on phones matters
  buildMenuLayers() {
    this.menuLayers = [];
    const specs = [
      { color: '#070a1c', minH: 140, maxH: 320, winA: 0.25, speed: 5 },
      { color: '#0a0d24', minH: 180, maxH: 420, winA: 0.4, speed: 12 },
      { color: '#0e122d', minH: 220, maxH: 520, winA: 0.55, speed: 24 },
    ];
    const neon = ['#ff2e88', '#29e7ff', '#b84dff', '#ffcf3a'];
    const H = 560;
    for (const sp of specs) {
      const cv = document.createElement('canvas');
      cv.width = BASE_VIEW_W;
      cv.height = H;
      const g = cv.getContext('2d');
      let x = 0;
      while (x < BASE_VIEW_W) {
        const w = U.rand(50, 140), h = U.rand(sp.minH, sp.maxH);
        const seed = Math.random() * 1e6;
        const drawB = (bx) => {
          const r = makeRng(seed);
          g.fillStyle = sp.color;
          g.fillRect(bx, H - h, w, h);
          for (let wy = H - h + 14; wy < H - 12; wy += 16) {
            for (let wx = bx + 8; wx < bx + w - 8; wx += 12) {
              if (r.next() < 0.17) {
                g.fillStyle = U.rgba(neon[Math.floor(r.next() * neon.length)], sp.winA * (0.3 + r.next() * 0.7));
                g.fillRect(wx, wy, 5, 7);
              }
            }
          }
          if (r.next() < 0.3) {
            g.fillStyle = sp.color;
            g.fillRect(bx + w * 0.5, H - h - 34, 3, 34);
          }
          if (r.next() < 0.4) {
            const c = neon[Math.floor(r.next() * neon.length)];
            g.shadowColor = c;
            g.shadowBlur = 14;
            g.fillStyle = c;
            g.globalAlpha = sp.winA + 0.2;
            g.fillRect(bx + (r.next() < 0.5 ? 4 : w - 8), H - h + 20, 4, 40 + r.next() * h * 0.4);
            g.globalAlpha = 1;
            g.shadowBlur = 0;
          }
        };
        drawB(x);
        if (x + w > BASE_VIEW_W) drawB(x - BASE_VIEW_W);
        x += w + U.rand(4, 26);
      }
      this.menuLayers.push({ canvas: cv, speed: sp.speed });
    }
  },

  drawMenu(ctx, t) {
    if (!this.skyGrad) {
      this.skyGrad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
      this.skyGrad.addColorStop(0, '#06021a');
      this.skyGrad.addColorStop(0.55, '#150830');
      this.skyGrad.addColorStop(1, '#02030a');
      this.fogGrad = ctx.createLinearGradient(0, VIEW_H - 320, 0, VIEW_H);
      this.fogGrad.addColorStop(0, 'rgba(40,10,70,0)');
      this.fogGrad.addColorStop(1, 'rgba(60,15,90,0.55)');
    }
    ctx.fillStyle = this.skyGrad;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    const cx = 1150, cy = 300;
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.55;
    ctx.drawImage(Glow.soft('#b84dff'), cx - 420, cy - 420, 840, 840);
    for (let i = 0; i < 7; i++) {
      const r = 50 + i * 36 + Math.sin(t * 0.8 + i) * 6;
      const a0 = t * (0.22 + i * 0.07) * (i % 2 ? -1 : 1);
      ctx.strokeStyle = i % 2 ? '#ff2e88' : '#29e7ff';
      ctx.globalAlpha = 0.14 + 0.06 * Math.sin(t * 2 + i);
      ctx.lineWidth = 2 + (6 - i) * 0.6;
      ctx.beginPath();
      ctx.arc(cx, cy, r, a0, a0 + TAU * 0.62);
      ctx.stroke();
    }
    ctx.globalAlpha = 0.85 + 0.15 * Math.sin(t * 3);
    ctx.drawImage(Glow.get('#ffffff'), cx - 34, cy - 34, 68, 68);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';

    for (let i = 0; i < this.menuLayers.length; i++) {
      const L = this.menuLayers[i];
      const w = L.canvas.width;
      const off = (t * L.speed) % w;
      const y = VIEW_H - 560 + i * 45;
      for (let x = -off; x < VIEW_W; x += w) ctx.drawImage(L.canvas, x, y);
    }
    ctx.fillStyle = this.fogGrad;
    ctx.fillRect(0, VIEW_H - 320, VIEW_W, 320);
    if (this.flashA > 0) {
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = '#8f6bff';
      ctx.globalAlpha = this.flashA * 0.18;
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
    }
  },

  updateMenu(dt) {
    this.t += dt;
    this.updateWeather(dt);
    if (Math.random() < dt * 0.12) this.flashA = 0.9;
    this.flashA = Math.max(0, this.flashA - dt * 2.5);
  },
};
