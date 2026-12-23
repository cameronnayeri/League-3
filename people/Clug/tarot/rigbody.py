"""A plain body of the tarot champion, only to build her skeleton in Mixamo. Her big hair and long skirt make Mixamo put the bones too high.
The hair is pressed onto her head, the skirt and coins are left out, and her hips are filled in. Everything else stays exactly where it is on the real model.

  blender -b --factory-startup --python people/Clug/tarot/rigbody.py -- <tarot.glb> <folder to save in>

Saves tarot_skeleton.fbx (upload this one) and markers.png (where the markers go).
"""
import bpy, bmesh, math, os, sys
import numpy as np
from mathutils import Vector

src, out = [os.path.abspath(p) for p in sys.argv[sys.argv.index('--') + 1:]]
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=src)
body = next(o for o in bpy.data.objects if o.type == 'MESH')
world = body.matrix_world.copy(); body.parent = None; body.matrix_world = world
for o in list(bpy.data.objects):
    if o != body: bpy.data.objects.remove(o, do_unlink=True)
bpy.context.view_layer.objects.active = body; body.select_set(True)
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
img = next(i for i in bpy.data.images if i.size[0] > 1000); W, H = img.size; px = np.array(img.pixels[:], np.float32).reshape(H, W, 4)

bm = bmesh.new(); bm.from_mesh(body.data); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4); uv = bm.loops.layers.uv.active
left = set(bm.faces); pieces = []
while left:
    todo = [left.pop()]; piece = []
    while todo:
        f = todo.pop(); piece.append(f)
        for g in {g for e in f.edges for g in e.link_faces} & left: left.discard(g); todo.append(g)
    pieces.append(piece)
pieces.sort(key=len, reverse=True); top = pieces[0]
legs = [p for p in pieces if min(v.co.z for f in p for v in f.verts) < .05]
bmesh.ops.delete(bm, geom=[f for p in pieces if p is not top and p not in legs for f in p], context='FACES')

def skin(f):  # brown skin or gold on the picture
    u = sum((l[uv].uv for l in f.loops), Vector((0, 0))) / len(f.loops); r, g, b = px[int(u.y % 1 * H) % H, int(u.x % 1 * W) % W, :3]
    return r > .3 and r - b > .25 * r
C, R = Vector((0, -.045, 1.69)), Vector((.105, .115, .135)); moved = set()
for v in bm.verts:
    if v.co.z < 1.42 or not v.link_faces: continue
    if v.co.z < 1.56 and any(skin(f) for f in v.link_faces): continue       # neck and shoulders
    if v.co.z < 1.52 and v.co.y < .0 and abs(v.co.x) < .15: continue         # straps of the vest
    if v.co.y < -.06 and any(skin(f) for f in v.link_faces): continue          # the face
    d = Vector([(v.co[i] - C[i]) / R[i] for i in range(3)])
    if d.length > 1: d.normalize(); v.co = Vector([C[i] + d[i] * R[i] for i in range(3)]); moved.add(v)
count = len(moved)
tied = [f for f in bm.faces if 0 < sum(v in moved for v in f.verts) < len(f.verts) and min(v.co.z for v in f.verts) < 1.56 and max(e.calc_length() for e in f.edges) > .07]
bmesh.ops.delete(bm, geom=tied, context='FACES')  # hair that ties her head to her shoulders
neck = bmesh.ops.create_uvsphere(bm, u_segments=12, v_segments=8, radius=1)['verts']
for v in neck: v.co = Vector((v.co.x * .055, -.05 + v.co.y * .055, 1.53 + v.co.z * .12))
back = bmesh.ops.create_uvsphere(bm, u_segments=14, v_segments=10, radius=1)['verts']
for v in back: v.co = Vector((v.co.x * .125, -.05 + v.co.y * .085, 1.37 + v.co.z * .13))
hips = bmesh.ops.create_uvsphere(bm, u_segments=16, v_segments=10, radius=1)['verts']
for v in hips: v.co = Vector((v.co.x * .19, -.10 + v.co.y * .12, .93 + v.co.z * .12))
bm.to_mesh(body.data); body.data.update()
print('RIGBODY', len(body.data.polygons), 'faces,', count, 'hair corners pressed in')

nt = body.data.materials[0].node_tree; nt.nodes.clear()
tex = nt.nodes.new('ShaderNodeTexImage'); tex.image = img; shade = nt.nodes.new('ShaderNodeBsdfPrincipled'); end = nt.nodes.new('ShaderNodeOutputMaterial')
nt.links.new(tex.outputs['Color'], shade.inputs['Base Color']); nt.links.new(shade.outputs['BSDF'], end.inputs['Surface']); nt.nodes.active = tex
img.filepath_raw = os.path.join(os.path.dirname(src), 'tarot.png'); img.file_format = 'PNG'
bpy.ops.export_scene.fbx(filepath=os.path.join(out, 'tarot_skeleton.fbx'), path_mode='COPY', embed_textures=True, add_leaf_bones=False)

# the picture with the markers
sc = bpy.context.scene; sc.render.engine = 'BLENDER_WORKBENCH'; sc.display.shading.light = 'STUDIO'; sc.display.shading.color_type = 'TEXTURE'; sc.view_settings.view_transform = 'Standard'
sc.world = bpy.data.worlds.new('w'); sc.world.color = (.5, .5, .5)
cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); sc.collection.objects.link(cam); sc.camera = cam; cam.data.type = 'ORTHO'; cam.data.ortho_scale = 2.05
cam.location = (0, -5, .95); cam.rotation_euler = (math.pi / 2, 0, 0); sc.render.resolution_x = sc.render.resolution_y = 1100
def thing(data, at): o = bpy.data.objects.new('m', data); o.location = at; o.rotation_euler = (math.pi / 2, 0, 0); sc.collection.objects.link(o); return o
def flat(c): m = bpy.data.materials.new('m'); m.diffuse_color = (*c, 1); return m
for name, x, z, col, text in (('Chin', 0, 1.555, (0, .8, .9), .2), ('Wrist', .513, 1.03, (.1, .9, .1), .0), ('Elbow', .335, 1.25, (1, .8, 0), .0), ('Knee', .115, .50, (1, .3, 0), .0), ('Groin', 0, .87, (1, 0, .6), .0)):
    for s in ((1, -1) if x else (1,)):
        m = bpy.data.meshes.new('m'); b = bmesh.new()
        n = 40; ring = [[b.verts.new((r * math.cos(6.2832 * i / n), r * math.sin(6.2832 * i / n), 0)) for i in range(n)] for r in (.034, .025)]
        for i in range(n): b.faces.new((ring[0][i], ring[0][(i + 1) % n], ring[1][(i + 1) % n], ring[1][i]))
        dot = [b.verts.new((.006 * math.cos(6.2832 * i / 12), .006 * math.sin(6.2832 * i / 12), 0)) for i in range(12)]; b.faces.new(dot)
        b.to_mesh(m); m.materials.append(flat(col)); thing(m, (s * x, -2, z))
    t = bpy.data.curves.new('t', 'FONT'); t.body = name; t.size = .075; t.align_y = 'CENTER'; t.materials.append(flat((0, 0, 0)))
    lx = {'Chin': .33, 'Wrist': .70, 'Elbow': .52, 'Knee': .33, 'Groin': .33}[name]; thing(t, (lx, -2, z))
    l = bpy.data.meshes.new('l'); a, e = x + .036, lx - .015; l.from_pydata([(a, -.003, 0), (e, -.003, 0), (e, .003, 0), (a, .003, 0)], [], [(0, 1, 2, 3)]); l.materials.append(flat((0, 0, 0))); thing(l, (0, -2, z))
sc.render.filepath = os.path.join(out, 'markers.png'); sc.display.shading.color_type = 'TEXTURE'
bpy.ops.render.render(write_still=True)
