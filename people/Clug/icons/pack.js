/* Puts a champion's finished pictures from people/Cameron/icons/pics into public/icons.js, without Python: node people/Clug/icons/pack.js boulder
   Same size and format as people/Cameron/icons/make.py, which reads the same folder. Chrome does the shrinking (CHROME says where it is) */
const fs = require('fs'), os = require('os'), path = require('path'), { execFileSync } = require('child_process');
const who = process.argv[2], root = path.join(__dirname, '../../..'), pics = path.join(root, 'people/Cameron/icons/pics'), file = path.join(root, 'public/icons.js');
if (!/^[a-z]+$/.test(who || '')) throw 'Say which champion, like boulder';
const keys = ['passive', 'q', 'w', 'e', 'r'].map(a => who + '.' + a).filter(k => fs.existsSync(path.join(pics, k + '.png')));
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'icons-')), page = path.join(dir, 'page.html');
const from = keys.map(k => [k, 'data:image/png;base64,' + fs.readFileSync(path.join(pics, k + '.png')).toString('base64')]);
fs.writeFileSync(page, `<body><script>const out = {}, all = ${JSON.stringify(from)}; let left = all.length;
  for (const [k, src] of all) { const i = new Image(); i.onload = () => {
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(i, 0, 0, 128, 128); out[k] = c.toDataURL('image/jpeg', .88);
    if (!--left) document.body.innerHTML = '<pre>' + JSON.stringify(out) + '</pre>'; }; i.src = src; }</script>`);
const dom = execFileSync(process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', '--dump-dom', '--virtual-time-budget=5000', '--user-data-dir=' + path.join(dir, 'profile'), 'file:///' + page.replace(/\\/g, '/')], { maxBuffer: 1e8, stdio: ['ignore', 'pipe', 'ignore'] }).toString();
const made = JSON.parse(dom.match(/<pre>(\{.*\})<\/pre>/)[1]), old = fs.readFileSync(file, 'utf8'), nl = old.includes('\r\n') ? '\r\n' : '\n';
const lines = old.split(nl), last = lines.lastIndexOf('};'), rows = lines.slice(3, last).map(l => l.replace(/,$/, '')).filter(l => l && !l.startsWith(`"${who}.`));
fs.writeFileSync(file, [...lines.slice(0, 3), [...rows, ...keys.map(k => `"${k}": "${made[k]}"`)].join(',' + nl), '};', ''].join(nl));
console.log(keys.length + ' pictures for ' + who + ' in public/icons.js');
