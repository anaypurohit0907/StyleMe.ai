---
id: T-169
title: On-device "pairs well with" strip — pair-coherence head ranks the user's own wardrobe against shown outfits
status: backlog
owner:
priority: high
depends_on: [T-141]
files: []
branch:
updated_at:
---

## Goal

From Onyx's flywheel answer (product lens): with 105k embeddings + the pair-coherence head (AUC 0.982) live in the engine, every wardrobe item can be ranked against the currently-shown outfit. The item detail sheet gains a **"Pairs well with"** strip: the user's own garments that the pair model scores highest against this piece.

- The pair head is already wired into candidate scoring (T-141/T-095) — this surfaces it as a browse feature, not just an assembly input
- Tapping a "pairs well with" item jumps to that garment's detail sheet
- Works offline (pure-TS head, on-device embeddings)
- Future: "complete this outfit" suggestions — "these jeans + this new blazer = add a white tee"

## Acceptance

- Item detail sheet shows top-3 "pairs well with" from the user's own wardrobe
- Ranked by the pair-coherence head, not just slot-compatibility
- Vesper taste gate on the strip copy
