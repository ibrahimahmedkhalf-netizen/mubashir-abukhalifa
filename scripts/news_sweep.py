#!/usr/bin/env python3
"""كنس الأخبار المنتهية — ينقل الخبر اللي وقته عدى من data/news.json
إلى data/news-archive.json. مفيش مسح نهائي لأي محتوى، وصفحات news-*.html
بتفضل زي ما هي (محتواها مكتوب جواها).

قاعدة الوقت: الخبر بيتشال لو عنده expires_at ووقته عدى.
الخبر اللي مفيش فيه expires_at بيفضل للأبد (زي نتايج المباريات والقرارات).

الاستخدام:
  python3 scripts/news_sweep.py                 # معاينة بس (dry run)
  python3 scripts/news_sweep.py --apply         # ينفذ الكنس
  python3 scripts/news_sweep.py --ids a,b --apply   # أرشفة يدوية لأخبار بعينها
"""
import argparse
import json
import os
import re
import sys
from datetime import datetime, timedelta, timezone

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
NEWS = os.path.join(ROOT, 'data', 'news.json')
ARCHIVE = os.path.join(ROOT, 'data', 'news-archive.json')
CAIRO = timezone(timedelta(hours=2))  # مصر +02:00 (مفيش توقيت صيفي في ديسمبر)


def read_json(path, default):
    if not os.path.exists(path):
        return default
    with open(path, encoding='utf-8') as f:
        return json.load(f)


def write_json(path, obj):
    with open(path, 'w', encoding='utf-8') as f:
        f.write(json.dumps(obj, ensure_ascii=False, indent=1) + '\n')


NEWS_HTML = os.path.join(ROOT, 'news.html')
CARD_RE = re.compile(r'<a class="news-card"\s[^>]*href="([^"]+)"[^>]*>.*?</a>', re.S)
AR = '٠١٢٣٤٥٦٧٨٩'


def ar(n):
    return ''.join(AR[int(d)] if d.isdigit() else d for d in str(n))


def card_id(href):
    """news-<id>.html أو news/<id>.html → <id>"""
    m = re.search(r'(?:^|/)(?:news-)?([^/]+?)\.html$', href)
    return m.group(1) if m else None


def sync_cards(keep_ids):
    """يشيل من news.html أي كارت لخبر مش موجود في data/news.json،
       ويحدّث رقم العدّاد المكتوب في الصفحة. بيرجع (عدد المشال، العدد النهائي)."""
    if not os.path.exists(NEWS_HTML):
        return (0, None)
    with open(NEWS_HTML, encoding='utf-8') as f:
        html = f.read()
    removed = [0]

    def repl(m):
        cid = card_id(m.group(1))
        if cid and cid not in keep_ids:
            removed[0] += 1
            return ''
        return m.group(0)

    html2 = CARD_RE.sub(repl, html)
    left = len(CARD_RE.findall(html2))
    html2 = re.sub(r'(<span class="more">\s*)[^<]*(</span>)',
                   lambda m: m.group(1) + ar(left) + ' خبر ' + m.group(2), html2, count=1)
    if html2 != html:
        with open(NEWS_HTML, 'w', encoding='utf-8') as f:
            f.write(html2)
    return (removed[0], left)


def parse_dt(value):
    if not value:
        return None
    try:
        dt = datetime.fromisoformat(str(value).replace('Z', '+00:00'))
    except ValueError:
        return None
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=CAIRO)
    return dt


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--apply', action='store_true', help='اكتب التغييرات فعليًا')
    ap.add_argument('--ids', default='', help='أرشفة يدوية: ids مفصولة بفاصلة')
    ap.add_argument('--reason', default='', help='سبب الأرشفة (افتراضي: expired أو manual)')
    args = ap.parse_args()

    now = datetime.now(CAIRO)
    items = read_json(NEWS, [])
    archive = read_json(ARCHIVE, {'items': []})
    if isinstance(archive, list):  # توافق مع أي شكل قديم
        archive = {'items': archive}

    manual = {x.strip() for x in args.ids.split(',') if x.strip()}
    keep, move = [], []
    for it in items:
        if it.get('id') in manual:
            move.append((it, args.reason or 'manual'))
            continue
        exp = parse_dt(it.get('expires_at'))
        if exp and exp <= now:
            move.append((it, args.reason or 'expired'))
            continue
        keep.append(it)

    print('الوقت الآن: %s' % now.strftime('%Y-%m-%d %H:%M %z'))
    print('أخبار في التاب: %d | هتتنقل للأرشيف: %d | هتفضل: %d' % (len(items), len(move), len(keep)))
    for it, reason in move:
        print('  - %s | %s | %s' % (it.get('id'), it.get('published_at', '')[:10], reason))

    if not move:
        if args.apply:
            gone, left = sync_cards({x.get('id') for x in keep})
            if gone:
                print('مفيش أخبار للكنس، بس اتشال %d كارت قديم من news.html. الكروت الباقية: %d.'
                      % (gone, left))
                return 0
        print('مفيش حاجة محتاجة كنس.')
        return 0
    if not args.apply:
        print('معاينة بس. لو عايز تنفّذ: --apply')
        return 0

    stamp = now.strftime('%Y-%m-%dT%H:%M:%S+02:00')
    for it, reason in move:
        rec = dict(it)
        rec['archived_at'] = stamp
        rec['archive_reason'] = reason
        archive['items'].append(rec)
    write_json(NEWS, keep)
    write_json(ARCHIVE, archive)
    gone, left = sync_cards({x.get('id') for x in keep})
    print('اتنقل %d خبر للأرشيف. الباقي في التاب: %d. إجمالي الأرشيف: %d.'
          % (len(move), len(keep), len(archive['items'])))
    if gone:
        print('اتشال %d كارت من news.html. الكروت الباقية: %d.' % (gone, left))
    return 0


if __name__ == '__main__':
    sys.exit(main())
