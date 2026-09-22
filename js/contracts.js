'use strict';
// optional side contracts during a run: a beacon appears, walking into it starts a job

const CONTRACT_DEFS = {
  purge: {
    id: 'purge', color: '#ff2e88', icon: '✖', limit: 40, tier: 1,
    goal: (d, g) => Math.round(U.clamp(Contracts.recentKillRate(g) * 24, 24 + d * 7, 1200)),
  },
  hunt: {
    id: 'hunt', color: '#ffc83d', icon: '◈', limit: 45, tier: 2,
    goal: () => 1,
  },
  uplink: {
    id: 'uplink', color: '#29e7ff', icon: '⌁', limit: 80, tier: 2,
    goal: () => 3,
  },
  hold: {
    id: 'hold', color: '#b84dff', icon: '◎', limit: 70, tier: 2,
    goal: () => 22,
  },
  untouched: {
    id: 'untouched', color: '#5dff9a', icon: '♦', limit: 32, tier: 2,
    goal: () => 32,
  },
  salvage: {
    id: 'salvage', color: '#ff8a3d', icon: '▣', limit: 65, tier: 1,
    goal: (d) => 8 + Math.min(4, d),
  },
  escort: {
    id: 'escort', color: '#3dffd8', icon: '▶', limit: 90, tier: 3,
    goal: () => 1,
  },
  jammer: {
    id: 'jammer', color: '#ff5a36', icon: '⚡', limit: 62, tier: 3,
    goal: () => 3,
  },
};

const Contracts = {
  beacon: null,
  active: null,
  nextT: 0,
  pool: [],
  killTimes: [],
  pruneT: 0,

  // ---------- run lifecycle ----------

  reset(run) {
    this.beacon = null;
    this.active = null;
    this.pool = [];
    this.killTimes.length = 0;
    this.nextT = 55;
    if (run) { run.contractsDone = 0; run.contractsFailed = 0; }
  },

  districtStart(g, resumed) {
    this.beacon = null;
    this.active = null;
    this.pool = [];
    this.killTimes.length = 0;
    this.nextT = resumed ? 40 : 48;
  },

  // a fresh shuffled bag, so the same job does not repeat back to back
  pick(g) {
    if (!this.pool.length) {
      const ids = Object.keys(CONTRACT_DEFS);
      for (let i = ids.length - 1; i > 0; i--) {
        const j = U.randInt(0, i);
        const tmp = ids[i]; ids[i] = ids[j]; ids[j] = tmp;
      }
      this.pool = ids;
    }
    return CONTRACT_DEFS[this.pool.pop()];
  },

  // ---------- update ----------

  update(dt, g) {
    this.pruneT -= dt;
    if (this.pruneT <= 0) { this.pruneT = 1; this.recentKillRate(g); }
    if (this.active) this.updateActive(dt, g);
    else this.updateBeacon(dt, g);
  },

  recentKillRate(g) {
    if (!g || !g.run) return 0;
    const a = this.killTimes, cut = g.run.time - 20;
    let i = 0;
    while (i < a.length && a[i] < cut) i++;
    if (i > 0) a.splice(0, i);
    return a.length / Math.min(20, Math.max(5, g.run.time));
  },

  updateBeacon(dt, g) {
    const d = g.director;
    if (!d || d.stage !== 'waves') return;
    if (Anomalies.mod(g, 'noContracts')) return;
    if (!this.beacon) {
      this.nextT -= dt;
      if (this.nextT > 0) return;
      const left = DISTRICTS[g.run.district].duration - g.run.districtTime;
      if (left < 70) { this.nextT = 999; return; }
      this.spawnBeacon(g);
      return;
    }
    const b = this.beacon;
    b.t += dt;
    b.life -= dt;
    if (b.life <= 0) {
      this.beacon = null;
      this.nextT = 45;
      return;
    }
    const p = g.player;
    if (U.dist(p.x, p.y, b.x, b.y) < b.r + p.r) this.accept(g);
  },

  spawnBeacon(g) {
    const pos = g.spawnPoint(520, 820);
    if (!pos) { this.nextT = 12; return; }
    this.beacon = { x: pos[0], y: pos[1], r: 42, t: 0, life: 55 };
    g.callout(Lang.t('ct.available'), '#ffc83d');
    AudioSys.play('pickupRare');
  },

  accept(g) {
    const def = this.pick(g);
    const dist = g.run.district;
    const c = {
      def, id: def.id, t: 0, limit: def.limit, goal: def.goal(dist, g),
      prog: 0, state: 'run', doneT: 0, nodes: [], frags: [], target: null, drone: null, pylons: [],
      x: this.beacon ? this.beacon.x : g.player.x, y: this.beacon ? this.beacon.y : g.player.y,
    };
    this.beacon = null;
    this.active = c;
    const setup = this['setup_' + def.id];
    if (setup) setup.call(this, c, g);
    g.banner(Lang.t('ct.accepted'), Lang.t('ct.' + def.id + '.name'), def.color, 2.6);
    g.callout(this.objective(c), def.color);
    AudioSys.play('charge');
  },

  updateActive(dt, g) {
    const c = this.active;
    if (c.state !== 'run') {
      c.doneT -= dt;
      if (c.doneT <= 0) { this.active = null; this.nextT = 60; }
      return;
    }
    // a boss arena seals the district, so any running job is called off without a penalty
    if (g.director && g.director.stage !== 'waves') { this.abort(c, g); return; }
    c.t += dt;
    const tick = this['tick_' + c.id];
    if (tick) tick.call(this, c, dt, g);
    if (c.state === 'run' && c.t >= c.limit) this.fail(c, g);
  },

  complete(c, g) {
    if (c.state !== 'run') return;
    c.state = 'done';
    c.doneT = 2.2;
    g.run.contractsDone = (g.run.contractsDone | 0) + 1;
    this.cleanup(c, g);
    g.banner(Lang.t('ct.complete'), Lang.t('ct.' + c.id + '.name'), c.def.color, 2.6);
    AudioSys.play('levelUp');
    this.reward(c, g);
  },

  fail(c, g) {
    if (c.state !== 'run') return;
    c.state = 'failed';
    c.doneT = 2.2;
    g.run.contractsFailed = (g.run.contractsFailed | 0) + 1;
    this.cleanup(c, g);
    g.callout(Lang.t('ct.failed'), '#ff4466');
    AudioSys.play('uiError');
  },

  abort(c, g) {
    this.cleanup(c, g);
    this.active = null;
    this.nextT = 999;
    g.callout(Lang.t('ct.aborted'), '#8fa6c8');
  },

  // marked helpers are dropped so nothing keeps ticking after the job ends
  cleanup(c, g) {
    if (c.target) { c.target.contractTarget = false; c.target = null; }
    for (const py of c.pylons) if (py && !py.dead) { py.contractTarget = false; py.hp = 0; py.dead = true; }
    c.pylons.length = 0;
    c.nodes.length = 0;
    c.frags.length = 0;
    c.drone = null;
    c.zone = null;
  },

  reward(c, g) {
    const p = g.player, d = g.run.district, tier = c.def.tier;
    const shards = Math.round((10 + d * 5) * (0.8 + tier * 0.4));
    g.spawnPickup('shard', p.x + U.rand(-40, 40), p.y + U.rand(-40, 40), shards, 200);
    g.dropXp(p.x, p.y, p.xpNext * 0.18 * tier);
    if (tier >= 2) g.spawnPickup('chest', p.x + U.rand(-60, 60), p.y + U.rand(-60, 60), 1, 200);
    if (tier >= 3) g.spawnPickup('battery', p.x, p.y - 40, 1, 200);
    p.heal(p.stats.maxHp * (0.06 * tier));
    Particles.ring(p.x, p.y, 20, 240, c.def.color, 0.6, 6);
  },

  // ---------- contract types ----------

  setup_hunt(c, g) {
    const pos = g.spawnPoint(560, 780) || [c.x, c.y];
    const want = Math.max(1200, g.recentDps() * 9);
    const h = ENEMY_DEFS.hunter;
    const e = Enemies.spawn('hunter', pos[0], pos[1], { elite: true, hpScale: want / (h.hp * h.eliteHp) });
    e.contractTarget = true;
    c.target = e;
  },
  tick_hunt(c, dt, g) {
    if (!c.target || c.target.dead) { c.prog = 1; this.complete(c, g); }
  },

  setup_uplink(c, g) {
    for (let i = 0; i < c.goal; i++) {
      const pos = g.spawnPoint(420, 900);
      if (!pos) continue;
      c.nodes.push({ x: pos[0], y: pos[1], r: 92, charge: 0, done: false });
    }
    if (!c.nodes.length) c.nodes.push({ x: c.x, y: c.y, r: 92, charge: 0, done: false });
    c.goal = c.nodes.length;
  },
  tick_uplink(c, dt, g) {
    const p = g.player;
    let done = 0;
    for (const n of c.nodes) {
      if (n.done) { done++; continue; }
      if (U.dist(p.x, p.y, n.x, n.y) < n.r) {
        n.charge += dt / 3.2;
        if (n.charge >= 1) {
          n.done = true;
          AudioSys.play('pickupRare');
          Particles.ring(n.x, n.y, 10, n.r, c.def.color, 0.5, 5);
          g.spawnPickup('xp', n.x, n.y, 25, 160);
        }
      } else n.charge = Math.max(0, n.charge - dt * 0.25);
    }
    c.prog = done / c.goal;
    if (done >= c.goal) this.complete(c, g);
  },

  setup_hold(c, g) {
    const pos = g.spawnPoint(260, 460) || [c.x, c.y];
    c.zone = { x: pos[0], y: pos[1], r: 180 };
    c.held = 0;
  },
  tick_hold(c, dt, g) {
    const p = g.player, z = c.zone;
    const inside = U.dist(p.x, p.y, z.x, z.y) < z.r;
    c.held = U.clamp(c.held + (inside ? dt : -dt * 0.6), 0, c.goal);
    c.prog = c.held / c.goal;
    c.pressure = (c.pressure || 0) + dt;
    if (c.pressure > 2.4) {
      c.pressure = 0;
      const a = Math.random() * TAU, r = z.r + U.rand(220, 420);
      const x = z.x + Math.cos(a) * r, y = z.y + Math.sin(a) * r;
      if (!World.circleBlocked(x, y, 16)) Enemies.spawn(U.pick(['crawler', 'drone', 'swarm']), x, y);
    }
    if (c.held >= c.goal) this.complete(c, g);
  },

  tick_purge(c, dt, g) {
    c.prog = c.kills ? Math.min(1, c.kills / c.goal) : 0;
  },

  tick_untouched(c, dt, g) {
    c.prog = Math.min(1, c.t / c.goal);
    if (c.t >= c.goal) this.complete(c, g);
  },

  setup_salvage(c, g) {
    for (let i = 0; i < c.goal; i++) {
      const pos = g.spawnPoint(280, 820);
      if (!pos) continue;
      c.frags.push({ x: pos[0], y: pos[1], t: Math.random() * 6, taken: false });
    }
    c.goal = Math.max(1, c.frags.length);
  },
  tick_salvage(c, dt, g) {
    const p = g.player;
    let got = 0;
    for (const f of c.frags) {
      if (f.taken) { got++; continue; }
      f.t += dt;
      const d = U.dist(p.x, p.y, f.x, f.y);
      if (d < 150) {
        const k = (1 - d / 150) * 300 * dt;
        f.x += ((p.x - f.x) / d) * k;
        f.y += ((p.y - f.y) / d) * k;
      }
      if (d < p.r + 18) {
        f.taken = true;
        AudioSys.play('pickup');
        Particles.burst(f.x, f.y, 8, c.def.color, 180, 0.4, 3);
      }
    }
    c.prog = got / c.goal;
    if (got >= c.goal) this.complete(c, g);
  },

  setup_escort(c, g) {
    const p = g.player;
    const pos = g.spawnPoint(1150, 1650) || [U.clamp(p.x + 1200, 200, World.size - 200), p.y];
    c.drone = { x: p.x + U.rand(-60, 60), y: p.y + U.rand(-60, 60), hp: 260, maxHp: 260, r: 22, hitT: 0 };
    c.dest = { x: pos[0], y: pos[1], r: 90 };
  },
  tick_escort(c, dt, g) {
    const p = g.player, dr = c.drone, ds = c.dest;
    dr.hitT = Math.max(0, dr.hitT - dt);
    const near = U.dist(p.x, p.y, dr.x, dr.y) < 300;
    if (near) {
      const dx = ds.x - dr.x, dy = ds.y - dr.y, d = Math.hypot(dx, dy) || 1;
      const step = 96 * dt;
      const nx = dr.x + (dx / d) * step, ny = dr.y + (dy / d) * step;
      if (!World.circleBlocked(nx, ny, dr.r)) { dr.x = nx; dr.y = ny; }
      else { dr.x += (dy / d) * step; dr.y -= (dx / d) * step; }
    }
    // escorts are hurt by anything that touches them, so crowds matter
    for (const e of Enemies.list) {
      if (e.dead || e.spawnT > 0 || e.type === 'pylon') continue;
      if (U.dist(e.x, e.y, dr.x, dr.y) < e.r + dr.r) {
        dr.hp -= (e.isBoss ? 40 : 22) * dt;
        dr.hitT = 0.25;
      }
    }
    if (dr.hp <= 0) {
      Particles.explosion(dr.x, dr.y, 90, c.def.color);
      this.fail(c, g);
      return;
    }
    c.prog = U.clamp(1 - U.dist(dr.x, dr.y, ds.x, ds.y) / Math.max(1, U.dist(c.x, c.y, ds.x, ds.y)), 0, 1);
    if (U.dist(dr.x, dr.y, ds.x, ds.y) < ds.r) {
      Particles.ring(ds.x, ds.y, 10, ds.r, c.def.color, 0.6, 6);
      this.complete(c, g);
    }
  },

  setup_jammer(c, g) {
    for (let i = 0; i < c.goal; i++) {
      const pos = g.spawnPoint(400, 860);
      if (!pos) continue;
      const want = Math.max(340, g.recentDps() * 4.5);
      const e = Enemies.spawn('pylon', pos[0], pos[1], { hpScale: want / ENEMY_DEFS.pylon.hp });
      e.contractTarget = true;
      c.pylons.push(e);
    }
    c.goal = Math.max(1, c.pylons.length);
  },
  tick_jammer(c, dt, g) {
    let down = 0;
    for (const py of c.pylons) if (!py || py.dead) down++;
    c.prog = down / c.goal;
    // the jammers keep calling reinforcements while they stand
    c.pressure = (c.pressure || 0) + dt;
    if (c.pressure > 1.5) {
      c.pressure = 0;
      const alive = c.pylons.filter(py => py && !py.dead);
      const src = alive.length ? U.pick(alive) : null;
      if (src) {
        const a = Math.random() * TAU;
        const x = src.x + Math.cos(a) * 90, y = src.y + Math.sin(a) * 90;
        if (!World.circleBlocked(x, y, 16)) Enemies.spawn(U.pick(['swarm', 'crawler', 'drone']), x, y, { noSpawnAnim: true });
      }
    }
    if (down >= c.goal) this.complete(c, g);
  },

  // ---------- events from the game ----------

  onKill(e, g) {
    this.killTimes.push(g.run.time);
    const c = this.active;
    if (!c || c.state !== 'run') return;
    if (c.id === 'purge') {
      c.kills = (c.kills || 0) + 1;
      c.prog = Math.min(1, c.kills / c.goal);
      if (c.kills >= c.goal) this.complete(c, g);
    }
  },

  onPlayerHit(g) {
    const c = this.active;
    if (!c || c.state !== 'run') return;
    if (c.id === 'untouched') this.fail(c, g);
  },

  objective(c) {
    return Lang.t('ct.' + c.id + '.obj', { n: Math.ceil(c.goal) });
  },

  progressLabel(c) {
    if (c.id === 'purge') return (c.kills || 0) + ' / ' + c.goal;
    if (c.id === 'uplink' || c.id === 'salvage' || c.id === 'jammer') return Math.round(c.prog * c.goal) + ' / ' + c.goal;
    if (c.id === 'hold') return Math.ceil(c.goal - (c.held || 0)) + 's';
    if (c.id === 'untouched') return Math.ceil(c.goal - c.t) + 's';
    if (c.id === 'escort') return Math.round(c.prog * 100) + '%';
    return '';
  },

  // ---------- world drawing ----------

  draw(ctx, g) {
    const t = g.time;
    if (this.beacon) this.drawBeacon(ctx, this.beacon, t);
    const c = this.active;
    if (!c || c.state !== 'run') return;
    const col = c.def.color;
    if (c.zone) this.drawZone(ctx, c.zone, col, t, c.prog);
    if (c.dest) this.drawZone(ctx, c.dest, col, t, c.prog);
    for (const n of c.nodes) this.drawNode(ctx, n, col, t);
    for (const f of c.frags) if (!f.taken) this.drawFrag(ctx, f, col, t);
    if (c.drone) this.drawDrone(ctx, c.drone, col, t);
    if (c.target && !c.target.dead) this.drawTargetRing(ctx, c.target, col, t);
    for (const py of c.pylons) if (py && !py.dead) this.drawTargetRing(ctx, py, col, t);
  },

  // a marked unit gets its own halo so it stands out in a crowd
  drawTargetRing(ctx, e, col, t) {
    const r = e.r + 16 + Math.sin(t * 5) * 3;
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.22;
    ctx.drawImage(Glow.soft(col), e.x - 90, e.y - 90, 180, 180);
    ctx.globalAlpha = 0.9;
    ctx.strokeStyle = col;
    ctx.lineWidth = 2.5;
    ctx.setLineDash([9, 7]);
    ctx.lineDashOffset = -t * 20;
    ctx.beginPath();
    ctx.arc(e.x, e.y, r, 0, TAU);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  },

  drawBeacon(ctx, b, t) {
    const pulse = 0.6 + 0.4 * Math.sin(t * 4);
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.5 * pulse;
    ctx.drawImage(Glow.soft('#ffc83d'), b.x - 150, b.y - 150, 300, 300);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    ctx.strokeStyle = '#ffc83d';
    ctx.lineWidth = 3;
    ctx.globalAlpha = 0.9;
    for (let k = 0; k < 2; k++) {
      const r = b.r + k * 14 + Math.sin(t * 3 + k) * 4;
      const a0 = t * (k ? -1.4 : 1.1);
      ctx.beginPath();
      ctx.arc(b.x, b.y, r, a0, a0 + 4.4);
      ctx.stroke();
    }
    ctx.fillStyle = '#ffc83d';
    ctx.globalAlpha = 0.25 + 0.25 * pulse;
    ctx.beginPath();
    ctx.arc(b.x, b.y, 18, 0, TAU);
    ctx.fill();
    ctx.globalAlpha = 1;
    UI.text(ctx, Lang.t('ct.beacon'), b.x, b.y - b.r - 30, 13, '#ffc83d', 'center', 800, FONT_MONO);
    UI.text(ctx, Math.ceil(b.life) + 's', b.x, b.y + b.r + 34, 11, '#8fa6c8', 'center', 700, FONT_MONO);
  },

  drawZone(ctx, z, col, t, prog) {
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.07;
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(z.x, z.y, z.r, 0, TAU);
    ctx.fill();
    ctx.globalAlpha = 0.7;
    ctx.strokeStyle = col;
    ctx.lineWidth = 3;
    ctx.setLineDash([16, 12]);
    ctx.lineDashOffset = -t * 26;
    ctx.beginPath();
    ctx.arc(z.x, z.y, z.r, 0, TAU);
    ctx.stroke();
    ctx.setLineDash([]);
    if (prog > 0) {
      ctx.globalAlpha = 1;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(z.x, z.y, z.r - 8, -1.5708, -1.5708 + TAU * U.clamp(prog, 0, 1));
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  },

  drawNode(ctx, n, col, t) {
    const c2 = n.done ? '#5dff9a' : col;
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.32;
    ctx.drawImage(Glow.soft(c2), n.x - 110, n.y - 110, 220, 220);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    ctx.strokeStyle = c2;
    ctx.lineWidth = 2;
    ctx.globalAlpha = 0.45;
    ctx.beginPath();
    ctx.arc(n.x, n.y, n.r, 0, TAU);
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.save();
    ctx.translate(n.x, n.y);
    ctx.rotate(n.done ? 0 : t * 0.8);
    ctx.fillStyle = c2;
    ctx.fillRect(-13, -13, 26, 26);
    ctx.fillStyle = '#05060f';
    ctx.fillRect(-7, -7, 14, 14);
    ctx.restore();
    if (!n.done && n.charge > 0) {
      ctx.strokeStyle = c2;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(n.x, n.y, 26, -1.5708, -1.5708 + TAU * n.charge);
      ctx.stroke();
    }
  },

  drawFrag(ctx, f, col, t) {
    const bob = Math.sin(t * 3 + f.t) * 4;
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.5;
    ctx.drawImage(Glow.get(col), f.x - 26, f.y - 26 + bob, 52, 52);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    ctx.save();
    ctx.translate(f.x, f.y + bob);
    ctx.rotate(t * 1.4 + f.t);
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.lineTo(9, 0);
    ctx.lineTo(0, 10);
    ctx.lineTo(-9, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  },

  drawDrone(ctx, dr, col, t) {
    const hurt = dr.hitT > 0;
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.45;
    ctx.drawImage(Glow.soft(hurt ? '#ff4466' : col), dr.x - 90, dr.y - 90, 180, 180);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    ctx.save();
    ctx.translate(dr.x, dr.y);
    ctx.rotate(Math.sin(t * 2) * 0.2);
    ctx.fillStyle = hurt ? '#ff4466' : col;
    ctx.beginPath();
    ctx.moveTo(0, -dr.r);
    ctx.lineTo(dr.r, 0);
    ctx.lineTo(0, dr.r);
    ctx.lineTo(-dr.r, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#05060f';
    ctx.beginPath();
    ctx.arc(0, 0, 7, 0, TAU);
    ctx.fill();
    ctx.restore();
    const w = 54, hp = U.clamp(dr.hp / dr.maxHp, 0, 1);
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillRect(dr.x - w / 2, dr.y - dr.r - 18, w, 6);
    ctx.fillStyle = hp > 0.35 ? col : '#ff4466';
    ctx.fillRect(dr.x - w / 2, dr.y - dr.r - 18, w * hp, 6);
  },

  // ---------- hud ----------

  drawHud(ctx, g) {
    const c = this.active;
    if (this.beacon && !c) this.drawMarker(ctx, g, this.beacon.x, this.beacon.y, '#ffc83d', '⚑');
    if (!c) return;
    const col = c.def.color;
    const x = 24, y = 250, w = 268, h = 74;
    UI.panel(ctx, x, y, w, h, col);
    UI.text(ctx, c.def.icon + '  ' + Lang.t('ct.' + c.id + '.name'), x + 14, y + 26, 13, col, 'left', 800, FONT_MONO);
    const label = c.state === 'done' ? Lang.t('ct.complete') : c.state === 'failed' ? Lang.t('ct.failed') : this.progressLabel(c);
    UI.text(ctx, label, x + w - 14, y + 26, 13, c.state === 'failed' ? '#ff4466' : '#ffffff', 'right', 800, FONT_MONO);
    const bw = w - 28;
    ctx.fillStyle = 'rgba(255,255,255,0.1)';
    ctx.fillRect(x + 14, y + 38, bw, 7);
    ctx.fillStyle = col;
    ctx.fillRect(x + 14, y + 38, bw * U.clamp(c.prog, 0, 1), 7);
    if (c.state === 'run') {
      const left = Math.max(0, c.limit - c.t);
      const warn = left < 10;
      UI.text(ctx, Lang.t('ct.timeLeft', { n: Math.ceil(left) }), x + 14, y + 64, 11, warn ? '#ff4466' : '#8fa6c8', 'left', 700, FONT_MONO);
      UI.text(ctx, this.objective(c), x + w - 14, y + 64, 10, '#8fa6c8', 'right', 600, FONT_MONO);
    }
    if (c.state !== 'run') return;
    for (const n of c.nodes) if (!n.done) this.drawMarker(ctx, g, n.x, n.y, col, c.def.icon);
    if (c.zone) this.drawMarker(ctx, g, c.zone.x, c.zone.y, col, c.def.icon);
    if (c.dest) this.drawMarker(ctx, g, c.dest.x, c.dest.y, col, c.def.icon);
    if (c.drone) this.drawMarker(ctx, g, c.drone.x, c.drone.y, col, '▲');
    if (c.target && !c.target.dead) this.drawMarker(ctx, g, c.target.x, c.target.y, col, c.def.icon);
    for (const py of c.pylons) if (py && !py.dead) this.drawMarker(ctx, g, py.x, py.y, col, c.def.icon);
  },

  // arrow at the screen edge so off-screen objectives stay findable
  drawMarker(ctx, g, wx, wy, col, glyph) {
    const cx = g.cam.x + g.cam.sx, cy = g.cam.y + g.cam.sy;
    const sx = wx - cx + VIEW_W / 2, sy = wy - cy + VIEW_H / 2;
    const m = 56;
    if (sx > m && sx < VIEW_W - m && sy > m && sy < VIEW_H - m) return;
    const dx = sx - VIEW_W / 2, dy = sy - VIEW_H / 2;
    const a = Math.atan2(dy, dx);
    const rx = VIEW_W / 2 - m, ry = VIEW_H / 2 - m;
    const k = Math.min(Math.abs(rx / (Math.cos(a) || 1e-6)), Math.abs(ry / (Math.sin(a) || 1e-6)));
    const px = VIEW_W / 2 + Math.cos(a) * k, py = VIEW_H / 2 + Math.sin(a) * k;
    ctx.save();
    ctx.translate(px, py);
    ctx.globalAlpha = 0.9;
    ctx.rotate(a);
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(14, 0);
    ctx.lineTo(-8, -9);
    ctx.lineTo(-8, 9);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    const d = Math.round(U.dist(wx, wy, cx, cy) / 10);
    UI.text(ctx, glyph + ' ' + d + 'm', px, py + 26, 11, col, 'center', 700, FONT_MONO);
  },
};
