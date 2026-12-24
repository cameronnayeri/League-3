"""Boulder's model from Rodin, made ready for Mixamo: the mesh and its picture, standing as it was made, without Rodin's skeleton, and with the block that hung from each palm flattened.

  blender -b --factory-startup --python people/Clug/boulder/mixamo.py -- <base_basic_shaded.glb> <folder to save in>

Saves boulder_mixamo.fbx (upload this one) and boulder.glb (to look at).
"""
import bpy, bmesh, mathutils, sys, os

src, out = [os.path.abspath(p) for p in sys.argv[sys.argv.index('--') + 1:]]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=src)
body = max((o for o in bpy.data.objects if o.type == 'MESH'), key=lambda o: len(o.data.vertices))  # the rest are bone shapes
world = body.matrix_world.copy()
body.parent = None; body.matrix_world = world
body.modifiers.clear(); body.vertex_groups.clear()
for o in list(bpy.data.objects):
    if o != body: bpy.data.objects.remove(o, do_unlink=True)
bpy.context.view_layer.objects.active = body; body.select_set(True)
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)

# a block hangs down from the middle of each palm: its lower corners go up into the two corners it grows from
bm = bmesh.new(); bm.from_mesh(body.data); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
def near(p):
    v = min(bm.verts, key=lambda v: (v.co - mathutils.Vector(p)).length)
    assert (v.co - mathutils.Vector(p)).length < .006, ('the hand is not as measured', p)
    return v
for side in (1, -1):
    for to, low in (((.846, -.033, 1.07), [(.814, .002, 1.012), (.846, -.037, 1.016)]), ((.846, .029, 1.066), [(.846, .025, 1.016), (.814, .064, 1.012)])):
        root = near((side * to[0], to[1], to[2]))
        bmesh.ops.pointmerge(bm, verts=[root] + [near((side * x, y, z)) for x, y, z in low], merge_co=root.co.copy())
bm.to_mesh(body.data); bm.free(); body.data.update()
os.makedirs(out, exist_ok=True)

# the picture has to be a file of its own for the FBX to carry it, and the material as plain as it gets
mat = body.data.materials[0]; nt = mat.node_tree
img = next(n for n in nt.nodes if n.type == 'TEX_IMAGE').image
img.filepath_raw = os.path.join(out, 'boulder.png'); img.file_format = 'PNG'; img.save(); img.source = 'FILE'; img.reload()
nt.nodes.clear()
tex = nt.nodes.new('ShaderNodeTexImage'); tex.image = img
shade = nt.nodes.new('ShaderNodeBsdfPrincipled'); end = nt.nodes.new('ShaderNodeOutputMaterial')
nt.links.new(tex.outputs['Color'], shade.inputs['Base Color']); nt.links.new(shade.outputs['BSDF'], end.inputs['Surface'])
bpy.ops.export_scene.gltf(filepath=os.path.join(out, 'boulder.glb'), export_format='GLB')
bpy.ops.export_scene.fbx(filepath=os.path.join(out, 'boulder_mixamo.fbx'), object_types={'MESH'}, path_mode='COPY', embed_textures=True, bake_anim=False)
p = [v.co for v in body.data.vertices]
print('DONE tris', sum(len(f.vertices) - 2 for f in body.data.polygons), 'size', [round(max(v[i] for v in p) - min(v[i] for v in p), 2) for i in range(3)])
