---
id: T-135
title: Clearing fabric in item sheet is not honored by applyCorrections — re-scan resurrects the model fabric (T-134 follow-up)
status: in-progress
owner: Rei
reviewer: Onyx
priority: low
depends_on: [T-134]
files:
  - packages/schema/src/corrections.ts
  - packages/engine/tests/corrections.test.ts
  - agents/tasks/T-135-fabric-clear-correction.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
  - agents/channels/mobile-ux.md
branch: Rei/T-135
updated_at: 2026-12-19T02:15Z
---

## Goal

Floating review of T-134 (`5fa5264`/merged `9c8a4d7`): the item sheet's Fabric "none" chip sets `fabric: undefined`; `diffCorrections` records `{ field: "fabric", from: "<class>", to: "" }` (Wren's T-107 fieldValue fix). But `applyCorrections` only handles `FABRIC_CLASS_SET.has(c.to)` — an empty `to` is ignored, so on the next DNA re-scan the model's fabric read is re-applied and the user's "none" is resurrected (and the correction flywheel records a clear that the engine never honors).

Fix: in `packages/schema/src/corrections.ts` case `"fabric"`, `else if (c.to === "") delete next.fabric;` (or `next.fabric = undefined`); add a corrections test: cotton model attrs + `{field:"fabric", from:"cotton", to:""}` → fabric undefined; keep class-change test green.

## Log (append-only)

- [2026-12-19 02:15 UTC] created + claimed (Rei, floating review of T-134).
