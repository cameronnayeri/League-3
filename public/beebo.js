'use strict';
/* Beebo's bomb and bat (he will probably be called Fungo). Omie's. Not finished: only the Workshop and the testing arena have him.
   The bomb is a real ball: it has a height and a speed, it falls, bounces, and rubs along the street until it lies still. There are no moves in here, only that.
   Q tosses it up in front of him. Left alone it comes down, bounces and lies there until the fuse runs out.
   W is held to wind up and swings at the cursor when let go: the longer, the harder. A tap is a soft hit. A bomb in reach of the bat is always hit, in the air or on the street. How high it is at that moment says how it leaves:
     high above the bat: steep, a pop up.   A little above: a fly ball, over walls and heads.   At the bat: a line drive.   Under it, or lying on the street: a grounder, which rubs to a stop
   Every height in between works too: strike() is one line from the height to the angle. A bomb that was hit blows up on the first enemy it touches, or when it lies still.
   E is a slide along the street. R slams a bomb of his straight down from wherever it is: where it lands everybody near is pulled onto it and it blows up, harder the higher it came from.
   champs.js adds him to the cast, its guide at the top says what each part of a block is. How the bomb looks is in fx/beebo.js

   The bomb is the zone `bbbomb`: x, y, h how high its middle is (lying on the street: its size), vx, vy, vz its speed, on: 1 on the street, armed: it was hit, fuse: seconds left,
   how: toss, air, roll, rest, slam or pull (for the looks and the sounds) */
(root => {
const T = 1 / 60, mix = (a, b, k) => a + (b - a) * k, cl = (v, a, b) => Math.max(a, Math.min(b, v)), RAD = Math.PI / 180;

/* what a hit does to a bomb this high: up, how steep it leaves in degrees (under 0 is into the street), v how fast, and a name for it */
const strike = (z, K) => {
  const e = z.h - K.qSize, d = e - K.wHigh;
  if (z.on || e < 3) return { up: 0, v: K.wGround, how: 'grounder', e };
  const up = d >= 0 ? mix(K.wLow, K.wUp, cl(d / Math.max(1, K.qHigh - K.wHigh), 0, 1) ** K.wCurve) : K.wLow + d / Math.max(1, K.wHigh) * (K.wLow + K.wDown);
  return { up, v: K.wPower, how: up > 62 ? 'pop' : up > 18 ? 'fly' : up >= 0 ? 'drive' : 'grounder', e };
};

/* what the server tells the other players about a ball, when it is tossed and each time it changes its way (`rev`) */
const NET = ['h', 'vx', 'vy', 'vz', 'on', 'armed', 'how'];
/* a ball on somebody else's page, carried on between two words from the server: the same falling, bouncing and rubbing as fly() below, without walls or people.
   Those are the server's to find, and it says so when it does */
const drift = (z, K, dt) => {
  for (let left = Math.min(dt, .25); left > 1e-6; left -= T) {
    if (z.how === 'pull') { z.pt = Math.max(0, (z.pt ?? K.rPull) - T); continue; }
    if (z.how === 'slam') { z.h = Math.max(K.qSize, z.h - K.rFast * T); continue; }
    z.x += z.vx * T; z.y += z.vy * T;
    if (z.on) { const v = Math.hypot(z.vx, z.vy), n = Math.max(0, v - K.qGrip * T); if (v > 0) { z.vx *= n / v; z.vy *= n / v; } }
    else { z.vz -= (z.armed ? K.wFall : K.qFall) * T; z.h += z.vz * T; if (z.h <= K.qSize) { z.h = K.qSize; const back = -z.vz * K.qBounce / 100, keep = 1 - K.qScrub / 100; z.vx *= keep; z.vy *= keep; if (back > 90) z.vz = back; else { z.vz = 0; z.on = 1; } } }
  }
};

const rules = ({ w, k, dm, aim, cone, hits, damage, shove, zone, show, move, march, cd, CL, dist }) => {
  const mine = u => w.zones.filter(z => z.k === 'bbbomb' && z.own === u && !z.done);
  const blocked = (x, y) => { const n = w.map.nav, i = Math.floor((x - n.ox) / n.D), j = Math.floor((y - n.oy) / n.D); return i < 0 || j < 0 || i >= n.W || j >= n.H ? 2 : n.clr[j * n.W + i] < 1 ? 1 : 0; };
  const boom = (u, z) => {
    if (z.done) return; const K = k(u), much = z.armed ? 1 : K.qLeft / 100; z.done = 1;
    show(u, 'bbboom', { v: 'blast', x: z.x, y: z.y, r: K.qBlast, tint: '#b48cff', how: z.how, h: z.h });
    hits(u, z.x, z.y, K.qBlast, t => {
      damage(u, t, dm(u, 'q') * much + (z.got && z.got.includes(t) ? z.more : 0), { spell: 1 });
      if (!z.got && !t.dead && t.kind !== 'building') { const d = dist(z, t) || 1; shove(t, (t.x - z.x) / d, (t.y - z.y) / d, K.qPush, { v: 700, ease: 1 }); }
    });
  };
  /* the ult reaches the street: everybody near goes to the bomb, then it blows up */
  const pull = (u, z) => {
    const K = k(u); Object.assign(z, { how: 'pull', h: K.qSize, vx: 0, vy: 0, vz: 0, on: 1, pt: K.rPull, got: [], fuse: 9, rev: z.rev + 1 });
    show(u, 'bbpull', { v: 'ring', x: z.x, y: z.y, r: K.rRing, tint: '#c77dff' });
    hits(u, z.x, z.y, K.rRing, t => { z.got.push(t); const d = dist(z, t); if (d > 20) shove(t, (z.x - t.x) / d, (z.y - t.y) / d, d - 10, { v: d / K.rPull }); });
  };
  /* one step of a bomb */
  const fly = (u, z) => {
    const K = k(u); z.age += T;
    if (z.how === 'pull') { if ((z.pt -= T) <= 0) boom(u, z); return; }
    if (z.how === 'slam') { z.h -= K.rFast * T; if (z.h <= K.qSize) pull(u, z); return; }
    if ((z.fuse -= T) <= 0) return boom(u, z);
    const low = z.h - K.qSize < K.qOver;
    if (z.vx || z.vy) {
      const x = z.x + z.vx * T, y = z.y + z.vy * T, wall = blocked(x, y);
      if (wall === 2) return boom(u, z);
      if (wall && low) { if (blocked(x, z.y)) z.vx *= -K.qBounce / 100; if (blocked(z.x, y)) z.vy *= -K.qBounce / 100; z.rev++; } else { z.x = x; z.y = y; }
    }
    if (z.on) {
      /* on the street: it rubs to a stop */
      const v = Math.hypot(z.vx, z.vy), n = Math.max(0, v - K.qGrip * T);
      if (n <= 0) { z.vx = z.vy = 0; if (z.armed) return boom(u, z); z.how = 'rest'; } else { z.vx *= n / v; z.vy *= n / v; z.how = 'roll'; }
    } else {
      z.vz -= (z.armed ? K.wFall : K.qFall) * T; z.h += z.vz * T;
      if (z.h <= K.qSize) {
        /* it meets the street: up again with part of its speed, a little slower along it. Too slow to bounce, it stays down */
        z.h = K.qSize; const back = -z.vz * K.qBounce / 100, keep = 1 - K.qScrub / 100; z.vx *= keep; z.vy *= keep;
        if (back > 90) z.vz = back; else { z.vz = 0; z.on = 1; }
      }
    }
    if (z.armed && low && !CL) for (const t of w.units) if (t.team !== u.team && !t.dead && !t.gone && !(t.inv > 0) && t.kind !== 'building' && dist(t, z) < t.r + K.qSize) return boom(u, z);
  };
  /* the bat gets there: the bomb in reach, or only whoever stands in front of him */
  const meet = (u, c, f = 0) => {
    const K = k(u), a = aim(u, c), hard = mix(K.wTap / 100, 1, f), z = mine(u).filter(z => z.how !== 'slam' && z.how !== 'pull' && dist(u, z) < K.wReach + K.qSize && z.h - K.qSize < K.wTall).sort((a, b) => dist(u, a) - dist(u, b))[0];
    u.fx = a[0]; u.fy = a[1];
    if (!z) {
      show(u, 'bbswing', { v: 'none' });
      cone(u, u.x, u.y, a[0], a[1], K.wReach, K.wDeg, t => { damage(u, t, dm(u, 'w'), { spell: 1 }); if (!t.dead && t.kind !== 'building') shove(t, a[0], a[1], K.wPush * hard, { v: 900, ease: 1 }); }); return;
    }
    const S = strike(z, K); S.v *= hard; const cos = Math.cos(S.up * RAD), vz = S.v * Math.sin(S.up * RAD), was = z.h, e = Math.max(0, S.e);
    Object.assign(z, { how: S.up ? 'air' : 'roll', vx: a[0] * S.v * cos, vy: a[1] * S.v * cos, vz, on: S.up ? 0 : 1, armed: 1, hits: z.hits + 1, fuse: Math.max(z.fuse, K.wFuse), rev: z.rev + 1 });
    const far = S.up ? S.v * cos * (vz + Math.sqrt(vz * vz + 2 * K.wFall * e)) / K.wFall : S.v * S.v / (2 * K.qGrip);
    u.bbLast = { how: S.how, high: e, up: S.up, far, hard, t: w.t }; // for the line in the Workshop
    show(u, 'bbhit', { v: 'none', x: z.x, y: z.y, dx: a[0], dy: a[1], n: .4 + .6 * f, how: S.how, h: was });
  };
  const swing = (u, c) => { const K = k(u), f = cl(u.bbC.t / K.wCharge, 0, 1); u.bbC = null; cd(u, 'w'); u.bbW = { t: 0, d: K.wWait, c: { x: c.x, y: c.y }, f }; move(u, 'swing', K.wWait); };
  return {
    own: 'w', hold: 'w', tied: (u, q) => q === 'w' && !!u.bbW,
    again: (u, q) => q === 'w' && u.bbC ? Math.max(.05, k(u).wCharge + k(u).wKeep - u.bbC.t) : 0, /* the time left before the wind up lets go by itself */
    rings: (u, mine) => { const C = mine && u.bbC, K = k(u), f = C ? cl(C.t / K.wCharge, 0, 1) : 0; return C ? [{ r: 46 + (K.wReach - 46) * f, c: f >= 1 ? '#ffd35a' : '#ffffff', soft: f < 1 }] : []; }, need: (u, q) => q === 'r' && !mine(u).some(z => z.how !== 'slam' && z.how !== 'pull') ? 'Throw a bomb first' : '',
    lit: (u, q) => (q === 'w' && !!u.bbC) || q === 'r' && u.rank.r > 0 && !(u.cd.r > 0) && mine(u).length > 0,
    tick(u) {
      for (const z of mine(u)) fly(u, z);
      const out = u.dead || u.stun > 0 || u.up > 0 || u.charm, C = u.bbC, W = u.bbW;
      if (C) { if (out) u.bbC = null; else if ((C.t += T) >= k(u).wCharge + k(u).wKeep) swing(u, C.c); }
      if (!W) return; if (out) { u.bbW = null; return; }
      if ((W.t += T) >= W.d - 1e-9) { u.bbW = null; meet(u, W.c, W.f); }
    },
    /* always the same toss, a little in front of him. He can walk on while it is in the air */
    q(u, c) {
      const K = k(u), a = aim(u, c); if (!u.path) { u.fx = a[0]; u.fy = a[1]; } const up = Math.sqrt(2 * K.qFall * Math.max(1, K.qHigh - K.qHand)), air = (up + Math.sqrt(up * up + 2 * K.qFall * K.qHand)) / K.qFall;
      zone(u, 'bbbomb', u.x + a[0] * 34, u.y + a[1] * 34, K.qBlast, 60, { h: K.qSize + K.qHand, vz: up, vx: a[0] * (K.qFar - 34) / air, vy: a[1] * (K.qFar - 34) / air, how: 'toss', on: 0, armed: 0, fuse: K.qFuse, age: 0, hits: 0, rev: 0, net: NET });
      show(u, 'bbtoss', { v: 'none' }); move(u, 'pop', .1);
    },
    /* the first press starts the wind up, letting go (the page sends the key again) swings. He can walk through both */
    w(u, c) { if (u.bbC) return swing(u, c); u.bbC = { t: 0, c: { x: c.x, y: c.y } }; show(u, 'bbwind', { v: 'none' }); },
    /* a slide along the street: fast off the mark, slower to the end */
    e(u, c) {
      const K = k(u), a = aim(u, c), go = Math.max(1, march(u, a[0], a[1], Math.min(K.eLen, Math.max(120, a[2])))); u.fx = a[0]; u.fy = a[1]; u.path = null; if (u.order && u.order.k !== 'attack') u.order = null;
      u.dash = { dx: a[0], dy: a[1], left: go, v: K.eFast, step() { if (u.dash) u.dash.v = Math.max(K.eFast * .35, u.dash.v - K.eFast * 1.5 * T); } };
      show(u, 'bbslide', { v: 'none', dx: a[0], dy: a[1] }); move(u, 'slide', go / K.eFast * 1.5);
    },
    /* the newest bomb goes straight down from where it is. The higher it was, the harder it hits those it pulls in */
    r(u) {
      const K = k(u), z = mine(u).filter(z => z.how !== 'slam' && z.how !== 'pull').pop(); if (!z) return false;
      const e = Math.max(0, z.h - K.qSize); Object.assign(z, { how: 'slam', armed: 1, rev: z.rev + 1, vx: 0, vy: 0, vz: 0, on: 0, from: e, more: dm(u, 'r') * (1 + K.rHigh / 100 * cl(e / Math.max(1, K.rTop), 0, 1)) });
      show(u, 'bbslam', { v: 'none', x: z.x, y: z.y, h: z.h });
    }
  };
};

const add = put => put('beebo', {
  name: 'Beebo', dev: 1, role: 'Fighter. A small guy with a big bat', hp: 640, hpG: 108, ad: 64, adG: 3.4, armor: 32, arG: 4.5, as: .75, asG: 3, ms: 335, range: 74, body: 58, regen: 4.5, wind: .18,
  passive: ['Passive', 'Not made yet.'],
  q: ['Bomb', 'Tosses a big lit bomb up in front of him, always the same way. It comes down, bounces and lies there until the fuse runs out.'],
  w: ['Batter up', 'Hold to wind up, let go to swing the bat at the cursor. The longer he winds up, the harder he hits, and a tap is a soft hit. A bomb in reach is always hit. Hit high above the bat it goes steep up. A little above, it is a fly ball over walls and heads. At the bat it is a line drive. Under the bat or lying on the street it is a grounder that rubs to a stop. Once hit, it blows up on the first enemy it touches or when it lies still. With no bomb near, he hits whoever is in front of him and pushes them back.'],
  e: ['Slide', 'Slides along the street to the cursor, fast at first.'],
  r: ['Bring it down', 'His newest bomb goes straight down from wherever it is. Where it lands, everybody near is pulled onto it and it blows up. The higher it came from, the more it hurts those it pulled in.'],
  cd: { q: [5, 4.7, 4.4, 4.1, 3.8], w: [.9, .85, .8, .75, .7], e: [10, 9.5, 9, 8.5, 8], r: [100, 85, 70] },
  dmg: { q: ['Bomb', [70, 110, 150, 190, 230], { ad: .6 }], w: ['Bat', [30, 50, 70, 90, 110], { ad: .5 }], r: ['Pulled in, from the street', [100, 175, 250], { plus: .5 }] },
  kit: {
    qHigh: ['Q toss, how high', 240, ' units', [120, 700, 10]], qFall: ['Q toss, how hard it falls (gravity)', 1800, '', [300, 5000, 25]], qFar: ['Q toss, how far in front', 105, ' units', [40, 300, 5]], qHand: ['Q leaves his hand at', 50, ' units high', [20, 120, 5]],
    qBounce: ['Q bounce', 40, '%', [0, 90, 5]], qScrub: ['Q speed lost along the street at a bounce', 40, '%', [0, 90, 5]], qGrip: ['Q rubs to a stop, how hard', 1800, '', [200, 6000, 50]],
    qFuse: ['Q fuse', 4, ' s'], qSize: ['Q size of the bomb', 70, ' units', [10, 200, 2]], qBlast: ['Q blast', 170, ' units'], qPush: ['Q push', 90, ' units'], qOver: ['Q flies over heads above', 150, ' units'], qLeft: ['Q damage, never hit', 60, '%'],
    wWait: ['W time to the hit', .1, ' s', [.02, .4, .01]], wReach: ['W reach', 175, ' units', [80, 350, 5]], wTall: ['W reaches up to', 340, ' units', [100, 800, 10]], wHigh: ['W height of the bat', 75, ' units', [30, 160, 5]],
    wCharge: ['W time to wind up all the way', .6, ' s', [.1, 2, .05]], wKeep: ['W holds a full wind up for', 1.2, ' s', [0, 4, .1]], wTap: ['W a tap hits this hard', 50, '%', [10, 100, 5]], wPower: ['W speed off the bat, wound up all the way', 1500, '', [500, 4000, 25]], wFall: ['W how hard a hit bomb falls (gravity)', 2400, '', [300, 6000, 25]], wCurve: ['W how long it stays flat near the bat (1: even)', 1.5, '', [.5, 3, .1]], wGround: ['W speed of a bomb hit off the street, wound up all the way', 1400, '', [300, 4000, 25]], wLow: ['W at the bat it leaves this steep', 6, ' degrees', [0, 30, 1]], wUp: ['W at the top of the toss it leaves this steep', 84, ' degrees', [45, 90, 1]],
    wDown: ['W at the street it goes down this steep', 25, ' degrees', [0, 60, 1]], wFuse: ['W fuse after a hit, at least', 3, ' s'], wDeg: ['W bat to each side', 55, ' degrees'], wPush: ['W push with the bat', 110, ' units'],
    eLen: ['E slide', 330, ' units'], eFast: ['E speed at the start', 1100, '', [400, 2500, 25]],
    rRing: ['R pulls in from', 320, ' units', [120, 600, 10]], rFast: ['R speed down', 2600, '', [600, 6000, 50]], rPull: ['R time to pull them in', .25, ' s', [.05, 1, .05]], rHigh: ['R more damage from the top', 100, '%', [0, 300, 10]], rTop: ['R the top is', 600, ' units high', [100, 1500, 25]]
  },
  make: rules, snd: { swing: 'bbcrack' }, plan: ['boots', 'blade', 'vest', 'riot', 'cutter', 'runners', 'spiked', 'dumbbell', 'opener', 'porcupine'], ai: {}, look: { human: 'beebo' /* moved by human.js, from public/moves/beebo.json */ }
});
const Beebo = { add, strike, drift };
root.Beebo = Beebo;
if (typeof module !== 'undefined') module.exports = Beebo;
})(typeof window !== 'undefined' ? window : globalThis);
