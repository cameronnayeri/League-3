"""Cuts the clips in a .glb to the part that is used, sets their speed, hides props when they are not held and packs the numbers small."""
import json, struct, numpy as np
KIND = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}; TYPE = {5126: '<f4', 5123: '<u2', 5122: '<i2', 5121: 'u1', 5125: '<u4'}
def read(f): b = open(f, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; return json.loads(b[20:20 + n]), b[28 + n:]
def get(j, B, i): a = j['accessors'][i]; v = j['bufferViews'][a['bufferView']]; return np.frombuffer(B, TYPE[a['componentType']], a['count'] * KIND[a['type']], v.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(a['count'], -1).astype(float)
def sample(t, v, xs, quat):
  if len(t) == 1: return np.repeat(v[:1], len(xs), 0)
  i = np.clip(np.searchsorted(t, xs, side='right') - 1, 0, len(t) - 2); u = np.clip((xs - t[i]) / np.maximum(1e-9, t[i + 1] - t[i]), 0, 1)[:, None]; a, b = v[i], v[i + 1].copy()
  if quat: b[(a * b).sum(1) < 0] *= -1
  o = a + (b - a) * u; return o / np.linalg.norm(o, axis=1, keepdims=True) if quat else o
def run(path, clips, made, T):
  j, B = read(path); out = bytearray(); views, accs, remap = [], [], {}
  def put(arr, comp, kind, norm=False, extra={}, target=None):
    while len(out) % 4: out.append(0)
    d = arr.astype(TYPE[comp]).tobytes(); views.append({'buffer': 0, 'byteOffset': len(out), 'byteLength': len(d), **({'target': target} if target else {})}); out.extend(d); accs.append({'bufferView': len(views) - 1, 'componentType': comp, 'count': len(arr), 'type': kind, **({'normalized': True} if norm else {}), **extra}); return len(accs) - 1
  def keep(i):  # meshes and skins go over unchanged
    if i not in remap: a = j['accessors'][i]; v = j['bufferViews'][a['bufferView']]; n = a['count'] * KIND[a['type']]; raw = np.frombuffer(B, TYPE[a['componentType']], n, v.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(a['count'], -1); remap[i] = put(raw, a['componentType'], a['type'], a.get('normalized', False), {k: a[k] for k in ('min', 'max') if k in a}, v.get('target'))
    return remap[i]
  for m in j['meshes']:
    for p in m['primitives']: p['attributes'] = {k: keep(v) for k, v in p['attributes'].items()}; p['indices'] = keep(p['indices'])
  for s in j.get('skins', []): s['inverseBindMatrices'] = keep(s['inverseBindMatrices'])
  nodes = {n.get('name'): i for i, n in enumerate(j['nodes'])}; anims, info = [], {}
  for a in j.get('animations', []):
    n = a['name'].removeprefix('use_'); c = clips.get(n) or made.get(n)
    if not c: continue
    fast = c['fps'] / 24; ch = {(q['target']['node'], q['target']['path']): (get(j, B, a['samplers'][q['sampler']]['input'])[:, 0] / fast, get(j, B, a['samplers'][q['sampler']]['output']) / (32767 if j['accessors'][a['samplers'][q['sampler']]['output']]['componentType'] == 5122 else 1)) for q in a['channels']}
    end = max(t[-1] for t, _ in ch.values()); t0, t1 = c.get('cut', [0, end]); t1 = min(t1, end); k = c.get('speed', 1); num = max(2, round((t1 - t0) / k * 30) + 1); ts = np.linspace(0, (t1 - t0) / k, num); xs = t0 + ts * k
    o = {'name': n, 'channels': [], 'samplers': []}; ti = put(ts[:, None], 5126, 'SCALAR', extra={'min': [0], 'max': [float(ts[-1])]}); info[n] = round(float(ts[-1]), 3); held = {p: q for p, q in T['props'].items()}
    def add(node, path_, v):
      still = np.abs(v - v[0]).max() < 1e-5; tt = put(np.zeros((1, 1)), 5126, 'SCALAR', extra={'min': [0], 'max': [0]}) if still else ti; v = v[:1] if still else v; s = put(np.round(v * 32767), 5122, 'VEC4', True) if path_ == 'rotation' else put(v, 5126, 'VEC3'); o['samplers'].append({'input': tt, 'output': s}); o['channels'].append({'sampler': len(o['samplers']) - 1, 'target': {'node': node, 'path': path_}})
    for (node, p), (t, v) in ch.items():
      name = j['nodes'][node].get('name', '')
      if name.startswith('fro') or ((name.rstrip('tip') in held or name in held) and name not in T.get('posed', ())) or (p == 'scale') or (p == 'translation' and name != 'hips' and name not in T.get('loose', ())): continue
      v = sample(t, v, xs, p == 'rotation')
      if p == 'translation' and c.get('inplace'):  # take the travel out of a run and put him back over his own feet
        v = v - np.linspace(0, 1, num)[:, None] * (v[-1] - v[0]); rest = np.array(j['nodes'][node]['translation']); side = np.array([1, 0, 1]) if abs(rest[1]) == abs(rest).max() else 1 - np.eye(3)[abs(rest).argmax()]; v = v - side * (v.mean(0) - rest)
      if c.get('loop'): m = min(num // 3, round(c['loop'] * 30)); w = np.linspace(0, 1, m)[:, None]; e, f = v[-m:], np.repeat(v[:1], m, 0); f = np.where((e * f).sum(1, keepdims=True) < 0, -f, f) if p == 'rotation' else f; v[-m:] = e + (f - e) * (w * w * (3 - 2 * w)); v = v / np.linalg.norm(v, axis=1, keepdims=True) if p == 'rotation' else v
      add(node, p, v)
    for p, q in held.items():  # shown: [from, to] in seconds of the finished clip, several if needed. Left out means the cigarette is always there and the can never
      spans = T['shown'].get(n, {}).get(p, [[0, 99]] if q.get('always') else []); s = np.array([max(.0, max([min(1, (x - a0 + .05) / .05, (b0 + .05 - x) / .05) for a0, b0 in spans] or [0])) for x in ts]); add(nodes[p], 'scale', np.repeat(np.clip(s, .001, 1)[:, None], 3, 1))
    anims.append(o)
  for im in j.get('images', []):
    v = j['bufferViews'][im['bufferView']]; d = B[v.get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']]
    while len(out) % 4: out.append(0)
    views.append({'buffer': 0, 'byteOffset': len(out), 'byteLength': len(d)}); out.extend(d); im['bufferView'] = len(views) - 1
  while len(out) % 4: out.append(0)
  j.update(animations=anims, accessors=accs, bufferViews=views, buffers=[{'byteLength': len(out)}]); s = json.dumps(j, separators=(',', ':')).encode(); s += b' ' * (-len(s) % 4)
  open(path, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(s) + len(out)) + struct.pack('<II', len(s), 0x4E4F534A) + s + struct.pack('<II', len(out), 0x004E4942) + bytes(out)); return info
