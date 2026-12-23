# says which part of a champion's picture is what (coat, gloves, boots ...), for the chromas in public/chromas.js.
#   python3 people/Cameron/chroma/mask.py           writes public/assets/chroma/<key>.<n>.png for the champions below (n: which of his pictures)
#   python3 people/Cameron/chroma/mask.py look      also writes look.<key>.<n>.png next to this file, every part in its own color, to check by eye (kept off GitHub)
# Run it again after a champion gets a new model or picture. It prints what color each part has now: copy those into `was` in chromas.js.
# In the mask a pixel is the number of its part times 25, in the order of `parts` in chromas.js, 0 is left alone (skin, face, hair, stickers).
# A new champion: a function here that returns one mask for each of his pictures.
import sys, io, os; ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..'); sys.path.insert(0, os.path.join(ROOT, 'people/Cameron/clobber'))
from glb import *; from PIL import Image, ImageDraw, ImageFilter; from scipy.ndimage import distance_transform_edt as far, binary_fill_holes
HERE = os.path.dirname(os.path.abspath(__file__))

class Skin:
    """one picture of a model: T its colors (0 to 1), hue in degrees, sat, val, and which bone each spot hangs on"""
    def __init__(s, g, prim):
        j = g.j; p = j['meshes'][0]['primitives'][prim]; at = p['attributes']; names = [j['nodes'][i]['name'] for i in j['skins'][0]['joints']]
        im = j['images'][j['textures'][j['materials'][p['material']]['pbrMetallicRoughness']['baseColorTexture']['index']]['source']]; v = j['bufferViews'][im['bufferView']]; o = v.get('byteOffset', 0)
        s.T = T = np.array(Image.open(io.BytesIO(g.b[o:o + v['byteLength']])).convert('RGB')).astype('f4') / 255; s.S = S = len(T)
        s.val = T.max(2); d = s.val - T.min(2); s.sat = d / np.maximum(s.val, 1e-4); r, gr, b = T[..., 0], T[..., 1], T[..., 2]; d = np.maximum(d, 1e-4)
        s.hue = np.where(s.val == r, ((gr - b) / d) % 6, np.where(s.val == gr, (b - r) / d + 2, (r - gr) / d + 4)) * 60
        I = g.get(p['indices']).ravel().astype(int); J = g.get(at['JOINTS_0'])[I].astype(int); W = g.get(at['WEIGHTS_0'])[I]; U = g.get(at['TEXCOORD_0'])[I] * S
        s.used = Image.new('I', (S, S), 0); dr = ImageDraw.Draw(s.used); s.names = names
        for t in range(0, len(I), 3): dr.polygon([tuple(map(float, q)) for q in U[t:t + 3]], fill=int(J[t][W[t].argmax()]) + 1)
        near = np.array(s.used); s.used = near > 0; _, (y, x) = far(~s.used, return_indices=True); s.bone = near[y, x] - 1  # empty space belongs to whatever is closest
    def on(s, *starts): return np.isin(s.bone, [i for i, n in enumerate(s.names) if n.startswith(starts)])
    def box(s, *boxes):
        """boxes in thousandths of the picture: left, top, right, bottom"""
        m = np.zeros((s.S, s.S), bool)
        for a, b, c, d in boxes: m[b * s.S // 1000:d * s.S // 1000, a * s.S // 1000:c * s.S // 1000] = True
        return m

def spread(parts, where):
    """gives the spots in `where` that no part has to the closest part"""
    m = np.zeros(where.shape, 'u1')
    for i, p in enumerate(parts): m[p & (m == 0)] = i + 1
    _, (y, x) = far(m == 0, return_indices=True); m = np.where((m == 0) & where, m[y, x], m); return [m == i + 1 for i in range(len(parts))]

def clobber(g):
    s = Skin(g, 0); blue = (s.hue > 190) & (s.hue < 250) & (s.sat > .45); red = ((s.hue < 14) | (s.hue > 345)) & (s.sat > .62); grey = (s.sat < .22) & (s.val > .33); dark = (s.val < .3) & (s.sat < .35)
    head = s.on('head', 'antenna', 'neck'); hand = s.on('hand', 'fore', 'arm'); foot = s.on('foot', 'toe', 'shin', 'leg'); skin = (s.hue > 8) & (s.hue < 40) & (s.sat > .15) & (s.sat < .62) & (s.val > .3)
    dye = np.array(Image.open(os.path.join(ROOT, 'people/Cameron/clobber/white.png')).resize((s.S, s.S), 0)); hair = (dye[..., 0] > 128) & ~hand
    return [(s, spread([red & ~hair, blue & hand, blue & foot & ~hand, grey & ~head, hair], ~head & ~skin & ~dark))]  # his belt stays black

def roamer(g):
    s = Skin(g, 0); hat = s.box((382, 690, 895, 1000)) & s.on('head'); red = ((s.hue < 12) | (s.hue > 335)) & (s.sat > .45) & (s.val > .2); shoe = s.on('foot', 'toe'); collar = s.on('neck', 'shoulder', 'chest') & ~s.box((510, 300, 1000, 520)) & (s.sat < .4) & (s.val > .4)
    no = np.zeros((s.S, s.S), bool); body = (s, [no, hat & ~red, hat & red, s.on('leg', 'shin', 'hips', 'spine') & (s.val < .6), shoe, s.on('hand', 'fore', 'LeftHand', 'RightHand') | collar])
    c = Skin(g, 1); coat = (c, [(c.val > .3) | (c.sat > .5) & (c.val > .12)])  # the buttons and what shows of his collar stay dark
    k = Skin(g, 2); no = np.zeros((k.S, k.S), bool); stay = k.box((510, 18, 620, 104), (530, 285, 620, 357), (600, 405, 712, 502), (458, 455, 543, 540), (565, 508, 640, 606), (520, 660, 610, 736), (775, 758, 826, 804), (732, 918, 822, 990), (960, 850, 985, 902), (964, 108, 990, 178), (0, 0, 70, 34))  # stickers, and the lining
    stay = binary_fill_holes(stay & ((k.val > .37) | (k.sat > .55) & (k.val > .2))) | (k.val < .06) | k.box((0, 0, 70, 34))  # only the sticker itself, not the leather round it
    corner = ((k.hue < 24) | (k.hue > 335)) & (k.sat > .25) & k.box((0, 100, 152, 182), (500, 100, 648, 165), (455, 155, 552, 280), (616, 155, 668, 290), (715, 266, 800, 374), (872, 253, 968, 362), (715, 653, 798, 760), (873, 656, 966, 760), (545, 786, 682, 832), (545, 905, 668, 1000), (0, 650, 16, 726))
    leather = k.box((0, 195, 440, 1000), (440, 285, 715, 735), (668, 15, 1000, 372), (670, 655, 1000, 1000), (540, 155, 622, 292), (550, 825, 675, 912)) & ~k.box((68, 198, 108, 328), (305, 198, 350, 332), (70, 475, 120, 616), (322, 475, 380, 616), (130, 570, 171, 641), (268, 570, 313, 641), (438, 345, 715, 415), (438, 592, 715, 668), (390, 250, 440, 420))
    return [body, coat, (k, [no] * 6 + [leather & ~corner & ~stay, corner & ~stay, ~leather & ~corner & ~stay])]

SHOW = [(0, 0, 0), (230, 60, 50), (60, 130, 240), (60, 200, 90), (240, 220, 80), (190, 90, 220), (90, 220, 220), (250, 150, 60), (150, 100, 60), (240, 240, 240)]
for key, make in (('clobber', clobber), ('roamer', roamer)):
    was = {}
    for n, (s, parts) in enumerate(make(G(os.path.join(ROOT, f'public/assets/{key}.glb')))):
        m = np.zeros((s.S, s.S), 'u1')
        for i, p in enumerate(parts): m[p & (m == 0)] = i + 1
        m = np.array(Image.fromarray(m).filter(ImageFilter.ModeFilter(7)))  # no specks
        for i in range(1, len(parts) + 1):
            q = (m == i) & s.used
            if q.sum() > 50: was[i] = '#' + ''.join('%02x' % int(round(v * 255)) for v in np.median(s.T[q], 0))
        Image.fromarray(m * 25).save(os.path.join(ROOT, f'public/assets/chroma/{key}.{n}.png'), optimize=True)
        if 'look' in sys.argv: a = np.array(SHOW, 'u1')[m]; Image.fromarray(np.hstack([a, (s.T * 255).astype('u1')])).resize((2000, 1000)).save(os.path.join(HERE, f'look.{key}.{n}.png'))
    print(key, was)
