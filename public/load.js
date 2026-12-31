/* The loading screen: what is being loaded, and how far it is. It starts before everything else, and comes back when a match, the arena or the Workshop opens.

   Load.show('Testing arena', 'tool')     covers the screen. The color is the line color of the screen it leads to (ui.css)
   Load.step('models', 'Loading Clobber', 2, 7)   the next thing, and how much of it is there already
   Load.hide()                            it is all there
   Load.later('Getting Gimbal ready')      the small line for what loads behind the game, '' takes it away

   How long each part of the bar is comes from the last time on this computer. While the page is busy with a step it cannot move the bar itself, so it
   tells the browser beforehand how long the step should take and the browser moves it: a CSS transition of transform runs on while the page stands still */
const Load = (() => {
  const STEPS = { files: 500, setup: 500, place: 800, models: 500, shaders: 1100, sheets: 900, last: 300 }; // in this order. ms, the first time here
  const ORDER = Object.keys(STEPS);
  const $ = id => document.getElementById(id);
  let title = '',
    now = '',
    since = 0,
    up = false,
    at = 0, // how far the bar is told to go
    sure = '';
  let took = {};
  let plan = STEPS;
  const saved = () => {
    try {
      return JSON.parse(localStorage.mobaLoad || '{}') || {};
    } catch {
      return {};
    }
  };

  const move = (to, ms) => {
    if (to <= at) return;
    at = to;
    const b = $('loadbar');
    b.style.transitionDuration = Math.round(ms) + 'ms';
    b.style.transform = `scaleX(${to.toFixed(4)})`;
  };
  /* from where to where a step is on the bar. Steps before the first one that was used do not count: a match has no files left to get */
  let first = 0;
  const part = k => {
    const l = ORDER.slice(first);
    const all = l.reduce((s, q) => s + plan[q], 0);
    const from = l.slice(0, l.indexOf(k)).reduce((s, q) => s + plan[q], 0);
    return [from / all, plan[k] / all];
  };

  const close = () => {
    if (now) took[now] = (took[now] || 0) + performance.now() - since;
  };

  const L = {
    get up() {
      return up;
    },
    show(t, color = 'ink', from = 'place') {
      title = t;
      up = true;
      at = 0;
      now = sure = '';
      took = {};
      first = ORDER.indexOf(from);
      const old = saved()[t] || {};
      plan = Object.fromEntries(ORDER.map(k => [k, Math.max(60, old[k] ?? STEPS[k])]));
      const b = $('loadbar');
      b.style.transitionDuration = '0s';
      b.style.transform = 'scaleX(0)';
      b.getBoundingClientRect(); // or the bar would run back from the end of the last time
      $('load').style.setProperty('--c', `var(--${color})`);
      $('loadname').textContent = t;
      $('loadof').textContent = $('loadwhat').textContent = '';
      $('load').hidden = false;
    },
    step(k, what, n, of) {
      if (!up) return;
      const [from, wide] = part(k);
      if (k !== now) {
        close();
        now = k;
        since = performance.now();
        if (of == null) move(from + wide * .95, plan[k]);
      }
      if (of) move(from + (wide * n) / of, 250);
      const text = of ? `${n} of ${of}` : '';
      if (sure === what + text) return;
      sure = what + text;
      $('loadwhat').textContent = what;
      $('loadof').textContent = text;
    },
    hide() {
      if (!up) return;
      close();
      up = false;
      now = '';
      $('load').hidden = true;
      try {
        const all = saved();
        all[title] = Object.fromEntries(Object.entries(took).map(([k, v]) => [k, Math.round(v)]));
        localStorage.mobaLoad = JSON.stringify(all);
      } catch {}
    },
    later(what) {
      const l = $('later');
      if (l && l.textContent !== what) l.textContent = what;
    }
  };

  /* the first time, before any other script is there. main opens on the home screen, the other branches in the arena (start() in game.js) */
  const arena = window.ONLINE && (/^#arena$/i.test(location.hash) || (!/^#([a-z]{4}|bathhouse)$/i.test(location.hash) && window.BUILD && BUILD.branch !== 'main'));
  if (/^\?effects/.test(location.search)) L.show('Workshop', 'tool', 'files');
  else if (arena) L.show('Testing arena', 'tool', 'files');
  else L.show('Main menu', 'ink', 'files');
  L.step('files', 'Getting the files');
  addEventListener('error', e => {
    // a script that broke: better a half finished screen than one that loads forever
    if (e.message && up) setTimeout(() => L.hide(), 3000);
  });
  return L;
})();
