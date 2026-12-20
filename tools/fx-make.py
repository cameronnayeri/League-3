"""The recipe behind Eon's first effects. It writes public/fx/*.efkefc and the stand-in pictures in public/fx/tex.

  python tools/fx-make.py          everything          python tools/fx-make.py eon_q_shot    only that effect, no pictures
  npm run fx                       always after it: splits the effects into layers and makes the red team's copies

This is only where they started. Once an effect is changed in Effekseer, the file in public/fx is the real one and running this would
throw that work away. The pictures here are drawn with maths. The plan is to replace them with painted ones, see people/Omie/EFFECTS.md.
Needs Effekseer 1.80.8 in Tools in your home folder.
"""
import glob, math, os, random, struct, subprocess, sys, zlib

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'fx')
EXE = glob.glob(os.path.expanduser('~/Tools/Effekseer-1.80.8/editor/*/Tool/Effekseer.exe'))[0]
ONLY = sys.argv[1:]


# ---------- pictures: white, see-through where there is nothing. x and y run from -1 to 1, y = -1 is the top ----------
def png(name, w, h, f):
    if ONLY: return
    S, raw = 2, b''
    for y in range(h):
        raw += b'\0'
        for x in range(w):
            a = sum(f((x + (i + .5) / S) / w * 2 - 1, (y + (j + .5) / S) / h * 2 - 1) for i in range(S) for j in range(S)) / S / S
            raw += bytes((255, 255, 255, round(255 * max(0, min(1, a)))))
    part = lambda k, d: struct.pack('>I', len(d)) + k + d + struct.pack('>I', zlib.crc32(k + d))
    open(os.path.join(OUT, 'tex', name + '.png'), 'wb').write(b'\x89PNG\r\n\x1a\n' + part(b'IHDR', struct.pack('>IIBBBBB', w, h, 8, 6, 0, 0, 0)) + part(b'IDAT', zlib.compress(raw, 9)) + part(b'IEND', b''))


random.seed(4)
bell = lambda d, w: math.exp(-(d / w) ** 2)
edge = lambda r: max(0, min(1, (1 - r) * 4))
def ss(a, b, v): t = max(0, min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t)
def noise(px, py, seed):
    R = random.Random(seed); T = [[R.random() for _ in range(px)] for _ in range(py)]
    def f(u, v):
        u *= px; v *= py; i, j = math.floor(u), math.floor(v); a, b = u - i, v - j; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b)
        t = lambda p, q: T[q % py][p % px]
        return (t(i, j) * (1 - a) + t(i + 1, j) * a) * (1 - b) + (t(i, j + 1) * (1 - a) + t(i + 1, j + 1) * a) * b
    return f
n1, n2, n3 = noise(5, 5, 1), noise(11, 11, 2), noise(23, 23, 3)
fog = lambda u, v: n1(u, v) * .55 + n2(u, v) * .3 + n3(u, v) * .15

png('glow', 64, 64, lambda x, y: (lambda r: edge(r) * (.75 * math.exp(-r * r * 7) + .25 * math.exp(-r * r * 2.6)))(math.hypot(x, y)))
def flare(x, y):
    r = math.hypot(x, y); ray = lambda a, b, w, l: bell(a, w * (1 - min(1, abs(b) / l)) + .004) * max(0, 1 - abs(b) / l) ** 1.6; d = .7071; p, q = (x + y) * d, (x - y) * d
    return edge(r) * (ray(x, y, .035, .98) + ray(y, x, .035, .98) + .5 * (ray(p, q, .022, .5) + ray(q, p, .022, .5)) + 1.1 * math.exp(-r * r * 60) + .3 * math.exp(-r * r * 12))
png('flare', 128, 128, flare)
def streak(x, y): t = (1 - y) / 2; return bell(x, .12 + .5 * (1 - t) * t * 2) * max(0, math.sin(math.pi * min(1, t * 1.02) ** .6)) ** 1.5 * (1 - .35 * t)
png('ray', 32, 128, streak)
RAYS = [(random.uniform(0, math.tau), random.uniform(.45, .98), random.uniform(.010, .03), random.uniform(.4, 1)) for _ in range(46)]
def burst(x, y):
    r = math.hypot(x, y); a = math.atan2(y, x); s = 0
    for b, l, w, p in RAYS:
        d = abs((a - b + math.pi) % math.tau - math.pi)
        if d < .3: s += p * bell(d * r, w * (.3 + r)) * max(0, 1 - r / l) ** 1.3 * min(1, r * 7)
    return edge(r) * (s + .5 * math.exp(-r * r * 30))
png('burst', 256, 256, burst)
def ring(x, y):
    r = math.hypot(x, y); a = math.atan2(y, x) / math.tau + .5
    return edge(r) * (.45 + .9 * fog(a * 2, .3)) * (bell(r - .86, .022) + .35 * (bell(r - .80, .10) if r < .86 else bell(r - .86, .04)))
png('ring', 256, 256, ring)
def cloud(x, y): r = math.hypot(x, y); u, v = x * .5 + .5, y * .5 + .5; return max(0, fog(u + .25 * n1(v, u), v + .25 * n1(u, v)) - .36) * 2.2 * math.exp(-r * r * 3.2) * edge(r)
png('cloud', 128, 128, cloud)
w1, w2 = noise(9, 3, 7), noise(19, 5, 8)
png('wisps', 64, 256, lambda x, y: max(0, (w1(x * .5 + .5, y * .5 + .5) * .6 + w2(x * .5 + .5, y * .5 + .5) * .4) - .45) * 2.6 * (1 - x * x) ** 1.5)

def away(P):  # how far a spot is from the edge of a shape, minus inside
    def f(x, y):
        d, inside = 9, False
        for i in range(len(P)):
            (ax, ay), (bx, by) = P[i], P[i - 1]; ex, ey = bx - ax, by - ay; wx, wy = x - ax, y - ay; t = max(0, min(1, (wx * ex + wy * ey) / (ex * ex + ey * ey))); d = min(d, math.hypot(wx - ex * t, wy - ey * t))
            if (ay > y) != (by > y) and x < (bx - ax) * (y - ay) / (by - ay) + ax: inside = not inside
        return -d if inside else d
    return f
def shape(name, P, w, h, line, body, light, core=0, soft=True):
    """Three pictures of one shape: <name>_line is a little bigger and goes behind it, <name> is the body, <name>_core the light in the middle"""
    if ONLY: return
    k = h / w; f = away([(x, y * k) for x, y in P]); aa = 2.2 / w; fill = lambda d: max(0, min(1, .5 - d / aa))
    png(name + '_line', w, h, lambda x, y: fill(f(x, -y * k) - line) * (body(x, y) if soft else 1)); png(name, w, h, lambda x, y: fill(f(x, -y * k)) * body(x, y))
    png(name + '_core', w, h, lambda x, y: (max(0, min(1, -(f(x - .005, -y * k - .02)) / .10)) if soft else fill(f(x - .01, -y * k - .05) + core)) * light(x, y))

# one side is only a few hundredths longer than the other, so it looks natural and not bent. The point is at the top
grain = lambda x, y: .62 + .38 * min(1, max(0, fog(x * 1.6 + .5, y * .22 + .5) * 1.9 - .35))
shape('lance', [(0, .97), (.22, .56), (.44, .14), (.80, -.36), (.50, -.25), (.30, -.50), (.12, -.95), (-.12, -.95), (-.31, -.52), (-.51, -.26), (-.83, -.38), (-.44, .14), (-.22, .56)], 128, 256, .032,
      lambda x, y: ss(1.02, -.1, y) * (1 - .35 * ss(.5, .85, abs(x))) * (1 if y < -.25 else grain(x, y)), lambda x, y: ss(.6, -.4, y) * (1 - ss(.15, .46, abs(x))))
shape('slash', [(0, .96), (.055, .12), (.60, .40), (.10, .02), (.70, -.20), (.07, -.10), (.16, -.80), (0, -.16), (-.30, -.66), (-.08, -.06), (-.80, -.10), (-.10, .06), (-.46, .52), (-.055, .14)], 192, 192, .018,
      lambda x, y: 1 - .75 * ss(.3, 1, math.hypot(x, y)), lambda x, y: 1 - ss(.1, .6, math.hypot(x, y)))
shape('fin', [(0, .95), (.29, .36), (.74, -.28), (.34, -.17), (.18, -.50), (0, -.93), (-.18, -.53), (-.35, -.18), (-.78, -.32), (-.29, .36)], 128, 224, .07, lambda x, y: 1, lambda x, y: 1, .17, False)


# ---------- the parts of an Effekseer file ----------
def r(c, d=0): return dict(Center=c, Max=c + d, Min=c - d)
def v3(x=0, y=0, z=0, dx=0, dy=0, dz=0): return dict(X=r(x, dx), Y=r(y, dy), Z=r(z, dz))
def col(h, a=255): return dict(R=int(h[0:2], 16), G=int(h[2:4], 16), B=int(h[4:6], 16), A=a)
def node(name, count=1, life=10, dl=0, delay=0, every=None, bind=None, loc=None, rot=None, scale=None, tex=None, add=False, fadeout=0, draw=None, kids=(), stay=False, flow=None):
    """add: light that brightens what is behind it. Without it: paint that covers it"""
    C = {'MaxGeneration': {'Infinite': 'True'} if count is None else {'Value': count}, 'Life': r(life, dl)}
    if delay: C['GenerationTimeOffset'] = r(delay)
    if every: C['GenerationTime'] = r(every)
    elif count and count > 1: C['GenerationTime'] = r(.0001)
    if bind is not None: C['LocationEffectType'] = C['RotationEffectType'] = C['ScaleEffectType'] = bind
    if stay: C['Removal'] = {'WhenLifeIsExtinct': 'False', 'WhenParentIsRemoved': 'True'}
    N = {'CommonValues': C}
    if loc: N['LocationValues'] = loc
    if rot: N['RotationValues'] = rot
    if scale: N['ScalingValues'] = scale
    R = {'AlphaBlend': 2 if add else 1}
    if tex: R['ColorTexture'] = 'tex/' + tex + '.png'
    if fadeout: R['FadeOutType'] = 1; R['FadeOut'] = {'Frame': fadeout}
    if flow:  # (picture that masks it, how many times the picture fits, speed per frame): the picture runs along the shape and only shows inside the mask
        R.update(UV=3, Wrap=0, UVScroll=dict(Size=dict(X=r(1), Y=r(flow[1])), Speed=dict(X=r(0), Y=r(flow[2]))))
        N['AdvancedRendererCommonValuesValues'] = {'AlphaTextureParam': {'Enabled': 'True', 'Texture': 'tex/' + flow[0] + '.png'}}
    N['RendererCommonValues'] = R; N['DrawingValues'] = draw or {'Type': 0}; N['Name'] = name
    if kids: N['Children'] = [('Node', k) for k in kids]
    return N
def light(name, **k): return node(name, add=True, **k)
def paint(name, **k): return node(name, add=False, **k)
SETTLE, LATE = dict(StartSpeed=30, EndSpeed=-30), dict(StartSpeed=-30, EndSpeed=30)  # starts fast and settles, or holds and then goes
def fly(a, b): return dict(Type=2, Easing=dict(Start=a, End=b, **SETTLE))
def drift(p, v): return dict(Type=1, PVA=dict(Location=v3(0, 0, 0, *p), Velocity=v3(*v)))
def at(x=0, y=0, z=0): return dict(Fixed=dict(Location=dict(X=x, Y=y, Z=z)))
def turned(x=0, y=0, z=0): return dict(Fixed=dict(Rotation=dict(X=x, Y=y, Z=z)))
def anyway(spin=0, spread=180): return dict(Type=1, PVA=dict(Rotation=dict(Z=r(0, spread)), Velocity=dict(Z=r(0, spin))))
def still(x, y=None): return dict(Fixed=dict(Scale=dict(X=x, Y=y or x, Z=1)))
def grow(a, b, d=0, q=SETTLE): return dict(Type=4, SingleEasing=dict(Start=r(a), End=r(b, d), **q))
def shrink(a, spread): return dict(Type=4, SingleEasing=dict(Start=r(a, spread), End=r(0), **LATE))
def size(a, b): return dict(Type=2, Easing=dict(Start=v3(*a), End=v3(*b), **LATE))
CAMERA, TURNING, FLAT, ALONG = 0, 3, 2, 4  # which way a picture looks: at the camera, at the camera but turned, its own way, or along the way it flies
def look(way, c, a=255, c2=None, a2=None):
    if c2 is None: return dict(Type=2, ColorAll=dict(Fixed=col(c, a)), Sprite=dict(Billboard=way))
    one = lambda h, al: {n: r(v) for n, v in zip('RGBA', [*[int(h[i:i + 2], 16) for i in (0, 2, 4)], al])}
    return dict(Type=2, ColorAll=dict(Type=2, Easing=dict(Start=one(c, a), End=one(c2, a if a2 is None else a2), StartSpeed=0, EndSpeed=0)), Sprite=dict(Billboard=way))
def trail(name, c, wide, life, a=255, z=0, tex=None, soft=True, back=.3):
    T = dict(Type=6, Track={'TrackSizeFor_Fixed': 0, 'TrackSizeMiddle_Fixed': wide, 'TrackSizeBack_Fixed': wide * back})
    for k in 'Left LeftMiddle Center CenterMiddle Right RightMiddle'.split(): T['TrailColor' + k] = dict(Fixed=col(c, a if not soft or k == 'CenterMiddle' else a // 2 if tex and 'Middle' in k else 0))
    return node(name, count=None, life=life, every=1, bind=1, loc=at(0, 0, z), tex=tex, add=soft, draw=T)


# ---------- the effects. Every line at this level is a layer with its own sliders on the effects page ----------
WHITE, PALE, SKY, BLUE, DEEP, VIOLET, EDGE, INK = 'FFFFFF', 'DDF4FF', '8FDCFF', '3C9BEA', '1F55D8', '6F63F2', '16339A', '101C55'

def arrow(pic, edge_c, body_c, light_c, long, a=255):
    part = lambda n, c, tex, y, al=255: paint(n, stay=True, loc=at(y=y, z=-.5), rot=turned(90), scale=still(3.0, long), tex=tex, draw=look(FLAT, c, al))
    return node('Arrow', stay=True, kids=[part('Edge', edge_c, pic + '_line', 0, a), part('Body', body_c, pic, .01), part('Light', light_c, pic + '_core', .02)])
def dust(every, life, width): return light('Dust', count=None, every=every, life=life, dl=life / 2, bind=1, loc=fly(v3(0, 0, -1, .3, .2, 1.0), v3(0, .2, -.6, .8, .4, 1.8)), scale=shrink(width, .11), tex='glow', draw=look(CAMERA, SKY, 240, DEEP))

shot = [
    light('Glow', stay=True, scale=still(3.2), tex='glow', draw=look(CAMERA, BLUE, 70)),
    trail('Trail', BLUE, 1.5, 11, 170, z=-1.0, back=.15),
    trail('Wisps', SKY, 1.6, 15, 170, z=-.8, tex='wisps', back=.5),
    trail('Thread', PALE, .34, 9, 190, z=-1.0, back=.05),
    dust(1.0, 20, .17),
    arrow('lance', EDGE, '3A97EE', 'D4F2FF', 6.0, 230),
]
shot2 = [
    light('Glow', stay=True, scale=still(3.4), tex='glow', draw=look(CAMERA, BLUE, 55)),
    node('Trail', stay=True, kids=[trail('Trail edge', INK, 1.36, 8, z=-.7, soft=False, back=.1), trail('Trail body', '2F8DF0', 1.04, 9, z=-.7, soft=False, back=.05), trail('Trail light', 'A6E4FF', .4, 6, z=-.7, soft=False, back=.02)]),
    dust(1.3, 18, .2),
    arrow('fin', INK, '2F8DF0', 'A6E4FF', 5.4),
]
# The night sky look: Omie's paintings (people/Omie/designs/eon/q), cut into parts by tools/fx-cut.js. Their colours are in the pictures, so most layers are WHITE
flat = lambda name, pic, wide, long, front, a=255, **k: paint(name, loc=at(z=front - long / 2), rot=turned(90), scale=still(wide, long), tex=pic, draw=look(FLAT, WHITE, a), **k)
# the same, but it grows out of the bow as it flies off: the front keeps its place, the back follows
STEADY = dict(StartSpeed=0, EndSpeed=0)
def pulled(name, pic, a=255, wide=4.0, long=16.0, front=2.0, small=.36, frames=14, add=False, **k): short = long * small; return node(name, stay=True, life=frames, rot=turned(90), tex=pic, draw=look(FLAT, WHITE, a), add=add, loc=dict(Type=2, Easing=dict(Start=v3(z=front - short / 2), End=v3(z=front - long / 2), **STEADY)), scale=dict(Type=2, Easing=dict(Start=v3(wide * small, short, 1), End=v3(wide, long, 1), **STEADY)), **k)
def shard(n, count, wide, long, out): return paint(f'Shard {n}', count=count, life=22, dl=6, loc=fly(v3(0, 0, .2, .4, .1, .4), v3(0, .1, out, 2.6, .4, 1.5)), scale=size((wide, long, 1), (wide * .5, long * .5, 1)), tex=f'sky_shard{n}', fadeout=7, draw=look(ALONG, WHITE))
sky_shot = [
    light('Dust', count=None, every=.6, life=24, dl=10, bind=1, loc=fly(v3(0, 0, -2.4, .7, .1, 1.0), v3(0, .2, -2.4, 1.1, .3, 1.5)), scale=shrink(.17, .1), tex='glow', draw=look(CAMERA, PALE, 255, DEEP)),
    light('Stars', count=None, every=3, life=20, dl=8, bind=1, loc=fly(v3(0, 0, -1.4, .6, .2, .8), v3(0, .2, -1.2, 1.1, .4, 1.2)), scale=shrink(.75, .35), tex='sky_star', draw=look(CAMERA, WHITE)),
    pulled('Blade', 'sky_blade'),
    pulled('Sky inside', 'sky_flow', 105, add=True, flow=('sky_inside', 1.5, -.035)),
]
sky_release = [
    flat('Plume', 'sky_plume', 2.4, 4.6, 1.8, 230, life=10, fadeout=9),
    light('Flash', life=8, scale=size((3.4, 3.4, 1), (.5, .5, 1)), tex='sky_star', draw=look(CAMERA, WHITE)),
    light('Stars', count=6, life=16, dl=6, loc=fly(v3(0, 0, 0, .2, .2, .2), v3(0, .3, .8, 1.1, .7, 1.0)), scale=shrink(.6, .3), tex='sky_star', draw=look(CAMERA, WHITE)),
]
sky_hit = [
    light('Glow', life=13, scale=grow(3.2, 4.6), tex='glow', fadeout=11, draw=look(CAMERA, BLUE, 120, VIOLET)),
    paint('Cloud', life=16, loc=fly(v3(), v3(z=.8)), rot=anyway(), scale=grow(2.4, 4.6), tex='sky_flash', fadeout=13, draw=look(TURNING, WHITE, 170)),
    paint('Mist', life=32, delay=3, loc=fly(v3(z=.8), v3(z=2.2)), rot=turned(90), scale=dict(Type=2, Easing=dict(Start=v3(1.8, 3.2, 1), End=v3(2.8, 5.6, 1), **SETTLE)), tex='sky_dust', fadeout=26, draw=look(FLAT, WHITE, 210)),
    paint('Wisps', count=3, life=15, dl=4, loc=fly(v3(0, 0, 0, .2, .1, .2), v3(0, .1, 2.4, 2.0, .4, 1.4)), scale=size((1.5, 3.4, 1), (1.0, 2.6, 1)), tex='sky_plume', fadeout=10, draw=look(ALONG, WHITE, 210)),
    node('Shards', life=40, kids=[shard(1, 2, .74, 2.9, 4.6), shard(2, 3, .58, 2.2, 3.8), shard(3, 4, .42, 1.3, 4.2), shard(4, 5, .40, 1.1, 2.6)]),
    light('Flash', life=8, scale=size((4.4, 4.4, 1), (1.0, 1.0, 1)), tex='sky_flash', fadeout=3, draw=look(CAMERA, WHITE)),
    light('Dust', count=30, life=30, dl=13, loc=fly(v3(0, 0, 0, .3, .3, .3), v3(0, .6, 2.4, 2.9, 1.2, 2.8)), scale=shrink(.2, .13), tex='glow', draw=look(CAMERA, PALE, 255, DEEP)),
    light('Stars', count=14, life=26, dl=11, loc=fly(v3(0, 0, 0, .3, .3, .3), v3(0, .6, 2.2, 2.5, 1.0, 2.4)), scale=shrink(.7, .4), tex='sky_star', draw=look(CAMERA, WHITE)),
    light('Twinkles', count=5, every=3, delay=9, life=15, dl=5, loc=drift((1.5, .8, 1.5), (0, .01, .02)), scale=shrink(1.2, .4), tex='sky_star', draw=look(CAMERA, WHITE)),
]
release = [
    light('Glow', life=9, scale=grow(2.4, 3.2), tex='glow', fadeout=8, draw=look(CAMERA, BLUE, 90, DEEP)),
    light('Flare', life=8, scale=grow(3.4, .8), tex='flare', fadeout=5, draw=look(TURNING, SKY, 200, BLUE)),
    light('Ring', life=11, loc=fly(v3(), v3(z=1.3)), scale=grow(.6, 2.7), tex='ring', fadeout=9, draw=look(FLAT, SKY, 170, DEEP)),
    light('Streaks', count=5, life=9, dl=3, loc=fly(v3(), v3(0, .15, 2.8, .7, .5, .9)), scale=size((.18, 1.4, 1), (.03, .3, 1)), tex='ray', draw=look(ALONG, SKY, 220, DEEP)),
    light('Dust', count=7, life=22, dl=9, loc=fly(v3(0, 0, 0, .2, .2, .2), v3(0, .4, .5, 1.0, .8, .9)), scale=shrink(.22, .14), tex='glow', draw=look(CAMERA, SKY, 240, DEEP)),
]
cut = lambda n, c, tex, z, life, a=255: paint(n, life=life, loc=at(z=z), tex=tex, fadeout=5, draw=look(FLAT, c, a))
hit = [
    light('Glow', life=14, scale=grow(4.4, 5.6), tex='glow', fadeout=12, draw=look(CAMERA, BLUE, 80, DEEP)),
    light('Burst', life=12, rot=anyway(), scale=grow(2.4, 6.4), tex='burst', fadeout=10, draw=look(TURNING, SKY, 120, DEEP)),
    light('Ring', life=15, loc=at(y=-1.1), rot=turned(90), scale=grow(1, 6), tex='ring', fadeout=12, draw=look(FLAT, BLUE, 150, DEEP)),
    node('Slash', life=10, rot=dict(Type=1, PVA=dict(Rotation=dict(X=r(90), Z=r(0, 180)))), scale=grow(5.6, 2.2, q=LATE), kids=[cut('Edge', EDGE, 'slash_line', 0, 8, 210), cut('Body', BLUE, 'slash', .004, 9), cut('Light', PALE, 'slash_core', .008, 10)]),
    light('Streaks', count=8, life=12, dl=4, loc=fly(v3(), v3(0, .5, 3.9, 1.5, 1.2, 1.5)), scale=size((.26, 1.9, 1), (.04, .4, 1)), tex='ray', draw=look(ALONG, SKY, 230, DEEP)),
    light('Dust', count=18, life=28, dl=12, loc=fly(v3(0, 0, 0, .3, .3, .3), v3(0, 1.0, 1.4, 2.1, 1.2, 1.9)), scale=shrink(.26, .18), tex='glow', draw=look(CAMERA, SKY, 255, DEEP)),
    light('Twinkles', count=6, every=2.4, delay=4, life=11, dl=4, loc=drift((1.8, 1.0, 1.8), (0, .015, .02)), rot=anyway(0, 25), scale=shrink(.9, .4), tex='flare', draw=look(TURNING, PALE, 220, BLUE)),
]
left = [
    light('Glow', life=16, scale=grow(3.4, 1.4), tex='glow', fadeout=12, draw=look(CAMERA, BLUE, 110, DEEP)),
    light('Mist', count=4, life=36, dl=8, loc=drift((.5, 1.2, .5), (0, .012, .012)), rot=anyway(1), scale=grow(2.2, 3.6, .6), tex='cloud', fadeout=30, draw=look(TURNING, BLUE, 120, VIOLET)),
    light('Dust', count=34, life=40, dl=18, loc=drift((.6, 1.7, .6), (0, .02, .012, .022, .018, .022)), scale=shrink(.28, .2), tex='glow', draw=look(CAMERA, PALE, 255, DEEP)),
    light('Twinkles', count=11, every=1.8, life=13, dl=5, loc=drift((.9, 1.8, .9), (0, .02, 0)), rot=anyway(0, 25), scale=shrink(1.0, .45), tex='flare', draw=look(TURNING, PALE, 240, BLUE)),
]
arrive = [
    light('Glow', life=10, scale=grow(2.2, 3.6), tex='glow', fadeout=9, draw=look(CAMERA, BLUE, 90, DEEP)),
    light('Ring', life=14, loc=at(y=-2), rot=turned(90), scale=grow(1, 4.6), tex='ring', fadeout=12, draw=look(FLAT, SKY, 170, DEEP)),
    light('Dust', count=14, life=24, dl=10, loc=fly(v3(0, 0, 0, .4, 1.2, .4), v3(0, .6, 0, 1.6, 1.5, 1.6)), scale=shrink(.24, .16), tex='glow', draw=look(CAMERA, SKY, 240, DEEP)),
]


# ---------- saving ----------
def xml(k, v):
    inner = ''.join(xml(*i) for i in (v.items() if isinstance(v, dict) else v)) if isinstance(v, (dict, list)) else str(round(v, 4) if isinstance(v, float) else v)
    return f'<{k}>{inner}</{k}>'
for name, nodes, end in (('eon_q_release', release, 30), ('eon_q_shot', shot, 60), ('eon_q_shot2', shot2, 60), ('eon_sky_release', sky_release, 30), ('eon_sky_shot', sky_shot, 60), ('eon_sky_hit', sky_hit, 60), ('eon_q_hit', hit, 40), ('eon_e_left', left, 60), ('eon_e_arrive', arrive, 40)):
    if ONLY and name not in ONLY: continue
    draft, out = (os.path.normpath(os.path.join(OUT, name + e)) for e in ('.efkproj', '.efkefc'))
    tree = xml('Root', {'Name': 'Root', 'Children': [('Node', n) for n in nodes]}) + f'<ToolVersion>1.80.8</ToolVersion><Version>3</Version><StartFrame>0</StartFrame><EndFrame>{end}</EndFrame><IsLoop>True</IsLoop>'
    open(draft, 'w').write('<?xml version="1.0" encoding="utf-8"?><EffekseerProject>' + tree + '</EffekseerProject>')
    if os.path.exists(out): os.remove(out)
    subprocess.run([EXE, '-cui', '-in', draft, '-o', out], stdout=subprocess.DEVNULL); os.remove(draft)
    print(name, os.path.getsize(out))
