'use strict';
/* Everything you hear of Crow, Cameron's own mixes from her sound board. crow-kit.js hands the events on, sound.js has the list (crow...).
   What waits is counted on the clock of the match, so slow motion and pause reach it. */
window.CrowSound = env => {
  const LEVER = .21, KILL = .12; // the lever clicks that long after a shot, the kill is heard that long after the hit
  const UP = [0, 2, 4, 7]; // half tones: every bounce of Q is a note higher
  /* How many shots are left, for whoever plays her, so that one shot is enough to know: under the shot the cylinder turns and a faint hollow ring sounds, both
     deeper the fewer there are (crowleft4 to crowleft0 in sound.js). Her repeater is louder, so there it is too */
  const LOUD = 2.2, left = (u, six, play) => u.crH >= 0 ? play('crowleft' + Math.min(4, u.crH), u, 1, six ? 1 : LOUD) : null;
  let later = [], loads = new Map(), shots = new Map(), hits = new Map(), big = new Map(), pistol = new Map();
  env.wipe.push(() => { later = []; for (const m of [loads, shots, hits, big, pistol]) m.clear(); });
  const cut = s => { try { if (s) s.stop(); } catch {} };
  const now = (m, u) => { const q = m.get(u.id); return q && Math.abs(env.NOW - q.at) < .05 ? q : null; };
  const noLever = u => { later = later.filter(l => l.u !== u || l.n !== 'crowlever'); };
  const unload = u => { const q = loads.get(u.id); if (q && q.s) q.s.quiet(); loads.delete(u.id); };

  return {
    /* k: loose or struck. The last bullet has its own shot and hit: they take the place of these, whichever comes first */
    basic(k, e, mine, play) {
      const u = e.u, v = mine ? 1 : .55;
      /* the left revolver of her new R answers the right one: the same shot and hit, a little higher and quieter */
      if (e.two) return void play(k === 'loose' ? 'crowpshot' : 'crowphit', k === 'loose' ? u : e.t, 1.1, v * .7);
      if (k === 'loose') {
        if (u.crPT > 0) { pistol.set(u.id, 1); u.crP > 0 ? play('crowpshot', u, 1, v) : play('crowplast', u, 1, v); if (mine) left(u, true, play); return; } // her pistol, the sixth shot is bigger
        pistol.delete(u.id);
        const six = Crow.six(u); // her revolver has no lever, and sounds like the pistol
        if (six) pistol.set(u.id, 1);
        shots.set(u.id, { at: env.NOW, s: play(six ? 'crowpshot' : 'crowshot', u, 1, v), left: mine && left(u, six, play) });
        if (!six) later.push({ n: 'crowlever', u, v, t: LEVER * Math.min(1, u.def.as / ((env.RATE && env.RATE(u)) || u.as || u.def.as)) }); // sooner when she shoots faster
      } else if (pistol.has(u.id) && !Crow.six(u)) play('crowphit', e.t, 1, mine ? 1 : .5); // the gun she fired last is the one that hits
      else if (!now(big, u)) hits.set(u.id, { at: env.NOW, s: play(pistol.has(u.id) ? 'crowphit' : 'crowhit', e.t, 1, mine ? 1 : .5) });
    },
    heard(e, mine, play) {
      const u = e.u, v = mine ? 1 : .7, at = { x: e.x, y: e.y };
      if (!u) return;
      switch (e.s) {
        case 'crowq': return void play('crowqshot', at, 1, v);
        case 'crowpdraw': noLever(u); return void play('crowpout', u, 1, v);
        case 'crowtwo': noLever(u); unload(u); return void play('crowpout', u, 1, mine ? 1 : .85);
        case 'crowtwoaway': return void play('crowpaway', u, 1, v);
        case 'crowpaway': return void play('crowpaway', u, 1, v);
        case 'crowqhit': return void play('crowqhit', at, 2 ** (UP[Math.min(3, e.n || 0)] / 12), v);
        case 'crowwtoss': return void play('crowthrow', u, 1, v);
        case 'crowwbang': return void play('crowbang', at, 1, mine ? 1 : .85);
        case 'croweroll': return void play('crowroll', u, 1, v);
        case 'crowload': noLever(u); unload(u); loads.set(u.id, { u, at: env.NOW, d: e.d, s: play(Crow.six(u) ? 'crowsload' : 'crowreload', u, 1, v) }); return;
        case 'crowloaded': {
          const q = loads.get(u.id), slow = q && env.NOW - q.at > q.d - .15; // the slow reload has the lever in it already
          if (slow) loads.delete(u.id); else { unload(u); play(Crow.six(u) ? 'crowsquick' : 'crowquick', u, 1, v); }
          return;
        }
        case 'crowload6': return void play('crowbell', u, 1, mine ? 1 : .85);
        case 'crowcock': unload(u); play('crowready', u, 1, 1); return; // a warning, so everybody hears it as loud
        case 'crowlast': { const q = now(shots, u); if (q) { cut(q.s); cut(q.left); } noLever(u); play('crowlast', u, 1, mine ? 1 : .9); return; }
        case 'crowlasthit': { const q = now(hits, u); if (q) cut(q.s); big.set(u.id, { at: env.NOW }); play('crowlasthit', at, 1, mine ? 1 : .9); return; }
        case 'crowagain': later.push({ n: 'crowkill', u, v, t: KILL }); return;
        case 'crowoff': if (u.dead) return; play('crowaway', u, 1, v); play('crowcaw', u, 1, v); return;
        case 'crowback': play('crowland', u, 1, v);
      }
    },
    tick(dt) {
      /* first off the list, then played: a mistake in here must not come back in every picture */
      const due = later.filter(l => (l.t -= dt) <= 0);
      if (due.length) later = later.filter(l => l.t > 0);
      for (const l of due) if (l.n !== 'crowlever' || !l.u.dead) Snd.play(l.n, l.u, 1, l.v); // Snd is a const of sound.js, so there is no window.Snd
      for (const q of loads.values()) if (q.u.dead) unload(q.u);
    }
  };
};
