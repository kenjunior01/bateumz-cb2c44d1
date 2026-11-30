#!/usr/bin/env python3
# ═══════════════════════════════════════════════════════════════════════
# v95 — i18n «KART EM MOVIMENTO» (kart.cena.titulo ×6 + kart.resultado.recorde nos dicionários que faltam)
# ────────────────────────────────────────────────────────────────────────
# INSERE:
#   · kart.cena.titulo        — selo «A TUA CORRIDA» da cena do menu v95 (×6)
#   · kart.resultado.recorde  — FURO PRÉ-V95 apanhado pela SUÍTE v95: a chave
#     existia só em en+pt (2/6) desde a v65 — pt-BR/es/fr/hi caíam no fallback
#     EN. O script insere a chave SÓ nos dicionários onde falta.
# Âncora: a linha "kart.hud.deriva" (presente nos 6 dicionários, inserida
# pela v94; os limites de cada dicionário = entre âncoras consecutivas).
# Edição baixo→cima para não deslocar os offsets; IDEMPOTENTE.
# Uso: python3 scripts/add-i18n-v95.py [--verificar]
# ═══════════════════════════════════════════════════════════════════════
import sys

FICHEIRO = "src/contexts/LanguageContext.tsx"
ANCORA = '"kart.hud.deriva"'

# por língua: as chaves v95 (recorde só nos dicionários onde FALTA — en/pt já têm)
CENA = {
    "en": '"Your race"',
    "pt": '"A tua corrida"',
    "pt-BR": '"Sua corrida"',
    "es": '"Tu carrera"',
    "fr": '"Ta course"',
    "hi": '"आपकी दौड़"',
}
RECORDE = {
    "en": None,  # já existe («NEW TRACK RECORD!»)
    "pt": None,  # já existe («NOVO RECORDE DA PISTA!»)
    "pt-BR": '"NOVO RECORDE DA PISTA!"',
    "es": '"¡NUEVO RÉCORD DE PISTA!"',
    "fr": '"NOUVEAU RECORD DE PISTE !"',
    "hi": '"नई ट्रैक रिकॉर्ड!"',
}

ORDEM = ["en", "pt", "pt-BR", "es", "fr", "hi"]  # ordem REAL no ficheiro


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
        # segmento do dicionário = da âncora desta língua à âncora seguinte
        pos = ORDEM.index(lingua)
        fim = idx[pos + 1] if pos + 1 < len(idx) else len(linhas)
        segmento = "".join(linhas[i:fim])
        indent = linha_indent(linhas[i])

        inserir = []
        if '"kart.cena.titulo"' not in segmento:
            inserir.append(f'{indent}"kart.cena.titulo": {CENA[lingua]},')
        if RECORDE[lingua] and '"kart.resultado.recorde"' not in segmento:
            inserir.append(f'{indent}"kart.resultado.recorde": {RECORDE[lingua]},')
        if inserir:
            linhas[i + 1 : i + 1] = [l + "\n" for l in inserir]
            mudou += 1

    with open(FICHEIRO, "w", encoding="utf-8") as f:
        f.writelines(linhas)
    print(f"OK: {mudou} dicionários atualizados ({len(ORDEM)} línguas)")


def linha_indent(linha: str) -> str:
    return linha[: len(linha) - len(linha.lstrip())]


def verificar():
    with open(FICHEIRO, encoding="utf-8") as f:
        texto = f.read()
    alvo = {
        '"kart.cena.titulo"': 6,
        '"kart.resultado.recorde"': 6,
    }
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
