# REA v96 — «KART EM GRANDE»: os MOMENTOS da corrida + o menu em modo desktop

Data: 2026-11-30 · Base: v95 (33e5bab) · Módulos: 4526 (= v95, ZERO novos)

## 1. A fatia

Pedido contínuo do utilizador — «O jogo de kart ja esta muito atualizado?? tanto em design em
apresentacao e tudo, e tambem nao esqueca do layout e design da plataforma na versao desktop para
que eteja muito avancado e muito boa» — que a v94 serviu com a ARTE/vitrine e a v95 com o
MOVIMENTO/HUD. A v96 fecha a próxima fatia honesta das duas frentes:

1. **OS MOMENTOS DA CORRIDA** — o que falta depois da contagem pop (v94), da roleta (v95) e do
   confete (v95) são os dois picos emocionais de TODA a corrida: **entrar na última volta** e
   **cruzar a chegada**. Hoje a última volta tinha só um toast igualzinho às outras; a chegada
   cortava a seco para os resultados.
2. **O MENU EM MODO DESKTOP** — o menu do kart no ≥lg era uma coluna centrada com o cabeçalho
   empilhado (título → sub → notas → botões → progressão → XP → cena): a 1600×900 metade da
   dobra era cabeçalho. Passa a cabeçalho em LINHA (título à esquerda, progressão à direita) com
   a cena MAIOR (h-28 → lg:h-40) e um AMBIENTE animado de fundo — o ecrã grande ganha uma página
   de produto, não um telemóvel esticado.

## 2. Os MOMENTOS (gatilho REAL do core, nada inventado)

### 2.1 BANNER «ÚLTIMA VOLTA» (`kart-ultima-volta`)

- **Gatilho REAL**: o core emite `{ t: "volta", id, volta }` quando `voltaNova = floor(sTotal /
  comprimento) + 1` ultrapassa a volta do corredor (core.ts 1023-1026). O motor traduz para
  `avisos.voltaNova` (motor.ts 1219) e o `aoAviso` do BateuKart compara com o total REAL da
  corrida (`voltasTotalRef` — definido na construção do motor, honesto também em rede via
  `inicioRede.voltas`): `a.voltaNova === voltasTotalRef.current && voltasTotalRef.current >= 2`
  → banner; as voltas normais mantêm o toast de sempre.
- **Anatomia**: faixa laranja→vermelha com borda âmbar, texto `t("kart.ultima")`
  («ÚLTIMA VOLTA!» / «FINAL LAP!» / «¡ÚLTIMA VUELTA!» / «DERNIER TOUR !» / «अंतिम चक्कर!»),
  3xl/5xl no desktop, auto-desaparece em 2,1 s (timer no ref — `mostrarUltimaVolta` limpa o
  anterior, ZERO timers órfãos, `limparMomentos()` no unmount E no cleanup do efeito do motor:
  nenhuma corrida herda o momento da anterior).
- **CSS**: `kart-ultima-anim` — scale 0.55→1.12→1 com fade, 2,1 s `cubic-bezier(0.22,1,0.36,1)`,
  transform/opacity só. Em `prefers-reduced-motion: reduce` a animação morre MAS o texto fica
  (é informação, não decoração) — a suíte prova com a Web Animations API
  (`getAnimations().length === 0`; o `animationName` no headless shell 1200 reporta "" em
  frames de borda — o getAnimations() é autoritativo).

### 2.2 FLASH DE CHEGADA (`kart-flash-chegada`)

- **Gatilho REAL**: a transição `corrida→fim` no `aoHud` (o motor empurra o hud NO momento da
  mudança de fase — motor.ts 1070 `if (this.corrida.fase !== antes ...) empurrarHud()`). O
  componente guarda `faseAnteriorRef` e dispara o flash SÓ nessa transição, só em corridas
  (`modoJogoRef.current !== "batalha"`), antes de qualquer outro ramo (o early-return do payout
  online fica DEPOIS).
- **Anatomia**: overlay radial branco→âmbar (`kart-chegada-flash`), opacidade 0.85→0 em 0,7 s,
  `pointer-events-none`, `aria-hidden`, ZERO texto — é o flash da fotografia de chegada, não um
  anúncio. Em `prefers-reduced-motion` nem nasce (o TS salta-o; o CSS tem segunda linha de
  defesa com `opacity: 0`).

## 3. O MENU EM MODO DESKTOP

### 3.1 Cabeçalho em LINHA ≥lg

- `<div className="w-full max-w-6xl lg:flex lg:items-center lg:justify-between lg:gap-10">`:
  coluna do TÍTULO (h1 + sub + notas + botões som/gfx, `lg:items-start lg:text-left`) e coluna
  da PROGRESSÃO (`lg:w-[420px]`: save-info + barra de XP). No telemóvel é a coluna centrada de
  SEMPRE (zero mudança visual — provado: título x-centro 195 ≈ 195, save-info ABAIXO).
- **Prova de dobra** (1600×900): título y 132 (< 250), fundo da cena y 518 (< 900), pistas
  y 584 (< 900) — o cabeçalho + cena + pistas cabem NA DOBRA.

### 3.2 Cena maior + ambiente

- Cena da corrida v95: `max-w-4xl → lg:max-w-6xl`, ArtePista `h-28 → lg:h-40`, ArteKart
  `w-28 h-14 → lg:w-44 lg:h-[5.5rem]` — o trailer da corrida no ecrã grande (mesmos SVGs,
  zero arte nova).
- **AMBIENTE** (`data-kart-ambiente="1"`, `aria-hidden`, `pointer-events-none`, primeiro filho
  do menu; o conteúdo ganhou `relative` para ficar por cima): `kart-ambiente-linhas` — dois
  `repeating-linear-gradient` diagonais (branco 4,5% + âmbar 5%) a deslizar a 9 s
  (`background-position`, sem layout/paint pesado) + duas auroras radiais (laranja 32% e
  púrpura 22%, `blur(90px)`, translate/scale lentos a 11 s, delay −5,5 s na segunda).
  `prefers-reduced-motion` desliga TODAS (o menu fica estático mas com as linhas visíveis).

## 4. i18n + FURO PRÉ-EXISTENTE da suíte v95 (com baseline)

- **Novas chaves** `kart.ultima` + `kart.chegada` ×6 dicionários via
  `scripts/add-i18n-v96.py` (padrão add-i18n-v95: âncora `kart.cena.titulo`, edição baixo→cima,
  idempotente — 2.ª corrida 0 operações, `--verificar` 6/6). `kart.chegada` fica reservada (o
  flash é decorativo e não usa texto — a chave entra no dicionário para o próximo uso honesto).
- **FURO DA SUÍTE v95 (NÃO é regressão da v96 — PROVA DE BASELINE)**: o C3 comparava o
  innerText de `kart-payout-num` com `String(payoutReal)`, mas o «+» vive DENTRO do span
  (contrato v65 `/\+\d+/` documentado no próprio comentário do ContagemPayout) — a comparação
  nunca podia ser verdadeira neste sandbox. Corrida de BASELINE com a v95 LIMPA (stash dos 3
  ficheiros da v96): a MESMA linha falha IGUAL («✗ C3 … +400 = payout.moedas 400», 33/1).
  Diferença de build do chromium (headless shell 1200) no innerText de nós de texto contíguos.
  FIX NA SUÍTE: alvo `+${payoutReal}` com comentário — o valor EXATO do core continua a ser a
  regra (data-fim ↔ payout.moedas). 34/0 ×2 depois do fix.

## 5. Prova

### 5.1 test-kart-v96.mjs NOVO — 38 verdes ×2 corridas consecutivas, 0 falhas

- **A menu desktop 1600×9** (9): cabeçalho em linha (título x-centro 452 < 700 · save-info
  1166 > 900) · topo compacto (y 132) · ambiente presente + aria-hidden · ambiente ANIMADO
  (`animationName=kart-ambiente-linhas`) · cena 162 px (lg:h-40) · cena E pistas acima da dobra
  (518/584 < 900) · zero chaves cruas.
- **B banner** (9): corrida real (praia, 3 voltas) · SEM banner na 1.ª volta · cruzou para a
  volta 2 pelo core (tpProgresso 0.30 + dirigirAuto — 30% de 3 voltas = 0,9 da pista) e banner
  CONTINUA ausente (a volta não-final mantém o toast) · tpProgresso 0.70 (2,1 da pista) → o
  core anuncia a volta 3 === total → banner «ÚLTIMA VOLTA!» com data-ativa=1 · auto-desaparece
  (2,1 s) · zero pageerror até aqui.
- **C flash** (6): OBSERVADOR DE MUTAÇÃO injetado antes da chegada (o callback é microtask —
  dispara MESMO com a main thread ocupada pelo SwiftShader a 4-6 fps, onde um poll de 80 ms
  perde a janela de 700 ms) · flash ENTROU no DOM na transição real corrida→fim · desaparece
  sozinho · pódio v94 + payout contado `data-fim=1` INTACTOS · banner não voltou (zero timers
  órfãos).
- **D reduced-motion** (4, contexto próprio): ambiente estático · banner aparece SEM animação
  (getAnimations 0) · flash NEM NASCE (observador + fim real → flag false).
- **E mobile 390** (5): coluna única centrada (x-centro 195) · progressão ABAIXO do título ·
  ambiente presente · zero overflow · banner funciona no telemóvel.
- **F i18n** (4): kart.ultima/kart.chegada ×6 · script idempotente (--verificar 6/6) · EN vivo
  «FINAL LAP!».
- **G** zero pageerror global.

### 5.2 REGRESSÃO — bateria da casa (runner scripts/run-suites-v96.sh, garantir_vite no loop)

26 suítes verdes: **kart-v65 65/0 · batalha-v68 30/0 · kart-arte-v94 38/0 · kart-v95 34/0**
(com o fix de suíte §4, baseline provado) · **desktop-v74 42/0 · desktop-v85 46/0 · desktop-v89
37/0 · desktop-v90 38/0 · nav-v79 83/0 · retencacao-v78 38/0 · retencao-v83 39/0 ·
desbloqueios-v80 38/0 · home-dinamica 24/0 · som-v67 58/0 · gfx-v69 28/0 · auditoria-v40 50/0 ·
esport-v86 44/0 · trofeus-v87 39/0 · trofeus-v92 40/0 · trofeus-v93 39/0 · esport-conta-v91
63/0 · kart-ia-v76 49/0 (Node) · kart-ia-v77 26/0** · REGISTO DE FLAKES DE AMBIENTE (com
baseline): **desktop-v88** falha IGUAL/PIOR na v95 limpa com stash dos mesmos 3 ficheiros
(padra v91-v95) · **retencao-v84 66/1** — a 1 falha é um CORS de API EXTERNA
(thesportsdb.com sem Access-Control-Allow-Origin NESTE momento da rede — dependência viva da
internet, não código da casa) · web-v262 continua sem chromium 1243 no sandbox (registo
v91-v95).

### 5.3 GATES

`tsc -b 0 · tsc app 0 · build OK 4526 módulos (= v95, ZERO módulos novos)` · shots-v96 6
capturas non-blank + verificadas à vista (menu 1600 com cabeçalho em linha + ambiente, banner
1600 com o 3/3 do HUD à vista, resultados, menu 390, banner 390, banner EN).

## 6. Honesto (o que fica)

- O banner só existe em CORRIDAS (a batalha tem a sua própria dramaturgia — balões/eliminações).
- O flash é DECORATIVO e sem texto: em reduced-motion nem nasce; a chave `kart.chegada` fica
  reservada no dicionário (declarado).
- O ambiente é CSS puro e declarativo (aria-hidden) — não é o motor 3D a renderizar no menu.
- O menu no mobile NÃO mudou (F provado: x-centro, progressão abaixo, zero overflow).
- O C3 da suíte v95 estava semanticamente partido desde a v95 NESTE sandbox (baseline provado
  com stash); o fix é na SUÍTE, o contrato do valor EXATO mantém-se byte-a-byte.
