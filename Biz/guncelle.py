#!/usr/bin/env python3
"""Klasördeki fotoğraflardan thumbs/ kapaklarını üretir ve photos.js'i yazar.

Kullanım:  python3 guncelle.py     (Windows: python guncelle.py)
Gerekli:   pip install pillow
"""
import json
import os
import sys

try:
    from PIL import Image, ImageOps
except ImportError:
    print("Pillow kurulu değil. Şunu çalıştır:  pip install pillow")
    sys.exit(1)

BASE = os.path.dirname(os.path.abspath(__file__))
THUMBS = os.path.join(BASE, "thumbs")
MANIFEST = os.path.join(THUMBS, ".liste.json")
PHOTO_EXT = (".jpg", ".jpeg", ".png", ".webp", ".gif")
AUDIO_EXT = (".mp3", ".m4a", ".ogg", ".wav", ".aac")
MAX_SIDE = 640
QUALITY = 70


def list_files(exts):
    out = []
    for name in os.listdir(BASE):
        if name.startswith("."):
            continue
        p = os.path.join(BASE, name)
        if os.path.isfile(p) and name.lower().endswith(exts):
            out.append(name)
    return sorted(out, key=lambda n: (n.lower(), n))


def make_thumb(src, dst):
    with Image.open(src) as im:
        im.seek(0) if getattr(im, "is_animated", False) else None
        im = ImageOps.exif_transpose(im)
        has_alpha = im.mode in ("RGBA", "LA") or (
            im.mode == "P" and "transparency" in im.info
        )
        if has_alpha:
            rgba = im.convert("RGBA")
            bg = Image.new("RGB", rgba.size, (0, 0, 0))
            bg.paste(rgba, mask=rgba.split()[-1])
            im = bg
        else:
            im = im.convert("RGB")
        im.thumbnail((MAX_SIDE, MAX_SIDE), Image.LANCZOS)
        tmp = dst + ".tmp"
        im.save(tmp, "JPEG", quality=QUALITY, progressive=True, optimize=True)
        os.replace(tmp, dst)


def signature(name):
    st = os.stat(os.path.join(BASE, name))
    return {"ad": name, "boyut": st.st_size, "zaman": int(st.st_mtime)}


def main():
    os.makedirs(THUMBS, exist_ok=True)
    try:
        with open(MANIFEST, "r", encoding="utf-8") as f:
            old = json.load(f)
    except (OSError, ValueError):
        old = {}

    new_manifest = {}
    photos = []
    made = fresh = errors = 0

    for name in list_files(PHOTO_EXT):
        thumb_name = "%04d.jpg" % len(photos)
        dst = os.path.join(THUMBS, thumb_name)
        sig = signature(name)
        if old.get(thumb_name) == sig and os.path.isfile(dst):
            fresh += 1
        else:
            try:
                make_thumb(os.path.join(BASE, name), dst)
                made += 1
            except Exception as e:  # bozuk dosya
                print("UYARI: %s atlandı (%s)" % (name, e))
                errors += 1
                continue
        new_manifest[thumb_name] = sig
        photos.append(name)

    # Karşılığı kalmayan eski kapakları sil
    keep = set(new_manifest)
    for f in os.listdir(THUMBS):
        if f.lower().endswith((".jpg", ".tmp")) and f not in keep:
            try:
                os.remove(os.path.join(THUMBS, f))
            except OSError:
                pass

    with open(MANIFEST, "w", encoding="utf-8") as f:
        json.dump(new_manifest, f, ensure_ascii=False, indent=0)

    songs = list_files(AUDIO_EXT)
    song = songs[0] if songs else ""

    with open(os.path.join(BASE, "photos.js"), "w", encoding="utf-8") as f:
        f.write("// Bu dosyayı guncelle.py otomatik yazar.\n")
        f.write("const PHOTO_FILES = %s;\n" % json.dumps(photos, ensure_ascii=False, indent=1))
        f.write("const SONG_FILE = %s;\n" % json.dumps(song, ensure_ascii=False))

    print("Tamam: %d fotoğraf | yeni kapak: %d | zaten güncel: %d | hata: %d"
          % (len(photos), made, fresh, errors))
    if not song:
        print("Not: klasörde ses dosyası bulunamadı (şarkı yok).")


if __name__ == "__main__":
    main()
