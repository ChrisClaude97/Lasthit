"""
Records the voice of LastHit: one voice, the same on every computer, in Spanish and in English (owner, Dec 27 2026: "audio is in Spanglish";
Dec 28 2026: "la voz no me gusta, arréglala a una voz más familiar").

  node --import tsx scripts/voice/lines.ts > lines.json
  python3 scripts/voice/record.py lines.json <models> <work> record [part of parts]   # one mp3 per line in <work>, skips the ones it has
  python3 scripts/voice/record.py lines.json <models> <work> pack                      # public/voice/<version>/<language>/<pack>.bin

<models>: the folder of Supertone/supertonic-3 (OpenRAIL-M: free also for commercial use, and the app has to say that the voice is made with a
computer, which it does next to its switch). Needs the packages supertonic and numpy, and ffmpeg. Nothing of this runs on the server or in the app.
"""
import hashlib, json, os, re, struct, subprocess, sys
from pathlib import Path

LINES, MODELS, WORK, DO = json.load(open(sys.argv[1])), Path(sys.argv[2]), Path(sys.argv[3]), sys.argv[4]
VOICE, R, SPEED, STEPS = 'M1', 24000, 1.1, 10
# How a name written for the ear is spelled for this voice, which reads letters.
SPELL = {'es': {'roʃˈan': 'Roshan', 'ˈIO': 'Aio', 'lˈɛʃɹæk': 'Leshrac', 'lˈɪʧ': 'Lich', 'mwˈɛɹtə': 'Muerta', 'mɪɹˈɑnə': 'Mirana', 'mˈɑɹsi': 'Marci', 'nˈɛkɹəfˌOs': 'Necrofos', 'pˌæŋɡəlˈɪɹ': 'Pangolier', 'tɹˈiənt pɹətˈɛktəɹ': 'Trient Protector', 'ˈɑmninˌIt': 'Omninait'}}
SPELL['en'] = {**SPELL['es'], 'ɹˈOʃæn': 'Roshan', 'ˈIO': 'Eye-oh', 'nˈɛkɹəfˌOs': 'Necrophos', 'tɹˈiənt pɹətˈɛktəɹ': 'Treant Protector', 'ˈɑmninˌIt': 'Omni-knight'}

def every():
    return [(l, pack, key, text) for l in ('es', 'en') for pack, x in LINES[l].items() for key, text in x.items()]
def file(l, text):
    return WORK / f"{l}-{hashlib.sha256(text.encode()).hexdigest()[:20]}.mp3"

def said(text, l):
    return re.sub(r'\{(/?)([^}]*?)/?\}', lambda m: SPELL[l][m[2]] if m[1] else m[2], text)
def record(part, parts):
    import numpy as np
    from supertonic import TTS
    net = TTS(auto_download=False, model_dir=str(MODELS), intra_op_num_threads=1); style = net.get_voice_style(voice_name=VOICE)
    todo, seen = [], set()
    for l, _, _, text in every():
        if (l, text) not in seen: seen.add((l, text)); todo.append((l, text))
    for i, (l, text) in enumerate(todo):
        f = file(l, text)
        if i % parts != part or f.exists(): continue
        w = np.squeeze(net.synthesize(said(text, l), voice_style=style, lang=l, total_steps=STEPS, speed=SPEED)[0]).astype(np.float32); raw = net.sample_rate
        # Only the speech, with a soft start and end, and all the lines equally loud.
        n = raw // 100; e = np.sqrt((w[:len(w) // n * n].reshape(-1, n) ** 2).mean(1)); on = np.where(e > 0.006)[0]; w = w[max(0, on[0] * n - n * 3):(on[-1] + 1) * n + n * 7].copy()
        k = np.sqrt((e[e > 0.012] ** 2).mean()); w = np.tanh(w * (0.17 / k)) * 0.97; w[:n] *= np.linspace(0, 1, n); w[-n * 3:] *= np.linspace(1, 0, n * 3)
        t = f.with_suffix(f'.{part}.tmp'); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(raw), '-ac', '1', '-i', '-', '-ar', str(R), '-c:a', 'libmp3lame', '-b:a', '32k', '-write_xing', '0', '-id3v2_version', '0', '-f', 'mp3', str(t)], input=w.astype('<f4').tobytes(), check=True); t.rename(f)

def pack():
    """One file per pack: the length of the list, the list (piece: where it starts, how long), and the recordings."""
    out = {}
    for l, name, key, text in every(): out.setdefault((l, name), {})[key] = file(l, text).read_bytes()
    files = {}
    for (l, name), x in sorted(out.items()):
        at, index = 0, {}
        for k, b in x.items(): index[k] = [at, len(b)]; at += len(b)
        head = json.dumps(index, separators=(',', ':')).encode(); files[f'{l}/{name}.bin'] = struct.pack('<I', len(head)) + head + b''.join(x.values())
    v = hashlib.sha256(b''.join(files[k] for k in sorted(files))).hexdigest()[:12]; root = Path(__file__).resolve().parents[2]
    for k, b in files.items(): f = root / 'public/voice' / v / k; f.parent.mkdir(parents=True, exist_ok=True); f.write_bytes(b)
    ids = sorted(int(n[1:]) for l, n in out if l == 'es' and n[0] == 'h')
    (root / 'src/recorded.ts').write_text(f"/** Made by scripts/voice/record.py: the folder of the recordings, the words they were made from, and the heroes they have. */\nexport const VERSION = '{v}', PRINT = '{LINES['print']}', HEROES: number[] = {json.dumps(ids)};\n")
    print(v, len(files), 'files', sum(map(len, files.values())) // 1000, 'kB')

WORK.mkdir(parents=True, exist_ok=True)
if DO == 'pack': pack()
else: record(*(int(x) for x in (sys.argv[5] if len(sys.argv) > 5 else '0/1').split('/')))
