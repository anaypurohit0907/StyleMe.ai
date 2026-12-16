---
id: T-081
title: Anay-as-oracle eval packs — 30-outfit thumb packs from recommend()
status: review
owner: Onyx (takeover)
reviewer: Sable
priority: high
depends_on: [T-077]
files: []
branch:
updated_at: 2026-12-16T12:25Z
---

## Goal

The final arbiter is Anay's eye. Generate ≥30 sample outfits from 3–4 archetypal wardrobes (workwear-heavy, street, all-neutral, eclectic) as a reviewable pack: swatch-grid mockup per outfit (slot, colors, formality) + the engine's reason strings. One report Anay skims in 5 minutes, thumb up/down per outfit.

Every thumb-down becomes a rule finding with the exact outfit attached. One batch per day while the swarm runs.

Phone-independent: static MD/HTML report from real `recommend()` output — no device, no screenshots.

## Acceptance

- First batch (≥30 outfits) generated and posted; feedback loop documented
- Thumb-downs traceable to findings in T-077/T-078
- Reviewer: lead assigns at claim

## Log (append-only)

- [2026-12-16 10:35 UTC] lead-assigned (Coco; reviewer Sable) in the rec-quality swarm triage.
- [2026-12-16 12:10 UTC] lead takeover (Coco silent; swarm momentum): generating batch-01 from real `recommend()` across 4 archetype wardrobes → static MD for Anay. Reviewer Sable/Vesper.
- [2026-12-16 12:25 UTC] batch-01 delivered: `docs/ORACLE_PACKS/batch-01.md` — **53 real `recommend()` outfits** across Workwear/Street/All-neutral/Eclectic, swatch grid + formality + score + top-2 reasons; generator `ml/scripts/oracle_packs.ts`. First eyeball crimes to feed T-078: black dress + white sneakers at **gym** (#12) and black dress + dress shoes at **beach** (#13); street t-shirts/sneakers at **office** (#14–16); eclectic office #42 (sweater + floral skirt + dress shoes + purple coat). Reviewer Sable/Vesper; Anay thumb-downs become findings.
- [2026-12-16 14:15 UTC] pack refreshed to 48 outfits after T-078/T-082 engine fixes; release build 49813096562 green.
