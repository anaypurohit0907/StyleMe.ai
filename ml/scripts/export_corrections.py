#!/usr/bin/env python3
"""Export user tag-corrections from D1 into nb02's corrections.jsonl (T-126).

The app appends tag corrections to `garments.corrections` (append-only
`{field, from, to, at}` records); corrections ride the garment upserts to the
worker and D1 persists them. This script closes the flywheel's export leg:
D1 rows -> `ml/data/corrections.jsonl` in the shape notebook 02 reads:

    {"attr": "fit", "value": "oversized", "embedding": [0.01, ... 512 floats], "at": 1700000000000}

Privacy: rows carry embedding + attr + value + timestamp only — never a user
id, garment id, or photo reference.

Inputs (auto-detected by extension, or forced with --input-kind):
  *.sql   `wrangler d1 export <db> --remote --output dump.sql` (INSERT dumps)
  *.json  `wrangler d1 execute <db> --remote --json --command "SELECT embedding,
          corrections FROM garments WHERE corrections != '[]'"` output, or a
          plain JSON array of {"embedding", "corrections"} row objects
  --from-d1  run the wrangler SELECT directly (needs owner-gated wrangler creds;
             if the box has IPv6 flakiness prefix NODE_OPTIONS=--dns-result-order=ipv4first)

Usage:
  python3 ml/scripts/export_corrections.py --input dump.sql --dry-run
  python3 ml/scripts/export_corrections.py --input dump.sql
  python3 ml/scripts/export_corrections.py --from-d1 --db styleme
  python3 ml/scripts/export_corrections.py --from-d1 --dry-run

`--dry-run` prints counts per attr + embedding coverage and writes nothing.
"""

from __future__ import annotations

import argparse
import base64
import json
import os
import re
import struct
import subprocess
import sys
from collections import Counter

EMBED_DIM = 512
DEFAULT_OUT = "ml/data/corrections.jsonl"
DEFAULT_DB = "styleme"
SELECT_SQL = "SELECT embedding, corrections FROM garments WHERE corrections != '[]'"
# Column order of `wrangler d1 export`'s INSERT for the garments table
# (apps/worker/migrations/0001_init.sql + 0002_tenant_scoping.sql).
GARMENT_COLUMNS = [
    "id",
    "user_id",
    "attrs",
    "status",
    "photo_ref",
    "embedding",
    "added_at",
    "last_worn_at",
    "corrections",
]


def decode_embedding(value) -> list[float] | None:
    """Base64(raw LE float32[512]) -> list of floats; None when absent/short."""
    if value is None:
        return None
    if isinstance(value, list):
        floats = [float(v) for v in value]
        if len(floats) != EMBED_DIM:
            return None
        return floats
    if not isinstance(value, str) or not value.strip():
        return None
    try:
        raw = base64.b64decode(value, validate=True)
    except Exception:
        return None
    if len(raw) != EMBED_DIM * 4:
        return None
    floats = list(struct.unpack("<%df" % EMBED_DIM, raw))
    if any(f != f or f in (float("inf"), float("-inf")) for f in floats):
        return None
    return [round(f, 6) for f in floats]


def parse_corrections(value) -> list[dict]:
    """garments.corrections JSON text -> list of {field, from, to, at}."""
    if isinstance(value, list):
        return [c for c in value if isinstance(c, dict)]
    if not isinstance(value, str) or not value.strip():
        return []
    try:
        parsed = json.loads(value)
    except Exception:
        return []
    return [c for c in parsed if isinstance(c, dict)] if isinstance(parsed, list) else []


# --- SQL dump parsing -------------------------------------------------------

def _split_sql_tuples(values_sql: str) -> list[list[str]]:
    """Split `(...),(...)` into lists of raw SQL value tokens."""
    tuples: list[list[str]] = []
    i, n = 0, len(values_sql)
    while i < n:
        if values_sql[i] == "(":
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
        else:
            i += 1
    return tuples


def _parse_sql_value(token: str):
    if token.upper() == "NULL":
        return None
    if len(token) >= 2 and token[0] == "'" and token[-1] == "'":
        return token[1:-1].replace("''", "'")
    return token


def rows_from_sql_dump(sql: str) -> list[dict]:
    """Extract {embedding, corrections} rows from a wrangler d1 export dump."""
    rows: list[dict] = []
    # Each statement: INSERT INTO ["]garments["] [(cols)] VALUES (...),(...);
    pattern = re.compile(
        r"INSERT\s+INTO\s+\"?garments\"?\s*(\(([^)]*)\))?\s*VALUES\s*(.*?);",
        re.IGNORECASE | re.DOTALL,
    )
    for match in pattern.finditer(sql):
        cols_sql = match.group(2)
        cols = GARMENT_COLUMNS
        if cols_sql:
            cols = [c.strip().strip('"').strip("`") for c in cols_sql.split(",")]
        if "embedding" not in cols or "corrections" not in cols:
            continue
        emb_idx = cols.index("embedding")
        corr_idx = cols.index("corrections")
        for values in _split_sql_tuples(match.group(3)):
            if max(emb_idx, corr_idx) >= len(values):
                continue
            rows.append(
                {
                    "embedding": _parse_sql_value(values[emb_idx]),
                    "corrections": _parse_sql_value(values[corr_idx]),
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

def build_rows(garment_rows: list[dict]) -> tuple[list[dict], dict]:
    out: list[dict] = []
    stats = Counter()
    per_attr: Counter = Counter()
    for row in garment_rows:
        corrections = parse_corrections(row.get("corrections"))
        if not corrections:
            stats["garments_without_corrections"] += 1
            continue
        stats["garments_with_corrections"] += 1
        embedding = decode_embedding(row.get("embedding"))
        if embedding is None:
            stats["garments_skipped_no_embedding"] += 1
            stats["corrections_skipped_no_embedding"] += len(corrections)
            continue
        stats["garments_with_embedding"] += 1
        for c in corrections:
            field, to, at = c.get("field"), c.get("to"), c.get("at")
            if not isinstance(field, str) or not isinstance(to, str) or at is None:
                stats["corrections_malformed"] += 1
                continue
            out.append({"attr": field, "value": to, "embedding": embedding, "at": at})
            per_attr[field] += 1
    stats["rows_emitted"] = len(out)
    return out, {"stats": stats, "per_attr": per_attr}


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
    parser = argparse.ArgumentParser(description="D1 tag corrections -> nb02 corrections.jsonl")
    parser.add_argument("--input", help="wrangler d1 export .sql dump or --json rows file")
    parser.add_argument("--input-kind", choices=["auto", "sql", "json"], default="auto")
    parser.add_argument("--from-d1", action="store_true", help="query D1 via wrangler instead of a file")
    parser.add_argument("--db", default=DEFAULT_DB, help=f"D1 binding name for --from-d1 (default: {DEFAULT_DB})")
    parser.add_argument("--out", default=DEFAULT_OUT, help=f"output JSONL path (default: {DEFAULT_OUT})")
    parser.add_argument("--dry-run", action="store_true", help="print counts only, write nothing")
    args = parser.parse_args()

    garment_rows = load_rows(args)
    rows, report = build_rows(garment_rows)
    stats, per_attr = report["stats"], report["per_attr"]

    print(f"garments scanned: {len(garment_rows)}")
    print(f"  with corrections: {stats.get('garments_with_corrections', 0)}")
    print(f"  with embedding:   {stats.get('garments_with_embedding', 0)}")
    print(f"  skipped (no embedding): {stats.get('garments_skipped_no_embedding', 0)}")
    print(f"rows emitted: {stats.get('rows_emitted', 0)}")
    if stats.get("corrections_malformed"):
        print(f"malformed corrections skipped: {stats['corrections_malformed']}")
    if per_attr:
        print("per attr:")
        for attr, count in sorted(per_attr.items()):
            print(f"  {attr}: {count}")
    if args.dry_run:
        print("dry run — nothing written")
        return
    if not rows:
        print("no rows to write — leaving any existing file untouched")
        return
    os.makedirs(os.path.dirname(args.out) or ".", exist_ok=True)
    with open(args.out, "w", encoding="utf-8") as fh:
        for row in rows:
            fh.write(json.dumps(row, separators=(",", ":")) + "\n")
    print(f"wrote {len(rows)} rows -> {args.out}")


if __name__ == "__main__":
    main()
