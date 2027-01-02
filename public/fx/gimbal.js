'use strict';

/* Gimbal: his model in the match, lenses, muzzle, every shot and impact, and W.
   Drawing only. world.js makes this once and gives it env, what the files share: env.name is something that changes, or that is made later. The return at the end is what the others may use */
(window.Effects ||= {}).gimbal = env => {
  const { R, faceOf, RAD, state, unitOf, VX, pen, chest, PITCH } = env;

  const SV = window.GimbalRig;
  const SA = window.GimbalAnim;
  const svLens = {};
  const svBody = () => GimbalMetal.body(R, SV);
  const svLensOf = (n, eye, sel = -1, st = null, spec = null) => {
    const k = (spec ? spec.join(',') : n + '|' + sel + '|' + st) + '|' + (eye ? 1 : 0);
    return svLens[k] || (svLens[k] = R.model(GimbalMetal.glass(SV.lenses(n, eye, sel, st, spec))));
  };

  // little balls on his joints, for the switch Show joints in the Workshop. Built when it is turned on
  let joints = null;
  const jointBall = i => {
    joints ||= ['#ffffff', '#ff4fd8', '#4fff8a', '#ffe14f', '#4fc3ff', '#ff6a3d'].map(c =>
      R.model({ bones: { root: [null, 0, 0, 0] }, colors: { a: c }, parts: [{ s: 'ball', r: 7, n: 8, rings: 4, c: 'a' }] })
    );
    return joints[i];
  };

  const aimAt = t => {
    const [x, y] = env.POS ? env.POS(t) : [t.x, t.y];
    return [x, y, (t.z || 0) + (t.kind === 'champ' ? 95 : t.kind === 'building' ? 160 : 60)];
  };
  /* who he is fighting: your own Gimbal knows his order; anyone's Gimbal is fighting whatever his last shots went at, for a short while.
   Kept for effects: sa.tgt (now), sa.prev (the one before), sa.lockT (when he took this one), sa.lostT (when he last let one go) */
  function svTake(sa, t) {
    if (t !== sa.tgt) {
      if (sa.tgt) sa.prev = sa.tgt;
      sa.tgt = t;
      sa.lockT = env.NOW;
    }
    sa.tgtT = env.NOW;
  }

  function svTarget(u, sa) {
    const o = u.order;
    const ot = o && (o.k === 'attack' || o.k === 'amove') && o.t;
    const live = t => t && !t.dead && !t.gone && env.UNITS.has(t.id);
    if (live(ot)) {
      svTake(sa, ot);
      return ot;
    }
    // the rules say he is locked onto them: his head stays there while he drives
    if (u.lkG > 0 && live(u.lk)) {
      svTake(sa, u.lk);
      return u.lk;
    }
    if (
      live(sa.tgt) &&
      env.NOW - sa.tgtT < SA.ANIM.hold &&
      Math.hypot(sa.tgt.x - u.x, sa.tgt.y - u.y) < u.range + 500
    ) {
      return sa.tgt;
    }

    if (sa.tgt) {
      sa.prev = sa.tgt;
      sa.lostT = env.NOW;
    }
    sa.tgt = null;
    return null;
  }
  function stub(u, x, y, z, s, look, scale, items) {
    svTarOf();
    let act = null;
    const lit = u.gimbalLit != null ? u.gimbalLit : u.em || 0;
    const dt = s.svT == null ? 0 : env.NOW - s.svT;
    s.svT = env.NOW;
    let face = s.face;
    let pose;
    let r;
    let dbg = null;
    if (u.gimbalPose || !SA.ANIM.on) {
      const p = { ...SV.POSES[u.gimbalPose || (u.sen > 0 ? 'r' : 'idle')] };
      pose = SV.bones(p);
      r = SA.shrunk(SV.rig(p, x, y, z, s.face), x, y, z);
      if (s.sa) s.sa.reset = 1;
    } else {
      const sa = s.sa || (s.sa = SA.make(u.id));
      const t = svTarget(u, sa);
      const every = env.RATE && env.RATE(u) > 0 ? 1 / env.RATE(u) : null;
      act = svDraws(u, s, x, y) || svSwings(u, s) || svCalls(u, s, dt);
      /* R's last shot (new kit): the head turns to where it is aimed and stays there a moment after it left, whoever he was fighting */
      if (u.fin) s.finAt = { a: u.fin.a, t: env.NOW };
      const late = s.finAt ? env.NOW - s.finAt.t : 1;
      const last = late >= 0 && late < .25 ? s.finAt.a : null;
      const o = SA.step(
        sa,
        {
          act,
          x,
          y,
          z,
          face: s.face,
          tgt: last != null ? [x + Math.cos(last) * 500, y + Math.sin(last) * 500, 95] : t ? aimAt(t) : null,
          ext: t && last == null ? Cast.stretch(u, t) : 0,
          head: u.def.kit.pHead + u.r,
          edge: t && last == null ? u.range + u.r + t.r : 0,
          lit,
          every,
          sen: u.sen || (u.fin ? 1 : 0),
          t: env.NOW
        },
        dt
      );

      face = o.hd;
      pose = o.bones;
      r = o.rig;
      dbg = o.dbg;
    }

    // everything he makes from here to the end of stub is his: only his own metal hides it (Strips.SOLID)
    r = SA.leant(r, x, y, z, scale, look.squash, look.lean);
    scale *= SA.ANIM.size; // the places in r have it already
    const body = { ...look, model: svBody(), x, y, z, face, scale, ink: SV.INK, pose };
    items.push(body);
    s.own = { body, ring: r.ring, dir: r.dir };
    VX.by(s.own);

    // for effects: where each lens is and where it points, and the last shot's lens before the kick
    s.rig = r;
    r.hull = [x, y, face];
    r.lit = lit;
    r.next = (u.emA || 0) % Math.max(1, lit);
    r.fired = (s.sa && s.sa.fired) || null;

    // the red optic: lit while his head tracks an enemy
    const eye = !!(s.sa && s.sa.tgt && s.sa.tgt.team !== u.team && SA.ANIM.on && !u.gimbalPose);
    const L = svLensFx(u, s, r, lit);
    if (s.sa && !u.gimbalPose && SA.ANIM.on) svSpot(s, r, lit);
    svSmear(s, r, act);
    svLive(s, r, act, L);
    if (s.sa && SA.ANIM.on && !u.gimbalPose) svRBody(u, s, r, act, L, items, dt);
    if (act && act.k === 'w') {
      svWLens(L, act);
      svLaser(u, s, r, act, dt);
    }
    VX.by(null);
    items.push({
      model: svLensOf(Math.max(0, Math.min(6, lit)), eye, L.sel, L.st, L.spec),
      x: r.ring[0],
      y: r.ring[1],
      z: r.ring[2],
      face: r.yaw,
      roll: r.pitch,
      scale: scale * (r.grow || 1),
      squash: look.squash,
      lean: look.lean,
      pose: {}
    });
    if (SA.ANIM.debug) {
      const pts = [r.shoulder, r.elbow, r.wrist, r.muzzle, dbg && dbg.want, dbg && dbg.held];
      pts.forEach((p, i) => p && items.push({ model: jointBall(i), x: p[0], y: p[1], z: p[2], pose: {} }));
    }
  }
  /* Gimbal waiting on the home screen: nobody to fight, no effects. s keeps his motion, back come the things to draw */
  function svWait(s, x, y, face, dt, ink) {
    const sa = s.sa || (s.sa = SA.make(5));
    const o = SA.step(sa, { act: null, x, y, z: 0, face, tgt: null, ext: 0, lit: 6, every: null, sen: 0, t: env.NOW }, dt);
    const r = o.rig;
    return [
      { model: svBody(), x, y, z: 0, scale: SA.ANIM.size, face: o.hd, ink: ink ? SV.INK : null, pose: o.bones },
      { model: svLensOf(6, false), x: r.ring[0], y: r.ring[1], z: r.ring[2], face: r.yaw, roll: r.pitch, scale: SA.ANIM.size * (r.grow || 1), pose: {} }
    ];
  }
  /* Gimbal fired (the event gimbalshot): kick his arm, and remember the lens it left from so the bolt starts there.
     Lasers are moved to it at once */
  function svFire(u, e) {
    svLog('fire', e.ap, e.mode, e.emp ? 1 : 0);
    const s = state(u);
    s.spotT = env.NOW;
    const normal = e.mode === 'bolt' && !e.emp;
    const tid = e.t && e.t.id != null ? e.t.id : e.t;

    // Q's strong shot: every lens it used, where it is before the kick
    const qShot = e.mode === 'bolt' && e.emp;
    const n = Math.max(0, Math.min(6, e.used || 0));
    const R0 = s.rig && s.rig.ap && s.rig.ring ? s.rig : null;
    const qPend = f => {
      const L = n && R0 ? R0.ap.slice(0, n).map(a => [a.x, a.y, a.z]) : f ? [[f.x, f.y, f.z]] : [];
      const C = R0 ? R0.ring.slice() : f ? [f.x, f.y, f.z] : [e.x, e.y, 112];

      svPendQ.push({ by: u.id, t: env.NOW, L, C, n, spawn: { x: e.x, y: e.y } });
      if (s.pv) s.pv.qf = { t: env.NOW, n };
      s.qMuz = { t: env.NOW, n };
      svLog('qfire', n);
    };

    if (!s.sa || !SA.ANIM.on || u.gimbalPose) {
      if (qShot) qPend(null);
      if (normal) {
        s.fire = { i: e.ap || 0, t: env.NOW };
        svPend.push({ by: u.id, tid, t: env.NOW, f: null, spawn: { x: e.x, y: e.y } });
      }
      return;
    }

    const t = unitOf(e.t);
    if (t) svTake(s.sa, t);
    const f = SA.fire(s.sa, { ...e, laser: e.mode === 'laser', gain: e.emp ? 1.25 : 1.35 }, env.NOW);
    if (!f) return;

    if (qShot) qPend(f);
    // this shot's own lens, before the kick
    if (normal) {
      s.fire = { i: f.i, t: env.NOW };
      svPend.push({ by: u.id, tid, t: env.NOW, f: { x: f.x, y: f.y, z: f.z }, spawn: { x: e.x, y: e.y } });
    }
    if (e.mode === 'laser') svRShot(u, s, e, t);
  }
  /* ---------- W, Meltdown: the laser he draws over the street, and the tar it leaves. The rules own the strip (the zone gimbaltar): where it starts, which way, how wide, how fast it runs and how old it is.
   Everything here is worked out from that, so the head, the laser, the melting and the damage are always at the same spot. Numbers in Vfx.SV.W, the tar's look in tar.js ---------- */
  const svH = n => {
    n = Math.imul((n | 0) ^ 0x9e3779b9, 0x85ebca6b);
    n ^= n >>> 13;
    n = Math.imul(n, 0xc2b2ae35);
    n ^= n >>> 16;
    return (n >>> 0) / 4294967296;
  };

  let svTarFace = null;
  const svStrips = new WeakMap();
  const svBits = [];
  const svGlows = [];
  /* asked for as soon as a Gimbal is seen: its shader and the photos of the street are got ready in the background */
  const svTarOf = () => svTarFace || (svTarFace = window.Tar && window.Ground ? Tar.shared(Ground.of(R)) : null);
  const svAge = z => z.t + (env.AL || 0) * TICK;
  const svOwn = (z, u) => (z.own && z.own.id != null ? z.own.id : z.own) === u.id;
  /* a strip's shape on the street, worked out once. seed: from where it lies, so it keeps its outline for as long as it
     is there. stop: how far it got, if he was stopped */
  function svStrip(z) {
    let g = svStrips.get(z);
    if (!g) {
      const dx = z.x - z.fx;
      const dy = z.y - z.fy;
      const h = Math.hypot(dx, dy) || 1;
      svStrips.set(
        z,
        (g = {
          dx: dx / h,
          dy: dy / h,
          len: 2 * h,
          stop: 1e5,
          seed: 1 + Math.floor(svH(Math.round(z.fx) * 7919 + Math.round(z.fy) * 104729) * 96),
          fall: null
        })
      );
    }
    return g;
  }

  const svFront = z => {
    const g = svStrip(z);
    return Math.min(g.len, g.stop, svAge(z) * z.v);
  };
  /* the strip his laser is drawing right now, or nothing */
  function svLasing(u) {
    if (env.ZONES) {
      for (const z of env.ZONES) {
        if (z.k === 'gimbaltar' && !z.done && svOwn(z, u)) {
          const g = svStrip(z);
          if (svAge(z) * z.v < Math.min(g.len, g.stop)) return z;
        }
      }
    }
    return null;
  }

  function svTar(z) {
    const f = svTarOf();
    if (!f) return;
    const g = svStrip(z);
    const a = svAge(z);
    const c = g.fall;

    f.strip({
      x: z.fx,
      y: z.fy,
      dx: g.dx,
      dy: g.dy,
      len: g.len,
      wide: z.half * 2,
      age: a,
      seed: g.seed,
      speed: z.v,
      left: Math.max(0, z.d - a),
      stop: g.stop,
      ...(c ? { cx: c.x, cy: c.y, ca: a - c.t } : null)
    });
  }
  /* Recall and Teleport: he puts his arm up like an antenna and looks for the way home */
  function svCalls(u, s, dt) {
    const left = env.channeling(u);
    if (left == null) {
      s.call = null;
      return null;
    }
    if (!s.call) s.call = { id: 'c' + (s.calls = (s.calls || 0) + 1), t: 0, face: s.face };
    s.call.t += dt;
    return { k: 'c', id: s.call.id, hz: 4.5, t: s.call.t, left, face: s.call.face };
  }

  /* what he is doing with the arm, for GimbalAnim.step: c, where the laser meets the street. While it winds up that is
     where it will touch down */
  function svDraws(u, s, x, y) {
    const up = u.wUp;
    const z = up ? null : svLasing(u);
    const on = !!(up || z);
    if (on && !s.wOn) s.wId = (s.wId || 0) + 1;

    // it shuts off at once: a kick, and the last of its light
    if (s.wOn && !on && s.wZ) {
      if (s.sa) SA.release(s.sa, env.NOW);
      svGlows.push({
        t: env.NOW,
        life: Vfx.SV.W.after + .12,
        x: s.wC[0],
        y: s.wC[1],
        z: 40,
        r: 300,
        c: '#ff6a1c',
        p: 1.6
      });
      svLog('wend');
    }

    s.wOn = on;
    s.wZ = z;
    if (!on) return null;
    const id = 'w' + s.wId;

    if (up) {
      const dx = up.x - x;
      const dy = up.y - y;
      const h = Math.hypot(dx, dy) || 1;
      const near = Cast.LIST.gimbal.look.near;
      const f = 1 / Math.max(.1, up.d);
      const A = SA.ANIM;
      return {
        k: 'w',
        id,
        hz: { yaw: 1.15 * f, sh: A.wSh * f, el: A.wEl * f, wr: 1.5 * f, up: f, fo: f },
        out: { yaw: 3.4, sh: 3, el: 3.6, wr: 4.2, up: 4, fo: 4 },
        c: (s.wC = [x + (dx / h) * near, y + (dy / h) * near, 0]),
        fire: 0,
        t: 0,
        up: Math.min(1, (up.t + (env.AL || 0) * TICK) / up.d)
      };
    }

    const g = svStrip(z);
    const f = svFront(z);
    return {
      k: 'w',
      id,
      hz: 1.15 / .15,
      c: (s.wC = [z.fx + g.dx * f, z.fy + g.dy * f, 0]),
      fire: 1,
      t: svAge(z),
      up: 1,
      z
    };
  }
  /* the lenses charge one after the other, then all burn */
  const svWLens = (L, act) => {
    const k = act.up;
    L.sel = -1;
    L.spec = [0, 1, 2, 3, 4, 5].map(i => (act.fire || k > .85 ? 'w3' : k > .3 + i * .08 ? 'w2' : 'w1'));
  };
  /* under a house, or outside the map */
  const svBuried = (x, y) => {
    const n = env.NAV;
    if (!n) return false;
    const i = Math.floor((x - n.ox) / n.D);
    const j = Math.floor((y - n.oy) / n.D);
    return i < 0 || j < 0 || i >= n.W || j >= n.H || !(n.clr[j * n.W + i] > 0);
  };
  /* the laser itself, from the lenses to the street */
  function svLaser(u, s, r, act, dt) {
    const M = r.ring;
    const d = r.dir;
    const C = act.c;
    const see = svSee(d);
    if (!act.fire) {
      const k = act.up * act.up;
      VX.gimbal('halo', {
        x: M[0] + d[0] * 5,
        y: M[1] + d[1] * 5,
        z: M[2] + d[2] * 5,
        dx: d[0],
        dy: d[1],
        dz: d[2],
        bright: k * (.4 + .6 * see),
        k: k * k * .35,
        pal: 'w'
      });
      env.light({ x: M[0], y: M[1], z: M[2], r: 210, color: '#ff9a3c', power: 1.7 * k });
      return;
    }
    /* it goes through houses: seen up to the wall it burns into, and again on the street behind it */
    let E = [C[0], C[1], C[2] + 4];
    let wall = false;
    const inside = svBuried(C[0], C[1]);
    for (let i = 1; i < 40; i++) {
      const k = i / 40;
      const x = M[0] + (C[0] - M[0]) * k;
      const y = M[1] + (C[1] - M[1]) * k;
      if (svBuried(x, y)) {
        E = [x, y, M[2] + (4 - M[2]) * k];
        wall = true;
        break;
      }
    }

    svBurn(u, s, r, act, dt, E, wall, inside);
  }
  /* the beam, the spot where it bites, what flies out of it, and its light on him and on the street (fx/gimbal-heat.js) */
  function svBurn(u, s, r, act, dt, E, wall, inside) {
    const X = Vfx.SV.W;
    const H = window.GimbalHeat;
    const M = r.ring;
    const d = r.dir;
    const C = act.c;
    const g = svStrip(act.z);
    const t = act.t;
    const D = [E[0] - M[0], E[1] - M[1], E[2] - M[2]];
    const L = Math.hypot(...D) || 1;
    const ig = Math.max(0, 1 - t / X.igniteT);
    const P = X.power;
    const fl = .9 + .1 * Math.sin(t * 147);
    const seed = 1 + (s.wId % 40);
    VX.drawing(
      H.beam,
      M,
      M.map((v, i) => v + (D[i] / L) * H.LONG),
      'b',
      H.beamSheet,
      { uT: t, uL: L, uSeed: seed, uStart: ig, uPower: P },
      .8
    );

    const bite = (x, y, z) => {
      svBy(s);
      VX.drawing(
        H.bite,
        [x - g.dx * H.HALF, y - g.dy * H.HALF, z],
        [x + g.dx * H.HALF, y + g.dy * H.HALF, z],
        'c',
        H.biteSheet,
        { uT: t, uSeed: seed, uStart: ig, uPower: P },
        .8
      );
      VX.by(s.own);
    };

    if (wall || inside) {
      bite(E[0], E[1], E[2]);
      env.light({ x: E[0], y: E[1], z: E[2], r: 260, color: '#ff8a2c', power: 1.8 * P });
    }
    if (!inside) bite(C[0], C[1], 12);
    env.light({
      x: M[0] + d[0] * 20,
      y: M[1] + d[1] * 20,
      z: M[2] + 30,
      r: 230,
      color: '#ffa24a',
      power: 1.5 * fl * P
    });
    if (inside) return;

    s.wSp = (s.wSp || 0) + dt * X.sparks * 1.5 * (1 + 3 * ig);
    while (s.wSp >= 1) {
      s.wSp--;
      const a = (Math.random() - .5) * 2.4;
      const c = Math.cos(a);
      const n = Math.sin(a);
      const v = X.sparkV[0] + Math.random() * (X.sparkV[1] - X.sparkV[0]) * 1.15;
      svBits.push({
        s0: s,
        x: C[0],
        y: C[1],
        z: 10,
        vx: (g.dx * c - g.dy * n) * v,
        vy: (g.dy * c + g.dx * n) * v,
        vz: 60 + Math.random() * Math.random() * 620,
        t: 0,
        life: X.sparkLife[0] + Math.random() * (X.sparkLife[1] - X.sparkLife[0]) * 1.3,
        s: .6 + Math.random() * .8,
        pal: 'w'
      });
    }
    /* gobs of melted street, pushed out to both sides of the cut. Some still glow */
    s.wGob = (s.wGob || 0) + dt * 60;
    while (s.wGob >= 1) {
      s.wGob--;
      const side = Math.random() < .5 ? 1 : -1;
      const v = 130 + Math.random() * 260;
      const f = 60 + Math.random() * 220;
      svChunks.push({
        x: C[0] - g.dy * side * 14,
        y: C[1] + g.dx * side * 14,
        z: 12,
        vx: -g.dy * side * v + g.dx * f,
        vy: g.dx * side * v + g.dy * f,
        vz: 160 + Math.random() * 300,
        g: 1500,
        t: 0,
        life: .3 + Math.random() * .22,
        s: 4 + Math.random() * 7,
        a: Math.random() * 6,
        w: (Math.random() - .5) * 16,
        c: EMBER[Math.floor(Math.random() * 5)],
        long: 1
      });
    }

    s.wVa = (s.wVa || 0) + dt * X.vapour;
    while (s.wVa >= 1) {
      s.wVa--;
      env.puff(
        env.SMOKE,
        C[0] - g.dx * 30 + (Math.random() - .5) * 60,
        C[1] - g.dy * 30 + (Math.random() - .5) * 60,
        14,
        {
          vx: (Math.random() - .5) * 40,
          vy: (Math.random() - .5) * 40,
          vz: 70 + Math.random() * 40,
          a: .35,
          b: 1.1,
          life: .5
        }
      );
    }
    const [lr, lp] = X.light;
    env.light({
      x: C[0],
      y: C[1],
      z: 55,
      r: lr * (1 + .3 * ig),
      color: '#ff7a24',
      power: lp * fl * (1 + .35 * ig) * P
    });
  }
  /* an enemy the laser went through: the white hot point and fragments of his other hits, a little bigger, thrown the
     way it ran */
  function svWHurt(u, e) {
    const t = unitOf(e.t);
    if (!t) return;
    const [x, y] = env.POS ? env.POS(t) : [t.x, t.y];
    const z = svLasing(u);
    const g = z && svStrip(z);
    const d = g ? [g.dx, g.dy, 0] : [u.fx, u.fy, 0];
    svHits.push({
      s0: state(u),
      P: [x, y, chest(t) * .6],
      d,
      t: env.NOW,
      sc: 1.25,
      T: Vfx.SV.hitTime,
      sh: svFrags(4, 1.2),
      pal: 'w'
    });
  }

  function svW(u, name, e) {
    const s = state(u);
    svLog(name);
    if (name === 'gimbalehit') {
      if (e.t && e.lx != null && unitOf(e.t) && unitOf(e.t).kind === 'champ') svFly.set(unitOf(e.t), { u, x: e.lx, y: e.ly, t: env.NOW });
      return svPaddleHit(u, e);
    }
    if (name === 'gimbalcatch') {
      svFly.delete(unitOf(e.t)); // the tar stopped them on the way
      return svCatch(u, e);
    }
    if (name === 'gimballast') return svLastShot(u, e);
    if (name === 'gimbalpierce') return svRPierce(u, e);
    if (name === 'gimbalwhit') return svWHurt(u, e);

    if (name === 'gimbalwstop' && env.ZONES) {
      for (const z of env.ZONES) {
        if (z.k === 'gimbaltar' && svOwn(z, u) && Math.hypot(z.fx - e.x, z.fy - e.y) < 40) {
          svStrip(z).stop = e.n;
          z.d = Math.min(z.d, e.d);
        }
      }
    }
  }
  /* what has left him still goes behind his own metal, see VX.by: s is his state. Impacts too: one behind his head
     would look like a flash on it. Only E's belongs to nobody, his head is what hits there */
  const svBy = s => VX.by(s && s.own, { reach: 30 });
  const svStateOf = id => {
    const u = unitOf(id);
    return u && u.key ? state(u) : null;
  };
  /* sparks in the air and lights going out, every picture */
  function svWAfter() {
    const dt = env.FDT || 0;
    for (let i = svBits.length - 1; i >= 0; i--) {
      const q = svBits[i];
      q.t += dt;
      if (q.t >= q.life) {
        svBits[i] = svBits[svBits.length - 1];
        svBits.pop();
        continue;
      }
      q.vz -= 1500 * dt;
      q.x += q.vx * dt;
      q.y += q.vy * dt;
      q.z += q.vz * dt;
      if (q.z < 6) {
        q.z = 6;
        q.vz *= -.35;
      }
      const k = q.t / q.life;

      svBy(q.s0);
      VX.gimbal('shard', {
        pal: q.pal,
        x: q.x,
        y: q.y,
        z: q.z,
        dx: q.vx,
        dy: q.vy,
        dz: q.vz,
        k: k * .8,
        len: Vfx.SV.W.sparkLen * q.s * (1 - .5 * k),
        wide: 5 * q.s * (1 - k),
        bright: 1.3
      });
    }

    for (let i = svGlows.length - 1; i >= 0; i--) {
      const q = svGlows[i];
      const k = (env.NOW - q.t) / q.life;
      if (k >= 1) {
        svGlows.splice(i, 1);
        continue;
      }
      env.light({ x: q.x, y: q.y, z: q.z, r: q.r, color: q.c, power: q.p * (1 - k) * (1 - k) });
    }
  }
  /* ---------- E, the paddle. The swing runs on one clock from the moment the key counts: wind up, then the swing, both
     as long as the rules say. The turn is the rules' own (Cast.swing) ---------- */
  function svSwings(u, s) {
    const U = u.eUp;
    const S = u.sweep;
    const on = U || S;
    const K = u.def.kit;
    if (!on) {
      s.eT = null;
      return null;
    }

    // somebody else's comes in steps over the line: its own clock, pulled toward theirs
    const neo = K.kitNew === 2;
    const W = neo ? K.neWind : K.eWind;
    const at = (U ? U.t : W + S.t) + (env.AL || 0) * TICK;
    if (s.eT == null || at < s.eT - .1) {
      s.eT = at;
      s.eId = (s.eId || 0) + 1;
    } else {
      const n = s.eT + (env.FDT || 0);
      const d = at - n;
      s.eT = Math.abs(d) > .03 ? at : n + d * .5;
    }

    const A = neo ? K.neTime : K.eTime;
    const R = neo ? .14 : K.eRec || .15;
    const hz = 1.15 / W;
    const o = 1 / R;
    return {
      k: 'e',
      id: 'e' + s.eId,
      g: faceOf(Math.cos(on.a0), Math.sin(on.a0)),
      s: on.dir,
      half: ((neo ? K.neArc : K.eArc) * RAD) / 2,
      quick: neo,
      reach: neo ? K.neReach : K.eReach,
      W,
      A,
      t: Math.min(W + A, s.eT),
      hz: { yaw: hz, sh: hz * 1.5, el: hz * 1.5, wr: hz * 1.5, up: hz, fo: hz },
      out: { yaw: .42 * o, sh: .55 * o, el: .5 * o, wr: .6 * o, up: .6 * o, fo: .6 * o }
    };
  }
  /* what is drawn as loose flat triangles, all in one go: the smear behind the head and the pieces that fly off */
  const svTris = R.shards(900);
  const svChunks = [];
  let svTriOn = false;
  const svCol = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
  const SMEAR = ['#fff6dc', '#ffc65c', '#c9822a'].map(svCol);
  const IRON = ['#e9a83c', '#efe2c6', '#47484f', '#2a2b31', '#fff6dc'].map(svCol);
  /* you must see when the head can hurt. While he winds up the lenses go dark and the head is drawn in. The moment it
     goes live it glows warm, only as much as leaves the metal its colours, for exactly as long as the rules can hit
     with it. Then it is dead: dark, slack, and coming back */
  function svLive(s, r, act, L) {
    const e = act && act.k === 'e' ? act : null;
    const all = v => {
      L.sel = -1;
      L.spec = [v, v, v, v, v, v];
    };
    if (e && e.t < e.W) {
      s.eOn = 0;
      return all(e.t < .04 ? 'dim' : 'off');
    }

    if (!e || e.t >= e.W + e.A) {
      if (s.eOn) {
        s.eOn = 0;
        s.eOff = env.NOW;
      }
      if (s.eOff != null && env.NOW - s.eOff < .16) all(env.NOW - s.eOff < .05 ? 'mid' : 'off');
      return;
    }

    const q = r.wrist;
    const m = r.muzzle;
    const k = .55;
    const H = [q[0] + (m[0] - q[0]) * k, q[1] + (m[1] - q[1]) * k, q[2] + (m[2] - q[2]) * k];
    const a = e.t - e.W;
    const pop = Math.max(0, 1 - a / .05);
    if (!s.eOn) {
      s.eOn = 1;
      svLog('elive');
    }
    s.eOff = null;
    all('hot');

    VX.by(s.own, { soft: 1, over: 1e6 }); // here the metal itself glows, so all of the wide glow lies on it
    VX.gimbal('halo', {
      pal: 'e',
      x: H[0],
      y: H[1],
      z: H[2],
      dx: r.dir[0],
      dy: r.dir[1],
      dz: r.dir[2],
      ring: 40 * SA.ANIM.size,
      len: 440,
      wide: 440,
      bright: .13,
      k: .01 + .05 * pop
    });
    VX.by(s.own);
    env.light({
      x: m[0] + r.dir[0] * 30,
      y: m[1] + r.dir[1] * 30,
      z: m[2] - 10,
      r: 190,
      color: '#ffb050',
      power: .45 + .4 * pop
    });
  }
  /* a short tapered smear along the way the head really went in the last moments, thick at the head and thin behind it.
     Its outer edge is 6 past the front of the head, which is where the rules' reach ends. Only while it is fast */
  function svSmear(s, r, act) {
    const H = s.eH || (s.eH = []);
    const sw = act && act.k === 'e' && act.t >= act.W && act.t < act.W + act.A;
    if (sw || H.length) {
      const q = r.wrist;
      const m = r.muzzle;
      const k = .5;
      H.push({
        t: env.NOW,
        on: sw,
        p: [q[0] + (m[0] - q[0]) * k, q[1] + (m[1] - q[1]) * k, q[2] + (m[2] - q[2]) * k],
        d: r.dir,
        o: r.shoulder
      });
      while (H.length && env.NOW - H[0].t > .1) H.shift();
      if (!H.some(h => h.on)) H.length = 0;
    }

    // between two pictures the head turns up to 20 degrees: filled in round his shoulder, so the smear is a curve
    if (H.length < 2) return;
    svTriOn = true;
    const last0 = H[H.length - 1];
    const full = [H[0]];

    for (let i = 1; i < H.length; i++) {
      const a = H[i - 1];
      const b = H[i];
      const ax = a.p[0] - a.o[0];
      const ay = a.p[1] - a.o[1];
      const bx = b.p[0] - b.o[0];
      const by = b.p[1] - b.o[1];
      const ra = Math.hypot(ax, ay);
      const rb = Math.hypot(bx, by);
      const g0 = Math.atan2(ay, ax);
      const dg = SA.wrapA(Math.atan2(by, bx) - g0);
      const n = Math.max(1, Math.ceil(Math.abs(dg) / .07));
      for (let j = 1; j <= n; j++) {
        const f = j / n;
        const g = g0 + dg * f;
        const rr = ra + (rb - ra) * f;
        full.push({
          t: a.t + (b.t - a.t) * f,
          p: [
            a.o[0] + (b.o[0] - a.o[0]) * f + Math.cos(g) * rr,
            a.o[1] + (b.o[1] - a.o[1]) * f + Math.sin(g) * rr,
            a.p[2] + (b.p[2] - a.p[2]) * f
          ],
          d: [Math.cos(g), Math.sin(g), 0]
        });
      }
    }
    /* it ends behind the head, not in it: the newest bit would lie over his own metal */
    const at = last0.p;
    const clear = 44 * SA.ANIM.size * (r.grow || 1);
    while (
      full.length > 1 &&
      Math.hypot(full[full.length - 1].p[0] - at[0], full[full.length - 1].p[1] - at[1]) < clear
    ) {
      full.pop();
    }
    if (full.length > 1) svArc(full, last0);
  }
  function svArc(H, last0) {
    const last = H[H.length - 1];
    const n = H.length - 1;
    const life = .1;
    const edge = (h, w, side) => [
      h.p[0] + h.d[0] * w * SA.ANIM.size * side,
      h.p[1] + h.d[1] * w * SA.ANIM.size * side,
      h.p[2] + h.d[2] * w * SA.ANIM.size * side - 6
    ];
    for (const [w, c, up, part] of [
      [50, SMEAR[1], 0, 1],
      [36, SMEAR[0], 3, .8]
    ]) {
      for (let i = 0; i < n; i++) {
        const a = H[i];
        const b = H[i + 1];
        const ka = Math.max(0, 1 - (last.t - a.t) / (life * part));
        const kb = Math.max(0, 1 - (last.t - b.t) / (life * part));
        if (kb <= 0 || Math.hypot(b.p[0] - a.p[0], b.p[1] - a.p[1]) < 1) continue;

        const A = edge(a, w * ka ** 1.4, 1);
        const B = edge(a, w * ka ** 1.4, -1);
        const C = edge(b, w * kb ** 1.4, 1);
        const D = edge(b, w * kb ** 1.4, -1);
        for (const q of [A, B, C, D]) q[2] += up;
        svTris.tri(A, B, C, c);
        svTris.tri(B, D, C, c);
      }
    }
  }
  /* the head hit somebody (gimbalehit). dx, dy: the way they fly */
  function svPaddleHit(u, e) {
    const s = state(u);
    const t = unitOf(e.t);
    const [x, y] = t && env.POS ? env.POS(t) : [e.x, e.y];
    const ux = u.x - x;
    const uy = u.y - y;
    const l = Math.hypot(ux, uy) || 1;
    const rr = ((t && t.r) || 30) * .45;
    const z = Math.min(95, (t && t.kind ? chest(t) : 90) * .85);
    const P = [x + (ux / l) * rr * .4 - e.dx * rr, y + (uy / l) * rr * .4 - e.dy * rr, z];
    svLog('ehit');

    if (s.sa) SA.bump(s.sa, e.dx, e.dy);
    svHits.push({ P, d: [e.dx, e.dy, .12], t: env.NOW, sc: 1.75, T: .17, sh: [], pal: 'e' });
    svGlows.push({ t: env.NOW, life: .13, x: P[0], y: P[1], z: 45, r: 210, c: '#ffb050', p: 1.5 });

    const n = 9;
    const a0 = Math.atan2(e.dy, e.dx);
    for (let i = 0; i < n; i++) {
      const a = a0 + (Math.random() - .5) * 1.7;
      const v = 260 + Math.random() * 520;
      svChunks.push({
        x: P[0],
        y: P[1],
        z: z + Math.random() * 20,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v,
        vz: 120 + Math.random() * 330,
        g: 1500,
        t: 0,
        life: .34 + Math.random() * .22,
        s: 4 + Math.random() * 8,
        a: Math.random() * 6,
        w: (Math.random() - .5) * 34,
        c: IRON[i % IRON.length]
      });
    }
  }
  /* somebody got stuck in the tar (gimbalcatch): it splashes up the way they came flying, low and to the sides, a wave
     runs through the surface (tar.js) and it sparks once. Under and around them, never over them */
  const GOO = ['#0b0d14', '#1a2030', '#6f8cb4'].map(svCol);
  const EMBER = ['#ffb030', '#ff7a10', '#d63204', '#1a0d0a', '#0d0b0d'].map(svCol);
  function svCatch(u, e) {
    svLog('catch');
    let z = null,
      g = null;
    if (env.ZONES) {
      for (const q of env.ZONES) {
        if (q.k === 'gimbaltar' && !q.done && svOwn(q, u)) {
          const s = svStrip(q);
          const a = (e.x - q.fx) * s.dx + (e.y - q.fy) * s.dy;
          const b = (e.y - q.fy) * s.dx - (e.x - q.fx) * s.dy;
          if (a > -60 && a < s.len + 60 && Math.abs(b) < q.half + 60) {
            z = q;
            g = s;
            g.fall = { x: a, y: b, t: svAge(q) };
          }
        }
      }
    }

    const a0 = Math.atan2(e.dy, e.dx);
    for (let i = 0; i < 26; i++) {
      const side = i % 3 === 2 ? (Math.random() - .5) * 6.2 : (Math.random() - .5) * 1.5;
      const a = a0 + side;
      const v = (i % 3 === 2 ? 90 : 190) + Math.random() * 330;
      svChunks.push({
        x: e.x + Math.cos(a) * 34,
        y: e.y + Math.sin(a) * 34,
        z: 12,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v,
        vz: 190 + Math.random() * 330,
        g: 1450,
        t: 0,
        life: .36 + Math.random() * .2,
        s: 6 + Math.random() * 11,
        a: Math.random() * 6,
        w: (Math.random() - .5) * 12,
        c: i % 5 === 0 ? EMBER[1 + (i % 2)] : GOO[i % 4 === 0 ? 2 : i % 2],
        long: 1
      });
    }

    svGlows.push({ t: env.NOW, life: .2, x: e.x, y: e.y, z: 45, r: 260, c: '#ff7a24', p: 2.6 });
  }
  /* chunky pieces, tumbling: a flat top and a darker side. They shrink away at the end */
  function svPieces() {
    const dt = env.FDT || 0;
    for (const q of env.fly(svChunks, dt, { drag: 1.6, floor: 4 })) {
      svTriOn = true;
      const k = q.t / q.life;
      const s = q.s * Math.min(1, (1 - k) * 3);
      const a = q.a + q.w * q.t;
      const c = Math.cos(a) * s;
      const n = Math.sin(a) * s;
      const h = s * .9;
      const P = [
        [q.x + c, q.y + n, q.z],
        [q.x - n, q.y + c, q.z + h * .5],
        [q.x - c, q.y - n, q.z + h],
        [q.x + n, q.y - c, q.z + h * .5]
      ];
      const D = [q.x, q.y, q.z - h * .8];
      const dk = q.dk || (q.dk = q.c.map(v => v * .55));
      const T = q.long ? [q.vx * .022, q.vy * .022, q.vz * .022] : null;

      if (T) for (let i = 0; i < 3; i++) P[2][i] -= T[i] * .9;

      svTris.tri(P[0], P[1], P[2], q.c);
      svTris.tri(P[0], P[2], P[3], q.c);
      svTris.tri(P[0], P[3], D, dk);
      svTris.tri(P[0], D, P[1], dk);
    }

    for (let i = svChunks.length - 1; i >= 0; i--) {
      if (svChunks[i].t >= svChunks[i].life) {
        svChunks[i] = svChunks[svChunks.length - 1];
        svChunks.pop();
      }
    }
  }
  /* one draw for all of them, and none when there is nothing */
  function svTrisTo(items) {
    svPieces();
    svTris.end();
    if (svTriOn) items.push({ model: svTris.model });
    svTriOn = false;
    svTris.begin();
  }
  /* ---------- R, Convergence. The rules say when a laser leaves, along which line, how far and how wide it hits. Nothing here decides anything ----------
   A shot's line is fixed when it leaves. It starts at the muzzle, which is above and in front of the rules' line, and goes straight to that line's end, lower and lower, through the target's body.
   Close up he looks down steeply: then it goes into the target first and on from there, low over the street, so it still covers everyone the rules hit */
  const svRs = [];
  const svInner = {};
  const RP = () => Vfx.SV.R;
  const svInnerOf = lv =>
    svInner[lv] || (svInner[lv] = R.model(SV.inner(RP().inner[lv], RP().inner[Math.min(2, lv + 1)])));
  function svRShot(u, s, e, t) {
    const r = s.rig;
    if (!r || !r.ring) return;
    const M = r.ring.map((v, i) => v + r.dir[i] * 4);
    const [tx, ty] = t && env.POS ? env.POS(t) : [u.x + e.dx * e.r, u.y + e.dy * e.r];
    const z = (t && t.kind ? chest(t) : 90) * .7;

    const E = [e.x + e.dx * e.n, e.y + e.dy * e.n];
    const hd = Math.hypot(tx - M[0], ty - M[1]);
    const ahead = (tx - M[0]) * e.dx + (ty - M[1]) * e.dy;
    const rest = Math.hypot(E[0] - M[0], E[1] - M[1]);
    const f = Math.max(.02, ahead / rest);
    const steep = ahead < 70 || (M[2] - z) / Math.max(1, hd) > .85;
    // straight: aimed so that it passes through the target's body on its way
    const T = steep ? [tx, ty, z] : null;
    const end = steep ? [E[0], E[1], 34] : [E[0], E[1], Math.max(24, M[2] + (z - M[2]) / f)];

    const q = {
      t: env.NOW,
      id: u.id,
      s,
      M,
      d: r.dir.slice(),
      T,
      E: end,
      P: [tx, ty, z],
      emp: !!e.emp || !!e.six,
      n: Math.min(6, e.six ? e.lit : e.used || 0),
      seed: 1 + ((s.rNth = (s.rNth || 0) + 1) % 60),
      half: e.wide /* half the width that hurts, as the rules sent it */,
      hits: []
    };
    svRs.push(q);
    s.rShot = q;
    s.rIg = 0;
    svLog('rshot', 'S', q.emp ? q.n : -1);

    if (!q.T && Math.abs((tx - M[0]) * (E[1] - M[1]) - (ty - M[1]) * (E[0] - M[0])) / rest > e.wide + 20) {
      q.T = [tx, ty, z];
    }
    /* the head is still turning: into the target first, then along the rules' line */
    svLast = q;
    if (u.id === GimbalShot.SEEN.id) {
      GimbalShot.SEEN.shot = { t: q.t, x: e.x, y: e.y, dx: e.dx, dy: e.dy, n: e.n, half: e.wide };
    }

    if (q.emp && s.sa) SA.bump(s.sa, -e.dx, -e.dy, 2.4);
    if (e.t != null) svStruck(q, e.t, t, tx, ty, e.dx, e.dy, 1);
  }
  /* the last shot of the new R: the same drawing, as wide as it hurts. Whoever it hits comes as gimbalpierce */
  function svLastShot(u, e) {
    const s = state(u);
    const n = 6; // always his biggest, however many emitters are lit
    if (s.sa && SA.ANIM.on && !u.gimbalPose) SA.fire(s.sa, { ...e, emp: 1, used: n, laser: true, gain: 1.6 }, env.NOW);
    svRShot(u, s, { ...e, emp: 1, used: n, t: null }, null);
    if (s.sa) SA.bump(s.sa, -e.dx, -e.dy, 3);
  }
  /* somebody else on the line (gimbalpierce): the rules hit them, a smaller impact where they stand */
  function svRPierce(u, e) {
    const t = unitOf(e.t);
    const [x, y] = t && env.POS ? env.POS(t) : [e.x, e.y];
    const q = state(u).rShot;
    if (q) svStruck(q, e.t, t, x, y, e.dx, e.dy, .8);
  }
  function svRAfter() {
    if (Timeline.hold != null && svLast && !svRs.includes(svLast)) svRs.push(svLast);
    for (let i = svRs.length - 1; i >= 0; i--) {
      const q = svRs[i];
      const last = q.s.rShot === q;
      VX.by(q.s.own);

      if (svShot(q, env.NOW - q.t, last || (q === svLast && Timeline.hold != null))) continue;
      if (last) q.s.rShot = null;
      if (q !== svLast) q.s = null;
      svRs[i] = svRs[svRs.length - 1];
      svRs.pop();
    }
  }
  /* R's shots (fx/gimbal-shot.js). The beam stays where it was fired, the muzzle's light stays in the muzzle as it kicks back.
   The first picture of a shot is always its strongest moment, however slowly the game runs */
  let svLast = null; // the last shot, so the Workshop can hold any moment of it
  /* somebody it went through, once each: the rules name everyone they hit, the target first */
  function svStruck(q, ref, t, x, y, dx, dy, big) {
    const id = ref && ref.id != null ? ref.id : ref;
    if (q.hits.some(h => h.id === id)) return;
    const r = (t && t.r) || 30;
    svLog('struck', id);
    q.hits.push({
      id,
      P: [x, y, Math.min(70, (t && t.kind ? chest(t) : 80) * .62)],
      dx,
      dy,
      r: r * .8,
      size: (q.emp ? 1.55 : 1) * big,
      seed: q.seed + q.hits.length * 7.3
    });
  }
  /* every hit at its own age: the same clock as the shot, so the kick, the flash and the hit are one moment */
  function svHitDraw(q, a) {
    const H = GimbalShot;
    const C = RP();
    const slow = q.emp ? .8 : 1;
    const T = a * slow;
    if (T >= H.HITLIFE) return false;
    const on = H.HITTIME.read(T);

    for (const h of q.hits) {
      const f = n => [h.P[0] + h.dx * n * h.size, h.P[1] + h.dy * n * h.size, h.P[2]];
      VX.drawing(
        H.hit,
        f(-H.HB),
        f(H.HF),
        'h',
        H.buildHit,
        { uAge: T, uSeed: h.seed, uR: h.r, uSize: h.size, ...on },
        .5
      );
      const k = Math.max(0, 1 - T / .075) ** 1.5;
      if (k > .02) {
        env.light({
          x: h.P[0] + h.dx * 34,
          y: h.P[1] + h.dy * 34,
          z: 62,
          r: 175 * h.size,
          color: C.light,
          power: 2.1 * k
        });
      }
    }
    return true;
  }
  function svShot(q, a, last) {
    const H = GimbalShot;
    const now = q.s && q.s.rig;
    const C = RP();
    const len = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const pace = q.emp ? H.PACE : 1;
    if (!q.drawn) {
      q.drawn = 1;
      a = Math.min(a, .008);
      q.M0 = q.M.slice();
    }
    if (Timeline.hold != null && q === svLast) a = Timeline.hold;

    svBy(q.s);
    const hits = svHitDraw(q, a);
    VX.by(q.s && q.s.own);
    a *= pace;
    if (!last || a >= H.LIFE) return hits;

    const M = now && now.ring ? now.ring.map((v, i) => v + now.dir[i] * 4) : q.M;
    const legs = q.T ? [[q.M0, q.T], [q.T, q.E]] : [[q.M0, q.E]];
    const all = legs.reduce((n, l) => n + len(...l), 0);
    const k = GimbalShot.light(a);
    let off = 0;
    // from the muzzle as it is now to the same end, the picture itself stays put
    legs.forEach(([A, B], i) => {
      const L = Math.round(len(A, B));
      const P = i ? A : M;
      const big = Math.sqrt(Math.max(1, q.half / 15));
      const l = len(P, B);
      const D = [0, 1, 2].map(j => (B[j] - P[j]) / l);
      const O = B.map((v, j) => v - D[j] * L);
      const toward = Math.abs(-D[1] * Math.cos(PITCH) + D[2] * Math.sin(PITCH));
      VX.drawing(
        H.art,
        O,
        B,
        [q.half, i].join(),
        (T, n) => H.build(T, n, q.half, !i, big),
        {
          ...H.TIME.read(a),
          uBig: big,
          uPower: q.emp ? 1 : 0,
          uStrands: q.emp ? Math.max(2, q.n) : 0,
          uAge: a,
          uSeed: q.seed,
          uLen: L,
          uOff: off,
          uAll: all,
          uFrom: i ? -99 : L - l,
          uHalf: q.half,
          uLight: k,
          uTilt: Math.max(.3, Math.min(1, toward * 1.2))
        },
        .5
      );
      off += L;
    });

    if (k > .02) {
      const H = q.P;
      const big = q.emp ? 1.7 : 1;
      q.s.rLit = k * big;
      env.light({
        x: (H[0] + q.E[0]) / 2,
        y: (H[1] + q.E[1]) / 2,
        z: 60,
        r: q.emp ? 430 : 330,
        color: C.light,
        power: k * big
      });
    }

    return true;
  }
  /* Q armed in R: light drawn into the open muzzle, slowly while it waits, all at once as the attack winds up */
  function svGather(u, r, ig) {
    const A = r.ring.map((v, i) => v - r.dir[i] * 95);
    const B = r.ring.map((v, i) => v + r.dir[i] * 105);
    const toward = Math.abs(-r.dir[1] * Math.cos(PITCH) + r.dir[2] * Math.sin(PITCH));
    VX.drawing(
      GimbalShot.gather,
      A,
      B,
      'g',
      GimbalShot.buildGather,
      {
        uTime: env.NOW,
        uK: ig,
        uN: Math.max(2, u.ovN || 0),
        uTilt: Math.max(.35, Math.min(1, toward * 1.2)),
        uMid: 106
      },
      .6
    );
    env.light({
      x: r.ring[0] + r.dir[0] * 30,
      y: r.ring[1] + r.dir[1] * 30,
      z: r.ring[2],
      r: 220,
      color: RP().light,
      power: .25 + 1.3 * ig
    });
  }
  /* the open barrel: the light inside, brighter as he winds up and as he fires, and the flash of the lenses. Only drawn
     while it is open. The six lenses keep saying what the passive says, except for a moment */
  function svRBody(u, s, r, act, L, items, dt) {
    const o = s.sa.open || 0;
    if (o <= .02) {
      s.rIg = 0;
      s.rLit = 0;
      s.rNth = 0;
      return;
    }
    const C = RP();
    const q = s.rShot;
    const a = q ? env.NOW - q.t : 9;
    const W = u.wind;
    const busy = act && !!act.k;
    /* the wind up is followed, never made longer. Stopped, the lights go back out in a moment, last one first */
    let want = 0;
    if (W && W.d > 0 && !busy && u.sen > 0) {
      const left = W.d - W.t - (env.AL || 0) * TICK;
      const over = Math.min(C.ignite, W.d * .9);
      want = Math.min(1, Math.max(0, 1 - left / over));
    }
    const ig = (s.rIg = want > (s.rIg || 0) ? want : Math.max(want, (s.rIg || 0) - dt / .06));
    const see = svSee(r.dir);

    const hot = a < .06 ? 1 - a / .06 : 0;
    items.push({
      model: svInnerOf(hot > .2 ? 2 : o > .7 ? 1 : 0),
      partOf: s.own.body,
      x: r.ring[0],
      y: r.ring[1],
      z: r.ring[2],
      face: r.yaw,
      roll: r.pitch,
      scale: s.own.body.scale * (r.grow || 1),
      squash: s.own.body.squash,
      lean: s.own.body.lean,
      pose: {}
    });

    const B = [0, 1, 2].map(i => r.ring[i] - r.dir[i] * 36 * SA.ANIM.size);
    VX.by(s.own, { soft: .8, over: 1e6 });
    /* it shines through the gaps of the open barrel */
    VX.gimbal('halo', {
      pal: 'r',
      x: B[0],
      y: B[1],
      z: B[2],
      dx: r.dir[0],
      dy: r.dir[1],
      dz: r.dir[2],
      ring: 44 * SA.ANIM.size,
      len: 330,
      wide: 330,
      bright: (.05 + .3 * ig) * o,
      k: .1 * hot
    });
    VX.by(s.own);

    env.light({
      x: r.ring[0] + r.dir[0] * 45,
      y: r.ring[1] + r.dir[1] * 45,
      z: Math.max(20, r.ring[2] - 45),
      r: 170 + 110 * hot,
      color: C.light,
      power: .12 * o + .2 * ig + .9 * (s.rLit || 0)
    });
    s.rLit = 0;
    if (busy) return;

    if (q && a < (q.emp ? .16 : .1)) {
      L.sel = -1;
      const f = a < .05 ? 'hot' : 'mid';
      L.spec = [f, f, f, f, f, f];
    }

    if (u.ovArm && u.sen > 0) svGather(u, r, ig);

    if (ig > 0) {
      for (let i = 0; i < 6; i++) {
        const k = !u.ovArm ? ig : Math.min(1, Math.max(0, ig * 6 - i));
        if (k <= 0 || !r.ap[i]) continue;
        const A = r.ap[i];
        VX.gimbal('glint', {
          pal: 'r',
          x: A.x + r.dir[0] * 3,
          y: A.y + r.dir[1] * 3,
          z: A.z + r.dir[2] * 3,
          len: 34,
          wide: 34,
          bright: k * (.25 + .9 * see)
        });
      }
    }
  }
  /* ---------- Gimbal's basic attack (stage 3B): the lens, the muzzle flash, the slug, the impact and their light. Drawn
     by vfx.js (Vfx.SV holds the looks), timed on the effects clock ---------- */
  const svPend = [];
  const svSlugs = new Map();
  const svHits = [];
  let svLights = [];
  /* captures only: when each step of a shot shows, on the effects clock. Off unless a capture sets window.SVLOG */
  const svLog = (...a) => {
    if (window.SVLOG) SVLOG.push([...a, +env.NOW.toFixed(4)]);
  };
  /* the firing lens: warm while the attack winds up, hot as it fires, then dim and back. Only a normal attack: never in
     R or for Q's shot */
  function svLensFx(u, s, r, lit) {
    const F = s.fire;
    const X = Vfx.SV;
    let sel = -1,
      st = null;
    if (F) {
      const a = env.NOW - F.t;
      const A = r.ap && r.ap[F.i % 6];
      if (a < .035) {
        st = 'hot';
      } else if (a < .09) {
        st = 'dim';
      } else if (a < .14) {
        st = 'mid';
      } else {
        s.fire = null;
      }
      if (st) sel = F.i % 6;
      /* a lens turned away from the camera shows less of its glint. What his head covers is hidden by VX.by */
      if (A && a < X.muzzleTime) {
        const d = A.dir || r.dir;
        const see = Math.min(1, Math.max(0, (-d[1] * Math.cos(PITCH) + d[2] * Math.sin(PITCH) + .05) / .35));
        VX.gimbal('muzzle', { x: A.x, y: A.y, z: A.z, dx: d[0], dy: d[1], dz: d[2], k: a / X.muzzleTime, dot: see });
        if (see > 0) {
          VX.gimbal('glint', {
            x: A.x + d[0] * 3,
            y: A.y + d[1] * 3,
            z: A.z + d[2] * 3,
            len: X.glint,
            wide: X.glint,
            bright: see * (1 - a / X.muzzleTime)
          });
        }
        svLights.push({ x: A.x + d[0] * 30, y: A.y + d[1] * 30, r: 70, a: .13 * (1 - a / X.muzzleTime) });
      }
    }

    const W = u.wind;
    if (W && W.d > 0 && !s.wl) {
      s.wl = 1;
      svLog('windup');
    }
    if (!W) s.wl = 0;
    if (sel < 0 && W && W.d > 0 && !(u.sen > 0) && !u.ovArm) {
      const k = Math.min(1, Math.max(0, W.t / W.d));
      sel = (u.emA || 0) % Math.max(1, lit);
      st = k < .5 ? 'warm' : 'hot';
    }

    return { sel, st, spec: u.gimbalLit != null ? null : svPassive(u, s, r, lit, sel, st) };
  }
  /* ---------- stage 3C: the passive (each lens's state, the charge glow) and Q, Overload (armed lenses, the fan of
     rounds, one impact) ---------- */
  // how much a direction faces the camera: light at the lenses is weaker as they turn away. What his head covers is
  // hidden by VX.by
  const svSee = d => Math.min(1, Math.max(0, (-d[1] * Math.cos(PITCH) + d[2] * Math.sin(PITCH) + .05) / .35));
  /* every lens's state this picture. Lenses come online with a flash, go a little brighter at 4 and 5, surge together once on reaching 6, power down one by one when the emitters run out,
   and stay armed (near white) while Q waits. Q's lenses flash together when the strong shot leaves, and stay lit: it uses nothing up */
  /* close range (stage 2B.2): while the head looks steeply down at a target, a small cyan pool where the barrel meets the street, like a lamp over its subject.
   Faint while tracking, brighter with emitters and for a moment after each shot. No cone and no line, only light on the ground */
  function svSpot(s, r, lit) {
    const X = Vfx.SV;
    const c = s.sa.close || 0;
    const dz = -r.dir[2];
    if (c < .02 || dz < .45 || !s.sa.tgt) return;
    const steep = Math.min(1, (dz - .45) / .45);
    const k = c * steep * steep;
    const t = Math.min(320, Math.max(0, r.ring[2] / dz));
    const x = r.ring[0] + r.dir[0] * t;
    const y = r.ring[1] + r.dir[1] * t;
    const f = s.spotT != null ? Math.max(0, 1 - (env.NOW - s.spotT) / X.spotFire) : 0;
    const a = k * (X.spotTrack + (X.spotLit * lit) / 6 + X.spotShot * f * f);
    if (a > .003) svLights.push({ x, y, r: X.spotR * (1 + .15 * f), a });
  }
  function svPassive(u, s, r, lit, sel, st) {
    const X = Vfx.SV;
    const e = Math.max(0, Math.min(6, lit | 0));
    const armed = !!u.ovArm && !(u.sen > 0);
    const P =
      s.pv ||
      (s.pv = {
        em: e,
        arm: false,
        on: Array(6).fill(-9),
        off: Array(6).fill(-9),
        full: -9,
        armT: -9,
        armN: 0,
        qf: null
      });
    if (e > P.em) {
      for (let i = P.em; i < e; i++) P.on[i] = env.NOW;

      if (e === 6) {
        P.full = env.NOW;
        svLog('full');
      }
    } else if (e < P.em) {
      for (let i = e; i < P.em; i++) P.off[i] = env.NOW;

      svLog('decay', e);
    }

    if (armed && !P.arm) {
      P.armT = env.NOW;
      P.armN = Math.min(6, u.ovN || 0);
      svLog('armed', P.armN);
    }

    if (armed) P.armN = Math.min(6, u.ovN || 0); // they stay lit, and it counts along when one more comes on
    P.em = e;
    P.arm = armed;
    const base = e >= 6 ? 'on3' : e >= 4 ? 'on2' : 'on';
    const spec = [];
    for (let i = 0; i < 6; i++) {
      let f;
      if (armed && i < P.armN) {
        f = env.NOW - P.armT < .05 ? 'hot' : 'warm';
      } else if (P.qf && i < P.qf.n && env.NOW - P.qf.t < .1) {
        // one flash together, then right back to what the passive says
        const a = env.NOW - P.qf.t;
        f = a < .035 ? 'hot' : 'mid';
      } else if (i < e) {
        const a = env.NOW - P.on[i];
        const b = env.NOW - P.full;
        f = a < .04 || b < .05 ? 'hot' : a < .11 || b < .14 ? 'warm' : base;
      } else {
        const a = env.NOW - P.off[i];
        f = a < .05 ? 'mid' : a < .17 ? 'dim' : 'off';
      }
      spec.push(i === sel && st ? st : f);
    }
    /* the glow: from 4 emitters, strongest at 6, with a very small electrical flutter at 6. One flare when 6 is
       reached. Q armed glows by how many it holds */
    let G = [0, 0, 0, 0, X.glow4, X.glow5, X.glow6][e];
    if (e === 6) {
      const c = Math.floor(env.NOW * 1.3);
      const h = Math.abs(Math.sin(c * 12.9898) * 43758.5) % 1;
      G *=
        1 +
        X.flutter * (.6 * Math.sin(env.NOW * 31) + .4 * Math.sin(env.NOW * 73 + 1.3)) +
        (h < .5 && env.NOW * 1.3 - c < .06 ? X.tick : 0);
    }
    if (armed) G = Math.max(G, X.qArmGlow * (.35 + .11 * P.armN));
    const fl = env.NOW - P.full < X.flareTime ? 1 - (env.NOW - P.full) / X.flareTime : 0;
    if ((G > 0 || fl > 0) && r.ring && r.ap && r.ap[0]) {
      const d = r.dir;
      const C = r.ring;
      const see = svSee(d);
      const R = Math.hypot(r.ap[0].x - C[0], r.ap[0].y - C[1], r.ap[0].z - C[2]) || 19;
      VX.gimbal('halo', {
        x: C[0] + d[0] * 5,
        y: C[1] + d[1] * 5,
        z: C[2] + d[2] * 5,
        dx: d[0],
        dy: d[1],
        dz: d[2],
        bright: G * (.42 + .58 * see),
        k: fl * fl * (.4 + .6 * see),
        ring: R
      });
      // light on the street around the muzzle: what shows the charge from behind
      svLights.push({
        x: C[0] + d[0] * 30,
        y: C[1] + d[1] * 30,
        r: 60 + 50 * Math.min(1, G + fl),
        a: .075 * G + .12 * fl
      });
    }
    /* Q's discharge: one small flash at every lens that took part, and one shared flash that grows with them */
    // on the lenses as they are drawn now, so the flash kicks back with the head
    const M = s.qMuz;
    if (M && env.NOW - M.t < X.muzzleTime) {
      const a = (env.NOW - M.t) / X.muzzleTime;
      const d = r.dir;
      const C = r.ring;
      const see = svSee(d);
      for (const L of r.ap.slice(0, M.n)) {
        VX.gimbal('muzzle', {
          x: L.x,
          y: L.y,
          z: L.z,
          dx: d[0],
          dy: d[1],
          dz: d[2],
          k: a,
          dot: see * .6,
          len: X.muzzleLen * .7,
          wide: X.muzzleWide * .55
        });
      }
      const g = 1 + X.qMuzzlePer * M.n;
      VX.gimbal('muzzle', {
        x: C[0],
        y: C[1],
        z: C[2],
        dx: d[0],
        dy: d[1],
        dz: d[2],
        k: a,
        dot: see,
        len: X.muzzleLen * g,
        wide: X.muzzleWide * g,
        bright: M.n ? .55 : .8
      });
      svLights.push({ x: C[0] + d[0] * 40, y: C[1] + d[1] * 40, r: 80 + 12 * M.n, a: (.12 + .02 * M.n) * (1 - a) });
    }
    return spec;
  }
  /* Q's rounds. Each starts at its own lens (before the kick) and they fan out sideways, widest about 40 percent of the way, then close in on the point the shot lands.
   All of them are exactly as far along as the real shot, so they arrive together on its land event */
  const svPendQ = [];
  env.wipe.push(() => {
    for (const list of [svBits, svGlows, svChunks, svRs, svPend, svPendQ, svHits]) list.length = 0;
    svLast = null;
  });
  const svQs = new Map();
  const svFan = k => (k * Math.pow(1 - k, 1.5)) / .1859; // 0 at both ends, 1 at 40 percent
  function svQ(s, q, al) {
    const X = Vfx.SV;
    const id = s.id != null ? s.id : s;
    const by = unitOf(s.by);
    const byId = by ? by.id : s.by;
    let o = svQs.get(id);
    if (!o) {
      const i = svPendQ.findIndex(p => p.by === byId && env.NOW - p.t < .4);
      const p = i >= 0 ? svPendQ.splice(i, 1)[0] : null;
      const sp = p ? p.spawn : { x: s.x, y: s.y };

      o = {
        L: p && p.L.length ? p.L : [[sp.x, sp.y, 112]],
        C: p ? p.C : [sp.x, sp.y, 112],
        n: p ? p.n : 0,
        sp,
        by: byId,
        k: 0
      };
      svQs.set(id, o);
      svLog('qslug', o.L.length);
    }

    const t = unitOf(s.f);
    if (!t) return;
    const [tx, ty] = env.POS ? env.POS(t) : [t.x, t.y];
    const C = o.C;
    const gx = tx - C[0];
    const gy = ty - C[1];
    const gd = Math.hypot(gx, gy) || 1;
    const rr = (t.r || 30) * .5;

    let qx = q.x;
    let qy = q.y;
    const rd = Math.hypot(tx - qx, ty - qy);
    if (!s.buf && al > 0 && s.v && rd > 1e-6) {
      const m = Math.min(s.v * TICK * al, Math.max(0, rd - rr));
      qx += ((tx - qx) / rd) * m;
      qy += ((ty - qy) / rd) * m;
    }

    const T = [tx - (gx / gd) * rr, ty - (gy / gd) * rr, chest(t) * X.aim];
    const trav = Math.hypot(qx - o.sp.x, qy - o.sp.y);
    const rem = Math.max(0, Math.hypot(tx - qx, ty - qy) - rr);
    const k = trav + rem > 1e-6 ? trav / (trav + rem) : 1;
    o.k = Math.max(o.k, k);
    const D = Math.hypot(T[0] - C[0], T[1] - C[1], T[2] - C[2]);
    const n = o.L.length;
    const W = Math.min(X.qFan * D, X.qFanMax) * (n > 1 ? 1 : X.qFanOne);
    const side = [-gy / gd, gx / gd, 0];
    /* order the rounds by where their lens sits across the shot, so their paths never cross */
    if (!o.ord) {
      o.ord = o.L.map((L, j) => [(L[0] - C[0]) * side[0] + (L[1] - C[1]) * side[1], j])
        .sort((a, b) => a[0] - b[0])
        .map(x => x[1]);
    }

    const at = (L, sj, kk) => {
      const f = (svFan(kk) * W) / 2;
      const lift = f * X.qLift * (1 - sj * sj);
      return [
        L[0] + (T[0] - L[0]) * kk + side[0] * sj * f,
        L[1] + (T[1] - L[1]) * kk + side[1] * sj * f,
        L[2] + (T[2] - L[2]) * kk + lift
      ];
    };

    svBy(svStateOf(byId));
    const heads = [];
    const br = X.qBright / (1 + X.qDim * Math.max(0, n - 1));
    let cx = 0,
      cy = 0;

    o.ord.forEach((j, rank) => {
      const L = o.L[j];
      const sj = n > 1 ? -1 + (2 * rank) / (n - 1) : n === 1 && o.n ? .6 : 0;
      const H = at(L, sj, o.k);
      const B = at(L, sj, Math.max(0, o.k - .02));
      const Hn = at(L, sj, Math.min(1, o.k + .02));
      const d = v3n(Hn[0] - B[0], Hn[1] - B[1], Hn[2] - B[2]) ||
        v3n(T[0] - L[0], T[1] - L[1], T[2] - L[2]) || [1, 0, 0];
      const tr = o.k * Math.hypot(T[0] - L[0], T[1] - L[1], T[2] - L[2]);

      heads.push({ H, d, tr });
      cx += H[0] / n;
      cy += H[1] / n;

      VX.gimbal('slug', {
        x: H[0],
        y: H[1],
        z: H[2],
        dx: d[0],
        dy: d[1],
        dz: d[2],
        trav: tr,
        half: o.n ? X.qHalf : X.qHalf * .85,
        core: X.qCore,
        tail: X.qTail,
        bright: o.n ? br : X.qZero,
        glow: o.n >= 4 ? X.qGlow : 1
      });
    });

    o.heads = heads;
    o.T = T;
    o.d = v3n(T[0] - C[0], T[1] - C[1], T[2] - C[2]) || [1, 0, 0];
    o.q = { x: q.x, y: q.y };
    o.seen = env.NOW;
    svLights.push({ x: cx, y: cy, r: 50 + 6 * n, a: .07 + .01 * n });
  }
  function svEndQ(u, e, hit) {
    svLog(hit ? 'qland' : 'qlost');
    const X = Vfx.SV;
    let best = null,
      bd = 1e9;
    for (const [id, o] of svQs) {
      if (o.by === u.id && o.q && !o.fade) {
        const d = Math.hypot(o.q.x - e.x, o.q.y - e.y);
        if (d < bd) {
          bd = d;
          best = [id, o];
        }
      }
    }

    if (!hit) {
      if (best) best[1].fade = env.NOW;
      return;
    }
    const t = unitOf(e.t);
    const o = best && best[1];
    const n = o ? o.n : e.used || 0;
    if (best) svQs.delete(best[0]);
    const [tx, ty] = t ? (env.POS ? env.POS(t) : [t.x, t.y]) : [e.x, e.y];
    const rr = ((t && t.r) || 30) * .5;
    const from = o ? o.C : [u.x, u.y, 112];
    const hz = v3n(tx - from[0], ty - from[1], 0) || [u.fx || 1, u.fy || 0, 0];
    const P = [tx - hz[0] * rr, ty - hz[1] * rr, (t && t.kind ? chest(t) : 110) * X.aim];
    const d = (o && o.d) || v3n(P[0] - from[0], P[1] - from[1], P[2] - from[2]) || hz;

    const sc = 1 + X.qHitPer * n;
    svLog('qimpact', n);
    svHits.push({
      s0: state(u),
      P,
      d,
      t: env.NOW,
      sc,
      T: n ? X.qHitTime : X.hitTime,
      sh: svFrags(n ? Math.min(X.qFragMax, X.fragMin + 1 + Math.ceil(n * .6)) : 0, sc),
      q: n
    });
  }
  /* the slug: straight from its own lens to where the shot will land on the target, as far along as the real shot is. It never goes backwards and is never moved by the arm afterwards.
   Between the game's steps it is moved on by the share of a step already gone (al), so it glides at any frame rate. A shot from the server (s.buf) is already placed smoothly */
  const TICK = 1 / 60; /* the game step, as in engine.js */

  const v3n = (x, y, z) => {
    const l = Math.hypot(x, y, z);
    return l > 1e-6 ? [x / l, y / l, z / l] : null;
  };

  function svSlug(s, q, al) {
    const id = s.id != null ? s.id : s;
    const by = unitOf(s.by);
    const byId = by ? by.id : s.by;
    let o = svSlugs.get(id);
    if (!o) {
      const i = svPend.findIndex(p => p.by === byId && env.NOW - p.t < .4);
      const p = i >= 0 ? svPend.splice(i, 1)[0] : null;
      const sp = p ? p.spawn : { x: s.x, y: s.y };

      o = { O: p && p.f ? [p.f.x, p.f.y, p.f.z] : [sp.x, sp.y, 112], sp, by: byId };
      svSlugs.set(id, o);
      svLog('slug');
    }

    const t = unitOf(s.f);
    if (!t) return;
    const [tx, ty] = env.POS ? env.POS(t) : [t.x, t.y];
    const O = o.O;
    const gx = tx - O[0];
    const gy = ty - O[1];
    const gd = Math.hypot(gx, gy) || 1;
    const rr = (t.r || 30) * .5;

    let qx = q.x;
    let qy = q.y;
    const rd = Math.hypot(tx - qx, ty - qy);
    if (!s.buf && al > 0 && s.v && rd > 1e-6) {
      const m = Math.min(s.v * TICK * al, Math.max(0, rd - rr));
      qx += ((tx - qx) / rd) * m;
      qy += ((ty - qy) / rd) * m;
    }

    const T = [tx - (gx / gd) * rr, ty - (gy / gd) * rr, chest(t) * Vfx.SV.aim];
    const trav = Math.hypot(qx - o.sp.x, qy - o.sp.y);
    const rem = Math.max(0, Math.hypot(tx - qx, ty - qy) - rr);
    const k = trav + rem > 1e-6 ? trav / (trav + rem) : 1;
    o.k = Math.max(o.k || 0, k);
    const H = [O[0] + (T[0] - O[0]) * o.k, O[1] + (T[1] - O[1]) * o.k, O[2] + (T[2] - O[2]) * o.k];
    /* the way it points: the straight line it is on right now, in 3D (down or up to the chest it aims at). If the
       target moved, that line turned with it */
    o.d = v3n(T[0] - O[0], T[1] - O[1], T[2] - O[2]) || o.d || [by ? by.fx : 1, by ? by.fy : 0, 0];

    o.head = H;
    o.T = T;
    o.q = { x: q.x, y: q.y };
    o.seen = env.NOW;
    o.trav = Math.hypot(H[0] - O[0], H[1] - O[1], H[2] - O[2]);

    svBy(svStateOf(byId));
    VX.gimbal('slug', { x: H[0], y: H[1], z: H[2], dx: o.d[0], dy: o.d[1], dz: o.d[2], trav: o.trav });
    svLights.push({ x: H[0], y: H[1], r: 46, a: .08 });
  }
  /* it landed (gimballand) or was lost (gimballost). The impact is where the shot really meets the target now: its near
     side at the chest, along the slug's line */
  function svEnd(u, e, hit) {
    svLog(hit ? 'land' : 'lost');
    let best = null,
      bd = 1e9;
    for (const [id, o] of svSlugs) {
      if (o.by === u.id && o.q && !o.fade) {
        const d = Math.hypot(o.q.x - e.x, o.q.y - e.y);
        if (d < bd) {
          bd = d;
          best = [id, o];
        }
      }
    }

    if (!hit) {
      if (best) best[1].fade = env.NOW;
      return;
    }
    const t = unitOf(e.t);
    const o = best && best[1];
    if (best) svSlugs.delete(best[0]);
    const [tx, ty] = t ? (env.POS ? env.POS(t) : [t.x, t.y]) : [e.x, e.y];
    const rr = ((t && t.r) || 30) * .5;
    const from = o ? o.O : [u.x, u.y, 112];
    let d = o && o.d;
    const hz = d ? d.slice() : v3n(tx - from[0], ty - from[1], 0) || [u.fx || 1, u.fy || 0, 0];
    const f = Math.hypot(hz[0], hz[1]) || 1;
    const hx = hz[0] / f;
    const hy = hz[1] / f;
    const P = [tx - hx * rr, ty - hy * rr, (t && t.kind ? chest(t) : 110) * Vfx.SV.aim];
    if (!d) d = v3n(P[0] - from[0], P[1] - from[1], P[2] - from[2]) || [hx, hy, 0];
    svLog('impact');
    svHits.push({ s0: state(u), P, d, t: env.NOW, sh: svFrags() });
  }
  /* the fragments of one impact: 3 to 5, thrown mostly sideways and back toward Gimbal, each its own size and speed */
  function svFrags(want = 0, sc = 1) {
    const X = Vfx.SV;
    const n = want || X.fragMin + Math.floor(Math.random() * (X.fragMax - X.fragMin + 1));
    const side = Math.random() < .5 ? 1 : -1;
    const out = [];
    for (let i = 0; i < n; i++) {
      const s = (i % 2 ? -1 : 1) * side;
      const a = s * (X.fragAngle[0] + Math.random() * (X.fragAngle[1] - X.fragAngle[0])) * RAD;
      const big = i === 0 ? 1 : .65 + Math.random() * .35;
      out.push({
        a,
        v: X.fragSpeed * (.7 + Math.random() * .6) * (1.15 - .3 * big) * Math.sqrt(sc),
        up: (Math.random() - .3) * 260,
        len: X.fragLen * big * sc,
        wide: X.fragWide * big * Math.sqrt(sc),
        at: X.fragStart + Math.random() * .012
      });
    }
    return out;
  }
  /* every picture after the shots: impacts, fragments, slugs fading out, and nothing left behind */
  function svAfter() {
    const X = Vfx.SV;
    svWAfter();
    if (svRs.length) svRAfter();

    for (const [id, o] of svSlugs) {
      if (o.seen === env.NOW) continue;
      svBy(svStateOf(o.by));
      if (o.fade != null && o.head) {
        const k = (env.NOW - o.fade) / .08;
        if (k < 1) {
          VX.gimbal('slug', {
            x: o.head[0],
            y: o.head[1],
            z: o.head[2],
            dx: o.d[0],
            dy: o.d[1],
            dz: o.d[2],
            trav: o.trav * (1 - k),
            k
          });
          continue;
        }
      }
      if (o.seen == null || env.NOW - o.seen > .15 || o.fade != null) svSlugs.delete(id);
    }

    for (let i = svPend.length - 1; i >= 0; i--) if (env.NOW - svPend[i].t > .4) svPend.splice(i, 1);

    for (const [id, o] of svQs) {
      if (o.seen === env.NOW) continue;
      svBy(svStateOf(o.by));
      if (o.fade != null && o.heads) {
        const k = (env.NOW - o.fade) / .08;
        if (k < 1) {
          for (const h of o.heads) {
            VX.gimbal('slug', {
              x: h.H[0],
              y: h.H[1],
              z: h.H[2],
              dx: h.d[0],
              dy: h.d[1],
              dz: h.d[2],
              trav: h.tr * (1 - k),
              k,
              half: X.qHalf,
              core: X.qCore,
              tail: X.qTail,
              glow: o.n >= 4 ? X.qGlow : 1
            });
          }
          continue;
        }
      }
      if (o.seen == null || env.NOW - o.seen > .15 || o.fade != null) svQs.delete(id);
    }

    for (let i = svPendQ.length - 1; i >= 0; i--) if (env.NOW - svPendQ[i].t > .4) svPendQ.splice(i, 1);

    for (let i = svHits.length - 1; i >= 0; i--) {
      const h = svHits[i];
      const HT = h.T || X.hitTime;
      const a = env.NOW - h.t;
      const d = h.d;
      const at = (a * X.hitTime) / HT;
      if (a > HT) {
        svHits.splice(i, 1);
        continue;
      }
      svBy(h.s0);

      VX.gimbal('hit', {
        x: h.P[0],
        y: h.P[1],
        z: h.P[2],
        dx: d[0],
        dy: d[1],
        dz: d[2],
        k: a / HT,
        seed: h.sh.length,
        scale: h.sc || 1,
        pal: h.pal
      });
      if (!h.pal) {
        svLights.push({
          x: h.P[0],
          y: h.P[1],
          r: 90 * (1 + .45 * ((h.sc || 1) - 1)),
          a: (.2 + .04 * (h.q || 0)) * Math.max(0, 1 - at / .09)
        });
      }
      const hl = Math.hypot(d[0], d[1]) || 1;
      const bx = -d[0] / hl;
      const by = -d[1] / hl; /* back toward Gimbal, flat */
      for (const q of h.sh) {
        const t = at - q.at;
        if (t < 0) continue;
        const c = Math.cos(q.a);
        const sn = Math.sin(q.a);
        const vx = (bx * c - by * sn) * q.v;
        const vy = (bx * sn + by * c) * q.v;
        const go = (1 - Math.exp(-X.fragDrag * t)) / X.fragDrag;
        const sh = 1 - Math.min(1, Math.max(0, (at - X.fragShrink) / (X.hitTime - X.fragShrink)));

        if (sh > 0) {
          VX.gimbal('shard', {
            pal: h.pal,
            x: h.P[0] + vx * go,
            y: h.P[1] + vy * go,
            z: h.P[2] + q.up * go,
            dx: vx,
            dy: vy,
            dz: q.up * .3,
            k: 1 - sh,
            len: q.len * (.55 + .45 * sh),
            wide: q.wide * sh ** .5
          });
        }
      }
    }
  }
  /* the light they throw on the street, drawn with the ground marks (game.js) so people stand in front of it */
  /* his shadow, on the street under everybody. The plain disc everyone gets hides under his hull, so his has his own shape: the hull, a darker patch under each tire, and the arm. Moved a little to the lower right, away from the light on him.
   From the rig of the picture before, moved to where he is now. k: 1 on the ground, less when he is thrown up. False: he has not been drawn yet, or wears the old paint */
  function svShade(p, u, x, y, k) {
    const s = state(u);
    const r = s && s.rig;
    const h = r && r.hull;
    if (!h) return false;
    const c = Math.cos(h[2]);
    const n = Math.sin(h[2]);
    const at = (a, b, dx, dy) => [x + (a * c - b * n) * k + dx, y + (a * n + b * c) * k + dy];
    const cut = (a, b, w, l, q, dx, dy) =>
      p.poly(
        [
          [-w + q, -l],
          [w - q, -l],
          [w, -l + q],
          [w, l - q],
          [w - q, l],
          [-w + q, l],
          [-w, l - q],
          [-w, -l + q]
        ].map(v => at(a + v[0], b + v[1], dx, dy))
      );
    const ink = '#070817';

    // a soft edge, then the dark
    cut(0, 0, 90, 90, 26, 13, -15);
    p.fill(ink, .2 * k);
    cut(0, 0, 76, 80, 18, 7, -9);
    p.fill(ink, .34 * k);

    for (const a of [-62, 62]) {
      for (const b of [-44, 44]) {
        cut(a, b, 19, 31, 8, 5, -8);
        p.fill(ink, .4 * k);
      }
    }
    // the arm: one strip for each link, and a round one for the head
    const J = [[x, y, 90], r.elbow, r.wrist, r.muzzle].map((q, i) =>
      i ? [q[0] - h[0] + x + q[2] * .1, q[1] - h[1] + y - q[2] * .12] : [x + 9, y - 11]
    );
    const W = [19, 17, 20];

    for (let i = 0; i < 3; i++) {
      const [a, b] = [J[i], J[i + 1]];
      const dx = b[0] - a[0];
      const dy = b[1] - a[1];
      const l = Math.hypot(dx, dy);
      if (l < 4) continue;
      if (i === 2) {
        p.circ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 41, 14);
        p.fill(ink, .2 * k);
        continue;
      }
      const m = W[i];
      const e = W[i + 1];
      const px = -dy / l;
      const py = dx / l;
      p.poly([
        [a[0] + px * m, a[1] + py * m],
        [b[0] + px * e, b[1] + py * e],
        [b[0] - px * e, b[1] - py * e],
        [a[0] - px * m, a[1] - py * m]
      ]);
      p.fill(ink, .2 * k);
    }

    return true;
  }
  /* ---------- the new kit's marks on the street, drawn with the others (game.js), so people stand in front of them ----------
     For everyone: the way Q's beam will go while it winds up, and where R's last shot is aimed. As wide and as long as what hurts, filling up until it goes off.
     Only on Gimbal's own page: Q's line through the enemy under the mouse with a ring on everyone it would hit (fainter while they are out of reach), and where E would put the champions it catches */
  const HUES = ['#58c8ff', '#ff5a4d'];
  function svStreet(p, x, y, dx, dy, len, half, k, c) {
    const q = (l, s) => [x + dx * l - dy * s, y + dy * l + dx * s];
    p.poly([q(0, half), q(len, half), q(len, -half), q(0, -half)]);
    p.fill(c, .16);
    p.st(c, 2);
    const h = half * Math.min(1, Math.max(.02, k));
    p.poly([q(0, h), q(len, h), q(len, -h), q(0, -h)]);
    p.fill(c, .3);
  }
  /* where E puts somebody: a line to the spot and a ring as big as they are */
  const svFly = new Map(); // whom his E just hit, and where they come down
  const FLY = .7; // s the mark stays from the hit on: the flight takes about a third of that, the rest is time to aim W at it
  function svLand(p, a, b, x, y, r) {
    p.line(a, b, x, y, '#ffd27a', 3);
    p.circ(x, y, r, 28);
    p.fill('#ffd27a', .25);
    p.st('#ffd27a', 4, [9, 6]);
  }
  const svLands = (p, list, pos) => {
    for (const g of list) svLand(p, ...pos(g.t), g.x, g.y, g.t.r);
  };
  /* hook: his kit's own answers (landings and beamAt in champs.js). can: how far he reaches somebody, mouse: the spot under it */
  function svAims(p, list, pos, me, hook, can, hover, mouse) {
    const more = (env.AL || 0) * TICK;
    for (const u of list) {
      if (u.key !== 'gimbal' || u.dead || !u.def || u.def.kit.kitNew !== 2) continue;
      const K = u.def.kit;
      const c = HUES[u.team ? 1 : 0];
      const [x, y] = pos(u);
      const W = u.wind;
      if (W && u.ovArm) {
        // your own page knows whom you shoot, for somebody else's the server sends the angle
        const to = W.t0 && pos(W.t0);
        const a = to ? Math.atan2(to[1] - y, to[0] - x) : u.beamA;
        const R = u.sen > 0;
        const half = (R ? K.rBeam + K.rBeamPer * (u.em || 0) : K.nqWide) / 2;
        if (a != null) svStreet(p, x, y, Math.cos(a), Math.sin(a), R ? K.rLen : K.nqLen, half, (W.t + more) / W.d, c);
      }
      if (u.fin) svStreet(p, x, y, Math.cos(u.fin.a), Math.sin(u.fin.a), K.nrLen, K.nrWide / 2, (u.fin.t + more) / u.fin.d, c);
    }

    if (!me || me.key !== 'gimbal' || me.dead) return;
    // his E is on its way, in either kit: where it will put them, and after the hit where they come down
    const E = me.eUp || me.sweep;
    if (E) {
      const a = E.a0 + (me.def.kit.kitNew === 2 ? (E.dir * me.def.kit.neArc * Math.PI) / 360 : 0);
      svLands(p, hook.landings(me, { a, s: E.dir }).out.filter(g => !(svFly.has(g.t) && env.NOW - svFly.get(g.t).t < FLY)), pos);
    }
    for (const [t, f] of svFly) {
      const old = env.NOW - f.t;
      if (old > FLY || old < 0 || t.dead) svFly.delete(t);
      else if (f.u === me) {
        p.alpha = Math.min(1, (FLY - old) * 5);
        svLand(p, ...pos(t), f.x, f.y, t.r);
        p.alpha = 1;
      }
    }
    if (me.def.kit.kitNew !== 2) return;
    const [x, y] = pos(me);
    if (me.ovArm && !me.wind && hover && hover.kind !== 'building') {
      const B = hook.beamAt(me, hover);
      p.alpha = Math.hypot(hover.x - me.x, hover.y - me.y) - me.r - hover.r > can(me, hover) ? .45 : 1;
      p.line(x, y, x + B.dx * B.len, y + B.dy * B.len, '#c4faff', 3.5);
      for (const t of B.got) {
        const [a, b] = pos(t);
        const big = t.kind === 'champ';
        p.circ(a, b, t.r + 6, 28);
        p.st(big ? '#ffffff' : '#c4faff', big ? 4 : 2.5);
      }
      p.alpha = 1;
    }
    if (me.rank.e && !(me.cd.e > 0) && !me.eUp && !me.sweep && !me.fin) {
      svLands(p, hook.landings(me, mouse).out, pos);
    }
  }
  function svPools(p) {
    for (const l of svLights) {
      for (const [f, a] of [[1, .3], [.62, .35], [.32, .4]]) {
        p.circ(l.x, l.y, l.r * f, 20);
        p.fill(l.c || '#55f5ff', l.a * a);
      }
    }
  }

  return {
    svTar,
    svTrisTo,
    svLog,
    stub,
    svBody,
    svWait,
    svSlug,
    svQ,
    get svLights() {
      return svLights;
    },
    set svLights(v) {
      svLights = v;
    },
    svAfter,
    svPools,
    svAims,
    svLands,
    svShade,
    svFire,
    svEndQ,
    svEnd,
    svW
  };
};
