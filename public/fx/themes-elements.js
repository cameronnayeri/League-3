'use strict';
/* The library of themes, group "Elements". How a theme is written: public/fx/themes.js. How it should look: people/Cameron/PARTICLES.md
   Planned, by key: fire, ice, water, electricity, wind, earth, sand, lava, crystal, plants, poison, petals. More of your own are welcome */
Themes.add('elements', D => {
  const { mix, out, clamp, dice, pop, leave, STAND, CARD, GROUND, shape, behind } = D;

  /* ---------- crystal: a cluster of cut stones breaks out of the street, one far bigger than the rest. Each stone has a dark side, a lit side and a cut top ---------- */
  D.palette('t crystal', { DEEP: '#9c2f8f', LIT: '#f07fc0', CORE: '#fff0f4' });
  const STONE = shape([[-30, 0], [-44, 150], [-22, 214], [16, 232], [40, 168], [28, 0]]), SIDE = shape([[-4, 0], [-10, 158], [16, 232], [40, 168], [28, 0]]), TOP = shape([[-44, 150], [-22, 214], [16, 232], [-10, 158]]), CHIP = shape([[-12, -9], [-3, 15], [13, 8], [9, -12]]);
  /* [to the side, forward or back, lean, size, wider, when it comes] */
  const CLUSTER = [[-6, 22, .06, 1.2, 1.15, 0], [-74, 14, .46, .72, 1, .05], [66, 18, -.4, .86, .9, .03], [30, -14, -.16, .46, 1.2, .08], [-40, -22, .26, .36, 1.2, .11], [104, -8, -.82, .5, .8, .1]];

  return [{
    key: 'crystal',
    name: 'Crystal',
    say: 'A cluster of cut stones breaks out of the street, stands, and cracks into chips.',
    style: 2,
    lasts: 1.5,
    pic: .3,
    play(S) {
      S.play({ ...S.foe, area: 150 }, 1.5, (q, t) => {
        const g = dice(q.seed), T = D.K.top;
        behind([q.x, q.y, 70], 220, .6 * (1 - clamp(t / .9, 0, 1)));
        for (const [i, [x, y, lean, s, w, late]] of CLUSTER.entries()) {
          const up = pop(t - late, .05), gone = leave(t, .8 + i * .05, 1.02 + i * .05), C = [q.x + x, q.y + y, 4];
          if (up <= 0) continue;
          /* it does not fade: it sinks a little and falls apart into chips */
          if (gone < 1) for (const [S0, c, L] of [[STONE, D.C.LIT, 1], [SIDE, D.C.DEEP, 2], [TOP, D.C.CORE, 3]]) T.fill(L + (y < 0 ? 3 : 0), C, STAND, S0, c, 1, { a: lean, sx: s * w * (1 - gone) ** .5, sy: s * up * (1 - .35 * gone) });
          for (let j = 0; j < 4 && gone > 0; j++) {
            const f = t - .85 - i * .05, k = f / g(.35, .55), h = 200 * s * (j + .6) / 4;
            if (k < 1) T.fill(6, [q.x + x + g(-150, 150) * f - Math.sin(lean) * h, q.y + y, Math.max(6, h + 160 * f - 900 * f * f)], CARD, CHIP, j % 3 ? D.C.LIT : D.C.CORE, 1, { a: g(-9, 9) * f, s: g(.7, 1.5) * (1 - k * k) });
          }
        }
        if (t < .45) D.K.street.put(4, [q.x, q.y, 5], GROUND, mix(60, 150, out(t / .2)), mix(60, 150, out(t / .2)), q.seed, t / .45);
      }, { color: 't crystal', under: true });
    }
  }];
});
