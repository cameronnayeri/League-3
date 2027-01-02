"""Eon's clothes, lighter and with more contrast at game size, without Blender: python3 tools/recolor_eon.py [in.glb] [out.glb]
Changes only the picture inside public/assets/eon.glb: no mesh, bone or clip. Run it once on a model that comes fresh from npm run prep
(a second time does nothing: what is already colored is no longer dark gray). Where a spot of the picture sits on the body says what it is:
  the jacket         near black -> night blue
  the trousers       near black -> slate
  boots and gloves   near black -> leather, like his belt
Hair, face, scarf, shirt and belt stay. Folds keep their light and dark, only the deepest black is lifted. Needs Pillow and numpy."""
import io, json, struct, sys
from pathlib import Path
import numpy as np
from PIL import Image

SRC = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).resolve().parent.parent / 'public' / 'assets' / 'eon.glb'
OUT = Path(sys.argv[2]) if len(sys.argv) > 2 else SRC
COLORS = {'jacket': (62, 80, 134), 'trousers': (104, 112, 138), 'leather': (126, 82, 56)}  # sRGB, where a fold is at its usual light
BOOT = .22  # where the boots start, from the knee (0) to the ankle (1)
USUAL = 46  # how light the old cloth was there

d = SRC.read_bytes()
jl = struct.unpack_from('<I', d, 12)[0]
J = json.loads(d[20:20 + jl])
bl = struct.unpack_from('<I', d, 20 + jl)[0]
B = d[28 + jl:28 + jl + bl]
views = [B[v.get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']] for v in J['bufferViews']]
T = {5120: 'i1', 5121: 'u1', 5122: '<i2', 5123: '<u2', 5125: '<u4', 5126: '<f4'}; W = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}


def read(i):
    a = J['accessors'][i]; v = J['bufferViews'][a['bufferView']]; n = W[a['type']]; t = np.dtype(T[a['componentType']]); step = v.get('byteStride') or n * t.itemsize
    raw = views[a['bufferView']][a.get('byteOffset', 0):]
    out = np.stack([np.frombuffer(raw, t, n, k * step) for k in range(a['count'])]).astype(float)
    return out / np.iinfo(t).max if a.get('normalized') else out


names = [J['nodes'][n]['name'] for n in J['skins'][0]['joints']]
ibm = read(J['skins'][0]['inverseBindMatrices']).reshape(-1, 4, 4).transpose(0, 2, 1)
at = {n: np.linalg.inv(m)[:3, 3] for n, m in zip(names, ibm)}  # where each bone starts, standing still
SOFT = ('head', 'neck', 'scarf', 'bow', 'bolt')


def along(P, a, b): return (P - at[a]) @ (at[b] - at[a]) / ((at[b] - at[a]) @ (at[b] - at[a]))


def parts(P, bone):
    """what each spot P belongs to, near the bone that moves its triangle most"""
    b = bone.lower(); side = bone[-1] if bone[-1] in 'LR' else 'R' if bone.startswith('Right') else 'L'
    if any(q in b for q in SOFT): return np.zeros(len(P), int)
    if any(q in b for q in ('arm', 'fore', 'hand')): return np.where(along(P, 'fore' + side, 'hand' + side) > .3, 3, 1)
    if any(q in b for q in ('leg', 'shin', 'foot', 'toe')): return np.where(along(P, 'shin' + side, 'foot' + side) > BOOT, 3, 2)
    return np.full(len(P), 2 if b == 'hips' else 1)


iv = J['images'][0]['bufferView']
im = Image.open(io.BytesIO(views[iv])).convert('RGB'); w, h = im.size
F = 4  # each pixel is looked at in 4 by 4 spots
who = np.full((h * F, w * F), -1)
for mesh in J['meshes']:
    for p in mesh['primitives']:
        A = p['attributes']
        if 'JOINTS_0' not in A or 'TEXCOORD_0' not in A: continue
        pos, uv, jo, we, ix = read(A['POSITION']), read(A['TEXCOORD_0']) * (w * F, h * F), read(A['JOINTS_0']), read(A['WEIGHTS_0']), read(p['indices']).astype(int).reshape(-1, 3)
        for t in ix:
            sums = {}
            for v in t:
                for j, k in zip(jo[v], we[v]): sums[names[int(j)]] = sums.get(names[int(j)], 0) + k
            a, b, c = uv[t]; x0, y0 = np.floor(uv[t].min(0)).astype(int); x1, y1 = np.ceil(uv[t].max(0)).astype(int)
            X, Y = np.meshgrid(np.arange(max(0, x0), min(w * F, x1 + 1)), np.arange(max(0, y0), min(h * F, y1 + 1))); X, Y = X.ravel(), Y.ravel()
            det = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])
            if abs(det) < 1e-9 or not len(X): continue
            m = ((X + .5 - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (Y + .5 - a[1])) / det; n = ((b[0] - a[0]) * (Y + .5 - a[1]) - (X + .5 - a[0]) * (b[1] - a[1])) / det
            on = (m >= -.02) & (n >= -.02) & (m + n <= 1.02)
            if on.any(): who[Y[on], X[on]] = parts(pos[t[0]] + m[on, None] * (pos[t[1]] - pos[t[0]]) + n[on, None] * (pos[t[2]] - pos[t[0]]), max(sums, key=sums.get))
px = np.array(im).astype(float); new = px.copy(); n = 0
for y in range(h):
    for x in range(w):
        c = who[y * 4:y * 4 + 4, x * 4:x * 4 + 4].ravel(); c = c[c >= 0]
        if not len(c): continue
        k = np.bincount(c).argmax(); r, g, b = px[y, x]
        if k == 0 or max(r, g, b) > 92 or max(r, g, b) - min(r, g, b) > 24: continue  # skin, white, scarf, belt
        light = (r + g + b) / 3 / USUAL
        new[y, x] = np.clip(np.array(list(COLORS.values())[k - 1]) * (.5 + .5 * light), 0, 255); n += 1
buf = io.BytesIO(); Image.fromarray(new.round().astype('uint8')).save(buf, 'PNG'); views[iv] = buf.getvalue()

out = bytearray()
for v, q in zip(J['bufferViews'], views):
    out += b'\0' * (-len(out) % 4); v['byteOffset'] = len(out); v['byteLength'] = len(q); out += q
out += b'\0' * (-len(out) % 4); J['buffers'][0]['byteLength'] = len(out)
js = json.dumps(J, separators=(',', ':')).encode(); js += b' ' * (-len(js) % 4)
OUT.write_bytes(struct.pack('<III', 0x46546C67, 2, 28 + len(js) + len(out)) + struct.pack('<II', len(js), 0x4E4F534A) + js + struct.pack('<II', len(out), 0x004E4942) + bytes(out))
print(OUT.name, n, 'pixels')
