'use strict';
/*
  npm run move -- <name> "<prompt>" [--seconds 2] [--guidance 7] [--seed 123] [--takes 3]

  Makes a move from words with HY-Motion on fal.ai and saves the .fbx in people/<your branch>/art/moves/, which stays off GitHub.
  Every take costs money ($0.08 on 2026-12-22). A take is one seed: the same words and seed give about the same move again.
  Next to each .fbx is a .json with the words and the settings that made it.

  npm run move -- --resume      collects takes that were paid for but never saved, for free (closed window, lost connection)

  Your key: make one at https://fal.ai/dashboard/keys and put this line in a file called .env in the main folder of the game:
    FAL_KEY=your key
  .env never goes to GitHub. The game and its server do not use the key, only this tool does.
*/
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = path.join(__dirname, '..');
const MODEL = 'fal-ai/hunyuan-motion';
const PRICE = .08;
const MOST = 8;
const wait = ms => new Promise(r => setTimeout(r, ms));
const stop = why => {
  throw Object.assign(new Error(why), { plain: 1 });
};

function key() {
  const file = path.join(ROOT, '.env');
  if (!process.env.FAL_KEY && fs.existsSync(file)) process.loadEnvFile(file);
  return (
    (process.env.FAL_KEY || '').trim() ||
    stop(
      'No fal key yet. Make one at https://fal.ai/dashboard/keys and put FAL_KEY=your key in a file called .env in the main folder of the game.'
    )
  );
}

function read(argv) {
  const o = { seconds: 2, guidance: 7, seed: null, takes: 1 };
  const words = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--resume') {
      o.resume = true;
      continue;
    }
    if (!a.startsWith('--')) {
      words.push(a);
      continue;
    }
    const k = a.slice(2);
    const v = argv[++i];
    if (!(k in o)) stop(`Unknown setting ${a}`);
    if (v == null || v === '' || !Number.isFinite(+v)) stop(`${a} needs a number`);
    o[k] = +v;
  }
  if (o.resume) return o;
  if (words.length !== 2) {
    stop('Use it like this: npm run move -- snorkel_e "A person jumps backward" --seconds 2 --takes 3');
  }
  [o.name, o.prompt] = words;
  if (!/^[\w-]+$/.test(o.name)) stop('The name can only have letters, numbers, _ and -');
  if (o.seconds < .5 || o.seconds > 12) stop('--seconds goes from 0.5 to 12');
  if (o.guidance < 1 || o.guidance > 10) stop('--guidance goes from 1 to 10');
  if (!Number.isInteger(o.takes) || o.takes < 1 || o.takes > MOST) {
    stop(`--takes goes from 1 to ${MOST}`);
  }
  if (o.seed != null && (!Number.isInteger(o.seed) || o.seed < 0)) stop('--seed is a whole number');
  return o;
}

/* the key only ever goes to fal's own queue */
async function ask(url, body) {
  const u = new URL(url);
  if (u.protocol !== 'https:' || u.hostname !== 'queue.fal.run') {
    stop('fal answered with an address that is not its queue, so nothing was sent there');
  }
  const r = await fetch(u, {
    method: body ? 'POST' : 'GET',
    headers: { Authorization: 'Key ' + key(), ...(body && { 'Content-Type': 'application/json' }) },
    body: body && JSON.stringify(body),
    signal: AbortSignal.timeout(60000)
  });
  const text = await r.text();
  if (r.ok) return JSON.parse(text);
  if (r.status === 401) stop('fal does not accept this key. Check FAL_KEY in .env.');
  if (r.status === 403) {
    stop(
      `fal said no: ${text.slice(0, 200)}\nIf it says the balance is used up, add credits at https://fal.ai/dashboard/billing`
    );
  }
  stop(`fal answered ${r.status}: ${text.slice(0, 300)}`);
}

/* waits for a take and saves it. Asking again never costs anything, only sending does */
async function collect(note, job) {
  const base = `https://queue.fal.run/${MODEL}/requests/${encodeURIComponent(job.id)}`;
  const end = Date.now() + 10 * 60000;
  for (let bad = 0; ;) {
    let s;

    try {
      s = await ask(base + '/status');
      bad = 0;
    } catch (e) {
      if (e.plain || ++bad > 5) throw e;
      await wait(3000);
      continue;
    }

    if (s.status === 'COMPLETED') break;
    if (Date.now() > end) {
      stop('It is taking very long. Run npm run move -- --resume later to collect it.');
    }
    await wait(2000);
  }
  const out = await ask(base);
  const url = out.fbx_file && out.fbx_file.url;
  if (!url || new URL(url).protocol !== 'https:') stop('fal finished but sent no .fbx');
  const r = await fetch(url, { signal: AbortSignal.timeout(180000) }); // no key on this one
  if (!r.ok) stop(`The .fbx could not be downloaded (${r.status}). Try npm run move -- --resume`);
  const fbx = note.replace(/\.json$/, '.fbx');
  fs.writeFileSync(fbx, Buffer.from(await r.arrayBuffer()));
  fs.writeFileSync(note, JSON.stringify({ ...job, seed: out.seed, done: true }, null, 1));
  console.log('Saved', path.relative(ROOT, fbx));
}

async function main() {
  const o = read(process.argv.slice(2));
  key();
  const branch = execFileSync('git', ['branch', '--show-current'], { cwd: ROOT, encoding: 'utf8' }).trim();
  const who = fs.existsSync(path.join(ROOT, 'people', branch || '-'))
    ? branch
    : stop('Switch to your own branch first');
  const dir = path.join(ROOT, 'people', who, 'art', 'moves');
  fs.mkdirSync(dir, { recursive: true });
  const jobs = [];
  if (o.resume) {
    for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.json'))) {
      const j = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
      if (j.id && !j.done) jobs.push([path.join(dir, f), j]);
    }
    if (!jobs.length) return console.log('Nothing to collect.');
  } else {
    console.log(`${o.takes} ${o.takes === 1 ? 'take' : 'takes'}, about $${(o.takes * PRICE).toFixed(2)}`);
    const first = o.seed ?? Math.floor(Math.random() * 1e7);
    for (let i = 0; i < o.takes; i++) {
      const input = {
        prompt: o.prompt,
        seed: first + i,
        duration: o.seconds,
        guidance_scale: o.guidance,
        output_format: 'fbx'
      };

      let note = path.join(dir, `${o.name}_${input.seed}.json`);
      for (let n = 2; fs.existsSync(note); n++) {
        note = path.join(dir, `${o.name}_${input.seed}_${n}.json`);
      }

      // never sent twice by itself, it could be paid twice
      let sent;
      try {
        sent = await ask('https://queue.fal.run/' + MODEL, input);
      } catch (e) {
        console.error(e.message);
        process.exitCode = 1;
        break;
      }

      const job = { id: sent.request_id, ...input };
      fs.writeFileSync(note, JSON.stringify(job, null, 1));
      jobs.push([note, job]);
    }
  }
  for (const r of await Promise.allSettled(jobs.map(j => collect(...j)))) {
    if (r.status === 'rejected') {
      console.error(r.reason.message);
      process.exitCode = 1;
    }
  }
}

main().catch(e => {
  console.error(e.message);
  process.exitCode = 1;
});
