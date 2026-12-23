"""The suitcase in Roamer's left hand, for build.py: add(rig, body, T).
Bones: `case` (its middle is the grip, inside the fist) and `lid` under it, the outer half with the stickers, hinged along the bottom of the seam.
In every clip: the left arm is held a little away from him and swings less, because the case is heavy. The fingers are closed round the handle.
The case hangs straight down whatever the hand does, and swings a little behind the hand.
Numbers are "case" in tune.json, in game units and degrees:
  size, thick   how long the case is, and its thickness against Cameron's model (1 is unchanged)
  out           how far the upper arm and the forearm are turned away from him, wider where he stands with his feet apart (stand)
  calm          how much of the arm's own swing is taken away, 0 to 1. fist: how much the hand turns to hang straight with its palm to his leg, 0 to 1
  curl          how far the three joints of each finger close, thumb: how far its joints turn in over them
  grip          middle of the handle from the knuckles: [down the hand, out of the palm]
  swing, late   degrees of swing for each unit the hand moves back and forth, and how many frames behind the hand
  A clip in tune.json can have its own "case" with some of these numbers: his walk and idle were recorded with a case in the hand, so they need less help.
  tilt          degrees the bottom of the case hangs away from him, so it clears the skirt of the coat
  sway          degrees it sways while he stands still, once each time the idle goes round
Clips made later in code (moves.py) do not know about the case: call hold() on them too."""
import bpy, bmesh, math, os
from mathutils import Vector, Matrix, Quaternion
import moves
HERE = os.path.dirname(os.path.abspath(__file__)); FBX = os.path.join(HERE, '..', 'art', 'roamer', 'case.fbx')
SEAM, BAR = -.037, Vector((.002, -.012, .767))   # in the raw model: where the two halves meet, and the middle of the handle
INK, PATCH = (.21, .02, .035), (4, 4, 34, 16)   # the lining: dark red, painted on an empty corner of the case's own picture (pixels from the top left, at 512)
FINGERS = ('Index', 'Middle', 'Ring', 'Pinky'); rot = lambda axis, deg: Matrix.Rotation(math.radians(deg), 3, axis)

def pieces(o):
  """the points of each loose piece of a mesh"""
  todo, out = set(range(len(o.data.vertices))), []; near = {i: [] for i in todo}
  for e in o.data.edges: a, b = e.vertices; near[a].append(b); near[b].append(a)
  while todo:
    s, got = [todo.pop()], []
    while s: x = s.pop(); got.append(x); new = [q for q in near[x] if q in todo]; todo.difference_update(new); s += new
    out.append(got)
  return out
def ring(pts):
  """the outline round a set of points, seen from the front"""
  pts = sorted({(round(p.x, 4), round(p.z, 4)) for p in pts}); half = []
  for run in (pts, pts[::-1]):
    h = []
    for p in run:
      while len(h) > 1 and (h[-1][0] - h[-2][0]) * (p[1] - h[-2][1]) - (h[-1][1] - h[-2][1]) * (p[0] - h[-2][0]) <= 1e-5: h.pop()
      h.append(p)
    half += h[:-1]
  return half

def model(uvname):
  """the case in two halves with a dark red lining. Vertex groups case and lid"""
  old = set(bpy.data.objects); bpy.ops.import_scene.fbx(filepath=FBX); o = next(x for x in bpy.data.objects if x not in old and x.type == 'MESH')
  o.data.transform(o.matrix_world); o.parent = None; o.matrix_world = Matrix(); o.name = 'case'
  whole = {i for got in pieces(o) if min(o.data.vertices[i].co.z for i in got) > .6 for i in got}   # the handle and its feet stay in one piece on the inner half
  for i in whole:   # a slimmer bar, so his short fingers reach round it
    v = o.data.vertices[i].co
    if v.z > .7: v.y = BAR.y + (v.y - BAR.y) * .72; v.z = .748 if v.z < .74 else v.z
  main = set(max(pieces(o), key=len)); bm = bmesh.new(); bm.from_mesh(o.data); uv = bm.loops.layers.uv[0]
  keep = bm.verts.layers.int.new('keep'); box = bm.verts.layers.int.new('box')
  for v in bm.verts: v[keep] = v.index in whole; v[box] = v.index in main
  geom = [x for g in (bm.verts, bm.edges, bm.faces) for x in g if not (x[keep] if isinstance(x, bmesh.types.BMVert) else any(v[keep] for v in x.verts))]
  boxed = {f for f in bm.faces if all(v[box] for v in f.verts)}
  r = bmesh.ops.bisect_plane(bm, geom=geom, plane_co=(0, SEAM, 0), plane_no=(0, 1, 0), dist=1e-5); cut = [x for x in r['geom_cut'] if isinstance(x, bmesh.types.BMEdge)]
  edge = ring([v.co for e in cut for v in e.verts if any(f in boxed or all(w[box] or w.link_edges[0] in cut for w in f.verts) for f in e.link_faces) and v.co.z < .682 and v.co.z > -.001])
  bmesh.ops.split_edges(bm, edges=cut)
  side = bm.faces.layers.int.new('lid')
  for f in bm.faces: f[side] = int(f.calc_center_median().y < SEAM and not any(v[keep] for v in f.verts))
  mid = Vector((sum(p[0] for p in edge) / len(edge), 0, sum(p[1] for p in edge) / len(edge))); wide = max(abs(p[0]) for p in edge); u0 = ((PATCH[0] + PATCH[2]) / 1024, 1 - (PATCH[1] + PATCH[3]) / 1024)
  for lid, deep in ((1, -.115), (0, .2)):   # each half: a flat rim along the seam, then a tray going in
    rows = [[bm.verts.new((mid.x + (x - mid.x) * s, SEAM + y, mid.z + (z - mid.z) * s)) for x, z in edge] for s, y in ((1, 0), (.93, 0), (.88, deep))]; n = len(edge); new = []
    for a, b in zip(rows, rows[1:]): new += [bm.faces.new((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i])) for i in range(n)]
    new.append(bm.faces.new(rows[2])); bm.normal_update()
    for f in new:
      if (f.normal.y if abs(f.normal.y) > .5 else (mid - f.calc_center_median()).dot(f.normal)) * ((1 if lid else -1) if abs(f.normal.y) > .5 else 1) < 0: f.normal_flip()
      f[side] = lid; f.material_index = 0; f.smooth = False
      for l in f.loops: l[uv].uv = u0
  bm.verts.index_update(); on = {}
  for f in bm.faces:
    for v in f.verts: on[v.index] = 'lid' if f[side] else 'case'
  bm.to_mesh(o.data); bm.free(); o.vertex_groups.clear()
  for name in ('case', 'lid'): o.vertex_groups.new(name=name).add([i for i, g in on.items() if g == name], 1, 'REPLACE')
  o.data.uv_layers[0].name = uvname; o.data.materials[0].name = 'case'
  for node in o.data.materials[0].node_tree.nodes:   # its picture at half size, with the lining painted in
    if node.type != 'TEX_IMAGE' or not node.image: continue
    img = node.image
    if img.size[0] != 512:
      img.scale(512, 512); px = list(img.pixels)
      for y in range(PATCH[1], PATCH[3]):
        for x in range(PATCH[0], PATCH[2]): i = ((511 - y) * 512 + x) * 4; px[i:i + 3] = INK
      img.pixels[:] = px; img.pack()
  bsdf = next(n for n in o.data.materials[0].node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
  for l in list(o.data.materials[0].node_tree.links):
    if l.to_node == bsdf and l.to_socket.name == 'Alpha': o.data.materials[0].node_tree.links.remove(l)   # it is solid
  bsdf.inputs['Alpha'].default_value = 1
  return o

class Hand:
  """his left hand as he stands in the rest pose: down (along the hand), palm (out of it) and front (pinky to index finger)"""
  def __init__(s, rig):
    J = s.J = lambda n: rig.matrix_world @ rig.data.bones[n].head_local; H = 'LeftHand'
    f = J(H + 'Index1') - J(H + 'Pinky1'); d = J(H + 'Middle1') - J('handL'); s.down = (d - f * d.dot(f) / f.dot(f)).normalized(); s.front = f.normalized(); s.palm = s.down.cross(s.front)
    if s.palm.dot(J('hips') - J('handL')) < 0: s.palm.negate()   # the palm faces his leg
    s.knuckles = (J(H + 'Index1') + J(H + 'Pinky1')) / 2; s.close = s.down.cross(s.palm)
    f = lambda a, b: Matrix((a.cross(b), a, b)).transposed(); s.level = f(Vector((0, -1, 0)), Vector((0, 0, -1))) @ f(s.front, s.down).transposed()   # turns the hand so it hangs straight down, front ahead

def hold(rig, act, C, still=None):
  """puts the case in his hand for one whole clip. still: [from, to] in frames, where he stands and the case only sways"""
  H = Hand(rig); sc = bpy.context.scene; moves.use(rig, act); s, e = [round(x) for x in act.frame_range]; bones = rig.data.bones; rest = {b.name: b.matrix_local.to_3x3().normalized() for b in bones}
  mine = ['armL', 'foreL', 'handL', 'case'] + [b.name for b in bones['handL'].children_recursive if b.name.startswith('LeftHand')]; now = []
  for f in range(s, e + 1): sc.frame_set(f); now.append({n: (rig.pose.bones[n].matrix.to_3x3().normalized() @ rest[n].transposed()).to_quaternion() for n in ('shoulderL', 'armL', 'foreL', 'handL')} | {'at': rig.matrix_world @ rig.pose.bones['armL'].head, 'hips': rig.matrix_world @ rig.pose.bones['hips'].head})
  mean = {}
  for n in ('armL', 'foreL', 'handL'):
    a = now[0][n]; t = Quaternion((0, 0, 0, 0))
    for q in now: v = q[n]; t = t + (v if v.dot(a) >= 0 else -v)
    mean[n] = t.normalized()
  wide = C['stand'] if still else C['out']; side = Vector((0, 1, 0)); turns, path = [], []; L1, L2 = H.J('foreL') - H.J('armL'), H.J('handL') - H.J('foreL')
  for q in now:
    D = {'shoulderL': q['shoulderL'].to_matrix()}
    for n, out in (('armL', wide[0]), ('foreL', wide[1])): D[n] = rot(side, -out) @ q[n].slerp(mean[n], C['calm']).to_matrix()
    D['handL'] = (rot(side, -wide[1]) @ q['handL'].slerp(mean['handL'], C['calm']).to_matrix()).to_quaternion().slerp(H.level.to_quaternion(), C['fist']).to_matrix()
    for name in FINGERS + ('Thumb',):
      a = 0
      for i in range(1, 5):
        b = f'LeftHand{name}{i}'
        if b not in bones: continue
        a += C['thumb' if name == 'Thumb' else 'curl'][i - 1] if i < 4 else 0; D[b] = D['handL'] @ rot(H.front.cross(H.palm) if name == 'Thumb' else H.close, a)
    turns.append(D); hand = q['at'] + D['armL'] @ L1 + D['foreL'] @ L2; path.append(hand - q['hips'])
  N = len(turns); av = sum((p.y for p in path)) / N; ax = sum((p.x for p in path)) / N; late = C['late']
  def lag(i):
    j = i - late if i >= late else 0 if still else i - late + N - 1   # a walk goes round, so its start follows its end
    a = int(j); u = j - a; p = path[a].lerp(path[min(N - 1, a + 1)], u); return p.y - av, p.x - ax
  for bag in [b for l in act.layers for st in l.strips for b in st.channelbags]:
    for c in [c for c in bag.fcurves if c.data_path.split('"')[1:2] and c.data_path.split('"')[1] in mine]: bag.fcurves.remove(c)
  last = {}
  for i, D in enumerate(turns):
    f = s + i; y, x = lag(i); fwd = D['handL'] @ H.front; yaw = math.degrees(math.atan2(fwd.x, -fwd.y)); w = 0
    if still and still[0] <= f <= still[1]: w = math.sin(2 * math.pi * (f - still[0]) / (still[1] - still[0])) * C['sway']
    D['case'] = rot('Y', -C['tilt']) @ rot('Z', yaw) @ rot('X', C['swing'] * y + w) @ rot('Y', -C['swing'] * .5 * x + w * .4)
    for n in mine:
      p = bones[n].parent.name; q = (rest[n].transposed() @ D[p].transposed() @ D[n] @ rest[n]).to_quaternion()
      if n in last and last[n].dot(q) < 0: q.negate()
      last[n] = q; pb = rig.pose.bones[n]; pb.rotation_mode = 'QUATERNION'; pb.rotation_quaternion = q; pb.keyframe_insert('rotation_quaternion', frame=f)
  rig.animation_data.action = None
  for b in rig.pose.bones: b.matrix_basis.identity()

def add(rig, body, T):
  C = T['case']; H = Hand(rig); o = model(body.data.uv_layers[0].name); k = C['size']; grip = H.knuckles + H.down * C['grip'][0] + H.palm * C['grip'][1]
  F = Matrix.Translation(grip) @ Matrix.Rotation(math.radians(90), 4, 'Z') @ Matrix.Diagonal((k, k * C['thick'], k, 1)) @ Matrix.Translation(-BAR)   # long side the way he walks, stickers away from his leg
  o.data.transform(F); moves.add_bones(rig, [('case', 'handL', grip), ('lid', 'case', F @ Vector((0, SEAM, .004)))])
  fps = bpy.context.scene.render.fps
  for act in list(bpy.data.actions):
    name, c = next((n, c) for n, c in T['clips'].items() if act.name.split('|')[1].startswith(c['from'])); hold(rig, act, {**C, **c.get('case', {})}, [x * fps + act.frame_range[0] for x in c['cut']] if name == 'idle' and 'cut' in c else None)
  return [o]
