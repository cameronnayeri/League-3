'use strict';
/* Rook, the cowgirl with the repeater. Cameron's. Files and code call her crow, her first name.
   This file is the base: the shots in her gun, her passive, and how her four abilities are put together. champs.js adds her to the cast.

   Every ability is two files of its own, so four people can work at once and never touch the same file:
     public/crow/q.js      its rules, numbers, card, bot and what Shift shows          (w.js, e.js, r.js)
     public/fx/crow-q.js   how it looks and sounds. Explained at the top of public/fx/crow-kit.js
   and a test, test/crow-q.js.

   ---------- what a rules file gives ----------
     (root.CrowParts ||= {}).q = {
       card: ['Name', 'What it does'],                     words on the card. No em dashes
       cd: [9, 8, 7, 6, 5],                                 seconds by rank. Three for R. They get sliders by themselves
       dmg: { q: ['Damage', [by rank], { ad: .5 }] },       see the top of champs.js. Names start with the letter of the ability: q, q2
       kit: { qLen: ['Q range', 600, ' units'] },           every other number, each is a slider. Names start with the letter too
       quiet: ['qRest'],                                    numbers that are not on the card
       ai: ['at', 550],                                     how a bot uses it, see the top of champs.js. Without it bots leave it alone
       aim: (K, u, w, c) => ...,                            what Shift and the key show, see the top of aims.js. Without it: nothing
       make: (A, gun) => ({ q(u, c) { ... }, landed(u, t, d, s) { ... }, ... })
     };
   make gets the tools A of the engine (see champs.js) and gun (below). It returns the key itself, and any of the hooks champs.js lists.
   Several abilities can have the same hook: all of them run, and power, hurt, rate and speed pass their number on from one to the next
   (here rate gets it too: rate(u, v)). need, again, gap, lit, wait, charged and target are only asked for the ability's own key.
   own: true means the ability starts its cooldown itself with A.cd(u, 'q'). mid: true: it can be used in the middle of a roll. leads: true: bots also aim its second press ahead.
   Not done(): stT belongs to nobody here. Use the two timers below and count them down in tick(u), which runs on the server and on her own page.

   ---------- the gun ----------
     gun.left(u)      shots left, 0 to gun.size(u). 0 only while she reloads
     gun.loading(u)   seconds until the reload is done, 0 when she is not reloading
     gun.reload(u)    full again at once, and a reload that is running stops (for E)
     gun.start(u)     starts the normal reload, which takes pLoad seconds. It starts by itself after the last shot,
                      and when she has not shot or used an ability for pIdle seconds, but not while the special bullet is in
     gun.arm(u)       the special bullet goes in as the last shot (for R). It stays through reloads until it is fired, or gun.disarm(u)
     gun.armed(u)     true while it is in the gun
     gun.skip(u)      straight to the last shot (for E): one shot left, no reload. She cannot fire for pCock seconds, with the show event
                      'crowcock', so the others get a warning. False and nothing happens while the special bullet is not in
     gun.pistol(u)    true while her second Q has the pistol out: her shots come from that and use none of these, and gun.away(u) puts it away
     gun.six(u)       true when she fights with the revolver, which is then her only gun (see below)
     gun.two(u)       true while the second kind of R has a revolver in each hand. She then fights with revolvers whatever her weapon is
     gun.special(u)   true when the next shot is the special one. In power(u, t, d) this is about the shot that leaves now
   A shot knows which one it was: in loosed(u, t, s) and landed(u, t, d, s), s.nth counts from 1 and s.special is 1 for the special bullet.
   Abilities do not use up shots. The normal shots are all equal.

   ---------- what is sent to everybody ----------
   These are on u on every page, also for the effects. Her own page works them out at once and the server corrects it. Nothing to add in net.js:
     u.crN shots left   u.crT seconds left of a reload   u.crL 1 while the special bullet is in   u.crC seconds until the crow is back, 0: on her hat
     u.crE free for E   u.crR free for R                 any number that is not negative, like the seconds left to roll again
     u.crD seconds left with two revolvers (the second kind of R), u.crDS second shots left, -1 is no limit
     u.crP pistol shots left   u.crPT seconds the pistol stays in her hand, also a moment after its last shot
   Show events (A.show(u, 'crow...')) and zones (A.zone) are sent by themselves too. Their names start with crow and the letter: crowqhit.
   Show events from here: crowload { d } a reload starts, crowloaded it is done, crowcock { d } skip, crowoff and crowback the crow leaves and returns. */
(root => {
const T = 1 / 60, KEYS = 'qwer';
if (typeof require === 'function' && typeof window === 'undefined') for (const k of KEYS) require(`./crow/${k}.js`);
const parts = root.CrowParts;

/* ---------- her revolver, what she starts with, and no repeater ---------- */
/* Picked like other colors (chromas.js), so it is each player's own and both can be in one match. All her numbers are the same except pSix, the shots in the revolver.
   It is her only gun: Q fills it, and its quick shots are the ones in it. With the special bullet in, Q stops before that one. Her moves: look in champs.js */
const two = u => u.crD > 0, six = u => !(u.chroma & 1) || two(u);
/* only the shawl over her shoulders, without the long part of her cape: picked next to the weapon, only a look. 'long cape' in look.hide is what gfx.js leaves out */
const bare = u => !(u.chroma & 2);
/* her quick shots at her waist go straight on into the special bullet. So that the warning is not a wait, it comes that many quick shots before the end of Q */
const soon = u => Math.max(1, Math.ceil(u.def.kit.pCock * u.def.kit.qPCap - 1e-6) - 1);
const size = u => { const K = u.def.kit; return Math.max(1, Math.round(six(u) ? K.pSix : K.pMag)); };

/* ---------- the gun ---------- */
const gunOf = ({ k, show, move }) => {
  const gun = {
    size, six, two,
    pistol: u => u.crP > 0,
    left: u => Math.min(size(u), u.crN ?? size(u)),
    loading: u => u.crT || 0,
    reload(u) { u.crN = size(u); u.crT = 0; show(u, 'crowloaded', { v: 'none' }); },
    start(u) { if (u.crT > 0) return; u.crT = k(u).pLoad; if (six(u)) u.crG = .22; show(u, 'crowload', { v: 'none', d: u.crT }); },
    arm(u) { u.crL = 1; },
    disarm(u) { u.crL = u.crK = 0; },
    armed: u => u.crL > 0,
    special: u => u.crL > 0 && gun.left(u) === 1 && !(u.crT > 0),
    skip(u) {
      if (!gun.armed(u)) return false;
      if (gun.pistol(u)) gun.away(u, true);
      u.crN = 1; u.crT = 0; gun.cock(u);
      return true;
    },
    /* the warning before the special shot. u.crK: seconds left of it, and nothing that readies her next attack (her roll) makes it shorter */
    cock(u) { const d = u.crK = k(u).pCock; u.wind = null; u.atk = Math.max(u.atk, d); show(u, 'crowcock', { v: 'none', d }); },
    /* the same warning while she still fires her quick shots: it holds up none of them, only the special bullet if they are over sooner */
    warn(u) { u.crQ = 1; const d = u.crK = k(u).pCock; show(u, 'crowcock', { v: 'none', d }); },
    /* a shot leaves */
    spend(u, s) {
      s.nth = size(u) - gun.left(u) + 1;
      s.special = gun.special(u) ? 1 : 0;
      if (s.special) gun.disarm(u);
      u.crN = Math.max(0, gun.left(u) - 1);
      u.crH = u.crN; // how many that shot left, for its sound. Never sent: each page that works her shots out has its own
      if (!u.crN) gun.start(u);
    },
    tick(u) {
      const own = !(u.chroma & 1);
      if (u.crV !== own) { // she took the other weapon
        if (u.crV != null) { if (gun.pistol(u)) gun.away(u, true); u.crN = size(u); u.crT = 0; }
        u.crV = own;
      }
      if (u.crG > 0 && (u.crG -= T) <= 0 && u.crT > .3 && !u.dash) move(u, two(u) ? 'twoload' : 'gunload', u.crT); // the kick of her last shot first, then her hands reload the revolver
      const out = gun.pistol(u); // her repeater is on her back then: it goes on reloading, and nothing of it holds up the pistol
      u.crN = gun.left(u);
      if (u.crK > 0) { u.crK = Math.max(0, u.crK - T); if (!out) u.atk = Math.max(u.atk, u.crK); }
      if (!(u.crT > 0)) return void (u.crN || gun.start(u));
      if ((u.crT -= T) <= 1e-6) return gun.reload(u);
      if (out) return;
      u.wind = null; u.atk = Math.max(u.atk, u.crT); // no shots while she reloads
    },
    /* she reloads by herself when she has not shot or used an ability for pIdle seconds. Not with the special bullet in: a full gun would put it further away */
    busy(u) { u.crI = 0; },
    idle(u) {
      if (gun.pistol(u) || u.wind || u.cast || u.dash || u.crT > 0 || gun.armed(u) || gun.left(u) >= size(u)) return void (u.crI = 0);
      if ((u.crI = (u.crI || 0) + T) >= k(u).pIdle) { u.crI = 0; gun.start(u); }
    },
    fresh(u) { u.crN = size(u); u.crT = u.crL = u.crI = u.crK = 0; }
  };
  return gun;
};

/* ---------- the passive: the crow on her hat ---------- */
/* On her hat it lets her see further. Once she hurts an enemy champion or one hurts her it flies off, and it is back when that has not
   happened for pBack seconds, or pLongBack with the second kind. Only the server knows who hurt whom, so it decides */
/* The second kind (passiveKind 2, what she starts with, the first is a switch in the testing tools under Practice while you play her): no extra sight. While the crow is there her
   next shot at anything but a building reaches further and heals her when it lands, and firing it sends the crow off too. The shot has s.long = 1.
   Show events: crowlong { t } it leaves, crowmend { t } it lands. Its look is fx/crow-long.js */
const crowOf = ({ CL, k, show, heal }) => {
  const neu = u => k(u).passiveKind === 2;
  /* crS: her own page knows at once that the shot is used, until the server has said so */
  const ready = u => neu(u) && !u.dead && !(u.crC > 0) && !(u.crS > 0) && !(u.crP > 0); // never with the pistol
  const fight = u => { if (CL || u.dead) return; if (u.wind && ready(u)) u.crW = 1; /* hit while she already aims: that shot still counts */ if (!(u.crC > 0)) show(u, 'crowoff', { v: 'none' }); u.crC = neu(u) ? k(u).pLongBack : k(u).pBack; };
  return {
    sight: u => u.crC > 0 || neu(u) ? 0 : k(u).pSee,
    more: u => ready(u) ? k(u).pLong : 0,
    stretch: (u, t) => t.kind !== 'building' && (ready(u) || u.crW) ? k(u).pLong : 0,
    loosed(u, t, s) {
      const on = t.kind !== 'building' && (ready(u) || u.crW);
      u.crW = 0;
      if (!on) return;
      s.long = 1;
      show(u, 'crowlong', { v: 'none', t });
      if (CL) u.crS = .5; else fight(u);
    },
    landed(u, t, d, s) { if (!s || !s.long) return; show(u, 'crowmend', { v: 'none', t }); heal(u, k(u).pHeal + k(u).pHealUp * (u.level - 1)); },
    down(u) { u.crW = u.crS = 0; },
    dealt(u, t) { if (t.kind === 'champ' && t.team !== u.team) fight(u); },
    hurt(u, d, src) { if (src && src.kind === 'champ' && src.team !== u.team) fight(u); return d; },
    tick(u) { if (!u.wind) u.crW = 0; if (u.crS > 0) u.crS -= T; if (!(u.crC > 0) || (u.crC -= T) > 0) return; u.crC = 0; if (!CL) show(u, 'crowback', { v: 'none' }); },
    tags: () => [],
    note: u => ready(u) ? 'long shot ready' : ''
  };
};

/* ---------- putting them together ---------- */
const ALL = ['tick', 'landed', 'loosed', 'dealt', 'down', 'broke', 'feast'], ON = ['power', 'hurt', 'rate', 'speed'], ANY = ['tied', 'fatal', 'hid', 'fades', 'uncapped', 'steer'];
const SUM = ['stretch', 'extra', 'drain', 'sight'], LIST = ['tags', 'rings'], ONE = ['again', 'gap', 'lit', 'wait', 'charged', 'target'], FIRST = ['scope', 'far', 'more', 'size', 'reach', 'cap'];
const join = (all, by) => {
  const H = {}, of = n => all.filter(p => p[n]).map(p => p[n]);
  const put = (names, f) => { for (const n of names) { const l = of(n); if (l.length) H[n] = f(l); } };
  put(ALL, l => (...a) => { for (const f of l) f(...a); });
  put(ANY, l => (...a) => l.some(f => f(...a)));
  put(SUM, l => (...a) => l.reduce((n, f) => n + (f(...a) || 0), 0));
  put(LIST, l => (...a) => l.flatMap(f => f(...a) || []));
  put(FIRST, l => (...a) => { for (const f of l) { const v = f(...a); if (v) return v; } return null; });
  if (of('power').length) H.power = (u, t, d) => of('power').reduce((n, f) => f(u, t, n), d);
  if (of('hurt').length) H.hurt = (u, d, src, o) => of('hurt').reduce((n, f) => f(u, n, src, o), d);
  if (of('rate').length) H.rate = u => of('rate').reduce((n, f) => f(u, n), u.as);
  if (of('speed').length) H.speed = (u, v) => of('speed').reduce((n, f) => f(u, n), v);
  for (const n of ONE) if (of(n).length) H[n] = (u, k, ...a) => by[k] && by[k][n] ? by[k][n](u, k, ...a) : n === 'wait' ? false : undefined;
  H.need = (u, k) => by[k] && by[k].need ? by[k].need(u, k) : '';
  if (of('note').length) H.note = u => of('note').map(f => f(u)).filter(Boolean).join(', ');
  for (const n of ['own', 'mid', 'leads', 'pals']) H[n] = [...KEYS].filter(k => by[k][n]).join('');
  for (const k of KEYS) H[k] = (u, c) => { u.crI = 0; return by[k][k](u, c); };
  return H;
};
const make = A => {
  const gun = gunOf(A), by = Object.fromEntries([...KEYS].map(k => [k, parts[k].make(A, gun)]));
  /* the shot is counted before the abilities see it in loosed(), but after power() */
  const base = {
    loosed(u, t, s) { gun.busy(u); if (!gun.pistol(u) || six(u)) gun.spend(u, s); else u.crH = u.crP - 1; /* q.js counts it right after */ }, tick(u) { gun.tick(u); gun.idle(u); }, down(u) { gun.fresh(u); u.crC = u.crE = u.crR = u.crD = 0; },
    tags: u => [{ a: 'passive', n: gun.left(u), t: u.crT > 0 ? u.crT : 0, of: A.k(u).pLoad }], note: u => u.crT > 0 ? 'reloading' : `${gun.left(u)} shots`
  };
  const H = join([base, crowOf(A), ...Object.values(by)], by);
  H.gun = gun; // for the tests
  return H;
};

/* ---------- the block ---------- */
/* the cards with each weapon: text takes the place of the usual words, off are the numbers that do not belong to it. Read in tips.js */
const LOAD = 'Her revolver holds five shots, then she reloads. She also reloads when she has not shot or used an ability for a while.';
const WORN = [{ off: ['pMag', 'qPMag'], text: {
  passive: ['Lookout', 'The crow on her hat lets her see further. It flies off when she fights an enemy champion, and comes back once the fight is over. ' + LOAD],
  passive2: ['Parting shot', 'While the crow is on her hat, her next basic attack reaches further and heals her a little when it lands. Firing it scares the crow off, and so does fighting an enemy champion. It comes back once the fight is over. ' + LOAD],
  q2: ['Quick draw', 'Fills her revolver and drops it to her waist. She fires all of its shots very fast and hard, but from much closer. Press Q again to stop early and keep the shots that are left. The cooldown starts once she is done.'] } }, { off: ['pSix'] }];
WORN.push(...WORN); // the same two in her shawl
/* o is the rest of her block, in champs.js: her name, health and so on */
const kit = o => {
  const c = { ...o, make, tuneCd: true, cd: {}, dmg: {}, ai: {}, pics2: { passive: 'crow.passive2' }, quiet: ['passiveKind', 'pMag', 'pCock'], worn: WORN, only: { pSee: 1, pBack: 1, pLongBack: 2, pLong: 2, pHeal: 2, pHealUp: 2 },
    passive: ['Lookout', 'The crow on her hat lets her see further. It flies off when she fights an enemy champion, and comes back once the fight is over. Her repeater holds four shots, then she reloads. She also reloads when she has not shot or used an ability for a while.'],
    passive2: ['Parting shot', 'While the crow is on her hat, her next basic attack reaches further and heals her a little when it lands. Firing it scares the crow off, and so does fighting an enemy champion. It comes back once the fight is over. Her repeater holds four shots, then she reloads. She also reloads when she has not shot or used an ability for a while.'],
    kit: { passiveKind: ['Passive (the long shot is 2)', 2, ' of 2'], pLong: ['Passive long shot reaches further by', 150, ' units', [0, 500, 10]], pHeal: ['Passive long shot heals at level 1', 15, '', [0, 200, 1]], pHealUp: ['Passive long shot heals more each level', 3, '', [0, 30, .5]], pSee: ['Passive sees further by', 450, ' units'], pBack: ['Passive crow is back after', 5, ' s'], pLongBack: ['Passive long shot: crow is back after', 10, ' s', [0, 60, .5]], pMag: ['Passive shots in the gun', 4, '', [1, 12, 1]], pSix: ['Passive shots in the revolver', 5, '', [2, 12, 1]], pLoad: ['Passive reload takes', 1.8, ' s'], pIdle: ['Passive reloads by herself after', 4, ' s without a shot or ability', [.5, 20, .5]], pCock: ['Passive wait before a skipped to last shot', .5, ' s', [0, 2, .05]] } };
  for (const k of KEYS) {
    const p = parts[k];
    c[k] = p.card; c.cd[k] = p.cd;
    if (p.ways) (c.ways ||= {})[k] = p.ways; if (p.per) c.per = { ...c.per, ...p.per };
    Object.assign(c.dmg, p.dmg); Object.assign(c.kit, p.kit); c.quiet.push(...(p.quiet || []));
    if (p.ai) c.ai[k] = p.ai;
    /* an ability that comes in two kinds (qKind): the card, the cooldowns and the picture of the second, and which numbers go with which */
    if (p.card2) { c[k + '2'] = p.card2; (c.cd2 ||= {})[k] = p.cd2; c.pics2[k] = `crow.${k}2`; Object.assign(c.only, p.only); }
  }
  return c;
};
root.Crow = { kit, join, six, two, size, bare, soon };
if (typeof module !== 'undefined') module.exports = root.Crow;
})(typeof window !== 'undefined' ? window : globalThis);
