"""Reproduce the #933 longitude and transit audit on hash-checked reference files."""
import argparse
import json
from pathlib import Path
import subprocess

import numpy as np
import swisseph as swe
from skyfield.api import load, load_file
from skyfield.framelib import ecliptic_frame
from reference import BODIES, SPK, TARGETS, HASHES, difference, init_swiss, samples, swiss, verify

HERE = Path(__file__).resolve().parent
DAY = 86400000
DIVISIONS = dict(Nakshatra=27, Pada=108, Yoga=27, Tithi=30, Karana=60)
TS = load.timescale(builtin=True)


def clock(jd):
    t = TS.tt_jd(jd)
    utc = t.utc_datetime()
    # A Date has millisecond resolution. Derive TT-UTC from the installed leap table.
    return round(utc.timestamp() * 1000), 32.184 + float(t._leap_seconds())


def ayan(jd, flags=0):
    actual, value = swe.get_ayanamsa_ex(jd, swe.FLG_SWIEPH | flags)
    if not (actual & swe.FLG_SWIEPH):
        raise ValueError('Missing Swiss ayanamsa model')
    return value


def angle(kind, tropical, sidereal):
    if kind in ('Nakshatra', 'Pada'):
        return sidereal('Moon')
    if kind == 'Yoga':
        return (sidereal('Moon') + sidereal('Sun')) % 360
    if kind in ('Karana', 'Tithi'):
        return (tropical('Moon') - tropical('Sun')) % 360
    return sidereal(kind)


def swiss_angle(kind, jd):
    return angle(kind, lambda b: swiss(b, jd)[0], lambda b: swiss(b, jd, swe.FLG_SIDEREAL)[0])


def bisect(lo, hi, fn, direction):
    # Arrays and scalars share the same bracket contract. 24 iterations over
    # the longest bracket (two days) narrow the search to about 0.011 seconds.
    for _ in range(24):
        mid = (lo + hi) / 2
        crossed = direction * fn(mid) >= 0
        lo, hi = np.where(crossed, lo, mid), np.where(crossed, mid, hi)
    return (lo + hi) / 2


def scalar_root(lo, hi, residual, direction):
    for _ in range(24):
        mid = (lo + hi) / 2
        if direction * residual(mid) >= 0:
            hi = mid
        else:
            lo = mid
    return (lo + hi) / 2


def scan_grid(kind, station_evidence=None):
    start, end = swe.julday(2026, 1, 1, 0), swe.julday(2041, 1, 1, 0)
    step = 0.25 if kind in DIVISIONS else 1
    grid = list(np.arange(start, end + step / 2, step))
    if kind in TARGETS and kind not in ('Sun', 'Moon'):
        # A station can cross a boundary twice between successive daily samples.
        def speed(jd):
            return swiss(kind, jd, swe.FLG_SIDEREAL | swe.FLG_SPEED)[3]
        speeds = [speed(t) for t in grid]
        stations = []
        for lo, hi, before, after in zip(grid, grid[1:], speeds, speeds[1:]):
            if before * after < 0:
                direction = 1 if after > 0 else -1
                station = scalar_root(lo, hi, speed, direction)
                stations.append(station)
                if station_evidence is not None:
                    station_ms, _ = clock(station)
                    station_evidence.append(dict(kind=kind, direction=direction, ms=station_ms))
        grid = sorted(grid + stations)
    return grid


def enumerate_events(station_evidence=None):
    events = []
    for kind in [*TARGETS, *DIVISIONS]:
        width = 360 / DIVISIONS.get(kind, 12)
        grid = scan_grid(kind, station_evidence)
        previous = swiss_angle(kind, grid[0])
        for start, day in zip(grid, grid[1:]):
            step = day - start
            current = swiss_angle(kind, day)
            travel = float(difference(current, previous))
            low, high = sorted([previous, previous + travel])
            for index in range(int(np.floor(low / width)) + 1, int(np.floor(high / width)) + 1):
                target = index * width % 360
                direction = 1 if travel > 0 else -1
                error = lambda t: difference(swiss_angle(kind, float(t)), target)
                root = scalar_root(start, day, error, direction)
                # Extend both sides for comparisons when models disagree across a scan endpoint.
                radius = min(step, width / max(abs(travel) / step, 1e-10) / 3)
                lo, offset = clock(root - radius)
                hi, end_offset = clock(root + radius)
                if offset != end_offset:
                    raise ValueError('Leap-second crossing needs a split bracket')
                events.append(dict(kind=kind, target=target, direction=direction, jd=root,
                                   lo=lo, hi=hi, offset=offset, radius=radius))
            previous = current
    return events


def jpl_lon(eph, body, jd):
    t = TS.tt_jd(jd)
    return eph['earth'].at(t).observe(eph[SPK[body]]).apparent().frame_latlon(ecliptic_frame)[1].degrees


def jpl_angle(eph, kind, days):
    def trop(body):
        return jpl_lon(eph, body, days)
    if kind in ('Tithi', 'Karana'):
        return angle(kind, trop, None)
    a = np.array([ayan(float(d)) for d in days])
    return angle(kind, trop, lambda b: (trop(b) - a) % 360)


def group_crossings(eph, events, observed):
    result = {}
    for kind in [*TARGETS, *DIVISIONS]:
        indices = [i for i, e in enumerate(events) if e['kind'] == kind]
        if not indices:
            result[kind] = {'discovered': 0}
            continue
        group = [events[i] for i in indices]
        jd, radius, target, direction = (np.array([e[k] for e in group]) for k in ('jd', 'radius', 'target', 'direction'))
        lo, hi = jd - radius, jd + radius
        valid = np.zeros(len(jd), dtype=bool)
        jpl_roots = np.empty_like(jd)
        for first in range(0, len(jd), 1024):
            sl = slice(first, first + 1024)
            def residual(t):
                return difference(jpl_angle(eph, kind, t), target[sl])
            valid[sl] = (direction[sl] * residual(lo[sl]) <= 0) & (direction[sl] * residual(hi[sl]) >= 0)
            jpl_roots[sl] = bisect(lo[sl], hi[sl], residual, direction[sl])
        core_ms = np.array([observed[i] if observed[i] is not None else np.nan for i in indices])
        matched = np.isfinite(core_ms)
        ref_ms = np.array([clock(x)[0] for x in jd])
        core_delta = (core_ms - ref_ms) / 1000
        pair = valid & matched
        result[kind] = dict(discovered=len(indices), unmatchedCore=int(sum(~matched)), unmatchedDE440=int(sum(~valid)))
        if matched.any():
            result[kind]['vsSwissSeconds'] = samples(core_delta[matched], jd[matched])
        if pair.any():
            result[kind]['vsDE440Seconds'] = samples((core_delta - (jpl_roots - jd) * 86400)[pair], jd[pair])
    return result


def main(folder, kernel, output):
    init_swiss(folder)
    eph = load_file(str(verify(kernel)))
    horizons = json.loads((HERE / 'horizons.json').read_text())
    grid = np.arange(swe.julday(2026, 1, 1, 0), swe.julday(2041, 1, 1, 0))
    jds = sorted(set(grid) | {row[0] for batches in horizons.values() for batch in batches for row in batch['rows']})
    reference_stations = []
    events = enumerate_events(reference_stations)
    # Same time interval as the reference enumerator, but no reference-led
    # targets or bracket times are passed to the independent scanner.
    start_ms, offset = clock(float(grid[0]))
    end_ms, end_offset = clock(swe.julday(2041, 1, 1, 0))
    if offset != end_offset:
        raise ValueError('Forward discovery requires a fixed TT-UTC interval')
    payload = dict(epochs=[clock(x) for x in jds], events=events, bodies=list(BODIES),
                   discoveryRange=dict(start=start_ms, end=end_ms, offset=offset),
                   referenceStations=reference_stations)
    data = json.loads(subprocess.run(['node', HERE / 'measure.mjs'], input=json.dumps(payload),
                                     text=True, capture_output=True, check=True).stdout)
    rows = data['positions']
    refs = np.array([ayan(jd) for jd in jds])
    means = np.array([ayan(jd, swe.FLG_NONUT) for jd in jds])
    def field(name):
        return np.array([r[name] for r in rows])
    def arc(actual, ref):
        return samples(difference(actual, ref) * 3600, jds)
    report = dict(ephemerisHashes=HASHES, swissVersion=swe.version, grid='daily 00:00 TT, 2026-01-01 through 2040-12-31',
                  dailyEpochs=len(grid), time={}, ayanamsa={}, bodies={})
    report['time']['legacyTTminusInputTTSeconds'] = samples(field('legacyTTminusUTC') - np.array([x[1] for x in payload['epochs']]), jds)
    report['ayanamsa'] = dict(meanVsSwissMean=arc(field('mean'), means), correctedVsSwissTrue=arc(field('aya'), refs),
                              legacyVsSwissTrue=arc(field('legacyAyanamsa'), refs))
    for b, body in enumerate(BODIES):
        trop, sid, legacy = np.array([r['bodies'][b] for r in rows], dtype=float).T
        ref = np.array([swiss(body, jd)[0] for jd in jds])
        sidref = np.array([swiss(body, jd, swe.FLG_SIDEREAL)[0] for jd in jds])
        def sectors(values, n):
            return np.floor((values % 360) * n / 360)
        metrics = dict(vsSwiss=arc(trop, ref), siderealVsSwiss=arc(sid, sidref),
                       differentNakshatra=int(sum(sectors(sid, 27) != sectors(sidref, 27))),
                       differentQuarter=int(sum(sectors(sid, 108) != sectors(sidref, 108))))
        if body != 'TrueRahu':
            metrics['legacySiderealVsSwiss'] = arc(legacy - field('legacyAyanamsa'), sidref)
        if body in TARGETS:
            jpl = jpl_lon(eph, body, np.array(jds))
            metrics['vsDE440'] = arc(trop, jpl)
            metrics['legacyVsDE440'] = arc(legacy, jpl)
            metrics['DE440vsSwiss'] = arc(jpl, ref)
            if body in ('Sun', 'Moon'):
                metrics['dailyCardVsDE440'] = arc([r['daily'][b] for r in rows], jpl)
            hrs = [row for batch in horizons[body] for row in batch['rows']]
            days = [x[0] for x in hrs]
            idx = np.searchsorted(jds, days)
            metrics['vsHorizons'] = samples(difference(trop[idx], [x[1] for x in hrs]) * 3600, days)
        report['bodies'][body] = metrics
    report['events'] = group_crossings(eph, events, data['crossings'])
    output.write_text(json.dumps(report, indent=2, allow_nan=False) + '\n')
    print(f'{len(grid)} daily epochs; {len(events)} reference crossings; {output}')
    # Keep the original measured.json schema stable. This is a separate,
    # model-only discovery witness, not a new physical accuracy claim.
    forward_output = output.with_name(output.stem + '-forward-discovery.json')
    forward_output.write_text(json.dumps(data['forwardDiscovery'], indent=2, allow_nan=False) + '\n')
    print('Independent forward discovery:', json.dumps(data['forwardDiscovery']))
    retrograde_output = output.with_name(output.stem + '-retrograde-discovery.json')
    retrograde_output.write_text(json.dumps(data['retrogradeDiscovery'], indent=2, allow_nan=False) + '\n')
    print('Independent retrograde discovery:', json.dumps(data['retrogradeDiscovery']))


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('swiss_folder')
    parser.add_argument('kernel')
    parser.add_argument('output', type=Path)
    args = parser.parse_args()
    main(args.swiss_folder, args.kernel, args.output)
