'use strict';
/* node people/Clug/sound/make.js   makes the takes in layers.json that are not there yet, with ElevenLabs.
   name: [seconds, prompt]. Four takes of each. The key is in the file .elevenlabs-key in your home folder, never in this repo.
   The takes go in people/Clug/art/boulder/sfx and stay off GitHub. Delete a take to have it made again */
const fs = require('fs'), path = require('path'), os = require('os');
const TAKES = 4, MOST = 1600; // stops after this many credits
const TO = path.join(__dirname, '../art/boulder/sfx');
const key = fs.readFileSync(path.join(os.homedir(), '.elevenlabs-key'), 'utf8').trim();
const layers = JSON.parse(fs.readFileSync(path.join(__dirname, 'layers.json'), 'utf8'));

const todo = Object.entries(layers).flatMap(([n, [long, text]]) => Array.from({ length: TAKES }, (_, i) => ({ long, text, file: path.join(TO, `${n}${i + 1}.pcm`) }))).filter(q => !fs.existsSync(q.file));
let spent = 0, made = 0, stop = '';
const work = async () => {
  while (todo.length && !stop) {
    if (spent >= MOST) { stop = 'credit limit reached'; return; }
    const q = todo.shift();
    for (let t = 0; ; t++) {
      const r = await fetch('https://api.elevenlabs.io/v1/sound-generation?output_format=pcm_44100', {
        method: 'POST', headers: { 'xi-api-key': key, 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: q.text, duration_seconds: q.long, prompt_influence: .65, model_id: 'eleven_text_to_sound_v3' }) });
      if (r.ok) { fs.writeFileSync(q.file, Buffer.from(await r.arrayBuffer())); spent += +r.headers.get('character-cost') || 0; made++; break; }
      const why = `${r.status} ${(await r.text()).slice(0, 300)}`;
      if ((r.status === 429 || r.status >= 500) && t < 4) { await new Promise(f => setTimeout(f, 3000 * (t + 1))); continue; }
      stop = why; return;
    }
  }
};
Promise.all([work(), work(), work()]).then(() => { console.log(`${made} takes, ${spent} credits, ${todo.length} left. ${stop}`); if (stop) process.exitCode = 1; });
