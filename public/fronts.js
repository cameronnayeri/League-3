/* What a wet street mirrors: photos of whatever stands along it, taken once from the finished map. Used by ground.js, for any surface that says fronts: true.
   It knows nothing about streets or houses. It cuts the map into rows, stands in each one and takes a flat picture of everything ahead, with how far away it is.
   So it works for any map, also one that is changed while the page is open.

   Ahead is +y, away from the player: our camera always looks that way, so that is all a mirror on the ground can show.
   Nothing is photographed while no surface asks for it. Then it takes one row a picture, a part of a second in all, and never again until the map changes.

   In a surface's shader:  Front f = front(vec3 from, vec3 n, float tall, float soft);
     f.base   the walls, for s.base: the mood of the city colours them        f.glow  lit windows and signs, for s.glow: night leaves them alone
     f.sky    how much of the sky is seen there, 0 to 1. Its colour is up to you: skyColor() is the haze of the mood
     n        which way the surface faces there, from surfaceNormal(): this is what bends the picture
     tall     how many units of house, from the street up, fit in the strip. 150 is mostly shop windows, 400 a skyline
     soft     blur, 0 sharp, 3 very soft
   It is designed, not true: our camera looks down so steeply that a real mirror would show little but sky. The picture stands upside down along the strip's far edge,
   what is where along the street is true, and it slides a little as the camera moves. */
const TALL = 512, TEXEL = 4, STEP = 200, FAR = 1500, MOST = 4096, H = TALL / TEXEL; // units photographed upward, units in a pixel, between rows, looked ahead, largest picture

export const FRONTS = `uniform sampler2D frColor, frFar; uniform vec4 frBox, frRows; // box: x0, y0, width, a row. rows: how many, how tall, how far, ready
struct Front { vec3 base; vec3 glow; float sky; };
vec2 frSpot(float x, float z, float row, float edge) { return vec2((x - frBox.x) / frBox.z, (row + clamp(z / frRows.y, edge, 1.0 - edge)) / frRows.x); }
vec3 skyColor() { return mOn > 0.5 ? mFog : vec3(0.05, 0.06, 0.1); }
Front front(vec3 from, vec3 n, float tall, float soft) {
  if (frRows.w < 0.5) return Front(vec3(0.0), vec3(0.0), 1.0); // no photos yet
  vec2 side = vec2(-strip.dir.y, strip.dir.x), mid = from.xy - strip.dir * (vSpot.x - strip.len * 0.5) - side * vSpot.y; float deep = abs(strip.dir.y) * strip.len + abs(side.y) * strip.wide; // deep: from its near edge to its far edge
  vec3 flat0 = bounce(from, vec3(0.0, 0.0, 1.0)), r = bounce(from, n); vec2 still = flat0.xz / max(flat0.y, 0.2), go = r.xz / max(r.y, 0.2);
  vec2 at = vec2(from.x + go.x * 200.0, (mid.y + deep * 0.5 - from.y) / deep * tall * sqrt(still.y / 1.5) + (go.y - still.y) * 200.0);
  /* the row that starts where the strip lies at that place along the street. If that is inside a house, or looks at what is behind the strip, the next one */
  float y = mid.y + strip.dir.y * clamp((at.x - mid.x) * strip.dir.x / (strip.dir.x * strip.dir.x + 0.1), -0.5 * strip.len, 0.5 * strip.len), row = clamp(floor((y - frBox.y) / frBox.w), 0.0, frRows.x - 1.0);
  vec2 seen = textureLod(frFar, frSpot(at.x, 30.0, row, 0.03), 0.0).rg; if (seen.g < 0.5 || seen.r * frRows.z < y - frBox.y - row * frBox.w) row = min(row + 1.0, frRows.x - 1.0);
  vec4 c = textureLod(frColor, frSpot(at.x, at.y, row, exp2(soft) * 0.5 * ${(TEXEL / TALL).toFixed(6)}), soft); vec3 k = c.rgb * c.rgb; float lit = clamp(c.a * 2.0 - 1.0, 0.0, 1.0);
  return Front(k * (1.0 - lit), k * lit * (mOn > 0.5 ? mLamp : 1.0), 1.0 - min(1.0, c.a * 2.0)); }
`;

const VERT = 'varying vec2 vU; varying vec3 vC; varying float vFar; void main() { vU = uv; vC = color; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); vFar = gl_Position.z * 0.5 + 0.5; }';

export function create(R) {
  const THREE = R.three, uniforms = { frColor: { value: null }, frFar: { value: null }, frBox: { value: new THREE.Vector4(0, 0, 1, 1) }, frRows: { value: new THREE.Vector4(1, TALL, FAR, 0) } };
  let map = null, users = 0, scene = null, next = 0, rows = 0, color = null, far = null, looks = new Map(), farMat = null, white = null, took = 0, go = null;
  const cam = new THREE.OrthographicCamera(-1, 1, TALL, 0, 0, FAR); cam.up.set(0, 0, 1);

  const look = m => { const k = (m.map ? m.map.uuid : '') + !!m.userData.glow; let q = looks.get(k); // a is 0 for sky, a half for a wall, 1 for a light. Colours are kept as their square root, so the dark ones survive 8 bits
    if (!q) looks.set(k, q = new THREE.ShaderMaterial({ vertexColors: true, side: THREE.DoubleSide, uniforms: { map: { value: m.map || white } }, vertexShader: VERT, fragmentShader: `uniform sampler2D map; varying vec2 vU; varying vec3 vC; void main() { gl_FragColor = vec4(sqrt(texture2D(map, vU).rgb * vC), ${m.userData.glow ? '1.0' : '0.5'}); }` })); return q; };
  function begin() { free(); if (!map || !users) return;
    const { parts, box } = map, pad = 200, x0 = box.x0 - pad, wide = box.x1 - box.x0 + 2 * pad, deep = box.y1 - box.y0 + 2 * pad, most = Math.min(MOST, R.renderer.capabilities.maxTextureSize), W = Math.min(most, Math.ceil(wide / TEXEL)); rows = Math.max(1, Math.min(Math.floor(most / H), Math.ceil(deep / STEP)));
    uniforms.frBox.value.set(x0, box.y0 - pad, wide, deep / rows); uniforms.frRows.value.set(rows, TALL, FAR, 0);
    white = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); white.needsUpdate = true; farMat = new THREE.ShaderMaterial({ vertexColors: true, side: THREE.DoubleSide, vertexShader: VERT, fragmentShader: 'varying float vFar; void main() { gl_FragColor = vec4(vFar, gl_FrontFacing ? 1.0 : 0.0, 0.0, 1.0); }' });
    color = new THREE.WebGLRenderTarget(W, rows * H, { minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true }); far = new THREE.WebGLRenderTarget(W >> 2, rows * (H >> 2), { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    uniforms.frColor.value = color.texture; uniforms.frFar.value = far.texture;
    scene = new THREE.Scene(); for (const p of parts) p.template.traverse(o => { if (o.isMesh && o.material.isMeshBasicMaterial && !o.material.transparent) { const q = new THREE.Mesh(o.geometry, look(o.material)); scene.add(q); } }); // the same shapes the game draws. Pools of light, smoke and smog have no place in a mirror
    scene.updateMatrixWorld(); scene.matrixWorldAutoUpdate = false; next = took = 0; go = null;
    const mine = scene, extra = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), farMat), was = R.renderer.getRenderTarget(); scene.add(extra); R.renderer.setRenderTarget(color); R.renderer.compileAsync(scene, cam).then(() => { go = mine; }); R.renderer.setRenderTarget(was); scene.remove(extra); } // the shaders get ready in the background, the photos wait for them
  function free() { for (const t of [color, far]) if (t) t.dispose(); for (const m of [...looks.values(), farMat, white]) if (m) m.dispose(); looks = new Map(); scene = color = far = farMat = white = null; uniforms.frColor.value = uniforms.frFar.value = null; uniforms.frRows.value.w = 0; }
  const OLD = new THREE.Color(), CLEAR = new THREE.Color();
  function shoot(k) { const t0 = performance.now(), r = R.renderer, b = uniforms.frBox.value, a0 = r.getClearAlpha(), was = r.getRenderTarget(); r.getClearColor(OLD);
    cam.left = -b.z / 2; cam.right = b.z / 2; cam.position.set(b.x + b.z / 2, b.y + k * b.w, 0); cam.lookAt(cam.position.x, cam.position.y + 1, 0); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const into = (t, h, mat, c, a) => { scene.overrideMaterial = mat; t.viewport.set(0, k * h, t.width, h); t.scissor.set(0, k * h, t.width, h); t.scissorTest = true; r.setClearColor(CLEAR.set(c), a); r.setRenderTarget(t); r.render(scene, cam); };
    color.texture.generateMipmaps = k === rows - 1; into(color, H, null, 0x000000, 0); into(far, H >> 2, farMat, 0xffffff, 1); // the blurred sizes are made once, after the last row
    r.setRenderTarget(was); r.setClearColor(OLD, a0); took += performance.now() - t0; }

  return { uniforms, get ready() { return uniforms.frRows.value.w > 0; }, get info() { return { rows, width: color ? color.width : 0, height: color ? color.height : 0, ms: took }; },
    /* the map as it is drawn: its models and its box { x0, y0, x1, y1 }. Call it again when it changes, before the old models are dropped or right after */
    map(parts, box) { map = { parts, box }; begin(); },
    use() { if (!users++) begin(); }, leave() { if (!--users) free(); },
    frame() { if (!scene || go !== scene) return; shoot(next++); if (next === rows) { scene = null; uniforms.frRows.value.w = 1; } } }; }
