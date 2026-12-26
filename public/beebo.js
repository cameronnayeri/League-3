'use strict';
/* Fungo's bomb and bat (the key is still beebo). Omie's. A rough try of the kit "Get under it", only in the Workshop.
   Q flips a bomb up. It comes to his bat twice: on the way down (beat one), and at the top of one hop off the street (beat two). Then it is a dud.
   W swings. Beat one: a drive, flat and fast, into the first body. Beat two: a lob over everybody to the cursor, its landing circle shown at the crack.
     How close the bat is to the beat: clean (full damage), sloppy (less), or a whiff, which leaves the bomb and spends the bat.
   Passive: at the landing circle of his own lob, a swing as it comes down sends it off again as a short hard drive through minions. Once for each bomb.
   E vaults on the bat. R is a swing on the hop instead of W: a harder lob with a big ring, which pulls everybody in it to the middle and blows up.
   champs.js adds him to the cast, its guide at the top says what each part of a block is. How the bomb looks is in fx/beebo.js

   The bomb is the zone `bbbomb`. how: toss (at his bat soon), drive, lob, pull (the ult gathering people). h is how high it is. For a lob: sx, sy where it left, tx, ty where it
   lands, T how long it flies, lt how long it has */
(root => {
const T = 1 / 60, cl = (v, a, b) => Math.max(a, Math.min(b, v));

/* how high a tossed bomb is, `age` seconds after the toss. Down through bat height at beat one, on the street a moment later, at the top of its hop at beat two.
   Returns -1 when it has come down from the hop: a dud */
const slap = K => K.qBeat1 + (K.qBeat2 - K.qBeat1) * .24;
const high = (age, K) => {
  const b = K.qBeat1, s = slap(K), A = K.wHigh - K.qHand, B = K.qSize - K.qHand;
  if (age <= s) { const g = (B - A * s / b) / (s * (b - s) / 2), v = (A + g * b * b / 2) / b; return Math.max(K.qSize, K.qHand + v * age - g * age * age / 2); }
  const d = K.qBeat2 - s, top = K.wHigh + 6, g = 2 * (top - K.qSize) / (d * d), h = top - g * (age - K.qBeat2) ** 2 / 2;
  return h < K.qSize && age > K.qBeat2 ? -1 : Math.max(K.qSize, h);
};
/* a bat that arrives `age` seconds after the toss: which beat, and how far off it */
const judge = (age, K) => { const a = Math.abs(age - K.qBeat1), b = Math.abs(age - K.qBeat2), beat = a <= b ? 1 : 2, off = beat === 1 ? age - K.qBeat1 : age - K.qBeat2, m = Math.abs(off); return { beat, off, q: m <= K.wClean + 1e-6 ? 'clean' : m <= K.wSloppy + 1e-6 ? 'sloppy' : 'whiff' }; };

const rules = ({ w, k, dm, aim, at, hits, cone, damage, shove, zone, show, move, cd, jump, CL, dist }) => {
  const mine = u => w.zones.filter(z => z.k === 'bbbomb' && z.own === u && !z.done);
  const blocked = (x, y) => { const n = w.map.nav, i = Math.floor((x - n.ox) / n.D), j = Math.floor((y - n.oy) / n.D); return i < 0 || j < 0 || i >= n.W || j >= n.H ? 2 : n.clr[j * n.W + i] < 1 ? 1 : 0; };
  const hurt = (u, t, z, more = 0) => damage(u, t, dm(u, 'q') * z.much * (t.kind === 'champ' ? 1 : k(u).qMin / 100) + more, { spell: 1 });
  const boom = (u, z) => {
    if (z.done) return; z.done = 1; const r = k(u).qBlast;
    show(u, 'bbboom', { v: 'blast', x: z.x, y: z.y, r, tint: '#ff8a2a', how: z.how, h: z.h });
    hits(u, z.x, z.y, r, t => hurt(u, t, z, z.got && z.got.includes(t) ? dm(u, 'r') : 0));
  };
  const dud = (u, z) => { if (z.done) return; z.done = 1; show(u, 'bbdud', { v: 'none', x: z.x, y: z.y }); };
  /* one step of a bomb */
  const fly = (u, z) => {
    const K = k(u); z.age += T;
    if (z.how === 'toss') {
      if (u.dead || u.stun > 0) return dud(u, z);
      const h = high(z.age, K); if (h < 0) return dud(u, z); z.h = h;
      if (z.out) { const p = cl(z.age / K.qBeat1, 0, 1); z.x = z.sx + (z.tx - z.sx) * p; z.y = z.sy + (z.ty - z.sy) * p; } // thrown ahead: it stays where it came down
      else { z.x = u.x + z.ax * K.qFront; z.y = u.y + z.ay * K.qFront; } // at his hip: it comes with him
    } else if (z.how === 'drive') {
      const x = z.x + z.vx * T, y = z.y + z.vy * T; if (blocked(x, y)) return boom(u, z); z.x = x; z.y = y;
      if (!CL) for (const t of w.units) if (t.team !== u.team && !t.dead && !t.gone && !(t.inv > 0) && t.kind !== 'building' && (!z.twice || t.kind === 'champ') && dist(t, z) < t.r + K.qSize) return boom(u, z);
      if ((z.left -= Math.hypot(z.vx, z.vy) * T) <= 0) return boom(u, z);
    } else if (z.how === 'lob') {
      z.lt += T; const p = cl(z.lt / z.T, 0, 1); z.x = z.sx + (z.tx - z.sx) * p; z.y = z.sy + (z.ty - z.sy) * p; z.h = z.h0 + (K.qSize - z.h0) * p + Math.sin(p * Math.PI) * K.wLobHigh * (z.T / K.wLobT1);
      if (p < 1) return; z.h = K.qSize;
      if (!z.ult) return boom(u, z);
      /* the ult lands: everybody in the ring goes to the middle, then it blows up. His next bomb is ready */
      z.how = 'pull'; z.pt = K.rPull; z.got = []; u.cd.q = 0; show(u, 'bbpull', { v: 'ring', x: z.x, y: z.y, r: z.r, tint: '#c77dff' });
      hits(u, z.x, z.y, z.r, t => { z.got.push(t); const d = dist(z, t); if (d > 20) shove(t, (z.x - t.x) / d, (z.y - t.y) / d, d - 10, { v: d / K.rPull }); });
    } else if (z.how === 'pull') { if ((z.pt -= T) <= 0) boom(u, z); }
  };
  const leave = (u, z, a, o) => { Object.assign(z, { ax: 0, ay: 0, out: 0 }, o); u.fx = a[0]; u.fy = a[1]; };
  const say = (u, z, a, how, J) => { u.bbLast = { how, q: J.q, off: J.off, t: w.t }; show(u, 'bbhit', { v: 'none', x: z.x, y: z.y, dx: a[0], dy: a[1], n: J.q === 'clean' ? 1 : .35, how, q: J.q, h: z.h }); };
  /* the bat gets there */
  const meet = (u, W) => {
    const K = k(u), c = W.c, a = aim(u, c), reach = K.wReach + K.qSize;
    const z = mine(u).find(z => (z.how === 'toss' && dist(u, z) < reach) || (z.how === 'lob' && !z.ult && !z.twice && Math.hypot(z.tx - u.x, z.ty - u.y) < reach + K.qBlast * .5));
    if (!z) {
      /* no bomb: a tap and a shove */
      show(u, 'bbswing', { v: 'none' }); cd(u, 'w');
      cone(u, u.x, u.y, a[0], a[1], K.wReach, K.wDeg, t => { damage(u, t, dm(u, 'w'), { spell: 1 }); if (!t.dead && t.kind !== 'building') shove(t, a[0], a[1], K.wPush, { v: 900, ease: 1 }); }); return;
    }
    const miss = J => { u.bbLast = { how: 'whiff', q: 'whiff', off: J.off, t: w.t }; show(u, 'bbswing', { v: 'none', whiff: 1 }); cd(u, 'w'); };
    if (z.how === 'lob') {
      /* under his own lob: only just before it lands */
      const left = z.T - z.lt, J = { beat: 3, off: -left, q: left <= K.pClean ? 'clean' : left <= K.pSloppy ? 'sloppy' : 'whiff' }; if (J.q === 'whiff' || W.ult) return miss(J);
      leave(u, z, a, { how: 'drive', twice: 1, x: z.tx, y: z.ty, h: K.wHigh, vx: a[0] * K.wDrive, vy: a[1] * K.wDrive, left: K.pLen, much: (J.q === 'clean' ? 1 : K.wWeak / 100) * K.pMore / 100 });
      u.cd.w = 0; return say(u, z, a, 'crack', J);
    }
    const J = judge(z.age, K); if (J.q === 'whiff' || (W.ult && J.beat !== 2)) return miss(J);
    const much = J.q === 'clean' ? 1 : K.wWeak / 100; u.cd.w = 0;
    if (J.beat === 1) { leave(u, z, a, { how: 'drive', vx: a[0] * K.wDrive, vy: a[1] * K.wDrive, left: K.wDriveLen, much, h: K.wHigh }); return say(u, z, a, 'drive', J); }
    /* the hop: a lob to the cursor. The ult is the same swing, harder, and may land at his feet */
    const far = W.ult ? Math.min(a[2], K.wLobMax) : cl(a[2], K.wLobMin, K.wLobMax), tx = u.x + a[0] * far, ty = u.y + a[1] * far;
    const air = W.ult ? K.rTime : K.wLobT0 + (K.wLobT1 - K.wLobT0) * cl((far - K.wLobMin) / Math.max(1, K.wLobMax - K.wLobMin), 0, 1);
    leave(u, z, a, { how: 'lob', sx: z.x, sy: z.y, tx, ty, T: air, lt: 0, h0: z.h, much, ult: W.ult ? 1 : 0, r: W.ult ? K.rRing : K.qBlast });
    if (W.ult) cd(u, 'r'); say(u, z, a, W.ult ? 'ult' : 'lob', J);
  };
  const tossed = u => mine(u).some(z => z.how === 'toss');
  return {
    own: 'wr', tied: (u, q) => (q === 'w' || q === 'r') && !!u.bbW,
    need: (u, q) => q === 'r' && !tossed(u) ? 'R is a swing. Toss a bomb first' : '', lit: (u, q) => q === 'r' && u.rank.r > 0 && !(u.cd.r > 0) && tossed(u),
    tick(u) {
      for (const z of mine(u)) fly(u, z);
      const W = u.bbW; if (!W) return; if (u.dead || u.stun > 0 || u.up > 0 || u.charm) { u.bbW = null; return; }
      if (u.leap) return; // on the pole he cannot swing
      if ((W.t += T) >= W.d - 1e-9) { u.bbW = null; meet(u, W); }
    },
    /* the toss. It stays at his hip and comes with him. With `Q throws it ahead` over 0 it goes to the cursor, at most that far, and he has to be there */
    q(u, c) {
      const K = k(u), a = aim(u, c); if (!u.path) { u.fx = a[0]; u.fy = a[1]; } const far = K.qOut > 0 ? cl(a[2], 0, K.qOut) : 0;
      zone(u, 'bbbomb', u.x + a[0] * 30, u.y + a[1] * 30, K.qBlast, 60, { h: K.qHand, how: 'toss', age: 0, much: 1, ax: a[0], ay: a[1], out: far > 0 ? 1 : 0, sx: u.x + a[0] * 30, sy: u.y + a[1] * 30, tx: u.x + a[0] * Math.max(30, far), ty: u.y + a[1] * Math.max(30, far) });
      show(u, 'bbtoss', { v: 'none' }); move(u, 'pop', .1);
    },
    w(u, c) { const K = k(u); u.bbW = { t: 0, d: K.wWait, c: { x: c.x, y: c.y }, ult: 0 }; move(u, 'swing', K.wWait); },
    e(u, c) { const K = k(u), q = at(u, c, K.eLen); u.fx = (q.x - u.x) / (dist(u, q) || 1); u.fy = (q.y - u.y) / (dist(u, q) || 1); jump(u, () => q, K.eTime, 90, () => {}); show(u, 'bbvault', { v: 'none' }); },
    r(u, c) { const K = k(u); u.bbW = { t: 0, d: K.wWait, c: { x: c.x, y: c.y }, ult: 1 }; move(u, 'swing', K.wWait); }
  };
};

const add = put => put('beebo', {
  name: 'Beebo', dev: 1, role: 'Fighter. A small guy with a big bat', hp: 640, hpG: 108, ad: 64, adG: 3.4, armor: 32, arG: 4.5, as: .75, asG: 3, ms: 335, range: 74, body: 58, regen: 4.5, wind: .18,
  passive: ['Get under it', 'A lob blows up where it lands. But if he is at its landing circle and swings as it comes down, it leaves again as a short, hard drive that goes through minions. Once for each bomb.'],
  q: ['Toss', 'Flips a bomb up at his hip. It comes with him, and comes to his bat twice: on the way down, and again at the top of one hop off the street. After that it is a dud.'],
  w: ['Bat', 'Swings at the cursor. A bomb hit on the way down is a drive: flat and fast, it blows up on the first enemy in its way. Hit on the hop it is a lob: over everybody to the cursor, with its landing circle on the street. A clean hit does all its damage, a sloppy one less. A miss leaves the bomb and the bat has to cool down. With no bomb near, the bat taps whoever is in front of him and pushes them back.'],
  e: ['Vault', 'Plants the bat and vaults over people and thin walls. A tossed bomb comes with him. He cannot swing until he lands.'],
  r: ['Bring it in', 'On the hop, swing with R. A harder lob with a big ring on the street. Where it lands, everybody in the ring is pulled to the middle and it blows up. His next bomb is ready at once.'],
  cd: { q: [4, 3.75, 3.5, 3.25, 3], w: [2, 2, 2, 2, 2], e: [12, 11.5, 11, 10.5, 10], r: [100, 85, 70] },
  dmg: { q: ['Bomb', [70, 105, 140, 175, 210], { plus: .9 }], w: ['Bat', [20, 30, 40, 50, 60], { ad: .2 }], r: ['Pulled in, on top', [150, 250, 350], { plus: .7 }] },
  kit: {
    qBeat1: ['Q at his bat the first time after', .5, ' s', [.3, .9, .01]], qBeat2: ['Q at his bat the second time after', 1, ' s', [.6, 1.8, .01]], qFront: ['Q how far in front of him', 55, ' units', [20, 140, 5]], qOut: ['Q throws it ahead, at most (0: stays at his hip)', 0, ' units', [0, 400, 10]],
    qHand: ['Q leaves his hand at', 70, ' units high', [30, 120, 5]], qSize: ['Q size of the bomb', 24, ' units', [10, 60, 1]], qBlast: ['Q blast', 110, ' units', [60, 300, 5]], qMin: ['Q damage to minions and monsters', 60, '%'],
    wWait: ['W time to the hit', .1, ' s', [.02, .4, .01]], wReach: ['W reach', 150, ' units', [80, 350, 5]], wHigh: ['W height of the bat', 75, ' units', [30, 160, 5]], wClean: ['W clean within', .07, ' s', [.02, .3, .01]], wSloppy: ['W sloppy within', .15, ' s', [.05, .5, .01]], wWeak: ['W damage of a sloppy hit', 67, '%'],
    wDrive: ['W drive, speed', 1200, '', [400, 4000, 50]], wDriveLen: ['W drive, how far', 750, ' units'], wLobMin: ['W lob, at least', 300, ' units', [0, 600, 10]], wLobMax: ['W lob, at most', 600, ' units', [200, 1500, 10]], wLobT0: ['W lob, time in the air when short', .65, ' s', [.2, 2, .05]], wLobT1: ['W lob, time in the air when long', 1, ' s', [.3, 3, .05]], wLobHigh: ['W lob, how high', 220, ' units', [40, 700, 10]],
    wDeg: ['W bat to each side', 55, ' degrees'], wPush: ['W push with the bat', 80, ' units'],
    pLen: ['Passive, the second drive goes', 450, ' units'], pMore: ['Passive, damage of the second drive', 150, '%'], pClean: ['Passive, clean within this long before it lands', .1, ' s', [.02, .4, .01]], pSloppy: ['Passive, sloppy within', .2, ' s', [.05, .6, .01]],
    eLen: ['E vault', 350, ' units'], eTime: ['E time in the air', .4, ' s', [.15, 1, .05]],
    rRing: ['R ring', 350, ' units', [150, 600, 10]], rTime: ['R time in the air', .6, ' s', [.2, 2, .05]], rPull: ['R time to pull them in', .2, ' s', [.05, 1, .05]]
  },
  make: rules, snd: { swing: 'bbcrack' }, plan: ['boots', 'blade', 'vest', 'riot', 'cutter', 'runners', 'spiked', 'dumbbell', 'opener', 'porcupine'], ai: {}, look: { human: 'beebo' /* moved by human.js, from public/moves/beebo.json */ }
});
const Beebo = { add, high, judge, slap };
root.Beebo = Beebo;
if (typeof module !== 'undefined') module.exports = Beebo;
})(typeof window !== 'undefined' ? window : globalThis);
