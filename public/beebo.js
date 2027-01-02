'use strict';
/* Fungo (key `beebo`), Omie's. Not finished: only the Workshop and the testing arena have him. The kits before this one are in git (up to fd0ad72, and 3fbea84).

   The kit he starts with is the one Omie picked on 2027-01-01, question by question. One ball, one bat:
     Q      a short toss up in front of him. Nobody hits it and it drops back into his mitt
     W      held he winds up, let go he swings. On people a tap slows and a wound up swing pushes. On the ball it is the crack. In the air: an arc that comes down at the cursor, over heads and walls, further, harder and wider the longer he wound up.
            On the street: a flat line through everybody. The ball lies where it stops
     Q      with the ball out calls it: it rips low through everybody straight to his mitt, wherever he goes. So moving, and the slide, bend its way back
     W      on a called ball that went through a champion on its way back (`kEarn`) is the home run (`rocket` in here): further, harder, it blows up at the end. That ends the round: the ball is gone and Q cools down for a new one
     E      a free slide, 2 charges. Everything else works in the middle of it
     R      the ball stops, everything holds its breath, and one snap throws everybody around it over it. A ball that was coming home creeps on to him meanwhile and flies on after the snap
     passive Two hits: ball and bat on the same champion, either first (mark())
   One thing to wait for: Q, and only after a home run. A plain catch costs a second.
   The kit before this one is a switch away (`wLine` 0, with `qShort`, `kEnd`, `eWay`): the ball as a real ball that falls, bounces and rolls, and a bat that does not aim. Then three things say where a ball goes, launch() has them:
     where it is from his body      that is the way it goes. He aims with his feet
     how high it is                 loft(): high it goes straight up, lower it is a home run over walls and heads, at the belt a line drive, on the street a grounder
     how it moves, and how he does  a ball that comes in hard leaves harder, a run or a dive goes into it too, and a ball that crosses him is pulled along
   Nothing the ball does pushes anybody away: whoever it hit is still there when he calls it back. Only the bat itself pushes.

   The ball is the zone `bbbomb`: x, y, h how high its middle is, s its size, vx, vy, vz its speed, on: it has touched the street, up: how steep the bat sent it, br: how far around it hits where it comes down,
   tx, ty where it comes down, hot seconds it is still hot. `how` says what it is doing:
     toss thrown (set: 1 the toss for himself), rest lies there, back coming to his mitt, shot off the bat, rocket a hot one off the bat, slam and pull the ult
   While no such zone of his is out, he has it in his mitt. drift() moves it, the same on the server and on every page. Only the rules decide whom it hits, who has it and where a wall is.
   How he moves: moves/beebo.json. How it looks: fx/beebo.js and fx/beebo-cel.js 
   FROM 2027-01-02 (the switches `bomb`, `hOn`, `eWay` 3; the kit below is their 0): the ball is a bomb again. No call and no home run.
     The cursor only gives the way. How far: the nearer the top of the toss the bat meets it (`sweet` in launch()), and the longer he wound up.
     It blows up on a champion it comes down on, or `bFuse` after it lies (`live`, `fuse`). E is a dash, and aimed at the bomb it goes to the bomb.
*/
(root => {
const T = 1 / 60, WALL = 170; // WALL: a ball higher than this flies over walls
const mix = (a, b, k) => a + (b - a) * k, cl = (v, a, b) => Math.max(a, Math.min(b, v)), far = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), RAD = Math.PI / 180;

/* what the server tells the other players about the ball, when it is thrown and each time it changes its way (`rev`) */
const NET = ['h', 's', 'vx', 'vy', 'vz', 'how', 'go', 'left', 'hold', 'hot', 'home', 'tx', 'ty', 'pt', 'on', 'set', 'up', 'br', 'soft', 'line', 'top', 'creep', 'arc', 'ult', 'cold', 'v0', 'fuse', 'live'];

/* ---------- how the ball moves ---------- */
const falls = (z, K) => (z.how === 'shot' ? (z.arc ? K.aFall : K.wFall) : z.set ? K.sFall : K.qFall);
/* one step. wall(x, y): 1 a wall, 2 the end of the map, without it there are none. Returns what happened: 'there' it got where it was going, 'touch' it met the street for the first time, 'wall' it came off a wall */
const step = (z, K, wall) => {
  if (z.hot > 0) z.hot = Math.max(0, z.hot - T);
  if (z.fuse > 0 && !(z.ult > 0) && z.how !== 'slam' && z.how !== 'pull') z.fuse = Math.max(0, z.fuse - T); /* the bomb's fuse, from when it lies */
  if (z.ult > 0) z.ult = Math.max(0, z.ult - T); /* the ult on a ball that is moving: it counts down while the ball goes on */
  if (z.creep && (z.how === 'pull' || z.how === 'slam') && z.own && z.own.x != null) { const d = far(z, z.own), l = Math.min(Math.max(0, d - 170), K.rCreep * T); if (l > 0) { z.x += (z.own.x - z.x) / d * l; z.y += (z.own.y - z.y) / d * l; } } /* the ult on a ball that was coming home: it goes on creeping to him while it holds its breath */
  if (z.how === 'pull') { z.pt = Math.max(0, z.pt - T); z.h += (K.rHigh - z.h) * .16; return z.pt <= 0 ? 'there' : ''; }
  if (z.hold > 0) { z.hold -= T; return ''; } // it shakes on the spot before it leaves, or stands still on somebody it hit
  if (z.how === 'slam') { z.left -= T; z.h = Math.max(z.s, z.h - z.vz * T); return z.left <= 1e-6 ? 'there' : ''; }
  if (z.how === 'rocket') { const v = Math.hypot(z.vx, z.vy) || 1, l = Math.min(z.go, v * T); z.x += z.vx / v * l; z.y += z.vy / v * l; z.go -= l; z.h += (z.s + 26 - z.h) * .25; return z.go <= 1e-6 ? 'there' : ''; }
  if (z.how === 'back' && z.own && z.own.x != null) { const d = far(z, z.own) || 1, l = Math.min(d, K.cSpeed * T); z.x += (z.own.x - z.x) / d * l; z.y += (z.own.y - z.y) / d * l; z.h += (K.cHand - z.h) * .3; return d - l < 40 ? 'there' : ''; }
  if (z.how === 'shot' && z.line) { /* off the bat, along the street: full speed first, then it is rubbed to a stop right where it was sent */
    const v0 = Math.hypot(z.vx, z.vy) || 1, ax = z.vx / v0, ay = z.vy / v0, v = Math.min(z.top, Math.sqrt(2 * K.lGrip * Math.max(0, z.go)) + 90), l = Math.min(z.go, v * T);
    if (wall && wall(z.x + ax * (l + 14), z.y + ay * (l + 14))) { z.go = 0; return 'there'; }
    z.x += ax * l; z.y += ay * l; z.go -= l; z.vx = ax * v; z.vy = ay * v; z.h += (z.s + 6 - z.h) * .14; return z.go <= 1e-6 ? 'there' : ''; }
  if (z.how !== 'toss' && z.how !== 'shot') return '';
  /* a real ball. In the air it falls, on the street it is rubbed to a stop */
  let did = ''; const x = z.x + z.vx * T, y = z.y + z.vy * T, stop = wall && wall(x, y);
  if (stop && (stop > 1 || z.h - z.s < WALL)) {
    const back = z.how === 'shot' ? K.wWall / 100 : 0, sx = wall(x, z.y), sy = wall(z.x, y); if (sx || !sy) z.vx *= -back; if (sy || !sx) z.vy *= -back; did = 'wall';
  } else { z.x = x; z.y = y; }
  const air = z.h > z.s + .01 || z.vz > 0;
  if (air) {
    z.vz -= falls(z, K) * T; z.h += z.vz * T; if (z.h > z.s) return did;
    const v = Math.hypot(z.vx, z.vy), steep = -z.vz / (Math.hypot(v, z.vz) || 1), keep = z.how === 'shot' ? .85 - .6 * steep : .25, up = -z.vz * K.bounce / 100;
    z.h = z.s; z.vz = up > 140 ? up : 0; z.vx *= keep; z.vy *= keep; if (!z.on) { z.on = 1; did = 'touch'; }
  } else { const v = Math.hypot(z.vx, z.vy), n = Math.max(0, v - K.wGrip * T); if (v) { z.vx *= n / v; z.vy *= n / v; } }
  return !did && z.on && !z.vz && Math.hypot(z.vx, z.vy) < 40 ? 'there' : did;
};
/* the roof under a ball that came down on a wall: it hops on until it is over the edge */
const roof = (z, wall) => { if (z.how !== 'shot' || z.vz >= 0 || z.h - z.s > WALL || z.over !== 1 || wall(z.x, z.y) !== 1) return false; const v = Math.hypot(z.vx, z.vy) || 1, n = Math.max(450, v * .5); z.vx *= n / v; z.vy *= n / v; z.vz = 420; z.h = z.s + WALL; return true; };
/* somebody else's ball, carried on between two words from the server */
const drift = (z, K, dt) => { for (let left = Math.min(dt, .25); left > 1e-6; left -= T) if (step(z, K) === 'there') { if (z.how === 'shot' || z.how === 'toss' || z.how === 'rocket') Object.assign(z, { vx: 0, vy: 0, vz: 0, h: z.s, how: 'rest' }); } };
/* where a ball in the air comes down, and in how long */
const landing = (z, K, wall) => { const q = { ...z, hold: 0, own: null, over: 0 }; let i = 0; for (; i < 300 && !q.on; i++) { step(q, K, wall); if (wall) { if (wall(q.x, q.y) === 1 && q.h - q.s >= WALL - 20) q.over = 1; roof(q, wall); } } const g = falls(z, K); return { x: q.x, y: q.y, t: i * T, fall: (z.vz + Math.sqrt(z.vz * z.vz + 2 * g * Math.max(0, z.h - z.s))) / g }; }; // fall: how long it would take without any roof

/* a high hit that would end on a roof is a little shorter or longer instead, so it always comes down on the street */
const settle = (z, K, wall) => {
  let P = landing(z, K, wall); if (!wall || !(z.up >= 20)) return P; const { vx, vy } = z;
  for (let i = 0; i < 40; i++) { const m = i ? 1 + (i % 2 ? -1 : 1) * Math.ceil(i / 2) * .035 : 1; z.vx = vx * m; z.vy = vy * m; P = landing(z, K, wall); if (Math.abs(P.t - P.fall) < .04 && !wall(P.x, P.y)) return P; }
  z.vx = vx; z.vy = vy; return landing(z, K, wall);
};

/* which of these balls his bat would reach right now. One that is on its way counts from a little further, so a wound up swing meets it */
const MOVING = new Set(['back']), STRUCK = new Set(['slam', 'pull']);
const inReach = (u, zs, K) => zs.filter(z => z.k === 'bbbomb' && !z.done && z.h != null && !STRUCK.has(z.how) && far(u, z) < (MOVING.has(z.how) && !(z.hold > 0) ? K.wCatch : K.wReach) + z.s && z.h - z.s < K.wTall).sort((a, b) => far(u, a) - far(u, b))[0];
const isHot = z => z.hot > 0 || (z.how === 'back' && !z.soft && !z.cold); // cold: called, but it has not gone through a champion yet

/* ---------- the bat meets the ball ---------- */
/* how steep a ball leaves, by how high its middle is when the bat gets there. [height, degrees], a straight line in between */
const LOFT = [[26, 0], [40, 3], [90, 12], [112, 28], [165, 46], [205, 74], [235, 80], [280, 86]];
const loft = h => { if (h <= LOFT[0][0]) return 0; for (let i = 1; i < LOFT.length; i++) if (h <= LOFT[i][0]) { const [a, x] = LOFT[i - 1], [b, y] = LOFT[i]; return mix(x, y, (h - a) / (b - a)); } return 86; };
/* with the cursor aiming: how steep a ball leaves that is still in the air. On the street, or a hand above it, it is a flat line */
const ARC = [[34, 0], [50, 10], [90, 24], [150, 38], [220, 50], [300, 60]];
const arcOf = h => { if (h <= ARC[0][0]) return 0; for (let i = 1; i < ARC.length; i++) if (h <= ARC[i][0]) { const [a, x] = ARC[i - 1], [b, y] = ARC[i]; return mix(x, y, (h - a) / (b - a)); } return 60; };
const NAME = up => (up < 3 ? 'ground' : up < 20 ? 'line' : up < 58 ? 'homer' : 'pop');
/* a: the way he swings, only for a ball right on top of him. f: how far wound up, 0 to 1. me: him, with v his own speed [x, y] */
const launch = (z, K, a, f, me) => {
  const d = Math.hypot(z.x - me.x, z.y - me.y), near = cl(1 - (d - 12) / 30, 0, 1), st = mix(K.wAim / 100, 1, near); let ax = mix(d ? (z.x - me.x) / d : 0, a[0], st), ay = mix(d ? (z.y - me.y) / d : 0, a[1], st); const l = Math.hypot(ax, ay); if (l > .05) { ax /= l; ay /= l; } else { ax = a[0]; ay = a[1]; }
  if (K.wLine) { ax = a[0]; ay = a[1]; } /* the cursor aims */
  const v = me.v || [0, 0], bx = z.vx, by = z.vy;
  if (isHot(z)) { const go = mix(K.kNear, K.kFar, f), v = K.kSpeed; return { how: 'rocket', up: 0, moon: 0, hot: 1, home: 2, ax, ay, go, vx: ax * v, vy: ay * v, vz: 0, h: z.h, on: 0, br: K.kBlast }; }
  if (K.wLine) {
    /* the top of the toss is the spot: the slower the ball rises or falls when the bat meets it, the further it goes */
    /* three things he can count on: off the street always `hGround`, anywhere in the air at least `hLeast`, and inside the small window at the very top the perfect hit, `hBest` */
    const off = z.how === 'toss' && z.v0 > 0 ? Math.abs(z.vz) / z.v0 : 1, win = K.hWin / 100, perfect = K.hOn && off <= win ? 1 : 0, air = z.h - z.s > 20;
    const sweet = !K.hOn ? 1 : z.how === 'toss' && z.v0 > 0 ? (perfect ? 1 : Math.pow(cl(1 - (off - win) / (1 - win), 0, 1), K.hSharp)) : 0, part = !K.hOn ? 1 : perfect ? K.hBest / 100 : air || z.how === 'toss' ? mix(K.hLeast / 100, 1, sweet) : K.hGround / 100;
    const run = Math.max(0, v[0] * ax + v[1] * ay), go = mix(K.lNear, K.lFar, f) * part + Math.min(K.lMost, run * K.lRun / 100), up = K.wArc ? arcOf(z.h) : 0;
    if (up < 4) return { how: 'line', up: 0, moon: 0, hot: 0, home: 0, ax, ay, go, vx: ax * K.lSpeed, vy: ay * K.lSpeed, vz: 0, h: z.h, on: 1, br: 0, line: 1, top: K.lSpeed, arc: 0, sweet, perfect };
    /* in the air it is an arc that comes down at the cursor, as far as the wind up reaches. The higher he meets it, the higher it flies */
    const D = K.hOn ? go : cl((a[2] ?? go) - ((z.x - me.x) * ax + (z.y - me.y) * ay), K.aNear, go), h0 = Math.max(z.h, z.s + 1), c = Math.cos(up * RAD), t = Math.tan(up * RAD), sp = Math.sqrt(K.aFall * D * D / (2 * c * c * Math.max(20, h0 - z.s + D * t)));
    return { how: 'arc', up, moon: 0, hot: 0, home: 0, ax, ay, go: D, vx: ax * sp * c, vy: ay * sp * c, vz: sp * Math.sin(up * RAD), h: h0, on: 0, br: mix(K.aLandTap, K.aLand, f), line: 0, top: 0, arc: 1, sweet, perfect };
  }
  const along = bx * ax + by * ay, side = by * ax - bx * ay, run = Math.max(0, v[0] * ax + v[1] * ay), up = loft(z.h), how = NAME(up);
  const moon = f >= 1 && Math.abs(z.h - K.mAt) < K.mEdge ? 1 : 0; // the perfect one. It is written nowhere in the game
  let go = K.wShot * mix(K.wSoft / 100, 1, f) + Math.abs(along) * K.wGive / 100 + run * K.wRun / 100; if (moon) go *= K.mMore / 100;
  const flat = go * Math.cos(up * RAD), s = side * K.wSide / 100, vx = ax * flat - ay * s, vy = ay * flat + ax * s, air = up >= 3;
  return { how, up, moon, hot: 0, home: how === 'homer' ? 1 : 0, ax, ay, go, vx, vy, vz: air ? go * Math.sin(up * RAD) : 0, h: air ? Math.max(z.h, z.s + 1) : z.s, on: air ? 0 : 1, br: up < 8 ? 0 : mix(K.wLow, K.wBlast, cl((up - 8) / 20, 0, 1)) * (how === 'pop' ? .75 : 1) };
};
/* the ball as the bat will find it when he lets go right now, and what comes of it: for the line on his screen */
const clear = (z, L, wall) => { let l = 0; while (wall && l < L.go && !wall(z.x + L.ax * (l + 20), z.y + L.ay * (l + 20))) l += 20; return wall ? Math.min(L.go, l) : L.go; }; // how far a rocket gets before a wall
const guess = (z, K, a, f, me, wall) => {
  const q = { ...z, own: null }; for (let t = 0; t < K.wWait - 1e-6 && z.how !== 'back'; t += T) step(q, K, wall);
  const L = launch(q, K, a, f, me), s = { ...q, ...L, how: 'shot', hold: 0 }; if (L.how === 'rocket' || L.line) { const go = clear(q, L, wall), x = q.x + L.ax * go, y = q.y + L.ay * go; return { ...L, h0: q.h, x0: q.x, y0: q.y, x, y, t: go / (L.line ? K.lSpeed : K.kSpeed), path: [[q.x, q.y], [x, y]] }; }
  const P = settle(s, K, wall), path = [[s.x, s.y]]; let i = 0; while (i++ < 400 && step(s, K, wall) !== 'there') if (i % 3 === 0) path.push([s.x, s.y, s.h]); return { ...L, h0: q.h, x0: q.x, y0: q.y, x: P.x, y: P.y, t: P.t, path };
};

const rules = ({ w, k, dm, aim, cone, hits, damage, shove, slow, zip, zone, show, move, march, cd, cc, CL, dist }) => {
  const ballOf = u => w.zones.find(z => z.k === 'bbbomb' && z.own === u && !z.done);
  const out = u => u.dead || u.stun > 0 || u.up > 0 || !!u.charm; // he can do nothing
  const wall = (x, y) => { const n = w.map.nav, i = Math.floor((x - n.ox) / n.D), j = Math.floor((y - n.oy) / n.D); return i < 0 || j < 0 || i >= n.W || j >= n.H ? 2 : w.inWall(x, y) || n.clr[j * n.W + i] < 1 ? 1 : 0; };
  Fungo.wall = wall;
  const push = (t, ...a) => { if (!CL && !t.dead && t.kind !== 'building') shove(t, ...a); };
  const put = (z, o) => Object.assign(z, { vx: 0, vy: 0, vz: 0, hold: 0 }, o, { rev: z.rev + 1 });
  const fresh = z => { z.met = new Set(); z.first = 1; z.age = 0; z.over = 0; };
  const pay = u => { if (!(w.cheat && w.cheat.cd)) return; u.bbR = Math.min(u.bbR, .5); }; // no cooldowns in the testing tools: the call is quick again too

  /* ---------- the ball meets people ---------- */
  /* how hard it is right now: off the bat by the wind up, and by how it was hit. Hot it is harder */
  const hardOf = (z, K) => (z.how === 'shot' ? (K.wLine ? K.fLeast / 100 + (K.fMost - K.fLeast) / 100 * z.f : .7 + .6 * z.f) * (z.up < 3 && !z.line ? .75 : 1) : 1) * (z.how === 'back' ? K.cBack / 100 : 1) * (z.how === 'rocket' ? (.7 + .6 * z.f) * (1 + K.hDmg / 100) : 1);
  /* Two hits. The ball on a champion marks them, the bat too. The other one on them within a few seconds pays: more damage, he runs faster, and a new ball comes sooner. kind: 1 the ball, 2 the bat */
  const mark = (u, t, kind) => {
    const K = k(u); if (CL || !K.pOn || t.kind !== 'champ' || t.dead) return 0;
    if (t.bbM > 0 && t.bbBy === u && t.bbK !== kind) { t.bbM = 0; t.bbLk = K.pLock; zip(u, K.pZip, K.pZipT, 'bbtwo', true); if (u.cd.q > 0) u.cd.q = Math.max(0, u.cd.q - K.pCd); show(u, 'bbtwo', { v: 'none', t, x: t.x, y: t.y }); return K.pHit + K.pAd / 100 * u.ad; }
    if (t.bbLk > 0) return 0; if (!(t.bbM > 0) || t.bbBy !== u) show(u, 'bbmark', { v: 'none', t, x: t.x, y: t.y, n: kind, left: K.pTime }); t.bbM = K.pTime; t.bbBy = u; t.bbK = kind; return 0;
  };
  const hurt = (u, z, t) => {
    const K = k(u), champ = t.kind === 'champ', first = champ && z.first; z.met.add(t); if (champ) z.first = 0;
    damage(u, t, dm(u, 'q') * hardOf(z, K) * (first || !champ || z.how === 'rocket' ? 1 : K.cPass / 100) + mark(u, t, 1), { spell: 1 });
    if (!CL && !t.dead && t.kind !== 'building' && z.how !== 'back') slow(t, K.qSlow / 100, K.qSlowT); // so they are still about there when he calls it back
    return first;
  };
  /* low, it goes through everybody in its way, each of them once. It never pushes them. Called, it tugs them a step along, toward him */
  const through = (u, z) => {
    const K = k(u), rocket = z.how === 'rocket', shot = z.how === 'shot', v = Math.hypot(z.vx, z.vy), d = far(u, z) || 1, back = z.how === 'back', dx = back || !v ? (u.x - z.x) / d : z.vx / v, dy = back || !v ? (u.y - z.y) / d : z.vy / v;
    if (z.h - z.s > K.wHead || (shot && v < 250)) return;
    for (const t of w.units) {
      if (t.team === u.team || t.dead || t.gone || t.inv > 0 || t.kind === 'building' || z.met.has(t) || dist(t, z) >= t.r + K.cWide) continue;
      const champ = t.kind === 'champ', first = hurt(u, z, t);
      show(u, 'bbthru', { v: 'none', t, x: t.x, y: t.y, dx, dy, n: rocket ? 1.8 : first ? 1 : .5, how: z.how }); if (rocket) continue;
      if (back && champ && z.cold) { z.cold = 0; z.rev++; } /* the home run is earned: the called ball went through a champion */
      if (!shot) { if (champ && K.cTug > 0) push(t, dx, dy, K.cTug, { v: 900, ease: 1 }); continue; }
      if (champ) z.hold = K.wHang; const less = 1 - (champ ? K.wLose : K.wMinion) / 100; if (z.line) { z.go *= less; z.top *= less; } else { z.vx *= less; z.vy *= less; } z.rev++;
    }
  };
  /* it comes down on the street. r: how far around it that hits. Whoever it already went through is not hit again */
  const thud = (u, z, r, how) => { show(u, 'bbland', { v: 'none', x: z.x, y: z.y, r, how }); if (r) hits(u, z.x, z.y, r, t => { if (!z.met.has(t)) hurt(u, z, t); }); };
  /* ---------- he gets it ---------- */
  /* how: mitt (it came to him), leap (it came to him, only just), run (he was under it), dive (he only just got under it), ride (he pulled himself to it), or pick (it lay there and he dived on it) */
  const caught = (u, z, how) => {
    const K = k(u); if (z.ult > 0) { z.ult = 0; snap(u, z); } /* he has it before the count is over: it snaps right there, around him */ z.done = 1; u.cd.q = w.cheat && w.cheat.cd ? 0 : K.cCd; u.bbGot = how === 'pick' ? 0 : K.hAfter;
    if (how === 'dive' || how === 'leap' || (how === 'ride' && !z.on)) { u.bbHot = K.hKeep; how === 'ride' || zip(u, K.eZip, K.eZipT, 'bbup', true); }
    if (how === 'dive' && Math.round(K.eWay) === 1) u.cd.e = Math.max(0, (u.cd.e || 0) * (1 - K.eBack / 100));
    if (how === 'dive' || how === 'pick' || how === 'ride') { u.bbDive = 0; move(u, 'snag', 0); }
    show(u, 'bbcatch', { v: 'none', x: z.x, y: z.y, how, t: u.bbHot > 0 ? K.hKeep : 0 });
  };
  const diving = u => !!(u.dash && u.dash.dive) || u.bbDive > 0;
  /* it falls to him: he puts the mitt up when he could be there in time, and has it when it is as low as his hands */
  const under = (u, z) => {
    const K = k(u); if (out(u)) return false; const d = far(u, z), low = z.vz < 0 && z.h <= K.cHand + 25;
    if (diving(u)) { if (z.vz < 0 && d < K.eCatch && z.h - z.s < K.wTall * .6) { caught(u, z, 'dive'); return true; } return false; }
    /* a step too far away, and he is running to it: he throws himself under it */
    if (!u.bbC && !u.bbW && !u.dash && z.vz < 0) {
      const l = Math.hypot(z.tx - u.x, z.ty - u.y) || 1, dx = (z.tx - u.x) / l, dy = (z.ty - u.y) / l, V = u.bbV || [0, 0], g = K.wFall, time = (z.vz + Math.sqrt(z.vz * z.vz + 2 * g * Math.max(0, z.h - K.cHand))) / g;
      if (time < K.bTime && l > K.cCatch + u.ms * time * .6 && l < K.bFar + 40 && V[0] * dx + V[1] * dy > u.ms * .3) {
        const go = Math.max(1, march(u, dx, dy, l)); u.fx = dx; u.fy = dy; u.dash = { dx, dy, left: go, v: go / Math.max(.05, time - T), dive: 1, step() {} }; u.bbDive = time + .12; show(u, 'bbdive', { v: 'none', dx, dy, n: go }); move(u, 'dive', time); return false; }
    }
    const left = Math.max(0, z.h - K.cHand) / Math.max(1, -z.vz);
    if (!z.mitt && !u.bbC && z.vz < 0 && left < .2 && far(u, { x: z.tx, y: z.ty }) < K.cCatch + u.ms * left) { z.mitt = 1; move(u, 'grab', Math.max(.06, left)); }
    if (low && !u.bbC && !u.bbW && d < K.cCatch) { caught(u, z, 'run'); return true; } return false; // winding up he waits for it with the bat instead
  };

  const fly = (u, z) => {
    const K = k(u), was = z.how, fell = was === 'toss' || was === 'shot'; z.age += T;
    if (was === 'shot' && !(z.hold > 0)) { if (z.h - z.s >= WALL - 20 && wall(z.x, z.y) === 1) z.over = 1; else if (!wall(z.x, z.y)) z.over = 0; if (roof(z, wall)) z.rev++; }
    const had = z.ult > 0, had2 = z.fuse > 0; const did = step(z, K, was === 'shot' && z.over && z.h - z.s < WALL ? null : wall); if (had && !(z.ult > 0)) snap(u, z);
    if (K.bomb && z.live && !STRUCK.has(z.how)) { /* the bomb: it blows up on a champion it comes down on, or a moment after it lies */
      if (had2 && !(z.fuse > 0)) return boom(u, z);
      if (did === 'touch' && was === 'shot' && w.units.some(t => t.team !== u.team && t.kind === 'champ' && !t.dead && !t.gone && dist(t, z) < t.r + Math.max(z.br, 60))) return boom(u, z);
      if (z.how === 'rest' && !(z.fuse > 0)) { z.fuse = K.bFuse; z.rev++; } }
    if (was === 'rest') {
      if (!z.live && K.bomb && far(u, z) < 70) return caught(u, z, 'pick');
      if (diving(u) && far(u, z) < K.eCatch) return caught(u, z, 'pick');
      if (far(u, z) > K.leash) { fresh(z); put(z, { how: 'back', soft: 1, home: 0 }); } // too far from it: it comes home by itself and hurts nobody
      return; }
    if (fell && z.age > 7) { fresh(z); put(z, { how: 'back', soft: 1, home: 0 }); return; } // lost somewhere
    if (did === 'wall') z.rev++;
    if (was === 'shot' || was === 'rocket' || (was === 'back' && !z.soft)) { if (!(z.hold > 0)) through(u, z); }
    if (was === 'back') {
      if (did === 'there' || (diving(u) && !(z.hold > 0) && far(u, z) < K.eCatch)) return caught(u, z, z.soft ? 'mitt' : diving(u) ? 'dive' : z.leap ? 'leap' : 'mitt');
      /* the last moment before he has it. From far off, or while he runs away from it, he only just gets it */
      const d = far(u, z), left = d / K.cSpeed, V = u.bbV || [0, 0];
      if (!z.mitt && !z.soft && !(z.hold > 0) && left < .2 && !u.bbC && !u.bbW && !u.dash && !out(u)) { z.mitt = 1; if (z.long > K.bLong || (V[0] * (u.x - z.x) + V[1] * (u.y - z.y)) / (d || 1) > u.ms * .5) { z.leap = 1; move(u, 'leap', Math.max(.06, left)); } }
      return; }
    if (was === 'rocket') { if (did === 'there') boom(u, z); return; }
    if (was === 'toss' && z.set && K.qShort && z.vz < 0 && z.h <= K.cHand + 30 && !u.bbC && !u.bbW && !u.bbL && !out(u) && far(u, z) < K.sCatch) return caught(u, z, 'run'); /* a toss nobody hit drops back into his mitt */
    if (was === 'shot' && z.up > 25 && z.vz < 0 && !z.on && under(u, z)) return;
    if (did === 'touch') { thud(u, z, was === 'shot' ? z.br : z.set ? 0 : K.qLand, was === 'shot' && z.up >= 20 ? 'fly' : 'land'); z.home = z.home && was === 'shot' ? z.home : 0; z.rev++; return; }
    if (fell && did === 'there') return put(z, { how: 'rest', h: z.s, home: 0, set: 0, up: 0 });
    if (did === 'there' && was === 'slam') { put(z, { how: 'pull', h: z.h, pt: K.rWait }); const d = far(u, z) || 1, l = z.creep ? Math.min(Math.max(0, d - 170), K.rCreep * K.rWait) : 0; show(u, 'bbslam', { v: 'none', x: z.x + (u.x - z.x) / d * l, y: z.y + (u.y - z.y) / d * l, r: K.rRing, t: K.rWait }); return; }
    if (did === 'there' && was === 'pull') gather(u, z);
  };
  /* the rocket blows up where it ends, also under those it went through */
  const boom = (u, z) => { if (z.ult > 0) { z.ult = 0; snap(u, z); } const K = k(u), hard = (K.bomb ? K.fLeast / 100 + (K.fMost - K.fLeast) / 100 * (z.f || 0) : hardOf(z, K)) * K.kBoom / 100; show(u, 'bbboom', { v: 'none', x: z.x, y: z.y, r: K.kBlast, dx: z.vx, dy: z.vy }); hits(u, z.x, z.y, K.kBlast, t => { damage(u, t, dm(u, 'q') * hard, { spell: 1 }); if (!CL && !t.dead && t.kind !== 'building') slow(t, K.qSlow / 100, K.qSlowT); }); if (K.kEnd) { z.done = 1; u.cd.q = w.cheat && w.cheat.cd ? .3 : w.cool(u, 'q'); show(u, 'bbnew', { v: 'none', t: u.cd.q }); } else put(z, { how: 'rest', h: z.s, home: 0, up: 0, on: 1 }); };
  /* the snap: everybody in the ring is thrown up and over the ball, each from their own side, and they come down together just past it */
  const gather = (u, z) => { const K = k(u); snap(u, z);
    if (z.creep) { fresh(z); Object.assign(z, { soft: 0, mitt: 0, leap: 0, long: 0, creep: 0 }); const way = far(u, z) / K.cSpeed, D = way + K.rYank * .8; put(z, { how: 'back', hold: D - way }); move(u, 'catch', D); } else put(z, { how: 'toss', on: 1, set: 0, home: 0 });
  };
  const snap = (u, z) => {
    const K = k(u), b = far(u, z) || 1; show(u, 'bbpull', { v: 'none', x: z.x, y: z.y, r: K.rRing, t: K.rYank });
    hits(u, z.x, z.y, K.rRing, t => {
      damage(u, t, dm(u, 'r'), { spell: 1 }); if (CL || t.dead || t.kind === 'building') return;
      const d = dist(z, t), mid = d < 40, ax = mid ? (z.x - u.x) / b : (z.x - t.x) / d, ay = mid ? (z.y - u.y) / b : (z.y - t.y) / d, x = z.x + ax * K.rOut, y = z.y + ay * K.rOut, l = Math.hypot(x - t.x, y - t.y) || 1;
      push(t, (x - t.x) / l, (y - t.y) / l, l, { v: l / K.rYank * 1.15, ease: 1 }); if (t.k && t.k.boss) return; t.up = Math.max(t.up || 0, K.rYank + .12); t.stun = Math.max(t.stun || 0, K.rYank + K.rStun); cc(t, 'up', K.rYank + .12); cc(t, 'stun', K.rStun, 0, K.rYank);
    });
  };

  /* ---------- the bat ---------- */
  const me = u => ({ x: u.x, y: u.y, v: u.bbV });
  const swing = (u, c) => {
    const K = k(u), f = cl(u.bbC.t / K.wCharge, 0, 1), a = aim(u, c); u.bbC = null; cd(u, 'w'); if (!K.bomb) u.cd.w = Math.min(u.cd.w, .45); /* the kit before the bomb swings as fast as it did */ u.bbW = { t: 0, c: { x: c.x, y: c.y }, f };
    move(u, 'swing', K.wWait); show(u, 'bbcut', { v: 'none', dx: a[0], dy: a[1], n: f, r: K.wReach });
  };
  /* the bat gets there: whoever stands in front of him, and the ball. A tap slows, more each time. Wound up it pushes, and all the way wound up a push into a wall stuns */
  const meet = (u, c, f) => {
    const K = k(u), a = aim(u, c), hard = mix(K.wTap / 100, 1, f); let z = ballOf(u), n = 0;
    if (!u.dash) { u.fx = a[0]; u.fy = a[1]; }
    cone(u, u.x, u.y, a[0], a[1], K.wReach, K.wDeg, t => {
      n++; damage(u, t, dm(u, 'w') * hard + mark(u, t, 2), { spell: 1 }); show(u, 'bbbonk', { v: 'none', t, x: t.x, y: t.y, dx: a[0], dy: a[1], n: f }); if (CL || t.dead || t.kind === 'building') return;
      if (f < K.wQuick / 100) { t.bbS = t.bbT > 0 ? Math.min(3, (t.bbS || 0) + 1) : 1; t.bbT = K.wSlowT + .5; slow(t, K.wSlow / 100 * t.bbS, K.wSlowT); }
      else push(t, a[0], a[1], K.wPush * hard, { v: 900, ease: 1, ...(f >= 1 ? { stun: K.wStun, by: u, n: 1 } : {}) });
    });
    if (!z && u.bbGot > 0) z = make(u, u.x + a[0] * 30, u.y + a[1] * 30, { how: 'rest', h: K.cHand, hot: 1 }); // caught a blink ago: it still counts as met on its way in
    if (z && inReach(u, [z], K)) return crack(u, z, a, f);
    u.bbL = { t: K.wLate, c, f }; show(u, 'bbswing', { v: 'none', n }); // a ball that comes into reach a moment after the swing is still hit
  };
  const crack = (u, z, a, f) => {
    const K = k(u), L = launch(z, K, a, f, me(u)), h = z.h; if (L.hot || L.moon || L.perfect) show(u, 'bbhome', { v: 'none', x: z.x, y: z.y }); fresh(z); z.mitt = z.leap = 0; u.bbGot = u.bbHot = 0; const rocket = L.how === 'rocket'; if (K.bomb && u.cd.w > K.wBall) u.cd.w = K.wBall; /* the long wait is for a swing at people */
    put(z, { how: rocket ? 'rocket' : 'shot', line: L.line || 0, top: L.top || 0, arc: L.arc || 0, creep: 0, go: rocket || L.line ? clear(z, L, wall) : 0, hold: rocket ? K.kHang : 0, h: L.h, vx: L.vx, vy: L.vy, vz: L.vz, on: L.on, up: L.up, br: L.br, home: L.moon ? 2 : L.home, hot: 0, soft: 0, set: 0, f, live: K.bomb ? 1 : 0, fuse: 0 });
    const P = rocket || L.line ? { x: z.x + L.ax * z.go, y: z.y + L.ay * z.go } : settle(z, K, wall); z.tx = P.x; z.ty = P.y; if (rocket) show(u, 'bbrocket', { v: 'none', x: z.x, y: z.y, dx: L.ax, dy: L.ay, n: z.go, t: K.kHang });
    if (L.arc && !CL) for (const t of w.units) { if (t.team === u.team || t.dead || t.gone || t.inv > 0 || t.kind === 'building' || z.met.has(t) || dist(t, z) >= t.r + K.cWide + 50) continue; const first = hurt(u, z, t); show(u, 'bbthru', { v: 'none', t, x: t.x, y: t.y, dx: L.ax, dy: L.ay, n: first ? 1 : .5, how: 'shot' }); } /* whoever stands right at the ball when the bat meets it gets it in the face, before it rises */
    u.bbLast = { how: L.how, far: Math.hypot(P.x - z.x, P.y - z.y), moon: L.moon, home: z.home, hard: f, h, t: w.t }; show(u, 'bbhit', { v: 'none', x: z.x, y: z.y, dx: L.ax, dy: L.ay, n: K.hOn ? .25 + .45 * f + .5 * (L.sweet || 0) : .4 + .6 * f, how: L.hot || L.moon ? 'home' : L.how, h });
  };

  /* ---------- the throw and the call ---------- */
  const make = (u, x, y, o) => { const K = k(u); return Object.assign(zone(u, 'bbbomb', x, y, K.qLand, 900), { h: K.qHand, s: K.qSize, vx: 0, vy: 0, vz: 0, go: 0, left: 0, hold: 0, hot: 0, home: 0, tx: x, ty: y, pt: 0, on: 0, set: 0, up: 0, br: 0, soft: 0, rev: 0, f: 0, age: 0, met: new Set(), first: 1, net: NET }, o); };
  const throwIt = (u, c) => {
    const K = k(u), a = aim(u, c), set = K.qShort || u.bbC || a[2] < K.sNear ? 1 : 0, long = set ? K.sOut : Math.min(a[2], K.qRange), high = set ? K.sHigh : K.qHigh, g = set ? K.sFall : K.qFall, V0 = u.bbV || [0, 0], sp = Math.hypot(V0[0], V0[1]), lim = sp > u.ms ? u.ms / sp : 1, v = [V0[0] * lim, V0[1] * lim], run = set ? K.sRun / 100 : 0; /* of a slide it only keeps as much as of a run, so he does not throw it away from himself */
    const vz = Math.sqrt(2 * g * Math.max(1, high - K.qHand)), air = (vz + Math.sqrt(vz * vz + 2 * g * (K.qHand - K.qSize))) / g, x = u.x + a[0] * 34, y = u.y + a[1] * 34;
    fresh(make(u, x, y, { how: 'toss', set, vz, v0: vz, vx: a[0] * (long - 34) / air + v[0] * run, vy: a[1] * (long - 34) / air + v[1] * run, tx: u.x + a[0] * long, ty: u.y + a[1] * long, hot: u.bbHot > 0 ? K.hKeep : 0 })); u.bbHot = 0; show(u, 'bbtoss', { v: 'none', dx: a[0], dy: a[1], n: set });
  };
  const call = (u, z, c) => {
    const K = k(u), a = aim(u, c); u.bbR = K.cLock; pay(u); fresh(z); Object.assign(z, { soft: 0, mitt: 0, home: 0, set: 0, on: 0, up: 0, leap: 0, long: far(u, z) });
    /* straight to him: a beat of shaking first, so there is always time to see it and to lift the bat */
    const way = far(u, z) / K.cSpeed, D = Math.max(K.cLeast, way + K.cWait); put(z, { how: 'back', hold: D - way, cold: K.kEarn ? 1 : 0 }); move(u, 'catch', D); show(u, 'bbcall', { v: 'none', x: z.x, y: z.y, how: 'back' });
  };

  /* ---------- he goes to the ball ---------- */
  const canGo = (u, z) => !!z && !STRUCK.has(z.how) && z.how !== 'back' && !(z.hold > 0 && z.how !== 'shot') && far(u, z) <= k(u).gFar;
  /* the pull the other way round: the ball holds still and he flies. Over walls too, after a ball that is still flying, and he never comes down inside a wall */
  const ride = (u, z) => {
    const K = k(u), d = far(u, z) || 1, D = { ride: 1, left: 1, t: 0, dx: (z.x - u.x) / d, dy: (z.y - u.y) / d, v: K.gSpeed }; u.path = null; if (u.order && u.order.k !== 'attack') u.order = null; u.bbSafe = [u.x, u.y];
    D.go = () => {
      D.t += T; const l = far(u, z), run = Math.hypot(z.vx, z.vy), v = Math.max(K.gSpeed, z.how === 'rest' || z.how === 'toss' ? 0 : run + 500) * Math.min(1.15, .45 + D.t * 6), s = Math.min(l, v * T);
      if (l > 1) { D.dx = (z.x - u.x) / l; D.dy = (z.y - u.y) / l; u.x += D.dx * s; u.y += D.dy * s; } if (l > 40) { u.fx = D.dx; u.fy = D.dy; }
      const free = !wall(u.x, u.y); if (free) u.bbSafe = [u.x, u.y];
      if (z.done || z.how === 'back' || STRUCK.has(z.how) || D.t > 1.6) { D.left = 0; return; }
      if (l - s < 30 && free) { D.left = 0; if (!u.bbC && !u.bbW && !u.bbL) caught(u, z, 'ride'); }
    };
    u.dash = D; const time = Math.max(.14, d / K.gSpeed + .06); show(u, 'bbgo', { v: 'none', x: z.x, y: z.y, dx: D.dx, dy: D.dy, n: d, t: time }); move(u, 'ride', time);
  };

  return {
    own: 'qwe', hold: 'w', power: (u, t, d) => d + mark(u, t, 2), quick: (u, q) => q !== 'e', // nothing of his waits for his own dive
    speed: (u, v) => (u.bbC ? v * (1 - k(u).wDrag / 100) : v), tied: (u, q) => (q === 'w' && !!u.bbW) || (q === 'q' && !!u.bbT),
    tags: u => (Math.round(k(u).eWay) === 2 && u.rank.e ? [{ a: 'e', n: u.eN ?? Math.round(k(u).dN), t: u.eN < Math.round(k(u).dN) ? u.eR : 0, of: w.cool(u, 'e') }] : []),
    again: (u, q) => (q === 'w' && u.bbC ? 99 : q === 'q' && ballOf(u) && !STRUCK.has(ballOf(u).how) ? 9 : 0), gap: (u, q) => (q === 'q' ? u.bbR || 0 : 0),
    rings: (u, mine) => { const C = mine && u.bbC, K = k(u), f = C ? cl(C.t / K.wCharge, 0, 1) : 0; return C ? [{ r: 46 + (K.wReach - 46) * f, c: f >= 1 ? '#ffd35a' : '#ffffff', soft: f < 1 }] : []; },
    lit: (u, q) => (q === 'w' && (!!u.bbC || u.bbHot > 0)) || (q === 'q' && !!ballOf(u)) || (q === 'e' && u.rank.e > 0 && !(u.cd.e > 0) && !Math.round(k(u).eWay) && canGo(u, ballOf(u))) || (q === 'r' && u.rank.r > 0 && !(u.cd.r > 0)),
    tick(u) {
      const K = k(u), C = u.bbC, W = u.bbW, N = u.bbT, L = u.bbL, off = out(u), P = u.bbP || [u.x, u.y], V = u.bbV || (u.bbV = [0, 0]), vx = (u.x - P[0]) / T, vy = (u.y - P[1]) / T, jump = Math.hypot(vx, vy) > 3600; // his own speed, a little smoothed. A teleport is none
      V[0] = jump ? 0 : mix(V[0], vx, .5); V[1] = jump ? 0 : mix(V[1], vy, .5); u.bbP = [u.x, u.y];
      if (u.bbSafe && !(u.dash && u.dash.ride)) { if (!CL && wall(u.x, u.y)) { u.x = u.bbSafe[0]; u.y = u.bbSafe[1]; } u.bbSafe = null; } // stopped on his way over a wall
      for (const n of ['bbGot', 'bbR', 'bbHot', 'bbDive']) if (u[n] > 0) u[n] -= T;
      if (N && ((N.t += T) >= K.qWait - 1e-9 || off)) { u.bbT = null; if (off) u.cd.q = 0; else throwIt(u, N.c); }
      for (const z of w.zones) if (z.k === 'bbbomb' && z.own === u && !z.done) fly(u, z);
      if (!CL) for (const t of w.units) { if (t.bbT > 0 && t !== u && t.bbS && (t.bbT -= T) <= 0) t.bbS = 0; if (t.bbBy === u) { if (t.bbM > 0) t.bbM -= T; if (t.bbLk > 0) t.bbLk -= T; } }
      /* E holds slides. The cooldown only shows once all are gone. eR is the time to the next one */
      if (Math.round(K.eWay) === 2 && u.rank.e) { const N = Math.max(1, Math.round(K.dN)); if (u.eN == null || u.eN > N) u.eN = N; if (u.eN === 0 && !(u.cd.e > 0) && u.eR > 2 * T) { u.eN = N; u.eR = 0; }
        if (u.eN < N) { if (!(u.eR > 0)) u.eR = w.cool(u, 'e'); if ((u.eR -= T) <= 0) { u.eN++; u.eR = u.eN < N ? w.cool(u, 'e') : 0; } } u.cd.e = u.eN > 0 ? 0 : u.eR; }
      if (C) { if (off) u.bbC = null; else C.t += T; }
      if (L) { const z = ballOf(u), hit = !off && (L.t -= T) > 0 && z && inReach(u, [z], K); if (hit) crack(u, z, aim(u, L.c), L.f); if (hit || off || L.t <= 0) u.bbL = null; }
      if (W) { if (off) u.bbW = null; else if ((W.t += T) >= K.wWait - 1e-9) { u.bbW = null; meet(u, W.c, W.f); } }
    },
    q(u, c) {
      const z = ballOf(u); if (z && k(u).bomb) { if (z.live && k(u).qPop2) { if (STRUCK.has(z.how) || z.ult > 0 || z.age < .25) return false; return boom(u, z); } /* Q again: it blows up where it is */ if (z.how !== 'rest' || z.live) return false; fresh(z); put(z, { how: 'back', soft: 1, home: 0 }); return; } /* no call: only a toss he let drop comes back to him */
      if (z) { if (z.how !== 'rest' && z.how !== 'shot' && !(z.how === 'toss' && z.on)) return false; call(u, z, c); return; }
      const a = aim(u, c); if (!u.path && !u.dash) { u.fx = a[0]; u.fy = a[1]; } move(u, 'pitch', k(u).qWait); u.bbT = { t: 0, c: { x: c.x, y: c.y } };
    },
    /* he died: the ball is gone too, and he has it again when he is back */
    down(u) { const z = ballOf(u); if (z) z.done = 1; Object.assign(u, { bbC: null, bbW: null, bbT: null, bbL: null, bbGot: 0, bbHot: 0, bbDive: 0, bbR: 0, bbSafe: null }); },
    /* the first press starts the wind up, letting go (the page sends the key again) swings */
    w(u, c) { if (u.bbC) return swing(u, c); u.bbC = { t: 0 }; show(u, 'bbwind', { v: 'none' }); },
    /* to the ball. The other one to try, the dive, goes as far as the cursor. A ball that comes down near there draws him onto its spot: he sees it better than the mouse does. He leaves at full speed and slides out of it */
    e(u, c) {
      const K = k(u), z = ballOf(u); if (!Math.round(K.eWay)) { if (!canGo(u, z)) return false; cd(u, 'e'); return ride(u, z); }
      if (Math.round(K.eWay) === 3) { /* a dash. Aimed at his bomb, or at where it comes down, it goes further: to the bomb */
        const spot = z && !STRUCK.has(z.how) && !(z.how === 'toss' && z.set) ? (z.how === 'shot' && !z.on && !z.line ? { x: z.tx, y: z.ty } : z.line && z.how === 'shot' ? { x: z.tx, y: z.ty } : z) : null, to = spot && far(spot, c) < K.eNear && far(u, spot) < K.eFar ? spot : null;
        const a = aim(u, to || c), go = Math.max(1, march(u, a[0], a[1], to ? Math.max(40, a[2] - 50) : K.dLen)); u.fx = a[0]; u.fy = a[1]; u.path = null; if (u.order && u.order.k !== 'attack') u.order = null;
        u.eN = Math.max(0, (u.eN ?? Math.round(K.dN)) - 1); if (!(u.eR > 0)) u.eR = w.cool(u, 'e'); u.cd.e = u.eN > 0 ? 0 : u.eR;
        const v0 = to ? K.eFast * 1.2 : K.dFast; u.dash = { dx: a[0], dy: a[1], left: go, v: v0, slide: 1, step() { if (u.dash) u.dash.v = Math.max(v0 * .55, u.dash.v - v0 * 1.2 * T); } }; zip(u, K.eZip, K.eZipT, 'bbslide', true);
        show(u, 'bbdive', { v: 'none', dx: a[0], dy: a[1], n: go, slide: 1, to: to ? 1 : 0 }); move(u, 'slide', .2); return; }
      if (Math.round(K.eWay) === 2) { /* the slide: short, fast off the mark, free. Everything else of his works in the middle of it */
        const a = aim(u, c), go = Math.max(1, march(u, a[0], a[1], K.dLen)); u.fx = a[0]; u.fy = a[1]; u.path = null; if (u.order && u.order.k !== 'attack') u.order = null;
        u.eN = Math.max(0, (u.eN ?? Math.round(K.dN)) - 1); if (!(u.eR > 0)) u.eR = w.cool(u, 'e'); u.cd.e = u.eN > 0 ? 0 : u.eR;
        u.dash = { dx: a[0], dy: a[1], left: go, v: K.dFast, slide: 1, step() { if (u.dash) u.dash.v = Math.max(K.dFast * .5, u.dash.v - K.dFast * 1.5 * T); } }; zip(u, K.eZip, K.eZipT, 'bbslide', true);
        show(u, 'bbdive', { v: 'none', dx: a[0], dy: a[1], n: go, slide: 1 }); move(u, 'slide', .2); return; }
      cd(u, 'e'); const spot = z && !z.on && z.how === 'shot' && z.up > 25 ? { x: z.tx, y: z.ty } : null, to = spot && far(spot, c) < K.eHelp && far(u, spot) < K.eLen + 60 ? spot : c;
      const a = aim(u, to), go = Math.max(1, march(u, a[0], a[1], cl(a[2], 120, K.eLen))), t = go / (K.eFast * .95), lose = K.eFast * T / t;
      u.fx = a[0]; u.fy = a[1]; u.path = null; if (u.order && u.order.k !== 'attack') u.order = null; u.bbDive = t + K.eLie;
      u.dash = { dx: a[0], dy: a[1], left: go, v: K.eFast * 1.45, dive: 1, step() { if (u.dash) u.dash.v = Math.max(K.eFast * .45, u.dash.v - lose); } };
      show(u, 'bbdive', { v: 'none', dx: a[0], dy: a[1], n: go }); move(u, 'dive', t);
    },
    /* the ball goes down where it is. If he has it, that is at his feet */
    r(u) {
      const K = k(u); let z = ballOf(u); if (z && (STRUCK.has(z.how) || z.ult > 0)) return false; u.bbT = null;
      /* a ball that is moving does not stop: the ring goes with it and snaps where the ball is when the count is over */
      if (z && z.fuse > 0) z.fuse = Math.max(z.fuse, K.rDrop + K.rWait + K.rYank + .5);
      if (z && z.how !== 'rest' && K.rMove) { z.ult = K.rDrop + K.rWait; z.rev++; move(u, 'pull', z.ult); show(u, 'bbrip', { v: 'none', x: z.x, y: z.y, r: K.rRing, t: z.ult }); return; }
      if (!z) { z = make(u, u.x + u.fx * 40, u.y + u.fy * 40, { h: 90 }); fresh(z); }
      const creep = z.how === 'back' && !z.soft && K.rCreep > 0 ? 1 : 0; put(z, { how: 'slam', left: K.rDrop, vz: Math.max(0, z.h - z.s) / K.rDrop, home: 0, set: 0, up: 0, line: 0, creep }); move(u, 'pull', K.rDrop + K.rWait); show(u, 'bbrip', { v: 'none', x: z.x, y: z.y, r: K.rRing, t: K.rDrop + K.rWait });
    }
  };
};

/* his ball while it is out, on every screen. Set by the page: see world.js */
const outOf = u => (Fungo.out ? Fungo.out(u) : null);
const add = put => put('beebo', {
  name: 'Fungo', dev: 1, role: 'Fighter. A small guy with a big bat', hp: 640, hpG: 108, ad: 64, adG: 3.4, armor: 32, arG: 4.5, mr: 26, mrG: 2.2, as: .75, asG: 3, ms: 340, range: 74, body: 58, regen: 4.5, wind: .18,
  passive: ['Two hits', 'His bomb and his bat on the same champion within 4 s, in either order: bonus damage, he runs faster for a moment, and a new bomb comes 1.5 s sooner. Not on the same champion again for 5 s.'],
  q: ['Toss', 'Tosses his bomb up in front of him. Nobody hits it and it drops back into his mitt. With the bomb out, Q again blows it up where it is. After that a new one takes a few seconds.'],
  w: ['Swing', 'Hold to wind up, let go to swing. On people a tap slows, a wound up swing pushes back, and into a wall it stuns. On the bomb: it flies the way of the cursor. The longer he wound up, the further and harder. Met in the air it arcs, further the nearer the top of the toss. Right at the top is the perfect hit, the furthest of all. Off the street it is a flat line that hits every enemy in its way and always goes most of the way. It blows up on a champion it comes down on, or a moment after it lies.'],
  e: ['Dash', 'A short dash to the cursor, then he runs faster for a moment. Aimed at his bomb, or at where it comes down, he dashes much further: to the bomb. He can toss and wind up in the middle of it. 2 charges.'],
  r: ['Switch sides', 'A ring opens around the bomb, or at his feet if he has it. A moment later one snap throws everybody in it over the bomb to its other side, stunned. A bomb that is moving does not stop: the ring travels with it, so he times the snap. It does not blow up before the snap.'],
  cd: { q: [8, 7.5, 7, 6.5, 6], w: [3, 2.8, 2.6, 2.4, 2.2], e: [12, 11, 10, 9, 8], r: [100, 85, 70] },
  dmg: { q: ['Ball', [60, 95, 130, 165, 200], { ad: .5 }], w: ['Bat', [30, 50, 70, 90, 110], { ad: .5 }], r: ['Pulled in', [150, 250, 350], { plus: .6 }] },
  kit: {
    eWay: ['E: 3 a dash, further to the bomb. 2 the slide, 0 to the ball, 1 the dive', 3, '', [0, 3, 1]], dLen: ['Slide, how far', 230, ' units', [100, 500, 10]], dFast: ['Slide, speed at the start', 1300, '', [400, 2500, 25]], dN: ['Slide, charges', 2, '', [1, 3, 1]],
    wLine: ['Ball off the bat: 1 the cursor aims, 0 by where and how high it is', 1, '', [0, 1, 1]], wArc: ['A ball in the air flies in an arc (0: always a flat line)', 1, '', [0, 1, 1]], aFall: ['Arc, how hard it falls', 5200, '', [1500, 12000, 100]], aNear: ['Arc, it comes down no nearer than', 220, ' units', [0, 600, 10]], aLand: ['Arc, wound up it hits where it comes down within', 170, ' units', [40, 300, 5]], aLandTap: ['Arc, a tap hits where it comes down within', 80, ' units', [40, 300, 5]], fLeast: ['A tap hits this hard', 45, '%', [10, 100, 5]], fMost: ['Wound up all the way it hits this hard', 150, '%', [100, 250, 5]], bomb: ['The ball is a bomb: no call, it blows up (0: a ball he calls back)', 1, '', [0, 1, 1]], bFuse: ['Bomb blows up this long after it lies', 1.5, ' s', [.2, 5, .1]], hOn: ['How far it goes is by how near the top of the toss he meets it, not the cursor (0: the cursor)', 1, '', [0, 1, 1]], qPop2: ['Q again blows the bomb up', 1, '', [0, 1, 1]], hLeast: ['In the air, met far from the top, it goes this much of the way', 45, '%', [5, 100, 5]], hSharp: ['How fast that falls off away from the top', 1.5, '', [.5, 5, .1]], hWin: ['The perfect hit: this near the top of the toss', 18, '% of its speed', [2, 50, 1]], hBest: ['The perfect hit goes this much of the way', 120, '%', [100, 200, 5]], hGround: ['Off the street it goes this much of the way', 80, '%', [10, 100, 5]], eNear: ['Dash goes to the bomb when the cursor is within', 200, ' units of it', [50, 500, 10]], eFar: ['Dash reaches the bomb from', 850, ' units', [200, 2000, 25]], lNear: ['A tap goes', 400, ' units', [200, 1500, 25]], lFar: ['Wound up all the way it goes', 1450, ' units', [300, 2500, 25]], lSpeed: ['Line, speed', 2600, '', [800, 5000, 50]], lGrip: ['Line, how short it stops', 5200, '', [1000, 20000, 100]], lRun: ['Line, his run or slide adds this much of his speed', 20, '%', [0, 60, 5]], lMost: ['And that at most', 300, ' units', [0, 600, 10]],
    qShort: ['Q is always the toss in front of him (0: a throw to the cursor)', 1, '', [0, 1, 1]], sCatch: ['A toss nobody hit drops back into his mitt within', 210, ' units', [60, 400, 10]], cBack: ['A called ball hits this hard', 60, '%', [10, 150, 5]], kEarn: ['The home run has to be earned: the called ball goes through a champion first (0: any called ball)', 1, '', [0, 1, 1]], kEnd: ['The home run ends the round: the ball is gone and Q cools down (0: it lies there)', 1, '', [0, 1, 1]], rMove: ['Ult on a moving ball: the ball goes on and the ring with it (0: it stops)', 1, '', [0, 1, 1]], rCreep: ['Ult that stops a ball coming home: it creeps on to him at', 450, '', [0, 1500, 25]],
    pOn: ['Two hits on (0: no passive)', 1, '', [0, 1, 1]], pTime: ['Two hits, time for the second', 4, ' s', [1, 8, .5]], pHit: ['Two hits, bonus damage', 30, '', [0, 200, 5]], pAd: ['Two hits, plus this much of his attack damage', 50, '%', [0, 150, 5]], pZip: ['Two hits, he runs faster by', 30, '%', [0, 80, 5]], pZipT: ['Two hits, faster for', 1.5, ' s', [0, 4, .1]], pLock: ['Two hits, not on the same champion again for', 5, ' s', [0, 15, .5]], pCd: ['Two hits takes this much off the wait for a new ball', 1.5, ' s', [0, 5, .1]],
    qRange: ['Throw, how far at most', 520, ' units', [150, 1000, 10]], qWait: ['Throw, time until it leaves his hand', .08, ' s', [0, .3, .01]], qHigh: ['Throw, how high', 110, ' units', [60, 500, 10]], qFall: ['Throw, how hard it falls', 5000, '', [500, 9000, 100]], qHand: ['Throw, leaves his hand at', 50, ' units high', [30, 120, 5]], qSize: ['Ball size', 32, ' units', [10, 80, 2]], qLand: ['Ball hits around where it lands within', 90, ' units', [30, 250, 5]], qSlow: ['Whoever a throw or a hit ball gets is slowed by', 25, '%', [0, 60, 5]], qSlowT: ['And that for', 1, ' s', [0, 3, .1]],
    sHigh: ['Toss for himself, how high', 220, ' units', [120, 500, 10]], sFall: ['Toss for himself, how hard it falls', 2400, '', [800, 6000, 100]], sOut: ['Toss for himself, how far in front', 110, ' units', [30, 200, 5]], sNear: ['Toss for himself when the cursor is closer than', 130, ' units', [0, 300, 10]], sRun: ['Toss for himself keeps this much of his run', 80, '%', [0, 100, 5]],
    bounce: ['Ball bounces back up with', 38, '%', [0, 80, 2]],
    cWait: ['Call, it shakes before it leaves for', .12, ' s', [0, .5, .01]], cSpeed: ['Call, speed', 2600, '', [500, 5000, 50]], cWide: ['Ball hits whoever it flies through within', 30, ' units', [10, 150, 5]], cPass: ['Ball does this much to everyone after the first champion', 50, '%', [0, 100, 5]], cTug: ['Called ball tugs a champion along', 40, ' units', [0, 200, 5]], cLock: ['Call, not again for', 2, ' s', [0, 8, .25]], cCd: ['Throw is ready this long after a catch', 1, ' s', [0, 5, .1]], leash: ['Ball comes home by itself from', 2200, ' units', [600, 6000, 50]],
    cCatch: ['He catches a ball that falls within', 75, ' units', [30, 250, 5]], cHand: ['He catches it this high', 60, ' units', [20, 150, 5]], cLeast: ['To his mitt, takes at least', .32, ' s', [.1, 1, .01]],
    bLong: ['He leaps for a called ball from further than', 650, ' units', [100, 2000, 25]], bFar: ['He dives by himself for a ball that falls within', 260, ' units', [80, 500, 10]], bTime: ['And that when it is down in', .34, ' s', [.1, .8, .01]],
    kNear: ['Rocket, a tap goes', 900, ' units', [200, 4000, 50]], kFar: ['Rocket, wound up it goes', 1500, ' units', [300, 5000, 50]], kSpeed: ['Rocket, speed', 3400, '', [1000, 8000, 100]], kHang: ['Rocket, everything stops first for', .1, ' s', [0, .4, .01]], kBlast: ['Rocket blows up within', 220, ' units', [50, 500, 10]], kBoom: ['Rocket blowing up does this much of its hit', 70, '%', [0, 200, 5]],
    hDmg: ['Rocket, harder by', 40, '%', [0, 200, 5]], hAfter: ['A ball counts as hot after a catch for', .2, ' s', [0, 1, .05]], hKeep: ['Hot after a leap or a dive for', 0, ' s', [0, 8, .25]],
    wCharge: ['Swing, time to wind up all the way', .8, ' s', [.1, 2, .05]], wTap: ['Swing, a tap hits people this hard', 40, '%', [10, 100, 5]], wQuick: ['Swing, wound up less than this is a tap', 25, '%', [0, 100, 5]], wWait: ['Swing, time to the hit', .07, ' s', [.02, .4, .01]], wReach: ['Swing, reach', 175, ' units', [80, 350, 5]], wDeg: ['Swing, to each side', 55, ' degrees'], wCatch: ['Swing reaches a called ball from', 240, ' units', [100, 700, 10]], wTall: ['Swing reaches up to', 260, ' units', [60, 800, 10]], wLate: ['Swing still hits a ball that comes this long after', .12, ' s', [0, .5, .01]], wDrag: ['Winding up he walks slower by', 30, '%', [0, 80, 5]],
    wShot: ['Ball off the bat, speed', 1900, '', [500, 5000, 50]], wSoft: ['Ball off the bat, a tap is this fast', 55, '%', [10, 100, 5]], wGive: ['A ball that is moving gives the hit this much of its speed', 32, '%', [0, 100, 2]], wRun: ['His own run or dive gives the hit this much of its speed', 40, '%', [0, 150, 5]], wSide: ['A ball that crosses him keeps this much of its way', 20, '%', [0, 100, 5]], wAim: ['The cursor bends the hit by', 0, '%', [0, 100, 5]],
    wFall: ['Ball off the bat, how hard it falls', 2600, '', [800, 8000, 100]], wGrip: ['Ball on the street, how short it stops', 3600, '', [500, 20000, 100]], wWall: ['Ball comes off a wall with', 40, '%', [0, 100, 5]], wHead: ['Ball flies over heads from', 120, ' units', [40, 400, 10]], wLow: ['A line drive hits where it comes down within', 90, ' units', [0, 300, 5]], wBlast: ['A home run hits where it comes down within', 180, ' units', [50, 500, 5]], wHang: ['Ball stands still on a champion for', .05, ' s', [0, .2, .01]], wLose: ['Ball loses this much speed for each champion', 25, '%', [0, 90, 5]], wMinion: ['Ball loses this much speed for each minion', 10, '%', [0, 90, 5]],
    mAt: ['The perfect hit, how high the ball is', 130, ' units', [60, 250, 5]], mEdge: ['The perfect hit, off by at most', 17, ' units', [0, 60, 1]], mMore: ['The perfect hit, speed', 155, '%', [100, 250, 5]],
    wBall: ['Swing that met the bomb is ready again after', .5, ' s', [0, 3, .05]], wPush: ['Bat pushes, wound up all the way', 340, ' units', [0, 500, 10]], wStun: ['Bat pushes into a wall, stun', .8, ' s', [0, 2, .05]], wSlow: ['Tap slows by, each time', 12, '%', [0, 30, 1]], wSlowT: ['Tap slows for', 1.5, ' s', [0, 4, .1]],
    gFar: ['To the ball, from how far', 1300, ' units', [300, 4000, 50]], gSpeed: ['To the ball, speed', 1900, '', [600, 5000, 50]],
    eLen: ['Dive, how far at most', 330, ' units', [120, 600, 10]], eFast: ['Dive, speed', 1450, '', [400, 3000, 25]], eCatch: ['Dive, he catches the ball within', 130, ' units', [50, 300, 5]], eHelp: ['Dive, finds the ball\'s spot when the cursor is within', 150, ' units', [0, 400, 10]], eLie: ['Dive, lying there he still catches it for', .45, ' s', [0, .8, .01]], eBack: ['Diving catch gives this much of the cooldown back', 70, '%', [0, 100, 5]], eZip: ['Diving catch, he runs faster by', 30, '%', [0, 100, 5]], eZipT: ['And that for', 1.2, ' s', [0, 4, .1]],
    rRing: ['Ult, reaches', 360, ' units', [120, 600, 10]], rDrop: ['Ult, the ball is down in', .15, ' s', [.05, 1, .05]], rWait: ['Ult, it holds its breath for', .45, ' s', [0, 2, .05]], rHigh: ['Ult, the ball hangs this high', 80, ' units', [24, 250, 5]], rOut: ['Ult, they land this far past the ball', 110, ' units', [0, 600, 10]], rYank: ['Ult, the throw takes', .4, ' s', [.1, 1, .05]], rStun: ['Ult, stun after it', .5, ' s', [0, 2, .05]]
  },
  make: rules, snd: { swing: 'bbcrack' }, ai: {},
  /* he is moved by human.js. ball: he has it, so it lies in his mitt. back: where it is, for the hand that pulls. charge: how far he is wound up. sky: it comes down for him, he looks up and holds the mitt out for it */
  look: { human: 'beebo', ball: u => !outOf(u) && !((u.cd && u.cd.q) > u.def.kit.cCd + .05), /* after a home run his mitt is empty until the new ball is there */ back: u => { const z = outOf(u); return z ? [z.x, z.y] : null; }, charge: u => (u.bbC ? u.bbC.t / u.def.kit.wCharge : null),
    sky: u => { const z = outOf(u); if (!z || z.on || z.hold > 0 || u.bbC || !(z.how === 'shot' && z.up > 25 && z.vz < 200)) return null; const g = falls(z, u.def.kit); return { x: z.x, y: z.y, h: z.h, left: (z.vz + Math.sqrt(z.vz * z.vz + 2 * g * Math.max(0, z.h - z.s))) / g }; },
    carry: () => ['strut', 'ready', 'drag'][root.FX && root.FX.get ? root.FX.get('bb.carry') ?? 2 : 2] }
});
/* wall(x, y) for the page's own aim line, set by the rules when they start */
const Fungo = { add, step, drift, launch, landing, guess, settle, falls, loft, inReach, isHot };
root.Beebo = Fungo;
if (typeof module !== 'undefined') module.exports = Fungo;
})(typeof window !== 'undefined' ? window : globalThis);
