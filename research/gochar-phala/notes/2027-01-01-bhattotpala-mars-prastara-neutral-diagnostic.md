# Bhattotpala's Mars prastara: explicit neutral and natal frame (2027-01-01)

**Scope:** independent, research-only diagnostic for Bṛhajjātaka 9.3 and 9.8 as explained by Bhaṭṭotpala. It is not a replacement for standard binary BAV, SAV, Moon-transit/vedha, or any production rule; requires all eight natal signs and has no dependency on the public Moon-only feature.

## Direct page-image verification

Sitaram Jha edition, Sanskrit Vivṛti with Hindi explanation, Jyotish Prakashan. Directly inspected the Internet Archive page images, not just OCR. Printed pages are two less than the IA leaf index (the supplied report was off by one).

| Printed page | Scan | Evidence |
|---|---|---|
| 222 | [n224](https://archive.org/details/brihatjatakaofvarahamihiravivruttiofbhattolpalasitaramjha_202003_434_V/page/n224/mode/1up) | BJ 9.3 verse |
| 223 | [n225](https://archive.org/details/brihatjatakaofvarahamihiravivruttiofbhattolpalasitaramjha_202003_434_V/page/n225/mode/1up) | Each Mars contributor's favorable houses; Moon's tenth explicitly neither favorable nor unfavorable; parallel traditions also quoted |
| 230 | [n232](https://archive.org/details/brihatjatakaofvarahamihiravivruttiofbhattolpalasitaramjha_202003_434_V/page/n232/mode/1up) | BJ 9.8, natal source positions and signed cancellation |
| 231 | [n233](https://archive.org/details/brihatjatakaofvarahamihiravivruttiofbhattolpalasitaramjha_202003_434_V/page/n233/mode/1up) | Worked example INCLUDING previously unreadable Scorpio (1 bindu, 7 rekhas) and Cancer (4 each) |
| 232 | [n234](https://archive.org/details/brihatjatakaofvarahamihiravivruttiofbhattolpalasitaramjha_202003_434_V/page/n234/mode/1up) | Aquarius 3 bindus, 4 rekhas, eighth contributor neutral; one eighth adverse; 4/4 middling |
| 233 | [n235](https://archive.org/details/brihatjatakaofvarahamihiravivruttiofbhattolpalasitaramjha_202003_434_V/page/n235/mode/1up) | Lagna or Moon and explicit natal-time answer; attributed Devakīrti/Yavaneśvara quotations |
| 234 | [n236](https://archive.org/details/brihatjatakaofvarahamihiravivruttiofbhattolpalasitaramjha_202003_434_V/page/n236/mode/1up) | Continued quotations including Satya; Sanskrit commentary distinguishes natal dignity from strength at the time of result; Hindi explanatory paragraph instead phrases certain conditions as transit, not silently conflated |

Independent [digital Sanskrit commentary](https://vishvasa.github.io/jyotiSham/observation/history/hindu/prakIrNam/varAhamihiraH/bRhajjAtakam/bhaTTotpala-jagachchandrikA/01/) corroborates the reading. The exact standalone works of quoted authorities have not been independently established.

## VERIFIED bounded calculation

The Sanskrit commentary explicitly treats the Moon's tenth-from-natal-Moon cell as neutral in Mars's example; other unspecified Mars cells are adverse under this selected reading. The alternative cited Saurya view includes Moon's tenth as favorable, hence do not alter another tradition's BAV table. Rashi numbers 1=Aries through 12=Pisces; relative counting is inclusive. The positive relative houses are:

| Natal contributor | Bindu houses |
|---|---|
| Sun | 3,5,6,10,11 |
| Moon | 3,6,11 (10 neutral) |
| Mars | 1,2,4,7,8,10,11 |
| Mercury | 3,5,6,11 |
| Jupiter | 6,10,11,12 |
| Venus | 6,8,11,12 |
| Saturn | 1,4,7,8,9,10,11 |
| Lagna | 1,3,6,10,11 |

All eight contributors are required even where one is neutral. Signed net is bindus minus rekhas, denominator remains EIGHT, not count of nonneutral cells. For the printed example: Pisces ascendant and Venus, Aries Sun, Taurus Moon and Mercury, Cancer Jupiter, Libra Saturn, Capricorn Mars.

| Rashi | Bindu | Rekha | Neutral | Net / 8 |
|---|---:|---:|---:|---:|
| Aries | 3 | 5 | 0 | -2/8 |
| Taurus | 3 | 5 | 0 | -2/8 |
| Gemini | 3 | 5 | 0 | -2/8 |
| Cancer | 4 | 4 | 0 | 0/8 |
| Leo | 5 | 3 | 0 | 2/8 |
| Virgo | 2 | 6 | 0 | -4/8 |
| Libra | 5 | 3 | 0 | 2/8 |
| Scorpio | 1 | 7 | 0 | -6/8 |
| Sagittarius | 2 | 6 | 0 | -4/8 |
| Capricorn | 5 | 3 | 0 | 2/8 |
| Aquarius | 3 | 4 | 1 | -1/8 |
| Pisces | 3 | 5 | 0 | -2/8 |

Total = 39 bindus + 56 rekhas + 1 neutral = 96 slots. This is not the same as forcing every cell into binary BAV or a normalized seven-cell score.

## Natal-frame finding and boundaries

Page 233 Sanskrit explicitly answers the question of natal versus transit placement with “जन्मकालिकमेव तत्”; the two alternatives are “लग्नाच्चन्द्राद्वा”. The diagnostic reports each natal upachaya reference separately, with no conflict resolution, strength multiplier or final phala. No evidence is supplied here for automatically resolving a conflict between the two frames, applying the same ternary pattern to other grahas, replacing Phaladīpikā 23.10, or overriding vedha, BAV/SAV, dignity or combustion. Page 233 also discusses differences between ashtakavarga and ordinary gochar, including a quoted yatra passage on vedha; it is not a universal cancellation rule for all sources. That scope remains open.

## Tests

Added isolated research fixtures with all twelve printed rows (Scorpio now directly verified), 1,152 relative placements, all 12 rotations, nonneutral/neutral cancellation, fixed denominator, natal-reference disagreement and invalid input checks. Node 24 combined suite passed 13 tests locally. No production imports, UI or private repository changes.
