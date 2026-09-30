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

// every district has its own environment incident, three times per district (Game.runIncident)
const INCIDENTS = { streets: 'convoy', factory: 'crane', sublevel: 'train', datacenter: 'purge', spire: 'storm', abyss: 'rift' };
for (const d of DISTRICTS) {
  if (!Object.hasOwn(INCIDENTS, d.id)) continue;
  for (const t of [100, 205, 290]) d.events.push({ t, kind: 'incident', id: INCIDENTS[d.id] });
  d.events.sort((a, b) => a.t - b.t);
}

// floor pixels per chunk; the floor atlas holds the screen plus a ring of one chunk on every side
const FLOOR_PC = 192;
// the floor is painted at no more than this many floor pixels per world unit and scaled up on screen: on a 4k
// canvas (scale 2.4) a full-resolution floor cost ~4x the chunk paints and the dark ground does not look sharper
const FLOOR_MAX_S = 1.5;
// time a frame may spend filling the ring ahead of the camera, so a dash lands on floor that is already painted
const FLOOR_PREPAINT_MS = 1;

// how far each decor kind paints beyond its box (curbs, glows, edge lines), so every chunk it touches draws it
const DECOR_PAD = { slab: 10, lane: 92, cross: 4, puddle: 6, lampglow: 2, glyph: 44, plate: 8, stripes: 4, conveyor: 12, vent: 40, floor: 4, trench: 20, glitch: 20, tile: 32, rift: 26 };

// how tall an obstacle stands, which sets the length of its cast shadow; buildings roll their own
const OBSTACLE_HEIGHT = { car: 9, lamp: 34, pillar: 26, machine: 18, tank: 26, crate: 11, pipe: 8, rack: 20, cooler: 14, core: 16, monolith: 30 };

const MAT_FACTORY = { body: '#1a1512', top: '#231c17', hi: 'rgba(255,200,150,0.1)', line: 'rgba(255,160,60,0.16)', crate: '#2a1d12', crateEdge: '#5c3f1c', pipe: '#2a2420', pipeDark: '#16120f', tank: '#1c1714', ring: 'rgba(255,140,40,0.16)', sheen: '#ffd0a0', blade: 'rgba(255,190,120,0.3)' };

// per district surface look: grain texture, stains and cracks from a hash per cell, grid strength, materials
const WORLD_LOOK = {
  streets: { grid: 0.1, grainA: 0.6, grainLo: '#000000', grainHi: '#8c9cff', stains: 0.3, stain: '#000000', stainA: 0.32, cracks: 0.38, mat: MAT_FACTORY },
  factory: { grid: 0.12, grainA: 0.55, grainLo: '#000000', grainHi: '#ffb070', stains: 0.35, stain: '#000000', stainA: 0.35, cracks: 0.12, mat: MAT_FACTORY },
  sublevel: {
    grid: 0.12, grainA: 0.55, grainLo: '#000000', grainHi: '#7fd8ff', stains: 0.3, stain: '#000000', stainA: 0.3, cracks: 0.3,
    mat: { body: '#0f1b22', top: '#152530', hi: 'rgba(160,230,255,0.1)', line: 'rgba(61,214,255,0.16)', crate: '#10222a', crateEdge: '#2a4a54', pipe: '#1a2a30', pipeDark: '#0b1519', tank: '#0f1d24', ring: 'rgba(61,214,255,0.16)', sheen: '#a0e8ff', blade: 'rgba(160,230,255,0.28)' },
  },
  datacenter: { grid: 0.16, grainA: 0.4, grainLo: '#000000', grainHi: '#7fffe0', stains: 0.08, stain: '#000000', stainA: 0.25, cracks: 0, mat: MAT_FACTORY },
  spire: {
    grid: 0.12, grainA: 0.5, grainLo: '#000000', grainHi: '#ffb0f0', stains: 0.2, stain: '#000000', stainA: 0.3, cracks: 0.14,
    mat: { body: '#1a1020', top: '#24152e', hi: 'rgba(255,190,255,0.1)', line: 'rgba(255,90,216,0.16)', crate: '#20142a', crateEdge: '#4a2c56', pipe: '#261a2e', pipeDark: '#140c18', tank: '#1d1226', ring: 'rgba(255,90,216,0.16)', sheen: '#ffc0f0', blade: 'rgba(255,190,255,0.28)' },
  },
  abyss: { grid: 0.12, grainA: 0, grainLo: '#000000', grainHi: '#b84dff', stains: 0, stain: '#000000', stainA: 0, cracks: 0, mat: MAT_FACTORY },
};

// stroke letters for neon signs as segments in a unit box; invented, so no sign needs a translation
const SIGN_GLYPHS = [
  [0, 0, 1, 0, 0.5, 0, 0.5, 1],
  [0, 0, 1, 0, 1, 0, 1, 1, 1, 1, 0, 1, 0, 1, 0, 0],
  [0, 0.2, 1, 0.2, 0.5, 0.2, 0.5, 1, 0, 0.6, 1, 0.6],
  [0.2, 0, 0.2, 1, 0.2, 0.5, 1, 0.5],
  [0, 0, 1, 0, 1, 0, 1, 1, 0, 1, 1, 1],
  [0.8, 0, 0.2, 1, 0.3, 0.2, 0.9, 0.6],
  [0, 0.15, 1, 0.15, 0, 0.5, 1, 0.5, 0, 0.85, 1, 0.85],
  [0.5, 0, 0.5, 1, 0, 0.4, 1, 0.4],
  [0, 0, 0, 1, 0, 1, 1, 1, 0, 0.5, 0.8, 0.3],
  [0.3, 0, 0.3, 0.7, 0.8, 0, 0.8, 1, 0.8, 1, 0.5, 0.8],
  [0, 0, 1, 0, 0, 1, 1, 1, 0.5, 0, 0.5, 1],
  [0.2, 0.1, 0.4, 0.4, 0.8, 0.1, 0.4, 1],
  [0, 0.3, 1, 0.3, 0.2, 0.65, 0.8, 0.65, 0.5, 0, 0.5, 1],
  [0, 0, 1, 0, 1, 0, 0.3, 1, 0.55, 0.5, 1, 1],
];

// the colour inside an 'rgba(r,g,b,a)' string as hex
function rgbaHex(s) {
  const m = /(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/.exec(s || '');
  if (!m) return '#3dd6ff';
  return '#' + ((1 << 24) | (Number(m[1]) << 16) | (Number(m[2]) << 8) | Number(m[3])).toString(16).slice(1);
}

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
  // floor cache and cosmetic dressing
  floor: null,
  floorGen: 0,
  sprites: new Map(),
  patterns: new Map(),
  signCache: new Map(),
  detail: [],
  fxGround: [],
  emitters: [],
  nebula: [],
  look: null,
  lum: 1,
  hs: 0,
  fxRng: null,
  dripFx: 0,
  cx0: 0,
  cy0: 0,
  cx1: 0,
  cy1: 0,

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
    this.dress(seed, index);
    this.initWeather(this.d.weather);
    this.releaseMenu();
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

  // ---------- cosmetic dressing (generate time, own rng so layouts and gameplay randomness stay untouched) ----------

  dress(seed, index) {
    const r = makeRng(((seed | 0) ^ 0x2545f491) + index * 7919);
    const id = this.d.id;
    this.look = WORLD_LOOK[id] || WORLD_LOOK.streets;
    this.hs = hash01((seed % 9973) + 1, index + 3) * 100;
    this.detail = [];
    this.fxGround = [];
    this.emitters = [];
    this.nebula = [];
    this.fxRng = makeRng(((seed | 0) ^ 0x68e31da4) >>> 0);
    this.patterns.clear();
    this.signCache.clear();
    for (const d of this.decor) {
      const p = DECOR_PAD[d.kind] || 8;
      d.bx0 = d.x - p; d.by0 = d.y - p; d.bx1 = d.x + d.w + p; d.by1 = d.y + d.h + p;
      if (d.kind === 'puddle') d.col = rgbaHex(d.stroke);
    }
    for (const o of this.obstacles) this.dressObstacle(r, o);
    if (id === 'streets') this.dressStreets(r);
    else if (id === 'factory') this.dressFactory(r);
    else if (id === 'sublevel') this.dressSublevel(r);
    else if (id === 'datacenter') this.dressData(r);
    else if (id === 'spire') this.dressSpire(r);
    else this.dressAbyss(r);
    for (const d of this.detail) {
      const p = d.pad || 6;
      d.bx0 = d.x - p; d.by0 = d.y - p; d.bx1 = d.x + d.w + p; d.by1 = d.y + d.h + p;
    }
    for (const d of this.decor) {
      const k = d.kind;
      if (k === 'glyph' || k === 'conveyor' || k === 'vent' || k === 'floor' || k === 'trench' || k === 'glitch' || k === 'rift') this.fxGround.push(d);
      else if (k === 'puddle' && (id === 'streets' || d.seed < 0.35)) this.fxGround.push(d);
      else if (k === 'tile' && d.seed < 0.3) this.fxGround.push(d);
    }
    this.floorGen++;
  },

  addDetail(kind, x, y, w, h, extra) {
    const o = Object.assign({ kind, x, y, w, h, seed: 0 }, extra || {});
    this.detail.push(o);
    return o;
  },

  // height drives the cast shadow; per style extras are drawn from the dressing rng
  dressObstacle(r, o) {
    const st = o.style;
    const tall = OBSTACLE_HEIGHT[st] || 14;
    const hgt = st === 'building' ? r.range(22, 46) : tall * r.range(0.85, 1.15);
    o.sx = hgt * 0.55;
    o.sy = hgt * 0.75;
    o.fx = false;
    if (st === 'building') this.dressBuilding(r, o);
    else if (st === 'car') {
      o.dir = r.chance(0.5) ? 1 : -1;
      o.body = U.mix(o.color, '#080a16', 0.8);
      o.roof = U.mix(o.body, '#ffffff', 0.06);
      o.beam = r.chance(0.22);
      o.hazard = r.chance(0.1);
    } else if (st === 'lamp') {
      const cell = 760, c = this.size / 2;
      const bx = c + Math.round((o.x - c) / cell) * cell, by = c + Math.round((o.y - c) / cell) * cell;
      const a = Math.atan2(o.y - by, o.x - bx);
      o.ax = Math.cos(a); o.ay = Math.sin(a);
      o.flicker = r.chance(0.18);
    } else if (st === 'tank') o.pulse = r.chance(0.55);
    else if (st === 'machine') { o.stacks = r.int(1, 3); o.panel = r.chance(0.6); }
    else if (st === 'crate') { o.kindC = r.int(0, 2); }
    else if (st === 'pipe') { o.valve = r.chance(0.5) ? r.range(0.2, 0.8) : -1; }
    const pad = 70 + Math.max(o.sx, o.sy) * 1.6;
    const b = this.bounds(o);
    o.bx0 = b.x0 - pad; o.by0 = b.y0 - pad; o.bx1 = b.x1 + pad; o.by1 = b.y1 + pad;
  },

  // roof features sit in a shuffled grid of slots, so they never overlap and every roof reads differently
  dressBuilding(r, o) {
    const spire = this.d.id === 'spire';
    const feat = [];
    const slot = 78, ix = o.x + 22, iy = o.y + 22, iw = o.w - 44, ih = o.h - 44;
    const nx = Math.max(1, Math.floor(iw / slot)), ny = Math.max(1, Math.floor(ih / slot));
    const sw = iw / nx, sh = ih / ny;
    const slots = [];
    for (let gy = 0; gy < ny; gy++) for (let gx = 0; gx < nx; gx++) slots.push([ix + gx * sw, iy + gy * sh]);
    for (let i = slots.length - 1; i > 0; i--) { const j = Math.floor(r.next() * (i + 1)); const t = slots[i]; slots[i] = slots[j]; slots[j] = t; }
    let si = 0;
    const take = () => (si < slots.length ? slots[si++] : null);
    const pad = o.w > 250 && o.h > 250 && r.chance(spire ? 0.5 : 0.25);
    if (pad) {
      const pr = Math.min(o.w, o.h) * 0.26;
      feat.push({ k: 'pad', x: o.x + o.w / 2, y: o.y + o.h / 2, r: pr });
      // drop the slots under the pad
      for (let i = slots.length - 1; i >= 0; i--) {
        const s = slots[i];
        if (Math.abs(s[0] + sw / 2 - (o.x + o.w / 2)) < pr + sw / 2 && Math.abs(s[1] + sh / 2 - (o.y + o.h / 2)) < pr + sh / 2) slots.splice(i, 1);
      }
    }
    for (let i = 0; i < o.units; i++) {
      const s = take(); if (!s) break;
      feat.push({ k: 'ac', x: s[0] + r.range(0, Math.max(0, sw - 38)), y: s[1] + r.range(0, Math.max(0, sh - 30)), a: r.range(0, TAU) });
    }
    const sky = r.int(1, 2);
    for (let i = 0; i < sky; i++) {
      const s = take(); if (!s) break;
      const w = Math.min(sw - 8, r.range(38, 70)), h = Math.min(sh - 8, r.range(24, 44));
      feat.push({ k: 'sky', x: s[0] + r.range(0, Math.max(0, sw - w)), y: s[1] + r.range(0, Math.max(0, sh - h)), w, h, col: r.chance(0.55) ? '#ffcf8a' : r.pick(['#8fd8ff', '#ff9ad8', '#b8a0ff']), blink: r.chance(0.35) });
    }
    if (r.chance(0.5)) { const s = take(); if (s) feat.push({ k: 'water', x: s[0] + sw / 2, y: s[1] + sh / 2, r: Math.min(sw, sh) * r.range(0.22, 0.32) }); }
    if (r.chance(0.55)) { const s = take(); if (s) feat.push({ k: 'hut', x: s[0] + 4, y: s[1] + 4, w: Math.min(sw - 8, r.range(34, 52)), h: Math.min(sh - 8, r.range(26, 40)), side: r.int(0, 3) }); }
    if (r.chance(spire ? 0.8 : 0.4)) { const s = take(); if (s) feat.push({ k: 'dish', x: s[0] + sw / 2, y: s[1] + sh / 2, r: r.range(10, 17), a: r.range(0, TAU) }); }
    for (let i = r.int(0, 3); i > 0; i--) { const s = take(); if (s) feat.push({ k: 'vent', x: s[0] + r.range(8, sw - 8), y: s[1] + r.range(8, sh - 8) }); }
    o.feat = feat;
    o.pw = r.range(56, 96);
    o.unstable = r.chance(0.3);
    // aviation lights on roof corners, a small blinking square each
    o.blink = r.chance(spire ? 0.8 : 0.35) ? r.range(0, 10) : -1;
    // neon sign on the roof edge
    o.sign = null;
    if (r.chance(spire ? 0.35 : 0.62) && o.w > 90 && o.h > 70) {
      const vert = o.h > o.w * 1.3 ? true : o.w > o.h * 1.3 ? false : r.chance(0.35);
      const n = Math.max(2, Math.min(7, Math.floor(((vert ? o.h : o.w) - 60) / 20)));
      const cnt = r.int(2, n);
      const glyphs = [];
      for (let i = 0; i < cnt; i++) glyphs.push(r.int(0, SIGN_GLYPHS.length - 1));
      const len = cnt * 19 + 10, th = 26;
      const edge = r.chance(0.5);
      const sx = vert ? (edge ? o.x + 10 : o.x + o.w - 10 - th) : o.x + r.range(18, Math.max(18, o.w - len - 18));
      const sy = vert ? o.y + r.range(18, Math.max(18, o.h - len - 18)) : (edge ? o.y + 10 : o.y + o.h - 10 - th);
      o.sign = { x: sx, y: sy, w: vert ? th : len, h: vert ? len : th, vert, glyphs, col: r.chance(0.7) ? o.neon : r.pick(['#ff2e88', '#29e7ff', '#ffcf3a', '#b84dff', '#5dff9a']), broken: r.chance(0.2) ? r.int(0, cnt - 1) : -1, flick: r.chance(0.45) };
    }
  },

  dressStreets(r) {
    const S = this.size, c = S / 2, cell = 760, block = 540;
    const n = Math.ceil(c / cell) + 1;
    // slabs learn what stands on them, so parking lots get asphalt and bays, plazas get radial paving
    for (const d of this.decor) {
      if (d.kind !== 'slab') continue;
      let cars = 0, pillars = 0, blds = 0;
      for (const o of this.obstacles) {
        if (o.x < d.x || o.y < d.y || o.x > d.x + d.w || o.y > d.y + d.h) continue;
        if (o.style === 'car') cars++;
        else if (o.style === 'pillar') pillars++;
        else if (o.style === 'building') blds++;
      }
      d.sub = cars ? 'park' : blds ? 'bldg' : 'plaza';
    }
    // manholes and drains on the asphalt, some breathing steam
    for (let k = -n; k < n; k++) {
      const s = c + (k + 0.5) * cell;
      if (s <= 0 || s >= S) continue;
      for (let j = -n; j <= n; j++) {
        const b = c + j * cell;
        if (b < 60 || b > S - 60) continue;
        for (let v = 0; v < 2; v++) {
          if (!r.chance(0.42)) continue;
          const off = r.range(-60, 60), along = b + r.range(-200, 200);
          const x = v ? along : s + off, y = v ? s + off : along;
          const steam = r.chance(0.35);
          this.addDetail('manhole', x - 16, y - 16, 32, 32, { cx: x, cy: y, seed: r.next() });
          if (steam) this.vents.push({ x, y, t: r.next() * 2, steam: true });
        }
        // curb drains along both sides of the street
        for (let side = -1; side <= 1; side += 2) {
          if (!r.chance(0.5)) continue;
          const along = b + r.range(-220, 220);
          if (r.chance(0.5)) this.addDetail('drain', s + side * 84 - 7, along - 16, 14, 32, { vert: true });
          else this.addDetail('drain', along - 16, s + side * 84 - 7, 32, 14, { vert: false });
        }
      }
    }
    // litter drifts against the curbs
    for (let i = 0; i < 70; i++) {
      const k = r.int(-n, n - 1), s = c + (k + 0.5) * cell;
      if (s <= 0 || s >= S) continue;
      const along = r.range(80, S - 80), side = r.chance(0.5) ? -1 : 1, vert = r.chance(0.5);
      const off = side * r.range(62, 86);
      const x = vert ? s + off : along, y = vert ? along : s + off;
      this.addDetail('trash', x - 14, y - 14, 28, 28, { seed: r.next() });
    }
  },

  dressFactory(r) {
    const S = this.size, cell = 620;
    const n = Math.floor(S / cell), off = (S - n * cell) / 2;
    // service channels in the seams between floor plates: pipes, cables and glowing grates
    for (let k = 0; k <= n; k++) {
      const p = off + k * cell;
      this.addDetail('gap', p - 16, 0, 32, S, { vert: true, p, seed: r.next() });
      this.addDetail('gap', 0, p - 16, S, 32, { vert: false, p, seed: r.next() });
    }
    // overhead work lights leave warm pools on the floor
    for (let i = 0; i < 30; i++) {
      const x = r.range(150, S - 150), y = r.range(150, S - 150), rr = r.range(170, 290);
      this.addDetail('pool', x - rr, y - rr, rr * 2, rr * 2, { cx: x, cy: y, r: rr, col: r.chance(0.7) ? '#ff9a3c' : '#ffd8a0', a: r.range(0.1, 0.17) });
    }
    // floor markings on plates: walkway lanes and stencils
    for (const d of this.decor) {
      if (d.kind !== 'plate') continue;
      d.mark = r.int(0, 3);
      d.code = String.fromCharCode(65 + r.int(0, 7)) + '-' + (r.int(1, 29) < 10 ? '0' : '') + r.int(1, 29);
    }
    for (const o of this.obstacles) {
      if (o.style === 'machine') this.emitters.push({ x: o.x + o.w * r.range(0.2, 0.8), y: o.y + o.h, t: r.range(0, 4), k: 'spark' });
    }
  },

  dressSublevel(r) {
    const S = this.size;
    for (const d of this.decor) if (d.kind === 'plate') d.mark = r.int(0, 3);
    // stale light from the pillars' neon bands on the wet floor
    for (let i = 0; i < 18; i++) {
      const x = r.range(150, S - 150), y = r.range(150, S - 150), rr = r.range(180, 300);
      this.addDetail('pool', x - rr, y - rr, rr * 2, rr * 2, { cx: x, cy: y, r: rr, col: r.chance(0.7) ? '#3dd6ff' : '#c2ff3d', a: r.range(0.03, 0.06) });
    }
  },

  dressData(r) {
    const S = this.size, zone = 640;
    const n = Math.floor(S / zone), off = (S - n * zone) / 2;
    // etched circuit traces between the rack zones, right-angled with a via at each end
    for (let i = 0; i < 70; i++) {
      let x = off + r.int(0, n * 10) * (zone / 10), y = off + r.int(0, n * 10) * (zone / 10);
      const pts = [x, y];
      let minX = x, minY = y, maxX = x, maxY = y;
      let horiz = r.chance(0.5);
      const segs = r.int(2, 4);
      for (let j = 0; j < segs; j++) {
        const L = r.range(40, 180) * (r.chance(0.5) ? 1 : -1);
        if (horiz) x += L; else y += L;
        if (r.chance(0.35)) { const dgl = r.range(20, 50); x += dgl * Math.sign(L); y += dgl * (r.chance(0.5) ? 1 : -1); }
        horiz = !horiz;
        pts.push(x, y);
        minX = Math.min(minX, x); minY = Math.min(minY, y); maxX = Math.max(maxX, x); maxY = Math.max(maxY, y);
      }
      this.addDetail('trace', minX, minY, maxX - minX, maxY - minY, { pts, col: r.chance(0.75) ? this.d.pal.edge : this.d.pal.edge2, pad: 8 });
    }
    for (const o of this.obstacles) {
      if (o.style === 'core') this.emitters.push({ x: o.x, y: o.y, t: r.range(0, 1), k: 'bits' });
    }
  },

  dressSpire(r) {
    const pal = this.d.pal;
    // power cables slung between neighbouring masts
    const masts = this.obstacles.filter(o => o.style === 'pillar');
    for (let i = 0; i < masts.length; i++) {
      const a = masts[i];
      let best = null, bd = 1e9;
      for (let j = 0; j < masts.length; j++) {
        if (j === i) continue;
        const d = U.dist(a.x, a.y, masts[j].x, masts[j].y);
        if (d < bd && d > 60) { bd = d; best = masts[j]; }
      }
      if (!best || bd > 330 || best._cab === a) continue;
      a._cab = best;
      const mx = (a.x + best.x) / 2 + r.range(-30, 30), my = (a.y + best.y) / 2 + r.range(10, 40);
      this.addDetail('cable', Math.min(a.x, best.x, mx) - 4, Math.min(a.y, best.y, my) - 4, Math.abs(a.x - best.x) + 70, Math.abs(a.y - best.y) + 70,
        { x1: a.x, y1: a.y, x2: best.x, y2: best.y, mx, my, pad: 40 });
    }
    for (const d of this.decor) if (d.kind === 'floor') d.mark = r.int(0, 4);
    for (let i = 0; i < 14; i++) {
      const x = r.range(150, this.size - 150), y = r.range(150, this.size - 150), rr = r.range(200, 320);
      this.addDetail('pool', x - rr, y - rr, rr * 2, rr * 2, { cx: x, cy: y, r: rr, col: r.chance(0.6) ? pal.edge : '#8a5cff', a: r.range(0.03, 0.05) });
    }
  },

  dressAbyss(r) {
    const S = this.size, pal = this.d.pal;
    // slow clouds of corrupted light far below the fragments
    for (let i = 0; i < 26; i++) {
      const rr = r.range(260, 620);
      this.nebula.push({ x: r.range(0, S), y: r.range(0, S), r: rr, col: r.chance(0.65) ? pal.edge : pal.edge2, a: r.range(0.07, 0.14) });
    }
    // loose debris drifting in the void
    for (let i = 0; i < 90; i++) {
      const x = r.range(60, S - 60), y = r.range(60, S - 60), s = r.range(6, 18);
      const k = r.int(3, 5), pts = [];
      const rot = r.range(0, TAU);
      for (let j = 0; j < k; j++) { const a = rot + (j / k) * TAU; const rr = s * r.range(0.6, 1.1); pts.push(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
      this.addDetail('debris', x - s, y - s, s * 2, s * 2, { pts, pad: 16 });
    }
    for (const d of this.decor) {
      if (d.kind === 'rift') this.emitters.push({ x: d.pts[Math.floor(d.pts.length / 2)][0], y: d.pts[Math.floor(d.pts.length / 2)][1], t: r.range(0, 2), k: 'mote', d });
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
      this.invalidateFloor(o.bx0, o.by0, o.bx1, o.by1);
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
    const ventCol = this.d.id === 'spire' ? '#4e3a5a' : '#5a4a42';
    for (const vt of this.vents) {
      if (vt.x < v.x0 || vt.x > v.x1 || vt.y < v.y0 || vt.y > v.y1) continue;
      vt.t -= dt;
      if (vt.t <= 0) {
        if (vt.steam) {
          // manhole steam: slower and thinner, from the cosmetic rng
          const r = this.fxRng;
          vt.t += 0.22 + r.next() * 0.3;
          Particles.add(vt.x + (r.next() - 0.5) * 16, vt.y, (r.next() - 0.5) * 24, -20 - r.next() * 30, 1.1 + r.next() * 0.8, 12 + r.next() * 8, '#3a4466', 4, 40, 0.4, 0.3);
          continue;
        }
        // carry the remainder so puffs ignore frame rate; half a 60 fps frame stands in for the old rounding up
        vt.t += U.rand(0.08, 0.2) + 0.5 / WORLD_FX_FPS;
        Particles.add(vt.x + U.rand(-10, 10), vt.y, U.rand(-15, 15), U.rand(-60, -25), U.rand(0.8, 1.4), U.rand(14, 22), ventCol, 4, 44, 0.5, 0.45);
      }
    }
    this.updateEmitters(dt, v);
    if (this.weatherKind === 'void' && Math.random() < dt * 0.2) this.flashA = 0.6;
    this.flashA = Math.max(0, this.flashA - dt * 2.2);
  },

  // ambient life: drip rings, sparks off machines, rising data bits and void motes, only near the screen
  updateEmitters(dt, v) {
    const r = this.fxRng;
    if (!r) return;
    const q = Particles.quality, pal = this.d.pal;
    if (this.weatherKind === 'drip') {
      this.dripFx += 2.2 * q * dt;
      while (this.dripFx >= 1) {
        this.dripFx -= 1;
        const p = Particles.add(v.x0 + r.next() * (v.x1 - v.x0), v.y0 + r.next() * (v.y1 - v.y0), 0, 0, 0.9, 1, '#3dd6ff', 2, 18, 0, 0.3);
        if (p) p.w = 1;
      }
    }
    const em = this.emitters;
    for (let i = 0; i < em.length; i++) {
      const e = em[i];
      if (e.x < v.x0 || e.x > v.x1 || e.y < v.y0 || e.y > v.y1) continue;
      e.t -= dt;
      if (e.t > 0) continue;
      if (e.k === 'spark') {
        e.t += 1.5 + r.next() * 3.5;
        const n = Math.round(2 + 4 * q);
        for (let k = 0; k < n; k++) {
          const p = Particles.add(e.x, e.y, (r.next() - 0.5) * 180, -30 - r.next() * 110, 0.35 + r.next() * 0.35, 0, '#ffb35a', 1, 0, 1.2, 0.9);
          if (p) { p.grav = 480; p.w = 1.3; }
        }
      } else if (e.k === 'bits') {
        e.t += (0.45 + r.next() * 0.6) / Math.max(0.3, q);
        Particles.add(e.x + (r.next() - 0.5) * 60, e.y + (r.next() - 0.5) * 60, 0, -26 - r.next() * 30, 1.3, 2.4, pal.edge, 3, 0, 0.4, 0.55);
      } else {
        e.t += (0.3 + r.next() * 0.6) / Math.max(0.3, q);
        const pt = e.d.pts[Math.floor(r.next() * e.d.pts.length)];
        Particles.add(pt[0] + (r.next() - 0.5) * 10, pt[1] + (r.next() - 0.5) * 10, (r.next() - 0.5) * 12, -14 - r.next() * 22, 1.6 + r.next() * 1.2, 1.6 + r.next() * 2, r.next() < 0.6 ? pal.edge2 : pal.edge, 0, 0, 0.2, 0.4);
      }
    }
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
  // ---------- floor cache ----------
  // the static floor (ground, markings, decor, obstacle bodies and their shadows) is painted once into chunks of a
  // wrap-around atlas as big as the screen plus a ring of one chunk. A frame copies it with up to four pixel-aligned
  // blits and only draws what moves on top, the old vector floor cost 350-1000 canvas calls per frame.

  ensureFloor(W, H, S) {
    // + 3: the view can straddle one more chunk than it is wide, plus a ring chunk on both sides
    const pc = FLOOR_PC, nx = Math.ceil(W / pc) + 3, ny = Math.ceil(H / pc) + 3;
    let fl = this.floor;
    if (!fl || fl.nx < nx || fl.ny < ny) {
      const cv = fl ? fl.cv : document.createElement('canvas');
      cv.width = nx * pc;
      cv.height = ny * pc;
      const c = cv.getContext('2d', { alpha: false });
      fl = this.floor = { cv, c, nx, ny, aw: nx * pc, ah: ny * pc, keys: new Int32Array(nx * ny), S: 0, gen: -1, glow: -1, lastX: 0, lastY: 0 };
      // patterns belong to the old context
      this.patterns.clear();
    }
    if (fl.S !== S || fl.gen !== this.floorGen || fl.glow !== Glow.strength) {
      fl.keys.fill(-1);
      fl.S = S;
      fl.gen = this.floorGen;
      fl.glow = Glow.strength;
      this.lum = U.clamp(Glow.strength, 0.35, 1.5);
    }
    return fl;
  },

  // paints chunk (i, j) of the virtual pixel grid into its slot unless it is already there
  ensureChunk(fl, i, j) {
    const si = ((i % fl.nx) + fl.nx) % fl.nx, sj = ((j % fl.ny) + fl.ny) % fl.ny;
    const slot = sj * fl.nx + si, key = (i + 2048) * 4096 + (j + 2048);
    if (fl.keys[slot] === key) return false;
    fl.keys[slot] = key;
    const c = fl.c, pc = FLOOR_PC, S = fl.S, px = si * pc, py = sj * pc;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.save();
    c.beginPath();
    c.rect(px, py, pc, pc);
    c.clip();
    c.setTransform(S, 0, 0, S, px - i * pc, py - j * pc);
    this.cx0 = (i * pc) / S;
    this.cy0 = (j * pc) / S;
    this.cx1 = ((i + 1) * pc) / S;
    this.cy1 = ((j + 1) * pc) / S;
    this.paintChunk(c);
    c.restore();
    return true;
  },

  // forget chunks touching a world rectangle, e.g. where a boss arena dissolved obstacles
  invalidateFloor(x0, y0, x1, y1) {
    const fl = this.floor;
    if (!fl || !fl.S) return;
    const w = FLOOR_PC / fl.S;
    for (let s = 0; s < fl.keys.length; s++) {
      const k = fl.keys[s];
      if (k < 0) continue;
      const cx = (Math.floor(k / 4096) - 2048) * w, cy = ((k % 4096) - 2048) * w;
      if (cx + w > x0 && cx < x1 && cy + w > y0 && cy < y1) fl.keys[s] = -1;
    }
  },

  releaseFloor() {
    if (!this.floor) return;
    this.floor.cv.width = 0;
    this.floor.cv.height = 0;
    this.floor = null;
    this.patterns.clear();
    this.signCache.clear();
  },

  inChunk(x, y, w, h) {
    return x < this.cx1 && y < this.cy1 && x + w > this.cx0 && y + h > this.cy0;
  },

  paintChunk(c) {
    const x0 = this.cx0, y0 = this.cy0, x1 = this.cx1, y1 = this.cy1, S = this.size, id = this.d.id;
    c.fillStyle = this.d.pal.bg;
    c.fillRect(x0, y0, x1 - x0, y1 - y0);
    if (x0 < 0 || y0 < 0 || x1 > S || y1 > S) this.paintBeyond(c);
    if (x1 < -40 || y1 < -40 || x0 > S + 40 || y0 > S + 40) return;
    this.paintBase(c);
    const decor = this.decor;
    let water = false;
    for (let k = 0; k < decor.length; k++) {
      const d = decor[k];
      if (d.bx1 < x0 || d.by1 < y0 || d.bx0 > x1 || d.by0 > y1) continue;
      if (d.kind === 'puddle' && id === 'sublevel') {
        if (!water) { water = true; this.paintWater(c); }
        continue;
      }
      this.paintDecor(c, d);
    }
    const det = this.detail;
    for (let k = 0; k < det.length; k++) {
      const d = det[k];
      if (d.bx1 < x0 || d.by1 < y0 || d.bx0 > x1 || d.by0 > y1) continue;
      this.paintDetail(c, d);
    }
    this.paintGrid(c);
    this.paintShadows(c);
    const obs = this.obstacles;
    c.globalCompositeOperation = 'lighter';
    for (let k = 0; k < obs.length; k++) {
      const o = obs[k];
      if (o.dead || o.bx1 < x0 || o.by1 < y0 || o.bx0 > x1 || o.by0 > y1) continue;
      this.paintSpill(c, o);
    }
    c.globalCompositeOperation = 'source-over';
    c.globalAlpha = 1;
    for (let k = 0; k < obs.length; k++) {
      const o = obs[k];
      if (o.dead || o.bx1 < x0 || o.by1 < y0 || o.bx0 > x1 || o.by0 > y1) continue;
      this.paintObstacle(c, o);
      c.globalAlpha = 1;
      c.globalCompositeOperation = 'source-over';
    }
    this.paintBorder(c);
  },

  // ---------- shared paint helpers ----------

  // soft round sprite per colour; unlike Glow it ignores the bloom slider, baked shading must not vanish at 0
  blob(color) {
    let s = this.sprites.get(color);
    if (s) return s;
    s = document.createElement('canvas');
    s.width = s.height = 64;
    const g = s.getContext('2d');
    const rgb = U.hexToRgb(color), base = 'rgba(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ',';
    const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, base + '1)');
    grad.addColorStop(0.3, base + '0.6)');
    grad.addColorStop(0.62, base + '0.2)');
    grad.addColorStop(1, base + '0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, 64, 64);
    this.sprites.set(color, s);
    return s;
  },

  soft(c, color, x, y, rx, ry, a) {
    c.globalAlpha = a;
    c.drawImage(this.blob(color), x - rx, y - ry, rx * 2, ry * 2);
  },

  // repeating texture tile painted in world units; drawn at twice the density where patterns can be scaled
  pattern(key, w, h, paint) {
    let p = this.patterns.get(key);
    if (p) return p;
    const k = typeof DOMMatrix === 'function' && typeof CanvasPattern !== 'undefined' && CanvasPattern.prototype.setTransform ? 2 : 1;
    const cv = document.createElement('canvas');
    cv.width = Math.round(w * k);
    cv.height = Math.round(h * k);
    const g = cv.getContext('2d');
    g.scale(k, k);
    paint.call(this, g, w, h);
    p = this.floor.c.createPattern(cv, 'repeat');
    if (k !== 1) p.setTransform(new DOMMatrix([1 / k, 0, 0, 1 / k, 0, 0]));
    this.patterns.set(key, p);
    return p;
  },

  // deterministic noise for one grid cell, so neighbouring chunks agree without a stored list
  cellHash(cx, cy, k) {
    return hash01(cx * 17.13 + cy * 3.71 + this.hs, k);
  },

  tileGrain(g, w, h) {
    const r = makeRng(this.index * 131 + 7), lk = this.look;
    for (let i = 0; i < 900; i++) {
      const hi = r.chance(0.3);
      g.fillStyle = hi ? lk.grainHi : lk.grainLo;
      g.globalAlpha = hi ? r.range(0.04, 0.14) : r.range(0.2, 0.7);
      const s = r.range(0.6, 1.8);
      g.fillRect(r.range(0, w), r.range(0, h), s, s);
    }
    // a few longer scratches
    g.strokeStyle = lk.grainHi;
    g.lineWidth = 0.6;
    for (let i = 0; i < 14; i++) {
      g.globalAlpha = r.range(0.05, 0.12);
      const x = r.range(0, w), y = r.range(0, h), a = r.range(0, TAU), L = r.range(4, 16);
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + Math.cos(a) * L, y + Math.sin(a) * L);
      g.stroke();
    }
    g.globalAlpha = 1;
  },

  tileTread(g) {
    // diamond plate: raised lozenges alternating direction
    const bars = [[6, 6, 1], [18, 6, -1], [6, 18, -1], [18, 18, 1]];
    g.lineCap = 'round';
    for (const [x, y, d] of bars) {
      g.lineWidth = 3.2;
      g.strokeStyle = 'rgba(0,0,0,0.55)';
      g.beginPath(); g.moveTo(x - 3.5 + 0.8, y - 3.5 * d + 0.8); g.lineTo(x + 3.5 + 0.8, y + 3.5 * d + 0.8); g.stroke();
      g.strokeStyle = 'rgba(255,215,180,0.16)';
      g.lineWidth = 2.4;
      g.beginPath(); g.moveTo(x - 3.5, y - 3.5 * d); g.lineTo(x + 3.5, y + 3.5 * d); g.stroke();
    }
  },

  tilePerf(g) {
    g.fillStyle = 'rgba(0,0,0,0.6)';
    for (let y = 2; y < 12; y += 5) for (let x = 2; x < 12; x += 5) g.fillRect(x, y, 2.2, 2.2);
  },

  tileGrate(g) {
    g.fillStyle = 'rgba(0,0,0,0.55)';
    for (let y = 1; y < 16; y += 4) g.fillRect(1, y, 14, 2.2);
    g.fillStyle = 'rgba(255,200,255,0.05)';
    for (let y = 3.2; y < 16; y += 4) g.fillRect(1, y, 14, 0.8);
  },

  tileHazard(g) {
    g.fillStyle = '#e8b23a';
    g.fillRect(0, 0, 24, 24);
    g.fillStyle = '#0b0906';
    g.beginPath();
    g.moveTo(0, 0); g.lineTo(12, 0); g.lineTo(0, 12); g.closePath();
    g.moveTo(24, 0); g.lineTo(24, 12); g.lineTo(12, 24); g.lineTo(0, 24); g.closePath();
    g.fill();
  },

  // short bright wave crests on dark water
  tileRipple(g, w, h) {
    const r = makeRng(99);
    g.strokeStyle = '#7fe0ff';
    g.lineWidth = 0.9;
    for (let i = 0; i < 22; i++) {
      const x = r.range(0, w), y = r.range(0, h), L = r.range(6, 18);
      g.globalAlpha = r.range(0.04, 0.12);
      g.beginPath();
      g.moveTo(x, y);
      g.quadraticCurveTo(x + L / 2, y - 2.5, x + L, y);
      g.stroke();
    }
    g.globalAlpha = 1;
  },

  tileTactile(g) {
    g.fillStyle = 'rgba(255,230,120,0.5)';
    for (let y = 3; y < 12; y += 6) for (let x = 3; x < 12; x += 6) { g.beginPath(); g.arc(x, y, 1.6, 0, TAU); g.fill(); }
  },

  // ---------- floor painters ----------

  paintBeyond(c) {
    const id = this.d.id, S = this.size;
    const x0 = this.cx0, y0 = this.cy0, x1 = this.cx1, y1 = this.cy1;
    if (id === 'spire') {
      // far below the roof edge: smog and the lights of the city
      const cs = 90;
      for (let gy = Math.floor(y0 / cs); gy <= Math.floor(y1 / cs); gy++) {
        for (let gx = Math.floor(x0 / cs); gx <= Math.floor(x1 / cs); gx++) {
          const cx = gx * cs, cy = gy * cs;
          if (cx >= 0 && cy >= 0 && cx + cs <= S && cy + cs <= S) continue;
          const h = this.cellHash(gx, gy, 1);
          if (h < 0.55) this.soft(c, '#2a1030', cx + cs * this.cellHash(gx, gy, 2), cy + cs * this.cellHash(gx, gy, 3), 90, 70, 0.5);
          for (let k = 0; k < 4; k++) {
            if (this.cellHash(gx, gy, 10 + k) > 0.45) continue;
            c.globalAlpha = 0.15 + 0.3 * this.cellHash(gx, gy, 20 + k);
            c.fillStyle = this.cellHash(gx, gy, 30 + k) > 0.6 ? '#ff9a3c' : '#ff5ad8';
            c.fillRect(cx + cs * this.cellHash(gx, gy, 40 + k), cy + cs * this.cellHash(gx, gy, 50 + k), 1.6, 1.6);
          }
        }
      }
      c.globalAlpha = 1;
    } else if (id === 'abyss') {
      this.paintVoid(c, x0, y0, x1, y1);
    }
  },

  paintBase(c) {
    const S = this.size, id = this.d.id, pal = this.d.pal, lk = this.look;
    const x0 = Math.max(0, this.cx0), y0 = Math.max(0, this.cy0), x1 = Math.min(S, this.cx1), y1 = Math.min(S, this.cy1);
    if (x1 <= x0 || y1 <= y0) return;
    if (id === 'abyss') { this.paintVoid(c, x0, y0, x1, y1); return; }
    c.fillStyle = pal.ground;
    c.fillRect(x0, y0, x1 - x0, y1 - y0);
    c.globalAlpha = lk.grainA;
    c.fillStyle = this.pattern('grain', 128, 128, this.tileGrain);
    c.fillRect(x0, y0, x1 - x0, y1 - y0);
    c.globalAlpha = 1;
    // cracks and stains from a hash per cell
    const cs = 128;
    for (let gy = Math.floor((y0 - 70) / cs); gy <= Math.floor((y1 + 70) / cs); gy++) {
      for (let gx = Math.floor((x0 - 70) / cs); gx <= Math.floor((x1 + 70) / cs); gx++) {
        const h = this.cellHash(gx, gy, 0);
        if (h < lk.stains) {
          const sx = (gx + this.cellHash(gx, gy, 1)) * cs, sy = (gy + this.cellHash(gx, gy, 2)) * cs;
          const rr = 18 + 40 * this.cellHash(gx, gy, 3);
          this.soft(c, lk.stain, sx, sy, rr * 1.3, rr, lk.stainA);
        }
        if (this.cellHash(gx, gy, 4) < lk.cracks) this.paintCrack(c, gx, gy, cs);
      }
    }
    c.globalAlpha = 1;
  },

  paintCrack(c, gx, gy, cs) {
    let x = (gx + this.cellHash(gx, gy, 5)) * cs, y = (gy + this.cellHash(gx, gy, 6)) * cs;
    let a = this.cellHash(gx, gy, 7) * TAU;
    const n = 4 + Math.floor(this.cellHash(gx, gy, 8) * 4);
    c.beginPath();
    c.moveTo(x, y);
    for (let k = 0; k < n; k++) {
      a += (this.cellHash(gx, gy, 20 + k) - 0.5) * 1.6;
      const L = 8 + 16 * this.cellHash(gx, gy, 40 + k);
      x += Math.cos(a) * L;
      y += Math.sin(a) * L;
      c.lineTo(x, y);
      if (k === 1) {
        const b = a + (this.cellHash(gx, gy, 60) > 0.5 ? 0.9 : -0.9);
        c.lineTo(x + Math.cos(b) * 14, y + Math.sin(b) * 14);
        c.moveTo(x, y);
      }
    }
    c.lineJoin = 'round';
    c.strokeStyle = '#000000';
    c.globalAlpha = 0.45;
    c.lineWidth = 1.6;
    c.stroke();
    c.strokeStyle = this.look.grainHi;
    c.globalAlpha = 0.08;
    c.lineWidth = 0.8;
    c.translate(-0.8, -0.8);
    c.stroke();
    c.translate(0.8, 0.8);
    c.globalAlpha = 1;
  },

  paintVoid(c, x0, y0, x1, y1) {
    // dust of dead stars far below, then drifting clouds of corrupted light
    const cs = 64;
    for (let gy = Math.floor(y0 / cs); gy <= Math.floor(y1 / cs); gy++) {
      for (let gx = Math.floor(x0 / cs); gx <= Math.floor(x1 / cs); gx++) {
        for (let k = 0; k < 2; k++) {
          const h = this.cellHash(gx, gy, k);
          if (h > 0.55) continue;
          c.globalAlpha = 0.12 + 0.3 * this.cellHash(gx, gy, 10 + k);
          c.fillStyle = h < 0.12 ? '#ff6a9a' : h < 0.3 ? '#b88cff' : '#d8d0ff';
          const s = 0.8 + this.cellHash(gx, gy, 20 + k) * 1.2;
          c.fillRect((gx + this.cellHash(gx, gy, 30 + k)) * cs, (gy + this.cellHash(gx, gy, 40 + k)) * cs, s, s);
        }
      }
    }
    c.globalCompositeOperation = 'lighter';
    const neb = this.nebula, lum = this.lum;
    for (let k = 0; k < neb.length; k++) {
      const n = neb[k];
      if (n.x + n.r < x0 || n.x - n.r > x1 || n.y + n.r < y0 || n.y - n.r > y1) continue;
      this.soft(c, n.col, n.x, n.y, n.r, n.r * 0.8, n.a * lum);
    }
    c.globalCompositeOperation = 'source-over';
    c.globalAlpha = 1;
  },

  paintGrid(c) {
    const a = this.look.grid;
    if (!a) return;
    const gs = 100, S = this.size;
    const gx0 = Math.max(0, this.cx0), gy0 = Math.max(0, this.cy0), gx1 = Math.min(S, this.cx1), gy1 = Math.min(S, this.cy1);
    if (gx1 <= gx0 || gy1 <= gy0) return;
    c.strokeStyle = this.d.pal.grid;
    c.globalAlpha = a;
    c.lineWidth = 1 / this.floor.S;
    c.beginPath();
    for (let x = Math.ceil(gx0 / gs) * gs; x <= gx1; x += gs) { c.moveTo(x, gy0); c.lineTo(x, gy1); }
    for (let y = Math.ceil(gy0 / gs) * gs; y <= gy1; y += gs) { c.moveTo(gx0, y); c.lineTo(gx1, y); }
    c.stroke();
    c.globalAlpha = 1;
  },

  // cast shadows swept from the footprint to the bottom right, a soft wide pass and a firm one
  paintShadows(c) {
    const obs = this.obstacles, x0 = this.cx0, y0 = this.cy0, x1 = this.cx1, y1 = this.cy1;
    for (let pass = 0; pass < 2; pass++) {
      const k = pass ? 1 : 1.45;
      c.fillStyle = '#000000';
      c.globalAlpha = pass ? 0.34 : 0.2;
      c.beginPath();
      for (let i = 0; i < obs.length; i++) {
        const o = obs[i];
        if (o.dead || o.bx1 < x0 || o.by1 < y0 || o.bx0 > x1 || o.by0 > y1) continue;
        const sx = o.sx * k, sy = o.sy * k;
        if (o.kind === 'rect') {
          c.moveTo(o.x, o.y);
          c.lineTo(o.x + o.w, o.y);
          c.lineTo(o.x + o.w + sx, o.y + sy);
          c.lineTo(o.x + o.w + sx, o.y + o.h + sy);
          c.lineTo(o.x + sx, o.y + o.h + sy);
          c.lineTo(o.x, o.y + o.h);
          c.closePath();
        } else {
          const r = o.style === 'monolith' ? o.r * 1.1 : o.r, L = Math.hypot(sx, sy) || 1;
          // same winding as the arc, so the union has no holes
          const nx = (sy / L) * r, ny = (-sx / L) * r;
          c.moveTo(o.x + nx, o.y + ny);
          c.lineTo(o.x + nx + sx, o.y + ny + sy);
          c.lineTo(o.x - nx + sx, o.y - ny + sy);
          c.lineTo(o.x - nx, o.y - ny);
          c.closePath();
          c.moveTo(o.x + sx + r, o.y + sy);
          c.arc(o.x + sx, o.y + sy, r, 0, TAU);
        }
      }
      c.fill('nonzero');
    }
    c.globalAlpha = 1;
  },

  paintBorder(c) {
    const S = this.size;
    if (this.cx0 > 30 && this.cy0 > 30 && this.cx1 < S - 30 && this.cy1 < S - 30) return;
    c.globalCompositeOperation = 'lighter';
    c.strokeStyle = this.d.pal.edge;
    c.globalAlpha = 0.16 * this.lum;
    c.lineWidth = 30;
    c.strokeRect(0, 0, S, S);
    c.globalAlpha = 0.3 * this.lum;
    c.lineWidth = 10;
    c.strokeRect(0, 0, S, S);
    c.globalAlpha = 0.9;
    c.lineWidth = 3;
    c.strokeRect(0, 0, S, S);
    c.globalAlpha = 1;
    c.globalCompositeOperation = 'source-over';
  },

  paintDecor(c, d) {
    const id = this.d.id;
    switch (d.kind) {
      case 'slab': this.paintSlab(c, d); break;
      case 'lane': if (id === 'sublevel') this.paintRails(c, d); else this.paintLane(c, d); break;
      case 'cross': if (id === 'spire') this.paintCatwalk(c, d); else this.paintCrosswalk(c, d); break;
      case 'puddle': this.paintPuddle(c, d); break;
      case 'lampglow':
        c.globalCompositeOperation = 'lighter';
        this.soft(c, d.color, d.x + d.w / 2, d.y + d.h / 2, d.w * 0.46, d.h * 0.46, 0.2 * this.lum);
        this.soft(c, '#dfe8ff', d.x + d.w / 2, d.y + d.h / 2, d.w * 0.16, d.h * 0.16, 0.08 * this.lum);
        c.globalCompositeOperation = 'source-over';
        c.globalAlpha = 1;
        break;
      case 'glyph': this.paintGlyph(c, d); break;
      case 'plate': if (id === 'factory') this.paintFactoryPlate(c, d); else this.paintSubPlate(c, d); break;
      case 'stripes': this.paintStripes(c, d); break;
      case 'conveyor': this.paintConveyor(c, d); break;
      case 'vent': this.paintVent(c, d); break;
      case 'floor': if (id === 'datacenter') this.paintDataFloor(c, d); else this.paintDeck(c, d); break;
      case 'trench': this.paintTrench(c, d); break;
      case 'glitch': this.paintGlitch(c, d); break;
      case 'tile': this.paintShard(c, d); break;
      case 'rift': this.paintRift(c, d); break;
    }
  },

  // square tiles with tone variation and bevelled joints, limited to the part inside the chunk
  paintTiles(c, x, y, w, h, T, seed, darkA, light, lightA, jointA) {
    const a0 = Math.max(0, Math.floor((this.cx0 - x) / T)), a1 = Math.min(Math.ceil(w / T) - 1, Math.floor((this.cx1 - x) / T));
    const b0 = Math.max(0, Math.floor((this.cy0 - y) / T)), b1 = Math.min(Math.ceil(h / T) - 1, Math.floor((this.cy1 - y) / T));
    if (a1 < a0 || b1 < b0) return;
    for (let b = b0; b <= b1; b++) {
      for (let a = a0; a <= a1; a++) {
        const hv = hash01(seed * 131 + a * 0.77, b * 1.31 + 5);
        if (hv < 0.28) { c.fillStyle = '#000000'; c.globalAlpha = darkA * (0.2 + hv); }
        else if (hv > 0.84) { c.fillStyle = light; c.globalAlpha = lightA * 0.6; }
        else continue;
        const tx = x + a * T, ty = y + b * T;
        c.fillRect(tx, ty, Math.min(T, x + w - tx), Math.min(T, y + h - ty));
      }
    }
    const ys = Math.max(y, this.cy0 - 2), ye = Math.min(y + h, this.cy1 + 2), xs = Math.max(x, this.cx0 - 2), xe = Math.min(x + w, this.cx1 + 2);
    c.globalAlpha = jointA;
    c.strokeStyle = '#000000';
    c.lineWidth = 1.4;
    c.beginPath();
    for (let a = Math.max(1, a0); a <= a1 + 1; a++) { const px = x + a * T; if (px < x + w) { c.moveTo(px, ys); c.lineTo(px, ye); } }
    for (let b = Math.max(1, b0); b <= b1 + 1; b++) { const py = y + b * T; if (py < y + h) { c.moveTo(xs, py); c.lineTo(xe, py); } }
    c.stroke();
    c.globalAlpha = lightA * 0.9;
    c.strokeStyle = light;
    c.lineWidth = 0.8;
    c.beginPath();
    for (let a = Math.max(1, a0); a <= a1 + 1; a++) { const px = x + a * T + 1.2; if (px < x + w) { c.moveTo(px, ys); c.lineTo(px, ye); } }
    for (let b = Math.max(1, b0); b <= b1 + 1; b++) { const py = y + b * T + 1.2; if (py < y + h) { c.moveTo(xs, py); c.lineTo(xe, py); } }
    c.stroke();
    c.globalAlpha = 1;
  },

  bevel(c, x, y, w, h, light, dark, s) {
    c.fillStyle = light;
    c.fillRect(x, y, w, s);
    c.fillRect(x, y + s, s, h - s);
    c.fillStyle = dark;
    c.fillRect(x, y + h - s, w, s);
    c.fillRect(x + w - s, y, s, h - s);
  },

  // ---------- district 01 ----------

  paintSlab(c, d) {
    const x = d.x, y = d.y, w = d.w, h = d.h;
    // gutter shadow on the asphalt, then the curb stones
    c.fillStyle = '#000000';
    c.globalAlpha = 0.3;
    c.fillRect(x - 7, y - 7, w + 14, h + 14);
    c.globalAlpha = 1;
    c.fillStyle = '#141a36';
    c.fillRect(x, y, w, h);
    c.fillStyle = 'rgba(0,0,0,0.5)';
    for (let k = x + 38; k < x + w - 10; k += 38) {
      if (k < this.cx0 - 2 || k > this.cx1 + 2) continue;
      c.fillRect(k, y, 1.2, 9);
      c.fillRect(k, y + h - 9, 1.2, 9);
    }
    for (let k = y + 38; k < y + h - 10; k += 38) {
      if (k < this.cy0 - 2 || k > this.cy1 + 2) continue;
      c.fillRect(x, k, 9, 1.2);
      c.fillRect(x + w - 9, k, 9, 1.2);
    }
    this.bevel(c, x, y, w, h, 'rgba(170,190,255,0.12)', 'rgba(0,0,0,0.5)', 2);
    const ix = x + 9, iy = y + 9, iw = w - 18, ih = h - 18;
    if (d.sub === 'park') this.paintParking(c, d, ix, iy, iw, ih);
    else if (d.sub === 'plaza') this.paintPlaza(c, d, ix, iy, iw, ih);
    else {
      c.fillStyle = this.d.pal.slab;
      c.fillRect(ix, iy, iw, ih);
      this.paintTiles(c, ix, iy, iw, ih, 36, d.seed, 0.3, '#8c9cff', 0.035, 0.55);
    }
    // inner curb shadow on the pavement
    c.fillStyle = '#000000';
    c.globalAlpha = 0.25;
    c.fillRect(ix, iy, iw, 4);
    c.fillRect(ix, iy + 4, 4, ih - 4);
    c.globalAlpha = 1;
  },

  paintParking(c, d, ix, iy, iw, ih) {
    c.fillStyle = '#090c19';
    c.fillRect(ix, iy, iw, ih);
    c.globalAlpha = this.look.grainA;
    c.fillStyle = this.pattern('grain', 128, 128, this.tileGrain);
    c.fillRect(ix, iy, iw, ih);
    const bx = d.x + 18, by = d.y + 18;
    for (let row = 0; row < 2; row++) {
      const y0 = by + 76 + row * 220;
      for (let col = 0; col < 6; col++) {
        const hv = hash01(d.seed * 50 + col, row + 3);
        if (hv < 0.45) this.soft(c, '#000000', bx + 80 + col * 72, y0 + 54, 16 + hv * 20, 24, 0.4);
      }
      c.globalAlpha = 1;
      c.fillStyle = '#c9d4ff';
      c.globalAlpha = 0.14;
      for (let col = 0; col <= 6; col++) c.fillRect(bx + 44 + col * 72, y0, 2.5, 108);
      c.fillRect(bx + 44, y0 + (row ? 105.5 : 0), 6 * 72 + 2.5, 2.5);
      // wheel stops at the back of each bay
      c.fillStyle = '#20263f';
      c.globalAlpha = 1;
      for (let col = 0; col < 6; col++) c.fillRect(bx + 68 + col * 72, row ? y0 + 96 : y0 + 6, 24, 5);
    }
    // driving arrows along the aisle
    c.fillStyle = '#c9d4ff';
    c.globalAlpha = 0.07;
    const ay = by + 240;
    for (let k = 0; k < 3; k++) {
      const ax = bx + 110 + k * 150;
      c.beginPath();
      c.moveTo(ax, ay - 7); c.lineTo(ax + 34, ay - 7); c.lineTo(ax + 34, ay - 16); c.lineTo(ax + 56, ay);
      c.lineTo(ax + 34, ay + 16); c.lineTo(ax + 34, ay + 7); c.lineTo(ax, ay + 7);
      c.closePath();
      c.fill();
    }
    c.globalAlpha = 1;
  },

  paintPlaza(c, d, ix, iy, iw, ih) {
    const cx = d.x + d.w / 2, cy = d.y + d.h / 2;
    c.fillStyle = '#0d1127';
    c.fillRect(ix, iy, iw, ih);
    c.save();
    c.beginPath();
    c.rect(ix, iy, iw, ih);
    c.clip();
    // alternating paving rings
    c.fillStyle = '#8c9cff';
    c.globalAlpha = 0.022;
    c.beginPath();
    for (let rr = 40; rr < 400; rr += 68) { c.moveTo(cx + rr + 34, cy); c.arc(cx, cy, rr + 34, 0, TAU); c.moveTo(cx + rr, cy); c.arc(cx, cy, rr, 0, TAU, true); }
    c.fill();
    c.globalAlpha = 0.5;
    c.strokeStyle = '#000000';
    c.lineWidth = 1.2;
    c.beginPath();
    for (let rr = 40; rr < 400; rr += 34) { c.moveTo(cx + rr, cy); c.arc(cx, cy, rr, 0, TAU); }
    for (let k = 0; k < 36; k++) {
      const a = (k / 36) * TAU, r0 = k % 2 ? 108 : 40;
      c.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
      c.lineTo(cx + Math.cos(a) * 400, cy + Math.sin(a) * 400);
    }
    c.stroke();
    c.restore();
    c.globalAlpha = 1;
  },

  // centre dashes, edge lines and stop bars; all of them stop short of the crossings
  paintLane(c, d) {
    const vert = d.x1 === d.x2, cell = 760, c0 = this.size / 2, p = vert ? d.x1 : d.y1, S = this.size;
    const a0 = Math.max(0, (vert ? this.cy0 : this.cx0) - 60), a1 = Math.min(S, (vert ? this.cy1 : this.cx1) + 60);
    c.fillStyle = this.d.pal.line;
    for (let s = Math.floor(a0 / 100) * 100; s < a1; s += 100) {
      const loc = (((s + 23 - c0 - cell / 2) % cell) + cell) % cell;
      if (Math.min(loc, cell - loc) < 112) continue;
      c.globalAlpha = 0.13 + 0.15 * hash01(p * 0.37 + s * 0.013, 3);
      if (vert) c.fillRect(p - 2, s, 4, 46);
      else c.fillRect(s, p - 2, 46, 4);
    }
    const k0 = Math.floor((a0 - c0) / cell - 0.5) - 1, k1 = Math.ceil((a1 - c0) / cell - 0.5) + 1;
    c.fillStyle = '#c9d4ff';
    for (let k = k0; k <= k1; k++) {
      const t0 = c0 + (k + 0.5) * cell, t1 = t0 + cell;
      const s0 = Math.max(a0, t0 + 104), s1 = Math.min(a1, t1 - 104);
      c.globalAlpha = 0.07;
      if (s1 > s0) {
        if (vert) { c.fillRect(p - 81, s0, 2, s1 - s0); c.fillRect(p + 79, s0, 2, s1 - s0); }
        else { c.fillRect(s0, p - 81, s1 - s0, 2); c.fillRect(s0, p + 79, s1 - s0, 2); }
      }
      // stop bars before each crossing, one per direction
      c.globalAlpha = 0.1;
      if (vert) { c.fillRect(p - 80, t1 - 196, 78, 5); c.fillRect(p + 2, t0 + 191, 78, 5); }
      else { c.fillRect(t1 - 196, p + 2, 5, 78); c.fillRect(t0 + 191, p - 80, 5, 78); }
    }
    c.globalAlpha = 1;
  },

  paintCrosswalk(c, d) {
    c.fillStyle = '#d8e0ff';
    let k = 0;
    if (d.dir === 'h') {
      for (let x = d.x; x < d.x + d.w - 8; x += 26, k++) {
        if (x > this.cx1 || x + 13 < this.cx0) continue;
        const hv = hash01(d.seed * 40 + k, 2);
        c.globalAlpha = 0.06 + 0.06 * hv;
        c.fillRect(x, d.y, 13, d.h);
        if (hv < 0.3) { c.fillStyle = '#000000'; c.globalAlpha = 0.25; c.fillRect(x, d.y + d.h * hv * 2, 13, d.h * 0.3); c.fillStyle = '#d8e0ff'; }
      }
    } else {
      for (let y = d.y; y < d.y + d.h - 8; y += 26, k++) {
        if (y > this.cy1 || y + 13 < this.cy0) continue;
        const hv = hash01(d.seed * 40 + k, 2);
        c.globalAlpha = 0.06 + 0.06 * hv;
        c.fillRect(d.x, y, d.w, 13);
        if (hv < 0.3) { c.fillStyle = '#000000'; c.globalAlpha = 0.25; c.fillRect(d.x + d.w * hv * 2, y, d.w * 0.3, 13); c.fillStyle = '#d8e0ff'; }
      }
    }
    c.globalAlpha = 1;
  },

  // wet asphalt turns into a dark mirror with smeared neon in it
  paintPuddle(c, d) {
    const cx = d.cx, cy = d.cy, rx = d.rx, ry = d.ry, lum = this.lum;
    c.fillStyle = '#020309';
    c.globalAlpha = 0.45;
    c.beginPath();
    c.ellipse(cx, cy, rx, ry, 0, 0, TAU);
    c.fill();
    c.save();
    c.clip();
    c.globalCompositeOperation = 'lighter';
    this.soft(c, d.col, cx + (d.seed - 0.5) * rx * 0.7, cy + ry * 0.1, rx * 0.6, ry * 1.3, 0.3 * lum);
    // a reflected light pole: a thin vertical smear
    this.soft(c, d.col, cx + (0.5 - d.seed) * rx * 0.8, cy, rx * 0.08, ry * 1.6, 0.35 * lum);
    this.soft(c, '#6f8fff', cx - rx * 0.35, cy - ry * 0.35, rx * 0.5, ry * 0.45, 0.07 * lum);
    c.fillStyle = d.col;
    c.globalAlpha = 0.12;
    const n = 2 + Math.floor(d.seed * 3);
    for (let k = 0; k < n; k++) {
      const hy = hash01(d.seed * 10, k), hw = hash01(d.seed * 10, k + 5);
      c.fillRect(cx - rx * (0.2 + hw * 0.5), cy - ry * 0.6 + hy * ry * 1.2, rx * (0.4 + hw * 0.7), 1.3);
    }
    c.globalCompositeOperation = 'source-over';
    c.restore();
    c.strokeStyle = d.col;
    c.globalAlpha = 0.2;
    c.lineWidth = 1.2;
    c.beginPath();
    c.ellipse(cx, cy, rx, ry, 0, 0, TAU);
    c.stroke();
    c.globalAlpha = 1;
  },

  paintGlyph(c, d) {
    const pal = this.d.pal, cx = d.cx, cy = d.cy, r = d.r;
    c.globalCompositeOperation = 'lighter';
    this.soft(c, pal.edge2, cx, cy, r * 1.15, r * 1.15, 0.05 * this.lum);
    c.strokeStyle = pal.edge2;
    c.globalAlpha = 0.18;
    c.lineWidth = 3;
    c.beginPath();
    c.arc(cx, cy, r, 0, TAU);
    c.stroke();
    c.globalAlpha = 0.08;
    c.lineWidth = 1.5;
    c.beginPath();
    c.arc(cx, cy, r * 0.62, 0, TAU);
    c.moveTo(cx + r * 0.3, cy);
    c.arc(cx, cy, r * 0.3, 0, TAU);
    c.stroke();
    c.globalAlpha = 0.16;
    c.lineWidth = 2;
    c.beginPath();
    for (let k = 0; k < 48; k++) {
      const a = (k / 48) * TAU, l = k % 4 === 0 ? 1.2 : 1.12;
      c.moveTo(cx + Math.cos(a) * r * 1.05, cy + Math.sin(a) * r * 1.05);
      c.lineTo(cx + Math.cos(a) * r * l, cy + Math.sin(a) * r * l);
    }
    c.stroke();
    // four notches pointing inward
    c.fillStyle = pal.edge2;
    c.globalAlpha = 0.22;
    c.beginPath();
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * TAU + Math.PI / 4, ca = Math.cos(a), sa = Math.sin(a);
      c.moveTo(cx + ca * r * 0.9, cy + sa * r * 0.9);
      c.lineTo(cx + ca * r * 0.78 - sa * 8, cy + sa * r * 0.78 + ca * 8);
      c.lineTo(cx + ca * r * 0.78 + sa * 8, cy + sa * r * 0.78 - ca * 8);
      c.closePath();
    }
    c.fill();
    c.globalAlpha = 1;
    c.globalCompositeOperation = 'source-over';
  },

  // ---------- district 02 / 03 ----------

  paintFactoryPlate(c, d) {
    const x = d.x, y = d.y, w = d.w, h = d.h, pal = this.d.pal;
    c.fillStyle = pal.slab;
    c.fillRect(x, y, w, h);
    c.fillStyle = this.pattern('tread', 24, 24, this.tileTread);
    c.globalAlpha = 0.6;
    c.fillRect(x + 5, y + 5, w - 10, h - 10);
    c.globalAlpha = 1;
    // welded sub panels
    const sx = x + w * (0.3 + 0.4 * hash01(d.seed, 1)), sy = y + h * (0.3 + 0.4 * hash01(d.seed, 2));
    c.fillStyle = '#000000';
    c.globalAlpha = 0.55;
    c.fillRect(sx - 1.5, y, 3, h);
    c.fillRect(x, sy - 1.5, w, 3);
    c.globalAlpha = 1;
    c.fillStyle = 'rgba(255,200,150,0.06)';
    c.fillRect(sx + 1.5, y, 1, h);
    c.fillRect(x, sy + 1.5, w, 1);
    // wear: oil and rust
    for (let k = 0; k < 4; k++) {
      const rr = 26 + 70 * hash01(d.seed, 30 + k);
      this.soft(c, k === 3 ? '#7a3310' : '#000000', x + w * hash01(d.seed, 10 + k), y + h * hash01(d.seed, 20 + k), rr * 1.4, rr, k === 3 ? 0.16 : 0.34);
    }
    c.globalAlpha = 1;
    // painted walkway lines and a stencilled bay code
    c.fillStyle = pal.line;
    if (d.mark === 1 || d.mark === 3) {
      c.globalAlpha = 0.1;
      const vert = hash01(d.seed, 4) > 0.5;
      for (let k = 0; k < 2; k++) {
        const o = k ? (vert ? w : h) - 44 : 38;
        for (let s = 30; s < (vert ? h : w) - 40; s += 34) {
          if (vert) c.fillRect(x + o, y + s, 5, 22); else c.fillRect(x + s, y + o, 22, 5);
        }
      }
    }
    if (d.mark >= 2 && d.code) {
      c.globalAlpha = 0.085;
      c.font = 'bold 44px ' + FONT_MONO;
      c.textBaseline = 'top';
      c.fillText(d.code, x + 46, y + h - 92);
    }
    c.globalAlpha = 1;
    this.bevel(c, x, y, w, h, 'rgba(255,210,170,0.08)', 'rgba(0,0,0,0.6)', 3);
    c.fillStyle = 'rgba(255,190,120,0.16)';
    for (let k = x + 24; k < x + w - 12; k += 44) {
      if (k < this.cx0 - 4 || k > this.cx1 + 4) continue;
      c.fillRect(k, y + 8, 3, 3);
      c.fillRect(k, y + h - 11, 3, 3);
    }
    for (let k = y + 24; k < y + h - 12; k += 44) {
      if (k < this.cy0 - 4 || k > this.cy1 + 4) continue;
      c.fillRect(x + 8, k, 3, 3);
      c.fillRect(x + w - 11, k, 3, 3);
    }
  },

  paintSubPlate(c, d) {
    const x = d.x, y = d.y, w = d.w, h = d.h, pal = this.d.pal;
    c.fillStyle = pal.slab;
    c.fillRect(x, y, w, h);
    this.paintTiles(c, x, y, w, h, 66, d.seed, 0.35, '#7fd8ff', 0.03, 0.6);
    // damp: dark water marks and a little algae creeping from the edges
    for (let k = 0; k < 4; k++) {
      const rr = 40 + 80 * hash01(d.seed, 30 + k);
      this.soft(c, k === 3 ? '#3c6a14' : '#000000', x + w * hash01(d.seed, 10 + k), y + h * hash01(d.seed, 20 + k), rr * 1.3, rr, k === 3 ? 0.12 : 0.3);
    }
    c.globalAlpha = 1;
    if (d.mark === 2) {
      c.fillStyle = pal.line;
      c.globalAlpha = 0.07;
      c.font = 'bold 64px ' + FONT_MONO;
      c.textBaseline = 'top';
      c.fillText('B' + (1 + Math.floor(hash01(d.seed, 6) * 9)), x + 36, y + 30);
      c.globalAlpha = 1;
    }
    this.bevel(c, x, y, w, h, 'rgba(140,220,255,0.06)', 'rgba(0,0,0,0.55)', 3);
  },

  paintStripes(c, d) {
    const x = d.x + 4, y = d.y + 4, w = d.w - 8, h = d.h - 8;
    c.beginPath();
    c.rect(x, y, w, h);
    c.rect(x + 14, y + 14, w - 28, h - 28);
    if (this.d.id === 'factory') {
      c.fillStyle = this.pattern('hazard', 24, 24, this.tileHazard);
      c.globalAlpha = 0.16;
      c.fill('evenodd');
    } else {
      c.fillStyle = '#9a9a40';
      c.globalAlpha = 0.09;
      c.fill('evenodd');
      c.fillStyle = this.pattern('tactile', 12, 12, this.tileTactile);
      c.globalAlpha = 0.22;
      c.fill('evenodd');
      c.strokeStyle = this.d.pal.line;
      c.globalAlpha = 0.14;
      c.lineWidth = 2;
      c.strokeRect(x + 18, y + 18, w - 36, h - 36);
    }
    c.globalAlpha = 1;
  },

  paintConveyor(c, d) {
    const x = d.x, y = d.y, w = d.w, h = d.h, v = d.vertical;
    c.fillStyle = '#1f1813';
    c.fillRect(x - 7, y - 7, w + 14, h + 14);
    c.fillStyle = '#080606';
    c.fillRect(x, y, w, h);
    // rollers show through the belt edges
    c.fillStyle = '#16110e';
    if (v) for (let s = y + 10; s < y + h - 6; s += 24) c.fillRect(x + 2, s, w - 4, 3);
    else for (let s = x + 10; s < x + w - 6; s += 24) c.fillRect(s, y + 2, 3, h - 4);
    // end drums
    c.fillStyle = '#2d241d';
    if (v) { c.fillRect(x - 3, y - 4, w + 6, 12); c.fillRect(x - 3, y + h - 8, w + 6, 12); }
    else { c.fillRect(x - 4, y - 3, 12, h + 6); c.fillRect(x + w - 8, y - 3, 12, h + 6); }
    c.fillStyle = 'rgba(255,200,150,0.12)';
    if (v) { c.fillRect(x - 3, y - 4, w + 6, 2); c.fillRect(x - 3, y + h - 8, w + 6, 2); }
    else { c.fillRect(x - 4, y - 3, 2, h + 6); c.fillRect(x + w - 8, y - 3, 2, h + 6); }
    // frame rails and bolts
    this.bevel(c, x - 7, y - 7, w + 14, h + 14, 'rgba(255,200,150,0.08)', 'rgba(0,0,0,0.6)', 2);
    c.fillStyle = 'rgba(255,190,120,0.14)';
    if (v) for (let s = y + 20; s < y + h; s += 60) { c.fillRect(x - 5, s, 3, 3); c.fillRect(x + w + 2, s, 3, 3); }
    else for (let s = x + 20; s < x + w; s += 60) { c.fillRect(s, y - 5, 3, 3); c.fillRect(s, y + h + 2, 3, 3); }
  },

  paintVent(c, d) {
    const x = d.x, y = d.y, w = d.w, h = d.h, spire = this.d.id === 'spire';
    c.fillStyle = spire ? '#221830' : '#1e1714';
    c.fillRect(x - 5, y - 5, w + 10, h + 10);
    c.fillStyle = '#040303';
    c.fillRect(x, y, w, h);
    c.globalCompositeOperation = 'lighter';
    this.soft(c, spire ? '#ff5ad8' : '#ff7a1a', d.cx, d.cy, w * 0.5, h * 0.5, 0.3 * this.lum);
    c.globalCompositeOperation = 'source-over';
    c.globalAlpha = 1;
    c.fillStyle = spire ? '#2a2036' : '#261e19';
    for (let k = 1; k < 6; k++) c.fillRect(x, y + (k * h) / 6 - 2, w, 4);
    c.fillStyle = spire ? 'rgba(255,190,255,0.1)' : 'rgba(255,190,140,0.12)';
    for (let k = 1; k < 6; k++) c.fillRect(x, y + (k * h) / 6 - 2, w, 1);
    this.bevel(c, x - 5, y - 5, w + 10, h + 10, 'rgba(255,220,200,0.08)', 'rgba(0,0,0,0.6)', 2);
  },

  // flooded pools: every rim first, then all the water over it, so touching pools share one shoreline
  paintWater(c) {
    const decor = this.decor, x0 = this.cx0, y0 = this.cy0, x1 = this.cx1, y1 = this.cy1, lum = this.lum;
    for (let pass = 0; pass < 3; pass++) {
      c.fillStyle = pass === 2 ? '#021119' : pass ? '#1a6478' : '#000000';
      c.globalAlpha = pass === 2 ? 1 : pass ? 0.75 : 0.25;
      c.beginPath();
      for (let k = 0; k < decor.length; k++) {
        const d = decor[k];
        if (d.kind !== 'puddle' || d.bx1 < x0 || d.by1 < y0 || d.bx0 > x1 || d.by0 > y1) continue;
        // wet floor halo, shoreline, water
        const g = pass === 2 ? 0 : pass ? 2 : 9;
        c.moveTo(d.cx + d.rx + g, d.cy);
        c.ellipse(d.cx, d.cy, d.rx + g, d.ry + g, 0, 0, TAU);
      }
      c.fill();
    }
    // the same union once more as a clip for the ripple texture
    c.save();
    c.clip();
    c.fillStyle = this.pattern('ripple', 96, 96, this.tileRipple);
    c.globalAlpha = 1;
    c.fillRect(x0, y0, x1 - x0, y1 - y0);
    c.restore();
    c.globalCompositeOperation = 'lighter';
    for (let k = 0; k < decor.length; k++) {
      const d = decor[k];
      if (d.kind !== 'puddle' || d.bx1 < x0 || d.by1 < y0 || d.bx0 > x1 || d.by0 > y1) continue;
      this.soft(c, d.col, d.cx + (d.seed - 0.5) * d.rx * 0.6, d.cy, d.rx * 0.55, d.ry * 0.5, 0.08 * lum);
      c.fillStyle = '#9fe8ff';
      c.globalAlpha = 0.06;
      c.fillRect(d.cx - d.rx * 0.45, d.cy - d.ry * 0.35 + d.seed * d.ry * 0.3, d.rx * (0.3 + d.seed * 0.4), 1.2);
      c.fillRect(d.cx - d.rx * 0.1, d.cy + d.ry * 0.2 - d.seed * d.ry * 0.2, d.rx * 0.35, 1);
    }
    c.globalCompositeOperation = 'source-over';
    c.globalAlpha = 1;
  },

  paintRails(c, d) {
    const vert = d.x1 === d.x2, p = vert ? d.x1 : d.y1;
    const a0 = Math.max(0, (vert ? this.cy0 : this.cx0) - 20), a1 = Math.min(this.size, (vert ? this.cy1 : this.cx1) + 20);
    if (a1 <= a0) return;
    c.fillStyle = '#000000';
    c.globalAlpha = 0.35;
    if (vert) c.fillRect(p - 36, a0, 72, a1 - a0); else c.fillRect(a0, p - 36, a1 - a0, 72);
    c.globalAlpha = 1;
    for (let s = Math.floor(a0 / 32) * 32; s < a1; s += 32) {
      c.fillStyle = '#0c1a21';
      if (vert) c.fillRect(p - 31, s, 62, 11); else c.fillRect(s, p - 31, 11, 62);
      c.fillStyle = 'rgba(120,210,240,0.07)';
      if (vert) c.fillRect(p - 31, s, 62, 1.5); else c.fillRect(s, p - 31, 1.5, 62);
    }
    for (let k = -1; k <= 1; k += 2) {
      const q = p + k * 19;
      c.fillStyle = '#26363e';
      if (vert) c.fillRect(q - 2.5, a0, 5, a1 - a0); else c.fillRect(a0, q - 2.5, a1 - a0, 5);
      c.fillStyle = 'rgba(160,230,255,0.3)';
      if (vert) c.fillRect(q - 1.5, a0, 1.2, a1 - a0); else c.fillRect(a0, q - 1.5, a1 - a0, 1.2);
    }
  },

  // ---------- district 04 / 05 ----------

  paintDataFloor(c, d) {
    const x = d.x, y = d.y, w = d.w, h = d.h, pal = this.d.pal, T = 61;
    c.fillStyle = pal.slab;
    c.fillRect(x, y, w, h);
    this.paintTiles(c, x, y, w, h, T, d.seed, 0.4, '#7fffe0', 0.03, 0.75);
    // perforated airflow tiles and cable cut-outs
    const a0 = Math.max(0, Math.floor((this.cx0 - x) / T)), a1 = Math.min(Math.floor(w / T) - 1, Math.floor((this.cx1 - x) / T));
    const b0 = Math.max(0, Math.floor((this.cy0 - y) / T)), b1 = Math.min(Math.floor(h / T) - 1, Math.floor((this.cy1 - y) / T));
    for (let b = b0; b <= b1; b++) {
      for (let a = a0; a <= a1; a++) {
        const hv = hash01(d.seed * 77 + a * 1.3, b * 0.7 + 11), tx = x + a * T, ty = y + b * T;
        if (hv < 0.08) {
          c.fillStyle = this.pattern('perf', 12, 12, this.tilePerf);
          c.fillRect(tx + 6, ty + 6, T - 12, T - 12);
        } else if (hv > 0.985) {
          c.fillStyle = '#000000';
          c.fillRect(tx + 18, ty + 22, 26, 16);
          c.lineWidth = 2;
          for (let k = 0; k < 3; k++) {
            c.strokeStyle = k === 0 ? pal.edge : k === 1 ? pal.edge2 : '#ff2e88';
            c.globalAlpha = 0.25;
            c.beginPath();
            c.moveTo(tx + 24 + k * 7, ty + 30);
            c.quadraticCurveTo(tx + 24 + k * 7, ty + 50, tx + 10 + k * 12, ty + T);
            c.stroke();
          }
          c.globalAlpha = 1;
        }
      }
    }
    c.strokeStyle = pal.edge;
    c.globalAlpha = 0.06;
    c.lineWidth = 3;
    c.strokeRect(x + 22, y + 22, w - 44, h - 44);
    c.globalAlpha = 1;
    this.bevel(c, x, y, w, h, 'rgba(120,255,220,0.05)', 'rgba(0,0,0,0.55)', 2);
  },

  paintDeck(c, d) {
    const x = d.x, y = d.y, w = d.w, h = d.h, pal = this.d.pal, T = 61;
    c.fillStyle = pal.slab;
    c.fillRect(x, y, w, h);
    this.paintTiles(c, x, y, w, h, T, d.seed, 0.25, '#ffb0f0', 0.025, 0.7);
    const a0 = Math.max(0, Math.floor((this.cx0 - x) / T)), a1 = Math.min(Math.floor(w / T) - 1, Math.floor((this.cx1 - x) / T));
    const b0 = Math.max(0, Math.floor((this.cy0 - y) / T)), b1 = Math.min(Math.floor(h / T) - 1, Math.floor((this.cy1 - y) / T));
    // solar cells in blocks, anti-slip plates elsewhere
    const solar = d.mark === 3;
    for (let b = b0; b <= b1; b++) {
      for (let a = a0; a <= a1; a++) {
        const hv = hash01(d.seed * 57 + a * 1.1, b * 0.9 + 3), tx = x + a * T, ty = y + b * T;
        if (solar && a > 0 && b > 0 && a < 8 && b < 8 && (a + b) % 5 !== 0) {
          c.fillStyle = '#0b0c26';
          c.fillRect(tx + 3, ty + 3, T - 6, T - 6);
          c.strokeStyle = '#2b3470';
          c.globalAlpha = 0.6;
          c.lineWidth = 0.8;
          c.beginPath();
          for (let k = 1; k < 4; k++) { c.moveTo(tx + 3 + (k * (T - 6)) / 4, ty + 3); c.lineTo(tx + 3 + (k * (T - 6)) / 4, ty + T - 3); }
          for (let k = 1; k < 3; k++) { c.moveTo(tx + 3, ty + 3 + (k * (T - 6)) / 3); c.lineTo(tx + T - 3, ty + 3 + (k * (T - 6)) / 3); }
          c.stroke();
          c.fillStyle = '#b0a0ff';
          c.globalAlpha = 0.05;
          c.beginPath();
          c.moveTo(tx + 3, ty + T - 3); c.lineTo(tx + 20, ty + T - 3); c.lineTo(tx + T - 3, ty + 20); c.lineTo(tx + T - 3, ty + 3);
          c.closePath();
          c.fill();
          c.globalAlpha = 1;
        } else if (hv > 0.82) {
          c.fillStyle = this.pattern('perf', 12, 12, this.tilePerf);
          c.globalAlpha = 0.55;
          c.fillRect(tx + 4, ty + 4, T - 8, T - 8);
          c.globalAlpha = 1;
        }
        c.fillStyle = 'rgba(255,200,255,0.1)';
        c.fillRect(tx + 3, ty + 3, 2, 2);
      }
    }
    if (d.mark === 0 || d.mark === 1) {
      // yellow edge chevrons
      c.fillStyle = this.pattern('hazard', 24, 24, this.tileHazard);
      c.globalAlpha = 0.08;
      if (d.mark === 0) { c.fillRect(x + 10, y + 10, w - 20, 12); c.fillRect(x + 10, y + h - 22, w - 20, 12); }
      else { c.fillRect(x + 10, y + 10, 12, h - 20); c.fillRect(x + w - 22, y + 10, 12, h - 20); }
      c.globalAlpha = 1;
    }
    this.bevel(c, x, y, w, h, 'rgba(255,190,255,0.06)', 'rgba(0,0,0,0.6)', 3);
  },

  paintCatwalk(c, d) {
    const x = d.x, y = d.y, w = d.w, h = d.h, v = d.dir === 'v';
    c.fillStyle = '#06030a';
    c.fillRect(x, y, w, h);
    c.fillStyle = '#2b2036';
    c.fillRect(x + 4, y + 4, w - 8, h - 8);
    c.fillStyle = this.pattern('grate' + (v ? 'v' : 'h'), 16, 16, v ? this.tileGrateV : this.tileGrate);
    c.fillRect(x + 4, y + 4, w - 8, h - 8);
    // cross beams
    c.fillStyle = '#1a1222';
    if (v) for (let s = y + 30; s < y + h - 10; s += 64) c.fillRect(x + 4, s, w - 8, 4);
    else for (let s = x + 30; s < x + w - 10; s += 64) c.fillRect(s, y + 4, 4, h - 8);
    // rails with painted edges
    c.fillStyle = '#4a3a58';
    if (v) { c.fillRect(x, y, 4, h); c.fillRect(x + w - 4, y, 4, h); } else { c.fillRect(x, y, w, 4); c.fillRect(x, y + h - 4, w, 4); }
    c.fillStyle = this.d.pal.edge2;
    c.globalAlpha = 0.22;
    if (v) { c.fillRect(x + 4, y, 1.5, h); c.fillRect(x + w - 5.5, y, 1.5, h); } else { c.fillRect(x, y + 4, w, 1.5); c.fillRect(x, y + h - 5.5, w, 1.5); }
    c.globalAlpha = 1;
  },

  tileGrateV(g) {
    g.fillStyle = 'rgba(0,0,0,0.55)';
    for (let x = 1; x < 16; x += 4) g.fillRect(x, 1, 2.2, 14);
    g.fillStyle = 'rgba(255,200,255,0.05)';
    for (let x = 3.2; x < 16; x += 4) g.fillRect(x, 1, 0.8, 14);
  },

  paintTrench(c, d) {
    const pal = this.d.pal, vert = d.x1 === d.x2;
    c.lineCap = 'butt';
    c.beginPath();
    c.moveTo(d.x1, d.y1);
    c.lineTo(d.x2, d.y2);
    c.strokeStyle = '#1a2b2e';
    c.lineWidth = 28;
    c.stroke();
    c.strokeStyle = '#010405';
    c.lineWidth = 20;
    c.stroke();
    c.lineWidth = 2;
    const cols = [pal.edge, pal.edge2, '#ff2e88', '#5a6f75'];
    for (let k = 0; k < 4; k++) {
      const o = -6 + k * 4;
      c.strokeStyle = cols[k];
      c.globalAlpha = k === 3 ? 0.35 : 0.18;
      c.beginPath();
      if (vert) { c.moveTo(d.x1 + o, d.y1); c.lineTo(d.x2 + o, d.y2); } else { c.moveTo(d.x1, d.y1 + o); c.lineTo(d.x2, d.y2 + o); }
      c.stroke();
    }
    c.strokeStyle = pal.edge2;
    c.globalAlpha = 0.22;
    c.lineWidth = 1;
    c.beginPath();
    if (vert) { c.moveTo(d.x1 - 11, d.y1); c.lineTo(d.x2 - 11, d.y2); c.moveTo(d.x1 + 11, d.y1); c.lineTo(d.x2 + 11, d.y2); }
    else { c.moveTo(d.x1, d.y1 - 11); c.lineTo(d.x2, d.y2 - 11); c.moveTo(d.x1, d.y1 + 11); c.lineTo(d.x2, d.y2 + 11); }
    c.stroke();
    c.globalAlpha = 1;
  },

  paintGlitch(c, d) {
    const pal = this.d.pal;
    for (let k = 0; k < 16; k++) {
      const w = 20 + hash01(d.seed, k) * 70, h = 14 + hash01(d.seed, k + 30) * 50;
      const x = d.x + hash01(d.seed, k + 60) * (d.w - w), y = d.y + hash01(d.seed, k + 90) * (d.h - h);
      if (k % 3 === 0) {
        c.fillStyle = '#000000';
        c.globalAlpha = 0.85;
        c.fillRect(x, y, w, h);
        c.globalAlpha = 0.35;
        c.fillStyle = '#ff2e88';
        c.fillRect(x - 2, y, 2, h);
        c.fillStyle = '#29e7ff';
        c.fillRect(x + w, y, 2, h);
      } else {
        const dx = (hash01(d.seed, k + 120) - 0.5) * 16;
        c.fillStyle = pal.slab;
        c.globalAlpha = 1;
        c.fillRect(x + dx, y, w, h);
        c.fillStyle = k % 3 === 1 ? '#ff2e88' : pal.edge;
        c.globalAlpha = 0.16;
        c.fillRect(x + dx, y, w, 1.5);
      }
    }
    for (let k = 0; k < 40; k++) {
      c.fillStyle = k % 2 ? '#ff2e88' : '#29e7ff';
      c.globalAlpha = 0.12 + 0.18 * hash01(d.seed, k + 200);
      const s = 2 + hash01(d.seed, k + 260) * 5;
      c.fillRect(d.x + hash01(d.seed, k + 300) * d.w, d.y + hash01(d.seed, k + 340) * d.h, s, s);
    }
    c.globalAlpha = 1;
  },

  // ---------- district 06 ----------

  paintShard(c, d) {
    const p = d.pts, pal = this.d.pal, n = p.length;
    // the fragment's thickness: its outline dropped down and to the right, lit red from below
    c.beginPath();
    c.moveTo(p[0][0] + 7, p[0][1] + 12);
    for (let k = 1; k < n; k++) c.lineTo(p[k][0] + 7, p[k][1] + 12);
    c.closePath();
    c.fillStyle = '#030006';
    c.fill();
    c.strokeStyle = pal.edge2;
    c.globalAlpha = 0.14;
    c.lineWidth = 1.5;
    c.stroke();
    c.globalAlpha = 1;
    c.beginPath();
    for (let k = 0; k < n; k++) {
      const a = p[k], b = p[(k + 1) % n];
      c.moveTo(a[0], a[1]); c.lineTo(a[0] + 7, a[1] + 12); c.lineTo(b[0] + 7, b[1] + 12); c.lineTo(b[0], b[1]); c.closePath();
    }
    c.fillStyle = '#12051e';
    c.fill();
    c.beginPath();
    c.moveTo(p[0][0], p[0][1]);
    for (let k = 1; k < n; k++) c.lineTo(p[k][0], p[k][1]);
    c.closePath();
    c.fillStyle = '#170a26';
    c.fill();
    c.save();
    c.clip();
    const cx = d.x + d.w / 2, cy = d.y + d.h / 2;
    this.soft(c, '#4a1c78', cx - d.w * 0.22, cy - d.h * 0.22, d.w * 0.55, d.h * 0.5, 0.4);
    this.soft(c, '#000000', cx + d.w * 0.3, cy + d.h * 0.3, d.w * 0.5, d.h * 0.45, 0.35);
    // traces of whatever circuitry this once was
    c.strokeStyle = pal.edge;
    c.globalAlpha = 0.09;
    c.lineWidth = 1.5;
    c.beginPath();
    for (let k = 0; k < 4; k++) {
      const sx = d.x + d.w * hash01(d.seed, k), sy = d.y + d.h * hash01(d.seed, k + 10), L = d.w * (0.2 + 0.3 * hash01(d.seed, k + 20));
      c.moveTo(sx, sy);
      if (k % 2) { c.lineTo(sx + L, sy); c.lineTo(sx + L + 12, sy + 12); } else { c.lineTo(sx, sy + L); c.lineTo(sx + 12, sy + L + 12); }
    }
    c.stroke();
    c.restore();
    c.beginPath();
    c.moveTo(p[0][0], p[0][1]);
    for (let k = 1; k < n; k++) c.lineTo(p[k][0], p[k][1]);
    c.closePath();
    c.globalCompositeOperation = 'lighter';
    c.strokeStyle = pal.edge;
    c.globalAlpha = 0.08 * this.lum;
    c.lineWidth = 8;
    c.stroke();
    c.globalAlpha = 0.34;
    c.lineWidth = 1.8;
    c.stroke();
    c.globalCompositeOperation = 'source-over';
    c.globalAlpha = 1;
  },

  paintRift(c, d) {
    const p = d.pts;
    c.beginPath();
    c.moveTo(p[0][0], p[0][1]);
    for (let k = 1; k < p.length; k++) c.lineTo(p[k][0], p[k][1]);
    c.lineJoin = 'round';
    c.lineCap = 'round';
    c.globalCompositeOperation = 'lighter';
    c.strokeStyle = this.d.pal.edge2;
    c.globalAlpha = 0.05 * this.lum;
    c.lineWidth = 30;
    c.stroke();
    c.globalAlpha = 0.1 * this.lum;
    c.lineWidth = 12;
    c.stroke();
    c.globalCompositeOperation = 'source-over';
    c.strokeStyle = '#000000';
    c.globalAlpha = 0.85;
    c.lineWidth = 6;
    c.stroke();
    c.globalAlpha = 1;
    c.lineCap = 'butt';
  },

  // ---------- dressing details ----------

  paintDetail(c, d) {
    switch (d.kind) {
      case 'manhole': {
        const x = d.cx, y = d.cy;
        c.fillStyle = '#04050b';
        c.beginPath(); c.arc(x, y, 15, 0, TAU); c.fill();
        c.strokeStyle = '#1b2242';
        c.lineWidth = 2.5;
        c.beginPath(); c.arc(x, y, 13, 0, TAU); c.stroke();
        c.strokeStyle = '#141a33';
        c.lineWidth = 1.5;
        c.beginPath();
        for (let k = -8; k <= 8; k += 4) { const e = Math.sqrt(100 - k * k * 0.9); c.moveTo(x - e, y + k); c.lineTo(x + e, y + k); }
        c.stroke();
        c.strokeStyle = 'rgba(160,180,255,0.1)';
        c.beginPath(); c.arc(x, y, 14, Math.PI * 1.05, Math.PI * 1.7); c.stroke();
        break;
      }
      case 'drain':
        c.fillStyle = '#03040a';
        c.fillRect(d.x, d.y, d.w, d.h);
        c.fillStyle = '#1a2040';
        if (d.vert) for (let k = 3; k < d.h - 2; k += 5) c.fillRect(d.x + 2, d.y + k, d.w - 4, 2);
        else for (let k = 3; k < d.w - 2; k += 5) c.fillRect(d.x + k, d.y + 2, 2, d.h - 4);
        break;
      case 'trash': {
        const cols = ['#2a2f4a', '#3a2a3a', '#1f3340', '#40381f'];
        for (let k = 0; k < 4; k++) {
          c.fillStyle = cols[Math.floor(hash01(d.seed, k) * 4)];
          c.globalAlpha = 0.55;
          const s = 3 + hash01(d.seed, k + 4) * 7;
          c.fillRect(d.x + hash01(d.seed, k + 8) * (d.w - s), d.y + hash01(d.seed, k + 12) * (d.h - s), s, s * (0.5 + hash01(d.seed, k + 16)));
        }
        c.globalAlpha = 1;
        break;
      }
      case 'gap': this.paintGap(c, d); break;
      case 'pool':
        c.globalCompositeOperation = 'lighter';
        this.soft(c, d.col, d.cx, d.cy, d.r, d.r * 0.85, d.a * this.lum);
        c.globalCompositeOperation = 'source-over';
        c.globalAlpha = 1;
        break;
      case 'trace': {
        const p = d.pts;
        c.strokeStyle = d.col;
        c.globalAlpha = 0.11;
        c.lineWidth = 2;
        c.lineJoin = 'miter';
        c.beginPath();
        c.moveTo(p[0], p[1]);
        for (let k = 2; k < p.length; k += 2) c.lineTo(p[k], p[k + 1]);
        c.stroke();
        c.globalAlpha = 0.22;
        c.lineWidth = 1.5;
        c.beginPath();
        c.moveTo(p[0] + 4, p[1]); c.arc(p[0], p[1], 4, 0, TAU);
        const e = p.length - 2;
        c.moveTo(p[e] + 4, p[e + 1]); c.arc(p[e], p[e + 1], 4, 0, TAU);
        c.stroke();
        c.globalAlpha = 1;
        break;
      }
      case 'cable':
        c.lineCap = 'round';
        c.beginPath();
        c.moveTo(d.x1, d.y1);
        c.quadraticCurveTo(d.mx, d.my, d.x2, d.y2);
        c.strokeStyle = '#000000';
        c.globalAlpha = 0.35;
        c.lineWidth = 5;
        c.translate(5, 8);
        c.stroke();
        c.translate(-5, -8);
        c.globalAlpha = 1;
        c.strokeStyle = '#0c0612';
        c.lineWidth = 3.5;
        c.stroke();
        c.strokeStyle = 'rgba(200,150,230,0.14)';
        c.lineWidth = 1;
        c.stroke();
        c.lineCap = 'butt';
        break;
      case 'debris': {
        const p = d.pts;
        c.beginPath();
        c.moveTo(p[0] + 3, p[1] + 5);
        for (let k = 2; k < p.length; k += 2) c.lineTo(p[k] + 3, p[k + 1] + 5);
        c.closePath();
        c.fillStyle = '#020004';
        c.fill();
        c.beginPath();
        c.moveTo(p[0], p[1]);
        for (let k = 2; k < p.length; k += 2) c.lineTo(p[k], p[k + 1]);
        c.closePath();
        c.fillStyle = '#12061e';
        c.fill();
        c.strokeStyle = this.d.pal.edge;
        c.globalAlpha = 0.16;
        c.lineWidth = 1;
        c.stroke();
        c.globalAlpha = 1;
        break;
      }
    }
  },

  gapPipe(c, v, q, w, col, a0, L) {
    c.fillStyle = col;
    if (v) c.fillRect(q, a0, w, L); else c.fillRect(a0, q, L, w);
    c.fillStyle = 'rgba(255,210,170,0.1)';
    if (v) c.fillRect(q + 1, a0, 1.2, L); else c.fillRect(a0, q + 1, L, 1.2);
  },

  // factory service channel: two pipes, a cable run and grates with the furnace glow under them
  paintGap(c, d) {
    const v = d.vert, p = d.p, S = this.size;
    const a0 = Math.max(0, (v ? this.cy0 : this.cx0) - 10), a1 = Math.min(S, (v ? this.cy1 : this.cx1) + 10);
    if (a1 <= a0) return;
    const L = a1 - a0;
    c.fillStyle = '#060404';
    if (v) c.fillRect(p - 15, a0, 30, L); else c.fillRect(a0, p - 15, L, 30);
    this.gapPipe(c, v, p + -11, 8, '#2a211b', a0, L);
    this.gapPipe(c, v, p, 5, '#241a14', a0, L);
    this.gapPipe(c, v, p + 8, 3, '#3a1f12', a0, L);
    // pipe clamps and grates
    for (let s = Math.floor(a0 / 90) * 90; s < a1; s += 90) {
      c.fillStyle = '#15100d';
      if (v) c.fillRect(p - 13, s, 26, 4); else c.fillRect(s, p - 13, 4, 26);
    }
    for (let s = Math.floor(a0 / 270) * 270 + 135; s < a1 + 30; s += 270) {
      if (hash01(d.seed * 20 + s * 0.01, 1) < 0.4) continue;
      c.globalCompositeOperation = 'lighter';
      this.soft(c, '#ff6a14', v ? p : s + 20, v ? s + 20 : p, 36, 36, 0.3 * this.lum);
      c.globalCompositeOperation = 'source-over';
      c.globalAlpha = 1;
      c.fillStyle = '#0c0908';
      for (let k = 0; k < 40; k += 6) { if (v) c.fillRect(p - 15, s + k, 30, 3); else c.fillRect(s + k, p - 15, 3, 30); }
    }
    c.globalAlpha = 1;
  },

  // ---------- obstacles, baked ----------

  // light the obstacles throw on the ground around them (the caller has set 'lighter')
  paintSpill(c, o) {
    const lum = this.lum, id = this.d.id;
    switch (o.style) {
      case 'building': {
        const x0 = o.x, y0 = o.y, x1 = o.x + o.w, y1 = o.y + o.h, a = 0.16 * lum;
        if (o.sides >= 1) this.soft(c, o.neon, (x0 + x1) / 2, y0 - 8, o.w * 0.62, 34, a);
        if (o.sides >= 2) this.soft(c, o.neon, x1 + 8, (y0 + y1) / 2, 34, o.h * 0.62, a);
        if (o.sides >= 3) this.soft(c, o.neon, (x0 + x1) / 2, y1 + 8, o.w * 0.62, 34, a);
        if (o.sides >= 4) this.soft(c, o.neon, x0 - 8, (y0 + y1) / 2, 34, o.h * 0.62, a);
        break;
      }
      case 'car':
        if (o.beam) this.soft(c, '#fff2c8', o.x + o.w / 2, o.dir > 0 ? o.y - 46 : o.y + o.h + 46, 30, 58, 0.16 * lum);
        this.soft(c, '#ff2a55', o.x + o.w / 2, o.dir > 0 ? o.y + o.h + 6 : o.y - 6, 26, 14, 0.12 * lum);
        break;
      case 'pillar':
        if (id === 'sublevel') {
          this.soft(c, o.color, o.x, o.y, o.r * 2.8, o.r * 2.8, 0.1 * lum);
          this.soft(c, o.color, o.x, o.y + o.r * 2.6, o.r * 0.9, o.r * 2.4, 0.09 * lum);
        } else if (id === 'spire') this.soft(c, o.color, o.x, o.y, o.r * 2.4, o.r * 2.4, 0.08 * lum);
        else this.soft(c, o.color, o.x, o.y, o.r * 3.4, o.r * 3.4, 0.12 * lum);
        break;
      case 'rack':
        if (o.vertical) { this.soft(c, this.d.pal.edge2, o.x - 12, o.y + o.h / 2, 26, o.h * 0.55, 0.07 * lum); this.soft(c, this.d.pal.edge, o.x + o.w + 12, o.y + o.h / 2, 26, o.h * 0.55, 0.06 * lum); }
        else { this.soft(c, this.d.pal.edge2, o.x + o.w / 2, o.y - 12, o.w * 0.55, 26, 0.07 * lum); this.soft(c, this.d.pal.edge, o.x + o.w / 2, o.y + o.h + 12, o.w * 0.55, 26, 0.06 * lum); }
        break;
      case 'core': this.soft(c, this.d.pal.edge, o.x, o.y, o.r * 3.2, o.r * 3.2, 0.16 * lum); break;
      case 'cooler': this.soft(c, '#8ff0ff', o.x + o.w / 2, o.y + o.h / 2, o.w, o.h, 0.035 * lum); break;
      case 'monolith': this.soft(c, this.d.pal.edge, o.x, o.y, o.r * 2.6, o.r * 2.6, 0.08 * lum); break;
      case 'tank': if (id === 'spire') this.soft(c, this.d.pal.edge, o.x, o.y, o.r * 1.8, o.r * 1.8, 0.05 * lum); break;
    }
  },

  paintObstacle(c, o) {
    switch (o.style) {
      case 'building': this.paintBuilding(c, o); break;
      case 'car': this.paintCar(c, o); break;
      case 'lamp': this.paintLamp(c, o); break;
      case 'pillar': this.paintPillar(c, o); break;
      case 'machine': this.paintMachine(c, o); break;
      case 'tank': this.paintTank(c, o); break;
      case 'crate': this.paintCrate(c, o); break;
      case 'pipe': this.paintPipe(c, o); break;
      case 'rack': this.paintRack(c, o); break;
      case 'cooler': this.paintCooler(c, o); break;
      case 'core': this.paintCore(c, o); break;
      case 'monolith': this.paintMonolith(c, o); break;
    }
  },

  // halo and mid glow of a neon tube along the current path
  neonHalo(c, color, a) {
    c.globalCompositeOperation = 'lighter';
    c.strokeStyle = color;
    c.globalAlpha = 0.08 * a * this.lum;
    c.lineWidth = 13;
    c.stroke();
    c.globalAlpha = 0.16 * a * this.lum;
    c.lineWidth = 5;
    c.stroke();
    c.globalAlpha = 1;
    c.globalCompositeOperation = 'source-over';
  },

  neonCore(c, color, a, w) {
    c.globalCompositeOperation = 'lighter';
    c.strokeStyle = color;
    c.globalAlpha = a;
    c.lineWidth = w;
    c.stroke();
    c.globalAlpha = 1;
    c.globalCompositeOperation = 'source-over';
  },

  sidesPath(c, o) {
    const x0 = o.x + 3, y0 = o.y + 3, x1 = o.x + o.w - 3, y1 = o.y + o.h - 3;
    c.beginPath();
    if (o.sides >= 1) { c.moveTo(x0, y0); c.lineTo(x1, y0); }
    if (o.sides >= 2) { c.moveTo(x1, y0); c.lineTo(x1, y1); }
    if (o.sides >= 3) { c.moveTo(x1, y1); c.lineTo(x0, y1); }
    if (o.sides >= 4) { c.moveTo(x0, y1); c.lineTo(x0, y0); }
  },

  paintBuilding(c, o) {
    const pal = this.d.pal, x = o.x, y = o.y, w = o.w, h = o.h, spire = this.d.id === 'spire';
    c.fillStyle = pal.wall;
    c.fillRect(x, y, w, h);
    c.fillStyle = pal.roof;
    c.fillRect(x + 8, y + 8, w - 16, h - 16);
    // roof membrane in panels of slightly different tone
    const pw = o.pw, rx = x + 8, ry = y + 8, rw = w - 16, rh = h - 16;
    for (let py = ry, j = 0; py < ry + rh; py += pw, j++) {
      for (let px = rx, i = 0; px < rx + rw; px += pw, i++) {
        const cw = Math.min(pw, rx + rw - px), ch = Math.min(pw, ry + rh - py);
        if (!this.inChunk(px, py, cw, ch)) continue;
        const hv = hash01(o.seed * 91 + i, j);
        if (hv < 0.35) { c.fillStyle = '#000000'; c.globalAlpha = 0.14; }
        else if (hv > 0.8) { c.fillStyle = spire ? '#ffb0f0' : '#8c9cff'; c.globalAlpha = 0.025; }
        else continue;
        c.fillRect(px, py, cw, ch);
      }
    }
    c.globalAlpha = 0.4;
    c.strokeStyle = '#000000';
    c.lineWidth = 1.5;
    c.beginPath();
    for (let px = rx + pw; px < rx + rw - 4; px += pw) { c.moveTo(px, ry); c.lineTo(px, ry + rh); }
    for (let py = ry + pw; py < ry + rh - 4; py += pw) { c.moveTo(rx, py); c.lineTo(rx + rw, py); }
    c.stroke();
    // the parapet is higher than the roof: its shadow on the roof, lit outer edges
    c.fillStyle = '#000000';
    c.globalAlpha = 0.3;
    c.fillRect(rx, ry, rw, 7);
    c.fillRect(rx, ry + 7, 7, rh - 7);
    c.globalAlpha = 1;
    this.bevel(c, x, y, w, h, spire ? 'rgba(255,190,255,0.12)' : 'rgba(170,190,255,0.12)', 'rgba(0,0,0,0.55)', 2);
    c.strokeStyle = 'rgba(255,255,255,0.05)';
    c.lineWidth = 1;
    c.strokeRect(rx + 0.5, ry + 0.5, rw - 1, rh - 1);
    const f = o.feat;
    for (let k = 0; k < f.length; k++) this.paintRoofFeature(c, o, f[k]);
    if (o.sign) this.paintSign(c, o.sign, o.sign.flick ? 0.22 : 1);
    this.sidesPath(c, o);
    this.neonHalo(c, o.neon, 1);
    if (!o.unstable) this.neonCore(c, o.neon, 0.72, 2.5);
    else this.neonCore(c, o.neon, 0.16, 2.5);
  },

  paintRoofFeature(c, o, f) {
    const spire = this.d.id === 'spire', lum = this.lum;
    switch (f.k) {
      case 'ac': {
        const x = f.x, y = f.y;
        c.fillStyle = '#000000';
        c.globalAlpha = 0.35;
        c.fillRect(x + 5, y + 7, 36, 28);
        c.globalAlpha = 1;
        c.fillStyle = spire ? '#261a33' : '#1b2140';
        c.fillRect(x, y, 36, 28);
        this.bevel(c, x, y, 36, 28, 'rgba(180,200,255,0.14)', 'rgba(0,0,0,0.5)', 1.5);
        c.fillStyle = '#05060d';
        c.beginPath();
        c.arc(x + 18, y + 14, 10, 0, TAU);
        c.fill();
        c.strokeStyle = 'rgba(130,150,220,0.22)';
        c.lineWidth = 1;
        c.beginPath();
        c.arc(x + 18, y + 14, 10, 0, TAU);
        c.moveTo(x + 23, y + 14);
        c.arc(x + 18, y + 14, 5, 0, TAU);
        c.stroke();
        break;
      }
      case 'sky': {
        const x = f.x, y = f.y, w = f.w, h = f.h;
        c.fillStyle = '#05070f';
        c.fillRect(x - 3, y - 3, w + 6, h + 6);
        c.fillStyle = '#10152c';
        c.fillRect(x, y, w, h);
        if (!f.blink) {
          c.globalCompositeOperation = 'lighter';
          this.soft(c, f.col, x + w / 2, y + h / 2, w * 1.1, h * 1.3, 0.16 * lum);
          c.fillStyle = f.col;
          c.globalAlpha = 0.3;
          c.fillRect(x, y, w, h);
          c.globalCompositeOperation = 'source-over';
        }
        c.globalAlpha = 1;
        c.fillStyle = '#070912';
        const n = Math.max(2, Math.round(w / 16));
        for (let k = 1; k < n; k++) c.fillRect(x + (k * w) / n - 1, y, 2, h);
        c.fillRect(x, y + h / 2 - 1, w, 2);
        c.fillStyle = 'rgba(255,255,255,0.08)';
        c.fillRect(x, y, w, 1);
        break;
      }
      case 'water': {
        const x = f.x, y = f.y, r = f.r;
        c.fillStyle = '#000000';
        c.globalAlpha = 0.35;
        c.beginPath(); c.arc(x + 6, y + 9, r, 0, TAU); c.fill();
        c.globalAlpha = 1;
        c.fillStyle = spire ? '#221630' : '#161b33';
        c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
        c.strokeStyle = 'rgba(0,0,0,0.6)';
        c.lineWidth = 2;
        c.beginPath(); c.arc(x, y, r * 0.7, 0, TAU); c.stroke();
        c.strokeStyle = 'rgba(170,190,255,0.14)';
        c.lineWidth = 1.5;
        c.beginPath(); c.arc(x, y, r - 1, Math.PI * 1.0, Math.PI * 1.65); c.stroke();
        c.fillStyle = '#0a0d1c';
        c.fillRect(x - 3, y - 3, 6, 6);
        break;
      }
      case 'hut': {
        const x = f.x, y = f.y, w = f.w, h = f.h;
        c.fillStyle = '#000000';
        c.globalAlpha = 0.35;
        c.fillRect(x + 6, y + 9, w, h);
        c.globalAlpha = 1;
        c.fillStyle = spire ? '#2a1c36' : '#171d38';
        c.fillRect(x, y, w, h);
        this.bevel(c, x, y, w, h, 'rgba(180,200,255,0.12)', 'rgba(0,0,0,0.5)', 2);
        c.globalCompositeOperation = 'lighter';
        const dx = f.side === 0 ? x + w / 2 : f.side === 1 ? x + w : f.side === 2 ? x + w / 2 : x;
        const dy = f.side === 0 ? y : f.side === 1 ? y + h / 2 : f.side === 2 ? y + h : y + h / 2;
        this.soft(c, '#ffd9a0', dx, dy, 18, 18, 0.2 * lum);
        c.fillStyle = '#ffd9a0';
        c.globalAlpha = 0.7;
        c.fillRect(dx - 2, dy - 2, 4, 4);
        c.globalCompositeOperation = 'source-over';
        c.globalAlpha = 1;
        break;
      }
      case 'dish': {
        const x = f.x, y = f.y, r = f.r, ca = Math.cos(f.a), sa = Math.sin(f.a);
        c.fillStyle = '#000000';
        c.globalAlpha = 0.35;
        c.beginPath(); c.ellipse(x + 6, y + 9, r, r * 0.8, f.a, 0, TAU); c.fill();
        c.globalAlpha = 1;
        c.fillStyle = spire ? '#3a2c48' : '#2a3150';
        c.beginPath(); c.ellipse(x, y, r, r * 0.8, f.a, 0, TAU); c.fill();
        c.strokeStyle = 'rgba(210,220,255,0.18)';
        c.lineWidth = 1;
        c.beginPath(); c.ellipse(x, y, r * 0.6, r * 0.45, f.a, 0, TAU); c.stroke();
        c.strokeStyle = '#8a90b0';
        c.lineWidth = 1.5;
        c.beginPath(); c.moveTo(x, y); c.lineTo(x + ca * r * 0.9, y + sa * r * 0.9); c.stroke();
        break;
      }
      case 'vent':
        c.fillStyle = '#05060d';
        c.beginPath(); c.arc(f.x, f.y, 5, 0, TAU); c.fill();
        c.strokeStyle = 'rgba(170,190,255,0.16)';
        c.lineWidth = 1.5;
        c.beginPath(); c.arc(f.x, f.y, 6, 0, TAU); c.stroke();
        break;
      case 'pad': {
        const x = f.x, y = f.y, r = f.r, col = spire ? this.d.pal.edge2 : '#ffcf3a';
        c.fillStyle = '#000000';
        c.globalAlpha = 0.25;
        c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
        c.strokeStyle = col;
        c.globalAlpha = 0.24;
        c.lineWidth = 3;
        c.beginPath(); c.arc(x, y, r - 4, 0, TAU); c.stroke();
        c.fillStyle = col;
        c.globalAlpha = 0.2;
        const s = r * 0.42;
        c.fillRect(x - s, y - s, s * 0.34, s * 2);
        c.fillRect(x + s * 0.66, y - s, s * 0.34, s * 2);
        c.fillRect(x - s, y - s * 0.14, s * 2, s * 0.28);
        c.globalAlpha = 1;
        break;
      }
    }
  },

  // neon sign: dark backing, then its letters as tubes; lit 1 is fully on, lower values show switched-off glass
  paintSign(c, s, lit) {
    const x = s.x, y = s.y, w = s.w, h = s.h;
    c.fillStyle = '#000000';
    c.globalAlpha = 0.4;
    c.fillRect(x + 4, y + 6, w, h);
    c.globalAlpha = 1;
    c.fillStyle = '#05060c';
    c.fillRect(x, y, w, h);
    c.strokeStyle = 'rgba(255,255,255,0.08)';
    c.lineWidth = 1;
    c.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
    this.signPath(c, s, x, y);
    if (lit >= 1) {
      c.globalCompositeOperation = 'lighter';
      this.soft(c, s.col, x + w / 2, y + h / 2, w * 0.8 + 10, h * 0.8 + 10, 0.16 * this.lum);
      c.globalCompositeOperation = 'source-over';
      c.lineCap = 'round';
      c.lineJoin = 'round';
      this.neonHalo(c, s.col, 1.4);
      this.neonCore(c, s.col, 0.95, 2.2);
      this.neonCore(c, '#ffffff', 0.35, 0.8);
      c.lineCap = 'butt';
    } else {
      c.lineCap = 'round';
      this.neonCore(c, s.col, lit, 2);
      c.lineCap = 'butt';
    }
    if (s.broken >= 0) {
      // one dead letter
      c.fillStyle = '#05060c';
      c.globalAlpha = 0.85;
      if (s.vert) c.fillRect(x + 2, y + 5 + s.broken * 19, w - 4, 18);
      else c.fillRect(x + 5 + s.broken * 19, y + 2, 18, h - 4);
      c.globalAlpha = 1;
    }
  },

  signPath(c, s, x, y) {
    c.beginPath();
    for (let i = 0; i < s.glyphs.length; i++) {
      const g = SIGN_GLYPHS[s.glyphs[i]];
      const gx = s.vert ? x + 6 : x + 8 + i * 19, gy = s.vert ? y + 8 + i * 19 : y + 6;
      const gw = s.vert ? s.w - 12 : 13, gh = s.vert ? 13 : s.h - 12;
      for (let k = 0; k < g.length; k += 4) {
        c.moveTo(gx + g[k] * gw, gy + g[k + 1] * gh);
        c.lineTo(gx + g[k + 2] * gw, gy + g[k + 3] * gh);
      }
    }
  },

  // the lit sign as a sprite, so a flickering sign costs one draw per frame
  signSprite(s) {
    let cv = this.signCache.get(s);
    if (cv) return cv;
    const k = 1.5, m = 12;
    cv = document.createElement('canvas');
    cv.width = Math.ceil((s.w + m * 2) * k);
    cv.height = Math.ceil((s.h + m * 2) * k);
    const g = cv.getContext('2d');
    g.scale(k, k);
    g.translate(m - s.x, m - s.y);
    g.lineCap = 'round';
    g.lineJoin = 'round';
    this.signPath(g, s, s.x, s.y);
    g.strokeStyle = s.col;
    g.globalAlpha = 0.2;
    g.lineWidth = 9;
    g.stroke();
    g.globalAlpha = 0.35;
    g.lineWidth = 4.5;
    g.stroke();
    g.globalAlpha = 0.95;
    g.lineWidth = 2.2;
    g.stroke();
    g.strokeStyle = '#ffffff';
    g.globalAlpha = 0.4;
    g.lineWidth = 0.8;
    g.stroke();
    this.signCache.set(s, cv);
    return cv;
  },

  paintCar(c, o) {
    const x = o.x, y = o.y, w = o.w, h = o.h, up = o.dir > 0;
    c.fillStyle = '#030409';
    c.fillRect(x - 2, y + 12, 3, 14); c.fillRect(x + w - 1, y + 12, 3, 14);
    c.fillRect(x - 2, y + h - 26, 3, 14); c.fillRect(x + w - 1, y + h - 26, 3, 14);
    c.fillStyle = o.body;
    c.beginPath();
    c.moveTo(x + 6, y); c.lineTo(x + w - 6, y); c.lineTo(x + w, y + 7); c.lineTo(x + w, y + h - 7);
    c.lineTo(x + w - 6, y + h); c.lineTo(x + 6, y + h); c.lineTo(x, y + h - 7); c.lineTo(x, y + 7);
    c.closePath();
    c.fill();
    c.fillStyle = 'rgba(200,215,255,0.1)';
    c.fillRect(x + 1, y + 7, 2, h - 14);
    c.fillStyle = 'rgba(0,0,0,0.4)';
    c.fillRect(x + w - 3, y + 7, 2, h - 14);
    // cabin: windscreen towards the nose, roof, rear window
    const fy = up ? y + h * 0.24 : y + h * 0.62, ry = up ? y + h * 0.66 : y + h * 0.2;
    c.fillStyle = '#070a18';
    c.fillRect(x + 5, fy, w - 10, h * 0.14);
    c.fillRect(x + 6, ry, w - 12, h * 0.1);
    c.fillStyle = 'rgba(140,170,255,0.16)';
    c.fillRect(x + 7, fy + 2, (w - 14) * 0.5, 1.5);
    c.fillStyle = o.roof;
    c.fillRect(x + 6, up ? fy + h * 0.14 : ry + h * 0.1, w - 12, up ? ry - fy - h * 0.14 : fy - ry - h * 0.1);
    c.strokeStyle = o.color;
    c.globalAlpha = 0.3;
    c.lineWidth = 1.5;
    c.strokeRect(x + 1, y + 1, w - 2, h - 2);
    c.globalAlpha = 1;
    // lamps
    const fr = up ? y : y + h - 3, bk = up ? y + h - 3 : y;
    c.fillStyle = '#fff6d8';
    c.globalAlpha = o.beam ? 1 : 0.55;
    c.fillRect(x + 3, fr, 8, 3); c.fillRect(x + w - 11, fr, 8, 3);
    c.fillStyle = '#ff2a55';
    c.globalAlpha = 0.85;
    c.fillRect(x + 3, bk, 9, 3); c.fillRect(x + w - 12, bk, 9, 3);
    c.globalCompositeOperation = 'lighter';
    c.globalAlpha = o.beam ? 0.8 : 0.4;
    const wg = Glow.get('#fff6d8'), rg = Glow.get('#ff2a55');
    c.drawImage(wg, x - 1, fr - 6, 16, 16); c.drawImage(wg, x + w - 15, fr - 6, 16, 16);
    c.globalAlpha = 0.6;
    c.drawImage(rg, x, bk - 5, 14, 14); c.drawImage(rg, x + w - 14, bk - 5, 14, 14);
    c.globalCompositeOperation = 'source-over';
    c.globalAlpha = 1;
  },

  paintLamp(c, o) {
    const x = o.x, y = o.y, ex = x + o.ax * 22, ey = y + o.ay * 22;
    c.strokeStyle = '#000000';
    c.globalAlpha = 0.4;
    c.lineWidth = 4;
    c.beginPath(); c.moveTo(x + 8, y + 12); c.lineTo(ex + 8, ey + 12); c.stroke();
    c.globalAlpha = 1;
    c.fillStyle = '#1b2038';
    c.beginPath(); c.arc(x, y, o.r, 0, TAU); c.fill();
    c.strokeStyle = 'rgba(170,190,255,0.2)';
    c.lineWidth = 1.5;
    c.beginPath(); c.arc(x, y, o.r - 1, Math.PI, Math.PI * 1.6); c.stroke();
    c.strokeStyle = '#262c4a';
    c.lineWidth = 3.5;
    c.beginPath(); c.moveTo(x, y); c.lineTo(ex, ey); c.stroke();
    c.fillStyle = '#2e3558';
    c.fillRect(ex - 6, ey - 4, 12, 8);
    if (!o.flicker) {
      c.globalCompositeOperation = 'lighter';
      c.globalAlpha = 0.9;
      c.drawImage(Glow.get('#dfe8ff'), ex - 13, ey - 13, 26, 26);
      c.globalCompositeOperation = 'source-over';
      c.globalAlpha = 1;
    }
  },

  paintPillar(c, o) {
    const id = this.d.id, x = o.x, y = o.y, r = o.r;
    if (id === 'spire') {
      // lattice mast from above: three legs, bracing and a dish
      c.fillStyle = '#140b1c';
      c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
      c.strokeStyle = '#4a3a5c';
      c.lineWidth = 2;
      c.beginPath();
      for (let k = 0; k < 3; k++) {
        const a = o.seed * TAU + (k / 3) * TAU, b = a + TAU / 3;
        c.moveTo(x + Math.cos(a) * r * 0.85, y + Math.sin(a) * r * 0.85);
        c.lineTo(x + Math.cos(b) * r * 0.85, y + Math.sin(b) * r * 0.85);
        c.moveTo(x + Math.cos(a) * r * 0.85, y + Math.sin(a) * r * 0.85);
        c.lineTo(x, y);
      }
      c.stroke();
      c.strokeStyle = 'rgba(255,190,255,0.14)';
      c.lineWidth = 1;
      c.beginPath(); c.arc(x, y, r * 0.45, 0, TAU); c.stroke();
      c.beginPath(); c.arc(x, y, r - 1, 0, TAU);
      this.neonHalo(c, o.color, 0.8);
      this.neonCore(c, o.color, 0.55, 1.5);
      return;
    }
    if (id === 'sublevel') {
      // concrete column with a neon band and a wet foot
      c.fillStyle = '#132430';
      c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
      c.strokeStyle = 'rgba(160,220,240,0.14)';
      c.lineWidth = 2;
      c.beginPath(); c.arc(x, y, r - 2, Math.PI * 0.95, Math.PI * 1.75); c.stroke();
      c.strokeStyle = 'rgba(0,0,0,0.5)';
      c.beginPath(); c.arc(x, y, r - 2, Math.PI * -0.05, Math.PI * 0.75); c.stroke();
      c.fillStyle = '#0a151c';
      c.beginPath(); c.arc(x, y, r * 0.55, 0, TAU); c.fill();
      c.beginPath(); c.arc(x, y, r * 0.78, 0, TAU);
      this.neonHalo(c, o.color, 0.9);
      this.neonCore(c, o.color, 0.6, 2);
      return;
    }
    c.fillStyle = '#0d1126';
    c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
    c.fillStyle = '#060814';
    c.beginPath(); c.arc(x, y, r * 0.66, 0, TAU); c.fill();
    c.strokeStyle = 'rgba(170,190,255,0.14)';
    c.lineWidth = 1.5;
    c.beginPath(); c.arc(x, y, r * 0.66, Math.PI, Math.PI * 1.6); c.stroke();
    c.beginPath(); c.arc(x, y, r, 0, TAU);
    this.neonHalo(c, o.color, 1);
    this.neonCore(c, o.color, 0.8, 2);
  },

  paintMachine(c, o) {
    const x = o.x, y = o.y, w = o.w, h = o.h, pal = this.d.pal, m = this.look.mat;
    c.fillStyle = m.body;
    c.fillRect(x, y, w, h);
    c.fillStyle = m.top;
    c.fillRect(x + 10, y + 10, w - 20, h - 20);
    this.bevel(c, x, y, w, h, m.hi, 'rgba(0,0,0,0.6)', 3);
    this.bevel(c, x + 10, y + 10, w - 20, h - 20, 'rgba(0,0,0,0.45)', m.hi, 2);
    // access panel with vent slots and bolts
    const px = x + 18, py = y + 44, pw = w * 0.45 - 16, ph = h - 62;
    c.strokeStyle = m.line;
    c.lineWidth = 2;
    c.strokeRect(px, py, pw, ph);
    c.fillStyle = 'rgba(0,0,0,0.45)';
    for (let s = py + 12; s < py + ph - 8; s += 9) c.fillRect(px + 10, s, pw - 20, 3);
    c.fillStyle = m.hi;
    c.fillRect(x + 14, y + 14, 4, 4); c.fillRect(x + w - 18, y + 14, 4, 4);
    c.fillRect(x + 14, y + h - 18, 4, 4); c.fillRect(x + w - 18, y + h - 18, 4, 4);
    // hazard band along the lower edge
    c.fillStyle = this.pattern('hazard', 24, 24, this.tileHazard);
    c.globalAlpha = 0.28;
    c.fillRect(x + 10, y + h - 20, w - 20, 8);
    c.globalAlpha = 1;
    // fan housing
    const fr = Math.min(w, h) * 0.2, fx = x + w * 0.72, fy = y + h * 0.5;
    c.fillStyle = '#000000';
    c.globalAlpha = 0.4;
    c.beginPath(); c.arc(fx + 3, fy + 4, fr + 5, 0, TAU); c.fill();
    c.globalAlpha = 1;
    c.fillStyle = m.body;
    c.beginPath(); c.arc(fx, fy, fr + 5, 0, TAU); c.fill();
    c.fillStyle = '#070605';
    c.beginPath(); c.arc(fx, fy, fr, 0, TAU); c.fill();
    c.strokeStyle = m.line;
    c.lineWidth = 1.2;
    c.beginPath();
    c.arc(fx, fy, fr * 0.66, 0, TAU);
    c.moveTo(fx + fr * 0.33, fy); c.arc(fx, fy, fr * 0.33, 0, TAU);
    c.moveTo(fx - fr, fy); c.lineTo(fx + fr, fy);
    c.moveTo(fx, fy - fr); c.lineTo(fx, fy + fr);
    c.stroke();
    // exhaust stacks
    for (let k = 0; k < o.stacks; k++) {
      const sx = x + w * 0.2 + k * 26, sy = y + 26;
      c.fillStyle = '#0a0807';
      c.beginPath(); c.arc(sx, sy, 8, 0, TAU); c.fill();
      c.strokeStyle = m.hi;
      c.lineWidth = 2;
      c.beginPath(); c.arc(sx, sy, 9, 0, TAU); c.stroke();
    }
    // control screen
    if (o.panel) {
      const sx = x + w * 0.5 - 18, sy = y + 16;
      c.fillStyle = '#020403';
      c.fillRect(sx, sy, 36, 20);
      c.fillStyle = pal.edge2;
      c.globalAlpha = 0.25;
      for (let k = 0; k < 4; k++) c.fillRect(sx + 4, sy + 4 + k * 4, 8 + hash01(o.seed, k) * 22, 1.5);
      c.globalAlpha = 1;
    }
    c.beginPath();
    c.rect(x + 2, y + 2, w - 4, h - 4);
    this.neonHalo(c, pal.edge, 0.6);
    this.neonCore(c, pal.edge, 0.4, 2);
  },

  paintTank(c, o) {
    const x = o.x, y = o.y, r = o.r, m = this.look.mat, pal = this.d.pal;
    c.fillStyle = m.tank;
    c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
    // domed top: light from the top left, a dark rim to the bottom right
    this.soft(c, m.sheen, x - r * 0.3, y - r * 0.32, r * 0.75, r * 0.75, 0.16);
    c.globalAlpha = 1;
    c.strokeStyle = 'rgba(0,0,0,0.45)';
    c.lineWidth = r * 0.18;
    c.beginPath(); c.arc(x, y, r * 0.9, -Math.PI * 0.1, Math.PI * 0.85); c.stroke();
    c.strokeStyle = m.ring;
    c.lineWidth = 3;
    c.beginPath();
    c.arc(x, y, r * 0.7, 0, TAU);
    c.moveTo(x + r * 0.38, y); c.arc(x, y, r * 0.38, 0, TAU);
    c.stroke();
    // bolt ring, hatch and ladder
    c.fillStyle = m.hi;
    for (let k = 0; k < 14; k++) { const a = (k / 14) * TAU; c.fillRect(x + Math.cos(a) * r * 0.82 - 1.2, y + Math.sin(a) * r * 0.82 - 1.2, 2.4, 2.4); }
    c.fillStyle = '#080605';
    c.beginPath(); c.arc(x, y, r * 0.16, 0, TAU); c.fill();
    const la = o.seed * TAU, ca = Math.cos(la), sa = Math.sin(la);
    c.strokeStyle = m.line;
    c.lineWidth = 1.5;
    c.beginPath();
    for (let k = -1; k <= 1; k += 2) { c.moveTo(x + ca * r * 0.2 - sa * 5 * k, y + sa * r * 0.2 + ca * 5 * k); c.lineTo(x + ca * r - sa * 5 * k, y + sa * r + ca * 5 * k); }
    for (let s = 0.3; s < 1; s += 0.14) { c.moveTo(x + ca * r * s - sa * 5, y + sa * r * s + ca * 5); c.lineTo(x + ca * r * s + sa * 5, y + sa * r * s - ca * 5); }
    c.stroke();
    c.beginPath(); c.arc(x, y, r - 2, 0, TAU);
    this.neonHalo(c, pal.edge, 0.5);
    this.neonCore(c, pal.edge, o.pulse ? 0.25 : 0.5, 2);
  },

  paintCrate(c, o) {
    const x = o.x, y = o.y, w = o.w, h = o.h, m = this.look.mat;
    c.fillStyle = m.crate;
    c.fillRect(x, y, w, h);
    c.fillStyle = 'rgba(0,0,0,0.3)';
    const n = o.kindC === 2 ? 5 : 3;
    for (let k = 1; k < n; k++) c.fillRect(x + 3, y + (k * h) / n - 1, w - 6, 2);
    this.bevel(c, x, y, w, h, m.hi, 'rgba(0,0,0,0.55)', 2);
    c.strokeStyle = m.crateEdge;
    c.lineWidth = 2.5;
    c.strokeRect(x + 3, y + 3, w - 6, h - 6);
    if (o.kindC !== 2) {
      c.beginPath();
      c.moveTo(x + 4, y + 4); c.lineTo(x + w - 4, y + h - 4);
      if (o.kindC === 0) { c.moveTo(x + w - 4, y + 4); c.lineTo(x + 4, y + h - 4); }
      c.stroke();
    }
    // corner brackets and a stencil mark
    c.fillStyle = m.hi;
    c.fillRect(x + 1, y + 1, 7, 7); c.fillRect(x + w - 8, y + 1, 7, 7);
    c.fillRect(x + 1, y + h - 8, 7, 7); c.fillRect(x + w - 8, y + h - 8, 7, 7);
    c.fillStyle = this.d.pal.line;
    c.globalAlpha = 0.14;
    c.fillRect(x + w * 0.3, y + h * 0.42, w * 0.4, h * 0.16);
    c.globalAlpha = 1;
    if (this.d.id === 'sublevel') this.soft(c, '#3c6a14', x + w / 2, y + h, w * 0.6, 10, 0.25);
    c.globalAlpha = 1;
  },

  paintPipe(c, o) {
    const x = o.x, y = o.y, w = o.w, h = o.h, v = o.vertical, m = this.look.mat, L = v ? h : w, d = v ? w : h;
    // cylinder shading across the pipe
    this.pipeBand(c, o, 0, 1, m.pipe);
    this.pipeBand(c, o, 0, 0.18, 'rgba(0,0,0,0.25)');
    this.pipeBand(c, o, 0.22, 0.36, 'rgba(255,230,200,0.08)');
    this.pipeBand(c, o, 0.28, 0.32, 'rgba(255,240,220,0.08)');
    this.pipeBand(c, o, 0.7, 1, 'rgba(0,0,0,0.4)');
    // flanges with bolts
    for (let s = 40; s < L - 10; s += 90) {
      if (v ? !this.inChunk(x - 4, y + s, w + 8, 12) : !this.inChunk(x + s, y - 4, 12, h + 8)) continue;
      c.fillStyle = m.pipeDark;
      if (v) c.fillRect(x - 4, y + s, w + 8, 12); else c.fillRect(x + s, y - 4, 12, h + 8);
      c.fillStyle = m.hi;
      if (v) { c.fillRect(x - 2, y + s + 4, 3, 3); c.fillRect(x + w - 1, y + s + 4, 3, 3); c.fillRect(x - 4, y + s, w + 8, 1.5); }
      else { c.fillRect(x + s + 4, y - 2, 3, 3); c.fillRect(x + s + 4, y + h - 1, 3, 3); c.fillRect(x + s, y - 4, 1.5, h + 8); }
    }
    if (o.valve > 0) {
      const vx = v ? x + w / 2 : x + w * o.valve, vy = v ? y + h * o.valve : y + h / 2, r = d * 0.75;
      c.strokeStyle = '#6a2a1a';
      c.lineWidth = 3;
      c.beginPath();
      c.arc(vx, vy, r, 0, TAU);
      c.moveTo(vx - r, vy); c.lineTo(vx + r, vy);
      c.moveTo(vx, vy - r); c.lineTo(vx, vy + r);
      c.stroke();
      c.fillStyle = '#2a1a14';
      c.fillRect(vx - 3, vy - 3, 6, 6);
    }
  },

  // a stripe along the pipe between two fractions of its width
  pipeBand(c, o, f0, f1, col) {
    c.fillStyle = col;
    if (o.vertical) c.fillRect(o.x + o.w * f0, o.y, o.w * (f1 - f0), o.h);
    else c.fillRect(o.x, o.y + o.h * f0, o.w, o.h * (f1 - f0));
  },

  paintRack(c, o) {
    const x = o.x, y = o.y, w = o.w, h = o.h, pal = this.d.pal, v = o.vertical, spire = this.d.id === 'spire';
    if (spire) {
      // battery bank: dark cells with terminals and a status strip
      c.fillStyle = '#0d0918';
      c.fillRect(x, y, w, h);
      const L = v ? h : w;
      for (let s = 6; s < L - 20; s += 30) {
        c.fillStyle = '#1a1230';
        if (v) c.fillRect(x + 5, y + s, w - 10, 26); else c.fillRect(x + s, y + 5, 26, h - 10);
        c.fillStyle = '#6a6070';
        if (v) { c.fillRect(x + 10, y + s + 4, 4, 4); c.fillRect(x + w - 14, y + s + 4, 4, 4); } else { c.fillRect(x + s + 4, y + 10, 4, 4); c.fillRect(x + s + 4, y + h - 14, 4, 4); }
      }
      this.bevel(c, x, y, w, h, 'rgba(255,190,255,0.1)', 'rgba(0,0,0,0.55)', 2);
      c.beginPath(); c.rect(x + 1, y + 1, w - 2, h - 2);
      this.neonHalo(c, pal.edge, 0.5);
      this.neonCore(c, pal.edge, 0.35, 1.5);
      return;
    }
    c.fillStyle = '#051316';
    c.fillRect(x, y, w, h);
    c.fillStyle = '#0a2125';
    c.fillRect(x + 5, y + 5, w - 10, h - 10);
    // top vent perforation along the middle, cable arms on the back edge
    c.fillStyle = this.pattern('perf', 12, 12, this.tilePerf);
    if (v) c.fillRect(x + 12, y + 10, w - 24, h - 20); else c.fillRect(x + 10, y + 12, w - 20, h - 24);
    c.fillStyle = '#020809';
    const L = v ? h : w;
    for (let s = 20; s < L - 20; s += 48) { if (v) c.fillRect(x + 5, y + s, w - 10, 3); else c.fillRect(x + s, y + 5, 3, h - 10); }
    // every led slot dimly visible; the blinking ones are drawn per frame
    c.globalAlpha = 0.22;
    for (let s = 12, i = 0; s < L - 10; s += 16, i++) {
      for (let lane = 0; lane < 2; lane++) {
        c.fillStyle = (i + lane) % 5 === 0 ? '#ff2e88' : lane ? pal.edge2 : pal.edge;
        if (v) c.fillRect(x + 14 + lane * 22, y + s, 6, 3); else c.fillRect(x + s, y + 14 + lane * 22, 3, 6);
      }
    }
    c.globalAlpha = 1;
    this.bevel(c, x, y, w, h, 'rgba(120,255,220,0.1)', 'rgba(0,0,0,0.55)', 2);
    c.beginPath(); c.rect(x + 1, y + 1, w - 2, h - 2);
    this.neonHalo(c, pal.edge2, 0.6);
    this.neonCore(c, pal.edge2, 0.4, 1.5);
  },

  paintCooler(c, o) {
    const x = o.x, y = o.y, w = o.w, h = o.h, pal = this.d.pal;
    c.fillStyle = '#081a1c';
    c.fillRect(x, y, w, h);
    c.fillStyle = 'rgba(0,0,0,0.4)';
    for (let s = 6; s < w - 4; s += 6) { c.fillRect(x + s, y + 3, 2, 8); c.fillRect(x + s, y + h - 11, 2, 8); }
    this.bevel(c, x, y, w, h, 'rgba(160,255,240,0.1)', 'rgba(0,0,0,0.55)', 2);
    const cx = x + w / 2, cy = y + h / 2, r = w * 0.34;
    c.fillStyle = '#021012';
    c.beginPath(); c.arc(cx, cy, r + 3, 0, TAU); c.fill();
    c.strokeStyle = 'rgba(45,255,196,0.16)';
    c.lineWidth = 1.2;
    c.beginPath();
    c.arc(cx, cy, r, 0, TAU);
    c.moveTo(cx + r * 0.6, cy); c.arc(cx, cy, r * 0.6, 0, TAU);
    c.moveTo(cx + r * 0.25, cy); c.arc(cx, cy, r * 0.25, 0, TAU);
    c.stroke();
    // frost in the corners
    c.fillStyle = '#c8fff4';
    for (let k = 0; k < 10; k++) {
      c.globalAlpha = 0.06 + 0.1 * hash01(o.seed, k);
      const cx2 = k % 2 ? x + 4 + hash01(o.seed, k + 20) * 12 : x + w - 16 + hash01(o.seed, k + 20) * 12;
      c.fillRect(cx2, y + 4 + hash01(o.seed, k + 40) * (h - 8), 2, 2);
    }
    c.globalAlpha = 1;
    c.beginPath(); c.rect(x + 1, y + 1, w - 2, h - 2);
    this.neonHalo(c, pal.edge, 0.5);
    this.neonCore(c, pal.edge, 0.32, 1.5);
  },

  paintCore(c, o) {
    const x = o.x, y = o.y, r = o.r, pal = this.d.pal;
    c.fillStyle = '#041214';
    c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
    c.strokeStyle = 'rgba(45,255,196,0.14)';
    c.lineWidth = 1.5;
    c.beginPath();
    for (let k = 0; k < 16; k++) { const a = (k / 16) * TAU; c.moveTo(x + Math.cos(a) * r * 0.82, y + Math.sin(a) * r * 0.82); c.lineTo(x + Math.cos(a) * r * 0.95, y + Math.sin(a) * r * 0.95); }
    c.moveTo(x + r * 0.55, y); c.arc(x, y, r * 0.55, 0, TAU);
    c.stroke();
    c.fillStyle = '#020809';
    c.beginPath(); c.arc(x, y, r * 0.42, 0, TAU); c.fill();
    c.beginPath(); c.arc(x, y, r - 1, 0, TAU);
    this.neonHalo(c, pal.edge, 0.9);
    this.neonCore(c, pal.edge, 0.6, 2);
  },

  paintMonolith(c, o) {
    const p = o.pts, n = p.length, pal = this.d.pal;
    // faceted obsidian: each facet shaded by how much it faces the light in the top left
    for (let k = 0; k < n; k++) {
      const a = p[k], b = p[(k + 1) % n];
      const mx = (a[0] + b[0]) / 2 - o.x, my = (a[1] + b[1]) / 2 - o.y, ml = Math.hypot(mx, my) || 1;
      const lit = U.clamp((-mx - my) / (ml * 1.41), -1, 1);
      c.fillStyle = lit > 0.35 ? '#241036' : lit > -0.2 ? '#140820' : '#07020c';
      c.beginPath();
      c.moveTo(o.x, o.y); c.lineTo(a[0], a[1]); c.lineTo(b[0], b[1]);
      c.closePath();
      c.fill();
    }
    c.strokeStyle = pal.edge;
    c.globalAlpha = 0.14;
    c.lineWidth = 1;
    c.beginPath();
    for (let k = 0; k < n; k++) { c.moveTo(o.x, o.y); c.lineTo(p[k][0], p[k][1]); }
    c.stroke();
    c.globalAlpha = 1;
    c.beginPath();
    c.moveTo(p[0][0], p[0][1]);
    for (let k = 1; k < n; k++) c.lineTo(p[k][0], p[k][1]);
    c.closePath();
    this.neonHalo(c, pal.edge, 1);
    this.neonCore(c, pal.edge, 0.5, 2);
  },

  // ---------- rendering, per frame ----------

  drawGround(ctx, v) {
    const S = Game.scale || 1, W = ctx.canvas.width, H = ctx.canvas.height;
    // floor pixels per world unit, and device pixels per floor pixel
    const FS = Math.min(S, FLOOR_MAX_S), k = S / FS;
    const camX = (v.x0 + v.x1) / 2, camY = (v.y0 + v.y1) / 2;
    const tx = (VIEW_W / 2 - camX) * S, ty = (VIEW_H / 2 - camY) * S;
    const Wf = Math.ceil(W / k), Hf = Math.ceil(H / k);
    const fl = this.ensureFloor(Wf, Hf, FS), pc = FLOOR_PC;
    // at full resolution the floor lands on whole device pixels, so every blit is a plain copy; scaled up it keeps
    // the exact offset instead, a rounded one would let the floor swim against the sprites
    const X0 = k === 1 ? -Math.round(tx) : -tx / k, Y0 = k === 1 ? -Math.round(ty) : -ty / k;
    const i0 = Math.floor(X0 / pc), i1 = Math.floor((X0 + Wf - 1) / pc);
    const j0 = Math.floor(Y0 / pc), j1 = Math.floor((Y0 + Hf - 1) / pc);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) this.ensureChunk(fl, i, j);
    this.prepaintRing(fl, i0, i1, j0, j1, X0 - fl.lastX, Y0 - fl.lastY);
    fl.lastX = X0;
    fl.lastY = Y0;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    for (let y = Y0; y < Y0 + Hf;) {
      const ay = ((y % fl.ah) + fl.ah) % fl.ah, h = Math.min(fl.ah - ay, Y0 + Hf - y);
      for (let x = X0; x < X0 + Wf;) {
        const ax = ((x % fl.aw) + fl.aw) % fl.aw, w = Math.min(fl.aw - ax, X0 + Wf - x);
        ctx.drawImage(fl.cv, ax, ay, w, h, (x - X0) * k, (y - Y0) * k, w * k, h * k);
        x += w;
      }
      y += h;
    }
    ctx.setTransform(S, 0, 0, S, tx, ty);
    this.drawGroundFx(ctx, v);
  },

  // fills the ring of chunks around the view within a small time budget, the side the camera moves to first,
  // so a dash in any direction finds its next column painted instead of painting a whole column in one frame
  prepaintRing(fl, i0, i1, j0, j1, mx, my) {
    const t0 = performance.now();
    const firstX = mx >= 0 ? i1 + 1 : i0 - 1, secondX = mx >= 0 ? i0 - 1 : i1 + 1;
    const firstY = my >= 0 ? j1 + 1 : j0 - 1, secondY = my >= 0 ? j0 - 1 : j1 + 1;
    for (let pass = 0; pass < 4; pass++) {
      const col = pass === 0 || pass === 2;
      const line = pass === 0 ? firstX : pass === 1 ? firstY : pass === 2 ? secondX : secondY;
      const a0 = col ? j0 - 1 : i0, a1 = col ? j1 + 1 : i1;
      for (let a = a0; a <= a1; a++) {
        if (col ? this.ensureChunk(fl, line, a) : this.ensureChunk(fl, a, line)) {
          if (performance.now() - t0 > FLOOR_PREPAINT_MS) return;
        }
      }
    }
  },

  // what moves on the floor: ripples, turning glyphs, belts, data packets, rift pulses; all additive
  drawGroundFx(ctx, v) {
    const t = this.t, pal = this.d.pal, list = this.fxGround, id = this.d.id;
    ctx.globalCompositeOperation = 'lighter';
    for (let n = 0; n < list.length; n++) {
      const d = list[n];
      if (d.bx0 > v.x1 || d.by0 > v.y1 || d.bx1 < v.x0 || d.by1 < v.y0) continue;
      switch (d.kind) {
        case 'puddle': {
          const rp = (t * (id === 'streets' ? 0.7 : 0.45) + d.seed * 10) % 1.8;
          if (rp >= 1) break;
          ctx.strokeStyle = d.col;
          ctx.globalAlpha = (1 - rp) * 0.4;
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.ellipse(d.cx + (d.seed - 0.5) * d.rx, d.cy, rp * d.ry * 1.6 + 1, rp * d.ry * 0.8 + 1, 0, 0, TAU);
          ctx.stroke();
          break;
        }
        case 'glyph':
          ctx.strokeStyle = pal.edge2;
          ctx.globalAlpha = 0.16;
          ctx.lineWidth = 7;
          ctx.beginPath();
          ctx.arc(d.cx, d.cy, d.r * 0.78, t * 0.3, t * 0.3 + 1.2);
          ctx.moveTo(d.cx + Math.cos(t * 0.3 + Math.PI) * d.r * 0.78, d.cy + Math.sin(t * 0.3 + Math.PI) * d.r * 0.78);
          ctx.arc(d.cx, d.cy, d.r * 0.78, t * 0.3 + Math.PI, t * 0.3 + Math.PI + 1.2);
          ctx.stroke();
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(d.cx, d.cy, d.r * 0.5, -t * 0.5, -t * 0.5 + 4);
          ctx.stroke();
          break;
        case 'conveyor': {
          const off = (t * 60) % 40;
          ctx.strokeStyle = pal.line;
          ctx.globalAlpha = 0.2;
          ctx.lineWidth = 3;
          ctx.beginPath();
          if (d.vertical) {
            for (let y = d.y + off; y < d.y + d.h - 12; y += 40) { ctx.moveTo(d.x + 10, y); ctx.lineTo(d.x + d.w / 2, y + 12); ctx.lineTo(d.x + d.w - 10, y); }
          } else {
            for (let x = d.x + off; x < d.x + d.w - 12; x += 40) { ctx.moveTo(x, d.y + 10); ctx.lineTo(x + 12, d.y + d.h / 2); ctx.lineTo(x, d.y + d.h - 10); }
          }
          ctx.stroke();
          // parts riding the belt
          const L = d.vertical ? d.h : d.w;
          ctx.fillStyle = '#6a4a2a';
          ctx.globalAlpha = 0.35;
          for (let k = 0; k < 3; k++) {
            const s = (t * 60 + k * L / 3 + d.seed * 200) % (L - 26);
            if (d.vertical) ctx.fillRect(d.x + 16, d.y + s + 4, d.w - 32, 18); else ctx.fillRect(d.x + s + 4, d.y + 16, 18, d.h - 32);
          }
          break;
        }
        case 'vent':
          ctx.globalAlpha = 0.22 + 0.14 * Math.sin(t * 2 + d.seed * 9);
          ctx.drawImage(Glow.soft(id === 'spire' ? '#ff5ad8' : '#ff7a1a'), d.cx - 60, d.cy - 60, 120, 120);
          break;
        case 'floor': {
          ctx.fillStyle = pal.edge;
          ctx.globalAlpha = 0.05;
          const nx = Math.floor(d.w / 61), ny = Math.floor(d.h / 61);
          for (let k = 0; k < 5; k++) {
            if (Math.sin(t * 1.6 + k * 1.7 + d.seed * 20) < 0.3) continue;
            ctx.fillRect(d.x + Math.floor(hash01(d.seed, k) * nx) * 61, d.y + Math.floor(hash01(d.seed, k + 9) * ny) * 61, 61, 61);
          }
          break;
        }
        case 'trench': {
          const len = Math.hypot(d.x2 - d.x1, d.y2 - d.y1), count = Math.floor(len / 170);
          const img = Glow.get(pal.edge);
          ctx.globalAlpha = 1;
          for (let k = 0; k < count; k++) {
            const s = (t * 240 + k * 170 + d.seed * 1000) % len;
            const px = d.x1 + ((d.x2 - d.x1) * s) / len, py = d.y1 + ((d.y2 - d.y1) * s) / len;
            if (px < v.x0 || px > v.x1 || py < v.y0 || py > v.y1) continue;
            ctx.drawImage(img, px - 9, py - 9, 18, 18);
          }
          break;
        }
        case 'glitch':
          if (Math.sin(t * 5 + d.seed * 40) > 0.2) {
            ctx.fillStyle = '#ff2e88';
            ctx.globalAlpha = 0.12;
            const f = Math.floor(t * 12);
            for (let k = 0; k < 7; k++) {
              ctx.fillRect(d.x + hash01(d.seed + f, k) * d.w * 0.8, d.y + hash01(d.seed + f, k + 20) * d.h, 20 + hash01(d.seed, k) * 90, 3 + hash01(d.seed + f, k + 40) * 10);
            }
          }
          break;
        case 'rift': {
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
          break;
        }
        case 'tile': {
          const a = Math.sin(t * 1.5 + d.seed * 30);
          if (a < 0) break;
          ctx.strokeStyle = pal.edge;
          ctx.globalAlpha = 0.2 * a;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(d.pts[0][0], d.pts[0][1]);
          for (let k = 1; k < d.pts.length; k++) ctx.lineTo(d.pts[k][0], d.pts[k][1]);
          ctx.closePath();
          ctx.stroke();
          break;
        }
      }
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  },

  visible(o, v) {
    if (o.kind === 'rect') return o.x < v.x1 && o.x + o.w > v.x0 && o.y < v.y1 && o.y + o.h > v.y0;
    return o.x + o.r > v.x0 && o.x - o.r < v.x1 && o.y + o.r > v.y0 && o.y - o.r < v.y1;
  },

  // bodies and shadows are in the floor cache; this draws only their moving lights, additively
  drawObstacles(ctx, v) {
    const t = this.t, obs = this.obstacles;
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < obs.length; i++) {
      const o = obs[i];
      if (o.dead || !this.visible(o, v)) continue;
      switch (o.style) {
        case 'building': this.buildingFx(ctx, o, t); break;
        case 'car':
          if (o.hazard && Math.sin(t * 5 + o.seed * 7) > 0) {
            ctx.globalAlpha = 0.7;
            const img = Glow.get('#ffb627');
            ctx.drawImage(img, o.x - 6, o.y - 6, 14, 14);
            ctx.drawImage(img, o.x + o.w - 8, o.y + o.h - 8, 14, 14);
          }
          break;
        case 'lamp':
          if (o.flicker) {
            const f = Math.sin(t * 23 + o.seed * 50) + Math.sin(t * 3.1 + o.seed * 9);
            if (f > -0.6) {
              ctx.globalAlpha = f > 0.4 ? 0.9 : 0.4;
              ctx.drawImage(Glow.get('#dfe8ff'), o.x + o.ax * 22 - 13, o.y + o.ay * 22 - 13, 26, 26);
            }
          }
          break;
        case 'pillar': this.pillarFx(ctx, o, t); break;
        case 'machine': {
          const fr = Math.min(o.w, o.h) * 0.2, fx = o.x + o.w * 0.72, fy = o.y + o.h * 0.5;
          ctx.strokeStyle = this.look.mat.blade;
          ctx.globalAlpha = 1;
          ctx.lineWidth = 2;
          ctx.beginPath();
          for (let k = 0; k < 4; k++) {
            const a = t * 5 + (k * TAU) / 4;
            ctx.moveTo(fx, fy);
            ctx.lineTo(fx + Math.cos(a) * fr * 0.9, fy + Math.sin(a) * fr * 0.9);
          }
          ctx.stroke();
          const blink = Math.sin(t * 4 + o.seed * 20) > 0;
          ctx.drawImage(Glow.get(blink ? '#ff3b3b' : '#5dff9a'), o.x + 18, o.y + 18, 16, 16);
          ctx.drawImage(Glow.get(this.d.pal.edge2), o.x + 38, o.y + 18, 14, 14);
          break;
        }
        case 'tank':
          if (o.pulse) {
            ctx.strokeStyle = this.d.pal.edge;
            ctx.globalAlpha = 0.25 + 0.25 * Math.sin(t * 2 + o.seed * 10);
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(o.x, o.y, o.r - 2, 0, TAU);
            ctx.stroke();
          }
          break;
        case 'pipe':
          ctx.fillStyle = this.d.pal.edge;
          ctx.globalAlpha = 0.14 + 0.08 * Math.sin(t * 2 + o.seed * 10);
          if (o.vertical) ctx.fillRect(o.x + o.w * 0.6, o.y, 2, o.h);
          else ctx.fillRect(o.x, o.y + o.h * 0.6, o.w, 2);
          break;
        case 'rack': this.rackFx(ctx, o, t); break;
        case 'cooler': {
          const cx = o.x + o.w / 2, cy = o.y + o.h / 2, r = o.w * 0.34;
          ctx.strokeStyle = this.d.pal.edge;
          ctx.globalAlpha = 0.3;
          ctx.lineWidth = 3;
          ctx.beginPath();
          for (let k = 0; k < 3; k++) {
            const a = t * 7 + (k * TAU) / 3;
            ctx.moveTo(cx, cy);
            ctx.lineTo(cx + Math.cos(a) * r * 0.9, cy + Math.sin(a) * r * 0.9);
          }
          ctx.stroke();
          break;
        }
        case 'core': {
          const pal = this.d.pal, pulse = 0.5 + 0.5 * Math.sin(t * 2.4 + o.seed * 10);
          ctx.globalAlpha = 0.35 + pulse * 0.35;
          ctx.drawImage(Glow.get(pal.edge), o.x - o.r * 1.1, o.y - o.r * 1.1, o.r * 2.2, o.r * 2.2);
          ctx.globalAlpha = 0.7;
          ctx.strokeStyle = pal.edge2;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(o.x, o.y, o.r * 0.7, -t, -t + 2);
          ctx.stroke();
          break;
        }
        case 'monolith': {
          const p = o.pts;
          ctx.strokeStyle = this.d.pal.edge2;
          ctx.globalAlpha = 0.3 + 0.3 * Math.sin(t * 4 + o.seed * 50);
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(p[0][0] * 0.5 + o.x * 0.5, p[0][1] * 0.5 + o.y * 0.5);
          ctx.lineTo(o.x, o.y);
          ctx.lineTo(p[2][0] * 0.6 + o.x * 0.4, p[2][1] * 0.6 + o.y * 0.4);
          ctx.stroke();
          const g = Math.sin(t * 1.8 + o.seed * 30);
          if (g > 0) {
            ctx.strokeStyle = this.d.pal.edge;
            ctx.globalAlpha = 0.3 * g;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(p[0][0], p[0][1]);
            for (let k = 1; k < p.length; k++) ctx.lineTo(p[k][0], p[k][1]);
            ctx.closePath();
            ctx.stroke();
          }
          break;
        }
      }
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  },

  buildingFx(ctx, o, t) {
    const f = o.feat;
    // fans on the roof units in one path
    ctx.strokeStyle = 'rgba(150,170,240,0.22)';
    ctx.globalAlpha = 1;
    ctx.lineWidth = 2;
    ctx.beginPath();
    let fans = 0;
    for (let k = 0; k < f.length; k++) {
      const u = f[k];
      if (u.k !== 'ac') continue;
      const a = t * 4 + u.a, cx = u.x + 18, cy = u.y + 14;
      ctx.moveTo(cx + Math.cos(a) * 8, cy + Math.sin(a) * 8);
      ctx.lineTo(cx - Math.cos(a) * 8, cy - Math.sin(a) * 8);
      ctx.moveTo(cx - Math.sin(a) * 8, cy + Math.cos(a) * 8);
      ctx.lineTo(cx + Math.sin(a) * 8, cy - Math.cos(a) * 8);
      fans++;
    }
    if (fans) ctx.stroke();
    // skylights that switch on and off
    for (let k = 0; k < f.length; k++) {
      const u = f[k];
      if (u.k !== 'sky' || !u.blink || Math.sin(t * (0.5 + u.w * 0.01) + u.x) < -0.3) continue;
      ctx.fillStyle = u.col;
      ctx.globalAlpha = 0.3;
      ctx.fillRect(u.x, u.y, u.w, u.h);
    }
    if (o.blink >= 0 && Math.sin(t * 2.4 + o.blink) > 0.75) {
      ctx.fillStyle = '#ff3b3b';
      ctx.globalAlpha = 0.9;
      ctx.fillRect(o.x + 5, o.y + 5, 3, 3);
      ctx.fillRect(o.x + o.w - 8, o.y + o.h - 8, 3, 3);
      ctx.globalAlpha = 0.5;
      const img = Glow.get('#ff3b3b');
      ctx.drawImage(img, o.x - 2, o.y - 2, 17, 17);
      ctx.drawImage(img, o.x + o.w - 15, o.y + o.h - 15, 17, 17);
    }
    if (o.unstable) {
      // the neon trim buzzes and drops out now and then
      const glitch = Math.sin(t * 13 + o.seed * 90) > 0.97 ? 0.15 : 1;
      ctx.globalAlpha = (0.55 + 0.25 * Math.sin(t * 2.5 + o.seed * 40)) * glitch;
      ctx.strokeStyle = o.neon;
      ctx.lineWidth = 2.5;
      this.sidesPath(ctx, o);
      ctx.stroke();
    }
    const s = o.sign;
    if (s && s.flick) {
      const on = Math.sin(t * 9 + o.seed * 70) + Math.sin(t * 2.3 + o.seed * 11);
      if (on > -0.8) {
        ctx.globalAlpha = on > 0.2 ? 1 : 0.35;
        ctx.drawImage(this.signSprite(s), s.x - 12, s.y - 12, s.w + 24, s.h + 24);
      }
    }
  },

  pillarFx(ctx, o, t) {
    const id = this.d.id;
    if (id === 'spire') {
      // aviation beacon on each mast
      const on = (t * 0.8 + o.seed * 3) % 1.6 < 0.22;
      if (!on) return;
      ctx.globalAlpha = 0.9;
      ctx.drawImage(Glow.get('#ff3b3b'), o.x - 11, o.y - 11, 22, 22);
      return;
    }
    ctx.globalAlpha = id === 'sublevel' ? 0.2 + 0.12 * Math.sin(t * 2 + o.seed * 10) : 0.35 + 0.2 * Math.sin(t * 3 + o.seed * 10);
    ctx.drawImage(Glow.get(o.color), o.x - o.r, o.y - o.r, o.r * 2, o.r * 2);
    if (id === 'streets') {
      ctx.strokeStyle = o.color;
      ctx.globalAlpha = 0.6;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(o.x, o.y, o.r * 0.45, t * 2 + o.seed * 9, t * 2 + o.seed * 9 + 3.6);
      ctx.stroke();
    }
  },

  // a handful of lit leds per rack, reshuffled five times a second
  rackFx(ctx, o, t) {
    if (this.d.id === 'spire') {
      const L = o.vertical ? o.h : o.w, s = ((t * 40 + o.seed * 300) % (L - 20)) + 10;
      ctx.fillStyle = this.d.pal.edge2;
      ctx.globalAlpha = 0.5;
      if (o.vertical) ctx.fillRect(o.x + o.w / 2 - 1, o.y + s, 2, 8); else ctx.fillRect(o.x + s, o.y + o.h / 2 - 1, 8, 2);
      return;
    }
    const pal = this.d.pal, L = o.vertical ? o.h : o.w, slots = Math.floor((L - 22) / 16) + 1;
    const f = Math.floor(t * 5);
    ctx.globalAlpha = 1;
    for (let k = 0; k < 7; k++) {
      const i = Math.floor(hash01(o.seed + ((f + k * 3) % 13), k) * slots), lane = k & 1, s = 12 + i * 16;
      ctx.fillStyle = (i + lane) % 5 === 0 ? '#ff2e88' : lane ? pal.edge2 : pal.edge;
      if (o.vertical) ctx.fillRect(o.x + 14 + lane * 22, o.y + s, 6, 3); else ctx.fillRect(o.x + s, o.y + 14 + lane * 22, 3, 6);
    }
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

  // the three skyline canvases (about 10 MB) are freed while a run holds the floor cache and rebuilt for the menu
  releaseMenu() {
    for (const L of this.menuLayers) { L.canvas.width = 0; L.canvas.height = 0; }
    this.menuLayers = [];
  },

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
    if (this.floor) this.releaseFloor();
    if (!this.menuLayers.length) this.buildMenuLayers();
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
