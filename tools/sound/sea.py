"""Water and weather: the open sea, water against the logs, the wake, wind, rain, a beach, thunder and what calls far out at night."""
from kit import *
from make import shot, bed

def level_out(x, win=0.35, much=0.8):
    """Turns single loud moments down, so that nothing in a bed is recognised when it comes round again."""
    w = np.hanning(int(win * SR)); e = np.sqrt(signal.fftconvolve(x ** 2, w / w.sum(), mode='same').clip(1e-14)); m = np.median(e); return x * np.clip((m / e) ** much, 0.1, 1.6)
def still(x, s, seed=0, blend=2.5): return loop(level_out(x), s, blend, True, seed)
@bed('sea', 'sea', 'Open sea', 'Always there, far and wide')
def sea(): x = cut('404684', 2.5, 27.5); yield still(high(lp(hp(speed(x, 0.88), 70), 2600), 1200, -4), 24)
@bed('lap', 'sea', 'Water against the logs', 'On the raft, louder when the sea is up')
def lap():
    a = cut('815320', 60, 79); b = cut('350759', 0, 19); yield still(lp(hp(mix((even(a), 0, 0), (even(b)[:len(a)], -9, 0)), 150), 3000), 16)
@bed('wake', 'sea', 'Water running past', 'The faster you go, the louder')
def wake():
    g = np.random.default_rng(4); n = int(22 * SR); y = np.zeros(n + 3 * SR); w = [cut('389622', a, a + 2.6) for a in (0.5, 2.4, 5.4, 6.7)] + [cut('364694', 5.9, 8.1), cut('77468', 2.0, 5.4), cut('363118', 3.5, 6.4)]
    for t in np.arange(0, 22, 0.55): x = even(swell(lp(speed(w[g.integers(len(w))], g.uniform(0.5, 0.75)), 1500))); s = int((t + g.uniform(0, 0.3)) * SR); y[s:s + len(x)] += x[:len(y) - s] * 10 ** (g.uniform(-5, 0) / 20)
    r = even(lp(speed(cut('446019', 3, 20), 0.45), 700))[:n]; yield still(hp(lp(mix((even(y[SR:n]), 0, 0), (r[:n - SR], -11, 0)), 2000), 110), 17)
@bed('wind', 'sea', 'Wind', 'Soft on a calm day, fuller as it picks up')
def wind(): x = cut('403764', 138, 196); y = speed(x, 0.52)[:int(28 * SR)]; yield still(lp(lp(hp(y, 90), 750), 1300), 24, blend=3.5)
@bed('gale', 'sea', 'Hard wind', 'In a squall')
def gale(): x = cut('403764', 44, 74); yield still(lp(hp(speed(x, 0.62), 110), 1900), 20, blend=3)
@bed('rain', 'sea', 'Rain on the sea and the boards', 'In a squall, or a wet day')
def rain(): a = cut('91113', 0.5, 16.5); b = cut('348024', 1.1, 7.0); yield still(high(lp(hp(mix((even(a), 0, 0), (even(join([b, b, b, b], 1.2))[:len(a)], -8, 0)), 220), 7000), 3500, -5), 13)
@bed('surf', 'sea', 'Waves on a beach', 'At the edge of an island')
def surf(): yield loop(lp(hp(cut('470647', 38, 66), 170), 4200), 25, 2.5, True)

@shot('wave', 'sea', 'Wave slapping the logs', 'Now and then, more often in wind')
def wave():
    for k, (i, a, b) in enumerate([('364694', 6.1, 8.0), ('364694', 8.2, 9.5), ('350759', 2.1, 3.2), ('350759', 0.6, 1.6), ('364694', 2.5, 3.9), ('389622', 8.0, 9.3)]): x = cut(i, a, b); yield curve(lp(hp(speed(x, 0.85), 100), 2800), (0, 0), (0.08, 1), (len(x) / SR * 0.6, 0.8), (len(x) / SR / 0.85, 0))
@shot('gust', 'sea', 'Gust', 'The wind picks up for a moment')
def gust():
    for k, (a, b) in enumerate([(46, 52), (55, 61), (62, 67)]): x = lp(hp(speed(cut('403764', a, b), 0.7), 110), 1300); s = len(x) / SR; yield curve(sweep(x, 1300, 500), (0, 0), (s * 0.4, 1), (s * 0.6, 0.8), (s, 0))
@shot('thunder', 'sea', 'Thunder', 'In a squall')
def thunder():
    for k, (i, a, b, d) in enumerate([('347853', 0.55, 7.5, 2600), ('347854', 0.6, 7.0, 2200), ('96079', 0.9, 8.5, 1100), ('195522', 3.0, 10, 900)]): x = lp(hp(cut(i, a, b), 40), d); s = b - a; yield curve(x, (0, 0 if k in (2, 3) else 1), (0.4, 1), (s * 0.55, 0.8), (s, 0))
def singing(k):
    """A door hinge, five times slower, in a very big room."""
    i, a, b = [('398746', 0.6, 1.5), ('398746', 3.0, 4.1), ('323553', 1.7, 2.7), ('398746', 5.4, 6.5)][k]; x = calm(cut(i, a, b), 18); r = [0.2, 0.17, 0.24, 0.19][k]; y = lp(lp(hp(speed(lp(x, 2600), r), 70), 620), 900); return curve(y, (0, 0), (1.0, 1), ((b - a) / r * 0.6, 0.8), ((b - a) / r, 0))
@shot('whale', 'sea', 'Something big, far off', 'At night on the raft, and in deep water')
def whale():
    for k in range(4): x = room(singing(k), tail(3.2, 60 + k, 600), -3); yield fade(x[:int(6.5 * SR)], 0.1, 1.5)
