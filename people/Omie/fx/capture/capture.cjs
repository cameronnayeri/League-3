/* Frames of the effects sandbox at exact moments, rendered by headless Chrome on this computer's GPU.
   node people/Omie/fx/capture/capture.cjs <outdir> <setupJS> <t1> <t2> ...
   SANDBOX=<preset name> picks fx/q/<name>.json (default: sandbox). CHROME=<path> if Chrome is not in the usual place.
   Example: SANDBOX=q_flight_D_v1 node people/Omie/fx/capture/capture.cjs out "0" 0.1000 0.2000
   setupJS runs once in the page before the frames, e.g. "Object.assign(S.bolt,{backing:.2})" to try a change without saving it.
   Each frame is freezeAt(t): the loop is paused at t seconds of the cast. Going back in time starts clean on the first cast,
   so every version gets the same strand seed. Frames are written as t<t>.png, 1400x850 window.
   Runs its own server on PORT 8799 and Chrome on 9379: run captures one after the other, never two at once. */
const { spawn } = require('child_process'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '../../../..'), WebSocket = require(path.join(ROOT, 'node_modules/ws'));
const wait = ms => new Promise(r => setTimeout(r, ms));
const [OUT, SETUP, ...TS] = process.argv.slice(2), PORT = 8799, DBG = 9379;
const CHROME = process.env.CHROME || ['C:/Program Files/Google/Chrome/Application/chrome.exe', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome'].find(p => fs.existsSync(p));
if (!OUT || !TS.length) { console.log('usage: node capture.cjs <outdir> <setupJS> <t1> [t2 ...]'); process.exit(1); }
fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const srv = spawn('node', ['server.js'], { cwd: ROOT, env: { ...process.env, PORT: String(PORT) } });
  for (let i = 0; i < 60; i++) { if (await fetch(`http://localhost:${PORT}/health`).then(() => 1, () => 0)) break; await wait(200); }
  const ch = spawn(CHROME, ['--headless=new', '--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', `--remote-debugging-port=${DBG}`, '--user-data-dir=' + path.join(require('os').tmpdir(), 'fx-capture-profile'), '--window-size=1400,850', 'about:blank']);
  try {
    let tabs; for (let i = 0; i < 40 && !tabs; i++) { await wait(400); tabs = await fetch(`http://127.0.0.1:${DBG}/json`).then(r => r.json()).catch(() => null); }
    const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl, { maxPayload: 1e9 }); await new Promise(r => ws.on('open', r));
    let id = 0; const pend = {};
    ws.on('message', m => { m = JSON.parse(m); if (m.id && pend[m.id]) { pend[m.id](m); delete pend[m.id]; }
      if (m.method === 'Runtime.exceptionThrown') console.log('EXC', JSON.stringify(m.params.exceptionDetails).slice(0, 500));
      if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') console.log('ERR', JSON.stringify(m.params.args.map(a => a.value || a.description)).slice(0, 300)); });
    const cmd = (method, params = {}) => new Promise(r => { pend[++id] = r; ws.send(JSON.stringify({ id, method, params })); });
    const ev = e => cmd('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true });
    await cmd('Runtime.enable');
    await cmd('Page.navigate', { url: `http://localhost:${PORT}/fx-sandbox?name=${process.env.SANDBOX || 'sandbox'}` }); await wait(6000);
    await ev(SETUP || '0'); await ev("document.querySelector('.lil-gui').style.display='none'");
    for (const t of TS) { await ev(`freezeAt(${t})`); await wait(400); const r = await cmd('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(OUT, `t${t}.png`), Buffer.from(r.result.data, 'base64')); }
  } finally { ch.kill(); srv.kill(); setTimeout(() => process.exit(0), 300); }
})();
