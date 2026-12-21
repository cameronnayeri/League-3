/* The effects sandbox: the game's own ground, Eon and camera, drawn with glow (bloom).
   A test shot flies on a loop at the Q's real speed. Sliders on the right, Save writes them to people/Omie/fx/q/sandbox.json (only on your own computer). */
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { Pass } from 'three/addons/postprocessing/Pass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import GUI from '/lil-gui.js';

const NAME = 'sandbox';
const S = { // every number here has a slider
  play: { speed: 1, paused: false },
  glow: { strength: .9, spread: .5, from: 1 },
  picture: { look: 'Neutral', exposure: 1, litGround: true },
  shot: { brightness: 3, length: 160, width: 60, colour: '#57d6ff', height: 112 },
};
try { const saved = await (await fetch('/fx-sandbox/q/' + NAME + '.json', { cache: 'no-store' })).json(); for (const k in saved) Object.assign(S[k] || {}, saved[k]); } catch {}

const cv = document.getElementById('c'), W = window.World3D(cv); if (!W) throw new Error('No WebGL2 here');
const R = W.R, renderer = R.renderer;
W.look.lit = S.picture.litGround;
W.map(Moba.loadMap(Moba.cleanMap(MAPS.arena)));

/* Eon stands at the left and fires to the right. The Q: 2000 units a second, 1200 far */
const EON = { id: 1, kind: 'champ', key: 'eon', team: 0, name: 'Eon', x: -1000, y: 0, fx: 1, fy: 0, hp: 100, max: 100, level: 1 };
const SPEED = 2000, RANGE = 1200, REST = .5, FROM = [EON.x + 44, EON.y];

/* the test shot: a plain glowing rectangle lying along the way it flies */
const fx = new THREE.Scene();
const rectMat = new THREE.ShaderMaterial({ uniforms: { colour: { value: new THREE.Color() } }, transparent: true, depthTest: true, depthWrite: false, blending: THREE.AdditiveBlending,
  vertexShader: 'void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: 'uniform vec3 colour; void main() { gl_FragColor = vec4(colour, 1.); }' });
const rect = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), rectMat); rect.frustumCulled = false; fx.add(rect);

/* glow: the game is the first step, drawn into a picture that can hold brightness above 1, then bloom, then the step to the screen */
class GamePass extends Pass { constructor() { super(); this.needsSwap = false; }
  render(r, write, read) { R.redirect.target = read; R.redirect.after = cam => { const a = r.autoClear; r.autoClear = false; r.render(fx, cam); r.autoClear = a; }; W.frame(world()); R.redirect.target = null; R.redirect.after = null; } }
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
  rect.visible = d < RANGE;
  rect.position.set(FROM[0] + d, FROM[1], S.shot.height); rect.scale.set(S.shot.length, S.shot.width, 1);
  rectMat.uniforms.colour.value.set(S.shot.colour).multiplyScalar(S.shot.brightness);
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
const g4 = gui.addFolder('Test shot'); g4.add(S.shot, 'brightness', 0, 10, .01).name('Brightness'); g4.add(S.shot, 'length', 10, 600, 1).name('Length'); g4.add(S.shot, 'width', 5, 200, 1).name('Width'); g4.addColor(S.shot, 'colour').name('Colour'); g4.add(S.shot, 'height', 0, 250, 1).name('Height above ground');
const saveBtn = gui.add({ save: async () => { const r = await fetch('/fx-save?name=' + NAME, { method: 'POST', body: JSON.stringify(S) }).catch(() => null); saveBtn.name(r && r.ok ? 'Saved to fx/q/' + NAME + '.json' : 'Save only works with npm start on your computer'); setTimeout(() => saveBtn.name('Save'), 2500); } }, 'save').name('Save');
window.S = S;
