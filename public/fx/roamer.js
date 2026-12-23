'use strict';
/* Roamer's abilities: which effect plays when. The effects themselves are in cats.js (Q), quake.js (W), ticket.js (E) and chains.js (R), and can be changed there without touching this file.
     roam(e)          takes his show events, true when it drew them
     roamTicket(z)    every picture, for a ticket that lies on the street (the zone `ticket`)
     roaming()        every picture: lets go of chains when somebody gets free early
     roamClear()      a new match
   Drawing only. The rules are in his block in champs.js, and hand over their own numbers, so what you see is what hits */
(window.Effects ||= {}).roamer = env => {
const place = u => env.POS ? env.POS(u) : [u.x, u.y], idOf = u => 'roamer' + (u && u.id != null ? u.id : u);
/* where his suitcase (`case`) and his snapping hand (`hand`) are right now. Before he was ever drawn: about there */
const spot = (u, what) => { const s = env.ST.get(u.id), p = s && s.tips && s.tips[what], [x, y] = place(u), side = what === 'case' ? 1 : -1; return p || [x + u.fx * 30 - u.fy * 40 * side, y + u.fy * 30 + u.fx * 40 * side, what === 'case' ? 70 : 105]; };
const lying = new Map(), thrown = new Set(), over = new Set(), CALL = { size: 1.7 }; let bound = [], calling = [];
/* a ticket is over: on a slow line its zone can still be here for a moment, or already be gone */
const end = u => { const id = idOf(u); thrown.delete(id); if (lying.has(id)) over.add(lying.get(id)); lying.delete(id); };
function roam(e) { const u = e.u; if (!u) return false;
  switch (e.s) {
    /* the cats stir: magic gathers round his suitcase for as long as his Q winds up */
    case 'roamcall': calling = calling.filter(q => q.u !== u); calling.push({ u, at: env.NOW, d: e.d }); return true;
    case 'roamcats': { const [x, y, z] = spot(u, 'case'), [ux, uy] = place(u), dx = ux + e.dx * e.r - x, dy = uy + e.dy * e.r - y; /* from the suitcase, to where the cone of the rules ends */ env.catSwarm({ x, y, z, dx, dy, reach: Math.hypot(dx, dy), deg: e.deg, time: e.d }); return true; }
    case 'roamquake': env.quake({ x: e.x, y: e.y, dx: e.dx, dy: e.dy, reach: e.r }); return true;
    case 'roamticket': end(u); thrown.add(idOf(u)); env.ticketThrow({ id: idOf(u), from: spot(u, 'hand'), x: e.x, y: e.y, time: e.d, life: e.n, foe: u.team !== 0 }); return true;
    case 'roamgo': { const [x, y] = place(u); env.ticketGo({ x, y, to: [e.x2, e.y2] }); return true; }
    case 'roamcome': end(u); env.ticketCome({ x: e.x, y: e.y }); return true;
    case 'roamlost': end(u); env.ticketGone({ x: e.x, y: e.y }); return true;
    case 'roamchain': { const t = e.t; if (!t || t.x == null) return true; const [x, y] = place(t); env.chainsOn({ id: idOf(t), u, target: t, x, y, z: 0, from: spot(u, 'hand'), time: e.d, snap: snapper() }); bound = bound.filter(q => q.t !== t); bound.push({ t, at: env.NOW, left: e.d, on: false, snd: say('rland', t) }); return true; }
    case 'roamcathit': case 'roamshake': case 'roambind': return true; }
  return false; }
function roamTicket(z) { const id = idOf(z.own); if (over.has(z)) return; if (z.t < .35 && !thrown.has(id)) return; /* the throw is about to be told */ lying.set(id, z); z.of ||= z.d; env.ticketLies({ id, x: z.x, y: z.y, left: Math.min(z.of, z.d - z.t), of: z.of, foe: z.team !== 0 }); }
const say = (n, at, rate) => typeof Snd === 'undefined' ? null : Snd.play(n, at, rate); // the tests have no sound
/* each chain that goes before the big break: a small snap, every one a little higher than the last */
const snapper = () => { let n = 0; return p => say('rsnap', p, .92 + .07 * n++ + Math.random() * .05); };
/* the chains break: heard at the same moment as it is seen. Early, the sound of them holding goes quiet first */
const snap = (q, age) => { if (q.snd && age < q.left - .1) q.snd.quiet(); say('rbreak', q.t); return false; };
/* the chains hold as long as the stun does: Cleanse, tenacity or a spell that cannot be hurt ends them early */
function roaming() { calling = calling.filter(q => { const age = env.NOW - q.at; if (age < 0 || age > q.d || q.u.dead || (age > .15 && !q.u.cast)) return false; env.hexHand('call' + idOf(q.u), ...spot(q.u, 'case'), age / q.d, CALL); return true; });
  if (over.size > 20) over.clear(); bound = bound.filter(q => { const age = env.NOW - q.at; if (age < 0) return false; if (age > q.left || q.t.dead) return snap(q, age); if (q.t.stun > 0) q.on = true; else if (q.on || age > .6) { env.chainsOff({ id: idOf(q.t) }); return snap(q, age); } return true; }); }
const roamClear = () => { lying.clear(); thrown.clear(); over.clear(); bound = []; calling = []; };
return { roam, roamTicket, roaming, roamClear }; };
