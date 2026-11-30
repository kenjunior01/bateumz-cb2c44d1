#!/usr/bin/env python3
# ═══════════════════════════════════════════════════════════════════════
# v96 — i18n «KART EM GRANDE» (os MOMENTOS da corrida)
# ────────────────────────────────────────────────────────────────────────
# INSERE (×6 dicionários):
#   · kart.ultima  — o banner «ÚLTIMA VOLTA» (gatilho REAL: aviso voltaNova
#     === total de voltas do core; substitui o toast SÓ na última volta)
#   · kart.chegada — texto do momento de chegada (reservado; o flash é
#     decorativo e NÃO usa texto — a chave fica para o próximo uso honesto)
# Âncora: "kart.cena.titulo" (presente nos 6 dicionários desde a v95).
# Edição baixo→cima para não deslocar os offsets; IDEMPOTENTE.
# Uso: python3 scripts/add-i18n-v96.py [--verificar]
# ═══════════════════════════════════════════════════════════════════════
import sys

FICHEIRO = "src/contexts/LanguageContext.tsx"
ANCORA = '"kart.cena.titulo"'

ULTIMA = {
    "en": '"FINAL LAP!"',
    "pt": '"ÚLTIMA VOLTA!"',
    "pt-BR": '"ÚLTIMA VOLTA!"',
    "es": '"¡ÚLTIMA VUELTA!"',
    "fr": '"DERNIER TOUR !"',
    "hi": '"अंतिम चक्कर!"',
}
CHEGADA = {
    "en": '"Finish!"',
    "pt": '"Chegada!"',
    "pt-BR": '"Chegada!"',
    "es": '"¡Meta!"',
    "fr": '"Arrivée !"',
    "hi": '"फ़िनिश!"',
}

ORDEM = ["en", "pt", "pt-BR", "es", "fr", "hi"]  # ordem REAL no ficheiro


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
        if '"kart.ultima"' not in segmento:
            inserir.append(f'{indent}"kart.ultima": {ULTIMA[lingua]},')
        if '"kart.chegada"' not in segmento:
            inserir.append(f'{indent}"kart.chegada": {CHEGADA[lingua]},')
        if inserir:
            linhas[i + 1 : i + 1] = [l + "\n" for l in inserir]
            mudou += 1

    with open(FICHEIRO, "w", encoding="utf-8") as f:
        f.writelines(linhas)
    print(f"OK: {mudou} dicionários atualizados ({len(ORDEM)} línguas)")


def verificar():
    with open(FICHEIRO, encoding="utf-8") as f:
        texto = f.read()
    alvo = {
        '"kart.ultima"': 6,
        '"kart.chegada"': 6,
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
