/* Makes the tarot champion's cards from the pictures in people/Clug/art/tarot/cards: node people/Clug/tarot/cards.js
   Each front gets the gold border of the card back (the same lines in the same places) and a footer with its name. It saves
     people/Clug/art/tarot/cards/finished/<name>.png   big, to look at (kept off GitHub)
     public/assets/fx/tarot-<name>.jpg                 for the game
   New art: a picture without border and name, near 3 to 5, under the same file name, then run this again. Cards that are not there are
   skipped. Chrome does the drawing (CHROME says where it is). The round corners are cut by the model in public/fx/tarot.js */
const fs = require('fs'), os = require('os'), path = require('path'), { execFileSync } = require('child_process');
const root = path.join(__dirname, '../../..'), from = path.join(root, 'people/Clug/art/tarot/cards'), big = path.join(from, 'finished'), to = path.join(root, 'public/assets/fx');
/* the third part zooms in, in pixels of the picture: mid is the middle across, top and bottom what still shows. copy covers something up
   with another piece of the picture: [from x, y, width, height, to x, y]. The Fool: closer, and without the small star the zoom would cut in half */
const CARDS = { back: ['back'], fool: ['00-fool', 'The Fool', { mid: 445, top: 212, bottom: 1262, copy: [[600, 90, 110, 230, 155, 90]] }], priestess: ['02-high-priestess', 'The High Priestess'], lovers: ['06-lovers', 'The Lovers'], star: ['17-star', 'The Star'], moon: ['18-moon', 'The Moon'], sun: ['19-sun', 'The Sun'], judgement: ['20-judgement', 'Judgement'],
  /* the classic deck, zoomed in past its own frame, number and title, until Clug has his own */
  chariot: ['07-chariot', 'The Chariot', { mid: 160, top: 39, bottom: 482 }], tower: ['16-tower', 'The Tower', { mid: 157, top: 39, bottom: 482 }], hanged: ['12-hanged-man', 'The Hanged Man', { mid: 161, top: 34, bottom: 482 }], wheel: ['10-wheel-of-fortune', 'Wheel of Fortune', { mid: 158, top: 39, bottom: 482 }] };
const all = Object.entries(CARDS).map(([k, [f, name, zoom]]) => [k, name, path.join(from, f + '.png'), zoom]).filter(q => fs.existsSync(q[2])).map(([k, name, f, zoom]) => [k, name, 'data:image/png;base64,' + fs.readFileSync(f).toString('base64'), zoom]);

/* runs in the page. All places are in the units of the card back, 448 x 740 */
function draw(all) {
  const W = 448, H = 740, S = 3, GOLD = '#ffc67d', DARK = '#0b090b', FOOT = 640, out = {};
  let left = all.length;
  /* a frame d from the edge with round notches of radius r around the corners of the outer line */
  const frame = (g, d, r, x0 = 24, y0 = 25) => {
    const q = Math.sqrt(r * r - (d - x0) ** 2), a = Math.asin((d - x0) / r), X = W - x0, Y = H - y0, P = Math.PI, e = d + y0 - x0;
    g.beginPath();
    g.moveTo(x0 + q, e); g.lineTo(X - q, e); g.arc(X, y0, r, P - a, P / 2 + a, true);
    g.lineTo(W - d, Y - q); g.arc(X, Y, r, 1.5 * P - a, P + a, true);
    g.lineTo(x0 + q, H - e); g.arc(x0, Y, r, -a, -P / 2 + a, true);
    g.lineTo(d, y0 + q); g.arc(x0, y0, r, P / 2 - a, a, true);
    g.closePath();
  };
  const star = (g, x, y, r) => { g.beginPath(); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; g[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * r, y + Math.sin(a) * r); g.quadraticCurveTo(x, y, x + Math.cos(a + Math.PI / 2) * r, y + Math.sin(a + Math.PI / 2) * r); } g.fill(); };
  for (const [k, name, src, zoom] of all) {
    const i = new Image();
    i.onload = () => {
      const c = document.createElement('canvas'); c.width = W * S; c.height = H * S;
      const g = c.getContext('2d'); g.scale(S, S); g.imageSmoothingQuality = 'high';
      if (!name) g.drawImage(i, 0, 0, W, H);
      else {
        g.fillStyle = DARK; g.fillRect(0, 0, W, H);
        /* the picture fills everything over the footer, inside the inner line */
        const w = W - 78, h = FOOT - 40, z = zoom ? h / (zoom.bottom - zoom.top) : Math.max(w / i.width, h / i.height);
        const p = document.createElement('canvas'); p.width = i.width; p.height = i.height; const pg = p.getContext('2d'); pg.drawImage(i, 0, 0);
        for (const [x, y, a, b, x2, y2] of zoom?.copy || []) { // with soft edges
          const n = document.createElement('canvas'); n.width = a; n.height = b; const q = n.getContext('2d'); q.filter = 'blur(6px)'; q.fillRect(14, 14, a - 28, b - 28); q.filter = 'none'; q.globalCompositeOperation = 'source-in'; q.drawImage(i, -x, -y); pg.drawImage(n, x2, y2);
        }
        g.save(); frame(g, 39, 53); g.clip(); g.beginPath(); g.rect(39, 40, w, h); g.clip();
        g.drawImage(p, 39 + w / 2 - (zoom ? zoom.mid : i.width / 2) * z, zoom ? 40 - zoom.top * z : 40 + (h - i.height * z) / 2, i.width * z, i.height * z); g.restore();
        g.strokeStyle = g.fillStyle = GOLD; g.lineWidth = 3.2; g.lineJoin = 'round';
        frame(g, 24, 38); g.stroke(); frame(g, 39, 53); g.stroke();
        g.beginPath(); g.moveTo(39, FOOT); g.lineTo(W - 39, FOOT); g.stroke();
        for (const x of [36, W - 36]) for (const y of [37, H - 37]) star(g, x, y, 11);
        /* the name, as big as fits between the notches */
        const t = name.toUpperCase(); let size = 33;
        g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.letterSpacing = '1.5px';
        const font = () => { g.font = `${size}px "Felix Titling", Cinzel, "Palatino Linotype", serif`; };
        for (font(); g.measureText(t).width > 276; font()) size -= .5;
        const m = g.measureText(t), y = (FOOT + 700) / 2 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2;
        g.fillText(t, W / 2 + .75, y); g.lineWidth = .9; g.strokeText(t, W / 2 + .75, y);
      }
      let s = c; // half as big, twice, so thin lines stay clean
      for (const [x, y] of [[680, 1120], [340, 560]]) { const n = document.createElement('canvas'); n.width = x; n.height = y; const q = n.getContext('2d'); q.imageSmoothingQuality = 'high'; q.drawImage(s, 0, 0, x, y); s = n; }
      out[k] = [s.toDataURL('image/jpeg', .9), name ? c.toDataURL('image/png') : ''];
      if (!--left) document.body.innerHTML = '<pre>' + JSON.stringify(out) + '</pre>';
    };
    i.src = src;
  }
}

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cards-')), page = path.join(dir, 'page.html');
fs.writeFileSync(page, `<meta charset="utf-8"><body><script>(${draw})(${JSON.stringify(all)})</script>`);
const dom = execFileSync(process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', '--dump-dom', '--virtual-time-budget=15000', '--user-data-dir=' + path.join(dir, 'profile'), 'file:///' + page.replace(/\\/g, '/')], { maxBuffer: 5e8, stdio: ['ignore', 'pipe', 'ignore'] }).toString();
fs.mkdirSync(big, { recursive: true });
for (const [k, [small, full]] of Object.entries(JSON.parse(dom.match(/<pre>(\{.*\})<\/pre>/)[1]))) {
  const b = Buffer.from(small.split(',')[1], 'base64');
  fs.writeFileSync(path.join(to, `tarot-${k}.jpg`), b);
  if (full) fs.writeFileSync(path.join(big, k + '.png'), Buffer.from(full.split(',')[1], 'base64'));
  console.log(`tarot-${k}.jpg`, Math.round(b.length / 1024) + ' KB');
}
