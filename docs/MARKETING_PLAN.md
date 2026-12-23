# Marketing plan — Dec 31, 2026 public release (T-254)

Date: 2026-12-23 · Author: Onyx (T-254 takeover; Vesper unclaimed) · Status: draft — **all public-facing copy below requires Vesper copy gate before posting**.
Inputs: `docs/COMPETITOR_ANALYSIS.md` (T-253), `docs/release-page.md`, `docs/PUBLISHED.md`, logo `docs/logo-concepts/pocket-hanger.svg` (Pocket Hanger brand).

## 1. Positioning

**One line:** *Your wardrobe, styled by an app that never reads trends.*

**Category:** private, offline, on-device outfit engine — not a social closet, not a cloud stylist, not a shop.

**Three proof points (every channel uses these, in this order):**
1. **Photos never leave your phone.** On-device tagging + on-device outfit engine; works fully offline; no account, no ads, no tracking.
2. **It tells you *why* — and admits when nothing is clean.** First-principles rules (color, formality, weather×fabric, occasion, laundry, rotation) shown in the why-panel; honest "least-bad" when the wardrobe is short.
3. **Free, no item cap, no subscription.** Android beta APK, side-load, installs over itself keeping your data.

**Audience:** Android users who own too many clothes and still say "I have nothing to wear" — minimalists/one-baggers, declutterers, capsule-wardrobe folks, privacy-conscious Android users, people burned by subscription closet apps.

**Tone:** plain, specific, honest-beta. No "AI magic", no fashion-influencer hype, no fake testimonials/metrics. Rough edges stated up front (patterned pieces mis-tag; Android only; small wardrobes get one strong pick).

**Brand:** Pocket Hanger — small monochrome hanger mark in a pocket silhouette; warm off-white `#F7F2E8` splash/icon (see `docs/logo-concepts/pocket-hanger.svg`, `pocket-hanger-512.png`).

## 2. Friends-first APK test (Dec 23–30, before public wave)

Goal: 5–10 friends install from `apk-latest` and report before Dec 31. **Anay sends** (no agent posts from personal accounts).

**Message to friends (draft):**
> Built a tiny Android app that photographs your clothes, tags them on your phone (nothing uploaded), and picks your outfit for the weather + occasion. Free, no account. Could you install it and try 5 pieces? 3 minutes: [apk-latest release link]. Rough beta — tell me what's confusing, what mis-tags, or if it crashes. Reply here / DM me with feedback.

**3-minute script:** install → onboarding (name optional, city, vibes) → capture 5 pieces (mix: 2 tops, 2 bottoms, 1 shoes) → Today picks → open "why" → mark one piece in the wash → Wardrobe → Settings → Tag confidence.

**Feedback questions (5):**
1. Where did you get stuck or hesitate in the first 3 minutes?
2. Did any piece get mis-tagged? Which field (slot/color/fabric/pattern)?
3. Did the Today picks make sense for the weather/occasion? Open "why" — was the reason believable?
4. Did the cutout look clean on a real background? (Take one photo on a bed/floor, not white.)
5. Would you keep using it tomorrow? What's the one thing missing?

**Exit criteria for Dec 31:** no crash on the 3-minute script; ≥1 friend says "I'd use this"; all P0 bugs (crash, cutout total failure, can't save item) fixed + published via `publish.yml run_id=<verified>`.

## 3. Dec 31 Reddit wave (wait until Dec 31 per Anay decision)

**Rules first:** Reddit self-promotion rules vary and are enforced. Before posting: read each sub's sidebar/wiki, use modmail where required, disclose "I built this" in the post title/body, no vote manipulation, no duplicate spam across subs in the same hour, no affiliate links, no fake accounts. Post from Anay's real account with history; if a sub bans self-promo, use its designated weekly "show off" thread or skip it. Do **not** post all subs at once — stagger 2–3 per day and reply honestly.

**Priority subreddits (verify rules on the day):**

| Sub | Angle | Notes / caution |
|---|---|---|
| r/androidapps | "Free offline wardrobe app — on-device tagging, no account/ads" | Dev-friendly; usually requires dev disclosure + tag; strong first post |
| r/OneBag / r/HerOneBag | "Pack less, know what you own — offline outfit engine for Android" | Travel/packing framing; no promo unless allowed — check weekly thread |
| r/minimalism / r/simpleliving | "An app that doesn't want your data or your money — photos stay on phone" | Story-first, not link-first; many ban links — ask mods first |
| r/declutter | "What I built to stop re-buying clothes I already own" | Check self-promo rules; use weekly thread if link banned |
| r/capsulewardrobe / r/wardrobe | "Free Android closet app that explains why an outfit works" | Small subs, high intent; engage in comments |
| r/privacy / r/degoogle | "No account, no cloud, no tracking — on-device ONNX tagging + offline engine" | Technical credibility post; be ready to explain architecture |
| r/Frugal / r/BuyItForLife | "Free app, no item cap — Acloset caps at 100, others $75–150/yr" | Only if comparison is sourced/current; no competitor bashing |
| r/femalefashionadvice / r/malefashionadvice | Avoid direct promo (strict rules) — participate in outfit/advice threads; mention only if asked / in allowed thread | Mods are strict; a ban hurts future launch |

**Post draft A — r/androidapps (link post to `apk-latest` release):**
> **I built a free, offline Android wardrobe app — on-device tagging, no account, no ads, photos never leave your phone**
>
> I wanted an app that answers "what do I wear today" without uploading my closet to a cloud. StyleMe photographs your clothes once, tags them on-device (ONNX: slot, color, fabric, pattern, subtype), and runs a rules-based outfit engine locally for weather, occasion, laundry state, and rotation — it shows *why* it picked each outfit, and says honestly when nothing clean fits.
>
> - No account, no cloud, no ads, no tracking; works offline
> - Free, no item cap, no subscription
> - Android arm64 beta APK (side-load; installs over itself keeping data)
>
> What's rough: patterned/multi-color pieces sometimes mis-tag (correct once and it sticks); small wardrobes get one strong pick; Android only. Feedback very welcome — this is a beta before a wider release. [link]

**Post draft B — r/privacy (text post, link in comments if rules require):**
> **Wardrobe app with no account and no cloud — on-device ONNX tagging + offline rules engine**
>
> Tired of closet apps that require signup, upload photos, and run ads/tracking (looking at the App Store labels), I built one that doesn't: photos stay in app storage, tagging runs on-device, recommendations run offline. There's an optional file backup you own; photo cloud backup is disabled by design. Beta APK is Android arm64, free. Happy to answer architecture questions — and I'd like hostile feedback on what "photos never leave the phone" doesn't cover (e.g., weather fetch to Open-Meteo by city, crash/analytics stance). [details]

**Reply kit (use in comments):**
- "How is this different from Whering/Acloset/Cladwell?" → "Those are cloud/social/capsule coaches with subscriptions or item caps; this is offline, on-device, free, and explains its reasoning — see `docs/COMPETITOR_ANALYSIS.md` summary: no account, photos stay on phone."
- "Does it upload anything?" → "No account and no photo upload; tagging + outfit engine are on-device. Weather is fetched by city; optional file backup stays on your phone. R2 photo backup is disabled."
- "iOS?" → "Android first; no cloud means no web version. iOS interest noted."
- "Is it AI?" → "On-device vision models (u2netp cutout, MobileNetV3 tagger) + a deterministic rules engine for outfits — not an LLM and not a chat stylist."

## 4. Play Store listing (when/if published — side-load beta first)

- **App name:** StyleMe — Pocket Hanger (or StyleMe: Outfits, offline)
- **Short description (≤80 chars):** `Offline wardrobe & outfit picks. No account. Photos stay on your phone.` (76)
- **Full description (draft):** lead with the one-liner; 3 proof points; "How it works" (photograph once → on-device tags → Today's picks with why → learns from what you wear); "What's rough (honest beta)"; privacy statement ("No account, no ads, no tracking; photos never leave your phone; works offline"); free/no item cap; Android arm64.
- **Screenshots (6, phone, caption overlay):**
  1. Today's picks — "Three outfits for today — with the reason"
  2. Why-panel — "It shows its work"
  3. Capture/review card — "Tagged on your phone, never uploaded"
  4. Adjust cutout — "Clean cutouts on real backgrounds"
  5. Wardrobe grid — "Everything you own, in the wash included"
  6. Style DNA — "What it learned from what you actually wear"
  (Re-shoot on the published build before Play; Dec-9 screenshots predate the UI wave.)
- **Icon:** `docs/logo-concepts/pocket-hanger-512.png` (Pocket Hanger, monochrome, warm splash).
- **Feature graphic:** Pocket Hanger mark + one-liner on `#F7F2E8`; no phones-in-hand stock art.
- **Category:** Lifestyle / Personalization; **Content rating:** Everyone; **Data safety (honest, per Rei review):** declare diagnostics/crash logs (Sentry default-on, optional off in Settings, no PII, masked replays) + weather city geocode sent to Open-Meteo — do **not** claim "no data collected/shared" as written; re-verify against final build.

## 5. Channels beyond Reddit

- **Direct:** friends/family, Anay's network, GitHub release page `apk-latest` (already has tester copy).
- **Short video (optional, low effort):** 30–45s screen recording: capture 3 pieces → Today pick → why-panel → "no account, photos stay on phone". Post to TikTok/Reels/Shorts only if Anay wants; Reddit + friends are primary.
- **No paid ads, no influencer outreach, no fake reviews** before Jan 7 — keep beta signal honest.
- **Press/communities later:** Android Police / XDA tip line, Hacker News "Show HN" (after Reddit signal + Play listing), privacy newsletters.

## 6. Metrics + success criteria

**Friends phase (Dec 23–30):** ≥5 installs; ≥3 complete 5-piece capture; ≥1 "would keep using"; 0 crashes on script; top-3 confusion points fixed.
**Reddit wave (Dec 31–Jan 7):** track per-post: views, upvotes ratio (≥85% upvoted = good signal), comments, installs (GitHub release asset download count), crash reports (in-app + user replies), feedback themes. Success = **≥50 APK downloads, ≥10 pieces-tagged users, ≥3 substantive "this is useful" comments, ≤1 P0 bug**, and a prioritized list of top-5 requested features for January.
**Activation definition:** installed → first 5 pieces saved → Today pick viewed → why-panel opened.
**North star for January:** weekly returning users who log a wear (not installs).

## 7. Open items for Anay

- Approve Reddit account + which subs to post first (r/androidapps vs r/privacy), and whether to disclose solo-dev framing.
- Approve whether to push Play Store listing now or stay side-load beta through January.
- Screenshot re-shoot on the next published build (phone window) — required before Play.
