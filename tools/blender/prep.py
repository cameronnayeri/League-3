"""Turns a model from anywhere (an AI image-to-3D tool, Mixamo, a sculpt) into a game file.

Run it with npm:  npm run prep -- <model file> --name scout [--clips run.fbx idle.fbx] [--tris 10000] [--tex 2048] [--height 190]
or by hand:       blender -b --factory-startup --python tools/blender/prep.py -- <same arguments>

What it does, in order:
  1. Opens the model (.glb, .gltf, .fbx or .obj) and any extra animation files.
  2. Joins the pieces into one mesh, stands it on the ground facing the game's front, and scales it to --height.
  3. Lowers the triangle count to --tris if it is over, keeping the picture lined up.
  4. Renames the skeleton's bones to our names (hips, chest, head, armL, foreL, legL, shinL...).
     A clip made for one character then plays on every other one.
  5. Makes pictures no bigger than --tex pixels across.
  6. Saves public/assets/<name>.glb, and <name>.json with its numbers for the lab.
Nothing here is drawn by hand. It only does the boring steps the same way every time.
"""
import bpy, sys, os, json, math, argparse

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
ap = argparse.ArgumentParser(prog='prep')
ap.add_argument('model')
ap.add_argument('--name', required=True)
ap.add_argument('--clips', nargs='*', default=[], help='more files whose animations are added, named after the file')
ap.add_argument('--tris', type=int, default=10000, help='most triangles allowed')
ap.add_argument('--tex', type=int, default=2048, help='largest picture size in pixels')
ap.add_argument('--height', type=float, default=190, help='height in game units. A minion is about 95, a champion about 190')
ap.add_argument('--turn', type=float, default=0, help='degrees to turn it if it faces the wrong way')
ap.add_argument('--texture', help='a picture to paint on it, for models that come without materials (like an .obj)')
ap.add_argument('--note', default='')
a = ap.parse_args(argv)

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
OUT = os.path.join(ROOT, 'public', 'assets')
os.makedirs(OUT, exist_ok=True)

# Mixamo, AccuRIG and most auto riggers use these names. Ours match the recipes in models.js.
NAMES = {
  'hips': 'hips', 'pelvis': 'hips', 'spine': 'spine', 'spine1': 'spine1', 'spine2': 'chest', 'chest': 'chest', 'upperchest': 'chest', 'neck': 'neck', 'head': 'head',
  'leftshoulder': 'shoulderL', 'leftarm': 'armL', 'leftupperarm': 'armL', 'leftforearm': 'foreL', 'leftlowerarm': 'foreL', 'lefthand': 'handL',
  'rightshoulder': 'shoulderR', 'rightarm': 'armR', 'rightupperarm': 'armR', 'rightforearm': 'foreR', 'rightlowerarm': 'foreR', 'righthand': 'handR',
  'leftupleg': 'legL', 'leftupperleg': 'legL', 'leftthigh': 'legL', 'leftleg': 'shinL', 'leftlowerleg': 'shinL', 'leftfoot': 'footL', 'lefttoebase': 'toeL', 'lefttoes': 'toeL',
  'rightupleg': 'legR', 'rightupperleg': 'legR', 'rightthigh': 'legR', 'rightleg': 'shinR', 'rightlowerleg': 'shinR', 'rightfoot': 'footR', 'righttoebase': 'toeR', 'righttoes': 'toeR',
}
def ours(n):
  k = n.split(':')[-1].replace('_', '').replace(' ', '').replace('.', '').lower()
  for p in ('mixamorig', 'cc_base_', 'ccbase', 'bip01', 'def'): k = k[len(p):] if k.startswith(p) else k
  return NAMES.get(k, n.split(':')[-1])

def load(path):
  before = set(bpy.data.objects); ext = os.path.splitext(path)[1].lower()
  if ext in ('.glb', '.gltf'): bpy.ops.import_scene.gltf(filepath=path)
  elif ext == '.fbx': bpy.ops.wm.fbx_import(filepath=path) if hasattr(bpy.ops.wm, 'fbx_import') else bpy.ops.import_scene.fbx(filepath=path)
  elif ext == '.obj': bpy.ops.wm.obj_import(filepath=path)
  else: sys.exit(f'prep: cannot open {ext} files')
  new = [o for o in bpy.data.objects if o not in before]
  shapes = {pb.custom_shape for o in new if o.type == 'ARMATURE' for pb in o.pose.bones if pb.custom_shape}  # bone display shapes the importer adds
  for o in shapes: bpy.data.objects.remove(o, do_unlink=True)
  return [o for o in bpy.data.objects if o not in before]

bpy.ops.wm.read_factory_settings(use_empty=True)
got = load(os.path.abspath(a.model))
meshes = [o for o in got if o.type == 'MESH']
rig = next((o for o in got if o.type == 'ARMATURE'), None)
if not meshes: sys.exit('prep: no mesh in ' + a.model)

# 1. one mesh
bpy.ops.object.select_all(action='DESELECT')
for o in meshes: o.select_set(True)
bpy.context.view_layer.objects.active = meshes[0]
if len(meshes) > 1: bpy.ops.object.join()
body = bpy.context.view_layer.objects.active
body.name = a.name

# the picture, for files that come without a material
if a.texture:
  mat = bpy.data.materials.new(a.name); mat.use_nodes = True; nt = mat.node_tree
  tex = nt.nodes.new('ShaderNodeTexImage'); tex.image = bpy.data.images.load(os.path.abspath(a.texture)); tex.interpolation = 'Closest'
  nt.links.new(tex.outputs['Color'], nt.nodes['Principled BSDF'].inputs['Base Color'])
  body.data.materials.clear(); body.data.materials.append(mat)

# 2. size and place: apply every transform, then scale so it is --height tall with its feet at 0
top = rig or body
for o in [x for x in (rig, body) if x]: o.select_set(True)
bpy.context.view_layer.objects.active = top
if a.turn: top.rotation_euler[2] += math.radians(a.turn)
bpy.context.view_layer.update()
def bounds():
  pts = [body.matrix_world @ v.co for v in body.data.vertices]
  return [min(p[i] for p in pts) for i in range(3)], [max(p[i] for p in pts) for i in range(3)]
lo, hi = bounds(); k = a.height / max(1e-6, hi[2] - lo[2])
top.scale = [s * k for s in top.scale]
bpy.context.view_layer.update(); lo, hi = bounds()
top.location[0] -= (lo[0] + hi[0]) / 2; top.location[1] -= (lo[1] + hi[1]) / 2; top.location[2] -= lo[2]
bpy.context.view_layer.update()

# 3. triangle budget
def tris(): return sum(len(p.vertices) - 2 for p in body.data.polygons)
before = tris()
if before > a.tris:
  m = body.modifiers.new('budget', 'DECIMATE'); m.ratio = a.tris / before; m.use_collapse_triangulate = True
  bpy.context.view_layer.objects.active = body; bpy.ops.object.modifier_apply(modifier=m.name)

# 4. bone names
if rig:
  for b in rig.data.bones: b.name = ours(b.name)   # vertex groups and the rig's own clips follow the rename
  for path in a.clips:  # each extra file brings its clip; its rig is thrown away after the clip is copied over
    extra = load(os.path.abspath(path)); er = next((o for o in extra if o.type == 'ARMATURE'), None)
    act = er and er.animation_data and er.animation_data.action
    if act:
      for b in er.data.bones: b.name = ours(b.name)
      act.name = os.path.splitext(os.path.basename(path))[0]
      tr = rig.animation_data_create().nla_tracks.new(); tr.name = act.name; tr.strips.new(act.name, 0, act)
    for o in extra: bpy.data.objects.remove(o, do_unlink=True)
  if rig.animation_data and rig.animation_data.action:  # the model's own clip, if it came with one
    act = rig.animation_data.action; tr = rig.animation_data.nla_tracks.new(); tr.name = act.name; tr.strips.new(act.name, 0, act)

# 5. picture size
biggest = 0
for img in bpy.data.images:
  w, h = img.size
  if w and h:
    if max(w, h) > a.tex: f = a.tex / max(w, h); img.scale(max(1, round(w * f)), max(1, round(h * f)))
    biggest = max(biggest, *img.size); img.pack()

# 6. save and list
out = os.path.join(OUT, a.name + '.glb')
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', export_animations=True, export_nla_strips=True, export_apply=True, export_yup=True, export_image_format='JPEG', export_image_quality=92)
clips = sorted({t.name for t in (rig.animation_data.nla_tracks if rig and rig.animation_data else [])})
info = { 'name': a.name, 'file': a.name + '.glb', 'tris': tris(), 'trisBefore': before, 'tex': biggest, 'height': a.height, 'bones': len(rig.data.bones) if rig else 0, 'clips': clips, 'note': a.note }
json.dump(info, open(os.path.join(OUT, a.name + '.json'), 'w'), indent=1)  # the server lists every model from these
print('PREP', json.dumps(info))
