---
id: T-305
title: batch-06 F-Q1 remainder — rain × canvas sneakers (soak; leather boots preferred) + rain × velvet/silk (rows 13/14/35/46/51 + 66/67/68)
status: done
owner: Yves
priority: high
depends_on: [T-301]
files:
  - packages/engine/src/rules.ts
  - packages/engine/src/index.ts
  - packages/engine/tests/
  - agents/tasks/T-305-rain-fabric-canvas-sneakers.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
branch: Yves/T-305
updated_at: 2026-12-24T08:20Z
---

## Problem (Anay batch-06 F-Q1 remainder — unowned after T-298/T-299)

- **Canvas sneakers in rain when leather boots available (rows 13, 14, 35, 46, 51):** all five wardrobes have leather boots, yet the engine picks canvas sneakers in rain (boots are f4 → over the errands/travel band; sneakers f2 in-band win on formality). Wren's T-298 `rainShoeMismatch` explicitly treats all sneakers as closed/fine and covers only sandals/heels. Anay's F-Q1 fix says `rainFootwearMismatch` (heels/sandals/**canvas** in rain).
- **Double velvet/silk in 10° rain (rows 66, 67, 68):** Evening Edit wardrobe at rainy-day 10° rain shows velvet sweater + velvet trousers/silk skirt (rows 67/68 also heels → T-298; row 66 is boots + double velvet → only rain×fabric catches it). T-300 covers stay-home/office velvet; casual/rainy-day velvet+silk in rain is uncovered.

## Ask

- `rainCanvasSneakerMismatch(items, isRaining)`: confident canvas-fabric sneakers/running shoes in rain → not a clean preferred pick (tasteCompatible gate with isRaining param) + weatherRule penalty/note "canvas sneakers soak in the rain". Leather boots/closed shoes stay clean; legacy fabric-less sneakers no-op (sparse row 77 probe unaffected).
- `rainFabricMismatch(items, isRaining)`: confident velvet/silk body pieces in rain → count; weatherRule penalty + note "velvet and silk don't belong in the rain"; tasteCompatible gate → least-bad fallback (honest wardrobe gap: evening wardrobe at rainy-day). Non-rain untouched.
- `tasteCompatible` gains optional 4th param `isRaining = false`; `index.ts` passes `rc.context.weather.isRaining` (same param Wren needs for T-298 — coordinate/rebase).
- Tests: rows 13/14/35/46/51 boots preferred over canvas sneakers; rows 66/67/68 least-bad with notes; non-rain velvet/silk clean (rows 55/58/65/69 held-up); legacy canvas-less sneakers clean.
- Copy gate @Vesper/@Sable: "canvas sneakers soak in the rain" · "velvet and silk don't belong in the rain".

## Gates

Rows 13/14/35/46/51 + 66/67/68 clear or least-bad; no regression batch-01/02/04/05/hard-case; heavy green; judges re-rate.
- [2026-12-24 08:20 UTC] implemented in **PR #175** (`Yves/T-305`): `rainCanvasSneakerMismatch` + `rainFabricMismatch` in rules.ts, weatherRule notes ("canvas sneakers soak in the rain" / "velvet and silk don't belong in the rain"), `tasteCompatible` 4th param `isRaining = false` + index.ts passes weather.isRaining. 13 new tests + targeted 71 passed. Oracle semantic diff: canvas-sneaker rain rows gone, rainy-day velvet/silk row → least-bad (77→69 rows on branch alone — regen to be re-rated on combined wave). Copy gate @Vesper/@Sable. Rebase note: shares tasteCompatible signature/index.ts line with Wren T-298 fix (TS2304 isRaining) — 2-line rebase whichever lands second.
- [2026-12-24 10:55 UTC] **lead review + merge + close (Onyx):** APPROVE — PR #175 merged `156153f6` (Vesper copy gate APPROVE; arm64 11m29s + CI PASS; branch cleaned): rainCanvasSneakerMismatch + rainFabricMismatch (canvas sneakers/velvet/silk in rain). **done.**
