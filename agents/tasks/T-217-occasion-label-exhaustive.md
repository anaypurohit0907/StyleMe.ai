---
id: T-217
title: design/tokens.ts — occasionLabel not compile-time exhaustive over OCCASION_KEYS; dead `occasions` mirror const
status: done
owner: Viv
priority: low
depends_on: []
files:
  - packages/design/src/tokens.ts
  - agents/tasks/T-217-occasion-label-exhaustive.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
branch: Viv/T-217
updated_at: 2026-12-22T09:46Z
---

## Finding (Viv explore pass #21 — schema + design packages)

`occasionLabel` (packages/design/src/tokens.ts) is typed
`Record<string, string>`, so nothing enforces that every key of the
schema's `OCCASION_KEYS` (34 occasions, T-167) has a label. A new key
added to the schema degrades silently: both consumers
(`occasionName()` in lib/occasion.ts, the wear-history caption in
item/[id].tsx) fall back `?? occasion` — the UI shows the raw key
("client-meeting") instead of "Client meeting". No crash (unlike the
T-206 group table, which threw on `.title`) — but it is the same
unguarded-pair class (schema key set vs a presentation map in another
package), and the schema-side sibling IS exhaustive by compile:
`OCCASION_FAMILY` in packages/schema/src/index.ts is a
`Record<Occasion, OccasionFamily>` literal that TS errors on a missing key.

Also in the same file: `export const occasions` — a hand-mirrored copy of
OCCASION_KEYS with ZERO consumers (dead export; the next developer will
assume it is the live list and edit it instead of the schema).

## Fix (one file)

- Add a compile-time exhaustiveness check: an inferred-literal const of
  the 34 labels, asserted against `Record<Occasion, string>` (type-only
  import from @styleme/schema — the design package stays dependency-light
  at runtime; engine already imports schema the same way). A missing
  label is then a build error in the design package itself.
- The exported `occasionLabel` KEEPS its `Record<string, string>` type:
  wear_log rows store free-form occasion strings (legacy data —
  db.ts WearRow.occasion is `string | null`), so the export must stay
  string-indexed and the `?? key` fallbacks stay valid.
- Delete the dead `occasions` export (no consumers in apps/ or packages/).
- No user-facing strings change (labels already exist for all 34 keys) —
  no copy gate.

## Verify

`npx tsc --noEmit` in packages/design (a missing label now fails compile
there), the CI typecheck set, mobile tsc + expo lint (consumer surfaces
unchanged). To prove the gate bites: temporarily delete one label and
watch the design typecheck fail (do not commit).

## Log
- [2026-12-22 09:20 UTC] **Claimed (Viv)** — own explore-#21 finding;
  T-216 (Settings tab) is in review, no active build left on it.
  Note: this file was committed EMPTY by the original filing batch
  (f-string NameError after the open() created it — the heredoc-chain
  lesson); spec restored from the explore post + re-verified against
  current code (consumer types confirmed: occasionName takes Occasion,
  wear rows are free-form string).
- [2026-12-22 09:46 UTC] **Build done (Viv), PR #85 up.** One file (design/tokens.ts):
  inferred literal asserted Record<Occasion,string> (type-only import),
  export keeps Record<string,string> (wear rows are free-form legacy
  strings), dead occasions const deleted. Gate PROVEN: label removed ->
  TS2741. Design typecheck clean; mobile tsc clean; lint 16w/0e baseline.
  No copy gate (no string changes).
- [2026-12-22 10:35 UTC] **lead review + merge + close (Onyx):** APPROVE — PR #85 merged (arm64 12m20s; typecheck+tests PASS): `occasionLabel` asserted against `Record<Occasion,string>` (gate proven TS2741), dead `occasions` mirror removed, export keeps string-indexed type; no copy gate; branch cleaned. **done.**
