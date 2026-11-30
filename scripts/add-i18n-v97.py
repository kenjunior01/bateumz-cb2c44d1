#!/usr/bin/env python3
# ═══════════════════════════════════════════════════════════════════════
# v97 — i18n «GARAGEM DE VITRINE» (barras de stats + garagem de produto)
# ────────────────────────────────────────────────────────────────────────
# 1. INSERE as DUAS chaves NOVAS (×6 dicionários):
#    · kart.garagem.stats — título do painel de barras de stats (REAIS de
#      statsDe, teto honesto declarado)
#    · kart.stats.acel    — rótulo da barra de ACELERAÇÃO (a v65 nunca
#      mostrou esta stat; a v97 põe-na na vitrine)
# 2. FECHA o FURO PRÉ-V97 (existe desde a v65): as 12 chaves kart.garagem.*
#    (7) e kart.stats.* (5) só existiam em en+pt — pt-BR/es/fr/hi caíam no
#    fallback EN silenciosamente; com o painel de stats em vitrine, a
#    mistura de línguas nas barras ficaria VISÍVEL (4 rótulos EN + 1
#    traduzido). O padrão da casa (v95: recorde 2/6→6/6) fecha o buraco.
# Âncora: "kart.cena.titulo" (presente nos 6 desde a v95).
# Edição baixo→cima para não deslocar os offsets; IDEMPOTENTE.
# Uso: python3 scripts/add-i18n-v97.py [--verificar]
# ═══════════════════════════════════════════════════════════════════════
import sys

FICHEIRO = "src/contexts/LanguageContext.tsx"
ANCORA = '"kart.cena.titulo"'
ORDEM = ["en", "pt", "pt-BR", "es", "fr", "hi"]  # ordem REAL no ficheiro

# chaves NOVAS (todos os dicionários recebem)
NOVAS = {
    "kart.garagem.stats": {
        "en": '"Performance"', "pt": '"Desempenho"', "pt-BR": '"Desempenho"',
        "es": '"Rendimiento"', "fr": '"Performance"', "hi": '"प्रदर्शन"',
    },
    "kart.stats.acel": {
        "en": '"Acceleration"', "pt": '"Aceleração"', "pt-BR": '"Aceleração"',
        "es": '"Aceleración"', "fr": '"Accélération"', "hi": '"त्वरण"',
    },
}

# FURO PRÉ-V97: estas 12 só existiam em en+pt — chegam agora a pt-BR/es/fr/hi
FURO = {
    "kart.garagem": {
        "en": '"Garage"', "pt": '"Garagem"', "pt-BR": '"Garagem"',
        "es": '"Taller"', "fr": '"Garage"', "hi": '"गैराज"',
    },
    "kart.garagem.titulo": {
        "en": '"Garage — cars & upgrades"', "pt": '"Garagem — carros e melhorias"', "pt-BR": '"Garagem — carros e melhorias"',
        "es": '"Taller — coches y mejoras"', "fr": '"Garage — voitures et améliorations"', "hi": '"गैराज — कारें और सुधार"',
    },
    "kart.garagem.karts": {
        "en": '"Cars"', "pt": '"Carros"', "pt-BR": '"Carros"',
        "es": '"Coches"', "fr": '"Voitures"', "hi": '"कारें"',
    },
    "kart.garagem.melhorias": {
        "en": '"Upgrades"', "pt": '"Melhorias"', "pt-BR": '"Melhorias"',
        "es": '"Mejoras"', "fr": '"Améliorations"', "hi": '"सुधार"',
    },
    "kart.garagem.selecionado": {
        "en": '"SELECTED"', "pt": '"SELECCIONADO"', "pt-BR": '"SELECIONADO"',
        "es": '"SELECCIONADO"', "fr": '"SÉLECTIONNÉE"', "hi": '"चयनित"',
    },
    "kart.garagem.comprar": {
        "en": '"BUY"', "pt": '"COMPRAR"', "pt-BR": '"COMPRAR"',
        "es": '"COMPRAR"', "fr": '"ACHETER"', "hi": '"खरीदें"',
    },
    "kart.garagem.nivel": {
        "en": '"Lv {n}"', "pt": '"Nv {n}"', "pt-BR": '"Nv {n}"',
        "es": '"Nv {n}"', "fr": '"Nv {n}"', "hi": '"लेवल {n}"',
    },
    "kart.stats.vel": {
        "en": '"Top speed"', "pt": '"Vel. máx"', "pt-BR": '"Vel. máx"',
        "es": '"Vel. máx"', "fr": '"Vitesse max"', "hi": '"अधिकतम गति"',
    },
    "kart.stats.turbo": {
        "en": '"Turbo"', "pt": '"Turbo"', "pt-BR": '"Turbo"',
        "es": '"Turbo"', "fr": '"Turbo"', "hi": '"टर्बो"',
    },
    "kart.stats.pneus": {
        "en": '"Handling"', "pt": '"Virada"', "pt-BR": '"Virada"',
        "es": '"Giro"', "fr": '"Virage"', "hi": '"मोड़"',
    },
    "kart.stats.blind": {
        "en": '"Armor"', "pt": '"Blindagem"', "pt-BR": '"Blindagem"',
        "es": '"Blindaje"', "fr": '"Blindage"', "hi": '"कवच"',
    },
    "kart.stats.armas": {
        "en": '"Weapons"', "pt": '"Armas"', "pt-BR": '"Armas"',
        "es": '"Armas"', "fr": '"Armes"', "hi": '"हथियार"',
    },
}
# dicionários que PRECISAM do furo (en/pt já têm as 12 desde a v65)
SOBE_FURO = ["pt-BR", "es", "fr", "hi"]


def linha_indent(linha: str) -> str:
    return linha[: len(linha) - len(linha.lstrip())]


def aplicar():
    with open(FICHEIRO, encoding="utf-8") as f:
        linhas = f.readlines()

    idx = [i for i, l in enumerate(linhas) if ANCORA + ":" in l]
    if len(idx) != len(ORDEM):
        print(f"ERRO: esperava {len(ORDEM)} âncoras, achei {len(idx)}")
        sys.exit(1)

    mudou = 0
    # baixo→cima: a inserção não desloca as âncoras seguintes
    for lingua, i in zip(reversed(ORDEM), reversed(idx)):
        pos = ORDEM.index(lingua)
        fim = idx[pos + 1] if pos + 1 < len(idx) else len(linhas)
        segmento = "".join(linhas[i:fim])
        indent = linha_indent(linhas[i])

        inserir = []
        for chave, trads in NOVAS.items():
            if f'"{chave}"' not in segmento:
                inserir.append(f'{indent}"{chave}": {trads[lingua]},')
        if lingua in SOBE_FURO:
            for chave, trads in FURO.items():
                if f'"{chave}"' not in segmento:
                    inserir.append(f'{indent}"{chave}": {trads[lingua]},')
        if inserir:
            linhas[i + 1 : i + 1] = [l + "\n" for l in inserir]
            mudou += 1

    with open(FICHEIRO, "w", encoding="utf-8") as f:
        f.writelines(linhas)
    print(f"OK: {mudou} dicionários atualizados ({len(ORDEM)} línguas)")


def verificar():
    with open(FICHEIRO, encoding="utf-8") as f:
        texto = f.read()
    alvo = {f'"{c}"': 6 for c in list(NOVAS.keys()) + list(FURO.keys())}
    falhas = []
    for chave, n in alvo.items():
        real = texto.count(chave)
        print(f"{chave}: {real}/{n}")
        if real != n:
            falhas.append(chave)
    if falhas:
        print("FALHAS:", falhas)
        sys.exit(1)
    print("VERIFICAÇÃO: 6/6 línguas completas")


if __name__ == "__main__":
    if "--verificar" in sys.argv:
        verificar()
    else:
        aplicar()
        verificar()
