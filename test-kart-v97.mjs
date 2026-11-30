// test-kart-v97 — «GARAGEM DE VITRINE»: barras de stats REAIS + garagem desktop de produto
// O que a suíte PROVA (com o browser a ver, não com confiança no código):
//   A. GARAGEM 1600×900 — BARRAS DE STATS: 5 barras com o valor REAL de
//      statsDe() (a mesma função do motor — viralata sem melhorias: 152 km/h,
//      acel 13.5, ×1.32, −0%, +0% e as FRAÇÕES do teto declarado 0.792/0.740/
//      0.898/0.000/0.000) · COMPRAR motor (500→360 moedas, custo 140) atualiza
//      a barra EM VIVO para 157 km/h (frac 0.819) — a fonte é o core.
//   B. GARAGEM DESKTOP ≥lg — DUAS colunas: karts à esquerda, melhorias à
//      direita (mesma linha) · prévia do kart MAIOR (lg:w-56 ≥ 200 px).
//   C. CARTÕES DE KART — velocidade REAL do registo KARTS ×4 (152/146/166/158).
//   D. CARTÕES DE PISTA — chip de RECORDE REAL do save (praia 10:00 · deserto
//      12:30 · vulcão SEM chip) · arte MAIOR ≥lg (h-24 ≥ 88 px).
//   E. MOBILE 390 — garagem continua em PILHA (melhorias abaixo dos karts) ·
//      barras presentes · chip de recorde presente · ZERO overflow horizontal.
//   F. i18n — EN vivo: «Acceleration» + «Performance» na garagem · PT vivo:
//      «Aceleração» + «Desempenho» · 14 chaves ×6 dicionários no ficheiro
//      (o FURO pré-v97 fechado: kart.garagem.*/kart.stats.* deixam de ser
//      en+pt-only) · ZERO chaves cruas.
//   G. ZERO pageerror em todas as superfícies.
// Requisito: vite dev em :8099 (igual às suítes anteriores).
import { spawn } from "node:child_process";
import fs from "node:fs";

const BASE = "http://localhost:8099";
const OUT = "shots-v97";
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

const caixa = (pg, sel) => pg.locator(sel).first().evaluate((el) => {
  const r = el.getBoundingClientRect();
  return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), cx: Math.round(r.x + r.width / 2), cy: Math.round(r.y + r.height / 2) };
}).catch(() => null);

(async () => {
  await levantarVite();
  const { chromium } = await import("playwright");
  const browser = await chromium.launch({ args: ["--no-sandbox", "--disable-dev-shm-usage"], executablePath: process.env.PW_CHROME || undefined });

  // viralata SEM melhorias + moedas para COMPRAR (140) + recordes REAIS em 2 pistas
  const SEED = JSON.stringify({ xp: 300, moedas: 500, recordes: { praia: 600, deserto: 750 } });
  const SEED_PT = JSON.stringify({ xp: 300, moedas: 500, recordes: { praia: 600 } });

  // ═══ A. GARAGEM 1600×900 — barras de stats REAIS + compra em vivo ═══
  console.log("\n— A. garagem desktop: barras de stats REAIS (statsDe) —");
  const pg = await browser.newPage({ viewport: { width: 1600, height: 900 } });
  pg.on("pageerror", (e) => erros.push("garagem: " + String(e)));
  await pg.addInitScript((s) => {
    localStorage.setItem("bateu_kart_save", s);
    localStorage.setItem("bateu_lang", "en");
    localStorage.setItem("bateu_lang_explicit", "1");
  }, SEED);
  await navegar(pg, "/lives?game=kart", 5000);

  await pg.locator('[data-testid="kart-garagem"]').click();
  await pg.waitForSelector('[data-testid="kart-garagem-modal"]', { timeout: 10_000 });
  await dormir(600);

  const barrasN = await pg.locator('[data-testid="kart-garagem-stats"] > div').count();
  assert(barrasN === 5, `A1 CINCO barras de stats (${barrasN})`);

  // valores REAIS do core para viralata sem melhorias — os MESMOS que statsDe() devolve
  const esperado = {
    vel:   { texto: "152 km/h", frac: "0.792" },  // 38 · 4 | 38/48
    acel:  { texto: "13.5",     frac: "0.740" },  // 13.5 | 13.5/18.25
    turbo: { texto: "×1.32",    frac: "0.898" },  // 1.32 | 1.32/1.47
    blind: { texto: "−0%",      frac: "0.000" },
    armas: { texto: "+0%",      frac: "0.000" },
  };
  for (const [id, exp] of Object.entries(esperado)) {
    const sel = `[data-testid="kart-stat-${id}"]`;
    const frac = (await pg.locator(sel).getAttribute("data-frac").catch(() => "")) || "";
    const texto = ((await pg.locator(sel).innerText().catch(() => "")) || "").trim();
    assert(frac === exp.frac, `A2 ${id}: fração do TETO REAL (${frac} === ${exp.frac})`);
    assert(texto.includes(exp.texto), `A3 ${id}: valor REAL visível («${texto}» ∋ ${exp.texto})`);
  }

  // COMPRAR motor (nv 0→1, custo 140; 500→360 moedas) — a barra muda EM VIVO com o core
  const moedasAntes = await pg.evaluate(() => JSON.parse(localStorage.getItem("bateu_kart_save") || "{}").moedas ?? 0);
  await pg.locator('[data-testid="kart-comprar-motor"]').click();
  await dormir(700);
  const moedasDepois = await pg.evaluate(() => JSON.parse(localStorage.getItem("bateu_kart_save") || "{}").moedas ?? 0);
  assert(moedasAntes === 500 && moedasDepois === 360, `A4 compra REAL no save (500 → ${moedasDepois})`);
  const fracVel = (await pg.locator('[data-testid="kart-stat-vel"]').getAttribute("data-frac").catch(() => "")) || "";
  const txtVel = ((await pg.locator('[data-testid="kart-stat-vel"]').innerText().catch(() => "")) || "").trim();
  assert(fracVel === "0.819", `A5 barra ATUALIZADA após a compra (frac ${fracVel} === 0.819 — 39.3/48)`);
  assert(txtVel.includes("157 km/h"), `A6 velocidade nova REAL («${txtVel}» ∋ 157 km/h — 39.3·4)`);

  // ═══ B. garagem DESKTOP ≥lg — duas colunas + prévia maior ═══
  console.log("\n— B. garagem desktop: DUAS colunas ≥lg —");
  const h3s = await pg.locator('[data-testid="kart-garagem-modal"] h3').all();
  const cxKarts = h3s.length > 0 ? await h3s[0].evaluate((el) => Math.round(el.getBoundingClientRect().x + el.getBoundingClientRect().width / 2)) : -1;
  const cxMel = h3s.length > 1 ? await h3s[1].evaluate((el) => Math.round(el.getBoundingClientRect().x + el.getBoundingClientRect().width / 2)) : -1;
  const cyKarts = h3s.length > 0 ? await h3s[0].evaluate((el) => Math.round(el.getBoundingClientRect().y)) : -1;
  const cyMel = h3s.length > 1 ? await h3s[1].evaluate((el) => Math.round(el.getBoundingClientRect().y)) : -1;
  assert(cxKarts > 0 && cxMel > cxKarts + 150, `B1 colunas LADO A LADO (karts cx ${cxKarts} < melhorias cx ${cxMel}, Δ ${cxMel - cxKarts})`);
  assert(Math.abs(cyKarts - cyMel) < 30, `B2 mesma LINHA no desktop (Δy ${Math.abs(cyKarts - cyMel)} < 30)`);
  const previaArte = await caixa(pg, '[data-testid="kart-garagem-previa-arte"]');
  assert(previaArte && previaArte.w >= 200, `B3 prévia MAIOR ≥lg (largura ${previaArte?.w} ≥ 200 — lg:w-56)`);
  await pg.screenshot({ path: `${OUT}/v97-garagem-1600.png` }).catch(() => {});

  // ═══ C. cartões de kart — velocidade REAL ×4 (garagem AINDA ABERTA) ═══
  console.log("\n— C. cartões de kart: km/h REAL do registo —");
  const kmh = { viralata: "152", foguetinho: "146", tanque: "166", cupim: "158" };
  for (const [id, v] of Object.entries(kmh)) {
    const txt = ((await pg.locator(`[data-testid="kart-kart-vel-${id}"]`).innerText().catch(() => "")) || "").trim();
    assert(txt === `${v} km/h`, `C1 ${id}: ${v} km/h REAL («${txt}»)`);
  }

  // ═══ D. cartões de pista — recorde REAL + arte maior ≥lg (garagem FECHADA) ═══
  console.log("\n— D. cartões de pista: recorde do save + arte ≥lg —");
  await pg.locator('[data-testid="kart-garagem-fechar"]').click();
  await dormir(400);
  const recPraia = ((await pg.locator('[data-testid="kart-pista-recorde-praia"]').innerText().catch(() => "")) || "").trim();
  assert(recPraia.includes("10:00"), `D1 recorde praia REAL («${recPraia}» ∋ 10:00 — 600 s)`);
  const recDeserto = ((await pg.locator('[data-testid="kart-pista-recorde-deserto"]').innerText().catch(() => "")) || "").trim();
  assert(recDeserto.includes("12:30"), `D2 recorde deserto REAL («${recDeserto}» ∋ 12:30 — 750 s)`);
  const recVulcao = await pg.locator('[data-testid="kart-pista-recorde-vulcao"]').count();
  assert(recVulcao === 0, "D3 vulcão SEM recorde no save → SEM chip (nada inventa)");
  const artePista = await caixa(pg, '[data-testid="kart-pista-praia"] [data-kart-arte="pista:praia"]');
  assert(artePista && artePista.h >= 88, `D4 arte da pista MAIOR ≥lg (altura ${artePista?.h} ≥ 88 — lg:h-24)`);
  await pg.screenshot({ path: `${OUT}/v97-menu-pistas-1600.png` }).catch(() => {});

  // ═══ E. MOBILE 390 — garagem em PILHA + tudo presente ═══
  console.log("\n— E. mobile 390: pilha intocada + barras + recorde —");
  const pm = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true });
  pm.on("pageerror", (e) => erros.push("mobile: " + String(e)));
  await pm.addInitScript((s) => { localStorage.setItem("bateu_kart_save", s); }, SEED);
  await navegar(pm, "/lives?game=kart", 5000);
  const recMob = await pm.locator('[data-testid="kart-pista-recorde-praia"]').count();
  assert(recMob === 1, "E1 chip de recorde TAMBÉM no telemóvel");
  await pm.locator('[data-testid="kart-garagem"]').click();
  await pm.waitForSelector('[data-testid="kart-garagem-modal"]', { timeout: 10_000 });
  await dormir(600);
  const h3m = await pm.locator('[data-testid="kart-garagem-modal"] h3').all();
  const yKm = h3m.length > 0 ? await h3m[0].evaluate((el) => Math.round(el.getBoundingClientRect().y)) : -1;
  const yMl = h3m.length > 1 ? await h3m[1].evaluate((el) => Math.round(el.getBoundingClientRect().y)) : -1;
  assert(yMl > yKm + 150, `E2 telemóvel em PILHA (melhorias y ${yMl} > karts y ${yKm} + 150)`);
  const barrasMob = await pm.locator('[data-testid="kart-garagem-stats"] > div').count();
  assert(barrasMob === 5, `E3 barras de stats presentes no telemóvel (${barrasMob})`);
  const overflow = await pm.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1).catch(() => true);
  assert(!overflow, "E4 ZERO overflow horizontal no telemóvel");
  await pm.screenshot({ path: `${OUT}/v97-garagem-390.png` }).catch(() => {});

  // ═══ F. i18n — EN vivo (garagem REABERTA) + PT vivo + 14 chaves ×6 no ficheiro ═══
  console.log("\n— F. i18n: EN/PT vivos + ficheiro 6/6 —");
  await pg.locator('[data-testid="kart-garagem"]').click();
  await pg.waitForSelector('[data-testid="kart-garagem-modal"]', { timeout: 10_000 });
  await dormir(500);
  const statsTxtEn = ((await pg.locator('[data-testid="kart-garagem-stats"]').innerText().catch(() => "")) || "");
  assert(statsTxtEn.includes("Acceleration"), `F1 EN vivo: «Acceleration» na barra de aceleração`);
  // textContent (NÃO innerText): o rótulo tem classe uppercase — o innerText do Chrome
  // aplica text-transform e devolveria «PERFORMANCE», a fonte devolve «Performance»
  const labelEn = await pg.locator('[data-testid="kart-garagem-previa"]').evaluate((el) => el.textContent || "").catch(() => "");
  assert(labelEn.includes("Performance"), "F2 EN vivo: «Performance» no painel (textContent)");
  const menuTxt = ((await pg.locator('[data-testid="kart-menu"]').innerText().catch(() => "")) || "") + " " + statsTxtEn;
  assert(!/kart\.(stats|garagem)\./.test(menuTxt), "F3 ZERO chaves i18n cruas");

  const pf = await browser.newPage({ viewport: { width: 1600, height: 900 } });
  pf.on("pageerror", (e) => erros.push("pt: " + String(e)));
  await pf.addInitScript((s) => {
    localStorage.setItem("bateu_kart_save", s);
    localStorage.setItem("bateu_lang", "pt");
    localStorage.setItem("bateu_lang_explicit", "1");
  }, SEED_PT);
  await navegar(pf, "/lives?game=kart", 5000);
  await pf.locator('[data-testid="kart-garagem"]').click();
  await pf.waitForSelector('[data-testid="kart-garagem-modal"]', { timeout: 10_000 });
  await dormir(600);
  const statsTxtPt = ((await pf.locator('[data-testid="kart-garagem-stats"]').innerText().catch(() => "")) || "");
  assert(statsTxtPt.includes("Aceleração"), "F4 PT vivo: «Aceleração» na barra");
  const labelPt = await pf.locator('[data-testid="kart-garagem-previa"]').evaluate((el) => el.textContent || "").catch(() => "");
  assert(labelPt.includes("Desempenho"), "F5 PT vivo: «Desempenho» no painel (textContent)");
  await pf.screenshot({ path: `${OUT}/v97-garagem-pt-1600.png` }).catch(() => {});

  const dic = fs.readFileSync("src/contexts/LanguageContext.tsx", "utf-8");
  const chaves = ["kart.garagem.stats", "kart.stats.acel", "kart.garagem", "kart.garagem.titulo", "kart.garagem.karts", "kart.garagem.melhorias",
    "kart.garagem.selecionado", "kart.garagem.comprar", "kart.garagem.nivel", "kart.stats.vel", "kart.stats.turbo", "kart.stats.pneus", "kart.stats.blind", "kart.stats.armas"];
  let dicOk = true;
  for (const c of chaves) {
    const n = dic.split(`"${c}"`).length - 1;
    if (n !== 6) { dicOk = false; console.log(`    ${c}: ${n}/6`); }
  }
  assert(dicOk, "F6 as 14 chaves ×6 dicionários NO FICHEIRO (furo pré-v97 fechado)");

  // ═══ G. zero pageerror ═══
  assert(erros.length === 0, "G1 ZERO pageerror em todas as superfícies", JSON.stringify(erros.slice(0, 3)));

  console.log(`\nRESULTADO: ${verdes} verdes / ${falhas} falhas`);
  await browser.close();
  if (vite) try { process.kill(-vite.pid); } catch { /* já morreu */ }
  process.exit(falhas === 0 ? 0 : 1);
})();
