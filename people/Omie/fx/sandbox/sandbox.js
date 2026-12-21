/* The effects sandbox: the game's own ground, Eon and camera, drawn with glow (bloom).
   A test shot flies on a loop at the Q's real speed. Sliders on the right, Save writes them to people/Omie/fx/q/sandbox.json (only on your own computer). */
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { Pass } from 'three/addons/postprocessing/Pass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import GUI from '/lil-gui.js';
import { BOLT, PICTURES, makeBolt } from '/fx-sandbox/bolt.js';

const NAME = (new URLSearchParams(location.search).get('name') || 'sandbox').replace(/[^\w-]/g, ''); // which saved file: ?name=match opens fx/q/match.json
const S = { // every number here has a slider
  play: { speed: 1, paused: false },
  glow: { strength: .7, spread: .45, from: 1.4 },
  picture: { look: 'Neutral', exposure: 1, litGround: true },
  show: { what: 'New bolt', target: true, targetAt: 900 },
  bolt: { ...BOLT },
};
try { const saved = await (await fetch('/fx-sandbox/q/' + NAME + '.json', { cache: 'no-store' })).json(); for (const k in saved) Object.assign(S[k] || {}, saved[k]); } catch {}

const cv = document.getElementById('c'), W = window.World3D(cv); if (!W) throw new Error('No WebGL2 here');
const R = W.R, renderer = R.renderer;
W.look.lit = S.picture.litGround;
W.map(Moba.loadMap(Moba.cleanMap(MAPS.arena)));

/* Eon stands at the left and fires to the right. The Q: 2000 units a second, 1200 far */
const EON = { id: 1, kind: 'champ', key: 'eon', team: 0, name: 'Eon', x: -1000, y: 0, fx: 1, fy: 0, hp: 100, max: 100, level: 1 };
const FOE = { id: 2, kind: 'champ', key: 'eon', team: 1, name: 'Target', x: 0, y: 0, fx: -1, fy: 0, hp: 100, max: 100, level: 1 };
const SPEED = 2000, RANGE = 1200, REST = .5, DIE = .14, BODY = 48, FROM = [EON.x + 44, EON.y];

/* the lights: six, made once now and never added or removed later. Unused ones are dark. The bolt takes one, the hit another */
const LIGHTS = Array.from({ length: 6 }, () => { const l = new THREE.PointLight(0xffffff, 0, 600, 2); l.castShadow = false; R.scene.add(l); return l; });
const BOLT_LIGHT = LIGHTS[0], HIT_LIGHT = LIGHTS[1];

/* the new bolt, and the old Night sky Q (Effekseer) on the same path to compare */
const fx = new THREE.Scene(), fxGround = new THREE.Scene(), bolt = await makeBolt(); fx.add(bolt.mesh); fxGround.add(bolt.glow);
let shotAt = null, age = 0, death = 0, hitAt = null, hitAge = 9, shake = 0, prevK = 0;
/* the effects are drawn into their own picture, reading the world's depth so they soften where they meet it, then added on top */
const fxT = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType }), fxA = fxT.clone(), fxB = fxT.clone(), toScreen = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), addOn = new THREE.Scene();
const SCREEN_VS = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';
/* adds the effects on top. With blur: the blurred colour, kept inside the sharp outline (alpha), so nothing spreads past the bolt's edge */
const addMat = new THREE.ShaderMaterial({ uniforms: { pic: { value: fxT.texture }, soft: { value: fxB.texture }, useSoft: { value: 0 } }, transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: SCREEN_VS,
  fragmentShader: 'uniform sampler2D pic, soft; uniform float useSoft; varying vec2 vUv; void main() { vec4 s = texture2D(pic, vUv); vec3 c = useSoft > .5 ? texture2D(soft, vUv).rgb * clamp(s.a * 2., 0., 1.) : s.rgb; gl_FragColor = vec4(c, 1.); }' });
addOn.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), addMat));
/* a soft blur, one direction at a time */
const blurMat = new THREE.ShaderMaterial({ uniforms: { pic: { value: null }, step: { value: new THREE.Vector2() } }, depthTest: false, depthWrite: false, vertexShader: SCREEN_VS,
  fragmentShader: 'uniform sampler2D pic; uniform vec2 step; varying vec2 vUv; void main() { vec4 c = vec4(0.); float t = 0.; for (int i = -6; i <= 6; i++) { float k = exp(-float(i * i) / 18.); c += texture2D(pic, vUv + step * float(i)) * k; t += k; } gl_FragColor = c / t; }' });
const blurScene = new THREE.Scene(); blurScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), blurMat));
const black = new THREE.Color();
function drawEffects(r, read, cam) {
  const showNew = S.show.what !== 'Old Q';
  bolt.mesh.visible = !!shotAt && showNew; bolt.glow.visible = !!shotAt && showNew && S.bolt.groundGlow > 0;
  if (bolt.mesh.visible) { bolt.place(S.bolt, shotAt, age, death, cam, t); bolt.ground(S.bolt, shotAt, 1 - death); }
  bolt.world(read.depthTexture, read.width, read.height, cam);
  const c = r.getClearColor(black.clone()), a = r.getClearAlpha(), auto = r.autoClear;
  r.setClearColor(0x000000, 0); r.setRenderTarget(fxT); r.clear(); r.render(fx, cam);
  const px = S.bolt.blurInside / 3 * r.getPixelRatio(), blur = px > .01;
  if (blur) { blurMat.uniforms.pic.value = fxT.texture; blurMat.uniforms.step.value.set(px / fxT.width, 0); r.setRenderTarget(fxA); r.render(blurScene, toScreen);
    blurMat.uniforms.pic.value = fxA.texture; blurMat.uniforms.step.value.set(0, px / fxT.height); r.setRenderTarget(fxB); r.render(blurScene, toScreen); }
  r.autoClear = false; addMat.uniforms.pic.value = fxT.texture; addMat.uniforms.useSoft.value = blur ? 1 : 0; r.setRenderTarget(read); r.render(addOn, toScreen);
  /* the glow on the ground, not blurred */
  r.autoClear = auto; r.setRenderTarget(fxT); r.clear(); r.render(fxGround, cam); r.autoClear = false; addMat.uniforms.useSoft.value = 0; r.setRenderTarget(read); r.render(addOn, toScreen); r.autoClear = auto; r.setClearColor(c, a);
}

/* glow: the game is the first step, drawn into a picture that can hold brightness above 1, then bloom, then the step to the screen */
class GamePass extends Pass { constructor() { super(); this.needsSwap = false; }
  render(r, write, read) { R.redirect.target = read; R.redirect.after = cam => drawEffects(r, read, cam); W.frame(world()); R.redirect.target = null; R.redirect.after = null; } }
const composer = new EffectComposer(renderer), bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 1, .5, 1);
for (const rt of [composer.renderTarget1, composer.renderTarget2]) rt.depthTexture = new THREE.DepthTexture(1, 1); // the world's depth, for the soft meeting
composer.addPass(new GamePass()); composer.addPass(bloom); composer.addPass(new OutputPass());
const LOOKS = { None: THREE.NoToneMapping, Neutral: THREE.NeutralToneMapping, ACES: THREE.ACESFilmicToneMapping, AgX: THREE.AgXToneMapping };

let t = 0, last = performance.now(), dt = 0;
function world() {
  const H = cv.clientHeight, VW = cv.clientWidth, D0 = 2250, F = Math.max(Math.min(H / 2 / Math.tan(Math.PI / 9), VW / 2912 * D0), H * .95);
  return { t: performance.now() / 1000, dt, units: S.show.target ? [EON, FOE] : [EON], shots: [], zones: [], coins: [], pos: u => [u.x, u.y], sees: () => true, cam: { x: -420, y: 0 }, dist: D0, F, shake: shake > 0 ? [(Math.random() - .5) * shake * 9, (Math.random() - .5) * shake * 9] : [0, 0], me: [EON.x, EON.y], al: 1 };
}
function tick() {
  const now = performance.now(); dt = Math.min(.05, (now - last) / 1000); last = now;
  if (!S.play.paused) t += dt * S.play.speed;
  FOE.x = FROM[0] + S.show.targetAt;
  /* one loop: it flies until it reaches the target's body or its full range, tears apart there, then a short rest */
  const B = S.bolt, hits = S.show.target && S.show.targetAt - BODY < RANGE, stop = hits ? Math.max(0, S.show.targetAt - BODY) : RANGE, fly = stop / SPEED, cycle = fly + DIE + REST, k = t % cycle;
  if (k < prevK) { hitAt = null; hitAge = 9; } prevK = k;
  const d = Math.min(k, fly) * SPEED, ranOut = d / RANGE, after = Math.max(0, k - fly) / DIE;
  age = k; death = Math.min(1, Math.max(hits ? 0 : Math.max(0, (ranOut - B.deathFrom) / (1 - B.deathFrom)), after));
  shotAt = k < fly + DIE ? { x: FROM[0] + d + (k > fly ? (k - fly) * SPEED * .15 : 0), y: FROM[1], z: B.height, dx: 1, dy: 0 } : null;
  if (hits && k >= fly && !hitAt) { /* the hit: the target flashes in the bolt's colour, flinches, the screen shakes */
    hitAt = { x: FROM[0] + stop, y: FROM[1] }; hitAge = 0; shake = Math.max(shake, B.shake);
    W.struck(FOE, 1, 0, 1, new THREE.Color(B.lightColour).multiplyScalar(B.hitFlash)); }
  if (!S.play.paused) { hitAge += dt * S.play.speed; shake = Math.max(0, shake - dt * 4 * S.play.speed); }
  const shown = S.show.what !== 'Old Q';
  BOLT_LIGHT.color.set(B.lightColour); BOLT_LIGHT.distance = B.lightReach; BOLT_LIGHT.intensity = shotAt && shown ? B.light * 5000 * (1 - death) : 0;
  if (shotAt) BOLT_LIGHT.position.set(shotAt.x, shotAt.y, shotAt.z);
  HIT_LIGHT.color.set(B.lightColour); HIT_LIGHT.distance = B.lightReach; HIT_LIGHT.intensity = hitAt && shown ? B.hitLight * 5000 * Math.exp(-hitAge * 14) : 0;
  if (hitAt) HIT_LIGHT.position.set(hitAt.x, hitAt.y, B.height);
  if (shotAt && S.show.what !== 'New bolt') W.EF.follow('old', 'eon_sky_shot', { x: shotAt.x, y: shotAt.y + (S.show.what === 'Both' ? 260 : 0), z: shotAt.z, dx: 1, dy: 0, size: 1 });
  W.look.lit = S.picture.litGround;
  bloom.strength = S.glow.strength; bloom.radius = S.glow.spread; bloom.threshold = S.glow.from;
  renderer.toneMapping = LOOKS[S.picture.look]; renderer.toneMappingExposure = S.picture.exposure;
  const pr = renderer.getPixelRatio(), w = cv.clientWidth, h = cv.clientHeight;
  if (composer.renderTarget1.width !== Math.round(w * pr) || composer.renderTarget1.height !== Math.round(h * pr)) { renderer.setSize(w, h, false); composer.setPixelRatio(pr); composer.setSize(w, h); for (const q of [fxT, fxA, fxB]) q.setSize(composer.renderTarget1.width, composer.renderTarget1.height); }
  composer.render(dt);
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);

/* sliders */
const gui = new GUI({ title: 'Effects sandbox' });
const g1 = gui.addFolder('Playing'); g1.add(S.play, 'speed', { 'Real speed': 1, 'Quarter speed': .25 }).name('Speed'); g1.add(S.play, 'paused').name('Paused');
const g2 = gui.addFolder('Glow'); g2.add(S.glow, 'strength', 0, 3, .01).name('Glow strength'); g2.add(S.glow, 'spread', 0, 1, .01).name('Glow spread'); g2.add(S.glow, 'from', 0, 3, .01).name('Glows from brightness');
const g3 = gui.addFolder('Picture'); g3.add(S.picture, 'look', Object.keys(LOOKS)).name('Tone mapping'); g3.add(S.picture, 'exposure', .2, 3, .01).name('Exposure'); g3.add(S.picture, 'litGround').name('Lit ground');
const g0 = gui.addFolder('Show'); g0.add(S.show, 'what', ['New bolt', 'Old Q', 'Both']).name('Show'); g0.add(S.show, 'target').name('Target on the path'); g0.add(S.show, 'targetAt', 200, 1300, 10).name('Target distance');
const b = S.bolt, gS = gui.addFolder('Bolt shape'), gB = gui.addFolder('Bolt inside'), gC = gui.addFolder('Bolt colour'), gD = gui.addFolder('Bolt end');
gS.add(b, 'length', 60, 800, 1).name('Length'); gS.add(b, 'headWidth', 4, 80, .5).name('Head width'); gS.add(b, 'tailWidth', 0, 60, .5).name('Tail width'); gS.add(b, 'capLength', .05, .6, .01).name('Cap length');
gS.add(b, 'taper', .1, 4, .01).name('Taper'); gS.add(b, 'softness', .05, 1, .01).name('Softness'); gS.add(b, 'height', 0, 250, 1).name('Height above ground');
gB.add(b, 'swirlPicture', PICTURES).name('Swirl picture'); gB.add(b, 'streakPicture', PICTURES).name('Streak picture'); gB.add(b, 'swirlSize', 10, 800, 1).name('Swirl size'); gB.add(b, 'swirlSpeed', 0, 6, .01).name('Swirl speed'); gB.add(b, 'swirlStrength', 0, 1.5, .01).name('Swirl strength');
const gT = gui.addFolder('Bolt strands'); gT.add(b, 'strands', 0, 5, 1).name('Strands'); gT.add(b, 'strandWave', 40, 800, 1).name('Twist length'); gT.add(b, 'strandTwist', 0, 15, .1).name('Twist speed');
gT.add(b, 'strandSpread', 0, 1, .01).name('Strand spread'); gT.add(b, 'strandThickness', .03, .6, .01).name('Strand thickness'); gT.add(b, 'strandWobble', 0, 1.5, .01).name('Strand wobble'); gT.add(b, 'strandBreakup', 0, 1, .01).name('Strand breakup'); gT.add(b, 'strandBrightness', 0, 3, .01).name('Strand brightness');
gB.add(b, 'bodyAmount', 0, 2, .01).name('Cloudy body amount'); gB.add(b, 'headGlow', 0, 3, .01).name('Head glow'); gB.add(b, 'coreSize', .05, 1, .01).name('Core size'); gB.add(b, 'coreBrightness', 0, 5, .01).name('Core brightness'); gB.add(b, 'brightness', 0, 8, .01).name('Overall brightness');
gC.addColor(b, 'edgeColour').name('Edge colour'); gC.addColor(b, 'midColour').name('Middle colour'); gC.addColor(b, 'brightColour').name('Bright colour'); gC.addColor(b, 'coreColour').name('Core colour');
gC.add(b, 'banding').name('Banding'); gC.add(b, 'bands', 2, 10, 1).name('Band count');
const gM = gui.addFolder('Bolt morphing'); gM.add(b, 'morph', 0, 1, .01).name('Morph amount'); gM.add(b, 'morphSize', 40, 800, 1).name('Morph size'); gM.add(b, 'morphSpeed', 0, 10, .01).name('Morph speed'); gM.add(b, 'bend', 0, 1, .01).name('Bend');
gS.add(b, 'meetSoftness', 0, 200, 1).name('Soft where it meets things'); gS.add(b, 'blurInside', 0, 30, .1).name('Blur inside the outline');
const gL = gui.addFolder('Light on the world'); gL.addColor(b, 'lightColour').name('Light colour'); gL.add(b, 'light', 0, 20, .1).name('Light strength'); gL.add(b, 'lightReach', 100, 2000, 10).name('Light reach');
gL.add(b, 'groundGlow', 0, 3, .01).name('Ground glow'); gL.add(b, 'groundLength', 50, 1200, 10).name('Ground glow length'); gL.add(b, 'groundWidth', 20, 600, 5).name('Ground glow width');
const gH = gui.addFolder('Hit'); gH.add(b, 'hitLight', 0, 40, .1).name('Hit light'); gH.add(b, 'hitFlash', 0, 4, .01).name('Target flash brightness'); gH.add(b, 'shake', 0, 1, .01).name('Screen shake');
gD.add(b, 'erosion', 0, 1, .01).name('Erosion amount'); gD.add(b, 'deathFrom', 0, .95, .01).name('Tears apart from (part of the way)');
const saveBtn = gui.add({ save: async () => { const r = await fetch('/fx-save?name=' + NAME, { method: 'POST', body: JSON.stringify(S) }).catch(() => null); saveBtn.name(r && r.ok ? 'Saved to fx/q/' + NAME + '.json' : 'Save only works with npm start on your computer'); setTimeout(() => saveBtn.name('Save'), 2500); } }, 'save').name('Save');
window.S = S;
window.freezeAt = v => { t = v; S.play.paused = true; }; // for screenshots: stop the loop at v seconds
