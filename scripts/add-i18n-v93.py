#!/usr/bin/env python3
# ═══════════════════════════════════════════════════════════════════════
# v93 — i18n «O SELO DO PRÉMIO» (perfil.trofeus.selo.*) ×6
# ────────────────────────────────────────────────────────────────────────
# INSERE as 2 chaves do selo de estado do prémio no cartão do troféu:
#   · perfil.trofeus.selo.reclamado   — «Prémio reclamado» (selo verde)
#   · perfil.trofeus.selo.porReclamar — «Prémio por reclamar» (selo com
#     caminho real até ao detalhe onde vive o claim)
# Âncora: a linha "perfil.trofeus.premio" (presente nos 6 dicionários,
# na ordem en → pt → pt-BR → es → fr → hi). Edição baixo→cima para não
# deslocar os offsets; IDEMPOTENTE (só aplica o que falta).
# Uso: python3 scripts/add-i18n-v93.py [--verificar]
# ═══════════════════════════════════════════════════════════════════════
import sys

FICHEIRO = "src/contexts/LanguageContext.tsx"
ANCORA = '"perfil.trofeus.premio"'

# por língua: as 2 chaves do selo
LINGUAS = {
    "en": [
        ('"perfil.trofeus.selo.reclamado"', '"Prize claimed"'),
        ('"perfil.trofeus.selo.porReclamar"', '"Prize to claim"'),
    ],
    "pt": [
        ('"perfil.trofeus.selo.reclamado"', '"Prémio reclamado"'),
        ('"perfil.trofeus.selo.porReclamar"', '"Prémio por reclamar"'),
    ],
    "pt-BR": [
        ('"perfil.trofeus.selo.reclamado"', '"Prêmio resgatado"'),
        ('"perfil.trofeus.selo.porReclamar"', '"Prêmio a resgatar"'),
    ],
    "es": [
        ('"perfil.trofeus.selo.reclamado"', '"Premio reclamado"'),
        ('"perfil.trofeus.selo.porReclamar"', '"Premio por reclamar"'),
    ],
    "fr": [
        ('"perfil.trofeus.selo.reclamado"', '"Prix réclamé"'),
        ('"perfil.trofeus.selo.porReclamar"', '"Prix à réclamer"'),
    ],
    "hi": [
        ('"perfil.trofeus.selo.reclamado"', '"पुरस्कार प्राप्त कर लिया"'),
        ('"perfil.trofeus.selo.porReclamar"', '"पुरस्कार का दावा बाकी"'),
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

        # idempotente: não insere se a 1.ª chave do selo já existe abaixo
        seguinte = linhas[i + 1] if i + 1 < len(linhas) else ""
        if '"perfil.trofeus.selo.reclamado"' in seguinte:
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
    n_rec = texto.count('"perfil.trofeus.selo.reclamado"')
    n_por = texto.count('"perfil.trofeus.selo.porReclamar"')
    print(f"selo.reclamado: {n_rec}/6 · selo.porReclamar: {n_por}/6")
    if falhas or n_rec != 6 or n_por != 6:
        print("FALHAS:", falhas)
        sys.exit(1)
    print("VERIFICAÇÃO: 6/6 línguas completas")


if __name__ == "__main__":
    if "--verificar" in sys.argv:
        verificar()
    else:
        aplicar()
        verificar()
