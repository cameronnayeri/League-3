"""Boulder's ability pictures, modelled and lit in Blender (no picture from anywhere else in them):
    blender -b --factory-startup --python people/Clug/icons/boulder.py -- <folder> [passive q w e r]
Writes <folder>/boulder.<key>.png, 256 x 256. They go in people/Cameron/icons/pics, and people/Clug/icons/pack.js puts them in public/icons.js."""
import bpy, bmesh, math, os, random, sys
import numpy as np
from mathutils import Vector, Matrix, noise
args = sys.argv[sys.argv.index('--') + 1:]; OUT, KEYS = args[0], args[1:] or ['passive', 'q', 'w', 'e', 'r']
SIZE = 512
lin = lambda h: [((int(h[i:i + 2], 16) / 255 + .055) / 1.055) ** 2.4 if int(h[i:i + 2], 16) > 10 else int(h[i:i + 2], 16) / 3295 for i in (1, 3, 5)] + [1]

# ---------- materials ----------
def mat(name, build):
  m = bpy.data.materials.new(name); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); o = t.nodes.new('ShaderNodeOutputMaterial'); t.links.new(build(t), o.inputs[0]); return m
def glow(color, power): 
  def b(t): e = t.nodes.new('ShaderNodeEmission'); e.inputs[0].default_value = lin(color); e.inputs[1].default_value = power; return e.outputs[0]
  return mat('glow', b)
def stone(dark='#5b3a22', light='#c08a55', cracks=None, scale=1.6, wide=.035, metal=0):
  """stone with patches of light and dark. cracks: (color, power) glows out of the gaps"""
  def b(t):
    N, L = t.nodes.new, t.links.new; p = N('ShaderNodeBsdfPrincipled'); co = N('ShaderNodeTexCoord'); n = N('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 2.6; n.inputs['Detail'].default_value = 5; L(co.outputs['Object'], n.inputs['Vector'])
    r = N('ShaderNodeValToRGB'); r.color_ramp.elements[0].position = .36; r.color_ramp.elements[1].position = .62; r.color_ramp.elements[0].color = lin(dark); r.color_ramp.elements[1].color = lin(light); L(n.outputs[0], r.inputs[0]); L(r.outputs[0], p.inputs['Base Color'])
    p.inputs['Roughness'].default_value = .3 if metal else .72; p.inputs['Metallic'].default_value = metal
    if not cracks: return p.outputs[0]
    v = N('ShaderNodeTexVoronoi'); v.feature = 'DISTANCE_TO_EDGE'; v.inputs['Scale'].default_value = scale; w = N('ShaderNodeTexNoise'); w.inputs['Scale'].default_value = 3; mx = N('ShaderNodeVectorMath'); mx.operation = 'ADD'; sc = N('ShaderNodeVectorMath'); sc.operation = 'SCALE'; sc.inputs['Scale'].default_value = .35
    L(co.outputs['Object'], w.inputs['Vector']); L(w.outputs[1], sc.inputs[0]); L(co.outputs['Object'], mx.inputs[0]); L(sc.outputs[0], mx.inputs[1]); L(mx.outputs[0], v.inputs['Vector'])
    k = N('ShaderNodeMapRange'); k.inputs[1].default_value = wide; k.inputs[2].default_value = wide * .45; L(v.outputs[0], k.inputs[0])
    e = N('ShaderNodeEmission'); e.inputs[0].default_value = lin(cracks[0]); e.inputs[1].default_value = cracks[1]; s = N('ShaderNodeMixShader'); L(k.outputs[0], s.inputs[0]); L(p.outputs[0], s.inputs[1]); L(e.outputs[0], s.inputs[2]); return s.outputs[0]
  return mat('stone', b)

# ---------- shapes ----------
def obj(bm, m, bevel=.03):
  me = bpy.data.meshes.new('o'); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('o', me); bpy.context.collection.objects.link(o); me.materials.append(m)
  if bevel: b = o.modifiers.new('b', 'BEVEL'); b.width = bevel; b.segments = 2; b.limit_method = 'ANGLE'; b.angle_limit = .35
  return o
def chisel(bm, cuts, lo, hi, rnd):
  """flat sides, as if pieces had been knocked off"""
  for _ in range(cuts):
    d = Vector((rnd.gauss(0, 1), rnd.gauss(0, 1), rnd.gauss(0, 1))).normalized(); far = max(v.co.dot(d) for v in bm.verts) * rnd.uniform(lo, hi)
    r = bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=d * far, plane_no=d, clear_outer=True); e = [g for g in r['geom_cut'] if isinstance(g, bmesh.types.BMEdge)]
    if len(e) > 2: bmesh.ops.contextual_create(bm, geom=e)
def rock(seed, m, at=(0, 0, 0), r=1, cuts=34, stretch=(1, 1, 1), bevel=.03):
  rnd = random.Random(seed); bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=2, radius=1.15); chisel(bm, cuts, .8, .93, rnd)
  o = obj(bm, m, bevel); o.scale = [r * s for s in stretch]; o.location = at; o.rotation_euler = [rnd.uniform(0, 6) for _ in range(3)]; return o
def tooth(seed, m, at, wide, high, turn, tip=0):
  rnd = random.Random(seed); bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=7, radius1=1, radius2=.42, depth=2); 
  for v in bm.verts:
    v.co.z = v.co.z / 2 + .5; v.co.x *= rnd.uniform(.85, 1.1); v.co.y *= rnd.uniform(.8, 1.1)
    if v.co.z > .5: v.co.z += rnd.uniform(-.22, .16)
  chisel(bm, 7, .84, .95, rnd); o = obj(bm, m, .035); o.scale = (wide, wide, high); o.location = at; o.rotation_euler = (tip, 0, turn); return o
def cone(m, a, b, r0, r1=0, seg=5, bevel=0):
  a, b = Vector(a), Vector(b); bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r0, radius2=r1, depth=(b - a).length); o = obj(bm, m, bevel); o.location = (a + b) / 2; o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = (b - a).to_track_quat('Z', 'Y'); return o
def ribbon(m, line):
  """a flat blade facing the camera (which looks along +y): (x, z, width) and how far back"""
  bm = bmesh.new(); V = []
  for i, (x, y, z, w) in enumerate(line):
    a, b = line[max(0, i - 1)], line[min(len(line) - 1, i + 1)]; dx, dz = b[0] - a[0], b[2] - a[2]; l = math.hypot(dx, dz) or 1; V.append([bm.verts.new((x - dz / l * w * s, y, z + dx / l * w * s)) for s in (1, -1)])
  for (a, b), (c, d) in zip(V, V[1:]): bm.faces.new((a, b, d, c))
  return obj(bm, m, 0)
def chips(m, n, rnd, box, lo=.05, hi=.16):
  for i in range(n): rock(rnd.random(), m, [rnd.uniform(*q) for q in box], rnd.uniform(lo, hi), 9, bevel=.06)

# ---------- the stage ----------
def stage(inner, outer, mid=(0, 0), wide=4.2):
  bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.samples = 48; s.cycles.use_denoising = True; s.render.resolution_x = s.render.resolution_y = SIZE; s.view_settings.view_transform = 'Standard'; s.render.image_settings.file_format = 'PNG'
  w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; bg = w.node_tree.nodes.get('Background') or w.node_tree.nodes.new('ShaderNodeBackground'); bg.inputs[0].default_value = lin('#3a3040'); bg.inputs[1].default_value = .45
  c = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', c); bpy.context.collection.objects.link(co); c.type = 'ORTHO'; c.ortho_scale = 4; co.location = (0, -12, 0); co.rotation_euler = (math.pi / 2, 0, 0); s.camera = co
  def b(t): # a round light in the dark behind it
    N, L = t.nodes.new, t.links.new; g = N('ShaderNodeNewGeometry'); d = N('ShaderNodeVectorMath'); d.operation = 'DISTANCE'; d.inputs[1].default_value = (mid[0], 8, mid[1]); L(g.outputs['Position'], d.inputs[0]); n = N('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 1.1; n.inputs['Detail'].default_value = 6; L(g.outputs['Position'], n.inputs['Vector'])
    a = N('ShaderNodeMath'); a.operation = 'MULTIPLY_ADD'; a.inputs[1].default_value = 1.6; L(n.outputs[0], a.inputs[0]); L(d.outputs['Value'], a.inputs[2]); k = N('ShaderNodeMapRange'); k.inputs[1].default_value = .7; k.inputs[2].default_value = wide; L(a.outputs[0], k.inputs[0]); r = N('ShaderNodeValToRGB'); r.color_ramp.elements[0].color = lin(inner); r.color_ramp.elements[1].color = lin(outer); r.color_ramp.interpolation = 'EASE'; L(k.outputs[0], r.inputs[0]); e = N('ShaderNodeEmission'); L(r.outputs[0], e.inputs[0]); return e.outputs[0]
  bm = bmesh.new(); bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=9); o = obj(bm, mat('back', b), 0); o.rotation_euler = (math.pi / 2, 0, 0); o.location = (0, 8, 0)
  for a in ('diffuse', 'glossy'): setattr(o, 'visible_' + a, False)
  return s
def lamp(at, color, power, size=2):
  l = bpy.data.lights.new('l', 'AREA'); l.color = lin(color)[:3]; l.energy = power; l.size = size; o = bpy.data.objects.new('l', l); bpy.context.collection.objects.link(o); o.location = at; o.rotation_euler = (-Vector(at)).to_track_quat('-Z', 'Y').to_euler()
def lights(rim='#ff9a3c', front=1.0): lamp((-4, -6, 6), '#ffe9c8', 620 * front, 2); lamp((3, -8, 1), '#ffdcb0', 260 * front, 3); lamp((4, 4, 2), rim, 1100, 2); lamp((-3, 4, -3), rim, 500, 2)

def passive():                                       # Momentum: arrows of stone, each bigger and brighter than the one before
  stage('#c77a2a', '#1d120c', (.7, .5)); lights()
  for i, (x, s, p) in enumerate(((-1.12, .62, 1.2), (-.22, .85, 3), (.85, 1.12, 6))):
    m = stone(('#5b3a22', '#7a4e2c', '#9a663a')[i], ('#a87548', '#cf9760', '#f2c083')[i]); pts = [(-.62, -1), (0, -1), (.72, 0), (0, 1), (-.62, 1), (.06, 0)]
    for mm, k, y in ((m, 1, 0), (glow('#ffb03a', p * .8), 1.13, .42)):   # the arrow, and light round its edge
      bm = bmesh.new(); V = [[bm.verts.new((a * s * k + (k - 1) * -.05, b0, b * s * k)) for a, b in pts] for b0 in (-.28, .28)]
      for q in ((0, 1, 2, 5), (5, 2, 3, 4)): bm.faces.new([V[0][j] for j in q]); bm.faces.new([V[1][j] for j in reversed(q)])
      for j in range(6): n = (j + 1) % 6; bm.faces.new((V[0][j], V[1][j], V[1][n], V[0][n]))
      bmesh.ops.recalc_face_normals(bm, faces=bm.faces); o = obj(bm, mm, .07); o.location = (x + .1, i * -.3 + y, 0); o.rotation_euler = (0, -.32, .3)
  g = glow('#ffc870', 2.4); rnd = random.Random(4)
  for i in range(9): z = -1.7 + i * .42; x = rnd.uniform(-2.2, -1); l = rnd.uniform(.9, 1.9); ribbon(g, [(x, 1.2, z - .3 * 1, 0), (x + l, 1.2, z - .3 + l * .33, .035)])
  chips(stone(), 9, rnd, ((-2, 1.9), (-1, 1), (-1.9, 1.9)), .04, .1)
def q():                                             # a boulder that has just come off a wall
  stage('#b8763a', '#1b120d', (.4, .2)); lights(); m = stone('#6a4326', '#d3a06a')
  g = glow('#ffcf85', 2.2); h = glow('#d98a3e', 1.3)
  for o, w, mm, y in ((0, .5, h, 1.6), (.02, .2, g, 1.4)):    # its way: down onto the wall at the bottom, and up again
    ribbon(mm, [(-1.95, y, 1.55, .0), (-1.45, y, .3, w * .45), (-.98, y, -.92, w * .8)]); ribbon(mm, [(-1.02, y, -.98, w * .8), (-.3, y, -.45, w), (.6, y, .3, w * 1.1)])
  for i, (a, l) in enumerate(((150, .75), (120, .9), (95, .7), (180, .6), (20, .55), (45, .5))): a = math.radians(a); cone(glow('#ffe2ac', 4), (-1 + math.cos(a) * .2, .6, -1.15 + math.sin(a) * .2), (-1 + math.cos(a) * l, .6, -1.15 + math.sin(a) * l), .07)
  o = rock(3, m, (.52, 0, .32), 1.22, 40); rnd = random.Random(2); chips(m, 13, rnd, ((-1.9, -.2), (-.8, .5), (-1.6, -.2)), .06, .17)
  w = stone('#3f2a1c', '#7d5838')
  for i in range(6): rock(20 + i, w, (-2.1 + i * .82, .2, -2.02 - .1 * (i % 2)), .5, 16)
def w():                                             # the curved wall, cracked and about to burst
  stage('#e0852c', '#1b0f0a', (0, .1), 3.8); lights('#ffa040', 1.1)
  for i in range(5):
    a = (i - 2) * .62; x = math.sin(a) * 1.75; y = -math.cos(a) * 1.3 + 1.3; m = stone('#5f3c22', '#c98f59', ('#ffa53a', 4.5), .85, .026); tooth(5 + i * 3, m, (x, -y * -1 - .3, -1.5 + (.16 if i % 2 else 0)), .62, (1.95, 2.35, 3.0, 2.45, 2.0)[i], i * 1.3, .06)
  f = stone('#3a261a', '#75502f'); rnd = random.Random(9)
  for i in range(9): rock(40 + i, f, (-2 + i * .5, -1.1 + .3 * (i % 2), -1.78 - .08 * (i % 3)), rnd.uniform(.26, .42), 14)
  chips(stone(), 10, rnd, ((-1.9, 1.9), (-1.6, -.8), (-.9, 1.9)), .05, .12)
def e():                                             # the swing turns a boulder into a spiked one
  stage('#c4381c', '#1a0a0c', (.1, .1), 3.9); lights('#ff6a30', 1.15); core = stone('#4d2c1e', '#a56b41', ('#ff4a1c', 7), 1.7, .05); steel = stone('#8b97a6', '#f0f5fa', metal=.75); base = stone('#54341f', '#946340')
  rock(12, core, (0, 0, 0), .84, 36); n = 17
  for k in range(n):
    h = 1 - 2 * (k + .5) / n; r = math.sqrt(1 - h * h); a = k * 2.39996 + .5; d = Vector((math.cos(a) * r, h, math.sin(a) * r))
    if d.y > .55: continue
    cone(base, d * .68, d * 1.0, .27, .19, 6, .02); cone(steel, d * .96, d * 1.5, .2, 0, 5, .012)
  for rad, wd, mm, y, s in ((1.72, .26, glow('#ff7a2e', 1.7), 1.4, 0), (1.76, .1, glow('#fff0cc', 4), 1.3, .12)):   # the way his kick went, round it
    pts = 40; ribbon(mm, [(math.cos(t) * rad, y if math.sin(t) > -.4 else -1.7, math.sin(t) * rad * .92, wd * math.sin(j / pts * math.pi) ** .6 * (.25 + .75 * j / pts)) for j in range(pts + 1) for t in [3.9 - s - j / pts * 5.0]])
  chips(base, 8, random.Random(5), ((-1.9, 1.9), (-1, 0), (-1.9, 1.9)), .04, .1)
def r():                                             # the giant rock comes down
  stage('#f09a34', '#190e0b', (.1, -1.1), 3.6); lights('#ffb050', .95); m = stone('#55351f', '#bf8650', ('#ff9a30', 4.5), .7, .02)
  rock(31, m, (.12, 0, .55), 1.42, 46, (1, 1, .95)); g = glow('#ffd38a', 2.6); h = glow('#ff8a2c', 1.5)
  for x, l, w in ((-1.45, 1.5, .09), (-1.05, 1.1, .16), (1.35, 1.3, .13), (1.7, 1.6, .07), (-.55, .8, .1), (.8, .8, .12)): ribbon(h, [(x * .62, 1.4, -.35, w * 1.2), (x * .95, 1.4, .5, w * 2.2), (x * 1.13, 1.4, .3 + l * 1.35, 0)]); ribbon(g, [(x * .66, 1.3, -.2, w * .4), (x * .96, 1.3, .5, w * .9), (x * 1.12, 1.3, .3 + l, 0)])
  f = stone('#3a261a', '#7a5433'); rnd = random.Random(3)   # the street breaks up round the spot
  for i in range(11):
    a = math.pi * (i + .5) / 11; x = -math.cos(a) * 1.9; tall = .75 + .35 * rnd.random(); cone(f, (x * .72, -.6 - math.sin(a) * .3, -2.1), (x * 1.08, -.7, -2.1 + tall * (.75 + .5 * abs(x) / 2)), .3, .02, 5, .03)
  for rx, w in ((1.05, .05), (1.62, .035)): ribbon(glow('#fff0c0', 4), [(math.cos(t) * rx, .9, -1.45 + math.sin(t) * rx * .26, w) for t in [j / 48 * 2 * math.pi for j in range(49)]])
  chips(stone(), 12, rnd, ((-1.9, 1.9), (-1.4, -.6), (-1.3, 1.2)), .05, .13)

def blur(a, s):
  k = np.exp(-np.arange(-3 * s, 3 * s + 1) ** 2 / (2 * s * s)); k /= k.sum(); p = len(k) // 2
  for ax in (0, 1): a = np.apply_along_axis(lambda v: np.convolve(np.pad(v, p, 'edge'), k, 'valid'), ax, a)
  return a
def finish(raw, out):
  """glow round what is bright, darker corners, a little more contrast, half the size"""
  im = bpy.data.images.load(raw); n = im.size[0]; a = np.array(im.pixels[:]).reshape(n, n, 4)[..., :3]; hot = np.clip(a - .62, 0, 1) * 1.5; small = hot[::4, ::4]
  up = lambda x: np.repeat(np.repeat(x, 4, 0), 4, 1); a = a + blur(up(blur(small, 4)) * .55 + up(blur(small, 11)) * .8, 3); y, x = np.mgrid[0:n, 0:n] / n - .5
  a = np.clip(a * (1 - .75 * np.clip(np.hypot(x, y) - .36, 0, 1) ** 1.0 * 2)[..., None], 0, 1); a = a * .65 + (a * a * (3 - 2 * a)) * .35; g = a.mean(2, keepdims=True); a = np.clip(g + (a - g) * 1.12, 0, 1)
  a = a.reshape(n // 2, 2, n // 2, 2, 3).mean((1, 3)); o = bpy.data.images.new('o', n // 2, n // 2); o.pixels = np.dstack([a, np.ones(a.shape[:2])]).ravel().tolist(); o.filepath_raw = out; o.file_format = 'PNG'; o.save()
for key in KEYS:
  globals()[key](); s = bpy.context.scene; raw = os.path.join(OUT, key + '.raw.png'); s.render.filepath = raw; bpy.ops.render.render(write_still=True); finish(raw, os.path.join(OUT, 'boulder.' + key + '.png')); os.remove(raw); print('MADE', key)
