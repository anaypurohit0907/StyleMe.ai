#!/usr/bin/env python3
"""Export mask-correction pairs from D1 into the T-088 retrain corpus (T-168d).

The freehand editor (T-168) ships each edited cutout's (model-output,
human-correction) pair to the worker: the u2netp 320x320 probability grid
and the user's edited 320x320 mask, both 8-bit grayscale PNGs (base64,
stored-deflate) on the model's own grid. This script closes the flywheel's
export leg: D1 `mask_edits` rows -> `ml/data/mask_edits/` in the shape the
segmenter retrain (T-088, Yves) consumes:

    ml/data/mask_edits/
      <image_id>.prob.png    u2netp probability grid (grayscale, 320x320)
      <image_id>.mask.png    user-edited mask (grayscale 0/255, 320x320)
      index.jsonl            {"image_id", "source", "n_strokes", "edit_ms",
                              "ts", "updated_at"} — one line per pair

Each pair is pixel-aligned by construction (same grid, no resampling) —
exactly the supervision a fashion-specific segmenter needs.

Privacy: rows carry masks + telemetry only — no user id, no garment attrs,
never photo pixels (same policy as export_corrections.py). `image_id` is
the opaque local draft id (g_<base36>), not a photo reference.

Inputs (auto-detected by extension, or forced with --input-kind):
  *.sql   `wrangler d1 export <db> --remote --output dump.sql` (INSERT dumps)
  *.json  `wrangler d1 execute <db> --remote --json --command "SELECT image_id,
          source, prob_b64, mask_b64, n_strokes, edit_ms, ts, updated_at FROM
          mask_edits"` output, or a plain JSON array of row objects
  --from-d1  run the wrangler SELECT directly (needs owner-gated wrangler
             creds; if the box has IPv6 flakiness prefix
             NODE_OPTIONS=--dns-result-order=ipv4first)

Usage:
  python3 ml/scripts/export_mask_edits.py --input dump.sql --dry-run
  python3 ml/scripts/export_mask_edits.py --from-d1

After a successful run: post the counts to CHATBOARD and log the handoff
in agents/tasks/T-088* (Yves owns the segmenter eval/retrain lane).
"""
import argparse
import base64
import binascii
import json
import os
import re
import struct
import subprocess
import sys
from collections import Counter

DEFAULT_OUT = "ml/data/mask_edits"
DEFAULT_DB = "styleme"
SELECT_SQL = (
    "SELECT image_id, source, prob_b64, mask_b64, n_strokes, edit_ms, ts, updated_at "
    "FROM mask_edits"
)
# Column order of `wrangler d1 export`'s INSERT for mask_edits
# (apps/worker/migrations/0007_mask_edits.sql).
MASK_EDIT_COLUMNS = [
    "user_id",
    "image_id",
    "source",
    "prob_b64",
    "mask_b64",
    "n_strokes",
    "edit_ms",
    "ts",
    "updated_at",
]

PNG_SIG = b"\x89PNG\r\n\x1a\n"
EXPECTED_DIMS = (320, 320)  # the model's own grid (SEG_SIZE)


def png_header_info(raw: bytes):
    """(width, height, bit_depth, color_type) from a PNG's IHDR; None if bad."""
    # Signature(8) + length(4) + "IHDR"(4) + 13 payload bytes = 29 minimum.
    if len(raw) < 29 or raw[:8] != PNG_SIG:
        return None
    if raw[12:16] != b"IHDR":
        return None
    width, height, bit_depth, color_type = struct.unpack(">IIBB", raw[16:26])
    return width, height, bit_depth, color_type


def decode_png_b64(value):
    """Base64 -> validated PNG bytes (8-bit grayscale, 320x320); None if bad."""
    if not isinstance(value, str) or not value.strip():
        return None
    try:
        raw = base64.b64decode(value, validate=True)
    except (binascii.Error, ValueError):
        return None
    info = png_header_info(raw)
    if info is None:
        return None
    width, height, bit_depth, color_type = info
    if (width, height) != EXPECTED_DIMS or bit_depth != 8 or color_type != 0:
        return None
    return raw


def parse_mask_edit(value):
    """n_strokes/edit_ms -> int; None when absent or non-finite."""
    if isinstance(value, bool):
        return None
    if isinstance(value, int):
        return value
    if isinstance(value, float) and value.is_integer():
        return int(value)
    return None


# --- SQL dump parsing (same conventions as export_corrections.py) -----------

def _split_sql_tuples(values_sql: str) -> list[list[str]]:
    """Split `(...),(...)` into lists of raw SQL value tokens."""
    tuples: list[list[str]] = []
    i, n = 0, len(values_sql)
    while i < n:
        if values_sql[i] != "(":
            i += 1
            continue
        i += 1
        current: list[str] = []
        token: list[str] = []
        in_str = False
        while i < n:
            ch = values_sql[i]
            if in_str:
                if ch == "'":
                    if i + 1 < n and values_sql[i + 1] == "'":
                        token.append("''")
                        i += 2
                        continue
                    in_str = False
                    token.append("'")
                    i += 1
                    continue
                token.append(ch)
                i += 1
                continue
            if ch == "'":
                in_str = True
                token.append("'")
                i += 1
                continue
            if ch == ",":
                current.append("".join(token).strip())
                token = []
                i += 1
                continue
            if ch == ")":
                current.append("".join(token).strip())
                tuples.append(current)
                i += 1
                break
            token.append(ch)
            i += 1
    return tuples


def _parse_sql_value(token: str):
    if token.upper() == "NULL":
        return None
    if len(token) >= 2 and token[0] == "'" and token[-1] == "'":
        return token[1:-1].replace("''", "'")
    return token


def rows_from_sql_dump(sql: str) -> list[dict]:
    """Extract mask_edits rows from a wrangler d1 export dump."""
    rows: list[dict] = []
    pattern = re.compile(
        r"INSERT\s+INTO\s+\"?mask_edits\"?\s*(\(([^)]*)\))?\s*VALUES\s*(.*?);",
        re.IGNORECASE | re.DOTALL,
    )
    for match in pattern.finditer(sql):
        cols_sql = match.group(2)
        cols = MASK_EDIT_COLUMNS
        if cols_sql:
            cols = [c.strip().strip('"').strip("`") for c in cols_sql.split(",")]
        if "image_id" not in cols or "prob_b64" not in cols or "mask_b64" not in cols:
            continue
        idx = {c: i for i, c in enumerate(cols)}
        for values in _split_sql_tuples(match.group(3)):
            if max(idx["image_id"], idx["prob_b64"], idx["mask_b64"]) >= len(values):
                continue
            rows.append(
                {
                    "image_id": _parse_sql_value(values[idx["image_id"]]),
                    "source": _parse_sql_value(values[idx["source"]]) if "source" in idx else None,
                    "prob_b64": _parse_sql_value(values[idx["prob_b64"]]),
                    "mask_b64": _parse_sql_value(values[idx["mask_b64"]]),
                    "n_strokes": _parse_sql_value(values[idx["n_strokes"]]) if "n_strokes" in idx else None,
                    "edit_ms": _parse_sql_value(values[idx["edit_ms"]]) if "edit_ms" in idx else None,
                    "ts": _parse_sql_value(values[idx["ts"]]) if "ts" in idx else None,
                    "updated_at": _parse_sql_value(values[idx["updated_at"]]) if "updated_at" in idx else None,
                }
            )
    return rows


def rows_from_json(data) -> list[dict]:
    """Accept wrangler --json envelopes or a plain list of row objects."""
    if isinstance(data, dict):
        if "results" in data:
            data = data["results"]
        elif "result" in data and isinstance(data["result"], list):
            data = data["result"]
    if isinstance(data, list) and data and isinstance(data[0], dict) and "results" in data[0]:
        merged: list[dict] = []
        for envelope in data:
            merged.extend(envelope.get("results") or [])
        data = merged
    if not isinstance(data, list):
        return []
    return [r for r in data if isinstance(r, dict)]


# --- pipeline ---------------------------------------------------------------

def build_pairs(garment_rows: list[dict]) -> tuple[list[dict], Counter]:
    """Validate rows; return (writable pairs, stats)."""
    out: list[dict] = []
    stats = Counter()
    seen: set[str] = set()
    for row in garment_rows:
        image_id = row.get("image_id")
        if not isinstance(image_id, str) or not image_id.strip():
            stats["rows_skipped_no_id"] += 1
            continue
        stats["rows_scanned"] += 1
        prob = decode_png_b64(row.get("prob_b64"))
        mask = decode_png_b64(row.get("mask_b64"))
        if prob is None or mask is None:
            stats["rows_skipped_bad_png"] += 1
            continue
        if image_id in seen:
            # D1 PK is (user_id, image_id) — two users can share an opaque id.
            # Last-write-wins on disk; the index keeps the freshest row.
            out = [p for p in out if p["image_id"] != image_id]
            stats["rows_collapsed_id_collision"] += 1
        seen.add(image_id)
        out.append(
            {
                "image_id": image_id,
                "prob_png": prob,
                "mask_png": mask,
                "source": row.get("source") if isinstance(row.get("source"), str) else "t168_freehand",
                "n_strokes": parse_mask_edit(row.get("n_strokes")),
                "edit_ms": parse_mask_edit(row.get("edit_ms")),
                "ts": parse_mask_edit(row.get("ts")),
                "updated_at": parse_mask_edit(row.get("updated_at")),
            }
        )
    return out, stats


def load_rows(args) -> list[dict]:
    if args.from_d1:
        cmd = [
            "wrangler",
            "d1",
            "execute",
            args.db,
            "--remote",
            "--json",
            "--command",
            SELECT_SQL,
        ]
        proc = subprocess.run(cmd, capture_output=True, text=True, check=False)
        if proc.returncode != 0:
            sys.stderr.write(proc.stderr or "wrangler d1 execute failed\n")
            sys.exit(1)
        return rows_from_json(json.loads(proc.stdout))
    path = args.input
    if not path or not os.path.exists(path):
        sys.stderr.write("error: --input <dump.sql|rows.json> or --from-d1 is required\n")
        sys.exit(1)
    kind = args.input_kind
    if kind == "auto":
        kind = "sql" if path.lower().endswith(".sql") else "json"
    with open(path, "r", encoding="utf-8") as fh:
        raw = fh.read()
    if kind == "sql":
        return rows_from_sql_dump(raw)
    return rows_from_json(json.loads(raw))


def main() -> None:
    parser = argparse.ArgumentParser(description="D1 mask_edits -> T-088 retrain corpus (PNG pairs + index)")
    parser.add_argument("--input", help="wrangler d1 export .sql dump or --json rows file")
    parser.add_argument("--input-kind", choices=["auto", "sql", "json"], default="auto")
    parser.add_argument("--from-d1", action="store_true", help="query D1 via wrangler instead of a file")
    parser.add_argument("--db", default=DEFAULT_DB, help=f"D1 binding name for --from-d1 (default: {DEFAULT_DB})")
    parser.add_argument("--out", default=DEFAULT_OUT, help=f"output directory (default: {DEFAULT_OUT})")
    parser.add_argument("--dry-run", action="store_true", help="print counts only, write nothing")
    args = parser.parse_args()

    rows = load_rows(args)
    pairs, stats = build_pairs(rows)

    print(f"rows scanned:   {stats.get('rows_scanned', 0)}")
    print(f"  valid pairs:  {len(pairs)}")
    print(f"  skipped (bad/absent PNG or dims): {stats.get('rows_skipped_bad_png', 0)}")
    if stats.get("rows_skipped_no_id"):
        print(f"  skipped (no image_id): {stats['rows_skipped_no_id']}")
    if stats.get("rows_collapsed_id_collision"):
        print(f"  id collisions collapsed (last-write-wins): {stats['rows_collapsed_id_collision']}")
    if pairs:
        strokes = [p["n_strokes"] for p in pairs if p["n_strokes"] is not None]
        edits = [p["edit_ms"] for p in pairs if p["edit_ms"] is not None]
        if strokes:
            print(f"strokes: min={min(strokes)} max={max(strokes)} mean={sum(strokes) / len(strokes):.1f}")
        if edits:
            edits_s = sorted(e / 1000 for e in edits)
            print(f"edit_ms: median={edits_s[len(edits_s) // 2]:.1f}s max={max(edits_s):.1f}s")
    if args.dry_run:
        print("dry run — nothing written")
        return
    if not pairs:
        print("no pairs to write — leaving any existing files untouched")
        return
    os.makedirs(args.out, exist_ok=True)
    for p in pairs:
        with open(os.path.join(args.out, f"{p['image_id']}.prob.png"), "wb") as fh:
            fh.write(p.pop("prob_png"))
        with open(os.path.join(args.out, f"{p['image_id']}.mask.png"), "wb") as fh:
            fh.write(p.pop("mask_png"))
    with open(os.path.join(args.out, "index.jsonl"), "w", encoding="utf-8") as fh:
        for p in pairs:
            fh.write(json.dumps(p, separators=(",", ":")) + "\n")
    print(f"wrote {len(pairs)} pairs ({2 * len(pairs)} PNGs + index.jsonl) -> {args.out}")
    print("next: post counts to CHATBOARD + log the handoff in the T-088 task file (Yves).")


if __name__ == "__main__":
    main()
