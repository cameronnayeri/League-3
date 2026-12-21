"""Makes public/assets/snorkel.glb from Cameron's low poly pool kid (Dec 20 2026), keeping everything else about her.
Run: python3 lowres.py     Needs: pip install bpy numpy scipy
  art/snorkel/lowres.fbx   his Tripo export with its Mixamo rig, picture in lowres.fbm/ next to it (off GitHub, like his other raw files)
  snorkel/moves.glb        her earlier finished model. Every move, the water pistol and the sniper come from here, so no Mixamo files are needed
Each bone of the new rig turns exactly like the same bone did before, so the moves land the same way on her new proportions.
The guns keep the hold they had in her hand and on her chest. The sniper is placed again every picture, in both hands or on her back, as in build.py.
tune.json, under lowres: tube is where the snorkel bends in the new file, mats are the old guns' materials, clips lists the moves and which ones hold the sniper in both hands."""
import bpy, bmesh, json, math, os, sys, subprocess
from mathutils import Vector, Matrix
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, '..', '..', '..'); ASSETS = os.path.join(ROOT, 'public', 'assets')
sys.path[:0] = [os.path.join(ROOT, 'tools', 'blender'), os.path.join(HERE, '..', 'smokey')]
import moves, trim
T = json.load(open(os.path.join(HERE, 'tune.json'))); L = T['lowres']
NAMES = {'hips': 'hips', 'spine': 'spine', 'spine1': 'spine1', 'spine2': 'chest', 'neck': 'neck', 'head': 'head', 'shoulder': 'shoulder', 'arm': 'arm', 'forearm': 'fore', 'hand': 'hand', 'upleg': 'leg', 'leg': 'shin', 'foot': 'foot', 'toebase': 'toe'}
def ours(n):
  k = n.split(':')[-1]; low = k.lower()
  for side, s in (('left', 'L'), ('right', 'R')):
    if low.startswith(side) and low[len(side):] in NAMES: return NAMES[low[len(side):]] + s
  return NAMES.get(low, k)
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; I3 = Matrix.Identity(3); U = lambda m: m.to_3x3().normalized()
bpy.ops.wm.fbx_import(filepath=os.path.join(HERE, '..', 'art', 'snorkel', 'lowres.fbx'))
rig = next(o for o in bpy.data.objects if o.type == 'ARMATURE'); body = next(o for o in bpy.data.objects if o.type == 'MESH'); body.name = 'snorkel'
for o in [o for o in bpy.data.objects if o not in (rig, body)]: bpy.data.objects.remove(o, do_unlink=True)
for b in rig.data.bones: b.name = ours(b.name)
for g in body.vertex_groups: g.name = ours(g.name)

# ---------- the snorkel is its own piece: cut rings into its straight part and give it its own bones ----------
J = [Vector(p) for p in L['tube']['joints']]; W = body.matrix_world.copy(); Wi = W.inverted()
def tube(bm):
  bm.verts.ensure_lookup_table(); at = {}; key = lambda v: tuple(round(x, 4) for x in W @ v.co)
  for v in bm.verts: at.setdefault(key(v), []).append(v)
  start = max((v for v in bm.verts if (W @ v.co).x > .14 and (W @ v.co).z > .9), key=lambda v: (W @ v.co).z); seen, todo = {start}, [start]
  while todo:
    v = todo.pop()
    for o in at[key(v)] + [e.other_vert(v) for e in v.link_edges]:
      if o not in seen: seen.add(o); todo.append(o)
  return seen
bm = bmesh.new(); bm.from_mesh(body.data); axis = (J[-1] - J[0]).normalized(); size = (J[-1] - J[0]).length
for c in L['tube']['cuts']:
  vs = tube(bm); fs = {f for v in vs for f in v.link_faces}; es = {e for f in fs for e in f.edges}
  bmesh.ops.bisect_plane(bm, geom=list(vs) + list(es) + list(fs), plane_co=Wi @ (J[0] + axis * size * c), plane_no=(W.to_3x3().transposed() @ axis).normalized())
mine = tube(bm); bm.verts.index_update(); mine = [v.index for v in mine]; bm.to_mesh(body.data); bm.free()
moves.add_bones(rig, [(f'snorkel{i}', 'head' if not i else f'snorkel{i - 1}', p) for i, p in enumerate(J)])
G = [body.vertex_groups.new(name=f'snorkel{i}') for i in range(len(J))]; head = body.vertex_groups['head']; n = len(J) - 1
for i in mine:
  p = W @ body.data.vertices[i].co; u = (p - J[0]).dot(axis) / size * n - .5
  for g in [g.group for g in body.data.vertices[i].groups]: body.vertex_groups[g].remove([i])
  if u <= -.5 or (p - J[0]).dot(axis) < 0: head.add([i], 1, 'REPLACE'); continue
  a = min(n - 1, max(-1, math.floor(u))); f = min(1, max(0, u - a)); f = f * f * (3 - 2 * f); b = min(n - 1, a + 1)
  (G[a] if a >= 0 else head).add([i], 1 - f, 'REPLACE'); G[b].add([i], f if b != a else 1, 'ADD' if b == a else 'REPLACE')

# ---------- game size, feet at 0 ----------
def bounds(o): q = [o.matrix_world @ v.co for v in o.data.vertices]; return [min(p[i] for p in q) for i in range(3)], [max(p[i] for p in q) for i in range(3)]
bpy.context.view_layer.update(); lo, hi = bounds(body); k = T['height'] / (hi[2] - lo[2]); rig.scale = [s * k for s in rig.scale]; bpy.context.view_layer.update(); lo, hi = bounds(body); H = rig.matrix_world @ rig.data.bones['hips'].head_local
rig.location[0] -= H.x; rig.location[1] -= H.y; rig.location[2] -= lo[2]; bpy.context.view_layer.update()

# ---------- her earlier model: its rig, its guns and its moves ----------
MOVES = os.path.join(HERE, 'moves.glb'); sc.render.fps = 30; old_objs, acts0 = set(bpy.data.objects), set(bpy.data.actions)
bpy.ops.import_scene.gltf(filepath=MOVES); new = [o for o in bpy.data.objects if o not in old_objs]; src = next(o for o in new if o.type == 'ARMATURE'); before = max((o for o in new if o.type == 'MESH'), key=lambda o: len(o.data.materials))
ACTS = {a.name.split('.')[0].removeprefix('use_'): a for a in bpy.data.actions if a not in acts0}
for t in list(src.animation_data.nla_tracks) if src.animation_data else []: src.animation_data.nla_tracks.remove(t)
frame = lambda rot, at: (lambda m: (m.__setattr__('translation', at), m)[1])(rot.to_4x4())
def restW(r, nm): m = r.matrix_world @ r.data.bones[nm].matrix_local; return frame(U(m), m.translation)
# the two guns, cut out of the old mesh by their material, each moved from the old bone it hung on to the same bone of the new rig
def cut(mat):
  bpy.ops.object.select_all(action='DESELECT'); before.select_set(True); bpy.context.view_layer.objects.active = before; o = before.copy(); o.data = before.data.copy(); sc.collection.objects.link(o)
  bm = bmesh.new(); bm.from_mesh(o.data); k = next(i for i, m in enumerate(o.data.materials) if m.name.startswith(mat)); bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.material_index != k], context='FACES')
  bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS'); bm.to_mesh(o.data); bm.free(); o.modifiers.clear(); o.parent = None
  M = o.matrix_world.copy(); o.data.transform(M); o.matrix_world = Matrix(); o.vertex_groups.clear()
  keep = o.data.materials[k]; o.data.materials.clear(); o.data.materials.append(keep)
  for p in o.data.polygons: p.material_index = 0
  return o
pistol, sniper = cut(L['mats']['pistol']), cut(L['mats']['sniper'])
place = {}
for gun, bone, onto in ((pistol, 'pistol', 'handR'), (sniper, 'sniper', 'chest')):
  m = restW(rig, onto) @ restW(src, onto).inverted(); gun.data.transform(m); place[bone] = m
  gun.vertex_groups.new(name=bone).add(list(range(len(gun.data.vertices))), 1, 'REPLACE')
  for x in gun.data.uv_layers: x.name = body.data.uv_layers[0].name
heads = lambda r, nm: r.matrix_world @ r.data.bones[nm].head_local
moves.add_bones(rig, [('pistol', 'handR', place['pistol'] @ heads(src, 'pistol')), ('pistoltip', 'pistol', place['pistol'] @ heads(src, 'pistoltip')), ('sniper', 'chest', place['sniper'] @ heads(src, 'sniper')), ('snipertip', 'sniper', place['sniper'] @ heads(src, 'snipertip'))])
moves.join(body, [pistol, sniper]); bpy.context.view_layer.update()
R = {b.name: b.matrix_local.to_3x3().normalized() for b in rig.data.bones}; H0 = {b.name: rig.matrix_world @ b.head_local for b in rig.data.bones}
RN = {b.name: U(rig.matrix_world @ b.matrix_local) for b in rig.data.bones}; RO = {b.name: U(src.matrix_world @ b.matrix_local) for b in src.data.bones}
# the new pistol bone stands the way the old one stood next to the hand, so the pistol turns with the hand exactly as before
RN['pistol'] = RN['handR'] @ RO['handR'].transposed() @ RO['pistol']; RN['pistoltip'] = RN['pistol']; SN = RN['sniper']
if '--check' in sys.argv:   # how differently the two rigs stand at rest, bone by bone, in degrees
  for nm in RN:
    if nm in RO: print('REST', nm, round(math.degrees((RO[nm] @ RN[nm].transposed()).to_quaternion().angle), 1))

# ---------- moves: every bone ends up turned exactly like before ----------
kh = H0['hips'].z / heads(src, 'hips').z
W4 = lambda m: frame(U(m), m.translation)
def watch(name):
  act = ACTS[name]; moves.use(src, act); s, e = [round(x) for x in act.frame_range]; out = []
  for f in range(s, e + 1):
    sc.frame_set(f); D = {}; P = {b.name: W4(src.matrix_world @ b.matrix) for b in src.pose.bones}
    for nm in P:
      if nm in RN and nm != 'sniper': D[nm] = U(P[nm]) @ RN[nm].transposed()   # world turn of the old bone, put on the new one
    hip = (P['hips'].translation - heads(src, 'hips')) * kh; by = 'handR' if L['clips'][name].get('sniper') == 'hands' else 'chest'
    out.append((D, hip, by, P[by].inverted() @ P['sniper'] @ restW(src, 'sniper').inverted()))   # how the sniper moved, seen from the bone that carries it
  return out
CLIPS = [c for c in ACTS if c in L['clips']]; clips = {n: watch(n) for n in CLIPS}
def stand(fr):
  D, hip = fr[0], fr[1]; now, at = {}, {}
  for b in rig.data.bones: p = b.parent; now[b.name] = D.get(b.name, now[p.name] if p else I3); at[b.name] = at[p.name] + now[p.name] @ (H0[b.name] - H0[p.name]) if p else H0[b.name] + hip
  return now, at

# ---------- the sniper keeps the hold it had: in both hands (seen from the right hand) or on her back (seen from her chest) ----------
EDGE = [body.matrix_world @ v.co for v in body.data.vertices if any(gg.group == body.vertex_groups['sniper'].index for gg in v.groups)]; SNR = frame(SN, H0['sniper'])
def sniperAt(fr):
  D, hip, by, rel = fr; now, at = stand(fr); carrier = frame(now[by] @ RN[by], at[by]); A = carrier @ rel @ place['sniper'].inverted()   # how far the sniper's points move from rest
  low = min((A @ v).z for v in EDGE); A = Matrix.Translation((0, 0, -min(0, low - 1))) @ A; return A @ SNR   # never through the street
def write(name, frames):
  act = bpy.data.actions.new('use_' + name); ad = rig.animation_data_create(); ad.action = act; last = {}; kk = rig.matrix_world.to_scale().x
  for f, fr in enumerate(frames):
    now, at = stand(fr)
    def key(m, r, loc=None):
      if m in last and last[m].dot(r) < 0: r.negate()
      last[m] = r; x = rig.pose.bones[m]; x.rotation_mode = 'QUATERNION'; x.rotation_quaternion = r; x.keyframe_insert('rotation_quaternion', frame=f)
      if loc is not None: x.location = R[m].transposed() @ loc / kk; x.keyframe_insert('location', frame=f)
    for b in rig.data.bones:
      m = b.name; par = now[b.parent.name] if b.parent else I3
      if m in fr[0] and m != 'sniper': key(m, (R[m].transposed() @ par.transposed() @ now[m] @ R[m]).to_quaternion(), fr[1] if m == 'hips' else None)
    w = sniperAt(fr); D = U(w) @ SN.transposed(); C = now['chest']
    key('sniper', (R['sniper'].transposed() @ C.transposed() @ D @ R['sniper']).to_quaternion(), C.transposed() @ (w.translation - at['chest']) - (H0['sniper'] - H0['chest']))
  ad.action = None
  for x in rig.pose.bones: x.matrix_basis = Matrix.Identity(4)
  return act
made = {n: write(n, fr) for n, fr in clips.items()}
for o in [o for o in bpy.data.objects if o not in (rig, body)]: bpy.data.objects.remove(o, do_unlink=True)
for a in ACTS.values(): bpy.data.actions.remove(a)
sc.render.fps = 24; ad = rig.animation_data_create()
for t in list(ad.nla_tracks): ad.nla_tracks.remove(t)
for m, a in made.items(): tr = ad.nla_tracks.new(); tr.name = m; tr.strips.new(m, 0, a)
for img in [i for i in bpy.data.images if i.size[0] and i.users]:
  if 'base_color' in img.name and max(img.size) > T['tex']: img.scale(T['tex'], T['tex'])
  img.pack()
bpy.ops.object.select_all(action='DESELECT'); rig.select_set(True); body.select_set(True); out = os.path.join(ASSETS, 'snorkel.glb')
bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', use_selection=True, export_animations=True, export_nla_strips=True, export_yup=True, export_image_format='AUTO')
info = trim.run(out, {n: {'fps': 30} for n in made}, {}, T)
tris = sum(len(p.vertices) - 2 for p in body.data.polygons)
json.dump({'name': 'snorkel', 'file': 'snorkel.glb', 'tris': tris, 'trisBefore': 9869, 'tex': T['tex'], 'height': T['height'], 'bones': len(rig.data.bones), 'clips': sorted(set(info) | {'soak', 'whistle'}), 'events': T['events'], 'speed': T['speed'], 'note': 'Low poly model from Dec 20 2026. The snorkel swings by itself (public/dangle.js). The pistol and the sniper have their own bones. Moves come from moves.glb, her earlier model'}, open(os.path.join(ASSETS, 'snorkel.json'), 'w'), indent=1)
print('BUILT', os.path.getsize(out), info, len(mine), 'tube points', tris, 'tris')
subprocess.run([sys.executable, os.path.join(HERE, 'extra.py')], check=True)   # soak and whistle, made from ult and idle
