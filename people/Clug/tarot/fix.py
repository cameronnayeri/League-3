"""The tarot champion's model from Rodin, repaired and made ready for Mixamo.

  blender -b --factory-startup --python people/Clug/tarot/fix.py -- <base_basic_shaded.glb> <folder to save in>

- Skirt: clean white, gold hem and purple lining, built new below the hips: a straight slit, an even hem above the anklets, round at the back. All its sizes are in one place. The hip under the belt no longer sticks out.
- Chest: a little flatter. The vest is purple.
- Legs: one skin color, they were black where the skirt covered them.
- Hands: the bump at the end of one finger is gone, and every finger has a dark nail.
- Skin: warm brown as in the drawing, it had turned gray.
- Face: clean skin, nose, mouth, and the gold sun, star, moon and lip line are painted again, the eyes and brows are Rodin's.
- Bold: light and shade on the cloth, gold, hair and skin in big shapes, and bigger coins, so she reads from the game's camera.

Saves tarot.glb (to look at), tarot.png (the picture) and tarot_mixamo.fbx (upload this one). All places are measured on this one model.
"""
import bpy, bmesh, mathutils, sys, os, math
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

# ---- which part each face is ----
def sort():
    global F, cen, nor, isle, legs, side, big, low, hands, part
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
    big = max(set(isle[~legs]), key=lambda k: ((isle == k) & (cen[:, 2] < 1.1)).sum())
    a = me.attributes.get('part'); part = np.array([x.value for x in a.data]) if a else np.zeros(F, int)
    low = part > 0 if a else (cen[:, 2] > .172) & (cen[:, 2] < .885) & ~legs & ~side
    hands = side & (cen[:, 2] < 1.03)
sort()

# ---- a new skirt: Rodin's had a crooked slit, a low front and a back that was pushed in ----
TOP, HEM, GOLDEN = .885, .31, .10  # where the new cloth starts, where it ends, how high the gold is
SLIT = ((.0935, .020), (.0945, .215))  # its left and right edge: x at the top and at the hem, straight in between
WIDE, FRONT, BACK, MID = .338, .255, .215, -.03  # half its width at the hem, how far it reaches to the front and back, its middle
ROWS, COLS = 6, 26

CHEST = .78  # how much of Rodin's bust is left, 1 is all of it
for v in me.vertices:
    c = v.co; y0 = np.interp(c.z, (1.31, 1.42), (-.21, -.175))
    if abs(c.x) < .115 and 1.33 < c.z < 1.415 and c.y < y0: c.y = y0 + (c.y - y0) * CHEST

# the hip under the high end of the belt stuck out: as wide as the other one now, the belt and its coins come along
def width(z, s):
    w = [0]
    for i in np.nonzero(isle == big)[0]:
        P = [me.vertices[v].co for v in me.polygons[i].vertices]
        for a, b in zip(P, P[1:] + P[:1]):
            if (a.z - z) * (b.z - z) < 0: w.append(s * (a.x + (b.x - a.x) * (z - a.z) / (b.z - a.z)))
    return max(w)
zs = np.linspace(.86, 1.2, 35); OTHER = ((.885, .93, 1.0, 1.05, 1.1, 1.16), (.240, .231, .203, .176, .148, .118))  # her other hip: height, half width
def wanted(z): return np.interp(z, *OTHER)
shrink = np.array([min(1, wanted(z) / max(width(z, 1), 1e-3)) if .9 < z < 1.18 else 1 for z in zs])
shrink = np.convolve(np.pad(shrink, 2, mode='edge'), np.ones(5) / 5, 'valid')
print('HIP', [(round(float(z), 2), round(float(k), 2)) for z, k in zip(zs, shrink)][::4])
for v in me.vertices:
    if 0 < v.co.x < .262 and .86 < v.co.z < 1.2: v.co.x *= 1 - (1 - np.interp(v.co.z, zs, shrink)) * min(1, v.co.x / .1)

# the tops of her legs are never seen, a little slimmer they stay under the cloth
for i in {v for p in me.polygons if legs[p.index] for v in p.vertices}:
    c = me.vertices[i].co; k = 1 - .3 * min(1, max(0, (c.z - .6) / .25)); m = math.copysign(.105, c.x)
    c.x = m + (c.x - m) * k; c.y = -.1 + (c.y + .1) * k

me.attributes.new('part', 'INT', 'FACE'); me.attributes.new('sheet', 'INT', 'FACE'); keep = me.attributes.new('keep', 'FLOAT_VECTOR', 'CORNER')
for l, c in enumerate(me.corner_normals): keep.data[l].vector = c.vector
me.attributes.new('skin', 'INT', 'FACE').data.foreach_set('value', (legs | side | (cen[:, 2] < .172)).astype(np.int32))
bm = bmesh.new(); bm.from_mesh(me); body_skin = bm.faces.layers.int['skin']; tag = bm.faces.layers.int['part']
cloth = [q for q in bm.faces if not q[body_skin] and min(v.co.z for v in q.verts) < TOP]
bmesh.ops.bisect_plane(bm, geom=list({x for q in cloth for x in (*q.verts, *q.edges, q)}), plane_co=(0, 0, TOP), plane_no=(0, 0, 1), dist=1e-5)
bmesh.ops.delete(bm, geom=[q for q in bm.faces if not q[body_skin] and q.calc_center_median().z < TOP], context='FACES')
ring = [v.co.copy() for v in bm.verts if abs(v.co.z - TOP) < 1e-4 and abs(v.co.x) < .3 and not any(q[body_skin] for q in v.link_faces)]
# the outline of the hips at that height, seen from its middle
def angle(x, y): return math.atan2(x, -(y - MID))  # 0 in front, grows toward her left
def turnleft(o, a, b): return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])
def half(ps):
    h = []
    for q in ps:
        while len(h) > 1 and turnleft(h[-2], h[-1], q) <= 0: h.pop()
        h.append(q)
    return h[:-1]
flat = sorted({(round(c.x, 5), round(c.y - MID, 5)) for c in ring}); hull = half(flat) + half(flat[::-1])
def hip(a):  # how far it is to the outline in this direction
    dx, dy = math.sin(a), -math.cos(a); far = 0
    for (x1, y1), (x2, y2) in zip(hull, hull[1:] + hull[:1]):
        ex, ey = x2 - x1, y2 - y1; det = ex * dy - ey * dx
        if abs(det) < 1e-9: continue
        t = (ex * y1 - ey * x1) / det; u = (dx * y1 - dy * x1) / det
        if t > 0 and -1e-6 <= u <= 1 + 1e-6: far = max(far, t)
    return far
print('HIPS', [round(hip(k * math.pi / 4), 3) for k in range(8)])
# what is left of Rodin's slit above the new cloth
old_slit = [(next(v.co.copy() for v in e.verts if v.co.z > TOP + 1e-4), next(v.co.copy() for v in e.verts if v.co.z <= TOP + 1e-4)) for e in bm.edges
    if len(e.link_faces) == 1 and sorted(v.co.z > TOP + 1e-4 for v in e.verts) == [False, True] and all(.0 < v.co.x < .2 and v.co.y < -.17 for v in e.verts)]
print('OLD SLIT', [[tuple(round(c, 3) for c in q) for q in pair] for pair in old_slit])
def flare(a):  # the same at the hem: an oval, deeper in front than behind
    x, y = math.sin(a), math.cos(a); return 1 / math.hypot(x / WIDE, y / (FRONT if y > 0 else BACK))
def place(a, z, inside=0):
    t = min(1, max(0, (TOP - z) / (TOP - HEM))); d = hip(a) * (1 - t ** 1.15) + flare(a) * t ** 1.15 + .002 - inside
    return mathutils.Vector((math.sin(a) * d, MID - math.cos(a) * d, z))
def edge(z, side):  # the angle where the slit is at this height
    t = min(1, max(0, (TOP - z) / (TOP - HEM))); x = SLIT[side][0] + (SLIT[side][1] - SLIT[side][0]) * t; a = .3
    for _ in range(40): a += (x - place(a, z).x) * 3
    return a
heights = [TOP + .004] + [TOP - (TOP - HEM - GOLDEN) * i / (ROWS - 1) for i in range(1, ROWS)] + [HEM]
def grid(inside):
    out = []
    for z in heights:
        a0, a1 = edge(z, 1), edge(z, 0) + 2 * math.pi
        out.append([bm.verts.new(place(a0 + (a1 - a0) * i / COLS, z, inside)) for i in range(COLS + 1)])
    return out
new, inner = grid(0), grid(.007); spots = {}
def face(vs, kind, at):
    q = bm.faces.new(vs); q[tag] = kind; q.smooth = True; q.normal_update()
    spots[q] = at; return q
for j in range(ROWS):
    for i in range(COLS):
        sq = [(j, i), (j + 1, i), (j + 1, i + 1), (j, i + 1)]; uv4 = [(c / COLS, 1 - r / ROWS) for r, c in sq]
        face([new[r][c] for r, c in sq], 2 if j == ROWS - 1 else 1, (0, uv4))
        face([inner[r][c] for r, c in sq][::-1], 3, (1, uv4[::-1]))
for i in range(COLS):  # the rim of the hem and of the slit
    face([new[-1][i], inner[-1][i], inner[-1][i + 1], new[-1][i + 1]], 2, (0, [(i / COLS, 0), (i / COLS, .004), ((i + 1) / COLS, .004), ((i + 1) / COLS, 0)]))
for tip in {tuple(q[0]) for q in old_slit}:
    ends = sorted((q[1] for q in old_slit if tuple(q[0]) == tip and abs(q[1].z - TOP) < 1e-3), key=lambda c: c.x)
    if len(ends) > 1 and ends[-1].x - ends[0].x > .002: face([bm.verts.new(c + mathutils.Vector((0, -.0015, 0))) for c in (mathutils.Vector(tip), ends[0], ends[-1])], 1, (0, [(.5, .9), (.45, .8), (.55, .8)]))
for c, w in ((0, 1), (COLS, -1)):
    for j in range(ROWS):
        u0, u1 = (0, .002) if c == 0 else (1, .998); sq = [new[j][c], inner[j][c], inner[j + 1][c], new[j + 1][c]]; at = [(u0, 1 - j / ROWS), (u1, 1 - j / ROWS), (u1, 1 - (j + 1) / ROWS), (u0, 1 - (j + 1) / ROWS)]
        face(sq[::w], 2 if j == ROWS - 1 else 1, (0, at[::w]))
kl = bm.loops.layers.float_vector['keep']; ul = bm.loops.layers.uv.active; which = bm.faces.layers.int['sheet']
for q, (sheet, at) in spots.items():
    q[which] = sheet + 1
    for l, c in zip(q.loops, at): l[ul].uv = c
for q in bm.faces:
    if q[tag]:
        for l in q.loops: l.vert.normal_update()
for q in bm.faces:
    if q[tag]:
        for l in q.loops: l[kl] = l.vert.normal
bm.to_mesh(me); bm.free(); me.update(); sort()
sheet = np.array([x.value for x in me.attributes['sheet'].data])
print('FACES legs', legs.sum(), 'skirt', low.sum(), 'low edge', round(float(min(v.co.z for p in me.polygons if part[p.index] for v in [me.vertices[p.vertices[0]]])), 3))

# ---- where each dot of the picture is on her ----
img = next(i for i in bpy.data.images if i.size[0] > 0); W, H = img.size
px = np.array(img.pixels[:], dtype=np.float32).reshape(H, W, 4); old = px[..., :3].copy()
own = np.full((H, W), -1, np.int32); pos = np.zeros((H, W, 3), np.float32)
uv = me.uv_layers.active.data; tris = []
me.calc_loop_triangles()
def lay():
  for t in me.loop_triangles:
    if (part[t.polygon_index] > 0) == bool(sheets): tris.append((t.polygon_index, np.array([uv[l].uv[:] for l in t.loops]) * (W, H) - .5, np.array([me.vertices[v].co[:] for v in t.vertices])))
def spread():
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
sheets = []; lay(); spread(); tris = []
# the new cloth gets the biggest free places in the picture
def room():
    n = 8; free = (own[:H // n * n, :W // n * n].reshape(H // n, n, W // n, n) == -1).all((1, 3)); tall = np.zeros(W // n, int); best = (0,)
    for y in range(H // n):
        tall = np.where(free[y], tall + 1, 0); stack = []
        for x in range(W // n + 1):
            h = tall[x] if x < W // n else 0; start = x
            while stack and stack[-1][1] >= h:
                start, top = stack.pop(); wide = x - start
                if min(wide, top) > 8 and wide * top > best[0]: best = (wide * top, start * n, (y - top + 1) * n, wide * n, top * n)
            stack.append((start, h))
    _, x, y, w, h = best; own[y:y + h, x:x + w] = -2; return x + 6, y + 6, w - 12, h - 12
sheets = [room(), room()]; print('ROOM', sheets)
for p in me.polygons:
    if part[p.index]:
        x, y, w, h = sheets[sheet[p.index] - 1]; turn = h > w
        for l in p.loop_indices:
            a, b = uv[l].uv; a, b = (b, a) if turn else (a, b); uv[l].uv = ((x + a * w) / W, (y + b * h) / H)
own[own == -2] = -1; lay(); spread()
has = own >= 0; f = np.where(has, own, 0)
def rgb(*c): return np.array(c, np.float32) / 255
hi = old.max(-1); lo = old.min(-1); sat = (hi - lo) / np.maximum(hi, 1e-4)
R, G, B = old[..., 0], old[..., 1], old[..., 2]

# ---- skirt ----
WHITE, GOLD, PURPLE, SKIN, NAIL = rgb(236, 233, 230), rgb(196, 152, 76), rgb(68, 41, 87), rgb(150, 105, 86), rgb(38, 34, 48)
golden = (sat > .3) & (R > G) & (G > B) & (hi > .3); violet = (sat > .2) & (B > G * 1.12) & (R > G * 1.05)
kind = np.zeros(F, int)
for i in np.nonzero(low)[0]:
    m = own == i; n = max(m.sum(), 1)
    kind[i] = part[i] - 1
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
    if Z > belt[hit][2] - (.034 if Y < -.1 else .022): px[y, x, :3] = PURPLE

# ---- legs and hands ----
lg = has & legs[f]; z = np.clip((pos[..., 2] - .17) / .7, 0, 1)
px[..., :3][lg] = SKIN * (1.02 - .14 * z[lg])[:, None]
hd = has & hands[f] & (pos[..., 2] < .925)
old_nail = hd & (np.abs(pos[..., 0]) > .53) & (pos[..., 2] < .915) & ((B > R * .75) | (hi < .22))  # smeared, so skin first and new nails later
for _ in range(5): old_nail = old_nail | (hd & (np.roll(old_nail, 1, 0) | np.roll(old_nail, -1, 0) | np.roll(old_nail, 1, 1) | np.roll(old_nail, -1, 1)))
sy, sx = np.nonzero(hd & ~old_nail); sy, sx = sy[::3], sx[::3]; tree = mathutils.kdtree.KDTree(len(sy))
spot = lambda y, x: pos[y, x] + nor[f[y, x]] * .03  # skin that is near and faces the same way
for n in range(len(sy)): tree.insert(spot(sy[n], sx[n]), n)
tree.balance()
for y, x in zip(*np.nonzero(old_nail)):
    near = [n for _, n, _ in tree.find_n(spot(y, x), 40)]; px[y, x, :3] = old[sy[near], sx[near]].mean(0)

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
skin = np.maximum(skin, has * hands[f] * ramp((r - b) / m, .10, .2) * (r > g))  # all of the hand, or pale spots stay behind
px[..., :3] *= 1 - skin[..., None] * (1 - np.array([.88, .69, .55], np.float32))

# one dark purple for the vest, the sash and the lining (PURPLE), with only a little of Rodin's light and shadow
torso = max(set(isle), key=lambda k: ((isle == k) & (cen[:, 2] > 1.1) & (cen[:, 2] < 1.5) & (np.abs(cen[:, 0]) < .2)).sum())
vest = has * (isle[f] == torso) * (fz > 1.13) * (fz < 1.56) * (np.abs(fx) < .3) * ramp(hi, .56, .44) * (1 - ramp((R - B) / np.maximum(R, .02), .05, .16))
px[..., :3] = px[..., :3] * (1 - vest[..., None]) + PURPLE * np.clip(.82 + .18 * hi / .30, .85, 1.08)[..., None] * vest[..., None]
r, g, b = px[..., 0], px[..., 1], px[..., 2]
SASH = 1.3  # how much of Rodin's folds show in the sash, 0 is flat
sash = has * ~low[f] * (fz > .84) * (fz < 1.2) * (np.abs(fx) < .3) * ramp((b - g) / np.maximum(b, .02), .06, .16) * (1 - vest)
px[..., :3] = px[..., :3] * (1 - sash[..., None]) + PURPLE * np.clip(1 + SASH * (px[..., :3].max(-1) / .43 - 1), .6, 1.3)[..., None] * sash[..., None]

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
    draw(e - .0112, rgb(34, 16, 14)); draw(e - .0094, rgb(178, 98, 40)); draw(np.maximum(e - .0094, 1.6675 - fz), rgb(104, 50, 24), .003)
    draw(e - .0055, rgb(20, 12, 12)); draw(np.hypot(fx - x + .0032, fz - 1.6702) - .0015, rgb(250, 240, 228), .0012)

lid = 1.6845 - np.where(ex < .052, 14, 7) * (ex - .052) ** 2   # a thick dark line along the upper lid, or her eyes are gone from far away
draw(np.maximum(np.abs(fz - lid) - .0036, np.maximum(.020 - ex, ex - .090)), rgb(28, 14, 16), .002)

# gold face paint with a dark edge
SHINE, EDGE = rgb(246, 200, 58), rgb(98, 52, 24)
def paint(d): draw(d - .0014, EDGE); draw(d, SHINE)
cx, cz = at(332, 568); paint(poly(cx, cz, star(5, .0235, .0105)))
cx, cz = at(568, 568); paint(np.maximum(np.hypot(fx - cx, fz - cz) - .0205, .0170 - np.hypot(fx - cx - .0110, fz - cz - .004)))
cx, cz = at(450, 372); paint(poly(cx, cz, star(8, .031, .0135))); draw(np.hypot(fx - cx, fz - cz) - .0144, EDGE); draw(np.hypot(fx - cx, fz - cz) - .0126, SHINE)
paint(np.maximum(ex - .0046, np.maximum(fz - 1.5880, 1.5415 - fz)))  # from the top of the lower lip to the chin

# feet: clean skin, a soft line between the toes and five round nails, laid out as seen from above. Both feet are the same, mirrored
tx, ty = np.abs(fx), pos[..., 1]
anklet = (np.bincount(f[has], gold[has], F) > .25 * np.bincount(f[has], minlength=F)) & (cen[:, 2] > .125)
foot = has & ((cen[:, 2] < .172) & ~anklet)[f] & (tx < .25) & (fz < .172)
up = nor[f][..., 2]
def toe(d, col, soft, much=1.):
    k = (np.clip(.5 - d / soft, 0, 1) * foot * much)[..., None]; px[..., :3] = px[..., :3] * (1 - k) + col * k
toe(np.full(tx.shape, -1.), (rgb(147, 84, 57) + (rgb(135, 74, 48) - rgb(147, 84, 57)) * ramp(fz, .06, .17)[..., None]) * (.93 + .07 * ramp(up, -.3, .5))[..., None], 1)
for x, y, lean, long in ((.1190, -.2775, -.05, .034), (.1485, -.2720, -.18, .026), (.1690, -.2550, -.32, .023), (.1820, -.2330, -.45, .020)):  # between two toes, from the front back
    n = math.hypot(lean, 1); k = ((tx - x) * lean + (ty - y)) / n; side_ = np.abs((tx - x) - (ty - y) * lean) / n
    toe(side_ - .0012 * (1 - ramp(k, 0, long)), rgb(84, 42, 31), .003, .85 * ramp(k, long, long * .4) * (k > -.02))
for x, y, lean, wide, long in ((.0965, -.2760, 0, .0118, .0135), (.1340, -.2670, -.10, .0078, .0085), (.1555, -.2540, -.25, .0068, .0075), (.1700, -.2370, -.40, .0060, .0068), (.1815, -.2160, -.50, .0052, .0060)):
    n = math.hypot(lean, 1); k = ((tx - x) * lean + (ty - y)) / n; side_ = ((tx - x) - (ty - y) * lean) / n
    toe(((np.abs(side_ / wide) ** 2.6 + np.abs(k / long) ** 2.6) ** (1 / 2.6) - 1) * wide, NAIL, .0026, ramp(up, .1, .2))

# finger nails: round, laid out as seen from the side, on the back of the fingers only
back = has & hands[f] & (nor[:, 0] * np.sign(cen[:, 0]) > .15)[f] & (tx > .54)
def finger(d, col, soft, much=1.):
    k = (np.clip(.5 - d / soft, 0, 1) * back * much)[..., None]; px[..., :3] = px[..., :3] * (1 - k) + col * k
finger(np.abs(ty + .0700 + (fz - .87) * .06) - .0010, rgb(84, 42, 31), .003, .8 * ramp(fz, .915, .895) * (tx > .6))  # ring finger and little finger are one piece
finger(np.full(tx.shape, -1.), rgb(132, 72, 48), 1, .75 * ramp(fz, .935, .915) * (tx < .59) * (ty < -.15))  # the thumb was dark there
for y, z, wide, long, thumb in ((-.1680, .9010, .0070, .0085, 1), (-.1430, .8705, .0084, .0115, 0), (-.1072, .8745, .0092, .0115, 0), (-.0795, .8790, .0060, .0095, 0), (-.0600, .8880, .0066, .0090, 0)):
    finger(((np.abs((ty - y) / wide) ** 2.6 + np.abs((fz - z) / long) ** 2.6) ** (1 / 2.6) - 1) * wide, NAIL, .0022, (tx < .59) == thumb)

# her left thumb has almost no dots in the picture, so its nail uses the ones of the right thumb
uvs = me.uv_layers.active.data; tip = [i for i in range(F) if abs(nor[i][0]) > .9 and .54 < abs(cen[i][0]) < .59 and cen[i][1] < -.15 and .885 < cen[i][2] < .92]
mine = [(me.vertices[me.loops[l].vertex_index].co, uvs[l].uv.copy()) for i in tip if cen[i][0] < 0 for l in me.polygons[i].loop_indices]
for i in tip:
    if cen[i][0] > 0:
        for l in me.polygons[i].loop_indices:
            c = me.vertices[me.loops[l].vertex_index].co; uvs[l].uv = min(mine, key=lambda m: math.dist((-c.x, c.y, c.z), m[0]))[1]

# the light falls softly over the face, Rodin left hard breaks at the nose and mouth
cn = np.array([c.vector[:] for c in me.attributes['keep'].data]); smooth = {}; fc = set(own[face]) - {-1}
fc = {i for i in fc if (isle == isle[i]).sum() > 1 and abs(cen[i][0]) < .09 and nor[i][1] < -.1}
key = lambda v: tuple(round(c, 4) for c in me.vertices[v].co)
for i in fc:
    for v in me.polygons[i].vertices: smooth[key(v)] = smooth.get(key(v), 0) + nor[i] * me.polygons[i].area
for i in fc:
    p = me.polygons[i]; p.use_smooth = True
    for l in p.loop_indices: n = smooth[key(me.loops[l].vertex_index)]; cn[l] = n / np.linalg.norm(n)
cn /= np.maximum(np.linalg.norm(cn, axis=1), 1e-6)[:, None]; me.normals_split_custom_set(cn.tolist())
for n in ('keep', 'part', 'skin', 'sheet'): me.attributes.remove(me.attributes[n])

# ---- bold: made to be read from the game's camera, where one dot on the screen is about .02 of her ----
kept = bpy.data.images.new('kinds', W, H); px[..., 3] = 1; kept.pixels.foreach_set(px.ravel()); kept.filepath_raw = os.path.join(out, 'kinds.png'); kept.file_format = 'PNG'; kept.save()  # skin.py tells hair, cloth and skin apart by these plain colors
LIGHT, SHADE = rgb(232, 223, 214), rgb(160, 143, 165)          # white cloth in the light and in the shadow
SUN, BRONZE = rgb(255, 194, 52), rgb(138, 78, 26)              # gold, the same
CURL, DEEP = rgb(80, 58, 56), rgb(18, 13, 20)                  # hair, the same
COINS = 1.6                                                    # how much bigger the coins on the belt are
def grow(m, n):
    for _ in range(n): m = m | np.roll(m, 1, 0) | np.roll(m, -1, 0) | np.roll(m, 1, 1) | np.roll(m, -1, 1)
    return m
def mix(a, b, t): return a + (b - a) * np.clip(t, 0, 1)[..., None]
def put(m, col, much=1.): k = (m * much)[..., None]; px[..., :3] = px[..., :3] * (1 - k) + col * k
r, g, b = [px[..., i].copy() for i in range(3)]; hi = np.maximum(np.maximum(r, g), b); sat = (hi - np.minimum(np.minimum(r, g), b)) / np.maximum(hi, 1e-4)
lamp = np.array([.30, -.60, .74]); lit = np.clip(nor @ lamp / np.linalg.norm(lamp) * .62 + .42, 0, 1)[f]  # flat faces, each with its own light, like in her drawing
ax_, ay_, az_ = np.abs(pos[..., 0]), pos[..., 1], pos[..., 2]
gilt = np.bincount(f[has & (g > .73 * r) & (r > g) & (g > b) & (sat > .3)], minlength=F) > .25 * np.bincount(f[has], minlength=F)  # faces that are gold, not skin with a warm spot
gold = has & (r > g) & (g > b) & (g > .69 * r) & (sat > .3) & (hi > .3) & ~face & (gilt[f] | (g > .77 * r))
gold |= has & anklet[f] & (r > g)
gold &= (ax_ < .3) | low[f]; gold &= (az_ < 1.40) | ((az_ > 1.74) & (ay_ < .06)) | ((az_ < 1.535) & (ax_ < .11) & (ay_ < -.02) & (isle[f] == torso))   # near her head only the band and the necklace
trim = has & (isle[f] == torso) & (az_ > 1.05) & (az_ < 1.32) & (r > g) & (g > b) & (g > .7 * r) & (sat > .3) & (hi > .3) & (nor[f][..., 2] < .9)
gold &= ~((isle[f] == torso) & (az_ > 1.05) & (az_ < 1.32) & ~metal[f])                                                       # Clug wants no gold line along the vest, so it is vest too
trim = trim & (grow(has & (b > g * 1.35) & (b > r) & (az_ > 1.13), 45)); put(trim, PURPLE)
r, g, b = [px[..., i].copy() for i in range(3)]; hi = np.maximum(np.maximum(r, g), b); sat = (hi - np.minimum(np.minimum(r, g), b)) / np.maximum(hi, 1e-4)
purple = has & (b > g * 1.35) & (b > r) & (hi > .12)
hair = has & (az_ > 1.40) & (ax_ < .45) & (hi < .33) & ~purple & ~face
white = has & ~gold & (az_ < 1.52) & (sat < .17) & (hi > np.where(ax_ > .24, .2, .42)) & ~hair

# white cloth
skirt = white & low[f]; body_ = white & ~low[f] & (ax_ < .24); sleeve = white & ~low[f] & ~body_
down = np.clip((TOP - az_) / (TOP - HEM), 0, 1)
wave = np.sin(turn * 7 + .9 * np.sin(turn * 3 + 1)); crease = ramp(wave, .15 - .5 * down, .55) * (.35 + .65 * down)     # wide folds that open toward the hem
under = ramp(az_, TOP - .13, TOP + .02)                                                                                    # the shadow of the sash
put(skirt, mix(LIGHT, SHADE, np.maximum(.72 * crease, .75 * under)))
a, e = np.array([.30, -.05, 1.43]), np.array([.509, -.086, 1.088]); ln = np.linalg.norm(e - a); x_ = (e - a) / ln; rel = np.stack([ax_, ay_, az_], -1) - a; along = rel @ x_ / ln
v_ = np.cross(x_, [0, 1, 0]); v_ /= np.linalg.norm(v_); w_ = np.cross(x_, v_); round_ = np.arctan2(rel @ w_, rel @ v_)
gather = ramp(np.sin(round_ * 8), .0, .7) * np.maximum(ramp(along, .45, .05), ramp(along, .62, .92))                         # folds where the sleeve is gathered, at both ends
cuffline = np.exp(-((along - .93) / .045) ** 2)
put(sleeve, mix(SHADE, LIGHT, np.clip(ramp(lit, .22, .78) - .5 * gather - .7 * cuffline, 0, 1)))
put(body_, mix(SHADE, LIGHT, np.clip(.35 + .75 * ramp(hi, .55, .95) - .4 * ramp(az_, 1.36, 1.31), 0, 1)))

# gold: warmer, wider where it is only a line, and a dark edge on the cloth beside it
band = gold & (az_ > 1.7); wideband = grow(band, 9) & hair
gold = gold | wideband
flash = .5 + .5 * np.sin(turn * 11 + 2 * np.sin(turn * 4))                                                                   # light and dark plates along the hem
shine = np.where(low[f], .55 + .45 * ramp(flash, .3, .7), .45 + .6 * lit)
put(gold, mix(BRONZE, SUN, shine))
put(grow(gold & ~low[f], 7) & has & ~gold & (purple | hair), rgb(30, 16, 34), .8)
put(low[f] & has & (kind[f] == 0) & (az_ < HEM + GOLDEN + .02), rgb(92, 66, 104), .85)                                         # a dark line above the gold hem

# hair: every curl has a light side
curl = np.clip(.75 * ramp(lit, .35, .95) + .6 * ramp(hi, .12, .27) - .25, 0, 1); put(hair & ~gold, mix(DEEP, CURL, curl))
lock = has & (az_ > 1.5) & (sat < .2) & (hi > .45) & ~face; put(lock, mix(rgb(150, 150, 172), rgb(236, 238, 246), ramp(hi, .5, .85)))
# vest and sash: lit from above
put(purple & ~low[f], px[..., :3] * (.78 + .5 * lit)[..., None])
# skin: the hair shades her neck and shoulders
skin_ = has & (r > g) & (g > b) & (g < .69 * r) & (sat > .3) & (hi > .25) & ~face
put(skin_ & (az_ > 1.42) & (az_ < 1.56), px[..., :3] * np.array([.70, .62, .66]), .8 * ramp(az_, 1.43, 1.52))
put(skin_ & (az_ < 1.42), px[..., :3] * (.80 + .38 * lit)[..., None])

glow = face & (r > g) & (g > b) & (g < .69 * r) & (r > .42); put(glow, np.minimum(px[..., :3] * np.array([1.2, 1.17, 1.12]), 1))                # her face is the lightest skin

# bigger coins, a little further out so they stay on top of the cloth
mark_ = np.array([(isle == isle[i]).sum() for i in range(F)])
for k in {isle[i] for i in np.nonzero(metal)[0] if mark_[i] <= 24}:
    vs = {v for i in np.nonzero(isle == k)[0] for v in me.polygons[i].vertices}; c = sum((me.vertices[v].co for v in vs), mathutils.Vector()) / len(vs); s = max((me.vertices[v].co - c).length for v in vs)
    print('COIN', [round(q, 3) for q in c], round(s, 3), len(vs))
    if s < .05:
        o = mathutils.Vector((c.x, c.y - MID, 0)).normalized()
        for v in vs: me.vertices[v].co = c + (me.vertices[v].co - c) * COINS + o * .008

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
