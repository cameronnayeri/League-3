"""Puts single moves from takes.py into the finished public/assets/ike.glb, without building him again (his raw model is not needed, only the take).
Run: python3 addtake.py <folder with the takes> vault backflip     Needs: pip install bpy numpy
A move that is already in there is replaced. Everything else in the file stays as it is, byte for byte. build.py makes the same moves from the same list."""
import bpy, json, os, struct, sys
import numpy as np
from mathutils import Matrix, Quaternion, Vector
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import takes
OUT = os.path.join(HERE, '..', '..', '..', 'public', 'assets', 'ike'); FPS = 60   # these moves are quick, so more pictures than his others
takes.RAW, names = os.path.abspath(sys.argv[1]), sys.argv[2:]; takes.MOVES = {n: takes.MOVES[n] for n in names}

raw = open(OUT + '.glb', 'rb').read(); n = struct.unpack('<I', raw[12:16])[0]; g = json.loads(raw[20:20 + n]); data = bytearray(raw[28 + n:])
num = {'SCALAR': 1, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}
def get(i):
  a = g['accessors'][i]; v = g['bufferViews'][a['bufferView']]; kind, most = {5126: ('<f4', 1), 5122: ('<i2', 32767), 5120: ('i1', 127)}[a['componentType']]; wide = num[a['type']]
  one = np.dtype(kind).itemsize * wide; step = v.get('byteStride', one); at = v.get('byteOffset', 0) + a.get('byteOffset', 0)
  return np.array([np.frombuffer(data, kind, wide, at + step * k) for k in range(a['count'])], 'f8') / most
def put(arr, kind):
  arr = np.asarray(arr, '<f4'); data.extend(b'\0' * (-len(data) % 4)); g['bufferViews'].append({'buffer': 0, 'byteOffset': len(data), 'byteLength': arr.nbytes}); data.extend(arr.tobytes())
  g['accessors'].append({'bufferView': len(g['bufferViews']) - 1, 'componentType': 5126, 'count': len(arr), 'type': kind, **({'min': [float(arr.min())], 'max': [float(arr.max())]} if kind == 'SCALAR' else {})}); return len(g['accessors']) - 1

bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; bpy.ops.import_scene.gltf(filepath=OUT + '.glb', bone_heuristic='BLENDER')
rig = next(o for o in bpy.data.objects if o.type == 'ARMATURE'); ad = rig.animation_data_create()
for t in list(ad.nla_tracks): ad.nla_tracks.remove(t)
act = next(a for a in bpy.data.actions if a.name.split('_')[0] == 'slash'); ad.action = act; ad.action_slot = act.slots[0]; sc.frame_set(0)   # his fist
fist = {b.name: b.matrix.to_3x3().normalized().to_quaternion() for b in rig.pose.bones}; ad.action = None
for b in rig.pose.bones: b.matrix_basis.identity()
bpy.context.view_layer.update(); R = {b.name: b.matrix_local.to_3x3().normalized() for b in rig.data.bones}
made = takes.clips(rig, sc, FPS, {'slash': {'poses': [(fist, None)]}})

Y = Matrix(((1, 0, 0), (0, 0, 1), (0, -1, 0)))   # Blender's z up to the file's y up
node = {q.get('name'): i for i, q in enumerate(g['nodes'])}; skin = g['skins'][0]; ibm = get(skin['inverseBindMatrices']); up = {c: i for i, q in enumerate(g['nodes']) for c in q.get('children', [])}
rest = {j: Matrix(ibm[k].reshape(4, 4).T.tolist()).inverted() for k, j in enumerate(skin['joints'])}; turn0 = {j: m.to_3x3().normalized() for j, m in rest.items()}
like = next(a for a in g['animations'] if a['name'] == 'kick'); first = {(c['target']['node'], c['target']['path']): get(like['samplers'][c['sampler']]['output'])[0] for c in like['channels']}
order = []
def walk(j): order.append(j); [walk(c) for c in g['nodes'][j].get('children', []) if c in rest]
walk(node['hips'])
for name, clip in made.items():
  P = clip['poses']; times = put([[i / FPS] for i in range(len(P))], 'SCALAR'); keys = {}
  for Q, hip in P:
    now = {}
    for j in order:
      b = g['nodes'][j]['name']; p = up[j]
      if b in Q:
        now[j] = Y @ (Q[b].to_matrix() @ R[b].transposed()) @ Y.transposed() @ turn0[j]
        q = ((now[p].transposed() if p in now else Matrix.Identity(3)) @ now[j]).to_quaternion(); q = [q.x, q.y, q.z, q.w]
      else:   # a prop or a finger tip: as in his kick
        f = first.get((j, 'rotation'), g['nodes'][j].get('rotation', [0, 0, 0, 1])); q = [float(x) for x in f]; now[j] = now[p] @ Quaternion((q[3], *q[:3])).to_matrix()
      l = keys.setdefault((j, 'rotation'), [])
      if l and sum(a * b for a, b in zip(l[-1], q)) < 0: q = [-x for x in q]
      l.append(q)
    keys.setdefault((node['hips'], 'translation'), []).append(list(Y @ hip))
  for (j, path), v in first.items(): keys.setdefault((j, path), [list(v)] * len(P))
  a = {'name': name, 'channels': [], 'samplers': []}
  for (j, path), v in keys.items():
    a['channels'].append({'sampler': len(a['samplers']), 'target': {'node': j, 'path': path}}); a['samplers'].append({'input': times, 'interpolation': 'LINEAR', 'output': put(v, 'VEC4' if path == 'rotation' else 'VEC3')})
  g['animations'] = [q for q in g['animations'] if q['name'] != name] + [a]
g['buffers'][0]['byteLength'] = len(data) + -len(data) % 4; data.extend(b'\0' * (-len(data) % 4)); j = json.dumps(g, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4)
open(OUT + '.glb', 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(j) + len(data)) + struct.pack('<I4s', len(j), b'JSON') + j + struct.pack('<I4s', len(data), b'BIN\0') + data)
info = json.load(open(OUT + '.json')); info['clips'] = sorted(q['name'] for q in g['animations']); info['events'].update({n: takes.MOVES[n]['hit'] for n in names}); json.dump(info, open(OUT + '.json', 'w'), indent=1)
print('ADDED', names, len(raw), '->', os.path.getsize(OUT + '.glb'))
