'use strict';
/* The looks of the health bars over heads, picked in Settings, only for you: `o.bars` in game.js. Framed is the one everybody starts with.
   A look is one block in LOOKS. It draws in pixels at the normal camera height, from the top left corner of the bar (0, 0). game.js moves and shrinks the canvas.
     champ(g, S)   a champion. S: { w, h, hp, max, shield, was (health a moment ago), tone, level, seg (health for each tick), exec (0 to 1, the line of an execute), ex (0 to 1, the glow under that line),
                   cast (0 to 1), done (the blink after a cast), atk (your attack timer, null for others), pips (Clobber's hits), mana (0 to 1, null without any), mag (Crow's shots: { n, of, load 0 to 1 }), named (there is a name over the bar), full (false from far away: only the bar) }
     small(g, S)   minions, camps and towers: w, h, hp, max, shield, was, tone, seg (0: no ticks)
     straight      no edge leans, so hurtbar.js can light up what was just lost
     up            how far over the bar the name stands
   What each one follows: Framed is League's champion bar, Slash the bars of Street Fighter 6, Cutout the battle screen of Persona 5, Plain is the game's own first bar */
const HpBars = (() => {
  /* light, middle, dark, and the ground of the level box */
  const TONE = {
    grn: ['#8df08a', '#35c463', '#178243', '#0d2b1a'],
    blu: ['#8fc4ff', '#3f86ff', '#2350c4', '#0d1c3d'],
    red: ['#ff8f7d', '#ff3b2f', '#b01a14', '#3a0c0a'],
    yel: ['#ffe98a', '#ffc81f', '#b9820a', '#33260a']
  };
  const INK = '#090b10';
  const FONT = 'Overpass,Arial,sans-serif';
  const { min, max, ceil, sin } = Math;

  const box = (g, c, x, y, w, h) => {
    g.fillStyle = c;
    g.fillRect(x, y, w, h);
  };
  const poly = (g, c, ...p) => {
    g.beginPath();
    p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.closePath();
    g.fillStyle = c;
    g.fill();
  };
  /* a slab that leans: its bottom is `lean` further right than its top */
  const slab = (g, c, x, y, w, h, lean) => w > 0 && poly(g, c, [x, y], [x + w, y], [x + w + lean, y + h], [x + lean, y + h]);
  const text = (g, s, x, y, size, c = '#fff', align = 'center') => {
    g.font = `800 ${size}px ${FONT}`;
    g.textAlign = align;
    g.fillStyle = c;
    g.fillText(s, x, y);
  };
  const down = (g, h, a, b, c) => {
    const l = g.createLinearGradient(0, 0, 0, h);
    l.addColorStop(0, a);
    l.addColorStop(.45, b);
    l.addColorStop(1, c);
    return l;
  };
  /* where health, shield and what was just lost end, in pixels */
  const ends = S => {
    const all = max(S.max, S.hp + S.shield);
    const at = v => (S.w * min(all, max(0, v))) / all;
    return { at, hp: at(S.hp), was: at(S.was), sh: at(S.hp + S.shield) };
  };
  const ticks = (S, at, draw) => {
    if (S.seg) for (let v = S.seg; v < S.max; v += S.seg) draw(at(v), v % 1000 === 0);
  };
  const pips = (g, S, y, lean = 0) => {
    if (S.named) y -= 16; // over the name
    if (S.pips > 0) for (let i = 0; i < 10; i++) slab(g, i < S.pips ? (S.pips >= 10 ? '#ff3b2f' : '#ffd60a') : '#000a', i * 11, y, 9, 5, lean);
    /* shots in a gun: blue ones, and a pale bar that fills up during a reload */
    if (S.mag) { const { n, of, load } = S.mag, c = 110 / of; for (let i = 0; i < of; i++) { slab(g, '#000a', i * c, y, c - 2, 5, lean); const k = load ? Math.min(1, Math.max(0, load * of - i)) : i < n ? 1 : 0; if (k) slab(g, load ? '#c9cedb' : '#3f8cff', i * c, y, (c - 2) * k, 5, lean); } }
  };
  /* mana, a thin line under the health. THIN is how much taller that makes the bar */
  const THIN = 5;
  const tall = S => (S.mana == null ? 0 : THIN);
  const juice = (g, S, lean = 0) => S.mana == null || slab(g, '#86cbff', lean, S.h + 1, S.w * S.mana, THIN - 1, lean * .5);
  /* your attack timer, and under it the bar of a cast. From y down, leaning like the look */
  const under = (g, S, y, lean = 0, ink = INK) => {
    if (S.atk != null) {
      slab(g, ink, -1, y, S.w + 2, 5, lean * .5);
      slab(g, '#ffd60a', lean * .1, y + 1, S.w * S.atk, 3, lean * .3);
      y += 7;
    }
    if (S.cast > 0 || S.done) {
      slab(g, ink, -2, y, S.w + 4, 9, lean);
      slab(g, S.done ? '#ffffff' : '#58c8ff', lean * .2, y + 2, S.w * (S.done ? 1 : S.cast), 5, lean * .55);
    }
  };
  /* the line of an execute (Ike's R), and a red glow all around once somebody is under it */
  const kill = (g, S, at, lean = 0) => {
    if (!(S.exec > 0)) return;
    const x = at(S.exec * S.max);
    slab(g, '#111', x - 2, -3, 4, S.h + 6, lean);
    slab(g, '#f2f2f2', x - 1, -3, 2, S.h + 6, lean);
    if (!S.ex) return;
    g.save();
    g.shadowColor = '#ff1a2e';
    g.shadowBlur = 8 + 10 * S.ex;
    g.strokeStyle = `rgba(255,40,56,${.75 + .25 * S.ex})`;
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(-3, -3);
    g.lineTo(S.w + 3, -3);
    g.lineTo(S.w + 3 + lean, S.h + 3);
    g.lineTo(-3 + lean, S.h + 3);
    g.closePath();
    g.stroke();
    g.restore();
  };

  const LOOKS = {
    /* League: a dark steel frame, the level in a box of its own, light from above, ticks hanging from the top */
    framed: {
      name: 'Framed',
      straight: 1, // the lost piece is drawn over it by hurtbar.js
      up: 10,
      bar(g, S) {
        const e = ends(S);
        const t = TONE[S.tone];
        box(g, '#1a1e26', 0, 0, S.w, S.h);
        if (e.was > e.hp) box(g, '#ffb057', 0, 0, e.was, S.h); // what was just lost
        box(g, down(g, S.h, t[0], t[1], t[2]), 0, 0, e.hp, S.h);
        if (S.shield > 0) box(g, down(g, S.h, '#ffffff', '#dfe6ee', '#a9b5c4'), e.hp, 0, e.sh - e.hp, S.h);
        ticks(S, e.at, (x, big) => box(g, INK, x - (big ? 1 : .5), 0, big ? 2 : 1, big ? S.h : S.h * .5));
        return e;
      },
      champ(g, S) {
        const t = TONE[S.tone];
        const m = tall(S);
        box(g, INK, -3, -3, S.w + 6, S.h + 6 + m);
        box(g, '#6d7787', -2, -2, S.w + 4, S.h + 4 + m);
        box(g, INK, -1, -1, S.w + 2, S.h + 2 + m);
        juice(g, S);
        const e = this.bar(g, S);
        if (S.full) {
          box(g, INK, -26, -6, 24, 23);
          box(g, '#8b95a5', -25, -5, 22, 21);
          box(g, t[3], -23.5, -3.5, 19, 18);
          text(g, S.level, -14, 10.5, 14);
          under(g, S, S.h + 4 + m);
          pips(g, S, -10);
        }
        kill(g, S, e.at);
      },
      small(g, S) {
        box(g, INK, -2, -2, S.w + 4, S.h + 4);
        if (S.h > 5) {
          box(g, '#6d7787', -1.5, -1.5, S.w + 3, S.h + 3);
          box(g, INK, -.75, -.75, S.w + 1.5, S.h + 1.5);
        }
        this.bar(g, S);
      }
    },

    /* Street Fighter 6: everything leans, dark at the back and bright at the front, with a thin light edge */
    slash: {
      name: 'Slash',
      up: 10,
      bar(g, S, lean) {
        const e = ends(S);
        const t = TONE[S.tone];
        slab(g, '#1b1e28', 0, 0, S.w, S.h, lean);
        slab(g, '#ffffff', 0, 0, e.was, S.h, lean);
        const l = g.createLinearGradient(0, 0, max(1, e.hp), 0);
        l.addColorStop(0, t[2]);
        l.addColorStop(1, t[1]);
        slab(g, l, 0, 0, e.hp, S.h, lean);
        slab(g, t[0], max(0, e.hp - 3), 0, min(3, e.hp), S.h, lean); // the bright front edge
        if (S.shield > 0) slab(g, '#ffe14a', e.hp, 0, e.sh - e.hp, S.h, lean);
        ticks(S, e.at, (x, big) => (big ? slab(g, INK, x - 1, 0, 2, S.h, lean) : slab(g, INK, x - .5 + lean * .55, S.h * .55, 1, S.h * .45, lean * .45)));
        return e;
      },
      champ(g, S) {
        const t = TONE[S.tone];
        const K = 6;
        const m = tall(S);
        const k = (m * K) / S.h; // the lean goes on below
        slab(g, INK, -4, -3, S.w + 7, S.h + 6 + m, K + 1 + k);
        slab(g, '#f4f4f4', -2, -1.5, S.w + 3.5, S.h + 3 + m, K + .5 + k);
        slab(g, INK, -.6, -.5, S.w + 1.1, S.h + 1 + m, K + k);
        juice(g, S, K);
        const e = this.bar(g, S, K);
        if (S.full) {
          slab(g, INK, -29, -6, 23, S.h + 9, K + 2.5);
          slab(g, t[2], -26.5, -4.5, 19, S.h + 6, K + 1.6);
          slab(g, '#ffffff', -26.5, -4.5, 19, 1.5, .5);
          text(g, S.level, -13.5, 10, 14);
          under(g, S, S.h + 4 + m, 4);
          pips(g, S, -10, 2);
        }
        kill(g, S, e.at, K);
      },
      small(g, S) {
        const K = min(5, S.h * .8);
        slab(g, INK, -2.5, -2, S.w + 5, S.h + 4, K);
        this.bar(g, S, K);
      }
    },

    /* Persona 5: paper cut with scissors, no two edges alike, the level on a scrap of its own and the health as a number */
    cutout: {
      name: 'Cutout',
      up: 13,
      bar(g, S, y, h) {
        const e = ends(S);
        const t = TONE[S.tone];
        const cut = (c, a, b) => b > a && poly(g, c, [a, y], [b + 1.5, y], [b - 1.5, y + h], [a, y + h]); // the end is always a slanted cut
        cut('#3a3d47', 0, S.w);
        cut('#ffffff', 0, e.was);
        if (S.shield > 0) cut('#ffd60a', 0, e.sh);
        cut(t[1], 0, e.hp);
        ticks(S, e.at, (x, big) => box(g, INK, x - (big ? 1 : .5), big ? y : y + h * .6, big ? 2 : 1, big ? h : h * .4));
        return e;
      },
      champ(g, S) {
        const t = TONE[S.tone];
        const W = S.w;
        const H = S.h + tall(S);
        const more = S.full ? 36 : 5; // room for the number
        poly(g, '#ffffff', [-8, -5], [W * .4, -7.5], [W + more + 3, -6], [W + more - 1, H + 6], [W * .55, H + 4], [-5, H + 6]);
        poly(g, INK, [-6, -3.5], [W * .4, -5.8], [W + more, -4.4], [W + more - 3.4, H + 4.2], [W * .55, H + 2.2], [-3.4, H + 4]);
        const e = this.bar(g, S, 0, S.h - 1);
        juice(g, S);
        if (S.full) {
          poly(g, INK, [-31, -8], [-5, -11], [-2, H + 7], [-27, H + 9]);
          poly(g, t[1], [-28.5, -5.5], [-7, -8], [-4.7, H + 4.7], [-25, H + 6.3]);
          g.save();
          g.translate(-16.5, S.h / 2);
          g.rotate(-.12);
          text(g, S.level, 0, 6, 17);
          g.restore();
          g.save();
          g.translate(W + 5, S.h - .5);
          g.transform(1, -.06, -.2, 1, 0, 0);
          text(g, ceil(S.hp), 0, 0, 12, '#fff', 'left');
          g.restore();
          under(g, S, H + 7, -2);
          pips(g, S, -16, -2);
        }
        kill(g, S, e.at);
      },
      small(g, S) {
        poly(g, INK, [-4, -2], [S.w * .6, -3], [S.w + 4, -2], [S.w + 2, S.h + 2.5], [S.w * .4, S.h + 2], [-2.5, S.h + 3]);
        this.bar(g, S, 0, S.h);
      }
    },

    /* the game's first bar: a black box with a thin light line and flat colors */
    plain: {
      name: 'Plain',
      straight: 1, // the lost piece is drawn over it by hurtbar.js
      up: 8,
      bar(g, S, edge) {
        const e = ends(S);
        box(g, '#000', -2, -2, S.w + 4, S.h + 4);
        g.strokeStyle = edge;
        g.lineWidth = 1;
        g.strokeRect(-1.5, -1.5, S.w + 3, S.h + 3);
        if (e.was > e.hp) box(g, '#ffffff', 0, 0, e.was, S.h);
        box(g, { grn: '#35c463', blu: '#3b5bff', red: '#ff3b2f', yel: '#ffd60a' }[S.tone], 0, 0, e.hp, S.h);
        if (S.shield > 0) box(g, '#ffd60a', e.hp, 0, e.sh - e.hp, S.h);
        ticks(S, e.at, (x, big) => box(g, '#000', Math.round(x), 0, big ? 2 : 1, big ? S.h : S.h * .5));
        return e;
      },
      champ(g, S) {
        const m = tall(S);
        if (m) box(g, '#000', -2, S.h, S.w + 4, m + 3);
        const e = this.bar(g, S, '#f4f4f4');
        if (m) box(g, '#86cbff', 0, S.h + 3, S.w * S.mana, 4);
        kill(g, S, e.at);
        if (!S.full) return;
        box(g, '#000', -24, -2, 21, 14);
        text(g, S.level, -13.5, 9.5, 14, '#f4f4f4');
        /* yours always stays under the place of the attack timer */
        const low = (S.tone === 'grn' ? 21 : 13) + m;
        if (S.cast > 0 || S.done) {
          box(g, '#000', -2, low, S.w + 4, 9);
          box(g, S.done ? '#ffffff' : '#58c8ff', 0, low + 2, S.w * (S.done ? 1 : S.cast), 5);
        }
        if (S.atk != null) {
          box(g, '#000', -1, 13 + m, S.w + 2, 5);
          box(g, '#ffd60a', 0, 14 + m, S.w * S.atk, 3);
        }
        pips(g, S, -10);
      },
      small(g, S) {
        this.bar(g, S, S.seg ? '#f4f4f4' : '#9a9a9a');
      }
    }
  };

  const lookOf = k => (Object.hasOwn(LOOKS, k) ? LOOKS[k] : LOOKS.framed);
  /* the glow under an execute line, at the time t in seconds */
  const pulse = t => .6 + .4 * sin(t * 9);
  return { LOOKS, lookOf, pulse };
})();
if (typeof module !== 'undefined') module.exports = HpBars;
