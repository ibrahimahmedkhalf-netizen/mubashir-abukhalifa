#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""migrate_queue.py — ترحيل طابور الأخبار من مفتاح واحد فيه مصفوفة لمفتاح لكل عنصر.

بيقرا النسخة القديمة (file:data/news_queue.json) وبيعمل q:item:<id> لكل عنصر بنفس المحتوى
وبنفس الترتيب، وبيزود q:rev ويكتب q:mode=items. المفتاح القديم بيتسيب زي ما هو (نسخة احتياطية)
ومش بيتمسح.

الاستخدام:
    python3 scripts/migrate_queue.py --dry-run     # يشوف بس، مفيش كتابة
    python3 scripts/migrate_queue.py               # الترحيل
    python3 scripts/migrate_queue.py --verify      # يقارن اللي في KV بالنسخة القديمة

الإعداد زي queue_store: MB_KV_API و MB_KV_TOKEN، واختياري MB_KV_PREFIX للاختبار على نسخة.
"""
import argparse, sys, time

import queue_store as qs


def compare(legacy, got):
    want = [str((it or {}).get("id") or "") for it in legacy]
    have = [str((it or {}).get("id") or "") for it in got]
    missing = [i for i in want if i not in have]
    extra = [i for i in have if i not in want]
    order_ok = have[:len(want)] == want
    same_body = True
    have_map = {str((it or {}).get("id") or ""): it for it in got}
    for it in legacy:
        i = str((it or {}).get("id") or "")
        if i in have_map and have_map[i] != it:
            same_body = False
            break
    return {"want": len(want), "have": len(have), "missing": missing, "extra": extra,
            "order_ok": order_ok, "same_body": same_body}


def read_with_retry(tries, settle):
    got = None
    for _ in range(max(1, tries)):
        got = qs.read_queue()
        if got:
            return got
        time.sleep(settle)
    return got or []


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--dry-run", action="store_true", help="مفيش كتابة، بس تقرير")
    ap.add_argument("--verify", action="store_true", help="قارن اللي في KV بالنسخة القديمة")
    ap.add_argument("--force", action="store_true", help="ترحيل تاني حتى لو الطابور مترحّل")
    ap.add_argument("--settle", type=int, default=10, help="ثواني انتظار بين المحاولات")
    ap.add_argument("--tries", type=int, default=6)
    a = ap.parse_args()

    qs.require("طابور المراجعة")
    legacy = qs._legacy_items()
    mode = None
    for _ in range(max(1, a.tries)):
        mode = qs.queue_mode()
        if mode == qs.MODE_ITEMS:
            break
        time.sleep(1)
    rev_before = qs._rev()

    if legacy is None:
        print("مفيش نسخة قديمة في KV (%s) — مفيش حاجة تترحّل." % qs.LEGACY_KEY)
        return 0

    ids = [str((it or {}).get("id") or "") for it in legacy]
    dup = sorted({i for i in ids if ids.count(i) > 1})
    blank = sum(1 for i in ids if not i)
    print("النسخة القديمة: %d عنصر | rev قبل الترحيل: %d | مكرر: %s | من غير id: %d"
          % (len(legacy), rev_before, ", ".join(dup) or "لا", blank))

    if a.verify:
        if mode != qs.MODE_ITEMS:
            print("الطابور لسه على النسخة القديمة (q:mode مش items) — الترحيل ما اتنفذش.")
            return 1
        got = read_with_retry(a.tries, a.settle)
        c = compare(legacy, got)
        print("التحقق: في KV %d عنصر | ناقص: %s | زيادة: %s | الترتيب زي ما هو: %s | نفس المحتوى: %s"
              % (c["have"], ", ".join(c["missing"]) or "لا", ", ".join(c["extra"]) or "لا",
                 "أيوه" if c["order_ok"] else "لأ", "أيوه" if c["same_body"] else "لأ"))
        return 0 if (not c["missing"] and not c["extra"] and c["same_body"]) else 1

    if blank or dup:
        print("الترحيل مش هيكمل: فيه عناصر من غير id أو مكررة — لازم تتصحح الأول.")
        return 2

    if mode == qs.MODE_ITEMS and not a.force:
        print("الطابور مترحّل خلاص (q:mode=items). عايز ترحّل تاني؟ --force")
        return 0

    if a.dry_run:
        print("dry-run: كان هيتكتب %d مفتاح %s<id> و q:rev = %d (مفيش أي كتابة حصلت)"
              % (len(legacy), qs._names()["prefix"] + qs.ITEM_PREFIX, rev_before + 1))
        return 0

    rev = qs.add_items(legacy, front=False, attempts=a.tries, settle=a.settle, migrating=True)
    got = read_with_retry(a.tries, a.settle)
    c = compare(legacy, got)
    print("بعد الترحيل: %d عنصر في الطابور | rev: %d | ناقص: %s | زيادة: %s | الترتيب زي ما هو: %s | نفس المحتوى: %s"
          % (c["have"], rev, ", ".join(c["missing"]) or "لا", ", ".join(c["extra"]) or "لا",
             "أيوه" if c["order_ok"] else "لأ", "أيوه" if c["same_body"] else "لأ"))
    print("النسخة القديمة (%s) لسه موجودة زي ما هي." % qs.LEGACY_KEY)
    return 0 if (not c["missing"] and not c["extra"] and c["same_body"]) else 1


if __name__ == "__main__":
    sys.exit(main())
