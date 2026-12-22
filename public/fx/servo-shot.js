'use strict';
/* Servo's R in motion: one laser from the moment it leaves until the last of its light is gone. The match uses Hybrid, the Workshop can also show the other two.
   Three ways to go out: Pulse, Breakup and Hybrid. Up to 18 ms they are the same picture, only what happens after that differs. Q's strong shot is the same drawing, wider, slower to go (PACE) and with a strand inside for every lens it used.
   Also here: what a shot does to everyone it goes through (hit) and the light Q gathers before it (gather). Everything is worked out from the shot's age and its seed, so slow motion, pause and any frame rate show the same shot.
   This file is only the picture. When a shot leaves, along which line and whom it hits comes from the rules (fx/servo.js, svRShot). Shapes from strips.js, drawn by VX.drawing in vfx.js.
   x runs from the muzzle to the end, y across, in game units. The three sheets only give the paint room, the shapes are drawn in the paint */
window.ServoShot = (() => {
const HALO = 0, BEAM = 1, MOUTH = 2, LIFE = .152, PACE = .58, HITLIFE = .25, BACK = 130; // LIFE: seconds until nothing is left. BACK: room behind the start, the head jumps back while the beam stays
/* first: this piece starts at the muzzle (up close a shot has two pieces) */
function build(S, L, half, first, big = 1) { const out = S.sheet(), box = (kind, a, b, w) => out.strip(kind, [[a, 0, w, w], [b, 0, w, w]]); box(HALO, -BACK - 110, L + 90, 155 + half); box(BEAM, -BACK, L + 2, half * 2.1); if (first) box(MOUTH, -BACK - 20, 60 + 150 * big, 92 * big); return out.done(); }
/* what changes when, in seconds of a plain shot. Pulse and Breakup keep their times in the paint, they are approved as they are */
const TIME = Timeline.make('R, the shot', { life: LIFE, tracks: { uShut: [[0, 1], [.053, 1], [.061, 0, 'in']] }, layers: { uShowHalo: 'Soft light', uShowBody: 'Cyan', uShowCore: 'White', uShowInk: 'Strokes', uShowMouth: 'Muzzle' } });
const HITTIME = Timeline.make('R, the impact', { life: HITLIFE, tracks: { uFlash: [[0, 1], [.016, 1], [.055, 0, 'in']], uBurst: [[0, .55], [.02, 1, 'out'], [.11, 0, 'in']], uRest: [[0, 0], [.03, 1], [.09, .8], [.24, 0]] }, layers: { uShowFlash: 'Contact flash', uShowExit: 'Out of their back', uShowShards: 'Fragments', uShowRest: 'What lingers' } });
/* how much light the shot gives at this age: all of it at once, then quickly gone. The same for both */
const light = a => a < .03 ? 1 : Math.max(0, 1 - (a - .03) / .06) ** 1.5;

/* linear light, brighter than 1 is what glows */
const INKS = { cInk: '#04102e', cNavy: '#08246b', cDeep: '#0a50c8', cBlue: '#0a90f2', cCyan: '#1fdcff', cPale: '#a9f7ff', cWhite: '#ffffff' };
const PAINT = `uniform float uAge, uMove, uSeed, uLen, uOff, uAll, uFrom, uHalf, uLight, uTilt, uPower, uStrands, uBig, uShut, uShowHalo, uShowBody, uShowCore, uShowInk, uShowMouth; uniform sampler2D uInk; uniform vec3 cInk, cNavy, cDeep, cBlue, cCyan, cPale, cWhite;
float A, H, px; // its age in milliseconds, half the width that hurts, how many units one pixel is
float edge(float d) { return clamp(d / px + 0.5, 0.0, 1.0); } // a clean border, also where two pieces with different numbers meet
float rnd(int i, int k) { return hash(ivec2(i, k), uSeed); }
float ease(float a, float b, float v) { return smoothstep(a, b, v); }
/* a streak: pointed behind, fullest near its front. s: 0 to 1 along it */
float leaf(float s) { return s <= 0.0 || s >= 1.0 ? 0.0 : min(1.0, 1.55 * pow(s, 0.8) * pow(1.0 - s, 0.42)); }
/* a stroke of torn ink from x0, so long, hh to each side of yc. up: 1 or -1, which way it is turned */
float ink(vec2 p, float x0, float len, float yc, float hh, float up) { vec2 q = vec2((p.x - x0) / len, 0.53 + up * 0.36 * (p.y - yc) / max(0.01, hh)); return q.x < 0.0 || q.x > 1.0 || q.y < 0.02 || q.y > 0.98 || hh < 0.3 ? 0.0 : smoothstep(0.3, 0.7, texture2D(uInk, q).r); }
/* one piece of the beam as it comes apart. Until it starts it fills its stretch from edge to edge, so all of them together are the whole beam. Then it becomes a streak that runs forward, thins and is gone at its own time. No fading */
float piece(vec2 p, float a, float b, float yc, float w, float from, float till, float run, int id) {
  float q = clamp((A - from) / (till - from), 0.0, 1.0); if (q >= 1.0) return -99.0; float go = run * q * (1.6 - 0.6 * q), a1 = a + go + (b - a) * 0.42 * q, b1 = min(uAll, b + go * 1.25), s = (p.x - a1) / max(1.0, b1 - a1);
  float open = smoothstep(0.0, 0.3, q), half1 = w * mix(1.0, leaf(s) * (id < 20 ? 0.6 + 0.9 * rnd(id, 9) : 1.05 + 0.4 * rnd(id, 9)), open) * (1.0 - q * q * q) - open * H * 0.13 * noise(vec2((p.x - go) / 30.0, float(id) * 3.7), uSeed + 2.0); half1 -= 6.0 * step(half1, 0.7); // thinner than a hair: nothing, not even its outline
  return min(half1 - abs(p.y - yc), mix(min(p.x - a1, b1 - p.x) + 3.0, 99.0, step(0.02, open))); }

void main() {
  if (uOff > 0.0 && vP.x < 0.0) discard; // the second piece starts where the first one ends
  A = uAge * 1000.0; H = uHalf; px = max(1e-3, length(vec2(dFdx(vP.y), dFdy(vP.y)))); int kind = int(vI.y + 0.5); vec2 p = vec2(vP.x + uOff, vP.y); float x = p.x - uFrom, y = p.y; vec3 c = vec3(0.0); float cover = 0.0; // x: from the muzzle as it is now, p.x: along the shot, which stays where it is
  if (kind == 0) { /* soft light around it, only added */
    float d = max(0.0, abs(y) - H), e = smoothstep(-30.0, 20.0, x) * (1.0 - smoothstep(uAll - 60.0, uAll + 30.0, p.x)), m = exp(-dot(vec2(x - 26.0, y), vec2(x - 26.0, y)) / 3000.0);
    gl_FragColor = vec4((vec3(0.0, 0.15, 0.34) * 0.75 * exp(-d / 15.0) * (1.0 - smoothstep(60.0, 130.0, d)) * e + vec3(0.02, 0.24, 0.46) * m) * uLight, 0.0) * uShowHalo; return; }

  if (kind == 1) { /* ---------- the beam */
    float shape = (uPower > 0.5 ? mix(0.4, 1.0, ease(-20.0, 95.0, x)) : 1.0 + 0.55 * pow(max(0.0, 1.0 - max(0.0, x) / 74.0), 2.0)) * sqrt(clamp((uAll - p.x) / 46.0, 0.0, 1.0)), hw = H * shape, a = abs(y) / H;
    float body = hw - abs(y), core = hw * (0.42 + 0.1 * (noise(vec2(p.x / 46.0, sign(y) * 4.0), uSeed) - 0.5)) - abs(y), T = uMove * max(0.0, A - 18.0) / 1000.0; // T: seconds the strokes inside have been running

    if (uMove > 1.5) { /* Hybrid: Breakup's running strokes, Pulse's shutoff. The white is cut off at once, then the cyan lets go from the muzzle on, in five pieces */
      core = uShut < 0.02 ? -99.0 : (core + abs(y)) * uShut - abs(y);
      if (A > 56.0) { float d = -99.0; for (int i = 0; i < 5; i++) { bool top = i < 3; int k = top ? i : i - 3, many = top ? 3 : 2; float n = uAll / float(many), t0 = 57.0 + 6.0 * float(k) + 7.0 * rnd(i, 61), t1 = 104.0 + 9.0 * float(k) + 26.0 * rnd(i, 62);
            float a0 = k == 0 ? -130.0 : n * (float(k) + 0.45 * (rnd(i, 63) - 0.5)), b0 = k == many - 1 ? uAll : n * (float(k + 1) + 0.45 * (rnd(i + 1, 63) - 0.5));
            d = max(d, piece(p, a0, b0, (top ? 1.0 : -1.0) * hw * (0.48 - 0.1 * ease(60.0, 100.0, A)), hw * 0.56, t0, t1, 90.0 + 270.0 * rnd(i, 64), i)); } body = min(body, d); }
    } else if (uMove > 0.5) { /* Breakup: two lanes of cyan and one of white, each cut in other places. Few and big: the whole beam is about a dozen pixels wide in a match */
      if (A > 46.0) { float d = -99.0; for (int j = 0; j < 2; j++) for (int k = 0; k < 3; k++) { int id = j * 3 + k; float lane = j == 0 ? 1.0 : -1.0, t0 = 48.0 + 26.0 * rnd(id, 1), t1 = 114.0 + 36.0 * rnd(id, 2), n = uAll / 3.0, off = j == 0 ? 0.22 : -0.22;
            float a0 = k == 0 ? -130.0 : n * (float(k) + off + 0.3 * (rnd(id, 3) - 0.5)), b0 = k == 2 ? uAll : n * (float(k + 1) + off + 0.3 * (rnd(id + 1, 3) - 0.5));
            d = max(d, piece(p, a0, b0, lane * hw * (0.48 - 0.14 * ease(60.0, 100.0, A)), hw * 0.54, t0, t1, 110.0 + 210.0 * rnd(id, 4), id)); } body = min(body, d); }
      if (A > 46.0) { float d = -99.0; for (int k = 0; k < 4; k++) { float t0 = 46.0 + 20.0 * rnd(k, 5), t1 = 104.0 + 38.0 * rnd(k, 6), n = uAll / 4.0, a0 = k == 0 ? -130.0 : n * (float(k) + 0.6 * (rnd(k, 7) - 0.5)), b0 = k == 3 ? uAll : n * (float(k + 1) + 0.6 * (rnd(k + 1, 7) - 0.5));
            d = max(d, piece(p, a0, b0, 0.0, hw * 0.46, t0, t1, 140.0 + 260.0 * rnd(k, 8), 20 + k)); } core = min(core, d); }
    } else { /* Pulse: the core snaps to a thread, then the edges close in six steps from the muzzle to the end */
      float step0 = floor(clamp(p.x / uAll, 0.0, 0.999) * 6.0), shut = ease(0.0, 1.0, (A - 64.0 - step0 * 6.5) / 13.0); core -= hw * 0.4 * ease(52.0, 62.0, A);
      body = hw * (1.0 - shut) - abs(y); if (shut > 0.99) body = core = -99.0; }

    float late = uMove > 1.5 ? ease(66.0, 98.0, A) : uMove > 0.5 ? ease(62.0, 92.0, A) : 0.0; // what is left at the end is light, not dark paint
    /* flat paint: blue at the rim, cyan, a paler band beside the white */
    float grain = noise(vec2((p.x - 900.0 * T) / 70.0, y / 5.0), uSeed + 3.0) - 0.5; c = mix(cBlue, cCyan, max(late, edge((0.86 + 0.3 * grain - a) * H))); c = mix(c, mix(cCyan, cPale, 0.35), edge((0.56 + 0.4 * grain - a) * H));
    /* dark cuts along the cyan, then white strokes that tear the border of the core. In Breakup each runs at its own speed and gets longer */
    float cut = 0.0, deep = 0.0, hot = 0.0;
    for (int i = 0; i < 6; i++) { float up = i % 2 == 0 ? 1.0 : -1.0, v = 500.0 + 2600.0 * rnd(i, 11), x0 = uAll * (float(i) + 0.7 * rnd(i, 12) - 0.3) / 6.0 + 26.0, len = 210.0 + 190.0 * rnd(i, 13), s = ink(p, x0 + v * T, len * (1.0 + 5.0 * T), up * H * (0.62 + 0.12 * rnd(i, 14)), H * (0.36 + 0.14 * rnd(i, 15)) * (1.0 - late), up); if (i % 4 < 2) cut = max(cut, s); else deep = max(deep, s); }
    deep *= uShowInk; cut *= uShowInk; c = mix(c, cDeep, deep); c = mix(c, cNavy, cut);
    for (int i = 0; i < 6; i++) { float up = i % 2 == 0 ? 1.0 : -1.0, v = 900.0 + 2800.0 * rnd(i, 21), x0 = uAll * (float(i) + 0.6 * rnd(i, 22) - 0.4) / 6.0, len = 210.0 + 190.0 * rnd(i, 23), thin = uMove > 1.5 ? uShut : uMove > 0.5 ? 1.0 - ease(50.0 + 24.0 * rnd(i, 25), 84.0 + 34.0 * rnd(i, 26), A) : 1.0 - ease(50.0, 60.0, A); hot = max(hot, ink(p, x0 + v * T, len * (1.0 + 6.0 * T), up * H * 0.26, H * 0.4 * thin, up)); }
    float thin2 = 1.0; if (uPower > 0.5) { /* Q's: a strand for every lens it used. They leave the mouth apart, wind round each other and run together into one core, thicker and thicker. Between them it is see-through, so whoever is in it can still be seen */
      float rim = max(late, edge((a - 0.76 - 0.3 * grain) * H)), join = ease(uAll * 0.08, uAll * 0.62, p.x), solid = rim; c = mix(mix(cDeep, cBlue, edge(grain * 9.0 - 0.6)), c, rim);
      float close = mix(0.7, 0.13, join); for (int pass = 0; pass < 2; pass++) for (int i = 0; i < 6; i++) { if (float(i) >= uStrands) break; float an = p.x / 118.0 + float(i) * 6.28318 / max(1.0, uStrands) - A * 0.045, front = cos(an); if ((front > 0.0) != (pass == 1)) continue;
        float w = H * (0.052 + 0.035 * front) * (0.55 + 0.9 * noise(vec2(p.x / 90.0 - A * 0.02, float(i) * 5.0), uSeed)) * (1.0 - ease(48.0 + 7.0 * float(i), 74.0 + 9.0 * float(i), A)), f = w - abs(y - sin(an) * hw * close); if (w < 0.4) continue; c = mix(c, cNavy, edge(f + 2.4) * 0.7); c = mix(c, pass == 1 ? cWhite : cCyan, edge(f)); solid = max(solid, edge(f + 2.4)); }
      core = min(core, hw * mix(0.1, 0.3, join) * uShut - abs(y)); hot *= edge(hw * 0.42 - abs(y)); thin2 = mix(0.62, 1.0, solid); }
    float white = max(edge(core), hot * uShowInk * edge(hw * 0.58 - abs(y))) * uShowCore; c = mix(c, cPale, edge(core + 1.2) * 0.7 * uShowCore); c = mix(c, cWhite, white);
    cover = max(edge(body) * uShowBody * thin2, white); float line = edge(max(body, core) + 2.2) * (1.0 - cover) * (1.0 - 0.55 * late) * uShowBody; // a thin dark outline, so it reads on a light street
    /* fine strokes that got out, thinner than anything that hurts */
    for (int i = 0; i < 3; i++) { float up = i % 2 == 0 ? 1.0 : -1.0, x0 = uAll * (0.12 + 0.27 * float(i) + 0.12 * rnd(i, 31)), len = 60.0 + 80.0 * rnd(i, 32), go = uMove > 0.5 ? T * (900.0 + 1500.0 * rnd(i, 33)) : 0.0, w = 1.9 * (uMove > 0.5 ? 1.0 - ease(60.0, 86.0 + 20.0 * rnd(i, 34), A) : 1.0 - ease(48.0, 62.0, A)), s = (p.x - x0 - go) / (len * (1.0 + 4.0 * T)), f = edge(w * leaf(s) - abs(y - up * H * (1.2 + 0.25 * rnd(i, 35)))) * step(0.15, w); c = mix(c, cCyan, f * (1.0 - cover)); cover = max(cover, f); }
    /* Pulse leaves three glints on the line */
    if (uMove < 0.5 && A > 74.0) for (int i = 0; i < 3; i++) { float t0 = 72.0 + 11.0 * float(i), t1 = 122.0 + 14.0 * float(i), s = ease(t0, t0 + 6.0, A) * (1.0 - ease(t0 + 8.0, t1, A)), gx = abs(p.x - uAll * (0.2 + 0.29 * float(i) + 0.08 * rnd(i, 41))), g = min(1.0 - pow(gx / (44.0 * s + 0.01), 0.7) - pow(abs(y) / (13.0 * s + 0.01), 0.7), 1.0); if (s > 0.05) { float f = edge(g * 14.0 * s); c = mix(c, mix(cCyan, cWhite, edge((g - 0.22) * 14.0 * s)), f); cover = max(cover, f); } }
    c = mix(cInk, c, cover / max(1e-3, max(cover, line))); cover = max(cover, line * 0.7); float root = clamp((x + 1.0) / px, 0.0, 1.0); cover *= root;
  } else { /* ---------- at the muzzle: the basic attack's wedge and two accents, bigger, and a ring of pressure in pieces. Gone by 60 ms */
    x /= uBig; y /= uBig; px /= uBig; float k = clamp(A / 56.0, 0.0, 1.0), keep = 1.0 - k * k, d = -99.0, hotter = -99.0; vec2 q = vec2(x + 4.0, y);
    float L0 = 118.0 * (1.0 - 0.45 * k); if (q.x > 0.0) { d = 27.0 * keep * pow(max(0.0, 1.0 - q.x / L0), 1.5) - abs(y); hotter = d - 5.0 * keep; }
    for (int i = 0; i < 4; i++) { float up = i % 2 == 0 ? 1.0 : -1.0, big = i < 2 ? 1.0 : 0.55, an = radians((i < 2 ? 40.0 : 17.0) + 9.0 * rnd(i, 51)) * up, l = (i < 2 ? 62.0 : 92.0) * (0.85 + 0.3 * rnd(i, 52)) * (0.8 + 0.4 * k); vec2 r = q - vec2(4.0, up * (i < 2 ? 15.0 : 13.0)); r = vec2(r.x * cos(an) + r.y * sin(an), -r.x * sin(an) + r.y * cos(an)); float s = r.x / l, f = s < 0.0 || s > 1.0 ? -99.0 : 11.0 * big * keep * min(1.0, s * 6.0) * pow(1.0 - s, 0.8) - abs(r.y); if (f > d) { d = f; hotter = f - 3.2 * keep; } }
    c = mix(mix(cBlue, cCyan, edge(d - 1.4)), cWhite * 1.25, edge(hotter)); cover = edge(d) * step(k, 0.99);
    float e = 1.0 - pow(1.0 - clamp(A / 60.0, 0.0, 1.0), 2.0), ry = 27.0 + 42.0 * e; vec2 o = vec2((x - 6.0 - 62.0 * e) / uTilt, y); float r = length(o), arc = noise(vec2(atan(o.y, o.x) * 1.9 + 7.0, 1.0), uSeed + 6.0), th = 5.0 * (1.0 - e * 0.85) * smoothstep(0.4, 0.62, arc), ring = edge(th - abs(r - ry)) * step(0.25, th) * step(A, 60.0) * step(2.0, A);
    c = mix(c, mix(cCyan, cPale, 0.5), ring * (1.0 - cover)); cover = max(cover, ring) * uShowMouth; }
  gl_FragColor = vec4(c * cover, cover);
}`;
/* ---------- what it does to somebody it goes through. x runs the way the shot went, 0 is the middle of the body. A small hard flash where it goes in, everything else leaves by their back: a forked tongue, a few long fragments, and a sliver that stays a moment.
   Nothing round and nothing over the body, so they can still be seen */
const HB = 80, HF = 250;
const buildHit = (S, L) => { const out = S.sheet(); out.strip(0, [[0, 0, 120, 120], [L, 0, 120, 120]]); return out.done(); };
const HITPAINT = `uniform float uAge, uSeed, uR, uSize, uFlash, uBurst, uRest, uShowFlash, uShowExit, uShowShards, uShowRest; uniform vec3 cInk, cNavy, cDeep, cBlue, cCyan, cPale, cWhite;
float px; float edge(float d) { return clamp(d / px + 0.5, 0.0, 1.0); } float rnd(int i, int k) { return hash(ivec2(i, k), uSeed); }
/* a long kite from a, at an angle, so long and so wide. fat: where along it is widest */
float kite(vec2 p, vec2 a, float an, float len, float w, float fat) { p -= a; p = vec2(p.x * cos(an) + p.y * sin(an), -p.x * sin(an) + p.y * cos(an)); float s = p.x / max(1.0, len); return s <= 0.0 || s >= 1.0 || w < 0.4 ? -99.0 : w * min(s / fat, (1.0 - s) / (1.0 - fat)) - abs(p.y); }
void main() { px = max(1e-3, length(vec2(dFdx(vP.y), dFdy(vP.y)))) / uSize; vec2 p = vec2(vP.x - ${HB}.0, vP.y) / uSize; float R = uR / uSize, T = uAge; vec3 c = cInk; float cover = 0.0;
  float d = -99.0, h = -99.0; // the shape, and its white inside
  if (uShowRest > 0.5 && uRest > 0.0) { for (int i = 0; i < 3; i++) { float up = i % 2 == 0 ? 1.0 : -1.0, f = kite(p, vec2(R * 0.9 + 16.0 * float(i) + 90.0 * T, up * (5.0 + 9.0 * rnd(i, 1))), up * (0.1 + 0.2 * rnd(i, 2)), 20.0 + 26.0 * rnd(i, 3), 2.6 * uRest, 0.3); d = max(d, f); } c = mix(c, mix(cBlue, cCyan, uRest), edge(d)); cover = edge(d); }
  if (uShowExit > 0.5 && uBurst > 0.0) { d = h = -99.0; for (int i = 0; i < 4; i++) { float up = i % 2 == 0 ? 1.0 : -1.0, an = i == 0 ? 0.04 : up * (0.24 + 0.17 * float(i) + 0.12 * rnd(i, 11)), len = (i == 0 ? 150.0 : 78.0 + 48.0 * rnd(i, 12)) * uBurst, f = kite(p, vec2(R * 0.35, up * 3.0), an, len, (i == 0 ? 15.0 : 13.0) * uBurst, 0.3); d = max(d, f); h = max(h, f - 4.2); }
    float o = edge(d + 2.0) * (1.0 - edge(d)) * 0.8; c = mix(c, cNavy, o); cover = max(cover, o); c = mix(c, mix(cCyan, cWhite, edge(h)), edge(d)); cover = max(cover, edge(d)); }
  if (uShowShards > 0.5) for (int i = 0; i < 6; i++) { float up = i % 2 == 0 ? 1.0 : -1.0, an = up * (0.08 + 0.62 * rnd(i, 21) * (0.5 + 0.5 * rnd(i, 22))), v = 900.0 + 1300.0 * rnd(i, 23), go = v * (1.0 - exp(-9.0 * T)) / 9.0, die = 0.1 + 0.11 * rnd(i, 24), k = clamp(T / die, 0.0, 1.0); if (k >= 1.0) continue; /* thrown hard, slowed by the air, gone by getting thin */
      float w = (4.4 + 4.6 * rnd(i, 25)) * (1.0 - k * k), len = (32.0 + 34.0 * rnd(i, 26)) * (1.15 - 0.5 * k), f = kite(p, vec2(R * 0.5, up * 5.0 * rnd(i, 27)) + vec2(cos(an), sin(an)) * go, an, len, w, 0.68), o = edge(f + 1.8) * (1.0 - edge(f)) * 0.75; c = mix(c, cNavy, o); cover = max(cover, o); c = mix(c, mix(cCyan, cWhite, edge(f - w * 0.36)), edge(f)); cover = max(cover, edge(f)); }
  if (uShowFlash > 0.5 && uFlash > 0.0) { d = -99.0; vec2 a = vec2(-R * 0.75, 0.0); for (int i = 0; i < 5; i++) { float an = i == 0 ? 1.42 : i == 1 ? -1.7 : i == 2 ? 2.35 : i == 3 ? -2.6 : 3.05; an += 0.3 * (rnd(i, 31) - 0.5); d = max(d, kite(p, a, an, (i < 2 ? 54.0 : 34.0) * (0.75 + 0.5 * rnd(i, 32)) * uFlash, 7.0 * uFlash, 0.16)); } d = max(d, 8.5 * uFlash - length(p - a)); c = mix(c, mix(cPale, cWhite, edge(d - 1.5)), edge(d)); cover = max(cover, edge(d)); }
  gl_FragColor = vec4(c * cover, cover); }`;
/* ---------- Q waits, then goes: light is drawn in from around the muzzle. x along the barrel, uK how far the attack has wound up */
const buildGather = (S, L) => { const out = S.sheet(); out.strip(0, [[0, 0, 110, 110], [L, 0, 110, 110]]); return out.done(); };
const GATHERPAINT = `uniform float uTime, uK, uN, uTilt, uMid; uniform vec3 cInk, cNavy, cDeep, cBlue, cCyan, cPale, cWhite;
void main() { float px = max(1e-3, length(vec2(dFdx(vP.y), dFdy(vP.y)))); vec2 p = vec2((vP.x - uMid) / uTilt, vP.y); vec3 c = vec3(0.0); float cover = 0.0; int many = int(uN + 0.5) + 2 + int(uK * 5.0);
  for (int i = 0; i < 12; i++) { if (i >= many) break; float r0 = hash(ivec2(i, 3), 5.0), go = uTime * (1.5 + 0.7 * r0) + uK * 1.3 + r0 * 7.0, n = floor(go), f = go - n, an = 6.28318 * hash(ivec2(i, int(n)), 9.0) + 1.5 * f; vec2 u = vec2(cos(an), sin(an)); float at = mix(98.0, 21.0, f * f), s = (dot(p, u) - at) / (22.0 + 40.0 * f), y = dot(p, vec2(-u.y, u.x)) + 5.0 * s * s, w = (2.4 + 3.4 * uK) * sin(3.14159 * min(1.0, f * 1.02)), d = s < 0.0 || s > 1.0 || w < 0.3 ? -99.0 : w * (1.0 - s) * min(1.0, s * 8.0) - abs(y); float e = clamp(d / px + 0.5, 0.0, 1.0); c = mix(c, mix(cCyan, cWhite, clamp((d - 0.8) / px, 0.0, 1.0)), e); cover = max(cover, e); }
  float ball = (4.0 + 13.0 * uK) * (1.0 + 0.08 * sin(uTime * 60.0)) - length(vec2((vP.x - uMid) * 0.9, vP.y)), b = clamp(ball / px + 0.5, 0.0, 1.0); c = mix(c, mix(cCyan, cWhite, clamp((ball - 2.0) / px, 0.0, 1.0)), b); cover = max(cover, b);
  gl_FragColor = vec4(c * cover, cover); }`;
const zeros = s => Object.fromEntries(s.split(' ').map(k => [k, 0]));
const art = { paint: PAINT, inks: INKS, pics: { uInk: 'vfx/ink.png' }, nums: { ...zeros('uAge uMove uSeed uLen uOff uAll uFrom uHalf uLight uPower uStrands uShut uShowHalo uShowBody uShowCore uShowInk uShowMouth'), uTilt: .4, uBig: 1 } };
const hit = { paint: HITPAINT, inks: INKS, nums: zeros('uAge uSeed uR uSize uFlash uBurst uRest uShowFlash uShowExit uShowShards uShowRest') }, gather = { paint: GATHERPAINT, inks: INKS, nums: { ...zeros('uTime uK uN uMid'), uTilt: .4 } };
(window.DRAWINGS ||= []).push(art, hit, gather); // made ready while the page loads
return { LIFE, PACE, HITLIFE, TIME, HITTIME, MOVES: { pulse: 0, breakup: 1, hybrid: 2 }, build, light, art, hit, buildHit, HB, HF, gather, buildGather }; })();
