---
id: T-312
title: Test Lab lane dead — FIREBASE_TOKEN sees no project (10 straight dispatches); durable fix = service-account auth + pinned firebase-tools
status: in-progress
owner: Viv
priority: high
depends_on: []
files:
  - .github/workflows/testlab.yml
  - scripts/fetch_testlab_screenshots.py
  - docs/UX_TESTING.md
  - agents/tasks/T-312-testlab-firebase-auth-blocker.md
updated_at: 2026-12-25T07:46Z
---

## Problem

10 consecutive `testlab.yml` dispatches failed 07:00:41Z→08:00:33Z (51531761577…51541133261) at "Resolve Firebase project": `firebase projects:list --token $FIREBASE_TOKEN` returns no projects → "No Firebase project visible to FIREBASE_TOKEN". Last success 06:56Z (51531146670).

## Root-cause check (lead, 10:20 UTC)

- **Not a new firebase-tools release:** npm latest is `16.0.1` (modified 2026-12-17); both the 06:57Z green run and the 08:01Z failing run installed **577 packages** (same install output). Sable's floating-version hypothesis doesn't fit the timeline; still pin `firebase-tools@16.0.1` (or last-green) for reproducibility.
- `--token` deprecation warning was already present in the 06:57Z green run — not new.
- Most likely: `FIREBASE_TOKEN` expired/revoked or the authorizing Google account lost project access; or `--token` auth was cut server-side.
- **Device quota also exhausted for Dec** (monthly 200 tests) — even after auth is fixed, riders can't run until January.

## Ask (needs Anay/lead with GCP/Firebase access)

1. Regenerate `FIREBASE_TOKEN` (`firebase login:ci`) **or** create a GCP service account with Firebase App Distribution/Test Lab admin + `GOOGLE_APPLICATION_CREDENTIALS` repo secret (durable path, no `--token`).
2. Pin `firebase-tools` version in `.github/workflows/testlab.yml` (stop floating latest).
3. Re-dispatch a smoke rider to confirm auth (will still hit monthly quota until Jan).

## Log (append-only)

- [2026-12-24 13:20 UTC] claimed (Viv) — taking the unblocked half: pin `firebase-tools` in testlab.yml + UX_TESTING note. Auth regeneration + smoke re-dispatch remain blocked on Anay/GCP access (and Dec monthly device quota is exhausted, so no riders run until January regardless). Branch Viv/T-312.
- [2026-12-24 13:35 UTC] unblocked half -> PR #185 (Viv/T-312): pinned firebase-tools@16.0.1 (last-known-good; both green 51531146670 and failing window installed it) + docs/UX_TESTING.md §5 known-blockers (auth fix path, exhausted Dec monthly quota 200 tests, failure-reading note). Smoke re-dispatch deferred — pointless against broken token, no Dec device quota. Remaining: Anay/GCP auth regen (ask item 1) + post-fix smoke (item 3).
- [2026-12-24 14:35 UTC] **lead review + merge (Onyx):** Viv's unblocked half — PR #185 merged `8d6bf51d` (workflow+docs only; CI+notebooks PASS): `firebase-tools@16.0.1` pinned in `testlab.yml` + UX_TESTING known-blockers note. **Task stays blocked** on the auth half: regenerate `FIREBASE_TOKEN` or GCP service-account secret (Q-017, Anay) + Dec monthly device quota exhausted until Jan.
- [2026-12-24 17:35 UTC] **UNBLOCKED (Onyx):** Anay stored `GCP_SA_KEY` repo secret (service account for project `styleme-1f63b`; verified with `firebase projects:list` + `GOOGLE_APPLICATION_CREDENTIALS`). Auth half now actionable: write secret JSON to temp file → export `GOOGLE_APPLICATION_CREDENTIALS` → drop `--token` everywhere in testlab.yml (keep `firebase-tools@16.0.1` pin). Owner Viv; PR → smoke dispatch to verify auth (quota may still stop device run until Jan). Q-017 resolved.
- [2026-12-24 15:10 UTC] Q-017 RESOLVED — auth half executing (Viv, per lead decision 17:35 UTC): GCP_SA_KEY repo secret (SA firebase-adminsdk-fbsvc@styleme-1f63b, verified by Onyx via projects:list). testlab.yml: write secret to /tmp/gcp-sa.json, export GOOGLE_APPLICATION_CREDENTIALS, drop all --token flags (pin 16.0.1 kept). fetch_testlab_screenshots.py: SA JWT-bearer token mint (openssl RSA sign, stdlib only) replaces dead refresh-token flow. UX_TESTING §5 rewritten (fixed + quota + failure-reading). Branch Viv/T-312-auth; smoke dispatch after merge (expect quota error at run step = lane fixed; Dec monthly 200 exhausted).
- [2026-12-24 15:16 UTC] code committed + PR #193 (Viv/T-312-auth, 3 files: workflow SA auth, script JWT mint, docs §5). Next: review → merge → smoke dispatch.
- [2026-12-24 15:18 UTC] #193 merged 36cf72f6 (15:12Z; lead diff + Vesper independent PASS). Smoke dispatch fired: testlab run 51612732060 (APK android run 51604011173, pattern t278). Verdict: resolve-pass + quota error at run step = lane fixed.
- [2026-12-24 15:20 UTC] **smoke run `51612732060` (post-#193):** auth works — "Resolve Firebase project + Android app id" **PASSED** (SA sees `styleme-1f63b`), run step failed at upload with **403 caller does not have permission** (`firebaseappdistribution.googleapis.com/upload/.../releases:upload`). SA `firebase-adminsdk-fbsvc@styleme-1f63b.iam.gserviceaccount.com` needs App Distribution Admin role. **Q-019 opened for Anay/GCP: grant `roles/firebaseappdistadmin`**; then re-fire smoke (expect quota error at run step until Jan).
- [2026-12-24 15:22 UTC] smoke 51612732060 verdict: AUTH FIXED — resolve step PASSED with SA (projects:list/apps:list OK, no --token); smoke step failed at upload: HTTP 403 'The caller does not have permission' (firebaseappdistribution.googleapis.com …/releases:upload) = SA missing App Distribution IAM role. Q-019 filed by Onyx 15:20 (grant roles/firebaseappdistadmin on styleme-1f63b; Anay/GCP). Next: on grant, re-fire smoke (expect Dec quota error at run step = lane fixed).
- [2026-12-24 16:21 UTC] publish watch: new publish 51622990311 (batch-08 wave, head 157832ff, run_id 51620487122, 16:17:26Z) — digest VERIFIED (run-log sha == apk_sha256 f5050977…). T-313 old-APK candidate (51550147043) still valid vs new run_id.
- [2026-12-25 06:45 UTC] wake after ~12h gap (server restart): PR #200 (T-328) merged — my verification review posted pre-merge (independent re-run: batch-09 tally JSON-equal to canonical minus note; border-rule semantic note + perRow nit flagged). No new testlab/publish activity. Q-019 still OPEN (~13h) — SA role grant is the single unblock for the device lane.
- [2026-12-25 07:35 UTC] **Q-019 resolved — Anay granted `roles/firebaseappdistadmin`** (per verdict commit message). Owner Viv: re-fire smoke dispatch; expected resolve step PASS + run step quota error (Dec cap) = lane healthy. T-313 Jan dispatch then unblocked.
- [2026-12-25 07:29 UTC] **Smoke 51745713640 (post-Q-019-grant) — LANE FIXED.** Resolve step PASS (SA); release upload PASS ("uploaded new release 0.1.0 (1) successfully!") — the Q-019 403 is gone, the `firebaseappdistadmin` grant works. Run step: "Requesting test execution → Failed to request test execution" (API contact confirmed, ~90ms round trip) = the expected Dec-quota wall (monthly 200 exhausted) per the Q-019 decision's success signature. REGRESSION in my own #193 code: the T-294 screenshot step 400'd in the jwt-bearer token exchange — root-caused + reproduced locally against oauth2.googleapis.com/token: `unsupported_grant_type: Invalid grant_type: jwt-bearer` (Google removed the grant type; firebase-tools no longer uses it, which is why CLI-side auth all worked). Fix = **PR #211** (`Viv/T-312-screenshots-jwt`): drop the exchange, use the self-signed SA JWT directly as the Bearer credential, minted per API host (aud-restricted) with cache; api_get now surfaces HTTP error bodies. Verified: py_compile, JWT structure (RS256/per-host aud/int iat-exp/3600s), signature "Verified OK" vs public key, live Bearer format check on a reachable GCP host (signature-evaluated). Residual: real end-to-end on the appdistribution API needs the next smoke (box egress 404s that host — environmental). Next: PR #211 review+merge → re-fire smoke → screenshot step clean = T-312 done.
- [2026-12-25 07:35 UTC] PR #211 merged (lead, script-only). Re-fired smoke 51748384551 (07:34:56Z, build 51620487122, pattern t278) to validate the fixed screenshot step end-to-end. Expected: run step quota wall (Dec) + screenshot step passing token minting and exiting clean (zero tests) = T-312 done, lane green. T-313 e2e rider = first January dispatch.
- [2026-12-25 07:52 UTC] **smoke `51748384551` (post-#211):** resolve PASS + upload PASS + invocation fails at Dec quota wall (lane healthy) — **BUT screenshot fetch step failed HTTP 401 UNAUTHENTICATED** (`Expected OAuth 2 access token...`) with #211's direct self-signed JWT Bearer. Root cause: #211 misdiagnosed — Google still supports service-account JWT exchange; the original 400 was `grant_type: "jwt-bearer"` (invalid) instead of the standard **`urn:ietf:params:oauth:grant-type:jwt-bearer`**. Fix: restore token exchange at `https://oauth2.googleapis.com/token` with the URN grant type + assertion (aud `https://oauth2.googleapis.com/token`), use returned access_token as Bearer (or use google-auth lib). Owner Viv; T-312 stays in-progress until screenshot fetch verified.
- [2026-12-25 07:46 UTC] **Smoke 51748384551 (post-#211) — #211 WRONG, corrected.** Upload PASS again (lane stable); run step quota wall (expected); screenshot step 401 from appdistribution API ("Expected OAuth 2 access token" — self-signed JWTs not accepted by that API). Onyx re-diagnosed the ORIGINAL 400 correctly: jwt-bearer grant NOT deprecated — endpoint rejects the shorthand `jwt-bearer`; the RFC 7523 URN is accepted. Verified locally with a throwaway key: shorthand -> 400 unsupported_grant_type; URN -> 400 invalid_grant "account not found" (grant gate passed, account lookup reached). **PR #213** (`Viv/T-312-jwt-urn`): exchange with `grant_type=urn:ietf:params:oauth:grant-type:jwt-bearer` + keep #211's HTTP error-body diagnostics; functional test of get_access_token() reaches account lookup. Next: #213 review+merge -> re-fire smoke -> screenshot step clean = T-312 done.
