'use strict';
/* The crow on Crow's hat. Its rules are the passive in public/crow.js: u.crC is how many seconds until it is back, 0 on her hat. Everything here only follows that number.
   The model and its moves (sit, off, fly, glide, land) are made by people/Cameron/crow/bird.py.

     sit    on the brim, SEAT says where. gfx.js puts it there after she has her pose (on), so it goes with the hat and never trails behind
     off    a fight begins, or she dies: it ducks, leaves the hat at LEAP seconds and flies up and away to her left
     gone   out of the picture
     back   COME seconds before crC is over it comes in, glides, brakes and touches the hat just as her sight is back. A new hit sends it away again
     down   the rest of the landing, on the hat

   Nobody sees it where they cannot see: o.sees() is asked for the crow's own spot. Every number for how it flies is in FEEL */
const CrowBird = (() => {
  const SEAT = { bone: 'head', at: [-3, 9.6, -10.4], turn: [-.166, .865, .041, .473] }; // in the directions of her head: x is ahead, y up, z her right
  const SIZE = 1.28, FLYING = 1.3 /* so much bigger in the air, or nobody sees it from the match camera */, LEAP = .3, TOUCH = .45, LANDED = 1.15, OFF = .7;
  const FEEL = {
    fast: 760, leap: 230,        // how fast it flies away, and right after the jump
    climb: 250,                  // how fast it gains height
    out: 2, fade: .5,            // seconds until it is gone, the last ones it fades
    come: 1.2, far: 720, high: 330, // it comes back from that far and that high, in so many seconds
    way: 1.6,                    // which way it leaves and comes from, seen from her: her left, the side it sits on. So it never circles round her
    arc: .5                      // how round its way back is
  };
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, soft = k => (k = clamp(k, 0, 1), k * k * (3 - 2 * k)), near = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
  const faceOf = (x, y) => Math.atan2(-x, y);

  const sitting = away => ({ mode: away ? 'gone' : 'sit', t: 0, clip: 'sit', ct: Math.random() * 9, from: null, k: 1, mix: .1, x: 0, y: 0, z: 0, face: 0, pitch: 0, bank: 0, grow: away ? 1 : 0 });
  const go = (b, clip, t = 0, mix = .12) => {
    if (b.clip === clip) return;
    b.from = { clip: b.clip, t: b.ct };
    b.clip = clip; b.ct = t; b.k = 0; b.mix = mix;
  };
  const leave = (b, face, v) => { // from wherever it is, now in the air on its own
    Object.assign(b, { mode: 'off', t: 0, air: true, v, climb: FEEL.climb * .6, to: face });
  };

  /* One step. her: { x, y, z } the seat in the room, or null when she is not in the picture, face: which way she looks, dead, crC. All of it is testable without a page */
  function step(b, dt, her, crC, dead) {
    /* a new hit: crC jumps up. What is left of it at the moment of the landing is not one, or the crow would take off again at once */
    const hit = crC > (b.had ?? crC) + .2, away = dead || hit || crC > .4;
    b.had = crC;
    b.grow = clamp(b.mode === 'back' ? Math.min(1, b.left / .8) : b.mode === 'off' && b.air ? b.grow + dt * 1.6 : b.mode === 'gone' ? 1 : b.grow - dt * 6, 0, 1);
    b.t += dt; b.ct += dt; b.k = Math.min(1, b.k + dt / b.mix);
    if (b.from) { b.from.t += dt; if (b.k >= 1) b.from = null; }
    if (b.mode === 'sit' || b.mode === 'down') {
      if (away) {
        b.mode = 'off'; b.t = dead ? LEAP - .08 : 0; b.air = false;
        go(b, 'off', b.t, .06);
      } else if (b.mode === 'down' && b.ct >= LANDED) { b.mode = 'sit'; go(b, 'sit', 0, .1); }
    } else if (b.mode === 'off') {
      if (!b.air && b.t >= LEAP) {
        if (!her) return void (b.mode = 'gone');
        /* up and away to her left */
        Object.assign(b, { x: her.x, y: her.y, z: her.z, face: her.sit });
        leave(b, her.face + FEEL.way, FEEL.leap);
        b.t = 0;
      }
      if (b.air) {
        if (b.clip === 'off' && b.ct > OFF - .1) go(b, 'fly', .05, .12);
        if (b.clip !== 'off') go(b, 'fly', .05, .15);
        b.v += (FEEL.fast - b.v) * Math.min(1, dt * 1.6);
        b.climb += (FEEL.climb - b.climb) * Math.min(1, dt * 3);
        const turn = near(b.face, b.to) * Math.min(1, dt * 3.4);
        b.face += turn;
        b.bank += (clamp(dt > 0 ? turn / dt * .22 : 0, -.7, .7) - b.bank) * Math.min(1, dt * 7);
        b.pitch += (Math.atan2(b.climb, b.v) * .8 - b.pitch) * Math.min(1, dt * 6);
        b.x -= Math.sin(b.face) * b.v * dt; b.y += Math.cos(b.face) * b.v * dt; b.z += b.climb * dt;
        if (b.t > FEEL.out) b.mode = 'gone';
      }
    } else if (b.mode === 'gone') {
      if (her && !dead && !hit && crC <= FEEL.come) {
        b.mode = 'back'; b.all = b.left = crC > .5 ? crC : FEEL.come; b.side = Math.random() < .5 ? -1 : 1;
        b.way = her.face + FEEL.way; // from the side it left to
        b.slip = [0, 0, 0]; b.was = null;
        b.clip = 'fly'; b.ct = 0; b.from = null; b.k = 1;
      }
    }
    if (b.mode === 'back') {
      if (!her) return void (b.mode = 'gone');
      if (dead || hit || crC > b.left + .4) { // hit again: it turns round in the air
        if (b.clip === 'land') go(b, 'fly', .1, .12);
        leave(b, Math.atan2(-b.far[0], b.far[1]), Math.max(FEEL.leap, b.speed || 0));
        return;
      }
      b.left -= dt;
      if (crC > 0 && Math.abs(crC - b.left) > .12) b.left += (crC - b.left) * Math.min(1, dt * 6); // the clock of the match is right
      const s = clamp(b.left / b.all, 0, 1), d = FEEL.far * s ** 1.55, a = b.way + b.side * FEEL.arc * s, h = FEEL.high * s ** 1.5;
      /* she blinks or is thrown: the crow stays where it is in the air and catches up by the time it lands */
      if (b.was) { const q = [her.x - b.was.x, her.y - b.was.y, her.z - b.was.z]; if (Math.hypot(...q) > 40 + 900 * dt) q.forEach((v, i) => { b.slip[i] -= v; }); }
      b.was = { x: her.x, y: her.y, z: her.z };
      const keep = soft(s * 2.2);
      b.far = [-Math.sin(a) * d + b.slip[0] * keep, Math.cos(a) * d + b.slip[1] * keep, h + b.slip[2] * keep];
      const x = her.x + b.far[0], y = her.y + b.far[1], z = her.z + b.far[2];
      if (b.px != null && dt > 0) {
        const vx = (x - b.px) / dt, vy = (y - b.py) / dt, v = Math.hypot(vx, vy);
        b.speed = v;
        const turn = v > 60 ? near(b.face, faceOf(vx, vy)) * Math.min(1, dt * 12) : 0;
        b.face += turn;
        b.bank += (clamp(turn / dt * .25, -.7, .7) * soft(b.left * 2) - b.bank) * Math.min(1, dt * 7);
        b.pitch += (clamp(Math.atan2((z - b.pz) / dt, Math.max(v, 120)) * .6, -.5, .3) * soft(b.left * 1.6) - b.pitch) * Math.min(1, dt * 6);
      } else {
        const e = .02, s2 = s - e, a2 = b.way + b.side * FEEL.arc * s2, d2 = FEEL.far * s2 ** 1.55;
        b.face = faceOf(-Math.sin(a2) * d2 - b.far[0], Math.cos(a2) * d2 - b.far[1]); b.bank = b.pitch = 0;
      }
      Object.assign(b, { x, y, z, px: x, py: y, pz: z });
      if (b.left < TOUCH) go(b, 'land', TOUCH - b.left, .12);
      else if (b.left < .85) go(b, 'glide', 0, .2);
      b.loose = soft(b.left / .32);
      if (b.left <= 0) { b.mode = 'down'; b.far = null; b.px = null; if (b.clip !== 'land') go(b, 'land', TOUCH, .05); }
    }
    if (b.mode !== 'back') b.px = null;
  }
  return { SEAT, SIZE, FLYING, FEEL, sitting, step, soft };
})();
if (typeof module !== 'undefined') module.exports = CrowBird;

if (typeof window !== 'undefined') (window.CrowFx ||= {}).bird = env => {
  const { SEAT, SIZE, FLYING, FEEL, sitting, step, soft } = CrowBird, BIRDS = new Map(), clampTo = k => k < 0 ? 0 : k > 1 ? 1 : k;
  let model = null, tries = 0;
  const load = () => {
    if (model || tries > 3) return;
    const n = ++tries;
    model = { soon: 1 };
    env.R.load(window.at('assets/held/crowbird.glb')).then(m => { model = m; }, e => { console.error('Could not open the crow', e); setTimeout(() => { if (tries === n) model = null; }, 4000); });
  };
  env.wipe.push(() => BIRDS.clear());

  const put = (b, items, her, more) => {
    const it = { model, x: b.x, y: b.y, z: b.z, face: b.face, scale: SIZE * (1 + (FLYING - 1) * soft(b.grow)), anim: { clip: b.clip, t: b.ct, from: b.from, k: b.k }, ink: env.INK, ...more };
    if (b.air && b.mode === 'off' || b.mode === 'back') { it.roll = b.pitch; if (b.bank) it.lean = [Math.cos(b.face + Math.PI), Math.sin(b.face + Math.PI), b.bank]; }
    if (!(b.mode === 'off' && b.air)) it.on = { it: her, ...SEAT, far: b.mode === 'back' ? b.far : null, loose: b.mode === 'back' ? b.loose : 0 };
    /* moves that end hold their last picture instead of starting over */
    const end = { off: .69, land: 1.14 }, hold = a => { if (a && end[a.clip]) a.t = Math.min(a.t, end[a.clip]); };
    hold(it.anim); if (it.anim.from) hold(it.anim.from = { ...it.anim.from });
    items.push(it);
    return it;
  };

  return {
    /* on the home screen it only sits there. her: the item she is drawn with */
    wait(her, items, t) {
      load();
      if (!model || model.soon) return;
      const b = BIRDS.get('home') || sitting(false);
      BIRDS.set('home', b);
      b.ct = t;
      put(b, items, her, { ink: her.ink });
    },
    tick(items, dt, o) {
      const here = new Set();
      for (const u of o.units) {
        if (u.kind !== 'champ' || u.key !== 'crow') continue;
        load();
        here.add(u.id);
        const s = env.ST.get(u.id), her = s && !u.dead && s.drawn && items.includes(s.drawn) ? s.drawn : null;
        let b = BIRDS.get(u.id);
        if (!b) BIRDS.set(u.id, b = sitting(u.dead || u.crC > 0));
        /* out of sight for a while: nobody saw what it did */
        if (b.lost > .4 && b.mode !== 'off') Object.assign(b, sitting(u.dead || u.crC > 0));
        b.lost = her || u.dead ? 0 : (b.lost || 0) + dt;
        /* where the seat is: from the last picture, moved on with her */
        if (her) {
          const p = s.tips && s.tips.perch;
          if (p && b.at) b.off = [p[0] - b.at[0], p[1] - b.at[1], p[2] - b.at[2]];
          b.at = [her.x, her.y, her.z || 0];
          const q = b.off || [0, 0, 190];
          b.her = { x: her.x + q[0], y: her.y + q[1], z: b.at[2] + q[2], face: her.face, sit: her.face + .5 };
        } else b.at = null;
        step(b, dt, her || (u.dead && b.her) ? b.her : null, u.crC || 0, !!u.dead);
        if (!model || model.soon || b.mode === 'gone') continue;
        if (b.mode === 'off' && b.air ? !o.sees(b.x, b.y) : !her || (b.mode === 'back' && !o.sees(b.x, b.y))) continue;
        const left = b.mode === 'off' && b.air ? FEEL.out - b.t : b.mode === 'back' ? b.all - b.left : 9, see = clampTo(left / FEEL.fade) * (b.mode !== 'off' && her && her.see != null ? her.see : 1);
        put(b, items, her, see < 1 ? { see, ink: see > .6 ? env.INK : null } : null);
      }
      /* it goes on flying away when she is out of sight herself */
      for (const [id, b] of BIRDS) {
        if (here.has(id) || id === 'home') continue;
        if (!(b.mode === 'off' && b.air)) { BIRDS.delete(id); continue; }
        step(b, dt, null, 9, false);
        if (b.mode === 'off' && model && !model.soon && o.sees(b.x, b.y)) put(b, items, null, { see: clampTo((FEEL.out - b.t) / FEEL.fade) });
      }
    },
    birds: BIRDS
  };
};
