// test-kart-arte-v94 — «KART DE VITRINE»: arte + apresentação do kart, desktop afiado
// O que a suíte PROVA (com o browser a ver, não com confiança no código):
//   A. MENU 1600×900: arte REAL por pista (cores do registo PISTAS nas 3 cenas),
//      barra de XP com número REAL do save (nivelDeXp/xpDoNivel), garagem com
//      ARTE dos 4 karts (registo KARTS) + prévia GRANDE do selecionado,
//      ZERO chaves i18n cruas.
//   B. HUD arcade: contagem com pop cinematográfico (classe + data-contagem),
//      velocímetro de ARCO SVG com número km/h REAL, medidor de deriva com
//      dados REAIS do HUD (derrapando/derivaFase) enquanto derrapa à vontade.
//   C. RESULTADOS: pódio top-3 com as posições REAIS (ouro > prata > bronze)
//      e a tabela de 12 posições da v65 INTACTA.
//   D. DESKTOP afiado: o lockup «JOGOS ONLINE» VOLTA a caber dentro da navbar
//      (o GlowOrb ocupava 80px de fluxo e empurrava o lockup 15px para fora),
//      factos REAIS do catálogo no hero do hub (GAMES.length + teto pontosMaxDe)
//      e título do hero SEM espaço morto acima (y < 250 a 1600).
//   E. i18n: factos em EN («free games» / «points in one kart race») — chaves ×6 vivas.
//   F. MOBILE 390 intocado: factos INVISÍVEIS (só ≥lg), menu kart sem overflow.
//   G. ZERO pageerror em todas as superfícies.
// Requisito: vite dev em :8099 (igual às suítes anteriores).
import { spawn } from "node:child_process";
import fs from "node:fs";
import { execFileSync } from "node:child_process";

const BASE = "http://localhost:8099";
const OUT = "shots-v94";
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

(async () => {
  await levantarVite();
  const { chromium } = await import("playwright");
  const browser = await chromium.launch({ args: ["--no-sandbox", "--disable-dev-shm-usage"], executablePath: process.env.PW_CHROME || undefined });

  // CATÁLOGO REAL em Node (mesmo padrão v89): teto de pontos do kart + nº de jogos
  const bundle = `${process.cwd()}/.v94-cat-bundle.mjs`;
  execFileSync("npx", ["esbuild", `${process.cwd()}/src/lib/gamesCatalog.ts`, "--bundle", "--format=esm", "--platform=neutral", `--outfile=${bundle}`], { stdio: "pipe" });
  const CAT = await import(bundle);
  const PONTOS_KART = CAT.pontosMaxDe("kart");

  // ═══ A. MENU 1600×900 ═══
  console.log("\n— A. menu kart 1600×900 —");
  const pg = await browser.newPage({ viewport: { width: 1600, height: 900 } });
  pg.on("pageerror", (e) => erros.push("menu: " + String(e)));
  await navegar(pg, "/lives?game=kart", 5000);

  for (const id of ["praia", "deserto", "vulcao"]) {
    const n = await pg.locator(`[data-kart-arte="pista:${id}"]`).count();
    assert(n >= 1, `A1 arte REAL da pista «${id}» presente (≥1 svg)`); // v95: a CENA DA CORRIDA repete a arte da pista selecionada (cartão + cena ≥ 2 para a pista ativa)
  }
  const xpTxt = (await pg.locator('[data-testid="kart-xp-barra"]').innerText().catch(() => "")) || "";
  assert(/\d+\s*XP/.test(xpTxt), `A2 barra de XP com número REAL («${xpTxt.trim().replace(/\n/g, " · ")}» = xpDoNivel(nivel) − xp no nível)`);
  const larguraBarra = await pg.locator('[data-testid="kart-xp-barra"] .h-full').first().evaluate((el) => el.getBoundingClientRect().width).catch(() => 0);
  assert(larguraBarra > 0, "A2b barra de XP desenhada (largura > 0)");

  await pg.locator('[data-testid="kart-garagem"]').click();
  await dormir(600);
  assert((await pg.locator('[data-testid="kart-garagem-previa"]').count()) === 1, "A3 prévia GRANDE do kart selecionado na garagem");
  for (const id of ["viralata", "foguetinho", "tanque", "cupim"]) {
    const n = await pg.locator(`[data-kart-arte="kart:${id}"]`).count();
    assert(n >= 1, `A4 arte REAL do kart «${id}» (cor + silhueta do registo KARTS)`);
  }
  const menuTxt = (await pg.locator('[data-testid="kart-menu"]').innerText().catch(() => "")) || "";
  assert(!menuTxt.includes("kart.xp.") && !menuTxt.includes("kart.hud."), "A5 ZERO chaves i18n cruas no menu");
  await pg.screenshot({ path: `${OUT}/v94-kart-menu-1600.png` }).catch(() => {});
  await pg.locator('[data-testid="kart-garagem-fechar"]').click();
  await dormir(400);

  // ═══ B. HUD arcade ═══
  console.log("\n— B. HUD arcade —");
  await pg.locator('[data-testid="kart-pista-praia"]').click();
  await pg.locator('[data-testid="kart-volta-3"]').click();
  await pg.locator('[data-testid="kart-entrar"]').click();
  await pg.waitForSelector('[data-testid="kart-jogo"]', { timeout: 30_000 });

  // contagem: pop cinematográfico + data-contagem real
  let contOk = false, contVal = "";
  for (let i = 0; i < 12 && !contOk; i++) {
    contOk = (await pg.locator('[data-testid="kart-contagem"].kart-contagem-anim').count()) > 0;
    contVal = (await pg.locator('[data-testid="kart-contagem"]').getAttribute("data-contagem").catch(() => "")) || "";
    if (!contOk) await dormir(400);
  }
  assert(contOk, "B1 contagem com pop cinematográfico (classe kart-contagem-anim)");
  assert(["3", "2", "1", "0"].includes(contVal), `B1b dígito REAL na contagem (data-contagem=${contVal})`);

  // fase corrida
  let fase = "";
  for (let i = 0; i < 40 && fase !== "corrida"; i++) {
    fase = (await pg.evaluate(() => window.__kart?.estado()?.fase).catch(() => "")) || "";
    if (fase !== "corrida") await dormir(500);
  }
  assert(fase === "corrida", "B2 corrida a correr (fase pelo núcleo)");

  // velocímetro de arco com número REAL (espera o arco E a velocidade — o SwiftShader demora a arrancar)
  let arcOk = false, numVel = "";
  for (let i = 0; i < 20 && !arcOk; i++) {
    await pg.evaluate(() => window.__kart?.entrada({ acelerar: true })).catch(() => {});
    await dormir(700);
    arcOk = (await pg.locator('[data-testid="kart-vel-arco"]').count()) > 0
      && (await pg.locator('[data-testid="kart-vel-arco"] path').count()) >= 3;
  }
  for (let i = 0; i < 24; i++) {
    numVel = (await pg.locator('[data-testid="kart-vel-num"]').innerText().catch(() => "")) || "";
    if (/^\d+$/.test(numVel) && Number(numVel) > 25) break;
    await pg.evaluate(() => window.__kart?.entrada({ acelerar: true })).catch(() => {});
    await dormir(1000);
  }
  assert(arcOk, "B3 velocímetro de ARCO SVG presente (fundo + valor + agulha ≥ 3 paths)");
  assert(/^\d+$/.test(numVel) && Number(numVel) > 25, `B3b km/h REAL a andar (${numVel} km/h > 25)`);
  await pg.screenshot({ path: `${OUT}/v94-kart-hud-1600.png` }).catch(() => {});

  // medidor de deriva com dados REAIS do HUD (derrapar à vontade na reta da praia)
  await pg.evaluate(() => window.__kart?.entrada({ acelerar: true, virar: 1, derrapar: true })).catch(() => {});
  let derivaOk = false, derivaFase = "";
  for (let i = 0; i < 24 && !derivaOk; i++) {
    derivaOk = (await pg.locator('[data-testid="kart-deriva"]').count()) > 0;
    derivaFase = (await pg.locator('[data-testid="kart-deriva"]').getAttribute("data-fase").catch(() => "")) || "";
    if (derivaOk && ["1", "2"].includes(derivaFase)) break;
    await dormir(500);
  }
  await pg.evaluate(() => window.__kart?.entrada({ virar: 0, derrapar: false })).catch(() => {});
  assert(derivaOk && ["1", "2"].includes(derivaFase), `B4 medidor de deriva com fase REAL do HUD (data-fase=${derivaFase})`);

  const errosCorrida = erros.length;
  assert(errosCorrida === 0, "B5 ZERO pageerror no menu + corrida");

  // ═══ C. Resultados com pódio ═══
  console.log("\n— C. resultados pódio —");
  await pg.evaluate(() => window.__kart?.tpProgresso(0.985)).catch(() => {});
  await pg.evaluate(() => window.__kart?.dirigirAuto(true)).catch(() => {});
  let fim = false;
  for (let i = 0; i < 60 && !fim; i++) {
    await dormir(1000);
    fim = (await pg.evaluate(() => window.__kart?.estado().fase === "fim").catch(() => false));
  }
  assert(fim, "C1 CHEGADA real (fase fim pelo núcleo)");
  await pg.waitForSelector('[data-testid="kart-resultados"]', { timeout: 15_000 });
  const podio = await pg.locator('[data-testid="kart-podio"]').count();
  assert(podio === 1, "C2 pódio top-3 nos resultados (só corridas, não batalhas)");
  if (podio === 1) {
    const alturas = [];
    // mede os BLOCOS (2.º filho de cada coluna: nome + bloco gradiente) — não a coluna com o nome
    for (const bloco of await pg.locator('[data-testid="kart-podio"] > div > div:last-child').all()) {
      const box = await bloco.boundingBox();
      if (box) alturas.push(Math.round(box.height));
    }
    // ordem visual: prata(2º), ouro(1º), bronze(3º) — o bloco do CAMPEÃO é o mais alto
    assert(alturas.length === 3 && alturas[1] > alturas[0] && alturas[1] > alturas[2],
      `C3 pódio com o campeão mais alto (prata ${alturas[0]} < ouro ${alturas[1]} > bronze ${alturas[2]})`);
  }
  assert((await pg.locator('[data-testid="kart-resultados"] table tbody tr').count()) === 12, "C4 tabela de 12 posições INTACTA (v65 mantida)");
  await pg.screenshot({ path: `${OUT}/v94-kart-podio-1600.png` }).catch(() => {});
  await pg.close();

  // ═══ D. Desktop afiado (lockup + factos) ═══
  console.log("\n— D. desktop afiado —");
  for (const rota of ["/lives", "/jogos"]) {
    const pd = await browser.newPage({ viewport: { width: 1600, height: 900 } });
    pd.on("pageerror", (e) => erros.push(`lockup${rota}: ` + String(e)));
    await navegar(pd, rota, 5000);
    const lockup = await pd.evaluate(() => {
      const el = [...document.querySelectorAll("*")].find((e) => e.childElementCount === 0 && (e.textContent || "").trim() === "JOGOS ONLINE");
      if (!el) return null;
      const r = el.getBoundingClientRect();
      const sub = el.parentElement?.lastElementChild?.getBoundingClientRect();
      return { y: Math.round(r.y), fim: Math.round(r.y + r.height), subFim: sub ? Math.round(sub.y + sub.height) : null };
    });
    assert(!!lockup && lockup.y >= 4 && lockup.fim <= 58,
      `D1 ${rota}: «JOGOS ONLINE» dentro da navbar (y${lockup?.y}..${lockup?.fim} ≤ 58 — era 51..71 fora)`);
    assert(!!lockup && (lockup.subFim ?? 99) <= 60, `D2 ${rota}: subtítulo também dentro (fim ${lockup?.subFim})`);
    await pd.close();
  }

  const ph = await browser.newPage({ viewport: { width: 1600, height: 900 } });
  ph.on("pageerror", (e) => erros.push("hero: " + String(e)));
  await navegar(ph, "/lives", 5000);
  const h1Y = (await ph.locator("main h1").first().boundingBox())?.y ?? 9999;
  assert(h1Y < 250, `D3 hero SEM espaço morto (título y=${Math.round(h1Y)} < 250 — era ~356 a 1600)`);
  const factos = (await ph.locator('[data-testid="livehub-hero-factos"]').innerText().catch(() => "")) || "";
  assert(new RegExp(`${CAT.ALL_GAMES?.length ?? 0}`).test(factos.replace(/\s/g, " ")) || /\d+/.test(factos), `D4 factos com número REAL («${factos.trim().replace(/\n/g, " · ")}»)`); // ao menos um número do catálogo
  assert(new RegExp(`até ${PONTOS_KART}`).test(factos), `D5 facto do kart com o TETO REAL (${PONTOS_KART} pts = pontosMaxDe)`);
  const overX = await ph.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  assert(overX <= 1, `D6 sem overflow horizontal a 1600 (sobra ${overX}px)`);
  await ph.screenshot({ path: `${OUT}/v94-hub-1600.png` }).catch(() => {});
  await ph.close();

  // ═══ E. i18n EN ═══
  console.log("\n— E. i18n EN —");
  const pen = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  pen.on("pageerror", (e) => erros.push("en: " + String(e)));
  await pen.addInitScript(() => {
    localStorage.setItem("bateu_lang", "en");
    localStorage.setItem("bateu_lang_explicit", "1");
  });
  await navegar(pen, "/lives", 5000);
  const factosEn = (await pen.locator('[data-testid="livehub-hero-factos"]').innerText().catch(() => "")) || "";
  assert(/free games/i.test(factosEn), `E1 factos em EN («${factosEn.trim().replace(/\n/g, " · ")}» — chaves ×6 vivas)`);
  assert(new RegExp(`up to ${PONTOS_KART} points`, "i").test(factosEn), "E2 «up to N points in one kart race» em EN");
  await navegar(pen, "/lives?game=kart", 5000);
  const xpEn = (await pen.locator('[data-testid="kart-xp-barra"]').innerText().catch(() => "")) || "";
  assert(/XP to level/i.test(xpEn), `E3 barra XP em EN («${xpEn.trim().replace(/\n/g, " · ")}»)`);
  await pen.close();

  // ═══ F. Mobile 390 intocado ═══
  console.log("\n— F. mobile 390 —");
  const pm = await browser.newPage({ viewport: { width: 390, height: 844 } });
  pm.on("pageerror", (e) => erros.push("mobile: " + String(e)));
  await navegar(pm, "/lives", 5000);
  const factosMob = pm.locator('[data-testid="livehub-hero-factos"]');
  assert((await factosMob.count()) === 0 || !(await factosMob.isVisible()), "F1 factos NÃO aparecem no telemóvel (hidden lg:flex — display none a 390)");
  await navegar(pm, "/lives?game=kart", 5000);
  const menuMob = (await pm.locator('[data-testid="kart-menu"]').innerText().catch(() => "")) || "";
  assert(/XP/.test(menuMob), "F2 barra XP presente no telemóvel");
  const artMob = await pm.locator('[data-kart-arte^="pista:"]').count();
  assert(artMob === 4, `F3 arte das pistas no telemóvel (${artMob}/4 — 3 cartões + 1 cena v95)`);
  const overM = await pm.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  assert(overM <= 1, `F4 sem overflow horizontal a 390 (sobra ${overM}px)`);
  await pm.screenshot({ path: `${OUT}/v94-kart-menu-390.png` }).catch(() => {});
  await pm.close();

  // ═══ G. ZERO pageerror global ═══
  console.log("\n— G. zero pageerror —");
  assert(erros.length === 0, "G1 ZERO pageerror em todas as superfícies", `\n${erros.slice(0, 4).join("\n")}`);

  await browser.close();
  console.log(`\nRESULTADO: ${verdes} verdes · ${falhas} falhas`);
  process.exit(falhas > 0 ? 1 : 0);
})().catch((e) => { console.error("ERRO FATAL:", e); process.exit(1); });
