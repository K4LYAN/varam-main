"""Make a WebP copy next to every JPG/PNG in public/img (the server sends it to browsers
that accept WebP — see src/webp.js). Run again after adding photos:

    python scripts/make-webp.py

Skips images whose .webp is already newer than the original.
"""
import os
import sys

from PIL import Image

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "public", "img")
QUALITY = 80
made = 0
saved = 0
for folder, _, files in os.walk(ROOT):
    for name in files:
        base, ext = os.path.splitext(name)
        if ext.lower() not in (".jpg", ".jpeg", ".png"):
            continue
        src = os.path.join(folder, name)
        dst = os.path.join(folder, base + ".webp")
        if os.path.exists(dst) and os.path.getmtime(dst) >= os.path.getmtime(src):
            continue
        with Image.open(src) as im:
            keep_alpha = im.mode in ("RGBA", "LA") or (im.mode == "P" and "transparency" in im.info)
            im = im.convert("RGBA" if keep_alpha else "RGB")
            im.save(dst, "WEBP", quality=QUALITY, method=6)
        before, after = os.path.getsize(src), os.path.getsize(dst)
        if after >= before:  # never serve a bigger file
            os.remove(dst)
            print(f"skip   {os.path.relpath(src, ROOT)} (WebP not smaller)")
            continue
        made += 1
        saved += before - after
        print(f"webp   {os.path.relpath(src, ROOT)}: {before // 1024} KB -> {after // 1024} KB")
print(f"\n{made} WebP files, {saved // 1024} KB smaller in total")
sys.exit(0)
