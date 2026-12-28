"""Fishing: bamboo, line and wheel, a float, and water."""
from kit import *
from make import shot

WATER = ['406771', '406774', '406778', '406765', '406773', '406775']                    # small things dropped into a bucket, close by
def drop(i, r=1.0, keep=0.7, tau=0.35, soft=9000): return fade(die(lp(speed(snap(hp(cut(i), 120)), r), soft)[:int(keep * SR)], tau, 0.1), 0.002, 0.12)
def drips(n, seed, a=0.05, b=0.9, soft=7000):
    """A few drops falling, further and further apart."""
    r = np.random.default_rng(seed); one = hits('386440', deep=30, gap=0.05, longest=0.25) + [cut('47385')]; t = a; l = []
    for k in range(n): l.append((fade(lp(even(speed(one[r.integers(len(one))], r.uniform(0.85, 1.35))), soft), 0.001, 0.03), -5 - 2.2 * k + r.uniform(-3, 1), t)); t += r.uniform(0.07, 0.16) * (1 + k * 0.55) * b
    return mix(*l)
def cane(k=0, r=0.8):
    """Bamboo taking a load: a few dry ticks, close together."""
    x = cut(*[('248258', 0.28, 0.62), ('248258', 0.74, 1.05), ('400653', 2.15, 2.9), ('248258', 0.28, 1.05), ('400653', 3.6, 4.5)][k]); return fade(lp(hp(speed(x, r), 170), 3800), 0.02, 0.08)

@shot('whip', 'fish', 'Swinging the pole', 'You swing the pole forward to cast')
def whip():
    for k, i in enumerate(['75540', '75542', '75544', '75543', '75541']):
        air = high(hp(speed(cut(i), 0.78), 180), 5000, -9); low = hp(speed(cut('427823', 0.05, 0.6), 0.9 + 0.06 * k), 140); yield fade(mix((even(bell(air, 3400, -5, 0.8)), 0, 0), (even(low), -5, 0.02)), 0.02, 0.12)
@shot('payout', 'fish', 'Line running off the reel', 'Casting with the reel pole')
def payout():
    t = ticks()
    for k in range(3):
        r = np.random.default_rng(70 + k); l = [(even(stretch(lp(hp(cut('427823', 0.08, 0.5), 200), 2600), 2.2, seed=k)), -4, 0)]; at = 0.04
        while at < 0.85: q = at / 0.85; l.append((even(lp(speed(t[r.integers(len(t))], 1.25 - 0.45 * q), 2800)), -13 - 9 * q + r.uniform(-2, 0), at)); at += (0.013 + 0.05 * q ** 2) * r.uniform(0.9, 1.1)
        yield fade(mix(*l), 0.02, 0.2)
@shot('float', 'fish', 'Float landing', 'The bait and float drop into the water')
def floats():
    for k, i in enumerate(WATER): yield mix((drop(i, [0.92, 1.0, 0.95, 0.9, 1.05, 0.88][k]), 0, 0), (drips(2, k, 0.3), -12, 0))
@shot('nibble', 'fish', 'Nibble', 'A fish tries the bait and the float dips')
def nibble():
    x = [speed(cut('47385'), 0.72), *[hits('156907', tail=0.25)[n] for n in (0, 2, 4)], drop('406758', 1.0, 0.3, 0.1)]
    for k, q in enumerate(x): yield fade(lp(speed(snap(q), [1, 1.3, 1.5, 1.15, 1][k])[:int(0.32 * SR)], 4200), 0.002, 0.08)
@shot('bite', 'fish', 'Bite', 'The float goes under: raise the pole now')
def bite():
    for k, (i, a, b) in enumerate([('164596', 0.48, 1.1), ('164591', 0.8, 1.5), ('164595', 0.88, 1.7), ('174788', 0.24, 0.95)]):
        x = fade(lp(hp(speed(snap(cut(i, a, b)), 0.92), 110), 5200), 0.002, 0.15); yield mix((even(x), 0, 0), (even(cane(k)), -15, 0.05))
@shot('strike', 'fish', 'Hooking it', 'You raise the pole in time and the hook holds')
def strike():
    for k in range(3): yield mix((even(whip.takes()[k]), -8, 0), (even(cane(k, 0.95)), -9, 0.08), (even(drop(WATER[k + 2], 0.85, 0.6, 0.2)), -1, 0.07), (drips(3, 20 + k, 0.35), -14, 0))
@shot('thrash', 'fish', 'Fish running', 'It fights: lower the pole')
def thrash():
    a = hits('333350', gap=0.06, longest=0.6); b = hits('382649', longest=1.0); c = [cut('269003'), cut('381243'), cut('364700')]
    for k in range(5): yield fade(lp(hp(mix((even(fade(speed(a[k % len(a)], 0.9), 0.01, 0.1)), -2, 0), (even(fade(c[k % 3], 0.004, 0.12)), -1, 0.09 + 0.02 * k), (even(fade(speed(b[k % len(b)][:int(0.7 * SR)], 1.1), 0.03, 0.2)), -5, 0.22)), 130), 5600), 0.003, 0.25)
@shot('swirl', 'fish', 'Fish turning', 'It tires for a moment: draw it in')
def swirl():
    for k, (i, a, b) in enumerate([('199443', 0.2, 1.1), ('199441', 0.1, 0.85), ('199444', 1.0, 1.9), ('389621', 0.2, 1.4)]): yield curve(lp(hp(speed(cut(i, a, b), 0.95), 150), 3400), (0, 0), (0.1, 1), (0.5, 0.8), (len(cut(i, a, b)) / SR / 0.95, 0))
def ticks(): return [fade(lp(hp(snap(x, 0.001)[:int(0.05 * SR)], 450), 3800), 0.0008, 0.025) for x in hits('376195', gap=0.02, least=0.004, deep=26) if len(x) > 600][:16]
@shot('click', 'fish', 'Reel click', 'Turning the wheel, one click at a time')
def click():
    for k, x in enumerate(ticks()[2:12]): yield mix((even(speed(x, 0.82)), 0, 0), (even(fade(lp(cut('137082', 0.03, 0.1), 900), 0.001, 0.05)), -9, 0))
@shot('drag', 'fish', 'Reel giving line', 'A strong fish pulls line off the reel')
def drag():
    t = ticks()
    for k in range(3):
        r = np.random.default_rng(k); l = []; at = 0; s = [0.75, 0.9, 0.65][k]
        while at < s: q = at / s; l.append((even(speed(t[r.integers(len(t))], 0.9 + 0.12 * np.sin(q * 3.1))), -7 + 5 * np.sin(q * np.pi) + r.uniform(-1.5, 0), at)); at += (0.03 + 0.055 * abs(2 * q - 1) ** 3) * r.uniform(0.93, 1.07)
        yield fade(mix(*l), 0.001, 0.05)
@shot('bend', 'fish', 'Pole creaking', 'The line is close to breaking')
def bend():
    for k in range(5): yield cane(k, [0.62, 0.7, 0.6, 0.74, 0.66][k])
@shot('fray', 'fish', 'Line fraying', 'Strands give way, one by one, before the line breaks')
def fray():
    for k, (a, b) in enumerate([(2.15, 2.75), (3.6, 4.2), (7.4, 7.9), (0.3, 0.8)]): yield mix((even(fade(lp(hp(speed(cut('400653', a, b), 1.25), 700), 5200), 0.005, 0.08)), 0, 0), (even(cane(k, 0.8)), -8, 0.02))
@shot('part', 'fish', 'Line snapping', 'Too much strain: the line breaks')
def part():
    for k, (i, a, b) in enumerate([('394178', 0.05, 0.4), ('394185', 0.07, 0.4), ('354102', 0.33, 0.6)]):
        yield mix((fade(lp(hp(cut(i, a, b), 220), 6500), 0.001, 0.12) / 0.5, 0, 0), (even(whip.takes()[k]), -9, 0.03), (even(drop(WATER[k], 0.8, 0.5, 0.18)), -7, 0.2))
@shot('lift', 'fish', 'Bringing the line in', 'You stop fishing, or take the line out of the water')
def lift():
    for k, (i, a, b) in enumerate([('389987', 0.1, 1.2), ('425140', 0.85, 1.9), ('199441', 0.12, 0.7)]):
        x = curve(lp(hp(cut(i, a, b), 250), 5200), (0, 0), (0.12, 1), (0.35, 0.55), (0.8, 0)); yield mix((even(x), -3, 0), (drips(5, 40 + k, 0.35), -9, 0), (even(fade(lp(cut('137084', [0.0, 0.27, 0.53][k], [0.2, 0.5, 0.71][k]), 1500), 0.002, 0.08)), -13, 0.95))
@shot('haul', 'fish', 'Landing a fish', 'The fish leaves the water')
def haul():
    for k, (i, a, b) in enumerate([('269007', 0.08, 0.9), ('406668', 0.58, 1.33), ('398032', 0.0, 1.0)]): yield mix((even(fade(lp(hp(speed(cut(i, a, b), 0.94), 130), 7000), 0.004, 0.3)), 0, 0), (drips(6, 60 + k, 0.4), -11, 0))
@shot('flop', 'fish', 'Fish on the deck', 'It slaps about on the wood, less and less')
def flop():
    wet = [cut('406775', 0.05, 0.25), cut('269251', 0.02, 0.2), cut('364700', 0.02, 0.2), cut('186747', 0.0, 0.2)]; deck = [cut('137084', 0.0, 0.2), cut('137084', 0.28, 0.5), cut('137082', 0.02, 0.2), cut('137081', 0.0, 0.25)]
    for k in range(4):
        r = np.random.default_rng(100 + k); l = []; at = 0
        for j in range([5, 6, 4, 7][k]):
            g = -1.6 * j + r.uniform(-3, 1); l += [(even(fade(lp(hp(speed(wet[r.integers(4)], r.uniform(0.7, 0.9)), 200), 3600), 0.001, 0.09)), g - 4, at), (even(fade(speed(deck[r.integers(4)], r.uniform(0.8, 1.05)), 0.001, 0.09)), g - 1, at + 0.004)]; at += r.choice([0.09, 0.12, 0.2, 0.31]) * r.uniform(0.85, 1.2) * (1 + j * 0.12)
        yield fade(mix(*l), 0.002, 0.08)
@shot('grip', 'fish', 'Taking up the pole', 'You begin to fish')
def grip():
    for k in range(2): yield mix((even(fade(lp(cut('363067', [0.1, 0.7][k], [0.5, 1.1][k]), 2500), 0.03, 0.1)), -12, 0), (even(fade(speed(cut('137082', [0.03, 0.33][k], [0.2, 0.5][k]), 0.9), 0.001, 0.08)), -2, 0.12), (even(cane(k)), -12, 0.2))
@shot('dart', 'fish', 'Fish fleeing', 'You scared it off')
def dart():
    for k in range(4): yield fade(lp(hp(speed(cut(['425140', '237258', '333351', '151286'][k], [0.55, 0.1, 0.02, 0.0][k], [1.0, 0.6, 0.5, 0.5][k]), 0.9), 200), 3000), 0.004, 0.2)
