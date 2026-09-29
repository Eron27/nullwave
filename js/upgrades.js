'use strict';
// level-up upgrade pool, rarity rolls and card application

const UPGRADE_DEFS = {
  // common
  power: { name: 'Power Cells', rarity: 'common', cat: 'Damage', icon: 'dmg', max: 6, desc: '+12% damage.' },
  cycler: { name: 'Rapid Cycler', rarity: 'common', cat: 'Attack Speed', icon: 'atk', max: 6, desc: '+10% attack speed.' },
  servo: { name: 'Servo Boost', rarity: 'common', cat: 'Mobility', icon: 'speed', max: 4, desc: '+8% movement speed.' },
  plating: { name: 'Reinforced Plating', rarity: 'common', cat: 'Defense', icon: 'hp', max: 6, desc: '+20 max HP and heal 40 HP.', onPick: (p) => p.heal(20) },
  magnet: { name: 'Magnetic Coil', rarity: 'common', cat: 'Utility', icon: 'magnet', max: 3, desc: '+30% pickup radius.' },
  lens: { name: 'Targeting Lens', rarity: 'common', cat: 'Critical', icon: 'crit', max: 5, desc: '+5% critical hit chance.' },
  repair: {
    name: 'Nanite Repair', rarity: 'common', cat: 'Healing', icon: 'heal', max: 99, desc: 'Instantly repair 40% of your max HP.',
    req: (p) => p.hp < p.stats.maxHp * 0.8, onPick: (p) => p.heal(p.stats.maxHp * 0.4), repeatable: true,
  },
  velocity: { name: 'Velocity Coils', rarity: 'common', cat: 'Projectiles', icon: 'proj', max: 4, desc: '+15% projectile speed and range.' },
  emitters: { name: 'Wide Emitters', rarity: 'common', cat: 'Area', icon: 'area', max: 5, desc: '+15% projectile size and area of effect.' },
  capacitor: { name: 'Dash Capacitor', rarity: 'common', cat: 'Mobility', icon: 'dash', max: 4, desc: '-12% dash cooldown.' },
  regulator: { name: 'Energy Regulator', rarity: 'common', cat: 'Ability', icon: 'energy', max: 3, desc: '+30% energy regeneration. Abilities cost 10% less energy.' },
  scavenger: { name: 'Data Scavenger', rarity: 'common', cat: 'Utility', icon: 'xp', max: 3, desc: '+15% experience. Repair batteries drop more often.' },

  // rare
  hollow: { name: 'Hollow-Point Protocol', rarity: 'rare', cat: 'Critical', icon: 'crit', max: 5, desc: '+30% critical damage.' },
  kinetic: { name: 'Kinetic Penetrators', rarity: 'rare', cat: 'Projectiles', icon: 'pierce', max: 3, desc: 'Projectiles pierce +1 additional enemy.' },
  multishot: { name: 'Multishot Array', rarity: 'rare', cat: 'Projectiles', icon: 'multi', max: 3, desc: '+1 projectile for guns, +1 blade, +1 drone, +1 arc jump and +20% railgun damage.' },
  deflector: {
    name: 'Deflector Shield', rarity: 'rare', cat: 'Defense', icon: 'shield', max: 3,
    desc: (p) => p.has('deflector') ? 'Your shield recharges 3 seconds faster.' : 'A shield blocks one hit completely. Recharges every 14s.',
    onPick: (p) => { p.shield = 1; p.shieldUpT = SHIELD_UP_T; },
  },
  static: { name: 'Static Field', rarity: 'rare', cat: 'Elemental', icon: 'shock', max: 3, desc: 'Nearby enemies continuously take electrical damage.' },
  phasedash: { name: 'Phase Dash', rarity: 'rare', cat: 'Mobility', icon: 'dash', max: 3, desc: 'Dashing leaves a trail of damaging energy behind you.' },
  cryo: { name: 'Cryo Rounds', rarity: 'rare', cat: 'Elemental', icon: 'cryo', max: 3, desc: 'Hits have a 10% chance to freeze enemies. Frozen enemies take +25% damage.' },
  incendiary: { name: 'Incendiary Core', rarity: 'rare', cat: 'Elemental', icon: 'fire', max: 3, desc: 'Hits ignite enemies, burning them for 30% of the hit over 3s.' },
  bloodcircuit: { name: 'Blood Circuit', rarity: 'rare', cat: 'Healing', icon: 'blood', max: 3, desc: 'Critical hits restore 1 HP (up to 4 HP per second).' },
  combatdrone: { name: 'Combat Drone', rarity: 'rare', cat: 'Drones', icon: 'drone', max: 4, desc: 'Deploy an assault drone that fires at nearby enemies.' },
  volatile: { name: 'Volatile Payload', rarity: 'rare', cat: 'Explosive', icon: 'boom', max: 3, desc: 'Destroyed enemies have a 10% chance to explode.' },
  momentum: { name: 'Momentum Engine', rarity: 'rare', cat: 'Damage', icon: 'speed', max: 2, desc: '+25% damage while moving and +8% movement speed.' },
  regen: { name: 'Auto-Repair Loop', rarity: 'rare', cat: 'Healing', icon: 'heal', max: 3, desc: 'Regenerate 1 HP per second.' },

  // epic
  chainreaction: { name: 'Chain Reaction', rarity: 'epic', cat: 'Explosive', icon: 'boom', max: 2, desc: 'Enemies killed by explosions have a 35% chance to explode. Explosions are 20% larger.' },
  overclock: { name: 'Overclock', rarity: 'epic', cat: 'Attack Speed', icon: 'atk', max: 2, desc: '+35% attack speed, but -15% maximum HP.' },
  quantumsplit: { name: 'Quantum Split', rarity: 'epic', cat: 'Projectiles', icon: 'split', max: 2, desc: 'Projectiles have a 25% chance to split into two on hit.' },
  execution: { name: 'Execution Protocol', rarity: 'epic', cat: 'Damage', icon: 'skull', max: 1, desc: 'Enemies below 10% HP are instantly destroyed. +25% damage to bosses below 20% HP.' },
  gravity: {
    name: 'Gravity Collapse', rarity: 'epic', cat: 'Black Hole', icon: 'hole', max: 3,
    desc: 'Black holes are 30% larger, pull harder and collapse for +60% damage.', req: (p) => p.hasWeapon('blackhole'),
  },
  ricochet: { name: 'Ricochet Matrix', rarity: 'epic', cat: 'Projectiles', icon: 'bounce', max: 2, desc: 'Projectiles bounce to another enemy +1 time.' },
  glasscannon: { name: 'Glass Cannon', rarity: 'epic', cat: 'Damage', icon: 'dmg', max: 1, desc: '+50% damage, but you take 25% more damage.' },
  adrenal: { name: 'Adrenal Surge', rarity: 'epic', cat: 'Defense', icon: 'adrenal', max: 1, desc: 'Taking damage grants +60% attack speed and +30% movement speed for 4s.' },
  conductor: { name: 'Shock Conductors', rarity: 'epic', cat: 'Elemental', icon: 'shock', max: 3, desc: 'Hits have a 15% chance to arc lightning into 2 nearby enemies.' },
  frenzy: { name: 'Kill Frenzy', rarity: 'epic', cat: 'Damage', icon: 'skull', max: 1, desc: 'Every kill grants +2% damage for 4s, stacking up to +40%.' },

  // legendary
  singularity: { name: 'Singularity Rounds', rarity: 'legendary', cat: 'Legendary', icon: 'hole', max: 1, desc: 'Every 15th projectile hit tears open a miniature black hole.' },
  mirror: { name: 'Mirror Protocol', rarity: 'legendary', cat: 'Legendary', icon: 'mirror', max: 1, desc: 'Aimed weapons also fire a full volley directly behind you.' },
  chronobreak: { name: 'Chronobreak', rarity: 'legendary', cat: 'Legendary', icon: 'time', max: 1, desc: 'Dashing slows time for all enemies for 1.2s, at most every 3s. Dash cooldown -25%.' },
  novaheart: { name: 'Nova Heart', rarity: 'legendary', cat: 'Legendary', icon: 'nova', max: 1, desc: 'Dropping below 30% HP releases a massive nova and repairs 30% HP. 45s cooldown.' },
  stormcaller: { name: 'Storm Caller', rarity: 'legendary', cat: 'Legendary', icon: 'shock', max: 1, desc: 'Every second, lightning strikes up to 5 enemies near you.' },
  infiniteloop: { name: 'Infinite Loop', rarity: 'legendary', cat: 'Legendary', icon: 'loop', max: 1, desc: 'Ability cooldown halved. Using your ability resets your dash and grants 1.2s of invulnerability.' },
};

// endless continuation of a common line once it is at full rank; the name follows the base card
const OVERDRIVE_DEFS = {
  odPower: { base: 'power', name: 'Power Cells – Overdrive', rarity: 'rare', cat: 'Overdrive', icon: 'dmg', max: 999, repeatable: true, overdrive: true, desc: '+8% damage. Can be taken as often as you like.' },
  odCycler: { base: 'cycler', name: 'Rapid Cycler – Overdrive', rarity: 'rare', cat: 'Overdrive', icon: 'atk', max: 999, repeatable: true, overdrive: true, desc: '+6% attack speed. Can be taken as often as you like.' },
  odPlating: { base: 'plating', name: 'Reinforced Plating – Overdrive', rarity: 'rare', cat: 'Overdrive', icon: 'hp', max: 999, repeatable: true, overdrive: true, desc: '+15 max HP and heal 30 HP. Can be taken as often as you like.', onPick: (p) => p.heal(15) },
  odServo: { base: 'servo', name: 'Servo Boost – Overdrive', rarity: 'rare', cat: 'Overdrive', icon: 'speed', max: 999, repeatable: true, overdrive: true, desc: '+4% movement speed.' },
  odLens: { base: 'lens', name: 'Targeting Lens – Overdrive', rarity: 'rare', cat: 'Overdrive', icon: 'crit', max: 999, repeatable: true, overdrive: true, desc: '+3% critical chance and +10% critical damage.' },
};
Object.assign(UPGRADE_DEFS, OVERDRIVE_DEFS);

// a legendary finisher for upgrades that are already at full rank
const MASTERY_DEFS = {
  m_power: { base: 'power', name: 'Mastery: Power Cells', icon: 'dmg', desc: '+40% damage on top of your maxed Power Cells.' },
  m_cycler: { base: 'cycler', name: 'Mastery: Rapid Cycler', icon: 'atk', desc: '+35% attack speed on top of your maxed Rapid Cycler.' },
  m_plating: { base: 'plating', name: 'Mastery: Plating', icon: 'hp', desc: '+80 max HP and a full repair.', onPick: (p) => p.heal(p.stats.maxHp) },
  m_lens: { base: 'lens', name: 'Mastery: Targeting Lens', icon: 'crit', desc: '+12% critical hit chance.' },
  m_hollow: { base: 'hollow', name: 'Mastery: Hollow-Point', icon: 'crit', desc: '+80% critical damage.' },
  m_emitters: { base: 'emitters', name: 'Mastery: Wide Emitters', icon: 'area', desc: '+40% projectile size and area of effect.' },
  m_velocity: { base: 'velocity', name: 'Mastery: Velocity Coils', icon: 'proj', desc: '+40% projectile speed and range.' },
  m_servo: { base: 'servo', name: 'Mastery: Servos', icon: 'speed', desc: '+20% movement speed.' },
  m_capacitor: { base: 'capacitor', name: 'Mastery: Dash Capacitor', icon: 'dash', desc: '-35% dash cooldown.' },
  m_kinetic: { base: 'kinetic', name: 'Mastery: Penetrators', icon: 'pierce', desc: 'Projectiles pierce 2 more enemies.' },
  m_multishot: { base: 'multishot', name: 'Mastery: Multishot', icon: 'multi', desc: '+2 projectiles, blades, drones and arc jumps, +40% railgun damage.' },
  m_magnet: { base: 'magnet', name: 'Mastery: Magnetic Coil', icon: 'magnet', desc: '+100% base pickup radius.' },
  m_regen: { base: 'regen', name: 'Mastery: Auto-Repair', icon: 'heal', desc: 'Regenerate 3 more HP per second.' },
  m_scavenger: { base: 'scavenger', name: 'Mastery: Data Scavenger', icon: 'xp', desc: '+30% experience.' },
  m_static: { base: 'static', name: 'Mastery: Static Field', icon: 'shock', desc: 'Your static field is 60% larger and deals double damage.' },
  m_combatdrone: { base: 'combatdrone', name: 'Mastery: Combat Drones', icon: 'drone', desc: 'Deploy 2 more assault drones.' },
};
for (const id in MASTERY_DEFS) {
  const m = MASTERY_DEFS[id];
  UPGRADE_DEFS[id] = {
    name: m.name, rarity: 'legendary', cat: 'Mastery', icon: m.icon, max: 1, mastery: true, desc: m.desc,
    onPick: m.onPick,
    req: (p) => p.has(m.base) >= UPGRADE_DEFS[m.base].max,
  };
}

const FALLBACK_CARDS = {
  cache: { name: 'Data Cache', rarity: 'common', cat: 'Salvage', icon: 'shards', desc: 'Recover 15 Data Shards.' },
  fullrepair: { name: 'Full System Restore', rarity: 'common', cat: 'Salvage', icon: 'heal', desc: 'Repair all HP and refill energy.' },
};

const Upgrades = {
  RARITY_ORDER: ['common', 'rare', 'epic', 'legendary'],

  roll(p, g, n, floor) {
    const order = this.RARITY_ORDER;
    const minR = floor ? order.indexOf(floor) : 0;
    const luck = p.stats.luck + (g.run ? g.run.district * 0.15 : 0);
    const rw = {
      common: 100,
      rare: 42 * (1 + luck),
      epic: 16 * (1 + luck * 1.6),
      legendary: 5 * (1 + luck * 2.2),
    };
    const cands = [];

    for (const w of p.weapons) {
      if (w.canEvolve(p)) cands.push({ type: 'evolve', id: w.id, rarity: 'legendary', w: 400 });
    }
    for (const w of p.weapons) {
      if (w.level < w.maxLevel) cands.push({ type: 'weaponLevel', id: w.id, rarity: w.level >= 4 ? 'rare' : 'common', w: 24 });
    }
    if (p.weapons.length < p.stats.slots) {
      const early = p.weapons.length < 2 ? 2.4 : 1;
      const weaponW = { common: 16, rare: 13, epic: 10, legendary: 7 };
      for (const id of SaveSystem.data.unlockedWeapons) {
        const wd = WEAPON_DEFS[id];
        if (!wd || p.hasWeapon(id)) continue;
        cands.push({ type: 'weapon', id, rarity: wd.rarity, w: weaponW[wd.rarity] * early });
      }
    }
    for (const id in UPGRADE_DEFS) {
      const d = UPGRADE_DEFS[id];
      if (d.overdrive) continue;
      if (p.has(id) >= d.max) continue;
      if (d.req && !d.req(p)) continue;
      // masteries without a combat effect should not crowd the real legendaries out of the pool
      const utility = id === 'm_magnet' || id === 'm_velocity' || id === 'm_servo' || id === 'm_scavenger';
      cands.push({ type: 'passive', id, rarity: d.rarity, w: d.mastery ? (utility ? 4 : 12) : rw[d.rarity] / 5 });
    }
    // overdrive only continues a line that is already at full rank, and once the normal pool runs dry it carries
    // the level-ups. caches promise rare or better, and overdrive is weaker than the card it continues, so none there
    const normalCount = cands.length;
    if (!floor) {
      for (const id in OVERDRIVE_DEFS) {
        const base = OVERDRIVE_DEFS[id].base;
        if (p.has(base) < UPGRADE_DEFS[base].max) continue;
        // a line goes ranks, then its mastery, then overdrive, so mastery and overdrive never sit side by side
        if (UPGRADE_DEFS['m_' + base] && !p.has('m_' + base)) continue;
        cands.push({ type: 'passive', id, rarity: 'rare', w: normalCount <= 6 ? 60 : 5 });
      }
    }

    let pool = cands.filter(c => order.indexOf(c.rarity) >= minR);
    if (!pool.length) pool = cands;
    const out = [];
    while (out.length < n && pool.length) {
      const c = U.weighted(pool, x => x.w);
      out.push(c);
      pool.splice(pool.indexOf(c), 1);
    }
    const fallbacks = ['cache', 'fullrepair'];
    let fi = 0;
    while (out.length < n) out.push({ type: 'fallback', id: fallbacks[fi++ % 2], rarity: 'common' });
    return out;
  },

  info(card, p) {
    if (card.type === 'anomaly') return Anomalies.info(card);
    switch (card.type) {
      case 'passive': {
        const d = UPGRADE_DEFS[card.id];
        const stacks = p.has(card.id);
        const desc = typeof d.desc === 'function' ? d.desc(p) : d.desc;
        let tag = '', badge = '';
        if (d.mastery) tag = Lang.t('card.masteryTag');
        // overdrive keeps counting from the full rank of the line it continues
        else if (d.overdrive) tag = Lang.t('card.rankOpen', { n: UPGRADE_DEFS[d.base].max + stacks + 1 });
        else if (d.repeatable) tag = Lang.t('card.repeatable');
        else if (d.max === 1) tag = Lang.t('card.unique');
        // an owned upgrade shows the step it takes, "Rang 2 / 2" read as if the card was already maxed and offered again
        else if (stacks > 0) tag = Lang.t('card.rankUp', { a: stacks, b: stacks + 1, max: d.max });
        else tag = Lang.t('card.rank', { a: 1, b: d.max });
        if (!stacks && !d.repeatable && !d.mastery) badge = Lang.t('card.new');
        else if (stacks > 0 && !d.overdrive && !d.repeatable) badge = stacks + 1 >= d.max ? Lang.t('card.finalRank') : Lang.t('card.upgradeBadge');
        return {
          title: d.name, cat: d.cat, icon: d.icon, desc, tag, badge,
          rarityName: d.overdrive ? Lang.t('card.overdriveRarity') : '',
        };
      }
      case 'weapon': {
        const wd = WEAPON_DEFS[card.id];
        const kind = Lang.t(wd.kind === 'auto' ? 'card.automatic' : 'card.aimed');
        // weapon cards carry the weapon's own colour instead of a rarity that changes from card to card
        return {
          title: wd.name, cat: Lang.t('card.newWeaponCat'), icon: 'w:' + card.id, desc: wd.desc, tag: kind + (wd.heavy ? Lang.t('card.heavy') : ''),
          badge: Lang.t('card.newWeaponBadge'), rarityName: Lang.t('card.weaponRarity'), rarityColor: wd.color,
        };
      }
      case 'weaponLevel': {
        const wd = WEAPON_DEFS[card.id];
        const w = p.getWeapon(card.id);
        let desc = wd.levels[w.level - 1].text;
        if (w.level + 1 === w.maxLevel) desc += Lang.t('card.evolvesWith', { req: UPGRADE_DEFS[wd.evo.req].name });
        return {
          title: wd.name, cat: Lang.t('card.weaponUpgrade'), icon: 'w:' + card.id, desc, tag: Lang.t('card.levelStep', { a: w.level, b: w.level + 1 }),
          badge: w.level + 1 === w.maxLevel ? Lang.t('card.maxLevel') : '', rarityName: Lang.t('card.weaponRarity'), rarityColor: wd.color,
        };
      }
      case 'evolve': {
        const wd = WEAPON_DEFS[card.id];
        return { title: wd.evo.name, cat: Lang.t('card.evolutionCat'), icon: 'w:' + card.id, desc: wd.evo.desc, tag: wd.name + ' + ' + UPGRADE_DEFS[wd.evo.req].name, badge: Lang.t('card.evolutionBadge') };
      }
      default: {
        const f = FALLBACK_CARDS[card.id];
        return { title: f.name, cat: f.cat, icon: f.icon, desc: f.desc, tag: '', badge: '' };
      }
    }
  },

  apply(p, g, card) {
    if (card.type === 'anomaly') { Anomalies.choose(g, card.id); return; }
    switch (card.type) {
      case 'passive': {
        const d = UPGRADE_DEFS[card.id];
        p.upgrades[card.id] = p.has(card.id) + 1;
        p.recalc();
        if (d.onPick) d.onPick(p, g);
        g.run.upgradesTaken++;
        break;
      }
      case 'weapon':
        p.addWeapon(card.id);
        g.banner(Lang.t('msg.newWeapon'), WEAPON_DEFS[card.id].name, WEAPON_DEFS[card.id].color, 1.6);
        break;
      case 'weaponLevel': {
        const w = p.getWeapon(card.id);
        if (w && w.level < w.maxLevel) {
          w.level++;
          w.compute();
        }
        break;
      }
      case 'evolve': {
        const w = p.getWeapon(card.id);
        if (w && !w.evolved) {
          w.evolved = true;
          w.compute();
          g.run.evolutions++;
          g.banner(Lang.t('msg.evolved'), w.def.evo.name, '#ffb627', 2.4);
          Particles.ring(p.x, p.y, 10, 260, '#ffb627', 0.7, 8);
          Particles.burst(p.x, p.y, 50, '#ffb627', 600, 0.8, 8);
        }
        break;
      }
      case 'fallback':
        if (card.id === 'cache') {
          g.run.shardsCollected += 15;
        } else {
          p.heal(p.stats.maxHp);
          p.energy = 100;
        }
        break;
    }
  },
};
