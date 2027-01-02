# Phaladīpikā 26.6: Ojha's directly inspected Hindi commentary witness
Date: 2027-01-01. Research only; no rule activation.

## Witness
- Gopesh Kumar Ojha, *Phaladīpikā / Bhāvārthabodhinī* (Motilal Banarsidass, Hindi commentary), DLI scan [in.ernet.dli.2015.292174](https://archive.org/details/in.ernet.dli.2015.292174). DLI metadata labels the copy 1946, but prior bibliography identifies the 1969 first edition; the edition-date claim is not inferred from this particular page alone.
- **Direct page image independently inspected:** [printed page 625, page n625 JPEG](https://archive.org/download/in.ernet.dli.2015.292174/page/n625.jpg); [reader location](https://archive.org/details/in.ernet.dli.2015.292174/page/n625/mode/1up). Independently located in the DLI DjVu XML/OCR stream, then actually rendered and read the page image, not just catalogue/OCR.
- The Sanskrit 26.6 retains the word beginning **प्राप्तिगै–** in the relevant last pāda. The Hindi table printed below is unambiguous:

| बुध के शुभ गोचर स्थान | 2 | 4 | 6 | 8 | 10 | 11 |
|---|---:|---:|---:|---:|---:|---:|
| वेध स्थान | 5 | 3 | 9 | 1 | 8 | 12 |

This is new direct evidence for the Hindi commentary's interpretive **11→12** choice, alongside the already logged Sastri translation and Nārada parallel. A modern commentator retaining the Sanskrit word while interpreting the pair as 12 does not establish a corrected Sanskrit reading or demonstrate that the author's 1.15 terminology referred to 12. The literal printed-word candidate 11 therefore remains an unresolved Phaladīpikā textual issue; no sixth pair is added in the 1950 baseline fixture.

The same page's preceding Hindi commentary also includes Rāhu/Ketu among possible blockers for Mars and Saturn, while keeping the Sun–Saturn exception. This is a commentary-specific scope statement, not proof of a complete node policy in Phaladīpikā 26.3–8. It is **not** imported into the seven-visible-graha profile.

## Software applicability and evidence statuses
- **VERIFIED direct image:** Ojha p.625 Sanskrit word and numerical 6-pair Hindi table.
- **CORROBORATED:** Interpretive traditional Mercury sixth pair 11→12 across independently inspected Ojha and previously logged Sastri/Nārada/Muhūrta Cintāmaṇi witnesses.
- **UNRESOLVED:** Authorial emendation/prāpti reading, classical full node scope, pre-1937 Grantha witnesses, and final production policy. Preserve both candidates and keep `vedhaPairs` at 35 resolved pairs.
- The new research-only evaluator implements just the 35 finite pairs and their four named exceptions in the existing restricted seven-graha dataset. Absent data returns insufficient evidence unless a known genuine blocker establishes obstruction; an exemption cannot hide another blocker. Missing Mercury pair never yields a green result; not-listed houses are not called bad. No BAV, prediction, reversal, time calculation, UI or release is approved.
- Reproducible test command: `node --test research/gochar-phala/fixtures/*.test.mjs`. The evaluator's cases cover 1,008 placements, 2,520 individual blocker placements across 420 pair mappings, 216 exempt cases, all 48 exempt-plus-real-blocker combinations, invalid/incomplete input, and unresolved Mercury.
