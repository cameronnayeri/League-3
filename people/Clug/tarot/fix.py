"""The tarot champion's model from Rodin, repaired and made ready for Mixamo.

  blender -b --factory-startup --python people/Clug/tarot/fix.py -- <base_basic_shaded.glb> <folder to save in>

- Skirt: clean white, gold hem and purple lining, without the black scratches Rodin painted. The fold in the front lies flat.
- Legs: one skin color, they were black where the skirt covered them.
- Hands: the bump at the end of one finger is gone, and every finger has a dark nail.
- Skin: warm brown as in the drawing, it had turned gray.
- Face: clean skin, nose, mouth, and the gold sun, star, moon and lip line are painted again, the eyes and brows are Rodin's.

Saves tarot.glb (to look at), tarot.png (the picture) and tarot_mixamo.fbx (upload this one). All places are measured on this one model.
"""
import bpy, mathutils, sys, os, math
import numpy as np

src, out = [os.path.abspath(p) for p in sys.argv[sys.argv.index('--') + 1:]]
os.makedirs(out, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=src)
body = max((o for o in bpy.data.objects if o.type == 'MESH'), key=lambda o: len(o.data.vertices))
world = body.matrix_world.copy(); body.parent = None; body.matrix_world = world
for o in list(bpy.data.objects):
    if o != body: bpy.data.objects.remove(o, do_unlink=True)
bpy.context.view_layer.objects.active = body; body.select_set(True)
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
me = body.data

# ---- shape ----
def move(old, new):
    hit = [v for v in me.vertices if (v.co - mathutils.Vector(old)).length < .004]
    assert hit, ('the model is not as measured', old)
    for v in hit: v.co = new
for s in (1, -1):  # the bump becomes the tip of its finger
    move((s * .674, -.107, .862), (s * .653, -.107, .850))
    move((s * .678, -.107, .874), (s * .659, -.107, .860))

for a, b, to in (((-.046, -.288, .432), (-.065, -.275, .418), (-.056, -.279, .425)), ((.004, -.260, .528), (-.002, -.256, .523), (.001, -.258, .525))):
    move(a, to); move(b, to)  # the two sides of the open fold meet

# ---- which part each face is ----
F = len(me.polygons); cen = np.array([p.center[:] for p in me.polygons]); nor = np.array([p.normal[:] for p in me.polygons])
up = list(range(len(me.vertices)))
def root(i):
    while up[i] != i: up[i] = up[up[i]]; i = up[i]
    return i
for p in me.polygons:
    for v in p.vertices[1:]: up[root(v)] = root(p.vertices[0])
isle = np.array([root(p.vertices[0]) for p in me.polygons])
legs = np.zeros(F, bool)
for k in set(isle):
    m = isle == k; c = cen[m]
    if m.sum() > 60 and c[:, 2].max() < .9 and c[:, 2].min() > .17 and abs(c[:, 0]).max() < .23 and c[:, 1].max() < .03: legs |= m
side = np.abs(cen[:, 0]) > .42
big = max(set(isle), key=lambda k: ((isle == k) & (cen[:, 2] < 1.1)).sum())
low = (cen[:, 2] > .172) & (cen[:, 2] < .885) & ~legs & ~side
outward = nor[:, 0] * cen[:, 0] + nor[:, 1] * (cen[:, 1] + .03) > 0
hands = side & (cen[:, 2] < 1.03)
print('FACES legs', legs.sum(), 'skirt', low.sum(), 'outside', (low & outward).sum())

# ---- where each dot of the picture is on her ----
img = next(i for i in bpy.data.images if i.size[0] > 0); W, H = img.size
px = np.array(img.pixels[:], dtype=np.float32).reshape(H, W, 4); old = px[..., :3].copy()
own = np.full((H, W), -1, np.int32); pos = np.zeros((H, W, 3), np.float32)
uv = me.uv_layers.active.data; tris = []
me.calc_loop_triangles()
for t in me.loop_triangles:
    tris.append((t.polygon_index, np.array([uv[l].uv[:] for l in t.loops]) * (W, H) - .5, np.array([me.vertices[v].co[:] for v in t.vertices])))
for slack in (0, 3):  # first the faces themselves, then a few dots past their edges
    for fi, q, P in tris:
        x0, y0 = np.floor(q.min(0) - slack).astype(int); x1, y1 = np.ceil(q.max(0) + slack).astype(int)
        x0, y0, x1, y1 = max(x0, 0), max(y0, 0), min(x1, W - 1), min(y1, H - 1)
        d = (q[1, 1] - q[2, 1]) * (q[0, 0] - q[2, 0]) + (q[2, 0] - q[1, 0]) * (q[0, 1] - q[2, 1])
        if abs(d) < 1e-9 or x1 < x0 or y1 < y0: continue
        X, Y = np.meshgrid(np.arange(x0, x1 + 1), np.arange(y0, y1 + 1))
        a = ((q[1, 1] - q[2, 1]) * (X - q[2, 0]) + (q[2, 0] - q[1, 0]) * (Y - q[2, 1])) / d
        b = ((q[2, 1] - q[0, 1]) * (X - q[2, 0]) + (q[0, 0] - q[2, 0]) * (Y - q[2, 1])) / d
        c = 1 - a - b; e = [np.hypot(*(q[i] - q[j])) / abs(d) for i, j in ((1, 2), (0, 2), (0, 1))]
        ok = (a >= -slack * e[0] - 1e-6) & (b >= -slack * e[1] - 1e-6) & (c >= -slack * e[2] - 1e-6) & (own[Y, X] < 0)
        yy, xx = Y[ok], X[ok]; own[yy, xx] = fi
        pos[yy, xx] = a[ok][:, None] * P[0] + b[ok][:, None] * P[1] + c[ok][:, None] * P[2]
has = own >= 0; f = np.where(has, own, 0)
def rgb(*c): return np.array(c, np.float32) / 255
hi = old.max(-1); lo = old.min(-1); sat = (hi - lo) / np.maximum(hi, 1e-4)
R, G, B = old[..., 0], old[..., 1], old[..., 2]

# ---- skirt ----
WHITE, GOLD, PURPLE, SKIN, NAIL = rgb(236, 233, 230), rgb(196, 152, 76), rgb(84, 52, 100), rgb(150, 105, 86), rgb(38, 34, 48)
golden = (sat > .3) & (R > G) & (G > B) & (hi > .3); violet = (sat > .2) & (B > G * 1.12) & (R > G * 1.05)
kind = np.zeros(F, int)
for i in np.nonzero(low)[0]:
    m = own == i; n = max(m.sum(), 1)
    kind[i] = 2 if not outward[i] else 1 if golden[m].sum() > .4 * n else 2 if violet[m].sum() > .4 * n else 0
base = np.stack([WHITE, GOLD, PURPLE])[kind]
turn = np.arctan2(pos[..., 0], -(pos[..., 1] + .03))  # soft folds that run down the cloth, stronger near the hem
fold = 1 - (.03 + .05 * np.clip((1 - pos[..., 2]) / .7, 0, 1)) * (.5 + .5 * np.sin(turn * 9 + 1.5 * np.sin(turn * 2)))
sk = has & low[f]; px[..., :3][sk] = base[f[sk]] * fold[sk][:, None]
metal = np.zeros(F, bool)  # the belt and its coins keep their own picture
for i in np.nonzero((cen[:, 2] > .85) & (cen[:, 2] < 1.1) & ~side & ~low & (isle != big))[0]:
    m = own == i; metal[i] = golden[m].sum() > .2 * max(m.sum(), 1)
sash = violet & (hi > .12)
for _ in range(2): sash = sash | np.roll(sash, 1, 0) | np.roll(sash, -1, 0) | np.roll(sash, 1, 1) | np.roll(sash, -1, 1)
top = has & ~low[f] & ~legs[f] & ~side[f] & ~metal[f] & (pos[..., 2] > .8) & (pos[..., 2] < 1.075) & (np.abs(pos[..., 0]) < .255) & ~sash & ~golden & ((sat < .2) | (hi < .3))
px[..., :3][top] = WHITE * fold[top][:, None]
belt = [cen[i] for i in np.nonzero(metal)[0] if (isle == isle[i]).sum() >= 7]
tree = mathutils.kdtree.KDTree(len(belt))
for n, c in enumerate(belt): tree.insert((c[0], c[1], 0), n)
tree.balance()
for y, x in zip(*np.nonzero(top)):  # right under the belt it is still the sash
    X, Y, Z = pos[y, x]; hit = tree.find((X, Y, 0))[1]
    if Z > belt[hit][2] - .022: px[y, x, :3] = PURPLE * .85

# ---- legs and hands ----
lg = has & legs[f]; z = np.clip((pos[..., 2] - .17) / .7, 0, 1)
px[..., :3][lg] = SKIN * (1.02 - .14 * z[lg])[:, None]
hd = has & hands[f] & (pos[..., 2] < .925)
blue = hd & (B > R * .8) & (np.abs(pos[..., 0]) > .55)
for _ in range(2): blue = blue | (hd & (np.roll(blue, 1, 0) | np.roll(blue, -1, 0) | np.roll(blue, 1, 1) | np.roll(blue, -1, 1)))
s = np.sign(cen[:, 0]); facing = nor[:, 0] * s > .15
bare = hd & facing[f] & (np.abs(pos[..., 0]) > .635) & (pos[..., 2] < .872) & (pos[..., 1] > -.125) & (pos[..., 1] < -.09)  # the finger that had the bump
px[..., :3][blue | bare] = NAIL

# ---- face ----
def at(x, y): return (x - 450) * .000568, 1.6669 - (y - 500) * .000568  # from a straight picture of her face
fx, fz = pos[..., 0], pos[..., 2]
face = has & (pos[..., 1] < .0) & (nor[f][..., 1] < -.15) & (np.abs(fx) < .1) & (fz > 1.535) & (fz < 1.77)
mark = face & (B < .47 * R) & (G > .55 * R) & (R > .45) & ((fz > 1.71) | ((fz < 1.65) & (fz > 1.6)))
for _ in range(12): mark = mark | np.roll(mark, 1, 0) | np.roll(mark, -1, 0) | np.roll(mark, 1, 1) | np.roll(mark, -1, 1)
ax, az = at(300, 508); bx, bz = at(330, 552)  # a thin scratch from the eye to the star
t = np.clip(((fx - ax) * (bx - ax) + (fz - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2), 0, 1)
mark |= np.hypot(fx - ax - t * (bx - ax), fz - az - t * (bz - az)) < .0032
mark &= face
good = face & ~mark & (R > .42) & (sat > .22) & (sat < .6) & (B > .47 * R)
gy, gx = np.nonzero(good); pick = np.arange(0, len(gy), 2); tree = mathutils.kdtree.KDTree(len(pick))
for n, i in enumerate(pick): tree.insert(pos[gy[i], gx[i]], n)
tree.balance()
for y, x in zip(*np.nonzero(mark)):
    near = [pick[n] for _, n, _ in tree.find_n(pos[y, x], 40)]
    px[y, x, :3] = old[gy[near], gx[near]].mean(0)
# warm brown skin everywhere, as in the drawing: Rodin made it gray. Gold, cloth, hair and the white of the eyes stay
def ramp(v, a, b): return np.clip((v - a) / (b - a), 0, 1)
r, g, b = px[..., 0], px[..., 1], px[..., 2]; m = np.maximum(r, 1e-3)
gold = ramp(g / m, .73, .76) * ramp(b / m, .66, .61)
skin = has * ramp((r - b) / m, .10, .2) * (g >= b * .97) * (r > g) * (1 - gold) * ~low[f] * ~(metal & (cen[:, 2] < 1.078))[f]
skin *= np.where(fz > 1.5, ramp(hi, .26, .36) * (fz < 1.775), 1)  # brown hair is not skin
skin *= np.where((fz > 1.653) & (fz < 1.68) & (np.abs(fx) > .02), ramp((r - b) / m, .2, .3), 1)  # nor is the white of the eyes
px[..., :3] *= 1 - skin[..., None] * (1 - np.array([.88, .69, .55], np.float32))

def draw(d, col, soft=.0014, much=1.):  # d: how far outside the shape
    k = (np.clip(.5 - d / soft, 0, 1) * face * much)[..., None]; px[..., :3] = px[..., :3] * (1 - k) + col * k
def poly(cx, cz, pts):
    X, Z = fx - cx, fz - cz; dist = np.full(X.shape, 9., np.float32); inside = np.zeros(X.shape, bool)
    for (x1, z1), (x2, z2) in zip(pts, pts[1:] + pts[:1]):
        u = np.clip(((X - x1) * (x2 - x1) + (Z - z1) * (z2 - z1)) / ((x2 - x1) ** 2 + (z2 - z1) ** 2), 0, 1)
        dist = np.minimum(dist, np.hypot(X - x1 - u * (x2 - x1), Z - z1 - u * (z2 - z1)))
        if z1 != z2: inside ^= ((z1 > Z) != (z2 > Z)) & (X < (x2 - x1) * (Z - z1) / (z2 - z1) + x1)
    return np.where(inside, -dist, dist)
def star(n, r1, r2): return [((r1 if i % 2 == 0 else r2) * math.sin(math.pi * i / n), (r1 if i % 2 == 0 else r2) * math.cos(math.pi * i / n)) for i in range(2 * n)]

# clean skin over the whole face. The eyes and brows stay, and so does the hair painted at its edge
ex = np.abs(fx)
eyes = ramp(ex, .014, .021) * ramp(fz, 1.650, 1.656) * ramp(fz, 1.732, 1.724)
front = face & (pos[..., 1] < np.where(fz < 1.6, -.125, -.06))
over = front * np.maximum(skin * (hi > .3), ((ex < .045) & (fz < 1.655)) | mark) * (1 - eyes)
clean = rgb(152, 91, 62) * (1 - .16 * ramp(ex, .055, .1) - .10 * ramp(fz, 1.565, 1.54))[..., None]
blush = .3 * np.exp(-((ex - .055) / .02) ** 2 - ((fz - 1.618) / .014) ** 2)[..., None]
clean = clean * (1 - blush) + rgb(158, 82, 58) * blush
px[..., :3] = px[..., :3] * (1 - over[..., None]) + clean * over[..., None]

jaw = has & (nor[f][..., 2] < -.25) & (ex < .05) & (fz > 1.532) & (fz < 1.585) & (pos[..., 1] < -.07) & (hi < .4)  # under the chin it was black
px[..., :3][jaw] = rgb(108, 62, 43)

# nose: soft sides, light down the bridge and on the tip, and a crisp dark shape under it that still reads from far away
nose = poly(0, 0, [(-.006, 1.656), (.006, 1.656), (.0165, 1.613), (.011, 1.607), (-.011, 1.607), (-.0165, 1.613)])
draw(nose, rgb(118, 62, 44), .005, .85 * ramp(fz, 1.654, 1.622))
draw(np.maximum(ex - .0034, np.maximum(fz - 1.658, 1.619 - fz)), rgb(190, 122, 84), .003, .9 * ramp(fz, 1.662, 1.640))
draw((np.hypot(fx / .0068, (fz - 1.6195) / .0042) - 1) * .005, rgb(204, 136, 96), .0025)
draw(poly(0, 0, [(-.0165, 1.6130), (-.0085, 1.6150), (0, 1.6128), (.0085, 1.6150), (.0165, 1.6130), (.0105, 1.6060), (-.0105, 1.6060)]), rgb(70, 32, 25), .0016)

# mouth: one line from corner to corner, the lips follow it
line = 1.5893 + .0036 * (fx / .036) ** 2
draw(np.maximum(line - .0125 * np.sqrt(np.clip(1 - (fx / .029) ** 2, 0, 1)) - fz, np.maximum(fz - line, ex - .028)), rgb(130, 68, 52), .0016)
draw(np.maximum(fz - line - .0078 * np.clip(1 - (fx / .034) ** 2, 0, 1) + .0016 * np.exp(-(fx / .005) ** 2), np.maximum(line - fz, ex - .033)), rgb(104, 52, 41), .0016)
draw(np.maximum(np.abs(fz - line) - .0011 * np.clip(1.15 - (fx / .038) ** 2, 0, 1), ex - .0355), rgb(52, 26, 24), .0012)

# eyes: the lower white of her left one had scribbles in it, and both are amber
draw(np.maximum(np.abs(fx - .0545) - .0075, np.abs(fz - 1.6605) - .0022), rgb(216, 194, 186), .002)
draw(np.hypot(fx + .083, fz - 1.6595) - .0045, rgb(136, 80, 55), .004)  # a white scratch at the corner of the other
for x in (-.0515, .0515):
    e = np.hypot(fx - x, fz - 1.6665)
    draw(e - .0090, rgb(44, 22, 16)); draw(e - .0078, rgb(172, 98, 44)); draw(np.maximum(e - .0078, 1.6675 - fz), rgb(112, 58, 28), .003)
    draw(e - .0042, rgb(20, 12, 12)); draw(np.hypot(fx - x + .0032, fz - 1.6702) - .0015, rgb(250, 240, 228), .0012)

# gold face paint with a dark edge
SHINE, EDGE = rgb(246, 200, 58), rgb(98, 52, 24)
def paint(d): draw(d - .0014, EDGE); draw(d, SHINE)
cx, cz = at(332, 568); paint(poly(cx, cz, star(5, .0180, .0082)))
cx, cz = at(568, 568); paint(np.maximum(np.hypot(fx - cx, fz - cz) - .0160, .0135 - np.hypot(fx - cx - .0085, fz - cz - .003)))
cx, cz = at(450, 372); paint(poly(cx, cz, star(8, .025, .0105))); draw(np.hypot(fx - cx, fz - cz) - .0112, EDGE); draw(np.hypot(fx - cx, fz - cz) - .0098, SHINE)
paint(np.maximum(ex - .0029, np.maximum(fz - 1.5880, 1.5415 - fz)))  # from the top of the lower lip to the chin

# the light falls softly over the face, Rodin left hard breaks at the nose and mouth
cn = np.array([c.vector[:] for c in me.corner_normals]); smooth = {}; fc = set(own[face]) - {-1}
fc = {i for i in fc if (isle == isle[i]).sum() > 1 and abs(cen[i][0]) < .09 and nor[i][1] < -.1}
key = lambda v: tuple(round(c, 4) for c in me.vertices[v].co)
for i in fc:
    for v in me.polygons[i].vertices: smooth[key(v)] = smooth.get(key(v), 0) + nor[i] * me.polygons[i].area
for i in fc:
    p = me.polygons[i]; p.use_smooth = True
    for l in p.loop_indices: n = smooth[key(me.loops[l].vertex_index)]; cn[l] = n / np.linalg.norm(n)
me.normals_split_custom_set(cn.tolist())

# ---- save ----
px[..., 3] = 1; png = os.path.join(out, 'tarot.png')
new = bpy.data.images.new('tarot', W, H); new.pixels.foreach_set(px.ravel()); new.filepath_raw = png; new.file_format = 'PNG'; new.save()
new.source = 'FILE'; new.reload()
for n in me.materials[0].node_tree.nodes:
    if n.type == 'TEX_IMAGE': n.image = new
bpy.ops.export_scene.gltf(filepath=os.path.join(out, 'tarot.glb'), export_format='GLB')
# Mixamo wants the plainest material there is
nt = me.materials[0].node_tree; nt.nodes.clear()
tex = nt.nodes.new('ShaderNodeTexImage'); tex.image = new
shade = nt.nodes.new('ShaderNodeBsdfPrincipled'); end = nt.nodes.new('ShaderNodeOutputMaterial')
nt.links.new(tex.outputs['Color'], shade.inputs['Base Color']); nt.links.new(shade.outputs['BSDF'], end.inputs['Surface'])
bpy.ops.export_scene.fbx(filepath=os.path.join(out, 'tarot_mixamo.fbx'), path_mode='COPY', embed_textures=True, add_leaf_bones=False)
print('SAVED', len(me.loop_triangles), 'triangles')
