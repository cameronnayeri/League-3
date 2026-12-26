"""Puts the real tarot champion on the skeleton Mixamo made for her plain body (rigbody.py).
The plain body has the same corners in the same places, so arms, legs and face take over what Mixamo gave them. The hair follows only her head,
the vest and what is under it only her back, and the skirt only her hips until it gets bones of its own.

  blender -b --factory-startup --python people/Clug/tarot/skin.py -- <Idle.fbx from Mixamo, With Skin> <tarot.glb> <tarot_rigged.fbx to save>
"""
import bpy, math, os, sys
import numpy as np
from mathutils import Vector, kdtree

idle, model, out = [os.path.abspath(p) for p in sys.argv[sys.argv.index('--') + 1:]]
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.fbx(filepath=idle)
rig = next(o for o in bpy.data.objects if o.type == 'ARMATURE'); plain = next(o for o in bpy.data.objects if o.type == 'MESH')
rig.data.pose_position = 'REST'; bpy.context.view_layer.update()
seen = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=model)
new = [o for o in bpy.data.objects if o not in seen]; body = next(o for o in new if o.type == 'MESH')

# what Mixamo gave each corner of the plain body
names = {g.index: g.name for g in plain.vertex_groups}; short = lambda n: n.split(':')[-1]; full = {short(b.name): b.name for b in rig.data.bones}
given = [{short(names[g.group]): g.weight for g in v.groups if g.weight > 1e-4} for v in plain.data.vertices]
where = [plain.matrix_world @ v.co for v in plain.data.vertices]; tree = kdtree.KDTree(len(where))
for i, p in enumerate(where): tree.insert(p, i)
tree.balance()

# the real one: its corners, joined where the picture's seams split them, and the color of the faces round each
W = body.matrix_world; me = body.data; at = [W @ v.co for v in me.vertices]; key = lambda p: (round(p.x, 3), round(p.y, 3), round(p.z, 3)); spot = [key(p) for p in at]
img = next(n.image for n in me.materials[0].node_tree.nodes if n.type == 'TEX_IMAGE');  # not just any picture, Mixamo's file has an old copy of it
w, h = img.size; plainly = bpy.data.images.load(os.path.join(os.path.dirname(model), 'kinds.png')); px = np.array(plainly.pixels[:], np.float32).reshape(h, w, 4); uv = me.uv_layers.active.data
up = {}
def find(k):
    while up.setdefault(k, k) != k: k = up[k]
    return k
kinds = {}
for f in me.polygons:
    u = sum((uv[l].uv for l in f.loop_indices), Vector((0, 0))) / len(f.loop_indices); r, g, b = px[int(u.y % 1 * h) % h, int(u.x % 1 * w) % w, :3]
    kind = 'purple' if b > g * 1.35 and b > r else 'skin' if r > .3 and r - b > .25 * r else 'white' if min(r, g, b) > .55 else 'dark'
    for v in f.vertices: kinds.setdefault(spot[v], []).append(kind); up[find(spot[v])] = find(spot[f.vertices[0]])
size = {}
for k in list(up): size[find(k)] = size.get(find(k), 0) + 1
top = find(max(spot, key=lambda k: k[2]))   # head, arms and body are one piece
foot = {find(k) for k in up if k[2] < .05}
spine = [(n, (rig.matrix_world @ rig.data.bones[full[n]].head_local).z) for n in ('Hips', 'Spine', 'Spine1', 'Spine2')]
def back(z):                                 # which part of her back is at this height
    i = max([q for q in range(4) if spine[q][1] <= z] or [0]); j = min(3, i + 1)
    t = 0 if i == j else max(0, min(1, (z - spine[i][1]) / (spine[j][1] - spine[i][1]))); return {spine[i][0]: 1 - t, spine[j][0]: t} if i != j else {spine[i][0]: 1}
def blend(a, b, t): return {n: a.get(n, 0) * (1 - t) + b.get(n, 0) * t for n in {*a, *b}}
ramp = lambda v, a, b: max(0, min(1, (v - a) / (b - a)))

done, count = {}, {}
for k in kinds:
    p = Vector(k); piece = find(k); ks = kinds[k]; near, i, d = tree.find(p)
    if piece not in foot and piece != top: ws, name = {'Hips': 1}, 'skirt'
    else:
        ws, name = dict(given[i]), 'body'
        if d > .004:                          # not on the plain body, so mostly hair: take the mean of what is near
            ws = {}; ns = tree.find_n(p, 4); all_ = sum(1 / (q[2] + .005) for q in ns)
            for _, n, e in ns: ws = {b: ws.get(b, 0) + given[n].get(b, 0) / (e + .005) / all_ for b in {*ws, *given[n]}}
        if piece == top:
            hair = sum(x == 'dark' for x in ks) / len(ks)
            if p.z > 1.6 or (p.z > 1.40 and hair > .99) or (p.z > 1.45 and hair > .5): ws, name = {'Head': 1}, 'hair'
            elif p.z < 1.08 and abs(p.x) < .3 and sum(x for n, x in ws.items() if 'Arm' in n or 'Hand' in n) < .4: ws, name = back(p.z), 'hips'   # not the legs, or a gap opens above the skirt
            elif p.z > 1.08 and abs(p.x) < .2:
                cloth = 1 if 'purple' in ks else 1 - ramp(abs(p.x), .10, .15)   # the vest, and her chest under it
                if p.z > 1.47: cloth *= .5
                if cloth: ws, name = blend(ws, back(p.z), cloth), 'vest'
    side = 'Left' if p.x > 0 else 'Right'
    if name == 'body' and piece == top and ks.count('white') > len(ks) / 2 and abs(p.x) > .3:   # the cuff goes with the arm, not with the hand or the thumb
        held = [n for n in ws if 'Hand' in n]; ws[side + 'ForeArm'] = ws.get(side + 'ForeArm', 0) + sum(ws.pop(n) for n in held)
    s = sum(ws.values()); done[k] = {b: x / s for b, x in ws.items() if x / s > .004}; count[name] = count.get(name, 0) + 1
print('SKIN', count)

# the edge of each cuff is six corners, some of them far out and some held by the thumb, so it looked like a board on a raised arm.
# Now they stand evenly round the wrist and go with the arm
RIM, NECK, WIDE, FAR = ((.435, -.006, 1.006), (.506, -.193, 1.054), (.529, .018, 1.053), (.596, -.049, 1.085), (.416, -.111, .995), (.436, -.178, 1.007)), Vector((.509, -.086, 1.088)), .092, .045
for s, arm in ((1, 'Left'), (-1, 'Right')):
    a, e = [rig.matrix_world @ rig.data.bones[full[arm + n]].head_local for n in ('ForeArm', 'Hand')]; x = (e - a).normalized(); u = x.cross(Vector((0, 1, 0))).normalized(); w = x.cross(u); c = Vector((s * NECK.x, NECK.y, NECK.z))
    ks = [min(done, key=lambda k: (Vector(k) - Vector((s * q[0], q[1], q[2]))).length) for q in RIM]; assert len(set(ks)) == 6 and all((Vector(k) - Vector((s * q[0], q[1], q[2]))).length < .012 for k, q in zip(ks, RIM)), (arm, ks)
    turn = sorted((math.atan2((Vector(k) - c).dot(w), (Vector(k) - c).dot(u)), k) for k in ks); first = sum(t - i * math.tau / 6 for i, (t, k) in enumerate(turn)) / 6
    moved = 0; new_at = {k: c + x * FAR + (u * math.cos(first + i * math.tau / 6) + w * math.sin(first + i * math.tau / 6)) * WIDE for i, (t, k) in enumerate(turn)}
    for k in done:
        if min((Vector(q) - Vector(k)).length for q in ks) < .004: done[k] = {arm + 'ForeArm': 1}
    for v in me.vertices:
        near = min(new_at, key=lambda k: (Vector(k) - at[v.index]).length)
        if (Vector(near) - at[v.index]).length < .004: v.co = W.inverted() @ new_at[near]; moved += 1   # not by its rounded place, the copies at a seam differ a little
    print('CUFF', arm, moved)

# her head was the smallest of all champions, so it grows from the top of her neck
HEAD = float(os.environ.get('HEAD', 1.3))
neck = rig.matrix_world @ rig.data.bones[full['Head']].head_local
tall = max((W @ v.co).z for v in me.vertices)
for v in me.vertices:
    p = W @ v.co; v.co = W.inverted() @ (p + (p - neck) * (HEAD - 1) * done[spot[v.index]].get('Head', 0))

# her hair is pulled in toward her skull, picked by Clug. HAIR is how much of what sticks out beyond the skull stays (1 is all of it).
# Her face stays as it is, and close to it the hair moves less. Sizes are in the game's units, seen from the top of her neck
HAIR = float(os.environ.get('HAIR', .7)); unit = 190 / tall; held = np.array([done[s].get('Head', 0) for s in spot])
P = np.array([(W @ v.co - neck) * unit for v in me.vertices]); skull, wide = np.array([.2, 3.5, 15]), np.array([16.5, 19, 19])
across, high = img.size; drawn = np.array(img.pixels[:], np.float32).reshape(high, across, 4); face = set()
for f in me.polygons:
    u = sum((uv[l].uv for l in f.loop_indices), Vector((0, 0))) / len(f.loop_indices); r, g, b = drawn[int(u.y % 1 * high) % high, int(u.x % 1 * across) % across, :3]; vs = list(f.vertices); c = P[vs].mean(0)
    if r > .25 and r - b > .25 * r and r - g > .2 * r and held[vs].min() > .5 and abs(c[0]) < 20 and c[1] < 6.5 and c[2] < 31: face.update(vs)
F = P[sorted(face)]; far = np.array([np.sqrt(((F - p) ** 2).sum(1)).min() for p in P]); free = np.clip((far - 1) / 9, 0, 1) * np.clip(held * 2 - 1, 0, 1)
r = np.sqrt((((P - skull) / wide) ** 2).sum(1)); r = np.maximum(r, 1); P = skull + (P - skull) * (1 + ((1 + (r - 1) * HAIR) / r - 1) * free)[:, None]
for v, p in zip(me.vertices, P):
    if free[v.index] > 0: v.co = W.inverted() @ (neck + Vector(p) / unit)
print('HAIR', HAIR, 'face corners', len(face), 'moved', int((free > 0).sum()))
print('HEIGHT for npm run prep, --height keeps her body the same size:', round(190 * max((W @ v.co).z for v in me.vertices) / tall, 1))

world = W.copy(); body.parent = None; body.matrix_world = world
bpy.ops.object.select_all(action='DESELECT'); body.select_set(True); bpy.context.view_layer.objects.active = body
body.data.transform(rig.matrix_world.inverted() @ world); body.matrix_world = rig.matrix_world.copy()
groups = {n: body.vertex_groups.new(name=full[n]) for n in full}
for v in me.vertices:
    ws = done[spot[v.index]]; s = sum(ws.values())
    for n, x in ws.items(): groups[n].add([v.index], x / s, 'REPLACE')
bpy.data.objects.remove(plain, do_unlink=True)
for o in new:
    if o != body: bpy.data.objects.remove(o, do_unlink=True)
body.name = 'tarot'; body.parent = rig; body.matrix_parent_inverse = rig.matrix_world.inverted(); body.modifiers.new('rig', 'ARMATURE').object = rig
nt = me.materials[0].node_tree; nt.nodes.clear(); tex = nt.nodes.new('ShaderNodeTexImage'); tex.image = img
shade = nt.nodes.new('ShaderNodeBsdfPrincipled'); end = nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(tex.outputs['Color'], shade.inputs['Base Color']); nt.links.new(shade.outputs['BSDF'], end.inputs['Surface'])
rig.data.pose_position = 'POSE'; bpy.context.view_layer.update()
act = next(iter(bpy.data.actions)); ad = rig.animation_data_create(); ad.action = act; ad.action_slot = ad.action_slot or act.slots[0]
sc = bpy.context.scene; sc.frame_start, sc.frame_end = [int(x) for x in act.frame_range]; print('CLIP', act.name, sc.frame_end, 'frames')
bpy.ops.export_scene.fbx(filepath=out, path_mode='COPY', embed_textures=True, add_leaf_bones=False, bake_anim_use_nla_strips=False, bake_anim_use_all_actions=True, bake_anim_simplify_factor=0)
bpy.ops.wm.save_as_mainfile(filepath=os.path.splitext(out)[0] + '.blend')
print('SAVED', out)
