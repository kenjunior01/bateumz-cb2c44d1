#!/usr/bin/env python3
# ═══════════════════════════════════════════════════════════════════════
# v92 — i18n «OS TROFÉUS SEGUEM A CONTA» (perfil.trofeus.nota.*) ×6
# ────────────────────────────────────────────────────────────────────────
# 1) ATUALIZA a nota de convidado "perfil.trofeus.nota" (a v91 tornou-a
#    falsa: o e-sport segue a conta) — nova verdade: aparelho + convite
#    honesto para iniciar sessão.
# 2) INSERE as 4 chaves do estado sincronizado (nota.sinc.conta /
#    aguardar / migracao / erro) abaixo de cada nota.
# Âncora: a linha "perfil.trofeus.nota" (presente nos 6 dicionários, na
# ordem en → pt → pt-BR → es → fr → hi). Edição baixo→cima para não
# deslocar os offsets; IDEMPOTENTE (só aplica o que falta).
# Uso: python3 scripts/add-i18n-v92.py [--verificar]
# ═══════════════════════════════════════════════════════════════════════
import sys

FICHEIRO = "src/contexts/LanguageContext.tsx"
ANCORA = '"perfil.trofeus.nota"'

# por língua: nota de convidado nova + 4 chaves do estado sincronizado
LINGUAS = {
    "en": {
        "nota": "Trophies live on this device — sign in and they start following your account.",
        "sinc": [
            ('"perfil.trofeus.nota.sinc.conta"', '"Your trophies follow your account — they appear on any device you sign in on."'),
            ('"perfil.trofeus.nota.sinc.aguardar"', '"Saving your trophies to your account…"'),
            ('"perfil.trofeus.nota.sinc.migracao"', '"The server migration hasn\'t been applied yet — for now trophies live on this device (declared, nothing fakes)."'),
            ('"perfil.trofeus.nota.sinc.erro"', '"Couldn\'t sync ({motivo}) — trophies live on this device for now."'),
        ],
    },
    "pt": {
        "nota": "Troféus vivem neste aparelho — inicia sessão e passam a seguir a tua conta.",
        "sinc": [
            ('"perfil.trofeus.nota.sinc.conta"', '"Os teus troféus seguem a conta — aparecem em qualquer dispositivo onde inicies sessão."'),
            ('"perfil.trofeus.nota.sinc.aguardar"', '"A guardar os teus troféus na conta…"'),
            ('"perfil.trofeus.nota.sinc.migracao"', '"A migração do servidor ainda não foi aplicada — por agora os troféus vivem neste aparelho (declarado, nada finge)."'),
            ('"perfil.trofeus.nota.sinc.erro"', '"Não foi possível sincronizar ({motivo}) — os troféus vivem neste aparelho por agora."'),
        ],
    },
    "pt-BR": {
        "nota": "Troféus vivem neste aparelho — faça login e passam a seguir a sua conta.",
        "sinc": [
            ('"perfil.trofeus.nota.sinc.conta"', '"Seus troféus seguem a conta — aparecem em qualquer dispositivo em que você fizer login."'),
            ('"perfil.trofeus.nota.sinc.aguardar"', '"Salvando seus troféus na conta…"'),
            ('"perfil.trofeus.nota.sinc.migracao"', '"A migração do servidor ainda não foi aplicada — por enquanto os troféus vivem neste aparelho (declarado, nada finge)."'),
            ('"perfil.trofeus.nota.sinc.erro"', '"Não foi possível sincronizar ({motivo}) — os troféus vivem neste aparelho por enquanto."'),
        ],
    },
    "es": {
        "nota": "Los trofeos viven en este aparato — inicia sesión y pasan a seguir tu cuenta.",
        "sinc": [
            ('"perfil.trofeus.nota.sinc.conta"', '"Tus trofeos siguen tu cuenta — aparecen en cualquier dispositivo donde inicies sesión."'),
            ('"perfil.trofeus.nota.sinc.aguardar"', '"Guardando tus trofeos en tu cuenta…"'),
            ('"perfil.trofeus.nota.sinc.migracao"', '"La migración del servidor aún no se ha aplicado — por ahora los trofeos viven en este aparato (declarado, nada finge)."'),
            ('"perfil.trofeus.nota.sinc.erro"', '"No se pudo sincronizar ({motivo}) — los trofeos viven en este aparato por ahora."'),
        ],
    },
    "fr": {
        "nota": "Les trophées vivent sur cet appareil — connecte-toi et ils suivent ton compte.",
        "sinc": [
            ('"perfil.trofeus.nota.sinc.conta"', '"Tes trophées suivent ton compte — ils apparaissent sur n\'importe quel appareil où tu te connectes."'),
            ('"perfil.trofeus.nota.sinc.aguardar"', '"Enregistrement de tes trophées sur ton compte…"'),
            ('"perfil.trofeus.nota.sinc.migracao"', '"La migration du serveur n\'a pas encore été appliquée — pour l\'instant les trophées vivent sur cet appareil (déclaré, rien ne fait semblant)."'),
            ('"perfil.trofeus.nota.sinc.erro"', '"Impossible de synchroniser ({motivo}) — les trophées vivent sur cet appareil pour l\'instant."'),
        ],
    },
    "hi": {
        "nota": "ट्रॉफ़ी इस डिवाइस पर रहते हैं — साइन इन करें और वे आपके खाते का पालन करने लगते हैं।",
        "sinc": [
            ('"perfil.trofeus.nota.sinc.conta"', '"आपके ट्रॉफ़ी आपके खाते का पालन करते हैं — जिस डिवाइस पर आप साइन इन करते हैं वहां दिखाई देते हैं।"'),
            ('"perfil.trofeus.nota.sinc.aguardar"', '"आपके ट्रॉफ़ी आपके खाते में सहेजे जा रहे हैं…"'),
            ('"perfil.trofeus.nota.sinc.migracao"', '"सर्वर माइग्रेशन अभी तक लागू नहीं हुआ है — फ़िलहाल ट्रॉफ़ी इस डिवाइस पर रहते हैं (घोषित, कुछ भी दिखावा नहीं)।"'),
            ('"perfil.trofeus.nota.sinc.erro"', '"सिंक नहीं हो सका ({motivo}) — ट्रॉफ़ी फ़िलहाल इस डिवाइस पर रहते हैं।"'),
        ],
    },
}

ORDEM = ["en", "pt", "pt-BR", "es", "fr", "hi"]  # ordem REAL no ficheiro


def aplicar():
    with open(FICHEIRO, encoding="utf-8") as f:
        linhas = f.readlines()

    # localiza as 6 âncoras (ordem do ficheiro)
    idx = [i for i, l in enumerate(linhas) if ANCORA in l and "sinc" not in l]
    if len(idx) != len(ORDEM):
        print(f"ERRO: esperava {len(ORDEM)} âncoras, achei {len(idx)}")
        sys.exit(1)

    mudou = 0
    # baixo→cima: a inserção não desloca as âncoras seguintes
    for lingua, i in zip(reversed(ORDEM), reversed(idx)):
        linha = linhas[i]
        indent = linha[: len(linha) - len(linha.lstrip())]

        # 1) nota de convidado nova (idempotente: só se o texto difere)
        if f"{ANCORA}: " not in linha:
            print(f"ERRO: linha âncora inesperada: {linha.strip()[:80]}")
            sys.exit(1)
        novo = f'{indent}{ANCORA}: "{LINGUAS[lingua]["nota"]}",\n'
        if linha != novo:
            linhas[i] = novo
            mudou += 1

        # 2) as 4 chaves sinc (idempotente: não insere se a 1.ª já existe abaixo)
        seguinte = linhas[i + 1] if i + 1 < len(linhas) else ""
        if '"perfil.trofeus.nota.sinc.conta"' in seguinte:
            continue
        inserir = [f"{indent}{chave}: {valor},\n" for chave, valor in LINGUAS[lingua]["sinc"]]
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
        for chave, _ in LINGUAS[lingua]["sinc"]:
            if chave not in texto:
                falhas.append(chave)
    n_nota = texto.count(ANCORA + ":")
    n_sinc = texto.count('"perfil.trofeus.nota.sinc.conta"')
    print(f"notas: {n_nota}/6 · sinc.conta: {n_sinc}/6")
    if falhas or n_nota != 6 or n_sinc != 6:
        print("FALHAS:", falhas)
        sys.exit(1)
    print("VERIFICAÇÃO: 6/6 línguas completas")


if __name__ == "__main__":
    if "--verificar" in sys.argv:
        verificar()
    else:
        aplicar()
        verificar()
