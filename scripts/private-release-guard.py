#!/usr/bin/env python3
"""Conservative filename-only check for accidentally staged private material.

This is a review safeguard, not a secret scanner or a confidentiality boundary.
A push to a public repo is already public, even when this check fails.
"""
import argparse
from pathlib import PurePosixPath
import subprocess

PRIVATE_DIRS = {
    "private", "private-research", "research-private", "private-evidence",
    "evidence", "secrets", "credentials", "panchang-private", "kundli-private",
}
KEY_SUFFIXES = {".key", ".p12", ".pfx", ".jks", ".keystore", ".kdbx"}
KEY_NAMES = {"id_rsa", "id_ed25519", "id_ecdsa", "credentials.json", "service-account.json"}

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
        "Panchang-Private/notes.md",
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
    print(f"Filename guard self-test: {len(rejected) + len(accepted)} cases passed")

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--self-test", action="store_true")
    parser.add_argument("--base")
    parser.add_argument("--head", default="HEAD")
    args = parser.parse_args()
    if args.self_test:
        self_test()
    if args.base:
        result = subprocess.check_output([
            "git", "diff", "--name-only", "-z", "--diff-filter=ACMR",
            args.base + "..." + args.head, "--",
        ])
        paths = [p.decode("utf-8", "surrogateescape") for p in result.split(b"\0") if p]
        count = sum(blocked(path) for path in paths)
        # Do not echo filenames, contents, or secrets into public logs.
        if count:
            raise SystemExit(f"Private-material filename guard: {count} changed path(s) require review. Inspect locally; do not paste sensitive data into PRs.")
        print("Private-material filename guard passed")
    elif not args.self_test:
        parser.error("provide --base or --self-test")

if __name__ == "__main__":
    main()
