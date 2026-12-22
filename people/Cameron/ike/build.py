"""Makes public/assets/ike.glb: Cameron's Tripo model of Ike Sumi with his own six moves, his switchblade in the left hand (its blade
on its own bone, open), the katana in its sheath (saya) in his right hand, each on its own bone, and the comb in his back pocket.
Run: python3 props.py && python3 build.py     Needs: pip install bpy numpy
The raw file stays in people/Cameron/art/ike/, off GitHub: ike.fbx, his Tripo export with its rig and moves (and ike.fbm, its picture).
tune.json: proportions (like Smokey's and Clobber's), game height, where the props sit and how big, which moves he has."""
import bpy, json, math, os, sys
import numpy as np
from mathutils import Vector, Matrix, Quaternion
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, '..', '..', '..'); ART = os.path.join(HERE, '..', 'art', 'ike'); ASSETS = os.path.join(ROOT, 'public', 'assets')
sys.path[:0] = [os.path.join(ROOT, 'tools', 'blender'), os.path.join(HERE, '..', 'smokey')]
import moves, trim
T = json.load(open(os.path.join(HERE, 'tune.json')))
NAMES = {'hips': 'hips', 'spine': 'spine', 'spine1': 'spine1', 'spine2': 'chest', 'neck': 'neck', 'head': 'head', 'shoulder': 'shoulder', 'arm': 'arm', 'forearm': 'fore', 'hand': 'hand', 'upleg': 'leg', 'leg': 'shin', 'foot': 'foot', 'toebase': 'toe'}
def ours(n):
  k = n.split(':')[-1]; low = k.lower()
  for side, s in (('left', 'L'), ('right', 'R')):
    if low.startswith(side) and low[len(side):] in NAMES: return NAMES[low[len(side):]] + s
  return NAMES.get(low, k)
def load(path):
  old, acts = set(bpy.data.objects), set(bpy.data.actions); bpy.ops.import_scene.fbx(filepath=path) if path.endswith('fbx') else bpy.ops.import_scene.gltf(filepath=path)
  new = [o for o in bpy.data.objects if o not in old]; clips = [a for a in bpy.data.actions if a not in acts]
  for o in new:
    if o.type == 'ARMATURE' and path.endswith('fbx'):
      names = {b.name: ours(b.name) for b in o.data.bones}
      for b in o.data.bones: b.name = names[b.name]
      for act in clips:  # Blender only renames the curves of the clip that is playing
        for c in moves.curves(act):
          q = c.data_path.split('"')
          if len(q) == 3 and q[1] in names: c.data_path = '"'.join([q[0], names[q[1]], q[2]])
  return new, clips

bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
new, own = load(os.path.join(ART, 'ike.fbx')); FPS = sc.render.fps; rig = next(o for o in new if o.type == 'ARMATURE'); body = next(o for o in new if o.type == 'MESH'); body.name = 'ike'
unturn = lambda o: o.matrix_world.to_3x3().normalized()
def watch(src, act):
  """every pose of a clip as plain turns of each bone, so the clips survive the reshaping"""
  ad = src.animation_data_create(); ad.action = act; ad.action_slot = act.slots[0]
  for t in list(ad.nla_tracks): ad.nla_tracks.remove(t)
  C = unturn(rig).transposed() @ unturn(src); s, e = [round(x) for x in act.frame_range]; out = []
  for f in range(s, e + 1): sc.frame_set(f); out.append(({b.name: (C @ b.matrix.to_3x3().normalized()).to_quaternion() for b in src.pose.bones}, C @ src.pose.bones['hips'].matrix.translation))
  src.animation_data.action = None; return {'fps': FPS, 'poses': out}
clips = {a.name.split('|')[1].split('.')[0]: watch(rig, a) for a in own}   # Armature|idle.001|Base Layer -> idle
import takes; clips.update(takes.clips(rig, sc, FPS, clips)); T['clips'].update(takes.CLIPS); T['events'].update(takes.EVENTS)   # the text to motion moves (takes.py)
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

# ---------- proportions like Smokey's and Clobber's, then game size ----------
moves.shape(rig, body, T['shape']); bpy.context.view_layer.update()
def bounds(): q = [body.matrix_world @ v.co for v in body.data.vertices]; return [min(p[i] for p in q) for i in range(3)], [max(p[i] for p in q) for i in range(3)]
lo, hi = bounds(); k = T['height'] / (hi[2] - lo[2]); rig.scale = [s * k for s in rig.scale]; bpy.context.view_layer.update(); lo, hi = bounds()
rig.location[0] -= (lo[0] + hi[0]) / 2; rig.location[1] -= (lo[1] + hi[1]) / 2; rig.location[2] -= lo[2]; bpy.context.view_layer.update(); lo, hi = bounds()

# ---------- what he holds. Each prop has its own bone, so a move could hide it by shrinking that bone ----------
J = lambda n: rig.matrix_world @ rig.data.bones[n].head_local
def grip(side):
  """a frame for something held in a fist: x through the fist from the pinky to the index finger, y out of the palm, z along the fingers.
  Its middle sits in front of the palm, at the first knuckles"""
  S = 'Left' if side == 'L' else 'Right'; f1, f3 = J(S + 'HandMiddle1'), J(S + 'HandMiddle3'); down = (f3 - f1).normalized(); x = (J(S + 'HandIndex1') - J(S + 'HandPinky1')); x = (x - down * x.dot(down)).normalized()
  y = down.cross(x).normalized(); thumb = J(S + 'HandThumb2') - J('hand' + side)
  if y.dot(thumb) < 0: y = -y   # the palm is on the thumb's side
  z = x.cross(y); F = Matrix((x, y, z)).transposed().to_4x4(); F.translation = f1 * .7 + J('hand' + side) * .3 + y * 2.5; return F   # game units by now
parts = []
for name, p in T['props'].items():
  got, _ = load(os.path.join(HERE, p['file'])); o = next(x for x in got if x.name.split('.')[0] == p['mesh']) if 'mesh' in p else max((x for x in got if x.type == 'MESH' and not x.name.startswith('Icosphere')), key=lambda x: len(x.data.vertices)); W0 = o.matrix_world.copy()   # mesh: which object of the file, when it holds more than one
  for x in got:
    if x is not o: bpy.data.objects.remove(x, do_unlink=True)
  if 'pocket' in p:  # sticking out of his back pocket, handle up: comb x is up, its flat side faces back
    side, drop = p['pocket']; hip = J('hips'); x, z = hip.x + side, hip.z + drop   # from the hip joint, in game units
    near = [body.matrix_world @ v.co for v in body.data.vertices]; back = max((q.y for q in near if abs(q.z - z) < 5 and abs(q.x - x) < 5), default=hip.y + 12)
    F = Matrix(((0, 0, 1), (0, -1, 0), (1, 0, 0))).transposed().to_4x4(); F.translation = Vector((x, back + .6, z))
  elif 'wear' in p:  # worn on the body (the sheath at his hip): at is from that bone's joint in game units (x to his left, y back, z up), dir is where the prop's +x goes, up where its +y faces
    d = Vector(p['dir']).normalized(); up = Vector(p.get('up', (0, 0, 1))); y = (up - d * up.dot(d)).normalized(); F = Matrix((d, y, d.cross(y))).transposed().to_4x4(); F.translation = J(p['bone']) + Vector(p['wear'])
  else:  # point: which way the prop's far end goes, in the fist's own frame (x toward the index finger, y out of the palm, z along the fingers)
    G = grip(p['bone'][-1]); d = (G.to_3x3() @ Vector(p['point'])).normalized(); X = -d; Y = G.to_3x3() @ Vector(p.get('up', (0, 1, 0))); Y = (Y - X * Y.dot(X)).normalized(); F = Matrix((X, Y, X.cross(Y))).transposed().to_4x4(); F.translation = G.translation + G.to_3x3() @ Vector(p['at'])   # up: where the prop's +y faces, in the fist's frame (out of the palm to start)
  F = F @ Matrix.Scale(p['size'], 4); o.parent = None; o.modifiers.clear(); o.data.transform(F @ W0); o.matrix_world = Matrix()
  if name == 'knife':  # the knife keeps its two bones, the blade pin moves with it
    pin = F @ Vector((-0.2885, 0, -0.001)); moves.add_bones(rig, [('knife', p['bone'], F.translation), ('blade', 'knife', pin)])
    AX = (F.to_3x3() @ Vector((0, 1, 0))).normalized()   # the blade folds around the knife's thickness
    if 'idle' in p:  # in every move but the stabs the knife turns around the middle of his fist, so the blade sticks out past his thumb (idle, in the fist's frame) instead of along his forearm
      G = grip(p['bone'][-1]); turn = (G.to_3x3() @ Vector(p['point'])).normalized().rotation_difference((G.to_3x3() @ Vector(p['idle'])).normalized()); KNIFE = (turn, G.translation + turn.to_matrix() @ (F.translation - G.translation) - F.translation)
  else:
    moves.add_bones(rig, [(name, p['bone'], F.translation)]); o.vertex_groups.clear(); o.vertex_groups.new(name=name).add(list(range(len(o.data.vertices))), 1, 'REPLACE')
  o.data.uv_layers[0].name = body.data.uv_layers[0].name; parts.append(o)
moves.join(body, parts)

# ---------- moves: his own, and the blade folded in the ones listed in shut ----------
ad = rig.animation_data_create(); ad.action = None
R = rig.data.bones['blade'].matrix_local.to_quaternion(); shut = R.inverted() @ Quaternion(rig.matrix_world.inverted().to_3x3() @ AX, math.radians(-179.9)) @ R
for n, c in T['clips'].items():
  v = clips[c['from']]; a = rekey('use_' + n, v, T['shape'].get('legs', 1))
  if n in T.get('shut', ()):   # the switchblade is open in every move unless tune.json lists it in shut
    ad.action = a; ad.action_slot = a.slots[0]; pb = rig.pose.bones['blade']; pb.rotation_mode = 'QUATERNION'; pb.rotation_quaternion = shut
    for f in (0, len(v['poses']) - 1): pb.keyframe_insert('rotation_quaternion', frame=f)
    ad.action = None; pb.rotation_quaternion = Quaternion()
  if 'idle' in T['props']['knife']:   # the knife turned to stick out past his thumb, except in the stabs
    ad.action = a; ad.action_slot = a.slots[0]; pb = rig.pose.bones['knife']; pb.rotation_mode = 'QUATERNION'; B = (rig.matrix_world.to_3x3() @ rig.data.bones['knife'].matrix_local.to_3x3()); Bn = B.normalized()
    stab = n in T.get('stabs', ()); pb.rotation_quaternion = Quaternion() if stab else (Bn.transposed() @ KNIFE[0].to_matrix() @ Bn).to_quaternion(); pb.location = Vector() if stab else B.inverted() @ KNIFE[1]
    for f in (0, len(v['poses']) - 1): pb.keyframe_insert('rotation_quaternion', frame=f); pb.keyframe_insert('location', frame=f)
    ad.action = None; pb.rotation_quaternion = Quaternion(); pb.location = Vector()
  tr = ad.nla_tracks.new(); tr.name = n; tr.strips.new(n, 0, a)
ad.action = None
for img in [i for i in bpy.data.images if i.size[0] and 'ike.fbm' in i.filepath]:   # his own picture (Tripo links it twice)
  if max(img.size) > T['tex']: img.scale(T['tex'], T['tex'])
  q = np.array(img.pixels[:]).reshape(-1, 4); c = q[:, :3] ** T['lift']; g = c.mean(1, keepdims=True); q[:, :3] = np.clip(g + (c - g) * T['colour'], 0, 1); img.pixels[:] = q.ravel(); img.pack()   # a bit lighter, like Smokey, so he does not sink into the dark street
for i in bpy.data.images:
  if i.size[0] and not i.packed_file: i.pack()
out = os.path.join(ASSETS, 'ike.glb'); bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', export_animations=True, export_animation_mode='NLA_TRACKS', export_apply=True, export_yup=True, export_image_format='AUTO')
info = trim.run(out, {n: {**c, 'fps': FPS, 'cut': [0, 99]} for n, c in T['clips'].items()}, {}, T)
json.dump({'name': 'ike', 'file': 'ike.glb', 'tris': sum(len(p.vertices) - 2 for p in body.data.polygons), 'trisBefore': 940, 'tex': T['tex'], 'height': T['height'], 'bones': len(rig.data.bones), 'clips': sorted(info), 'events': T['events'], 'speed': T['speed'],
  'note': 'Ike Sumi. Switchblade (its blade on its own bone), pipe and comb have their own bones. Made by people/Cameron/ike/build.py'}, open(os.path.join(ASSETS, 'ike.json'), 'w'), indent=1)
print('BUILT', out, os.path.getsize(out), info)
