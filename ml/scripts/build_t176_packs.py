#!/usr/bin/env python3
"""T-176 prep — build relabel packs (polyvore + fashionpedia-train remainder).

Packs are split into <=~250MB tar.gz chunks (Colab single-upload ceiling is
between 337MB and 445MB). Layout per pack dir (matches T-163 slice 1 / fpi):
  crops/<basename>.jpg     (from ml/data/flywheel/<source>/crops/)
  crops.jsonl              {"crop": basename, "image_id": id}
  old_fields.json          basename -> old tagger fields (keyed by basename)
Every split tar carries the full crops.jsonl + old_fields.json; the relabel
script extracts all T163_PACK_TAR parts into one PACK dir before running.

Usage: python3 ml/scripts/build_t176_packs.py [--out /tmp/opencode]
"""
from __future__ import annotations

import argparse
import json
import tarfile
from pathlib import Path

ROOT = Path("ml/data/flywheel")
FIELDS = [
    "slot", "slot_conf", "slot_probe", "slot_zero_shot", "formality",
    "pattern", "fit", "season", "subtype", "colors", "material",
]
MAX_BYTES = 240 * 1024 * 1024  # uncompressed budget per split tar


def build(name: str, source: str, exclude: set[str], out: Path) -> None:
    manifest = [json.loads(l) for l in (ROOT / source / "manifest.jsonl").open()]
    rows = []
    old_fields = {}
    for r in manifest:
        base = Path(r["crop"]).name
        if base in exclude:
            continue
        rows.append({"crop": base, "image_id": str(r.get("image_id"))})
        old_fields[base] = {k: r.get(k) for k in FIELDS}
    print(f"{name}: {len(rows)} crops (excluded {len(manifest) - len(rows)})")
    crops_dir = ROOT / source / "crops"
    # Split into parts by uncompressed crop size budget.
    parts: list[list[dict]] = [[]]
    size = 0
    for row in rows:
        p = crops_dir / row["crop"]
        sz = p.stat().st_size if p.exists() else 0
        if size + sz > MAX_BYTES and parts[-1]:
            parts.append([])
            size = 0
        parts[-1].append(row)
        size += sz
    meta_bytes = {}
    for fname, obj in [("crops.jsonl", rows), ("old_fields.json", old_fields)]:
        meta_bytes[fname] = ("\n".join(json.dumps(x) for x in obj) + "\n").encode() if fname == "crops.jsonl" else json.dumps(obj).encode()
    for i, part in enumerate(parts):
        suffix = chr(ord("a") + i)
        tar_path = out / f"t176_{name}_pack_{suffix}.tar.gz"
        with tarfile.open(tar_path, "w:gz", compresslevel=1) as tf:
            import io

            for fname, blob in meta_bytes.items():
                ti = tarfile.TarInfo(fname)
                ti.size = len(blob)
                tf.addfile(ti, io.BytesIO(blob))
            missing = 0
            for row in part:
                p = crops_dir / row["crop"]
                if not p.exists():
                    missing += 1
                    continue
                tf.add(p, arcname=f"crops/{row['crop']}")
        print(f"  wrote {tar_path.name}: {len(part)} crops, missing {missing}, {tar_path.stat().st_size / 1e6:.0f} MB")
    return len(parts)


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--out", default="/tmp/opencode")
    args = parser.parse_args()
    out = Path(args.out)
    out.mkdir(parents=True, exist_ok=True)
    # Slice-1 crops (already relabeled in T-163) excluded from the train remainder.
    slice1 = set()
    s1_path = Path("ml/artifacts/flywheel_relabel_slice1_rows.jsonl")
    if s1_path.exists():
        for line in s1_path.open():
            line = line.strip()
            if line:
                slice1.add(json.loads(line)["crop"])
    print(f"slice1 crops to exclude: {len(slice1)}")
    build("polyvore", "polyvore", set(), out)
    build("train", "fashionpedia-train", slice1, out)


if __name__ == "__main__":
    main()
