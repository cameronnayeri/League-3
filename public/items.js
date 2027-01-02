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
  breg: ['Base mana regen', 'base mana regen', 2000, 5, '%', v => `+${v}% base mana regen`],
  mreg: ['Mana regen', 'mana a second', 100, .5, '', v => `+${v} mana a second`],
  armor: ['Armor', 'armor', 300, 1, '', v => `+${v} armor`],
  mr: ['Magic resist', 'magic resist', 300, 1, '', v => `+${v} magic resist`],
  hsp: ['Heal and shield', 'heal and shield power', 100, 1, '%', v => `+${v}% heal and shield power`],
  ten: ['Tenacity', 'tenacity', 60, 1, '%', v => `+${v}% tenacity`],
  haste: ['Haste', 'haste', 200, 1, '', v => `+${v} ability haste`],
  ms: ['Speed', 'move speed', 400, 5, '', v => `+${v} move speed`],
  msp: ['Speed %', 'move speed', 100, 1, '%', v => `+${v}% move speed`] };
/* Gold efficiency: an item that costs 3000 gives stats worth 120% of that, 3600 gold, with its passive or active on top. What a point of each
   stat is worth, from League's chart. hreg and breg are for 1% of base health and mana regen, msp for 1% move speed (the average on League's wiki, it was
   not on the chart). Life steal, tenacity, crit, attack speed, pen and hsp are for 1% too. regen and mreg, a flat amount a second, have no price */
const WORTH = { ad: 35, haste: 50, ap: 20, armor: 20, mr: 20, hp: 8 / 3, mana: 1, hreg: 3, breg: 4, crit: 40, as: 25, ms: 12, pen: 41.666667, hsp: 50, fpen: 30, steal: 53.55, fmpen: 46.666667, mpen: 46.15, ten: 10.333334, msp: 65.105 };
/* Rend and Erode count as the armor pen or magic pen they are at full stacks */
const worthOf = i => Object.keys(WORTH).reduce((a, k) => a + (i[k] || 0) * WORTH[k], 0) + (i.rend ? i.rend.by * i.rend.max * WORTH.pen : 0) + (i.erode ? i.erode.by * i.erode.max * WORTH.mpen : 0);
/* Passives and actives.
   key: { name, use: 1 if it is an active, p: its numbers as [name of the slider, highest, step, unit], say: v => the words, from the numbers as they are now }
   u.eff[key] has the numbers of one somebody owns, and in which item it sits. What it does goes in engine.js: an active in useItem(), a passive
   where its moment happens: wear() for every step, pained() when they are hurt, landed() when their basic attack hits, dealt() for any damage
   they do.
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
  rally: { name: 'Rally', use: 1, p: { n: ['shield at level 1', 1000, 5, ''], lv: ['shield added per level', 100, 1, ''], reach: ['reach', 3000, 50, ' units'], dur: ['time', 20, .5, ' s'], cd: ['cooldown', 600, 5, ' s'] }, say: v => `You and allies within ${v.reach} units get a shield of ${v.n}, and ${v.lv} more for each of your levels after the first, for ${v.dur} s. ${v.cd} s cooldown.` },
  whirl: { name: 'Whirl', use: 1, p: { n: ['damage', 500, 5, ''], miss: ['missing health healed', 100, 1, '%'], ad: ['damage stat healed', 200, 5, '%'], reach: ['reach', 1000, 25, ' units'], cd: ['cooldown', 300, 1, ' s'] }, say: v => `Swing in a circle around you for ${v.n} physical damage. For each enemy champion hit, heal ${v.miss}% of your missing health plus ${v.ad}% of your damage stat. ${v.cd} s cooldown.` },
  venom: { name: 'Venom', use: 1, p: { dur: ['time', 30, .5, ' s'], by: ['smaller shields', 100, 5, '%'], last: ['venom lasts', 30, .5, ' s'], cd: ['cooldown', 300, 1, ' s'] }, say: v => `For ${v.dur} s, damaging an enemy champion gives them venom for ${v.last} s: shields they get are ${v.by}% smaller. If they had no venom yet, the shields they already have shrink by ${v.by}% too. ${v.cd} s cooldown.` },
  rend: { name: 'Rend', p: { by: ['less armor a stack', 50, .5, '%'], max: ['stacks', 50, 1, ''], dur: ['stacks last', 30, .5, ' s'], gap: ['time between stacks', 10, .1, ' s'] }, say: v => `Your physical damage gives enemy champions a stack for ${v.dur} s, at most one every ${v.gap} s. Each takes ${v.by}% of their armor, up to ${v.max} stacks.` },
  cleave: { name: 'Cleave', p: { by: ['damage to the others', 200, 5, '%'], reach: ['reach', 1000, 25, ' units'], far: ['share for ranged champions', 100, 5, '%'] }, say: v => `Your basic attacks also deal ${v.by}% of their damage to enemies within ${v.reach} units of whoever you hit. Ranged champions do ${v.far}% of that.` },
  chase: { name: 'Chase', p: { ms: ['move speed', 200, 5, ''], dur: ['time', 20, .5, ' s'] }, say: v => `Your basic attacks give you ${v.ms} move speed for ${v.dur} s.` },
  surge: { name: 'Surge', p: { by: ['more ability damage a stack', 50, .5, '%'], max: ['stacks', 50, 1, ''], dur: ['stacks last', 30, .5, ' s'], heal: ['heal at full stacks', 50, .5, '% max health'] }, say: v => `Hitting an enemy with an ability gives a stack for ${v.dur} s, once for each ability. Each makes your abilities deal ${v.by}% more damage, up to ${v.max} stacks. Another one at ${v.max} stacks heals ${v.heal}% of your max health.` },
  blight: { name: 'Blight', use: 1, p: { dur: ['time', 30, .5, ' s'], cut: ['less healing', 100, 5, '%'], last: ['less healing lasts', 30, .5, ' s'], cd: ['cooldown', 300, 1, ' s'] }, say: v => `For ${v.dur} s, your magic damage also gives enemy champions ${v.cut}% less healing for ${v.last} s. ${v.cd} s cooldown.` },
  glide: { name: 'Glide', p: { ms: ['move speed', 200, 5, ''], dur: ['time', 20, .5, ' s'] }, say: v => `Dealing magic damage gives you ${v.ms} move speed for ${v.dur} s.` },
  trade: { name: 'Trade', p: { hp: ['mana spent comes back as health', 200, 5, '%'], mana: ['damage taken comes back as mana', 200, 5, '%'] }, say: v => `Heal ${v.hp}% of the mana you spend. ${v.mana}% of the damage you take comes back as mana.` },
  erode: { name: 'Erode', p: { by: ['less magic resist a stack', 50, .5, '%'], max: ['stacks', 50, 1, ''], dur: ['stacks last', 30, .5, ' s'], gap: ['time between stacks', 10, .1, ' s'] }, say: v => `Your magic damage gives enemy champions a stack for ${v.dur} s, at most one every ${v.gap} s. Each takes ${v.by}% of their magic resist, up to ${v.max} stacks.` },
  delay: { name: 'Delay', use: 1, p: { dur: ['time', 30, .5, ' s'], by: ['physical damage held back', 100, 5, '%'], less: ['less of it after a kill or assist', 100, 5, '%'], cd: ['cooldown', 300, 1, ' s'] }, say: v => `For ${v.dur} s you take ${v.by}% less physical damage. When it ends you take all that was held back, or ${v.less}% less of it if you got a kill or an assist meanwhile. ${v.cd} s cooldown.` },
  lifeline: { name: 'Lifeline', p: { below: ['works below', 100, 5, '% health'], n: ['shield', 2000, 10, ''], ad: ['bonus damage stat as shield', 500, 10, '%'], dur: ['time', 20, .5, ' s'], cd: ['cooldown', 300, 5, ' s'] }, say: v => `Damage that would take you below ${v.below}% health first gives you a shield of ${v.n} plus ${v.ad}% of your bonus damage stat for ${v.dur} s. It only stops magic damage. ${v.cd} s cooldown.` },
  statue: { name: 'Statue', use: 1, p: { dur: ['time', 10, .1, ' s'], cd: ['cooldown', 600, 5, ' s'] }, say: v => `For ${v.dur} s nothing can target or hurt you, and you can do nothing. Stops whatever you were casting. ${v.cd} s cooldown.` },
  ward: { name: 'Spell shield', p: { wait: ['wait', 120, 1, ' s'] }, say: v => `After ${v.wait} s without taking damage, the next enemy ability that hits you does nothing to you.` },
  sprint: { name: 'Sprint', use: 1, p: { by: ['faster', 200, 5, '%'], dur: ['time', 20, .5, ' s'], cd: ['cooldown', 300, 1, ' s'] }, say: v => `Move ${v.by}% faster for ${v.dur} s. ${v.cd} s cooldown.` },
  vanish: { name: 'Vanish', p: { dur: ['time', 20, .25, ' s'] }, say: v => `A kill or assist makes you invisible for ${v.dur} s.` },
  hone: { name: 'Hone', p: { up: ['more bonus damage', 200, 1, '%'] }, say: v => `Your bonus damage is ${v.up}% higher.` },
  underdog: { name: 'Underdog', p: { by: ['more ability damage', 100, 1, '%'] }, say: v => `Your abilities deal ${v.by}% more damage to enemies with more max health than you.` },
  siege: { name: 'Siege', p: { by: ['target max health as damage', 100, 1, '%'] }, say: v => `After a kill or assist, your next basic attack on a tower, the dragon or baron also deals ${v.by}% of its max health.` },
  finisher: { name: 'Finisher', p: { below: ['works below', 100, 5, '% health'], by: ['more magic damage', 100, 1, '%'] }, say: v => `Your magic damage is ${v.by}% higher against enemies below ${v.below}% health. Of a hit that takes them below it, only the part below it counts.` },
  scout: { name: 'Scout', p: { far: ['further away than', 3000, 50, ' units'], dur: ['time', 30, .5, ' s'] }, say: v => `Magic damage to an enemy champion more than ${v.far} units away reveals them for ${v.dur} s.` },
  insight: { name: 'Insight', p: { by: ['missing mana back', 100, 5, '%'] }, say: v => `Leveling up gives back ${v.by}% of your missing mana.` },
  amplify: { name: 'Amplify', p: { up: ['more ability power', 200, 1, '%'] }, say: v => `All your ability power is ${v.up}% higher.` },
  reap: { name: 'Reap', p: { by: ['damage to the others', 200, 5, '%'], reach: ['reach', 1000, 25, ' units'], far: ['share for ranged champions', 100, 5, '%'] }, say: v => `Your basic attacks also deal ${v.by}% of their damage to enemies within ${v.reach} units of whoever you hit, and your life steal works on it. Ranged champions do ${v.far}% of that.` },
  unshackle: { name: 'Unshackle', use: 1, p: { cd: ['cooldown', 300, 5, ' s'] }, say: v => `Ends every stun, root, slow, charm and fear on you. Also works while stunned, but not on knock ups. ${v.cd} s cooldown.` },
  brim: { name: 'Overflow', p: { n: ['largest shield at level 1', 1000, 10, ''], lv: ['added per level', 100, 1, ''], dur: ['time', 60, 1, ' s'] }, say: v => `Healing above your max health turns into a shield of up to ${v.n}, and ${v.lv} more for each level after the first. It lasts ${v.dur} s after the last heal. Health regen does not count.` },
  rebirth: { name: 'Rebirth', p: { dur: ['time on the ground', 20, .5, ' s'], hp: ['health after it', 100, 5, '%'], mana: ['mana after it', 100, 5, '%'], cd: ['cooldown', 900, 10, ' s'] }, say: v => `Instead of dying you fall down for ${v.dur} s, where nothing can target or hurt you. Then you stand up with ${v.hp}% health and ${v.mana}% mana. ${v.cd} s cooldown.` },
  bulwark: { name: 'Bulwark', p: { below: ['works below', 100, 5, '% health'], n: ['shield at level 1', 2000, 10, ''], lv: ['shield added per level', 200, 1, ''], dur: ['time', 20, .5, ' s'], cd: ['cooldown', 300, 5, ' s'] }, say: v => `Damage that would take you below ${v.below}% health first gives you a shield of ${v.n}, and ${v.lv} more for each level after the first, for ${v.dur} s. ${v.cd} s cooldown.` },
  recharge: { name: 'Recharge', p: { by: ['max mana back', 100, 1, '%'], hold: ['ready for', 30, .5, ' s'], cd: ['cooldown', 60, .5, ' s'] }, say: v => `After you use an ability, your next basic attack on an enemy champion within ${v.hold} s gives back ${v.by}% of your max mana. ${v.cd} s cooldown.` },
  sharp: { name: 'Sharp', p: { by: ['more crit damage', 200, 5, '%'] }, say: v => `Your crits deal ${v.by}% more of your damage.` },
  toppler: { name: 'Toppler', p: { by: ['more basic attack damage', 100, 1, '%'] }, say: v => `Your basic attacks deal ${v.by}% more damage to enemies with more max health than you.` },
  collect: { name: 'Collect', p: { below: ['kills below', 50, 1, '% health'], gold: ['gold for a champion', 500, 5, ''] }, say: v => `Damage of yours that leaves an enemy champion below ${v.below}% health kills them. Every champion you kill gives ${v.gold} more gold.` },
  longshot: { name: 'Longshot', use: 1, p: { more: ['more attack range', 1000, 10, ' units'], dur: ['time', 30, .5, ' s'], cd: ['cooldown', 300, 1, ' s'] }, say: v => `Your basic attacks reach ${v.more} units further for ${v.dur} s. ${v.cd} s cooldown.` },
  inspire: { name: 'Inspire', p: { by: ['faster attacks', 200, 5, '%'], dur: ['time', 30, .5, ' s'] }, say: v => `When you heal, shield or strengthen an ally champion, they attack ${v.by}% faster for ${v.dur} s.` },
  font: { name: 'Downpour', use: 1, p: { n: ['heal at level 1', 1000, 10, ''], lv: ['heal added per level', 100, 1, ''], ap: ['plus ability power', 200, 5, '%'], delay: ['comes after', 10, .25, ' s'], r: ['size of the circle', 2000, 25, ' units'], reach: ['reach', 5000, 50, ' units'], cd: ['cooldown', 300, 5, ' s'] }, say: v => `Mark a circle at your cursor, up to ${v.reach} units away. After ${v.delay} s it heals every ally champion inside, you too, for ${v.n}, ${v.lv} more for each of your levels after the first and ${v.ap}% of your ability power. ${v.cd} s cooldown.` },
  mercy: { name: 'Mercy', use: 1, p: { reach: ['reach', 3000, 25, ' units'], fly: ['time to get there', 3, .05, ' s'], cd: ['cooldown', 300, 5, ' s'] }, say: v => `Point at an ally champion within ${v.reach} units, or at yourself. After ${v.fly} s it ends every stun, root, slow, charm and fear on them, but not knock ups. You cannot use it while stunned. ${v.cd} s cooldown.` },
  gust: { name: 'Tailwind', use: 1, p: { by: ['move speed', 200, 5, '%'], dur: ['time', 30, .5, ' s'], reach: ['reach', 3000, 50, ' units'], cd: ['cooldown', 300, 5, ' s'] }, say: v => `You and ally champions within ${v.reach} units move ${v.by}% faster for ${v.dur} s. ${v.cd} s cooldown.` },
  bloom: { name: 'Bloom', p: { up: ['more heal and shield power', 200, 5, '%'] }, say: v => `All your heal and shield power is ${v.up}% higher.` },
  surefoot: { name: 'Surefoot', p: { by: ['weaker slows', 100, 5, '%'] }, say: v => `Slows on you are ${v.by}% weaker. Charms and fears are not.` } };
/* key: { name, tier, cost, from, stats, extras }, see the top. The names are Clug's stand ins: tier, stats, and a number for items with the same stats */
const T1 = { tier: 1, cost: 400 }, T2 = { tier: 2, cost: 1200, boots: 1 }, T3 = { tier: 3, cost: 3000 }, BLAZE = { n: 6, lv: .5, every: .5, reach: 325 }, VENOM = { dur: 6, by: 50, last: 3, cd: 30 }, BLIGHT = { dur: 6, cut: 50, last: 4, cd: 30 }, CLEAVE = { by: 40, reach: 250, far: 50 }, HELP = { ap: 45, haste: 18, breg: 225, hsp: 18 };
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
  hparmrhaste2: { name: 'Tier 3 HP AR MR Haste #2', ...T3, hp: 525, armor: 35, mr: 35, haste: 16, rally: { n: 90, lv: 12, reach: 700, dur: 3, cd: 60 } },
  /* ---------- damage ---------- */
  hpad1: { name: 'Tier 3 HP AD #1', ...T3, ad: 51, hp: 680, whirl: { n: 50, miss: 10, ad: 25, reach: 300, cd: 15 } },
  hpadhaste1: { name: 'Tier 3 HP AD Haste #1', ...T3, ad: 37, hp: 490, haste: 20, venom: { ...VENOM } },
  hpad2: { name: 'Tier 3 HP AD #2', ...T3, ad: 34, hp: 435, rend: { by: 5, max: 6, dur: 5, gap: 1 } },
  hpadas1: { name: 'Tier 3 HP AD AS #1', ...T3, ad: 33, hp: 450, as: 50, cleave: { ...CLEAVE } },
  hpadms1: { name: 'Tier 3 HP AD %MS #1', ...T3, ad: 48, hp: 620, msp: 4, chase: { ms: 10, dur: 4 } },
  adar1: { name: 'Tier 3 AD AR #1', ...T3, ad: 51, armor: 91, delay: { dur: 6, by: 30, less: 50, cd: 45 } },
  admrten1: { name: 'Tier 3 AD MR Tenacity #1', ...T3, ad: 47, mr: 82, ten: 30, lifeline: { below: 30, n: 150, ad: 150, dur: 4, cd: 60 } },
  /* L is lethality, which is flat armor pen */
  adlms1: { name: 'Tier 3 AD L %MS #1', ...T3, ad: 48, fpen: 55, msp: 4, sprint: { by: 30, dur: 4, cd: 45 } },
  adl1: { name: 'Tier 3 AD L #1', ...T3, ad: 52, fpen: 59, venom: { ...VENOM } },
  adl2: { name: 'Tier 3 AD L #2', ...T3, ad: 52, fpen: 59, hone: { up: 10 } },
  adlhaste1: { name: 'Tier 3 AD L Haste #1', ...T3, ad: 38, fpen: 42, haste: 20, vanish: { dur: 1 } },
  adlhaste2: { name: 'Tier 3 AD L Haste #2', ...T3, ad: 38, fpen: 42, haste: 20, siege: { by: 15 } },
  adpen1: { name: 'Tier 3 AD %ARpen #1', ...T3, ad: 52, pen: 43, underdog: { by: 5 } },
  /* ---------- ability power ---------- */
  hpap1: { name: 'Tier 3 HP AP #1', ...T3, ap: 90, hp: 675, surge: { by: 3, max: 4, dur: 6, heal: 2 } },
  hpaphaste1: { name: 'Tier 3 HP AP Haste #1', ...T3, ap: 65, hp: 490, haste: 20, blight: { ...BLIGHT } },
  hpaphastems1: { name: 'Tier 3 HP AP Haste %MS #1', ...T3, ap: 59, hp: 435, haste: 20, msp: 4, glide: { ms: 10, dur: 4 } },
  hpmanaap1: { name: 'Tier 3 HP Mana AP #1', ...T3, ap: 60, hp: 450, mana: 1200, trade: { hp: 30, mana: 10 } },
  hpap2: { name: 'Tier 3 HP AP #2', ...T3, ap: 55, hp: 420, erode: { by: 5, max: 6, dur: 5, gap: 1 } },
  apar1: { name: 'Tier 3 AP AR #1', ...T3, ap: 90, armor: 90, statue: { dur: 2.5, cd: 90 } },
  apmrten1: { name: 'Tier 3 AP MR Tenacity #1', ...T3, ap: 83, mr: 82, ten: 30, ward: { wait: 30 } },
  /* MP is flat magic pen */
  apmp1: { name: 'Tier 3 AP MP #1', ...T3, ap: 89, fmpen: 39, finisher: { below: 30, by: 10 } },
  apmp2: { name: 'Tier 3 AP MP #2', ...T3, ap: 89, fmpen: 39, scout: { far: 600, dur: 4 } },
  apmana1: { name: 'Tier 3 AP Mana #1', ...T3, ap: 110, mana: 1400, insight: { by: 20 } },
  apms1: { name: 'Tier 3 AP %MS #1', ...T3, ap: 167, msp: 4, glide: { ms: 10, dur: 4 } },
  aphaste1: { name: 'Tier 3 AP Haste #1', ...T3, ap: 130, haste: 20, blight: { ...BLIGHT } },
  aphastemana1: { name: 'Tier 3 AP Haste Mana #1', ...T3, ap: 65, haste: 20, mana: 1300, insight: { by: 20 } },
  ap1: { name: 'Tier 3 AP #1', ...T3, ap: 180, amplify: { up: 20 } },
  apmpen1: { name: 'Tier 3 AP %Mpen #1', ...T3, ap: 90, mpen: 39, underdog: { by: 5 } },
  /* ---------- life steal and crit. Crit is always 25% ---------- */
  adls1: { name: 'Tier 3 AD LS #1', ...T3, ad: 51, steal: 34, reap: { ...CLEAVE } },
  admr1: { name: 'Tier 3 AD MR #1', ...T3, ad: 51, mr: 91, unshackle: { cd: 90 } },
  adls2: { name: 'Tier 3 AD LS #2', ...T3, ad: 51, steal: 34, brim: { n: 50, lv: 15, dur: 15 } },
  adar2: { name: 'Tier 3 AD AR #2', ...T3, ad: 51, armor: 91, rebirth: { dur: 4, hp: 50, mana: 100, cd: 300 } },
  adcrit1: { name: 'Tier 3 AD Crit #1', ...T3, ad: 74, crit: 25, bulwark: { below: 30, n: 150, lv: 20, dur: 4, cd: 60 } },
  adcrithaste1: { name: 'Tier 3 AD Crit Haste #1', ...T3, ad: 46, crit: 25, haste: 20, recharge: { by: 2, hold: 5, cd: 2 } },
  adcrit2: { name: 'Tier 3 AD Crit #2', ...T3, ad: 74, crit: 25, sharp: { by: 25 } },
  adcritpen1: { name: 'Tier 3 AD Crit %ARpen #1', ...T3, ad: 36, crit: 25, pen: 32, toppler: { by: 5 } },
  adcritl1: { name: 'Tier 3 AD Crit L #1', ...T3, ad: 38, crit: 25, fpen: 42, collect: { below: 5, gold: 25 } },
  critasms1: { name: 'Tier 3 Crit AS %MS #1', ...T3, crit: 25, as: 94, msp: 4, chase: { ms: 20, dur: 4 } },
  critasms2: { name: 'Tier 3 Crit AS %MS #2', ...T3, crit: 25, as: 94, msp: 4, longshot: { more: 100, dur: 6, cd: 45 } },
  /* ---------- support: these may have up to 30 haste ---------- */
  aphsp1: { name: 'Tier 3 AP Haste Regen HSP #1', ...T3, ...HELP, inspire: { by: 30, dur: 4 } },
  aphsp2: { name: 'Tier 3 AP Haste Regen HSP #2', ...T3, ...HELP, font: { n: 100, lv: 10, ap: 40, delay: 2, r: 500, reach: 1500, cd: 90 } },
  aphsp3: { name: 'Tier 3 AP Haste Regen HSP #3', ...T3, ...HELP, mercy: { reach: 700, fly: .25, cd: 90 } },
  aphsp4: { name: 'Tier 3 AP Haste Regen HSP #4', ...T3, ...HELP, gust: { by: 30, dur: 4, reach: 700, cd: 60 } },
  aphsp5: { name: 'Tier 3 AP Haste Regen HSP #5', ...T3, ...HELP, bloom: { up: 20 } },
  /* ---------- boots: tier 2, stats worth 110% of the price (not the pair that only gives speed). boots: 1 means one pair each, see deal() in engine.js ---------- */
  msmrten: { name: 'Tier 2 MS MR Tenacity', ...T2, ms: 45, mr: 20, ten: 37 },
  msmp: { name: 'Tier 2 MS MP', ...T2, ms: 45, fmpen: 17 },
  msar: { name: 'Tier 2 MS AR', ...T2, ms: 45, armor: 39 },
  msas: { name: 'Tier 2 MS AS', ...T2, ms: 45, as: 31 },
  mshaste: { name: 'Tier 2 MS Haste', ...T2, ms: 45, haste: 16 },
  ms1: { name: 'Tier 2 MS', ...T2, ms: 65, surefoot: { by: 25 } },
  /* ---------- to start with: tier 1, stats worth 150% of the price ---------- */
  adhpls: { name: 'Tier 1 AD HP LS', ...T1, ad: 8, hp: 80, steal: 2 },
  aphpreg: { name: 'Tier 1 AP HP Mana regen', ...T1, ap: 16, hp: 75, breg: 20 },
  hpreg: { name: 'Tier 1 HP Regen', ...T1, hp: 112, hreg: 100 } };
/* how the shop lays them out: [name, rows], up to four items a row. Once items are built from others a row is tier 1 to tier 4, and the tiers stand
   over them. While it is empty the shop says that there are no items yet */
const SHELVES = [
  ['Start', [['adhpls', 'aphpreg', 'hpreg']]],
  ['Tank', [['hpar1', 'hparhastereg1', 'hparms1', 'arhastemana1'], ['hpmr1', 'hpmrreg1', 'mrmsten1', 'mrhastemana1'], ['hparmr1', 'hparmr2', 'hparmrhaste1', 'hparmrhaste2'], ['hpreg1']]],
  ['Damage', [['hpad1', 'hpad2', 'hpadhaste1', 'hpadas1'], ['hpadms1', 'adar1', 'admrten1', 'adpen1'], ['adl1', 'adl2', 'adlhaste1', 'adlhaste2'], ['adlms1', 'adls1', 'adls2', 'admr1'], ['adar2']]],
  ['Crit', [['adcrit1', 'adcrit2', 'adcrithaste1', 'adcritpen1'], ['adcritl1', 'critasms1', 'critasms2']]],
  ['Power', [['hpap1', 'hpap2', 'hpaphaste1', 'hpaphastems1'], ['hpmanaap1', 'apar1', 'apmrten1', 'ap1'], ['apmp1', 'apmp2', 'apmpen1', 'apms1'], ['apmana1', 'aphaste1', 'aphastemana1']]],
  ['Support', [['aphsp1', 'aphsp2', 'aphsp3', 'aphsp4'], ['aphsp5']]],
  ['Boots', [['msmrten', 'msmp', 'msar', 'msas'], ['mshaste', 'ms1']]]];
/* what an item gives, worded from its current numbers */
const statsOf = i => Object.keys(STATS).filter(k => i[k]).map(k => STATS[k][5](i[k])), extrasOf = i => Object.keys(EXTRAS).filter(k => i[k]).map(k => ({ k, name: EXTRAS[k].name, use: !!EXTRAS[k].use, text: EXTRAS[k].say(i[k]) }));
const noteOf = i => statsOf(i).join(', '), mainOf = i => Object.keys(i).filter(k => STATS[k]).find((k, n, all) => !(i.boots && k === 'ms' && all.length > 1)) || 'ad';
/* everything below an item in its chain, and whether two items are in one chain */
const below = (I, k) => { const out = []; for (let q = I[k] && I[k].from; q && I[q] && !out.includes(q); q = I[q].from) out.push(q); return out; };
root.Items = { WORTH, worthOf, ITEMS, STATS, EXTRAS, SHELVES, statsOf, extrasOf, noteOf, mainOf, below };
})(typeof window !== 'undefined' ? window : globalThis);
if (typeof module !== 'undefined') module.exports = globalThis.Items;
