#!/usr/bin/env python3
# ═══════════════════════════════════════════════════════════════════════
# v94 — i18n «KART DE VITRINE» (kart.xp.* · kart.hud.deriva · livehub.hero.factos.*) ×6
# ────────────────────────────────────────────────────────────────────────
# INSERE as 5 chaves novas:
#   · kart.xp.falta             — «Faltam {n} XP para o nível {y}» (barra XP do menu)
#   · kart.xp.max               — teto NIVEL_TETO atingido (barra cheia)
#   · kart.hud.deriva           — rótulo do medidor de mini-turbo no HUD
#   · livehub.hero.factos.jogos — facto real 1 do hero desktop ({n} jogos grátis)
#   · livehub.hero.factos.kart  — facto real 2 do hero desktop (até {n} pts no kart)
# Âncora: a linha "perfil.trofeus.premio" (presente nos 6 dicionários,
# na ordem en → pt → pt-BR → es → fr → hi). Edição baixo→cima para não
# deslocar os offsets; IDEMPOTENTE (só aplica o que falta).
# Uso: python3 scripts/add-i18n-v94.py [--verificar]
# ═══════════════════════════════════════════════════════════════════════
import sys

FICHEIRO = "src/contexts/LanguageContext.tsx"
ANCORA = '"perfil.trofeus.premio"'

# por língua: as 5 chaves v94
LINGUAS = {
    "en": [
        ('"kart.xp.falta"', '"{n} XP to level {y}"'),
        ('"kart.xp.max"', '"Max level — circuit legend"'),
        ('"kart.hud.deriva"', '"mini-turbo"'),
        ('"livehub.hero.factos.jogos"', '"{n} free games"'),
        ('"livehub.hero.factos.kart"', '"up to {n} points in one kart race"'),
    ],
    "pt": [
        ('"kart.xp.falta"', '"Faltam {n} XP para o nível {y}"'),
        ('"kart.xp.max"', '"Nível máximo — lenda do circuito"'),
        ('"kart.hud.deriva"', '"mini-turbo"'),
        ('"livehub.hero.factos.jogos"', '"{n} jogos grátis"'),
        ('"livehub.hero.factos.kart"', '"até {n} pontos numa corrida de kart"'),
    ],
    "pt-BR": [
        ('"kart.xp.falta"', '"Faltam {n} XP para o nível {y}"'),
        ('"kart.xp.max"', '"Nível máximo — lenda do circuito"'),
        ('"kart.hud.deriva"', '"mini-turbo"'),
        ('"livehub.hero.factos.jogos"', '"{n} jogos grátis"'),
        ('"livehub.hero.factos.kart"', '"até {n} pontos numa corrida de kart"'),
    ],
    "es": [
        ('"kart.xp.falta"', '"Faltan {n} XP para el nivel {y}"'),
        ('"kart.xp.max"', '"Nivel máximo — leyenda del circuito"'),
        ('"kart.hud.deriva"', '"mini-turbo"'),
        ('"livehub.hero.factos.jogos"', '"{n} juegos gratis"'),
        ('"livehub.hero.factos.kart"', '"hasta {n} puntos en una carrera de kart"'),
    ],
    "fr": [
        ('"kart.xp.falta"', '"Encore {n} XP pour le niveau {y}"'),
        ('"kart.xp.max"', '"Niveau maximum — légende du circuit"'),
        ('"kart.hud.deriva"', '"mini-turbo"'),
        ('"livehub.hero.factos.jogos"', '"{n} jeux gratuits"'),
        ('"livehub.hero.factos.kart"', '"jusqu\'à {n} points dans une course de kart"'),
    ],
    "hi": [
        ('"kart.xp.falta"', '"स्तर {y} के लिए {n} XP बाकी"'),
        ('"kart.xp.max"', '"अधिकतम स्तर — सर्किट की किंवदंती"'),
        ('"kart.hud.deriva"', '"मिनी-टर्बो"'),
        ('"livehub.hero.factos.jogos"', '"{n} मुफ़्त गेम"'),
        ('"livehub.hero.factos.kart"', '"एक कार्ट दौड़ में {n} अंक तक"'),
    ],
}

ORDEM = ["en", "pt", "pt-BR", "es", "fr", "hi"]  # ordem REAL no ficheiro


def aplicar():
    with open(FICHEIRO, encoding="utf-8") as f:
        linhas = f.readlines()

    # localiza as 6 âncoras (ordem do ficheiro)
    idx = [i for i, l in enumerate(linhas) if ANCORA + ":" in l]
    if len(idx) != len(ORDEM):
        print(f"ERRO: esperava {len(ORDEM)} âncoras, achei {len(idx)}")
        sys.exit(1)

    mudou = 0
    # baixo→cima: a inserção não desloca as âncoras seguintes
    for lingua, i in zip(reversed(ORDEM), reversed(idx)):
        linha = linhas[i]
        indent = linha[: len(linha) - len(linha.lstrip())]
        if f"{ANCORA}: " not in linha:
            print(f"ERRO: linha âncora inesperada: {linha.strip()[:80]}")
            sys.exit(1)

        # idempotente: não insere se a 1.ª chave v94 já existe abaixo
        seguinte = linhas[i + 1] if i + 1 < len(linhas) else ""
        if '"kart.xp.falta"' in seguinte:
            continue
        inserir = [f"{indent}{chave}: {valor},\n" for chave, valor in LINGUAS[lingua]]
        linhas[i + 1 : i + 1] = inserir
        mudou += 1

    with open(FICHEIRO, "w", encoding="utf-8") as f:
        f.writelines(linhas)
    print(f"OK: {mudou} operações aplicadas ({len(ORDEM)} línguas)")


def verificar():
    with open(FICHEIRO, encoding="utf-8") as f:
        texto = f.read()
    falhas = []
    for lingua in ORDEM:
        for chave, _ in LINGUAS[lingua]:
            if chave not in texto:
                falhas.append(chave)
    contagens = {chave: texto.count(chave) for chave, _ in LINGUAS["en"]}
    for chave, n in contagens.items():
        print(f"{chave}: {n}/6")
    if falhas or any(n != 6 for n in contagens.values()):
        print("FALHAS:", falhas)
        sys.exit(1)
    print("VERIFICAÇÃO: 6/6 línguas completas")


if __name__ == "__main__":
    if "--verificar" in sys.argv:
        verificar()
    else:
        aplicar()
        verificar()
