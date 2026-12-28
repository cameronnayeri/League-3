'use strict';
/* Beebo's bomb and bat (he will probably be called Fungo). Omie's. Not finished: only the Workshop and the testing arena have him.
   How he plays is modelled on a bomb and bat kit Omie likes: the bomb is a thing on the map that he places, knocks around and sets off when he wants.
   Q throws the bomb to the cursor. It is a real ball: it falls and bounces off the street. It bounces twice, each a clear hop, and blows up where it comes down after that, or on the first enemy
     it meets. It grows on the way, in size, blast and damage. His team walks faster near it. (`qHops` 0 and `qPop` 1 bring back the bomb that lies there until Q again blows it up.)
   W is the bat, and it works without a bomb: a tap is a quick swing that slows, more with each hit. Held, he winds up (and walks slower): harder, with a push, and wound up all the way a push into a wall stuns.
     A bomb in reach of the bat is always hit and leaves toward the cursor, the same low way every time: the skill is where he sends it and when he blows it up.
   E is a short slide with two charges and a burst of speed that fades. R slams the bomb straight down from wherever it is: where it lands everybody near is pulled onto it and it blows up.
   Two switches bring back what he had before: `wTime` (how high the bomb is when the bat gets there says how steep it leaves, strike() below) and `wTouch` (a bomb that was hit blows up on the first enemy it touches).
   champs.js adds him to the cast, its guide at the top says what each part of a block is. How the bomb looks is in fx/beebo.js

   The bomb is the zone `bbbomb`: x, y, h how high its middle is (lying on the street: its size), s its size now, r its blast now, vx, vy, vz its speed, on: 1 on the street, armed: it was hit,
   fuse: seconds left, age, how: toss, air, roll, rest, slam or pull (for the looks and the sounds) */
(root => {
const T = 1 / 60, mix = (a, b, k) => a + (b - a) * k, cl = (v, a, b) => Math.max(a, Math.min(b, v)), RAD = Math.PI / 180;

/* what a hit does to a bomb this high: up, how steep it leaves in degrees (under 0 is into the street), v how fast, and a name for it */
const strike = (z, K, f = 1) => {
  const e = z.h - z.s, d = e - K.wHigh;
  if (!K.wTime) return { up: mix(K.wArcTap, K.wArc, f), v: K.wPower, how: 'drive', e };
  if (z.on || e < 3) return { up: 0, v: K.wGround, how: 'grounder', e };
  const up = d >= 0 ? mix(K.wLow, K.wUp, cl(d / Math.max(1, K.qHigh - K.wHigh), 0, 1) ** K.wCurve) : K.wLow + d / Math.max(1, K.wHigh) * (K.wLow + K.wDown);
  return { up, v: K.wPower, how: up > 62 ? 'pop' : up > 18 ? 'fly' : up >= 0 ? 'drive' : 'grounder', e };
};

/* the bat meets the bomb: what the bomb does next. The bat gives it a speed toward (dx, dy), by how far he wound up (f from 0 to 1), and on top of that the bomb keeps part of the speed it
   already had (wCarry, and wLift for up and down). So a bomb that is flying away from him goes further than one lying still, a rising one goes higher, a falling one stays low, and one coming
   at him is slowed by its own way. Nothing else is special: the far hit is a hard swing on a bomb already on its way */
const launch = (z, K, dx, dy, f, c) => {
  if (K.ball && !K.wTime && c) {
    /* the ball that stays is a line drive: straight and fast to the cursor, as far as the wind up allows, and there it drops */
    const hr = z.how === 'back' || z.fresh ? 1 : 0, S = strike(z, K, f), hard = mix(K.wTap / 100, 1, f), top = mix(K.bNear, K.bFar, f) * (1 + hr * K.bHome / 100); let ax = c.x - z.x, ay = c.y - z.y; const want = Math.hypot(ax, ay); if (want > 40) { ax /= want; ay /= want; } else { ax = dx; ay = dy; }
    const v = K.bShot * (1 + hr * K.bHome / 100); return { vx: ax * v, vy: ay * v, vz: 0, on: 0, how: 'shot', h: Math.max(z.h, z.s + 1), go: cl(want, 60, top), hr, S, hard, top, ax, ay };
  }
  if (K.wAimed && !K.wTime && c) {
    /* the bomb goes where he points: it leaves from where it is toward the cursor, at the speed that makes it blow up right there. The wind up says how far it can go at most,
       and a bomb already on its way there adds a little. Past that it goes as far as it can */
    const S = strike(z, K, f), hard = mix(K.wTap / 100, 1, f); let ax = c.x - z.x, ay = c.y - z.y; const want = Math.hypot(ax, ay); if (want > 40) { ax /= want; ay /= want; } else { ax = dx; ay = dy; }
    const along = cl(((z.vx || 0) * ax + (z.vy || 0) * ay) / 800, 0, 1), most = S.v * hard * (1 + K.wBonus / 100 * along), sin = Math.sin(S.up * RAD), cos = Math.cos(S.up * RAD), h = Math.max(z.h, z.s + 1);
    const end = v => { const q = { ...z, vx: ax * v * cos, vy: ay * v * cos, vz: v * sin, on: 0, how: 'air', h, armed: 1, n: 0, over: 0 }; let i = 0; while (!q.on && i++ < 80) drift(q, K, .05); return Math.hypot(q.x - z.x, q.y - z.y); };
    const top = end(most); let v = most; if (top > want) { let lo = most * .05, hi = most; for (let i = 0; i < 10; i++) { v = (lo + hi) / 2; if (end(v) > want) hi = v; else lo = v; } }
    return { vx: ax * v * cos, vy: ay * v * cos, vz: v * sin, on: 0, how: 'air', h, S, hard, top, ax, ay };
  }
  const S = strike(z, K, f), hard = mix(K.wTap / 100, 1, f), v = S.v * hard, cos = Math.cos(S.up * RAD), old = !!K.wTime, cy = old ? 0 : K.wCarry / 100, l = old ? 0 : K.wLift / 100;
  const vx = dx * v * cos + (z.vx || 0) * cy, vy = dy * v * cos + (z.vy || 0) * cy, vz = v * Math.sin(S.up * RAD) + (z.on ? 0 : (z.vz || 0) * l), air = S.up > 0 || vz > 0;
  return { vx, vy, vz: air ? vz : 0, on: air ? 0 : 1, how: air ? 'air' : 'roll', h: air ? Math.max(z.h, z.s + 1) : z.h, S, hard };
};
/* which of these bombs his bat would reach right now */
const inReach = (u, zs, K) => zs.filter(z => z.k === 'bbbomb' && !z.done && z.how !== 'slam' && z.how !== 'pull' && z.h != null && Math.hypot(u.x - z.x, u.y - z.y) < (z.how === 'toss' || z.how === 'back' ? Math.max(K.wReach, K.wCatch) : K.wReach) + z.s && z.h - z.s < K.wTall).sort((a, b) => Math.hypot(u.x - a.x, u.y - a.y) - Math.hypot(u.x - b.x, u.y - b.y))[0];
/* where a bomb hit like that first comes down, for the line on the street while he winds up: the same steps as its real flight, without walls and people */
const landing = (z, K, dx, dy, f, c) => { const L = launch(z, K, dx, dy, f, c), q = { ...z, ...L, armed: 1, n: 0 }, hops = []; delete q.S; let i = 0; while (!q.on && i++ < 400) { const was = q.n; drift(q, K, T); if (q.n > was && !q.on) hops.push([q.x, q.y]); } return { x: q.x, y: q.y, r: q.r, t: i * T, hops, top: L.top, ax: L.ax, ay: L.ay }; }; // hops: where it touches the street on its way
/* what the server tells the other players about a ball, when it is tossed and each time it changes its way (`rev`) */
const NET = ['h', 'vx', 'vy', 'vz', 'on', 'armed', 'how', 'age', 'n', 'sv', 'bw', 'go', 'hr', 'drop', 'hang'];
/* it grows: how far along it is from 0 to 1, and from that its size and its blast */
const grown = (z, K) => cl(z.age / Math.max(.05, K.qGrow), 0, 1);
const grow = (z, K) => { if (K.ball) { z.s = K.bSize; z.r = K.qBlast; if (z.on) z.h = z.s; return; } /* the ball that stays is small and does not grow: its ring on the street says how far it reaches */ const g = mix(K.qSmall / 100, 1, grown(z, K)); z.s = K.qSize * g; z.r = K.qBlast * g; if (z.on) z.h = z.s; };
/* a ball on somebody else's page, carried on between two words from the server: the same falling, bouncing and rubbing as fly() below, without walls or people.
   Those are the server's to find, and it says so when it does */
/* off the bat it comes down onto the street and slides: full speed first, then the street rubs it to a stop right where it was sent */
const slid = (z, K, v) => Math.max(140, Math.min(v, Math.sqrt(2 * K.bGrip * Math.max(0, z.go))));
const drift = (z, K, dt) => {
  for (let left = Math.min(dt, .25); left > 1e-6; left -= T) {
    z.age += T; grow(z, K);
    if (z.how === 'pull') { z.pt = Math.max(0, (z.pt ?? K.rPull) - T); continue; }
    if (z.how === 'shot' && z.hang > 0) { z.hang -= T; continue; }
    if (z.how === 'shot') { const v = Math.hypot(z.vx, z.vy) || 1, s = Math.min(z.go, slid(z, K, v) * T); z.x += z.vx / v * s; z.y += z.vy / v * s; z.h += (z.s - z.h) * .3; if ((z.go -= s) <= 1e-6) { z.vx = z.vy = 0; z.on = 1; z.over = 1; } continue; }
    if (z.how === 'back') { const o = z.own; if (z.bw > 0) z.bw -= T; else if (o && o.x != null) { const d = Math.hypot(o.x - z.x, o.y - z.y) || 1, s = Math.min(d, K.bBack * T); z.x += (o.x - z.x) / d * s; z.y += (o.y - z.y) / d * s; z.h += (K.bHand - z.h) * .15; } continue; }
    if (z.how === 'slam') { z.h = Math.max(z.s, z.h - (z.sv || K.rFast) * T); continue; }
    z.x += z.vx * T; z.y += z.vy * T;
    if (z.on) { const v = Math.hypot(z.vx, z.vy), n = Math.max(0, v - K.qGrip * T); if (v > 0) { z.vx *= n / v; z.vy *= n / v; } }
    else { z.vz -= (z.armed ? K.wFall : K.qFall) * T; z.h += z.vz * T; if (z.h <= z.s) { z.h = z.s; const back = -z.vz * (z.armed ? K.wBounce : K.qBounce) / 100, keep = 1 - (z.how === 'toss' ? K.qStick : K.qScrub) / 100; z.vx *= keep; z.vy *= keep; if (z.how === 'toss') z.how = 'air'; z.n = (z.n || 0) + 1; if (K.qHops > 0) { if (z.n > K.qHops) { z.vx = z.vy = z.vz = 0; z.on = 1; z.over = 1; } else z.vz = Math.max(back, z.armed ? K.wHop : K.qHop); } else if (back > 90) z.vz = back; else { z.vz = 0; z.on = 1; } } }
  }
};

const rules = ({ w, k, dm, aim, cone, hits, damage, shove, slow, zip, zone, show, move, march, cd, CL, dist }) => {
  const mine = u => w.zones.filter(z => z.k === 'bbbomb' && z.own === u && !z.done);
  const blocked = (x, y) => { const n = w.map.nav, i = Math.floor((x - n.ox) / n.D), j = Math.floor((y - n.oy) / n.D); return i < 0 || j < 0 || i >= n.W || j >= n.H ? 2 : w.inWall(x, y) || n.clr[j * n.W + i] < 1 ? 1 : 0; }; // the real line of the walls, and off the map
  /* the ball that stays: it goes off where it ends and lies there, his until he calls it back. Whoever it flies through on the way is hurt once for each flight */
  const settle = (u, z, quiet) => {
    const K = k(u); Object.assign(z, { vx: 0, vy: 0, vz: 0, on: 1, h: z.s, how: 'rest', armed: 0, ult: 0, over: 0, rev: z.rev + 1 }); if (quiet) return;
    show(u, 'bbboom', { v: 'none', x: z.x, y: z.y, r: K.bLand, how: 'land', h: z.h });
    hits(u, z.x, z.y, K.bLand, t => { if (z.struck && z.struck.has(t)) return; damage(u, t, dm(u, 'q') + mark(u, t, 1), { spell: 1 }); });
  };
  /* a solid ball: it bonks whoever it meets. Sent out by the bat, the first champion stops it: they are knocked along its way, it pops up off them and comes down a little behind them,
     and lies there. Minions are knocked aside and only slow it. Called back, it hops over each one on its way to his glove: the first champion gets all of it, the others part */
  const through = (u, z, K, back) => {
    for (const t of w.units) if (t.team !== u.team && !t.dead && !t.gone && !(t.inv > 0) && t.kind !== 'building' && !z.struck.has(t) && dist(t, z) < t.r + K.bWide) {
      const champ = t.kind === 'champ', first = champ && !z.hitC, v = Math.hypot(z.vx, z.vy) || 1, dx = back ? (u.x - z.x) / (dist(u, z) || 1) : z.vx / v, dy = back ? (u.y - z.y) / (dist(u, z) || 1) : z.vy / v, pw = z.pw ?? .5;
      z.struck.add(t); if (champ) z.hitC = 1;
      damage(u, t, dm(u, 'q') * (first ? 1 : K.bPass / 100) * (back ? 1 : .7 + .6 * pw) * (z.hr && !back ? 1 + K.bHomeDmg / 100 : 1) + mark(u, t, 1), { spell: 1 }); show(u, 'bbthru', { v: 'none', t, x: t.x, y: t.y, dx, dy, n: (first ? 1 : .5) * (z.hr ? 1.5 : 1) }); if (!back && champ) z.hang = K.bHang; // the ball stands still on them for a blink: that is the weight of the hit
      if (back) { z.up = 50; if (champ && !t.dead && K.bTug > 0) shove(t, dx, dy, K.bTug, { v: 900, ease: 1 }); continue; } // it hops over them and tugs them a step his way
      if (!champ) { if (!t.dead) shove(t, -dy, dx, 40, { v: 500, ease: 1 }); z.vx *= 1 - K.bMinion / 100; z.vy *= 1 - K.bMinion / 100; continue; }
      if (!t.dead) shove(t, dx, dy, K.bKnock * (.5 + .5 * pw), { v: 1500, ease: 1 });
      if (!K.bStop) { z.vx *= 1 - K.bDrag / 100; z.vy *= 1 - K.bDrag / 100; z.rev++; continue; } // it goes on through them, slower for the hit: so he can pull it back through them and hit it out again
      Object.assign(z, { vx: -dx * 700, vy: -dy * 700, go: K.bOver, drop: 1, armed: 0, rev: z.rev + 1 }); return; // or, with the switch, it bonks back off them and slides to a stop a little short of where they stood
    }
  };
  const boom = (u, z) => {
    if (z.done) return; if (k(u).ball) return settle(u, z); const K = k(u), much = mix(K.qLeft / 100, 1, grown(z, K)); z.done = 1;
    show(u, 'bbboom', { v: 'blast', x: z.x, y: z.y, r: z.r, tint: '#b48cff', how: z.how, h: z.h });
    hits(u, z.x, z.y, z.r, t => {
      damage(u, t, dm(u, 'q') * much + (z.got && z.got.includes(t) ? z.more : 0) + mark(u, t, 1), { spell: 1 });
      if (!z.got && !t.dead && t.kind !== 'building') { const d = dist(z, t) || 1; shove(t, (t.x - z.x) / d, (t.y - z.y) / d, K.qPush, { v: 700, ease: 1 }); }
    });
  };
  /* Rung: a champion his bomb caught. The next hit of his bat on them, a basic attack or W, uses it up: more damage, and he runs faster for a moment */
  const rung = (u, t) => mark(u, t, 2);
  /* Two hits: his bomb (kind 1) and his bat (kind 2) each leave their mark on a champion. The other one within `pTime` sets it off: more damage, he runs faster for a moment and
     his bomb is back sooner. Then that champion cannot be marked for `pLock` seconds. With `pBoth` off only the bomb marks, as it was */
  function mark(u, t, kind) {
    if (CL) return 0; const K = k(u); if (!K.pOn || t.kind !== 'champ' || t.dead) return 0;
    if (t.bbM > 0 && t.bbBy === u && (t.bbK || 1) !== kind) { t.bbM = 0; t.bbLk = K.pLock; zip(u, K.pZip, K.pZipT, 'bbrung', true); if (K.pCd > 0 && u.cd.q > 0) u.cd.q = Math.max(0, u.cd.q - K.pCd); show(u, 'bbrung', { v: 'none', t, x: t.x, y: t.y }); return K.pHit + K.pAd / 100 * u.ad; }
    if (t.bbLk > 0 || (kind === 2 && !K.pBoth)) return 0;
    t.bbM = K.pTime; t.bbK = kind; t.bbBy = u; show(u, 'bbtag', { v: 'none', t, x: t.x, y: t.y, d: K.pTime, n: kind }); return 0;
  }
  /* the ult reaches the street: everybody near goes to the bomb, then it blows up */
  const pull = (u, z) => {
    const K = k(u);
    if (K.rFlip) { /* it sits there with its ring for everybody to see, and then it throws them */ Object.assign(z, { how: 'pull', flip: 1, ult: 0, h: z.s, vx: 0, vy: 0, vz: 0, on: 1, pt: K.rWait, fuse: 9, rev: z.rev + 1 }); show(u, 'bbpull', { v: 'ring', x: z.x, y: z.y, r: K.rRing, tint: '#c77dff' }); return; }
    Object.assign(z, { how: 'pull', h: z.s, vx: 0, vy: 0, vz: 0, on: 1, pt: K.rPull, got: [], fuse: 9, rev: z.rev + 1 });
    show(u, 'bbpull', { v: 'ring', x: z.x, y: z.y, r: K.rRing, tint: '#c77dff' });
    hits(u, z.x, z.y, K.rRing, t => { z.got.push(t); const d = dist(z, t); if (d > 20) shove(t, (z.x - t.x) / d, (z.y - t.y) / d, d - 10, { v: d / K.rPull }); });
  };
  /* the ult goes off: everybody in the ring is thrown through the bomb and comes down the same distance out on its other side. Somebody right on it goes away from Beebo.
     The bomb stays where it is, and blows up a moment later unless he hits it away first: they are out of its blast by then, so the bat has to bring it to them */
  const flip = (u, z) => {
    const K = k(u), b = dist(u, z) || 1; show(u, 'bbflip', { v: 'ring', x: z.x, y: z.y, r: K.rRing, tint: '#ffd35a' });
    hits(u, z.x, z.y, K.rRing, t => {
      damage(u, t, z.more || dm(u, 'r'), { spell: 1 }); if (t.dead || t.kind === 'building') return;
      const d = dist(z, t), far = d > K.rMid, ax = far ? (z.x - t.x) / d : (z.x - u.x) / b, ay = far ? (z.y - t.y) / d : (z.y - u.y) / b, tx = z.x + ax * K.rOut, ty = z.y + ay * K.rOut, l = Math.hypot(tx - t.x, ty - t.y) || 1;
      shove(t, (tx - t.x) / l, (ty - t.y) / l, l, { v: l / K.rYank }); t.stun = Math.max(t.stun || 0, K.rYank + K.rStun);
    });
    Object.assign(z, { how: 'rest', flip: 0, calm: 1, armed: K.ball ? 0 : 1, on: 1, vx: 0, vy: 0, vz: 0, fuse: K.rAfter, rev: z.rev + 1 });
  };
  /* one step of a bomb */
  const fly = (u, z) => {
    const K = k(u); z.age += T; grow(z, K);
    if (K.ball && !CL) {
      if (u.dead) { z.done = 1; return; }
      if (z.how === 'back') { /* called back: straight to him through whoever is in the way, and into his glove */
        if (z.bw > 0) { z.bw -= T; return; } // it shakes on the spot for a beat first: he is reaching for it
        const d = dist(u, z) || 1, s = Math.min(d, K.bBack * T); z.x += (u.x - z.x) / d * s; z.y += (u.y - z.y) / d * s; z.h += (K.bHand + (z.up || 0) - z.h) * .3; if (z.up > 0) z.up = Math.max(0, z.up - 300 * T); if (!z.soft) through(u, z, K, 1);
        if (d - s < 40) { z.done = 1; if (!z.soft) u.bbGot = K.bGrace; u.cd.q = Math.min(u.cd.q || 0, K.bCd); show(u, 'bbcatch', { v: 'none' }); } return; }
      if (z.how === 'rest' && dist(u, z) > K.bLeash) { Object.assign(z, { how: 'back', soft: 1, on: 0, rev: z.rev + 1 }); return; } // too far from it: it comes home by itself and hurts nobody
      if (z.how === 'shot' && z.hang > 0) { z.hang -= T; return; }
      if (z.how === 'shot') { const v = Math.hypot(z.vx, z.vy) || 1, s = Math.min(z.go, slid(z, K, v) * T), x = z.x + z.vx / v * s, y = z.y + z.vy / v * s; if (blocked(x, y)) return settle(u, z, z.drop); z.x = x; z.y = y; z.go -= s; z.h += (z.s - z.h) * .3; /* it comes down from where the bat met it, never in one jump */ if (!z.drop) through(u, z, K); if (z.go <= 1e-6) settle(u, z, z.drop); return; }
      if (z.armed && !z.on && z.struck && z.how !== 'slam' && z.how !== 'pull') through(u, z, K); // not the ult's ball: that one waits for its ring
    }
    if (z.how === 'pull') { if ((z.pt -= T) <= 0) (z.flip ? flip : boom)(u, z); return; }
    if (z.how === 'slam') { z.h = Math.max(z.s, z.h - z.sv * T); if ((z.sd -= T) <= 1e-9) pull(u, z); return; } // down in the same time from any height: from higher up it comes faster
    if (!K.ball && (z.fuse -= T) <= 0) return boom(u, z);
    const low = z.h - z.s < K.qOver;
    if (z.vx || z.vy) {
      const x = z.x + z.vx * T, y = z.y + z.vy * T, wall = blocked(x, y);
      if (wall === 2) return boom(u, z);
      if (wall && low && z.armed && K.wWall) return boom(u, z);
      if (wall && low) { if (blocked(x, z.y)) z.vx *= -K.qBounce / 100; if (blocked(z.x, y)) z.vy *= -K.qBounce / 100; z.rev++; } else { z.x = x; z.y = y; }
    }
    if (z.on) {
      /* on the street: it rubs to a stop */
      const v = Math.hypot(z.vx, z.vy), n = Math.max(0, v - K.qGrip * T);
      if (n <= 0) { z.vx = z.vy = 0; if (z.armed && K.wStill) return boom(u, z); z.how = 'rest'; } else { z.vx *= n / v; z.vy *= n / v; z.how = 'roll'; }
    } else {
      z.vz -= (z.armed ? K.wFall : K.qFall) * T; z.h += z.vz * T;
      if (z.h <= z.s) {
        /* it meets the street: up again with part of its speed, a little slower along it. Too slow to bounce, it stays down */
        z.h = z.s; const back = -z.vz * (z.armed ? K.wBounce : K.qBounce) / 100, keep = 1 - (z.how === 'toss' ? K.qStick : K.qScrub) / 100; z.vx *= keep; z.vy *= keep; if (z.how === 'toss') z.how = 'air';
        if (z.armed && K.wStreet) return boom(u, z);
        /* it bounces so many times, each a clear hop, and blows up where it comes down after the last */
        if (z.ult) return pull(u, z);
        if (K.ball && !z.armed) { if (z.drop) { z.drop = 0; settle(u, z, 1); } else if (!z.n++) { z.struck = new Set(); settle(u, z); } return; } // thrown, it goes off where it lands and stays there
        z.n++; z.rev++; if (K.qHops > 0) { if (z.n > K.qHops) return boom(u, z); z.vz = Math.max(back, z.armed ? K.wHop : K.qHop); show(u, 'bbhop', { v: 'none', x: z.x, y: z.y }); }
        else if (back > 90) z.vz = back; else { z.vz = 0; z.on = 1; }
      }
    }
    /* how high it flies only saves them with the old switch on: hit out of the top of a throw it would sail over everybody */
    if (!K.ball && !z.ult && !z.calm && (z.armed ? K.wTouch : K.qTouch) && (low || !K.wTime) && !CL) for (const t of w.units) if (t.team !== u.team && !t.dead && !t.gone && !(t.inv > 0) && t.kind !== 'building' && dist(t, z) < t.r + z.s) return boom(u, z);
    if (!CL && K.qZip > 0) for (const t of w.champs) if (t.team === u.team && !t.dead && dist(t, z) < K.qNear) zip(t, K.qZip, .25, 'bbnear');
  };
  /* the bat gets there. Whoever stands in front of him is hit: a tap slows, more each time, a wound up swing pushes, and all the way wound up a push into a wall stuns.
     A bomb in reach leaves toward the cursor */
  const meet = (u, c, f = 0) => {
    const K = k(u), a = aim(u, c), hard = mix(K.wTap / 100, 1, f), tap = f < K.wQuick / 100; let z = inReach(u, mine(u), K);
    /* the ball still in his hand: he flips it up and hits it, all in the one swing */
    if (!z && K.ball && (K.wHand || u.bbGot > 0) && !CL && !mine(u).length) { const fresh = u.bbGot > 0 ? 1 : 0; u.bbGot = 0; z = zone(u, 'bbbomb', u.x + a[0] * 30, u.y + a[1] * 30, K.qBlast, 900, { h: K.bHand, vx: 0, vy: 0, vz: 0, how: 'air', fresh, on: 0, armed: 0, fuse: K.qFuse, age: 0, hits: 0, n: 0, rev: 0, net: NET }); grow(z, K); } // a ball he caught a blink ago counts as hit on its way in
    if (!u.dash) { u.fx = a[0]; u.fy = a[1]; } // in a slide he keeps looking where he slides, the bat goes where the cursor is all the same
    const n = cone(u, u.x, u.y, a[0], a[1], K.wReach, K.wDeg, t => {
      damage(u, t, dm(u, 'w') * hard + rung(u, t), { spell: 1 }); show(u, 'bbbonk', { v: 'none', t, x: t.x, y: t.y, dx: a[0], dy: a[1], n: f }); /* the bat on somebody: its crack on them, harder the longer he wound up */ if (t.dead || t.kind === 'building') return;
      if (tap) { t.bbS = t.bbT > 0 ? Math.min(3, (t.bbS || 0) + 1) : 1; t.bbT = K.wSlowT + .5; slow(t, K.wSlow / 100 * t.bbS, K.wSlowT); }
      else shove(t, a[0], a[1], K.wPush * hard, { v: 900, ease: 1, ...(f >= 1 ? { stun: K.wStun, by: u, n: 1 } : {}) });
    });
    if (!z) { if (K.wLate > 0) u.bbL = { t: K.wLate, c, f }; show(u, 'bbswing', { v: 'none', n }); return; } // a bomb that comes into reach a moment after the swing is still hit
    crack(u, z, a, f, c);
  };
  const crack = (u, z, a, f, c) => {
    const K = k(u), hard = mix(K.wTap / 100, 1, f), was = z.h, L = launch(z, K, a[0], a[1], f, c), S = L.S, e = Math.max(0, S.e), sp = Math.hypot(L.vx, L.vy), far = L.on ? sp * sp / (2 * K.qGrip) : sp * (L.vz + Math.sqrt(L.vz * L.vz + 2 * K.wFall * e)) / K.wFall; delete L.S; delete L.hard; delete L.top; if (L.ax != null) a = [L.ax, L.ay]; delete L.ax; delete L.ay;
    if (L.hr) show(u, 'bbhome', { v: 'none', x: z.x, y: z.y });
    Object.assign(z, L, { armed: 1, calm: 0, soft: 0, drop: 0, fresh: 0, bw: 0, hitC: 0, pw: L.hr ? Math.min(1.5, f + .5) : f, struck: new Set(), n: 0, hits: z.hits + 1, fuse: Math.max(z.fuse, K.wFuse), rev: z.rev + 1 });
    u.bbLast = { how: S.how, high: e, up: S.up, far, hard, v: sp, t: w.t }; // for the line in the Workshop
    show(u, 'bbhit', { v: 'none', x: z.x, y: z.y, dx: a[0], dy: a[1], n: .4 + .6 * f, how: z.hr ? 'home' : S.how, h: was });
  };
  const swing = (u, c) => { const K = k(u), f = cl(u.bbC.t / K.wCharge, 0, 1); u.bbC = null; cd(u, 'w'); u.bbW = { t: 0, d: K.wWait, c: { x: c.x, y: c.y }, f }; move(u, 'swing', K.wWait); const a = aim(u, c); show(u, 'bbcut', { v: 'none', dx: a[0], dy: a[1], n: f, r: K.wReach }); };
  return {
    own: 'we', hold: 'w', power: (u, t, d) => d + rung(u, t), quick: (u, q) => q !== 'e', /* nothing of his waits for anything else of his: he throws, swings and blows it up in the middle of a slide, and a wind up goes on through all of it */ speed: (u, v) => u.bbC ? v * (1 - k(u).wDrag / 100) : v, tied: (u, q) => q === 'w' && !!u.bbW,
    again: (u, q) => q === 'w' && u.bbC ? (k(u).wKeep > 0 ? Math.max(.05, k(u).wCharge + k(u).wKeep - u.bbC.t) : 99) : q === 'q' && (k(u).qPop || k(u).ball) && mine(u).some(z => z.how !== 'slam' && z.how !== 'pull') ? 9 : 0, gap: (u, q) => q === 'q' && k(u).ball ? u.bbR || 0 : 0, /* the time left before the wind up lets go by itself */
    rings: (u, mine) => { const C = mine && u.bbC, K = k(u), f = C ? cl(C.t / K.wCharge, 0, 1) : 0; /* the reach of the bat, growing as he winds up. Where a bomb would go is drawn by beeboAim in fx/beebo.js, with the cursor */
      return C ? [{ r: 46 + (K.wReach - 46) * f, c: f >= 1 ? '#ffd35a' : '#ffffff', soft: f < 1 }] : []; }, need: (u, q) => q === 'r' && !k(u).rFlip && !mine(u).some(z => z.how !== 'slam' && z.how !== 'pull') ? 'Throw a bomb first' : '',
    tags: u => [u.rank.e && { a: 'e', n: u.eN ?? Math.round(k(u).eDashes), t: u.eN < Math.round(k(u).eDashes) ? u.eR : 0, of: w.cool(u, 'e') }],
    lit: (u, q) => (q === 'w' && !!u.bbC) || (q === 'q' && (k(u).qPop || k(u).ball) && mine(u).length > 0) || q === 'r' && u.rank.r > 0 && !(u.cd.r > 0) && (k(u).rFlip || mine(u).length > 0),
    tick(u) {
      for (const z of mine(u)) fly(u, z);
      if (!CL) for (const t of w.units) { if (t.bbT > 0 && (t.bbT -= T) <= 0) t.bbS = 0; if (t.bbM > 0 && t.bbBy === u) t.bbM -= T; if (t.bbLk > 0) t.bbLk -= T; }
      /* E holds slides. The cooldown only shows once all are gone. eR is the time to the next one */
      if (u.rank.e) { const N = Math.max(1, Math.round(k(u).eDashes)); if (u.eN == null || u.eN > N) u.eN = N; if (u.eN === 0 && !(u.cd.e > 0) && u.eR > 2 * T) { u.eN = N; u.eR = 0; }
        if (u.eN < N) { if (!(u.eR > 0)) u.eR = w.cool(u, 'e'); if ((u.eR -= T) <= 0) { u.eN++; u.eR = u.eN < N ? w.cool(u, 'e') : 0; } } u.cd.e = u.eN > 0 ? 0 : u.eR; }
      const out = u.dead || u.stun > 0 || u.up > 0 || u.charm, C = u.bbC, W = u.bbW;
      if (C) { if (out) u.bbC = null; else if ((C.t += T) >= k(u).wCharge + k(u).wKeep && k(u).wKeep > 0) swing(u, C.c); }
      if (u.bbGot > 0) u.bbGot -= T; if (u.bbR > 0) u.bbR -= T;
      if (u.bbL) { const B = u.bbL, z = !out && (B.t -= T) > 0 && inReach(u, mine(u), k(u)); if (z) crack(u, z, aim(u, B.c), B.f, B.c); if (z || out || B.t <= 0) u.bbL = null; }
      if (!W) return; if (out) { u.bbW = null; return; }
      if ((W.t += T) >= W.d - 1e-9) { u.bbW = null; meet(u, W.c, W.f); }
    },
    /* thrown to the cursor in an arc, or with `qAim` off always the same toss a little in front of him. He can walk on while it is in the air. Q again blows it up */
    q(u, c) {
      const K = k(u), old = mine(u).filter(z => z.how !== 'slam' && z.how !== 'pull').pop();
      if (K.ball && mine(u).length) { /* his ball is out: Q calls it back */ if (!old || old.how === 'back' || old.age < K.qLock || u.bbR > 0) return false; u.bbR = K.bRecall; Object.assign(old, { how: 'back', soft: 0, hitC: 0, drop: 0, armed: 0, on: 0, vx: 0, vy: 0, vz: 0, struck: new Set(), rev: old.rev + 1 }); const D = Math.max(K.bCatch, dist(u, old) / K.bBack + K.bWait); /* never a long hang: the ball is on its way after a beat, the catch clip stretches to fit */ old.bw = D - dist(u, old) / K.bBack; show(u, 'bbcall', { v: 'none', x: old.x, y: old.y }); move(u, 'catch', D); /* the whole gesture: reach, pull, and the ball in his mitt at the end */ return; }
      if (old && K.qPop) { if (old.age < K.qLock) return false; return boom(u, old); } /* a second press right on the first is one press too many, not a wish to blow it up in his hand */
      const a = aim(u, c); if (!u.path && !u.dash) { u.fx = a[0]; u.fy = a[1]; } const up = Math.sqrt(2 * K.qFall * Math.max(1, (K.ball ? K.bHigh : K.qHigh) - K.qHand)), air = (up + Math.sqrt(up * up + 2 * K.qFall * K.qHand)) / K.qFall, far = u.bbC && K.qSet > 0 ? K.qSet : K.qAim ? cl(a[2], 60, K.qRange) : K.qFar; // while he winds up it only pops up in front of him: the cursor stays on where it should go
      const z = zone(u, 'bbbomb', u.x + a[0] * 34, u.y + a[1] * 34, K.qBlast, K.ball ? 900 : 60, { h: (K.ball ? K.bSize : K.qSize) + K.qHand, vz: up, vx: a[0] * (far - 34) / air, vy: a[1] * (far - 34) / air, how: 'toss', on: 0, armed: 0, fuse: K.qFuse, age: 0, hits: 0, n: 0, rev: 0, net: NET }); grow(z, K);
      show(u, 'bbtoss', { v: 'none' }); move(u, 'pop', .1);
    },
    /* the first press starts the wind up, letting go (the page sends the key again) swings. He can walk through both */
    w(u, c) { if (u.bbC) return swing(u, c); u.bbC = { t: 0, c: { x: c.x, y: c.y } }; show(u, 'bbwind', { v: 'none' }); },
    /* a short slide along the street, fast off the mark, and then he runs faster for a moment */
    e(u, c) {
      const K = k(u), a = aim(u, c), len = K.ball && K.eBlast ? K.bDash : K.eLen, go = Math.max(1, march(u, a[0], a[1], len));
      /* with the ball that stays, E blows it up. Out on the street it goes off where it is. In his hand the blast throws him toward the cursor: that is his dash.
         Either way a new one is in his hand at once */
      const pop = (x, y) => { show(u, 'bbboom', { v: 'blast', x, y, r: K.qBlast, tint: '#ffd35a', how: 'pop', h: 0 }); hits(u, x, y, K.qBlast, t => { damage(u, t, dm(u, 'q') * K.bPop / 100 + mark(u, t, 1), { spell: 1 }); if (!t.dead && t.kind !== 'building') { const d = Math.hypot(t.x - x, t.y - y) || 1; shove(t, (t.x - x) / d, (t.y - y) / d, K.qPush, { v: 700, ease: 1 }); } }); };
      if (K.ball && K.eBlast) { u.eN = Math.max(0, (u.eN ?? Math.round(K.eDashes)) - 1); if (!(u.eR > 0)) u.eR = w.cool(u, 'e'); u.cd.e = u.eN > 0 ? 0 : u.eR;
        pop(u.x, u.y); u.fx = a[0]; u.fy = a[1]; u.path = null; if (u.order && u.order.k !== 'attack') u.order = null;
        u.dash = { dx: a[0], dy: a[1], left: go, v: K.bFast, step() { if (u.dash) u.dash.v = Math.max(K.bFast * .5, u.dash.v - K.bFast * 1.2 * T); } }; zip(u, K.eZip, K.eZipT, 'bbslide', true);
        show(u, 'bbslide', { v: 'none', dx: a[0], dy: a[1] }); move(u, 'blast', go / K.bFast * 1.2); return; }
      u.fx = a[0]; u.fy = a[1]; u.path = null; if (u.order && u.order.k !== 'attack') u.order = null;
      u.eN = Math.max(0, (u.eN ?? Math.round(K.eDashes)) - 1); if (!(u.eR > 0)) u.eR = w.cool(u, 'e'); u.cd.e = u.eN > 0 ? 0 : u.eR;
      u.dash = { dx: a[0], dy: a[1], left: go, v: K.eFast, step() { if (u.dash) u.dash.v = Math.max(K.eFast * .5, u.dash.v - K.eFast * 1.5 * T); } }; zip(u, K.eZip, K.eZipT, 'bbslide', true);
      show(u, 'bbslide', { v: 'none', dx: a[0], dy: a[1] }); move(u, 'slide', go / K.eFast * 1.3);
    },
    /* the newest bomb goes straight down from where it is. The higher it was, the harder it hits those it pulls in */
    r(u, c) {
      const K = k(u), z = mine(u).filter(z => z.how !== 'slam' && z.how !== 'pull').pop(); if (!z && !K.rFlip) return false;
      if (K.rDrop > 0) move(u, 'slam', K.rDrop); // the move stretches itself so his bat meets the street as the bomb does
      if (!z) { /* no bomb out: one is thrown to the cursor now, quick and low, and does it where it lands */
        const a = aim(u, c), far = cl(a[2], 60, K.rRange), air = Math.max(.1, K.rDrop || .3), up = (K.qFall * air * air / 2 - K.qHand - K.qSize * (1 - K.qSmall / 100)) / air; // up just so fast that it is down in that time if (!u.path && !u.dash) { u.fx = a[0]; u.fy = a[1]; }
        const n = zone(u, 'bbbomb', u.x + a[0] * 34, u.y + a[1] * 34, K.qBlast, K.ball ? 900 : 60, { h: K.qSize + K.qHand, vz: up, vx: a[0] * (far - 34) / air, vy: a[1] * (far - 34) / air, how: 'toss', ult: 1, on: 0, armed: 0, fuse: K.qFuse, age: 0, hits: 0, n: 0, rev: 0, net: NET }); grow(n, K);
        show(u, 'bbslam', { v: 'none', x: n.x, y: n.y, h: n.h }); return;
      }
      const e = Math.max(0, z.h - z.s), sd = K.rDrop > 0 ? K.rDrop : e / K.rFast; Object.assign(z, { sd, sv: e / Math.max(T, sd), how: 'slam', armed: 1, rev: z.rev + 1, vx: 0, vy: 0, vz: 0, on: 0, from: e, more: dm(u, 'r') * (1 + K.rHigh / 100 * cl(e / Math.max(1, K.rTop), 0, 1)) });
      show(u, 'bbslam', { v: 'none', x: z.x, y: z.y, h: z.h });
    }
  };
};

/* his ball while it is out, on every screen. Set by the page: see world.js */
const bombOf = u => (Beebo.out ? Beebo.out(u) : null);
const add = put => put('beebo', {
  name: 'Beebo', dev: 1, role: 'Fighter. A small guy with a big bat', hp: 640, hpG: 108, ad: 64, adG: 3.4, armor: 32, arG: 4.5, as: .75, asG: 3, ms: 335, range: 74, body: 58, regen: 4.5, wind: .18,
  passive: ['Two hits', 'Hit a champion with the ball and with the bat within 4 s, in either order, for bonus damage and a burst of speed.'],
  q: ['Ball', 'A quick toss to the cursor: the ball lands and stays there. While he winds up his bat it only pops up in front of him, ready to be hit. With the ball out, this pulls it back to his mitt, and it hits every enemy in its way.'],
  w: ['Batter up', 'Hold to wind up, let go to swing at the cursor. He can wind up while he walks, tosses and slides. The ball in reach is hit along the street to the cursor and slides to a stop there: further and harder the longer he wound up. Every enemy in its way is hit and knocked along, and the ball goes on, a little slower. Hit the ball on its way back to him for a home run: faster, further and harder. Without the ball a tap slows and a wound up swing pushes back.'],
  e: ['Slide', 'A short slide along the street to the cursor, then he runs faster for a moment. He can toss and swing in the middle of it. 2 charges.'],
  r: ['Switch sides', 'The ball slams down where it is, or where he throws it. A moment later every enemy in its ring is thrown through the ball to its other side and stunned for a moment.'],
  cd: { q: [6, 5.5, 5, 4.5, 4], w: [.45, .45, .4, .4, .35], e: [8, 7.5, 7, 6.5, 6], r: [100, 85, 70] },
  dmg: { q: ['Bomb', [70, 110, 150, 190, 230], { ad: .6 }], w: ['Bat', [30, 50, 70, 90, 110], { ad: .5 }], r: ['Pulled in, from the street', [100, 175, 250], { plus: .5 }] },
  kit: {
    qAim: ['Q goes to the cursor (0: always the same toss in front of him)', 1, '', [0, 1, 1]], qRange: ['Q throw, how far at most', 520, ' units', [150, 1000, 10]], ball: ['One ball that stays out, and Q calls it back (0: a bomb that blows up)', 1, '', [0, 1, 1]], bSize: ['Ball size', 24, ' units', [10, 80, 2]], bWide: ['Ball hits whoever it flies through within', 30, ' units', [20, 150, 5]], bLand: ['Ball hits around where it lands within', 90, ' units', [30, 250, 5]], bKnock: ['Ball off the bat knocks a champion back', 160, ' units', [0, 400, 10]], bStop: ['Ball off the bat stops on the first champion and bonks off (0: it goes on through)', 0, '', [0, 1, 1]], bHang: ['Ball stands still on a champion it hits for', .05, ' s', [0, .2, .01]], bTug: ['Ball on its way back tugs a champion this far toward him', 40, ' units', [0, 200, 5]], bDrag: ['Ball loses this much speed for each champion it hits', 30, '%', [0, 90, 5]], bRecall: ['Q cannot pull the ball back again for', 2, ' s', [0, 8, .25]], bOver: ['Ball slides back this far off who it hit', 40, ' units', [0, 250, 5]], bMinion: ['Ball loses this much speed for each minion it knocks aside', 15, '%', [0, 100, 5]], bPass: ['Ball called back, everyone after the first champion gets this much', 50, '%', [0, 200, 5]], wHand: ['W hits the ball straight out of his hand, without a toss (0: no)', 0, '', [0, 1, 1]], eBlast: ['E is a blast from his mitt that throws him (0: the slide)', 0, '', [0, 1, 1]], bShot: ['Ball off the bat, speed', 2600, '', [800, 5000, 50]], bNear: ['Ball off the bat goes this far on a tap', 550, ' units', [200, 1500, 25]], bFar: ['Ball off the bat goes this far wound up all the way', 1150, ' units', [300, 2500, 25]], bBack: ['Ball comes back this fast', 2800, '', [600, 4000, 50]], bWait: ['Ball called back waits at least', .12, ' s', [0, 1, .05]], bCatch: ['Ball called back takes at least', .32, ' s', [.1, 1.5, .05]], bGrip: ['Ball off the bat, how hard the street stops it at the end', 16000, '', [1000, 40000, 500]], bHome: ['Ball hit on its way back goes this much faster and further', 40, '%', [0, 150, 5]], bHomeDmg: ['Ball hit on its way back hits this much harder', 40, '%', [0, 200, 5]], bGrace: ['Ball caught this long ago still counts as hit on its way back', .2, ' s', [0, .6, .02]], bHigh: ['Ball toss, how high', 110, ' units', [60, 400, 5]], bHand: ['Ball comes back this high', 60, ' units', [10, 200, 5]], bCd: ['Q is ready this long after the catch at most', 1, ' s', [0, 6, .1]], bPop: ['E blast, this much of the damage of Q', 130, '%', [0, 300, 5]], bDash: ['E in his hand throws him', 380, ' units', [100, 800, 10]], bFast: ['E in his hand, speed', 1700, '', [600, 3000, 50]], bLeash: ['Ball comes home by itself when he is further away than', 1500, ' units', [600, 4000, 50]], qHops: ['Q bounces this many times, then blows up where it lands (0: it bounces lower and lower and lies there)', 2, '', [0, 5, 1]], qHop: ['Q each bounce leaves the street at least this fast', 1000, '', [200, 2500, 25]], qTouch: ['Q a thrown bomb blows up on the first enemy too (0: no)', 1, '', [0, 1, 1]], qPop: ['Q again blows it up (0: no)', 0, '', [0, 1, 1]], qLock: ['Q again does nothing for', .2, ' s', [0, 1, .05]], qGrow: ['Q grows for', 1.2, ' s', [.1, 8, .1]], qSmall: ['Q size, blast and damage at the start', 55, '%', [20, 100, 5]], qNear: ['Q his team is faster within', 300, ' units', [100, 600, 10]], qZip: ['Q his team is faster by', 20, '%', [0, 60, 5]],
    qHigh: ['Q toss, how high', 160, ' units', [120, 700, 10]], qFall: ['Q toss, how hard it falls (gravity)', 5000, '', [300, 9000, 25]], qSet: ['Q while he winds up pops up this far in front of him (0: to the cursor)', 120, ' units', [0, 400, 10]], qFar: ['Q toss, how far in front', 105, ' units', [40, 300, 5]], qHand: ['Q leaves his hand at', 50, ' units high', [20, 120, 5]],
    qStick: ['Q a thrown bomb loses this much speed where it lands', 45, '%', [0, 100, 5]], qBounce: ['Q bounce', 65, '%', [0, 90, 5]], qScrub: ['Q speed lost along the street at a bounce', 25, '%', [0, 90, 5]], qGrip: ['Q rubs to a stop, how hard', 1800, '', [200, 6000, 50]],
    qFuse: ['Q fuse', 5, ' s'], qSize: ['Q size of the bomb', 70, ' units', [10, 200, 2]], qBlast: ['Q blast', 170, ' units'], qPush: ['Q push', 90, ' units'], qOver: ['Q flies over heads above', 150, ' units'], qLeft: ['Q damage at the start', 55, '%'],
    wTime: ['W how high the bomb is says how steep it leaves (0: always the same)', 0, '', [0, 1, 1]], wTouch: ['W a hit bomb blows up on the first enemy (0: no)', 1, '', [0, 1, 1]], wWall: ['W a hit bomb blows up on a wall (0: bounces off)', 1, '', [0, 1, 1]], wStreet: ['W a hit bomb blows up where it first lands (0: bounces)', 0, '', [0, 1, 1]], wStill: ['W a hit bomb blows up when it lies still (0: stays to be hit again)', 0, '', [0, 1, 1]], wArcTap: ['W a tap sends the bomb off this steep', 2, ' degrees', [0, 60, 1]], wArc: ['W wound up all the way it leaves this steep', 6, ' degrees', [0, 60, 1]], wQuick: ['W a swing wound up less than this is a tap', 25, '%', [0, 100, 5]], wSlow: ['W a tap slows by, each time', 12, '%', [0, 30, 1]], wSlowT: ['W a tap slows for', 1.5, ' s'], wStun: ['W all the way wound up, into a wall stuns for', .8, ' s'], wDrag: ['W walks slower while winding up, by', 30, '%', [0, 80, 5]],
    wCarry: ['W the bomb keeps this much of the speed it had', 60, '%', [0, 100, 5]], wLift: ['W and this much of its speed up or down', 50, '%', [0, 100, 5]], wCatch: ['W reaches a bomb he has just thrown from this far', 340, ' units', [100, 700, 10]], wWait: ['W time to the hit', .07, ' s', [.02, .4, .01]], wReach: ['W reach', 175, ' units', [80, 350, 5]], wTall: ['W reaches up to', 340, ' units', [100, 800, 10]], wHigh: ['W height of the bat', 75, ' units', [30, 160, 5]],
    wCharge: ['W time to wind up all the way', .6, ' s', [.1, 2, .05]], wKeep: ['W lets go by itself after holding a full wind up for (0: never)', 0, ' s', [0, 6, .1]], wTap: ['W a tap hits this hard', 40, '%', [10, 100, 5]], wAimed: ['W sends the bomb to the cursor (0: the same hit every time)', 1, '', [0, 1, 1]], wBonus: ['W a bomb already flying that way can go this much further', 25, '%', [0, 100, 5]], wBounce: ['W bounce of a hit bomb', 30, '%', [0, 100, 5]], wHop: ['W a hit bomb leaves the street at least this fast at a bounce', 250, '', [100, 2000, 25]], wLate: ['W still hits a bomb that comes into reach this long after the swing', .15, ' s', [0, .5, .01]], wPower: ['W speed off the bat, wound up all the way', 1700, '', [500, 4000, 25]], wFall: ['W how hard a hit bomb falls (gravity)', 2400, '', [300, 6000, 25]], wCurve: ['W how long it stays flat near the bat (1: even)', 1.5, '', [.5, 3, .1]], wGround: ['W speed of a bomb hit off the street, wound up all the way', 1400, '', [300, 4000, 25]], wLow: ['W at the bat it leaves this steep', 6, ' degrees', [0, 30, 1]], wUp: ['W at the top of the toss it leaves this steep', 84, ' degrees', [45, 90, 1]],
    wDown: ['W at the street it goes down this steep', 25, ' degrees', [0, 60, 1]], wFuse: ['W fuse after a hit, at least', 3, ' s'], wDeg: ['W bat to each side', 55, ' degrees'], wPush: ['W push with the bat, wound up all the way', 220, ' units'],
    pOn: ['Passive on (0: no passive)', 1, '', [0, 1, 1]], pTime: ['Passive, rung for', 4, ' s'], pHit: ['Passive, bonus damage', 30, '', [0, 200, 5]], pAd: ['Passive, plus this much of his attack damage', 50, '%', [0, 150, 5]], pZip: ['Passive, he runs faster by', 30, '%'], pBoth: ['Passive, the bat marks too, either one first (0: bomb first only)', 1, '', [0, 1, 1]], pLock: ['Passive, the same champion cannot be marked again for', 5, ' s', [0, 15, .5]], pCd: ['Passive takes this much off the cooldown of Q', 1.5, ' s', [0, 5, .1]], pZipT: ['Passive, faster for', 1.5, ' s'],
    eLen: ['E slide', 230, ' units'], eFast: ['E speed at the start', 1300, '', [400, 2500, 25]], eDashes: ['E charges', 2, '', [1, 3, 1]], eZip: ['E faster after it by', 45, '%', [0, 100, 5]], eZipT: ['E faster for', 1.5, ' s'],
    rRing: ['R pulls in from', 320, ' units', [120, 600, 10]], rDrop: ['R the bomb reaches the street in (0: at R speed down)', .35, ' s', [0, 1, .05]], rFast: ['R speed down', 2600, '', [600, 6000, 50]], rPull: ['R time to pull them in', .25, ' s', [.05, 1, .05]], rHigh: ['R more damage from the top', 100, '%', [0, 300, 10]], rFlip: ['R throws them to the other side of the bomb (0: pulls them onto it)', 1, '', [0, 1, 1]], rRange: ['R with no bomb out, how far he throws one', 520, ' units', [100, 1000, 10]], rWait: ['R the ring shows this long before it throws them', .45, ' s', [.1, 2, .05]], rOut: ['R they land this far past the bomb', 300, ' units', [50, 600, 10]], rYank: ['R the throw takes', .35, ' s', [.1, 1, .05]], rStun: ['R stun after they land', .4, ' s', [0, 2, .05]], rMid: ['R closer to the bomb than this they go away from Beebo', 40, ' units', [0, 150, 5]], rAfter: ['R the bomb blows up this long after', 1, ' s', [.2, 4, .1]], rTop: ['R the top is', 600, ' units high', [100, 1500, 25]]
  },
  make: rules, snd: { swing: 'bbcrack' }, plan: ['boots', 'blade', 'vest', 'riot', 'cutter', 'runners', 'spiked', 'dumbbell', 'opener', 'porcupine'], ai: {}, look: { human: 'beebo', play: clip => clip === 'slam' && !(root.FX && root.FX.get && root.FX.get('bb.ult') === 0) ? 'pull' : clip /* the ult: the mitt rips the ball down, or with His ult in Effects at 0 he jumps and slams the bat down */, ball: u => !bombOf(u) /* he has it, so it lies in his mitt */, back: u => { const z = bombOf(u); return z ? [z.x, z.y] : null; } /* where it comes back from, for the catch */, charge: u => u.bbC ? u.bbC.t / u.def.kit.wCharge : null, carry: () => ['strut', 'ready', 'drag'][root.FX && root.FX.get ? root.FX.get('bb.carry') ?? 2 : 2] /* walking: the bat trailing low behind him, or with His walk in Effects low in both hands (1) or on his shoulder (0). charge: how far he is wound up, for "wind" in the moves file. He is moved by human.js, from public/moves/beebo.json */ }
});
const Beebo = { add, strike, drift, launch, inReach, landing };
root.Beebo = Beebo;
if (typeof module !== 'undefined') module.exports = Beebo;
})(typeof window !== 'undefined' ? window : globalThis);
