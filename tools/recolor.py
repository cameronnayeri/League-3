"""Another set of colors for a finished model, without Blender: python3 tools/recolor.py
Reads public/assets/beebo.glb and writes public/assets/beebo-magic.glb: the same body, bones and shading, with
  the coat   navy -> deep violet (in the picture, light and dark kept as they are)
  the bat    cream wood -> dark indigo wood, its red bands -> a pale blue light (the colors of the gear, kept on each corner)
Everything else stays. The model that is drawn is picked in the Effects tab, Beebo: his look. Needs Pillow."""
import io, json, struct, sys
from pathlib import Path
from PIL import Image

HERE = Path(__file__).resolve().parent.parent / 'public' / 'assets'
SRC, OUT = HERE / 'beebo.glb', HERE / 'beebo-magic.glb'
COAT_FROM, COAT_TO = (35, 58, 96), (64, 44, 128)  # sRGB, in the picture
lin = lambda h: tuple(round(((int(h[i:i + 2], 16) / 255) ** 2.2) * 65535) for i in (1, 3, 5))
GEAR = {  # the gear's own colors (16 bit, linear) -> new ones
    (59287, 51858, 37852): lin('#40318a'), (56032, 45473, 28452): lin('#33266e'),  # the bat, light and dark wood
    (42236, 2773, 1651): lin('#8fdcff'),  # its bands
}

d = SRC.read_bytes()
jl = struct.unpack_from('<I', d, 12)[0]
J = json.loads(d[20:20 + jl])
bl = struct.unpack_from('<I', d, 20 + jl)[0]
B = bytearray(d[28 + jl:28 + jl + bl])
views = [bytes(B[v.get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']]) for v in J['bufferViews']]

# the picture: every navy pixel keeps how light it is and takes the new color
iv = J['images'][0]['bufferView']
im = Image.open(io.BytesIO(views[iv])).convert('RGBA')
px = im.load()
for y in range(im.height):
    for x in range(im.width):
        r, g, b, a = px[x, y]
        if b > r * 1.45 and b > g * 1.2 and b > 40:  # navy, and its shaded folds
            k = (r + g + b) / sum(COAT_FROM)
            px[x, y] = tuple(min(255, round(c * k)) for c in COAT_TO) + (a,)
buf = io.BytesIO(); im.save(buf, 'PNG'); views[iv] = buf.getvalue()

# the gear: its colors are on the corners
n = 0
for mesh in J['meshes']:
    for p in mesh['primitives']:
        ci = p['attributes'].get('COLOR_0')
        if ci is None: continue
        A = J['accessors'][ci]; v = bytearray(views[A['bufferView']]); st = J['bufferViews'][A['bufferView']].get('byteStride') or 8
        assert A['componentType'] == 5123 and A['type'] == 'VEC4'
        for i in range(A['count']):
            o = A.get('byteOffset', 0) + i * st; c = struct.unpack_from('<3H', v, o)
            if c in GEAR: struct.pack_into('<3H', v, o, *GEAR[c]); n += 1
        views[A['bufferView']] = bytes(v)

# put the file together again: every piece on a multiple of 4
out = bytearray()
for v, data in zip(J['bufferViews'], views):
    while len(out) % 4: out.append(0)
    v['byteOffset'], v['byteLength'] = len(out), len(data); out += data
while len(out) % 4: out.append(0)
J['buffers'][0]['byteLength'] = len(out)
js = json.dumps(J, separators=(',', ':')).encode()
js += b' ' * (-len(js) % 4)
OUT.write_bytes(struct.pack('<III', 0x46546C67, 2, 28 + len(js) + len(out)) + struct.pack('<II', len(js), 0x4E4F534A) + js + struct.pack('<II', len(out), 0x004E4942) + out)
print(f'{OUT.name}: {OUT.stat().st_size} bytes, {n} corners of the gear recolored')
