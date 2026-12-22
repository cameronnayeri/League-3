"""Reads a text to motion clip (HY-Motion on fal.ai, an fbx with SMPL bones) and keeps only how every bone turns, in blowback.json. extra.py puts that on Snorkel.
Run: python3 take.py     Needs bpy. The raw file goes in people/Cameron/art/snorkel/blowback.fbx, off GitHub like the others."""
import bpy, json, os
from mathutils import Matrix
HERE = os.path.dirname(os.path.abspath(__file__))
NAMES = {'Pelvis': 'hips', 'Spine1': 'spine', 'Spine2': 'spine1', 'Spine3': 'chest', 'Neck': 'neck', 'Head': 'head', **{f'{s}_{a}': b + s for s in 'LR' for a, b in (('Hip', 'leg'), ('Knee', 'shin'), ('Ankle', 'foot'), ('Foot', 'toe'), ('Collar', 'shoulder'), ('Shoulder', 'arm'), ('Elbow', 'fore'), ('Wrist', 'hand'))}}
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.render.fps = 30
bpy.ops.wm.fbx_import(filepath=os.path.join(HERE, '..', 'art', 'snorkel', 'blowback.fbx'))
rig = next(o for o in bpy.data.objects if o.type == 'ARMATURE'); s, e = [round(x) for x in rig.animation_data.action.frame_range]
C = Matrix(((1, 0, 0), (0, 0, 1), (0, -1, 0)))          # Blender's z up to the game's y up. She looks along z there
U = lambda m: m.to_3x3().normalized(); rest = {n: rig.matrix_world @ rig.data.bones[n].matrix_local for n in NAMES}; frames = []
for f in range(s, e + 1):
  sc.frame_set(f); P = {n: rig.matrix_world @ rig.pose.bones[n].matrix for n in NAMES}; q = {}
  for n, m in NAMES.items(): r = (C @ U(P[n]) @ U(rest[n]).transposed() @ C.transposed()).to_quaternion(); q[m] = [round(x, 4) for x in (r.x, r.y, r.z, r.w)]
  frames.append({'turn': q, **{k: [round(x, 4) for x in C @ P[n].translation] for k, n in (('hips', 'Pelvis'), ('footL', 'L_Ankle'), ('footR', 'R_Ankle'))}})
json.dump({'fps': 30, 'rest': {m: [round(x, 4) for x in C @ rest[n].translation] for n, m in NAMES.items()}, 'frames': frames}, open(os.path.join(HERE, 'blowback.json'), 'w'), separators=(',', ':'))
print('take', len(frames))
