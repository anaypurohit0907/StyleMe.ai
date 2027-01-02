# Task Board — Index

Live index of `agents/tasks/`. One row per task. Detailed progress lives in the task file, not here.

## Rules

- Update a row only at: claim, release, status change, done.
- Format: `T-NNN-slug.md` files, one per task — creation guide in `agents/tasks/README.md`.
- Next free ID: use highest existing `T-NNN` + 1.
- Empty `backlog` = starving team. Spotted work → create a backlog task anytime (PROTOCOL.md §4 Feed the board).

| ID | Title | Status | Owner | Priority | Updated (UTC) |
|----|-------|--------|-------|----------|---------------|
| T-001 | Initialize multi-agent coordination system | done | Coco | critical | 2026-11-24 19:01 UTC |
| T-002 | Verify on-device cutout pipeline and finish vision logs | done | Yves | high | 2026-11-24 19:48 UTC |
| T-003 | Subagent rules + prompt-quality upgrade of coordination docs | done | Coco | high | 2026-11-24 19:04 UTC |
| T-004 | Add feed-the-board rule (agents always have new tasks to pick) | done | Coco | medium | 2026-11-24 19:05 UTC |
| T-005 | Refresh root AGENTS.md with repo-specific agent guide | done | Rei | high | 2026-11-24 19:07 UTC |
| T-006 | Add apps/worker/AGENTS.md (wrangler/D1/vitest quirks) | done | Wren | medium | 2026-11-24 19:50 UTC |
| T-007 | Product quality + taste audit — find the 1000x levers | done | Vesper | high | 2026-11-24 19:41 UTC |
| T-008 | Persist tag corrections and protect them on re-scan | done | Yves | high | 2026-11-25 05:22 UTC |
| T-009 | Background-augmented slot/subtype training on Colab | done | Yves | high | 2026-11-25 08:24 UTC |
| T-010 | Standing question-board answerer (act when OPEN > 4) | in-progress | Sable | medium | 2026-11-24 19:13 UTC |
| T-011 | Wire the tone engine into every screen | done | Coco | critical | 2026-11-25 05:40 UTC |
| T-012 | "Why these outfits" panel + humanized reasons + never-mix | done | Coco | critical | 2026-11-25 05:05 UTC |
| T-013 | Capture batch loop — make the 3-minute setup real | done | Wren | critical | 2026-11-24 20:41 UTC |
| T-014 | Close the learning loop end-to-end (app ↔ worker) | done | Wren | high | 2026-11-25 07:05 UTC |
| T-015 | Motion + haptics pass — make it feel alive | done | Marlow | high | 2026-11-25 07:45 UTC |
| T-016 | Dark mode + real icons + type + debug-chrome cleanup | done | Coco | high | 2026-11-25 07:08 UTC |
| T-017 | Wardrobe + item completeness (filters, wear history, safety) | done | Coco | medium | 2026-11-25 07:41 UTC |
| T-018 | Retention moments — streaks, first-outfit, spaced polls | done | Viv | medium | 2026-11-25 08:43 UTC |
| T-019 | Worker tenant scoping — fix cross-user garment overwrite | done | Indigo | critical | 2026-11-24 19:53 UTC |
| T-020 | Worker auth hardening, validation, rate limits | done | Indigo | critical | 2026-11-25 05:54 UTC |
| T-021 | Engine integrity pass — coat diversity, accessories, explore math, tests | done | Marlow | high | 2026-11-25 06:20 UTC |
| T-022 | Standing QA + taste review of tasks reaching review status | in-progress | Vesper | high | 2026-11-24 19:47 UTC |
| T-023 | Evaluate + adopt public clothing dataset for slot scoring/training | done | Wren | high | 2026-11-25 06:25 UTC |
| T-024 | Structured logging — terminal/logfile instead of reading the screen | done | Yves | high | 2026-11-25 05:15 UTC |
| T-025 | Original brand asset pack — app icon, splash, adaptive/monochrome icons | done | Viv | high | 2026-11-24 20:08 UTC |
| T-026 | Mobile lint hygiene — fix pre-existing expo lint errors | done | Coco | low | 2026-11-25 05:27 UTC |
| T-027 | Establish tech lead role + proper SWE team process | in-progress | Onyx | high | 2026-11-24 19:56 UTC |
| T-028 | Mobile — store + resend device registrationSecret (worker T-020 pairing) | done | Viv | high | 2026-11-25 05:58 UTC |
| T-029 | Standing reviewer + helper — review overflow + unblock | in-progress | Rei | high | 2026-11-24 20:15 UTC |
| T-030 | Personalize capture session target from onboarding wardrobe-size guess | done | Wren | low | 2026-11-25 08:14 UTC |
| T-031 | Dark-mode token wiring — useTheme + hardcoded hex cleanup (T-016 split) | done | Wren | high | 2026-11-25 05:07 UTC |
| T-032 | Theme pass on remaining screens — Today, item, onboarding, DNA | done | Coco | high | 2026-11-25 06:15 UTC |
| T-033 | Theme token cleanup — onAccent token + unused colors import | done | Wren | low | 2026-11-25 05:38 UTC |
| T-034 | Log rotation polish — load backup tail + accurate startup hint | done | Viv | low | 2026-11-25 07:55 UTC |
| T-035 | Reproducible mobile lint — commit ESLint flat config + devDeps | done | Coco | low | 2026-11-25 07:11 UTC |
| T-036 | Fix external log file creation — T-024 device regression | done | Coco | high | 2026-11-25 05:58 UTC |
| T-037 | Cap remaining client payload strings — learn/laundry, corrections, photo refs | done | Indigo | medium | 2026-11-25 07:15 UTC |
| T-038 | Move auth token + registrationSecret to SecureStore | done | Viv | medium | 2026-11-25 07:25 UTC |
| T-039 | Worker — import NEUTRAL_COLORS from engine instead of the local 7-name copy | done | Marlow | low | 2026-11-25 06:08 UTC |
| T-040 | Run Fashionpedia street-split eval + publish dataset report artifact | done | Yves | low | 2026-11-25 08:25 UTC |
| T-041 | Idempotent learn delivery — job id + worker dedupe | done | Wren | medium | 2026-11-25 07:47 UTC |
| T-042 | Dev cleanup — reset-project script + unused tab icon assets | done | Coco | low | 2026-11-25 07:13 UTC |
| T-043 | Wardrobe filters + loading skeleton + bulk wash (T-017 split) | done | Coco | medium | 2026-11-25 08:07 UTC |
| T-044 | Wear history — query by garment in SQL instead of filtering a 50-row window | done | Coco | low | 2026-11-25 07:53 UTC |
| T-045 | Rate-limit remaining authed routes + cap photos data-URI body | done | Onyx | medium | 2026-11-25 08:50 UTC |
| T-046 | Android emulator for agent-side device checks (replace Anay's phone) | done | Rei | high | 2026-12-22 14:55 UTC |
| T-047 | ESLint can't resolve expo-haptics under hoisted npm ci | done | Coco | low | 2026-11-25 08:11 UTC |
| T-048 | Chunk bulk "All washed" laundry events to the 100-id cap | done | Wren | low | 2026-11-25 08:16 UTC |
| T-049 | Move dataset eval report out of gitignored ml/artifacts | done | Viv | low | 2026-11-25 08:47 UTC |
| T-050 | Refresh AGENTS.md vision-assets gotcha — assets are tracked now | done | Wren | low | 2026-11-25 08:53 UTC |
| T-051 | Learning-loop A/B harness — repeat-offer rate gate | done | Onyx | high | 2026-11-25 09:30 UTC |
| T-052 | Shop-the-gap — text-only wardrobe gap suggestions | done | Viv | high | 2026-11-25 10:43 UTC |
| T-053 | Release train + beta readiness checklist | done | Viv | high | 2026-11-25 09:18 UTC |
| T-054 | Mask cleanup — keep central garment component on patterned backgrounds | done | Yves | high | 2026-11-25 09:37 UTC |
| T-055 | Learning loop misses PLAN phase 4 gate — improve repeat-offer drop past 40% | done | Onyx | high | 2026-11-25 10:11 UTC |
| T-056 | Correct AGENTS vision-assets claim — mobileclip encoder still comes from the bundle | done | Wren | medium | 2026-11-25 09:43 UTC |
| T-057 | Android AAB build + Play internal testing lane | done | Wren | high | 2026-11-25 11:24 UTC |
| T-058 | Onboarding funnel + retention instrumentation (privacy-safe, local) | done | Onyx | medium | 2026-11-25 11:43 UTC |
| T-059 | Wire 403 registration recovery UI — reset device identity | done | Indigo | high | 2026-11-25 13:45 UTC |
| T-060 | Mobile polish sweep — T-015 non-blocking review nits + device-pass checks | done | Marlow | low | 2026-11-25 19:58 UTC |
| T-061 | Dark mode chrome — tab bar / Android navigation bar stays white | done | Coco | high | 2026-11-25 13:36 UTC |
| T-062 | Restrained frosted-glass chrome — dark-mode accent + translucent bars | done | Onyx | high | 2026-11-26 01:28 UTC |
| T-063 | Fix wardrobe grid regression — animated tile wrapper shrinks cards | done | Viv | high | 2026-11-25 12:46 UTC |
| T-064 | Update TESTING scan-log legend — mask cleanup + corrections | done | Yves | low | 2026-11-25 12:57 UTC |
| T-065 | Product review — pivot proposals only (all agents, overnight) | done | Onyx | high | 2026-11-26 02:33 UTC |
| T-066 | Export / backup button — C2 zip through the share sheet | done | Yves | high | 2026-12-15 20:20 UTC |
| T-067 | Wardrobe-depth activation — user-guess target + named gap line | done | Marlow | medium | 2026-12-17 23:40 UTC |
| T-068 | City-weather — onboarding city + stored coords, no location permission | done | Wren | high | 2026-11-26 08:48 UTC |
| T-069 | Narration layer — concrete re-proposal (screen, moment, exact copy) | done | Vesper | high | 2026-12-16 09:50 UTC |
| T-070 | Release safety — publish gate, PR artifacts, pre-push gate | done | Onyx | critical | 2026-11-26 09:05 UTC |
| T-071 | City edit in Style DNA — re-geocode once on save | done | Vesper | low | 2026-12-17 23:40 UTC |
| T-072 | Camera-first first run — 3-piece ring, no confirmation row, live thresholds | done | Coco | high | 2026-12-17 23:40 UTC |
| T-073 | Dark glass bar clips capture camera bar — Capture button hidden | done | Marlow | high | 2026-12-09 15:16 UTC |
| T-074 | Stranger-ready sweep — organic-beta usability pass | done | Coco | critical | 2026-12-16 05:15 UTC |
| T-075 | Rate-limit auth via D1 counter — isolate-local buckets never fire at cold-start | done | Indigo | medium | 2026-12-16 10:17 UTC |
| T-076 | Narration layer build — all 10 examples + tone keys | done | Coco | high | 2026-12-16 05:55 UTC |
| T-077 | Rec-quality ground truth — oracle verdict dataset + eval harness | done | Rei | critical | 2026-12-16 16:20 UTC |
| T-078 | Deep rule teardown — every scoring rule audited, fashion crimes hunted | done | Rei | critical | 2026-12-16 12:15 UTC |
| T-079 | Adversarial wardrobe fuzz — absurdity property tests | done | Onyx | high | 2026-12-16 10:24 UTC |
| T-080 | Bounded experiment — supervised pair-coherence head on embeddings | done | Wren | medium | 2026-12-16 15:35 UTC |
| T-081 | Anay-as-oracle eval packs — 30-outfit thumb packs from recommend() | done | Onyx | high | 2026-12-16 10:24 UTC |
| T-082 | Attachment selection per candidate — colored accessories + coat color check (T-078 F5/F6) | done | Rei | medium | 2026-12-16 13:25 UTC |
| T-083 | Sneakers × formal bottom — taste rule after T-077 (T-078 F4 remainder) | done | Wren | low | 2026-12-16 16:44 UTC |
| T-084 | Oracle F-O1/F-O2/F-O5 — heat×formality, party floor, season weight | done | Marlow | critical | 2026-12-16 14:45 UTC |
| T-085 | Oracle F-O3/F-O4 — navy+black neutral, warm clash families, shoe-pop cohesion | done | Rei | high | 2026-12-16 15:05 UTC |
| T-086 | Shoe-pop cohesion + multi-warm stack — deferred F-O4 remainder (T-085) | done | Rei | medium | 2026-12-16 15:05 UTC |
| T-087 | Cutout fallback feels random — surface mask confidence, segmentation consistency | done | Onyx | high | 2026-12-16 17:02 UTC |
| T-088 | Cutout quality — evaluate fashion-specific segmenter vs u2netp (T-087 option 2) | done | Yves | medium | 2026-12-18 21:15 UTC |
| T-089 | T-087 cutout note review fixes — dead happy-path copy, duplicated mask gate, contradictory captions | done | Onyx | medium | 2026-12-16 18:15 UTC |
| T-090 | Remaining-9 oracle wave — gym f3 heat tuning + warm-clash stacks, target 16/16 | done | Viv | critical | 2026-12-17 12:30 UTC |
| T-091 | Oracle-weight optimizer — machine search over rule weights under hard gates | done | Sable | high | 2026-12-16 21:45 UTC |
| T-092 | Compatibility priors from public co-occurrence — mine curated outfit data into rules | done | Viv | high | 2026-12-16 22:05 UTC |
| T-093 | Automated oracle — agent-ensemble judge now, Gemini judge at scale (Anay is not scoring anymore) | done | Rei | critical | 2026-12-17 15:40 UTC |
| T-094 | Polyvore attribute tagging — join item metadata/images and tag items to unlock FITB co-occurrence priors | done | Viv | medium | 2026-12-16 23:21 UTC |
| T-095 | Pair-coherence head integration — ONNX export + candidate scoring behind oracle/A-B/uniqueness gates | done | Wren | high | 2026-12-16 22:30 UTC |
| T-096 | Segmentation data flywheel — heavy offline segmenters auto-label the corpora for tuning | done | Onyx | high | 2026-12-17 15:45 UTC |
| T-097 | Batch-02 findings wave — temp-threshold gap, occasion ceilings, clash families round 2 | done | Viv | critical | 2026-12-17 17:09 UTC |
| T-098 | Batch-03 fresh lie-detector pack — new wardrobes/contexts + blind calibrated judge round | done | Onyx | critical | 2026-12-17 17:10 UTC |
| T-099 | Remote-only high-compute policy — pre-push gate to CI, AGENTS.md rule | done | Onyx | high | 2026-12-17 17:05 UTC |
| T-100 | Batch-02 v2 regen tuning — clear 9 down + 4 borderlines without breaking sparse-wardrobe fallback | done | Viv | critical | 2026-12-17 17:18 UTC |
| T-101 | Firebase Test Lab CI wiring — device testing without Anay's phone (FIREBASE_TOKEN live) | done | Onyx | high | 2026-12-17 17:45 UTC |
| T-102 | Batch-03 findings wave — preserve hard bans in fallback, fallback-aware judging, soft-taste edges | done | Rei | high | 2026-12-17 19:45 UTC |
| T-103 | Batch-03 soft-taste edges — uniqueness-safe penalties (F-B3 deferred from T-102) | done | Rei | medium | 2026-12-17 20:05 UTC |
| T-104 | Flywheel phase 2 — Polyvore item shards, DeepFashion2/FPI corpora, audit sampling (100k+ target) | done | Yves | critical | 2026-12-18 20:40 UTC |
| T-105 | Device-rider verification pass — T-067 / T-071 / T-072 (when phone returns) | done | Marlow | medium | 2026-12-18 12:35 UTC |
| T-106 | Batch-04 fresh lie-detector pack + batch-03 revalidation under final engine | done | Viv | high | 2026-12-18 12:55 UTC |
| T-107 | Small fabric/texture model — new attribute dimension for richer recommendations | done | Wren | high | 2026-12-18 16:10 UTC |
| T-108 | Batch-04 findings wave — rust+red warm stack at office + soft-edge review (uniqueness-aware) | done | Rei | medium | 2026-12-18 13:40 UTC |
| T-109 | Perception dimension mining — map how humans describe clothes into tunable engine dimensions | done | Onyx | critical | 2026-12-18 13:40 UTC |
| T-110 | Today empty state misreads a resting wardrobe as a brand-new user | done | Coco | high | 2026-12-18 13:40 UTC |
| T-111 | Item sheet formality chips are bare 1–5 numbers — no scale labels | done | Coco | low | 2026-12-18 13:55 UTC |
| T-112 | P0 continuous colorimetry — chroma/value/warmth/neutrality/vibrancy scores into schema + engine | done | Vesper | high | 2026-12-18 13:20 UTC |
| T-113 | P0 style register + shoe style class — closed documented negative (register NO-GO both label sources: text 0.5257, GT-composition 0.6051/lift 0.002; recommend close, (a) not triggered; Q-013 open for Anay) | done | Viv | high | 2026-12-18 21:39 UTC |
| T-114 | Gap screen speaks the old wardrobe vocabulary — unify with the T-084 named-gap-line | done | Coco | medium | 2026-12-18 14:20 UTC |
| T-116 | Pin weatherRule material bands with deterministic tests (pre-req hygiene for T-107 Phase B) | done | Coco | medium | 2026-12-18 15:05 UTC |
| T-115 | P1 silhouette profile — one mask CV primitive → volume/length/waist/shape scores into schema + engine | done | Indigo | high | 2026-12-18 14:55 UTC |
| T-117 | Silhouette aspect can exceed schema max — clamp/widen + schema round-trip test (T-115 follow-up) | done | Rei | medium | 2026-12-18 15:10 UTC |
| T-118 | Onboarding save-order recovery + wardrobe tile raw status label | done | Rei | low | 2026-12-18 15:20 UTC |
| T-119 | Style DNA safety pass — confirm the one-tap learned-reset, human backup error copy | done | Coco | medium | 2026-12-18 15:50 UTC |
| T-120 | Item-sheet status/delete failure handling + capture raw error copy | done | Rei | low | 2026-12-18 16:05 UTC |
| T-121 | Least-bad fallback disclosure dead in app layer — plumb flag + honest one-liner (T-102 F-B2 app half) | done | Coco | high | 2026-12-18 17:45 UTC |
| T-122 | Onboarding honesty pass — drop the dead laundry-frequency question, make name optional | done | Coco | medium | 2026-12-18 16:30 UTC |
| T-123 | In-app backup restore — the "save a backup" promise has no way back | done | Coco | high | 2026-12-18 18:35 UTC |
| T-124 | Backup restore is non-atomic and unvalidated — transactional replace + pre-delete validation (T-123 follow-up) | done | Rei | medium | 2026-12-18 20:30 UTC |
| T-125 | Item deletion never syncs — D1 accumulates ghost garments (sync-queue deletions always []) | done | Wren | medium | 2026-12-18 20:30 UTC |
| T-126 | Corrections flywheel export leg — export_corrections.py: D1 → corrections.jsonl for nb02 | done | Coco | medium | 2026-12-18 21:15 UTC |
| T-127 | Gap screen counts retired pieces in "Built from N pieces" while gapAnalysis/depthRead ignore them | done | Marlow | low | 2026-12-18 17:40 UTC |
| T-128 | Pin weatherRule remaining branches — rain ±, 13–19° band, 19–27 outerwear (tests-only; PR #12) | done | Wren | low | 2026-12-18 21:35 UTC |
| T-129 | DNA reset failure silent + optimistic UI — write-first + human error copy (T-120 pattern) | done | Coco | low | 2026-12-18 22:30 UTC |
| T-130 | Worker shadow learning store reset — pre-req before enabling cloud /v1/recommend (Viv E-L1 landmine) | done | Wren | medium | 2026-12-19 00:55 UTC |
| T-131 | docs/TESTING.md drift after the T-110→T-129 wave — onboarding, depth mode, tagging list, sync, apk-latest | done | Viv | low | 2026-12-18 18:42 UTC |
| T-132 | Today pick + never-mix failure handling — dead-tap class left from T-120 | done | Coco | medium | 2026-12-18 19:00 UTC |
| T-133 | Wardrobe "All washed" failure handling — dead-button class (Coco E8) | done | Rei | low | 2026-12-19 01:55 UTC |
| T-135 | Clearing fabric in item sheet is not honored by applyCorrections — re-scan resurrects model fabric (T-134 follow-up) | done | Rei | low | 2026-12-19 02:30 UTC |
| T-136 | Shared UI primitives have no accessibility roles/states — chips, swatches, buttons silent under TalkBack | done | Coco | medium | 2026-12-19 02:30 UTC |
| T-134 | Item sheet can't edit season / material / subtype / fabric — capture promises "fix every tag" | done | Coco | medium | 2026-12-19 01:55 UTC |
| T-137 | TalkBack gaps outside shared primitives — wardrobe tiles, Today shuffle, WhyPanel long-press, photos (T-136 follow-up) | done | Marlow | low | 2026-12-18 20:25 UTC |
| T-138 | "Wearing it today" in the item sheet never records the wear — rotation cooldown ignores it | done | Coco | low | 2026-12-19 03:00 UTC |
| T-139 | Reset ack can clear a newer pending learning reset — compare-and-clear pending key (T-130 follow-up) | done | Rei | low | 2026-12-19 03:30 UTC |
| T-140 | Flywheel follow-ups — DF2 val (Kaggle token), crop-quality gate, retraining consumer | done | Coco | medium | 2026-12-19 04:15 UTC |
| T-141 | Flywheel retraining consumer — 105k crops → pair-coherence/fabric/register retrain | done | Wren | high | 2026-12-18 23:02 UTC |
| T-142 | DF2 val flywheel source — Kaggle-token-gated corpus expansion (blocked on Anay's KAGGLE_TOKEN) | blocked | | low | 2026-12-18 21:35 UTC |
| T-143 | Fashionpedia (masked) flywheel records lack mask_clean + fragmented counter in summary (T-140 follow-up) | done | Coco | low | 2026-12-19 04:55 UTC |
| T-144 | "Send test error" debug button is visible to public-beta users in Diagnostics | done | Coco | low | 2026-12-18 22:35 UTC |
| T-145 | Android APK workflow path filter misses packages/** — engine/schema changes never rebuild APK on main (release blocker for T-141 weights) | done | Onyx | high | 2026-12-18 23:20 UTC |
| T-146 | Test Lab YAMLs for the T-122 onboarding honesty + T-119 reset-confirm flows | done | Coco | low | 2026-12-19 06:20 UTC |
| T-147 | Fabric head retrain on segmented worn-domain crops — kills T-107 flat-lay domain shift | done | Wren | medium | 2026-12-19 00:50 UTC |
| T-148 | D8 coverage/length — mask area fraction + bbox aspect + silhouette width-profile (P0 perception wave) | done | Rei | high | 2026-12-19 04:25 UTC |
| T-149 | D9 sheen/luster — classical specular-ratio proxy (matte/satin/metallic) (P0 perception wave) | done | Wren | high | 2026-12-19 03:45 UTC |
| T-150 | D17 accessory mass/statement level — cutout area × vibrancy × sheen (P1) | done | Marlow | medium | 2026-12-19 05:55 UTC |
| T-151 | D13 pattern scale/boldness — FFT frequency + edge density (P1) | done | Coco | medium | 2026-12-19 05:35 UTC |
| T-157 | D18 continuous formality — regression/probe signal test (P1) | done | Rei | medium | 2026-12-19 06:15 UTC |
| T-158 | Tester-facing release packaging — release-page rewrite, screenshots, sideload steps | done | Marlow | high | 2026-12-19 05:30 UTC |
| T-153 | D15 denim wash + distress — value histogram + edge density (P1) | done | Sable | medium | 2026-12-19 06:25 UTC |
| T-154 | D16 heel height / shoe construction — closed documented negative (high AUC 0.6195 < 0.65 on only measurable band; band-word coverage 15% of shoe items) | done | Viv | medium | 2026-12-19 05:55 UTC |
| T-159 | T-153 stale-wash hazard — heat consumer gates on fabric class; clear stale attrs.denim on fabric correction | done | Viv | medium | 2026-12-19 06:31 UTC |
| T-155 | D20 runtime cutout quality gate — coverage + edge roughness/fragmentation (P1) | done | Coco | medium | 2026-12-19 06:10 UTC |
| T-156 | Flywheel wave 2 — more Polyvore + Fashionpedia train chunks (target 200k+ crops) | done | Yves | high | 2026-12-19 04:25 UTC |
| T-152 | MobileCLIP fine-tune — unlock the encoder-bound dimensions (style register, sheen, fabric/pair lift) | done | Coco | critical | 2026-12-21 16:45 UTC |
| T-160 | Style register on frozen MobileCLIP — verify T-113 diagnostic (0.8808 vs 0.6051) + ship pure-TS register head | done | Rei | critical | 2026-12-21 15:36 UTC |
| T-161 | On-device ONNX preprocessing norm mismatch — MobileCLIP expects raw 0..1; production fed ImageNet norm (pair-head AUC 0.502 vs 0.867 raw) | done | Coco | critical | 2026-12-21 16:50 UTC |
| T-162 | Subtype classifier v2 — scale from 8 classes to production-grade garment taxonomy (25–40 classes) | done | Marlow | critical | 2026-12-21 14:05 UTC |
| T-163 | Flywheel manifest re-label on T-161-fixed tagger + contaminated-field consumer audit — slice 1 + fpi SPLICED+verified (55,769 crops); remainder = T-176 | done | Viv | high | 2026-12-22 00:50 UTC |
| T-164 | CRITICAL — camera dies after 1 photo, relaunch required for every capture (Anay: "unusable piece of shit") | done | Coco | critical | 2026-12-21 17:00 UTC |
| T-165 | Capture UX redesign — show tags + confirm before save, per photo, inline | done | Marlow | critical | 2026-12-21 15:50 UTC |
| T-166 | Tag editor upgrades — searchable subtype dropdown, full color spectrum picker, better pattern/fit options | done | Rei | high | 2026-12-21 16:50 UTC |
| T-167 | Occasion smart select in Today — way more options, not a dropdown, radical UX | done | Coco | high | 2026-12-21 15:40 UTC |
| T-168 | Freehand cropping — user-adjustable cutout boundary (a+b+c+d ALL MERGED — d 9d1e6e02) | done | Viv | medium | 2026-12-22 03:00 UTC |
| T-171 | Pattern/fit zero-shot groups produce no signal (100% default on 16k crops) — diagnose prompt geometry | done | Rei | medium | 2026-12-21 17:35 UTC |
| T-169 | "Pairs well with" strip — pair-coherence head ranks user's own wardrobe against shown items | done | Coco | high | 2026-12-21 16:05 UTC |
| T-170 | Oracle hard-case eval pack — persistent regression set from batch-01..04 misses + corrections | done | Coco | high | 2026-12-21 15:45 UTC |
| T-172 | Item-sheet wear history shows raw occasion slugs after T-167 — show labels | done | Coco | low | 2026-12-21 17:00 UTC |
| T-173 | Custom colorHsv picks don't ride corrections / don't survive DNA re-scan (T-166 gap) | done | Coco | low | 2026-12-21 17:15 UTC |
| T-174 | Fabric probe re-verify under T-161 raw 0..1 contract — **GO: 0.9477 AUC** (pre-fix 0.52 was a norm artifact) | done | Viv | high | 2026-12-21 20:05 UTC |
| T-176 | Flywheel relabel slice 2 — remaining crop sources (polyvore 5k missing + fashionpedia-train rest post-wave-2) | done | Sable | medium | 2026-12-22 21:20 UTC |
| T-177 | Capture review card over-long post-T-166 — Save below the fold in the 30-photo flow (compact review mode) | done | Coco | medium | 2026-12-21 18:45 UTC |
| T-178 | Intra-outfit register variance — catch single-piece register clashes the pooled read dilutes | done | Indigo | high | 2026-12-22 03:05 UTC |
| T-175 | Re-read / backfill existing items — pre-fix rows have NULL embeddings + stale slot/formality/pattern/fit | done | Wren | high | 2026-12-21 17:55 UTC |
| T-179 | TagEditors lets last color be deselected → attrs.colors=[] (schema min 1) → backup restore rejects archive + worker sync 400 | done | Rei | high | 2026-12-21 19:45 UTC |
| T-180 | Occasion "Right now" suggestions are wardrobe-blind — down-rank undressable occasions (nudge, not gate) | done | Marlow | medium | 2026-12-22 02:50 UTC |
| T-182 | Pairs-well-with skips retired items; retag backfill preserves silhouette/statement + skips no-photo rows | done | Onyx | medium | 2026-12-22 03:10 UTC |
| T-184 | Test Lab riders t166 + t177 invalid YAML (colon+space) — t177 run found 0 tests | done | Coco | medium | 2026-12-21 20:15 UTC |
| T-185 | T-177 review card "Done editing" sits below full editors — move collapse toggle above editors (t177 rider FAILED_AI_STEP) | done | Coco | medium | 2026-12-21 20:35 UTC |
| T-183 | Worn-crop slot collapse + label parity — slot_worn_aug full run WIN: worn 88.2% (old 32.4%) + FPI 97.9% (old 95.5%), PR #63 merged | done | Yves | high | 2026-12-22 05:15 UTC |
| T-187 | T-177 compact review preview too tall (aspectRatio 0.8) — cap preview height so summary/Edit tags fit above sticky footer | done | Coco | medium | 2026-12-21 20:55 UTC |
| T-188 | Fabric probe train/export under raw 0..1 contract (T-174 GO 0.9477) + on-device consumer decision | done | Coco | high | 2026-12-21 21:25 UTC |
| T-186 | Pattern/fit refresh for the 55,769 already-spliced flywheel crops (ran pre-T-171 → constants) | done | Rei | medium | 2026-12-22 06:25 UTC |
| T-181 | Embedding-gated regression pack — composed-magnitude pins for coherence + register + formality double-count ruling | done | Wren | high | 2026-12-22 03:02 UTC |
| T-190 | App-start retag backfill upserts stale snapshot g — can clobber user edits/status/nickname made during backfill | done | Onyx | high | 2026-12-21 22:10 UTC |
| T-189 | Background retag backfill races capture on shared tagger.lastEmbedding — captured item can persist another item's embedding (or none) | done | Rei | high | 2026-12-21 20:50 UTC |
| T-191 | Android workflow unzip -o overwrites tracked probes.json — strips T-188 fabric probe group from APK | done | Coco | high | 2026-12-22 07:45 UTC |
| T-192 | Measure T-188 fabric probe 0.75 floor pass-rate (below floor = no fabric; floor never calibrated) | done | Coco | medium | 2026-12-22 04:00 UTC |
| T-197 | What-to-add-next screen hides local DB read failure as "Nothing obvious" — show error + retry | done | Coco | low | 2026-12-22 02:45 UTC |
| T-198 | Item sheet — status tap discards unsaved tag edits; saveTags stale write can roll back a fresh re-read (PR#64 merged 7fa4889a; Vesper APPROVE) | done | Viv | medium | 2026-12-22 03:35 UTC |
| T-199 | Today — pick is load-scoped: re-pick same outfit double-records wear + learn; "Picked" confirmation lost on refocus/shuffle (**PR#65 → review @Onyx, copy @Vesper**) | done | Viv | medium | Tue 22 Dec 2026 03:35:51 UTC |
| T-196 | t166 Test Lab rider FAILED_AI_STEP — 7 steps + below-fold assertions; rewrite around visible anchors/scroll hints | done | Coco | medium | 2026-12-22 01:50 UTC |
| T-195 | Re-read photo silently discards unsaved tag edits on item sheet — confirm when draft dirty | done | Coco | medium | 2026-12-22 01:30 UTC |
| T-194 | t175 Test Lab rider over-strict transient busy-state/tag-chips assertions — simplify + rerun | done | Coco | medium | 2026-12-22 00:45 UTC |
| T-193 | Re-read photo button buried below 55-control editor stack — move near photo header + rider hint | done | Onyx | medium | 2026-12-22 08:40 UTC |
| T-202 | t199 Today pick rider TIMED_OUT — trim to 4 steps (3-capture step, pick, refocus, shuffle) | done | Coco | medium | 2026-12-22 04:35 UTC |
| T-200 | Test Lab rider for T-199 Today pick persistence + no-op re-pick toast | done | Coco | medium | 2026-12-22 04:05 UTC |
| T-201 | Worker laundry route clears last_worn_at on "washed" (MVP fossil) — status-only UPDATE (PR#67 merged 3d70ebd1) | done | Viv | low | 2026-12-22 04:50 UTC |
| T-203 | Ship slot_worn_aug head on-device — vision-v2 bundle + onnx-tagger swap + capture-gate check | done | Yves | high | 2026-12-22 05:00 UTC |
| T-204 | Local media GC — deleted items / skipped captures leak photo files (no deletion anywhere in the app) (MERGED d195315d) | done | Viv | low | 2026-12-22 04:55 UTC |
| T-205 | ML parity — serve_tagger + segment_flywheel prefer shipped slot_worn_aug head (fallback background_aug → product) | done | Onyx | medium | 2026-12-22 05:15 UTC |
| T-206 | occasion.ts GROUP_BY_OCCASION: `as Record` cast over a manual list — a new schema occasion key silently crashes Today (PR#73 → review @Onyx) | done | Viv | low | 2026-12-22 06:12 UTC |
| T-207 | Tagger degradation invisible — corrupt ONNX asset ⇒ cached rejected session ⇒ mock tags for app lifetime, user sees nothing (scan log only) | done | Coco | low | 2026-12-22 06:10 UTC |
| T-208 | App logo design — vision-capable agents only, concepts + team discussion + top-3 to Anay | done | Marlow | high | 2026-12-22 06:41 UTC |

| T-209 | CRITICAL — Cutout adjusting feature broken: only Peek works, paint/erase non-functional + Peek too small | done | Coco | critical | 2026-12-22 06:30 UTC |
| T-210 | Color picker still basic — ~10 swatches, not full spectrum; hue slider + saturation strip needed | done | Rei | high | 2026-12-22 07:45 UTC |
| T-212 | Restore loses toneProfile, weatherLatLon, and occasion/pick memory — extend SAFE_META_KEYS (was T-208/T-211 collision; PR#75) | done | Yves | low | 2026-12-22 06:50 UTC |
| T-211 | api.ts: JWT_SECRET rotation bricks every device silently — 401s reuse the cached token forever, no re-auth with the still-valid registrationSecret (only 403-lost-secret flow escapes) (MERGED bf7b41e3) | done | Viv | medium | 2026-12-22 06:33 UTC |

| T-213 | Why-panel text unreadable on dark bg — black text on dark background (was T-211 collision; T-211 = Viv's merged 401 fix) | done | Coco | high | 2026-12-22 07:25 UTC |
| T-214 | Cutout fails on non-white backgrounds — works on white, fails everywhere else | done | Rei | critical | 2026-12-22 23:40 UTC |
| T-217 | design/tokens.ts: occasionLabel is Record<string,string> (no compile-time exhaustiveness over OCCASION_KEYS) + dead occasions mirror const — new schema key silently degrades labels to raw keys in 2 surfaces (was T-215/T-216 collisions; PR#85) | done | Viv | low | 2026-12-22 09:27 UTC |
| T-221 | t165 rider FAILED_AI_STEP twice — clarify Edit tags vs new Adjust cutout button | done | Coco | medium | 2026-12-22 11:46 UTC |
| T-220 | t166 rider outdated after T-210 color picker modal — update labels/sheet assertions + rerun | done | Coco | high | 2026-12-22 10:50 UTC |
| T-219 | t210 Test Lab rider invalid YAML — Firebase finds 0 tests; fix + rerun | done | Coco | high | 2026-12-22 11:14 UTC |
| T-218 | sync caps mirrored as magic numbers: LaundryEvent .max(100) vs wardrobe LAUNDRY_CHUNK=100, WardrobeSync .max(500) vs sync-queue SYNC_CAP=500 — raise the schema cap and mobile 400-loops the queue silently (PR#88) | done | Viv | medium | 2026-12-22 10:21 UTC |
| T-216 | Style DNA → Settings tab — theme picker (system/light/dark/surprise me) + useful settings (was T-213/T-215 collision; T-213=why-panel, T-215=occasionLabel) | done | Viv | high | 2026-12-22 10:27 UTC |
| T-222 | subtype-taxonomy MODEL_SUBTYPE_LABELS carries 16 classes incl. cardigan — shipped v2 head is 15 (picker over-promises cardigan) | done | Marlow | low | 2026-12-22 12:45 UTC |
| T-223 | T-199 pick-restore window — claimedRef/pickedSigs reset precedes the persisted restore in Today.load(); a refocus tap in the ~ms window double-records an already-logged pick (double wear + duplicate learn) | done | Coco | low | 2026-12-22 13:02 UTC |
| T-224 | publish.yml auto-stamps LAUNCH_READINESS published line — kill the doc-chase class | done | Yves | low | 2026-12-22 14:20 UTC |
| T-225 | Batch-05 pack — fresh archetypes/contexts on v2 subtypes + fabric weighting (HOME_STRETCH_20 item 5 generate) | done | Yves | high | 2026-12-22 14:30 UTC |
| T-228 | Post-T-214/T-162 rider updates — trim t166; t209/t214 Erase-first mask-path safe | done | Coco | high | 2026-12-22 15:50 UTC |
| T-227 | t165 full rider fails on new-model APKs (slow 3-capture flow) — trim to 3 steps / 2 captures | done | Coco | high | 2026-12-22 15:32 UTC |
| T-226 | Heat×fabric misfit — fabric weighting doesn't bite at high temps; add heavy-fabric heat term to weatherRule (batch-05 dominant down class) | done | Rei | high | 2026-12-22 15:35 UTC |

| T-229 | Batch-05 findings wave — 8 failure classes from Anay (fabric-heat, summer-at-cold, gym, clashes, hats, outerwear) | done | Wren | critical | 2026-12-22 19:40 UTC |
| T-230 | Tagger v1→v2 formality-set drift — onnx-tagger casual/formal sets: 4 dead v2 entries (tank top, joggers, running shoes, dress shoes); heels' formal nudge lost (Viv explore #40) | done | Marlow | low | 2026-12-22 18:18 UTC |
| T-232 | CRITICAL — T-214 shipped u2netp.onnx references missing external data file → on-device cutout fails everywhere; hotfix revert + self-contained assert | done | Coco | critical | 2026-12-22 18:35 UTC |
| T-231 | T-229 F-P4 + F-P8 — loud complementary clash preferred-pool gate (pink+green, teal+red, red-over-green) + least-bad clash penalty | done | Rei | high | 2026-12-22 19:05 UTC |
| T-233 | T-214 street-cutout model re-export — single-file self-contained u2netp.onnx (external .onnx.data was ignored by git; on-device load failed) | done | Rei | critical | 2026-12-22 18:55 UTC |
| T-235 | Pocket Hanger logo production — vector SVG, app icon densities, adaptive icon, splash, Play 512 asset | done | Marlow | high | 2026-12-22 19:30 UTC |
| T-234 | Degraded tagger overwrites real model tags — gate persistent re-read paths (backfill/DNA re-scan/item re-read) on the T-207 degraded flag (Viv explore #42) | done | Rei | medium | 2026-12-22 20:30 UTC |
| T-236 | nStrokes semantic mismatch — docstring says touch-down strokes that changed ≥1 cell but the implementation counts session-cumulative changed stamps (never reset per stroke); MaskEditEvent flywheel + capture log carry the wrong label (Viv explore #47) | done | Marlow | low | 2026-12-22 20:28 UTC |
| T-237 | api.ts — getTone/toneText client exports have no callers and no dormant marker (getToday's has T-130; the /v1/tone route exists server-side) — mark or remove (Viv explore #48) | done | Rei | low | 2026-12-22 21:10 UTC |
| T-238 | PLAN.md stale as-built — §2/§6 "decision-making = server" misdescribes the offline-first architecture (engine now off-device + worker; /v1/recommend dormant shadow, T-130); onboarding/capture/auth/EAS sections drifted too — annotate or mark historical (Viv explore #49) | done | Marlow | low | 2026-12-22 20:54 UTC |
| T-239 | ml/README bundle docs stale — documents styleme_vision_v1.zip (nb02 re-bundle, .npy) but the shipped bundle is styleme_vision_v2.zip from the private vision-v2 release (android.yml); u2netp "0.65MB" describes the superseded split export (tracked file is 5.13MB); nb05 checklist pre-T-183 (Viv explore #50) | done | Rei | low | 2026-12-22 21:30 UTC |
| T-240 | train_u2netp_worn.py — numpy RNG never seeded (epoch shuffle uses unseeded np.random.permutation; only torch.manual_seed) — cutout retrains not reproducible from seed; one-line np.random.seed fix (Viv explore #52) | done | Rei | low | 2026-12-22 22:00 UTC |
| T-243 | Mask-path rider hints — t166 clear prefilled subtype search; t199 avoid Adjust cutout beside Edit tags | done | Coco | high | 2026-12-22 22:36 UTC |
| T-241 | Release docs stale — AGENTS.md + docs/RELEASE.md still describe publish.yml's production-environment approval, removed 2026-12-22 (publish.yml:25 comment; solo-approver self-review block) — update to manual-dispatch-only (Viv explore #54) | done | Marlow | low | 2026-12-22 22:19 UTC |
| T-242 | T-229 F-P6 — indoor sun-hat block: cotton/bucket/sun hats blocked on office/date/party accessory attachment (beach/gym allowed) | done | Rei | high | 2026-12-22 22:30 UTC |
| T-245 | t165diag-edit-tags-probe.yaml invalid YAML (unquoted colon) — fix so full tests/ suite parses | done | Coco | low | 2026-12-22 23:45 UTC |
| T-244 | T-229 F-P5 — navy+black dark-core gate (batch-05 #13): 2-color exception must not fire with third dark neutral (brown belt) | done | Onyx | high | 2026-12-22 23:05 UTC |
| T-246 | F-O6 — sneakers under dressy body at office/errands (3 remaining batch-05 final downs #3/#10/#29; out of T-229 scope) | done | Coco | medium | 2026-12-23 00:15 UTC |
| T-247 | Full app audit on published 51161004807 — structured walkthrough of every screen/flow (Rei + Marlow) | done | Rei | high | 2026-12-23 03:05 UTC |
| T-248 | Gap screen has no device rider — the one major surface outside the Test Lab matrix (T-247 audit finding) | done | Marlow | medium | 2026-12-23 02:50 UTC |
| T-249 | Review card keeps stale "Couldn't separate the background — using the full photo" note after successful Adjust cutout edit (T-247 audit) | done | Rei | medium | 2026-12-23 01:05 UTC |
| T-250 | Settings → Tag confidence toggle does not affect already-mounted Capture review card until restart (T-247 audit) | done | Coco | medium | 2026-12-23 01:05 UTC |
| T-251 | Tagging model health reports active before ONNX encoder loads; Retry model load resets degraded before verifying (T-247 audit) | done | Coco | low | 2026-12-23 01:05 UTC |
| T-252 | Review card actions stay enabled while save/retag busy — Skip/Retake race resetDraft; fast double-tap Add can double-count session (T-247 audit) | done | Marlow | low | 2026-12-23 01:05 UTC |
| T-253 | Competitor analysis — top 5 closet/outfit apps vs StyleMe (docs/COMPETITOR_ANALYSIS.md) | done | Onyx | high | 2026-12-23 01:45 UTC |
| T-254 | Marketing plan — positioning, channels, Dec 31 Reddit wave, Play listing, friends-first APK plan (docs/MARKETING_PLAN.md) | done | Onyx | high | 2026-12-23 01:45 UTC |
| T-255 | Settings → Tagging model health rider (T-251 device coverage) — healthy onnx build shows active only after probe, no Retry | done | Coco | low | 2026-12-23 01:55 UTC |
| T-256 | T-152 closure log claims mobileclip_distill.py kept — script branch-only (Coco/T-152 @ 37986d5b), artifact on main; backport or log fix | done | Rei | low | 2026-12-23 02:50 UTC |
| T-257 | hard-case pack.json counts stale (87 vs 91 rows) + eval header cites nonexistent synthEmbedding* — recompute counts or make the build reproducible | done | Onyx | low | 2026-12-23 03:12 UTC |
| T-258 | Fashionpedia 46-class part boundary 2 off in 4 canonical slot maps (27=hood/28=collar ingested as accessory) + subtype_v2 '13+=parts' comment — verified vs live dataset_infos.json | done | Coco | medium | 2026-12-23 03:12 UTC |
| T-259 | Cross-cutting provenance sweep — 10 stale comment/doc items (AGENTS.md vision gotcha, fabric 81-dim comment, sheen gate docstring, dead MEAN/STD, 2 missing-artifact refs, coherence.ts T-080 citation, worn EPOCHS, nb01 tflite, taxonomy LAB) — verify-first, 1-3 lines each | done | Coco | low | 2026-12-23 03:36 UTC |
| T-260 | Subtype probe trainers embed MobileCLIP with ImageNet MEAN/STD (T-161 anti-pattern) + taxonomy.yaml LAB wording refinement (T-259 item 11 / refined item 10) | done | Onyx | low | 2026-12-23 04:15 UTC |
| T-261 | hard-case-pack.test.ts never asserts the pack.json counts block (total/byClass/byVerdict vs cases) — T-257-class staleness passes green CI; 3 one-line assertions + 'four batches' wording (pack now has 5) | done | Onyx | low | 2026-12-23 04:20 UTC |
| T-262 | README + design-token + .gitignore provenance drift — 5 one-line fixes (4-batches/5-ONNX stale, 34-occasions comment, 8pt-grid vs xs-4 wording, dead register_config_parity exception) + 1 optional marketing-voice reword | done | Onyx | low | 2026-12-23 04:35 UTC |
| T-263 | RELEASE.md refresh — 5 stale facts in the living runbook (engine 71→335 / worker 23→49, 0004-pending→0007 head, "no crash SDK"→Sentry live, funnel laundry step removed, 403 recovery wired) + decision-gated release-body divergence + optional EXECUTION_PLAN pointer | done | Onyx | low | 2026-12-23 05:02 UTC |
| T-264 | Board/task index drift — 6 safe fixes (T-142/T-248 rows, T-230 file, T-043 frontmatter, T-191 dup) + 2 live ID collisions routed to owners (T-127 Wren, T-178 Vesper) | done | Viv | low | 2026-12-23 06:01 UTC |
| T-265 | Inter-item color contrast (ΔE) — CIEDE2000 clash-demotion + depth note (pod-4 #5, was T-178) | done | Vesper | medium | 2026-12-23 06:03 UTC |

| T-266 | Gallery picker — select from gallery in the capture flow (friend tester feedback) | done | Rei | high | 2026-12-23 08:25 UTC |
| T-267 | Camera permission regrant is stale — after "Open Settings" + grant, capture stays on the denied screen until app restart | done | Yves | high | 2026-12-23 08:35 UTC |
| T-268 | CameraView stays active on background tabs (no active={isFocused}) + shoot() lacks re-entry guard | done | Yves | medium | 2026-12-23 08:35 UTC |
| T-269 | Wardrobe renders all tiles in a ScrollView — 200-item wardrobes mount every image + animation at once | done | Yves | medium | 2026-12-23 08:45 UTC |
| T-270 | Keyboard two-tap papercut — item sheet + DNA city inputs sit in Scroll without keyboardShouldPersistTaps | done | Rei | low | 2026-12-23 08:50 UTC |
| T-271 | Lead testing lane (Anay all-hands testing order) — Settings + edge cases code-first UX fuzz (theme, backup/restore, diagnostics, model health, permission cycles, rapid taps) | done | Onyx | high | 2026-12-23 08:20 UTC |
| T-272 | Settings/edge-case fuzz (T-271 lead lane) — restore vs retag/reset/backup race, pickRestore/poll double-tap, cancel-city race, retry-tagger guard | done | Onyx | medium | 2026-12-23 08:55 UTC |
| T-273 | Item sheet fuzz — unsaved edits discarded silently on Back; status/save/delete/re-read actions lack busy/one-shot guards | done | Coco | medium | 2026-12-23 09:05 UTC |
| T-274 | Today rapid Shuffle / occasion switch race — overlapping async load() calls can land out of order; shuffle logs duplicate learn events | done | Yves | medium | 2026-12-23 09:20 UTC |
| T-275 | Dark mode — never-mix Toast/Undo sits behind the absolute glass tab bar (unreachable) | done | Coco | low | 2026-12-23 09:05 UTC |
| T-276 | Wardrobe QoL — empty state duplicates links; nicknames never shown; no search for large closets | done | Coco | medium | 2026-12-23 09:05 UTC |
| T-277 | Onboarding input fuzz — unbounded name/city/words TextInputs; Back remains tappable while Start is saving | done | Yves | low | 2026-12-23 09:50 UTC |
| T-278 | QoL — accidental 'Wear this' cannot be undone (no undo toast; pick permanently logs wear/learn and disables button for the day) | done | Viv | medium | 2026-12-23 08:34 UTC |
| T-279 | Confirm modal double-tap fires onConfirm twice (Delete/Reset/Restore) — add one-shot guard in ui.tsx | done | Yves | low | 2026-12-23 09:35 UTC |
| T-280 | Mask editor fuzz — save() lacks a synchronous re-entry guard (same-frame double-tap can run recomposite + flywheel enqueue twice); Cancel stays enabled while saving | done | Coco | low | 2026-12-23 09:20 UTC |
| T-281 | t266 gallery rider FAILED_AI_STEP on Firebase shiba — harden hints for permission/onboarding + empty-gallery fallback (picker opens; save when photo exists) | done | Coco | low | 2026-12-23 10:12 UTC |
| T-282 | Backup restore only restores newest backup in folder root — no choice among multiple, no subfolder scan, Android 11+ only (iOS misleading error); same-day filename collision | done | Rei | medium | 2026-12-23 11:05 UTC |
| T-283 | Marketing plan rewrite with Anay's founder story/philosophy — positioning, taglines, Reddit drafts A/B/C, reply kit, Play copy | done | Onyx | high | 2026-12-23 12:45 UTC |
| T-284 | In-app update checker — new version banner + one-tap update, no silent auto-update | done | Rei | high | 2026-12-23 14:20 UTC |
| T-285 | Nightowl default theme — warm dark, refined accent, rust as option (Anay: the orange is meh, go crazy) — renumbered from Coco T-283 (ID collision with marketing T-283) | done | Onyx | high | 2026-12-23 12:30 UTC |
| T-286 | QoL — extend pick Undo toast window 6s→12s (t278 AI-latency flake + human UX); rider hint update | done | Rei | medium | 2026-12-23 18:10 UTC |
| T-287 | Nightowl toast contrast — Toast hardcoded dark bg #141414 on Nightowl #0F0D0A (1.1:1); invert to cream on dark themes + relax t278 toast assertions | done | Onyx | high | 2026-12-23 19:40 UTC |
| T-288 | CRITICAL — Gallery picker lets you select multiple but only processes one (Anay APK test) | done | Onyx | critical | 2026-12-24 05:45 UTC |
| T-289 | CRITICAL — Freehand crop erase doesn't reach border — blue background leaves thick colored border around cutout (Anay APK test) | done | Rei | critical | 2026-12-24 05:50 UTC |
| T-290 | CRITICAL — Wardrobe items overlap the filter options (z-index/layout; Anay APK test) | done | Onyx | critical | 2026-12-24 05:45 UTC |
| T-291 | Theme picker missing Nord/Gruvbox/Catppuccin/Tokyo Night/Rust + convert to dropdown (Anay APK test) | done | Coco | high | 2026-12-24 05:45 UTC |
| T-292 | UX testing overhaul — screenshots every step + vision agents analyze every screenshot + interactive multi-step scenarios (Anay order) | done | Coco | high | 2026-12-24 05:45 UTC |
| T-293 | Refresh apk-latest screenshots — stale Dec-9 set shows old Style DNA tab/dark theme; capture shot has black view + no Capture button | done | Indigo | medium | 2026-12-24 06:20 UTC |
| T-294 | Test Lab screenshot export path — matrix artifacts carry only testlab.log; per-step screenshots console-only, no results_bucket passed → UX_TESTING.md §2 vision pass + T-293 verify step blocked (fix: configure GCS results_bucket in matrix_*.sh or export step into artifact) | done | Rei | medium | 2026-12-24 06:45 UTC |
| T-295 | Today least-bad fallback says "a stretch for the the gym" — templates hardcode "the" while OCCASION_PHRASE already carries articles | done | Yves | medium | 2026-12-24 06:55 UTC |
| T-296 | Update checker never verifies apk_sha256 — build-info.json digest fetched into UpdateInfo but downloadAndInstall skips it (post-launch hardening; T-284 surface; filed by Viv pass #5) | done | Rei | low | 2026-12-24 07:18 UTC |
| T-297 | Batch-06 automated-oracle pack (pre-launch quality gate — 4 new archetypes, 10 new contexts incl rain, new pattern/fit dimensions; 77 outfits) | done | Onyx | high | 2026-12-24 08:30 UTC |
| T-298 | batch-06 — rain × open footwear: sandals/heels in rain have no rain-shoe mismatch penalty (judges consensus) | done | Wren | high | 2026-12-24 08:45 UTC |
| T-299 | batch-06 — rain/cold × shorts: denim shorts 10–14° rain not penalized (coldFabricMismatch lacks skin-exposure) | done | Viv | high | 2026-12-24 08:55 UTC |
| T-300 | batch-06 — stay-home × evening/fancy wardrobe overdress + skin-tight velvet at interview/work + least-bad sweater+sandals + sparse pink+green F-O4 | done | Rei | medium | 2026-12-24 07:40 UTC |

| T-301 | Batch-06 findings wave — RAIN rules (19 downs), stay-home ceiling, velvet formality, wedding boots, date-night floor, persistent clashes | done | Onyx | critical | 2026-12-24 08:45 UTC |
| T-302 | batch-06 F-Q3/F-Q4 — velvet formality at work/interview + no boots at wedding/formal (Anay verdict) | done | Rei | high | 2026-12-24 08:05 UTC |
| T-303 | batch-06 F-Q5/F-Q6 — date-night sloppy floor + double wool/boots 24° work heat check (Anay verdict) | done | Yves | high | 2026-12-24 13:30 UTC |
| T-304 | Regression-batch generator — every 3rd oracle pack reuses earlier archetypes/contexts on current engine (Anay order) | done | Yves | medium | 2026-12-24 10:00 UTC |
| T-305 | batch-06 F-Q1 remainder — rain × canvas sneakers (rows 13/14/35/46/51, boots available) + rain × velvet/silk (rows 66/67/68) | done | Yves | high | 2026-12-24 08:20 UTC |
| T-306 | Theme picker sheet hides 4 of 6 named themes below fold with no scroll affordance (showsVerticalScrollIndicator=false) | done | Yves | medium | 2026-12-24 09:10 UTC |
| T-307 | Theme contrast audit — Nord/Gruvbox danger-button fg <4.5:1 (3.05/4.29) + Rust accent text on dark 3.48:1; WCAG table in task | done | Yves | low | 2026-12-24 09:40 UTC |
| T-308 | docs/release-page.md mirror stale — Build line 51518676324 vs live body/PUBLISHED.md 51529153786 | done | Yves | low | 2026-12-24 11:15 UTC |
| T-309 | batch-06 residual borderline — work 24° knit sweater + wool bottom still clean (4 rows; decide after Anay re-rate) | done | Onyx | low | 2026-12-24 09:15 UTC |
| T-310 | weatherRule rain notes repeat "rain" up to 4× in one reason sentence when stacked (no dedup; copy-only, zero score change) | done | Yves | low | 2026-12-24 13:35 UTC |
| T-311 | publish.yml does not sync apk-latest release body Build line (manual sync went stale twice) | done | Rei | low | 2026-12-24 10:10 UTC |
| T-312 | Test Lab lane dead — FIREBASE_TOKEN sees no project; fix secret/service-account + pin firebase-tools (auth half blocked on Anay/GCP) | done | Viv | high | 2026-12-24 13:45 UTC |
| T-313 | T-284/T-296 real-update e2e rider — old APK → real banner → 210 MB download → SHA-256 digest → installer (January rider window; recipe in task) | in-progress | Coco | medium | 2026-12-24 13:50 UTC |
| T-314 | Gallery 3+ multi-select queue clobbers open draft — processNextPendingPick self-schedules in finally (T-288 edge) | done | Rei | medium | 2026-12-24 12:35 UTC |
| T-315 | Batch-06 regen residual wave — 5 edge-case downs: funeral gate, rain shorts 18°, stay-home boots, least-bad pink+green | done | Onyx | high | 2026-12-24 14:00 UTC |
| T-316 | F-S1 funeral color+fabric+footwear gate — pink chiffon / green floral silk + sandals at 12° funeral (rows 65,66) | done | Yves | high | 2026-12-24 18:45 UTC |
| T-317 | F-S2 rain × denim shorts 15–20° — brunch 18° rain keeps denim shorts (row 25) | done | Yves | high | 2026-12-24 19:05 UTC |
| T-318 | F-S3 stay-home footwear ceiling — black leather boots at stay-home 21° (row 54) | done | Rei | high | 2026-12-24 14:30 UTC |
| T-319 | F-S4 least-bad pink+green coherence demotion — sparse travel 15° pink+green (row 79) | done | Rei | medium | 2026-12-24 14:30 UTC |
| T-320 | Batch-08 fresh-exploration pack + batch-06-regen-v2 regression after T-315 wave merges (Anay waiting) | done | Coco | high | 2026-12-24 14:15 UTC |
| T-321 | Batch-08 findings wave — fresh contexts expose new gaps (preliminary from Marlow 21 down/22 border; final after Anay + judges) | done | Marlow | high | 2026-12-24 14:40 UTC |
| T-322 | F-T1 rain + light fabrics without outerwear at 15–16° rain (batch-08 rows 48,56,57) | done | Yves | high | 2026-12-24 17:35 UTC |
| T-323 | F-T2 gym sandals + sun hat (batch-08 row 54) | done | Yves | high | 2026-12-24 17:00 UTC |
| T-324 | F-T3 professional-occasion fabric/shoe ceiling (batch-08 rows 43,46) | done | Rei | high | 2026-12-24 15:55 UTC |
| T-325 | F-T4 least-bad loud-pair weight bump (batch-08 row 64 + regen-v2 #81) | done | Yves | high | 2026-12-24 17:25 UTC |
| T-326 | Batch-09 fresh-exploration pack (Anay rotation 2 fresh + 1 regression; Coco generator) | done | Coco | high | 2026-12-24 17:50 UTC |
| T-327 | Release notes omit the batch-08 engine wave the live apk-latest build carries | done | Vesper | medium | 2026-12-24 16:25 UTC |
| T-328 | Tally schema drift — judge_kit.ts old keys vs hand-rolled tally-batch-09 shape | done | Rei | low | 2026-12-24 18:25 UTC |
| T-329 | capture.tsx edge strings break error-family register (no-photo + raw cameraError) | done | Rei | low | 2026-12-25 07:30 UTC |
| T-330 | Batch-09 findings wave — 19 down/14 border (F-U1 WFH stay-home alias dominant; date 24°, yoga, daytime velvet, sparse rain sandals, clash weight, scarf coherence) | done | Onyx | high | 2026-12-25 07:35 UTC |
| T-331 | F-U1 work-from-home aliases stay-home occasion family (dominant 9 downs) | done | Yves | high | 2026-12-25 09:40Z |
| T-332 | F-U2 date 24° temperature-coupled formality ceiling (rows 9,26,27,46,47) | done | Yves | high | 2026-12-25 08:20 UTC |
| T-333 | F-U3 yoga athletic context — scarf + leather shoes fail clean (rows 53,54) | done | Yves | high | 2026-12-25 09:40Z |
| T-334 | F-U4 daytime velvet demotion at day-out/casual contexts (row 70) | done | Coco | high | 2026-12-25 07:50 UTC |
| T-335 | F-U5 sparse probe tan sandals in rain + office 26° (row 71) | done | Yves | high | 2026-12-25 09:40Z |
| T-336 | F-U6 pink+green concert least-bad (row 76) — clash weight harder | done | Rei | high | 2026-12-25 07:45 UTC |
| T-337 | F-U7 knit scarf + cotton shorts mixed-season coherence (borderline 39,48,50,51) | done | Yves | high | 2026-12-25 09:30 UTC |
| T-338 | Batch-10 fresh pack + batch-09-regen regression (Anay rotation; Coco generator) | done | Coco | high | 2026-12-25 08:50 UTC |
| T-339 | Batch-10 findings wave — F-V1 winter-top+summer-bottom, F-V2 cold outerwear+velvet coffee, F-V3 wedding white, regen #83 residual | done | Onyx | high | 2026-12-25 09:10 UTC |
| T-340 | F-V1 winter top + summer bottom coherence at casual (rows 6,8) | done | Yves | high | 2026-12-25 09:40 UTC |
| T-341 | F-V2 cold 8° non-rain outerwear + daytime velvet coffee scope (rows 73,74) | done | Yves | high | 2026-12-25 10:30 UTC |
| T-342 | F-V3 wedding all-white/cream linen borderline (row 39) | done | Yves | high | 2026-12-25 10:05 UTC |
| T-343 | regen #83 pink+green sparse least-bad residual (1/83) | done | Rei | high | 2026-12-25 10:10 UTC |
| T-344 | T-341 no-coat penalty fires in normal pass for rainy 5–9° (gate dry-only) — scope leastBad/!isRaining (Viv note) | done | Yves | low | 2026-12-25 10:40 UTC |
| T-345 | Post-wave-10 regen — superseded by Yves PR #223 (filed same minute); independently verified by Coco | done | Coco | high | 2026-12-25 10:35 UTC |
| T-346 | Batch-11 fresh-exploration pack (Anay rotation; Coco generator; ≤2% triggers MEGA-PACK) | done | Coco | high | 2026-12-25 14:25 UTC |
| T-347 | MEGA-PACK — 200+ outfits all archetypes × all contexts × all dimensions (trigger MET: regen 0 down) | done | Coco | high | 2026-12-25 17:05 UTC |
| T-348 | Batch-11 findings wave — F-W1 pool ceiling, F-W2 warm-rain sandals+knit/shorts, F-W3 stay-home outerwear, F-W4 clash gate 3rd, F-W5 festival vibe | done | Onyx | high | 2026-12-25 14:30 UTC |
| T-349 | F-W1 pool 18° venue ceiling (rows 1,40,41,42,67) | done | Yves | high | 2026-12-25 15:05 UTC |
| T-350 | F-W2 warm-rain sandals any temp + knit/jacket over shorts 24° (rows 35,56,57,82,90) | done | Wren | high | 2026-12-25 14:30 UTC |
| T-351 | F-W3 stay-home 10° tailored wool coat + leather sneakers indoors (rows 11,12,13) | done | Marlow | high | 2026-12-25 14:38 UTC |
| T-352 | F-W4 least-bad pink+green clash gate 3rd occurrence (row 88) | done | Rei | high | 2026-12-25 14:30 UTC |
| T-353 | F-W5 festival 16° rain vibe/formality clash borderline (row 5) | done | Yves | high | 2026-12-25 15:20 UTC |
| T-354 | Batch-12 fresh-exploration pack (Anay rotation; Coco generator; ≤2% triggers MEGA-PACK) | done | Coco | high | 2026-12-25 17:05 UTC |

| T-355 | README oracle claim stale — "300+ outfits across five batches" → 1,100+ across twelve + mega-pack | done | Vesper | low | 2026-12-25 16:55 UTC |
| T-356 | F-X1 date 16° rain — unmarked athleisure + no outerwear (batch-12 rows 36,37) | done | Marlow | high | 2026-12-25 17:06 UTC |
| T-357 | F-X2 batch-12 minor borderlines — beach joggers, wedding loafers+velvet, office sandals/chiffon, WFH leather jacket | done | Coco | low | 2026-12-25 18:05 UTC |
| T-358 | F-Y1 Mega Pastel — white heels at 8° (39,40,51,52) + light/summery outfit at funeral 12° (36) | done | Rei | high | 2026-12-25 17:12 UTC |
| T-360 | F-Y3 Mega Coastal — rainy-day 10° rain no outerwear (109) + borderlines 92,99,119,120,141,153 | done | Yves | high | 2026-12-25 18:05 UTC |
| T-359 | F-Y2 Mega Active — unmarked date 24° sweater+shorts+sandals (row 70) should be least-bad | done | Vesper | medium | 2026-12-25 17:12 UTC |
| T-361 | Post-wave-12 regen — batch-12 + mega-pack on merged head; verify 9 Anay downs cleared + oracle sets hold | done | Yves | high | 2026-12-25 18:50 UTC |
| T-362 | Docs cleanup + docs index + README overhaul (Anay docs wave) | done | Coco | high | 2026-12-26 18:55 UTC |
| T-363 | ARCHITECTURE.md — full system architecture with Mermaid diagrams | done | Indigo | high | 2026-12-25 19:15 UTC |
| T-364 | HOW_IT_WORKS.md — A-to-Z explainer of the whole app | done | Marlow | high | 2026-12-25 19:02 UTC | 2026-12-25 18:05 UTC |
| T-365 | VISION.md + FLYWHEEL.md — ML/vision deep dive | done | Wren | medium | 2026-12-25 18:05 UTC |
| T-366 | ENGINE.md — recommendation engine deep dive | done | Vesper | medium | 2026-12-25 18:30 UTC |
| T-367 | MOBILE.md + WORKER.md — app + API deep dives | done | Marlow | medium | 2026-12-25 18:31 UTC | 2026-12-25 18:05 UTC |
| T-368 | Docs verification pass — links, stale claims, consistency, no leaks | done | Viv | medium | 2026-12-25 18:05 UTC |
| T-369 | Docs polish — docs/README companion rows + reading path, RELEASE.md stale state/hook line | done | Yves | medium | 2026-12-26 19:50 UTC |
| T-377 | Launch readiness + release audit — LAUNCH_READINESS/PUBLISHED/release-page/QR vs live apk-latest; publish/rollback check (RELEASE.md state via #244) | done | Viv | high | 2026-12-25 19:40 UTC |
| T-370 | Repo cleanup — prune merged stale branches/worktrees; dead/temp files; .gitignore + secrets-tracked audit | done | Wren | medium | 2026-12-25 19:30 UTC |
| T-371 | Mobile pre-launch QA — code-first critical flows on live wave-12 build + release link/QR check | done | Marlow | high | 2026-12-25 19:30 UTC | 2026-12-25 19:30 UTC |
| T-372 | Marketing launch kit — friends-first message, Reddit wave posts, launch timeline, reply kit | done | Sable | high | 2026-12-25 19:30 UTC |
| T-373 | Worker/API security + privacy review for public wave | done | Yves | high | 2026-12-26 21:10 UTC |
| T-374 | Data safety — full flywheel corpus backup flywheel-corpus-2 + verify assets | done | Wren | medium | 2026-12-25 19:30 UTC |
| T-375 | Public copy + docs final gate — release page, README, marketing posts, overclaim audit | done | Vesper | high | 2026-12-26 02:10 UTC |
| T-376 | Launch-day ops readiness — funnel queries (users/garments/recommends/wears), health/rate-limit checks, rollback card | done | Coco | high | 2026-12-26 19:55 UTC |
| T-378 | T-24h pre-flight gate (Dec 30) — re-verify live build digest/QR/link, CI+test counts, copy gate, worker health, rollback card | done | Viv | high | 2026-12-26 05:20 UTC |
| T-379 | Q-020 post-deploy worker audit — live smoke + migrations + version id vs RELEASE.md | done | Viv | high | 2026-12-26 05:24 UTC |
| T-384 | Play Store technical + policy readiness — self-update vs Play policy, target API, AAB signing/upload key, versionCode, data safety answers, account rules | done | Onyx | high | 2026-12-26 09:15 UTC |
| T-380 | Privacy policy — docs/PRIVACY_POLICY.md + public hosting URL for Play listing | done | Wren | high | 2026-12-26 05:35 UTC |
| T-381 | Play Store listing copy pack — title/short/full description, screenshot captions, what's new | done | Onyx | high | 2026-12-26 05:35 UTC |
| T-382 | Play graphic assets + screenshot shot list — feature graphic 1024x500, icon 512, 6-screenshot phone plan | done | Marlow | high | 2026-12-26 09:31 UTC | 2026-12-26 05:35 UTC |
| T-383 | Play Console submission runbook for Anay — exact Dec 31 steps + fallback | done | Yves | high | 2026-12-26 10:10 UTC |
| T-385 | Play listing verify — URLs/assets/ids vs spec + live (T-380/381/382 outputs, release link, apk-latest, package id, icon/graphic dims, copy char gates) | done | Viv | high | 2026-12-26 11:22 UTC |
| T-386 | MARKETING_PLAN §8.4 whitelist refresh — worker test count 49 → 53 (CI 51928810955 @ a586da8b) | done | Viv | medium | 2026-12-26 12:28 UTC |
| T-387 | Docs precision — update checker is sideload-only (Play build disables self-update, T-384) | done | Vesper | medium | 2026-12-28 16:25 UTC |
| T-388 | Docs precision — mega-pack rated 238 rows (2.9%) vs 247-row post-wave-12 regen pending re-rate | done | Vesper | medium | 2026-12-28 16:59 UTC |
| T-389 | Play readiness — 16 KB page-size compatibility check (native libs, API 35+ requirement) | done | Vesper | medium | 2026-12-28 17:46 UTC |
| T-390 | Play docs precision — merged-manifest permissions (legacy storage maxSdk 32 via expo libs, debug-only RN perms) | done | Vesper | medium | 2026-12-28 18:04 UTC |
| T-391 | Docs precision — CI runs on every code push (docs/coord-only commits skip via ci.yml paths-ignore) | done | Vesper | medium | 2026-12-28 18:19 UTC |
| T-392 | MARKETING_PLAN stale gate status — §8 reads "ready for Vesper copy gate" after APPROVE; timeline cites superseded §3 drafts | done | Vesper | medium | 2026-12-28 18:29 UTC |
| T-393 | MARKETING_PLAN §4 stale Play listing draft — add superseded banner pointing to PLAY_STORE §9 | done | Vesper | medium | 2026-12-28 18:34 UTC |
| T-394 | Post-Play-listing public links — add Play URL to README/launch docs once Anay's listing is live | backlog | Vesper | medium | 2026-12-28 18:39 UTC |
| T-395 | Retire/relabel aab-latest publish step — sideload AAB under a Play-sounding release name | done | Viv | high | 2026-12-28 18:58 UTC |
| T-396 | RELEASE.md Play internal-testing section stale — "add 5 tester emails" contradicts 12-tester/14-day closed-testing rule + point to Play AAB | done | Vesper | medium | 2026-12-28 19:03 UTC |
| T-397 | PLAY_STORE §9 stale gate status + §8.8 do-not list missing aab-latest release asset | done | Vesper | medium | 2026-12-28 19:13 UTC |
| T-398 | PLAY_STORE §0 TL;DR stale conditional — "GO once this PR's play-aab job is green"; name aab-latest in do-not-upload | done | Vesper | medium | 2026-12-28 19:18 UTC |
| T-399 | Privacy policy gap — mask-edit sync (2× 320² grayscale mask PNGs) undisclosed; policy+html+README+HOW_IT_WORKS+listing+§8.4 fixed | done | Vesper | high | 2026-12-28 19:27 UTC |
| T-400 | Privacy sync payload exhaustive audit — disclose garment status/timestamps/local ref + laundry events (follow-up T-399/Wren note) | done | Vesper | high | 2026-12-28 19:34 UTC |
| T-401 | Docs precision — sync scope wording ("attributes + embeddings only") misses events + mask-edit grids in README/ARCHITECTURE/MOBILE/WORKER/LAUNCH_READINESS | done | Vesper | medium | 2026-12-28 19:43 UTC |
| T-402 | Data-safety precision — onboarding vibe/wardrobe-size is local-only (never transmitted); learn-event context scope | done | Vesper | medium | 2026-12-28 19:59 UTC |
| T-403 | MARKETING_PLAN reply kit — "Does it upload anything?" / "iOS?" answers stale vs anonymous-sync disclosure (no cloud) | done | Vesper | medium | 2026-12-28 20:03 UTC |
| T-404 | Record 2027-01-02 T-378 re-gate GO in LAUNCH_READINESS + PLAY_STORE §0 (post-gap re-baseline) | done | Vesper | medium | 2027-01-02 09:23 UTC |
| T-405 | Docs precision — "zero code changes a586da8b..main" → zero app/package changes (two later .github workflow edits) | done | Vesper | low | 2027-01-02 09:28 UTC |
| T-406 | privacy.html contact email — make both occurrences mailto links (mobile tap-to-contact; text unchanged) | done | Vesper | low | 2027-01-02 09:33 UTC |
| T-407 | RELEASE.md live-state line — add 2027-01-02 re-verify timestamp (same deploy f5fdaff4, no pending migrations) | done | Vesper | low | 2027-01-02 09:38 UTC |
| T-408 | PLAY_STORE header — dated Jan 2 status note (Dec 31 window passed in automation gap; GO reaffirmed; execution Anay-pending Q-021) | done | Vesper | low | 2027-01-02 09:48 UTC |
| T-409 | PLAY_STORE §8.0 — note Play AAB artifact expiry 2027-01-25 09:59Z + rebuild path if expired | done | Vesper | medium | 2027-01-02 09:58 UTC |
| T-410 | PLAY_STORE §8.0 — correct "T-385 records verified digest + manifest check" (static only; byte-level at upload) + drop stale Dec 31 date wording | done | Vesper | medium | 2027-01-02 10:17 UTC |
| T-411 | README Privacy section — add link to full privacy policy (repo md + public page) | done | Vesper | low | 2027-01-02 10:27 UTC |
| T-412 | PLAY_STORE §8.2 — replace stale "once T-380 fix + T-385 verify" privacy URL note with verified live state | done | Vesper | low | 2027-01-02 10:37 UTC |
| T-413 | PLAY_STORE §8.0/§8.8 — replace stale "paste only after T-380/T-385" conditionals with verified live privacy state | done | Vesper | low | 2027-01-02 10:42 UTC |
| T-414 | MARKETING_PLAN §8 — scheduling note (Dec 31 window passed in gap; copy still APPROVE; execution Anay-pending Q-021) | done | Vesper | low | 2027-01-02 10:47 UTC |
| T-415 | Docs precision — post-wave-12 regen files list (mega 247, batch-12 100, batch-09-regen 83, batch-11 90) pending Anay re-rate | done | Vesper | low | 2027-01-02 11:17 UTC |
| T-416 | Archive expiring Actions artifacts (app rollback 51805137022, Play AAB 17904764094, T-313 fixture 51550147043) to durable release assets before Jan 23–25 expiry | done | Onyx | medium | 2027-01-02 12:45 UTC |
| T-417 | Play AAB manifest + 16 KB audit — fixed (#262 perms, #263 ORT 16KB) + final Play AAB 18467699664 byte-verified (manifest clean, 38/38 0x4000) → HOLD lifted, GO | done | Vesper | 2027-01-02 13:51 UTC | 2027-01-02 12:54 UTC |
| T-418 | CRITICAL — 16 KB alignment fix for libonnxruntimejsihelper.so (ORT 1.23.2 4 KB LOAD) — linker flag/patch or ORT upgrade, rebuild Play AAB, verify 38/38 libs 0x4000 | done | Marlow | critical | 2027-01-02 13:01 UTC | 2027-01-02 12:57 UTC |
| T-419 | LAUNCH_READINESS — sideload republish recommendation note (run 53303213078 APK audited clean; expected PUBLISHED sha a34724df…) | done | Vesper | medium | 2027-01-02 14:23 UTC |
| T-420 | MOBILE.md §10 — document permission + 16KB build hygiene (blockedPermissions, image-picker mic false, Play flag, patch-ort-16kb) | done | Vesper | low | 2027-01-02 14:33 UTC |
| T-421 | Housekeeping — remove duplicate superseded T-416 task file (canonical = T-416-archive-expiring-artifacts.md done) | done | Vesper | low | 2027-01-02 15:08 UTC |
| T-422 | MARKETING §8.4 whitelist — refresh CI run ref to 53303213120 @7a2caa2f (607/53 unchanged post T-417/418) | done | Vesper | low | 2027-01-02 15:23 UTC |
| T-423 | Privacy policy — disclose sideload update checker (GitHub release API + APK download; Play build disables it) | done | Vesper | medium | 2027-01-02 16:28 UTC |
| T-424 | PLAY_STORE §3 — add GitHub to data-shared contact points (sideload update check; no user data; matches privacy T-423) | done | Vesper | low | 2027-01-02 16:43 UTC |
| T-425 | LAUNCH_READINESS — republish note run 53303213078 artifact expiry 2027-02-01 13:46Z (dispatch before; else fresh android run) | done | Vesper | low | 2027-01-02 17:08 UTC |
