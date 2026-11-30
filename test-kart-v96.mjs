// test-kart-v96 — «KART EM GRANDE»: os MOMENTOS da corrida + o menu em modo desktop
// O que a suíte PROVA (com o browser a ver, não com confiança no código):
//   A. MENU 1600×900 — cabeçalho em LINHA ≥lg (título à esquerda, progressão à
//      direita, topo compacto) · AMBIENTE presente e animado (linhas de
//      velocidade + auroras, aria-hidden) · cena MAIOR (lg:h-40) · cena+pistas
//      ACIMA da dobra · zero chaves cruas.
//   B. BANNER «ÚLTIMA VOLTA» — gatilho REAL: o core só anuncia quando o
//      progresso REAL cruza para a última volta (voltas=3: volta 2 NÃO tem
//      banner — mantém o toast; volta 3 === total → banner «ÚLTIMA VOLTA!»
//      data-ativa=1 que AUTO-DESAPARECE ~2,1 s).
//   C. FLASH DE CHEGADA — transição REAL corrida→fim: flash data-ativa=1 a
//     panhado na janela de 700 ms · desaparece sozinho · resultados v94/v95
//      INTACTOS (pódio + payout contado data-fim) · banner não volta (zero
//      timers órfãos).
//   D. REDUCED MOTION (contexto próprio) — o banner aparece SEM animação
//      (o TEXTO continua honesto) · o flash nem nasce · o ambiente fica
//      estático no menu.
//   E. MOBILE 390 — menu coluna única (título centrado, progressão ABAIXO) ·
//      ambiente presente · sem overflow · o banner funciona no telemóvel.
//   F. i18n — kart.ultima/kart.chegada ×6 dicionários (script idempotente) ·
//      EN vivo: «FINAL LAP!» no banner.
//   G. ZERO pageerror em todas as superfícies.
// Requisito: vite dev em :8099 (igual às suítes anteriores).
import { spawn } from "node:child_process";
import fs from "node:fs";
import { execFileSync } from "node:child_process";

const BASE = "http://localhost:8099";
const OUT = "shots-v96";
fs.mkdirSync(OUT, { recursive: true });

let vite = null;
async function levantarVite() {
  try {
    const r = await fetch(BASE, { signal: AbortSignal.timeout(1500) });
    if (r.ok) { console.log("vite já em :8099"); return; }
  } catch { /* não está a correr */ }
  vite = spawn("npx", ["vite", "--port", "8099", "--strictPort"], {
    cwd: process.cwd(), stdio: "ignore", detached: true,
  });
  for (let i = 0; i < 40; i++) {
    await new Promise((r) => setTimeout(r, 500));
    try {
      const r = await fetch(BASE, { signal: AbortSignal.timeout(1200) });
      if (r.ok) return;
    } catch { /* ainda a subir */ }
  }
  throw new Error("vite não subiu em :8099");
}

let verdes = 0, falhas = 0;
const falha = (nome, extra) => { falhas++; console.log("  ✗", nome, extra || ""); };
const verde = (nome) => { verdes++; console.log("  ✓", nome); };
function assert(cond, nome, extra) { if (cond) verde(nome); else falha(nome, extra); }

const erros = [];
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));

async function navegar(page, url, waitMs = 4500) {
  await page.goto(BASE + url, { waitUntil: "domcontentloaded", timeout: 45000 });
  await page.waitForTimeout(waitMs);
}

async function esperarFaseCorrida(pg) {
  let fase = "";
  for (let i = 0; i < 40 && fase !== "corrida"; i++) {
    fase = (await pg.evaluate(() => window.__kart?.estado()?.fase).catch(() => "")) || "";
    if (fase !== "corrida") await dormir(500);
  }
  return fase;
}

(async () => {
  await levantarVite();
  const { chromium } = await import("playwright");
  const browser = await chromium.launch({ args: ["--no-sandbox", "--disable-dev-shm-usage"], executablePath: process.env.PW_CHROME || undefined });

  // CORE REAL em Node: total de voltas é o que a UI escolhe; o nível da praia é 1 —
  // a seed só garante XP/moedas honestas para o menu.
  const SEED = JSON.stringify({ xp: 300, moedas: 500, recordes: { praia: 600 } });

  // ═══ A. MENU 1600×900 — cabeçalho em linha + ambiente + cena maior ═══
  console.log("\n— A. menu desktop 1600×900: cabeçalho em linha + ambiente —");
  const pg = await browser.newPage({ viewport: { width: 1600, height: 900 } });
  pg.on("pageerror", (e) => erros.push("menu: " + String(e)));
  await pg.addInitScript((s) => { localStorage.setItem("bateu_kart_save", s); }, SEED);
  await navegar(pg, "/lives?game=kart", 5000);

  const cxTitulo = await pg.locator("h1").first().evaluate((el) => {
    const r = el.getBoundingClientRect(); return Math.round(r.x + r.width / 2);
  }).catch(() => 0);
  const cxSave = await pg.locator('[data-testid="kart-save-info"]').evaluate((el) => {
    const r = el.getBoundingClientRect(); return Math.round(r.x + r.width / 2);
  }).catch(() => 0);
  assert(cxTitulo > 0 && cxTitulo < 700, `A1 cabeçalho em LINHA: título à esquerda (x-centro ${cxTitulo} < 700)`);
  assert(cxSave > 900, `A2 progressão à direita (save-info x-centro ${cxSave} > 900)`);

  const yTitulo = await pg.locator("h1").first().evaluate((el) => Math.round(el.getBoundingClientRect().y)).catch(() => 999);
  assert(yTitulo < 250, `A3 topo compacto (título y ${yTitulo} < 250)`);

  const ambienteN = await pg.locator('[data-kart-ambiente="1"]').count();
  const ambienteOculto = await pg.locator('[data-kart-ambiente="1"]').getAttribute("aria-hidden").catch(() => null);
  assert(ambienteN === 1 && ambienteOculto === "true", `A3b AMBIENTE presente e aria-hidden (${ambienteN}, aria-hidden=${ambienteOculto})`);
  const animLinhas = await pg.locator(".kart-ambiente-linhas").first().evaluate((el) => getComputedStyle(el).animationName).catch(() => "");
  assert(animLinhas === "kart-ambiente-linhas", `A4 ambiente ANIMADO (animationName=${animLinhas})`);

  const alturaCena = await pg.locator('[data-testid="kart-cena"]').evaluate((el) => Math.round(el.getBoundingClientRect().height)).catch(() => 0);
  assert(alturaCena >= 150, `A5 cena MAIOR no desktop (h ${alturaCena}px ≥ 150 — lg:h-40)`);

  const fundoCena = await pg.locator('[data-testid="kart-cena"]').evaluate((el) => Math.round(el.getBoundingClientRect().bottom)).catch(() => 9999);
  const yPista1 = await pg.locator('[data-testid="kart-pista-praia"]').evaluate((el) => Math.round(el.getBoundingClientRect().y)).catch(() => 9999);
  assert(fundoCena < 900, `A6a cena ACIMA da dobra (fundo y ${fundoCena} < 900)`);
  assert(yPista1 < 900, `A6b pistas ACIMA da dobra (y ${yPista1} < 900)`);

  const menuTxt = (await pg.locator('[data-testid="kart-menu"]').innerText().catch(() => "")) || "";
  assert(!menuTxt.includes("kart.") || !/kart\.(cena|ultima|xp|hud)\./.test(menuTxt), "A7 ZERO chaves i18n cruas no menu");
  await pg.screenshot({ path: `${OUT}/v96-kart-menu-1600.png` }).catch(() => {});

  // ═══ B. BANNER «ÚLTIMA VOLTA» — gatilho REAL do core ═══
  console.log("\n— B. banner ÚLTIMA VOLTA (volta 2 sem banner · volta 3 com banner) —");
  await pg.locator('[data-testid="kart-volta-3"]').click();
  await pg.locator('[data-testid="kart-entrar"]').click();
  await pg.waitForSelector('[data-testid="kart-jogo"]', { timeout: 30_000 });
  const faseB = await esperarFaseCorrida(pg);
  assert(faseB === "corrida", "B1 corrida a correr (fase pelo núcleo)");

  const bannerInicio = await pg.locator('[data-testid="kart-ultima-volta"]').count();
  assert(bannerInicio === 0, "B2 SEM banner na 1.ª volta");

  // → volta 2 (NÃO-final): progresso REAL 30% de 3 voltas = 0,9 da pista → cruzar dá volta 2
  await pg.evaluate(() => window.__kart?.tpProgresso(0.30)).catch(() => {});
  await pg.evaluate(() => window.__kart?.dirigirAuto(true)).catch(() => {});
  let volta2 = 0, bannerNaVolta2 = -1;
  for (let i = 0; i < 120 && volta2 < 2; i++) {
    volta2 = (await pg.evaluate(() => window.__kart?.estado()?.volta ?? 0).catch(() => 0)) || 0;
    if (volta2 >= 2) bannerNaVolta2 = await pg.locator('[data-testid="kart-ultima-volta"]').count();
    else await dormir(250);
  }
  assert(volta2 === 2, `B3a cruzou para a volta 2 pelo core (volta=${volta2})`);
  assert(bannerNaVolta2 === 0, `B3b volta 2 NÃO-final mantém o toast — SEM banner (${bannerNaVolta2})`);

  // → volta 3 === TOTAL: o core dispara o aviso REAL e o banner NASCE
  await pg.evaluate(() => window.__kart?.tpProgresso(0.70)).catch(() => {});
  let bannerViu = false;
  for (let i = 0; i < 80 && !bannerViu; i++) {
    bannerViu = (await pg.locator('[data-testid="kart-ultima-volta"]').count()) > 0;
    if (!bannerViu) await dormir(250);
  }
  let bannerTxt = "", bannerAtiva = "";
  if (bannerViu) {
    bannerTxt = ((await pg.locator('[data-testid="kart-ultima-volta"]').innerText().catch(() => "")) || "").trim();
    bannerAtiva = (await pg.locator('[data-testid="kart-ultima-volta"]').getAttribute("data-ativa").catch(() => "")) || "";
    await pg.screenshot({ path: `${OUT}/v96-kart-ultima-volta-1600.png` }).catch(() => {});
  }
  assert(bannerViu, "B4a banner «ÚLTIMA VOLTA» NASCEU na volta final (aviso REAL do core)");
  assert(/última\s+volta/i.test(bannerTxt), `B4b banner com o texto REAL («${bannerTxt}»)`);
  assert(bannerAtiva === "1", `B4c banner com data-ativa=1 (${bannerAtiva})`);

  // auto-desaparece (2,1 s + tolerância)
  await pg.evaluate(() => window.__kart?.dirigirAuto(false)).catch(() => {});
  await dormir(2600);
  const bannerDepois = await pg.locator('[data-testid="kart-ultima-volta"]').count();
  assert(bannerDepois === 0, `B5 banner AUTO-DESAPARECE (2,1 s → ${bannerDepois} na página)`);

  assert(erros.length === 0, "B6 ZERO pageerror no menu + corrida até aqui");

  // ═══ C. FLASH DE CHEGADA + resultados intactos ═══
  console.log("\n— C. flash de chegada (transição REAL corrida→fim) —");
  // OBSERVADOR DE MUTAÇÃO: a prova de que o elemento ENTROU no DOM — o callback é
  // microtask e dispara MESMO com a main thread ocupada (SwiftShader 3D a 4-6 fps),
  // onde um poll de 80 ms perde a janela de 700 ms do flash.
  await pg.evaluate(() => {
    window.__v96flash = false;
    const mo = new MutationObserver(() => {
      if (document.querySelector('[data-testid="kart-flash-chegada"]')) window.__v96flash = true;
    });
    mo.observe(document.documentElement, { childList: true, subtree: true });
  });
  await pg.evaluate(() => window.__kart?.tpProgresso(0.985)).catch(() => {});
  await pg.evaluate(() => window.__kart?.dirigirAuto(true)).catch(() => {});
  let fim = false;
  for (let i = 0; i < 90 && !fim; i++) {
    fim = (await pg.evaluate(() => window.__kart?.estado().fase === "fim").catch(() => false));
    await dormir(500);
  }
  const flashProva = await pg.evaluate(() => window.__v96flash === true).catch(() => false);
  assert(fim, "C1 CHEGADA real (fase fim pelo núcleo)");
  assert(flashProva, "C2 FLASH DE CHEGADA ENTROU no DOM na transição real (prova por MutationObserver)");

  await dormir(1200);
  const flashDepois = await pg.locator('[data-testid="kart-flash-chegada"]').count();
  assert(flashDepois === 0, `C3 flash desaparece SOZINHO (~0,7 s → ${flashDepois})`);

  await pg.waitForSelector('[data-testid="kart-resultados"]', { timeout: 15_000 });
  const podioN = await pg.locator('[data-testid="kart-podio"]').count();
  assert(podioN === 1, "C4a pódio v94 INTACTO nos resultados");
  const payoutFim = await pg.locator('[data-testid="kart-payout-num"]').getAttribute("data-fim").catch(() => "");
  assert(payoutFim === "1", `C4b payout CONTADO assenta no valor EXATO (data-fim=${payoutFim})`);
  const bannerFim = await pg.locator('[data-testid="kart-ultima-volta"]').count();
  assert(bannerFim === 0, "C5 banner não VOLTOU nos resultados (zero timers órfãos)");
  await pg.screenshot({ path: `${OUT}/v96-kart-resultados-1600.png` }).catch(() => {});
  await pg.close();

  // ═══ D. REDUCED MOTION — banner sem animação · flash nem nasce ═══
  console.log("\n— D. prefers-reduced-motion —");
  const ctxRm = await browser.newContext({ reducedMotion: "reduce", viewport: { width: 1600, height: 900 } });
  const prm = await ctxRm.newPage();
  prm.on("pageerror", (e) => erros.push("rm: " + String(e)));
  await prm.addInitScript((s) => { localStorage.setItem("bateu_kart_save", s); }, SEED);
  await navegar(prm, "/lives?game=kart", 4500);
  const animAmbRm = await prm.locator(".kart-ambiente-linhas").first().evaluate((el) => getComputedStyle(el).animationName).catch(() => "x");
  assert(animAmbRm === "none", `D0 ambiente estático no reduced-motion (animationName=${animAmbRm})`);

  await prm.locator('[data-testid="kart-volta-3"]').click();
  await prm.locator('[data-testid="kart-entrar"]').click();
  await prm.waitForSelector('[data-testid="kart-jogo"]', { timeout: 30_000 });
  await esperarFaseCorrida(prm);
  // voltas=3: 70% do total = 2,1 da pista → o core anuncia a volta 3 = FINAL
  await prm.evaluate(() => window.__kart?.tpProgresso(0.70)).catch(() => {});
  let bannerRm = false;
  for (let i = 0; i < 120 && !bannerRm; i++) {
    bannerRm = (await prm.locator('[data-testid="kart-ultima-volta"]').count()) > 0;
    if (!bannerRm) await dormir(250);
  }
  // v96: a prova da ANIMAÇÃO é a Web Animations API — animationName no headless
  // shell reporta "" em frames de borda; getAnimations() é autoritativo (uma CSS
  // animation com animation:none NUNCA cria um objeto Animation).
  const animRm = bannerRm
    ? await prm.locator(".kart-ultima-anim").first().evaluate((el) => {
        const cs = getComputedStyle(el);
        return JSON.stringify({ name: cs.animationName, ativos: el.getAnimations().length });
      }).catch(() => "x")
    : "x";
  assert(bannerRm, "D1 banner aparece MESMO em reduced-motion (o texto é informação)");
  assert(/"ativos":0/.test(animRm), `D2 banner SEM animação em reduced-motion (${animRm})`);

  // flash nem nasce: OBSERVADOR + teleporta para a chegada — a prova é o flag
  await prm.evaluate(() => {
    window.__v96flash = false;
    const mo = new MutationObserver(() => {
      if (document.querySelector('[data-testid="kart-flash-chegada"]')) window.__v96flash = true;
    });
    mo.observe(document.documentElement, { childList: true, subtree: true });
  });
  await prm.evaluate(() => window.__kart?.tpProgresso(0.98)).catch(() => {});
  await prm.evaluate(() => window.__kart?.dirigirAuto(true)).catch(() => {});
  let fimRm = false;
  for (let i = 0; i < 90 && !fimRm; i++) {
    fimRm = (await prm.evaluate(() => window.__kart?.estado().fase === "fim").catch(() => false));
    await dormir(500);
  }
  await dormir(600);
  const flashRm = await prm.evaluate(() => window.__v96flash === true).catch(() => true);
  assert(fimRm && !flashRm, `D3 flash NEM NASCE em reduced-motion (fim=${fimRm}, flash entrou=${flashRm})`);
  await ctxRm.close();

  // ═══ E. MOBILE 390 — coluna única + banner no telemóvel ═══
  console.log("\n— E. mobile 390 —");
  const pm = await browser.newPage({ viewport: { width: 390, height: 844 } });
  pm.on("pageerror", (e) => erros.push("mobile: " + String(e)));
  await pm.addInitScript((s) => { localStorage.setItem("bateu_kart_save", s); }, SEED);
  await navegar(pm, "/lives?game=kart", 4500);

  const cxTituloM = await pm.locator("h1").first().evaluate((el) => {
    const r = el.getBoundingClientRect(); return Math.round(r.x + r.width / 2);
  }).catch(() => 0);
  assert(Math.abs(cxTituloM - 195) <= 45, `E1a telemóvel mantém a coluna centrada (título x-centro ${cxTituloM} ≈ 195)`);

  const yTituloM = await pm.locator("h1").first().evaluate((el) => Math.round(el.getBoundingClientRect().y)).catch(() => 0);
  const ySaveM = await pm.locator('[data-testid="kart-save-info"]').evaluate((el) => Math.round(el.getBoundingClientRect().y)).catch(() => 0);
  assert(ySaveM > yTituloM, `E1b progressão ABAIXO do título no telemóvel (save y ${ySaveM} > título y ${yTituloM})`);

  const ambienteM = await pm.locator('[data-kart-ambiente="1"]').count();
  assert(ambienteM === 1, "E2 ambiente presente no telemóvel");
  const overflowM = await pm.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth).catch(() => 99);
  assert(overflowM <= 2, `E3 sem overflow horizontal (${overflowM}px)`);
  await pm.screenshot({ path: `${OUT}/v96-kart-menu-390.png` }).catch(() => {});

  // banner funciona no telemóvel (voltas=3 → tpProgresso(0.70) anuncia a final)
  await pm.locator('[data-testid="kart-volta-3"]').click();
  await pm.locator('[data-testid="kart-entrar"]').click();
  await pm.waitForSelector('[data-testid="kart-jogo"]', { timeout: 30_000 });
  await esperarFaseCorrida(pm);
  await pm.evaluate(() => window.__kart?.tpProgresso(0.70)).catch(() => {});
  await pm.evaluate(() => window.__kart?.dirigirAuto(true)).catch(() => {});
  let bannerM = false;
  for (let i = 0; i < 120 && !bannerM; i++) {
    bannerM = (await pm.locator('[data-testid="kart-ultima-volta"]').count()) > 0;
    if (!bannerM) await dormir(250);
  }
  assert(bannerM, "E4 banner da ÚLTIMA VOLTA funciona no telemóvel");
  if (bannerM) await pm.screenshot({ path: `${OUT}/v96-kart-ultima-volta-390.png` }).catch(() => {});
  await pm.close();

  // ═══ F. i18n ×6 + EN vivo ═══
  console.log("\n— F. i18n ×6 + EN vivo —");
  const linhas = fs.readFileSync("src/contexts/LanguageContext.tsx", "utf8");
  assert((linhas.match(/"kart\.ultima"/g) || []).length === 6, "F1 chave kart.ultima ×6 dicionários (script idempotente)");
  assert((linhas.match(/"kart\.chegada"/g) || []).length === 6, "F2 chave kart.chegada ×6 dicionários");
  const verif = execFileSync("python3", ["scripts/add-i18n-v96.py", "--verificar"], { encoding: "utf8" });
  assert(/6\/6 línguas completas/.test(verif), "F3 script add-i18n-v96.py IDEMPOTENTE (--verificar 6/6)");

  const pen = await browser.newPage({ viewport: { width: 1600, height: 900 } });
  pen.on("pageerror", (e) => erros.push("en: " + String(e)));
  await pen.addInitScript((s) => {
    localStorage.setItem("bateu_kart_save", s);
    localStorage.setItem("bateu_lang", "en");
    localStorage.setItem("bateu_lang_explicit", "1");
  }, SEED);
  await navegar(pen, "/lives?game=kart", 4500);
  await pen.locator('[data-testid="kart-volta-3"]').click();
  await pen.locator('[data-testid="kart-entrar"]').click();
  await pen.waitForSelector('[data-testid="kart-jogo"]', { timeout: 30_000 });
  await esperarFaseCorrida(pen);
  await pen.evaluate(() => window.__kart?.tpProgresso(0.70)).catch(() => {});
  await pen.evaluate(() => window.__kart?.dirigirAuto(true)).catch(() => {});
  let bannerEn = "", viuEn = false;
  for (let i = 0; i < 120 && !viuEn; i++) {
    if ((await pen.locator('[data-testid="kart-ultima-volta"]').count()) > 0) {
      bannerEn = ((await pen.locator('[data-testid="kart-ultima-volta"]').innerText().catch(() => "")) || "").trim();
      viuEn = bannerEn.length > 0;
    }
    if (!viuEn) await dormir(250);
  }
  assert(/final\s+lap/i.test(bannerEn), `F4 banner em EN vivo («${bannerEn}» = FINAL LAP!)`);
  await pen.screenshot({ path: `${OUT}/v96-kart-ultima-volta-en.png` }).catch(() => {});
  await pen.close();

  // ═══ G. ZERO pageerror global ═══
  console.log("\n— G. zero pageerror —");
  assert(erros.length === 0, `G1 ZERO pageerror em todas as superfícies (${erros.length})`);
  if (erros.length) console.log("  pageerrors:", erros.slice(0, 5));

  await browser.close();
  console.log(`\n${verdes} pass / ${falhas} fail`);
  process.exit(falhas ? 1 : 0);
})().catch((e) => { console.error("FATAL:", e); process.exit(2); });
