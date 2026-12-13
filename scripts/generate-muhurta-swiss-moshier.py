"""Reproduce independent reference; pip install pyswisseph==2.10.3.2.
Uses Moshier (not JPL or Swiss ephemeris files), Lahiri, modeled UT.
Reference seconds rounded from UTC day start; lagna index zero-based.
"""
import datetime as dt
import json
import swisseph as swe

swe.set_sid_mode(swe.SIDM_LAHIRI)
FLAGS = swe.FLG_MOSEPH | swe.FLG_SIDEREAL
CITIES = [(29.5828,80.2182),(28.6139,77.209),(19.076,72.8777)]
def crossings(start, fn, divisions):
    def index(t):
        return int((fn(t) % 360) * divisions / 360)
    end = start + 1
    a, old, result = start, index(start), []
    while a < end:
        b = min(end, a + 1/96)
        new = index(b)
        if new != old:
            if new != (old + 1) % divisions:
                raise ValueError("Unexpected transition")
            lo, hi = a, b
            for _ in range(40):
                mid = (lo + hi) / 2
                if index(mid) == old:
                    lo = mid
                else:
                    hi = mid
            result.append([round((hi-start)*86400),new])
            old = new
        a = b
    return result

def lon(t, body):
    values, flags = swe.calc_ut(t, body, FLAGS)
    if not flags & swe.FLG_MOSEPH:
        raise RuntimeError("Unexpected ephemeris")
    return values[0]

def main():
    out=[]
    for date in ["2026-12-14","2033-07-01","2040-12-30"]:
        day=dt.date.fromisoformat(date)
        jd=swe.julday(day.year,day.month,day.day,0)
        out.append(dict(date=date,
          tithis=crossings(jd,lambda t:lon(t,swe.MOON)-lon(t,swe.SUN),30),
          nakshatras=crossings(jd,lambda t:lon(t,swe.MOON),27),
          lagnas=[crossings(jd,lambda t:swe.houses_ex(t,lat,lng,b"P",swe.FLG_SIDEREAL)[1][0],12) for lat,lng in CITIES]))
    print(json.dumps(out,indent=2))
if __name__ == "__main__":
    main()
