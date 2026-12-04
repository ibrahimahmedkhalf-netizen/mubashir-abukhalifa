#!/usr/bin/env python3
"""Usage: python3 tools/add_images.py ENTRY_ID --logo logo.png --photos a.jpg b.jpg
Resizes images small (logo max 256px PNG/JPG, photos max 1000px JPEG q75), stores them in
assets/img/biz/ENTRY_ID/ and updates logo/photos in data/directory.json."""
import argparse, json, os, sys
from PIL import Image, ImageOps
ap = argparse.ArgumentParser()
ap.add_argument('id'); ap.add_argument('--logo'); ap.add_argument('--photos', nargs='*', default=[])
a = ap.parse_args()
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
dj = os.path.join(root, 'data', 'directory.json')
d = json.load(open(dj, encoding='utf-8'))
e = next((x for x in d['entries'] if x['id'] == a.id), None)
if not e: sys.exit('no such entry: ' + a.id)
out = os.path.join(root, 'assets', 'img', 'biz', a.id); os.makedirs(out, exist_ok=True)
def prep(path, mx):
    im = ImageOps.exif_transpose(Image.open(path)); im.thumbnail((mx, mx)); return im
if a.logo:
    im = prep(a.logo, 256)
    if im.mode in ('RGBA', 'LA', 'P'):
        im = im.convert('RGBA'); n = 'logo.png'; im.save(os.path.join(out, n), optimize=True)
    else:
        n = 'logo.jpg'; im.convert('RGB').save(os.path.join(out, n), quality=80, optimize=True)
    e['logo'] = a.id + '/' + n
ph = e.get('photos') or []
for p in a.photos:
    i = len(ph) + 1
    while os.path.exists(os.path.join(out, 'p%d.jpg' % i)): i += 1
    prep(p, 1000).convert('RGB').save(os.path.join(out, 'p%d.jpg' % i), quality=75, optimize=True)
    ph.append('%s/p%d.jpg' % (a.id, i))
if ph: e['photos'] = ph
json.dump(d, open(dj, 'w', encoding='utf-8'), ensure_ascii=False, indent=2)
print('ok', e.get('logo'), e.get('photos'))
