"""Makes the light copies of Valve's pictures that the website shows: public/pic/<path>.webp, about nine times smaller than the originals.
Run `npm run pics` after a patch brings a new hero, skill or item. Until then the website shows Valve's original for the new ones.
Needs Pillow. If Valve redraws a picture that is already here, run it with --all and raise PIC in public/sw.js."""
import concurrent.futures as cf, io, os, sys, urllib.request
from PIL import Image

CDN, OUT = 'https://cdn.cloudflare.steamstatic.com/apps/dota2/images/dota_react/', os.path.join(os.path.dirname(__file__), '..', 'public', 'pic')
everything = '--all' in sys.argv

def one(path):
    to = os.path.join(OUT, path[:-4] + '.webp')
    if os.path.exists(to) and not everything: return None
    try: raw = urllib.request.urlopen(CDN + path, timeout=30).read()
    except Exception as e: return f'{path}: {e}'
    im = Image.open(io.BytesIO(raw)); im = im.convert('RGBA' if im.mode in ('P', 'LA', 'RGBA') else 'RGB')
    os.makedirs(os.path.dirname(to), exist_ok=True); im.save(to, 'WEBP', quality=80, method=6, alpha_quality=85)
    return f'{path}: {len(raw) // 1024} KB to {os.path.getsize(to) // 1024} KB'

with cf.ThreadPoolExecutor(12) as pool: said = [x for x in pool.map(one, sys.stdin.read().split()) if x]
print('\n'.join(said) or 'Every picture already has its light copy.')
