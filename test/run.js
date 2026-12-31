/* npm test: every test in this folder, a few at a time, each in its own process. Only what went wrong is shown.
   npm test kits runs one, with everything it says. A test that checks nothing counts as failed */
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawn } = require('child_process');

const HELP = ['run.js', 'lib.js', 'lag.js', 'glb.js'];
const SLOWEST = ['netcheck.js', 'boulder-online.js', 'gimbal-online.js', 'gimbal-clear.js', 'gimbal.js', 'snorkel-online.js', 'tarot-online.js']; // these start first
const LONGEST = 240000; // ms a test may take
// the online tests play in real time, so the computer must not be busier than this
const AT_ONCE = Math.max(1, Math.min(6, Math.floor(os.cpus().length / 2)));

const only = process.argv[2];
const list = fs
  .readdirSync(__dirname)
  .filter(f => f.endsWith('.js') && !HELP.includes(f) && (!only || f.startsWith(only)))
  .sort((a, b) => order(a) - order(b));

function order(f) {
  const i = SLOWEST.indexOf(f);
  return i < 0 ? SLOWEST.length : i;
}

if (!list.length) {
  console.log(`No test starts with ${only}`);
  process.exit(1);
}

const run = f =>
  new Promise(done => {
    const from = Date.now();
    let out = '';
    const child = spawn('node', [path.join(__dirname, f)], { timeout: LONGEST });
    child.stdout.on('data', d => (out += d));
    child.stderr.on('data', d => (out += d));
    const end = code => {
      const checks = (out.match(/^ok /gm) || []).length;
      done({ f, out, checks, failed: code !== 0 || !checks, seconds: (Date.now() - from) / 1000 });
    };
    child.on('close', end);
    // a test that was stopped can leave its server behind, which keeps the line open: do not wait for that
    child.on('exit', code => setTimeout(end, 2000, code));
  });

let failed = 0;
let checks = 0;

function report(r) {
  checks += r.checks;
  if (r.failed) failed++;
  const name = r.f.slice(0, -3).padEnd(18);
  console.log(`${r.failed ? 'FAILED' : 'ok    '} ${name} ${String(r.checks).padStart(3)} checks  ${r.seconds.toFixed(1)} s`);
  if (!r.failed && !only) return;
  if (!r.checks) console.log('It checked nothing');
  const lines = r.out.split('\n').filter(l => only || !/^ok /.test(l));
  console.log((only ? lines : lines.slice(-40)).join('\n'));
}

async function worker(waiting) {
  while (waiting.length) report(await run(waiting.shift()));
}

(async () => {
  const waiting = [...list];
  await Promise.all(Array.from({ length: AT_ONCE }, () => worker(waiting)));
  console.log(failed ? `${failed} of ${list.length} tests failed` : `All ${list.length} tests passed, ${checks} checks`);
  process.exit(failed ? 1 : 0);
})();
