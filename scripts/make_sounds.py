"""Synthesises every sound from scratch, so the game ships no third-party audio. Needs numpy. Run: python3 scripts/make_sounds.py"""
import os, wave
import numpy as np
R = 22050
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'sounds')
rng = np.random.default_rng(4)

def write(name, data, level=0.88):
    data = np.asarray(data) / max(1e-6, np.abs(data).max()) * level
    with wave.open(os.path.join(OUT, name + '.wav'), 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(R); w.writeframes((data * 32767).astype('<i2').tobytes())

def env(n, attack, decay):
    t = np.arange(n) / R
    return np.minimum(1, t / attack) * np.exp(-decay * t) * np.minimum(1, (n - np.arange(n)) / 100)
def tone(freq, secs, decay=6.0, attack=0.004, to=None, parts=((1, 1),)):
    """Sine partials as (ratio, gain); glides from freq to `to`."""
    n = int(R * secs)
    f = freq * ((to or freq) / freq) ** (np.arange(n) / n)
    ph = np.cumsum(f) / R * 2 * np.pi
    return sum(g * np.sin(ph * k) for k, g in parts) * env(n, attack, decay)
def air(secs, decay, smooth, attack=0.004):
    n = int(R * secs); x = rng.uniform(-1, 1, n)
    k = max(1, int(smooth)); x = np.convolve(x, np.ones(k) / k, 'same')
    return x * env(n, attack, decay)
def mix(*parts):
    out = np.zeros(max(int(at * R) + len(d) for at, d, _ in parts))
    for at, d, g in parts: k = int(at * R); out[k:k + len(d)] += d * g
    return out
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
GLASS = ((1, 1), (2.76, .35), (5.4, .12))     # struck glass
KALIMBA = ((1, 1), (3.0, .18), (6.2, .08))    # plucked tine
WOOD = ((1, 1), (2.4, .4))

write('tap', tone(hz(76), .09, 38, parts=WOOD), .6)
write('up', mix((0, tone(300, .17, 12, to=640, parts=KALIMBA), 1), (0, air(.16, 18, 5, .03), .25)))
write('down', mix((0, tone(560, .17, 12, to=270, parts=KALIMBA), 1), (0, air(.16, 18, 9, .03), .25)))
write('dew', mix((0, tone(hz(84), .4, 11, parts=GLASS), 1), (.045, tone(hz(91), .35, 13, parts=GLASS), .5)))
write('water', mix(*[(i * .035, tone(900 + 500 * ((i * 7) % 5) / 5, .07, 45, to=1700), .5) for i in range(6)], (0, air(.24, 12, 3, .02), .5), (.02, tone(hz(65), .3, 11, parts=KALIMBA), .8)))
write('bloom', mix(*[(i * .055, tone(hz(m), .7, 6, parts=GLASS), .7) for i, m in enumerate((77, 81, 84, 89))]))
write('clean', mix(*[(i * .06, tone(hz(m), .8, 5, parts=KALIMBA), .7) for i, m in enumerate((72, 77, 79, 84, 88))]))
write('planet', mix(*[(t, tone(hz(m), 1.3, 3.2, parts=GLASS), .6) for t, m in ((0, 65), (0, 72), (.14, 77), (.28, 81), (.42, 84), (.6, 89), (.6, 93), (.62, 96))]))
write('bump', mix((0, tone(190, .28, 13, to=90, parts=WOOD), 1), (.03, air(.35, 11, 4), .6), (.1, tone(420, .1, 26, to=260), .3)))
write('pop', mix((0, tone(500, .08, 30, to=1500), 1), (.02, air(.12, 30, 2), .4)))
write('power', mix(*[(i * .05, tone(hz(m), .5, 7, parts=GLASS), .6) for i, m in enumerate((79, 84, 86, 91))], (0, air(.5, 5, 7, .2), .35)))
write('dry', mix((0, tone(hz(60), .12, 24, parts=WOOD), 1), (.13, tone(hz(55), .16, 20, parts=WOOD), 1)))
write('rest', mix(*[(i * .2, tone(hz(m), .9, 4, parts=KALIMBA), .8) for i, m in enumerate((77, 72, 69, 65))]))
write('count', tone(hz(77), .16, 18, parts=KALIMBA))
write('close', mix((0, air(.25, 11, 4, .06), .8), (.05, tone(hz(88), .25, 14, parts=GLASS), .5)))

# "Slow Orbit": 32 bars of 3/4 at 102 bpm in F lydian. A turning waltz for kalimba, glass bells, breathy pads and a
# soft bass. Two 8-bar strains and a quieter middle; every tail wraps round to the start, so the loop has no seam.
beat = 60 / 102
BARS = 32
total = int(R * beat * 3 * BARS)
music = np.zeros(total)
def add(at, d, g):
    idx = (int(at * beat * R) + np.arange(len(d))) % total
    music[idx] += d * g
def pad(m, secs):
    n = int(R * secs); t = np.arange(n) / R
    e = np.minimum(1, t / .9) * np.minimum(1, (secs - t) / 1.1)
    return (np.sin(2 * np.pi * hz(m) * t) + .5 * np.sin(2 * np.pi * hz(m) * 1.004 * t) + .16 * np.sin(4 * np.pi * hz(m) * t)) * e
F_, G_, AM, DM, C_, EM = (41, (60, 65, 69)), (43, (59, 62, 67)), (45, (60, 64, 69)), (38, (62, 65, 69)), (36, (60, 64, 67)), (40, (59, 64, 67))
PROG = [F_, G_, F_, AM, DM, G_, C_, C_,  F_, G_, EM, AM, DM, G_, F_, F_,  DM, AM, G_, F_, DM, EM, G_, G_,  F_, G_, F_, AM, DM, G_, F_, C_]
A = [[77, 0, 81, 0, 84, 0], [83, 0, 79, 0, 74, 0], [81, 0, 77, 76, 77, 0], [76, 0, 0, 72, 76, 0], [77, 0, 81, 0, 86, 0], [83, 81, 79, 0, 83, 0], [84, 0, 0, 0, 79, 0], [76, 0, 0, 0, 0, 0]]
B = [[84, 0, 81, 0, 77, 79], [83, 0, 0, 79, 83, 0], [79, 0, 76, 0, 71, 76], [81, 0, 0, 0, 76, 0], [77, 79, 81, 0, 77, 0], [79, 0, 83, 0, 86, 0], [84, 0, 0, 81, 77, 0], [77, 0, 0, 0, 0, 0]]
M = [[0, 0, 74, 0, 77, 0], [0, 0, 72, 0, 76, 0], [0, 0, 71, 0, 74, 0], [0, 0, 69, 0, 72, 0], [0, 0, 77, 0, 81, 0], [0, 0, 79, 0, 76, 0], [79, 0, 83, 0, 86, 0], [91, 0, 0, 0, 0, 0]]
TUNE = A + B + M + A[:6] + [[84, 0, 89, 0, 88, 0], [84, 0, 0, 0, 0, 0]]
for bar, ((root, chord), line) in enumerate(zip(PROG, TUNE)):
    b = bar * 3
    middle = 16 <= bar < 24
    add(b, tone(hz(root), 1.5, 2.2, .01, parts=((1, 1), (2, .3))), .34)
    if not middle: add(b + 2, tone(hz(root + 12), .5, 6, .01), .12)
    for m in chord: add(b, pad(m, beat * 3 + 1.1), .045)
    for i, m in enumerate(chord[1:]): add(b + 1 + i, tone(hz(m), .5, 7, parts=KALIMBA), .1)
    for i, m in enumerate(line):
        if m: add(b + i * .5, tone(hz(m), 1.2, 4 if middle else 5.5, parts=GLASS if middle else KALIMBA), .17 if middle else .26)
    if bar % 4 == 3: add(b + 2, tone(hz(96), 1.4, 3, parts=GLASS), .05); add(b + 2.5, tone(hz(91), 1.4, 3, parts=GLASS), .05)
    if not middle and bar >= 8:
        for q in (1, 2): add(b + q, air(.07, 50, 2), .035)
write('music', music, .8)
