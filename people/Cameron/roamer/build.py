"""Makes public/assets/roamer.glb: Cameron's Tripo model of Roamer with his finger snap, which is his basic attack, and his walk, idle and stomp (clips.py).
Run: python3 build.py     Needs: pip install bpy numpy
The raw file stays in people/Cameron/art/roamer/, off GitHub: roamer.fbx, the Tripo export with its rig and moves, and the Mixamo clips.
tune.json: game height, head size (shape), which part of which clip each move uses and how fast, and when the snap and the foot of the stomp land (events)."""
import bpy, json, os, sys
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, '..', '..', '..'); ASSETS = os.path.join(ROOT, 'public', 'assets')
sys.path[:0] = [HERE, os.path.join(ROOT, 'tools', 'blender'), os.path.join(HERE, '..', 'smokey')]
import moves, trim, clips
T = json.load(open(os.path.join(HERE, 'tune.json')))
NAMES = {'hips': 'hips', 'spine': 'spine', 'spine1': 'spine1', 'spine2': 'chest', 'neck': 'neck', 'head': 'head', 'shoulder': 'shoulder', 'arm': 'arm', 'forearm': 'fore', 'hand': 'hand', 'upleg': 'leg', 'leg': 'shin', 'foot': 'foot', 'toebase': 'toe'}
def ours(n):
  k = n.split(':')[-1]; low = k.lower()
  for side, s in (('left', 'L'), ('right', 'R')):
    if low.startswith(side) and low[len(side):] in NAMES: return NAMES[low[len(side):]] + s
  return NAMES.get(low, k)

bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
bpy.ops.import_scene.fbx(filepath=os.path.join(HERE, '..', 'art', 'roamer', 'roamer.fbx')); FPS = sc.render.fps
rig = next(o for o in bpy.data.objects if o.type == 'ARMATURE'); body = next(o for o in bpy.data.objects if o.type == 'MESH'); body.name = 'roamer'
ad = rig.animation_data_create(); ad.action = None
for t in list(ad.nla_tracks): ad.nla_tracks.remove(t)
names = {b.name: ours(b.name) for b in rig.data.bones}
for b in rig.data.bones: b.name = names[b.name]
for act in bpy.data.actions:
  for l in act.layers:
    for st in l.strips:
      for bag in st.channelbags:
        for c in list(bag.fcurves):
          q = c.data_path.split('"')
          if len(q) < 3: bag.fcurves.remove(c)   # the whole rig moving or sizing would undo the sizing below
          elif q[1] in names: c.data_path = '"'.join([q[0], names[q[1]], q[2]])
for b in rig.pose.bones: b.matrix_basis.identity()
bpy.context.view_layer.update()

moves.shape(rig, body, T['shape']); bpy.context.view_layer.update()
def bounds(): q = [body.matrix_world @ v.co for v in body.data.vertices]; return [min(p[i] for p in q) for i in range(3)], [max(p[i] for p in q) for i in range(3)]
lo, hi = bounds(); k = T['height'] / (hi[2] - lo[2]); rig.scale = [s * k for s in rig.scale]; bpy.context.view_layer.update(); lo, hi = bounds()
rig.location[0] -= (lo[0] + hi[0]) / 2; rig.location[1] -= (lo[1] + hi[1]) / 2; rig.location[2] -= lo[2]; bpy.context.view_layer.update()

# the spot his magic comes from: the tips of the fingers he snaps
moves.add_bones(rig, [('handtip', 'handR', rig.matrix_world @ rig.data.bones['RightHandMiddle2'].head_local)])

# his walk, idle and stomp come from files of their own. What nobody uses any more goes
clips.load(rig, T, ours)
for act in list(bpy.data.actions):
  if not any(act.name.split('|')[1].startswith(c['from']) for c in T['clips'].values()): bpy.data.actions.remove(act)

# what he wears and carries, each in its own file: add(rig, body, T) puts its bones on the rig and gives back the pieces to join onto him. He is at game size by now, standing in his rest pose
parts = []
for piece in ('coat', 'case'):
  if os.path.exists(os.path.join(HERE, piece + '.py')): parts += __import__(piece).add(rig, body, T) or []
if parts: moves.join(body, parts)

for n, c in T['clips'].items():
  act = next(a for a in bpy.data.actions if a.name.split('|')[1].startswith(c['from'])); tr = ad.nla_tracks.new(); tr.name = n; s = tr.strips.new(n, 0, act)
  if not s.action_slot: s.action_slot = act.slots[0]
for img in [i for i in bpy.data.images if i.size[0]]:
  q = np.array(img.pixels[:]).reshape(-1, 4); c = q[:, :3] ** T['lift']; g = c.mean(1, keepdims=True); q[:, :3] = np.clip(g + (c - g) * T['colour'], 0, 1); img.pixels[:] = q.ravel(); img.pack()   # a bit lighter, like Ike and Smokey
out = os.path.join(ASSETS, 'roamer.glb'); bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', export_animations=True, export_animation_mode='NLA_TRACKS', export_apply=True, export_yup=True, export_image_format='AUTO')
info = trim.run(out, {n: {**c, 'fps': FPS} for n, c in T['clips'].items()}, {}, T); tris = sum(len(p.vertices) - 2 for p in body.data.polygons)
json.dump({'name': 'roamer', 'file': 'roamer.glb', 'tris': tris, 'trisBefore': tris, 'tex': T['tex'], 'height': T['height'], 'bones': len(rig.data.bones), 'clips': sorted(info), 'events': T['events'], 'speed': T['speed'],
  'note': 'Roamer, the traveller with the briefcase. Made by people/Cameron/roamer/build.py'}, open(os.path.join(ASSETS, 'roamer.json'), 'w'), indent=1)
print('BUILT', os.path.getsize(out), info)
