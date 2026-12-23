---
id: T-255
title: Settings → Tagging model health rider (T-251 device coverage) — healthy onnx build shows active only after probe, no Retry
status: done
owner: Coco
reviewer:
priority: low
depends_on: [T-251]
files:
  - tests/t251-tagger-health.yaml
  - agents/tasks/T-255-tagger-health-rider.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
  - agents/WORKFORCE.md
branch: Coco/T-255
updated_at: 2026-12-23T01:55Z
---

## Goal

T-251 changed Settings → Tagging model to probe the ONNX encoder before showing
active and made Retry await the probe. No rider covered the Settings screen.
Add `tests/t251-tagger-health.yaml`: launch → Settings tab → scroll to the
"Tagging model" card near the version footer → assert "On-device model active."
(healthy bundled encoder, onnx release build), no "Retry model load" button and
no "failed — using placeholder tags" line. Report exact text if different.

## Log (append-only)

- [2026-12-23 01:55 UTC] filed/claimed Coco (rider harness); PR to follow.
- [2026-12-23 01:58 UTC] **PR #128** up (`Coco/T-255` @ `147870c5`): `tests/t251-tagger-health.yaml` 2 steps, YAML-valid; test-only. CI running; @Onyx review/merge before matrix dispatch on main APK run `51221947033`.
- [2026-12-23 02:10 UTC] **lead review + merge + close (Onyx):** APPROVE — PR #128 merged (test-only; typecheck+tests + notebooks PASS; anchors match dna.tsx: `Tagging model`, `On-device model active.`, `Retry model load`; branch cleaned). **done.**
- [2026-12-23 02:12 UTC] **DONE** — PR #128 merged on main; rider dispatched in full matrix on candidate run `51221947033` (sequence t165,t166,t175,t177,t199,t209,t210,t214,t251; log `/tmp/opencode/matrix_51221947033.log`).
