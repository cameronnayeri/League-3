"""A plain test figure: one skinned mesh, our bone names, and two clips (idle, run).
It proves the pipeline end to end: Blender rig -> prep.py -> public/assets -> the lab and the game.
It is not art. Real characters come from the steps in people/Omie/PIPELINE.md.

blender -b --factory-startup --python tools/blender/mannequin.py -- <out.glb>
"""
import bpy, sys, math
from mathutils import Vector

out = sys.argv[sys.argv.index('--') + 1]
bpy.ops.wm.read_factory_settings(use_empty=True)

# bones, in metres, facing -y (Blender's front). [name, parent, head, tail]
B = [('hips', None, (0, 0, .55), (0, 0, .68)), ('chest', 'hips', (0, 0, .68), (0, 0, .92)), ('head', 'chest', (0, 0, .92), (0, 0, 1.3))]
for s, x in (('L', 1), ('R', -1)):
  B += [('arm' + s, 'chest', (.13 * x, 0, .88), (.24 * x, 0, .72)), ('fore' + s, 'arm' + s, (.24 * x, 0, .72), (.3 * x, -.03, .56)),
        ('leg' + s, 'hips', (.07 * x, 0, .55), (.07 * x, 0, .3)), ('shin' + s, 'leg' + s, (.07 * x, 0, .3), (.07 * x, 0, .05))]
arm = bpy.data.armatures.new('rig'); rig = bpy.data.objects.new('rig', arm); bpy.context.scene.collection.objects.link(rig)
bpy.context.view_layer.objects.active = rig; bpy.ops.object.mode_set(mode='EDIT')
for n, p, h, t in B:
  e = arm.edit_bones.new(n); e.head = h; e.tail = t
  if p: e.parent = arm.edit_bones[p]; e.use_connect = False
bpy.ops.object.mode_set(mode='OBJECT')

# body: a few rounded pieces, each tied fully to one bone
parts = []
def piece(kind, bone, at, size, rot=(0, 0, 0)):
  if kind == 'ball': bpy.ops.mesh.primitive_uv_sphere_add(segments=10, ring_count=7, location=at, rotation=rot)
  else: bpy.ops.mesh.primitive_cylinder_add(vertices=8, location=at, rotation=rot)
  o = bpy.context.active_object; o.scale = size; bpy.ops.object.transform_apply(scale=True, rotation=True, location=False)
  g = o.vertex_groups.new(name=bone); g.add(list(range(len(o.data.vertices))), 1.0, 'REPLACE')
  m = bpy.data.materials.get(bone[:4]) or bpy.data.materials.new(bone[:4]); m.use_nodes = True
  m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = COL.get(bone[:4], (.85, .7, .55, 1)); o.data.materials.append(m); parts.append(o)
COL = {'head': (.95, .75, .6, 1), 'ches': (.12, .4, .45, 1), 'hips': (.08, .2, .25, 1), 'leg': (.25, .15, .1, 1), 'legL': (.25, .15, .1, 1), 'legR': (.25, .15, .1, 1), 'shin': (.2, .12, .08, 1)}
piece('ball', 'head', (0, 0, 1.08), (.2, .19, .19)); piece('ball', 'chest', (0, 0, .8), (.14, .11, .15)); piece('ball', 'hips', (0, 0, .6), (.13, .1, .09))
for s, x in (('L', 1), ('R', -1)):
  piece('cyl', 'arm' + s, (.185 * x, 0, .8), (.045, .045, .1), (0, math.radians(35 * x), 0)); piece('cyl', 'fore' + s, (.27 * x, -.015, .64), (.04, .04, .09), (0, math.radians(20 * x), 0))
  piece('cyl', 'leg' + s, (.07 * x, 0, .43), (.055, .055, .13)); piece('cyl', 'shin' + s, (.07 * x, 0, .17), (.05, .05, .13))
bpy.ops.object.select_all(action='DESELECT')
for o in parts: o.select_set(True)
bpy.context.view_layer.objects.active = parts[0]; bpy.ops.object.join(); body = bpy.context.active_object; body.name = 'mannequin'
body.parent = rig; mod = body.modifiers.new('rig', 'ARMATURE'); mod.object = rig

# clips: [bone, frame, rotation x y z in degrees]
def clip(name, frames, keys):
  rig.animation_data_create(); act = bpy.data.actions.new(name); rig.animation_data.action = act
  for pb in rig.pose.bones: pb.rotation_mode = 'XYZ'
  for bone, f, r in keys:
    pb = rig.pose.bones[bone]; pb.rotation_euler = [math.radians(v) for v in r]; pb.keyframe_insert('rotation_euler', frame=f)
  tr = rig.animation_data.nla_tracks.new(); tr.name = name; tr.strips.new(name, 1, act); rig.animation_data.action = None
  for pb in rig.pose.bones: pb.rotation_euler = (0, 0, 0)
clip('idle', 48, [(b, f, r) for f, k in ((1, 0), (25, 1), (49, 0)) for b, r in (('chest', (3 * k, 0, 0)), ('head', (-3 * k, 0, 0)), ('armL', (0, 4 * k, 0)), ('armR', (0, -4 * k, 0)))])
run = []
for f, k in ((1, 1), (9, 0), (17, -1), (25, 0), (33, 1)):
  run += [('legL', f, (40 * k, 0, 0)), ('legR', f, (-40 * k, 0, 0)), ('shinL', f, (-30 * max(0, -k) - 10, 0, 0)), ('shinR', f, (-30 * max(0, k) - 10, 0, 0)),
          ('armL', f, (-35 * k, 0, 0)), ('armR', f, (35 * k, 0, 0)), ('chest', f, (-8, 0, 6 * k)), ('hips', f, (0, 0, -6 * k))]
clip('run', 32, run)
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', export_animations=True, export_nla_strips=True)
print('MANNEQUIN', out)
