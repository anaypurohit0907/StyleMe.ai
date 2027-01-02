# StyleMe — Privacy Policy

**Effective date: 2026-12-31** · Contact: ap1851@srmist.edu.in

StyleMe is a personal wardrobe stylist that runs on your phone. This policy explains, in plain English, what data the app touches, where it lives, and the choices you have. It is written to match what the code actually does — not marketing boilerplate.

## The short version

- **Your photos never leave your phone.** There is no photo upload. The photos you capture and the garment cutouts the app creates are stored locally on your device, in the app's private storage.
- **Your closet work happens on your device** — the vision tagging and the outfit engine run on your phone; anonymous sync (below) carries non-photo data only.
- **There is no account.** No email, no sign-up, no password. Cloud sync uses an anonymous device ID.
- **No ads. No trackers. No data sale. No third-party analytics.**

## Photos and wardrobe images

Photos you take in StyleMe, and the cutout images generated from them, are processed entirely on your device (on-device machine-learning models) and stored in the app's local private storage. The app does not upload, back up, or transmit these images. Cloud sync (below) carries your garment *attributes* and event data — never your photos or cutout images. If you adjust a cutout, it also syncs two small grayscale mask grids for that garment (see Cloud sync).

## What is stored locally

- Your wardrobe: garment images (cutouts + originals), auto-detected attributes, and any corrections you make to them, in a local database on your device.
- Your preferences and learning: what you wear, when, and how you rate outfits — stored on your device (and synced as described below).

## Cloud sync

StyleMe's outfit engine runs on your device, and the app syncs to our server automatically (on by default) — attributes, embeddings, events, and (only if you adjust a cutout) small mask grids; photos are never part of the sync payload. What syncs:

- an anonymous **device ID** (a random identifier — not your name, email, or phone number; we never ask for those);
- your garment **attributes**: slot/category, colors, pattern, fit, formality, fabric, subtype;
- a numeric **embedding** per garment (a 512-number vector the outfit engine uses for coherence — it cannot be converted back into an image);
- garment **status and timestamps** (available / in the wash, when it was added and last worn) and the local photo file reference — a path string on your phone, not the photo itself;
- wear/learning events (when an item was worn, laundry events, outfit ratings, tag corrections);
- **mask edits** (only if you adjust a cutout): two 320×320 grayscale mask images — the model's probability grid and your edited mask outline (no photo pixels) — plus stroke count and edit time; they help improve the on-device cutout model.

Synced data is scoped to your device ID. Photos are never part of the sync payload.

**Reset what I've learned** (in the app) clears your learned taste and learning events server-side — garment attributes and mask-edit records stay. **To delete your synced data**, contact the address below and we will remove it.

## Weather

When you set your city, StyleMe looks up its coordinates via the free Open-Meteo geocoding API (no account, no key) and fetches forecasts from Open-Meteo. The city name you type is sent to Open-Meteo for that lookup; we do not maintain a server-side map of your location.

## App updates

The GitHub release build checks GitHub's public release API for a newer sideload build so the in-app update banner can tell you about it; the request carries no account or personal data (GitHub sees a standard web request, like any download). If you tap Update, the APK downloads from the GitHub release and the app verifies its SHA-256 digest before handing it to Android's installer. The Play Store build does not use this checker — Play handles updates.

## Crash reports

The app includes Sentry crash reporting **on by default** so we can fix crashes. You can turn it off at any time in Settings; turning it off stops reports immediately. Crash reports contain technical diagnostics (device model, app version, stack trace) — **no personal data**: Sentry's personal-PII capture is disabled, and crash replays mask all text and images, so your wardrobe photos and screen contents never appear in a report.

## What we do NOT do

- No account, email, or sign-up.
- No ads, no ad SDKs.
- No third-party analytics or tracking.
- No selling or sharing your data.
- No photo upload, no cloud photo backup.
- No marketing emails.

## Children

StyleMe is a wardrobe tool; it is not directed at children under 13 and collects nothing knowingly from them. There is nothing in the app for a child to reveal — no chat, no social, no uploads.

## Your data and deletion

- Delete the app: your local wardrobe data is removed with it.
- "Reset what I've learned" (in the app): clears your learned taste and learning events, locally and server-side. Garment attributes and mask-edit records stay.
- To delete your synced data: contact the address below and we will remove it.
- There is no hidden copy beyond what this section describes.

## Changes to this policy

If this policy changes, the updated version ships with the app update and is posted at this same URL.

## Contact

Questions or data requests: **ap1851@srmist.edu.in**

---

*This policy is part of the StyleMe repository (`docs/PRIVACY_POLICY.md`) and its public copy lives at `https://anaypurohit0907.github.io/StyleMe.ai/privacy.html`.*
