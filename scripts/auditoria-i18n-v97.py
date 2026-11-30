#!/usr/bin/env python3
"""Auditoria i18n v97: cobertura das chaves kart.stats/garagem por dicionário."""
import re

LINHAS = open("src/contexts/LanguageContext.tsx", encoding="utf-8").readlines()
ORD = ["en", "pt", "pt-BR", "es", "fr", "hi"]
marcas = {}
for i, l in enumerate(LINHAS):
    m = re.match(r'\s*"?(en|pt|pt-BR|es|fr|hi)"?\s*:\s*\{', l)
    if m:
        marcas[m.group(1)] = i
chaves = sorted(marcas.items(), key=lambda kv: kv[1])
limites = {}
for idx, (lang, start) in enumerate(chaves):
    end = chaves[idx + 1][1] if idx + 1 < len(chaves) else len(LINHAS)
    limites[lang] = (start, end)
for lang in ORD:
    s, e = limites[lang]
    seg = "".join(LINHAS[s:e])
    n_stats = len(re.findall(r'"kart\.stats\.', seg))
    n_gar = len(re.findall(r'"kart\.garagem', seg))
    n_cena = len(re.findall(r'"kart\.cena', seg))
    n_ult = len(re.findall(r'"kart\.ultima', seg))
    print(f"{lang}: kart.stats={n_stats} kart.garagem={n_gar} kart.cena={n_cena} kart.ultima={n_ult}")
