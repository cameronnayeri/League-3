"""Makes public/assets/crow.glb, the cowgirl, from Cameron's Tripo model, public/assets/held/repeater.glb, her gun, and held/pistol.glb, the pistol of her second Q. She has no name yet: crow is the key.
Run: python3 build.py [body] [gun] [pistol]     all without a word.     Needs: pip install bpy numpy pillow scipy
The raw files stay in people/Cameron/art/crow/, off GitHub: crow/ and repeater/, the two Tripo exports as they came (an .fbx and its picture), and tripo/body_front.png, the picture she was made from.
What was wrong with the model and is put right here: the spurs were loose scraps (new ones), daylight between her hair and her hat, no eyes behind the fringe and hair painted on her cheeks, the holster hung in the air,
and the braid, the spurs and the holster moved with the wrong bones.
tune.json: height in game units, hat counted. shape.head, shape.hands (1 is as Tripo made it. Other hands move the guns too: their places in public/holds.js are in the hand's own size). shape.toes: her feet were built pointing outward by this many degrees. front: where she is in the picture, in pixels. fringe: corners of her hair that moved up, so her eyes show.
brim: how wide the hat is next to how Tripo made it. The hat is painted in face(): BAND is how high its blue band goes. hair: where the bones of the braid stand, top to tip. wheat: the stalk in her mouth. holster: how far it moves in. braid: how far out the braid hangs, so it lies on her coat. cape: her coat, see cape.py. These places are in the size of the raw file: 1 is her height, she faces -y.
clips: her walk, Cameron's Mixamo move with the rifle, in people/Cameron/art/crow/moves/ (move: which file there. The body's own file has an older walk without a gun. chin: how far her head comes up in it, in degrees, or the hat hides her from above. toes: how far each foot turns inward in it, left and right, shape.toes counted. Left out, it is just that. ease: see point(). stay and out: see moves.py and the drunk folder). speed: how fast she moves when it plays as recorded, higher is slower. repeater: how long the gun is, in the units of her bones, which are 2 game units each. Her idle and her shot are key poses in moves.json.
tumble, under clips: a move that goes head over heels (her E, moves/dive-roll.fbx, Mixamo's Running Dive Roll): the picture it starts at, the one where she is back on her feet, and its last. events: the second of each cut move at which the game's moment falls, for the roll the end of the dash.
public/hair.js swings the braid (bones hair0_0 and on) and the wheat (wheat0_0 and on), so neither gets keys."""
import bpy, bmesh, glob, json, math, os, sys
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage
from mathutils import Matrix, Quaternion, Vector
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, '..', '..', '..'); ASSETS = os.path.join(ROOT, 'public', 'assets'); ART = os.path.join(HERE, '..', 'art', 'crow')
sys.path[:0] = [os.path.join(ROOT, 'tools', 'blender'), os.path.join(HERE, '..', 'smokey')]
import moves, trim, cape
T = json.load(open(os.path.join(HERE, 'tune.json'))); FPS = 30; moves.GUNS = T.get('guns', {})
NAMES = {'Hips': 'hips', 'Spine': 'spine', 'Spine1': 'spine1', 'Spine2': 'chest', 'Neck': 'neck', 'Head': 'head', 'Shoulder': 'shoulder', 'Arm': 'arm', 'ForeArm': 'fore', 'Hand': 'hand', 'UpLeg': 'leg', 'Leg': 'shin', 'Foot': 'foot', 'ToeBase': 'toe'}
def ours(n):
  k = n.split(':')[-1]
  for side, s in (('Left', 'L'), ('Right', 'R')):
    if k.startswith(side) and k[len(side):] in NAMES: return NAMES[k[len(side):]] + s
  return NAMES.get(k, k)
soft = lambda x: (lambda t: t * t * (3 - 2 * t))(min(1, max(0, x)))
hexed = lambda h: tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))

def bring(folder):                                                  # a Tripo export, and its picture as rows from the bottom up
  bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.fbx(filepath=glob.glob(os.path.join(ART, folder, '*.fbx'))[0])
  return next(o for o in bpy.data.objects if o.type == 'MESH'), Image.open(glob.glob(os.path.join(ART, folder, '*.fbm', '*.png'))[0]).convert('RGB')
def paper(body, pic, name):                                         # the picture goes on, and nothing else
  img = bpy.data.images.new(name, *pic.size); q = np.ones((pic.size[1], pic.size[0], 4), np.float32); q[:, :, :3] = np.asarray(pic.transpose(Image.FLIP_TOP_BOTTOM), np.float32) / 255; img.pixels[:] = q.ravel(); img.pack()
  mat = bpy.data.materials.new(name); mat.use_nodes = True; nt = mat.node_tree; tex = nt.nodes.new('ShaderNodeTexImage'); tex.image = img; nt.links.new(tex.outputs['Color'], nt.nodes['Principled BSDF'].inputs['Base Color'])
  body.data.materials.clear(); body.data.materials.append(mat)
def save(out): bpy.ops.object.select_all(action='SELECT'); bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', export_animations=True, export_animation_mode='NLA_TRACKS', export_apply=True, export_yup=True, export_image_format='JPEG', export_image_quality=90)

# small squares of plain color in a corner of the picture nothing uses. Everything made here takes its color from one
SWATCH = {'steel': '#8d919c', 'iron': '#4b4d57', 'hair': '#0d0d0d', 'stalk': T['wheat']['colors'][0], 'ear': T['wheat']['colors'][1]}
spot = lambda n: ((212 + 16 * list(SWATCH).index(n)) / 1024, 1 - 6 / 1024)

# ---------- her face: the skin is painted again from the picture she was made from, without the hair in front of it ----------
def face(body, pic):
  F = T['front']; src = Image.open(os.path.join(ART, F['picture'])).convert('RGB'); box = (640, 240, 896, 400); k = 4
  a = np.asarray(src.crop(box).resize(((box[2] - box[0]) * k, (box[3] - box[1]) * k), Image.LANCZOS), float); H, W = a.shape[:2]; at = lambda x, y: ((x - box[0]) * k, (y - box[1]) * k)
  lum = a.max(2); dark = lum < 78; keep = Image.new('L', (W, H)); d = ImageDraw.Draw(keep)
  for x0, y0, x1, y1 in ((692, 282, 741, 306), (791, 282, 851, 309)): d.rectangle([*at(x0, y0), *at(x1, y1)], fill=255)   # her eyes
  bang = Image.new('L', (W, H)); ImageDraw.Draw(bang).polygon([at(*p) for p in ((700, 240), (770, 218), (786, 268), (793, 296), (810, 334), (792, 328), (757, 304), (739, 287), (722, 264))], fill=255)
  lab, n = ndimage.label(dark); big = np.isin(lab, 1 + np.flatnonzero(ndimage.sum(dark, lab, range(1, n + 1)) > 700))          # nostrils and freckles are small
  hair = (big & (np.asarray(keep) == 0)) | (np.asarray(bang) > 0); blue = (a[:, :, 2] > a[:, :, 0]) & (np.asarray(keep) == 0); pale = lum > 225
  ys = np.arange(H)[:, None] / k + box[1]; hair |= (ys < 281) & (lum < 110)
  bad = ndimage.binary_dilation(hair | blue | pale, iterations=9) & ~((np.asarray(keep) > 0) & (np.asarray(bang) == 0)); ok = (~bad).astype(float)
  fill = np.zeros_like(a); left = np.ones((H, W), bool)
  for s in (10, 30, 90):
    w = ndimage.gaussian_filter(ok, s); use = left & (w > .08)
    for c in range(3): fill[:, :, c][use] = (ndimage.gaussian_filter(a[:, :, c] * ok, s) / np.maximum(w, 1e-6))[use]
    left &= ~use
  fill[left] = (150, 108, 86); edge = ndimage.gaussian_filter(bad.astype(float), 2)[:, :, None]; a = a * (1 - edge) + fill * edge
  out = np.asarray(pic, float).copy(); N = pic.size[0]; M = body.matrix_world; uv = body.data.uv_layers.active.data
  def each(p):                                                      # every dot of the picture on this face, and how it lies between the corners
    q = np.array([[uv[l].uv.x * N - .5, (1 - uv[l].uv.y) * N - .5] for l in p.loop_indices]); P = np.array([M @ body.data.vertices[i].co for i in p.vertices])
    for j in range(1, len(q) - 1):
      t, V = q[[0, j, j + 1]], P[[0, j, j + 1]]; lo, hi = np.floor(t.min(0)).astype(int) - 2, np.ceil(t.max(0)).astype(int) + 3; xs, ys = np.meshgrid(np.arange(lo[0], hi[0]), np.arange(lo[1], hi[1])); D = np.linalg.det(np.array([t[1] - t[0], t[2] - t[0]]))
      if abs(D) < 1e-6: continue
      u = ((xs - t[0, 0]) * (t[2, 1] - t[0, 1]) - (ys - t[0, 1]) * (t[2, 0] - t[0, 0])) / D; v = ((ys - t[0, 1]) * (t[1, 0] - t[0, 0]) - (xs - t[0, 0]) * (t[1, 1] - t[0, 1])) / D; slack = 2 / math.sqrt(abs(D)); m = (u > -slack) & (v > -slack) & (u + v < 1 + slack) & (xs >= 0) & (ys >= 0) & (xs < N) & (ys < N)
      u, v = u[m], v[m]; yield xs[m], ys[m], V[0] + u[:, None] * (V[1] - V[0]) + v[:, None] * (V[2] - V[0])
  for p in body.data.polygons:
    if p.index in SKIN:
      for xs, ys, P in each(p):
        px, py = at(P[:, 0] * F['tall'] + F['middle'], F['floor'] - P[:, 2] * F['tall']); px, py = np.clip(px, 0, W - 1), np.clip(py, 0, H - 1)
        for c in range(3): out[ys, xs, c] = ndimage.map_coordinates(a[:, :, c], [py, px], order=1)
    elif p.index in FRINGE:
      n = (M.to_3x3() @ p.normal).normalized(); g = 8 + 7 * max(0, n.z) + 5 * max(0, -n.x)
      for xs, ys, P in each(p): out[ys, xs] = (g, g, g * 1.08)
  # her hat is painted new: the picture's blue ran all over the brim. Ink black, and the blue band only on the wall of the crown, up to BAND
  tone = lambda c, k: np.array(c) * k[:, None]
  for p in body.data.polygons:
    if p.index not in BRIM and p.index not in WALL and p.index not in CROWN: continue
    n = (M.to_3x3() @ p.normal).normalized()
    for xs, ys, P in each(p):
      r, z = np.hypot(P[:, 0], P[:, 1]), P[:, 2]
      if p.index in BRIM: out[ys, xs] = tone((31, 34, 47), (.62 + .38 * np.clip((r - .085) / .05, 0, 1)) * (1 - .18 * np.clip((r / max(r.max(), .1) - .7) / .3, 0, 1)) * (.8 if n.z < .5 else 1))
      elif p.index in CROWN: out[ys, xs] = tone((33, 36, 50), .72 + .28 * np.clip((r - .01) / .06, 0, 1))
      else: k = .86 + .14 * np.clip((z - .91) / .03, 0, 1) - .1 * abs(n.y); out[ys, xs] = np.where((z < BAND)[:, None], tone((44, 98, 222), k), tone((29, 32, 44), .8 + .2 * np.clip((z - BAND) / .04, 0, 1)))
  return Image.fromarray(out.clip(0, 255).astype(np.uint8))
BAND = .938
BRIM = {143, 455, 647, 648, 650, 743, 889, 902, 904, 997, 645, 646, 649, 741, 742, 888, 905, 906, 998, 999}; WALL = {661, 662, 663, 751, 900, 901, 903, 996}; CROWN = set(range(213, 221))
SKIN = {436, 174, 439, 176, 211, 208, 426, 438, 183, 209, 893, 658, 425, 184, 896, 659, 424, 193, 200, 199, 196, 197, 194, 198, 180, 181, 195, 182}   # faces of the raw model
FRINGE = {890, 190, 187, 186, 189, 192, 433, 432, 654, 185, 892, 434, 655, 163, 653, 201, 898, 660, 435, 897, 652}

# ---------- a move in which she goes head over heels: the turn is taken out of it and written down next to the model (tumble in crow.json), and world.js turns her while it plays.
# So her coat and her braid, which swing in the room, hang on somebody upright and roll along, instead of being whipped round. Also keeps her on her spot, the dash of the game carries her ----------
TUMBLE = {}
def upright(sc, src, hip, pivot, f0, cut):                          # cut: [from, back on her feet, to], in pictures of the file
  neck = next(b for b in src.pose.bones if b.name.endswith('Neck')); lean, spot, last = [], [], 0
  for f in range(f0, f0 + cut[2] + 1):
    sc.frame_set(f); a = (src.matrix_world @ hip.matrix).translation; u = (src.matrix_world @ neck.matrix).translation - a; x = math.atan2(-u.y, u.z); last += (x - last + math.pi) % math.tau - math.pi; lean.append(last); spot.append(a.copy())
  s, e = lean[cut[0]], lean[cut[1]]; far = []; most = 0
  for i, x in enumerate(lean): most = max(most, min(1, (x - s) / (e - s))) if i > cut[0] else 0; far.append(most * math.tau)
  TUMBLE['far'] = [round(x, 3) for x in far[cut[0]:]]
  def each(i):
    i = min(i, cut[2]); to = Vector((pivot.x, pivot.y, spot[i].z)); return Matrix.Translation(pivot) @ Matrix.Rotation(-far[i], 4, 'X') @ Matrix.Translation(-pivot) @ Matrix.Translation(to - spot[i])
  return [each(i) for i in range(400)]

def point(rig, act, deg, ease=1):
  """A recorded move on feet that shape.toes turned: the soles stay exactly as recorded, and each foot turns inward round the line that stands on its sole, so a flat foot stays flat. deg: how far from where they pointed before, [left, right].
  ease: how much is left of a foot tipping further than 20 degrees up or down, or the toes of a foot in the air go through the street"""
  if ease != 1: moves.use(rig, act)
  for side, d in zip('LR', deg):
    n = 'foot' + side; axis = rig.data.bones[n].matrix_local.to_3x3().normalized().transposed() @ rig.matrix_world.to_3x3().normalized().transposed() @ Vector((0, 0, 1)); s = -1 if side == 'L' else 1
    back, to = Quaternion(axis, math.radians(-s * T['shape'].get('toes', 0))), Quaternion(axis, math.radians(s * d))
    cs = sorted((c for c in moves.curves(act) if c.data_path == f'pose.bones["{n}"].rotation_quaternion'), key=lambda c: c.array_index); keys = [back @ Quaternion([c.keyframe_points[i].co.y for c in cs]) @ to for i in range(len(cs[0].keyframe_points))]
    if ease != 1:
      R = rig.matrix_world.to_3x3().normalized() @ rig.data.bones[n].matrix_local.to_3x3().normalized(); pb = rig.pose.bones; up = pb[n].parent; rest = rig.data.bones[n].parent.matrix_local.to_3x3().normalized().transposed() @ rig.data.bones[n].matrix_local.to_3x3().normalized()
      for i, k in enumerate(cs[0].keyframe_points):
        bpy.context.scene.frame_set(round(k.co.x)); now = rig.matrix_world.to_3x3().normalized() @ up.matrix.to_3x3().normalized() @ rest @ keys[i].to_matrix() @ R.transposed(); tip = math.degrees(math.asin(max(-1, min(1, (now @ Vector((0, -1, 0))).z))))
        if abs(tip) > 20: keys[i] = keys[i] @ Quaternion(R.transposed() @ Vector((1, 0, 0)), math.radians((abs(tip) - 20) * (1 - ease) * (1 if tip > 0 else -1)))
    for c in cs:
      for k, q in zip(c.keyframe_points, keys): k.co.y = k.handle_left.y = k.handle_right.y = q[c.array_index]
      c.update()

def arms(rig, src, name, how):
  """Another move with arms of its own, for her walk with the pistol: "over" is the move. handL, handR: where the hands are, seen from the middle of her shoulders [left, forward, up].
  swingL, swingR: how far each swings, forward when the leg on the other side is. jog: how much each hand bounces on top of her body, a moment after it, 0 to 1, [left, right]. calm: how much of the bounce of her body the left hand leaves out, 0 to 1. lean: how the chest is turned, like in fix(). elbows, grips and guns as in moves.py"""
  a = src.copy(); sc = bpy.context.scene; f0, f1 = [round(x) for x in a.frame_range]; ps = moves.Poser(rig); ps.grow = 1; I = Matrix.Identity(3); up3 = ('spine', 'spine1', 'chest')
  ad = moves.use(rig, a); pb = rig.pose.bones; want = {}; rot = lambda n: pb[n].matrix.to_3x3().normalized() @ ps.R[n].transposed(); V = moves.V
  legs, high = [], []                                               # which leg is ahead and how high her chest is, all the way round
  for f in range(f0, f1):
    sc.frame_set(f); W = rig.matrix_world; legs.append((W @ pb['footL'].head).y - (W @ pb['footR'].head).y); high.append((W @ pb['chest'].head).z)
  n = len(legs); turn = [2 * math.pi * i / n for i in range(n)]; ahead = math.atan2(sum(x * math.sin(t) for x, t in zip(legs, turn)), sum(x * math.cos(t) for x, t in zip(legs, turn))); level = sum(high) / n
  for f in range(f0, f1 + 1):
    sc.frame_set(f); W = rig.matrix_world; D, P = {}, {}; face = moves.turned(how.get('lean', [0, 0, 0])); D['hips'] = rot('hips'); P['hips'] = W @ pb['hips'].head; w = math.cos(2 * math.pi * (f - f0) / (f1 - f0) - ahead); late = high[(f - f0 - 2) % len(high)]
    for b in rig.data.bones:
      n, p = b.name, ps.par[b.name]; side = n[-1]
      if n == 'hips' or not p or p not in D: continue
      if n in up3: D[n] = D[p].to_quaternion().slerp(face.to_quaternion(), (up3.index(n) + 1) / 3).to_matrix()
      elif n in ('neck', 'head') or n.startswith('shoulder'): D[n] = D[p] if n.startswith('shoulder') else I
      elif n in ('armL', 'armR'):
        P[n] = P[p] + D[p] @ (ps.H[n] - ps.H[p]); mid = P['chest'] + Vector((0, 0, 6)); t = V(how['hand' + side]) + V(how.get('swing' + side, [0, 0, 0])) * (w if side == 'L' else -w) + Vector((0, 0, (late - level) * how.get('jog', [0, 0])[side == 'R'] - (P['chest'].z - level) * how.get('calm', 0) * (side == 'L')))
        D[n], D['fore' + side], e = ps.limb(P[n], mid + t, n, 'fore' + side, 'hand' + side, Vector((0, -1, 0)), V(how['elbow' + side]))
      elif n.startswith('fore') and n in D: pass
      elif n.startswith('hand'): g = how.get('gun' + side, [0, 0, 0]); D[n] = moves.wrist(side, D[p], g)
      elif 'Hand' in n and 'Thumb' not in n:
        sd = 'L' if n.startswith('Left') else 'R'; d = (ps.H['hand' + sd] - ps.H['fore' + sd]).normalized(); palm = Vector((-1 if sd == 'L' else 1, 0, -.6)); D[n] = D[p] @ Matrix.Rotation(math.radians(62 * how['grip' + sd]), 3, d.cross(palm).normalized())
      elif 'Hand' in n: D[n] = D[p]
      else: continue
      if n not in P: P[n] = P[p] + D[p] @ (ps.H[n] - ps.H[p])
      q = (ps.R[n].transposed() @ D[p].transposed() @ D[n] @ ps.R[n]).to_quaternion(); l = want.setdefault(n, [])
      if l and l[-1].dot(q) < 0: q.negate()
      l.append(q)
  for c in [c for c in moves.curves(a) if c.data_path.startswith('pose.bones["') and c.data_path.split('"')[1] in want and 'rotation_quaternion' in c.data_path]:
    l = want[c.data_path.split('"')[1]]; c.keyframe_points.clear(); c.keyframe_points.add(len(l))
    for i, k in enumerate(c.keyframe_points): k.co = (f0 + i, l[i][c.array_index]); k.interpolation = 'LINEAR'
    c.update()
  ad.action = None
  for b in pb: b.matrix_basis = Matrix.Identity(4)
  return a
def body():
  her, pic = bring('crow'); rig = next(o for o in bpy.data.objects if o.type == 'ARMATURE'); sc = bpy.context.scene; raw = sc.render.fps; rig.data.pose_position = 'REST'; rig.animation_data_clear(); her.name = 'crow'
  for a in bpy.data.actions: a.name = a.name.split('|')[1].split('.')[0] if '|' in a.name else a.name
  for b in list(rig.data.bones):
    old, new = b.name, ours(b.name); b.name = new
    for a in bpy.data.actions:
      for c in moves.curves(a): c.data_path = c.data_path.replace(f'"{old}"', f'"{new}"')
  for name, how in T['clips'].items():                              # a move from a file of its own: the same bones, so its curves go straight on her
    if not how.get('move'): continue
    had, acts = set(bpy.data.objects), set(bpy.data.actions); bpy.ops.import_scene.fbx(filepath=os.path.join(ART, 'moves', how['move'] + '.fbx')); how['fps'] = sc.render.fps
    a = next(a for a in bpy.data.actions if a not in acts and 'mixamo.com' in a.name); src = next(o for o in bpy.data.objects if o not in had and o.type == 'ARMATURE'); moves.use(src, a); hip = next(b for b in src.pose.bones if b.name.endswith('Hips')); f0, f1 = map(int, a.frame_range)
    rest = rig.matrix_world @ rig.data.bones['hips'].matrix_local; home = rest.inverted(); last = None; keys = []
    if how.get('tumble'): how['trim'] = [x / how['fps'] for x in how['tumble']]; over = upright(sc, src, hip, rest.translation, f0, how['tumble'])
    for f in range(f0, f1 + 1):                                     # the file's rig lies on its back and its move stands it up, so her hips are taken from where they are in the room
      sc.frame_set(f); m = src.matrix_world @ hip.matrix; m = home @ (over[f - f0] @ m if how.get('tumble') else m); q = m.to_quaternion(); q = -q if last and q.dot(last) < 0 else q; last = q; keys.append((m.translation.copy(), q))
    a.name = how['file'] = 'own_' + name
    for bag in [bag for l in a.layers for st in l.strips for bag in st.channelbags]:
      for c in [c for c in bag.fcurves if '"' not in c.data_path]: bag.fcurves.remove(c)
    for c in moves.curves(a):
      b = c.data_path.split('"')[1]; c.data_path = c.data_path.replace(f'"{b}"', f'"{ours(b)}"'); k = 0 if c.data_path.endswith('location') else 1 if c.data_path.endswith('quaternion') else None
      if ours(b) != 'hips' or k is None: continue
      c.keyframe_points.clear(); c.keyframe_points.add(len(keys))
      for i, e in enumerate(c.keyframe_points): e.co = (f0 + i, keys[i][k][c.array_index]); e.interpolation = 'LINEAR'
      c.update()
    for o in [o for o in bpy.data.objects if o not in had]: bpy.data.objects.remove(o)
  bpy.context.view_layer.update(); W = her.matrix_world.copy(); Wi = W.inverted(); me = her.data
  for i, p in T['fringe'].items(): me.vertices[int(i)].co = Wi @ Vector(p)
  for v in me.vertices:                                             # the edge of the hat comes in, the crown stays
    p = W @ v.co
    if p.z > .88 and math.hypot(p.x, p.y) > .17: v.co = Wi @ Vector((p.x * T['brim'], p.y * T['brim'], p.z))
  hat = {i for p in me.polygons if p.index in BRIM | WALL for i in p.vertices}
  for i in {i for f in (225, 290, 299, 300) for i in me.polygons[f].vertices} - hat:   # hair at the back stuck out through the brim
    p = W @ me.vertices[i].co
    if p.z > .875: v = me.vertices[i]; v.co = Wi @ Vector((p.x, p.y, .872))
  pic = face(her, pic.resize((T['tex'],) * 2, Image.LANCZOS)); d = ImageDraw.Draw(pic); N = T['tex'] / 1024
  for n, h in SWATCH.items(): x, y = spot(n); x *= 1024; d.rectangle([(x - 7) * N, 0, (x + 7) * N, 13 * N], fill=hexed(h))

  # ---------- which corners are what ----------
  P = [W @ v.co for v in me.vertices]; near = [[] for _ in P]
  for e in me.edges: a, b = e.vertices; near[a].append(b); near[b].append(a)
  part, parts = {}, []
  for i in range(len(P)):
    if i in part: continue
    todo, got = [i], []; part[i] = len(parts)
    while todo:
      a = todo.pop(); got.append(a)
      for b in near[a]:
        if b not in part: part[b] = len(parts); todo.append(b)
    parts.append(got)
  size = lambda g: [(min(P[i][k] for i in g), max(P[i][k] for i in g)) for k in range(3)]; names = {x.index: x.name for x in her.vertex_groups}
  def give(i, ws):
    for g in list(me.vertices[i].groups): her.vertex_groups[g.group].remove([i])
    for n, w in ws:
      if w > .005: (her.vertex_groups.get(n) or her.vertex_groups.new(name=n)).add([i], w, 'REPLACE')
  spurs = {i for g in parts for i in g if size(g)[2][1] < .09 and size(g)[1][0] > .07}
  gear = lambda x: max(0, min(1, (-.05 - x) / .05)) * .55           # what hangs on her right hip goes half with that leg
  away = lambda z: Vector((0, T['braid'] * soft((.8 - z) / .1), 0))   # the braid hangs over her coat
  moves.add_bones(rig, [(f'hair0_{i}', f'hair0_{i - 1}' if i else 'head', Vector(p) + away(p[2])) for i, p in enumerate(T['hair'])])
  zs = [q[2] for q in T['hair']]; n = len(zs) - 1; count = [0, 0, 0]
  for g in parts:
    (x0, x1), _, (z0, z1) = size(g)
    if len(g) > 300 or g[0] in spurs: continue
    hol = x1 < -.08                                                 # the holster is stiff: one hold for all of it
    for i in g: k = gear(-.1 if hol else P[i].x); give(i, [('hips', 1 - k), ('legR', k)]); count[2] += 1
    if hol:
      for i in g: me.vertices[i].co = Wi @ (P[i] + Vector((T['holster'], 0, 0)))
  for i, p in enumerate(P):
    if len(parts[part[i]]) < 300: continue
    head = sum(x.weight for x in me.vertices[i].groups if names[x.group] in ('head', 'neck')) if p.z > .74 else 0; top = sum(x.weight for x in me.vertices[i].groups if names[x.group] == 'head')
    if (p.y > .09 and abs(p.x) < .07 and .29 < p.z < .74) or (p.y > .075 and abs(p.x) < .06 and .74 <= p.z < .87 and head > .5):
      f = next((j + (zs[j] - p.z) / (zs[j] - zs[j + 1]) for j in range(n) if p.z >= zs[j + 1]), n); f = max(0, min(n - .5, f)); hold = soft(f / .7); j = int(f + .5); k = f + .5 - j
      w = {j: k, j - 1: 1 - k} if j else {0: 1}; give(i, [('head', 1 - hold)] + [(f'hair0_{q}', x * hold) for q, x in w.items() if 0 <= q < n]); me.vertices[i].co = Wi @ (p + away(p.z)); count[0] += 1
    elif p.z > .787 and top > .5 or p.z > .87 or p.z > .74 and top > .6: give(i, [('head', 1)]); count[1] += 1   # hat, face and front locks are stiff
  print('braid, head, gear', count)
  bm = bmesh.new(); bm.from_mesh(me); bm.verts.ensure_lookup_table(); bmesh.ops.delete(bm, geom=[bm.verts[i] for i in spurs], context='VERTS'); bm.to_mesh(me); bm.free()

  # ---------- made here: cap under the hat, spurs, wheat ----------
  made = []
  def piece(name, verts, faces, hold, color):                       # hold: bones of each corner. color: a square's name for each face
    o = moves.piece(rig, name, [Vector(v) for v in verts], faces, hold, [], [0] * len(faces)); uv = o.data.uv_layers.new(name=me.uv_layers.active.name)
    for f, c in zip(o.data.polygons, color):
      for l in f.loop_indices: uv.data[l].uv = spot(c)
    made.append(o)
  ring = [(math.cos(a * math.tau / 12), math.sin(a * math.tau / 12)) for a in range(12)]
  vs = [(x * r, .018 + y * s, z) for r, s, z in ((.066, .078, .868), (.07, .083, .893), (.06, .062, .904)) for x, y in ring]; fs = [(k * 12 + a, k * 12 + (a + 1) % 12, k * 12 + 12 + (a + 1) % 12, k * 12 + 12 + a) for k in range(2) for a in range(12)]
  piece('cap', vs, fs, [[('head', 1)]] * len(vs), ['hair'] * len(fs))
  for s, x in (('L', .0315), ('R', -.0285)):
    c = Vector((x * 1.15, .094, .047)); vs, fs, col = [], [], []; num = 7
    for sx in (-.0028, .0028): vs += [c + Vector((sx, math.cos(a * math.pi / num) * r, math.sin(a * math.pi / num) * r)) for a in range(num * 2) for r in [.0185 if a % 2 == 0 else .0085]]
    vs += [c + Vector((sx * 2, 0, 0)) for sx in (-.0028, .0028)]; m = num * 2
    for a in range(m): b = (a + 1) % m; fs += [(m * 2, b, a), (m * 2 + 1, m + a, m + b), (a, b, m + b, m + a)]; col += ['steel', 'steel', 'iron']
    q = len(vs); h = Vector((x, .05, .046)); e = c + Vector((0, .002, 0))   # the arm it turns on, out of the heel
    for p, r in ((h, .0062), (e, .0042)): vs += [p + Vector((sx * r, 0, sz * r)) for sx, sz in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    fs += [(q + a, q + (a + 1) % 4, q + 4 + (a + 1) % 4, q + 4 + a) for a in range(4)] + [(q + 4, q + 5, q + 6, q + 7)]; col += ['iron'] * 5
    piece('spur' + s, vs, fs, [[('foot' + s, 1)]] * len(vs), col)
  w = T['wheat']; a, way = Vector(w['at']), Vector(w['way']).normalized(); side = way.cross(Vector((0, 0, 1))).normalized(); up = side.cross(way); along = lambda t: a + way * w['long'] * t - Vector((0, 0, 1)) * w['droop'] * t * t
  moves.add_bones(rig, [(f'wheat0_{i}', f'wheat0_{i - 1}' if i else 'head', along(i / 3)) for i in range(4)])
  rows = [(-.06, 1), (.2, 1), (.4, .95), (.6, .9), (.69, .8), (.74, 1.9), (.81, 3.05), (.88, 2.5), (.95, 1.5), (1.02, .15)]; vs, fs, ws, col = [], [], [], []; e = w['ear'] / w['thick'] / 3.05
  for i, (t, r) in enumerate(rows):
    r *= w['thick'] / 2 * (e if t > .7 else 1); o = along(t); vs += [o + (side * math.cos(b) + up * math.sin(b)) * r for b in (i % 2 * .5 * (t > .7) + k * math.tau / 5 for k in range(5))]
    s = max(0, min(2, t * 3 - .5)); j = min(1, int(s)); s -= j; ws += [[(f'wheat0_{j}', 1 - s), (f'wheat0_{j + 1}', s)] if s > 0 else [(f'wheat0_{j}', 1)]] * 5
    if i: q = i * 5; fs += [(q - 5 + k, q - 5 + (k + 1) % 5, q + (k + 1) % 5, q + k) for k in range(5)]; col += ['ear' if t > .7 else 'stalk'] * 5
  piece('wheat', vs, fs, ws, col)
  moves.join(her, made)
  paper(her, pic, 'crow'); her.data.polygons.foreach_set('material_index', [0] * len(her.data.polygons))

  # ---------- size and place ----------
  for b in rig.pose.bones: b.matrix_basis.identity()
  moves.shape(rig, her, T['shape']); rig.scale = [s * T['height'] for s in rig.scale]; bpy.context.view_layer.update()
  feet = [(rig.matrix_world @ rig.data.bones['foot' + s].head_local).y for s in 'LR']; rig.location[0] = -(rig.matrix_world @ rig.data.bones['hips'].head_local).x; rig.location[1] = 2 - sum(feet) / 2; bpy.context.view_layer.update()
  moves.join(her, cape.put(rig, her, {**T['cape'], 'size': T['cape']['size'] * T['height'] / 200})) # her coat, see cape.py. It was drawn for 200 tall and grows with her

  hip = rig.matrix_world @ rig.data.bones['hips'].head_local; tumble = {n: {'up': round(hip.z, 1), 'mid': round(-hip.y, 1), 'fps': FPS, 'far': TUMBLE['far']} for n, how in T['clips'].items() if how.get('tumble')}

  # ---------- moves ----------
  rig.data.pose_position = 'POSE'; ad = rig.animation_data_create(); done = []
  for b in rig.pose.bones: b.rotation_mode = 'QUATERNION'
  for name, how in T['clips'].items():
    a = bpy.data.actions[how['file']]; f0, f1 = a.frame_range; num = round((f1 - f0) / how.get('fps', raw) * FPS) + 1
    for c in list(moves.curves(a)):                                 # the same move with 30 pictures a second
      v = [c.evaluate(f0 + (f1 - f0) * i / (num - 1)) for i in range(num)]; c.keyframe_points.clear(); c.keyframe_points.add(num)
      for i, k in enumerate(c.keyframe_points): k.co = (i, v[i]); k.interpolation = 'LINEAR'
      c.update()
    moves.cut(rig, a, FPS, how['trim'][::2] if how.get('tumble') else how.get('trim'), how.get('stay')); o = how.get('out', 0)
    if o: moves.fix(rig, a, {'armL': [0, -o, 0], 'armR': [0, o, 0]})
    if how.get('chin'): moves.fix(rig, a, {'head': [-how['chin'], 0, 0]})
    point(rig, a, how.get('toes', [T['shape'].get('toes', 0)] * 2), how.get('ease', 1))
    done.append((name, a))
  sc.render.fps = FPS; OWN = json.load(open(os.path.join(HERE, 'moves.json')))
  for name, move in OWN.items(): done.append((name, arms(rig, next(q for n, q in done if n == move['over']), name, move) if 'over' in move else moves.make(rig, 'use_' + name, move, FPS)))
  for a in list(bpy.data.actions):
    if a not in [q[1] for q in done]: bpy.data.actions.remove(a); continue
    for l in a.layers:
      for st in l.strips:
        for bag in st.channelbags:
          for c in [c for c in bag.fcurves if any(f'"{n}' in c.data_path for n in ('hair', 'wheat', 'tail', 'cape')) or 'scale' in c.data_path]: bag.fcurves.remove(c)
  ad.action = None
  for t in list(ad.nla_tracks): ad.nla_tracks.remove(t)
  for name, a in done:
    a.name = 'use_' + name; tr = ad.nla_tracks.new(); tr.name = name; s = tr.strips.new(name, 0, a)
    if not s.action_slot: s.action_slot = a.slots[0]
  for b in rig.pose.bones: b.matrix_basis.identity()
  sc.frame_set(0); out = os.path.join(ASSETS, 'crow.glb'); save(out); info = trim.run(out, {n: {'fps': 24} for n, _ in done}, {}, T); tris = sum(len(p.vertices) - 2 for p in her.data.polygons)
  json.dump({'name': 'crow', 'file': 'crow.glb', 'tris': tris, 'trisBefore': tris, 'tex': T['tex'], 'height': T['height'], 'speed': T['speed'], 'bones': len(rig.data.bones), 'clips': sorted(info), 'events': T['events'], 'tumble': tumble,
    'note': 'The cowgirl with the repeater, no name yet. Made by people/Cameron/crow/build.py'}, open(os.path.join(ASSETS, 'crow.json'), 'w'), indent=1)
  print('BUILT', os.path.getsize(out), tris, info)

# ---------- her repeater: muzzle to -y, as Tripo made it, and the spot where her right hand holds it in the middle ----------
def gun():
  g, pic = bring('repeater'); g.name = 'repeater'; g.data.transform(Matrix.Translation(Vector((0, -.19, -.125))) @ g.matrix_world); g.matrix_world = Matrix.Identity(4)
  g.data.transform(Matrix.Scale(T['repeater']['long'], 4)); paper(g, pic.resize((T['repeater']['tex'],) * 2, Image.LANCZOS), 'repeater')
  os.makedirs(os.path.join(ASSETS, 'held'), exist_ok=True); out = os.path.join(ASSETS, 'held', 'repeater.glb'); save(out); print('BUILT', os.path.getsize(out))
def pistol():                                                       # the one of her second Q, a stand in made here: no model of it yet. Blender's -y is ahead, z is up, the hand holds it at 0, 0, 0
  C = {'steel': '#aeb6c6', 'iron': '#5b6376', 'wood': '#6b3a22', 'blue': '#3f8cff'}; pic = Image.new('RGB', (64, 16))
  for i, c in enumerate(C.values()): ImageDraw.Draw(pic).rectangle([i * 16, 0, i * 16 + 15, 15], fill=c)
  bpy.ops.wm.read_factory_settings(use_empty=True); bm = bmesh.new(); uv = bm.loops.layers.uv.new('uv')
  def add(made, col, M):
    vs = made['verts']; bmesh.ops.transform(bm, matrix=M, verts=vs)
    for f in {f for v in vs for f in v.link_faces}:
      for l in f.loops: l[uv].uv = ((list(C).index(col) * 16 + 8) / 64, .5)
  at, turn = (lambda x, y, z: Matrix.Translation((x, y, z))), (lambda d: Matrix.Rotation(math.radians(d), 4, 'X'))
  box = lambda col, p, size, d=0: add(bmesh.ops.create_cube(bm, size=1), col, at(*p) @ turn(d) @ Matrix.Diagonal((*size, 1)))
  tube = lambda col, p, r, long, n=8: add(bmesh.ops.create_cone(bm, cap_ends=True, segments=n, radius1=r, radius2=r, depth=long), col, at(*p) @ turn(90))
  box('wood', (0, 2.2, -2.6), (3, 4, 10), 20); box('steel', (0, -3.5, 4), (3, 12, 5)); tube('iron', (0, -5, 4.4), 3.3, 7); tube('steel', (0, -17.5, 5.6), 1.7, 17); box('iron', (0, -15, 3.4), (1.3, 11, 1.3))
  box('iron', (0, 3.2, 7.6), (1.2, 2, 4), -30); box('blue', (0, -25, 7.9), (.8, 1.6, 1.8)); box('steel', (0, -3.6, -1.4), (1, 5.6, .9)); box('steel', (0, -6, .2), (1, .9, 3.4))
  me = bpy.data.meshes.new('pistol'); bm.to_mesh(me); o = bpy.data.objects.new('pistol', me); bpy.context.collection.objects.link(o); o.data.transform(Matrix.Scale(T['pistol']['size'], 4)); paper(o, pic, 'pistol')
  out = os.path.join(ASSETS, 'held', 'pistol.glb'); save(out); print('BUILT', os.path.getsize(out))
if __name__ == '__main__':
  what = sys.argv[1:] or ['body', 'gun', 'pistol']
  if 'body' in what: body()
  if 'gun' in what: gun()
  if 'pistol' in what: pistol()
