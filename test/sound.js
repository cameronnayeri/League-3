/* how loud each kind of sound is: the sliders under Sound in Settings (vols in public/sound.js) */
const { ok } = require('./lib.js');
const fs = require('fs');
const read = f => fs.readFileSync(__dirname + '/../public/' + f, 'utf8');
const src = read('sound.js');

/* a sound card that only remembers how loud each sound was */
const gains = [];
const part = () => {
  const p = { value: 0, setValueAtTime() {}, setTargetAtTime() {}, cancelScheduledValues() {} };
  const n = { gain: { ...p }, pan: { ...p }, frequency: { ...p }, detune: { ...p }, Q: { ...p }, threshold: { ...p }, ratio: { ...p }, attack: { ...p }, release: { ...p }, playbackRate: { ...p }, start() {}, stop() {} };
  n.connect = to => to;
  return n;
};
global.AudioContext = function () {
  Object.assign(this, { state: 'running', sampleRate: 100, currentTime: 0 });
  for (const k of ['DynamicsCompressor', 'Convolver', 'BiquadFilter', 'BufferSource', 'StereoPanner']) this['create' + k] = part;
  this.createGain = () => (gains.push(part()), gains.at(-1));
  this.createBuffer = (c, n) => ({ getChannelData: () => new Float32Array(n) });
  global.card = this;
};
const { Snd, REC } = new Function(src.replace('const bake = () =>', 'const bake = () => 0; const old = () =>').replace('return {\n    wake,', 'for (const n in REC) BK[n] = [{}];\n  globalThis.REC = REC;\n  return {\n    wake,') + ';return { Snd, REC: globalThis.REC }')();
Snd.wake();
const level = n => {
  card.currentTime += 9;
  gains.length = 0;
  return Snd.play(n) ? gains[0].gain.value : 0;
};

const one = { champs: 'chit', world: 'pew', coins: 'coin', pings: 'pinghere', menus: 'buy' };
ok('every kind has a sound in this test', Object.keys(Snd.vols).filter(k => k !== 'all').every(k => Snd.kind(one[k]) === k));
ok('every ping is a ping', Object.keys(REC).filter(n => /^ping/.test(n)).every(n => Snd.kind(n) === 'pings'));
ok('at the start all are as loud as with the one slider before', Object.values(one).every(n => Math.abs(level(n) - 0.5 ** 1.5 * 2) < 1e-9));
for (const k in one) {
  Snd.vols[k] = 0;
  ok(`${k} off: only that kind is silent`, Object.entries(one).every(([q, n]) => level(n) > 0 === (q !== k)));
  Snd.vols[k] = 50;
}
Snd.vols.all = 50;
ok('everything at half turns each one down', Object.values(one).every(n => Math.abs(level(n) - 0.25 ** 1.5 * 2) < 1e-9));
Snd.vols.all = 0;
ok('everything off', Object.values(one).every(n => !level(n)));

const rows = read('game.js').match(/const SOUNDS = \[([\s\S]*?)\n\];/)[1];
ok('every kind has a slider', Object.keys(Snd.vols).every(k => rows.includes(`['${k}'`)));
process.exit();
