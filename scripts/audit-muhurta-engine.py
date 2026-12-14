"""Independent, offline 2026–2040 grid. Usage: samples.json ephe-dir de440s.bsp"""
from pathlib import Path
import hashlib
import json
import sys

import numpy as np
import swisseph as swe
from skyfield.api import load, load_file
from skyfield.framelib import ecliptic_frame

samples, directory, kernel = map(Path, sys.argv[1:])
for path, digest in [
    (kernel, "c1c7feeab882263fc493a9d5a5b2ddd71b54826cdf65d8d17a76126b260a49f2"),
    (directory/"semo_18.se1", "1ca07bd67c24374d77226180c20a4f9996cba013697894810518e7eb582ca4f7"),
    (directory/"sepl_18.se1", "9f057b316b1890a7f9340d0bf92db96edbab4939dbcc54762b62f6a70a059eb0")
]:
    if hashlib.sha256(path.read_bytes()).hexdigest() != digest:
        raise ValueError(f"Check reference file {path}")

data = json.loads(samples.read_text())
rows = data["out"]
if [r["ms"] for r in rows] != list(range(1767225600000, 2240611200000, 86400000)):
    raise ValueError("Incomplete UTC day grid")
swe.set_ephe_path(str(directory.resolve()))
swe.set_sid_mode(swe.SIDM_LAHIRI)
flags = swe.FLG_SWIEPH | swe.FLG_SIDEREAL
planets = dict(Sun=(0,10), Moon=(1,301), Mercury=(2,199), Venus=(3,299),
               Mars=(4,4), Jupiter=(5,5), Saturn=(6,6))
objects = {k: v[0] for k,v in planets.items()}
objects.update(MeanRahu=swe.MEAN_NODE, TrueRahu=swe.TRUE_NODE)
expected = []
asc = []
for r in rows:
    ref = {}
    for name, target in objects.items():
        coord, actual = swe.calc(2451545 + r["tt"], target, flags)
        if not actual & swe.FLG_SWIEPH or actual & swe.FLG_MOSEPH:
            raise RuntimeError("Swiss reference unavailable, refusing fallback")
        ref[name] = coord[0]
        if name.endswith("Rahu"):
            ref[name[:-4]+"Ketu"] = (coord[0]+180) % 360
    expected.append(ref)
    asc.append([swe.houses_ex(2440587.5+r["ms"]/86400000, s["latitude"], s["longitude"],
                              b'W', swe.FLG_SIDEREAL)[1][0] for s in data["sites"]])

def compare(a, b):
    delta = np.abs((np.asarray(a)-b+180)%360-180)*3600
    if not np.isfinite(delta).all():
        raise ValueError("Non-finite reference error")
    return dict(maxArcsec=round(float(delta.max()), 4),
                p95Arcsec=round(float(np.percentile(delta,95)), 4),
                worstUTCms=rows[int(np.argmax(delta))]["ms"],
                signDifferences=int(np.sum(np.floor(np.array(a)/30)!=np.floor(np.array(b)/30))),
                padaDifferences=int(np.sum(np.floor(np.array(a)*.3)!=np.floor(np.array(b)*.3))))

def series(name):
    return np.array([r["longitudes"][name] for r in rows])

swiss = {name: compare(series(name), [r[name] for r in expected]) for name in expected[0]}
lagna = [compare([r["lagnas"][i] for r in rows], site) for i,site in enumerate(np.array(asc).T)]
sun, moon = [np.array([r[k] for r in expected]) for k in ("Sun","Moon")]
phase = (moon-sun)%360
limbs = np.array([phase//12, np.floor(moon*27/360), np.floor(moon*.3)%4,
                  np.floor(((moon+sun)%360)*27/360), phase//6]).T+1
diffs = np.sum(limbs!=[r["limbs"] for r in rows],axis=0).tolist()

# Compare tropical longitudes directly, with no Swiss or production ayanamsa
# applied to the JPL side. Mars and the giants use system barycentres.
eph = load_file(str(kernel))
times = load.timescale(builtin=True).tt_jd(2451545.,np.array([r["tt"] for r in rows]))
observer = eph[399].at(times)
jpl = {}
for name, (_, naif) in planets.items():
    lon = observer.observe(eph[naif]).apparent().frame_latlon(ecliptic_frame)[1].degrees
    result = compare((series(name)+[r["aya"] for r in rows])%360, lon)
    jpl[name] = {k:v for k,v in result.items() if not k.endswith("Differences")}
eph.close()
mismatches = []
for r, ref, angles in zip(rows, expected, limbs):
    differences = [k for k,v in ref.items() if int(r["longitudes"][k]*.3) != int(v*.3)]
    if differences or list(angles) != r["limbs"]:
        mismatches.append(dict(ms=r["ms"], pada=differences,
                               sign=[k for k in differences if int(ref[k]//30)!=int(r["longitudes"][k]//30)],
                               limbs=[i for i,v in enumerate(angles) if v!=r["limbs"][i]]))
print(json.dumps(dict(model=data["model"],mismatches=mismatches,epochs=len(rows),swissVersion=swe.version,swissLahiri=swiss,
                      lagna=lagna,limbDifferences=diffs,jplDE440sTropical=jpl),indent=2))

# Regression limits on this fixed grid, not claimed bounds between samples.
if data["model"] == "NAIF-DE440s":
    if (mismatches or any(v["maxArcsec"] > 2 for v in swiss.values())
            or any(v["maxArcsec"] > 0.5 for v in jpl.values())):
        raise RuntimeError("Investigate DE440s reference drift")
if (any(v["maxArcsec"] > 25 for v in [*swiss.values(), *jpl.values()])
        or any(v["maxArcsec"] > 1 for v in lagna)
        or sum(v["signDifferences"] for v in swiss.values()) > 2
        or sum(v["padaDifferences"] for v in swiss.values()) > 9
        or any(v > cap for v,cap in zip(diffs,[1,0,0,0,1]))):
    raise RuntimeError("Investigate reference drift")
