# Research-only reproduction: pyswisseph 2.10.03 and scipy required.
# Standard horizon, 0 m, IST. No production or reference-date inputs.
import swisseph as s
import math
import datetime as dt
from scipy.optimize import brentq

F = s.FLG_MOSEPH
TZ = 5.5
start = s.julday(2000, 1, 1, 0)
stop = s.julday(2041, 1, 1, 0)

def elong(t):
    return (s.calc_ut(t, s.MOON, F)[0][0] - s.calc_ut(t, s.SUN, F)[0][0]) % 360

def fmt(t):
    y, m, d, h = s.revjul(t + TZ / 24)
    return (dt.datetime(y, m, d) + dt.timedelta(hours=h)).isoformat(timespec="seconds")

def day(t):
    return math.floor(t + TZ / 24 - .5) + .5 - TZ / 24

def rise(t, body, geo):
    r, v = s.rise_trans(t, body, s.CALC_RISE, geo, 0, 15, F)
    return v[0] if r == 0 else None

roots = []
a = start
x = elong(a)
while a < stop:
    b = a + 1
    y = elong(b)
    if x <= 216 < y:
        e = brentq(lambda t: elong(t) - 216, a, b, xtol=1e-9)
        f = brentq(lambda t: elong(t) - 228, e, e + 1.5, xtol=1e-9)
        roots.append((e, f))
    a, x = b, y

for label, geo in [("Delhi", (77.209, 28.6139, 0)), ("Pithoragarh", (80.2182, 29.5828, 0))]:
    counts = {0: 0, 1: 0, 2: 0}
    print(label, "cycles", len(roots))
    for a, b in roots:
        rises = []
        for offset in range(-2, 3):
            d = day(a) + offset
            sr = rise(d, s.SUN, geo)
            nr = rise(d + 1, s.SUN, geo)
            if sr is None or nr is None:
                raise RuntimeError("missing sunrise")
            mr = rise(sr, s.MOON, geo)
            if mr is not None and sr <= mr < nr:
                rises.append((d, mr))
        matches = [(d, mr) for d, mr in rises if a <= mr < b]
        counts[len(matches)] = counts.get(len(matches), 0) + 1
        if len(matches) == 2:
            print("BOTH", fmt(a), fmt(b), [(fmt(d)[:10], fmt(mr)) for d, mr in matches])
        if len(matches) == 0 and 2025 <= int(fmt(a)[:4]) <= 2035:
            print("NEITHER", fmt(a), fmt(b), [(fmt(d)[:10], fmt(mr)) for d, mr in rises if a - 1 < mr < b + 1])
    print(counts)
