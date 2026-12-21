#!/usr/bin/env python3
"""يبني فيد RSS للحلقات اللي نزلت خلاص: الحلقة بتدخل بعد الساعة 9 مساءً بتوقيت القاهرة من يوم تاريخها."""
import json, os, sys, html, re
from datetime import datetime, timezone, timedelta

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, "ahmy-queue", "data.json")
POSTERS = os.path.join(ROOT, "ahmy-queue", "assets", "posters")
OUT = os.path.join(ROOT, "ahmy-nafsak", "feed.xml")

SITE = "https://drbahr55.github.io/ams/ahmy-nafsak/"
QUEUE = "https://drbahr55.github.io/ams/ahmy-queue/"
CHANNEL_TITLE = "احمي نفسك — حلقات دكتور بحراوي"
CHANNEL_DESC = "حلقة قصيرة كل يوم في الإسعافات الأولية وأعضاء الجسم، بمصادر طبية موثقة."


def cairo_now():
    try:
        from zoneinfo import ZoneInfo
        return datetime.now(ZoneInfo("Africa/Cairo"))
    except Exception:
        return datetime.now(timezone(timedelta(hours=2)))


def cairo_offset(date_str):
    """فرق القاهرة عن UTC في يوم معيّن (توقيت صيفي في مصر من آخر جمعة أبريل لآخر خميس أكتوبر)."""
    try:
        from zoneinfo import ZoneInfo
        d = datetime.strptime(date_str, "%Y-%m-%d").replace(hour=21, tzinfo=ZoneInfo("Africa/Cairo"))
        return d.utcoffset()
    except Exception:
        return timedelta(hours=2)


def publish_at(date_str):
    """لحظة النشر: الساعة 9 مساءً بتوقيت القاهرة في يوم الحلقة."""
    return datetime.strptime(date_str, "%Y-%m-%d").replace(hour=21, tzinfo=timezone(cairo_offset(date_str)))


def rfc822(date_str):
    off = cairo_offset(date_str)
    dt = datetime.strptime(date_str, "%Y-%m-%d").replace(hour=21, tzinfo=timezone(off))
    return dt.strftime("%a, %d %b %Y %H:%M:%S %z")


URL_RE = re.compile(r"(https?://\S+|www\.\S+)")
TAG_RE = re.compile(r"<[^>]+>")


def plain(caption):
    """نص عادي بس: من غير تاجات ولا لينكات ولا كيانات HTML."""
    text = TAG_RE.sub(" ", caption or "")
    text = URL_RE.sub(" ", text)
    text = html.unescape(text)
    text = re.sub(r"#\S+", " ", text)
    text = text.replace("•", ". ")
    text = re.sub(r"\s+", " ", text)
    text = re.sub(r"\.\s*\.+", ".", text)
    text = re.sub(r"\s+\.", ".", text)
    text = text.replace("؟.", "؟").replace("!.", "!")
    text = text.strip(" -.·|")
    return text


def short(caption, limit=200):
    """جملة أو اتنين كاملين من الكابشن، نص عادي."""
    text = plain(caption)
    parts = [p for p in re.split(r"(?<=[.!؟])\s+", text) if p.strip()]
    out = ""
    for part in parts:
        cand = (out + " " + part).strip()
        if out and len(cand) > limit:
            break
        out = cand
        if len(out) >= limit * 0.55:
            break
    out = out.strip()
    if not out:
        out = text[:limit].strip()
    return out


def poster_url(ep):
    stem = os.path.splitext(os.path.basename(ep.get("file") or ep.get("video") or ""))[0]
    if stem and os.path.exists(os.path.join(POSTERS, stem + ".jpg")):
        return SITE + "assets/posters/" + stem + ".jpg"
    return ""


def load_episodes():
    with open(DATA, encoding="utf-8") as fh:
        data = json.load(fh)
    out = []
    for series in data.get("series", []):
        for ep in series.get("episodes", []):
            if not ep.get("id") or not ep.get("dateISO"):
                continue
            out.append(ep)
    return out


def feed_limit():
    """حد أقصى لعناصر الفيد من ملف ahmy-nafsak/feed.limit (مثلاً 1 وقت إعادة إضافة البوت للقناة)."""
    path = os.path.join(ROOT, "ahmy-nafsak", "feed.limit")
    try:
        with open(path, encoding="utf-8") as fh:
            n = int(fh.read().strip())
        return n if n > 0 else None
    except Exception:
        return None


def build():
    now = cairo_now()
    eps = [e for e in load_episodes() if publish_at(e["dateISO"]) <= now]
    eps.sort(key=lambda e: (e["dateISO"], e.get("id")), reverse=True)
    limit = feed_limit()
    if limit:
        eps = eps[:limit]

    items = []
    for ep in eps:
        link = SITE + "episodes.html#ep-" + ep["id"]
        desc = short(ep.get("caption"))
        poster = poster_url(ep)
        body = html.escape(desc + "\n" + ep["video"] if ep.get("video") else desc)
        media = ('\n      <media:thumbnail url="%s" />' % poster) if poster else ""
        enclosure = ""
        if ep.get("video"):
            enclosure = '\n      <enclosure url="%s" type="video/mp4" length="0" />' % html.escape(ep["video"])
        items.append("""    <item>
      <title>%s</title>
      <link>%s</link>
      <guid isPermaLink="false">ahmy-nafsak-%s</guid>
      <pubDate>%s</pubDate>
      <description>%s</description>%s%s
    </item>""" % (html.escape(ep["title"]), link, ep["id"], rfc822(ep["dateISO"]), body, enclosure, media))

    newest = rfc822(eps[0]["dateISO"]) if eps else now
    now = cairo_now().strftime("%a, %d %b %Y %H:%M:%S %z")
    xml = """<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:media="http://search.yahoo.com/mrss/">
  <channel>
    <title>%s</title>
    <link>%s</link>
    <description>%s</description>
    <language>ar</language>
    <lastBuildDate>%s</lastBuildDate>
    <pubDate>%s</pubDate>
    <ttl>60</ttl>
    <generator>ams tools/build_feed.py</generator>
    <atom:link href="%sfeed.xml" rel="self" type="application/rss+xml" />
    <image>
      <url>%sassets/og.png</url>
      <title>%s</title>
      <link>%s</link>
    </image>
%s
  </channel>
</rss>
""" % (html.escape(CHANNEL_TITLE), SITE, html.escape(CHANNEL_DESC), now, newest, SITE, SITE,
       html.escape(CHANNEL_TITLE), SITE, "\n".join(items))

    # تحقق ذاتي: ما نكتبش فيد مش سليم أبدًا
    import xml.etree.ElementTree as ET
    try:
        root = ET.fromstring(xml.encode("utf-8"))
    except ET.ParseError as exc:
        raise SystemExit("feed self-check failed: not well-formed XML: %s" % exc)
    channel = root.find("channel")
    built = channel.findall("item") if channel is not None else []
    if len(built) != len(items):
        raise SystemExit("feed self-check failed: item count mismatch")
    for item in built:
        for tag in ("title", "link", "guid", "pubDate", "description"):
            if not (item.findtext(tag) or "").strip():
                raise SystemExit("feed self-check failed: item missing <%s>" % tag)
    print("feed self-check ok (%d items)" % len(built))

    if os.path.exists(OUT):
        with open(OUT, encoding="utf-8") as fh:
            old = fh.read()
        strip = lambda t: re.sub(r"<lastBuildDate>.*?</lastBuildDate>", "", t)
        if strip(old) == strip(xml):
            print("feed unchanged (%d items)" % len(items))
            return

    with open(OUT, "w", encoding="utf-8") as fh:
        fh.write(xml)
    print("feed: %d items -> %s" % (len(items), OUT))


if __name__ == "__main__":
    build()

# ملاحظة: أي تعديل في الملف ده أو في ahmy-queue/data.json بيعيد بناء الفيد أوتوماتيك

# تجربة تشغيل الـworkflow بعد ضبط feed.limit (2026-12-21)
