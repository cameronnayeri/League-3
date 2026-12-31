'use strict';
/* Measures how fast the game is on this computer, the same way every time, and compares it with the run before.
     npm run bench                       Firefox: how long each screen takes to load, a fixed teamfight, and the rules by themselves. About a minute
     npm run bench chrome                the same in Chrome
     npm run bench gimbal                 with another champion picked. His shaders load too
     npm run bench load | fight | rules  only that part
     npm run bench hidden                no window. Fine for loading, but Firefox then stops at 60 pictures a second
   It starts its own server and its own empty browser, and stops both again. Your own browser is not touched. Leave the computer alone while it runs:
   another game or a video makes every number worse. Each result is kept in bench/ (not on GitHub). The parts are the same as in the panel on F8. */
const { spawn, execFileSync } = require('child_process');
const fs = require('fs'), os = require('os'), path = require('path'), net = require('net');
const WebSocket = require('ws');
const ROOT = path.join(__dirname, '..'), OUT = path.join(ROOT, 'bench');
const wait = ms => new Promise(r => setTimeout(r, ms));

const CHAMPS = ['clobber', 'eon', 'nue', 'ike', 'gimbal', 'smokey', 'snorkel'];
const words = process.argv.slice(2).map(a => a.replace(/^-+/, '').toLowerCase());
const has = k => words.includes(k);
const unknown = words.find(k => !['firefox', 'chrome', 'load', 'fight', 'rules', 'hidden', 'goro', ...CHAMPS].includes(k));
if (unknown) {
  console.log(`I do not know "${unknown}". Try: npm run bench [firefox | chrome] [${CHAMPS.join(' | ')}] [load | fight | rules] [hidden]`);
  process.exit(1);
}
const kind = has('chrome') ? 'chrome' : 'firefox';
const champ = has('goro') ? 'nue' : CHAMPS.find(has) || 'clobber';
const all = !has('load') && !has('fight') && !has('rules');

/* ---------- the rules by themselves: no page, the same 40 seconds of a fight every time */
function rules() {
  const Perf = (globalThis.Perf = require('../public/perf.js'));
  globalThis.ClipperLib = require('../public/clipper.js');
  globalThis.makeMap = require('../public/mapgen.js');
  globalThis.editMap = globalThis.makeMap.editMap;
  const M = (globalThis.Moba = require('../public/engine.js')), MAPS = require('../public/maps.js');
  const real = Math.random;
  let s = 7;
  Math.random = () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const w = M.World(MAPS.train);
  ['gimbal', 'eon', 'smokey'].forEach(k => w.addBot(0, k, { mode: 'fight', level: 18 }));
  ['clobber', 'nue', 'snorkel'].forEach(k => w.addBot(1, k, { mode: 'fight', level: 18 }));
  const sums = [];
  for (let i = 0; i < 3000; i++) {
    if (i % 300 === 0) gather(w);
    Perf.frame(i * 16.7);
    w.tick();
    Perf.done();
    if (i > 600 && i % 600 === 599) sums.push(Perf.sum());
  }
  Math.random = real;
  const mean = f => sums.reduce((a, q) => a + f(q), 0) / sums.length;
  const names = [...new Set(sums.flatMap(q => q.parts.map(p => p.name)))];
  return {
    ms: mean(q => q.js.mean),
    p99: mean(q => q.js.p99),
    parts: names.map(n => ({ name: n, mean: mean(q => q.parts.find(p => p.name === n)?.mean || 0) })).sort((a, b) => b.mean - a.mean)
  };
}
/* everybody in the middle, alive and hard to kill. It runs in the page too, so it may use nothing from outside */
function gather(w) {
  w.champs.forEach((u, i) => {
    if (u.dead) return;
    const p = w.free(((i % 3) - 1) * 160, (u.team ? 220 : -220) + (i > 2 ? 60 : 0));
    u.x = u.px = p.x;
    u.y = u.py = p.y;
    for (const k of 'qwer') u.rank[k] = k === 'r' ? 3 : 5;
    u.max = u.hp = 9000;
  });
}

/* ---------- a browser of its own, with an empty profile */
const PLACES = {
  firefox: { win32: ['Mozilla Firefox/firefox.exe'], darwin: ['/Applications/Firefox.app/Contents/MacOS/firefox'], linux: ['/usr/bin/firefox', '/snap/bin/firefox'] },
  chrome: { win32: ['Google/Chrome/Application/chrome.exe'], darwin: ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'], linux: ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'] }
};
function find() {
  const spots = PLACES[kind][process.platform] || PLACES[kind].linux;
  const roots = process.platform === 'win32' ? [process.env.ProgramFiles, process.env['ProgramFiles(x86)'], process.env.LOCALAPPDATA].filter(Boolean) : [''];
  const f = [process.env.BROWSER_PATH, ...roots.flatMap(r => spots.map(q => (r ? path.join(r, q) : q)))].find(q => q && fs.existsSync(q));
  if (!f) throw new Error(`I cannot find ${kind} on this computer. Say where it is in BROWSER_PATH`);
  return f;
}
const free = () =>
  new Promise(r => {
    const s = net.createServer().listen(0, '127.0.0.1', () => {
      const { port } = s.address();
      s.close(() => r(port));
    });
  });

const SIZE = [1600, 900];
async function browser(pre) {
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'league3-bench-'));
  const port = await free(), chrome = kind === 'chrome', hidden = has('hidden');
  let args;
  if (chrome) args = [`--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, '--mute-audio', '--no-first-run', '--no-default-browser-check', '--disable-background-timer-throttling', '--disable-backgrounding-occluded-windows', `--window-size=${SIZE}`, ...(hidden ? ['--headless=new'] : []), 'about:blank'];
  else {
    const prefs = { 'media.volume_scale': '0.0', 'browser.shell.checkDefaultBrowser': false, 'datareporting.policy.dataSubmissionEnabled': false, 'browser.aboutwelcome.enabled': false, 'browser.startup.homepage_override.mstone': 'ignore', 'widget.windows.window_occlusion_tracking.enabled': false };
    fs.writeFileSync(path.join(profile, 'user.js'), Object.entries(prefs).map(([k, v]) => `user_pref("${k}", ${JSON.stringify(v)});`).join('\n'));
    args = ['--no-remote', '--profile', profile, `--remote-debugging-port=${port}`, '--width', SIZE[0], '--height', SIZE[1], ...(hidden ? ['--headless'] : [])].map(String);
  }
  const child = spawn(find(), args, { stdio: 'ignore' });
  child.on('error', () => {});
  let ws, id = 0;
  const asked = new Map();
  const call = (method, params = {}) =>
    new Promise((yes, no) => {
      asked.set(++id, [yes, no]);
      ws.send(JSON.stringify({ id, method, params }));
    });
  const stop = async () => {
    if (ws) await Promise.race([call(chrome ? 'Browser.close' : 'browser.close').catch(() => {}), wait(2000)]);
    ws?.close();
    /* a browser that did not listen, and the helpers it started. Only those with this profile */
    if (process.platform === 'win32') {
      const tag = path.basename(profile);
      try {
        execFileSync('powershell', ['-NoProfile', '-Command', `Get-CimInstance Win32_Process | Where-Object { $_.Name -match '^(chrome|firefox)' -and $_.CommandLine -match '${tag}' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }`], { stdio: 'ignore' });
      } catch {}
    } else child.kill('SIGKILL');
    await wait(300);
    try {
      fs.rmSync(profile, { recursive: true, force: true, maxRetries: 8, retryDelay: 200 });
    } catch {}
  };
  try {
    for (let i = 0; !ws; i++) {
      try {
        const url = chrome ? (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find(t => t.type === 'page').webSocketDebuggerUrl : `ws://127.0.0.1:${port}/session`;
        const s = new WebSocket(url, { perMessageDeflate: false, maxPayload: 1e9 });
        await new Promise((yes, no) => s.on('open', yes).on('error', no));
        ws = s;
      } catch (e) {
        if (i > 150) throw new Error(`${kind} did not start (${e.message})`);
        await wait(200);
      }
    }
    ws.on('message', m => {
      const r = JSON.parse(m), q = asked.get(r.id);
      if (!q) return;
      asked.delete(r.id);
      if (r.error) q[1](new Error(r.message || r.error.message || r.error));
      else q[0](r.result);
    });
    if (chrome) {
      await call('Page.enable');
      await call('Page.addScriptToEvaluateOnNewDocument', { source: pre });
      return { stop, go: url => call('Page.navigate', { url }), ev: async e => (await call('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true })).result.value };
    }
    await call('session.new', { capabilities: {} });
    const { context } = (await call('browsingContext.getTree')).contexts[0];
    await call('script.addPreloadScript', { functionDeclaration: `() => { ${pre} }` });
    return {
      stop,
      go: url => call('browsingContext.navigate', { context, url, wait: 'none' }),
      ev: async e => {
        const r = await call('script.evaluate', { expression: `(async () => JSON.stringify(await (${e})) ?? 'null')()`, target: { context }, awaitPromise: true });
        return r.result ? JSON.parse(r.result.value) : undefined;
      }
    };
  } catch (e) {
    await stop();
    throw e;
  }
}

const ask = async (b, what, ms, name) => {
  for (const t = Date.now(); Date.now() - t < ms; await wait(150)) {
    const r = await b.ev(what).catch(() => null);
    if (r) return r;
  }
  throw new Error(`${name} took longer than ${ms / 1000} seconds`);
};

/* ---------- loading */
const LOADED = `(() => { if (!window.Perf || !Perf.marks['Everything is there'] || performance.now() < Perf.marks['Everything is there'] + 400) return null;
  const end = Perf.marks['Everything is there'], b = Perf.bits.filter(q => q.at < end), f = performance.getEntriesByType('resource'), sum = k => b.filter(q => q.kind === k).reduce((a, q) => a + q.ms, 0);
  return { first: Perf.marks['First picture'], ready: end, frozen: window.__stuck.filter(q => q[0] < end).reduce((a, q) => a + q[1], 0), shaders: sum('shader'), work: sum('work'), mb: f.reduce((a, q) => a + (q.transferSize || 0), 0) / 1e6, files: f.length,
    top: b.filter(q => q.kind !== 'file').sort((a, z) => z.ms - a.ms).slice(0, 6).map(q => [q.kind, q.name, Math.round(q.at), Math.round(q.ms)]) }; })()`;
const PRE = `try { localStorage.mobaTwo = JSON.stringify({ champ: '${champ}' }); } catch {}
  window.__wrong = []; addEventListener('error', e => __wrong.push(e.message)); window.__stuck = []; { let last = performance.now(); const f = () => { const t = performance.now(); if (t - last > 60) __stuck.push([last, t - last]); last = t; requestAnimationFrame(f); }; requestAnimationFrame(f); }`;
const SCREENS = [['Workshop, first visit', '?effects'], ['Workshop, again', '?effects'], ['Testing arena', '#arena'], ['Menu', '']];

async function load(b, url) {
  const out = [];
  for (const [name, at] of SCREENS) {
    await b.go('about:blank');
    await wait(300);
    await b.go(url + at);
    const r = await ask(b, LOADED, 60000, name);
    out.push({ name, ...r });
    console.log(`  ${name.padEnd(24)}${sec(r.first)}${sec(r.ready)}${sec(r.frozen)}${sec(r.shaders)}${sec(r.work)}${r.mb.toFixed(1).padStart(9)}`);
  }
  return out;
}

/* ---------- a teamfight in a real window: three against three, everybody level 18, in the middle of the map */
async function fight(b, url) {
  await b.go(url);
  await ask(b, `!!(window.__m && Perf.marks['Everything is there'])`, 60000, 'The menu');
  await b.ev(`(document.getElementById('go').click(), 1)`);
  await ask(b, `!!(__m.w && __m.me)`, 20000, 'The match');
  await b.ev(`(() => { const w = __m.w; ['eon', 'smokey'].forEach(k => w.addBot(0, k, { mode: 'fight', level: 18 })); ['clobber', 'nue', 'snorkel'].forEach(k => w.addBot(1, k, { mode: 'fight', level: 18 }));
    const gather = ${gather}; gather(w); setInterval(() => gather(w), 3000); return 1; })()`);
  await wait(6000); // everybody's model and shaders arrive, and every ability has been seen once
  await b.ev(`(Perf.clear(), 1)`);
  await wait(9000);
  const wrong = await b.ev('window.__wrong');
  if (wrong.length) throw new Error(`the page has an error, ${wrong.length} times: ${wrong[0]}`);
  return b.ev(`(() => { const s = Perf.sum(); s.lost = Perf.lost; s.slow = Perf.slow.length; s.size = innerWidth + 'x' + innerHeight; return s; })()`);
}

/* ---------- telling it */
const sec = v => `${(v / 1000).toFixed(2)} s`.padStart(9);
const bar = (v, most) => '#'.repeat(Math.max(v > 0 ? 1 : 0, Math.round((v / most) * 30)));
const parts = (list, n = 12) => {
  const l = list.slice(0, n), most = l[0]?.mean || 1;
  for (const p of l) if (p.mean >= .005) console.log(`  ${p.name.padEnd(34)}${p.mean.toFixed(2).padStart(7)} ms  ${bar(p.mean, most)}`);
};
const flat = r => ({
  ...Object.fromEntries((r.load || []).flatMap(q => [[`${q.name}: first picture, s`, q.first / 1000], [`${q.name}: ready, s`, q.ready / 1000]])),
  ...(r.fight && { 'Teamfight: one picture, ms': r.fight.gap.mean, 'Teamfight: slowest 1 in 100, ms': r.fight.gap.p99, 'Teamfight: work of the page, ms': r.fight.js.mean }),
  ...(r.rules && { 'Rules: one step, ms': r.rules.ms })
});

function before(key) {
  if (!fs.existsSync(OUT)) return null;
  for (const f of fs.readdirSync(OUT).filter(q => q.endsWith('.json')).sort().reverse()) {
    try {
      const r = JSON.parse(fs.readFileSync(path.join(OUT, f), 'utf8'));
      if (r.key === key) return r;
    } catch {}
  }
  return null;
}

(async () => {
  const at = new Date(), key = [kind, champ, has('hidden') ? 'hidden' : 'window'].join(' ');
  let commit = '';
  try {
    commit = execFileSync('git', ['rev-parse', '--short', 'HEAD'], { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  } catch {}
  const r = { key, at: at.toISOString(), commit };
  let server, b;
  try {
    if (all || has('rules')) {
      r.rules = rules();
      console.log(`\nThe rules alone, one step of a 3 against 3 fight: ${r.rules.ms.toFixed(2)} ms, slowest 1 in 100: ${r.rules.p99.toFixed(2)} ms. There are 16.7 ms for each`);
      parts(r.rules.parts);
    }
    if (all || has('load') || has('fight')) {
      const port = await free();
      server = spawn(process.execPath, ['server.js'], { cwd: ROOT, env: { ...process.env, PORT: String(port) }, stdio: 'ignore' });
      const url = `http://127.0.0.1:${port}/`;
      for (let i = 0; !(await fetch(url + 'health').then(q => q.ok, () => false)); i++) {
        if (i > 150) throw new Error('The server did not start');
        await wait(100);
      }
      b = await browser(PRE);
      if (all || has('load')) {
        console.log(`\nLoading in ${kind}, ${champ} picked, from this computer (so without the time on the line)\n  ${''.padEnd(24)}${['First', 'All', 'Page', '', 'Other', ''].map(q => q.padStart(9)).join('')}\n  ${''.padEnd(24)}${['picture', 'there', 'frozen', 'Shaders', 'work', 'MB'].map(q => q.padStart(9)).join('')}`);
        r.load = await load(b, url);
        console.log(`\n  What took longest in "${r.load[1].name}"`);
        for (const [k, n, from, ms] of r.load[1].top) console.log(`  ${`${k === 'shader' ? 'Shader: ' : ''}${n}`.padEnd(34)}${String(ms).padStart(7)} ms  ${bar(ms, r.load[1].top[0][3])}`);
      }
      if (all || has('fight')) {
        const f = (r.fight = await fight(b, url));
        console.log(`\nTeamfight in ${kind}, ${f.size}: ${f.fps.toFixed(0)} pictures a second, ${f.gap.mean.toFixed(1)} ms each, slowest 1 in 100: ${f.gap.p99.toFixed(1)} ms\n  Our own work in one picture: ${f.js.mean.toFixed(2)} ms, slowest 1 in 100: ${f.js.p99.toFixed(2)} ms. The rest is the browser, the graphics card or waiting for the screen`);
        parts(f.parts);
        if (f.lost) console.log(`  ${f.lost} times a part was not closed: look for an early return between Perf.in() and Perf.out()`);
      }
    }
    const old = before(key), now = flat(r);
    if (old) {
      const was = flat(old);
      console.log(`\nAgainst ${old.at.slice(0, 16).replace('T', ' ')} (${old.commit})`);
      for (const k in now) if (was[k]) console.log(`  ${k.padEnd(42)}${was[k].toFixed(2).padStart(7)} ->${now[k].toFixed(2).padStart(7)}  ${now[k] > was[k] * 1.15 ? 'slower' : now[k] < was[k] / 1.15 ? 'faster' : 'the same'}`);
    }
    fs.mkdirSync(OUT, { recursive: true });
    fs.writeFileSync(path.join(OUT, `${at.toISOString().replace(/[:.]/g, '-')}.json`), JSON.stringify(r, null, 1));
    console.log('\nLess than 15 percent apart counts as the same. Close other games and run it twice before you believe a difference.');
  } catch (e) {
    console.log(`\nIt stopped: ${e.message}`);
    process.exitCode = 1;
  } finally {
    if (b) await b.stop();
    if (server) server.kill();
  }
})();
