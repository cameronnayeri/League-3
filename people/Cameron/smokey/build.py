"""Makes public/assets/smokey.glb: Cameron's Tripo model with a springy fro, a cigarette and a jerry can in his hand, and every move.
Run: python3 props.py && python3 build.py     Needs: pip install bpy numpy scipy
The raw files stay in people/Cameron/art/smokey/, off GitHub (Mixamo does not allow handing its files out):
  smokey.fbx  his Tripo export with its own clips      Smoking.fbx, Shooting_Gun.fbx, Happy_Idle.fbx  from Mixamo
tune.json holds the numbers: shape, where the props sit, which part of each clip is used, and the hand made moves (see tools/blender/moves.py)."""
import bpy, json, math, os, sys
import numpy as np
from mathutils import Vector, Matrix
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, '..', '..', '..'); ART = os.path.join(HERE, '..', 'art', 'smokey'); ASSETS = os.path.join(ROOT, 'public', 'assets')
sys.path[:0] = [os.path.join(ROOT, 'tools', 'blender'), HERE]
import moves, trim
T = json.load(open(os.path.join(HERE, 'tune.json'))); RAW = '--raw' in sys.argv   # --raw keeps every clip whole, to look at them
NAMES = {'hips': 'hips', 'spine': 'spine', 'spine1': 'spine1', 'spine2': 'chest', 'neck': 'neck', 'head': 'head', 'shoulder': 'shoulder', 'arm': 'arm', 'forearm': 'fore', 'hand': 'hand', 'upleg': 'leg', 'leg': 'shin', 'foot': 'foot', 'toebase': 'toe'}
def ours(n):
  k = n.split(':')[-1]; low = k.lower()
  for side, s in (('left', 'L'), ('right', 'R')):
    if low.startswith(side) and low[len(side):] in NAMES: return NAMES[low[len(side):]] + s
  return NAMES.get(low, k)
def load(path):
  old, acts = set(bpy.data.objects), set(bpy.data.actions); bpy.ops.wm.fbx_import(filepath=path) if path.endswith('fbx') else bpy.ops.import_scene.gltf(filepath=path)
  new = [o for o in bpy.data.objects if o not in old]; clips = [a for a in bpy.data.actions if a not in acts]
  for act in clips:
    for bag in [b for l in act.layers for st in l.strips for b in st.channelbags]:
      for c in [c for c in bag.fcurves if not c.data_path.startswith('pose.bones')]: bag.fcurves.remove(c)
  for o in new:
    if o.type == 'ARMATURE':
      names = {b.name: ours(b.name) for b in o.data.bones}
      for b in o.data.bones: b.name = names[b.name]
      for act in clips:  # Blender only renames the curves of the clip that is playing
        for c in moves.curves(act):
          q = c.data_path.split('"')
          if len(q) == 3 and q[1] in names: c.data_path = '"'.join([q[0], names[q[1]], q[2]])
  return new, clips

bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.render.fps = 24
new, own = load(os.path.join(ART, 'smokey.fbx')); rig = next(o for o in new if o.type == 'ARMATURE'); body = next(o for o in new if o.type == 'MESH'); body.name = 'smokey'
unturn = lambda o: o.matrix_world.to_3x3().normalized()
def watch(src, act, fps):
  """Every pose of a clip as plain turns of each bone, the way the model stands. Files disagree about which way is up, this evens that out."""
  ad = src.animation_data_create(); ad.action = act; ad.action_slot = act.slots[0]
  for t in list(ad.nla_tracks): ad.nla_tracks.remove(t)
  C = unturn(rig).transposed() @ unturn(src); s, e = [round(x) for x in act.frame_range]; out = []
  for f in range(s, e + 1): sc.frame_set(f); out.append(({b.name: (C @ b.matrix.to_3x3().normalized()).to_quaternion() for b in src.pose.bones}, C @ src.pose.bones['hips'].matrix.translation))
  src.animation_data.action = None; return {'fps': fps, 'poses': out}
clips = {a.name.rsplit('.', 1)[0]: watch(rig, a, 24) for a in own}
for f in ('Smoking', 'Shooting_Gun', 'Happy_Idle'):
  got, acts = load(os.path.join(ART, f + '.fbx')); clips[f] = watch(next(o for o in got if o.type == 'ARMATURE'), acts[0], 30)
  for o in got: bpy.data.objects.remove(o, do_unlink=True)
for b in rig.pose.bones: b.matrix_basis.identity()
bpy.context.view_layer.update(); rest0 = rig.data.bones['hips'].matrix_local.translation.copy()
def rekey(name, c, legs):
  act = bpy.data.actions.new(name); ad = rig.animation_data_create(); ad.action = act; order = [b for b in rig.data.bones]; R = {b.name: b.matrix_local.to_3x3().normalized() for b in order}; last = {}
  for f, (Q, hip) in enumerate(c['poses']):
    now = {}
    for b in order:
      n = b.name; par, rp = (now[b.parent.name], R[b.parent.name]) if b.parent else (Matrix.Identity(3), Matrix.Identity(3)); loc = rp.transposed() @ R[n]; now[n] = Q[n].to_matrix() if n in Q else par @ loc
      if n not in Q: continue
      q = (loc.transposed() @ par.transposed() @ now[n]).to_quaternion()
      if n in last and last[n].dot(q) < 0: q.negate()
      last[n] = q; pb = rig.pose.bones[n]; pb.rotation_mode = 'QUATERNION'; pb.rotation_quaternion = q; pb.keyframe_insert('rotation_quaternion', frame=f)
      if n == 'hips': pb.location = R[n].transposed() @ ((hip - rest0) * legs); pb.keyframe_insert('location', frame=f)
  rig.animation_data.action = None
  for b in rig.pose.bones: b.matrix_basis.identity()
  return act

R0 = {b.name: b.matrix_local.to_3x3().normalized() for b in rig.data.bones}; swap = lambda n: n[:-1] + {'L': 'R', 'R': 'L'}[n[-1]] if n[-1] in 'LR' and n[:-1] in NAMES.values() else n.replace('Left', '<').replace('Right', 'Left').replace('<', 'Right')
def change(poses, c):
  """mirror: the other hand does it. turn: face another way, in degrees"""
  M = Matrix.Diagonal((-1, 1, 1)); Z = Matrix.Rotation(math.radians(c.get('turn', 0)), 3, 'Z'); out = []
  for Q, hip in poses:
    D = {n: q.to_matrix() @ R0[n].transposed() for n, q in Q.items()}
    if c.get('mirror'): D = {swap(n): M @ d @ M for n, d in D.items()}; hip = M @ hip
    out.append(({n: (Z @ D[n] @ R0[n]).to_quaternion() for n in Q}, Z @ (hip - rest0) + rest0))
  return out

# ---------- the fro: five soft bones under the head. public/fro.js makes them swing ----------
me = body.data; W = body.matrix_world; P = np.array([(W @ v.co)[:] for v in me.vertices]); img = next(i for i in bpy.data.images if i.size[0]); w, h = img.size; px = np.array(img.pixels[:]).reshape(h, w, 4)[..., :3]; uv = np.array([l.uv[:] for l in me.uv_layers[0].data]); hair, skin = set(), set()
for p in me.polygons:
  vs = list(p.vertices); c = P[vs].mean(0)
  if c[2] < .79 or P[vs, 2].min() < .775 or abs(c[0]) > .2: continue
  u = uv[list(p.loop_indices)]; s = np.median([px[int(q[1] % 1 * (h - 1)), int(q[0] % 1 * (w - 1))] for a in (.15, .33, .5, .7) for b in (.15, .33, .5, .7) if a + b <= .95 for q in [u[0] * (1 - a - b) + u[1] * a + u[2] * b]], 0); (skin if s[0] / (s[1] + 1e-4) > 1.33 else hair).update(vs)   # skin is redder than hair
free = [v for v in hair - skin if P[v, 2] > .795]; edge = np.array([P[v] for v in skin]); LOBES = {'froTop': (0, .005, .955), 'froBack': (0, .075, .885), 'froFront': (0, -.07, .925), 'froL': (.08, 0, .885), 'froR': (-.08, 0, .885)}; L = np.array(list(LOBES.values())); mid = Vector((0, 0, .885))
bpy.context.view_layer.objects.active = rig; bpy.ops.object.mode_set(mode='EDIT'); inv = rig.matrix_world.inverted()
for n, p in LOBES.items(): b = rig.data.edit_bones.new(n); b.head = inv @ Vector(p); b.tail = inv @ (Vector(p) + (Vector(p) - mid).normalized() * .035); b.parent = rig.data.edit_bones['head']
bpy.ops.object.mode_set(mode='OBJECT'); G = {n: body.vertex_groups.new(name=n) for n in LOBES}; gi = {g.index: g.name for g in body.vertex_groups}
for v in free:
  k = np.clip((np.linalg.norm(edge - P[v], axis=1).min() - .008) / .075, 0, 1); k = .92 * k * k * (3 - 2 * k) * (.35 + .65 * np.clip((P[v, 2] - .805) / .05, 0, 1))
  if k < .02: continue
  g = np.exp(-((L - P[v]) ** 2).sum(1) / (2 * .055 ** 2)); top = np.argsort(-g)[:3]; g = g[top] / g[top].sum(); old = sorted([(e.group, e.weight) for e in me.vertices[v].groups if gi[e.group] not in LOBES], key=lambda e: -e[1])
  for q, (i, _) in enumerate(old): body.vertex_groups[i].add([v], 1 - k, 'REPLACE') if not q else body.vertex_groups[i].remove([v])
  for i, x in zip(top, g): G[list(LOBES)[i]].add([v], float(k * x), 'REPLACE')

# ---------- proportions like Eon's and Clobber's, then game size ----------
moves.shape(rig, body, T['shape']); bpy.context.view_layer.update()
def bounds(): q = [body.matrix_world @ v.co for v in body.data.vertices]; return [min(p[i] for p in q) for i in range(3)], [max(p[i] for p in q) for i in range(3)]
lo, hi = bounds(); k = T['height'] / (hi[2] - lo[2]); rig.scale = [s * k for s in rig.scale]; bpy.context.view_layer.update(); lo, hi = bounds()
rig.location[0] -= (lo[0] + hi[0]) / 2; rig.location[1] -= (lo[1] + hi[1]) / 2; rig.location[2] -= lo[2]; bpy.context.view_layer.update()

# ---------- what he holds. Each prop has its own bone in the hand, and a move can hide it by shrinking that bone ----------
parts = []
for name, p in T['props'].items():
  if 'fingers' in p:  # across two fingers, filter toward the palm
    J = lambda n: rig.matrix_world @ rig.data.bones[n].head_local; a, b = [J(n) for n in p['fingers']]; down = (J('RightHandMiddle3') - J('RightHandMiddle1')).normalized(); wide = J('RightHandIndex1') - J('RightHandPinky1'); out = down.cross(wide).normalized(); out = -out if out.x > 0 else out; z = out.cross(down).normalized(); F = Matrix((out, z.cross(out), z)).transposed().to_4x4(); F.translation = (a + b) / 2; at_ = F
  elif 'mouth' in p: at_ = Matrix.Translation(rig.matrix_world @ rig.data.bones['head'].head_local + Vector(p['mouth']) * T['shape']['head'] * rig.matrix_world.to_scale().x)  # measured from the head joint in the model's own units
  else: at_ = None
  hand = rig.matrix_world @ rig.data.bones[p['bone']].matrix_local; R = hand.to_3x3().normalized().to_4x4(); R.translation = hand.translation; R = (at_ or R) @ Matrix.Translation(p['at']) @ Matrix.Rotation(math.radians(p['rot'][2]), 4, 'Z') @ Matrix.Rotation(math.radians(p['rot'][1]), 4, 'Y') @ Matrix.Rotation(math.radians(p['rot'][0]), 4, 'X')
  got, _ = load(os.path.join(ASSETS, p['file'])); o = next(x for x in got if x.type == 'MESH'); o.data.transform(R @ Matrix.Scale(p['size'], 4) @ Matrix.Translation(p.get('hold', [0, 0, 0])) @ o.matrix_world)
  o.parent = None; o.matrix_world = Matrix(); moves.add_bones(rig, [(name, p['bone'], R.translation)] + ([(name + 'tip', name, R @ Vector(p['tip']))] if 'tip' in p else [])); o.vertex_groups.new(name=name).add(list(range(len(o.data.vertices))), 1, 'REPLACE'); o.data.uv_layers[0].name = body.data.uv_layers[0].name; parts.append(o)
moves.join(body, parts)

# ---------- moves ----------
sc.render.fps = 24  # opening a file can change it
ad = rig.animation_data_create(); ad.action = None
made = {n: moves.make(rig, n, m, 30) for n, m in T['moves'].items()}
use = {n: (v, None) for n, v in clips.items()} if RAW else {n: (clips[c['from']], c) for n, c in T['clips'].items()}
for n, (v, c) in use.items():
  c = c or {}; a0, a1 = c.get('cut', [0, 1e9]); P0 = v['poses'][int(a0 * v['fps']):int(a1 * v['fps']) + 2]; a = rekey('use_' + n, {'poses': change(P0, c)}, T['shape'].get('legs', 1))
  if c.get('fix'): moves.fix(rig, a, c['fix'])
  tr = ad.nla_tracks.new(); tr.name = n; tr.strips.new(n, 0, a)
for n, a in made.items(): tr = ad.nla_tracks.new(); tr.name = n; tr.strips.new(n, 0, a)
ad.action = None
if max(img.size) > T['tex']: img.scale(T['tex'], T['tex'])
q = np.array(img.pixels[:]).reshape(-1, 4); c = q[:, :3] ** T['lift']; g = c.mean(1, keepdims=True); q[:, :3] = np.clip(g + (c - g) * T['colour'], 0, 1); img.pixels[:] = q.ravel(); img.pack()   # a bit lighter, so he does not sink into the dark street
out = os.path.join(ASSETS if not RAW else '/tmp', 'smokey.glb'); bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', export_animations=True, export_nla_strips=True, export_apply=True, export_yup=True, export_image_format='AUTO')
# clips were recorded at 24 or 30 pictures a second but leave here as 24, so trim.py also puts their speed right
info = trim.run(out, {n: {**(c or {}), 'fps': v['fps'], 'cut': [0, 99]} for n, (v, c) in use.items()}, {n: {'fps': 30} for n in made}, T)
if not RAW: json.dump({'name': 'smokey', 'file': 'smokey.glb', 'tris': sum(len(p.vertices) - 2 for p in body.data.polygons), 'trisBefore': 1074, 'tex': T['tex'], 'height': T['height'], 'bones': len(rig.data.bones), 'clips': sorted(info), 'events': T['events'], 'speed': T['speed'], 'note': 'Fro, cigarette and jerry can have their own bones. Made by people/Cameron/smokey/build.py'}, open(os.path.join(ASSETS, 'smokey.json'), 'w'), indent=1)
print('SCALE', rig.matrix_world.to_scale().x); print('RUN', [round((v['poses'][-1][1] - v['poses'][0][1]).length * rig.matrix_world.to_scale().x / (len(v['poses']) - 1) * v['fps']) for n, v in clips.items() if n == 'run']); H = rig.matrix_world @ rig.data.bones['head'].head_local; f = [body.matrix_world @ v.co for v in body.data.vertices]; print('FACE', [tuple(round(x, 1) for x in p) for p in sorted(f, key=lambda p: p.y) if abs(p.x) < 9 and 135 < p.z < 165][:10], 'head', H)
print('BUILT', out, os.path.getsize(out), info)
