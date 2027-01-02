# Public Panchang CI regression audit

## Observed baseline (2027-01-02)

The Validate Panchang feature job on public PR #1262, run 53241305069, ran
1,934 module tests in 474.15 seconds. The single failure was a footer
navigation assertion; 1,933 other tests passed. Expensive annual scope cases
included a 193-second Matsya/2033–2040 audit and an 87-second adjacent-year
scope audit. These are important calendar regressions, not redundant checks
to remove based solely on their durations.

## First safe improvement

Run seven fast presentation/link test files before installing the astronomy
engines or starting the full annual suite. On a full run, the same module
test inventory remains mandatory: two partition/scope test files, the
preflight files, and all other top-level module test files. A forthcoming
test file is automatically included in the full remainder. A mandatory
preflight file missing from the inventory fails the partition check.

The original reviewed presentation-only allowlist is unchanged; unknown,
addition/deletion/rename, shared runtime, calculation, data, test-policy,
or workflow changes still select the full suite. Independent security,
browser, ephemeris, release and other path-triggered jobs remain unchanged.
No branch protection or required check is bypassed.

This makes simple link/presentation failures fail early and removes the
duplicate scope-file execution on full runs. Successful broad changes still
need the complete astronomy and calendar tests; no general speedup claim
until measured on comparable CI runs.

## Next audit

Measure the expensive annual cases and their dependency closure before
changing their trigger scope. Compare overlap with the dedicated Festival
rule engine workflow, but retain the existing checks until equivalent
coverage and required-check behavior are established.
