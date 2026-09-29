'use strict';
// player and enemy projectiles with pooling

// cosmetic emitters are tuned per 60 fps frame; rates scale with dt so every refresh rate looks the same
const PROJ_FX_FPS = 60;
// homing shots steer every step but search for the nearest enemy only this often
const HOMING_RANGE = 380;
const HOMING_RETARGET = 0.1;
// shots fly from the player's centre line; a shot from a mounted gun is drawn from the gun's muzzle and slides onto its
// real path over this time, so collision never changes (vox/voy/vt, set by Weapons.fromGun)
const PROJ_VIS_T = 0.1;

const Projectiles = {
  player: [],
  enemy: [],
  pool: [],
  tmp: [],

  clear() {
    for (const p of this.player) this.pool.push(p);
    for (const p of this.enemy) this.pool.push(p);
    this.player.length = 0;
    this.enemy.length = 0;
  },

  obtain() { return this.pool.pop() || {}; },

  firePlayer(o) {
    const p = this.obtain();
    p.x = o.x; p.y = o.y; p.vx = o.vx; p.vy = o.vy;
    p.r = o.r || 5;
    p.dmg = o.dmg || 10;
    p.pierce = o.pierce || 0;
    p.life = o.life || 1;
    p.color = o.color || '#29e7ff';
    p.weapon = o.weapon || null;
    p.kb = o.kb === undefined ? 120 : o.kb;
    p.bounce = o.bounce || 0;
    p.explode = o.explode || 0;
    p.explodeDmg = o.explodeDmg || 0;
    p.homing = o.homing || 0;
    p.drag = o.drag || 0;
    p.noWall = !!o.noWall;
    p.canSplit = o.canSplit !== false;
    p.len = o.len === undefined ? 1 : o.len;
    p.style = o.style || 'bolt';
    p.critBonus = o.critBonus || 0;
    p.hits = null;
    p.age = 0;
    // pooled objects must not keep chasing the previous owner's target
    p.target = null;
    p.retarget = 0;
    p.trailFx = 0.5;
    p.vox = 0;
    p.voy = 0;
    p.vt = 0;
    this.player.push(p);
    return p;
  },

  fireEnemy(o) {
    const p = this.obtain();
    p.x = o.x; p.y = o.y; p.vx = o.vx; p.vy = o.vy;
    p.r = o.r || 7;
    p.dmg = o.dmg || 10;
    p.life = o.life || 4;
    p.color = o.color || '#ff2a55';
    p.homing = o.homing || 0;
    p.turn = o.turn || 0;
    p.accel = o.accel || 0;
    p.maxSpeed = o.maxSpeed || 900;
    p.delay = o.delay || 0;
    p.style = o.style || 'orb';
    p.free = !!o.free;
    p.age = 0;
    p.target = null;
    this.enemy.push(p);
    return p;
  },

  update(dt, g) {
    this.updatePlayer(dt, g);
    this.updateEnemy(dt * g.enemyTimeScale, g);
  },

  remove(list, i) {
    const p = list[i];
    const last = list.pop();
    if (i < list.length) list[i] = last;
    if (p) this.pool.push(p);
  },

  nearestEnemy(g, x, y, range, exclude) {
    const cands = g.grid.query(x, y, range, this.tmp);
    let best = null, bd = range * range;
    for (const e of cands) {
      if (e.dead || e.spawnT > 0 || e.untargetable) continue;
      if (exclude && exclude.includes(e.id)) continue;
      const d2 = U.dist2(x, y, e.x, e.y);
      if (d2 < bd) { bd = d2; best = e; }
    }
    return best;
  },

  updatePlayer(dt, g) {
    const list = this.player;
    for (let i = list.length - 1; i >= 0; i--) {
      const p = list[i];
      if (!p) continue;
      p.age += dt;
      p.life -= dt;
      if (p.vt > 0) p.vt -= dt;
      if (p.homing > 0 && p.age > 0.05) {
        // steer every step but search the grid only a few times per second or when the target is lost
        let t = p.target;
        p.retarget -= dt;
        if (p.retarget <= 0 || !t || t.dead || t.spawnT > 0 || t.untargetable || U.dist2(p.x, p.y, t.x, t.y) > HOMING_RANGE * HOMING_RANGE) {
          p.retarget = HOMING_RETARGET;
          t = p.target = this.nearestEnemy(g, p.x, p.y, HOMING_RANGE, p.hits);
        }
        if (t) {
          const sp = Math.hypot(p.vx, p.vy);
          const cur = Math.atan2(p.vy, p.vx);
          const na = U.rotateTowards(cur, U.angle(p.x, p.y, t.x, t.y), p.homing * dt);
          p.vx = Math.cos(na) * sp;
          p.vy = Math.sin(na) * sp;
        }
      }
      if (p.drag) {
        const k = Math.max(0, 1 - p.drag * dt);
        p.vx *= k;
        p.vy *= k;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.style === 'missile') {
        p.trailFx += 0.6 * PROJ_FX_FPS * dt;
        while (p.trailFx >= 1) {
          p.trailFx -= 1;
          Particles.trail(p.x, p.y, p.color, 5, 0.25);
        }
      }

      let remove = p.life <= 0;
      if (!remove && !p.noWall && World.pointBlocked(p.x, p.y)) {
        remove = true;
        Particles.sparks(p.x, p.y, 3, p.color, Math.atan2(-p.vy, -p.vx), 1.4, 240, 0.2, 1.5);
      }
      if (!remove) {
        const cands = g.grid.query(p.x, p.y, p.r + 8, this.tmp);
        for (let k = 0; k < cands.length; k++) {
          const e = cands[k];
          if (e.dead || e.spawnT > 0 || e.untargetable) continue;
          const rr = e.r + p.r;
          if (U.dist2(p.x, p.y, e.x, e.y) > rr * rr) continue;
          if (p.hits && p.hits.includes(e.id)) continue;
          const res = g.projectileHit(p, e);
          if (!p.hits) p.hits = [];
          p.hits.push(e.id);
          // a hit enemy is excluded from homing, so drop it from the cache too
          if (p.target === e) p.target = null;
          if (res === 'blocked') { remove = true; break; }
          if (p.pierce > 0) { p.pierce--; continue; }
          if (p.bounce > 0 && this.bounce(p, g)) { p.bounce--; break; }
          remove = true;
          break;
        }
      }
      if (remove) {
        if (p.explode > 0) g.explode(p.x, p.y, p.explode, p.explodeDmg || p.dmg * 0.6, { color: p.color, small: p.explode < 60, source: p.weapon ? p.weapon.id : 'explosion' });
        this.remove(list, i);
      }
    }
  },

  bounce(p, g) {
    const t = this.nearestEnemy(g, p.x, p.y, 280, p.hits);
    if (!t) return false;
    const sp = Math.max(500, Math.hypot(p.vx, p.vy));
    const a = U.angle(p.x, p.y, t.x, t.y);
    p.vx = Math.cos(a) * sp;
    p.vy = Math.sin(a) * sp;
    p.life = Math.max(p.life, 0.45);
    // same search homing would run next step, so reuse it
    p.target = t;
    p.retarget = HOMING_RETARGET;
    Particles.sparks(p.x, p.y, 3, p.color, a, 0.8, 300, 0.18, 1.5);
    return true;
  },

  updateEnemy(dt, g) {
    const list = this.enemy, pl = g.player;
    const arena = g.arena;
    for (let i = list.length - 1; i >= 0; i--) {
      const p = list[i];
      if (!p) continue;
      if (p.life <= 0) { this.remove(list, i); continue; }
      if (p.delay > 0) { p.delay -= dt; continue; }
      p.age += dt;
      p.life -= dt;
      if (p.turn) {
        const c = Math.cos(p.turn * dt), s = Math.sin(p.turn * dt);
        const vx = p.vx * c - p.vy * s;
        p.vy = p.vx * s + p.vy * c;
        p.vx = vx;
      }
      if (p.accel) {
        const sp = Math.hypot(p.vx, p.vy);
        const ns = U.clamp(sp + p.accel * dt, 30, p.maxSpeed);
        p.vx *= ns / (sp || 1);
        p.vy *= ns / (sp || 1);
      }
      if (p.homing && pl && p.age < 2.2) {
        const sp = Math.hypot(p.vx, p.vy);
        const na = U.rotateTowards(Math.atan2(p.vy, p.vx), U.angle(p.x, p.y, pl.x, pl.y), p.homing * dt);
        p.vx = Math.cos(na) * sp;
        p.vy = Math.sin(na) * sp;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.style === 'missile' && Math.random() < 0.5 * PROJ_FX_FPS * dt) Particles.trail(p.x, p.y, '#ff8a3d', 6, 0.3);

      let remove = p.life <= 0;
      if (!remove && World.pointBlocked(p.x, p.y)) {
        remove = true;
        Particles.sparks(p.x, p.y, 3, p.color, null, TAU, 200, 0.2, 1.5);
      }
      if (!remove && arena && !p.free && U.dist2(p.x, p.y, arena.x, arena.y) > Math.pow(arena.r + 60, 2)) remove = true;
      if (!remove && pl && !pl.dead) {
        const rr = p.r + pl.r * 0.55;
        if (U.dist2(p.x, p.y, pl.x, pl.y) < rr * rr && pl.takeDamage(p.dmg, p)) {
          remove = true;
          Particles.sparks(p.x, p.y, 5, p.color, null, TAU, 260, 0.25, 2);
        }
      }
      if (remove) this.remove(list, i);
    }
  },

  // clear enemy shots in a radius (emp, shields); only marks them so it is safe mid-update
  eraseEnemy(x, y, r) {
    const list = this.enemy;
    let n = 0;
    for (let i = 0; i < list.length; i++) {
      const p = list[i];
      if (p.life <= 0) continue;
      if (U.dist2(p.x, p.y, x, y) < r * r) {
        Particles.burst(p.x, p.y, 2, '#9fdcff', 80, 0.25, 4);
        p.life = 0;
        p.delay = 0;
        n++;
      }
    }
    return n;
  },

  // ponytail: each player shot draws its own glow and two strokes (~290 visible in maxed builds); batch by color like Particles.draw when the benchmark shows it
  draw(ctx, view) {
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';
    const pl = this.player;
    for (let i = 0; i < pl.length; i++) {
      const p = pl[i];
      if (p.x < view.x0 || p.x > view.x1 || p.y < view.y0 || p.y > view.y1) continue;
      // drawn position: the real one plus the fading offset towards the gun that fired it
      const k = p.vt > 0 ? p.vt / PROJ_VIS_T : 0;
      const x = p.x + p.vox * k, y = p.y + p.voy * k;
      const g = Glow.get(p.color);
      const s = p.r * (p.style === 'nova' ? 4.5 : 3.2);
      ctx.drawImage(g, x - s, y - s, s * 2, s * 2);
      if (p.style === 'bolt' || p.style === 'missile') {
        const sp = Math.hypot(p.vx, p.vy) || 1;
        const tail = p.r * 1.5 + sp * 0.016 * p.len;
        const tx = x - p.vx / sp * tail, ty = y - p.vy / sp * tail;
        ctx.strokeStyle = p.color;
        ctx.lineWidth = p.r * 1.2;
        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.lineTo(x, y);
        ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = p.r * 0.5;
        ctx.stroke();
      }
    }
    ctx.globalCompositeOperation = 'source-over';
    ctx.lineCap = 'butt';

    const el = this.enemy;
    if (!el.length) return;
    // pending shots show as faint sparks so delayed patterns stay readable
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < el.length; i++) {
      const p = el[i];
      if (p.delay <= 0 || p.x < view.x0 || p.x > view.x1 || p.y < view.y0 || p.y > view.y1) continue;
      ctx.globalAlpha = 0.35;
      ctx.drawImage(Glow.get(p.color), p.x - p.r * 1.5, p.y - p.r * 1.5, p.r * 3, p.r * 3);
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    // dark rims keep hostile shots readable over bright effects
    ctx.fillStyle = 'rgba(25,0,12,0.85)';
    ctx.beginPath();
    for (let i = 0; i < el.length; i++) {
      const p = el[i];
      if (p.delay > 0 || p.life <= 0 || p.x < view.x0 || p.x > view.x1 || p.y < view.y0 || p.y > view.y1) continue;
      ctx.moveTo(p.x + p.r + 3, p.y);
      ctx.arc(p.x, p.y, p.r + 3, 0, TAU);
    }
    ctx.fill();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < el.length; i++) {
      const p = el[i];
      if (p.delay > 0 || p.life <= 0 || p.x < view.x0 || p.x > view.x1 || p.y < view.y0 || p.y > view.y1) continue;
      const s = p.r * 3.4;
      ctx.drawImage(Glow.get(p.color), p.x - s, p.y - s, s * 2, s * 2);
    }
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = '#fff4f6';
    ctx.beginPath();
    for (let i = 0; i < el.length; i++) {
      const p = el[i];
      if (p.delay > 0 || p.life <= 0 || p.x < view.x0 || p.x > view.x1 || p.y < view.y0 || p.y > view.y1) continue;
      ctx.moveTo(p.x + p.r * 0.55, p.y);
      ctx.arc(p.x, p.y, p.r * 0.55, 0, TAU);
    }
    ctx.fill();
  },
};
