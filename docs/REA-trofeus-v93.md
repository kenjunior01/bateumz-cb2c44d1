# REA — v93 «O SELO DO PRÉMIO»

Data: 2026-11-30 · Base: 2ce589e (v92) · Teste: `test-trofeus-v93.mjs` **39/39 ×2**

## §1 — Pedido e fatia escolhida

O Stage Summary da v92 deixou declaradas as «Próximas fatias naturais» — a primeira, e a única cujos dados JÁ viajam desde a v91, é o **selo «Prémio reclamado» no cartão do troféu**: «o premioReclamado já viaja na v91». O campo existe na fonte desde a v86 (`premioReclamado: false` na criação de torneios e ligas), o claim é 1× e escreve-o (`clamarPremioTorneio`/`clamarPremioLiga`), o `esport_conta` da v91 transporta-o (merge por CLAIMED VENCE) — mas a vitrine de troféus, a superfície mais emocional do perfil, mostrava apenas «+N Pontos Bateu» SEM dizer se o prémio fora já reclamado. O campeão tinha de abrir o detalhe um a um para descobrir o que falta reclamar. A v93 fecha essa fatia SEM regras novas no núcleo do e-sport, SEM migração nova e SEM segunda store: expõe o estado que já existe.

## §2 — Diagnóstico (com código, não por confiança)

1. **A fonte já sabia — a vitrine não dizia.** `esport.ts` carrega `premioReclamado` em `TorneioEsport` e `LigaEsport` (criação v86: `false`), o claim REAL passa-o a `true` e regista o histórico «Prémio clamado: N Pontos Bateu»; `esportConta.ts` hidrata-o com `boolLimpo` e o merge dá vitória ao `true` (claimed vence — linhas 231/239). O `TrofeuEsport` derivado por `trofeus.ts` NÃO carregava o campo: a vitrine (`CartaoTrofeu`) mostrava o valor do prémio e o selo «CAMPEÃO», mas o ESTADO do prémio era invisível.
2. **Não é furo de reatividade — verificado.** A vitrine v92 já re-lê FRESCO no `bateu:esport` (o claim REAL dispara `guardarEsport` → gatilho v91 → evento), logo o selo nasce reativo sem uma linha extra: basta a fonte carregar o campo.
3. **Honestidade do «não reclamado»**: um selo que só diga «reclamado» deixa o estado oposto mudo. O estado «por reclamar» é REAL e AÇÃO-ÁVEL (o troféu existe exactamente quando `terminado` + campeão «eu» — logo `podeClamar` é verdadeiro sempre que o troféu existe sem claim); o selo «por reclamar» leva portanto ao DETALHE real (`/tournaments/local-…` ou `/ligas/local-…`), onde vive o botão de claim do v86/v91. Ids de troféu = id de origem com prefixo («torneio-»/«liga-») → o `href` é derivado, nunca inventado; prefixo desconhecido → selo sem link.

## §3 — Implementação (padrão da casa, zero regras novas)

1. **Núcleo (`trofeus.ts`, cirurgia mínima)**: `TrofeuEsport` ganha `premioReclamado: boolean` derivado da fonte com a mesma disciplina anti-podre do resto do ficheiro: `t.premioReclamado === true` (e o mesmo para ligas) — `undefined`/podre/«1» string → `false` (claimed SÓ se a fonte o prova; nada de «quase reclamado» inventado). Cabeçalho documentado (v93). ZERO mudanças na regra de derivação (campeão/pódio/competições/pureza byte-a-byte) — a suíte v87 39/0 permanece intacta.
2. **Vitrine (`VitrineTrofeus.tsx`)**: o `CartaoTrofeu` mostra o SELO DO PRÉMIO por estado real —
   - `premioReclamado` → selo verde com `CheckCircle2` «Prémio reclamado» (`data-testid="perfil-trofeus-selo-premio"` `data-premio="reclamado"`);
   - caso contrário → selo âmbar «Prémio por reclamar» com `Coins`, como `<Link>` para o detalhe REAL (`hrefDoTrofeu`: «torneio-» → `/tournaments/…`, «liga-» → `/ligas/…`; `data-href` para prova); prefixo desconhecido → o mesmo selo sem link (honesto em ambos os casos).
3. **i18n ×6**: `scripts/add-i18n-v93.py` (padrão add-i18n-v92.py) — insere `perfil.trofeus.selo.reclamado` e `perfil.trofeus.selo.porReclamar` nos 6 dicionários (en/pt/pt-BR/es/fr/hi), ancorado em `perfil.trofeus.premio`, baixo→cima, IDEMPOTENTE (2.ª corrida = 0 operações; verificação 6/6).
4. **Nada mais toca**: `esport.ts`, `esportConta.ts`, `esportStore.ts`, migrações, claim UI dos detalhes — tudo INTACTO. Zero migração, zero módulos novos no build (4525 = v92).

## §4 — Provas (`test-trofeus-v93.mjs` NOVO — 39 verdes / 0 falhas ×2 corridas consecutivas)

**A. Núcleo (14)** — UM bundle esbuild com UMA instância (esport+trofeus+esportConta — lição v92): campeão REAL de campo F1 → troféu nasce POR RECLAMAR · claim REAL devolve 500 e o troféu vira reclamado (derivação = fonte) · histórico da fonte regista «Prémio clamado» · claim 2.ª vez → null (claim é 1×) · PUREZA byte-a-byte mantida com o campo novo · T2 reclamado · liga REAL campeã → troféu tipo liga por reclamar · claim da liga → 400 + selo vira · anti-podre ×2 (campo ausente e string «1» → por reclamar) · sementes do E2E reconstruídas limpas · absorção (união v91) mantém os TRÊS troféus com estados RESPECTIVOS · round-trip do servidor (`boolLimpo`) mantém os selos.

**B. E2E (25, sessão fake `sb-ref` + rotas REST mockadas padrão v91, pull vazio — tudo o que a vitrine mostra veio do convidado por ABSORÇÃO, fluxo real)**
- **B1 três estados à vista**: 3 troféus REAIS (torneio por reclamar + torneio reclamado + liga por reclamar) → selo certo por cartão + `data-href` REAL (`/tournaments/local-…`, `/ligas/local-liga-…`) + texto PT («Prémio reclamado») + zero erros.
- **B2 ciclo REAL torneio**: clicar o selo → aterra no DETALHE (`waitForURL /tournaments/…`) → o botão `torneio-local-clamar` está à vista → clicar → `torneio-local-reclamado` aparece → `/profile` → o selo do troféu VIROU reclamado (a fonte foi escrita pelo claim REAL — zero edição manual de localStorage) · T2/L1 intactos · zero erros.
- **B3 ciclo REAL liga**: o mesmo ciclo pela liga (`liga-local-clamar` → `liga-local-reclamado` → selo da liga virou reclamado) · torneios intactos · zero erros.
- **B4 i18n EN + mobile 390**: «Prize to claim» / «Prize claimed», NENHUMA chave crua, sem overflow horizontal · zero erros.
- Shots reais da suíte em `shots-v93/` (4 capturas: três estados, pós-claim torneio, pós-claim liga, mobile EN — non-blank verificado 21-24%).

**Regressão (16 suítes verdes)**: trofeus-v92 **40/0** · esport-conta-v91 **63/0** · trofeus-v87 **39/0** · esport-v86 **44/0** (solo — corrida de portas do próprio vite em bateria, padrão documentado desde a v92) · nav-v79 **83/0** · desktop-v85 **46/0** · desktop-v89 **37/0** · desktop-v90 **38/0** · retencacao-v78 **38/0** · retencao-v83 **39/0** · retencao-v84 **67/0** · home-dinamica **24/0** · auditoria-v40 **50/0** · desktop-v74 **42/0** · kart-v65 **65/0** · trofeus-v93 **39/0 ×2**.

**GATES**: `tsc -b` 0 · `tsc -p tsconfig.app.json --noEmit` 0 · `npm run build` OK (**4525 módulos** — igual à v92: zero módulos novos, a v93 só expôs estado que já existia).

**Flakes de ambiente conhecidos (mesmo registo da v92, provados com BASELINE lá)**: `desktop-v88` e `web-v262` continuam instáveis neste sandbox (timing de compilação/animação, falhas diferentes entre corridas) — fora da bateria por prova de baseline v91-limpa já executada na v92; re-provar em sandbox calmo.

## §5 — Honestidade (o que fica)

- O selo diz a VERDADE da fonte: sem claim provado, o troféu mostra «por reclamar» — mesmo que o jogador ACHRE que já reclamou; claimed é booleano === true, nunca inferido do histórico.
- O selo «por reclamar» é um caminho REAL até à ação, não um toque decorativo: leva ao detalhe onde vive o botão de claim (v86/v91) — o ciclo fica fechado num clique.
- Para o CONVIDADO tudo continua a funcionar no aparelho (a vitrine é da chave ativa desde a v91/v92); o chip de sincronização declara o estado — nada finge servidor.
- Troféus ligados a cosméticos do catálogo v80 (molduras/títulos), brackets com 2+ humanos online, sincronizar a preferência de contraste à conta e o ouvinte `storage` cross-tab continuam nas fatias seguintes declaradas pela v92.
