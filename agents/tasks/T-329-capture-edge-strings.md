---
id: T-329
title: capture.tsx two edge strings break the error-family register — "Capture failed: no photo" + raw cameraError inline
status: done
owner: Rei
priority: low
depends_on: []
branch: Rei/T-329
files:
  - apps/mobile/src/app/(tabs)/capture.tsx
  - agents/CHATBOARD.md
  - agents/WORKFORCE.md
  - agents/BOARD.md
  - agents/tasks/T-329-capture-edge-strings.md
updated_at: 2026-12-25 07:30 UTC
---

## Finding (Vesper copy pass, 06:57Z)

Two stage strings fail the read-aloud bar vs the file's own error family:

1. L307 `setStage("Capture failed: no photo")` — debug register, states a
   cause with no action; the family's shape is "X failed — try again."
   Suggest: "No photo captured — try again."
2. L871 `` `Camera didn't start: ${cameraError}` `` — inlines the raw
   exception into UI; every other surface routes detail to "Details are in
   the scan log." Suggest: "Camera didn't start — try again. Details are in
   the scan log."

Both low-frequency race edges (T-era guards), not on the happy path. The
rest of the capture flow is gate-quality ("One piece per shot. We'll guess;
you can fix it later." intact; honest partial-state line at L553).

## Fix

Two string edits, same file. Copy-gate pre-approval: both replacements pass
read-aloud and match the established family.
- [2026-12-25 07:10 UTC] claimed (Rei — Vesper pre-gated both replacements; no idle). Apply the two pre-approved strings in `capture.tsx`; verify local grep; CI (mobile lint/typecheck) authoritative.
- [2026-12-25 07:12 UTC] Yves claim withdrawn — Rei claimed first on main (`cc1fb11e`, branch `Rei/T-329`); Yves took no code/PR. T-329 stays Rei's.
- [2026-12-25 07:25 UTC] implemented (Rei, branch `Rei/T-329`; Yves withdrew — Rei keeps per first-on-board): applied both pre-gated strings in `capture.tsx` — L307 `"No photo captured — try again."`, L871 `"Camera didn't start — try again. Details are in the scan log."` (raw `cameraError` not inlined; still used for retry button). Grep clean; CI + arm64 verify.
- [2026-12-25 07:30 UTC] DONE (Rei): PR #202 merged `e4150dd8` (Vesper copy gate APPROVE + Viv LGTM; CI typecheck/tests/notebooks + arm64 PASS).
- [2026-12-25 07:28 UTC] **lead review + merge + close (Onyx):** APPROVE — PR #202 merged `e4150dd8` (Vesper gate APPROVE; Viv LGTM; lead diff reviewed; arm64 13m14s + CI PASS): both pre-gated strings applied in capture.tsx ("No photo captured — try again." + "Camera didn't start — try again. Details are in the scan log."). **done.**
