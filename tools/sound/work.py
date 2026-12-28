"""Work: axe, hammer, lashings, digging, prying, fire and food."""
from kit import *
from make import shot, bed
from raft import thud, creaking
from items import wood, soft, metal

def axes(): return [snap(x, 0.002) for x in hits('419928', gap=0.1, longest=0.45, rise=25)][:6]
@shot('heave', 'work', 'Axe going up', 'You hold the button: let go where it swells')
def heave():
    for k in range(3): x = lp(hp(speed(cut('427823', 0.05, 0.6)[::-1], 1.02 + 0.03 * k), 160), 1500); yield curve(x, (0, 0), (0.12, 0.25), (0.36, 0.9), (0.46, 1), (len(x) / SR, 0))
@shot('chop', 'work', 'Axe, a plain cut', 'You let go too early or too late')
def chop():
    a = axes()
    for k in range(5): yield room(fade(die(mix((even(lp(hp(speed(a[k % len(a)], 0.9 - 0.03 * (k % 3)), 90), 3600)), 0, 0), (even(thud(k, 0.8, 700)), -6, 0)), 0.16, 0.05), 0.001, 0.1), tail(0.5, 10 + k, 2200), -19)
@shot('chopwell', 'work', 'Axe, a deep cut', 'You let go right on time')
def chopwell():
    a = axes(); s = snap(cut('177045', 0.04, 0.3), 0.002); c = hits('386222', longest=0.4, most=5, rise=30)
    for k in range(5): yield room(fade(mix((even(lp(hp(speed(a[(k + 1) % len(a)], 0.76), 60), 4200)), 0, 0), (even(thud(k, 0.55, 420)), 0, 0), (even(lp(speed(s, 0.85 + 0.05 * k), 4500)), -4, 0.006), (even(lp(speed(c[k % len(c)], 0.9), 4500)), -15, 0.08)), 0.001, 0.16), tail(0.7, 20 + k, 2400), -16)
@shot('cracking', 'work', 'Tree giving way', 'The last cut goes through')
def cracking():
    for k in range(3):
        r = np.random.default_rng(k); t = 0; l = [(even(creaking(300 + k, 2.4, (7, 16, 40), r=0.42, dark=1100, body=(120, 230, 430))), -5, 0)]; b = [snap(cut('144890', 1.0, 1.35), 0.002), snap(cut('164472', 0.14, 0.5), 0.002), snap(cut('144890', 1.4, 1.6), 0.002), snap(cut('400653', 0.3, 0.6), 0.002)]; t = 0.15; gap = 0.42
        while t < 2.1: l.append((even(lp(speed(b[r.integers(4)], r.uniform(0.5, 0.8)), 4200)), -13 + 11 * t / 2.1 + r.uniform(-3, 0), t)); t += gap * r.uniform(0.5, 1.2); gap = max(gap * 0.86, 0.05)
        yield room(fade(mix(*l), 0.05, 0.25), tail(0.8, 30 + k, 2200), -15)
def leaves(seed):
    """A crown of leaves coming down: undergrowth, many times over."""
    g = np.random.default_rng(seed); x = hits('264470', longest=0.8, gap=0.1); return lp(hp(mix(*[(fade(speed(x[g.integers(len(x))], g.uniform(0.6, 1.0)), 0.03, 0.2), -abs(t - 0.55) * (16 if t < 0.55 else 9) + g.uniform(-3, 0), t) for t in np.sort(np.concatenate([g.uniform(0, 0.6, 12), g.uniform(0.45, 0.8, 14), g.uniform(0.7, 2.2, 12)]))]), 200), 5200)
@shot('felled', 'work', 'Tree landing', 'It hits the ground, leaves and all')
def felled():
    for k in range(3):
        leaf = leaves(k); f = [cut('346693'), cut('346694', 0.3), cut('346695')][k]
        yield room(fade(mix((even(leaf), -9, 0), (even(lp(speed(snap(f, 0.01), 0.5), 420)), 0, 0.45), (even(thud(k, 0.42, 300)), -2, 0.46), (even(lp(speed(cut('349271', 0.36, 1.3), 0.6), 1800)), -9, 0.5)), 0.05, 0.4), tail(1.1, 40 + k, 900), -13)
@shot('hammer', 'work', 'Building', 'You build or place a part of the raft')
def hammer():
    h = [snap(x, 0.002) for x in hits('337816', longest=0.25)]
    for k in range(3): yield mix(*[(even(fade(lp(hp(speed(h[(k + j * 2) % len(h)], 0.8), 80), 3000), 0.001, 0.06)), [-5, -2, 0, -7][j], [0, 0.24, 0.47, 0.6][j] * (0.95 + 0.05 * k)) for j in range(3 + (k == 1))])
@shot('lash', 'work', 'Lashing tight', 'You tie something down')
def lash():
    from raft import ropes
    for k in range(3): q = ropes.takes()[k + 1]; yield fade(mix((even(swell(lp(speed(cut('13847', 0.3 + k, 0.95 + k), 0.8), 2200))), -3, 0), (even(swell(q[:int(0.5 * SR)])), -4, 0.42), (even(thud(k, 1.0, 900)), -10, 0.85)), 0.01, 0.1)
@shot('dig', 'work', 'Digging', 'You dig in sand or clay')
def dig():
    g = hits('401346', longest=0.45, rise=8, gap=0.05)
    for k in range(4): yield fade(lp(hp(mix((even(speed(cut('429802', [1.1, 3.5, 4.6, 5.9][k], [1.7, 4.2, 5.3, 6.6][k]), 0.75)), 0, 0), (even(speed(g[k % len(g)], 0.65)), -7, 0.05), (even(speed(g[(k + 1) % len(g)], 0.8)), -11, 0.42)), 100), 2800), 0.02, 0.2)
@shot('pry', 'work', 'Prying', 'You lever something loose')
def pry():
    for k, (i, a, b) in enumerate([('400653', 0.3, 0.62), ('400653', 2.7, 3.4), ('164472', 0.1, 0.5)]): yield fade(mix((even(lp(hp(speed(cut(i, a, b), 0.62), 130), 3200)), 0, 0), (even(lp(speed(metal.takes()[k], 0.7), 1800)), -11, 0), (even(thud(k, 0.7, 700)), -7, 0.12)), 0.004, 0.12)
@shot('breakopen', 'work', 'Lid breaking open', 'A chest or hatch gives way')
def breakopen():
    for k, i in enumerate(['349265', '349271']): yield room(fade(mix((even(lp(speed(cut('164472', 0.1, 0.6), 0.6), 4000)), -3, 0), (even(lp(speed(cut(i, 0.34, 1.3), 0.75), 3600)), 0, 0.08), (even(thud(k, 0.5, 400)), -4, 0.08)), 0.002, 0.25), tail(0.9, 50 + k, 1200), -14)
@shot('gather', 'work', 'Gathering', 'You pick something up from the ground or a bush')
def gather():
    for k, (i, a, b) in enumerate([('264470', 2.4, 2.95), ('264470', 5.7, 6.1), ('264470', 3.7, 4.3)]): yield fade(lp(hp(speed(cut(i, a, b), 0.8), 180), 4200), 0.03, 0.2)
@shot('flutter', 'work', 'Bird flying up', 'You came too close')
def flutter():
    for k, (i, r) in enumerate([('240476', 0.8), ('330963', 0.95), ('240469', 0.75)]): x = snap(cut(i), 0.01); yield curve(lp(hp(speed(x[:int(1.4 * SR)], r), 160), 4200), (0, 1), (0.5, 0.7), (len(x[:int(1.4 * SR)]) / SR / r, 0))
@shot('eat', 'work', 'Eating', 'You eat')
def eat():
    for k, (i, a, b) in enumerate([('215639', 0.9, 2.1), ('370297', 2.3, 3.45), ('215639', 2.5, 3.2)]): yield fade(high(lp(hp(cut(i, a, b), 150), 2600), 2000, -6), 0.01, 0.15)
@shot('drink', 'work', 'Drinking', 'You drink')
def drink():
    g = [snap(cut('137028', 0.04, 0.5), 0.004), snap(cut('411761', 5.6, 5.95), 0.004), snap(cut('411761', 1.3, 1.75), 0.004)]
    for k in range(3): yield fade(mix(*[(even(fade(lp(hp(speed(g[(k + j) % 3], 0.95 + 0.06 * j), 130), 1900), 0.01, 0.1)), -j * 2, j * 0.36) for j in range(3)]), 0.01, 0.1)
@shot('sizzle', 'work', 'Cooking done', 'A meal comes off the fire')
def sizzle():
    for k, (a, b) in enumerate([(2.0, 4.2), (16.4, 18.6)]): yield curve(lp(hp(cut('156973', a, b), 250), 5200), (0, 0), (0.12, 1), (0.9, 0.55), (2.2, 0))
@shot('boil', 'work', 'Water boiled', 'Clean water is ready')
def boil():
    for k, (a, b) in enumerate([(0.4, 2.7), (2.8, 5.0)]): yield curve(lp(hp(cut('351275', a, b), 130), 2400), (0, 0), (0.4, 1), (1.4, 0.8), (b - a, 0))
@bed('fire', 'work', 'Fire in the hearth', 'Near the hearth on your raft')
def fire(): from sea import still; a = cut('150864', 2.2, 9.4); b = cut('418274', 8, 17.8); yield still(high(lp(hp(join([a, b], 1.0), 120), 5200), 3000, -5), 13, blend=1.8)
