'use strict';
/* How hits feel: sparks, trails, and the way a unit flashes, freezes and flinches. Looks only, no rules: nothing here changes where anyone is or what they can do.
   world.js asks for effects and draws them, game.js tells world.js what happened.

   The style: flat shapes with hard edges. They start white, turn to the character's colour, then to a darker one, and shrink instead of fading.
   Every number players can slide is in LIST. They show up on the champions page (Workshop, Champions) and are kept in this browser.
   STYLE holds the colours of each champion's hits: white part, middle, dark end. */
window.Juice = (() => {
  const LIST = [
    // key, name, start, min, max, step, unit
    ['freeze', 'Freeze on hit', 35, 0, 150, 5, 'ms'],
    ['flash', 'White flash', 55, 0, 200, 5, 'ms'],
    ['flinch', 'Flinch', 100, 0, 300, 10, '%'],
    ['sparks', 'Sparks', 100, 0, 300, 10, '%'],
    ['trail', 'Arrow trail', 100, 0, 300, 10, '%'],
    ['recoil', 'Recoil when shooting', 100, 0, 300, 10, '%'],
    ['kill', 'Last hit burst', 100, 0, 300, 10, '%'],
    ['shake', 'Screen shake', 100, 0, 300, 10, '%'],
    ['numbers', 'Number size', 100, 50, 200, 10, '%'],
    ['steps', 'Running step speed', 100, 50, 170, 5, '%'],
    ['lean', 'Extra lean when running', 0, -10, 25, 1, 'deg']
  ];
  /* Versions to choose between by playing, also on the effects page: key, name, [what it stands for, name on the
     button]. The first one is what everyone gets */
  const PICKS = [ ['areas', 'Show hit areas', [['', 'Off'], ['on', 'On']]] ];
  const P = Object.fromEntries(PICKS.map(([k, , of]) => [k, of[0][0]]));
  try {
    const k = JSON.parse(localStorage.picks || '{}');
    for (const [n, , of] of PICKS) if (of.some(q => q[0] === k[n])) P[n] = k[n];
  } catch {}
  /* the look picked for Eon's Q changes all of it, not only what flies */
  const pick = (k, v) => {
    const q = PICKS.find(q => q[0] === k);
    if (!q || !q[2].some(o => o[0] === v)) return;
    P[k] = v;
    try {
      localStorage.picks = JSON.stringify(P);
    } catch {}
  };

  const FIRST = Object.fromEntries(LIST.map(q => [q[0], q[2]]));
  const J = { ...FIRST };
  try {
    const k = JSON.parse(localStorage.juice || '{}');
    for (const q of LIST) {
      if (Number.isFinite(k[q[0]])) J[q[0]] = Math.min(q[4], Math.max(q[3], k[q[0]]));
    }
  } catch {}

  const set = (k, v) => {
    J[k] = v;
    keep();
  };
  const keep = () => {
    try {
      localStorage.juice = JSON.stringify(
        Object.fromEntries(LIST.filter(q => J[q[0]] !== q[2]).map(q => [q[0], J[q[0]]]))
      );
    } catch {}
  };

  const STYLE = { eon: [['#ffffff', '#a9ecff', '#4fb4ea'], ['#ffffff', '#ffb9a6', '#f0604c']], clobber: [['#ffffff', '#ffe27a', '#ff9d3c'], ['#ffffff', '#ffe27a', '#ff7a3c']] };
  const styleOf = (key, team) => (STYLE[key] || STYLE.eon)[team ? 1 : 0];
  const TEAMS = [['#dfe9ff', '#3f6fe0', '#284a9e'], ['#ffe3dd', '#d9483c', '#932e26']];

  /* R is the drawing from gfx.js, pitch how steeply the game camera looks down */
  function create(R, pitch) {
    const B = R.shards();
    const rgb = new Map();
    const col = c => {
      let v = rgb.get(c);
      if (!v) rgb.set(c, (v = Gfx.hex(c)));
      return v;
    };
    const rnd = (a, b) => a + Math.random() * (b - a);

    // up on the screen, and into it
    const UP = [0, Math.sin(pitch), Math.cos(pitch)];
    const VIEW = [0, Math.cos(pitch), -Math.sin(pitch)];

    const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const norm = v => {
      const l = Math.hypot(v[0], v[1], v[2]) || 1;
      return [v[0] / l, v[1] / l, v[2] / l];
    };
    /* a point of the screen plane around p, d units closer to the camera */
    const on = (p, x, y, d = 0) => [
      p[0] + x - VIEW[0] * d,
      p[1] + UP[1] * y - VIEW[1] * d,
      p[2] + UP[2] * y - VIEW[2] * d
    ];

    let L = [];
    const trails = new Map();
    const add = o => {
      if (L.length < 420) L.push({ t: 0, ...o });
      return o;
    };
    const shade = (c, k) => c[k < .22 ? 0 : k < .6 ? 1 : 2];

    /* ---------- the pieces ---------- */
    const DRAW = {
      /* a splinter of light that points the way it flies */
      shard(o, k) {
        const v = Math.hypot(...o.v);
        const a = v > 1 ? norm(o.v) : o.a || [0, 1, 0];
        const s = norm(cross(a, VIEW));
        const q = o.s * (1 - k) ** .7;
        const len = q * (1 + Math.min(1.6, v / 420));
        const w = q * .24;
        const c = col(shade(o.c, k));
        const p = o.p;
        const at = (l, m) => [p[0] + a[0] * l + s[0] * m, p[1] + a[1] * l + s[1] * m, p[2] + a[2] * l + s[2] * m];
        B.tri(at(len * .4, 0), at(len * .1, w), at(len * .1, -w), c);
        B.tri(at(-len * .6, 0), at(len * .1, -w), at(len * .1, w), c);
      },
      /* a four pointed flash facing the player, the white one inside a coloured one */
      star(o, k) {
        const q = o.s * (k < .25 ? .75 + k : 1 - (k - .25) / .75);
        const one = (s, c, d) => {
          const m = on(o.p, 0, 0, d);
          const e = i => {
            const a = o.r + (i * Math.PI) / 4;
            const r = i % 2 ? s * .2 : s * (i % 4 ? .72 : 1);
            return on(o.p, Math.cos(a) * r, Math.sin(a) * r, d);
          };
          for (let i = 0; i < 8; i++) B.tri(m, e(i), e(i + 1), c);
        };
        one(q * 1.35, col(o.c[1]), 12);
        one(q * .8, col(o.c[0]), 16);
      },
      /* a ring that runs outward and gets thin. flat lies on the street */
      ring(o, k) {
        if (o.w * (1 - k) ** .6 < 4) return;
        const e = 1 - (1 - k) ** 3;
        const r = o.r0 + (o.r1 - o.r0) * e;
        const w = o.w * (1 - k) ** .6;
        const c = col(k < .3 ? o.c[0] : o.c[1]);
        const n = 22;
        const at = (i, r) => {
          const a = (i / n) * 6.2832;
          const x = Math.cos(a) * r;
          const y = Math.sin(a) * r;
          return o.flat ? [o.p[0] + x, o.p[1] + y, o.p[2]] : on(o.p, x, y, 8);
        };
        for (let i = 0; i < n; i++) {
          const a = at(i, r);
          const b = at(i + 1, r);
          const d = at(i + 1, r - w);
          const f = at(i, r - w);
          B.tri(a, b, d, c);
          B.tri(a, d, f, c);
        }
      },
      /* a broken off piece: three sided, tumbling, it falls and bounces */
      chunk(o, k) {
        const q = o.s * (k > .65 ? (1 - k) / .35 : 1);
        const A = o.r + o.spin * o.t;
        const b = A * .7;
        const ca = Math.cos(A);
        const sa = Math.sin(A);
        const cb = Math.cos(b);
        const sb = Math.sin(b);
        const P = [[0, 0, 1], [.94, 0, -.33], [-.47, .82, -.33], [-.47, -.82, -.33]].map(v => {
          const x = v[0] * ca - v[1] * sa;
          const y = v[0] * sa + v[1] * ca;
          const z = v[2];
          return [o.p[0] + (x * cb + z * sb) * q, o.p[1] + y * q, o.p[2] + (z * cb - x * sb) * q];
        });
        const c = o.t < .05 ? [0, 0, 0, 0] : [1, 2, 1, 2];
        [[0, 1, 2], [0, 2, 3], [0, 3, 1], [1, 3, 2]].forEach((f, i) =>
          B.tri(P[f[0]], P[f[1]], P[f[2]], col(o.c[c[i]]))
        );
      }
    };
    const shard = (p, v, s, life, c, o) => add({ k: 'shard', p: [...p], v, s, life, c, drag: 6, g: 0, ...o });
    const star = (p, s, life, c, r = rnd(0, .8)) => add({ k: 'star', p: [...p], s, life, c, r });
    const ring = (p, r0, r1, w, life, c, flat) => add({ k: 'ring', p: [...p], r0, r1, w, life, c, flat });

    /* ---------- what can happen ---------- */
    /* something lands: it came flying along (dx, dy). Most of the sparks leave on the far side, as if it went through.
       power 1 is a basic attack */
    function impact(p, dx, dy, power, c, plain) {
      const n = Math.round(((4 + 4 * power) * J.sparks) / 100);
      const a0 = Math.atan2(dy, dx);
      if (J.sparks > 0) star(p, 26 + 16 * power, .09 + .02 * power, c);

      for (let i = 0; i < n; i++) {
        const back = i % 5 === 4;
        const a = a0 + (back ? Math.PI : 0) + rnd(-.5, .5);
        const v = rnd(380, 820) * (.7 + .3 * power) * (back ? .5 : 1);
        shard(
          [p[0] + Math.cos(a) * 14, p[1] + Math.sin(a) * 14, p[2]],
          [Math.cos(a) * v, Math.sin(a) * v, rnd(-60, 260)],
          rnd(24, 40) * (.75 + .25 * power),
          rnd(.13, .24),
          c
        );
      }

      if (power > 1.4 && !plain && J.sparks > 0) ring(p, 14, 46 + 22 * power, 11, .2, c);
    }
    /* it leaves the bow */
    function muzzle(p, dx, dy, power, c) {
      const a0 = Math.atan2(dy, dx);
      if (J.sparks <= 0) return;
      star(p, 18 + 10 * power, .07, c, 0);
      for (let i = 0; i < Math.round((3 * J.sparks) / 100); i++) {
        const a = a0 + rnd(-.75, .75);
        const v = rnd(240, 460);
        shard(p, [Math.cos(a) * v, Math.sin(a) * v, rnd(-20, 120)], rnd(14, 24), rnd(.1, .16), c);
      }
    }
    /* light pulled toward the bow while it is drawn. full goes from 0 to 1 */
    function gather(p, full, force, c) {
      if (J.sparks <= 0) return;
      if (Math.random() < .5) {
        const a = rnd(0, 6.283);
        const r = rnd(34, 58);
        const q = on(p, Math.cos(a) * r, Math.sin(a) * r, 6);
        const l = .11;
        shard(q, [(p[0] - q[0]) / l, (p[1] - q[1]) / l, (p[2] - q[2]) / l], 13 + force * 1.5, l, c, { drag: 0 });
      }
      const s = (6 + 9 * full) * (1 + force * .12);
      const m = on(p, 0, 0, 10);
      const w = col(c[0]);
      const e = i => {
        const r = i % 2 ? s * .26 : s * 1.3;
        return on(p, Math.cos(i * .7854) * r, Math.sin(i * .7854) * r, 10);
      };
      for (let i = 0; i < 8; i++) B.tri(m, e(i), e(i + 1), w);
    }
    /* a body breaks apart, away from the last hit. big for your own last hits */
    function shatter(p, dx, dy, size, c, big, light) {
      const k = big ? J.kill / 100 : .5;
      const n = Math.round((big ? 9 : 5) * Math.min(2, k) * Math.max(.8, size));
      for (let i = 0; i < n; i++) {
        const a = rnd(0, 6.283);
        const v = rnd(60, 190);
        const f = big ? rnd(140, 340) : rnd(30, 110);
        add({
          k: 'chunk',
          p: [p[0] + rnd(-14, 14), p[1] + rnd(-14, 14), p[2] + rnd(-18, 26)],
          v: [Math.cos(a) * v + dx * f, Math.sin(a) * v + dy * f, rnd(140, 380)],
          s: rnd(9, 17) * size,
          life: rnd(.38, .6),
          c,
          drag: .6,
          g: 1500,
          r: rnd(0, 6),
          spin: rnd(-14, 14)
        });
      }

      if (big && J.kill > 0) {
        const q = Math.min(1.6, k) * size;
        star(p, 62 * q, .12, light);
        ring(p, 18, 70 * q, 20, .17, light);
        for (let i = 0; i < 6 * k; i++) {
          const a = (i / (6 * k)) * 6.283 + rnd(-.2, .2);
          const v = rnd(380, 560);
          shard(p, [Math.cos(a) * v, Math.sin(a) * v, rnd(40, 240)], rnd(24, 36), rnd(.16, .24), light);
        }
      }
    }

    /* ---------- trails: a ribbon behind anything that flies ---------- */
    function trail(id, p, c, width, long) {
      let t = trails.get(id);
      if (!t) trails.set(id, (t = { pts: [], c }));
      t.seen = 1;
      t.width = width;
      t.long = (long * J.trail) / 100;
      const l = t.pts[0];
      if (!l || Math.hypot(p[0] - l[0], p[1] - l[1], p[2] - l[2]) > 12) {
        t.pts.unshift(p);
      } else {
        t.pts[0] = p;
      }
    }

    function ribbon(t, dt) {
      if (!t.seen) t.long -= dt * 5200;
      t.seen = 0;
      let d = 0;
      const P = [];
      for (let i = 0; i < t.pts.length; i++) {
        const p = t.pts[i];
        const q = t.pts[i - 1];
        if (q) {
          const l = Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
          if (d + l > t.long) {
            const k = Math.max(0, (t.long - d) / (l || 1));
            P.push([q.map((v, j) => v + (p[j] - v) * k), t.long]);
            break;
          }
          d += l;
        }
        P.push([p, d]);
      }
      t.pts.length = Math.min(t.pts.length, P.length);
      if (t.long <= 0 || P.length < 2) return t.long > 0;

      const full = Math.max(40, Math.min(t.long, P[P.length - 1][1]));
      const side = P.map((q, i) => {
        const a = P[Math.max(0, i - 1)][0];
        const b = P[Math.min(P.length - 1, i + 1)][0];
        return norm(cross([a[0] - b[0], a[1] - b[1], a[2] - b[2]], VIEW));
      });

      const strip = (w, c, part, up) => {
        for (let i = 0; i + 1 < P.length; i++) {
          const e = (j, s) => {
            const [p, d] = P[j];
            const k = Math.max(0, 1 - d / (full * part)) * w * s;
            return [p[0] + side[j][0] * k, p[1] + side[j][1] * k - VIEW[1] * up, p[2] + side[j][2] * k - VIEW[2] * up];
          };
          if (P[i][1] > full * part) break;
          const a = e(i, 1);
          const b = e(i, -1);
          const f = e(i + 1, 1);
          const g = e(i + 1, -1);
          B.tri(a, b, f, c);
          B.tri(b, g, f, c);
        }
      };
      strip(t.width, col(t.c[2]), 1, 0);
      strip(t.width * .66, col(t.c[1]), .75, 2);
      strip(t.width * .34, col(t.c[0]), .5, 4);
      return true;
    }

    /* ---------- how a unit takes a hit. s is what world.js remembers about it ---------- */
    function struck(s, dx, dy, power) {
      if (s.hx) {
        s.hx.keep = s.hx.out;
      }
      s.hx = {
        t: 0,
        dx,
        dy,
        p: (power * J.flinch) / 100,
        freeze: (J.freeze / 1000) * (.6 + .4 * power),
        flash: (J.flash / 1000) * (.7 + .3 * power),
        x: null,
        y: null,
        keep: s.hx && s.hx.keep
      };
    }
    /* where to draw it and how. x and y are where it really is */
    const still = { x: 0, y: 0, flash: 0 };
    function body(s, x, y, dt) {
      const h = s.hx;
      if (!h) {
        still.x = x;
        still.y = y;
        return still;
      }
      h.t += dt;
      const held = h.t < h.freeze;
      if (h.x == null) {
        h.x = x;
        h.y = y;
      }
      if (held && Math.hypot(x - h.x, y - h.y) < 60) {
        h.ox = h.x - x;
        h.oy = h.y - y;
      } else {
        const k = Math.exp(-dt * 26);
        h.ox = (h.ox || 0) * k;
        h.oy = (h.oy || 0) * k;
      }

      const t = Math.max(0, h.t - h.freeze);
      const back = Math.exp(-t * 15);
      const wob = back * Math.cos(t * 22);
      const far = 15 * h.p * back;
      const jit = held ? (Math.floor(h.t * 60) % 2 ? 2.5 : -2.5) * Math.min(1.5, h.p) : 0;
      if (t > .4) s.hx = null;
      return {
        x: x + h.ox + h.dx * far - h.dy * jit,
        y: y + h.oy + h.dy * far + h.dx * jit,
        held,
        flash: h.t < h.flash ? 1 : Math.max(0, 1 - (h.t - h.flash) / .05) * .7,
        flashColor: h.c,
        lean: [h.dx, h.dy, .3 * Math.min(2, h.p) * wob],
        squash: .1 * Math.min(2, h.p) * wob
      };
    }

    function step(dt) {
      for (const [id, t] of trails) if (!ribbon(t, dt)) trails.delete(id);
      for (const o of L) {
        o.t += dt;
        const k = o.t / o.life;
        if (k >= 1) continue;
        if (o.v) {
          o.p[0] += o.v[0] * dt;
          o.p[1] += o.v[1] * dt;
          o.p[2] += o.v[2] * dt;
          const q = Math.exp(-o.drag * dt);
          o.v[0] *= q;
          o.v[1] *= q;
          o.v[2] = o.v[2] * q - o.g * dt;
          if (o.g && o.p[2] < o.s * .5) {
            o.p[2] = o.s * .5;
            o.v[2] = Math.abs(o.v[2]) * .38;
            o.v[0] *= .6;
            o.v[1] *= .6;
            o.spin *= .5;
          }
        }
        DRAW[o.k](o, k);
      }
      L = L.filter(o => o.t < o.life);
      B.end();
    }

    return {
      model: B.model,
      begin: B.begin,
      step,
      impact,
      muzzle,
      gather,
      shatter,
      trail,
      struck,
      body,
      star,
      ring,
      shard,
      clear() {
        L = [];
        trails.clear();
      }
    };
  }

  return {
    LIST,
    FIRST,
    J,
    PICKS,
    P,
    pick,
    set,
    reset() {
      Object.assign(J, FIRST);
      keep();
    },
    styleOf,
    TEAMS,
    create
  };
})();
