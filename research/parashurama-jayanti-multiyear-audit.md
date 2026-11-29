# Parashurama Jayanti — independent 2000–2050 audit (review only)

29 November 2026. Part of #546 / PR #591. This is independent research evidence, not a production date table or permission to publish. The owner has agreed to prefer Dharmasindhu and keep Akshaya Tritiya and Parashurama Jayanti independent, subject to verification.

## Source evidence
- Dharmasindhu, second pariccheda, Vaishakha: https://whm.cdsharma.in/dharma-nirnay?g=ds&p=9&t=path ; Marathi translation https://www.transliteral.org/pages/z80422071133/view . First night yama determines date, later day if both have partial coverage; worship/arghya separately in Pradosha. Digital transcription, not a printed original facsimile.
- Nirnayasindhu, second pariccheda: https://www.transliteral.org/pages/z130524062437/view . Different Pradosha/otherwise-earlier wording, not treated as identical.
- Shri Lal Bahadur Shastri National Sanskrit University Panchang 2082, printed page 75 (PDF page 77): https://www.slbsrsv.ac.in/sites/default/files/Panchang_2025-26.pdf#page=77 . Visually checked page: 29 Apr 2025 Jayanti and 30 Apr Akshaya Tritiya, explicitly quoting Dharmasindhu first-yama and Nirnayasindhu Purvahna. Strong external published evidence for separate decisions.
- Drik Panchang Nashik 2012: https://www.drikpanchang.com/calendars/hindu/hinducalendar.html?year=2012 (location may vary with default; observed Nashik, 24 Apr).
- Drik Panchang New Delhi 2027: https://www.drikpanchang.com/dashavatara/parashurama/parashurama-jayanti-date-time.html?lang=en&year=2027 (8 May, Akshaya 9 May).
- PanchangTime Varanasi: https://panchangtime.com/festivals/parashurama-jayanti/varanasi (2027-05-08, 2028-04-27, 2029-05-16, 2030-05-05, 2031-04-24). Independent publisher, underlying ephemeris independence not established.
- Udyog Jyotish: https://udyogjyotish.com/en/festivals/parshuram_jayanti (2027-05-08).
- Same-city traditional printed references (Ganesh Martand, Taraprasad) and Pithoragarh-specific Drik Panchang records remain outstanding; comparisons from other cities are not same-location validation.

## Independent calculation
Executed with Python pyswisseph 2.10.03 Moshier (geocentric apparent ecliptic longitude), scipy brentq. Lahiri sidereal solar sign only for month identification. Search March–July new moons; regular Vaishakha is the lunation starting with sidereal solar sign Aries and ending in a different sign. Root-find elongation 24 and 36 degrees. Local standard apparent sunrise/sunset via swe.rise_trans, 0 m, pressure 0 (automatic), 15 C; IST. Compute intersection of Tritiya with sunset to sunset + (next sunrise - sunset)/4. If both windows intersect select later; no fallback. Not a validation of adhika observance rule. Not the production JS engine.

Pithoragarh 29.5828 N, 80.2182 E. 51/51 years gave candidate dates under these assumptions, 5 both-night years. Data is for audit/regression only; never hardcode into production.

| Year | Tritiya start IST | Tritiya end IST | First-yama match(es), minutes | Selected MM-DD |
|---|---|---|---|---|
|2000|05-06 03:39:39|05-07 00:33:01|05-06 158.28|05-06|
|2001|04-25 19:40:07|04-26 18:31:06|04-25 104.22|04-25|
|2002|05-14 17:50:02|05-15 17:58:46|05-14 155.79|05-14|
|2003|05-03 22:51:49|05-05 01:09:00|05-04 159.25|05-04|
|2004|04-21 22:27:58|04-23 00:47:37|04-22 163.56|04-22|
|2005|05-10 15:21:53|05-11 16:40:01|05-10 156.98|05-10|
|2006|04-29 20:56:52|04-30 19:38:11|04-29 28.40; 04-30 53.29|04-30|
|2007|04-19 09:40:21|04-20 06:25:06|04-19 165.08|04-19|
|2008|05-07 10:07:50|05-08 06:33:48|05-07 157.90|05-07|
|2009|04-27 03:52:27|04-28 01:07:24|04-27 161.67|04-27|
|2010|05-16 04:10:20|05-17 02:30:26|05-16 155.15|05-16|
|2011|05-05 15:14:46|05-06 16:07:22|05-05 158.86|05-05|
|2012|04-23 18:00:43|04-24 20:36:19|04-23 163.14; 04-24 114.85|04-24|
|2013|05-12 10:18:53|05-13 12:47:58|05-12 156.31|05-12|
|2014|05-01 11:23:13|05-02 12:03:35|05-01 160.23|05-01|
|2015|04-20 19:02:35|04-21 17:05:45|04-20 140.62|04-20|
|2016|05-08 17:51:20|05-09 14:52:20|05-08 157.55|05-08|
|2017|04-28 10:29:12|04-29 06:55:57|04-28 161.27|04-28|
|2018|04-18 03:45:20|04-19 01:29:58|04-18 165.36|04-18|
|2019|05-07 03:18:06|05-08 02:17:10|05-07 158.14|05-07|
|2020|04-25 11:52:12|04-26 13:23:14|04-25 162.32|04-25|
|2021|05-14 05:39:06|05-15 08:00:09|05-14 155.66|05-14|
|2022|05-03 05:19:11|05-04 07:33:29|05-03 159.47|05-03|
|2023|04-22 07:49:44|04-23 07:47:57|04-22 163.81|04-22|
|2024|05-10 04:18:27|05-11 02:50:37|05-10 156.85|05-10|
|2025|04-29 17:31:36|04-30 14:12:30|04-29 160.86|04-29|
|2026|04-19 10:49:46|04-20 07:28:00|04-19 164.92|04-19|
|2027|05-08 11:43:16|05-09 09:03:43|05-08 157.77|05-08|
|2028|04-27 01:47:52|04-28 01:28:12|04-27 161.52|04-27|
|2029|05-15 22:20:15|05-16 23:20:50|05-16 155.03|05-16|
|2030|05-05 00:50:45|05-06 03:27:28|05-05 158.72|05-05|
|2031|04-24 00:27:07|04-25 02:13:33|04-24 162.98|04-24|
|2032|05-11 18:24:15|05-12 18:55:05|05-11 156.50; 05-12 2.09|05-12|
|2033|05-01 02:38:33|05-02 00:33:47|05-01 160.08|05-01|
|2034|04-20 17:25:17|04-21 13:56:18|04-20 164.49|04-20|
|2035|05-09 18:23:44|05-10 14:51:47|05-09 157.41|05-09|
|2036|04-28 11:38:08|04-29 09:29:28|04-28 161.11|04-28|
|2037|04-17 23:34:16|04-18 23:56:29|04-18 165.20|04-18|
|2038|05-06 18:55:44|05-07 20:33:17|05-06 151.49; 05-07 103.78|05-07|
|2039|04-25 19:42:52|04-26 22:20:31|04-25 101.46; 04-26 162.17|04-26|
|2040|05-13 12:02:28|05-14 14:10:58|05-13 155.85|05-13|
|2041|05-02 15:03:52|05-03 14:52:13|05-02 159.69|05-02|
|2042|04-22 01:21:26|04-22 22:45:58|04-22 163.65|04-22|
|2043|05-11 01:18:35|05-11 21:56:00|05-11 156.72|05-11|
|2044|04-29 18:50:21|04-30 15:31:40|04-29 155.16|04-29|
|2045|04-19 11:03:55|04-20 09:33:15|04-19 164.75|04-19|
|2046|05-08 09:14:31|05-09 09:03:18|05-08 157.63|05-08|
|2047|04-27 14:52:11|04-28 16:58:05|04-27 161.75|04-27|
|2048|05-15 07:32:00|05-16 10:09:25|05-15 155.21|05-15|
|2049|05-04 07:21:43|05-05 09:00:16|05-04 158.94|05-04|
|2050|04-23 12:14:37|04-24 11:19:04|04-23 163.22|04-23|

## 2032 boundary (0 m)
Pithoragarh 12 May (2.09 min), Varanasi 12 May (20.61 min), Almora/New Delhi/Mumbai 11 May (no later first-yama coverage). Repeat with production horizon/elevation conventions and exact source city; do not assume same day everywhere.

## Remaining release gates
- Reproduce with production JS engine and real annual interval inputs; add explicit first-yama-only and boundary regression cases. Compare separate Pradosha overlap rather than assume whole puja window is Tritiya.
- Resolve neither-night case, adhika observance and exact Pradosha definition independently; retain conservative review status if evidence is missing.
- Split Akshaya and Parashurama cards without disturbing Yugadi/Matangi decisions, descriptions or article links. No English calendar dates in runtime rules.
- Record external references for additional historical and future years with exact place and horizon. Fresh CI / CodeQL and integration checks before publication.
