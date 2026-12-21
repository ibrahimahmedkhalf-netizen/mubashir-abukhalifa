#!/usr/bin/env python3
"""guard_hidden_news.py — يمنع رجوع أخبار اتشالت بأمر المالك.

بيقرا data/news_hidden.json (قائمة ids ممنوعة) وبيشيل أي أثر ليها:
- صفحات الخبر في news/<id>.html أو news-<id>.html أو <id>.html
- الكروت في index.html و news.html
- مدخلات فهرس البحث في search.html
- سطور sitemap.xml

التشغيل:  python3 scripts/guard_hidden_news.py
أي مولّد صفحات/فهرس جديد لازم ينادي الدالة strip_hidden() بعد التوليد
أو يستبعد الـids دي من المصدر، عشان أي إعادة بناء ما ترجّعش الخبر.
"""
import json
import os
import re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
HIDDEN_FILE = os.path.join(ROOT, "data", "news_hidden.json")


def hidden_ids():
    try:
        with open(HIDDEN_FILE, encoding="utf-8") as f:
            return json.load(f).get("ids", [])
    except FileNotFoundError:
        return []


def strip_hidden(root=ROOT, ids=None, verbose=True):
    ids = ids if ids is not None else hidden_ids()
    if not ids:
        return {"pages": [], "pages_changed": [], "sitemap": 0}
    removed, changed = [], []
    for nid in ids:
        for pat in ("news/%s.html" % nid, "news-%s.html" % nid, "%s.html" % nid):
            path = os.path.join(root, pat)
            if os.path.exists(path):
                os.remove(path)
                removed.append(pat)
    for name in ("index.html", "news.html", "search.html"):
        path = os.path.join(root, name)
        if not os.path.exists(path):
            continue
        with open(path, encoding="utf-8") as f:
            s = f.read()
        orig = s
        for nid in ids:
            esc = re.escape(nid)
            s = re.sub(r'<a class="news-card"[^>]*>(?:(?!</a>).)*?%s(?:(?!</a>).)*?</a>' % esc, "", s, flags=re.S)
            s = re.sub(r'<a class="nrow"[^>]*>(?:(?!</a>).)*?%s(?:(?!</a>).)*?</a>' % esc, "", s, flags=re.S)
            s = re.sub(r'\{"t":\s*"[^"]*",\s*"u":\s*"[^"]*%s[^"]*",\s*"k":\s*"[^"]*"\},?' % esc, "", s)
            s = re.sub(r'<a[^>]*href="[^"]*%s[^"]*"[^>]*>(?:(?!</a>).)*?</a>' % esc, "", s, flags=re.S)
        if s != orig:
            with open(path, "w", encoding="utf-8") as f:
                f.write(s)
            changed.append(name)
    sm_path = os.path.join(root, "sitemap.xml")
    sm_before = 0
    if os.path.exists(sm_path):
        with open(sm_path, encoding="utf-8") as f:
            sm = f.read()
        sm_before = sm.count("<url>")
        for nid in ids:
            sm = re.sub(r"\s*<url>\s*<loc>[^<]*%s[^<]*</loc>.*?</url>" % re.escape(nid), "", sm, flags=re.S)
        with open(sm_path, "w", encoding="utf-8") as f:
            f.write(sm)
    result = {"pages": removed, "pages_changed": changed, "sitemap": sm_before - sm.count("<url>")}
    if verbose:
        print("guard_hidden_news:", result)
    return result


if __name__ == "__main__":
    strip_hidden()
