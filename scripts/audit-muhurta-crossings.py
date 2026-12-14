"""Compare the model's discovered crossings with nearby Swiss roots at Pithoragarh."""
import json
import sys
import math
import functools
from pathlib import Path
import swisseph as swe

sweep, directory = sys.argv[1:]
data = json.loads(Path(sweep).read_text())
if data["days"] != 5479:
    raise ValueError("Incomplete integration run")
swe.set_ephe_path(str(Path(directory).resolve()))
swe.set_sid_mode(swe.SIDM_LAHIRI)
bodies = dict(Sun=swe.SUN, Moon=swe.MOON, Mars=swe.MARS, Venus=swe.VENUS,
              Mercury=swe.MERCURY, Saturn=swe.SATURN, Jupiter=swe.JUPITER,
              MeanRahu=swe.MEAN_NODE)
flags = swe.FLG_SIDEREAL | swe.FLG_SWIEPH | swe.FLG_SPEED

@functools.lru_cache(maxsize=4096)
def planet(name, jd):
    values, used = swe.calc(jd, bodies[name], flags)
    if not used & swe.FLG_SWIEPH or used & swe.FLG_MOSEPH:
        raise RuntimeError("Swiss file data required")
    return values[0], values[3]

def position(name, ms):
    ut = 2440587.5+ms/86400000
    tt = ut+69.184/86400
    if name == "lagna":
        return swe.houses_ex(ut,29.5828,80.2182,b'W',swe.FLG_SIDEREAL)[1][0], None
    if name in ("yoga","karana"):
        m, dm = planet("Moon",tt)
        s, ds = planet("Sun",tt)
        sign = 1 if name == "yoga" else -1
        return (m+sign*s)%360, dm+sign*ds
    return planet(name,tt)

def crossing(key, ms, target, direction):
    def f(x):
        angle, speed = position(key,x)
        return ((angle-target+180)%360-180)*direction, speed
    # Short local search. Do not pair a different return or wrap discontinuity.
    x = ms
    limit = 120000 if key == "lagna" else 86400000
    for _ in range(8):
        error, speed = f(x)
        if speed is None:
            speed = (f(x+1000)[0]-f(x-1000)[0])*43200
        else:
            speed *= direction
        if speed<=0 or not math.isfinite(error):
            return None
        offset = 86400000*error/speed
        if abs(offset)<1 and f(x-5)[0] <= 0 <= f(x+5)[0]:
            return x
        x -= offset
        if abs(x-ms)>limit:
            break
    return None

stats = {}
for key, ms, a, b in data.pop("periods"):
    if key == "MeanKetu":
        continue  # antipodal to Rahu
    n = dict(lagna=12, karana=60, yoga=27).get(key,108)
    if key == "lagna":
        a,b = a-1,b-1
    direction = 1 if (b-a)%n==1 else -1
    if (a+direction)%n!=b:
        raise ValueError("Skipped sector")
    sector = b if direction==1 else a
    root = crossing(key,ms,sector*360/n,direction)
    names = [key]
    if n==108 and sector%9==0:
        names.append(key+"Sign")
    if key=="Moon" and sector%4==0:
        names.append("nakshatra")
    if key=="karana" and sector%2==0:
        names.append("tithi")
    for name in names:
        row = stats.setdefault(name,dict(errors=[],unmatched=[],worstMs=None))
        if root is None:
            row["unmatched"].append(ms)
        else:
            row["errors"].append((abs(root-ms)/1000,ms))
for row in stats.values():
    err = sorted(row.pop("errors"))
    row.update(matched=len(err),maxSeconds=round(err[-1][0],3),worstMs=err[-1][1],
               p95Seconds=round(err[math.ceil(.95*len(err))-1][0],3))
print(json.dumps(dict(integration=data,swissVersion=swe.version,results=stats),indent=2))
if data["unknown"] or any(row["unmatched"] for row in stats.values()):
    raise RuntimeError("Incomplete transition audit")
if data["model"]=="NAIF-DE440s":
    expected_counts = {"tithi":5566, "karana":11132, "nakshatra":5414, "yoga":5819, "lagna":65928}
    if any(stats[k]["matched"]!=v or stats[k]["maxSeconds"]>1 for k,v in expected_counts.items()):
        raise RuntimeError("Investigate principal transition changes")
    if any(v["maxSeconds"]>300 for v in stats.values()):
        raise RuntimeError("Investigate slow planet timing drift")
