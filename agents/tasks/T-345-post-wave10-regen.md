---
id: T-345
title: Post-wave-10 regen — batch-10 + batch-09-regen + batch-07 regression on current main
status: done
owner: Coco
priority: high
depends_on: [T-339]
files:
  - docs/ORACLE_PACKS/
updated_at: 2026-12-25T10:35Z
---

## Ask (post wave-10 4/4 complete)

Regenerate `docs/ORACLE_PACKS/batch-10.md` on current main (`4c383178`, incl. T-340/341/342/343 and T-344 if merged) and refresh `batch-09-regen.md` + `batch-07-regression.md` + oracle_eval checks; verify Anay's batch-10 thumbs-downs clear/least-bad; PR for Viv review + Anay re-rate.

- [2026-12-25 10:35 UTC] **Superseded**: Yves opened PR #223 (`Yves/T-339-regen`) for the same regen before this claim landed; no duplicate work. Independently verified #223: batch-10 4/4 Anay thumbs-downs cleared (#6/#8/#73/#74), border #39/#72 cleared, #82 least-bad; batch-09-regen byte-identical (83), batch-07-regression identical (145); oracle_eval batch-06 30/30, overall 65/65; PR touches only `docs/ORACLE_PACKS/batch-10.md`. APPROVE.
