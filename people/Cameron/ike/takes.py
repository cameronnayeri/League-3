"""Puts Cameron's text to motion clips on Ike (HY-Motion on fal.ai: an fbx with SMPL-H bones, 30 a second). build.py calls clips() right after it reads his own moves.
The raw files stay off GitHub, in people/Cameron/art/ike/moves/: q.fbx (Q, dash and stab), comb.fbx (W), dash.fbx (E dash), motorcycle.fbx (R), and Cameron's Mixamo clips
stab_a.fbx and stab_b.fbx (Stabbing, Stabbing 1: basic attacks), slash_in.fbx and slash_out.fbx (Stable Sword Inward and Outward Slash: E katana attacks), sneak.fbx (Sneak Walk: Q charging). Mixamo bones work too (MIXAMO).
How: every bone turns the way it turned from the take's own rest pose, carried over onto Ike's rest pose. Arms and legs that stand another way at rest (his A pose, the take's T pose)
are swung to match first. The rules move him, so the hips only go up and down, never along the street. The fingers make a fist, taken from his own slash.
Each move in MOVES: take, plan ([second of the finished move, picture of the take], straight lines between), hit (when it lands, for ike.json), and
mirror (left and right swapped: the take stabs with the right hand, his switchblade is in the left), aim ([picture, hand]: the whole move is turned so that hand reaches straight ahead there),
air (the rules lift him too, 90 units up and down until it hits: that much, in lengths of his legs, is taken off the hips, or he would fly twice as high),
wrist (his left wrist stays straight with the forearm, so the switchblade, which points along his forearm, stabs straight ahead)."""
import bpy, math, os
from mathutils import Vector, Matrix
HERE = os.path.dirname(os.path.abspath(__file__)); RAW = os.path.join(HERE, '..', 'art', 'ike', 'moves')
SMPL = {'Pelvis': 'hips', 'Spine1': 'spine', 'Spine2': 'spine1', 'Spine3': 'chest', 'Neck': 'neck', 'Head': 'head', **{f'{s}_{a}': b + s for s in 'LR' for a, b in (('Hip', 'leg'), ('Knee', 'shin'), ('Ankle', 'foot'), ('Foot', 'toe'), ('Collar', 'shoulder'), ('Shoulder', 'arm'), ('Elbow', 'fore'), ('Wrist', 'hand'))}}
NEXT = {'hips': 'spine', 'spine': 'spine1', 'spine1': 'chest', 'chest': 'neck', 'neck': 'head', **{f'{a}{s}': f'{b}{s}' for s in 'LR' for a, b in (('shoulder', 'arm'), ('arm', 'fore'), ('fore', 'hand'), ('leg', 'shin'), ('shin', 'foot'), ('foot', 'toe'))}}
SAME = {'head': 'neck', 'handL': 'foreL', 'handR': 'foreR', 'toeL': 'footL', 'toeR': 'footR'}   # bones with nothing after them turn like the one before
FLOOR = .035                                                                           # how high the take's toe joints are over the street when it stands
MIXAMO = {'Hips': 'hips', 'Spine': 'spine', 'Spine1': 'spine1', 'Spine2': 'chest', 'Neck': 'neck', 'Head': 'head', **{s + a: b + s[0] for s in ('Left', 'Right') for a, b in (('UpLeg', 'leg'), ('Leg', 'shin'), ('Foot', 'foot'), ('ToeBase', 'toe'), ('Shoulder', 'shoulder'), ('Arm', 'arm'), ('ForeArm', 'fore'), ('Hand', 'hand'))}}   # Mixamo clips (mixamorig:LeftForeArm): their toe joints lie on the street
MOVES = {
  'q_stab': dict(take='q', plan=[(0, 19), (.12, 25), (.45, 45), (.8, 78), (1, 88)], hit=.12, mirror=1, wrist=1, aim=(30, 'L')),   # from the run into the lunge, the stab, hold it, back up
  'stab': dict(take='stab_a', plan=[(0, 3), (.09, 10), (.16, 17), (.3, 25), (.6, 44)], hit=.16, wrist=1, aim=(19, 'L')),             # basic attack 1 (Mixamo Stabbing): pulls the knife back and stabs ahead with the left hand
  'stab2': dict(take='stab_b', plan=[(0, 6), (.1, 12), (.16, 16), (.3, 27), (.45, 33), (.75, 60)], hit=.16, mirror=1, wrist=1, aim=(18, 'L')),   # basic attack 2 (Mixamo Stabbing 1, mirrored to his knife hand): a lunging stab
  'comb': dict(take='comb', plan=[(0, 1), (.25, 8), (.35, 11), (.9, 36), (1.2, 52), (1.4, 60)], hit=.35),               # hand up to the hair, a few strokes, hand down
  'katana1': dict(take='slash_in', plan=[(0, 1), (.2, 13), (.31, 18), (.45, 24), (.8, 40)], hit=.31, mirror=1, aim=(19, 'L')),   # E katana attack 1 (Mixamo Sword Inward Slash, mirrored: the katana is in his left hand)
  'katana2': dict(take='slash_out', plan=[(0, 12), (.15, 20), (.27, 26), (.4, 31), (.7, 52), (.85, 60)], hit=.27, mirror=1, aim=(26, 'L')),   # E katana attack 2 (Mixamo Sword Outward Slash, mirrored), starts where katana1 ends
  'dash': dict(take='dash', plan=[(0, 1), (.05, 5), (.22, 17), (.27, 23), (.4, 30), (.65, 52), (.8, 58)], hit=.27),                # E: dives ahead, lands in a crouch with a hand down, stands
  'sneak': dict(take='sneak', plan=[(0, 1), (32 / 30, 33)]),                                                     # Q charging: Mixamo Sneak Walk, on repeat
  'vault': dict(take='run-to-flip', plan=[(0, 3), (.2, 14), (.3, 16)], hit=.2),                                      # E in, second kit (Mixamo Run To Flip): the run up, then a foot planted high on the enemy
  'backflip': dict(take='run-to-flip', plan=[(0, 14), (.04, 18), (.26, 34), (.32, 39.5), (.46, 44), (.62, 47)], hit=.32, air=.83),   # E out, the rest of the same take: pushes off, flips backward, lands in a crouch
  'ride': dict(take='motorcycle', plan=[(0, 1), (1.6, 20)]),                                                             # sitting on the bike, holding the bars
}
EVENTS = {n: m['hit'] for n, m in MOVES.items() if 'hit' in m}
CLIPS = {n: {'from': n, **({'loop': .3} if n in ('ride', 'sneak') else {})} for n in MOVES}
SWAP = lambda b: b[:-1] + {'L': 'R', 'R': 'L'}[b[-1]] if b[-1] in 'LR' else b

def read(name, sc, mirror):
  """every picture of a take: how each bone turned from its rest, in the world, and where each joint is"""
  old, acts, fps = set(bpy.data.objects), set(bpy.data.actions), (sc.render.fps, sc.render.fps_base)
  bpy.ops.wm.fbx_import(filepath=os.path.join(RAW, name + '.fbx')); sc.render.fps, sc.render.fps_base = fps   # the import sets the scene to 30 a second, Ike's own moves are 24
  new = [o for o in bpy.data.objects if o not in old]; src = next(o for o in new if o.type == 'ARMATURE'); s, e = [round(x) for x in src.animation_data.action.frame_range]
  short = {b.name.split(':')[-1]: b.name for b in src.data.bones}; mix = 'Hips' in short; MAP = {short[k]: v for k, v in (MIXAMO if mix else SMPL).items()}   # SMPL-H or Mixamo bones
  W = src.matrix_world; U = lambda m: m.to_3x3().normalized(); rest = {n: U(W @ src.data.bones[n].matrix_local) for n in MAP}; at = {MAP[n]: W @ src.data.bones[n].head_local for n in MAP}; frames = []
  for f in range(s, e + 1):
    sc.frame_set(f); frames.append(({MAP[n]: U(W @ src.pose.bones[n].matrix) @ rest[n].transposed() for n in MAP}, {MAP[n]: W @ src.pose.bones[n].head for n in MAP}))
  for o in new: bpy.data.objects.remove(o, do_unlink=True)
  for a in [a for a in bpy.data.actions if a not in acts]: bpy.data.actions.remove(a)
  if mirror:   # a mirror through the plane between his legs: left becomes right
    x = (at['legL'] - at['legR']); x.z = 0; x.normalize(); M = Matrix.Identity(3) - 2 * Matrix([[x[i] * x[j] for j in range(3)] for i in range(3)])
    at = {b: M @ at[SWAP(b)] for b in at}; frames = [({b: M @ D[SWAP(b)] @ M for b in D}, {b: M @ P[SWAP(b)] for b in P}) for D, P in frames]
  return at, frames, 0 if mix else FLOOR

def clips(rig, sc, fps, own):
  """own: his clips so far (for the fist). Gives more clips in the same form: {'fps', 'poses': [({bone: turn in the rig}, hips in the rig)]}"""
  A = rig.matrix_world.to_3x3().normalized(); Ai = rig.matrix_world.inverted().to_3x3(); J = {b.name: rig.matrix_world @ b.head_local for b in rig.data.bones}
  R = {b.name: b.matrix_local.to_3x3().normalized() for b in rig.data.bones}; up = Vector((0, 0, 1)); toe = min(J['toeL'].z, J['toeR'].z)
  fist = own['slash']['poses'][0][0]; fingers = [b for b in rig.data.bones if 'Hand' in b.name]   # parents come first
  flat = lambda v: Vector((v.x, v.y, 0)).normalized(); ahead = lambda l, r: (l - r).cross(up).normalized(); done = {}
  for n, m in MOVES.items():
    at, frames, floor = read(m['take'], sc, m.get('mirror')); plan = m['plan']; Y = ahead(at['legL'], at['legR']).rotation_difference(ahead(J['legL'], J['legR'])).to_matrix()   # the take turned to face where he faces
    fix = {b: (A.transposed() @ (J[c] - J[b])).rotation_difference(A.transposed() @ Y @ (at[c] - at[b])).to_matrix() for b, c in NEXT.items()}; fix.update({b: fix[c] for b, c in SAME.items()})
    stand = at['hips'].z - min(at['toeL'].z, at['toeR'].z); k = (J['hips'].z - toe) / stand   # how much shorter his legs are than the take's
    turn = Matrix.Identity(3)
    if 'aim' in m:   # the whole move turned so the hand reaches straight ahead at that picture
      f, s = m['aim']; P = frames[f - 1][1]; turn = A.transposed() @ flat(Y @ (P['hand' + s] - P['arm' + s])).rotation_difference(ahead(J['legL'], J['legR'])).to_matrix() @ A
    poses = []
    for i in range(round(plan[-1][0] * fps) + 1):
      t = i / fps; p = next(((a, x, b, y) for (a, x), (b, y) in zip(plan, plan[1:]) if t <= b), (plan[-2][0], plan[-2][1], plan[-1][0], plan[-1][1]))
      f = min(max(p[1] + (p[3] - p[1]) * (t - p[0]) / (p[2] - p[0]) - 1, 0), len(frames) - 1.001); a = int(f); u = f - a; F0, F1 = frames[a], frames[a + 1]; Q = {}
      for b in fix:
        D = F0[0][b].to_quaternion().slerp(F1[0][b].to_quaternion(), u).to_matrix(); Q[b] = (turn @ A.transposed() @ Y @ D @ Y.transposed() @ A @ fix[b] @ R[b]).to_quaternion()
      if m.get('wrist'): Q['handL'] = (Q['foreL'].to_matrix() @ R['foreL'].transposed() @ R['handL']).to_quaternion()   # wrist kept straight, so the switchblade points along the arm
      for b in fingers:
        if b.name in fist and b.parent.name in Q: Q[b.name] = (Q[b.parent.name].to_matrix() @ fist[b.parent.name].to_matrix().transposed() @ fist[b.name].to_matrix()).to_quaternion()
      drop = (F0[1]['hips'].z * (1 - u) + F1[1]['hips'].z * u - stand - floor) * k; drop -= math.sin(math.pi * min(t / m['hit'], 1)) * m['air'] * (J['hips'].z - toe) if 'air' in m else 0; poses.append((Q, rig.data.bones['hips'].head_local + Ai @ Vector((0, 0, drop))))   # only up and down
    done[n] = {'fps': fps, 'poses': poses}; print('take', n, m['take'], len(frames), 'pictures ->', len(poses), 'frames')
  return done
