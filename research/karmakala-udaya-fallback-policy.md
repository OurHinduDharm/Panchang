# कर्मकाल एवं उदया तिथि — सामान्य समीक्षा नीति

29 November 2026. Follow-up to #546, #591, #592 and #593.

1. Determine the festival-specific lunar month, paksha, tithi and prescribed local karmakala. Verify actual tithi overlap and any prescribed minimum duration or vedha.
2. If only one day qualifies, apply that observance's specific rule, including explicit exceptions. If both qualify, apply its source-specific earlier/later and vedha rules, not a universal tie-break.
3. If neither qualifies, first search the observance-specific no-coverage exception and relevant general shastric provisions. Distinguish a genuinely empty karmakala from missing/contradictory data.
4. In the absence of a settled exception, record a unique sunrise-bearing target tithi as a proposed Udaya fallback for source review, only with a complete consecutive local sunrise partition, a witnessed continuous tithi cycle, and zero overlap in both prescribed windows. If no unique candidate exists, retain manual review. The generic diagnostic is not a shastric authority or an automatic public rule.
5. No Gregorian date override, no guessing with missing data, no global promotion. Explicitly verified observance-specific rules take precedence. Existing published dates are unchanged.

## Parashurama Jayanti

Dharmasindhu's first night yama and the separate Pradosha worship evidence remain the explicit source preference. The scope of Nirnayasindhu's "अन्यथा पूर्वैव" and the cited Bhavishyapurana passage needs further textual verification; do not assume that the absence of both first-yama overlaps proves either earlier or later day is shastrically mandatory. A later sunrise-bearing Tritiya is a reasoned review candidate, not a published result. The Kalashtami analogy motivates checking actual ritual-window overlap; its own special rule is not transplanted to Parashurama.

Existing research: research/vaishakha-tritiya-component-review.md and research/parashurama-jayanti-multiyear-audit.md. The conversation reported an additional 1950–2050 independent scan with no double-absence in the sampled Indian locations; raw results of that scan are not part of this PR and should be retained/reproduced before treating it as release evidence.

Implementation: karmakala-udaya-review.mjs; diagnostic field udayaFallbackReview in explicit Parashurama resolver and annual/component review. It never sets selectedDate or publishable. Other festivals are not changed by this PR.


## Explicit opt-in and exclusions

Only the Parashurama Dharmasindhu review policy is allowlisted at present. The diagnostic requires an exact rule ID and policy key, target index, regular Vaishakha and Shukla paksha; missing or contradictory month metadata fails closed. Do not enable Pitru-karya, Ekadashi/Arunodaya-vedha, Pradosha, Nishitha (Janmashtami/Shivaratri), or any other observance by default. Their own special karmakala and exceptions must be decided independently; no automatic fallback even for an allowlisted rule. New policies require explicit source and month/vedha review and regression tests.

A pure Kshaya tithi with no sunrise overlap is not eligible for a Udaya candidate. The check uses the actual half-open tithi interval at both sunrises, not the second date by assumption. A valid astronomical absence does not guarantee a valid alternative. Gemini's suggested guardrails are incorporated as software safeguards, not as an independent verification of Sanskrit sources.
