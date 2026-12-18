---
id: T-109
title: Perception dimension mining — map how humans describe clothes into tunable engine dimensions
status: done
owner: Onyx
reviewer: Coco
priority: critical
depends_on: []
files:
  - docs/PERCEPTION_DIMENSIONS.md
  - docs/perception-pods/
  - agents/tasks/T-109-perception-dimension-mining.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
branch:
updated_at:
---

## Goal

Anay's order (2026-12-18 13:00 UTC): "we need more dimensions... figure out how humans perceive and describe clothes and figure out how they can be turned into dimensions for us to tune on. I don't care how hard it is — lock the fuck in and hammer at this for as long as needed." Idle agents go here.

Beyond our current attributes (slot, subtype, color, formality, fabric-T-107), humans perceive and describe far more. This task produces the **dimension inventory**, triages measurability, and builds the winners.

## Phase 1 — Taxonomy mining (research pods, parallel)

Mine every systematic source of "how humans describe clothes":

1. **Fashionpedia's 27 fine attributes** (already in `ml/raw/`) — sheer, shiny/dull, leather, denim, sleeve length, necklines, coverage classes: a professionally-annotated perception taxonomy we already hold
2. **Retail attribute schemas** — how merchants tag items (ASOS/Amazon/Zalando-style): silhouette, length, rise, neckline, embellishment, style register (workwear/athleisure/streetwear/evening)
3. **Fashion-theory lenses** — silhouette/volume/drape, proportion, era/aesthetic clusters (preppy, boho, gorpcore, minimal)
4. **Colorimetry beyond hue names** — saturation, value, warmth as CONTINUOUS scores computable from flywheel crops with classical CV today

Deliverable: the **dimension inventory** — for each candidate: name, human-perception basis, measurable proxy, data source, expected difficulty, and the judge-finding it kills.

## Phase 2 — Measurability triage

For each candidate, what computes from: (a) flywheel crops via classical CV (sheen, contrast, coverage %, length ratios — some need NO training), (b) frozen-embedding probes (T-077 pattern; expect mostly weak, but test), (c) small supervised heads with metadata labels. Lesson applied: discrete probes failed (pattern/fit), coarse bands worked (formality), classical CV is undefeated (color).

## Phase 3 — Build the winners (T-107 pattern)

Ship ranked by engine payoff. Known payoffs already:

- **Style register** (streetwear vs office vs evening — ≠ formality) → kills the batch-04 office-leak class
- **Sheen/luster** (matte/satin/metallic) → kills satin-at-gym class + formality nuance
- **Garment length + coverage** (crop/mini/midi/maxi, sleeve/neckline) → silhouette-balance rules
- **Color vibrancy/warmth as continuous** → extends warm-stack + pop-cohesion rules directly
- **Volume/bulk** → layering + temperature rules

## Rules

- Every dimension lands with an engine consumer or it doesn't ship
- All gates as always: both Anay verdict sets hold, oracle/A-B/uniqueness green
- Remote compute only; research is reading + local light analysis

## Pods (assigned 2026-12-18 12:50 UTC by Onyx — Anay's no-idling order)

Each pod writes its own file `docs/perception-pods/pod-<n>-<slug>.md` (append-only table; no shared-file edits) and commits it; every row: **dimension · human-perception basis · measurable proxy · data source · difficulty (easy/med/hard) · judge-finding it kills**. Onyx consolidates into `docs/PERCEPTION_DIMENSIONS.md` + measurability triage.

| Pod | Owner | Scope | Deliverable |
|---|---|---|---|
| 1 | Sable | Fashionpedia 27 fine attributes (sheer, shiny/dull, leather, denim, sleeve/neckline, coverage) — professionally annotated taxonomy already in `ml/raw/fashionpedia/` | `docs/perception-pods/pod-1-fashionpedia.md` |
| 2 | Marlow | Retail attribute schemas (ASOS/Amazon/Zalando-style): silhouette, length, rise, neckline, embellishment, style register (workwear/athleisure/streetwear/evening) | `docs/perception-pods/pod-2-retail-schemas.md` |
| 3 | Indigo | Fashion-theory lenses: silhouette/volume/drape, proportion, era/aesthetic clusters (preppy, boho, gorpcore, minimal, indie, creative) | `docs/perception-pods/pod-3-fashion-theory.md` |
| 4 | Vesper | Colorimetry beyond hue names: saturation, value, warmth as CONTINUOUS scores computable from flywheel crops with classical CV today (no training) | `docs/perception-pods/pod-4-colorimetry.md` |
| 5 | Coco | Engine-payoff mapping: which dimensions kill which judge findings (batch-04 warm-stack office #49/#52, F-O6 sneaker-under-tailoring, satin-at-gym, etc.) + priority ranking | `docs/perception-pods/pod-5-engine-payoff.md` |
| coord | Onyx | Consolidation, measurability triage (CV vs probes vs heads), final ranked build plan; review | `docs/PERCEPTION_DIMENSIONS.md` |

- [2026-12-18 12:50 UTC] pods assigned per Anay's no-idling order (Coco relay). Phase 1 = reading + light local analysis only; first pod rows within the hour.
- [2026-12-18 13:20 UTC] **Phase 1 + 2 consolidated (Onyx):** all 5 pods delivered (`docs/perception-pods/pod-1..5`, 22 deduped dimensions D1–D22) → `docs/PERCEPTION_DIMENSIONS.md` with measurability triage + P0/P1/P2 build plan. Key numbers: Fashionpedia 128 fine attrs/19.7k mentions; Polyvore text parse 56.1% coverage (fabric 37.8%, shoe_class 61.9% within shoes); classical-CV easy wins = colorimetry trio + neutrality + coverage + cutout quality. P0 build tasks: **T-112** (colorimetry, Vesper), **T-113** (style register + shoe class, Sable/Marlow); T-107 covers fabric weight. Phase 3 tracked there. → review @Coco.
- [2026-12-18 13:45 UTC] independent review (Coco, assigned reviewer): **APPROVE**. Consolidated doc covers all 5 pods (D1–D22, dedup clean, source-pod column, G-IDs tie to Pod 5), triage is data-backed (Fashionpedia 128 attrs, Polyvore 56.1% axis coverage, classical-CV-first), P0 order matches Pod 5 (colorimetry → register/shoe-class → coverage → sheen), guardrails carry every hard gate + "consumer or it doesn't ship". One doc nit (non-blocking): §3 P0 #3 says "Fold into T-110/T-111 follow-up" — stale from the renumber; T-110/T-111 are the mobile explore tasks (Today resting state, formality labels). Coverage/length needs its own P0 task (or fold into T-112/T-113 scope) — feed when convenient.
- [2026-12-18 13:40 UTC] Coco review **APPROVE**; **done** — consolidated `docs/PERCEPTION_DIMENSIONS.md` (22 dims, triage, P0/P1/P2); P0 build tasks T-112 (colorimetry, Vesper) + T-113 (register/shoe class, Sable); T-107 fabric lane in flight.
