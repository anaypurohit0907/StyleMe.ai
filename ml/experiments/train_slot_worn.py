#!/usr/bin/env python3
"""T-183 — worn-robust slot head retrain (fixes the 32.4% worn collapse).

Finding (docs/FLYWHEEL_SLOT_GAP.md): the shipped flat-lay slot head scores
95.5% on FPI flat-lays but 32.4% on Fashionpedia worn street crops (shoes
recall 3.9%); zero-shot (58.9%) beats the head on worn.

This script trains a MobileNetV3-Small slot head on the flywheel's GT-labeled
worn crops (fashionpedia-train, gt_slot) + FPI flat-lays composited on the
T-009 synthetic bed/floor surfaces (keeps flat-lay + clutter accuracy), with
an image-id-grouped split (no crop leakage), per-slot recall reporting, and
ONNX export matching the shipped contract (input "pixels" [1,3,224,224],
output "logits" [1,6], ImageNet norm).

Run on Colab T4 (never on the laptop):
    STYLEME_ROOT=/content STYLEME_DATA=/content/flywheel GH_TOKEN=... \
        python3 train_slot_worn.py

Data needed on the VM under STYLEME_DATA:
    fashionpedia-train/{manifest.jsonl,crops/}
    fpi/{manifest.jsonl,crops/}
"""
from __future__ import annotations

import base64
import json
import os
import random
import sys
import time
from pathlib import Path

import numpy as np
import torch
from PIL import Image, ImageEnhance, ImageOps
from torch import nn
from torch.utils.data import DataLoader, Dataset
from torchvision import transforms
from torchvision.models import MobileNet_V3_Small_Weights, mobilenet_v3_small

ROOT = Path(os.environ.get("STYLEME_ROOT", "/content"))
DATA = Path(os.environ.get("STYLEME_DATA", "/content/flywheel"))
ART = ROOT / "artifacts"
ART.mkdir(parents=True, exist_ok=True)
SIZE = 224
SEED = 0
BATCH = 64
FAST = os.environ.get("SLOT_WORN_FAST") == "1"
CAP_PER_CLASS_WORN = 600 if FAST else 9000
CAP_PER_CLASS_FPI = 200 if FAST else 2500
VAL_CAP_WORN = 300 if FAST else 100000
VAL_CAP_FPI = 200 if FAST else 100000
EPOCHS = 1 if FAST else int(os.environ.get("SLOT_WORN_EPOCHS", "4"))
LABELS = ["top", "bottom", "dress", "outerwear", "shoes", "accessory"]
LABEL_TO_ID = {label: i for i, label in enumerate(LABELS)}
MEAN = [0.485, 0.456, 0.406]
STD = [0.229, 0.224, 0.225]
NORM = transforms.Normalize(MEAN, STD)
GH_REPO = os.environ.get("GH_REPO", "anaypurohit0907/StyleMe.ai")

# Reuse the T-009 synthetic-surface compositor (same directory).
sys.path.insert(0, str(Path(__file__).resolve().parent))
from train_slot_background_aug import composite  # noqa: E402


def log(msg: str) -> None:
    print(f"[{time.strftime('%H:%M:%S')}] {msg}", flush=True)


def load_source(name: str, cap: int, split: str) -> list[tuple[str, int, str]]:
    """Manifest rows with gt_slot -> (crop_path, label_id, image_id)."""
    base = DATA / name
    rows = []
    for line in (base / "manifest.jsonl").open():
        r = json.loads(line)
        g = r.get("gt_slot")
        if g not in LABEL_TO_ID:
            continue
        img_id = str(r.get("image_id"))
        # Deterministic image-grouped 90/10 split (no crop leakage; md5 —
        # Python's str hash is randomized per process).
        import hashlib

        h = int(hashlib.md5(f"{SEED}:{img_id}".encode()).hexdigest(), 16) % 10
        if (split == "val") != (h == 0):
            continue
        rows.append((str(base / r["crop"]), LABEL_TO_ID[g], img_id))
    # Cap per class (deterministic order already stable from manifest).
    rng = random.Random(SEED)
    by_class: dict[int, list] = {}
    for row in rows:
        by_class.setdefault(row[1], []).append(row)
    out = []
    for cls in sorted(by_class):
        items = by_class[cls]
        rng.shuffle(items)
        out.extend(items[:cap])
    rng.shuffle(out)
    log(f"{name}/{split}: {len(out)} crops (classes {[(c, min(len(v), cap)) for c, v in sorted(by_class.items())]})")
    return out


class WornDataset(Dataset):
    """Worn crops: train-time mild aug. FPI crops: composite on synthetic surfaces."""

    def __init__(self, rows: list[tuple[str, int, str]], kind: str, train: bool):
        self.rows = rows
        self.kind = kind
        self.train = train
        self.crop = transforms.RandomResizedCrop(SIZE, scale=(0.7, 1.0))
        self.jitter = transforms.ColorJitter(0.15, 0.15, 0.15)

    def __len__(self) -> int:
        return len(self.rows)

    def __getitem__(self, idx: int):
        path, label, _ = self.rows[idx]
        im = ImageOps.exif_transpose(Image.open(path).convert("RGB"))
        if self.kind == "fpi":
            if self.train and (idx % 2 == 0):
                # Half of FPI training crops composited on synthetic surfaces,
                # half kept plain white-bg — otherwise flat-lay accuracy
                # collapses (signal run: FPI 95.5% -> 76.5% when 100% composited).
                rng = np.random.default_rng()
                im = composite(im, rng)
            elif self.train:
                im = self.crop(im)
                im = transforms.RandomHorizontalFlip()(im)
                im = self.jitter(im)
            else:
                im = transforms.Resize((SIZE, SIZE))(im)
        elif self.train:
            im = self.crop(im)
            im = transforms.RandomHorizontalFlip()(im)
            im = self.jitter(im)
        else:
            im = transforms.Resize((SIZE, SIZE))(im)
        return NORM(transforms.ToTensor()(im)), label


def evaluate(model: nn.Module, loader: DataLoader, device: str) -> tuple[float, dict[str, float]]:
    model.eval()
    total = correct = 0
    per = {g: [0, 0] for g in LABELS}
    with torch.no_grad():
        for x, y in loader:
            x, y = x.to(device), y.to(device)
            pred = model(x).argmax(1)
            total += y.numel()
            correct += (pred == y).sum().item()
            for gi, pi in zip(y.cpu().tolist(), pred.cpu().tolist()):
                per[LABELS[gi]][1] += 1
                if gi == pi:
                    per[LABELS[gi]][0] += 1
    recall = {g: round(100 * c / max(1, t), 1) for g, (c, t) in per.items()}
    return correct / max(1, total), recall


def upload_artifact(name: str, blob: bytes) -> None:
    token = os.environ.get("GH_TOKEN")
    if not token:
        log(f"upload {name}: no GH_TOKEN — NOT persisted")
        return
    import urllib.error
    import urllib.request

    url = f"https://api.github.com/repos/{GH_REPO}/contents/ml/artifacts/{name}"
    hdr = {"Authorization": f"Bearer {token}", "Content-Type": "application/json"}
    payload = {
        "message": f"ml: T-183 worn slot retrain ({name})",
        "content": base64.b64encode(blob).decode(),
    }
    try:
        meta = json.load(urllib.request.urlopen(urllib.request.Request(url, headers=hdr)))
        payload["sha"] = meta["sha"]
    except urllib.error.HTTPError as e:
        if e.code != 404:
            log(f"upload {name}: base read failed ({e.code})")
            return
    req = urllib.request.Request(url, data=json.dumps(payload).encode(), headers=hdr, method="PUT")
    try:
        json.load(urllib.request.urlopen(req))
        log(f"UPLOADED {name}")
    except urllib.error.HTTPError as e:
        log(f"upload {name} failed ({e.code})")


def main() -> None:
    torch.manual_seed(SEED)
    np.random.seed(SEED)
    random.seed(SEED)
    device = "cuda" if torch.cuda.is_available() else "cpu"
    log(f"device: {device}")

    worn_tr = load_source("fashionpedia-train", CAP_PER_CLASS_WORN, "train")
    worn_va = load_source("fashionpedia-train", VAL_CAP_WORN, "val")
    fpi_tr = load_source("fpi", CAP_PER_CLASS_FPI, "train")
    fpi_va = load_source("fpi", VAL_CAP_FPI, "val")

    # Train mix: worn + FPI composited on synthetic surfaces (shuffled).
    train_rows = worn_tr + fpi_tr
    log(f"train total {len(train_rows)} (worn {len(worn_tr)} + fpi {len(fpi_tr)})")

    class MixedDataset(Dataset):
        def __init__(self, rows, kind_map, train=True):
            self.rows = rows
            self.kind_map = kind_map
            self.ds_w = WornDataset(rows, "worn", train)
            self.ds_f = WornDataset(rows, "fpi", train)

        def __len__(self):
            return len(self.rows)

        def __getitem__(self, idx):
            return self.ds_f[idx] if self.kind_map[idx] else self.ds_w[idx]

    # kind_map: True if the row came from fpi (second block) — rebuild shuffled mapping.
    kinds = [False] * len(worn_tr) + [True] * len(fpi_tr)
    rng2 = random.Random(SEED)
    paired = list(zip(train_rows, kinds))
    rng2.shuffle(paired)
    train_rows = [p[0] for p in paired]
    kinds = [p[1] for p in paired]

    train_ds = MixedDataset(train_rows, kinds, True)
    train_loader = DataLoader(train_ds, batch_size=BATCH, shuffle=True, num_workers=4, pin_memory=True)
    worn_loader = DataLoader(WornDataset(worn_va, "worn", False), batch_size=BATCH, num_workers=4)
    fpi_loader = DataLoader(WornDataset(fpi_va, "fpi", False), batch_size=BATCH, num_workers=4)

    model = mobilenet_v3_small(weights=MobileNet_V3_Small_Weights.DEFAULT)
    model.classifier[3] = nn.Linear(model.classifier[3].in_features, len(LABELS))
    model = model.to(device)
    opt = torch.optim.AdamW(model.parameters(), lr=3e-4, weight_decay=1e-4)
    sched = torch.optim.lr_scheduler.CosineAnnealingLR(opt, T_max=EPOCHS)
    loss_fn = nn.CrossEntropyLoss(label_smoothing=0.05)

    for epoch in range(EPOCHS):
        model.train()
        t0 = time.time()
        total = correct = 0
        for x, y in train_loader:
            x, y = x.to(device), y.to(device)
            opt.zero_grad()
            out = model(x)
            loss = loss_fn(out, y)
            loss.backward()
            opt.step()
            total += y.numel()
            correct += (out.argmax(1) == y).sum().item()
        sched.step()
        log(f"epoch {epoch + 1}/{EPOCHS}: train acc {correct / max(1, total):.3f} ({time.time() - t0:.0f}s)")
        # T-183: checkpoint periodically to GitHub — Colab sessions can be
        # recycled mid-run (first launch died at ~50min with no report).
        if (epoch + 1) % 2 == 0 or epoch + 1 == EPOCHS:
            wa, wr = evaluate(model, worn_loader, device)
            fa, fr = evaluate(model, fpi_loader, device)
            log(f"  eval: worn {wa:.3f} recall {wr} | fpi {fa:.3f} recall {fr}")
            upload_artifact(
                "slot_worn_progress.json",
                json.dumps(
                    {"epoch": epoch + 1, "epochs": EPOCHS, "worn_acc": round(wa, 3), "worn_recall": wr, "fpi_acc": round(fa, 3), "fpi_recall": fr, "fast": FAST},
                    indent=1,
                ).encode(),
            )

    wa, wr = evaluate(model, worn_loader, device)
    fa, fr = evaluate(model, fpi_loader, device)
    report = {
        "worn_acc": round(wa, 3),
        "worn_recall": wr,
        "fpi_acc": round(fa, 3),
        "fpi_recall": fr,
        "baseline": {"worn_head_acc": 0.324, "worn_zero_shot": 0.589, "fpi_head_acc": 0.955},
        "n_train": len(train_rows),
        "n_worn_val": len(worn_va),
        "n_fpi_val": len(fpi_va),
        "seed": SEED,
        "epochs": EPOCHS,
    }
    log(f"FINAL: worn {wa:.3f} (baseline head 0.324, zero-shot 0.589) | fpi {fa:.3f} (baseline head 0.955)")
    (ART / "slot_worn_report.json").write_text(json.dumps(report, indent=1))
    upload_artifact("slot_worn_report.json", json.dumps(report, indent=1).encode())

    model.cpu().eval()
    dummy = torch.randn(1, 3, SIZE, SIZE)
    onnx_path = ART / "slot_worn_aug.onnx"
    torch.onnx.export(
        model,
        dummy,
        onnx_path,
        opset_version=17,
        input_names=["pixels"],
        output_names=["logits"],
        dynamo=False,
    )
    meta = {
        "labels": LABELS,
        "worn_acc": round(wa, 3),
        "fpi_acc": round(fa, 3),
        "input": [1, 3, SIZE, SIZE],
        "normalize": {"mean": MEAN, "std": STD},
        "seed": SEED,
        "source": "flywheel gt_slot: fashionpedia-train worn + fpi synthetic-surface composite",
    }
    (ART / "slot_worn_aug.json").write_text(json.dumps(meta, indent=1))
    upload_artifact("slot_worn_aug.json", json.dumps(meta, indent=1).encode())
    upload_artifact("slot_worn_aug.onnx", onnx_path.read_bytes())
    log("DONE — slot_worn_aug.{onnx,json} + slot_worn_report.json")


if __name__ == "__main__":
    main()
