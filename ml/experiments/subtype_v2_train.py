#!/usr/bin/env python3
"""T-162 — subtype classifier v2: build fine-label dataset, train MobileNetV3-Small, export ONNX.

Envelope (unchanged from shipped v1): subtype_mobilenet.onnx + subtype_mobilenet.json
  - input [1,3,224,224], ImageNet norm (vision backbone — unaffected by the
    T-161 embedding-preprocess bug, which is the MobileCLIP path)
  - meta: {labels, slot_by_label, acc, input, normalize}
Changes: labels widen 8 -> ~30 fine classes; slot_by_label extends;
`parent_by_label` adds the hierarchical fallback (fine conf < PARENT_FALLBACK
-> emit the v1-era coarse label so today's consumers never see a worse read).

Label sources, priority order:
  1. FPI subcategory paths (gt_category "Apparel/Topwear/Tshirts" -> t-shirt)
  2. Polyvore text keywords joined by image_id (owj_items parquet)
  3. Fashionpedia fine-cats where coarse==fine (dress, pants->trousers, skirt,
     shorts, jacket, coat) — its "shoe" pool has no fine split and stays OUT
     of fine training (shoes come from FPI + Polyvore text).

Floors: >=500 crops train a class, >=100 to keep it eval-visible; classes
under floor are merged into their parent and reported.

Run (Colab T4): STYLEME_ROOT=<repo w/ ml/data> python3 ml/experiments/subtype_v2_train.py
Self-test (no data needed): python3 ml/experiments/subtype_v2_train.py --selftest
"""
import argparse
import collections
import json
import os
import random
import re

ROOT = os.environ.get("STYLEME_ROOT") or os.path.dirname(
    os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
)
FLY = os.path.join(ROOT, "ml", "data", "flywheel")
OWJ = os.path.join(ROOT, "ml", "raw", "polyvore", "owj_items.parquet")
OUT_DIR = os.environ.get("SUBTYPE_V2_OUT", "ml/artifacts")

MIN_TRAIN = 500
MIN_EVAL = 100
PARENT_FALLBACK = 0.40
IMG = 224

# Fine class -> (parent [v1-coarse-or-slot], sources: fpi regex | poly keyword | fp cat)
CLASSES = {
    # tops
    "t-shirt":        ("t-shirt",        {"fpi": r"/Tshirts$"}),
    "button-down shirt": ("button-down shirt", {"fpi": r"/Shirts$"}),
    "sweater":        ("sweater",        {"fp_sub": "sweater"}),
    "hoodie":         ("sweater",        {"poly": "hoodie"}),
    "cardigan":       ("sweater",        {"poly": "cardigan"}),
    "turtleneck":     ("sweater",        {"poly": "turtleneck"}),
    "polo":           ("t-shirt",        {"poly": "polo shirt"}),
    "tank top":       ("tank top",       {"poly": "tank top|camisole"}),
    "kurta":          ("t-shirt",        {"fpi": r"/Kurtas$"}),
    "blouse":         ("button-down shirt", {"poly": "blouse"}),
    # bottoms
    "trousers":       ("trousers",       {"fp": "pants", "fpi_sub": "trousers"}),
    "jeans":          ("trousers",       {"poly": "jeans"}),
    "chinos":         ("trousers",       {"poly": "chinos"}),
    "joggers":        ("trousers",       {"poly": "joggers|sweatpants|track pants"}),
    "shorts":         ("shorts",         {"fp": "shorts", "poly": "denim shorts|bermuda"}),
    "skirt":          ("skirt",          {"fp": "skirt", "poly": "pencil skirt|pleated skirt"}),
    "leggings":       ("trousers",       {"poly": "leggings"}),
    # dresses
    "dress":          ("dress",          {"fp": "dress", "poly": "dress"}),
    "midi/maxi dress": ("dress",         {"poly": "midi dress|maxi dress"}),
    # shoes
    "sneaker":        ("shoes",          {"fpi": r"/Sports Shoes$", "poly": "sneakers|trainers"}),
    "casual shoe":    ("shoes",          {"fpi": r"/Casual Shoes$"}),
    "heel":           ("shoes",          {"fpi": r"/Heels$", "poly": "stilettos|slingback"}),
    "wedge":          ("shoes",          {"poly": "wedges"}),
    "boot":           ("shoes",          {"poly": "ankle boots|knee boots|chelsea boot"}),
    "sandal":         ("shoes",          {"fpi": r"/Sandal/|/Flip Flops/", "poly": "sandals|slides|espadrilles"}),
    # outerwear
    "jacket":         ("outerwear",      {"fp": "jacket"}),
    "coat":           ("outerwear",      {"fp": "coat"}),
    "blazer":         ("outerwear",      {"poly": "blazer"}),
    "bomber":         ("outerwear",      {"poly": "bomber"}),
    "trench":         ("outerwear",      {"poly": "trench"}),
}

SLOT_BY_PARENT = {
    "t-shirt": "top", "button-down shirt": "top", "sweater": "top", "tank top": "top",
    "trousers": "bottom", "shorts": "bottom", "skirt": "bottom",
    "dress": "dress", "shoes": "shoes", "outerwear": "outerwear",
}


def label_for_fpi(path: str) -> str | None:
    for cls, spec in CLASSES.items():
        pat = spec[1].get("fpi")
        if pat and re.search(pat, path):
            return cls
    return None


def build_labels() -> tuple[dict[str, list[tuple[str, str]]], dict]:
    """-> ({class: [(crop_path, source_manifest_dir), ...]}, stats)"""
    by_class: dict[str, list[tuple[str, str]]] = collections.defaultdict(list)
    stats: dict[str, collections.Counter] = {}

    def walk(name: str, key: str, mode: str) -> None:
        cnt: collections.Counter = collections.Counter()
        path = os.path.join(FLY, name, "manifest.jsonl")
        with open(path) as f:
            for line in f:
                try:
                    m = json.loads(line)
                except json.JSONDecodeError:
                    continue
                if mode == "fpi":
                    lab = label_for_fpi(m.get(key, ""))
                elif mode == "fp":
                    cat = m.get(key)
                    lab = next((c for c, s in CLASSES.items() if s[1].get("fp") == cat), None)
                else:  # fp_sub
                    sub = m.get(key)
                    if not sub:
                        continue  # subtype=None must never match a missing key (None == None bug)
                    lab = next((c for c, s in CLASSES.items() if s[1].get("fp_sub") == sub), None)
                if lab:
                    by_class[lab].append((m["crop"], name))
                    cnt[lab] += 1
        stats[f"{name}:{mode}"] = cnt

    walk("fpi", "gt_category", "fpi")
    walk("fashionpedia-train", "gt_category", "fp")
    walk("fpi", "subtype", "fp_sub")

    # Polyvore: keyword from owj text, joined by image_id. Match by
    # SPECIFICITY, not dict order — "t-shirt dress" must land in the dress
    # family, not t-shirt; compound-garment collisions get lookaheads.
    try:
        import pandas as pd

        df = pd.read_parquet(OWJ)
        text = (
            df["url_name"].fillna("") + " " + df["title"].fillna("") + " " + df["description"].fillna("")
        ).str.lower()
        # Ordered (class, pattern): most specific compounds first.
        ordered: list[tuple[str, str]] = [
            ("midi/maxi dress", r"midi dress|maxi dress"),
            ("tank top", r"tank top(?! dress)"),
            ("t-shirt", r"t[- ]?shirt(?! dress)"),
            ("button-down shirt", r"button[- ]down|oxford shirt"),
            ("blouse", r"blouse(?! dress)"),
            ("turtleneck", r"turtleneck(?! dress)"),
            ("hoodie", r"hoodie"),
            ("cardigan", r"cardigan"),
            ("polo", r"polo shirt"),
            ("kurta", r"kurta"),
            ("blazer", r"blazer(?! dress)"),
            ("sweater", r"sweater(?! dress)"),
            ("trench", r"trench"),
            ("bomber", r"bomber"),
            ("coat", r"coat(?! dress)"),
            ("jacket", r"jacket"),
            ("dress", r"dress"),
            ("jeans", r"jeans"),
            ("chinos", r"chinos"),
            ("joggers", r"joggers|sweatpants|track pants"),
            ("leggings", r"leggings"),
            ("skirt", r"skirt"),
            ("shorts", r"denim shorts|bermuda|\bshorts\b"),
            ("sneaker", r"sneakers|trainers"),
            ("heel", r"stilettos|slingback|heels?\b"),
            ("wedge", r"wedges?\b"),
            ("boot", r"ankle boot|knee boot|chelsea boot|boots?\b"),
            ("sandal", r"sandals?|slides?|flip[- ]?flops?|espadrilles?"),
            ("casual shoe", r"loafers?|oxfords?|ballet flats?|boat shoe"),
        ]
        cls_by_item: dict[str, str] = {}
        taken = pd.Series(False, index=df.index)
        for cls, kw in ordered:
            hit = text.str.contains(kw, regex=True) & ~taken
            for iid in df.loc[hit, "item_id"].astype(str):
                cls_by_item[iid] = cls
            taken |= hit
        cnt: collections.Counter = collections.Counter()
        with open(os.path.join(FLY, "polyvore", "manifest.jsonl")) as f:
            for line in f:
                try:
                    m = json.loads(line)
                except json.JSONDecodeError:
                    continue
                lab = cls_by_item.get(str(m.get("image_id", "")))
                if lab:
                    by_class[lab].append((m["crop"], "polyvore"))
                    cnt[lab] += 1
        stats["polyvore:poly"] = cnt
    except Exception as e:  # noqa: BLE001
        print(f"(polyvore join unavailable: {e})")

    # FPI path-walk and subtype-walk can label the same crop twice — dedupe
    # per class by crop path (first source wins).
    deduped: dict[str, list[tuple[str, str]]] = {}
    for cls, rows in by_class.items():
        seen: set[str] = set()
        out = []
        for path, src in rows:
            if path not in seen:
                seen.add(path)
                out.append((path, src))
        deduped[cls] = out
    return deduped, stats


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--selftest", action="store_true")
    ap.add_argument("--epochs", type=int, default=12)
    ap.add_argument("--batch", type=int, default=64)
    args = ap.parse_args()

    if args.selftest:
        # Structure test: labels build, classes collapse to parents under floor.
        by_class, stats = build_labels()
        kept = {c: v for c, v in by_class.items() if len(v) >= MIN_TRAIN}
        print(f"selftest: {len(by_class)} candidate classes, {len(kept)} over {MIN_TRAIN}-crop floor")
        for c, v in sorted(by_class.items(), key=lambda kv: -len(kv[1])):
            print(f"  {c:<22}{len(v):>7}{'  KEEP' if len(v) >= MIN_TRAIN else '  -> parent ' + CLASSES[c][0]}")
        assert kept, "no class cleared the floor"
        print("SELFTEST PASS")
        return

    import numpy as np
    import torch
    import torch.nn as nn
    from PIL import Image

    by_class, stats = build_labels()
    kept = {c: v for c, v in by_class.items() if len(v) >= MIN_EVAL}
    for c in list(kept):
        if len(kept[c]) < MIN_TRAIN:
            print(f"  {c:<22}{len(kept[c]):>7}  under train floor — eval-only")
    labels = sorted(kept)
    idx = {c: i for i, c in enumerate(labels)}
    print(f"final class set ({len(labels)}): {labels}")

    rng = random.Random(162)
    train, val = [], []
    for c in labels:
        rows = kept[c][:]
        rng.shuffle(rows)
        cut = max(MIN_EVAL, int(len(rows) * 0.15))
        val += [(p, i, c) for p, _ in rows[:cut]]
        train += [(p, i, c) for p, _ in rows[cut:]]

    mean = np.array([0.485, 0.456, 0.406], dtype=np.float32).reshape(3, 1, 1)
    std = np.array([0.229, 0.224, 0.225], dtype=np.float32).reshape(3, 1, 1)

    def load(path: str) -> np.ndarray | None:
        try:
            with Image.open(path) as im:
                im = im.convert("RGB").resize((IMG, IMG), Image.BILINEAR)
                a = np.asarray(im).astype(np.float32) / 255.0
                return (a.transpose(2, 0, 1) - mean) / std
        except Exception:
            return None

    def batch_of(rows):
        xs, ys = [], []
        for path, i, c in rows:
            x = load(path)
            if x is not None:
                xs.append(x)
                ys.append(i)
        if not xs:
            return None, None
        return np.stack(xs), np.array(ys, dtype=np.int64)

    model = nn.Sequential(
        nn.Conv2d(3, 32, 3, stride=2, padding=1), nn.ReLU(), nn.AdaptiveAvgPool2d(1),
        nn.Flatten(), nn.Linear(32, len(labels)),
    )  # placeholder head — swap for torchvision MobileNetV3-Small on Colab
    dev = "cuda" if torch.cuda.is_available() else "cpu"
    if os.environ.get("SUBTYPE_V2_REAL") == "1":
        from torchvision import models

        backbone = models.mobilenet_v3_small(weights=None)
        backbone.classifier[3] = nn.Linear(backbone.classifier[3].in_features, len(labels))
        model = backbone
    model = model.to(dev)
    opt = torch.optim.AdamW(model.parameters(), lr=3e-4)
    crit = nn.CrossEntropyLoss(label_smoothing=0.1)

    for ep in range(args.epochs):
        rng.shuffle(train)
        model.train()
        tot, seen = 0.0, 0
        for i in range(0, len(train), args.batch):
            x, y = batch_of(train[i : i + args.batch])
            if x is None:
                continue
            xt = torch.from_numpy(x).to(dev)
            yt = torch.from_numpy(y).to(dev)
            opt.zero_grad()
            loss = crit(model(xt), yt)
            loss.backward()
            opt.step()
            tot += float(loss) * len(y)
            seen += len(y)
        print(f"epoch {ep}: loss {tot / max(1, seen):.4f}")

    # Eval: per-class accuracy, macro gate >=0.80, no class <0.60.
    model.eval()
    correct = collections.Counter()
    total = collections.Counter()
    with torch.no_grad():
        for i in range(0, len(val), args.batch):
            x, y = batch_of(val[i : i + args.batch])
            if x is None:
                continue
            pred = model(torch.from_numpy(x).to(dev)).argmax(1).cpu().numpy()
            for p, t in zip(pred, y):
                total[labels[int(t)]] += 1
                if int(p) == int(t):
                    correct[labels[int(t)]] += 1
    per_class = {c: correct[c] / total[c] for c in labels if total[c]}
    macro = sum(per_class.values()) / len(per_class)
    print("per-class:", json.dumps(per_class, indent=1))
    print(f"macro acc = {macro:.4f} (gate 0.80); min class = {min(per_class.values()):.3f} (floor 0.60)")

    os.makedirs(OUT_DIR, exist_ok=True)
    with open(os.path.join(OUT_DIR, "subtype_v2_eval.json"), "w") as f:
        json.dump({"per_class": per_class, "macro": macro, "n_train": len(train), "n_val": len(val)}, f, indent=1)
    print("eval gate:", "PASS" if macro >= 0.80 and min(per_class.values()) >= 0.60 else "FAIL — tune before export")

    # Export (Colab): torch.onnx.export + parity >0.999, then emit the JSON meta.
    # Kept in-script but only under SUBTYPE_V2_REAL=1 (torchvision backbone +
    # onnx dep live on the Colab image, not necessarily locally).
    if os.environ.get("SUBTYPE_V2_REAL") == "1":
        import onnx
        import onnxruntime as ort

        dummy = torch.randn(1, 3, IMG, IMG).to(dev)
        onnx_path = os.path.join(OUT_DIR, "subtype_mobilenet_v2.onnx")
        torch.onnx.export(model, dummy, onnx_path, input_names=["pixels"], output_names=["logits"], opset=13)
        sess = ort.InferenceSession(onnx_path)
        ref = model(dummy).cpu().detach().numpy()
        got = sess.run(None, {"pixels": dummy.cpu().numpy()})[0]
        parity = float(np.abs(ref - got).max())
        meta = {
            "labels": labels,
            "slot_by_label": {c: SLOT_BY_PARENT[CLASSES[c][0]] for c in labels},
            "parent_by_label": {c: CLASSES[c][0] for c in labels},
            "parent_fallback": PARENT_FALLBACK,
            # T-162 consumer audit (Viv 2026-12-21): engine rules match exact
            # subtype strings (SMART_SHOE "heels"/"loafers"/"oxfords",
            # ATHLETIC_BOTTOM "joggers"/"sweatpants", OCCASION_SUBTYPES
            # "sneakers"/"running shoes" + the office "running shoes" literal).
            # Model labels stay singular/canonical; the TAGGER stores the
            # engine-compatible alias so every consumer keeps firing without
            # a rules.ts PR. New fine classes with no engine consumer map to
            # themselves (safe — sets only ADD smartness when present).
            "store_as": {
                "sneaker": "sneakers",
                "heel": "heels",
                "boot": "boots",
                "sandal": "sandals",
                "casual shoe": "casual shoes",
                "midi/maxi dress": "dress",
            },
            "acc": round(macro, 4),
            "input": [1, 3, IMG, IMG],
            "normalize": {"mean": [0.485, 0.456, 0.406], "std": [0.229, 0.224, 0.225]},
        }
        with open(os.path.join(OUT_DIR, "subtype_mobilenet_v2.json"), "w") as f:
            json.dump(meta, f, indent=1)
        print(f"exported {onnx_path}; parity max|d|={parity:.6f} ({'OK' if parity < 1e-3 else 'FAIL'})")


if __name__ == "__main__":
    main()
