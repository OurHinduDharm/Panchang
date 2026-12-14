# Muhurta engine

Independent branch for the 2026–2040 IST engine. No changes to the public page.

## Shared code pins

* `sphuta-v1.mjs` is a compatibility re-export of `../core/sphuta-v1.mjs`,
  the byte-identical reviewed #934 core. One implementation serves both
  import paths; this does not migrate daily Panchang or public Kundli callers.
* `kundli/*.mjs` comes unchanged from OurHinduDharm/Kundli
  3adbb36ee7c7754eaa0aea2c770c5a3e53fe4971 under src/ except for lagna.mjs,
  a re-export of the identical Panchang geometry. See the upstream
  [rights notice](https://github.com/OurHinduDharm/Kundli/blob/3adbb36ee7c7754eaa0aea2c770c5a3e53fe4971/NOTICE.md).
  These are local, reviewable ESM dependencies. No remote scripts or birth data requests.
* Astronomy Engine 2.1.19 and @ishubhamx/panchangam-js 3.0.0 are host inputs.
  Verification data and research dependencies are separate from runtime.

## Use from an ESM host

Run this example from the repository root with Node 22 or later after installing the two host dependencies. A browser host supplies the same dependencies as objects. No birth information is stored.

```js
import {createRequire} from "node:module";
import {readFile} from "node:fs/promises";
import {
  createMuhurtaEngine, planningTime, loadDE440s, activities, tradeInputs
} from "./muhurta-engine/index.mjs";

const require = createRequire(import.meta.url);
const kernel = process.env.DE440S
  ? await loadDE440s(await readFile(process.env.DE440S)) : null;
const engine = createMuhurtaEngine({
  astronomy: require("astronomy-engine"),
  panchang: require("@ishubhamx/panchangam-js"),
  observer: {latitude: 29.5828, longitude: 80.2182, elevation: 1650},
  nodeModel: "Mean",
  timeAt: planningTime,
  kernel
});
const birth = {rashi: 1, nakshatra: 1, lagna: 2};
const chart = engine.at(Date.parse("2026-12-14T12:00:00+05:30"), {birth, speed: true});
const request = {activity: "buy", birth, require: ["tara", "chandra", "panchaka"]};
const day = engine.day("2026-12-14", request);
const week = await engine.search({mode: "week", date: day.date}, request);
const input = tradeInputs(day);
const wedding = engine.day("2027-02-12", {
  activity: "vivaha", bride: birth, groom: {rashi: 5, nakshatra: 10}, shadvarga: true
});
console.log(activities, chart.positions, day.windows, week.unresolved, input.charts.length,
  wedding.rows[0].decision, wedding.pending);
```

* Pass local calendar dates in IST. `day` covers sunrise to the next sunrise. UTC times are integer milliseconds and intervals use `[start,end)`. Supply an explicit elevation in metres for solar events. Missing elevation never defaults to sea level.
* The host's `muhurta-range-search.mjs` handles daylight-only day, week, month, year or custom queries of up to 366 dates. Partial days retain known matches. An earlier unresolved interval prevents an unqualified next match. Use `day` for the night portion or the full decision trail.
* `birth`, `bride`, `groom`, chart positions and `limbs` use one-based signs, lunar mansions, padas and tithis. In the existing Panchang interface, `row.nakshatra`, `row.tithi` and `targetTithi` are zero-based. Sunday is weekday 0. Specify `"Mean"` or `"True"` for both nodes together.
* `at` returns geocentric longitudes and optional one-hour central-difference speeds, local lagna, whole-sign houses, separate Sripati placements and six vargas for all nine bodies and the ascendant. The conditional Mercury rule uses association in the same sign. The Moon is evaluated by waxing or waning phase. Exact phase boundaries are uncertain. The seven classical planets have nine strength components in virupas. The total remains null until all Shadbala components use consistent source conventions.
* `day` partitions on planetary quarters, Karana, yoga, lagna, Abhijit, observed local solar boundaries and modeled visibility phases. It reuses the existing angular intervals, horizon, lagna, Bhadra and visitor-specific screens. Planetary turns are bracketed hourly with adaptive refinement near boundaries. The curvature guard and one-second stopping rule for a same-sector return are numerical assumptions. Set `shadvarga: true` for the extra D2, D3, D9, D12 and unequal D30 boundaries of the lagna and all nine grahas. Otherwise the expensive lagna D9 scan runs only for rules needing it or if `lagnaNavamsha: true`.
* `windows` satisfies the selected conditions. `prohibited` means at least one active check failed, including optional personal filters. `unresolved` means a required fact or interpretation is missing with no independent exclusion. Read `rows[].decision` for the specific failed, relieved, missing and pending checks. Pending items are outside the evaluated scope and can coexist with a match. Never label a match as ritual clearance. No rule is inferred for an unknown activity.

## Activity inputs and text decisions

The witnesses are the [Sanskrit text](https://sa.wikisource.org/wiki/मुहूर्त्तचिन्तामणिः) (MC) and Govinda's [Piyushadhara commentary](https://jainqq.org/booktext/Muhurt_Chintamani/002342). Verse numbers can differ. See also the existing [ceremony audit](../research/muhurta-ceremony-source-audit.md), [source screens](../research/muhurta-source-rules.md) and [devotional sources](../research/devotional-muhurta.md). These are rule interpretations. Ephemeris comparisons only test astronomical quantities.

| Activity or layer | Inputs and scope |
| --- | --- |
| `buy` | MC 2.16–17. A star outside both trade lists remains unspecified. `tradeInputs` supplies charts for the separate trade branch, including actual Abhijit membership. No sale or shop rules are duplicated here. |
| `travel` | MC 11.8–10, 38. Supply birth star, `direction` E/S/W/N and `sameDayEntry: false` for departure screening. Same-day arrival needs a distinct destination calculation. |
| `vivaha` | MC 6.12–13, 52–56, 85–88. Provide `bride` (or `birth`) and `groom` with natal Moon signs. Tests include both Moons, bride's Guru, groom's Sun, principal solar months, stars, weekdays, house and D9 exceptions. Family conditions, alternative months, Harishayana, regional and further defects still require review. |
| `upanayana` | MC 5.40–41, 46–48. Give the child's natal sign. Includes the final daylight third. Age, Veda-specific choices and anadhyaya exceptions remain separate. |
| `namakarana`, `annaprashana`, `akshararambha` | MC 5.11, 17–18, 37. For annaprashana provide natal sign and lagna and `timing` of `elective` or `grhya-primary`. For akshararambha confirm `inFifthYear`. |
| `grihapraveshaNew`, `grihapraveshaRestored` | MC 13.1–6, [commentary](https://jainqq.org/pagetext/Muhurt_Chintamani/002342/459). Supply outward `facing` E/S/W/N and birth sign and lagna. For old or restored premises require `confirmedRestored: true` before the phase exception. Includes door stars, tithi, Sun, fourth/eighth vacancy and 27-star kalasha. Bhakuta, mixed upachaya readings and group criteria are pending. |
| `devapratishtha` | MC 2.61–63. General screen only. Deity-specific alternatives remain separate. |
| `shantika`, `mangalika`, `paushtika` | MC 2.34. Specify `ritualScope: "discretionary"`. Only a confirmed `naimittika-shanti` uses the occasion-specific exception for shantika. |
| `vrata-start`, `vrata-udyapana` | Nirnayasindhu, opening discussion on vrata, and MC 1.46–47. Supply `ruleScope: "general-discretionary"` and `targetTithi`. Fixed observances retain their own vidhi. No automatic prohibition of regular worship. |

* MC 1.34–35, 43–45 and 3.20 govern the initial forbidden ghatis, half or entire yoga, Bhadra residence and period, tithi loss or extension, and solar ingresses in a lunation. The Purnimanta label is separate from the ingress count. The existing Paatadhikar signed declination and apparent disc model supplies Mahapata contacts independently of Nitya Yoga. MC 6.52–54 uses local day and night fifteenths for the ceremonial durmuhurtas. The protected Blogger function only produces HTML, so its ordinal values are also checked here as numeric intervals.
* MC 4.1–7 and 11–13 use natal-sign vedha, reverse vedha and the older second-cycle tara quarter reading (Vipat 1, Pratyari 4, Vadha 3). MC 5.46–47 covers Guru-bala and its puja category. Conflicting D1/D9 evidence is explicit. Optional `require` accepts tara, chandra and the separate four-factor panchaka. A request for a personal test without birth inputs stays unresolved.
* MC 5.26–28, [commentary digital p. 204](https://jainqq.org/pagetext/Muhurt_Chintamani/002342/204). Apply elapsed 24-hour days from the annual model event. For Jupiter use 15 days after rising and 15 before setting. For Venus use 3 and 15 for the eastern branch, 10 and 5 for the western branch. The alternative in 5.28 is separate. Local rise, set and visibility use the repository's original profiles in both ephemeris modes.
* MC 6.55–57, Piyushadhara 6.53–55. Abhijit extends from the fourth Uttara Ashadha pada through the first fifteenth of Shravana. The five-line marriage scheme and seven-line ceremony scheme use different star pairs. A malefic obstructs the whole paired star, a benefic only the opposite pada. A benefic requiring the internal pada of the unequal Abhijit arc stays unresolved. The midday Abhijit muhurta is unrelated.
* BPHS chapter 7, Phaladipika 2.27 and 6.8, and Sripatipaddhati I.5–8 are traced in the pinned Kundli modules. No aggregate weighting is added. A literal requirement that every malefic, including both antipodal nodes, occupy houses 3/6/11 cannot hold. Individual placements are returned for review where the group scope is ambiguous.

## Accuracy and reproduction

The standard path uses the host ephemeris. For higher precision pass an original [NAIF DE440s](https://naif.jpl.nasa.gov/pub/naif/generic_kernels/spk/planets/de440s.bsp) ArrayBuffer or Uint8Array through `loadDE440s`. Only the pinned 32,726,016-byte SHA-256-verified [Type 2 SPK](https://naif.jpl.nasa.gov/pub/naif/toolkit_docs/C/req/spk.html) layout is accepted. The binary is external and never loaded automatically. The implementation uses an approximate periodic TT–TDB conversion, light time, first-order solar deflection and observer aberration. Mars, Jupiter and Saturn use system barycentres. The explicit planning convention fixes TT−UTC at 69.184 seconds and UT1−UTC at zero. Replace `timeAt(ms)` with measured offsets and a non-empty `timeSource` when available. Future Earth rotation and leap seconds are uncertain.

Daily 00:00 UTC comparisons used 5,479 epochs across 2026–2040. Swiss file ephemerides with Lahiri are checked without Moshier fallback. Skyfield provides an independent implementation reading the same JPL kernel for tropical coordinates. The crossing comparison seeks a Swiss root near each engine event and checks the direction. It cannot prove every possible crossing was found.

| Measured on the stated grid | Standard | DE440s |
| --- | ---: | ---: |
| Maximum Swiss graha longitude difference | 20.5325″ | 1.4473″ |
| Sign / pada differences including both node conventions | 2 / 9 | 0 / 0 |
| Tithi / karana differences | 1 / 1 | 0 / 0 |
| Maximum lagna crossing difference | 0.015 s | 0.015 s |
| Maximum tithi / karana crossing difference | 6.721 / 6.909 s | 0.012 / 0.012 s |
| Maximum star / yoga crossing difference | 5.778 / 7.201 s | 0.267 / 0.490 s |
| Largest graha pada timing difference | 7,647.481 s (Saturn) | 233.803 s (Jupiter) |

See [standard samples](../research/muhurta-engine-2026-2040.json), [standard crossings](../research/muhurta-engine-crossings.json), [kernel samples](../research/muhurta-engine-de440s.json) and [kernel crossings](../research/muhurta-engine-de440s-crossings.json). Slow angular motion amplifies small position differences. Integer millisecond partitioning describes numerical resolution only.

* The Pithoragarh mean-node `buy` sweep checked 129,582 contiguous rows over 5,479 sunrise days. Swiss paired 111,245 primary events excluding antipodal and derived repeats. The seven-city True-node check uses one October date per year, 105 cases. Three sites have daily ascendant comparisons. This is not an all-city or all-ritual sweep.
* The calendar test found six intercalary lunations and 350 Mahapatas. All 135 repository events through 2030 corresponded within one minute. Later results are calculated, without that published reference comparison.
* The [workflow](../.github/workflows/muhurta-engine.yml) pins packages and reference files, runs regressions, times cold and cached days, verifies cached visibility scans, compares both daily grids, and checks the precision crossing sweep. Reproduce the standard crossing report by omitting the kernel argument to `scripts/check-muhurta-days.mjs`. Timing excludes file transfer and kernel verification. No Swiss binaries or Python packages are deployed to the site.

Before UI adoption, review the named pending rules with the relevant text and family inputs, test the chosen observer and time source, and decide how to display incomplete days. Keep the production page and existing PRs independent.

### Additional marriage decision evidence (not a veto)

`decision.subtleDosha` supplies Ekargala (MC 6.62, Muhurtraj p79) under separate Abhijit-inclusive and Narada 27-star conventions, Latha targets and same-pada matches (MC 6.59,64), and Simhastha Guru first-five-pada versus Leo-navamsha facts (MC 1.49–51). These are computed from existing interval state, not fixed dates. Sources: https://www.peterffreund.com/Vedic_Literature/jyotish/muhurta_chinmani.html and https://jainqq.org/booktext/Muhurtraj/001933 . Regional precedence, Sun/Moon/lagna strength relief and full-Moon Latha eligibility remain open; evidence is not a new automatic exclusion or complete clearance. No change to visible pages.
