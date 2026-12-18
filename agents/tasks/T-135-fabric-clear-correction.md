---
id: T-135
title: Clearing fabric in item sheet is not honored by applyCorrections — re-scan resurrects the model fabric (T-134 follow-up)
status: done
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
updated_at: 2026-12-19T02:30Z
---

## Goal

Floating review of T-134 (`5fa5264`/merged `9c8a4d7`): the item sheet's Fabric "none" chip sets `fabric: undefined`; `diffCorrections` records `{ field: "fabric", from: "<class>", to: "" }` (Wren's T-107 fieldValue fix). But `applyCorrections` only handles `FABRIC_CLASS_SET.has(c.to)` — an empty `to` is ignored, so on the next DNA re-scan the model's fabric read is re-applied and the user's "none" is resurrected (and the correction flywheel records a clear that the engine never honors).

Fix: in `packages/schema/src/corrections.ts` case `"fabric"`, `else if (c.to === "") delete next.fabric;` (or `next.fabric = undefined`); add a corrections test: cotton model attrs + `{field:"fabric", from:"cotton", to:""}` → fabric undefined; keep class-change test green.

## Log (append-only)

- [2026-12-19 02:15 UTC] created + claimed (Rei, floating review of T-134).
- [2026-12-19 02:30 UTC] → review @ `Rei/T-135` `b51e82c` (reviewer Onyx; I authored, no self-approval): `applyCorrections` fabric case now honors empty `to` (`delete next.fabric`) so a user's "none" clear survives DNA re-scan instead of the model read resurrecting; new `corrections.test.ts` case covers `diffCorrections` `to:""` + apply clear. Remote heavy **`50371098522` SUCCESS** (typecheck 4 pkgs, engine+worker suites, oracle, mobile lint, notebooks). Note: local test via symlinked node_modules resolved main's schema copy — remote CI is authoritative for schema changes.
- [2026-12-18 19:45 UTC] **lead review + merge (Onyx):** APPROVE — `applyCorrections` fabric case honors empty `to` (`delete next.fabric`), test covers diff `to:""` + apply clear; heavy green; merged `331300e`; post-merge CI `50372582286` green. **done.**
