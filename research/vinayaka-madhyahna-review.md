# Vinayaka Chaturthi: Madhyahna date-rule review

29 November 2026. Part of #546. Research only, no public date or worship window change.

## Text and scope
Dharmasindhu I, Chaturthi-nirnaya, tenth uddesha: https://whm.cdsharma.in/dharma-nirnay?g=ds&p=3&t=path ; Marathi corroboration: https://www.transliteral.org/pages/z80422023632/view . Both state Vinayaka's Madhyahna criterion, later if only later covers, earlier for both-covered, both-absent or equal/unequal partial coverage owing to Tritiya association. Unique full coverage over partial is an interpretative distinction, not an independently established exact quotation; retain review status. Nirnayasindhu I https://whm.cdsharma.in/dharma-nirnay?g=ns&p=4&t=path cautions that Ganesh-specific midday injunctions are not universal. No transfer to Naga Chaturthi, Sankashti or every Chaturthi vrata. Bhadrapada Ganesh Chaturthi special source and card identity require separate review.

## Independent calculation
Python Swiss Ephemeris 2.10.03 Moshier, apparent geocentric longitude difference 36–48 degrees, roots by scipy brentq, IST, standard zero-elevation solar rise/set, Delhi 28.6139 N 77.209 E and Pithoragarh 29.5828 N 80.2182 E. Fivefold daylight Madhyahna, positive half-open interval overlap. Jan 2020 through Dec 2035: 197 starts in each city.
| City | one positive overlap | two | zero |
|---|---:|---:|---:|
| Delhi | 177 | 17 | 3 |
| Pithoragarh | 180 | 16 | 1 |

The independent scan classifies geometry, not all published dates. Elevation and actual horizon not modelled. Boundary cases can change class. Tests reconstruct complete partitions from computed central tithi and solar times; exterior Tritiya/Panchami padding synthetic. No reference dates in runtime algorithm.

## Location-matched references and discrimination
| Cycle | Calculated geometry | Source candidate | Drik observed |
|---|---|---|---|
| Delhi 23–24 Dec 2025 | 68.86, 112.77 minutes, both partial | 23 Dec | 24 Dec |
| Delhi 1–2 Dec 2027 | 92.92, 125.40 minutes, later full | 2 Dec (interpretation) | 2 Dec |
| Delhi 17–18 Apr 2029 | earlier full, later partial | 17 Apr | 17 Apr |
| Delhi 10–11 Oct 2029 | both zero | 10 Oct | 10 Oct |
| Delhi 8–9 Dec 2029 | 63.37, 0 min | 8 Dec | 8 Dec |
| Pithoragarh 8–9 Dec 2029 | 50.90, 0 min; neither midpoint | 8 Dec | not independently city-matched |

Drik references: https://www.drikpanchang.com/vrats/vinayaka-chaturthi-dates.html?year=2025 ; https://www.drikpanchang.com/vrats/vinayaka-chaturthi-dates.html?year=2027 ; https://www.drikpanchang.com/vrats/vinayaka-chaturthi-dates.html?year=2029 . Page headings verified as New Delhi for these retrievals. Drik 2029 Oct 10 gives normal Madhyahna even though Chaturthi starts after it. Treat date separately from actual tithi-bound worship window; never fabricate overlap. Dec 2025 shows the maximum-duration hypothesis matches Drik while the earlier-partial reading of Dharmasindhu differs. This is not enough to conclude a universal Drik maximum-coverage rule. More unequal-partial cases and primary editions needed. Pithoragarh baseline at 1650m and actual production export require separate comparison.

## Implementation boundary
Annual offline diagnostic only: validated complete sunrise partitions, consecutive local dates, bounded single Chaturthi, positive/full/point evidence, source candidate and separate unique maximum-coverage candidate. Both absent only when the cycle is bounded between two Madhyahna windows. No public selectedDate. Existing shared review and public puja code remain unchanged. No browser dependency added.


## Follow-up: the unequal-coverage alternative has a textual basis

Purusharthachintamani of Vishnubhatta, Vinayaka-vrata discussion:
https://vishvasa.github.io/kalpAntaram/dharmaH/nibandhaH/viShNubhaTTaH/puruShArthachintAmaNiH/
(search द्वितीयमध्याह्नेऽधिकव्याप्तावेव). The passage interprets the Brihaspati injunction to permit the later day when its Madhyahna coverage exceeds the earlier day's. Dharmasindhu's general Chaturthi section retains the earlier day in equal or unequal partial coverage; its separate Bhadrapada Siddhivinayaka discussion explicitly records the alternative view of other authors, as seen in the Marathi translation https://www.transliteral.org/pages/z80503221024/view . These are not identical rules. The earlier-day interpretation and the greater-coverage interpretation are now separate review candidates. The source reading for monthly Vinayaka is still subject to scope and tradition approval. Do not equate raw maximum duration with the entire source rule: both-absent and equal partial cases use earlier, and both-full cases retain earlier regardless of seasonal window length. Full-over-partial remains the documented interpretation, not a claim that this exact wording appears in all sources.

Additional independent Swiss Ephemeris 2.10.03 Moshier calculations, same standard-horizon 0 m method as above:
| City and cycle | Earlier / later overlap minutes | Greater-coverage candidate | Reference |
|---|---:|---|---|
| New Delhi 4–5 Dec 2024 | 3.07 / 100.56 | 5 Dec | https://www.scribd.com/document/747192606/2024-Drik-Panchang-Gujarati-Festivals-v1-0-0-1 (reposted Drik Gujarati calendar, printed New Delhi heading; secondary copy, not independently authenticated); https://zodii.in/panchang/2024/december/5 |
| Hyderabad (17.385 N, 78.4867 E), 23–24 Jun 2031 | 141.85 / 148.31 | 24 Jun | https://www.drikpanchang.com/vrats/vinayaka-chaturthi-dates.html?lang=en&year=2031 (retrieved Hyderabad heading) |
| Samastipur (25.86 N, 85.78 E), 31 May–1 Jun 2033 | 31.65 / 118.67 | 1 Jun | https://www.drikpanchang.com/vrats/vinayaka-chaturthi-dates.html?year=2033 (retrieved Samastipur heading) |
| New Delhi 16–17 Nov 2023 | 34.79 / 2.28 | 16 Nov | Geometry-only fixture; same-city festival listing not confirmed. |

Direct New Delhi year pages with geoname-id=1261481 for 2023, 2024, 2031 and 2033 were inaccessible. The two future Drik comparisons therefore use their actual retrieved city headings and independently computed local solar geometry rather than treating them as Delhi data. Approximate city-centre coordinates and standard horizon are not exact provider observer settings; Hyderabad's difference is only about six minutes. No claim of universal agreement or a complete independent source validation. The test fixtures preserve central transitions and solar times, with synthetic exterior padding. No public date, runtime dependency or worship window changes.

## 6 December — proposed annual selection policy after #783
Owner requests following Drik Panchang where supported by a documented shastric rule, not copying dates. Apply the Purusharthachintamani reading in the direct annual scope (rule version 2); preserve diagnostic candidates and keep regular Bhadrapada Ganesha separate. The independently calculated Pithoragarh cycles choose 6 April 2030 (earlier full), 24 June 2031 (later partial 160.27 vs 140.20 minutes), 11 June 2032 (earlier full). Drik references corroborate these choices in Chakan, Hyderabad and Rewa respectively: https://www.drikpanchang.com/vrats/vinayaka-chaturthi-dates.html?lang=en&year=2030 ; https://www.drikpanchang.com/vrats/vinayaka-chaturthi-dates.html?lang=en&year=2031 ; https://www.drikpanchang.com/vrats/vinayaka-chaturthi-dates.html?time-format=12hour&year=2032 . Pithoragarh-specific year pages were not accessible; these are cross-city corroborations, not exact-city verification. No published dates or worship windows changed. Pending CI, historical regression and location-specific review before release.
