"""Independent Lahiri astronomical comparison at all 30 audit midpoints.

This is not a second textual muhurta decision or approval. Both the input
selection and the publication gate are produced by the annual trade audit.
"""
from datetime import datetime, timezone, timedelta
import hashlib
import json
import math
from pathlib import Path
import sys

YEAR_RANGE = list(range(2026, 2041))
EPHE_DIGESTS = {
    "semo_18.se1": "1ca07bd67c24374d77226180c20a4f9996cba013697894810518e7eb582ca4f7",
    "sepl_18.se1": "9f057b316b1890a7f9340d0bf92db96edbab4939dbcc54762b62f6a70a059eb0",
}
# Existing muhurta planning convention (not a historical time prediction).
TT_MINUS_UTC_SECONDS = 69.184
IST = timezone(timedelta(hours=5, minutes=30))
CANONICAL_OBSERVER = {"latitude": 29.5828, "longitude": 80.2182, "elevation": 1650}


def categories(sun, moon, asc):
    for value in (sun, moon, asc):
        if not math.isfinite(value) or not 0 <= value < 360:
            raise ValueError("Invalid reference longitude")
    q = math.floor(asc * 108 / 360)
    return {
        "tithi": math.floor(((moon - sun) % 360) / 12),
        "nakshatra": math.floor(moon * 27 / 360),
        "yoga": math.floor(((moon + sun) % 360) * 27 / 360),
        "lagnaRashi": math.floor(asc / 30) + 1,
        "navamshaRashi": q % 12 + 1,
        "navamshaPart": q % 9 + 1,
    }


def load_samples(path):
    years = [json.loads(line) for line in path.read_text().splitlines() if line.strip()]
    if [a["year"] for a in years] != YEAR_RANGE:
        raise ValueError("Missing or repeated annual data")
    result, seen = [], set()
    for annual in years:
        if annual["coverage"] != "full-year" or annual["publicationApproved"] is not False:
            raise ValueError("Expected complete research-only audit")
        if annual["observer"] != CANONICAL_OBSERVER or annual["nodeModel"] != "Mean":
            raise ValueError("Unexpected observer/node convention")
        samples = annual["independentReviewSamples"]
        if len(samples) != 2:
            raise ValueError("Exactly two qualifying samples required per year")
        for s in samples:
            key = (s["start"], s["end"])
            if key in seen or any(type(s[k]) is not int for k in ("start", "end", "at")):
                raise ValueError("Invalid or repeated sample")
            seen.add(key)
            if s["end"] - s["start"] < 15 * 60000 or s["at"] != s["start"] + (s["end"] - s["start"]) // 2:
                raise ValueError("Expected midpoint of a qualifying continuous window")
            # The audit label is the sunrise-day anchor; the midpoint can
            # occur after civil midnight, before the following local sunrise.
            label = datetime.fromisoformat(s["date"]).date()
            local = datetime.fromtimestamp(s["at"] / 1000, IST).date()
            if label.year != annual["year"] or local not in (label, label + timedelta(days=1)):
                raise ValueError("Unexpected local sunrise-day anchor")
            score = hashlib.sha256(f"panchanga-category-reference-v1|{s['date']}|{s['start']}|{s['end']}".encode()).hexdigest()
            if score != s["score"] or s["publicationApproved"] is not False or s["externalComparison"] != "pending" or s.get("referencePurpose") != "panchanga-category-only":
                raise ValueError("Input not a pending astronomy-only reference sample")
            expected = dict(tithi=s["tithi"], nakshatra=s["nakshatra"], yoga=s["yoga"],
                            lagnaRashi=s["lagna"]["rashi"], navamshaRashi=s["lagna"]["navamshaRashi"],
                            navamshaPart=s["lagna"]["navamshaPart"])
            result.append((s, expected))
    return result


def compare(samples_path, directory):
    import swisseph as swe
    for name, digest in EPHE_DIGESTS.items():
        if hashlib.sha256((directory / name).read_bytes()).hexdigest() != digest:
            raise ValueError(f"Independent Swiss reference file checksum mismatch: {name}")
    samples = load_samples(samples_path)
    swe.set_ephe_path(str(directory.resolve()))
    swe.set_sid_mode(swe.SIDM_LAHIRI)
    flags = swe.FLG_SWIEPH | swe.FLG_SIDEREAL
    result = []
    try:
        for s, expected in samples:
            utc_jd = 2440587.5 + s["at"] / 86400000
            tt_jd = utc_jd + TT_MINUS_UTC_SECONDS / 86400
            ref = []
            for target in (swe.SUN, swe.MOON):
                coord, actual = swe.calc(tt_jd, target, flags)
                if not actual & swe.FLG_SWIEPH or actual & swe.FLG_MOSEPH:
                    raise RuntimeError("Swiss reference unavailable; refusing fallback")
                ref.append(coord[0])
            asc = swe.houses_ex(utc_jd, CANONICAL_OBSERVER["latitude"], CANONICAL_OBSERVER["longitude"],
                                b"W", swe.FLG_SIDEREAL)[1][0]
            actual = categories(*ref, asc)
            mismatches = [k for k, v in expected.items() if v != actual[k]]
            result.append({"date": s["date"], "at": s["at"], "windowStart": s["start"], "windowEnd": s["end"],
                           "expected": expected, "swiss": actual, "mismatches": mismatches,
                           "longitudes": dict(sun=ref[0], moon=ref[1], ascendant=asc),
                           "referencePurpose": s["referencePurpose"], "publicationApproved": False})
    finally:
        swe.close()
    return {
        "coverage": "30 deterministic sunrise-day partition midpoints; Panchanga chart categories only",
        "observedChecks": len(result) * 6,
        "exactMatches": sum(not x["mismatches"] for x in result),
        "mismatches": sum(len(x["mismatches"]) for x in result),
        "ephemeris": "Swiss Ephemeris, pinned data files, Lahiri sidereal, no Moshier fallback",
        "swissVersion": swe.version, "ttMinusUtcSeconds": TT_MINUS_UTC_SECONDS,
        "ut1MinusUtcSeconds": 0, "observer": CANONICAL_OBSERVER,
        "textualScopeReview": "pending", "publicationApproved": False, "rows": result,
    }


if __name__ == "__main__":
    if len(sys.argv) != 3:
        raise SystemExit("usage: audit-trade-sample-ephemeris.py annual.jsonl ephe-dir")
    report = compare(Path(sys.argv[1]), Path(sys.argv[2]))
    print(json.dumps(report, ensure_ascii=False, indent=2))
    if report["exactMatches"] != 30 or report["mismatches"]:
        raise SystemExit("Investigate independent categorical discrepancies; no release")
