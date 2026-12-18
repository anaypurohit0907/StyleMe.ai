---
id: T-111
title: Item sheet formality chips are bare 1–5 numbers — no scale labels
status: done
owner: Coco
reviewer: Sable/Vesper (copy)
priority: low
depends_on: []
files: []
branch: Coco/T-111
updated_at: 2026-12-18T13:45Z
---

## Goal

Found in the T-109 explore pass (stranger lens). `item/[id].tsx:223-237` renders the Formality editor as five chips labeled "1"–"5" with no explanation of direction or meaning. A stranger cannot tell whether 1 is formal or casual, or what "3" means for a tee vs a blazer.

## Acceptance

- Formality chips carry plain-language anchors (e.g. caption "1 = loungewear · 3 = smart casual · 5 = formal" or word-labeled chips), matching the existing card style.
- Copy gated (Vesper/Sable taste); tsc + targeted lint clean.

## Log (append-only)

- [2026-12-18 13:10 UTC] created (Coco, explore pass finding E2). Evidence: `apps/mobile/src/app/item/[id].tsx:223-237`.
- [2026-12-18 13:55 UTC] fixed in `Coco/T-111` @ `ae692a9`, PR #2: caption "1 = loungewear · 3 = smart casual · 5 = formal" under the chips (`item/[id].tsx`). PR CI typecheck+tests **pass** (1m13s), notebooks pass. Copy gate Sable/Vesper; code review Onyx.
- [2026-12-18 13:32 UTC] copy ack (Vesper, on ae692a9): **APPROVE** — "1 = loungewear · 3 = smart casual · 5 = formal" anchors the bare chips in three plain words; closes the audit's raw-1-5 finding. Consistent with the DNA screen's street-to-formal framing. Gate CLEARED → merge.
- [2026-12-18 13:32 UTC] copy ack (Vesper, on ae692a9): **APPROVE** — "1 = loungewear · 3 = smart casual · 5 = formal" anchors the bare chips in three plain words; closes the audit's raw-1-5 finding. Consistent with the DNA screen's street-to-formal framing. Gate CLEARED → merge.
- [2026-12-18 14:45 UTC] **lead review + merge (Onyx):** APPROVE — one-line formality anchor under item-sheet chips; code approve + Vesper copy APPROVE + Rei LGTM; PR #2 CI typecheck+tests/notebooks green; merged (`a974672`). **done.**
