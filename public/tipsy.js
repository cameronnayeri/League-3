'use strict';
/* Drunk's walk: she is always about to fall over and her feet are always about to save her. Looks only: where she really is, and what hits her, stays with the rules.
   Her body and her feet are two things here. The body sways around the spot she is on, falls the way she was going when she turns or stops, and trips over nothing now and then.
   The feet stay where they stand and step to where the body is going to be, so any direction, any turn and any speed comes out of the same few rules and nothing has to blend from one walk into another.
   Her back, arms and head play Cameron's six drunk moves (public/moves/drunk.json, made by people/Cameron/drunk/walk.py) at their own lazy speed on top of that.

     const W = new Tipsy(m.nodes, moves, id);   nodes: the resting skeleton (gfx.js), id: anything, so two of her do not stagger alike
     W.step(dt, { x, y, face, move, hold, k })  face: where the rules have her look. move: she walks. hold: she aims or hits, no swaying off the target. k: how much of her this has, 0 while an ability plays
     W.face                                     where her body faces. It swings after face like something on a rope
     W.apply(bones)                             after the clip, on the bones of this picture

   Everything to change the feel is in FEEL. Sliders in Effects, Drunk's walk, go into W.set by the same names */
(root => {
const FEEL = {
  sway: 16,       // units her body wanders to each side of where she is while she walks
  lean: 15,       // degrees she tips over with it
  swing: 1.75,    // how fast her body turns after a new direction (swings a second). Lower is drunker
  settle: .5,     // 1: stops dead at the new direction, 0: swings around it for ever
  carry: .5,      // how much of her old speed her body keeps in a turn or a stop
  trips: 3,       // she trips about once in this many steps. 0: never
  trip: 1,        // how hard
  messy: 1,       // how uneven her steps are
  loose: 1,       // how much arms and head fly about
  pace: 1.8,      // steps a second at her normal speed. A little fewer when she is slow, a little more when she is fast
  stride: 82,     // units a foot stays behind on the street in one step. What a slow step cannot cover she leaps, and the rest she glides on her sandals
  hop: 9          // how high she bounces between two steps
};
const RAD = Math.PI / 180, TAU = Math.PI * 2, I4 = [0, 0, 0, 1];
const M = (root.Human || (typeof require !== 'undefined' ? require('./human.js') : null)).math;
const { add, sub, mul, dot, len, qm, qc, qv, wrap } = M;
const cl = (v, a, b) => (v < a ? a : v > b ? b : v);
const mix = (a, b, k) => a + (b - a) * k;
const lerp = (a, b, k) => a.map((v, i) => mix(v, b[i], k));
const sm = (a, b, x) => { x = cl((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const hash = n => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = a => mul(a, 1 / (len(a) || 1));
const across = (v, n) => { const p = sub(v, mul(n, dot(v, n))); return len(p) > 1e-4 ? unit(p) : unit(cross(n, Math.abs(n[2]) < .9 ? [0, 0, 1] : [0, 1, 0])); };
const qa = (ax, r) => { const s = Math.sin(r / 2); return [ax[0] * s, ax[1] * s, ax[2] * s, Math.cos(r / 2)]; };
const qz = r => [0, 0, Math.sin(r / 2), Math.cos(r / 2)];
const qnear = (a, b, k) => { const s = dot4(a, b) < 0 ? -k : k, q = [0, 1, 2, 3].map(i => a[i] * (1 - k) + b[i] * s), l = Math.hypot(...q) || 1; return q.map(v => v / l); };
const turnTo = (a, b) => { const c = cross(a, b), w = 1 + dot(a, b), l = Math.hypot(c[0], c[1], c[2], w) || 1; return [c[0] / l, c[1] / l, c[2] / l, w / l]; }; // the shortest turn from a to b
const dot4 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3];
/* tipped over toward [x, y], by its length in degrees */
const tip = (x, y) => { const l = Math.hypot(x, y); return l < 1e-6 ? I4 : qa([-y / l, x / l, 0], l * RAD); };
const basis = (x, y, z) => { // from the three axes it turns x, y and z into
  const t = x[0] + y[1] + z[2]; let s;
  if (t > 0) { s = Math.sqrt(t + 1) * 2; return [(y[2] - z[1]) / s, (z[0] - x[2]) / s, (x[1] - y[0]) / s, s / 4]; }
  if (x[0] > y[1] && x[0] > z[2]) { s = Math.sqrt(1 + x[0] - y[1] - z[2]) * 2; return [s / 4, (y[0] + x[1]) / s, (z[0] + x[2]) / s, (y[2] - z[1]) / s]; }
  if (y[1] > z[2]) { s = Math.sqrt(1 + y[1] - x[0] - z[2]) * 2; return [(y[0] + x[1]) / s, s / 4, (z[1] + y[2]) / s, (z[0] - x[2]) / s]; }
  s = Math.sqrt(1 + z[2] - x[0] - y[1]) * 2; return [(z[0] + x[2]) / s, (z[1] + y[2]) / s, s / 4, (x[1] - y[0]) / s];
};
/* a spring worked out exactly for one step, so it moves the same at any frame rate. x: how far from where it rests. z below 1 */
const spr = (x, v, hz, z, dt) => { const w = TAU * hz, a = z * w, d = w * Math.sqrt(1 - z * z), e = Math.exp(-a * dt), c = Math.cos(d * dt), s = Math.sin(d * dt); return [e * (x * c + ((v + a * x) / d) * s), e * (v * c - ((a * v + w * w * x) / d) * s)]; };
/* something on a spring in two directions */
class Soft { constructor() { this.x = 0; this.y = 0; this.vx = 0; this.vy = 0; }
  to(x, y, hz, z, dt) { [this.x, this.vx] = spr(this.x - x, this.vx, hz, z, dt); [this.y, this.vy] = spr(this.y - y, this.vy, hz, z, dt); this.x += x; this.y += y; }
  kick(x, y) { this.vx += x; this.vy += y; }
  keep(r) { const l = Math.hypot(this.x, this.y); if (l > r) { this.x *= r / l; this.y *= r / l; } } }

const CHAIN = [['spine', 'hips'], ['spine1', 'spine'], ['chest', 'spine1'], ['neck', 'chest'], ['head', 'neck'], ...['L', 'R'].flatMap(k => [['shoulder' + k, 'chest'], ['arm' + k, 'shoulder' + k], ['fore' + k, 'arm' + k], ['hand' + k, 'fore' + k]])];

class Tipsy {
  constructor(nodes, moves, id = 1) {
    this.M = moves; this.set = {}; this.seed = hash((typeof id === 'number' ? id : String(id).length) * 3.7) * 997 + 1;
    const N = nodes.map(n => ({ ...n })), B = (this.B = {});
    for (const n of N) { const p = n.parent >= 0 ? N[n.parent] : null; n.up = p; n.Q = p ? qm(p.Q, n.q) : n.q; n.S = (p ? p.S : 1) * n.s[0]; n.P = p ? add(p.P, qv(p.Q, mul(n.t, p.S))) : n.t; B[n.name] = n; }
    this.at = k => B[k].P; const d = (a, b) => len(sub(B[a].P, B[b].P));
    this.leg = [d('legL', 'shinL'), d('shinL', 'footL')]; this.long = this.leg[0] + this.leg[1]; this.high = B.hips.P[2];
    this.own = ['hips', ...CHAIN.map(q => q[0]), 'legL', 'shinL', 'footL', 'legR', 'shinR', 'footR'].map(k => B[k]);
    this.I = null; this.t = hash(this.seed) * 40; this.reset();
  }
  num(k) { return this.set[k] ?? FEEL[k]; }
  rnd() { return hash(this.seed + (this.n = (this.n || 0) + 1)); }
  odd() { return this.rnd() * 2 - 1; }
  reset() {
    this.v = [0, 0]; this.go = 0; this.ph = 0; this.off = new Soft(); this.fall = new Soft(); this.nod = new Soft(); this.arms = { L: new Soft(), R: new Soft() }; this.hv = 0; this.low = [0, 0]; this.dip = [0, 0];
    this.feet = null; this.beat = 1; this.tripIn = 3; this.rush = 0; this.act = { clip: 'idle', t: this.rnd() * 5, was: null, k: 1 }; this.legs = 'walk'; this.wT = this.rnd() * 3; this.bT = 0; this.back = 0; this.idleIn = 2; this.live = 1;
  }

  /* where her body wants to wander to at a time: [right, forward], about -1 to 1. Known ahead of time, so a foot can already step to where she will be */
  way(t) { const s = this.seed; return [.68 * Math.sin(t * 3.55 + s) + .42 * Math.sin(t * 5.9 + s * 2.3) + .2 * Math.sin(t * 1.7 + s * .7), .6 * Math.sin(t * 2.7 + s * 1.9) + .4 * Math.sin(t * 4.6 + s * 3.1)]; }
  big() { return mix(.8, 1, this.go) * (this.I.hold ? .35 : 1); }
  /* the same as a place in the world */
  world(p, f = this.face) { const c = Math.cos(f), s = Math.sin(f); return [p[0] * c - p[1] * s, p[0] * s + p[1] * c]; }
  mine(x, y, f = this.face) { const c = Math.cos(f), s = Math.sin(f); return [x * c + y * s, -x * s + y * c]; }

  step(dt, I) {
    const a = this.I;
    if (!(dt > 0)) dt = 1e-5;
    if (!a) { this.face = I.face; this.reset(); }
    else if (Math.hypot(I.x - a.x, I.y - a.y) > Math.max(90, 1500 * dt)) { // a teleport: everything comes along
      const dx = I.x - a.x, dy = I.y - a.y; for (const k of 'LR') { const f = this.feet[k]; for (const q of [f, f.from, f.land]) if (q) { q.x += dx; q.y += dy; } } a.x = I.x; a.y = I.y; }
    const b = a || I, n = Math.max(1, Math.ceil(dt * 120 - .01)), v = [(I.x - b.x) / dt, (I.y - b.y) / dt];
    for (let i = 1; i <= n; i++) { this.I = { ...I, x: mix(b.x, I.x, i / n), y: mix(b.y, I.y, i / n) }; this.tick(dt / n, v); }
    this.I = { ...I }; this.solve(dt);
  }

  tick(h, v) {
    const I = this.I, S = this.num('loose'); this.t += h;
    /* how fast she really goes. A picture a little early or late is not a change of speed */
    const was = this.v, kv = 1 - Math.exp(-h * 32); this.v = [mix(was[0], v[0], kv), mix(was[1], v[1], kv)];
    const sp = (this.sp = Math.hypot(...this.v)), walks = I.move && sp > 25;
    this.go = cl(this.go + (walks ? h / .16 : -h / .22), 0, 1); this.fast = cl(sp / 335, 0, 1.5) * this.go;

    /* 1. her body turns after the way she goes, past it and back. While she aims it is there at once */
    const e = wrap(this.face - I.face - (I.hold ? 0 : 7 * RAD * this.go * Math.sin(this.t * 2.3 + this.seed))), hz = I.hold ? 5.5 : this.num('swing'), z = I.hold ? .95 : cl(this.num('settle'), .05, .98);
    const [e1, hv] = spr(e, this.hv, hz, z, h); this.face += e1 - e; this.hv = I.hold ? hv : cl(hv, -11, 11);

    /* 2. what she loses in speed her body still has: it goes on the old way, and tips over that way */
    const dv = [was[0] - this.v[0], was[1] - this.v[1]], c = this.num('carry'), stops = dv[0] * was[0] + dv[1] * was[1] > 0 ? 1 : .55;
    this.off.kick(dv[0] * c * stops, dv[1] * c * stops); this.fall.kick(dv[0] * c * .95 * stops, dv[1] * c * .95 * stops);
    const A = this.num('sway') * this.big(), w = this.world(this.way(this.t).map(q => q * A)); this.off.to(w[0], w[1], 1.7, .5, h); this.off.keep(22);
    /* she tips the way she is going to sway next, so it looks like falling and not like dancing */
    const L = this.num('lean') * this.big(), a = this.way(this.t + .2), f = this.world([a[0] * L, a[1] * L * .7 + 4 * this.fast]); this.fall.to(f[0], f[1], 1.5, .42, h); this.fall.keep(30);

    /* 3. head and arms are heavy and late */
    const g = this.mine(this.fall.vx, this.fall.vy); this.nod.kick(-g[0] * h * 5 * S, -g[1] * h * 5 * S); this.nod.to(0, 0, 1.25, .3, h); this.nod.keep(24);
    const d = this.mine(...dv);
    for (const k of 'LR') { const m = this.arms[k], sg = k === 'L' ? -1 : 1; m.kick((cl(d[0], -60, 60) * .4 - sg * g[0] * h * 2) * S, cl(d[1], -60, 60) * .65 * S); m.to(sg * Math.min(26, Math.abs(this.hv) * 3.5 * S), 0, 1.6, .3, h); m.x = cl(m.x, sg < 0 ? -60 : -14, sg < 0 ? 14 : 60); m.y = cl(m.y, -50, 50); }
    this.dip = spr(this.dip[0], this.dip[1], 2.1, .5, h);
    { const D = this.duty || .5, p = this.ph % .5, up = walks && D < .49 && p > D ? Math.sin((Math.PI * (p - D)) / (.5 - D)) : 0; this.air = mix(this.air || 0, up * cl(sp / 335, 0, 1.2), 1 - Math.exp(-h * 40)); } // both feet are off the street

    this.walk(h, walks); this.moves(h, walks);
  }

  /* ---------- the feet ---------- */
  stand(k) { const p = this.at('toe' + k), sg = k === 'L' ? -1 : 1; return [p[0] * .82 + sg * 9, p[1] + (k === 'L' ? 3 : -4)]; }
  goal(k) { const I = this.I, w = this.world(this.stand(k)); return { x: I.x + w[0] + this.off.x * .8, y: I.y + w[1] + this.off.y * .8, yaw: this.face - (k === 'L' ? -1 : 1) * 13 * RAD }; }
  lift(f, d, high) { Object.assign(f, { on: 0, u: 0, d, high, from: { x: f.x, y: f.y, z: f.z, yaw: f.yaw, heel: f.heel }, land: null }); }

  walk(h, walks) {
    const I = this.I;
    if (!this.feet) { this.feet = {}; for (const k of 'LR') this.feet[k] = { ...this.goal(k), z: 0, heel: 0, on: 1, u: 0, mess: [0, 0, 0] }; }
    const F = this.feet, sp = this.sp, r = cl(sp / 335, 0, 1.6), T = (2 / Math.max(.3, this.num('pace')) / (r < 1 ? mix(.72, 1, r) : r ** .4)) * this.beat, duty = cl((this.num('stride') * 1.15) / Math.max(1, sp * T), .3, .62);
    if (walks && !this.walked) { // the first step is for the foot that is further behind
      const at = f => (f.on ? f.x * this.v[0] + f.y * this.v[1] : -1e12); this.ph = at(F.L) <= at(F.R) ? duty : (duty + .5) % 1; }
    this.duty = duty; this.walked = walks; if (walks) this.ph = (this.ph + h / T) % 1;
    if (this.rush > 0) this.rush -= h;
    for (const k of 'LR') walks ? this.stride(k, h, T, duty) : this.shuffle(k, h);
  }

  /* one foot while she walks. T: seconds for two steps, duty: the share of that a foot stands */
  stride(k, h, T, duty) {
    const I = this.I, f = this.feet[k], o = this.feet[k === 'L' ? 'R' : 'L'], sg = k === 'L' ? -1 : 1, q = (this.ph + (k === 'L' ? 0 : .5)) % 1, sp = this.sp, dx = this.v[0] / sp, dy = this.v[1] / sp;
    const way = Math.atan2(-dx, dy), side = wrap(way - this.face), ahead = Math.abs(side) < 1.75, half = Math.min(sp * T * duty, this.num('stride')) / 2, far = Math.max(this.long * .74, half + 30), glide = 1 - (half * 2) / Math.max(1, sp * T * duty);
    const hip = this.world([this.at('leg' + k)[0], 0]), bx = I.x + this.off.x * .8 + hip[0], by = I.y + this.off.y * .8 + hip[1];
    if (f.on) {
      f.x += this.v[0] * glide * h; f.y += this.v[1] * glide * h;
      const gone = Math.hypot(f.x - bx, f.y - by), late = gone > far && (f.x - bx) * dx + (f.y - by) * dy < 0;
      if ((q >= duty && q < duty + .3) || (late && (o.on || gone > far * 1.25)) || (gone > far * 1.3 && o.on) || gone > far * 1.6 || Math.abs(wrap(f.yaw - this.face)) > 1.2 && o.on) {
        this.lift(f, Math.max(.1, (1 - duty) * T), 0); f.early = q < duty; if (f.early) f.d = .24; this.next(k, f);
      } else {
        const u = q / duty; f.heel = mix(f.heel, (ahead ? 38 : 16) * this.go * sm(.5, 1, u) * cl(sp / 260, .4, 1), 1 - Math.exp(-h * 40)); f.yaw += wrap(this.face - f.yaw) * h * 1.2; return; }
    }
    f.u += h / f.d;
    const left = Math.max(0, 1 - f.u) * f.d, wv = this.world(this.way(this.t + left).map(x => x * this.num('sway') * .8)), wide = 9 + 3 * (1 - cl(sp / 335, 0, 1)), m = f.mess;
    const l = this.world([sg * wide + m[0], this.at('toe' + k)[1] * .5]), fwd = half * (1 + m[1]) + 4;
    let x = I.x + this.v[0] * left + wv[0] + l[0] + dx * fwd, y = I.y + this.v[1] * left + wv[1] + l[1] + dy * fwd;
    { const cx = I.x + this.v[0] * left + this.off.x * .7, cy = I.y + this.v[1] * left + this.off.y * .7, d = Math.hypot(x - cx, y - cy); if (d > far) { x = cx + ((x - cx) * far) / d; y = cy + ((y - cy) * far) / d; } }
    if (!f.land) f.land = { x, y, vx: 0, vy: 0 };
    else { const a = f.land; f.u -= (h / f.d) * cl(Math.hypot(a.x - x, a.y - y) / 45, 0, .85); /* she turned with this foot in the air: it takes a little longer to get there */ [a.x, a.vx] = spr(a.x - x, a.vx, 5.5, .95, h); [a.y, a.vy] = spr(a.y - y, a.vy, 5.5, .95, h); a.x += x; a.y += y; const q = Math.min(1, 900 / Math.hypot(a.vx, a.vy)); a.vx *= q; a.vy *= q; }
    const u = (f.u = Math.min(1, f.u)), e = u * u * (3 - 2 * u), H = mix(9, 23, cl(sp / 335, 0, 1)) * (f.drag ? .45 : 1);
    f.x = mix(f.from.x, f.land.x, e); f.y = mix(f.from.y, f.land.y, e); f.z = f.from.z * (1 - sm(0, .5, u)) + H * Math.sin(Math.PI * u ** .75);
    f.heel = mix(f.from.heel, (ahead ? 52 : 20) * cl(sp / 300, .3, 1), sm(0, .3, u)) * (1 - sm(.35, .85, u)) - (ahead ? 9 : 0) * sm(.7, 1, u);
    const yaw = this.face + cl(ahead ? side : wrap(side + Math.PI), -.8, .8) * .45 - sg * 7 * RAD + m[2] * RAD; f.yaw += cl(wrap(yaw - f.yaw) * Math.min(1, h / (left + h) * 1.4), -13 * h, 13 * h);
    if (u >= 1) this.down(k, f);
  }

  /* a new step: how uneven it is, and whether she trips over it. The step after a trip is a quick wide one that saves her */
  next(k, f) {
    const sg = k === 'L' ? -1 : 1, m = this.num('messy') * (this.I.hold ? .3 : 1), save = this.saves > 0; f.drag = 0; f.trip = 0;
    f.mess = [this.odd() * 8 * m, this.odd() * .3 * m, this.odd() * 13 * m]; this.beat = 1 + this.odd() * .16 * m;
    if (save) { this.saves--; f.mess[0] = sg * (12 + 6 * this.rnd()) * this.num('trip'); f.mess[1] = .3; this.beat = .93; }
    else if (this.num('trips') > 0 && this.sp > 110 && !this.I.hold && --this.tripIn <= 0) {
      this.tripIn = this.num('trips') * (.6 + .8 * this.rnd()); const r = this.rnd(), t = this.num('trip'); f.trip = r < .45 ? 'cross' : r < .8 ? 'toe' : 'back';
      if (f.trip === 'cross') f.mess = [-sg * 22 * t, .1, sg * 14]; // in front of the other foot
      else if (f.trip === 'toe') { f.drag = 1; f.mess = [sg * 3, -.75, 0]; } // the sandal catches on the street
      else { f.mess = [sg * 8, .55, -sg * 16]; this.beat = 1.22; } // she nearly sits down
    }
  }
  /* a foot comes down */
  down(k, f) {
    f.on = 1; f.z = 0; f.u = 0; this.count = (this.count || 0) + 1; const sg = k === 'L' ? -1 : 1, r = cl(this.sp / 335, 0, 1.3); this.dip[1] -= 55 * r * this.go;
    if (!f.trip) return;
    const t = this.num('trip'), p = { cross: [-sg * 115, 40], toe: [sg * 25, 150], back: [sg * 30, -125] }[f.trip], w = this.world(p);
    this.fall.kick(w[0] * t * 1.5, w[1] * t * 1.5); this.off.kick(w[0] * t * .75, w[1] * t * .75); this.dip[1] -= 85 * t; this.saves = 2;
    const g = this.num('loose') * t; this.arms.L.kick(-330 * g, -p[1] * 2 * g); this.arms.R.kick(330 * g, -p[1] * 2 * g); this.trips = (this.trips || 0) + 1; f.trip = 0;
  }

  /* one foot while she stands. It stays until her body has gone too far from it, then it takes one step after her */
  shuffle(k, h) {
    const f = this.feet[k], o = this.feet[k === 'L' ? 'R' : 'L'], g = this.goal(k);
    if (k === 'L' && (this.idleIn -= h) < 0 && !this.I.hold) { // nobody touched her
      this.idleIn = 2.2 + 3 * this.rnd(); const a = this.rnd() * TAU, r = this.num('trip') * 150; this.off.kick(Math.cos(a) * r, Math.sin(a) * r); this.fall.kick(Math.cos(a) * r * 1.1, Math.sin(a) * r * 1.1); }
    if (f.on) {
      const d = Math.hypot(f.x - g.x, f.y - g.y), tw = Math.abs(wrap(f.yaw - g.yaw));
      f.heel *= Math.exp(-h * 18);
      if ((d > 14 || tw > .6) && (o.on || (d > 40 && o.u > .5)) && !(o.on && Math.hypot(o.x - this.goal(o === this.feet.L ? 'L' : 'R').x, o.y - this.goal(o === this.feet.L ? 'L' : 'R').y) > d + 1)) { this.lift(f, cl(.28 + d * .0015, .28, .38), cl(3 + d * .16, 4, 10)); f.mess = [this.odd() * 4, this.odd() * 4, this.odd() * 8]; }
      return;
    }
    if (f.d > .3 || !f.high) { const z = f.z; this.lift(f, .17, Math.max(3, z * .5)); f.mess = [0, 0, 0]; f.trip = 0; }
    f.u = Math.min(1, f.u + h / f.d); const u = f.u, e = u * u * (3 - 2 * u), m = this.world(f.mess);
    const x = g.x + this.off.vx * .06 + m[0], y = g.y + this.off.vy * .06 + m[1], a = f.land || (f.land = { x, y, vx: 0, vy: 0 }); [a.x, a.vx] = spr(a.x - x, a.vx, 8, .95, h); [a.y, a.vy] = spr(a.y - y, a.vy, 8, .95, h); a.x += x; a.y += y;
    f.x = mix(f.from.x, a.x, e); f.y = mix(f.from.y, a.y, e); f.z = f.from.z * (1 - e) + f.high * Math.sin(Math.PI * u); f.heel = f.from.heel * (1 - e) + 16 * Math.sin(Math.PI * Math.min(1, u * 1.5)); f.yaw += cl(wrap(g.yaw + f.mess[2] * RAD - f.yaw) * Math.min(1, h / ((1 - u) * f.d + h) * 1.4), -13 * h, 13 * h);
    if (u >= 1) { f.on = 1; f.z = 0; f.high = 0; }
  }

  /* ---------- the recorded moves ---------- */
  moves(h, walks) {
    const a = this.act; a.t += h; a.k = Math.min(1, a.k + h / .7); const C = this.M.clips, long = c => (C[c].n - 1) / this.M.fps;
    if (a.t > long(a.clip) - .7 && !a.next) { a.next = a.clip === 'idle' && this.rnd() < .6 ? 'idle2' : 'idle'; a.was = { clip: a.clip, t: a.t }; a.clip = a.next; a.t = 0; a.k = 0; }
    if (a.next && a.k >= 1) a.next = null; if (a.was) a.was.t += h;
    const r = mix(1, 1.45, cl(this.fast, 0, 1.3)); this.wT += h * r; this.bT += h * r;
    const m = this.mine(...this.v), b = this.go * cl(-m[1] / 180, 0, 1); this.back += (b - this.back) * (1 - Math.exp(-h * 6));
    this.turned = mix(this.turned || 0, cl(Math.abs(this.hv) / 5, 0, 1), 1 - Math.exp(-h * 6));
  }
  /* one bone of one move at a time. The end runs into the start: the last fifth fades over */
  read(clip, t) {
    const C = this.M.clips[clip], n = C.n - 1, L = n / this.M.fps, j = this.M.bones.length, fade = L * .2, span = L - fade; t = ((t % span) + span) % span;
    const at = s => { const x = cl(s * this.M.fps, 0, n - 1e-4), i = Math.floor(x), k = x - i, q = []; for (let b = 0; b < j; b++) { const o = (i * j + b) * 4, p = o + j * 4; q.push(qnear(C.q.slice(o, o + 4), C.q.slice(p, p + 4), k)); } return { q, hips: [0, 1, 2].map(d => mix(C.hips[i * 3 + d], C.hips[i * 3 + 3 + d], k)) }; };
    const a = at(t + (t < fade ? 0 : 0)); return t < fade ? this.blend(at(span + t), a, sm(0, 1, t / fade)) : a;
  }
  blend(a, b, k) { return k <= .001 ? a : k >= .999 ? b : { q: a.q.map((q, i) => qnear(q, b.q[i], k)), hips: a.hips.map((x, i) => mix(x, b.hips[i], k)) }; }
  mocap() {
    const a = this.act, g = sm(0, 1, this.go); let p = null;
    if (g < 1) { p = this.read(a.clip, a.t); if (a.was && a.k < 1) p = this.blend(this.read(a.was.clip, a.was.t), p, sm(0, 1, a.k)); }
    if (g > 0) { let w = this.read('walk', this.wT); if (this.turned > .02) w = this.blend(w, this.read('turn', this.wT), this.turned * .8); if (this.back > .02) w = this.blend(w, this.blend(this.read('back', this.bT), this.read('reel', this.bT), sm(.3, 1, this.fast)), this.back); p = p ? this.blend(p, w, g) : w; }
    return p;
  }

  /* ---------- the whole body ---------- */
  solve(dt) {
    const I = this.I, p = this.mocap(), g = this.go, F = this.feet, H = this.at, S = this.num('loose'), D = (this.D = {}), d = {}; { const q = this.soft || p.q, k = 1 - Math.exp(-dt * 15); this.soft = p.q.map((a, i) => qnear(q[i], a, k)); } this.M.bones.forEach((n, i) => (d[n] = this.soft[i])); // a little late, so going from one move into another never snaps
    const f = this.mine(this.fall.x, this.fall.y), o = this.mine(this.off.x, this.off.y), foot = {}; for (const k of 'LR') foot[k] = this.mine(F[k].x - I.x, F[k].y - I.y);
    /* hips: some of the move's own turn, the side of the leg in front goes forward, the side of the leg in the air drops */
    const twist = cl((foot.R[1] - foot.L[1]) * .2, -15, 15) * mix(.4, 1, g), roll = cl(F.R.z - F.L.z, -14, 14) * .35;
    this.tw = mix(this.tw ?? twist, twist, 1 - Math.exp(-dt * 22)); this.rl = mix(this.rl ?? roll, roll, 1 - Math.exp(-dt * 16));
    D.hips = qm(tip(f[0] * .4, f[1] * .4), qm(qz(this.tw * RAD), qm(qa([0, 1, 0], -this.rl * RAD), qnear(I4, d.hips, mix(.9, .5, g)))));
    const more = { spine: qm(tip(f[0] * .15, f[1] * .15), qz(-this.tw * .5 * RAD)), spine1: qm(tip(f[0] * .2, f[1] * .2), qz(-this.tw * .55 * RAD)), chest: qm(tip(f[0] * .22, f[1] * .22), qz(-this.tw * .55 * RAD)),
      neck: tip(this.nod.x * .4 - f[0] * .2, this.nod.y * .4 - f[1] * .25), head: tip(this.nod.x * .6 - f[0] * .2, this.nod.y * .6 - f[1] * .45 - 9 * g) };
    const swing = cl((foot.R[1] - foot.L[1]) * .42, -30, 30) * g * S;
    for (const k of 'LR') { const sg = k === 'L' ? -1 : 1, a = this.arms[k]; more['arm' + k] = tip(a.x + sg * 5 * g, a.y * .7 + sg * -swing); more['fore' + k] = tip(a.x * .35, a.y * .5 + sg * -swing * .5 + 9 * g); }
    for (const [n, up] of CHAIN) { D[n] = qm(D[up], d[n]); if (more[n]) D[n] = qm(more[n], D[n]); }

    /* her hands stay out of her wide shorts: an arm that would go through them swings out around them */
    for (const k of 'LR') {
      let q = qv(D.hips, sub(H('spine'), H('hips'))); for (const [n, up] of [['spine1', 'spine'], ['chest', 'spine1'], ['shoulder' + k, 'chest'], ['arm' + k, 'shoulder' + k]]) q = add(q, qv(D[up], sub(H(n), H(up))));
      const j = q, e = add(j, qv(D['arm' + k], sub(H('fore' + k), H('arm' + k)))), w = add(e, qv(D['fore' + k], sub(H('hand' + k), H('fore' + k)))), t = add(w, qv(D['hand' + k], mul(unit(sub(H('hand' + k), H('fore' + k))), 13))), l = qv(qc(D.hips), t), sg = k === 'L' ? -1 : 1;
      const high = sm(-52, -34, l[2]) * (1 - sm(14, 30, l[2])), x = l[0], y = l[1] * 1.43, need = Math.max(0, 33 - Math.hypot(x, y)), front = l[1] > 0 ? 1 : -1;
      const way = unit([sg * Math.max(.6, Math.abs(x) / 33), front * .5 * Math.min(1, Math.abs(l[1]) / 10), 0]), want = [(way[0] * need * 1.15 + sg * Math.max(0, 20 - sg * x - need * .8)) * high, way[1] * need * high * 1.15, 0]; // and each on its own side of her
      const o0 = (this['out' + k] = lerp(this['out' + k] || [0, 0, 0], want, 1 - Math.exp(-dt * 16))); if (len(o0) < .05) continue;
      const to = add(t, qv(D.hips, o0)), c = turnTo(unit(sub(t, j)), unit(sub(to, j)));
      for (const n of ['arm', 'fore', 'hand']) D[n + k] = qm(c, D[n + k]);
    }

    /* how high her hips are: her knees are never quite straight, and both feet on the street have to be in reach */
    const run = cl(this.sp / 335, 0, 1.2) * g, still = 1 - g * .55, P = (this.hips = [H('hips')[0] + o[0] + p.hips[0] * this.high * still, H('hips')[1] + o[1] + p.hips[1] * this.high * still, this.high * (.985 - .035 * g + p.hips[2] * .8) - this.long * .012 * run + cl(this.dip[0], -13, 7) + this.air * this.num('hop')]);
    const ball = H('toeL')[2], sole = {}; let low = 0;
    for (const k of 'LR') {
      const q = F[k], yaw = wrap(q.yaw - this.face), y = qz(yaw), b = [foot[k][0], foot[k][1], q.z + ball], ank = sub(H('foot' + k), H('toe' + k)), heel = [ank[0], ank[1] - 8, 0], j = add(P, qv(D.hips, sub(H('leg' + k), H('hips')))), R = this.long * .985;
      const at = a => { const r = qm(y, qa([1, 0, 0], -a * RAD)); return a >= 0 ? [r, add(b, qv(r, ank))] : [r, add(add(b, qv(y, heel)), qv(r, sub(ank, heel)))]; };
      const need = a => { const e = at(a)[1], w = R * R - (e[0] - j[0]) ** 2 - (e[1] - j[1]) ** 2; return j[2] - e[2] - Math.sqrt(Math.max(0, w)); };
      let a = q.heel, best = 0; if (q.on || q.u > .8) for (let i = 0; i <= 14 && need(a + best) > 1; i++) best = i * 4; // first the heel comes up
      q.up = mix(q.up || 0, best, 1 - Math.exp(-dt * 30)); a += q.up; q.show = a = mix(q.show ?? a, a, 1 - Math.exp(-dt * 32)); if (q.on || q.u > .75) low = Math.max(low, need(a)); sole[k] = { at: at(a), yaw };
    }
    low = cl(low, 0, 15); const l = spr(this.low[0] - low, this.low[1], low > this.low[0] ? 7 : 3.5, .95, dt); this.low = [Math.max(0, low + l[0]), l[1]]; P[2] -= this.low[0];
    for (const k of 'LR') {
      const j = add(P, qv(D.hips, sub(H('leg' + k), H('hips')))), s = sole[k], sg = k === 'L' ? -1 : 1; let pole = qv(qz(cl(s.yaw, -1, 1) * .7), [sg * .1, 1, 0]); const w = this['knee' + k]; if (w) pole = unit(add(mul(w, Math.exp(-dt * 25)), mul(pole, 1 - Math.exp(-dt * 25)))); this['knee' + k] = pole;
      const [a, b, e] = this.limb(j, 'leg' + k, 'shin' + k, 'foot' + k, s.at[1], pole); D['leg' + k] = a; D['shin' + k] = b; D['foot' + k] = s.at[0]; this['miss' + k] = len(sub(e, s.at[1]));
    }
  }
  /* two bones from a joint to a place, the knee toward the pole */
  limb(P, up, mid, end, target, pole) {
    const r1 = sub(this.at(mid), this.at(up)), r2 = sub(this.at(end), this.at(mid)), [A, B] = this.leg, to = sub(target, P), l = len(to), G = (A + B) * .96, g = (A + B) * .04, n = Math.max(Math.abs(A - B) + .5, l > G ? G + g * (1 - Math.exp((G - l) / g)) : l) /* a knee never snaps straight */, d = unit(to), q = across(pole, d), c = cl((A * A + n * n - B * B) / (2 * A * n), -1, 1);
    const m = add(P, add(mul(d, A * c), mul(q, A * Math.sqrt(1 - c * c)))), e = add(P, mul(d, n)), frame = (x, k) => { x = unit(x); const z = across(k, x); return basis(x, cross(z, x), z); }, rest = cross(r1, [0, -1, 0]), now = mul(cross(d, q), -1);
    return [qm(frame(sub(m, P), now), qc(frame(r1, rest))), qm(frame(sub(e, m), now), qc(frame(r2, rest))), e];
  }

  apply(bones) {
    const D = this.D, k = this.I.k ?? 1, Q = {}; if (!D || k <= 0) return;
    for (const n of this.own) {
      const b = bones[n.name], u = n.up; if (!b) continue; const w = (Q[n.name] = qm(D[n.name], n.Q)), pq = Q[u.name] || u.Q, l = qm(qc(pq), w), h = b.quaternion;
      const r = k >= 1 ? l : qnear([h.x, h.y, h.z, h.w], l, k); h.set(r[0], r[1], r[2], r[3]);
      if (n.name === 'hips') { const t = mul(qv(qc(pq), sub(this.hips, u.P)), 1 / u.S), p = b.position; p.set(mix(p.x, t[0], k), mix(p.y, t[1], k), mix(p.z, t[2], k)); }
    }
  }
}
Tipsy.FEEL = FEEL;
Tipsy.math = { ...M, spr };
root.Tipsy = Tipsy;
if (typeof module !== 'undefined') module.exports = Tipsy;
})(typeof window !== 'undefined' ? window : globalThis);
