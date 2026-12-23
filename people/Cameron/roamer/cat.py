"""Makes public/assets/cat.glb: the black cat that Roamer's Q throws (public/fx/cats.js).
Run: python3 cat.py     Needs: pip install bpy
The raw file stays in people/Cameron/art/roamer/, off GitHub: cat.fbx, Cameron's Tripo model. Its own skeleton is thrown away.
The new one is simple and made for bending: a spine of five, a tail of two and four stubby legs. The long flat sides of the body are cut into rings first, or they could not bend.
Sizes here are the ones cats.js uses: x forward, z up, 0 in the middle of the body, 2 long from nose to tail."""
import bpy, bmesh, os
from mathutils import Matrix, Vector
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, '..', '..', '..')
SIZE, NOSE, MID = 2, .85, .186   # how long, where the nose is, how high the middle of the body is in the raw model
RING = .07                       # how far apart the cuts are
SPINE = [('head', .38), ('chest', .13), ('belly', -.12), ('waist', -.34), ('hips', -.56)]   # where each bone starts to turn. The belly is the root, everything hangs from it
TAIL = [('tail', -.76), ('tailtip', -.95)]
LEGS = [('legFL', .27, .27), ('legFR', .27, -.27), ('legHL', -.57, .27), ('legHR', -.57, -.27)]; TOP = -.1
UP = {'head': 'chest', 'chest': 'belly', 'waist': 'belly', 'hips': 'waist', 'tail': 'hips', 'tailtip': 'tail', 'legFL': 'chest', 'legFR': 'chest', 'legHL': 'hips', 'legHR': 'hips'}
smooth = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(max(0, min(1, (v - a) / (b - a))))
there = lambda p: Vector((p[1], -p[0], p[2]))   # from x forward to how Blender models stand here: looking down -y

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.fbx(filepath=os.path.join(HERE, '..', 'art', 'roamer', 'cat.fbx'))
cat = next(o for o in bpy.data.objects if o.type == 'MESH'); world = cat.matrix_world.copy()
bm = bmesh.new(); bm.from_mesh(cat.data); bm.transform(world)
nose = min(v.co.y for v in bm.verts)
for v in bm.verts: v.co = Vector((-(v.co.y - nose) * SIZE + NOSE, v.co.x * SIZE, (v.co.z - MID) * SIZE))
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
x = .34
while x > -1.06:
  bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], dist=.004, plane_co=(x, 0, 0), plane_no=(1, 0, 0)); x -= RING
bmesh.ops.triangulate(bm, faces=bm.faces[:]); bm.verts.ensure_lookup_table()

# the tail is a piece of its own, stuck into the body
last = min(bm.verts, key=lambda v: v.co.x); todo, tail = [last], set()
while todo:
  v = todo.pop()
  if v in tail: continue
  tail.add(v); todo += [e.other_vert(v) for e in v.link_edges]
assert len(tail) < len(bm.verts) / 2, 'the tail is joined to the body'

def weights(v):
  p = v.co; w = {}
  # how much of each turn along the spine a spot gets: from none to all of it, over the length around the joint
  def chain(names, soft):   # names from the root outward, as (bone, where, which way)
    got = 1
    for name, at, way in names:
      k = smooth(-soft, soft, (p.x - at) * way); yield name, got * k; got *= k
  for side in ([('chest', .13, 1), ('head', .38, 1)], [('waist', -.34, -1), ('hips', -.56, -1)] + ([('tail', -.76, -1), ('tailtip', -.95, -1)] if v in tail else [])):
    part = list(chain(side, .1)); 
    for i, (name, k) in enumerate(part):
      own = k - (part[i + 1][1] if i + 1 < len(part) else 0)
      if own > 0: w[name] = own
  w['belly'] = max(0, 1 - sum(w.values()))
  if v not in tail:
    for name, lx, ly in LEGS:
      k = smooth(TOP, TOP - .17, p.z) * smooth(.24, .15, abs(p.x - lx)) * smooth(.24, .15, abs(p.y - ly))
      if k > 0: w = {n: q * (1 - k) for n, q in w.items()}; w[name] = k
  return {n: q for n, q in w.items() if q > .002}

W = [weights(v) for v in bm.verts]; assert max(map(len, W)) <= 4
for v in bm.verts: v.co = there(v.co)
bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
for f in bm.faces: f.smooth = True
me = bpy.data.meshes.new('cat'); bm.to_mesh(me); body = bpy.data.objects.new('cat', me); bpy.context.scene.collection.objects.link(body)
for i, w in enumerate(W):
  for n, q in w.items(): (body.vertex_groups.get(n) or body.vertex_groups.new(name=n)).add([i], q, 'REPLACE')

rig = bpy.data.objects.new('bones', bpy.data.armatures.new('bones')); bpy.context.scene.collection.objects.link(rig); bpy.context.view_layer.objects.active = rig; bpy.ops.object.mode_set(mode='EDIT')
at = {n: (q, 0, 0) for n, q in SPINE + TAIL}; at.update({n: (q, y, TOP) for n, q, y in LEGS})
for n, p in at.items(): b = rig.data.edit_bones.new(n); b.head = there(p); b.tail = there(p) + Vector((0, 0, -.2 if n.startswith('leg') else .15))
for n, u in UP.items(): rig.data.edit_bones[n].parent = rig.data.edit_bones[u]
bpy.ops.object.mode_set(mode='OBJECT'); body.parent = rig; body.modifiers.new('bones', 'ARMATURE').object = rig
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath=os.path.join(ROOT, 'public', 'assets', 'cat.glb'), export_format='GLB', export_animations=False, export_yup=True, export_materials='NONE')
print('cat.glb', len(me.vertices), 'points', len(me.polygons), 'triangles', len(at), 'bones')
