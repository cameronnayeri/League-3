"""
Things a character carries, built from numbers in the tune file ("gear"). Used by prep.py for looks (--look).
Each thing hangs on its own bone and nothing in the clips moves it: public/human.js does that while playing.

bat      bone 'bat', standing up from the bottom of the knob, so the game knows its axis. rings: [how far along, how thick, part from here on]
satchel  bone 'satchel', where the bag hangs from its strap. at: [left, forward, up], size: [front to back, height, depth]
strap    lies on the coat and is skinned like the cloth under it. Only its two ends belong to the bag
parts    the number of each part, after the ones of the body, in the order of "paint". colors: one for each
"""
import bpy, math, json
from mathutils import Vector
from mathutils.bvhtree import BVHTree
import moves
V = moves.V

def make(rig, body, part, skip, t, look):
  vs, fs, ws, which, dark = [], [], [], [], []; P, C = t['parts'], t['colors']
  def face(ids, p): fs.append(tuple(ids)); which.append(P[p])
  def vert(p, w, ao=1.0): vs.append(p); ws.append(w); dark.append(ao); return len(vs) - 1
  # ---------- the bat ----------
  b = t['bat']; n = b['sides']; moves.add_bones(rig, [('bat', None, Vector((0, 0, 0)))]); rows = []
  for s, r, p in b['rings']: rows.append(([vert(Vector((math.cos((i + .5) / n * math.tau) * r, math.sin((i + .5) / n * math.tau) * r, s)), [('bat', 1)]) for i in range(n)], p))
  for (a, p), (c, _) in zip(rows, rows[1:]):
    for i in range(n): j = (i + 1) % n; face((a[i], a[j], c[j], c[i]), p)
  face(reversed(rows[0][0]), rows[0][1]); face(rows[-1][0], rows[-1][1])
  # ---------- the bag. Its outside points to his right ----------
  g = t['satchel']; at = V(g['at']); L, H, D = g['size']; moves.add_bones(rig, [('satchel', 'hips', at + Vector((0, 0, H * .5)))]); W = [('satchel', 1)]
  def box(cx, cz, x0, x1, l, h, cut, p, ao0=1, ao1=1, thin=1):        # a slab with its corners cut, standing on his side. x0 is against him
    ring = lambda x, k: [vert(at + Vector((-x, y * k, cz + z * k)), W, ao1 if z > 0 else ao0) for y, z in ((-l / 2 + cut, -h / 2), (l / 2 - cut, -h / 2), (l / 2, -h / 2 + cut), (l / 2, h / 2 - cut), (l / 2 - cut, h / 2), (-l / 2 + cut, h / 2), (-l / 2, h / 2 - cut), (-l / 2, -h / 2 + cut))]
    R = [ring(x0, thin), ring(x0 + (x1 - x0) * .72, 1), ring(x1, .9)]
    for a, c in zip(R, R[1:]):
      for i in range(8): j = (i + 1) % 8; face((a[j], a[i], c[i], c[j]), p)
    face(R[0], p); face(reversed(R[-1]), p)
  box(0, 0, -D / 2, D / 2, L, H, 2.6, 'bag', .55, .8); box(0, H * .2, D * .1, D / 2 + 1.9, L + 2, H * .66, 3, 'bag', .8, 1)
  c = [vert(at + Vector((-(D / 2 + x), math.cos(i / 7 * math.tau) * r, H * -.02 + math.sin(i / 7 * math.tau) * r)), W) for x, r in ((1.2, 3.1), (3.4, 2.4)) for i in range(7)]
  for i in range(7): j = (i + 1) % 7; face((c[j], c[i], c[i + 7], c[j + 7]), 'button')
  face(reversed(c[7:]), 'button')
  # ---------- the strap ----------
  me = body.data; mw = body.matrix_world; B = [mw @ v.co for v in me.vertices]; tri = [tuple(p.vertices) for p, q in zip(me.polygons, part) if q not in skip]; tree = BVHTree.FromPolygons(B, tri); names = {x.index: x.name for x in body.vertex_groups}
  def cloth(hit):                                    # the weights of the cloth right there
    p, _, i, _ = hit; d = [1 / max(.05, (B[k] - p).length) for k in tri[i]]; out = {}
    for k, w in zip(tri[i], d):
      for x in me.vertices[k].groups: out[names[x.group]] = out.get(names[x.group], 0) + x.weight * w / sum(d)
    top = sorted(out.items(), key=lambda q: -q[1])[:4]; s = sum(w for _, w in top); return [(n, w / s) for n, w in top]
  s = t['strap']; m, wide = s['pieces'], s['wide'] / 2; line = []; x0, x1, z0, z1 = s['over'], -s['side'], s['top'], s['low']
  for way in (1, -1):                                # up his front, then down his back
    row = []
    for i in range(m + 1):
      k = i / m; x = x1 + (x0 - x1) * k; z = z0 - (z0 - z1) * (1 - k) ** s.get('bend', 1); h = tree.ray_cast(Vector((x, -200 * way, z)), Vector((0, way, 0)))
      if h[0]: row.append((h[0], h[1] if h[1].y * way < 0 else -h[1], cloth(h)))
    line += row if way > 0 else row[::-1]
    if way > 0:
      for f in (-.5, 0, .5):                         # over the shoulder
        h = tree.ray_cast(Vector((x0 + 1, f * s['deep'], 200)), Vector((0, 0, -1)))
        if h[0]: line.append((h[0], h[1] if h[1].z > 0 else -h[1], cloth(h)))
  ends = [at + Vector((D * .1, sg * L * .42, H * .46)) for sg in (-1, 1)]; line = [(ends[0], Vector((-1, 0, 0)), W)] + line + [(ends[1], Vector((-1, 0, 0)), W)]
  for i in (1, 2, len(line) - 3, len(line) - 2):     # the pieces next to the bag swing along with it a little
    p, nn, w = line[i]; k = .4 if i in (1, len(line) - 2) else .15; line[i] = (p, nn, [(a, q * (1 - k)) for a, q in w][:3] + [('satchel', k)])
  def soft(i):                                       # the cloth has corners, a strap does not: every piece takes after its neighbours
    q = [j for j in (i - 1, i, i, i + 1) if 0 <= j < len(line)]; p = sum((line[j][0] for j in q), Vector()) / len(q); n = sum((line[j][1] for j in q), Vector()); n = n.normalized() if n.length > .01 else line[i][1]; w = {}
    for j in q:
      for a, x in line[j][2]: w[a] = w.get(a, 0) + x / len(q)
    top = sorted(w.items(), key=lambda x: -x[1])[:4]; s0 = sum(x for _, x in top); return (line[i][0] * .4 + p * .6 if (line[i][0] - p).dot(line[i][1]) < .5 else line[i][0], n, [(a, x / s0) for a, x in top])
  for _ in range(4): line = [line[0]] + [soft(i) for i in range(1, len(line) - 1)] + [line[-1]]
  rows = []
  for i, (p, nn, w) in enumerate(line):
    a, c = line[max(0, i - 1)][0], line[min(len(line) - 1, i + 1)][0]; side = (c - a).normalized().cross(nn).normalized(); o = nn * s['lift']
    rows.append([vert(p + side * wide * u + (o if u in (-1, 1) else o * 1.25) - (nn * (s['lift'] + 1.5) if edge else Vector()), w, .55 if edge else .95) for u, edge in ((-1, 1), (-1, 0), (0, 0), (1, 0), (1, 1))])
  for a, c in zip(rows, rows[1:]):
    for i in range(4): face((a[i], c[i], c[i + 1], a[i + 1]), 'strap')
  # ---------- one mesh, its colours painted on the points ----------
  mat = bpy.data.materials.new('gear'); mat.use_nodes = True; nt = mat.node_tree; q = nt.nodes.new('ShaderNodeVertexColor'); q.layer_name = 'Color'; nt.links.new(q.outputs['Color'], nt.nodes['Principled BSDF'].inputs['Base Color']); mat['look'] = look
  o = moves.piece(rig, 'gear', vs, fs, ws, [mat], [0] * len(fs)); md = o.data
  for p in md.polygons: p.use_smooth = False
  col = md.color_attributes.new('Color', 'FLOAT_COLOR', 'CORNER'); pa = md.attributes.new('_part', 'FLOAT', 'CORNER'); ao = md.attributes.new('_ao', 'FLOAT', 'POINT'); key = {v: k for k, v in P.items()}
  L_ = lambda h: [*[x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in [int(h.lstrip('#')[i:i + 2], 16) / 255 for i in (0, 2, 4)]], 1]
  for p, w in zip(md.polygons, which):
    for l in p.loop_indices: col.data[l].color = L_(C[key[w]]); pa.data[l].value = w
  for i, a in enumerate(dark): ao.data[i].value = a
  md.color_attributes.active_color = md.color_attributes['Color']
  o.parent = rig; o.matrix_parent_inverse = rig.matrix_world.inverted(); mod = o.modifiers.new('rig', 'ARMATURE'); mod.object = rig; return o
