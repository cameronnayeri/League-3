/* A test bench for ground.js: Workshop, Champions, Ground surfaces. Loaded only when that is opened, no match uses it.
   It shows what a surface can do, not what any ability looks like. */
import * as Tar from './tar.js';
const VIEWS = [[0, 'Flat'], [1, 'Pooled edge'], [2, 'Normals'], [3, 'Reflective'], ['W', 'Tar W'], ['A', 'Tar A'], ['B', 'Tar B'], ['C', 'Tar C']];
const LAYOUTS = [['one', 'One'], ['lap', 'Three overlapping'], ['four', 'All four views'], ['many', 'Twenty four']];
const FIRST = { view: 3, layout: 'one', len: 600, wide: 220, turn: 0, edge: 34, edgeSize: 95, soft: 5, ripple: 3, bump: 240, flow: .12, mirror: .5, tall: 300, blur: .5, walls: .5, lamps: .6, sky: .12, shine: .8, heat: 0, speed: 0, seed: 1 };
const DIALS = [['len', 'Length', 50, 1500, 10], ['wide', 'Width', 20, 600, 5], ['turn', 'Direction (degrees)', -180, 180, 1], ['seed', 'Seed', 1, 50, 1],
  ['edge', 'Edge: how deep it is worn', 0, 100, 1], ['edgeSize', 'Edge: size of the bays', 20, 300, 5], ['soft', 'Edge: softness', 0, 60, 1],
  ['ripple', 'Surface: height', 0, 40, .5], ['bump', 'Surface: size of the bumps', 20, 500, 5], ['flow', 'Surface: how fast it moves', 0, 1, .01],
  ['mirror', 'Reflection: strength from above', 0, 1, .01], ['tall', 'Reflection: units of house that fit in', 50, 512, 10], ['blur', 'Reflection: blur', 0, 4, .1], ['walls', 'Reflection: brightness of walls', 0, 3, .05], ['lamps', 'Reflection: brightness of windows and signs', 0, 3, .05], ['sky', 'Reflection: brightness of the sky', 0, 3, .05], ['shine', 'Glint of lights', 0, 3, .05], ['heat', 'Glow where it is new', 0, 2, .05], ['speed', 'Forms at (units a second, 0 at once)', 0, 1500, 10]];
/* lights from effects (R.light in gfx.js): sliders, and what moves them */
const LIT = { many: 0, r: 380, power: 1.6, z: 90, color: '#4a9dff', move: 1, mix: 0 };
const LITDIALS = [['many', 'How many (8 shine at once)', 0, 16, 1], ['r', 'How far they reach', 50, 1200, 10], ['power', 'Power', 0, 6, .05], ['z', 'Height above the street', 5, 400, 5], ['move', 'They move', 0, 3, .05]];
const SPEC = { name: 'demo', fronts: true, params: { view: 0, edge: 0, soft: 0, ripple: 0, bump: 200, mirror: .5, tall: 300, heat: 0 },
  head: 'uniform float uEdgeSize, uFlow, uSpeed, uBlur, uWalls, uLamps, uSky, uShine;',
  height: 'return layers(at / p_bump + time * uFlow * vec2(0.4, 0.23), 2, strip.seed) * p_ripple;',
  surface: `float d = boxShape(uv - vec2(strip.len * 0.5, 0.0), vec2(strip.len, strip.wide) * 0.5, p_view < 0.5 ? 0.0 : 30.0);
  if (uSpeed > 0.0) d = max(d, uv.x - strip.age * uSpeed);
  if (p_view > 0.5) d = wornEdge(d, at, p_edge, uEdgeSize, strip.seed);
  s.alpha = coverage(d, p_view < 0.5 ? 0.0 : p_soft); s.base = vec3(0.012, 0.013, 0.02);
  vec3 n = surfaceNormal(at, uv, 3.0);
  if (p_view > 2.5) { vec3 here = vec3(at, vWorld.z); Front f = front(here, n, p_tall, uBlur); float k = fresnel(here, n, p_mirror);
    s.base += f.base * uWalls * k; s.glow += (f.glow * uLamps + skyColor() * f.sky * uSky) * k * s.alpha; if (lMany > 0) s.glow += lightShine(here, n, 60.0) * uShine * s.alpha; }
  else if (p_view > 1.5) { s.base = vec3(0.0); s.glow = pow(n * 0.5 + 0.5, vec3(2.2)) * s.alpha; } /* shown as the plain numbers, so level ground is the usual pale blue */
  if (p_heat > 0.0) s.glow += vec3(0.10, 0.45, 1.5) * p_heat * exp(-2.0 * max(0.0, ageAt(uv.x, strip.age, uSpeed))) * s.alpha;` };

/* h: what show.js lends. el, seg, dial, btn: parts of the panel. w(), me(), street: the match */
export function open(h) {
  const G = window.Ground.main;
  const W3 = window.__m.W3;
  const S = { ...FIRST };
  const at = { x: h.street.x - 40, y: h.street.y };
  const U = Object.fromEntries(
    ['uEdgeSize', 'uFlow', 'uSpeed', 'uBlur', 'uWalls', 'uLamps', 'uSky', 'uShine'].map(k => [k, { value: 0 }])
  );

  let born = null;
  let now = 0;
  let walkers = [];
  let churn = 0;
  const face = G.surface({ ...SPEC, uniforms: U });
  const tar = Tar.shared(G); /* the one Gimbal's W uses: changes here show there too */
  const isTar = () => typeof S.view === 'string' && S.view > '9';
  const out = h.el('pre', 'mut');
  out.style.cssText = 'white-space:pre-wrap;font:12px/1.5 monospace;margin:4px 0';

  const info = () => {
    const i = G.R.renderer.info;
    return { programs: i.programs.length, geometries: i.memory.geometries, textures: i.memory.textures };
  };

  const own = view => ({ view, edge: S.edge, soft: S.soft, ripple: S.ripple, bump: S.bump, mirror: S.mirror, tall: S.tall, heat: S.heat });
  function strips(t) {
    const a = (S.turn * Math.PI) / 180;
    const dx = Math.cos(a);
    const dy = Math.sin(a);
    const one = (x, y, view, seed, age, len = S.len, wide = S.wide) =>
      isTar()
        ? tar.strip({ x, y, dx, dy, len, wide, seed, age })
        : face.strip({ x, y, dx, dy, len, wide, seed, age, ...own(view) });
    if (S.layout === 'one') {
      one(at.x, at.y, S.view, S.seed, t);
    } else if (S.layout === 'four') {
      VIEWS.slice(0, 4).forEach(([v], i) => one(at.x, at.y + (1.5 - i) * (S.wide + 40), v, S.seed, t));
    } else if (S.layout === 'lap') {
      for (let i = 0; i < 3; i++) {
        one(at.x + i * 130, at.y + (i - 1) * 90, S.view, S.seed + i, t + (2 - i) * .5);
      }
    } // each half a second newer than the one before
    else {
      for (let i = 0; i < 24; i++) {
        one(at.x - 500 + (i % 4) * 330, at.y + 420 - Math.floor(i / 4) * 170, S.view, S.seed + i, t, 300, 150);
      }
    }
  }
  const L = { ...LIT };
  const MIX = ['#4a9dff', '#ff8a3c', '#b06cff', '#5dffb0'];

  function lights(t) {
    const a0 = (S.turn * Math.PI) / 180;
    const cx = at.x + (Math.cos(a0) * S.len) / 2;
    const cy = at.y + (Math.sin(a0) * S.len) / 2;
    for (let i = 0; i < L.many; i++) {
      const a = t * L.move * .8 + i * 2.4;
      const far = L.many > 1 ? 120 + i * 45 : 260 * Math.min(1, L.move);
      G.R.light({
        x: cx + Math.cos(a) * far,
        y: cy + Math.sin(a) * far * .6,
        z: L.z,
        r: L.r,
        power: L.power,
        color: L.mix ? MIX[i % 4] : L.color
      });
    }
  }

  const stop = G.paint(t => {
    now = t;
    lights(t);
    if (born == null) born = t;
    U.uEdgeSize.value = S.edgeSize;
    U.uFlow.value = S.flow;
    U.uSpeed.value = S.speed;
    U.uBlur.value = S.blur;
    U.uWalls.value = S.walls;
    U.uLamps.value = S.lamps;
    U.uSky.value = S.sky;
    U.uShine.value = S.shine;
    strips(t - born);

    walkers.forEach((u, i) => {
      u.x = u.px = at.x + 300 + Math.sin(t * .9 + i * 2.1) * 420;
      u.y = u.py = at.y + (i - 1) * 70;
      u.post = { x: u.x, y: u.y };
      u.hp = u.max;
    });

    if (churn > 0) {
      if (churn % 2) {
        G.churned.drop();
        G.churned = null;
      } else {
        G.churned = G.surface({ ...SPEC, name: 'churn', uniforms: U });
        G.churned.strip({ x: at.x, y: at.y, len: 100, wide: 60, ...own(3) });
      }
      if (!--churn) say('After 200 made and removed: ');
    }
  });
  let first = '';
  function say(s) {
    const i = info();
    out.textContent = `${first}${s}${i.programs} shader programs, ${i.geometries} shapes, ${i.textures} pictures`;
  }
  const tarBox = h.el('div', 'layers');
  function tarDials() {
    tarBox.replaceChildren(
      h.el('h3', '', `Tar ${S.view}: ${Tar.LOOKS[S.view].name}`),
      ...Object.entries(Tar.DIALS).map(([k, [n, a, b, s]]) =>
        h.dial(
          n,
          a,
          b,
          s,
          '',
          () => tar.get(k),
          v => tar.set(k, v),
          () => Tar.LOOKS[S.view][k]
        )
      ),
      h.btn(
        'Copy these numbers',
        () =>
          navigator.clipboard &&
          navigator.clipboard.writeText(
            JSON.stringify(Object.fromEntries(Object.keys(Tar.DIALS).map(k => [k, tar.get(k)])))
          )
      )
    );
  }
  const box = h.el('div', 'layers');
  const mood = () => W3.look.mood;
  box.append(
    h.el('p', 'mut', 'A test bench for the engine, not the look of any ability.'),
    h.seg(
      VIEWS,
      () => S.view,
      v => {
        S.view = v;
        if (!isTar()) tar.look('W');
        if (isTar()) {
          tar.look(v);
          tarDials();
        }
      }
    ),
    tarBox,
    h.seg(
      LAYOUTS,
      () => S.layout,
      v => {
        S.layout = v;
      }
    ),
    h.btn('Put it here, the way I face', () => {
      const u = h.me();
      at.x = u.x;
      at.y = u.y;
      S.turn = Math.round((Math.atan2(u.fy, u.fx) * 180) / Math.PI);
      born = null;
    }),
    h.btn('Start again', () => {
      born = null;
    }),
    h.btn('Champions walk over it, or stop', () => {
      if (walkers.length) {
        for (const u of walkers) h.w().leave(u);
        walkers = [];
      } else {
        walkers = ['clobber', 'smokey', 'snorkel'].map(k => h.w().hack.dummy(at.x, at.y, k));
      }
    }),
    h.el('h3', '', 'Time'),
    h.seg(
      [[0, 'Running'], [1, 'Paused']],
      () => +S.held || 0,
      v => {
        S.held = v;
        window.CAP.pause(!!v);
      }
    ),
    h.el('h3', '', 'Mood'),
    h.seg(
      Object.keys(W3.MOODS).map(k => [k, k]),
      () => Object.keys(W3.MOODS).find(k => W3.MOODS[k].time === mood().time),
      k => Object.assign(mood(), W3.MOODS[k])
    ),
    h.el('h3', '', 'Numbers'),
    ...DIALS.map(([k, n, a, b, s]) =>
      h.dial(
        n,
        a,
        b,
        s,
        '',
        () => S[k],
        v => {
          S[k] = v;
        },
        () => FIRST[k]
      )
    ),
    h.el('h3', '', 'Lights'),
    h.seg(
      [[0, 'One colour'], [1, 'Mixed']],
      () => L.mix,
      v => {
        L.mix = +v;
      }
    ),
    ...LITDIALS.map(([k, n, a, b, s]) =>
      h.dial(
        n,
        a,
        b,
        s,
        '',
        () => L[k],
        v => {
          L[k] = v;
        },
        () => LIT[k]
      )
    ),
    (() => {
      const l = h.el('label', 'chk', 'Colour');
      const i = h.el('input');
      i.type = 'color';
      i.value = L.color;
      i.oninput = () => {
        L.color = i.value;
      };
      l.prepend(i);
      return l;
    })(),
    h.el('h3', '', 'Leaks'),
    h.btn('Make and remove 200 surfaces', () => {
      const i = info();
      first = `Before: ${i.programs} programs, ${i.geometries} shapes, ${i.textures} pictures\n`;
      churn = 400;
    }),
    out
  );

  return {
    box,
    S,
    L,
    at,
    tar,
    tarDials,
    face,
    info,
    photos: G.photos,
    restart() {
      born = null;
    },
    close() {
      stop();
      face.drop();
      tar.look('W');
      if (G.churned) G.churned.drop();
      G.churned = null;
      for (const u of walkers) h.w().leave(u);
      if (S.held) window.CAP.pause(false);
      box.remove();
    }
  };
}
