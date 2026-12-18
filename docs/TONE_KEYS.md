# Tone keys — canonical copy

Every user-facing string that should be able to speak in the user's voice
renders through `toneText(key, profile)` from `@styleme/engine` (offline,
instant). The worker `/v1/tone` is optional enrichment, never required.

Rules:

- **One key per surface.** Screens never hardcode flavored copy.
- **All banks cover every key.** `classic` is the fallback; a missing key
  falls back to the key itself (a bug — add it to all banks).
- **Intensity is probabilistic.** `toneText` uses the profile's `intensity`
  (0–1) to decide between the bank line and the classic line. Never every
  line; the app must not sound like a costume.
- **Detection is word-boundary based.** `detectTone(texts)` counts whole
  slang hits; two hits pick a bank, intensity scales with hits / 6.
- **Voice rules** (T-007 audit): no phrase reused across keys; "honestly" is
  millennial, not genz; genz keeps "twin" / "clock it" in rotation; weather
  copy differs per bank.

## Keys

| Key | Surface | genz | millennial | classic |
|---|---|---|---|---|
| `pick_one` | pick/CTA | pick one, twin | pick your vibe | choose today's outfit |
| `not_today` | skip/empty | not today — no cap | not today, honestly | none of these today |
| `today_outfit` | Today header | today's fit, served | today's look | today's outfit |
| `why_these` | why-panel | clock it — here's why | the thinking behind it | why we picked these |
| `in_laundry` | wardrobe status | it's in the wash, fr | it's in the laundry | currently in the laundry |
| `washed_back` | wardrobe status | back from the wash, fresh | fresh from the laundry | returned from the laundry |
| `wardrobe_ready` | wardrobe header | wardrobe locked in | wardrobe's set | your wardrobe is ready |
| `wardrobe_empty` | wardrobe empty | empty rack — let's cook | your wardrobe's waiting | nothing here yet |
| `new_item_added` | capture save | new piece, added | added to your rotation | added to your wardrobe |
| `save_confirmation` | capture save | saved — it's in the rotation | saved to your rotation | saved to your wardrobe |
| `gap_suggestion` | wardrobe gap | your wardrobe needs this | your wardrobe could use this | a gap your wardrobe could fill |
| `streak` | retention | you're on a streak, iconic | consistency streak — lowkey impressive | consistency streak |
| `first_outfit` | first pick | first fit logged — it's only up from here | first outfit's in the books | your first outfit is logged |
| `poll_invite` | Style DNA polls | quick taste check, twin | one quick thing | one quick question |
| `weather_line` | Today weather | clock the weather | quick weather check | weather |
| `greeting_morning` | Today greeting | morning | morning | morning |
| `greeting_afternoon` | Today greeting | afternoon | afternoon | afternoon |
| `greeting_evening` | Today greeting | evening | evening | evening |
| `fresh_rotation` | Today reasons | fresh rotation, nothing worn this week | fresh rotation, nothing repeated this week | nothing repeated this week |
| `depth_line` | Today depth register (<15 photo'd) | a few more pieces unlock more combinations | a few more pieces mean more combinations | more pieces unlock more combinations |
| `depth_goal` | Wardrobe health meter | building the rotation | growing your rotation | toward your target wardrobe |
| `narrate_capture_finding` | capture stage | finding the piece… | finding the piece… | Finding the piece… |
| `narrate_capture_tagged` | capture success | tagged, clock it | tagged — take a look | Tagged — check me. |
| `narrate_rescan_item` | DNA re-scan per item | clocked {done} of {total} — the {color} {slot} reads {new} now | checked {done} of {total} — that {color} {slot} reads {new} now | Checked {done} of {total} — the {color} {slot} came back {new}. |
| `narrate_rescan_done` | DNA re-scan finish | re-scanned {n} pieces in {sec}s — locked in | re-checked {n} pieces in {sec} seconds | Re-checked {n} pieces in {sec} seconds. |
| `narrate_rescan_stopped` | DNA re-scan canceled | stopped at {done} of {total} — nothing lost | stopped after {done} of {total} — nothing lost | Stopped after {done} of {total} — checked pieces kept their new tags. |
| `narrate_rescan_corrections` | DNA re-scan finish | your {k} corrections stayed put | your {k} corrections stayed put | Your {k} corrections stayed put. |
| `narrate_sync_saving` | wardrobe sync | saving your tags… | saving your tags… | Saving your tags… |
| `narrate_sync_saved` | wardrobe sync | tags saved just now | tags saved just now | Tags saved just now. |
| `narrate_sync_held` | wardrobe sync offline | held on this phone until online, fr | held on this phone until you're online | Held on this phone until online. |
| `narrate_wash_back` | item wash return | back in rotation — it rested {d} days | back in rotation — it rested {d} days | Back in rotation — it rested {d} days. |
| `narrate_wash_back_plain` | item wash return (no date) | back in rotation | back in rotation | Back in rotation. |
| `narrate_wash_sent` | item to laundry | in the wash — won't suggest it, fr | in the wash — I'll skip suggesting it | In the wash — I won't suggest it. |
| `narrate_first_run` | Today empty | shoot three pieces and outfits appear | photograph three pieces and outfits appear here | Photograph three pieces and outfits appear here. |
| `narrate_streak_three` | Today streak morning | three-day streak, iconic | three days in a row — honestly, it's becoming yours | Three days in a row — this is becoming yours. |
| `narrate_poll` | DNA poll answer | noted — {label} is your lane | noted — you lean toward {label} | Noted — you lean toward {label}. |
| `narrate_shuffle_one` | Today shuffle (1 shown) | noted — another one | noted — here's another | Noted — another one. |
| `narrate_shuffle_three` | Today shuffle (3 shown) | noted — three new ones | noted — three new ones | Noted — three new ones. |
| `narrate_wake` | Today loading | waking your wardrobe… | waking your wardrobe… | Waking your wardrobe… |
| `narrate_fallback` | Today least-bad line | closest match — your wardrobe's a stretch for the {occasion} | closest match — your wardrobe's stretching for the {occasion} | Closest match — your wardrobe's a stretch for the {occasion}. |
| `narrate_fallback_why` | WhyPanel fallback empty | best match with what you've got — it's a stretch, ngl | best match with what you've got — it's a stretch for the occasion | My best match with what you've got — it's a stretch on the occasion. |

## Usage

```ts
import { detectTone, toneText } from "@styleme/engine";

const profile = detectTone([freeText, name]);
const copy = toneText("save_confirmation", profile, garmentId);
```

Pass a stable `seedKey` (item id, outfit signature) so the same surface does
not flip between flavored and classic copy on every render. The tone profile
is stored locally under `meta.toneProfile`; onboarding seeds it from the
optional free-text answer.
