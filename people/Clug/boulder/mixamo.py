"""Boulder's model from Rodin, made ready for Mixamo: the mesh and its picture, standing as it was made, without Rodin's skeleton.

  blender -b --factory-startup --python people/Clug/boulder/mixamo.py -- <base_basic_shaded.glb> <folder to save in>

Saves boulder_mixamo.fbx (upload this one) and boulder.glb (to look at).
"""
import bpy, sys, os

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
os.makedirs(out, exist_ok=True)
bpy.ops.export_scene.gltf(filepath=os.path.join(out, 'boulder.glb'), export_format='GLB')
bpy.ops.export_scene.fbx(filepath=os.path.join(out, 'boulder_mixamo.fbx'), object_types={'MESH'}, path_mode='COPY', embed_textures=True, bake_anim=False)
p = [v.co for v in body.data.vertices]
print('DONE tris', sum(len(f.vertices) - 2 for f in body.data.polygons), 'size', [round(max(v[i] for v in p) - min(v[i] for v in p), 2) for i in range(3)])
