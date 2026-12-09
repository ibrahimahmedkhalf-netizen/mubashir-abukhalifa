#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""إثبات إن مفيش حاجة قديمة اتأثرت.
يقارن النسخة الحالية بالنسخة الأساسية (baseline) ويطبع تقرير، وكود الخروج 1 لو فيه فرق.
"""
import json, os, sys, hashlib

BASE = '/tmp/baseline'
CUR = '/tmp/mubashir'
ok = True

def fail(msg):
    global ok
    ok = False
    print('❌ ' + msg)

def good(msg):
    print('✅ ' + msg)

def load(path):
    with open(path, encoding='utf-8') as f:
        return json.load(f)

# ---------- 1) ملفات البيانات اللي المفروض ما تتغيرش خالص ----------
untouched = ['data/data.json', 'data/news.json', 'data/news_queue.json', 'data/news_log.json',
             'data/change_log.json', 'data/prices.json', 'data/reviews.json',
             'data/removal_requests.json', 'data/news_settings.json', 'data/news_sources.json',
             'data/news_pages.json', 'data/news_people_allowlist.json', 'data/news_inbox.json']
for rel in untouched:
    a = os.path.join(BASE, rel); b = os.path.join(CUR, rel)
    if not os.path.exists(b):
        fail('الملف اتشال: ' + rel); continue
    if hashlib.sha256(open(a, 'rb').read()).hexdigest() != hashlib.sha256(open(b, 'rb').read()).hexdigest():
        fail('الملف اتغير: ' + rel)
good('١) %d ملف بيانات تاني زي ما هو بالبايت' % len(untouched))

# ---------- 2) الأقسام ----------
old = load(os.path.join(BASE, 'data/directory.json'))
new = load(os.path.join(CUR, 'data/directory.json'))

old_cats, new_cats = old['categories'], new['categories']
if len(new_cats) != len(old_cats) + 1:
    fail('عدد الأقسام %d، المفروض %d' % (len(new_cats), len(old_cats) + 1))
else:
    good('٢) عدد الأقسام: %d قديم + ١ جديد = %d' % (len(old_cats), len(new_cats)))

for i, c in enumerate(old_cats):
    if new_cats[i] != c:
        fail('القسم رقم %d اتغير: %s' % (i + 1, c.get('id')))

added = [c for c in new_cats if c.get('id') not in {x.get('id') for x in old_cats}]
if len(added) != 1 or added[0].get('id') != 'crafts':
    fail('المضاف مش قسم واحد بالكود crafts: %r' % added)
else:
    good('٣) المضاف قسم واحد بس: %s — %s' % (added[0]['id'], added[0]['name']))

# ---------- 3) الأنشطة ----------
old_e, new_e = old['entries'], new['entries']
if old_e != new_e:
    fail('قائمة الأنشطة اتغيرت! (كانت %d وبقت %d)' % (len(old_e), len(new_e)))
else:
    good('٤) الأنشطة: %d زي ما هم، نفس الترتيب ونفس كل حقل' % len(new_e))

old_ids = [e['id'] for e in old_e]
new_ids = [e['id'] for e in new_e]
if old_ids != new_ids:
    fail('أكواد الأنشطة اتغيرت')
else:
    good('٥) أكواد الأنشطة كلها موجودة بنفس الترتيب (آخر كود: %s)' % new_ids[-1])

# ---------- 4) subs ----------
for k, v in old['subs'].items():
    if new['subs'].get(k) != v:
        fail('تخصصات القسم %s اتغيرت' % k)
extra = set(new['subs']) - set(old['subs'])
if extra != {'crafts'}:
    fail('مفاتيح زيادة في subs: %r' % extra)
else:
    good('٦) تخصصات كل الأقسام القديمة زي ما هي، والمضاف: crafts بس')

# ---------- 5) specialties / hotlines ----------
if old['specialties'] != new['specialties']:
    fail('قائمة تخصصات الأطباء اتغيرت')
if old['hotlines'] != new['hotlines']:
    fail('أرقام الطوارئ اتغيرت')
good('٧) تخصصات الأطباء وأرقام الطوارئ زي ما هم')

# ---------- 6) المهن ----------
crafts = load(os.path.join(CUR, 'data/crafts.json'))
subs_items = new['subs']['crafts']['items']
g_names = [g['name'] for g in crafts['groups']]
if g_names != subs_items:
    fail('أسماء التابات في crafts.json مش مطابقة لـ subs.crafts')
else:
    good('٨) أسماء التابات مطابقة في الملفين (%d تاب)' % len(g_names))
profs = [i for g in crafts['groups'] for i in g['items']]
if len(profs) != len(set(profs)):
    fail('فيه مهنة مكررة في القائمة')
else:
    good('٩) %d مهنة، مفيش مكرر' % len(profs))

# ---------- 7) مفيش شركة/مقاول في القسم ----------
bad = [e['id'] for e in new_e if e.get('cat') == 'crafts']
if bad:
    fail('فيه أنشطة متسجلة في القسم الجديد في directory.json: %r' % bad)
else:
    good('١٠) مفيش أي نشاط في القسم الجديد جوه directory.json (القسم فاضي لحد ما يوصل حرفي حقيقي)')

print()
print('النتيجة: ' + ('كل حاجة سليمة' if ok else 'فيه مشاكل فوق'))
sys.exit(0 if ok else 1)
