# REA — v92 «OS TROFÉUS SEGUEM A CONTA»

Data: 2026-11-29 · Base: 16eba11 (v91) · Teste: `test-trofeus-v92.mjs` **40/40 ×2**

## §1 — Pedido e fatia escolhida

A v91 («E-SPORT SEGUE A CONTA») deixou declarado no §8 do seu REA a fatia natural seguinte: «Troféus (v87) continuam derivados do estado do aparelho — com a conta sincronizada, seguem o mesmo estado unido numa próxima fatia se o produto pedir». A v90 declarou a mesma direção no seu Stage Summary («troféus ligados a cosméticos do catálogo v80»). O produto pede: a vitrine de troféus é a superfície da RETENÇÃO que mostra o motivo para regressar (o troféu ganho) — se ela não segue a conta, o campeão que entra em sessão num segundo aparelho vê a vitrine vazia e a promessa «segues-te em qualquer dispositivo» morre na superfície mais emocional da plataforma. A v92 fecha essa fatia SEM tocar nas regras do jogo e SEM migração nova (o estado de que os troféus derivam já viaja no `esport_conta` da v91).

## §2 — Diagnóstico (com código, não por confiança)

1. **FURO 1 — vitrine congelada (snapshot da montagem).** `VitrineTrofeus.tsx` computava `useMemo(() => trofeusDoAparelho(), [])` — UMA leitura no momento da montagem. As 4 superfícies do e-sport (v91) re-leem FRESCO no evento `bateu:esport`; a vitrine era a única que não. Cenário real: o boot com sessão guardada resolve a auth DEPOIS do 1.º render (padrão v62) → `vincular()` faz ABSORÇÃO (move o troféu de convidado para a chave POR CONTA e LIMPA o ficheiro de convidado) e depois o PULL (troféus do servidor chegam) → `gravarChave` dispara `bateu:esport` → as listas atualizam, a vitrine fica CONGELADA no snapshot do convidado: troféus do servidor nunca aparecem sem recarregar; pior, o troféu absorvido pode "sumir-se" se o snapshot foi tirado antes da absorção e o ficheiro de convidado já foi limpo. É a MESMA classe de furo que a v89 fechou no ProgressoHero (closure stale) e que a v91 fechou nas listas.
2. **FURO 2 — nota deshonesta.** `perfil.trofeus.nota` dizia «Troféus do aparelho — vivem neste dispositivo, como todo o e-sport do Bateu.» — VERDADE até a v87, FALSA desde a v91 para contas sincronizadas: o e-sport segue a conta, logo os troféus derivados dele também. A superfície tinha de declarar o estado real por estado (convidado / a guardar / na conta / migração / erro), nunca uma frase fixa que mente a metade dos utilizadores.
3. **Não é furo — verificado:** o núcleo `trofeus.ts` já lê a CHAVE ATIVA (v91 redirecionou `lerEsport` para `definirChaveEsportAtiva`), logo a derivação segue a conta SEM uma linha alterada. O que faltava era a SUPERFÍCIE acompanhar.

## §3 — Implementação (padrão da casa, zero regras novas)

1. **Vitrine reativa** (`VitrineTrofeus.tsx`): `useMemo([])` → `useState(() => trofeusDoAparelho())` + `useEffect` com ouvinte `bateu:esport` → `setResumo(trofeusDoAparelho())` FRESCO. Exatamente o padrão `loadLocais`/`recarregarLocais` das listas v91 — zero segunda store, zero snapshots velhos, cleanup no unmount.
2. **Chip da conta na vitrine**: `<ChipSincEsport variante="chip" />` (v91, componente intocado) ao lado do título — para convidado não rende nada (nada finge); registado declara `aSincronizar`/`sincronizado`/`migracao`/`erro` com o MESMO testid `esport-sinc` das outras superfícies.
3. **Nota honesta POR ESTADO**: a nota do rodapé da vitrine passa a escolher a frase pelo estado REAL de sincronização (`useEsportSinc`): convidado → «Troféus vivem neste aparelho — inicia sessão e passam a seguir a tua conta.» (a nota antiga atualizada com convite honesto); `aSincronizar` → «A guardar…»; `sincronizado` → «Os teus troféus seguem a conta — aparecem em qualquer dispositivo onde inicies sessão.»; `migracao` → migração declarada, aparelho é a fonte; `erro` → motivo real. Atributo `data-sinc` na nota para prova.
4. **i18n ×6**: `scripts/add-i18n-v92.py` (padrão insere_i18n_v91.py) — atualiza `perfil.trofeus.nota` e insere `perfil.trofeus.nota.sinc.{conta,aguardar,migracao,erro}` nos 6 dicionários (en/pt/pt-BR/es/fr/hi), baixo→cima, IDEMPOTENTE (2.ª corrida = 0 operações; verificação 6/6).
5. **Núcleo intocado**: `trofeus.ts` só recebe a nota de honestidade no cabeçalho («DoAparelho é histórico — lê a CHAVE ATIVA»); a regra de derivação (campeão = vencedor E 1.º por pontos, pódio 2.º/3.º, pureza byte-a-byte) mantém-se byte-a-byte — suíte v87 39/0 intacta.

## §4 — Provas (`test-trofeus-v92.mjs` NOVO — 40 verdes / 0 falhas ×2 corridas consecutivas)

**A. Núcleo (8)** — um único bundle esbuild (entry virtual que importa esport+trofeus+esportConta — UMA instância do módulo; bundles separados duplicavam o estado da chave ativa: furo do próprio harness apanhado na 1.ª corrida): campeões REAIS construídos por partidas de campo F1 (padrão v87, nada fabricado) nas duas chaves · convidado → 1 troféu · o núcleo ESCREVE na chave POR CONTA · a vitrine segue a chave ativa (T2 na conta, T1 invisível) · troca de chave SEM reload · PUREZA byte-a-byte nas duas chaves · absorção → DOIS troféus coexistem · round-trip da linha do servidor mantém os dois.

**B. E2E (32, sessão fake `sb-ref` + rotas REST mockadas, padrão v91)** —
- **B1 convidado**: /profile protegido — a vitrine NUNCA finge + ZERO pedidos a `rest/v1/esport_conta` + zero erros.
- **B2 login+absorção+pull (GET lento 3,5 s — janela determinística)**: durante `aSincronizar` a vitrine mostra SÓ o troféu de convidado T1; depois do pull passa a DOIS troféus SEM RELOAD (marca de sessão viva), ficheiro de convidado limpo DEPOIS de absorvido, chave POR CONTA com T1+T2, chip «sincronizado», nota `data-sinc="sincronizado"`. Com a vitrine congelada da v91, o 2.º troféu NUNCA apareceria.
- **B3 pull puro (GET lento 3,5 s)**: vitrine NASCE vazia na janela `aSincronizar` e o troféu que só existe no servidor APARECE sem reload — a prova limpa da reatividade.
- **B4 migração (PGRST205)**: chip declarado, troféu do aparelho continua à vista, nota `migracao`, ZERO upserts fingidos.
- **B5 erro 500**: chip honesto, aparelho é a fonte, nota `erro`.
- **B6 i18n EN + mobile 390**: «Trophy cabinet» + nota EN «follow your account», NENHUMA chave crua, sem overflow horizontal.
- Shots reais da suíte em `shots-v92/` (4 capturas: conta sincronizada, pull, migração, mobile EN — non-blank verificado).

**Regressão (14 suítes verdes)**: esport-conta-v91 **63/0** · trofeus-v87 **39/0** · esport-v86 **44/0** · nav-v79 **83/0** · desktop-v85 **46/0** · desktop-v89 **37/0** · desktop-v90 **38/0** · retencacao-v78 **38/0** · retencao-v83 **39/0** · home-dinamica **24/0** · auditoria-v40 **50/0** · retencao-v84 **67/0** · desktop-v74 **42/0** · kart-v65 **65/0**.

**GATES**: `tsc -b` 0 · `tsc -p tsconfig.app.json --noEmit` 0 · `npm run build` OK (**4525 módulos** — igual à v91: zero módulos novos, a vitrine reutilizou a infraestrutura v91).

**Flakes de ambiente provados com BASELINE (padrão da casa v89/v90)**: `desktop-v88` (10-13 ✗ em secções de conteúdo RG/rollup/h1/dobra, falhas DIFERENTES entre corridas) e `web-v262` (9/2 em `bateu_config_cache`) falham IGUAL na **v91 limpa com stash** (prova executada: mesmas secções, mesmo número) — instabilidade de ambiente deste sandbox (timing de compilação/animação), NÃO regressão da v92. Ambas passaram verdes nas baterias v90/v91 noutros dias; re-provar em sandbox calmo.

## §5 — Honestidade (o que fica)

- **Sem a migração aplicada**, o chip declara «Migração pendente» e a nota explica que os troféus vivem no aparelho por agora (B4) — nada finge servidor (PGRST205 real do projeto).
- **Os troféus continuam DERIVADOS** — nunca armazenados: o merge por união da v91 alimenta a derivação; nenhum número é inventado (o núcleo exige vencedorId E 1.º por pontos a bater certo).
- **Pódios continuam contados na chave ativa**: com a conta sincronizada seguem a conta como os troféus; a suíte prova a derivação na chave unida (A6) mas o contador de pódios/competições herda a mesma fonte — declarado, não escondido.
- **A vitrine não ouve `storage`** (cross-tab) — o MESMO perímetro das listas v91: dentro do separador, o evento cobre absorção/pull/estado; entre separadores, a remontagem na navegação re-lê. Igual para as outras superfícies; se o produto pedir, é uma fatia transversal futura.
- **O `premioReclamado` viaja no estado (v91) mas a vitrine não o mostra ainda** — o selo «Prémio reclamado» no cartão do troféu é uma fatia natural seguinte.
- Fatias naturais seguintes declaradas: troféus ligados a cosméticos do catálogo v80 (molduras/títulos) · brackets com 2+ humanos na sala online · sincronizar a preferência de contraste à conta (quando existir coluna de preferências).
