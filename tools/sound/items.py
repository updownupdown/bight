"""Things in your hands: what they are made of, by ear; the chest and the bag; and paper."""
from kit import *
from make import shot
from raft import thud, creaking

@shot('wood', 'items', 'Wood set down', 'You move or place something of wood')
def wood():
    for k, i in enumerate(['349264', '349263', '349266', '349270', '349273']): yield fade(lp(hp(speed(snap(hits(i, longest=0.6)[0], 0.002), 1.0 - 0.04 * (k % 3)), 90), 4200), 0.001, 0.12)
@shot('stone', 'items', 'Stone set down', 'You move or place a stone')
def stone():
    p = hits('166510', longest=0.3) + hits('401346', longest=0.3, most=3)
    for k in range(4): yield fade(mix((even(lp(speed(snap(p[k % len(p)], 0.002), 0.72 + 0.06 * k), 3600)), -3, 0), (even(thud(k, 0.8 + 0.05 * k, 900)), 0, 0)), 0.001, 0.1)
def clank(i, r=0.85, tau=0.07): return fade(die(lp(hp(speed(snap(cut(i), 0.002), r), 200), 5600), tau, 0.015), 0.001, 0.05)
@shot('metal', 'items', 'Metal set down', 'You move or place iron, copper or tin')
def metal():
    for k, (i, j) in enumerate([('33913', '33931'), ('202016', '33934'), ('202015', '33913'), ('164220', '33935'), ('33926', '164220')]): yield fade(mix((even(clank(i, 0.8)), -3, 0), (even(clank(j, 0.75, 0.05)), -8, 0.035 + 0.01 * (k % 3)), (even(thud(k, 0.95, 1100)), -2, 0.002)), 0.001, 0.08)
@shot('clink', 'items', 'Glass or bottle', 'You move or place glass')
def clink():
    for k, i in enumerate(['352068', '352071', '346696', '352065']): yield fade(high(lp(speed(snap(cut(i), 0.002), 0.66), 6500), 3000, -5), 0.001, 0.1)
@shot('soft', 'items', 'Cloth, cord or sand', 'You move or place something soft')
def soft():
    for k, (i, a, b) in enumerate([('389170', 0.1, 0.52), ('13847', 0.2, 0.6), ('363067', 0.5, 0.95), ('13847', 1.0, 1.45), ('389170', 0.12, 0.5)]): yield fade(lp(hp(speed(cut(i, a, b), [1, 0.75, 0.6, 0.7, 0.8][k]), 120), 2400), 0.02, 0.15)
@shot('bottle', 'items', 'Water in a bottle', 'You move or drink water')
def bottle():
    for k, (i, a, b) in enumerate([('199441', 0.08, 0.95), ('199444', 7.95, 8.7), ('199443', 0.15, 0.95), ('199444', 11.4, 12.0)]): yield fade(lp(hp(speed(calm(cut(i, a, b), 12), 1.1), 160), 4200), 0.01, 0.12)
@shot('fishy', 'items', 'A fish in the hand', 'You move or place a fish')
def fishy():
    a = hits('333350', gap=0.06, longest=0.35)
    for k in range(4): yield fade(lp(hp(mix((even(fade(die(speed(a[(k + 2) % len(a)], 0.95), 0.12, 0.05), 0.002, 0.15)), 0, 0), (even(lp(speed(cut('361030', 0, 0.4), 0.8), 1800)), -6, 0.03)), 110), 3400), 0.002, 0.1)
@shot('stow', 'items', 'Put away', 'Something goes into the bag or a chest')
def stow():
    for k, (a, b) in enumerate([(3.05, 3.4), (6.1, 6.6), (6.6, 7.0)]): yield fade(lp(hp(mix((even(speed(calm(cut('208689', a, b), 10), 0.72)), -2, 0), (even(thud(k, 1.1, 600)), -8, 0.12)), 100), 2300), 0.02, 0.16)
@shot('open', 'items', 'Chest opening', 'You open a chest')
def opens():
    for k in range(3): yield fade(lp(hp(mix((even(thud(k + 1, 1.1, 1400)), -9, 0), (even(creaking(200 + k, 0.5, (26, 60, 40), r=0.85, dark=2000, body=(300, 560, 980))), -5, 0.03), (even(thud(k, 0.85, 1000)), -2, 0.5 + 0.03 * k)), 80), 3000), 0.001, 0.15)
@shot('shut', 'items', 'Chest closing', 'You close it')
def shut():
    h = hits('369988', longest=0.6)
    for k in range(3): yield fade(mix((even(lp(hp(speed(snap(h[k % len(h)], 0.002), 1.0), 70), 2400)), 0, 0), (even(thud(k, 0.8, 600)), -8, 0.05)), 0.002, 0.2)
@shot('latch', 'items', 'Locked', 'A chest that will not open')
def latch():
    for k in range(3): yield fade(mix(*[(even(clank(['340534', '33913', '51441'][(k + j) % 3], 0.9 - 0.06 * j, 0.05)), -4 - j * 2, 0.01 + j * (0.1 + 0.012 * k)) for j in range(3)], (even(thud(k, 1.05, 1300)), 0, 0), (even(thud(k + 1, 1.0, 1100)), -4, 0.1 + 0.012 * k)), 0.001, 0.08)
@shot('write', 'items', 'Pencil on paper', 'Something is noted on the map')
def write():
    for k, (i, a, b) in enumerate([('365891', 2.85, 3.5), ('365891', 4.2, 4.9), ('365891', 5.1, 5.85)]): yield fade(lp(hp(calm(cut(i, a, b), 10), 350), 5600), 0.01, 0.1)
