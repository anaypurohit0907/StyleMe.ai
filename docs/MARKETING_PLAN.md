# Marketing plan — Dec 31, 2026 public release (T-254 / T-283 rewrite)

Date: 2026-12-23 · Authors: Onyx (lead) + founder story from Anay (relayed by Coco 12:15 UTC) · Status: §1–§7 background (posting copy superseded by §8); §8 final launch kit — **Vesper copy gate APPROVE** (2026-12-26, facts re-verified 2026-12-28); nothing posts without Anay's go.
Inputs: founder story/philosophy (Anay), `docs/COMPETITOR_ANALYSIS.md` (T-253), `docs/release-page.md`, `docs/PUBLISHED.md`, logo `docs/logo-concepts/pocket-hanger.svg` (Pocket Hanger brand).

## 0. The founder story (the spine of every message)

Every morning Anay opened his wardrobe and thought: *"what do I wear today?"* He wasn't good at color combinations or styling — his sister or mom did it for him all his life. He wanted a guaranteed way to know *"this outfit is good"* so he could walk out confident, not looking like a joker.

He looked online and on YouTube for inspiration. It was **all trend-based**. At one point everyone was crazy about oversized wide jeans — he didn't have them, couldn't afford them as a broke college kid. That's when the idea came: **an app that tells you which outfits are good from the clothes you ALREADY HAVE.**

Because humans don't shop in outfits — we shop with objectives: *"I need more pants." "I need more shirts."* You want multiple t-shirts that go with multiple jeans so you can mix and match.

Then the philosophical part: **trends are just some popular person's opinion — or more accurately, a capitalist brand's sponsored opinion displayed through influencers.** Why should they influence us? Why should some paid voice convince everyone that checked shirts with oversized jeans are cool? Why does every young man in his city wear the same clothes? He **despises** that mentality. Nobody should have to buy new clothes every month because "the fashion bourgeoisie" decided graphic tees aren't cool anymore.

Hence first-principles styling. He wants people to be **themselves — weirdly, wonderfully themselves** — and their clothes should reflect that. This app is his **cul-de-sac against herd thinking**: a form of freedom, a small revolt. He doesn't want to see everyone wearing what the bourgeoisie decide.

## 1. Positioning

**One line:** *Your clothes, your rules.*

**Taglines (pick per channel):**
- *A revolt against trend culture — styled from the clothes you already own.*
- *Wear what you have. Know why it works.*
- *Your wardrobe decides what's in YOUR fashion.*
- *No trends. No influencers. No new clothes required.*

**Category:** first-principles outfit engine — not a trend feed, not a social closet, not a shop.

**The three proof points (every channel, in this order):**
1. **Built for the clothes you already own.** Photograph what's in your closet; the app builds outfits from *your* pieces — no shopping, no "buy this next", no capsule you have to purchase. It even tells you what's missing to unlock more looks — and admits when nothing clean fits.
2. **It tells you WHY — first principles, not trends.** Color harmony, formality, weather × fabric, occasion, laundry, rotation — shown in a plain-English why-panel. Your outfit is judged on whether it *works*, not whether an influencer wore it.
3. **A revolt against trend culture — private by design.** No account, no ads, no tracking (optional crash reports default-on, reversible in Settings, no PII, masked replays), no feed telling you what's cool. Photos never leave your phone; works offline; free, no item cap, no subscription.

**Audience:** people who aren't "into fashion" but want to look good and feel sure — broke students, guys/girls who let a sibling or mom pick their outfits, anyone tired of the monthly trend cycle, minimalists/one-baggers, privacy-conscious Android users, people burned by subscription closet apps and influencer-sponsored "style" content.

**Tone:** plain, direct, a little defiant, warm underneath. We attack the **trend machine** (brands + paid influencers + planned obsolescence), **never the reader** for liking trends or not knowing styling. No sneering, no "sheeple", no politics beyond *be yourself*. Honest-beta: state rough edges up front.

**Brand:** Pocket Hanger — small monochrome hanger mark in a pocket silhouette; warm off-white `#F7F2E8` splash/icon (see `docs/logo-concepts/pocket-hanger.svg`, `pocket-hanger-512.png`).

## 2. Friends-first APK test (Dec 23–30, before public wave)

> **Superseded for posting by §8.1** (final copy-gated message). The draft below is background only — use §8.1 for anything sent to testers.

Goal: 5–10 friends install from `apk-latest` and report before Dec 31. **Anay sends** (no agent posts from personal accounts).

**Message to friends (draft):**
> I built a small Android app for a problem I've always had: I'm bad at styling, and every "outfit inspiration" thing online is just trends trying to sell me clothes. This app photographs your clothes, tags them on your phone (nothing uploaded), and tells you which outfits are actually good from the clothes you already own — and why. Free, no account. Could you install it and try 5 pieces? 3 minutes: [apk-latest release link]. Rough beta — tell me what's confusing, what mis-tags, or if it crashes. Feedback here or DM.

**3-minute script:** install → onboarding (name optional, city, vibes) → capture 5 pieces (mix: 2 tops, 2 bottoms, 1 shoes) → Today picks → open "why" → mark one piece in the wash → Wardrobe → Settings → Tag confidence.

**Feedback questions (5):**
1. Where did you get stuck or hesitate in the first 3 minutes?
2. Did any piece get mis-tagged? Which field (slot/color/fabric/pattern)?
3. Did the Today picks make sense for the weather/occasion? Open "why" — was the reason believable?
4. Did the cutout look clean on a real background? (Take one photo on a bed/floor, not white.)
5. Would you keep using it tomorrow? What's the one thing missing?

**Exit criteria for Dec 31:** no crash on the 3-minute script; ≥1 friend says "I'd use this"; all P0 bugs (crash, cutout total failure, can't save item) fixed + published via `publish.yml run_id=<verified>`.

## 3. Dec 31 Reddit wave (wait until Dec 31 per Anay decision)

> **Superseded for posting by §8.2–8.4** (final copy-gated plan, lead drafts, verified-metrics whitelist). The earlier drafts below are background only — post from §8.

**Rules first:** Reddit self-promotion rules vary and are enforced. Before posting: read each sub's sidebar/wiki, use modmail where required, disclose "I built this" in the post title/body, no vote manipulation, no duplicate spam across subs in the same hour, no affiliate links, no fake accounts. Post from Anay's real account with history; if a sub bans self-promo, use its designated weekly "show off" thread or skip it. Do **not** post all subs at once — stagger 2–3 per day and reply honestly. **Tone in comments: anti-trend-machine, never anti-people.**

**Priority subreddits (verify rules on the day):**

| Sub | Angle | Notes / caution |
|---|---|---|
| r/androidapps | "Free offline wardrobe app — on-device tagging, no account/ads, built for the clothes you already own" | Dev-friendly; requires dev disclosure + tag; strong first post |
| r/malefashionadvice / r/femalefashionadvice | Founder story: "I can't afford the trend cycle — built an app that styles what I already own" | Strict promo rules — check allowed threads/modmail; story-first, link only if allowed |
| r/OneBag / r/HerOneBag | "Pack less, wear what you brought — offline outfit engine for Android" | Travel/packing framing; check weekly thread rules |
| r/minimalism / r/simpleliving | "An app that doesn't want your data, your money, or your next purchase" | Story-first, not link-first; many ban links — ask mods first |
| r/declutter | "I built this so I'd stop re-buying clothes I already own" | Check self-promo rules; use weekly thread if link banned |
| r/capsulewardrobe / r/wardrobe | "Free Android closet app that explains why an outfit works" | Small subs, high intent; engage in comments |
| r/privacy / r/degoogle | "No account, no cloud, no tracking — on-device ONNX tagging + offline engine" | Technical credibility post; ready to explain architecture |
| r/Frugal / r/BuyItForLife | "No trends, no subscription — wear what you have; Acloset caps free at 100 items, others $75–150/yr" | Only if comparison is sourced/current; no competitor bashing |

**Post draft A — r/androidapps (link post to `apk-latest` release):**
> **I built a free, offline Android wardrobe app because I was tired of trends telling me what to wear (no account, no ads, photos stay on your phone)**
>
> Every morning I'd open my wardrobe and think "what do I wear today?" I'm not good at styling — my mom and sister picked my outfits my whole life. Every tutorial online was just trends: at one point everyone was wearing oversized wide jeans I couldn't afford as a broke college kid. So I built the thing I wanted: an app that tells you which outfits are *good* from the clothes you **already own**, and tells you *why*.
>
> StyleMe photographs your clothes once, tags them on-device (ONNX models for slot/fabric/pattern/subtype; classical-CV color), and runs a first-principles rules engine locally for weather, occasion, laundry state, and rotation — color harmony, formality, fabric×weather, no trends, no influencer opinions. It shows the reason for every pick, and says honestly when nothing clean fits.
>
> - No account, no cloud, no ads, no tracking (Sentry crash reports default-on, optional off in Settings, no PII); works offline; photos never leave your phone
> - Free, no item cap, no subscription
> - Android arm64 beta APK (side-load; installs over itself keeping data)
>
> What's rough: patterned/multi-color pieces sometimes mis-tag (correct once and it sticks); small wardrobes get one strong pick; Android only. Feedback very welcome — this is a beta before a wider release. [link]

**Post draft B — r/privacy (text post, link in comments if rules require):**
> **Wardrobe app with no account and no cloud — on-device ONNX tagging + offline rules engine**
>
> Tired of closet apps that require signup, upload photos, and run ads/tracking, I built one that doesn't: photos stay in app storage, tagging runs on-device, recommendations run offline. There's an optional file backup you own; photo cloud backup is disabled by design. Beta APK is Android arm64, free. Happy to answer architecture questions — and I'd like hostile feedback on what "photos never leave the phone" doesn't cover (e.g., weather fetch to Open-Meteo by city, Sentry crash reporting default-on but optional off in Settings, no product analytics beyond that + local Diagnostics counters).

**Post draft C — r/malefashionadvice or r/femalefashionadvice (only if self-promo/thread allowed; story-first):**
> **I'm not good at fashion. I got tired of trend cycles, so I built a free app that styles the clothes I already own.**
>
> My mom/sister dressed me my whole life. I wanted one guaranteed answer to "is this outfit good?" without buying anything new. Every inspiration source was trend-based — brands and influencers deciding what's cool this month, then everyone in the city wearing the same thing. I don't want to buy new clothes because "the fashion bourgeoisie" decided graphic tees aren't cool anymore. So I built StyleMe: photograph your clothes, it tags them on your phone, and a first-principles engine (color theory, formality, weather, occasion, laundry, rotation) picks outfits and explains why. Free, Android beta, no account, photos stay on your phone. Would love honest feedback from people who actually care about clothes — what does it get wrong? [link in comments / per sub rules]

**Reply kit (use in comments):**
- "How is this different from Whering/Acloset/Cladwell?" → "Those are cloud/social/capsule coaches with subscriptions or item caps; this is offline, on-device, free, and explains its reasoning from first principles — see `docs/COMPETITOR_ANALYSIS.md`. No account, photos stay on phone."
- "Isn't this just another AI stylist?" → "No LLM, no chat stylist, no trend feed — on-device vision models (u2netp cutout, MobileNetV3 tagger) + a deterministic rules engine. It shows its work."
- "Why no trends?" → "Trends are a brand's sponsored opinion amplified by influencers. Your wardrobe is yours — the app judges outfits on color/formality/weather/occasion, not on what's in this month."
- "Does it upload anything?" → "No account and no photo upload; tagging + outfit engine are on-device. Anonymous sync is on by default (garment attributes, embeddings, wear/learning events, and small mask grids if you adjust a cutout — never photos). Weather is fetched by city (Open-Meteo); crash reports are Sentry default-on, optional off in Settings, no PII, masked replays. Photo backup is disabled."
- "iOS?" → "Android first; the engine runs on-device, so there is no web version. iOS interest noted."
- "I can't afford new clothes — is this for me?" → "That's literally why it exists — built for the clothes you already own."

## 4. Play Store listing (when/if published — side-load beta first)

> **Superseded for posting by `docs/PLAY_STORE.md` §9** (final copy-gated Play listing: title, short/full description, captions, what's-new — Play listing live Dec 31 per Anay). The draft below is background only — never paste it into Play Console.

- **App name:** StyleMe — Pocket Hanger (or StyleMe: Your clothes, your rules)
- **Short description (≤80 chars):** `Wear what you have. Know why it works. No trends, no account.` (63)
- **Full description (draft):** open with founder story in one line ("Built by someone who was tired of trends telling him what to wear"); "Your clothes, your rules"; 3 proof points (built for what you own; tells you WHY; no trends/no account/photos stay on phone/free); "How it works" (photograph once → on-device tags → Today's picks with why → learns from what you wear); "What's rough (honest beta)"; privacy statement (no account, no ads, no tracking; photos never leave phone; offline; Sentry crash reports optional); free/no item cap; Android arm64.
- **Screenshots (6, phone, caption overlay):**
  1. Today's picks — "Three outfits from your clothes — with the reason"
  2. Why-panel — "It shows its work. No trends, no influencer opinions."
  3. Capture/review card — "Tagged on your phone, never uploaded"
  4. Adjust cutout — "Clean cutouts on real backgrounds"
  5. Wardrobe grid — "Everything you own, in the wash included"
  6. Style DNA — "What it learned from what you actually wear"
  (Re-shoot on the published build before Play; Dec-9 screenshots predate the UI wave.)
- **Icon:** `docs/logo-concepts/pocket-hanger-512.png` (Pocket Hanger, monochrome, warm splash).
- **Feature graphic:** Pocket Hanger mark + "Your clothes, your rules." on `#F7F2E8`; no phones-in-hand stock art.
- **Category:** Lifestyle / Personalization; **Content rating:** Everyone; **Data safety (honest, per Rei review):** declare diagnostics/crash logs (Sentry default-on, optional off in Settings, no PII, masked replays) + weather city geocode sent to Open-Meteo — do **not** claim "no data collected/shared" as written; re-verify against final build.

## 5. Channels beyond Reddit

- **Direct:** friends/family, Anay's network, GitHub release page `apk-latest` (already has tester copy).
- **Short video (optional, low effort):** 30–45s screen recording: "I can't style. Every tutorial was just trends. So I built an app that styles the clothes I already own — and tells me why." capture 3 pieces → Today pick → why-panel → "no account, photos stay on phone". Post to TikTok/Reels/Shorts only if Anay wants; Reddit + friends are primary.
- **No paid ads, no influencer outreach, no fake reviews** before Jan 7 — keep beta signal honest. (We are literally anti-influencer; don't pay one to promote us.)
- **Press/communities later:** Android Police / XDA tip line, Hacker News "Show HN" (after Reddit signal + Play listing), privacy newsletters.

## 6. Metrics + success criteria

**Friends phase (Dec 23–30):** ≥5 installs; ≥3 complete 5-piece capture; ≥1 "would keep using"; 0 crashes on script; top-3 confusion points fixed.
**Reddit wave (Dec 31–Jan 7):** track per-post: views, upvotes ratio (≥85% upvoted = good signal), comments, installs (GitHub release asset download count), crash reports (in-app + user replies), feedback themes. Success = **≥50 APK downloads, ≥10 pieces-tagged users, ≥3 substantive "this is useful" comments, ≤1 P0 bug**, and a prioritized list of top-5 requested features for January.
**Activation definition:** installed → first 5 pieces saved → Today pick viewed → why-panel opened.
**North star for January:** weekly returning users who log a wear (not installs).

## 7. Open items for Anay — RESOLVED 2026-12-26

**Anay decisions (2026-12-26):** (1) friends-first message sent — 2–3 installs so far; (2) Reddit: Anay's own account has 10k+ karma — that is the best shot (lead: r/androidapps); (3) **Play Store listing on Dec 31** — public release = Play listing + Reddit wave + apk-latest; (4) launch copy approved as-is (§8); (5) everything public happens Dec 31, the rest can wait — ship a usable, useful app on the 31st; later improvements become updates.

_Original open items below (kept for record):_

- Approve Reddit account + which subs to post first (r/androidapps vs r/malefashionadvice/r/privacy), and whether to disclose solo-dev framing.
- Approve whether to push Play Store listing now or stay side-load beta through January.
- Approve how direct the anti-trend/"fashion bourgeoisie" language goes in public copy (Vesper to gate; Reddit-safe version targets the trend machine, not readers).
- Screenshot re-shoot on the next published build (phone window) — required before Play.

## 8. Launch kit — finalized (T-372)

_Status: §8 copy gate **APPROVE** (Vesper; 2026-12-26, facts re-verified 2026-12-28). Nothing here gets posted until Anay's go. Anay sends/posts from his own accounts; no agent posts from personal accounts._

_Scheduling note (2027-01-02): the dates below (T-0 = Dec 31) are the original plan; the Dec 31 window passed during the Dec 29–Jan 2 automation gap — T-378 was re-run and **GO reaffirmed**; execution (Play submit + Reddit wave) is Anay-pending (Q-021). Copy remains approved as-is._

### 8.1 Friends-first message (final — copy-paste ready)

> I built a small Android app for a problem I've always had: I'm bad at styling, and every "outfit inspiration" thing online is just trends trying to sell me clothes. This app photographs your clothes, tags them on your phone (nothing uploaded), and tells you which outfits are actually good from the clothes you already own — and why. Free, no account.
>
> Could you install it and try 5 pieces? Takes 3 minutes. **[apk-latest link]**
>
> Rough beta — tell me what's confusing, what gets mis-tagged, or if it crashes. Feedback here or DM. 🙏

**Install steps (include with the message, one block):**
1. Open the link on your Android phone → download `app-release.apk`.
2. Tap the download → "Install" → allow "Install unknown apps" for your browser when prompted (it's a side-load; not on Play yet).
3. Open StyleMe → name is optional → add your city for weather → capture 5 pieces (2 tops, 2 bottoms, 1 shoes) → open Today → tap a pick → read the "why".

**3-minute script:** install → onboarding → capture 5 pieces → Today picks → open "why" → mark one piece in the wash → Wardrobe → Settings → Tag confidence.
**Feedback questions (5):** see §2.

### 8.2 Reddit wave — recommended plan

**Recommended order + timing (staggered, one sub per window; rules-check each sub the morning of):**

| When | Sub | Draft | Notes |
|---|---|---|---|
| T-0 (Dec 31, morning US) | r/androidapps | **A** (link post to `apk-latest`) | Lead post — dev-friendly sub, disclosure in title. Best install signal. |
| T-0 evening or T+1 | r/privacy | **B** (text post, link in comments) | Technical credibility; be ready for hostile architecture Qs (reply kit). |
| T+1 | r/OneBag or r/capsulewardrobe | short variant of A (packing framing) | Small high-intent subs; engage in comments. |
| T+2 | r/malefashionadvice / r/femalefashionadvice | **C** (story-first, only if allowed thread / modmail OK) | Strict promo rules — skip if link banned; use weekly thread. |
| T+2..T+3 | r/minimalism / r/declutter / r/Frugal | story-first variant (no link unless allowed) | Ask mods first where required; no competitor numbers without sourcing. |

**Rules before every post:** read sub sidebar/wiki + modmail where required; disclose "I built this" in title/body; no vote manipulation; no same-hour cross-posting; no affiliate links; no fake accounts; post from Anay's real account; if a sub bans self-promo → designated weekly thread or skip.

**Recommended lead draft: A** (r/androidapps) — it has the founder story + concrete product + honest rough edges in one post; B is the follow-up for technical/privacy credibility; C only where story-first is allowed.

**Reply kit additions (beyond §3):**
- "Do I have to photograph my whole wardrobe?" → "No — start with 5–10 pieces; the engine only recommends from what's in there. Add more when you want more combinations."
- "Is it really free? What's the catch?" → "No catch — no account, no subscription, no item cap, no ads, no affiliate links. It's a beta; the only ask is honest feedback."
- "Does it need internet?" → "Tagging + outfit picks run on-device and work offline; weather needs a city lookup (Open-Meteo)."
- "What about laundry / weather?" → "Mark pieces in the wash and they drop out of picks; picks respect today's weather + occasion."
- "AI?" → "No LLM chat — on-device vision models (cutout + tagger) plus a deterministic rules engine. It shows its work."

### 8.3 Launch-day timeline (T-0 = Dec 31)

| When | Action | Owner |
|---|---|---|
| T-24h | Final gate pass: Vesper copy gate re-confirm on §8 (final copy; §3 drafts superseded); confirm live `apk-latest` digest vs `docs/PUBLISHED.md`; confirm release link + QR work on a phone | Anay / lead |
| T-0 AM | Post r/androidapps (draft A); send friends-first message to remaining testers; monitor | Anay |
| T-0 +2..6h | Answer comments (reply kit); log installs (release asset downloads), crashes, feedback themes | Anay / lead |
| T+1 | Post r/privacy (draft B); check first-post metrics (upvote ratio ≥85% = healthy) | Anay |
| T+1..T+2 | One small-intent sub (OneBag/capsulewardrobe); triage P0 bugs from feedback → fix → `publish.yml` if needed | Anay / team |
| T+2..T+3 | Story-first sub(s) if allowed; aggregate top-5 requested features | Anay / lead |
| T+48h | Checkpoint vs §6 success criteria; decide Play listing timing (open item §7) | Anay |

**What to monitor (launch window):**
- GitHub release `apk-latest` asset download count (install proxy).
- Per-post: views, upvote ratio, comments, mod actions.
- In-app Sentry crash reports + tester feedback messages.
- Activation proxy: "I tagged 5 pieces / opened why-panel" replies (no server analytics; local Diagnostics counters only).
- P0 bug threshold: crash on the 3-minute script, cutout total failure, can't save item → fix + republish before posting further.

### 8.4 Verified-metrics whitelist (no-overclaim guardrail)

Only cite these, and re-verify at posting time:
- Live build: `docs/PUBLISHED.md` (run id + head + apk sha256) — never quote a stale run id.
- Outfits: **1,050+ fresh outfits + 247-row mega-pack** (README line; mega is 247 rows post-wave-12 regen — T-361; see `docs/ORACLE_PACKS/`).
- Tests: **engine 607 / worker 53 green** (CI run `53303213120` @ `7a2caa2f`, 2027-01-02; same counts as 2026-12-26) — counts grow; re-check CI before quoting.
- Vision: pair-head AUC **0.8825** (real street pairs) / **0.9745** (DeepFashion2) per `ml/artifacts/pair_head_union_eval.json` — quote with the source name, never "0.97 on DF2" alone.
- Occasion coverage: **33/33 in the matrix, 32/33 as distinct rows in the 247-row regen** (errands 18° rain dedupes into casual-friday 18° rain row 97).
- **Do not claim:** "100% accurate tagging", "AI stylist", "no data collected", "no cloud" (Sentry default-on crash reports, Open-Meteo city lookup, and anonymous sync on by default — incl. mask-edit grids when you adjust a cutout — exist; say "no account, no photo upload, no ads/tracking; Sentry optional off in Settings"), "works on iPhone", "on Play Store" (until it is).
