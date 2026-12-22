"""
Tools for a character that arrives as one welded mesh with one picture (Rodin), read from tools/blender/tune/<name>.json. Used by prep.py.

parts   what each triangle is made of, in this order. "is": its colour in the picture (yellow, blue, pale, dark), "where": [axis, from, to] in the raw file, axis x is measured from the middle.
        The number of a part is its place in the list. gfx.js shades each part by its own numbers ("paint" in a look)
rigid   parts that must never bend, and the bone they follow. The corners they share with the next part follow it too
brim    pulls a cap's brim in and up. long: 1 is unchanged. lift: how much it rises for each unit it stands out. from: where it starts (forward), above: only corners higher than this
clean   a picture with one flat colour for each part. Only thin painted lines (seams, soles) are kept from the shaded picture. colors: one for each part, lines: how strong the lines are, plain: parts without any, other: what a painted detail inside a part becomes
eyes    two small shapes on a face, each on its own bone (eyeL, eyeR), with other shapes to blend to. at: [out from the middle, up] as shares of the face, size: [wide, high] in game units,
        shapes: outlines of the left eye going round, 10 points, x toward the outside, -1 to 1. The first one is the resting shape
"""
import bpy, math, colorsys
import numpy as np
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree

def picture(path):
  img = bpy.data.images.load(path, check_existing=True); w, h = img.size; px = np.empty(w * h * 4, np.float32); img.pixels.foreach_get(px); return px.reshape(h, w, 4)[:, :, :3].copy()
def kinds(rgb):                                      # 0 dark, 1 yellow, 2 blue, 3 pale. For a whole picture at once
  mx, mn = rgb.max(-1), rgb.min(-1); sat = (mx - mn) / np.maximum(mx, 1e-5); r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]; k = np.zeros(mx.shape, np.int8)
  k[(mx > .5) & (sat < .5)] = 3; k[(r > g) & (g > b) & (sat > .55) & (mx > .4)] = 1; k[(b > g) & (g > r) & (sat > .2)] = 2; return k
KIND = {'dark': 0, 'yellow': 1, 'blue': 2, 'pale': 3}

def classify(body, rules, px):
  """Which part each triangle belongs to, by the colour most of it has in the picture."""
  me = body.data; uv = me.uv_layers.active.data; H, W = px.shape[:2]; K = kinds(px); out = []; mw = body.matrix_world
  s = [(a, b) for a in np.linspace(.08, .84, 7) for b in np.linspace(.08, .84, 7) if a + b < .95]
  for p in me.polygons:
    T = [uv[l].uv for l in p.loop_indices][:3]; v = [K[int((T[0].y * a + T[1].y * b + T[2].y * (1 - a - b)) * H) % H, int((T[0].x * a + T[1].x * b + T[2].x * (1 - a - b)) * W) % W] for a, b in s]
    k = np.bincount(v, minlength=4).argmax(); c = mw @ p.center; c = (abs(c.x), c.y, c.z); hit = None
    for i, r in enumerate(rules):
      if KIND[r['is']] != k: continue
      if all(lo <= c['xyz'.index(ax)] <= hi for ax, lo, hi in r.get('where', [])): hit = i; break
    out.append(hit)
  for _ in range(4):                                 # a triangle nothing fits takes what most of its neighbours are
    if None not in out: break
    by = {}
    for p, q in zip(me.polygons, out):
      for v in p.vertices: by.setdefault(v, []).append(q)
    for p in me.polygons:
      if out[p.index] is None: n = [q for v in p.vertices for q in by[v] if q is not None]; out[p.index] = max(set(n), key=n.count) if n else None
  return [q or 0 for q in out]
def corners(body, part, want):                       # every corner that touches one of these parts
  return {v for p, q in zip(body.data.polygons, part) if q in want for v in p.vertices}

def rigid(body, part, want, bone):
  vs = sorted(corners(body, part, want)); names = {g.index: g.name for g in body.vertex_groups}; off = 0
  for v in vs: off = max(off, sum(x.weight for x in body.data.vertices[v].groups if names[x.group] != bone))
  for g in body.vertex_groups: g.remove(vs)
  body.vertex_groups[bone].add(vs, 1, 'REPLACE'); return round(off, 3)

def brim(body, part, which, t):
  mw, inv = body.matrix_world, body.matrix_world.inverted(); y0 = -t['from']
  for v in corners(body, part, {which}):
    p = mw @ body.data.vertices[v].co
    if p.y < y0 and p.z > t['above']: d = y0 - p.y; p.y = y0 - d * t.get('long', 1); p.z += d * t.get('lift', 0); body.data.vertices[v].co = inv @ p

def number(body, part, ao=48, reach=60):
  """Writes for gfx.js: _part, what each triangle is, and _ao, how open each corner is to the sky, 0 to 1 (worked out in the resting pose)."""
  me = body.data; a = me.attributes.new('_part', 'FLOAT', 'CORNER')
  for p, q in zip(me.polygons, part):
    for l in p.loop_indices: a.data[l].value = q
  mw = body.matrix_world; V = [mw @ v.co for v in me.vertices]; tree = BVHTree.FromPolygons(V, [tuple(p.vertices) for p in me.polygons]); N = [Vector() for _ in V]
  for p in me.polygons:
    x, y, z = [V[i] for i in p.vertices[:3]]; n = (y - x).cross(z - x)
    for i in p.vertices: N[i] += n
  dirs = [Vector((math.sqrt(1 - z * z) * math.cos(i * 2.39996), math.sqrt(1 - z * z) * math.sin(i * 2.39996), z)) for i in range(ao * 2) for z in [1 - (i + .5) / ao]]
  b = me.attributes.new('_ao', 'FLOAT', 'POINT')
  for i, p in enumerate(V):
    n = N[i].normalized(); s = w = 0
    for d in dirs:
      c = d.dot(n)
      if c < .05: continue
      h = tree.ray_cast(p + n * .6, d, reach); w += c; s += c * (min(1, h[3] / reach) if h[0] else 1)
    b.data[i].value = s / max(w, 1e-6)

def blur(a, m, r):                                   # average over a square, only where m says so
  def box(q):
    for ax in (0, 1): q = np.pad(q, [(r + 1, r) if i == ax else (0, 0) for i in (0, 1)], mode='edge').cumsum(ax, dtype=np.float64); n = q.shape[ax]; q = (np.take(q, range(2 * r + 1, n), ax) - np.take(q, range(0, n - 2 * r - 1), ax))
    return q
  return box(a * m) / np.maximum(box(m.astype(np.float64)), 1e-6)
def lin(h): return [int(h.lstrip('#')[i:i + 2], 16) / 255 for i in (0, 2, 4)]
def clean(body, part, rules, base, shade, t, name):
  me = body.data; uv = me.uv_layers.active.data; H, W = base.shape[:2]; ids = np.full((H, W), -1, np.int16)
  for p, q in zip(me.polygons, part):                # which part owns each pixel
    T = [(uv[l].uv.x * W, uv[l].uv.y * H) for l in p.loop_indices][:3]; xs, ys = [c[0] for c in T], [c[1] for c in T]; x0, x1, y0, y1 = max(0, int(min(xs)) - 2), min(W, int(max(xs)) + 3), max(0, int(min(ys)) - 2), min(H, int(max(ys)) + 3)
    X, Y = np.meshgrid(np.arange(x0, x1) + .5, np.arange(y0, y1) + .5); (ax, ay), (bx, by), (cx, cy) = T; d = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy)
    if abs(d) < 1e-9: continue
    u = ((by - cy) * (X - cx) + (cx - bx) * (Y - cy)) / d; v = ((cy - ay) * (X - cx) + (ax - cx) * (Y - cy)) / d; g = 1.5 / math.sqrt(abs(d)); box = ids[y0:y1, x0:x1]; deep = (u >= 0) & (v >= 0) & (u + v <= 1); near = (u > -g) & (v > -g) & (u + v < 1 + g)
    box[deep] = q; box[near & (box < 0)] = q
  mine = ids >= 0
  for _ in range(24):                                # spread outward, so nothing bleeds in at the seams when the picture is drawn small
    gap = ids < 0
    if not gap.any(): break
    for ax, s in ((0, 1), (0, -1), (1, 1), (1, -1)): r = np.roll(ids, s, ax); f = (ids < 0) & (r >= 0); ids[f] = r[f]
  ids[ids < 0] = 0; K = kinds(base); own = np.array([KIND[r['is']] for r in rules])[ids]; out = np.array([lin(c) for c in t['colors']], np.float32)[ids]
  lum = shade @ np.array([.3, .59, .11], np.float32); keep = np.ones((H, W), np.float32)
  for k in range(4):                                 # thin lines: how much darker a pixel is than what is around it, among its own colour
    m = (K == k) & mine; keep[m] = (lum / np.maximum(blur(lum, m, t.get('blur', 22)), 1e-3))[m]
  keep = 1 - np.clip((1 - keep) - .05, 0, .5) * t.get('lines', 1); keep[np.isin(ids, t.get('plain', []))] = 1
  for a, k, col in t.get('other', []):               # a painted button or hole inside a part. Pixels at the edge of two parts are left alone
    m = (ids == a) & mine & (K == KIND[k]) & (blur((K == KIND[k]).astype(np.float32), ids == a, 5) > .5); out[m] = lin(col)
  img = bpy.data.images.new(name, W, H); px = np.ones((H, W, 4), np.float32); px[:, :, :3] = np.clip(out * keep[..., None], 0, 1); img.pixels.foreach_set(px.ravel()); img.update(); img.pack(); return img

def paint(body, img, look, name, smooth):
  """The one material. What gfx.js should know travels inside the .glb, as text."""
  m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; t = nt.nodes.new('ShaderNodeTexImage'); t.image = img; t.interpolation = 'Linear' if smooth else 'Closest'
  nt.links.new(t.outputs['Color'], nt.nodes['Principled BSDF'].inputs['Base Color'])
  if look: m['look'] = look
  body.data.materials.clear(); body.data.materials.append(m)

def eyes(rig, body, part, face, t):
  import moves
  me = body.data; mw = body.matrix_world; tri = [tuple(p.vertices) for p, q in zip(me.polygons, part) if q == face]; V = [mw @ v.co for v in me.vertices]; tree = BVHTree.FromPolygons(V, tri)
  F = [V[i] for i in {i for f in tri for i in f} if V[i].y < min(V[j].y for f in tri for j in f) + 12]   # the front of the face
  w, lo, hi = max(abs(p.x) for p in F), min(p.z for p in F), max(p.z for p in F); names = list(t['shapes']); out, deep = t.get('out', .5), t.get('deep', 1.6); sx, sz = t['size'][0] / 2, t['size'][1] / 2
  W = rig.matrix_world; vs, fs, ws, shapes, bones = [], [], [], {n: [] for n in names}, []
  for sg, side in ((1, 'L'), (-1, 'R')):
    x, z = sg * t['at'][0] * w, lo + (hi - lo) * t['at'][1]; hits = [tree.ray_cast(Vector((x + dx * sx, -500, z + dz * sz)), Vector((0, 1, 0))) for dx in (-.8, 0, .8) for dz in (-.6, 0, .6)]; hits = [h for h in hits if h[0]]
    if not hits: raise SystemExit('prep: the eyes miss the face')
    n = sum((h[1] if h[1].y < 0 else -h[1] for h in hits), Vector()).normalized(); up = (Vector((0, 0, 1)) - n * n.z).normalized(); right = up.cross(n); at = Vector((x, min(h[0].y for h in hits), z)); k = max((h[0] - at).dot(n) for h in hits); at = at + n * (k + out)        # just in front of the highest facet it covers
    bones.append((side, at, right, up, n)); a0 = len(vs); P = len(t['shapes'][names[0]])
    for layer in (0, 1):                             # a front and an edge going back into the face, so it reads as set in, not floating
      for i in range(P):
        for nm in names: px, pz = t['shapes'][nm][i]; g = 1 + .1 * layer; shapes[nm].append(at + right * (px * sg * sx * g) + up * (pz * sz * g) - n * deep * layer)
        vs.append(shapes[names[0]][-1]); ws.append([('eye' + side, 1)])
    ring = [a0 + i for i in range(P)] if sg < 0 else [a0 + i for i in reversed(range(P))]; fs.append(tuple(ring))
    for i in range(P): q, r = ring[i], ring[(i + 1) % P]; fs.append((r, q, q + P, r + P))
  o = moves.piece(rig, 'eyes', vs, fs, ws, [moves.paint('eyes', t.get('color', '#f6ead2'))], [0] * len(fs)); inv = o.matrix_world.inverted()
  o.shape_key_add(name='Basis')
  for nm in names[1:]:
    k = o.shape_key_add(name=nm); k.value = 0
    for i, p in enumerate(shapes[nm]): k.data[i].co = inv @ p
  bpy.ops.object.select_all(action='DESELECT'); rig.select_set(True); bpy.context.view_layer.objects.active = rig; bpy.ops.object.mode_set(mode='EDIT'); Wi = W.inverted(); R = Wi.to_3x3().normalized()
  for side, at, right, up, n in bones:               # the bone's own x, y and z are the eye's right, up and out
    b = rig.data.edit_bones.new('eye' + side); b.head = Wi @ at; b.tail = Wi @ (at + up * 4); m = Matrix((R @ right, R @ up, R @ n)).transposed().to_4x4(); m.translation = Wi @ at; b.matrix = m; b.parent = rig.data.edit_bones['head']; b.use_deform = True
  bpy.ops.object.mode_set(mode='OBJECT')
  o.parent = rig; o.matrix_parent_inverse = rig.matrix_world.inverted(); md = o.modifiers.new('rig', 'ARMATURE'); md.object = rig; return o
