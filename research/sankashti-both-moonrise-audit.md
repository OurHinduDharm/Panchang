# Sankashti Chaturthi — both-moonrise decision audit

29 November 2026. Issue #546. Supplement research/sankashti-moonrise-exception-2030.md; the neither-moonrise rule is already in main and remains unchanged.

## Primary-text decision

Dharmasindhu, first pariccheda, Chaturthi-nirnaya, tenth uddesha:
https://whm.cdsharma.in/dharma-nirnay?g=ds&p=3&t=path
The Sanskrit transcription specifies both moonrises: Tritiya-yuta; neither moonrise: Para. See also Marathi rendering https://www.transliteral.org/pages/z80422023632/view. Thus the sole covered day is chosen, both covered -> earlier, neither covered -> later. This is a festival-specific rule, not a global tithi fallback. Original printed facsimile has not been rechecked in this PR.

## Independent scan (reproducible)
Run research/sankashti-moonrise-scan.py using Python, pyswisseph 2.10.03 and scipy. Apparent geocentric longitude difference 216–228 degrees; standard Swiss rise model at zero metre elevation, IST, civil dates labelled by their local sunrise. Scan 2000-01-01 through 2040-12-31, 507 Chaturthi starts; count moonrises within half-open tithi. These are calculated geometries, not a claim of agreement for every published festival.

| Observer | One | Both | Neither |
|---|---:|---:|---:|
| Delhi (28.6139 N, 77.209 E) | 456 | 8 | 43 |
| Pithoragarh (29.5828 N, 80.2182 E) | 454 | 9 | 44 |

Delhi both-covered cases: 24 Oct 2002, 6 Jan 2007, 12 Apr 2009, 9 Dec 2014, 3 Jun 2026, 23 May 2027, 8 Aug 2028, 17 Feb 2033 (earlier date). Pithoragarh has location-dependent differences, including 17 Mar 2025 and 28 Jul 2029. Terrain and nonzero elevation not modelled. Boundaries near a moonrise require separate scrutiny.

## Delhi reference cross-check
| Tithi scenario | Rule candidate | Drik reference |
|---|---|---|
| both | 3 Jun 2026 | https://www.drikpanchang.com/vrats/sankashti-chaturthi-dates.html?year=2026 |
| both | 23 May 2027 | https://www.drikpanchang.com/vrats/sankashti-chaturthi-dates.html?year=2027 |
| neither | 24 Feb 2027 | same 2027 listing |
| neither | 21 Apr 2030 | https://www.drikpanchang.com/panchang/month-panchang.html?date=21%2F04%2F2030&time-format=24hour |
| neither | 10 Oct 2025 | https://www.drikpanchang.com/vrats/sankashti-chaturthi-dates.html?year=2025 |

All five date samples agree with the source rule at the stated model and location. No Drik times are fed into the resolver.

## Implementation

The new both-covered branch requires two consecutive dates, chronological known moonrises, one continuous Krishna Chaturthi covering both and no conflicting tithi overlap. Reject gaps and inconsistent data. It is review-only: selected candidate is not publication approval. Tests use the independently calculated 2026 Delhi case (seconds truncated), plus split interval, reversed input, gap and conflicting synthetic variants. Existing neither-covered behavior and public cards are unchanged. The full annual production adapter, altitude and historical reference coverage are not independently verified by this scan.
