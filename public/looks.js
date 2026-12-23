/* Looks for the whole game: the finished picture (streets, champions, effects) goes through one more shader before it reaches the screen.
   Off unless somebody picks one: then nothing here runs. Bars, numbers and menus are other canvases and never change.
   How: gfx.js draws as always, begin() says whether the numbered picture (who is inked, and how deep everything is) must cover the whole
   screen, end() copies the finished picture off the canvas and draws it back through the shader. So no other shader has to know about this.
   A new look: a block in LOOKS. main() gets the picture as it is on the screen (sRGB) and sets `c`.
     ids: 1    it needs who() (a champion, minion or tower is there) or edge() (lines round everything). Costs a full numbered picture
     glow: n   it needs glow(uv): what is brighter than n, blurred
     brush: 1  it needs paint(uv): the picture in strokes of a brush */
import * as THREE from 'three';

const VS = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';

const HEAD = `precision highp float;
uniform sampler2D pic, idT, depT, glowT, brushT; uniform vec2 res; uniform float pr, time; uniform vec4 hole; varying vec2 vUv;
const vec3 LW = vec3(.299, .587, .114);
vec3 at(vec2 p) { return texture2D(pic, p).rgb; }
float lum(vec3 c) { return dot(c, LW); }
vec3 sat(vec3 c, float k) { return mix(vec3(lum(c)), c, k); }
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x), mix(hash(i + vec2(0., 1.)), hash(i + 1.), f.x), f.y); }
vec3 glow(vec2 p) { return texture2D(glowT, p).rgb; }
vec3 paint(vec2 p) { return texture2D(brushT, p).rgb; }
/* 1 on whoever has an ink line: champions, minions, camps, coins */
float who(vec2 p) { return step(.002, texture2D(idT, p).r); }
/* the same with his ink line, w pixels further out */
float wide(vec2 p, float w) { vec2 e = w * pr / res, f = e * .7; return max(max(max(who(p), who(p + vec2(e.x, 0.))), max(who(p - vec2(e.x, 0.)), who(p + vec2(0., e.y)))), max(max(who(p - vec2(0., e.y)), who(p + f)), max(max(who(p - f), who(p + vec2(f.x, -f.y))), who(p + vec2(-f.x, f.y))))); }
/* depth as it is stored is flat over any flat surface, whatever the angle, so only real edges bend it */
float dep(vec2 p) { return 1. - texture2D(depT, p).r; }
float bend(vec2 p, vec2 w) { float c = dep(p), a = dep(p + vec2(w.x, 0.)) + dep(p - vec2(w.x, 0.)) - 2. * c, b = dep(p + vec2(0., w.y)) + dep(p - vec2(0., w.y)) - 2. * c;
  /* the hole in a building in front of you is a pattern of dots, not edges */
  vec2 h = (p - hole.xy) * vec2(res.x / res.y, .8); float out_ = hole.w > 0. ? smoothstep(1., 1.12, length(h) / hole.w) : 1.;
  return out_ * max(abs(a), abs(b)) / max(c, 1e-5); }
/* a line w pixels wide round everything, smooth because it looks four times */
float edge(vec2 p, float w, float from) { vec2 q = w * pr * .5 / res, s = q * .5; float e = 0.;
  e += smoothstep(from, from * 2.2, bend(p + s * vec2(.5, 1.), q)); e += smoothstep(from, from * 2.2, bend(p + s * vec2(-1., .5), q));
  e += smoothstep(from, from * 2.2, bend(p + s * vec2(-.5, -1.), q)); e += smoothstep(from, from * 2.2, bend(p + s * vec2(1., -.5), q)); return e * .25; }
/* small patterns become one flat color, edges stay */
vec3 flatten(vec2 p, float r) { vec3 c = at(p), s = c; float n = 1.;
  for (int i = 0; i < 12; i++) { float a = float(i) * 2.399, d = sqrt((float(i) + .5) / 12.) * r * pr; vec3 q = at(p + vec2(cos(a), sin(a)) * d / res); float w = exp(-dot(q - c, q - c) * 28.); s += q * w; n += w; }
  return s / n; }
/* n steps of light, with a soft seam so nothing flickers */
float steps(float l, float n) { float x = l * n, f = floor(x); return (f + smoothstep(.38, .62, x - f)) / n; }
`;

const LOOKS = {
  cartoon: {
    name: 'Cartoon',
    about: 'Flat colors in steps, dark lines round everything',
    ids: 1,
    main: `float m = who(vUv); c = mix(flatten(vUv, 5.), at(vUv), m * .7);
      float l = max(lum(c), .001), s = steps(pow(l, .72), 6.) + .04; c *= mix(s, pow(l, .85), m * .55) / l; c = sat(c, 1.5);
      c = mix(c, vec3(.09, .06, .13), edge(vUv, 2.2, .010) * (1. - m) * .85);`
  },
  painted: {
    name: 'Painted',
    about: 'Brush strokes, like a background in an anime film',
    ids: 1,
    brush: 1,
    main: `float m = wide(vUv, 2.5); vec2 e = 1.2 * pr / res; vec3 b = paint(vUv);
      float hx = lum(paint(vUv + vec2(e.x, 0.))) - lum(paint(vUv - vec2(e.x, 0.))), hy = lum(paint(vUv + vec2(0., e.y))) - lum(paint(vUv - vec2(0., e.y)));
      b *= 1. + clamp((hx + hy) * 1.1, -.16, .16); // the paint has a little thickness
      vec2 q = vUv * res / pr; b *= .93 + .14 * noise(q * .035 + noise(q * .09) * 1.5); // washes that ran a little
      vec3 o = at(vUv); float k = max(o.r, max(o.g, o.b)) - min(o.r, min(o.g, o.b)); // thin rings and lines of abilities stay sharp
      c = mix(b, o, max(m * .8, smoothstep(.2, .45, k) * smoothstep(.12, .3, length(o - b)))); c = pow(c, vec3(.86)); c = sat(c, 1.35); c = mix(c, c * c * (3. - 2. * c), .3); c *= vec3(1.05, 1.01, .97);`
  },
  print: {
    name: 'Woodblock print',
    about: 'Old Japanese print: ink lines, few colors, paper',
    ids: 1,
    main: `float m = who(vUv); vec2 q = vUv * res / pr; vec3 o = at(vUv), f = mix(flatten(vUv, 7.), o, m * .75);
      float l = lum(f), s = mix(steps(clamp(pow(l, .72) * 1.08, 0., 1.), 4.), pow(l, .8), m * .6);
      vec3 ink = vec3(.11, .15, .27), mid = vec3(.47, .56, .58), pap = vec3(.96, .90, .77);
      vec3 p = s < .5 ? mix(ink, mid, s * 2.) : mix(mid, pap, s * 2. - 1.);
      float hi = max(f.r, max(f.g, f.b)), k = (hi - min(f.r, min(f.g, f.b))) / max(hi, .05); // strong colors (teams, abilities) are printed in their own ink
      c = mix(p, sat(f, 1.1) * mix(vec3(1.), pap, .35) * 1.08, clamp(smoothstep(.2, .45, k) * smoothstep(.12, .35, hi) + m * .55, 0., 1.));
      c = mix(c, ink * .7, edge(vUv, 2.8, .008) * (1. - m) * .92);
      c *= .95 + .07 * noise(q * vec2(.045, .9) + noise(q * .02) * 3.); c *= .965 + .05 * hash(floor(q));`
  },
  golden: {
    name: 'Golden hour',
    about: 'Low warm sun with a soft glow',
    glow: .62,
    main: `c = at(vUv); c *= vec3(1.17, 1.02, .78); float l = lum(c);
      c = mix(c, c * c * (3. - 2. * c), .45); c += vec3(.035, .008, .045) * (1. - smoothstep(0., .45, l)); c = sat(c, 1.15);
      vec3 g = glow(vUv) * vec3(1., .74, .42) * .75; c = 1. - (1. - clamp(c, 0., 1.)) * (1. - clamp(g, 0., 1.));
      float r = dot(vUv - vec2(0., 1.), normalize(vec2(1., .62 * res.x / res.y))) , sh = noise(vec2(r * 9. + time * .03, 3.)) * noise(vec2(r * 23. - time * .02, 8.));
      c += vec3(1., .72, .36) * sh * .22 * smoothstep(1.5, 0., distance(vUv, vec2(0., 1.)));
      c *= 1. - .22 * smoothstep(.45, .95, distance(vUv, vec2(.5)));`
  },
  neon: {
    name: 'Neon night',
    about: 'Dark blue city, everything bright glows',
    glow: .5,
    main: `vec2 d = (vUv - .5); d *= dot(d, d) * .006; c = vec3(at(vUv + d).r, at(vUv).g, at(vUv - d).b);
      float l = lum(c); c = sat(c, 1.45); c *= mix(vec3(.42, .50, .95), vec3(1.12, 1., 1.1), smoothstep(.12, .75, l)); c = mix(c, c * c * (3. - 2. * c), .7);
      c += vec3(.02, .015, .06) * (1. - l); vec3 g = sat(glow(vUv), 1.7) * vec3(1.05, .85, 1.25); c = 1. - (1. - clamp(c, 0., 1.)) * (1. - clamp(g * .95, 0., 1.));
      c *= 1. - .35 * smoothstep(.4, .95, distance(vUv, vec2(.5)));`
  },
  pixel: {
    name: 'Pixels',
    about: 'Big pixels and few colors, like an old console',
    ids: 1,
    main: `vec2 n = 3. * pr / res, b = floor(vUv / n), u = (b + .5) * n, h = n * .25;
      c = (at(u + h) + at(u - h) + at(u + vec2(h.x, -h.y)) + at(u + vec2(-h.x, h.y))) * .25; float m = who(u);
      c = sat(pow(c, vec3(.88)), 1.35); vec2 z = mod(b, 4.); // the old checkered way to fake more colors than there are
      float d = mod(z.x, 2.) * 8. + mod(z.y, 2.) * 4.; d = mod(d + mod(z.x, 2.) * mod(z.y, 2.) * 4., 16.) + floor(z.x / 2.) * 2. + floor(z.y / 2.); d = mod(d, 16.) / 16. - .5;
      c = floor(clamp(c, 0., 1.) * 11. + .5 + d * .45 * (1. - m)) / 11.;
      float i = who(u + vec2(n.x, 0.)) + who(u - vec2(n.x, 0.)) + who(u + vec2(0., n.y)) + who(u - vec2(0., n.y));
      if (m < .5 && i > .5) c = vec3(.08, .05, .12); else if (m < .5) c *= 1. - .5 * smoothstep(.014, .03, bend(u, n));`
  }
};

/* the brush: of eight wedges round a spot, the calmest one wins. That is what makes strokes with clean edges */
const BRUSH = `void main() { vec3 o = vec3(0.); float n = 0.; vec2 e = 1. / res;
  for (int k = 0; k < 8; k++) { vec3 m = vec3(0.), s = vec3(0.); float a0 = float(k) * .7854;
    for (int i = 0; i < 6; i++) { float r = i < 1 ? 1.6 : i < 3 ? 4. : 7., a = a0 + (i == 0 ? 0. : i == 1 || i == 3 ? -.26 : i == 5 ? 0. : .26); vec3 q = at(vUv + vec2(cos(a), sin(a)) * r * e); m += q; s += q * q; }
    m /= 6.; s = abs(s / 6. - m * m); float w = 1. / (1. + pow(255. * 6. * (s.r + s.g + s.b), 3.)); o += m * w; n += w; }
  gl_FragColor = vec4(o / max(n, 1e-9), 1.); }`;
const BRIGHT = `uniform float from; void main() { vec2 e = 1. / res; vec3 c = (at(vUv + e * vec2(-1., -1.)) + at(vUv + e * vec2(1., -1.)) + at(vUv + e * vec2(-1., 1.)) + at(vUv + e)) * .25;
  float h = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(c * smoothstep(from, from + .35, h), 1.); }`;
const BLUR = `uniform vec2 way; void main() { vec3 c = at(vUv) * .1964; vec2 e = way / res; 
  c += (at(vUv + e * 1.41) + at(vUv - e * 1.41)) * .2969; c += (at(vUv + e * 3.29) + at(vUv - e * 3.29)) * .0945; c += (at(vUv + e * 5.18) + at(vUv - e * 5.18)) * .0104; gl_FragColor = vec4(c, 1.); }`;

let picked = '';

/* one for each drawing canvas, made by gfx.js */
function make(renderer, ids) {
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const geo = new THREE.PlaneGeometry(2, 2);
  const U = { res: { value: new THREE.Vector2(1, 1) }, pr: { value: 1 }, time: { value: 0 }, hole: { value: new THREE.Vector4() }, pic: { value: null }, idT: { value: ids.texture }, depT: { value: ids.depthTexture }, glowT: { value: null }, brushT: { value: null } };
  const pass = (body, more = {}) => {
    const m = new THREE.ShaderMaterial({ uniforms: { ...U, res: { value: new THREE.Vector2(1, 1) }, pic: { value: null }, ...more }, vertexShader: VS, fragmentShader: HEAD + body, depthTest: false, depthWrite: false });
    const scene = new THREE.Scene();
    const q = new THREE.Mesh(geo, m);
    q.frustumCulled = false;
    scene.add(q);
    return { scene, u: m.uniforms };
  };
  const made = {};
  const target = () => new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false });
  let copy = null, brushRT = null, brush = null, small = null, bright = null, blur = null;

  /* the shaders are asked for when a look is picked. Until they are ready the game is drawn as always */
  function get(key) {
    if (made[key]) return made[key];
    const L = LOOKS[key];
    const p = (made[key] = pass(`void main() { vec3 c; ${L.main} gl_FragColor = vec4(clamp(c, 0., 1.), 1.); }`));
    p.L = L;
    const asks = [p];
    if (L.brush && !brush) {
      brushRT = target();
      brush = pass(BRUSH);
    }
    if (L.brush) asks.push(brush);
    if (L.glow && !blur) {
      small = [target(), target()];
      bright = pass(BRIGHT, { from: { value: .6 } });
      blur = pass(BLUR, { way: { value: new THREE.Vector2() } });
    }
    if (L.glow) asks.push(bright, blur);
    const out = renderer.getRenderTarget();
    renderer.setRenderTarget(null);
    Promise.all(asks.map(a => renderer.compileAsync(a.scene, cam))).then(() => (p.ready = true), e => console.warn('look', key, e));
    renderer.setRenderTarget(out);
    return p;
  }
  const run = (p, from, to, w, h) => {
    p.u.pic.value = from;
    p.u.res.value.set(w, h);
    renderer.setRenderTarget(to);
    renderer.render(p.scene, cam);
  };
  const now = () => {
    if (!picked) return null;
    const p = get(picked);
    return p.ready ? p : null;
  };
  let on = null;

  return {
    /* before the picture. Says whether the numbered picture has to cover the whole screen */
    begin() {
      on = now();
      return !!(on && on.L.ids);
    },
    /* after everything is on the canvas */
    end(time, hole) {
      if (!on) return;
      const w = renderer.domElement.width, h = renderer.domElement.height, L = on.L;
      if (!copy || copy.image.width !== w || copy.image.height !== h) {
        if (copy) copy.dispose();
        copy = new THREE.FramebufferTexture(w, h);
        copy.minFilter = copy.magFilter = THREE.LinearFilter;
      }
      const auto = renderer.autoClear, cut = renderer.getScissorTest();
      renderer.autoClear = false;
      renderer.setScissorTest(false);
      renderer.setRenderTarget(null);
      renderer.copyFramebufferToTexture(copy);
      U.time.value = time;
      U.hole.value.copy(hole);
      const pr = (U.pr.value = renderer.getPixelRatio());
      if (L.brush) {
        // strokes are as wide on every screen, so they are painted at the size of the page, not of its pixels
        const k = Math.max(1, pr), a = Math.round(w / k), b = Math.round(h / k);
        if (brushRT.width !== a || brushRT.height !== b) brushRT.setSize(a, b);
        run(brush, copy, brushRT, a, b);
        U.brushT.value = brushRT.texture;
      }
      if (L.glow) {
        const a = Math.max(1, Math.round(w / pr / 4)), b = Math.max(1, Math.round(h / pr / 4));
        for (const t of small) if (t.width !== a || t.height !== b) t.setSize(a, b);
        bright.u.from.value = L.glow;
        run(bright, copy, small[0], a, b);
        for (const s of [1, 2.2]) {
          blur.u.way.value.set(s, 0);
          run(blur, small[0].texture, small[1], a, b);
          blur.u.way.value.set(0, s);
          run(blur, small[1].texture, small[0], a, b);
        }
        U.glowT.value = small[0].texture;
      }
      run(on, copy, null, w, h);
      renderer.autoClear = auto;
      renderer.setScissorTest(cut);
    },
    ready: () => !picked || !!now()
  };
}

const Looks = {
  LOOKS,
  make,
  get key() {
    return picked;
  },
  set(k) {
    picked = LOOKS[k] ? k : '';
  },
  /* the next one, round and round, with the game as it is in between */
  next() {
    const all = ['', ...Object.keys(LOOKS)];
    Looks.set(all[(all.indexOf(picked) + 1) % all.length]);
    return picked;
  }
};
window.Looks = Looks;
export default Looks;
