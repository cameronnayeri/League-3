"""Boulder's model from Rodin, made ready for Mixamo: fills in the ears, which come out as loops you can see through.

  blender -b --factory-startup --python people/Clug/boulder/fix.py -- <base_basic_shaded.glb> <folder to save in>

Saves boulder_mixamo.fbx (upload this one) and boulder_fixed.glb. The ear outlines are measured on the model of 2026-12-22,
so a model generated again in Rodin needs them measured again.
"""
import bpy, bmesh, sys, os, mathutils
import numpy as np
from mathutils.bvhtree import BVHTree

src, out = [os.path.abspath(p) for p in sys.argv[sys.argv.index('--') + 1:]]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=src)
o = [x for x in bpy.data.objects if x.type == 'MESH'][0]
bpy.context.view_layer.objects.active = o; o.select_set(True)
bpy.ops.object.parent_clear(type='CLEAR_KEEP_TRANSFORM'); bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
me = o.data

# ---------- two free spots in the picture for the new colours ----------
img = next(n for n in me.materials[0].node_tree.nodes if n.type == 'TEX_IMAGE').image
W, H = img.size
px = np.array(img.pixels[:], dtype=np.float32).reshape(H, W, 4)
uv = me.uv_layers.active.data
used = np.zeros((H, W), bool)
for p in me.polygons:  # a generous box around every face, so a free block really is free
    q = np.array([uv[i].uv[:] for i in p.loop_indices]) * (W, H)
    x0, y0 = np.maximum(q.min(0).astype(int) - 2, 0); x1, y1 = q.max(0).astype(int) + 3
    used[y0:y1, x0:x1] = True

def free(n):
    for y in range(0, H - n, n):
        for x in range(0, W - n, n):
            if not used[y:y + n, x:x + n].any():
                used[y:y + n, x:x + n] = True
                return x, y
    return None

def texel(p):  # the colour of the model at the spot p, seen from the front
    tree = BVHTree.FromPolygons([v.co for v in me.vertices], [list(f.vertices) for f in me.polygons])
    hit, _, i, _ = tree.ray_cast(mathutils.Vector((p[0], -5, p[1])), mathutils.Vector((0, 1, 0)))
    f = me.polygons[i]
    a, b, c = [me.vertices[v].co for v in f.vertices][:3]
    ua, ub, uc = [mathutils.Vector((*uv[l].uv, 0)) for l in f.loop_indices][:3]
    u = mathutils.geometry.barycentric_transform(hit, a, b, c, ua, ub, uc)
    return px[int(u.y * H) % H, int(u.x * W) % W].copy(), hit

# ---------- the ears ----------
# outlines in the close front view they were traced on: 800 pixels are 0.4 units, the middle is x -0.22, height 1.45
at = lambda i, j: (-.22 + (i - 400) / 2000, 1.45 + (400 - j) / 2000)
EAR = [at(*p) for p in [(322, 285), (424, 388), (520, 372), (548, 300), (505, 235), (420, 215), (365, 235)]]
HOLLOW = [at(*p) for p in [(362, 285), (430, 350), (500, 318), (478, 270), (400, 250)]]
RIM = [at(*p) for p in [(372, 350), (480, 397), (530, 385)]]  # spots on the loop itself, for its depth and colour

hits = [texel(p) for p in RIM]
skin = np.median([c for c, _ in hits], axis=0)
P = [h for _, h in hits]
n = (P[1] - P[0]).cross(P[2] - P[0]).normalized()
if n.y > 0: n = -n  # toward the front
def depth(x, z):  # on the plane of the loop, kept close to it where the plane leans hard
    y = P[0].y - (n.x * (x - P[0].x) + n.z * (z - P[0].z)) / (n.y if abs(n.y) > .3 else -.3)
    lo, hi = min(p.y for p in P), max(p.y for p in P)
    return min(max(y, lo - .01), hi + .01)

SIZE = 24
spots = []
for colour in (skin, skin * (.68, .58, .55, 1)):
    x, y = free(SIZE)
    px[y:y + SIZE, x:x + SIZE] = colour; px[y:y + SIZE, x:x + SIZE, 3] = 1
    spots.append(((x + SIZE / 2) / W, (y + SIZE / 2) / H))
img.pixels[:] = px.ravel(); img.update(); img.pack()

bm = bmesh.new(); bm.from_mesh(me)
layer = bm.loops.layers.uv.active
def patch(points, spot, back, side):
    vs = [bm.verts.new((side * x, depth(x, z) + back, z)) for x, z in points]
    mid = bm.verts.new((sum(v.co.x for v in vs) / len(vs), sum(v.co.y for v in vs) / len(vs), sum(v.co.z for v in vs) / len(vs)))
    for i in range(len(vs)):
        tri = [mid, vs[i], vs[(i + 1) % len(vs)]]
        normal = (tri[1].co - tri[0].co).cross(tri[2].co - tri[0].co)
        for flip in (False, True):  # seen from the front and from behind
            face = bm.faces.new(tri if (normal.y < 0) != flip else tri[::-1]) if not flip else bm.faces.new([bm.verts.new(v.co + mathutils.Vector((0, .002, 0))) for v in (tri if normal.y > 0 else tri[::-1])])
            for loop in face.loops: loop[layer].uv = spot

for side in (1, -1):  # as traced, and mirrored for the other ear
    patch(EAR, spots[0], .012, side)
    patch(HOLLOW, spots[1], .007, side)
bm.to_mesh(me); bm.free(); me.update()

os.makedirs(out, exist_ok=True)
png = os.path.join(out, 'boulder.png'); img.filepath_raw = png; img.file_format = 'PNG'; img.save()
bpy.ops.export_scene.gltf(filepath=os.path.join(out, 'boulder_fixed.glb'), export_format='GLB')
bpy.ops.export_scene.fbx(filepath=os.path.join(out, 'boulder_mixamo.fbx'), object_types={'MESH'}, path_mode='COPY', embed_textures=True, bake_anim=False, add_leaf_bones=False)
print('DONE tris', sum(len(p.vertices) - 2 for p in me.polygons))
