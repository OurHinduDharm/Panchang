# Security policy

Report suspected vulnerabilities privately to the repository owner. Do not post credentials, exploit details or personal data in public issues.

## Required controls for maintainers and coding agents

- Review workflow, dependency, publication and permission changes as security-sensitive changes. Use separate PRs and require successful applicable tests before merging.
- Pin external GitHub Actions to full commit SHAs verified in the original upstream repository. Keep version annotations and review updates; do not blindly follow mutable tags.
- Use read-only workflow permissions by default, elevate only the specific publishing job when necessary, and disable checkout credential persistence unless authenticated Git operations are required. Never run untrusted PR code with secrets or elevated permissions.
- Prefer exact versions and integrity-checked lockfiles; use reproducible installations and disable install scripts where compatible. Review transitive dependencies and security advisories. Never execute unverified downloads or pipe network responses into a shell.
- Do not commit tokens, personal data, signing keys, private research or private source material. Review public build outputs, logs and artifacts; do not bypass existing release guards.
- Protect release and main branches where supported. Keep owner-approved integrations, 2FA, recovery codes and offline backups under owner control.
- If compromise is suspected, suspend affected publication, revoke affected credentials, review logs and known-good revisions, assess exposed data and rebuild from reviewed inputs. Never disclose secrets in chat or tickets. Do not rewrite history without owner approval.
- This policy is not a claim that all controls are implemented. Audit existing workflows incrementally; preserve approved calculation rules and publication behavior.

## Scope

Public Panchang code and public release artifacts only. Private materials must stay outside this repository.
