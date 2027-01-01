"""Offline reference calculations; input is Julian Day TT."""
import hashlib
from pathlib import Path
import swisseph as swe
import numpy as np

BODIES = dict(Sun=0, Moon=1, Mercury=2, Venus=3, Mars=4, Jupiter=5, Saturn=6,
              Uranus=7, Neptune=8, Pluto=9, MeanRahu=10, TrueRahu=11)
TARGETS = dict(Sun=10, Moon=301, Mercury=199, Venus=299, Mars=499,
               Jupiter=599, Saturn=699, Uranus=799, Neptune=899, Pluto=999)
SPK = dict(Sun=10, Moon=301, Mercury=199, Venus=299, Mars=4, Jupiter=5,
           Saturn=6, Uranus=7, Neptune=8, Pluto=9)
HASHES = {
    'sepl_18.se1': '9f057b316b1890a7f9340d0bf92db96edbab4939dbcc54762b62f6a70a059eb0',
    'semo_18.se1': '1ca07bd67c24374d77226180c20a4f9996cba013697894810518e7eb582ca4f7',
    'de440s.bsp': 'c1c7feeab882263fc493a9d5a5b2ddd71b54826cdf65d8d17a76126b260a49f2',
}


def verify(path):
    path = Path(path)
    if hashlib.sha256(path.read_bytes()).hexdigest() != HASHES[path.name]:
        raise ValueError(f'Wrong reference file: {path}')
    return path


def init_swiss(folder):
    for filename in ('sepl_18.se1', 'semo_18.se1'):
        verify(Path(folder) / filename)
    swe.set_ephe_path(str(Path(folder).resolve()))
    swe.set_sid_mode(swe.SIDM_LAHIRI)


def swiss(body, jd, flags=0):
    coords, actual = swe.calc(jd, BODIES[body], swe.FLG_SWIEPH | flags)
    if actual & (swe.FLG_SWIEPH | swe.FLG_JPLEPH | swe.FLG_MOSEPH) != swe.FLG_SWIEPH:
        raise RuntimeError(f'Swiss ephemeris unavailable for {body} at {jd}: {actual}')
    return coords


def difference(a, b=0):
    return (np.asarray(a) - b + 180) % 360 - 180


def samples(values, jd):
    values = np.asarray(values)
    if len(values) == 0 or len(values) != len(jd) or not np.all(np.isfinite(values)):
        raise ValueError('Empty, mismatched or non-finite comparison')
    worst = np.argmax(np.abs(values))
    year, month, day, hour = swe.revjul(float(jd[worst]))
    return dict(worstDateTT=f"{year:04}-{month:02}-{day:02}", n=len(values), medianAbs=float(np.median(np.abs(values))),
                p95Abs=float(np.percentile(np.abs(values), 95)), maxAbs=float(abs(values[worst])),
                minSigned=float(values.min()), maxSigned=float(values.max()),
                signedAtWorst=float(values[worst]), worstJdTT=float(jd[worst]))
