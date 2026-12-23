"""The tarot champion's idle: the legs and hips of Mixamo's Hanging Idle, so she floats, with arms and head posed here.

  blender -b --factory-startup --python people/Clug/tarot/idle.py -- <tarot_rigged.fbx> <Hanging Idle.fbx> <file.blend to save>

Makes one clip for each line in ARMS and stands them next to each other. calm takes its arms from the idle that is in tarot_rigged.fbx.
Directions are [to her left, back, up]. up: shoulder to elbow, fore: elbow to wrist, hand: where the fingers point, palm: where the palm looks.
"""
import bpy, math, os, sys
from mathutils import Vector as V, Matrix, Quaternion

rigged, hanging, out = [os.path.abspath(p) for p in sys.argv[sys.argv.index('--') + 1:]]
ARMS = {
    'calm': None,
    'one card': {   # her right hand holds a card in the air, the left one hangs loose
        'Right': dict(up=(-.42, -.12, -.90), fore=(-.30, -.72, .62), hand=(-.35, -.90, .15), palm=(.1, -.1, 1)),
        'Left': dict(up=(.42, .04, -.90), fore=(.26, -.34, -.90), hand=(.22, -.30, -.92), palm=(-1, 0, -.1))},
    'both hands': { # cards turn between her two hands, like a crystal ball
        'Right': dict(up=(-.50, -.16, -.85), fore=(.16, -.94, .24), hand=(.10, -.98, .18), palm=(.75, 0, .65)),
        'Left': dict(up=(.50, -.16, -.85), fore=(-.16, -.94, .24), hand=(-.10, -.98, .18), palm=(-.75, 0, .65))},
    'open arms': {  # hands out to the sides, palms up, cards float over both
        'Right': dict(up=(-.62, -.06, -.78), fore=(-.72, -.52, .40), hand=(-.80, -.58, .10), palm=(.1, -.1, 1)),
        'Left': dict(up=(.62, -.06, -.78), fore=(.72, -.52, .40), hand=(.80, -.58, .10), palm=(-.1, -.1, 1))},
}
SWAY, BOB, STEP = 4, .018, 5        # degrees the arms drift, how far she goes up and down, frames between keys
LEGS = ('UpLeg', 'Leg', 'Foot', 'Toe')

bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.fbx(filepath=rigged); sc = bpy.context.scene; sc.render.fps = 30
rig = next(o for o in bpy.data.objects if o.type == 'ARMATURE'); body = next(o for o in bpy.data.objects if o.type == 'MESH'); idle = rig.animation_data.action
before = set(bpy.data.objects); bpy.ops.import_scene.fbx(filepath=hanging); extra = [o for o in bpy.data.objects if o not in before]
hang = next(o for o in extra if o.type == 'ARMATURE').animation_data.action; end = int(hang.frame_range[1]); loop = end - 1
for o in extra: bpy.data.objects.remove(o, do_unlink=True)
B = lambda n: rig.pose.bones['mixamorig:' + n]
def use(act): ad = rig.animation_data; ad.action = act; ad.action_slot = act.slots[0]
def read(act):
    use(act); all_ = []
    for f in range(1, end + 1, STEP): sc.frame_set(f); all_.append({b.name: b.matrix_basis.copy() for b in rig.pose.bones})
    return all_
low, high = read(hang), read(idle); W = rig.matrix_world.to_quaternion(); rest = {b.name: W @ b.bone.matrix_local.to_quaternion() for b in rig.pose.bones}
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
        if arms:
            for side, a in arms.items():
                s = 1 if side == 'Left' else -1; late = 0 if side == 'Left' else .9
                for part, bone, child, way in (('Arm', 'Arm', 'ForeArm', 'up'), ('ForeArm', 'ForeArm', 'Hand', 'fore')):
                    k = SWAY * (1 if way == 'up' else 1.6) * math.sin(t - late - (.5 if way == 'fore' else 0)); d = Matrix.Rotation(math.radians(k), 3, 'X') @ V(a[way]).normalized()
                    was = (place['mixamorig:' + side + child] - place['mixamorig:' + side + bone]).normalized()
                    aim(side + bone, was.rotation_difference(d) @ rest['mixamorig:' + side + bone])
                was = frame(place[f'mixamorig:{side}HandIndex1'] - place[f'mixamorig:{side}Hand'], (-s * .9, 0, -.4)); to = Matrix.Rotation(math.radians(SWAY * 2 * math.sin(t - late - 1)), 3, 'X') @ frame(a['hand'], a['palm'])
                aim(side + 'Hand', (to @ was.transposed()).to_quaternion() @ rest[f'mixamorig:{side}Hand'])
        else:                       # the arms of the other idle. Its clip is longer, so it goes there and back
            j = round((1 - math.cos(t)) / 2 * (len(high) // 2))
            for b in rig.pose.bones:
                if any(x in b.name for x in ('Shoulder', 'Arm', 'Hand')): b.matrix_basis = high[j][b.name]
            bpy.context.view_layer.update()
        look = Quaternion((0, 0, 1), math.radians(5 * math.sin(t))) @ Quaternion((1, 0, 0), math.radians(-7 + 2 * math.sin(t + 1)))
        aim('Neck', Quaternion().slerp(look, .5) @ rest['mixamorig:Neck']); aim('Head', look @ rest['mixamorig:Head'])
        for b in rig.pose.bones:
            if i: q = b.rotation_quaternion.copy(); q.make_compatible(last[b.name]); b.rotation_quaternion = q   # the short way round
            last[b.name] = b.rotation_quaternion.copy(); b.keyframe_insert('rotation_quaternion', frame=f)
            if b.name.endswith('Hips'): b.keyframe_insert('location', frame=f)
    made[name] = act
for o in (rig, body): o.hide_render = False
x0 = rig.location.x; first = True; n = 0
for name, act in made.items():
    if n: 
        r = rig.copy(); r.data = rig.data; r.animation_data_clear(); sc.collection.objects.link(r); m = body.copy(); sc.collection.objects.link(m); m.parent = r; m.modifiers[0].object = r
    else: r = rig
    r.location.x = x0 + (n - 1.5) * 1.5; ad = r.animation_data_create(); ad.action = act; ad.action_slot = act.slots[0]; act.use_fake_user = True; r.name = name; n += 1
sc.frame_start, sc.frame_end = 1, loop; sc.frame_set(1)
bpy.ops.file.pack_all(); bpy.ops.wm.save_as_mainfile(filepath=out); print('IDLES', list(made), loop, 'frames')
