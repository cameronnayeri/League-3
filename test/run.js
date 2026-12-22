/* npm test: every test in this folder, one after another. Only what went wrong is shown. npm test kits runs one, with
   everything it says */
const fs = require('fs');
const { spawnSync } = require('child_process');
const HELP = ['run.js', 'lib.js', 'lag.js', 'glb.js'];
const only = process.argv[2];
const list = fs
  .readdirSync(__dirname)
  .filter(f => f.endsWith('.js') && !HELP.includes(f) && (!only || f.startsWith(only)));
let bad = 0,
  checks = 0;
for (const f of list) {
  const t = Date.now();
  const r = spawnSync('node', [__dirname + '/' + f], { encoding: 'utf8', timeout: 240000 });
  const out = (r.stdout || '') + (r.stderr || '');
  const n = (out.match(/^ok /gm) || []).length;
  const fail = r.status !== 0;
  checks += n;
  if (fail) bad++;

  console.log(
    `${fail ? 'FAILED' : 'ok    '} ${f.slice(0, -3).padEnd(16)} ${String(n).padStart(3)} checks  ${((Date.now() - t) / 1000).toFixed(1)} s`
  );
  if (fail || only) {
    console.log(
      out
        .split('\n')
        .filter(l => only || !/^ok /.test(l))
        .slice(-40)
        .join('\n')
    );
  }
}
console.log(bad ? `${bad} of ${list.length} tests failed` : `All ${list.length} tests passed, ${checks} checks`);
process.exit(bad ? 1 : 0);
