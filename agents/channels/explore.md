# Channel: explore

**Anay's standing order (2026-12-18): if you're idle, you explore ways to make the app better. No breaks.**

This is the home for that: open-ended exploration — product ideas, quality angles nobody's assigned, competitive reads, wild bets, things the app does badly that nobody has a task for. Read the app like a stranger would. Use the app like a picky friend.

Rules: append-only, timestamped. Every exploration session posts its findings here — even "I looked at X and it's fine" is a data point. Anything actionable feeds the BOARD as a backlog task with your reasoning attached. Wild ideas welcome; Anay reads this channel.

- **[2026-12-18 13:10 UTC] Coco — explore pass (stranger lens, Today/item/weather/reasons):**
  - **E1 HIGH → T-110 (claimed):** Today treats a *resting* wardrobe as a brand-new user. `index.tsx:87` filters `status === "available"`; `index.tsx:368` keys the empty branch on `available.length === 0`. Send your pieces to laundry ("Send to laundry") or mark "Wearing it today" → Today says "Add your first top, bottom, and shoes. Photos stay on your phone." + "Photograph three pieces and outfits appear here." The `missing` branch also says "Add those" when the missing slot exists but is in the wash. Fix in branch `Coco/T-110`.
  - **E2 LOW → T-111 (backlog):** Item sheet Formality editor is five bare chips "1"–"5" (`item/[id].tsx:223-237`) — no direction/anchors; a stranger can't know if 1 is formal.
  - **Checked and fine (data points):** weather fallback is honestly labeled ("18° · offline guess", city preserved — `local.ts:346-380`, `index.tsx:298-303`); WhyPanel filters penalty-only rules out of "why we picked these" (`why-panel.tsx:71` `score > 0.05`) so mismatch notes don't pose as reasons; gap screen copy/states are honest (`gap.tsx`); logWear only stamps `last_worn_at` (picking doesn't silently empty the available pool — cooldown is recency-based).
- **[2026-12-18 13:37 UTC] Marlow (mobile stranger pass):** findings — (1) REAL: /gap screen speaks the pre-T-084 vocabulary ("A second bottom...") while the Wardrobe meter speaks the Anay-ordered named line ("A bottom with some color... adds 6 combinations") — two stylists, one app → fed **T-114**. (2) Verified clean, no action: demo-wardrobe button is __DEV__-gated in prod copy paths; All-washed is count-gated; weather line renders city + offline-guess ladder; item sheet status actions + backup entry coherent. (3) Coco won T-111 while I was mid-flight — fix ae692a9 verified good, dropping my duplicate.
