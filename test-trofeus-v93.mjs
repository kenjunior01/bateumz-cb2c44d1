// ═══════════════════════════════════════════════════════════════════════
// v93 — «O SELO DO PRÉMIO» (estado real do claim no cartão do troféu)
// ────────────────────────────────────────────────────────────────────────
// A) NÚCLEO (Node, UM bundle esbuild = UMA instância — lição v92):
//    o TrofeuEsport carrega o ESTADO REAL do claim da fonte
//    (premioReclamado, campo que existe desde a v86 e viaja no
//    esport_conta desde a v91 — a v93 só o EXPÕE, zero regras novas):
//      · campeão REAL de campo F1 → troféu com premioReclamado === false;
//      · claim REAL (clamarPremioTorneio) → troféu vira true + histórico
//        «Prémio clamado» + claim 2.ª vez → null (claim é 1×);
//      · liga REAL: mesma mecânica (clamarPremioLiga);
//      · anti-podre: campo ausente (undefined) e string podre "1" →
//        false — claimed SÓ se a fonte diz === true (nada inventado);
//      · PUREZA byte-a-byte mantida (derivar não grava, regra v87);
//      · absorção (união v91) mantém os estados RESPECTIVOS;
//      · round-trip do servidor (boolLimpo) mantém o selo.
// B) E2E (vite + browser, sessão fake padrão v84 + rotas REST mockadas
//    padrão v91 — tabela esport_conta):
//      · B1 CONVIDADO REGISTADO: 3 troféus REAIS (torneio por reclamar +
//        torneio reclamado + liga por reclamar) → selos certos por
//        cartão + hrefs REAIS (/tournaments/local-…, /ligas/local-liga-…);
//      · B2 CICLO REAL torneio: clicar o selo → aterra no DETALHE
//        (TorneioLocalDetalhe) → clicar o botão de claim REAL →
//        «reclamado» no detalhe → /profile → selo do troféu VIROU
//        reclamado (o claim do núcleo escreveu a fonte, a vitrine
//        re-lê) — zero edição manual de localStorage;
//      · B3 CICLO REAL liga: o mesmo ciclo pela liga (LigaLocalDetalhe);
//      · B4 i18n EN + mobile 390: selos EN («Prize claimed»/«Prize to
//        claim») sem chaves cruas + sem overflow horizontal.
//    G: ZERO pageerror em todos os cenários (ruído conhecido filtrado).
// Uso: PW_CHROME=… node test-trofeus-v93.mjs
// ═══════════════════════════════════════════════════════════════════════
import { chromium } from "playwright";
import { readFileSync, mkdirSync, openSync, writeFileSync } from "node:fs";
import { execFileSync, spawn, spawnSync } from "node:child_process";

const EXE = process.env.PW_CHROME;
const BASE = process.env.BASE_URL || "http://localhost:8099";
const RAIZ = process.cwd();
let pass = 0, fail = 0;
const ok = (nome, cond, extra = "") => {
  if (cond) { pass++; console.log(`  ✅ ${nome}`); }
  else { fail++; console.log(`  ❌ ${nome} ${extra}`); }
};
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));

// ── .env (ref do projeto supabase — padrão da casa: strip de aspas) ─────
function lerEnv(chave) {
  try {
    const texto = readFileSync(`${RAIZ}/.env`, "utf-8");
    const linha = texto.split("\n").find((l) => l.startsWith(`${chave}=`));
    if (!linha) return "";
    return linha.slice(chave.length + 1).trim().replace(/^["']|["']$/g, "");
  } catch { return ""; }
}
const SB_URL = lerEnv("VITE_SUPABASE_URL") || "https://ngxrdpplyghlugoowjqj.supabase.co";
const SB_REF = new URL(SB_URL).hostname.split(".")[0];
const UID = "93e3e000-0000-4000-8000-00000000e393";
const CHAVE_CONVIDADO = "bateu_esport_v1";
const CHAVE_CONTA = `bateu_esport_v1:u:${UID}`;

// erros de consola que são RUÍDO conhecido do ambiente (não furos da v93)
const RUIDO = [
  "Failed to load resource", "websocket", "WebSocket", "realtime", "supabase",
  "permission", "AbortError", "play() failed", "user gesture", "JWT", "PGRST",
  "fetchPriority", "third-party cookie", "storage", "404", "401",
];
const erroReal = (msg) => !RUIDO.some((r) => msg.toLowerCase().includes(r.toLowerCase()));

let E;  // núcleo esport
let TR; // núcleo trofeus
let D;  // núcleo esportConta
let SEED_V93 = null; // snapshot do estado de convidado (T1 por reclamar + T2 reclamado + L1 por reclamar)

// ── shim de localStorage (núcleo Node-safe mas a store é a mesma) ──
const MEMORIA = new Map();
globalThis.localStorage = {
  getItem: (k) => (MEMORIA.has(k) ? MEMORIA.get(k) : null),
  setItem: (k, v) => MEMORIA.set(k, String(v)),
  removeItem: (k) => MEMORIA.delete(k),
  clear: () => MEMORIA.clear(),
};

const AGORA = Date.now();
const INPUT_A = { nome: "Copa Selo v93", jogo: "kart", formato: "campeonato", tamanho: 8, premioPontos: 500, pista: "praia", voltas: 4, janelaDias: 7, organizadorEmpresa: false, empresaNome: "", empresaSector: "" };
const INPUT_B = { nome: "Taça Claim v93", jogo: "kart", formato: "campeonato", tamanho: 8, premioPontos: 300, pista: "deserto", voltas: 3, janelaDias: 7, organizadorEmpresa: false, empresaNome: "", empresaSector: "" };
const INPUT_L = { nome: "Liga Prémio v93", jogo: "kart", premioPontos: 400, janelaDias: 7, organizadorEmpresa: false, empresaNome: "", empresaSector: "" };

/** Campo REAL do kart F1 (12 pilotos, posições únicas) — padrão v87/v92. */
const campoRace = (minhaPos) => {
  const resto = Array.from({ length: 12 }, (_, k) => k + 1).filter((p) => p !== minhaPos);
  return ["eu", ...E.RIVAIS_IA].map((id, i) => ({
    id,
    nome: id === "eu" ? "Eu" : E.RIVAIS_IA[i - 1],
    posicao: id === "eu" ? minhaPos : resto[i - 1],
  }));
};

/** Campeão REAL de TORNEIO: criar → inscrever → iniciar → DUAS vitórias
 *  de campo F1 → expirar (os PONTOS vieram de partidas reais). */
function campeaoReal(input, inicio) {
  const { t } = E.criarTorneio(input, inicio);
  if (!t) throw new Error(`criarTorneio recusou ${input.nome}`);
  E.inscreverTorneio(t.id, "Eu", inicio + 1);
  E.iniciarTorneio(t.id, inicio + 2);
  E.partidaParaTorneios({ jogoId: "kart", pontos: E.pontosPorPosicao(1), vitoria: true, posicao: 1, total: 12, campo: campoRace(1) }, inicio + 3);
  E.partidaParaTorneios({ jogoId: "kart", pontos: E.pontosPorPosicao(1), vitoria: true, posicao: 1, total: 12, campo: campoRace(1) }, inicio + 4);
  E.expirarPendentes(inicio + 8 * 86_400_000);
  return t;
}

/** Campeã REAL de LIGA: criar → inscrever → DUAS vitórias → expirar. */
function ligaReal(input, inicio) {
  const { l } = E.criarLiga(input, inicio);
  if (!l) throw new Error(`criarLiga recusou ${input.nome}`);
  E.inscreverLiga(l.id, "Eu", inicio + 1);
  E.partidaParaLigas({ jogoId: "kart", pontos: E.pontosPorPosicao(1), vitoria: true, posicao: 1, total: 12, campo: campoRace(1) }, inicio + 2);
  E.partidaParaLigas({ jogoId: "kart", pontos: E.pontosPorPosicao(1), vitoria: true, posicao: 1, total: 12, campo: campoRace(1) }, inicio + 3);
  E.expirarPendentes(inicio + 8 * 86_400_000);
  return l;
}

const trofeuPorId = (r, id) => r.trofeus.find((x) => x.id === id);

// ── gestão do vite (o sandbox mata processos de fundo entre chamadas) ──
const filhos = [];
function matarTodos() { for (const p of filhos) { try { process.kill(-p.pid, "SIGKILL"); } catch {} try { p.kill("SIGKILL"); } catch {} } }
process.on("exit", () => matarTodos());
process.on("SIGINT", () => { matarTodos(); process.exit(1); });
function limparZumbis() { try { spawnSync("pkill", ["-f", "vite --port 8099 --strictPort"], { stdio: "ignore" }); } catch {} }
async function esperarAte(url, testar, ms = 90_000) {
  const fim = Date.now() + ms;
  while (Date.now() < fim) {
    try { const r = await fetch(url); if (testar(r)) return true; } catch { /* ainda não */ }
    await new Promise((r) => setTimeout(r, 300));
  }
  return false;
}

async function main() {
  console.log(`\n🏅 O SELO DO PRÉMIO v93 — ${BASE} (ref ${SB_REF})\n`);

  // ── A) NÚCLEO ─────────────────────────────────────────────────────
  console.log("— A) Núcleo puro (trofeus.ts + esport.ts + esportConta.ts) —");
  {
    // UM ÚNICO bundle = UMA ÚNICA instância de esport.ts (lição v92:
    // bundles separados duplicam o estado do módulo — a chave ativa
    // nunca chegava à derivação)
    const entry = `${RAIZ}/.v93-entry-bundle.mjs`;
    const bundle = `${RAIZ}/.v93-nucleo-bundle.mjs`;
    writeFileSync(entry, [
      "import * as E from \"./src/lib/esport\";",
      "import * as TR from \"./src/lib/trofeus\";",
      "import * as D from \"./src/lib/esportConta\";",
      "export { E, TR, D };",
      "",
    ].join("\n"), "utf-8");
    execFileSync("npx", ["esbuild", entry, "--bundle", "--format=esm", "--platform=neutral", `--outfile=${bundle}`], { stdio: "pipe" });
    const N = await import(bundle);
    E = N.E; TR = N.TR; D = N.D;

    // A1) T1 campeão REAL no convidado — troféu nasce POR RECLAMAR
    E.definirChaveEsportAtiva(null);
    const T1 = campeaoReal(INPUT_A, AGORA);
    let r = TR.trofeusDoAparelho();
    ok("campeão REAL de campo F1 → troféu com premioReclamado === false (por reclamar)",
      r.trofeus.length === 1 && trofeuPorId(r, `torneio-${T1.id}`)?.premioReclamado === false);

    // A2) CLAIM REAL: o premioReclamado da fonte passa a true
    const payout = E.clamarPremioTorneio(T1.id, AGORA + 9 * 86_400_000);
    ok("claim REAL devolve o prémio da fonte (500 Pontos)", payout?.pontos === 500, JSON.stringify(payout));

    // A3) a derivação SEGUE a fonte: troféu vira reclamado + histórico
    r = TR.trofeusDoAparelho();
    ok("troféu vira reclamado DEPOIS do claim (derivação = fonte, zero regras novas)",
      trofeuPorId(r, `torneio-${T1.id}`)?.premioReclamado === true);
    const fonteT1 = JSON.parse(localStorage.getItem(CHAVE_CONVIDADO) || "{}").torneios?.find((x) => x.id === T1.id);
    ok("histórico da fonte regista «Prémio clamado»", !!fonteT1?.historico?.some((h) => String(h.texto || "").includes("Prémio clamado")));

    // A4) claim é 1×: segunda chamada recusa (null)
    ok("claim 2.ª vez → null (o claim é 1×, nada de prémio duplo)", E.clamarPremioTorneio(T1.id, AGORA + 9 * 86_400_000) === null);

    // A5) PUREZA byte-a-byte mantida com o campo novo (regra v87)
    const antes = localStorage.getItem(CHAVE_CONVIDADO);
    TR.trofeusDoAparelho();
    ok("PUREZA: derivar não grava (convidado byte-a-byte, campo v93 incluído)", localStorage.getItem(CHAVE_CONVIDADO) === antes);

    // A6) T2: campeão REAL + claim → reclamado (semente do E2E)
    const T2 = campeaoReal(INPUT_B, AGORA + 100);
    E.clamarPremioTorneio(T2.id, AGORA + 9 * 86_400_000 + 100);
    r = TR.trofeusDoAparelho();
    ok("T2 reclamado: troféu com premioReclamado === true", trofeuPorId(r, `torneio-${T2.id}`)?.premioReclamado === true);

    // A7) LIGA REAL campeã → troféu de liga POR RECLAMAR
    const L1 = ligaReal(INPUT_L, AGORA + 200);
    r = TR.trofeusDoAparelho();
    const tl = trofeuPorId(r, `liga-${L1.id}`);
    ok("liga REAL campeã → troféu tipo liga por reclamar", !!tl && tl.tipo === "liga" && tl.premioReclamado === false && tl.premioPontos === 400);

    // A8) claim da liga REAL: payout + troféu vira reclamado
    const payoutL = E.clamarPremioLiga(L1.id, AGORA + 9 * 86_400_000 + 200);
    r = TR.trofeusDoAparelho();
    ok("claim da LIGA devolve 400 e o troféu vira reclamado", payoutL?.pontos === 400 && trofeuPorId(r, `liga-${L1.id}`)?.premioReclamado === true);

    // A9) ANTI-PODRE: campo AUSENTE (undefined) → false (não inventa claim)
    const st = JSON.parse(localStorage.getItem(CHAVE_CONVIDADO) || "{}");
    delete st.torneios.find((x) => x.id === T1.id).premioReclamado;
    localStorage.setItem(CHAVE_CONVIDADO, JSON.stringify(st));
    r = TR.trofeusDoAparelho();
    ok("anti-podre: fonte SEM o campo → troféu existe e fica POR RECLAMAR (=== true é a única porta)",
      !!trofeuPorId(r, `torneio-${T1.id}`) && trofeuPorId(r, `torneio-${T1.id}`).premioReclamado === false);

    // A10) ANTI-PODRE: string podre "1" → false (booleano OU NADA)
    const st2 = JSON.parse(localStorage.getItem(CHAVE_CONVIDADO) || "{}");
    st2.torneios.find((x) => x.id === T1.id).premioReclamado = "1";
    localStorage.setItem(CHAVE_CONVIDADO, JSON.stringify(st2));
    r = TR.trofeusDoAparelho();
    ok("anti-podre: string podre «1» → POR RECLAMAR (só boolean true conta)",
      trofeuPorId(r, `torneio-${T1.id}`)?.premioReclamado === false);

    // ── sementes do E2E: estado LIMPO com T1 por reclamar + T2 reclamado + L1 por reclamar ──
    MEMORIA.clear();
    E.definirChaveEsportAtiva(null);
    const S1 = campeaoReal(INPUT_A, AGORA);
    const S2 = campeaoReal(INPUT_B, AGORA + 100);
    E.clamarPremioTorneio(S2.id, AGORA + 9 * 86_400_000 + 100);
    const SL = ligaReal(INPUT_L, AGORA + 200);
    SEED_V93 = localStorage.getItem(CHAVE_CONVIDADO);
    const seedOk = (() => {
      const s = JSON.parse(SEED_V93 || "{}");
      const a = s.torneios?.find((x) => x.id === S1.id)?.premioReclamado;
      const b = s.torneios?.find((x) => x.id === S2.id)?.premioReclamado;
      const c = s.ligas?.find((x) => x.id === SL.id)?.premioReclamado;
      return a === false && b === true && c === false;
    })();
    ok("sementes E2E: T1 por reclamar + T2 reclamado + L1 por reclamar (estado REAL do núcleo)", seedOk);

    // A11) ABSORÇÃO (união v91): os estados RESPECTIVOS sobrevivem
    E.definirChaveEsportAtiva(CHAVE_CONTA);
    const contaVazia = E.lerEsport();
    const unido = D.absorverConvidadoEsport(contaVazia, JSON.parse(SEED_V93));
    localStorage.setItem(CHAVE_CONTA, JSON.stringify(unido));
    r = TR.trofeusDoAparelho();
    ok("absorção: T1 (por reclamar) + T2 (reclamado) + L1 (por reclamar) coexistem com estados RESPECTIVOS",
      r.trofeus.length === 3
      && trofeuPorId(r, `torneio-${S1.id}`)?.premioReclamado === false
      && trofeuPorId(r, `torneio-${S2.id}`)?.premioReclamado === true
      && trofeuPorId(r, `liga-${SL.id}`)?.premioReclamado === false);

    // A12) ROUND-TRIP do servidor: boolLimpo + união mantêm o selo
    const linha = D.estadoParaLinhaEsport(JSON.parse(localStorage.getItem(CHAVE_CONTA) || "{}"), UID);
    const volta = D.linhaParaEstadoEsport(linha, UID);
    localStorage.setItem(CHAVE_CONTA, JSON.stringify(volta));
    r = TR.trofeusDoAparelho();
    ok("round-trip servidor: linha hidratada MANTÉM os selos (T2 true · T1/L1 false)",
      trofeuPorId(r, `torneio-${S2.id}`)?.premioReclamado === true
      && trofeuPorId(r, `torneio-${S1.id}`)?.premioReclamado === false
      && trofeuPorId(r, `liga-${SL.id}`)?.premioReclamado === false);

    // higiene do shim: de volta ao convidado
    E.definirChaveEsportAtiva(null);
  }

  // ── B) E2E ────────────────────────────────────────────────────────
  console.log("— B) E2E (sessão fake + rotas REST mockadas) —");
  if (!EXE) throw new Error("PW_CHROME não definido (padrão v86/v88: export PW_CHROME=…)");
  const browser = await chromium.launch({ executablePath: EXE, args: ["--no-sandbox"] });
  mkdirSync(`${RAIZ}/shots-v93`, { recursive: true });

  const sessaoFake = () => ({
    access_token: "e2e-fake-access-token", token_type: "bearer",
    expires_in: 86400, expires_at: Math.floor(Date.now() / 1000) + 86400,
    refresh_token: "e2e-fake-refresh",
    user: {
      id: UID, aud: "authenticated", role: "authenticated", email: "ester93@bateu.test",
      email_confirmed_at: new Date().toISOString(), phone: "", confirmed_at: new Date().toISOString(),
      last_sign_in_at: new Date().toISOString(),
      app_metadata: { provider: "email", providers: ["email"] },
      user_metadata: { display_name: "Ester" },
      identities: [], created_at: new Date().toISOString(), updated_at: new Date().toISOString(),
    },
  });

  const seed = JSON.parse(SEED_V93 || "{}");
  const T1_ID = seed.torneios.find((x) => x.premioReclamado === false).id;
  const T2_ID = seed.torneios.find((x) => x.premioReclamado === true).id;
  const L1_ID = seed.ligas[0].id;
  const HREF_T1 = `/tournaments/${T1_ID}`;
  const HREF_L1 = `/ligas/${L1_ID}`;

  /** Cenário: mocks de rota + sementes de localStorage + contador de pedidos.
   *  modo "ok" (GET []/POST 201) — o pull do servidor vem VAZIO: tudo o que
   *  a vitrine mostra veio do convidado por ABSORÇÃO (fluxo real v91). */
  async function novoCenario({ sementes = [], pagina = "/profile", lang = null, largura = 1280 } = {}) {
    const ctx = await browser.newContext({ viewport: { width: largura, height: largura <= 400 ? 844 : 800 } });
    const page = await ctx.newPage();
    const pedidos = { esportGet: 0, esportPost: 0, erros: [] };
    page.on("pageerror", (e) => { if (erroReal(String(e))) pedidos.erros.push(String(e)); });
    page.on("console", (m) => { if (m.type() === "error" && erroReal(m.text())) pedidos.erros.push(m.text()); });

    await ctx.route(`**${new URL(SB_URL).host}/**`, async (route) => {
      const url = route.request().url();
      const metodo = route.request().method();
      if (url.includes("/rest/v1/esport_conta")) {
        if (metodo === "GET" || metodo === "HEAD") { pedidos.esportGet++; return route.fulfill({ status: 200, contentType: "application/json", body: "[]" }); }
        if (metodo === "POST") { pedidos.esportPost++; return route.fulfill({ status: 201, contentType: "application/json", body: "[]" }); }
      }
      if (url.includes("/auth/v1/")) return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(sessaoFake()) });
      return route.fulfill({ status: 200, contentType: "application/json", body: "[]" });
    });

    await ctx.addInitScript(([ref, sementesArg, sessao, idioma]) => {
      for (const [chave, valor] of sementesArg) localStorage.setItem(chave, valor);
      if (sessao) localStorage.setItem(`sb-${ref}-auth-token`, JSON.stringify(sessao));
      if (idioma) { localStorage.setItem("bateu_lang", idioma); localStorage.setItem("bateu_lang_explicit", "1"); }
    }, [SB_REF, [[CHAVE_CONVIDADO, SEED_V93]], sessaoFake(), lang]);

    await page.goto(BASE + pagina, { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(2500);
    return { ctx, page, pedidos };
  }

  const esperaVitrine = (page) => page.waitForFunction(
    () => !!document.querySelector("[data-testid='perfil-trofeus']"),
    null, { timeout: 45_000 },
  ).catch(() => null);
  const nCartoes = (page) => page.locator("[data-testid^='perfil-trofeus-cartao-']").count();
  const seloDe = (page, idTrofeu) => page.locator(`[data-testid='perfil-trofeus-cartao-torneio-${idTrofeu}'] [data-testid='perfil-trofeus-selo-premio'], [data-testid='perfil-trofeus-cartao-liga-${idTrofeu}'] [data-testid='perfil-trofeus-selo-premio']`);
  const estadoSelo = async (page, idTrofeu) => seloDe(page, idTrofeu).first().getAttribute("data-premio").catch(() => null);

  // B1 · Os TRÊS estados à vista: por reclamar (torneio+liga) e reclamado
  console.log("■ B1. Selos certos por cartão + hrefs reais até ao claim");
  {
    const { page, pedidos, ctx } = await novoCenario({});
    await esperaVitrine(page);
    ok("3 troféus REAIS à vista (2 torneios + 1 liga)", (await nCartoes(page)) === 3, `n=${await nCartoes(page)}`);
    ok("T1 (torneio sem claim) → selo POR RECLAMAR", (await estadoSelo(page, T1_ID)) === "por-reclamar");
    ok("T1 → selo leva ao DETALHE real do torneio", (await seloDe(page, T1_ID).first().getAttribute("data-href").catch(() => null)) === HREF_T1, await seloDe(page, T1_ID).first().getAttribute("data-href").catch(() => "?"));
    ok("T2 (claim provado na fonte) → selo RECLAMADO", (await estadoSelo(page, T2_ID)) === "reclamado");
    const ligaCard = page.locator(`[data-testid='perfil-trofeus-cartao-liga-${L1_ID}'] [data-testid='perfil-trofeus-selo-premio']`);
    ok("L1 (liga sem claim) → selo POR RECLAMAR", (await ligaCard.getAttribute("data-premio").catch(() => null)) === "por-reclamar");
    ok("L1 → selo leva ao DETALHE real da liga", (await ligaCard.getAttribute("data-href").catch(() => null)) === HREF_L1, await ligaCard.getAttribute("data-href").catch(() => "?"));
    const textoT2 = await seloDe(page, T2_ID).first().innerText().catch(() => "");
    ok("selo PT correto («Prémio reclamado»)", textoT2.includes("Prémio reclamado"), textoT2.slice(0, 40));
    await page.screenshot({ path: `${RAIZ}/shots-v93/v93-selos-tres-estados.png` });
    ok("ZERO erros de página", pedidos.erros.length === 0, pedidos.erros[0] ?? "");
    await ctx.close();
  }

  // B2 · CICLO REAL torneio: selo → detalhe → claim REAL → selo vira
  console.log("■ B2. Ciclo real torneio: selo → detalhe → claim → selo vira reclamado");
  {
    const { page, pedidos, ctx } = await novoCenario({});
    await esperaVitrine(page);
    await seloDe(page, T1_ID).first().click();
    await page.waitForURL("**/tournaments/**", { timeout: 20_000 }).catch(() => null);
    ok("selo «por reclamar» leva ao detalhe do torneio (rota REAL)", page.url().includes(HREF_T1), page.url());
    const botao = page.locator("[data-testid='torneio-local-clamar']");
    await botao.waitFor({ state: "visible", timeout: 20_000 }).catch(() => null);
    ok("o botão de claim REAL está à vista no detalhe (campeão + terminado + por reclamar)", await botao.isVisible().catch(() => false));
    await botao.click();
    await page.locator("[data-testid='torneio-local-reclamado']").waitFor({ state: "visible", timeout: 10_000 }).catch(() => null);
    ok("detalhe declara «reclamado» DEPOIS do claim (função REAL do núcleo)", await page.locator("[data-testid='torneio-local-reclamado']").isVisible().catch(() => false));
    await page.goto(BASE + "/profile", { waitUntil: "domcontentloaded" });
    await esperaVitrine(page);
    await page.waitForTimeout(1500);
    ok("vitrine: o selo do T1 VIROU reclamado (a fonte foi escrita pelo claim REAL)", (await estadoSelo(page, T1_ID)) === "reclamado", await estadoSelo(page, T1_ID) ?? "—");
    ok("vitrine: T2 e L1 ficam INTACTOS (T2 reclamado · L1 por reclamar)", (await estadoSelo(page, T2_ID)) === "reclamado" && (await estadoSelo(page, L1_ID)) === "por-reclamar");
    await page.screenshot({ path: `${RAIZ}/shots-v93/v93-ciclo-torneio-apos-claim.png` });
    ok("ZERO erros de página", pedidos.erros.length === 0, pedidos.erros[0] ?? "");
    await ctx.close();
  }

  // B3 · CICLO REAL liga: selo → detalhe da liga → claim REAL → selo vira
  console.log("■ B3. Ciclo real liga: selo → detalhe → claim → selo vira reclamado");
  {
    const { page, pedidos, ctx } = await novoCenario({});
    await esperaVitrine(page);
    await page.locator(`[data-testid='perfil-trofeus-cartao-liga-${L1_ID}'] [data-testid='perfil-trofeus-selo-premio']`).click();
    await page.waitForURL("**/ligas/**", { timeout: 20_000 }).catch(() => null);
    ok("selo da LIGA leva ao detalhe real (rota /ligas/…)", page.url().includes(HREF_L1), page.url());
    const botao = page.locator("[data-testid='liga-local-clamar']");
    await botao.waitFor({ state: "visible", timeout: 20_000 }).catch(() => null);
    ok("o botão de claim da liga está à vista", await botao.isVisible().catch(() => false));
    await botao.click();
    await page.locator("[data-testid='liga-local-reclamado']").waitFor({ state: "visible", timeout: 10_000 }).catch(() => null);
    ok("detalhe da liga declara «reclamado» DEPOIS do claim", await page.locator("[data-testid='liga-local-reclamado']").isVisible().catch(() => false));
    await page.goto(BASE + "/profile", { waitUntil: "domcontentloaded" });
    await esperaVitrine(page);
    await page.waitForTimeout(1500);
    ok("vitrine: o selo da LIGA virou reclamado", (await estadoSelo(page, L1_ID)) === "reclamado", await estadoSelo(page, L1_ID) ?? "—");
    ok("vitrine: torneios ficam INTACTOS (T1/T2 como estavam)", (await estadoSelo(page, T1_ID)) === "por-reclamar" && (await estadoSelo(page, T2_ID)) === "reclamado");
    await page.screenshot({ path: `${RAIZ}/shots-v93/v93-ciclo-liga-apos-claim.png` });
    ok("ZERO erros de página", pedidos.erros.length === 0, pedidos.erros[0] ?? "");
    await ctx.close();
  }

  // B4 · i18n EN + mobile 390: selos EN, sem chaves cruas, sem overflow
  console.log("■ B4. i18n EN + mobile 390 sem overflow");
  {
    const { page, pedidos, ctx } = await novoCenario({ lang: "en", largura: 390 });
    await esperaVitrine(page);
    await page.waitForTimeout(1500);
    const textoPor = await seloDe(page, T1_ID).first().innerText().catch(() => "");
    ok("selo EN por reclamar («Prize to claim»)", textoPor.includes("Prize to claim"), textoPor.slice(0, 40));
    const textoRec = await seloDe(page, T2_ID).first().innerText().catch(() => "");
    ok("selo EN reclamado («Prize claimed»)", textoRec.includes("Prize claimed"), textoRec.slice(0, 40));
    const corpo = await page.locator("body").innerText().catch(() => "");
    ok("NENHUMA chave crua aparece", !corpo.includes("perfil.trofeus.selo") && !corpo.includes("perfil.trofeus.nota"));
    const sw = await page.evaluate(() => document.scrollingElement?.scrollWidth ?? 0);
    ok("mobile 390 sem overflow horizontal", sw <= 392, `sw=${sw}`);
    await page.screenshot({ path: `${RAIZ}/shots-v93/v93-selos-mobile-en.png` });
    ok("ZERO erros de página", pedidos.erros.length === 0, pedidos.erros[0] ?? "");
    await ctx.close();
  }

  await browser.close();

  console.log(`\n═══ RESULTADO v93: ${pass} verdes / ${fail} falhas ═══`);
  if (fail > 0) process.exit(1);
}

arrancar();

async function arrancar() {
  // zumbis de chamadas anteriores morrem AQUI (antes de decidir reutilizar/arrancar
  // — dentro do main() matava o PRÓPRIO vite: lição v92)
  limparZumbis();
  await dormir(500);
  // vite dev na MESMA sessão (o sandbox mata fundos entre chamadas — padrão v88/v92).
  const viva = await esperarAte(BASE, (r) => r.ok, 1500);
  if (!viva) {
    console.log("[v93] a arrancar vite :8099 (log: /tmp/vite-93.log)…");
    const log = openSync("/tmp/vite-93.log", "a");
    const p = spawn("npm", ["run", "dev", "--", "--port", "8099", "--strictPort"], { cwd: RAIZ, stdio: ["ignore", log, log], detached: true });
    filhos.push(p);
    const pronto = await esperarAte(BASE, (r) => r.ok, 120_000);
    if (!pronto) { console.error("vite não arrancou (ver /tmp/vite-93.log)"); process.exit(1); }
  } else {
    console.log("[v93] vite já ativo :8099 — a reutilizar");
  }
  try { await main(); } finally { matarTodos(); }
}
