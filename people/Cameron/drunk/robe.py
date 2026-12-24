"""Drunk's robe: Cameron's Tripo robe, open in front, put on her by build.py before the rope goes round it.
The raw files stay in people/Cameron/art/drunk/, off GitHub: robe.fbx, a mesh with no bones, and robe.png, its picture.
What happens: sized and set on her, the sleeves turned to her arms, the back of the collar pressed in, the waist pulled in where the rope sits, then bones.
The top follows the bones she has. Below the rope it hangs on chains of new bones, tail<chain>_<n>, public/tails.js makes them swing (its numbers for her are in OWN there).
tune.json, robe: size (its width, sleeve to sleeve), at (left, back, up of the lowest hem), sleeve (degrees up, longer, thicker, how much stays of the half that looks at her body: her arms hang close to the rope), arm (where a sleeve starts and ends in the raw file, across and up),
collar (how far behind her the collar may stand, how much of the rest stays), waist (how far the cloth stays off her under the rope, and how far up and down it is pulled in),
clear (how far the rest stays off her), flare (how much wider the skirt gets on the way down), slim and thigh (how thick her arms are inside the sleeves, and her thighs), top and low (where the chains start and end), rows (bones in a chain), chains (where they hang, in degrees from straight ahead, + is her left. The first and the last are the front edges), pic, shade"""
import bmesh, bpy, heapq, math, os, tempfile
import numpy as np
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree
import moves
ART = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'art', 'drunk'); UP = Vector((0, 0, 1))
soft = lambda x: (lambda t: t * t * (3 - 2 * t))(min(1, max(0, x)))

def put(rig, body, C, belt):
  J = {b.name: rig.matrix_world @ b.head_local for b in rig.data.bones}; old = set(bpy.data.objects); had = set(bpy.data.images)
  bpy.ops.import_scene.fbx(filepath=os.path.join(ART, 'robe.fbx')); new = [o for o in bpy.data.objects if o not in old]; o = next(x for x in new if x.type == 'MESH')
  S = C['size']; at = Vector(C['at']); o.data.transform(Matrix.Translation(at) @ Matrix.Scale(S, 4) @ o.matrix_world); o.parent = None; o.matrix_world = Matrix(); o.modifiers.clear(); o.vertex_groups.clear(); o.name = 'robe'
  for x in new:
    if x is not o: bpy.data.objects.remove(x, do_unlink=True)
  mid = Vector((J['hips'].x, J['hips'].y + 1.5, 0)); bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=.02); bmesh.ops.triangulate(bm, faces=bm.faces[:]); arm = bm.verts.layers.int.new('arm')

  # ----- her body without arms, hair and head, to keep the cloth off it -----
  g = {x.index: x.name.lower() for x in body.vertex_groups}; P = [body.matrix_world @ v.co for v in body.data.vertices]
  part = lambda *names: [sum(x.weight for x in v.groups if any(k in g[x.group] for k in names)) > .4 for v in body.data.vertices]
  def tree(no): return BVHTree.FromPolygons(P, [tuple(p.vertices) for p in body.data.polygons if not any(no[i] for i in p.vertices)])
  trunk_ = tree(part('hand', 'fore', 'arm', 'hair', 'head')); whole = tree(part('hand', 'hair', 'head'))
  def wide(a, z):                                                    # how far her body reaches in one direction, at one height
    d = Vector((math.sin(a), -math.cos(a), 0)); q = trunk_.ray_cast(Vector((mid.x, mid.y, z)) + d * 80, -d); return 80 - q[3] if q[0] else 0

  # ----- sleeves -----
  (x0, z0), (x1, z1) = C['arm']; deg, far, thick, near = C['sleeve']
  raw = lambda v: (abs(v.co.x - at.x) / S, (v.co.z - at.z) / S)
  def far_from(seeds):                                               # how far every point is along the cloth. The sleeves touch the sides, so their place says nothing
    d = {v: 0 for v in seeds}; todo = [(0, i, v) for i, v in enumerate(seeds)]; heapq.heapify(todo); i = len(seeds)
    while todo:
      x, _, v = heapq.heappop(todo)
      if x > d[v]: continue
      for e in v.link_edges:
        q = e.other_vert(v); y = x + e.calc_length()
        if y < d.get(q, 1e9): d[q] = y; i += 1; heapq.heappush(todo, (y, i, q))
    return d
  cuff = far_from([v for v in bm.verts if raw(v)[0] > .36 and raw(v)[1] < .4]); hem = far_from([v for v in bm.verts if raw(v)[1] < .12])
  for v in bm.verts:
    x, z = raw(v)
    if z < .74 and cuff[v] < hem[v] * 1.05 and (z < .56 or x > .19 + (z - .56) * .2): v[arm] = 1 if v.co.x > at.x else 2
  for n, k, sg in ((1, 'L', 1), (2, 'R', -1)):
    A = at + Vector((sg * x0, 0, z0)) * S; B = at + Vector((sg * x1, 0, z1)) * S; d = (B - A).normalized(); long = (B - A).length
    for f in (.3, .5, .7):                                           # rows of points, so the elbow can bend
      fs = [q for q in bm.faces if all(v[arm] == n for v in q.verts)]; got = bmesh.ops.bisect_plane(bm, geom=list({*fs, *(e for q in fs for e in q.edges), *(v for q in fs for v in q.verts)}), plane_co=A + d * long * f, plane_no=d, dist=.05)
      for v in got['geom_cut']:
        if isinstance(v, bmesh.types.BMVert): v[arm] = n
    a = J['arm' + k]; h = J['hand' + k]; turn = Matrix.Rotation(-sg * math.radians(deg), 3, 'Y')
    for v in bm.verts:
      if (v.co.x - at.x) * sg <= 0: continue
      t = (v.co - A).dot(d); w = soft((t + 3) / 16) if v[arm] else 0
      if not w: continue
      ax = A + d * t; q = A + d * t * far + (v.co - ax) * thick; q = A + turn @ (q - A); u = (h - a).normalized(); n_ = Vector((u.z * sg, 0, -u.x * sg)).normalized(); now = turn @ d; mid_ = A + now * t * far; r = (q - mid_).dot(n_); q -= n_ * r * (1 - near) if r > 0 else Vector(); line = a + u * (mid_ - a).dot(u); v.co = v.co.lerp(q + (line - mid_) * soft(t / long * 1.6), w)   # its middle goes to the middle of her arm
    # inside the sleeve her arm gets slimmer, or an elbow comes through the cloth
    f = J['fore' + k]; Wi = body.matrix_world.inverted(); names = {x.index for x in body.vertex_groups if x.name in ('arm' + k, 'fore' + k)}; reach = long * far
    for v in body.data.vertices:
      w = min(1, sum(x.weight for x in v.groups if x.group in names)); p = body.matrix_world @ v.co
      if w < .05: continue
      one = (p - a).dot((f - a).normalized()) < (f - a).length; b, c = (a, f) if one else (f, h); u = (c - b).normalized(); t = (p - b).dot(u); down = t + (0 if one else (f - a).length); ax = b + u * t
      q = w * soft((down - 8) / 8) * soft((reach - 6 - down) / 12); v.co = Wi @ (ax + (p - ax) * (1 - (1 - C['slim']) * q))
  # and so do her thighs under the skirt, or the shorts come through when a knee goes up
  Wi = body.matrix_world.inverted()
  for v in body.data.vertices:
    p = body.matrix_world @ v.co
    for k in 'LR':
      w = sum(x.weight for x in v.groups if body.vertex_groups[x.group].name == 'leg' + k) * soft((p.z - J['shin' + k].z - 4) / 8) * soft((J['leg' + k].z - 1 - p.z) / 8)
      if w > .05: b, c = J['leg' + k], J['shin' + k]; ax = b.lerp(c, (b.z - p.z) / (b.z - c.z)); v.co = Wi @ (p + Vector((ax.x - p.x, ax.y - p.y, 0)) * (1 - C['thigh']) * w)
  # ----- rows in the skirt, so it can bend -----
  top, low, R = C['top'], C['low'], C['rows']; b0 = (belt['back'] + belt['front']) / 2
  for z in [b0 + 12, b0 + 6, b0] + [top + (low - top) * i / R for i in range(R)] + [top + (low - top) * (i + .5) / R for i in range(R - 1)]:
    fs = [f for f in bm.faces if not any(v[arm] for v in f.verts)]; bmesh.ops.bisect_plane(bm, geom=list({*fs, *(e for f in fs for e in f.edges), *(v for f in fs for v in f.verts)}), plane_co=(0, 0, z), plane_no=(0, 0, 1), dist=.4)
  # ----- collar and waist -----
  back, keep = C['collar']; off, span = C['waist']
  for v in bm.verts:
    if not v[arm] and v.co.y - mid.y > back and v.co.z > b0: v.co.y = mid.y + back + (v.co.y - mid.y - back) * keep
  bm.verts.index_update(); cloth = BVHTree.FromPolygons([v.co.copy() for v in bm.verts], [tuple(v.index for v in f.verts) for f in bm.faces if not any(v[arm] for v in f.verts)]); go = {}
  for v in bm.verts:                                                 # the cloth has an inside and an outside, and both move by the same
    if v[arm] or v.co.z > J['chest'].z + 3: continue
    r = Vector((v.co.x - mid.x, v.co.y - mid.y, 0)); a = math.atan2(r.x, -r.y); d = r.normalized(); q = cloth.ray_cast(Vector((mid.x, mid.y, v.co.z)) + d * 80, -d); L = max(r.length, 80 - q[3] if q[0] else 0)
    flare = C['flare'] * max(0, b0 - 4 - v.co.z); need = flare + max(wide(a + b, v.co.z + z) for b in (-.12, 0, .12) for z in (-2, 0, 2)) + 1; k = soft(1 - abs(v.co.z - b0) / span); go[v] = d * (max(L + (need + off - L) * k, need + C['clear']) - L)
  for v, q in go.items(): v.co += q
  # ----- the skirt becomes one layer: where its inside and outside bend a little differently, one would show through the other. Its inside is the same faces turned round, in the color of the old lining -----
  uvl = bm.loops.layers.uv.active; img = bpy.data.images.load(os.path.join(ART, 'robe.png')); iw, ih = img.size; px = np.array(img.pixels[:]).reshape(ih, iw, 4); bm.normal_update()
  spot = lambda f: sum((l[uvl].uv for l in f.loops), Vector((0, 0))) / len(f.loops)
  cream = lambda f: (lambda u: px[int(u.y * ih) % ih, int(u.x * iw) % iw, 0] > .5)(spot(f))
  skirt_ = [f for f in bm.faces if all(not v[arm] and v.co.z < b0 + .5 for v in f.verts)]; mids = {f: f.calc_center_median() for f in skirt_}
  def inner(f): c = mids[f]; d = Vector((c.x - mid.x, c.y - mid.y, 0)).normalized(); return f.normal.dot(d) < .2
  gone = [f for f in skirt_ if inner(f)]; dark = spot(max((f for f in gone if not cream(f) and f.normal.dot(Vector((mids[f].x - mid.x, mids[f].y - mid.y, 0)).normalized()) < -.6), key=lambda f: f.calc_area())); keep_ = [f for f in skirt_ if f not in set(gone)]
  bmesh.ops.delete(bm, geom=gone, context='FACES'); ins = [f for f in bmesh.ops.duplicate(bm, geom=keep_)['geom'] if isinstance(f, bmesh.types.BMFace)]; bmesh.ops.reverse_faces(bm, faces=ins)
  for f in ins:
    if not cream(f):
      for l in f.loops: l[uvl].uv = dark
  # ----- bones -----
  n = len(C['chains']); chains = [math.radians(a) for a in C['chains']]; bm.normal_update(); skin = BVHTree.FromBMesh(bm)
  def ring(a, z):
    d = Vector((math.sin(a), -math.cos(a), 0)); q = skin.ray_cast(Vector((mid.x, mid.y, z)), d); return q[0] if q[0] else mid + d * (wide(a, z) + 2) + UP * z
  for c, a in enumerate(chains): p, q = ring(a, top), ring(a, low + 4); q = p + (q - p) * ((top - low) / (top - low - 4)); moves.add_bones(rig, [(f'tail{c}_{i}', f'tail{c}_{i - 1}' if i else 'hips', p.lerp(q, i / R)) for i in range(R)])
  # ----- which bone moves which point -----
  spine = ['hips', 'spine', 'spine1', 'chest']; hs = [J[k].z for k in spine]
  def trunk(z):
    if z <= hs[0]: return {'hips': 1}
    for i in range(3):
      if z < hs[i + 1]: k = soft((z - hs[i]) / (hs[i + 1] - hs[i])); return {spine[i]: 1 - k, spine[i + 1]: k}
    return {'chest': 1}
  def skirt(p):
    a = math.atan2(p.x - mid.x, -(p.y - mid.y)) % math.tau
    if a <= chains[0]: a = chains[0]
    a = min(a, chains[-1]); i = next(i for i in range(n - 1) if a <= chains[i + 1] + 1e-9); k = (a - chains[i]) / (chains[i + 1] - chains[i]); round_ = {i: 1 - k, i + 1: k}
    f = min(R - .5, max(0, (top - p.z) / (top - low) * R)); i = int(f + .5); k = f + .5 - i; along = {i: k, i - 1: 1 - k} if 0 < i < R else {min(i, R - 1): 1}
    return {f'tail{c}_{j}': x * y for c, x in round_.items() for j, y in along.items()}
  bm.verts.index_update(); W = []
  for v in bm.verts:
    p = v.co; k = 'L' if p.x > mid.x else 'R'; w = trunk(p.z); a, f, h = J['arm' + k], J['fore' + k], J['hand' + k]; u = (f - a).normalized(); l = (f - a).length; t = (p - a).dot(u)
    if v[arm] or p.z > J['chest'].z - 6 and abs(p.x - mid.x) > 12:
      hold = soft((abs(p.x - mid.x) - 11) / 14) if not v[arm] else soft(.55 + t / 20); bend = soft((t - l + 7) / 14) if v[arm] else 0; w = {q: x * (1 - hold) for q, x in w.items()}; w['shoulder' + k] = hold * (1 - soft(.5 + t / 16)); w['arm' + k] = hold * soft(.5 + t / 16) * (1 - bend); w['fore' + k] = hold * soft(.5 + t / 16) * bend
    elif p.z < top + 2:
      b = soft((top + 2 - p.z) / 6); w = {q: x * (1 - b) for q, x in w.items()}
      for q, x in skirt(p).items(): w[q] = w.get(q, 0) + x * b
    W.append(w)
  bm.to_mesh(o.data); bm.free()
  for i, w in enumerate(W):
    w = dict(sorted(w.items(), key=lambda q: -q[1])[:4]); s = sum(w.values())
    for q, x in w.items():
      if x / s > .01: (o.vertex_groups.get(q) or o.vertex_groups.new(name=q)).add([i], x / s, 'REPLACE')
  if o.data.has_custom_normals: bpy.context.view_layer.objects.active = o; bpy.ops.mesh.customdata_custom_splitnormals_clear()
  for f in o.data.polygons: f.use_smooth = False
  # ----- its picture -----
  mat = bpy.data.materials.new('robe'); mat.use_nodes = True; nt = mat.node_tree; mat.use_backface_culling = True; img.scale(C['pic'], C['pic']); img.name = 'robe'
  px = np.array(img.pixels[:]).reshape(-1, 4); px[:, :3] = np.clip(px[:, :3] * C['shade'], 0, 1); px[:, 3] = 1; img.pixels[:] = px.ravel()
  pic = os.path.join(tempfile.mkdtemp(), 'robe.jpg'); img.filepath_raw = pic; img.file_format = 'JPEG'; img.save(quality=88); bpy.data.images.remove(img); img = bpy.data.images.load(pic); img.name = 'robe'; img.pack()   # a quarter of the size of a png
  tex = nt.nodes.new('ShaderNodeTexImage'); tex.image = img; nt.links.new(tex.outputs['Color'], nt.nodes['Principled BSDF'].inputs['Base Color']); o.data.materials.clear(); o.data.materials.append(mat)
  for f in o.data.polygons: f.material_index = 0
  for im in [i for i in bpy.data.images if i not in had and i is not img]: bpy.data.images.remove(im)
  o.data.uv_layers[0].name = body.data.uv_layers.active.name; o.data.transform(rig.matrix_world.inverted()); o.matrix_world = rig.matrix_world.copy()
  print('robe', len(o.data.vertices), 'points', sum(len(f.vertices) - 2 for f in o.data.polygons), 'triangles'); moves.join(body, [o])
