#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""tests/fb_graph_sync_test.py — اختبار سحب البوستات من Graph API ومنع التكرار

بيشتغل من غير شبكة ومن غير توكن: بيستخدم رد Graph API محفوظ في
tests/fixtures/fb_posts.json، وبيشتغل على نسخة مؤقتة من ملفات البيانات
(مش على data/ الحقيقية).

    python3 tests/fb_graph_sync_test.py

اللي بيتأكد منه:
1) السكربت بيقرا بوستات وبيحوّلها للصيغة الصح (العنوان = أول سطر، النص زي ما هو،
   التاريخ بتوقيت القاهرة +02:00، اللينك من Graph API).
2) منع التكرار: بوست موجود في news.json، وبوست مسجل في news_log.json، وبوست محجوز
   في طابور المراجعة — كلهم بيتجاهلوا.
3) الدمج بيضيف بس: كل الأخبار القديمة زي ما هي، مفيش تكرار، والـinbox بيتفضى.
4) تشغيل تاني بنفس البوستات: صفر جديد.
5) لينك بوست من صفحة تانية بيترفض، ولينك صفحته (بالصيغتين) بيتقبل.
"""
import json, os, shutil, subprocess, sys, tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SCRIPTS = os.path.join(ROOT, "scripts")
FIXTURE = os.path.join(ROOT, "tests", "fixtures", "fb_posts.json")
PASS, FAIL = [], []


def check(name, cond, detail=""):
    (PASS if cond else FAIL).append(name)
    print(("✅ " if cond else "❌ ") + name + ((" — " + detail) if detail and not cond else ""))


def run(script_args, tmp):
    env = dict(os.environ)
    env.pop("FB_PAGE_TOKEN", None)
    env.pop("MB_KV_API", None)
    env.pop("MB_KV_TOKEN", None)
    return subprocess.run(
        [sys.executable, os.path.join(SCRIPTS, "fb_graph_sync.py")] + script_args,
        cwd=ROOT, capture_output=True, text=True, env=env, timeout=120)


def main():
    tmp = tempfile.mkdtemp(prefix="fb-sync-test-")
    data = os.path.join(tmp, "data")
    os.makedirs(data)
    news_path = os.path.join(data, "news.json")
    log_path = os.path.join(data, "news_log.json")
    inbox = os.path.join(data, "news_inbox.json")

    old_news = [
        {"id": "fb-1583597927130011", "title": "نماذج مشرفة من أبناء أبوخليفة", "body": "قديم",
         "image": "", "url": "https://www.facebook.com/qaryetabokhalifa/posts/1583597927130011/",
         "source_name": "مباشر من أبوخليفة", "source_tier": "official_page", "byline": "منشور",
         "published_at": "2026-12-08T07:40:36+02:00", "added_at": "2026-12-08T13:10:52+02:00",
         "status": "published", "also_reported_by": []},
        {"id": "jobs-ministry-labor-security-1000-20261219", "title": "خبر وزارة العمل",
         "body": "خبر مش من فيسبوك", "image": "assets/img/news/x.jpg", "url": "news-x.html",
         "source_name": "وزارة العمل", "source_tier": "official", "byline": "بقلم إبراهيم خلف",
         "published_at": "2026-12-19T10:00:00+02:00", "added_at": "2026-12-19T10:05:00+02:00",
         "status": "published", "also_reported_by": []},
    ]
    old_log = [{"id": "fb-1120459634320511", "url": "https://www.facebook.com/reel/1120459634320511/",
                "title": "قديم", "published_at": "2026-12-08T03:57:00+02:00",
                "added_at": "2026-12-08T04:03:18+02:00", "source": "facebook.com/qaryetabokhalifa"}]
    json.dump(old_news, open(news_path, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    json.dump(old_log, open(log_path, "w", encoding="utf-8"), ensure_ascii=False, indent=1)

    base = ["--fixture", FIXTURE, "--news", news_path, "--log", log_path, "--out", inbox]

    # ---------------------------------------------------------------- 1) dry-run
    r = run(base + ["--dry-run"], tmp)
    out = r.stdout + r.stderr
    check("dry-run بينجح", r.returncode == 0, out[-400:])
    check("اتقرأ 5 بوست من الصفحة", "اتقرأ من الصفحة: 5 بوست" in out, out[-400:])
    check("جديد 2 بس", "جديد: 2" in out, out[-400:])
    check("dry-run مبيكتبش inbox", not os.path.exists(inbox))
    check("dry-run مبيكتبش news.json", json.load(open(news_path, encoding="utf-8")) == old_news)

    # ---------------------------------------------------------------- 2) يكتب inbox
    r = run(base, tmp)
    out = r.stdout + r.stderr
    check("التشغيل العادي بينجح", r.returncode == 0, out[-400:])
    items = json.load(open(inbox, encoding="utf-8"))
    check("inbox فيه 2 عنصر", len(items) == 2, str(len(items)))
    ids = sorted(x["id"] for x in items)
    check("الـids صح", ids == ["fb-1595700309253106", "fb-1597071969115940"], str(ids))
    a = next(x for x in items if x["id"] == "fb-1597071969115940")
    check("العنوان = أول سطر", a["title"].startswith("🕊️ إنا لله"), a["title"][:40])
    check("النص زي ما هو (فيه كل السطور)", a["body"].count("\n") == 2, repr(a["body"][:60]))
    check("التاريخ بتوقيت القاهرة", a["published_at"] == "2026-12-20T02:28:16+02:00", a["published_at"])
    check("اللينك من Graph API", a["url"] == "https://www.facebook.com/1597245509098586/posts/1597071969115940",
          a["url"])
    check("البوست اللي من غير نص اتجاهل", any("بوست من غير نص" in l for l in out.splitlines()))

    # ---------------------------------------------------------------- 3) الدمج (في نفس العملية، بطابور وهمي)
    sys.path.insert(0, SCRIPTS)
    import types
    stub = types.ModuleType("queue_store")
    held = [{"id": "fb-1111111111111111", "title": "محجوز للمراجعة"}]
    stub.is_configured = lambda: True
    stub.read_queue = lambda: list(held)
    stub.write_queue = lambda items, **kw: None
    stub.add_items = lambda items, **kw: None
    sys.modules["queue_store"] = stub
    import news_page_sync
    news_page_sync.NEWS = news_path
    news_page_sync.LOG = log_path
    news_page_sync.SYNC_LOG = os.path.join(tmp, "NEWS-SYNC-LOG.md")
    before = json.load(open(news_path, encoding="utf-8"))
    rc = news_page_sync.add(inbox)
    after = json.load(open(news_path, encoding="utf-8"))
    check("الدمج ضاف 2", isinstance(rc, dict) and rc.get("added") == 2, str(rc))
    check("مفيش حجز ولا تجاهل في الدمج", rc.get("held") == 0 and rc.get("skipped") == 0, str(rc))
    old_by_id = {x["id"]: x for x in before}
    after_by_id = {x["id"]: x for x in after}
    check("كل خبر قديم زي ما هو", all(after_by_id.get(k) == v for k, v in old_by_id.items()))
    check("العدد بقى 4", len(after) == 4, str(len(after)))
    check("مفيش تكرار في الفيد", len({x["id"] for x in after}) == len(after))
    check("الـinbox اتفضى", json.load(open(inbox, encoding="utf-8")) == [])
    new_ids = {x["id"] for x in after} - {x["id"] for x in before}
    check("الـids الجديدة صح", new_ids == {"fb-1597071969115940", "fb-1595700309253106"}, str(new_ids))
    log_now = json.load(open(log_path, encoding="utf-8"))
    check("news_log اتحدث", len(log_now) == 3, str(len(log_now)))

    # ---------------------------------------------------------------- 4) تشغيل تاني = صفر جديد
    r = run(base + ["--dry-run"], tmp)
    out = r.stdout + r.stderr
    check("تشغيل تاني: جديد 0", "جديد: 0" in out, out[-400:])
    check("تشغيل تاني مبيكتبش حاجة", json.load(open(news_path, encoding="utf-8")) == after)

    # ---------------------------------------------------------------- 5) منع التكرار ضد الطابور
    r = run(base + ["--dry-run"], tmp)
    check("منع التكرار شغال حتى مع طابور مش مربوط", "طابور المراجعة" in (r.stdout + r.stderr))

    # ---------------------------------------------------------------- 6) اللينك بتاع صفحته بس
    check("لينك qaryetabokhalifa مقبول",
          news_page_sync.own_post("https://www.facebook.com/qaryetabokhalifa/posts/123/"))
    check("لينك id الصفحة مقبول",
          news_page_sync.own_post("https://www.facebook.com/1597245509098586/posts/1597071969115940"))
    check("لينك id الصفحة التاني مقبول",
          news_page_sync.own_post("https://www.facebook.com/306729716337524/posts/1597071969115940"))
    check("لينك صفحة تانية مرفوض",
          not news_page_sync.own_post("https://www.facebook.com/100057359864146/posts/1667282525193727/"))
    check("ريل مقبول", news_page_sync.own_post("https://www.facebook.com/reel/1456895976118985/"))

    # ---------------------------------------------------------------- 7) حماية: ممنوع يمسح خبر
    try:
        news_page_sync.assert_additive({"a": 1, "b": 2}, [{"id": "a"}])
        check("assert_additive بيرفض المسح", False)
    except SystemExit:
        check("assert_additive بيرفض المسح", True)

    shutil.rmtree(tmp, ignore_errors=True)
    print("\nالنتيجة: نجح %d · فشل %d" % (len(PASS), len(FAIL)))
    if FAIL:
        print("فشل: " + " · ".join(FAIL))
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
