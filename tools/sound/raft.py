"""The raft: bare feet on boards, timber and rope at work, the sail, and what goes into the water or comes out of it."""
from kit import *
from make import shot
from fish import drop, drips, WATER

def knocks(): return [snap(x, 0.002) for x in hits('250139', tail=0.1, longest=0.5)] + [snap(x, 0.002) for x in hits('104002', gap=0.05, rise=20, longest=0.2, tail=0.12)]
def thud(k, r=1.0, dark=1400): q = knocks(); return fade(lp(hp(speed(q[k % len(q)], r), 55), dark), 0.001, 0.08)
def flaps():
    """A big cloth in the wind, beat by beat."""
    return [snap(fade(die(x, 0.09, 0.05), 0.004, 0.1), 0.02) for x in hits('330967', gap=0.02, rise=6, longest=0.3, tail=0.05) + hits('381954', gap=0.03, rise=6, longest=0.3, tail=0.05)[:10] + [cut('389170', 0.12, 0.5)]]

@shot('step', 'raft', 'Steps on the deck', 'You walk on the raft')
def step():
    a = hits('148796', gap=0.15, longest=0.4)[:8]; q = knocks()
    for k in range(8): yield fade(mix((even(lp(hp(speed(a[k], 0.94 + 0.03 * (k % 4)), 60), 2600)), 0, 0), (even(lp(speed(q[k % len(q)], 0.8 + 0.05 * (k % 3)), 700)), -8, 0.002)), 0.002, 0.1)
def grains():
    """Single ticks of old floorboards, a tree and stretched rope: what a creak is made of."""
    l = [x for i, a, b in (('248258', 0, 1.4), ('125956', 5.8, 8.0), ('400653', 1.2, 4.7), ('144890', 1.4, 2.4)) for x in hits(i, a, b, gap=0.004, least=0, longest=0.05, tail=0.02, deep=30)]; return [fade(even(snap(x, 0.001)[:int(0.05 * SR)]), 0.0005, 0.02) for x in l if len(x) > 500]
def creaking(seed, s, rate=(16, 42, 18), r=0.7, dark=1500, body=(210, 390, 720), grit=0.35):
    """Wood that sticks and slips: ticks that come closer together and drift apart again, heard through a plank. rate: ticks a second at the start, the middle and the end."""
    G = grains(); g = np.random.default_rng(seed); l = []; t = 0.02; k0 = g.integers(len(G), size=5); hush = 1.0
    while t < s - 0.05:
        q = t / s; f = np.interp(q, [0, 0.45, 1], rate) * g.uniform(1 - grit, 1 + grit); hush = np.clip(hush + g.normal(0, 0.16), 0.45, 1.1); l.append((fade(speed(G[k0[g.integers(5)]], r * g.uniform(0.94, 1.06)), 0.0005, 0.02), 20 * np.log10(hush * np.sin(np.pi * min(1, q * 0.96 + 0.03)) ** 0.7 + 1e-3), t)); t += 1 / f
    x = mix(*l); y = sum(bp(x, f * g.uniform(0.94, 1.06), q) * w for f, q, w in zip(body, (7, 8, 7), (1.0, 0.9, 0.6))); return fade(lp(hp(mix((even(y), 0, 0), (even(lp(x, dark)), -9, 0)), 90), dark * 1.6), 0.02, 0.15)
@shot('creak', 'raft', 'Timber creaking', 'The raft moves on the water')
def creak():
    for k, (s, *q) in enumerate([(1.3, (14, 34, 16)), (0.9, (22, 48, 20)), (1.7, (9, 26, 12)), (0.7, (30, 52, 34)), (1.4, (26, 15, 30)), (2.0, (8, 20, 9)), (1.1, (18, 40, 14)), (0.6, (12, 22, 16))]): yield creaking(k, s, *q, r=0.62 + 0.05 * (k % 4), body=((190, 350, 640), (240, 430, 800), (160, 310, 560))[k % 3])
@shot('ropes', 'raft', 'Ropes taking the strain', 'The sail pulls while you travel')
def ropes():
    for k, (s, *q) in enumerate([(1.1, (34, 70, 26)), (0.8, (48, 84, 40)), (1.5, (24, 56, 20)), (0.6, (60, 90, 50)), (1.2, (40, 28, 60))]): yield creaking(100 + k, s, *q, r=0.95, dark=2400, body=(420, 850, 1500), grit=0.22)
@shot('knock', 'raft', 'Logs knocking together', 'The raft moves on the water')
def knock():
    for k in range(6): yield room(fade(mix((even(thud(k, 0.62 + 0.05 * (k % 3), 700)), 0, 0), (even(thud(k + 2, 0.75, 500)), -7 - k % 3, 0.09 + 0.03 * (k % 4)), (even(lp(drop(WATER[k], 0.7, 0.4, 0.1), 1200)), -17, 0.05)), 0.002, 0.15), tail(0.35, k, 700), -14)
@shot('beat', 'raft', 'Sail beating', 'The sail is set wrong and shakes')
def beat():
    f = flaps(); r = np.random.default_rng(3)
    for k in range(5):
        l = []; t = 0
        for j in range(3 + k % 3): l.append((even(lp(speed(f[(k * 3 + j) % len(f)], r.uniform(0.8, 1.05)), 3200)), -j * 2.2 + r.uniform(-2, 0), t)); t += r.uniform(0.09, 0.16)
        yield fade(hp(mix(*l), 80), 0.004, 0.15)
@shot('sailup', 'raft', 'Raising the sail', 'You set off')
def sailup():
    f = flaps(); c = cut('13847', 0.2, 3.2)
    for k in range(2):
        l = [(even(curve(lp(hp(speed(c, 0.7), 150), 2600), (0, 0), (0.3, 0.8), (1.5, 1), (2.6, 0.2), (4, 0))[:int(2.7 * SR)]), -9, 0)]
        for j in range(4): l.append((even(swell(ropes.takes()[(j + k) % 5][:int(0.42 * SR)])), -13, 0.1 + j * 0.48)); l.append((even(thud(j + k, 0.9, 1100)), -14, 0.36 + j * 0.48))
        for j, (t, g) in enumerate([(1.75, -5), (1.93, -1), (2.12, -6)]): l.append((even(lp(speed(f[(j * 2 + k) % len(f)], 0.72), 2400)), g, t))
        yield fade(mix(*l), 0.03, 0.3)
@shot('anchor', 'raft', 'Stone anchor going down', 'You stop')
def anchor():
    for k, i in enumerate(['364700', '381243']):
        r = np.random.default_rng(k); run = curve(lp(hp(stretch(cut('13847', 0.3, 1.7), 1.3, seed=k), 250), 1900), (0, 0), (0.15, 1), (1.3, 0.25), (1.8, 0)); yield fade(mix((even(thud(k, 0.8, 900)), -9, 0), (even(fade(lp(speed(cut(i), 0.72), 3800), 0.002, 0.5)), 0, 0.2), (even(run), -15, 0.35), (swell(even(lp(speed(cut('411761', 8.5, 10.4), 0.8), 1500))), -15, 0.5), (drips(4, 40 + k, 0.7), -18, 0.3)), 0.002, 0.4)
@shot('throw', 'raft', 'Throwing the hook', 'You reach for something floating')
def throw():
    for k, i in enumerate(['75541', '75543', '75544']): yield fade(mix((even(high(bell(hp(speed(cut(i), 0.62), 140), 3000, -9, 0.8), 3600, -8)), 0, 0), (even(lp(hp(cut('389170', 0.1, 0.5), 200), 2500)), -11, 0.03)), 0.01, 0.12)
@shot('plop', 'raft', 'Hook landing in the water', 'You reach for something floating')
def plop():
    for k in range(4): yield mix((even(drop(WATER[(k + 1) % 6], 0.8 - 0.04 * k, 0.7, 0.25, 6000)), 0, 0), (drips(3, 60 + k, 0.35), -14, 0))
@shot('slap', 'raft', 'Something wet comes aboard', 'You land it on the deck')
def slap():
    a = hits('333350', gap=0.06, longest=0.5)
    for k in range(4): yield fade(mix((even(fade(die(high(lp(speed(a[k % len(a)], 0.8), 4200), 2500, -4), 0.2, 0.08), 0.002, 0.2)), 0, 0), (even(thud(k, 0.95, 1300)), -3, 0.02), (drips(4, 80 + k, 0.14), -15, 0)), 0.002, 0.2)
@shot('over', 'raft', 'Heavy thing into the water', 'Something falls in, or a new float goes under the raft')
def over():
    for k, i in enumerate(['364700', '381243', '269003']): yield fade(mix((even(fade(lp(speed(cut(i), 0.66), 4500), 0.002, 0.5)), 0, 0), (drips(5, 90 + k, 0.5), -16, 0)), 0.003, 0.3)
@shot('board', 'raft', 'Stepping between raft and shore', 'You go ashore or come back')
def board():
    s = step.takes(); w = [('199443', 3.4, 4.1), ('199444', 0.85, 1.7), ('199441', 0.1, 0.9)]
    for k, (i, a, b) in enumerate(w): yield fade(mix((even(s[k]), -3, 0), (even(lp(hp(cut(i, a, b), 120), 3200)), -4, 0.14), (even(s[k + 3]), -5, 0.42), (even(thud(k, 0.7, 700)), -9, 0.44)), 0.002, 0.2)
