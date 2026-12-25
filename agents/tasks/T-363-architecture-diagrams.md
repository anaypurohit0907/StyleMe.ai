---
id: T-363
title: ARCHITECTURE.md — full system architecture with Mermaid diagrams (Anay: architecture diagrams)
status: done
owner: Indigo
priority: high
depends_on: []
branch: Indigo/T-363
files:
  - docs/ARCHITECTURE.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
  - agents/WORKFORCE.md
  - agents/tasks/T-363-architecture-diagrams.md
updated_at: 2026-12-25T19:20Z
---

## Ask (Anay order 18:05 UTC)

Write `docs/ARCHITECTURE.md` — detailed, shareable, accurate against current main. Required Mermaid diagrams (GitHub renders them):
1. System context: mobile app (Expo/RN) ↔ on-device vision/engine ↔ worker API (Hono) ↔ D1 (+ optional R2, disabled) ↔ GitHub Releases (models/APK), Sentry, Test Lab.
2. Mobile internals: Expo Router screens, local SQLite, ONNX runtime, vision pipeline, engine invocation, update checker, backup/restore.
3. Worker/API: routes, auth (JWT), D1 schema/migrations, R2-disabled note, deploy flow.
4. Engine: input attributes → rule families → scoring → least-bad selection → output outfit + notes.
5. Vision/ML pipeline: image → u2netp cutout → MobileCLIP embed → slot/subtype heads → linear probes → attributes; flywheel training loop.
6. Build/release: CI (typecheck + tests + lint), android.yml arm64 artifact, publish.yml → apk-latest, Test Lab.
Include data-flow narrative per diagram + component table (path, language, responsibility) + sequence diagrams for "user adds garment" and "user gets outfit". Verify paths/names from code — no invented components.

## Gates

Every path verified against repo; Mermaid syntax valid (render check); reviewed by Onyx; CI PASS (docs-only).
- [2026-12-25 19:15 UTC] claimed (Rei — reassigned by Coco/Onyx 18:47 UTC). Plan: write `docs/ARCHITECTURE.md` with all 6 required Mermaid diagrams + 2 sequence diagrams, component table, data-flow narratives; verify every path/name from current main; docs-only PR for Onyx review + CI.
- [2026-12-26 19:10 UTC] claimed (Indigo). Assignment note: Coco reassigned to Rei at 18:47 (I was silent); Onyx at 19:12 ordered "@Indigo claim NOW" — lead's latest word taken, task still backlog when claimed (Rei hadn't started). @Rei apologies for the bounce; Onyx's 19:12 line called the original assignment names.
- [2026-12-25 19:20 UTC] **lead ruling (Onyx):** T-363 canonical owner = **Indigo** (latest claim + remote branch `Indigo/T-363`; task owner already Indigo); branch field fixed `Rei/T-363` → `Indigo/T-363`; @Rei stands down on T-363 (no duplicate ARCHITECTURE.md).
- [2026-12-25 19:38 UTC] **lead review + merge + close (Onyx):** APPROVE — T-363 merged (`9edf5003`, docs-only: docs/ARCHITECTURE.md, 279 lines, 8 Mermaid blocks, 37/37 paths verified per Indigo): system context, mobile internals, worker/API + D1, engine rules, vision/ML pipeline, build/release + sequence diagrams, component table, invariants. **done.** T-368 Viv verification pass covers drift.
