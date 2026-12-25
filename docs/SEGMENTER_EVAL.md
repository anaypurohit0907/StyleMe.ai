# T-088 — cutout segmenter eval: u2netp vs fashion-specific models

**Verdict: NO-GO on swapping the shipped `u2netp`.** No candidate beats it on
quality + size + latency; two of three axes fail for every candidate in both
eval conditions.

## Method

Fashionpedia val street crops with GT polygon masks (same geometry as the
T-096 flywheel: 15% pad, 256px). Two conditions, deterministic per-slot
sampling (seed 0):

- **clean** (n=225): GT-mask white-composite crop — in-distribution for the
  shipped tagger/cutout.
- **raw** (n=144): bbox crop with background kept — real capture condition
  (busy street background).

Predicted mask vs GT mask at 256px. CPU latency = phone-like single-image
inference on Colab CPU (mean ms/crop); SegFormer latency on torch CPU.

## Results

| model | size | clean IoU (mean / median / ≥0.7 / empty) | raw IoU (mean / median / ≥0.7 / empty) | CPU ms |
|---|---|---|---|---|
| **u2netp (shipped)** | **4.4 MB** | **0.951** / 0.982 / **97.3%** / 0% | 0.463 / **0.533** / **28.5%** / **0%** | **487 ms** |
| segformer_b2_clothes (HF fashion parser) | 110 MB | 0.838 / 0.938 / 82.7% / 0.9% | **0.475** / 0.512 / 20.1% / 0.7% | 2560 ms |
| isnet-general-use (DIS) | 170 MB | 0.933 / 0.982 / 95.6% / 1.8% | 0.367 / 0.371 / 22.9% / 20.1% | 3292 ms |

## Read

1. **Clean crops:** u2netp wins outright (IoU +0.113 vs segformer, +0.018 vs
   IS-Net; 97.3% at IoU≥0.7; zero empty masks). No reason to move.
2. **Raw backgrounded crops:** all three collapse (0.37–0.48) — the busy-street
   background problem is a **training-distribution gap**, not a model-class
   gap. SegFormer-clothes is +0.012 mean IoU over u2netp (a tie) while 25×
   larger, 5× slower, worse on the IoU≥0.7 rate and empty on 0.7%. IS-Net
   loses outright (empty 20%).
3. **Go/no-go (task rule: beat u2netp on all three — quality, size, latency):**
   NO candidate does. Keep `u2netp` + T-054 mask cleanup + T-087 coverage gate.
4. **If background robustness becomes the priority later:** fine-tune a small
   segmenter on the T-104 flywheel GT masks (105k crops, 5,932 GT-mask
   fashionpedia crops + 40k GT-slot street crops) — the data now exists;
   swapping to off-the-shelf heavy parsers is not the lever.

## Reproduce

```
python3 ml/experiments/segmenter_eval.py --limit 240 --per-slot 40          # clean
python3 ml/experiments/segmenter_eval.py --limit 150 --per-slot 25 --raw-crop  # raw
```

Colab T4 (torch/transformers for SegFormer; onnxruntime CPU for the ONNX
models). Stage on `STYLEME_ROOT`: `raw/fashionpedia/val.parquet`,
`u2netp.onnx`, `isnet-general-use.onnx` (rembg release).

## T-214/T-233 — u2netp street-background fine-tune (shipped 2026-12-22)

Fine-tuned the same U2NetP (1.1M params, 320px, ImageNet norm, same ONNX
contract) from the shipped `u2netp.onnx` weights on Fashionpedia val street
garments (1,158 images / 8,776 GT polygon masks; T-088 eval sets held out by
`image_id`): 6,000 raw street crops + 1,200 clean composites + 1,800 synthetic
non-white backgrounds, 3 epochs on T4.

| model | size | clean IoU (mean / median / ≥0.7 / empty) | raw IoU (mean / median / ≥0.7 / empty) |
|---|---|---|---|
| u2netp (previous) | 4.4 MB | 0.9514 / 0.9818 / 97.3% / 0% | 0.4630 / 0.5335 / 28.5% / 0% |
| **u2netp fine-tuned (T-214/T-233, shipped)** | **5.13 MB** | **0.9590** / 0.9804 / **99.6%** / 0% | **0.7074** / **0.8169** / **68.1%** / 0% |

Gate: raw +0.244 mean IoU (target ≥ +0.05), clean +0.008 (no regression),
torch↔ONNX parity max abs 3.5e-5. ONNX contract unchanged: `input.1`
[1,3,320,320] → `d1` [1,1,320,320] sigmoid. Artifact:
`ml/artifacts/u2netp_worn_eval.json`; script:
`ml/experiments/train_u2netp_worn.py`.

T-233 re-export note: the first T-214 export (0.65 MB) referenced an external
`.onnx.data` sidecar that `.gitignore` excluded, so on-device load failed
(T-232 revert). T-233 retrained/re-exported the same recipe as a single
self-contained 5.13 MB ONNX (249 initializers, 0 external; `train_u2netp_worn.py`
internalizes external data and asserts no sidecar + size >1 MB). The shipped
asset is `apps/mobile/assets/vision/u2netp.onnx` (5,133,608 B); VISION.md
documents the same numbers.
