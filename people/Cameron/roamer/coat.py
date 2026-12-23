"""Roamer's long coat, put on him by build.py: Cameron's Tripo coat over his body, in place of the short jacket his body came with.
The raw file stays in people/Cameron/art/roamer/, off GitHub: coat.fbx, a mesh with no bones.
What happens: sized and set on his shoulders, the sleeves turned down to his arms, the long skirt cut into rows so it can bend, then bones.
The top follows the bones he has. The skirt hangs on chains of new bones round it, tail<chain>_<n>, public/tails.js makes them swing.
tune.json, "coat": size, at (left, back, up of the coat's hem), sleeve (degrees down, length, thickness), hem (how wide the bottom is),
waist (where the chains start), low (where they end), rows (how many bones in a chain), pic (picture size), deep and shade (darker darks, and how bright: 1 is as made), colour (how strong), skin (which faces of the skirt count as its lining)."""
import bmesh, bpy, math, os
import numpy as np
from mathutils import Matrix, Vector
import moves
HERE = os.path.dirname(os.path.abspath(__file__))
# where the chains hang, seen from above: degrees from straight ahead, + is his left. The first and the last are the two edges of the slit
CHAINS = [8, 40, 84, 132, 180, 228, 276, 320, 358]
soft = lambda x: (lambda t: t * t * (3 - 2 * t))(min(1, max(0, x)))

def undress(body):
  """takes off the short jacket: everything orange or brown between his belt and his neck. Hands, white cuffs, shirt collar and trousers stay"""
  img = next(n.image for n in body.data.materials[0].node_tree.nodes if n.type == 'TEX_IMAGE'); w, h = img.size; px = np.array(img.pixels[:]).reshape(h, w, 4)
  uv = body.data.uv_layers.active.data; bm = bmesh.new(); W = body.matrix_world; gone = []
  for f in body.data.polygons:
    c = W @ f.center
    if not 88 < c.z < 146 or abs(c.x) > 38: continue
    mid = sum((Vector(uv[i].uv) for i in f.loop_indices), Vector((0, 0))) / len(f.loop_indices); pts = [mid] + [mid.lerp(Vector(uv[i].uv), .6) for i in f.loop_indices]
    r, g, b = np.mean([px[int(p.y % 1 * h) % h, int(p.x % 1 * w) % w, :3] for p in pts], 0)
    if r - b > .1 and r < .8 and b < .42 or c.z > 104 and r < .55: gone.append(f.index)
  bm.from_mesh(body.data); bm.faces.ensure_lookup_table(); bmesh.ops.delete(bm, geom=[bm.faces[i] for i in gone], context='FACES'); bm.to_mesh(body.data); bm.free(); return len(gone)

def slim(body, J, k):
  """thinner thighs, k of what they were (across, front to back), and back to normal halfway down the shin. The coat hides them, and a raised knee would come through it"""
  W = body.matrix_world; I = W.inverted(); names = {g.index: g.name for g in body.vertex_groups}
  for v in body.data.vertices:
    p = W @ v.co
    for sd in 'LR':
      w = sum(g.weight for g in v.groups if names[g.group] in ('leg' + sd, 'shin' + sd)); hip, knee, foot = J['leg' + sd], J['shin' + sd], J['foot' + sd]
      if w < .05 or p.z < foot.z: continue
      ax = hip.lerp(knee, min(1, max(0, (hip.z - p.z) / (hip.z - knee.z)))) if p.z > knee.z else knee.lerp(foot, (knee.z - p.z) / (knee.z - foot.z)); back = soft((knee.z - p.z) / ((knee.z - foot.z) * .5))
      f = (1 - back) * w; y = ax.y + 8; p = Vector((ax.x + (p.x - ax.x) * (1 + (k[0] - 1) * f), y + (p.y - y) * (1 + (k[1] - 1) * f), p.z))   # the front goes in, the back stays
    v.co = I @ p

def fill(img):
  """the picture is black between its pieces and has black scratches on them. The colors next to them grow over it, or dark dots show along every edge"""
  w, h = img.size; px = np.array(img.pixels[:]).reshape(h, w, 4); q = px[:, :, :3] * 1; ok = q.max(2) > .02
  for _ in range(24):
    tot, n = np.zeros_like(q), np.zeros(ok.shape)
    for d, a in ((1, 0), (-1, 0), (1, 1), (-1, 1)): k = np.roll(ok, d, a); tot += np.roll(q, d, a) * k[..., None]; n += k
    new = ~ok & (n > 0); q[new] = tot[new] / n[new][:, None]; ok |= new
  px[:, :, :3] = q; img.pixels[:] = px.ravel()

def add(rig, body, T):
  C = T['coat']; J = {b.name: rig.matrix_world @ b.head_local for b in rig.data.bones}
  old = set(bpy.data.objects); had = set(bpy.data.images); bpy.ops.import_scene.fbx(filepath=os.path.join(HERE, '..', 'art', 'roamer', 'coat.fbx')); new = [o for o in bpy.data.objects if o not in old]; o = next(x for x in new if x.type == 'MESH')
  M = Matrix.Translation(Vector(C['at'])) @ Matrix.Scale(200 * C['size'], 4) @ o.matrix_world
  o.parent = None; o.data.transform(M); o.matrix_world = Matrix(); o.modifiers.clear(); o.vertex_groups.clear(); o.name = 'coat'
  for x in new:
    if x is not o: bpy.data.objects.remove(x, do_unlink=True)
  s, z0 = C['size'], C['at'][2]; up = lambda z: z0 + z * s          # coat's own height (0 to 200) to game height
  bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=.005)
  # ---------- sleeves ----------
  S = {k: Vector((sg * 32 * s + C['at'][0], C['at'][1] - 5 * s, up(167))) for k, sg in (('L', 1), ('R', -1))}; E = {k: Vector((sg * 77 * s + C['at'][0], C['at'][1] - 7 * s, up(119))) for k, sg in (('L', 1), ('R', -1))}
  isle = lambda v, k: (v - S[k]).dot((E[k] - S[k]).normalized())      # how far down the sleeve
  arm = bm.verts.layers.int.new('arm')
  for v in bm.verts:
    x = abs(v.co.x - C['at'][0]) / s; z = (v.co.z - z0) / s; k = 'L' if v.co.x > C['at'][0] else 'R'
    if x > 33 and z > 106 and x > 33 + (150 - z) * .5: v[arm] = 1 if k == 'L' else 2
  long = (E['L'] - S['L']).length
  for n, k in ((1, 'L'), (2, 'R')):
    d = (E[k] - S[k]).normalized()
    for at in (.22, .42, .54, .68):                                 # rows of points, so the elbow can bend
      fs = [f for f in bm.faces if any(v[arm] == n for v in f.verts) and all(v[arm] == n or isle(v.co, k) > -9 for v in f.verts)]
      got = bmesh.ops.bisect_plane(bm, geom=list({*fs, *(e for f in fs for e in f.edges), *(v for f in fs for v in f.verts)}), plane_co=S[k] + d * long * at, plane_no=d, dist=.01)
      for v in got['geom_cut']:
        if isinstance(v, bmesh.types.BMVert): v[arm] = n
  # ---------- the skirt becomes one layer: its thick inside would come through when the cloth bends. The inside of the coat is the same faces turned round (ins), in the color of the old lining ----------
  uvl = bm.loops.layers.uv.active; bm.normal_update(); mid = Vector((C['at'][0], C['at'][1], 0)); inner = []
  for f in bm.faces:
    c = f.calc_center_median(); d = Vector((c.x - mid.x, c.y - mid.y, 0)).normalized()
    if all(not v[arm] and v.co.z < up(141) for v in f.verts) and f.normal.dot(d) < C['skin']: inner.append((f.calc_area(), f))
  dark = max(inner, key=lambda q: q[0])[1]; dark = sum((l[uvl].uv for l in dark.loops), Vector((0, 0))) / len(dark.loops)
  bmesh.ops.delete(bm, geom=[f for _, f in inner], context='FACES')
  # ---------- the skirt: rows ----------
  top, low, R = C['waist'], C['low'], C['rows']; rows = [top + (low - top) * i / R for i in range(R + 1)]
  for z in rows[:-1] + [(a + b) / 2 for a, b in zip(rows[1:], rows[2:])]:
    fs = [f for f in bm.faces if not any(v[arm] for v in f.verts)]
    bmesh.ops.bisect_plane(bm, geom=list({*fs, *(e for f in fs for e in f.edges), *(v for f in fs for v in f.verts)}), plane_co=(0, 0, z), plane_no=(0, 0, 1), dist=.01)
  seam = up(105); hem = up(0)
  for v in bm.verts:
    if not v[arm] and v.co.z < seam: k = 1 + (C['hem'] - 1) * (seam - v.co.z) / (seam - hem); v.co.x = mid.x + (v.co.x - mid.x) * k; v.co.y = mid.y + (v.co.y - mid.y) * k
  # ---------- sleeves down to his arms ----------
  down, far, thick = C['sleeve']; t_of = {}
  for v in bm.verts:
    k = 'L' if v.co.x > C['at'][0] else 'R'; sg = 1 if k == 'L' else -1; t = isle(v.co, k); 
    if not v[arm]: continue
    d = (E[k] - S[k]).normalized(); w = soft((t + 6) / 14); ax = S[k] + d * t; r = v.co - ax; p = S[k] + d * (t * (1 + (far - 1) * w)) + r * (1 + (thick - 1) * w)
    v.co = p.lerp(S[k] + Matrix.Rotation(math.radians(sg * down), 3, 'Y') @ (p - S[k]), w)
  img = next(n.image for n in o.data.materials[0].node_tree.nodes if n.type == 'TEX_IMAGE'); w, h = img.size; px = np.array(img.pixels[:]).reshape(h, w, 4)
  def bright(f): u = sum((l[uvl].uv for l in f.loops), Vector((0, 0))) / len(f.loops); return px[int(u.y * h) % h, int(u.x * w) % w, 0] > .45   # not the dark collar and the buttons, they are dark on both sides
  ins = bmesh.ops.duplicate(bm, geom=bm.faces[:])['geom']; ins = [f for f in ins if isinstance(f, bmesh.types.BMFace)]; bmesh.ops.reverse_faces(bm, faces=ins)
  for f in filter(bright, ins):
    for l in f.loops: l[uvl].uv = dark
  print('COAT', len(bm.verts), 'points', len(bm.faces), 'faces; jacket faces gone:', undress(body))
  slim(body, J, C['thigh'])
  # ---------- bones ----------
  def ring(a, z):                                                   # the outside of the skirt in one direction, at one height
    d = Vector((math.sin(math.radians(a)), -math.cos(math.radians(a)), 0)); best = -1
    for e in bm.edges:
      p, q = e.verts[0].co, e.verts[1].co
      if e.verts[0][arm] or e.verts[1][arm] or abs(p.z - z) > .6 or abs(q.z - z) > .6: continue
      p2, q2 = p - mid, q - mid; n = Vector((-d.y, d.x)); u, w = n.x * p2.x + n.y * p2.y, n.x * q2.x + n.y * q2.y
      if u * w <= 0 and abs(u - w) > 1e-6: k = u / (u - w); best = max(best, (p2.lerp(q2, k)).dot(d))
    if best < 0: return ring(a + (1 if a < 180 else -1), z)         # in the slit: go sideways until there is cloth
    return mid + d * best + Vector((0, 0, z))
  for c, a in enumerate(CHAINS):
    p, q = ring(a, top), ring(a, rows[-2]); q = p + (q - p) * ((top - low) / (top - rows[-2])); pts = [p.lerp(q, i / R) for i in range(R + 1)]
    moves.add_bones(rig, [(f'tail{c}_{i}', 'hips' if i == 0 else f'tail{c}_{i-1}', x) for i, x in enumerate(pts[:-1])])
  # ---------- which bone moves which point ----------
  spine = ['hips', 'spine', 'spine1', 'chest']; hs = [J['hips'].z - 4, J['spine'].z, J['spine1'].z, J['chest'].z]
  def trunk(z):
    if z <= hs[0]: return {'hips': 1}
    for i in range(3):
      if z < hs[i + 1]: k = soft((z - hs[i]) / (hs[i + 1] - hs[i])); return {spine[i]: 1 - k, spine[i + 1]: k}
    return {'chest': 1}
  def skirt(p):
    a = math.degrees(math.atan2(p.x - mid.x, -(p.y - mid.y))) % 360; n = len(CHAINS)
    if a <= CHAINS[0]: around = {0: 1}
    elif a >= CHAINS[-1]: around = {n - 1: 1}
    else: i = next(i for i in range(n - 1) if a <= CHAINS[i + 1]); k = (a - CHAINS[i]) / (CHAINS[i + 1] - CHAINS[i]); around = {i: 1 - k, i + 1: k}
    f = (top - p.z) / (top - low) * R; f = min(R - .5, max(0, f)); i = int(f + .5); k = f + .5 - i   # the middle of a bone follows that bone, a joint shares its two
    along = {max(0, i - 1): 1 - k, min(R - 1, i): k} if i else {0: 1}
    if i and max(0, i - 1) == min(R - 1, i): along = {i - 1: 1}
    return {f'tail{c}_{j}': x * y for c, x in around.items() for j, y in along.items()}
  W = {}
  for v in bm.verts:
    p = v.co; k = 'L' if p.x > mid.x else 'R'; w = trunk(p.z)
    if v[arm] or p.z > up(150) and abs(p.x - mid.x) > 20 * s:
      a, f, h = J['arm' + k], J['fore' + k], J['hand' + k]; u = (f - a).normalized(); l = (f - a).length; t = (p - a).dot(u); arm_ = soft((abs(p.x - J['chest'].x) - 11) / 9) if not v[arm] else soft((t + 2) / 9 + .45); elbow = soft((t - l + 5) / 10) if v[arm] else 0
      w = {n: x * (1 - arm_) for n, x in w.items()}; w['arm' + k] = arm_ * (1 - elbow); w['fore' + k] = arm_ * elbow
    elif p.z < top + 5:
      b = soft((top + 5 - p.z) / 8); q = skirt(p); w = {n: x * (1 - b) for n, x in w.items()}
      for n, x in q.items(): w[n] = w.get(n, 0) + x * b
    W[v.index] = w
  bm.verts.index_update(); W = {v.index: x for v, x in zip(bm.verts, W.values())}
  bm.to_mesh(o.data); bm.free()
  for i, w in W.items():
    w = dict(sorted(w.items(), key=lambda q: -q[1])[:4]); tot = sum(w.values())                                   # a point can follow four bones at most
    for n, x in w.items():
      if x / tot > .01: (o.vertex_groups.get(n) or o.vertex_groups.new(name=n)).add([i], x / tot, 'REPLACE')
  if o.data.has_custom_normals:
    bpy.context.view_layer.objects.active = o; o.select_set(True); bpy.ops.mesh.customdata_custom_splitnormals_clear()
  for f in o.data.polygons: f.use_smooth = False
  o.data.uv_layers[0].name = body.data.uv_layers.active.name; o.data.materials[0].name = 'coat'
  o.data.materials[0].use_backface_culling = True
  img = next(n.image for n in o.data.materials[0].node_tree.nodes if n.type == 'TEX_IMAGE'); fill(img); img.scale(C['pic'], C['pic']); img.name = 'coat'; 
  px = np.array(img.pixels[:]).reshape(-1, 4); c = px[:, :3] ** C['deep'] * C['shade']; m = c.mean(1, keepdims=True); px[:, :3] = np.clip(m + (c - m) * C['colour'], 0, 1); img.pixels[:] = px.ravel()   # his short jacket's shade of camel, before build.py lightens everything
  for q in (o, body):                                               # nothing on him is see through, so the game need not treat him like glass
    t = q.data.materials[0].node_tree
    for l in [l for l in t.links if l.to_socket.name == 'Alpha']: t.links.remove(l)
  o.data.transform(rig.matrix_world.inverted()); o.matrix_world = rig.matrix_world.copy(); return [o]
