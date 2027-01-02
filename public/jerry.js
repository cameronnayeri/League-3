'use strict';
/* Jerry's second kit: everything he does starts as oil and lights itself. Cameron's. Files and code call him smokey.
   Oil slows, fire burns. His passive is in here: a basic attack on anybody standing in his oil lights that oil. Every ability has its own moment when it turns from one to the other, and fire that touches oil lights it early.
   The switch is vKind, 1 the first kit (in champs.js), 2 this one, which he starts with. An ability with no card in its file yet keeps the one of the first kit.

   Every ability is three files of its own, so several people can work at once and never touch the same file:
     public/jerry/q.js      its rules, numbers, card, bot and what Shift shows          (w.js, e.js, r.js)
     public/fx/jerry-q.js   how it looks and sounds. Explained at the top of public/fx/jerry-kit.js
     test/jerry-q.js        its test

   ---------- what a rules file gives ----------
     (root.JerryParts ||= {}).q = {
       card: ['Name', 'What it does'],                     words on the card. No em dashes. Without a card the whole file is off
       cd: [9, 8, 7, 6, 5],                                 seconds by rank. Three for R
       dmg: { q3: ['Damage', [by rank], { ad: .5 }] },      names start with the letter and must not be one the first kit has (q, w, e, r, r2)
       kit: { qFar: ['Q range', 600, ' units'] },           every other number, each is a slider. The same goes for these names. qFar is the range on the card
       quiet: ['qRest2'],                                   numbers that are not on the card
       ai: ['lead', 900, 900, .25],                         how a bot uses it, see the top of champs.js
       aim: (K, u, w, c) => ...,                            what Shift and the key show, see the top of aims.js
       make: (A, oil) => ({ q(u, c) { ... }, tick(u) { ... }, speed(u, v) { ... }, spark(u, t) { ... } })
     };
   make can also give again(u), the seconds left to press the key a second time, and wait(u, t): true means a bot does not do that yet.
   ways: K => ({ text, hide, far })   for an ability that can be switched between several ways (Q): other words for the card, numbers that are not on it then, its range. Each is optional
   spark: a basic attack of his just hit t. For oil that is not a zone on the ground, like the twister: light it when t is in it. On the server only.
   make gets the tools A of the engine (see champs.js) and the oil below. tick runs only while he plays this kit. W and E start their cooldown themselves: A.cd(u, 'e').

   ---------- the oil and the fire, the same for both kits ----------
     oil.pour(u, 'slick', x, y, r, life, slow in %, { fuse, hurt, burns })   a spot of oil. 'oil' has a ring and a can in it, 'slick' is a piece of a trail
                                     fuse: seconds until it lights by itself. hurt: its damage in dmg, each half second ('e2'). burns: how long the fire stays. On the server only: if (!A.CL)
     oil.light(u, z)                 lights a spot of oil now
     oil.hot(u, { x, y, r })         is fire touching this circle. Oil that flies asks this every step, and turns to fire when it is true
     oil.oils(u)                     all his oil on the ground
     oil.hurts(u, t, damage, 'q')    damage from fire. The letter says which one it was
     oil.scorch(u, t, 'r3')          damage over time: at most once each half second on each enemy, however often it is called
   A shot that is on fire has lit: 1 and its size in w, then oil it touches catches by itself.
   Oil and fire that fly are two shots: when the oil one is done it starts the other. Everybody sees the right one then, and nothing has to be added in net.js. */
(root => {
const KEYS = 'qwer';
if (typeof require === 'function' && typeof window === 'undefined') for (const k of KEYS) require(`./jerry/${k}.js`);
const parts = root.JerryParts, has = k => !!(parts[k] && parts[k].card);

const join = (make, A) => {
  const old = make(A), by = {}, neu = u => A.k(u).vKind === 2;
  for (const k of KEYS) if (has(k)) by[k] = parts[k].make(A, old.oil);
  const all = Object.values(by), H = { ...old };
  for (const k in by) H[k] = (u, c) => (neu(u) ? by[k] : old)[k](u, c);
  H.tick = u => { old.tick(u); if (neu(u)) for (const p of all) if (p.tick) p.tick(u); };
  H.landed = (u, t) => {
    if (!neu(u) || A.CL) return;
    for (const z of old.oil.oils(u)) if (Math.hypot(z.x - t.x, z.y - t.y) < z.r + t.r * .5) old.oil.light(u, z);
    for (const p of all) if (p.spark) p.spark(u, t);
  };
  /* a key that can be pressed again, and when a bot does that */
  H.again = (u, k) => (neu(u) && by[k] ? by[k].again ? by[k].again(u) : 0 : old.again(u, k));
  H.leads = KEYS.split('').filter(k => has(k) && parts[k].leads).join('');
  H.wait = (u, k, t) => !!(neu(u) && by[k] && by[k].wait && H.again(u, k) > 0 && by[k].wait(u, t));
  H.speed = (u, v) => { v = old.speed(u, v); if (neu(u)) for (const p of all) if (p.speed) v = p.speed(u, v); return v; };
  return H;
};

/* o: his block in champs.js, with the first kit */
const kit = o => {
  const c = { ...o, kit: { vKind: ['Kit (the new one is 2)', 2, ' of 2'], ...o.kit }, dmg: { ...o.dmg }, quiet: ['vKind', ...o.quiet], only: { p: 1, p2: 1, pTime: 1, pBoth: 1 }, ways: {}, cd2: {}, ai2: {}, make: A => join(o.make, A),
    passive2: ['Chain smoker', 'Hitting an enemy who stands in his oil with a basic attack lights the oil. Works on champions, minions and camps. Any fire that touches oil lights it too.'] };
  for (const k of KEYS) {
    if (!has(k)) continue;
    const p = parts[k];
    for (const from of ['dmg', 'kit']) {
      for (const id in o[from]) if (id[0] === k) c.only[id] = 1;
      for (const id in p[from]) { if (id in c[from] || id[0] !== k) throw new Error(`jerry/${k}.js: ${id} needs another name`); c[from][id] = p[from][id]; c.only[id] = 2; }
    }
    c[k + '2'] = p.card; c.cd2[k] = p.cd; c.quiet.push(...(p.quiet || []));
    if (p.ai) c.ai2[k] = p.ai;
    if (p.ways) c.ways[k] = p.ways;
  }
  return c;
};
/* what Shift shows, for aims.js */
const aims = old => Object.fromEntries([...KEYS].map(k => [k, (K, u, w, c, two) => two && has(k) ? parts[k].aim ? parts[k].aim(K, u, w, c) : 'now' : old[k](K, u, w, c, two)]));
root.Jerry = { kit, aims };
if (typeof module !== 'undefined') module.exports = root.Jerry;
})(typeof window !== 'undefined' ? window : globalThis);
