"""Drunk's belt: a thick rope of two twisted strands low on her hips, with a knot and two ends that hang and swing. build.py calls put().
It is made in the size of the game, from the numbers under rope in tune.json:
  thick     how thick the whole rope is, room: how far it stays off her body (more when a robe goes under it)
  back, front   how high it sits behind and in front, turns: how often the strands go round each other on the way round her
  knot      where the knot is, in degrees: 0 her left side, 90 her back, 270 her front. ends: how long each end hangs. colors: from the deepest groove to the light
The ends hang on the bones cord0_0, cord0_1 and so on, and cord1_0. public/hair.js swings them. The picture is drawn here too: every face gets one flat tone, with fibers along it."""
import bpy, math
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
import moves
UP = Vector((0, 0, 1)); TAU = math.tau; W, H = 64, 32                # one tone in the picture

def picture(colors):
  rng = np.random.default_rng(4); out = np.zeros((H * len(colors), W, 4), np.float32); out[..., 3] = 1
  c = [np.array([int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]) for h in colors]
  for t, q in enumerate(c):
    a = np.repeat(np.repeat(q[None, None], H, 0), W, 1)
    for _ in range(7):                                             # fibers: a little darker or lighter, slightly aslant
      y, x, l, s = rng.integers(0, H), rng.integers(0, W), rng.integers(20, 56), rng.choice([-1, 1]); to = c[min(len(c) - 1, max(0, t + s))]
      for i in range(l): a[int(y + i * .12) % H, (x + i) % W] = q + (to - q) * .5
    out[t * H:(t + 1) * H, :, :3] = a
  im = bpy.data.images.new('rope', W, H * len(c)); im.pixels[:] = out.ravel(); im.pack(); return im

class Parts:
  """verts, faces, weights and, for every corner of a face, its place in the picture"""
  def __init__(self, tones): self.v, self.f, self.w, self.uv, self.tones, self.rng = [], [], [], [], tones, np.random.default_rng(7)
  def face(self, ids, mid, uv):
    p = [self.v[i] for i in ids]; n = (p[1] - p[0]).cross(p[2] - p[0]) + ((p[2] - p[0]).cross(p[3] - p[0]) if len(p) > 3 else Vector()); n = n.normalized() if n.length > 1e-9 else UP; c = sum(p, Vector()) / len(p); off = c - mid; out = n.dot(off.normalized()) if off.length > 1e-6 else 0
    if out < 0: ids, uv, n, out = ids[::-1], uv[::-1], -n, -out
    return ids, uv, n
  def add(self, ids, tone, uv): t = min(self.tones - 1, max(0, round(tone))); self.f.append(ids); self.uv.append([(u, (t + .08 + .84 * v) / self.tones) for u, v in uv])
  def tube(self, pts, sizes, weight, axis=None, sides=6, cap=True, dark=0):
    """a tube along pts. sizes: how thick at each. axis: the middle of the rope at each point, faces that look at it are in the groove"""
    n = len(pts); rings = []; N = None; run = 0; at = []
    for i, p in enumerate(pts):
      t = (pts[min(n - 1, i + 1)] - pts[max(0, i - 1)]).normalized(); N = p - axis[i] if axis else N or t.orthogonal(); N = (N - t * N.dot(t)).normalized(); B = t.cross(N); run += (p - pts[i - 1]).length if i else 0; at.append(run); rings.append(len(self.v))
      for j in range(sides): a = TAU * j / sides; self.v.append(p + (N * math.cos(a) + B * math.sin(a)) * sizes[i]); self.w.append(weight(i))
    for i in range(n - 1):
      mid = (pts[i] + pts[i + 1]) / 2; core = (axis[i] + axis[i + 1]) / 2 if axis else mid
      for j in range(sides):
        a, b, c, d = rings[i] + j, rings[i] + (j + 1) % sides, rings[i + 1] + (j + 1) % sides, rings[i + 1] + j; u0, u1 = at[i] / 14, at[i + 1] / 14; v0, v1 = j / sides, (j + 1) / sides
        ids, uv, m = self.face((a, b, c, d), mid, [(u0, v0), (u0, v1), (u1, v1), (u1, v0)]); away = m.dot((mid - core).normalized()) if axis else .6
        if away < -.7: continue                                    # it looks at the other strand, nobody sees it
        self.add(ids, (2.6 if away > .2 else .6) + .4 * m.z - dark, uv)
    if cap:
      for e, r in ((0, rings[0]), (n - 1, rings[-1])): self.add(tuple(r + j for j in range(sides)), 1, [(.5 + .1 * math.cos(j), .5 + .1 * math.sin(j)) for j in range(sides)])
  def rope(self, path, thick, turns, weight, start=0, taper=None, step=8, sides=6, cap=True, normal=None):
    """two strands round a path. path(k) for k from 0 to 1"""
    n = max(4, round(turns * step)); mids = [path(i / n) for i in range(n + 1)]; N = normal; frames = []
    for i, p in enumerate(mids): t = (mids[min(n, i + 1)] - mids[max(0, i - 1)]).normalized(); N = N or t.orthogonal(); N = (N - t * N.dot(t)).normalized(); frames.append((N.copy(), t.cross(N)))
    for s in (0, 1):
      pts, sz = [], []
      for i, p in enumerate(mids): k = i / n; r = thick / 2 * (taper(k) if taper else 1); a = start + TAU * (turns * k + s / 2); pts.append(p + (frames[i][0] * math.cos(a) + frames[i][1] * math.sin(a)) * r * .41); sz.append(r * .61)
      self.tube(pts, sz, weight, axis=mids, sides=sides, cap=cap)

def spline(P):
  P = [Vector(p) for p in P]; P = [P[0] * 2 - P[1]] + P + [P[-1] * 2 - P[-2]]; n = len(P) - 3
  def at(k): i = min(n - 1, int(k * n)); t = k * n - i; a, b, c, d = P[i:i + 4]; return .5 * ((2 * b) + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3)
  return at

def put(rig, body, o):
  g = {x.index: x.name.lower() for x in body.vertex_groups}; P = [body.matrix_world @ v.co for v in body.data.vertices]; no = [sum(x.weight for x in v.groups if any(k in g[x.group] for k in ('hand', 'fore', 'arm', 'hair'))) > .3 for v in body.data.vertices]
  tree = BVHTree.FromPolygons(P, [tuple(p.vertices) for p in body.data.polygons if not any(no[i] for i in p.vertices)]); mid = (rig.matrix_world @ rig.data.bones['hips'].head_local); mid = Vector((mid.x, mid.y + 1.5, 0)); T = o['thick']; N = 48
  height = lambda a: (o['back'] + o['front']) / 2 + (o['back'] - o['front']) / 2 * math.sin(a)
  def wide(a):                                                       # her width where the middle of the rope lies
    d = Vector((math.cos(a), math.sin(a), 0)); most = 0
    for h in (-.1, 0, .1): q = tree.ray_cast(mid + d * 80 + UP * (height(a) + h * T), -d); most = max(most, 80 - q[3] if q[0] else 0)
    return most
  R = np.array([wide(TAU * i / N) for i in range(N)]); A = np.arange(N) * TAU / N; X, Y = R * np.cos(A), R * np.sin(A)
  R = np.array([min((X * math.cos(a + b) + Y * math.sin(a + b)).max() / math.cos(b) for b in np.linspace(-1.3, 1.3, 53)) for a in A])   # pulled tight: straight over every dip
  R = R + o['room'] + T * .26                                # it presses into the cloth a little
  def ring(a): x = (a / TAU % 1) * N; i = int(x); r = R[i % N] * (1 - x + i) + R[(i + 1) % N] * (x - i); return mid + Vector((math.cos(a) * r, math.sin(a) * r, height(a)))
  S = Parts(len(o['colors'])); hips = lambda i: [('hips', 1)]; K = math.radians(o['knot']); K0 = ring(K); out = Vector((math.cos(K), math.sin(K), 0)); side = UP.cross(out)
  M = 720; go = [ring(K + TAU * i / M) for i in range(M + 1)]; run = np.r_[0, np.cumsum([(b - a).length for a, b in zip(go, go[1:])])]                   # even steps along the rope, so every twist is as long as the next
  even = lambda k: ring(K + TAU * float(np.interp(k * run[-1], run, np.arange(M + 1))) / M)
  S.rope(even, T, o['turns'], hips, cap=False, normal=UP)
  # ----- the knot: each side of the belt goes over to the other and hangs down there, and one turn holds them together -----
  L = lambda s, n, z: K0 + side * s * T + out * n * T + UP * z * T
  tie = T * .86
  bones = []
  for c, s in ((0, 1), (1, -1)):
    lift = .34 if c else .62; hang = o['ends'][c]; top = L(-s * .62, .42, -.75); lean = side * (-s * .16) + out * .1; end = top + (lean - UP).normalized() * hang
    S.rope(spline([L(s * 1.35, .02, .05), L(s * .85, lift, .42), L(0, lift + .16, .12), L(-s * .5, lift, -.4), top + (lean - UP) * T * .25]), tie, 1.5, hips, start=c, normal=out)
    n = 4; pts = [top.lerp(end, i / n) for i in range(n + 1)]; names = [f'cord{c}_{i}' for i in range(n + 1)]; moves.add_bones(rig, [(names[i], names[i - 1] if i else 'hips', p) for i, p in enumerate(pts)])
    def weights(k, n=n, names=names):
      f = min(n - .5, k * n); hold = min(1, f / .4); i = int(f + .5); q = f + .5 - i; w = {i: q, i - 1: 1 - q} if i else {0: 1}
      return [('hips', 1 - hold)] * (hold < 1) + [(names[j], x * hold) for j, x in w.items() if 0 <= j < n and x * hold > .005]
    cord = lambda k: top.lerp(end, k * .74); turns = hang * .74 / (T * 2.2); m = max(4, round(turns * 8)); S.rope(cord, tie, turns, lambda i: weights(i / m * .74), start=c * 1.3, normal=out)
    a = top.lerp(end, .72); d = (end - top).normalized(); x = d.orthogonal().normalized(); y = d.cross(x)                                          # a thin cord round it, then the loose fibers
    S.tube([a + (x * math.cos(TAU * i / 8) + y * math.sin(TAU * i / 8)) * tie * .5 for i in range(9)], [T * .13] * 9, lambda i: weights(.72), sides=4, cap=False, dark=-.6)
    rows = [(.72, .4), (.8, .44), (.9, .56), (1, .6)]; base = len(S.v); m = 7
    for r, (k, w) in enumerate(rows):
      for j in range(m): q = TAU * j / m; cut = (.09 if j % 2 else -.05) * hang * (r == 3); S.v.append(top.lerp(end, k) + d * cut + (x * math.cos(q) + y * math.sin(q)) * tie * w * (1 if r < 3 or j % 2 else .82)); S.w.append(weights(k))
    for r in range(3):
      for j in range(m): q = (j + 1) % m; ids = (base + r * m + j, base + r * m + q, base + (r + 1) * m + q, base + (r + 1) * m + j); ids, uv, nn = S.face(ids, top.lerp(end, (rows[r][0] + rows[r + 1][0]) / 2), [(0, j / m), (0, (j + 1) / m), (.5, (j + 1) / m), (.5, j / m)]); S.add(ids, 2.3 - .35 * r + (.7 if j % 2 else -.5) + .5 * nn.dot(out), uv)
    S.add(tuple(base + 3 * m + j for j in range(m)), 0, [(.5, .5)] * m)
    bones += pts
  S.rope(spline([L(.1, .2, .8), L(.02, .92, .62), L(-.05, 1.18, 0), L(.02, .85, -.62), L(.1, .15, -.7)]), tie * .92, 1.25, hips, start=.6, normal=side)

  mat = bpy.data.materials.new('rope'); mat.use_nodes = True; nt = mat.node_tree; tex = nt.nodes.new('ShaderNodeTexImage'); tex.image = picture(o['colors']); nt.links.new(tex.outputs['Color'], nt.nodes['Principled BSDF'].inputs['Base Color'])
  piece = moves.piece(rig, 'rope', S.v, S.f, S.w, [mat], [0] * len(S.f)); layer = piece.data.uv_layers.new(name=body.data.uv_layers.active.name)
  for p, uv in zip(piece.data.polygons, S.uv):
    for i, q in zip(p.loop_indices, uv): layer.data[i].uv = q
  moves.join(body, [piece]); print('rope', len(S.v), 'points', sum(len(f) - 2 for f in S.f), 'triangles, knot at', [round(x, 1) for x in K0])
