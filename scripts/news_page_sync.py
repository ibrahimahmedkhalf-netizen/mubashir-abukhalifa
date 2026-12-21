#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""news_page_sync.py — يضيف منشورات صفحة «مباشر من أبوخليفة» على فيسبوك إلى data/news.json

قواعد إلزامية (متتفكش):
1) من صفحته هو بس: facebook.com/qaryetabokhalifa. أي لينك بره الصفحة دي مرفوض.
2) كل خبر بيفضل فيه لينك البوست نفسه وتاريخه، واسم المصدر ظاهر.
3) أي بوست فيه اتهام لشخص أو نشاط أو مسئول بالاسم → طابور المراجعة في Cloudflare KV (شوف scripts/queue_store.py)، مش للنشر.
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

import queue_store

CAIRO = timezone(timedelta(hours=2))
PAGE = "facebook.com/qaryetabokhalifa"
PAGE_URL_RE = re.compile(r"^https://(www\.|m\.)?facebook\.com/qaryetabokhalifa/(posts|videos|reel|photos)/", re.I)
REEL_RE = re.compile(r"^https://(www\.)?facebook\.com/reel/\d+/?$", re.I)
ACCUSATION_WORDS = [
    "اتهام", "متهم", "سرق", "حرامي", "فساد", "مرتشي", "رشوة", "نصب", "نصاب",
    "تحرش", "قتل", "جريمة", "بلطجة", "خان", "كذب", "مزور", "مزيفة",
]
NEWS = "data/news.json"


def _hidden_ids():
    """ids ممنوعة بأمر المالك (data/news_hidden.json) — أي إضافة أو بناء جديد يستبعدها."""
    try:
        import json as _json
        with open("data/news_hidden.json", encoding="utf-8") as f:
            return set(_json.load(f).get("ids", []))
    except Exception:
        return set()
LOG = "data/news_log.json"
# طابور المراجعة بقى في Cloudflare KV — بيتقرا ويتكتب من queue_store، مش ملف في المستودع
SYNC_LOG = "NEWS-SYNC-LOG.md"

# قاعدة إبراهيم (٨ ديسمبر ٢٠٢٦): أي بوست فيه اسم شخص كامل بيتحجز للمراجعة، مش بينشر تلقائيًا
NAME_TITLES = ["المهندس", "المهندسة", "الدكتور", "الدكتورة", "اللواء", "الأستاذ", "الأستاذة",
               "أ.ح", "الحاج", "الشيخ", "الكابتن", "العميد", "الرائد", "المحاسب", "المستشار", "الأنبا"]
FIRST_NAMES = {"محمد", "أحمد", "محمود", "مصطفى", "إبراهيم", "ابراهيم", "كريم", "أشرف", "علي",
               "حسن", "حسين", "السيد", "سيد", "عبدالله", "عبد", "طارق", "خالد", "يوسف", "عمرو",
               "أيمن", "ايمن", "هشام", "وليد", "شريف", "رضا", "سامي", "جمال", "صابر", "فتحي",
               "ناصر", "منى", "نادية", "جيهان", "لمياء", "عزة", "هدى", "سعاد", "فاطمة", "أمل",
               "امل", "رانيا", "دعاء", "شيماء", "ضياء", "صلاح", "مدحت", "ياسر", "علاء", "عصام"}
SITE_RE = re.compile(r"^https://ibrahimahmedkhalf-netizen\.github\.io/mubashir-abukhalifa/", re.I)
ARABIC_TOKEN = re.compile(r"^[\u0621-\u064A]{2,}$")


def looks_like_full_name(text):
    """يرجّع الأسماء الكاملة اللي لقاها في النص (اسم شخص كامل = اسمين على الأقل)."""
    toks = [t for t in re.split(r"\s+", text or "") if t]
    clean = [re.sub(r"[^\u0621-\u064A\s]", "", t) for t in toks]
    hits = []
    for i, t in enumerate(clean):
        if t in NAME_TITLES:
            nxt = [x for x in clean[i + 1:i + 3] if ARABIC_TOKEN.match(x)]
            if len(nxt) >= 2:
                hits.append(" ".join([t] + nxt))
        elif t in FIRST_NAMES:
            nxt = [x for x in clean[i + 1:i + 3] if ARABIC_TOKEN.match(x)]
            if len(nxt) == 2:
                hits.append(" ".join([t] + nxt))
    return sorted(set(hits))


def snapshot(items):
    return {n.get("id"): json.dumps(n, ensure_ascii=False, sort_keys=True) for n in items}


def assert_additive(before, after_items):
    """قاعدة إلزامية: ممنوع أي خبر قديم يتغير أو يختفي."""
    after = snapshot(after_items)
    missing = [k for k in before if k not in after]
    changed = [k for k in before if k in after and after[k] != before[k]]
    if missing or changed:
        raise SystemExit("STOP: العملية كانت هتمسح أو تغيّر خبر موجود. مختفي: %s | متغير: %s" % (missing, changed))


def log_run(added, held, total_before, total_after):
    stamp = datetime.now(CAIRO).strftime("%Y-%m-%d %H:%M")
    line = "- %s (القاهرة) — اتضاف %d · اتحجز للمراجعة %d · الفيد قبل %d وبعد %d · المصدر: %s\n" % (
        stamp, added, held, total_before, total_after, PAGE)
    if not os.path.exists(SYNC_LOG):
        with open(SYNC_LOG, "w", encoding="utf-8") as f:
            f.write("# سجل مزامنة أخبار صفحة مباشر من أبوخليفة\n\n"
                    "كل تشغيل تلقائي بيتسجل هنا بسطر: التاريخ والوقت، عدد الأخبار اللي اتضافت، "
                    "وعدد الفيد قبل وبعد. الملف ده إضافي بس — مفيش حاجة بتتشال منه.\n\n")
    with open(SYNC_LOG, "a", encoding="utf-8") as f:
        f.write(line)
    print("اتسجل في %s: %s" % (SYNC_LOG, line.strip()))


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
    bad = [n.get("id") for n in news
           if not (own_post(n.get("url")) or SITE_RE.match(n.get("url") or "")) or not n.get("published_at")]
    print("OK: %d خبر، JSON صالح" % len(news))
    if bad:
        print("FAIL: خبر بلينك أو تاريخ مش مظبوط: %s" % bad)
        return 1
    return 0


def add(inbox_path, dry_run=False):
    inbox = load(inbox_path, [])
    news = load(NEWS, [])
    log = load(LOG, [])
    queue = queue_store.read_queue()
    have = {n.get("id") for n in news} | {q.get("id") for q in queue}
    added, held, skipped, new_held = [], [], [], []
    hidden = _hidden_ids()
    for it in inbox:
        pid = (it.get("id") or "").strip()
        if pid and pid in hidden:
            skipped.append((pid, "في قائمة الاستبعاد (news_hidden.json)"))
            continue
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
        names = looks_like_full_name(title + " " + body)
        if names:
            rec["status"] = "pending"
            rec["reason"] = "فيه اسم شخص كامل: " + "، ".join(names[:3])
            queue.insert(0, rec)
            new_held.append(rec)
            held.append((pid, rec["reason"]))
            continue
        hits = looks_accusatory(title + " " + body)
        if hits:
            rec["status"] = "pending"
            rec["reason"] = "فيه اتهام أو شكوى بكلام زي: " + "، ".join(hits[:4])
            queue.insert(0, rec)
            new_held.append(rec)
            held.append((pid, rec["reason"]))
            continue
        news.append(rec)
        log.append({"id": pid, "url": url, "title": title, "published_at": when,
                    "added_at": rec["added_at"], "source": PAGE})
        added.append(pid)
    news.sort(key=lambda n: n.get("published_at") or "", reverse=True)
    before = snapshot(load(NEWS, []))
    assert_additive(before, news)
    if not dry_run:
        save(NEWS, news)
        save(LOG, log)
        queue_store.write_queue(new_held)
        save(inbox_path, [])
    print("الفيد قبل: %d | بعد: %d | اتضاف: %d | اتحجز للمراجعة: %d | اتجاهل: %d"
          % (len(before), len(news), len(added), len(held), len(skipped)))
    for a in added:
        print("  + " + a)
    for h in held:
        print("  ! مراجعة %s — %s" % h)
    for s in skipped:
        print("  - تجاهل %s — %s" % s)
    return {"added": len(added), "held": len(held), "skipped": len(skipped),
            "before": len(before), "after": len(news)}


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
    ap.add_argument("--log-run", action="store_true", help="يسجل سطر في NEWS-SYNC-LOG.md")
    a = ap.parse_args()
    if a.check:
        sys.exit(check())
    if a.remove:
        sys.exit(remove(a.remove))
    rc = add(a.inbox, a.dry_run)
    if isinstance(rc, dict):
        if a.log_run:
            log_run(rc["added"], rc["held"], rc["before"], rc["after"])
        rc = 0
    sys.exit(rc)
