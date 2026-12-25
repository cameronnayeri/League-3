/* Pictures of any ability in any look, to check it without playing: one sheet with a row for each direction (or each look) and a column for each moment.

     node tools/look.js clobber                         the names of everything Clobber has in the effects library
     node tools/look.js "Clobber R slam"                Current, Style 2 and Style 5 under each other, cast to the right
     node tools/look.js "Clobber R slam" cel all        style 2 in all eight directions. cel, laser or now, then all or one of → ↗ ↑ ↖ ← ↙ ↓ ↘ (or 0 to 7)
     node tools/look.js "Clobber R slam" laser 2 .1,.2,.4,.8 out=/tmp/x.png close

     node tools/look.js clobber shapes                  all his effects in style 2 as black shapes on white, to see which look alike. laser: style 5. all shapes: everybody, one sheet for each
                                                        Only what is drawn with paints.js shows. It takes a while: about 10 seconds an effect

   The numbers are seconds after it starts. close: the camera comes in. big: one picture a row at full size, for sending to somebody.
   The names are the ones in public/fx/names.js. A mistake in a drawing is written out here too */
'use strict';
const path = require('path'), fs = require('fs'), os = require('os'), { spawn } = require('child_process');
let chromium;
try { ({ chromium } = require('playwright')); } catch { try { ({ chromium } = require(path.join(require('child_process').execSync('npm root -g').toString().trim(), 'playwright'))); } catch { console.error('This needs playwright: npm install -g playwright'); process.exit(1); } }
const args = process.argv.slice(2), name = args.shift(), WAYS = '→↗↑↖←↙↓↘', LOOKS = ['now', 'cel', 'laser'];
if (!name) { console.log(fs.readFileSync(__filename, 'utf8').split('*/')[0]); process.exit(0); }
const take = f => { const i = args.findIndex(f); return i < 0 ? null : args.splice(i, 1)[0]; };
const file = (take(a => a.startsWith('out=')) || 'out=' + path.join(os.tmpdir(), 'look.png')).slice(4), close = !!take(a => a === 'close'), big = !!take(a => a === 'big');
const shapes = !!take(a => a === 'shapes');
const look = take(a => LOOKS.includes(a)), way = take(a => a === 'all' || /^[0-7]$/.test(a) || (a.length === 1 && WAYS.includes(a))), times = take(a => /^[\d.,]+$/.test(a));
const wayOf = w => w == null ? 0 : WAYS.includes(w) ? WAYS.indexOf(w) : +w;
(async () => {
  const port = 21000 + process.pid % 9000, server = spawn(process.execPath, [path.join(__dirname, '..', 'server.js')], { env: { ...process.env, PORT: port }, stdio: 'ignore' });
  process.on('exit', () => server.kill());
  for (let i = 0; i < 100; i++) { try { await fetch(`http://127.0.0.1:${port}/health`); break; } catch { await new Promise(r => setTimeout(r, 100)); } }
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 1100, height: 620 }, deviceScaleFactor: big ? 2 : 1 });
  p.on('pageerror', e => console.log('Error in the page:', e.message, (e.stack || '').split('\n')[1] || ''));
  p.on('console', m => { if (m.type() === 'error' && !/Failed to load/.test(m.text())) console.log(m.text().slice(0, 1200)); });
  await p.goto(`http://127.0.0.1:${port}/?effects=library`);
  await p.waitForFunction(() => window.W3 && window.LOOK && window.CAP && CAP.me && W3.ready(CAP.me.key) && W3.R.dry === false && document.getElementById('load').hidden, null, { timeout: 90000 });
  const names = await p.evaluate(() => W3.library.map(e => [e.name, e.who || '', e.part || e.kind || '', !!e.play]));
  const hit = names.find(q => q[0].toLowerCase() === name.toLowerCase());
  if (shapes) {
    const m = look || 'cel', every = [...new Set(names.map(q => q[1]))], who = name === 'all' ? every : every.filter(q => q.toLowerCase().startsWith(name.toLowerCase())), s = await b.newPage({ viewport: { width: 1240, height: 100 } });
    await p.addStyleTag({ content: '#show { opacity: 0 }' }); await p.evaluate(() => { SIMSTEP(1); LOOK.far(.75); });
    await p.evaluate(async i => { W3.styleSwitch.set(i); SIMSTEP(1); const t = performance.now(); while (W3.R.unready() && performance.now() - t < 60000) await new Promise(r => setTimeout(r, 100)); }, LOOKS.indexOf(m));
    for (const w of who) { const cells = []; for (const [n, , part, plays] of names.filter(q => q[1] === w)) { if (!plays || part === 'Not used now') continue;
        await p.evaluate(n => { W3.styleSwitch.solid(false); LOOK.play(n, 0); }, n); for (let i = 0; i < 100 && !(await p.evaluate(() => { SIMSTEP(1); return LOOK.going(); })); i++) await p.waitForTimeout(100);
        await p.evaluate(() => { W3.styleSwitch.solid(true); SIMSTEP(15); }); let best = { n: 0 };
        for (const wait of [5, 6, 7, 9, 12, 18, 24]) { await p.evaluate(n => SIMSTEP(n), wait); const src = 'data:image/png;base64,' + (await p.screenshot({ clip: { x: 330, y: 70, width: 740, height: 480 } })).toString('base64');
          const got = await s.evaluate(async src => { const i = new Image(); i.src = src; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d'); g.drawImage(i, 0, 0); const d = g.getImageData(0, 0, c.width, c.height), q = d.data; let n = 0; for (let k = 0; k < q.length; k += 4) { const on = q[k] > 150 && q[k + 2] > 150 && q[k + 1] < 110; if (on) n++; q[k] = q[k + 1] = q[k + 2] = on ? 0 : 255; } g.putImageData(d, 0, 0); if (!n) return { n }; let x0 = c.width, x1 = 0, y0 = c.height, y1 = 0; for (let k = 0; k < q.length; k += 4) if (!q[k]) { const x = k / 4 % c.width, y = Math.floor(k / 4 / c.width); if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } /* cut to what is there */ const w = Math.max(200, x1 - x0 + 20, (y1 - y0 + 20) * 1.54), h = w / 1.54, o = document.createElement('canvas'); o.width = 480; o.height = 312; const e = o.getContext('2d'); e.fillStyle = '#fff'; e.fillRect(0, 0, 480, 312); e.drawImage(c, (x0 + x1 - w) / 2, (y0 + y1 - h) / 2, w, h, 0, 0, 480, 312); return { n, src: o.toDataURL() }; }, src); if (got.n > best.n * 1.15) best = got; }
        cells.push([n, best]); }
      const out = file.replace(/(\.png)?$/, `-${(w || 'pieces').replace(/ /g, '-')}-${m}.png`);
      await s.setContent(`<body style="margin:0;background:#ccc;font:13px sans-serif;display:grid;grid-template-columns:repeat(4,1fr);gap:4px">${cells.map(([n, q]) => `<div style="background:#fff;height:225px">${n}${q.n ? `<img src="${q.src}" style="width:100%;display:block">` : '<br>(nothing drawn in this style)'}</div>`).join('')}`);
      await s.screenshot({ path: out, fullPage: true }); console.log(out); }
    await b.close(); process.exit(0); }
  if (!hit || !hit[3]) { const l = names.filter(q => q[1] === name.toLowerCase() || (q[0] + ' ' + q[1]).toLowerCase().includes(name.toLowerCase())); console.log(l.length ? l.map(q => `${q[1].padEnd(9)} ${q[2].padEnd(13)} ${q[0]}${q[3] ? '' : '   (cannot be played by itself)'}`).join('\n') : 'No effect by that name.'); await b.close(); process.exit(hit ? 1 : 0); }
  await p.addStyleTag({ content: '#show { opacity: 0 }' });
  await p.evaluate(c => { SIMSTEP(1); LOOK.far(c ? .55 : .8); }, close);
  const rows = (look && way === 'all' ? [...Array(8).keys()] : [wayOf(way)]).flatMap(w => (look ? [look] : LOOKS).map(m => [m, w])), at = (times || (big ? '.4' : '.1,.25,.45,.75,1.2')).split(',').map(Number), shots = [];
  await p.evaluate(async () => { for (const i of [1, 2]) { W3.styleSwitch.set(i); SIMSTEP(1); } const t = performance.now(); while (W3.R.unready() && performance.now() - t < 60000) await new Promise(r => setTimeout(r, 100)); await new Promise(r => setTimeout(r, 500)); });
  /* once without looking: drawn effects load their sheets the first time they play, and the steps here are faster than that */
  await p.evaluate(n => { LOOK.play(n, 0); }, hit[0]);
  for (let i = 0; i < 100 && !(await p.evaluate(() => { SIMSTEP(1); return LOOK.going(); })); i++) await p.waitForTimeout(100);
  for (let i = 0; i < 12; i++) { await p.evaluate(() => SIMSTEP(15)); await p.waitForTimeout(150); }
  for (const [m, w] of rows) {
    await p.evaluate(([i, w, n]) => { W3.styleSwitch.set(i); LOOK.play(n, w); }, [LOOKS.indexOf(m), w, hit[0]]);
    for (let i = 0; i < 100 && !(await p.evaluate(() => { SIMSTEP(1); return LOOK.going(); })); i++) await p.waitForTimeout(100);
    await p.evaluate(() => SIMSTEP(15)); // the library waits a quarter of a second before it starts
    let done = 0; for (const t of at) { const n = Math.max(1, Math.round(t * 60) - done); done += n; await p.evaluate(n => SIMSTEP(n), n); shots.push('data:image/png;base64,' + (await p.screenshot({ clip: { x: 330, y: 70, width: 740, height: 480 } })).toString('base64')); }
  }
  /* the sheet */
  const s = await b.newPage({ viewport: { width: big ? 1480 : 370 * at.length, height: 100 } });
  await s.setContent(`<body style="margin:0;background:#111;color:#fff;font:14px sans-serif">${rows.map(([m, w], r) => `<div style="display:flex">${at.map((t, i) => `<div style="position:relative;flex:1"><img src="${shots[r * at.length + i]}" style="width:100%;display:block"><b style="position:absolute;left:6px;top:4px;text-shadow:0 0 3px #000">${i ? '' : { now: 'Current', cel: 'Style 2', laser: 'Style 5' }[m] + ' ' + WAYS[w] + ' '}${t} s</b></div>`).join('')}</div>`).join('')}`);
  await s.screenshot({ path: file, fullPage: true }); await b.close(); console.log(file); process.exit(0);
})().catch(e => { console.error(e.message); process.exit(1); });
