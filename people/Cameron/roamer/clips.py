"""Clips from files of their own (Mixamo, without a body) for build.py: load(rig, T) puts each clip that has a `file` in tune.json on Roamer's rig.
Mixamo stands with the arms out and Roamer with the arms down, and the bones are rolled differently, so every turn is measured in the world and carried over.
In tune.json: file (in art/roamer/), flip: 1 swaps left and right, for a clip that holds the case in the other hand. case: numbers of case.py for this clip only.
out: degrees the right upper arm and forearm are turned away from his coat. The left arm carries the case, so case.py does the same there (out, under case).
Each frame of the file becomes one frame here, and `speed` makes up for a file with another frame rate, so speed 1 is the pace of the file."""
import bpy, math, os
from mathutils import Matrix, Vector
HERE = os.path.dirname(os.path.abspath(__file__)); ART = os.path.join(HERE, '..', 'art', 'roamer'); FLIP = Matrix.Diagonal((-1, 1, 1))
def other(n): return 'Right' + n[4:] if n.startswith('Left') else 'Left' + n[5:] if n.startswith('Right') else n[:-1] + {'L': 'R', 'R': 'L'}[n[-1]] if n[-1] in 'LR' else n
def points_to(n):
  """the joint a bone points at, for arms, legs and fingers. The rest keeps its own direction"""
  if n[:-1] in ('arm', 'fore', 'leg', 'shin'): return {'arm': 'fore', 'fore': 'hand', 'leg': 'shin', 'shin': 'foot'}[n[:-1]] + n[-1]
  if n[:-1] == 'hand': return ('Left' if n[-1] == 'L' else 'Right') + 'HandMiddle1'
  if 'Hand' in n and n[-1] in '123': return n[:-1] + str(int(n[-1]) + 1)

def load(rig, T, ours):
  sc = bpy.context.scene; fps = sc.render.fps; bones = rig.data.bones; W = rig.matrix_world.copy(); names = [b.name for b in bones]
  H = {b.name: W @ b.head_local for b in bones}; R = {b.name: b.matrix_local.to_3x3().normalized() for b in bones}; leg = H['hips'].z - (H['footL'].z + H['footR'].z) / 2
  for name, c in T['clips'].items():
    if 'file' not in c: continue
    had, acts = set(bpy.data.objects), set(bpy.data.actions); bpy.ops.import_scene.fbx(filepath=os.path.join(ART, c['file'])); rate = sc.render.fps; sc.render.fps = fps
    new = [o for o in bpy.data.objects if o not in had]; src = next(o for o in new if o.type == 'ARMATURE'); raw = next(a for a in bpy.data.actions if a not in acts); S = src.matrix_world.copy(); S3 = S.to_3x3().normalized()
    B = {ours(b.name): b for b in src.data.bones}; P = {ours(b.name): b for b in src.pose.bones}; h = {n: S @ b.head_local for n, b in B.items()}; k = leg / (h['hips'].z - (h['footL'].z + h['footR'].z) / 2)
    flip, pick = (FLIP, other) if c.get('flip') else (Matrix.Identity(3), lambda n: n)
    fit = {}
    for n in names:
      q = points_to(n)
      fit[n] = (H[q] - H[n]).rotation_difference(flip @ (h[pick(q)] - h[pick(n)])).to_matrix() if q in H and pick(q) in h else fit.get(bones[n].parent.name if bones[n].parent and 'Hand' in n else None, Matrix.Identity(3))
    s, e = [round(x) for x in raw.frame_range]; poses = []
    for f in range(s, e + 1):
      sc.frame_set(f); D = {n: flip @ (S3 @ P[pick(n)].matrix.to_3x3().normalized()) @ (S3 @ B[pick(n)].matrix_local.to_3x3().normalized()).transposed() @ flip @ fit[n] for n in names if pick(n) in P}
      for n, a in zip(('armR', 'foreR', 'handR'), (lambda o: (o[0], o[1], o[1]))(c.get('out', [0, 0]))): D[n] = Matrix.Rotation(math.radians(a), 3, 'Y') @ D[n]
      for b in rig.data.bones['handR'].children_recursive:
        if b.name in D: D[b.name] = Matrix.Rotation(math.radians(c.get('out', [0, 0])[1]), 3, 'Y') @ D[b.name]
      poses.append((D, flip @ (S @ P['hips'].head - h['hips']) * k))
    act = bpy.data.actions.new(f'|{name} from file|'); ad = rig.animation_data_create(); ad.action = act; last = {}
    for f, (D, at) in enumerate(poses):
      for b in bones:
        n = b.name; p = b.parent.name if b.parent else None
        if n not in D: D[n] = D[p] if p else Matrix.Identity(3)
        q = (R[n].transposed() @ (D[p].transposed() if p else Matrix.Identity(3)) @ D[n] @ R[n]).to_quaternion(); pb = rig.pose.bones[n]; pb.rotation_mode = 'QUATERNION'
        if n in last and last[n].dot(q) < 0: q.negate()
        last[n] = q; pb.rotation_quaternion = q; pb.keyframe_insert('rotation_quaternion', frame=f)
        if n == 'hips': pb.location = R[n].transposed() @ at / W.to_scale().x; pb.keyframe_insert('location', frame=f)
    ad.action = None
    for b in rig.pose.bones: b.matrix_basis = Matrix.Identity(4)
    for o in new: bpy.data.objects.remove(o, do_unlink=True)
    bpy.data.actions.remove(raw); c['from'] = f'{name} from file'; c['speed'] = c.get('speed', 1) * rate / fps
    if 'cut' in c: c['cut'] = [x * rate / fps for x in c['cut']]   # written in seconds of the file
    step = poses[-1][1] - poses[0][1]; print('CLIP', name, len(poses), 'frames, travels', round(Vector((step.x, step.y)).length), 'units in', round((len(poses) - 1) / rate, 2), 's')
