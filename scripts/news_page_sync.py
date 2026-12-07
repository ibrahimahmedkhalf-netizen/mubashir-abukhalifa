#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""news_page_sync.py — يضيف منشورات صفحة «مباشر من أبوخليفة» على فيسبوك إلى data/news.json

قواعد إلزامية (متتفكش):
1) من صفحته هو بس: facebook.com/qaryetabokhalifa. أي لينك بره الصفحة دي مرفوض.
2) كل خبر بيفضل فيه لينك البوست نفسه وتاريخه، واسم المصدر ظاهر.
3) أي بوست فيه اتهام لشخص أو نشاط أو مسئول بالاسم → data/news_queue.json (مراجعة)، مش للنشر.
4) ممنوع إعادة الصياغة: النص بيتنقل زي ما هو. العنوان = أول سطر من البوست.
5) كل خبر بيتسجل في data/news_log.json بلينكه ووقت إضافته.
6) شيل أي خبر = مسحه من news.json و news_log.json في كوميت واحد (--remove).

الاستخدام:
  python3 scripts/news_page_sync.py --inbox data/news_inbox.json
  python3 scripts/news_page_sync.py --check
  python3 scripts/news_page_sync.py --remove fb-1699594168491854

صيغة data/news_inbox.json: مصفوفة من
  {"id": "fb-<post id>", "url": "https://www.facebook.com/reel/<id>/",
   "title": "أول سطر من البوست", "body": "باقي النص زي ما هو",
   "image": "assets/img/news/<id>.jpg" أو "",
   "published_at": "2026-12-07T10:52:00+02:00"}
"""
import argparse, json, os, re, sys
from datetime import datetime, timezone, timedelta

CAIRO = timezone(timedelta(hours=2))
PAGE = "facebook.com/qaryetabokhalifa"
PAGE_URL_RE = re.compile(r"^https://(www\.|m\.)?facebook\.com/qaryetabokhalifa/(posts|videos|reel|photos)/", re.I)
REEL_RE = re.compile(r"^https://(www\.)?facebook\.com/reel/\d+/?$", re.I)
ACCUSATION_WORDS = [
    "اتهام", "متهم", "سرق", "حرامي", "فساد", "مرتشي", "رشوة", "نصب", "نصاب",
    "تحرش", "قتل", "جريمة", "بلطجة", "تهديد", "شكوى", "بيشتكي", "خان", "كذب",
    "مخالف", "مخالفة", "غرامة", "قضية", "محضر", "بلاغ",
]
NEWS = "data/news.json"
LOG = "data/news_log.json"
QUEUE = "data/news_queue.json"


def load(path, default):
    try:
        with open(path, encoding="utf-8") as f:
            return json.load(f)
    except Exception:
        return default


def save(path, obj):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w", encoding="utf-8") as f:
        json.dump(obj, f, ensure_ascii=False, indent=1)
        f.write("\n")


def own_post(url):
    return bool(PAGE_URL_RE.match(url or "") or REEL_RE.match(url or ""))


def looks_accusatory(text):
    t = text or ""
    return [w for w in ACCUSATION_WORDS if w in t]


def check():
    news = load(NEWS, None)
    if not isinstance(news, list):
        print("FAIL: data/news.json مش مصفوفة صالحة")
        return 1
    bad = [n.get("id") for n in news if not own_post(n.get("url")) or not n.get("published_at")]
    print("OK: %d خبر، JSON صالح" % len(news))
    if bad:
        print("FAIL: خبر بلينك أو تاريخ مش مظبوط: %s" % bad)
        return 1
    return 0


def add(inbox_path, dry_run=False):
    inbox = load(inbox_path, [])
    news = load(NEWS, [])
    log = load(LOG, [])
    queue = load(QUEUE, [])
    have = {n.get("id") for n in news} | {q.get("id") for q in queue}
    added, held, skipped = [], [], []
    for it in inbox:
        pid = (it.get("id") or "").strip()
        url = (it.get("url") or "").strip()
        title = (it.get("title") or "").strip()
        body = (it.get("body") or "").strip()
        when = (it.get("published_at") or "").strip()
        if not pid or not url or not title or not when:
            skipped.append((pid or url or "?", "ناقص بيانات"))
            continue
        if not own_post(url):
            skipped.append((pid, "مش من صفحته"))
            continue
        if pid in have:
            skipped.append((pid, "مضاف قبل كده"))
            continue
        try:
            datetime.fromisoformat(when)
        except Exception:
            skipped.append((pid, "تاريخ مش مفهوم"))
            continue
        rec = {
            "id": pid, "title": title, "body": body, "image": it.get("image") or "",
            "url": url, "source_name": "مباشر من أبوخليفة", "source_tier": "official_page",
            "byline": "منشور من صفحة مباشر من أبوخليفة على فيسبوك",
            "published_at": when, "added_at": datetime.now(CAIRO).isoformat(timespec="seconds"),
            "status": "published", "also_reported_by": [],
        }
        hits = looks_accusatory(title + " " + body)
        if hits:
            rec["status"] = "pending"
            rec["reason"] = "فيه اتهام أو شكوى بكلام زي: " + "، ".join(hits[:4])
            queue.insert(0, rec)
            held.append((pid, rec["reason"]))
            continue
        news.append(rec)
        log.append({"id": pid, "url": url, "title": title, "published_at": when,
                    "added_at": rec["added_at"], "source": PAGE})
        added.append(pid)
    news.sort(key=lambda n: n.get("published_at") or "", reverse=True)
    if not dry_run:
        save(NEWS, news)
        save(LOG, log)
        save(QUEUE, queue)
        save(inbox_path, [])
    print("اتضاف: %d | اتحجز للمراجعة: %d | اتجاهل: %d" % (len(added), len(held), len(skipped)))
    for a in added:
        print("  + " + a)
    for h in held:
        print("  ! مراجعة %s — %s" % h)
    for s in skipped:
        print("  - تجاهل %s — %s" % s)
    return 0


def remove(item_id):
    news = [n for n in load(NEWS, []) if n.get("id") != item_id]
    log = [l for l in load(LOG, []) if l.get("id") != item_id]
    save(NEWS, news)
    save(LOG, log)
    print("اتشال %s — الفيد باقي %d خبر" % (item_id, len(news)))
    return 0


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--inbox", default="data/news_inbox.json")
    ap.add_argument("--check", action="store_true")
    ap.add_argument("--remove")
    ap.add_argument("--dry-run", action="store_true")
    a = ap.parse_args()
    if a.check:
        sys.exit(check())
    if a.remove:
        sys.exit(remove(a.remove))
    sys.exit(add(a.inbox, a.dry_run))
