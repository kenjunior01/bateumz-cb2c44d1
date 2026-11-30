# REA — v95 «KART EM MOVIMENTO»: cinemática da corrida + HUD desktop

**Pedido-mãe (a linha que guia a v94 e agora a v95):** «O jogo de kart ja esta muito atualizado?? tanto em design em apresentacao e tudo, e tambem nao esqueca do layout e design da plataforma na versao desktop para que esteja muito avancado e muito boa» — a v94 trouxe a ARTE (vitrine); a v95 traz o MOVIMENTO (cinemática) e o HUD do ECRÃ GRANDE.

## 1. A fatia

A v94 deixou o kart com arte real (menu, garagem, HUD de arco, pódio). O que faltava era a camada seguinte de apresentação — a que faz a corrida SENTIR-se arcade:

1. **Cena da corrida no menu** — o jogador escolhe pista/voltas/dificuldade em cartões dispersos; faltava VER a corrida que está a montar.
2. **Anúncio de item** — o item aparece no slot de repente; um kart arcade tem ROLETA.
3. **Resultados planos** — o pódio v94 é estático; falta a celebração (confete, payout que conta, recorde que brilha).
4. **HUD igual no telemóvel e no desktop** — no ≥lg sobra ecrã e o HUD continuava em tamanho de telemóvel.

## 2. Diagnóstico (com código, não com palpite)

- **O recorde JÁ viaja**: o core calcula `payout.recode` (core.ts `fimCorridaSolo`: `jogador.tempoFim < e.recordeAnterior`) desde a v65 — a UI mostrava um texto (linha 1085) sem destaque, sem selo, sem prova. NADA de regra nova: só superfície.
- **O aviso REAL de item existe**: `aoAviso({ itemNovo })` dispara do evento `t === "item"` do core (motor.ts drenarEventos) — a roleta tem gatilho REAL, não inventado.
- **O desenho do minimapa escala sozinho**: `desenharMinimapa(ctx, mini.width)` — mudar o `width` do canvas muda o desenho; nenhuma linha de desenho tocada.
- **Contrato da suíte v65**: `[data-testid="kart-payout"]` tem de manter `/\+\d+/` no innerText — 1.º patch quebrou-o («+» e número viraram dois flex items → innerText «+\n29\nmoedas»); a suíte v95 correu, o v65 caiu 64/1, a causa foi isolada com probe e o FIX vive na UI (prefixo dentro do span), não no teste.
- **FURO PRÉ-V95 apanhado pela suíte v95 (D2)**: `kart.resultado.recorde` existia só em en+pt (2/6) desde a v65 — pt-BR/es/fr/hi caíam no fallback EN. Corrigido no script v95 (inserção nos 4 dicionários que faltavam).

## 3. Implementação

### 3.1 Cena da corrida (`kart-cena`)
- Banner no menu (abaixo da barra de XP, acima da grelha de 2 colunas ≥lg): `ArtePista` da pista SELECIONADA (h-28, `xMidYMid slice` recorta bem) + `ArteKart` do kart SELECIONADO por cima (canto inferior direito, drop-shadow) + chips com dados REAIS: nome do registo PISTAS · voltas escolhidas · dificuldade da forma de jogar · selo «A TUA CORRIDA» (`kart.cena.titulo` ×6).
- Atualiza EM VIVO com a seleção (provado: praia → deserto muda o chip e o svg).
- data-testids: `kart-cena`, `kart-cena-pista`, `kart-cena-kart`, `kart-cena-titulo`.

### 3.2 Roleta do item (`kart-item-roleta`)
- Gatilho: `aoAviso` → `iniciarRoleta()` (useCallback estável; ZERO timers órfãos — cleanup no unmount e cancelamento quando o item é USADO a meio (`hud.item → null`)).
- 9 passos × 90 ms (~0,8 s) a ciclar os ícones reais de `ICONES_ITEM` e ASSENTA no item REAL (`hud.item` — o slot nunca mostra um item que não existe; o botão é utilizável durante a roleta, o item é do core).
- `prefers-reduced-motion`: a roleta nem começa (matchMedia) — o item real aparece de imediato; anel âmbar (`ring-2`) durante o giro; pop ao assentar (`kart-roleta-pop`).
- data-rodando="1" durante, ausente depois — prova da transição.

### 3.3 Resultados cinematográficos
- **CONFETE** (`kart-confete`): 26 flocos CSS (4 cores, largura/altura/atraso variados, `kart-confete-cair` 2,1 s) — gatilho REAL `!hud.batalha && hud.posicao <= 3`; `pointer-events-none` + `aria-hidden`.
- **PAYOUT CONTADO** (`kart-payout-num`): rAF 0 → `payout.moedas` em 1,1 s ease-out cúbico, `data-fim="1"` quando assenta no valor EXATO; `prefers-reduced-motion` → valor direto; o «+» vive DENTRO do span (contrato v65 do innerText mantido byte-a-byte).
- **SELO DE RECORDE** (`kart-recorde`): passa de texto solto a pílula esmeralda com brilho (`kart-recorde-brilho`) — o campo é o `payout.recode` REAL do core.
- Modal mais largo no ≥lg (560 px, p-8), título `lg:text-3xl`, pódio `lg:gap-3` com colunas `lg:w-36`.

### 3.4 HUD desktop ≥lg
- **Minimapa 176** (matchMedia `(min-width: 1024px)`, VIVO — encolhe para 140 a meio da corrida se o viewport encolher; `data-lado` para prova; o desenho usa `mini.width`, ZERO linhas de desenho tocadas).
- **Velocímetro 164 px** (`lg:w-[164px] lg:h-auto` no svg do arco v94) + número `lg:text-3xl`.
- **Pílulas maiores**: posição `lg:text-4xl`, volta/tempo/moedas `lg:text-sm lg:px-4 lg:py-2`.

### 3.5 CSS (`index.css`, bloco v95)
`kart-confete-cair` · `kart-roleta-giro` · `kart-roleta-pop` · `kart-recorde-brilho` — tudo transform/opacity/filter (a régua de performance dos jogos intocada) + `@media (prefers-reduced-motion: reduce)` a desligar as 4 classes (e o TS salta a roleta/contagem por matchMedia).

### 3.6 i18n ×6 (scripts/add-i18n-v95.py, idempotente)
- `kart.cena.titulo` ×6 (en/pt/pt-BR/es/fr/hi).
- `kart.resultado.recorde` **nos 4 que faltavam** (pt-BR/es/fr/hi) — furo pré-v95 fechado; en/pt já tinham.
- 2.ª corrida: 0 operações (idempotente); verificação 6/6.

## 4. Prova

**`test-kart-v95.mjs` NOVO — 34 verdes / 0 falhas ×2 corridas consecutivas** (PW + vite :8099, PW_CHROME=headless_shell-1200):
- **A menu 1600 ×5**: cena com ≥2 svgs (pista+kart), chip = nome REAL do registo (`Praia do Bateu`), atualização EM VIVO ao selecionar o deserto (nível 3 por XP REAL semeado: `xpTotalAteNivel(3)+10`), svg do deserto DENTRO da cena, zero chaves cruas.
- **B roleta + HUD desktop ×6**: fase corrida pelo núcleo, minimapa `data-lado=176` no ≥lg, velocímetro 164 px, **roleta RODA no aviso real** (gancho da casa `tpCaixaMaisPerto` — padrão v65/v67/v69/v70) e **ASSENTA no item REAL** (`estado().item=casca` ↔ slot «🟢»), zero pageerror.
- **C resultados ×8**: chegada real por `tpProgresso(0.985)+dirigirAuto`, **confete ×26 flocos com posição REAL 1º**, payout contado assenta no valor EXATO do core (400 = payout.moedas), selo de recorde REAL (`payout.recode=true` com recorde semeado 600 s) em PT («NOVO RECORDE DA PISTA!»), pódio v94 intacto, tabela de 12 posições intacta, modal 560 px no desktop.
- **E responsivo em VIVO ×2**: viewport encolhe para 390 a meio da mesma página → minimapa `data-lado=140`; volta a 1600 → 176 (matchMedia vivo, sem reload).
- **D i18n ×6**: chaves ×6 no dicionário + EN vivo (2.ª corrida): cena «Your race», selo «NEW TRACK RECORD!», payout «coins», confete igualmente real.
- **F mobile 390 ×4**: cena presente e sem transbordar (358 px ≤ 372), zero chaves cruas, sem overflow horizontal.
- **G zero pageerror** em todas as superfícies.

**Regressão — 22 suítes verdes**: kart-arte-v94 38/0 (A1/F3 atualizados para a superfície nova: ≥1 svg por pista e 4/4 no telemóvel — 3 cartões + cena v95) · kart-v65 65/0 (contrato do payout restaurado pelo FIX da UI) · kart-batalha-v68 30/0 · som-v67 58/0 · gfx-v69 28/0 · desktop-v74 42/0 · desktop-v85 46/0 · desktop-v89 37/0 · desktop-v90 38/0 · nav-v79 83/0 · retencacao-v78 38/0 · retencao-v83 39/0 · retencao-v84 67/0 · desbloqueios-v80 38/0 · home-dinamica 24/0 · auditoria-v40 50/0 · esport-v86 44/0 · trofeus-v87 39/0 · trofeus-v92 40/0 · trofeus-v93 39/0 · esport-conta-v91 63/0 · kart-ia-v76 49/0 · kart-ia-v77 26/0 (E2E com PW_CHROME).

**Flakes de ambiente com registo anterior (padrão v89/v92/v94)**: ciclo-v79 44/1 — a MESMA linha de sempre («Prémios» na navegação própria) com baseline limpa provado na v94; desktop-v88 e web-v262 permanecem no registo (chromium 1243 ausente no sandbox; a suíte v95 corre com o headless_shell-1200 igual ao runner v94).

**Gates**: `tsc -b` 0 · `tsc app` 0 · `build` OK **4526 módulos** (= v94 — ZERO módulos novos: tudo vive em ficheiros existentes). Shots `shots-v95/` 6 capturas (non-blank verificado: desvio 22-55).

## 5. Honestidade (o que fica)

- A roleta é **anúncio COSMÉTICO** de um evento real — o item mostrado ao fim é o `hud.item` do core, e o slot é utilizável durante a roleta (nada bloqueia, nada finge sorteio).
- O confete tem **gatilho REAL** (posição ≤3 do core) — corridas sem pódio não têm confete; batalhas nunca têm.
- O selo de recorde é o **`payout.recode` do core** — o mesmo número que grava o save; nada de «quase recorde».
- A cena do menu é **arte declarativa** (padrão v94) — as cores vêm dos registos PISTAS/KARTS; não é um render do motor 3D.
- O i18n do KART ainda tem chaves antigas (v65) só em en+pt com fallback EN para es/fr/hi (o t() não deixa vazar chave crua) — a varridura completa es/fr/hi/pt-BR do kart fica **declarada como fatia futura**.
- desktop-v88 / web-v262 / ciclo-v79 permanecem no registo de flakes de ambiente, com baseline das versões anteriores.
