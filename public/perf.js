/* Where the time goes: while the page loads, in every picture and in every step of the rules. It is always recording, that costs next to nothing,
   so a slow moment can be explained after it happened. speed.js shows it (F8 in the game), `npm run bench` measures with it. The server uses it too.

   Perf.in('Rules'); ...; Perf.out();     the time in between is Rules'. A part inside another part takes its time away from the outer one
   Perf.span('Street', () => ...)         one piece of work while loading, for the timeline
   Perf.mark('First picture')             a moment, kept once
   A part must always be closed: an early return between in() and out() is a bug. frame() puts it right again and counts it in `lost` */
(root => {
const now = () => performance.now();
const KEEP = 600; // pictures that are remembered, 5 to 10 seconds

const make = () => {
  const names = []; // the parts, in the order they first came up
  const index = new Map();
  let sum = new Float64Array(64); // ms of each part in this picture
  const stack = [];
  let from = 0; // since when the innermost part is running

  const at = n => {
    let i = index.get(n);
    if (i == null) {
      index.set(n, (i = names.length));
      names.push(n);
    }
    return i;
  };
  const enter = n => {
    const t = now();
    if (stack.length) sum[stack[stack.length - 1]] += t - from;
    stack.push(at(n));
    from = t;
  };
  const leave = () => {
    const t = now();
    if (!stack.length) return;
    sum[stack.pop()] += t - from;
    from = t;
  };

  /* ---------- pictures. ring[i]: { at, gap (since the picture before), js (our own work), parts (ms, in the order of names) } */
  const ring = [];
  let head = 0;
  let began = 0;
  let last = 0;
  const slow = []; // pictures that took longer than 50 ms, with what they were doing
  const P = {
    names,
    slow,
    lost: 0,
    in: enter,
    out: leave,
    /* start and end of one picture. t: the time the browser gives it */
    frame(t) {
      if (stack.length) {
        P.lost++;
        stack.length = 0;
      }
      sum.fill(0);
      began = now();
      P.gap = last ? t - last : 0;
      last = t;
    },
    done() {
      const f = { at: began, gap: P.gap, js: now() - began, parts: sum.slice(0, names.length) };
      if (ring.length < KEEP) ring.push(f);
      else ring[head] = f;
      head = (head + 1) % KEEP;
      if (Math.max(f.js, f.gap) > 50 && f.gap < 5000) {
        const top = names.map((n, i) => [n, f.parts[i]]).sort((a, b) => b[1] - a[1]).slice(0, 3).filter(q => q[1] > 2);
        slow.push({ at: f.at, ms: Math.max(f.js, f.gap), js: f.js, top });
        if (slow.length > 60) slow.shift();
      }
    },
    /* the last n pictures, oldest first */
    pictures(n = KEEP) {
      const all = ring.length < KEEP ? ring.slice() : ring.slice(head).concat(ring.slice(0, head));
      return all.slice(-n);
    },
    clear() {
      ring.length = head = 0;
      slow.length = 0;
    }
  };
  return P;
};

const P = make();

/* ---------- loading: pieces of work and moments, in ms since the page was opened */
const bits = [];
P.bits = bits;
P.marks = {};
P.note = (kind, name, at, ms) => {
  if (bits.length < 2000) bits.push({ kind, name, at, ms });
};
P.span = (name, f, kind = 'work') => {
  const t = now();
  try {
    return f();
  } finally {
    P.note(kind, name, t, now() - t);
  }
};
P.mark = name => {
  if (!(name in P.marks)) P.marks[name] = now();
};

/* the average and the worst of some pictures, as plain numbers. ms: how long our own work took, gap: from picture to picture */
P.sum = (list = P.pictures()) => {
  const n = list.length;
  if (!n) return null;
  const of = (k, p) => {
    const a = list.map(f => f[k]).sort((x, y) => x - y);
    return a[Math.min(n - 1, Math.floor(n * p))];
  };
  const mean = k => list.reduce((s, f) => s + f[k], 0) / n;
  return {
    n,
    fps: 1000 / (mean('gap') || 1e9),
    gap: { mean: mean('gap'), p99: of('gap', .99), worst: of('gap', 1) },
    js: { mean: mean('js'), p99: of('js', .99), worst: of('js', 1) },
    parts: P.names
      .map((name, i) => ({
        name,
        mean: list.reduce((s, f) => s + (f.parts[i] || 0), 0) / n,
        worst: list.reduce((s, f) => Math.max(s, f.parts[i] || 0), 0)
      }))
      .filter(q => q.worst > 0)
      .sort((a, b) => b.mean - a.mean)
  };
};

/* the graphics card has to translate every shader before it can be used, and in Firefox the page stands still for it. Here the wait is measured where
   three.js asks if one is ready, and it gets the name of its material. One that got ready while nobody waited is noted in gfx.js, as 'behind' */
if (typeof WebGL2RenderingContext !== 'undefined') {
  const G = WebGL2RenderingContext.prototype;
  const text = new WeakMap();
  const name = new WeakMap();
  const { shaderSource, attachShader, getProgramInfoLog } = G;
  G.shaderSource = function (s, t) {
    const m = /#define SHADER_NAME (.+)/.exec(t);
    const kind = /SHADER_TYPE (\w+)/.exec(t)?.[1];
    text.set(s, m ? m[1] : kind === 'MeshBasicMaterial' ? 'Models and houses' : kind || 'no name');
    return shaderSource.call(this, s, t);
  };
  G.attachShader = function (p, s) {
    name.set(p, text.get(s));
    return attachShader.call(this, p, s);
  };
  P.shader = p => name.get(p);
  G.getProgramInfoLog = function (p) {
    const t = now();
    const r = getProgramInfoLog.call(this, p);
    P.note('shader', name.get(p) || 'no name', t, now() - t);
    return r;
  };
}

root.Perf = P;
if (typeof module !== 'undefined') module.exports = P;
})(typeof window !== 'undefined' ? window : globalThis);
