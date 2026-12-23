// the recorder behind F8 and npm run bench, and files that browsers keep: a new version of a file always gets a new address
const { ok, up, ports } = require('./lib.js');
const { spawn } = require('child_process'), path = require('path');
const Perf = require('../public/perf.js');
const spend = ms => { const t = performance.now(); while (performance.now() - t < ms); };

for (let i = 0; i < 3; i++) {
  Perf.frame(i * 16);
  Perf.in('Outer');
  spend(4);
  Perf.in('Inner');
  spend(8);
  Perf.out();
  Perf.out();
  Perf.done();
}
const s = Perf.sum(), of = n => s.parts.find(p => p.name === n).mean;
ok('a part inside another one takes its time away from it', of('Inner') >= 8 && of('Outer') >= 4 && of('Outer') < of('Inner'), s.parts);
ok('the parts are not more than the whole', of('Inner') + of('Outer') <= s.js.mean + .1);
ok('the time between pictures', Math.abs(s.gap.worst - 16) < .01 && s.n === 3);
Perf.in('Left open');
Perf.frame(48);
Perf.done();
ok('a part left open is counted and does no harm', Perf.lost === 1 && Perf.pictures().length === 4);

(async () => {
  const port = ports(), url = `http://127.0.0.1:${port}`;
  const server = spawn(process.execPath, ['server.js'], { cwd: path.join(__dirname, '..'), env: { ...process.env, PORT: String(port) }, stdio: 'ignore' });
  try {
    await up(port);
    const page = await (await fetch(url + '/')).text();
    const files = [...page.matchAll(/(?:src|href)="(\/?[\w/.-]+\?v=\w+)"/g)].map(m => new URL(m[1], url + '/').href);
    ok('the page asks for its files by version', files.length > 20, files.length);
    ok('the loading screen comes before every other script', /id="load"[^]*?<script src="\/load\.js\?v=\w+"><\/script>[^]*?<script[^>]*src="\/perf\.js/.test(page) && page.indexOf('load.js?v=') < page.indexOf('type="module"'));
    const got = await Promise.all([...new Set(files)].map(async f => { const r = await fetch(f); await r.arrayBuffer(); return r.ok && /immutable/.test(r.headers.get('cache-control')); }));
    ok('all of them are there, and are kept', got.every(Boolean));
    const cache = async f => (await fetch(url + f)).headers.get('cache-control');
    ok('without a version, or with an old one, it is asked for again', !/immutable/.test(await cache('/engine.js')) && !/immutable/.test(await cache('/engine.js?v=old')) && !/immutable/.test(await cache('/')));
    const map = JSON.parse(/<script type="importmap">(.*?)<\/script>/.exec(page)[1]).imports;
    ok('every module has one address', Object.values(map).every(v => /\?v=\w+$/.test(v)) && map['/gfx.js'] && map.three === map['/three/three.module.js'], Object.keys(map).length);
    const steps = (await (await fetch(url + '/status')).json()).steps;
    ok('the server says how long its steps take', steps === null || steps.js.mean >= 0);
  } finally {
    server.kill();
  }
  process.exit(process.exitCode || 0);
})();
