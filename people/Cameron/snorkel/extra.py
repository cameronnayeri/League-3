"""Adds the moves to public/assets/snorkel.glb that need no raw files. whistle (left hand to her mouth, for W) is made by hand. The rest come from Cameron's text to motion clips
(takes/, read by take.py): attack (basic attack) and squirt (Q) like an Olympic pistol shooter, soak and soak2 (first two shots of R), ult (sniper shot, kneeling) and blast (E).
holds.json is how her hands sit on each gun, measured once on her old Mixamo moves. build.py and lowres.py run this at the end. On its own: python3 extra.py     Needs numpy and scipy."""
import json, os, struct, sys
import numpy as np
from scipy.spatial.transform import Rotation as Ro, Slerp
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [os.path.join(HERE, '..', 'clobber')]
from glb import G, T as KIND
ASSETS = os.path.join(HERE, '..', '..', '..', 'public', 'assets'); FILE = os.path.join(ASSETS, 'snorkel.glb')
EVENTS = {'attack': .13, 'squirt': .2, 'soak': .2, 'soak2': .2, 'ult': .55, 'whistle': .2, 'blast': .12}; OLD = ('wave', *EVENTS)   # when each one hits. wave was for her old W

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
idle = clip('idle'); PATHS = [(nodes[c['target']['node']]['name'], c['target']['path']) for c in next(a for a in j['animations'] if a['name'] == 'idle')['channels']]

def reach(W, to, out, k, s='L'):
  """a hand (the left one, or s) to a spot, elbow pointing out, k of the way there"""
  A, B, C = (W[b + s][0] for b in ('arm', 'fore', 'hand')); l1, l2 = np.linalg.norm(B - A), np.linalg.norm(C - B); tg = C + (to - C) * k; d = tg - A; L = min(np.linalg.norm(d), l1 + l2 - .05); u = d / np.linalg.norm(d)
  c = (l1 * l1 + L * L - l2 * l2) / (2 * L); h = np.sqrt(max(0, l1 * l1 - c * c)); f = (B - A) / l1 * (1 - k) + np.array(out, float) * k; f -= u * (f @ u); f /= np.linalg.norm(f)
  turn(W, 'arm' + s, swing(B - A, A + u * c + f * h - A)); turn(W, 'fore' + s, swing(W['hand' + s][0] - W['fore' + s][0], tg - W['fore' + s][0]))
MOUTH = np.array([2.2, 1.2, 12.5]); PALM = 5.5          # from the head bone. The hand bone is the wrist, so it stops short of that
def whistle(t):
  P = sample(idle, t); W = fk(P); k = curve(t, [(0, 0), (.15, 1), (.62, 1), (.95, 0)]); puff = curve(t, [(0, 0), (.16, -9), (.24, 12), (.5, 9), (.9, 0)])
  about(W, 'spine1', X, puff); about(W, 'head', X, -puff * .4 + curve(t, [(0, 0), (.16, -8), (.24, 6), (.5, 4), (.9, 0)]))
  head = W['head']; m = head[0] + (head[1] * REST['head'][1].inv()).apply(MOUTH); side = np.array([.75, -.6, .25]); reach(W, m + side / np.linalg.norm(side) * PALM, (.8, -.35, .1), k)
  a = W['handL'][0]; f = W['LeftHandMiddle1'][0] - a; turn(W, 'handL', Ro.from_rotvec(swing(f, m - a).as_rotvec() * k)); return local(W, P)
REST = fk(rest)
# ---------- blast, her E: the recoil throws her back with her legs in the air ----------
# The rules move her (0.29 s for the whole way, the page plays a move 1.25 times as fast after the hit), so the clip stays on the spot. She lands when the slide ends
TAKES = {n: json.load(open(os.path.join(HERE, 'takes', n + '.json'))) for n in ('blowback', 'aa', 'q', 'r12', 'r3')}; TAKE = TAKES['blowback']; HOLDS = json.load(open(os.path.join(HERE, 'holds.json')))
PLAN = [(0, 0), (.06, 1.2), (.12, 2.2), (.17, 5.5), (.23, 8), (.37, 11.5)]   # second of the move, picture of the take. Then straight into the landing, without the long flight in between
LAND = [(.37, 30.5), (.47, 33), (.54, 35.5), (.62, 38), (.86, 48)]
HOP = [(0, 0), (.12, 0), (.23, 1), (.33, .92), (.47, 0), (1, 0)]
HIGH, KICK, KNEE, BACK = 13, 20, 34, 12                 # how high she goes (her own units, 43 is her hips), in degrees: legs higher, knees straighter, chest further back
def straight(t, ks): return float(np.interp(t, [k[0] for k in ks], [k[1] for k in ks]))
NEXT = {f'{a}{s}': f'{b}{s}' for s in 'LR' for a, b in (('arm', 'fore'), ('fore', 'hand'), ('leg', 'shin'), ('shin', 'foot'), ('foot', 'toe'))}
FIX = {a: swing(REST[b][0] - REST[a][0], np.subtract(TAKE['rest'][b], TAKE['rest'][a])) for a, b in NEXT.items()}   # arms and legs that stand another way in the take
FIX.update({f'hand{s}': FIX[f'fore{s}'] for s in 'LR'}); FIX.update({f'toe{s}': FIX[f'foot{s}'] for s in 'LR'})
def picture(f, TAKE=TAKE):
  f = min(max(f, 0), len(TAKE['frames']) - 1.001); a = int(f); k = f - a; A, B = TAKE['frames'][a], TAKE['frames'][a + 1]
  D = {b: Slerp([0, 1], Ro.from_quat([A['turn'][b], B['turn'][b]]))(k) for b in A['turn']}; at = lambda n: np.array(A[n]) * (1 - k) + np.array(B[n]) * k; return D, at('hips') - (at('footL') + at('footR')) / 2
calm = sample(idle, 0)
def grip(gun): return {b: (calm[b][0], Ro.from_quat(q), calm[b][2]) for b, q in HOLDS[gun]['fingers'].items()}
hold = grip('pistol'); SOLE = min(REST[f'toe{s}'][0][1] for s in 'LR'); LEG = REST['hips'][0][1] / (TAKE['rest']['hips'][1] - TAKE['rest']['footL'][1] + .08)
def blast(t):
  D, off = picture(straight(t, PLAN)); m = curve(t, [(.33, 0), (.47, 1)])
  if m > 0: E, o2 = picture(straight(t, LAND)); D = {b: Slerp([0, 1], Ro.concatenate([D[b], E[b]]))(m) for b in D}; off = off * (1 - m) + o2 * m
  P = {b: calm[b] for b in order}
  for b in order:                                        # fingers and grip from her basic attack
    if 'Hand' in b: P[b] = hold[b]
  W = {}
  for b in order:
    p, r, _ = P[b]; w = W.get(par[b]); at = w[0] + w[1].apply(p) if w else REST['hips'][0].copy(); W[b] = (at, D[b] * FIX.get(b, Ro.identity()) * REST[b][1] if b in D and not b.startswith('hand') else w[1] * r)
  air = curve(t, HOP)
  for s, q in (('L', 1), ('R', .7)): about(W, 'leg' + s, X, -KICK * air * q); about(W, 'shin' + s, X, -KNEE * air * q)   # one leg a little higher than the other
  about(W, 'spine1', X, -BACK * air); about(W, 'head', X, BACK * air * .8)
  aim = curve(t, [(0, .4), (.08, 1), (.5, 1), (.72, .35), (.86, .2)]); reach(W, W['armR'][0] + np.array([5.5, -5, 20.]), (-.8, -.6, 0), aim * curve(t, [(.47, 1), (.6, .5)]), 'R'); barrel = W['pistol'][1].apply(HOLDS['pistol']['ahead']); turn(W, 'handR', Ro.from_rotvec(swing(barrel, np.array([0, .06, 1.])).as_rotvec() * aim))   # the gun looks where she shoots
  grip = W['handR'][0] + np.array([1.6, -1.2, .6]); reach(W, grip, (.7, -.7, 0), curve(t, [(0, .3), (.08, 1), (.5, 1), (.75, 0)]))   # the other hand holds on too
  low = min(W[f'toe{s}'][0][1] for s in 'LR')
  move = np.array([off[0] * LEG * (1 - air), SOLE - low if air <= 0 else max(SOLE - low, rise(t)), off[2] * LEG * (1 - air)])
  for b in order: W[b] = (W[b][0] + move, W[b][1])
  L = local(W, P); L['hips'] = (W['hips'][0], W['hips'][1], P['hips'][2]); return L
RISE = {}                                               # how far her hips drop with both feet on the street, at take off and landing
def rise(t): u = (t - .12) / .35; return (RISE.get(.12, 0) * (1 - u) + RISE.get(.47, 0) * u) + HIGH * curve(t, HOP)
for t in (.12, .47): RISE[t] = blast(t)['hips'][0][1] - REST['hips'][0][1]

# ---------- the shots. The body comes from a take, the gun goes exactly where it should point and her hands go on it ----------
IW = fk(calm); QUIET = {b: IW[b][1] for b in order}
def yaw(deg): return Ro.from_euler('y', deg, degrees=True)
def body(take, f, gun, side=0, rest_=0):
  """a picture of a take on her, turned side degrees to her left, rest_ of the way back to how she stands"""
  T = TAKES[take]; D, _ = picture(f, T); P = dict(calm); P.update(grip(gun)); P.update({b: (P[b][0], P[b][1], np.array(v)) for b, v in HOLDS[gun]['scale'].items()}); W = {}
  for b in order:
    p, r, _ = P[b]; w = W.get(par[b]); at = w[0] + w[1].apply(p) if w else REST['hips'][0].copy(); q = w[1] * r if w else r
    if b in D and not b.startswith('hand'): q = yaw(side) * D[b] * FIX.get(b, Ro.identity()) * REST[b][1]; q = Slerp([0, 1], Ro.concatenate([q, QUIET[b]]))(rest_) if rest_ else q
    W[b] = (at, q)
  return W, P
def ground(W, x=0, z=0):
  """the lowest foot or knee on the street, the rest follows"""
  low = min(min(W[f'toe{s}'][0][1] - SOLE, W[f'shin{s}'][0][1] - 4.5, W[f'foot{s}'][0][1] - 4) for s in 'LR'); m = np.array([x - W['hips'][0][0], -low, z - W['hips'][0][2]])
  for b in order: W[b] = (W[b][0] + m, W[b][1])
def face(W, k):
  """head toward the target, k of the way"""
  f = (W['head'][1] * REST['head'][1].inv()).apply([0, 0, 1]); a = np.degrees(np.arctan2(f[0], f[2])); about(W, 'neck', Y, -a * k * .4); about(W, 'head', Y, -a * k * .6)
  f = (W['head'][1] * REST['head'][1].inv()).apply([0, 0, 1]); about(W, 'head', X, np.degrees(np.arcsin(np.clip(f[1], -1, 1))) * k * .8)
def stance(gun, up_):
  """how the gun is turned when it points ahead and up_ degrees up"""
  h = HOLDS[gun]; a, u = np.array(h['ahead']), np.array(h['up']); q = np.radians(up_); A, U_ = np.array([0, np.sin(q), np.cos(q)]), np.array([0, np.cos(q), -np.sin(q)])
  return Ro.from_matrix(np.stack([np.cross(U_, A), U_, A], 1) @ np.stack([np.cross(u, a), u, a], 1).T)
def put(W, b, q): turn(W, b, q * W[b][1].inv())
def onto(W, gun, G, s, out, where=None):
  """hand s on the gun. G is where the gun is (spot, turn)"""
  o = HOLDS[gun]['on']['hand' + s]; reach(W, G[0] + G[1].apply(o['at']), out, 1, s); put(W, 'hand' + s, G[1] * Ro.from_quat(o['turn']))
def done(W, P): L = local(W, P); L['hips'] = (W['hips'][0], W['hips'][1], P['hips'][2]); return L
def side(take, f):                                       # how far to turn her so that the arm of this picture points ahead
  W, _ = body(take, f, 'pistol'); d = W['handR'][0] - W['armR'][0]; return -np.degrees(np.arctan2(d[0], d[2]))
def pistol(W, up_, k=1):
  """right arm locked straight, the pistol in line with it"""
  q = np.radians(up_); G = stance('pistol', up_); at = np.array(HOLDS['pistol']['on']['handR']['at']); far = np.linalg.norm(W['foreR'][0] - W['armR'][0]) + np.linalg.norm(W['handR'][0] - W['foreR'][0])
  reach(W, W['armR'][0] + np.array([0, np.sin(q), np.cos(q)]) * far * .985, (-.5, -1, 0), 1, 'R'); put(W, 'handR', G * Ro.from_quat(HOLDS['pistol']['on']['handR']['turn']))
def tucked(W):
  """left hand on her hip, elbow out behind her: she has all day"""
  q = W['hips'][1] * REST['hips'][1].inv(); reach(W, W['legL'][0] + q.apply([6.5, 9.5, 1.5]), q.apply([1, .1, -.7]), 1); a = W['handL'][0]; turn(W, 'handL', swing(W['LeftHandMiddle1'][0] - a, q.apply([-.35, -.5, .8])))
AAS, QS = side('aa', 20) + 14, side('q', 22) + 42        # a little further side on than the takes
def attack(t):
  W, P = body('aa', 1 + t * 30, 'pistol', AAS); kick = curve(t, [(.13, 0), (.17, 1), (.34, 0)]); about(W, 'spine1', X, -5 * kick); ground(W); face(W, .95)
  pistol(W, curve(t, [(0, -42), (.09, 0), (.13, 0), (.17, 22), (.38, 0), (.6, 0), (.73, -14)])); tucked(W); return done(W, P)
def squirt(t):
  W, P = body('q', straight(t, [(0, 15), (.1, 19), (.2, 22), (.27, 28), (.38, 33), (.6, 57), (.75, 60)]), 'pistol', QS); ground(W); face(W, .95)
  pistol(W, curve(t, [(0, -62), (.13, 0), (.2, 0), (.26, 56), (.35, 50), (.58, 4), (.75, -10)])); tucked(W); return done(W, P)
def rifle(W, P, at, up_):
  """the sniper with its grip at a spot, both hands on it"""
  G = stance('sniper', up_); G = (np.array(at, float) - G.apply(HOLDS['sniper']['on']['handR']['at']), G); onto(W, 'sniper', G, 'R', (-.8, -.6, -.2)); onto(W, 'sniper', G, 'L', (.6, -.8, 0))
  W['snipertip'] = (G[0] + G[1].apply(calm['snipertip'][0]), G[1] * calm['snipertip'][1]); W['sniper'] = G; L = done(W, P); c = W['chest']; L['sniper'] = (c[1].inv().apply(G[0] - c[0]), c[1].inv() * G[1], P['sniper'][2]); GAP.append(max(np.linalg.norm(W['hand' + s][0] - G[0] - G[1].apply(HOLDS['sniper']['on']['hand' + s]['at'])) for s in 'LR')); return L
GAP = []                                                # how far a hand is from where it should be, to check
def drift(f): a, b = (np.array(TAKES['r12']['frames'][int(i)]['hips']) for i in (0, min(59, f))); return (b - a) * LEG
def soak(t):
  """first shot of R, from the hip: it throws her a step back"""
  f = straight(t, [(0, 1), (.2, 3), (.27, 12), (.36, 17), (.5, 30), (.7, 43), (.85, 50)]); W, P = body('r12', f, 'sniper'); d = drift(f); ground(W, d[0], d[2]); face(W, .8)
  return rifle(W, P, W['hips'][0] + [-7, 6, 1 - 3 * curve(t, [(.2, 0), (.25, 1), (.5, 0)])], curve(t, [(0, -8), (.12, 0), (.2, 0), (.26, 20), (.42, 10), (.7, 0)]))
def soak2(t):
  """second shot: up at her chest, leaning in, feet planted"""
  f = straight(t, [(0, 1), (.2, 1), (.26, 6), (.34, 7), (.6, 2), (.75, 1)]); W, P = body('r12', f, 'sniper'); about(W, 'spine1', X, curve(t, [(0, 2), (.14, 13), (.2, 13), (.25, -6), (.5, 6), (.75, 2)])); d = drift(f); ground(W, d[0], d[2]); face(W, .9)
  return rifle(W, P, W['chest'][0] + [-6, 3, 8.5 - 3 * curve(t, [(.2, 0), (.24, 1), (.45, 0)])], curve(t, [(0, -14), (.12, 0), (.2, 0), (.25, 12), (.5, 0)]))
def sniper(t):
  """third shot: down on one knee, still, then one big kick"""
  W, P = body('r3', straight(t, [(0, 1), (.55, 40), (1.3, 88)]), 'sniper', 0, curve(t, [(0, .85), (.17, 0), (.88, 0), (1.2, .9)])); kick = curve(t, [(.55, 0), (.6, 1), (.68, .85), (.92, 0)]); about(W, 'spine', X, -13 * kick); about(W, 'chest', X, -6 * kick); ground(W); face(W, .95)
  return rifle(W, P, W['chest'][0] + [-6, 7, 12 - 4 * kick], curve(t, [(0, -24), (.2, 0), (.55, 0), (.6, 17), (.9, 0), (1.3, -14)]))
made = {'attack': (attack, .73), 'squirt': (squirt, .75), 'soak': (soak, .85), 'soak2': (soak2, .75), 'ult': (sniper, 1.3), 'blast': (blast, .86), 'whistle': (whistle, .95)}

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
paths = PATHS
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
print('hands off the sniper by at most', round(max(GAP), 2))
if '--gap' in sys.argv: print(np.round(GAP, 1).tolist())
