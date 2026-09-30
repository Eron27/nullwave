'use strict';
// telegraphed attacks: blast circles, shockwaves, beams, slashes and corruption zones

// cosmetic emitters are tuned per 60 fps frame; rates scale with dt so every refresh rate looks the same
const HAZARD_FX_FPS = 60;

const Hazards = {
  list: [],
  uid: 0,

  clear() { this.list.length = 0; },

  add(h) {
    h.t = 0;
    this.list.push(h);
    return h;
  },

  circle(x, y, r, delay, dmg, o) {
    o = o || {};
    return this.add({
      kind: 'circle', x, y, r, delay, dmg,
      color: o.color || '#ff2a55', friendly: !!o.friendly,
      sound: o.sound === undefined ? 'explosion' : o.sound,
      shake: o.shake === undefined ? 0.12 : o.shake,
      onBlast: o.onBlast || null, beam: !!o.beam, noBlast: !!o.noBlast, both: !!o.both, edmg: o.edmg || 0,
    });
  },

  wave(x, y, speed, maxR, width, dmg, o) {
    o = o || {};
    return this.add({ kind: 'wave', x, y, r: o.r0 || 20, speed, maxR, width, dmg, color: o.color || '#ff5a36', hit: false });
  },

  beam(o) {
    return this.add(Object.assign({
      kind: 'beam', owner: null, x: 0, y: 0, angle: 0, len: 900, width: 24, warm: 0.8, dur: 2,
      dmg: 20, rot: 0, color: '#ff2a55', offset: 0,
    }, o));
  },

  // a runner along a line (train, convoy, data packets): a warning stripe first, then a body that sweeps the whole
  // line. it hurts the player once and pushes them aside, and runs over every enemy in its way once
  train(x1, y1, x2, y2, o) {
    const len = Math.hypot(x2 - x1, y2 - y1) || 1;
    return this.add({
      kind: 'train', x1, y1, dx: (x2 - x1) / len, dy: (y2 - y1) / len, len, uid: ++this.uid, horn: false, kills: 0,
      warn: o.warn || 1.6, speed: o.speed || 1400, cars: o.cars || 5, carLen: o.carLen || 110, width: o.width || 70,
      dmg: o.dmg || 15, edmg: o.edmg || 200, color: o.color || '#ffb627',
    });
  },

  line(x1, y1, x2, y2, width, dur, color) {
    return this.add({ kind: 'line', x1, y1, x2, y2, width, dur, color: color || '#ff2a55' });
  },

  sector(x, y, angle, arc, r, delay, dmg, o) {
    o = o || {};
    return this.add({ kind: 'sector', x, y, angle, arc, r, delay, dmg, color: o.color || '#ff2a55', owner: o.owner || null, fired: false });
  },

  zone(x, y, w, h, warn, dur, dmg, o) {
    o = o || {};
    return this.add({ kind: 'zone', x, y, w, h, warn, dur, dmg, color: o.color || '#ff0044' });
  },

  update(dt, g) {
    const p = g.player;
    const list = this.list;
    for (let i = list.length - 1; i >= 0; i--) {
      const h = list[i];
      if (!h) continue;
      h.t += dt;
      let remove = false;
      switch (h.kind) {
        case 'circle':
          if (h.t >= h.delay) {
            if (h.dmg > 0) {
              // environment blasts (both) hurt the player and the enemies alike
              if (h.friendly || h.both) {
                g.damageEnemiesInRadius(h.x, h.y, h.r, h.both ? h.edmg : h.dmg, { source: 'ability', kb: 380, color: h.color });
              }
              if (!h.friendly && p && U.dist2(p.x, p.y, h.x, h.y) < Math.pow(h.r + p.r * 0.4, 2)) {
                p.takeDamage(h.dmg, h);
              }
            }
            if (!h.noBlast) {
              Particles.explosion(h.x, h.y, h.r, h.color);
              if (h.beam) Particles.flash(h.x, h.y, h.r * 1.6, '#ffffff', 0.3);
              g.shake(h.shake);
              if (h.sound) AudioSys.play(h.sound, { big: h.r > 120 });
            }
            if (h.onBlast) h.onBlast(g, h);
            remove = true;
          }
          break;
        case 'wave':
          h.r += h.speed * dt;
          if (p && !h.hit) {
            const d = U.dist(p.x, p.y, h.x, h.y);
            if (Math.abs(d - h.r) < h.width * 0.5 + p.r * 0.5 && p.takeDamage(h.dmg, h)) h.hit = true;
          }
          if (h.r >= h.maxR) remove = true;
          break;
        case 'beam': {
          if (h.owner) {
            if (h.owner.dead) { remove = true; break; }
            h.x = h.owner.x;
            h.y = h.owner.y;
          }
          const active = h.t > h.warm && h.t < h.warm + h.dur;
          if (h.t > h.warm) h.angle += h.rot * dt;
          if (active && p) {
            const x1 = h.x + Math.cos(h.angle) * h.offset, y1 = h.y + Math.sin(h.angle) * h.offset;
            const x2 = h.x + Math.cos(h.angle) * h.len, y2 = h.y + Math.sin(h.angle) * h.len;
            if (U.pointSegDist2(p.x, p.y, x1, y1, x2, y2) < Math.pow(h.width * 0.5 + p.r * 0.5, 2)) p.takeDamage(h.dmg, h);
          }
          // tip sparks spawn here, not in drawHigh, so they follow sim time instead of drawn frames
          if (active && Math.random() < 0.5 * HAZARD_FX_FPS * dt) {
            Particles.sparks(h.x + Math.cos(h.angle) * h.len, h.y + Math.sin(h.angle) * h.len, 1, h.color, null, TAU, 300, 0.25, 2);
          }
          if (h.t >= h.warm + h.dur) remove = true;
          break;
        }
        case 'train': {
          const run = (h.t - h.warn) * h.speed;
          if (run > h.len + h.cars * h.carLen) {
            // a runner that cleared a crowd gets its own shout-out
            if (h.kills >= 5) {
              g.callout(Lang.t('ev.runover', { n: h.kills }), h.color);
              AudioSys.play('streak');
            }
            remove = true;
            break;
          }
          if (run <= 0) break;
          if (!h.horn) {
            h.horn = true;
            AudioSys.play('alarm');
            g.shake(0.2);
          }
          const hs = Math.min(run, h.len), ts = Math.max(0, run - h.cars * h.carLen), hw = h.width / 2;
          const ax = h.x1 + h.dx * ts, ay = h.y1 + h.dy * ts, bx = h.x1 + h.dx * hs, by = h.y1 + h.dy * hs;
          if (p && U.pointSegDist2(p.x, p.y, ax, ay, bx, by) < Math.pow(hw + p.r * 0.6, 2) && p.takeDamage(h.dmg, h)) {
            const side = (p.x - ax) * -h.dy + (p.y - ay) * h.dx >= 0 ? 1 : -1;
            p.vx += -h.dy * side * 900;
            p.vy += h.dx * side * 900;
            g.callout(Lang.t(h.cars > 4 ? 'ev.hitTrain' : 'ev.hitConvoy'), h.color);
          }
          // only the front car can meet an enemy first, the cars behind pass the same ground
          const fs = Math.max(ts, hs - h.carLen);
          const hits = g.enemiesOnSegment(h.x1 + h.dx * fs, h.y1 + h.dy * fs, bx, by, hw);
          for (let k = 0; k < hits.length; k++) {
            const e = hits[k];
            if (e.isBoss || e.trainHit === h.uid) continue;
            e.trainHit = h.uid;
            const side = (e.x - ax) * -h.dy + (e.y - ay) * h.dx >= 0 ? 1 : -1;
            g.damageEnemy(e, h.edmg, { source: 'explosion', kb: 700, dirX: -h.dy * side, dirY: h.dx * side, color: h.color });
            if (e.dead) h.kills++;
          }
          break;
        }
        case 'line':
          if (h.t >= h.dur) remove = true;
          break;
        case 'sector':
          if (!h.fired && h.t >= h.delay) {
            h.fired = true;
            if (h.owner && h.owner.dead) { remove = true; break; }
            if (p) {
              const d = U.dist(p.x, p.y, h.x, h.y);
              const a = U.angle(h.x, h.y, p.x, p.y);
              if (d < h.r + p.r * 0.4 && Math.abs(U.angleDiff(h.angle, a)) < h.arc / 2) p.takeDamage(h.dmg, h);
            }
            for (let k = 0; k < 7; k++) {
              const a = h.angle - h.arc / 2 + (h.arc * k) / 6;
              Particles.sparks(h.x + Math.cos(a) * h.r * 0.7, h.y + Math.sin(a) * h.r * 0.7, 2, h.color, a + Math.PI / 2, 0.6, 500, 0.25, 2);
            }
            AudioSys.play('blade');
          }
          if (h.t >= h.delay + 0.18) remove = true;
          break;
        case 'zone':
          if (p && h.t > h.warn && p.x > h.x && p.x < h.x + h.w && p.y > h.y && p.y < h.y + h.h) p.takeDamage(h.dmg, h);
          if (h.t > h.warn + h.dur) remove = true;
          break;
      }
      // the list may have been cleared by a boss death during this update
      if (remove && list[i] === h) {
        const last = list.pop();
        if (i < list.length) list[i] = last;
      }
    }
  },

  // ground layer: telegraphs drawn beneath units
  drawLow(ctx, t) {
    for (const h of this.list) {
      switch (h.kind) {
        case 'circle': {
          const k = U.clamp(h.t / h.delay, 0, 1);
          const blink = k > 0.75 ? (Math.sin(t * 40) > 0 ? 1 : 0.55) : 1;
          ctx.globalAlpha = (0.1 + k * 0.14) * blink;
          ctx.fillStyle = h.color;
          ctx.beginPath();
          ctx.arc(h.x, h.y, h.r, 0, TAU);
          ctx.fill();
          ctx.globalAlpha = 0.28 * blink;
          ctx.beginPath();
          ctx.arc(h.x, h.y, Math.max(1, h.r * k), 0, TAU);
          ctx.fill();
          ctx.globalAlpha = 0.9 * blink;
          ctx.strokeStyle = h.color;
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(h.x, h.y, h.r, 0, TAU);
          ctx.stroke();
          if (h.beam) {
            ctx.globalAlpha = 0.25 + k * 0.5;
            ctx.lineWidth = 2 + k * 6;
            ctx.beginPath();
            ctx.moveTo(h.x, h.y);
            ctx.lineTo(h.x, h.y - 1200);
            ctx.stroke();
          }
          ctx.globalAlpha = 1;
          break;
        }
        case 'line': {
          const k = U.clamp(h.t / h.dur, 0, 1);
          ctx.globalAlpha = 0.12 + 0.3 * k + (Math.sin(t * 30) > 0 ? 0.1 : 0);
          ctx.strokeStyle = h.color;
          ctx.lineCap = 'round';
          ctx.lineWidth = h.width;
          ctx.beginPath();
          ctx.moveTo(h.x1, h.y1);
          ctx.lineTo(h.x2, h.y2);
          ctx.stroke();
          ctx.globalAlpha = 0.8;
          ctx.lineWidth = 2;
          ctx.stroke();
          ctx.globalAlpha = 1;
          ctx.lineCap = 'butt';
          break;
        }
        case 'sector': {
          const k = U.clamp(h.t / h.delay, 0, 1);
          ctx.fillStyle = h.color;
          ctx.globalAlpha = h.fired ? 0.55 * (1 - (h.t - h.delay) / 0.18) : 0.1 + k * 0.25;
          ctx.beginPath();
          ctx.moveTo(h.x, h.y);
          ctx.arc(h.x, h.y, h.r * (h.fired ? 1 : 0.35 + 0.65 * k), h.angle - h.arc / 2, h.angle + h.arc / 2);
          ctx.closePath();
          ctx.fill();
          ctx.globalAlpha = 0.85;
          ctx.strokeStyle = h.color;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(h.x, h.y, h.r, h.angle - h.arc / 2, h.angle + h.arc / 2);
          ctx.stroke();
          ctx.globalAlpha = 1;
          break;
        }
        case 'zone': {
          const active = h.t > h.warn;
          if (!active) {
            const k = h.t / h.warn;
            ctx.globalAlpha = 0.08 + 0.2 * k + (Math.sin(t * 25) > 0 ? 0.08 : 0);
            ctx.fillStyle = h.color;
            ctx.fillRect(h.x, h.y, h.w, h.h);
            ctx.globalAlpha = 0.8;
            ctx.strokeStyle = h.color;
            ctx.lineWidth = 2;
            ctx.setLineDash([12, 8]);
            ctx.strokeRect(h.x + 2, h.y + 2, h.w - 4, h.h - 4);
            ctx.setLineDash([]);
          } else {
            const fade = Math.min(1, (h.warn + h.dur - h.t) / 0.4);
            ctx.globalAlpha = 0.5 * fade;
            ctx.fillStyle = '#1a0010';
            ctx.fillRect(h.x, h.y, h.w, h.h);
            ctx.globalCompositeOperation = 'lighter';
            ctx.globalAlpha = 0.35 * fade;
            ctx.fillStyle = h.color;
            for (let k = 0; k < 5; k++) {
              const gx = h.x + Math.random() * (h.w - 20), gy = h.y + Math.random() * (h.h - 8);
              ctx.fillRect(gx, gy, 8 + Math.random() * 30, 3 + Math.random() * 6);
            }
            ctx.globalAlpha = 0.9 * fade;
            ctx.strokeStyle = h.color;
            ctx.lineWidth = 3;
            ctx.strokeRect(h.x, h.y, h.w, h.h);
            ctx.globalCompositeOperation = 'source-over';
          }
          ctx.globalAlpha = 1;
          break;
        }
      }
    }
  },

  // top layer: beams and shockwaves drawn above units
  // warning stripe while it comes, then the cars: dark hulls with a neon outline, lit windows and headlights
  drawTrain(ctx, h, t) {
    const hw = h.width / 2, run = (h.t - h.warn) * h.speed;
    ctx.save();
    ctx.translate(h.x1, h.y1);
    ctx.rotate(Math.atan2(h.dy, h.dx));
    if (run <= 0) {
      const k = h.t / h.warn, blink = Math.sin(t * (10 + 14 * k)) > 0 ? 1 : 0.45;
      ctx.fillStyle = h.color;
      ctx.globalAlpha = (0.06 + 0.1 * k) * blink;
      ctx.fillRect(0, -hw, h.len, h.width);
      ctx.globalAlpha = (0.4 + 0.5 * k) * blink;
      ctx.strokeStyle = h.color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, -hw); ctx.lineTo(h.len, -hw);
      ctx.moveTo(0, hw); ctx.lineTo(h.len, hw);
      ctx.stroke();
    } else {
      const glow = Glow.get(h.color);
      for (let c = 0; c < h.cars; c++) {
        const x1 = run - c * h.carLen, x0 = x1 - h.carLen + 10;
        if (x1 < 0 || x0 > h.len) continue;
        ctx.globalAlpha = 1;
        ctx.fillStyle = '#0a0d18';
        ctx.fillRect(x0, -hw, x1 - x0, h.width);
        ctx.strokeStyle = h.color;
        ctx.lineWidth = 3;
        ctx.strokeRect(x0, -hw, x1 - x0, h.width);
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = h.color;
        ctx.globalAlpha = 0.55;
        for (let w = x0 + 12; w < x1 - 18; w += 22) {
          ctx.fillRect(w, -hw + 6, 12, 6);
          ctx.fillRect(w, hw - 12, 12, 6);
        }
        if (c === 0) {
          ctx.globalAlpha = 0.9;
          ctx.drawImage(glow, x1 - 30, -hw - 10, 90, h.width + 20);
        }
        ctx.globalCompositeOperation = 'source-over';
      }
    }
    ctx.restore();
  },

  drawHigh(ctx, t) {
    ctx.lineCap = 'round';
    for (const h of this.list) {
      if (h.kind === 'train') {
        this.drawTrain(ctx, h, t);
        continue;
      }
      if (h.kind === 'wave') {
        const fade = 1 - h.r / h.maxR;
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = h.color;
        ctx.globalAlpha = 0.35 * fade + 0.15;
        ctx.lineWidth = h.width;
        ctx.beginPath();
        ctx.arc(h.x, h.y, h.r, 0, TAU);
        ctx.stroke();
        ctx.globalAlpha = 0.9 * fade + 0.1;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.5;
        ctx.stroke();
        ctx.globalCompositeOperation = 'source-over';
      } else if (h.kind === 'beam') {
        const x1 = h.x + Math.cos(h.angle) * h.offset, y1 = h.y + Math.sin(h.angle) * h.offset;
        const x2 = h.x + Math.cos(h.angle) * h.len, y2 = h.y + Math.sin(h.angle) * h.len;
        if (h.t < h.warm) {
          const k = h.t / h.warm;
          ctx.strokeStyle = h.color;
          ctx.globalAlpha = 0.25 + 0.45 * k * (Math.sin(t * 40) > 0 ? 1 : 0.5);
          ctx.lineWidth = 1.5 + k * 3;
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y2);
          ctx.stroke();
        } else {
          const end = h.warm + h.dur;
          const fade = Math.min(1, (h.t - h.warm) / 0.08, (end - h.t) / 0.15);
          const wob = 1 + Math.sin(t * 50) * 0.08;
          ctx.globalCompositeOperation = 'lighter';
          ctx.strokeStyle = h.color;
          ctx.globalAlpha = 0.3 * fade;
          ctx.lineWidth = h.width * 2.4 * wob;
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y2);
          ctx.stroke();
          ctx.globalAlpha = 0.85 * fade;
          ctx.lineWidth = h.width * wob;
          ctx.stroke();
          ctx.strokeStyle = '#ffffff';
          ctx.globalAlpha = fade;
          ctx.lineWidth = h.width * 0.35;
          ctx.stroke();
          ctx.globalCompositeOperation = 'source-over';
        }
        ctx.globalAlpha = 1;
      }
    }
    ctx.lineCap = 'butt';
  },
};
