#!/usr/bin/env python3
"""Usage: python3 tools/add_slides.py a.jpg b.png [--title "..."] [--caption "..."] [--replace]
Resizes to max 1400px wide JPEG q78, saves to assets/img/slides/ and appends to data/data.json slides.
--replace drops the existing placeholder slides first."""
import argparse, json, os
from PIL import Image, ImageOps
ap = argparse.ArgumentParser()
ap.add_argument('images', nargs='+'); ap.add_argument('--title', default=''); ap.add_argument('--caption', default=''); ap.add_argument('--replace', action='store_true')
a = ap.parse_args()
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
dj = os.path.join(root, 'data', 'data.json'); d = json.load(open(dj, encoding='utf-8'))
out = os.path.join(root, 'assets', 'img', 'slides'); os.makedirs(out, exist_ok=True)
sl = [] if a.replace else d.get('slides', [])
i = len(os.listdir(out)) + 1
for p in a.images:
    im = ImageOps.exif_transpose(Image.open(p)); im.thumbnail((1400, 1400)); n = 's%d.jpg' % i; i += 1
    im.convert('RGB').save(os.path.join(out, n), quality=78, optimize=True)
    sl.append({'image': 'assets/img/slides/' + n, 'title': a.title, 'caption': a.caption})
d['slides'] = sl; json.dump(d, open(dj, 'w', encoding='utf-8'), ensure_ascii=False, indent=2); print('ok', len(sl))
