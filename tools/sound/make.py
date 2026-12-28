"""Makes every sound of the game from its recipe, and packs them for the phone.

    python tools/sound/make.py            all of it, into src/sound/packs, src/sound/takes.js, src/sound/names.js and SOUNDS.md
    python tools/sound/make.py fish       one pack only
    python tools/sound/make.py --wav DIR  as wav files, one each, to look at or listen to

A shot is a short sound with several takes. A bed runs without end and meets itself with no seam."""
import sys, os, json, subprocess, hashlib, importlib, multiprocessing
from concurrent.futures import ProcessPoolExecutor
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); sys.modules['make'] = sys.modules[__name__]
import kit; from kit import np, SR, loud, loudest, phone, fade, hp

UNPACK = dict(raft=24000, sea=24000, dive=24000, ui=24000)                              # what the phone unpacks each pack to: 32 kHz unless it holds nothing that high. It saves room.
ALL = {}; LEAD, REST = 0.05, 0.07                                                       # silence before the first take and between takes, in seconds
def add(kind, name, pack, title, when, rate):
    def keep(f):
        memo = []
        def takes():
            if not memo:
                before = dict(kit.used); kit.used.clear(); memo.extend(finish(x, kind) for x in f()); q['used'] = sorted(kit.used); kit.used.update(before)
            return memo
        q = dict(kind=kind, name=name, pack=pack, title=title, when=when, rate=rate, takes=takes, used=[]); assert name not in ALL, name; ALL[name] = q; f.takes = takes; return f
    return keep
def shot(name, pack, title, when, rate=44): return add('shot', name, pack, title, when, rate)
def bed(name, pack, title, when, rate=40): return add('bed', name, pack, title, when, rate)

LIKE = dict(bed=-30, shot=-20)
def finish(x, kind):
    """One loudness for all, half as good headphones give it and half as a phone's speaker does, and never near the ceiling."""
    x = np.asarray(x, float)
    if kind == 'shot':
        x = hp(x, 45); e = np.convolve(x ** 2, np.ones(960) / 960, 'same'); on = np.flatnonzero(e > e.max() * 10 ** -5.2); x = fade(x[:on[-1] + 1440], 0.0008, min(0.15, len(x) / SR / 4))      # what is too faint to hear at its end is left out
    how = loud if kind == 'bed' else loudest; top = 0.55 if kind == 'bed' else 0.75; x = x / np.abs(x).max() * top; ring = kind == 'bed'
    most = 7.0                                                                          # peaks are held back by so many dB at most
    for _ in range(4):
        g = min(most, LIKE[kind] - (how(x) + how(phone(x))) / 2); most -= max(0, g); y = np.concatenate([x[-480:], x, x[:480]]) if ring else x; y = kit.limit(y * 10 ** (g / 20), top); x = y[480:-480] if ring else y
    return x

def pack(name, items, out):
    """All takes of a pack in one Ogg Opus file. A bed gets a little of its end before it and of its start after it, so the join lies inside."""
    parts, at, where = [np.zeros(int(LEAD * SR))], LEAD, {}
    for q in items:
        l = []
        for x in q['takes']():
            if q['kind'] == 'bed': m = int(0.1 * SR); y = np.concatenate([x[-m:], x, x[:m]]); l.append([round(at + 0.1, 4), round(len(x) / SR, 4)])
            else: y = x; l.append([round(at, 4), round(len(x) / SR, 4)])
            gap = int(np.ceil((len(y) / SR + REST) * 100) / 100 * SR) - len(y); parts += [y, np.zeros(gap)]; at += (len(y) + gap) / SR
        where[q['name']] = l
    pcm = np.concatenate(parts); rate = max(q['rate'] for q in items); path = os.path.join(out, f'{name}.ogg')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libopus', '-b:a', f'{rate}k', '-vbr', 'on', '-application', 'audio', '-frame_duration', '20', '-map_metadata', '-1', '-fflags', '+bitexact', path], input=pcm.astype('<f4').tobytes(), check=True)
    return dict(measured=measure(path, items, where), s=round(len(pcm) / SR, 2), size=os.path.getsize(path), sum=hashlib.sha256(open(path, 'rb').read()).hexdigest()[:16], where=where)

def measure(path, items, where):
    """What came out of the pack again, take by take: loudness, peak, sharpness; for a bed also its join (the step there against the largest elsewhere) and its quietest half second against the whole, in dB."""
    y = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-'], capture_output=True, check=True).stdout, '<f4').astype(float); out = {}
    for q in items:
        l = []
        for at, s in where[q['name']]:
            x = y[int(round(at * SR)):int(round((at + s) * SR))]; how = loud if q['kind'] == 'bed' else loudest; r = dict(loud=round((how(x) + how(phone(x))) / 2, 1), peak=round(float(np.abs(x).max()), 2), sharp=round(kit.sharp(x), 2))
            if q['kind'] == 'bed': n = SR // 2; e = [10 * np.log10((x[i:i + n] ** 2).mean() + 1e-12) for i in range(0, len(x) - n, n // 2)]; r['join'] = round(float(abs(x[0] - x[-1]) / np.abs(np.diff(x)).max()), 2); r['hole'] = round(min(e) - 10 * np.log10((x ** 2).mean()), 1); r['bump'] = round(max(e) - 10 * np.log10((x ** 2).mean()), 1)
            l.append(r)
        out[q['name']] = l
    return out
def build(p, out): items = [q for q in ALL.values() if q['pack'] == p]; r = pack(p, items, out); r['used'] = {q['name']: q['used'] for q in items}; return r
BOOKS = ['fish', 'raft', 'items', 'work', 'sea', 'land', 'dive', 'ui']
def main(argv):
    for b in BOOKS: importlib.import_module(b)
    if '--wav' in argv:
        import soundfile as sf; d = argv[argv.index('--wav') + 1]; os.makedirs(d, exist_ok=True); want = [a for a in argv if a != '--wav' and a != d]
        for q in ALL.values():
            if not want or q['name'] in want or q['pack'] in want:
                for i, x in enumerate(q['takes']()): sf.write(f'{d}/{q["name"]}_{i}.wav', x, SR)
        return
    root = os.path.join(kit.HERE, '..', '..'); out = os.path.join(root, 'src', 'sound', 'packs'); os.makedirs(out, exist_ok=True); store = os.path.join(kit.HERE, 'made.json'); made = json.load(open(store)) if os.path.exists(store) else {}
    packs = list(dict.fromkeys(q['pack'] for q in ALL.values()))
    todo = [p for p in packs if not argv or p in argv]
    with ProcessPoolExecutor(min(4, os.cpu_count()), mp_context=multiprocessing.get_context('fork')) as pool:
        for p, r in zip(todo, pool.map(build, todo, [out] * len(todo))): made[p] = r; print(f'{p}: {len(r["used"])} sounds, {sum(len(v) for v in r["where"].values())} takes, {r["s"]} s, {r["size"] / 1000:.0f} kB')
    made = {p: made[p] for p in packs if p in made}; json.dump(made, open(store, 'w'), indent=0, sort_keys=True)
    js = lambda v: json.dumps(v, ensure_ascii=False, separators=(', ', ': '))
    with open(os.path.join(root, 'src', 'sound', 'takes.js'), 'w', encoding='utf-8') as f:
        f.write('// Made by tools/sound/make.py: do not change by hand. Where each take lies in its pack: [from, for how long], in seconds.\nexport const PACKS = {\n'); [f.write(f'  {p}: {js({**{k: r[k] for k in ("s", "size", "sum")}, "rate": UNPACK.get(p, 32000)})},\n') for p, r in made.items()]
        f.write('};\nexport const TAKES = {\n'); [f.write(f'  {n}: {js({"pack": p, **({"loop": True} if ALL[n]["kind"] == "bed" else {}), "at": w})},\n') for p, r in made.items() for n, w in r['where'].items() if n in ALL]; f.write('};\n')
    with open(os.path.join(root, 'src', 'sound', 'names.js'), 'w', encoding='utf-8') as f:
        f.write('// Made by tools/sound/make.py: do not change by hand. What each sound is called on the listening page, and when it is heard: [group, name, when].\nexport const NAMES = {\n'); [f.write(f'  {q["name"]}: {js([q["pack"], q["title"], q["when"]])},\n') for q in ALL.values()]; f.write('};\n')
    src = kit.sources(); ids = sorted({i for r in made.values() for l in r['used'].values() for i in l}, key=lambda i: (src[i]['author'].lower(), i))
    with open(os.path.join(root, 'SOUNDS.md'), 'w', encoding='utf-8') as f:
        f.write(open(os.path.join(kit.HERE, 'credits.md'), encoding='utf-8').read().rstrip() + '\n\n| Recording | By | Licence | Heard in |\n| --- | --- | --- | --- |\n')
        for i in ids: r = src[i]; f.write(f'| [{r["title"].replace("|", "/")}]({r["page"]}) | {r["author"].replace("|", "/")} | {r["licence"]} | {", ".join(n for q in made.values() for n, l in q["used"].items() if i in l)} |\n')
if __name__ == '__main__': main(sys.argv[1:])
