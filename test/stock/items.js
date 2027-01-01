/* Made up items for the tests, so they do not depend on what the shop sells: require this before lib.js, and the game has them.
   In NODE_OPTIONS (--require) a server that a test starts has them too */
const I = require('../../public/items.js');
I.EXTRAS.tStill = { name: 'Test active', use: 1, p: { dur: ['time', 20, .5, ' s'], cd: ['cooldown', 300, 1, ' s'] }, say: v => `For ${v.dur} s, ${v.cd} s cooldown.` };
Object.assign(I.ITEMS, {
  tSword: { name: 'Test sword', tier: 1, cost: 400, ad: 20, ap: 20, as: 20, crit: 10, steal: 8 },
  tPick: { name: 'Test pick', tier: 2, cost: 800, from: 'tSword', ad: 40, pen: 10, mpen: 10, fpen: 12, fmpen: 9 },
  tCoat: { name: 'Test coat', tier: 1, cost: 400, hp: 200, armor: 20, mr: 15, regen: 4, ten: 20, hsp: 10 },
  tRing: { name: 'Test ring', tier: 1, cost: 400, mana: 200, mreg: 3, haste: 10, ms: 40 },
  tHorn: { name: 'Test horn', tier: 3, cost: 1600, ten: 50, tStill: { dur: 2, cd: 60 } },
  tCap: { name: 'Test cap', tier: 1, cost: 300, hp: 50 }, tBag: { name: 'Test bag', tier: 1, cost: 300, hp: 50 }, tPin: { name: 'Test pin', tier: 1, cost: 300, hp: 50 } });
