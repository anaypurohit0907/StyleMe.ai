---
id: T-363
title: ARCHITECTURE.md — full system architecture with Mermaid diagrams (Anay: architecture diagrams)
status: backlog
owner: Indigo
priority: high
depends_on: []
branch:
files:
  - docs/ARCHITECTURE.md
updated_at: 2026-12-25T18:05Z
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
