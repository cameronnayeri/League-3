"""The full splash arts for the menu (public/splash.js), made from the same pictures as the portraits.

    python3 people/Cameron/face/splash.py <folder with the splash arts> [champion ...]

Which picture belongs to whom is only in CROPS in crop.py, so a new art is one changed line there, then run both.
Each champion gets two: <key>.jpg, the full one, and <key>.small.jpg for the list on the right.
A champion without one shows the portrait there. SPOT in public/splash.js says where the face is. Needs Pillow.
"""
import ast
import os
import sys

from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '../../../public/assets/splash')

if len(sys.argv) < 2:
    sys.exit(__doc__)
tree = ast.parse(open(os.path.join(HERE, 'crop.py')).read())
CROPS = next(ast.literal_eval(n.value) for n in tree.body if isinstance(n, ast.Assign) and n.targets[0].id == 'CROPS')
os.makedirs(OUT, exist_ok=True)
for key in sys.argv[2:] or CROPS:
    art = Image.open(os.path.join(sys.argv[1], CROPS[key][0])).convert('RGB')
    art.save(os.path.join(OUT, key + '.jpg'), quality=88, optimize=True, progressive=True)
    art.resize((880, round(880 * art.height / art.width)), Image.LANCZOS).save(
        os.path.join(OUT, key + '.small.jpg'), quality=82, optimize=True, progressive=True)
    print(key)
