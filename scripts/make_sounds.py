"""Synthesises every sound from scratch, so the game ships no third-party audio. Run: python3 scripts/make_sounds.py"""
import math, os, random, struct, wave
R = 22050
OUT = os.path.join(os.path.dirname(__file__), '..', 'assets', 'sounds')
random.seed(4)

def write(name, data):
    peak = max(1e-6, max(abs(x) for x in data))
    with wave.open(os.path.join(OUT, name + '.wav'), 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(R)
        w.writeframes(b''.join(struct.pack('<h', int(x / peak * 29000)) for x in data))

def tone(freq, secs, shape='tri', decay=6.0, attack=0.004, to=None):
    out, phase = [], 0.0
    n = int(R * secs)
    for i in range(n):
        t = i / R
        f = freq if to is None else freq * (to / freq) ** (i / n)
        phase += f / R
        p = phase % 1
        v = {'sin': math.sin(2 * math.pi * p), 'tri': 4 * abs(p - .5) - 1, 'sq': .5 if p < .5 else -.5}[shape]
        out.append(v * min(1, t / attack) * math.exp(-decay * t) * min(1, (n - i) / 80))
    return out

def noise(secs, decay, smooth):
    out, last = [], 0
    for i in range(int(R * secs)):
        last += (random.uniform(-1, 1) - last) * smooth
        out.append(last * math.exp(-decay * i / R))
    return out

def mix(*parts):
    n = max(int(at * R) + len(d) for at, d, _ in parts)
    out = [0.0] * n
    for at, d, g in parts:
        k = int(at * R)
        for i, x in enumerate(d): out[k + i] += x * g
    return out

write('tap', tone(520, .07, 'sin', 40, to=380))
# Add this game's own effects and compose its own music.wav loop (own tempo, key and instruments; tails wrap to the start).
# See /home/claude/gap-jump/scripts/make_sounds.py for a worked example of a loop.
write('music', tone(220, .5, 'sin', 4))
