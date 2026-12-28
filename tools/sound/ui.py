"""Menus, and the few notes the game has: a vibraphone, played low and soft."""
from kit import *
from make import shot
from raft import thud
from items import stow

NOTE = {48: ('116355', .5), 50: ('116349', .794), 52: ('116359', .5), 53: ('116350', .891), 55: ('116350', 1), 57: ('116351', 1.059), 58: ('116353', 1), 60: ('116355', 1), 62: ('116356', 1.059), 64: ('116359', 1), 65: ('116359', 1.059), 67: ('116361', 1.059), 69: ('116364', 1), 72: ('116367', 1)}
def note(n, s=2.5, soft=1600, slow=0.006):
    """One bar struck with a soft mallet."""
    i, r = NOTE[n]; x = speed(snap(cut(i, 0, s * r + 0.4), 0.002), r)[:int(s * SR)]; return even(fade(die(lp(lp(x, soft), soft * 2), s * 0.42), slow, s * 0.3))
def play(l, seed=1, wet_db=-13, dark=1500): return room(mix(*[(note(n, s), g, t) for t, n, g, s in l]), tail(2.4, seed, dark), wet_db)
def pat(i, r, dark, tau=0.03, low=140): return fade(die(lp(hp(speed(snap(cut(i), 0.001), r), low), dark), tau, 0.008), 0.0006, 0.03)

@shot('press', 'ui', 'Button', 'You press a button')
def press():
    for k, (i, r) in enumerate([('13961', 1.15), ('13978', 1.2), ('13961', 1.05)]): yield mix((even(pat(i, r, 2600)), 0, 0), (even(pat('137082', 1.3, 1200)), -5, 0))
@shot('pick', 'ui', 'Picking', 'You choose something')
def pick():
    for k in range(3): yield mix((even(pat('14065', 0.95 + 0.05 * k, 3000, 0.02, 250)), -4, 0), (even(pat('137082', 1.5 + 0.06 * k, 1700, 0.02)), 0, 0.004))
@shot('no', 'ui', 'Not possible', 'That does not work here')
def no():
    for k in range(2): yield mix((even(lp(thud(k + 1, 1.0, 500), 420)), 0, 0), (even(lp(thud(k + 2, 0.9, 500), 380)), -2, 0.13))
@shot('unfold', 'ui', 'Panel opening', 'A sheet or panel opens')
def unfold():
    for k, (a, b) in enumerate([(0.25, 0.6), (1.05, 1.42)]): yield fade(mix((even(swell(lp(hp(speed(cut('13847', a, b), 0.95), 250), 2600))), 0, 0), (even(pat('137082', 1.1, 900)), -7, 0.2)), 0.02, 0.08)
@shot('fold', 'ui', 'Panel closing', 'It closes')
def fold():
    for k, (a, b) in enumerate([(2.6, 2.95), (3.0, 3.35)]): yield fade(mix((even(swell(lp(hp(speed(cut('13847', a, b), 0.85), 220), 2000))), 0, 0), (even(pat('137082', 0.95, 800)), -5, 0.24)), 0.02, 0.08)
@shot('learned', 'ui', 'Something learned', 'You work out how to make a new thing')
def learned(): yield play([(0, 55, -3, 2.2), (0.16, 62, -2, 2.4), (0.36, 67, 0, 3.0)], 1)
@shot('made', 'ui', 'Something made', 'You finish a new thing')
def made(): yield play([(0, 57, -2, 1.8), (0.14, 64, 0, 2.4)], 2)
@shot('found', 'ui', 'Glowing find', 'You pick up something that shines')
def found():
    for k, l in enumerate([[(0, 67, -3, 2.4), (0.11, 72, 0, 3.0)], [(0, 64, -3, 2.4), (0.11, 69, 0, 3.0)]]): yield play(l, 3 + k, -8)
@shot('landfall', 'ui', 'Land ahead', 'You come close to a place')
def landfall(): yield play([(0, 50, -3, 3.2), (0.05, 57, -4, 3.2), (0.7, 62, -1, 3.6), (0.76, 65, -4, 3.4)], 5, -11)
@shot('nightfall', 'ui', 'Night comes', 'The day turns to night')
def nightfall(): yield play([(0, 57, -3, 3.4), (0.6, 53, -3, 3.6), (1.25, 50, 0, 4.4)], 6, -9, 1100)
@shot('daybreak', 'ui', 'A new day', 'The night turns to day')
def daybreak(): yield play([(0, 50, -3, 3.6), (0.55, 57, -3, 3.6), (1.1, 62, -1, 3.8), (1.6, 64, -3, 4.0)], 7, -9)
