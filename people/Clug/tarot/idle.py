"""The tarot champion's idle: the legs and hips of Mixamo's Hanging Idle, so she floats, with arms and head posed here.

  blender -b --factory-startup --python people/Clug/tarot/idle.py -- <tarot_rigged.fbx> <Hanging Idle.fbx> <Idle2.fbx> <file.blend to save> [only these, with + between]

Makes one clip for each line in ARMS and stands them next to each other. An arm can also come from a recorded clip:
'idle' is the one in tarot_rigged.fbx, 'idle2' is a ready stance. 'mirror' in front gives her left arm what the right one does there.
Directions are [to her left, back, up]. up: shoulder to elbow, fore: elbow to wrist, hand: where the fingers point, palm: where the palm looks.
"""
import bpy, math, os, sys
from mathutils import Vector as V, Matrix, Quaternion

args = sys.argv[sys.argv.index('--') + 1:]; rigged, hanging, second, out = [os.path.abspath(p) for p in args[:4]]
ARMS = {
    'calm': {'Left': 'idle', 'Right': 'idle'},
    'one card': {   # her right hand holds a card in the air, the left one hangs loose
        'Right': dict(up=(-.42, -.12, -.90), fore=(-.38, -.84, .38), hand=(-.38, -.90, .16), palm=(.1, -.1, 1)),
        'Left': dict(up=(.42, .04, -.90), fore=(.26, -.34, -.90), hand=(.22, -.30, -.92), palm=(-1, 0, -.1))},
    'both hands': { # cards turn between her two hands, like a crystal ball
        'Right': dict(up=(-.50, -.16, -.85), fore=(.16, -.94, .24), hand=(.10, -.98, .18), palm=(.75, 0, .65)),
        'Left': dict(up=(.50, -.16, -.85), fore=(-.16, -.94, .24), hand=(-.10, -.98, .18), palm=(-.75, 0, .65))},
    'open arms': {  # hands out to the sides, palms up, cards float over both
        'Right': dict(up=(-.62, -.06, -.78), fore=(-.72, -.52, .40), hand=(-.80, -.58, .10), palm=(.1, -.1, 1)),
        'Left': dict(up=(.62, -.06, -.78), fore=(.72, -.52, .40), hand=(.80, -.58, .10), palm=(-.1, -.1, 1))},
}
ARMS['ready'] = {'Left': 'idle2', 'Right': 'idle2'}
ARMS['low arms'] = {'Left': 'mirror idle2', 'Right': 'idle2'}   # Clug's pick: both arms low and out to the sides
LATE = 2                            # how many keys a mirrored arm runs behind the other one
ARMS['one card, ready'] = {'Right': ARMS['one card']['Right'], 'Left': 'idle2'}
if len(args) > 4: ARMS = {n: ARMS[n] for n in args[4].split('+')}
TWIST = .65                         # how much of the hand's turn the forearm and its sleeve take over, so the wrist is not wrung out
SWAY, BOB, STEP = 4, .018, 5        # degrees the arms drift, how far she goes up and down, frames between keys
UP = 15   # how far she lifts her face, in degrees. The game looks down on her, so lower hides it
LEGS = ('UpLeg', 'Leg', 'Foot', 'Toe')

bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.fbx(filepath=rigged); sc = bpy.context.scene; sc.render.fps = 30
rig = next(o for o in bpy.data.objects if o.type == 'ARMATURE'); body = next(o for o in bpy.data.objects if o.type == 'MESH'); idle = rig.animation_data.action
def clip(path):
    before = set(bpy.data.objects); bpy.ops.import_scene.fbx(filepath=path); extra = [o for o in bpy.data.objects if o not in before]
    act = next(o for o in extra if o.type == 'ARMATURE').animation_data.action
    for o in extra: bpy.data.objects.remove(o, do_unlink=True)
    return act
hang, stance = clip(hanging), clip(second); end = int(hang.frame_range[1]); loop = end - 1; sc.render.fps = 30
B = lambda n: rig.pose.bones['mixamorig:' + n]
def use(act): ad = rig.animation_data; ad.action = act; ad.action_slot = act.slots[0]
def read(act, frames):
    use(act); all_ = []
    for f in frames: sc.frame_set(int(f), subframe=f % 1); all_.append({b.name: b.matrix_basis.copy() for b in rig.pose.bones})
    return all_
keys = list(range(1, end + 1, STEP)); there = [1 + (1 - math.cos(2 * math.pi * (f - 1) / loop)) / 2 * loop / 2 for f in keys]; n2 = stance.frame_range[1] - 1
low = read(hang, keys); taken = {'idle': read(idle, there), 'idle2': read(stance, [1 + (f - 1) / loop * 2 * n2 % n2 for f in keys])}   # idle is long, so it goes there and back
W = rig.matrix_world.to_quaternion(); rest = {b.name: W @ b.bone.matrix_local.to_quaternion() for b in rig.pose.bones}
place = {b.name: rig.matrix_world @ b.bone.head_local for b in rig.pose.bones}
def aim(n, q):                     # turn a bone to q in the world, its place stays
    b = B(n); m = b.matrix.copy(); r = (W.inverted() @ q).to_matrix().to_4x4(); r.translation = m.translation; b.matrix = r @ Matrix.Diagonal((*m.to_scale(), 1)); bpy.context.view_layer.update()
def frame(a, b): a = V(a).normalized(); b = V(b); b = (b - a * b.dot(a)).normalized(); return Matrix((a, b, a.cross(b))).transposed()
made = {}
for name, arms in ARMS.items():
    act = bpy.data.actions.new('idle ' + name); rig.animation_data.action = act; last = {}
    for i, f in enumerate(range(1, end + 1, STEP)):
        t = 2 * math.pi * (f - 1) / loop
        for b in rig.pose.bones:
            n = b.name.split(':')[-1]; legs = n == 'Hips' or any(n.endswith(x) or x + 'Base' in n or x + '_' in n for x in LEGS)
            b.rotation_mode = 'QUATERNION'; b.matrix_basis = low[i][b.name] if legs or n.startswith('Spine') else Matrix()
        bpy.context.view_layer.update(); hips = B('Hips'); m = hips.matrix.copy(); m.translation += rig.matrix_world.to_3x3().inverted() @ V((0, 0, BOB * math.sin(t))); hips.matrix = m; bpy.context.view_layer.update()
        for side, a in arms.items():
            if isinstance(a, str) and a.startswith('mirror'):
                j = (i - LATE) % (len(keys) - 1); now = lambda n: W @ B(n).matrix.to_quaternion() @ rest['mixamorig:' + n].inverted()
                parts_ = [b.name.split(':')[-1][5:] for b in rig.pose.bones if 'Right' in b.name and any(x in b.name for x in ('Shoulder', 'Arm', 'Hand'))]
                for n in parts_: B('Right' + n).matrix_basis = taken[a.split()[1]][j]['mixamorig:Right' + n]
                bpy.context.view_layer.update(); chest = now('Spine2'); turns = [(n, chest.inverted() @ now('Right' + n)) for n in parts_]
                for n, q in turns: aim('Left' + n, chest @ Quaternion((q.w, q.x, -q.y, -q.z)) @ rest['mixamorig:Left' + n])
                continue
            if isinstance(a, str):
                for b in rig.pose.bones:
                    if side in b.name and any(x in b.name for x in ('Shoulder', 'Arm', 'Hand')): b.matrix_basis = taken[a][i][b.name]
                bpy.context.view_layer.update(); continue
            s = 1 if side == 'Left' else -1; late = 0 if side == 'Left' else .9; N = lambda x: f'mixamorig:{side}{x}'
            was = frame(place[N('HandIndex1')] - place[N('Hand')], (-s * .9, 0, -.4)); to = Matrix.Rotation(math.radians(SWAY * 2 * math.sin(t - late - 1)), 3, 'X') @ frame(a['hand'], a['palm'])
            turn = (to @ was.transposed()).to_quaternion()
            for bone, child, way in (('Arm', 'ForeArm', 'up'), ('ForeArm', 'Hand', 'fore')):
                k = SWAY * (1 if way == 'up' else 1.6) * math.sin(t - late - (.5 if way == 'fore' else 0)); d = Matrix.Rotation(math.radians(k), 3, 'X') @ V(a[way]).normalized()
                was = (place[N(child)] - place[N(bone)]).normalized(); q = was.rotation_difference(d)
                if way == 'fore': q = q.slerp((turn @ was).rotation_difference(d) @ turn, TWIST)
                aim(side + bone, q @ rest[N(bone)])
            aim(side + 'Hand', turn @ rest[N('Hand')])
        look = Quaternion((0, 0, 1), math.radians(5 * math.sin(t))) @ Quaternion((1, 0, 0), math.radians(-UP + 2 * math.sin(t + 1)))
        aim('Neck', Quaternion().slerp(look, .5) @ rest['mixamorig:Neck']); aim('Head', look @ rest['mixamorig:Head'])
        for b in rig.pose.bones:
            if i: q = b.rotation_quaternion.copy(); q.make_compatible(last[b.name]); b.rotation_quaternion = q   # the short way round
            last[b.name] = b.rotation_quaternion.copy(); b.keyframe_insert('rotation_quaternion', frame=f)
            if b.name.endswith('Hips'): b.keyframe_insert('location', frame=f)
    made[name] = act
if len(made) == 1:                  # a file for npm run prep, model and move in one
    ad = rig.animation_data; ad.action = made[name]; ad.action_slot = made[name].slots[0]; sc.frame_start, sc.frame_end = 1, end
    for a in list(bpy.data.actions):
        if a != made[name]: bpy.data.actions.remove(a)
    bpy.ops.object.select_all(action='DESELECT'); rig.select_set(True); body.select_set(True)
    bpy.ops.export_scene.fbx(filepath=os.path.join(os.path.dirname(out), 'idle.fbx'), use_selection=True, path_mode='COPY', embed_textures=True, add_leaf_bones=False, bake_anim_use_nla_strips=False, bake_anim_use_all_actions=True, bake_anim_simplify_factor=0)
x0 = rig.location.x; first = True; n = 0
for name, act in made.items():
    if n: 
        r = rig.copy(); r.data = rig.data; r.animation_data_clear(); sc.collection.objects.link(r); m = body.copy(); sc.collection.objects.link(m); m.parent = r; m.modifiers[0].object = r
    else: r = rig
    r.location.x = x0 + (n - (len(made) - 1) / 2) * 1.5; ad = r.animation_data_create(); ad.action = act; ad.action_slot = act.slots[0]; act.use_fake_user = True; r.name = name; n += 1
sc.frame_start, sc.frame_end = 1, loop; sc.frame_set(1)
bpy.ops.file.pack_all(); bpy.ops.wm.save_as_mainfile(filepath=out); print('IDLES', list(made), loop, 'frames')
