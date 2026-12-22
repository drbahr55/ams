#!/usr/bin/env python3
"""Offline fixture test for the telegram auto-reply matcher (no Telegram calls)."""
import json
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import telegram_bot as tb  # noqa: E402

FIX = Path(__file__).resolve().parent / "telegram_fixtures.json"


def main():
    cases = json.loads(FIX.read_text(encoding="utf-8"))["cases"]
    bot = tb.Bot()
    failed = 0
    for case in cases:
        topic, reply = bot.reply_for(case["q"])
        problems = []
        if topic != case["topic"]:
            problems.append("topic=%s (expected %s)" % (topic, case["topic"]))
        for word in case.get("must", []):
            if word not in reply:
                problems.append("missing %r" % word)
        for word in case.get("must_not", []):
            if word in reply:
                problems.append("forbidden %r" % word)
        for url in re.findall(r"https?://\S+", reply):
            if not tb.url_ok(url.rstrip(".,")):
                problems.append("link not 200: %s" % url)
        status = "FAIL" if problems else "PASS"
        if problems:
            failed += 1
        print("%s | %s -> %s | %s" % (status, case["q"], topic, "; ".join(problems)))
        if problems:
            print("   reply: " + reply.replace("\n", " | ")[:400])
    print("\n%d/%d passed" % (len(cases) - failed, len(cases)))
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
