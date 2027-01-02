# Geocentric sphuta for Panchang and Kundli

Issue #933. Draft API v1.0.0-draft.1. The package boundary is `core/sphuta-v1.mjs` and its existing relative root-solver dependency. A second repository can import the module at an immutable Panchang commit and supply the pinned providers. No new repository, production data download or stable release is part of this draft. The merged shared core is also consumed by the Muhurta adapter and the click-to-load daily sunrise chart; daily Panchang and calendar calculations retain their existing call paths.

## Contract

```js
import * as astronomy from "astronomy-engine";
import * as panchang from "@ishubhamx/panchangam-js";
import {createSphutaCore} from "./core/sphuta-v1.mjs";

const core = createSphutaCore(astronomy, panchang);
const moment = core.at(utcDate, ttMinusUtcSeconds);
const moon = moment.position("Moon", {speed: true});
const tithiAngle = moment.angle("Tithi");
```

Both hosts use Astronomy Engine 2.1.19 and panchangam-js 3.0.0. The two Panchang provider functions are `getAyanamsa` and `getRahuPosition`. The portable toArcsecondRecord output stores integer arcseconds and exact unrounded sector membership. Raw floating-point output remains available. On the initial Chrome/Node witnesses, the largest native discrepancies were 0.000012 arcseconds for longitude and 0.000260 arcseconds/day for speed, both in the osculating-node calculation. This is cross-runtime arithmetic repeatability, independent of physical accuracy. Each epoch computes its time and ayanamsa once. Each requested physical longitude takes one geocentric vector evaluation. Speed opts into two more evaluations, a symmetric one-hour sidereal derivative in degrees/day. Longitude is normalized to [0°, 360°). Rashi, nakshatra and pada are one-based. A boundary belongs to the incoming sector. Reference dates and error statistics are confined to research.

`angle(kind)` supports a body name for sidereal longitude, the Moon for Nakshatra/Pada, the sidereal Sun–Moon sum for Yoga, and tropical Moon minus Sun for Tithi/Karana. A common ayanamsa cancels in the elongation. `core.crossing({kind,target,lo,hi,offset,direction})` refines one short monotonic UTC-millisecond bracket with a fixed TT–UTC offset and direction +1 or −1. The result is a Unix millisecond timestamp or null for an unmatched bracket. Split a bracket at a station or leap-second discontinuity before calling. The 16 ms numerical bracket width describes the solver alone.

MeanRahu follows the existing Meeus ascending-node polynomial evaluated at TT. Its mean longitude receives nutation before conversion to the common true-of-date frame. TrueRahu is the instantaneous ascending node from r × v of Astronomy Engine's geocentric lunar state rotated into that same ecliptic. MeanKetu and TrueKetu are the respective antipodes. Swiss mean and true nodes are separate comparison columns. Ketu residuals equal the corresponding Rahu residuals by construction. JPL has no physical Rahu/Ketu target.

## Scientific baseline

- Every day at 00:00 TT from 2026-01-01 through 2040-12-31 supplies 5,479 samples per body. Signed angular errors use the shortest arc, core minus reference. The JSON gives median and p95 absolute errors, both signed extrema, maximum absolute error, signed residual and TT epoch at that maximum. Sample maxima do not bound the continuous trajectory. Calendar mismatches count distinct daily nakshatra and global quarter indices.
- JPL DE440s is evaluated with Skyfield 1.53 at the geocentre, light time, aberration and standard gravitational deflection, true ecliptic/equinox of date. The kernel has Mars through Pluto system barycentres and Mercury/Venus centres. For those outer systems the comparison includes the centre/barycentre distinction. Skyfield converts TT to TDB internally. The kernel downloaded directly from NAIF is verified by SHA-256.
- NASA Horizons provides separate geocentric, airless, apparent planet-centre witnesses at TT instants, observer quantity 31. Each batch records its full query URL, provider signature, target and centre solution labels, returned epoch and longitude. Planet centres can have satellite-system solution labels even when other bodies use DE441. The daily grid closest to equinox, zero longitude, station and solar conjunction in each year supplies stress cases; a slow planet need not reach every configuration each year. The year-end date is always included. Horizons has its own Earth orientation, precession and nutation conventions. These witnesses do not set the production model.
- Swiss Ephemeris 2.10.03 uses the two hash-checked Astrodienst .se1 files at source commit e28c26536716e03c4530c93d08996e8d1fbb6a23. Both headers identify DE441 as their dynamical source. The audit calls swe.calc in TT and checks the returned SWIEPH flag on every body; a fallback fails the audit. The three comparisons use separate software paths and share underlying observations and dynamical solutions.
- Tropical vectors follow Astronomy Engine's GeoVector with aberration enabled, then Ecliptic in the true ecliptic of date. Its Moon branch uses GeoMoon directly. The report also measures the present daily SunPosition and EclipticGeoMoon paths, and the general planetary-vector path on its original clock. Distinct apparent-place approximations remain visible in the residuals.
- The sidereal reference uses Swiss SIDM_LAHIRI, with get_ayanamsa_ex for the true-equator offset and NONUT for its mean counterpart. The core adds the engine's nutation in longitude to the library's mean Lahiri polynomial before subtracting it from a true-of-date physical longitude. This keeps the nutation and the independent mean-ayanamsa discrepancy measurable separately. JPL itself supplies no Lahiri ayanamsa. The DE440 transit comparison uses the same Swiss convention to isolate orbital differences.
- UTC is an instant, not a local calendar label. For this modern audit the pinned Skyfield leap table supplies TAI–UTC, TT = TAI + 32.184 s. Future UTC dates are conditional on that table. Independent TT comparisons avoid forecasting Earth rotation. The legacy code equates UTC and UT1 and adds Astronomy Engine's modeled ΔT. Their offset difference is recorded as a separate diagnostic. A caller resolving a future civil timestamp must maintain its leap-second table. Historical dates before 2026 are outside the validation range. Extending to historical UT observations requires a dated ΔT model and its uncertainty.
- Scan intervals cover 2026-01-01 00:00 TT to 2041-01-01 00:00 TT. Swiss establishes each reference target and direction. The lunar components use six-hour steps with unwrapped traversal of every sector in the interval. Ingresses use daily steps split at resolved sidereal planetary stations. The core and DE440 independently refine the corresponding angle in a bracket around each Swiss root. The table counts unmatched brackets explicitly. This is a reference-led transit audit. A complementary independent forward scan now discovers Sun/Moon sign ingresses and all five lunar component transitions from the core's own six-hour samples over the same interval, without using Swiss target angles or seed dates. It checks one-to-one target order, counts and numerical root pairing against the reference-led core roots; the 40 ms pairing tolerance is a numerical repeatability guard for two short bisections, not physical precision. This scan assumes the selected angles are physically forward-moving on the interval and rejects non-positive/ambiguous sample travel. It does not prove absence of arbitrary sub-grid reversals. A separate independent bidirectional scan for Mercury through Pluto samples the core's one-hour central-difference sidereal speeds every six hours (plus a guard sample at each range edge), resolves changes of direction to a one-second bracket, and refines the local turning point directly from the longitude. The latter avoids treating the central-difference speed zero as the exact angular extremum. Ingress brackets are split at these independently identified turning points and traverse both direct and retrograde 30° edges, with exact tangent, start/end, and circular wrap handling. Only then does the audit pair station counts/directions with Swiss daily speed sign changes and compare each ingress target, direction, order and core root against the reference-led core roots. The station time residual is reported as a diagnostic, not an instantaneous physical-accuracy claim; the 40 ms ingress pairing is numerical repeatability only. Neither scan proves absence of arbitrary sub-grid oscillations, and the new planetary scan remains research-only. Slow motion can amplify small angular residuals into large timing differences.
- The research scripts use Swiss solely for verification; no Swiss code or binary ephemerides are shipped in the runtime. A separate production incorporation would need review under Astrodienst's AGPL/commercial terms. The model contains no coefficients fitted to the reference observations.

Reference documentation is available from [JPL DE440/441](https://ssd.jpl.nasa.gov/planets/eph_export.html), [NAIF kernel](https://naif.jpl.nasa.gov/pub/naif/generic_kernels/spk/planets/de440s.bsp), [Horizons manual](https://ssd.jpl.nasa.gov/horizons/manual.html), [Swiss programming manual](https://www.astro.com/swisseph/swephprg.htm), [Swiss licensing](https://www.astro.com/swisseph/swephinfo_e.htm).

## Measured outcomes

The daily grid contains 5,479 epochs per body. The archived Horizons requests add 638 body/epoch comparisons on that grid. The columns below give sample maxima in arcseconds. The detailed report includes signed errors, percentile distributions, and dates.

| Body | DE440s tropical | Swiss tropical | Horizons tropical | Swiss sidereal | Different nakshatra / quarter |
| --- | ---: | ---: | ---: | ---: | ---: |
| Sun | 2.062 | 2.062 | 1.889 | 2.158 | 0 / 0 |
| Moon | 3.564 | 3.563 | 1.963 | 3.489 | 0 / 1 |
| Mercury | 9.753 | 9.752 | 7.343 | 9.855 | 1 / 2 |
| Venus | 20.530 | 20.530 | 12.627 | 20.532 | 0 / 0 |
| Mars | 12.620 | 12.620 | 11.273 | 12.620 | 0 / 1 |
| Jupiter | 4.828 | 4.828 | 4.569 | 4.704 | 0 / 0 |
| Saturn | 10.721 | 10.721 | 9.879 | 10.699 | 1 / 4 |
| Uranus | 7.356 | 7.356 | 7.373 | 7.363 | 1 / 2 |
| Neptune | 12.222 | 12.223 | 12.002 | 12.110 | 0 / 3 |
| Pluto | 3.804 | 3.804 | 3.604 | 3.783 | 0 / 3 |
| MeanRahu | — | 0.331 | — | 0.170 | 0 / 0 |
| TrueRahu | — | 18.516 | — | 18.463 | 0 / 1 |

The effective Lahiri residual against Swiss fell from 18.980″ to 0.373″ at worst. The separate mean-polynomial residual reached 0.124″. The old clock differed from the leap-table TT by up to 16.309 seconds. An individual combination can benefit from cancellation in an older model. In particular, the previous mean-node sidereal residual was smaller; both measurements remain in the report.

| Transition | Swiss crossings | Maximum vs Swiss (s) | Maximum vs DE440s (s) | Worst Swiss epoch (TT) |
| --- | ---: | ---: | ---: | --- |
| Sun | 180 | 49.59 | 49.57 | 2035-03-15 |
| Moon | 2406 | 5.62 | 5.62 | 2029-03-27 |
| Mercury | 226 | 558.11 | 558.19 | 2036-08-23 |
| Venus | 190 | 1112.67 | 1112.67 | 2026-11-05 |
| Mars | 102 | 945.92 | 945.88 | 2035-09-10 |
| Jupiter | 36 | 983.57 | 983.38 | 2036-09-09 |
| Saturn | 12 | 3223.84 | 3223.51 | 2027-10-20 |
| Uranus | 4 | 2427.75 | 2427.72 | 2038-07-16 |
| Neptune | 5 | 4502.06 | 4502.67 | 2035-06-26 |
| Pluto | 3 | 3827.49 | 3828.04 | 2039-08-23 |
| Nakshatra | 5414 | 5.78 | 5.78 | 2029-03-26 |
| Pada | 21657 | 6.08 | 6.07 | 2029-03-26 |
| Yoga | 5819 | 7.20 | 7.20 | 2026-06-15 |
| Tithi | 5565 | 6.72 | 6.73 | 2035-03-02 |
| Karana | 11131 | 6.91 | 6.91 | 2035-03-03 |

All 52,750 Swiss-discovered crossings in this run had a core and a DE440 counterpart. All five lunar component maxima were below 10 seconds. The Sun and several slowly moving or retrograde planets exceeded 30 seconds for sign ingress. The one-arcsecond longitude target is also exceeded. This evidence supports testing the frame/time corrections in the shared core; a public migration or a stable precision promise requires a separate review.

## Existing callers on the baseline main commit

Current shared-core integration also includes `muhurta-engine/sphuta-v1.mjs` (compatibility re-export of `core/sphuta-v1.mjs`), `muhurta-engine/astronomy.mjs` (explicit TT/UT1, separate observer/lagna, optional hash-checked local DE440s adapter), and `daily-kundli-core.mjs` (single local-sunrise chart, Mean nodes, separate lagna). The overall legacy daily and festival pipelines have not been migrated.

| Feature | Call sites and provider conventions |
| --- | --- |
| Daily positions, Janma and daily transitions | `app.js` calls getPanchangam, EclipticGeoMoon and SunPosition, subtracts library getAyanamsa for sidereal boundaries, and evaluates tropical Moon–Sun for tithi. `extra-panchang.js` consumes the snapshot's solar longitude. Display and rise/set retain their own observer. |
| Annual, monthly and festival decisions | `scripts/annual-panchang-engine.mjs` binds the pinned library in Node and workers. `scripts/annual-festival-panchang-sample.mjs`, `scripts/generate-annual-festival-review.mjs`, `scripts/annual-solar-ingress.mjs`, `scripts/annual-ganga-ten-yoga.mjs` and `monthly-vrat-parv-widget.js` use library positions, solar sign, lunar phase and/or local sunrise. `scripts/annual-chandra-darshan-evidence.mjs` combines geocentric vectors and topocentric visibility. The rule and catalogue layers consume intervals or dated evidence. |
| Eclipses | `eclipse-panchang.js` uses getGrahana and daily zodiac snapshots, then computes visible and ritual windows. `scripts/annual-local-eclipse-evidence.mjs` and `scripts/audit-india-eclipse.mjs` use local contacts. A longitude at the geocentre does not determine a local contact. |
| Udaya–asta and Agastya | `daily-tara-planet-worker.mjs`, `annual-tara-city-worker.mjs`, `research/annual-tara-runtime.mjs` use Astronomy Engine positions/motion and local Horizon, Equator and rise/set. Traditional Agastya uses a separate solar-ingress decision. |
| Mahapata | `research/paatadhikar/astronomy-engine-adapter.mjs`, `research/paatadhikar/mahapata-math.mjs`, `scripts/compare-mahapat-ephemeris.mjs` use same-epoch geocentric vectors, ecliptic latitude and true obliquity for declination. `mahapata-root-solver.mjs` supplies the shared numerical bracket routine. |
| Future Kundli | Import the pinned core for geocentric graha and the chosen node convention. Lagna and houses require local coordinates, UT1 and a separate observer contract. |

## Reproduce

Use the versions and download URLs in [.github/workflows/sphuta-reference.yml](../../.github/workflows/sphuta-reference.yml). Run `python research/sphuta/audit.py EPHE_DIR EPHE_DIR/de440s.bsp OUTPUT.json` and compare it with [measured.json](measured.json) using `check-report.py`. To refresh the stored Horizons witness explicitly, run `python research/sphuta/horizons.py EPHE_DIR OUTPUT.json`. Ordinary CI replays the captured witness. It also runs real browser/Node parity, cross-feature tests, and the repository's independent CodeQL workflow. The separate `sphuta-report-forward-discovery.json` artifact reports the seven independent forward discovery counts and maximum numerical pairing differences. `sphuta-report-retrograde-discovery.json` reports Mercury–Pluto direct/retrograde counts, stations, maximum station-time discrepancy against Swiss, turning-point/refined-speed offset and ingress-root pairing differences. The existing `measured.json` schema and scientific baseline are unchanged. A shared Muhurta-adapter test also verifies that a fixed UTC instant and TT gives identical geocentric longitudes and lunar limbs when observers or UT1 change, while the Greenwich apparent sidereal angle and lagna respond to UT1 and local coordinates separately. It does not establish a measured UT1 prediction or validate an observer's local horizon.
