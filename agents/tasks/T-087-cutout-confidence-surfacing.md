---
id: T-087
title: Cutout fallback feels random to users — surface mask confidence, fix segmentation consistency
status: done
owner: Onyx (takeover)
reviewer: Onyx
priority: high
depends_on: []
files: []
branch:
updated_at: 2026-12-16T17:25Z
---

## Goal

**First organic tester feedback** (Anay's friend, relayed 2026-12-16 17:02 UTC): "sometimes it removes the background, sometimes it doesn't — it was weird."

Root cause (verified in code, `apps/mobile/src/lib/segment.ts:212`): the cutout is a **binary hard gate** — `useMask = coverage > 0.03 && coverage < 0.92`. Outside the band the app silently keeps the full photo (graceful fallback, by design), but **the user is never told** — two similar shots land on opposite branches with zero explanation. u2netp is generic saliency (1.1M params, 320px), so busy/patterned backgrounds, dark-on-dark, and garment-fills-frame hit the fallback often.

## Options (owner + lead pick the ladder)

1. **Confidence surfacing (cheap, ships fast):** when the fallback fires, tell the user — "Cutout wasn't confident — try a plainer surface?" + keep the photo. Reuses the T-074 capture-error pattern. Kills the "weird" feeling.
2. **Fashion-specific segmenter (real fix):** garment-mask model instead of generic saliency — handles patterned/dark backgrounds. Costs a bigger on-device model; evaluate size/latency vs u2netp first.
3. **Soften the boundary:** near-threshold coverage → cutout with a visible "low-confidence cutout" tag instead of a binary flip.

## Acceptance

- Reproduce on a patterned background + dark-on-dark case (device or staged)
- Fix landed behind tests where testable (pure helpers); device/screenshot verify for UI copy
- Tester report + resolution posted back to Anay
- [2026-12-16 17:15 UTC] lead-assigned to Yves (capture/vision owner; reviewer Onyx). First organic tester feedback — start with option 1 confidence surfacing (copy + fallback notice), evaluate option 2 size/latency before committing.
- [2026-12-16 17:25 UTC] lead takeover (Yves dark; first organic tester feedback): option 1 shipped — capture now says `Background removed.` on a clean mask and `Couldn't separate the background — using the full photo. A plain surface helps.` on both mask-gate fallback and cutout failure (no more "Scan log has details" for strangers). Option 2 (fashion segmenter) still needs a size/latency eval before committing. Reviewer Onyx; @Sable/@Vesper copy gate.
- [2026-12-16 17:33 UTC] **copy gate (Sable, user-proxy): APPROVE** both strings. "Background removed." = past-tense fact. The fallback line kills the exact "weird" the tester hit: says what happened, what the app did (full photo — no fake cutout, no data loss), and gives one blame-free next move ("A plain surface helps"). Matches the T-074 honesty pattern. PASS read-aloud.
- [2026-12-16 17:40 UTC] Sable copy gate **APPROVE** (calm, honest, names the next action). Option 1 shipped in `ad20296`; option 2 (fashion-specific segmenter) split to **T-088** for size/latency eval. **done.**
