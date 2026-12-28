"""What the recipes are written with: fetching a recording, cutting it, filtering it, laying things over each other, measuring.
Needs numpy, scipy, soundfile and ffmpeg. Everything works on one channel at 48 kHz unless it says otherwise."""
import csv, functools, hashlib, os, subprocess, zlib
import numpy as np, soundfile as sf
from scipy import signal

SR = 48000
HERE = os.path.dirname(os.path.abspath(__file__))
KEEP = os.environ.get('BIGHT_SOUNDS', os.path.expanduser('~/.cache/bight-sounds'))   # recordings are kept here, never in the repository
FSD = 'https://github.com/owoevan-dev/sfx-skill/releases/download/v0.1.3/fsd50k-cc0-0{}.zip'
used = {}                                                                             # what a build really used, for the credits

# ---- recordings
@functools.lru_cache(None)
def sources():
    """sources.csv: one line for each recording, with who made it, its licence, where it is and what it must add up to."""
    return {r['id']: r for r in csv.DictReader(open(os.path.join(HERE, 'sources.csv'), encoding='utf-8'))}

def fetch(i):
    r = sources()[i]; path = os.path.join(KEEP, f'{i}.{r["kind"]}')
    if not os.path.exists(path):
        os.makedirs(KEEP, exist_ok=True)
        if r['part']:                                                                 # one file out of a zip, by its place in it
            a, n = int(r['start']), int(r['bytes'])
            raw = subprocess.run(['curl', '-sfL', '-r', f'{a}-{a + n - 1}', FSD.format(int(r['part']) + 1)], capture_output=True, check=True).stdout
            data = raw if len(raw) == int(r['size']) else zlib.decompressobj(-15).decompress(raw)
        else: data = subprocess.run(['curl', '-sfL', r['url']], capture_output=True, check=True).stdout
        if hashlib.sha256(data).hexdigest() != r['sha256']: raise SystemExit(f'{i}: not the recording it should be')
        open(path + '.new', 'wb').write(data); os.rename(path + '.new', path)
    return path

@functools.lru_cache(64)
def whole(i):
    path = fetch(i); used[i] = True
    x, sr = sf.read(path, always_2d=True); x = x.astype(np.float64)
    return signal.resample_poly(x, SR // np.gcd(sr, SR), sr // np.gcd(sr, SR), axis=0) if sr != SR else x

def cut(i, a=0, b=None, ch=None):
    """Seconds a to b of a recording. ch: one channel of it, else all of them together."""
    used[i] = True; x = whole(i); x = x.mean(1) if ch is None else x[:, min(ch, x.shape[1] - 1)]
    return x[int(a * SR):None if b is None else int(b * SR)].copy()

# ---- finding single sounds in a long recording
def level(x, h=0.005):
    n = int(SR * h); m = len(x) // n; return 10 * np.log10((x[:m * n].reshape(m, n) ** 2).mean(1) + 1e-14)

def events(x, rise=14, gap=0.12, least=0.03, deep=34):
    """[(start, end, dB)] of each sound that stands out of the background."""
    e = level(x); h = 0.005; f = np.percentile(e, 12); th = max(f + rise * 0.6, np.percentile(e, 99.7) - deep); on = np.append(e > th, False); out = []; i = 0; g = int(gap / h)
    while i < len(e):
        if not on[i]: i += 1; continue
        j = last = i
        while j < len(e) and j - last <= g:
            if on[j]: last = j
            j += 1
        if (last - i) * h >= least and e[i:last + 1].max() > f + rise: out.append((max(0, i * h - 0.004), (last + 1) * h + 0.02, e[i:last + 1].max()))
        i = last + 1
    return out

def hits(i, a=0, b=None, most=99, longest=2.0, tail=0.0, **how):
    """Single sounds out of one recording, the clearest first left in their order."""
    x = cut(i, a, b); ev = events(x, **how); top = sorted(ev, key=lambda q: -q[2])[:most]
    return [x[int(s * SR):int(min(t + tail, s + longest) * SR)].copy() for s, t, _ in ev if (s, t, _) in top]

# ---- shaping
def filt(x, f, kind, q=0.7071):
    """A 2nd order filter: lp, hp, bp."""
    f = np.clip(f, 15, SR * 0.47)
    if kind == 'bp': b, a = signal.iirpeak(f, q, SR); return signal.lfilter(b, a, x)
    return signal.sosfilt(signal.butter(2, f, 'low' if kind == 'lp' else 'high', fs=SR, output='sos'), x)
lp = lambda x, f: filt(x, f, 'lp')
hp = lambda x, f: filt(x, f, 'hp')
bp = lambda x, f, q=3: filt(x, f, 'bp', q)
def bell(x, f, g, q=1.0):
    """Lifts or lowers a band, in dB."""
    A = 10 ** (g / 40); w = 2 * np.pi * f / SR; al = np.sin(w) / (2 * q); b = [1 + al * A, -2 * np.cos(w), 1 - al * A]; a = [1 + al / A, -2 * np.cos(w), 1 - al / A]; return signal.lfilter(np.array(b) / a[0], np.array(a) / a[0], x)
def high(x, f, g):
    """Lifts or lowers everything above f, in dB."""
    A = 10 ** (g / 40); w = 2 * np.pi * f / SR; c = np.cos(w); s = np.sin(w) / 2 * np.sqrt(2); r = 2 * np.sqrt(A) * s
    b = [A * ((A + 1) + (A - 1) * c + r), -2 * A * ((A - 1) + (A + 1) * c), A * ((A + 1) + (A - 1) * c - r)]; a = [(A + 1) - (A - 1) * c + r, 2 * ((A - 1) - (A + 1) * c), (A + 1) - (A - 1) * c - r]
    return signal.lfilter(np.array(b) / a[0], np.array(a) / a[0], x)
def sweep(x, f0, f1, curve=1.0):
    """A low-pass that moves from f0 to f1 over the sound."""
    out = np.zeros_like(x); n = 960; zi = None; N = max(1, len(x) // n + 1)
    for k in range(N):
        s = signal.butter(2, np.clip(f0 * (f1 / f0) ** ((k / N) ** curve), 30, SR * 0.47), 'low', fs=SR, output='sos'); zi = np.zeros((1, 2)) if zi is None else zi
        out[k * n:(k + 1) * n], zi = signal.sosfilt(s, x[k * n:(k + 1) * n], zi=zi) if len(x[k * n:(k + 1) * n]) else (x[k * n:(k + 1) * n], zi)
    return out
def speed(x, r):
    """Faster and higher (r over 1), or slower and deeper."""
    n = int(len(x) / r); at = np.arange(n) * r; y = lp(x, SR * 0.45 / r) if r > 1.02 else x; i = np.clip(at.astype(int), 1, len(y) - 3); t = at - i
    a, b, c, d = y[i - 1], y[i], y[i + 1], y[i + 2]; return b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)))
def stretch(x, r, win=0.09, seed=1):
    """Longer (r over 1) at the same pitch, in soft overlapping grains."""
    n = int(win * SR) // 2 * 2; h = n // 2; w = np.hanning(n); N = int(len(x) * r); y = np.zeros(N + n); rng = np.random.default_rng(seed)
    for k in range(N // h):
        s = int(np.clip(k * h / r + rng.integers(-h // 3, h // 3 + 1), 0, max(0, len(x) - n))); g = x[s:s + n]; y[k * h:k * h + len(g)] += g * w[:len(g)]
    return y[:N]
def fade(x, a=0.003, b=0.03):
    x = x.copy(); n = min(len(x), int(a * SR)); m = min(len(x), int(b * SR))
    if n: x[:n] *= np.sin(np.linspace(0, np.pi / 2, n)) ** 2
    if m: x[-m:] *= np.cos(np.linspace(0, np.pi / 2, m)) ** 2
    return x
def swell(x):
    """Comes and goes, with no start and no end of its own."""
    return x * np.hanning(len(x))
def die(x, tau, hold=0.0):
    """Lets a sound fall away sooner than it did."""
    t = np.maximum(0, np.arange(len(x)) / SR - hold); return x * np.exp(-t / tau)
def curve(x, *pts):
    """Loudness along a line of points: (seconds, factor)."""
    return x * np.interp(np.arange(len(x)) / SR, [p[0] for p in pts], [p[1] for p in pts])
def mix(*l):
    """mix((sound, dB, seconds), ...)"""
    l = [(q + (0, 0))[:3] if isinstance(q, tuple) else (q, 0, 0) for q in l]; y = np.zeros(max(len(x) + int(at * SR) for x, _, at in l))
    for x, g, at in l: s = int(at * SR); y[s:s + len(x)] += x * 10 ** (g / 20)
    return y
def even(x, peak=1.0): return x * (peak / (np.abs(x).max() + 1e-12))
def snap(x, a=0.004, th=0.06):
    """Starts a sound right where it begins."""
    k = np.argmax(np.abs(x) > th * np.abs(x).max()); return x[max(0, k - int(a * SR)):]
def pad(x, s): return np.concatenate([x, np.zeros(int(s * SR))])
def calm(x, cut_db=10, win=2048, q=20):
    """Takes a steady hiss out from under a recording: learns the quietest moments of each band and turns the band down there."""
    f, t, S = signal.stft(x, SR, nperseg=win, noverlap=win * 3 // 4); m = np.abs(S); n = np.percentile(m, q, axis=1, keepdims=True); n = signal.medfilt(n[:, 0], 9)[:, None]
    g = np.clip(1 - (1.8 * n / (m + 1e-12)) ** 1.5, 10 ** (-cut_db / 20), 1); g = signal.convolve2d(g, np.ones((3, 5)) / 15, mode='same', boundary='symm'); y = signal.istft(S * g, SR, nperseg=win, noverlap=win * 3 // 4)[1]; return y[:len(x)]

def limit(x, top, win=0.003):
    """Turns the gain down for a few thousandths of a second round each peak above the ceiling, so a click or crackle does not keep the rest quiet."""
    from scipy.ndimage import minimum_filter1d
    n = int(win * SR) // 2 * 2 + 1; g = minimum_filter1d(np.minimum(1, top / (np.abs(x) + 1e-9)), n, mode='nearest'); w = np.hanning(n + 2)[1:-1]; return x * np.convolve(np.pad(g, n // 2, mode='edge'), w / w.sum(), 'valid')

# ---- spaces
def tail(s, seed, dark, body=0.24, lead=0.02):
    """The echo of a space: s seconds, how dark it is at the start and how fast it darkens."""
    r = np.random.default_rng(seed); n = int(s * SR); x = r.standard_normal(n) * np.exp(-np.arange(n) / SR / (s * body)) * np.minimum(1, np.arange(n) / SR / lead); x = sweep(x, dark, dark * 0.25); return x / np.sqrt((x ** 2).sum())
def room(x, ir, wet_db): y = signal.fftconvolve(x, ir); return mix((x, 0, 0), (y, wet_db, 0))
def deepen(x, dark=900, wet=-8, s=1.8, seed=5):
    """As it would be under water: dull, near, with a long soft space round it."""
    y = lp(lp(x, dark * 1.6), dark * 2.4); return room(y, tail(s, seed, dark), wet)

# ---- a loop out of a long recording
def loop(x, s, blend=2.5, flat=True, seed=0):
    """s seconds that meet themselves without a seam. flat: slow swells evened out, so no spot in it stands out when it comes round again."""
    n, m = int(s * SR), int(blend * SR); assert len(x) >= n + m, f'needs {s + blend:.1f} s, has {len(x) / SR:.1f}'
    if flat:
        e = np.sqrt(signal.fftconvolve(x ** 2, np.hanning(int(1.5 * SR)) / np.hanning(int(1.5 * SR)).sum(), mode='same').clip(1e-12)); x = x * np.clip(np.median(e) / e, 0.4, 2.5) ** 0.75
    y = x[:n].copy(); t = np.linspace(0, np.pi / 2, m); y[:m] = x[:m] * np.sin(t) + x[n:n + m] * np.cos(t); return y
def join(parts, blend=0.8):
    """Several cuts, one flowing into the next."""
    y = parts[0]
    for p in parts[1:]:
        m = min(int(blend * SR), len(p), len(y)); t = np.linspace(0, np.pi / 2, m); y = np.concatenate([y[:-m], y[-m:] * np.cos(t) + p[:m] * np.sin(t), p[m:]])
    return y

# ---- measuring, as the ear does (ITU-R BS.1770)
def weigh(x):
    V = 10 ** (3.999843853973347 / 20); K = np.tan(np.pi * 1681.974450955533 / SR); Q = 0.7071752369554196; Vb = V ** 0.4996667741545416; a0 = 1 + K / Q + K * K
    y = signal.lfilter(np.array([V + Vb * K / Q + K * K, 2 * (K * K - V), V - Vb * K / Q + K * K]) / a0, [1, 2 * (K * K - 1) / a0, (1 - K / Q + K * K) / a0], x)
    L = np.tan(np.pi * 38.13547087602444 / SR); P = 0.5003270373238773; b0 = 1 + L / P + L * L; return signal.lfilter([1, -2, 1], [1, 2 * (L * L - 1) / b0, (1 - L / P + L * L) / b0], y)
def loud(x): return -0.691 + 10 * np.log10((weigh(x) ** 2).mean() + 1e-14)
def loudest(x, win=0.2):
    y = weigh(np.concatenate([np.zeros(2400), x, np.zeros(int(win * SR))])) ** 2; n = int(win * SR); c = np.cumsum(np.insert(y, 0, 0)); return -0.691 + 10 * np.log10((c[n:] - c[:-n]).max() / n + 1e-14)
phone = lambda x: hp(hp(x, 300), 300)                                                 # about what a phone's own speaker gives back
def sharp(x):
    """How much of what is heard sits where ears are sore, 2.5 to 5 kHz: 0 to 1."""
    y = weigh(x); f, p = signal.welch(y, SR, nperseg=min(4096, len(y))); return float(p[(f > 2500) & (f < 5000)].sum() / p.sum())
