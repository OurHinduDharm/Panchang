#!/usr/bin/env python3
"""Local preflight and CI safety net for the public repository.

Use --staged before a public commit (or --base/--head before a public push).
This does not classify arbitrary content or make a public push private.
"""
import argparse
import re
from pathlib import PurePosixPath
import subprocess

PRIVATE_DIRS = {
    "private", "private-research", "research-private", "private-evidence",
    "evidence", "secrets", "credentials", "panchang-private", "kundli-private",
    "raw-research", "private-notes", "screenshots", "captures", "reports", "artifacts",
}
KEY_SUFFIXES = {".key", ".p12", ".pfx", ".jks", ".keystore", ".kdbx"}
KEY_NAMES = {"id_rsa", "id_ed25519", "id_ecdsa", "credentials.json", "service-account.json"}

# Scan only deliberately high-confidence markers in newly added text.
# Never print the line, matched value or path.
SENSITIVE_LINE = re.compile(
    rb"-----BEGIN (?:[A-Z0-9 ]+ )?PRIVATE KEY-----"
    rb"|(?<![A-Za-z0-9_])gh[pousr]_[A-Za-z0-9]{36,255}(?![A-Za-z0-9_])"
    rb"|(?<![A-Za-z0-9_])github_pat_[A-Za-z0-9_]{40,255}(?![A-Za-z0-9_])"
    rb"|^\s*(?:(?:#|//|<!--|;)\s*)?(?:classification|visibility)\s*:\s*(?:private|internal)(?:\s|$)",
    re.IGNORECASE
)


def added_line_is_sensitive(line):
    return line.startswith(b"+") and bool(SENSITIVE_LINE.search(line[1:]))


def blocked(path):
    parts = tuple(p.casefold() for p in PurePosixPath(path).parts)
    if not parts:
        return False
    name = parts[-1]
    return (
        any(part in PRIVATE_DIRS for part in parts[:-1])
        or name in KEY_NAMES
        or PurePosixPath(name).suffix in KEY_SUFFIXES
        or name == ".env"
        or (name.startswith(".env.") and name not in {".env.example", ".env.sample", ".env.template"})
    )

def self_test():
    rejected = [
        "evidence/note.md", "docs/Private/research.txt", "research/private-evidence/photo.jpg",
        "data/.env", "config/.env.production", "foo/ID_RSA", "config/credentials.json",
        "config/service-account.json", "data/client.PFX", "research-private/raw.json",
        "Panchang-Private/notes.md", "raw-research/calculation.dat",
        "reports/review.md", "screenshots/export.jpg", "captures/check.page",
        "artifacts/partial-release.json", "notes/private-notes/source.txt",
    ]
    accepted = [
        "app.js", "docs/shubh-muhurat-blogger-snippet.html", "research/public-method.md",
        "data/calendar.json", "tests/fixtures/sample.json", ".env.example",
        "scripts/private-release-guard.py", "docs/credentials-guide.md",
    ]
    for path in rejected:
        if not blocked(path):
            raise AssertionError("Rejected fixture was accepted")
    for path in accepted:
        if blocked(path):
            raise AssertionError("Accepted fixture was rejected")
    sensitive = [
        b"+-----" + b"BEGIN RSA " + b"PRIVATE KEY" + b"-----",
        b"+token=" + b"gh" + b"p_" + b"A" * 36,
        b"+x=" + b"github" + b"_pat_" + b"G" * 70,
        b"+# Classification: " + b"private",
        b"+<!-- visibility: " + b"internal -->",
    ]
    safe = [b"-" + line[1:] for line in sensitive] + [
        b"+++ b/reports/x", b"+visibility: public", b"+gh" + b"p_test_short", b"+ordinary public festival text",
    ]
    if not all(map(added_line_is_sensitive, sensitive)) or any(map(added_line_is_sensitive, safe)):
        raise AssertionError("Added-line fixture assertion failed")
    print(f"Privacy guard self-test: {len(rejected) + len(accepted) + len(sensitive) + len(safe)} cases passed")

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--self-test", action="store_true")
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--base", help="Reviewed public base; checked against --head")
    mode.add_argument("--staged", action="store_true", help="Check local staged changes before sharing")
    parser.add_argument("--head", default="HEAD")
    args = parser.parse_args()
    if args.self_test:
        self_test()
    if not (args.base or args.staged):
        if not args.self_test:
            parser.error("provide --staged, --base or --self-test")
        return

    if args.staged:
        scope = ["--cached"]
    else:
        def commit(ref):
            return subprocess.check_output(
                ["git", "rev-parse", "--verify", "--end-of-options", ref + "^{commit}"],
                stderr=subprocess.DEVNULL,
            ).decode("ascii").strip()
        scope = [commit(args.base) + "..." + commit(args.head)]
    cmd = ["git", "diff", "--no-ext-diff", "--no-textconv", "--diff-filter=ACMR", *scope]
    result = subprocess.check_output([*cmd, "--name-only", "-z", "--"])
    paths = [p.decode("utf-8", "surrogateescape") for p in result.split(b"\0") if p]
    count = sum(blocked(path) for path in paths)
    if count:
        raise SystemExit(f"Public release blocked: {count} changed path(s) need private review. No paths shown.")
    additions = subprocess.check_output([*cmd, "--no-color", "--unified=0", "--"])
    line_count = sum(added_line_is_sensitive(line) for line in additions.splitlines())
    if line_count:
        raise SystemExit("Public release blocked: potentially sensitive added text. Review locally; no content shown.")
    print("Private-material preflight passed")


if __name__ == "__main__":
    main()
