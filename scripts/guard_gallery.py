#!/usr/bin/env python3
"""guard_gallery.py — يرجّع صور المعرض لصفحة gallery.html من data/gallery.json.

السبب: أي إعادة توليد للصفحة من مصدر ناقص بتطلع الجاليري فاضي (حصل ٢١ ديسمبر ٢٠٢٦).
بيشتغل آمن: لو الصفحة فيها صور بالفعل مش بيلمسها.

التشغيل: python3 scripts/guard_gallery.py [--force]
"""
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, "data", "gallery.json")
PAGE = os.path.join(ROOT, "gallery.html")
BASE = "https://ibrahimahmedkhalf-netizen.github.io/mubashir-abukhalifa/"


def build_main(data):
    def section(name, photos):
        items = []
        for f in photos:
            m = data["photos"].get(f, {})
            thumb = m.get("thumb", "assets/gallery/thumbs/" + f)
            full = m.get("full", "assets/gallery/" + f)
            alt = "صورة من أبوخليفة" if "أبو" in name else "صورة من الإسماعيلية"
            dims = ""
            if m.get("w") and m.get("h"):
                dims = ' width="%d" height="%d"' % (m["w"], m["h"])
            items.append('<a class="gal" href="%s%s" target="_blank" rel="noopener">'
                         '<img src="%s%s" alt="%s" loading="lazy" decoding="async"%s></a>'
                         % (BASE, full, BASE, thumb, alt, dims))
        return ('<section class="wrap"><div class="sec-head"><h2>%s</h2><span class="more">%d صورة</span></div>'
                '<div class="gal-grid">%s</div></section>') % (name, len(photos), "".join(items))

    return "<main>" + "".join(section(g["name"], g["photos"]) for g in data["groups"]) + "</main>"


def main():
    force = "--force" in sys.argv
    with open(DATA, encoding="utf-8") as f:
        data = json.load(f)
    html = open(PAGE, encoding="utf-8").read()
    if html.count('class="gal"') > 0 and not force:
        print("guard_gallery: الصفحة فيها صور بالفعل — مفيش تغيير")
        return
    new_main = build_main(data)
    m = re.search(r"<main>.*?</main>", html, re.S)
    if not m:
        print("guard_gallery: مفيش <main> في الصفحة")
        return
    html = html[:m.start()] + new_main + html[m.end():]
    open(PAGE, "w", encoding="utf-8").write(html)
    print("guard_gallery: رجّعت %d صورة" % html.count('class="gal"'))


if __name__ == "__main__":
    main()
