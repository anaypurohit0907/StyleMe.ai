#!/usr/bin/env python3
"""T-104 — merge flywheel sources into `ml/data/flywheel/combined/`.

Reads every `ml/data/flywheel/<source>/manifest.jsonl` (phase-1 fashionpedia
plus phase-2 fpi / fashionpedia-train / polyvore), dedupes by
(source, image_id, bbox_id), and writes combined manifests + summary.

Light I/O only (no inference) — safe to run anywhere.

Usage:
    python3 ml/scripts/flywheel_combine.py [--root ml/data/flywheel]
"""
from __future__ import annotations

import argparse
import collections
import json
from pathlib import Path


def read_jsonl(path: Path) -> list[dict]:
    rows: list[dict] = []
    if not path.exists():
        return rows
    with path.open(encoding="utf-8") as fh:
        for line in fh:
            line = line.strip()
            if not line:
                continue
            try:
                rows.append(json.loads(line))
            except json.JSONDecodeError:
                continue
    return rows


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--root", default="ml/data/flywheel")
    args = parser.parse_args()
    root = Path(args.root)
    combined = root / "combined"
    combined.mkdir(parents=True, exist_ok=True)

    # Source dirs = subdirs with a manifest.jsonl (excluding combined/,
    # partials and reharvest scratch). The phase-1 combined manifest_all.jsonl
    # is itself an input source so phase 2 accumulates on top of it.
    sources = sorted(
        p for p in root.iterdir()
        if p.is_dir() and p.name not in ("combined", "reharvest", "fpi_partial")
        and (p / "manifest.jsonl").exists()
    )
    seen: set[tuple[str, str, str]] = set()
    manifest: list[dict] = []
    per_source: dict[str, dict[str, int]] = {}
    phase1 = read_jsonl(combined / "manifest_all.jsonl")
    if phase1:
        per_source["combined(prev)"] = {"rows": len(phase1), "unique": len(phase1), "audit": sum(1 for r in phase1 if r.get("audit"))}
        for r in phase1:
            key = (str(r.get("source", "fashionpedia")), str(r.get("image_id")), str(r.get("bbox_id", "")))
            if key in seen:
                continue
            seen.add(key)
            manifest.append(r)
    for src in sources:
        rows = read_jsonl(src / "manifest.jsonl")
        n_new = n_audit = 0
        for r in rows:
            key = (str(r.get("source", src.name)), str(r.get("image_id")), str(r.get("bbox_id", "")))
            if key in seen:
                continue
            seen.add(key)
            manifest.append(r)
            n_new += 1
            if r.get("audit"):
                n_audit += 1
        per_source[src.name] = {"rows": len(rows), "unique": n_new, "audit": n_audit}

    audit = [r for r in manifest if r.get("audit")]
    pairs: list[dict] = []
    pair_seen: set[tuple[str, str]] = set()
    for p in read_jsonl(combined / "pairs_all.jsonl"):
        key = ("phase1", str(p.get("image_id")))
        if key not in pair_seen:
            pair_seen.add(key)
            pairs.append(p)
    for src in sources:
        for p in read_jsonl(src / "pairs.jsonl"):
            key = (src.name, str(p.get("image_id")))
            if key in pair_seen:
                continue
            pair_seen.add(key)
            pairs.append(p)

    with (combined / "manifest_all.jsonl").open("w", encoding="utf-8") as fh:
        for r in manifest:
            fh.write(json.dumps(r) + "\n")
    with (combined / "audit_all.jsonl").open("w", encoding="utf-8") as fh:
        for r in audit:
            fh.write(json.dumps(r) + "\n")
    with (combined / "pairs_all.jsonl").open("w", encoding="utf-8") as fh:
        for p in pairs:
            fh.write(json.dumps(p) + "\n")

    slots = collections.Counter(r.get("slot") for r in manifest)
    sources_count = collections.Counter(r.get("source") for r in manifest)
    subtype = sum(1 for r in manifest if r.get("subtype"))
    sources_str = ", ".join(f"{k} ({v['unique']})" for k, v in per_source.items())
    summary = [
        "# T-096/T-104 flywheel — combined (deduped)",
        "",
        f"- sources: {sources_str}",
        f"- crops: {len(manifest)}",
        f"- audit queue: {len(audit)} ({100 * len(audit) / max(1, len(manifest)):.1f}%)",
        f"- pairs (image groups): {len(pairs)}",
        f"- by source: {dict(sources_count)}",
        f"- slots: {dict(slots.most_common())}",
        f"- subtype non-null: {subtype} ({100 * subtype / max(1, len(manifest)):.1f}%)",
        "- license: non-commercial (eval/research use only)",
        "",
    ]
    (combined / "summary.md").write_text("\n".join(summary), encoding="utf-8")
    print("\n".join(summary))


if __name__ == "__main__":
    main()
