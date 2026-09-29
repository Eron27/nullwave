'use strict';
// weapon models mounted on the player chassis. every equipped weapon is a prerendered model that grows with its level
// and changes shape when it evolves; recoil, muzzle heat and charge are cheap live overlays on top of it

// models are designed in px for a body radius of 17 and scaled with the chassis, so they stay a bit smaller than the
// body; each level adds a little size on top (spec.sc)
const ARMORY_UNIT = 17;
const ARMORY_LEVEL_SCALE = [0.9, 0.94, 0.98, 1.02, 1.06];
const ARMORY_EVO_SCALE = 1.1;
// supersampled: big chassis scale a model up to ~1.6x and the canvas scale comes on top
const ARMORY_SS = 4;
// seconds the recoil kick and the muzzle heat need to fade
const ARMORY_KICK_T = 0.14;
const ARMORY_HEAT_T = 0.32;
// recoil travel in model px
const ARMORY_KICK = { pistol: 2, rifle: 1.1, shotgun: 3.6, railgun: 4.6, arc: 1.2, blackhole: 3 };
// the evolved models switch to these colours
const ARMORY_EVO = { pistol: '#8ff8ff', rifle: '#b8ff9a', shotgun: '#ff6a3d', railgun: '#ffd88a', arc: '#7df9ff', blackhole: '#ff4fd8', blades: '#ffc2f7', drones: '#ffa94d' };

// mounts in body radii (x forward, y to the right), fitted to each body so head and core stay visible. aimed weapons
// in the order they were added: right arm, left arm (beside the hull), right shoulder, left shoulder (on the shoulder
// plates), chin (under the head). back: the two orbit weapons, between core and thrusters
const ARMORY_MOUNTS = {
  unit07: { aimed: [0.1, 1.08, 0.1, -1.08, -0.36, 0.65, -0.36, -0.65, 0.55, 0], back: [-0.8, 0.34, -0.8, -0.34] },
  kira: { aimed: [0.05, 0.86, 0.05, -0.86, -0.46, 0.46, -0.46, -0.46, 0.85, 0], back: [-0.66, 0.36, -0.66, -0.36] },
  titan: { aimed: [0.22, 1.12, 0.22, -1.12, -0.36, 0.7, -0.36, -0.7, 0.6, 0], back: [-0.8, 0.36, -0.8, -0.36] },
  vesper: { aimed: [0.14, 1.1, 0.14, -1.1, -0.36, 0.65, -0.36, -0.65, 0.45, 0], back: [-0.8, 0.34, -0.8, -0.34] },
};
// the shoulder guns are a size smaller, so a full loadout still shows head and core
const ARMORY_SLOT_SCALE = [1, 1, 0.84, 0.84, 1];

// ---------- prerender helpers (model px, the canvas is already scaled by ARMORY_SS) ----------
const AP = {
  poly(ctx, pts) {
    ctx.beginPath();
    ctx.moveTo(pts[0], pts[1]);
    for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]);
    ctx.closePath();
  },
  // the same outline on both sides of the barrel line: pts is the +y half from front to back
  sym(ctx, pts) {
    ctx.beginPath();
    ctx.moveTo(pts[0], pts[1]);
    for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]);
    for (let i = pts.length - 2; i >= 0; i -= 2) ctx.lineTo(pts[i], -pts[i + 1]);
    ctx.closePath();
  },
  box(ctx, x, y, w, h, r) {
    const rr = Math.min(r || 0, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  },
  circle(ctx, x, y, r) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
  },
  // rounded metal across a part: dark rims and a lit band on the side facing the body (the mirrored side too)
  tube(ctx, y0, y1, P) {
    const g = ctx.createLinearGradient(0, y0, 0, y1);
    g.addColorStop(0, P.dark);
    g.addColorStop(0.24, P.light);
    g.addColorStop(0.4, P.hi);
    g.addColorStop(0.72, P.metal);
    g.addColorStop(1, P.dark);
    return g;
  },
  // round metal: lit towards the upper inner edge
  orb(ctx, x, y, r, P) {
    const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.35, r * 0.1, x, y, r);
    g.addColorStop(0, P.hi);
    g.addColorStop(0.5, P.light);
    g.addColorStop(1, P.dark);
    return g;
  },
  // armour part: shaded body with a coloured bloom, a thin black rim and the neon edge on top
  part(ctx, fill, edge, lw) {
    ctx.shadowColor = edge;
    ctx.shadowBlur = 2.4 * ARMORY_SS;
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(1,3,8,0.92)';
    ctx.lineWidth = lw * 1.25 + 1.1;
    ctx.stroke();
    ctx.shadowBlur = 1.4 * ARMORY_SS;
    ctx.strokeStyle = edge;
    ctx.lineWidth = lw * 1.25;
    ctx.stroke();
    ctx.shadowBlur = 0;
  },
  // glowing element: solid light with bloom
  lit(ctx, color, blur) {
    ctx.shadowColor = color;
    ctx.shadowBlur = (blur === undefined ? 3 : blur) * ARMORY_SS;
    ctx.fillStyle = color;
    ctx.fill();
    ctx.shadowBlur = 0;
  },
  line(ctx, color, lw, blur) {
    ctx.shadowColor = color;
    ctx.shadowBlur = (blur || 0) * ARMORY_SS;
    ctx.strokeStyle = color;
    ctx.lineWidth = lw;
    ctx.stroke();
    ctx.shadowBlur = 0;
  },
  seg(ctx, x1, y1, x2, y2) {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
  },
  // thick metal strut with a glowing core line, used for claws and prongs
  strut(ctx, P, lw) {
    ctx.strokeStyle = 'rgba(1,3,8,0.92)';
    ctx.lineWidth = lw + 1.2;
    ctx.stroke();
    ctx.shadowColor = P.C;
    ctx.shadowBlur = 2 * ARMORY_SS;
    ctx.strokeStyle = P.light;
    ctx.lineWidth = lw;
    ctx.stroke();
    ctx.shadowBlur = 1.4 * ARMORY_SS;
    ctx.strokeStyle = P.C;
    ctx.lineWidth = lw * 0.34;
    ctx.stroke();
    ctx.shadowBlur = 0;
  },
  // a thin top light along a part
  shine(ctx, x1, y, x2) {
    ctx.beginPath();
    ctx.moveTo(x1, y);
    ctx.lineTo(x2, y);
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 0.45;
    ctx.stroke();
  },
  // C: neon edges of the main shapes, rim: quieter edges of small parts, so details do not turn into stripes
  palette(color) {
    return {
      C: color,
      hot: U.mix(color, '#ffffff', 0.62),
      rim: U.mix(color, '#7f93b3', 0.5),
      dark: U.mix(color, '#05080f', 0.84),
      metal: U.mix(color, '#1c2537', 0.74),
      light: U.mix(color, '#3a4863', 0.66),
      hi: U.mix(color, '#8da2c6', 0.52),
    };
  },
  // shaded box in one call
  plate(ctx, x, y, w, h, r, P, lw, edge) {
    this.box(ctx, x, y, w, h, r);
    this.part(ctx, this.tube(ctx, y, y + h, P), edge || P.C, lw);
  },
};

// ---------- specs: numbers the model and the live overlays share, per weapon, level and evolution ----------
// tip is the muzzle in model px ahead of the mount; box the drawn area [x0, y0, x1, y1] including the bloom
const ARMORY_SPEC = {
  pistol(lv, evo) {
    if (evo) return { tip: 16.5, box: [-12, -8, 21, 8], orb: 14.2, ch: [0.8, -2.3, 2.8, 1.15, -1.2, 1.15] };
    return { tip: lv >= 5 ? 20 : 16.8, box: [-9, -8, 24, 9], cell: lv >= 2 ? 7.5 : 5.5, sw: lv >= 3 ? 3 : 2.4 };
  },
  rifle(lv, evo) {
    if (evo) return { tip: 23.6, box: [-13, -8, 27, 8] };
    return { tip: lv >= 5 ? 24.2 : 20.6, box: [-13, -8, 28, 8], len: lv >= 5 ? 22 : 20 };
  },
  shotgun(lv, evo) {
    if (evo) return { tip: 17.2, box: [-12, -10, 21, 10] };
    const n = lv >= 5 ? 4 : lv >= 2 ? 3 : 2;
    return { tip: 16.8, box: [-11, -10, 21, 10], n, hw: n === 2 ? 1.6 : n === 3 ? 2.3 : 3, br: n === 4 ? 0.85 : 1.05 };
  },
  railgun(lv, evo) {
    if (evo) return { tip: 25.8, box: [-14, -9, 29, 9], len: 25, gap: 1.4, rw: 1.3, coils: [3.5, 8, 12.5, 17, 21.5] };
    const len = [19, 19, 20.5, 21.5, 23][lv - 1];
    const n = [2, 3, 3, 4, 5][lv - 1];
    const coils = [];
    for (let i = 0; i < n; i++) coils.push(3 + (i * (len - 7)) / Math.max(1, n - 1));
    return { tip: len + 0.6, box: [-11, -8, len + 6, 8], len, gap: lv >= 4 ? 1.9 : 1.5, rw: 1.25, coils };
  },
  arc(lv, evo) {
    if (evo) {
      return { tip: 9.4, box: [-12, -10, 18, 10], orbX: 8.6, orbR: 2.7, tips: [13, 2, 13, -2, 10, 6.2, 10, -6.2] };
    }
    const tips = [12.5, 2.3, 12.5, -2.3];
    if (lv >= 2) tips.push(9.6, 5.2, 9.6, -5.2);
    if (lv >= 5) tips.push(15, 0);
    return { tip: 9.2, box: [-10, -9, 18, 9], orbX: 8.4, orbR: lv >= 3 ? 2.1 : 1.8, tips };
  },
  blackhole(lv, evo) {
    if (evo) return { tip: 7, box: [-13, -11, 17, 11], orbX: 7, orbR: 3.4, twin: false };
    return { tip: lv >= 2 ? 6.4 : 6, box: [-12, -10, 16, 10], orbX: lv >= 2 ? 6.4 : 6, orbR: lv >= 5 ? 2.1 : lv >= 2 ? 3 : 2.7, twin: lv >= 5 };
  },
  blades(lv, evo) {
    return { tip: 0, box: [-8, -9, 8, 8], n: evo ? 8 : [2, 3, 3, 4, 5][lv - 1], rotorR: 5 };
  },
  drones(lv, evo) {
    // light sockets for up to eight drones, four per row (the evolved pod has six tubes)
    const lights = [];
    for (let i = 0; i < 8; i++) lights.push(evo ? -2.6 + (i % 3) * 2.6 : -2.7 + (i % 4) * 1.8, (i < (evo ? 3 : 4) ? -1 : 1) * (evo ? 1.6 : 1.15));
    return { tip: 0, box: [-8, -9, 8, 7], lights };
  },
};

// ---------- models, drawn once per weapon, level and evolution ----------
const ARMORY_MODEL = {
  pistol(ctx, s, lv, evo, P) {
    if (evo) {
      // nova repeater: swept rear fins, a revolving drum with three nova chambers and a ring emitter
      AP.sym(ctx, [-5, 3.4, -9.5, 6, -10.8, 5.2, -8.4, 2.4, -8.4, 0]);
      AP.part(ctx, AP.tube(ctx, -6, 6, P), P.C, 0.7);
      AP.plate(ctx, -7.5, -3.8, 13, 7.6, 2.2, P, 0.9);
      AP.plate(ctx, 4.5, -1.8, 8.6, 3.6, 1, P, 0.8);
      AP.seg(ctx, 6, 0, 11.4, 0);
      AP.line(ctx, P.hot, 0.8, 2);
      AP.circle(ctx, 0.8, 0, 4.4);
      AP.part(ctx, AP.orb(ctx, 0.8, 0, 4.4, P), P.C, 0.9);
      for (let i = 0; i < 6; i += 2) {
        AP.circle(ctx, s.ch[i], s.ch[i + 1], 1.2);
        ctx.fillStyle = P.dark;
        ctx.fill();
      }
      AP.circle(ctx, 0.8, 0, 1);
      AP.part(ctx, P.light, P.C, 0.4);
      AP.circle(ctx, s.orb, 0, 2.9);
      AP.part(ctx, P.dark, P.C, 1.1);
      AP.circle(ctx, s.orb, 0, 1.3);
      AP.lit(ctx, P.hot, 2.5);
      return;
    }
    const sw = s.sw;
    if (lv >= 4) {
      // heat sinks behind the frame (fire rate)
      for (let x = -7.4; x < -3; x += 2.2) AP.plate(ctx, x, -4.4, 1.4, 8.8, 0.5, P, 0.5, P.rim);
    }
    AP.plate(ctx, -6, -3.2, 9, 6.4, 1.6, P, 0.8);
    // energy cell on the outer side, longer from level 2 (+damage)
    AP.box(ctx, -4.2, sw + 0.1, s.cell, 2.3, 1.1);
    AP.part(ctx, P.dark, P.C, 0.6);
    AP.box(ctx, -3.6, sw + 0.7, s.cell - 1.2, 1.1, 0.55);
    AP.lit(ctx, P.hot, 2.2);
    // barrels: twin from level 3 (+1 projectile)
    const bl = lv >= 5 ? 5.4 : 6.6;
    if (lv >= 3) {
      for (let k = -1; k <= 1; k += 2) AP.plate(ctx, 9.6, k * 1.45 - 0.95, bl + 0.6, 1.9, 0.6, P, 0.6);
    } else {
      AP.plate(ctx, 9.6, -1.2, bl, 2.4, 0.7, P, 0.7);
    }
    AP.plate(ctx, -3.6, -sw, 14.2, sw * 2, 1.3, P, 0.9);
    AP.shine(ctx, -2.4, -sw + 0.8, 9.4);
    AP.seg(ctx, -1.6, 0, 8, 0);
    AP.line(ctx, P.hot, 0.8, 2);
    if (lv >= 2) {
      // power band around the slide (+damage)
      AP.box(ctx, 7.6, -sw - 0.45, 1.4, sw * 2 + 0.9, 0.5);
      AP.lit(ctx, P.C, 2);
    }
    if (lv >= 4) {
      // vent slits (fire rate)
      ctx.beginPath();
      for (let x = 0.4; x < 6; x += 1.6) {
        ctx.moveTo(x, -sw + 0.55);
        ctx.lineTo(x + 0.7, -0.9);
        ctx.moveTo(x, sw - 0.55);
        ctx.lineTo(x + 0.7, 0.9);
      }
      AP.line(ctx, P.C, 0.45, 1);
    }
    if (lv >= 5) {
      // piercing lance between the barrels and a muzzle brake
      AP.plate(ctx, 15, -3.3, 1.3, 6.6, 0.5, P, 0.6, P.rim);
      AP.poly(ctx, [15.4, -0.75, 20.2, 0, 15.4, 0.75]);
      AP.lit(ctx, P.hot, 3);
    }
  },

  rifle(ctx, s, lv, evo, P) {
    if (evo) {
      // photon storm: twin barrels bound by photon rings over a glowing core cell
      AP.poly(ctx, [-6, -3.4, -11.4, -2, -12, 0, -11.4, 2, -6, 3.4]);
      AP.part(ctx, AP.tube(ctx, -3.4, 3.4, P), P.C, 0.8);
      for (let k = -1; k <= 1; k += 2) {
        AP.plate(ctx, 5.5, k * 2.9 - 1.1, 17.6, 2.2, 0.8, P, 0.8);
        AP.seg(ctx, 7, k * 2.9, 22, k * 2.9);
        AP.line(ctx, U.rgba(P.C, 0.6), 0.5, 1);
      }
      AP.plate(ctx, -6.6, -4.7, 13.2, 9.4, 2.3, P, 1);
      AP.box(ctx, -4.2, -1.9, 8.4, 3.8, 1.7);
      AP.lit(ctx, P.C, 3);
      AP.box(ctx, -3.2, -0.8, 6.4, 1.6, 0.8);
      AP.lit(ctx, '#ffffff', 1.5);
      for (let x = 9.5; x < 21; x += 4.5) {
        AP.plate(ctx, x - 0.8, -5, 1.6, 10, 0.8, P, 0.6, P.rim);
        AP.circle(ctx, x, 0, 0.6);
        AP.lit(ctx, P.hot, 2);
      }
      for (let k = -1; k <= 1; k += 2) {
        AP.box(ctx, 22, k * 2.9 - 1.4, 1.5, 2.8, 0.5);
        AP.lit(ctx, P.C, 2.5);
      }
      return;
    }
    const L = s.len;
    // stock
    AP.poly(ctx, [-4.5, -2.4, -10, -1.6, -10.6, 0.2, -10, 1.9, -4.5, 2.4]);
    AP.part(ctx, AP.tube(ctx, -2.4, 2.4, P), P.C, 0.7);
    // plasma canister on the outer side
    AP.box(ctx, -3.2, 2.2, 6.8, 2.6, 1.2);
    AP.part(ctx, P.dark, P.C, 0.6);
    AP.box(ctx, -2.6, 3, 5.6, 1.1, 0.55);
    AP.lit(ctx, P.hot, 2);
    // barrels: a second one beside the first from level 4 (+1 projectile)
    if (lv >= 4) {
      AP.plate(ctx, 6.5, 0.45, L - 9, 1.9, 0.6, P, 0.7);
      AP.plate(ctx, 6.5, -2.2, L - 6.5, 2, 0.6, P, 0.7);
    } else {
      AP.plate(ctx, 6.5, -1.2, L - 6.5, 2.4, 0.7, P, 0.8);
    }
    // heat-sink fins, doubled at level 3 (fire rate)
    const n = lv >= 3 ? 3 : 2, step = lv >= 3 ? 2.6 : 3.4;
    for (let i = 0; i < n; i++) AP.plate(ctx, 9.4 + i * step - 0.75, lv >= 3 ? -3.3 : -2.9, 1.5, lv >= 3 ? 6.6 : 5.8, 0.5, P, 0.55, P.rim);
    AP.plate(ctx, -5.5, -2.8, 12.5, 5.6, 1.3, P, 0.9);
    AP.seg(ctx, -3.5, 0, 6.5, 0);
    AP.line(ctx, P.C, 0.7, 2);
    if (lv >= 2) {
      // scope (+damage)
      AP.plate(ctx, -3.8, -1.2, 9, 2.4, 1.2, P, 0.6, P.rim);
      AP.circle(ctx, 5, 0, 0.95);
      AP.lit(ctx, P.hot, 2.5);
    }
    if (lv >= 5) {
      // muzzle brake with prongs (pierce)
      AP.plate(ctx, L - 0.6, -2.6, 2.2, 5.2, 0.6, P, 0.6, P.rim);
      for (let k = -1; k <= 1; k += 2) {
        AP.poly(ctx, [L + 1.6, k * 2.5, L + 3.2, k * 1.7, L + 1.6, k * 0.9]);
        AP.lit(ctx, P.hot, 2);
      }
    }
  },

  shotgun(ctx, s, lv, evo, P) {
    if (evo) {
      // nova scatter: a plasma chamber feeding a fan of barrels into a curved muzzle
      AP.sym(ctx, [7.2, 3.2, 5, 5, -6, 5, -9.5, 3, -9.5, 0]);
      AP.part(ctx, AP.tube(ctx, -5, 5, P), P.C, 1);
      const px = 4.2;
      for (let i = -2; i <= 2; i++) {
        const a = i * 0.16, c = Math.cos(a), sn = Math.sin(a);
        ctx.beginPath();
        ctx.moveTo(px + 0.85 * sn, -0.85 * c);
        ctx.lineTo(px + 9.6 * c + 0.85 * sn, 9.6 * sn - 0.85 * c);
        ctx.lineTo(px + 9.6 * c - 0.85 * sn, 9.6 * sn + 0.85 * c);
        ctx.lineTo(px - 0.85 * sn, 0.85 * c);
        ctx.closePath();
        AP.part(ctx, P.light, P.C, 0.55);
      }
      ctx.beginPath();
      ctx.arc(px, 0, 13, -0.46, 0.46);
      ctx.arc(px, 0, 10.2, 0.5, -0.5, true);
      ctx.closePath();
      AP.part(ctx, AP.tube(ctx, -6, 6, P), P.C, 0.9);
      ctx.beginPath();
      ctx.arc(px, 0, 12.9, -0.42, 0.42);
      AP.line(ctx, P.hot, 0.8, 3);
      AP.circle(ctx, -1.2, 0, 3.8);
      AP.part(ctx, P.dark, P.C, 0.9);
      AP.circle(ctx, -1.2, 0, 2.4);
      AP.lit(ctx, P.C, 3);
      AP.circle(ctx, -1.2, 0, 1.1);
      AP.lit(ctx, '#ffffff', 1);
      return;
    }
    const n = s.n, hw = s.hw, br = s.br;
    // shells on the outer side, three hotter ones from level 3 (+damage)
    const shells = lv >= 3 ? 3 : 2;
    for (let i = 0; i < shells; i++) {
      AP.box(ctx, -6.2 + i * 2.4, 2.9, 1.9, lv >= 3 ? 2.8 : 2.3, 0.9);
      AP.part(ctx, P.dark, P.C, 0.5);
      AP.box(ctx, -5.95 + i * 2.4, lv >= 3 ? 4.9 : 4.4, 1.4, 0.6, 0.3);
      AP.lit(ctx, P.hot, 2);
    }
    // barrels, one more at level 2 and at level 5 (+pellets)
    for (let j = 0; j < n; j++) {
      const y = -hw + (j * 2 * hw) / (n - 1);
      AP.plate(ctx, 6, y - br, 8.6, br * 2, 0.5, P, 0.55, P.rim);
    }
    AP.sym(ctx, [6.6, 4, -4.2, 4, -7.8, 2.4, -7.8, 0]);
    AP.part(ctx, AP.tube(ctx, -4, 4, P), P.C, 0.9);
    if (lv >= 3) {
      // armour plate (+damage)
      AP.sym(ctx, [5, 2.7, -2.8, 2.7, -5, 1.5, -5, 0]);
      AP.part(ctx, AP.tube(ctx, -2.7, 2.7, P), P.rim, 0.6);
    }
    if (lv >= 4) {
      // auto-cycler drum on the inner side (fire rate)
      AP.circle(ctx, -2.4, -4.3, 1.9);
      AP.part(ctx, AP.orb(ctx, -2.4, -4.3, 1.9, P), P.rim, 0.6);
      AP.circle(ctx, -2.4, -4.3, 0.75);
      AP.lit(ctx, P.hot, 2);
    }
    // pump grip around the barrels
    const ph = hw + br + 1.1;
    AP.plate(ctx, 2.6, -ph, 4.8, ph * 2, 1, P, 0.7);
    ctx.beginPath();
    for (let x = 3.7; x < 7; x += 1.2) {
      ctx.moveTo(x, -ph + 0.6);
      ctx.lineTo(x, ph - 0.6);
    }
    AP.line(ctx, 'rgba(1,3,8,0.85)', 0.45, 0);
    // flared muzzle
    const fw = hw + br + 1;
    AP.poly(ctx, [13.8, -fw + 0.5, 16.6, -fw - 1, 16.6, fw + 1, 13.8, fw - 0.5]);
    AP.part(ctx, AP.tube(ctx, -fw - 1, fw + 1, P), P.C, 0.8);
    AP.seg(ctx, 16.6, -fw - 0.5, 16.6, fw + 0.5);
    AP.line(ctx, P.hot, 0.9, 2.5);
    if (lv >= 5) {
      // spikes on the flare (pierce)
      for (let k = -1; k <= 1; k += 2) {
        AP.poly(ctx, [15.6, k * (fw + 0.7), 18.6, k * (fw + 1.6), 16.6, k * (fw - 0.3)]);
        AP.part(ctx, P.light, P.C, 0.5);
      }
    }
  },

  railgun(ctx, s, lv, evo, P) {
    const L = s.len, g = s.gap, rw = s.rw;
    if (evo) {
      // annihilator: four rails, gold coils and a heavy capacitor with a diamond core
      AP.sym(ctx, [1.4, 3.2, -1, 4.8, -9.6, 4.8, -12, 2.4, -12, 0]);
      AP.part(ctx, AP.tube(ctx, -4.8, 4.8, P), P.C, 1);
      AP.poly(ctx, [-8.8, 0, -5.6, -2.6, -2.4, 0, -5.6, 2.6]);
      AP.lit(ctx, P.C, 3.5);
      AP.poly(ctx, [-7.2, 0, -5.6, -1.3, -4, 0, -5.6, 1.3]);
      AP.lit(ctx, '#ffffff', 1);
      for (let k = -1; k <= 1; k += 2) {
        AP.plate(ctx, 0, k > 0 ? 3.2 : -4.3, 17.4, 1.1, 0.5, P, 0.6);
        AP.plate(ctx, -1, k > 0 ? g : -g - rw, L + 1, rw, 0.5, P, 0.7);
        AP.poly(ctx, [L, k * g, L + 1.8, k * (g + 0.3), L, k * (g + rw)]);
        AP.lit(ctx, P.hot, 2);
      }
      for (let i = 0; i < s.coils.length; i++) {
        const x = s.coils[i], h = x < 17 ? 5 : g + rw + 1;
        AP.plate(ctx, x - 1.1, -h, 2.2, h * 2, 0.8, P, 0.7, P.rim);
      }
      return;
    }
    if (lv >= 3) {
      // cooling fins (fire rate)
      for (let x = -7.6; x < -2.5; x += 2.3) AP.plate(ctx, x, -4.6, 1.4, 9.2, 0.4, P, 0.5, P.rim);
    }
    AP.plate(ctx, -8.6, -3.5, 8.4, 7, 1.6, P, 0.9);
    AP.box(ctx, -7.4, -1, lv >= 2 ? 5.8 : 4.4, 2, 1);
    AP.lit(ctx, P.C, 2.5);
    for (let k = -1; k <= 1; k += 2) {
      AP.plate(ctx, -1.4, k > 0 ? g : -g - rw, L + 1.4, rw, 0.5, P, 0.7);
      if (lv >= 5) {
        // forked rail tips (+damage)
        AP.poly(ctx, [L - 0.4, k * g, L + 2.2, k * (g - 0.2), L - 0.4, k * (g + rw)]);
        AP.lit(ctx, P.hot, 2);
      }
    }
    AP.seg(ctx, 0.5, 0, L, 0);
    AP.line(ctx, U.rgba(P.C, 0.3), 0.6, 1);
    const h = g + rw + 0.9;
    for (let i = 0; i < s.coils.length; i++) AP.plate(ctx, s.coils[i] - 1.1, -h, 2.2, h * 2, 0.8, P, 0.6, P.rim);
  },

  arc(ctx, s, lv, evo, P) {
    const ox = s.orbX;
    if (evo) {
      // tesla tempest: a tall coil stack and a crown of four forked prongs around a big orb
      AP.plate(ctx, -9.4, -3.8, 9.6, 7.6, 2, P, 1);
      for (let i = 0; i < 3; i++) AP.plate(ctx, -7 + i * 2.5 - 0.8, -4.9, 1.6, 9.8, 0.8, P, 0.6, P.rim);
      AP.seg(ctx, -7.6, 0, -1, 0);
      AP.line(ctx, P.hot, 1.2, 3);
      const crown = [2.4, 1.7, 7.6, 5, 13, 2, 1.2, 3.4, 4.6, 7.6, 10, 6.2];
      for (let k = -1; k <= 1; k += 2) {
        for (let i = 0; i < crown.length; i += 6) {
          ctx.beginPath();
          ctx.moveTo(crown[i], k * crown[i + 1]);
          ctx.quadraticCurveTo(crown[i + 2], k * crown[i + 3], crown[i + 4], k * crown[i + 5]);
          AP.strut(ctx, P, 1.9);
          const tx = crown[i + 4], ty = k * crown[i + 5];
          ctx.beginPath();
          ctx.moveTo(tx - 1.8, ty - 1.1 * k);
          ctx.lineTo(tx, ty);
          ctx.lineTo(tx - 0.5, ty + 1.6 * k);
          AP.line(ctx, P.hot, 0.8, 2);
          AP.circle(ctx, tx, ty, 0.9);
          AP.lit(ctx, P.hot, 2.5);
        }
      }
      AP.circle(ctx, ox, 0, s.orbR + 0.7);
      AP.part(ctx, P.dark, P.C, 0.8);
      return;
    }
    if (lv >= 4) {
      // capacitor fins (fire rate)
      for (let k = -1; k <= 1; k += 2) {
        AP.poly(ctx, [-7.5, k * 3, -8.5, k * 5, -6.8, k * 5, -4.5, k * 3]);
        AP.part(ctx, P.light, P.rim, 0.5);
      }
    }
    AP.plate(ctx, -8.2, -3.4, 8.2, 6.8, 1.8, P, 0.9);
    // coil stack, a third ring from level 3 (+damage)
    const rings = lv >= 3 ? 3 : 2;
    AP.seg(ctx, -2.4, 0, -1.2 + (rings - 1) * 2.3, 0);
    AP.line(ctx, P.hot, 1.2, 2.5);
    for (let i = 0; i < rings; i++) AP.plate(ctx, -1.2 + i * 2.3 - 0.75, -3.5, 1.5, 7, 0.7, P, 0.55, P.rim);
    // prongs: the main fork, whiskers from level 2 (+chains), a lightning rod at level 5 (+chains)
    if (lv >= 5) {
      AP.seg(ctx, ox + 1, 0, 14.4, 0);
      AP.strut(ctx, P, 1.3);
    }
    for (let k = -1; k <= 1; k += 2) {
      ctx.beginPath();
      ctx.moveTo(3, k * 1.6);
      ctx.quadraticCurveTo(8, k * 5.2, 12.5, k * 2.3);
      AP.strut(ctx, P, 1.9);
      if (lv >= 2) {
        ctx.beginPath();
        ctx.moveTo(2.2, k * 3);
        ctx.quadraticCurveTo(5.4, k * 6.2, 9.6, k * 5.2);
        AP.strut(ctx, P, 1.5);
      }
    }
    for (let i = 0; i < s.tips.length; i += 2) {
      AP.circle(ctx, s.tips[i], s.tips[i + 1], 0.9);
      AP.lit(ctx, P.hot, 2.5);
    }
    AP.circle(ctx, ox, 0, s.orbR + 0.6);
    AP.part(ctx, P.dark, P.C, 0.7);
  },

  blackhole(ctx, s, lv, evo, P) {
    if (evo) {
      // event horizon: a heavy generator with a ring core and two spiked claws around a bigger singularity
      AP.plate(ctx, -10.8, -4.2, 9, 8.4, 2.4, P, 1);
      AP.circle(ctx, -6.3, 0, 2.6);
      AP.part(ctx, P.dark, P.C, 0.7);
      AP.circle(ctx, -6.3, 0, 1.4);
      AP.lit(ctx, P.hot, 3);
      for (let k = -1; k <= 1; k += 2) {
        ctx.beginPath();
        ctx.moveTo(-2.4, k * 2.9);
        ctx.quadraticCurveTo(4, k * 8.2, 12, k * 3.3);
        AP.strut(ctx, P, 2.3);
        for (let i = 0; i < 3; i++) {
          const x = 1.5 + i * 3.3, y = k * (6 - (i === 2 ? 0.9 : 0));
          AP.poly(ctx, [x - 1, y, x + 0.4, y + k * 2, x + 1.2, y - k * 0.2]);
          AP.part(ctx, P.light, P.C, 0.45);
        }
        AP.circle(ctx, 12, k * 3.3, 0.9);
        AP.lit(ctx, P.hot, 2.5);
      }
      return;
    }
    const ext = lv >= 2 ? 1.5 : 0, spread = s.twin ? 1.2 : 0;
    if (lv >= 4) {
      // capacitor fins (recharge)
      for (let x = -8.6; x < -3.5; x += 2.3) AP.plate(ctx, x, -4.8, 1.4, 9.6, 0.45, P, 0.5, P.rim);
    }
    AP.plate(ctx, -9.6, -3.6, 8, 7.2, 1.9, P, 0.9);
    AP.box(ctx, -8.4, -1.05, 4.8, 2.1, 1.05);
    AP.lit(ctx, P.C, 2.5);
    if (lv >= 3) {
      // field coil (+damage)
      AP.circle(ctx, -2, 0, 2.4);
      AP.part(ctx, AP.orb(ctx, -2, 0, 2.4, P), P.rim, 0.6);
      AP.circle(ctx, -2, 0, 1);
      AP.lit(ctx, P.hot, 2);
    }
    for (let k = -1; k <= 1; k += 2) {
      ctx.beginPath();
      ctx.moveTo(-2.2, k * 2.4);
      ctx.quadraticCurveTo(3 + ext * 0.5, k * (6 + ext * 0.4 + spread), 9.6 + ext, k * (2.6 + spread));
      AP.strut(ctx, P, 2);
      if (lv >= 3) {
        const x = 4 + ext * 0.3, y = k * (4.6 + ext * 0.25 + spread * 0.8);
        AP.poly(ctx, [x - 1.1, y, x + 0.2, y - k * 1.4, x + 1.1, y + k * 0.1]);
        AP.part(ctx, P.light, P.C, 0.4);
      }
      AP.circle(ctx, 9.6 + ext, k * (2.6 + spread), 0.8);
      AP.lit(ctx, P.hot, 2);
    }
    // faint containment ring around the singularity
    ctx.beginPath();
    if (s.twin) ctx.ellipse(s.orbX, 0, s.orbR + 1.3, s.orbR * 2 + 1.5, 0, 0, TAU);
    else ctx.arc(s.orbX, 0, s.orbR + 1.3, 0, TAU);
    AP.line(ctx, U.rgba(P.C, 0.45), 0.5, 1.5);
  },

  // back module: the housing of the blade reactor; its rotor is a second sprite that spins live
  blades(ctx, s, lv, evo, P) {
    AP.plate(ctx, -2.2, -7, 4.4, 3.4, 0.9, P, 0.55);
    AP.circle(ctx, 0, 0, 5.8);
    AP.part(ctx, AP.orb(ctx, 0, 0, 5.8, P), P.C, 0.9);
    ctx.beginPath();
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU;
      ctx.moveTo(Math.cos(a) * 4.8, Math.sin(a) * 4.8);
      ctx.lineTo(Math.cos(a) * 5.5, Math.sin(a) * 5.5);
    }
    AP.line(ctx, U.rgba(P.C, 0.75), 0.4, 1);
    AP.circle(ctx, 0, 0, 4.5);
    ctx.fillStyle = P.dark;
    ctx.fill();
  },

  bladesRotor(ctx, s, lv, evo, P) {
    if (evo) {
      const n = 10;
      ctx.beginPath();
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU, b = a + (0.62 * TAU) / n;
        ctx.lineTo(Math.cos(a) * 4.5, Math.sin(a) * 4.5);
        ctx.lineTo(Math.cos(b) * 3.2, Math.sin(b) * 3.2);
      }
      ctx.closePath();
      AP.part(ctx, AP.orb(ctx, 0, 0, 4.5, P), P.C, 0.55);
      AP.circle(ctx, 0, 0, 2.2);
      AP.line(ctx, U.rgba(P.C, 0.7), 0.4, 1);
    } else {
      for (let i = 0; i < s.n; i++) {
        const a = (i / s.n) * TAU, c = Math.cos(a), sn = Math.sin(a);
        // a swept plasma fin, same sweep as the orbiting blades
        const pts = [1, -0.8, 3, -1.05, 4.5, -0.2, 4, 0.8, 1, 0.8];
        ctx.beginPath();
        for (let j = 0; j < pts.length; j += 2) ctx.lineTo(pts[j] * c - pts[j + 1] * sn, pts[j] * sn + pts[j + 1] * c);
        ctx.closePath();
        AP.lit(ctx, P.C, 2.5);
        ctx.beginPath();
        ctx.moveTo(1.4 * c, 1.4 * sn);
        ctx.lineTo(4 * c - 0.1 * sn, 4 * sn + 0.1 * c);
        AP.line(ctx, '#ffffff', 0.45, 1);
      }
    }
    AP.circle(ctx, 0, 0, 1.3);
    AP.part(ctx, P.light, P.C, 0.45);
  },

  drones(ctx, s, lv, evo, P) {
    AP.plate(ctx, -2, -6.8, 4, 3.2, 0.8, P, 0.55);
    if (evo) {
      // hive fleet: missile pod with six tubes
      AP.plate(ctx, -5, -3.9, 10, 7.8, 1.8, P, 0.9);
      for (let i = 0; i < 6; i++) {
        AP.circle(ctx, s.lights[i * 2], s.lights[i * 2 + 1], 1.05);
        AP.part(ctx, P.dark, P.C, 0.4);
      }
      return;
    }
    // drone bay: a pod with a split hatch and one status light per drone
    AP.plate(ctx, -4.6, -3.4, 9.2, 6.8, 2, P, 0.9);
    AP.box(ctx, -3.6, -2.1, 7.2, 4.2, 1);
    AP.part(ctx, P.dark, U.rgba(P.C, 0.6), 0.35);
    for (let i = 0; i < 16; i += 2) {
      AP.circle(ctx, s.lights[i], s.lights[i + 1], 0.5);
      ctx.fillStyle = U.rgba(P.C, 0.25);
      ctx.fill();
    }
    AP.seg(ctx, 4.6, -2, 6.2, -3.8);
    AP.line(ctx, P.light, 0.55, 0);
    AP.circle(ctx, 6.2, -3.8, 0.55);
    AP.lit(ctx, P.hot, 1.5);
  },
};

// ---------- live overlays, drawn every frame in the model frame with additive blending ----------
const ARMORY_LIVE = {
  pistol(ctx, w, s, t, a0) {
    const ready = w.readiness();
    if (w.evolved) {
      // the chambers empty during the burst and refill with the cooldown
      const img = Glow.get(s.color);
      for (let i = 0; i < 3; i++) {
        const lit = w.burst > 0 ? (i < w.burst ? 1 : 0.15) : ready;
        ctx.globalAlpha = a0 * (0.25 + 0.75 * lit);
        ctx.drawImage(img, s.ch[i * 2] - 2.6, s.ch[i * 2 + 1] - 2.6, 5.2, 5.2);
      }
      const r = 3 + 1.6 * ready + 0.4 * Math.sin(t * 9);
      ctx.globalAlpha = a0 * (0.5 + 0.5 * ready);
      ctx.drawImage(img, s.orb - r, -r, r * 2, r * 2);
      return;
    }
    ctx.globalAlpha = a0 * (0.2 + 0.5 * ready);
    ctx.drawImage(Glow.soft(s.color), -5, s.sw - 2, s.cell + 2, 5.2);
  },

  rifle(ctx, w, s, t, a0) {
    ctx.globalAlpha = a0 * (0.45 + 0.2 * Math.sin(t * 7));
    if (w.evolved) ctx.drawImage(Glow.soft(s.color), -7, -4, 14, 8);
    else ctx.drawImage(Glow.soft(s.color), -4.5, 1.2, 9, 4.8);
  },

  shotgun(ctx, w, s, t, a0) {
    if (!w.evolved) return;
    const ready = w.readiness();
    const r = 3.4 + 2.4 * ready;
    ctx.globalAlpha = a0 * (0.35 + 0.65 * ready);
    ctx.drawImage(Glow.get(s.color), -1.2 - r, -r, r * 2, r * 2);
  },

  railgun(ctx, w, s, t, a0) {
    // the coils light up one after another while the slug charges
    const ready = w.readiness(), n = s.coils.length;
    const h = s.gap + s.rw + 0.6;
    ctx.fillStyle = s.color;
    for (let i = 0; i < n; i++) {
      const k = U.clamp(ready * n - i, 0, 1);
      if (k <= 0) break;
      const hh = w.evolved && s.coils[i] < 17 ? 4.5 : h;
      ctx.globalAlpha = a0 * k * 0.9;
      ctx.fillRect(s.coils[i] - 0.45, -hh, 0.9, hh * 2);
    }
    if (ready >= 1) {
      const r = 3 + 0.8 * Math.sin(t * 14);
      ctx.globalAlpha = a0 * 0.7;
      ctx.drawImage(Glow.get(s.color), s.len - 1 - r, -r, r * 2, r * 2);
    }
  },

  arc(ctx, w, s, t, a0) {
    const ready = w.readiness();
    const r = s.orbR * (1.4 + 1.1 * ready) + 0.5 * Math.sin(t * 23);
    ctx.globalAlpha = a0 * (0.5 + 0.5 * ready);
    ctx.drawImage(Glow.get(s.color), s.orbX - r * 1.6, -r * 1.6, r * 3.2, r * 3.2);
    // crackle: a zigzag from the orb to one prong tip, more often the fuller the charge
    if (Math.random() < 0.25 + 0.6 * ready) {
      const i = ((Math.random() * s.tips.length) >> 1) << 1;
      const tx = s.tips[i], ty = s.tips[i + 1];
      const dx = tx - s.orbX, dy = ty;
      ctx.globalAlpha = a0 * (0.6 + 0.4 * Math.random());
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(s.orbX, 0);
      for (let k = 1; k < 3; k++) {
        const f = k / 3, j = (Math.random() - 0.5) * 2.2;
        ctx.lineTo(s.orbX + dx * f - dy * j * 0.3, dy * f + j);
      }
      ctx.lineTo(tx, ty);
      ctx.stroke();
    }
  },

  blackhole(ctx, w, s, t, a0) {
    // the singularity swells while the next one charges
    const ready = w.readiness();
    const r = s.orbR * (0.45 + 0.55 * ready);
    const soft = Glow.soft(s.color);
    ctx.globalAlpha = a0 * (0.6 + 0.4 * ready);
    for (let k = s.twin ? -1 : 1; k <= 1; k += 2) {
      const y = s.twin ? k * 2.3 : 0;
      ctx.drawImage(soft, s.orbX - r * 3, y - r * 3, r * 6, r * 6);
    }
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = a0;
    ctx.fillStyle = '#000000';
    ctx.beginPath();
    for (let k = s.twin ? -1 : 1; k <= 1; k += 2) {
      const y = s.twin ? k * 2.3 : 0;
      ctx.moveTo(s.orbX + r, y);
      ctx.arc(s.orbX, y, r, 0, TAU);
    }
    ctx.fill();
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = s.hot;
    ctx.lineWidth = 0.5;
    ctx.stroke();
    if (w.evolved) {
      // accretion ring turning around the singularity like a gyroscope
      ctx.strokeStyle = s.color;
      ctx.lineWidth = 0.8;
      ctx.globalAlpha = a0 * 0.85;
      ctx.beginPath();
      ctx.ellipse(s.orbX, 0, s.orbR + 2.4, 1.6 + 1.2 * Math.abs(Math.sin(t * 1.3)), t * 2.4, 0, TAU);
      ctx.stroke();
    }
  },
};

// ---------- in-world sprites of the orbit weapons (drawn by Weapons.draw) ----------
// blades are designed for a blade size of 15 px (+x = direction of travel, +y = towards the player), drones for 8 px
// (+x = where they aim). each is built once
const ARMORY_FIELD = {
  // plasma blade: a hot crescent with a smear trailing along the orbit; drawn additive
  blade(ctx, P) {
    // bent for the base orbit radius of 95 px
    const bend = (x) => (x * x) / 190;
    // the smear is drawn as the shadow of a copy far off the canvas, which feathers its edges in every browser
    const off = 400;
    const g = ctx.createLinearGradient(1 - off, 0, -28 - off, 0);
    g.addColorStop(0, 'rgba(255,255,255,0.7)');
    g.addColorStop(0.45, 'rgba(255,255,255,0.22)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.beginPath();
    for (let i = 0; i <= 10; i++) {
      const x = (-28 * i) / 10;
      ctx.lineTo(x - off, -18 + 9 * (i / 10) + bend(x));
    }
    for (let i = 10; i >= 0; i--) {
      const x = (-16 * i) / 10;
      ctx.lineTo(x - off, 13 - 5 * (i / 10) + bend(x));
    }
    ctx.closePath();
    ctx.fillStyle = g;
    ctx.shadowColor = P.C;
    ctx.shadowBlur = 3 * ARMORY_SS;
    ctx.shadowOffsetX = off * ARMORY_SS;
    ctx.fill();
    ctx.shadowOffsetX = 0;
    ctx.shadowBlur = 0;
    // the outer tip is the fastest point and leaves a bright streak
    const sg = ctx.createLinearGradient(-3, 0, -24, 0);
    sg.addColorStop(0, U.rgba(P.hot, 0.9));
    sg.addColorStop(1, U.rgba(P.hot, 0));
    ctx.beginPath();
    for (let i = 0; i <= 8; i++) {
      const x = -3.5 - (20 * i) / 8;
      ctx.lineTo(x, -19.5 + bend(x) - bend(-3.5));
    }
    ctx.strokeStyle = sg;
    ctx.lineWidth = 1.1;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-3.5, -20);
    ctx.quadraticCurveTo(8, -4, 0.5, 17.5);
    ctx.quadraticCurveTo(-0.5, -1.5, -3.5, -20);
    ctx.closePath();
    AP.lit(ctx, P.C, 6);
    ctx.beginPath();
    ctx.moveTo(-2.2, -15);
    ctx.quadraticCurveTo(4.6, -3, 0.9, 12.5);
    ctx.quadraticCurveTo(0.9, -2, -2.2, -15);
    ctx.closePath();
    AP.lit(ctx, P.hot, 2);
    ctx.beginPath();
    ctx.moveTo(-3.5, -20);
    ctx.quadraticCurveTo(8, -4, 0.5, 17.5);
    AP.line(ctx, '#ffffff', 0.9, 2);
  },

  // buzzsaw: a toothed metal disc with a glowing rim; drawn solid
  saw(ctx, P) {
    const n = 10, st = TAU / n;
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const a = i * st;
      ctx.lineTo(Math.cos(a) * 12.6, Math.sin(a) * 12.6);
      ctx.lineTo(Math.cos(a + st * 0.2) * 16.8, Math.sin(a + st * 0.2) * 16.8);
      ctx.lineTo(Math.cos(a + st * 0.62) * 15.2, Math.sin(a + st * 0.62) * 15.2);
    }
    ctx.closePath();
    AP.part(ctx, AP.orb(ctx, 0, 0, 16.8, P), P.C, 1.3);
    AP.circle(ctx, 0, 0, 10.8);
    AP.line(ctx, U.rgba(P.C, 0.75), 1, 2);
    ctx.beginPath();
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * TAU;
      ctx.moveTo(Math.cos(a) * 7.4, Math.sin(a) * 7.4);
      ctx.arc(0, 0, 7.4, a, a + 1.2);
    }
    AP.line(ctx, 'rgba(1,3,8,0.9)', 2.2, 0);
    AP.circle(ctx, 0, 0, 4.2);
    AP.part(ctx, AP.orb(ctx, 0, 0, 4.2, P), P.C, 0.8);
    AP.circle(ctx, 0, 0, 1.7);
    AP.lit(ctx, P.hot, 3);
  },

  // combat drone: twin ducted rotors, an armoured body and a gun
  drone(ctx, P) {
    for (let k = -1; k <= 1; k += 2) ARMORY_FIELD.rotor(ctx, P, -1.2, k * 5.6, 3.3);
    AP.plate(ctx, -2.4, -5, 2.4, 10, 1, P, 0.6);
    AP.poly(ctx, [7, 0, 3, -2.6, -4.5, -2.2, -6, 0, -4.5, 2.2, 3, 2.6]);
    AP.part(ctx, AP.tube(ctx, -2.6, 2.6, P), P.C, 0.8);
    AP.plate(ctx, 5.5, -0.65, 4.5, 1.3, 0.4, P, 0.5);
    AP.circle(ctx, 2, 0, 1.3);
    AP.lit(ctx, P.hot, 2.5);
  },

  // hive fleet drone: a hex body carrying two micro-missiles
  hive(ctx, P) {
    for (let k = -1; k <= 1; k += 2) {
      const y = k * 4.9;
      AP.poly(ctx, [-4.6, y - 1.1, -6.4, y - 2.3, -6.4, y + 2.3, -4.6, y + 1.1]);
      AP.part(ctx, P.light, P.C, 0.45);
      AP.plate(ctx, -5.2, y - 1.1, 9.4, 2.2, 1.1, P, 0.55);
      AP.poly(ctx, [4.1, y - 1.1, 7.4, y, 4.1, y + 1.1]);
      AP.lit(ctx, '#ff5a3d', 2.5);
    }
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU;
      ctx.lineTo(Math.cos(a) * 4.9, Math.sin(a) * 4.9);
    }
    ctx.closePath();
    AP.part(ctx, AP.orb(ctx, 0, 0, 4.9, P), P.C, 0.9);
    AP.circle(ctx, 1.2, 0, 1.4);
    AP.lit(ctx, P.hot, 2.5);
  },

  // support drone from the combat drone upgrade: a delta wing with two rotors and a lens
  escort(ctx, P) {
    for (let k = -1; k <= 1; k += 2) ARMORY_FIELD.rotor(ctx, P, -3.2, k * 4.8, 2.7);
    AP.poly(ctx, [7.5, 0, -4.2, -5.6, -2.2, 0, -4.2, 5.6]);
    AP.part(ctx, AP.tube(ctx, -5.6, 5.6, P), P.C, 0.8);
    AP.circle(ctx, 1.6, 0, 1.45);
    AP.lit(ctx, P.hot, 2.5);
  },

  // ducted rotor: a ring around a spinning blur
  rotor(ctx, P, x, y, r) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, U.rgba(P.C, 0.45));
    g.addColorStop(0.6, U.rgba(P.C, 0.12));
    g.addColorStop(1, U.rgba(P.C, 0.3));
    AP.circle(ctx, x, y, r);
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = 'rgba(1,3,8,0.92)';
    ctx.lineWidth = 1.7;
    ctx.stroke();
    AP.line(ctx, P.C, 0.6, 1.5);
    ctx.beginPath();
    ctx.moveTo(x - r * 0.8, y - r * 0.3);
    ctx.lineTo(x + r * 0.8, y + r * 0.3);
    AP.line(ctx, 'rgba(255,255,255,0.3)', 0.45, 0);
  },
};

// sprite name -> colour, canvas half-size in its design px, design unit
const ARMORY_FIELD_DEFS = {
  blade: ['#ff3df2', 34, 15],
  saw: ['#ffc2f7', 20, 15],
  drone: ['#ffe066', 12, 8],
  hive: ['#ffe066', 11, 8],
  escort: ['#5dffea', 10, 8],
};

const Armory = {
  // specs per weapon id: an array indexed by (level - 1) * 2 + evolved, filled on first use
  specs: {},
  fields: {},

  // an in-world orbit weapon sprite; off is the centred draw offset and unit the design size it scales from
  field(name) {
    let f = this.fields[name];
    if (f) return f;
    const d = ARMORY_FIELD_DEFS[name], half = d[1];
    const P = AP.palette(d[0]);
    const c = this.canvas(half * 2, half * 2, half, half, (ctx) => ARMORY_FIELD[name](ctx, P));
    f = this.fields[name] = { c, off: -half, size: half * 2, unit: d[2] };
    return f;
  },

  mountsFor(p) {
    const id = p.char && p.char.id;
    return Object.hasOwn(ARMORY_MOUNTS, id) ? ARMORY_MOUNTS[id] : ARMORY_MOUNTS.unit07;
  },

  // how many weapons of the same kind came before w; weapons are only ever added, so this never changes for a weapon
  slot(p, w) {
    const list = p.weapons, kind = w.def.kind;
    let n = 0;
    for (let i = 0; i < list.length; i++) {
      const o = list[i];
      if (o === w) return n;
      if (o.def.kind === kind) n++;
    }
    return n;
  },

  spec(id, level, evolved) {
    const lv = U.clamp(level | 0, 1, 5);
    const i = (lv - 1) * 2 + (evolved ? 1 : 0);
    let row = this.specs[id];
    if (!row) row = this.specs[id] = [];
    let s = row[i];
    if (!s) {
      s = row[i] = ARMORY_SPEC[id](lv, evolved);
      s.id = id;
      s.lv = lv;
      s.evo = !!evolved;
      s.color = evolved ? ARMORY_EVO[id] : WEAPON_DEFS[id].color;
      s.sc = evolved ? ARMORY_EVO_SCALE : ARMORY_LEVEL_SCALE[lv - 1];
      s.hot = U.mix(s.color, '#ffffff', 0.5);
      s.c = null;
    }
    return s;
  },

  // the spec with its prerendered model; remembered on the weapon until its level or evolution changes
  model(w) {
    const key = w.level * 2 + (w.evolved ? 1 : 0);
    let s = w.armSpec;
    if (!s || w.armKey !== key) {
      s = w.armSpec = this.spec(w.id, w.level, w.evolved);
      w.armKey = key;
    }
    if (!s.c) this.build(s);
    return s;
  },

  build(s) {
    const P = AP.palette(s.color), b = s.box;
    s.bw = b[2] - b[0];
    s.bh = b[3] - b[1];
    s.c = this.canvas(s.bw, s.bh, -b[0], -b[1], (ctx) => ARMORY_MODEL[s.id](ctx, s, s.lv, s.evo, P));
    if (s.id === 'blades') {
      const r = s.rotorR;
      s.c2 = this.canvas(r * 2, r * 2, r, r, (ctx) => ARMORY_MODEL.bladesRotor(ctx, s, s.lv, s.evo, P));
    }
  },

  canvas(w, h, ox, oy, draw) {
    const c = document.createElement('canvas');
    c.width = Math.ceil(w * ARMORY_SS);
    c.height = Math.ceil(h * ARMORY_SS);
    const ctx = c.getContext('2d');
    ctx.setTransform(ARMORY_SS, 0, 0, ARMORY_SS, ox * ARMORY_SS, oy * ARMORY_SS);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    draw(ctx);
    return c;
  },

  // draws the equipped weapons in the player's local frame (origin at the player, +x along the aim, +y to its right).
  // layer 'under' comes before the body sprite (the chin gun), 'over' after it: arm guns, shoulder guns, back modules
  drawMounted(ctx, p, g, R, layer) {
    const list = p.weapons, n = list.length;
    if (!n) return;
    const mt = this.mountsFor(p), k = R / ARMORY_UNIT, t = g.time, a0 = ctx.globalAlpha;
    const am = mt.aimed;
    if (layer === 'under') {
      let ai = 0;
      for (let i = 0; i < n; i++) {
        const w = list[i];
        if (w.def.kind !== 'aimed') continue;
        if (ai === 4) this.drawGun(ctx, w, am[8] * R, am[9] * R, k, 1, t, a0);
        ai++;
      }
      return;
    }
    // arms first, the shoulder guns sit higher and overlap them, the small back modules go on top so none gets buried
    for (let pass = 0; pass < 2; pass++) {
      let ai = 0;
      for (let i = 0; i < n; i++) {
        const w = list[i];
        if (w.def.kind !== 'aimed') continue;
        if (ai < 4 && (ai >> 1) === pass) {
          const y = am[ai * 2 + 1];
          this.drawGun(ctx, w, am[ai * 2] * R, y * R, k * ARMORY_SLOT_SCALE[ai], y < 0 ? -1 : 1, t, a0);
        }
        ai++;
      }
    }
    let bi = 0;
    for (let i = 0; i < n; i++) {
      const w = list[i];
      if (w.def.kind === 'aimed' || bi > 1) continue;
      const y = mt.back[bi * 2 + 1];
      this.drawBack(ctx, w, p, mt.back[bi * 2] * R, y * R, k, y < 0 ? -1 : 1, t, a0);
      bi++;
    }
  },

  // one aimed weapon at its mount; flip -1 mirrors the model for the left side
  drawGun(ctx, w, x, y, k, flip, t, a0) {
    const s = this.model(w);
    const since = t - (w.kickT === undefined ? -9 : w.kickT);
    const kick = since >= 0 && since < ARMORY_KICK_T ? 1 - since / ARMORY_KICK_T : 0;
    const ox = x - kick * kick * (ARMORY_KICK[w.id] || 0) * k;
    const kx = k * s.sc, ky = kx * flip;
    ctx.translate(ox, y);
    ctx.scale(kx, ky);
    ctx.drawImage(s.c, s.box[0], s.box[1], s.bw, s.bh);
    ctx.globalCompositeOperation = 'lighter';
    const heat = since >= 0 && since < ARMORY_HEAT_T ? 1 - since / ARMORY_HEAT_T : 0;
    if (heat > 0) {
      const hr = 3.5 + 3.5 * heat;
      ctx.globalAlpha = a0 * heat;
      ctx.drawImage(Glow.get(s.color), s.tip - hr, -hr, hr * 2, hr * 2);
    }
    ARMORY_LIVE[w.id](ctx, w, s, t, a0);
    ctx.globalAlpha = a0;
    ctx.globalCompositeOperation = 'source-over';
    ctx.scale(1 / kx, 1 / ky);
    ctx.translate(-ox, -y);
  },

  // an orbit weapon's back module: the blade reactor turns with the blades, the drone bay shows a light per drone
  drawBack(ctx, w, p, x, y, k, flip, t, a0) {
    const s = this.model(w);
    const kx = k * s.sc, ky = kx * flip;
    ctx.translate(x, y);
    ctx.scale(kx, ky);
    ctx.drawImage(s.c, s.box[0], s.box[1], s.bw, s.bh);
    if (w.id === 'blades') {
      // in the mirrored frame the same world turn needs the opposite angle
      const a = flip * ((w.state.a || 0) - p.aim), r = s.rotorR;
      ctx.rotate(a);
      ctx.drawImage(s.c2, -r, -r, r * 2, r * 2);
      ctx.rotate(-a);
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = a0 * (0.55 + 0.25 * Math.sin(t * 8));
      ctx.drawImage(Glow.get(s.color), -4, -4, 8, 8);
    } else {
      const drones = w.state.list;
      const cnt = drones ? Math.min(drones.length, 8) : 0;
      const cd = w.s.cd;
      ctx.globalCompositeOperation = 'lighter';
      const img = Glow.get(w.evolved ? '#ff5a3d' : s.color);
      for (let i = 0; i < cnt; i++) {
        const d = drones[i];
        // bright while hunting, a flash right after a shot, dim while idle
        const fired = d.t > cd - 0.12;
        const lit = fired ? 1 : d.target && !d.target.dead ? 0.7 : 0.3;
        const r = (w.evolved ? 2.2 : 1.6) * (fired ? 1.5 : 1);
        ctx.globalAlpha = a0 * lit;
        ctx.drawImage(img, s.lights[i * 2] - r, s.lights[i * 2 + 1] - r, r * 2, r * 2);
      }
    }
    ctx.globalAlpha = a0;
    ctx.globalCompositeOperation = 'source-over';
    ctx.scale(1 / kx, 1 / ky);
    ctx.translate(-x, -y);
  },

  // world position where a shot at angle a leaves: shots into the aim's half leave from the muzzle of the weapon's
  // model, the mirrored shots behind the player keep leaving from the centre at distance fwd
  muzzle(p, w, a, fwd, out) {
    const ca = Math.cos(a), sa = Math.sin(a);
    const c = Math.cos(p.aim), sn = Math.sin(p.aim);
    if (!w || w.def.kind !== 'aimed' || ca * c + sa * sn <= 0) {
      out[0] = p.x + ca * fwd;
      out[1] = p.y + sa * fwd;
      return out;
    }
    const R = Chassis.bodyR(p), k = R / ARMORY_UNIT;
    const am = this.mountsFor(p).aimed, i = Math.min(this.slot(p, w), 4);
    const s = this.spec(w.id, w.level, w.evolved);
    const lx = am[i * 2] * R + s.tip * s.sc * ARMORY_SLOT_SCALE[i] * k, ly = am[i * 2 + 1] * R;
    out[0] = p.x + c * lx - sn * ly;
    out[1] = p.y + sn * lx + c * ly;
    return out;
  },
};
