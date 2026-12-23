# Competitor analysis — closet & outfit apps (T-253)

Date: 2026-12-23 · Author: Onyx (T-253 takeover; Indigo/Sable idle) · Status: internal working doc for Dec 31 positioning + marketing.

Scope: the five apps that dominate "digital closet / outfit planner" search and App Store results in 2026 — **Whering, Acloset, Stylebook, Cladwell, Indyx** — plus **Save Your Wardrobe** as the sustainability-positioned runner-up. Claims are from public listings/reviews as of Dec 2026 (sources at bottom); prices/features change often — re-verify before any public comparison claim.

## At a glance

| App | Model / price | Core strength | AI / recommendation | Privacy & data stance | Weak spot we can attack |
|---|---|---|---|---|---|
| **Whering** (UK) | Free core; optional IAP credits from ~£1.99 / $0.99 for Enhance, Virtual Try-On, gallery scanning | Beautiful social wardrobe: style friends' wardrobes, moodboards, wishlists, cost-per-wear stats | Mostly outfit *planning* + AI extras (try-on, enhance); not first-principles daily picks | App Store lists **identifiers used to track you**; cloud account/social graph | Tracking + social graph; background removal "slow and frequently mis-tags" (review); AI extras are paid credits |
| **Acloset** (KR) | Free up to **100 items** (ad-supported); Basic ~$3.99/mo, Premium ~$9.99/mo ($59.99/yr), Expert ~$24.99/mo | 8M users; AI outfit suggestions + **AI stylist chat**; social community | Cloud AI: daily outfits from weather + schedule; chat stylist | Ads on free tier; App Store label lists data used to track you | Paywall at 100 items; ads; cloud dependency; chat-stylist gimmick over transparent reasoning |
| **Stylebook** (US, iOS/iPad only) | **One-time $4.99** (Stylebook Men $4.99); no subscription | Deep closet tooling: background removal, outfit collages, packing lists, stats, wear tracking | No daily AI picker — user plans outfits manually | **Best-in-class**: data private on-device + iCloud; "we can't see or access your closet data, don't sell info" | iOS-only; manual styling (no daily "what do I wear" engine); dated UX |
| **Cladwell** (US) | Free tier; web **$9.99/mo or $79.99/yr**; in-app offers vary | Capsule wardrobe coaching (~33 pieces), 15k cataloged items, paste product link, color analysis (season/palette), streaks | AI stylist chat + daily outfits; "See it on me" | Account-based cloud; marketing/analytics per privacy label (review) | Subscription cost; capsule dogma; catalog-first (encourages adding/buying); cloud account |
| **Indyx** (US) | Free core; **Insider $12.99/mo or $74.99/yr** + paid add-ons | **Human stylists** + done-for-you cataloging; cost-per-wear, material composition, annual spend (paid); share closet | Human styling + assisted cataloging; not a rules engine | Cloud account (social/sharing features) | Pricey ($75–150/yr); human service doesn't scale; cost analytics behind paywall |
| **Save Your Wardrobe** (UK) | Free | Sustainability focus: local repair/alteration services, clean planner UI | Basic outfit planning; not AI-first | Account-based | Thin recommendation; sustainability niche |

## What none of them do (StyleMe's open lane)

1. **First-principles outfit engine that explains itself.** None of the five ships a transparent "why this outfit" panel with hard rules (color harmony, formality, weather×fabric, occasion, laundry, rotation) — they either do manual planning (Stylebook), cloud chat-stylist (Acloset/Cladwell), or human styling (Indyx). StyleMe's why-panel + honest "no clean outfit — least-bad, here's why" is a category difference, not a feature gap.
2. **Photos never leave the phone + no account.** Only Stylebook matches the on-device/iCloud privacy stance — and it's iOS-only with no daily picker. Every AI-first competitor is account-based cloud with tracking identifiers/ads. StyleMe: **on-device ONNX tagging + on-device engine, works fully offline, no account, no ads, no tracking (optional crash reports default-on, reversible in Settings, PII off + masked replays — disclose in public copy)** — this is the strongest positioning wedge for the Dec 31 Reddit wave (r/OneBag, r/minimalism, r/declutter, r/femalefashionadvice, r/malefashionadvice, r/privacy, r/androidapps).
3. **Free with no item cap / no subscription.** Acloset caps free at 100 items and runs ads; Cladwell/Indyx are $75–150/yr; Whering gates AI extras behind credits. StyleMe is a free beta with no paywall or paid tier (side-load APK; worker/D1 + Open-Meteo run on free tiers).
4. **Android-first with real on-device vision.** Stylebook is iOS-only; Acloset/Whering/Indyx are cross-platform but cloud-AI. A free, offline, Android-native closet app with on-device cutout + tagging is genuinely rare.

## Honest gaps (where competitors are ahead)

- **Social / inspiration**: Whering and Acloset have community, friend wardrobes, moodboards. StyleMe is single-user (by privacy design) — don't compete on social; own "private, no feed, no trends" instead.
- **Catalog/product import**: Cladwell (15k items, paste link), Acloset (online orders/Chrome extension) make onboarding easier than photographing every piece. StyleMe's answer is "photograph once, 3-min setup" — keep onboarding friction low and say it plainly.
- **Human styling**: Indyx sells real stylists; StyleMe's honest counter is "an engine that never upsells you clothes."
- **Wear analytics**: Whering/Indyx/Cladwell surface cost-per-wear/spend. StyleMe's DNA shows learned taste + rotation; cost-per-wear could be a later free differentiator (no paywall).
- **Platform**: Android only for now (honest beta line) — iOS waitlist/interest is a marketing signal to collect.

## Positioning bullets (for T-254 marketing plan)

- **"Your wardrobe, styled by an app that never reads trends."** (existing release-page line — keep)
- **"No account. No cloud. No ads. Photos stay on your phone."**
- **"It tells you *why* — and admits when nothing is clean."**
- **"Free, no item limit, no subscription — a rules engine, not a shop."**
- **"Android, offline, side-load beta — built by one person, not a catalog company."** (only if Anay is comfortable with that framing)

## Opportunities / what to copy or avoid

- **Copy (mechanics, not code/design):** Stylebook's honest one-time-pricing trust signal → StyleMe "free, no paywall"; Indyx/Whering cost-per-wear as a simple local stat; Cladwell's capsule framing for marketing language ("make more of the clothes you own").
- **Avoid:** chat-stylist upsell, catalog-first "buy more" loops, social graphs/tracking, ad-supported free tiers, cloud photo upload, subscription walls.
- **Watch:** Acloset/Whering AI try-on is their paid hook — if users ask, answer with privacy-first "your photos never leave the phone"; don't chase try-on before Dec 31.

## Sources (accessed 2026-12-23)

- Whering: herfound.com/apps/whering · apps.apple.com/app/whering-your-digital-wardrobe/id1519461680 · nouva.app/blog/whering-vs-alta-comparison · smartli.app/articles/best-wardrobe-app
- Acloset: acloset.app · acloset.app/announcements/subscription-plans-overview-eb9fc8 · play.google.com/store/apps/details?id=com.looko.acloset · getwardrobe.com/compare/acloset · wardrowbe.com/blog/wardrowbe-vs-acloset
- Stylebook: stylebookapp.com/faq.html · ai-explorer.io/en/tools/stylebook · styleaa.com/blog/best-wardrobe-apps
- Cladwell: cladwell.com/app · apps.apple.com/app/cladwell/id1140550878 · puttogether.world/guides/digital-closet/closet-app-prices-and-free-tiers-2026 · ai-explorer.io/en/tools/cladwell
- Indyx: myindyx.com/blog/the-best-wardrobe-apps · apps.apple.com/app/indyx-wardrobe-outfit-app/id1599179405 · nytimes.com/wirecutter/reviews/indyx-digital-wardrobe-app-review · tonee.app/compare/best-wardrobe-apps-2026.html
- Save Your Wardrobe: myindyx.com/versus/indyx-vs-save-your-wardrobe · gorgeautiful.com/best-closet-organizer-apps-iphone-android-2026
