"""Eon's Q as real 3D, for Omie to tune in the Effekseer editor.

  python people/Omie/fx/q/make.py          shapes (shapes/*.efkmodel) and, only if it is not there yet, the starting file eon_q.efkefc
  python people/Omie/fx/q/make.py --fresh  also writes eon_q.efkefc again, throwing away what was tuned in it

Sizes are in Effekseer units: 1 = 40 game units. The shot flies toward +Z and the hit spot is at 0.
The textures in tex/ are from Effekseer's sample effects (CC-0, see tex/CREDIT.txt).
Needs Effekseer 1.80.8 in Tools in your home folder.
"""
import glob, math, os, random, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = glob.glob(os.path.expanduser('~/Tools/Effekseer-1.80.8/editor/*/Tool'))[0]
EXE, CONV = os.path.join(ROOT, 'Effekseer.exe'), os.path.join(ROOT, 'bin', 'tools', 'EffekseerResourceConverter.exe')
TAU = math.tau
def ss(a, b, x): x = max(0., min(1., (x - a) / (b - a))); return x * x * (3 - 2 * x)

# ---------- shapes. U goes around, V from the front (0) to the back (1). Colour fades the back away, black is see-through ----------
def save(name, V, F):
    """V: (x, y, z, u, v, brightness)"""
    p = os.path.join(HERE, 'shapes', name)
    with open(p + '.obj', 'w') as f:
        for x, y, z, u, v, c in V: f.write(f'v {x:.4f} {y:.4f} {z:.4f} {c:.3f} {c:.3f} {c:.3f}\n')
        for x, y, z, u, v, c in V: f.write(f'vt {u:.4f} {1 - v:.4f}\n')
        for a in F: f.write('f ' + ' '.join(f'{i + 1}/{i + 1}' for i in a) + '\n')
    subprocess.run([CONV, p + '.obj', '-o', p + '.efkmodel'], stdout=subprocess.DEVNULL, check=True); os.remove(p + '.obj')

def lathe(name, front, back, radius, glow, rings=48, sides=32):
    """A body of turning: radius(s) and glow(s) for s from 0 at the front to 1 at the back"""
    V, F = [], []
    for i in range(rings + 1):
        s = i / rings; z = front + (back - front) * s; r = radius(s)
        for j in range(sides + 1):
            a = TAU * j / sides; V.append((r * math.cos(a), r * math.sin(a), z, j / sides, s, glow(s)))
    n = sides + 1
    for i in range(rings):
        for j in range(sides): F.append((i * n + j, (i + 1) * n + j, (i + 1) * n + j + 1, i * n + j + 1))
    save(name, V, F)

# the measured Q: about 2.5 wide (100 game units), about 5 times as long, thickest a little behind the front
FRONT, BACK = 1.6, -10.9
def teardrop(width, back_thin=.04):
    def r(s):
        k = .14  # where it is thickest
        if s < k: return width / 2 * math.sqrt(max(0, 1 - ((k - s) / k) ** 2))
        return width / 2 * ((1 - (s - k) / (1 - k)) ** 1.4 * (1 - back_thin) + back_thin * (1 - s))
    return r
lathe_core = lambda: lathe('core', FRONT, BACK * .75, teardrop(1.7), lambda s: (1 - ss(.1, 1, s)) ** 1.2)
lathe_shell = lambda: lathe('shell', FRONT + .35, BACK, teardrop(2.6), lambda s: ss(0, .1, s) * (1 - ss(.15, 1, s)) ** 1.5)

def ribbons(name, count=3, turns=1.2, width=2.8, rings=60):
    V, F = [], []; R = teardrop(width)
    for k in range(count):
        b = len(V)
        for i in range(rings + 1):
            s = .06 + .94 * i / rings; z = FRONT + (BACK - FRONT) * s; r = max(R(s), .15 * (1 - s)); th = TAU * (k / count + turns * s)
            hw = .55 * (1 - s) ** .5
            for d in range(3):
                a = th + (d - 1) * hw; V.append((r * math.cos(a), r * math.sin(a), z, d / 2, s, (1 - ss(.2, 1, s)) * ss(.06, .14, s)))
        for i in range(rings):
            for d in range(2): F.append((b + i * 3 + d, b + (i + 1) * 3 + d, b + (i + 1) * 3 + d + 1, b + i * 3 + d + 1))
    save(name, V, F)

def guide():  # a gray post as tall as Eon (190 game units), only to judge size in the editor
    lathe('eon_size', 4.75, 0, lambda s: .45 * math.sqrt(max(0, 1 - (1 - 2 * min(s, 1 - s)) ** 8)) + .001, lambda s: .35, 16, 12)

# ---------- the Effekseer file ----------
def r(c, d=0): return dict(Center=c, Max=c + d, Min=c - d)
def v3(x=0, y=0, z=0, dx=0, dy=0, dz=0): return dict(X=r(x, dx), Y=r(y, dy), Z=r(z, dz))
def col(h, a=255): return dict(R=int(h[0:2], 16), G=int(h[2:4], 16), B=int(h[4:6], 16), A=a)
SETTLE, LATE, EVEN = dict(StartSpeed=30, EndSpeed=-30), dict(StartSpeed=-30, EndSpeed=30), dict(StartSpeed=0, EndSpeed=0)
LIFE = 36  # 0.6 seconds: the shot reaches its full range of 1200

def node(name, life=LIFE, kids=(), stay=False, count=1, every=None, bind=None, **parts):
    C = {'MaxGeneration': {'Infinite': 'True'} if count is None else {'Value': count}, 'Life': r(life) if not isinstance(life, tuple) else r(*life)}
    if every: C['GenerationTime'] = r(every)
    if bind is not None: C['LocationEffectType'] = C['RotationEffectType'] = C['ScaleEffectType'] = bind
    C['Removal'] = {'WhenLifeIsExtinct': 'False' if stay else 'True', 'WhenParentIsRemoved': 'True'}
    N = {'CommonValues': C, **parts, 'Name': name}
    N.setdefault('DrawingValues', {'Type': 0})
    if kids: N['Children'] = [('Node', k) for k in kids]
    return N

def looks(tex, add=True, fade=(3, 14), scroll=None):
    R = {'AlphaBlend': 2 if add else 1, 'ColorTexture': 'tex/' + tex, 'FadeInType': 1, 'FadeIn': {'Frame': fade[0]}, 'FadeOutType': 1, 'FadeOut': {'Frame': fade[1]}}
    if scroll:  # (how many times the texture goes around, along, speed around, speed along) per frame
        R.update(UV=3, Wrap=0, UVScroll=dict(Size=dict(X=r(scroll[0]), Y=r(scroll[1])), Speed=dict(X=r(scroll[2]), Y=r(scroll[3]))))
    return R

def model(name, shape, tex, colour, a, spin, scroll, thin=.35):
    """A 3D shape that spins around the way it flies, a texture sliding over it, and it gets thinner toward the end of its life"""
    return node(name, stay=False,
                RotationValues=dict(Type=1, PVA=dict(Rotation=dict(Z=r(0, 180)), Velocity=dict(Z=r(spin)))),
                ScalingValues=dict(Type=2, Easing=dict(Start=v3(1, 1, 1), End=v3(thin, thin, 1), **LATE)),
                RendererCommonValues=looks(tex, scroll=scroll),
                DrawingValues=dict(Type=5, ColorAll=dict(Fixed=col(colour, a)), Model=dict(Model='shapes/' + shape + '.efkmodel', Billboard=2, Culling=2)))

def sprite(name, tex, colour, a, size, z=0, **k):
    return node(name, ScalingValues=dict(Fixed=dict(Scale=dict(X=size, Y=size, Z=1))), LocationValues=dict(Fixed=dict(Location=dict(X=0, Y=0, Z=z))),
                RendererCommonValues=looks(tex), DrawingValues=dict(Type=2, ColorAll=dict(Fixed=col(colour, a)), Sprite=dict(Billboard=0)), **k)

PALE, SKY, BLUE = 'DDF4FF', '9FDCFF', '3C8CF0'
shot = node('Q', life=5, stay=True, kids=[  # grows out of the bow in its first 5 frames, then keeps its size
    model('Core', 'core', 'Noise2.png', PALE, 130, 18, (1, 1, .0, -.045)),
    model('Shell', 'shell', 'Aura.png', SKY, 200, -11, (2, 1, .012, -.06)),
    model('Ribbons', 'ribbons', 'Noise3.png', BLUE, 200, 7, (1, 2, 0, -.05)),
    sprite('Glow', 'ParticleCore.png', SKY, 110, 4.2, z=.4),
    node('Crumbs', count=None, every=1, life=(18, 8), bind=1,
         LocationValues=dict(Type=2, Easing=dict(Start=v3(0, 0, -2, .6, .6, 1.5), End=v3(0, .3, -2.3, 1.2, 1.2, 2), **SETTLE)),
         ScalingValues=dict(Type=4, SingleEasing=dict(Start=r(.35, .15), End=r(0), **LATE)),
         RendererCommonValues=looks('Particle1.png', fade=(1, 6)), DrawingValues=dict(Type=2, ColorAll=dict(Fixed=col(PALE)), Sprite=dict(Billboard=0))),
], ScalingValues=dict(Type=2, Easing=dict(Start=v3(.3, .3, .15), End=v3(1, 1, 1), **SETTLE)))
guide_node = node('Eon size (editor only)', life=60, bind=1, LocationValues=dict(Fixed=dict(Location=dict(X=3, Y=0, Z=-1.5))), RotationValues=dict(Fixed=dict(Rotation=dict(X=-90, Y=0, Z=0))),
                  RendererCommonValues={'AlphaBlend': 1}, DrawingValues=dict(Type=5, ColorAll=dict(Fixed=col('8A8F99')), Model=dict(Model='shapes/eon_size.efkmodel', Billboard=2, Culling=0)))

def xml(k, v):
    inner = ''.join(xml(*i) for i in (v.items() if isinstance(v, dict) else v)) if isinstance(v, (dict, list)) else str(round(v, 4) if isinstance(v, float) else v)
    return f'<{k}>{inner}</{k}>'

if __name__ == '__main__':
    os.makedirs(os.path.join(HERE, 'shapes'), exist_ok=True)
    lathe_core(); lathe_shell(); ribbons('ribbons'); guide()
    out = os.path.join(HERE, 'eon_q.efkefc')
    if '--fresh' in sys.argv or not os.path.exists(out):
        speed = 2000 / 40 / 60  # how far the shot flies each frame, only for watching it in the editor
        tree = xml('Root', {'Name': 'Root', 'Children': [('Node', shot), ('Node', guide_node)]}) + \
            xml('Behavior', {'LocationVelocity': {'X': 0, 'Y': 0, 'Z': round(speed, 4)}}) + '<ToolVersion>1.80.8</ToolVersion><Version>3</Version><StartFrame>0</StartFrame><EndFrame>50</EndFrame><IsLoop>True</IsLoop>'
        draft = out.replace('.efkefc', '.efkproj')
        open(draft, 'w').write('<?xml version="1.0" encoding="utf-8"?><EffekseerProject>' + tree + '</EffekseerProject>')
        if os.path.exists(out): os.remove(out)
        subprocess.run([EXE, '-cui', '-in', draft, '-o', out], stdout=subprocess.DEVNULL); os.remove(draft)
        print('wrote', out, os.path.getsize(out))
