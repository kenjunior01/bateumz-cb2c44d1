// ═══════════════════════════════════════════════════════════════════════
// v92 — «OS TROFÉUS SEGUEM A CONTA» (vitrine reativa + honesta)
// ────────────────────────────────────────────────────────────────────────
// A) NÚCLEO (Node, bundles esbuild padrão da casa): trofeusDoAparelho é
//    uma função PURA da CHAVE ATIVA (v91) — campeões REAIS construídos
//    por partidas de campo F1 (nada fabricado) nas DUAS chaves:
//      · convidado (chave clássica) → troféu T1;
//      · conta (chave por conta) → troféu T2 — T1 INVISÍVEL sob a conta;
//      · troca de chave SEM reload → a vitrine segue a chave ativa;
//      · PUREZA byte-a-byte (regra v87 intacta nas duas chaves);
//      · absorção convidado+conta → DOIS troféus coexistem na conta;
//      · round-trip linha do servidor hidratada MANTÉM os troféus.
// B) E2E (vite + browser, sessão fake padrão v84 + rotas REST mockadas
//    padrão v91 — tabela esport_conta):
//      · B1 CONVIDADO: /profile protegido — vitrine NUNCA finge + ZERO
//        pedidos a rest/v1/esport_conta;
//      · B2 LOGIN+ABSORÇÃO+PULL (GET lento 3,5 s): T1 convidado + T2 no
//        servidor → durante a janela aSincronizar a vitrine mostra SÓ T1;
//        depois do pull passa a DOIS troféus SEM RELOAD (o furo real da
//        v91: a vitrine era snapshot da montagem e ficava congelada) +
//        ficheiro de convidado limpo DEPOIS de absorvido + chip «Na
//        conta» + nota data-sinc="sincronizado";
//      · B3 PULL PURO (GET lento 3,5 s): convidado vazio + troféu só no
//        servidor → a vitrine NASCE vazia na janela aSincronizar e o
//        cartão APARECE sem reload (congelada = nunca apareceria);
//      · B4 MIGRAÇÃO (PGRST205): chip declarado + troféu do aparelho
//        continua à vista + ZERO upserts fingidos;
//      · B5 ERRO 500: chip honesto + aparelho é a fonte;
//      · B6 i18n EN + mobile 390: textos EN sem chaves cruas + sem
//        overflow horizontal.
//    G: ZERO pageerror em todos os cenários (ruído conhecido filtrado).
// Uso: PW_CHROME=… node test-trofeus-v92.mjs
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
const UID = "92e2e000-0000-4000-8000-00000000e292";
const CHAVE_CONVIDADO = "bateu_esport_v1";
const CHAVE_CONTA = `bateu_esport_v1:u:${UID}`;

// erros de consola que são RUÍDO conhecido do ambiente (não furos da v92)
const RUIDO = [
  "Failed to load resource", "websocket", "WebSocket", "realtime", "supabase",
  "permission", "AbortError", "play() failed", "user gesture", "JWT", "PGRST",
  "fetchPriority", "third-party cookie", "storage", "404", "401",
];
const erroReal = (msg) => !RUIDO.some((r) => msg.toLowerCase().includes(r.toLowerCase()));

let E;  // núcleo esport
let TR; // núcleo trofeus
let D;  // núcleo esportConta
let SEED_CONVIDADO = null;  // snapshot do estado de convidado com T1 (p/ E2E)
let ESTADO_CONTA_T2 = null; // snapshot do estado da conta com T2 (p/ E2E)

// ── shim de localStorage (núcleo Node-safe mas a store é a mesma) ──
const MEMORIA = new Map();
globalThis.localStorage = {
  getItem: (k) => (MEMORIA.has(k) ? MEMORIA.get(k) : null),
  setItem: (k, v) => MEMORIA.set(k, String(v)),
  removeItem: (k) => MEMORIA.delete(k),
  clear: () => MEMORIA.clear(),
};

const AGORA = Date.now();
const INPUT_A = { nome: "Copa Convidado v92", jogo: "kart", formato: "campeonato", tamanho: 8, premioPontos: 500, pista: "praia", voltas: 4, janelaDias: 7, organizadorEmpresa: false, empresaNome: "", empresaSector: "" };
const INPUT_B = { nome: "Copa Servidor v92", jogo: "kart", formato: "campeonato", tamanho: 8, premioPontos: 300, pista: "deserto", voltas: 3, janelaDias: 7, organizadorEmpresa: false, empresaNome: "", empresaSector: "" };

/** Campo REAL do kart F1 (12 pilotos, posições únicas) — padrão v87. */
const campoRace = (minhaPos) => {
  const resto = Array.from({ length: 12 }, (_, k) => k + 1).filter((p) => p !== minhaPos);
  return ["eu", ...E.RIVAIS_IA].map((id, i) => ({
    id,
    nome: id === "eu" ? "Eu" : E.RIVAIS_IA[i - 1],
    posicao: id === "eu" ? minhaPos : resto[i - 1],
  }));
};

/** Campeão REAL: criar → inscrever → iniciar → DUAS vitórias de campo
 *  F1 → expirar (tempo manipulado; os PONTOS vieram de partidas reais).
 *  Escreve na CHAVE ATIVA do momento — padrão v87, nada fabricado. */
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

// ── gestão do vite (o sandbox mata processos de fundo entre chamadas) ──
const filhos = [];
function correr(cmd, args, env) {
  const p = spawn(cmd, args, { cwd: RAIZ, env: { ...process.env, ...env }, stdio: ["ignore", "pipe", "pipe"], detached: true });
  p.stdout.on("data", (d) => process.env.VERBORRAGIA && console.log(`    [${cmd}]`, String(d).trim().slice(0, 160)));
  p.stderr.on("data", (d) => process.env.VERBORRAGIA && console.log(`    [${cmd}!]`, String(d).trim().slice(0, 200)));
  filhos.push(p);
  return p;
}
const matarTodos = () => { for (const p of filhos) { try { process.kill(-p.pid, "SIGKILL"); } catch {} try { p.kill("SIGKILL"); } catch {} } };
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
  console.log(`\n🏆 OS TROFÉUS SEGUEM A CONTA v92 — ${BASE} (ref ${SB_REF})\n`);

  // ── A) NÚCLEO ─────────────────────────────────────────────────────
  console.log("— A) Núcleo puro (trofeus.ts + esport.ts + esportConta.ts) —");
  {
    // UM ÚNICO bundle = UMA ÚNICA instância de esport.ts (o definirChaveEsportAtiva
    // tem de ser O MESMO módulo que o trofeus e o esportConta leem — bundles
    // separados duplicam o estado do módulo e a chave ativa nunca chegava à
    // derivação; furo do próprio harness, apanhado na 1.ª corrida)
    const entry = `${RAIZ}/.v92-entry-bundle.mjs`;
    const bundle = `${RAIZ}/.v92-nucleo-bundle.mjs`;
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

    // 1) T1 campeão REAL no convidado (chave clássica)
    E.definirChaveEsportAtiva(null);
    const T1 = campeaoReal(INPUT_A, AGORA);
    SEED_CONVIDADO = localStorage.getItem(CHAVE_CONVIDADO); // snapshot p/ E2E
    let r = TR.trofeusDoAparelho();
    ok("convidado: campeão REAL (2 vitórias de campo F1) → 1 troféu",
      r.trofeus.length === 1 && r.trofeus[0].id === `torneio-${T1.id}` && r.trofeus[0].premioPontos === 500);

    // 2) T2 campeão REAL na CONTA (escrito pelo núcleo na chave ativa)
    E.definirChaveEsportAtiva(CHAVE_CONTA);
    const T2 = campeaoReal(INPUT_B, AGORA + 100);
    ESTADO_CONTA_T2 = localStorage.getItem(CHAVE_CONTA); // snapshot p/ E2E
    ok("conta: o núcleo ESCREVE na chave POR CONTA (chave ativa v91)",
      !!ESTADO_CONTA_T2 && JSON.parse(ESTADO_CONTA_T2).torneios[0].id === T2.id);

    // 3) A vitrine segue a CHAVE ATIVA: sob a conta → T2 (T1 invisível)
    r = TR.trofeusDoAparelho();
    ok("troféus SEGUEM A CONTA: sob a chave da conta → T2, e T1 do convidado NÃO entra",
      r.trofeus.length === 1 && r.trofeus[0].id === `torneio-${T2.id}`);

    // 4) Troca de chave SEM reload — função pura da chave ativa
    E.definirChaveEsportAtiva(null);
    r = TR.trofeusDoAparelho();
    ok("troca de chave SEM reload: de volta ao convidado → T1 de novo",
      r.trofeus.length === 1 && r.trofeus[0].id === `torneio-${T1.id}`);

    // 5) PUREZA byte-a-byte (regra v87) nas duas chaves
    const antesConvidado = localStorage.getItem(CHAVE_CONVIDADO);
    TR.trofeusDoAparelho();
    ok("PUREZA: derivar não grava (convidado byte-a-byte)", localStorage.getItem(CHAVE_CONVIDADO) === antesConvidado);
    E.definirChaveEsportAtiva(CHAVE_CONTA);
    const antesConta = localStorage.getItem(CHAVE_CONTA);
    TR.trofeusDoAparelho();
    ok("PUREZA: derivar não grava (conta byte-a-byte)", localStorage.getItem(CHAVE_CONTA) === antesConta);

    // 6) ABSORÇÃO: troféus de DOIS aparelhos coexistem na conta
    const unido = D.absorverConvidadoEsport(JSON.parse(ESTADO_CONTA_T2), JSON.parse(SEED_CONVIDADO));
    localStorage.setItem(CHAVE_CONTA, JSON.stringify(unido));
    r = TR.trofeusDoAparelho();
    ok("absorção: T1 (convidado) + T2 (conta) → DOIS troféus na conta",
      r.trofeus.length === 2 && r.trofeus.some((x) => x.id === `torneio-${T1.id}`) && r.trofeus.some((x) => x.id === `torneio-${T2.id}`));

    // 7) ROUND-TRIP do servidor: a linha hidratada MANTÉM os troféus
    const linha = D.estadoParaLinhaEsport(unido, UID);
    const volta = D.linhaParaEstadoEsport(linha, UID);
    localStorage.setItem(CHAVE_CONTA, JSON.stringify(volta));
    r = TR.trofeusDoAparelho();
    ok("round-trip servidor: linha hidratada mantém os DOIS troféus (nada se perde na viagem)",
      r.trofeus.length === 2);

    // volta ao estado de saída (higiene do shim)
    E.definirChaveEsportAtiva(null);
  }

  // ── B) E2E ────────────────────────────────────────────────────────
  console.log("— B) E2E (sessão fake + rotas REST mockadas) —");
  if (!EXE) throw new Error("PW_CHROME não definido (padrão v86/v88: export PW_CHROME=…)");
  const browser = await chromium.launch({ executablePath: EXE, args: ["--no-sandbox"] });
  mkdirSync(`${RAIZ}/shots-v92`, { recursive: true });

  const sessaoFake = () => ({
    access_token: "e2e-fake-access-token", token_type: "bearer",
    expires_in: 86400, expires_at: Math.floor(Date.now() / 1000) + 86400,
    refresh_token: "e2e-fake-refresh",
    user: {
      id: UID, aud: "authenticated", role: "authenticated", email: "ester92@bateu.test",
      email_confirmed_at: new Date().toISOString(), phone: "", confirmed_at: new Date().toISOString(),
      last_sign_in_at: new Date().toISOString(),
      app_metadata: { provider: "email", providers: ["email"] },
      user_metadata: { display_name: "Ester" },
      identities: [], created_at: new Date().toISOString(), updated_at: new Date().toISOString(),
    },
  });

  const T2obj = JSON.parse(ESTADO_CONTA_T2).torneios[0];

  /**
   * Cenário: mocks de rota + sementes de localStorage + contador de pedidos.
   * modo: "ok" (GET []/POST 201) · "servidor" (GET com linha) · "migracao"
   * (PGRST205) · "erro" (GET 500). atrasoGetMs > 0 segura o GET (janela
   * determinística aSincronizar — o pull só fecha DEPOIS da montagem).
   */
  async function novoCenario(modo, { sementes = [], pagina = "/profile", comSessao = true, lang = null, largura = 1280, atrasoGetMs = 0 } = {}) {
    const ctx = await browser.newContext({ viewport: { width: largura, height: largura <= 400 ? 844 : 800 } });
    const page = await ctx.newPage();
    const pedidos = { esportGet: 0, esportPost: 0, corpos: [], erros: [] };
    page.on("pageerror", (e) => { if (erroReal(String(e))) pedidos.erros.push(String(e)); });
    page.on("console", (m) => { if (m.type() === "error" && erroReal(m.text())) pedidos.erros.push(m.text()); });

    const linhaServidor = {
      user_id: UID, jogador_id: UID, atualizado_em: new Date().toISOString(),
      torneios: [T2obj], ligas: [],
    };

    await ctx.route(`**${new URL(SB_URL).host}/**`, async (route) => {
      const url = route.request().url();
      const metodo = route.request().method();
      if (url.includes("/rest/v1/esport_conta")) {
        if (metodo === "GET" || metodo === "HEAD") {
          pedidos.esportGet++;
          if (atrasoGetMs > 0) await dormir(atrasoGetMs); // janela determinística
          if (modo === "migracao") return route.fulfill({ status: 404, contentType: "application/json", body: JSON.stringify({ code: "PGRST205", message: "Could not find the table 'public.esport_conta' in the schema cache", details: null, hint: null }) });
          if (modo === "erro") return route.fulfill({ status: 500, contentType: "application/json", body: JSON.stringify({ code: "XX500", message: "boom interno" }) });
          if (modo === "servidor") return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify([linhaServidor]) });
          return route.fulfill({ status: 200, contentType: "application/json", body: "[]" });
        }
        if (metodo === "POST") {
          let corpo = {};
          try { corpo = JSON.parse(route.request().postData() || "{}"); } catch { /* podre */ }
          pedidos.esportPost++;
          pedidos.corpos.push(corpo);
          if (modo === "migracao") return route.fulfill({ status: 404, contentType: "application/json", body: JSON.stringify({ code: "PGRST205", message: "Could not find the table 'public.esport_conta' in the schema cache", details: null, hint: null }) });
          return route.fulfill({ status: 201, contentType: "application/json", body: "[]" });
        }
      }
      // resto do supabase (profiles/user_roles/tournaments/leagues/rpc/…) → vazio honesto
      if (url.includes("/auth/v1/")) return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(comSessao ? sessaoFake() : {}) });
      return route.fulfill({ status: 200, contentType: "application/json", body: "[]" });
    });

    await ctx.addInitScript(([ref, sementesArg, sessao, idioma]) => {
      for (const [chave, valor] of sementesArg) localStorage.setItem(chave, valor);
      if (sessao) localStorage.setItem(`sb-${ref}-auth-token`, JSON.stringify(sessao));
      if (idioma) { localStorage.setItem("bateu_lang", idioma); localStorage.setItem("bateu_lang_explicit", "1"); }
    }, [SB_REF, sementes, comSessao ? sessaoFake() : null, lang]);

    await page.goto(BASE + pagina, { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(2500);
    return { ctx, page, pedidos };
  }

  const esperaSinc = (page, valor, teto = 12_000) => page.waitForFunction(
    (v) => document.querySelector("[data-testid='esport-sinc']")?.getAttribute("data-sinc") === v,
    valor, { timeout: teto },
  ).catch(() => null);
  const nCartoes = (page) => page.locator("[data-testid^='perfil-trofeus-cartao-']").count();
  const marcaViva = async (page) => {
    await page.evaluate(() => { window.__v92vivo = "sim"; });
  };
  const espera = (page) => page.waitForFunction(
    () => !!document.querySelector("[data-testid='perfil-trofeus']"),
    null, { timeout: 45_000 },
  ).catch(() => null);

  // B1 · CONVIDADO: o perfil é protegido e o convidado NUNCA finge
  console.log("■ B1. Convidado — perfil protegido + ZERO pedidos");
  {
    const { page, pedidos, ctx } = await novoCenario("ok", { comSessao: false, sementes: [] });
    await page.waitForTimeout(2000);
    ok("vitrine NÃO rende para convidado (rota protegida — nada finge)", (await page.locator("[data-testid='perfil-trofeus']").count()) === 0);
    ok("ZERO pedidos a rest/v1/esport_conta (perímetro do convidado)", pedidos.esportGet === 0 && pedidos.esportPost === 0, `get=${pedidos.esportGet} post=${pedidos.esportPost}`);
    ok("ZERO erros de página", pedidos.erros.length === 0, pedidos.erros[0] ?? "");
    await ctx.close();
  }

  // B2 · LOGIN + ABSORÇÃO + PULL: a vitrine passa a DOIS troféus SEM RELOAD
  console.log("■ B2. Login: absorção (T1) + pull (T2) → vitrine reativa sem reload");
  {
    // GET lento 3,5 s: o pull só fecha DEPOIS da montagem — janela determinística
    const { page, pedidos, ctx } = await novoCenario("servidor", { sementes: [[CHAVE_CONVIDADO, SEED_CONVIDADO]], atrasoGetMs: 3500 });
    await espera(page);
    await marcaViva(page);
    await page.waitForSelector("[data-testid='esport-sinc']", { timeout: 15_000 });
    ok("janela aSincronizar atingida (o pull ainda não fechou)", (await page.locator("[data-testid='esport-sinc']").getAttribute("data-sinc").catch(() => "")) === "aSincronizar", (await page.locator("[data-testid='esport-sinc']").getAttribute("data-sinc").catch(() => "")) || "—");
    ok("SÓ o troféu de convidado T1 à vista ANTES do pull", (await nCartoes(page)) === 1, `n=${await nCartoes(page)}`);
    await esperaSinc(page, "sincronizado");
    ok("chip de sincronização = «sincronizado»", (await page.locator("[data-testid='esport-sinc']").getAttribute("data-sinc").catch(() => "")) === "sincronizado");
    // O FURO REAL DA v91: a vitrine era snapshot da montagem — ficava com 1
    // troféu para sempre. Agora re-lê FRESCO no `bateu:esport` (absorção+pull)
    await page.waitForFunction(
      () => document.querySelectorAll("[data-testid^='perfil-trofeus-cartao-']").length === 2,
      null, { timeout: 15_000 },
    ).catch(() => null);
    ok("DOIS troféus à vista SEM reload (T1 absorvido + T2 do servidor)", (await nCartoes(page)) === 2, `n=${await nCartoes(page)}`);
    ok("página NUNCA recarregou (marca de sessão viva)", (await page.evaluate(() => window.__v92vivo).catch(() => null)) === "sim");
    const convidadoDepois = await page.evaluate(() => localStorage.getItem("bateu_esport_v1"));
    ok("ficheiro de convidado limpo DEPOIS de absorvido (padrão v84/v91)", convidadoDepois === null || convidadoDepois === "{}" || (JSON.parse(convidadoDepois || "{}").torneios?.length ?? 0) === 0, String(convidadoDepois).slice(0, 60));
    const contaLocal = await page.evaluate((k) => { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch { return null; } }, CHAVE_CONTA);
    ok("chave POR CONTA no aparelho tem T1 e T2 (união)", contaLocal?.torneios?.length === 2);
    ok("nota declara «sincronizado»", (await page.locator("[data-testid='perfil-trofeus-nota']").getAttribute("data-sinc").catch(() => "")) === "sincronizado");
    await page.screenshot({ path: `${RAIZ}/shots-v92/v92-perfil-trofeus-conta.png` });
    ok("ZERO erros de página", pedidos.erros.length === 0, pedidos.erros[0] ?? "");
    await ctx.close();
  }

  // B3 · PULL PURO: convidado vazio + troféu só no servidor → APARECE sem reload
  console.log("■ B3. Pull assíncrono: troféu que só existe no servidor entra à vista");
  {
    // GET lento 3,5 s: a vitrine NASCE vazia (chave de convidado) e o troféu
    // do servidor SÓ pode entrar pelo ouvinte `bateu:esport` — sem reload
    const { page, pedidos, ctx } = await novoCenario("servidor", { sementes: [], atrasoGetMs: 3500 });
    await espera(page);
    await marcaViva(page);
    await page.waitForSelector("[data-testid='esport-sinc']", { timeout: 15_000 });
    ok("janela aSincronizar: vitrine NASCE vazia honesta (convidado sem e-sport)", (await nCartoes(page)) === 0, `n=${await nCartoes(page)}`);
    await esperaSinc(page, "sincronizado");
    await page.waitForFunction(
      () => document.querySelectorAll("[data-testid^='perfil-trofeus-cartao-']").length === 1,
      null, { timeout: 15_000 },
    ).catch(() => null);
    ok("troféu do SERVIDOR aparece SEM reload (furo da v91 fechado)", (await nCartoes(page)) === 1, `n=${await nCartoes(page)}`);
    ok("página NUNCA recarregou (marca de sessão viva)", (await page.evaluate(() => window.__v92vivo).catch(() => null)) === "sim");
    ok("nota declara «sincronizado»", (await page.locator("[data-testid='perfil-trofeus-nota']").getAttribute("data-sinc").catch(() => "")) === "sincronizado");
    await page.screenshot({ path: `${RAIZ}/shots-v92/v92-perfil-trofeus-pull.png` });
    ok("ZERO erros de página", pedidos.erros.length === 0, pedidos.erros[0] ?? "");
    await ctx.close();
  }

  // B4 · MIGRAÇÃO (PGRST205): declarado, nada finge, aparelho é a fonte
  console.log("■ B4. Migração pendente: chip declarado + troféu do aparelho à vista");
  {
    const { page, pedidos, ctx } = await novoCenario("migracao", { sementes: [[CHAVE_CONVIDADO, SEED_CONVIDADO]] });
    await espera(page);
    await marcaViva(page);
    await esperaSinc(page, "migracao");
    ok("chip = «migração pendente»", (await page.locator("[data-testid='esport-sinc']").getAttribute("data-sinc").catch(() => "")) === "migracao");
    ok("troféu do aparelho CONTINUA à vista (aparelho é a fonte)", (await nCartoes(page)) === 1, `n=${await nCartoes(page)}`);
    ok("nota declara «migracao»", (await page.locator("[data-testid='perfil-trofeus-nota']").getAttribute("data-sinc").catch(() => "")) === "migracao");
    ok("ZERO upserts fingidos (nada parte para o servidor)", pedidos.esportPost === 0, `post=${pedidos.esportPost}`);
    ok("página NUNCA recarregou (marca de sessão viva)", (await page.evaluate(() => window.__v92vivo).catch(() => null)) === "sim");
    await page.screenshot({ path: `${RAIZ}/shots-v92/v92-perfil-trofeus-migracao.png` });
    ok("ZERO erros de página", pedidos.erros.length === 0, pedidos.erros[0] ?? "");
    await ctx.close();
  }

  // B5 · ERRO 500: motivo real no chip, aparelho é a fonte
  console.log("■ B5. Erro do servidor: chip honesto + aparelho é a fonte");
  {
    const { page, pedidos, ctx } = await novoCenario("erro", { sementes: [[CHAVE_CONVIDADO, SEED_CONVIDADO]] });
    await espera(page);
    await esperaSinc(page, "erro");
    ok("chip = «erro»", (await page.locator("[data-testid='esport-sinc']").getAttribute("data-sinc").catch(() => "")) === "erro");
    ok("troféu do aparelho CONTINUA à vista", (await nCartoes(page)) === 1, `n=${await nCartoes(page)}`);
    ok("nota declara «erro»", (await page.locator("[data-testid='perfil-trofeus-nota']").getAttribute("data-sinc").catch(() => "")) === "erro");
    ok("ZERO erros de página", pedidos.erros.length === 0, pedidos.erros[0] ?? "");
    await ctx.close();
  }

  // B6 · i18n EN + mobile 390: textos EN sem chaves cruas + sem overflow
  console.log("■ B6. i18n EN + mobile 390 sem overflow");
  {
    const { page, pedidos, ctx } = await novoCenario("ok", { sementes: [], lang: "en", largura: 390 });
    await espera(page);
    await esperaSinc(page, "sincronizado");
    ok("título EN renderiza («Trophy cabinet»)", (await page.locator("[data-testid='perfil-trofeus-titulo']").innerText().catch(() => "")).includes("Trophy cabinet"));
    const notaTxt = await page.locator("[data-testid='perfil-trofeus-nota']").innerText().catch(() => "");
    ok("nota EN sincronizada (follow your account)", notaTxt.includes("follow your account"), notaTxt.slice(0, 60));
    const corpo = await page.locator("body").innerText().catch(() => "");
    ok("NENHUMA chave crua aparece", !corpo.includes("perfil.trofeus.nota") && !corpo.includes("esport.sinc"));
    const sw = await page.evaluate(() => document.scrollingElement?.scrollWidth ?? 0);
    ok("mobile 390 sem overflow horizontal", sw <= 392, `sw=${sw}`);
    await page.screenshot({ path: `${RAIZ}/shots-v92/v92-perfil-trofeus-mobile-en.png` });
    ok("ZERO erros de página", pedidos.erros.length === 0, pedidos.erros[0] ?? "");
    await ctx.close();
  }

  await browser.close();

  console.log(`\n═══ RESULTADO v92: ${pass} verdes / ${fail} falhas ═══`);
  if (fail > 0) process.exit(1);
}

arrancar();

async function arrancar() {
  // zumbis de chamadas anteriores morrem AQUI (antes de decidir reutilizar/arrancar
  // — dentro do main() matava o PRÓPRIO vite: furo apanhado nas 2 primeiras corridas)
  limparZumbis();
  await dormir(500);
  // vite dev na MESMA sessão (o sandbox mata fundos entre chamadas — padrão v88).
  // Reutiliza um vite já ativo; se não houver, arranca COM LOG EM FICHEIRO
  // (os pipes descartados escondiam a morte do processo na 1.ª corrida).
  const viva = await esperarAte(BASE, (r) => r.ok, 1500);
  if (!viva) {
    console.log("[v92] a arrancar vite :8099 (log: /tmp/vite-92.log)…");
    const log = openSync("/tmp/vite-92.log", "a");
    const p = spawn("npm", ["run", "dev", "--", "--port", "8099", "--strictPort"], { cwd: RAIZ, stdio: ["ignore", log, log], detached: true });
    filhos.push(p);
    const pronto = await esperarAte(BASE, (r) => r.ok, 120_000);
    if (!pronto) { console.error("vite não arrancou (ver /tmp/vite-92.log)"); process.exit(1); }
  } else {
    console.log("[v92] vite já ativo :8099 — a reutilizar");
  }
  try { await main(); } finally { matarTodos(); }
}
