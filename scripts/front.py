"""Makes the picture behind the way in: public/pic/front.webp (computer) and front-s.webp (phone), out of Valve's own hero renders.
It fades into nothing at its edges, so it sits on the dark look and on the light one. Needs Pillow: python3 scripts/front.py <folder with the renders>.
The renders come from cdn.cloudflare.steamstatic.com/apps/dota2/videos/dota_react/heroes/renders/<hero>.png."""
import os, sys
from PIL import Image, ImageChops, ImageDraw, ImageFilter

SRC, OUT = sys.argv[1], os.path.join(os.path.dirname(__file__), '..', 'public', 'pic')
def hero(name, size, flip=False):
    i = Image.open(os.path.join(SRC, f'{name}.png')).convert('RGBA').resize((size, size), Image.LANCZOS)
    return i.transpose(Image.FLIP_LEFT_RIGHT) if flip else i
def ramp(w, h, l, r, t, b):
    """How much is seen at each point: nothing at the edge, all of it after that many pixels."""
    e = lambda n, a, z: [min(1, k / a if a else 1, (n - 1 - k) / z if z else 1) for k in range(n)]
    s = lambda x: int(255 * x * x * (3 - 2 * x))
    x = Image.new('L', (w, 1)); x.putdata([s(v) for v in e(w, l, r)]); y = Image.new('L', (1, h)); y.putdata([s(v) for v in e(h, t, b)])
    return ImageChops.multiply(x.resize((w, h)), y.resize((w, h)))
def make(w, h, cast, glow, edge, name, quality):
    im = Image.new('RGBA', (w, h), (0, 0, 0, 0)); g = Image.new('RGBA', (w, h), (20, 70, 150, 0)); d = ImageDraw.Draw(g)
    for box, color in glow: d.ellipse(box, fill=color)
    im.alpha_composite(g.filter(ImageFilter.GaussianBlur(w // 14)))
    for who, size, x, y, flip in cast:
        layer = Image.new('RGBA', (w, h), (0, 0, 0, 0)); p = hero(who, size, flip); layer.paste(p, (x, y), p); im.alpha_composite(layer)
    im.putalpha(ImageChops.multiply(im.getchannel('A'), ramp(w, h, *edge)))
    to = os.path.join(OUT, name); im.save(to, 'WEBP', quality=quality, method=6, alpha_quality=100); print(name, os.path.getsize(to) // 1024, 'KB')
make(1500, 900, [('phantom_assassin', 1120, -60, 40, False), ('invoker', 1120, 520, 60, False), ('juggernaut', 1330, 130, 10, False)], [((160, 60, 760, 700), (34, 120, 220, 150)), ((760, 80, 1300, 660), (120, 60, 200, 120))], (70, 90, 0, 420), 'front.webp', 74)
make(820, 560, [('phantom_assassin', 700, -90, 40, False), ('invoker', 700, 270, 50, False), ('juggernaut', 830, 0, 10, False)], [((60, 30, 430, 430), (34, 120, 220, 150)), ((420, 40, 780, 400), (120, 60, 200, 120))], (40, 40, 0, 250), 'front-s.webp', 70)
