"""Under water: near and dull, your own breath and heart, bubbles, wood and iron groaning far off, and what lives down there."""
from kit import *
from make import shot, bed
from raft import thud, creaking, knocks
from items import clank
from sea import still, singing
from fish import drips

def wet(x, dark=1100, s=0.5, seed=5):
    """Dull and close. The long soft space round it is added by the game, one for all."""
    return room(lp(lp(x, dark * 1.5), dark * 2.2), tail(s, seed, dark), -15)
def bubbles(k, s=1.0):
    """Air on its way up."""
    a = [0.4, 1.4, 2.6, 8.5, 9.8, 11.0, 6.3, 7.5, 13.2][k % 9]; return cut('411761', a, a + s)

@bed('under', 'dive', 'Water all round', 'Near the surface')
def under(): a = lp(speed(cut('451743', 104, 124), 0.62), 480); b = lp(speed(join([bubbles(j, 1.5) for j in (1, 3, 4, 5, 8)] * 5, 0.5), 0.6), 700); yield still(hp(mix((even(a), 0, 0), (even(b)[:int(24 * SR)], -15, 0)), 60), 19)
@bed('deep', 'dive', 'The deep', 'The further down, the louder')
def deep(): x = cut('818830', 40, 62); yield still(hp(lp(lp(speed(x, 0.4), 330), 420), 45), 26, blend=4)
@bed('crackle', 'dive', 'Reef alive', 'Close to rock and reef')
def crackle():
    g = np.random.default_rng(8); src = hits('400407', gap=0.01, least=0, longest=0.04, tail=0.012, deep=40) + hits('156973', 12, 23, gap=0.004, least=0, longest=0.02, tail=0.008, deep=26, rise=9)[:200]; n = int(18 * SR); y = np.zeros(n + SR)
    for t in np.sort(g.uniform(0, 18, 1500)): q = fade(even(hp(src[g.integers(len(src))][:int(0.025 * SR)], 900)), 0.0003, 0.008); s = int(t * SR); y[s:s + len(q)] += q * 10 ** (g.normal(-14, 5) / 20)
    yield loop(lp(y, 5200), 15, 2, False)
@bed('dread', 'dive', 'Something is near', 'You are being hunted, or your air runs out')
def dread():
    a = singing(1); b = singing(3); y = join([a, b, a[::-1], b[::-1], a, b], 2.4); yield still(room(hp(speed(y, 0.72), 50), tail(3, 77, 400), -4)[int(2 * SR):int(28 * SR)], 20, blend=4)

@shot('plunge', 'dive', 'Going under', 'You dive in')
def plunge():
    for k, (i, a, b) in enumerate([('406668', 0.56, 1.3), ('322391', 0.15, 2.3), ('395080', 3.4, 4.4)]): x = speed(cut(i, a, b), 0.72); yield fade(mix((even(sweep(fade(x, 0.004, 0.4), 6500, 420, 0.5)), 0, 0), (even(wet(speed(bubbles(3 + k, 1.6), 0.8), 1000)), -5, 0.35)), 0.004, 0.5)
@shot('surface', 'dive', 'Coming up', 'Your head breaks the surface')
def surface():
    for k, (i, a, b) in enumerate([('395080', 6.6, 7.8), ('322391', 0.6, 1.9), ('395080', 0.8, 1.8)]): x = cut(i, a, b); yield fade(mix((even(fade(sweep(speed(x, 0.95), 500, 6000, 0.35), 0.02, 0.4)), 0, 0), (drips(5, 100 + k, 0.5), -13, 0)), 0.01, 0.3)
@shot('gasp', 'dive', 'Gasping for air', 'You breathe at the surface')
def gasp():
    for k, (i, a, b, r) in enumerate([('338197', 0.29, 0.66, 0.85), ('344415', 0.14, 0.6, 1.0), ('399291', 0.0, 0.85, 1.0), ('238494', 0.35, 1.35, 1.0)]): yield fade(high(hp(speed(calm(cut(i, a, b), 8), r), 200), 4500, -5), 0.02, 0.15)
@shot('breath', 'dive', 'Breathing out', 'In the diving barrel, or after you surface')
def breath():
    for k, (i, a, b) in enumerate([('399291', 1.05, 2.1), ('363629', 1.33, 1.95), ('146769', 2.25, 3.9)]): yield fade(lp(hp(calm(cut(i, a, b), 8), 180), 4200), 0.04, 0.25)
@shot('stroke', 'dive', 'Swimming stroke', 'You move through the water')
def stroke():
    for k, (i, a, b) in enumerate([('199443', 0.15, 0.95), ('199444', 0.85, 1.7), ('199441', 0.1, 0.9), ('389621', 0.2, 1.4), ('199443', 3.4, 4.1)]): yield wet(swell(lp(hp(speed(calm(cut(i, a, b), 10), 0.6), 90), 900)), 800, 0.5, k)
@shot('leak', 'dive', 'A few bubbles', 'Air slips out as you swim')
def leak():
    for k in range(6): yield wet(fade(hp(speed(bubbles(k, 0.45 + 0.1 * (k % 3)), 0.95 + 0.06 * (k % 4)), 200), 0.02, 0.15), 1900, 0.5, 10 + k)
@shot('burst', 'dive', 'A rush of bubbles', 'Hit, or out of air')
def burst():
    for k, a in enumerate((0.2, 2.4, 4.6)): x = cut('139769', a, a + 1.6); yield wet(curve(lp(speed(x, 0.8), 2600), (0, 0), (0.05, 1), (0.9, 0.6), (2.0, 0)), 1700, 0.5, 20 + k)
@shot('heart', 'dive', 'Your heart', 'When you are afraid')
def heart():
    beat = lambda k, r: lp(np.tanh(4 * even(lp(thud(k, r, 420), 330))), 620)
    for k in range(2): yield fade(mix((even(beat(1, 0.5 + 0.02 * k)), 0, 0), (even(beat(2, 0.6)), -4, 0.2)), 0.004, 0.2)
@shot('groan', 'dive', 'Wreck groaning', 'Close to a wreck')
def groan():
    door = [(0.3, 1.5), (1.2, 2.7), (5.9, 7.0), (0.3, 2.0)]
    for k, (s, *q) in enumerate([(2.6, (8, 18, 6)), (3.2, (12, 7, 14)), (2.0, (14, 26, 10)), (3.6, (6, 12, 5))]): a, b = door[k]; yield wet(fade(mix((swell(even(lp(speed(calm(cut('62601', a, b), 16), 0.42), 800))), 0, 0), (even(creaking(400 + k, s, *q, r=0.45, dark=1100, body=(210, 380, 690), grit=0.5)), -6, 0.1)), 0.1, 0.5), 700, 0.6, 30 + k)
@shot('bell', 'dive', 'Drowned bell', 'Close to the sunken chapel')
def bell():
    for k in range(2): yield fade(wet(speed(cut('76405', 0, 4.3), [0.62, 0.58][k]), 620, 0.5, 40 + k), 0.004, 1.0)
@shot('growl', 'dive', 'Hunter', 'It has seen you')
def growl():
    for k, (i, a, b) in enumerate([('337167', 3.2, 5.3), ('341178', 4.9, 7.2), ('337167', 9.0, 11.2)]): x = cut(i, a, b); x = mix((even(speed(x, 0.62)), 0, 0), (even(lp(speed(x[:int(1.6 * SR)], 0.4), 400)), -3, 0)); yield wet(curve(lp(hp(x, 55), 1300), (0, 0), (0.4, 0.6), (1.7, 1), (3.4, 0)), 1000, 0.5, 50 + k)
@shot('bitten', 'dive', 'Bitten', 'It gets you')
def bitten():
    a = [('177045', 0.04, 0.3), ('164472', 0.13, 0.35), ('349265', 0.35, 0.6)]
    for k, q in enumerate(a): yield wet(mix((even(lp(speed(cut(*q), 0.55), 1500)), 0, 0), (even(lp(thud(k, 0.45, 300), 260)), 0, 0), (even(lp(speed(cut('139769', 1 + k, 1.7 + k), 0.8), 1600)), -5, 0.05)), 1000, 0.5, 60 + k)
@shot('flee', 'dive', 'It turns away', 'You drove it off')
def flee():
    for k, (i, a, b) in enumerate([('199444', 0.85, 1.7), ('389621', 0.2, 1.4)]): yield wet(mix((even(swell(lp(speed(cut(i, a, b), 0.45), 700))), 0, 0), (even(speed(bubbles(4 + k, 1.0), 0.75)), -10, 0.4)), 800, 0.5, 70 + k)
@shot('spear', 'dive', 'Spear', 'You thrust or throw it')
def spear():
    for k, i in enumerate(['75540', '75542', '75544']): yield wet(mix((even(lp(speed(cut(i), 0.5), 1300)), 0, 0), (even(speed(bubbles(k, 0.5), 1.2)), -9, 0.08)), 1300, 0.5, 80 + k)
@shot('kill', 'dive', 'It is over', 'The spear goes home for the last time')
def kill():
    for k in range(2): yield wet(mix((even(lp(thud(k, 0.4, 300), 260)), 0, 0), (even(lp(speed(cut('361030', 0, 0.4), 0.45), 700)), -5, 0.02), (even(lp(speed(cut('139769', 3 + k, 5 + k), 0.7), 1300)), -7, 0.25)), 800, 0.5, 90 + k)
@shot('sting', 'dive', 'Stung', 'You touched something that stings')
def sting():
    for k in range(3): x = cut('156973', 2.2 + k, 2.75 + k); yield wet(mix((even(fade(die(lp(hp(x, 500), 3800), 0.14, 0.04), 0.002, 0.2)), 0, 0), (even(speed(bubbles(k + 2, 0.4), 1.2)), -7, 0.1)), 2400, 0.5, 95 + k)
@shot('dark', 'dive', 'Everything goes dark', 'You black out')
def dark(): x = cut('818830', 41, 45); yield fade((mix((even(sweep(curve(lp(speed(x, 0.5), 900), (0, 0), (0.4, 1), (3, 0.6), (6, 0)), 900, 90)), 0, 0), (even(lp(thud(1, 0.35, 200), 150)), 0, 0.05), (even(lp(thud(2, 0.33, 200), 140)), -4, 1.1), (even(lp(thud(1, 0.3, 200), 130)), -9, 2.4))), 0.01, 1.0)

# ---- the spear, and what it is thrown at
def cord(seed, s, rate, dark=1900, r=0.8): return creaking(seed, s, rate, r=r, dark=dark, body=(360, 700, 1250), grit=0.25)
def rush(i, a, b, r, dark): return swell(lp(hp(speed(calm(cut(i, a, b), 10), r), 90), dark))
@shot('scatter', 'dive', 'Small fish bolting', 'A shoal takes fright')
def scatter():
    f = hits('333350', gap=0.05, longest=0.25)
    for k in range(4): g = np.random.default_rng(500 + k); yield wet(mix(*[(even(fade(lp(hp(speed(f[g.integers(len(f))], g.uniform(0.6, 0.9)), 250), 2400), 0.004, 0.08)), -4 - 14 * abs(t - 0.12) + g.uniform(-4, 0), t) for t in np.sort(g.uniform(0, 0.42, 9))]), 1900, 0.4, 500 + k)
@shot('flare', 'dive', 'Warning drum', 'A guard fish spreads its plates, or an eel leans out: keep off')
def flare():
    for k in range(3): n = [6, 7, 5][k]; yield wet(mix(*[(even(lp(np.tanh(3 * even(thud(k + j % 2, 0.5 - 0.02 * k, 380))), 560))[:int(0.3 * SR)], -9 + 9 * np.sin(np.pi * (j + 1) / (n + 1)), j * (0.185 - 0.008 * j)) for j in range(n)]), 900, 0.6, 510 + k)
@shot('rear', 'dive', 'Hunter about to strike', 'Its jaws open: move now')
def rear():
    for k, (i, a) in enumerate([('337167', 3.4), ('341178', 5.4), ('337167', 9.6)]):
        x = cut(i, a, a + 0.75); at = np.cumsum(np.linspace(0.7, 1.35, len(x))); at = at[at < len(x) - 1]; up = np.interp(at, np.arange(len(x)), x); l = [(even(clank('164220', 0.7 + 0.03 * j, 0.04)), -13 + 1.6 * j, 0.1 + 0.6 * (1 - (1 - j / 7) ** 0.6)) for j in range(7)]
        yield wet(mix((even(curve(lp(hp(up, 90), 1700), (0, 0), (0.55, 1), (0.8, 0))[:int(0.8 * SR)]), 0, 0), *l), 1700, 0.5, 520 + k)
@shot('lunge', 'dive', 'Something fast goes past', 'It strikes')
def lunge():
    for k, (i, a, b) in enumerate([('199444', 0.85, 1.7), ('199443', 3.4, 4.1), ('389621', 0.2, 1.2)]): yield wet(mix((even(rush(i, a, b, 0.95, 1300)), 0, 0), (even(rush('403764', 47 + k, 47.7 + k, 0.9, 700)), -4, 0), (even(speed(bubbles(k + 2, 0.5), 1.0)), -10, 0.3)), 1500, 0.5, 530 + k)
@shot('rammed', 'dive', 'Rammed', 'Something heavy hits you')
def rammed():
    for k in range(3): yield wet(mix((even(lp(np.tanh(3 * even(thud(k, 0.42, 380))), 520)), 0, 0), (even(lp(speed(snap(cut(['346693', '346694', '346695'][k])), 0.6), 700))[:int(0.5 * SR)], -5, 0.01), (even(lp(speed(cut('139769', 2 + k, 2.8 + k), 0.8), 1600)), -9, 0.08)), 900, 0.6, 540 + k)
@shot('eaten', 'dive', 'The hunter feeds', 'It snaps up a fish, some way off')
def eaten():
    c = [('177045', 0.04, 0.3), ('164472', 0.13, 0.35), ('144890', 1.0, 1.3)]
    for k, q in enumerate(c): yield wet(mix((even(rush('199444', 0.9, 1.5, 0.8, 800)), -5, 0), (even(fade(lp(speed(cut(*q), 0.5), 900), 0.001, 0.1)), 0, 0.34), (even(lp(thud(k, 0.5, 300), 300)), -3, 0.34), (even(speed(bubbles(k, 0.4), 0.8)), -12, 0.5)), 650, 0.9, 550 + k)
@shot('draw', 'dive', 'Drawing the spear back', 'You hold: the cord tightens')
def draw():
    for k in range(3): yield wet(mix((even(cord(560 + k, 0.58, (22, 46, 78))), 0, 0), (even(rush('199441', 0.1, 0.75, 1.0, 700)), -9, 0)), 1900, 0.3, 560 + k)
@shot('ripe', 'dive', 'The right moment', 'Let go now: it flies best')
def ripe(): yield fade(die(lp(hp(snap(cut('14065'), 0.001), 500), 2600), 0.02, 0.005)[:int(0.12 * SR)], 0.0006, 0.03)
@shot('fling', 'dive', 'Spear thrown', 'You let go')
def fling():
    for k, i in enumerate(['75540', '75542', '75544']): yield wet(mix((even(lp(speed(cut(i), 0.62), 1700)), 0, 0), (even(cord(570 + k, 0.35, (90, 60, 30))), -13, 0.1), (even(speed(bubbles(k + 3, 0.35), 1.25)), -12, 0.1)), 1600, 0.35, 570 + k)
@shot('pierce', 'dive', 'Spear hits', 'It goes in')
def pierce():
    for k in range(4): yield wet(mix((even(lp(np.tanh(2.5 * even(thud(k, 0.72, 520))), 800)), 0, 0), (even(fade(lp(speed(cut('361030', 0, 0.3), 0.6 + 0.05 * k), 1300), 0.001, 0.1)), -4, 0.006), (even(speed(bubbles(k, 0.3), 1.1)), -14, 0.08)), 1400, 0.35, 580 + k)
@shot('glance', 'dive', 'Spear slides off', 'It meets a hard plate')
def glance():
    for k in range(3): yield wet(mix((even(clank(['33913', '202016', '340534'][k], 0.72, 0.045)), -3, 0), (even(thud(k, 1.0, 1300)), -1, 0), (even(fade(lp(hp(speed(cut('365891', 2.9 + k, 3.2 + k), 0.5), 400), 2600), 0.004, 0.25)), -11, 0.02)), 2400, 0.35, 590 + k)
@shot('lodged', 'dive', 'Spear in wood or rock', 'You missed, and it stuck')
def lodged():
    for k in range(3): yield wet(mix((even(lp(hp(speed(knocks()[k], 0.95), 160), 1900)), 0, 0), *[(even(lp(knocks()[k], 900))[:int(0.05 * SR)], -9 - 3.5 * j, 0.035 + 0.034 * j) for j in range(6)]), 1800, 0.35, 600 + k)
@shot('missed', 'dive', 'Spear sinking', 'You missed, and it slows down')
def missed():
    for k in range(3): yield wet(mix((even(sweep(rush('199441', 0.1, 0.9, 0.6, 900), 1100, 260)), 0, 0), (even(speed(bubbles(k + 4, 0.6), 0.85)), -9, 0.25)), 1000, 0.4, 610 + k)
@shot('hand', 'dive', 'Pulling the cord in', 'One pull, hand over hand')
def hand():
    for k in range(5): yield wet(mix((even(cord(620 + k, 0.24, (40, 74, 50))), 0, 0), (even(rush(['199443', '199441', '199444'][k % 3], 0.15 + (k % 3 == 2) * 0.75, 0.6 + (k % 3 == 2) * 0.75, 0.9, 900)), -4, 0.04)), 1700, 0.3, 620 + k)
@shot('tow', 'dive', 'Cord running out', 'The fish runs with your spear')
def tow():
    for k in range(3): yield wet(mix((even(cord(630 + k, 0.9, (110, 90, 34))), 0, 0), (even(rush('199444', 0.85, 1.7, 0.85, 900)), -5, 0)), 1900, 0.35, 630 + k)
@shot('torn', 'dive', 'Torn free', 'It gets away with the spear out')
def torn():
    for k in range(3): yield wet(mix((even(fade(lp(speed(cut('378297', 0.38, 0.8), 0.55 + 0.05 * k), 1700), 0.004, 0.2)), -4, 0), (even(thud(k, 0.8, 900)), 0, 0.12), (even(rush('199443', 3.4, 4.1, 0.9, 1000)), -4, 0.16)), 1700, 0.4, 640 + k)
@shot('spent', 'dive', 'It gives up', 'The fish stops fighting')
def spent():
    for k in range(2): yield wet(mix((even(rush('389621', 0.2, 1.4, 0.55, 600)), 0, 0), (even(speed(bubbles(k + 1, 1.0), 0.75)), -5, 0.7)), 900, 0.5, 650 + k)
@shot('popped', 'dive', 'Jellyfish bursting', 'Your spear goes through it')
def popped():
    for k, (i, a, b) in enumerate([('148972', 0, 0.6), ('402402', 0, 0.45), ('159663', 0, 0.45), ('361030', 0, 0.35)]): yield wet(mix((even(lp(np.tanh(2 * even(thud(k, 1.05, 700))), 620)), -5, 0), (even(fade(die(lp(speed(snap(cut(i, a, b)), 0.72), 1500), 0.13, 0.05), 0.002, 0.15)), 0, 0.004), (even(speed(bubbles(k + 2, 0.55), 1.05)), -7, 0.07)), 1500, 0.5, 660 + k)
@shot('cloud', 'dive', 'Silt jar breaking', 'Clay cracks, and mud spreads in the water')
def cloud():
    for k, (i, j) in enumerate([('214186', '166510'), ('51161', '401346'), ('214191', '166510')]):
        shard = mix(*[(even(clank(q, r, 0.03)), -3 * n - 2, 0.03 * n + 0.012 * k) for n, (q, r) in enumerate([(i, 0.62), ('214190', 0.7), ('51161', 0.8)])]); puff = curve(lp(hp(speed(cut('403764', 170 + k, 171.2 + k), 0.45), 70), 480), (0, 0), (0.25, 1), (1.0, 0.6), (2.3, 0))
        yield wet(mix((even(lp(shard, 2100)), -1, 0), (even(thud(k, 0.6, 500)), -2, 0), (even(fade(lp(speed(snap(cut(j, 0, 0.4)), 0.6), 1200), 0.002, 0.2)), -7, 0.02), (even(puff), -7, 0.1), (even(speed(bubbles(k + 5, 0.9), 0.85)), -13, 0.25)), 1500, 0.6, 670 + k)
@shot('airgun', 'dive', 'Air gun', 'Pressed air throws the spear')
def airgun():
    for k, (i, r) in enumerate([('324538', 0.5), ('324537', 0.46), ('324530', 0.48)]):
        hiss = curve(lp(hp(speed(snap(cut('212139', 0, 0.7)), 0.7 - 0.04 * k), 250), 2000), (0, 1), (0.12, 0.8), (0.45, 0))
        yield wet(mix((even(fade(lp(speed(snap(cut(i, 0, 0.5)), r), 1100), 0.0008, 0.3)), 0, 0), (even(thud(k, 0.5, 420)), -2, 0), (even(hiss), -8, 0.01), (even(speed(bubbles(k, 0.8), 1.0)), -4, 0.09), (even(lp(speed(cut(['75540', '75542', '75544'][k]), 0.7), 1500)), -9, 0.05)), 1700, 0.5, 680 + k)
@shot('buoy', 'dive', 'Float clipped on', 'The fish is tied to a float and starts to rise')
def buoy():
    for k in range(3): yield wet(mix((even(cord(690 + k, 0.2, (50, 80, 60))), -5, 0), (even(lp(np.tanh(2 * even(knocks()[k])), 1500)[:int(0.12 * SR)]), 0, 0.2), (even(rush('403764', 60 + k, 60.9 + k, 1.0, 700)), -8, 0.26), (even(speed(bubbles(k + 1, 0.8), 1.15)), -7, 0.3)), 1700, 0.4, 690 + k)
