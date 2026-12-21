"""Step 3 of 3: makes public/assets/nue.glb and nue.json from the rig, with every clip baked onto the bones.
Run: python3 paint.py && python3 rig.py && python3 build.py      Needs: pip install bpy numpy opencv-python pillow
The moves are made in anim.py (idle, run and the ability moves), with the helpers in engine.py."""
import sys, os, json; HERE=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,HERE)
import bpy
WORK=os.path.join(HERE,'..','art','nue','work'); ASSETS=os.path.join(HERE,'..','..','..','public','assets')
from engine import *
from anim import *
bpy.ops.wm.open_mainfile(filepath=os.path.join(WORK,'rig.blend'))
arm=bpy.data.objects['Monkey']; setup(arm)
sc=bpy.context.scene; sc.render.fps=30
deform=[b.name for b in arm.data.bones if b.use_deform]
baked={}
ALL=['idle','run']+list(MOVES)
for name in ALL:
  act,N=make(arm,name) if name in CLIPS else make_move(arm,name)
  bpy.context.view_layer.objects.active=arm
  bpy.ops.object.mode_set(mode='POSE')
  for b in arm.pose.bones: b.select=b.name in deform
  bpy.ops.nla.bake(frame_start=0,frame_end=N,only_selected=True,visual_keying=True,clear_constraints=False,use_current_action=False,bake_types={'POSE'})
  b=arm.animation_data.action; b.name=name; b.use_fake_user=True; baked[name]=b
  bpy.ops.object.mode_set(mode='OBJECT')
  bpy.data.actions.remove(act)
  print('baked',name,N)
# strip constraints and control bones
for p in arm.pose.bones:
  for c in list(p.constraints): p.constraints.remove(c)
bpy.context.view_layer.objects.active=arm
bpy.ops.object.mode_set(mode='EDIT')
for n in [b.name for b in arm.data.edit_bones if not b.use_deform and (b.name.startswith('IK_') or b.name.startswith('pole_'))]:
  arm.data.edit_bones.remove(arm.data.edit_bones[n])
bpy.ops.object.mode_set(mode='OBJECT')
# drop channels for bones that no longer exist
for a in baked.values():
  for l in a.layers:
    for s in l.strips:
      for cb in s.channelbags:
        for fc in list(cb.fcurves):
          if fc.data_path.split('"')[1] not in arm.data.bones: cb.fcurves.remove(fc)
arm.animation_data.action=baked['idle']
for b in arm.pose.bones: b.matrix_basis=Matrix()
# NLA tracks so FBX gets each clip
for n,a in baked.items():
  t=arm.animation_data.nla_tracks.new(); t.name=n; st=t.strips.new(n,0,a); t.mute=True
sc.frame_start=0; sc.frame_end=120
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(WORK,'nue_anim.blend'))
import os, json
out=WORK
GAME=os.environ.get('GAME',ASSETS); K=250   # metres to game units
if GAME:
  arm.scale=(K,K,K); bpy.context.view_layer.update()
  me=[o for o in bpy.data.objects if o.type=='MESH'][0]
  zs=[(me.matrix_world@v.co).z for v in me.data.vertices]
  bpy.ops.object.select_all(action='SELECT')
  bpy.ops.export_scene.gltf(filepath=GAME+'/nue.glb',export_format='GLB',export_animations=True,export_animation_mode='ACTIONS',export_force_sampling=True,export_yup=True,export_skins=True,export_def_bones=True)
  json.dump({'name':'nue','file':'nue.glb','tris':sum(len(p.vertices)-2 for p in me.data.polygons),'trisBefore':990,'tex':1024,'height':round(max(zs)-min(zs)),'bones':len(arm.data.bones),'clips':sorted(ALL),'events':{n:MOVES[n][2] for n in MOVES},'speed':425,'note':'Cameron\'s Tripo monkey with a tail rig and hand made moves. Made by people/Cameron/nue/build.py'},open(GAME+'/nue.json','w'),indent=1)
  print('GAME EXPORTED'); raise SystemExit
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath=out+'/monkey.glb',export_format='GLB',export_animations=True,export_animation_mode='ACTIONS',export_force_sampling=True,export_yup=True,export_skins=True,export_def_bones=True,export_optimize_animation_size=True)
arm.animation_data.action=None
bpy.ops.export_scene.fbx(filepath=out+'/monkey.fbx',use_selection=False,add_leaf_bones=False,bake_anim=True,bake_anim_use_all_actions=True,bake_anim_use_nla_strips=False,path_mode='COPY',embed_textures=True,armature_nodetype='NULL')
print('exported')
