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
