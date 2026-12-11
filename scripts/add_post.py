#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""إضافة خبر (أو كذا خبر) من بوستات الصفحات الرسمية.

خبر واحد:
  python3 scripts/add_post.py --page unit-abukhalifa --title "العنوان" --body "النص" \
      --raw-file /tmp/post.txt [--url https://facebook.com/...] [--image assets/img/news/x.jpg] [--publish]

كذا خبر من صورة واحدة (سكرين شوت تايم لاين فيه كذا بوست):
  python3 scripts/add_post.py --batch /tmp/posts.json
  ملف JSON: قائمة، كل عنصر {"page": "unit-abukhalifa", "title": "...", "body": "...",
                            "raw": "نص البوست زي ما هو", "url": "...", "published_at": "2026-12-07T10:00:00+02:00"}

الافتراضي: الكتابة في طابور المراجعة في Cloudflare KV (شوف scripts/queue_store.py). --publish يكتب في data/news.json.
--raw-file / raw إجباري: أصل البوست لازم يتحفظ في raw_text للشفافية والمراجعة.
"""
import argparse, json, os, sys
from datetime import datetime, timedelta, timezone

import queue_store

CAIRO = timezone(timedelta(hours=2))
BYLINE = "بقلم إبراهيم خلف · مباشر من أبوخليفة"
LOGO = "assets/img/logo-primary-256.png"
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
QUEUE_REASON = "خبر من صفحة رسمية — محتاج مراجعة"


def publish_allowed():
    """النشر مقفول افتراضيًا: لازم data/news_settings.json يقول publish_enabled = true."""
    try:
        with open(os.path.join(ROOT, "data", "news_settings.json"), encoding="utf-8") as f:
            return bool(json.load(f).get("publish_enabled"))
    except Exception:
        return False


def load(path, default):
    try:
        with open(path, encoding="utf-8") as f:
            return json.load(f)
    except Exception:
        return default


def save(path, data):
    with open(path, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=1)


def pages_index():
    return {p["id"]: p for p in load(os.path.join(ROOT, "data", "news_pages.json"), {"pages": []})["pages"]}


def build(page_id, title, body, raw, url="", image="", published_at=None, via="post-cli", stamp=None):
    pages = pages_index()
    page = pages.get(page_id)
    if not page:
        sys.exit("صفحة غير معروفة: %s. المتاح: %s" % (page_id, ", ".join(pages)))
    if not (title or "").strip():
        sys.exit("خبر من غير عنوان: %s" % (raw or "")[:60])
    if not (raw or "").strip():
        sys.exit("خبر من غير نص البوست الأصلي: %s" % title[:60])
    now = datetime.now(CAIRO)
    published_at = published_at or now.isoformat()
    return {
        "id": "post-" + (stamp or now.strftime("%Y%m%d%H%M%S")) + "-" + page_id.split("-")[0],
        "title": title.strip(),
        "body": (body or "").strip(),
        "raw_text": raw.strip(),
        "image": image or "",
        "source_name": page["name"],
        "source_kind": "facebook_page",
        "source_tier": "official_page",
        "url": (url or "").strip(),
        "url_kind": "facebook" if (url or "").strip() else "",
        "published_at": published_at,
        "fetched_at": now.isoformat(),
        "place": page.get("place", "abukhalifa"),
        "status": "published",
        "badge": "official",
        "byline": BYLINE,
        "logo": LOGO,
        "via": via,
    }


def existing_keys():
    """بصمات الأخبار الموجودة (المراجعة + المنشور) عشان البوست اللي يتكرر ما يتضافش تاني."""
    keys = set()
    existing = load(os.path.join(ROOT, "data", "news.json"), []) + queue_store.read_queue()
    for it in existing:
        raw = (it.get("raw_text") or "").strip()
        if raw:
            keys.add(raw[:120])
        if it.get("title"):
            keys.add("t:" + it["title"].strip())
    return keys


def dedupe(items):
    keys = existing_keys()
    keep, skipped = [], []
    for it in items:
        raw = it["raw_text"][:120]
        if raw in keys or ("t:" + it["title"]) in keys:
            skipped.append(it)
            continue
        keys.add(raw)
        keys.add("t:" + it["title"])
        keep.append(it)
    return keep, skipped


def write(items, publish):
    if publish:
        path = os.path.join(ROOT, "data", "news.json")
        save(path, items + load(path, []))
        return "data/news.json"
    for it in items:
        it["status"] = "pending"
        it["reason"] = QUEUE_REASON
    rev = queue_store.write_queue(items + queue_store.read_queue())
    return "طابور المراجعة في KV (%s، rev %d)" % (queue_store.queue_path(), rev)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--batch", help="ملف JSON فيه قائمة أخبار")
    ap.add_argument("--page")
    ap.add_argument("--title")
    ap.add_argument("--body", default="")
    ap.add_argument("--raw-file")
    ap.add_argument("--url", default="")
    ap.add_argument("--image", default="")
    ap.add_argument("--published-at", default="")
    ap.add_argument("--publish", action="store_true", help="نشر مباشر بدل الحفظ في المراجعة")
    a = ap.parse_args()

    publish = a.publish and publish_allowed()
    if a.publish and not publish:
        print("النشر متوقف في data/news_settings.json — الخبر بيتحفظ في المراجعة بدل النشر.")

    if a.batch:
        with open(a.batch, encoding="utf-8") as f:
            rows = json.load(f)
        if not rows:
            sys.exit("الملف فاضي")
        items = []
        stamp = datetime.now(CAIRO).strftime("%Y%m%d%H%M")
        for i, r in enumerate(rows):
            items.append(build(r.get("page", ""), r.get("title", ""), r.get("body", ""), r.get("raw", ""),
                               r.get("url", ""), r.get("image", ""), r.get("published_at"),
                               via="screenshot", stamp="%s%02d" % (stamp, i)))
        items, skipped = dedupe(items)
        if skipped:
            print("اتخطى %d خبر مكرر:" % len(skipped))
            for it in skipped:
                print(" - %s | %s" % (it["source_name"], it["title"]))
        if not items:
            print("مفيش أخبار جديدة — كل اللي في الملف موجود عندنا بالفعل.")
            return
        where = write(items, publish)
        print("%d خبر اتحفظوا في %s" % (len(items), where))
        for it in items:
            print(" - %s | %s" % (it["source_name"], it["title"]))
        return

    if not (a.page and a.title):
        sys.exit("لازم --page و --title (أو --batch)")
    raw = ""
    if a.raw_file:
        with open(a.raw_file, encoding="utf-8") as f:
            raw = f.read().strip()
    item = build(a.page, a.title, a.body, raw, a.url, a.image, a.published_at or None)
    keep, skipped = dedupe([item])
    if skipped:
        print("الخبر ده موجود عندنا بالفعل — مكرر. اتخطى.")
        return
    write(keep, publish)
    print("%s: %s" % ("اتنشر" if publish else "اتحفظ في المراجعة", item["title"]))
    print("المصدر: %s | %s" % (item["source_name"], item["published_at"]))


if __name__ == "__main__":
    main()
