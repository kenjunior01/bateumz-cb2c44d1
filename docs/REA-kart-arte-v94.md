# REA — v94 «KART DE VITRINE»: arte e apresentação do kart + desktop afiado

Data: 2026-11-30 · Pedido: «O jogo de kart ja esta muito atualizado?? tanto em design em apresentacao e tudo, e tambem nao esqueca do layout e design da plataforma na versao desktop para que eteja muito avancado e muito boa»

## 1. Diagnóstico (probes visuais, não opinião)

Capturas do estado v93 em 1600/1280/390 (`shots-v94-diag/`, geradas por `scripts/probe-v94-estado.mjs`) + medições de DOM (`scripts/probe-v94-eyebrow.mjs`, `probe-v94-eyebrow2.mjs`, `probe-v94-grid.mjs`):

1. **Menu do kart**: cartões de pista só de texto — a arte real do motor (v69: céu shader, água, temas) não aparecia em NENHUMA superfície do menu; a garagem mostrava um quadrado de cor + ícone `CarFront` em vez dos karts (o hub tinha arte real desde a v89, o jogo não).
2. **Progressão invisível**: o menu mostrava nível/moedas/vitórias mas NENHUMA barra de XP — o jogador não via o caminho para o nível seguinte.
3. **HUD**: velocímetro só de texto («127 km/h»); o estado de deriva/mini-turbo (dados que o HUD JÁ tinha: `derrapando`, `derivaFase`) não era mostrado; contagem sem movimento.
4. **Resultados**: lista única de 12 posições — sem o momento emocional do pódio.
5. **Desktop (bug real medido)**: o lockup «JOGOS ONLINE» do JogosLayout saía pela borda inferior da navbar — coluna com **114 px numa nav de 56 px**; causa raiz encontrada com probe: o `GlowOrb` renderiza-se com `className={"relative " + className}` — o seu `relative` **vence** o `absolute` passado no className (ordem do CSS gerado) e o orb ocupava **80 px de fluxo**, empurrando os spans para y51..71 (a nav acaba em y56). Visível em /lives E /jogos.
6. **Desktop (espaço morto)**: hero do hub com `lg:items-center` — o título nasce a y=356 @1600 com ~270 px vazios acima.

## 2. Princípios

- **Uma fonte de verdade**: toda a arte deriva dos registos REAIS do core (`PISTAS`, `KARTS`) — as mesmas cores que o motor 3D usa. Nada inventado, nada duplicado.
- **Decoração honesta**: SVG declarativo com `aria-hidden` + `data-kart-arte` — NÃO é screenshot do motor; nada finge render 3D.
- **Dados reais no HUD**: o medidor de deriva só aparece com `hud.derrapando || hud.derivaFase > 0` (estado real do motor); a barra de XP usa `nivelDeXp`/`xpTotalAteNivel`/`xpDoNivel` do core.
- **Mobile intocado**: mudanças de desktop são `hidden lg:flex` / classes `lg:` — provado por suíte a 390.

## 3. Implementação

### 3.1 `src/components/livegames/KartArte.tsx` (NOVO)
- `ArtePista({pistaId})` — 320×110, `preserveAspectRatio="slice"`: céu em gradiente de `corCeu`, cena por tema (praia: oceano com ondas, espuma, palmeira, gaivotas, guarda-sol; deserto: dunas duplas, cacto, pedras, sol; vulcão: cinzas, cratera a arder com gradiente de lava, veios, brasas), sempre sobre a faixa de estrada partilhada (`EstradaFaixa`: asfalto `corEstrada`, bordas alternadas `corBordaA`/`corBordaB`, tracejado central amarelo).
- `ArteKart({kartId})` — 120×64: sombra, rodas com para-lamas, corpo com cor real (`KARTS[id].cor`) + tom claro/escuro derivado, piloto com capacete e visor; **silhueta por modelo**: Foguetinho compacto com chama no escape, Tanque com placas de blindagem e corpo largo, Cupim baixo com spoiler, Vira-Lata clássico.
- Helpers `hex/escurecer/clarear` — tons derivados da MESMA cor do registo.

### 3.2 Menu (`BateuKart.tsx`)
- Cartões de pista: faixa `ArtePista` (h-14, rounded-xl) acima do nome — os 3 cartões ficam visualmente distintos ANTES de ler o texto.
- Garagem: cartões de kart com `ArteKart` (w-14 h-10 em slot escuro) + **prévia grande** do selecionado no cabeçalho (`kart-garagem-previa`, w-32 h-20) com nome+descrição.
- Barra de XP real (`kart-xp-barra`): largura = `(xp − xpTotalAteNivel(nivel)) / xpDoNivel(nivel)` (mín 3% visual, teto `NIVEL_TETO` → 100% + «Nível máximo — lenda do circuito»), legenda «Faltam {n} XP para o nível {y}».

### 3.3 HUD arcade
- **Velocímetro de arco** (`kart-vel-arco` + `kart-vel-num`): SVG 120×78, arco de 220° (A0=200°), fundo slate, arco de valor com cor por zona (verde <55% · âmbar <85% · vermelho), agulha a `r=34`, «km/h» embutido; o número real `hud.vel×4` mantém-se abaixo (o antigo `kart-vel` continua no wrapper).
- **Medidor de deriva** (`kart-deriva`, `data-fase`): barra 55% azul (fase 1) / 100% laranja (fase 2), só quando `hud.derrapando || derivaFase > 0` — posição `right-44` para não colidir com o velocímetro.
- **Contagem cinematográfica**: `key={contagemTxt}` + classe `kart-contagem-anim` (keyframes `kart-contagem-pop` 0.9 s: scale 2.1→1.15→0.96→1.04→1 com fade) no `index.css`; `prefers-reduced-motion` desliga; `data-contagem` para prova.

### 3.4 Pódio nos resultados (`kart-podio`)
- Blocos 2º-1º-3º (`[1,0,2].map`) com alturas h-11/h-16/h-8 — **estilo indexado pela POSIÇÃO** (ouro sempre h-16). FURO do 1.º patch: o array de estilos estava indexado pelo índice do array (o 2.º lugar levava o ouro) — apanhado pela própria suíte (C3 media as alturas) e corrigido.
- Só em corridas (`!hud.batalha && resultados.length >= 3`); nomes truncados a 12 carateres com o jogador sempre completo; tabela v65 intacta.

### 3.5 Desktop
- **JogosLayout**: wrapper `<span className="pointer-events-none absolute inset-0 flex items-center justify-center">` À VOLTA do GlowOrb — o orb sai do fluxo independentemente do seu `relative` interno; a coluna do lockup volta a ter só os 2 spans (34 px) e centra-se na nav de 56 px. Visual do orb mantido (mesma posição aproximada).
- **LiveHub hero**: `lg:items-center` → `lg:items-start` + `lg:pt-10` (título y 356→132 @1600); faixa de factos `hidden lg:flex` (`livehub-hero-factos`): `{GAMES.length} jogos grátis` (catálogo) + `até {pontosMaxDe("kart")} pontos numa corrida de kart` (teto real) — o mesmo número honesto dos cartões da v78.

### 3.6 i18n ×6
`scripts/add-i18n-v94.py` (idempotente, âncora `perfil.trofeus.premio` ×6, edição baixo→cima): `kart.xp.falta`, `kart.xp.max`, `kart.hud.deriva`, `livehub.hero.factos.jogos`, `livehub.hero.factos.kart` — verificação 6/6 ×2.

## 4. Prova

**`test-kart-arte-v94.mjs` — 38/0 ×2 corridas consecutivas** (PW, vite :8099):
- **A menu 1600 ×9**: arte `pista:praia|deserto|vulcao` (1 svg cada), XP com «Faltam 150 XP para o nível 2» (real: xp 0 → xpDoNivel(1)=150) + largura >0, prévia da garagem, arte `kart:*` ×4, zero chaves i18n cruas.
- **B HUD ×6**: contagem com `kart-contagem-anim` + `data-contagem=3`, fase corrida pelo núcleo, arco SVG ≥3 paths, **km/h real >25 a andar** (poll até o SwiftShader acelerar), **deriva com `data-fase` real ao derrapar** (`__kart.entrada({acelerar,virar:1,derrapar:true})`), zero pageerror.
- **C resultados ×4**: chegada real por `tpProgresso(0.985)+dirigirAuto`, pódio presente, **ouro mais alto que prata e bronze** (prova das alturas dos blocos), tabela de 12 posições intacta.
- **D desktop ×8**: lockup «JOGOS ONLINE» y11..31 ≤58 nas rotas /lives E /jogos (era 51..71 fora), subtítulo ≤60, título do hero y=132 <250, factos com o teto real 120, sem overflow @1600.
- **E i18n EN ×3**: «23 free games · up to 120 points in one kart race» + «150 XP to level 2».
- **F mobile 390 ×4**: factos invisíveis (`hidden lg:flex`), XP+arte presentes, sem overflow.

**Regressão — 23 suítes verdes**: desktop-v74 42/0 · desktop-v85 46/0 · desktop-v89 37/0 · desktop-v90 38/0 · kart-v65 65/0 · kart-batalha-v68 30/0 · gfx-v69 28/0 · nav-v79 83/0 · retencacao-v78 38/0 · retencao-v83 39/0 · retencao-v84 67/0 · desbloqueios-v80 38/0 · home-dinamica 24/0 · auditoria-v40 50/0 · esport-v86 44/0 · trofeus-v87 39/0 · esport-conta-v91 63/0 · trofeus-v92 40/0 · trofeus-v93 39/0 · kart-ia-v76 49/0 · kart-ia-v77 26/0 (Node puro).

**Flakes com baseline provado (padrão v89/v92)**: ciclo-v79 44/1 — baseline v93 LIMPA com stash falha IGUAL na mesma linha; desktop-v88 — com v94 26/4 vs limpa 21/9 (a v94 não adicionou falha); web-v262 — chromium 1243 ausente no sandbox (registo v91/v92/v93).

**Gates**: `tsc -b` 0 · `tsc app` 0 · `build` OK **4526 módulos** (v93: 4525 +1 = KartArte.tsx). Shots: `shots-v94/` (menu 1600 com garagem aberta, HUD com arco a 43 km/h, pódio «Chegaste em 1º!», hub 1600, menu 390).

## 5. Honestidade (o que fica)

- A arte é **declarativa** — as cores vêm dos registos reais, mas não são renders do motor 3D (nada finge).
- O medidor de deriva é **transitório** — só existe enquanto o estado real do HUD diz que se está a derrapar.
- Os factos do hero usam **tetos declarados** do catálogo (os mesmos números dos cartões v78) — não contadores vivos.
- As mudanças de layout desktop são ≥lg — o telemóvel mantém a coluna única da v74 (provado por suíte).
- desktop-v88 / web-v262 / ciclo-v79 permanecem no registo de flakes de ambiente, com baseline limpa provada nesta sessão.
