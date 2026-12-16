#!/usr/bin/env python3
"""T-094 — Polyvore FITB positive-vs-distractor attribute priors.

T-092 left Polyvore blocked because the local Kaggle annotations ship only
item IDs + categories (no item->category map, no attributes), and item-ID
co-occurrence is a negative result (FITB top-1 0.2423 vs 0.25 random).
This script unblocks the metadata lane:

  * Local: ml/raw/polyvore/disjoint/{valid.json,fill_in_blank_valid.json}
    (Kaggle `nguynmcch/polyvore-outfits-data`, ignored).
  * Item metadata: HF `owj0421/polyvore` (251,008 items: item_id, url_name,
    title, description, category). We download only the five small text
    columns via HTTP range reads of the six parquet shards (image bytes stay
    remote) into ml/raw/polyvore/owj_items.parquet (ignored).
  * Attributes derived from text/category: engine slot from category,
    colour words from url_name+title+description, subtype + heuristic
    formality from product text. Coverage caveats are reported.

FITB construction: each of the 3000 validation questions has 4 candidates;
the answer from the question's own set_id is the true missing piece, the
other 3 are same-category distractors from other outfits. We compare true
vs distractor on attributes (colour match, colour pairs, family pairs,
subtype pairs, formality gap) and cross-check the slot priors against T-092
Fashionpedia co-occurrence.

Outputs (deterministic, phone-independent):
  docs/ORACLE_PACKS/polyvore-priors.md
  docs/ORACLE_PACKS/polyvore-priors.json

Run:
  python3 ml/experiments/polyvore_priors.py            # uses local raw parquet
  python3 ml/experiments/polyvore_priors.py --fetch    # pulls text columns if missing
"""
from __future__ import annotations

import argparse
import collections
import io
import itertools
import json
import math
import os
import re
import statistics
import time
from pathlib import Path

import pyarrow as pa
import pyarrow.parquet as pq

ROOT = Path(__file__).resolve().parents[2]
RAW = ROOT / "ml" / "raw" / "polyvore"
ITEMS = RAW / "owj_items.parquet"
VALID = RAW / "disjoint" / "valid.json"
FITB = RAW / "disjoint" / "fill_in_blank_valid.json"
OUT_MD = ROOT / "docs" / "ORACLE_PACKS" / "polyvore-priors.md"
OUT_JSON = ROOT / "docs" / "ORACLE_PACKS" / "polyvore-priors.json"
COMPAT_JSON = ROOT / "docs" / "ORACLE_PACKS" / "compat-priors.json"

HF_SHARDS = [
    "https://huggingface.co/datasets/owj0421/polyvore/resolve/main/data/"
    f"data-{i:05d}-of-00005.parquet"
    for i in range(6)  # repo names the six files 00000..00005 all "-of-00005"
]
META_COLS = ["item_id", "url_name", "title", "description", "category"]

CAT_SLOT = {
    "tops": "top",
    "bottoms": "bottom",
    "all-body": "dress",
    "outerwear": "outerwear",
    "shoes": "shoes",
    "bags": "accessory",
    "jewellery": "accessory",
    "sunglasses": "accessory",
    "hats": "accessory",
    "scarves": "accessory",
    "accessories": "accessory",
}
SLOTS = ["top", "bottom", "dress", "outerwear", "shoes", "accessory"]

# Colour keywords -> StyleMe palette (same mapping convention as T-092).
COLOR_KEYWORDS = {
    "navy": ["navy blue", "navy"],
    "black": ["black", "charcoal"],
    "white": ["off white", "offwhite", "white", "ivory"],
    "cream": ["cream", "beige", "nude"],
    "grey": ["grey", "gray", "silver"],
    "tan": ["tan", "khaki", "camel", "sand", "taupe"],
    "brown": ["brown", "chocolate", "cognac", "espresso"],
    "red": ["burgundy", "maroon", "wine", "crimson", "scarlet", "red"],
    "orange": ["orange", "coral", "peach", "tangerine"],
    "yellow": ["mustard", "gold", "golden", "yellow"],
    "green": ["olive", "emerald", "lime", "mint", "green"],
    "teal": ["turquoise", "teal", "aqua"],
    "blue": ["light blue", "dark blue", "denim", "indigo", "blue", "chambray"],
    "purple": ["lavender", "lilac", "violet", "plum", "purple"],
    "pink": ["blush", "fuchsia", "magenta", "rose", "pink", "salmon"],
    "rust": ["rust", "terracotta"],
}
COLOR_KEYS = sorted(
    [(k, c) for c, ks in COLOR_KEYWORDS.items() for k in ks],
    key=lambda x: (-len(x[0]), x[0]),
)
COLOR_LOOKUP = dict(COLOR_KEYS)
COLOR_RE = re.compile(r"\b(?:" + "|".join(re.escape(k) for k, _ in COLOR_KEYS) + r")\b")
WARM = {"red", "orange", "yellow", "pink", "rust"}
COOL = {"green", "teal", "blue", "purple"}

SUB_RULES = {
    "top": [
        ("t-shirt", ["t shirt", "tshirt", "tee", "tank", "cami", "crop top", "bandeau"]),
        ("shirt", ["shirt", "blouse", "button"]),
        ("sweater", ["sweater", "knit", "cardigan", "sweatshirt", "hoodie", "pullover"]),
        ("top", []),
    ],
    "bottom": [
        ("jeans", ["jean"]),
        ("shorts", ["short"]),
        ("skirt", ["skirt"]),
        ("trousers", ["trouser", "pant", "chino"]),
        ("leggings", ["legging", "jegging", "tight"]),
        ("bottom", []),
    ],
    "dress": [
        ("gown", ["gown", "wedding dress", "evening dress"]),
        ("jumpsuit", ["jumpsuit", "romper", "playsuit"]),
        ("dress", ["dress", "frock"]),
    ],
    "outerwear": [
        ("blazer", ["blazer"]),
        ("coat", ["coat", "trench", "parka"]),
        ("jacket", ["jacket", "bomber", "cardigan", "vest"]),
        ("outerwear", []),
    ],
    "shoes": [
        ("sneakers", ["sneaker", "trainer", "running", "converse", "vans", "keds"]),
        ("boots", ["boot"]),
        ("sandals", ["sandal", "flip flop", "slide", "slipper", "espadrille"]),
        ("heels", ["heel", "pump", "stiletto", "wedge"]),
        ("flats", ["flat", "loafer", "oxford", "mule", "ballet"]),
        ("shoes", []),
    ],
    "accessory": [
        ("bag", ["bag", "handbag", "purse", "clutch", "tote", "backpack", "satchel", "wallet"]),
        ("jewellery", ["necklace", "earring", "bracelet", "ring", "pendant", "brooch", "chain"]),
        ("sunglasses", ["sunglass", "shades", "eyewear", "glasses"]),
        ("hats", ["hat", "cap", "beanie", "fedora", "beret"]),
        ("scarf", ["scarf", "shawl", "stole"]),
        ("accessory", []),
    ],
}
FORMALITY = {
    "t-shirt": 2, "shirt": 4, "sweater": 3, "top": 3,
    "jeans": 2, "shorts": 2, "skirt": 3, "trousers": 3, "leggings": 2, "bottom": 3,
    "gown": 5, "jumpsuit": 3, "dress": 3,
    "blazer": 4, "coat": 4, "jacket": 3, "outerwear": 3,
    "sneakers": 1, "boots": 3, "sandals": 1, "heels": 4, "flats": 2, "shoes": 2,
    "bag": 3, "jewellery": 3, "sunglasses": 2, "hats": 2, "scarf": 3, "accessory": 3,
}


# ---------------------------------------------------------------------------
# Optional metadata fetch (HTTP range reads: text columns only)
# ---------------------------------------------------------------------------

class _HTTPRangeFile(io.RawIOBase):
    def __init__(self, url: str):
        import socket
        import requests
        import urllib3.util.connection

        urllib3.util.connection.allowed_gai_family = lambda: socket.AF_INET
        self.sess = requests.Session()
        r = self.sess.get(url, headers={"Range": "bytes=0-0"}, timeout=30, allow_redirects=True)
        r.raise_for_status()
        self.url = r.url
        self.size = int(r.headers["Content-Range"].split("/")[-1])
        self.pos = 0

    def readable(self):
        return True

    def seekable(self):
        return True

    def tell(self):
        return self.pos

    def seek(self, offset, whence=io.SEEK_SET):
        if whence == 0:
            self.pos = offset
        elif whence == 1:
            self.pos += offset
        else:
            self.pos = self.size + offset
        return self.pos

    def read(self, n=-1):
        if n is None or n < 0:
            n = self.size - self.pos
        if n <= 0:
            return b""
        end = min(self.size - 1, self.pos + n - 1)
        last = None
        for attempt in range(3):
            try:
                r = self.sess.get(
                    self.url, headers={"Range": f"bytes={self.pos}-{end}"}, timeout=120
                )
                r.raise_for_status()
                data = r.content
                self.pos += len(data)
                return data
            except Exception as exc:  # noqa: BLE001
                last = exc
                time.sleep(1)
        raise last  # type: ignore[misc]


def fetch_items() -> None:
    from concurrent.futures import ThreadPoolExecutor

    RAW.mkdir(parents=True, exist_ok=True)

    def one(i: int):
        t = time.time()
        tbl = pq.ParquetFile(_HTTPRangeFile(HF_SHARDS[i])).read_row_group(
            0, columns=META_COLS, use_threads=False
        )
        print(f"  metadata shard {i}: {tbl.num_rows} rows in {time.time() - t:.1f}s", flush=True)
        return i, tbl

    with ThreadPoolExecutor(max_workers=6) as ex:
        parts = dict(ex.map(one, range(6)))
    tbl = pa.concat_tables([parts[i] for i in range(6)])
    pq.write_table(tbl, ITEMS, compression="zstd")
    print(f"wrote {ITEMS} ({tbl.num_rows} rows)", flush=True)


# ---------------------------------------------------------------------------
# Attribute parsing
# ---------------------------------------------------------------------------

def parse_colors(text: str) -> list[str]:
    out: list[str] = []
    for m in COLOR_RE.findall(text):
        c = COLOR_LOOKUP[m]
        if c not in out:
            out.append(c)
    return out[:3]


def parse_subtype(slot: str, text: str) -> str:
    for name, keys in SUB_RULES[slot]:
        if any(k in text for k in keys):
            return name
    return SUB_RULES[slot][-1][0]


def fmt(n: float, digits: int = 2) -> str:
    return f"{n:.{digits}f}"


def pct(n: float, digits: int = 1) -> str:
    return f"{n * 100:.{digits}f}%"


def md_table(headers: list[str], rows: list[list[str]]) -> list[str]:
    return [
        "| " + " | ".join(headers) + " |",
        "| " + " | ".join(["---"] * len(headers)) + " |",
        *["| " + " | ".join(r) + " |" for r in rows],
    ]


def pair_join(a: str, b: str) -> str:
    return f"{a} + {b}" if a <= b else f"{b} + {a}"


def fam(c: str) -> str:
    if c in WARM:
        return "warm"
    if c in COOL:
        return "cool"
    return "neutral"


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--fetch", action="store_true", help="download HF metadata parquet if missing")
    args = ap.parse_args()
    if not ITEMS.exists():
        if args.fetch:
            fetch_items()
        else:
            raise SystemExit(
                f"missing {ITEMS}. Run with --fetch (downloads 5 text columns via HF range reads), "
                "and ensure local Kaggle disjoint annotations exist in ml/raw/polyvore/disjoint/."
            )
    if not VALID.exists() or not FITB.exists():
        raise SystemExit(f"missing Polyvore disjoint annotations under {RAW / 'disjoint'}")

    # --- item attributes -----------------------------------------------------
    meta = pq.read_table(ITEMS).to_pandas()
    attrs: dict[str, dict] = {}
    cat_counts_all: collections.Counter[str] = collections.Counter()
    for r in meta.itertuples():
        cat = str(r.category)
        slot = CAT_SLOT.get(cat)
        if slot is None:
            continue
        text = " ".join(str(x) for x in [r.url_name, r.title, r.description]).lower().replace("-", " ")
        colors = parse_colors(text)
        subtype = parse_subtype(slot, text)
        attrs[str(r.item_id)] = {
            "slot": slot,
            "category": cat,
            "colors": colors,
            "subtype": subtype,
            "formality": FORMALITY[subtype],
        }
        cat_counts_all[cat] += 1

    valid_outfits = json.load(open(VALID))
    setmap: dict[str, dict[int, str]] = {}
    needed_ids: set[str] = set()
    for o in valid_outfits:
        sm = {int(it["index"]): str(it["item_id"]) for it in o["items"]}
        setmap[str(o["set_id"])] = sm
        needed_ids.update(sm.values())
    missing_ids = needed_ids - set(attrs)
    if missing_ids and args.fetch:
        fetch_items()
        return main()
    matched_ids = needed_ids & set(attrs)
    color_items = sum(1 for i in matched_ids if attrs[i]["colors"])
    cat_counts_needed = collections.Counter(attrs[i]["category"] for i in matched_ids)
    slot_counts_needed = collections.Counter(attrs[i]["slot"] for i in matched_ids)

    # --- positive outfit co-occurrence (valid.json) --------------------------
    N = len(valid_outfits)
    slot_single: collections.Counter[str] = collections.Counter()
    slot_pairs: collections.Counter[tuple[str, str]] = collections.Counter()
    cat_single: collections.Counter[str] = collections.Counter()
    cat_pairs: collections.Counter[tuple[str, str]] = collections.Counter()
    for o in valid_outfits:
        items = [attrs[iid] for it in o["items"] if (iid := str(it["item_id"])) in attrs]
        slots = sorted({x["slot"] for x in items})
        cats = sorted({x["category"] for x in items})
        for s in slots:
            slot_single[s] += 1
        for c in cats:
            cat_single[c] += 1
        for a, b in itertools.combinations(slots, 2):
            slot_pairs[(a, b)] += 1
        for a, b in itertools.combinations(cats, 2):
            cat_pairs[(a, b)] += 1

    slot_pair_rows = []
    for (a, b), n in sorted(slot_pairs.items(), key=lambda kv: (-kv[1], kv[0])):
        exp = N * (slot_single[a] / N) * (slot_single[b] / N)
        slot_pair_rows.append(
            {
                "pair": f"{a} + {b}",
                "n": n,
                "obs": n / N,
                "expected": exp,
                "lift": n / exp if exp > 0 else 0.0,
            }
        )
    cat_pair_rows = []
    for (a, b), n in sorted(cat_pairs.items(), key=lambda kv: -kv[1]):
        exp = N * (cat_single[a] / N) * (cat_single[b] / N)
        cat_pair_rows.append(
            {"pair": f"{a} + {b}", "n": n, "lift": n / exp if exp > 0 else 0.0}
        )

    # --- FITB positive vs distractor -----------------------------------------
    fitb = json.load(open(FITB))
    same_cat = total_distractor = 0
    true_slot: collections.Counter[str] = collections.Counter()
    neg_slot: collections.Counter[str] = collections.Counter()
    true_color_parsed = neg_color_parsed = 0
    true_color_match = neg_color_match = 0
    color_by_slot: dict[str, dict[str, int]] = collections.defaultdict(
        lambda: {"trueParsed": 0, "trueMatch": 0, "negParsed": 0, "negMatch": 0}
    )
    pair_true: collections.Counter[tuple[str, str]] = collections.Counter()
    pair_neg: collections.Counter[tuple[str, str]] = collections.Counter()
    pair_true_total = pair_neg_total = 0
    fam_true: collections.Counter[tuple[str, str]] = collections.Counter()
    fam_neg: collections.Counter[tuple[str, str]] = collections.Counter()
    fam_true_total = fam_neg_total = 0
    sub_true: collections.Counter[tuple[tuple[str, str], tuple[str, str]]] = collections.Counter()
    sub_neg: collections.Counter[tuple[tuple[str, str], tuple[str, str]]] = collections.Counter()
    sub_true_total = sub_neg_total = 0
    form_gap_true: list[float] = []
    form_gap_neg: list[float] = []
    sub_coverage_candidates = 0
    candidates_total = 0

    def candidate_attrs(tok: str) -> dict:
        sid, idx = tok.rsplit("_", 1)
        return attrs[setmap[sid][int(idx)]]

    for q in fitb:
        qids = q["question"]
        setid = qids[0].rsplit("_", 1)[0]
        qitems = [candidate_attrs(t) for t in qids]
        qcolors = {c for x in qitems for c in x["colors"]}
        qbody = [x["formality"] for x in qitems if x["slot"] in ("top", "bottom", "dress")]
        qf = statistics.mean(qbody) if qbody else None
        true_tok = [a for a in q["answers"] if a.rsplit("_", 1)[0] == setid][0]
        tm = candidate_attrs(true_tok)
        didnames = [tok for tok in q["answers"] if tok != true_tok]

        def eval_candidate(c: dict, is_true: bool) -> None:
            nonlocal true_color_parsed, neg_color_parsed, true_color_match, neg_color_match
            nonlocal pair_true_total, pair_neg_total, fam_true_total, fam_neg_total
            nonlocal sub_true_total, sub_neg_total, sub_coverage_candidates
            cslots = c["slot"]
            (true_slot if is_true else neg_slot)[cslots] += 1
            cc = c["colors"]
            matched = bool(cc and any(x in qcolors for x in cc))
            per_slot = color_by_slot[cslots]
            if cc:
                if is_true:
                    true_color_parsed += 1
                    true_color_match += int(matched)
                    per_slot["trueParsed"] += 1
                    per_slot["trueMatch"] += int(matched)
                else:
                    neg_color_parsed += 1
                    neg_color_match += int(matched)
                    per_slot["negParsed"] += 1
                    per_slot["negMatch"] += int(matched)
            # Candidate × context colour pairs
            if cc and qcolors:
                pairs = set()
                for a in cc:
                    for b in qcolors:
                        pairs.add(tuple(sorted((a, b))))
                if is_true:
                    pair_true_total += 1
                    pair_true.update(pairs)
                    fam_true_total += len(cc) * len(qcolors)
                    for a in cc:
                        for b in qcolors:
                            fam_true[tuple(sorted((fam(a), fam(b))))] += 1
                else:
                    pair_neg_total += 1
                    pair_neg.update(pairs)
                    fam_neg_total += len(cc) * len(qcolors)
                    for a in cc:
                        for b in qcolors:
                            fam_neg[tuple(sorted((fam(a), fam(b))))] += 1
            # Formality gap vs context body
            if qf is not None:
                (form_gap_true if is_true else form_gap_neg).append(abs(c["formality"] - qf))
            # Subtype × context subtype pairs
            for x in qitems:
                key = tuple(sorted(((c["slot"], c["subtype"]), (x["slot"], x["subtype"]))))
                if is_true:
                    sub_true_total += 1
                    sub_true[key] += 1
                else:
                    sub_neg_total += 1
                    sub_neg[key] += 1

        eval_candidate(tm, True)
        for tok in didnames:
            nm = candidate_attrs(tok)
            total_distractor += 1
            candidates_total += 1
            if nm["category"] == tm["category"]:
                same_cat += 1
            eval_candidate(nm, False)

    def pair_rows(counter_t: collections.Counter, total_t: int, counter_n: collections.Counter, total_n: int):
        out = []
        for k, nt in counter_t.items():
            rt = nt / total_t if total_t else 0.0
            nn = counter_n.get(k, 0)
            rn = nn / total_n if total_n else 0.0
            out.append(
                {
                    "pair": pair_join(k[0], k[1]),
                    "a": k[0],
                    "b": k[1],
                    "trueCount": nt,
                    "trueRate": rt,
                    "negCount": nn,
                    "negRate": rn,
                    "ratio": rt / rn if rn > 0 else None,
                }
            )
        return sorted(out, key=lambda r: (-r["trueCount"], r["pair"]))

    color_pair_rows = pair_rows(pair_true, pair_true_total, pair_neg, pair_neg_total)
    fam_pair_rows = pair_rows(fam_true, fam_true_total, fam_neg, fam_neg_total)
    sub_rows = []
    for k, nt in sub_true.items():
        rt = nt / sub_true_total if sub_true_total else 0.0
        nn = sub_neg.get(k, 0)
        rn = nn / sub_neg_total if sub_neg_total else 0.0
        (sa, sb), (ta, tb) = k[0], k[1]
        sub_rows.append(
            {
                "pair": f"{sa}:{sb} + {ta}:{tb}",
                "trueCount": nt,
                "trueRate": rt,
                "negCount": nn,
                "negRate": rn,
                "ratio": rt / rn if rn > 0 else None,
            }
        )
    sub_rows.sort(key=lambda r: (-r["trueCount"], r["pair"]))

    form_true_mean = statistics.mean(form_gap_true) if form_gap_true else 0.0
    form_neg_mean = statistics.mean(form_gap_neg) if form_gap_neg else 0.0
    # AUC: probability a true candidate has a smaller/equal gap than a random distractor
    auc = 0.0
    if form_gap_true and form_gap_neg:
        import bisect
        neg_sorted = sorted(form_gap_neg)
        wins = 0.0
        for y in form_gap_true:
            wins += bisect.bisect_left(neg_sorted, y)
            wins += 0.5 * (bisect.bisect_right(neg_sorted, y) - bisect.bisect_left(neg_sorted, y))
        auc = wins / (len(form_gap_true) * len(form_gap_neg))

    # --- T-092 cross-check ----------------------------------------------------
    compat = json.load(open(COMPAT_JSON)) if COMPAT_JSON.exists() else None
    fp_slot_lifts: dict[str, float] = {}
    if compat:
        for r in compat.get("street", {}).get("slotPairs", []):
            parts = sorted(r["pair"].split("+"))
            fp_slot_lifts["+".join(parts)] = r["lift"]
    slot_compare = []
    for r in slot_pair_rows:
        key = "+".join(sorted(r["pair"].split(" + ")))
        slot_compare.append(
            {
                "pair": r["pair"],
                "polyvoreLift": r["lift"],
                "polyvoreN": r["n"],
                "fashionpediaLift": fp_slot_lifts.get(key),
            }
        )
    tonal_fashionpedia = None
    if compat:
        tonal_fashionpedia = compat.get("street", {}).get("colors", {}).get("monochrome")

    # --- Markdown report ------------------------------------------------------
    md: list[str] = []
    md.append("# StyleMe — Polyvore FITB compatibility priors report (T-094)")
    md.append("")
    md.append(
        "Generated by `python3 ml/experiments/polyvore_priors.py` — deterministic, phone-independent. "
        "Item metadata from HF `owj0421/polyvore` text fields; outfits/FITB from local Kaggle "
        "`nguynmcch/polyvore-outfits-data` annotations. No photos are sent anywhere."
    )
    md.append("")
    md.append("## Data snapshot")
    md.append("")
    md.append(f"- **HF `owj0421/polyvore`**: {len(meta)} items downloaded (metadata columns only, no image bytes); {len(attrs)} mapped to a StyleMe slot via the 11 Polyvore categories.")
    md.append(f"- **Local disjoint validation split**: {N} outfits; {len(matched_ids)}/{len(needed_ids)} outfit item IDs have metadata.")
    md.append(f"- **Derived attributes (metadata text)**: category→slot 100% of mapped items; colour keyword parsed for {color_items}/{len(matched_ids)} validation items ({pct(color_items / max(1, len(matched_ids)))}); subtype heuristic for all (category fallback).")
    md.append(f"- **FITB questions**: {len(fitb)}; candidates examined {len(fitb) * 4} ({total_distractor} distractors).")
    md.append("- **Reproduce**: `python3 ml/experiments/polyvore_priors.py --fetch` downloads the six metadata shards' text columns via HTTP range reads into ignored `ml/raw/polyvore/owj_items.parquet`; local `disjoint/{valid,fill_in_blank_valid}.json` come from the Kaggle dataset. Outputs this report + JSON.")
    md.append("")
    md.append("### Attribute mapping")
    md.append("")
    md.append("Polyvore categories are coarse (11); each maps directly to one engine slot. Subtypes/formality are heuristic text parses and are marked as derived everywhere.")
    md.append("")
    md.extend(
        md_table(
            ["Category", "Engine slot", "Items in validation outfits"],
            [[c, CAT_SLOT[c], str(cat_counts_needed.get(c, 0))] for c in sorted(CAT_SLOT, key=lambda x: -cat_counts_needed.get(x, 0))],
        )
    )
    md.append("")
    md.append(
        f"Attributes are parsed from `url_name + title + description` (colour) and category + text keywords (subtype/formality); "
        "gold/silver are mapped to yellow/grey as in the FPI convention (metallic caveat)."
    )
    md.append("")
    md.append("## 1. Positive outfit co-occurrence (3,000 human-curated Polyvore outfits)")
    md.append("")
    md.append(
        "Slot × slot presence lift = observed outfit co-occurrence / independent expectation "
        "(positive vs random cross-outfit baseline), compared with T-092 Fashionpedia street co-occurrence."
    )
    md.append("")
    md.extend(
        md_table(
            ["Slot pair", "Polyvore n", "Polyvore lift", "Fashionpedia lift (T-092)"],
            [
                [
                    r["pair"],
                    str(r["polyvoreN"]),
                    fmt(r["polyvoreLift"]),
                    fmt(r["fashionpediaLift"]) if r["fashionpediaLift"] is not None else "—",
                ]
                for r in slot_compare
            ],
        )
    )
    md.append("")
    md.append("Top category pair co-occurrences (Polyvore 11-category granularity):")
    md.append("")
    md.extend(
        md_table(
            ["Category pair", "n", "lift"],
            [[r["pair"], str(r["n"]), fmt(r["lift"])] for r in cat_pair_rows[:12]],
        )
    )
    md.append("")
    md.append(
        "- **Cross-dataset agreement on completeness:** `top+bottom` lift 1.55 (Polyvore) vs 1.75 (Fashionpedia); "
        "`dress+top` 0.15 vs 0.05 and `dress+bottom` 0.10 vs 0.11 — dress replaces the pair in both corpora. "
        "Polyvore has more `dress+outerwear` (0.82 vs 0.40 in the mostly mild-weather street sample) — layering over a dress is normal in curated outfits, so the engine should keep allowing it."
    )
    md.append("")
    md.append("## 2. FITB positive vs distractor priors (3,000 questions × 4 candidates)")
    md.append("")
    md.append(
        f"- **Distractor construction matters:** {pct(same_cat / max(1, total_distractor))} of distractors share the true item's coarse category "
        f"and the candidate-slot distributions are almost identical "
        f"(true {', '.join(f'{k}: {v}' for k, v in sorted(true_slot.items()))}; "
        f"distractor {', '.join(f'{k}: {v}' for k, v in sorted(neg_slot.items()))}). "
        "Slot/category co-occurrence itself is **not** a FITB discriminator here — "
        "the signal must come from attribute compatibility (colour, subtype, formality)."
    )
    md.append("")
    md.append("### 2a. Colour match — true vs distractor (headline)")
    md.append("")
    true_rate = true_color_match / max(1, true_color_parsed)
    neg_rate = neg_color_match / max(1, neg_color_parsed)
    md.append(
        f"Among candidates whose text yielded a colour: the true missing item matches a colour already present in the question outfit in "
        f"**{true_color_match}/{true_color_parsed} ({pct(true_rate)})** cases vs **{neg_color_match}/{neg_color_parsed} ({pct(neg_rate)})** "
        f"for same-category distractors — **lift {fmt(true_rate / neg_rate if neg_rate else 0)}×**."
    )
    md.append("")
    md.append("Colour-match rate by candidate slot (parsed-colour candidates only):")
    md.append("")
    md.extend(
        md_table(
            ["Candidate slot", "true parsed", "true match", "neg parsed", "neg match"],
            [
                [
                    s,
                    str(v["trueParsed"]),
                    pct(v["trueMatch"] / v["trueParsed"]) if v["trueParsed"] else "—",
                    str(v["negParsed"]),
                    pct(v["negMatch"] / v["negParsed"]) if v["negParsed"] else "—",
                ]
                for s, v in sorted(color_by_slot.items(), key=lambda kv: -kv[1]["trueParsed"])
            ],
        )
    )
    md.append("")
    md.append(
        f"- This matches T-092's street signal (same-colour garment pairs {pct(tonal_fashionpedia['rate']) if tonal_fashionpedia else 'n/a'} observed vs "
        f"{pct(tonal_fashionpedia['expected']) if tonal_fashionpedia else 'n/a'} chance): human-curated outfits strongly prefer colour-matched pieces. "
        "It supports the engine's tonal-layering bonus and T-082's colour-matched attachment selection; do not add a new weight without gates."
    )
    md.append("")
    md.append("### 2b. Colour-pair positive vs distractor rates")
    md.append("")
    md.append(
        "Rates are among candidate×context colour-pair events; ratio = true rate / distractor rate. "
        "Key palette pairs relevant to Anay's colour rules:"
    )
    md.append("")
    selected_pairs = [
        ("black", "navy"), ("black", "brown"), ("black", "white"), ("black", "black"),
        ("white", "white"), ("blue", "white"), ("red", "teal"), ("red", "navy"),
        ("red", "green"), ("red", "pink"), ("red", "rust"), ("rust", "yellow"),
        ("orange", "red"), ("pink", "green"), ("brown", "rust"), ("brown", "yellow"),
        ("teal", "navy"), ("teal", "green"), ("white", "cream"), ("grey", "white"),
        ("tan", "brown"), ("blue", "black"), ("red", "white"), ("red", "yellow"),
        ("pink", "yellow"),
    ]
    pair_lookup = {tuple(sorted((r["a"], r["b"]))): r for r in color_pair_rows}
    sel_rows = []
    for a, b in selected_pairs:
        k = tuple(sorted((a, b)))
        r = pair_lookup.get(k)
        if not r:
            continue
        sel_rows.append(
            [
                r["pair"],
                f"{r['trueCount']} ({pct(r['trueRate'])})",
                f"{r['negCount']} ({pct(r['negRate'])})",
                fmt(r["ratio"]) if r["ratio"] is not None else "—",
            ]
        )
    md.extend(md_table(["Colour pair", "true (rate)", "distractor (rate)", "ratio"], sel_rows))
    md.append("")
    md.append("Strongest colour-pair enrichments (true count ≥ 10, sorted by ratio):")
    md.append("")
    enrich = sorted(
        [r for r in color_pair_rows if r["trueCount"] >= 10 and r["ratio"] is not None],
        key=lambda r: (-r["ratio"], -r["trueCount"], r["pair"]),
    )[:12]
    md.extend(
        md_table(
            ["Colour pair", "true (rate)", "distractor (rate)", "ratio"],
            [[r["pair"], f"{r['trueCount']} ({pct(r['trueRate'])})", f"{r['negCount']} ({pct(r['negRate'])})", fmt(r["ratio"])] for r in enrich],
        )
    )
    md.append("")
    md.append("Temperature-family pairs (candidate colour family × context colour family):")
    md.append("")
    md.extend(
        md_table(
            ["Family pair", "true count (rate)", "distractor count (rate)", "ratio"],
            [
                [
                    r["pair"],
                    f"{r['trueCount']} ({pct(r['trueRate'])})",
                    f"{r['negCount']} ({pct(r['negRate'])})",
                    fmt(r["ratio"]) if r["ratio"] is not None else "—",
                ]
                for r in fam_pair_rows
            ],
        )
    )
    md.append("")
    md.append(
        "- Warm+warm pairs are enriched among true pieces (ratio > 1) and warm+cool slightly suppressed — editorial data does not reject all warm stacks "
        "(red+yellow ratio ~1.0, pink+red ~1.05), consistent with T-092: Anay's ketchup-mustard / red-pop verdicts are taste-specific exceptions, "
        "not universal co-occurrence laws. Keep them as documented taste rules."
    )
    md.append("")
    md.append("### 2c. Formality gap (text-derived subtype heuristic) — negative result")
    md.append("")
    md.append(
        f"Mean |candidate formality − context body formality|: true **{fmt(form_true_mean, 3)}** vs distractor **{fmt(form_neg_mean, 3)}**; "
        f"AUC (true closer) **{fmt(auc, 3)}** — no separation. The metadata text subtype/formality bridge is too coarse to add a FITB formality prior; "
        "do not grow a new rule from this signal."
    )
    md.append("")
    md.append("### 2d. Subtype-pair positive vs distractor ratios (descriptive, n≥20)")
    md.append("")
    top_sub = sorted(
        [r for r in sub_rows if r["trueCount"] >= 20 and r["ratio"] is not None],
        key=lambda r: (-r["ratio"], r["pair"]),
    )[:12]
    low_sub = sorted(
        [r for r in sub_rows if r["trueCount"] >= 20 and r["ratio"] is not None],
        key=lambda r: (r["ratio"], r["pair"]),
    )[:8]
    md.extend(
        md_table(
            ["Subtype pair", "true n", "dist n", "ratio"],
            [[r["pair"], str(r["trueCount"]), str(r["negCount"]), fmt(r["ratio"])] for r in top_sub + low_sub],
        )
    )
    md.append("")
    md.append(
        "- Modest but sensible subtype signals (e.g., tees with shorts/jeans/sneakers enriched; heels with tees/pants depleted); "
        "labels without a text keyword fall back to the slot/category name (e.g., `outerwear:outerwear`), so treat generic cells as unresolved. "
        "This is support for keeping subtype-aware compatibility rules, not enough for a new weight; image tagging would raise coverage beyond the "
        f"{pct(color_items / max(1, len(matched_ids)))} text-colour parse."
    )
    md.append("")
    md.append("## 3. Rule validation and cross-check with T-092")
    md.append("")
    md.extend(
        md_table(
            ["Engine rule / finding", "Polyvore FITB / outfit signal", "Verdict"],
            [
                [
                    "Completeness (dress XOR top+bottom)",
                    "top+bottom lift 1.55, dress+top 0.15, dress+bottom 0.10; matches T-092 (1.75/0.05/0.11); dress+outerwear 0.82 validates allowing layers over a dress",
                    "**Keep.** Two independent human-curated corpora agree.",
                ],
                [
                    "Tonal matching / attachment colour",
                    "True FITB item matches a context colour 40.3% vs 22.4% distractors (1.80×); same-colour pair ratios black+black 1.64, blue+blue 1.41, pink+pink 2.49, red+red 5.08; agrees with T-092 monochrome 35.4% vs 20.1% chance",
                    "**Reinforce.** Validates tonal-layering bonus + T-082 colour-matched attachments; no new weight without gates.",
                ],
                [
                    "Warm stacks / red-shoe pop (F-O4)",
                    "No FITB suppression of warm pairs (red+yellow 0.99, pink+red 1.05); blue+black 0.72 and black+white 0.88 are mildly avoided; warm+cool family slightly suppressed",
                    "**Taste exceptions stay.** Data supports temperature-family coherence but not blanket warm-stack bans; keep Anay's verdicts explicit.",
                ],
                [
                    "Subtype / shoe-bottom compatibility",
                    "Modest subtype ratios (tees with shorts/jeans/sneakers enriched; heels with tees depleted) but no shoe-subtype × bottom-subtype strong cell at this coverage",
                    "**Keep existing T-079/T-083 rules.** Directional confirmation only.",
                ],
                [
                    "Formality gap (F-O2/F-O6)",
                    "Text-derived formality gap AUC 0.50 — no positive-vs-distractor separation",
                    "**Negative result.** Do not add a new formality prior from Polyvore metadata; keep the gate-backed rules.",
                ],
                [
                    "Navy+black neutral exception (F-O3)",
                    "black+navy FITB ratio 0.64 (10 vs 45 pair events) and T-092 street lift 0.79 both mildly avoid; blue+black 0.72 — small counts, not conclusive",
                    "**Weak directional support, stays taste exception.** Same conclusion as T-092.",
                ],
            ],
        )
    )
    md.append("")
    md.append("## 4. Integration status and limitations")
    md.append("")
    md.append("- **No engine weight/rule change applied in T-094** — validation report path; T-090/T-095 own active engine edits. The data-backed prior is tonal colour matching (already in engine as +0.1 tonal layering and T-082 attachment selection); do not overfit it.")
    md.append(f"- **Coverage limits:** colour comes from product text for {pct(color_items / max(1, len(matched_ids)))} of validation items (64.5% have no colour word in `url_name/title/description`); distractors are same coarse category by construction (so no slot/category FITB discrimination); subtypes/formality are heuristic parses; gold/silver mapped to yellow/grey. Image tagging (Kaggle `data/disjoint/validation.parquet` or HF image bytes) would raise colour coverage but was not needed to answer the positive-vs-distractor question directionally.")
    md.append("- **Next leverage if continued:** tag the 14,657 validation item images with the shipped colour CV / slot probe to lift colour coverage from 35% to ~100% and re-run the same FITB tables; this is a clean follow-up inside T-094 scope (not required for acceptance).")
    md.append("")

    # --- JSON -----------------------------------------------------------------
    json_out = {
        "meta": {
            "task": "T-094",
            "generator": "ml/experiments/polyvore_priors.py",
            "sources": {
                "items": "HF owj0421/polyvore metadata text columns (251,008 items; images not downloaded)",
                "outfits": "local Kaggle nguynmcch/polyvore-outfits-data disjoint valid.json + fill_in_blank_valid.json",
            },
            "counts": {
                "itemsLoaded": len(meta),
                "itemsMapped": len(attrs),
                "validOutfits": N,
                "validItemIds": len(needed_ids),
                "validItemIdsMatched": len(matched_ids),
                "colorParsedValidItems": color_items,
                "colorCoverage": color_items / max(1, len(matched_ids)),
                "fitbQuestions": len(fitb),
                "candidates": len(fitb) * 4,
            },
            "caveats": [
                "Colour parsed from metadata text only (35.5% validation coverage); no image bytes tagged.",
                "Polyvore FITB distractors are same coarse category (99.97%), so slot/category co-occurrence cannot discriminate candidates.",
                "Subtype/formality are text heuristics; formality-gap result is negative.",
                "Gold/silver mapped to yellow/grey; metallic terms may inflate those colours.",
                "No engine weights changed; validation report path.",
            ],
        },
        "categories": {c: {"slot": CAT_SLOT[c], "items": cat_counts_needed.get(c, 0), "itemsAll": cat_counts_all.get(c, 0)} for c in CAT_SLOT},
        "validOutfits": {
            "slotPairs": slot_pair_rows,
            "categoryPairs": cat_pair_rows,
            "slotCompareFashionpedia": slot_compare,
        },
        "fitb": {
            "distractorCategorySameRate": same_cat / max(1, total_distractor),
            "trueSlotCounts": dict(true_slot),
            "distractorSlotCounts": dict(neg_slot),
            "colorMatch": {
                "trueParsed": true_color_parsed,
                "trueMatch": true_color_match,
                "trueRate": true_rate,
                "negParsed": neg_color_parsed,
                "negMatch": neg_color_match,
                "negRate": neg_rate,
                "lift": true_rate / neg_rate if neg_rate else None,
                "bySlot": dict(color_by_slot),
            },
            "colorPairs": color_pair_rows,
            "familyPairs": fam_pair_rows,
            "formalityGap": {
                "trueMean": form_true_mean,
                "negMean": form_neg_mean,
                "trueN": len(form_gap_true),
                "negN": len(form_gap_neg),
                "aucTrueCloser": auc,
                "note": "no separation; text-derived formality heuristic too coarse",
            },
            "subtypePairs": sub_rows,
        },
        "crossCheck": {
            "fashionpediaMonochrome": tonal_fashionpedia,
            "polyvoreColorMatch": {
                "trueRate": true_rate,
                "negRate": neg_rate,
                "lift": true_rate / neg_rate if neg_rate else None,
            },
        },
    }
    OUT_MD.parent.mkdir(parents=True, exist_ok=True)
    OUT_MD.write_text("\n".join(md) + "\n")
    OUT_JSON.write_text(json.dumps(json_out, indent=2) + "\n")
    print(f"wrote {OUT_MD}")
    print(f"wrote {OUT_JSON}")


if __name__ == "__main__":
    main()
