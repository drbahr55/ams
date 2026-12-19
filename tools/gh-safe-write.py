#!/usr/bin/env python3
"""gh-safe-write.py - conditional, non-blind writes to a file in a GitHub repo.

Why this exists: writing a repo file from a stale local copy silently reverts
other people's edits (that is what wiped five episode dates in data.json on
2026-12-19). This script always reads the current sha first, writes with that
sha, re-reads and retries when GitHub answers 409, and then waits until the
live site serves the new bytes before reporting success.

Two ways to produce the new content:
  --jq FILTER    apply a jq filter to the CURRENT file in the repo and write the
                 result. Preferred: you change only your part, everything else
                 that landed since your last read is preserved.
  --file PATH    replace the file with a local file (whole-file overwrite; the
                 write is still sha-conditional, but it can still drop edits
                 made to parts you did not mean to touch).

Examples:
  gh-safe-write.py --path ahmy-queue/data.json \
    --jq '.series += [{"name":"...","episodes":[...]}]' \
    --message "add cfa series" \
    --wait-live https://drbahr55.github.io/ams/ahmy-queue/data.json

  gh-safe-write.py --path ahmy-queue/assets/posters/x.jpg --file /tmp/x.jpg \
    --message "add poster"

Token: --token-file PATH, else $GH_TOKEN, else the newest
/home/sandbox/.vault/github-token-*/password.

Options:
  --repo OWNER/NAME      default drbahr55/ams
  --branch NAME          default main
  --attempts N           conflict retries, default 5
  --wait-timeout SECONDS default 300
  --no-wait              do not wait for the live site
  --dry-run              read and build the new content, print a summary, write nothing
  --quiet

Exit codes: 0 written or no-op, 1 usage, 2 API error, 3 live site did not catch
up in time, 4 conflicts exhausted.
"""
import argparse, base64, glob, hashlib, json, os, subprocess, sys, time, urllib.error, urllib.request

API = "https://api.github.com"

def die(code, msg):
    print("ERROR: " + msg, file=sys.stderr)
    sys.exit(code)

def token(args):
    if args.token_file:
        with open(args.token_file, encoding="utf-8") as f:
            return f.read().strip()
    if os.environ.get("GH_TOKEN"):
        return os.environ["GH_TOKEN"].strip()
    hits = sorted(glob.glob("/home/sandbox/.vault/github-token-*/password"), key=os.path.getmtime)
    if hits:
        with open(hits[-1], encoding="utf-8") as f:
            return f.read().strip()
    die(1, "no GitHub token: pass --token-file, set GH_TOKEN, or save one in the vault")

def api(tok, method, path, body=None, accept="application/vnd.github+json"):
    url = API + path
    data = json.dumps(body).encode() if body is not None else None
    req = urllib.request.Request(url, data=data, method=method, headers={
        "Authorization": "Bearer " + tok,
        "Accept": accept,
        "X-GitHub-Api-Version": "2022-11-28",
        "User-Agent": "gh-safe-write",
        **({"Content-Type": "application/json"} if data else {}),
    })
    try:
        with urllib.request.urlopen(req, timeout=60) as r:
            return r.status, r.read()
    except urllib.error.HTTPError as e:
        return e.code, e.read()

def read_remote(tok, repo, path, branch):
    st, body = api(tok, "GET", f"/repos/{repo}/contents/{path}?ref={branch}")
    if st == 404:
        return None, None
    if st != 200:
        die(2, f"GET {path} -> HTTP {st}: {body[:200]!r}")
    j = json.loads(body)
    if j.get("type") != "file":
        die(2, f"{path} is a {j.get('type')}, not a file")
    content = base64.b64decode(j["content"]) if j.get("content") else b""
    return j["sha"], content

def build_content(args, remote_bytes):
    if args.jq:
        if remote_bytes is None:
            die(1, "--jq needs an existing file in the repo")
        p = subprocess.run(["jq", "--indent", "2", args.jq], input=remote_bytes,
                           capture_output=True)
        if p.returncode != 0:
            die(1, "jq failed: " + p.stderr.decode(errors="replace").strip())
        out = p.stdout
        if not out.endswith(b"\n"):
            out += b"\n"
        json.loads(out)  # must stay valid JSON
        return out
    with open(args.file, "rb") as f:
        return f.read()

def live_sha256(url):
    req = urllib.request.Request(url, headers={"User-Agent": "gh-safe-write", "Cache-Control": "no-cache"})
    with urllib.request.urlopen(req, timeout=30) as r:
        return hashlib.sha256(r.read()).hexdigest()

def main():
    ap = argparse.ArgumentParser(add_help=True)
    ap.add_argument("--repo", default="drbahr55/ams")
    ap.add_argument("--branch", default="main")
    ap.add_argument("--path", required=True)
    ap.add_argument("--jq")
    ap.add_argument("--file")
    ap.add_argument("--message", default=None)
    ap.add_argument("--token-file")
    ap.add_argument("--attempts", type=int, default=5)
    ap.add_argument("--wait-live", default=None)
    ap.add_argument("--wait-timeout", type=int, default=300)
    ap.add_argument("--no-wait", action="store_true")
    ap.add_argument("--dry-run", action="store_true")
    ap.add_argument("--quiet", action="store_true")
    a = ap.parse_args()
    if bool(a.jq) == bool(a.file):
        die(1, "pass exactly one of --jq or --file")

    tok = token(a)
    msg = a.message or f"update {a.path}"

    for attempt in range(1, a.attempts + 1):
        sha, remote = read_remote(tok, a.repo, a.path, a.branch)
        new = build_content(a, remote)
        if remote is not None and new == remote:
            if not a.quiet:
                print(f"no-op: {a.path} already has these bytes (sha {sha[:8]})")
            return 0
        if a.dry_run:
            print(json.dumps({"dry_run": True, "path": a.path, "remote_sha": (sha or "")[:8],
                              "bytes": len(new), "sha256": hashlib.sha256(new).hexdigest()[:16]},
                             ensure_ascii=False))
            return 0
        body = {"message": msg, "content": base64.b64encode(new).decode(), "branch": a.branch}
        if sha:
            body["sha"] = sha
        st, resp = api(tok, "PUT", f"/repos/{a.repo}/contents/{a.path}", body)
        if st in (200, 201):
            j = json.loads(resp)
            new_sha = j["content"]["sha"]
            if not a.quiet:
                print(f"written: {a.path} commit {j['commit']['sha'][:8]} blob {new_sha[:8]} "
                      f"{len(new)} bytes (attempt {attempt})")
            if a.wait_live and not a.no_wait:
                want = hashlib.sha256(new).hexdigest()
                deadline = time.time() + a.wait_timeout
                while time.time() < deadline:
                    try:
                        if live_sha256(a.wait_live) == want:
                            if not a.quiet:
                                print(f"live: {a.wait_live} now serves the new bytes")
                            return 0
                    except Exception:
                        pass
                    time.sleep(10)
                die(3, f"live site did not serve the new bytes within {a.wait_timeout}s: {a.wait_live}")
            return 0
        if st in (409, 422):
            if not a.quiet:
                print(f"conflict on attempt {attempt} (HTTP {st}), re-reading and retrying", file=sys.stderr)
            time.sleep(2 * attempt)
            continue
        die(2, f"PUT {a.path} -> HTTP {st}: {resp[:300]!r}")
    die(4, f"gave up after {a.attempts} conflicts on {a.path}")

if __name__ == "__main__":
    main()
