"""Turns a model from anywhere (an AI image-to-3D tool, Mixamo, a sculpt) into a game file.

Run it with npm:  npm run prep -- <model file> --name eon [--clips run.fbx idle.fbx] [--tris 10000] [--tex 2048] [--height 190]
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
ap.add_argument('--share', default='40,12', help='percent of the triangles kept for the head and hair, then the hands. The body gets the rest')
ap.add_argument('--even', action='store_true', help='cut every part evenly instead (the old way)')
ap.add_argument('--face', type=float, default=2.2, help='how much bigger the head is drawn in the new picture layout. 1 is even, 2.2 gives it about 5 times the space')
ap.add_argument('--keep-picture', action='store_true', help='keep the original picture layout instead of making a new one')
ap.add_argument('--colors', type=int, default=0, help='round every colour of the picture to this many levels per channel, for a limited palette. 0 leaves it')
ap.add_argument('--tune', help='a file of fixes and hand made moves for this character, see moves.py. Left out, tune/<name>.json is used if there is one')
ap.add_argument('--look', help='which of the looks in the tune file to make. A look can set its own picture, sizes, shape, paint and eyes, and overrides the rest of the file')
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
  for act in {o.animation_data.action for o in new if o.type == 'ARMATURE' and o.animation_data and o.animation_data.action}:
    # Mixamo clips also move, turn and size the whole rig. Those would undo the sizing in step 2, so only the bones keep their curves
    for bag in [b for l in act.layers for st in l.strips for b in st.channelbags]:
      for c in [c for c in bag.fcurves if not c.data_path.startswith('pose.bones')]: bag.fcurves.remove(c)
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

# 1b. this character's own fixes: shape first, so the sizing below already sees the new legs and head
tune = a.tune or os.path.join(os.path.dirname(os.path.abspath(__file__)), 'tune', a.name + '.json')
T = json.load(open(tune, encoding='utf8')) if os.path.exists(tune) else {}
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import moves
key = a.name; note = {}
if a.look:                                         # one of several looks for the same character, see parts.py for what it can hold
  import parts
  T = {**T, **T['looks'][a.look]}; a.name = T.get('file', a.name); a.tex = T.get('tex', a.tex); a.height = T.get('height', a.height); beside = lambda f: os.path.join(os.path.dirname(os.path.abspath(a.model)), f)
  base = parts.picture(beside(T['base'])); part = parts.classify(body, T['parts'], base); kind = [p['name'] for p in T['parts']]
if rig:
  for b in rig.data.bones: b.name = ours(b.name)   # vertex groups and the rig's own clips follow the rename
  if a.look:
    if T.get('rigid'): note['bent'] = parts.rigid(body, part, {kind.index(n) for n in T['rigid']['parts']}, T['rigid']['bone'])
    if T.get('brim'): parts.brim(body, part, kind.index(T['brim']['part']), T['brim'])
  if T.get('shape'): moves.shape(rig, body, T['shape'])
  for o in (rig, body): o.select_set(True)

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

# 2b. a look: its picture, what each part is made of, and the eyes. Now everything is in game units
if a.look:
  if T.get('paint'): parts.number(body, part)
  img = parts.clean(body, part, T['parts'], base, parts.picture(beside(T['lines'])), T['clean'], a.name) if T.get('clean') else bpy.data.images.load(beside(T['picture']))
  parts.paint(body, img, json.dumps({'smooth': T.get('smooth', 0), **T['paint']}) if T.get('paint') else None, a.name, T.get('smooth'))
  if T.get('eyes'): parts.eyes(rig, body, part, kind.index(T['eyes']['on']), T['eyes'])
  if T.get('gear'): import gear; gear.make(rig, body, part, {kind.index(n) for n in T['gear']['skip']}, T['gear'], json.dumps({'smooth': T.get('smooth', 0), **T['paint']}))

# 3. triangle budget. Where triangles go matters more than how many, and with flat colour they only shape the outline.
# So the head and hair keep the most, then the hands, and the body the rest. Each region is cut on its own,
# because Blender treats a weight as on or off: a region with weight 0 is not touched at all.
def tris(): return sum(len(p.vertices) - 2 for p in body.data.polygons)
before = tris()
high = None
if before > a.tris and not a.keep_picture and body.data.uv_layers:  # the full model is kept to copy the picture from
  high = body.copy(); high.data = body.data.copy(); high.modifiers.clear(); bpy.context.scene.collection.objects.link(high); high.name = 'high'
H = hi[2] - lo[2]
def region(v):
  p = body.matrix_world @ v.co
  if p.z > hi[2] - H * .17: return 'head'
  if abs(p.x) > max(abs(lo[0]), abs(hi[0])) * .62 and H * .3 < p.z < H * .62: return 'hands'
  return 'body'
def counts():
  c = {'head': 0, 'hands': 0, 'body': 0}; V = body.data.vertices
  for f in body.data.polygons: c[region(V[f.vertices[0]])] += len(f.vertices) - 2
  return c
def cut(name, want):
  for _ in range(4):
    c = counts(); have = c[name]; total = sum(c.values())
    if have <= want * 1.03: return
    g = body.vertex_groups.get('cut') or body.vertex_groups.new(name='cut'); V = body.data.vertices; yes = [v.index for v in V if region(v) == name]
    g.remove([v.index for v in V]); g.add(yes, 1.0, 'REPLACE')
    m = body.modifiers.new('cut', 'DECIMATE'); m.vertex_group = 'cut'; m.use_collapse_triangulate = True
    m.ratio = max(.001, (total - have + want) / total)
    bpy.context.view_layer.objects.active = body; bpy.ops.object.modifier_apply(modifier=m.name)
if before > a.tris:
  if a.even:
    m = body.modifiers.new('budget', 'DECIMATE'); m.ratio = a.tris / before; m.use_collapse_triangulate = True
    bpy.context.view_layer.objects.active = body; bpy.ops.object.modifier_apply(modifier=m.name)
  else:
    sh = [float(x) / 100 for x in a.share.split(',')]
    cut('body', a.tris * (1 - sh[0] - sh[1])); cut('hands', a.tris * sh[1]); cut('head', a.tris * sh[0])
    if body.vertex_groups.get('cut'): body.vertex_groups.remove(body.vertex_groups['cut'])
  print('REGIONS', json.dumps(counts()))

# 3b. a new picture layout where the head gets far more room, then the full model's picture is copied onto it
if high:
  if not rig:  # work in plain game units, so the bake distances below mean what they say
    bpy.ops.object.select_all(action='DESELECT'); body.select_set(True); high.select_set(True); bpy.context.view_layer.objects.active = body
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
  me = body.data; bake_uv = me.uv_layers.new(name='bake'); me.uv_layers.active = bake_uv
  saved = [v.co.copy() for v in me.vertices]; mw = body.matrix_world; inv = mw.inverted()
  cz = hi[2] - H * .09
  for v in me.vertices:  # draw the head bigger only while laying out the picture, so its pieces get more room
    if region(v) == 'head': p = mw @ v.co; p.x *= a.face; p.y *= a.face; p.z = cz + (p.z - cz) * a.face; v.co = inv @ p
  bpy.ops.object.select_all(action='DESELECT'); body.select_set(True); bpy.context.view_layer.objects.active = body
  bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
  bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=.002)
  bpy.ops.object.mode_set(mode='OBJECT')
  for v, c in zip(me.vertices, saved): v.co = c
  img = bpy.data.images.new(a.name, a.tex, a.tex)
  src = high.data.materials[0] if high.data.materials else None  # the full model shows its picture as light, so baking copies it exactly
  if src:
    nt = src.node_tree; tn = next(n for n in nt.nodes if n.type == 'TEX_IMAGE'); em = nt.nodes.new('ShaderNodeEmission'); outn = next(n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL')
    nt.links.new(tn.outputs['Color'], em.inputs['Color']); nt.links.new(em.outputs['Emission'], outn.inputs['Surface'])
  mat = bpy.data.materials.new(a.name + '_baked'); mat.use_nodes = True; nt = mat.node_tree; tgt = nt.nodes.new('ShaderNodeTexImage'); tgt.image = img; tgt.interpolation = 'Closest'
  nt.links.new(tgt.outputs['Color'], nt.nodes['Principled BSDF'].inputs['Base Color']); nt.nodes.active = tgt
  me.materials.clear(); me.materials.append(mat)
  sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = 1
  sc.render.bake.use_selected_to_active = True; sc.render.bake.cage_extrusion = H * .01; sc.render.bake.max_ray_distance = H * .04; sc.render.bake.margin = 6
  bpy.ops.object.select_all(action='DESELECT'); high.select_set(True); body.select_set(True); bpy.context.view_layer.objects.active = body
  bpy.ops.object.bake(type='EMIT')
  bpy.data.objects.remove(high, do_unlink=True)
  for u in [u for u in me.uv_layers if u.name != 'bake']: me.uv_layers.remove(u)
  img.pack()

# 4. clips from files
if rig:
  for path in a.clips:  # each extra file brings its clip; its rig is thrown away after the clip is copied over
    extra = load(os.path.abspath(path)); er = next((o for o in extra if o.type == 'ARMATURE'), None)
    act = er and er.animation_data and er.animation_data.action
    if act:
      for b in er.data.bones: b.name = ours(b.name)
      act.name = os.path.splitext(os.path.basename(path))[0]
      tr = rig.animation_data_create().nla_tracks.new(); tr.name = act.name; tr.strips.new(act.name, 0, act)
    for o in extra: bpy.data.objects.remove(o, do_unlink=True)
  if rig.animation_data and rig.animation_data.action:  # the model's own clip, if it came with one
    act = rig.animation_data.action
    if 'mixamo' in act.name.lower() or '|' in act.name: act.name = os.path.splitext(os.path.basename(a.model))[0]  # Mixamo calls every clip mixamo.com, so it is named after the file
    tr = rig.animation_data.nla_tracks.new(); tr.name = act.name; tr.strips.new(act.name, 0, act)

# 4b. the extra pieces, the fixes to recorded clips, and the hand made moves (which replace a recorded clip of the same name)
if rig and T:
  ad = rig.animation_data_create(); clips = {}
  for t in list(ad.nla_tracks): clips[t.name] = t.strips[0].action; ad.nla_tracks.remove(t)
  ad.action = None
  for b in rig.pose.bones: b.matrix_basis.identity()
  bpy.context.view_layer.update(); parts = []
  if T.get('scarf'): parts += moves.scarf(rig, T['scarf']['strips'], T['scarf']['colors'])
  if T.get('bow'): parts += moves.bow(rig, T['bow']['colors'])
  if parts: moves.join(body, parts)
  if T.get('coat'): moves.coat(rig, body, T['coat'])
  for n, act in clips.items():
    if n not in T.get('moves', {}):
      moves.fix(rig, act, T.get('fix', {}).get(n, {}), T.get('shape', {}).get('legs', 1))
      if n in T.get('trim', {}) or n in T.get('stay', {}): moves.cut(rig, act, bpy.context.scene.render.fps, T.get('trim', {}).get(n), T.get('stay', {}).get(n))
  for n in T.get('plant', []):
    if n in clips and 'idle' in clips: moves.plant(clips[n], clips['idle'])
  for n, deg in T.get('face', {}).items():
    if n in clips: moves.face(rig, clips[n], deg)
  for new, old in T.get('rename', {}).items():  # keep a recorded clip under another name
    if old in clips: clips[new] = clips.pop(old); clips[new].name = new
  for n, mv in T.get('moves', {}).items():
    if n in clips: clips[n].name = n + '_old'
    clips[n] = moves.make(rig, n, mv, bpy.context.scene.render.fps)
  for n, act in clips.items(): tr = ad.nla_tracks.new(); tr.name = n; tr.strips.new(n, 0, act)

# 5. picture size
biggest = 0
for img in bpy.data.images:
  w, h = img.size
  if w and h:
    if max(w, h) > a.tex: f = a.tex / max(w, h); img.scale(max(1, round(w * f)), max(1, round(h * f)))
    if a.colors > 1:  # a limited palette: each channel rounded to a few levels
      px = list(img.pixels); n = a.colors - 1
      for i in range(len(px)):
        if i % 4 != 3: px[i] = round(px[i] * n) / n
      img.pixels[:] = px
    biggest = max(biggest, *img.size); img.pack()

# 6. save and list
out = os.path.join(OUT, a.name + '.glb')
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', export_animations=True, export_nla_strips=True, export_apply=not a.look, export_yup=True, export_image_format='JPEG' if a.tex > 512 and not T.get('png') else 'AUTO', export_image_quality=92,
  **({'export_attributes': True, 'export_extras': True, 'export_morph': True, 'export_vertex_color': 'ACTIVE'} if a.look else {}))  # small pixel pictures stay PNG, so every pixel stays crisp
clips = sorted({t.name for t in (rig.animation_data.nla_tracks if rig and rig.animation_data else [])})
info = { 'name': a.name, 'file': a.name + '.glb', 'tris': tris(), 'trisBefore': before, 'tex': biggest, 'height': a.height, 'bones': len(rig.data.bones) if rig else 0, 'clips': clips, 'events': T.get('events', {}), 'note': a.note }
if T.get('speed'): info['speed'] = T['speed']
if a.look: info.update({ 'of': key, 'title': T.get('title', key), 'look': a.look, 'about': T.get('about', ''), 'faces': (T.get('eyes') or {}).get('faces', {}), 'shapes': list((T.get('eyes') or {}).get('shapes', {})), 'tris': sum(len(p.vertices) - 2 for o in bpy.data.objects if o.type == 'MESH' for p in o.data.polygons), **note })
json.dump(info, open(os.path.join(OUT, a.name + '.json'), 'w'), indent=1)  # the server lists every model from these
print('PREP', json.dumps(info))
