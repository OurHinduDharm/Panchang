"""Reproducibility tolerances for different CPUs; independent of physical accuracy."""
import json
import math
import sys
from pathlib import Path


def compare(expected, actual, path=()):
    if isinstance(expected, dict):
        if expected.keys() != actual.keys():
            raise ValueError(f'Different report fields at {path}')
        for key, value in expected.items():
            compare(value, actual[key], (*path, key))
    elif isinstance(expected, float):
        # Event root brackets are refined independently to 11/16 milliseconds.
        is_time = path[0] in ('events', 'time')
        tolerance = 0.06 if is_time else 1e-4
        if path[-1] == 'worstJdTT':
            tolerance = 0.1 / 86400
        if not math.isclose(expected, actual, abs_tol=tolerance, rel_tol=0):
            raise ValueError(f'{path}: expected {expected}, measured {actual}')
    elif expected != actual:
        raise ValueError(f'{path}: expected {expected}, measured {actual}')


if __name__ == '__main__':
    compare(*(json.loads(Path(p).read_text()) for p in sys.argv[1:]))
