# StyleMe.ai

**Your pocket stylist. Photograph your clothes once. Get the perfect outfit every morning.**

**Try it now → [Download the Android APK](https://github.com/anaypurohit0907/StyleMe.ai/releases/tag/apk-latest)** *(2-minute install, no account, photos never leave your phone)*

[![Android APK](https://github.com/anaypurohit0907/StyleMe.ai/actions/workflows/android.yml/badge.svg)](https://github.com/anaypurohit0907/StyleMe.ai/actions/workflows/android.yml)

## What it does

You take photos of your clothes. The app tags every piece — category, color, fabric, style, formality — entirely **on your phone**. Then every morning, it tells you what to wear for today's weather, your occasion, and your personal style. It learns what you pick, never suggests something in the wash, and explains why each outfit works.

**No trends. No influencers. No "outfit of the day" recycled from Instagram. Just your clothes, your weather, your style — from first principles.**

## How it works

![Today](https://github.com/anaypurohit0907/StyleMe.ai/releases/download/apk-latest/screenshot-today.png)

### 1. Photograph your wardrobe
Point your camera at a piece of clothing on your bed or floor. The app cuts it out, reads its garment type, colors, fabric, formality, and style — all without anything leaving your phone. You confirm the tags before anything saves, and the tag editor has a searchable vocabulary of dozens of garment names (subtype v2 is expanding the automatic classifier now).

![Capture](https://github.com/anaypurohit0907/StyleMe.ai/releases/download/apk-latest/screenshot-capture.png)

### 2. Get your outfit
Open the Today tab. The engine considers color harmony, temperature appropriateness, occasion formality, silhouette proportion, fabric compatibility, your rotation history, and what you've picked before — then shows you complete outfits with the reasoning behind each one.

### 3. It learns you
Pick the outfit you like. The engine adjusts. Pick "none of these" and it explores further. After a week, it knows your style. After a month, two users with identical wardrobes get completely different recommendations — because the engine provably never converges two people to the same taste.

![Wardrobe](https://github.com/anaypurohit0907/StyleMe.ai/releases/download/apk-latest/screenshot-wardrobe.png)

### 4. It tells you what's missing
"Your wardrobe is ready for the office — but you're missing a second bottom in a warm tone that can dress up. That one piece unlocks 6 new combinations."

## What makes it different

| Every other fashion app | StyleMe |
|---|---|
| Scrapes trends from social media | Works from **your actual clothes** |
| Shows "as seen on influencers" outfits | Explains **why** this outfit works for **you** |
| Needs your photos in the cloud | **Photos never leave your phone** |
| Sells you clothes via affiliate links | Tells you **what to add** to unlock more outfits (no shopping links) |
| Same recommendations for everyone | **1,000-user property test** proves two users never converge |
| Opaque algorithm | Every outfit shows its reasoning — "navy + cream is a quiet monochrome anchor; the formality sits right for office" |

## The technology

- **Perception signals** per garment: category, subtype, full-spectrum color, fabric/texture, formality, style register, silhouette profile, coverage/length, denim wash, accessory statement mass, pattern, fit, season, and material
- **Learned pair coherence**: a pure-TS head trained on 100,000+ labeled garment crops and tens of thousands of co-worn outfit pairs scores "do these two things go together?" (held-out AUC 0.88 on real street pairs, 0.97 on DeepFashion2)
- **Human taste oracle**: founder-rated outfit packs (100+ outfits across four batches) are permanent regression tests that every code change must pass
- **On-device everything**: 5 ONNX vision models + pure-TS scoring heads run on your phone. No server needed for recommendations. Works offline.
- **Zero crash record so far**: Sentry crash reporting is enabled; no crashes recorded in tester sessions

## Privacy

- Photos stay on your phone. Always.
- No account required. No email, no sign-up, no cloud.
- Crash reports carry stack traces only — no photos, no personal data, no analytics.
- Optional sync (when enabled) stores garment attributes + embeddings, never photos.
- You can export and delete your entire wardrobe at any time.

## Try it

**[Download the APK](https://github.com/anaypurohit0907/StyleMe.ai/releases/tag/apk-latest)** → allow "install unknown apps" → install → photograph 3 pieces → get your first outfit.

Works entirely offline. No account. No cloud. No strings.

---

*Built by a swarm of AI agents coordinated through markdown files. The recommendation engine has a full test suite, including a 1,000-user simulation proving no two users ever get the same style.*
