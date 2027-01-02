# Panchang CI scope and regression policy

## Audit baseline (2027-01-02)

PR #1262's Validate Panchang feature run 53241305069 completed in about 8m 38s. The complete JavaScript suite ran 1,934 tests in 474 seconds; 1,933 passed and one navigation assertion failed. The slowest observed individual evidence checks were several years of independent festival-date regeneration/reference comparison (one about 193s). These checks are valuable regressions, not obsolete tests.

## Selection and execution

- Always run the repository-layout check, syntax checks, and scope-selector self-test for the primary validation workflow. The separate private-material release guard remains unchanged.
- Only modified paths on the exact reviewed presentation/navigation allowlist in `scripts/select-validation-scope.mjs` qualify for the focused profile. The profile includes dedicated Blogger navigation, footer, widget-link, public reference and HTML checks. Shared runtime code, calculations, data, security logic, dependencies, tests, CI, unknown paths, additions/deletions/renames, invalid or unavailable diff and manual runs remain full.
- Full validation retains every top-level `tests/*.test.mjs` file. Run the seven fast presentation/link files and two scope/partition files first (before the astronomy setup); the remainder is split across four standard public runners using deterministic whole-file timing-weighted sharding. The inventory partition test proves no missing or duplicate files, newly added tests default to full coverage, and missing mandatory preflight files fail closed. It additionally retains the real-engine smoke and planetary direction tests. A final gate requires initial validation and all selected shards to succeed; skipped shards only count as acceptable for the explicit focused profile. A failing or canceled selected shard must not be treated as a pass.
- Cancel superseded PR runs of the changed workflows, scoped to the workflow and PR; do not cancel unrelated PRs, manual runs, push or scheduled runs. Specialized path-filtered research/calculation, browser and security checks are not deleted or silently moved off PRs.
- No live-release, deployment, publication, source-approval or branch-protection rule changes.

## Follow-up audit

Compare wall-clock completion, per-shard timing, test counts, failed checks, and total runner time on the first full run. Sharding is expected to reduce wall time, not necessarily compute usage. Timing weights are scheduling hints, never inclusion rules. Retain all tests unless a specific duplicate is proved equivalent by test logic, inputs and failure mode. Before making any workflow required, verify the actual check context and ensure it always reports on PRs targeting main; path-filtered workflows should not be individually required if skipped runs would leave checks pending. Do not waive failing checks to merge faster.

## 2 January timing/dependency follow-up

Merged baseline #1263: latest exact-head run 53244293729 succeeded including the validation gate. Its full workflow wall-clock was 308 seconds, versus the earlier 518-second sample on #1262 (different PR revisions, so not a controlled benchmark). The earlier fully passing run 53243125414 had four remainder jobs of roughly 26, 362, 55 and 101 seconds; the latest was roughly 27, 280, 39 and 102 seconds. Both had 1,893 remainder assertions passing plus separate early tests. Two large whole files landed in shard 2, while other runners completed much earlier.

The sampled slow test titles were matched to source file contents. The weights represent rounded sums of identifiable subtest times in the two complete runs, taking the larger observation; they are not measured individual file wall time. The two dominant files are direct annual scope (~349 relative seconds) and local future calendar (~303); extension-boundary tests (~100) include dynamically named annual cases. No test logic is removed. The partition self-test verifies exact union and separation of the two largest files; every unmeasured/new file receives a positive default weight. Recalibrate only after reviewing future completed job timings.

| Test file/group | Observed weight | Decision |
|---|---:|---|
| `direct-annual-scope.test.mjs` | 349 | Retain, balance whole file |
| `local-future-calendar.test.mjs` | 303 | Retain, balance whole file |
| `festival-extension-boundaries.test.mjs` | 100 | Retain, balance whole file |
| `annual-festival-review.test.mjs` | 53 | Retain, balance whole file |
| `mahapat-discovery-audit.test.mjs` | 27 | Retain, balance whole file |
| `samaveda-annual-review.test.mjs` | 24 | Retain, balance whole file |
| `annual-dwadashi-source-review.test.mjs` | 20 | Retain, balance whole file |
| `special-punya-kaal-engine-integration.test.mjs` | 19 | Retain, balance whole file |
| `hybrid-festival-year.test.mjs` | 18 | Retain, balance whole file |
| `chandra-darshan-evidence.test.mjs` | 16 | Retain, balance whole file |
| `bhishma-local-2027.test.mjs` | 15 | Retain, balance whole file |
| `navratri-local-2027.test.mjs` | 15 | Retain, balance whole file |

Dependency review: direct annual scope and local future calendar directly import many annual evidence generation scripts, shared festival calculations, local year assembly and the pinned Panchanga provider; both read dynamically named calendar/catalogue JSON. Extension boundaries, annual review and Dwadashi share generation and source-data dependencies. Mahapata discovery uses independent child-process ephemeris scans and reference fixtures. They are not equivalent tests merely because they concern the same festival; no broad runtime/dependency exclusions or test deletions are justified. The existing narrow presentation profile remains separate and all shared/unknown changes remain full. Source sampling covered the highest-cost files but not an exhaustive transitive dependency proof for every test.

## Split annual test files without removing assertions

The weighted #1265 validation completed in 224 seconds (four remainder jobs 202, 196, 76, 68 seconds; 1,893 assertions passed). Latest subtest timings show two single annual scenarios dominate the direct file: 2026–2032 enumeration (~32 s) and 2033–2040 independent reference (~85 s). Local calendar tests also contain independent long calculations (~50/77/55 s across coherent ranges). Move the original complete test blocks verbatim into separate top-level module files; the old paths retain the remaining tests. Preserve all 75 direct and 26 local test titles and their original assertions, timeouts, inputs and test-local setup. Common imports/setup are copied without changing production files. Split the relative historical weights proportionally using that sample (old group totals retained); expected four weights ~291/290/291/291 with the current inventory. Actual wall-clock changes depend on runner speed, process scheduling, and cache warming. Validate full suite, specialized Node 20 rule-engine and browser checks (their test commands and triggers explicitly include every new file). No title filtering, omitted test, or changed release gate. Verify exact assertion counts and performance after hosted run.
