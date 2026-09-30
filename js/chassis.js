'use strict';
// how the player android looks: the chassis turns into a bigger model every five levels (MK I..VIII) and the levels
// between light up pips around the core. the body is prerendered once per level, only glows and thrusters are live

// the chassis becomes the next model at these levels
const CHASSIS_TIERS = [1, 5, 10, 15, 20, 25, 30, 35];
const CHASSIS_MK = ['MK I', 'MK II', 'MK III', 'MK IV', 'MK V', 'MK VI', 'MK VII', 'MK VIII'];
// levels between two models, each lights one pip around the core
const CHASSIS_PIPS = 4;
// the player is always in focus, so its body is supersampled more than enemy sprites
const CHASSIS_SS = 3;
// setLineDash copies its argument, so the halo dash is shared
const HALO_DASH = [5, 9];
const HALO_NO_DASH = [];
// a new model assembles itself: energy gathers (charge), a scan beam rebuilds the body front to back (build),
// a shockwave marks the finished model (burst), then the fresh plating cools down. times in seconds from the start
const MORPH_CHARGE = 0.4, MORPH_BUILD = 0.95, MORPH_END = 1.55;
// shield bubble: boot-up and shatter animations
const SHIELD_UP_T = 0.6, SHIELD_BREAK_T = 0.5;
const SHIELD_COLOR = '#7ad7ff';

// a circle as a flat point list, for round parts in the tables below
function chCircle(x, y, r, n) {
  const pts = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU;
    pts.push(x + Math.cos(a) * r, y + Math.sin(a) * r);
  }
  return pts;
}

// body designs in body radii: x forward along the aim, y to the right, the left side is mirrored.
// hull and head are the right half of an outline across the centre line (front to back), every other part is a
// closed shape on the right side. lines, veins and lights are flat lists, nozzles and tips are x/y pairs.
// models: MK II shoulders + panel lines, MK III fins, MK IV outer shell + trim lights + second nozzle pair,
// MK V wings, MK VI energy veins + orbiting motes, MK VII rear wings + crest, MK VIII ascension colour + halo
const CHASSIS_DEFS = {
  unit07: {
    hull: [1.0, 0, 0.9, 0.34, 0.58, 0.7, 0.05, 0.88, -0.55, 0.8, -0.9, 0.48, -0.98, 0],
    head: [0.98, 0, 0.92, 0.3, 0.64, 0.44, 0.4, 0.36, 0.34, 0],
    visor: 'bar', visorX: 0.76, visorW: 0.27,
    lines: [0.3, 0.12, 0.1, 0.55, -0.35, 0.32, -0.8, 0.36, -0.35, 0.32, -0.12, 0.72],
    shoulder: [[0.4, 0.62, 0.22, 1.02, -0.35, 1.08, -0.56, 0.76, -0.22, 0.6]],
    stripes: [0.12, 0.8, -0.3, 0.9],
    fin: [[-0.42, 0.8, -0.98, 1.24, -1.22, 1.2, -0.86, 0.66]],
    wing: [[-0.08, 0.98, -0.3, 1.72, -0.62, 2.0, -0.96, 1.96, -1.12, 1.56, -0.76, 0.96]],
    wingLines: [-0.2, 1.12, -0.62, 1.86, -0.52, 1.08, -0.98, 1.72],
    wing2: [[-0.52, 1.3, -0.94, 2.3, -1.34, 2.26, -1.4, 1.72, -1.02, 1.12]],
    crest: [[0.84, 0.24, 1.36, 0.36, 1.24, 0.46, 0.78, 0.4]],
    veins: [[-0.3, 0.2, -0.42, 0.62, -0.62, 1.3, -0.74, 1.86]],
    lights: [0.9, 0.34, 0.05, 0.88, -0.9, 0.48],
    nozzles: [-0.98, 0.26, -0.9, 0.6],
    tips: [-0.62, 2.0, -0.94, 2.3],
    core: 'hex', coreX: -0.12, coreR: 0.25,
    ascend: '#ffe36e',
  },
  kira: {
    hull: [1.3, 0, 0.6, 0.28, -0.1, 0.52, -0.84, 0.92, -0.66, 0.44, -0.8, 0.16, -0.62, 0],
    visor: 'chevron', visorX: 1.0, visorW: 0.22,
    lines: [0.46, 0.1, -0.3, 0.42, 0.0, 0.06, -0.55, 0.62],
    shoulder: [[0.26, 0.42, -0.04, 0.84, -0.46, 1.0, -0.3, 0.62]],
    stripes: [0.1, 0.56, -0.3, 0.84],
    fin: [[-0.58, 0.38, -1.42, 0.64, -0.8, 0.16]],
    wing: [[0.06, 0.5, -0.24, 1.56, -0.62, 1.96, -0.52, 1.2, -0.8, 0.86]],
    wingLines: [-0.1, 0.8, -0.5, 1.72],
    wing2: [[-0.34, 0.9, -0.96, 1.92, -1.48, 2.12, -1.02, 1.2]],
    crest: [[0.76, 0.24, 1.58, 0.44, 1.38, 0.5, 0.6, 0.34]],
    veins: [[-0.12, 0.12, -0.3, 0.52, -0.46, 1.3, -0.6, 1.88]],
    lights: [0.6, 0.28, -0.84, 0.92, -0.66, 0.44],
    nozzles: [-0.66, 0.22, -0.8, 0.6],
    tips: [-0.62, 1.96, -1.48, 2.12],
    core: 'diamond', coreX: 0.0, coreR: 0.22,
    ascend: '#c9b8ff',
  },
  titan: {
    hull: [0.95, 0, 0.95, 0.52, 0.66, 0.86, -0.66, 0.86, -0.95, 0.58, -0.95, 0],
    treads: [0.8, 0.86, 0.8, 1.2, -0.84, 1.2, -0.84, 0.86],
    head: [1.0, 0, 1.0, 0.44, 0.66, 0.54, 0.46, 0.4, 0.46, 0],
    visor: 'slit', visorX: 0.82, visorW: 0.34,
    lines: [0.32, 0.3, -0.52, 0.3, -0.52, 0.3, -0.52, 0.8, 0.32, 0.3, 0.32, 0.8],
    shoulder: [[0.5, 0.72, 0.5, 1.32, -0.6, 1.32, -0.76, 1.12, -0.76, 0.72]],
    stripes: [0.3, 1.2, -0.5, 1.2],
    fin: [[-0.62, 0.18, -0.62, 0.52, -1.16, 0.52, -1.16, 0.18]],
    wing: [[0.36, 1.26, 0.36, 1.78, -0.66, 1.78, -0.88, 1.52, -0.88, 1.26]],
    pods: [0.18, 1.52, -0.14, 1.52, -0.46, 1.52],
    wing2: [[0.12, 1.78, 0.02, 2.14, -0.92, 2.14, -1.08, 1.78]],
    crest: [[0.98, 0.16, 1.32, 0.22, 1.32, 0.44, 1.0, 0.5]],
    veins: [[-0.3, 0.3, -0.3, 0.8, -0.3, 1.5]],
    lights: [0.95, 0.52, 0.66, 0.86, -0.95, 0.58],
    nozzles: [-1.14, 0.35, -0.96, 0.7],
    tips: [0.02, 2.14, -0.92, 2.14],
    core: 'square', coreX: -0.12, coreR: 0.27,
    ascend: '#ff6a3d',
  },
  vesper: {
    hull: [1.0, 0, 0.92, 0.38, 0.7, 0.7, 0.36, 0.92, -0.1, 0.98, -0.52, 0.86, -0.84, 0.54, -0.98, 0.2, -1.0, 0],
    visor: 'lens', visorX: 0.5, visorW: 0.3,
    lines: [0.14, 0.38, -0.46, 0.56, -0.24, 0.1, -0.74, 0.22],
    shoulder: [chCircle(-0.06, 0.96, 0.3, 10)],
    stripes: [-0.06, 0.8, -0.06, 1.12],
    fin: [[-0.7, 0.3, -1.42, 0.58, -1.46, 0.5, -0.76, 0.2], [-0.84, 0.08, -1.52, 0.2, -1.52, 0.12, -0.86, 0.02]],
    wing: [[0.36, 0.86, 0.3, 1.56, 0.06, 1.76, -0.16, 1.32, 0.0, 0.96], [-0.3, 0.96, -0.56, 1.62, -0.86, 1.72, -0.92, 1.22, -0.64, 0.82]],
    wingLines: [0.18, 1.0, 0.12, 1.6, -0.5, 1.0, -0.8, 1.6],
    wing2: [[-0.1, 1.76, -0.56, 2.22, -1.12, 2.06, -0.96, 1.74, -0.56, 1.88]],
    crest: [[1.02, 0.12, 1.3, 0.32, 1.22, 0.62, 1.08, 0.56, 1.14, 0.36, 0.95, 0.22]],
    veins: [[-0.36, 0.3, -0.52, 0.86, -0.72, 1.46, -0.84, 1.68]],
    lights: [-1.46, 0.5, -1.52, 0.16, 0.7, 0.7],
    nozzles: [-0.98, 0.26, -0.8, 0.6],
    tips: [0.06, 1.76, -0.56, 2.22],
    core: 'ring', coreX: -0.2, coreR: 0.26,
    ascend: '#7ad7ff',
  },
};

// closed shape from a flat point list; sy -1 mirrors it to the left side, k scales it
function chShape(ctx, pts, R, sy, k) {
  ctx.beginPath();
  for (let i = 0; i < pts.length; i += 2) {
    const x = pts[i] * R * k, y = pts[i + 1] * R * k * sy;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

// outline across the centre line: the right half front to back, then the mirrored half back to front
function chSym(ctx, pts, R, k) {
  ctx.beginPath();
  for (let i = 0; i < pts.length; i += 2) {
    const x = pts[i] * R * k, y = pts[i + 1] * R * k;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  for (let i = pts.length - 4; i >= 2; i -= 2) ctx.lineTo(pts[i] * R * k, -pts[i + 1] * R * k);
  ctx.closePath();
}

// line segments (x1, y1, x2, y2, ...) on both sides
function chLines(ctx, pts, R) {
  ctx.beginPath();
  for (let s = -1; s <= 1; s += 2) {
    for (let i = 0; i + 3 < pts.length; i += 4) {
      ctx.moveTo(pts[i] * R, pts[i + 1] * R * s);
      ctx.lineTo(pts[i + 2] * R, pts[i + 3] * R * s);
    }
  }
}

// open polylines on both sides
function chPolylines(ctx, list, R) {
  ctx.beginPath();
  for (let s = -1; s <= 1; s += 2) {
    for (const pts of list) {
      for (let i = 0; i < pts.length; i += 2) {
        if (i === 0) ctx.moveTo(pts[i] * R, pts[i + 1] * R * s); else ctx.lineTo(pts[i] * R, pts[i + 1] * R * s);
      }
    }
  }
}

// neon look: dark fill with a coloured bloom, then the glowing outline
function chPaint(ctx, fill, edge, lw, blur) {
  ctx.shadowColor = edge;
  ctx.shadowBlur = blur;
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.shadowBlur = blur * 0.5;
  ctx.strokeStyle = edge;
  ctx.lineWidth = lw;
  ctx.stroke();
  ctx.shadowBlur = 0;
}

// every mirrored copy of the parts in a list
function chParts(ctx, list, R, fill, edge, lw, blur) {
  for (const pts of list) {
    for (let s = -1; s <= 1; s += 2) {
      chShape(ctx, pts, R, s, 1);
      chPaint(ctx, fill, edge, lw, blur);
    }
  }
}

const Chassis = {
  // the prerendered body of the current look, rebuilt only when a level changes it; held keeps the previous
  // model alive while the next one assembles, so at most three canvases exist
  sprite: null,
  held: null,
  canvases: [],
  shieldSprite: null,

  tier(level) {
    let t = 0;
    while (t + 1 < CHASSIS_TIERS.length && level >= CHASSIS_TIERS[t + 1]) t++;
    return t;
  },

  // lit pips: levels since the current model; the last model fills its ring and stays full
  pips(level) {
    return U.clamp(level - CHASSIS_TIERS[this.tier(level)], 0, CHASSIS_PIPS);
  },

  // every model is drawn a little bigger; the hitbox (p.r) stays the same
  scale(tier) { return 1 + 0.05 * tier; },

  // the level the chassis shows: it follows the real level once play resumes after the cards, so a new model
  // assembles in view instead of popping in behind the level-up screen
  lookOf(p) { return p.lookLevel >= 0 ? p.lookLevel : p.level; },

  // visual body radius in px
  bodyR(p) { return p.r * this.scale(this.tier(this.lookOf(p))); },

  def(id) { return Object.hasOwn(CHASSIS_DEFS, id) ? CHASSIS_DEFS[id] : CHASSIS_DEFS.unit07; },

  bodyFor(p) {
    const lv = this.lookOf(p);
    const tier = this.tier(lv), pips = this.pips(lv), id = p.char.id;
    let s = this.sprite;
    if (s && s.id === id && s.tier === tier && s.pips === pips && s.r === p.r) return s;
    const R = p.r * this.scale(tier);
    const half = Math.ceil(R * 2.6 + 8);
    // reuse a canvas that neither the outgoing look nor a running assembly still shows
    let c = null;
    for (const k of this.canvases) if ((!s || k !== s.c) && (!this.held || k !== this.held.c)) { c = k; break; }
    if (!c) {
      c = document.createElement('canvas');
      this.canvases.push(c);
    }
    c.width = c.height = half * 2 * CHASSIS_SS;
    const ctx = c.getContext('2d');
    ctx.setTransform(CHASSIS_SS, 0, 0, CHASSIS_SS, half * CHASSIS_SS, half * CHASSIS_SS);
    this.drawBody(ctx, p.char, R, tier, pips, CHASSIS_SS);
    s = this.sprite = { c, half, id, tier, pips, r: p.r };
    return s;
  },

  // the whole static body in its local frame. ss is the canvas pixels per unit, shadow blur is not scaled by transforms
  drawBody(ctx, c, R, tier, pips, ss) {
    const d = this.def(c.id);
    const col = c.color, acc = c.accent;
    const edge = tier >= 6 ? U.mix(col, '#ffffff', 0.22) : col;
    const trim = tier >= 7 ? d.ascend : acc;
    const dark = U.mix(col, '#03050b', 0.88), plate = U.mix(col, '#08101f', 0.74), plate2 = U.mix(col, '#0c1628', 0.58);
    const lw = Math.max(1.5, R * 0.1) + 0.08 * tier;
    const blur = (3 + 0.55 * tier) * ss;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    if (tier >= 6) {
      chParts(ctx, d.wing2, R, dark, trim, lw * 0.9, blur);
    }
    if (tier >= 4) {
      const wg = ctx.createLinearGradient(0, 0, -R, R * 2);
      wg.addColorStop(0, plate2);
      wg.addColorStop(1, dark);
      chParts(ctx, d.wing, R, wg, edge, lw, blur);
      if (d.wingLines) {
        chLines(ctx, d.wingLines, R);
        ctx.strokeStyle = U.rgba(col, 0.55);
        ctx.lineWidth = lw * 0.55;
        ctx.stroke();
      }
      if (d.pods) {
        ctx.fillStyle = tier >= 7 ? d.ascend : col;
        ctx.shadowColor = col;
        ctx.shadowBlur = blur;
        ctx.beginPath();
        for (let s = -1; s <= 1; s += 2) {
          for (let i = 0; i < d.pods.length; i += 2) {
            const x = d.pods[i] * R, y = d.pods[i + 1] * R * s;
            ctx.moveTo(x + R * 0.1, y);
            ctx.arc(x, y, R * 0.1, 0, TAU);
          }
        }
        ctx.fill();
        ctx.shadowBlur = 0;
      }
    }
    if (tier >= 2) chParts(ctx, d.fin, R, plate, edge, lw * 0.9, blur);

    // exhaust housings, the second pair from MK IV
    const nozzles = tier >= 3 ? 4 : 2;
    for (let i = 0; i < nozzles; i += 2) {
      for (let s = -1; s <= 1; s += 2) {
        const x = d.nozzles[i] * R, y = d.nozzles[i + 1] * R * s;
        ctx.beginPath();
        ctx.rect(x - R * 0.16, y - R * 0.12, R * 0.32, R * 0.24);
        chPaint(ctx, plate2, edge, lw * 0.7, blur * 0.5);
        ctx.fillStyle = acc;
        ctx.fillRect(x - R * 0.2, y - R * 0.06, R * 0.08, R * 0.12);
      }
    }

    if (d.treads) {
      for (let s = -1; s <= 1; s += 2) {
        chShape(ctx, d.treads, R, s, 1);
        chPaint(ctx, dark, edge, lw * 0.8, blur * 0.6);
        ctx.beginPath();
        for (let x = d.treads[4] + 0.12; x < d.treads[0]; x += 0.2) {
          ctx.moveTo(x * R, d.treads[1] * R * s);
          ctx.lineTo(x * R, d.treads[3] * R * s);
        }
        ctx.strokeStyle = U.rgba(col, 0.4);
        ctx.lineWidth = lw * 0.6;
        ctx.stroke();
      }
    }

    if (tier >= 3) {
      chSym(ctx, d.hull, R, 1.16);
      chPaint(ctx, plate, edge, lw * 0.8, blur);
    }

    const hg = ctx.createRadialGradient(R * 0.3, 0, R * 0.05, 0, 0, R * 1.1);
    hg.addColorStop(0, plate2);
    hg.addColorStop(0.5, plate);
    hg.addColorStop(1, dark);
    chSym(ctx, d.hull, R, 1);
    chPaint(ctx, hg, edge, lw, blur);
    // bevel: a faint inner outline gives the plate some depth
    chSym(ctx, d.hull, R, 0.8);
    ctx.strokeStyle = 'rgba(255,255,255,0.1)';
    ctx.lineWidth = lw * 0.6;
    ctx.stroke();

    if (tier >= 1) {
      chLines(ctx, d.lines, R);
      ctx.strokeStyle = U.rgba(col, 0.45);
      ctx.lineWidth = lw * 0.5;
      ctx.stroke();
      const sg = ctx.createLinearGradient(R * 0.4, 0, -R * 0.6, 0);
      sg.addColorStop(0, plate2);
      sg.addColorStop(1, plate);
      chParts(ctx, d.shoulder, R, sg, edge, lw, blur);
      chLines(ctx, d.stripes, R);
      ctx.strokeStyle = trim;
      ctx.shadowColor = col;
      ctx.shadowBlur = blur;
      ctx.lineWidth = lw * 0.9;
      ctx.stroke();
      ctx.shadowBlur = 0;
    }

    if (tier >= 6) chParts(ctx, d.crest, R, plate2, trim, lw, blur);

    if (d.head) {
      chSym(ctx, d.head, R, 1);
      chPaint(ctx, plate2, edge, lw * 0.9, blur * 0.6);
    }
    this.drawVisor(ctx, d, R, col, acc, lw, blur);

    if (tier >= 5) {
      chPolylines(ctx, d.veins, R);
      ctx.strokeStyle = tier >= 7 ? d.ascend : col;
      ctx.shadowColor = col;
      ctx.shadowBlur = blur * 1.2;
      ctx.lineWidth = lw * 0.55;
      ctx.stroke();
      ctx.shadowBlur = 0;
    }

    if (tier >= 3) {
      ctx.fillStyle = trim;
      ctx.shadowColor = col;
      ctx.shadowBlur = blur;
      ctx.beginPath();
      for (let s = -1; s <= 1; s += 2) {
        for (let i = 0; i < d.lights.length; i += 2) {
          const x = d.lights[i] * R, y = d.lights[i + 1] * R * s;
          ctx.moveTo(x + R * 0.06, y);
          ctx.arc(x, y, R * 0.06, 0, TAU);
        }
      }
      ctx.fill();
      ctx.shadowBlur = 0;
    }

    this.drawCore(ctx, d, R, col, acc, lw, blur, tier, pips);
  },

  drawVisor(ctx, d, R, col, acc, lw, blur) {
    const x = d.visorX * R, w = d.visorW * R;
    ctx.shadowColor = col;
    ctx.shadowBlur = blur * 1.2;
    ctx.strokeStyle = acc;
    ctx.fillStyle = acc;
    if (d.visor === 'bar' || d.visor === 'slit') {
      ctx.lineWidth = R * (d.visor === 'slit' ? 0.14 : 0.1);
      ctx.beginPath();
      ctx.moveTo(x, -w);
      ctx.lineTo(x, w);
      ctx.stroke();
    } else if (d.visor === 'chevron') {
      ctx.lineWidth = R * 0.09;
      ctx.beginPath();
      ctx.moveTo(x - R * 0.38, -w);
      ctx.lineTo(x, 0);
      ctx.lineTo(x - R * 0.38, w);
      ctx.stroke();
    } else {
      ctx.shadowBlur = blur * 0.6;
      ctx.fillStyle = U.mix(col, '#02040a', 0.8);
      ctx.beginPath();
      ctx.arc(x, 0, w, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = col;
      ctx.lineWidth = lw;
      ctx.stroke();
      ctx.shadowBlur = blur * 1.2;
      ctx.fillStyle = acc;
      ctx.beginPath();
      ctx.arc(x + w * 0.2, 0, w * 0.42, 0, TAU);
      ctx.fill();
    }
    ctx.shadowBlur = 0;
  },

  drawCore(ctx, d, R, col, acc, lw, blur, tier, pips) {
    const x = d.coreX * R, r = d.coreR * R;
    ctx.shadowColor = col;
    ctx.shadowBlur = blur * 1.3;
    ctx.fillStyle = col;
    ctx.beginPath();
    if (d.core === 'hex') {
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * TAU;
        if (k === 0) ctx.moveTo(x + Math.cos(a) * r, Math.sin(a) * r); else ctx.lineTo(x + Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath();
    } else if (d.core === 'diamond') {
      ctx.moveTo(x + r * 1.3, 0);
      ctx.lineTo(x, r);
      ctx.lineTo(x - r * 1.1, 0);
      ctx.lineTo(x, -r);
      ctx.closePath();
    } else if (d.core === 'square') {
      ctx.rect(x - r, -r, r * 2, r * 2);
    } else {
      ctx.arc(x, 0, r, 0, TAU);
    }
    ctx.fill();
    ctx.fillStyle = acc;
    ctx.beginPath();
    ctx.arc(x, 0, r * 0.45, 0, TAU);
    ctx.fill();
    if (d.core === 'ring' || tier >= 2) {
      ctx.strokeStyle = acc;
      ctx.lineWidth = lw * 0.5;
      ctx.beginPath();
      ctx.arc(x, 0, r * 0.72, 0, TAU);
      ctx.stroke();
    }

    // one pip per level since the last model; a full ring on the last model turns into the ascension colour
    const pr = r + R * 0.17;
    const full = tier === CHASSIS_TIERS.length - 1 && pips === CHASSIS_PIPS;
    ctx.lineWidth = R * 0.09;
    ctx.lineCap = 'butt';
    for (let k = 0; k < CHASSIS_PIPS; k++) {
      const a = -Math.PI * 0.75 + (k / CHASSIS_PIPS) * TAU;
      const lit = k < pips;
      ctx.strokeStyle = full ? d.ascend : lit ? acc : U.rgba(col, 0.22);
      ctx.shadowBlur = lit ? blur : 0;
      ctx.beginPath();
      ctx.arc(x, 0, pr, a - 0.5, a + 0.5);
      ctx.stroke();
    }
    ctx.lineCap = 'round';
    ctx.shadowBlur = 0;
  },

  // body, thrusters, mounted weapons and glows for one frame
  draw(ctx, p, g) {
    const t = g.time, tier = this.tier(this.lookOf(p));
    const R = p.r * this.scale(tier);
    const c = p.char, d = this.def(c.id);
    const spr = this.bodyFor(p);
    const blink = p.invuln > 0 && p.dashT <= 0 && Math.floor(t * 22) % 2 === 0;
    const a0 = blink ? 0.45 : 1;

    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.beginPath();
    ctx.ellipse(p.x + 4, p.y + R * 0.95, R * (tier >= 4 ? 1.7 : 1.2), R * 0.48, 0, 0, TAU);
    ctx.fill();

    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.5 + 0.03 * tier;
    const soft = R * (3.4 + 0.2 * tier);
    ctx.drawImage(Glow.soft(c.color), p.x - soft, p.y - soft, soft * 2, soft * 2);
    if (tier >= 5) this.drawHalo(ctx, p, t, R, tier, c, d, a0);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';

    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.aim);
    this.drawThrust(ctx, p, t, R, tier, c, d, a0);
    ctx.globalAlpha = a0;
    Armory.drawMounted(ctx, p, g, R, 'under');
    const h = spr.half;
    if (p.morphT >= 0 && this.held) this.drawMorph(ctx, p, spr, R, c, a0);
    else ctx.drawImage(spr.c, -h, -h, h * 2, h * 2);
    Armory.drawMounted(ctx, p, g, R, 'over');

    ctx.globalCompositeOperation = 'lighter';
    const pulse = 0.75 + 0.25 * Math.sin(t * 6);
    const cr = R * (0.8 + 0.06 * tier);
    ctx.globalAlpha = a0 * pulse * 0.9;
    ctx.drawImage(Glow.get(c.color), d.coreX * R - cr, -cr, cr * 2, cr * 2);
    if (tier >= 6) {
      const tr = R * 0.5;
      const tg = Glow.get(tier >= 7 ? d.ascend : c.accent);
      for (let i = 0; i < d.tips.length; i += 2) {
        ctx.globalAlpha = a0 * (0.55 + 0.45 * Math.sin(t * 5 + i));
        ctx.drawImage(tg, d.tips[i] * R - tr, d.tips[i + 1] * R - tr, tr * 2, tr * 2);
        ctx.drawImage(tg, d.tips[i] * R - tr, -d.tips[i + 1] * R - tr, tr * 2, tr * 2);
      }
    }
    if (p.pipT > 0) {
      // the pip a normal level lights up flares once
      const k = p.pipT / 0.6, pa = -Math.PI * 0.75 + (p.pipIdx / CHASSIS_PIPS) * TAU, pr = (d.coreR + 0.17) * R;
      const fs = R * (0.5 + 1.1 * (1 - k));
      ctx.globalAlpha = a0 * k;
      ctx.drawImage(Glow.get(c.accent), d.coreX * R + Math.cos(pa) * pr - fs, Math.sin(pa) * pr - fs, fs * 2, fs * 2);
    }
    if (p.hurtT > 0) {
      ctx.globalAlpha = p.hurtT / 0.3;
      ctx.drawImage(Glow.get('#ff2a55'), -R * 2.2, -R * 2.2, R * 4.4, R * 4.4);
    }
    ctx.restore();
    if (p.morphT >= 0) this.drawMorphFx(ctx, p, R, c, a0);
  },

  // the body while a new model assembles, in the local frame. the old model stays behind the scan beam,
  // the new one appears in front of it and glows while its plating settles
  drawMorph(ctx, p, spr, R, c, a0) {
    const m = p.morphT, old = this.held, h = spr.half, oh = old.half;
    if (m < MORPH_CHARGE) {
      const k = m / MORPH_CHARGE;
      ctx.drawImage(old.c, -oh, -oh, oh * 2, oh * 2);
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = a0 * 0.7 * k * (0.8 + 0.2 * Math.sin(m * 60));
      ctx.drawImage(old.c, -oh, -oh, oh * 2, oh * 2);
    } else if (m < MORPH_BUILD) {
      const k = U.easeInOut((m - MORPH_CHARGE) / (MORPH_BUILD - MORPH_CHARGE));
      const ext = Math.max(h, oh), sx = ext - 2 * ext * k;
      ctx.save();
      ctx.beginPath();
      ctx.rect(-ext, -ext, sx + ext, ext * 2);
      ctx.clip();
      ctx.drawImage(old.c, -oh, -oh, oh * 2, oh * 2);
      ctx.restore();
      ctx.save();
      ctx.beginPath();
      ctx.rect(sx, -ext, ext - sx, ext * 2);
      ctx.clip();
      ctx.drawImage(spr.c, -h, -h, h * 2, h * 2);
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = a0 * 0.65;
      ctx.drawImage(spr.c, -h, -h, h * 2, h * 2);
      ctx.restore();
      // the scan beam itself
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = a0;
      ctx.drawImage(Glow.get(c.color), sx - R * 0.5, -ext, R, ext * 2);
      ctx.strokeStyle = c.accent;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(sx, -ext * 0.85);
      ctx.lineTo(sx, ext * 0.85);
      ctx.stroke();
    } else {
      const k = (m - MORPH_BUILD) / (MORPH_END - MORPH_BUILD);
      ctx.drawImage(spr.c, -h, -h, h * 2, h * 2);
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = a0 * 0.8 * (1 - k) * (1 - k);
      ctx.drawImage(spr.c, -h, -h, h * 2, h * 2);
    }
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = a0;
  },

  // world-space part of the assembly: rings gather into the core, then a shockwave leaves the finished model
  drawMorphFx(ctx, p, R, c, a0) {
    const m = p.morphT;
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineWidth = 2;
    if (m < MORPH_BUILD) {
      ctx.strokeStyle = c.color;
      ctx.beginPath();
      for (let k = 0; k < 3; k++) {
        const f = ((m / MORPH_BUILD) * 1.6 + k / 3) % 1;
        const rr = R * (4.6 - 3.8 * f);
        ctx.moveTo(p.x + rr, p.y);
        ctx.arc(p.x, p.y, rr, 0, TAU);
      }
      ctx.globalAlpha = a0 * 0.45;
      ctx.stroke();
      const cs = R * (1 + 2.2 * Math.min(1, m / MORPH_CHARGE));
      ctx.globalAlpha = a0 * 0.8;
      ctx.drawImage(Glow.get(c.accent), p.x - cs, p.y - cs, cs * 2, cs * 2);
    } else {
      const k = (m - MORPH_BUILD) / (MORPH_END - MORPH_BUILD);
      const e = U.easeOutCubic(k);
      ctx.strokeStyle = c.accent;
      ctx.globalAlpha = a0 * (1 - k);
      ctx.lineWidth = 3 * (1 - k) + 1;
      ctx.beginPath();
      ctx.arc(p.x, p.y, R * (1.2 + 4.5 * e), 0, TAU);
      ctx.stroke();
      ctx.strokeStyle = c.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, R * (1 + 2.6 * e), 0, TAU);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  },

  shieldR(p) {
    const tier = this.tier(this.lookOf(p));
    return this.bodyR(p) * (tier >= 6 ? 2.55 : tier >= 4 ? 2.25 : 1.75);
  },

  // honeycomb energy bubble, bright at the rim and nearly clear in the middle; drawn additively and turned slowly
  buildShield() {
    const U0 = 64, SS = 2, half = U0 + 14;
    const c = document.createElement('canvas');
    c.width = c.height = half * 2 * SS;
    const ctx = c.getContext('2d');
    ctx.setTransform(SS, 0, 0, SS, half * SS, half * SS);
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, U0, 0, TAU);
    ctx.clip();
    const hs = 8.5, w = hs * Math.sqrt(3);
    ctx.beginPath();
    for (let row = -9; row <= 9; row++) {
      for (let col = -6; col <= 6; col++) {
        const cx = col * w + (row & 1 ? w / 2 : 0), cy = row * hs * 1.5;
        for (let k = 0; k < 6; k++) {
          const a = Math.PI / 6 + (k / 6) * TAU;
          const x = cx + Math.cos(a) * hs * 0.92, y = cy + Math.sin(a) * hs * 0.92;
          if (k === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.closePath();
      }
    }
    ctx.strokeStyle = SHIELD_COLOR;
    ctx.lineWidth = 1.1;
    ctx.stroke();
    const fill = ctx.createRadialGradient(0, 0, U0 * 0.2, 0, 0, U0);
    fill.addColorStop(0, U.rgba(SHIELD_COLOR, 0));
    fill.addColorStop(1, U.rgba(SHIELD_COLOR, 0.35));
    ctx.fillStyle = fill;
    ctx.fillRect(-U0, -U0, U0 * 2, U0 * 2);
    ctx.restore();
    // fresnel: the cells fade towards the middle so the chassis stays readable inside
    const mask = ctx.createRadialGradient(0, 0, 0, 0, 0, U0);
    mask.addColorStop(0, 'rgba(0,0,0,0.12)');
    mask.addColorStop(0.6, 'rgba(0,0,0,0.35)');
    mask.addColorStop(1, 'rgba(0,0,0,1)');
    ctx.globalCompositeOperation = 'destination-in';
    ctx.fillStyle = mask;
    ctx.fillRect(-half, -half, half * 2, half * 2);
    ctx.globalCompositeOperation = 'source-over';
    ctx.shadowColor = SHIELD_COLOR;
    ctx.shadowBlur = 8 * SS;
    ctx.strokeStyle = '#d6f6ff';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(0, 0, U0, 0, TAU);
    ctx.stroke();
    this.shieldSprite = { c, half, unit: U0 };
    return this.shieldSprite;
  },

  // deflector shield: the bubble while it holds, a filling arc while it recharges, boot-up and shatter animations
  drawShield(ctx, p, g) {
    const t = g.time;
    const broken = p.shieldBreakT > 0;
    if (!(p.shield > 0) && !broken && !p.stats.shieldRecharge) return;
    const SR = this.shieldR(p);
    ctx.globalCompositeOperation = 'lighter';
    if (p.shield > 0 || broken) {
      const sp = this.shieldSprite || this.buildShield();
      let scale = 1, alpha = 0.45 + 0.1 * Math.sin(t * 2.6);
      if (broken) {
        const k = 1 - p.shieldBreakT / SHIELD_BREAK_T;
        scale = 1 + 0.45 * U.easeOutCubic(k);
        alpha = 0.9 * (1 - k);
      } else if (p.shieldUpT > 0) {
        const k = 1 - p.shieldUpT / SHIELD_UP_T;
        scale = Math.max(0.05, U.easeOutBack(k));
        alpha += 0.5 * (1 - k);
      }
      const s = (SR * scale) / sp.unit, h = sp.half * s;
      ctx.globalAlpha = alpha;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(t * 0.25);
      ctx.drawImage(sp.c, -h, -h, h * 2, h * 2);
      ctx.restore();
      if (!broken) {
        // a glint sweeping round the rim
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.globalAlpha = 0.45;
        ctx.beginPath();
        ctx.arc(p.x, p.y, SR * scale, t * 2.2, t * 2.2 + 0.8);
        ctx.stroke();
      } else {
        // the impact point flares where the hit landed
        const k = p.shieldBreakT / SHIELD_BREAK_T, is = SR * (0.6 + 0.6 * (1 - k));
        ctx.globalAlpha = k;
        ctx.drawImage(Glow.get('#ffffff'), p.x + Math.cos(p.shieldHitA) * SR - is, p.y + Math.sin(p.shieldHitA) * SR - is, is * 2, is * 2);
      }
    }
    if (!(p.shield > 0) && p.stats.shieldRecharge) {
      // recharging: a faint outline and an arc that fills up towards the next bubble
      const f = U.clamp(1 - p.shieldCd / p.stats.shieldRecharge, 0, 1);
      ctx.strokeStyle = SHIELD_COLOR;
      ctx.lineWidth = 1.5;
      ctx.globalAlpha = 0.12;
      ctx.beginPath();
      ctx.arc(p.x, p.y, SR, 0, TAU);
      ctx.stroke();
      if (f > 0) {
        const a1 = -Math.PI / 2 + f * TAU;
        ctx.globalAlpha = 0.5;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(p.x, p.y, SR, -Math.PI / 2, a1);
        ctx.stroke();
        const ns = 7 + 3 * Math.sin(t * 12);
        ctx.globalAlpha = 0.9;
        ctx.drawImage(Glow.get(SHIELD_COLOR), p.x + Math.cos(a1) * SR - ns, p.y + Math.sin(a1) * SR - ns, ns * 2, ns * 2);
      }
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  },

  // exhaust flames behind every nozzle, longer when moving along the aim and during a dash
  drawThrust(ctx, p, t, R, tier, c, d, a0) {
    const speed = Math.hypot(p.vx, p.vy);
    const fwd = speed > 1 ? (p.vx * Math.cos(p.aim) + p.vy * Math.sin(p.aim)) / Math.max(speed, p.stats.speed) : 0;
    const boost = p.dashT > 0 ? 2.6 : 1 + (speed > 20 ? 0.35 : 0) + 0.6 * Math.max(0, fwd);
    const nozzles = tier >= 3 ? 4 : 2;
    const outer = Glow.get(c.color), inner = Glow.get(c.accent);
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < nozzles; i += 2) {
      const nx = d.nozzles[i] * R - R * 0.14;
      for (let s = -1; s <= 1; s += 2) {
        const ny = d.nozzles[i + 1] * R * s;
        const flick = 0.82 + 0.18 * Math.sin(t * 43 + i * 1.7 + s);
        const len = R * (0.55 + 0.07 * tier) * boost * flick;
        const w = R * (0.34 + 0.02 * tier);
        ctx.globalAlpha = a0 * 0.85;
        ctx.drawImage(outer, nx - len * 1.6, ny - w, len * 2, w * 2);
        ctx.globalAlpha = a0;
        ctx.drawImage(inner, nx - len * 0.7, ny - w * 0.45, len, w * 0.9);
      }
    }
    ctx.globalAlpha = a0;
    ctx.globalCompositeOperation = 'source-over';
  },

  // MK VI and up: energy motes orbit the chassis, MK VIII adds a turning halo and a counter-rotating ring of motes
  drawHalo(ctx, p, t, R, tier, c, d, a0) {
    const mote = Glow.get(c.accent);
    const or = R * 1.95, ms = R * 0.36;
    ctx.strokeStyle = c.color;
    ctx.lineWidth = 1.5;
    ctx.globalAlpha = a0 * 0.3;
    ctx.beginPath();
    for (let k = 0; k < 3; k++) {
      const a = t * 1.7 + (k / 3) * TAU;
      ctx.moveTo(p.x + Math.cos(a - 0.45) * or, p.y + Math.sin(a - 0.45) * or);
      ctx.arc(p.x, p.y, or, a - 0.45, a);
    }
    ctx.stroke();
    ctx.globalAlpha = a0 * 0.95;
    for (let k = 0; k < 3; k++) {
      const a = t * 1.7 + (k / 3) * TAU;
      ctx.drawImage(mote, p.x + Math.cos(a) * or - ms, p.y + Math.sin(a) * or - ms, ms * 2, ms * 2);
    }
    if (tier < 7) return;
    const hr = R * 2.45;
    ctx.strokeStyle = d.ascend;
    ctx.globalAlpha = a0 * 0.28;
    ctx.setLineDash(HALO_DASH);
    ctx.lineDashOffset = -t * 18;
    ctx.beginPath();
    ctx.arc(p.x, p.y, hr, 0, TAU);
    ctx.stroke();
    ctx.setLineDash(HALO_NO_DASH);
    ctx.lineDashOffset = 0;
    const gold = Glow.get(d.ascend);
    ctx.globalAlpha = a0 * 0.9;
    for (let k = 0; k < 3; k++) {
      const a = -t * 1.1 + (k / 3) * TAU + 0.5;
      ctx.drawImage(gold, p.x + Math.cos(a) * hr - ms, p.y + Math.sin(a) * hr - ms, ms * 2, ms * 2);
    }
  },

  // dash and blink leave ghosts of the chassis
  drawGhosts(ctx, p) {
    const list = p.afterimages;
    if (!list.length) return;
    const spr = this.bodyFor(p), h = spr.half;
    const glow = Glow.get(p.char.color), R = this.bodyR(p);
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < list.length; i++) {
      const a = list[i];
      const k = Math.max(0, a.life / 0.25);
      ctx.globalAlpha = k * 0.35;
      ctx.drawImage(glow, a.x - R * 2, a.y - R * 2, R * 4, R * 4);
      ctx.globalAlpha = k * 0.4;
      ctx.save();
      ctx.translate(a.x, a.y);
      ctx.rotate(a.a);
      ctx.drawImage(spr.c, -h, -h, h * 2, h * 2);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  },

  // called once per step: level-up flourish and the sparks trailing from the wing tips of the late models
  update(p, g, dt) {
    if (p.lookLevel < 0) p.lookLevel = p.level;
    if (p.level !== p.lookLevel) {
      const from = this.tier(p.lookLevel), to = this.tier(p.level);
      // the outgoing model stays on screen until the scan beam has passed it
      if (to > from) this.held = this.sprite;
      p.lookLevel = p.level;
      this.levelFx(p, g, to > from);
    }
    if (p.pipT > 0) p.pipT -= dt;
    if (p.mkFlashT > 0) p.mkFlashT -= dt;
    if (p.shieldUpT > 0) p.shieldUpT -= dt;
    if (p.shieldBreakT > 0) p.shieldBreakT -= dt;
    if (p.morphT >= 0) this.morph(p, g, dt);
    const tier = this.tier(p.level);
    if (tier < 6 || !Particles.quality) return;
    p.lookFx += (p.moving ? 9 : 3) * dt;
    if (p.lookFx < 1) return;
    p.lookFx -= 1;
    const d = this.def(p.char.id), R = this.bodyR(p);
    const i = (Math.random() * (d.tips.length / 2)) | 0;
    const s = Math.random() < 0.5 ? -1 : 1;
    const lx = d.tips[i * 2] * R, ly = d.tips[i * 2 + 1] * R * s;
    const ca = Math.cos(p.aim), sa = Math.sin(p.aim);
    const x = p.x + ca * lx - sa * ly, y = p.y + sa * lx + ca * ly;
    Particles.add(x, y, -ca * 70 + U.rand(-20, 20), -sa * 70 + U.rand(-20, 20), 0.45, 3, tier >= 7 ? d.ascend : p.char.accent, 0, 0, 2);
  },

  levelFx(p, g, newModel) {
    const c = p.char, R = this.bodyR(p);
    if (!newModel) {
      p.pipT = 0.6;
      p.pipIdx = Math.max(0, this.pips(p.level) - 1);
      Particles.ring(p.x, p.y, R, R * 3, c.accent, 0.35, 3);
      return;
    }
    // the model announces itself when it is complete, see morph()
    p.morphT = 0;
    AudioSys.play('charge');
  },

  // the assembly timeline: energy is pulled in while charging, the finished model bursts out at MORPH_BUILD
  morph(p, g, dt) {
    const before = p.morphT;
    p.morphT += dt;
    const c = p.char, R = this.bodyR(p);
    if (p.morphT < MORPH_CHARGE && Particles.quality) {
      p.morphFx += 40 * dt;
      while (p.morphFx >= 1) {
        p.morphFx -= 1;
        const a = Math.random() * TAU, d = R * U.rand(3, 4.5);
        Particles.add(p.x + Math.cos(a) * d, p.y + Math.sin(a) * d, -Math.cos(a) * d * 3, -Math.sin(a) * d * 3, 0.3, 3, Math.random() < 0.4 ? '#ffffff' : c.color, 1, 0, 0);
      }
    }
    if (before < MORPH_BUILD && p.morphT >= MORPH_BUILD) {
      const tier = this.tier(p.level), d = this.def(c.id);
      const hot = tier >= 7 ? d.ascend : c.accent;
      Particles.ring(p.x, p.y, R * 0.8, R * 6, c.color, 0.55, 6);
      Particles.ring(p.x, p.y, R * 0.5, R * 3.5, tier >= 7 ? d.ascend : '#ffffff', 0.4, 3);
      Particles.burst(p.x, p.y, 28, c.color, 520, 0.5, 4);
      // sparks fly off the tips of the new model's wings
      const ca = Math.cos(p.aim), sa = Math.sin(p.aim);
      for (let i = 0; i < d.tips.length; i += 2) {
        for (let s = -1; s <= 1; s += 2) {
          const lx = d.tips[i] * R, ly = d.tips[i + 1] * R * s;
          const x = p.x + ca * lx - sa * ly, y = p.y + sa * lx + ca * ly;
          Particles.sparks(x, y, 6, hot, Math.atan2(y - p.y, x - p.x), 0.9, 420, 0.4, 2);
        }
      }
      // a banner, not floating text: in a crowded fight a number over the chassis went unnoticed
      const last = tier === CHASSIS_TIERS.length - 1;
      g.banner(Lang.t('msg.frameUp', { name: c.name, mk: CHASSIS_MK[tier] }), Lang.t(last ? 'msg.frameMaxSub' : 'msg.frameUpSub'), last ? d.ascend : c.color, last ? 4 : 2.6);
      // the last model is the moment a run builds up to: a golden flash and the victory fanfare
      if (last) {
        g.flash(d.ascend, 0.3);
        Particles.ring(p.x, p.y, R, R * 12, d.ascend, 0.9, 8);
        AudioSys.play('victory');
      }
      p.mkFlashT = 4;
      g.shake(0.22);
      g.flash(c.color, 0.1);
      AudioSys.play('portal');
    }
    if (p.morphT >= MORPH_END) {
      p.morphT = -1;
      this.held = null;
    }
  },

  // menu portrait of a character in a given model, facing up; the icon canvas spans 64 units
  drawPortrait(ctx, id, tier) {
    const c = Object.hasOwn(CHARACTERS, id) ? CHARACTERS[id] : CHARACTERS.unit07;
    const t = U.clamp(tier | 0, 0, CHASSIS_TIERS.length - 1);
    const R = t >= 6 ? 12.4 : t >= 4 ? 13.6 : 20;
    const m = ctx.getTransform();
    const ss = Math.hypot(m.a, m.b) || 1;
    ctx.rotate(-Math.PI / 2);
    this.drawBody(ctx, c, R, t, t === CHASSIS_TIERS.length - 1 ? CHASSIS_PIPS : 0, ss);
  },
};
