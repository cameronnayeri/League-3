// the music: every track in the player is on the server, and is long enough for its loop with the extra music on both ends
const { ok, up, ports } = require('./lib.js');
const { SONGS } = require('../public/music.js');

const PORT = ports();
const srv = require('child_process').spawn('node', [__dirname + '/../server.js'], {
  env: { ...process.env, PORT },
  stdio: ['ignore', 'ignore', 'inherit']
});
process.on('exit', () => srv.kill());

(async () => {
  await up(PORT);
  for (const s of SONGS) {
    const r = await fetch(`http://127.0.0.1:${PORT}/assets/music/${s.key}.mp3`);
    const long = (await r.arrayBuffer()).byteLength / 16000; // 128 kbit a second
    ok(
      `${s.name}: ${long.toFixed(2)} s of music for a loop of ${s.len.toFixed(2)} s`,
      r.status === 200 && r.headers.get('content-type') === 'audio/mpeg' && long > s.len + 0.5 && long < s.len + 1.1
    );
  }
  process.exit();
})();
