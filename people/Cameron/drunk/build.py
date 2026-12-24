"""Makes public/assets/drunk.glb: Cameron's Tripo model of Drunk, with bones in her hair, Cameron's drunk Mixamo walk and idle, and Eon's blink until she has her own.
Run: python3 build.py     Needs: pip install bpy numpy
The raw files stay in people/Cameron/art/drunk/, off GitHub: drunk.fbx, the Tripo export with its rig, drunk.png, its picture, and moves/ with the Mixamo files.
tune.json: game height, shape.head (how big her head is, 1 is as Tripo made it), stray (a box round a loose gold ball that belongs to nothing),
robe: her robe, see robe.py. hair (each strand: the points its bones stand on, top to tip, and the box its part of the mesh is in, both in the size of the raw file: 1 is her height)
moves and clips (whose clips she borrows, and which). mixamo (her walk and idle: which file, and stay for one that walks away by itself). Her own are in moves.json.
events: the second in each move when it hits, and out (degrees her arms stand further from her hips in a clip). rope: her belt, see rope.py. public/hair.js makes the hair and the ends of the rope swing."""
import bpy, json, math, os, sys
import numpy as np
from mathutils import Matrix, Quaternion, Vector
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, '..', '..', '..'); ASSETS = os.path.join(ROOT, 'public', 'assets'); ART = os.path.join(HERE, '..', 'art', 'drunk')
sys.path[:0] = [os.path.join(ROOT, 'tools', 'blender'), os.path.join(HERE, '..', 'smokey')]
import moves, trim, robe, rope, neckline
T = json.load(open(os.path.join(HERE, 'tune.json'))); FPS = 30
NAMES = {'hips': 'hips', 'spine': 'spine', 'spine1': 'spine1', 'spine2': 'chest', 'neck': 'neck', 'head': 'head', 'shoulder': 'shoulder', 'arm': 'arm', 'forearm': 'fore', 'hand': 'hand', 'upleg': 'leg', 'leg': 'shin', 'foot': 'foot', 'toebase': 'toe'}
def ours(n):
  k = n.split(':')[-1]; low = k.lower()
  for side, s in (('left', 'L'), ('right', 'R')):
    if low.startswith(side) and low[len(side):] in NAMES: return NAMES[low[len(side):]] + s
  return NAMES.get(low, k)
soft = lambda x: (lambda t: t * t * (3 - 2 * t))(min(1, max(0, x)))
inside = lambda p, box: all(box[0][i] <= p[i] <= box[1][i] for i in range(3))

bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
bpy.ops.import_scene.fbx(filepath=os.path.join(ART, 'drunk.fbx')); sc.render.fps = FPS
rig = next(o for o in bpy.data.objects if o.type == 'ARMATURE'); body = next(o for o in bpy.data.objects if o.type == 'MESH'); body.name = 'drunk'
for b in list(rig.data.bones): b.name = ours(b.name)
bpy.context.view_layer.update()

# ---------- the loose ball goes ----------
import bmesh
bm = bmesh.new(); bm.from_mesh(body.data); W = body.matrix_world.copy(); seen, gone = set(), []
for v in bm.verts:
  if v in seen: continue
  part, todo = [], [v]; seen.add(v)
  while todo:
    a = todo.pop(); part.append(a)
    for e in a.link_edges:
      q = e.other_vert(a)
      if q not in seen: seen.add(q); todo.append(q)
  if all(inside(W @ q.co, T['stray']) for q in part): gone += part
print('stray points', len(gone)); bmesh.ops.delete(bm, geom=gone, context='VERTS'); bm.to_mesh(body.data); bm.free()

# ---------- hair: bones, and which points follow them. Before the head is sized, so the hair grows with it ----------
for c, h in enumerate(T['hair']): moves.add_bones(rig, [(f'hair{c}_{i}', f'hair{c}_{i-1}' if i else 'head', Vector(p)) for i, p in enumerate(h['points'])])
G = {g.name: g for g in body.vertex_groups}; count = [0] * len(T['hair'])
for v in body.data.vertices:
  p = W @ v.co; c = next((i for i, h in enumerate(T['hair']) if inside(p, h['box'])), None)
  if c is None: continue
  mine = {body.vertex_groups[g.group].name for g in v.groups if g.weight > .5}
  if mine != {'head'}: continue                                    # her back and shoulders are in the same box as the ponytail
  zs = [q[2] for q in T['hair'][c]['points']]; n = len(zs) - 1; f = next((i + (zs[i] - p.z) / (zs[i] - zs[i + 1]) for i in range(n) if p.z >= zs[i + 1]), n); f = max(0, min(n - .5, f)); count[c] += 1
  hold = soft(f / .6)                                              # the top stays on the head
  i = int(f + .5); k = f + .5 - i; w = {i: k, i - 1: 1 - k} if i else {0: 1}; w = {j: x * hold for j, x in w.items() if 0 <= j < n}
  for g in list(v.groups): body.vertex_groups[g.group].remove([v.index])
  for name, x in [('head', 1 - hold)] + [(f'hair{c}_{j}', x) for j, x in w.items()]:
    if x > .005: (body.vertex_groups.get(name) or body.vertex_groups.new(name=name)).add([v.index], x, 'REPLACE')
print('hair points', count)

# wooden soles do not bend, and each sandal belongs to its own foot. Tripo tied them to the shins and to each other
for v in body.data.vertices:
  p = W @ v.co; w = 1 - soft((p.z - .05) / .035)
  if w <= 0: continue
  for g in list(v.groups):
    if g.weight * (1 - w) > .005: body.vertex_groups[g.group].add([v.index], g.weight * (1 - w), 'REPLACE')
    else: body.vertex_groups[g.group].remove([v.index])
  body.vertex_groups['foot' + ('L' if p.x > 0 else 'R')].add([v.index], w, 'ADD')

# hair bones follow the head here, so they are sized with it
moves.shape(rig, body, T['shape']); bpy.context.view_layer.update()
def bounds(): q = [body.matrix_world @ v.co for v in body.data.vertices]; return [min(p[i] for p in q) for i in range(3)], [max(p[i] for p in q) for i in range(3)]
lo, hi = bounds(); k = T['height'] / (hi[2] - lo[2]); rig.scale = [s * k for s in rig.scale]; bpy.context.view_layer.update(); lo, hi = bounds()
rig.location[0] -= (lo[0] + hi[0]) / 2; rig.location[2] -= lo[2]; ank = [(rig.matrix_world @ rig.data.bones['foot' + s].head_local).y for s in 'LR']; rig.location[1] -= sum(ank) / 2 - 2; bpy.context.view_layer.update()

robe.put(rig, body, T['robe'], T['rope'])                          # her robe, see robe.py
rope.put(rig, body, T['rope'])                                      # her belt, see rope.py

# ---------- somebody else's moves on her bones: every bone turns in the world as theirs does, from her own standing pose ----------
rot = lambda m: m.to_quaternion().normalized()
at = lambda r, n: r.matrix_world @ r.data.bones[n].head_local
long = lambda r: sum((at(r, a + 'L') - at(r, b + 'L')).length for a, b in (('leg', 'shin'), ('shin', 'foot')))
ad = rig.animation_data_create(); I = rig.matrix_world.inverted(); made = []
for b in rig.pose.bones: b.rotation_mode = 'QUATERNION'
def borrow(src, clips):                                            # clips: [name, the move on src, its settings from tune.json]
  both = [b.name for b in rig.data.bones if b.name in src.data.bones]; order = [b.name for b in rig.data.bones if b.name in both]
  R0 = {n: rot(rig.matrix_world @ rig.data.bones[n].matrix_local) for n in order}; S0 = {n: rot(src.matrix_world @ src.data.bones[n].matrix_local) for n in order}
  A = {}
  for s, side in (('L', 'Left'), ('R', 'Right')):                   # her arms and legs stand at other angles than theirs
    for a, b in (('arm', 'fore'), ('fore', 'hand'), ('leg', 'shin'), ('shin', 'foot')): A[a + s] = (at(rig, b + s) - at(rig, a + s)).rotation_difference(at(src, b + s) - at(src, a + s))
    q = (at(rig, side + 'HandMiddle1') - at(rig, 'hand' + s)).rotation_difference(at(src, side + 'HandMiddle1') - at(src, 'hand' + s)); A['hand' + s] = q
    for n in order:
      if n.startswith(side + 'Hand'): A[n] = q
  ratio = long(rig) / long(src); H0, G0 = at(rig, 'hips'), at(src, 'hips'); print('legs', round(ratio, 3))
  for n, act, how in clips:
    moves.use(src, act); f0, f1 = act.frame_range; N = round(f1 - f0) + 1; out = how.get('out', 0); new_act = bpy.data.actions.new('use_' + n); ad.action = new_act; last = {}; way = Vector()
    if how.get('stay'):                                             # a move that walks away by itself: that comes out, evenly, and its sway stays
      sc.frame_set(int(f0)); w0 = (src.matrix_world @ src.pose.bones['hips'].matrix).translation.copy(); sc.frame_set(int(f0) + N - 1); way = (src.matrix_world @ src.pose.bones['hips'].matrix).translation - w0; way.z = 0
    for f in range(N):
      sc.frame_set(int(f0) + f); world = {}
      for name in order:
        b = rig.pose.bones[name]; q = rot(src.matrix_world @ src.pose.bones[name].matrix) @ S0[name].inverted() @ A.get(name, Matrix.Identity(3).to_quaternion()) @ R0[name]
        if out and name[-1] in 'LR' and name[:-1] in ('arm', 'fore', 'hand') or out and 'Hand' in name: q = Quaternion((0, 1, 0), math.radians((-out if name[-1] == 'L' or name.startswith('Left') else out) * (.4 if name.startswith('arm') else 1))) @ q   # arms further from her hips
        world[name] = q
        p = b.parent; up = world.get(p.name) if p else rot(rig.matrix_world)
        rest = (p.bone.matrix_local.inverted() @ b.bone.matrix_local).to_quaternion() if p else b.bone.matrix_local.to_quaternion()
        l = (up @ rest).inverted() @ q
        if name in last and l.dot(last[name]) < 0: l.negate()
        last[name] = l.copy(); b.rotation_quaternion = l; b.keyframe_insert('rotation_quaternion', frame=f)
        if name == 'hips':
          w = H0 + (src.matrix_world @ src.pose.bones['hips'].matrix.translation - way * f / (N - 1) - G0) * ratio; b.location = b.bone.matrix_local.inverted() @ (I @ w); b.keyframe_insert('location', frame=f)
    made.append((n, new_act)); ad.action = None
def visit(load):                                                    # brings in a file and gives back its skeleton and everything that came with it
  had = set(bpy.data.objects); load(); new = [o for o in bpy.data.objects if o not in had]; return next(o for o in new if o.type == 'ARMATURE'), new
def leave(new):
  for o in new: bpy.data.objects.remove(o, do_unlink=True)

src, new = visit(lambda: bpy.ops.import_scene.gltf(filepath=os.path.join(ASSETS, T['moves'] + '.glb'))); clips = {}
for t in list(src.animation_data.nla_tracks):
  for s in t.strips: clips[t.name] = s.action
  t.mute = True
borrow(src, [(n, clips[n], how) for n, how in T['clips'].items()]); leave(new)
for n, how in T['mixamo'].items():                                  # Cameron's Mixamo moves, one in each file
  src, new = visit(lambda: bpy.ops.import_scene.fbx(filepath=os.path.join(ART, 'moves', how['file'] + '.fbx')))
  for b in list(src.data.bones): b.name = ours(b.name)
  bpy.context.view_layer.update(); borrow(src, [(n, src.animation_data.action, how)]); leave(new)
sc.render.fps = FPS
for a in list(bpy.data.actions):
  if a not in [q[1] for q in made]: bpy.data.actions.remove(a)
for b in rig.pose.bones: b.matrix_basis.identity()
# ---------- her own moves, written as key poses in moves.json (how to write one: the top of tools/blender/moves.py). public/hair.js moves the hair, so it gets no keys ----------
OWN = json.load(open(os.path.join(HERE, 'moves.json')))
for n, move in OWN.items():
  act = moves.make(rig, 'use_' + n, move, FPS)
  for l in act.layers:
    for st in l.strips:
      for bag in st.channelbags:
        for c in [c for c in bag.fcurves if 'hair' in c.data_path or 'cord' in c.data_path or 'tail' in c.data_path]: bag.fcurves.remove(c)
  made.append((n, act))
ALL = {**T['clips'], **T['mixamo'], **{n: {} for n in OWN}}
for n, act in made:
  tr = ad.nla_tracks.new(); tr.name = n; s = tr.strips.new(n, 0, act)
  if not s.action_slot: s.action_slot = act.slots[0]

# ---------- her picture ----------
mat = body.data.materials[0]; tex = next(n for n in mat.node_tree.nodes if n.type == 'TEX_IMAGE' and n.image and n.image.size[0]); img = bpy.data.images.load(os.path.join(ART, 'drunk.png')); tex.image = img; img.scale(T['tex'], T['tex'])
q = np.array(img.pixels[:]).reshape(-1, 4); c = q[:, :3] ** T['lift']; g = c.mean(1, keepdims=True); q[:, :3] = np.clip(g + (c - g) * T['colour'], 0, 1); neckline.paint(body, q.reshape(T['tex'], T['tex'], 4), T['neckline']); img.pixels[:] = q.ravel(); img.pack()
bs = next(n for n in mat.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
for l in list(mat.node_tree.links):
  if l.to_node == bs: mat.node_tree.links.remove(l)
mat.node_tree.links.new(tex.outputs['Color'], bs.inputs['Base Color']); mat.name = 'drunk'

sc.frame_set(0); out = os.path.join(ASSETS, 'drunk.glb'); bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', export_animations=True, export_animation_mode='NLA_TRACKS', export_apply=True, export_yup=True, export_image_format='AUTO')
info = trim.run(out, {n: {**c, 'fps': 24} for n, c in ALL.items()}, {}, T); tris = sum(len(p.vertices) - 2 for p in body.data.polygons)
json.dump({'name': 'drunk', 'file': 'drunk.glb', 'tris': tris, 'trisBefore': tris, 'tex': T['tex'], 'height': T['height'], 'bones': len(rig.data.bones), 'clips': sorted(info), 'events': T['events'],
  'note': "Drunk, the support. Made by people/Cameron/drunk/build.py. Her abilities are her own, her walk and idle are Mixamo's"}, open(os.path.join(ASSETS, 'drunk.json'), 'w'), indent=1)
print('BUILT', os.path.getsize(out), info, {n: [round(x, 1) for x in rig.matrix_world @ rig.data.bones[n].head_local] for n in ('head', 'handL', 'hips', 'footL', 'hair0_0', 'hair0_5')})
