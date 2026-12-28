"""Under water: near and dull, your own breath and heart, bubbles, wood and iron groaning far off, and what lives down there."""
from kit import *
from make import shot, bed
from raft import thud, creaking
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
