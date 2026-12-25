#!/usr/bin/env python3
"""Fetch Firebase App Testing (App Distribution v1alpha) results + per-step screenshots.

Usage: GOOGLE_APPLICATION_CREDENTIALS=/path/sa-key.json \
         python3 scripts/fetch_testlab_screenshots.py \
         --release-id <id> [--test-pattern <regex>] [--out-dir testlab-results]

Auth (T-312/Q-017, 2026-12-24): service-account key via GOOGLE_APPLICATION_CREDENTIALS —
the key's private_key (openssl, preinstalled on the runner) signs a short-lived
JWT exchanged for an OAuth2 access token at oauth2.googleapis.com/token.
NOTE (T-312 follow-up, smoke 51748384551): the grant type must be the full RFC 7523
URN `urn:ietf:params:oauth:grant-type:jwt-bearer` — the shorthand `jwt-bearer`
is rejected by Google's endpoint (400 `unsupported_grant_type`). The old
FIREBASE_TOKEN refresh-token path is gone (the CI token no longer sees the project).

Lists release tests (view=RELEASE_TEST_VIEW_FULL), writes tests.json, downloads
every aiStepResults[].assertionDetails.screenshot.uri and deviceExecutions[].screenshotUris[]
into --out-dir, and prints a per-step summary.
"""
import argparse, base64, datetime, json, os, re, subprocess, sys, tempfile, time, urllib.error, urllib.parse, urllib.request

PROJECT_NUMBER = "90619267312"
APP_ID = "1:90619267312:android:e830529b67f5f6ca5b9a35"
API = "https://firebaseappdistribution.googleapis.com/v1alpha"


def b64url(raw: bytes) -> str:
    return base64.urlsafe_b64encode(raw).rstrip(b"=").decode("ascii")


SA_KEY: dict = {}


def _load_sa() -> dict:
    if SA_KEY:
        return SA_KEY
    sa_file = os.environ.get("GOOGLE_APPLICATION_CREDENTIALS", "").strip()
    if not sa_file or not os.path.exists(sa_file):
        sys.exit("GOOGLE_APPLICATION_CREDENTIALS is required (path to the service-account key JSON)")
    with open(sa_file, encoding="utf-8") as f:
        sa = json.load(f)
    if sa.get("type") != "service_account":
        sys.exit(f"{sa_file} is not a service_account key (type={sa.get('type')!r})")
    SA_KEY.update(sa)
    return sa


def get_access_token() -> str:
    """Exchange a locally-signed SA JWT for an OAuth2 access token.

    grant_type must be the full RFC 7523 URN — Google's token endpoint rejects
    the shorthand `jwt-bearer` (400 unsupported_grant_type; see T-312 smoke
    51748384551 + the corrected repro).
    """
    sa = _load_sa()
    now = int(time.time())
    header = b64url(json.dumps({"alg": "RS256", "typ": "JWT"}).encode())
    claims = {
        "iss": sa["client_email"],
        "scope": "https://www.googleapis.com/auth/cloud-platform",
        "aud": "https://oauth2.googleapis.com/token",
        "iat": now,
        "exp": now + 3600,
    }
    payload = b64url(json.dumps(claims).encode())
    keyfile = None
    try:
        with tempfile.NamedTemporaryFile("w", suffix=".pem", delete=False) as f:
            f.write(sa["private_key"])
            keyfile = f.name
        sig = subprocess.run(
            ["openssl", "dgst", "-sha256", "-sign", keyfile],
            input=f"{header}.{payload}".encode(),
            check=True, capture_output=True,
        ).stdout
    finally:
        if keyfile:
            os.unlink(keyfile)
    assertion = f"{header}.{payload}.{b64url(sig)}"
    data = urllib.parse.urlencode({
        "grant_type": "urn:ietf:params:oauth:grant-type:jwt-bearer",
        "assertion": assertion,
    }).encode()
    req = urllib.request.Request("https://oauth2.googleapis.com/token", data=data)
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            body = json.load(r)
    except urllib.error.HTTPError as e:
        sys.exit(f"token exchange failed -> HTTP {e.code}: {e.read().decode(errors='replace')[:400]}")
    if "access_token" not in body:
        sys.exit(f"service-account token exchange failed: {body}")
    return body["access_token"]


def api_get(url: str, token: str):
    req = urllib.request.Request(url, headers={"Authorization": f"Bearer {token}"})
    try:
        with urllib.request.urlopen(req, timeout=60) as r:
            return json.load(r)
    except urllib.error.HTTPError as e:
        sys.exit(f"GET {url} -> HTTP {e.code}: {e.read().decode(errors='replace')[:400]}")


def download(uri: str, token: str, dest: str):
    if uri.startswith("gs://"):
        rest = uri[5:]
        bucket, _, key = rest.partition("/")
        url = f"https://storage.googleapis.com/storage/v1/b/{urllib.parse.quote(bucket)}/o/{urllib.parse.quote(key, safe='')}?alt=media"
    else:
        url = uri
    try:
        req = urllib.request.Request(url, headers={"Authorization": f"Bearer {token}"})
        with urllib.request.urlopen(req, timeout=120) as r, open(dest, "wb") as f:
            f.write(r.read())
    except Exception:
        if uri.startswith("http"):
            req = urllib.request.Request(url)
            with urllib.request.urlopen(req, timeout=120) as r, open(dest, "wb") as f:
                f.write(r.read())
        else:
            raise


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--release-id", required=True)
    ap.add_argument("--test-pattern", default="")
    ap.add_argument("--started-after", default="", help="Only tests created at/after this ISO timestamp")
    ap.add_argument("--latest-only", action="store_true", help="Only the newest matching test")
    ap.add_argument("--out-dir", default="testlab-results")
    args = ap.parse_args()
    token = get_access_token()
    parent = f"projects/{PROJECT_NUMBER}/apps/{APP_ID}/releases/{args.release_id}"
    url = f"{API}/{parent}/tests?pageSize=100&view=RELEASE_TEST_VIEW_FULL"
    tests = []
    page_token = ""
    while True:
        u = url + (f"&pageToken={urllib.parse.quote(page_token)}" if page_token else "")
        data = api_get(u, token)
        tests.extend(data.get("releaseTests", []))
        page_token = data.get("nextPageToken", "")
        if not page_token:
            break
    def parse_ts(v: str):
        try:
            return datetime.datetime.fromisoformat(v.replace("Z", "+00:00"))
        except Exception:
            return None
    if args.started_after:
        start = parse_ts(args.started_after)
        if start is not None:
            tests = [t for t in tests if (parse_ts(t.get("createTime", "")) or start) >= start]
    if args.latest_only and tests:
        newest = max(tests, key=lambda t: parse_ts(t.get("createTime", "")) or datetime.datetime.min.replace(tzinfo=datetime.timezone.utc))
        tests = [newest]
    os.makedirs(args.out_dir, exist_ok=True)
    with open(os.path.join(args.out_dir, "tests.json"), "w") as f:
        json.dump(tests, f, indent=2)
    pat = re.compile(args.test_pattern) if args.test_pattern else None
    summary = []
    count = 0
    for t in tests:
        name = t.get("displayName", "")
        if pat and not pat.search(name):
            continue
        safe = re.sub(r"[^a-zA-Z0-9_-]+", "_", name)[:60]
        for exec_ in t.get("deviceExecutions", []):
            steps = exec_.get("aiStepResults") or []
            for i, st in enumerate(steps):
                step = st.get("step") or {}
                ad = st.get("assertionDetails") or {}
                shot = (ad.get("screenshot") or {}).get("uri")
                if shot:
                    dest = os.path.join(args.out_dir, f"{safe}-exec{i}-step{i}.png")
                    try:
                        download(shot, token, dest)
                        count += 1
                    except Exception as e:
                        print(f"WARN download {shot}: {e}", file=sys.stderr)
                summary.append({
                    "test": name,
                    "state": st.get("state"),
                    "goal": step.get("goal"),
                    "assertion": step.get("assertion") or step.get("successCriteria"),
                    "explanation": ad.get("explanation"),
                    "screenshot": shot,
                })
            for j, uri in enumerate(exec_.get("screenshotUris") or []):
                if not uri:
                    continue
                dest = os.path.join(args.out_dir, f"{safe}-exec{j}-robo{j}.png")
                try:
                    download(uri, token, dest)
                    count += 1
                except Exception as e:
                    print(f"WARN download {uri}: {e}", file=sys.stderr)
    with open(os.path.join(args.out_dir, "summary.json"), "w") as f:
        json.dump(summary, f, indent=2)
    print(f"tests={len(tests)} matched_summary_steps={len(summary)} screenshots_downloaded={count}")


if __name__ == "__main__":
    main()
