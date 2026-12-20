"""Makes Smokey's cigarette and jerry can (public/assets/cigarette.glb and jerrycan.glb), the same two models as in Cameron's "Low poly 3D models" chat.
Run: python3 props.py   Needs numpy and pillow. Sizes are in metres: the game scales them."""
import numpy as np, json, struct, io, os
from PIL import Image
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'public', 'assets')

def glb(name, P, N, U, I, img, rough):
  bio = io.BytesIO(); img.save(bio, 'PNG'); P = np.array(P, '<f4'); bv = []; B = b''
  for k, x in enumerate([P.tobytes(), np.array(N, '<f4').tobytes(), np.array(U, '<f4').tobytes(), np.array(I, '<u2').tobytes(), bio.getvalue()]):
    d = {'buffer': 0, 'byteOffset': len(B), 'byteLength': len(x)}
    if k < 4: d['target'] = 34963 if k == 3 else 34962
    bv.append(d); B += x + b'\0' * (-len(x) % 4)
  ac = lambda b, ct, n, ty, **k: dict(bufferView=b, componentType=ct, count=n, type=ty, **k)
  g = {'asset': {'version': '2.0'}, 'scene': 0, 'scenes': [{'nodes': [0]}], 'nodes': [{'mesh': 0, 'name': name}],
       'meshes': [{'name': name, 'primitives': [{'attributes': {'POSITION': 0, 'NORMAL': 1, 'TEXCOORD_0': 2}, 'indices': 3, 'material': 0}]}],
       'materials': [{'name': name, 'pbrMetallicRoughness': {'baseColorTexture': {'index': 0}, 'metallicFactor': 0, 'roughnessFactor': rough}}],
       'textures': [{'source': 0, 'sampler': 0}], 'samplers': [{'magFilter': 9728, 'minFilter': 9728}], 'images': [{'bufferView': 4, 'mimeType': 'image/png'}],
       'accessors': [ac(0, 5126, len(P), 'VEC3', min=P.min(0).tolist(), max=P.max(0).tolist()), ac(1, 5126, len(P), 'VEC3'), ac(2, 5126, len(P), 'VEC2'), ac(3, 5123, len(I), 'SCALAR')],
       'bufferViews': bv, 'buffers': [{'byteLength': len(B)}]}
  j = json.dumps(g).encode(); j += b' ' * (-len(j) % 4)
  open(os.path.join(OUT, name + '.glb'), 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(j) + len(B)) + struct.pack('<II', len(j), 0x4E4F534A) + j + struct.pack('<II', len(B), 0x004E4942) + B)
  print(name, len(I) // 3, 'triangles', np.ptp(P, axis=0).round(3))

def flat(polys):  # [points, uvs] to triangles with hard edges
  P, N, U, I = [], [], [], []
  for p, u in polys:
    n = np.cross(p[1] - p[0], p[2] - p[0]); n /= np.linalg.norm(n); b = len(P); P += list(p); N += [n] * len(p); U += u
    for k in range(1, len(p) - 1): I += [b, b + k, b + k + 1]
  return P, N, U, I

def cigarette():
  rng = np.random.default_rng(4); W, H, PX = 256, 128, 3; L, R, FIL = 84, 4, 27
  t = np.zeros((H, W, 3), float) + np.array([236, 231, 220]); LW = L * PX; SH = R * PX; sh = 6 * SH; x0 = y0 = 2; f = FIL * PX
  for y in range(-2, sh + 2):
    for x in range(-2, LW + 2): t[y0 + y, x0 + x] = (205, 138, 72) if min(max(x, 0), LW - 1) / PX < FIL else (243, 240, 232)
  for _ in range(230):
    x = rng.integers(0, f - 4); y = rng.integers(0, sh); w = rng.integers(1, 4); t[y0 + y, x0 + x:x0 + x + w] = [(178, 108, 50), (226, 168, 104), (160, 92, 42)][rng.integers(0, 3)]
  t[y0 - 2:y0 + sh + 2, x0 + f - 5:x0 + f - 3] = (214, 170, 74); t[y0 - 2:y0 + sh + 2, x0 + f - 1:x0 + f] = (150, 88, 42)
  for x in range(f + 4, LW, 4): t[y0 - 2:y0 + sh + 2, x0 + x] -= 7
  t[y0 + SH // 2, x0 + f:x0 + LW] -= 16; t[y0 - 2:y0] = t[y0 + sh - 2:y0 + sh]; t[y0 + sh:y0 + sh + 2] = t[y0:y0 + 2]
  CY = 100; CF, CT = (20, CY), (60, CY); cr = R * PX; yy, xx = np.mgrid[0:H, 0:W]
  def hexd(cx, cy):
    dx, dy = (xx + .5 - cx) / cr, (yy + .5 - cy) / cr
    return np.max([dx * np.cos(a) + dy * np.sin(a) for a in np.radians(np.arange(30, 390, 60))], 0) / np.cos(np.pi / 6)
  d = hexd(*CF); m = d < 1.35; n = rng.random((H, W)); t[m] = (240, 232, 212); t[m & (n < .3)] = (224, 212, 186); t[m & (n > .9)] = (206, 190, 160); t[(d > .86) & m] = (190, 124, 62)
  d = hexd(*CT); m = d < 1.35; pal = np.array([(122, 74, 34), (156, 100, 48), (92, 54, 26), (184, 128, 66), (70, 40, 20)]); t[m] = pal[rng.integers(0, 5, m.sum())]; t[(d > .86) & m] = (243, 240, 232)
  # always lit: the burnt end is ash with a glowing edge
  t[y0 - 2:y0 + sh + 2, x0 + LW - 12:x0 + LW + 2] = (150, 146, 142); t[y0 - 2:y0 + sh + 2, x0 + LW - 17:x0 + LW - 12] = (255, 122, 30); t[y0 - 2:y0 + sh + 2, x0 + LW - 19:x0 + LW - 17] = (92, 60, 40); t[m] = (255, 110, 26); t[m & (n < .4)] = (255, 190, 70)
  a = np.radians(np.arange(6) * 60); r = R / 1000; h = L / 2000; ring = np.c_[np.cos(a) * r, np.sin(a) * r]; V = np.array([[-h, *p] for p in ring] + [[h, *p] for p in ring]); uv = lambda x, y: (x / W, y / H); polys = []
  for i in range(6):
    j = (i + 1) % 6; v0, v1 = y0 + i * SH, y0 + (i + 1) * SH; polys.append(([i, j, j + 6, i + 6], [uv(x0, v0), uv(x0, v1), uv(x0 + LW, v1), uv(x0 + LW, v0)]))
  cap = lambda c, k: uv(c[0] + cr * np.cos(a[k]), c[1] + cr * np.sin(a[k])); polys.append((list(range(5, -1, -1)), [cap(CF, k) for k in range(5, -1, -1)])); polys.append(([k + 6 for k in range(6)], [cap(CT, k) for k in range(6)])); out = []
  for vi, u in polys:
    p = V[vi]
    if np.cross(p[1] - p[0], p[2] - p[0]) @ p.mean(0) < 0: p, u = p[::-1], u[::-1]
    out.append((p, u))
  glb('cigarette', *flat(out), Image.fromarray(np.clip(t, 0, 255).astype('uint8')), .9)

def jerrycan():
  COL = [(184, 44, 34), (142, 32, 26), (48, 50, 48), (176, 52, 38)]; tex = np.zeros((16, 64, 3), 'uint8')  # body, X and handles, cap, lever
  for i, c in enumerate(COL): tex[:, i * 16:i * 16 + 16] = c
  polys = []
  def add(pts, col, inside):
    p = np.array(pts, float)
    if np.cross(p[1] - p[0], p[2] - p[0]) @ (p.mean(0) - inside) < 0: p = p[::-1]
    polys.append((p / 1000, [((col * 16 + 8) / 64, .5)] * len(p)))
  prof = np.array([(-147, 0), (147, 0), (172, 28), (172, 375), (90, 440), (-142, 440), (-172, 410), (-172, 28)], float)
  def inset(P, d):
    out = []
    for i in range(len(P)):
      a, b, c = P[i - 1], P[i], P[(i + 1) % len(P)]; u = (b - a) / np.linalg.norm(b - a); v = (c - b) / np.linalg.norm(c - b); nu, nv = np.array([-u[1], u[0]]), np.array([-v[1], v[0]]); out.append(np.linalg.solve(np.array([nu, nv]), [nu @ b + d, nv @ b + d]))
    return np.array(out)
  D, B = 82, 16; small = inset(prof, 14); ctr = np.array([0, 220, 0.]); rings = [np.c_[q, np.full(8, z)] for q, z in ((small, -D), (prof, -D + B), (prof, D - B), (small, D))]
  for a, b in zip(rings, rings[1:]):
    for i in range(8): j = (i + 1) % 8; add([a[i], a[j], b[j], b[i]], 0, ctr)
  add(rings[0], 0, ctr); add(rings[3], 0, ctr)
  c = np.array([0, 205.]); e1 = np.array([108, 145.]); e1 /= np.linalg.norm(e1); e2 = e1 * [-1, 1]; w, ln, h = 14, 180, 7; n1 = np.array([-e1[1], e1[0]]); n2 = np.array([-e2[1], e2[0]])
  mid = [np.linalg.solve(np.array([n1, n2]), [s[0] * w, s[1] * w]) for s in ((1, 1), (1, -1), (-1, -1), (-1, 1))]
  for sg in (1, -1):
    z0, z1 = sg * D, sg * (D + h); up = lambda p, z: (*(c + p), z); add([up(m, z1) for m in mid], 1, np.array([*c, 0]))
    for d, n in ((e1, n1), (-e1, n1), (e2, n2), (-e2, n2)):
      A = max([m for m in mid if abs(m @ n - w) < 1e-6], key=lambda m: m @ d); C = max([m for m in mid if abs(m @ n + w) < 1e-6], key=lambda m: m @ d); a1, c1 = d * ln + n * w, d * ln - n * w; ins = np.array([*(c + (A + C + a1 + c1) / 4), (z0 + z1) / 2])
      add([up(A, z1), up(a1, z1), up(c1, z1), up(C, z1)], 1, ins)
      for p, q in ((A, a1), (a1, c1), (c1, C)): add([up(p, z0), up(q, z0), up(q, z1), up(p, z1)], 1, ins)
  path = np.array([(-128, 432), (-108, 480), (48, 480), (68, 432)], float); r = 8; seg = np.diff(path, axis=0); seg /= np.linalg.norm(seg, axis=1)[:, None]; nn = np.c_[-seg[:, 1], seg[:, 0]]; off = [nn[0]] + [(nn[i] + nn[i + 1]) / (1 + nn[i] @ nn[i + 1]) for i in (0, 1)] + [nn[2]]
  for zc in (-44, 0, 44):
    sec = [[(*(p + s * r * o), zc + t * r) for s, t in ((1, 1), (1, -1), (-1, -1), (-1, 1))] for p, o in zip(path, off)]
    for a, b in zip(sec, sec[1:]):
      for i in range(4): j = (i + 1) % 4; add([a[i], a[j], b[j], b[i]], 1, np.mean(a + b, 0))
  T = np.array([82, -65, 0.]); T /= np.linalg.norm(T); N = np.array([-T[1], T[0], 0]); Z = np.array([0, 0, 1.]); O = np.array([131, 407.5, 0]); an = np.radians(np.arange(8) * 45 + 22.5); circ = lambda R, hh: [O + N * hh + R * (np.cos(q) * T + np.sin(q) * Z) for q in an]
  def tube(R, h0, h1, bot, col):
    a, b = circ(R, h0), circ(R, h1); ins = O + N * (h0 + h1) / 2
    for i in range(8): j = (i + 1) % 8; add([a[i], a[j], b[j], b[i]], col, ins)
    if bot: add(a, col, ins); add(b, col, ins)
  tube(28, -2, 14, False, 0); tube(38, 12, 32, True, 2); box = [O + T * (x + 4) + N * y + Z * z for x in (-46, 46) for y in (30, 40) for z in (-9, 9)]
  for f in ((0, 1, 3, 2), (4, 5, 7, 6), (0, 1, 5, 4), (2, 3, 7, 6), (0, 2, 6, 4), (1, 3, 7, 5)): add([box[i] for i in f], 3, np.mean(box, 0))
  glb('jerrycan', *flat(polys), Image.fromarray(tex), .8)

if __name__ == '__main__': cigarette(); jerrycan()
