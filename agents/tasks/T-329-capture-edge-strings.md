---
id: T-329
title: capture.tsx two edge strings break the error-family register — "Capture failed: no photo" + raw cameraError inline
status: backlog
owner:
priority: low
depends_on: []
branch:
files:
  - apps/mobile/src/app/(tabs)/capture.tsx
  - agents/BOARD.md
  - agents/tasks/T-329-capture-edge-strings.md
updated_at: 2026-12-25T06:57Z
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
