"""Makes the swirl strips for Eon's Q bolt: tex/Strip1.png, Strip2.png, Strip3.png.
2048 x 512, grayscale, tiling left to right. Three soft horizontal bands, twisted by three
vortices of alternating spin, their centres darkened into eye-shaped holes, the top and
bottom 15% faded to black, then a light blur. Plain Python, nothing to install.

    python make_strip.py            all three
    python make_strip.py 2          only Strip2
"""
import math, os, random, struct, sys, zlib

W, H = 2048, 512
HERE = os.path.dirname(os.path.abspath(__file__))

# each strip: random seed, and how big its three vortices are (radius in pixels)
STRIPS = {1: (11, (150, 105, 70), 1), 2: (23, (190, 120, 85), 1), 3: (37, (125, 95, 60), 1), 4: (51, (230, 170, 120), 2.2),
          5: (63, (210, 150, 110), 1.6, ((0.3, 9), (0.38, 14), (0.45, 8), (0.52, 12), (0.6, 7), (0.68, 11)))}  # then: how big the eye holes are, and optionally the bands (centre, thickness)


def make(seed, sizes, eyes=1, lines=None):
    rnd = random.Random(seed)
    # three bands: centre (part of the height), thickness (pixels), brightness, and a gentle wave that tiles (whole waves across the width)
    bands = []
    for c, th in (lines or zip((0.36, 0.5, 0.64), rnd.sample((18, 30, 46), 3))):
        bands.append((c * H + rnd.uniform(-12, 12), th, rnd.uniform(0.75, 1.0), rnd.choice((1, 2)), rnd.uniform(0, math.tau), rnd.uniform(6, 16)))
    # three vortices spaced unevenly, alternating spin
    gaps = [rnd.uniform(0.6, 1.4) for _ in range(3)]
    total, at, vort = sum(gaps), rnd.uniform(0, W), []
    for i, (g, r) in enumerate(zip(gaps, sizes)):
        vort.append((at % W, H * 0.5 + rnd.uniform(-30, 30), r, (1 if i % 2 == 0 else -1) * rnd.uniform(2.2, 3.2), rnd.uniform(-0.35, 0.35)))
        at += g / total * W

    def wrap(dx):  # shortest way around the seam
        return (dx + W / 2) % W - W / 2

    img = [0.0] * (W * H)
    for py in range(H):
        for px in range(W):
            x, y = float(px), float(py)
            # twist: each vortex turns the point around its centre, most near the middle
            for cx, cy, r, spin, _ in vort:
                dx, dy = wrap(x - cx), y - cy
                a = spin * math.exp(-(dx * dx + dy * dy) / (r * r))
                ca, sa = math.cos(a), math.sin(a)
                x, y = cx + dx * ca - dy * sa, cy + dx * sa + dy * ca
            v = 0.0
            for c, th, k, waves, ph, amp in bands:
                cy = c + amp * math.sin(math.tau * waves * x / W + ph)
                v += k * math.exp(-((y - cy) / th) ** 2)
            v = min(1.0, v)
            # eye-shaped holes at the vortex centres
            for cx, cy, r, _, tilt in vort:
                dx, dy = wrap(px - cx), py - cy
                ex, ey = dx * math.cos(tilt) + dy * math.sin(tilt), -dx * math.sin(tilt) + dy * math.cos(tilt)
                v *= 1.0 - 0.95 * math.exp(-((ex / (r * 0.5 * eyes)) ** 2 + (ey / (r * 0.2 * eyes)) ** 2))
            # top and bottom 15% fade to black
            f = py / (H - 1)
            v *= smooth(f / 0.15) * smooth((1 - f) / 0.15)
            img[py * W + px] = v
    return blur(blur(img, 3), 3)


def smooth(t):
    t = max(0.0, min(1.0, t))
    return t * t * (3 - 2 * t)


def blur(img, r):
    """box blur, wrapping left to right, clamped top and bottom. Twice makes it soft"""
    out, n = [0.0] * (W * H), 2 * r + 1
    for py in range(H):  # across, wrapping
        row = img[py * W:(py + 1) * W]
        s = sum(row[i % W] for i in range(-r, r + 1))
        for px in range(W):
            out[py * W + px] = s / n
            s += row[(px + r + 1) % W] - row[(px - r) % W]
    res = [0.0] * (W * H)
    for px in range(W):  # down, clamped
        col = [out[py * W + px] for py in range(H)]
        get = lambda i: col[min(H - 1, max(0, i))]
        s = sum(get(i) for i in range(-r, r + 1))
        for py in range(H):
            res[py * W + px] = s / n
            s += get(py + r + 1) - get(py - r)
    return res


def save(img, path):
    raw = b''.join(b'\x00' + bytes(max(0, min(255, int(img[py * W + px] * 255 + 0.5))) for px in range(W)) for py in range(H))
    chunk = lambda t, d: struct.pack('>I', len(d)) + t + d + struct.pack('>I', zlib.crc32(t + d) & 0xffffffff)
    with open(path, 'wb') as f:
        f.write(b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', struct.pack('>IIBBBBB', W, H, 8, 0, 0, 0, 0)) + chunk(b'IDAT', zlib.compress(raw, 9)) + chunk(b'IEND', b''))


if __name__ == '__main__':
    for k in ([int(a) for a in sys.argv[1:]] or STRIPS):
        save(make(*STRIPS[k]), os.path.join(HERE, 'tex', 'Strip%d.png' % k))
        print('tex/Strip%d.png' % k)
