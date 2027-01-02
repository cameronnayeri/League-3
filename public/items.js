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
  mana: ['Mana', 'mana', 3000, 10, '', v => `+${v} mana`],
  mreg: ['Mana regen', 'mana a second', 100, .5, '', v => `+${v} mana a second`],
  armor: ['Armor', 'armor', 300, 1, '', v => `+${v} armor`],
  mr: ['Magic resist', 'magic resist', 300, 1, '', v => `+${v} magic resist`],
  hsp: ['Heal and shield', 'heal and shield power', 100, 1, '%', v => `+${v}% heal and shield power`],
  ten: ['Tenacity', 'tenacity', 60, 1, '%', v => `+${v}% tenacity`],
  haste: ['Haste', 'haste', 200, 1, '', v => `+${v} ability haste`],
  ms: ['Speed', 'move speed', 400, 5, '', v => `+${v} move speed`] };
/* Passives and actives. Empty until the new items come.
   key: { name, use: 1 if it is an active, p: its numbers as [name of the slider, highest, step, unit], say: v => the words, from the numbers as they are now }
   u.eff[key] has the numbers of one somebody owns, and in which item it sits. What it does goes in engine.js: an active in useItem(), a passive where its moment happens */
const EXTRAS = {};
/* key: { name, tier, cost, from, stats, extras }, see the top. Empty until the new items come */
const ITEMS = {};
/* how the shop lays them out: [name, rows], a row is tier 1 to tier 4. While it is empty the shop says that there are no items yet */
const SHELVES = [];
/* what an item gives, worded from its current numbers */
const statsOf = i => Object.keys(STATS).filter(k => i[k]).map(k => STATS[k][5](i[k])), extrasOf = i => Object.keys(EXTRAS).filter(k => i[k]).map(k => ({ k, name: EXTRAS[k].name, use: !!EXTRAS[k].use, text: EXTRAS[k].say(i[k]) }));
const noteOf = i => statsOf(i).join(', '), mainOf = i => Object.keys(i).find(k => STATS[k]) || 'ad';
/* everything below an item in its chain, and whether two items are in one chain */
const below = (I, k) => { const out = []; for (let q = I[k] && I[k].from; q && I[q] && !out.includes(q); q = I[q].from) out.push(q); return out; };
root.Items = { ITEMS, STATS, EXTRAS, SHELVES, statsOf, extrasOf, noteOf, mainOf, below };
})(typeof window !== 'undefined' ? window : globalThis);
if (typeof module !== 'undefined') module.exports = globalThis.Items;
