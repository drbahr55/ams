#!/usr/bin/env python3
"""Auto-reply bot for «احمي نفسك» (@ahmynafsak_ch_bot).

Polls Telegram getUpdates and answers private questions with the closest
episode from the احمي نفسك library (ahmy-queue/data.json).

Run: TELEGRAM_BOT_TOKEN=... python3 tools/telegram_bot.py --minutes 340
"""
import argparse
import json
import os
import re
import sys
import time
from pathlib import Path
from urllib import error, request

_HEAD_CACHE = {}

ROOT = Path(__file__).resolve().parent.parent
TOK = os.environ.get("TELEGRAM_BOT_TOKEN", "").strip()
DATA = ROOT / "ahmy-queue" / "data.json"
TOPICS = ROOT / "tools" / "telegram_topics.json"
STATE = ROOT / "tools" / "telegram_state.json"
RATE_SECONDS = 3600
MAX_REPLIES_PER_RUN = 400

DIACRITICS = re.compile("[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed\u0640]")
PREFIX_CHARS = "وفبكل"


def api(method, params, timeout=30):
    url = "https://api.telegram.org/bot%s/%s" % (TOK, method)
    body = json.dumps(params).encode("utf-8")
    req = request.Request(url, data=body, headers={"Content-Type": "application/json"})
    try:
        with request.urlopen(req, timeout=timeout) as resp:
            return json.loads(resp.read().decode("utf-8"))
    except error.HTTPError as exc:
        detail = exc.read().decode("utf-8", "replace")[:300]
        print("api %s HTTP %s: %s" % (method, exc.code, detail), flush=True)
        return {"ok": False, "error": detail, "code": exc.code}
    except Exception as exc:  # network hiccups: retry on next loop
        print("api %s error: %s" % (method, exc), flush=True)
        return {"ok": False, "error": str(exc)}


def norm(text):
    text = DIACRITICS.sub("", text or "")
    text = re.sub("[أإآٱ]", "ا", text)
    text = re.sub("[ىي]", "ي", text)
    text = text.replace("ة", "ه").replace("ؤ", "ء").replace("ئ", "ء")
    return text.lower()


def hits(normed_text, key):
    key = norm(key)
    if not key:
        return False
    pattern = "(?<![ء-ي])[%s]{0,3}%s" % (PREFIX_CHARS, re.escape(key))
    return re.search(pattern, normed_text) is not None


def trim(text, limit):
    text = text.strip()
    if len(text) <= limit:
        return text
    cut = text[:limit]
    if " " in cut:
        cut = cut[: cut.rfind(" ")]
    return cut.rstrip("،,.;") + "…"


CTA = ("احفظ", "تابع", "شير", "ابعت", "شارك", "اشترك", "#")
SKIP = ("معلومات توعوية", "معلومات توعية", "مش بديل", "لا تغني", "لا تغنى")


CUES = ("اتصل", "اطلب", "ابدأ", "دوس", "اضرب", "حط", "شيل", "برّد", "مت", "ما ", "خلي",
        "خلّي", "شجّع", "شجع", "قيس", "نيّم", "لفّه", "وقف", "ابعد", "استخدم", "روح", "اخرج",
        "متستناش", "على طول", "فورًا", "فورا", "لازم", "افتح", "ارفع", "سند", "اغسل", "طهر")


def _clean(item):
    return item.startswith(CTA) or any(s in item for s in SKIP)


def advice_lines(caption, count=2):
    lines = [l.strip() for l in (caption or "").split("\n") if l.strip()]
    bullets = [l.lstrip("•-–* ").strip() for l in lines if l[0] in "•-–*"]
    bullets = [b for b in bullets if b and not _clean(b)]
    if len(bullets) >= count:
        return [trim(b, 190) for b in bullets[:count]]
    sentences = []
    for line in lines:
        if _clean(line):
            continue
        for sentence in re.split(r"(?<=[.!؟])\s+", line):
            sentence = sentence.strip()
            if len(sentence) >= 25 and not _clean(sentence):
                sentences.append(sentence)
    openers = ("واحد", "فجأة", "فجاه", "حد ", "شخص", "ناس ", "بنتي", "ابني")
    scored = [s for s in sentences
              if any(c in s for c in CUES) and not s.startswith(openers)]
    picked = bullets + scored[: count - len(bullets)]
    if len(picked) < count:
        for sentence in sorted(sentences, key=len, reverse=True):
            if sentence not in picked:
                picked.append(sentence)
            if len(picked) >= count:
                break
    return [trim(item, 190) for item in picked[:count]]



def url_ok(url, timeout=8):
    """HEAD-check a link once per process; cached."""
    if url in _HEAD_CACHE:
        return _HEAD_CACHE[url]
    ok = False
    try:
        with request.urlopen(request.Request(url, method="HEAD"), timeout=timeout) as resp:
            ok = 200 <= resp.status < 400
    except Exception:
        ok = False
    _HEAD_CACHE[url] = ok
    return ok


def _weights(keys):
    weights = {}
    for key in keys:
        nk = norm(key)
        if nk:
            weights[nk] = max(weights.get(nk, 0), len(nk))
    return list(weights.items())


class Bot:
    def __init__(self):
        cfg = json.loads(TOPICS.read_text(encoding="utf-8"))
        self.cfg = cfg
        self.channel = cfg["channel_link"]
        self.ep_base = cfg["episode_base"]
        self.site_base = cfg["site_base"]
        self.disclaimer = cfg["disclaimer"]
        self.amb = cfg["ambulance"]
        self.markers = [norm(m) for m in cfg["emergency_markers"]]
        self.episodes = {}
        data = json.loads(DATA.read_text(encoding="utf-8"))
        for series in data.get("series", []):
            for ep in series.get("episodes", []):
                ep["_series"] = series.get("name", "")
                self.episodes[ep["id"]] = ep
        self.ep_topics = [
            {"ep": t["ep"], "weights": _weights(t["keys"]), "advice": t.get("advice")}
            for t in cfg["episode_topics"]
        ]
        unknown = sorted({t["ep"] for t in self.ep_topics} - set(self.episodes))
        if unknown:
            raise SystemExit("topics reference unknown episode ids: %s" % unknown)
        self.custom = [(t, _weights(t["keys"])) for t in cfg["custom_topics"]]

    def episode_link(self, ep_id):
        """Direct episode page, falling back to the episodes grid anchor, then the channel."""
        direct = "%s%s.html" % (self.ep_base, ep_id)
        if url_ok(direct):
            return direct
        anchored = "%sepisodes.html#ep-%s" % (self.site_base, ep_id)
        if url_ok(anchored):
            return anchored
        return self.channel

    def is_emergency(self, normed):
        return any(m in normed for m in self.markers)

    def match(self, normed):
        best, best_score = None, 0
        for topic in self.ep_topics:
            score = sum(w for k, w in topic["weights"] if hits(normed, k))
            if score > best_score:
                best, best_score = ("ep", topic), score
        for topic, keys in self.custom:
            score = sum(w for k, w in keys if hits(normed, k))
            if score > best_score:
                best, best_score = ("custom", topic), score
        return best

    def reply_for(self, text):
        normed = norm(text)
        emergency = self.is_emergency(normed)
        pick = self.match(normed)
        head = []
        if emergency:
            head.append("لو الحالة دلوقتي: اتصل بالإسعاف %s فورًا قبل أي حاجة." % self.amb)
            head.append("")
        if pick and pick[0] == "ep":
            topic = pick[1]
            ep = self.episodes[topic["ep"]]
            body = ["أقرب حلقة لسؤالك: %s" % ep["title"], ""]
            adv = topic["advice"] or advice_lines(ep.get("caption"))
            if adv:
                body.extend(adv)
                body.append("")
            body.append("الحلقة كاملة (دقيقة تقريبًا): %s" % self.episode_link(ep["id"]))
            body.append("")
            if not emergency:
                body.append("لو الحالة شديدة أو في خطر: اتصل بالإسعاف %s فورًا." % self.amb)
                body.append("")
            body.append(self.disclaimer)
            return topic["ep"], "\n".join(head + body)
        if pick and pick[0] == "custom":
            topic = pick[1]
            body = ["عن %s:" % topic["name"], ""]
            body.extend(topic["advice"])
            body.append("")
            body.append("إسعافات أولية خطوة بخطوة: %sfirst-aid.html" % self.site_base)
            body.append("")
            if not emergency:
                body.append("لو الحالة شديدة أو في خطر: اتصل بالإسعاف %s فورًا." % self.amb)
                body.append("")
            body.append(self.disclaimer)
            return topic["name"], "\n".join(head + body)
        body = [
            "أهلاً بيك في «احمي نفسك» ❤️",
            "",
            "ماعرفتش ألاقي حلقة عن اللي كتبته بالظبط. عندنا حلقة جديدة كل يوم ٩ مساءً على القناة: %s" % self.channel,
            "",
            "لو عندك عرض مستمر أو مقلق، الأفضل تراجع دكتور. ولو الحالة طارئة اتصل بالإسعاف %s فورًا." % self.amb,
            "",
            self.disclaimer,
        ]
        return None, "\n".join(head + body)

    def start_text(self):
        return (
            "أهلاً بيك في «احمي نفسك» ❤️\n\n"
            "ابعتلي أي سؤال أو عرض صحي، وأنا أبعتلك أقرب حلقة من حلقاتنا.\n"
            "حلقة جديدة كل يوم ٩ مساءً على القناة: %s\n\n"
            "لو الحالة طارئة متستناش رد: اتصل بالإسعاف %s فورًا.\n\n%s"
            % (self.channel, self.amb, self.disclaimer)
        )


def load_state():
    try:
        return json.loads(STATE.read_text(encoding="utf-8"))
    except Exception:
        return {"replied": {}, "stats": {}}


def save_state(state):
    now = time.time()
    state["replied"] = {k: v for k, v in state.get("replied", {}).items() if now - v < 86400}
    state["updated_at"] = int(now)
    STATE.write_text(json.dumps(state, ensure_ascii=False, indent=2, sort_keys=True) + "\n", encoding="utf-8")


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--minutes", type=float, default=340)
    parser.add_argument("--once", action="store_true")
    args = parser.parse_args()
    if not TOK:
        sys.exit("TELEGRAM_BOT_TOKEN is not set")

    bot = Bot()
    state = load_state()
    state.setdefault("replied", {})
    state.setdefault("stats", {})
    offset = 0
    deadline = time.time() + args.minutes * 60
    sent = 0
    print("bot start: %d episodes, %d topics, %d custom, run %.0f min"
          % (len(bot.episodes), len(bot.ep_topics), len(bot.custom), args.minutes), flush=True)

    while time.time() < deadline and sent < MAX_REPLIES_PER_RUN:
        res = api("getUpdates", {"offset": offset, "timeout": 25, "limit": 20,
                                 "allowed_updates": ["message"]}, timeout=45)
        if not res.get("ok"):
            time.sleep(5)
            if args.once:
                break
            continue
        updates = res.get("result") or []
        for upd in updates:
            offset = max(offset, int(upd.get("update_id", 0)) + 1)
            msg = upd.get("message") or {}
            chat = msg.get("chat") or {}
            if chat.get("type") != "private":
                continue
            if msg.get("from", {}).get("is_bot"):
                continue
            uid = str(chat.get("id"))
            now = time.time()
            last = float(state["replied"].get(uid, 0))
            if now - last < RATE_SECONDS:
                print("skip %s: rate limited (%.0fs ago)" % (uid, now - last), flush=True)
                continue
            text = (msg.get("text") or "").strip()
            if text.startswith("/start"):
                reply, topic = bot.start_text(), "start"
            elif not text:
                reply, topic = ("ابعتلي الأعراض أو السؤال في رسالة نصية وأنا أرد عليك. "
                                "ولو الحالة طارئة اتصل بالإسعاف %s فورًا." % bot.amb), "non-text"
            else:
                topic, reply = bot.reply_for(text)
            out = api("sendMessage", {"chat_id": chat.get("id"), "text": reply,
                                      "disable_web_page_preview": False})
            if out.get("ok"):
                sent += 1
                state["replied"][uid] = now
                state["stats"]["replies"] = state["stats"].get("replies", 0) + 1
                print("reply %s -> %s (msg %s)" % (uid, topic, out["result"].get("message_id")), flush=True)
            else:
                print("reply failed for %s: %s" % (uid, out.get("error")), flush=True)
        if updates:
            save_state(state)
        if args.once:
            break

    save_state(state)
    print("bot stop: sent %d replies" % sent, flush=True)


if __name__ == "__main__":
    main()
