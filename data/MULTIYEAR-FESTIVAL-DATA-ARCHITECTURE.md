# Multi-year Festival Data — Safe Migration Foundation

Status: draft tooling; single annual exceptions-file policy for 2031 onward; not connected to the live Blogger widget or main Panchang.

## Current owner policy — 3 December 2026 (supersedes annual review gates below)

The festival review system was a development tool, not a permanent annual
publication workflow. Do not require a fresh manual review or approval of
every recurrence of a settled rule. New festivals are added on the owner's
request, with a permanent content key, rule and source decision; they are
not a mandatory backlog to complete before ordinary festivals are calculated.

- Maintain one shared content master and permanent versioned rule bindings.
- Enumerate target-year occurrences independently, including year seams,
  adhika months and recurring lunar cycles; never copy the preceding year's
  Gregorian dates or card count.
- Use the direct calculation assembly entry point
  `assembleCalculatedFestivalYear` with the independently enumerated
  inventory and successful rule outputs. For release, pass a separate
  `independentInventory` from the complete target-year enumeration; the
  assembler requires matching occurrence IDs, content, modes and rule versions
  and cards in all twelve months. Without it the result is scoped diagnostics
  only, and the monthly reader rejects it. Matching inventories alone do not
  prove the enumerator covers every public festival family. No current batch
  supplies complete-year release evidence, and the live widget/index remain
  unchanged. The public approval marker is generated, not manually renewed.
- Genuine unsupported calculations, missing inputs, changed rule versions and
  unresolved exceptions remain calculation failures, not proof of a missing
  shastric rule. Never publish a guessed date. Keep only genuine difficult
  annual exceptions in the existing single exception file.
- Preserve the historical reference records, rule tests and legacy published
  cards during migration. Retire annual review reports, preview pages and
  review-only CI steps from the normal workflow only after their production
  dependencies are replaced. Keep technical regression tests and security CI.
- The new assembly entry point is a migration foundation: the real permanent
  bindings, independent occurrence generator and public reader must be wired
  before deleting the legacy review path or publishing 2031.

The sections below describe the previous migration design for historical
context; where inconsistent, this owner policy takes precedence.

## Offline direct-scope composition

`scripts/calculate-direct-annual-scope.mjs` combines the permanent rules
(including regular Shravana weekdays), Manvadi, monthly Durga Ashtami and
Skanda Shashthi, Darsha Amavasya, named Ekadashi and Sankashti, Pradosha, monthly Shivaratri
and Maha Shivaratri. The same composition includes general Purnima and its
fast (separate decisions, one card on a shared day), ordinary Vinayaka
excluding regular Bhadrapada, and all twelve solar ingresses. It retains the
permanent Meena binding and holds divergent ingress/ritual dates except Makara (version 2: the calculated punya-kala civil day, not the physical ingress day). Annual
solar sign changes are bracketed by their two sampled sunrises. Vikata keeps
its permanent binding. For the registered
scopes, the independent check walks the physical tithi intervals, the regular
Shravana weeks and the once-yearly contracts, including unresolved cycles.
It reconciles civil-year transfers and checks combined occurrence and card
identity. The catalogue keys outside these bindings can include composite
and alternative card titles. Their count does not measure missing occurrences.
The combined result is offline only.

## Data layout target

- `data/festival-catalog.json`: stable festival IDs, Hindi names, reusable descriptions, article links, category/tradition and reviewed rule IDs.
- For 2031 onward, only `data/special-festivals/YYYY.json` is a maintained annual festival-date file. The calculated calendar is an in-memory result, not another committed annual JSON.
- `data/festivals/YYYY-MM.json`: may remain as the source during migration and for month-at-a-time editing until a reviewed migration is accepted.
- Research evidence and private review notes must not be shipped in the public visitor payload.

## Safety rules

1. Historical year records are retained. Adding a new year must never overwrite a different year.
2. A Gregorian date is not a reusable rule. Recalculate and verify each year's observance independently.
3. Never promote a record to approved just because a file was combined or tests passed.
4. If any month or event is pending review, the combined year's status remains `needs-review`.
5. Preserve event text, article URLs, category, review status and unknown future fields during migration.
6. Possible duplicates are reported, not silently deduplicated. Some same-date observances are intentionally distinct.
7. The migration tool is read-only by default. Use `--out` to write a separate output file; source files are never edited.
8. Public runtime should fetch only the required year/month/day window. Do not load all historical years on initial page load.

## Migration helper

Run from the repository root:

```sh
node scripts/merge-festival-months-to-yearly.mjs --year 2026 --input data/festivals --out /tmp/2026.json
```

The helper combines available `YYYY-MM.json` files for one year, preserves each event record unchanged, marks the result `needs-review` unless every source month and event is explicitly approved, and reports possible duplicates. It does not calculate dates, validate ritual rules, or certify a festival.

## Rollout sequence

1. Test the migration helper on a disposable output and compare event counts, links and status against every source month.
2. Review and normalize stable catalog IDs without deleting legacy descriptions or links.
3. Store year-specific dates and decisions separately; retain old-year snapshots.
4. Add validation for schemas, date validity, duplicate IDs and approval gates.
5. Connect the existing Calculator and Review pages to the shared catalog/year files using on-demand fetches.
6. Benchmark mobile cold-load size and only then propose runtime integration. No live change until owner approval.

## Single annual festival JSON policy — 27 November 2026

Owner decision: keep exactly one maintained year-specific festival catalogue
file for new years (2031 onward), `data/special-festivals/YYYY.json`.
Only genuinely difficult or unresolved ritual date decisions belong there.
Ordinary observances are calculated from shared reviewed JavaScript rules.
Existing shared card content, names, links, and muhurta rules remain unchanged.
Historical 2026–2030 monthly JSON files are retained without migration or deletion.

Do NOT create a second checked-in `data/festival-years/YYYY.json` or twelve
checked-in monthly festival files for each new year. Annual astronomy inputs,
special-purpose datasets and existing historical/research records are outside
this festival catalogue policy and must not be deleted or silently consolidated.

The pure `assembleHybridFestivalYear` function takes a complete annual
occurrence plan and automatically calculated, reviewed results as transient
objects plus the single year's exceptions package. It returns a validated
annual view in memory; no filesystem writes or extra year JSON are required.
The plan and automatic decisions must eventually come from shared rule
registry and annual calculation, not separately maintained annual files.
The existing review engine is not yet capable of producing a fully approved
plan, and the assembler cannot supply missing approval or provenance.

The monthly view helper selects only a requested month from an approved
in-memory annual result. It rejects incomplete or invalid snapshots rather
than showing a false empty calendar. Public renderers remain unchanged until
all target-year occurrences, source approvals, date boundaries, historical
fallback, selected-location behavior and mobile cold-load performance are tested.

Prefer cached calculation outside the UI thread or offline computation when
necessary. If direct JavaScript calculation is too slow, an automatically
generated temporary deployment/cache representation may be considered after
measuring performance and obtaining owner approval; it must not introduce a
second manually maintained or committed annual festival catalogue. Do not
silently relax this policy to make publication easier.

### Compact exceptions contract

Use exact `contentKey` references to the shared catalogue templates (currently
`data/festival-content-master.json`), with an explicit occurrence ID, date,
optional date-dependent fields and reviewed decision provenance. Do not repeat
titles, long descriptions, article links or muhurta rule definitions in the
annual exception package. Missing or ambiguous keys must fail closed; newly
needed permanent content belongs in the shared catalogue after review. The
compact package is expanded transiently before the existing approval gates.
The shared catalogue's present template keys are not a complete stable
observance-ID registry; the target-year plan and any missing content must
still be verified independently. Performance estimates use synthetic exception
rows with real catalogue keys, not approved 2031 data.

### Editing the single shared master

Keep `data/festival-content-master.json` as one shared file. Both automatic
transient decisions and manual exceptions inherit exact-key master content via
the compact expansion functions. Edit the template's title, description or
article links, but keep its existing key unchanged; changing a key requires
an explicit reviewed migration. A content edit does not alter the independent
occurrence date or rule ID. Changes to muhurta rules are functional changes
and require their own review. Existing historical cards are not rewritten.
The runtime is not yet connected; these are assembly contract guarantees.

### Makara observance day
The annual selector uses the existing muhurta engine's daylight punya-kala day for Makara. The independently enumerated contract uses the civil ingress day unless ingress is at/after local sunset, then the following daylight date (with complete sunrise/sunset evidence). Preserve both ingress and ritual dates and the actual windows in calculation evidence. In the 2031 Pithoragarh calculation the ingress is Jan 14 at night and punya day Jan 15. The New Delhi 2031 Drik reference explicitly states the next-day rule: https://www.drikpanchang.com/sankranti/makar-sankranti-date-time.html?year=2031 ; Nirnayasindhu, Ayananirnaya: https://whm.cdsharma.in/dharma-nirnay?g=ns&p=14&t=path . Pithoragarh-specific Drik year URL was inaccessible; this is rule corroboration, not an exact-city time comparison. Karka has distinct shastric treatments; no Karka or other muhurta rule changes in this PR. Do not publish partial annual catalogues.

### Trisprisha date evidence versus release gate
The existing Smarta-householder candidate can match Drik's ordinary date without proving the separate Parana window. Direct unresolved diagnostics now retain the candidate tradition, date, source alternatives and computed non-public Parana windows. The automatic record remains unresolved and dateless. Local Pithoragarh annual input gives Mohini 13 May 2030 (Ekadashi until 14 May 06:21:44 IST; Dwadashi until 15 May 03:32:44 IST) and Vijaya 17 Feb 2031 (Ekadashi until 18 Feb 08:27:53 IST; Dwadashi until 19 Feb 05:38:35 IST). Drik New Delhi annual calendars https://www.drikpanchang.com/calendars/hindu/hinducalendar.html?year=2030 and https://www.drikpanchang.com/calendars/hindu/hinducalendar.html?year=2031 list the earlier ordinary dates and the following Gauna dates. Drik's Smarta list explicitly favors the first day for householders. Exact Pithoragarh comparison and Smarta special Parana upper limit still require confirmation. Never substitute the later Vaishnava Parana. Held Pradosha diagnostics also retain both local overlap durations; do not invent a minimum ritual-sufficiency threshold. No runtime or public date change.

### Catalogue binding reconciliation (offline)
The 226 keys outside the currently registered scopes are content entries, not an occurrence count. The direct-scope test now emits an exhaustive `CATALOGUE_RECONCILIATION` report grouped into exact direct bindings, bound component/title leads (not inferred aliases), historical exact-title date-rule leads, muhurta-only leads, unclassified keys, and excluded public scope. A date-rule lead can still be unresolved; a muhurta window does not choose a festival date. No substring-based title binding or historical Gregorian date reuse. Every master row is counted once, and the unbound list must match the existing direct-scope inventory. The report is diagnostic only, not another annual file or publication gate. Prioritize already researched major festivals and reconcile composite content before adding new selectors.

### Direct major festivals, first batch
The shared annual composition now includes a distinct three-rite batch using the existing annual tithi resolver: Smarta Rama Navami, Smarta Narasimha Jayanti/Narasimha Chaturdashi fast, and Vijayadashami/Dussehra. Each has one exact master content key and independently enumerated regular-month physical tithi cycle. Rama/Vijaya unresolved tie-breaks are not relaxed. No Vaishnava duplicate or combined unrelated rite. Cross-city Drik Delhi references for 2030–2031 are regression expectations only: https://www.drikpanchang.com/calendars/hindu/hinducalendar.html?year=2030 and https://www.drikpanchang.com/calendars/hindu/hinducalendar.html?year=2031 . No claim of exact local comparison; incomplete calculations remain held. No public release.

### Direct major festivals, second batch
Add existing Smarta Janmashtami Nishita/Rohini, Akshaya Tritiya Purvahna (only agreement of documented Dharmasindhu/Nirnayasindhu variants), and Vamana Jayanti tithi–Shravana date resolvers. Independently enumerate regular-month cycles. Hold Vamana's Ekadashi special branches rather than mislabel the legacy Dwadashi content or approve Parana. Historical composite Akshaya/Parashurama key remains unchanged in the master; transient calculation template represents only Akshaya, preserving its primary article. Already separately bound Parashurama retains its own content/link. Janmashtami regression dates: exact Pithoragarh Drik references (https://www.drikpanchang.com/dashavatara/lord-krishna/krishna-janmashtami-date-time.html?geoname-id=1259503); Akshaya: New Delhi cross-city (https://www.drikpanchang.com/festivals/akshaya-tritiya/akshaya-tritiya-date-time.html?geoname-id=1261481&year=2026). Exact local Vamana pages inaccessible; selected dates require reference review before public release. No runtime Gregorian override or new year file.

#### Owner-supplied exact Pithoragarh references (6 December 2026)
Regression evidence (IST; displayed minute precision): Rama Navami 23 Apr 2029, Navami 22 Apr 12:54–23 Apr 11:29, Madhyahna 10:49–13:26; 12 Apr 2030, Navami 11 Apr 21:00–12 Apr 21:33, Madhyahna 10:53–13:27; 1 Apr 2031, Navami 31 Mar 19:16–1 Apr 21:34, Madhyahna 10:58–13:28. Vamana Jayanti 8 Sep 2030, Dwadashi 8 Sep 08:20–9 Sep 06:32, Shravana 8 Sep 19:58–9 Sep 19:00; 27 Sep 2031, Dwadashi 27 Sep 10:19–28 Sep 07:36, Shravana 26 Sep 15:06–27 Sep 13:12. Exact local 2032 Rama page returned not found to owner. Drik Palanpur gives 19 Apr 2032; local decision must still be calculated. Independent archived transition ends agree within two minutes for all seven provided intervals; normalized starts use the preceding interval end, not the annual scanner's one-minute resume cursor. These records are regression data only, not date overrides.

Rama v2 source: Dharmasindhu II, Chaitra, https://whm.cdsharma.in/dharma-nirnay?g=ds&p=8&t=path — both or neither Madhyahna, prefer later, including partial later coverage; retain Smarta Dashami-ksaya/Parana conflict as held. 2029 is a real two-partial-Madhyahna example. Janmashtami v2: Dharmasindhu II, Rohini-yoga https://www.transliteral.org/pages/z80421221115/view and original Ashtami decision https://www.transliteral.org/pages/z80421220129/view — Madhava's combined Jayanti/Janmashtami policy supports the unique later Ashtami–Rohini yoga outside Nishita in the narrow Saptami-then-Ashtami sunrise case, with complete nakshatra evidence. Drik Delhi 2030 https://www.drikpanchang.com/dashavatara/lord-krishna/krishna-janmashtami-date-time.html?geoname-id=1261481&year=2030 gives 21 Aug (Ashtami ends 20:00; Rohini begins 19:24). Earlier unique Nishita alone gave Aug 20 incorrectly against the desired convention. This is a rule correction, not a Gregorian override. All branches outside the verified geometry retain existing behavior or hold; no new Parana approval. CI must pass before merge.

2032 Janmashtami follow-up: first CI passed all six new 2030–31 dates but reported Aug 27 instead of Aug 28 for 2032. Verified Pithoragarh Drik date list (https://www.drikpanchang.com/dashavatara/lord-krishna/krishna-janmashtami-date-time.html?geoname-id=1259503) and Nainital date list. Independent Swiss Ephemeris Moshier Lahiri check for Pithoragarh 29.5828 N, 80.2182 E, 1650 m: Ashtami 27 Aug 13:07:01–28 Aug 13:10:45 IST; Rohini 27 Aug 23:39:15–29 Aug 00:42:03; sunrise 28 Aug ~05:45. Thus Rohini overlaps Ashtami in BOTH sunrise-day partitions, with Saptami at first sunrise and Ashtami at second. Dharmasindhu II, Rohini-yoga Marathi translation (https://www.transliteral.org/pages/z80422113457/view, lines 164–168) explicitly selects the later day for viddhadhika Ashtami with Rohini on both days or only the later day, including outside Nishita. Restrict the corrected branch to this complete consecutive local cycle, previous unique Nishita selection, sunrise indices 21/22, known complete nakshatra intervals, and >60 seconds later Rohini overlap; an earlier positive overlap <=60 seconds stays outside the override. This is distinct from the 2030 later-only Rohini case. Require actual selected dates and branch evidence for 2030 and 2032 in CI; no date override. No claim of local 2032 detailed Drik timings (page inaccessible). Do not change Parana rules here.

### Direct Navratra initial slots
Reuse annual-navratri-evidence.mjs in the major batch; four distinct start keys (Magha, Chaitra, Ashadha, Ashwin) and ten ordinary Chaitra/Ashwin worship slots (Dwitiya through Shashthi). Only regular-month unique local sunrise dates select; starts additionally require existing valid Ghatasthapana evidence. No fixed offsets, copied dates, duplicate Chandraghanta spelling, or Gupt daily key duplication. Physical cycles and unique sunrise enumerated separately in direct-occurrence-coverage. Ksaya/vriddhi, special rites, Mahasaptami, Mahashtami/Mahanavami, Gupt daily scope and Parana remain for subsequent source-specific decisions. 2030 New Delhi cross-city regression references: https://www.drikpanchang.com/navratri/magha-gupta-navratri-dates.html?year=2030 ; https://www.drikpanchang.com/navratri/chaitra-vasant-navratri-dates.html?year=2030 ; https://www.drikpanchang.com/navratri/ashadha-gupta-navratri-dates.html?year=2030 ; https://www.drikpanchang.com/navratri/ashwin-shardiya-navratri-dates.html?year=2030 . Delhi dates are test expectations, not a substitute for local geometry; any boundary difference must be reviewed. No runtime change or public release.

### Archived Navratri yoga evidence recovery
Archived 2026–2031 reviews identify the pinned panchangam-js 3.0.0 engine and exact local observer but lack yogaIntervals. Recompute only missing Pratipada-day intervals for the four regular Navratras, using the existing generator's engine and extractor, matching archived sunrise/sunset to within one second. Validate uninterrupted daylight yoga coverage after the known scanner cursor normalization; keep any existing nonempty evidence unchanged, refuse missing/unknown provenance or mismatched observer, and never mutate archived records. Recovery is offline and limited to the major-festival review adapter. Existing Ghatasthapana eligibility and time checks remain mandatory. Tests require actual selected 2030 starts and verify archive immutability and rejection of wrong observer. 2031 Magha Pratipada has no local sunrise, Ashadha has two; separate source-specific selection is still required. No new public data or new engine.
