import os, shutil

BASE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(BASE, "yukleme")
PER = 90
SKIP_DIRS = {"yukleme", ".git", "__pycache__"}

shutil.rmtree(OUT, ignore_errors=True)

files = []
for root, dirs, names in os.walk(BASE):
    dirs[:] = [d for d in dirs if d not in SKIP_DIRS]
    for n in names:
        if n.startswith(".") or n == "yukle.py":
            continue
        files.append(os.path.relpath(os.path.join(root, n), BASE))
files.sort()

for i, rel in enumerate(files):
    dst = os.path.join(OUT, "%02d" % (i // PER + 1), rel)
    os.makedirs(os.path.dirname(dst), exist_ok=True)
    shutil.copy2(os.path.join(BASE, rel), dst)

print("%d dosya, %d paket -> yukleme/ klasörü" % (len(files), (len(files) - 1) // PER + 1))
