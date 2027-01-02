# Brihat Jataka 9.2 and 9.5: Jupiter/Moon collation follow-up (2027-01-02)

## Evidence and decision

Independently inspected the page images below (not OCR alone), following the owner's supplied collation. The existing Varahamihira/Bhattotpala base-profile cells already agree with these sources. No change to the calculation table is necessary.

| Witness | Printed page / scan | Evidence |
|---|---|---|
| Achyutananda Jha, Vimala | [166/n185](https://archive.org/download/htIQ_brihat-jatakam-of-varaha-mihira-commentary-by-acchyutanand-jha-chowkhamba-sanskr/page/n185.jpg) | 9.2, Sanskrit, Hindi prose and positive grid: Moon from Mercury includes fifth, excludes second; all eight relative houses. |
| Same | [170/n189](https://archive.org/download/htIQ_brihat-jatakam-of-varaha-mihira-commentary-by-acchyutanand-jha-chowkhamba-sanskr/page/n189.jpg), [171/n190](https://archive.org/download/htIQ_brihat-jatakam-of-varaha-mihira-commentary-by-acchyutanand-jha-chowkhamba-sanskr/page/n190.jpg) | 9.5 and positive/negative grids: Jupiter from Mars seventh positive, fifth negative; Jupiter's own second positive and fifth negative. Printed Sanskrit reads dāya; chart and prose are the controlling clarification, not a silent substitution of dāra. |
| V. Subrahmanya Sastri, second edition, Gunakara parallel | [200/n234](https://archive.org/download/BrihatJataka2ndEd.ByVSubrahmanyaSastri/page/n234.jpg), [201/n235](https://archive.org/download/BrihatJataka2ndEd.ByVSubrahmanyaSastri/page/n235.jpg) | Original verse prints dāya. Translation enumerates all seven Mars-relative houses and all eight self-relative houses; Gunakara's sva-kendra-āgama-mriti independently gives 2, 1/4/7/10, 11, 8. |
| Sitaram Jha Vivriti | [226/n228](https://archive.org/download/brihatjatakaofvarahamihiravivruttiofbhattolpalasitaramjha_202003_434_V/page/n228.jpg); earlier direct image [225/n227](https://archive.org/download/brihatjatakaofvarahamihiravivruttiofbhattolpalasitaramjha_202003_434_V/page/n227.jpg) | Main exposition and subsequent parallel-source discussion are distinct. Rechecked p.226 directly. |
| Bhattotpala digital Sanskrit (2009 edition transcription) | [Chapter sequence, 9.2 and 9.5 passages](https://vishvasa.github.io/jyotiSham/observation/history/hindu/prakIrNam/varAhamihiraH/bRhajjAtakam/bhaTTotpala-jagachchandrikA/01/) | Text cross-check; garbled numbers not independent image evidence. |

**VERIFIED (selected base rule):** Jupiter ← Mars = 1,2,4,7,8,10,11; Jupiter ← Jupiter = 1,2,3,4,7,8,10,11; Moon ← Mercury = 1,3,4,5,7,8,10,11. Jupiter total 56 and Moon total 49 remain intact. A total alone is not sufficient to establish the individual houses; these direct numerical tables and Gunakara substantiate them.

**CORROBORATED:** Satya's quoted comparison uses the Mercury-relative Moon list for Jupiter's own list; the target and contributor differ, not an alternative reading of the same contributor. The 9.2 quoted Chandrashtakavarga exclusion list contains *pañcama* in the digital commentary, whereas the 9.5 quotation omits it, matching the base Moon list. This suggests a textual irregularity, not sufficient to prove that it is a printer's error rather than a variant in the transmitted quotation. Do not alter that quotation.

**Correction/remaining qualification:** p.226 has three consecutive 2-versus-5 comparisons (Jupiter's own, Sun-relative, Mars-relative), not only a self-relative comparison. The Satya correspondence identifies the first one; the two succeeding comparisons are distinct. The exact subject of the later passive *evaṃ saptamasthānaṃ nāṅgīkṛtam* is not definitively settled: it follows a Yavaneshvara quotation but also an explicit statement about Varahamihira accepting the second. It may describe the parallel tradition, or contain a transmitted inconsistency. The base seventh is confirmed independently; neither the commentary's grammar nor the archetypal dāya/dāra reading is conclusively solved. No alternate table is activated.

## Additional direct-scan leads (not yet collated)

The owner's report cites 1934 Sitaram Jha pp.139–140 (n156–157), 1983 pp.194–195 (n203–204), and the earlier Moon passages. Those two further editions were supplied as reported evidence; their exact page images were not independently re-examined here. Independent manuscript/early print targets identified from Archive catalogue metadata:
- [Gurukul Kangri Ashtaka Varga Adhyaya collection](https://archive.org/details/HJFi_iti-brihat-jataka-by-bhattotpala-ashtaka-varga-adhyaya-and-muhurta-darpana-sansk)
- [Sharat Chandra Shastri collection, Vivritti or Tika, catalogued 1870](https://archive.org/details/Tqoc_brihat-jatak-vivritti-or-tika-of-utpal-1870-sharat-chandra-shastri-collection)
- [1864 lithograph, Laghu Parashari and Brihat Jataka Vivriti](https://archive.org/details/ugln_laghu-parashari-and-brihat-jataka-vivriti-sanskrit-jyotisha-pothi-lithograp)

Unresolved: exact manuscript reading/subject and independent Yavaneshvara original, plus source-specific alternate profiles. The seven-graha ternary research model stays distinct from standard binary BAV and the Moon-sign-only MVP.

## Implementation / regression

The base table already implements all three independently confirmed rows in the seven-graha diagnostic. Added a regression against the independently transcribed Vimala charts (three synthetic, non-identical natal-sign vectors, full twelve-sign Moon and Jupiter totals, explicit contributor checks including wraparound). The vectors are computational test data, not real birth charts; no claim of external ephemeris or prediction validation. Ten focused Node tests passed locally, including the previous five Mars tests and the seven-graha 8064-relative-placement test. No private repository/CI, production change, or new default.
