'use strict';
/* Roamer's abilities: which effect plays when. The effects themselves are in cats.js (Q), quake.js (W), ticket.js (E) and chains.js (R), and can be changed there without touching this file.
     roam(e)          takes his show events, true when it drew them
     roamTicket(z)    every picture, for a ticket on the street, in the mouth of its cat (the zone `ticket`)
     roaming()        every picture: lets go of chains when somebody gets free early
     openCase(u, o)   opens the suitcase in his hand, for any ability. o: { wait: seconds until it bursts open, hold: seconds it stays open, snd: a sound for the moment it bursts open }
     burstCase(u, hold)  what it was opened for happens now, so it is wide open from here
     caseOf(u)        how far it is open right now, for the model (lid.js turns it)
     coatOf(clip, t)  how his coat stands in a move that has it made by hand (COAT), for tails.js
     roamClear()      a new match
     roamSpot(u, 'case' or 'hand')   where his suitcase or his snapping hand is, roamSnap(p, n) the sound of chain number n that goes before the big break
   Styles 2 and 5 (roamer-cel.js, roamer-laser.js) replace only the drawings, see mine(). The suitcase, the sounds and the timing stay in here
   Drawing only. The rules are in his block in champs.js, and hand over their own numbers, so what you see is what hits */
(window.Effects ||= {}).roamer = env => {
const F = window.FX.get, mine = name => !(env.off && env.off('roamer', name)); /* false: one of the styles draws this */ env.fx('Porter suitcase', [['case.latch', 'Q latch sound: after the case bursts open', 0, -.32, .3, .01, ' s']]);
const neu = u => !!(u.def && u.def.kit && u.def.kit.vKind === 2); /* his second kit */
const place = u => env.POS ? env.POS(u) : [u.x, u.y], idOf = u => 'roamer' + (u && u.id != null ? u.id : u);
/* where his suitcase (`case`) and his snapping hand (`hand`) are right now. Before he was ever drawn: about there */
const spot = (u, what) => { const s = env.ST.get(u.id), p = s && s.tips && s.tips[what], [x, y] = place(u), side = what === 'case' ? 1 : -1; return p || [x + u.fx * 30 - u.fy * 40 * side, y + u.fy * 30 + u.fx * 40 * side, what === 'case' ? 70 : 105]; };
/* made when somebody with that kit is first drawn (caseOf) or uses it: an enemy in brush was never drawn */
let spotted = null; const spots = () => spotted || (env.paintTools && env.paintTools.kit() && window.RoamerSpot ? spotted = window.RoamerSpot(env.paintTools) : null);
const looks = new Map(), burstOf = r => { let l = looks.get(r); if (!l) { if (looks.size > 20) looks.clear(); looks.set(r, l = { size: r / 118 }); } return l; };
const LAMP = { lantern: 1 }, lying = new Map(), thrown = new Set(), over = new Set(), CALL = { size: 1.15 }; let bound = [], calling = [];
/* the suitcase: held out and opened a crack while he winds up, thrown open just before the moment it is for, then clapped shut */
const cases = new Map(), CRACK = .2, BURST = .08, SHUT = .13, BACK = .26, ease = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a || 1e-6))); return k * k * (3 - 2 * k); };
const openCase = (u, { wait = .4, hold = .35, snd } = {}) => cases.set(u.id, { u, snd, at: env.NOW, wait, hold, out: 0, shut: 0, k: 0, lift: 0 });
const burstCase = (u, hold = .35) => { let c = cases.get(u.id); if (!c || c.shut) { openCase(u, { wait: 0, hold }); c = cases.get(u.id); } c.hold = hold; c.out = env.NOW; };
function caseOf(u) { if (!spotted && neu(u)) spots(); const c = cases.get(u.id); if (!c) return null; const now = env.NOW, t = now - c.at; if (t < 0 || u.dead) { cases.delete(u.id); return null; }
  /* a stun stopped him, or it has been open long enough: remember how it was and shut it from there */
  if (!c.shut && (c.out ? now > c.out + c.hold : t > .15 && !u.cast && t < c.wait - .05 || t > c.wait + .4)) { c.shut = now; c.k0 = c.k; c.lift0 = c.lift; }
  if (c.shut) { const s = now - c.shut; if (s > SHUT + BACK) { cases.delete(u.id); return null; } c.k = c.k0 * (1 - Math.min(1, s / SHUT) ** 2); c.lift = c.lift0 * (1 - ease(SHUT * .6, SHUT + BACK, s)); return c; }
  const go = c.out ? Math.min(c.out, c.at + Math.max(0, c.wait - BURST)) : c.at + Math.max(0, c.wait - BURST), b = (now - go) / BURST, crack = CRACK * ease(c.wait * .3, c.wait * .65, t) * (1 + .22 * Math.sin(t * 46));
  c.lift = Math.max(c.lift, ease(0, Math.max(.06, c.wait * .55), t)); c.k = b <= 0 ? crack : b < 1 ? crack + (1.08 - crack) * b * b : 1 + .08 * Math.exp(-(b - 1) * 1.1) * Math.cos((b - 1) * 2.2); return c; }
/* his coat in the stomp, made by hand. Each key: when (seconds of the clip, the foot lands at .4), how much it counts, and for each of the nine
   strips of the skirt how many degrees its three pieces stand out from hanging straight down. The strips go round him from the left edge of the
   slit: front left, left, by the suitcase, back left, back, back right, right, front right, right edge of the slit. tails.js does the rest */
const COAT = { stomp: [
  /* he leans in      */ [0,    0, [15, 12, 10], [15, 12, 10], [14, 12, 10], [14, 12, 10], [14, 12, 10], [14, 12, 10], [15, 12, 10], [15, 12, 10], [15, 12, 10]],
  /* the knee lifts it*/ [.12,  1, [22, 12, 6],  [16, 12, 8],  [12, 10, 8],  [10, 12, 14], [8, 12, 18],  [14, 14, 16], [30, 20, 10], [60, 28, 5],  [62, 28, 5]],
  /* over the knee    */ [.27,  1, [34, 16, 4],  [18, 14, 8],  [10, 10, 8],  [10, 14, 20], [8, 16, 26],  [20, 20, 20], [55, 32, 10], [112, 50, 4], [114, 50, 2]],
  /* the leg drops    */ [.37,  1, [38, 38, 34], [24, 30, 34], [14, 16, 18], [18, 34, 48], [18, 38, 58], [30, 45, 58], [55, 58, 56], [92, 70, 54], [92, 68, 50]],
  /* the ground hits  */ [.46,  1, [48, 54, 62], [34, 44, 56], [15, 20, 26], [32, 52, 72], [38, 62, 84], [46, 66, 86], [56, 68, 82], [68, 68, 74], [66, 66, 70]],
  /* it comes down    */ [.62,  1, [40, 32, 24], [26, 26, 24], [13, 14, 16], [22, 28, 32], [22, 30, 38], [26, 32, 38], [38, 34, 30], [58, 36, 22], [58, 36, 20]],
  /* past straight    */ [.82,  1, [26, 12, 2],  [16, 8, 2],   [12, 8, 4],   [10, 4, -4],  [8, 2, -8],   [10, 4, -4],  [20, 10, 2],  [34, 14, 2],  [36, 14, 2]],
  /* and hangs again  */ [1.05, .6, [18, 14, 12], [16, 14, 12], [13, 12, 10], [15, 14, 12], [15, 14, 14], [15, 14, 12], [17, 14, 12], [20, 14, 10], [20, 14, 10]],
  [1.35, 0, [15, 12, 10], [15, 12, 10], [14, 12, 10], [14, 12, 10], [14, 12, 10], [14, 12, 10], [15, 12, 10], [15, 12, 10], [15, 12, 10]] ] };
/* the pose of his coat t seconds into a clip, or null when nobody made one. k: how much of the clip shows */
const coatOf = (clip, t, k = 1) => { const K = COAT[clip]; if (!K || t >= K[K.length - 1][0]) return null; let i = 1; while (i < K.length - 1 && t > K[i][0]) i++; const [a, b] = [K[i - 1], K[i]], x = Math.min(1, Math.max(0, (t - a[0]) / (b[0] - a[0]))), e = x * x * (3 - 2 * x), mix = (p, q) => p + (q - p) * e;
  return { w: mix(a[1], b[1]) * k, a: a.slice(2).map((r, j) => r.map((v, n) => mix(v, b[j + 2][n]))) }; };
/* a ticket is over: on a slow line its zone can still be here for a moment, or already be gone */
const end = u => { const id = idOf(u); thrown.delete(id); if (lying.has(id)) over.add(lying.get(id)); lying.delete(id); };
function roam(e) { const u = e.u; if (!u) return false;
  switch (e.s) {
    /* the cats stir: magic gathers round his suitcase for as long as his Q winds up */
    case 'roamcall': calling = calling.filter(q => q.u !== u); calling.push({ u, at: env.NOW, d: e.d }); if (e.key === 'q') openCase(u, { wait: e.d, snd: 'rqup' }); return true;
    case 'roamcats': { const [x, y, z] = spot(u, 'case'), [ux, uy] = place(u), dx = ux + e.dx * e.r - x, dy = uy + e.dy * e.r - y; /* from the suitcase, to where the cone of the rules ends */ if (mine('cats')) env.catSwarm({ x, y, z, dx, dy, reach: Math.hypot(dx, dy), deg: e.deg, time: e.d }); burstCase(u, Math.min(.5, e.d * .7)); return true; }
    /* W of his second kit where he aimed: the circle comes up as he presses the key, then the burst of his old E. The stomp is only at his own feet */
    case 'roamspot': { const s = spots(); if (s) s.rise({ x: e.x, y: e.y, dx: e.dx, dy: e.dy, r: e.r, d: e.d, id: idOf(u) }); return true; }
    case 'roamspotoff': { const s = spots(); if (s) s.stop(idOf(u)); return true; }
    case 'roamquake': if (e.far) { const s = spots(); if (s) s.land(idOf(u)); if (s && env.styleSwitch.mode() === 'cel') s.burst({ x: e.x, y: e.y, dx: e.dx, dy: e.dy, r: e.r }); else env.ticketBurst({ x: e.x, y: e.y, look: burstOf(e.r) }); return true; }
      if (mine('quake')) env.quake({ x: e.x, y: e.y, dx: e.dx, dy: e.dy, reach: e.r }); return true;
    case 'roamticket': end(u); thrown.add(idOf(u)); if (mine('ticket')) env.ticketThrow({ id: idOf(u), from: spot(u, 'case') /* the cat leaps out of his suitcase */, x: e.x, y: e.y, time: e.d, life: e.n, foe: u.team !== 0 }); burstCase(u, .22); return true;
    /* the lantern of his second kit: the same cat sets it down in the middle of its circle. Whoever takes it goes like he went to his ticket */
    case 'roamlamp': end(u); thrown.add(idOf(u)); env.ticketThrow({ id: idOf(u), from: spot(u, 'case'), x: e.x, y: e.y, time: e.d, life: e.n, foe: u.team !== 0, look: LAMP }); burstCase(u, .22); return true;
    case 'roamtake': { end(u); env.ticketGone({ x: e.x, y: e.y, look: LAMP }); if (e.t && e.t.x != null) { const [x, y] = place(e.t); env.ticketGo({ x, y, to: [e.x2, e.y2], look: LAMP }); } return true; }
    case 'roamgo': { if (!mine('ticket')) return true; const [x, y] = place(u); env.ticketGo({ x, y, to: [e.x2, e.y2] }); return true; }
    case 'roamcome': end(u); if (mine('ticket')) env.ticketCome({ x: e.x, y: e.y }); return true;
    case 'roamlost': end(u); if (mine('ticket') || neu(u)) env.ticketGone({ x: e.x, y: e.y }); return true;
    case 'roamchain': { const t = e.t; if (!t || t.x == null) return true; const [x, y] = place(t); if (mine('chains')) env.chainsOn({ id: idOf(t), u, target: t, x, y, z: 0, from: spot(u, 'hand'), time: e.d, snap: snapper() }); bound = bound.filter(q => q.t !== t); bound.push({ t, at: env.NOW, left: e.d, on: false, snd: say('rland', t) }); return true; }
    case 'roambind': { const q = bound.find(q => q.t === e.t); if (q && !q.hold) q.hold = say('rhold', e.t); return true; } // they strain until they break
    case 'roamcathit': case 'roamshake': return true; }
  return false; }
function roamTicket(z, lamp) { const id = idOf(z.own); if (over.has(z)) return; if (z.t < .35 && !thrown.has(id)) return; /* the throw is about to be told */ lying.set(id, z); z.of ||= z.d; env.ticketLies({ id, x: z.x, y: z.y, left: Math.min(z.of, z.d - z.t), of: z.of, foe: z.team !== 0, look: lamp ? LAMP : undefined }); }
const say = (n, at, rate) => typeof Snd === 'undefined' ? null : Snd.play(n, at, rate); // the tests have no sound
/* each chain that goes before the big break: a small snap, every one a little higher than the last */
const roamSnap = (p, n) => say('rsnap', p, .92 + .07 * n + Math.random() * .05), snapper = () => { let n = 0; return p => roamSnap(p, n++); };
/* the chains break: heard at the same moment as it is seen. Early, the sound of them holding goes quiet first */
const snap = (q, age) => { if (q.snd && age < q.left - .1) q.snd.quiet(); if (q.hold) q.hold.quiet(); say('rbreak', q.t); return false; };
/* the chains hold as long as the stun does: Cleanse, tenacity or a spell that cannot be hurt ends them early */
function roaming() {
  /* the latches pop as the case bursts open, or a bit before or after it (the slider). A stun before that keeps them shut */
  for (const c of cases.values()) if (c.snd && env.NOW >= c.at + Math.max(0, c.wait - BURST + F('case.latch'))) { if (c.u.dead || c.shut && !c.out) c.snd = null; else if (c.u.cast || c.out) { say(c.snd, c.u); c.snd = null; } }
  calling = calling.filter(q => { const age = env.NOW - q.at; if (age < 0 || age > q.d || q.u.dead || (age > .15 && !q.u.cast)) return false; if (mine('call')) env.hexHand('call' + idOf(q.u), ...spot(q.u, 'case'), age / q.d, CALL); return true; });
  if (over.size > 20) over.clear(); bound = bound.filter(q => { const age = env.NOW - q.at; if (age < 0) return false; if (age > q.left || q.t.dead) return snap(q, age); if (q.t.stun > 0) q.on = true; else if (q.on || age > .6) { env.chainsOff({ id: idOf(q.t) }); return snap(q, age); } return true; }); }
const roamClear = () => { lying.clear(); thrown.clear(); over.clear(); bound = []; calling = []; cases.clear(); if (spotted) spotted.clear(); };
return { roamSpot: spot, roamSnap, roam, roamTicket, roaming, openCase, burstCase, caseOf, coatOf, roamClear }; };
