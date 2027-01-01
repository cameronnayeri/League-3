"""The champion portraits in the menus, cut out of Cameron's splash arts.

    python3 people/Cameron/face/crop.py <folder with the splash arts> [champion ...]

The splash arts are not on GitHub, they are in the project files (splash-arts).
A new picture for somebody: change the file name and the square around the face
below, then run it with that champion's key. The menu shows a wide slice of the
square: FACE_AT in public/game.js says how far down. Needs Pillow.
"""
import os
import sys

from PIL import Image

SIZE = 256
OUT = os.path.join(os.path.dirname(__file__), '../../../public/assets/face')

# key: (picture, left, top, how wide the square is)
CROPS = {
    'clobber': ('clobber.png', 640, 25, 300),
    'snorkel': ('snorkel.png', 800, 25, 330),
    'drunk': ('drunk.png', 825, 55, 310),
    'ike': ('ike-close.png', 690, 10, 240),
    'smokey': ('smokey-draft.png', 965, 15, 390),
    'roamer': ('roamer-ok-for-now.png', 655, 25, 270),
    'nue': ('goro.png', 460, 115, 420),
    'servo': ('servo.png', 765, 10, 510),
    'boulder': ('boulder.png', 510, 0, 360),
    'tarot': ('tarot.png', 520, 60, 350),
    'crow': ('crow.png', 560, 55, 320),
    'eon': ('eon.png', 590, 15, 335),
}

if len(sys.argv) < 2:
    sys.exit(__doc__)
for key in sys.argv[2:] or CROPS:
    name, x, y, s = CROPS[key]
    art = Image.open(os.path.join(sys.argv[1], name)).convert('RGB')
    art.crop((x, y, x + s, y + s)).resize((SIZE, SIZE), Image.LANCZOS).save(
        os.path.join(OUT, key + '.jpg'), quality=88, optimize=True)
    print(key)
