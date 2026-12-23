# makes the baked sheets about four times smaller: 64 colors with see through ones, which is plenty for flat paint. bake.js runs it
import sys
from PIL import Image
for f in sys.argv[1:]:
    Image.open(f).convert('RGBA').quantize(256 if 'glow' in f else 64, method=Image.Quantize.FASTOCTREE).save(f, optimize=True)
