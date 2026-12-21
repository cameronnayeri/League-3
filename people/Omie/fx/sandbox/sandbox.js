/* The effects sandbox: the game's own ground, Eon and camera, drawn with glow (bloom).
   A test shot flies on a loop at the Q's real speed. Sliders on the right, Save writes them to people/Omie/fx/q/sandbox.json (only on your own computer). */
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { Pass } from 'three/addons/postprocessing/Pass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import GUI from '/lil-gui.js';
import { BOLT, makeBolt } from '/fx-sandbox/bolt.js';

const NAME = 'sandbox';
const S = { // every number here has a slider
  play: { speed: 1, paused: false },
  glow: { strength: .7, spread: .45, from: 1.4 },
  picture: { look: 'Neutral', exposure: 1, litGround: true },
  show: { what: 'New bolt' },
  bolt: { ...BOLT },
};
try { const saved = await (await fetch('/fx-sandbox/q/' + NAME + '.json', { cache: 'no-store' })).json(); for (const k in saved) Object.assign(S[k] || {}, saved[k]); } catch {}

const cv = document.getElementById('c'), W = window.World3D(cv); if (!W) throw new Error('No WebGL2 here');
const R = W.R, renderer = R.renderer;
W.look.lit = S.picture.litGround;
W.map(Moba.loadMap(Moba.cleanMap(MAPS.arena)));

/* Eon stands at the left and fires to the right. The Q: 2000 units a second, 1200 far */
const EON = { id: 1, kind: 'champ', key: 'eon', team: 0, name: 'Eon', x: -1000, y: 0, fx: 1, fy: 0, hp: 100, max: 100, level: 1 };
const SPEED = 2000, RANGE = 1200, REST = .5, FROM = [EON.x + 44, EON.y];

/* the new bolt, and the old Night sky Q (Effekseer) on the same path to compare */
const fx = new THREE.Scene(), bolt = await makeBolt(); fx.add(bolt.mesh);
let shotAt = null, age = 0, death = 0;

/* glow: the game is the first step, drawn into a picture that can hold brightness above 1, then bloom, then the step to the screen */
class GamePass extends Pass { constructor() { super(); this.needsSwap = false; }
  render(r, write, read) { R.redirect.target = read; R.redirect.after = cam => { bolt.mesh.visible = !!shotAt && S.show.what !== 'Old Q'; if (bolt.mesh.visible) bolt.place(S.bolt, shotAt, age, death, cam, t); const a = r.autoClear; r.autoClear = false; r.render(fx, cam); r.autoClear = a; }; W.frame(world()); R.redirect.target = null; R.redirect.after = null; } }
const composer = new EffectComposer(renderer), bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 1, .5, 1);
composer.addPass(new GamePass()); composer.addPass(bloom); composer.addPass(new OutputPass());
const LOOKS = { None: THREE.NoToneMapping, Neutral: THREE.NeutralToneMapping, ACES: THREE.ACESFilmicToneMapping, AgX: THREE.AgXToneMapping };

let t = 0, last = performance.now(), dt = 0;
function world() {
  const H = cv.clientHeight, VW = cv.clientWidth, D0 = 2250, F = Math.max(Math.min(H / 2 / Math.tan(Math.PI / 9), VW / 2912 * D0), H * .95);
  return { t: performance.now() / 1000, dt, units: [EON], shots: [], zones: [], coins: [], pos: u => [u.x, u.y], sees: () => true, cam: { x: -420, y: 0 }, dist: D0, F, shake: [0, 0], me: [EON.x, EON.y], al: 1 };
}
function tick() {
  const now = performance.now(); dt = Math.min(.05, (now - last) / 1000); last = now;
  if (!S.play.paused) t += dt * S.play.speed;
  const cycle = RANGE / SPEED + REST, k = t % cycle, d = k * SPEED;
  age = k; death = Math.min(1, Math.max(0, (d / RANGE - S.bolt.deathFrom) / (1 - S.bolt.deathFrom)));
  shotAt = d < RANGE ? { x: FROM[0] + d, y: FROM[1], z: S.bolt.height, dx: 1, dy: 0 } : null;
  if (shotAt && S.show.what !== 'New bolt') W.EF.follow('old', 'eon_sky_shot', { x: shotAt.x, y: shotAt.y + (S.show.what === 'Both' ? 260 : 0), z: shotAt.z, dx: 1, dy: 0, size: 1 });
  W.look.lit = S.picture.litGround;
  bloom.strength = S.glow.strength; bloom.radius = S.glow.spread; bloom.threshold = S.glow.from;
  renderer.toneMapping = LOOKS[S.picture.look]; renderer.toneMappingExposure = S.picture.exposure;
  const pr = renderer.getPixelRatio(), w = cv.clientWidth, h = cv.clientHeight;
  if (composer.renderTarget1.width !== Math.round(w * pr) || composer.renderTarget1.height !== Math.round(h * pr)) { renderer.setSize(w, h, false); composer.setPixelRatio(pr); composer.setSize(w, h); }
  composer.render(dt);
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);

/* sliders */
const gui = new GUI({ title: 'Effects sandbox' });
const g1 = gui.addFolder('Playing'); g1.add(S.play, 'speed', { 'Real speed': 1, 'Quarter speed': .25 }).name('Speed'); g1.add(S.play, 'paused').name('Paused');
const g2 = gui.addFolder('Glow'); g2.add(S.glow, 'strength', 0, 3, .01).name('Glow strength'); g2.add(S.glow, 'spread', 0, 1, .01).name('Glow spread'); g2.add(S.glow, 'from', 0, 3, .01).name('Glows from brightness');
const g3 = gui.addFolder('Picture'); g3.add(S.picture, 'look', Object.keys(LOOKS)).name('Tone mapping'); g3.add(S.picture, 'exposure', .2, 3, .01).name('Exposure'); g3.add(S.picture, 'litGround').name('Lit ground');
const g0 = gui.addFolder('Show'); g0.add(S.show, 'what', ['New bolt', 'Old Q', 'Both']).name('Show');
const b = S.bolt, gS = gui.addFolder('Bolt shape'), gB = gui.addFolder('Bolt inside'), gC = gui.addFolder('Bolt colour'), gD = gui.addFolder('Bolt end');
gS.add(b, 'length', 60, 800, 1).name('Length'); gS.add(b, 'headWidth', 4, 80, .5).name('Head width'); gS.add(b, 'tailWidth', 0, 60, .5).name('Tail width'); gS.add(b, 'capLength', .05, .6, .01).name('Cap length');
gS.add(b, 'taper', .1, 4, .01).name('Taper'); gS.add(b, 'softness', .05, 1, .01).name('Softness'); gS.add(b, 'height', 0, 250, 1).name('Height above ground');
gB.add(b, 'swirlSize', 10, 300, 1).name('Swirl size'); gB.add(b, 'swirlSpeed', 0, 6, .01).name('Swirl speed'); gB.add(b, 'swirlStrength', 0, 1.5, .01).name('Swirl strength');
gB.add(b, 'coreSize', .05, 1, .01).name('Core size'); gB.add(b, 'coreBrightness', 0, 5, .01).name('Core brightness'); gB.add(b, 'brightness', 0, 8, .01).name('Overall brightness');
gC.addColor(b, 'edgeColour').name('Edge colour'); gC.addColor(b, 'midColour').name('Middle colour'); gC.addColor(b, 'brightColour').name('Bright colour'); gC.addColor(b, 'coreColour').name('Core colour');
gC.add(b, 'banding').name('Banding'); gC.add(b, 'bands', 2, 10, 1).name('Band count');
gD.add(b, 'erosion', 0, 1, .01).name('Erosion amount'); gD.add(b, 'deathFrom', 0, .95, .01).name('Tears apart from (part of the way)');
const saveBtn = gui.add({ save: async () => { const r = await fetch('/fx-save?name=' + NAME, { method: 'POST', body: JSON.stringify(S) }).catch(() => null); saveBtn.name(r && r.ok ? 'Saved to fx/q/' + NAME + '.json' : 'Save only works with npm start on your computer'); setTimeout(() => saveBtn.name('Save'), 2500); } }, 'save').name('Save');
window.S = S;
window.freezeAt = v => { t = v; S.play.paused = true; }; // for screenshots: stop the loop at v seconds
