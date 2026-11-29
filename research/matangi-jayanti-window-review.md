# Matangi Jayanti — independent ritual-window review

29 November 2026. Follow-up to #546, #592, #594. Research only.

## Evidence and competing hypotheses

- Shri Parv Prakashika 2025–26, printed p.11, Vaishakha Shukla: https://manglajyotish.in/images/Shri%20Parv%20Prakashika%202025-26.pdf . Extracted text lists Parashurama on 29 Apr, Akshaya Tritiya and Matangi on 30 Apr. PDF screenshot retrieval failed, so this is text evidence, not visual verification.
- Drik Panchang New Delhi April 2026 calendar: https://www.drikpanchang.com/festivals/month/festivals-april.html . Parashurama/Akshaya 19 Apr, Matangi 20 Apr. Drik Raipur 2026 also gives 20 Apr: https://www.drikpanchang.com/hindu-goddesses/parvati/mahavidya/matangi/jayanti/goddess-matangi-jayanti-date.html?time-format=24hour&year=2026 .
- Drik Dehradun 2027: https://www.drikpanchang.com/hindu-goddesses/parvati/mahavidya/matangi/jayanti/goddess-matangi-jayanti-date.html?lang=hi&year=2027 . Matangi 9 May; Tritiya 8 May 11:42–9 May 09:03 IST. Consistent with Udaya, not ordinary fourth-fifth Aparahna on 9 May.
- PanchangTime Delhi: https://panchangtime.com/festivals/matangi-jayanti ; Prayagraj: https://panchangtime.com/festivals/matangi-jayanti/prayagraj . Dates 2026 Apr 20, 2027 May 9, 2028 Apr 27, 2029 May 16, 2030 May 5, 2031 Apr 24 (Prayagraj). Different locations; ephemeris independence not established.
- Adyatithi https://adyatithi.github.io/tithi/trtiya/ and Jyotisham Bengaluru 2022 https://jyotisham.github.io/jyotisha/output/sahakAra-nagar-bengaLUru/MULTI_NEW_MOON_SIDEREAL_MONTH_ADHIKA_AMAANTA__CHITRA_AT_180/gregorian/2000s/2020s/2022_monthly/2022-05/2022-05-03/ give Raja-Matangi Aparahna/Purvaviddha. The latter cites Kielhorn (1897) and Ashtanga Panchangam; original Matangi-specific textual passage not verified. Do not claim that this rule is universal or transfer a Raja-Matangi convention to all Matangi worship.

The shared month/paksha/tithi is Vaishakha Shukla Tritiya. The 2026–27 dates discriminate between sunrise and afternoon hypotheses, but do not establish the tie, Kshaya, Adhika, or source-precedence rules. Preserve existing approved public dates and links. No guessed Sanskrit quotation.

## Code

matangi-jayanti-review.mjs computes unique sunrise coverage and positive overlap in the fourth of five daylight divisions (earlier candidate when both covered, diagnostic only). Complete contiguous sunrise partitions, a bounded single Tritiya cycle, regular month and Shukla metadata are required. Missing/inexact input fails closed. It always retains candidateDate:null and publishable:false; its variants are not public dates. Annual Vaishakha component review uses it. No new global Udaya fallback permission.

Next: reproduce annual 2026–2031 local evidence, verify original sources for Raja-Matangi/Matangi identity and karmakala, compare same-city traditional printed references, resolve tie and no-overlap cases. Keep Yugadi separate under #545.


## Owner-selected ordinary Tithi convention

The project owner clarified on 29 November that Matangi Jayanti is observed by tithi without a prescribed special karmakala. Therefore the annual review explicitly uses regular-udaya: Shuddha Vaishakha Shukla Tritiya with exactly one verified sunrise match. Aparahna remains historical comparative evidence and never controls this decision. A complete one-to-three-partition cycle is required; zero or multiple sunrise matches remain manual review until the applicable Kshaya/Vriddhi rule is independently established. The annual adapter reuses the existing documented one-minute scanner cursor normalization. This is an explicit project review policy, not a verified Matangi-specific Sanskrit injunction; no published date changes or public activation. Real 2030 and synthetic boundary regression tests must pass.
