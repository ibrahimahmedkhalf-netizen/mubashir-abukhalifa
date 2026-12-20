#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""fb_graph_sync.py — سحب منشورات صفحة «مباشر من أبوخليفة» من Facebook Graph API

بدل ما حد يفتح الصفحة في متصفح ويقرا البوستات (scraping)، السكربت ده بيقراها من
Graph API بتوكن الصفحة الدايم، وبيجهّز data/news_inbox.json بنفس الصيغة اللي
scripts/news_page_sync.py بيقراها، وبيعمل منع تكرار على:
    data/news.json  +  data/news_log.json  +  طابور المراجعة في Cloudflare KV (لو الإعدادات موجودة)

قواعد ثابتة:
1) من صفحته هو بس (page id ثابت). أي بوست من صفحة تانية بيترفض.
2) النص بيتنقل زي ما هو — ممنوع إعادة الصياغة. العنوان = أول سطر من البوست.
3) السكربت بيضيف بس: مبيحذفش ومبيعدّلش أي خبر موجود، ومبيلمسش main ولا بينشر لوحده
   إلا لما يتنادى بـ --merge (ونفس قواعد news_page_sync بتتنفذ: أسماء كاملة/اتهامات
   بتتحجز للمراجعة في الطابور).
4) التوكن مبيتطبعش ولا بيتكتب في أي ملف جوه المستودع: بيتقرا من متغير بيئة أو من
   ملف خاص بره المستودع.

الاستخدام:
    FB_PAGE_TOKEN=... python3 scripts/fb_graph_sync.py --dry-run
    FB_PAGE_TOKEN=... python3 scripts/fb_graph_sync.py --merge --log-run
    python3 scripts/fb_graph_sync.py --fixture tests/fixtures/fb_posts.json --dry-run

الصيغة اللي بيطلّعها (نفس data/news_inbox.json):
    {"id": "fb-<post id>", "url": "https://www.facebook.com/...", "title": "أول سطر",
     "body": "النص زي ما هو", "image": "", "published_at": "2026-12-20T02:28:16+02:00"}
"""
import argparse, json, os, sys, urllib.error, urllib.parse, urllib.request
from datetime import datetime, timedelta, timezone

CAIRO = timezone(timedelta(hours=2))
DEFAULT_PAGE_ID = "306729716337524"   # مباشر من ابوخليفه
DEFAULT_API = "v27.0"
FIELDS = "id,created_time,message,permalink_url,full_picture,status_type"
NEWS = "data/news.json"
LOG = "data/news_log.json"
INBOX = "data/news_inbox.json"
TIMEOUT = 30


# ------------------------------------------------------------------ أدوات
def load(path, default):
    try:
        with open(path, encoding="utf-8") as f:
            return json.load(f)
    except Exception:
        return default


def save(path, obj):
    d = os.path.dirname(path)
    if d:
        os.makedirs(d, exist_ok=True)
    with open(path, "w", encoding="utf-8") as f:
        json.dump(obj, f, ensure_ascii=False, indent=1)
        f.write("\n")


def read_token(args):
    if args.token_file:
        try:
            with open(args.token_file, encoding="utf-8") as f:
                return f.read().strip()
        except OSError as e:
            raise SystemExit("مش قادر أقرا ملف التوكن: %s" % e)
    return (os.environ.get(args.token_env) or "").strip()


def strip_token(url):
    """بيشيل access_token من أي لينك (لينك paging بيجي فيه التوكن، وممنوع يتطبع أو يتسجل)."""
    if not url:
        return ""
    p = urllib.parse.urlsplit(url)
    q = [(k, v) for k, v in urllib.parse.parse_qsl(p.query) if k != "access_token"]
    return urllib.parse.urlunsplit((p.scheme, p.netloc, p.path, urllib.parse.urlencode(q), ""))


def graph_get(url, token):
    req = urllib.request.Request(url)
    req.add_header("Authorization", "Bearer " + token)
    req.add_header("Accept", "application/json")
    try:
        with urllib.request.urlopen(req, timeout=TIMEOUT) as r:
            return json.loads(r.read().decode("utf-8"))
    except urllib.error.HTTPError as e:
        body = ""
        try:
            body = e.read().decode("utf-8", "replace")
        except Exception:
            pass
        msg = ""
        try:
            msg = ((json.loads(body).get("error") or {}).get("message") or "").strip()
        except Exception:
            msg = body[:200].strip()
        raise SystemExit("Graph API رفض الطلب (HTTP %s): %s" % (e.code, msg or "من غير رسالة"))
    except Exception as e:
        raise SystemExit("مش قادر أوصل Graph API: %s" % e)


# ------------------------------------------------------------------ منع التكرار
def known_ids(news_path, log_path):
    """كل اللي اتنشر أو اتسجل أو محجوز للمراجعة — عشان مفيش بوست يتضاف مرتين."""
    ids = set()
    for item in load(news_path, []) or []:
        if isinstance(item, dict) and item.get("id"):
            ids.add(str(item["id"]))
    for item in load(log_path, []) or []:
        if isinstance(item, dict) and item.get("id"):
            ids.add(str(item["id"]))
    queue_note = "طابور المراجعة: مش مربوط (إعدادات KV مش موجودة)"
    try:
        sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
        import queue_store  # noqa: E402
        if queue_store.is_configured():
            q = queue_store.read_queue() or []
            ids |= {str(x.get("id")) for x in q if isinstance(x, dict) and x.get("id")}
            queue_note = "طابور المراجعة: %d عنصر" % len(q)
    except SystemExit:
        pass
    except Exception:
        pass
    return ids, queue_note


# ------------------------------------------------------------------ التحويل
def first_line(text):
    for line in (text or "").replace("\r\n", "\n").split("\n"):
        line = line.strip()
        if line:
            return line
    return ""


def to_item(post, page_id):
    """بوست من Graph API → عنصر inbox. بيرجع (عنصر, سبب_الرفض)."""
    pid = str(post.get("id") or "").strip()
    short = pid.split("_")[-1]
    if not short.isdigit():
        return None, "id مش مفهوم: %s" % (pid[:40] or "فاضي")
    msg = (post.get("message") or "").strip()
    if not msg:
        return None, "بوست من غير نص (%s)" % short
    url = (post.get("permalink_url") or "").strip() or (
        "https://www.facebook.com/%s/posts/%s" % (page_id, short))
    created = (post.get("created_time") or "").strip()
    try:
        when = datetime.strptime(created, "%Y-%m-%dT%H:%M:%S%z").astimezone(CAIRO)
    except Exception:
        return None, "تاريخ مش مفهوم (%s)" % short
    return {
        "id": "fb-" + short,
        "url": url,
        "title": first_line(msg),
        "body": msg,
        "image": "",
        "published_at": when.isoformat(timespec="seconds"),
    }, ""


# ------------------------------------------------------------------ السحب
def fetch_posts(page_id, token, api, limit, max_pages):
    url = "https://graph.facebook.com/%s/%s/posts?fields=%s&limit=%d" % (
        api, urllib.parse.quote(page_id, safe=""), FIELDS, limit)
    posts, pages = [], 0
    while url and pages < max_pages:
        data = graph_get(url, token)
        if data.get("error"):
            raise SystemExit("Graph API رجّع خطأ: %s" % (data["error"].get("message") or ""))
        posts.extend(data.get("data") or [])
        url = strip_token((data.get("paging") or {}).get("next") or "")
        pages += 1
    return posts


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--page-id", default=os.environ.get("FB_PAGE_ID") or DEFAULT_PAGE_ID)
    ap.add_argument("--api-version", default=os.environ.get("FB_API_VERSION") or DEFAULT_API)
    ap.add_argument("--token-env", default="FB_PAGE_TOKEN")
    ap.add_argument("--token-file")
    ap.add_argument("--limit", type=int, default=25)
    ap.add_argument("--max-pages", type=int, default=3)
    ap.add_argument("--out", default=INBOX)
    ap.add_argument("--news", default=NEWS)
    ap.add_argument("--log", default=LOG)
    ap.add_argument("--fixture", help="رد Graph API محفوظ في ملف (اختبار من غير شبكة)")
    ap.add_argument("--merge", action="store_true", help="يدمج الجديد في news.json بنفس قواعد news_page_sync")
    ap.add_argument("--log-run", action="store_true", help="يسجل سطر في NEWS-SYNC-LOG.md (مع --merge)")
    ap.add_argument("--dry-run", action="store_true", help="يقرا ويحسب بس: مفيش كتابة ولا دمج")
    a = ap.parse_args()

    if a.fixture:
        raw = load(a.fixture, None)
        if not isinstance(raw, dict) or "data" not in raw:
            raise SystemExit("الملف %s مش رد Graph API صالح (لازم فيه data)" % a.fixture)
        posts = raw.get("data") or []
        source = "fixture: %s" % a.fixture
    else:
        token = read_token(a)
        if not token:
            raise SystemExit(
                "مفيش توكن صفحة. حط التوكن الدايم في متغير البيئة %s أو مرّره في ملف بـ --token-file.\n"
                "مفيش أي حاجة اتكتبت." % a.token_env)
        posts = fetch_posts(a.page_id, token, a.api_version, a.limit, a.max_pages)
        source = "Graph API %s · صفحة %s" % (a.api_version, a.page_id)

    known, queue_note = known_ids(a.news, a.log)
    new, skipped, seen = [], [], set()
    for p in posts:
        item, why = to_item(p, a.page_id)
        if not item:
            skipped.append(why)
            continue
        if item["id"] in known or item["id"] in seen:
            skipped.append("%s — مضاف قبل كده" % item["id"])
            continue
        seen.add(item["id"])
        new.append(item)

    new.sort(key=lambda x: x["published_at"])
    print("المصدر: %s" % source)
    print("اتقرأ من الصفحة: %d بوست · جديد: %d · اتجاهل: %d" % (len(posts), len(new), len(skipped)))
    print("منع التكرار على: %s | %s" % (a.news, a.log))
    print(queue_note)
    for it in new:
        print("  + %s  %s  %s" % (it["id"], it["published_at"], it["title"][:70]))
    for s in skipped:
        print("  - %s" % s)

    if a.dry_run:
        print("dry-run: مفيش أي كتابة ولا دمج.")
        return 0

    if not new:
        print("مفيش جديد — مش هكتب inbox فاضي فوق اللي موجود.")
        return 0

    save(a.out, new)
    print("اتكتب %s (%d عنصر)" % (a.out, len(new)))

    if a.merge:
        sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
        import news_page_sync  # noqa: E402
        rc = news_page_sync.add(a.out)
        if isinstance(rc, dict) and a.log_run:
            news_page_sync.log_run(rc["added"], rc["held"], rc["before"], rc["after"])
    return 0


if __name__ == "__main__":
    sys.exit(main())
