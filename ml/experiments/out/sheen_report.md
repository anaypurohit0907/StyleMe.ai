# T-149 — D9 sheen/luster signal validation: **NO-GO** (documented negative)

Probe: `ml/experiments/sheen_probe.py` · Results: `ml/experiments/out/sheen_probe.json` · Run 2026-12-19.

## Premise correction

The task specified "validate cutoffs against Fashionpedia shiny/dull labels."
Fashionpedia's full 128-attribute list contains **no shiny/dull/luster/sheen
attribute** (inspected `ml/raw/fashionpedia/test.json` attribute block; the
material-adjacent attrs are only `metal`/`plastic`/`gem`, plus
`distressed`/`washed`/`bead`/`rivet`). Pivot (logged in the task file):
validate the specular metric against Polyvore text-mined sheen labels
(satin/sequin/metallic/glitter/lamé/patent vs cotton/wool/flannel/fleece/
twill/canvas/corduroy) on the segmented flywheel crops — the same methodology
T-107 used for fabric.

## Design

- Specular ratio per the task: P99(luma) − median(luma) over garment pixels,
  128px, JPEG composites (mask = non-white; light-colored items excluded from
  both classes to avoid the white-garment mask failure).
- n = 460 sheen-word / 821 matte-word items (label source: owj_items text,
  251k corpus; blends resolved to positive).
- AUC gate 0.65 (T-107 Phase A discipline).

## Results

| Variant | pos median | neg median | AUC | Verdict |
|---|---|---|---|---|
| **spec_abs (task formula)** | 140.3 | 159.0 | **0.447** (thr 250) / **0.468** (thr 240) | inverted — worse than coin-flip |
| spec_rel (range-normalized) | 0.88 | 0.87 | 0.582 | below gate |
| median_luma (confounder check) | 93.4 | 73.0 | 0.553 | satin items are *lighter*; dark-item confounder ruled out |

## Why the signal is absent

1. **Studio product photography suppresses specular highlights by design** —
   flat-lay catalogs are lit diffusely to avoid hot spots; the physical sheen
   signature is largely extinguished at capture.
2. **128px + JPEG compression** destroys surviving specular micro-peaks.
3. The text labels themselves are fine (n=460/821 after blend resolution) —
   the metric, not the labels, is the failure.

## Recommendation

**Close T-149 as a documented negative.** No wiring: shipping a metric with
an inverted primary read would actively mislabel matte items as sheen.
Consistent with T-113's closing bar (arm-b probe at 0.6051 → NO-GO) — the
segmented flywheel distribution does not carry a reliable sheen signal at
probe scale. G11 (satin-at-gym) keeps its current guard: the T-107/T-147
fabric head already carries the deployable half of "satin" knowledge via the
satin class, which was retained in the 9-class union.
