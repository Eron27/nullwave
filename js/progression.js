'use strict';
// characters, abilities, permanent upgrades, unlocks and achievements

const CHARACTERS = {
  unit07: {
    id: 'unit07', name: 'UNIT-07', title: 'Balanced Combat Android', color: '#29e7ff', accent: '#dffcff',
    desc: 'The last active frame of the Signal Guard. Dependable armor, steady output, no real weaknesses.',
    hp: 100, speed: 250, crit: 0.05, critDmg: 0, armor: 0, heavy: 0, knockback: 1, dashCd: 1.1, radius: 15,
    ability: 'emp', unlock: null,
    traits: ['Balanced chassis', 'Signature: EMP Burst'],
    bars: { hp: 0.55, speed: 0.55, crit: 0.35, power: 0.5 },
  },
  kira: {
    id: 'kira', name: 'KIRA', title: 'Infiltration Frame', color: '#ff3df2', accent: '#ffe0fb',
    desc: 'A stealth prototype built for speed. Fragile, but every strike finds a weak point.',
    hp: 70, speed: 300, crit: 0.15, critDmg: 0.25, armor: 0, heavy: 0, knockback: 0.9, dashCd: 0.8, radius: 13,
    ability: 'blink',
    unlock: { text: 'Defeat THE WARDEN', check: (s) => s.bosses.warden > 0 },
    traits: ['-30% HP', '+20% movement speed', '+10% crit chance, +25% crit damage', 'Faster dash', 'Signature: Blink Strike'],
    bars: { hp: 0.3, speed: 0.9, crit: 0.85, power: 0.45 },
  },
  titan: {
    id: 'titan', name: 'TITAN', title: 'Siege Frame', color: '#ffb627', accent: '#fff1cc',
    desc: 'A walking fortress. Slow and deliberate, it turns heavy weapons into artillery.',
    hp: 160, speed: 208, crit: 0.03, critDmg: 0, armor: 2, heavy: 0.35, knockback: 1.8, dashCd: 1.45, radius: 18,
    ability: 'fortress',
    unlock: { text: 'Defeat THE SWARM MIND', check: (s) => s.bosses.swarmmind > 0 },
    traits: ['+60% HP, +2 armor', '-17% movement speed', '+35% damage with heavy weapons', 'Much stronger knockback', 'Signature: Fortress Protocol'],
    bars: { hp: 0.95, speed: 0.3, crit: 0.2, power: 0.8 },
  },
  vesper: {
    id: 'vesper', name: 'VESPER', title: 'Relay Frame', color: '#5dff9a', accent: '#d8ffe8',
    desc: 'Built to keep the network alive, not to survive it. Its abilities recharge faster than any other frame.',
    hp: 85, speed: 262, crit: 0.06, critDmg: 0, armor: 0, heavy: 0, knockback: 1, dashCd: 1.0, radius: 14,
    abilityCd: 0.6, abilityCost: 0.7, energyRegen: 1.55,
    ability: 'orbital',
    unlock: { text: 'Defeat HALO', check: (s) => s.bosses.halo > 0 },
    traits: ['-15% HP', '-40% ability cooldown', '-30% ability cost', '+55% energy regeneration', 'Signature: Orbital Strike'],
    bars: { hp: 0.4, speed: 0.62, crit: 0.38, power: 0.7 },
  },
};

const ABILITIES = {
  emp: {
    id: 'emp', name: 'EMP Burst', color: '#29e7ff', cd: 9, cost: 40, unlockCost: 0,
    desc: 'Shockwave that damages, stuns and hurls back nearby enemies and erases enemy projectiles.',
  },
  blink: {
    id: 'blink', name: 'Blink Strike', color: '#ff3df2', cd: 6, cost: 30, unlockCost: 0,
    desc: 'Teleport toward the cursor, slicing everything in the path. Guaranteed crits for 2 seconds.',
  },
  fortress: {
    id: 'fortress', name: 'Fortress Protocol', color: '#ffb627', cd: 14, cost: 50, unlockCost: 0,
    desc: 'Become invulnerable for 3 seconds while repelling enemies. The barrier detonates when it ends.',
  },
  nanite: {
    id: 'nanite', name: 'Nanite Surge', color: '#5dff9a', cd: 18, cost: 50, unlockCost: 100,
    desc: 'Repair 35% HP over 3 seconds and gain +40% attack speed for 6 seconds.',
  },
  chrono: {
    id: 'chrono', name: 'Time Dilation', color: '#7aa8ff', cd: 14, cost: 45, unlockCost: 150,
    desc: 'Slow all enemies and their projectiles by 70% for 4.5 seconds.',
  },
  orbital: {
    id: 'orbital', name: 'Orbital Strike', color: '#ff6b3d', cd: 11, cost: 45, unlockCost: 200,
    desc: 'Mark a target at the cursor. A satellite beam obliterates the area moments later.',
  },
};

const META_UPGRADES = [
  { id: 'hp', name: 'Reinforced Chassis', icon: 'hp', per: '+8 max HP', max: 5, costs: [30, 60, 100, 150, 220] },
  { id: 'dmg', name: 'Power Core', icon: 'dmg', per: '+6% damage', max: 5, costs: [40, 80, 130, 190, 260] },
  { id: 'speed', name: 'Servo Actuators', icon: 'speed', per: '+4% movement speed', max: 3, costs: [35, 80, 140] },
  { id: 'crit', name: 'Targeting Firmware', icon: 'crit', per: '+3% critical chance', max: 3, costs: [50, 110, 180] },
  { id: 'magnet', name: 'Magnet Array', icon: 'magnet', per: '+20% pickup radius', max: 3, costs: [25, 60, 110] },
  { id: 'regen', name: 'Self-Repair Loop', icon: 'regen', per: '+0.25 HP regeneration per second', max: 3, costs: [60, 120, 200] },
  { id: 'armor', name: 'Ablative Plating', icon: 'armor', per: '+1 armor (flat damage reduction)', max: 2, costs: [90, 200] },
  { id: 'dash', name: 'Dash Firmware', icon: 'dash', per: '-8% dash cooldown', max: 3, costs: [40, 90, 150] },
  { id: 'xp', name: 'Learning Matrix', icon: 'xp', per: '+8% experience gained', max: 3, costs: [45, 100, 170] },
  { id: 'shards', name: 'Data Siphon', icon: 'shards', per: '+15% Data Shards earned', max: 4, costs: [50, 100, 160, 240] },
  { id: 'luck', name: 'Fortune Protocol', icon: 'luck', per: 'Better odds for rare upgrades', max: 3, costs: [70, 140, 220] },
  { id: 'reroll', name: 'Probability Engine', icon: 'reroll', per: '+1 upgrade reroll per run', max: 3, costs: [60, 120, 200] },
  { id: 'choices', name: 'Neural Link', icon: 'choices', per: '+1 upgrade choice on level-up', max: 1, costs: [320] },
  { id: 'revive', name: 'Emergency Reboot', icon: 'revive', per: 'Revive once per run at 50% HP', max: 1, costs: [360] },
  { id: 'quickstart', name: 'Quick Boot', icon: 'quickstart', per: 'Start each run one level higher', max: 2, costs: [90, 200] },
  { id: 'slots', name: 'Auxiliary Mount', icon: 'slots', per: '+1 weapon slot (4 to 5)', max: 1, costs: [420] },
  { id: 'loadout', name: 'Loadout Terminal', icon: 'loadout', per: 'Choose your starting weapon', max: 1, costs: [60] },
];

const WEAPON_UNLOCK_COSTS = { arc: 80, drones: 120, railgun: 160, blackhole: 220 };

const ACHIEVEMENTS = [
  { id: 'firstRun', name: 'Signal Lost', desc: 'Finish your first run.', reward: 20, check: () => true },
  { id: 'warden', name: 'Warden Down', desc: 'Defeat THE WARDEN.', reward: 40, check: r => r.bossesKilled.includes('warden') },
  { id: 'swarm', name: 'Hive Silenced', desc: 'Defeat THE SWARM MIND.', reward: 60, check: r => r.bossesKilled.includes('swarmmind') },
  { id: 'conductor', name: 'End of the Line', desc: 'Defeat THE CONDUCTOR.', reward: 70, check: r => r.bossesKilled.includes('conductor') },
  { id: 'halo', name: 'Signal Cut', desc: 'Defeat HALO.', reward: 90, check: r => r.bossesKilled.includes('halo') },
  { id: 'lastSignal', name: 'Last Signal', desc: 'Defeat NULL and restore the signal.', reward: 150, check: r => r.victory },
  { id: 'kills1000', name: 'Exterminator', desc: 'Destroy 1,000 enemies in a single run.', reward: 40, check: r => r.kills >= 1000 },
  { id: 'kills3000', name: 'Scrap Tsunami', desc: 'Destroy 3,000 enemies in a single run.', reward: 80, check: r => r.kills >= 3000 },
  { id: 'bigHit', name: 'Critical Mass', desc: 'Deal 1,500 damage with a single hit.', reward: 40, check: r => r.highestHit >= 1500 },
  { id: 'level30', name: 'Overclocked', desc: 'Reach level 30 in a run.', reward: 50, check: r => r.level >= 30 },
  { id: 'evolve', name: 'Evolution', desc: 'Evolve a weapon.', reward: 40, check: r => r.evolutions > 0 },
  { id: 'streak', name: 'Chain Breaker', desc: 'Reach a 150 kill streak.', reward: 40, check: r => r.maxStreak >= 150 },
  { id: 'noHitBoss', name: 'Untouchable', desc: 'Defeat a boss without taking damage.', reward: 80, check: r => r.noHitBoss },
  { id: 'contracts5', name: 'Freelancer', desc: 'Complete 5 contracts in a single run.', reward: 50, check: r => (r.contractsDone || 0) >= 5 },
  { id: 'contracts10', name: 'Fixer', desc: 'Complete 10 contracts in a single run.', reward: 90, check: r => (r.contractsDone || 0) >= 10 },
  { id: 'cleanSheet', name: 'Reliable', desc: 'Complete 6 contracts in a run without failing one.', reward: 80, check: r => (r.contractsDone || 0) >= 6 && (r.contractsFailed || 0) === 0 },
  { id: 'kiraWin', name: 'Ghost in the Wire', desc: 'Win a run as KIRA.', reward: 100, check: r => r.victory && r.character === 'kira' },
  { id: 'titanWin', name: 'Immovable Object', desc: 'Win a run as TITAN.', reward: 100, check: r => r.victory && r.character === 'titan' },
  { id: 'vesperWin', name: 'Relay Restored', desc: 'Win a run as VESPER.', reward: 100, check: r => r.victory && r.character === 'vesper' },
];

const Progression = {
  get save() { return SaveSystem.data; },

  meta(id) { return this.save.meta[id] || 0; },

  metaCost(def) {
    const lvl = this.meta(def.id);
    return lvl >= def.max ? null : def.costs[lvl];
  },

  buyMeta(id) {
    const def = META_UPGRADES.find(m => m.id === id);
    if (!def) return false;
    const cost = this.metaCost(def);
    if (cost === null || this.save.shards < cost) return false;
    this.save.shards -= cost;
    this.save.meta[id] = this.meta(id) + 1;
    SaveSystem.save();
    return true;
  },

  buyWeapon(id) {
    const cost = WEAPON_UNLOCK_COSTS[id];
    if (cost === undefined || this.save.unlockedWeapons.includes(id) || this.save.shards < cost) return false;
    this.save.shards -= cost;
    this.save.unlockedWeapons.push(id);
    SaveSystem.save();
    return true;
  },

  buyAbility(id) {
    const a = ABILITIES[id];
    if (!a || !a.unlockCost || this.save.unlockedAbilities.includes(id) || this.save.shards < a.unlockCost) return false;
    this.save.shards -= a.unlockCost;
    this.save.unlockedAbilities.push(id);
    SaveSystem.save();
    return true;
  },

  isCharUnlocked(id) { return this.save.unlockedCharacters.includes(id); },

  abilitiesFor(charId) {
    const c = CHARACTERS[charId] || CHARACTERS.unit07;
    const list = [c.ability];
    for (const id of this.save.unlockedAbilities) if (ABILITIES[id] && !list.includes(id)) list.push(id);
    return list;
  },

  selectedAbility() {
    const sel = this.save.selected;
    const list = this.abilitiesFor(sel.character);
    return list.includes(sel.ability) ? sel.ability : list[0];
  },

  startWeapons() {
    const primaries = ['pistol', 'rifle', 'shotgun', 'railgun', 'arc', 'blackhole'];
    return primaries.filter(id => this.save.unlockedWeapons.includes(id));
  },

  selectedWeapon() {
    if (!this.meta('loadout')) return 'pistol';
    const w = this.save.selected.weapon;
    return this.startWeapons().includes(w) ? w : 'pistol';
  },

  // drop unknown ids from older or edited saves
  sanitize() {
    const s = this.save;
    // Object.hasOwn: an inherited name like "constructor" from an import code is not a known id
    s.unlockedWeapons = s.unlockedWeapons.filter(id => typeof WEAPON_DEFS !== 'undefined' && Object.hasOwn(WEAPON_DEFS, id));
    // the four standard weapons are always available
    for (const id of ['blades', 'shotgun', 'rifle', 'pistol']) if (!s.unlockedWeapons.includes(id)) s.unlockedWeapons.unshift(id);
    s.unlockedCharacters = s.unlockedCharacters.filter(id => Object.hasOwn(CHARACTERS, id));
    s.unlockedAbilities = s.unlockedAbilities.filter(id => Object.hasOwn(ABILITIES, id) && ABILITIES[id].unlockCost > 0);
    for (const k of Object.keys(s.meta)) {
      const def = META_UPGRADES.find(m => m.id === k);
      if (!def) delete s.meta[k];
      else s.meta[k] = U.clamp(s.meta[k], 0, def.max);
    }
    // values are unlock times; anything else from an import code becomes a plain number
    for (const k of Object.keys(s.achievements)) {
      const v = s.achievements[k];
      if (!v || !ACHIEVEMENTS.find(a => a.id === k)) delete s.achievements[k];
      else s.achievements[k] = Number(v) || 1;
    }
    if (!this.isCharUnlocked(s.selected.character)) s.selected.character = 'unit07';
    if (!this.abilitiesFor(s.selected.character).includes(s.selected.ability)) s.selected.ability = '';
    if (!s.unlockedWeapons.includes(s.selected.weapon)) s.selected.weapon = 'pistol';
    // keep unlocks consistent with boss records
    for (const c of Object.values(CHARACTERS)) {
      if (c.unlock && c.unlock.check(s) && !s.unlockedCharacters.includes(c.id)) s.unlockedCharacters.push(c.id);
    }
    SaveSystem.save();
  },

  shardReward(run) {
    const parts = [];
    const add = (label, value) => { if (value > 0) parts.push({ label, value: Math.floor(value) }); };
    add(Lang.t('reward.kills'), run.kills * 0.035);
    add(Lang.t('reward.time'), run.time / 60 * 5);
    add(Lang.t('reward.districts'), run.districtsCleared * 15);
    add(Lang.t('reward.elites'), run.elites * 4);
    add(Lang.t('reward.contracts'), (run.contractsDone || 0) * 12);
    const bossValue = { warden: 40, swarmmind: 70, conductor: 85, halo: 105, null: 120 };
    for (const b of run.bossesKilled) add(Lang.t('reward.boss', { name: BOSS_DEFS[b] ? BOSS_DEFS[b].name : b }), bossValue[b] || 0);
    if (run.victory) add(Lang.t('reward.victory'), 150);
    add(Lang.t('reward.collected'), run.shardsCollected * (1 + Anomalies.boon(run, 'shards')));
    const base = parts.reduce((s, p) => s + p.value, 0);
    const mult = 1 + 0.15 * this.meta('shards');
    const total = Math.floor(base * mult);
    return { parts, base, mult, total };
  },

  finishRun(run) {
    const s = this.save;
    const reward = this.shardReward(run);
    const st = s.stats;
    st.runs++;
    if (run.victory) st.victories++; else st.deaths++;
    st.kills += run.kills;
    st.bossKills += run.bossesKilled.length;
    st.totalDamage += Math.floor(run.damage);
    st.highestHit = Math.max(st.highestHit, Math.floor(run.highestHit));
    st.bestTime = Math.max(st.bestTime, Math.floor(run.time));
    if (run.victory) st.fastestVictory = st.fastestVictory ? Math.min(st.fastestVictory, Math.floor(run.time)) : Math.floor(run.time);
    st.maxLevel = Math.max(st.maxLevel, run.level);
    st.bestDistrict = Math.max(st.bestDistrict, run.district + 1);
    st.playTime += Math.floor(run.time);
    st.evolutions += run.evolutions;
    for (const b of run.bossesKilled) s.bosses[b] = (s.bosses[b] || 0) + 1;

    const unlocks = [];
    for (const c of Object.values(CHARACTERS)) {
      if (c.unlock && !s.unlockedCharacters.includes(c.id) && c.unlock.check(s)) {
        s.unlockedCharacters.push(c.id);
        unlocks.push(Lang.t('unlock.character', { name: c.name }));
      }
    }

    const achieved = [];
    let bonus = 0;
    for (const a of ACHIEVEMENTS) {
      if (s.achievements[a.id]) continue;
      if (a.check(run)) {
        s.achievements[a.id] = Date.now();
        achieved.push(a);
        bonus += a.reward;
      }
    }

    const total = reward.total + bonus;
    s.shards += total;
    st.shardsEarned += total;
    SaveSystem.save();
    return { reward, bonus, total, unlocks, achieved };
  },
};

