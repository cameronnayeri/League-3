'use strict';
/* node people/Clug/sound/cameron.js   mixes what Clug picked on Cameron's sound board and packs it into public/assets/boulder2.sfx.
   The recordings are the board's own sounds.json, in people/Clug/sound/cameron/. Needs playwright.
   The mixing below is the board's (chain, notes and start there), so a pick sounds the same in the game.
   A pick is [name, oomph, layers, and after how many seconds it is cut off, if it is]. A layer is [sound, volume %, starts at in seconds, half tones]. A sound with several takes (ALT) gives several files, the game picks one each time.
   Which event plays which sound is BOULD in public/game.js, the loudness and the pitch are in public/sound.js */
const fs = require('fs'), path = require('path');
let chromium;
try { ({ chromium } = require('playwright')); } catch { ({ chromium } = require(path.join(require('child_process').execSync('npm root -g').toString().trim(), 'playwright'))); }

const PICKS = {
  batk: ['Attack: Robe and arm, changed', 16, [['robe1', 32, 0, -2], ['swing1', 34, .01, -3]]],
  bqup: ['Q wind up: Out of the street, changed', 30, [['fract2', 30, 0, 0], ['pull3', 26, .02, -2], ['Rlump1', 60, 0, 0], ['rake1', 29, 0, -8]], .3],
  bend: ['Boulder is gone: Turns to sand', 15, [['trick1', 20, 0, -2], ['dust1', 16, 0, 0]]],
  bwup: ['W wind up: Robe and breath', 15, [['robe2', 26, 0, -3], ['robe1', 16, .18, -2]]],
  bcrack: ['W wall cracks: Bell and crumble, changed', 15, [['chime1', 14, .1, -12], ['crumb1', 32, .02, -2], ['bowl2', 22, 0, -12]]],
  beup: ['E wind up: Robe', 10, [['robe1', 24, 0, 0]]],
  brup: ['R wind up: Torn out', 40, [['torn1', 46, 0, 0], ['quake1', 28, 0, 0]]],
  bfall: ['R falls: Low shadow', 30, [['shade', 34, 0, 0], ['comes', 34, 0, -4]]],
  bmom: ['Momentum goes up: Bamboo tok', 10, [['bamb1', 30, 0, 0]]],
  bfull: ['Momentum full: He he he, changed', 20, [['chuck2', 30, 0, 0]]],
  bq: ['Q throw: Clug\'s own with a grunt', 0, [['xbq', 66, 0, 0], ['grunt1', 36, 0, 0]]],
  brollloop: ['Q rolls: Quiet roll, changed', 0, [['Rdeep1', 18, 0, 0], ['Rcob2', 11, 0, 0]]],
  bqhit: ['Q hits: Short thud', 20, [['over1', 42, 0, 2], ['tight', 30, 0, 0]]],
  bagain: ['Q again: Hup!', 30, [['grunt1', 26, 0, 0], ['clack1', 28, .02, -6], ['body', 38, .02, 0]]],
  bwall: ['W wall rises: Earthquake', 50, [['quake1', 46, 0, 0], ['wall2', 46, 0, -3], ['crash1', 36, .02, -3]]],
  bwboom: ['W wall explodes: Big crack first', 50, [['split1', 40, 0, -3], ['blow3', 52, .05, -2], ['bass', 46, .05, 0], ['rubble1', 20, .25, -3]]],
  bdash: ['E dash: Stone sled', 35, [['sled2', 34, 0, -2], ['sweep3', 36, 0, 0]]],
  bswing: ['E swing: Old man spins', 40, [['grunt1', 30, 0, 0], ['robe1', 26, .02, -3], ['sweep1', 50, .02, 0], ['whirl1', 28, .02, 2]]],
  bswhit: ['E hits: Rock slams in', 45, [['crash2', 60, 0, 0], ['tail2', 54, 0, 0]]],
  bspikes: ['E grows spikes: Red hot, changed', 45, [['hot1', 40, 0, 0], ['thud2', 46, 0, 0], ['spike1', 18, .03, -3], ['grunt1', 26, 0, 0]]],
  bboom: ['E boulder explodes: Iron bomb', 50, [['shrap1', 58, 0, 0], ['slam', 44, 0, 0]]],
  bthrow: ['R throw: Old man heaves, changed', 45, [['heave2', 36, .09, 3], ['hurl1', 50, .04, 0], ['crash2', 34, .05, -2], ['dust1', 20, 0, -12]]],
  bland: ['R lands: Meteor', 55, [['huge1', 60, 0, 0], ['meteor', 42, 0, -2], ['ground2', 34, .02, 0], ['rubble1', 22, .35, -3]]]
};
const ALT = { thud2: [2, 3], clack1: [1, 2, 3, 4], split1: [1, 2, 3, 4], grunt1: [1, 2, 3, 4], dust1: [1, 3], over1: [1, 2, 3, 4], rubble1: [1, 2, 3], sweep1: [1, 2], spike1: [1, 2, 3, 4], shrap1: [1, 3, 4], hurl1: [1, 2, 3], robe1: [1, 4], swing1: [1, 2, 3], trick1: [1, 2, 3], chime1: [1, 2, 3], crumb1: [1, 2, 3], torn1: [1, 3], bamb1: [1, 3, 4], chuck2: [2, 1, 3] };
/* his sounds that are on the board too, with the volume they have there. They are in the game already, so they say how loud the board is next to the game */
const SAME = { bhit: ['xbhit', 43], bbounce: ['xbbounce', 53], bqhit: ['xbqhit', 46], bagain: ['xbagain', 48], bq: ['xbq', 66] };
const RATE = 48000, LOOP = 1.96, HOLD = 2.6, // HOLD: how long the board plays a rolling sound (R...) inside a mix that does not go round
  MOST = 3; // MOST: how many files one sound gets

const old = () => { const b = fs.readFileSync(path.join(__dirname, '../../../public/assets/boulder.sfx')), n = b.readUInt32LE(0), h = JSON.parse(b.toString('utf8', 4, 4 + n)); return n => { const [i, l] = h.at[n]; return { rate: h.rate, x: Float32Array.from({ length: l }, (_, j) => b.readInt16LE(4 + b.readUInt32LE(0) + (i + j) * 2) / 32768) }; }; };
const power = x => { let s = 0; for (const v of x) s += v * v; return s; };
const top = x => x.reduce((m, v) => Math.max(m, Math.abs(v)), 0);

/* runs in the browser: one mix as samples */
const mixing = async ({ oomph, layers, raw, rate, loop, round, hold }) => {
  const long = loop ? loop * 2 : Math.max(...layers.map(l => l[2])) + 6;
  const c = new OfflineAudioContext(1, Math.round(rate * long), rate), curve = k => Float32Array.from({ length: 2049 }, (_, i) => Math.tanh((i / 1024 - 1) * k) / Math.tanh(k));
  const inp = c.createGain(), dry = c.createGain(), wet = c.createGain(), low = c.createBiquadFilter(), dirt = c.createWaveShaper(), glue = c.createDynamicsCompressor(), up = c.createGain(), end = c.createWaveShaper();
  low.type = 'lowshelf'; low.frequency.value = 130; low.gain.value = oomph * .12;
  glue.threshold.value = -16; glue.ratio.value = 4; glue.attack.value = .004; glue.release.value = .14;
  dirt.curve = curve(.3 + oomph * .022); dirt.oversample = '2x'; end.curve = curve(1.4); end.oversample = '2x'; up.gain.value = .8;
  dry.gain.value = oomph ? 0 : .62; wet.gain.value = oomph ? .42 : 0;
  inp.connect(dry).connect(c.destination); inp.connect(wet).connect(low).connect(dirt).connect(glue).connect(up).connect(end).connect(c.destination);
  for (const [k, v, at, p] of layers) {
    const s = c.createBufferSource(), g = c.createGain();
    s.buffer = await c.decodeAudioData(Uint8Array.from(atob(raw[k]), q => q.charCodeAt(0)).buffer);
    s.playbackRate.value = 2 ** (p / 12); g.gain.value = (v / 100) ** 1.5 * 1.6; s.connect(g);
    if (/^R/.test(k)) { s.loop = true; s.loopStart = .1; s.loopEnd = .1 + round; }
    if (loop) { g.connect(inp); s.start(at, .1); }
    else if (s.loop) { const f = c.createGain(), q = f.gain; q.setValueAtTime(0, at); q.linearRampToValueAtTime(1, at + .05); q.setValueAtTime(1, at + hold - .25); q.linearRampToValueAtTime(0, at + hold); g.connect(f).connect(inp); s.start(at, .1); s.stop(at + hold); }
    else { g.connect(inp); s.start(at); }
  }
  const x = (await c.startRendering()).getChannelData(0), b = new Uint8Array(x.buffer); let t = '';
  for (let i = 0; i < b.length; i += 32768) t += String.fromCharCode(...b.subarray(i, i + 32768));
  return btoa(t);
};

(async () => {
  const from = process.argv[2] || path.join(__dirname, 'cameron/sounds.json'), to = process.argv[3] || path.join(__dirname, '../../../public/assets/boulder2.sfx');
  const all = Object.fromEntries(JSON.parse(fs.readFileSync(from, 'utf8'))), browser = await chromium.launch(), page = await browser.newPage();
  const render = async (oomph, layers, loop) => {
    for (const [k] of layers) if (!all[k]) throw new Error(`sounds.json has no ${k}`);
    const b = Buffer.from(await page.evaluate(mixing, { oomph, layers, raw: Object.fromEntries(layers.map(([k]) => [k, all[k]])), rate: RATE, loop, round: LOOP, hold: HOLD }), 'base64');
    return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length));
  };
  try {
    const was = old(), gains = [];
    for (const n in SAME) {
      const [k, v] = SAME[n], a = was(n), b = await render(0, [[k, v, 0, 0]]);
      gains.push(Math.sqrt(power(a.x) / a.rate / (power(b) / RATE)));
    }
    gains.sort((a, b) => a - b); const gain = gains[gains.length >> 1];
    console.log('the game next to the board:', gains.map(g => g.toFixed(2)).join(' '), 'takes', gain.toFixed(2));

    const out = {};
    for (const n in PICKS) {
      const [name, oomph, layers, cut] = PICKS[n], loop = n.endsWith('loop') ? LOOP : 0, many = Math.min(MOST, Math.max(1, ...layers.map(([k]) => (ALT[k] || [0]).length)));
      for (let i = 0; i < many; i++) {
        const use = layers.map(([k, ...r]) => [ALT[k] ? k.replace(/\d+$/, '') + ALT[k][i % ALT[k].length] : k, ...r]);
        let x = (await render(oomph, use, loop)).map(v => v * gain);
        if (loop) x = x.slice(Math.round(loop * RATE)); // the second round: whole, and it ends where it starts
        else { let z = cut ? Math.min(x.length, Math.round(cut * RATE)) : x.length; while (z > 1 && Math.abs(x[z - 1]) < .0006) z--; x = x.slice(0, z); for (let j = 0, c = Math.min(z, cut ? 2400 : 480); j < c; j++) x[z - 1 - j] *= j / c; }
        out[loop ? n : `${n}_${i + 1}`] = x;
        console.log((loop ? n : `${n}_${i + 1}`).padEnd(12), name.padEnd(36), (x.length / RATE).toFixed(2) + ' s', 'top', top(x).toFixed(2));
      }
    }
    for (const n in out) { const m = top(out[n]); if (m > .98) { out[n] = out[n].map(v => v * .98 / m); console.log(n, 'was over the top, now times', (.98 / m).toFixed(2)); } }
    const at = {}, bits = []; let p = 0;
    for (const n in out) { const x = out[n], b = Buffer.alloc(x.length * 2); x.forEach((v, i) => b.writeInt16LE(Math.round(v * 32767), i * 2)); at[n] = [p, x.length]; p += x.length; bits.push(b); }
    let head = JSON.stringify({ rate: RATE, at }); head += ' '.repeat((4 - head.length % 4) % 4);
    const size = Buffer.alloc(4); size.writeUInt32LE(head.length);
    fs.writeFileSync(to, Buffer.concat([size, Buffer.from(head), ...bits]));
    console.log(`${Math.round(fs.statSync(to).size / 1024)} KB`);
  } finally { await browser.close(); }
})().catch(e => { console.error(e.message); process.exitCode = 1; });
