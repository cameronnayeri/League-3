/* What F8 shows: where the time goes in every picture, and what the page did while it loaded. The numbers come from perf.js, which is always recording,
   so press it right after something felt slow. Copy gives all of it as text. Only looks, it changes nothing in the game */
const Speed = (() => {
const PF = window.Perf;
const el = (t, c, h) => {
  const e = document.createElement(t);
  if (c) e.className = c;
  if (h != null) e.textContent = h;
  return e;
};
/* one color for each part, by name, so a part keeps its color */
const COLORS = {
  Rules: '#c4122e',
  'Drawing the picture': '#0a5fb4',
  Outlines: '#3b9cff',
  'Placing everyone': '#00707e',
  'Champions and minions': '#00803a',
  'Everything that moves': '#4d7a00',
  'Ability effects': '#7b2d8e',
  'Glowing effects': '#c04fd6',
  'Oil, tar and blood on the street': '#7a4a2b',
  'Marks on the street': '#b8500c',
  'Fog of war': '#59616a',
  'Bars and numbers': '#ffc72c',
  'Buttons, map and tips': '#e08a00',
  'Getting shaders ready': '#16181c'
};
const REST = 'Everything else';
const colorOf = n => COLORS[n] || (/^Rules/.test(n) ? '#c4122e' : '#a3abb3');
/* 1.234 as 1.2, and small numbers with one more digit */
const ms = v => (v >= 10 ? v.toFixed(0) : v >= 1 ? v.toFixed(1) : v.toFixed(2));

let box = null;
let tab = 'now';
let body = null;
let timer = 0;
let server = null;
let hold = false;

/* ---------- the graphics card's own time, where the browser tells it (Chrome does). Only while this is open */
let gl = null;
let ext = null;
let asked = null;
let gpu = [];
const waiting = [];

function before() {
  if (!box || !window.W3) return;
  if (!gl) {
    gl = W3.R.renderer.getContext();
    ext = gl.getExtension('EXT_disjoint_timer_query_webgl2');
  }
  if (!ext) return;
  while (waiting.length && gl.getQueryParameter(waiting[0], gl.QUERY_RESULT_AVAILABLE)) {
    const q = waiting.shift();
    if (!gl.getParameter(ext.GPU_DISJOINT_EXT)) gpu.push(gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6);
    if (gpu.length > 120) gpu.shift();
    gl.deleteQuery(q);
  }
  if (waiting.length > 6) return;
  asked = gl.createQuery();
  gl.beginQuery(ext.TIME_ELAPSED_EXT, asked);
}

function after() {
  if (!asked) return;
  gl.endQuery(ext.TIME_ELAPSED_EXT);
  waiting.push(asked);
  asked = null;
}
const card = () => (gpu.length ? gpu.reduce((a, b) => a + b) / gpu.length : null);

/* ---------- now */
const row = (color, name, a, b, share) => {
  const r = el('div', 'sprow');
  const dot = el('i');
  dot.style.background = color;
  const bar = el('u');
  bar.style.cssText = `width:${Math.min(100, share * 100)}%;background:${color}`;
  r.append(dot, el('span', '', name), el('b', '', a), el('em', '', b), bar);
  return r;
};
/* the parts of one step of the rules on their own, they are inside Rules in the picture */
const split = parts => [parts.filter(p => !/^Rules: /.test(p.name)), parts.filter(p => /^Rules: /.test(p.name))];

/* the last pictures as thin columns, one color for each part. The line is what a screen with 60 pictures a second allows */
function graph(cv, list) {
  const g = cv.getContext('2d');
  const W = (cv.width = cv.clientWidth * devicePixelRatio);
  const H = (cv.height = cv.clientHeight * devicePixelRatio);
  const top = Math.max(20, Math.min(100, list.reduce((m, f) => Math.max(m, f.js, Math.min(f.gap, 60)), 0) * 1.1));
  const w = W / 240;
  g.clearRect(0, 0, W, H);
  list.slice(-240).forEach((f, i) => {
    let y = H;
    let left = f.js;
    g.fillStyle = '#d3d8dd';
    g.fillRect(i * w, H - (f.gap / top) * H, w, H);
    for (let j = 0; j < PF.names.length; j++) {
      const v = f.parts[j] || 0;
      if (v < .02) continue;
      const h = (v / top) * H;
      g.fillStyle = colorOf(PF.names[j]);
      g.fillRect(i * w, y - h, w, h);
      y -= h;
      left -= v;
    }
    g.fillStyle = '#a3abb3';
    g.fillRect(i * w, y - (Math.max(0, left) / top) * H, w, (Math.max(0, left) / top) * H);
  });
  g.fillStyle = '#16181c';
  g.font = `${11 * devicePixelRatio}px Overpass,Arial`;
  for (const v of [8.3, 16.7]) {
    const y = H - (v / top) * H;
    if (y < 4) continue;
    g.fillRect(0, y, W, 1);
    g.fillText(`${Math.round(1000 / v)} a second`, 4, y - 3 * devicePixelRatio);
  }
}

function now() {
  const list = PF.pictures(300);
  const s = PF.sum(list);
  if (!s) return [el('p', 'mut', 'No pictures yet.')];
  const out = [];
  const big = el('div', 'spbig');
  const put = (v, n) => {
    const d = el('div');
    d.append(el('b', '', v), el('span', '', n));
    big.append(d);
  };
  put(s.fps.toFixed(0), 'pictures a second');
  put(ms(s.gap.mean) + ' ms', 'from picture to picture');
  put(ms(s.gap.p99) + ' ms', 'the slowest 1 in 100');
  put(ms(s.js.mean) + ' ms', 'work of the page');
  put(card() == null ? 'not told' : ms(card()) + ' ms', 'work of the graphics card');
  const cv = el('canvas');
  out.push(big, cv);
  requestAnimationFrame(() => cv.isConnected && graph(cv, list));

  const [parts, rules] = split(s.parts);
  const all = parts.reduce((a, p) => a + p.mean, 0) + rules.reduce((a, p) => a + p.mean, 0);
  const inRules = rules.reduce((a, p) => a + p.mean, 0);
  const R = parts.find(p => p.name === 'Rules');
  if (R) R.mean += inRules;
  const other = Math.max(0, s.js.mean - all);
  const most = Math.max(s.js.mean, .1);
  out.push(el('h3', '', 'One picture, average and worst in ms'));
  for (const p of parts.concat({ name: REST, mean: other, worst: null }).sort((a, b) => b.mean - a.mean)) {
    out.push(row(colorOf(p.name), p.name, ms(p.mean), p.worst == null ? '' : ms(p.worst), p.mean / most));
  }
  out.push(el('p', 'mut', 'Gray in the graph is waiting: for the graphics card, the browser or the screen.'));

  const step = server ? server.parts.filter(p => /^Rules|^Telling/.test(p.name)) : rules;
  if (step.length) {
    const sum = step.reduce((a, p) => a + p.mean, 0);
    out.push(el('h3', '', server ? `One step on the server: ${ms(server.js.mean)} ms, worst ${ms(server.js.worst)} ms. It has 16.7` : 'Inside the rules, for each picture'));
    for (const p of step) out.push(row(colorOf('Rules'), p.name.replace('Rules: ', '').replace(/^./, c => c.toUpperCase()), ms(p.mean), ms(p.worst), p.mean / sum));
  }

  const late = PF.slow.slice(-8).reverse();
  out.push(el('h3', '', 'Slow moments, newest first'));
  if (!late.length) out.push(el('p', 'mut', 'None so far. A picture that takes longer than 50 ms is listed here with its reason.'));
  for (const f of late) {
    const p = el('p');
    const mine = f.top.map(([n, v]) => `${n} ${ms(v)}`).join(', ');
    p.append(el('b', '', `${ms(f.ms)} ms`), ` ${((performance.now() - f.at) / 1000).toFixed(0)} s ago. ${f.js < f.ms * .5 ? 'Mostly waiting for the browser or the graphics card' : mine || 'Work that has no name yet'}`);
    out.push(p);
  }
  return out;
}

/* ---------- loading */
const KINDS = [
  ['Scripts', /\.js$|\.css$|^$/, '#59616a'],
  ['Models', /\.glb$|^moves\//, '#00803a'],
  ['Pictures', /\.(png|jpg|svg|woff2)$/, '#b8500c'],
  ['Sounds', /\.sfx$/, '#7b2d8e'],
  ['Other files', /./, '#a3abb3']
];

function loaded() {
  const files = performance.getEntriesByType('resource').map(r => ({
    kind: 'file',
    name: decodeURIComponent(new URL(r.name).pathname.slice(1)),
    at: r.startTime,
    ms: r.responseEnd - r.startTime,
    size: r.transferSize,
    whole: r.encodedBodySize
  }));
  const groups = KINDS.map(([name, , color]) => ({ name, color, list: [] }));
  for (const f of files) groups[KINDS.findIndex(([, re]) => re.test(f.name))].list.push(f);
  return { files, groups, work: PF.bits.filter(b => b.kind === 'work'), shaders: PF.bits.filter(b => b.kind === 'shader'), behind: PF.bits.filter(b => b.kind === 'behind') };
}

function load() {
  const { groups, work, shaders, behind } = loaded();
  const end = PF.marks['Everything is there'];
  const till = Math.max(1000, end || performance.now()) * 1.15;
  const out = [];
  const big = el('div', 'spbig');
  const put = (v, n) => {
    const d = el('div');
    d.append(el('b', '', v), el('span', '', n));
    big.append(d);
  };
  const sec = v => (v == null ? 'not yet' : (v / 1000).toFixed(1) + ' s');
  const before = shaders.filter(b => !end || b.at < end);
  put(sec(PF.marks['First picture']), 'until the first picture');
  put(sec(end), 'until everything is there');
  put(sec(before.reduce((a, b) => a + b.ms, 0)), 'of that waiting for shaders');
  out.push(big);

  const lane = (name, color, list, note) => {
    const r = el('div', 'splane');
    const t = el('div');
    for (const b of list) {
      if (b.at > till) continue;
      const i = el('i');
      i.style.cssText = `left:${(b.at / till) * 100}%;width:max(1px,${(Math.min(b.ms, till - b.at) / till) * 100}%);background:${color}`;
      i.title = `${b.name}, ${ms(b.ms)} ms, from ${(b.at / 1000).toFixed(2)} s`;
      t.append(i);
    }
    if (end) {
      const m = el('u');
      m.style.left = (end / till) * 100 + '%';
      t.append(m);
    }
    r.append(el('span', '', name), t, el('em', '', note));
    return r;
  };
  out.push(el('h3', '', `The first ${(till / 1000).toFixed(1)} seconds. The line is the moment everything is there`));
  for (const q of groups) {
    if (!q.list.length) continue;
    const mb = q.list.reduce((a, f) => a + f.size, 0) / 1e6;
    out.push(lane(q.name, q.color, q.list, `${q.list.length}, ${mb < .05 ? 'kept from before' : mb.toFixed(1) + ' MB'}`));
  }
  out.push(lane('Work', '#0a5fb4', work, ms(work.reduce((a, b) => a + b.ms, 0)) + ' ms'));
  out.push(lane('Shaders', '#c4122e', shaders, `${shaders.length}, ${ms(shaders.reduce((a, b) => a + b.ms, 0))} ms`));
  if (behind.length) out.push(lane('Shaders, no wait', '#e0909c', behind, `${behind.length}, ${ms(behind.reduce((a, b) => a + b.ms, 0))} ms`));

  const top = [...work.map(b => [b, '#0a5fb4']), ...shaders.map(b => [b, '#c4122e'])].sort((a, b) => b[0].ms - a[0].ms).slice(0, 14);
  out.push(el('h3', '', 'What the page stood still for, ms'));
  for (const [b, c] of top) out.push(row(c, (b.kind === 'shader' ? 'Shader: ' : '') + b.name, ms(b.ms), '', b.ms / (top[0][0].ms || 1)));
  return out;
}

/* ---------- everything as text */
function text() {
  const s = PF.sum();
  const { groups, work, shaders } = loaded();
  const line = (n, a, b = '') => `  ${n.padEnd(36)}${String(a).padStart(8)}${String(b).padStart(9)}`;
  const out = [`League 3, ${window.VER || ''}, ${navigator.userAgent.match(/(Firefox|Chrome)\/[\d.]+/)?.[0] || ''}, ${innerWidth}x${innerHeight}`];
  if (s) {
    out.push('', `${s.fps.toFixed(0)} pictures a second, ${ms(s.gap.mean)} ms each, slowest 1 in 100: ${ms(s.gap.p99)} ms. Page ${ms(s.js.mean)} ms${card() == null ? '' : `, graphics card ${ms(card())} ms`}`);
    out.push(line('One picture, ms', 'average', 'worst'), ...s.parts.map(p => line(p.name, ms(p.mean), ms(p.worst))));
  }
  if (server) out.push('', line('One step on the server, ms', ms(server.js.mean), ms(server.js.worst)), ...server.parts.map(p => line(p.name, ms(p.mean), ms(p.worst))));
  out.push('', 'Loading, ms since the page was opened', ...Object.entries(PF.marks).map(([k, v]) => line(k, v.toFixed(0))));
  for (const q of groups) if (q.list.length) out.push(line(`${q.name}, ${q.list.length} files`, (q.list.reduce((a, f) => a + f.size, 0) / 1e6).toFixed(1), 'MB'));
  for (const [n, l] of [['Work', work], ['Shaders', shaders]]) out.push('', `${n}, ms`, ...l.slice().sort((a, b) => b.ms - a.ms).slice(0, 20).map(b => line(b.name, ms(b.ms), 'at ' + b.at.toFixed(0))));
  if (PF.slow.length) out.push('', 'Slow moments', ...PF.slow.map(f => `  ${ms(f.ms)} ms at ${(f.at / 1000).toFixed(1)} s: ${f.top.map(([n, v]) => `${n} ${ms(v)}`).join(', ') || 'waiting'}`));
  return out.join('\n');
}

/* ---------- the panel */
function fill() {
  if (hold) return;
  const y = body.scrollTop;
  body.replaceChildren(...(tab === 'now' ? now() : load()));
  body.scrollTop = y;
}

function toggle(v = !box) {
  if (!v === !box) return;
  if (box) {
    clearInterval(timer);
    box.remove();
    box = null;
    return;
  }
  box = el('div', 'pn');
  box.id = 'speed';
  const top = el('div', 'ph', 'Speed');
  const x = el('button', 'x', 'F8');
  x.setAttribute('aria-label', 'Close');
  x.onclick = () => toggle(false);
  const tabs = el('div', 'seg');
  for (const [k, n] of [['now', 'Right now'], ['load', 'Loading']]) {
    const b = el('button', tab === k ? 'on' : '', n);
    b.onclick = () => {
      b.blur();
      tab = k;
      for (const q of tabs.children) q.classList.toggle('on', q === b);
      body.scrollTop = 0;
      fill();
    };
    tabs.append(b);
  }
  const copy = el('button', 'btn', 'Copy');
  copy.onclick = async () => {
    copy.blur();
    try {
      await navigator.clipboard.writeText(text());
      copy.textContent = 'Copied';
    } catch {
      /* a page without https may not use the clipboard, so the text is shown to copy by hand */
      const t = el('textarea');
      t.value = text();
      body.replaceChildren(t);
      hold = true;
      t.focus();
      t.select();
      copy.textContent = 'Press Ctrl C';
    }
    setTimeout(() => (copy.textContent = 'Copy'), 2500);
  };
  const again = el('button', 'btn', 'Start over');
  again.onclick = () => {
    again.blur();
    hold = false;
    gpu = [];
    PF.clear();
    fill();
  };
  const foot = el('div', 'g g2');
  foot.append(copy, again);
  body = el('div', 'in');
  top.append(x);
  box.append(top, tabs, body, foot);
  document.body.append(box);
  hold = false;
  fill();
  let n = 0;
  timer = setInterval(async () => {
    if (tab === 'now') fill();
    if (n++ % 4 === 0 && window.__m && __m.net) {
      server = await fetch('/status', { cache: 'no-store' }).then(r => r.json()).then(j => j.steps, () => null);
    } else if (!window.__m || !__m.net) server = null;
  }, 500);
}

addEventListener(
  'keydown',
  e => {
    if (e.key !== 'F8' || e.repeat) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    toggle();
  },
  true
);
return { toggle, before, after, text };
})();
window.Speed = Speed;
