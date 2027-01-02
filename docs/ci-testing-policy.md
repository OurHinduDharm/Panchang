# Panchang CI scope and regression policy

## Audit baseline (2027-01-02)

PR #1262's Validate Panchang feature run 53241305069 completed in about 8m 38s. The complete JavaScript suite ran 1,934 tests in 474 seconds; 1,933 passed and one navigation assertion failed. The slowest observed individual evidence checks were several years of independent festival-date regeneration/reference comparison (one about 193s). These checks are valuable regressions, not obsolete tests.

## Selection and execution

- Always run the repository-layout check, syntax checks, and scope-selector self-test for the primary validation workflow. The separate private-material release guard remains unchanged.
- Only modified paths on the exact reviewed presentation/navigation allowlist in `scripts/select-validation-scope.mjs` qualify for the focused profile. The profile includes dedicated Blogger navigation, footer, widget-link, public reference and HTML checks. Shared runtime code, calculations, data, security logic, dependencies, tests, CI, unknown paths, additions/deletions/renames, invalid or unavailable diff and manual runs remain full.
- Full validation retains every top-level `tests/*.test.mjs` file. Run the seven fast presentation/link files and two scope/partition files first (before the astronomy setup); the remainder is split across four standard public runners using Node's native file sharding. The inventory partition test proves no missing or duplicate files, newly added tests default to full coverage, and missing mandatory preflight files fail closed. It additionally retains the real-engine smoke and planetary direction tests. A final gate requires initial validation and all selected shards to succeed; skipped shards only count as acceptable for the explicit focused profile. A failing or canceled selected shard must not be treated as a pass.
- Cancel superseded PR runs of the changed workflows, scoped to the workflow and PR; do not cancel unrelated PRs, manual runs, push or scheduled runs. Specialized path-filtered research/calculation, browser and security checks are not deleted or silently moved off PRs.
- No live-release, deployment, publication, source-approval or branch-protection rule changes.

## Follow-up audit

Compare wall-clock completion, per-shard timing, test counts, failed checks, and total runner time on the first full run. Sharding is expected to reduce wall time, not necessarily compute usage. Retain all tests unless a specific duplicate is proved equivalent by test logic, inputs and failure mode. Before making any workflow required, verify the actual check context and ensure it always reports on PRs targeting main; path-filtered workflows should not be individually required if skipped runs would leave checks pending. Do not waive failing checks to merge faster.
