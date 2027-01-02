"""Makes every ability picture in public/icons.js: 128 x 128, sharp. Needs pillow and numpy.

The emoji are Microsoft Fluent Emoji 3D (MIT) and are not kept in this repo. Get them with:
    npm pack @lobehub/fluent-emoji-3d      (then unpack the .tgz)
    python3 people/Cameron/icons/make.py <unpacked>/package/assets [contact sheet.png]

Each picture is laid out on a 128 unit square: a round glow from the inner to the outer colour,
then emoji as (emoji, x, y, size, turn in degrees, flipped), each with a soft shadow.
"""
import base64, io, json, math, os, sys
import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter

OUT, Z = 128, 4            # finished size, and how many times larger it is drawn
N = OUT * Z
SRC = sys.argv[1]
HERE = os.path.dirname(os.path.abspath(__file__))


def rgb(h): return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))
def clear(): return Image.new('RGBA', (N, N), (0, 0, 0, 0))
def px(*v): return [a * Z for a in v]


def glow(inner, outer):
    y, x = np.mgrid[0:N, 0:N] / Z
    k = np.minimum(1, np.hypot(x - 64, y - 58) / 88)[..., None]
    a = np.array(rgb(inner)) * (1 - k) + np.array(rgb(outer)) * k
    return Image.fromarray(a.round().astype('uint8')).convert('RGBA')


def emoji(ch):
    code = '-'.join('%04x' % ord(c) for c in ch if c != '\ufe0f')
    for name in (code, code + '-fe0f'):
        p = os.path.join(SRC, name + '.webp')
        if os.path.exists(p): return Image.open(p).convert('RGBA')
    raise SystemExit('No emoji file for ' + ch)


def shadow(canvas, layer, dx=2.5, dy=4.5, blur=2.6, dark=.5):
    a = ImageChops.offset(layer.getchannel('A'), int(dx * Z), int(dy * Z)).filter(ImageFilter.GaussianBlur(blur * Z))
    s = Image.new('RGBA', canvas.size, (0, 0, 0, 0)); s.putalpha(a.point(lambda v: int(v * dark)))
    canvas.alpha_composite(s)


def place(im, x, y, size, turn=0, flip=0):
    """One picture on its own clear layer, centred on x, y."""
    k = size * Z / max(im.size)
    im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
    if flip: im = im.transpose(Image.FLIP_LEFT_RIGHT)
    if turn: im = im.rotate(turn, Image.BICUBIC, expand=True)
    # The layer has room to spare, so nothing near an edge is lost
    big = Image.new('RGBA', (N * 3, N * 3), (0, 0, 0, 0))
    big.paste(im, (round(N + x * Z - im.width / 2), round(N + y * Z - im.height / 2)))
    return big.crop((N, N, N * 2, N * 2))


def put(canvas, im, *at, **kw):
    if isinstance(im, str): im = emoji(im)
    layer = place(im, *at)
    shadow(canvas, layer, **kw)
    canvas.alpha_composite(layer)


def ramp(im, stops):
    """Recolours a picture by how bright each spot is. stops: (0 to 1, colour)."""
    a = np.asarray(im).astype(float); l = a[..., :3] @ (.3, .59, .11)
    on = a[..., 3] > 200; lo, hi = np.percentile(l[on], (2, 98)); l = np.clip((l - lo) / (hi - lo), 0, 1)
    at = [s[0] for s in stops]; c = [rgb(s[1]) for s in stops]
    for i in range(3): a[..., i] = np.interp(l, at, [q[i] for q in c])
    return Image.fromarray(a.round().astype('uint8'))


def clay(mask, top, bottom, round_=3.2, shine=.5):
    """Turns a flat shape into a soft moulded one, to sit beside the emoji."""
    m = np.asarray(mask).astype(float) / 255
    h = np.asarray(mask.filter(ImageFilter.GaussianBlur(round_ * Z))).astype(float) / 255
    gy, gx = np.gradient(h); s = round_ * Z * 1.6
    lit = np.clip((gx * .6 + gy * .8) * s, -1, 1) * m
    ys = np.where(m.max(1) > .5)[0]; t = np.clip((np.arange(N) - ys[0]) / max(1, ys[-1] - ys[0]), 0, 1)[:, None, None]
    c = np.array(rgb(top)) * (1 - t) + np.array(rgb(bottom)) * t
    c = np.broadcast_to(c, (N, N, 3)); l = lit[..., None]
    c = np.where(l > 0, c + (255 - c) * l * shine, c * (1 + l * .6))
    return Image.fromarray(np.dstack([c, m * 255]).clip(0, 255).round().astype('uint8'))


def shape(draw):
    m = Image.new('L', (N, N), 0); draw(ImageDraw.Draw(m)); return m


def streaks(canvas, lines, colour, strength=.85):
    """Speed lines, (tail x, tail y, head x, head y, thickness), fading out toward the tail."""
    a = np.zeros((N, N)); y, x = np.mgrid[0:N, 0:N] / Z
    for x0, y0, x1, y1, w in lines:
        n = math.hypot(x1 - x0, y1 - y0); ux, uy = (x1 - x0) / n, (y1 - y0) / n
        t = ((x - x0) * ux + (y - y0) * uy) / n; d = np.abs((y - y0) * ux - (x - x0) * uy)
        half = w / 2 * np.clip(t, 0, 1) ** .5
        a = np.maximum(a, np.clip((half - d) * Z + .5, 0, 1) * np.clip(t, 0, 1) ** .7 * (t <= 1))
    s = Image.new('RGBA', (N, N), rgb(colour) + (0,)); s.putalpha(Image.fromarray((a * 255 * strength).astype('uint8')))
    canvas.alpha_composite(s)


def light(canvas, x, y, r, colour, strength=.9):
    """A soft glow."""
    gy, gx = np.mgrid[0:N, 0:N] / Z
    a = np.clip(1 - np.hypot(gx - x, gy - y) / r, 0, 1) ** 1.6
    s = Image.new('RGBA', (N, N), rgb(colour) + (0,)); s.putalpha(Image.fromarray((a * 255 * strength).astype('uint8')))
    canvas.alpha_composite(s)


# ---- the ones that are only emoji on a glow
PLAIN = {
    'trinket': ('#cfe9ff', '#1d4a86', [('🔭', 62, 66, 102, 0, 0), ('✨', 100, 32, 40, 0, 0)]),
    'drunk.passive': ('#ffe3a0', '#b5650f', [('🥴', 60, 64, 104, 0, 0), ('💨', 98, 96, 50, 0, 0)]),
    'drunk.q': ('#ffe9b0', '#c47a12', [('🍶', 64, 64, 98, -14, 0)]),
    'drunk.w': ('#ffd9b0', '#a8431c', [('🍻', 64, 64, 112, 0, 0)]),
    'drunk.e': ('#ffc48a', '#8c2b1f', [('🦵', 58, 62, 104, 0, 0), ('💥', 96, 92, 56, 0, 0)]),
    'drunk.r': ('#ffd27a', '#5a1f4a', [('🪢', 64, 58, 104, 0, 0), ('🧾', 94, 92, 56, 12, 0)]),
    'clobber.passive': ('#ffb45e', '#b24a0c', [('🦞', 54, 62, 100, 0, 0), ('🔥', 95, 92, 58, 0, 0)]),
    'clobber.q': ('#ff9a6e', '#8c1b1f', [('🥊', 66, 65, 106, 0, 0)]),
    'clobber.w': ('#8fe6ff', '#1458a6', [('🦞', 54, 60, 100, 0, 0), ('💨', 95, 93, 58, 0, 0)]),
    'clobber.e': ('#fff2a0', '#c8860e', [('🥊', 54, 60, 98, 0, 0), ('💥', 97, 90, 58, 0, 0)]),
    'eon.passive': ('#b6ffd9', '#1a7a6a', [('📈', 60, 68, 102, 0, 0), ('✨', 96, 36, 58, 0, 0)]),
    'eon.q': ('#fff2a8', '#2b6fd6', [('☄️', 64, 64, 116, 0, 0)]),
    'eon.w': ('#ffe1ff', '#7a33c9', [('🧿', 64, 64, 98, 0, 0), ('✨', 98, 32, 50, 0, 0)]),
    'eon.e': ('#c6f6ff', '#1d4fae', [('🌀', 76, 62, 108, 0, 0), ('🏃', 44, 74, 84, 0, 0)]),
    'eon.r': ('#fff7c2', '#d18a12', [('🌊', 64, 68, 120, 0, 1), ('🌟', 94, 30, 46, 0, 0)]),
    'd': ('#fffbd0', '#d6a400', [('😉', 64, 66, 104, 0, 0)]),
    'f': ('#ff8a4a', '#7a1600', [('🔥', 40, 52, 100, 0, 0), ('👟', 74, 84, 92, 0, 0)]),
    'snorkel.passive': ('#bff3ff', '#1b78b8', [('🥽', 64, 62, 108, 0, 0), ('💧', 100, 98, 42, 0, 0)]),
    'snorkel.q': ('#fff0a0', '#e08a14', [('💦', 34, 44, 66, 180, 0), ('🔫', 74, 74, 92, 0, 0)]),
    'snorkel.r': ('#ff9a8a', '#a31f3a', [('🎯', 70, 60, 100, 0, 0), ('🔫', 38, 92, 64, 0, 1), ('💧', 102, 100, 40, 0, 0)]),
    'smokey.passive': ('#a0546e', '#22142c', [('🔥', 64, 63, 112, 0, 0)]),
    'nue.passive': ('#ff9a7a', '#7a1414', [('🐒', 56, 64, 104, 0, 0), ('💢', 98, 34, 48, 0, 0)]),
    'nue.q': ('#ffd0a8', '#9a1c12', [('🐒', 56, 58, 96, -28, 0), ('🦷', 94, 92, 52, 15, 0)]),
    'nue.w': ('#ffc2a8', '#a1221a', [('😡', 52, 66, 92, 0, 0), ('📢', 96, 52, 58, -15, 1), ('🩸', 26, 30, 36, 0, 0)]),
    'nue.e': ('#f6f1c8', '#4f6e2a', [('🐍', 64, 64, 112, 0, 0)]),
    'nue.r': ('#c9d2ff', '#2c2366', [('⛈️', 64, 52, 108, 0, 0), ('⚡', 92, 94, 52, -10, 0)]),
    'ike.passive': ('#ffe9a8', '#5a3a10', [('💰', 58, 62, 104, 0, 0), ('🪙', 98, 94, 50, 15, 0)]),
    'ike.q': ('#ffe2b0', '#7a3a12', [('🔪', 64, 64, 110, -40, 0), ('💨', 26, 92, 50, 0, 1)]),
    'ike.w': ('#ffd9c2', '#6a1a2a', [('🎯', 58, 62, 100, 0, 0), ('🔪', 96, 92, 54, -30, 0)]),
    'ike.e': ('#d8eeff', '#1c3a6a', [('🗡️', 66, 62, 112, 0, 0), ('💨', 28, 96, 46, 0, 1)]),
    'ike.e2': ('#e4f3c8', '#3d5a1c', [('🥾', 66, 60, 104, -18, 0), ('💥', 28, 100, 48, 0, 0)]),
    'ike.r': ('#ffc2c2', '#5a0a14', [('🫀', 62, 64, 110, 0, 0), ('🩸', 100, 98, 42, 0, 0)]),
    'crow.passive': ('#a9c8ff', '#10204a', [('🐦‍⬛', 64, 64, 104, 0, 1)]),
    'crow.passive2': ('#b9ffd9', '#10304a', [('🐦‍⬛', 56, 60, 94, 0, 1), ('💚', 98, 96, 46, 0, 0)]),
    'crow.e': ('#ffe2b0', '#1b3a7a', [('🌀', 72, 64, 112, 0, 0), ('🤠', 58, 70, 78, 24, 0)]),
    'roamer.passive': ('#c9a8ff', '#2a1440', [('💼', 64, 66, 104, 0, 0)]),
    'roamer.q': ('#c9a8ff', '#2a1440', [('🐈‍⬛', 88, 36, 62, 0, 0), ('🐈‍⬛', 52, 80, 92, 0, 0)]),
    'roamer.w': ('#e2ccff', '#3a1a5e', [('💥', 64, 82, 104, 0, 0), ('👞', 64, 50, 84, 0, 0)]),
    'roamer.e': ('#ffe6b8', '#5a2a7a', [('🎫', 64, 58, 104, -12, 0), ('🌀', 96, 96, 50, 0, 0)]),
    'roamer.r': ('#d8b8ff', '#1e0c30', [('⛓️', 64, 64, 116, 0, 0)]),
}


def flurry():
    """Clobber's R: a flurry of punches flying to the right."""
    c = glow('#c79bff', '#5a2078')
    gloves = [(48, 40, 50), (48, 88, 50), (94, 23, 54), (94, 105, 54), (92, 64, 66)]
    for x, y, s in gloves:     # every streak goes under every glove
        streaks(c, [(x - s * 1.6, y + s * o, x - s * .3, y + s * o, s * .12) for o in (-.2, 0, .2)], '#ffffff')
    for x, y, s in gloves: put(c, '🥊', x, y, s, -90, 0)
    return c


def cigarette():
    """Smokey's Q: a lit cigarette, flicked."""
    c = glow('#8f9cf0', '#252b5c')
    im = emoji('🚬'); w, h = im.size; im = im.crop((0, int(h * .69), w, h)); im = im.crop(im.getbbox())
    # The burnt end is recoloured so it burns
    a = np.asarray(im).astype(float).copy(); l = a[..., :3].mean(2); x = np.arange(im.width) / im.width
    hot = np.clip((165 - l) / 60, 0, 1) * (x < .2); k = (x / .13).clip(0, 1)[None, :, None]
    ember = np.array(rgb('#ffd23c')) * (1 - k) + np.array(rgb('#ff4a12')) * k
    a[..., :3] = a[..., :3] * (1 - hot[..., None]) + ember * hot[..., None]
    im = Image.fromarray(a.round().astype('uint8'))
    t = math.radians(30); ux, uy = math.cos(t), -math.sin(t)
    for off, back, ln, w in ((-20, 10, 46, 4), (19, 16, 56, 5), (31, -4, 44, 4)):
        hx, hy = 60 - ux * back - uy * off, 70 - uy * back + ux * off
        streaks(c, [(hx - ux * ln, hy - uy * ln, hx, hy, w)], '#ffffff', .8)
    light(c, 100, 42, 46, '#ff8a2a')
    put(c, '🔥', 102, 33, 60, -22, 0)
    put(c, im, 52, 73, 98, 30, 1)
    return c


def jerrycan():
    """Smokey's W: a red can of oil standing in a black puddle. There is no emoji for it, so it is drawn."""
    c = glow('#b9a8e6', '#332c4c')
    oil = shape(lambda d: [d.ellipse(px(*b), fill=255) for b in ((10, 92, 118, 122), (4, 100, 40, 117), (92, 96, 125, 111))])
    puddle = clay(oil, '#2a2238', '#0c0812', 2.4, .8); shadow(c, puddle, 1, 2, 2, .35); c.alpha_composite(puddle)
    can = clear()
    def add(draw, *a): can.alpha_composite(clay(shape(draw), *a))
    # Spout and cap, behind the body
    add(lambda d: d.line(px(84, 34, 98, 20), fill=255, width=13 * Z), '#e8352c', '#b81c30', 2)
    add(lambda d: d.polygon(px(90, 14, 101, 8, 112, 21, 102, 29), fill=255), '#565064', '#1e1a28', 1.8)
    # Three bar handle
    def handle(d):
        d.rounded_rectangle(px(34, 11, 78, 40), 7 * Z, fill=255)
        for y in (18, 27): d.rounded_rectangle(px(42, y, 70, y + 4.5), 2 * Z, fill=0)
    add(handle, '#ff5a48', '#c81f30', 1.8)
    def body(d):
        d.rounded_rectangle(px(26, 33, 98, 112), 10 * Z, fill=255)
        d.polygon(px(82, 32, 98, 48, 112, 48, 112, 20), fill=0); d.polygon(px(82, 33, 98, 49, 80, 50), fill=255)
    add(body, '#ff4a3c', '#c4143a', 3.4, .6)
    # The pressed panel with its cross
    add(lambda d: d.rounded_rectangle(px(35, 47, 89, 104), 7 * Z, fill=255), '#d8283a', '#a80f34', 1.6, .25)
    def cross(d):
        for a in ((43, 55, 81, 96), (81, 55, 43, 96)):
            d.line(px(*a), fill=255, width=9 * Z)
            for x, y in (a[:2], a[2:]): d.ellipse(px(x - 4.5, y - 4.5, x + 4.5, y + 4.5), fill=255)
    add(cross, '#ff6a52', '#e0243e', 1.8, .6)
    shadow(c, can); c.alpha_composite(can)
    return c


def dash():
    """Smokey's E: sparks, then a dash out of a cloud of dust."""
    c = glow('#a9c4ff', '#33406e')
    dust = ramp(emoji('💨'), [(0, '#8d7358'), (.5, '#d3bd9e'), (1, '#fff6e4')])
    streaks(c, [(30, 30, 92, 30, 5), (20, 44, 74, 44, 4)], '#ffffff', .8)
    put(c, '🥾', 82, 60, 82, 14, 0)
    put(c, dust, 38, 84, 80, 0, 1)
    put(c, ramp(emoji('✨'), [(0, '#ff5a0a'), (1, '#ffc040')]), 94, 104, 42, 0, 0, blur=1.6)
    return c


def firestorm():
    """Smokey's R: a sweep of fire over black oil."""
    c = glow('#ff9a4a', '#8a1f14')
    def splash(d):
        d.ellipse(px(14, 14, 114, 114), fill=255)
        for i in range(12):
            a = i * math.tau / 12 + .2; r = (56, 62, 52)[i % 3]; s = (9, 6, 10)[i % 3]
            x, y = 64 + math.cos(a) * r, 64 + math.sin(a) * r; d.ellipse(px(x - s, y - s, x + s, y + s), fill=255)
    oil = clay(shape(splash), '#2c2238', '#0c0812', 2.4, .55); shadow(c, oil); c.alpha_composite(oil)
    light(c, 64, 64, 62, '#ff5a14', .7)
    put(c, ramp(emoji('🌀'), [(0, '#f0380c'), (.5, '#ff8418'), (1, '#ffe05a')]), 64, 64, 100, 0, 0)
    for k in range(5):
        a = k * math.tau / 5 - math.pi / 2
        put(c, '🔥', 64 + math.cos(a) * 44, 62 + math.sin(a) * 44, 36, 0, 0, blur=1.8)
    return c


def whistle():
    """Snorkel's W: a red lifeguard whistle, blown. There is no emoji for it, so it is drawn."""
    c = glow('#fff3a6', '#e2931c'); w = clear()
    def add(draw, *a): w.alpha_composite(clay(shape(draw), *a))
    for r in (20, 31, 42): c.alpha_composite(clay(shape(lambda d: d.arc(px(80 - r, 46 - r, 80 + r, 46 + r), 222, 318, fill=255, width=5 * Z)), '#ffffff', '#fff0c0', 1, .3))
    add(lambda d: d.ellipse(px(13, 38, 35, 60), fill=255), '#e9eef6', '#8f9bb0', 1.6)
    def body(d): d.ellipse(px(18, 44, 82, 108), fill=255); d.polygon(px(46, 44, 112, 44, 112, 68, 78, 72), fill=255)
    add(body, '#ff5446', '#c4143a', 3.4, .6)
    add(lambda d: d.polygon(px(72, 40, 90, 40, 84, 60, 70, 60), fill=255), '#5a1020', '#2c0612', 1, .2)
    add(lambda d: d.ellipse(px(34, 60, 66, 92), fill=255), '#8c1230', '#5a0a20', 1.4, .2)
    add(lambda d: d.ellipse(px(42, 70, 62, 90), fill=255), '#ffe9b8', '#d99a4e', 1.6, .6)
    shadow(c, w); c.alpha_composite(w)
    return c


def blowback():
    """Snorkel's E: a blast of water one way, and off she goes the other way."""
    c = glow('#b9f0d8', '#127a86')
    streaks(c, [(116, y, 76, y, w) for y, w in ((84, 5), (98, 6), (112, 4))], '#ffffff', .85)
    put(c, '💦', 34, 40, 74, 180, 0); put(c, '🩴', 82, 78, 80, -28, 0)
    return c


def bullet(case, tip):
    """A cartridge standing up. There is no emoji for it, so it is drawn."""
    c = clear()
    c.alpha_composite(clay(shape(lambda d: [d.rounded_rectangle(px(44, 54, 84, 112), 4 * Z, fill=255), d.rounded_rectangle(px(40, 110, 88, 122), 4 * Z, fill=255)]), *case, 2.6, .7))
    c.alpha_composite(clay(shape(lambda d: [d.ellipse(px(46, 4, 82, 84), fill=255), d.rectangle(px(40, 52, 90, 90), fill=0)]), *tip, 2.6, .7))
    return c.crop(c.getbbox())


BRASS = (('#ffd873', '#c07a22'), ('#f0a66a', '#a65a2c'))


def bounce():
    """Crow's Q: one bullet that goes from enemy to enemy."""
    c = glow('#9cc4ff', '#152a66')
    way = [(6, 92), (40, 34), (66, 100), (96, 46)]
    for (x0, y0), (x1, y1) in zip(way, way[1:]): streaks(c, [(x0, y0, x1, y1, 9)], '#ffffff', .95)
    for x, y in way[1:3]: put(c, '💥', x, y, 38, 0, 0)
    put(c, bullet(*BRASS), 96, 42, 62, -29, 0)
    return c


def flashbang():
    """Crow's W: a can that goes off."""
    c = glow('#ffffff', '#d99a1e'); light(c, 76, 44, 60, '#ffffff')
    put(c, '💥', 78, 46, 92, 10, 0)
    w = clear(); add = lambda d, *a: w.alpha_composite(clay(shape(d), *a))
    add(lambda d: d.rounded_rectangle(px(46, 18, 82, 34), 4 * Z, fill=255), '#9aa3b5', '#4a5162', 1.8)
    add(lambda d: d.line(px(80, 24, 96, 32, 96, 62), fill=255, width=8 * Z), '#c9d0de', '#6a7284', 1.6)
    add(lambda d: d.rounded_rectangle(px(38, 32, 88, 116), 8 * Z, fill=255), '#4a5266', '#1d2230', 3, .6)
    add(lambda d: d.rectangle(px(38, 60, 88, 76), fill=255), '#4f9bff', '#1f57c8', 1, .3)
    put(c, w.crop(w.getbbox()), 46, 78, 84, 20, 0)
    return c


def last():
    """Crow's R: the special bullet, behind her other five."""
    c = glow('#6aa8ff', '#0a1230')
    for i in range(3): put(c, bullet(*BRASS), 20 + i * 17, 86, 56, 0, 0)
    light(c, 86, 62, 60, '#5aa8ff'); put(c, bullet(('#5aa0ff', '#1f4fc0'), ('#ffffff', '#9cc4ff')), 88, 64, 108, 0, 0)
    return c


def quickdraw():
    """Crow's second Q: her pistol, with lines behind it because it is fast."""
    c = glow('#a9c8ff', '#10204a')
    def part(shape, top, bottom):
        m = Image.new('L', (N, N), 0); shape(ImageDraw.Draw(m)); im = clay(m.rotate(14, Image.BICUBIC), top, bottom); shadow(c, im); c.alpha_composite(im)
    for y, x in ((44, 8), (62, 2), (80, 12)): part(lambda d: d.rounded_rectangle(px(x, y, x + 26, y + 5), 2 * Z, 255), '#ffffff', '#cfe2ff')
    part(lambda d: d.polygon(px(38, 62, 60, 62, 52, 108, 28, 104), 255), '#a8623a', '#5f3018')
    part(lambda d: (d.rounded_rectangle(px(70, 46, 120, 58), 3 * Z, 255), d.polygon(px(110, 47, 118, 47, 118, 39), 255)), '#dfe7f5', '#7f8ba6')
    part(lambda d: (d.rounded_rectangle(px(36, 42, 78, 70), 5 * Z, 255), d.polygon(px(36, 46, 46, 46, 36, 30, 29, 33), 255)), '#c9d3e6', '#6d7893')
    part(lambda d: d.rounded_rectangle(px(50, 46, 74, 68), 5 * Z, 255), '#7fb2ff', '#2b5fc4')
    return c


def twoguns():
    """Crow's second R: two revolvers crossed."""
    c = glow('#8fb8ff', '#0c1638')
    def gun(flip, lift):
        def part(shape, top, bottom):
            m = Image.new('L', (N, N), 0); shape(ImageDraw.Draw(m)); im = clay(m.rotate(38, Image.BICUBIC, translate=(0, lift * Z)), top, bottom); im = im.transpose(Image.FLIP_LEFT_RIGHT) if flip else im; shadow(c, im); c.alpha_composite(im)
        part(lambda d: d.polygon(px(24, 70, 44, 70, 36, 112, 14, 108), 255), '#a8623a', '#5f3018')
        part(lambda d: (d.rounded_rectangle(px(54, 54, 116, 65), 3 * Z, 255), d.polygon(px(106, 55, 114, 55, 114, 48), 255)), '#dfe7f5', '#7f8ba6')
        part(lambda d: (d.rounded_rectangle(px(22, 50, 62, 77), 5 * Z, 255), d.polygon(px(22, 54, 32, 54, 22, 39, 15, 42), 255)), '#c9d3e6', '#6d7893')
        part(lambda d: d.rounded_rectangle(px(35, 53, 58, 75), 5 * Z, 255), '#7fb2ff', '#2b5fc4')
    gun(True, 2); gun(False, 2)
    return c


SPECIAL = {'crow.r2': twoguns, 'crow.q': bounce, 'crow.q2': quickdraw, 'crow.w': flashbang, 'crow.r': last, 'snorkel.w': whistle, 'snorkel.e': blowback, 'clobber.r': flurry, 'smokey.q': cigarette, 'smokey.w': jerrycan, 'smokey.e': dash, 'smokey.r': firestorm}
ORDER = [c + '.' + a for c in ('clobber', 'eon') for a in ('passive', 'q', 'w', 'e', 'r')] + ['clobber.q2', 'clobber.q3', 'smokey.e2'] + ['spell.' + k for k in ('blink', 'rush', 'ignite', 'heal', 'barrier', 'exhaust', 'cleanse', 'teleport')] + ['trinket'] + ['smokey.' + a for a in ('passive', 'q', 'w', 'e', 'r')] + ['snorkel.' + a for a in ('passive', 'q', 'w', 'e', 'r')] + ['nue.' + a for a in ('passive', 'q', 'w', 'e', 'r')] + ['ike.' + a for a in ('passive', 'q', 'w', 'e', 'e2', 'r')] + [c + '.' + a for c in ('roamer', 'drunk', 'boulder', 'crow') for a in ('passive', 'q', 'w', 'e', 'r')] + ['crow.passive2', 'crow.q2', 'crow.r2']

rows, done = [], []
PICS = os.path.join(HERE, 'pics')  # finished pictures drawn by Cameron, used as they are: pics/<key>.png
for key in ORDER:
    pic = os.path.join(PICS, key + '.png')
    if os.path.exists(pic): im = Image.open(pic)
    elif key not in SPECIAL and key not in PLAIN: continue
    elif key in SPECIAL: im = SPECIAL[key]()
    else:
        inner, outer, parts = PLAIN[key]; im = glow(inner, outer)
        for p in parts: put(im, *p)
    im = im.convert('RGB').resize((OUT, OUT), Image.LANCZOS); b = io.BytesIO()
    im.save(b, 'JPEG', quality=88, subsampling=0, optimize=True); done.append(Image.open(b).convert('RGB'))
    rows.append('%s: "data:image/jpeg;base64,%s"' % (json.dumps(key), base64.b64encode(b.getvalue()).decode()))
with open(os.path.join(HERE, '..', '..', '..', 'public', 'icons.js'), 'w') as f:
    f.write("'use strict';\n/* Ability pictures, 128 x 128. Collages made from Fluent Emoji, copyright Microsoft Corporation, MIT License. "
            "Made by people/Cameron/icons/make.py. */\nconst ICONS = {\n" + ',\n'.join(rows) + '\n};\n')

if len(sys.argv) > 2:      # every picture large, then at 52 px as in the game
    sheet = Image.new('RGB', (6 * 266, -(-len(done) // 6) * 266 + 70), '#111')
    for i, im in enumerate(done):
        sheet.paste(im.resize((256, 256), Image.LANCZOS), (i % 6 * 266, i // 6 * 266))
        sheet.paste(im.resize((52, 52), Image.LANCZOS), (i % 26 * 60 + 4, -(-len(done) // 6) * 266 + 6))
    sheet.save(sys.argv[2])
