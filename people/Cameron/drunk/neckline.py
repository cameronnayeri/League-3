"""The painted shadow and light on her skin just above her wrap, so it reads from the game's camera. build.py calls paint(). Only the picture changes, never her shape.
neckline in tune.json, in the size of the game: edge is the height of the wrap's edge, rise how far up the shadow goes, wide how wide it is at the wrap,
curve how far its two sides open towards the top, dark and light how strong, tone the color of the shadow (her own skin, deeper)"""
import numpy as np

def places(body, size, box):
  """for every pixel of the picture inside the box: where on her body it is"""
  P = np.array([body.matrix_world @ v.co for v in body.data.vertices]); uv = body.data.uv_layers.active.data; body.data.calc_loop_triangles(); out = []
  for t in body.data.loop_triangles:
    p = P[list(t.vertices)]
    if t.material_index or (p.max(0) < box[0]).any() or (p.min(0) > box[1]).any(): continue
    q = np.array([uv[i].uv for i in t.loops]) * size - .5; lo = np.floor(q.min(0)).astype(int) - 1; hi = np.ceil(q.max(0)).astype(int) + 2
    x, y = np.meshgrid(np.arange(lo[0], hi[0]), np.arange(lo[1], hi[1])); e, f = q[1] - q[0], q[2] - q[0]; d = e[0] * f[1] - e[1] * f[0]
    if abs(d) < 1e-9: continue
    a = ((x - q[0, 0]) * f[1] - (y - q[0, 1]) * f[0]) / d; b = ((y - q[0, 1]) * e[0] - (x - q[0, 0]) * e[1]) / d; m = 1.5 / max(1, abs(d) ** .5)
    ok = (a > -m) & (b > -m) & (a + b < 1 + m); a, b = a[ok], b[ok]                          # a little over the edge, so no seam shows
    out.append((y[ok] % size, x[ok] % size, p[0] + a[:, None] * (p[1] - p[0]) + b[:, None] * (p[2] - p[0])))
  y, x = (np.concatenate([o[i] for o in out]) for i in (0, 1)); p = np.concatenate([o[2] for o in out]); _, one = np.unique(y * size + x, return_index=True)
  return y[one], x[one], p[one]                                      # every pixel once

def paint(body, q, o):
  """q: the picture, size x size x 4"""
  y, x, p = places(body, q.shape[0], ((-16, -40, o['edge'] - 6), (16, 0, o['edge'] + 14))); c = q[y, x, :3]; front = p[:, 1] < 2
  soft = lambda t: (lambda t: t * t * (3 - 2 * t))(np.clip(t, 0, 1)); skin = soft((.68 - c[:, 2] / c[:, 0].clip(.01)) / .08) * soft((c[:, 0] - .3) / .1) * front * (p[:, 2] > o['edge'] - .6)   # the wrap is paler and lower, it stays as it is
  up = (p[:, 2] - o['edge']) / o['rise']; k = np.clip(up, 0, 1); a = np.abs(p[:, 0])
  line = soft(1 - a / (o['wide'] * (1 - k) + .05)) * soft((1 - up) / .5)                       # one clean line, thin at the top
  side = soft(1 - np.abs(a - o['curve'] * k ** 1.6) / (o['wide'] * 1.5)) * soft((1 - up) / .8) * .45   # and its softer sides, opening upwards
  light = soft(1 - np.hypot((a - o['curve'] * 1.25) / (o['curve'] * .8), (p[:, 2] - o['edge'] - o['rise'] * .25) / (o['rise'] * .55)))
  d = (np.maximum(line, side) * o['dark'] * skin)[:, None]; l = (light * o['light'] * skin)[:, None]
  c = c * (1 - l) + np.minimum(1, c * 1.12 + .05) * l; q[y, x, :3] = c * (1 - d) + c * np.array(o['tone']) * d
  print('neckline', int((d[:, 0] > .05).sum()), 'pixels darker')
