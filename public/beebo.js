'use strict';
/* Fungo (key `beebo`), Omie's. Not finished: only the Workshop and the testing arena have him. Built again from nothing on December 31. The kits before it are in git, up to fd0ad72.

   He has one ball and one bat, and everything he does is a play from a baseball field:
     Q      throws the ball to the cursor. It lands, hits a little and lies there
     Q      with the ball out calls it. Three ways to try, `call` in his numbers:
              0 to his mitt    it flies straight to him, wherever he goes, through everybody on the way
              1 fly ball       it goes up and comes down where he pointed. He has to be under it, on his feet or in a dive
              2 throw across   it goes along a line to where he pointed, through everybody. He catches it when he stands in the line
     W      held he winds up, let go he swings. It hits people and the ball, and the ball goes to the cursor
     E      a headlong dive. The ball caught in it is a diving catch
     R      the ball slams down where it is, and everybody around it is pulled together on it
   One rule ties them together, his passive: a ball he has called is hot until he has it, and a diving catch keeps it hot. A hot ball that meets the bat is a home run.

   The ball is the zone `bbbomb`: x, y, h how high its middle is, s its size, vx, vy, vz its speed, hot seconds it is still hot. `how` says what it is doing:
     toss thrown, rest lies there, back coming to his mitt, fly up in the air, line on its way across, shot off the bat, slam coming down for the ult, pull lying in the ult's ring
   While no such zone of his is out, he has it in his mitt. drift() moves it, the same on the server and on every page. Only the rules decide whom it hits and who has it.
   How he moves: moves/beebo.json. How it looks: fx/beebo.js and fx/beebo-cel.js */
(root => {
const T = 1 / 60, TO_MITT = 0, FLY = 1, ACROSS = 2;
const mix = (a, b, k) => a + (b - a) * k, cl = (v, a, b) => Math.max(a, Math.min(b, v)), far = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

/* what the server tells the other players about the ball, when it is thrown and each time it changes its way (`rev`) */
const NET = ['h', 's', 'vx', 'vy', 'vz', 'how', 'go', 'left', 'long', 'hold', 'hot', 'home', 'tx', 'ty', 'pt'];

/* ---------- how the ball moves ---------- */
/* off the bat: full speed, then the street rubs it to a stop right where it was sent */
const slid = (z, K, v) => Math.max(140, Math.min(v, Math.sqrt(2 * K.wGrip * Math.max(0, z.go))));
const along = (z, s) => { const v = Math.hypot(z.vx, z.vy) || 1; z.x += z.vx / v * s; z.y += z.vy / v * s; z.go -= s; };
/* one step. Returns true when it got where it was going */
const step = (z, K) => {
  if (z.hot > 0) z.hot = Math.max(0, z.hot - T);
  if (z.how === 'pull') { z.pt = Math.max(0, z.pt - T); return z.pt <= 0; }
  if (z.hold > 0) { z.hold -= T; return false; } // it shakes on the spot before it leaves, or stands still on somebody it hit
  if (z.how === 'toss') { z.x += z.vx * T; z.y += z.vy * T; z.vz -= K.qFall * T; z.h = Math.max(z.s, z.h + z.vz * T); return z.h <= z.s; }
  if (z.how === 'slam') { z.left -= T; z.h = Math.max(z.s, z.h - z.vz * T); return z.left <= 1e-6; }
  if (z.how === 'fly') { z.left -= T; z.x += z.vx * T; z.y += z.vy * T; z.vz -= rise(z.long, K) * T; z.h = Math.max(z.s, z.h + z.vz * T); return z.left <= 1e-6; }
  if (z.how === 'shot') { const s = Math.min(z.go, slid(z, K, Math.hypot(z.vx, z.vy)) * T); along(z, s); z.h += (z.s - z.h) * .3; return z.go <= 1e-6; }
  if (z.how === 'line') { along(z, Math.min(z.go, K.aSpeed * T)); z.h += ((z.go < 140 ? z.s : K.cHand) - z.h) * .2; return z.go <= 1e-6; }
  if (z.how === 'back' && z.own && z.own.x != null) { const d = far(z, z.own) || 1, s = Math.min(d, K.cSpeed * T); z.x += (z.own.x - z.x) / d * s; z.y += (z.own.y - z.y) / d * s; z.h += (K.cHand - z.h) * .3; return d - s < 40; }
  return false;
};
/* a fly ball is fHigh above the street in the middle of its way, however long that takes */
const rise = (t, K) => 8 * K.fHigh / (t * t);
/* somebody else's ball, carried on between two words from the server */
const drift = (z, K, dt) => { for (let left = Math.min(dt, .25); left > 1e-6; left -= T) if (step(z, K) && z.how !== 'back' && z.how !== 'pull') { Object.assign(z, { vx: 0, vy: 0, vz: 0, h: z.s, how: 'rest' }); } };

/* which of these balls his bat would reach right now. One that is in the air near him counts from further away, so a wound up swing meets it */
const MOVING = new Set(['toss', 'back', 'line']), STRUCK = new Set(['slam', 'pull']);
const inReach = (u, zs, K) => zs.filter(z => z.k === 'bbbomb' && !z.done && z.h != null && !STRUCK.has(z.how) && far(u, z) < (MOVING.has(z.how) && !(z.hold > 0) ? K.wCatch : K.wReach) + z.s && z.h - z.s < K.wTall).sort((a, b) => far(u, a) - far(u, b))[0];
const isHot = z => z.hot > 0 || z.how === 'back' || z.how === 'line' || z.how === 'fly';
/* where the bat sends a ball: to the cursor, as far as the wind up allows (f from 0 to 1). A hot one goes faster and further */
const launch = (z, K, a, f, c) => {
  const home = isHot(z) ? 1 : 0, more = 1 + home * K.hFar / 100, top = mix(K.wNear, K.wFar, f) * more, want = Math.hypot(c.x - z.x, c.y - z.y), ax = want > 40 ? (c.x - z.x) / want : a[0], ay = want > 40 ? (c.y - z.y) / want : a[1], go = cl(want, 60, top);
  return { home, top, ax, ay, go, vx: ax * K.wShot * more, vy: ay * K.wShot * more, x: z.x + ax * go, y: z.y + ay * go };
};

const rules = ({ w, k, dm, aim, cone, hits, damage, shove, slow, zone, show, move, march, cd, CL, dist }) => {
  const ballOf = u => w.zones.find(z => z.k === 'bbbomb' && z.own === u && !z.done);
  const out = u => u.dead || u.stun > 0 || u.up > 0 || !!u.charm; // he can do nothing
  const blocked = (x, y) => { const n = w.map.nav, i = Math.floor((x - n.ox) / n.D), j = Math.floor((y - n.oy) / n.D); return i < 0 || j < 0 || i >= n.W || j >= n.H || w.inWall(x, y) || n.clr[j * n.W + i] < 1; };
  const push = (t, ...a) => { if (!CL && !t.dead && t.kind !== 'building') shove(t, ...a); };
  const put = (z, o) => Object.assign(z, { vx: 0, vy: 0, vz: 0, hold: 0 }, o, { rev: z.rev + 1 });
  const fresh = z => { z.met = new Set(); z.first = 1; };
  const pay = u => { if (!(w.cheat && w.cheat.cd)) return; u.bbR = Math.min(u.bbR, .5); }; // no cooldowns in the testing tools: the call is quick again too

  /* ---------- the ball meets people ---------- */
  /* it goes through everybody in its way, each of them once. The first champion gets all of it, the others a part. Off the bat it knocks them along and loses speed.
     Called, it tugs them a step the way it goes */
  const through = (u, z) => {
    const K = k(u), shot = z.how === 'shot', v = Math.hypot(z.vx, z.vy), d = far(u, z) || 1, dx = v ? z.vx / v : (u.x - z.x) / d, dy = v ? z.vy / v : (u.y - z.y) / d;
    for (const t of w.units) {
      if (t.team === u.team || t.dead || t.gone || t.inv > 0 || t.kind === 'building' || z.met.has(t) || dist(t, z) >= t.r + K.cWide) continue;
      const champ = t.kind === 'champ', first = champ && z.first; z.met.add(t); if (champ) z.first = 0;
      const hard = shot ? (.7 + .6 * z.f) * (z.home ? 1 + K.hDmg / 100 : 1) : 1;
      damage(u, t, dm(u, 'q') * hard * (first || !champ ? 1 : K.cPass / 100), { spell: 1 });
      show(u, 'bbthru', { v: 'none', t, x: t.x, y: t.y, dx, dy, n: (first ? 1 : .5) * (z.home && shot ? 1.5 : 1), how: z.how });
      if (!shot) { if (champ && K.cTug > 0) push(t, dx, dy, K.cTug, { v: 900, ease: 1 }); continue; }
      if (champ) { push(t, dx, dy, K.wKnock * (.5 + .5 * z.f), { v: 1500, ease: 1 }); z.hold = K.wHang; } else push(t, -dy, dx, 40, { v: 500, ease: 1 });
      const less = 1 - (champ ? K.wLose : K.wMinion) / 100; z.vx *= less; z.vy *= less; z.rev++;
    }
  };
  /* it comes down on the street and lies there. r: how far around it that hits */
  const land = (u, z, r, how = 'land') => {
    put(z, { how: 'rest', h: z.s, home: 0 }); show(u, 'bbland', { v: 'none', x: z.x, y: z.y, r, how });
    if (r) hits(u, z.x, z.y, r, t => { damage(u, t, dm(u, 'q'), { spell: 1 }); });
  };
  /* ---------- he gets it ---------- */
  /* how: mitt (it came to him), run (he was there), dive, or pick (it lay there and he dived on it) */
  const caught = (u, z, how) => {
    const K = k(u); z.done = 1; u.cd.q = Math.min(u.cd.q || 0, K.cCd); u.bbGot = how === 'pick' ? 0 : K.hAfter;
    if (how === 'dive') { u.bbHot = K.hKeep; u.cd.e = Math.max(0, (u.cd.e || 0) * (1 - K.eBack / 100)); }
    if (how === 'dive' || how === 'pick') { u.bbDive = 0; move(u, 'snag', 0); }
    show(u, 'bbcatch', { v: 'none', x: z.x, y: z.y, how, t: K.hKeep });
  };
  const diving = u => !!(u.dash && u.dash.dive) || u.bbDive > 0;
  const reach = (u, near) => (diving(u) ? k(u).eCatch : near);

  const fly = (u, z) => {
    const K = k(u), x = z.x, y = z.y, was = z.how;
    const there = step(z, K);
    if ((was === 'shot' || was === 'toss') && (z.x !== x || z.y !== y) && blocked(z.x, z.y)) { z.x = x; z.y = y; return land(u, z, K.qLand); }
    if (was === 'shot' || (was === 'back' && !z.soft) || was === 'line') { if (!(z.hold > 0)) through(u, z); }
    if (was === 'rest') {
      if (diving(u) && far(u, z) < K.eCatch) return caught(u, z, 'pick');
      if (far(u, z) > K.leash) { fresh(z); put(z, { how: 'back', soft: 1 }); } // too far from it: it comes home by itself and hurts nobody
      return; }
    if (was === 'back') { if (there || (diving(u) && !(z.hold > 0) && far(u, z) < K.eCatch)) caught(u, z, diving(u) && !z.soft ? 'dive' : 'mitt'); return; }
    if (was === 'line') {
      /* he stands in the line. Not where it started: it has to come to him */
      if (!out(u) && !(z.hold > 0) && far(u, z) < reach(u, K.aCatch) && z.away) return caught(u, z, diving(u) ? 'dive' : 'run');
      if (far(u, z) > K.aCatch + 40) z.away = 1; if (there) land(u, z, 0); return; }
    if (was === 'fly') {
      /* he puts the mitt up for it when he could be there in time */
      if (!z.up && z.left < .24 && !diving(u) && !out(u) && far(u, { x: z.tx, y: z.ty }) < K.fCatch + u.ms * z.left) { z.up = 1; move(u, 'grab', Math.max(.06, z.left)); }
      if (!there) return; const got = !out(u) && far(u, z) < reach(u, K.fCatch), how = diving(u) ? 'dive' : 'run'; fresh(z); land(u, z, K.fRing, 'fly');
      if (got) { if (K.fPush > 0) hits(u, z.x, z.y, K.fRing, t => { const d = dist(u, t) || 1; push(t, (t.x - u.x) / d, (t.y - u.y) / d, K.fPush, { v: 900, ease: 1 }); }); caught(u, z, how); }
      return; }
    if (there && was === 'shot') return land(u, z, K.qLand);
    if (there && was === 'toss') return land(u, z, K.qLand);
    if (there && was === 'slam') { put(z, { how: 'pull', h: z.s, pt: K.rWait }); show(u, 'bbslam', { v: 'none', x: z.x, y: z.y, r: K.rRing }); return; }
    if (there && was === 'pull') gather(u, z);
  };
  /* the ult goes off: everybody in the ring flies to the ball and a little past it, so they end up together. With a big `rOut` they come down on its other side */
  const gather = (u, z) => {
    const K = k(u), b = far(u, z) || 1; show(u, 'bbpull', { v: 'none', x: z.x, y: z.y, r: K.rRing });
    hits(u, z.x, z.y, K.rRing, t => {
      damage(u, t, dm(u, 'r'), { spell: 1 }); if (CL || t.dead || t.kind === 'building') return;
      const d = dist(z, t), mid = d < 40, ax = mid ? (z.x - u.x) / b : (z.x - t.x) / d, ay = mid ? (z.y - u.y) / b : (z.y - t.y) / d, x = z.x + ax * K.rOut, y = z.y + ay * K.rOut, l = Math.hypot(x - t.x, y - t.y) || 1;
      push(t, (x - t.x) / l, (y - t.y) / l, l, { v: l / K.rYank }); t.stun = Math.max(t.stun || 0, K.rYank + K.rStun);
    });
    put(z, { how: 'rest', h: z.s });
  };

  /* ---------- the bat ---------- */
  const swing = (u, c) => {
    const K = k(u), f = cl(u.bbC.t / K.wCharge, 0, 1), a = aim(u, c); u.bbC = null; cd(u, 'w'); u.bbW = { t: 0, c: { x: c.x, y: c.y }, f };
    move(u, 'swing', K.wWait); show(u, 'bbcut', { v: 'none', dx: a[0], dy: a[1], n: f, r: K.wReach });
  };
  /* the bat gets there: whoever stands in front of him, and the ball. A tap slows, more each time. Wound up it pushes, and all the way wound up a push into a wall stuns */
  const meet = (u, c, f) => {
    const K = k(u), a = aim(u, c), hard = mix(K.wTap / 100, 1, f); let z = ballOf(u), n = 0;
    if (!u.dash) { u.fx = a[0]; u.fy = a[1]; }
    cone(u, u.x, u.y, a[0], a[1], K.wReach, K.wDeg, t => {
      n++; damage(u, t, dm(u, 'w') * hard, { spell: 1 }); show(u, 'bbbonk', { v: 'none', t, x: t.x, y: t.y, dx: a[0], dy: a[1], n: f }); if (CL || t.dead || t.kind === 'building') return;
      if (f < K.wQuick / 100) { t.bbS = t.bbT > 0 ? Math.min(3, (t.bbS || 0) + 1) : 1; t.bbT = K.wSlowT + .5; slow(t, K.wSlow / 100 * t.bbS, K.wSlowT); }
      else push(t, a[0], a[1], K.wPush * hard, { v: 900, ease: 1, ...(f >= 1 ? { stun: K.wStun, by: u, n: 1 } : {}) });
    });
    if (!z && u.bbGot > 0) z = make(u, u.x + a[0] * 30, u.y + a[1] * 30, { how: 'rest', h: K.cHand, hot: 1 }); // caught a blink ago: it still counts as met on its way in
    if (z && inReach(u, [z], K)) return crack(u, z, a, f, c);
    u.bbL = { t: K.wLate, c, f }; show(u, 'bbswing', { v: 'none', n }); // a ball that comes into reach a moment after the swing is still hit
  };
  const crack = (u, z, a, f, c) => {
    const L = launch(z, k(u), a, f, c), h = z.h; if (L.home) show(u, 'bbhome', { v: 'none', x: z.x, y: z.y }); fresh(z); u.bbGot = u.bbHot = 0;
    put(z, { how: 'shot', h: Math.max(h, z.s + 1), vx: L.vx, vy: L.vy, go: L.go, home: L.home, hot: 0, soft: 0, f: L.home ? Math.min(1.5, f + .5) : f });
    u.bbLast = { far: L.go, home: L.home, hard: f, t: w.t }; show(u, 'bbhit', { v: 'none', x: z.x, y: z.y, dx: L.ax, dy: L.ay, n: .4 + .6 * f, how: L.home ? 'home' : 'hit', h });
  };

  /* ---------- the throw and the call ---------- */
  const make = (u, x, y, o) => { const K = k(u); return Object.assign(zone(u, 'bbbomb', x, y, K.qLand, 900), { h: K.qHand, s: K.qSize, vx: 0, vy: 0, vz: 0, go: 0, left: 0, long: 1, hold: 0, hot: 0, home: 0, tx: x, ty: y, pt: 0, rev: 0, f: 0, net: NET }, o); };
  const throwIt = (u, c) => {
    const K = k(u), a = aim(u, c), long = u.bbC ? K.qSet : cl(a[2], 60, K.qRange); // winding up he only pops it up in front of him: the cursor stays on where it should go
    const vz = Math.sqrt(2 * K.qFall * Math.max(1, K.qHigh - K.qHand)), air = (vz + Math.sqrt(vz * vz + 2 * K.qFall * (K.qHand - K.qSize))) / K.qFall;
    fresh(make(u, u.x + a[0] * 34, u.y + a[1] * 34, { how: 'toss', vz, vx: a[0] * (long - 34) / air, vy: a[1] * (long - 34) / air, hot: u.bbHot > 0 ? K.hKeep : 0 })); u.bbHot = 0; show(u, 'bbtoss', { v: 'none', dx: a[0], dy: a[1] });
  };
  const call = (u, z, c) => {
    const K = k(u), a = aim(u, c), way = Math.round(K.call); u.bbR = K.cLock; pay(u); fresh(z); z.soft = 0; z.up = 0; z.away = far(u, z) > K.aCatch + 40 ? 1 : 0;
    if (way === FLY) {
      /* where it comes down: where he points, as far from him as he can get to in time, and never in a wall */
      let l = Math.min(a[2], K.fFar); while (l > 0 && blocked(u.x + a[0] * l, u.y + a[1] * l)) l -= 20; const tx = u.x + a[0] * l, ty = u.y + a[1] * l, t = K.fTime;
      put(z, { how: 'fly', hold: K.cWait, left: t, long: t, tx, ty, vx: (tx - z.x) / t, vy: (ty - z.y) / t, vz: (K.cHand - z.h) / t + rise(t, K) * t / 2 }); move(u, 'lift', K.cWait);
      return show(u, 'bbcall', { v: 'none', x: z.x, y: z.y, how: 'fly', tx, ty, r: K.fRing }); }
    if (way === ACROSS && a[2] > K.aCatch + 30) {
      const d = Math.hypot(c.x - z.x, c.y - z.y) || 1, dx = (c.x - z.x) / d, dy = (c.y - z.y) / d; let go = Math.min(d, K.aFar), l = 0; while (l < go && !blocked(z.x + dx * (l + 20), z.y + dy * (l + 20))) l += 20; go = Math.max(10, Math.min(go, l));
      put(z, { how: 'line', hold: K.cWait, go, vx: dx, vy: dy, tx: z.x + dx * go, ty: z.y + dy * go }); move(u, 'send', K.cWait);
      return show(u, 'bbcall', { v: 'none', x: z.x, y: z.y, how: 'line', tx: z.tx, ty: z.ty }); }
    /* straight to him: a beat of shaking first, so there is always time to see it and to lift the bat */
    const way1 = far(u, z) / K.cSpeed, D = Math.max(K.cLeast, way1 + K.cWait); put(z, { how: 'back', hold: D - way1 }); move(u, 'catch', D); show(u, 'bbcall', { v: 'none', x: z.x, y: z.y, how: 'back' });
  };

  return {
    own: 'w', hold: 'w', quick: (u, q) => q !== 'e', // nothing of his waits for his own dive
    speed: (u, v) => (u.bbC ? v * (1 - k(u).wDrag / 100) : v), tied: (u, q) => (q === 'w' && !!u.bbW) || (q === 'q' && !!u.bbT),
    again: (u, q) => (q === 'w' && u.bbC ? 99 : q === 'q' && ballOf(u) && !STRUCK.has(ballOf(u).how) ? 9 : 0), gap: (u, q) => (q === 'q' ? u.bbR || 0 : 0),
    rings: (u, mine) => { const C = mine && u.bbC, K = k(u), f = C ? cl(C.t / K.wCharge, 0, 1) : 0; return C ? [{ r: 46 + (K.wReach - 46) * f, c: f >= 1 ? '#ffd35a' : '#ffffff', soft: f < 1 }] : []; },
    lit: (u, q) => (q === 'w' && (!!u.bbC || u.bbHot > 0)) || (q === 'q' && !!ballOf(u)) || (q === 'r' && u.rank.r > 0 && !(u.cd.r > 0)),
    tick(u) {
      const K = k(u), C = u.bbC, W = u.bbW, N = u.bbT, L = u.bbL, off = out(u);
      for (const n of ['bbGot', 'bbR', 'bbHot', 'bbDive']) if (u[n] > 0) u[n] -= T;
      if (N && ((N.t += T) >= K.qWait - 1e-9 || off)) { u.bbT = null; if (off) u.cd.q = 0; else throwIt(u, N.c); }
      for (const z of w.zones) if (z.k === 'bbbomb' && z.own === u && !z.done) fly(u, z);
      if (!CL) for (const t of w.units) if (t.bbT > 0 && t !== u && t.bbS && (t.bbT -= T) <= 0) t.bbS = 0;
      if (C) { if (off) u.bbC = null; else C.t += T; }
      if (L) { const z = ballOf(u), hit = !off && (L.t -= T) > 0 && z && inReach(u, [z], K); if (hit) crack(u, z, aim(u, L.c), L.f, L.c); if (hit || off || L.t <= 0) u.bbL = null; }
      if (W) { if (off) u.bbW = null; else if ((W.t += T) >= K.wWait - 1e-9) { u.bbW = null; meet(u, W.c, W.f); } }
    },
    q(u, c) {
      const z = ballOf(u); if (z) { if (z.how !== 'rest' && z.how !== 'shot') return false; call(u, z, c); return; }
      const a = aim(u, c); if (!u.path && !u.dash) { u.fx = a[0]; u.fy = a[1]; } move(u, 'pitch', k(u).qWait); u.bbT = { t: 0, c: { x: c.x, y: c.y } };
    },
    /* he died: the ball is gone too, and he has it again when he is back */
    down(u) { const z = ballOf(u); if (z) z.done = 1; Object.assign(u, { bbC: null, bbW: null, bbT: null, bbL: null, bbGot: 0, bbHot: 0, bbDive: 0, bbR: 0 }); },
    /* the first press starts the wind up, letting go (the page sends the key again) swings */
    w(u, c) { if (u.bbC) return swing(u, c); u.bbC = { t: 0 }; show(u, 'bbwind', { v: 'none' }); },
    /* as far as the cursor, so he can dive right onto the spot */
    e(u, c) {
      const K = k(u), a = aim(u, c), go = Math.max(1, march(u, a[0], a[1], cl(a[2], 120, K.eLen))), t = go / K.eFast;
      u.fx = a[0]; u.fy = a[1]; u.path = null; if (u.order && u.order.k !== 'attack') u.order = null; u.bbDive = t + K.eLie;
      u.dash = { dx: a[0], dy: a[1], left: go, v: K.eFast * 1.25, dive: 1, step() { if (u.dash) u.dash.v = Math.max(K.eFast * .6, u.dash.v - K.eFast * 2 * T); } };
      show(u, 'bbdive', { v: 'none', dx: a[0], dy: a[1], n: go }); move(u, 'dive', t);
    },
    /* the ball goes down where it is. If he has it, that is at his feet */
    r(u) {
      const K = k(u); let z = ballOf(u); if (z && STRUCK.has(z.how)) return false; u.bbT = null;
      if (!z) { z = make(u, u.x + u.fx * 40, u.y + u.fy * 40, { h: 120 }); fresh(z); }
      put(z, { how: 'slam', left: K.rDrop, long: K.rDrop, vz: Math.max(0, z.h - z.s) / K.rDrop, home: 0 }); move(u, 'pull', K.rDrop); show(u, 'bbrip', { v: 'none', x: z.x, y: z.y, r: K.rRing });
    }
  };
};

/* his ball while it is out, on every screen. Set by the page: see world.js */
const outOf = u => (Fungo.out ? Fungo.out(u) : null);
const add = put => put('beebo', {
  name: 'Fungo', dev: 1, role: 'Fighter. A small guy with a big bat', hp: 640, hpG: 108, ad: 64, adG: 3.4, armor: 32, arG: 4.5, as: .75, asG: 3, ms: 335, range: 74, body: 58, regen: 4.5, wind: .18,
  passive: ['Hot ball', 'The ball is hot from the moment he calls it until he has it. A diving catch keeps it hot for 3 s. Hit a hot ball with the bat for a home run: further, faster and harder.'],
  q: ['Throw and call', 'Throws the ball to the cursor. It hits where it lands and stays there. With the ball out, this calls it back, and it hits every enemy in its way.'],
  w: ['Swing', 'Hold to wind up, let go to swing at the cursor. A tap slows, a wound up swing pushes back, and into a wall it stuns. The ball in reach is hit to the cursor and knocks back everybody in its way.'],
  e: ['Dive', 'Dives headlong to the cursor. Catch the ball in the dive and it stays hot, and Dive is ready again much sooner. Diving on a ball that lies there picks it up.'],
  r: ['Bring it in', 'The ball slams down where it is, or at his feet if he has it. A moment later everybody around it is pulled together on it and stunned.'],
  cd: { q: [6, 5.5, 5, 4.5, 4], w: [.45, .45, .4, .4, .35], e: [9, 8.5, 8, 7.5, 7], r: [100, 85, 70] },
  dmg: { q: ['Ball', [70, 110, 150, 190, 230], { ad: .6 }], w: ['Bat', [30, 50, 70, 90, 110], { ad: .5 }], r: ['Pulled in', [150, 250, 350], { plus: .6 }] },
  kit: {
    call: ['Q again: 0 to his mitt, 1 fly ball to the cursor, 2 across to the cursor', 0, '', [0, 2, 1]],
    qRange: ['Throw, how far at most', 520, ' units', [150, 1000, 10]], qWait: ['Throw, time until it leaves his hand', .07, ' s', [0, .3, .01]], qHigh: ['Throw, how high', 110, ' units', [60, 500, 10]], qFall: ['Throw, how hard it falls', 5000, '', [500, 9000, 100]], qHand: ['Throw, leaves his hand at', 50, ' units high', [30, 120, 5]], qSize: ['Ball size', 24, ' units', [10, 80, 2]], qLand: ['Ball hits around where it lands within', 90, ' units', [30, 250, 5]], qSet: ['Throw while he winds up, how far in front', 120, ' units', [40, 400, 10]],
    cWait: ['Call, it shakes before it leaves for', .12, ' s', [0, .5, .01]], cSpeed: ['To his mitt, speed', 2800, '', [500, 5000, 50]], cLeast: ['To his mitt, takes at least', .32, ' s', [.1, 1, .01]], cHand: ['Call, comes in this high', 60, ' units', [20, 150, 5]], cWide: ['Ball hits whoever it flies through within', 30, ' units', [10, 150, 5]], cPass: ['Ball does this much to everyone after the first champion', 50, '%', [0, 100, 5]], cTug: ['Called ball tugs a champion along', 40, ' units', [0, 200, 5]], cLock: ['Call, not again for', 2, ' s', [0, 8, .25]], cCd: ['Throw is ready this long after a catch', 1, ' s', [0, 5, .1]], leash: ['Ball comes home by itself from', 1500, ' units', [600, 4000, 50]],
    fTime: ['Fly ball, time in the air', .95, ' s', [.4, 2, .05]], fHigh: ['Fly ball, how high', 420, ' units', [100, 900, 10]], fFar: ['Fly ball, comes down this far from him at most', 560, ' units', [150, 1000, 10]], fRing: ['Fly ball, hits where it lands within', 130, ' units', [40, 300, 5]], fCatch: ['Fly ball, he catches it within', 80, ' units', [30, 250, 5]], fPush: ['Fly ball caught, pushes everybody there away', 120, ' units', [0, 400, 10]],
    aFar: ['Across, how far at most', 1000, ' units', [200, 2000, 25]], aSpeed: ['Across, speed', 2200, '', [500, 5000, 50]], aCatch: ['Across, he catches it within', 80, ' units', [30, 250, 5]],
    hFar: ['Home run, further and faster by', 40, '%', [0, 200, 5]], hDmg: ['Home run, harder by', 40, '%', [0, 200, 5]], hAfter: ['A ball counts as hot after a catch for', .2, ' s', [0, 1, .05]], hKeep: ['Hot after a diving catch for', 3, ' s', [0, 8, .25]],
    wCharge: ['Swing, time to wind up all the way', .6, ' s', [.1, 2, .05]], wTap: ['Swing, a tap hits this hard', 40, '%', [10, 100, 5]], wQuick: ['Swing, wound up less than this is a tap', 25, '%', [0, 100, 5]], wWait: ['Swing, time to the hit', .07, ' s', [.02, .4, .01]], wReach: ['Swing, reach', 175, ' units', [80, 350, 5]], wDeg: ['Swing, to each side', 55, ' degrees'], wCatch: ['Swing reaches a ball that is on its way from', 340, ' units', [100, 700, 10]], wTall: ['Swing reaches up to', 240, ' units', [60, 800, 10]], wLate: ['Swing still hits a ball that comes this long after', .15, ' s', [0, .5, .01]], wDrag: ['Winding up he walks slower by', 30, '%', [0, 80, 5]],
    wNear: ['Ball off the bat, a tap goes at most', 550, ' units', [100, 2000, 25]], wFar: ['Ball off the bat, wound up at most', 1150, ' units', [200, 3000, 25]], wShot: ['Ball off the bat, speed', 2600, '', [500, 6000, 50]], wGrip: ['Ball off the bat, how short it stops', 16000, '', [2000, 40000, 500]], wKnock: ['Ball off the bat knocks a champion back', 160, ' units', [0, 400, 10]], wHang: ['Ball stands still on a champion for', .05, ' s', [0, .2, .01]], wLose: ['Ball loses this much speed for each champion', 30, '%', [0, 90, 5]], wMinion: ['Ball loses this much speed for each minion', 15, '%', [0, 90, 5]],
    wPush: ['Bat pushes, wound up all the way', 220, ' units', [0, 500, 10]], wStun: ['Bat pushes into a wall, stun', .8, ' s', [0, 2, .05]], wSlow: ['Tap slows by, each time', 12, '%', [0, 30, 1]], wSlowT: ['Tap slows for', 1.5, ' s', [0, 4, .1]],
    eLen: ['Dive, how far at most', 270, ' units', [120, 600, 10]], eFast: ['Dive, speed', 1200, '', [400, 2500, 25]], eCatch: ['Dive, he catches the ball within', 130, ' units', [50, 300, 5]], eLie: ['Dive, he still catches it this long after', .15, ' s', [0, .6, .01]], eBack: ['Diving catch gives this much of the cooldown back', 70, '%', [0, 100, 5]],
    rRing: ['Ult, pulls in from', 320, ' units', [120, 600, 10]], rDrop: ['Ult, the ball is down in', .35, ' s', [.05, 1, .05]], rWait: ['Ult, the ring shows for', .3, ' s', [0, 2, .05]], rOut: ['Ult, they end up this far past the ball (300: on its other side)', 40, ' units', [0, 600, 10]], rYank: ['Ult, the pull takes', .25, ' s', [.1, 1, .05]], rStun: ['Ult, stun after it', .5, ' s', [0, 2, .05]]
  },
  make: rules, snd: { swing: 'bbcrack' }, plan: ['boots', 'blade', 'vest', 'riot', 'cutter', 'runners', 'spiked', 'dumbbell', 'opener', 'porcupine'], ai: {},
  /* he is moved by human.js. ball: he has it, so it lies in his mitt. back: where it is, for the hand that pulls. charge: how far he is wound up. sky: it comes down for him, he looks up and holds the mitt out for it */
  look: { human: 'beebo', ball: u => !outOf(u), back: u => { const z = outOf(u); return z ? [z.x, z.y] : null; }, charge: u => (u.bbC ? u.bbC.t / u.def.kit.wCharge : null),
    sky: u => { const z = outOf(u); return z && z.how === 'fly' && !(z.hold > 0) ? { x: z.x, y: z.y, h: z.h, left: z.left } : null; },
    carry: () => ['strut', 'ready', 'drag'][root.FX && root.FX.get ? root.FX.get('bb.carry') ?? 2 : 2] }
});
const Fungo = { add, step, drift, launch, inReach, isHot };
root.Beebo = Fungo;
if (typeof module !== 'undefined') module.exports = Fungo;
})(typeof window !== 'undefined' ? window : globalThis);
