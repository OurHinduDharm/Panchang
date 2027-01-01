# Sharad Saraswati: six independent observances
Nirnayasindhu, Ashvina Shukla Puja Vidhi: https://whm.cdsharma.in/dharma-nirnay?g=ns&p=23&t=path — Devipurana for Mula, Purvashadha, Uttarashadha and Shravana; Brahmanda Purana supports night beginning of Shravana. Dharmasindhu summary https://www.kamakoti.org/kamakoti/dharmasindhu/bookview.php?chapnum=8 gives three muhurta before sunset and second-pada fallback. Exact angular pada boundaries need separate ephemeris verification; date-only conservative morning fallback is not an exact muhurta claim. Drik 2026 New Delhi main puja, South Navami and following Vidyarambham: https://www.drikpanchang.com/navratri/saraswati-puja/saraswati-puja-calendar.html?year=2026 . Owner 2033 app: Oct 1, 2, 3, 3, 3, 4. Legacy Pithoragarh 2026–2030 monthly cards preserved as evidence; discrepancies require explicit review, not wholesale overwrite. Older annual review adapter used indices 19/20 for Mula/Purvashadha; actual zero-based Mula=18, Purvashadha=19, Uttarashadha=20, Shravana=21. New annual selector uses correct indices and sunrise-day ownership. Separate South Navami from nakshatra Puja; Vidyarambham follows southern Navami on Dashami, not the Aparahna Dussehra date. Draft pending all-year CI, cache regeneration, old card reconciliation and live widget timing parity.

## First generated audit
Exact-head CI 48834429285 generated 58/60 2031–2040 slots; all six owner 2033 dates match. No changes to unrelated cards. The unresolved Vidyarambham 2034/2035 needs explicit local tithi geometry. Drik cross-city witnesses: Manjeri and Khatauli 22 Oct 2034 (https://www.drikpanchang.com/malayalam/panchangam/malayalam-day-panchangam.html?date=22%2F10%2F2034&time-format=12hour); Palwal and Nagina 12 Oct 2035 (https://www.drikpanchang.com/panchang/day-panchang.html?date=12%2F10%2F2035&lang=en). Dedicated local Pithoragarh pages unavailable. A two-day gap is accepted only if independently witnessed two consecutive Navami sunrises and the single following Dashami sunrise; dates not hardcoded. Log physical geometry and all older annual decisions for reconciliation. Do not treat cross-city dates as local proof.

## Owner screenshots, 11 December 2026 — repeated Navami correction
2034 app: Oct 19 Puja, Oct 20 Balidan, Oct 21 Visarjana and South Saraswati Puja, Oct 22 Vidyarambham. Mula card is cropped (its date is not independently visible); the 2034 screenshot does not display the city, assumed to be the same Pithoragarh context. 2035 app explicitly Pithoragarh: Oct 12 Vidyarambham, Dashami Oct 11 06:51 to Oct 12 08:44 IST. Previous head's fresh CI output (run 48835581840) selected Oct 23 2034 and Oct 12 2035. Independent Swiss Ephemeris Moshier geocentric elongation root check: 2034 Dashami approximately Oct 22 06:36 to Oct 23 06:18 IST; 2035 Oct 11 06:52 to Oct 12 08:45 IST. No copied dates in runtime. Repeated Navami branch now compares actual Dashami overlap with first fifth of each local daylight; choose the earlier morning if its overlap is greater by more than one minute, otherwise retain later sunrise candidate only with meaningful overlap. This is an empirical date-selection policy pending wider validation, not a proven scriptural precedence or exact ritual muhurta. Other branches unchanged. Five visible 2034 dates and one 2035 date are regression assertions. Cross-city Drik witnesses cited above agree. Fresh exact-head annual calculation, cache regeneration, old card reconciliation, multi-city and browser timing parity still required before merge.

## Owner 2035 Pithoragarh timing witnesses (11 Dec 2026)
All times IST. Avahana Oct 8: 06:06–09:08 (3h02m), Mula Oct 7 19:41–Oct 8 22:36. Pradhan Puja Oct 9: 06:07–12:06 (5h59m), Purvashadha Oct 8 22:36–Oct 10 01:36. Independent Swiss Ephemeris 2.10.03 Moshier apparent geocentric sidereal Lahiri Moon, root solve at 240°, 243°20′, 246°40′, 253°20′, 266°40′: Oct 7 19:40:46, Oct 8 02:23:26, Oct 8 09:07:02, Oct 8 22:36:12, Oct 10 01:36:16 IST respectively. This supports the second angular pada with sunrise clipping (not the entire nighttime pada; not a linear temporal quarter). Compare to source screenshots at minute precision; do not embed these dates or times in runtime. Dharmasindhu summary explicitly supports next-day Mula second pada when sunset-relative period is unavailable: https://www.kamakoti.org/kamakoti/dharmasindhu/bookview.php?chapnum=8 . Principal Puja 2035 is consistent with sunrise to daytime midpoint when nakshatra began before sunrise, but no universal forenoon rule: Delhi 2026 publishes 15:32–17:50, Purvashadha begins 09:47 same day (https://www.drikpanchang.com/navratri/saraswati-puja/saraswati-puja-date-time.html?year=2026). Investigate morning vs afternoon branch with additional witnesses before changing the public rule. Current monthly-vrat-parv-widget.js uses linear temporal quarters for Mula, device-local midnight boundaries, no sunrise clipping in fallback, and last daylight fifth only for principal Puja. These differ from the 2035 evidence; annual date-only selector likewise must not be treated as exact timing. Implement and verify actual angular pada root, city-local daylight intersection, and annual/live date agreement; keep exact timing unapproved until tested. Preserve legacy card descriptions/links.

## Timing implementation checkpoint
The later generated CI job 150169184426 (run 48837799551) independently selected 2034 Oct 22 and 2035 Oct 12; refreshed both partial caches from its actual emitted JSON, with only one Vidyarambham event added per year and no event removed. The browser validation failure on that head occurred during Playwright Chromium installation, not an observed UI assertion. Added `saraswati-muhurta.mjs` and wired live monthly widget to actual geocentric Moon longitude minus the pinned library ayanamsa, using angular 243°20′–246°40′ for Mula second pada and local sunrise/sunset clipping. Principal puja now has three experimental branches: sunrise outside Purvashadha -> existing late daylight fifth; sunrise inside first pada -> actual 256°40′ boundary to sunset/nakshatra end; sunrise in later pada -> sunrise to daylight midpoint/nakshatra end. Delhi 2027 reference 11:09–17:51, onset 04:28; independent Swiss Ephemeris 2.10.03 Moshier Lahiri geocentric root at 256°40′ is Oct 7 11:07:29 IST. This supports (but does not establish universal precedence for) the first-pada branch. The first-pada algorithm is not the earlier provisional midnight heuristic. Tests with actual project ephemeris and witness solar times were added; fresh CI and real browser validation pending. Existing annual date selector still differs from live muhurta implementation and must be reconciled; Balidan/Visarjana timing, all-city and legacy-year migration still pending. Do not merge on evidence of date-only cache consistency alone.


## Primary-text timing boundary review
The Sanskrit *Nirnayasindhu*, Dvitīya Pariccheda, p. 23 (Ashvina Shukla section), quotes the Devīpurāṇa sequence: “मूलेषु स्थापनं देव्याः पूर्वाषाढासु पूजनम्। उत्तरासु बलिं दद्याच्छ्रवणेन विसर्जयेत्॥”. It then records the learned view “मूलस्याद्यपादे आवाहनमिति शिष्टाः। श्रवणाद्यपादे च विसर्जयेत्” and the Brahmāṇḍa-Purāṇa statement “आदिभागो निशायां तु श्रवणस्य यदा भवेत्। सम्प्रेषणं तदा देव्या दशम्यां च महोत्सवः॥”. Thus the first angular pada of Shravana is a textual boundary for Visarjana, and its beginning may fall at night; the live widget must calculate that actual sidereal angular interval and assign the card to the local civil date on which Shravana begins. It must not restrict the rite to daylight or substitute the whole Shravana interval. The quoted Devīpurāṇa sequence assigns Bali to Uttarashadha but gives no separate exact clock-time or pada boundary for Bali; therefore the widget must not display a fabricated Bali muhurta.

The same *Nirnayasindhu* passage separately cites Mula's first pada for Avahana and Shravana's first pada for Visarjana. The *Kamakoti* English “Essence of Dharma Sindhu” summary describes the alternate Rudrāmala procedure (Avahana and Anga Puja in Mula; detailed Puja in Purvashadha) and gives the Avahana rule of three muhurta before sunset with the next-day Mula second-pada fallback. These are distinct textual traditions and should remain explicitly distinguished rather than silently blended. The live Mula fallback is an actual angular 243°20′–246°40′ interval clipped to local sunrise/sunset. The Shravana first-pada window is 266°40′–270° and is not clipped to daylight.

Primary text: https://whm.cdsharma.in/dharma-nirnay?g=ns&p=23&t=path . Comparative Dharma Sindhu summary: https://www.kamakoti.org/kamakoti/dharmasindhu/bookview.php?chapnum=8 .

## Independent no-release review of 4f85351 against main ef5a645

- [Dharmasindhu, Ashvina / Saraswati Puja (original Sanskrit)](https://www.transliteral.org/pages/z80501061101/view); [printed-tradition Marathi rendering](https://www.transliteral.org/pages/z80504211142/view). It is **the first pada of Mula** that must cover the six ghati before sunset. The next day in second or subsequent padas is the stated fallback when that first pada is too short or at night; the [Kamakoti summary](https://www.kamakoti.org/kamakoti/dharmasindhu/bookview.php?chapnum=8) abbreviates this to the second pada. These texts do not establish a single universal exact end time for all fallback cases.
- **2035, canonical Pithoragarh (IST):** sunset 7 Oct 17:47:48; Mula first pada 19:40:57 through 8 Oct 02:23:37. Its second pada ended at 09:07:13, after 06:06:29 sunrise, which agrees within about a minute with the owner witness 06:06–09:08. The Mula period later on the 8th is not the first pada. Do not treat whole-Mula evening overlap as valid.
- **2029:** [Drik Pithoragarh Avahana](https://www.drikpanchang.com/navratri/saraswati-puja/saraswati-avahan-date-time.html?geoname-id=1259503&year=2029) gives 13 Oct 06:09–10:15 and [Drik Pithoragarh principal Puja](https://www.drikpanchang.com/navratri/saraswati-puja/saraswati-puja-date-time.html?geoname-id=1259503&year=2029) gives 14 Oct 06:10–09:52. Those **dates** agree with the approved cards, byte-identical on main and this head. Independent project astronomy gives only 45m57s of first pada before Oct 12 sunset, so the draft date selector's positive-evening-overlap heuristic is insufficient. Oct 13 sunrise is in third pada, ending about 10:11. Do not copy a source clock time or assume its model uses exact angular padas.
- **Principal Puja remains held for timing.** The original text requires daytime Purvashadha but does not pick a universal civil day or exact window for dual-day overlap. 2029 Purvashadha occupied about 1h39m of daylight Oct 13 and 9h39m Oct 14. The 2035 user's 12:06 endpoint agrees with the 260° crossing at 12:06:42, not the runtime's 11:56 midpoint; in 2029 the 263°20′ crossing is about 09:49, close to the 09:52 reference. These are useful tests, not enough to replace the general rule or to approve the draft. The dedicated Drik 2035 location pages returned 404.
- **Browser defects on the reviewed head:** the card list first appeared correctly but two items did not get same-date details even after waiting. Shravana's **first** pada is 280°–283°20′, not 266°40′–270° (Uttarashadha). The 2035 onset belongs to the Oct 10 sunrise date in the cache even though the physical first pada lies on Oct 11 civil time (~04:27–11:06). Join the actual continuous blocks across sunrise and show the civil date alongside the physical range. This is a nakshatra interval, not approval of a late-night Visarjana rule or of Dharmasindhu's first-prahara interpretation. Vidyarambham needed an extra sunrise-day row and a date/string-safe comparison of the linked sunrise times. No dates or JSON files changed in this patch.
- **Related draft #853:** [Devī Kavaca 3–4](https://sanskritdocuments.org/doc_devii/dkavach.html) and [Drik Navratri](https://www.drikpanchang.com/navratri/info/navratri.html) substantiate general deity order, not the new repeat/skip precedence. Exact-head vs main comparison of 225 ordinary Devi-worship rule/year pairs (2026–2040) yielded only the five changes below, all previously undated. The repository's geometry was corroborated independently by Swiss Ephemeris 2.10.03 Moshier; in these cases maximum tithi-root difference was approximately 14 seconds and solar rise approximately 9 seconds, with no classification flip. Those numbers do not attest a universal calendrical rule, nor do they attest live publication.

| New #853 candidate (Pithoragarh) | Geometry |
| --- | --- |
| 28 Sep 2033, Skandamata | Both 28/29 sunrises; the 28th owns the full sunrise day. |
| 22 Mar 2034, Chandraghanta | No sunrise; tithi fully includes Madhyahna 11:03–13:29. |
| 11 Apr 2035, Kushmanda | No sunrise; tithi fully includes Madhyahna 10:54–13:27. |
| 8 Apr 2038, Kushmanda | Both 8/9 sunrises; the 8th owns the full sunrise day. |
| 28 Mar 2039, Kushmanda | Both 28/29 sunrises; the 28th owns the full sunrise day. |

The review covers these scoped observances and the six Saraswati identities. A partial-year coverage pass does not certify every observance from 2026 to 2040. No push, merge, deployment, cache change, or source-data change is part of this review.

For #853, [Nirnayasindhu, Navaratri Puja Vidhi](https://whm.cdsharma.in/dharma-nirnay?g=ns&p=23&t=path) supports repeating both rites on one day when one tithi is skipped. [Dharmasindhu, Tithi Nirnaya](https://whm.cdsharma.in/dharma-nirnay?g=ds&p=2&t=path) requires the tithi at the rite's prescribed kala. Neither passage establishes full Madhyahna as the particular kala of these ordinary Devi forms, nor the proposed first-complete-day choice on two sunrises. The five remain draft candidates.

## 2027-01-01 public draft rebase and Avahana source-profile audit

The Sanskrit [Dharmasindhu, Saraswati-pujana](https://www.transliteral.org/pages/z80501061101/view) (primary digital text, printed scan not independently checked in this pass) confirms that the first Mula pada must pervade all three muhurta before sunset; when this is insufficient or the first pada is at night, the next day in the second or later padas is designated. The existing Nirnayasindhu learned first-pada view is a distinct rule; absent a source-selection decision it must not be silently combined with the Dharmasindhu sunset-relative rule.

The previous annual selector accepted any positive evening overlap of the whole Mula span. It now uses the explicit Dharmasindhu profile and actual angular lunar longitude in both annual and monthly paths, requires a complete physical nakshatra and local sunrise-day ownership, and emits a date-only candidate for later (third or fourth) pada fallback without inventing a timing. The 2035 second-pada witness is compatible with the exact angular interval and sunrise clipping. The date-only profile records only source-specific evidence; legacy approved dates and all other main-branch event rows must remain unchanged. Three muhurta = 144 minutes follows the draft's existing convention, pending a printed-edition review of its implementation.

Pinned Panchang engine, canonical Pithoragarh (IST; raw scanner onset can lag about one minute):

| Mula onset date | First angular pada end | Sunset | overlap of first pada with pre-sunset 144 minutes | source-specific following-day candidate | retained legacy/draft date |
| --- | --- | --- | --- | --- | --- |
| 2026-10-16 06:48 | 13:31 | 17:37 | 0 | Oct 17 (fourth pada at sunrise) | Oct 16 |
| 2029-10-12 16:56 | 22:38 | 17:41 | ~45 min | Oct 13 (third pada at sunrise) | Oct 13 |
| 2035-10-07 19:41 | Oct 08 02:23 | 17:47 | 0 | Oct 08 (second pada) | Oct 08 |
| 2038-10-04 08:11 | 13:54 | 17:51 | 0 | Oct 05 (fourth pada at sunrise) | Oct 04 (draft) |
| 2040-10-11 17:23 | 23:07 | 17:42 | ~19 min | Oct 12 (third pada at sunrise) | Oct 11 (draft) |

The revised annual 2029 Avahana date therefore agrees with the approved Oct 13 card; no exact third-pada time is claimed. Fresh Pithoragarh date-only samples across 2031–2040 yielded six identities each, and match the prior draft's Avahana dates for eight of ten years; the two discrepancies above are **release blockers**, not approved date corrections. The 2026 difference is consistent with the separate first-pada-only view but remains unresolved as an intended publication tradition. Principal Purvashadha Puja has no proven universal dual-day or exact timing precedence. The 2029 approved Oct 14 date is still held against the experimental candidate Oct 13; its much longer daylight overlap supports the approved date but does not establish a universal rule. Balidan and Visarjana dual-day timing precedence and source-specific first-prahara restriction remain separate from verified physical nakshatra/pada intervals.

Reconciled the draft with public main 8e3c2ffa (288 commits behind, 14 conflicting files). All 3,637 main partial-calendar rows across 2031–2040 are preserved unchanged, with the six existing draft candidates per year appended; no new publication or approval. The two divergent future Avahana candidates are not substituted in draft cache. An exact-head release audit must regenerate and explicitly disposition those cache discrepancies before main merge. The 390px Chromium browser test against the local checked-out implementation verified all six 2035 cards and the 2033 September-to-October cycle, including the observed angular Avahana/Visarjana windows and absence of invented Balidan time. These are UI regression results, not scriptural approval of the experimental principal-puja timing. Restored the current browser readiness selector and used the Playwright browser-only install (previous apt MS repository HTTP 403 was runner setup, not a rule failure).

Keep the PR draft until source-selection, remaining date/timing decisions and exact-head public CI are resolved. Do not publish these research candidates or override approved legacy monthly card dates.


## 2027-01-01 partial-release CI mismatch audit and safe ordering repair

Exact failing head `ecb0158dd934ee1a15721cc614b6c6f74c6222db`, [partial-release CI run 53096976952](https://github.com/OurHinduDharm/Panchang/actions/runs/53096976952): all four five-year jobs completed calculations, tests and artifact uploads, then the strict byte comparison failed on the first year in each shard. Reconstructed all twenty fresh payloads from the complete `PARTIAL_RELEASE_META`, `PARTIAL_RELEASE_EVENT` and `PARTIAL_RELEASE_END` JSON log records; every declared event count matched. Compared each committed cache at that head by exact metadata and full event-object multiset, then by date/title ordering. No unrelated event content or dates differ.

- **2031–2037 and 2039:** metadata and every event object are identical. Only same-date ordering differed because the rebase appended Saraswati candidates after existing cards instead of following the assembler's established `a.date.localeCompare(b.date)||a.title.localeCompare(b.title,"hi")` comparator. Restoring that deterministic ordering makes all eight complete payloads byte-identical to the reconstructed generated JSON (including trailing newline), without reordering non-Saraswati cards relative to each other or changing a single date, description, review flag or metadata field. No change to the generator's established comparator.
- **2038 and 2040:** same sorting repair only; no date is changed. The new Dharmasindhu-based Avahana candidate differs from the retained draft (2038-10-04 versus 2038-10-05, 2040-10-11 versus 2040-10-12). Apart from these two candidate-date differences, event content and year metadata match. This is not a purely technical mismatch. The source-selection conflict remains a release blocker.
- **2041–2050:** committed caches contain no six Sharad Saraswati rows. The current experimental bindings generate six candidates per year (60 total), increasing registeredCount/eventCount by six and decreasing unboundKeyCount by three per year. All existing event objects are unchanged. The generator's assembled output carries `reviewStatus: "approved"` for selected rows; this does **not** establish source-level review or owner approval of these new candidates. Do not insert them in the partial release caches while the principal-Puja timing/dual-day selection, Avahana source precedence and applicable rites remain unresolved. The following are **research-only proposed calendar dates from CI**, not public approved dates (month-day, canonical Pithoragarh). These proposals do not assert exact muhurta windows.

| Year | Avahana | Pradhan Puja | Balidan | Visarjana | South Navami Puja | Vidyarambham |
|---|---|---|---|---|---|---|
| 2041 | 10-02 | 10-03 | 10-04 | 10-04 | 10-04 | 10-05 |
| 2042 | 10-20 | 10-20 | 10-22 | 10-22 | 10-23 | 10-24 |
| 2043 | 10-09 | 10-10 | 10-12 | 10-12 | 10-12 | 10-13 |
| 2044 | 09-29 | 09-29 | 09-30 | 10-01 | 09-30 | 10-01 |
| 2045 | 10-15 | 10-16 | 10-17 | 10-18 | 10-19 | 10-20 |
| 2046 | 10-05 | 10-06 | 10-07 | 10-08 | 10-08 | 10-09 |
| 2047 | 09-26 | 09-27 | 09-28 | 09-28 | 09-27 | 09-28 |
| 2048 | 10-13 | 10-14 | 10-14 | 10-15 | 10-15 | 10-16 |
| 2049 | 10-04 | 10-04 | 10-05 | 10-05 | 10-05 | 10-06 |
| 2050 | 10-21 | 10-22 | 10-23 | 10-23 | 10-24 | 10-25 |

The release workflow still performs its original strict `cmp` check. No publication or merge approval is inferred from the order-only repair, and the draft must remain unmerged until source disagreements and new future candidates have been independently dispositioned. Re-running the old head will repeat the same mismatch; the new strict check should clear the 2031–35 shard and still block the other three where substantial data differs.


## 2027-01-01 additional owner Pithoragarh witnesses and comparison-only profile

**Scope:** The owner supplied detailed external app screenshots on 1 January 2027 explicitly identifying Pithoragarh. This is observed behavior of an external implementation, not a primary-source edition, not proof of universal rite precedence, and not permission to overwrite a published date. Screenshots are not uploaded to this public repository.

| Rite | 2038 app | 2038 retained draft / fresh result | 2040 app | 2040 retained draft / fresh result |
|---|---|---|---|---|
| Avahana | Oct 4 | Oct 4 / Oct 5 | Oct 12 | Oct 11 / Oct 12 |
| Pradhan Puja | Oct 5 | Oct 5 / Oct 5 | Oct 13 | Oct 12 / Oct 12 |
| Balidan | Oct 6 | Oct 6 / Oct 6 | Oct 13 | Oct 13 / Oct 13 |
| Visarjana | Oct 7 | Oct 7 / Oct 7 | Oct 14 | Oct 14 / Oct 14 |
| South Navami Puja | Oct 6 | Oct 6 / Oct 6 | Oct 14 | Oct 14 / Oct 14 |
| Vidyarambham | Oct 7 | Oct 7 / Oct 7 | Oct 15 | Oct 15 / Oct 15 |

### Source separation and observed geometry

[Dharmasindhu Sanskrit digital text](https://www.transliteral.org/pages/z80501061101/view) explicitly requires the first Mula pada to pervade three muhurtas before sunset, with following-day second/later-pada fallback when insufficient or nocturnal; [Marathi rendering](https://www.transliteral.org/pages/z80504211142/view) specifies six ghati. The original Sanskrit requires daytime Purvashadha for Puja but does not establish a full-final-fifth criterion or specific later-pada precedence for it. The [Kamakoti Dharma Sindhu Essence summary](https://www.kamakoti.org/kamakoti/dharmasindhu/bookview.php?chapnum=8) describes whole Mula availability three muhurtas before sunset and second-pada fallback; its abbreviated scope differs from the primary text's first-pada requirement. The Nirnayasindhu Devipurana whole-Mula statement and learned first-pada interpretation also remain distinct. No single cited text establishes the following complete observational selection algorithm. Proportional daylight fifth is not the fixed six-ghati interval; do not silently combine them.

Independent pinned project engine @ishubhamx/panchangam-js 3.0.0 with astronomy-engine 2.1.19, project Pithoragarh latitude 29.5828, longitude 80.2182, elevation 1650m, IST; lunar longitude roots at actual angular boundaries, not temporal quarters:

| Rite / year | Independent calculated interval | External app witness | Interpretation |
|---|---|---|---|
| 2038 Avahana | Oct 4 15:29:40–17:51:00 | 15:30–17:51 | Final daylight fifth, wholly within Mula but **second** pada. Mula onset 08:10:02, first-pada end 13:54:13, Mula end Oct 5 07:20:35 (app 08:09–07:20). |
| 2038 Puja | Oct 5 15:28:51–17:49:50 | 15:29–17:50 | Full last daylight fifth, Purvashadha onset 07:20:35 to Oct 6 07:07:57 (app 07:20–07:08). |
| 2040 Avahana | Oct 12 06:09:22–10:34:29 | 06:09–10:33 | Onset Oct 11 17:22:33 (app 17:22) after final fifth began 15:23:37; only ~20 min remains until 17:42:20. Next dawn third pada (247.4236°) to the 250° crossing, not a fixed 3h duration. Mula ends Oct 12 16:16:48 (app 16:16). |
| 2040 Puja | Oct 13 06:09:59–09:19:05 | 06:10–09:18 | Predicted independently *before* the detailed app screenshot: Purvashadha onset Oct 12 16:16:48, final fifth already began 15:22:51; next dawn third pada ends at 263°20′. App nakshatra 16:16–14:58 agrees with model ending Oct 13 14:58:25. |
| 2040 Balidan | Oct 13 15:22:06–17:40:08 | approx. 15:22–17:41 | Uttarashadha starts 14:58:25, full final fifth. This one witness supports a physical interval comparison, not a classical Balidan clock rule or later-pada fallback. |
| 2029 Avahana | Oct 13 06:09:47–10:11:24 | 06:09–10:15 | Next sunrise third pada to 250° crossing. |
| 2029 Puja | Oct 14 06:10:24–09:48:34 | 06:10–09:52 | Onset Oct 13 16:01:48 after final fifth began 15:22:21; next sunrise third pada to 263°20′. |
| 2035 Avahana | Oct 8 06:06:28–09:07:13 | 06:06–09:08 | Next dawn second angular pada to 246°40′. |
| 2035 Puja | Oct 9 06:07:04–12:06:42 | 06:07–12:06 | Next dawn second angular pada to 260°, not the existing experimental daylight-midpoint endpoint. |

New Delhi, public external witnesses (project calculation 28.6139° N, 77.209° E, 216 m, no assumption of identical observer altitude/model): [Drik 2025 Avahana](https://www.drikpanchang.com/navratri/saraswati-puja/saraswati-avahan-date-time.html?year=2025) Sep 29 10:30–17:06 vs exact model second-pada 10:33:10–17:09:52; [2027 Avahana](https://www.drikpanchang.com/navratri/saraswati-puja/saraswati-avahan-date-time.html?year=2027) Oct 6 08:48–15:21 vs 08:44:34–15:16:45; [2027 Puja](https://www.drikpanchang.com/navratri/saraswati-puja/saraswati-puja-date-time.html?year=2027) Oct 7 11:09–17:51 vs 11:06:58–17:47:38; [2026 Puja](https://www.drikpanchang.com/navratri/saraswati-puja/saraswati-puja-date-time.html?year=2026) Oct 17 15:32–17:50 vs 15:32:21–17:49:40. The before-sunrise onset witnesses support waiting for actual second-pada onset when sunrise lies in first pada, instead of clipping arbitrarily to sunrise. Some lunar endpoints differ by ~4 minutes; preserve independently calculated values and never round/copy to the external display.

**Experimental module:** `research/saraswati-observed-comparison.mjs`, consumed only by `tests/saraswati-observed-comparison.test.mjs`. A clearly marked research-only profile checks full coverage of the final *proportional* daylight fifth by the complete nakshatra at the sunrise day owning its physical onset. If incomplete, only the immediately following local sunrise day is considered, with actual second-pada onset if dawn is still first pada, otherwise the ongoing later pada, and actual angular endpoint. Missing or incomplete geometry, missing sunrise coverage, noncontinuous day boundaries or a missing actual endpoint produces no window. For Balidan the module compares a full final fifth **only**, never extrapolates following-day precedence. No default profile, release generator, monthly runtime, original Dharmasindhu helper, publication date, or cache has changed. Twelve test groups passed locally using the pinned packages (13 observed-window comparisons plus synthetic whole/partial coverage, equality, no sunrise, malformed/insufficient data and no fallback extrapolation; canonical source profile remains distinct).

### 2026–2050 Pithoragarh geometry survey — comparison-only, not approved dates

Used each year's Ashvina cycle indicated by the prior legacy or fresh draft data, then physically recalculated the three consecutive nakshatras from the pinned astronomical engine at Pithoragarh. Month-day only. Puja baseline is the approved legacy 2026–30 card or CI-fresh candidate 2031–50; all observed-profile outputs are unapproved comparisons. “—” under Balidan means conservative *no comparison window*, not absence of a rite. The strict column recomputes the existing unchanged Dharmasindhu date selector.

| Year | Strict Avahana date | Observed Avahana | Puja baseline | Observed Puja | Balidan full-fifth only |
|---|---|---|---|---|---|
| 2026 | 10-17 | 10-16 (final fifth) | 10-17 | 10-17 (final fifth) | 10-18 |
| 2027 | 10-06 | 10-06 (p2) | 10-07 | 10-07 (p2) | 10-08 |
| 2028 | 09-25 | 09-25 (p2) | 09-26 | 09-26 (p2) | — |
| 2029 | 10-13 | 10-13 (p3) | 10-14 | 10-14 (p3) | — |
| 2030 | 10-03 | 10-03 (p2) | 10-04 | 10-04 (p2) | — |
| 2031 | 10-21 | 10-21 (p2) | 10-22 | 10-22 (p2) | — |
| 2032 | 10-10 | 10-10 (final fifth) | 10-11 | 10-11 (final fifth) | 10-12 |
| 2033 | 10-01 | 10-01 (p2) | 10-02 | 10-02 (p2) | — |
| 2034 | 10-18 | 10-18 (p2) | 10-19 | 10-19 (p2) | — |
| 2035 | 10-08 | 10-08 (p2) | 10-09 | 10-09 (p2) | — |
| 2036 | 09-26 | 09-26 (final fifth) | 09-27 | 09-28 (p2) | — |
| 2037 | 10-14 | 10-14 (p2) | 10-15 | 10-15 (p2) | — |
| 2038 | 10-05 | 10-04 (final fifth) | 10-05 | 10-05 (final fifth) | 10-06 |
| 2039 | 10-22 | 10-22 (p2) | 10-23 | 10-23 (p2) | — |
| 2040 | 10-12 | 10-12 (p3) | 10-12 | 10-13 (p3) | 10-13 |
| 2041 | 10-02 | 10-02 (p2) | 10-03 | 10-03 (p2) | — |
| 2042 | 10-20 | 10-20 (p3) | 10-20 | 10-21 (p3) | — |
| 2043 | 10-09 | 10-09 (final fifth) | 10-10 | 10-11 (p3) | — |
| 2044 | 09-29 | 09-28 (final fifth) | 09-29 | 09-29 (final fifth) | 09-30 |
| 2045 | 10-15 | 10-15 (final fifth) | 10-16 | 10-16 (final fifth) | — |
| 2046 | 10-05 | 10-05 (final fifth) | 10-06 | 10-06 (final fifth) | — |
| 2047 | 09-26 | 09-26 (p2) | 09-27 | 09-27 (p2) | — |
| 2048 | 10-13 | 10-13 (p2) | 10-14 | 10-14 (p3) | — |
| 2049 | 10-04 | 10-03 (final fifth) | 10-04 | 10-04 (final fifth) | 10-05 |
| 2050 | 10-21 | 10-21 (p2) | 10-22 | 10-22 (p2) | — |

Survey results: all 25 years have Avahana and Puja observed-profile windows; the Avahana profiles disagree in 2026, 2038, 2044, 2049. The 2040 fresh Avahana (Oct 12) matches the app and differs from held draft Oct 11. The Puja observed algorithm selects a different date in 2036 (Sep 27→28), 2040 (Oct 12→13), 2042 (Oct 20→21) and 2043 (Oct 10→11); these are new review priorities, not authorized date edits. The conservative Balidan comparison has a full final fifth in six years (2026, 2032, 2038, 2040, 2044, 2049) and no window in 19 years, demonstrating why not to extrapolate a universal exact time from a single witness. The 2041–50 sixty generated rite candidates in the preceding note remain held. Strict release comparison and all existing cache dates remain unchanged; **draft only, no merge** pending primary-edition and precedence review.
