"""Builds the building pictures for the map from Cameron's Midjourney art.

Run `python3 make.py` in this folder. Reads the eight raw pictures in
people/Cameron/art/bld/ (kept off GitHub) and writes
public/assets/bld/<kind>.png (one atlas per building) and bld.json.

Each wall is cut out of its picture as a clean rectangle, from the ground
line to the top of the wall, corner to corner. Bits that stick out past the
box (awnings on the sides, the lantern, the taller block behind the garage)
are left out. Each wall gets two cuts: the renderer draws the left edge
once, repeats the middle, then draws the right edge once. The cuts are
picked where the picture matches best across the repeat.

Only PIL and numpy.
"""
import json
import os

import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.normpath(os.path.join(HERE, '..', '..', '..'))
RAW = os.path.join(ROOT, 'people', 'Cameron', 'art', 'bld')
OUT = os.path.join(ROOT, 'public', 'assets', 'bld')
PAD = 4

# Every rect is in pixels of the raw 1024 picture: [x0, y0, x1, y1], x1 and
# y1 not included. `lip` is how many pixels at the top of the rect stand
# above the roof (a parapet). `c0` and `c1` are the ranges the cut search
# looks in, `gap` the least width of the repeating middle.
KINDS = {
    'store': {
        'h': 230, 'roof': 'flat',
        'front': {'pic': 'store_front', 'rect': [70, 325, 956, 745], 'lip': 0,
                  'c0': [225, 340], 'c1': [690, 800], 'gap': 300},
        # x0 at 362: the awning and its shadow on the left are left out
        'side': {'pic': 'store_side', 'rect': [362, 376, 930, 716], 'lip': 0,
                 'c0': [380, 520], 'c1': [560, 720], 'gap': 100},
        # flat roof color: the teal lip along the top of the front
        'top': ('store_front', [120, 328, 900, 342]),
    },
    'cafe': {
        'h': 230, 'roof': 'flat',
        # the stone parapet (299 to 352) stands above the roof
        'front': {'pic': 'cafe_front', 'rect': [160, 299, 868, 788], 'lip': 53,
                  'c0': [300, 400], 'c1': [410, 520], 'gap': 55},
        # y0 at 340 leaves out the taller block at the front left, x0 at 236
        # the awning and the hanging cup
        'side': {'pic': 'cafe_side', 'rect': [236, 340, 880, 826], 'lip': 0,
                 'c0': [290, 450], 'c1': [470, 660], 'gap': 120},
        'top': ('cafe_front', [250, 334, 780, 348]),
    },
    'mech': {
        'h': 210, 'roof': 'flat',
        'front': {'pic': 'mechanic_front', 'rect': [97, 433, 926, 758], 'lip': 0,
                  'c0': [176, 232], 'c1': [495, 580], 'gap': 250},
        # y0 at 392 leaves out the taller block at the back right, x0 at 85
        # the signs hanging off the front corner
        'side': {'pic': 'mechanic_side', 'rect': [85, 392, 935, 773], 'lip': 0,
                 'c0': [430, 560], 'c1': [590, 780], 'gap': 100},
        'top': ('mechanic_front', [150, 440, 900, 460]),
        'sign': {'pic': 'mechanic_front', 'rect': [606, 309, 880, 425], 'lift': 6},
    },
    'house': {
        'h': 170, 'roof': 'gable', 'rise': 140, 'eave': 40,
        # from the stone step up to under the eaves; the shed on the left,
        # the hanging lantern and the mailbox on the right are left out
        'front': {'pic': 'house_front', 'rect': [158, 510, 866, 790], 'lip': 0,
                  'c0': [178, 232], 'c1': [388, 440], 'gap': 150},
        'side': {'pic': 'house_side', 'rect': [160, 538, 850, 740], 'lip': 0,
                 'c0': [300, 420], 'c1': [460, 700], 'gap': 120},
        'top': ('house_front', [300, 330, 700, 470]),
        # tiles: searched for their repeat inside this area of house_front
        'tiles': {'pic': 'house_front', 'area': [190, 318, 830, 480]},
        # the cream triangle: bottom corners on the wall top, apex at the ridge
        # measured in house_side: the cream starts on two straight lines from
        # the apex (425, 355), falling 0.63 px per px to the left and 0.47 to
        # the right; the wall top is at 537
        'gable': {'pic': 'house_side', 'left': 160, 'right': 850, 'base': 537,
                  'apex': [425, 355], 'slope': [0.63, 0.47], 'inset': 2,
                  'keep': [380, 470]},
    },
}


def load(name):
    return np.asarray(Image.open(os.path.join(RAW, name + '.png')).convert('RGB')).astype(np.float32)


# ---------- background removal: flood fill from the border ----------

def runs_reach(mask, reach):
    """Along each row: a run of mask pixels is reached if any pixel in it is."""
    prev = np.zeros_like(mask)
    prev[:, 1:] = mask[:, :-1]
    start = mask & ~prev
    ids = (np.cumsum(start.ravel()).reshape(mask.shape)) * mask
    hit = np.zeros(int(ids.max()) + 1, bool)
    hit[ids[reach & mask]] = True
    hit[0] = False
    return hit[ids]


def background(a, tol=16):
    """Alpha 0 for the grey background connected to the picture border."""
    edge = np.concatenate([a[:6].reshape(-1, 3), a[-6:].reshape(-1, 3),
                           a[:, :6].reshape(-1, 3), a[:, -6:].reshape(-1, 3)])
    bg = np.median(edge, 0)
    mask = np.abs(a - bg).max(2) <= tol
    reach = np.zeros_like(mask)
    reach[0], reach[-1], reach[:, 0], reach[:, -1] = mask[0], mask[-1], mask[:, 0], mask[:, -1]
    for _ in range(60):
        r = runs_reach(mask, reach)
        r = runs_reach(mask.T, r.T).T
        if (r == reach).all():
            break
        reach = r
    return reach, bg


# ---------- cuts ----------

def blur(a, k=2):
    out = a.copy()
    for ax in (0, 1):
        acc = np.zeros_like(out)
        for d in range(-k, k + 1):
            acc += np.roll(out, d, axis=ax)
        out = acc / (2 * k + 1)
    return out


def best_cut(img, c0r, c1r, gap, win=4):
    """img: the wall (rows x cols x 3) in rect coordinates. Ranges in rect x.
    Finds c0 < c1 where the columns around c0 look most like the columns
    around c1, so going from c1 back to c0 on the repeat hides the seam."""
    b = blur(img, 1)
    gx = np.abs(np.diff(b, axis=1)).mean(axis=(0, 2))
    best = None
    for c0 in range(c0r[0], c0r[1] + 1):
        A = b[:, c0 - win:c0 + win]
        for c1 in range(max(c1r[0], c0 + gap), c1r[1] + 1):
            B = b[:, c1 - win:c1 + win]
            d = np.abs(A - B).mean()
            # a little nudge toward plain wall over busy edges
            score = d + 0.15 * (gx[c0 - 2:c0 + 2].mean() + gx[c1 - 2:c1 + 2].mean())
            if best is None or score < best[0]:
                best = (score, c0, c1, d)
    return best


# ---------- tiles ----------

def period(profile, lo, hi):
    p = profile - profile.mean()
    best, bp = -1e9, lo
    for t in range(lo, hi + 1):
        c = (p[:-t] * p[t:]).mean() / (p[:-t].std() * p[t:].std() + 1e-6)
        if c > best:
            best, bp = c, t
    return bp


def tile_patch(a, area):
    x0, y0, x1, y1 = area
    reg = a[y0:y1, x0:x1].mean(2)
    # tile columns are the strongest repeat across, tile rows down
    px = period(np.abs(np.diff(reg, axis=1)).mean(0), 40, 80)
    py = period(np.abs(np.diff(reg, axis=0)).mean(1), 18, 40)
    nx, ny = 4, 4
    w, h = px * nx, py * ny
    # pick the window in the area that wraps around best (left matches right,
    # top matches bottom), searching over its offset
    best = None
    for oy in range(0, py):
        for ox in range(0, px, 2):
            X, Y = x0 + 10 + ox, y0 + 4 + oy
            if X + w + 1 > x1 or Y + h + 1 > y1:
                continue
            p = a[Y:Y + h + 1, X:X + w + 1]
            d = np.abs(p[:, 0] - p[:, -1]).mean() + np.abs(p[0] - p[-1]).mean()
            # orange and yellow spots repeat badly, so fewer is better
            spots = (p[..., 0] > p[..., 2]).mean()
            d += 400 * spots
            if best is None or d < best[0]:
                best = (d, X, Y)
    _, X, Y = best
    # cross fade a few pixels so the patch repeats without a hard line
    m = 6
    big = a[Y - m:Y + h + m, X - m:X + w + m].copy()
    patch = big[m:m + h, m:m + w].copy()
    for i in range(m):
        t = 0.5 * (1 - i / m)
        patch[:, i] = patch[:, i] * (1 - t) + big[m:m + h, m + w + i] * t
        patch[:, w - 1 - i] = patch[:, w - 1 - i] * (1 - t) + big[m:m + h, m - 1 - i] * t
    for i in range(m):
        t = 0.5 * (1 - i / m)
        patch[i] = patch[i] * (1 - t) + big[m + h + i, m:m + w] * t
        patch[h - 1 - i] = patch[h - 1 - i] * (1 - t) + big[m - 1 - i, m:m + w] * t
    # paint out the orange leaves and yellow chips: on a big roof every copy
    # of them would line up in a grid. Filled from the tiles around them,
    # wrapping round so the patch still repeats
    warm = patch[..., 0] - patch[..., 2]
    spot = (warm > np.median(warm) + 30) & (patch[..., 0] > 90)
    for _ in range(2):
        spot = spot | np.roll(spot, 1, 0) | np.roll(spot, -1, 0) | np.roll(spot, 1, 1) | np.roll(spot, -1, 1)
    known = ~spot
    for _ in range(40):
        if known.all():
            break
        acc = np.zeros_like(patch)
        cnt = np.zeros(known.shape, np.float32)
        for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)):
            k = np.roll(known, (dy, dx), (0, 1))
            acc += np.roll(patch, (dy, dx), (0, 1)) * k[..., None]
            cnt += k
        fill = ~known & (cnt > 0)
        patch[fill] = acc[fill] / cnt[fill][:, None]
        known = known | fill
    return patch, (X, Y, X + w, Y + h), (px, py, nx, ny)


# ---------- gable ----------

def gable(a, g):
    """The cream triangle from house_side, made even: the ridge moves to the
    middle and each column is stretched so the cream edge under the roof
    tiles lands on the triangle edge (the dark fascia and tiles drop out)."""
    lx, rx, by = g['left'], g['right'], g['base']
    ax, ay = g['apex']
    (k0, k1), (sl, sr) = g['keep'], g['slope']
    W, H = rx - lx, by - ay
    mid = W / 2
    # across: three straight pieces, the little window near the apex keeps
    # its own size
    src = np.array([lx, k0, ax, k1, rx], np.float32)
    dst = np.array([0, mid - (ax - k0), mid, mid + (k1 - ax), W], np.float32)
    u = np.arange(W) + 0.5
    sx = np.interp(u, dst, src)
    # where the cream starts in each picture column (two straight lines)
    yt = np.where(sx < ax, ay + (ax - sx) * sl, ay + (sx - ax) * sr) + g['inset']
    yt = np.clip(yt, ay, by - 1)
    v = np.arange(H)[:, None] + 0.5
    top = H * np.abs(u - mid) / mid
    t = np.clip((v - top) / np.maximum(H - top, 1e-3), 0, 1)
    sy = yt + t * (by - yt)
    sxx = np.broadcast_to(sx, sy.shape)
    # bilinear sample
    x0 = np.clip(np.floor(sxx - 0.5).astype(int), 0, a.shape[1] - 2)
    y0 = np.clip(np.floor(sy - 0.5).astype(int), 0, a.shape[0] - 2)
    fx = np.clip(sxx - 0.5 - x0, 0, 1)[..., None]
    fy = np.clip(sy - 0.5 - y0, 0, 1)[..., None]
    out = (a[y0, x0] * (1 - fx) * (1 - fy) + a[y0, x0 + 1] * fx * (1 - fy)
           + a[y0 + 1, x0] * (1 - fx) * fy + a[y0 + 1, x0 + 1] * fx * fy)
    # alpha: inside the triangle (apex at the middle top), 1 px soft edge
    alpha = np.clip(v - top + 0.5, 0, 1) * 255
    return out.astype(np.float32), alpha.astype(np.float32)


def bleed(rgb, alpha, n=8):
    """Spread color into the see through pixels so filtering shows no grey."""
    rgb = rgb.copy()
    known = alpha > 0
    for _ in range(n):
        acc = np.zeros_like(rgb)
        cnt = np.zeros(known.shape, np.float32)
        for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)):
            k = np.roll(known, (dy, dx), (0, 1))
            acc += np.roll(rgb, (dy, dx), (0, 1)) * k[..., None]
            cnt += k
        fill = ~known & (cnt > 0)
        rgb[fill] = acc[fill] / cnt[fill][:, None]
        known = known | fill
    rgb[~known] = rgb[alpha > 0].mean(0)
    return rgb


# ---------- packing ----------

def rgba(rgb, alpha=None):
    if alpha is None:
        alpha = np.full(rgb.shape[:2], 255, np.float32)
    return np.dstack([np.clip(rgb, 0, 255), alpha]).astype(np.uint8)


def pack(parts):
    """Stack the parts top to bottom, each with PAD pixels of its own edge
    repeated around it. Returns the atlas and each part's rect in it."""
    padded = [(k, np.pad(p, ((PAD, PAD), (PAD, PAD), (0, 0)), mode='edge')) for k, p in parts]
    W = max(p.shape[1] for _, p in padded)
    H = sum(p.shape[0] for _, p in padded)
    atlas = np.zeros((H, W, 4), np.uint8)
    rects, y = {}, 0
    for k, p in padded:
        h, w = p.shape[:2]
        atlas[y:y + h, 0:w] = p
        rects[k] = [PAD, y + PAD, w - PAD, y + h - PAD]
        y += h
    assert W <= 2048 and H <= 2048, (W, H)
    return atlas, rects


def main():
    os.makedirs(OUT, exist_ok=True)
    pics, bgs = {}, {}
    data, notes = {}, []
    for kind, K in KINDS.items():
        parts, meta = [], {}
        for face in ('front', 'side'):
            f = K[face]
            if f['pic'] not in pics:
                pics[f['pic']] = load(f['pic'])
                bgs[f['pic']] = background(pics[f['pic']])[0]
            a = pics[f['pic']]
            x0, y0, x1, y1 = f['rect']
            wall = a[y0:y1, x0:x1]
            grey = int(bgs[f['pic']][y0:y1, x0:x1].sum())
            score, c0, c1, d = best_cut(wall, [f['c0'][0] - x0, f['c0'][1] - x0],
                                        [f['c1'][0] - x0, f['c1'][1] - x0], f['gap'])
            parts.append((face, rgba(wall)))
            meta[face] = {'c': (c0, c1), 'd': d, 'lip': f['lip'], 'size': (x1 - x0, y1 - y0)}
            notes.append(f'{kind} {face}: cut at picture x {c0 + x0} and {c1 + x0} '
                         f'(diff {d:.1f}), background pixels inside the wall {grey}')
        if 'sign' in K:
            s = K['sign']
            a = pics[s['pic']]
            x0, y0, x1, y1 = s['rect']
            al = np.where(bgs[s['pic']][y0:y1, x0:x1], 0, 255).astype(np.float32)
            rgb = bleed(a[y0:y1, x0:x1], al)
            parts.append(('sign', rgba(rgb, al)))
        if 'tiles' in K:
            t = K['tiles']
            patch, where, per = tile_patch(load(t['pic']), t['area'])
            parts.append(('roofTex', rgba(patch)))
            notes.append(f'{kind} roof tiles: repeat {per[0]} x {per[1]} px, patch {where}')
            meta['tiles'] = (patch.shape[1], patch.shape[0])
        if 'gable' in K:
            g = K['gable']
            rgb, al = gable(load(g['pic']), g)
            parts.append(('gable', rgba(bleed(rgb, al), al)))
        atlas, rects = pack(parts)
        Image.fromarray(atlas).save(os.path.join(OUT, kind + '.png'), optimize=True)

        # sizes: one game unit per pixel scale for each picture, from the
        # wall height without its lip
        h = K['h']
        fw, fh = meta['front']['size']
        sw, sh = meta['side']['size']
        fs = h / (fh - meta['front']['lip'])
        ss = h / (sh - meta['side']['lip'])

        def face(name):
            r = rects[name]
            c0, c1 = meta[name]['c']
            return {'rect': r, 'cut': [r[0] + c0, r[0] + c1], 'top': meta[name]['lip']}

        tp, tr = K['top']
        tc = np.median(load(tp)[tr[1]:tr[3], tr[0]:tr[2]].reshape(-1, 3), 0) / 255
        out = {
            'w': int(round(fw * fs)), 'l': int(round(sw * ss)), 'h': h,
            'roof': K['roof'],
            'top': [round(float(v), 3) for v in tc],
            'atlas': [int(atlas.shape[1]), int(atlas.shape[0])],
            'front': face('front'), 'side': face('side'),
            'roofTex': None, 'gable': None, 'rise': 0, 'eave': 0, 'sign': None,
        }
        if 'tiles' in K:
            rise, eave = K['rise'], K['eave']
            slope = float(np.hypot(rise, out['l'] / 2 + eave))
            # the front picture shows the slope squashed to its height
            # (roof top 287 to eaves 503 in house_front); stretch rows back
            stretch = slope / (216 * fs)
            tw, th = meta['tiles']
            out['roofTex'] = {'rect': rects['roofTex'],
                              'tile': [round(tw * fs, 1), round(th * fs * stretch, 1)]}
            out['gable'] = {'rect': rects['gable']}
            out['rise'], out['eave'] = rise, eave
        if 'sign' in K:
            x0, y0, x1, y1 = K['sign']['rect']
            out['sign'] = {'rect': rects['sign'], 'w': int(round((x1 - x0) * fs)),
                           'h': int(round((y1 - y0) * fs)), 'lift': K['sign']['lift']}
        data[kind] = out

    with open(os.path.join(OUT, 'bld.json'), 'w') as fh:
        fh.write('{\n' + ',\n'.join(f'  "{k}": {json.dumps(v)}' for k, v in data.items()) + '\n}\n')
    for n in notes:
        print(n)


if __name__ == '__main__':
    main()
