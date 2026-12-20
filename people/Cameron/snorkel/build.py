"""Makes public/assets/snorkel.glb: Cameron's Tripo model of the pool kid with a loose snorkel (public/dangle.js swings it), her water pistol, her sniper and every move.
Run: python3 build.py     Needs: pip install bpy numpy
The raw files go in people/Cameron/art/snorkel/, off GitHub (Mixamo does not allow handing its files out):
  snorkel.fbx, pistol.fbx, sniper.fbx  his Tripo exports      Idle1, Gunplay, Gunplay1, Shooting, Drawing_Gun, Flair (.fbx)  from Mixamo, made with her own model
The run is borrowed from Eon until she has one.
tune.json   tube: where the snorkel bends, in the Tripo file's own units, and extra rings so the straight part can bend. hidden: boxes with parts nobody can see (her eyes behind the goggles), left out
  pistol, sniper: size in game units. hold, grip, front: where the hands go on it. fit: the clip and picture where it points straight ahead, the rest follows from that
  clips: which file, which part of it. turn: degrees. sniper: hands or back. bend: turns a bone for a while, [lean forward, tip left, turn left]. shown: when the pistol is in her hand, in seconds of the finished clip"""
import bpy, bmesh, json, math, os, sys
import numpy as np
from mathutils import Vector, Matrix
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, '..', '..', '..'); ASSETS = os.path.join(ROOT, 'public', 'assets')
sys.path[:0] = [os.path.join(ROOT, 'tools', 'blender'), os.path.join(HERE, '..', 'smokey')]
import moves, trim
T = json.load(open(os.path.join(HERE, 'tune.json')))
NAMES = {'hips': 'hips', 'spine': 'spine', 'spine1': 'spine1', 'spine2': 'chest', 'neck': 'neck', 'head': 'head', 'shoulder': 'shoulder', 'arm': 'arm', 'forearm': 'fore', 'hand': 'hand', 'upleg': 'leg', 'leg': 'shin', 'foot': 'foot', 'toebase': 'toe'}
def ours(n):
  k = n.split(':')[-1]; low = k.lower()
  for side, s in (('left', 'L'), ('right', 'R')):
    if low.startswith(side) and low[len(side):] in NAMES: return NAMES[low[len(side):]] + s
  return NAMES.get(low, k)
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
bpy.ops.wm.fbx_import(filepath=os.path.join(HERE, '..', 'art', 'snorkel', 'snorkel.fbx'))
rig = next(o for o in bpy.data.objects if o.type == 'ARMATURE'); body = next(o for o in bpy.data.objects if o.type == 'MESH'); body.name = 'snorkel'
for o in [o for o in bpy.data.objects if o not in (rig, body)]: bpy.data.objects.remove(o, do_unlink=True)
for b in rig.data.bones: b.name = ours(b.name)

RAW = np.array([(body.matrix_world @ v.co)[:] for v in body.data.vertices])
# ---------- leave out what nobody can see ----------
bm = bmesh.new(); bm.from_mesh(body.data); W = body.matrix_world; gone = [v for v in bm.verts if any(all(a <= x <= b for a, x, b in zip(lo, W @ v.co, hi)) for lo, hi in T['hidden'])]; mixed = {v for v in bm.verts} - set(gone)
gone = [v for v in gone if not any(e.other_vert(v) in mixed for e in v.link_edges)]; bmesh.ops.delete(bm, geom=gone, context='VERTS'); bm.to_mesh(body.data); bm.free()

# ---------- the snorkel: find its points, cut more rings into the straight part, give it its own bones ----------
J = [Vector(p) for p in T['tube']['joints']]; W = body.matrix_world.copy(); Wi = W.inverted()
def tube(bm):
  """every point joined to the top of the snorkel, also over the seams where Tripo left points on top of each other"""
  bm.verts.ensure_lookup_table(); at = {}; key = lambda v: tuple(round(x, 4) for x in W @ v.co)
  for v in bm.verts: at.setdefault(key(v), []).append(v)
  start = max((v for v in bm.verts if (W @ v.co).x > .15 and (W @ v.co).z > .9), key=lambda v: (W @ v.co).z); seen, todo = {start}, [start]
  while todo:
    v = todo.pop()
    for o in at[key(v)] + [e.other_vert(v) for e in v.link_edges]:
      if o not in seen: seen.add(o); todo.append(o)
  return seen
bm = bmesh.new(); bm.from_mesh(body.data); axis = (J[-1] - J[0]).normalized(); size = (J[-1] - J[0]).length
for c in T['tube']['cuts']:
  vs = tube(bm); fs = {f for v in vs for f in v.link_faces}; es = {e for f in fs for e in f.edges}
  bmesh.ops.bisect_plane(bm, geom=list(vs) + list(es) + list(fs), plane_co=Wi @ (J[0] + axis * size * c), plane_no=(W.to_3x3().transposed() @ axis).normalized())
mine = tube(bm); bm.verts.index_update(); mine = [v.index for v in mine]; bm.to_mesh(body.data); bm.free()
moves.add_bones(rig, [(f'snorkel{i}', 'head' if not i else f'snorkel{i - 1}', p) for i, p in enumerate(J)])
G = [body.vertex_groups.new(name=f'snorkel{i}') for i in range(len(J))]; head = body.vertex_groups['head']; n = len(J) - 1
for i in mine:
  p = W @ body.data.vertices[i].co; u = (p - J[0]).dot(axis) / size * n - .5   # bone k carries the piece from joint k to k + 1, mixed halfway over each joint
  for g in [g.group for g in body.data.vertices[i].groups]: body.vertex_groups[g].remove([i])
  if u <= -.5 or (p - J[0]).dot(axis) < 0: head.add([i], 1, 'REPLACE'); continue
  a = min(n - 1, max(-1, math.floor(u))); f = min(1, max(0, u - a)); f = f * f * (3 - 2 * f); b = min(n - 1, a + 1)
  (G[a] if a >= 0 else head).add([i], 1 - f, 'REPLACE'); G[b].add([i], f if b != a else 1, 'ADD' if b == a else 'REPLACE')

# ---------- watch every clip. The files stand another way than her own, so everything is measured as "how far from standing still" ----------
ART = os.path.join(HERE, '..', 'art', 'snorkel'); REST = {b.name: rig.matrix_world @ b.matrix_local for b in rig.data.bones}; U = lambda m: m.to_3x3().normalized()
def watch(file):
  old, acts = set(bpy.data.objects), set(bpy.data.actions); sc.render.fps = 30; bpy.ops.wm.fbx_import(filepath=os.path.join(ART, file + '.fbx')); new = [o for o in bpy.data.objects if o not in old]; src = next(o for o in new if o.type == 'ARMATURE'); skin = next(o for o in new if o.type == 'MESH')
  A = np.array([(skin.matrix_world @ v.co)[:] for v in skin.data.vertices]); a, b = A.mean(0), RAW.mean(0); H = (RAW - b).T @ (A - a); u, _, vt = np.linalg.svd(H); d = np.diag([1, 1, np.sign(np.linalg.det(vt.T @ u.T))]); k = np.linalg.norm(A - a) / np.linalg.norm(RAW - b); G = Matrix((k * vt.T @ d @ u.T).tolist()).to_4x4(); G.translation = Vector(a) - G.to_3x3() @ Vector(b)
  act = src.animation_data.action; s, e = [round(x) for x in act.frame_range]; out = []
  for f in range(s, e + 1):
    sc.frame_set(f); D = {ours(b.name): (src.matrix_world @ b.matrix) @ (src.matrix_world @ src.data.bones[b.name].matrix_local).inverted() @ G for b in src.pose.bones}; h = REST['hips'].translation; out.append(({n: U(m) for n, m in D.items()}, D['hips'] @ h - h))
  for o in new: bpy.data.objects.remove(o, do_unlink=True)
  for x in [x for x in bpy.data.actions if x not in acts]: bpy.data.actions.remove(x)
  return out
seen = {c['from']: watch(c['from']) for c in T['clips'].values() if not c['from'].endswith('.glb')}

# ---------- game size, feet at 0 ----------
def bounds(): q = [body.matrix_world @ v.co for v in body.data.vertices]; return [min(p[i] for p in q) for i in range(3)], [max(p[i] for p in q) for i in range(3)]
bpy.context.view_layer.update(); lo, hi = bounds(); k = T['height'] / (hi[2] - lo[2]); rig.scale = [s * k for s in rig.scale]; bpy.context.view_layer.update(); lo, hi = bounds(); H = rig.matrix_world @ rig.data.bones['hips'].head_local
rig.location[0] -= H.x; rig.location[1] -= H.y; rig.location[2] -= lo[2]; bpy.context.view_layer.update()

# ---------- moves ----------
def borrow(file, clip):
  """a clip from another champion, bone by bone as turns away from how each of them stands"""
  old, acts = set(bpy.data.objects), set(bpy.data.actions); sc.render.fps = 30; bpy.ops.import_scene.gltf(filepath=os.path.join(ASSETS, file)); new = [o for o in bpy.data.objects if o not in old]; src = next(o for o in new if o.type == 'ARMATURE'); act = next(a for a in bpy.data.actions if a not in acts and a.name.split('.')[0].startswith(clip))
  for t in list(src.animation_data.nla_tracks): src.animation_data.nla_tracks.remove(t)
  moves.use(src, act); NEXT = {**{f'{a}{s}': f'{b}{s}' for s in 'LR' for a, b in (('arm', 'fore'), ('fore', 'hand'), ('leg', 'shin'), ('shin', 'foot'), ('foot', 'toe'))}}
  rest = lambda r, n: (r.matrix_world @ r.data.bones[n].matrix_local); joint = lambda r, n: rest(r, n).translation; U = lambda m: m.to_3x3().normalized(); fix = {}
  for a, b in NEXT.items(): fix[a] = (joint(rig, b) - joint(rig, a)).rotation_difference(joint(src, b) - joint(src, a)).to_matrix()   # arms and legs that stand another way
  k = joint(rig, 'hips').z / joint(src, 'hips').z; s, e = [round(x) for x in act.frame_range]; frames = []
  for f in range(s, e + 1): sc.frame_set(f); frames.append(({b.name: U(src.matrix_world @ b.matrix) @ U(rest(src, b.name)).transposed() for b in src.pose.bones}, ((src.matrix_world @ src.pose.bones['hips'].matrix).translation - joint(src, 'hips')) * k))
  for o in new: bpy.data.objects.remove(o, do_unlink=True)
  for a in [a for a in bpy.data.actions if a not in acts]: bpy.data.actions.remove(a)
  return [({n: d @ fix.get(n, Matrix.Identity(3)) for n, d in D.items()}, hip) for D, hip in frames]
S = rig.matrix_world.to_scale().x * 100; R = {b.name: b.matrix_local.to_3x3().normalized() for b in rig.data.bones}; I3 = Matrix.Identity(3); H0 = {b.name: rig.matrix_world @ b.head_local for b in rig.data.bones}; clips = {}
for n, c in T['clips'].items():
  fr = borrow(c['from'], n) if c['from'].endswith('.glb') else [(D, h * (rig.matrix_world.to_scale().x / .01)) for D, h in seen[c['from']]]; Z = Matrix.Rotation(math.radians(c.get('turn', 0)), 3, 'Z'); mid = sum((h for _, h in fr), Vector()) / len(fr); mid.z = 0
  clips[n] = [({b: Z @ d for b, d in D.items()}, Z @ (h - mid)) for D, h in fr]
def ease(t, a, b, r=.22): x = max(0, min(1, (t - a) / r + .5, (b - t) / r + .5)); return x * x * (3 - 2 * x)
def bend(n):
  """bend: turns a bone and all that hangs on it for a part of a clip, to keep a gun out of her head"""
  for x in T['clips'][n].get('bend', []):
    kids = set()
    for b in rig.data.bones:
      if b.name == x['bone'] or b.parent and b.parent.name in kids: kids.add(b.name)
    for f, (D, h) in enumerate(clips[n]):
      m = Matrix.Identity(3).to_quaternion().slerp(euler(x['turn']).to_quaternion(), ease(f / 30, *x['when'])).to_matrix()
      for b in kids & set(D): D[b] = m @ D[b]
def euler(r): return Matrix.Rotation(math.radians(r[2]), 3, 'Z') @ Matrix.Rotation(math.radians(r[1]), 3, 'Y') @ Matrix.Rotation(math.radians(r[0]), 3, 'X')
for n in clips: bend(n)
def stand(fr):
  """where every joint is in one picture of a clip: turn away from rest, place"""
  D, hip = fr; now, at = {}, {}
  for b in rig.data.bones: p = b.parent; now[b.name] = D.get(b.name, now[p.name] if p else I3); at[b.name] = at[p.name] + now[p.name] @ (H0[b.name] - H0[p.name]) if p else H0[b.name] + hip
  return now, at
palm = lambda at, s: (at['hand' + s] + at[{'L': 'Left', 'R': 'Right'}[s] + 'HandMiddle1'] * 2) / 3

# ---------- the guns. The pistol sits in her right hand. The sniper has a loose bone on her chest, so it can be on her back or in both hands ----------
def gun(name):
  old = set(bpy.data.objects); bpy.ops.wm.fbx_import(filepath=os.path.join(ART, name + '.fbx')); new = [o for o in bpy.data.objects if o not in old]; o = next(o for o in new if o.type == 'MESH'); o.data.transform(o.matrix_world); o.parent = None; o.matrix_world = Matrix(); o.data.uv_layers[0].name = body.data.uv_layers[0].name
  for x in new:
    if x != o: bpy.data.objects.remove(x, do_unlink=True)
  return o
def frame(rot, at): m = rot.to_4x4(); m.translation = at; return m
p = T['pistol']; now, at = stand(clips[p['fit'][0]][p['fit'][1]]); held = frame(euler(p['rot']), palm(at, 'R') + Vector(p['at'])); back = frame(now['handR'], at['handR']) ; toRest = frame(I3, H0['handR']) @ back.inverted() @ held   # where it would be if she stood still
pistol = gun('pistol'); pistol.data.transform(toRest @ Matrix.Scale(p['size'], 4) @ Matrix.Translation(-Vector(p['hold']))); q = toRest @ (p['size'] * (Vector(p['tip']) - Vector(p['hold'])))
moves.add_bones(rig, [('pistol', 'handR', toRest.translation), ('pistoltip', 'pistol', q)]); pistol.vertex_groups.new(name='pistol').add(list(range(len(pistol.data.vertices))), 1, 'REPLACE')
g = T['sniper']
def strap(b): a = math.radians(b['lean']); up = Vector((-math.sin(a), 0, math.cos(a))); X = Vector((0, 1, 0)); turn = Matrix((X, -up, X.cross(-up))).transposed(); return turn, frame(turn, Vector(b['at']) - turn @ (Vector(b['mid']) * g['size']))
onBack, bk = strap(g['back'])
sniper = gun('sniper'); edge = [v.co * g['size'] for v in sniper.data.vertices]; sniper.data.transform(bk @ Matrix.Scale(g['size'], 4)); moves.add_bones(rig, [('sniper', 'chest', bk.translation), ('snipertip', 'sniper', bk @ (Vector(g['tip']) * g['size']))]); sniper.vertex_groups.new(name='sniper').add(list(range(len(sniper.data.vertices))), 1, 'REPLACE')
for o, t in ((pistol, p['tex']), (sniper, g['tex'])):
  for m in o.data.materials:
    for nd in m.node_tree.nodes:
      if nd.type == 'TEX_IMAGE' and nd.image and nd.image.size[0] > t: nd.image.scale(t, t); nd.image.pack()
moves.join(body, [pistol, sniper]); R = {b.name: b.matrix_local.to_3x3().normalized() for b in rig.data.bones}; H0 = {b.name: rig.matrix_world @ b.head_local for b in rig.data.bones}
gR = Vector(g['grip']) * g['size']
def look(fwd, top): y = -fwd.normalized(); z = (top - y * top.dot(y)).normalized(); return Matrix((y.cross(z), y, z)).transposed()
def inHands(fr, roll):
  now, at = stand(fr); a, b = palm(at, 'R'), palm(at, 'L'); rot = look(b - a, now['handR'] @ roll) @ level; return frame(rot, a - rot @ gR)
fitN, fitA = stand(clips[g['fit'][0]][g['fit'][1]]); ready = fitN['handR'].transposed() @ Vector((0, 0, 1)); level = look(palm(fitA, 'L') - palm(fitA, 'R'), Vector((0, 0, 1))).transposed()   # dead level in that one picture
def sniperAt(n, fr):
  if T['clips'][n].get('sniper') == 'hands': return inHands(fr, ready)
  now, at = stand(fr); w = frame(now['chest'], at['chest']) @ frame(I3, H0['chest']).inverted() @ strap({**g['back'], **T['clips'][n].get('back', {})})[1]; low = min((w @ v).z for v in edge); w.translation.z -= min(0, low - 1); return w   # never through the street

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
      if m in fr[0]: key(m, (R[m].transposed() @ par.transposed() @ now[m] @ R[m]).to_quaternion(), fr[1] if m == 'hips' else None)
    w = sniperAt(name, fr); D = w.to_3x3().normalized() @ onBack.transposed(); C = now['chest']; key('sniper', (R['sniper'].transposed() @ C.transposed() @ D @ R['sniper']).to_quaternion(), C.transposed() @ (w.translation - at['chest']) - (H0['sniper'] - H0['chest']))
  ad.action = None
  for x in rig.pose.bones: x.matrix_basis = Matrix.Identity(4)
  return act
if '--low' in sys.argv:
  for lean in (40, 52, 65, 80, 90, 100):
    for z in (98, 108, 116):
      q = strap({**g['back'], 'lean': lean, 'at': [0, 17, z]})[1]; print('LOW', lean, z, [round(min((frame(stand(fr)[0]['chest'], stand(fr)[1]['chest']) @ frame(I3, H0['chest']).inverted() @ q @ v).z for v in edge)) for fr in clips['flair'][::3]])
made = {n: write(n, fr) for n, fr in clips.items()}; sc.render.fps = 24; ad = rig.animation_data_create()
for t in list(ad.nla_tracks): ad.nla_tracks.remove(t)

for m, a in made.items(): tr = ad.nla_tracks.new(); tr.name = m; tr.strips.new(m, 0, a)
img = next(i for i in bpy.data.images if i.size[0] and i.name.endswith('.png') and 'base_color' in i.name and i.users)
if max(img.size) > T['tex']: img.scale(T['tex'], T['tex'])
img.pack(); bpy.ops.object.select_all(action='DESELECT'); rig.select_set(True); body.select_set(True); out = os.path.join(ASSETS, 'snorkel.glb')
bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', use_selection=True, export_animations=True, export_nla_strips=True, export_yup=True, export_image_format='AUTO')
info = trim.run(out, {n: {**c, 'fps': 30} for n, c in T['clips'].items()}, {}, T)
json.dump({'name': 'snorkel', 'file': 'snorkel.glb', 'tris': sum(len(p.vertices) - 2 for p in body.data.polygons), 'trisBefore': 9520, 'tex': T['tex'], 'height': T['height'], 'bones': len(rig.data.bones), 'clips': sorted(info), 'events': T['events'], 'speed': T['speed'], 'note': 'The snorkel swings by itself (public/dangle.js). The pistol and the sniper have their own bones. Run borrowed from Eon until she has her own'}, open(os.path.join(ASSETS, 'snorkel.json'), 'w'), indent=1)
print('BUILT', os.path.getsize(out), info, len(mine), 'tube points', img.size[:])
import subprocess; subprocess.run([sys.executable, os.path.join(HERE, 'extra.py')], check=True)   # the two moves made from these
