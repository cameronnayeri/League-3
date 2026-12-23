/* The library of themes (public/fx/themes.js), to check it without playing and to make the pictures on its buttons.

     node tools/themes.js                       every theme, and which ones have no picture yet
     node tools/themes.js crystal               one sheet: five moments, cast to the right
     node tools/themes.js crystal .1,.3,.6 all  these seconds, in all eight directions. close: the camera comes in
     node tools/themes.js crystal pic           makes the picture on its button, public/assets/theme/crystal.jpg, at its own second (pic: in the theme)
     node tools/themes.js elements pic          the same for a whole group
     node tools/themes.js shapes                all of them as black shapes on white, to see which look alike. elements shapes: one group

   out=/tmp/x.png says where a sheet goes. A mistake in a drawing is written out here too */
'use strict';
const path = require('path'), fs = require('fs'), os = require('os'), { spawn } = require('child_process');
let chromium;
try { ({ chromium } = require('playwright')); } catch { try { ({ chromium } = require(path.join(require('child_process').execSync('npm root -g').toString().trim(), 'playwright'))); } catch { console.error('This needs playwright: npm install -g playwright'); process.exit(1); } }
const args = process.argv.slice(2), take = f => { const i = args.findIndex(f); return i < 0 ? null : args.splice(i, 1)[0]; };
const file = (take(a => a.startsWith('out=')) || 'out=' + path.join(os.tmpdir(), 'theme.png')).slice(4), all = !!take(a => a === 'all'), pic = !!take(a => a === 'pic'), shapes = !!take(a => a === 'shapes'), close = !!take(a => a === 'close');
const times = (take(a => /^[\d.,]+$/.test(a)) || '').split(',').filter(Boolean).map(Number), name = args[0], WAYS = '→↗↑↖←↙↓↘', PICS = path.join(__dirname, '..', 'public', 'assets', 'theme');
const VIEW = { x: 330, y: 0, width: 770, height: 620 };

/* runs in the page: where the drawing is in a picture where everything that is drawn is magenta, and that drawing in black on white */
const trace = async src => {
  const i = new Image();
  i.src = src;
  await i.decode();
  const c = document.createElement('canvas'), g = c.getContext('2d');
  c.width = i.width;
  c.height = i.height;
  g.drawImage(i, 0, 0);
  const d = g.getImageData(0, 0, c.width, c.height), q = d.data;
  let n = 0, x0 = c.width, x1 = 0, y0 = c.height, y1 = 0;
  for (let k = 0; k < q.length; k += 4) {
    const on = q[k] > 150 && q[k + 2] > 150 && q[k + 1] < 110;
    q[k] = q[k + 1] = q[k + 2] = on ? 0 : 255;
    if (!on) continue;
    const x = (k / 4) % c.width, y = Math.floor(k / 4 / c.width);
    n++;
    x0 = Math.min(x0, x);
    x1 = Math.max(x1, x);
    y0 = Math.min(y0, y);
    y1 = Math.max(y1, y);
  }
  g.putImageData(d, 0, 0);
  return { n, box: [x0, y0, x1, y1], src: c.toDataURL() };
};
/* runs in the page: cuts a picture out round a spot, three wide and two high */
const cut = async ([src, [x0, y0, x1, y1], [W, H], room, least, type]) => {
  const i = new Image();
  i.src = src;
  await i.decode();
  const w = Math.min(i.width, Math.max(least, (x1 - x0) * room, (y1 - y0) * room * W / H)), h = w * H / W, c = document.createElement('canvas'), g = c.getContext('2d');
  const x = Math.min(i.width - w, Math.max(0, (x0 + x1 - w) / 2)), y = Math.min(i.height - h, Math.max(0, (y0 + y1 - h) / 2));
  c.width = W;
  c.height = H;
  g.imageSmoothingQuality = 'high';
  g.drawImage(i, x, y, w, h, 0, 0, W, H);
  return c.toDataURL(type, .86);
};

(async () => {
  const port = 21000 + process.pid % 9000, server = spawn(process.execPath, [path.join(__dirname, '..', 'server.js')], { env: { ...process.env, PORT: port }, stdio: 'ignore' });
  process.on('exit', () => server.kill());
  for (let i = 0; i < 100; i++) { try { await fetch(`http://127.0.0.1:${port}/health`); break; } catch { await new Promise(r => setTimeout(r, 100)); } }
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 1100, height: 620 } }), s = await b.newPage();
  p.on('pageerror', e => console.log('Error in the page:', e.message, (e.stack || '').split('\n')[1] || ''));
  p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) console.log(m.text().slice(0, 1200)); });
  await p.goto(`http://127.0.0.1:${port}/?effects=themes`);
  await p.waitForFunction(() => window.W3 && window.LOOK && window.CAP && CAP.me && W3.ready(CAP.me.key) && W3.R.dry === false && document.getElementById('load').hidden, null, { timeout: 90000 });
  const list = await p.evaluate(() => LOOK.themes().then(l => l.map(({ key, name, group, pic, lasts }) => ({ key, name, group, pic, lasts })))), has = e => fs.existsSync(path.join(PICS, e.key + '.jpg'));
  const mine = !name ? list : list.filter(e => e.key === name || e.group === name);
  const end = async code => { await b.close(); process.exit(code); };
  if (!mine.length) { console.log(`No theme or group is called ${name}. There are: ${list.map(e => e.key).join(', ')}`); return end(1); }
  if (!name && !pic && !shapes) { console.log(list.map(e => `${e.group.padEnd(9)} ${e.key.padEnd(14)} ${e.name}${has(e) ? '' : '   (no picture yet)'}`).join('\n')); return end(0); }

  /* the panel and the health bars are not in the pictures */
  await p.addStyleTag({ content: '#show, #view, #hud, #chat, .fps { opacity: 0 }' });
  await p.evaluate(async far => {
    SIMSTEP(1);
    LOOK.far(far);
    W3.paintTools.kit();
    const t = performance.now();
    while (W3.R.unready() && performance.now() - t < 60000) await new Promise(r => setTimeout(r, 100));
    await new Promise(r => setTimeout(r, 500));
  }, close ? .55 : .8);
  const shot = async () => 'data:image/png;base64,' + (await p.screenshot({ clip: VIEW })).toString('base64');
  const steps = n => p.evaluate(n => SIMSTEP(n), n);
  const start = async (e, way) => {
    await p.evaluate(([k, w]) => { W3.paintTools.solid(false); LOOK.theme(k, w); }, [e.key, way]);
    for (let i = 0; i < 100 && !(await p.evaluate(() => { SIMSTEP(1); return LOOK.going(); })); i++) await p.waitForTimeout(100);
    await steps(15); // the stage waits a quarter of a second before it starts
  };
  const silhouette = async () => { await p.evaluate(() => { W3.paintTools.solid(true); SIMSTEP(1); }); const got = await s.evaluate(trace, await shot()); await p.evaluate(() => W3.paintTools.solid(false)); return got; };

  if (pic) {
    fs.mkdirSync(PICS, { recursive: true });
    for (const e of mine) {
      await start(e, 0);
      await steps(Math.max(1, Math.round((e.pic ?? .3) * 60)));
      const src = await shot(), { n, box } = await silhouette();
      if (!n) { console.log(`${e.key}: nothing is drawn at ${e.pic ?? .3} s, choose another second with pic:`); continue; }
      const jpg = await s.evaluate(cut, [src, box, [252, 168], 1.15, 200, 'image/jpeg']);
      fs.writeFileSync(path.join(PICS, e.key + '.jpg'), Buffer.from(jpg.split(',')[1], 'base64'));
      console.log(`public/assets/theme/${e.key}.jpg`);
    }
    return end(0);
  }
  if (shapes) {
    const cells = [];
    for (const e of mine) {
      await start(e, 0);
      await steps(Math.max(1, Math.round((e.pic ?? .3) * 60)));
      const { n, box, src } = await silhouette();
      cells.push([e.name, n ? await s.evaluate(cut, [src, box, [300, 200], 1.1, 160, 'image/png']) : '']);
    }
    await s.setViewportSize({ width: 1240, height: 100 });
    await s.setContent(`<body style="margin:0;background:#ccc;font:13px sans-serif;display:grid;grid-template-columns:repeat(5,1fr);gap:4px">${cells.map(([n, src]) => `<div style="background:#fff">${n}${src ? `<img src="${src}" style="width:100%;display:block">` : '<br>(nothing is drawn at its second)'}</div>`).join('')}`);
  } else {
    const e = mine[0], at = times.length ? times : [.08, .2, .4, .7, 1.1].map(t => Math.round(t * (e.lasts || 1.5) / 1.5 * 100) / 100), rows = all ? [...WAYS].map((_, i) => i) : [0], shots = [];
    for (const w of rows) {
      await start(e, w);
      let done = 0;
      for (const t of at) { const n = Math.max(1, Math.round(t * 60) - done); done += n; await steps(n); shots.push(await shot()); }
    }
    await s.setViewportSize({ width: 370 * at.length, height: 100 });
    await s.setContent(`<body style="margin:0;background:#111;color:#fff;font:14px sans-serif">${rows.map((w, r) => `<div style="display:flex">${at.map((t, i) => `<div style="position:relative;flex:1"><img src="${shots[r * at.length + i]}" style="width:100%;display:block"><b style="position:absolute;left:6px;top:4px;text-shadow:0 0 3px #000">${i ? '' : e.name + ' ' + WAYS[w] + ' '}${t} s</b></div>`).join('')}</div>`).join('')}`);
  }
  await s.screenshot({ path: file, fullPage: true });
  console.log(file);
  return end(0);
})().catch(e => { console.error(e.message); process.exit(1); });
