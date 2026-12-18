"""Independent annual Mahapata release audit; research dependency only.
Python 3.12; pyswisseph==2.10.3.2 scipy.
Run python scripts/audit-mahapata-annual-release.py --verify.
"""
import argparse
import datetime as dt
import math
import json
import sys
from pathlib import Path
from functools import lru_cache
from scipy.optimize import brentq
import swisseph as swe

IST=dt.timezone(dt.timedelta(hours=5,minutes=30))
DAY=86400
AU=149597870.7


@lru_cache(maxsize=260000)
def positions(t):
    jd=t/DAY+2440587.5
    eq=[swe.calc_ut(jd,b,swe.FLG_MOSEPH|swe.FLG_EQUATORIAL) for b in (swe.SUN,swe.MOON)]
    ecl=[swe.calc_ut(jd,b,swe.FLG_MOSEPH) for b in (swe.SUN,swe.MOON)]
    assert all(flags & swe.FLG_MOSEPH for _,flags in eq+ecl)
    a,b=[v[1] for v,_ in eq]
    x,y=[math.cos(math.radians(v[0])) for v,_ in ecl]
    boundary=sum(math.degrees(math.asin(r/(v[2]*AU))) for r,(v,_) in zip((695700,1737.4),eq))
    return a,b,x,y,boundary

def relation(t,kind):
    a,b,*_=positions(t)
    return b-a if kind=="V" else b+a

def roots(fn,lo,hi,step):
    result=[]
    a=lo
    fa=fn(a)
    while a<hi:
        b=min(a+step,hi)
        fb=fn(b)
        if fa==0:
            result.append(a)
        elif fa*fb<0:
            result.append(brentq(fn,a,b,xtol=.03))
        a,fa=b,fb
    if fa==0:
        result.append(hi)
    return result

def scan(step,start,end):
    result=[]
    for kind in ("V","W"):
        for m in roots(lambda t:relation(t,kind),start-7*DAY,end+7*DAY,step):
            a,b,x,y,_=positions(m)
            if not ((a*b>0 and x*y<0) if kind=="V" else (a*b<0 and x*y>0)):
                continue
            contacts=sorted(q for side in (-1,1) for q in roots(
                lambda t:relation(t,kind)-side*positions(t)[4],m-3*DAY,m+3*DAY,900))
            st=max(q for q in contacts if q<m)
            en=min(q for q in contacts if q>m)
            if start<=st<end:
                assert st<m<en
                result.append((kind,st,m,en))
    return sorted(result,key=lambda x:x[1])

def main():
    parser=argparse.ArgumentParser(description="Independent Swiss scan, preserving every middle")
    parser.add_argument("start",type=int)
    parser.add_argument("end",type=int)
    parser.add_argument("--verify",action="store_true")
    args=parser.parse_args()
    assert 2026<=args.start<=args.end<=2050
    st=dt.datetime(args.start,1,1,tzinfo=IST).timestamp()
    en=dt.datetime(args.end+1,1,1,tzinfo=IST).timestamp()
    coarse,fine=scan(1800,st,en),scan(900,st,en)
    assert len(coarse)==len(fine) and fine
    def order(rows):return sorted(rows,key=lambda r:(r[0],r[2]))
    coarse,fine=order(coarse),order(fine)
    max_scan=max(max(abs(i-j) for i,j in zip(x[1:],y[1:])) for x,y in zip(coarse,fine))
    assert max_scan<.1 and all(x[0]==y[0] for x,y in zip(coarse,fine))
    points=sorted(fine,key=lambda r:(r[1],r[0],r[2]))
    windows=[]
    for k,a,m,b in points:
        last=windows[-1] if windows else None
        if last and k==last[0] and abs(a-last[1])<.1 and abs(b-last[3])<.1:
            last[2].append(m)
        else:windows.append([k,a,[m],b])
    rows=[[k,round(a),sorted(round(m) for m in mm),round(b)] for k,a,mm,b in windows]
    if args.verify:
        source=(Path(__file__).resolve().parents[1]/"data/special-punya-kaal/mahapata-2031-2050.mjs").read_text()
        saved=json.loads("["+source.split("mahapataExtendedEpochRows = Object.freeze([",1)[1].split("].map(",1)[0]+"]")
        assert (args.start,args.end)==(2031,2050) and len(saved)==len(rows)==480 and len(points)==483
        for (k,a,m,b),(sk,sa,sm,sb) in zip(rows,saved):
            assert k==sk and len(m)==len(sm)
            assert max(abs(a-sa),abs(b-sb),*(abs(i-j) for i,j in zip(m,sm)))<=1
    print(json.dumps({"swissVersion":swe.version,"start":args.start,"end":args.end,
      "rootCount":len(points),"windowCount":len(windows),"maxScanDeltaSeconds":max_scan,"rows":rows}))
if __name__=="__main__":main()
