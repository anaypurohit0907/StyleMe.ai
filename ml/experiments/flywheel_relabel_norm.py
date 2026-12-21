#!/usr/bin/env python3
"""
T-163 — flywheel relabel on the T-161-fixed tagger (multi-slice; slice 1 = T-113 pack).

T-161 root cause (2026-12-21): every pre-fix ONNX embedding was computed with
ImageNet mean/std + stretch resize instead of raw 0..1 + bilinear. Flywheel
manifests were labeled by the broken pass. This re-labels one crop pack with
the FIXED pipeline and reports per-field flip rates — the contamination
number for sizing downstream retraining.

ZERO duplicated pipeline code: imports `ml/experiments/segment_flywheel.py`
(the T-104 original manifest writer, T-161-fixed) and calls its
`label_crop(tagger, im)` — identical to what the flywheel will run in slice 2.

Layout on the Colab VM (segment_flywheel reads ROOT from $STYLEME_ROOT):
    STYLEME_ROOT=/content
    /content/artifacts/*             (vision-v2 weights; md5-verified vs the
                                      shipped apps/mobile/assets/vision bundle)
    /content/taxonomy.yaml
    /content/ml/experiments/segment_flywheel.py
    /content/t163_pack.tar           (slice 1 pack: crops/ + labels.jsonl +
                                       old_fields.json; other slices carry their
                                       own pack tar, see T163_BUNDLE/T163_PACK_TAR)
    /content/flywheel_relabel_norm.py (this script)

One script, many slices (slice 1 = all defaults):
    colab new --session <sess> && colab upload -s <sess> /tmp/opencode/<bundle> /content/<bundle>
    colab exec -s <sess> --file <LOCAL path to this script> \
        --env STYLEME_ROOT=/content --env GH_TOKEN=$(gh auth token) \
        [--env T163_BUNDLE=/content/t163_fpi_bundle.tar --env T163_PACK_TAR=/content/t163_fpi_pack.tar \
         --env T163_PACK=/content/t163_fpi_pack --env T163_OUT=flywheel_relabel_fpi] \
        --timeout 14400

Pack formats: labels.jsonl (outfit mode: {"image_id","crops":[...]}) OR
crops.jsonl (flat mode: {"crop","image_id"} per row — fpi/polyvore/fpi-train
manifests are per-crop); both need old_fields.json (old tagger fields keyed by
crop basename) + crops/<basename>.jpg.

Outputs (GitHub contents API, T-113 self-upload pattern + crash catcher):
    ml/artifacts/<OUT>.json          (report; slice 1 OUT = flywheel_relabel_slice1)
    ml/artifacts/<OUT>_rows.jsonl    (per-crop new fields; splice into ml/data
                                      manifests locally)
"""
from __future__ import annotations

import base64
import json
import os
import subprocess
import sys
import tarfile
import time
import urllib.request
from collections import Counter
from pathlib import Path

import numpy as np
from PIL import Image

# env-parametrized so one script runs every slice on the same VM (slice 1 = defaults)
BUNDLE = Path(os.environ.get("T163_BUNDLE", "/content/t163_bundle.tar"))
# comma-listed so big packs can be split across <~300MB upload chunks
PACK_TARS = [p for p in os.environ.get("T163_PACK_TAR", "/content/t163_pack.tar").split(",") if p]
PACK = Path(os.environ.get("T163_PACK", "/content/t163_pack"))
OUT = os.environ.get("T163_OUT", "flywheel_relabel_slice1")
GH_REPO = os.environ.get("GH_REPO", "anaypurohit0907/StyleMe.ai")

# fields T-161 says were contaminated (encoder probe/zero-shot)
CONTA_FIELDS = ["slot", "formality", "pattern", "fit", "season"]
# fields that must NOT change (parity checks: classical CV + MobileNet contract)
INVAR_FIELDS = ["colors", "material", "subtype"]


def pfile(name: str) -> Path:
    """Pack file: in the pack tar, or alongside it in /content (bundle layout)."""
    p = PACK / name
    if p.exists():
        return p
    q = Path("/content") / name
    if q.exists():
        return q
    raise SystemExit(f"pack missing {name}")


def setup_layout() -> None:
    """Bundle -> the /content layout segment_flywheel expects (STYLEME_ROOT=/content)."""
    with tarfile.open(BUNDLE) as t:
        t.extractall("/content", filter="data")
    for p in (
        "/content/artifacts/mobileclip_s1_image.onnx",
        "/content/artifacts/probes.json",
        "/content/taxonomy.yaml",
        "/content/ml/experiments/segment_flywheel.py",
    ):
        if not Path(p).exists():
            raise SystemExit(f"bundle missing {p}")
    if not PACK.exists():
        for pt in PACK_TARS:
            with tarfile.open(pt) as t:
                t.extractall(PACK, filter="data")

    if not (PACK / "crops.jsonl").exists() and not (PACK / "labels.jsonl").exists() \
            and not Path("/content/crops.jsonl").exists() and not Path("/content/labels.jsonl").exists():
        raise SystemExit("pack missing crops.jsonl (flat) or labels.jsonl (outfit)")
    pfile("old_fields.json")
    print(
        f"layout ok: {len(list((PACK / 'crops').glob('*')))} crops in pack",
        flush=True,
    )


def upload_artifact(name: str, blob: bytes, status: str = "complete") -> None:
    token = os.environ.get("GH_TOKEN")
    if not token:
        print(f"upload {name}: no GH_TOKEN — NOT persisted", flush=True)
        return
    import urllib.error

    url = f"https://api.github.com/repos/{GH_REPO}/contents/ml/artifacts/{name}"
    hdr = {"Authorization": f"Bearer {token}", "Content-Type": "application/json"}
    payload = {
        "message": f"ml: T-163 flywheel relabel ({name}, {status})",
        "content": base64.b64encode(blob).decode(),
    }
    try:
        meta = json.load(urllib.request.urlopen(urllib.request.Request(url, headers=hdr)))
        payload["sha"] = meta["sha"]
    except urllib.error.HTTPError as e:
        if e.code != 404:
            print(f"upload {name}: base read failed ({e.code})", flush=True)
            return
    for attempt in (1, 2):
        req = urllib.request.Request(url, data=json.dumps(payload).encode(), headers=hdr, method="PUT")
        try:
            json.load(urllib.request.urlopen(req))
            print(f"UPLOADED {name} ({status}, attempt {attempt})", flush=True)
            return
        except urllib.error.HTTPError as e:
            if e.code == 409 and attempt == 1:
                try:
                    meta = json.load(urllib.request.urlopen(urllib.request.Request(url, headers=hdr)))
                    payload["sha"] = meta["sha"]
                    continue
                except Exception:
                    pass
            print(f"upload {name} failed ({e.code}): {e.read()[:200]!r}", flush=True)


def main() -> None:
    t0 = time.time()
    print(f"T-163 relabel [{OUT}] — T-161-fixed pipeline", flush=True)
    subprocess.run(
        [sys.executable, "-m", "pip", "install", "-q", "onnxruntime", "numpy", "pillow", "pyyaml"],
        check=True,
    )
    setup_layout()
    sys.path.insert(0, "/content/ml/experiments")
    import segment_flywheel as sf

    tagger = sf.Tagger()
    print(f"tagger loaded ({time.time() - t0:.0f}s)", flush=True)

    old = json.loads(pfile("old_fields.json").read_text())
    if (PACK / "crops.jsonl").exists() or Path("/content/crops.jsonl").exists():
        flat = [json.loads(l) for l in pfile("crops.jsonl").read_text().splitlines() if l]
        groups = [(r.get("image_id"), [r["crop"]]) for r in flat]
        n_total = len(flat)
        print(f"pack: FLAT mode, {n_total} crops; old-field sidecar: {len(old)}", flush=True)
    else:
        labels = [json.loads(l) for l in pfile("labels.jsonl").read_text().splitlines() if l]
        groups = [(o["image_id"], o["crops"]) for o in labels]
        n_total = sum(len(cs) for _, cs in groups)
        print(f"pack: OUTFIT mode, {len(labels)} outfits / {n_total} crops; old-field sidecar: {len(old)}", flush=True)

    flips: Counter = Counter()
    invar_flips: Counter = Counter()
    slot_matrix: Counter = Counter()
    formality_before: Counter = Counter()
    formality_after: Counter = Counter()
    n_done = n_fail = n_noold = 0
    NEWKEYS = CONTA_FIELDS + INVAR_FIELDS + ["slot_conf", "slot_probe", "slot_zero_shot"]

    def record(orec: dict | None, new: dict) -> None:
        nonlocal n_done, n_noold
        n_done += 1
        if orec is None:
            n_noold += 1
            orec = {}
        for f in CONTA_FIELDS:
            if orec.get(f) != new.get(f):
                flips[f] += 1
        if orec.get("slot") is not None and new["slot"] != orec.get("slot"):
            slot_matrix[f"{orec.get('slot')}->{new['slot']}"] += 1
        formality_before[orec.get("formality")] += 1
        formality_after[new["formality"]] += 1
        for f in INVAR_FIELDS:
            ov, nv = orec.get(f), new.get(f)
            if isinstance(ov, list):
                ov = tuple(ov)
            if isinstance(nv, list):
                nv = tuple(nv)
            if ov != nv:
                invar_flips[f] += 1

    # resume: rows persist per-crop on the VM, so a killed run continues
    rows_path = Path(f"/content/{OUT}_rows.jsonl")
    if rows_path.exists():
        rows_out = [l for l in rows_path.read_text().splitlines() if l]
        for l in rows_out:
            d = json.loads(l)
            record(old.get(d["crop"]), d["new"])
        done_crops = {json.loads(l)["crop"] for l in rows_out}
        print(f"RESUME: {len(done_crops)} crops already labeled (folded into counters)", flush=True)
    else:
        rows_out = []
        done_crops = set()
    for i, (image_id, cs) in enumerate(groups):
        for c in cs:
            if c in done_crops:
                continue
            p = PACK / "crops" / c
            if not p.exists():
                n_fail += 1
                continue
            try:
                new = sf.label_crop(tagger, Image.open(p))
            except Exception as e:
                n_fail += 1
                print(f"label fail {c}: {e}", flush=True)
                continue
            record(old.get(c), new)
            row = json.dumps({"crop": c, "image_id": image_id, "new": {k: new.get(k) for k in NEWKEYS}})
            rows_out.append(row)
            with rows_path.open("a") as rf:
                rf.write(row + "\n")
        if (i + 1) % 250 == 0:
            rate = n_done / max(time.time() - t0, 1e-9)
            print(
                f"groups={i + 1}/{len(groups)} crops={n_done} fail={n_fail} "
                f"eta={((n_total - n_done) / max(rate, 1e-9)) / 60:.0f}min {time.time() - t0:.0f}s",
                flush=True,
            )

    report = {
        "probe": f"flywheel_relabel {OUT} (T-163, T-161-fixed pipeline)",
        "pack": {"crops": n_total, "labeled": n_done, "resumed": len(done_crops), "failed": n_fail, "no_old_record": n_noold},
        "flip_rates": {
            f: {"flips": flips[f], "n": n_done, "rate": round(flips[f] / n_done, 4) if n_done else None}
            for f in CONTA_FIELDS
        },
        "slot_confusion_old_to_new": dict(slot_matrix.most_common(20)),
        "formality_dist_before": {str(k): v for k, v in sorted(formality_before.items(), key=lambda x: str(x[0]))},
        "formality_dist_after": {str(k): v for k, v in sorted(formality_after.items(), key=lambda x: str(x[0]))},
        "invariant_field_flips (must be ~0 — parity check)": {
            f: {"flips": invar_flips[f], "rate": round(invar_flips[f] / n_done, 4) if n_done else None}
            for f in INVAR_FIELDS
        },
        "elapsed_s": round(time.time() - t0, 1),
        "note": f"new fields per crop in {OUT}_rows.jsonl — splice into ml/data manifests locally (data dir gitignored). Next slice: same script, different T163_BUNDLE/T163_PACK_TAR/T163_PACK/T163_OUT.",
    }
    blob = json.dumps(report, indent=1)
    print(blob, flush=True)
    upload_artifact(f"{OUT}.json", blob.encode())
    upload_artifact(f"{OUT}_rows.jsonl", rows_path.read_bytes() if rows_path.exists() else ("\n".join(rows_out) + "\n").encode())
    print("EVAL_B64:" + base64.b64encode(blob.encode()).decode(), flush=True)


if __name__ == "__main__":
    try:
        main()
    except Exception:
        import traceback

        rec = json.dumps(
            {
                "probe": f"flywheel_relabel {OUT} (T-163)",
                "error": traceback.format_exc(limit=5),
                "note": "crashed before completion; partial progress was printed to the client log",
            },
            indent=1,
        )
        print("RELABEL-CRASH:\n" + rec, flush=True)
        upload_artifact(f"{OUT}.json", rec.encode(), "crash")
        raise
