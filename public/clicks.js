'use strict';
/* The mark on the street where you clicked to walk, and the cursor. Both are picked in Settings, only for you: `o.click` and `o.cursor` in game.js.
   Marks: a block in MARKS, `draw(D, t)` runs once a picture, t goes from 0 to `time` seconds.
     D.flat([[x, y, z], ...], light)   one filled shape without dents, in units from the spot that was clicked. y goes up the screen, z off the ground. light: the pale tone
     Nothing fades: a mark is whole at once and is then taken away, like the other drawn effects.
   Cursors: a block in CURSORS, `draw(state)` answers what is inside the svg, `spot` is the pixel that points. States: n nothing, f a friend, t an enemy, a attack move */
const Clicks = (() => {
  const TONE = { fg: ['#22d86e', '#dcffe8'], red: ['#ff3b2f', '#ffe1dc'] }; // walking, attack move
  const SHADE = '#0a1022';
  const { min, max, cos, sin, PI } = Math;
  const part = (t, a, b) => max(0, min(1, (t - a) / (b - a)));
  const out = k => 1 - (1 - k) ** 3; // fast, then slower
  const inn = k => k * k;

  /* sliders under Effects in the testing tools: [id, name, start value, min, max, step, unit], the form fx() in fx/kit.js takes. Read with S('ripple.size') */
  const SETTINGS = {
    'Move click: Ripple': [
      ['ripple.time', 'How long it lasts', .46, .15, 1.5, .01, ' s'],
      ['ripple.size', 'Size of everything', 1, .3, 3, .05, ' x'],
      ['ripple.open', 'How long the rings take to open', .3, .05, .46, .01, ' s'],
      ['ripple.outer', 'Outer ring: size', 82, 20, 200, 1, ' units'],
      ['ripple.outerThick', 'Outer ring: thickness', 19, 0, 60, 1, ' units'],
      ['ripple.inner', 'Inner ring: size', 50, 10, 200, 1, ' units'],
      ['ripple.innerThick', 'Inner ring: thickness', 14, 0, 60, 1, ' units'],
      ['ripple.late', 'Inner ring: how much later it starts', .09, 0, .3, .01, ' s'],
      ['ripple.dot', 'Middle dot: size', 21, 0, 60, 1, ' units'],
      ['ripple.dotLife', 'Middle dot: how long it stays', .26, .08, .46, .01, ' s'],
      ['ripple.whole', 'How long the rings stay whole', .1, 0, .4, .01, ' s'],
      ['ripple.bite', 'How unevenly the rings break', 2, 0, 5, .1, ' x'],
      ['ripple.turn', 'Side that breaks first', 132, 0, 360, 1, ' degrees'],
      ['ripple.shadow', 'Shadow', .4, 0, 1, .05, ' x'],
      ['ripple.walk', 'Walking: ring color', '#22d86e', 0, 0, 0, 'color'],
      ['ripple.walkLight', 'Walking: light color', '#dcffe8', 0, 0, 0, 'color'],
      ['ripple.attack', 'Attack move: ring color', '#ff3b2f', 0, 0, 0, 'color'],
      ['ripple.attackLight', 'Attack move: light color', '#ffe1dc', 0, 0, 0, 'color']
    ]
  };
  const START = Object.fromEntries(Object.values(SETTINGS).flat().map(q => [q[0], q[2]]));
  const S = id => (typeof window !== 'undefined' && window.FX && window.FX.get(id)) ?? START[id];
  const LONG = .46; // the times in Ripple are for a mark this long, How long it lasts stretches them all

  const MARKS = {
    ring: { name: 'Thin ring', time: .35 }, // the first one, drawn in game.js
    /* a drop on water: a spot, then two bold rings that run outward and are eaten from one side */
    ripple: {
      name: 'Ripple',
      get time() {
        return S('ripple.time');
      },
      get shade() {
        return S('ripple.shadow');
      },
      tone: c => (c === 'red' ? [S('ripple.attack'), S('ripple.attackLight')] : [S('ripple.walk'), S('ripple.walkLight')]),
      draw(D, time) {
        const t = (time * LONG) / S('ripple.time');
        const size = S('ripple.size');
        const whole = S('ripple.whole');
        const open = S('ripple.open');
        const ring = (r, thick, from, turn, light) => {
          const N = 44;
          const eaten = inn(part(t, from, max(from + .06, .42))) * S('ripple.bite');
          const last = 1 - inn(part(t, .34, LONG)); // whatever is left goes before the end
          const least = min(3.5, thick * .2); // never as thin as a hair
          const at = i => {
            const a = (i / N) * 2 * PI + turn;
            const w = max(0, thick * (1 - eaten * (1.15 + .85 * cos(a - turn)))) * last;
            const inside = max(0, r - w);
            return [cos(a) * r * size, sin(a) * r * size, cos(a) * inside * size, sin(a) * inside * size, w];
          };
          for (let i = 0; i < N; i++) {
            const p = at(i);
            const q = at(i + 1);
            if (min(p[4], q[4]) > least) D.flat([[p[0], p[1]], [q[0], q[1]], [q[2], q[3]], [p[2], p[3]]], light);
          }
        };
        const late = S('ripple.late');
        const turn = (S('ripple.turn') * PI) / 180;
        const [outer, inner] = [S('ripple.outer'), S('ripple.inner')];
        ring(outer * (.3 + .7 * out(part(t, 0, open))), S('ripple.outerThick'), whole, turn);
        if (t > late) ring(inner * (.16 + .84 * out(part(t, late, late + open))), S('ripple.innerThick'), whole + late, turn + 2.9, 1);
        const dot = S('ripple.dot') * size * (1 - inn(part(t, .06, S('ripple.dotLife'))));
        if (dot > .5) D.flat(Array.from({ length: 18 }, (_, i) => [cos((i / 9) * PI) * dot, sin((i / 9) * PI) * dot]), 1);
      }
    }
  };

  const RED = ['#ff3b2f', '#ffb3a8', '#a81410'];
  const tones = (s, own) => (s === 't' || s === 'a' ? RED : own);
  const shape = (d, fill, more = '') => `<path d='${d}' fill='${fill}' ${more}/>`;
  const INK = `stroke='#0b0f1c' stroke-width='2.4' stroke-linejoin='round'`;
  const CURSORS = {
    /* a dot, and a ring while you pick where to attack move */
    dot: {
      name: 'Dot',
      spot: [14, 14],
      draw(s) {
        const c = s === 'a' || s === 't' ? RED[0] : '#f4f4f4';
        if (s !== 'a') return `<circle cx='14' cy='14' r='8' fill='${c}' stroke='#000' stroke-width='2'/>`;
        const ring = (color, wide) => `<circle cx='14' cy='14' r='9' fill='none' stroke='${color}' stroke-width='${wide}'/>`;
        return ring('#000', 5) + ring(c, 2.5) + `<circle cx='14' cy='14' r='2' fill='${c}'/>`;
      }
    },
    /* League: left edge straight down, right edge at 45 degrees. The window in the blade turns blue over a friend, over an enemy it becomes a sword */
    blade: {
      name: 'Blade',
      spot: [3, 3],
      draw(s) {
        const [c, light, dark] = tones(s, ['#e9edf5', '#ffffff', '#8c97b3']);
        if (s === 't') {
          return shape('M3 3 L13 7 L24 18 L18 24 L7 13 Z', c, INK) + shape('M3 3 L13 7 L24 18 L21 21 Z', light) + shape('M27 14 L30 17 L17 30 L14 27 Z', '#f4f4f4', INK) + shape('M25.5 22.5 L32 29 L29 32 L22.5 25.5 Z', dark, INK);
        }
        return shape('M3 3 L3 29 L12 22 L27 20 Z', c, INK) + shape('M3 3 L12 22 L3 29 Z', dark) + shape('M8 13 L17.5 18.6 L12.6 19.4 Z', s === 'f' ? '#3b5bff' : s === 'a' ? '#ffffff' : '#0b0f1c');
      }
    }
  };

  const markOf = k => MARKS[k] || MARKS.ring;
  const cursorOf = k => CURSORS[k] || CURSORS.dot;
  const picture = (k, s = 'n') => `data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='36' height='36' viewBox='0 0 36 36'>${cursorOf(k).draw(s)}</svg>`)}`;

  /* one mark { x, y, t, c } with the pen for the street. First its shadow, then itself */
  function draw(pen, k, m) {
    const M = markOf(k);
    const [tone, light] = M.tone ? M.tone(m.c) : TONE[m.c] || TONE.fg;
    const shade = M.shade ?? .4;
    const all = [];
    M.draw({ flat: (p, pale) => all.push([p, pale]) }, m.t);
    for (const [p, pale] of all) {
      if (pale) continue;
      pen.poly(p.map(([x, y, z = 0]) => [m.x + x + 5, m.y + y + z * .25 - 7, 0]));
      pen.fill(SHADE, shade);
    }
    for (const [p, pale] of all) {
      pen.poly(p.map(([x, y, z = 0]) => [m.x + x, m.y + y, z]));
      pen.fill(pale ? light : tone);
    }
  }
  return { SETTINGS, MARKS, CURSORS, markOf, cursorOf, picture, draw };
})();
if (typeof module !== 'undefined') module.exports = Clicks;
