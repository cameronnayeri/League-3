"""Makes public/moves/drunk.json: Cameron's six drunk Mixamo moves turned onto Drunk's own bones, for public/tipsy.js, which mixes them and does the feet.
Run: python3 walk.py     Needs: pip install bpy numpy, and public/assets/drunk.glb (build.py)
The raw files go in people/Cameron/art/drunk/moves/, off GitHub, as Mixamo names them: "Drunk Idle.fbx" and so on.
What is kept for each bone is how far it is turned from the bone above it, seen in the standing pose (x right, y forward, z up). So it does not matter how the bones
themselves are turned, and a new model with the same bone names only needs this run again if she stands differently."""
import bpy, json, math, os, sys
from mathutils import Matrix, Quaternion, Vector
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, '..', '..', '..'); ART = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, '..', 'art', 'drunk', 'moves')
CLIPS = {'idle': 'Drunk Idle', 'idle2': 'Drunk Idle Variation', 'walk': 'Drunk Walk1', 'turn': 'Drunk Walking Turn', 'back': 'Drunk Walk Backwards', 'reel': 'Drunk Run Backward'}
STEP = 2   # one picture in two is kept: 15 a second
NAMES = {'Hips': 'hips', 'Spine': 'spine', 'Spine1': 'spine1', 'Spine2': 'chest', 'Neck': 'neck', 'Head': 'head', **{s + a: b + s[0] for s in ('Left', 'Right') for a, b in (('Shoulder', 'shoulder'), ('Arm', 'arm'), ('ForeArm', 'fore'), ('Hand', 'hand'))}}
UP = {'spine': 'hips', 'spine1': 'spine', 'chest': 'spine1', 'neck': 'chest', 'head': 'neck', **{a + s: b + (s if own else '') for s in 'LR' for a, b, own in (('shoulder', 'chest', 0), ('arm', 'shoulder', 1), ('fore', 'arm', 1), ('hand', 'fore', 1))}}
TURN = Quaternion((0, 0, 1), math.pi)   # Blender has her face the other way
rot = lambda m: m.to_quaternion().normalized()

def fresh(): bpy.ops.wm.read_factory_settings(use_empty=True)
fresh(); bpy.ops.import_scene.gltf(filepath=os.path.join(ROOT, 'public', 'assets', 'drunk.glb'))
rig = next(o for o in bpy.data.objects if o.type == 'ARMATURE'); HER = {b.name: rig.matrix_world @ b.head_local for b in rig.data.bones}
out = {'about': "Made by people/Cameron/drunk/walk.py. Turns [x, y, z, w] of each bone from the one above it, hips: how far they are from where they stand, in hip heights", 'fps': 30 / STEP, 'bones': list(NAMES.values()), 'clips': {}}
for clip, file in CLIPS.items():
  fresh(); bpy.ops.import_scene.fbx(filepath=os.path.join(ART, file + '.fbx')); rig = next(o for o in bpy.data.objects if o.type == 'ARMATURE'); sc = bpy.context.scene
  bone = {}
  for b in rig.data.bones:
    n = b.name.split(':')[-1]; bone[NAMES.get(n, n)] = b.name
  W = rig.matrix_world; at = lambda n: W @ rig.data.bones[bone[n]].head_local; R0 = {n: rot(W @ rig.data.bones[bone[n]].matrix_local) for n in NAMES.values()}; high = at('hips').z
  A = {}                                                            # their arms stand at other angles than hers
  for s, side in (('L', 'Left'), ('R', 'Right')):
    for a, b in (('arm', 'fore'), ('fore', 'hand')): A[a + s] = (HER[b + s] - HER[a + s]).rotation_difference(at(b + s) - at(a + s))
    A['hand' + s] = (HER[side + 'HandMiddle1'] - HER['hand' + s]).rotation_difference(at(side + 'HandMiddle1') - at('hand' + s))
  f0, f1 = (int(round(x)) for x in bpy.data.actions[0].frame_range); F = list(range(f0, f1 + 1, STEP)); hips, rows = [], []
  for f in F:
    sc.frame_set(f); D = {n: TURN @ (rot(W @ rig.pose.bones[bone[n]].matrix) @ R0[n].inverted() @ A.get(n, Quaternion())) @ TURN.inverted() for n in NAMES.values()}
    p = (W @ rig.pose.bones[bone['hips']].matrix.translation - at('hips')) / high; hips.append([-p.x, -p.y, p.z])
    rows.append([D[n] if n == 'hips' else D[UP[n]].inverted() @ D[n] for n in NAMES.values()])
  # the way she walks comes out: the game says where she is. What is left is the sway. A turn is taken out of the moves that go round
  n = len(F) - 1
  for i in (0, 1):
    a, b = hips[0][i], hips[n][i]; line = [a + (b - a) * j / n for j in range(n + 1)]; mid = sum(h[i] - l for h, l in zip(hips, line)) / (n + 1)
    for h, l in zip(hips, line): h[i] -= l + mid
  yaw = [2 * math.atan2(r[0].z, r[0].w) for r in rows]
  for j in range(1, n + 1): yaw[j] -= 2 * math.pi * round((yaw[j] - yaw[j - 1]) / (2 * math.pi))
  drift = (yaw[n] - yaw[0]) / n; mean = sum(y - drift * j for j, y in enumerate(yaw)) / (n + 1)
  for j, r in enumerate(rows): r[0] = Quaternion((0, 0, 1), -(mean + drift * j)) @ r[0]
  flat = []
  for j, r in enumerate(rows):
    for i, q in enumerate(r):
      if j and q.dot(rows[j - 1][i]) < 0: q.negate()
      flat += [round(q.x, 3), round(q.y, 3), round(q.z, 3), round(q.w, 3)]
  out['clips'][clip] = {'n': n + 1, 'hips': [round(x, 3) for h in hips for x in h], 'q': flat}
  print(clip, n + 1, 'turned', round(math.degrees(yaw[n] - yaw[0])), 'z', round(min(h[2] for h in hips), 3), round(max(h[2] for h in hips), 3))
path = os.path.join(ROOT, 'public', 'moves', 'drunk.json'); json.dump(out, open(path, 'w'), separators=(',', ':')); print('BUILT', os.path.getsize(path))
