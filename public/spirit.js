/* A spirit weapon: a thing in somebody's hand that is only light, like Rook's second revolver. Any item in holds.js gets it with spirit: 1.
   See-through blue with a bright rim, slow bands of light running along it, and a soft glow around its shape. No ink line.
     haunt(THREE, thing)              once, when the item is loaded: turns its meshes into three each (its shape, the body, the glow)
     Spirit.LOOK                      the numbers and colors, as sliders under Rook's spirit gun in Effects (fx/crow-r.js)
   The shape goes first and is not seen: it only keeps the far side of the gun from showing through the near side.
   Look from: the translucent royal arms of Final Fantasy 15 (pale, bright edges, clear middle) and painted ghost revolvers with a glowing outline */
export const LOOK = {
  uT: { value: 0 }, // the game's clock
  uSolid: { value: .38 }, // how much of the middle covers what is behind it
  uGlow: { value: 1 }, // the light around it
  uWide: { value: 2.6 }, // how far that reaches, in the units of the model
  uDeep: { value: [.12, .45, 1] },
  uRim: { value: [.62, .93, 1] }
};
const HEAD = 'uniform float uT, uSolid, uGlow, uWide, uSee;\nuniform vec3 uDeep, uRim;\nvarying vec3 vN, vP, vAt;\n';
const VS = out => HEAD + `attribute vec3 round;\n${out ? '' : 'varying vec2 vUv;\n'}void main() {
  vec3 at = position${out ? ' + round * uWide' : ''}; vec4 p = modelViewMatrix * vec4(at, 1.);
  vN = normalMatrix * ${out ? 'round' : 'normal'}; vP = p.xyz; vAt = position; ${out ? '' : 'vUv = uv; '}gl_Position = projectionMatrix * p; }`;
const BODY = HEAD + `uniform sampler2D map;\nvarying vec2 vUv;
void main() {
  float face = abs(dot(normalize(vN), normalize(vP))), rim = pow(1. - face, 1.6);
  float paint = dot(texture2D(map, vUv).rgb, vec3(.3, .6, .1)); // the painted parts, so the cylinder and the grip can still be told apart
  float band = pow(.5 + .5 * sin(vAt.z * .32 - uT * 4.2 + sin(vAt.y * .5 + uT * 1.3) * .8), 6.);
  float lit = clamp(rim + paint * .45 + band * .4, 0., 1.);
  gl_FragColor = vec4(mix(uDeep, uRim, lit) + vec3(.35, .3, .2) * smoothstep(.75, 1., lit), clamp(uSolid + lit * .55, 0., 1.) * uSee);
}`;
/* the glow is the far side of a wider shape, so it never lies over the gun itself. Strong next to it, nothing at its own edge */
const GLOW = HEAD + `void main() {
  float face = abs(dot(normalize(vN), normalize(vP)));
  gl_FragColor = vec4(mix(uDeep, uRim, face * .35) * pow(face, 1.5) * (.9 + .1 * sin(uT * 5.)) * uGlow * uSee, 1.);
}`;

/* each copy of the model has its own, for uSee: how much of it shows while its owner fades */
export function light(THREE, kind, map) {
  const out = kind === 'glow';
  return new THREE.ShaderMaterial({
    name: out ? 'Spirit glow' : 'Spirit', vertexShader: VS(out), fragmentShader: out ? GLOW : BODY,
    uniforms: { ...LOOK, uSee: { value: 1 }, ...(out ? {} : { map: { value: map } }) },
    transparent: true, depthWrite: false, side: out ? THREE.BackSide : THREE.DoubleSide, forceSinglePass: true,
    ...(out ? { blending: THREE.AdditiveBlending } : {})
  });
}

/* corners in the same spot get one direction between them, or the wider shape would come apart at every edge */
function rounded(THREE, g) {
  const p = g.attributes.position, n = g.attributes.normal, sum = new Map(), out = new Float32Array(p.count * 3);
  const key = i => [p.getX(i), p.getY(i), p.getZ(i)].map(v => Math.round(v * 100)).join();
  for (let i = 0; i < p.count; i++) {
    const k = key(i), s = sum.get(k) || sum.set(k, new THREE.Vector3()).get(k);
    s.x += n.getX(i); s.y += n.getY(i); s.z += n.getZ(i);
  }
  for (const s of sum.values()) s.normalize();
  for (let i = 0; i < p.count; i++) sum.get(key(i)).toArray(out, i * 3);
  return new THREE.BufferAttribute(out, 3);
}

export function haunt(THREE, thing) {
  const all = [];
  thing.traverse(o => o.isMesh && all.push(o));
  for (const o of all) {
    o.geometry.setAttribute('round', rounded(THREE, o.geometry));
    const map = o.material.map;
    for (const [kind, order] of [['shape', 5.4], ['body', 5.5], ['glow', 5.6]]) {
      const me = kind === 'body' ? o : new THREE.Mesh(o.geometry.clone(), null); // gfx.js remembers a material for each shape
      me.material = new THREE.MeshBasicMaterial({ map });
      me.material.userData.spirit = me.userData.spirit = kind;
      me.renderOrder = order;
      if (me !== o) { me.name = o.name + ' ' + kind; me.position.copy(o.position); me.quaternion.copy(o.quaternion); me.scale.copy(o.scale); o.parent.add(me); }
    }
  }
  return thing;
}
