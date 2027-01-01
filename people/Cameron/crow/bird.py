"""Makes public/assets/held/crowbird.glb, the small crow on the cowgirl's hat, from Cameron's Tripo model. public/fx/crow-bird.js plays it.
Run: python3 bird.py     Needs: pip install bpy numpy pillow
The raw file is in people/Cameron/art/crow/bird/, off GitHub. Its own bones are not used: new ones here, so the wings can fold.

The model stands on 0 with its wings spread, feathers down. It is 1 long in the raw file and faces -y, its left is +x.
  body > head, tail, wingL > midL > tipL (shoulder, elbow, fingers), thighL > footL, and the same for R
Every move is a function of time below, written with turns of the bones as seen from the crow at rest, in degrees:
  (pitch, roll, yaw)   pitch: nose or tip up. roll: its left side up. yaw: to its left
  A wing: fold 0 spread to 1 closed along its side, flap: tip up, sweep: tip back, twist: front edge up. Given for both wings at once, or for one
Loops (sit, fly, glide) end where they start."""
import bpy, glob, json, math, os, sys
import numpy as np
from PIL import Image
from mathutils import Matrix, Quaternion, Vector
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, '..', '..', '..'); ART = os.path.join(HERE, '..', 'art', 'crow', 'bird')
SIZE, TEX, FPS = 40, 512, 30; WIDE = 1.4; LIGHT = .74                                        # game units for 1 of the raw file (the crow is .72 long and .6 high), the picture, pictures a second. WIDE: open wings are that much bigger, or they are too small to read from the match camera. LIGHT: under 1 makes the picture lighter, as it came the crow was one black spot in a match
soft = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(min(1, max(0, (x - a) / (b - a))))

# ---------- bones: where they start. Left side, the right is its mirror ----------
MID = {'body': (None, (0, 0, .24)), 'head': ('body', (0, -.03, .385)), 'tail': ('body', (0, .115, .215))}
SIDE = {'wing': ('body', (.118, -.072, .375)), 'mid': ('wing', (.235, -.072, .375)), 'tip': ('mid', (.35, -.072, .37)), 'thigh': ('body', (.075, -.03, .15)), 'foot': ('thigh', (.075, -.03, .07))}
def hold(p, part):                                                  # which bones a corner follows, by the part of the model it is in
  s = 'L' if p.x > 0 else 'R'; x = abs(p.x)
  if part == 'wing': a, b = soft(.20, .27, x), soft(.325, .375, x); return [('wing' + s, 1 - a), ('mid' + s, a - b), ('tip' + s, b)]
  if part == 'leg': a = soft(.10, .05, p.z); return [('thigh' + s, 1 - a), ('foot' + s, a)]
  if part == 'tail': return [('tail', 1)]
  a = 1 if p.y < -.165 and p.z > .36 else soft(.35, .43, p.z); return [('head', a), ('body', 1 - a)]

def bring():
  bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.fbx(filepath=glob.glob(os.path.join(ART, '*.fbx'))[0])
  o = next(o for o in bpy.data.objects if o.type == 'MESH'); me = o.data; me.transform(o.matrix_world); o.parent = None; o.modifiers.clear(); o.matrix_world = Matrix.Identity(4); o.vertex_groups.clear(); o.name = me.name = 'crowbird'
  for q in [q for q in bpy.data.objects if q is not o]: bpy.data.objects.remove(q)
  for a in list(bpy.data.actions): bpy.data.actions.remove(a)
  pic = Image.open(glob.glob(os.path.join(ART, '*.fbm', '*.png'))[0]).convert('RGB').resize((TEX, TEX), Image.LANCZOS)
  img = bpy.data.images.new('crowbird', TEX, TEX); q = np.ones((TEX, TEX, 4), np.float32); q[:, :, :3] = (np.asarray(pic.transpose(Image.FLIP_TOP_BOTTOM), np.float32) / 255) ** LIGHT; img.pixels[:] = q.ravel(); img.pack()
  mat = bpy.data.materials.new('crowbird'); mat.use_nodes = True; nt = mat.node_tree; tex = nt.nodes.new('ShaderNodeTexImage'); tex.image = img; nt.links.new(tex.outputs['Color'], nt.nodes['Principled BSDF'].inputs['Base Color']); me.materials.clear(); me.materials.append(mat)
  return o

def bones(o):
  rig = bpy.data.objects.new('bird', bpy.data.armatures.new('bird')); bpy.context.scene.collection.objects.link(rig); bpy.context.view_layer.objects.active = rig; bpy.ops.object.mode_set(mode='EDIT')
  every = {**MID, **{n + s: (p if p == 'body' else p + s, (x * k, y, z)) for s, k in (('L', 1), ('R', -1)) for n, (p, (x, y, z)) in SIDE.items()}}
  for n, (p, at) in every.items():                                   # every bone stands straight up, so its own directions are those of the model
    b = rig.data.edit_bones.new(n); b.head = Vector(at) * SIZE; b.tail = b.head + Vector((0, 0, 2)); b.roll = 0; b.parent = rig.data.edit_bones[p] if p else None
  bpy.ops.object.mode_set(mode='OBJECT'); me = o.data
  P = [v.co.copy() for v in me.vertices]; near = [[] for _ in P]; done = {}
  for e in me.edges: a, b = e.vertices; near[a].append(b); near[b].append(a)
  for i in range(len(P)):
    if i in done: continue
    todo, got = [i], []; done[i] = 1
    while todo:
      a = todo.pop(); got.append(a)
      for b in near[a]:
        if b not in done: done[b] = 1; todo.append(b)
    hi, lo = max(P[a].z for a in got), min(P[a].z for a in got); wide = max(abs(P[a].x) for a in got)
    part = 'wing' if wide > .4 else 'leg' if lo < .05 else 'body' if hi > .5 else 'tail'
    for a in got:
      for n, w in hold(P[a], part):
        if w > .004: (o.vertex_groups.get(n) or o.vertex_groups.new(name=n)).add([a], w, 'REPLACE')
  me.transform(Matrix.Scale(SIZE, 4)); o.parent = rig; m = o.modifiers.new('bird', 'ARMATURE'); m.object = rig
  return rig

# ---------- turning: everything in the directions of the model ----------
def turn(pitch=0, roll=0, yaw=0): r = math.radians; return Quaternion((0, 0, 1), r(yaw)) @ Quaternion((1, 0, 0), r(-pitch)) @ Quaternion((0, 1, 0), r(-roll))
def wing(s, fold=0, flap=0, sweep=0, twist=0, bend=0):
  """the three joints of a wing. Spread for flying the feathers point back, closed they point down along its side"""
  k = 1 if s == 'L' else -1; r = math.radians
  X, Y, Z = (Vector(v) for v in ((1, 0, 0), (0, 1, 0), (0, 0, 1)))
  air = Quaternion(Y, r(-flap) * k) @ Quaternion(Z, r(sweep) * k) @ Quaternion(X, r(84 - twist))             # feathers back, then swept, then flapped
  shut = Quaternion(X, r(-26)) @ Quaternion(Z, r(97) * k) @ Quaternion(X, r(-8))                         # tip back and down, flat against its side
  a = air.slerp(shut if air.dot(shut) > 0 else -shut, fold)
  b = Quaternion(Y, r(-bend) * k); c = Quaternion(Y, r(-bend * 1.25) * k)                                  # elbow and fingers trail behind the flap
  # closing, the elbow bends before the wing lies down, so it does not sweep through the air in one piece
  z = math.sin(math.pi * min(1, max(0, fold))); b = Quaternion(Z, r(-38 * z) * k) @ b; c = Quaternion(Z, r(62 * z) * k) @ c
  return {'wing' + s: a, 'mid' + s: b, 'tip' + s: c, 'big' + s: 1 + (WIDE - 1) * (1 - min(1, max(0, fold)))}
def pose(at=(0, 0, 0), body=(), head=(), tail=(), legs=0, feet=None, w={}, L=None, R=None):
  """at: how far the body moves (raw units). legs: 0 standing, 1 tucked up under the tail. feet: 1 they stay on the ground whatever the body does"""
  q = {'body': turn(*body), 'head': turn(*head), 'tail': turn(*tail), 'at': Vector(at)}
  for s in 'LR': q.update(wing(s, **{**w, **((L if s == 'L' else R) or {})}))
  for s in 'LR': q['thigh' + s] = turn(-75 * legs); q['foot' + s] = turn(-25 * legs)
  q['feet'] = feet; return q
wave = lambda t, n=1, lag=0: math.sin(math.tau * (t * n - lag))
def track(t, *keys):                                                 # [(time, value)]: eases from one to the next
  for (a, u), (b, v) in zip(keys, keys[1:]):
    if t <= b: k = soft(a, b, t); return [x + (y - x) * k for x, y in zip(u, v)] if isinstance(u, (tuple, list)) else u + (v - u) * k
  return keys[-1][1]

# ---------- the moves ----------
LOW = -.05                                                            # how deep it sits on its legs
def sit(t):
  """9 seconds on the hat: it breathes, looks about in quick jerks like a real bird, ruffles its wings once, flicks its tail and bobs"""
  b = wave(t, 3 / 9) * .5 + .5
  look = track(t, (0, (0, 0, 0)), (.9, (0, 0, 0)), (1.0, (4, 0, 38)), (1.9, (4, 0, 38)), (1.99, (-4, 20, 30)), (2.9, (-4, 20, 30)), (3.0, (2, 0, -42)), (3.9, (2, 0, -42)), (4.0, (-26, 0, -48)), (4.35, (-26, 0, -48)), (4.45, (2, 0, -12)),
    (5.6, (2, 0, -12)), (5.7, (16, 0, 0)), (6.2, (16, 0, 0)), (6.3, (-2, -22, -8)), (7.2, (-2, -22, -8)), (7.3, (0, 0, 22)), (8.3, (0, 0, 22)), (8.42, (0, 0, 0)), (9, (0, 0, 0)))
  ruff = track(t, (0, 0), (5.0, 0), (5.15, 1), (5.65, 1), (5.9, 0), (9, 0)); sh = ruff * math.sin(t * 46)
  flick = track(t, (0, 0), (2.3, 0), (2.38, 1), (2.5, -.3), (2.6, .8), (2.8, 0), (7.6, 0), (7.68, 1), (7.85, 0), (9, 0)); dip = track(t, (0, 0), (3.95, 0), (4.1, 1), (4.35, 1), (4.5, 0), (9, 0))
  return pose(at=(0, 0, LOW + .006 * b - .01 * dip + .012 * ruff), body=(8 + 1.5 * b - 9 * dip + 5 * ruff, sh * 3, track(t, (0, 0), (2.95, 0), (3.1, -7), (4.5, -7), (4.65, 0), (9, 0))), head=(look[0] - 6, look[1] + sh * 6, look[2]), tail=(-4 + 16 * flick + 8 * ruff, sh * 5, 0), feet=1,
    w={'fold': 1 - .16 * ruff - .01 * b}, L={'fold': 1 - ruff * (.15 + .05 * math.sin(t * 46))}, R={'fold': 1 - ruff * (.15 - .05 * math.sin(t * 46))})
def beat(p, big=1, **k):                                             # one beat of the wings, p from 0 to 1: down fast and wide, up with bent wings
  p %= 1; d = .56; x = math.cos(math.pi * p / d) if p < d else -math.cos(math.pi * (p - d) / (1 - d)); up = 0 if p < d else math.sin(math.pi * (p - d) / (1 - d)); push = math.sin(math.pi * p / d) if p < d else 0
  return dict(flap=(10 + 46 * x) * big, bend=(-34 * up + 15 * push) * big, twist=-16 * push + 20 * up, sweep=6 - 12 * push + 16 * up, fold=.14 * up, **k), push, up
def fly(t):                                                          # two beats
  w, push, up = beat(t / .36); h = wave(t / .36, 1, .08)
  return pose(at=(0, 0, .035 * -math.cos(math.tau * (t / .36 - .06)) * -1), body=(-46 + 3 * h, 0, 0), head=(40 - 3 * h, 0, 0), tail=(14 + 5 * h, 0, 0), legs=1, w=w)
def glide(t):                                                        # wings held out, small corrections
  a, b = wave(t / 2), wave(t / 2, 2, .2)
  return pose(at=(0, 0, .01 * a), body=(-50, 3 * b, 0), head=(44, -3 * b, 5 * a), tail=(10, 7 * a, 0), legs=1, w=dict(flap=13 + 2 * b, bend=5 + 2 * a, sweep=7), L=dict(twist=3 * a), R=dict(twist=-3 * a))
def off(t):
  """takes off: a look up, deep into the knees with the wings coming open, then the jump on the first beat. It leaves the hat at .30"""
  c = track(t, (0, 0), (.2, 1), (.3, 0), (.7, 0)); go = soft(.2, .34, t); op = soft(.07, .2, t); w, push, up = beat((t - .2) / .25, 1.12); w['fold'] = max(w['fold'] if t > .2 else 0, 1 - op)
  if t < .2: w.update(flap=62 * op, bend=0, twist=0, sweep=0)
  b = track(t, (0, 8), (.2, -14), (.34, 30), (.7, -46))
  return pose(at=(0, -.02 * c, LOW * (1 - soft(.2, .3, t)) - .03 * c), body=(b, 0, 0), head=(track(t, (0, -6), (.1, 14), (.22, 20), (.34, -6), (.7, 40)), 0, 0), tail=(track(t, (0, -4), (.2, 22), (.34, -28), (.7, 14)), 0, 0), legs=soft(.34, .6, t), feet=1 - soft(.25, .31, t), w=w)
def land(t):
  """comes in: brakes with its body upright and its wings wide, feet first. They touch at .45, then it sinks in, wobbles once and folds up. It ends where sit starts"""
  br = track(t, (0, 0), (.22, 1), (.42, 1), (.6, 0), (1.15, 0)); w, push, up = beat(.1 + t / .2, .62); still = soft(.42, .56, t); shut = soft(.62, .95, t)
  w = {k: v * (1 - still) + dict(flap=46, bend=-10, twist=10, sweep=12, fold=0).get(k, 0) * still for k, v in w.items()}; w['flap'] += 10 * br; w['twist'] += 22 * br; w['fold'] = w['fold'] + (1 - w['fold']) * shut
  sink = track(t, (0, 0), (.44, 0), (.54, 1), (.74, -.15), (.9, 0), (1.15, 0)); wob = math.sin((t - .45) * 15) * math.exp(-(t - .45) * 5) if t > .45 else 0
  return pose(at=(0, 0, LOW * soft(.5, .9, t) - .05 * sink), body=(track(t, (0, -46), (.22, 38), (.42, 30), (.58, -8), (.8, 11), (1.0, 8), (1.15, 8)) + 5 * wob, 4 * wob, 0), head=(track(t, (0, 40), (.22, -34), (.42, -30), (.58, 6), (.8, -8), (1.15, -6)) - 4 * wob, 0, 0),
    tail=(track(t, (0, 14), (.22, -40), (.42, -34), (.58, 26), (.8, -8), (1.15, -4)), 0, 0), legs=track(t, (0, 1), (.28, -.35), (.42, -.2), (.5, 0), (1.15, 0)), feet=soft(.43, .47, t), w=w)
MOVES = {'sit': (sit, 9), 'off': (off, .7), 'fly': (fly, .72), 'glide': (glide, 2), 'land': (land, 1.15)}

# ---------- poses to keys ----------
def bake(rig):
  ad = rig.animation_data_create(); B = {b.name: b for b in rig.data.bones}; rest = {n: b.matrix_local.to_quaternion() for n, b in B.items()}; at = {n: b.head_local.copy() for n, b in B.items()}
  for b in rig.pose.bones: b.rotation_mode = 'QUATERNION'
  for name, (f, long) in MOVES.items():
    n = round(long * FPS); act = bpy.data.actions.new('use_' + name); ad.action = act; last = {}
    for i in range(n + 1):
      q = f(i / FPS); ground = q.pop('feet') or 0; move = q.pop('at') * SIZE
      for s in 'LR':                                                 # feet that stand: the leg goes from the moved hip back to where the foot is
        if ground <= 0: continue
        hip = at['body'] + move + q['body'] @ (at['thigh' + s] - at['body']); way = at['foot' + s] - hip; was = at['foot' + s] - at['thigh' + s]
        t = q['body'].inverted() @ was.rotation_difference(way); q['thigh' + s] = q['thigh' + s].slerp(t, ground); q['foot' + s] = q['foot' + s].slerp((q['body'] @ q['thigh' + s]).inverted(), ground)
        q['slip' + s] = (way.length - was.length) * ground           # and it gets that much longer or shorter, hidden in the feathers
      for bn in B:
        p = rig.pose.bones[bn]; r = rest[bn]; v = r.inverted() @ q[bn] @ r
        if bn in last and v.dot(last[bn]) < 0: v = -v
        last[bn] = v; p.rotation_quaternion = v; p.keyframe_insert('rotation_quaternion', frame=i)
      for s in 'LR': p = rig.pose.bones['wing' + s]; p.scale = (q['big' + s],) * 3; p.keyframe_insert('scale', frame=i)
      p = rig.pose.bones['body']; p.location = rest['body'].inverted() @ move; p.keyframe_insert('location', frame=i)
      for s in 'LR': p = rig.pose.bones['foot' + s]; d = at['foot' + s] - at['thigh' + s]; p.location = rest['foot' + s].inverted() @ (d.normalized() * q.get('slip' + s, 0)); p.keyframe_insert('location', frame=i)
    ad.action = None; tr = ad.nla_tracks.new(); tr.name = name; st = tr.strips.new(name, 0, act)
    if not st.action_slot: st.action_slot = act.slots[0]
  for b in rig.pose.bones: b.matrix_basis.identity()

if __name__ == '__main__':
  bpy.context.scene.render.fps = FPS; o = bring(); bpy.context.scene.render.fps = FPS; rig = bones(o); bake(rig); out = os.path.join(ROOT, 'public', 'assets', 'held', 'crowbird.glb')
  bpy.ops.object.select_all(action='SELECT')
  bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', export_animations=True, export_animation_mode='NLA_TRACKS', export_apply=True, export_yup=True, export_image_format='JPEG', export_image_quality=90, export_optimize_animation_size=True)
  print('BUILT', os.path.getsize(out), sum(len(p.vertices) - 2 for p in o.data.polygons), {n: m[1] for n, m in MOVES.items()})
