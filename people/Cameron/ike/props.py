"""Makes Ike Sumi's three props in public/assets, at the Tripo size (about 1 long). build.py puts them in his hands.
  (written next to this file, build.py bakes them into public/assets/ike.glb)
  ike_switchblade.glb  two bones: knife (the handle, origin in the middle of the grip) and blade (swings on the pin), moves fold, flick, twirl, closed
  ike_pipe.glb         the pipe, origin in the middle of the taped grip
  ike_comb.glb         a very simple comb: the outline from Cameron's picture, a bit thick, the picture as its texture
Run: python3 props.py     Needs: pip install bpy numpy
Raw files in people/Cameron/art/ike/, off GitHub: props.fbx (+ props.fbm), his Tripo export of the knife and pipe together, and comb.png."""
import bpy, bmesh, math, os, collections
from mathutils import Vector, Quaternion
HERE = os.path.dirname(os.path.abspath(__file__)); ART = os.path.join(HERE, '..', 'art', 'ike')
TEX = 512  # small props, small pictures


def islands(bm):
  seen, parts = set(), []
  for v in bm.verts:
    if v in seen: continue
    st, isl = [v], []; seen.add(v)
    while st:
      a = st.pop(); isl.append(a)
      for e in a.link_edges:
        b = e.other_vert(a)
        if b not in seen: seen.add(b); st.append(b)
    parts.append(isl)
  return parts


def tripo(keep):
  """the knife and the pipe come in one file. keep: 'knife' (below) or 'pipe' (above)"""
  bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.fbx(filepath=os.path.join(ART, 'props.fbx'))
  o = bpy.data.objects[0]; bpy.context.view_layer.objects.active = o; o.select_set(True); bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
  bm = bmesh.new(); bm.from_mesh(o.data); bm.verts.ensure_lookup_table()
  gone = [v for p in islands(bm) if (max(q.co.z for q in p) > .2) == (keep == 'knife') for v in p]; bmesh.ops.delete(bm, geom=gone, context='VERTS')
  for i in bpy.data.images:
    if i.size[0] > TEX: i.scale(TEX, TEX)
    i.pack()
  return o, bm


def export(name, objs):
  bpy.ops.object.select_all(action='DESELECT')
  for o in objs: o.select_set(True)
  bpy.ops.export_scene.gltf(filepath=os.path.join(HERE, name + '.glb'), export_format='GLB', use_selection=True, export_animations=True, export_animation_mode='NLA_TRACKS', export_yup=True)


# ---------- switchblade ----------
o, bm = tripo('knife')
PIV = Vector((-0.0885, -0.0645, 0.045)); GRIP = Vector((0.2, -0.0645, 0.046)); CUT = -0.104   # the pin sits in the middle of the handle, so the closed blade is inside it
for v in bm.verts: v.co -= GRIP
PIV -= GRIP; CUT -= GRIP.x
res = bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(CUT, 0, 0), plane_no=(1, 0, 0))   # cut the long triangles where the blade goes into the bolster
cut = {e for e in res['geom_cut'] if isinstance(e, bmesh.types.BMVert)}
bmesh.ops.split_edges(bm, edges=[e for e in bm.edges if all(v in cut for v in e.verts)])
bm.to_mesh(o.data); bm.free(); o.name = o.data.name = 'ike_switchblade'; me = o.data
touch = collections.defaultdict(set)
for p in me.polygons:
  c = sum((me.vertices[i].co for i in p.vertices), Vector()) / len(p.vertices)
  for i in p.vertices: touch[i].add(c.x < CUT)
o.vertex_groups.new(name='blade').add([i for i, s in touch.items() if s == {True}], 1, 'REPLACE'); o.vertex_groups.new(name='knife').add([i for i, s in touch.items() if s != {True}], 1, 'REPLACE')
arm = bpy.data.armatures.new('ike_switchblade_rig'); rig = bpy.data.objects.new('ike_switchblade_rig', arm); bpy.context.scene.collection.objects.link(rig)
bpy.context.view_layer.objects.active = rig; bpy.ops.object.mode_set(mode='EDIT')
k = arm.edit_bones.new('knife'); k.head = (0, 0, 0); k.tail = (0.12, 0, 0)
b = arm.edit_bones.new('blade'); b.head = PIV; b.tail = PIV + Vector((-0.36, 0, 0)); b.parent = k
bpy.ops.object.mode_set(mode='OBJECT'); o.parent = rig; o.modifiers.new('rig', 'ARMATURE').object = rig
local = lambda bone, q: (lambda R: R.inverted() @ q @ R)(rig.data.bones[bone].matrix_local.to_quaternion())
fold = lambda a: local('blade', Quaternion((0, 1, 0), math.radians(-179.9) * a))     # 0 open, 1 closed. The blade swings down, edge first
spin = lambda a: local('knife', Quaternion((0, 1, 0), math.radians(360) * a))         # turns over in the hand
ease = lambda t: t * t * (3 - 2 * t); I = Quaternion(); bpy.context.scene.render.fps = 30; rig.animation_data_create()
def act(name, frames):
  a = bpy.data.actions.new(name); rig.animation_data.action = a
  for pb in rig.pose.bones: pb.rotation_mode = 'QUATERNION'
  for f, kq, bq in frames:
    rig.pose.bones['knife'].rotation_quaternion = kq; rig.pose.bones['blade'].rotation_quaternion = bq
    for pb in rig.pose.bones: pb.keyframe_insert('rotation_quaternion', frame=f)
  rig.animation_data.nla_tracks.new().strips.new(name, 1, a); rig.animation_data.action = None
snap = [(2, I, fold(.55)), (4, I, fold(-.035)), (5, I, fold(.012)), (6, I, fold(0))]   # the spring snaps it open, overshoots and settles
act('fold', [(1 + i, I, fold(ease(i / 12))) for i in range(13)])
act('flick', [(1, I, fold(1))] + snap)
act('twirl', [(1 + i, spin(ease(i / 15)), fold(1)) for i in range(16)] + [(f + 15, q, b) for f, q, b in snap])
act('closed', [(1, I, fold(1)), (2, I, fold(1))])
for pb in rig.pose.bones: pb.rotation_quaternion = I
export('ike_switchblade', [o, rig])

# ---------- pipe ----------
o, bm = tripo('pipe')
GRIP = Vector((0.39, 0.05, 0.29))   # the taped end
for v in bm.verts: v.co -= GRIP
bm.to_mesh(o.data); bm.free(); o.name = o.data.name = 'ike_pipe'
export('ike_pipe', [o])

# ---------- comb ----------
bpy.ops.wm.read_factory_settings(use_empty=True)
img = bpy.data.images.load(os.path.join(ART, 'comb.png')); W, H = img.size
S, T, CX, CY = 1 / 1250, 18 / 1250, 676, 195   # picture pixels to units (1 long), thickness, the middle of the comb in the picture
P = lambda x, y: ((x - CX) * S, -(y - CY) * S)
body = [[(74, 326), (52, 300), (50, 82), (66, 62), (130, 63), (126, 326)],   # left end, the back above the teeth, the right end with the handle
        [(128, 63), (658, 66), (658, 136), (128, 136)],
        [(656, 66), (1282, 68), (1300, 88), (1303, 160), (1293, 248), (1272, 256), (785, 240), (742, 256), (702, 322), (660, 326), (656, 136)]]
teeth = [[(c - 11.5, 128), (c + 11.5, 128), (c + 6, 322), (c - 6, 322)] for c in (136 + (648 - 136) * (i + .5) / 16 for i in range(16))]
def ears(pts):
  """plain ear clipping, so a curved outline is never filled in where it should be empty"""
  area = sum(pts[i - 1][0] * pts[i][1] - pts[i][0] * pts[i - 1][1] for i in range(len(pts))); sg = 1 if area > 0 else -1
  cr = lambda o, a, b: (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])
  inside = lambda p, a, b, c: sg * cr(a, b, p) > 0 and sg * cr(b, c, p) > 0 and sg * cr(c, a, p) > 0
  idx, out = list(range(len(pts))), []
  while len(idx) > 3:
    for k in range(len(idx)):
      i, j, l = idx[k - 1], idx[k], idx[(k + 1) % len(idx)]
      if sg * cr(pts[i], pts[j], pts[l]) <= 0 or any(inside(pts[m], pts[i], pts[j], pts[l]) for m in idx if m not in (i, j, l)): continue
      out.append((i, j, l)); idx.pop(k); break
    else: raise SystemExit('could not fill the comb outline')
  return out + [tuple(idx)]
bm = bmesh.new(); uv = bm.loops.layers.uv.new('UVMap')
def prism(pts):
  front = [bm.verts.new((P(*p)[0], -T / 2, P(*p)[1])) for p in pts]; back = [bm.verts.new((v.co.x, T / 2, v.co.z)) for v in front]; tris = ears(pts)
  cx, cy = sum(p[0] for p in pts) / len(pts), sum(p[1] for p in pts) / len(pts)
  for f in [bm.faces.new((front[c], front[b], front[a])) for a, b, c in tris] + [bm.faces.new((back[a], back[b], back[c])) for a, b, c in tris]:
    for l in f.loops:   # the picture's edge is background, so look a few pixels in from it
      x, y = l.vert.co.x / S + CX, CY - l.vert.co.z / S; d = Vector((cx - x, cy - y)); x, y = Vector((x, y)) + d.normalized() * min(7, d.length * .3); l[uv].uv = (x / W, 1 - y / H)
  for i in range(len(pts)):
    f = bm.faces.new((front[i], front[(i + 1) % len(pts)], back[(i + 1) % len(pts)], back[i]))
    for l in f.loops: l[uv].uv = (1000 / W, 1 - 160 / H)   # the sides: one dark spot of the comb
for p in body + teeth: prism(p)
bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 3])
me = bpy.data.meshes.new('ike_comb'); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('ike_comb', me); bpy.context.scene.collection.objects.link(o)
m = bpy.data.materials.new('ike_comb'); m.use_nodes = True; tx = m.node_tree.nodes.new('ShaderNodeTexImage'); tx.image = img; tx.interpolation = 'Closest'; bs = m.node_tree.nodes['Principled BSDF']
m.node_tree.links.new(tx.outputs['Color'], bs.inputs['Base Color']); bs.inputs['Roughness'].default_value = .8; me.materials.append(m)
if W > TEX: img.scale(TEX, round(TEX * H / W))
img.pack(); export('ike_comb', [o])
print('PROPS done')
