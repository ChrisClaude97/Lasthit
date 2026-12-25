"""One small sheet with every item and one with every portrait: public/pic/tiles/. The app shows the piece of the sheet
while the sharp picture is on its way, so nobody sees letters in its place. Run by `npm run pics`, after the light copies. Needs Pillow."""
import glob, hashlib, json, math, os
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__)); PIC, OUT, LIST = os.path.join(HERE, '..', 'public', 'pic'), os.path.join(HERE, '..', 'public', 'pic', 'tiles'), os.path.join(HERE, '..', 'src', 'data', 'tiles.json')
KINDS = {'items': (44, 32, 62), 'heroes': (64, 36, 60)}
os.makedirs(OUT, exist_ok=True); sheets = {}
for old in glob.glob(os.path.join(OUT, '*.webp')): os.remove(old)
for kind, (w, h, q) in KINDS.items():
    names = sorted(os.path.basename(f)[:-5] for f in glob.glob(os.path.join(PIC, kind, '*.webp'))); cols = math.ceil(math.sqrt(len(names))); rows = math.ceil(len(names) / cols)
    sheet = Image.new('RGB', (cols * w, rows * h), (35, 81, 89))
    for i, n in enumerate(names):
        im = Image.open(os.path.join(PIC, kind, n + '.webp')).convert('RGBA').resize((w, h), Image.LANCZOS); sheet.paste(im, ((i % cols) * w, (i // cols) * h), im)
    tmp = os.path.join(OUT, kind + '.webp'); sheet.save(tmp, 'WEBP', quality=q, method=6)
    v = hashlib.sha256(open(tmp, 'rb').read()).hexdigest()[:8]; file = f'{kind}-{v}.webp'; os.rename(tmp, os.path.join(OUT, file)); sheets[kind] = {'file': file, 'cols': cols, 'rows': rows, 'names': names}
    print(kind, len(names), f'{os.path.getsize(os.path.join(OUT, file)) // 1024} KB')
json.dump(sheets, open(LIST, 'w'), separators=(',', ':')); print('list', os.path.getsize(LIST) // 1024, 'KB')
