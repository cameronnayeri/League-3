'use strict';
/* W of Roamer's second kit, on the side where he aimed: the circle that comes up out of the street the moment he presses the key, and the burst when the slam lands there.
   Everything is worked out from the time alone and new 25 times a second. Place it by the event only: an enemy who cannot see him gets no place for him.
     RoamerSpot(D).rise({ x, y, dx, dy, r, d, id })   once, at the press. It lights up over the whole area at once, exactly as wide as it hits, light stands up on its edge, and after d seconds it lands
     .stop(id)       he was stopped: the light sinks back into the street          .land(id)  the slam is here: the circle goes, the burst takes over
     .burst({ x, y, dx, dy, r })   flames of ghost light shoot up all round the circle, tear off and fly up, and flecks keep rising
   References (project files, particle-style/roamer/w-references): the rays on the edge are after Mahoujin Guru Guru (Sakugabooru 40966), the broken ring after Hades II (212128),
   the needles just before it lands and the rising flecks after Genshin's Cyno (225753). The burst is the end of his old E (ticketCome in ticket.js), in the colors of his Q */
window.RoamerSpot = D => {
  const { STAND, GROUND, UP, TAU, mix, clamp, dice } = D, DARK = '#140626', LINE = '#b88aff', GLOW = '#8f5cff', PALE = '#f3e8ff';
  const step = t => Math.floor(t * 25 + 1e-6) / 25, out = (k, p = 2.6) => 1 - (1 - clamp(k, 0, 1)) ** p, edge = (e, a) => e.r * D.env.quakeEdge(a - Math.atan2(e.dy, e.dx));
  /* one blade of light that stands at foot. h: how high, w: half as wide, lean: how far its tip goes aside. from: how much of it has let go of the street */
  const blade = (B, L, foot, h, w, lean, color, { from = 0, bend = 0, see = 1 } = {}) => { if (h < 3 || from > .97) return; const n = 8, P = []; for (let i = 0; i <= n; i++) { const f = mix(from, 1, i / n), g = i / n, k = w * (from > .02 ? Math.sin(Math.PI * clamp(g, .01, .99)) ** .8 : (1 - g) ** .75 * (.75 + .5 * Math.sin(Math.PI * Math.min(1, g * 1.6)) * .6)); P.push([lean * f * f + bend * Math.sin(f * 5), h * f, k, k]); } B.strip(L, foot, STAND, P, color, see); };
  const ring = (e, L, B, C, w, color, see = 1, seed = 0, R = 1) => { /* long and short pieces, never a clean line */
    const g = dice(e.seed + seed); for (let a = g(0, 1), end = a + TAU; a < end - .05;) { const l = Math.min(end - a, g() < .3 ? g(.06, .13) : g(.25, .62)), n = Math.max(3, Math.ceil(l / .05)), P = []; for (let i = 0; i <= n; i++) { const f = i / n, b = a + l * f, r = edge(e, b) * R - w * .5, k = w * .5 * Math.min(1, f * 7 + .15, (1 - f) * 5 + .15); P.push([Math.cos(b) * r, Math.sin(b) * r, k, k]); } B.strip(L, C, GROUND, P, color, see); a += l + g(.02, .05); } };
  const disc = (e, B, L, C, R, color, see) => { const n = 40; if (R <= .02) return; /* two halves, each a strip */ const P = []; for (let i = 0; i <= n; i++) { const x = Math.cos(Math.PI * i / n), a = Math.PI * i / n; P.push([x * edge(e, a) * R, 0, edge(e, a) * R * Math.sin(a), edge(e, a) * R * Math.sin(a)]); } B.strip(L, C, GROUND, P.reverse(), color, see); };
  const marks = new Map(); let made = 0;
  function rise(o) { stop(o.id); const e = { ...o, seed: ++made % 50 + 3, off: -1, over: false }; if (!(Math.hypot(e.dx, e.dy) > 0)) { e.dx = 1; e.dy = 0; } marks.set(o.id, e);
    const g = dice(e.seed), RAYS = Array.from({ length: 34 }, (_, i) => ({ a: (i + g(-.38, .38)) / 34 * TAU, tall: g() < .28 ? g(.75, 1) : g(.28, .6), w: g(3.4, 6.5), late: i % 3 * .035 + g(0, .03), s: g(0, 9) }));
    D.play({ x: e.x, y: e.y }, e.d + .3, (q, t0) => { if (e.over) return false; const K = D.kit(), t = step(t0); if (!K) return; let sink = 1; if (e.off >= 0) { sink = 1 - (t0 - e.off) / .12; if (sink <= 0) return false; } else e.t = t0;
      const C = [e.x, e.y, 6], B = K.low, k = clamp(t / e.d, 0, 1), flash = t < .08, last = e.d - t < .085;
      /* the whole area flashes at once, then stays dark with a light in it that grows until it lands */
      disc(e, B, 0, C, 1, flash ? GLOW : DARK, (flash ? .75 : .5) * sink); if (flash) disc(e, B, 1, C, .86, LINE, .55); else B.round(1, C, GROUND, e.r * mix(.35, 1, k) * .95, GLOW, .75 * sink * (.5 + .5 * k), 1, .2);
      ring(e, 2, B, C, 15, DARK, .85 * sink); ring(e, 3, B, C, flash || last ? 11 : 7.5, flash || last ? PALE : LINE, sink); if (!flash) ring(e, 3, B, C, 3, GLOW, sink, 5, mix(.4, .88, k));
      /* the light on its edge: long behind, short in front, more of it every moment, needles at the end */
      for (const r of RAYS) { const s = t - r.late; if (s < 0) continue; const c = Math.cos(r.a), n = Math.sin(r.a), R = edge(e, r.a) - 4, foot = [e.x + c * R, e.y + n * R, 5], back = n > -.15, high = (back ? 118 : 50) * (last ? .42 : r.tall * out(s / .16) * (1 + .1 * Math.sin(t * 21 + r.s))) * sink, w = last ? 3 : r.w, A = back ? K.under.air : K.air;
        A.soft(0, foot, STAND, [[0, 0, w * 2.6, .8], [c * high * .15, high * .6, w * 2.6, .45], [c * high * .24, high, w * 2, 0]], GLOW, .55 * sink, .15); blade(A, 1, foot, high, w, c * high * .24, GLOW); blade(A, 2, foot, high * .62, w * .55, c * high * .13, last ? PALE : LINE); }
      D.env.light && D.env.light({ x: e.x, y: e.y, z: 40, r: e.r * 1.7, color: '#7a2bf5', power: (flash ? 1.1 : .35 + .5 * k) * sink }); }); }
  const stop = id => { const e = marks.get(id); if (e && e.off < 0) e.off = e.t || 0; marks.delete(id); }, land = id => { const e = marks.get(id); if (e) e.over = true; marks.delete(id); };

  function burst(o) { const e = { ...o, seed: ++made % 50 + 11 }; if (!(Math.hypot(e.dx, e.dy) > 0)) { e.dx = 1; e.dy = 0; } const g = dice(e.seed), m = e.r / 175;
    const FL = Array.from({ length: 21 }, (_, i) => ({ a: (i + g(-.3, .3)) / 21 * TAU, tall: g() < .33 ? g(.8, 1) : g(.4, .72), w: g(11, 19), late: g() < .5 ? 0 : g(.02, .07), s: g(0, 9), long: g(.28, .42) }));
    const FLECK = Array.from({ length: 34 }, () => { const a = g(0, TAU), r = Math.sqrt(g(.04, 1)) * .92; return { a, r, late: g(.03, .3), life: g(.38, .66), up: g(150, 330) * m, w: g(2.2, 5.2), l: g(7, 17), side: g(-22, 22), pale: g() < .45, s: g(0, 9) }; });
    D.play({ x: e.x, y: e.y }, 1, (q, t0) => { const K = D.kit(), t = step(t0); if (!K) return; const C = [e.x, e.y, 6], B = K.low, fade = clamp((t - .16) / .3, 0, 1);
      if (t < .08) { disc(e, B, 0, C, 1, LINE, .95); disc(e, B, 1, C, .8, PALE, .95); ring(e, 3, B, C, 14, PALE); }
      else if (fade < 1) { disc(e, B, 0, C, 1, DARK, .62 * (1 - fade)); B.round(1, C, GROUND, e.r * .95, GLOW, .9 * (1 - fade), 1, .2); ring(e, 2, B, C, 16 * (1 - fade), DARK, .85); ring(e, 3, B, C, 9 * (1 - fade), LINE); }
      /* the flames: full height within two drawings, those behind first. Then the foot lets go and they fly up, thinner and thinner */
      for (const f of FL) { const s = t - f.late; if (s < 0) continue; const c = Math.cos(f.a), n = Math.sin(f.a), back = n > -.1, go = clamp((s - .1) / f.long, 0, 1); if (go >= 1) continue; const R = edge(e, f.a) * mix(.72, .9, out(s / .2)), foot = [e.x + c * R, e.y + n * R, 5], high = (back ? 265 : 105) * m * f.tall * (s < .035 ? .8 : 1.05 + .3 * go), w = f.w * m * (1 - .75 * go) * (back ? 1 : .8), lean = c * high * .2, from = go ** .8 * .9, bend = 5 * Math.sin(t * 24 + f.s), A = back ? K.under.air : K.air;
        if (go < .5) A.soft(0, foot, STAND, [[0, 0, w * 2.4, .9], [lean * .3, high * .55, w * 2.6, .6], [lean, high, w * 1.5, 0]], GLOW, .5 * (1 - go * 2), .1);
        blade(A, 1, foot, high, w + 3.5, lean, DARK, { from, bend, see: .92 }); blade(A, 2, foot, high * .95, w * .84, lean * .92, GLOW, { from, bend }); blade(A, 3, foot, high * .78, w * .52, lean * .62, LINE, { from, bend }); if (go < .45) blade(A, 4, foot, high * .5, w * .3, lean * .27, PALE, { from, bend: bend * .5 }); }
      /* flecks that keep coming up. They get smaller, never paler */
      for (const p of FLECK) { const s = t - p.late, k = s / p.life; if (k <= 0 || k >= 1) continue; const R = edge(e, p.a) * p.r, z = p.up * out(k, 1.7), at = [e.x + Math.cos(p.a) * R, e.y + Math.sin(p.a) * R, 8], x = p.side * k + 5 * Math.sin(s * 9 + p.s), l = p.l * m * (1 - k * .55) * (1 + 1.6 * (1 - k) ** 3), w = p.w * m * (1 - k) ** .6, lean = p.side * .08, V = (w, l) => [[x - lean, z - l, 0, 0], [x, z - l * .2, w, w], [x + lean, z + l, 0, 0]]; K.air.strip(5, at, STAND, V(w + 2, l + 4), DARK, .8); K.air.strip(6, at, STAND, V(w, l), p.pale ? PALE : LINE); }
      D.env.light && t < .4 && D.env.light({ x: e.x, y: e.y, z: 70, r: e.r * 2.2, color: '#7a2bf5', power: 1.6 * (1 - t / .4) }); }); }
  return { rise, stop, land, burst, clear() { marks.clear(); } }; };
