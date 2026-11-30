# REA v97 — «GARAGEM DE VITRINE»: barras de stats REAIS + garagem desktop de produto

Data: 2026-12-01 · Pedido contínuo: «O jogo de kart ja esta muito atualizado?? tanto em design em apresentacao e tudo, e tambem nao esqueca do layout e design da plataforma na versao desktop para que eteja muito avancado e muito boa» — a v94 trouxe a ARTE/vitrine, a v95 o MOVIMENTO/HUD, a v96 os MOMENTOS+menu desktop; o utilizador mandou «escolha» (escolher a fatia seguinte) e a v97 fecha o pedaço que continuava mobile-nascido: a GARAGEM.

## §1 A fatia

A garagem era o último ecrã importante do kart sem tratamento de vitrine nem de desktop:
- a prévia do kart era uma linha pequena (arte 128×80 fixa) sem NENHUM número de desempenho;
- as 5 stats só apareciam como TEXTO corrido no botão da garagem do menu («Vel. máx 152 km/h · Turbo ×1.32 · …»);
- o modal era UMA coluna `max-w-4xl` em todos os ecrãs — no 1600×900 metade da largura morria vazia;
- os cartões de pista tinham arte `h-14` igual no telemóvel e no desktop, e o RECORDE de cada pista (dado que o save JÁ guarda desde a v65) só aparecia para a pista selecionada, escondido na pílula de progressão.

## §2 Diagnóstico (com código, não com intuição)

- `statsDe(kartId, melhorias)` (core.ts, isomórfica) devolve `velMax/acel/virada/grip/turboMult/turboDur/stunReducao/poderArma` — a MESMA fonte que o motor usa na pista. A aritmética dos tetos é toda no core: `velMax = k.velMax + motor·1.3` · `acel = k.acel + pneus·0.35` · `turboMult = 1.32 + turbo·0.03` · `stunReducao = clamp(k.blind·0.05 + blind·0.09, 0, 0.6)` · `poderArma = k.armas + armas·0.15`. Logo as barras podem ser HONESTAS por construção: fração = valor / teto-alcançável (o melhor kart da casa com a melhoria a 5), declarada em `TETO_STATS`.
- `custoMelhoria(0) = 140` e o save tem moedas reais — comprar na garagem é o gatilho perfeito para provar que a barra é VIVA (a compra re-rende e a barra muda com o valor novo de statsDe).
- `save.recordes[pistaId]` é gravado pelo fim de corrida (fimCorridaSolo → guardar) e validado por `validarSaveKart` (clamp 1..3600 s, só ids de PISTAS) — o chip no cartão é o MESMO dado que o HUD anuncia como recorde.
- O km/h ×4 é a MESMA conta que o HUD usa (`Math.round(hud.vel * 4)`) — os cartões de kart mostram `Math.round(k.velMax * 4)`.
- FURO PRÉ-V97 de i18n (existe desde a v65): `kart.garagem.*` (7) e `kart.stats.*` (5) só existiam em en+pt — pt-BR/es/fr/hi caíam no fallback EN silenciosamente (auditado por script: 0 nos 4 dicionários). Com o painel de stats em vitrine, 4 rótulos das barras ficariam em EN e 1 traduzido — mistura visível. Padrão da casa v95 (recorde 2/6→6/6): fecha-se o buraco inteiro.

## §3 Implementação (BateuKart.tsx + LanguageContext.tsx — ZERO módulos novos)

### §3.1 Barras de stats (BarrasStats)
- `TETO_STATS` declarado com a aritmética do core comentada linha a linha (48,0 · 18,25 · 1,47 · 0,6 · 1,25).
- 5 barras: Velocidade (`152 km/h` ×4 como no HUD), Aceleração (`13.5`), Turbo (`×1.32`), Blindagem (`−0%`), Armas (`+0%`) — o RÓTULO é sempre o valor REAL; a LARGURA é a fração do teto (clamp 0..1, mínimo visual 2%). `data-frac` com 3 casas para prova. Largura transita por `transition-all duration-300` — barras são ESTÁTICAS (zero keyframes, zero timers: nada para o reduced-motion desligar).
- Vivem na prévia da garagem, sob nome+descrição, com o título do painel (`kart.garagem.stats`).

### §3.2 Garagem desktop ≥lg
- Corpo do modal em DUAS colunas `lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]`: CARROS à esquerda, MELHORIAS à direita — tudo à vista sem rolagem desnecessária; telemóvel mantém a pilha de sempre (classes só com prefixo lg).
- Prévia do kart MAIOR: `w-full h-24 sm:w-32 sm:h-20 lg:w-56 lg:h-28` (224 px de largura no desktop provado).
- Karts em `lg:grid-cols-1` (cartão de linha inteira na coluna esquerda).
- Cartões de kart ganham o chip de velocidade REAL (`kart-kart-vel-{id}`, ex. «166 km/h» do Tanque) antes da descrição.

### §3.3 Cartões de pista
- Arte `h-14 lg:h-24` (96 px no desktop).
- Chip de RECORDE por pista quando `save.recordes[p.id] !== undefined`: pílula verde com Timer + `m:ss` (`kart-pista-recorde-{id}`) na linha de baixo do cartão, ao lado do texto de voltas/bloqueio. SEM recorde → SEM chip (nada inventa; provado com o vulcão).

### §3.4 i18n (scripts/add-i18n-v97.py, idempotente)
- 2 chaves NOVAS ×6: `kart.garagem.stats` (Performance/Desempenho/Rendimiento/Performance/प्रदर्शन) e `kart.stats.acel` (Acceleration/Aceleração/Aceleración/Accélération/त्वरण).
- FURO fechado: as 12 chaves `kart.garagem.*` (7) + `kart.stats.*` (5) chegam a pt-BR/es/fr/hi (48 inserções; en/pt já tinham). Verificação 6/6 para as 14 chaves; 2.ª corrida: 0 operações.

## §4 Provas

- test-kart-v97.mjs NOVO **36 verdes / 0 falhas ×2 corridas consecutivas**:
  - A garagem ×12: 5 barras · frações EXATAS do teto (0.792/0.740/0.898/0.000/0.000 para o Vira-Lata sem melhorias) · valores EXATAS (152 km/h/13.5/×1.32/−0%/+0%) · compra REAL (500→360 moedas no save) atualiza a barra EM VIVO (frac 0.819 = 39.3/48, «157 km/h» = 39.3·4);
  - B desktop ×3: colunas LADO A LADO (Δx 439) · mesma linha (Δy 0) · prévia 224 px;
  - C cartões de kart ×4: 152/146/166/158 km/h — o registo KARTS ×4;
  - D pista ×4: recorde praia «10:00» (600 s) · deserto «12:30» (750 s) · vulcão SEM chip · arte 98 px ≥ 88 (lg:h-24);
  - E mobile 390 ×4: pilha (melhorias y 852 > karts y 498) · 5 barras · chip presente · ZERO overflow;
  - F i18n ×6: EN vivo «Acceleration» + «Performance» · PT vivo «Aceleração» + «Desempenho» · zero chaves cruas · 14 chaves ×6 NO FICHEIRO;
  - G zero pageerror.
- REGRESSÃO (21 suítes verdes): kart-v65 65/0 · kart-arte-v94 38/0 · kart-v95 34/0 · kart-v96 38/0 · desktop-v74 42/0 · desktop-v85 46/0 · desktop-v89 37/0 · desktop-v90 38/0 · nav-v79 83/0 · retencacao-v78 38/0 · retencao-v83 39/0 · desbloqueios-v80 38/0 · home-dinamica 24/0 · som-v67 58/0 · gfx-v69 28/0 · auditoria-v40 50/0 · kart-batalha-v68 30/0 · esport-v86 44/0 · trofeus-v87 39/0 · trofeus-v92 40/0 · trofeus-v93 39/0 · esport-conta-v91 63/0 · kart-ia-v76 49/0 · kart-ia-v77 26/0 (a 1.ª corrida deu 25/1 na linha «bots APANHAM itens» — timing de bots sob SwiftShader; a re-corrida com v97 aplicada deu 26/0, a classe de flake conhecida).
- GATES: tsc -b 0 · tsc app 0 · build OK **4526 módulos** (= v96, ZERO módulos novos).
- shots-v97: 4 capturas non-blank (100% ratio non-white) e VERIFICADAS À VISTA: garagem 1600 em 2 colunas com as barras a 157 km/h pós-compra · menu 1600 com chips de recorde nas pistas · garagem 390 em PT com pilha intocada · garagem PT 1600.

## §5 Honesto (o que fica)

- As barras NORMALIZAM pelo teto alcançável — um kart base já nasce com 79% da barra de velocidade (38/48); a barra não promete «falta X% para o máximo absoluto», é uma FRAÇÃO declarada. Os NÚMEROS são sempre os valores reais de statsDe (a mesma função do motor).
- O chip de recorde usa o MESMO registo que o HUD grava (save.recordes) — em rede o recorde continua a ser do aparelho (como desde a v65; nada muda).
- A garagem continua a recusar compra sem moedas/nível (kartDesbloqueado intocado) — a vitrine mostra a verdade, não vende.
- desktop-v88 e web-v262 continuam no registo de flakes de ambiente (chromium 1243 ausente no sandbox; registo v91-v96).
- Próximas fatias naturais: varridura i18n completa das restantes chaves kart.* que caem no fallback EN em es/fr/hi/pt-BR (o furo v97 fechou garagem+stats; o resto do bloco v65 continua en+pt) · cosméticos do catálogo v80 na garagem (molduras/títulos) · brackets 2+ humanos na sala online · comparação «antes/depois» na prévia ao passar o rato numa melhoria.
