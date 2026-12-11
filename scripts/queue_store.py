#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""queue_store.py — طابور المراجعة (data/news_queue.json) عايش في Cloudflare KV، مفتاح لكل عنصر.

ليه: الملف ده مش لازم يكون مكشوف على الموقع، فبقى في KV (شوف worker/src/kv.js).
وبعد ما اتضح إن مفتاح واحد فيه مصفوفة بيفقد عناصر لما كتابتين يقربوا من بعض، بقى
**كل عنصر في مفتاحه** (q:item:<id>) — الكتابات مش بتتصادم خالص.

مفيش أي سر في المستودع. الإعداد وقت التشغيل بس، من متغيرين بيئة:

    MB_KV_API    = https://api.cloudflare.com/client/v4/accounts/<account>/storage/kv/namespaces/<namespace>
    MB_KV_TOKEN  = توكن Cloudflare بصلاحية Workers KV Edit

اختياري: MB_KV_PREFIX — بادئة للمفاتيح (للاختبار على نسخة منفصلة بس).

لو المتغيرين مش موجودين، أي سكربت محتاج الطابور بيقف برسالة واضحة، ومبيكتبش ملف محلي —
عشان محدش يفتكر إن الحجز اتحفظ وهو ضايع.

المفاتيح (نفس اللي الوركر بيقراها):
    q:item:<id>  العنصر + _q {pos, rev}
    q:rev        رقم بيتزوّد مع كل كتابة (اللوحة بتشوفه كـsha = kv-<rev>)
    q:mode       = 'items' بعد الترحيل

ملاحظتين عن KV:
1) الكتابة بتاخد من ثواني لحد حوالي دقيقة تنتشر. القراءة بعد الكتابة على طول ممكن ترجّع
   القيمة القديمة، فمتحسبش القراءة الفورية حكم على إن الكتابة فشلت.
2) مفيش قفل، بس الكتابة هنا مش محتاجة قفل: كل عنصر ليه مفتاحه، فمفيش كتابة بتغطي على التانية.
"""
import json, os, sys, time, urllib.error, urllib.parse, urllib.request

ITEM_PREFIX = "q:item:"
REV_KEY = "q:rev"
MODE_KEY = "q:mode"
MODE_ITEMS = "items"
LEGACY_KEY = "file:data/news_queue.json"
ENV_API = "MB_KV_API"
ENV_TOKEN = "MB_KV_TOKEN"
ENV_PREFIX = "MB_KV_PREFIX"
TIMEOUT = 30
CHUNK = 100


# ------------------------------------------------------------------ الإعداد
def _cfg():
    api = (os.environ.get(ENV_API) or "").strip().rstrip("/")
    token = (os.environ.get(ENV_TOKEN) or "").strip()
    prefix = (os.environ.get(ENV_PREFIX) or "").strip()
    return api, token, prefix


def is_configured():
    api, token, _ = _cfg()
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


def _names(prefix=""):
    _, _, p = _cfg()
    return {
        "item": lambda i: "%s%s%s" % (p, ITEM_PREFIX, i),
        "rev": p + REV_KEY,
        "mode": p + MODE_KEY,
        "legacy": p + LEGACY_KEY,
        "legacy_rev": p + LEGACY_KEY + ":rev",
        "prefix": p,
    }


def queue_mode():
    require()
    return _get(_names()["mode"])


# ------------------------------------------------------------------ HTTP
def _http(method, path, body=None, raw=None):
    api, token, _ = _cfg()
    url = api + path
    if method == "GET":
        url += ("&" if "?" in url else "?") + "cb=%d" % int(time.time() * 1000 % 1000000000)
    data = raw if raw is not None else (json.dumps(body).encode("utf-8") if body is not None else None)
    req = urllib.request.Request(url, data=data, method=method)
    req.add_header("Authorization", "Bearer " + token)
    if data is not None:
        req.add_header("Content-Type", "application/json" if body is not None else "text/plain; charset=utf-8")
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
        raise SystemExit("فشل الوصول لـKV (%s %s): HTTP %s %s" % (method, path[:80], e.code, detail))
    except Exception as e:
        raise SystemExit("فشل الوصول لـKV (%s %s): %s" % (method, path[:80], e))


def _get(key):
    return _http("GET", "/values/" + urllib.parse.quote(key, safe=""))


def _put(key, value):
    return _http("PUT", "/values/" + urllib.parse.quote(key, safe=""), raw=str(value).encode("utf-8"))


def _delete(key):
    return _http("DELETE", "/values/" + urllib.parse.quote(key, safe=""))


def _list_keys(prefix):
    names = []
    cursor = None
    while True:
        q = "/keys?prefix=%s&limit=1000" % urllib.parse.quote(prefix, safe="")
        if cursor:
            q += "&cursor=" + urllib.parse.quote(cursor, safe="")
        raw = _http("GET", q)
        if not raw:
            break
        d = json.loads(raw)
        for k in d.get("result") or []:
            names.append(k.get("name"))
        info = d.get("result_info") or {}
        cursor = info.get("cursor")
        if not cursor:
            break
    return [n for n in names if n]


def _bulk_get(keys):
    if not keys:
        return {}
    raw = _http("POST", "/bulk/get", body={"keys": keys})
    d = json.loads(raw)
    result = d.get("result") or {}
    # الرد بيجي {"result": {"values": {key: value}}} — ولو مفاتيح قليلة ممكن يبقى flat
    vals = result.get("values") if isinstance(result, dict) else None
    return vals if isinstance(vals, dict) else (result if isinstance(result, dict) else {})


def _put_items(pairs):
    """كل عنصر بيتكتب في مفتاحه لوحده. (bulk write مش مسموح بالتوكن ده، فبنكتب بالتوازي.)"""
    if not pairs:
        return
    from concurrent.futures import ThreadPoolExecutor
    errors = []

    def one(pair):
        try:
            _put(pair["key"], pair["value"])
        except SystemExit as e:
            errors.append(str(e))

    with ThreadPoolExecutor(max_workers=8) as ex:
        list(ex.map(one, pairs))
    if errors:
        raise SystemExit("الكتابة في KV فشلت لـ%d عنصر: %s" % (len(errors), errors[0]))


def _rev():
    n = _names()
    raw = _get(n["rev"])
    if raw is None:
        raw = _get(n["legacy_rev"])
    try:
        return int((raw or "0").strip())
    except Exception:
        return 0


# ------------------------------------------------------------------ القراءة
def _rows():
    """صفوف الطابور من مفاتيح العناصر: [{id, pos, item}] مرتبة."""
    n = _names()
    names = _list_keys(n["prefix"] + ITEM_PREFIX)
    rows = []
    for i in range(0, len(names), CHUNK):
        vals = _bulk_get(names[i:i + CHUNK])
        for name, raw in vals.items():
            if raw is None:
                continue
            try:
                item = json.loads(raw)
            except Exception:
                continue
            if not isinstance(item, dict):
                continue
            meta = item.pop("_q", None) or {}
            pos = meta.get("pos")
            rows.append({
                "id": name[len(n["prefix"] + ITEM_PREFIX):],
                "pos": pos if isinstance(pos, (int, float)) else 10 ** 9,
                "item": item,
            })
    rows.sort(key=lambda r: (r["pos"], str(r["id"])))
    return rows


def _legacy_items():
    n = _names()
    raw = _get(n["legacy"])
    if raw is None:
        return None
    try:
        items = json.loads(raw)
    except Exception:
        raise SystemExit("المفتاح القديم للطابور مش JSON صالح.")
    return items if isinstance(items, list) else None


def read_queue():
    """عناصر الطابور. قبل الترحيل بيرجع المصفوفة القديمة، وبعده مفاتيح العناصر."""
    require()
    mode = queue_mode()
    if mode != MODE_ITEMS:
        legacy = _legacy_items()
        return legacy if legacy is not None else []
    return [r["item"] for r in _rows()]


# ------------------------------------------------------------------ الكتابة
def add_items(items, attempts=8, settle=8, front=True, migrating=False):
    """بيضيف/بيحدّث عناصر، كل واحد في مفتاحه — من غير أي قراءة للطابور ومن غير تصادم.

    لو الطابور لسه على النسخة القديمة (مفتاح واحد) بيرفض يكتب، لأن أول كتابة لازم تكون
    الترحيل نفسه (scripts/migrate_queue.py) عشان مفيش عنصر قديم يضيع.
    """
    require()
    n = _names()
    clean = []
    seen = set()
    for it in items:
        i = str((it or {}).get("id") or "").strip()
        if not i:
            raise SystemExit("عنصر من غير id — مش هيتحفظ.")
        if i in seen:
            continue
        seen.add(i)
        clean.append((i, it))
    if not clean:
        return _rev()

    mode = queue_mode()
    if not migrating and mode != MODE_ITEMS:
        raise SystemExit(
            "الطابور لسه على النسخة القديمة (مفتاح واحد) — مش هكتب حاجة.\n"
            "شغّل scripts/migrate_queue.py الأول عشان العناصر القديمة ما تضيعش."
        )
    first_time = migrating

    rev = _rev() + 1
    pairs = []
    for i, (item_id, it) in enumerate(clean):
        body = dict(it)
        body["_q"] = {"pos": (i - len(clean)) if front else i, "rev": rev}
        pairs.append({"key": n["item"](item_id), "value": json.dumps(body, ensure_ascii=False)})

    _put_items(pairs)

    if first_time:
        # بنستنى لحد ما العناصر تبان فعلاً قبل ما نحوّل وضع القراءة، عشان اللوحة ما تشوفش طابور فاضي
        missing = [i for i, _ in clean]
        for _ in range(max(1, attempts)):
            time.sleep(settle)
            got = {r["id"] for r in _rows()}
            missing = [i for i, _ in clean if i not in got]
            if not missing:
                break
            _put_items([p for p in pairs if p["key"][len(n["item"]("")):] in missing])
        _put(n["mode"], MODE_ITEMS)
        if missing:
            print("تحذير: %d عنصر لسه مش ظاهرين في KV بعد %d محاولات: %s"
                  % (len(missing), attempts, ", ".join(missing[:5])), file=sys.stderr)

    _put(n["rev"], str(rev))
    return rev


def write_queue(items, **kw):
    """نفس add_items — الاسم القديم عشان بقية السكربتات."""
    return add_items(items, **kw)
