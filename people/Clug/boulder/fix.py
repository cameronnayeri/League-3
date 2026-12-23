"""Boulder's model from Rodin, made ready for Mixamo: fills in the ears, which come out as loops you can see through,
puts two boards under each sandal in place of four pegs, gives the
nose one point, mirrors his left half over the right one and joins the loose finger tips to the hands.

  blender -b --factory-startup --python people/Clug/boulder/fix.py -- <base_basic_shaded.glb> <folder to save in>

Saves boulder_mixamo.fbx (upload this one) and boulder_fixed.glb. The ear outlines and sandals are measured on the model of 2026-12-22,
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

# ---------- the nose, the right cheek and the loose finger tips ----------
bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
layer = bm.loops.layers.uv.active
V = mathutils.Vector
def near(p):
    v = min(bm.verts, key=lambda v: (v.co - V(p)).length)
    assert (v.co - V(p)).length < .006, ('the model is not as measured', p)
    return v
# his right half is the worse one (the cheek): his left half (+x), shape and paint, is mirrored over it
bmesh.ops.symmetrize(bm, input=list(bm.verts) + list(bm.edges) + list(bm.faces), direction='X', dist=1e-4)
bm.verts.ensure_lookup_table()
# the nose ends in two points side by side, like a fork: one point in the middle
tip = [near((.025, -.342, 1.48)), near((-.025, -.342, 1.48))]
bmesh.ops.pointmerge(bm, verts=tip, merge_co=V((0, -.345, 1.481)))
# a finger tip on each hand floats by itself: a bridge of skin from its near end to the closest spot of the hand
seen, loose = set(), []
for v in bm.verts:
    if v in seen: continue
    stack, part = [v], []; seen.add(v)
    while stack:
        a = stack.pop(); part.append(a)
        for e in a.link_edges:
            b = e.other_vert(a)
            if b not in seen: seen.add(b); stack.append(b)
    if len(part) < 20: loose.append(part)
assert len(loose) == 2, ('loose pieces', len(loose))
tips = {q for part in loose for q in part}
for part in loose:
    hand = [v for v in bm.verts if v not in tips and v.co.x * part[0].co.x > .5]
    end = sorted(part, key=lambda v: min((v.co - h.co).length for h in hand))[:3]
    mid = sum((v.co for v in end), V()) / 3
    root = sorted(hand, key=lambda h: (h.co - mid).length)[:3]
    spot = next(l[layer].uv.copy() for v in root for l in v.link_loops)
    hull = bmesh.ops.convex_hull(bm, input=[bm.verts.new(v.co.copy()) for v in end + root])
    faces = [f for f in hull['geom'] if isinstance(f, bmesh.types.BMFace)]
    bmesh.ops.recalc_face_normals(bm, faces=faces)
    for f in faces:
        for l in f.loops: l[layer].uv = spot
bm.to_mesh(me); bm.free(); me.update()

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

# ---------- the sandals ----------
# Rodin gives each sole four pegs. A geta stands on two boards, so each pair of pegs side by side becomes one
bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
layer = bm.loops.layers.uv.active
for side in (1, -1):
    for y0, y1 in ((-.2, -.08), (-.06, .065)):  # the front board, the back board
        low = [v for v in bm.verts if v.co.x * side > .1 and y0 < v.co.y < y1 and v.co.z < .045]
        top = {e.other_vert(v) for v in low for e in v.link_edges} - set(low)
        top = [v for v in top if v.co.z < .09]
        assert len(low) == 8 and len(top) >= 6, ('the sandals are not as measured', len(low), len(top))
        spot = next(l[layer].uv.copy() for v in low for l in v.link_loops if all(q in low or q in top for q in l.face.verts))
        pts = [mathutils.Vector((v.co.x, v.co.y, 0)) for v in low] + [v.co + mathutils.Vector((0, 0, .004)) for v in top]  # down to the ground, up into the sole
        bmesh.ops.delete(bm, geom=low, context='VERTS')
        hull = bmesh.ops.convex_hull(bm, input=[bm.verts.new(p) for p in pts])
        faces = [f for f in hull['geom'] if isinstance(f, bmesh.types.BMFace)]
        bmesh.ops.recalc_face_normals(bm, faces=faces)
        for f in faces:
            for l in f.loops: l[layer].uv = spot
        loose = [v for v in hull['geom_interior'] if isinstance(v, bmesh.types.BMVert) and v.is_valid and not v.link_faces]
        bmesh.ops.delete(bm, geom=loose, context='VERTS')
bm.to_mesh(me); bm.free(); me.update()

os.makedirs(out, exist_ok=True)
png = os.path.join(out, 'boulder.png'); img.filepath_raw = png; img.file_format = 'PNG'; img.save()
bpy.ops.export_scene.gltf(filepath=os.path.join(out, 'boulder_fixed.glb'), export_format='GLB')
bpy.ops.export_scene.fbx(filepath=os.path.join(out, 'boulder_mixamo.fbx'), object_types={'MESH'}, path_mode='COPY', embed_textures=True, bake_anim=False, add_leaf_bones=False)
print('DONE tris', sum(len(p.vertices) - 2 for p in me.polygons))
