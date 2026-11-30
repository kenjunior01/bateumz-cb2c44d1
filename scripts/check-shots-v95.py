#!/usr/bin/env python3
# check-shots-v95 — capturas non-blank (padrão da casa: média + desvio dos píxeis)
import os, sys

FICHEIROS = [
    "shots-v95/v95-kart-cena-1600.png",
    "shots-v95/v95-kart-roleta-1600.png",
    "shots-v95/v95-kart-hud-1600.png",
    "shots-v95/v95-kart-podio-1600.png",
    "shots-v95/v95-kart-podio-en-1600.png",
    "shots-v95/v95-kart-menu-390.png",
]

falhas = 0
try:
    from PIL import Image
except ImportError:
    print("PIL ausente"); sys.exit(2)

for f in FICHEIROS:
    if not os.path.exists(f):
        print(f"✗ AUSENTE {f}"); falhas += 1; continue
    size = os.path.getsize(f)
    img = Image.open(f).convert("L").resize((160, 90))
    px = list(img.getdata())
    n = len(px)
    media = sum(px) / n
    desvio = (sum((p - media) ** 2 for p in px) / n) ** 0.5
    ok = size > 20000 and desvio > 8
    print(f"{'✓' if ok else '✗'} {f} — {size // 1024} kB · média {media:.1f} · desvio {desvio:.1f}")
    if not ok: falhas += 1

print("TODAS non-blank" if falhas == 0 else f"{falhas} PROBLEMAS")
sys.exit(1 if falhas else 0)
