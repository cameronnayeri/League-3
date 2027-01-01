/* Every item in the shop: numbers, what it is built from, and the wording of what it does. Loaded before engine.js, which runs the rules.
   To retune, change numbers here (or live, under Items tier 1 to 4 in Numbers). To add an item, add a line, a picture assets/item/<key>.svg and a place in SHELVES.

     tier   1 to 4. Without one it stands outside the tiers
     cost   the full price. Whoever owns an item lower in its chain pays that much less, and the new item takes its slot
     from   the item it is built from. An item and everything above and below it through from is a chain, and nobody owns two of one chain
     stats  see STATS. The first one written gives the item its color in the shop
     the rest are extras, see EXTRAS: a passive or an active with its own numbers. An item higher in the chain writes the lower one's extra again if it keeps it */
(root => {
/* key: [name in the shop, name of the slider, highest, step, unit, how it reads on a card] */
const STATS = {
  ad: ['Damage', 'damage', 300, 1, '', v => `+${v} damage`],
  ap: ['Ability power', 'ability power', 500, 1, '', v => `+${v} ability power`],
  as: ['Attack speed', 'attack speed', 200, 1, '%', v => `+${v}% attack speed`],
  crit: ['Crit', 'crit', 100, 1, '%', v => `+${v}% crit`],
  fpen: ['Flat armor pen', 'flat armor pen', 200, 1, '', v => `+${v} flat armor pen`],
  fmpen: ['Flat magic pen', 'flat magic pen', 200, 1, '', v => `+${v} flat magic pen`],
  pen: ['Armor pen', 'armor pen', 100, 1, '%', v => `+${v}% armor pen`],
  mpen: ['Magic pen', 'magic pen', 100, 1, '%', v => `+${v}% magic pen`],
  steal: ['Life steal', 'life steal', 100, 1, '%', v => `+${v}% life steal`],
  hp: ['Health', 'health', 3000, 10, '', v => `+${v} health`],
  regen: ['Regen', 'health a second', 100, .5, '', v => `+${v} health a second`],
  mana: ['Mana', 'mana', 3000, 10, '', v => `+${v} mana`],
  mreg: ['Mana regen', 'mana a second', 100, .5, '', v => `+${v} mana a second`],
  armor: ['Armor', 'armor', 300, 1, '', v => `+${v} armor`],
  mr: ['Magic resist', 'magic resist', 300, 1, '', v => `+${v} magic resist`],
  hsp: ['Heal and shield', 'heal and shield power', 100, 1, '%', v => `+${v}% heal and shield power`],
  ten: ['Tenacity', 'tenacity', 60, 1, '%', v => `+${v}% tenacity`],
  haste: ['Haste', 'haste', 200, 1, '', v => `+${v} ability haste`],
  ms: ['Speed', 'move speed', 400, 5, '', v => `+${v} move speed`] };
/* key: { name, use: 1 if it is an active, p: its numbers as [name of the slider, highest, step, unit], say: the words, from the numbers as they are now } */
const EXTRAS = {
  feast: { name: 'Feast', p: { under: ['below', 100, 5, '% health'], up: ['more healing', 300, 5, '%'] }, say: v => `Below ${v.under}% health, your life steal heals ${v.up}% more.` },
  frenzy: { name: 'Frenzy', p: { heal: ['heal', 100, 1, '% max health'], ms: ['speed', 100, 5, '%'], dur: ['time', 20, .5, ' s'] }, say: v => `A kill or assist heals ${v.heal}% of your max health and gives ${v.ms}% move speed for ${v.dur} s.` },
  crack: { name: 'Crack', p: { by: ['armor a stack', 50, 1, ''], max: ['stacks', 20, 1, ''], dur: ['time', 20, .5, ' s'] }, say: v => `Damaging a champion lowers their armor by ${v.by} for ${v.dur} s, up to ${v.max} times.` },
  giant: { name: 'Giant killer', p: { up: ['more damage', 100, 1, '%'] }, say: v => `${v.up}% more damage to champions with more max health than you.` },
  spikes: { name: 'Spikes', p: { n: ['damage', 300, 1, ''], ar: ['armor as damage', 200, 1, '%'] }, say: v => `When a champion's basic attack hits you, they take ${v.n} plus ${v.ar}% of your armor as damage.` },
  bristle: { name: 'Bristle', p: { by: ['slower attacks', 90, 5, '%'], dur: ['time', 10, .5, ' s'] }, say: v => `When a champion's basic attack hits you, they attack ${v.by}% slower for ${v.dur} s.` },
  rhythm: { name: 'Rhythm', p: { as: ['attack speed a stack', 50, 1, '%'], max: ['stacks', 20, 1, ''], dur: ['time', 20, .5, ' s'] }, say: v => `Each basic attack gives ${v.as}% attack speed for ${v.dur} s, up to ${v.max} times.` },
  onetwo: { name: 'One two', p: { n: ['every', 10, 1, ' attacks'], dmg: ['second hit', 200, 5, '% damage'] }, say: v => `At full Rhythm, every ${['', 'single', 'second', 'third', 'fourth', 'fifth'][v.n] || v.n + 'th'} basic attack lands a second hit for ${v.dmg}% damage.` },
  roller: { name: 'High roller', p: { up: ['crit damage', 500, 5, '%'] }, say: v => `Your crits deal ${v.up}% damage.` },
  wild: { name: 'Wild card', p: { up: ['ability crit damage', 500, 5, '%'] }, say: v => `Your abilities can crit, for ${v.up}% damage. Burns cannot.` },
  slip: { name: 'Slipstream', p: { ms: ['speed', 100, 5, '%'], dur: ['time', 20, .5, ' s'] }, say: v => `Using an ability gives ${v.ms}% move speed for ${v.dur} s.` },
  echo: { name: 'Echo', p: { n: ['damage', 500, 5, ''], ad: ['more', 300, 5, '% of your damage'], dur: ['time', 20, .5, ' s'], cd: ['cooldown', 60, .5, ' s'] }, say: v => `After you use an ability, your next basic attack within ${v.dur} s deals ${v.n} plus ${v.ad}% of your damage extra. ${v.cd} s cooldown.` },
  soak: { name: 'Soak', p: { wait: ['wait', 60, .5, ' s'], heal: ['heal a second', 20, .5, '% max health'] }, say: v => `After ${v.wait} s without damage from a champion, heal ${v.heal}% of your max health a second.` },
  getup: { name: 'Get back up', p: { hp: ['shield', 100, 1, '% max health'], dur: ['time', 20, .5, ' s'], cd: ['cooldown', 300, 1, ' s'] }, say: v => `When you are stunned, rooted, charmed or feared, gain a shield of ${v.hp}% of your max health for ${v.dur} s. ${v.cd} s cooldown.` },
  unbreak: { name: 'Unbreakable', p: { under: ['below', 100, 5, '% health'], hp: ['shield', 100, 1, '% max health'], dur: ['time', 20, .5, ' s'], cd: ['cooldown', 300, 1, ' s'] }, say: v => `When you drop below ${v.under}% health, gain a shield of ${v.hp}% of your max health for ${v.dur} s. ${v.cd} s cooldown.` },
  overtime: { name: 'Overtime', p: { back: ['time back', 10, .1, ' s'] }, say: v => `Each ability you use takes ${v.back} s off the cooldowns of your other abilities.` },
  run: { name: 'Hit and run', p: { ms: ['speed', 100, 5, '%'], dur: ['time', 20, .5, ' s'], cd: ['cooldown', 60, .5, ' s'] }, say: v => `Damaging a champion gives ${v.ms}% move speed for ${v.dur} s. ${v.cd} s cooldown.` },
  sugar: { name: 'Sugar rush', use: 1, p: { as: ['attack speed', 200, 5, '%'], ms: ['speed', 100, 5, '%'], dur: ['time', 20, .5, ' s'], cd: ['cooldown', 300, 1, ' s'] }, say: v => `+${v.as}% attack speed and ${v.ms}% move speed for ${v.dur} s. ${v.cd} s cooldown.` },
  inside: { name: 'Step inside', use: 1, p: { dur: ['time', 10, .1, ' s'], cd: ['cooldown', 600, 5, ' s'] }, say: v => `For ${v.dur} s nothing can touch you, and you cannot move, attack or use abilities. ${v.cd} s cooldown.` },
  rally: { name: 'Rally', use: 1, p: { n: ['shield', 1000, 10, ''], hp: ['more shield', 100, 1, '% max health'], reach: ['reach', 3000, 50, ' units'], dur: ['time', 20, .5, ' s'], cd: ['cooldown', 600, 5, ' s'] }, say: v => `You and allies within ${v.reach} units get a shield of ${v.n} plus ${v.hp}% of your max health for ${v.dur} s. ${v.cd} s cooldown.` } };

const T1 = { tier: 1, cost: 400 }, T2 = { tier: 2, cost: 800 }, T3 = { tier: 3, cost: 1600 }, T4 = { tier: 4, cost: 3200 };
const ITEMS = {
  /* ---------- tier 1: one stat ---------- */
  blade: { name: 'Long blade', ...T1, ad: 13 }, gloves: { name: 'Quick gloves', ...T1, as: 18 }, dice: { name: 'Dice', ...T1, crit: 13 }, tooth: { name: 'Tooth', ...T1, steal: 8 },
  vest: { name: 'Plate vest', ...T1, armor: 27 }, salts: { name: 'Smelling salts', ...T1, ten: 16 }, heart: { name: 'Red heart', ...T1, hp: 160 }, towel: { name: 'Warm towel', ...T1, regen: 4 },
  boots: { name: 'Boots', ...T1, ms: 45 }, stone: { name: 'Clear stone', ...T1, haste: 10 },
  /* ---------- tier 2: two stats ---------- */
  cutter: { name: 'Box cutter', ...T2, from: 'blade', pen: 11, ad: 14 }, wraps: { name: 'Hand wraps', ...T2, from: 'gloves', as: 25, crit: 10 }, loaded: { name: 'Loaded dice', ...T2, from: 'dice', crit: 18, ad: 10 }, fang: { name: 'Fang', ...T2, from: 'tooth', steal: 10, ad: 12 },
  riot: { name: 'Riot vest', ...T2, from: 'vest', armor: 30, hp: 160 }, guard: { name: 'Mouthguard', ...T2, from: 'salts', ten: 20, armor: 24 }, bento: { name: 'Bento', ...T2, hp: 180, regen: 4 }, dumbbell: { name: 'Dumbbell', ...T2, hp: 150, ad: 16 },
  runners: { name: 'Running shoes', ...T2, from: 'boots', ms: 60, haste: 8 }, bright: { name: 'Bright stone', ...T2, from: 'stone', haste: 15, ad: 8 },
  /* ---------- tier 3: a passive or an active ---------- */
  opener: { name: 'Can opener', ...T3, from: 'cutter', pen: 18, ad: 22, crack: { by: 4, max: 5, dur: 4 } },
  speedbag: { name: 'Speed bag', ...T3, from: 'wraps', as: 40, crit: 15, rhythm: { as: 6, max: 5, dur: 3 } },
  sixes: { name: 'Double sixes', ...T3, from: 'loaded', crit: 30, ad: 14, roller: { up: 225 } },
  jaws: { name: 'Jaws', ...T3, from: 'fang', steal: 13, ad: 22, feast: { under: 40, up: 50 } },
  spiked: { name: 'Spiked vest', ...T3, from: 'riot', armor: 50, hp: 240, spikes: { n: 15, ar: 10 } },
  daruma: { name: 'Daruma', ...T3, ten: 30, armor: 36, getup: { hp: 10, dur: 3, cd: 20 } },
  bottle: { name: 'Hot water bottle', ...T3, hp: 340, regen: 5, soak: { wait: 6, heal: 2 } },
  drink: { name: 'Energy drink', ...T3, ad: 18, as: 20, hp: 100, sugar: { as: 30, ms: 20, dur: 4, cd: 60 } },
  racers: { name: 'Racing shoes', ...T3, from: 'runners', ms: 75, haste: 14, slip: { ms: 15, dur: 2 } },
  prism: { name: 'Prism', ...T3, from: 'bright', haste: 22, ad: 14, echo: { n: 30, ad: 40, dur: 4, cd: 1.5 } },
  /* ---------- tier 4 ---------- */
  jackhammer: { name: 'Jackhammer', ...T4, from: 'opener', pen: 30, ad: 45, crack: { by: 5, max: 5, dur: 4 }, giant: { up: 12 } },
  belt: { name: 'Title belt', ...T4, from: 'speedbag', as: 60, crit: 25, ad: 10, rhythm: { as: 8, max: 5, dur: 3 }, onetwo: { n: 3, dmg: 50 } },
  jackpot: { name: 'Jackpot', ...T4, from: 'sixes', crit: 40, ad: 40, roller: { up: 225 }, wild: { up: 140 } },
  white: { name: 'Great white', ...T4, from: 'jaws', steal: 18, ad: 45, feast: { under: 40, up: 50 }, frenzy: { heal: 15, ms: 25, dur: 3 } },
  porcupine: { name: 'Porcupine', ...T4, from: 'spiked', armor: 90, hp: 420, spikes: { n: 25, ar: 15 }, bristle: { by: 20, dur: 2 } },
  booth: { name: 'Phone booth', ...T4, armor: 60, haste: 22, ad: 20, inside: { dur: 2, cd: 120 } },
  boulder: { name: 'Boulder', ...T4, hp: 750, ten: 25, unbreak: { under: 30, hp: 25, dur: 4, cd: 90 } },
  megaphone: { name: 'Megaphone', ...T4, hp: 350, armor: 40, haste: 20, rally: { n: 120, hp: 10, reach: 600, dur: 3, cd: 90 } },
  skate: { name: 'Skateboard', ...T4, ms: 40, ad: 36, haste: 18, run: { ms: 20, dur: 2, cd: 4 } },
  hourglass: { name: 'Hourglass', ...T4, haste: 40, hp: 350, overtime: { back: .5 } },
  /* ---------- outside the tiers, until catching coins is decided ---------- */
  purse: { name: 'Lucky purse', cost: 600, hp: 80, purse: 1 } };
/* how the shop lays them out: a row is tier 1 to tier 4 */
const SHELVES = [
  ['Attack', [['blade', 'cutter', 'opener', 'jackhammer'], ['gloves', 'wraps', 'speedbag', 'belt'], ['dice', 'loaded', 'sixes', 'jackpot'], ['tooth', 'fang', 'jaws', 'white']]],
  ['Defense', [['vest', 'riot', 'spiked', 'porcupine'], ['salts', 'guard', 'daruma', 'booth'], ['heart', 'bento', 'bottle', 'boulder'], ['towel', 'dumbbell', 'drink', 'megaphone']]],
  ['Utility', [['boots', 'runners', 'racers', 'skate'], ['stone', 'bright', 'prism', 'hourglass']]]];
/* what an item gives, worded from its current numbers */
const statsOf = i => Object.keys(STATS).filter(k => i[k]).map(k => STATS[k][5](i[k])), extrasOf = i => Object.keys(EXTRAS).filter(k => i[k]).map(k => ({ k, name: EXTRAS[k].name, use: !!EXTRAS[k].use, text: EXTRAS[k].say(i[k]) }));
const noteOf = i => [...statsOf(i), i.purse && 'bigger catches that pay 25% more'].filter(Boolean).join(', '), mainOf = i => i.purse ? 'purse' : Object.keys(i).find(k => STATS[k]) || 'ad';
/* everything below an item in its chain, and whether two items are in one chain */
const below = (I, k) => { const out = []; for (let q = I[k] && I[k].from; q && I[q] && !out.includes(q); q = I[q].from) out.push(q); return out; };
root.Items = { ITEMS, STATS, EXTRAS, SHELVES, statsOf, extrasOf, noteOf, mainOf, below };
})(typeof window !== 'undefined' ? window : globalThis);
if (typeof module !== 'undefined') module.exports = globalThis.Items;
