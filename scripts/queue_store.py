#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""queue_store.py — طابور المراجعة (data/news_queue.json) بقى في Cloudflare KV.

ليه: الطابور مش لازم يكون مكشوف على الموقع، فاتنقل من المستودع لـKV (شوف worker/src/kv.js).
الوركر بيقراه ويكتبه للوحة الإدارة، والسكربتات هنا بتكتب في نفس المكان بالظبط.

مفيش أي سر في المستودع. الإعداد وقت التشغيل بس، من متغيرين بيئة:

    MB_KV_API    = https://api.cloudflare.com/client/v4/accounts/<account>/storage/kv/namespaces/<namespace>
    MB_KV_TOKEN  = توكن Cloudflare بصلاحية Workers KV Edit

لو المتغيرين مش موجودين، أي سكربت محتاج الطابور بيقف برسالة واضحة، ومبيكتبش ملف محلي —
عشان محدش يفتكر إن الحجز اتحفظ وهو ضايع.

المفتاح زي الوركر بالظبط: file:data/news_queue.json و file:data/news_queue.json:rev.
و MB_KV_QUEUE_PATH بيغيّر المفتاح (للاختبار على مفتاح تجريبي بس).

ملاحظتين مهمين عن KV:
1) الكتابة بتاخد من ثواني لحد حوالي دقيقة عشان تنتشر. القراءة بعد الكتابة على طول
   ممكن ترجّع القيمة القديمة، فمتحسبش القراءة الفورية حكم على إن الكتابة فشلت.
2) مفيش قفل: اللي بيكتب الاخير بيكسب. لو حد بيعدّل في اللوحة في نفس اللحظة،
   خلي التشغيلين بينهم دقيقة، وبعدها راجع اللوحة.
"""
import json, os, sys, time, urllib.error, urllib.parse, urllib.request

DEFAULT_PATH = "data/news_queue.json"
ENV_API = "MB_KV_API"
ENV_TOKEN = "MB_KV_TOKEN"
ENV_PATH = "MB_KV_QUEUE_PATH"
TIMEOUT = 30


def queue_path():
    return (os.environ.get(ENV_PATH) or DEFAULT_PATH).strip()


def _api():
    api = (os.environ.get(ENV_API) or "").strip().rstrip("/")
    token = (os.environ.get(ENV_TOKEN) or "").strip()
    return api, token


def is_configured():
    api, token = _api()
    return bool(api and token)


def require(what="طابور المراجعة"):
    """بيوقف التشغيل برسالة واضحة لو إعدادات KV مش موجودة في البيئة."""
    if is_configured():
        return
    sys.exit(
        "مش قادر أوصل %s: إعدادات Cloudflare KV مش موجودة في البيئة.\n"
        "الطابور بقى في KV مش ملف في المستودع، فمحتاج المتغيرين دول قبل التشغيل:\n"
        "  %s    = https://api.cloudflare.com/client/v4/accounts/<account>/storage/kv/namespaces/<namespace>\n"
        "  %s  = توكن Cloudflare بصلاحية Workers KV Edit\n"
        "مفيش أي حاجة اتكتبت ولا اتحفظت." % (what, ENV_API, ENV_TOKEN)
    )


def _request(method, key, body=None):
    api, token = _api()
    url = "%s/values/%s" % (api, urllib.parse.quote(key, safe=""))
    if method == "GET":
        # كاش الـAPI على الـedge بيرجّع قراءة قديمة: كسر الكاش ضروري عشان ما نكتبش طابور قديم فوق الجديد
        url += "?cb=%d" % int(time.time() * 1000 % 1000000000)
    data = body.encode("utf-8") if body is not None else None
    req = urllib.request.Request(url, data=data, method=method)
    req.add_header("Authorization", "Bearer " + token)
    if data is not None:
        req.add_header("Content-Type", "text/plain; charset=utf-8")
    try:
        with urllib.request.urlopen(req, timeout=TIMEOUT) as r:
            return r.read().decode("utf-8")
    except urllib.error.HTTPError as e:
        if e.code == 404 and method == "GET":
            return None
        detail = ""
        try:
            detail = e.read().decode("utf-8", "replace")[:200]
        except Exception:
            pass
        raise SystemExit("فشل الوصول لـKV (%s %s): HTTP %s %s" % (method, key, e.code, detail))
    except Exception as e:
        raise SystemExit("فشل الوصول لـKV (%s %s): %s" % (method, key, e))


def read_queue():
    """عناصر الطابور من KV. مفتاح مش موجود = طابور فاضي."""
    require()
    path = queue_path()
    raw = _request("GET", path)
    if raw is None:
        return []
    try:
        items = json.loads(raw)
    except Exception:
        raise SystemExit("محتوى الطابور في KV مش JSON صالح — مش هكتب فوقه.")
    if not isinstance(items, list):
        raise SystemExit("محتوى الطابور في KV مش قائمة — مش هكتب فوقه.")
    return items


def _merge(primary, secondary):
    """توحيد قائمتين بالـid: عناصر primary (مع الكاتب) بتحل محل نفس الـid في secondary،
    وأي عنصر في secondary مش موجود في primary بيتضاف في الآخر. مفيش عنصر بيضيع."""
    seen, out = set(), []
    for it in list(primary) + list(secondary):
        i = it.get("id")
        if i in seen:
            continue
        seen.add(i)
        out.append(it)
    return out


def _put(items, path):
    rev_raw = _request("GET", path + ":rev")
    try:
        rev = int((rev_raw or "0").strip())
    except Exception:
        rev = 0
    _request("PUT", path, json.dumps(items, ensure_ascii=False, indent=1))
    _request("PUT", path + ":rev", str(rev + 1))
    return rev + 1


def write_queue(items, attempts=5, settle=10):
    """بيكتب الطابور ويزوّد الـrev زي الوركر. بيرجّع رقم الـrev الجديد.

    خطوة الدمج: قبل كل كتابة بيقرا الطابور تاني ويوحّد بالـid، فلو حد كتب في اللوحة
    أو وكيل تاني كتب في نفس اللحظة، عناصره بتفضل موجودة.
    بعد الكتابة بيستنى الـsettle وبيقرا: لو أي عنصر من عناصرنا لسه مش ظاهر (KV بياخد
    وقت ينتشر) بيحاول تاني بالنسخة المدمجة، لحد attempts مرة.
    """
    require()
    path = queue_path()
    mine = [it.get("id") for it in items]
    merged, rev = items, 0
    for _ in range(max(1, attempts)):
        merged = _merge(merged, read_queue())
        rev = _put(merged, path)
        if not settle:
            return rev
        time.sleep(settle)
        got = {it.get("id") for it in read_queue()}
        if all(i in got for i in mine):
            return rev
    missing = [i for i in mine if i not in got]
    print("تحذير: الكتابة اتبعتت، بس %d عنصر لسه مش ظاهرين في KV بعد %d محاولات: %s\n"
          "راجع اللوحة بعد دقيقة، ولو ناقصين شغّل تاني."
          % (len(missing), attempts, ", ".join(str(m) for m in missing[:5])), file=sys.stderr)
    return rev
