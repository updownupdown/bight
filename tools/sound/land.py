"""Islands: feet on every kind of ground, leaves, a stream, birds by day, owls, frogs and crickets by night."""
from kit import *
from make import shot, bed
from raft import thud
from sea import still

def feet(i, a, b, n, r, dark, low=80, **how): return [fade(lp(hp(speed(x, r * (0.96 + 0.02 * (k % 5))), low), dark), 0.004, 0.09) for k, x in enumerate(hits(i, a, b, most=n, longest=0.42, **how))]
@shot('grass', 'land', 'Steps in grass', 'You walk on an island')
def grass():
    for k, x in enumerate(feet('264470', 0, 23, 8, 0.85, 3800, gap=0.14)): yield mix((even(x), 0, 0), (even(thud(k, 0.6, 260)), -13, 0.01))
@shot('sand', 'land', 'Steps in sand', 'You walk on a beach')
def sand():
    g = feet('187381', 0, 6.8, 8, 0.75, 2100, gap=0.05, rise=5)
    for k in range(min(8, len(g))): yield fade(mix((even(lp(g[k], 1900)), 0, 0), (even(thud(k, 0.6, 240)), -12, 0.01)), 0.01, 0.12)
@shot('rock', 'land', 'Steps on rock', 'You walk on bare rock')
def rock():
    s = hits('148796', gap=0.15, longest=0.3); g = feet('401346', 0, 10, 8, 0.95, 3200, gap=0.04, rise=6)
    for k in range(6): yield fade(mix((even(hp(lp(speed(s[k], 1.25), 1800), 160)), 0, 0), (even(g[k % len(g)][:int(0.2 * SR)]), -11, 0.01)), 0.002, 0.08)
@shot('mud', 'land', 'Steps in clay', 'You walk on wet clay')
def mud():
    g = hits('30934', gap=0.15, longest=0.4); w = hits('249911', longest=0.25)
    for k in range(5): yield fade(mix((even(lp(speed(g[k % len(g)], 0.7), 1700)), 0, 0), (even(lp(speed(cut('361030', 0, 0.4), 0.62 + 0.05 * k), 1100)), -4, 0.05), (even(thud(k, 0.5, 220)), -7, 0)), 0.004, 0.12)
@shot('wade', 'land', 'Steps in shallow water', 'You walk through water')
def wade():
    for k, x in enumerate(feet('249911', 0, 8, 6, 0.85, 4200, low=120, gap=0.1)): yield fade(high(bell(x, 3400, -6, 0.8), 2600, -4), 0.01, 0.15)
@shot('climb', 'land', 'Climbing', 'Hands and feet on rock or roots')
def climb():
    g = feet('401346', 0, 10, 8, 0.7, 2600, gap=0.04, rise=6)
    for k in range(4): yield fade(mix((even(lp(speed(cut('13847', 0.2 + 0.5 * k, 0.55 + 0.5 * k), 0.7), 1800)), -4, 0), (even(g[k % len(g)]), -3, 0.12), (even(thud(k, 0.65, 400)), -4, 0.13)), 0.02, 0.12)

@bed('leaves', 'land', 'Wind in the trees', 'Inland on an island')
def leaves(): yield still(high(lp(hp(cut('403764', 112, 140), 200), 5200), 2500, -3), 22, blend=3)
@bed('brook', 'land', 'Stream', 'Close to fresh water')
def brook(): yield still(lp(hp(cut('446019', 24, 41.5), 160), 3400), 15)
@bed('crickets', 'land', 'Night insects', 'On an island after dark')
def crickets(): a = high(lp(hp(cut('647300', 20, 44), 900), 6000), 3500, -7); c = lp(hp(cut('134772', 0, 22.4), 2500), 6500); yield still(mix((even(a), 0, 0), (even(join([c, c], 1.0))[:len(a)], -13, 0)), 20)

def bird(x, r=1.0, far=0.5, seed=1, low=900, dark=7000): return fade(room(fade(lp(hp(speed(x, r), low), dark * (1 - 0.4 * far)), 0.01, 0.06), tail(0.8, seed, 2600), -25 + 9 * far), 0.005, 0.25)
@shot('blackbird', 'land', 'Blackbird', 'In the trees by day')
def blackbird():
    for k, (i, a, b) in enumerate([('189531', 0.15, 1.6), ('189540', 0.0, 1.45), ('189522', 0.1, 1.55), ('189533', 0.0, 2.2), ('189537', 0.0, 2.0)]): yield bird(high(calm(cut(i, a, b), 14), 4000, -8), 0.92, 0.6, k)
@shot('finch', 'land', 'Finch and tit', 'In the trees by day')
def finch():
    for k, (i, a, b) in enumerate([('122618', 0.4, 1.4), ('122618', 7.5, 8.3), ('429156', 0.2, 1.55), ('122618', 12.2, 13.3)]): yield bird(high(calm(cut(i, a, b), 14), 3400, -7), 0.72, 0.8, 10 + k, 1400)
@shot('warbler', 'land', 'Small birds', 'In bushes and reeds by day')
def warbler():
    for k, (i, a, b) in enumerate([('431748', 2.6, 3.5), ('431748', 13.4, 15.0), ('431746', 0.9, 1.7), ('431746', 7.4, 9.2), ('262214', 13.8, 15.4)]): yield bird(high(calm(cut(i, a, b), 14), 3600, -7), 0.85, 0.75, 20 + k, 1300)
@shot('gull', 'land', 'Gull', 'Near land by day')
def gull():
    for k, (i, a, b) in enumerate([('318092', 2.9, 3.25), ('318092', 3.35, 5.6), ('318092', 10.5, 12.3), ('318092', 2.45, 3.25)]): yield bird(lp(calm(cut(i, a, b), 14), 4200), 0.94, 0.9, 30 + k, 500, 5000)
@shot('owl', 'land', 'Owl', 'In the trees at night')
def owl():
    for k, (i, a, b) in enumerate([('398734', 0.95, 3.75), ('398734', 1.0, 2.05)]): yield bird(lp(calm(cut(i, a, b), 24), 1300), [1.0, 0.9][k], 1.0, 40 + k, 260, 2400)
@shot('nightjar', 'land', 'Night bird', 'On open ground at night')
def nightjar():
    for k, a in enumerate((0.0, 5.05)): yield bird(high(cut('240131', a, a + 1.3), 2600, -6), 0.86, 1.0, 50 + k, 600, 4000)
@shot('frog', 'land', 'Frogs', 'Close to fresh water at night')
def frog():
    for k, (a, b) in enumerate([(0.0, 1.45), (1.7, 3.1), (5.0, 7.3)]): yield bird(lp(calm(cut('149092', a, b), 10), 4200), 0.95, 0.4, 55 + k, 350, 4000)
