'use strict';
/*
  npm run sfx            builds every sound in tools/sfx/mix.json, which are Eon's
  npm run sfx beebo      builds tools/sfx/beebo.json into public/assets/beebo.sfx

  Layers real recordings on top of each other and packs them into public/assets/eon.sfx as <name>_1, _2 and so on. Needs ffmpeg.
  It is the same kind of pack people/Cameron/smokey/sfx.py makes. How loud each one plays is in EON in public/sound.js.
  The recordings are in tools/sfx. Any .ogg, .wav or .mp3 put there works, but only ones we may share: this repo is public.

  In mix.json each sound has "versions" (how many, so it never repeats exactly), "long" (seconds) and "layers":
    file   which recording. A * takes a different one for each version, [135] only those. With @ in front it is in
           people/Omie/art/<name>/sfx, which stays off GitHub: ElevenLabs recordings, only the finished pack is public
    vol    how loud, 1 is full. Every recording is brought to the same level first
    pitch  2 is an octave up, 0.5 an octave down
    at     when it starts, in thousandths of a second
    skip   how much of its beginning to leave out, in thousandths
    fadeIn, fade   how long it takes to come in and to die away, in thousandths. Without fade it plays to its end
    low, high      leaves out everything above low, or below high
    back   true plays it backwards
*/
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const RATE = 44100;
const WHO = process.argv[2] || 'eon';
const FROM = path.join(__dirname, 'sfx');
const TO = path.join(__dirname, '..', 'public', 'assets', WHO + '.sfx');
const mix = JSON.parse(fs.readFileSync(path.join(FROM, WHO === 'eon' ? 'mix.json' : WHO + '.json'), 'utf8'));

function ffmpeg(args, input) {
  const r = spawnSync('ffmpeg', ['-v', 'error', ...args], { input, maxBuffer: 1 << 28 });
  if (r.error) throw new Error('ffmpeg is not installed');
  if (r.status) throw new Error(String(r.stderr));
  return r.stdout;
}

const OWN = path.join(__dirname, '..', 'people', 'Omie', 'art', WHO, 'sfx');

function find(pattern, version) {
  const own = pattern[0] === '@';
  if (own) pattern = pattern.slice(1);
  const folder = own ? OWN : path.join(FROM, path.dirname(pattern));
  const test = new RegExp(
    '^' +
      path
        .basename(pattern)
        .replace(/[.+()]/g, '\\$&')
        .replace('*', '.*') +
      '\\.(ogg|wav|mp3)$'
  );
  const files = fs
    .readdirSync(folder)
    .filter(f => test.test(f))
    .sort();
  if (!files.length) throw new Error(`No recording called ${pattern}`);
  return path.join(folder, files[version % files.length]);
}

function layer(l, version, wobble) {
  const steps = [`asetrate=${Math.round(RATE * (l.pitch || 1) * wobble)}`, `aresample=${RATE}`];
  if (l.low) steps.push(`lowpass=f=${l.low}`, `lowpass=f=${l.low}`);
  if (l.high) steps.push(`highpass=f=${l.high}`);
  const file = find(l.file, version);
  const raw = ffmpeg(['-i', file, '-ac', '1', '-af', [`aresample=${RATE}`, ...steps].join(','), '-f', 'f32le', '-']);
  let x = new Float32Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + (raw.length & ~3)));
  if (l.back) x = x.slice().reverse();
  x = x.slice(Math.round(((l.skip || 0) * RATE) / 1000));
  const top = x.reduce((m, v) => Math.max(m, Math.abs(v)), 1e-6);
  const inn = ((l.fadeIn || 1) * RATE) / 1000;
  const out = ((l.fade || 0) * RATE) / 1000;
  return x.map((v, i) => (v / top) * l.vol * Math.min(1, i / inn) * (out ? Math.exp((-3 * i) / out) : 1));
}

const at = {};
const pieces = [];
let start = 0;
for (const [name, s] of Object.entries(mix)) {
  for (let v = 0; v < s.versions; v++) {
    const wobble = s.versions > 1 ? .96 + (.08 * ((v * 2) % s.versions)) / (s.versions - 1) : 1;
    const sum = new Float32Array(Math.round(s.long * RATE));
    for (const l of s.layers) {
      const x = layer(l, v, wobble);
      const at = Math.round(((l.at || 0) * RATE) / 1000);

      for (let i = 0; i < x.length && i + at < sum.length; i++) sum[i + at] += x[i];
    }
    const top = sum.reduce((m, q) => Math.max(m, Math.abs(q)), 1e-6);
    const tail = RATE * .03;
    /* a little pressed together, so the body of the sound is loud and not only its first click */
    const piece = Buffer.alloc(sum.length * 2);
    for (let i = 0; i < sum.length; i++) {
      const v = (Math.tanh((sum[i] / top) * 1.5) / Math.tanh(1.5)) * Math.min(1, (sum.length - i) / tail);
      piece.writeInt16LE(Math.round(v * 32000), i * 2);
    }
    at[`${name}_${v + 1}`] = [start, sum.length];
    start += sum.length;
    pieces.push(piece);
  }
  console.log(`${name}: ${s.versions}`);
}
let head = JSON.stringify({ rate: RATE, at });
head += ' '.repeat((4 - (head.length % 4)) % 4);
const size = Buffer.alloc(4);
size.writeUInt32LE(head.length);
fs.writeFileSync(TO, Buffer.concat([size, Buffer.from(head), ...pieces]));
console.log(`${Math.round(fs.statSync(TO).size / 1024)} KB`);
