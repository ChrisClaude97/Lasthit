"""
Records the voice of LastHit: one clean voice per language, the same on every computer. A computer without a Spanish voice read the
Spanish lines with an English one (owner, Dec 27 2026: "audio is in Spanglish").

  node --import tsx scripts/voice/lines.ts > lines.json
  python3 scripts/voice/record.py lines.json <models> <work> record [part of parts]   # one mp3 per line in <work>, skips the ones it has
  python3 scripts/voice/record.py lines.json <models> <work> pack                      # public/voice/<version>/<language>/<pack>.bin

<models>: model.onnx, tokenizer.json, ef_dora.bin and af_heart.bin of onnx-community/Kokoro-82M-v1.0-ONNX (Apache 2.0, a computer voice, nobody's
own). Needs numpy, onnxruntime, phonemizer-fork, espeakng-loader and ffmpeg. Nothing of this runs on the server or in the app.
"""
import hashlib, json, os, re, struct, subprocess, sys
from pathlib import Path

LINES, MODELS, WORK, DO = json.load(open(sys.argv[1])), Path(sys.argv[2]), Path(sys.argv[3]), sys.argv[4]
VOICE, R = {'es': 'ef_dora', 'en': 'af_heart'}, 24000
# From the letters of espeak to the ones the model learned: one for each diphthong and affricate.
EN = [('a^ɪ', 'I'), ('a^ʊ', 'W'), ('d^ʒ', 'ʤ'), ('e^ɪ', 'A'), ('t^ʃ', 'ʧ'), ('ɔ^ɪ', 'Y'), ('ə^l', 'ᵊl'), ('o^ʊ', 'O'), ('ʔˌn̩', 'tn'), ('ʔn', 'tn'), ('ʔ', 't'), ('aɪə', 'Iə'), ('ɚ', 'əɹ'), ('ɾ', 'T'), ('ɜːɹ', 'ɜɹ'), ('ɜː', 'ɜɹ'), ('ɪə', 'iə'), ('ː', ''), ('e', 'A'), ('r', 'ɹ'), ('x', 'k'), ('ç', 'k'), ('ɐ', 'ə'), ('ɬ', 'l'), ('̃', ''), ('o', 'ɔ'), ('^', '')]
ES = [('a^ɪ', 'I'), ('a^ʊ', 'W'), ('d^z', 'ʣ'), ('d^ʒ', 'ʤ'), ('e^ɪ', 'A'), ('o^ʊ', 'O'), ('s^s', 'S'), ('t^s', 'ʦ'), ('t^ʃ', 'ʧ'), ('ɔ^ɪ', 'Y'), ('^', '')]

def every():
    return [(l, pack, key, text) for l in ('es', 'en') for pack, x in LINES[l].items() for key, text in x.items()]
def file(l, text):
    return WORK / f"{l}-{hashlib.sha256(text.encode()).hexdigest()[:20]}.mp3"

def record(part, parts):
    import numpy as np, onnxruntime as ort, espeakng_loader
    from phonemizer.backend.espeak.wrapper import EspeakWrapper
    EspeakWrapper.set_library(espeakng_loader.get_library_path()); os.environ['ESPEAK_DATA_PATH'] = espeakng_loader.get_data_path()
    from phonemizer.backend import EspeakBackend
    read = {l: EspeakBackend(n, preserve_punctuation=True, with_stress=True, tie='^', language_switch='remove-flags') for l, n in (('es', 'es-419'), ('en', 'en-us'))}
    letters = json.load(open(MODELS / 'tokenizer.json'))['model']['vocab']; o = ort.SessionOptions(); o.intra_op_num_threads = 1; net = ort.InferenceSession(str(MODELS / 'model.onnx'), o)
    style = {l: np.fromfile(MODELS / f'{v}.bin', dtype=np.float32).reshape(-1, 1, 256) for l, v in VOICE.items()}
    def sounds(text, l):
        p = read[l].phonemize([text], strip=True)[0]
        for a, b in (ES if l == 'es' else EN): p = p.replace(a, b)
        return p
    def whole(text, l):
        out = ''
        for x in re.split(r'(\{[^}]*\})', text):
            if x.startswith('{/'): out += x[2:-1]
            elif x.startswith('{'): out += sounds(x[1:-1], 'en')
            elif x.startswith("'s "): out += 'z ' + sounds(x[3:], l)
            elif x.strip(' .,:'): out += (' ' if x[0] == ' ' else '') + sounds(x.strip(), l) + (' ' if x[-1] == ' ' else '')
            else: out += x
        # A sentence that starts with the strong R of Spanish starts from a pause: without it, "Runas" was heard as "Brunas" and "Recompra" as "Precompra".
        p = re.sub('ɹɹ+', 'ɹ', re.sub(' +', ' ', out)).strip(); return ' …' + p if p[0] == 'r' else ' ' + p
    todo, seen = [], set()
    for l, _, _, text in every():
        if (l, text) not in seen: seen.add((l, text)); todo.append((l, text))
    for i, (l, text) in enumerate(todo):
        f = file(l, text)
        if i % parts != part or f.exists(): continue
        p = whole(text, l); strange = [c for c in p if c not in letters]
        if strange: raise SystemExit(f'sounds the model does not know: {strange} in {text}')
        ids = [letters[c] for c in p]; w = net.run(None, {'input_ids': np.array([[0, *ids, 0]], dtype=np.int64), 'style': style[l][len(ids)], 'speed': np.array([1.05], dtype=np.float32)})[0].reshape(-1)
        # Only the speech, with a soft start and end, and all the lines equally loud.
        n = R // 100; e = np.sqrt((w[:len(w) // n * n].reshape(-1, n) ** 2).mean(1)); on = np.where(e > 0.006)[0]; w = w[max(0, on[0] * n - n * 3):(on[-1] + 1) * n + n * 7].copy()
        k = np.sqrt((e[e > 0.012] ** 2).mean()); w = np.tanh(w * (0.17 / k)) * 0.97; w[:n] *= np.linspace(0, 1, n); w[-n * 3:] *= np.linspace(1, 0, n * 3)
        t = f.with_suffix(f'.{part}.tmp'); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(R), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '32k', '-write_xing', '0', '-id3v2_version', '0', '-f', 'mp3', str(t)], input=w.astype('<f4').tobytes(), check=True); t.rename(f)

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
