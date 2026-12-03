# Janma Nakshatra knowledge catalogue — schema v1

The Blogger V5 HTML uses a single lazy-loaded `data/janma-nakshatra-knowledge.json` (GitHub Pages → jsDelivr → raw main). The name catalogue remains separate. Birth calculations do not depend on the network. The JSON is cached in memory only for the current page. The complete file is fetched once and only the selected record is rendered.

Publication gate: top-level `status: "approved"` only after core fields have been independently audited; otherwise the page declines to display the catalogue, with a retry action. Never change this flag merely to pass UI tests. Keep `schemaVersion: 1` for additive updates. All 27 records must be in zero-based index order, all four padas match the existing naming table, 800 arcminutes per nakshatra and 200 per pada, consecutive from 0 to 21600. Existing birth, deity, dasha, source and traditional fields are stable. Do not copy the catalogue into the Blogger HTML.

## Add new material without editing HTML

Use optional `records[i].sections` for a particular nakshatra; use top-level `commonSections` for shared material (e.g. Abhijit note). Each section has a title, approval status, sourceKeys and any of rows, paragraphs or verses. The keys must refer to entries of the top-level sources object with an HTTPS URL and title.

Illustrative schema, not actual shastric evidence:

```json
{
  "title": "नक्षत्र मन्त्र",
  "status": "draft",
  "sourceKeys": ["vedicText"],
  "rows": [["ऋषि", "सत्यापन शेष"]],
  "paragraphs": ["सत्यापित विवरण यहाँ आएगा।"],
  "verses": [{"sanskrit": "मूल पाठ", "meaning": "हिन्दी भावार्थ", "reference": "ग्रंथ, अध्याय और श्लोक"}]
}
```

Only `status: "approved"` sections with existing source keys and displayable content render. Draft sections stay hidden; no placeholders for missing fields. Text is rendered via textContent, not injected as HTML. Avoid inventing meanings or combining source traditions. All new fields (mantra, tree, pada-specific birth descriptions, ritual guidance, other classifications) should use this extension contract rather than adding ad hoc properties which older frontends cannot render. Separate textual birth predictions from modern medical/career claims; do not infer social caste or guaranteed results. Dasha lord's full duration is not the birth dasha balance.

The Blogger V5 fragment was locally exercised against synthetic approved and draft fixtures: 27 profile choices, lazy single fetch with fallback, approved extensions, draft/source-key gating, text-only display, reverse name-letter lookup, birth-calculation auto profile selection, name search, 360px viewport, error/retry. This was not a live CDN/Blogger test and not a source audit. The actual JSON naming table was checked against the repository naming table (all 108 match). The Blogger fragment is supplied separately; PR #713 is not a publication authorization. Complete primary-text audit and exact-head CI/CodeQL before merging; then test actual deployed file and publish Blogger.
