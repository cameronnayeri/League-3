'use strict';
/* Ghosted: somebody who walks through units (u.ghT, given by ghost(t, seconds) in a kit). A PLACEHOLDER until it gets a drawing of its own.
   Pale see-through copies of the champion stay behind along the way they really went, each in the pose they had there, like the
   afterimages of fighting games (Street Fighter Alpha 3's custom combos). Standing still, one copy sways out of the body and back.
   The champion stays solid, because see-through already means invisible (Ike).
     ghosting(u, x, y, dt, items, from)   once a picture for every champion this page draws, called from world.js right after the body
                                          is on the list of items, from that place on
   Drawing only, on the game's clock. The sliders are Ghosted: pale copies, in Effects */
(window.Effects ||= {}).ghosted = env => {
  const { fx, set, clamp, state } = env;
  fx('Ghosted: pale copies', [
    ['gh.many', 'How many copies', 3, 0, 6, 1, ''],
    ['gh.gap', 'Space between them', 42, 10, 120, 2, ' units'],
    ['gh.see', 'How solid the first one is', .6, .1, 1, .05, ' x'],
    ['gh.stay', 'How long one stays', .4, .1, 1.5, .05, ' s'],
    ['gh.tint', 'How strong the color is', .9, 0, 2, .05, ' x'],
    ['gh.dark', 'How much of their own color goes', .5, 0, 1, .05, ' x'],
    ['gh.sway', 'Sways this far while standing', 24, 0, 60, 1, ' units'],
    ['gh.color', 'Color', '#5cb4ff', 0, 0, 0, 'color']
  ]);
  const S = set('gh');
  const FADE = .2;

  /* the same model once more, held in the pose it has now: no ink, no hit flash, and it cannot be clicked */
  const copy = it => ({
    ...it,
    anim: it.anim && { ...it.anim, from: it.anim.from && { ...it.anim.from } },
    ink: null,
    hi: null,
    tips: null,
    flash: 0,
    pick: false
  });

  function ghosting(u, x, y, dt, items, n0) {
    const s = state(u);
    const on = u.ghT > 0 && !u.dead;
    let g = s.ghost;
    if (!on && !g) return;
    g = s.ghost ||= { k: 0, t: 0, way: [] };
    g.k = clamp(g.k + (on ? dt : -dt) / FADE, 0, 1);
    g.t += dt;
    /* the body is whatever of it has the ink line, so a cigarette or a stone does not come along */
    const body = u.dead ? [] : items.slice(n0).filter(it => it.ink && !it.flip);
    const last = g.way[0];
    const far = last ? Math.hypot(last.x - x, last.y - y) : 1e9;
    if (far > 400) g.way.length = 0; // a blink or a teleport: nothing stands along that way
    if (on && body.length && far >= S.gap) g.way.unshift({ x, y, t: 0, items: body.map(copy) });
    for (const q of g.way) q.t += dt;
    g.way = g.way.filter(q => q.t < S.stay).slice(0, Math.round(S.many) + 1);
    if (!g.k && !g.way.length) {
      s.ghost = null;
      return;
    }
    const shine = { color: S.color, much: S.tint };
    const dim = S.dark; // darker first, so the color wins over a red cape
    const put = (it, see, dx = 0, dy = 0) => {
      if (see > .03) items.push({ ...it, x: it.x + dx, y: it.y + dy, see: Math.min(.95, see), shine, dim });
    };
    let n = 0;
    for (const q of g.way) {
      /* the newest one is still inside the body */
      if (Math.hypot(q.x - x, q.y - y) < S.gap * .6 || n >= S.many) continue;
      n++;
      for (const it of q.items) put(it, S.see * (1 - q.t / S.stay));
    }
    /* standing: one copy slides out to one side, back, and out to the other */
    g.still = clamp((g.still || 0) + (s.v > 60 ? -dt : dt) / .2, 0, 1);
    const side = Math.sin(g.t * 3.2) * S.sway * g.still;
    if (S.many && Math.abs(side) > 3) for (const it of body) put(copy(it), S.see * g.k * g.still * Math.min(1, Math.abs(side) / 12), side, side * .3);
  }
  return { ghosting };
};
