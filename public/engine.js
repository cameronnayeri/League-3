/* MOBA rules. No drawing, no mouse, no clock of its own: feed it commands, call tick(), read the state.
   Runs the same in a page or in node, so a server can own the match later. y points up, blue starts bottom left. */
(function (root) {
const PF = root.Perf || { in() {}, out() {} }; // where the time goes, perf.js. Without it nothing is measured
const CAST = root.Cast || (typeof require !== 'undefined' ? (require('./champs.js'), globalThis.Cast) : { champs: {}, sliders: [], LIST: {} }); // every champion lives in champs.js
const { ITEMS, STATS, EXTRAS, noteOf, partsOf } = root.Items || (typeof require !== 'undefined' ? require('./items.js') : 0); // every item lives in items.js
const BOTS = root.Bots || (typeof require !== 'undefined' ? require('./bots.js') : null); // how the bots think
const TICK = 1 / 60, clamp = (v, a, b) => v < a ? a : v > b ? b : v, dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), rr = (a, b) => a + Math.random() * (b - a);

/* ---------- numbers to tune ---------- */
const RULES = {
  startGold: 500, trickle: 2, firstWave: 20, trickleFrom: 30, waveEvery: 35, cannonEvery: 3, xpRange: 1500, inhibDown: 240, baronFrom: 600, charmSlow: 50, ventEvery: 12, ventUp: 5, recall: 6, sight: 500, chase: 750,
  settle: 0, move: 100, hurt: 80, ghost: 1, auto: 0, spell: 100, cool: 100, regen: 100, cost: 100, mregen: 100, calm: 3, xp: 100, respawn: 5, respawnLv: 1.5, hgUp: 50, hgT: 8, bounty: 300, crit: 200, clash: 150, tenMax: 60, buffTime: 90, baronTime: 150, dragonPow: 6, grow: 100, heat: 40,
  bountyKill: 50, bountyFree: 150, bountyMax: 700, bountyFarm: 10, bountyLow: 75, bountyMin: 100, catchUp: 35, catchFrom: .5, catchMax: 100,
  gold: { dist: 25, extra: 50, spread: 60, lead: 30, fly: 1, gap: .74, size: 80, keep: 50, near: 1.5, join: .4, claim: 1 } }; // gold: the catch mechanic. lead: how much of the way you run meanwhile is added
/* A tower hits a minion for its plain damage (see building()), so the health here decides how a last hit under a tower feels: two shots and
   one basic attack for a melee minion, one shot and one or two for a caster. Towers get 5% of their damage more every 90 s, so grow is 5% of hp */
const MINION = {
  melee: { hp: 405, ad: 12, range: 60, as: 1.1, r: 40, ms: 325, gold: 24, xp: 70, grow: 20 }, caster: { hp: 245, ad: 23, range: 500, as: .667, r: 36, ms: 325, gold: 16, xp: 35, grow: 12, shot: 900 },
  cannon: { hp: 900, ad: 40, range: 300, as: .9, r: 52, ms: 325, gold: 70, xp: 105, grow: 45, shot: 1100 }, super: { hp: 1600, ad: 180, range: 120, as: .8, r: 60, ms: 325, gold: 70, xp: 110, grow: 80 } };
const MONSTER = {
  wolf: { name: 'Wolf', hp: 720, ad: 22, range: 80, as: .7, r: 58, ms: 390, gold: 52, xp: 80, tall: 80 }, pup: { name: 'Pup', hp: 260, ad: 8, range: 60, as: .8, r: 38, ms: 400, gold: 14, xp: 22, tall: 50 },
  stone: { name: 'Stone', hp: 420, ad: 13, range: 70, as: .6, r: 48, ms: 340, gold: 27, xp: 42, tall: 70 },
  ember: { name: 'Ember', hp: 1900, ad: 50, range: 130, as: .55, r: 88, ms: 330, gold: 95, xp: 140, tall: 150, buff: 'ember' }, flow: { name: 'Flow', hp: 1900, ad: 50, range: 130, as: .55, r: 88, ms: 330, gold: 95, xp: 140, tall: 150, buff: 'flow' },
  dragon: { name: 'Dragon', hp: 4000, ad: 82, range: 250, as: .5, r: 130, ms: 300, gold: 200, xp: 260, tall: 190, boss: 1 }, baron: { name: 'Baron', hp: 9000, ad: 170, range: 420, as: .6, r: 170, ms: 0, gold: 560, xp: 600, tall: 320, boss: 1 } };
const CAMP = { wolves: { of: ['wolf', 'pup', 'pup'], first: 25, again: 90 }, stones: { of: ['stone', 'stone', 'stone'], first: 25, again: 90 }, ember: { of: ['ember'], first: 35, again: 180 }, flow: { of: ['flow'], first: 35, again: 180 },
  dragon: { of: ['dragon'], first: 120, again: 240 }, pit: { of: ['dragon'], first: 120, again: 240 }, baron: { of: ['baron'], first: 360, again: 360 } };
const BUILDING = { tower: { name: 'Tower', hp: 4200, ad: 180, range: 600, as: .83, r: 88, gold: 250 }, inhib: { name: 'Inhibitor tower', hp: 7000, ad: 180, range: 600, as: .83, r: 100, gold: 200 },
  guard: { name: 'Nexus tower', hp: 7000, ad: 180, range: 600, as: .83, r: 88, gold: 250 }, nexus: { name: 'Nexus', hp: 7000, ad: 0, range: 0, as: 1, r: 150, gold: 0 } };
const at = (a, r) => a[clamp(r, 1, a.length) - 1];
const CHAMPS = CAST.champs;
const BLINK = { cd: 240, len: 400 };
const RUSH = { cd: 180, dur: 8, up: .35 };
const SPELLS = { ignite: { cd: 180, range: 600, dmg: 70, dmgLv: 20, dur: 5, cut: 40 }, heal: { cd: 240, hp: 80, hpLv: 15, ally: 850, up: 30, upDur: 1 }, barrier: { cd: 180, hp: 100, hpLv: 15, dur: 2.5 }, exhaust: { cd: 210, range: 650, slow: 30, weak: 40, dur: 2.5 }, cleanse: { cd: 210, dur: 3, less: 65 }, teleport: { cd: 300, chan: 4, near: 500, back: 30 } };
/* pings: what can be said (looks in pings.js), and how many at most in how many seconds */
const PINGS = { kinds: ['here', 'danger', 'way', 'help', 'miss'], most: 5, per: 8 };

/* the trinket, on key 4 for everyone: a circle that shows a place at once. After Scouting Ahead, the trinket of League's Brawl: 60 s, and whoever it catches
   stays revealed for 3. Cameron wants it to last 10 s. How far and how big is not written down for that one, so those two come from its sister item, Arcane Sweeper */
const TRINKET = { cd: 60, range: 800, size: 375, dur: 10, show: 3 };
const SIGHTS = { champ: 1250, minion: 900, building: 1100 };
const copy = o => JSON.parse(JSON.stringify(o));
const fresh = () => copy({ MINION, MONSTER, BUILDING, CHAMPS, ITEMS, CAMP, BLINK, RUSH, SPELLS, TRINKET, SIGHTS });
/* summoner spells, in the order the pickers show them. Everyone starts with the first two, Blink on D and Rush on F */
const SPELL = ['blink', 'rush', 'ignite', 'heal', 'barrier', 'exhaust', 'cleanse', 'teleport'];
const SPELL_NAME = { blink: 'Blink', rush: 'Rush', ignite: 'Ignite', heal: 'Heal', barrier: 'Barrier', exhaust: 'Exhaust', cleanse: 'Cleanse', teleport: 'Teleport' };

const pickSpells = s => {
  const a = Array.isArray(s) ? s.filter(k => SPELL.includes(k)) : [];
  const d = a[0] || 'blink';
  return [d, a[1] && a[1] !== d ? a[1] : d === 'rush' ? 'blink' : 'rush'];
};

const xpFor = l => 220 + 90 * l;
const maxRank = k => (k === 'r' ? 3 : 5);

/* ---------- every number the playtest panel can change: id, group, name, lowest, highest, step, unit ---------- */
const TUNE = new Map();
const tune = (id, group, name, min, max, step, unit = '') => TUNE.set(id, { id, group, name, min, max, step, unit });

for (const [k, n] of [['tower', 'Tower'], ['inhib', 'Inhibitor tower'], ['guard', 'Nexus tower']]) {
  const B = 'BUILDING.' + k;
  tune(B + '.range', 'Towers', n + ' range', 200, 2000, 10, ' units');
  tune(B + '.ad', 'Towers', n + ' damage', 0, 800, 5);
  tune(B + '.as', 'Towers', n + ' shots a second', .1, 4, .01);
  tune(B + '.hp', 'Towers', n + ' health', 100, 12000, 50);
  tune(B + '.gold', 'Towers', n + ' gold', 0, 1500, 10);
}

tune('rules.heat', 'Towers', 'Damage added per shot in a row', 0, 200, 5, '%');
tune('SIGHTS.building', 'Towers', 'Tower sight', 200, 3000, 50, ' units');
tune('rules.inhibDown', 'Towers', 'Inhibitor comes back after', 10, 600, 10, ' s');
tune('BUILDING.nexus.hp', 'Towers', 'Nexus health', 100, 20000, 100);

tune('rules.firstWave', 'Minions', 'First wave after', 0, 120, 1, ' s');
tune('rules.waveEvery', 'Minions', 'Wave every', 5, 120, 1, ' s');
tune('rules.cannonEvery', 'Minions', 'Cannon every', 1, 10, 1, ' waves');
tune('rules.clash', 'Minions', 'Damage to each other', 10, 500, 5, '%');
tune('rules.grow', 'Minions', 'Growth over time', 0, 500, 10, '%');
tune('rules.sight', 'Minions', 'Notice enemies within', 100, 1500, 25, ' units');
tune('rules.chase', 'Minions', 'Chase up to', 100, 2500, 25, ' units');

for (const [k, n] of [['melee', 'Melee'], ['caster', 'Caster'], ['cannon', 'Cannon'], ['super', 'Super']]) {
  const B = 'MINION.' + k;
  tune(B + '.hp', 'Minions', n + ' health', 10, 6000, 5);
  tune(B + '.ad', 'Minions', n + ' damage', 0, 500, 1);
  tune(B + '.ms', 'Minions', n + ' speed', 100, 900, 5);
  tune(B + '.range', 'Minions', n + ' range', 40, 1200, 10, ' units');
  tune(B + '.gold', 'Minions', n + ' gold', 0, 300, 1);
  tune(B + '.xp', 'Minions', n + ' experience', 0, 500, 1);
}
tune('rules.startGold', 'Gold and levels', 'Starting gold', 0, 5000, 50); tune('rules.trickle', 'Gold and levels', 'Gold a second', 0, 50, .5); tune('rules.move', 'All champions', 'Move speed of everyone', 20, 300, 1, '%'); tune('rules.crit', 'All champions', 'Crit damage', 100, 500, 5, '%'); tune('rules.tenMax', 'All champions', 'Most tenacity', 0, 95, 5, '%'); tune('rules.bounty', 'Gold and levels', 'Gold for a kill', 0, 1500, 10); tune('rules.xp', 'Gold and levels', 'Experience', 0, 1000, 10, '%');
tune('rules.bountyKill', 'Bounties', 'Share of the gold for a kill that goes on your own head', 0, 200, 5, '%'); tune('rules.bountyFree', 'Bounties', 'The first part does not count', 0, 1000, 10, ' gold'); tune('rules.bountyMax', 'Bounties', 'Biggest bounty, the rest stays for the next life', 0, 3000, 50, ' gold'); tune('rules.bountyFarm', 'Bounties', 'Share of a lead in minion and jungle gold', 0, 100, 1, '%'); tune('rules.bountyLow', 'Bounties', 'Worth less for each death in a row, after the first', 0, 300, 5, ' gold'); tune('rules.bountyMin', 'Bounties', 'A kill is always worth at least', 0, 1000, 10, ' gold');
tune('rules.catchUp', 'Catching up', 'More experience for each level behind the others', 0, 200, 5, '%'); tune('rules.catchFrom', 'Catching up', 'Starts this far behind', 0, 5, .1, ' levels'); tune('rules.catchMax', 'Catching up', 'At most this much more', 0, 500, 10, '%');
 tune('rules.xpRange', 'Gold and levels', 'Experience range', 300, 4000, 50, ' units');
tune('rules.gold.dist', 'Gold catch', 'Lands this far away', 0, 800, 5, ' units'); tune('rules.gold.extra', 'Gold catch', 'Plus up to', 0, 600, 5, ' units'); tune('rules.gold.lead', 'Gold catch', 'Further ahead when you run', 0, 100, 5, '%'); tune('rules.gold.spread', 'Gold catch', 'Spread ahead of you', 0, 180, 5, ' degrees'); tune('rules.gold.fly', 'Gold catch', 'Time in the air', .2, 5, .05, ' s'); tune('rules.gold.size', 'Gold catch', 'Circle size', 30, 400, 5, ' units'); tune('rules.gold.keep', 'Gold catch', 'Kept without a catch', 0, 100, 5, '%'); tune('rules.gold.gap', 'Gold catch', 'Gap between landings', 0, 2, .02, ' s'); tune('rules.gold.near', 'Gold catch', 'Coin range, times your attack range', .5, 6, .1, ' x'); tune('rules.gold.claim', 'Gold catch', 'In a shared lane only for who attacked it (1 is on)', 0, 1, 1); tune('rules.gold.join', 'Gold catch', 'Joins a coin still flying this long (0 is never)', 0, 2, .05, ' s');
tune('rules.settle', 'All champions', 'Wait to attack after a spell', 0, 1, .01, ' s'); tune('rules.hurt', 'All champions', 'Body size that shots can hit', 20, 200, 5, '%'); tune('rules.ghost', 'All champions', 'Walk through units (1 is on)', 0, 1, 1); tune('rules.charmSlow', 'All champions', 'Charm slows by', 0, 100, 5, '%'); tune('rules.auto', 'All champions', 'Auto attack when standing still (1 is on)', 0, 1, 1); tune('rules.spell', 'All champions', 'Ability damage', 0, 500, 5, '%'); tune('rules.cool', 'All champions', 'Cooldowns', 0, 300, 5, '%'); tune('rules.regen', 'All champions', 'Healing over time', 0, 2000, 10, '%'); tune('rules.cost', 'All champions', 'Mana costs (0 is free)', 0, 300, 5, '%'); tune('rules.mregen', 'All champions', 'Mana over time', 0, 2000, 10, '%'); tune('rules.calm', 'All champions', 'Fountain and training healing waits after damage', 0, 15, .5, ' s'); tune('rules.respawn', 'All champions', 'Respawn time', 0, 60, 1, ' s'); tune('rules.respawnLv', 'All champions', 'Respawn added per level', 0, 10, .1, ' s'); tune('rules.hgUp', 'All champions', 'Homeguard: speed when leaving the fountain', 0, 200, 5, '%'); tune('rules.hgT', 'All champions', 'Homeguard: fades over', 0, 30, .5, ' s'); tune('rules.recall', 'All champions', 'Recall time', .5, 20, .5, ' s'); tune('SIGHTS.champ', 'All champions', 'Champion sight', 200, 4000, 50, ' units'); tune('SIGHTS.minion', 'All champions', 'Minion sight', 200, 3000, 50, ' units');
tune('TRINKET.dur', 'Trinket', 'Shows the place for', .5, 60, .5, ' s'); tune('TRINKET.size', 'Trinket', 'Circle size', 100, 1500, 25, ' units'); tune('TRINKET.range', 'Trinket', 'Range', 100, 4000, 25, ' units'); tune('TRINKET.cd', 'Trinket', 'Cooldown', 1, 300, 1, ' s'); tune('TRINKET.show', 'Trinket', 'Enemies it catches stay revealed for', 0, 20, .5, ' s');
{ const G = 'Summoner spells', T = (id, n, a, b, st, u) => tune(id, G, n, a, b, st, u), S = (k, f, n, a, b, st, u) => T(`SPELLS.${k}.${f}`, n, a, b, st, u);
  T('BLINK.len', 'Blink distance', 50, 2000, 10, ' units'); T('BLINK.cd', 'Blink cooldown', 1, 600, 1, ' s'); T('RUSH.up', 'Rush speed', 0, 3, .05, ' x'); T('RUSH.dur', 'Rush lasts', 1, 30, .5, ' s'); T('RUSH.cd', 'Rush cooldown', 1, 600, 1, ' s');
  S('ignite', 'dmg', 'Ignite damage at level 1', 0, 1000, 5); S('ignite', 'dmgLv', 'Ignite damage added per level', 0, 200, 1); S('ignite', 'dur', 'Ignite lasts', .5, 20, .5, ' s'); S('ignite', 'cut', 'Ignite cuts healing by', 0, 100, 5, '%'); S('ignite', 'range', 'Ignite range', 100, 2000, 10, ' units'); S('ignite', 'cd', 'Ignite cooldown', 1, 600, 1, ' s');
  S('heal', 'hp', 'Heal at level 1', 0, 1000, 5); S('heal', 'hpLv', 'Heal added per level', 0, 200, 1); S('heal', 'ally', 'Heal reaches an ally within', 0, 3000, 25, ' units'); S('heal', 'up', 'Heal speed burst', 0, 200, 5, '%'); S('heal', 'upDur', 'Heal speed lasts', 0, 10, .25, ' s'); S('heal', 'cd', 'Heal cooldown', 1, 600, 1, ' s');
  S('barrier', 'hp', 'Barrier shield at level 1', 0, 1500, 5); S('barrier', 'hpLv', 'Barrier added per level', 0, 200, 1); S('barrier', 'dur', 'Barrier lasts', .5, 20, .25, ' s'); S('barrier', 'cd', 'Barrier cooldown', 1, 600, 1, ' s');
  S('exhaust', 'slow', 'Exhaust slow', 0, 99, 1, '%'); S('exhaust', 'weak', 'Exhaust cuts their damage by', 0, 100, 5, '%'); S('exhaust', 'dur', 'Exhaust lasts', .5, 10, .25, ' s'); S('exhaust', 'range', 'Exhaust range', 100, 2000, 10, ' units'); S('exhaust', 'cd', 'Exhaust cooldown', 1, 600, 1, ' s');
  S('cleanse', 'less', 'Cleanse makes new slows and stuns shorter by', 0, 100, 5, '%'); S('cleanse', 'dur', 'Cleanse protection lasts', 0, 10, .25, ' s'); S('cleanse', 'cd', 'Cleanse cooldown', 1, 600, 1, ' s');
  S('teleport', 'chan', 'Teleport channel', 0, 15, .25, ' s'); S('teleport', 'near', 'Teleport finds a target within', 100, 2000, 25, ' units'); S('teleport', 'back', 'Teleport cooldown when stopped', 0, 300, 1, ' s'); S('teleport', 'cd', 'Teleport cooldown', 1, 900, 1, ' s'); }

for (const [k, c] of Object.entries(CHAMPS)) {
  const B = 'CHAMPS.' + k;
  const T = (p, n, a, b, s, u) => tune(B + '.' + p, c.name, n, a, b, s, u);
  if (c.dev) T('wind', 'Wind up, times the time between attacks', .1, .4, .005, '');
  c.spx = 100;
  // what only items give, as a start value, so it can be tried with a slider
  c.ap = c.fpen = c.fmpen = c.mpen = c.hsp = 0;
  c.cdx = { q: 100, w: 100, e: 100, r: 100 };
  T('hp', 'Health', 50, 5000, 10);
  T('hpG', 'Health per level', 0, 600, 1);
  T('ad', 'Damage', 0, 500, 1);
  T('adG', 'Damage per level', 0, 50, .05);
  T('armor', 'Armor', 0, 400, 1);
  T('arG', 'Armor per level', 0, 30, .1);
  T('mr', 'Magic resist', 0, 400, 1);
  T('mrG', 'Magic resist per level', 0, 30, .1);
  T('ap', 'Ability power', 0, 1000, 5);
  T('fpen', 'Flat armor pen', 0, 200, 1);
  T('fmpen', 'Flat magic pen', 0, 200, 1);
  T('mpen', 'Magic pen', 0, 100, 1, '%');
  T('hsp', 'Heal and shield power', 0, 200, 1, '%');
  T('as', 'Attacks a second', .1, 4, .005);
  T('asG', 'Attack speed per level', 0, 30, .1, '%');
  T('ms', 'Move speed', 100, 900, 5);
  if (!c.kit.pHead) T('range', 'Attack range', c.dev ? 40 : 80, 2000, 5, ' units'); // Gimbal's is made of two numbers in his kit, they have sliders of their own
  T('regen', 'Healing over time', 0, 200, .5);
  T('spx', 'Ability damage', 0, 500, 5, '%');
  if (!c.cost) Object.assign(c, { mana: 0, manaG: 0, mreg: 0, mregG: 0, cost: { q: [0, 0], w: [0, 0], e: [0, 0], r: [0, 0] } }); // nobody made their abilities yet
  else {
    T('mana', 'Mana', 0, 3000, 10);
    T('manaG', 'Mana per level', 0, 300, 1);
    T('mreg', 'Mana a second', 0, 50, .1);
    T('mregG', 'Mana a second per level', 0, 5, .01);
    for (const a of ['q', 'w', 'e', 'r']) {
      T(`cost.${a}.0`, `${a.toUpperCase()} mana cost`, 0, 500, 1);
      T(`cost.${a}.1`, `${a.toUpperCase()} mana cost added per rank`, 0, 100, 1);
    }
  }
  for (const a of ['q', 'w', 'e', 'r']) {
    if (c.cd[a][0] || (c.cd2 && c.cd2[a][0])) T('cdx.' + a, `${a.toUpperCase()} cooldown`, 0, 300, 5, '%');
  }
}

for (const q of CAST.sliders) {
  tune(`CHAMPS.${q.key}.${q.path || 'kit.' + q.k}`, CHAMPS[q.key].name, q.name, q.min, q.max, q.step, q.unit);
}

tune('rules.buffTime', 'Jungle', 'Buffs last', 5, 600, 5, ' s');
tune('rules.ventEvery', 'Jungle', 'Steam vents blow every', 3, 60, 1, ' s');
tune('rules.ventUp', 'Jungle', 'Steam stays', 1, 30, .5, ' s');
tune('rules.baronFrom', 'Jungle', 'Baron from', 0, 1800, 30, ' s');
tune('rules.baronTime', 'Jungle', 'Baron buff lasts', 10, 600, 10, ' s');
tune('rules.dragonPow', 'Jungle', 'Damage per dragon', 0, 50, 1, '%');

for (const [k, n] of [['wolves', 'Wolves'], ['stones', 'Stones'], ['ember', 'Ember'], ['flow', 'Flow'], ['pit', 'Dragon and baron']]) {
  tune(`CAMP.${k}.again`, 'Jungle', n + ' return after', 3, 900, 1, ' s');
}

for (const [k, c] of Object.entries(MONSTER)) {
  const B = 'MONSTER.' + k;
  tune(B + '.hp', 'Jungle', c.name + ' health', 10, 30000, 10);
  tune(B + '.ad', 'Jungle', c.name + ' damage', 0, 1000, 1);
  tune(B + '.gold', 'Jungle', c.name + ' gold, split by the team', 0, 1000, 1);
  tune(B + '.xp', 'Jungle', c.name + ' experience', 0, 3000, 5);
}

for (const [k, i] of Object.entries(ITEMS)) {
  const B = 'ITEMS.' + k;
  const G = i.tier ? 'Items tier ' + i.tier : 'Items';
  tune(B + '.cost', G, i.name + ' cost', 0, 9000, 10);
  for (const q in STATS) {
    if (i[q]) {
      tune(`${B}.${q}`, G, `${i.name} ${STATS[q][1]}`, 0, STATS[q][2], STATS[q][3], STATS[q][4]);
    }
  }

  for (const x in EXTRAS) {
    if (i[x]) {
      for (const q in EXTRAS[x].p) {
        const [n, max, step, unit] = EXTRAS[x].p[q];
        tune(`${B}.${x}.${q}`, G, `${i.name} ${EXTRAS[x].name}: ${n}`, 0, max, step, unit);
      }
    }
  }
}
/* ---------- map settings, checked. Sliders of the generator: id, group, name, lowest, highest, step ---------- */
const GEN = [['length', 'Size', 'Base to base', 18, 50, 1, ' s'], ['gap', 'Size', 'Extra middle', 0, 5000, 50, ' units'], ['tall', 'Size', 'Thickness', 30, 120, 1, '%'], ['lane', 'Size', 'Lane width', 400, 1200, 25, ''], ['midLane', 'Size', 'Middle lane width', 300, 1200, 25, ''], ['base', 'Size', 'Base size', 800, 1700, 50, ''],
  ['flat', 'Shape', 'Flat side', 0, 100, 1, '%'], ['blunt', 'Shape', 'Blunt ends', 0, 100, 1, '%'], ['waist', 'Shape', 'Pinch middle', -40, 60, 1, '%'], ['soft', 'Shape', 'Round outline', 0, 100, 1, '%'], ['stick', 'Shape', 'Bases stick out', 0, 100, 1, '%'], ['turn', 'Shape', 'Turn', 0, 90, 1, ' deg'],
  ['towers', 'Towers and camps', 'Towers per lane', 1, 4, 1, ''], ['push', 'Towers and camps', 'Reach to middle', 40, 92, 1, '%'], ['small', 'Towers and camps', 'Small camps per team', 0, 10, 1, ''], ['buff', 'Towers and camps', 'Buff camps per team', 0, 6, 1, ''], ['boss', 'Towers and camps', 'Boss pits', 0, 4, 1, ''], ['clearing', 'Towers and camps', 'Clearing size', 70, 150, 5, '%'],
  ['density', 'Jungle', 'Wall density', 0, 100, 5, '%'], ['rock', 'Jungle', 'Wall size', 500, 1800, 50, ''], ['path', 'Jungle', 'Path width', 160, 500, 10, ''], ['paths', 'Jungle', 'Path count', 0, 100, 5, '%'], ['rough', 'Jungle', 'Roughness', 0, 100, 5, '%'], ['free', 'Jungle', 'Wall angles', 0, 100, 5, '%'], ['brush', 'Jungle', 'Brush patches', 0, 12, 1, ''], ['riverWidth', 'River', 'Width', 250, 1400, 50, ''], ['riverBend', 'River', 'Bend', 0, 100, 5, '%']];
const PICK = { lanes: [2, 3], symmetry: ['mirror', 'rotate'], baseShape: ['diamond', 'square', 'octagon', 'round'], corners: ['angular', 'round', 'city'], river: ['none', 'along', 'across'] };
const fin = (v, a) => Number.isFinite(v) && Math.abs(v) <= a;

function cleanEdit(e) {
  if (!e || typeof e !== 'object') return null;
  const pts = (a, n) =>
    Array.isArray(a) &&
    a.length > 0 &&
    a.length <= n &&
    a.every(q => Array.isArray(q) && q.length === 2 && fin(q[0], 5) && fin(q[1], 5))
      ? a.map(q => [+(+q[0]).toFixed(4), +(+q[1]).toFixed(4)])
      : null;
  const extra = {};
  if (e.one) extra.one = 1;
  if (e.free) extra.free = 1;

  if (e.kind === 'add' || e.kind === 'cut') {
    const line = pts(e.line, 240);
    const on = e.on || (e.kind === 'add' ? 'wall' : 'all');
    if (
      !line ||
      !['wall', 'brush', 'river', 'all'].includes(on) ||
      (e.kind === 'add' && on === 'all') ||
      !fin(e.w, 2000)
    ) {
      return null;
    }
    return { kind: e.kind, on, line, w: clamp(e.w, 40, 1200), ...extra };
  }

  if (e.kind === 'shape') {
    const rings = a =>
      Array.isArray(a) && a.length <= 40
        ? a.map(q => {
            const p = q && pts(q.p, 400);
            return p && p.length > 2 ? { hole: !!q.hole, p } : null;
          })
        : [null];
    const from = rings(e.from);
    const to = rings(e.rings);
    if (!from.length || from.includes(null) || to.includes(null)) return null;
    return { kind: 'shape', from, rings: to, ...extra };
  }
  return null;
}

function cleanMap(d) {
  if (!d || typeof d !== 'object') return null;
  if (d.draw) return cleanDrawn(d);
  const o = {};
  for (const [k, , , a, b] of GEN) {
    o[k] = fin(d[k], 1e6)
      ? clamp(d[k], a, b)
      : k === 'midLane'
        ? 650
        : k === 'waist' || k === 'gap' || k === 'free'
          ? 0
          : clamp(k === 'turn' ? 45 : k === 'length' ? 30 : (a + b) / 2, a, b);
  }
  for (const k in PICK) o[k] = PICK[k].includes(d[k]) ? d[k] : PICK[k][0];
  o.seed = fin(d.seed, 1e8) ? Math.round(Math.abs(d.seed)) || 1 : 1;
  o.midInhib = !!d.midInhib;
  if (d.duel) o.duel = o.plain = 1; // the bot arena, drawn by hand in mapgen.js
  if (d.arena || d.duel) {
    if (d.arena) o.arena = 1;
    o.turn = 0;
    o.gap = 0;
  }
  if (o.lanes === 3) {
    o.boss -= o.boss % 2;
    if (o.river === 'along') o.river = 'none';
  }
  o.grab = -1;

  o.pins = (Array.isArray(d.pins) ? d.pins : [])
    .slice(0, 60)
    .filter(
      q =>
        q &&
        ['boss', 'buff', 'small'].includes(q.type) &&
        typeof q.id === 'string' &&
        /^[a-z]{1,8}\d{0,3}$/.test(q.id) &&
        ['', 'c', 'x', 'y'].includes(q.line || '') &&
        fin(q.u, 3) &&
        fin(q.v, 3)
    )
    .map(q => ({ type: q.type, id: q.id, line: q.line || '', u: q.u, v: q.v }));
  return handmade(d, o);
}

/* what the live tools add to any map: edits, buildings by hand (kind, middle as shares like edits, size in units before
   s, turn in degrees, the front faces (cos a, sin a)) and off, city lots left empty */
function handmade(d, o) { o.edits = (Array.isArray(d.edits) ? d.edits : []).slice(0, 500).map(cleanEdit).filter(Boolean);
  const nb = (v, lo, hi, def) => Number.isFinite(v) && Math.abs(v) < 1e6 ? clamp(v, lo, hi) : def; o.bld = (Array.isArray(d.bld) ? d.bld : []).filter(b => b && BLD.includes(b.k) && fin(b.u, 5) && fin(b.v, 5)).slice(0, 200).map(b => { const a = nb(b.a, -1e5, 1e5, -90), q = { k: b.k, u: +b.u.toFixed(3), v: +b.v.toFixed(3), w: Math.round(nb(b.w, 80, 1600, 300)), l: Math.round(nb(b.l, 80, 1600, 300)), h: Math.round(nb(b.h, 60, 900, 220)), s: +nb(b.s, .3, 3, 1).toFixed(2), a: +((((a + 180) % 360) + 360) % 360 - 180).toFixed(1) }; if (b.one) q.one = 1; return q; });
  o.off = [...new Set((Array.isArray(d.off) ? d.off : []).filter(k => typeof k === 'string' && /^-?\d{1,5},-?\d{1,5}$/.test(k)))].slice(0, 600); return o; }
/* a map drawn in the editor (draw: 1): shapes in the generator's frame, see drawMap in mapgen.js. At most 600 shapes,
   20000 anchors and 60000 points once curves are cut up */
const DRAW_K = ['ground', 'lane', 'base', 'path', 'plaza', 'block', 'brush', 'river', 'nexus', 'tower', 'inhib', 'camp', 'vent', 'gate', 'zone'];
const DRAW_DOT = ['nexus', 'tower', 'inhib', 'camp', 'vent'];
const DRAW_SHUT = ['ground', 'base', 'plaza', 'block', 'zone'];

function cleanDrawn(d) {
  const num = (v, a, b, def) => (Number.isFinite(v) ? clamp(v, a, b) : def);
  const r1 = v => Math.round(v * 10) / 10;
  const o = {
    draw: 1,
    symmetry: ['rotate', 'sides'].includes(d.symmetry) ? d.symmetry : 'mirror',
    turn: Math.round(num(d.turn, 0, 90, 45)),
    lane: Math.round(num(d.lane, 300, 1500, 750)),
    midLane: Math.round(num(d.midLane, 300, 1500, 650)),
    seed: fin(d.seed, 1e8) ? Math.round(Math.abs(d.seed)) || 1 : 1,
    gap: 0,
    grab: -1,
    pins: [],
    shapes: []
  };
  if (d.plain) o.plain = 1; // plain walls without houses
  if (d.art === 'coast') o.art = 'coast'; // how it looks, see coast.js. Nothing is the city
  const seen = new Set();
  let anchors = 0,
    flat = 0,
    n = 0;
  for (const s of (Array.isArray(d.shapes) ? d.shapes : []).slice(0, 600)) {
    if (!s || typeof s !== 'object' || !DRAW_K.includes(s.k) || !Array.isArray(s.pts)) continue;
    const dot = DRAW_DOT.includes(s.k);
    const pts = [];

    for (const q of s.pts.slice(0, dot ? 1 : 2000)) {
      if (!Array.isArray(q) || !Number.isFinite(q[0]) || !Number.isFinite(q[1])) continue;
      const h = i => (dot ? 0 : r1(num(q[i], -20000, 20000, 0)));
      pts.push([r1(clamp(q[0], -20000, 20000)), r1(clamp(q[1], -20000, 20000)), h(2), h(3), h(4), h(5)]);
    }

    const closed = DRAW_SHUT.includes(s.k) ? 1 : s.k === 'lane' || dot ? 0 : s.closed ? 1 : 0;
    if (
      !pts.length ||
      (closed && pts.length < 2) ||
      (s.k === 'lane' && pts.length < 2) ||
      anchors + pts.length > 20000
    ) {
      continue;
    }

    // curves become many points, and every point costs time to build
    const cost = root.drawPath && !dot ? root.drawPath({ k: s.k, pts, closed }).length : pts.length;
    if (flat + cost > 60000) continue;
    anchors += pts.length;
    flat += cost;

    let id = typeof s.id === 'string' && /^[A-Za-z0-9_-]{1,16}$/.test(s.id) && !seen.has(s.id) ? s.id : '';
    while (!id || seen.has(id)) id = 's' + ++n;
    seen.add(id);

    const q = { id, k: s.k, pts, closed };

    if (!dot && !closed) {
      const w = Math.round(num(s.w, s.k === 'lane' ? 250 : 40, 3000, 0));
      if (w) {
        q.w = w;
      } else if (s.k !== 'lane') {
        q.w = s.k === 'river' ? 500 : 300;
      }
    }

    if (s.k === 'lane' && s.mid) q.mid = Math.round(num(s.mid, 0, 1000, 0)); // wider in the middle, see wideAt() in mapgen.js

    // see scatter() in mapgen.js
    if (s.one) q.one = 1;
    if (s.k === 'block' && s.auto) q.auto = 1;
    if (s.k === 'plaza' && s.fill) q.fill = 1;

    if (['nexus', 'tower', 'inhib', 'base'].includes(s.k) && (s.team === 'blue' || s.team === 'red')) {
      q.team = s.team;
    }
    if (s.k === 'zone') q.type = ['dam', 'road', 'rocks'].includes(s.type) ? s.type : 'rocks'; // what a place is made of, only for the look
    if (s.k === 'vent') q.r = Math.round(num(s.r, 100, 600, 200));

    if (s.k === 'camp') {
      q.type = ['small', 'buff', 'boss'].includes(s.type) ? s.type : 'small';
      q.r = Math.round(num(s.r, 100, 900, { small: 230, buff: 290, boss: 430 }[q.type]));
      if (q.type === 'boss' && (s.who === 'dragon' || s.who === 'baron')) q.who = s.who;
    }

    o.shapes.push(q);
  }
  if (d.fill && typeof d.fill === 'object') {
    const f = d.fill;
    const i = (v, a, b, k) => Math.round(num(v, a, b, k));
    o.fill = {
      seed: i(f.seed, 1, 99999, 1),
      size: i(f.size, 400, 1500, 770),
      street: i(f.street, 190, 500, 190),
      full: i(f.full, 30, 100, 100),
      rough: i(f.rough, 0, 100, 100),
      gaps: (Array.isArray(f.gaps) ? f.gaps : [])
        .slice(0, 100)
        .filter(q => Array.isArray(q) && fin(q[0], 20000) && fin(q[1], 20000))
        .map(q => [r1(q[0]), r1(q[1])])
    };
  }
  try {
    o.lanes = clamp(root.drawLanes ? root.drawLanes(o).length : 2, 1, 3);
  } catch {
    o.lanes = 2;
  }
  return handmade(d, o);
}

const BLD = ['store', 'cafe', 'mech', 'house'];
const BLD_NAME = { store: 'Store', cafe: 'Cafe', mech: 'Mechanic', house: 'House' };

/* ---------- map: takes the settings copied from the map maker ---------- */
function loadMap(p, cache = {}) {
  const ck = JSON.stringify({ ...p, edits: 0, bld: 0, off: 0 });
  let m = cache.k === ck ? cache.raw : root.makeMap(p);
  cache.k = ck;
  cache.raw = m;
  const raw = m;
  if (p.edits && p.edits.length && root.editMap) m = Object.assign({}, m, root.editMap(m, p.edits));

  const a = ((p.turn || 0) * Math.PI) / 180;
  const c = Math.cos(a);
  const s = Math.sin(a);
  const T = v => {
    const x = v.x;
    const y = -v.y;
    return { x: x * c - y * s, y: x * s + y * c };
  };

  const un = v => {
    const x = v.x * c + v.y * s;
    const y = -v.x * s + v.y * c;
    return { x, y: -y };
  };
  /* buildings by hand join the walls. M.gen.walls stays without them, so the wall tools never pick one up */
  const bare = m.walls;
  let homes = [];
  if (p.bld && p.bld.length && root.placeBuildings) {
    const q = root.placeBuildings(
      m,
      m.walls,
      p.bld.map((b, i) => {
        const r = (b.a * Math.PI) / 180;
        const d = un({ x: Math.cos(r), y: Math.sin(r) });
        return {
          k: b.k,
          x: b.u * m.reach.x,
          y: b.v * m.reach.y,
          dx: d.x,
          dy: d.y,
          w: b.w * b.s,
          l: b.l * b.s,
          h: b.h * b.s,
          one: b.one,
          i
        };
      })
    );
    homes = q.bld;
    m = Object.assign({}, m, { walls: q.walls });
  }

  const step = ps =>
    ps.map(q =>
      q.flatMap((v, i) => {
        const b = q[(i + 1) % q.length];
        const n = Math.max(1, Math.ceil(dist(v, b) / 350));
        return Array.from({ length: n }, (_, k) =>
          T({ x: v.x + ((b.x - v.x) * k) / n, y: v.y + ((b.y - v.y) * k) / n })
        );
      })
    );

  const M = {
    draw: m.draw ? 1 : 0,
    plain: p.plain ? 1 : 0,
    ...(p.art ? { art: p.art, zones: (m.zones || []).map(z => ({ type: z.type, pts: z.pts.map(T) })) } : {}),
    lanes: m.draw ? m.lanes.length : p.lanes,
    laneW: p.lane,
    midW: p.midLane || p.lane,
    notes: m.notes || [],
    ground: step(m.ground),
    bases: step(m.bases),
    walls: step(m.walls),
    brush: step(m.brush),
    river: step(m.river),
    jungle: step(m.jungle),
    clear: step(m.clearings),
    camps: [],
    towers: []
  };
  M.gen = { raw, walls: bare, T, un, sealed: m.sealed || 0 };

  M.bld = homes.map(b => {
    const v = T(b);
    const d = T({ x: b.dx, y: b.dy });
    return {
      k: b.k,
      x: v.x,
      y: v.y,
      w: b.w,
      l: b.l,
      h: b.h,
      f: Math.atan2(d.y, d.x),
      mir: b.mir,
      g: b.g,
      i: b.i,
      p: b.p.map(T)
    };
  });
  M.off = p.off || [];

  M.paths = m.lanes
    .map(l => l.map(T))
    .map((pts, i) => ({
      pts,
      w: m.laneW ? m.laneW[i] : i === 2 ? M.midW : M.laneW,
      ...(m.wide && m.wide[i] ? { wide: m.wide[i] } : {}), // its width at each point, when it changes
      name: ['top', 'bottom', 'middle'][i]
    }));
  const all = M.ground.flat();
  M.box = {
    x0: Math.min(...all.map(v => v.x)),
    x1: Math.max(...all.map(v => v.x)),
    y0: Math.min(...all.map(v => v.y)),
    y1: Math.max(...all.map(v => v.y))
  };
  /* walking grid with the distance to the nearest wall in every cell */
  const D = 40;
  const pad = 3;
  const ox = M.box.x0 - pad * D;
  const oy = M.box.y0 - pad * D;
  const W = Math.ceil((M.box.x1 - ox) / D) + pad;
  const H = Math.ceil((M.box.y1 - oy) / D) + pad;
  const clr = new Float32Array(W * H);
  const ok = new Uint8Array(W * H);
  const fill = (ps, val) => { for (let j = 0; j < H; j++) { const y = oy + (j + .5) * D + .013, xs = []; for (const q of ps) for (let i = 0, k = q.length - 1; i < q.length; k = i++) { const u = q[i], v = q[k]; if (u.y > y !== v.y > y) xs.push((v.x - u.x) * (y - u.y) / (v.y - u.y) + u.x); } xs.sort((a, b) => a - b);
    for (let i = 0; i + 1 < xs.length; i += 2) for (let x = Math.max(0, Math.ceil((xs[i] - ox) / D - .5)); x < W && ox + (x + .5) * D <= xs[i + 1]; x++) ok[j * W + x] = val; } };
  fill(M.ground, 1); fill(M.walls, 0);
  for (let i = 0; i < W * H; i++) clr[i] = ok[i] ? 1e6 : 0;
  const rel = (i, j, d) => { if (clr[j] + d < clr[i]) clr[i] = clr[j] + d; }, S2 = D * Math.SQRT2;
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const i = y * W + x; rel(i, i - 1, D); rel(i, i - W, D); rel(i, i - W - 1, S2); rel(i, i - W + 1, S2); }
  for (let y = H - 2; y > 0; y--) for (let x = W - 2; x > 0; x--) { const i = y * W + x; rel(i, i + 1, D); rel(i, i + W, D); rel(i, i + W + 1, S2); rel(i, i + W - 1, S2); }
  const solid = ok.slice(), bush = new Uint8Array(W * H); let patches = 0; // every patch of brush gets its own number
  for (const q of M.brush) { let ar = 0; q.forEach((v, i) => { const b = q[(i + 1) % q.length]; ar += v.x * b.y - b.x * v.y; }); if (Math.abs(ar) < 20000) continue; ok.fill(0); fill([q], 1); patches++; for (let i = 0; i < W * H; i++) if (ok[i] && solid[i]) bush[i] = patches; }

  // steam vents: smog that comes and goes, see steam()
  M.vents = (m.vents || []).slice(0, 40).map(v => {
    const q = T(v);
    const cells = [];
    const id = patches < 255 ? ++patches : 0;
    if (id) {
      for (let i = 0; i < W * H; i++) {
        if (
          solid[i] &&
          !bush[i] &&
          Math.hypot(ox + ((i % W) + .5) * D - q.x, oy + (Math.floor(i / W) + .5) * D - q.y) < v.r
        ) {
          cells.push(i);
        }
      }
    }
    return { x: q.x, y: q.y, r: v.r, at: v.at, id, cells, on: false };
  });

  /* gates in a base wall: gate is the team that may pass plus one in every cell of it, 0 everywhere else. Their own team walks
     and sees through, for everybody else it is a wall (walkC and cellsSeen). Shots fly through */
  const gate = new Uint8Array(W * H);
  M.gates = (m.gates || []).slice(0, 12).map(g => ({ a: T(g.a), b: T(g.b), w: g.w, team: g.team }));
  for (const g of M.gates) {
    for (let i = 0; i < W * H; i++) {
      if (!solid[i]) continue;
      const v = { x: ox + ((i % W) + .5) * D, y: oy + (Math.floor(i / W) + .5) * D };
      if (foot(v, g.a, g.b).d < g.w / 2) gate[i] = g.team + 1;
    }
  }

  M.nav = { D, ox, oy, W, H, clr, bush, gate, block: new Uint8Array(W * H) };
  /* which lane each tower guards, and how far out it stands */
  const onLane = (v, red) => {
    let best = null;
    M.paths.forEach((l, li) => {
      const pts = red ? l.pts.slice().reverse() : l.pts;
      let run = 0;
      for (let i = 1; i < pts.length; i++) {
        const q = foot(v, pts[i - 1], pts[i]);
        if (!best || q.d < best.d - 1) {
          best = { d: q.d, lane: li, out: run + q.t * dist(pts[i - 1], pts[i]) };
        }
        run += dist(pts[i - 1], pts[i]);
      }
    });
    return best;
  };

  for (const t of m.towers) {
    const v = T(t);
    const o = onLane(v, t.team === 'red');
    M.towers.push({ kind: t.kind, team: t.team === 'red' ? 1 : 0, x: v.x, y: v.y, lane: o.lane, out: o.out, off: o.d });
  }

  if (m.pads) {
    if (p.duel) M.duel = 1;
    else M.arena = 1;
    m.pads.forEach((v, i) => {
      M['spawn' + i] = M['pad' + i] = T(v);
    });
  } else {
    for (const team of [0, 1]) {
      const nx = M.towers.find(t => t.kind === 'nexus' && t.team === team);
      /* nexus towers stand between the nexus and the inhibitor towers. One further out guards its lane, even when it stands beside it */
      const inner = Math.min(...M.towers.filter(t => t.team === team && t.kind === 'inhib').map(t => dist(t, nx)));
      const mine = M.towers
        .filter(t => t.team === team && t.kind === 'tower' && dist(t, nx) < inner)
        .sort((a, b) => dist(a, nx) - dist(b, nx));
      mine.slice(0, 2).forEach(t => {
        if (t.off > 60) {
          t.guard = true;
          t.lane = -1;
        }
      });
      M['spawn' + team] = { x: nx.x, y: nx.y };
    }
  }
  /* camps: on each side the small ones take turns being wolves and stones, buffs take turns being ember and flow. The
     upper pit is baron */
  const pits = m.camps
    .filter(c => c.type === 'boss')
    .map(c => T(c))
    .sort((a, b) => b.y - b.x - (a.y - a.x));
  const mine = { small: [0, 0], buff: [0, 0] };
  m.camps
    .map(c => Object.assign(T(c), { type: c.type, r: c.r, orbit: c.orbit, g: c.g, who: c.who }))
    .sort(
      (a, b) =>
        Math.min(dist(a, M.spawn0), dist(a, M.spawn1)) - Math.min(dist(b, M.spawn0), dist(b, M.spawn1)) || a.x - b.x
    )
    .forEach(v => {
      let type;
      const side = dist(v, M.spawn0) < dist(v, M.spawn1) ? 0 : 1;
      if (v.type === 'boss') {
        type = v.who
          ? v.who
          : pits.length === 1
            ? 'pit'
            : pits.findIndex(q => dist(q, v) < 1) < pits.length / 2
              ? 'baron'
              : 'dragon';
      } else {
        type = { small: ['wolves', 'stones'], buff: ['ember', 'flow'] }[v.type][mine[v.type][side]++ % 2];
      }
      M.camps.push({ type, x: v.x, y: v.y, r: v.r, side, orbit: v.orbit, g: v.g });
    });
  M.oneBuff = mine.buff[0] === 1 && mine.buff[1] === 1;
  /* the fountains, where champions appear: behind the nexus, away from the middle */
  if (!m.pads) {
    for (const team of [0, 1]) {
      const n = M['spawn' + team];
      const l = Math.hypot(n.x, n.y) || 1;
      let best = n;
      /* as far back as there is room, so the whole base stands in front of it */
      M['padR' + team] = 620;
      for (let d = 1260; d > 150; d -= 30) {
        const q = { x: n.x + (n.x / l) * d, y: n.y + (n.y / l) * d };
        if (clearAt(M.nav, q.x, q.y) > (d > 420 ? 420 : 60)) {
          best = q;
          if (clearAt(M.nav, q.x, q.y) > 600) M['padR' + team] = 720; // a round fountain of its own
          break;
        }
      }
      M['pad' + team] = best;
    }
  }

  return M;
}

function foot(v, a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const t = clamp(((v.x - a.x) * dx + (v.y - a.y) * dy) / (dx * dx + dy * dy || 1), 0, 1);
  return { t, d: Math.hypot(v.x - a.x - dx * t, v.y - a.y - dy * t), x: a.x + dx * t, y: a.y + dy * t };
}

/* ---------- the walls by their real line, for what bounces off them. The walking grid only knows squares of 40 units ----------
   Every edge of the map, sorted into boxes of 200 units. Made once for a map, a changed map has a new nav */
const LINES = new WeakMap();
const BOX = 200;
function linesOf(M) {
  let got = LINES.get(M.nav);
  if (got) return got;
  const boxes = new Map();
  const polys = [];
  for (const [list, street] of [[M.ground, 1], [M.walls, 0]]) {
    for (const p of list) {
      const xs = p.map(v => v.x);
      const ys = p.map(v => v.y);
      polys.push({ p, street, x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) });
      const at = i => p[(i + p.length) % p.length];
      /* a curve is made of short straight pieces. Half of its bend at each end of a piece makes it round again for a bounce */
      const bend = i => {
        const [a, b, c] = [at(i - 1), at(i), at(i + 1)];
        const t = Math.atan2(c.y - b.y, c.x - b.x) - Math.atan2(b.y - a.y, b.x - a.x);
        const turn = Math.atan2(Math.sin(t), Math.cos(t));
        return Math.abs(turn) < 0.35 ? turn / 2 : 0;
      };
      p.forEach((a, i) => {
        const b = at(i + 1);
        const short = dist(a, b) < 170;
        const line = { a, b, from: short ? -bend(i) : 0, to: short ? bend(i + 1) : 0 };
        for (let bx = Math.floor(Math.min(a.x, b.x) / BOX); bx <= Math.floor(Math.max(a.x, b.x) / BOX); bx++) {
          for (let by = Math.floor(Math.min(a.y, b.y) / BOX); by <= Math.floor(Math.max(a.y, b.y) / BOX); by++) {
            const k = bx + ',' + by;
            if (!boxes.has(k)) boxes.set(k, []);
            boxes.get(k).push(line);
          }
        }
      });
    }
  }
  got = { boxes, polys };
  LINES.set(M.nav, got);
  return got;
}

/* the closest wall line within gap of a spot: how far it is and which way is away from it. With dx, dy only what lies that way */
function lineNear(M, x, y, gap, dx = 0, dy = 0) {
  const { boxes } = linesOf(M);
  let best = null;
  for (let bx = Math.floor((x - gap) / BOX); bx <= Math.floor((x + gap) / BOX); bx++) {
    for (let by = Math.floor((y - gap) / BOX); by <= Math.floor((y + gap) / BOX); by++) {
      for (const { a, b, from, to } of boxes.get(bx + ',' + by) || []) {
        const q = foot({ x, y }, a, b);
        if (q.d >= gap || q.d < 1e-6 || (best && q.d >= best.d)) continue;
        const tilt = from + (to - from) * q.t;
        const c = Math.cos(tilt);
        const s = Math.sin(tilt);
        const nx = ((x - q.x) * c - (y - q.y) * s) / q.d;
        const ny = ((x - q.x) * s + (y - q.y) * c) / q.d;
        if ((dx || dy) && dx * nx + dy * ny > -1e-9) continue;
        best = { d: q.d, nx, ny };
      }
    }
  }
  return best;
}

/* is this spot in a wall or off the map */
function insideWall(M, x, y) {
  let street = false;
  for (const q of linesOf(M).polys) {
    if (x < q.x0 || x > q.x1 || y < q.y0 || y > q.y1) continue;
    let odd = false;
    for (let i = 0, k = q.p.length - 1; i < q.p.length; k = i++) {
      const a = q.p[i];
      const b = q.p[k];
      if (a.y > y !== b.y > y && x < ((b.x - a.x) * (y - a.y)) / (b.y - a.y) + a.x) odd = !odd;
    }
    if (odd && !q.street) return true;
    if (odd) street = true;
  }
  return !street;
}

const cell = (n, x, y) => {
  const i = Math.floor((x - n.ox) / n.D);
  const j = Math.floor((y - n.oy) / n.D);
  return i < 0 || j < 0 || i >= n.W || j >= n.H ? -1 : j * n.W + i;
};

const clearAt = (n, x, y) => {
  const c = cell(n, x, y);
  return c < 0 ? 0 : n.clr[c];
};

/* whose turn it is, for the gates: the team of whoever is walking right now, -1 for nobody. The rules set it before each unit */
let SIDE = -1;
const walkC = (n, c) => c >= 0 && n.clr[c] >= 60 && !n.block[c] && (!n.gate[c] || n.gate[c] === SIDE + 1);
const walkable = (n, x, y) => walkC(n, cell(n, x, y));

function stamp(n, t, v) {
  const R = t.r + 25;
  for (let x = t.x - R; x <= t.x + R; x += n.D / 2) {
    for (let y = t.y - R; y <= t.y + R; y += n.D / 2) {
      if (Math.hypot(x - t.x, y - t.y) <= R) {
        const c = cell(n, x, y);
        if (c >= 0) n.block[c] = v;
      }
    }
  }
}

function see(n, a, b) {
  const d = dist(a, b);
  const k = Math.ceil(d / (n.D * .5));
  for (let i = 1; i <= k; i++) {
    if (!walkable(n, a.x + ((b.x - a.x) * i) / k, a.y + ((b.y - a.y) * i) / k)) return false;
  }
  return true;
}

function nearFree(n, x, y) {
  if (walkable(n, x, y)) return { x, y };
  for (let r = n.D / 2; r < 2600; r += n.D / 2) {
    const k = Math.max(8, Math.round(r / 12));
    for (let i = 0; i < k; i++) {
      const t = (i / k) * 6.2832;
      const u = x + Math.cos(t) * r;
      const v = y + Math.sin(t) * r;
      if (walkable(n, u, v)) return { x: u, y: v };
    }
  }
  return { x, y };
}

/* shortest way around the walls */
let gS = null,
  fr = null,
  st = null,
  stampN = 0;

function route(n, a, b0) {
  const b = nearFree(n, b0.x, b0.y);
  if (see(n, a, b)) return [b];

  const N = n.W * n.H;
  if (!gS || gS.length !== N) {
    gS = new Float32Array(N);
    fr = new Int32Array(N);
    st = new Int32Array(N);
    stampN = 0;
  }
  stampN += 2;

  const s0 = nearFree(n, a.x, a.y);
  const s = cell(n, s0.x, s0.y);
  const e = cell(n, b.x, b.y);
  if (e < 0) return [b]; // off the map: there is no way to look for
  const ex = e % n.W;
  const ey = (e / n.W) | 0;
  const H = c => {
    const dx = Math.abs((c % n.W) - ex);
    const dy = Math.abs(((c / n.W) | 0) - ey);
    return Math.max(dx, dy) + .4142 * Math.min(dx, dy);
  };

  const heap = [];
  const hf = [];
  const put = (c, f) => {
    let i = heap.length;
    heap.push(c);
    hf.push(f);
    while (i) {
      const p = (i - 1) >> 1;
      if (hf[p] <= f) break;
      heap[i] = heap[p];
      hf[i] = hf[p];
      i = p;
    }
    heap[i] = c;
    hf[i] = f;
  };

  const take = () => {
    const c = heap[0];
    const x = heap.pop();
    const f = hf.pop();
    const L = heap.length;
    if (L) {
      let i = 0;
      for (;;) {
        let k = 2 * i + 1;
        if (k >= L) break;
        if (k + 1 < L && hf[k + 1] < hf[k]) k++;
        if (hf[k] >= f) break;
        heap[i] = heap[k];
        hf[i] = hf[k];
        i = k;
      }
      heap[i] = x;
      hf[i] = f;
    }
    return c;
  };

  gS[s] = 0;
  st[s] = stampN;
  fr[s] = -1;
  put(s, H(s));
  let found = false;

  while (heap.length) {
    const c = take();
    if (c === e) {
      found = true;
      break;
    }
    if (st[c] === stampN + 1) continue;
    st[c] = stampN + 1;

    for (let k = 0; k < 8; k++) {
      const dx = [1, -1, 0, 0, 1, 1, -1, -1][k];
      const dy = [0, 0, 1, -1, 1, -1, 1, -1][k];
      const q = c + dx + dy * n.W;
      if (!walkC(n, q) || (k > 3 && (!walkC(n, c + dx) || !walkC(n, c + dy * n.W)))) continue;
      if (st[q] === stampN + 1) continue;
      const g = gS[c] + (k > 3 ? 1.4142 : 1);
      if (st[q] !== stampN || g < gS[q]) {
        gS[q] = g;
        st[q] = stampN;
        fr[q] = c;
        put(q, g + H(q));
      }
    }
  }
  if (!found) return [b];

  const pts = [];
  for (let c = e; c >= 0; c = fr[c]) {
    pts.push({ x: n.ox + ((c % n.W) + .5) * n.D, y: n.oy + (((c / n.W) | 0) + .5) * n.D });
  }
  pts.reverse();
  pts[pts.length - 1] = b;

  const out = [];
  let from = a,
    i = 0;
  while (i < pts.length - 1) {
    let j = Math.min(pts.length - 1, i + 60);
    while (j > i + 1 && !see(n, from, pts[j])) j--;
    out.push(pts[j]);
    from = pts[j];
    i = j;
  }
  if (!out.length) out.push(b);
  return out;
}

/* what one unit can see: spread out from it, stop at walls. Fills eye.cells with every cell that can be seen from x, y,
   eye.count says how many. A cell on the border of two directions may be in there twice. The list is kept and filled again,
   because this runs for everyone who walks */
function cellsSeen(eye, n, x, y, range, team) {
  eye.count = 0;
  const add = c => {
    if (eye.count === eye.cells.length) {
      const more = new Int32Array(eye.cells.length * 2);
      more.set(eye.cells);
      eye.cells = more;
    }
    eye.cells[eye.count++] = c;
  };
  const cx = Math.floor((x - n.ox) / n.D);
  const cy = Math.floor((y - n.oy) / n.D);
  const R = Math.round(range / n.D);
  const W = n.W;
  const H = n.H;
  const c0 = cy * W + cx;
  if (cx < 0 || cy < 0 || cx >= W || cy >= H) return;
  add(c0);

  const scan = (row, s0, e0, xx, xy, yx, yy) => {
    if (s0 < e0) return;
    let ns = 0;
    for (let j = row; j <= R; j++) {
      let blocked = false;
      for (let dx = -j, dy = -j; dx <= 0; dx++) {
        const X = cx + dx * xx + dy * xy;
        const Y = cy + dx * yx + dy * yy;
        const l = (dx - .5) / (dy + .5);
        const r = (dx + .5) / (dy - .5);
        if (s0 < r) continue;
        if (e0 > l) break;
        const inn = X >= 0 && Y >= 0 && X < W && Y < H;
        const c = Y * W + X;
        if (inn && dx * dx + dy * dy <= R * R) add(c);
        const wall = !inn || n.clr[c] < 1 || (n.gate[c] && n.gate[c] !== team + 1);
        if (blocked) {
          if (wall) {
            ns = r;
            continue;
          }
          blocked = false;
          s0 = ns;
        } else if (wall && j < R) {
          blocked = true;
          scan(j + 1, s0, l, xx, xy, yx, yy);
          ns = r;
        }
      }
      if (blocked) break;
    }
  };

  for (const [a, b, c, d] of [[1, 0, 0, 1], [0, 1, 1, 0], [0, -1, 1, 0], [-1, 0, 0, 1], [-1, 0, 0, -1], [0, -1, -1, 0], [0, 1, -1, 0], [1, 0, 0, -1]]) {
    scan(1, 1, 0, a, b, c, d);
  }
}

/* ---------- the match ---------- */
function World(mapSettings, opt = {}) {
  const CL = !!opt.client;
  const cache = {};
  const flip = M => {
    if (opt.flip) {
      for (const t of M.towers) t.team = 1 - t.team;
      [M.pad0, M.pad1] = [M.pad1, M.pad0];
      [M.padR0, M.padR1] = [M.padR1, M.padR0];
      [M.spawn0, M.spawn1] = [M.spawn1, M.spawn0];
      for (const g of M.gates) g.team = 1 - g.team;
      for (let i = 0; i < M.nav.gate.length; i++) if (M.nav.gate[i]) M.nav.gate[i] = 3 - M.nav.gate[i];
    }
    return M;
  };
  const M = flip(loadMap(mapSettings, cache));

  let n = M.nav;
  const rules = Object.assign({}, RULES, { gold: Object.assign({}, RULES.gold, opt.gold) });
  const num = fresh();
  const { MINION, MONSTER, BUILDING, CHAMPS, ITEMS, CAMP, BLINK, RUSH, SPELLS, TRINKET, SIGHTS } = num;
  num.rules = rules;
  if (M.arena) Object.assign(rules, { respawn: 2, respawnLv: 0 });
  if (M.duel) Object.assign(rules, { respawn: 2.5, respawnLv: 0, xp: 0 }); // rounds: see round()

  const w = { map: M, rules, t: 0, units: [], champs: [], shots: [], zones: [], coins: [], camps: [], events: [], over: null, wave: 0, nextWave: rules.firstWave, team: [{ dragons: 0, baron: 0, towers: 0, kills: 0 }, { dragons: 0, baron: 0, towers: 0, kills: 0 }], cheat: {}, bare: [false, false], opt: { waves: !M.duel, jungle: true, quick: false, towers: true, safe: false } };
  /* ---------- fog of war and brush ---------- */
  let vis = [new Uint8Array(n.W * n.H), new Uint8Array(n.W * n.H)];
  const inBush = [new Set(), new Set()];
  let lookT = 0;
  /* what a trinket shows: every spot in its circle, over walls and into brush. Only the spots, so the rest of that brush stays dark */
  let scout = [new Uint8Array(n.W * n.H), new Uint8Array(n.W * n.H)];
  const scouted = [false, false];
  w.scout = scout;
  w.vis = vis;
  w.inBush = inBush;
  w.lookN = 0;

  const sightOf = u => SIGHTS[u.kind] + (M.duel ? 1300 : 0) /* the whole room, only walls and bushes hide somebody */ + (u.kind === 'champ' && hook(u).sight ? hook(u).sight(u) : 0);
  /* the slider for the pit counts for whichever boss is in it */
  const againIn = c => (c.type === 'pit' && w.tuned['CAMP.pit.again'] != null ? CAMP.pit.again : c.def.again);
  /* What a unit sees depends only on its cell, how far it looks and the walls (n.clr, which never changes: a new map is
     a new n). Towers stand still and most others are in the same cell as last time, so the list is kept on the unit */
  function lightUp(seen, u) {
    const at = cell(n, u.x, u.y);
    const range = sightOf(u);
    const eye = (u.eye ||= { n: null, at: -1, range: 0, cells: new Int32Array(256), count: 0 });
    if (eye.n !== n || eye.at !== at || eye.range !== range) {
      eye.n = n;
      eye.at = at;
      eye.range = range;
      cellsSeen(eye, n, u.x, u.y, range, u.team);
    }
    const cells = eye.cells;

    for (let i = 0; i < eye.count; i++) seen[cells[i]] = 1;
  }
  function cellsIn(x, y, r, f) {
    const y1 = Math.min(n.H - 1, Math.floor((y + r - n.oy) / n.D));
    const x1 = Math.min(n.W - 1, Math.floor((x + r - n.ox) / n.D));
    for (let j = Math.max(0, Math.floor((y - r - n.oy) / n.D)); j <= y1; j++) {
      for (let i = Math.max(0, Math.floor((x - r - n.ox) / n.D)); i <= x1; i++) {
        if (Math.hypot(n.ox + (i + .5) * n.D - x, n.oy + (j + .5) * n.D - y) <= r) f(j * n.W + i);
      }
    }
  }
  function look() {
    if (--lookT > 0) return;
    lookT = 6;
    w.lookN++;
    for (const team of CL ? [0] : [0, 1]) {
      vis[team].fill(0);
      inBush[team].clear();
    }
    for (const team of [0, 1]) {
      if (scouted[team]) scout[team].fill(0);
      scouted[team] = false;
    }
    for (const z of w.zones) {
      if (z.k !== 'scout' || z.done || z.team > (CL ? 0 : 1)) continue;
      scouted[z.team] = true;
      cellsIn(z.x, z.y, z.r, c => (scout[z.team][c] = vis[z.team][c] = 1));
    }
    const done = [[], []];
    for (const u of w.units) {
      if (u.team > (CL ? 0 : 1) || u.dead || u.gone) continue;
      if (u.kind === 'minion') {
        if (!w.bushAt(u.x, u.y) && done[u.team].some(q => Math.abs(q.x - u.x) + Math.abs(q.y - u.y) < 170)) {
          continue;
        }
        done[u.team].push(u);
      }
      lightUp(vis[u.team], u);
      if (u.kind !== 'building') {
        const b = n.bush[cell(n, u.x, u.y)];
        if (b) inBush[u.team].add(b);
      }
    }

    if (!CL) {
      for (const c of w.camps) {
        for (const team of [0, 1]) if (vis[team][cell(n, c.x, c.y)]) c.known[team] = c.up;
      }
    }
  }
  /* steam vents: while one blows, its circle is smog. It goes by the match clock alone, so the server and every page
     agree without a message */
  function steam() {
    for (const v of M.vents) {
      const T = rules.ventEvery;
      const up = (w.t + v.at * T) % T < Math.min(rules.ventUp, T);
      if (up === v.on) continue;
      v.on = up;
      for (const c of v.cells) n.bush[c] = up ? v.id : 0;
      lookT = 0;
    }
  }

  w.bushAt = (x, y) => n.bush[cell(n, x, y)] || 0;

  w.lit = (team, x, y) => {
    const c = cell(n, x, y);
    if (c < 0 || !vis[team][c]) return false;
    const b = n.bush[c];
    return !b || scout[team][c] === 1 || inBush[team].has(b);
  };
  /* invisible: a champion whose kit says so (hid in champs.js). Nothing shows them to the other team then: no tower,
     not standing close, not the testing arena with its fog off. Bots, minions and towers go by this too */
  w.hid = u => u.kind === 'champ' && !u.dead && (u.hidT > 0 || (!!hook(u).hid && hook(u).hid(u)));
  w.body = u => u.kind === 'champ' && u.dead && !u.prop; // lies on the ground until they are back. Not the training dummy
  w.fades = u => !!hook(u).fades && hook(u).fades(u); // about to turn invisible
  /* would that team see them without Revealed? */
  const seenAnyway = (team, u) =>
    u.team === team ||
    (!w.hid(u) &&
      (u.kind === 'building' ||
        u.shownT > 0 ||
        w.cheat.map ||
        w.bare[team] ||
        team > 1 ||
        w.lit(team, u.x, u.y)));
  /* revealed, see reveal() in a kit: their team sees them anywhere, but never somebody invisible */
  w.sees = (team, u) => seenAnyway(team, u) || (u.revT > 0 && !w.hid(u));
  /* when the enemies of a team can use their ult, for a team with somebody whose kit has seesUlts (Tarot's passive), dead or alive. By id:
     whole seconds left, 0 when it is ready, -1 when it is not learned yet. Null for everybody else, who must never be told */
  w.ults = team => w.champs.some(c => c.team === team && !c.dummy && hook(c).seesUlts)
    ? Object.fromEntries(w.champs.filter(c => c.team !== team && !c.dummy).map(c => [c.id, c.rank.r > 0 ? Math.ceil(Math.max(0, c.cd.r)) : -1]))
    : null;
  /* the only thing a client should ever be sent */
  w.view = team => ({
    units: w.units.filter(u => w.sees(team, u)),
    shots: w.shots.filter(s => s.team === team || w.cheat.map || w.bare[team] || w.lit(team, s.x, s.y)),
    zones: w.zones.filter(
      z =>
        z.team === team || w.cheat.map || w.bare[team] || w.lit(team, z.x, z.y) || z.all || (z.by && w.sees(team, z.by)) ||
        (z.spots && z.spots.some(q => w.lit(team, q.x, q.y))) // a long wall: any part of it
    )
  });

  if (CL) {
    w.client = true;
    w.rshots = [];
    w.sees = () => true;
    w.view = () => ({ units: w.units, shots: w.shots.concat(w.rshots), zones: w.zones });
  }

  let ids = 1;
  let sink = null;
  const later = [];
  const emit = (k, d) => (sink || w.events).push(Object.assign({ k }, d));
  const inbox = [];

  const unit = o => {
    const u = Object.assign(
      {
        id: ids++,
        hp: o.max,
        fx: o.team === 1 ? -1 : 1,
        fy: 0,
        px: o.x,
        py: o.y,
        atk: 0,
        wind: null,
        tgt: null,
        hit: 9,
        slow: 0,
        slowBy: 0,
        slows: null,
        stun: 0,
        root: 0,
        knock: null,
        burn: null,
        armor: 0,
        mr: 0,
        shield: 0,
        shields: [],
        dead: false
      },
      o
    );
    w.units.push(u);
    return u;
  };

  const foes = (a, b) => a.team !== b.team && !b.dead && !b.gone && !(b.statue > 0) && !(b.rise > 0);
  const reach = (a, b, r) => dist(a, b) <= r + a.r + b.r;
  const around = (x, y, r, team, f) => {
    for (const u of w.units) {
      if (
        u.team !== team &&
        !u.dead &&
        !u.gone &&
        !(u.kind === 'building') &&
        Math.hypot(u.x - x, u.y - y) <= r + u.r
      ) {
        f(u);
      }
    }
  };

  function build() {
    for (const t of M.towers) {
      const b = BUILDING[t.guard ? 'guard' : t.kind];
      const u = unit({
        kind: 'building',
        type: t.kind,
        name: b.name,
        team: t.team,
        x: t.x,
        y: t.y,
        r: b.r,
        max: b.hp,
        ad: b.ad,
        range: b.range,
        as: b.as,
        armor: 40,
        mr: 40,
        lane: t.lane,
        out: t.out,
        guard: !!t.guard,
        b,
        heat: 0,
        back: 0
      });
      stamp(n, u, 1);
    }
  }

  const pitch = () => {
    w.camps = M.camps.map(c => ({
      type: c.type,
      def: CAMP[c.type],
      x: c.x,
      y: c.y,
      r: c.r,
      next: CAMP[c.type].first,
      alive: [],
      up: false,
      count: 0,
      known: [false, false]
    }));
  };
  build();
  pitch();

  const blds = team => w.units.filter(u => u.kind === 'building' && u.team === team);
  /* a lane falls from the outside in, then either lane's inhibitor opens the nexus towers, then the nexus */
  w.open = b => {
    if (b.dead || b.gone) return false;
    const all = blds(b.team);
    if (b.type === 'nexus') {
      if (all.some(u => u.guard)) return !all.some(u => u.guard && !u.gone);
      // a map without nexus towers: an inhibitor tower has to be down
      return !all.some(u => u.type === 'inhib') || all.some(u => u.type === 'inhib' && u.gone);
    }
    if (b.guard) {
      return all.some(u => u.type === 'inhib' && u.gone) || !all.some(u => u.type === 'inhib');
    }
    return !all.some(
      u => u !== b && !u.gone && !u.guard && u.type === 'tower' && u.lane === b.lane && u.out > b.out + 50
    );
  };
  const inhibDown = (team, lane) => blds(team).some(u => u.type === 'inhib' && u.lane === lane && u.gone);

  /* ---------- champions ---------- */
  w.join = (pid, team, key, o = {}) => {
    const c = CHAMPS[key];
    const pad = M['pad' + team];
    const u = unit({
      kind: 'champ',
      key,
      def: c,
      name: o.name || c.name,
      pid,
      team,
      x: pad.x,
      y: pad.y,
      r: c.body,
      max: c.hp,
      range: c.range,
      level: 1,
      xp: 0,
      pts: c.bare ? 0 : 1,
      rank: { q: 0, w: 0, e: 0, r: 0 },
      cd: { q: 0, w: 0, e: 0, r: 0, d: 0, f: 0, t: 0 },
      spells: (([d, f]) => ({ d, f }))(pickSpells(o.spells)),
      chroma: o.chroma || 0, // Rook's weapon and coat, chromas.js
      gold: rules.startGold,
      items: [],
      packs: {},
      eff: {},
      icd: {},
      order: null,
      path: null,
      dash: null,
      cast: null,
      buf: null,
      sbuf: null,
      buffs: {},
      idle: 0,
      streak: 0,
      bty: 0,
      farm: 0,
      cxp: 0,
      force: 0,
      forceT: 0,
      qT: 0,
      qG: 0,
      st: 0,
      stT: 0,
      lx: 0,
      ly: 0,
      inv: 0,
      marks: null,
      sz: 1,
      dummy: !!o.dummy,
      score: { kills: 0, deaths: 0, assists: 0, dmg: 0, taken: 0, healed: 0, caught: 0, missed: 0, minions: 0, monsters: 0, earned: 0 },
      lastLand: 0,
      respawn: 0
    });
    w.champs.push(u);
    refresh(u);
    u.hp = u.max;
    u.mana = u.manaMax;
    guarded(u);
    return u;
  };

  const hook = u => KIT[u.key] || {};
  w.hook = hook;
  /* extra rules a champion brings along, see champs.js */
  const longer = (w.longer = u => (u.longT > 0 && u.eff.longshot ? u.eff.longshot.more : 0)); // Longshot, an item
  w.reach = u => (hook(u).reach ? hook(u).reach(u) : u.def.range);
  /* how far u can hit t with a basic attack: his range, and what his kit adds for that one target (stretch, see Gimbal).
     Everything that asks 'can he attack them from here' asks this */
  const rangeTo = (w.rangeTo = (u, t) => u.range + longer(u) + (hook(u).stretch ? hook(u).stretch(u, t) : 0));
  /* what ends when somebody dies, or when a new round starts */
  const clean = () => ({ order: null, path: null, dash: null, cast: null, buf: null, sbuf: null, wind: null, recall: 0, halt: 0, shield: 0, shields: [], stun: 0, slow: 0, slows: null, dull: 0, dulls: null, burns: null, zips: null, root: 0, charm: null, rest: 0, knock: null, burn: null, force: 0, st: 0, stT: 0, inv: 0, hg: 0, wetT: 0, revT: 0, ghT: 0, snQ: null, snE: null, fool: 0, marks: null, hardN: 0, hardT: 0, barbT: 0, aftT: 0, recT: 0, longT: 0, insT: 0, rise: 0, venT: 0, bliT: 0, surN: 0, surT: 0, ward: 0, wardT: 0, debt: null, poison: null, hidT: 0, rend: null, erode: null, statue: 0, walked: 0, potH: 0, potM: 0, bond: null, beats: null, tally: null, weakT: 0, boldT: 0, ign: null, cutT: 0, tenT: 0, pep: 0, pepOver: null });
  function refresh(u) {
    const c = u.def;
    const L = u.level - 1;
    const s = k => u.items.reduce((a, i) => a + (ITEMS[i][k] || 0), 0);
    const old = u.max;
    const tm = w.team[u.team];

    /* the passives and actives they own, by name. Of two with the same one the stronger counts, by its first number */
    u.eff = {};
    for (const i of u.items) {
      for (const x in EXTRAS) {
        const q = ITEMS[i][x];
        const first = Object.keys(EXTRAS[x].p)[0];
        if (q && !(u.eff[x] && u.eff[x][first] > q[first])) u.eff[x] = Object.assign({ item: i }, q);
      }
    }

    u.max = Math.round(c.hp + c.hpG * L + s('hp'));
    if (old && u.max !== old) u.hp = clamp(u.hp + Math.max(0, u.max - old), 1, u.max);
    if (u.prop) u.max = 5000;
    if (u.dead) u.hp = 0;

    /* mana grows with the pool like health does, and never shrinks below nothing */
    const pool = u.manaMax || 0;
    u.manaMax = Math.round(c.mana + c.manaG * L + s('mana'));
    u.mana = clamp((u.mana || 0) + Math.max(0, u.manaMax - pool), 0, u.manaMax);

    u.ad = Math.round(
      (c.ad + c.adG * L + s('ad') + (u.buffs.baron ? 40 : 0)) * (1 + (rules.dragonPow / 100) * tm.dragons)
    );
    if (u.eff.hone) u.ad = Math.round(u.ad + (Math.max(0, u.ad - c.ad - c.adG * L) * u.eff.hone.up) / 100);
    if (u.eff.might) u.ad = Math.round(u.ad * (1 + u.eff.might.up / 100)); // all of it, after Hone
    u.ap = Math.round((c.ap + s('ap') + (u.buffs.baron ? 40 : 0)) * (1 + (rules.dragonPow / 100) * tm.dragons));
    if (u.eff.amplify) u.ap = Math.round(u.ap * (1 + u.eff.amplify.up / 100));
    /* bonus armor and magic resist: what comes from items, more of it at full stacks of Harden */
    const hard = u.eff.harden && u.hardN >= u.eff.harden.max ? 1 + u.eff.harden.up / 100 : 1;
    u.arB = s('armor') * hard;
    u.mrB = s('mr') * hard;
    /* stacks of Rend and Erode on them take a share of all of it, for everybody who hits them */
    const worn = q => (q ? 1 - Math.min(100, q.n * q.by) / 100 : 1);
    u.armor = (c.armor + c.arG * L + u.arB) * worn(u.rend);
    u.mr = (c.mr + c.mrG * L + u.mrB) * worn(u.erode);
    u.adB = u.ad - c.ad - c.adG * L; // everything above their own damage at this level
    u.asUp = 1 + (c.asG * L) / 100 + s('as') / 100;
    u.as = Math.min(2.5, c.as * u.asUp);
    u.haste = s('haste') + (u.buffs.flow ? 15 : 0);
    u.steal = s('steal');
    u.regen = s('regen');
    u.hreg = s('hreg');
    u.mreg = s('mreg');
    u.breg = s('breg');
    u.ten = Math.min(rules.tenMax, s('ten'));
    u.fpen = c.fpen + s('fpen');
    u.fmpen = c.fmpen + s('fmpen');
    u.pen = Math.min(100, s('pen'));
    u.mpen = Math.min(100, c.mpen + s('mpen'));
    u.hsp = (c.hsp + s('hsp')) * (u.eff.bloom ? 1 + u.eff.bloom.up / 100 : 1);
    u.crit = Math.min(100, s('crit'));
    u.msp = s('msp');
    const fast = ['brisk', 'chase', 'glide'].reduce((a, k) => a + (u.buffs[k] > 0 && u.eff[k] ? u.eff[k].ms : 0), 0);
    u.ms = ((c.ms + s('ms') + fast) * (1 + u.msp / 100) * rules.move) / 100;
    u.power = 1 + (rules.dragonPow / 100) * tm.dragons;
  }
  w.refresh = refresh;
  /* attacks per second right now, including what builds up in a fight */
  const rate = u =>
    Math.min(
      (hook(u).cap && hook(u).cap(u)) || 2.5, // cap in a kit: more than that for a while, like Crow's pistol
      (hook(u).rate ? hook(u).rate(u) : u.as) * (u.dull > 0 ? 1 - u.dullBy : 1) * (1 + (u.pep > 0 ? u.pepBy : 0) + (u.insT > 0 ? u.insBy : 0))
    );
  /* dull: attacks slowed by dullBy for that many seconds. pep: faster by pepBy, from an ally's ability. insT: the same
     from an ally's item (Inspire) */
  w.rate = rate;
  /* health a second, away from the fountain */
  const regrow = u =>
    ((((u.def.regen + u.level * .5) * (1 + u.hreg / 100) + (u.buffs.flow ? 8 : 0)) / 2 + u.regen + (isOn(u, 'rested') ? (u.max * u.eff.rested.by) / 100 : 0)) *
      (u.eff.lush ? 1 + u.eff.lush.up / 100 : 1) *
      rules.regen) /
    100;
  /* and what a health potion adds to it. potH: seconds left of it, potHn: health a second, potM and potMn the same for mana */
  const sip = u => (u.potH > 0 ? u.potHn * (u.eff.lush ? 1 + u.eff.lush.up / 100 : 1) : 0);
  w.heals = u => regrow(u) + sip(u);
  /* whether the item with this extra is going right now: u.tally, see wear() */
  const isOn = (u, x) => !!(u.eff[x] && u.tally && u.tally[u.eff[x].item] && u.tally[u.eff[x].item].on);
  /* mana a second, away from the fountain */
  const refill = u => (((u.def.mreg + u.def.mregG * (u.level - 1)) * (1 + (u.breg || 0) / 100) + (u.mreg || 0)) * rules.mregen) / 100;
  w.manaBack = u => refill(u) + (u.potM > 0 ? u.potMn : 0);
  // the little boxes over the ability bar: { a: ability or 'passive', n: stacks, t: time left, of: out of }
  w.tags = u => (hook(u).tags ? hook(u).tags(u) : []).filter(Boolean);
  w.again = (u, k) => (hook(u).again ? hook(u).again(u, k) || 0 : 0);
  w.state = (u, k) => ((k === 'r' && u.cast && u.cast.big) || (hook(u).lit && hook(u).lit(u, k)) ? { on: true } : {});
  w.need = (u, k) => (hook(u).need ? hook(u).need(u, k) : ''); // why an ability cannot be used yet, or nothing
  // how long until the next press of the same ability
  w.gap = (u, k) => (w.again(u, k) > 0 && hook(u).gap ? Math.max(0, hook(u).gap(u, k) || 0) : 0);
  w.note = u => (hook(u).note ? hook(u).note(u) : '');

  /* how much slower they are, 0 to 1: only the strongest counts. A charm and a fear are slows like any other here */
  w.slowed = u => u.slowBy * (u.eff && u.eff.surefoot ? 1 - u.eff.surefoot.by / 100 : 1); // what the slow on them really does
  const drag = u =>
    Math.max(
      u.slow > 0 ? w.slowed(u) : 0,
      u.charm ? (u.charm.fear ? 1 - u.charm.fear : 1 - (u.charm.pace ?? 100 - rules.charmSlow) / 100) : 0
    );
  const speed = u => {
    let v = u.ms;
    if (u.kind === 'champ') {
      v *=
        1 +
        (u.buffs.rush ? RUSH.up : 0) +
        (u.buffs.zip ? (u.zipBy || 0) / 100 : 0);
      v *= 1 + fleet(u); // the fountain itself makes nobody faster
      if (hook(u).speed) v = hook(u).speed(u, v);
    }
    v *= 1 - drag(u);
    /* very fast is slowed down a bit, unless an ability says otherwise: uncapped(u) in a kit */
    if (u.kind === 'champ' && !(u.root > 0) && hook(u).uncapped && hook(u).uncapped(u)) return v;
    // where that starts grows with the slider for everyone's move speed, or the fastest would gain less from it than the others
    const k = u.kind === 'champ' ? rules.move / 100 : 1;
    return u.root > 0 ? 0 : v > 490 * k ? v * .5 + 230 * k : v > 415 * k ? v * .8 + 83 * k : v;
  };

  w.speed = speed;
  /* homeguard: a burst of speed on the way out, at the start of a match and after every respawn. u.hg is how long it still lasts. It waits
     while they stand in the fountain, then fades evenly. Any damage they deal or take ends it (damage()). Going home does not give it */
  const fleet = u => (u.hg > 0 && rules.hgT > 0 ? (rules.hgUp / 100) * Math.min(1, u.hg / rules.hgT) : 0);
  const guarded = u => (u.hg = M.arena || M.duel || u.dummy ? 0 : rules.hgT);
  const unguard = u => {
    if (u.atPad && u.hg >= rules.hgT) return;
    /* whoever left the fountain without walking (a teleport, a tool) does not take it along */
    if (u.hg >= rules.hgT && dist(u, M['pad' + u.team]) > (M['padR' + u.team] || 620) + 600) u.hg = 0;
    u.hg = Math.max(0, u.hg - TICK);
  };
  const cdOf = (d, k) => (d.cd2 && d.cd2[k] && (d.kit.vKind === 2 || d.kit[k + 'Kind'] === 2) ? d.cd2 : d.cd)[k]; // a second kit can have its own cooldowns (Ike), and so can one ability (Crow's Q)
  const cool = (u, k) =>
    w.cheat.cd || u.free
      ? .3
      : ((((((hook(u).cds && hook(u).cds(u, k)) || at(cdOf(u.def, k), u.rank[k])) * 100) / (100 + u.haste)) * rules.cool) / 100) *
        (u.def.cdx ? u.def.cdx[k] / 100 : 1);
  /* the mana an ability costs at their rank. Nothing while cooldowns are turned off, and nothing for pressing a key again */
  w.cost = (u, k) => {
    const c = u.def.cost[k];
    if (!c || w.cheat.cd || u.free) return 0;
    return Math.round(((c[0] + c[1] * (Math.max(1, u.rank[k]) - 1)) * rules.cost) / 100);
  };
  w.short = (u, k) => !(w.again(u, k) > 0) && u.mana < w.cost(u, k); // not enough mana for it right now
  const spellCd = s => (s === 'blink' ? BLINK.cd : s === 'rush' ? RUSH.cd : SPELLS[s].cd);
  w.cool = (u, k) => (k === 't' ? (u.free ? 1 : TRINKET.cd) : k === 'd' || k === 'f' ? (u.free ? 1 : spellCd(u.spells[k])) : u.rank[k] ? cool(u, k) : 1);

  /* farm: it came from minions or monsters, which counts for bounties */
  function give(u, g, farm) {
    if (CL) return;
    u.gold += g;
    u.score.earned += g;
    if (!farm || u.dummy) return;
    u.farm += g;
    if (u.bty < 0) u.bty = Math.min(0, u.bty + (g * rules.bountyFarm) / 100);
  }

  /* ---------- bounties: u.bty goes up with every kill and down with every death in a row. A lead in minion and jungle gold over
     the average enemy counts on top. What is left after the free part, in steps of 50, is paid to whoever ends it ---------- */
  const farmLead = u => {
    const foes = w.champs.filter(c => c.team !== u.team && !c.dummy);
    return foes.length ? Math.max(0, u.farm - foes.reduce((a, c) => a + c.farm, 0) / foes.length) : 0;
  };
  const onHead = u => (u.dummy ? 0 : Math.max(0, u.bty) + (farmLead(u) * rules.bountyFarm) / 100 - rules.bountyFree);
  w.bounty = u => {
    const g = Math.floor(Math.min(rules.bountyMax, onHead(u)) / 50 + 1e-6) * 50;
    return g < 100 ? 0 : g; // less is not worth hunting
  };
  /* what the kill itself pays: less for somebody who keeps dying, the first death is free */
  w.killGold = u => Math.min(rules.bounty, Math.max(rules.bountyMin, rules.bounty + Math.min(0, u.bty + rules.bountyLow)));

  /* somebody died to a champion: their bounty is gone, and what was over the most stays for their next life */
  function headOff(t, paid) {
    if (t.dummy) return;
    if (paid) {
      t.bty = onHead(t) > rules.bountyMax ? onHead(t) - rules.bountyMax + rules.bountyFree : 0;
      t.farm -= farmLead(t);
    } else t.bty = Math.max(rules.bountyMin - rules.bounty - rules.bountyLow, Math.min(t.bty, 0) - rules.bountyLow); // no lower than the least a kill pays, so one good kill is felt
  }

  /* ---------- catching up: % more experience for whoever is behind the average level of everybody else in the match ---------- */
  const levelOf = u => u.level + (u.level < 18 ? u.xp / xpFor(u.level) : 0);
  w.catchUp = u => {
    if (u.dummy || u.level >= 18) return 0;
    const all = w.champs.filter(c => c !== u && !c.dummy && !c.lock);
    if (!all.length) return 0;
    const gap = all.reduce((a, c) => a + levelOf(c), 0) / all.length - levelOf(u);
    return clamp((gap - rules.catchFrom) * rules.catchUp, 0, rules.catchMax);
  };
  /* experience from playing. Tools and bots that are set to a level use learn() */
  const earn = (u, x) => learn(u, x * (1 + w.catchUp(u) / 100));

  // what somebody's kit pays them on top of a last hit or a kill
  const extra = (u, t) => (!CL && hook(u).extra ? hook(u).extra(u, t) : 0);

  function learn(u, x) {
    if (CL || u.level >= 18 || u.lock) return;
    u.xp += (x * rules.xp) / 100;
    while (u.level < 18 && u.xp >= xpFor(u.level)) {
      u.xp -= xpFor(u.level);
      u.level++;
      if (!u.def.bare) u.pts++;
      refresh(u);
      if (!u.dead) insight(u);
      emit('level', { u });
    }
  }
  /* up to a level at once, for tools and bots. Not through rules.xp: with Experience at 0% nobody would ever get there */
  function raise(u, to) {
    const xp = rules.xp;
    rules.xp = 100;
    while (u.level < to) {
      const was = u.level;
      learn(u, xpFor(was) - u.xp);
      if (u.level === was) break; // locked
    }
    rules.xp = xp;
  }
  const canRank = (u, k) =>
    !u.def.bare &&
    u.pts > 0 &&
    u.rank[k] < maxRank(k) &&
    (k === 'r' ? u.level >= [6, 11, 16][u.rank.r] : u.rank[k] < Math.ceil(u.level / 2));
  w.canRank = canRank;
  /* the ability the game suggests for the next point, or nothing: the big one whenever it opens, each of the others once, then
     they are filled up one after the other. The order is LEARN in champs.js. The bar shows it, and bots follow it */
  w.advise = u => {
    const f = [...(u.def.learn || 'qwe')];
    return canRank(u, 'r') ? 'r' : f.find(k => !u.rank[k] && canRank(u, k)) || f.find(k => canRank(u, k));
  };

  /* ---------- damage and dying ---------- */
  /* Damage is physical, which armor stops, or magic, which magic resist stops. Everything is physical, except the abilities of a
     champion with magic: 1 in champs.js. One hit can say so itself: { magic: 1 } or { magic: 0 }. { pure: 1 } ignores both */
  const isMagic = (src, o) => !!(o.magic ?? (o.spell && !o.item && src && src.def && src.def.magic));
  /* what is left of the target's armor or magic resist, in this order: flat pen, then pen in %. Never below 0 */
  const stops = (src, t, magic) => {
    const has = magic ? t.mr : t.armor;
    const flat = (src && (magic ? src.fmpen : src.fpen)) || 0;
    const share = (src && (magic ? src.mpen : src.pen)) || 0;
    return Math.max(0, has - flat) * (1 - share / 100);
  };
  /* how much of their life steal a hit gives, 0 to 1: all of it for a basic attack, nothing for an ability unless the champion's
     block lists it in steals and the hit names it: { steal: 'q' } */
  const stealOf = (src, o) => (o.basic || o.leech ? 1 : o.steal && src.def.steals ? (src.def.steals[o.steal] || 0) / 100 : 0);
  /* a heal or shield of this size, cast by that champion: their heal and shield power makes it bigger */
  const boon = (by, v) => v * (1 + ((by && by.hsp) || 0) / 100);
  /* for the recap: v is health given back, or damage a shield stopped. Helping somebody else also counts for an assist */
  const helped = (by, t, v) => {
    if (CL || !(v > 0) || !by || !by.score || t.kind !== 'champ') return;
    by.score.healed += v;
    if (by !== t) (t.helpedBy = t.helpedBy || new Map()).set(by, w.t);
  };
  /* health from a heal, not from regen: what is too much becomes a shield with Overflow */
  const gain = (t, v, by = t) => {
    const over = t.hp + v - t.max;
    const was = t.hp;
    t.hp = Math.min(t.max, t.hp + v);
    helped(by, t, t.hp - was);
    const X = t.eff && t.eff.brim;
    if (CL || !X || !(over > 0)) return;
    let q = t.shields.find(q => q.brim);
    if (!q) t.shields.push((q = { n: 0, own: 0, magic: 0, brim: 1 }));
    q.n = Math.max(q.n, Math.min(X.n + X.lv * (t.level - 1), q.n + over * (t.poison ? 1 - t.poison.by : 1)));
    q.left = X.dur;
    sumShield(t);
  };
  /* by did something good to t: a heal, a shield or a buff. For items that wait for that. The kits call it through shield(), heal(), zip()
     and so on */
  const aid = (w.aid = (by, t) => {
    const X = !CL && by && by !== t && by.team === t.team && t.kind === 'champ' && !t.dead && by.eff && by.eff.inspire;
    if (!X) return;
    t.insBy = t.insT > 0 ? Math.max(t.insBy, X.by / 100) : X.by / 100;
    t.insT = X.dur;
  });
  /* heals t by v. by: who casts it, for their heal and shield power */
  const mend = (t, v, by = t) => {
    if (CL || t.dead) return;
    aid(by, t);
    v = boon(by, v) * takes(t);
    const was = t.hp;
    gain(t, v, by);
    if (t.hp - was >= 3) emit('mend', { u: t, n: t.hp - was });
  };
  /* how much of a heal reaches them, 1 is all of it. Every heal goes through this */
  const cutOf = t => (t.cutT > 0 ? 1 - t.cutBy / 100 : 1);
  const takes = t => cutOf(t) * (t.eff && t.eff.lush ? 1 + t.eff.lush.up / 100 : 1);
  /* less healing by % for s seconds. Two never add up: the stronger one counts */
  const cutHeal = (t, by, s) => {
    if (t.cutT > 0 && t.cutBy > by) return;
    t.cutT = t.cutT > 0 && t.cutBy === by ? Math.max(t.cutT, s) : s;
    t.cutBy = by;
  };
  /* Which use of an ability a hit comes from, for items that work once for each ability. Every use makes a new one (spell()), and what an
     ability starts, a wind up, a shot, a zone, a burn, keeps it. Without one a hit counts for the last ability they used */
  let cause = null;
  const causeOf = u => (cause && cause.u === u ? cause : (u && u.cause) || null);
  const within = (c, f) => {
    const was = cause;
    cause = c || null;
    try {
      return f();
    } finally {
      cause = was;
    }
  };
  /* A spell shield (Ward): the first thing an enemy ability does to them uses it up, and then that whole use of the ability does nothing to
     them. Asked before the damage and before every slow, stun, push and so on. c is the use of the ability, see cause above */
  const warded = (t, c = cause) => {
    if (CL || !c || t.kind !== 'champ' || c.u.team === t.team) return false;
    if (c.off && c.off.has(t)) return true;
    if (!t.ward || !t.eff.ward) return false;
    t.ward = 0;
    t.wardT = 0;
    (c.off = c.off || new Set()).add(t);
    emit('perk', { u: t, s: 'Blocked' });
    return true;
  };
  /* a basic attack, or the first hit of an ability on them. Later hits of the same ability, burns that are no ability and items are not */
  const firstHit = (src, t, o) => {
    if (!src || src.team === t.team || o.item) return false;
    if (src.kind !== 'champ') return !o.burn;
    if (o.basic) return true;
    if (!o.spell || (o.burn && !o.cause)) return false;
    const c = o.cause || causeOf(src);
    if (!c) return true;
    if (c.hit.has(t)) return false;
    c.hit.add(t);
    return true;
  };
  /* ---------- what killed them, for the death screen (public/death.js) ----------
     Everybody keeps the last hits and everything that held them back in t.log, on the server only. When they die, grave() makes one list of it:
     who did what, with which ability, how much of it reached them and how long it held them. Where something comes from is worked out in from():
     the ability that is running (cause), or what told(u, a, f) says while f runs, for what belongs to no ability. a is a key, 'passive', 'a' for a
     basic attack, 'ember', 'spell.ignite' or an item. A hit or a burn can say so itself: { from: 'passive' } */
  const GRAVE = { gap: 8, most: 20, keep: 30 }; // a fight ends after this long without anything, at most this long is shown, and kept
  const HELD = ['stun', 'up', 'charm', 'fear', 'push']; // these take the controls away
  let teller = null;
  const told = (u, a, f) => {
    const was = teller;
    teller = { u, a };
    try {
      return f();
    } finally {
      teller = was;
    }
  };
  const from = (src, o = {}) => {
    if (o.from) return o.from;
    const c = o.cause || cause;
    if (c && c.k && c.u === src) return c.k;
    if (teller && teller.u === src) return teller.a;
    if (o.spell && !o.item) return (src && src.cause && src.cause.k) || 'passive';
    return 'a';
  };
  const logged = (t, q) => {
    const l = t.log || (t.log = []);
    while (l.length && (w.t - l[0].t > GRAVE.keep || l.length > 600)) l.shift();
    l.push(q);
  };
  /* who it was, kept as they are now: minions and towers can be gone by the time it is read */
  const faceOf = u =>
    !u
      ? { k: 'none' }
      : u.kind === 'champ'
        ? { k: 'champ', id: u.id, key: u.key, nm: u.name, lv: u.level }
        : { k: u.kind, ty: u.type, nm: u.name || '' };
  /* d reached their health of hp, shield is what shields took of it, less what armor or magic resist did */
  const hitLog = (src, t, o, d, hp, shield, less, magic, crit) => {
    if (d > 0 || shield > 0) logged(t, { t: w.t, u: src, a: from(src, o), d, hp, shield, less, ty: o.pure ? 2 : magic ? 1 : 0, crit });
  };
  /* k is a line in STATES in target.js, or push. s seconds from now, or from `late` seconds on. by: how strong, 0 to 1. The same again from the same
     ability makes the one that runs longer: an oil puddle slows many times a second */
  const ccLog = (t, k, s, by = 0, late = 0, who = null) => {
    if (CL || t.kind !== 'champ' || !(s > 0)) return;
    const src = who || (cause && cause.u) || (teller && teller.u) || null;
    if (src && src.team === t.team) return; // their own, like the slow while they aim
    const a = from(src);
    const at = w.t + late;
    const l = t.log || [];
    for (let i = l.length - 1; i >= 0; i--) {
      const q = l[i];
      if (q.k !== k || q.u !== src || q.a !== a || q.end < at - .05) continue;
      q.end = Math.max(q.end, at + s);
      q.by = Math.max(q.by, by);
      return;
    }
    logged(t, { t: at, end: at + s, k, u: src, a, by });
  };
  /* something ended early: cleansed, or a wall stopped the push */
  const ccOver = (t, kinds) => {
    for (const q of t.log || []) if (q.k && q.end > w.t && (!kinds || kinds.includes(q.k))) q.end = Math.max(q.t, w.t);
  };
  function grave(t, by) {
    const all = (t.log || []).slice().sort((a, b) => a.t - b.t);
    t.log = null;
    const end = w.t;
    let t0 = end;
    let i = all.length;
    while (i > 0) {
      const q = all[i - 1];
      const last = q.k ? Math.min(end, q.end) : q.t;
      if (t0 - last > GRAVE.gap || end - q.t > GRAVE.most) break;
      t0 = Math.min(t0, q.t);
      i--;
    }
    const n2 = v => Math.round(v * 100) / 100;
    const who = [];
    const spot = q => {
      const f = faceOf(q.u);
      const id = f.k === 'champ' ? 'c' + f.id : f.k === 'monster' ? 'm' + f.ty : f.k;
      let W = who.find(o => o.id === id);
      if (!W) who.push((W = { ...f, id, rows: [] }));
      let r = W.rows.findIndex(o => o.a === q.a);
      if (r < 0) r = W.rows.push({ a: q.a, n: 0, d: [0, 0, 0], shield: 0, less: 0, crit: 0, cc: [] }) - 1;
      return [who.indexOf(W), r];
    };
    const hits = [];
    const cc = [];
    let hp0 = null;
    for (const q of all.slice(i)) {
      const at = Math.max(0, end - q.t);
      if (q.k) {
        const s = Math.min(end, q.end) - q.t;
        if (!(s > .02)) continue;
        const [W, r] = spot(q);
        const R = who[W].rows[r];
        const c = R.cc.find(o => o.k === q.k);
        if (c) Object.assign(c, { s: n2(c.s + s), by: Math.max(c.by, n2(q.by)), n: c.n + 1 });
        else R.cc.push({ k: q.k, s: n2(s), by: n2(q.by), n: 1 });
        cc.push([q.k, n2(at), n2(at - s), W, r]);
        continue;
      }
      const [W, r] = spot(q);
      const R = who[W].rows[r];
      R.n++;
      R.d[q.ty] += q.d;
      R.shield += q.shield;
      R.less += q.less;
      R.crit += q.crit;
      hp0 = hp0 ?? q.hp;
      hits.push([n2(at), Math.round(q.hp), Math.round(Math.max(0, q.hp - q.d)), W, r, Math.round(q.d)]);
    }
    for (const W of who) for (const R of W.rows) Object.assign(R, { d: R.d.map(Math.round), shield: Math.round(R.shield), less: Math.round(R.less) });
    /* how long they could do nothing at all: what runs side by side counts once */
    let held = 0;
    let upTo = Infinity;
    for (const [, a, b] of cc.filter(q => HELD.includes(q[0])).sort((a, b) => b[1] - a[1])) {
      const s = Math.min(a, upTo);
      if (s > b) held += s - b;
      upTo = Math.min(upTo, b);
    }
    const f = faceOf(by);
    return { by: f, span: n2(end - t0), hp: Math.round(hp0 ?? t.max), max: Math.round(t.max), held: n2(held), who, hits, cc };
  }
  function damage(src, t, raw, o = {}) {
    if (CL) return 0;
    if (t.dead || t.gone || w.over) return 0;
    if (t.inv > 0 && !(o.burn && t.fool > w.t)) { // the tarot champion's Fool lets burns go on, and says once that something missed
      if (t.fool > w.t && !t.dodged && !o.burn) {
        t.dodged = 1;
        emit('show', { u: t, s: 'dodged', v: 'none', x: t.x, y: t.y });
      }
      return 0;
    }
    if (o.spell && !o.item && !o.basic && src && src.kind === 'champ' && warded(t, o.cause || causeOf(src))) return 0;
    if (t.kind === 'building' && w.opt.safe) return 0;
    if (t.kind === 'building' && !w.open(t)) {
      if (src && src.kind === 'champ') emit('blocked', { u: src, t });
      return 0;
    }

    let stopped = 0; // by shields
    let met = 0; // what reached them, before any shield: that is damage dealt for the items of whoever did it
    let crit = 0;
    if (src && src.crit > 0 && t.kind !== 'building' && o.basic && Math.random() * 100 < src.crit) {
      crit = 1;
      raw *= (rules.crit + (src.eff.sharp ? src.eff.sharp.by : 0)) / 100;
    }
    if (o.more) raw += o.more; // comes on top in the same hit, and never crits (Eon's star)
    let d = (raw * 100) / (100 + (o.pure ? 0 : stops(src, t, isMagic(src, o))));
    if (src && src.kind === 'champ' && src.power && o.spell) {
      d *= (((src.power * rules.spell) / 100) * (src.def.spx || 100)) / 100;
    }

    if (t.kind === 'champ' && hook(t).hurt) d = hook(t).hurt(t, d, o.burn ? null : src, o);
    if (src && src.weakT > 0) d *= 1 - src.weakBy / 100;
    if (src && src.boldT > 0) d *= 1 + src.boldBy;
    if (src && src.surN > 0 && src.eff.surge && o.spell && !o.item && !o.basic) d *= 1 + (src.surN * src.eff.surge.by) / 100;
    if (src && src.eff && src.eff.underdog && o.spell && !o.item && !o.basic && t.max > src.max) d *= 1 + src.eff.underdog.by / 100;
    if (src && src.eff && src.eff.toppler && o.basic && t.kind !== 'building' && t.max > src.max) d *= 1 + src.eff.toppler.by / 100;
    /* plain: a hit of a minion, a monster or a tower, which is their basic attack */
    if (t.eff && t.eff.padded && (o.basic || o.plain)) d *= 1 - t.eff.padded.by / 100;
    const less = o.pure || o.shared ? 0 : (d * stops(src, t, isMagic(src, o))) / 100; // what armor or magic resist stopped
    if (o.shared) d = raw; // the part of somebody else's damage was worked out for them already

    if (t.kind === 'champ') {
      if (d > 0 && !o.shared && !t.god && !(w.cheat.god && !t.dummy)) {
        for (const q of w.champs) {
          if (q.bond !== t || q === src || q.inv > 0 || !isBound(q)) continue;
          const part = (d * q.eff.bond.by) / 100;
          d -= part;
          damage(src, q, part, { pure: 1, item: 1, shared: 1, still: 1, burn: o.burn, from: 'bond' });
        }
      }
      if (d > 0 && t.eff.brisk && !o.pure && isMagic(src, o)) {
        const was = t.buffs.brisk > 0;
        t.buffs.brisk = t.eff.brisk.dur;
        if (!was) refresh(t);
      }
      if (t.god || (w.cheat.god && !t.dummy)) d = 0;
      t.recall = 0;
      t.hg = 0;
      t.hurtT = 0;
      const magic = !o.pure && isMagic(src, o);
      if (d > 0 && t.debt && !o.pure && !magic) {
        const part = d * t.debt.by;
        t.debt.n += part;
        t.debt.src = src;
        d -= part;
      }
      if (d > 0 && src && src.kind === 'champ' && src.team !== t.team) {
        (t.hurtBy = t.hurtBy || new Map()).set(src, w.t); // for assists
        /* before the shields, so this hit already meets smaller ones */
        if (src.venT > 0 && src.eff.venom && !o.shared) poison(t, src.eff.venom);
      }
      if (d > 0 && magic && !o.shared) d = finish(src, t, d, t.shields.reduce((a, q) => a + q.n, 0));
      /* a shield just before damage takes them too low: Bulwark against everything, Lifeline against magic */
      for (const X of [t.eff.bulwark, t.eff.lifeline]) {
        if (!X || !(d > 0) || t.icd[X.item] > 0) continue;
        const stop = t.shields.reduce((a, q) => a + (q.magic && !magic ? 0 : q.n), 0);
        if (d <= stop || t.hp + stop - d >= (t.max * X.below) / 100) continue;
        wait(t, X);
        const mag = X === t.eff.lifeline;
        guard(t, boon(t, mag ? X.n + (X.ad / 100) * Math.max(0, t.adB) : X.n + X.lv * (t.level - 1)), X.dur, 0, mag ? 1 : 0);
        emit('perk', { u: t, s: mag ? 'Magic shield' : 'Shield' });
      }
      if (d > 0 && src && src.kind === 'champ') met = d;
      const all = d;
      if (d > 0 && t.shields.length) d = absorb(t, d, src, magic);
      stopped = all - d;
      if (t.eff.trade && d > 0) t.mana = Math.min(t.manaMax, t.mana + (Math.min(d, t.hp) * t.eff.trade.mana) / 100);
    } else met = d = !o.pure && isMagic(src, o) ? finish(src, t, d, 0) : d;

    /* spare: this never takes the last bit of health */
    if (o.spare) {
      if (t.hp <= 1) return 0;
      d = Math.min(d, t.hp - 1);
    }
    /* Collect: what would leave them nearly dead kills them */
    if (d > 0 && t.kind === 'champ' && src && src.eff && src.eff.collect && !o.shared && !o.spare && t.hp > d && t.hp - d < (t.max * src.eff.collect.below) / 100) d = t.hp;
    /* for the recap: what it really took, with what shields stopped, and nothing past the last bit of health */
    if (t.kind === 'champ' && !t.dummy) {
      const real = stopped + Math.max(0, Math.min(d, t.hp));
      t.score.taken += real;
      if (src && src.kind === 'champ' && src.team !== t.team) src.score.dmg += real;
    }
    if (t.kind === 'champ') hitLog(src, t, o, d, t.hp, stopped, less, isMagic(src, o), crit);
    t.hp -= d;
    t.hit = 0;
    if (src && src.kind === 'champ') {
      src.hg = 0;
      emit('num', { t, n: d, spell: !!o.spell, by: src, crit });
      {
        const H = hook(src);
        const p = H.drain && !o.shared ? H.drain(src) : 0;
        if (p) gain(src, boon(src, (d * p) / 100) * takes(src));
        if (H.dealt && !o.shared) H.dealt(src, t, d, o);
      }
      const part = src.steal ? stealOf(src, o) : 0;
      if (part) {
        gain(src, ((d * src.steal) / 100) * part * takes(src));
      }
      t.last = src;
      /* still: damage from a passive, which is no attack of theirs, so minions and towers do not mind */
      if (t.kind === 'champ' && !o.still) {
        for (const m of w.units) {
          if (
            m.team === t.team &&
            !m.dead &&
            m.kind === 'minion' &&
            !m.home &&
            dist(m, t) < 1000 &&
            dist(m, src) - src.r < rules.sight
          ) {
            m.aggro = 2;
            m.mad = src;
            m.skip = 0;
            m.think = 0;
          }
        }
        for (const b of w.units) {
          if (
            b.kind === 'building' &&
            b.team === t.team &&
            !b.gone &&
            b.range &&
            reach(b, src, b.range) &&
            reach(b, t, b.range + 300)
          ) {
            b.tgt = src;
            b.heat = 0;
          }
        }
      }
    }

    if (t.kind === 'monster' && src) wake(t, src);
    if (t.hp > 0 && t.kind === 'champ' && t.items.length) pained(src, t, o);
    if (t.hp > 0 && o.basic && src && src.kind === 'champ' && src.items.length && t.kind !== 'building') within(null, () => landed(src, t));
    if (met > 0 && src && src.kind === 'champ' && src.items.length && !o.shared) within(null, () => dealt(src, t, raw, o));

    if (t.hp <= 0 && !t.dead && !t.gone) die(t, src);
    return d;
  }
  /* Bursts of speed with different ids add up, each with its own time. The same id again: the new one replaces the old. They are in
     u.zips, on the server only. One with fade gets weaker evenly until it ends. u.zipBy is all of them together in %, u.buffs.zip how long the last one goes on */
  const sumZips = u => {
    u.buffs.zip = Math.max(...u.zips.map(q => q.left));
    u.zipBy = u.zips.reduce((a, q) => a + q.by * (q.fade ? q.left / q.fade : 1), 0);
  };
  const boost = (u, by, s, id, fade) => {
    if (!(s > 0)) return;
    if (CL) {
      /* a guess until the server says the sum */
      u.zipBy = u.buffs.zip > 0 ? Math.max(u.zipBy || 0, by) : by;
      u.buffs.zip = Math.max(u.buffs.zip || 0, s);
      return;
    }
    u.zips = [...(u.zips || []).filter(q => q.id !== id), { id, by, left: s, fade: fade ? s : 0 }];
    sumZips(u);
  };
  const zipsOff = u => {
    for (const q of u.zips) q.left -= TICK;
    u.zips = u.zips.filter(q => q.left > 1e-6);
    if (u.zips.length) return sumZips(u);
    u.zips = null;
    u.zipBy = 0;
    delete u.buffs.zip;
  };

  /* Every shield somebody gets is its own entry in u.shields: n is what is left of it, left its seconds. They add up and never
     change each other. magic: 1 only stops magic damage. u.shield is all of them together, only for reading: the page gets nothing else. own: a shield from ward()
     in a kit, which tells the kit when damage breaks it */
  const sumShield = u => {
    u.shield = u.shields.reduce((a, q) => a + q.n, 0);
  };
  const guard = (u, v, s, own = 0, magic = 0, by = u) => {
    if (CL || u.dead || !(v > 0) || !(s > 0)) return;
    if (u.eff && u.eff.lush) v *= 1 + u.eff.lush.up / 100;
    if (u.poison) v *= 1 - u.poison.by;
    u.shields.push({ n: v, left: s, own, magic, ...(by !== u ? { by } : {}) });
    if (by !== u) (u.helpedBy = u.helpedBy || new Map()).set(by, w.t);
    sumShield(u);
  };
  /* damage goes into the shield that ends soonest, then the next. Gives back what is left for the health */
  const absorb = (t, d, src, magic) => {
    let broke = 0;
    for (const q of [...t.shields].sort((a, b) => a.left - b.left)) {
      if (q.magic && !magic) continue;
      const s = Math.min(d, q.n);
      q.n -= s;
      helped(q.by || t, t, s);
      d -= s;
      if (q.n <= 1e-6) {
        q.n = 0;
        if (q.own) broke = 1;
      }
      if (d <= 0) break;
    }
    t.shields = t.shields.filter(q => q.n > 0);
    sumShield(t);
    if (broke && hook(t).broke) hook(t).broke(t, src);
    return d;
  };

  /* Venom: shields are smaller while it lasts. Whoever did not have it yet loses that share of the ones they have */
  const poison = (t, X) => {
    if (!t.poison) {
      for (const q of t.shields) q.n *= 1 - X.by / 100;
      sumShield(t);
    }
    t.poison = { by: X.by / 100, left: X.last };
  };
  /* Finisher: the part of a magic hit that lands while they are below so much health is bigger. over: their shields, which go first */
  const finish = (src, t, d, over) => {
    const X = src && src.eff && src.eff.finisher;
    if (!X) return d;
    const line = (t.max * X.below) / 100;
    const before = t.hp > line ? t.hp - line + over : 0;
    return d <= before ? d : before + (d - before) * (1 + X.by / 100);
  };
  /* one more stack of Rend or Erode, k says which */
  const crack = (t, k, X) => {
    const q = t[k];
    if (q && q.next > 1e-6) return;
    t[k] = { n: Math.min(X.max, (q ? q.n : 0) + 1), by: X.by, left: X.dur, next: X.gap };
    refresh(t);
  };
  /* stacks and timers that other people's items put on somebody, every step */
  const cracked = u => {
    if (u.poison && (u.poison.left -= TICK) <= 1e-6) u.poison = null;
    for (const k of ['rend', 'erode']) {
      const q = u[k];
      if (!q) continue;
      q.next -= TICK;
      if ((q.left -= TICK) <= 1e-6) {
        u[k] = null;
        refresh(u);
      }
    }
  };
  /* more flat move speed for a while, from an item */
  const hurry = (u, k) => {
    const was = u.buffs[k] > 0;
    u.buffs[k] = u.eff[k].dur;
    if (!was) refresh(u);
  };

  /* ---------- items: the numbers of their passives and actives are in u.eff, cooldowns in u.icd ---------- */
  const wait = (u, X) => {
    u.icd[X.item] = w.cheat.cd || u.free ? Math.min(1, X.cd) : X.cd;
  };
  function carry(u) {
    for (const k in u.icd) if ((u.icd[k] -= TICK) <= 0) delete u.icd[k];
  }
  /* bound to an ally who is close enough to take damage for */
  const isBound = u => !!(u.bond && u.eff.bond && !u.dead && !u.bond.dead && dist(u, u.bond) <= u.eff.bond.reach);
  w.bound = isBound;
  /* true once every s seconds, for whatever k names */
  const beat = (u, k, s) => {
    const B = u.beats || (u.beats = {});
    if ((B[k] = (B[k] || 0) + TICK) < s - 1e-6) return false;
    B[k] = 0;
    return true;
  };
  const shy = t => t.kind === 'monster' && !t.camp.foe; // a camp nobody fights
  /* what items do by themselves, every step, on the server only. u.tally[item] is what its bag slot shows: n stacks, on: it is going or
     ready. It is sent to its owner */
  function wear(u) {
    if (CL) return;
    const E = u.eff;
    const X0 = u.x - (u.wornX ?? u.x);
    const Y0 = u.y - (u.wornY ?? u.y);
    u.wornX = u.x;
    u.wornY = u.y;
    if (u.bond && (!E.bond || u.bond.dead || !w.champs.includes(u.bond))) u.bond = null;
    if (u.barbT > 0) u.barbT -= TICK;
    if (u.aftT > 0) u.aftT -= TICK;
    if (u.recT > 0) u.recT -= TICK;
    if (u.hardT > 0 && ((u.hardT -= TICK) <= 1e-6 || !E.harden)) {
      u.hardT = u.hardN = 0;
      refresh(u);
    }
    if (u.venT > 0) u.venT -= TICK;
    if (u.bliT > 0) u.bliT -= TICK;
    if (u.surT > 0 && ((u.surT -= TICK) <= 1e-6 || !E.surge)) u.surT = u.surN = 0;
    /* once it is there it stays until an ability uses it up */
    if (!E.siege) u.siege = 0;
    if (u.hidT > 0) u.hidT -= TICK;
    if (!E.ward) u.ward = u.wardT = 0;
    else if (!u.ward) {
      u.wardT = (u.wardT ?? 99) + TICK;
      if (Math.min(u.wardT, u.hurtT) >= E.ward.wait) u.ward = 1;
    }
    /* what Delay held back, also when the item is sold meanwhile. Not while nothing can hurt them, or it would be gone */
    if (u.debt && (u.debt.left -= TICK) <= 1e-6 && !(u.inv > 0)) {
      const q = u.debt;
      u.debt = null;
      if (q.n > 0) damage(q.src, u, q.n * (q.half ? 1 - q.less : 1), { pure: 1, item: 1, shared: 1, still: 1, from: 'held' });
      if (u.dead) return;
    }
    /* drawn on the street (feet() in game.js) */
    u.blz = E.blaze ? E.blaze.reach : 0;
    u.nmb = E.numb ? E.numb.reach : 0;
    u.bondTo = isBound(u) ? u.bond.id : 0;
    u.tally = null;
    if (!u.items.length) return;
    const T = (u.tally = {});
    const show = (X, on, n = 0) => (T[X.item] = { n, on: !!on });

    if (E.blaze && beat(u, 'blaze', E.blaze.every)) {
      around(u.x, u.y, E.blaze.reach, u.team, t => {
        if (!shy(t)) damage(u, t, E.blaze.n + E.blaze.lv * (u.level - 1), { item: 1, magic: 1, still: 1, from: E.blaze.item });
      });
    }
    if (E.crowd && beat(u, 'crowd', E.crowd.every)) {
      let n = 0;
      around(u.x, u.y, E.crowd.reach, u.team, t => {
        if (!shy(t) && w.sees(u.team, t)) n++;
      });
      const more = u.max - u.def.hp - u.def.hpG * (u.level - 1);
      mend(u, Math.min(n, E.crowd.max) * (E.crowd.n + (E.crowd.hp / 100) * Math.max(0, more)), u);
    }
    if (E.numb) {
      for (const t of w.champs) if (t.team !== u.team && !t.dead && dist(t, u) <= E.numb.reach + t.r) told(u, E.numb.item, () => dullDown(t, E.numb.by / 100, .5));
    }
    if (E.stride) {
      const s = Math.hypot(X0, Y0);
      /* further than that in one step is no walk: a blink, a recall */
      if (s < 60 && !u.knock) u.walked = Math.min(E.stride.max * E.stride.step, (u.walked || 0) + s);
      const n = Math.floor((u.walked || 0) / E.stride.step + 1e-6);
      show(E.stride, n >= E.stride.max, n);
    }
    if (E.after) show(E.after, u.aftT > 0);
    if (E.recharge) show(E.recharge, u.recT > 0);
    if (E.longshot) show(E.longshot, u.longT > 0);
    if (E.rebirth) show(E.rebirth, !(u.icd[E.rebirth.item] > 0));
    if (E.harden) show(E.harden, u.hardN >= E.harden.max, u.hardN || 0);
    if (E.rested) show(E.rested, u.hurtT >= E.rested.wait);
    if (E.barbs) show(E.barbs, u.barbT > 0);
    if (E.bond) show(E.bond, isBound(u));
    if (E.venom) show(E.venom, u.venT > 0);
    if (E.blight) show(E.blight, u.bliT > 0);
    if (E.delay) show(E.delay, u.debt);
    if (E.surge) show(E.surge, u.surN >= E.surge.max, u.surN || 0);
    if (E.ward) show(E.ward, u.ward);
    if (E.statue) show(E.statue, u.statue > 0);
    if (E.siege) show(E.siege, u.siege);
    if (E.vanish) show(E.vanish, u.hidT > 0);
    if (E.sprint) show(E.sprint, u.zips && u.zips.some(q => q.id === 'sprint'));
    for (const k of ['chase', 'glide']) if (E[k]) show(E[k], u.buffs[k] > 0);
  }
  /* Insight: mana back for a level, a kill or an assist */
  function insight(u) {
    if (u.eff.insight) u.mana = Math.min(u.manaMax, u.mana + (u.manaMax * u.eff.insight.by) / 100);
  }
  /* somebody with items dealt damage, also when shields took all of it. raw: before armor, with the crit */
  function dealt(u, t, raw, o) {
    const E = u.eff;
    const magic = isMagic(u, o);
    const champ = t.kind === 'champ' && !t.dead;
    if (E.glide && magic && !o.pure) hurry(u, 'glide');
    if (E.chase && o.basic) hurry(u, 'chase');
    if (E.recharge && o.basic && u.recT > 0 && t.kind === 'champ') {
      u.recT = 0;
      wait(u, E.recharge);
      u.mana = Math.min(u.manaMax, u.mana + (u.manaMax * E.recharge.by) / 100);
    }
    if (champ && !o.pure) {
      if (E.scout && magic && dist(u, t) > E.scout.far && !(t.inv > 0)) t.revT = Math.max(t.revT || 0, E.scout.dur);
      if (E.rend && !magic) crack(t, 'rend', E.rend);
      if (E.erode && magic) crack(t, 'erode', E.erode);
      if (E.blight && magic && u.bliT > 0) cutHeal(t, E.blight.cut, E.blight.last);
    }
    if (E.surge && o.spell && !o.item && !o.basic && t.kind !== 'building') {
      const c = o.cause || causeOf(u);
      if (c && !c.surged) {
        c.surged = 1;
        if (u.surN >= E.surge.max) mend(u, (u.max * E.surge.heal) / 100, u);
        u.surN = Math.min(E.surge.max, (u.surN || 0) + 1);
        u.surT = E.surge.dur;
      }
    }
    /* a charge from a kill or assist, for a tower, the dragon or baron. Exactly that share: nothing stops it */
    if (E.siege && u.siege && o.basic && t.hp > 0 && ((t.kind === 'building' && t.type !== 'nexus') || (t.k && t.k.boss))) {
      u.siege = 0;
      emit('perk', { u: t, s: 'Siege' });
      damage(u, t, (t.max * E.siege.by) / 100, { item: 1, pure: 1 });
    }
    const wide = E.reap || E.cleave; // never both: Reap is the same with life steal
    if (wide && o.basic && t.kind !== 'building') {
      const part = (wide.by / 100) * (u.def.range > 300 ? wide.far / 100 : 1);
      around(t.x, t.y, wide.reach, u.team, q => {
        if (q !== t && !shy(q)) damage(u, q, raw * part, { item: 1, still: 1, from: wide.item, magic: magic ? 1 : 0, leech: E.reap ? 1 : 0 });
      });
    }
  }
  /* somebody with items was hurt */
  function pained(src, t, o) {
    const { thorns, barbs, harden } = t.eff;
    if (!thorns && !harden) return;
    const first = firstHit(src, t, o);
    if (harden) {
      if (first && (t.hardN || 0) < harden.max && (t.hardN = (t.hardN || 0) + 1) >= harden.max) refresh(t);
      if (t.hardN > 0) t.hardT = harden.dur;
    }
    if (thorns && first && src.kind !== 'building') {
      const n = thorns.n + (thorns.ar * t.arB + thorns.mr * t.mrB) / 100;
      if (barbs && t.barbT > 0 && src.kind === 'champ' && !(src.inv > 0)) cutHeal(src, barbs.cut, barbs.last);
      damage(t, src, n, { item: 1, magic: 1, still: 1, from: thorns.item });
    }
  }
  /* a basic attack of somebody with items hit something that is still alive */
  function landed(u, t) {
    const { stride, after } = u.eff;
    if (stride && u.walked >= stride.max * stride.step - 1e-6) {
      u.walked = 0;
      told(u, stride.item, () => slowDown(t, stride.slow / 100, stride.dur));
    }
    if (after && u.aftT > 0) {
      u.aftT = 0;
      wait(u, after);
      told(u, after.item, () => slowDown(t, after.slow / 100, after.dur));
    }
  }
  /* an active, from the bag slot it sits in */
  /* ends everything that holds somebody back, but not a knock up: in the air the stun goes on until they land */
  const unbind = u => {
    const free = !(u.up > 0);
    ccOver(u, free ? null : ['root', 'slow', 'dull', 'charm', 'fear']);
    const held = u.stun > 0 || u.charm;
    Object.assign(u, { stun: free ? 0 : Math.min(u.stun, u.up), root: 0, slow: 0, slows: null, dull: 0, dulls: null, charm: null });
    if (free && held && !busy(u)) next(u);
  };
  function useItem(u, c) {
    const i = u.items[c.slot];
    const x = i && Object.keys(EXTRAS).find(q => EXTRAS[q].use && ITEMS[i][q]);
    if (!x) return;
    /* its own numbers: another item in the bag can have the same active */
    const X = { item: i, ...ITEMS[i][x] };
    const N = ITEMS[i].name;
    if (u.icd[i] > 0) return emit('no', { u, s: N + ' is not ready' });

    /* a potion: one of each kind at a time. The page only starts it, the server takes it out of the bag */
    if (x === 'sip' || x === 'gulp') {
      const [left, each] = x === 'sip' ? ['potH', 'potHn'] : ['potM', 'potMn'];
      if (u[left] > 0) return emit('no', { u, s: `One ${N.toLowerCase()} at a time` });
      u[left] = X.dur;
      u[each] = X.n / Math.max(TICK, X.dur);
      if (!CL) spend(u, c.slot);
      return emit('use', { u, s: x });
    }

    /* the rules of each active */
    if (x === 'barbs' && !CL) u.barbT = X.dur;
    if (x === 'bond') {
      const at = Number.isFinite(c.x) && Number.isFinite(c.y) ? c : u;
      const t = w.champs
        .filter(q => q !== u && q.team === u.team && !q.dead && dist(q, u) <= X.reach)
        .sort((a, b) => dist(a, at) - dist(b, at))[0];
      if (!t) return emit('no', { u, s: 'No ally is close enough' });
      if (!CL) u.bond = t;
    }
    if (x === 'rally') {
      for (const q of w.champs) {
        if (q.team === u.team && !q.dead && dist(q, u) <= X.reach + q.r) {
          guard(q, boon(u, X.n + X.lv * (u.level - 1)), X.dur, 0, 0, u);
          aid(u, q);
        }
      }
    }
    if (x === 'whirl' && !CL) {
      const each = ((u.max - u.hp) * X.miss + u.ad * X.ad) / 100;
      let hit = 0;
      around(u.x, u.y, X.reach, u.team, t => {
        if (t.kind === 'champ' && !(t.inv > 0)) hit++;
        damage(u, t, X.n, { item: 1, from: X.item });
      });
      if (hit) mend(u, hit * each, u);
    }
    if (x === 'venom' && !CL) u.venT = X.dur;
    if (x === 'blight' && !CL) u.bliT = X.dur;
    if (x === 'delay' && !CL) u.debt = { left: X.dur, n: 0, by: X.by / 100, less: X.less / 100, half: false, src: null };
    if (x === 'statue') {
      if (u.leap) return emit('no', { u, s: 'Not while you are in the air' });
      stopAttack(u);
      /* the stun of one step stops everything a kit stops for a stun: charging, pouring, holding a card */
      Object.assign(u, { statue: X.dur, halt: X.dur, inv: Math.max(u.inv, X.dur), stun: TICK, fool: 0, cast: null, dash: null, knock: null, order: null, path: null, buf: null, sbuf: null, recall: 0 });
    }
    if (x === 'unshackle') unbind(u);
    if (x === 'font') {
      const at = Number.isFinite(c.x) && Number.isFinite(c.y) ? c : u;
      const far = Math.min(1, X.reach / Math.max(1, dist(u, at)));
      if (!CL)
        w.zones.push({ k: 'font', x: u.x + (at.x - u.x) * far, y: u.y + (at.y - u.y) * far, r: X.r, t: 0, d: X.delay, team: u.team, own: u, fx: u.x, fy: u.y, half: 0, tk: 0, end: z => {
          const v = X.n + X.lv * (u.level - 1) + (X.ap / 100) * u.ap;
          for (const q of w.champs) if (q.team === u.team && !q.dead && !(q.rise > 0) && dist(q, z) <= z.r + q.r) mend(q, v, u);
        } });
    }
    if (x === 'mercy') {
      const at = Number.isFinite(c.x) && Number.isFinite(c.y) ? c : u;
      const t = w.champs.filter(q => q.team === u.team && !q.dead && dist(q, at) < 200 + q.r).sort((a, b) => dist(a, at) - dist(b, at))[0];
      if (!t) return emit('no', { u, s: 'Point at an ally or at yourself' });
      if (dist(t, u) > X.reach + t.r) return emit('no', { u, s: 'Too far away' });
      if (!CL) {
        /* the spark is only to look at, the zone is the clock */
        if (t !== u) w.shots.push({ k: 'mercy', by: u, team: u.team, x: u.x, y: u.y, f: t, v: Math.max(1, dist(t, u) - t.r * .5) / Math.max(TICK, X.fly), land() {} });
        w.zones.push({ k: 'mercy', x: t.x, y: t.y, r: 1, t: 0, d: X.fly, team: u.team, own: u, fx: u.x, fy: u.y, half: 0, tk: 0, end() {
          if (t.dead) return;
          unbind(t);
          aid(u, t);
          emit('perk', { u: t, s: 'Cleansed' });
        } });
      }
    }
    if (x === 'gust') {
      for (const q of w.champs) {
        if (q.team !== u.team || q.dead || dist(q, u) > X.reach + q.r || (CL && q !== u)) continue;
        boost(q, X.by, X.dur, 'gust');
        aid(u, q);
      }
    }
    if (x === 'longshot') u.longT = X.dur;
    if (x === 'sprint') boost(u, X.by, X.dur, 'sprint');
    /* items with the same active share its cooldown */
    for (const q of u.items) if (ITEMS[q][x]) wait(u, { item: q, ...ITEMS[q][x] });
    emit('use', { u, s: x });
  }
  /* how many of a stacking item they have: they share one slot, and u.packs says how many there are */
  const count = (w.count = (u, k) => (u.items.includes(k) ? (ITEMS[k].stack ? u.packs[k] || 1 : u.items.filter(i => i === k).length) : 0));
  /* one less of what is in that slot. The slot is free again after the last one */
  function spend(u, slot) {
    const k = u.items[slot];
    const n = count(u, k);
    if (ITEMS[k].stack && n > 1) {
      u.packs = { ...u.packs, [k]: n - 1 };
      return;
    }
    u.items = u.items.filter((i, m) => m !== slot);
    if (ITEMS[k].stack) u.packs = { ...u.packs, [k]: 0 };
    refresh(u);
  }

  /* what an item would cost them right now, the bag slots of the parts it uses up (the new item takes the first one), and why
     they cannot have it. Gold and being home are not looked at */
  const PARTS = new Set(Object.values(ITEMS).flatMap(partsOf));
  w.deal = (u, k) => {
    const it = ITEMS[k];
    const uses = [];
    /* a part they own counts as it is, one they do not own counts with whatever they have of its own parts */
    const gather = i => {
      for (const q of partsOf(i)) {
        const n = u.items.findIndex((v, m) => v === q && !uses.includes(m));
        if (n >= 0) uses.push(n);
        else gather(ITEMS[q]);
      }
    };
    gather(it);
    uses.sort((a, b) => a - b);
    /* one of each, except for parts, and one pair of boots */
    const have = count(u, k);
    const own = have > 0 && !PARTS.has(k) && !it.stack;
    const many = it.stack && have >= it.stack;
    const pair = it.boots && u.items.find((i, n) => !uses.includes(n) && ITEMS[i].boots);
    return {
      cost: Math.max(0, it.cost - uses.reduce((a, n) => a + ITEMS[u.items[n]].cost, 0)),
      uses,
      pair: !!pair,
      own,
      many,
      why: own
        ? `You already have ${it.name}`
        : many
          ? `You can carry ${it.stack} of these`
        : pair
          ? `One pair of boots each. Sell ${ITEMS[pair].name} first`
          : !uses.length && u.items.length >= 6 && !(it.stack && have)
            ? 'Your six slots are full. Sell something first'
            : ''
    };
  };

  const take = (u, k, q) => {
    u.gold -= q.cost;
    if (ITEMS[k].stack) {
      const n = count(u, k);
      u.packs = { ...u.packs, [k]: n + 1 };
      if (n) return;
    }
    if (!q.uses.length) {
      u.items.push(k);
    } else {
      const [at, ...more] = q.uses;
      u.items = u.items.map((i, n) => (n === at ? k : i)).filter((i, n) => !more.includes(n));
    }
    refresh(u);
  };

  function wake(t, src) {
    const c = t.camp;
    if (c.calm > 0 || src.kind !== 'champ') return;
    if (!c.foe) emit('wake', { t });
    c.foe = src;
    c.calmT = 0;
  }

  // everyone close enough on the other side gets the xp. A minion throws them a coin of their own, a monster's gold is
  // split evenly by the whole team that killed it
  function shareOut(t, k, by) {
    const near = w.champs.filter(c => c.team !== t.team && !c.dead && !c.dummy && dist(c, t) < rules.xpRange);
    const split = near.length > 1 ? .62 : 1;
    for (const c of near) earn(c, k.xp * split);

    // wherever they are, no coin to catch
    if (t.kind === 'monster') {
      const team = by ? w.champs.filter(c => c.team === by.team && !c.dummy) : [];
      const g = k.gold / team.length;
      if (g > 0) {
        for (const c of team) {
          give(c, g, 1);
          emit('loot', { u: c, t, g, x: t.x, y: t.y, m: k.boss || k.buff ? 0 : 1, camp: k.boss ? 2 : k.buff ? 1 : 0 });
        }
      }
      return;
    }

    // coins come from minions within 1.5 times your own attack range, edge to edge
    const pay = w.champs.filter(
      c => c.team !== t.team && !c.dead && !c.dummy && dist(c, t) - c.r - t.r < rules.gold.near * c.range
    );
    // a minion you last hit pays you at once, like a kill. Coins are for the ones that die near you
    const last = t.kind === 'minion' && by ? by : null;

    if (last) {
      const g = k.gold + extra(last, t);
      give(last, g, 1);
      emit('loot', { u: last, t, g, x: t.x, y: t.y, m: 1 });
    }

    /* a shared lane, so somebody of the same team is around too: one minion pays one of them. A last hit is all there is, without one
       the coin is for whoever aimed a basic attack at it last, and nobody gets it when nobody did. So a support who leaves
       the wave alone takes nothing from the carry. Abilities claim nothing */
    if (rules.gold.claim && t.kind === 'minion' && near.length > 1) {
      if (!last && near.includes(t.claim)) toss(t.claim, t, k.gold, k);
      return;
    }
    for (const c of pay) if (c !== last) toss(c, t, k.gold * (pay.length > 1 ? .7 : 1), k);
  }
  /* Rebirth: on the ground like a dead body (u.rise, seconds left), and up again at the end of it, see champ(). Nobody gets a kill */
  function lieDown(t) {
    const X = t.eff.rebirth;
    wait(t, X);
    if (t.port) stopPort(t);
    Object.assign(t, { hp: 1, rise: X.dur, halt: X.dur, inv: X.dur, stun: TICK, statue: 0, fool: 0, order: null, path: null, dash: null, cast: null, leap: null, knock: null, buf: null, sbuf: null, wind: null, z: 0, up: 0, recall: 0, root: 0, slow: 0, slows: null, dull: 0, dulls: null, charm: null, burns: null, burn: null, ign: null, debt: null, poison: null, shield: 0, shields: [] });
    if (!walkable(n, t.x, t.y)) {
      const q = nearFree(n, t.x, t.y);
      t.x = t.px = q.x;
      t.y = t.py = q.y;
    }
    emit('felled', { u: t });
  }
  function die(t, by) {
    if (t.kind === 'champ' && hook(t).fatal && hook(t).fatal(t)) return;
    if (t.kind === 'champ' && t.eff.rebirth && !(t.icd[t.eff.rebirth.item] > 0)) return lieDown(t);

    t.hp = 0;
    t.hit = 0;
    const killer = by && by.kind === 'champ' ? by : null;

    if (t.kind === 'building') {
      t.gone = true;
      stamp(n, t, 0);
      if (t.type === 'nexus') {
        w.over = { win: 1 - t.team };
        emit('over', { team: 1 - t.team, t });
        return;
      }
      const tm = w.team[1 - t.team];
      tm.towers++;
      if (t.type === 'inhib') {
        t.back = rules.inhibDown;
      }
      for (const c of w.champs) {
        if (c.team !== t.team && !c.dummy) {
          give(c, t.b.gold * (dist(c, t) < 1600 ? 1 : .5));
          earn(c, 120);
        }
      }
      emit('fall', { t });
      return;
    }

    t.dead = true;
    for (const c of w.champs) {
      if (!c.dead && c.team !== t.team && hook(c).feast && dist(c, t) < 750) hook(c).feast(c, t);
    }
    if (t.kind === 'minion') {
      shareOut(t, t.k, killer);
      if (killer) killer.score.minions++;
      emit('die', { t });
    } else if (t.kind === 'monster') {
      const c = t.camp;
      c.alive = c.alive.filter(u => u !== t);
      shareOut(t, t.k, killer);
      if (killer) killer.score.monsters++;
      emit('die', { t });

      if (killer && t.k.buff) {
        killer.buffs[t.k.buff] = rules.buffTime;
        refresh(killer);
        emit('buff', { u: killer, b: t.k.buff });
      }

      if (t.k.boss && killer) {
        if (t.type === 'dragon') {
          w.team[killer.team].dragons++;
          for (const u of w.champs) if (u.team === killer.team) refresh(u);
        } else {
          for (const u of w.champs) {
            if (u.team === killer.team && !u.dead) {
              u.buffs.baron = rules.baronTime;
              refresh(u);
            }
          }
        }
        if (t.type === 'baron') w.team[killer.team].baron = rules.baronTime;
        emit('boss', { t, u: killer });
      }

      if (!c.alive.length) {
        c.up = false;
        c.next = againIn(c);
        c.foe = null;
        for (const q of [0, 1]) if (w.lit(q, c.x, c.y) || (killer && killer.team === q)) c.known[q] = false;
      }
    } else {
      if (!CL) emit('grave', { u: t, rc: grave(t, by) });
      t.respawn = t.dummy ? 4 : rules.respawn + t.level * rules.respawnLv;
      t.score.deaths++;
      Object.assign(t, { order: null, path: null, dash: null, cast: null, buf: null, sbuf: null, wind: null, recall: 0, halt: 0, shield: 0, shields: [], stun: 0, slow: 0, slows: null, dull: 0, dulls: null, burns: null, zips: null, root: 0, charm: null, rest: 0, knock: null, burn: null, force: 0, st: 0, stT: 0, inv: 0, wetT: 0, revT: 0, ghT: 0, snQ: null, snE: null, fool: 0, marks: null, hardN: 0, hardT: 0, barbT: 0, aftT: 0, recT: 0, longT: 0, insT: 0, rise: 0, venT: 0, bliT: 0, surN: 0, surT: 0, ward: 0, wardT: 0, debt: null, poison: null, hidT: 0, rend: null, erode: null, statue: 0, walked: 0, potH: 0, potM: 0, bond: null, beats: null, tally: null, weakT: 0, boldT: 0, ign: null, cutT: 0, tenT: 0, pep: 0, pepOver: null });
      if (t.port) stopPort(t);
      /* the body lies where they fell until they are back. Somebody who dies in the air or over a wall comes down beside it */
      if (!CL) {
        t.leap = null;
        t.z = 0;
        if (!walkable(n, t.x, t.y)) {
          const q = nearFree(n, t.x, t.y);
          t.x = t.px = q.x;
          t.y = t.py = q.y;
        }
      }
      spent(t, 'q');
      for (const k in t.buffs) delete t.buffs[k];
      refresh(t); // without what their buffs and stacks gave
      if (t.streak) {
        t.streak = 0;
      }

      t.up = 0;
      /* a kill, or an assist: hurt them in the last 10 s */
      for (const q of w.champs) {
        if (CL || q.dead || q.team === t.team || !(q === killer || (t.hurtBy && w.t - t.hurtBy.get(q) <= 10))) continue;
        if (q.debt) q.debt.half = true;
        if (q.eff.vanish) q.hidT = q.eff.vanish.dur;
        if (q.eff.siege) q.siege = 1;
        insight(q);
      }
      /* an assist on the scoreboard, also for whoever died meanwhile and for whoever healed or shielded the killer */
      if (!CL && !t.dummy) {
        const lately = (m, q) => !!m && w.t - m.get(q) <= 10;
        for (const q of w.champs) if (q !== killer && q.team !== t.team && (lately(t.hurtBy, q) || (killer && lately(killer.helpedBy, q)))) q.score.assists++;
      }
      /* a minion, tower or monster had the last hit: the bounty goes to the last enemy champion who hurt them. With nobody
         around it stays on their head */
      const hunter = killer || (t.hurtBy && [...t.hurtBy].filter(([q, at]) => q.team !== t.team && w.t - at <= 10).sort((a, b) => b[1] - a[1]).map(([q]) => q)[0]) || null;
      const prize = !CL && hunter ? w.bounty(t) : 0;
      const worth = w.killGold(t);
      if (!CL && hunter) headOff(t, prize > 0);
      t.hurtBy = t.helpedBy = null;
      if (prize && !killer) {
        give(hunter, prize);
        emit('loot', { u: hunter, t, g: prize, x: t.x, y: t.y });
      }
      if (killer) {
        killer.score.kills++;
        w.team[killer.team].kills++;
        const g = worth + prize + extra(killer, t) + (killer.eff.collect ? killer.eff.collect.gold : 0);
        give(killer, g);
        earn(killer, 100 + 20 * t.level);
        if (g) emit('loot', { u: killer, t, g, x: t.x, y: t.y });
      }
      const before = hunter ? w.bounty(hunter) : 0;
      if (!CL && hunter && !t.dummy && !hunter.dummy) hunter.bty += ((killer ? worth + prize : prize) * rules.bountyKill) / 100;
      emit('slain', { t, by, prize, to: prize ? hunter : null });
      if (!CL && hunter && !before && w.bounty(hunter)) emit('wanted', { u: hunter, g: w.bounty(hunter) });
    }
  }

  /* ---------- gold you catch: it hops from the body to a spot by your feet ---------- */
  function toss(c, t, gold, k) {
    const g = rules.gold;
    const ride = g.join > 0 && w.coins.find(o => o.own === c && !o.ride && o.fly - o.t >= g.join);
    // many at once: they all fly to the coin already in the air and land with it
    if (ride) {
      const keep = (gold * g.keep) / 100;
      give(c, keep, 1);
      ride.g += gold - keep;
      ride.big = ride.big || gold >= 50;

      const o = {
        own: c,
        x0: t.x,
        y0: t.y,
        x: ride.x,
        y: ride.y,
        t: 0,
        fly: ride.fly - ride.t,
        g: 0,
        big: ride.big,
        ride: 1
      };
      w.coins.push(o);
      emit('toss', { c: o, keep });
      return;
    }
    const s = (g.spread * Math.PI) / 180;
    const land = Math.max(w.t + g.fly, c.lastLand + g.gap);
    const run = c.moving
      ? Math.min(speed(c) * (land - w.t), c.order && c.order.k === 'move' ? dist(c, c.order) : 1e9)
      : 0; /* how far they get meanwhile */
    const a = run > 20 ? Math.atan2(c.fy, c.fx) + rr(-s, s) : Math.random() * 6.2832;
    let d = g.dist + Math.random() * g.extra + (run * g.lead) / 100;
    let q;

    for (let i = 0; i < 14; i++) {
      const b = a + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * .45;
      q = { x: c.x + Math.cos(b) * d, y: c.y + Math.sin(b) * d };
      if (walkable(n, q.x, q.y) && see(n, c, q)) break;
      if (i > 8) d *= .75;
    }

    q = nearFree(n, q.x, q.y);
    c.lastLand = land;
    const keep = (gold * g.keep) / 100;
    give(c, keep, 1);

    const o = { own: c, x0: t.x, y0: t.y, x: q.x, y: q.y, t: 0, fly: land - w.t, g: gold - keep, big: gold >= 50 };
    w.coins.push(o);
    emit('toss', { c: o, keep });
  }
  w.circle = () => rules.gold.size;
  // its gold is in the one it joined
  function coins() {
    for (const c of w.coins) {
      c.t += TICK;
      const u = c.own;
      c.inside = !u.dead && dist(u, c) <= w.circle(u);
      if (CL) {
        if (c.t > c.fly + (c.foe ? .5 : 2)) c.done = true; // an enemy's coin may end where you cannot see it
        continue;
      }
      if (c.t < c.fly) continue;
      c.done = true;
      if (c.ride) continue;

      if (c.inside) {
        const g = c.g;
        give(u, g, 1);
        u.streak++;
        u.score.caught++;
        emit('catch', { c, g, u, streak: u.streak });
      } else {
        u.streak = 0;
        u.score.missed++;
        emit('miss', { c, u });
      }
    }
    w.coins = w.coins.filter(c => !c.done);
  }

  /* ---------- moving ---------- */
  function slide(u, dx, dy) {
    // step, and slip along whatever is in the way
    const x = u.x + dx;
    const y = u.y + dy;
    if (walkable(n, x, y)) {
      u.x = x;
      u.y = y;
      return true;
    }
    if (walkable(n, x, u.y)) {
      u.x = x;
      return true;
    }
    if (walkable(n, u.x, y)) {
      u.y = y;
      return true;
    }

    if (!walkable(n, u.x, u.y)) {
      const q = nearFree(n, u.x, u.y);
      const d = dist(u, q) || 1;
      const s = Math.min(d, 8);
      u.x += ((q.x - u.x) / d) * s;
      u.y += ((q.y - u.y) / d) * s;
    }
    return false;
  }

  function walk(u, to, v) {
    const dx = to.x - u.x;
    const dy = to.y - u.y;
    const l = Math.hypot(dx, dy);
    const s = v * TICK;
    if (l > .01) {
      u.fx = dx / l;
      u.fy = dy / l;
    }
    if (l <= s) {
      u.x = to.x;
      u.y = to.y;
      return true;
    }
    const x = u.x;
    const y = u.y;
    slide(u, (dx / l) * s, (dy / l) * s);
    u.stuck = Math.hypot(u.x - x, u.y - y) < s * .3 ? (u.stuck || 0) + TICK : 0;
    return false;
  }

  // keep a route, ask for a new one when the goal moves or it stops working. wentX, wentY: how far he drove by himself
  // in this step, for kits that count it
  function follow(u, to, v) {
    const x0 = u.x;
    const y0 = u.y;
    const done = follow1(u, to, v);
    u.wentX = u.x - x0;
    u.wentY = u.y - y0;
    return done;
  }
  function follow1(u, to, v) {
    if (!u.path || dist(u.goal, to) > 60 || u.stuck > .25) {
      u.goal = { x: to.x, y: to.y };
      u.path = route(n, u, to);
      u.stuck = 0;
    }
    u.moving = true;
    if (u.path.length && walk(u, u.path[0], v)) u.path.shift();
    return !u.path.length;
  }

  function bump(u, rad, v) {
    for (const m of grid(u)) {
      if (m === u || m.dead || m.gone || m.kind === 'champ' || m.kind === 'building' || m.leap) {
        continue;
      }
      const R = rad + m.r * .8;
      const dx = u.x - m.x;
      const dy = u.y - m.y;
      const d = Math.hypot(dx, dy) || 1;
      if (d < R) {
        const nx = dx / d;
        const ny = dy / d;
        const p = Math.min(R - d, 6);
        const into = -(u.fx * nx + u.fy * ny);
        let mx = nx * p;
        let my = ny * p;
        if (into > 0) {
          const sd = u.fx * -ny + u.fy * nx >= 0 ? 1 : -1;
          mx -= ny * sd * v * TICK * into * .8;
          my += nx * sd * v * TICK * into * .8;
        }
        slide(u, mx, my);
      }
    }
  }

  // champions walk through units while rules.ghost is on, or while they are ghosted (ghost() in a kit)
  const brush = u => {
    if (!rules.ghost && !(u.ghT > 0)) bump(u, 34, speed(u));
  };

  let cells = new Map();
  const stands = []; // every tower and nexus that stands, filled in rehash
  const ck = (x, y) => Math.floor(x / 260) * 4096 + Math.floor(y / 260);
  const rehash = () => {
    cells = new Map();
    stands.length = 0;
    for (const u of w.units) {
      if (u.kind === 'building' && !u.gone) stands.push(u);
      if (!u.dead && !u.gone && u.kind !== 'building') {
        const k = ck(u.x, u.y);
        const a = cells.get(k);
        if (a) {
          a.push(u);
        } else {
          cells.set(k, [u]);
        }
      }
    }
  };

  function* grid(u) {
    for (let i = -1; i <= 1; i++) {
      for (let j = -1; j <= 1; j++) {
        const a = cells.get(ck(u.x + i * 260, u.y + j * 260));
        if (a) yield* a;
      }
    }
  }

  const march = (u, dx, dy, len) => {
    let d = 0;
    while (d < len) {
      const k = Math.min(len, d + 12);
      if (!walkable(n, u.x + dx * k, u.y + dy * k)) break;
      d = k;
    }
    return d;
  };

  const aim = (u, c) => {
    let dx = c.x - u.x;
    let dy = c.y - u.y;
    let l = Math.hypot(dx, dy);
    if (l < 1) {
      dx = u.fx;
      dy = u.fy;
      l = 1;
    }
    return [dx / l, dy / l, l];
  };

  const ten = t => (t.tenT > 0 ? 1 - SPELLS.cleanse.less / 100 : 1) * (1 - (t.ten || 0) / 100);
  w.ten = ten;

  /* slows do not add up. The strongest is the one in t.slow (time left) and t.slowBy, the only one that counts. Weaker ones that last
     longer wait in t.slows with their own time running, and take over when it ends (sick). Only the server keeps those.
     Attack slows are the same, in t.dull, t.dullBy and t.dulls. k says which of the two */
  const waits = (t, k, by, left) => {
    if (CL || !(left > t[k])) return;
    const l = t[k + 's'] || [];
    if (l.some(q => q.by >= by && q.left >= left)) return;
    t[k + 's'] = [...l.filter(q => q.by > by || q.left > left), { by, left }];
  };
  const drags = k => (t, by, s) => {
    if (t.kind === 'building' || t.inv > 0 || warded(t)) return;
    s *= ten(t);
    ccLog(t, k, s, by);
    if (!(t[k] > 0)) {
      t[k + 'By'] = by;
      t[k] = s;
    } else if (by === t[k + 'By']) {
      t[k] = Math.max(t[k], s);
    } else if (by < t[k + 'By']) {
      waits(t, k, by, s);
    } else {
      const [was, left] = [t[k + 'By'], t[k]];
      t[k + 'By'] = by;
      t[k] = s;
      waits(t, k, was, left);
    }
  };
  const slowDown = drags('slow');
  const dullDown = drags('dull');
  /* a step of time for the ones above */
  const wearOff = (u, k) => {
    u[k] = Math.max(0, (u[k] || 0) - TICK);
    let l = u[k + 's'];
    if (!l) return;
    for (const q of l) q.left -= TICK;
    l = l.filter(q => q.left > 1e-6);
    if (!(u[k] > 0) && l.length) {
      const q = l.reduce((a, b) => (b.by > a.by ? b : a));
      u[k] = q.left;
      u[k + 'By'] = q.by;
      l = l.filter(o => o !== q);
    }
    u[k + 's'] = l.length ? l : null;
  };
  /* Burns with different ids run side by side, each with its own damage and time. The same id again: the new one replaces the old.
     They are in t.burns, on the server only. t.burn is the one to show: the hot one, or the longest */
  const showBurn = t => {
    t.burn = (t.burns || []).reduce((a, b) => (!a || (b.hot || 0) > (a.hot || 0) || ((b.hot || 0) === (a.hot || 0) && b.left > a.left) ? b : a), null);
  };
  const ablaze = (t, id, o) => {
    if (CL) {
      t.burn = { ...o };
      return;
    }
    const l = t.burns || [];
    const was = l.find(q => q.id === id);
    t.burns = [...l.filter(q => q.id !== id), { tick: was ? was.tick : 0, ...o, id }];
    showBurn(t);
  };
  /* Thrown into the air: the longest one counts, and a stun from something else runs on beside it. It ends a dash. Tenacity makes the
     stun shorter but not the time in the air, and nobody can do anything before they land */
  const knockUp = (t, stun, up) => {
    t.stun = Math.max(t.stun, stun);
    t.up = Math.max(t.up || 0, up);
    if (t.kind === 'champ') t.dash = null;
  };
  /* how far somebody who is knocked back goes in this step */
  const flung = k => Math.min(k.left, (k.v || 1300) * (k.ease ? Math.max(.25, (2 * k.left) / k.len) : 1) * TICK);
  w.flung = flung;
  const shove = (t, dx, dy, len, o = {}) => {
    if (t.kind === 'building' || t.inv > 0 || (t.k && t.k.boss) || warded(t)) return;
    t.knock = Object.assign({ dx, dy, left: len, len, cause }, o);
    ccLog(t, 'push', (t.knock.hold || 0) + len / (t.knock.v || 1300));
    /* ease: starts fast, slows to a stop. hold: hangs there for so many seconds first, so a hard hit is felt before they fly */
    t.wind = null;
    if (t.kind === 'champ') {
      t.dash = null;
      t.cast = null;
    }
  };

  /* ---------- abilities ---------- */
  const KIT = {}; // filled from champs.js below
  /* abilities with more than one shot: the cooldown starts when the last one is used or the time runs out */
  function spent(u, k) {
    if (!(u.qT > 0)) return;
    u.qT = u.qG = 0;
    u.cd[k] = cool(u, k);
  }

  function cast(u, a, d, fn) {
    u.fx = a[0];
    u.fy = a[1];
    u.cast = { t: 0, d, fn, cause: causeOf(u) };
  }
  /* arc(k), k from 0 to 1, can give [how far along, how high from 0 to 1] for a leap of its own shape. Without it:
     straight across, up and down like a ball */
  function jump(u, where, d, h, end, arc) {
    u.path = null;
    if (u.order && u.order.k !== 'attack') u.order = null;
    u.leap = { x: u.x, y: u.y, t: 0, d, h, where, end, arc, cause: causeOf(u) };
  }

  /* an attack that a move order does not call off: he drives while it winds up (Gimbal's new Q) */
  const rolls = u => !!(hook(u).rolls && hook(u).rolls(u));

  /* halt: held still by an ally's ability (the tarot champion's Fool). Nothing new can be started, what is already under way goes on:
     a recall, a teleport, a wind up, a dash. A kit starts it with halt(u, seconds) */
  /* rest: an ability just went off and he cannot walk, attack or use the next one yet. A kit starts it with rest(u, seconds) */
  const busy = u => u.dash || u.cast || u.leap || u.knock || u.rest > 0 || u.halt > 0;
  function spell(u, c) {
    const k = c.k;
    const K = k.toUpperCase();
    if (!u.rank[k]) {
      const why = k === 'r' && u.level < 6 ? 'R opens at level 6' : `Learn ${K} first`;
      return emit('no', { u, s: u.def.bare ? `${u.def.name} has no abilities yet` : why });
    }
    const again = w.again(u, k) > 0;
    const own = hook(u).own;
    const gap = !again ? 0 : hook(u).gap ? hook(u).gap(u, k) : 0;
    if (gap > 0) {
      if (gap < .4) {
        u.sbuf = c;
      } else {
        emit('no', { u, s: 'Not yet' });
      }
      return;
    }

    if (u.cd[k] > 0 && !again) {
      if (u.cd[k] < .3) {
        u.sbuf = c;
        return;
      }
      return emit('no', { u, s: `${K} is not ready` });
    }
    /* quick(u, k) in a kit: this ability does not wait for his own dash to end (Beebo throws and swings while he slides) */
    /* mid: letters that do not wait for a dash to end, because they only ready something and move nobody */
    const mid = u.dash && !u.cast && !u.leap && !u.knock && !(u.halt > 0) && ((hook(u).mid || '').includes(k) || !!(hook(u).quick && hook(u).quick(u, k)));
    if ((busy(u) && !mid) || (hook(u).tied && hook(u).tied(u, k))) {
      u.sbuf = hook(u).queue ? hook(u).queue(u, c) : c;
      return;
    }
    {
      const N = w.need(u, k);
      if (N) {
        if (!CL) emit('no', { u, s: N });
        return;
      }
    }
    if (w.short(u, k)) return emit('no', { u, s: 'Not enough mana' });
    const price = again ? 0 : w.cost(u, k);
    stopAttack(u);
    u.recall = 0;
    const last = u.cause;
    u.cause = { u, k, hit: new Set() };
    if (within(u.cause, () => KIT[u.key][k](u, c)) === false) {
      u.cause = last;
      return;
    }
    if (!CL && !again && u.eff.after && !(u.icd[u.eff.after.item] > 0)) u.aftT = u.eff.after.hold;
    if (!CL && !again && u.eff.recharge && !(u.icd[u.eff.recharge.item] > 0)) u.recT = u.eff.recharge.hold;
    if (!CL && u.eff.trade && price > 0) mend(u, (Math.min(price, u.mana) * u.eff.trade.hp) / 100, u);
    u.mana = Math.max(0, u.mana - price);
    if (!again && !(own && own.includes(k))) u.cd[k] = cool(u, k);
    emit('spell', { u, s: k });
  }

  function stopAttack(u, said) {
    if (u.wind) {
      u.wind = null;
      u.atk = 0;
      if (said) emit('cancel', { u });
    }
  }

  /* ---------- summoner spells on D and F ---------- */
  /* the enemy champion nearest the cursor, if the cursor is close to one in range. Or why there is none */
  function foeAt(u, c, r) {
    let b = null,
      bd = 1e9,
      far = false;
    for (const t of w.champs) {
      if (!foes(u, t) || !w.sees(u.team, t)) continue;
      const d = Math.hypot(t.x - c.x, t.y - c.y) - t.r;
      if (d > 300) continue;
      if (!reach(u, t, r)) {
        far = true;
        continue;
      }
      if (d < bd) {
        bd = d;
        b = t;
      }
    }
    return b || (far ? 'Out of range' : 'Point at an enemy champion');
  }
  /* one of your towers, minions or other champions near the cursor */
  function portTo(u, c) {
    let b = null;
    let bd = SPELLS.teleport.near;
    for (const t of w.units) {
      if (
        t === u ||
        t.team !== u.team ||
        t.dead ||
        t.gone ||
        (t.kind === 'building' && t.type === 'nexus') ||
        t.kind === 'monster'
      ) {
        continue;
      }
      const d = Math.hypot(t.x - c.x, t.y - c.y) - (t.r || 0);
      if (d < bd) {
        bd = d;
        b = t;
      }
    }
    return b;
  }

  const zone = (u, k, x, y, r, d) => {
    const z = { k, x, y, r, t: 0, d, team: u.team, own: u, fx: u.x, fy: u.y, half: 0, tk: 0 };
    w.zones.push(z);
    return z;
  };

  function stopPort(u, early) {
    const P = u.port;
    u.port = null;
    if (P.z) P.z.d = Math.min(P.z.d, P.z.t);
    if (early && !u.free) {
      const k = u.spells.d === 'teleport' ? 'd' : 'f';
      u.cd[k] = w.cheat.cd ? 1 : Math.min(u.cd[k], SPELLS.teleport.back);
    }
    if (early) emit('portstop', { u });
  }
  function summon(u, k, c) {
    const s = u.spells[k];
    const S = SPELLS[s];
    const N = SPELL_NAME[s];
    const lv = u.level - 1;
    const used = () => {
      u.cd[k] = w.cheat.cd || u.free ? 1 : spellCd(s);
    };
    if (s === 'teleport' && u.port) return stopPort(u, 1);
    if (u.cd[k] > 0) return emit('no', { u, s: N + ' is not ready' });
    if (u.port) return;

    if (s === 'blink') {
      if (u.dash || u.leap || (u.cast && u.cast.lock)) {
        u.sbuf = c;
        return;
      }
      const a = aim(u, c);
      const m = Math.min(a[2], BLINK.len);
      const q = nearFree(n, u.x + a[0] * m, u.y + a[1] * m);
      const o = { x: u.x, y: u.y };
      u.x = u.px = q.x;
      u.y = u.py = q.y;
      u.path = null;
      u.recall = 0;
      used();
      return emit('blink', { u, from: o });
    }

    if (s === 'rush') {
      u.buffs.rush = RUSH.dur;
      used();
      return emit('rush', { u });
    }

    if (s === 'ignite' || s === 'exhaust') {
      const t = foeAt(u, c, S.range);
      if (typeof t === 'string') return emit('no', { u, s: t });
      used();
      u.recall = 0;
      emit('summon', { u, s, t });
      if (CL) return;

      if (s === 'ignite') {
        const all = S.dmg + S.dmgLv * lv;
        t.ign = { by: u, left: S.dur, dps: all / (S.dur * 2), tick: 0 };
        cutHeal(t, S.cut, S.dur);
        t.shownT = Math.max(t.shownT || 0, S.dur);
      } else {
        told(u, 'spell.exhaust', () => slowDown(t, S.slow / 100, S.dur));
        t.weakBy = S.weak;
        t.weakT = S.dur * ten(t);
        told(u, 'spell.exhaust', () => ccLog(t, 'weak', t.weakT, S.weak / 100));
      }
      return;
    }
    if (s === 'heal') {
      const v = boon(u, S.hp + S.hpLv * lv);
      const pal = w.champs
        .filter(q => q !== u && q.team === u.team && !q.dead && dist(q, u) < S.ally)
        .sort((a, b) => a.hp / a.max - b.hp / b.max)[0];
      used();
      emit('summon', { u, s, t: pal });

      for (const q of pal ? [u, pal] : [u]) {
        if (!CL || q === u) boost(q, S.up, S.upDur, 'heal');
        if (CL || q.dead) continue;
        aid(u, q);
        const was = q.hp;
        gain(q, v * takes(q), u);
        if (q.hp - was >= 1) emit('mend', { u: q, n: q.hp - was });
      }
      return;
    }

    if (s === 'barrier') {
      used();
      guard(u, boon(u, S.hp + S.hpLv * lv), S.dur);
      return emit('summon', { u, s });
    }

    if (s === 'cleanse') {
      used();
      ccOver(u, u.up > 0 ? ['root', 'slow', 'dull', 'charm', 'fear', 'weak'] : null);
      if (u.stun > 0 && !(u.up > 0)) {
        u.stun = 0;
        next(u);
      }
      Object.assign(u, { root: 0, slow: 0, slows: null, dull: 0, dulls: null, weakT: 0, ign: null, cutT: 0, tenT: S.dur, charm: null });
      return emit('summon', { u, s });
    }

    if (s === 'teleport') {
      const t = portTo(u, c);
      if (!t) return emit('no', { u, s: 'Point at one of your towers, minions or allies' });
      stopAttack(u);
      Object.assign(u, { order: { k: 'stop' }, path: null, recall: 0, buf: null, sbuf: null });
      used();

      u.port = { t: S.chan, to: t, x: t.x, y: t.y };
      if (!CL) u.port.z = Object.assign(zone(u, 'tp', t.x, t.y, 130, S.chan), { all: 1 });
      return emit('summon', { u, s, t });
    }
  }

  /* the trinket: at once and at any moment, also in the middle of an ability. Too far away goes as far as it reaches */
  function trinket(u, c) {
    if (u.cd.t > 0) return emit('no', { u, s: 'Trinket is not ready' });
    if (u.port) return;
    const a = aim(u, c);
    const m = Math.min(a[2], TRINKET.range);
    const z = zone(u, 'scout', u.x + a[0] * m, u.y + a[1] * m, TRINKET.size, TRINKET.dur);
    /* the other team sees the circle where they can see any part of it */
    z.spots = [z, ...[0, 1, 2, 3, 4, 5, 6, 7].map(i => ({ x: z.x + Math.cos((i * Math.PI) / 4) * z.r * .8, y: z.y + Math.sin((i * Math.PI) / 4) * z.r * .8 }))];
    u.cd.t = w.cheat.cd || u.free ? 1 : TRINKET.cd;
    u.recall = 0;
    lookT = 0;
    emit('scout', { u, x: z.x, y: z.y });
    if (CL) return;
    for (const t of w.champs) if (foes(u, t) && !t.dead && dist(t, z) < z.r + t.r) t.revT = Math.max(t.revT || 0, TRINKET.show);
  }

  /* a ping: shows your team a place or somebody you can see, also while dead. PINGS.most in PINGS.per seconds, so nobody can drown the others out */
  w.canPing = u => !w.over && (u.pinged || []).filter(t => w.t - t < PINGS.per).length < PINGS.most;
  function ping(u, c) {
    if (!w.canPing(u)) return;
    u.pinged = [...(u.pinged || []).filter(t => w.t - t < PINGS.per), w.t];
    const t = c.id && w.units.find(q => q.id === c.id && q !== u && q.kind !== 'minion' && !q.dead && !q.gone && w.sees(u.team, q));
    emit('ping', { u, s: c.s, x: t ? t.x : c.x, y: t ? t.y : c.y, ...(t ? { t } : {}) });
  }

  /* ---------- player commands. This is all a client ever sends ---------- */
  w.send = (pid, c) => inbox.push({ pid, c });
  function obey(u, c) {
    const k = c.k;

    if (k === 'ping') return ping(u, c);

    if (k === 'rank') {
      if (canRank(u, c.a)) {
        u.pts--;
        u.rank[c.a]++;
        emit('rank', { u, a: c.a });
      }
      return;
    }

    if (k === 'buy') {
      const it = ITEMS[c.item];
      if (!it) return;
      if (!u.home && !u.dead) return emit('no', { u, s: 'Go home to shop. Press B to recall' });
      const q = w.deal(u, c.item);
      if (q.why) return emit('no', { u, s: q.why });
      if (u.gold < q.cost) {
        return emit('no', { u, s: `You need ${Math.ceil(q.cost - u.gold)} more gold` });
      }
      take(u, c.item, q);
      return emit('buy', { u });
    }

    if (k === 'sell') {
      if ((!u.home && !u.dead) || !u.items[c.slot]) return;
      u.gold += Math.round(ITEMS[u.items[c.slot]].cost * .7);
      spend(u, c.slot);
      return emit('buy', { u });
    }

    if (u.dead) return;
    // an ability that goes the way it was pointed as its key was pressed (fixed in a kit). The page says which way, here it is for bots
    if (hook(u).fixed && hook(u).fixed.includes(k) && !Number.isFinite(c.a)) {
      const [x, y] = aim(u, c);
      c = { ...c, a: Math.atan2(y, x) };
    }
    if ((k === 'd' || k === 'f') && u.spells[k] === 'cleanse' && !(u.halt > 0)) return summon(u, k, c);
    /* works while stunned */
    if (k === 'use' && !(u.halt > 0) && u.items[c.slot] && ITEMS[u.items[c.slot]].unshackle) return useItem(u, c);
    /* a key that was held comes up: let() in a kit. It has to arrive whatever happens to them */
    if (k === 'let') {
      if (hook(u).let && hook(u).hold.includes(c.a)) hook(u).let(u, c);
      return;
    }
    if (k === 'aim') {
      if (u.swing) {
        u.swing.x = c.x;
        u.swing.y = c.y;
      }
      return;
    }
    if (u.stun > 0 || u.up > 0 || u.charm) {
      if (k === 'move' || k === 'attack' || k === 'amove' || k === 'grab') u.buf = c;
      return;
    }

    /* what was pressed meanwhile happens right after */
    if (u.halt > 0) {
      if ('qwer'.includes(k)) u.sbuf = c;
      else if (k === 'move' || k === 'attack' || k === 'amove' || k === 'stop' || k === 'grab') u.buf = c;
      return;
    }

    if (k === 'd' || k === 'f') return summon(u, k, c);
    if (k === 't') return trinket(u, c);
    // standing still while teleporting. S or the key again stops it
    if (u.port) {
      if (k === 'stop') stopPort(u, 1);
      return;
    }
    if (k === 'use') return useItem(u, c);
    if (hook(u).steer && hook(u).steer(u, c)) return;
    if (u.dash && u.dash.steer != null && c.x != null && (k === 'move' || k === 'amove')) {
      u.dash.steer = Math.atan2(c.y - u.y, c.x - u.x);
      return;
    }
    if (k === 'q' || k === 'w' || k === 'e' || k === 'r') return spell(u, c);
    if (busy(u)) {
      u.buf = c;
      return;
    }
    if (k === 'move') {
      if (!rolls(u)) stopAttack(u, 1);
      u.recall = 0;
      const q = nearFree(n, c.x, c.y);
      u.order = { k, x: q.x, y: q.y };
      if (!u.goal || dist(u.goal, q) > 20) u.path = null;
    } else if (k === 'stop') {
      stopAttack(u, 1);
      u.recall = 0;
      u.order = { k };
      u.path = null;
    } else if (k === 'attack') {
      const t = w.units.find(q => q.id === c.id);
      if (!t || !foes(u, t) || !w.sees(u.team, t)) return;
      if (u.wind && u.wind.t0 !== t) stopAttack(u, 1);
      u.recall = 0;
      if (!u.order || u.order.t !== t) u.path = null;
      u.order = { k, t };
    } else if (k === 'amove') {
      u.recall = 0;
      if (u.wind) return;
      /* only: champions and nobody else, while the player holds that key (C at first, keys.js) */
      let t = closest(u, c, u.range + 250, c.only);
      {
        const h = hook(u).held && hook(u).held(u);
        if (
          h &&
          t &&
          t !== h &&
          foes(u, h) &&
          (!c.only || h.kind === 'champ') &&
          w.sees(u.team, h) &&
          reach(u, h, rangeTo(u, h)) &&
          !reach(u, t, rangeTo(u, t))
        ) {
          t = h;
        } else if (hook(u).held && t && t !== h && !reach(u, t, rangeTo(u, t))) {
          t = closest(u, u, u.range, c.only) || t;
        }
      }
      /* somebody only the kit lets them reach (Snorkel's net), when nobody is in normal reach */
      {
        const q = hook(u).far && hook(u).far(u);
        if (q && foes(u, q) && w.sees(u.team, q) && reach(u, q, rangeTo(u, q)) && !(t && reach(u, t, u.range))) t = q;
      }
      /* rather the one he can still hit from here than one he has to drive to */
      const q = nearFree(n, c.x, c.y);
      u.path = null;
      u.order = { k, x: q.x, y: q.y, t, only: c.only };
    } else if (k === 'grab') {
      /* a thing on the street an ally put there for them (Roamer's lantern, lamp in a kit): taken from here, or once they have walked close enough */
      const z = w.lampAt(u, c, 160);
      if (!z) return;
      stopAttack(u, 1);
      u.recall = 0;
      const q = nearFree(n, z.x, z.y);
      /* close enough already, and it is still in the air: waits right here */
      u.order = dist(z, u) <= ownerOf(z).def.kit.eTake + u.r ? { k: 'stop', lamp: z } : { k: 'move', x: q.x, y: q.y, lamp: z };
      u.path = null;
      reachFor(u);
    } else if (k === 'recall') {
      if (u.atPad || M.duel) return;
      stopAttack(u);
      u.order = { k: 'stop' };
      u.path = null;
      u.recall = rules.recall;
      emit('recall', { u });
    }
  }

  /* whose it is: on a player's page a zone of somebody else only knows their id */
  const ownerOf = z => (z.own && typeof z.own === 'object' ? z.own : w.units.find(q => q.id === z.own));
  /* the nearest thing an ally can take within r of the spot p */
  w.lampAt = (u, p, r) => {
    let b = null;
    for (const z of w.zones) {
      if (z.done || !z.k || z.team !== u.team || dist(z, p) > r) continue;
      const o = ownerOf(z);
      if (!o || o === u || o.dead || hook(o).lamp !== z.k) continue;
      b = z;
      r = dist(z, p);
    }
    return b;
  };
  /* somebody on their way to one: takes it as soon as they can */
  function reachFor(u) {
    const z = u.order && u.order.lamp;
    if (!z || z.done || busy(u) || u.port) return;
    const o = ownerOf(z);
    if (o && !o.dead && hook(o).take(o, z, u)) hook(o).grab(o, z, u);
  }

  const closest = (u, to, r, only) => {
    let b = null,
      d = 1e9;
    for (const t of w.units) {
      if (
        (!only || t.kind === 'champ') &&
        foes(u, t) &&
        reach(u, t, r) &&
        w.sees(u.team, t) &&
        (t.kind !== 'building' || w.open(t)) &&
        !(t.kind === 'monster' && !t.camp.foe)
      ) {
        const k = dist(to, t);
        if (k < d) {
          d = k;
          b = t;
        }
      }
    }
    return b;
  };

  /* the bot arena plays rounds: everybody back on their side with full health, everything ready and nothing left lying around.
     Bots get the level of the best player */
  function round() {
    w.shots = [];
    w.zones = [];
    const n1 = [0, 0];
    const top = Math.max(0, ...w.champs.filter(u => !u.bot).map(u => u.level));
    for (const u of w.champs) {
      if (u.dummy) continue;
      if (u.port) stopPort(u);
      if (hook(u).down) hook(u).down(u);
      spent(u, 'q');
      const p = M['pad' + u.team];
      const i = n1[u.team]++;
      const y = p.y + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 110;
      Object.assign(u, clean(), { dead: false, respawn: 0, x: p.x, y, px: p.x, py: y, fx: u.team ? -1 : 1, fy: 0, leap: null, z: 0, up: 0, atk: 0, qT: 0, qG: 0, buffs: {}, icd: {}, hurtT: 99 });
      for (const k in u.cd) u.cd[k] = 0;
      if (u.bot) {
        u.ai = null;
        u.wait = 0;
        if (top && u.level > top) Object.assign(u, { level: 1, xp: 0, pts: u.def.bare ? 0 : 1, rank: { q: 0, w: 0, e: 0, r: 0 } });
        if (top) raise(u, top);
      }
      refresh(u);
      u.hp = u.max;
      emit('back', { u });
    }
  }

  function champ(u) {
    for (const k in u.cd) u.cd[k] = Math.max(0, u.cd[k] - TICK);
    u.moving = false;
    let fresh = false;
    if (u.zips) zipsOff(u);
    for (const k in u.buffs) {
      if (k === 'zip' && u.zips) continue;
      u.buffs[k] -= TICK;
      if (u.buffs[k] <= 0) {
        delete u.buffs[k];
        fresh = true;
      }
    }
    if (fresh) refresh(u);
    carry(u);

    if (u.dead) {
      if (hook(u).down) hook(u).down(u); // a kit drops what was still to come
      u.respawn -= TICK;
      if (!CL && u.respawn <= 0 && M.duel && !u.dummy) {
        // nobody comes back alone: the next round starts once a whole side is down
        if (!w.champs.some(q => q.team === u.team && !q.dummy && !(q.dead && q.respawn <= 0))) round();
        return;
      }
      if (!CL && u.respawn <= 0) {
        const p = u.post || M['pad' + u.team];
        u.dead = false;
        u.x = u.px = p.x;
        u.y = u.py = p.y;
        u.hp = u.max;
        u.mana = u.manaMax;
        guarded(u);
        emit('back', { u });
      }
      return;
    }

    u.late = u.atk > 0 && u.atk < TICK ? TICK - u.atk : 0;
    /* how far into this tick the next attack was already allowed */
    u.atk = Math.max(0, u.atk - TICK);
    u.atPad = !M.duel && dist(u, M['pad' + u.team]) < (M.arena ? 300 : M['padR' + u.team] || 620);
    u.home = u.atPad || !!M.arena || !!M.duel;
    if (u.hg > 0) unguard(u);
    /* the shop is open everywhere in the arena */
    u.hurtT = (u.hurtT ?? (u.dummy ? 0 : 99)) + TICK;
    if ((!u.dummy || u.items.length) && !(u.rise > 0)) wear(u);
    if (u.dead) return;
    /* in the fountain, anywhere in the testing arena and for a dummy, nothing heals over time until rules.calm seconds
       without damage. The page does not see every hit, so there it leaves this healing to the server */
    if (!((u.atPad || M.arena || u.dummy) && (CL || u.hurtT < rules.calm))) {
      u.hp = Math.min(
        u.max,
        u.hp +
          TICK *
            (u.atPad ? 1 : cutOf(u)) *
            (u.atPad
              ? u.max * .12
              : u.dummy
                ? u.max * .2
                : regrow(u))
      );
    }
    /* potions work everywhere, also in a fight */
    if (u.potH > 0) {
      u.hp = Math.min(u.max, u.hp + Math.min(TICK, u.potH) * cutOf(u) * sip(u));
      u.potH = Math.max(0, u.potH - TICK);
    }
    if (u.potM > 0) {
      u.mana = Math.min(u.manaMax, u.mana + Math.min(TICK, u.potM) * u.potMn);
      u.potM = Math.max(0, u.potM - TICK);
    }
    u.mana = Math.min(u.manaMax, u.mana + TICK * (u.atPad ? u.manaMax * .12 : u.dummy ? u.manaMax * .2 : refill(u)));
    if (!u.dummy && w.t > rules.trickleFrom) give(u, rules.trickle * TICK);
    if (!CL) u.cxp = Math.round(w.catchUp(u)); // shown to its player
    if (u.shields.length) {
      for (const q of u.shields) q.left -= TICK;
      u.shields = u.shields.filter(q => q.left > 1e-6);
      sumShield(u);
    }
    if (u.force && (u.forceT -= TICK) <= 0) u.force = 0;

    if (u.qT > 0 && u.qT <= TICK) {
      spent(u, 'q');
    } else if (u.qT > 0) {
      u.qT -= TICK;
      if (u.qG > 0 && (u.qG -= TICK) <= 0) {
        u.qG = 0;
        if (u.sbuf && !busy(u) && !(u.stun > 0)) next(u);
      }
    }

    if (u.inv > 0) u.inv -= TICK;
    if (u.statue > 0) u.statue -= TICK;
    if (u.longT > 0) u.longT -= TICK;
    if (u.insT > 0) u.insT -= TICK;
    if (!CL && u.rise > 0 && (u.rise -= TICK) <= 1e-6) {
      const X = u.eff.rebirth || { hp: 50, mana: 100 }; // sold meanwhile
      u.rise = 0;
      u.hp = (u.max * X.hp) / 100;
      u.mana = Math.max(u.mana, (u.manaMax * X.mana) / 100);
      emit('perk', { u, s: 'Back up' });
    }
    /* whatever was clicked meanwhile happens the moment it is over */
    if (u.rest > 0 && (u.rest -= TICK) <= 1e-6) {
      u.rest = 0;
      if (!busy(u) && !(u.stun > 0) && !(u.up > 0) && !u.charm) next(u);
    }
    if (u.halt > 0 && (u.halt -= TICK) <= 1e-6) {
      u.halt = 0;
      if (!busy(u) && !(u.stun > 0) && !(u.up > 0) && !u.charm) next(u);
    }
    if (u.stT > 0 && (u.stT -= TICK) <= 0) {
      u.stT = 0;
      if (hook(u).done) hook(u).done(u);
    }
    if (hook(u).tick) hook(u).tick(u);
    {
      const s = hook(u).size ? hook(u).size(u) : 1;
      if (s !== u.sz) {
        u.sz = s;
        u.r = u.def.body * s;
      }
    }
    /* an ability pressed a moment before it was ready goes off as soon as it is */
    if (u.sbuf && !busy(u) && !(u.stun > 0) && !(u.up > 0) && !u.charm && !(hook(u).tied && hook(u).tied(u, u.sbuf.k))) {
      const k = u.sbuf.k;
      const more = w.again(u, k) > 0;
      if (more ? !(w.gap(u, k) > 0) : !(u.cd[k] > 0)) next(u);
    }

    if (u.recall > 0 && (u.recall -= TICK) <= 0) {
      if (CL) {
        u.recall = .01;
      } else {
        u.recall = 0;
        const p = M['pad' + u.team];
        emit('home', { u, from: { x: u.x, y: u.y } });
        u.x = u.px = p.x;
        u.y = u.py = p.y;
        u.order = null;
        u.path = null;
        return;
      }
    }

    if (u.port) {
      const P = u.port;
      if (u.stun > 0 || u.up > 0 || u.knock || u.charm) {
        stopPort(u, 1);
      } else {
        if (!P.to.dead && !P.to.gone && P.to.x != null) {
          P.x = P.to.x;
          P.y = P.to.y;
        }
        if ((P.t -= TICK) <= 0) {
          if (CL) {
            P.t = .01;
          } else {
            stopPort(u);
            u.hg = 0;
            const q = nearFree(n, P.x, P.y);
            const from = { x: u.x, y: u.y };
            Object.assign(u, { x: q.x, y: q.y, px: q.x, py: q.y, order: null, path: null });
            emit('portin', { u, from });
            return;
          }
        }
      }
    }

    if (held(u)) return;
    if (u.order && u.order.lamp) reachFor(u);

    if (u.leap) {
      const j = u.leap;
      const to = j.where();
      j.t += TICK;
      const k = clamp(j.t / j.d, 0, 1);
      const [f, up] = j.arc ? j.arc(k) : [k, Math.sin(k * Math.PI)];
      u.x = j.x + (to.x - j.x) * f;
      u.y = j.y + (to.y - j.y) * f;
      u.z = up * j.h;
      if (k >= 1) {
        u.z = 0;
        u.leap = null;
        const q = nearFree(n, u.x, u.y);
        u.x = q.x;
        u.y = q.y;
        within(j.cause, j.end);
        if (!pinned(u)) next(u);
      }
      return;
    }

    if (u.dash && u.dash.go) {
      const d = u.dash;
      within((d.cause = d.cause || causeOf(u)), d.go);
      if (d.left <= 0) u.dash = null;
      if (!u.dash && !pinned(u)) next(u);
      return;
    }

    if (u.dash) {
      const d = u.dash;
      const s = Math.min(d.left, d.v * TICK);
      u.x += d.dx * s;
      u.y += d.dy * s;
      d.left -= s;
      within((d.cause = d.cause || causeOf(u)), d.step);
      if (u.dash && d.left <= .01) u.dash = null;
      if (!u.dash && !pinned(u)) next(u);
      return;
    }

    if (u.cast) {
      const c = u.cast;
      c.t += TICK;
      if (c.step) within(c.cause, () => c.step(c));
      if (u.cast !== c) return;
      if (c.t >= c.d) {
        u.cast = null;
        u.atk = Math.max(u.atk, rules.settle);
        /* the spell finishes its move before the next attack winds up */
        within(c.cause, c.fn);
        if (!busy(u)) next(u);
      }
      return;
    }

    if (u.rest > 0) return;

    if (u.wind) {
      const on = rolls(u);
      swing(u);
      const a = u.order;
      if (on && a && a.k === 'move') {
        const [fx, fy] = [u.fx, u.fy];
        if (follow(u, a, speed(u))) u.order = u.path = null;
        else brush(u);
        if (u.wind) [u.fx, u.fy] = [fx, fy]; // he drives one way and still aims the other
      }
      return;
    }
    if (u.halt > 0) return;

    if (u.prop && u.hurtT > 3 && u.post) {
      const d = dist(u, u.post);
      const s = 700 * TICK;
      if (d > 1) {
        const k = Math.min(1, s / d);
        u.x += (u.post.x - u.x) * k;
        u.y += (u.post.y - u.y) * k;
      }
    }

    if (u.dummy && !u.mode) return;

    let a = u.order;
    if (!a) {
      u.idle += TICK;
      if (u.idle > .3 && !(u.recall > 0) && !u.dummy && rules.auto) {
        /* players only hit what they click, unless Auto attack is on. Bots decide for themselves, bots.js */ const t =
          closest(u, u, u.range + 140);
        if (t && t.kind !== 'building') u.order = { k: 'attack', t, auto: 1 };
      }
      return;
    }
    u.idle = 0;

    if (a.k === 'stop') return;

    if (a.k === 'move') {
      if (follow(u, a, speed(u))) {
        u.order = null;
        u.path = null;
      } else {
        brush(u);
      }
      return;
    }

    if (a.k === 'amove') {
      if (!a.t || a.t.dead || a.t.gone || !reach(u, a.t, Math.max(u.range + 420, rangeTo(u, a.t)))) {
        a.t = closest(u, u, u.range + 250, a.only);
      }
      if (!a.t) {
        if (follow(u, a, speed(u))) {
          u.order = null;
          u.path = null;
        } else {
          brush(u);
        }
        return;
      }
    }

    const t = a.t;
    if (!foes(u, t)) {
      u.path = null;
      if (a.k === 'amove') {
        a.t = null;
      } else {
        u.order = null;
        u.idle = .2;
      }
      return;
    }

    // lost them: go to where they were
    if (w.sees(u.team, t)) {
      a.last = { x: t.x, y: t.y };
    } else {
      if (a.k === 'amove') {
        a.t = null;
        return;
      }
      if (!a.last || follow(u, a.last, speed(u))) {
        u.order = null;
        u.path = null;
      }
      return;
    }

    if (!reach(u, t, rangeTo(u, t))) {
      if (a.auto && !reach(u, t, u.range + 300)) {
        u.order = null;
        return;
      }
      const H = hook(u);
      if (H.late && H.held(u) === t && H.late(u, dist(u, t) - rangeTo(u, t) - u.r - t.r, speed(u))) {
        u.path = null;
        face(u, t);
        return;
      }
      follow(u, t, speed(u));
      brush(u);
      return;
    }

    u.path = null;
    if (u.atk <= 0) {
      face(u, t);
      const d = u.def.wind / rate(u);
      u.wind = { t: u.late || 0, d: hook(u).windFor ? hook(u).windFor(u, d) : d, t0: t };
      emit('wind', { u });
    } else {
      face(u, t);
    }
  }

  function next(u) {
    const a = u.sbuf;
    const b = u.buf;
    u.sbuf = u.buf = null;
    if (a) obey(u, a);
    if (b) obey(u, b);
  }

  const face = (u, t) => {
    const d = dist(u, t) || 1;
    u.fx = (t.x - u.x) / d;
    u.fy = (t.y - u.y) / d;
  };

  /* a basic attack gives away where somebody is for a second. Never one on a monster: a team at the dragon, baron or a
     camp stays hidden until the others really see them */
  const shows = (u, t) => {
    if (t.kind === 'monster') return;
    if (t.kind !== 'minion' || n.bush[cell(n, u.x, u.y)]) u.shownT = 1;
  };

  function swing(u) {
    const s = u.wind;
    const t = s.t0;
    s.t += TICK;
    if (t.dead || t.gone) {
      u.wind = null;
      next(u);
      return;
    }
    face(u, t);
    if (s.t < s.d - 1e-9) return;
    u.wind = null;
    u.atk = Math.max(0, 1 / rate(u) - s.t);
    if (t.kind === 'minion') t.claim = u; // its coin is theirs in a shared lane, see shareOut()
    const H = hook(u);
    if (H.fire) {
      shows(u, t);
      emit('swing', { u, t });
      return H.fire(u, t);
    }
    /* their own instant hit, see champs.js */
    if (u.def.shot && !(H.close && H.close(u))) return loose(u, t, s);
    let d = u.ad;
    if (H.power) d = H.power(u, t, d);
    shows(u, t);
    emit('swing', { u, t });
    damage(u, t, d, { basic: 1 });
    if (H.landed && !CL) told(u, 'a', () => H.landed(u, t, d));
    if (u.buffs.ember && t.kind !== 'building') {
      ablaze(t, 'ember', { by: u, left: 3, dps: 8 + 2 * u.level, from: 'ember' });
      told(u, 'ember', () => slowDown(t, .15, 1.5));
    }
  }

  function loose(u, t, s) {
    // a ranged attack leaves: what it does is decided when it lands
    shows(u, t);
    let d = u.ad;
    const H = hook(u);
    if (H.power) d = H.power(u, t, d);

    emit('loose', { u, t });
    const shot = {
      k: 'auto',
      by: u,
      team: u.team,
      key: u.key,
      x: u.x + u.fx * 50,
      y: u.y + u.fy * 50,
      f: t,
      v: u.def.shot,
      land(q) {
        damage(u, q, d, { basic: 1, more: shot.more });
        if (H.landed) told(u, 'a', () => H.landed(u, q, d, shot));
        emit('struck', { u, t: q });
        if (u.buffs.ember && q.kind !== 'building') {
          ablaze(q, 'ember', { by: u, left: 3, dps: 8 + 2 * u.level, from: 'ember' });
          told(u, 'ember', () => slowDown(q, .15, 1.5));
        }
      }
    };
    if (H.loosed) H.loosed(u, t, shot);
    w.shots.push(shot);
  }
  const beam = (u, k, a, q) =>
    w.shots.push(
      Object.assign(
        {
          k,
          by: u,
          team: u.team,
          x: u.x + a[0] * 40,
          y: u.y + a[1] * 40,
          ox: u.x,
          oy: u.y,
          cause: causeOf(u),
          dx: a[0],
          dy: a[1],
          fly: 1
        },
        q
      )
    );
  /* everyone in a wedge. deg is half its angle */
  const wedge = (x, y, dx, dy, len, deg, team, f) => {
    const cut = Math.cos((deg * Math.PI) / 180);
    around(x, y, len, team, t => {
      const d = Math.hypot(t.x - x, t.y - y) || 1;
      const on = (t.x - x) * dx + (t.y - y) * dy;
      const off = Math.abs((t.x - x) * dy - (t.y - y) * dx);
      if (
        on / d >= cut ||
        (on > -t.r && off - Math.max(0, on) * Math.tan(Math.min(1.5, (deg * Math.PI) / 180)) < t.r)
      ) {
        f(t, Math.max(0, d - t.r));
      }
    });
  };
  /* ---------- the tools champs.js works with ---------- */
  {
    const seen1 = (u, t) => t.kind !== 'building' && w.sees(u.team, t) && !(t.kind === 'monster' && !t.camp.foe);
    const near1 = (u, x, y, r, f) => {
      let b = null,
        bd = 1e9;
      around(x, y, r, u.team, t => {
        if (!seen1(u, t) || (f && !f(t))) return;
        const d = Math.hypot(t.x - x, t.y - y) + (t.kind === 'champ' ? 0 : 2000);
        if (d < bd) {
          bd = d;
          b = t;
        }
      });
      return b;
    };

    const spot1 = (u, c, len) => {
      const a = aim(u, c);
      const m = Math.min(a[2], len);
      return { x: u.x + a[0] * m, y: u.y + a[1] * m };
    };
    const stun1 = (t, s) => {
      if (t.kind === 'building' || t.dead || t.inv > 0 || warded(t)) return;
      s *= ten(t);
      ccLog(t, 'stun', s);
      t.stun = Math.max(t.stun, t.k && t.k.boss ? Math.min(.3, s) : s);
      t.wind = null;
    };

    const A = {
      w,
      CL,
      dist,
      clamp,
      aim,
      cast,
      jump,
      rest(u, s) {
        u.rest = Math.max(u.rest || 0, s);
        if (u.rest > 0) u.path = null;
      },
      /* revealed: the other team sees this champion for s seconds wherever they are, unless they are invisible. Eyes show it (fx/revealed.js) */
      reveal(t, s) {
        if (CL || t.kind !== 'champ' || t.dead || t.inv > 0 || warded(t)) return;
        t.revT = Math.max(t.revT || 0, s);
      },
      /* ghosted: this champion walks through units for s seconds. Pale copies trail behind them (fx/ghosted.js). On your own page only
         for yourself, the server says it about everybody else */
      ghost(t, s) {
        if (t.kind !== 'champ' || t.dead || (CL && t.pid !== 'me')) return;
        t.ghT = Math.max(t.ghT || 0, s);
      },
      halt(u, s) {
        u.halt = Math.max(u.halt || 0, s);
      },
      march: (u, dx, dy, len) => march(u, dx, dy, len),
      slide,
      damage,
      shove,
      slow: slowDown,
      dull: dullDown,
      /* attacks faster by this share for so many seconds, on anybody. over(t) runs when it wears off, not when they die */
      pep(t, by, s, over) {
        if (cause) aid(cause.u, t);
        if (!CL) Object.assign(t, { pep: s, pepBy: by, pepOver: over });
      },
      closest,
      k: u => u.def.kit,
      at: spot1,
      dm(u, id) {
        const [, v, o = {}] = CAST.LIST[u.key].dmg[id];
        return (
          at(v, u.rank[id[0]] || 1) + (o.ad || 0) * u.ad + (o.ap || 0) * u.ap + (o.plus || 0) * (u.ad - u.def.ad) + (o.pct || 0) * u.max
        );
      },
      show(u, s, o = {}) {
        if (s === 'no') {
          emit('no', { u, s: o.say });
        } else {
          emit('show', { u, s, x: u.x, y: u.y, ...o });
        }
      },
      move(u, s, d) {
        emit('move', { u, s, d });
      },
      beam: (u, kind, a, q) => beam(u, kind, a, q),
      send(u, t, kind, v, f, i = 0, from) {
        const s = {
          k: kind,
          by: u,
          team: u.team,
          x: from ? from.x : u.x + Math.cos(i * 2.1 + 1) * 90,
          y: from ? from.y : u.y + Math.sin(i * 2.1 + 1) * 90,
          f: t,
          v,
          land: f,
          cause: causeOf(u)
        };
        w.shots.push(s);
        return s;
      },
      hits(u, x, y, r, f) {
        if (!CL) around(x, y, r, u.team, f);
      },
      /* cone and line say how many they caught. On the page they only count, so a miss can sound like one at once */
      cone(u, x, y, dx, dy, len, deg, f) {
        let n = 0;
        wedge(x, y, dx, dy, len, deg, u.team, t => {
          n++;
          if (!CL) f(t);
        });
        return n;
      },
      line(u, x, y, dx, dy, len, wide, f) {
        let n = 0;
        around(x + (dx * len) / 2, y + (dy * len) / 2, len / 2 + wide, u.team, t => {
          const on = (t.x - x) * dx + (t.y - y) * dy;
          const off = Math.abs((t.x - x) * dy - (t.y - y) * dx);
          if (on > -t.r && on < len + t.r && off < wide + t.r) {
            n++;
            if (!CL) f(t);
          }
        });
        return n;
      },
      stun: stun1,
      cc: ccLog, // cc(t, 'up', s): a kit that lifts or stuns by hand tells the death screen
      /* feared: runs away from the spot x, y (where the scary thing happened) at this share of their speed and can do
         nothing else. Kept in t.charm like a charm, so everything that stops for one stops for the other */
      fear(t, by, s, pace, x = by.x, y = by.y) {
        A.charm(t, by, s, 'fear');
        if (t.charm) t.charm = { by, left: t.charm.left, fear: pace, x, y };
      },
      /* a spot for all of them to walk to: the middle of the group. With a wall in between it is the middle of the way around it,
         so they still meet */
      meet(who) {
        const mid = { x: 0, y: 0, r: 0 };
        for (const t of who) {
          mid.x += t.x / who.length;
          mid.y += t.y / who.length;
        }
        if (who.every(t => see(n, t, mid))) return mid;
        let at = { x: who[0].x, y: who[0].y };
        for (let i = 1; i < who.length; i++) {
          const way = [at, ...route(n, at, who[i])];
          let left = 0;
          for (let j = 1; j < way.length; j++) left += dist(way[j - 1], way[j]);
          left /= i + 1;
          for (let j = 1; j < way.length; j++) {
            const d = dist(way[j - 1], way[j]);
            const k = d > left ? left / d : 1;
            at = { x: way[j - 1].x + (way[j].x - way[j - 1].x) * k, y: way[j - 1].y + (way[j].y - way[j - 1].y) * k };
            if (d > left) break;
            left -= d;
          }
        }
        return { ...nearFree(n, at.x, at.y), r: 0 };
      },
      /* walks to by, around walls. by is somebody, or a spot like { x, y, r: 0 } */
      charm(t, by, s, kind = 'charm') {
        if (t.kind === 'building' || t.dead || t.inv > 0 || (t.k && t.k.boss) || warded(t)) return;
        s *= ten(t);
        t.charm = { by, left: Math.max(t.charm ? t.charm.left : 0, s) };
        ccLog(t, kind, s);
        t.wind = null;
        t.cast = null;
        t.dash = null;
        t.path = null;
      },
      /* then: stunned for this long after they land. Tenacity only makes that part shorter */
      lift(t, s, then = 0) {
        if (t.kind === 'building' || t.dead || t.inv > 0 || warded(t)) return;
        const boss = t.k && t.k.boss;
        const stun = then > 0 ? Math.max(t.up || 0, s) + then * ten(t) : s * ten(t);
        knockUp(t, boss ? Math.min(.3, stun) : stun, boss ? 0 : s);
        ccLog(t, 'up', s);
        if (then > 0) ccLog(t, 'stun', then * ten(t), 0, s);
        t.wind = null;
      },
      hold(t, s) {
        if (t.kind === 'building' || t.dead || t.inv > 0 || warded(t)) return;
        s *= ten(t);
        t.root = Math.max(t.root, t.k && t.k.boss ? .3 : s);
        ccLog(t, 'root', s);
        t.knock = null;
        if (t.dash) t.dash = null;
      },
      scare(t, from, s) {
        const d = dist(t, from) || 1;
        shove(t, (t.x - from.x) / d, (t.y - from.y) / d, 230 * s, { v: 230 });
      },
      spotAt(u, c, len) {
        const q = spot1(u, c, len);
        return nearFree(n, q.x, q.y);
      },
      pick: near1,
      pickNear: (u, t, r) => near1(u, t.x, t.y, r, q => q !== t),
      friends: (u, r) =>
        w.champs
          .filter(q => q !== u && q.team === u.team && !q.dead && dist(q, u) < r)
          .sort((a, b) => dist(a, u) - dist(b, u)),
      pals: (u, x, y, r) =>
        w.champs.filter(q => q.team === u.team && !q.dead && Math.hypot(q.x - x, q.y - y) < r + q.r),
      /* v of shield for s seconds, beside any other. by: who casts it, for their heal and shield power. Without it, t themselves */
      shield: (t, v, s, by = t) => (aid(by, t), guard(t, boon(by, v), s, 0, 0, by)),
      aid, // aid(u, t): u did something good to t that is no heal, shield, zip(), pep() or bold()
      /* the same, and it tells the kit when damage breaks it: broke(u, src). Not when it runs out */
      ward: (u, v, s) => guard(u, boon(u, v), s, 1),
      /* by: who casts it, like shield */
      heal: mend,
      zone(u, kind, x, y, r, d, o) {
        const z = { k: kind, x, y, r, t: 0, d, team: u.team, own: u, fx: u.x, fy: u.y, half: 0, tk: 0, cause: causeOf(u), ...o };
        w.zones.push(z);
        return z;
      },
      lob(u, c, max, r, d, kind, end) {
        const q = spot1(u, c, max);
        return A.zone(u, kind, q.x, q.y, r, d, { end, lob: 1 });
      },
      zoneAt: (u, kind, x, y) =>
        w.zones.find(z => z.k === kind && z.own === u && !z.done && Math.hypot(z.x - x, z.y - y) < z.r),
      mine: (u, kind) => w.zones.filter(z => z.k === kind && z.own === u),
      mark(u, t, left, max = 9) {
        if (CL || t.dead || t.kind === 'minion' || t.kind === 'building' || warded(t)) return 0;
        const m = t.marks && t.marks.by === u ? t.marks : (t.marks = { by: u, n: 0 });
        m.n = Math.min(max, m.n + 1);
        m.left = left;
        return m.n;
      },
      marked: u => w.units.filter(t => t.marks && t.marks.by === u && !t.dead),
      cd(u, k) {
        if (k === 'q') u.qT = u.qG = 0;
        u.cd[k] = cool(u, k);
      },
      put(u, x, y) {
        const q = nearFree(n, x, y);
        Object.assign(u, { x: q.x, y: q.y, px: q.x, py: q.y, path: null, dash: null });
        if (u.order && u.order.k !== 'attack') u.order = null;
      },
      tug(t, dx, dy) {
        if (CL || t.dead || t.kind === 'building' || (t.k && t.k.boss) || warded(t)) return;
        const x = t.x + dx;
        const y = t.y + dy;
        if (walkable(n, x, y)) {
          t.x = x;
          t.y = y;
        } else {
          slide(t, dx, dy);
        }
      },
      weak(t, by, s) {
        if (!CL && !warded(t)) {
          t.weakBy = by;
          t.weakT = s;
        }
      },
      /* deals more damage of every kind for s seconds, by this share. Two never add up: the stronger one counts */
      bold(t, by, s) {
        if (!CL && cause) aid(cause.u, t);
        if (CL || t.dead || (t.boldT > 0 && t.boldBy > by)) return;
        t.boldBy = by;
        t.boldT = s;
      },
      /* by % faster for s seconds. id names the effect: another id adds to it, the same id starts over. fade: it falls evenly to nothing over
         those seconds instead of ending all at once */
      zip(t, by, s, id = 'kit', fade = false) {
        if (CL && t.pid !== 'me') return;
        if (cause) aid(cause.u, t);
        boost(t, by, s, id, fade);
      },
      ablaze: (t, id, o) => warded(t, causeOf(o.by)) || ablaze(t, id, { cause: causeOf(o.by), ...o }), // ablaze(t, id, { by, left, dps, hot, magic }): a burn, dps is each half second. magic: 1 is stopped by magic resist, without it nothing stops it
      free: (x, y) => walkable(n, x, y),
      solid: (x, y) => {
        const c = cell(n, x, y);
        return c < 0 || n.clr[c] < 1 || !!n.block[c];
      },
      after(s, fn) {
        soon.push({ t: s, fn, cause });
      }
    };

    for (const key in CAST.LIST) {
      KIT[key] = CAST.LIST[key].make({
        ...A,
        k: () => CHAMPS[key].kit,
        dm(u, id) {
          const [, v, o = {}] = CAST.LIST[key].dmg[id];
          return (
            at(v, u.rank[id[0]] || 1) + (o.ad || 0) * u.ad + (o.ap || 0) * u.ap + (o.plus || 0) * (u.ad - u.def.ad) + (o.pct || 0) * u.max
          );
        }
      });
    }
  }
  const pinned = u => u.stun > 0 || u.up > 0 || !!u.charm; // what they clicked has to wait
  function held(u) {
    // knocked, lifted or stunned. The time of a stun and in the air also runs while they are pushed
    const was = u.stun > 0 || u.up > 0;
    if (u.up > 0) u.up -= TICK;
    if (u.stun > 0) {
      u.stun -= TICK;
      u.wind = null;
      u.cast = null;
    }
    if (u.knock) {
      const k = u.knock;
      if (k.on) k.on(u, k);
      /* on: may steer or stop it before each step. done: it is over, wherever that is. See Gimbal's tar */
      if (k.hold > 1e-6) {
        k.hold -= TICK;
        return true;
      }
      let go = flung(k);
      while (go > 0 && u.knock) {
        /* steps of at most 30 units, so a fast push stops right at the wall */ const s = Math.min(go, 30);
        const x = u.x + k.dx * s;
        const y = u.y + k.dy * s;
        go -= s;
        if (!walkable(n, x, y)) {
          u.knock = null;
          ccOver(u, ['push']);
          if (k.done) k.done(u, k);
          if (k.stun) {
            u.stun = Math.max(u.stun, k.stun * ten(u));
            within(k.cause, () => ccLog(u, 'stun', k.stun * ten(u), 0, 0, k.by));
            u.slam = k.by; // who threw them into it, for a kit that asks (Clobber's R)
            emit('wall', { t: u });
            if (k.by) damage(k.by, u, k.n || 60 + .4 * (k.by.def && k.by.def.magic ? k.by.ap : k.by.ad), { spell: 1, cause: k.cause });
          }
        } else {
          u.x = x;
          u.y = y;
          k.left -= s;
          if (k.left <= 0) {
            u.knock = null;
            if (k.done) k.done(u, k);
          }
        }
      }
      /* what was clicked meanwhile happens now, or when the rest is over too */
      if (!u.knock && u.kind === 'champ' && !u.dead && !(u.stun > 0) && !(u.up > 0) && !u.charm) next(u);
      return true;
    }

    /* charmed: walks slowly toward whoever charmed them and can do nothing else. On a player's own page only the time
       is known, the server moves them. Feared: runs away instead, and the page knows from where. Somebody who is also
       stunned, in the air or rooted stays put, and those run out at the same time. A leap is finished first */
    if (u.charm) {
      const c = u.charm;
      const stuck = u.stun > 0 || u.up > 0 || u.halt > 0;
      c.left -= TICK;
      u.wind = null;
      u.cast = null;
      u.dash = null;
      const way = u.path; // kept only while they walk to whoever charmed them
      u.path = null;

      if (c.left <= 0 || (!c.fear && c.by && c.by.dead) || u.dead) {
        u.charm = null;
        if (u.kind === 'champ' && !stuck && !u.leap) next(u);
      } else if (stuck || u.root > 0 || u.leap) {
        /* stays put */
      } else if (c.fear) {
        const d = Math.hypot(u.x - c.x, u.y - c.y);
        const dx = d > 1 ? (u.x - c.x) / d : -u.fx;
        const dy = d > 1 ? (u.y - c.y) / d : -u.fy;
        const s = speed(u) * Math.max(1, c.fear) * TICK; // below 1 it is a slow, see drag()
        u.fx = dx;
        u.fy = dy;
        u.moving = true;
        if (walkable(n, u.x + dx * s, u.y + dy * s)) {
          u.x += dx * s;
          u.y += dy * s;
        } else {
          slide(u, dx * s, dy * s);
        }
      } else if (c.by) {
        /* walks there like after a click on that spot, around walls. Only somebody close with no wall in between has arrived */
        const far = dist(u, c.by) - u.r - c.by.r;
        const open = see(n, u, c.by);
        if (far > 6 || !open) {
          const v = speed(u) * Math.max(1, (c.pace || 0) / 100);
          u.path = way;
          if (open) {
            u.goal = { x: c.by.x, y: c.by.y };
            u.path = [u.goal];
          }
          if (follow1(u, c.by, open ? Math.min(v, far / TICK) : v)) u.path = null;
          if (u.kind === 'champ') brush(u);
        }
      }
      if (u.charm && !stuck) return !u.leap;
    }

    /* a stun does not stop a dash or a leap: it is finished while the time of the stun already runs. What comes after it, like the
       punch at the end of Clobber's E, does not happen while they are stunned */
    const going = !!(u.dash || u.leap);
    if (u.stun > 0 || u.up > 0) return !going;
    if (was && u.kind === 'champ') next(u);
    return was && !going;
  }

  function sick(u) {
    u.hit += TICK;
    if (u.cutT > 0) u.cutT -= TICK;
    if (u.kind === 'champ') cracked(u);
    if (u.tenT > 0) u.tenT -= TICK;
    if (u.ign) {
      const g = u.ign;
      g.left -= TICK;
      if ((g.tick += TICK) >= .5 - 1e-6 || g.left <= 1e-6) {
        g.tick = 0;
        damage(g.by, u, g.dps, { pure: 1, burn: 1, from: 'spell.ignite' });
      }
      if (u.ign && g.left <= 1e-6) u.ign = null;
    }
    /* the last burn lands as it runs out */
    if (u.shownT > 0) u.shownT -= TICK;
    if (u.wetT > 0) u.wetT -= TICK;
    if (u.revT > 0) u.revT -= TICK;
    if (u.ghT > 0) u.ghT -= TICK;
    /* the eyes over them (fx/revealed.js): only while the other team sees them because of it */
    if (!CL && u.kind === 'champ') u.eyed = u.revT > 0 && !w.hid(u) && !seenAnyway(1 - u.team, u);
    if (u.weakT > 0) u.weakT -= TICK;
    if (u.boldT > 0) u.boldT -= TICK;
    /* Snorkel's mark (Q, or any ability in her second kit) and net (E) on them, see champs.js. Told apart from being used, so it can sound different */
    for (const k of ['snQ', 'snE']) {
      if (!u[k] || (u[k].t -= TICK) > 0) continue;
      const by = w.champs.find(q => q.id === u[k].by);
      u[k] = null;
      if (by) emit('show', { u: by, s: k === 'snQ' ? 'pqgone' : 'penetgone', v: 'none', x: u.x, y: u.y });
    }
    if (u.marks && (u.marks.left -= TICK) <= 0) u.marks = null;
    wearOff(u, 'slow');
    wearOff(u, 'dull');
    if (u.pep > 0 && (u.pep -= TICK) <= 1e-6) {
      const over = u.pepOver;
      u.pep = 0;
      u.pepOver = null;
      if (over) over(u);
    }
    u.root = Math.max(0, u.root - TICK);
    if (u.burns) {
      for (const b of u.burns) {
        b.left -= TICK;
        b.tick += TICK;
        if (b.tick >= .5 && !u.dead) {
          b.tick = 0;
          damage(b.by, u, b.dps, { pure: !b.magic, burn: 1, spell: 1, cause: b.cause, from: b.from });
        }
      }
      u.burns = u.dead || !u.burns ? null : u.burns.filter(b => b.left > 0);
      if (u.burns && !u.burns.length) u.burns = null;
      showBurn(u);
    } else if (u.burn && (u.burn.left -= TICK) <= 0) {
      u.burn = null; // on the page
    }
  }

  /* ---------- minions, the way League's do it ----------
     They walk along their lane, each in its own column, and around every tower that stands in the way. Four times a second they look
     around (hunt), and what they picked they keep until it is dead, gone, too far, or something more important comes up:
       1. a champion who hits a champion of theirs close by, for 2 seconds (aggro and mad, set in damage)
       2. enemy minions: the closest, but not all on the same one, and those who hit a champion of theirs sooner
       3. the tower or nexus that can be hit
       4. an enemy champion, when there is nothing else
     At a tower they stay on it and do not listen to 1, until enemy minions start hitting. What they cannot get to for 4 seconds they
     leave alone for a while. Dragged out of the lane they drop everything and walk back first */
  function spawnWave() {
    const k = w.wave++;
    w.units = w.units.filter(u => !u.dead || u.kind === 'champ');
    if (w.units.filter(u => u.kind === 'minion').length > 260) return;

    M.paths.forEach((l, li) => {
      for (const team of [0, 1]) {
        const sup = inhibDown(1 - team, li);
        const kinds = [
          ...(sup ? ['super'] : []),
          'melee',
          'melee',
          'melee',
          ...(!sup && k % rules.cannonEvery === Math.min(2, rules.cannonEvery - 1) ? ['cannon'] : []),
          'caster',
          'caster',
          'caster'
        ];
        const pts = [M['spawn' + team], ...(team ? l.pts.slice().reverse() : l.pts), M['spawn' + (1 - team)]];
        const a = pts[0];
        const b = pts[1];
        const d = dist(a, b) || 1;
        const gx = (b.x - a.x) / d;
        const gy = (b.y - a.y) / d;
        kinds.forEach((type, i) => {
          const m = MINION[type];
          const side = (i % 2 ? 1 : -1) * 42;
          const front = 260 + (kinds.length - 1 - i) * 65; // the last one still stands clear of the nexus
          const q = nearFree(n, a.x + gx * front - gy * side, a.y + gy * front + gx * side);
          const up = w.t / 90;
          unit({
            kind: 'minion',
            type,
            k: m,
            team,
            x: q.x,
            y: q.y,
            r: m.r,
            max: m.hp + (m.grow * up * rules.grow) / 100,
            ad: m.ad * (1 + (.03 * up * rules.grow) / 100),
            range: m.range,
            as: m.as,
            ms: m.ms,
            lane: li,
            pts,
            i: 1,
            side,
            think: Math.random() * .25,
            aggro: 0,
            skip: 0,
            miss: 0
          });
        });
      }
    });
  }
  const DODGE = 86; // how far from the edge of a tower its blocked squares can still reach, and a little more
  const LOOK = 420; // from here on they start to walk around it
  const REST = 1300; // at the end of the lane they look this far for a tower or the nexus

  /* how far from the middle of the lane. near is the piece of the lane they are at, fX and fY the closest spot on it */
  function offLane(u) {
    let best = 1e9;
    let k = u.i;
    for (let i = Math.max(1, u.i - 3); i < Math.min(u.pts.length, u.i + 4); i++) {
      const f = foot(u, u.pts[i - 1], u.pts[i]);
      if (f.d < best) {
        best = f.d;
        k = i;
        u.fX = f.x;
        u.fY = f.y;
      }
    }
    u.near = k;
    return best;
  }

  /* a spot further along in their own column, always beyond a tower that stands in front of them, or they would try to get into it. A corner is done
     once they are past it or close to it, so somebody who was pushed beyond one never turns back */
  function column(u) {
    const end = u.pts.length - 1;
    while (u.i < end) {
      const o = u.pts[u.i - 1];
      const p = u.pts[u.i];
      const d = dist(o, p) || 1;
      if (((p.x - u.x) * (p.x - o.x) + (p.y - u.y) * (p.y - o.y)) / d >= 90) break;
      u.i++;
    }
    let k = u.i;
    for (let far = dist(u, u.pts[k]); k < end && far < LOOK + 180; k++) far += dist(u.pts[k], u.pts[k + 1]);
    const o = u.pts[k - 1];
    const p = u.pts[k];
    const d = dist(o, p) || 1;
    return { x: p.x - ((p.y - o.y) / d) * u.side, y: p.y + ((p.x - o.x) / d) * u.side };
  }

  /* straight to a spot, or around a tower that stands in between. They keep the side they started on, unless a wall is there */
  function around1(u, to, skip) {
    const l = dist(u, to);
    if (l < 1) return to;
    const dx = (to.x - u.x) / l;
    const dy = (to.y - u.y) / l;
    let b = null;
    let near = Math.min(l, LOOK);
    for (const t of stands) {
      if (t === skip) continue;
      const ahead = (t.x - u.x) * dx + (t.y - u.y) * dy;
      if (ahead <= 0 || ahead >= l || ahead - t.r - DODGE > near) continue;
      const beside = (t.x - u.x) * -dy + (t.y - u.y) * dx;
      if (Math.abs(beside) > t.r + DODGE) continue;
      near = ahead - t.r - DODGE;
      b = t;
      u.pass = u.passing === t ? u.pass : beside > 0 || (beside === 0 && u.side < 0) ? -1 : 1;
    }
    if (!b) {
      u.passing = null;
      return to;
    }
    const R = b.r + DODGE;
    if (u.passing !== b) {
      u.passing = b;
      const open = side => walkable(n, b.x - dy * side * R, b.y + dx * side * R);
      if (!open(u.pass) && open(-u.pass)) u.pass *= -1;
    }
    /* along the line that just touches the circle around it, and once they are there along the circle */
    const d = dist(u, b) || 1;
    const turn = u.pass * (d > R ? Math.asin(R / d) : Math.PI / 2 + .2);
    const c = Math.cos(turn) / d;
    const s = Math.sin(turn) / d;
    return { x: u.x + ((b.x - u.x) * c - (b.y - u.y) * s) * 2, y: u.y + ((b.x - u.x) * s + (b.y - u.y) * c) * 2 };
  }

  /* one step to a spot. Whoever does not get ahead looks for a real way around, and when even that does not help walks through the others for a moment */
  function stride(u, to, v, skip) {
    if (!(w.t - u.strideT < .1)) {
      u.was = { x: u.x, y: u.y, t: w.t };
      u.slowly = 0;
    }
    u.strideT = w.t;
    if (w.t - u.was.t > .4) {
      const went = dist(u, u.was);
      u.slowly = v > 0 && went < v * .4 * .3 ? u.slowly + 1 : 0;
      u.was = { x: u.x, y: u.y, t: w.t };
      if (u.slowly === 1) {
        u.path = route(n, u, to);
        u.pathT = 1.5;
      } else if (u.slowly > 2) {
        u.thin = 1;
      }
    }
    u.thin -= TICK;
    if (u.path && (u.pathT -= TICK) > 0) {
      if (walk(u, u.path[0], v)) u.path.shift();
      if (!u.path.length) u.path = null;
    } else {
      u.path = null;
      walk(u, around1(u, to, skip), v);
    }
    if (!(u.thin > 0)) bump(u, u.r * .8, v);
  }

  const swinging = m => !!m.wind || m.atk > 0; // hits somebody right now

  /* who to go for, in the order at the top */
  function hunt(u, last) {
    const was = u.tgt && !u.tgt.dead && !u.tgt.gone ? u.tgt : null;
    const gap = t => dist(u, t) - t.r - u.r;
    const shunned = t => t === u.shun && w.t < u.shunT;
    const atTower = was && was.kind === 'building' && reach(u, was, u.range + 40);

    const m = u.mad;
    if (!atTower && u.aggro > 0 && m && !m.dead && !m.gone && !shunned(m) && w.sees(u.team, m) && dist(u, m) - m.r < (was === m ? rules.chase : rules.sight)) {
      return m;
    }
    if (was && was.kind === 'minion' && !shunned(was) && gap(was) < rules.chase) return was;

    /* how many are on each of them already, so a wave spreads over the other one */
    const close = u.range < 200;
    const on = new Map();
    if (close) {
      for (const q of grid(u)) {
        if (q !== u && q.kind === 'minion' && q.team === u.team && q.tgt && q.range < 200) on.set(q.tgt, (on.get(q.tgt) || 0) + 1);
      }
    }
    let best = null;
    let bd = 1e9;
    for (const t of w.units) {
      if (t.kind === 'monster' || !foes(u, t) || shunned(t)) continue;
      let d = gap(t);
      if (t.kind === 'minion') {
        if (d > rules.sight) continue;
        if (atTower && d > 200 && !swinging(t)) continue;
        if (close) d += Math.max(0, (on.get(t) || 0) - 1) * 70;
        if (t.tgt && t.tgt.kind === 'champ' && swinging(t)) d -= 150;
      } else if (t.kind === 'building') {
        if (d > (last && (t.lane === u.lane || t.guard || t.type === 'nexus') ? REST : rules.sight) || !w.open(t)) continue;
        d += t === was ? 1900 : 2000;
      } else {
        if (d > (t === was ? rules.chase : rules.sight) || u.skip > 0 || !w.sees(u.team, t)) continue;
        d += 5000;
      }
      if (d < bd) {
        bd = d;
        best = t;
      }
    }
    return best;
  }

  /* nothing left to hit at the end of the lane, because an inhibitor tower came back behind them: that one is next */
  const leftOver = u => {
    let best = null;
    for (const t of stands) if (t.team !== u.team && w.open(t) && (!best || dist(u, t) < dist(u, best))) best = t;
    return best;
  };

  function strike(u) {
    const s = u.wind;
    s.t += TICK;
    if (s.t0.dead || s.t0.gone) {
      u.wind = null;
      return;
    }
    if (s.t < s.d) return;
    u.wind = null;
    u.atk = 1 / u.as - s.d;
    u.miss = 0;
    const bar = w.team[u.team].baron > 0 ? 1.5 : 1;
    const n0 = u.ad * bar * (s.t0.kind === 'champ' ? .7 : s.t0.kind === 'building' ? .75 : rules.clash / 100);
    if (u.k.shot) {
      w.shots.push({
        k: 'minion',
        by: u,
        team: u.team,
        x: u.x,
        y: u.y,
        f: s.t0,
        v: u.k.shot,
        n: n0,
        big: u.type === 'cannon'
      });
      emit('mshot', { u });
    } else {
      damage(u, s.t0, n0, { plain: 1 });
      emit('mhit', { u });
    }
  }

  function minion(u) {
    u.atk = Math.max(0, u.atk - TICK);
    if (held(u)) return;
    u.think -= TICK;
    u.skip -= TICK;
    u.aggro -= TICK;
    const v = speed(u);
    const end = u.pts[u.pts.length - 1];

    if (u.think <= 0 || (u.tgt && (u.tgt.dead || u.tgt.gone))) {
      u.think = .25;
      const half = M.paths[u.lane].w / 2;
      const off = offLane(u);
      if (off > half + 70 && dist(u, end) > REST && dist(u, u.pts[0]) > 900) {
        u.home = true;
        u.tgt = null;
        u.wind = null;
        u.aggro = 0;
      } else if (u.home && off < half * .6) {
        u.home = false;
        u.i = Math.max(1, u.near);
      }
      if (!u.home) {
        const was = u.tgt;
        u.tgt = hunt(u, dist(u, end) < REST);
        if (!u.tgt && dist(u, end) < 400) u.tgt = leftOver(u);
        if (u.tgt !== was) {
          u.miss = 0;
          u.wind = null;
          u.path = null;
        }
      }
    }

    if (u.home) {
      const spot = { x: u.fX, y: u.fY };
      if (!stands.some(t => dist(t, spot) < t.r + DODGE)) return stride(u, spot, v);
      u.i = Math.max(1, u.near); // a tower stands right there, so back in past it
      return stride(u, column(u), v);
    }
    if (u.wind) return strike(u);

    const t = u.tgt;
    if (!t) return stride(u, column(u), v);
    if (reach(u, t, u.range)) {
      u.miss = 0;
      face(u, t);
      if (u.atk <= 0) u.wind = { t: 0, d: .28 / u.as, t0: t };
      return;
    }
    /* only the time without getting to them counts. Stuck behind the others: somebody else, sooner. The way to a tower may take longer */
    u.miss += TICK;
    if (t.kind === 'minion' ? u.miss > 4 || (u.miss > 1 && u.slowly > 2) : u.miss > 4 && (t.kind === 'champ' || u.slowly > 2)) {
      if (t.kind === 'champ') u.skip = 4;
      u.shun = t;
      u.shunT = w.t + 3;
      u.tgt = null;
      u.aggro = 0;
      u.miss = 0;
      u.think = 0;
      return;
    }
    stride(u, t, v, t);
  }
  /* ---------- towers: minions first (cannon and super, then melee, then casters), unless you hit a champion they protect. Each shot in a row on a champion hits
     harder ---------- */
  function building(u) {
    if (u.gone) {
      if (u.type === 'inhib' && (u.back -= TICK) <= 0) {
        if (w.champs.some(c => !c.dead && dist(c, u) < u.r + 120)) {
          u.back = 1;
          return;
        }
        u.gone = false;
        u.hp = u.max;
        u.tgt = null;
        stamp(n, u, 1);
        emit('rise', { t: u });
      }
      return;
    }

    u.hit += TICK;
    if (u.hit > 10 && u.hp < u.max && u.type === 'nexus') u.hp = Math.min(u.max, u.hp + 15 * TICK);
    if (!u.range) return;
    if (!w.opt.towers) {
      u.tgt = null;
      return;
    }
    u.atk = Math.max(0, u.atk - TICK);

    if (u.tgt && (!foes(u, u.tgt) || !reach(u, u.tgt, u.range) || !w.sees(u.team, u.tgt))) {
      u.tgt = null;
      u.heat = 0;
    }

    if (!u.tgt) {
      let b = null,
        bd = 1e9;
      for (const t of w.units) {
        if (
          !foes(u, t) ||
          t.kind === 'monster' ||
          t.kind === 'building' ||
          !reach(u, t, u.range) ||
          !w.sees(u.team, t)
        ) {
          continue;
        }
        const d = dist(u, t) + (t.kind === 'champ' ? 9000 : t.type === 'super' || t.type === 'cannon' ? -4000 : t.type === 'melee' ? -2000 : 0);
        if (d < bd) {
          bd = d;
          b = t;
        }
      }
      u.tgt = b;
      u.heat = 0;
      if (b && b.kind === 'champ') emit('warn', { u: b, t: u });
    }

    if (u.tgt && u.atk <= 0) {
      const t = u.tgt;
      u.atk = 1 / u.as;
      /* the same damage for everybody. What a minion has left after it comes from its health */
      const n0 = u.ad * (1 + w.t / 1800) * (t.kind === 'champ' ? 1 + (rules.heat / 100) * Math.min(3, u.heat++) : 1);
      w.shots.push({
        k: 'tower',
        by: u,
        team: u.team,
        x: u.x,
        y: u.y,
        z: 330,
        f: t,
        v: 1300,
        n: n0,
        pure: t.kind !== 'champ'
      });
      emit('tshot', { t: u, at: t });
    }
  }

  /* ---------- jungle ---------- */
  function camps() {
    for (const c of w.camps) {
      if (!c.up) {
        if (!w.opt.jungle) continue;
        if ((c.next -= w.opt.quick && c.next > 3 ? c.next - 3 : TICK) <= 0) {
          c.up = true;
          c.foe = null;
          c.calm = 0;

          // a single pit: dragons first, baron later
          if (c.type === 'pit') {
            c.def = c.ask ? CAMP[c.ask] : w.t >= rules.baronFrom ? CAMP.baron : CAMP.dragon;
            c.ask = null;
          } else if (M.oneBuff && (c.type === 'ember' || c.type === 'flow') && c.count++) {
            // a single buff camp takes turns
            c.type = c.type === 'ember' ? 'flow' : 'ember';
            c.def = CAMP[c.type];
          }

          const up = w.t / 60;
          const ds = c.def.of;
          c.alive = ds.map((type, i) => {
            const k = MONSTER[type];
            const a = (i / ds.length) * 6.2832 + .6;
            const d = ds.length > 1 ? (type === 'pup' ? 110 : type === 'wolf' ? 0 : 85) : 0;
            const q = nearFree(n, c.x + Math.cos(a) * d, c.y + Math.sin(a) * d);
            return unit({
              kind: 'monster',
              type,
              k,
              name: k.name,
              team: 2,
              x: q.x,
              y: q.y,
              hx: q.x,
              hy: q.y,
              r: k.r,
              max: Math.round(k.hp * (1 + .035 * up)),
              ad: k.ad * (1 + .03 * up),
              armor: k.boss ? 45 : 22,
              mr: k.boss ? 45 : 22,
              range: k.range,
              as: k.as,
              ms: k.ms,
              camp: c,
              sp: rr(3, 5),
              fx: -1,
              fy: -.4
            });
          });
          emit('camp', { c });
        }
        continue;
      }

      const f = c.foe;
      if (f) {
        c.calmT += TICK;
        if (f.dead || dist(f, c) > c.r + (c.def.of[0] === 'baron' ? 650 : 520) || c.calmT > 9) {
          c.foe = null;
          c.calm = 1;
          emit('calm', { c });
        }
      } else if (c.calm > 0 && c.alive.every(u => dist(u, { x: u.hx, y: u.hy }) < 12)) {
        c.calm = 0;
      }
    }
  }
  function monster(u) {
    u.atk = Math.max(0, u.atk - TICK);
    const c = u.camp;
    if (held(u)) return;
    const f = c.foe;

    if (!f) {
      u.wind = null;
      const h = { x: u.hx, y: u.hy };
      /* around a wall in between, or the camp waits for them forever and nobody can hurt it */
      if (dist(u, h) > 6) {
        if (u.ms && (u.path || u.stuck > .3)) { if (follow(u, h, u.ms * 1.4)) u.path = null; }
        else walk(u, h, u.ms * 1.4 || 1);
      } else u.path = null;
      if (u.hp < u.max) u.hp = Math.min(u.max, u.hp + u.max * (c.calm > 0 ? .35 : .08) * TICK);
      return;
    }

    if (u.wind) {
      const s = u.wind;
      s.t += TICK;
      if (s.t >= s.d) {
        u.wind = null;
        u.atk = 1 / u.as - s.d;
        if (!f.dead && reach(u, f, u.range + 120)) {
          damage(u, f, u.ad, { plain: 1 });
          c.calmT = 0;
          emit('bite', { u });
        }
      }
      return;
    }

    if (u.k.boss && (u.sp -= TICK) <= 0) {
      // bosses mark the ground before they hit it
      if (u.type === 'dragon') {
        u.sp = 5;
        const d = dist(u, f) || 1;
        const ax = (f.x - u.x) / d;
        const ay = (f.y - u.y) / d;
        for (let i = 1; i <= 3; i++) {
          w.zones.push({
            x: u.x + ax * i * 190,
            y: u.y + ay * i * 190,
            r: 95 + i * 25,
            t: 0,
            d: .8 + i * .12,
            team: 2,
            n: 80 + u.ad * .5,
            by: u,
            fire: 1
          });
        }
        emit('breath', { u });
      } else {
        u.sp = 4.2;
        const rage = u.hp < u.max / 2 ? 5 : 3;
        for (let i = 0; i < rage; i++) {
          const a = Math.random() * 6.28;
          const d = i ? rr(120, 420) : 0;
          const q = { x: f.x + Math.cos(a) * d, y: f.y + Math.sin(a) * d };
          w.zones.push({
            x: q.x,
            y: q.y,
            r: 150,
            t: 0,
            d: 1 + i * .12,
            team: 2,
            n: 200 + u.ad * .5,
            by: u,
            up: i === 0 ? .6 : 0
          });
        }
        emit('breath', { u });
      }
    }

    if (reach(u, f, u.range)) {
      face(u, f);
      if (u.atk <= 0) u.wind = { t: 0, d: .3 / Math.max(.5, u.as), t0: f };
    } else if (u.ms) {
      if (u.path && (u.rp = (u.rp || 0) - TICK) <= 0) {
        ((u.path = null), (u.rp = .5));
      }
      follow(u, f, speed(u));
      bump(u, u.r * .7, speed(u));
    }
  }

  function shots() {
    for (const s of w.shots) {
      if (s.home) {
        const d = dist(s, s.by);
        if (s.by.dead || d < s.v * TICK + 45) {
          s.done = 1;
          continue;
        }
        s.dx = (s.by.x - s.x) / d;
        s.dy = (s.by.y - s.y) / d;
        s.len = 999;
      }
      if (s.f) {
        const d = dist(s, s.f);
        const k = s.v * TICK;
        if (s.f.dead || s.f.gone) {
          s.done = 1;
          if (s.lost && !CL) s.lost(s);
          continue;
        }
        /* lost: its target died or left before it arrived */
        if (d <= k + s.f.r * .5) {
          s.done = 1;
          if (!CL) {
            if (s.land) {
              within(s.cause, () => s.land(s.f));
            } else {
              damage(s.by, s.f, s.n, { pure: s.pure, plain: 1 });
            }
            emit('land', { s });
          } else if (s.k === 'auto') {
            emit('struck', { u: s.by, t: s.f });
          } /* only a picture: your own page shows the hit at once, the server decides what it did */
        } else {
          s.x += ((s.f.x - s.x) / d) * k;
          s.y += ((s.f.y - s.y) / d) * k;
        }
      } else {
        const k = s.v * TICK;
        if (s.turn && s.len <= k) {
          s.turn = 0;
          s.home = 1;
          s.seen = new Set();
          continue;
        }
        if (s.step) within(s.cause, () => s.step(s));
        s.x += s.dx * k;
        s.y += s.dy * k;
        s.len -= k;
        s.gone = (s.gone || 0) + k;
        if (s.gone > 1350 && s.far) s.v = s.far;
        if (s.finish && (s.len <= 0 || cell(n, s.x, s.y) < 0)) within(s.cause, () => s.finish(s));
        if (s.len <= 0 || (s.fly ? cell(n, s.x, s.y) < 0 : clearAt(n, s.x, s.y) < 1)) {
          s.done = 1;
        } else {
          for (const t of w.units) {
            if (
              foes(s.by, t) &&
              t.kind !== 'building' &&
              (s.flat
                ? Math.abs((t.x - s.x) * s.dx + (t.y - s.y) * s.dy) < s.w + t.r &&
                  Math.abs((t.x - s.x) * s.dy - (t.y - s.y) * s.dx) < s.flat + t.r * .5
                : dist(s, t) < s.w + (t.r * rules.hurt) / 100) &&
              !(s.big && t.kind === 'minion') &&
              !(s.champs && t.kind !== 'champ') &&
              !(s.boss && t.kind === 'monster' && !t.k.boss) &&
              !(s.seen && s.seen.has(t))
            ) {
              if (s.seen) {
                s.seen.add(t);
                if (!CL && !warded(t, s.cause)) within(s.cause, () => s.hit(t, s));
              } else {
                s.done = 1;
                if (!CL && !warded(t, s.cause)) within(s.cause, () => s.hit(t, s));
                break;
              }
            }
          }
        }
      }
    }
    w.shots = w.shots.filter(s => !s.done);
  }
  /* who stands in it: all(filter, size). On a player's own page the answer is nobody, the server decides */
  const under = z => (f, r) => {
    const a = [];
    if (!CL) {
      around(z.x, z.y, r || z.r, z.team, t => {
        if (!f || f(t)) a.push(t);
      });
    }
    return a;
  };

  const soon = [];
  const timers = () => {
    for (const q of soon.slice()) {
      if ((q.t -= TICK) <= 0) {
        soon.splice(soon.indexOf(q), 1);
        within(q.cause, q.fn);
      }
    }
  };

  function zones() {
    for (const z of w.zones) {
      z.t += TICK;
      if (z.done) continue;
      if (z.run && !CL && (z.tk -= TICK) <= 0) {
        z.tk = z.every;
        within(z.cause, () => z.run(z, under(z)));
      }
      if (z.t >= z.d && !z.done) {
        z.done = 1;
        if (z.end) within(z.cause, () => z.end(z, under(z)));
        if (z.n && !CL) {
          emit('crash', { x: z.x, y: z.y, r: z.r, soft: 1, fire: z.fire });
          for (const c of w.champs) {
            if (!c.dead && dist(c, z) < z.r + c.r * .5 && !c.leap && !(c.inv > 0)) {
              damage(z.by, c, z.n);
              if (z.up) {
                knockUp(c, z.up, z.up);
                ccLog(c, 'up', z.up, 0, 0, z.by);
              }
            }
          }
        }
      }
    }
    w.zones = w.zones.filter(z => !z.done);
  }

  /* PF: how long each part takes, perf.js */
  w.tick = () => {
    PF.in('Rules: the rest');
    ticked();
    PF.out();
  };
  const ticked = () => {
    w.events.length = 0;
    if (later.length) w.events.push(...later.splice(0));
    for (const u of w.units) {
      u.px = u.x;
      u.py = u.y;
    }
    if (w.over) return;
    w.t += TICK;
    rehash();
    steam();
    PF.in('Rules: who sees what');
    look();
    PF.out();
    timers();

    while (inbox.length) {
      const { pid, c } = inbox.shift();
      const u = w.champs.find(q => q.pid === pid);
      SIDE = u ? u.team : -1;
      if (u) obey(u, c);
    }

    for (const t of w.team) t.baron = Math.max(0, t.baron - TICK);
    if ((w.nextWave -= TICK) <= 0) {
      w.nextWave = rules.waveEvery;
      if (w.opt.waves) {
        spawnWave();
      } else {
        w.wave++;
      }
    }

    SIDE = -1;
    camps();
    for (const u of w.units.slice()) {
      SIDE = u.team;
      if (u.kind === 'building') {
        PF.in('Rules: towers');
        building(u);
        PF.out();
        continue;
      }
      if (u.kind === 'champ') {
        if (!u.dead) sick(u);
        if (u.mode) {
          PF.in('Rules: bots');
          brain(u);
          PF.out();
        } else if (u.dummy && !u.dead) lampFor(u);
        PF.in('Rules: champions');
        champ(u);
        PF.out();
        continue;
      }
      if (u.dead) {
        u.hit += TICK;
        continue;
      }
      sick(u);
      if (u.dead) continue;
      if (u.kind === 'minion') {
        PF.in('Rules: minions');
        minion(u);
        PF.out();
      } else {
        PF.in('Rules: camps');
        monster(u);
        PF.out();
      }
    }

    SIDE = -1;
    PF.in('Rules: shots and zones');
    shots();
    zones();
    PF.out();
    coins();
    if (w.t % 1 < TICK) w.units = w.units.filter(u => !u.dead || u.kind === 'champ' || u.hit < .6);
  };
  /* one step of a client: your champion obeys at once, everything else is placed by the server's snapshots */
  w.clientTick = me => {
    SIDE = me.team;
    w.events.length = 0;
    for (const u of w.units) {
      u.px = u.x;
      u.py = u.y;
    }
    if (w.over) return;
    w.t += TICK;
    rehash();
    steam();
    look();
    timers();
    while (inbox.length) {
      const { c } = inbox.shift();
      if (!c.far) obey(me, c);
    }

    if (!me.dead) sick(me);
    champ(me);
    for (const u of w.units) if (u !== me) u.hit += TICK;
    shots();
    zones();
    coins();
  };

  w.free = (x, y) => nearFree(n, x, y);
  w.stamp = (u, on) => stamp(n, u, on);

  /* ---------- bouncing, for any shot: off the real line of the walls, whichever way it runs, and off towers as circles ---------- */
  const towerAt = t => t.r + 25; // as far as its squares block
  w.inWall = (x, y) =>
    insideWall(M, x, y) || w.units.some(t => t.kind === 'building' && !t.gone && Math.hypot(x - t.x, y - t.y) < towerAt(t));
  /* turns s when a wall or a tower is closer than gap on its way. more(x, y): other round things, as [{ d, nx, ny }]. True when it turned */
  w.bounce = (s, gap, more) => {
    const { dx, dy } = s;
    const facing = q => s.dx * q.nx + s.dy * q.ny < -1e-9;
    const next = () => {
      const all = more ? more(s.x, s.y) : [];
      const line = lineNear(M, s.x, s.y, gap, s.dx, s.dy);
      if (line) all.push(line);
      for (const t of w.units) {
        if (t.kind !== 'building' || t.gone) continue;
        const d = Math.hypot(s.x - t.x, s.y - t.y) || 1;
        all.push({ d: d - towerAt(t), nx: (s.x - t.x) / d, ny: (s.y - t.y) / d });
      }
      return all.filter(q => q.d < gap && facing(q)).sort((a, b) => a.d - b.d)[0];
    };
    let q = next();
    if (!q) return false;
    for (let i = 0; q && i < 3; i++, q = next()) {
      const into = s.dx * q.nx + s.dy * q.ny;
      s.dx -= 2 * into * q.nx;
      s.dy -= 2 * into * q.ny;
    }
    if (q) [s.dx, s.dy] = [-dx, -dy]; // no way on: back the way it came
    return true;
  };
  w.unit = unit;

  w.drop = () => {
    w.units.length = 0;
  };
  /* ---------- bots and moving dummies: they press the same buttons a player does ---------- */
  /* bots: takes an ally's lantern to get away, or to join them. One that stands still always takes it, so it can be tried alone */
  function lampFor(u) {
    if (busy(u) || u.stun > 0 || u.up > 0 || u.charm) return false;
    if (u.order && u.order.lamp && !u.order.lamp.done) return true;
    const z = w.lampAt(u, u, u.mode ? 700 : 350);
    if (!z || (!u.mode && z.t < 1.5)) return false; // it lies there long enough to be seen
    const o = ownerOf(z);
    if (u.mode && u.hp > u.max * .5 && dist(u, o) < 700) return false;
    if (u.mode && w.champs.some(t => foes(u, t) && w.sees(u.team, t) && dist(t, o) < dist(t, u) && u.hp < u.max * .5)) return false;
    obey(u, { k: 'grab', x: z.x, y: z.y });
    return true;
  }
  /* only the server has bots. How they think is in bots.js */
  const bots = CL || !BOTS ? null : BOTS.Brain({ w, rules, obey, busy, foes, speed, rate, rangeTo, hook, take, CAST, ITEMS, lampFor, march });
  function brain(u) {
    if (u.mode !== 'walk') return bots && bots.think(u);
    if ((u.wait -= TICK) > 0 || u.dead) return;
    u.wait = rr(.12, .26);
    if (lampFor(u) || u.order) return;
    const a = Math.random() * 6.28;
    const d = rr(120, 380);
    const q = { x: u.post.x + Math.cos(a) * d, y: u.post.y + Math.sin(a) * d };
    if (walkable(n, q.x, q.y)) obey(u, { k: 'move', x: q.x, y: q.y });
  }

  /* o: mode fight, still, walk or dead. skill: how well one who fights plays, easy, medium or hard (bots.js) */
  w.addBot = (team, key, o = {}) => {
    const mode = o.mode || 'fight';
    const dummy = mode !== 'fight';
    const u = w.join('bot' + ids, team, key, {
      dummy,
      spells: !dummy && BOTS ? BOTS.spellsFor(key, CHAMPS[key].range) : null,
      name: (dummy ? 'Dummy' : 'Bot ') + (dummy ? '' : CHAMPS[key].name)
    });
    u.bot = true;
    if (o.prop) {
      u.prop = 1;
      u.name = o.prop;
    }
    u.mode = mode === 'still' || mode === 'dead' ? '' : mode;
    u.skill = BOTS && BOTS.LEVELS.includes(o.skill) ? o.skill : 'medium';
    u.wait = 0;
    u.lane = w.champs.filter(c => c.bot && !c.dummy && c.team === team).length % M.paths.length;
    raise(u, o.level || 1);
    if (o.x != null) {
      const q = nearFree(n, o.x, o.y);
      u.x = u.px = q.x;
      u.y = u.py = q.y;
      if (dummy) {
        u.post = q;
        u.fx = team ? -1 : 1;
      }
    }
    u.hp = u.max;
    /* a body on the ground, to test with. It stays until it is removed */
    if (mode === 'dead') Object.assign(u, { dead: true, hp: 0, respawn: Infinity });
    return u;
  };
  /* someone leaves the match for good */
  /* what the recap after a match shows, a line for everybody. Only sent once it is over: it has the items of both teams */
  w.recap = () => ({
    t: w.t,
    win: w.over ? w.over.win : -1,
    team: w.team.map(q => ({ towers: q.towers, dragons: q.dragons, kills: q.kills })),
    all: w.champs
      .filter(c => !c.dummy)
      .map(c => {
        const s = {};
        for (const k in c.score) s[k] = Math.round(c.score[k]);
        return { id: c.id, name: c.name, key: c.key, team: c.team, level: c.level, items: c.items.slice(), packs: { ...c.packs }, ...s };
      })
  });
  w.leave = u => {
    w.units = w.units.filter(q => q !== u);
    w.champs = w.champs.filter(q => q !== u);
    w.coins = w.coins.filter(c => c.own !== u);
    w.zones = w.zones.filter(z => z.own !== u);
    w.shots = w.shots.filter(s => s.by !== u && s.f !== u);
    for (const q of w.units) {
      if (q.tgt === u) q.tgt = null;
      if (q.mad === u) q.mad = null;
      if (q.last === u) q.last = null;
      if (q.burns) {
        q.burns = q.burns.filter(b => b.by !== u);
        showBurn(q);
      }
      if (q.ign && q.ign.by === u) q.ign = null;
      // Ike's marks: only he counts them down, so they would stay for good
      if (q.ike && q.ike.by === u) q.ike = null;
      if (q.order && q.order.t === u) q.order = null;
      if (q.wind && q.wind.t0 === u) q.wind = null;
    }
    for (const c of w.camps)
      if (c.foe === u) {
        c.foe = null;
        c.calm = 1;
      }
  };

  /* the same player with another champion or on the other side, keeping level, gold, items and place */
  w.swap = (u, key, team, chroma = 0) => {
    const at0 = {
      x: u.x,
      y: u.y,
      pid: u.pid,
      name: u.name,
      lv: u.level,
      gold: u.gold,
      items: u.items,
      packs: u.packs,
      icd: u.icd,
      free: u.free,
      god: u.god,
      lock: u.lock,
      six: u.level === 6 && !u.pts && u.rank.q === 3 && u.rank.w === 1 && u.rank.e === 1 && u.rank.r === 1,
      full: u.def.bare ? u.level >= 18 : [...'qwer'].every(k => u.rank[k] === maxRank(k))
    };
    w.leave(u);
    const v = w.join(at0.pid, team, key, { name: at0.name, spells: [u.spells.d, u.spells.f], chroma });
    const x = rules.xp;
    rules.xp = 100;
    while (v.level < at0.lv) {
      const b = v.level;
      learn(v, xpFor(v.level) - v.xp);
      if (v.level === b) break;
    }
    rules.xp = x;
    v.gold = at0.gold;
    v.items = at0.items.slice();
    v.packs = at0.packs;
    v.icd = at0.icd;
    Object.assign(v, { free: at0.free, god: at0.god, lock: at0.lock });
    if (team === u.team && !u.dead) {
      v.x = v.px = at0.x;
      v.y = v.py = at0.y;
    }
    if (at0.six && !v.def.bare) {
      v.pts = 0;
      v.rank = { q: 3, w: 1, e: 1, r: 1 };
    }
    if (at0.full && !v.def.bare) {
      v.pts = 0;
      for (const k of 'qwer') v.rank[k] = maxRank(k);
    }
    refresh(v);
    v.hp = v.max;
    v.mana = v.manaMax;
    return v;
  };
  /* ---------- the practice tool. One door for every button, used alone and by the server ---------- */
  w.flush = () => later.splice(0);

  w.tool = (u, c) => {
    sink = later;
    try {
      return tool(u, c) || '';
    } finally {
      sink = null;
    }
  };
  function tool(u, c) {
    const O = w.opt;
    const on = k => (c.v == null ? !O[k] : !!c.v);
    switch (c.a) {
      case 'gold':
        u.gold += c.n || 1000;
        return;
      case 'level': {
        const keep = u.lock;
        const to = Math.min(18, c.n > 1 ? c.n : u.level + 1);
        u.lock = false;
        if (u.level >= 18 && !(c.n >= 18)) {
          u.lock = keep;
          return 'You are already level 18';
        }
        raise(u, to);
        u.lock = keep;
        if (c.n >= 18 && !u.def.bare) {
          for (const k of 'qwer') u.rank[k] = maxRank(k);
          u.pts = 0;
          refresh(u);
          emit('rank', { u, a: 'q' });
        }
        /* level 18 comes with every ability at its top rank */
        return;
      }
      case 'six':
        Object.assign(u, {
          level: 6,
          xp: 0,
          pts: 0,
          rank: u.def.bare ? { q: 0, w: 0, e: 0, r: 0 } : { q: 3, w: 1, e: 1, r: 1 }
        });
        for (const k in u.cd) u.cd[k] = 0;
        refresh(u);
        if (!u.dead) u.hp = u.max;
        u.mana = u.manaMax;
        emit('rank', { u, a: 'q' });
        return;
      case 'refill':
        u.hp = u.max;
        u.mana = u.manaMax;
        u.icd = {};
        for (const k in u.cd) u.cd[k] = 0;
        return;
      case 'revive':
        if (!u.dead) return 'You are not dead';
        if (M.duel) return void round();
        u.respawn = 0;
        return;
      case 'free':
        u.free = c.v == null ? !u.free : !!c.v;
        if (u.free) {
          u.icd = {};
          for (const k in u.cd) u.cd[k] = 0;
        }
        return;
      case 'round':
        if (!M.duel) return 'Only the bot arena has rounds';
        return void round();
      case 'reset': // the bot arena from the start: no kills, and a new round
        if (!M.duel) return 'Only the bot arena has rounds';
        for (const t of w.team) t.kills = 0;
        for (const q of w.champs) for (const k in q.score) q.score[k] = 0;
        return void round();
      case 'god':
        u.god = c.v == null ? !u.god : !!c.v;
        if (u.god) u.hp = u.max;
        return;
      case 'ghosted':
        if (u.dead) return 'You are dead. Press Revive first';
        u.ghT = (c.v == null ? !(u.ghT > 0) : c.v) ? 1e6 : 0;
        return;
      case 'lock':
        u.lock = c.v == null ? !u.lock : !!c.v;
        return;
      case 'port': {
        if (u.dead) return 'You are dead. Press Revive first';
        const q = nearFree(n, c.x, c.y);
        const from = { x: u.x, y: u.y };
        Object.assign(u, { x: q.x, y: q.y, px: q.x, py: q.y, order: null, path: null, dash: null, leap: null, z: 0, cast: null, wind: null, knock: null, buf: null, sbuf: null, recall: 0 });
        emit('blink', { u, from, port: 1 });
        return;
      }
      case 'fresh': {
        const p = M['pad' + u.team];
        Object.assign(u, { level: 1, xp: 0, pts: u.def.bare ? 0 : 1, gold: rules.startGold, items: [], packs: {}, potH: 0, potM: 0, icd: {}, rank: { q: 0, w: 0, e: 0, r: 0 }, buffs: {}, zips: null, x: p.x, y: p.y, px: p.x, py: p.y, dead: false, respawn: 0, order: null, path: null, dash: null, leap: null, z: 0, cast: null, wind: null, knock: null, shield: 0, shields: [], force: 0, qT: 0, qG: 0, st: 0, stT: 0, streak: 0, bty: 0, farm: 0 });
        u.range = u.def.range;
        for (const k in u.cd) u.cd[k] = 0;
        refresh(u);
        u.hp = u.max;
        u.mana = u.manaMax;
        guarded(u);
        emit('back', { u });
        emit('buy', { u });
        return;
      }
      case 'dummy':
        if (w.champs.filter(q => q.bot).length >= 10) return 'Ten dummies and bots is the most';
        w.addBot(c.side ? 1 - u.team : u.team, c.key || ROSTER[0], {
          mode: c.mode || 'still',
          skill: c.skill,
          level: c.level || 1,
          x: c.x,
          y: c.y
        });
        return;
      case 'skill': // everybody who fights by themselves
        for (const q of w.champs) if (q.bot && !q.prop && BOTS && BOTS.LEVELS.includes(c.skill)) q.skill = c.skill;
        return;
      case 'nobots':
        for (const q of w.champs.filter(q => q.bot && !q.prop)) w.leave(q);
        return;
      case 'waves':
        O.waves = on('waves');
        return;
      case 'wave':
        spawnWave();
        return;
      case 'sweep':
        for (const q of w.units) {
          if (q.kind === 'minion' && !q.dead) {
            q.dead = true;
            q.hp = 0;
            q.hit = 0;
          }
        }
        return;
      case 'towers':
        O.towers = on('towers');
        return;
      case 'safe':
        O.safe = on('safe');
        return;
      case 'mend':
        for (const q of w.units) {
          if (q.kind === 'building') {
            if (q.gone) {
              q.gone = false;
              stamp(n, q, 1);
            }
            q.hp = q.max;
            q.back = 0;
            q.tgt = null;
          }
        }
        for (const t of w.team) t.towers = 0;
        return;
      case 'jungle':
        O.jungle = on('jungle');
        if (!O.jungle) {
          for (const k of w.camps) {
            if (k.up) {
              for (const q of k.alive) {
                q.dead = true;
                q.hp = 0;
                q.hit = 0;
              }
              k.alive = [];
              k.up = false;
              k.foe = null;
              k.next = 3;
              k.known = [false, false];
            }
          }
        }
        return;
      case 'quick':
        O.quick = on('quick');
        return;
      case 'camps':
        for (const k of w.camps) if (!k.up) k.next = 0;
        return O.jungle ? '' : 'Jungle camps are turned off';
      case 'boss': {
        const k = w.camps.find(q => q.type === 'pit' || q.type === c.boss);
        if (!k) return 'This map has no pit';
        if (k.up) {
          for (const q of k.alive) {
            q.dead = true;
            q.hp = 0;
            q.hit = 0;
          }
        }
        k.alive = [];
        k.up = false;
        k.foe = null;
        k.next = 0;
        k.ask = c.boss;
        return O.jungle ? '' : 'Jungle camps are turned off';
      }
      case 'chroma':
        u.chroma = c.n || 0;
        return;
      case 'spells': {
        const [d, f] = pickSpells([c.d, c.f]);
        if (u.port) stopPort(u);
        u.spells = { d, f };
        u.cd.d = u.cd.f = 0;
        return;
      }
      case 'fog':
        w.bare[u.team] = c.v == null ? !w.bare[u.team] : !!c.v;
        return;
    }
    return 'Unknown tool';
  }

  w.hack = {
    /* for the tests: a shield, and damage with nobody behind it that armor does not change */
    shield: (u, v, s) => guard(u, v, s),
    hurt: (u, v) => damage(null, u, v, { pure: 1 }),
    /* dead at once, by somebody or by nobody, and somebody who hurt them so many seconds ago */
    strike: (by, t) => die(t, by),
    hurtBy: (by, t, ago) => (t.hurtBy = t.hurtBy || new Map()).set(by, w.t - ago),
    hit: (by, u, v, o = { pure: 1 }) => damage(by, u, v, o),
    cc: ccLog,
    mend: (u, v, by) => mend(u, v, by),
    gold(u, g) {
      give(u, g);
    },
    level(u) {
      raise(u, Math.min(18, u.level + 1));
    },
    dummy(x, y, key) {
      const d = w.join('dummy' + ids, 1, key, { dummy: 1, name: 'Dummy' });
      const q = nearFree(n, x, y);
      d.post = q;
      d.x = d.px = q.x;
      d.y = d.py = q.y;
      return d;
    },
    skip(s) {
      for (let i = 0; i < s * 60 && !w.over; i++) w.tick();
    },
    camps() {
      for (const c of w.camps) if (!c.up) c.next = 0;
    },
    heal(u) {
      u.hp = u.max;
      u.mana = u.manaMax;
      for (const k in u.cd) u.cd[k] = 0;
    }
  };
  /* ---------- changing numbers while the match runs ---------- */
  w.num = num;
  w.tuned = {};
  w.mapV = 0;
  const first = { ...fresh(), rules: copy(M.arena || M.duel ? rules : RULES) };
  const spotOf = (o, id) => {
    const k = id.split('.');
    const last = k.pop();
    for (const q of k) o = o[q];
    return [o, last];
  };
  w.was = id => {
    const [o, k] = spotOf(first, id);
    return o[k] == null ? 100 : o[k];
  };

  w.set = (id, v) => {
    if (!TUNE.has(id)) return;
    const T = TUNE.get(id);
    v = v == null ? w.was(id) : clamp(Math.round(v / T.step) * T.step, T.min, T.max);
    v = +v.toFixed(4);
    const [o, k] = spotOf(num, id);
    const old = o[k] == null ? 100 : o[k];
    o[k] = v;
    if (v === w.was(id)) {
      delete w.tuned[id];
    } else {
      w.tuned[id] = v;
    }
    if (old === v) return v;
    const [kind, type] = id.split('.');
    const ratio = old > 0 ? v / old : 1;

    if (kind === 'BUILDING' || kind === 'MINION' || kind === 'MONSTER') {
      for (const u of w.units) {
        if (u.kind === kind.toLowerCase() && (u.guard ? 'guard' : u.type) === type) {
          if (k === 'hp') {
            const f = u.hp / u.max;
            u.max = Math.max(1, Math.round(u.max * ratio));
            u.hp = u.max * f;
          } else if (k === 'ad') {
            u.ad *= ratio;
          } else if (['range', 'as', 'ms', 'armor'].includes(k)) {
            u[k] = v;
          }
        }
      }
    } else if (kind === 'CHAMPS' || kind === 'ITEMS' || k === 'dragonPow' || id === 'rules.move') {
      for (const u of w.champs) {
        refresh(u);
        if (kind === 'CHAMPS') u.range = w.reach(u);
      }
    } else if (k === 'firstWave') {
      if (!w.wave) w.nextWave = v - w.t;
    } else if (k === 'waveEvery') {
      if (w.wave) w.nextWave = Math.min(w.nextWave, v);
    } else if (k === 'again') {
      for (const c of w.camps) if (c.type === type && !c.up) c.next = Math.min(c.next, v);
    }
    lookT = 0;
    return v;
  };

  w.setAll = all => {
    for (const id of Object.keys(w.tuned)) if (!all || all[id] == null) w.set(id, null);
    for (const id in all || {}) w.set(id, all[id]);
  };
  /* ---------- changing the ground while the match runs. Returns what is wrong, or nothing ---------- */
  w.doc = mapSettings;
  w.ids = () => w.units.filter(u => u.kind === 'building').map(u => u.id);
  w.remap = (doc, newIds) => {
    let q;
    const keep = { k: cache.k, raw: cache.raw };
    try {
      q = flip(loadMap(doc, cache));
      if (!q.arena && !q.duel && !q.towers.some(t => t.kind === 'nexus')) throw 0;
    } catch {
      Object.assign(cache, keep);
      return 'Those settings do not make a playable map';
    }

    const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
    const old = { towers: M.towers, camps: M.camps, paths: M.paths };
    const block = n.block;
    const fit = q.nav.W === n.W && q.nav.H === n.H && q.nav.ox === n.ox && q.nav.oy === n.oy;
    for (const k of ['pad0', 'pad1']) if (!q[k]) q[k] = q['spawn' + k[3]];
    Object.assign(M, q);
    n = M.nav;
    w.doc = doc;
    w.mapV++;
    w.map = M;
    const sameT = same(old.towers, M.towers);

    if (fit && sameT) {
      n.block = block;
    } else if (!fit) {
      vis = [new Uint8Array(n.W * n.H), new Uint8Array(n.W * n.H)];
      scout = w.scout = [new Uint8Array(n.W * n.H), new Uint8Array(n.W * n.H)];
      w.vis = vis;
    }

    if (!sameT) {
      const bs = w.units.filter(u => u.kind === 'building');
      const alike =
        bs.length === M.towers.length && M.towers.every((t, i) => t.kind === bs[i].type && t.team === bs[i].team && !!t.guard === bs[i].guard);
      if (alike) {
        M.towers.forEach((t, i) => {
          const u = bs[i];
          Object.assign(u, { x: t.x, y: t.y, px: t.x, py: t.y, lane: t.lane, out: t.out, guard: !!t.guard, tgt: null });
          if (!u.gone) stamp(n, u, 1);
        });
      } else {
        w.units = w.units.filter(u => u.kind !== 'building');
        const rest = w.units;
        w.units = [];
        build();
        w.units.push(...rest);
        for (const t of w.team) t.towers = 0;
      }
    } else if (!fit) {
      for (const u of w.units) if (u.kind === 'building' && !u.gone) stamp(n, u, 1);
    }

    if (newIds) {
      w.units
        .filter(u => u.kind === 'building')
        .forEach((u, i) => {
          u.id = newIds[i];
        });
    }

    if (!same(old.paths, M.paths)) w.units = w.units.filter(u => u.kind !== 'minion');
    if (!same(old.camps, M.camps)) {
      w.units = w.units.filter(u => u.kind !== 'monster');
      pitch();
      for (const c of w.camps) c.next = 2;
    }

    for (const u of w.units) {
      if (u.kind !== 'building' && !u.dead) {
        u.path = null;
        if (!CL && !u.leap && !walkable(n, u.x, u.y)) {
          const p = nearFree(n, u.x, u.y);
          u.x = u.px = p.x;
          u.y = u.py = p.y;
        }
        if (u.kind === 'monster') {
          const p = nearFree(n, u.hx, u.hy);
          u.hx = p.x;
          u.hy = p.y;
        }
      }
    }
    for (const u of w.champs) {
      u.lane = (u.lane || 0) % M.paths.length;
      if (u.dummy && u.post) u.post = nearFree(n, u.post.x, u.post.y);
    }

    for (const c of w.coins) {
      const p = nearFree(n, c.x, c.y);
      c.x = p.x;
      c.y = p.y;
    }
    lookT = 0;
    return '';
  };
  /* every change to the map goes through here, alone or on the server: { err } or { msg, what } with msg being what
     other pages need to follow */
  w.past = [];
  w.redo = [];
  let pre = null;
  w.mapOp = m => {
    const was = w.doc;
    const E = was.edits || [];
    let doc = was,
      msg,
      what = 'changed the map',
      keep = true;
    if (m.add) {
      const e = cleanEdit(m.add);
      if (!e) return { err: 'That drawing could not be read' };
      if (E.length >= 500) return { err: 'Five hundred drawings is the most. Clear some first' };
      doc = { ...was, edits: [...E, e] };
      msg = { add: e };
      what =
        e.kind === 'cut'
          ? `erased ${e.on === 'all' ? 'terrain' : e.on}`
          : e.kind === 'shape'
            ? e.rings.length
              ? 'moved a wall'
              : 'deleted a wall'
            : `drew ${e.on}`;
    } else if (m.undo || m.redo) {
      const from = m.undo ? w.past : w.redo;
      const to = m.undo ? w.redo : w.past;
      if (!from.length) return { err: `Nothing to ${m.undo ? 'undo' : 'redo'}` };
      doc = from[from.length - 1];
      msg = { doc };
      const err = w.remap(doc);
      if (err) return { err };
      from.pop();
      to.push(was);
      return { msg, what: m.undo ? 'undid a map change' : 'redid a map change' };
    } else if (m.clear) {
      doc = { ...was, edits: [] };
      msg = { doc };
      what = 'cleared the drawing';
    } else if (m.doc) {
      doc = cleanMap(m.doc);
      if (!doc) return { err: 'That does not look like a map' };
      msg = { doc };
      what = 'loaded a map';
    } else if (m.set && typeof m.set === 'object') {
      doc = cleanMap({ ...was, ...m.set, edits: E });
      msg = { doc };
      if (
        typeof m.set.what === 'string' &&
        ['made new walls', 'locked a wall', 'unlocked a wall', 'moved a wall', 'deleted a wall', 'moved a tower', 'moved a steam vent'].includes(m.set.what)
      ) {
        what = m.set.what;
      } else if (m.set.pins || m.set.shapes) {
        what = 'moved a camp';
      } else if (m.set.seed) {
        what = was.draw ? 'gave the city a new look' : 'made a new jungle';
      } else if (Object.keys(m.set).every(k => k === 'bld' || k === 'off')) {
        what = 'changed the buildings';
      }
    } else {
      return { err: 'Unknown map change' };
    }

    const look0 = m.add ? JSON.stringify([M.walls, M.brush, M.river]) : '';
    const err = w.remap(doc);
    if (err) return { err };
    if (m.add && look0 === JSON.stringify([M.walls, M.brush, M.river])) {
      w.remap(was);
      return {
        err:
          m.add.kind === 'add' && m.add.on === 'wall' && !m.add.free
            ? 'Walls stay out of lanes and camps. Turn on Walls may stand anywhere to draw there'
            : 'Nothing there to change'
      };
    }
    if (m.more) {
      pre = pre || was;
    } else {
      w.past.push(pre || was);
      pre = null;
      if (w.past.length > 60) w.past.shift();
      w.redo.length = 0;
    }
    return { msg, what };
  };

  w.joined = () =>
    M.paths.every(l => {
      const e = M.spawn1;
      const p = route(n, M.spawn0, e);
      return p.length > 1 || see(n, M.spawn0, e);
    });

  w.nav = { walkable: (x, y) => walkable(n, x, y), route: (a, b) => { if (a.team >= 0) SIDE = a.team; return route(n, a, b); } };
  return w;
}

// who can be picked, in the order they are in champs.js. dev: somebody who is not finished
const ROSTER = Object.keys(CHAMPS).filter(k => !CHAMPS[k].dev);
root.Moba = { STATS, EXTRAS,  BLD, BLD_NAME, SPELL, SPELL_NAME, SPELLS, pickSpells, ROSTER, TUNE, GEN, PICK, cleanMap, cleanEdit, noteOf, World, loadMap, RULES, CHAMPS, ITEMS, MONSTER, BUILDING, MINION, TICK, xpFor, maxRank, BLINK, RUSH, TRINKET, PINGS, clamp, dist };
if (typeof module !== 'undefined') module.exports = root.Moba;
})(typeof window !== 'undefined' ? window : globalThis);
