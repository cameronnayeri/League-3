/* Makes the pictures on the tarot champion's cards from people/Clug/art/tarot/cards: node people/Clug/tarot/cards.js
   Cuts off a white border, puts the picture on a dark card with a gold line like the back, all the same size, and saves them as
   public/assets/fx/tarot-<name>.jpg. New art: save it under the same file name and run this again. Cards that are not there are skipped.
   Chrome does the drawing (CHROME says where it is). The round corners are cut by the model in public/fx/tarot.js */
const fs = require('fs'), os = require('os'), path = require('path'), { execFileSync } = require('child_process');
const root = path.join(__dirname, '../../..'), from = path.join(root, 'people/Clug/art/tarot/cards'), to = path.join(root, 'public/assets/fx');
const CARDS = { back: 'back', fool: '00-fool', priestess: '02-high-priestess', lovers: '06-lovers', star: '17-star', moon: '18-moon', sun: '19-sun', judgement: '20-judgement' };
const all = Object.entries(CARDS).map(([k, f]) => [k, path.join(from, f + '.png')]).filter(([, f]) => fs.existsSync(f)).map(([k, f]) => [k, 'data:image/png;base64,' + fs.readFileSync(f).toString('base64')]);
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cards-')), page = path.join(dir, 'page.html');
fs.writeFileSync(page, `<body><script>const out = {}, all = ${JSON.stringify(all)}, W = 340, H = 560; let left = all.length;
  for (const [k, src] of all) { const i = new Image(); i.onload = () => {
    const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(i, 0, 0);
    const d = g.getImageData(0, 0, i.width, i.height).data, dark = (x, y) => { const p = (y * i.width + x) * 4; return d[p + 3] > 200 && d[p] + d[p + 1] + d[p + 2] < 600; };
    const row = y => { let n = 0; for (let x = 0; x < i.width; x++) n += dark(x, y); return n > i.width * .3; }, col = x => { let n = 0; for (let y = 0; y < i.height; y++) n += dark(x, y); return n > i.height * .3; };
    let x0 = 0, y0 = 0, x1 = i.width - 1, y1 = i.height - 1; while (x0 < x1 && !col(x0)) x0++; while (x1 > x0 && !col(x1)) x1--; while (y0 < y1 && !row(y0)) y0++; while (y1 > y0 && !row(y1)) y1--;
    const o = document.createElement('canvas'); o.width = W; o.height = H; const q = o.getContext('2d'); q.imageSmoothingQuality = 'high'; q.fillStyle = '#1b1014'; q.fillRect(0, 0, W, H);
    if (k === 'back') q.drawImage(i, 0, 0, W, H); else { const m = 15; q.fillStyle = '#ffc67d'; q.fillRect(m - 4, m - 4, W - m * 2 + 8, H - m * 2 + 8); q.drawImage(i, x0, y0, x1 - x0 + 1, y1 - y0 + 1, m, m, W - m * 2, H - m * 2); }
    out[k] = [o.toDataURL('image/jpeg', .88), x0, y0, x1, y1]; if (!--left) document.body.innerHTML = '<pre>' + JSON.stringify(out) + '</pre>'; }; i.src = src; }</script>`);
const dom = execFileSync(process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', '--dump-dom', '--virtual-time-budget=8000', '--user-data-dir=' + path.join(dir, 'profile'), 'file:///' + page.replace(/\\/g, '/')], { maxBuffer: 1e8, stdio: ['ignore', 'pipe', 'ignore'] }).toString();
for (const [k, [url, ...cut]] of Object.entries(JSON.parse(dom.match(/<pre>(\{.*\})<\/pre>/)[1]))) {
  const b = Buffer.from(url.split(',')[1], 'base64');
  fs.writeFileSync(path.join(to, `tarot-${k}.jpg`), b);
  console.log(`tarot-${k}.jpg`, Math.round(b.length / 1024) + ' KB, picture from', cut.join(' '));
}
