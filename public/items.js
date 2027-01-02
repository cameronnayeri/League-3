/* Every item in the shop: numbers, what it is built from, and the wording of what it does. Loaded before engine.js, which runs the rules.
   To retune, change numbers here (or live, under Items tier 1 to 4 in Numbers). To add an item, add a line, a picture assets/item/<key>.svg and a place in SHELVES.
   Bots buy from plan: ['key', 'key'] in a champion's block in champs.js, in that order. Without one they buy nothing.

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
  hreg: ['Base regen', 'base health regen', 2000, 10, '%', v => `+${v}% base health regen`],
  mana: ['Mana', 'mana', 3000, 10, '', v => `+${v} mana`],
  mreg: ['Mana regen', 'mana a second', 100, .5, '', v => `+${v} mana a second`],
  armor: ['Armor', 'armor', 300, 1, '', v => `+${v} armor`],
  mr: ['Magic resist', 'magic resist', 300, 1, '', v => `+${v} magic resist`],
  hsp: ['Heal and shield', 'heal and shield power', 100, 1, '%', v => `+${v}% heal and shield power`],
  ten: ['Tenacity', 'tenacity', 60, 1, '%', v => `+${v}% tenacity`],
  haste: ['Haste', 'haste', 200, 1, '', v => `+${v} ability haste`],
  ms: ['Speed', 'move speed', 400, 5, '', v => `+${v} move speed`],
  msp: ['Speed %', 'move speed', 100, 1, '%', v => `+${v}% move speed`] };
/* Gold efficiency: an item that costs 3000 gives stats worth 120% of that, 3600 gold, with its passive or active on top. What a point of each
   stat is worth, from League's chart. hreg is for 1% of base health regen, msp for 1% move speed (the average on League's wiki, it was
   not on the chart). Life steal, tenacity, crit, attack speed, pen and hsp are for 1% too. regen and mreg, a flat amount a second, have no price */
const WORTH = { ad: 35, haste: 50, ap: 20, armor: 20, mr: 20, hp: 8 / 3, mana: 1, hreg: 3, crit: 40, as: 25, ms: 12, pen: 41.666667, hsp: 50, fpen: 30, steal: 53.55, fmpen: 46.666667, mpen: 46.15, ten: 10.333334, msp: 65.105 };
const worthOf = i => Object.keys(WORTH).reduce((a, k) => a + (i[k] || 0) * WORTH[k], 0);
/* Passives and actives.
   key: { name, use: 1 if it is an active, p: its numbers as [name of the slider, highest, step, unit], say: v => the words, from the numbers as they are now }
   u.eff[key] has the numbers of one somebody owns, and in which item it sits. What it does goes in engine.js: an active in useItem(), a passive
   where its moment happens: wear() for every step, pained() when they are hurt, landed() when their basic attack hits.
   Two items with the same extra do not stack: it works once */
const EXTRAS = {
  blaze: { name: 'Blaze', p: { n: ['damage at level 1', 200, 1, ''], lv: ['damage added per level', 30, .1, ''], every: ['every', 5, .1, ' s'], reach: ['reach', 1500, 25, ' units'] }, say: v => `Every ${v.every} s, enemies within ${v.reach} units take ${v.n} magic damage, and ${v.lv} more for each level after the first. Two of these do not stack.` },
  crowd: { name: 'Crowd', p: { n: ['heal for each enemy', 200, 1, ''], hp: ['plus bonus health', 20, .1, '%'], every: ['every', 30, .5, ' s'], max: ['most enemies counted', 20, 1, ''], reach: ['reach', 2000, 25, ' units'] }, say: v => `Every ${v.every} s, heal ${v.n} plus ${v.hp}% of your bonus health for each enemy within ${v.reach} units, up to ${v.max} of them.` },
  stride: { name: 'Stride', p: { step: ['distance for a stack', 1000, 10, ' units'], max: ['stacks', 50, 1, ''], slow: ['slow', 99, 1, '%'], dur: ['slow lasts', 10, .25, ' s'] }, say: v => `Moving builds stacks, one every ${v.step} units. At ${v.max} your next basic attack slows by ${v.slow}% for ${v.dur} s.` },
  numb: { name: 'Numb', p: { by: ['slower attacks', 90, 1, '%'], reach: ['reach', 2000, 25, ' units'] }, say: v => `Enemy champions within ${v.reach} units attack ${v.by}% slower.` },
  lush: { name: 'Lush', p: { up: ['more healing and shields', 200, 1, '%'] }, say: v => `Every heal and shield on you is ${v.up}% bigger, health regen too.` },
  brisk: { name: 'Brisk', p: { ms: ['move speed', 200, 5, ''], dur: ['time', 20, .5, ' s'] }, say: v => `Taking magic damage gives ${v.ms} move speed for ${v.dur} s.` },
  after: { name: 'Aftermath', p: { slow: ['slow', 99, 1, '%'], dur: ['slow lasts', 10, .25, ' s'], hold: ['ready for', 30, .5, ' s'], cd: ['cooldown', 60, .5, ' s'] }, say: v => `After you use an ability, your next basic attack within ${v.hold} s slows by ${v.slow}% for ${v.dur} s. ${v.cd} s cooldown.` },
  thorns: { name: 'Thorns', p: { n: ['damage', 300, 1, ''], ar: ['bonus armor as damage', 200, 1, '%'], mr: ['bonus magic resist as damage', 200, 1, '%'] }, say: v => `When a basic attack or ability hits you, whoever did it takes ${v.n} plus ${v.ar}% of your bonus armor and ${v.mr}% of your bonus magic resist as magic damage. Once for each ability.` },
  barbs: { name: 'Barbs', use: 1, p: { dur: ['time', 30, .5, ' s'], cut: ['less healing', 100, 5, '%'], last: ['less healing lasts', 30, .5, ' s'], cd: ['cooldown', 300, 1, ' s'] }, say: v => `For ${v.dur} s, whoever Thorns hurts also gets ${v.cut}% less healing for ${v.last} s. ${v.cd} s cooldown.` },
  harden: { name: 'Harden', p: { max: ['stacks', 50, 1, ''], up: ['more bonus armor and magic resist', 200, 1, '%'], dur: ['stacks last', 30, .5, ' s'] }, say: v => `Each basic attack or ability that hurts you gives a stack, up to ${v.max}. At ${v.max} your bonus armor and magic resist are ${v.up}% higher. Any damage keeps the stacks for ${v.dur} s more.` },
  rested: { name: 'Well rested', p: { wait: ['wait', 60, .5, ' s'], by: ['health a second', 20, .5, '% max health'] }, say: v => `After ${v.wait} s without taking damage, regain ${v.by}% of your max health a second until you are hurt.` },
  bond: { name: 'Bond', use: 1, p: { by: ['damage taken for them', 100, 1, '%'], reach: ['reach', 5000, 50, ' units'], cd: ['cooldown', 300, 1, ' s'] }, say: v => `Bind yourself to the ally closest to your cursor until one of you dies. Within ${v.reach} units you take ${v.by}% of their damage for them. ${v.cd} s cooldown.` },
  rally: { name: 'Rally', use: 1, p: { n: ['shield at level 1', 1000, 5, ''], lv: ['shield added per level', 100, 1, ''], reach: ['reach', 3000, 50, ' units'], dur: ['time', 20, .5, ' s'], cd: ['cooldown', 600, 5, ' s'] }, say: v => `You and allies within ${v.reach} units get a shield of ${v.n}, and ${v.lv} more for each of your levels after the first, for ${v.dur} s. ${v.cd} s cooldown.` } };
/* key: { name, tier, cost, from, stats, extras }, see the top. The names are Clug's stand ins: tier, stats, and a number for items with the same stats */
const T3 = { tier: 3, cost: 3000 }, BLAZE = { n: 6, lv: .5, every: .5, reach: 325 };
const ITEMS = {
  /* ---------- tank. Haste stops at 20 and move speed at 4% for now, the rest of the gold goes to the other stats ---------- */
  hpar1: { name: 'Tier 3 HP AR #1', ...T3, hp: 675, armor: 90, blaze: { ...BLAZE } },
  hparhastereg1: { name: 'Tier 3 HP AR Haste Regen #1', ...T3, hp: 340, armor: 45, haste: 18, hreg: 300, crowd: { n: 8, hp: 1, every: 4, max: 6, reach: 500 } },
  hparms1: { name: 'Tier 3 HP AR %MS #1', ...T3, hp: 630, armor: 83, msp: 4, stride: { step: 120, max: 10, slow: 40, dur: 1.5 } },
  arhastemana1: { name: 'Tier 3 AR Haste Mana #1', ...T3, armor: 65, haste: 20, mana: 1300, numb: { by: 20, reach: 500 } },
  hpmrreg1: { name: 'Tier 3 HP MR Regen #1', ...T3, hp: 450, mr: 60, hreg: 400, lush: { up: 25 } },
  hpmr1: { name: 'Tier 3 HP MR #1', ...T3, hp: 675, mr: 90, blaze: { ...BLAZE } },
  mrmsten1: { name: 'Tier 3 MR %MS Tenacity #1', ...T3, mr: 151, msp: 4, ten: 30, brisk: { ms: 20, dur: 3 } },
  mrhastemana1: { name: 'Tier 3 MR Haste Mana #1', ...T3, mr: 65, haste: 20, mana: 1300, after: { slow: 30, dur: 1.5, hold: 5, cd: 2 } },
  hparmr1: { name: 'Tier 3 HP AR MR #1', ...T3, armor: 75, mr: 65, hp: 300, thorns: { n: 10, ar: 10, mr: 10 }, barbs: { dur: 4, cut: 50, last: 4, cd: 30 } },
  hparmr2: { name: 'Tier 3 HP AR MR #2', ...T3, mr: 75, armor: 65, hp: 300, harden: { max: 8, up: 25, dur: 4 } },
  hpreg1: { name: 'Tier 3 HP Regen #1', ...T3, hp: 675, hreg: 600, rested: { wait: 8, by: 2 } },
  hparmrhaste1: { name: 'Tier 3 HP AR MR Haste #1', ...T3, hp: 450, armor: 40, mr: 40, haste: 16, bond: { by: 10, reach: 1200, cd: 30 } },
  hparmrhaste2: { name: 'Tier 3 HP AR MR Haste #2', ...T3, hp: 525, armor: 35, mr: 35, haste: 16, rally: { n: 90, lv: 12, reach: 700, dur: 3, cd: 60 } } };
/* how the shop lays them out: [name, rows], up to four items a row. Once items are built from others a row is tier 1 to tier 4, and the tiers stand
   over them. While it is empty the shop says that there are no items yet */
const SHELVES = [
  ['Tank', [['hpar1', 'hparhastereg1', 'hparms1', 'arhastemana1'], ['hpmr1', 'hpmrreg1', 'mrmsten1', 'mrhastemana1'], ['hparmr1', 'hparmr2', 'hparmrhaste1', 'hparmrhaste2'], ['hpreg1']]]];
/* what an item gives, worded from its current numbers */
const statsOf = i => Object.keys(STATS).filter(k => i[k]).map(k => STATS[k][5](i[k])), extrasOf = i => Object.keys(EXTRAS).filter(k => i[k]).map(k => ({ k, name: EXTRAS[k].name, use: !!EXTRAS[k].use, text: EXTRAS[k].say(i[k]) }));
const noteOf = i => statsOf(i).join(', '), mainOf = i => Object.keys(i).find(k => STATS[k]) || 'ad';
/* everything below an item in its chain, and whether two items are in one chain */
const below = (I, k) => { const out = []; for (let q = I[k] && I[k].from; q && I[q] && !out.includes(q); q = I[q].from) out.push(q); return out; };
root.Items = { WORTH, worthOf, ITEMS, STATS, EXTRAS, SHELVES, statsOf, extrasOf, noteOf, mainOf, below };
})(typeof window !== 'undefined' ? window : globalThis);
if (typeof module !== 'undefined') module.exports = globalThis.Items;
