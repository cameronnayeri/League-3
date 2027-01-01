"""Puts a revolver in the game: python3 revolver.py model.glb. Makes public/assets/held/revolver.glb, the gun of the Rook without a repeater.
The hand holds it at 0, 0, 0, the barrel points to +z and up is +y. Its pieces become one, so it is one thing to draw. Another gun: also put its muzzle and its cylinder in SPOTS in public/gfx.js (six, sixload)."""
import bpy, os, sys
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=sys.argv[1])
ms = [o for o in bpy.data.objects if o.type == 'MESH']; bpy.ops.object.select_all(action='DESELECT')
for o in ms: m = o.matrix_world.copy(); o.parent = None; o.matrix_world = m; o.select_set(True)
bpy.context.view_layer.objects.active = ms[0]
if len(ms) > 1: bpy.ops.object.join()
bpy.ops.object.transform_apply(); o = bpy.context.object; o.name = o.data.name = 'revolver'
out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'public', 'assets', 'held', 'revolver.glb')
bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', export_image_format='JPEG', export_image_quality=90, export_yup=True, use_selection=True); print('BUILT', os.path.getsize(out), sum(len(p.vertices) - 2 for p in o.data.polygons))
