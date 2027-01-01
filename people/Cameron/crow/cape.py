"""The cowgirl's cape coat as clean cloth, after Cameron's "cape sheet.png": a folded collar, a short shoulder cape that is longer on her right, and a long open one behind her.
The Tripo jacket it replaces had its long part crumpled round her neck, half a lining and torn holes.
Every layer is a sheet with an outside, an inside and a rim. Points go from the front edge on her right, round her back, to the front edge on her left.
Sizes are in the body sheet's measure: 1 pixel of the sheet is G, she is 200 tall with her hat. y is back, x is her left, z is up."""
import math, random
import numpy as np
from mathutils import Vector
from PIL import Image, ImageDraw
LAYERS = {
 # rows of points, top to hem. Each row: her right front edge ... back ... her left front edge
 'collar': dict(cols=24, rows=[2, 2], fold=0, thick=1.3, pts=[
  [(-5,-17,151),(-11,-15,157),(-14.5,-7,161),(-11,3,163),(0,7.5,164),(11,3,163),(14.5,-7,161),(11,-15,157),(5,-17,151)],
  [(-7,-20,149),(-16,-17,153),(-25.5,-7,157.5),(-17,7.5,156.5),(0,11.5,156),(17,7.5,156.5),(25.5,-7,157.5),(16,-17,153),(7,-20,149)],
  [(-10,-22.5,143),(-22,-18,140),(-32.5,-6,141),(-22,11,142),(0,16.5,143),(22,11,142),(32.5,-6,141),(22,-18,140),(10,-22.5,143)]]),
 'capelet': dict(cols=28, rows=[3, 3], fold=.5, thick=1.1, pts=[
  [(-3,-19,149),(-13,-16,150),(-20,-6,150),(-14,7,151),(0,10.5,152),(14,7,151),(20,-6,150),(13,-16,150),(3,-19,149)],
  [(-6,-22,141),(-26,-18,134),(-43,-7,129),(-25,13,135),(0,16.5,138),(21,12,138),(31,-5,138),(22,-18,136),(9,-22,136)],
  [(-10,-23,133),(-38,-18,116),(-67,-8,101),(-36,17,114),(-3,21,121),(23,17,123),(40,-4,126),(31,-17,121),(18,-23,116)]]),
 'long': dict(cols=32, rows=[2, 3, 4], fold=2.6, thick=1.0, pts=[
  [(-10,2,149),(-9.5,5,150),(-7,7.5,150),(-4,9,151),(0,9.5,151),(4,9,151),(7,7.5,150),(9.5,5,150),(10,2,149)],
  [(-20,7,118),(-18,12,118),(-14,15.5,118),(-8,17,118),(0,17.5,118),(8,17,118),(14,15,118),(18,11,118),(18,6,118)],
  [(-45,2,74),(-41,13,74),(-32,21,74),(-18,26,74),(0,28,74),(14,27,74),(25,22,74),(31,12,74),(25,-1,72)],
  [(-79,-10,33),(-66,9,28),(-48,24,25),(-28,34,24),(-6,39,24),(16,38,23),(34,30,22),(44,15,21),(31,-6,12)]])}
# where each layer's outside and inside are on the picture, 0 to 1
ROOM = {('collar', 0): (0, 0, .5, .2), ('collar', 1): (.5, 0, 1, .2), ('capelet', 0): (0, .2, .5, .46), ('capelet', 1): (.5, .2, 1, .46), ('long', 0): (0, .46, .5, 1), ('long', 1): (.5, .46, 1, 1)}
OUT = ('#191b20', '#2f333c'); NAVY = ('#06163a', '#0d2a66'); BLUE = ('#1a47ae', '#2c68f2'); EDGE = '#111316'; LINE = '#3a3e49' # cloth: deep in a fold, on top of a fold

FADE = .3                                                             # how blue the long part is at its hem. It fades out upward, gone at the middle

def spline(p, t):                                                     # a smooth line through points, t from 0 to 1
  n = len(p) - 1; f = min(n - 1e-6, max(0, t * n)); i = int(f); k = f - i; a, b, c, d = (np.array(p[min(n, max(0, j))], float) for j in (i - 1, i, i + 1, i + 2))
  return .5 * (2 * b + (c - a) * k + (2 * a - 5 * b + 4 * c - d) * k * k + (3 * b - a - 3 * c + d) * k ** 3)

def folds(name, seed=4):
  """the folds run down the cloth: how far a spot stands out, -1 to 1 and a bit, for u from 0 to 1. The shape and the picture both use it"""
  n = LAYERS[name]['cols'] // 2; rnd = random.Random(seed); a = [0] + [(1 if i % 2 else -1) * rnd.uniform(.6, 1.2) for i in range(1, n)] + [0]
  def f(u): x = min(n - 1e-6, max(0, u * n)); i = int(x); k = x - i; k = k * k * (3 - 2 * k); return a[i] * (1 - k) + a[i + 1] * k
  return f

def sheet(name, seed=4):
  """points[row][col], the rows' place from top (0) to hem (1), columns from 0 to 1"""
  L = LAYERS[name]; C, rnd = L['cols'], random.Random(seed); us = [c / C for c in range(C + 1)]; vs = []
  for i, r in enumerate(L['rows']): vs += [i + k / r for k in range(r)]
  vs.append(len(L['rows'])); top = len(L['rows']); G = []
  for v in vs:
    row = []
    for c, u in enumerate(us): row.append(spline([spline(q, u) for q in L['pts']], v / top))
    G.append(row)
  P = np.array(G)
  wave = folds(name)
  for r in range(1, len(vs)):                                         # folds stand out more toward the hem
    for c in range(1, C):
      t = P[r, min(C, c + 1)] - P[r, max(0, c - 1)]; n = np.array([-t[1], t[0], 0]); n /= np.linalg.norm(n) or 1
      if n @ np.array([P[r, c, 0], P[r, c, 1] + 5, 0]) < 0: n = -n
      P[r, c] += n * L['fold'] * (vs[r] / top) * wave(us[c])
  if name == 'long':                                                  # torn hem
    jag = [rnd.uniform(-3, 4) if 0 < c < C else 0 for c in range(0, C + 1, 2)]
    for c in range(C + 1):
      P[-1, c, 2] += (jag[c // 2] + jag[(c + 1) // 2]) / 2
      if c % 2: P[-1, c] += (P[-2, c] - P[-1, c]) * rnd.uniform(.35, .95) * (1 if us[c] < .3 or us[c] > .8 else .4) # a bite between two folds
  return P, [v / top for v in vs], us

def build(name):
  """verts, tris, uv of each tri, and what each vertex is: (layer, u, v)"""
  P, vs, us = sheet(name); R, C = P.shape[0], P.shape[1]; th = LAYERS[name]['thick']; rnd = random.Random(9)
  N = np.zeros_like(P)
  for r in range(R):
    for c in range(C):
      a = P[r, min(C - 1, c + 1)] - P[r, max(0, c - 1)]; b = P[min(R - 1, r + 1), c] - P[max(0, r - 1), c]; n = np.cross(a, b); N[r, c] = n / (np.linalg.norm(n) or 1)
  if (N * (P - P.mean((0, 1)) + [0, 0, 0]))[..., :2].sum() < 0: N = -N
  verts, tag, tris, uvs = [], [], [], []; soft = set()              # soft: the triangles of the cloth itself, shaded round. The rim stays sharp
  def room(s, u, v): x0, y0, x1, y1 = ROOM[name, s]; m = .012; return (x0 + m + (x1 - x0 - 2 * m) * u, y0 + m + (y1 - y0 - 2 * m) * v)
  idx = {}
  for s in (0, 1):
    for r in range(R):
      for c in range(C): idx[s, r, c] = len(verts); verts.append(Vector(P[r, c] - N[r, c] * th * s)); tag.append((name, us[c], vs[r]))
  def tri(a, b, c, want):                                             # each corner: (side, row, col)
    q = [a, b, c]; A, B, D = (verts[idx[k]] for k in q); n = (B - A).cross(D - A)
    if n.dot(want) < 0: q = [a, c, b]
    soft.add(len(tris))
    tris.append([idx[k] for k in q]); uvs.append([k[3] if len(k) > 3 else room(k[0], us[k[2]], vs[k[1]]) for k in q])
  for s in (0, 1):
    for r in range(R - 1):
      for c in range(C - 1):
        w = Vector(N[r, c] + N[r + 1, c] + N[r, c + 1] + N[r + 1, c + 1]) * (1 if s == 0 else -1); d = (r + c) % 2
        T = [((r, c), (r + 1, c), (r + 1, c + 1)), ((r, c), (r + 1, c + 1), (r, c + 1))] if d else [((r, c), (r + 1, c), (r, c + 1)), ((r + 1, c), (r + 1, c + 1), (r, c + 1))]
        for t in T:
          if name == 'long' and r == R - 2: continue
          tri(*[(s, *k) for k in t], w)
  idx0 = idx
  teeth = {}
  if name == 'long':                                                  # torn: the hem gets points and bites between the folds, most at both ends
    for c in range(C - 1):
      u = (us[c] + us[c + 1]) / 2; hard = 1 if u < .3 or u > .8 else .35; cuts = [(k, rnd.choice((0, 1)) * rnd.uniform(.35, .9)) for k in ((.48 if c % 2 else .56),)] if hard == 1 else []
      for s in (0, 1):
        teeth[s, c] = []
        for k, up in cuts:
          q = P[R - 1, c] * (1 - k) + P[R - 1, c + 1] * k; t = P[R - 2, c] * (1 - k) + P[R - 2, c + 1] * k; n = N[R - 1, c] * (1 - k) + N[R - 1, c + 1] * k; uu = us[c] * (1 - k) + us[c + 1] * k; vv = vs[-1] * (1 - up) + vs[-2] * up
          teeth[s, c].append((len(verts), room(s, uu, vv))); verts.append(Vector(q * (1 - up) + t * up - n * th * s)); tag.append((name, uu, vv))
  def rim(a, b, want):                                                # the edge of the cloth, in the color of the outside's border
    for t in (((0, *a), (0, *b), (1, *a)), ((0, *b), (1, *b), (1, *a))):
      q = [idx0[k] for k in t]; A, B, D = (verts[i] for i in q)
      if (B - A).cross(D - A).dot(want) < 0: q = [q[0], q[2], q[1]]
      tris.append(q); k = room(0, .5, .999); uvs.append([k, k, k])
  def face(q, uv, want):
    A, B, D = (verts[i] for i in q)
    if (B - A).cross(D - A).dot(want) < 0: q, uv = [q[0], q[2], q[1]], [uv[0], uv[2], uv[1]]
    tris.append(q); uvs.append(uv)
  dark = room(0, .5, .999)
  for c in range(C - 1):
    if name != 'long': rim((R - 1, c), (R - 1, c + 1), Vector(P[R - 1, c] - P[R - 2, c]))
    else:
      line = [[(idx0[s, R - 1, c], room(s, us[c], 1))] + teeth[s, c] + [(idx0[s, R - 1, c + 1], room(s, us[c + 1], 1))] for s in (0, 1)]; m = len(line[0]) // 2
      for s in (0, 1):
        w = Vector(N[R - 1, c] + N[R - 1, c + 1]) * (1 - 2 * s); a, b = (idx0[s, R - 2, c], room(s, us[c], vs[-2])), (idx0[s, R - 2, c + 1], room(s, us[c + 1], vs[-2])); fan = [(a, line[s][i], line[s][i + 1]) for i in range(m)] + [(a, line[s][m], b)] + [(b, line[s][i], line[s][i + 1]) for i in range(m, len(line[s]) - 1)]
        for f in fan: soft.add(len(tris)); face([q[0] for q in f], [q[1] for q in f], w)
      for i in range(len(line[0]) - 1):
        a, b, a2, b2 = line[0][i][0], line[0][i + 1][0], line[1][i][0], line[1][i + 1][0]; w = Vector(P[R - 1, c] - P[R - 2, c]); face([a, b, a2], [dark] * 3, w); face([b, b2, a2], [dark] * 3, w)
    rim((0, c), (0, c + 1), Vector(P[0, c] - P[1, c]))
  for r in range(R - 1): rim((r, 0), (r + 1, 0), Vector(P[r, 0] - P[r, 1])); rim((r, C - 1), (r + 1, C - 1), Vector(P[r, C - 1] - P[r, C - 2]))
  return verts, tris, uvs, tag, soft

def picture(size=1024):
  """soft cloth: light on top of the folds and dark between them, no hard patches"""
  S = size * 2; rgb = lambda h: np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], float); im = Image.new('RGB', (S, S), EDGE); d = ImageDraw.Draw(im)
  for name in LAYERS:
    wave = folds(name); rnd = random.Random(7); n = LAYERS[name]['cols'] // 2; some = [rnd.uniform(.15, 1) for _ in range(n + 1)]; deep = {'collar': .25, 'capelet': .6, 'long': 1}[name]
    for s in (0, 1):
      x0, y0, x1, y1 = (int(q * S) for q in ROOM[name, s]); m = .012 * S; at = lambda u, v: (x0 + m + (x1 - x0 - 2 * m) * u, y0 + m + (y1 - y0 - 2 * m) * v)
      u = np.clip((np.arange(x0, x1) - x0 - m) / (x1 - x0 - 2 * m), 0, 1); v = np.clip((np.arange(y0, y1) - y0 - m) / (y1 - y0 - 2 * m), 0, 1)[:, None]
      w = np.array([wave(x) * np.interp(x * n, range(n + 1), some) for x in u]) * (1 if s == 0 else -1)      # inside, a fold is the other way round
      k = np.clip(.5 + w * .4 * deep * np.minimum(1, v * 1.6) + .1 * (v - .5) * -1, 0, 1)[..., None]
      def paint(a, b): return Image.fromarray(np.uint8(rgb(a) + (rgb(b) - rgb(a)) * k))
      cloth = np.array(paint(*(OUT if s == 0 else NAVY)), float)
      if s == 0 and name == 'long': f = (np.clip((v - .45) / .55, 0, 1) ** 1.6 * FADE)[..., None]; cloth += (rgb(BLUE[0]) + (rgb(BLUE[1]) - rgb(BLUE[0])) * k - cloth) * f
      im.paste(Image.fromarray(np.uint8(cloth)), (x0, y0))
      if s == 1 and name == 'long':                                   # the bright blue that runs up the lining like a flame, in folds
        tips = [(.17, 1), (.24, .74), (.29, .82), (.38, .58), (.43, .66), (.5, .40), (.57, .62), (.62, .56), (.69, .76), (.74, .68), (.82, 1)]
        mask = Image.new('L', (x1 - x0, y1 - y0)); ImageDraw.Draw(mask).polygon([(p[0] - x0, p[1] - y0) for p in (at(*q) for q in tips)], fill=255); im.paste(paint(*BLUE), (x0, y0), mask)
      w = S * .006
      if s == 0:                                                      # a dark border with a thin light line beside it, as on the sheet
        for a, b, ix, iy in (((0, 0), (0, 1), 1, 0), ((1, 0), (1, 1), -1, 0), ((0, 1), (1, 1), 0, -1)):
          o = w * 1.9; p, q = at(*a), at(*b); d.line([(p[0] + ix * o, p[1] + iy * o), (q[0] + ix * o, q[1] + iy * o)], fill=LINE, width=int(w * .55)); d.line([p, q], fill=EDGE, width=int(w * 3.2))
      else:
        for a, b in (((0, 0), (0, 1)), ((1, 0), (1, 1))): d.line([at(*a), at(*b)], fill=EDGE, width=int(w * 2.4))
  return im.resize((size, size), Image.LANCZOS)

# ---------- on her, with bones ----------
CHAIN = {'long': ('tail', 4, 4), 'capelet': ('cape', 4, 2)}            # the bones' name, a chain at every fourth column, pieces in a chain
def put(rig, body, C, root='chest'):
  """puts the coat on her. C: size, at (left, back, up), pic (picture size).
  The long part hangs on tail<chain>_<n> and the shoulder cape on cape<chain>_<n>, both from her chest, public/tails.js swings them. Chains go from her left front edge round her back to the right one. The collar sits on her chest and shoulders."""
  import bpy, moves, os, tempfile
  put_ = lambda p: Vector(C['at']) + Vector(p) * C['size']; soft = lambda x: (lambda t: t * t * (3 - 2 * t))(min(1, max(0, x)))
  J = {b.name: rig.matrix_world @ b.head_local for b in rig.data.bones}; bones = []
  for name, (b, step, n) in CHAIN.items():
    L = LAYERS[name]; N = L['cols'] // step
    for c in range(N + 1):
      at = lambda v: put_(spline([spline(q, 1 - c / N) for q in L['pts']], v))
      bones += [(f'{b}{c}_{i}', f'{b}{c}_{i - 1}' if i else root, at(i / n)) for i in range(n)]
  moves.add_bones(rig, bones); parts = []; im = picture(C['pic']).transpose(Image.FLIP_TOP_BOTTOM); f = os.path.join(tempfile.mkdtemp(), 'cape.png'); im.save(f)
  mat = bpy.data.materials.new('cape'); mat.use_nodes = True; mat.use_backface_culling = True; nt = mat.node_tree; x = nt.nodes.new('ShaderNodeTexImage'); x.image = bpy.data.images.load(f); x.image.name = 'cape'; x.image.pack(); nt.links.new(x.outputs['Color'], nt.nodes['Principled BSDF'].inputs['Base Color']); Wi = rig.matrix_world.inverted()
  for name in LAYERS:
    verts, tris, uvs, tag, soft_ = build(name); me = bpy.data.meshes.new('cape_' + name); me.from_pydata([Wi @ put_(v) for v in verts], [], tris); o = bpy.data.objects.new('cape_' + name, me); bpy.context.scene.collection.objects.link(o); o.matrix_world = rig.matrix_world.copy(); me.materials.append(mat)
    uv = me.uv_layers.new(name=body.data.uv_layers.active.name)
    for p, q in zip(me.polygons, uvs):
      p.use_smooth = p.index in soft_
      for l, k in zip(p.loop_indices, q): uv.data[l].uv = k
    for i, (_, u, v) in enumerate(tag):
      w = {}; p = put_(verts[i]); k = 'L' if p.x > J[root].x else 'R'; far = soft((abs(p.x - J[root].x) / C['size'] - 9) / 14)
      if name == 'collar': w = {root: 1 - .5 * far, 'shoulder' + k: .5 * far}
      else:
        b, step, n = CHAIN[name]; N = LAYERS[name]['cols'] // step; f = (1 - u) * N; c = min(N - 1, int(f)); a = f - c; g = min(n - .5, max(0, v * n)); j = int(g + .5); m = g + .5 - j
        along = {j: m, j - 1: 1 - m} if 0 < j < n else {min(j, n - 1): 1}   # the middle of a bone follows that bone, a joint shares its two
        for c_, x_ in ((c, 1 - a), (c + 1, a)):
          for j_, y_ in along.items(): w[f'{b}{c_}_{j_}'] = x_ * y_
      w = dict(sorted(w.items(), key=lambda q: -q[1])[:4]); t = sum(w.values())
      for q, y in w.items():
        if y / t > .004: (o.vertex_groups.get(q) or o.vertex_groups.new(name=q)).add([i], y / t, 'REPLACE')
    parts.append(o)
  return parts
