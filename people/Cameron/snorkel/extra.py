"""Adds two moves to public/assets/snorkel.glb that need no raw files: soak (the sniper already in both hands, for the first two shots of R)
and whistle (left hand to her mouth, for W). build.py runs it at the end. On its own: python3 extra.py     Needs numpy and scipy."""
import json, os, struct, sys
import numpy as np
from scipy.spatial.transform import Rotation as Ro, Slerp
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [os.path.join(HERE, '..', 'clobber')]
from glb import G, T as KIND
ASSETS = os.path.join(HERE, '..', '..', '..', 'public', 'assets'); FILE = os.path.join(ASSETS, 'snorkel.glb')
CUT = (.46, 1.12)                                       # which part of ult becomes soak
EVENTS = {'soak': round(.7 - CUT[0], 3), 'whistle': .2}; OLD = ('wave', 'soak', 'whistle')   # wave was for her old W

g = G(FILE); j = g.j; nodes = j['nodes']; idx = {n['name']: i for i, n in enumerate(nodes)}; bones = {nodes[i]['name'] for i in j['skins'][0]['joints']}
up = {c: i for i, n in enumerate(nodes) for c in n.get('children', [])}; order = []
def walk(i):
  if nodes[i]['name'] in bones: order.append(nodes[i]['name'])
  for c in nodes[i].get('children', []): walk(c)
walk(idx['Armature']); par = {b: nodes[up[idx[b]]]['name'] if nodes[up[idx[b]]]['name'] in bones else None for b in order}
rest = {b: (np.array(nodes[idx[b]].get('translation', [0, 0, 0]), float), Ro.from_quat(nodes[idx[b]].get('rotation', [0, 0, 0, 1])), np.array(nodes[idx[b]].get('scale', [1, 1, 1]), float)) for b in order}
def clip(n): a = next(a for a in j['animations'] if a['name'] == n); return {(nodes[c['target']['node']]['name'], c['target']['path']): (g.get(a['samplers'][c['sampler']]['input']), g.get(a['samplers'][c['sampler']]['output'])) for c in a['channels']}
def sample(ch, t):
  P = {}
  for b in order:
    p, r, s = rest[b]; lin = lambda k: np.array([np.interp(t, k[0], k[1][:, i]) for i in range(3)])
    if (b, 'translation') in ch: p = lin(ch[b, 'translation'])
    if (b, 'scale') in ch: s = lin(ch[b, 'scale'])
    if (b, 'rotation') in ch: k = ch[b, 'rotation']; r = Slerp(k[0], Ro.from_quat(k[1]))(np.clip(t, k[0][0], k[0][-1])) if len(k[0]) > 1 else Ro.from_quat(k[1][0])
    P[b] = (p, r, s)
  return P
def fk(P):
  W = {}
  for b in order: p, r, _ = P[b]; w = W.get(par[b]); W[b] = (w[0] + w[1].apply(p), w[1] * r) if w else (p.copy(), r)
  return W
def local(W, P): return {b: (P[b][0], W[par[b]][1].inv() * W[b][1] if par[b] else W[b][1], P[b][2]) for b in order}
def turn(W, b, q):                                      # a bone and everything on it
  o = W[b][0]; kids = {b}
  for c in order:
    if par[c] in kids: kids.add(c)
  for c in kids: W[c] = (o + q.apply(W[c][0] - o), q * W[c][1])
def about(W, b, axis, deg): turn(W, b, Ro.from_rotvec(np.radians(deg) * np.array(axis, float)))
def swing(v, w): v = v / np.linalg.norm(v); w = w / np.linalg.norm(w); x = np.cross(v, w); s = np.linalg.norm(x); return Ro.from_rotvec(x / (s + 1e-12) * np.arctan2(s, v @ w))
def curve(t, ks):
  if t <= ks[0][0]: return ks[0][1]
  for (a, x), (b, y) in zip(ks, ks[1:]):
    if t <= b: k = (t - a) / (b - a); k = k * k * (3 - 2 * k); return x + (y - x) * k
  return ks[-1][1]
X, Y, Z = (1, 0, 0), (0, 1, 0), (0, 0, 1)               # her left, up, forward
idle, ult = clip('idle'), clip('ult')

def reach(W, to, out, k):
  """left hand to a spot, elbow pointing out, k of the way there"""
  A, B, C = (W[b][0] for b in ('armL', 'foreL', 'handL')); l1, l2 = np.linalg.norm(B - A), np.linalg.norm(C - B); tg = C + (to - C) * k; d = tg - A; L = min(np.linalg.norm(d), l1 + l2 - .05); u = d / np.linalg.norm(d)
  c = (l1 * l1 + L * L - l2 * l2) / (2 * L); h = np.sqrt(max(0, l1 * l1 - c * c)); f = (B - A) / l1 * (1 - k) + np.array(out, float) * k; f -= u * (f @ u); f /= np.linalg.norm(f)
  turn(W, 'armL', swing(B - A, A + u * c + f * h - A)); turn(W, 'foreL', swing(W['handL'][0] - W['foreL'][0], tg - W['foreL'][0]))
MOUTH = np.array([2.2, 1.2, 12.5]); PALM = 5.5          # from the head bone. The hand bone is the wrist, so it stops short of that
def whistle(t):
  P = sample(idle, t); W = fk(P); k = curve(t, [(0, 0), (.15, 1), (.62, 1), (.95, 0)]); puff = curve(t, [(0, 0), (.16, -9), (.24, 12), (.5, 9), (.9, 0)])
  about(W, 'spine1', X, puff); about(W, 'head', X, -puff * .4 + curve(t, [(0, 0), (.16, -8), (.24, 6), (.5, 4), (.9, 0)]))
  head = W['head']; m = head[0] + (head[1] * REST['head'][1].inv()).apply(MOUTH); side = np.array([.75, -.6, .25]); reach(W, m + side / np.linalg.norm(side) * PALM, (.8, -.35, .1), k)
  a = W['handL'][0]; f = W['LeftHandMiddle1'][0] - a; turn(W, 'handL', Ro.from_rotvec(swing(f, m - a).as_rotvec() * k)); return local(W, P)
REST = fk(rest)
made = {'soak': (lambda t: sample(ult, CUT[0] + t), min(CUT[1], float(max(k[0][-1] for k in ult.values()))) - CUT[0]), 'whistle': (whistle, .95)}

# ---------- write it again: everything that is still used, then the new moves ----------
buf, views, accs, seen = bytearray(), [], [], {}
def lay(raw, **o):
  while len(buf) % 4: buf.append(0)
  views.append({'buffer': 0, 'byteOffset': len(buf), 'byteLength': len(raw), **o}); buf.extend(raw); return len(views) - 1
def keep(i):
  if i not in seen:
    a = dict(j['accessors'][i]); v = j['bufferViews'][a['bufferView']]; n = a['count'] * KIND[a['type']] * {5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4}[a['componentType']]; o = v.get('byteOffset', 0) + a.pop('byteOffset', 0); assert 'byteStride' not in v
    a['bufferView'] = lay(g.b[o:o + n], **{k: v[k] for k in ('target',) if k in v}); accs.append(a); seen[i] = len(accs) - 1
  return seen[i]
def add(a, kind, small=False, span=False):
  a = np.ascontiguousarray(np.round(np.clip(a, -1, 1) * 32767).astype('<i2') if small else np.asarray(a, '<f4')); accs.append({'bufferView': lay(a.tobytes()), 'componentType': 5122 if small else 5126, 'count': len(a), 'type': kind, **({'normalized': True} if small else {}), **({'min': [float(a.min())], 'max': [float(a.max())]} if span else {})}); return len(accs) - 1
for m in j['meshes']:
  for p in m['primitives']: p['attributes'] = {k: keep(v) for k, v in p['attributes'].items()}; p['indices'] = keep(p['indices'])
for s in j['skins']: s['inverseBindMatrices'] = keep(s['inverseBindMatrices'])
anims = [a for a in j['animations'] if a['name'] not in OLD]
for a in anims:
  for s in a['samplers']: s['input'] = keep(s['input']); s['output'] = keep(s['output'])
paths = [(nodes[c['target']['node']]['name'], c['target']['path']) for c in next(a for a in anims if a['name'] == 'ult')['channels']]
for n, (fn, long) in made.items():
  ts = np.linspace(0, long, round(long * 30) + 1); Ps = [fn(t) for t in ts]; every = add(ts, 'SCALAR', span=True); once = add(ts[:1], 'SCALAR', span=True); a = {'name': n, 'samplers': [], 'channels': []}
  for b, path in paths:
    v = np.array([P[b][1].as_quat() if path == 'rotation' else P[b][0 if path == 'translation' else 2] for P in Ps])
    if path == 'rotation':
      for i in range(1, len(v)):
        if v[i] @ v[i - 1] < 0: v[i] *= -1
    still = np.abs(v - v[0]).max() < 1e-5; a['channels'].append({'sampler': len(a['samplers']), 'target': {'node': idx[b], 'path': path}}); a['samplers'].append({'input': once if still else every, 'output': add(v[:1] if still else v, 'VEC4' if path == 'rotation' else 'VEC3', path == 'rotation'), 'interpolation': 'LINEAR'})
  anims.append(a)
for im in j['images']: v = j['bufferViews'][im['bufferView']]; o = v.get('byteOffset', 0); im['bufferView'] = lay(g.b[o:o + v['byteLength']])
while len(buf) % 4: buf.append(0)
j.update(animations=anims, accessors=accs, bufferViews=views, buffers=[{'byteLength': len(buf)}]); s = json.dumps(j, separators=(',', ':')).encode(); s += b' ' * (-len(s) % 4)
open(FILE, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(s) + len(buf)) + struct.pack('<II', len(s), 0x4E4F534A) + s + struct.pack('<II', len(buf), 0x004E4942) + bytes(buf))
f = os.path.join(ASSETS, 'snorkel.json'); i = json.load(open(f)); i['clips'] = sorted(a['name'] for a in anims); i['events'] = {**{k: v for k, v in i['events'].items() if k not in OLD}, **EVENTS}; json.dump(i, open(f, 'w'), indent=1)
print('extra', os.path.getsize(FILE), i['clips'], {b: REST[b][0].round(1).tolist() for b in ('head', 'handL', 'armL', 'HeadTop_End')})
