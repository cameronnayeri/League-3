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
let cast = 0, shotAt = null, age = 0, death = 0, hitAt = null, hitAge = 9, shake = 0, prevK = 0;
/* the effects are drawn into their own picture, reading the world's depth so they soften where they meet it, then added on top */
const fxT = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType }), toScreen = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), addOn = new THREE.Scene();
const SCREEN_VS = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';
/* puts the effects on top: premultiplied alpha, so a bolt can be solid (dark gaps, full colour) and glow at once */
const addMat = new THREE.ShaderMaterial({ uniforms: { pic: { value: fxT.texture } }, transparent: true, depthTest: false, depthWrite: false, vertexShader: SCREEN_VS,
  blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
  fragmentShader: 'uniform sampler2D pic; varying vec2 vUv; void main() { gl_FragColor = texture2D(pic, vUv); }' });
addOn.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), addMat));
const black = new THREE.Color();
function drawEffects(r, read, cam) {
  const showNew = S.show.what !== 'Old Q';
  bolt.mesh.visible = !!shotAt && showNew; bolt.glow.visible = !!shotAt && showNew && S.bolt.groundGlow > 0;
  if (bolt.mesh.visible) { bolt.place(S.bolt, shotAt, age, death, cam, t); bolt.ground(S.bolt, shotAt, 1 - death); }
  /* the effects can be drawn at a lower resolution than the game, then stretched back: soft and a little smeared, like painted effects */
  const k = Math.max(.15, Math.min(1, S.bolt.resolution ?? 1)), fw = Math.max(1, Math.round(read.width * k)), fh = Math.max(1, Math.round(read.height * k));
  if (fxT.width !== fw || fxT.height !== fh) fxT.setSize(fw, fh);
  bolt.world(read.depthTexture, fw, fh, cam);
  const c = r.getClearColor(black.clone()), a = r.getClearAlpha(), auto = r.autoClear;
  /* the ground glow first, then the bolt over it, both into the effects picture, then that on top of the game */
  r.setClearColor(0x000000, 0); r.setRenderTarget(fxT); r.clear(); r.autoClear = false; r.render(fxGround, cam); r.render(fx, cam);
  r.setRenderTarget(read); r.render(addOn, toScreen); r.autoClear = auto; r.setClearColor(c, a);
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
  const B = S.bolt, hits = S.show.target && S.show.targetAt - BODY < RANGE, stop = hits ? Math.max(0, S.show.targetAt - BODY) : RANGE, fly = stop / SPEED, dieT = B.ageInPlace ? Math.max(DIE, B.erodeBy) : DIE, cycle = fly + dieT + REST, k = t % cycle;
  if (k < prevK) { hitAt = null; hitAge = 9; cast++; } prevK = k; // each loop is a new cast
  const d = Math.min(k, fly) * SPEED, ranOut = d / RANGE, after = Math.max(0, k - fly) / DIE;
  age = k; death = Math.min(1, Math.max(hits ? 0 : Math.max(0, (ranOut - B.deathFrom) / (1 - B.deathFrom)), after));
  shotAt = k < fly + dieT ? { x: FROM[0] + d + (k > fly && !B.ageInPlace ? (k - fly) * SPEED * .15 : 0), y: FROM[1], z: B.height, dx: 1, dy: 0, travelled: d, after: Math.max(0, k - fly), cast } : null; // aged in place: it stops where it lands and the trail finishes ageing there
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
const g0 = gui.addFolder('Show'); g0.add(S.show, 'what', ['New bolt', 'Old Q', 'Both']).name('Show'); g0.add(S.show, 'target').name('Target on the path'); g0.add(S.show, 'targetAt', 200, 1300, 10).name('Target distance');
const b = S.bolt, gT = gui.addFolder('Bolt strands'), gHS = gui.addFolder('Head shape'), gS = gui.addFolder('Bolt shape'), gI = gui.addFolder('Bolt inside'), gC = gui.addFolder('Bolt colour'), gE = gui.addFolder('Bolt head');
gS.add(b, 'length', 60, 900, 1).name('Length'); gS.add(b, 'headWidth', 4, 120, .5).name('Head width'); gS.add(b, 'tailWidth', 0, 120, .5).name('Tail width'); gS.add(b, 'capLength', .05, .6, .01).name('Cap length');
gS.add(b, 'taper', .1, 4, .01).name('Taper'); gS.add(b, 'softness', .05, 1, .01).name('Edge fade'); gS.add(b, 'resolution', .15, 1, .01).name('Effect resolution (lower is softer)'); gS.add(b, 'height', 0, 250, 1).name('Height above ground'); gS.add(b, 'meetSoftness', 0, 200, 1).name('Soft where it meets things');
gS.add(b, 'growTime', 0, .2, .005).name('Grows to full length in (seconds)'); gS.add(b, 'oval', 0, 1, .01).name('Oval shape (one football)'); gS.add(b, 'ovalMiddle', .2, .9, .01).name('Oval widest at'); gS.add(b, 'ovalPoint', .2, 2, .01).name('Oval roundness (low is pointier)'); gS.add(b, 'morph', 0, 1, .01).name('Outline morph'); gS.add(b, 'morphSize', 40, 800, 1).name('Outline morph size'); gS.add(b, 'morphSpeed', 0, 10, .01).name('Outline morph speed');
gI.add(b, 'stripPicture', PICTURES).name('Strip picture'); gI.add(b, 'stripLength', 50, 2000, 1).name('Strip length');
gI.add(b, 'slideA', -1, 2, .01).name('Slide A (part of flight speed)'); gI.add(b, 'slideB', -1, 2, .01).name('Slide B (part of flight speed)'); gI.add(b, 'wobble', 0, .5, .005).name('Wobble');
gI.add(b, 'fixedWidth').name('Texture at a fixed width (outline only masks)'); gI.add(b, 'textureWidth', 20, 400, 1).name('Texture width');
gI.add(b, 'ageInPlace').name('Ages in place (erosion and wobble by age)'); gI.add(b, 'erodeBy', .05, 1, .01).name('Fully worn away at age (seconds)'); gI.add(b, 'ageWobble', 0, 6, .05).name('Wobble grows with age');
gI.add(b, 'highlightFromHeight').name('Highlights from the top of the height'); gI.add(b, 'randomStart').name('Each cast starts somewhere else on the picture');
gI.add(b, 'cut', 0, 1, .01).name('Cut'); gI.add(b, 'edgeSoftness', .005, .5, .005).name('Edge softness'); gI.add(b, 'solidity', 0, 1, .01).name('Solidity'); gI.add(b, 'backing', 0, 1, .01).name('Backing');
gI.add({ reload: () => bolt.reload() }, 'reload').name('Reload textures');
gC.addColor(b, 'darkColour').name('Dark colour'); gC.addColor(b, 'tailColour').name('Tail colour'); gC.addColor(b, 'bodyColour').name('Body colour'); gC.addColor(b, 'headColour').name('Head colour'); gC.addColor(b, 'brightColour').name('Bright stroke colour'); gC.add(b, 'hiCut', 0, 1, .01).name('Bright strokes cut'); gC.add(b, 'hiAmount', 0, 1, .01).name('Bright strokes amount');
gE.add(b, 'headSolidity', 0, 1, .01).name('Head solidity'); gE.add(b, 'headSharpness', .2, 8, .01).name('Head sharpness'); gE.add(b, 'hotSpot', 0, 8, .01).name('Hot spot');
const gL = gui.addFolder('Light on the world'); gL.addColor(b, 'lightColour').name('Light colour'); gL.add(b, 'light', 0, 20, .1).name('Light strength'); gL.add(b, 'lightReach', 100, 2000, 10).name('Light reach');
gL.add(b, 'groundGlow', 0, 3, .01).name('Ground glow'); gL.add(b, 'groundLength', 50, 1200, 10).name('Ground glow length'); gL.add(b, 'groundWidth', 20, 600, 5).name('Ground glow width');
const gH = gui.addFolder('Hit'); gH.add(b, 'hitLight', 0, 40, .1).name('Hit light'); gH.add(b, 'hitFlash', 0, 4, .01).name('Target flash brightness'); gH.add(b, 'shake', 0, 1, .01).name('Screen shake');
const gD = gui.addFolder('Bolt end'); gD.add(b, 'deathFrom', 0, .95, .01).name('Tears apart from (part of the way)');
gT.add(b, 'strands').name('Strands instead of the picture');
const spacing = gT.add(b, 'strandSpacing', 20, 400, 1).name('Spacing');
gT.add(b, 'strandsVisible', 1, 6, .1).name('Strands visible').onChange(v => { b.strandSpacing = Math.round((b.strandLengthMin + b.strandLengthMax) / 2 / v); spacing.updateDisplay(); });
gT.add(b, 'strandLengthMin', 20, 600, 1).name('Length, shortest'); gT.add(b, 'strandLengthMax', 20, 600, 1).name('Length, longest');
gT.add(b, 'sweepMin', 0, 720, 1).name('Turn, least (degrees)'); gT.add(b, 'sweepMax', 0, 720, 1).name('Turn, most (degrees)');
gT.add(b, 'radiusMin', 0, 80, .5).name('Distance from the line, least'); gT.add(b, 'radiusMax', 0, 80, .5).name('Distance from the line, most');
gT.add(b, 'thicknessMin', 2, 80, .5).name('Thickness, least'); gT.add(b, 'thicknessMax', 2, 80, .5).name('Thickness, most');
gT.add(b, 'crossBright', 0, 3, .01).name('Brighter where they cross'); gT.add(b, 'strandSeed', 1, 100, 1).name('Seed');
gT.add(b, 'strandWidth', .3, 3, .01).name('Strand width (times)'); gT.add(b, 'strandOpacity', 0, 1, .01).name('Strand opacity'); gT.add(b, 'strandFeather', 0, .5, .005).name('Strand edge feathering');
gT.add(b, 'brightVary', 0, 1, .01).name('Brightness changes along each strand'); gT.add(b, 'highlightBreaks', 0, 1, .01).name('Highlights come and go'); gT.add(b, 'erodeAmount', 0, 1.5, .01).name('How hard age wears them away');
gT.add(b, 'diffuseAmount', 0, 1, .01).name('Soft layer under the strands, strength'); gT.add(b, 'diffuseWidth', 1, 4, .05).name('Soft layer width (times the strand)');
gHS.add(b, 'headLength', .3, 1.5, .01).name('Head length (times, front stays put)'); gHS.add(b, 'headSquash', .4, 1.5, .01).name('Head thickness (times)'); gHS.add(b, 'headPoint', 0, 2, .01).name('Pointed, leaning front'); gHS.add(b, 'headFeather', 0, 2, .01).name('Back fades into the strands');
gHS.add(b, 'headInto', 0, 1, .01).name('Strands show through the back'); gHS.add(b, 'headWarp', 0, 1, .01).name('Outline wobble'); gHS.add(b, 'hotTight', .5, 4, .01).name('Brightest spot smaller');
gC.add(b, 'coreColour').name('Core colour (empty: head colour)'); gC.addColor(b, 'transitionColour').name('Colour between head and body'); gC.add(b, 'transitionAmount', 0, 1, .01).name('Between colour amount'); gC.add(b, 'tailFade', 0, 1, .01).name('Tail more see-through'); gC.add(b, 'bridge', 0, 1, .01).name('Glowing link from strands into the head');
const SAVE_AS = /^q_/.test(NAME) ? 'sandbox' : NAME; // locked versions (q_...) are never written over: Save puts the sliders in sandbox.json instead
const saveBtn = gui.add({ save: async () => { const r = await fetch('/fx-save?name=' + SAVE_AS, { method: 'POST', body: JSON.stringify(S) }).catch(() => null); saveBtn.name(r && r.ok ? 'Saved to fx/q/' + SAVE_AS + '.json' : 'Save only works with npm start on your computer'); setTimeout(() => saveBtn.name('Save'), 2500); } }, 'save').name('Save');
window.S = S;
window.freezeAt = v => { if (v < t) { cast = 0; prevK = 0; hitAt = null; hitAge = 9; shake = 0; } t = v; S.play.paused = true; }; // for screenshots: stop the loop at v seconds. Going back in time starts clean on the first cast, so every version gets the same seed
