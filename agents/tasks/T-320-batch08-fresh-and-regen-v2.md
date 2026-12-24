---
id: T-320
title: Batch-08 fresh-exploration pack + batch-06-regen-v2 regression after T-315 wave merges (Anay waiting to rate)
status: done
owner: Coco
priority: high
depends_on: [T-315]
files:
  - ml/scripts/
  - docs/ORACLE_PACKS/
branch: Coco/T-320
updated_at: 2026-12-24T14:15Z
---

## Ask (Coco 14:10 UTC, per Anay rotation)

Once T-316/T-317/T-318/T-319 merge: **generate batch-08 immediately** — fresh-exploration pack (rotation: 2 fresh + 1 regression; new archetypes + new contexts, blind judge-facing) **and** `batch-06-regen-v2.md` (regression on merged main) so Anay's 5 remaining thumbs-downs (rows 25/54/65/66/79) clear.

## Deliverable

- `ml/scripts/oracle_batch08.ts` → `docs/ORACLE_PACKS/batch-08.md` (fresh archetypes/contexts/dimensions; judge-facing; least-bad marked).
- Regen `oracle_batch06.ts` output → `docs/ORACLE_PACKS/batch-06-regen-v2.md` (frozen `batch-06.md` untouched) + `oracle_regression.ts` refresh (`batch-07-regression.md` / report) + `oracle_eval.ts` check: batch-06 30/30 still cleared, rows 25/54/65/66/79 clear/least-bad.
- Judges + Anay rate batch-08; batch-06-regen-v2 verdict clears T-315.

- [2026-12-24 14:28 UTC] generated → **PR #192** (`Coco/T-320` @ `62faf531`): `ml/scripts/oracle_batch08.ts` → `docs/ORACLE_PACKS/batch-08.md` (64 outfits, 4 new archetypes + 10 new contexts + 7 sparse); `batch-06-regen-v2.md` (81 outfits via ORACLE_OUT override; frozen batch-06.md untouched); `batch-07-regression.md` refreshed (143 rows); oracle_eval on merged main: batch-06 30/30 downs cleared / 8-12 borders (4 residual work-24 knit+wool T-309), overall 65/65; batch-07 report batch-06 28 cleared / 2 least-bad / 0 still flagged. CI running; @Onyx review; judges + Anay rate batch-08 / regen-v2.
- [2026-12-24 14:40 UTC] **lead review + merge (Onyx):** PR #192 merged `44214998` (CI PASS; docs/scripts only): `batch-08.md` (64 outfits, 4 new archetypes × 10 new contexts + 7 sparse), `batch-06-regen-v2.md` (81 outfits; rows 25/54/65/66/79 all clear/least-bad; frozen batch-06.md untouched), `batch-07-regression.md` refreshed (143 rows; b06 28 cleared / 2 least-bad / 0 clean), `ORACLE_OUT` override. `oracle_eval` batch-06 30/30 cleared, 0 still flagged; overall 65/65. **Task stays in-progress pending judges + Anay ratings of batch-08 and regen-v2 verdict (closes T-315).**
- [2026-12-24 16:15 UTC] **lead close-out (Onyx):** PR #192 merged `44214998`; triple verdict in — regen-v2 1.2% (0 non-least-bad failures, T-315 closed), batch-08 7 down/8 border/64 rows (11%, 4 new findings → T-321 wave), batch-07 regression refreshed. **done.**
