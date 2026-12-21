# StyleMe — apk-latest release page body (T-158)

Tester-facing copy for the `apk-latest` GitHub release. Applied live via
`gh release edit apk-latest --notes-file`. **Correction (was wrong in the
first draft): `publish.yml` does NOT overwrite the body on publish — its
`gh release view || gh release create` only writes a body when creating a
release that doesn't exist yet, so this page persists across publishes.**
Copy: **Vesper taste gate APPROVED** (2026-12-19 08:58 UTC); release body restored after publish recreated the release 2026-12-21.
Screenshots from the Dec-9 device-pass set (`/home/anay/window/`) — they
**predate the T-110/T-114/T-121 UI wave** (Today least-bad line, /gap
unlock card, all-in-wash copy); core layouts unchanged, re-shoot queued
on the next phone window.

---

**Your wardrobe, styled by an app that never reads trends.**

Photograph your clothes once. StyleMe tags every piece on your phone, keeps the photos on your phone, and picks the day's outfit for the weather, the occasion, and what's in the wash. It learns from what you actually wear.

![Today's picks](screenshot-today.png)
![Your wardrobe](screenshot-wardrobe.png)
![Photograph a piece](screenshot-capture.png)

## How to install (Android, ~2 minutes)

1. Download **`app-release.apk`** from the Assets below.
2. Tap the download — Android will ask to allow installs from this source once (Settings → allow from this app). Side-load only; not on the Play Store.
3. Open StyleMe, photograph your first pieces — today's outfits appear. Add more over time; the picks get better as it learns your wardrobe.

**Updating:** just install the new APK over the old one — same signing key, your wardrobe, photos, and learned taste stay.

## What works

- Outfit picks that respect weather, occasion, laundry state, and rotation (nothing back-to-back)
- On-device tagging — slot, colors, fabric, pattern; photos never leave the phone
- Style DNA shows what it learned from your picks; backup/restore to a file you own
- Works fully offline; recommendations never touch a server

## What's rough (honest beta)

- Patterned or multi-color pieces sometimes mis-tag — correct the tag once and it sticks
- Android only for now; the photos stay on-device by design, so there is no web version
- Fresh small wardrobes get one strong pick per day, more options as the wardrobe grows

SHA256: see the release assets — install over a previous build to keep your data.
