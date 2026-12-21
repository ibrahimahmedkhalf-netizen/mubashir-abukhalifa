#!/usr/bin/env python3
"""approve_gallery_photo.py — ينقل صورة من «مستنية الموافقة» للمعرض بعد موافقة إبراهيم.

الخطوات:
 1) حطّ ملف الصورة في assets/gallery/<اسم>.jpg
 2) سجّلها: python3 scripts/approve_gallery_photo.py --file <اسم>.jpg --group "صور أبو خليفة" --title "..." --by "..."
    (بيضيفها في data/gallery.json وبيشيلها من data/gallery_pending.json، ويعمل thumbnail تلقائيًا)
 3) شغّل: python3 scripts/guard_gallery.py --force
 4) git add/commit/push

الرفض: python3 scripts/approve_gallery_photo.py --reject <id>
"""
import argparse
import json
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
GAL = os.path.join(ROOT, "assets", "gallery")
THUMBS = os.path.join(GAL, "thumbs")
DATA = os.path.join(ROOT, "data", "gallery.json")
PENDING = os.path.join(ROOT, "data", "gallery_pending.json")
GROUPS = ["صور أبو خليفة", "الإسماعيلية وجمالها"]


def load(path, default):
    try:
        with open(path, encoding="utf-8") as f:
            return json.load(f)
    except FileNotFoundError:
        return default


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--file")
    ap.add_argument("--group", default=GROUPS[0])
    ap.add_argument("--title", default="")
    ap.add_argument("--by", default="")
    ap.add_argument("--reject")
    a = ap.parse_args()

    pending = load(PENDING, {"items": []})
    data = load(DATA, {"groups": [{"name": g, "photos": []} for g in GROUPS], "photos": {}})

    if a.reject:
        pending["items"] = [i for i in pending["items"] if i.get("id") != a.reject]
        json.dump(pending, open(PENDING, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
        print("اتشالت من قائمة الانتظار (مرفوضة):", a.reject)
        return

    if not a.file:
        print("لازم --file أو --reject")
        return
    if a.group not in GROUPS:
        print("المجموعة لازم تكون واحدة من:", GROUPS)
        return
    src = os.path.join(GAL, a.file)
    if not os.path.exists(src):
        print("الملف مش موجود في assets/gallery:", a.file)
        return

    # thumbnail
    try:
        from PIL import Image
        im = Image.open(src)
        im.thumbnail((480, 480))
        os.makedirs(THUMBS, exist_ok=True)
        im.convert("RGB").save(os.path.join(THUMBS, a.file), quality=82)
        w, h = Image.open(src).size
    except Exception as e:
        print("تحذير: مقدرتش أعمل thumbnail:", e)
        w = h = None

    grp = next(g for g in data["groups"] if g["name"] == a.group)
    if a.file not in grp["photos"]:
        grp["photos"].append(a.file)
    data["photos"][a.file] = {"group": a.group,
                              "thumb": "assets/gallery/thumbs/" + a.file,
                              "full": "assets/gallery/" + a.file,
                              "w": w, "h": h}
    json.dump(data, open(DATA, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    pending["items"] = [i for i in pending["items"] if i.get("file") != a.file]
    json.dump(pending, open(PENDING, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print("اتعتمدت:", a.file, "| المجموعة:", a.group)
    print("الخطوة اللي بعدها: python3 scripts/guard_gallery.py --force")


if __name__ == "__main__":
    main()
