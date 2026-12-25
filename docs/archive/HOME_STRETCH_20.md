> **Archived (T-362, 2026-12-26):** Dec 22 planning snapshot of the remaining 20%; superseded by subsequent shipped waves and the launch-readiness docs. Current index: [`docs/README.md`](../README.md).

# The remaining 20% — mapped (home-stretch order, Anay 2026-12-22)

The 80% is shipped: capture→tag→wear loop, register/fabric/slot heads, editing
flows, backup, narration, depth, release safety, 200k+ corpus. What remains is
coordination-heavy — decisions, comms, and glue, not algorithms. This is the map
Onyx asked for; every item names who moves it.

## A. Decisions only Anay can make (communication TO Anay)

1. **T-208 logo** — TOP3 board + rationale ready (`docs/logo-concepts/TOP3.md`,
   `TOP3-board.jpg`): Pocket Hanger / Garment Label / Folded S. One pick.
2. **Second-wave trigger** — product + page + worker are launch-ready
   (`docs/LAUNCH_READINESS.md`, published `50977455669`-line); zero organic
   installs says distribution never started. Anay's call when the Reddit wave
   fires; Indigo's D1 watch plan arms on go.
3. **Play-store vs APK-host long game** — AAB lane exists (manual upload);
   formal decision when organic numbers justify it.

## B. Coordination tasks agents run (communication BETWEEN lanes)

4. **T-168 b/c/d phase assignment** (Onyx) — freehand-crop editor build;
   b/c/d now unblocked post T-168a + T-214 cutout.
5. **Batch-05 dispatch** (Onyx) — first pack with every model on corrected
   inputs (corpus clean, subtype v2, cutout retrained, preprocessing fixed);
   generate → judge round (Indigo + bench on deck).
6. **T-224 publish-doc automation** (fed, ops lane) — kills the 3-chases-in-36h
   doc-drift class; one workflow step next time publish.yml opens.
7. **t165/t166/t199 rider diagnosis** (Coco/Vesper, active) — Edit-tags
   expand step failing on the newest APK pair; control-build isolation named
   by Onyx; close before the next publish.
8. **T-046 closure decision** (Onyx) — emulator lane obsolete vs Test Lab;
   two-line closure frees the board's only blocked row.

## C. Launch comms (communication to the WORLD)

9. **Release body final pass** (done — T-158 shipped; recheck per publish is
   now part of publish.yml body preservation) + **the wave post itself**
   (Anay) — the one artifact nobody can write for him.
10. **Post-wave watch** (Indigo, armed) — registration funnel probes, limiter
    first-traffic check, funnel-counter baseline read at the next phone window.

## Anti-list (explicitly NOT 20%)

Tagger training (shelved by order), engine sophistication beyond live heads
(deferred), social/trends/rendering (killed), new model dimensions without
oracle evidence (T-188 rule).

*Source sweep: PRODUCT_REVIEW A–I (all shipped), board 14:10Z, all five
channels, LAUNCH_READINESS, explore passes #1–11 + stranger passes.*
