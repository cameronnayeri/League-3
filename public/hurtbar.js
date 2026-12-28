'use strict';
/* What was just lost on a health bar: the lost piece lights up, waits a moment, then shrinks away toward the health that is left. Looks only.
   The model is League's own (Riot's "HP Bar Update" video, frame by frame at 30 a second): the health drops at once, the lost piece is one bright red block for about 0.1 s and is gone 0.1 s later.
   Ours stays a little longer and starts with a flash, and hits that come quickly after each other add up to one long piece. Enemy bars are as bright a red as the block would be, so there it has its own color.
     Hurt.at(u, now)                     how much health the bar still shows: { v, lit (1 at the hit, then down to 0) }. Asking twice in one picture is fine. now: the match's clock
     Hurt.color(tone, lit)               the color of the piece, tone as in C in game.js: 'red' is an enemy
     Hurt.draw(g, u, now, box, tone)     draws it on a bar. box: { x, y, w, h, tot (health and shield the whole width stands for), big (a champion or a boss: it may glow) }
   Every number is a slider: Effects, Health bar damage */
const Hurt = (() => {
  /* [id, name, start value, min, max, step, unit], the form fx() in fx/kit.js takes */
  const SETTINGS = {
    'Health bar damage': [
      ['hurt.hold', 'Lost piece stays whole', .18, 0, 1.5, .01, ' s'],
      ['hurt.shrink', 'Then shrinks away in', .22, 0, 1.5, .01, ' s'],
      ['hurt.most', 'Quick hits add up for at most', .8, 0, 4, .05, ' s'],
      ['hurt.flash', 'Flash at the hit: how long', .14, 0, 1, .01, ' s'],
      ['hurt.bright', 'Flash at the hit: how strong', 1, 0, 1, .05, ' x'],
      ['hurt.pop', 'Lost piece sticks out of the bar', 2, 0, 10, .5, ' px'],
      ['hurt.glow', 'Glow around it: size', 7, 0, 30, 1, ' px'],
      ['hurt.glowS', 'Glow around it: strength', .5, 0, 1, .05, ' x'],
      ['hurt.full', 'Pops and glows fully from a hit of', 20, 1, 100, 1, '% health'],
      ['hurt.foe', 'Color on enemy bars', '#ffd9a0', 0, 0, 0, 'color'],
      ['hurt.own', 'Color on all other bars', '#ff1f1f', 0, 0, 0, 'color'],
      ['hurt.white', 'Color of the flash', '#ffffff', 0, 0, 0, 'color']
    ]
  };
  const START = Object.fromEntries(Object.values(SETTINGS).flat().map(q => [q[0], q[2]]));
  const S = id => globalThis.FX?.get(id) ?? START[id];
  const { min, max } = Math;
  const GONE = .5; // not asked about for this long (in the fog, off the screen): what was lost meanwhile does not light up late

  let seen = new WeakMap();
  function at(u, now) {
    let l = seen.get(u);
    if (!l || Math.abs(now - l.now) > GONE) seen.set(u, (l = { v: u.hp, hp: u.hp, lit: 0, wait: 0, age: 0, rate: 0, now }));
    const pass = max(0, now - l.now);
    l.now = now;
    if (pass) {
      l.lit = max(0, l.lit - pass / max(.001, S('hurt.flash')));
      l.wait -= pass;
      l.age = l.v > l.hp ? l.age + pass : 0;
    }
    if (u.hp < l.hp - .5) {
      l.lit = 1;
      if (l.age < S('hurt.most')) {
        l.wait = S('hurt.hold');
        l.rate = 0;
      }
    }
    l.hp = u.hp;
    if (l.v > u.hp && l.wait <= 0) {
      const time = S('hurt.shrink');
      l.rate = max(l.rate, time > 0 ? (l.v - u.hp) / time : Infinity); // the same speed all the way, faster when more is lost meanwhile
      l.v = pass || !time ? l.v - (time ? l.rate * pass : Infinity) : l.v;
    }
    if (l.v <= u.hp) {
      l.v = u.hp;
      l.rate = l.age = 0;
    }
    return l;
  }

  const rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
  function color(tone, lit, a = 1) {
    const from = rgb(S(tone === 'red' ? 'hurt.foe' : 'hurt.own'));
    const to = rgb(S('hurt.white'));
    const k = lit * S('hurt.bright');
    return `rgb(${from.map((v, i) => Math.round(v + (to[i] - v) * k)).join(' ')}/${a})`;
  }

  function draw(g, u, now, { x, y, w, h, tot, big }, tone) {
    const l = at(u, now);
    if (l.v <= u.hp) return;
    const sh = u.shield || 0;
    const a = x + (w * min(tot, max(0, u.hp) + sh)) / tot;
    const b = x + (w * min(tot, l.v + sh)) / tot;
    if (b - a < .25) return;
    const size = min(1, ((l.v - u.hp) / u.max) * (100 / S('hurt.full'))); // a big hit is louder, not only longer
    const glow = S('hurt.glow') * size;
    if (big && glow > .5 && l.lit > 0) {
      /* three see-through frames, much cheaper than a blur */
      g.fillStyle = color(tone, l.lit, (S('hurt.glowS') * l.lit) / 3);
      for (const k of [1, .62, .3]) g.fillRect(a, y - glow * k, b - a + glow * k, h + 2 * glow * k); // not over the health that is left, its end stays sharp
    }
    const pop = big ? S('hurt.pop') * size * l.lit : 0;
    g.fillStyle = color(tone, l.lit);
    g.fillRect(a, y - pop, b - a, h + 2 * pop);
  }

  return { SETTINGS, at, color, draw, wipe: () => (seen = new WeakMap()) };
})();
if (typeof module !== 'undefined') module.exports = Hurt;
