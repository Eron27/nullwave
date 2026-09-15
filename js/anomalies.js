'use strict';
// district modifiers: each one makes the coming district harder and pays a run-long bonus

const ANOMALY_DEFS = {
  overclock: {
    id: 'overclock', icon: 'shock', color: '#ff5a36',
    name: 'OVERCLOCKED', cost: 'Enemies move 25% faster in this district.', boon: 'Permanently +12% damage.',
    mods: { enemySpeed: 0.25 }, boons: { dmg: 0.12 },
  },
  hardened: {
    id: 'hardened', icon: 'shield', color: '#4da6ff',
    name: 'HARDENED', cost: 'Enemies have 45% more health in this district.', boon: 'Permanently one extra upgrade choice.',
    mods: { enemyHp: 0.45 }, boons: { choices: 1 },
  },
  brittle: {
    id: 'brittle', icon: 'hp', color: '#ff2e63',
    name: 'BRITTLE FRAME', cost: 'You take 30% more damage in this district.', boon: 'Permanently +25% experience.',
    mods: { playerDmg: 0.3 }, boons: { xp: 0.25 },
  },
  blackout: {
    id: 'blackout', icon: 'luck', color: '#b84dff',
    name: 'BLACKOUT', cost: 'Your sensors are dimmed. You see much less of the district.', boon: 'Permanently +40% pickup range and +30% Data Shards.',
    mods: { blackout: 1 }, boons: { pickup: 0.4, shards: 0.3 },
  },
  silence: {
    id: 'silence', icon: 'energy', color: '#8fa6c8',
    name: 'SIGNAL SILENCE', cost: 'No contract beacons reach you in this district.', boon: 'Immediately gain a level and 45 Data Shards.',
    mods: { noContracts: 1 }, boons: {}, instant: true,
  },
  volatile: {
    id: 'volatile', icon: 'boom', color: '#ffb627',
    name: 'VOLATILE', cost: 'Destroyed enemies detonate in this district.', boon: 'Permanently +18% area and projectile size.',
    mods: { volatile: 1 }, boons: { area: 0.18 },
  },
  hunted: {
    id: 'hunted', icon: 'skull', color: '#ffe23d',
    name: 'HUNTED', cost: 'An elite hunter stalks you for the whole district.', boon: 'Permanently +10% attack speed and +5% critical chance.',
    mods: { hunted: 1 }, boons: { atkSpd: 0.1, crit: 0.05 },
  },
  drained: {
    id: 'drained', icon: 'heal', color: '#3dffd8',
    name: 'DRAINED', cost: 'Your maximum health is reduced by 20% in this district.', boon: 'Permanently +2.5 health regeneration per second.',
    mods: { maxHp: -0.2 }, boons: { regen: 2.5 },
  },
};

const Anomalies = {
  offered: null,

  reset(run) {
    this.offered = null;
    if (run) { run.anomaly = null; run.boons = {}; run.anomaliesTaken = []; }
  },

  // active modifier for the current district, 0 when nothing applies
  mod(g, key) {
    const id = g.run && g.run.anomaly;
    if (!id) return 0;
    const d = ANOMALY_DEFS[id];
    return (d && d.mods[key]) || 0;
  },

  // run-long bonuses stack across districts
  boon(run, key) {
    return (run && run.boons && run.boons[key]) || 0;
  },

  // three options, never one already taken this run unless the pool runs dry
  roll(g) {
    const taken = (g.run.anomaliesTaken || []);
    let pool = Object.keys(ANOMALY_DEFS).filter(id => !taken.includes(id));
    if (pool.length < 3) pool = Object.keys(ANOMALY_DEFS);
    const out = [];
    for (let i = 0; i < 3 && pool.length; i++) {
      const k = U.randInt(0, pool.length - 1);
      out.push({ type: 'anomaly', id: pool[k], rarity: 'epic' });
      pool.splice(k, 1);
    }
    this.offered = out;
    return out;
  },

  choose(g, id) {
    const d = ANOMALY_DEFS[id];
    if (!d) return;
    const run = g.run;
    run.anomaly = id;
    run.anomaliesTaken = run.anomaliesTaken || [];
    run.anomaliesTaken.push(id);
    run.boons = run.boons || {};
    for (const k in d.boons) run.boons[k] = (run.boons[k] || 0) + d.boons[k];
    if (d.instant) {
      g.levelQueue++;
      run.shardsCollected += 45;
    }
    g.player.recalc();
    this.applyDistrict(g);
    g.banner(Lang.t('anom.active'), Lang.t('anom.' + id + '.name'), d.color, 2.6);
  },

  // called when a district starts so district-scoped effects are in place
  applyDistrict(g) {
    const p = g.player;
    if (!p) return;
    p.recalc();
    if (this.mod(g, 'maxHp')) p.hp = Math.min(p.hp, p.stats.maxHp);
    if (this.mod(g, 'hunted')) this.spawnStalker(g);
  },

  spawnStalker(g) {
    if (Enemies.list.some(e => e.stalker && !e.dead)) return;
    const pos = g.spawnPoint(700, 950);
    if (!pos) return;
    const want = Math.max(1500, g.recentDps() * 8);
    const e = Enemies.spawn('hunter', pos[0], pos[1], { elite: true, hpScale: want / (300 * 3.5) });
    e.stalker = true;
    g.callout(Lang.t('anom.stalker'), '#ffe23d');
  },

  info(card) {
    const d = ANOMALY_DEFS[card.id];
    return {
      title: Lang.t('anom.' + d.id + '.name'),
      cat: Lang.t('anom.cat'),
      icon: d.icon,
      desc: '<b class="c-danger">' + Lang.t('anom.' + d.id + '.cost') + '</b><br>' + Lang.t('anom.' + d.id + '.boon'),
      tag: Lang.t('anom.tag'),
      badge: '',
      // anomalies have no rarity, the card head says what it is
      rarityName: Lang.t('card.anomalyRarity'),
      rarityColor: d.color,
    };
  },
};
