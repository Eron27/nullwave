'use strict';
// the player android: movement, dash, abilities, stats and damage intake

// cosmetic emitters are tuned per 60 fps frame; rates scale with dt so every refresh rate looks the same
const PLAYER_FX_FPS = 60;
// shared key lists so polling movement allocates nothing per frame
const PLAYER_KEYS = { left: ['KeyA', 'ArrowLeft'], right: ['KeyD', 'ArrowRight'], up: ['KeyW', 'ArrowUp'], down: ['KeyS', 'ArrowDown'] };
// a cursor closer to the player than this keeps the last aim, see update()
const AIM_DEADZONE = 36;

class Player {
  constructor(charId) {
    const c = CHARACTERS[charId] || CHARACTERS.unit07;
    this.char = c;
    this.x = 0;
    this.y = 0;
    this.vx = 0;
    this.vy = 0;
    this.r = c.radius;
    this.aim = 0;
    this.upgrades = {};
    this.weapons = [];
    this.stats = {};
    this.level = 1;
    this.xp = 0;
    this.xpNext = Player.xpFor(1);
    this.recalc();
    this.hp = this.stats.maxHp;
    this.hpTrail = this.hp;
    this.energy = 100;
    this.dead = false;

    this.dashT = 0;
    this.dashCd = 0;
    this.dashDx = 1;
    this.dashDy = 0;
    this.dashSpeed = 1100;
    this.dashBuffer = 0;
    this.afterT = 0;
    this.invuln = 0;
    this.hurtT = 0;

    this.abilityId = Progression.selectedAbility();
    this.abilityCd = 0;
    this.revives = Progression.meta('revive');
    this.shield = 0;
    this.shieldCd = 0;
    this.critT = 0;
    this.fortressT = 0;
    this.naniteT = 0;
    this.naniteBuffT = 0;
    this.adrenalT = 0;
    this.novaCd = 0;
    this.frenzy = 0;
    this.frenzyT = 0;
    this.staticT = 0;
    this.stormT = 1.5;
    this.trailT = 0;
    this.bloodBudget = 4;
    this.hitCounter = 0;
    this.afterimages = [];
    this.moving = false;
    this.bob = 0;
    this.lowHpBeep = 0;
    this.supportDrones = [];
    // the level the chassis last showed (-1 until the first step, so restored and quick-start levels skip the flourish)
    this.lookLevel = -1;
    this.lookFx = 0;
    // model assembly (-1 = none), the pip a normal level lit, shield boot-up and shatter, all counting in seconds
    this.morphT = -1;
    this.morphFx = 0;
    this.pipT = 0;
    this.pipIdx = 0;
    // seconds the model label in the hud keeps flashing after a new model
    this.mkFlashT = 0;
    this.shieldUpT = 0;
    this.shieldBreakT = 0;
    this.shieldHitA = 0;
  }

  static xpFor(level) {
    return Math.floor(10 + level * 8 + Math.pow(level, 2) * 0.9);
  }

  has(id) { return this.upgrades[id] || 0; }
  hasWeapon(id) { return this.weapons.some(w => w.id === id); }
  getWeapon(id) { return this.weapons.find(w => w.id === id); }

  addWeapon(id) {
    if (this.hasWeapon(id) || this.weapons.length >= this.stats.slots) return null;
    const w = new Weapon(id);
    this.weapons.push(w);
    return w;
  }

  // ponytail: the upgrade numbers live here and again in the card texts (upgrades.js, DATA_DE), tests/cards.test.js catches drift; move them into the defs with text placeholders at the next balancing round
  recalc() {
    const c = this.char, u = this.upgrades, s = this.stats;
    const m = (id) => Progression.meta(id);
    const prevMax = s.maxHp || 0;
    const run = Game.run;
    let maxHp = c.hp + 8 * m('hp') + 20 * (u.plating || 0) + 15 * (u.odPlating || 0) + 80 * (u.m_plating || 0);
    maxHp *= 1 + Anomalies.mod(Game, 'maxHp');
    if (u.overclock) maxHp *= Math.pow(0.85, u.overclock);
    s.maxHp = Math.round(maxHp);
    s.speed = c.speed * (1 + 0.04 * m('speed') + 0.08 * (u.servo || 0) + 0.08 * (u.momentum || 0) + 0.04 * (u.odServo || 0) + 0.2 * (u.m_servo || 0));
    s.dmg = (1 + 0.06 * m('dmg') + 0.12 * (u.power || 0) + 0.5 * (u.glasscannon || 0) + 0.08 * (u.odPower || 0) + 0.4 * (u.m_power || 0)) * (1 + Anomalies.boon(run, 'dmg'));
    s.atkSpd = (1 + 0.1 * (u.cycler || 0) + 0.35 * (u.overclock || 0) + 0.06 * (u.odCycler || 0) + 0.35 * (u.m_cycler || 0)) * (1 + Anomalies.boon(run, 'atkSpd'));
    s.projCount = (u.multishot || 0) + 2 * (u.m_multishot || 0);
    s.size = 1 + 0.15 * (u.emitters || 0) + 0.4 * (u.m_emitters || 0) + Anomalies.boon(run, 'area');
    s.area = 1 + 0.15 * (u.emitters || 0) + 0.4 * (u.m_emitters || 0) + Anomalies.boon(run, 'area');
    s.projSpeed = 1 + 0.15 * (u.velocity || 0) + 0.4 * (u.m_velocity || 0);
    s.range = 1 + 0.15 * (u.velocity || 0) + 0.4 * (u.m_velocity || 0);
    s.crit = c.crit + 0.03 * m('crit') + 0.05 * (u.lens || 0) + 0.03 * (u.odLens || 0) + 0.12 * (u.m_lens || 0) + Anomalies.boon(run, 'crit');
    s.critDmg = 1.5 + c.critDmg + 0.3 * (u.hollow || 0) + 0.1 * (u.odLens || 0) + 0.8 * (u.m_hollow || 0);
    s.pickup = 105 * (1 + 0.2 * m('magnet') + 0.3 * (u.magnet || 0) + 1 * (u.m_magnet || 0) + Anomalies.boon(run, 'pickup'));
    s.dashCd = Math.max(0.45, c.dashCd * (1 - 0.08 * m('dash')) * Math.pow(0.88, u.capacitor || 0) * Math.pow(0.65, u.m_capacitor || 0) * (u.chronobreak ? 0.75 : 1));
    s.armor = c.armor + m('armor');
    s.regen = 0.25 * m('regen') + (u.regen || 0) + 3 * (u.m_regen || 0) + Anomalies.boon(run, 'regen');
    s.xpMult = 1 + 0.08 * m('xp') + 0.15 * (u.scavenger || 0) + 0.3 * (u.m_scavenger || 0) + Anomalies.boon(run, 'xp');
    s.energyRegen = 4.5 * (1 + 0.3 * (u.regulator || 0)) * (c.energyRegen || 1);
    s.abilityCost = (1 - 0.1 * (u.regulator || 0)) * (c.abilityCost || 1);
    s.abilityCd = (u.infiniteloop ? 0.5 : 1) * (c.abilityCd || 1);
    s.pierce = (u.kinetic || 0) + 2 * (u.m_kinetic || 0);
    s.bounce = u.ricochet || 0;
    s.knockback = c.knockback;
    s.heavy = c.heavy;
    s.luck = 0.15 * m('luck');
    s.dmgTaken = 1 + 0.25 * (u.glasscannon || 0);
    s.slots = 4 + m('slots');
    s.shieldRecharge = u.deflector ? 14 - 3 * (u.deflector - 1) : 0;
    s.explosionMult = 1 + 0.2 * (u.chainreaction || 0);
    if (this.hp !== undefined) {
      if (prevMax && s.maxHp > prevMax) this.hp += s.maxHp - prevMax;
      if (this.hp > s.maxHp) this.hp = s.maxHp;
    }
  }

  weaponDamageMult(w) {
    let m = this.stats.dmg;
    if (w && w.def.heavy) m *= 1 + this.stats.heavy;
    if (this.upgrades.momentum && this.moving) m *= 1 + 0.25 * this.upgrades.momentum;
    if (this.frenzy) m *= 1 + this.frenzy * 0.02;
    return m;
  }

  attackSpeedMult() {
    let a = this.stats.atkSpd;
    if (this.adrenalT > 0) a *= 1.6;
    if (this.naniteBuffT > 0) a *= 1.4;
    return a;
  }

  update(dt, g) {
    if (this.dead) return;
    const s = this.stats;
    // the cursor has to sit clearly away from the player to steer. the camera trails a moving player, so a cursor parked
    // on the player pointed behind every step, and walking small circles sprayed every direction without aiming.
    // beyond twice the camera lag, the lag can pull the aim by at most 30 degrees
    const ax = g.mouseWorld.x - this.x, ay = g.mouseWorld.y - this.y;
    const dead = Math.max(AIM_DEADZONE, 2 * g.cam.lag);
    if (ax * ax + ay * ay > dead * dead) this.aim = Math.atan2(ay, ax);

    this.invuln = Math.max(0, this.invuln - dt);
    this.hurtT = Math.max(0, this.hurtT - dt);
    this.dashCd = Math.max(0, this.dashCd - dt);
    this.abilityCd = Math.max(0, this.abilityCd - dt);
    this.critT = Math.max(0, this.critT - dt);
    this.adrenalT -= dt;
    this.naniteBuffT -= dt;
    this.novaCd -= dt;
    this.dashBuffer -= dt;
    this.bloodBudget = Math.min(4, this.bloodBudget + dt * 4);
    if (this.frenzyT > 0) {
      this.frenzyT -= dt;
      if (this.frenzyT <= 0) this.frenzy = 0;
    }
    this.energy = Math.min(100, this.energy + s.energyRegen * dt);

    let regen = s.regen;
    if (this.naniteT > 0) {
      this.naniteT -= dt;
      regen += (s.maxHp * 0.35) / 3;
      if (Math.random() < 0.4 * PLAYER_FX_FPS * dt) Particles.add(this.x + U.rand(-16, 16), this.y + U.rand(-10, 10), 0, -60, 0.5, 5, '#5dff9a', 0, 0, 1);
    }
    if (regen > 0 && this.hp < s.maxHp) this.hp = Math.min(s.maxHp, this.hp + regen * dt);
    this.hpTrail = this.hpTrail > this.hp ? U.approach(this.hpTrail, this.hp, s.maxHp * 0.6 * dt) : this.hp;

    if (s.shieldRecharge && this.shield < 1) {
      this.shieldCd -= dt;
      if (this.shieldCd <= 0) {
        this.shield = 1;
        this.shieldUpT = SHIELD_UP_T;
        const sr = Chassis.shieldR(this);
        Particles.ring(this.x, this.y, sr * 1.5, sr * 0.9, SHIELD_COLOR, 0.35, 3);
      }
    }

    let ix = 0, iy = 0;
    // the rebindable key sits in front of the fixed arrow key
    PLAYER_KEYS.left[0] = Input.key('left');
    PLAYER_KEYS.right[0] = Input.key('right');
    PLAYER_KEYS.up[0] = Input.key('up');
    PLAYER_KEYS.down[0] = Input.key('down');
    if (Input.anyDown(PLAYER_KEYS.left)) ix -= 1;
    if (Input.anyDown(PLAYER_KEYS.right)) ix += 1;
    if (Input.anyDown(PLAYER_KEYS.up)) iy -= 1;
    if (Input.anyDown(PLAYER_KEYS.down)) iy += 1;
    const il = Math.hypot(ix, iy);
    if (il > 0) { ix /= il; iy /= il; }
    this.moving = il > 0;

    if (Input.wasPressed(Input.key('dash'))) this.dashBuffer = 0.14;

    if (this.dashT > 0) {
      this.dashT -= dt;
      this.vx = this.dashDx * this.dashSpeed;
      this.vy = this.dashDy * this.dashSpeed;
      // a ghost every other 60 fps frame at any refresh rate; 1.9 frames keeps timer jitter from skipping one
      if (this.afterT <= 0) {
        this.afterT += 1.9 / PLAYER_FX_FPS;
        this.afterimages.push({ x: this.x, y: this.y, life: 0.25, a: this.aim });
      }
      this.afterT -= dt;
      if (this.has('phasedash')) {
        this.trailT -= dt;
        if (this.trailT <= 0) {
          this.trailT = 0.03;
          g.addTrail(this.x, this.y, (9 + this.level * 1.2) * this.has('phasedash') * s.dmg);
        }
      }
      if (this.dashT <= 0) {
        this.invuln = Math.max(this.invuln, 0.12);
        this.vx *= 0.4;
        this.vy *= 0.4;
      }
    } else {
      const speed = s.speed * (this.fortressT > 0 ? 0.75 : 1) * (this.adrenalT > 0 ? 1.3 : 1);
      this.vx = U.damp(this.vx, ix * speed, il > 0 ? 16 : 11, dt);
      this.vy = U.damp(this.vy, iy * speed, il > 0 ? 16 : 11, dt);
      if (this.dashBuffer > 0 && this.dashCd <= 0) this.dash(ix, iy, g);
    }

    this.x += this.vx * dt;
    this.y += this.vy * dt;
    World.resolveCircle(this);
    if (g.arena) g.clampToArena(this);

    if (Input.wasPressed(Input.key('ability'))) this.useAbility(g);

    if (this.fortressT > 0) {
      this.fortressT -= dt;
      g.pushEnemies(this.x, this.y, 95, 900 * dt);
      Projectiles.eraseEnemy(this.x, this.y, 80);
      if (this.fortressT <= 0) {
        g.explode(this.x, this.y, 230 * s.area, (45 + this.level * 8) * s.dmg, { color: '#ffb627', source: 'ability', big: true });
        g.shake(0.4);
      }
    }

    for (let i = this.afterimages.length - 1; i >= 0; i--) {
      const a = this.afterimages[i];
      a.life -= dt;
      if (a.life <= 0) this.afterimages.splice(i, 1);
    }

    if (this.has('static')) {
      this.staticT -= dt;
      if (this.staticT <= 0) {
        this.staticT = 0.3;
        const mast = this.has('m_static') ? 2 : 1;
        const r = 135 * s.area * (mast > 1 ? 1.6 : 1);
        g.damageEnemiesInRadius(this.x, this.y, r, 5 * this.has('static') * mast * s.dmg * (1 + this.level * 0.04), { source: 'static', kb: 0, elem: 'shock', color: '#9d7bff', quiet: true });
        for (let k = 0; k < 2; k++) {
          const a = Math.random() * TAU, d = Math.random() * r;
          Particles.sparks(this.x + Math.cos(a) * d, this.y + Math.sin(a) * d, 2, '#9d7bff', null, TAU, 180, 0.15, 1.5);
        }
      }
    }

    if (this.chronoCd > 0) this.chronoCd -= dt;
    if (this.has('stormcaller')) {
      this.stormT -= dt;
      if (this.stormT <= 0) {
        this.stormT = 1;
        g.lightningStrikes(this.x, this.y, 5, 480, (60 + this.level * 5) * s.dmg);
      }
    }

    const firing = Input.mouse.down || g.autoFire;
    const weapons = this.weapons;
    for (let i = 0; i < weapons.length; i++) weapons[i].update(dt, g, this, firing);
    Weapons.updateSupportDrones(dt, g, this);

    if (this.hp / s.maxHp < 0.3) {
      this.lowHpBeep -= dt;
      if (this.lowHpBeep <= 0) {
        this.lowHpBeep = 1.2;
        AudioSys.play('warning');
      }
    }
    this.bob += dt * (this.moving ? 12 : 3);
    Chassis.update(this, g, dt);
  }

  dash(ix, iy, g) {
    let dx = ix, dy = iy;
    if (dx === 0 && dy === 0) { dx = Math.cos(this.aim); dy = Math.sin(this.aim); }
    this.dashDx = dx;
    this.dashDy = dy;
    this.dashT = 0.17;
    this.dashSpeed = 210 / 0.17;
    this.dashCd = this.stats.dashCd;
    this.dashBuffer = 0;
    this.afterT = 0;
    AudioSys.play('dash');
    Particles.ring(this.x, this.y, 8, 46, this.char.color, 0.25, 3);
    Particles.sparks(this.x, this.y, 8, this.char.color, Math.atan2(-dy, -dx), 1.2, 360, 0.25, 2);
    // the slow has its own cooldown, dashing on cooldown used to keep every enemy at 30 % speed for good
    if (this.has('chronobreak') && !(this.chronoCd > 0)) {
      this.chronoCd = 3;
      g.chronoT = Math.max(g.chronoT, 1.2);
      Particles.ring(this.x, this.y, 20, 260, '#7aa8ff', 0.45, 3);
    }
  }

  useAbility(g) {
    const a = ABILITIES[this.abilityId];
    const s = this.stats, lvl = this.level;
    const cost = a.cost * s.abilityCost;
    if (this.abilityCd > 0 || this.energy < cost) {
      AudioSys.play('uiError');
      return;
    }
    this.energy -= cost;
    this.abilityCd = a.cd * s.abilityCd;
    g.run.abilitiesUsed++;
    switch (a.id) {
      case 'emp': {
        const r = 290 * s.area;
        g.damageEnemiesInRadius(this.x, this.y, r, (30 + lvl * 6) * s.dmg, { source: 'ability', kb: 700, stun: 1.4, color: a.color });
        Projectiles.eraseEnemy(this.x, this.y, r);
        Particles.ring(this.x, this.y, 20, r, a.color, 0.5, 12);
        Particles.ring(this.x, this.y, 10, r * 0.7, '#ffffff', 0.35, 4);
        Particles.burst(this.x, this.y, 40, a.color, 800, 0.5, 6);
        g.shake(0.35);
        g.flash(a.color, 0.16);
        break;
      }
      case 'blink': {
        const maxD = 340;
        const dist = Math.min(maxD, U.dist(this.x, this.y, g.mouseWorld.x, g.mouseWorld.y));
        const ang = this.aim;
        const sx = this.x, sy = this.y;
        let tx = sx, ty = sy;
        const steps = Math.max(1, Math.ceil(dist / 10));
        for (let i = 1; i <= steps; i++) {
          const nx = sx + Math.cos(ang) * (dist * i) / steps, ny = sy + Math.sin(ang) * (dist * i) / steps;
          if (World.circleBlocked(nx, ny, this.r)) break;
          if (g.arena && U.dist(nx, ny, g.arena.x, g.arena.y) > g.arena.r - this.r) break;
          tx = nx; ty = ny;
        }
        this.critT = 2;
        g.damageEnemiesOnSegment(sx, sy, tx, ty, 48, (40 + lvl * 7) * s.dmg, { source: 'ability', kb: 260, color: a.color });
        for (let k = 0; k <= 8; k++) this.afterimages.push({ x: U.lerp(sx, tx, k / 8), y: U.lerp(sy, ty, k / 8), life: 0.12 + k * 0.02, a: ang });
        this.x = tx;
        this.y = ty;
        this.vx = Math.cos(ang) * 300;
        this.vy = Math.sin(ang) * 300;
        this.invuln = Math.max(this.invuln, 0.35);
        Particles.sparks(tx, ty, 16, a.color, null, TAU, 500, 0.3, 2);
        Particles.ring(tx, ty, 10, 90, a.color, 0.3, 4);
        AudioSys.play('teleport');
        g.shake(0.2);
        break;
      }
      case 'fortress':
        this.fortressT = 3;
        Particles.ring(this.x, this.y, 120, 70, a.color, 0.3, 6);
        AudioSys.play('block');
        break;
      case 'nanite':
        this.naniteT = 3;
        this.naniteBuffT = 6;
        Particles.ring(this.x, this.y, 10, 120, a.color, 0.5, 5);
        AudioSys.play('heal');
        break;
      case 'chrono':
        g.chronoT = 4.5;
        g.flash(a.color, 0.22);
        Particles.ring(this.x, this.y, 20, 900, a.color, 0.7, 6);
        AudioSys.play('teleport');
        break;
      case 'orbital': {
        const d = Math.min(650, U.dist(this.x, this.y, g.mouseWorld.x, g.mouseWorld.y));
        const tx = this.x + Math.cos(this.aim) * d, ty = this.y + Math.sin(this.aim) * d;
        Hazards.circle(tx, ty, 190 * s.area, 0.85, (95 + lvl * 15) * s.dmg, { friendly: true, color: a.color, beam: true, shake: 0.45 });
        AudioSys.play('laserWarn');
        break;
      }
    }
    AudioSys.play('ability');
    if (this.has('infiniteloop')) {
      this.dashCd = 0;
      this.invuln = Math.max(this.invuln, 1.2);
    }
  }

  takeDamage(amount, src) {
    const g = Game;
    if (this.dead || this.invuln > 0 || this.dashT > 0 || g.state !== 'playing' || g.cinematic > 0 || g.god) return false;
    if (this.fortressT > 0) {
      Particles.sparks(this.x, this.y, 6, '#ffb627', null, TAU, 300, 0.25, 2);
      AudioSys.play('block');
      return true;
    }
    if (this.shield > 0) {
      this.shield = 0;
      this.shieldCd = this.stats.shieldRecharge;
      this.invuln = 0.6;
      this.shieldBreakT = SHIELD_BREAK_T;
      this.shieldHitA = src && typeof src.x === 'number' ? Math.atan2(src.y - this.y, src.x - this.x) : this.aim;
      AudioSys.play('shieldBreak');
      const sr = Chassis.shieldR(this);
      Particles.ring(this.x, this.y, sr, sr * 2.2, SHIELD_COLOR, 0.35, 4);
      Particles.shards(this.x, this.y, 18, SHIELD_COLOR, 320, 0.6, 5);
      Particles.sparks(this.x + Math.cos(this.shieldHitA) * sr, this.y + Math.sin(this.shieldHitA) * sr, 10, '#ffffff', this.shieldHitA + Math.PI, 1.4, 360, 0.3, 2);
      return true;
    }
    const dmg = Math.max(1, amount * this.stats.dmgTaken * (1 + Anomalies.mod(g, 'playerDmg')) - this.stats.armor);
    this.hp -= dmg;
    this.invuln = 0.65;
    this.hurtT = 0.3;
    g.run.damageTaken += dmg;
    g.bossHitTaken = true;
    Contracts.onPlayerHit(g);
    g.shake(0.3);
    g.hurtFlash = 0.55;
    AudioSys.play('playerHurt');
    Particles.sparks(this.x, this.y, 12, '#ff2a55', null, TAU, 380, 0.35, 2.5);
    FloatText.add(this.x, this.y - 26, '-' + Math.round(dmg), '#ff4466', 20, false);
    if (this.has('adrenal')) this.adrenalT = 4;

    if (this.hp <= 0) {
      if (this.revives > 0) {
        this.revives--;
        this.hp = this.stats.maxHp * 0.5;
        this.invuln = 2.5;
        g.damageEnemiesInRadius(this.x, this.y, 420, 200 * this.stats.dmg, { source: 'ability', kb: 1000, stun: 2, color: '#5dff9a' });
        Projectiles.eraseEnemy(this.x, this.y, 600);
        Particles.ring(this.x, this.y, 20, 420, '#5dff9a', 0.6, 12);
        g.banner(Lang.t('msg.reboot'), Lang.t('msg.rebootSub'), '#5dff9a');
        AudioSys.play('revive');
        g.flash('#5dff9a', 0.3);
      } else {
        this.hp = 0;
        this.dead = true;
        g.onPlayerDeath();
      }
    } else if (this.has('novaheart') && this.hp / this.stats.maxHp < 0.3 && this.novaCd <= 0) {
      this.novaCd = 45;
      this.heal(this.stats.maxHp * 0.3);
      const r = 400 * this.stats.area;
      g.damageEnemiesInRadius(this.x, this.y, r, (90 + this.level * 10) * this.stats.dmg, { source: 'ability', kb: 950, stun: 1, color: '#ff6b3d' });
      Projectiles.eraseEnemy(this.x, this.y, r);
      Particles.ring(this.x, this.y, 20, r, '#ff6b3d', 0.6, 14);
      Particles.burst(this.x, this.y, 50, '#ffb627', 900, 0.6, 7);
      g.flash('#ff6b3d', 0.3);
      g.shake(0.5);
      AudioSys.play('explosion', { big: true });
    }
    return true;
  }

  heal(amount, silent) {
    const before = this.hp;
    this.hp = Math.min(this.stats.maxHp, this.hp + amount);
    const gained = this.hp - before;
    if (!silent && gained >= 1) FloatText.add(this.x, this.y - 30, '+' + Math.round(gained), '#5dff9a', 18);
    return gained;
  }

  draw(ctx, g) {
    Chassis.drawGhosts(ctx, this);
    if (this.dead) return;
    Chassis.draw(ctx, this, g);
    const t = g.time, r = this.r;

    Chassis.drawShield(ctx, this, g);
    if (this.fortressT > 0) {
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = '#ffb627';
      ctx.globalAlpha = 0.1 + 0.05 * Math.sin(t * 20);
      ctx.beginPath();
      ctx.arc(this.x, this.y, 80, 0, TAU);
      ctx.fill();
      ctx.globalAlpha = 0.8;
      ctx.strokeStyle = '#ffb627';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
    }
    if (this.has('static')) {
      ctx.strokeStyle = '#9d7bff';
      ctx.globalAlpha = 0.12 + 0.06 * Math.sin(t * 9);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(this.x, this.y, 135 * this.stats.area * (this.has('m_static') ? 1.6 : 1), 0, TAU);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    if (this.critT > 0) {
      ctx.strokeStyle = '#ff3df2';
      ctx.globalAlpha = 0.6;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(this.x, this.y, r + 16, t * 8, t * 8 + 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(this.x, this.y, r + 16, t * 8 + Math.PI, t * 8 + Math.PI + 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }
}
