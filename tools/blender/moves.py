"""
Fixes and hand made moves for one character, read from tools/blender/tune/<name>.json. Used by prep.py (--tune).

shape   legs, boots, head, hands: 1 is unchanged. toes: degrees to turn the feet inward.
fix     for recorded clips: degrees to turn a bone in every frame. [lean forward, tip to his left, turn to his left]
trim    for recorded clips: [from, to] in seconds, the part that is kept. events count from the new start
stay    for recorded clips: how far the hips may travel from where the model stands, so he does not walk off his spot.
        "line" takes away only the steady travel, for a run that goes round
face    for recorded clips: degrees to turn the whole of him to his left, legs too, when a move points the wrong way. Done last, after plant
speed   how fast the run was recorded, in game units a second
scarf   cloth strips on his back. They only hang here, gfx.js makes them swing while playing
coat    gives the skirt of a coat bones of its own, so the legs push it instead of poking through. See coat() below, tails.js makes it swing
bow     a bow of light in the left hand. Hidden unless a move shows it
moves   hand made clips, as key poses. Between two keys every value slides over, using the later key's "ease"

Places in a key are in game units: [to his left, forward, up] from the spot between his feet. Angles are like in fix.
  hips    moves the hips away from standing        turn    turns the hips
  chest   bends the back, shared by three bones    head    which way the head points, whatever the body does
  handL, handR   where the wrist goes              elbowL, elbowR   which way the elbow points
  footL, footR   [left, forward, up, turn out, heel lift]
  gripL, gripR   0 is an open hand, 1 is a fist
  gunL, gunR     [to his left, up, how much]: where the gun in that hand points, in degrees, whatever the arm does. The wrist bends for it. how much: 0 leaves the
                 hand straight on its arm, 1 is exactly there. Needs GUNS, which way the gun lies in the hand (Rook's are in her tune.json)
  size    1 is normal. bow, draw, bolt: 0 to 1. A bow of 0.6 is a small one. aim points it up, roll 90 lays it flat like a crossbow
A move with "loop": its length in seconds goes round without stopping at the keys, for running. With "mirror" as well, only the first half
is written (the left foot lands at 0) and the second half is the same thing with left and right swapped.
A key only lists what changes. The rest stays as it was in the key before.
"""
import bpy, math
from mathutils import Vector, Matrix, Quaternion

V = lambda p: Vector((p[0], -p[1], p[2]))           # his left, forward, up -> Blender (he faces -y)
def turned(a):                                       # lean forward, tip left, turn left
  return Matrix.Rotation(math.radians(a[2]), 3, 'Z') @ Matrix.Rotation(math.radians(a[1]), 3, 'Y') @ Matrix.Rotation(math.radians(a[0]), 3, 'X')
def use(rig, act):                                   # Blender only plays a clip from another rig once its slot is picked by hand
  ad = rig.animation_data_create(); ad.action = act
  if not ad.action_slot and len(act.slots): ad.action_slot = act.slots[0]
  return ad
def curves(act):
  for l in act.layers:
    for s in l.strips:
      for b in s.channelbags:
        for c in b.fcurves: yield c

# ---------- a recorded clip that only moves the top half: hips and legs stay as the model stands in another clip ----------
def plant(act, still):
  low = lambda c: any(f'"{b}' in c.data_path for b in ('hips', 'leg', 'shin', 'foot', 'toe'))
  pose = {(c.data_path, c.array_index): c.evaluate(still.frame_range[0]) for c in curves(still) if low(c)}
  for c in curves(act):
    v = pose.get((c.data_path, c.array_index))
    if v is None: continue
    for k in c.keyframe_points: k.co.y = k.handle_left.y = k.handle_right.y = v
    c.update()

# ---------- a recorded clip that points the wrong way: turns all of him to his left, round the upright line through his hips ----------
def face(rig, act, deg):
  B = rig.data.bones['hips'].matrix_local.to_3x3().normalized(); up = B.transposed() @ rig.matrix_world.to_3x3().normalized().transposed() @ Vector((0, 0, 1)); T = Quaternion(up, math.radians(deg))
  cs = sorted((c for c in curves(act) if c.data_path == 'pose.bones["hips"].rotation_quaternion'), key=lambda c: c.array_index)
  keys = [T @ Quaternion([c.keyframe_points[i].co.y for c in cs]) for i in range(len(cs[0].keyframe_points))]
  for c in cs:
    for k, q in zip(c.keyframe_points, keys): k.co.y = k.handle_left.y = k.handle_right.y = q[c.array_index]
    c.update()

# ---------- a recorded clip: cut to the part that is wanted, and kept on its spot ----------
def cut(rig, act, fps, trim=None, stay=None):
  s, e = [round(x) for x in act.frame_range]
  a, b = (s + round(trim[0] * fps), min(e, s + round(trim[1] * fps))) if trim else (s, e)
  vals = {c: [c.evaluate(f) for f in range(a, b + 1)] for c in curves(act)}
  if stay is not None:
    hips = [c for c in vals if c.data_path == 'pose.bones["hips"].location']
    M = rig.matrix_world @ rig.data.bones['hips'].matrix_local; R = M.to_3x3(); Ri = R.inverted()
    at = [Vector((0, 0, 0)) for _ in range(b - a + 1)]
    for c in hips:
      for i, v in enumerate(vals[c]): at[i][c.array_index] = v
    home = M.translation; w = [home + R @ v for v in at]; n = max(1, len(w) - 1); keep = []
    for i, p in enumerate(w):
      d = p - home; flat = Vector((d.x, d.y, 0))
      gone = (w[-1] - w[0]) * (i / n) if stay == 'line' else flat - flat.normalized() * min(flat.length, stay)
      keep.append(Ri @ (p - home - Vector((gone.x, gone.y, 0))))
    for c in hips: vals[c] = [v[c.array_index] for v in keep]
  for c, v in vals.items():
    c.keyframe_points.clear()
    c.keyframe_points.add(len(v))
    for i, k in enumerate(c.keyframe_points): k.co = (1 + i, v[i]); k.interpolation = 'LINEAR'
    c.update()

# ---------- shape: moves the points and the joints together ----------
def shape(rig, body, t):
  legs, boots, big, toes, arms = t.get('legs', 1), t.get('boots', 1), t.get('head', 1), t.get('toes', 0), t.get('arms', 1); hands = t.get('hands', 1)
  W, B = rig.matrix_world.copy(), body.matrix_world.copy(); bones = rig.data.bones
  head = {b.name: W @ b.head_local for b in bones}; L = {}; I = Matrix.Identity(3)
  def along(d, k, side):                             # k along a limb, side across it
    d = d.normalized(); o = Matrix([[d[i] * d[j] for j in range(3)] for i in range(3)]); return o * k + (I - o) * side
  for s, sign in (('L', -1), ('R', 1)):
    L['leg' + s] = along(head['shin' + s] - head['leg' + s], legs, 1)
    L['shin' + s] = along(head['foot' + s] - head['shin' + s], legs, (1 + boots) / 2)
    L['foot' + s] = L['toe' + s] = Matrix.Rotation(math.radians(sign * toes), 3, 'Z') * boots
    if arms != 1: L['arm' + s] = along(head['fore' + s] - head['arm' + s], arms, 1); L['fore' + s] = along(head['hand' + s] - head['fore' + s], arms, 1)   # upper arm and forearm get shorter or longer
    if hands != 1: L['hand' + s] = I * hands
  L['head'] = I * big
  new, A = {}, {}
  for b in bones:                                    # parents come first
    p = b.parent; new[b.name] = A[p.name](head[b.name]) if p else head[b.name]
    if b.name not in L: L[b.name] = L['head'] if p and p.name == 'head' else L['toe' + p.name[-1]] if p and p.name.startswith('toe') else L[p.name] if hands != 1 and p and 'hand' in p.name.lower() else I
    A[b.name] = (lambda n: lambda v: new[n] + L[n] @ (v - head[n]))(b.name)
  g = {x.index: x.name for x in body.vertex_groups}; Bi = B.inverted()
  for v in body.data.vertices:
    ws = [(g[x.group], x.weight) for x in v.groups if g[x.group] in A and x.weight > 0]; tot = sum(w for _, w in ws)
    if tot: p = B @ v.co; v.co = Bi @ sum(((A[n](p)) * (w / tot) for n, w in ws), Vector())
  bpy.ops.object.select_all(action='DESELECT'); rig.select_set(True); bpy.context.view_layer.objects.active = rig
  bpy.ops.object.mode_set(mode='EDIT'); Wi = W.inverted(); eb = rig.data.edit_bones
  for b in eb: b.use_connect = False
  for b in eb:
    R = L[b.name].to_quaternion().to_matrix() if b.name[:-1] in ('foot', 'toe') else I
    m = (R @ b.matrix.to_3x3().normalized()).to_4x4(); m.translation = Wi @ new[b.name]; b.matrix = m
  bpy.ops.object.mode_set(mode='OBJECT'); bpy.context.view_layer.update()

# ---------- extra pieces ----------
def add_bones(rig, list_):                           # (name, parent, place in the world)
  bpy.ops.object.select_all(action='DESELECT'); rig.select_set(True); bpy.context.view_layer.objects.active = rig
  bpy.ops.object.mode_set(mode='EDIT'); Wi = rig.matrix_world.inverted(); up = (Wi.to_3x3() @ Vector((0, 0, 4)))
  for n, p, at in list_:
    b = rig.data.edit_bones.new(n); b.head = Wi @ at; b.tail = b.head + up; b.parent = rig.data.edit_bones[p] if p else None; b.use_deform = True
  bpy.ops.object.mode_set(mode='OBJECT')
def side(rig, body, wide, low, high):
  """gives what arms, shoulders and legs hold of the sides of a coat to the back, by height"""
  M = body.matrix_world; g = body.vertex_groups; arm = {g[n].index for n in ('shoulderL', 'armL', 'foreL', 'shoulderR', 'armR', 'foreR', 'legL', 'legR') if n in g}
  back = [(n, (rig.matrix_world @ rig.data.bones[n].head_local).z) for n in ('hips', 'spine', 'spine1', 'chest')]
  for v in body.data.vertices:
    p = M @ v.co
    if abs(p.x) > wide or not back[0][1] + 6 < p.z < high: continue
    k = max(0, min(1, (p.z - low) / (high - low))); moved = 0
    for x in v.groups:
      if x.group in arm: moved += x.weight * (1 - k); x.weight *= k
    if moved < .001: continue
    i = max([q for q in range(4) if back[q][1] <= p.z]); j = min(3, i + 1); t = 0 if i == j else (p.z - back[i][1]) / (back[j][1] - back[i][1])
    for n, w in ((back[i][0], 1 - t), (back[j][0], t)):
      if w > 0: g[n].add([v.index], moved * w, 'ADD')
def clean(body, c):
  M = body.matrix_world; me = body.data; uv = me.uv_layers.active.data; x0, x1, z0, z1 = c['box']
  img = next(n.image for m in me.materials if m and m.node_tree for n in m.node_tree.nodes if n.type == 'TEX_IMAGE' and n.image); w, h = img.size; px = img.pixels[:]
  def at(f): return sum((M @ me.vertices[i].co for i in f.vertices), Vector()) / len(f.vertices)
  def mid(f): return sum((uv[l].uv for l in f.loop_indices), Vector((0, 0))) / len(f.loop_indices)
  def color(f): u = mid(f); i = (min(h - 1, int(u.y % 1 * h)) * w + min(w - 1, int(u.x % 1 * w))) * 4; return [v * 255 for v in px[i:i + 3]]
  spot = mid(min(me.polygons, key=lambda f: (at(f) - Vector(c['like'])).length)); n = 0
  for f in me.polygons:
    p, k = at(f), color(f)
    if x0 <= abs(p.x) <= x1 and z0 <= p.z <= z1 and k[0] < c['dark'] and k[0] > k[2] * 2.2 and k[1] > k[0] * .6:   # dark yellow, not skin or trousers
      for l in f.loop_indices: uv[l].uv = spot
      n += 1
  print('clean:', n, 'faces')
def coat(rig, body, c):
  """The skirt of a coat gets bones of its own, tail0_0 to tail8_2, hanging from the hips in order round the body. public/tails.js swings them and the legs
  push them. For a coat that is part of the model but loose from the legs below top. In the tune file:
    "coat": { "top": 100, "loose": 105, "chains": 9, "pieces": 3, "slit": [-30, 210], "mid": 3, "folds": 1, "side": [30, 112, 124] }
  top: how high the strips start, loose: below this height the coat and the legs are separate pieces, slit: degrees round the body where the two front edges
  are (0 his left, 90 his back. A skirt with one slit goes nearly all the way round, like [-67, 293]), mid: how far behind the middle the skirt's own middle is, folds: how often its faces are split so it can bend,
  side: [how far from the middle, from, to]: the sides of the coat below the armpit follow the back up to the height from, and the arm again above to.
  Otherwise a raised arm pulls the coat off its own lining,
  clean: { dark, box, like }: a shadow painted into the picture under the arms. Faces of the coat in the box (how far out from, to, height from, to) that are darker
  than dark (0 to 255) take the color of the face nearest to like,
  lining: [far below, far above, from, to]: how far, below the height from and above the height to, the inside layer of the coat moves in, away from the outside one. The two bend a little differently, and where they touch the dark inside
  shows through as small nicks"""
  import bmesh
  from mathutils.bvhtree import BVHTree
  M = body.matrix_world.copy(); me = body.data; n, m = c['chains'], c['pieces']; a0, a1 = c['slit']; top, loose = c['top'], c['loose']
  bm = bmesh.new(); bm.from_mesh(me); bm.faces.ensure_lookup_table(); at = lambda v: M @ v.co
  # the pieces under loose, joined where they touch (the picture's seams split them). The coat is the one that stays highest from the ground, next to the legs
  spot = lambda v: tuple(round(x, 2) for x in at(v)); up = {}
  def find(k):
    while up.setdefault(k, k) != k: k = up[k]
    return k
  low = [f for f in bm.faces if (M @ f.calc_center_median()).z < loose]
  for f in low:
    ks = [spot(v) for v in f.verts]
    for k in ks[1:]: up[find(k)] = find(ks[0])
  groups = {}
  for f in low: groups.setdefault(find(spot(f.verts[0])), []).append(f)
  mean = lambda g: abs(sum((M @ f.calc_center_median()).x for f in g)) / len(g)       # hands can hang lower than top, and are not a skirt
  skirt = max((g for g in groups.values() if len(g) > 10 and mean(g) < 25), key=lambda g: min(at(v).z for f in g for v in f.verts))
  for _ in range(c.get('folds', 0)):
    out = bmesh.ops.subdivide_edges(bm, edges=list({e for f in skirt for e in f.edges}), cuts=1, use_grid_fill=True)
    skirt = list({f for f in skirt if f.is_valid} | {f for f in out['geom'] if isinstance(f, bmesh.types.BMFace) and (M @ f.calc_center_median()).z < loose})
    bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 3])
    seen, skirt = {spot(v) for f in skirt if f.is_valid for v in f.verts}, []
    skirt = [f for f in bm.faces if (M @ f.calc_center_median()).z < loose and all(spot(v) in seen for v in f.verts)]
  verts = {v for f in skirt for v in f.verts}; tree = BVHTree.FromPolygons([at(v) for v in bm.verts], [[v.index for v in f.verts] for f in skirt]) if not bm.verts.index_update() else None
  mid = Vector((0, c['mid'], 0))
  def on(a, z):                                      # where the skirt is at this angle and height. The front edges lean, so look a little further back if there is nothing
    for k in range(20):
      r = math.radians(a + (k * 1.5 if a < 90 else -k * 1.5)); hit = tree.ray_cast(mid + Vector((0, 0, z)), Vector((math.cos(r), math.sin(r), 0)))[0]
      if hit: return hit
  chains = []
  for i in range(n):
    a = a0 + (a1 - a0) * i / (n - 1); z = min(at(v).z for v in verts)
    while not on(a, z): z += .5
    chains.append((a, z, [on(a, top + (z - top) * j / m) for j in range(m)]))
  if c.get('lining'):
    into, edge = {}, set(); turn = M.to_3x3().inverted().transposed(); bm.normal_update()
    for f in skirt:
      o = M @ f.calc_center_median() - mid; o.z = 0; w = (turn @ f.normal).normalized()
      for v in f.verts:
        if w.dot(o) < 0: into[spot(v)] = into.get(spot(v), Vector()) + w
        else: edge.add(spot(v))                      # the hem and the front edges, where the layers meet, stay
    low, high, z0, z1 = c['lining']; far = lambda z: low + (high - low) * max(0, min(1, (z - z0) / (z1 - z0)))
    ways = {k: Vector((w.x, w.y, 0)).normalized() * far(k[2]) for k, w in into.items() if k not in edge}; back = M.inverted(); bm.verts.ensure_lookup_table()
    for v, k in [(v, spot(v)) for v in bm.verts]:
      if k in ways: v.co = back @ (at(v) + ways[k])
    print('clean: lining', len(ways), 'of', len(into), 'corners moved in')
  bm.to_mesh(me); picked = {v.index for v in verts}; bm.free(); me.update()
  add_bones(rig, [(f'tail{i}_{j}', f'tail{i}_{j - 1}' if j else 'hips', p) for i, (a, z, ps) in enumerate(chains) for j, p in enumerate(ps)])
  if c.get('side'): side(rig, body, *c['side'])
  if c.get('clean'): clean(body, c['clean'])
  g = body.vertex_groups; tails = [[g.new(name=f'tail{i}_{j}') for j in range(m)] for i in range(n)]; soft = lambda k: (lambda k: k * k * (3 - 2 * k))(max(0, min(1, k)))
  for i in picked:
    v = me.vertices[i]; p = M @ v.co; k = soft((top + 4 - p.z) / 10)   # the top stays with the body and goes over to the strips
    if k <= 0: continue
    a = math.degrees(math.atan2(p.y - mid.y, p.x)); a = a + 360 if a < (a0 + a1 - 360) / 2 else a   # the seam is in the middle of the slit
    u = max(0, min(n - 1.0001, (a - a0) / (a1 - a0) * (n - 1))); q = int(u); u -= q
    for x in list(v.groups): g[x.group].add([i], x.weight * (1 - k), 'REPLACE')
    for d, w in ((q, 1 - u), (q + 1, u)):
      s = max(0, min(m - 1, (top - p.z) / (top - chains[d][1]) * m - .5)); j = min(m - 2, int(s)); s -= j
      for t, y in ((j, 1 - s), (j + 1, s)):
        if w * y * k > .001: tails[d][t].add([i], w * y * k, 'ADD')
  print('coat:', len(skirt), 'faces,', len(picked), 'corners, hem', [round(z) for a, z, ps in chains])
def paint(name, col):
  m = bpy.data.materials.new(name); m.use_nodes = True; h = col.lstrip('#'); c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
  m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = [*[x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c], 1]; return m
def piece(rig, name, verts, faces, weights, mats, which):
  me = bpy.data.meshes.new(name); Wi = rig.matrix_world.inverted(); me.from_pydata([Wi @ v for v in verts], [], faces); o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o)
  o.matrix_world = rig.matrix_world
  for m in mats: me.materials.append(m)
  for f, k in zip(me.polygons, which): f.material_index = k
  for i, ws in enumerate(weights):
    for n, w in ws: (o.vertex_groups.get(n) or o.vertex_groups.new(name=n)).add([i], w, 'REPLACE')
  return o
def join(body, parts):
  bpy.ops.object.select_all(action='DESELECT')
  for o in parts: o.select_set(True)
  body.select_set(True); bpy.context.view_layer.objects.active = body; bpy.ops.object.join()

def scarf(rig, strips, colors):
  W = rig.matrix_world; neck = W @ rig.data.bones['neck'].head_local; out = []; mats = [paint('scarf', colors[0]), paint('scarf_end', colors[1])]
  for k, s in enumerate(strips):
    tag, n = 'scarf' + 'ABCD'[k], s.get('pieces', 5); top = neck + V(s['at']); step = s['long'] / n
    pts = [top + Vector((s.get('spread', 0) * i / n, i * 1.6, -step * i)) for i in range(n + 1)]
    add_bones(rig, [(f'{tag}{i}', 'chest' if i == 0 else f'{tag}{i-1}', p) for i, p in enumerate(pts)])
    vs, ws, fs, mk = [], [], [], []
    for i, p in enumerate(pts):
      w = s['wide'] * (.62 + .5 * i / n) / 2; cut = step * .55 if i == n else 0
      vs += [p + Vector((-w, 0, -cut * .2)), p + Vector((w * .1, .8, cut)), p + Vector((w, 0, -cut))]   # the last row is cut into two torn points
      ws += [[(f'{tag}{max(0, i-1)}', .5), (f'{tag}{min(i, n-1)}', .5)] if 0 < i < n else [(f'{tag}{min(i, n-1)}', 1)]] * 3
      if i: a = 3 * i - 3; fs += [(a, a + 1, a + 4, a + 3), (a + 1, a + 2, a + 5, a + 4)]; mk += [int(i >= n - 1)] * 2
    out.append(piece(rig, tag, vs, fs, ws, mats, mk))
  return out

BOWS = {'grip': 5, 'tip': 52, 'back': 15}
def bow(rig, colors):
  """Built standing up in front of the left wrist. Three bones: the bow, the middle of the string, and the bolt of light."""
  W = rig.matrix_world; h = W @ rig.data.bones['handL'].head_local; f = Vector((0, -1, 0)); c = h + f * 4; s = c - f * BOWS['back']
  add_bones(rig, [('bow', 'handL', c), ('bowstring', 'bow', s), ('bolt', 'bow', s)])
  vs, ws, fs, mk = [], [], [], []
  def prism(line, wide, deep, bone, mat):            # a four sided bar along a line of points
    a0 = len(vs)
    for p, r in zip(line, wide):
      for q in (Vector((r, 0, 0)), f * r * deep, Vector((-r, 0, 0)), -f * r * deep): vs.append(p + q); ws.append([(bone(p) if callable(bone) else bone, 1)])
    for i in range(len(line) - 1):
      for j in range(4): a, b = a0 + i * 4 + j, a0 + i * 4 + (j + 1) % 4; fs.append((a, b, b + 4, a + 4)); mk.append(mat)
  T = BOWS['tip']; curve = [(-1, -15), (-.82, -4), (-.45, 5), (-.12, 1), (.12, 1), (.45, 5), (.82, -4), (1, -15)]
  prism([c + Vector((0, 0, z * T)) + f * y for z, y in curve], [.4, 2.1, 3, 2.2, 2.2, 3, 2.1, .4], 1.5, 'bow', 0)
  prism([c + Vector((0, 0, -T)) - f * 15, s, c + Vector((0, 0, T)) - f * 15], [.45] * 3, 1, lambda p: 'bowstring' if (p - s).length < 1 else 'bow', 1)
  prism([s, s + f * 8, s + f * 88, s + f * 91, s + f * 114], [.3, 1.8, 1.8, 6, .1], 1, 'bolt', 1)
  return [piece(rig, 'bow', vs, fs, ws, [paint('light', colors[0]), paint('light_core', colors[1])], mk)]

# ---------- posing ----------
EASE = {'line': lambda t: t, 'in': lambda t: t ** 3, 'out': lambda t: 1 - (1 - t) ** 3, 'snap': lambda t: 1 - (1 - t) ** 5, 'soft': lambda t: t * t * (3 - 2 * t),
        'over': lambda t: 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2}
LAG = {'head': .022, 'handR': .0, 'chest': .0}       # the head follows a little late
BASE = {'hips': [0, 0, 0], 'turn': [0, 0, 0], 'chest': [0, 0, 0], 'head': [0, 0, 0], 'size': 1, 'bow': 0, 'draw': 0, 'bolt': 0, 'aim': 0, 'roll': 0, 'gripL': .2, 'gripR': .2, 'gunL': [0, 0, 0], 'gunR': [0, 0, 0],
        'handL': [24, 4, 92], 'handR': [-24, 4, 92], 'elbowL': [1, -1, -.3], 'elbowR': [-1, -1, -.3], 'footL': [11, 0, 0, 8, 0], 'footR': [-11, 0, 0, 8, 0]}
def poses(keys):
  full, cur = [], dict(BASE)
  for k in keys: cur = {**cur, **k}; full.append(dict(cur, ease=k.get('ease', 'soft')))
  def at(t):
    out = {}
    for n in BASE:
      u = max(keys[0]['t'], t - LAG.get(n, 0)) if t < keys[-1]['t'] - .05 else t
      i = next((i for i in range(1, len(full)) if u <= full[i]['t']), len(full) - 1); a, b = full[i - 1], full[i]
      e = EASE[b['ease']](min(1, max(0, (u - a['t']) / max(1e-6, b['t'] - a['t'])))); x, y = a[n], b[n]
      out[n] = [p + (q - p) * e for p, q in zip(x, y)] if isinstance(x, (list, tuple)) else x + (y - x) * e
    return out
  return at

def flip(k):                                         # the same pose with left and right swapped
  n = lambda v: [-v[0], *v[1:]]
  return {**k, 'hips': n(k['hips']), 'turn': [k['turn'][0], -k['turn'][1], -k['turn'][2]], 'chest': [k['chest'][0], -k['chest'][1], -k['chest'][2]], 'head': [k['head'][0], -k['head'][1], -k['head'][2]],
          **{a + x: n(k[a + y]) for a in ('hand', 'elbow', 'foot') for x, y in ('LR', 'RL')}, 'gripL': k['gripR'], 'gripR': k['gripL'], 'gunL': n(k['gunR']), 'gunR': n(k['gunL'])}
def round_and_round(move):                           # a smooth curve through the keys that closes on itself
  long, keys, cur = move['loop'], [], dict(BASE)
  for k in move['keys']: cur = {**cur, **k}; keys.append(dict(cur))
  if move.get('mirror'): keys += [dict(flip(k), t=k['t'] + long / 2) for k in keys]
  def at(t):
    t %= long; n = len(keys); i = max(j for j in range(n) if keys[j]['t'] <= t + 1e-6); K = [keys[(i + d) % n] for d in (-1, 0, 1, 2)]
    t1 = K[1]['t']; t2 = K[2]['t'] + (long if i + 1 >= n else 0); u = (t - t1) / (t2 - t1)
    f = lambda a, b, c, d: b + .5 * u * (c - a + u * (2 * a - 5 * b + 4 * c - d + u * (3 * (b - c) + d - a)))
    return {m: [f(*q) for q in zip(*[k[m] for k in K])] if isinstance(BASE[m], (list, tuple)) else f(*[k[m] for k in K]) for m in BASE}
  return at

GUNS = {}                                            # L, R: { ahead, top }, which way the barrel and the top of the gun point while the model stands as it was made
def wrist(side, arm, way):
  if not way[2] or side not in GUNS: return arm
  g = GUNS[side]; a = Vector(g['ahead']).normalized(); up = Vector(g['top']); M = lambda a, u: (lambda z: Matrix((a, z.cross(a), z)).transposed())((u - a * u.dot(a)).normalized())
  there = turned([-way[1], 0, way[0]]) @ M(Vector((0, -1, 0)), Vector((0, 0, 1))) @ M(a, up).transposed()
  return arm.to_quaternion().slerp(there.to_quaternion(), max(0, min(1, way[2]))).to_matrix()

class Poser:
  def __init__(s, rig):
    s.rig, W = rig, rig.matrix_world; s.k = W.to_scale().x; s.bones = sorted(rig.data.bones, key=lambda b: b.name in ('bow', 'bowstring', 'bolt'))  # the bow last, it needs both hands
    s.H = {b.name: W @ b.head_local for b in s.bones}; s.R = {b.name: b.matrix_local.to_3x3().normalized() for b in s.bones}; s.par = {b.name: b.parent.name if b.parent else None for b in s.bones}
    s.ankle = (s.H['footL'].z + s.H['footR'].z) / 2
  def limb(s, a, target, up, mid, end, fold, pole):
    """Bends a two bone limb to reach a point. Returns the turn of each bone."""
    H = s.H; r1, r2 = H[mid] - H[up], H[end] - H[mid]; l1, l2 = r1.length, r2.length; d = target - a; n = max(abs(l1 - l2) + .5, min(d.length, (l1 + l2) * .998)); d = d.normalized()
    p = pole - d * pole.dot(d); p = p.normalized() if p.length > 1e-4 else d.orthogonal().normalized()
    c = (l1 * l1 + n * n - l2 * l2) / (2 * l1 * n); c = max(-1, min(1, c)); m = a + d * (l1 * c) + p * (l1 * math.sqrt(1 - c * c)); e = a + d * n
    def frame(x, nrm): x = x.normalized(); z = (nrm - x * nrm.dot(x)).normalized(); return Matrix((x, z.cross(x), z)).transposed()
    rest = r1.cross(fold); now = -d.cross(p); u, v = m - a, e - m
    return frame(u, now) @ frame(r1, rest).transposed(), frame(v, now) @ frame(r2, rest).transposed(), e
  def solve(s, q):
    H, D, P = s.H, {}, {}
    def put(n, turn): p = s.par[n]; D[n] = turn; P[n] = P[p] + D[p] @ (H[n] - H[p]) * s.grow if p else None
    s.grow = 1; D['hips'] = turned(q['turn']); P['hips'] = H['hips'] + V(q['hips'])
    third = turned([x / 3 for x in q['chest']]); fwd, back = Vector((0, -1, 0)), Vector((0, 1, 0)); I = Matrix.Identity(3)
    for b in s.bones:
      n = b.name; p = s.par[n]
      if n == 'hips' or n in D and n in P: continue
      side = n[-1]
      if n in ('spine', 'spine1', 'chest'): put(n, D[p] @ third)
      elif n == 'neck': put(n, D[p].to_quaternion().slerp(turned(q['head']).to_quaternion(), .5).to_matrix())
      elif n == 'head': put(n, turned(q['head']))
      elif n in ('armL', 'armR'):
        put(n, I); D[n], lo, e = s.limb(P[n], V(q['hand' + side]), n, 'fore' + side, 'hand' + side, fwd, V(q['elbow' + side])); s.low = {**getattr(s, 'low', {}), 'fore' + side: lo}
      elif n in ('legL', 'legR'):
        f = q['foot' + side]; sg = 1 if side == 'L' else -1; yaw = Matrix.Rotation(math.radians(sg * f[3]), 3, 'Z'); put(n, I)
        lift = math.radians(f[4]); t = V(f[:3]) + Vector((0, H['hips'].y + 2, s.ankle)) + yaw @ Vector((0, -math.sin(lift) * s.ankle * .6, math.sin(abs(lift)) * s.ankle * 1.1))
        D[n], lo, e = s.limb(P[n], t, n, 'shin' + side, 'foot' + side, back, yaw @ Vector((0, -1, 0))); s.low = {**getattr(s, 'low', {}), 'shin' + side: lo, 'foot' + side: yaw @ Matrix.Rotation(lift, 3, 'X')}
      elif n in getattr(s, 'low', {}) and n[:-1] in ('fore', 'shin', 'foot'): put(n, s.low[n])
      elif n[:-1] == 'toe': f = q['foot' + side]; put(n, D[p] @ Matrix.Rotation(math.radians(-max(0, f[4]) * .8), 3, 'X'))
      elif n in ('handL', 'handR'): put(n, wrist(side, D[p], q['gun' + side]))
      elif n == 'bow': put(n, turned([-q['aim'], q['roll'], 0]))
      elif n in ('bowstring', 'bolt'):
        put(n, D[p]); P[n] = P[n].lerp(P['handR'] + D['bow'] @ Vector((0, -3, 0)), q['draw']) if 'handR' in P else P[n]
      elif 'Hand' in n and ('Index' in n or 'Middle' in n or 'Ring' in n or 'Pinky' in n):
        sd = 'L' if n.startswith('Left') else 'R'; d = (H['hand' + sd] - H['fore' + sd]).normalized(); palm = Vector((-1 if sd == 'L' else 1, 0, -.6))
        put(n, D[p] @ Matrix.Rotation(math.radians(62 * q['grip' + sd]), 3, d.cross(palm).normalized()))
      else: put(n, D[p])
    return D, P
  def key(s, q, frame):
    D, P = s.solve(q); Wq = s.rig.matrix_world.to_3x3().normalized(); pb = s.rig.pose.bones
    for b in s.bones:
      n = b.name; p = s.par[n]; x = pb[n]; x.rotation_mode = 'QUATERNION'; R = s.R[n]; par = D[p] if p else Matrix.Identity(3)
      r = (R.transposed() @ par.transposed() @ D[n] @ R).to_quaternion()
      if n in s.lastq and s.lastq[n].dot(r) < 0: r.negate()
      s.lastq[n] = r; x.rotation_quaternion = r; x.keyframe_insert('rotation_quaternion', frame=frame)
      if n in ('hips', 'bowstring', 'bolt'):
        want = P[n] - (P[p] + par @ (s.H[n] - s.H[p]) if p else s.H[n]); x.location = R.transposed() @ par.transposed() @ want / s.k; x.keyframe_insert('location', frame=frame)
      if n in ('hips', 'bow', 'bolt'):
        v = max(.001, q['size'] if n == 'hips' else q[n]); x.scale = (v, v, v); x.keyframe_insert('scale', frame=frame)

def make(rig, name, move, fps):
  ad = rig.animation_data_create(); act = bpy.data.actions.new(name); ad.action = act; ps = Poser(rig); ps.lastq = {}; at = round_and_round(move) if move.get('loop') else poses(move['keys']); n = round(move.get('loop', move['keys'][-1]['t']) * fps)
  for i in range(n + 1): ps.key(at(i / fps), i)
  ad.action = None
  for b in rig.pose.bones: b.matrix_basis = Matrix.Identity(4)
  return act

def fix(rig, act, turns, legs=1):
  """Turns bones in every frame of a recorded clip, measured against the world and not the bone."""
  ad = use(rig, act); sc = bpy.context.scene; s, e = [round(x) for x in act.frame_range]; names = [b.name for b in rig.data.bones if b.name in turns]
  for c in curves(act):
    if c.data_path == 'pose.bones["hips"].location':
      for k in c.keyframe_points: k.co.y *= legs; k.handle_left.y *= legs; k.handle_right.y *= legs
  want = {}
  for f in range(s, e + 1):
    sc.frame_set(f); add = {}
    for b in rig.data.bones:                         # a turn carries on to everything above it, like a real spine
      p = add.get(b.parent.name, Matrix.Identity(3)) if b.parent else Matrix.Identity(3); add[b.name] = p
      if b.name in turns:
        pb = rig.pose.bones[b.name]; now = p @ pb.matrix.to_3x3().normalized(); T = turned(turns[b.name]); add[b.name] = T @ p
        par = p @ rig.pose.bones[b.parent.name].matrix.to_3x3().normalized() if b.parent else Matrix.Identity(3); rest = (b.parent.matrix_local.to_3x3().normalized().transposed() if b.parent else Matrix.Identity(3)) @ b.matrix_local.to_3x3().normalized()
        want[(b.name, f)] = (rest.transposed() @ par.transposed() @ T @ now).to_quaternion()
  for c in [c for c in curves(act) if any(c.data_path.startswith(f'pose.bones["{n}"].rotation') for n in names)]:
    for l in act.layers:
      for st in l.strips:
        for bag in st.channelbags:
          if c in list(bag.fcurves): bag.fcurves.remove(c)
  last = {}
  for (n, f), q in want.items():
    if n in last and last[n].dot(q) < 0: q.negate()
    last[n] = q; pb = rig.pose.bones[n]; pb.rotation_mode = 'QUATERNION'; pb.rotation_quaternion = q; pb.keyframe_insert('rotation_quaternion', frame=f)
  for n in ('bow', 'bolt'):
    if n in rig.pose.bones: rig.pose.bones[n].scale = (.001,) * 3; rig.pose.bones[n].keyframe_insert('scale', frame=s); rig.pose.bones[n].keyframe_insert('scale', frame=e)
  ad.action = None
  for b in rig.pose.bones: b.matrix_basis = Matrix.Identity(4)
