"""Refresh the internal Horizons witness, one serial API request at a time."""
import argparse
import csv
import json
import re
import time
from urllib.parse import urlencode
from urllib.request import urlopen

import swisseph as swe
from reference import TARGETS, difference, init_swiss, swiss

URL = 'https://ssd.jpl.nasa.gov/api/horizons.api'


def epochs(body):
    dates = {}
    for year in range(2026, 2041):
        start = swe.julday(year, 1, 1, 0)
        end = swe.julday(year + 1, 1, 1, 0)
        grid = [start + i for i in range(int(end - start))]
        coords = [swiss(body, t, swe.FLG_SPEED) for t in grid]
        sun = [swiss('Sun', t)[0] for t in grid]
        # Daily grid witnesses closest to an event; precise roots are audited separately.
        metrics = {'March-equinox': abs(difference(sun)), 'tropical-wrap': abs(difference([p[0] for p in coords]))}
        if body not in ('Sun', 'Moon'):
            metrics['station'] = [abs(p[3]) for p in coords]
        if body != 'Sun':
            metrics['solar-conjunction'] = abs(difference([p[0] for p in coords], sun))
        for reason, values in metrics.items():
            index = min(range(len(grid)), key=values.__getitem__)
            dates.setdefault(grid[index], []).append(reason + '-nearest-in-year')
        dates.setdefault(grid[-1], []).append('year-end')
    return dates


def fetch(body, dates):
    params = dict(format='json', COMMAND=str(TARGETS[body]), CENTER='500@399', OBJ_DATA='NO',
                  EPHEM_TYPE='OBSERVER', TIME_TYPE='TT', QUANTITIES='31', CSV_FORMAT='YES',
                  CAL_FORMAT='JD', EXTRA_PREC='YES', ANG_FORMAT='DEG', TLIST_TYPE='JD',
                  TLIST=','.join(str(day) for day in dates))
    url = URL + '?' + urlencode({k: v if k == 'format' else "'" + v + "'" for k, v in params.items()})
    for attempt in range(3):
        try:
            with urlopen(url, timeout=60) as response:
                payload = json.load(response)
            break
        except OSError:
            if attempt == 2:
                raise
            time.sleep(2 ** attempt)
    result = payload['result']
    target = re.search(r'^Target body name: (.+)$', result, re.M)
    center = re.search(r'^Center body name: (.+)$', result, re.M)
    if not (target and center and 'Earth (399)' in center[1] and f'({TARGETS[body]})' in target[1] and 'GEOCENTRIC' in result and 'AIRLESS' in result and 'ObsEcLon' in result):
        raise ValueError(result[:2500])
    rows = list(csv.reader(result.split('$$SOE')[1].split('$$EOE')[0].strip().splitlines()))
    if [float(row[0]) for row in rows] != dates:
        raise ValueError('Horizons returned different TT instants')
    return dict(url=url, api=payload['signature'], target=target[1].strip(), center=center[1].strip(),
                rows=[[t, float(row[3])] for t, row in zip(dates, rows)])


if __name__ == '__main__':
    p = argparse.ArgumentParser()
    p.add_argument('swiss_folder')
    p.add_argument('output')
    args = p.parse_args()
    init_swiss(args.swiss_folder)
    results = {}
    for body in TARGETS:
        selected = epochs(body)
        dates = sorted(selected)
        results[body] = [fetch(body, dates[i:i+45]) for i in range(0, len(dates), 45)]
        for batch in results[body]:
            for row in batch['rows']:
                row.append(selected[row[0]])
        print(body, len(dates), flush=True)
    with open(args.output, 'w') as f:
        json.dump(results, f, separators=(',', ':'))
        f.write('\n')
