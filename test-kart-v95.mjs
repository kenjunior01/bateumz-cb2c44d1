// test-kart-v95 — «KART EM MOVIMENTO»: cinemática da corrida + HUD desktop
// O que a suíte PROVA (com o browser a ver, não com confiança no código):
//   A. MENU 1600×900 — CENA DA CORRIDA com dados REAIS: arte da pista
//      selecionada + arte do TEU kart por cima + nome do registo PISTAS +
//      voltas escolhidas + dificuldade; atualiza EM VIVO ao trocar de pista
//      (praia → deserto com nível REAL desbloqueado por XP semeado).
//   B. HUD + ROLETA — a roleta do item RODA no aviso REAL (itemNovo) e
//      ASSENTA no item REAL do core (estado().item ↔ ícone no slot);
//      minimapa 176 no ≥lg (data-lado) · velocímetro de arco maior.
//   C. RESULTADOS — CONFETE com gatilho REAL (posição ≤3) · payout CONTADO
//      que ASSENTA no valor EXATO do core (data-fim=1 ↔ payout.moedas) ·
//      selo de recorde REAL (payout.recode do core com recorde lento semeado)
//      · pódio v94 e tabela de 12 posições INTACTOS.
//   D. i18n — chaves v95 ×6 no dicionário (bundle) · EN vivo: «Your race»,
//      «NEW TRACK RECORD!», «coins».
//   E. RESPONSIVO EM VIVO — minimap 176 → 140 quando o viewport encolhe
//      para 390 a meio da mesma página (matchMedia vivo).
//   F. MOBILE 390 — cena presente, menu sem overflow, zero chaves cruas.
//   G. ZERO pageerror em todas as superfícies.
// Requisito: vite dev em :8099 (igual às suítes anteriores).
import { spawn } from "node:child_process";
import fs from "node:fs";
import { execFileSync } from "node:child_process";

const BASE = "http://localhost:8099";
const OUT = "shots-v95";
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

// mapa de ícones do slot (mesma tabela da UI — a prova é que o ASSENTADO
// é o item REAL do core, não um aleatório da roleta)
const ICONES = { cogumelo: "🍄", cogumelo3: "🍄×3", casca: "🟢", cascaAlvo: "🔴", oleo: "🛢️", missil: "🚀", raio: "⚡", escudo: "🛡️" };

(async () => {
  await levantarVite();
  const { chromium } = await import("playwright");
  const browser = await chromium.launch({ args: ["--no-sandbox", "--disable-dev-shm-usage"], executablePath: process.env.PW_CHROME || undefined });

  // CORE REAL em Node: nomes das pistas/karts + regra do nível (mesma fonte do jogo)
  const bundle = `${process.cwd()}/.v95-core-bundle.mjs`;
  execFileSync("npx", ["esbuild", `${process.cwd()}/src/game/kart/core.ts`, "--bundle", "--format=esm", "--platform=neutral", `--outfile=${bundle}`], { stdio: "pipe" });
  const CORE = await import(bundle);
  const NOME_PRAIA = CORE.PISTAS.find((p) => p.id === "praia").nome;
  const NOME_DESERTO = CORE.PISTAS.find((p) => p.id === "deserto").nome;
  // XP para nível 3 (deserto desbloqueado): total até entrar no nível 3 + margem
  const XP_NIVEL3 = CORE.xpTotalAteNivel(3) + 10;
  const SEED = JSON.stringify({ xp: XP_NIVEL3, recordes: { praia: 600 } });

  // ═══ A. MENU 1600×900 — cena da corrida ═══
  console.log("\n— A. cena da corrida 1600×900 —");
  const pg = await browser.newPage({ viewport: { width: 1600, height: 900 } });
  pg.on("pageerror", (e) => erros.push("menu: " + String(e)));
  await pg.addInitScript((s) => { localStorage.setItem("bateu_kart_save", s); }, SEED);
  await navegar(pg, "/lives?game=kart", 5000);

  const cena = pg.locator('[data-testid="kart-cena"]');
  assert((await cena.count()) === 1, "A1 cena da corrida presente no menu");
  const svgs = await cena.locator("svg").count();
  assert(svgs >= 2, `A2 cena com ARTE real (pista + kart — ${svgs} svgs ≥ 2)`);
  const nomeChip = (await pg.locator('[data-testid="kart-cena-pista"]').innerText().catch(() => "")) || "";
  assert(nomeChip === NOME_PRAIA, `A3 chip com o nome REAL do registo PISTAS («${nomeChip}» = «${NOME_PRAIA}»)`);

  // atualização EM VIVO: selecionar o DESERTO (nível 3 pelo XP semeado) → cena segue
  await pg.locator('[data-testid="kart-pista-deserto"]').click();
  await dormir(500);
  const nomeChip2 = (await pg.locator('[data-testid="kart-cena-pista"]').innerText().catch(() => "")) || "";
  assert(nomeChip2 === NOME_DESERTO, `A4 cena ATUALIZA em vivo («${nomeChip2}» = «${NOME_DESERTO}»)`);
  const arteDeserto = await cena.locator('[data-kart-arte="pista:deserto"]').count();
  assert(arteDeserto === 1, "A4b arte da cena segue a pista selecionada (svg deserto DENTRO da cena)");
  const cenaTxt = (await cena.innerText().catch(() => "")) || "";
  assert(!cenaTxt.includes("kart.cena.") && !cenaTxt.includes("kart.dif."), "A5 ZERO chaves i18n cruas na cena");
  await pg.screenshot({ path: `${OUT}/v95-kart-cena-1600.png` }).catch(() => {});

  // ═══ B. HUD + ROLETA ═══
  console.log("\n— B. roleta do item + HUD desktop —");
  await pg.locator('[data-testid="kart-pista-praia"]').click();
  await pg.locator('[data-testid="kart-volta-3"]').click();
  await pg.locator('[data-testid="kart-entrar"]').click();
  await pg.waitForSelector('[data-testid="kart-jogo"]', { timeout: 30_000 });

  // fase corrida
  let fase = "";
  for (let i = 0; i < 40 && fase !== "corrida"; i++) {
    fase = (await pg.evaluate(() => window.__kart?.estado()?.fase).catch(() => "")) || "";
    if (fase !== "corrida") await dormir(500);
  }
  assert(fase === "corrida", "B1 corrida a correr (fase pelo núcleo)");

  // minimapa DESKTOP 176 (o desenho usa mini.width — a prova é o atributo)
  const lado = (await pg.locator('[data-testid="kart-minimapa"]').getAttribute("data-lado").catch(() => "")) || "";
  assert(lado === "176", `B2 minimapa MAIOR no ≥lg (data-lado=${lado} = 176; telemóvel mantém 140)`);
  const larguraVel = await pg.locator('[data-testid="kart-vel-arco"]').evaluate((el) => Math.round(el.getBoundingClientRect().width)).catch(() => 0);
  assert(larguraVel >= 150, `B3 velocímetro maior no desktop (largura ${larguraVel}px ≥ 150)`);

  // ROLETA: gancho de recolha da casa (tpCaixaMaisPerto — padrão v65/v67/v69/v70):
  // teleporta junto a uma caixa viva → o pickup dispara o aviso REAL (itemNovo)
  // → a roleta RODA e ASSENTA no item REAL do core
  await pg.evaluate(() => window.__kart?.dirigirAuto(true)).catch(() => {});
  await pg.evaluate(() => window.__kart?.tpCaixaMaisPerto()).catch(() => {});
  let rodou = false, itemReal = null, iconAssentado = "";
  for (let i = 0; i < 300 && !rodou; i++) {
    const temRoleta = (await pg.locator('[data-testid="kart-item-roleta"]').count()) > 0;
    if (temRoleta) {
      rodou = true;
      await pg.screenshot({ path: `${OUT}/v95-kart-roleta-1600.png` }).catch(() => {});
      break;
    }
    await pg.evaluate(() => window.__kart?.dirigirAuto(true)).catch(() => {});
    await dormir(70);
  }
  assert(rodou, "B4 roleta do item RODOU no aviso real (itemNovo → kart-item-roleta data-rodando=1)");

  // assenta no item REAL (poll: roleta desaparece + ícone = ícone do item do core)
  let assentou = false;
  for (let i = 0; i < 40 && !assentou; i++) {
    itemReal = (await pg.evaluate(() => window.__kart?.estado()?.item ?? null).catch(() => null)) || null;
    const ainda = (await pg.locator('[data-testid="kart-item-roleta"]').count()) > 0;
    if (!ainda && itemReal) {
      iconAssentado = ((await pg.locator('[data-testid="kart-item"]').innerText().catch(() => "")) || "").trim();
      if (iconAssentado === (ICONES[itemReal] ?? "?")) assentou = true;
    }
    await dormir(250);
  }
  assert(assentou && !!itemReal, `B5 roleta ASSENTA no item REAL do core (estado().item=${itemReal} ↔ slot «${iconAssentado}»)`);

  await pg.screenshot({ path: `${OUT}/v95-kart-hud-1600.png` }).catch(() => {});
  const errosAteAqui = erros.length;
  assert(errosAteAqui === 0, "B6 ZERO pageerror no menu + corrida até aqui");

  // ═══ C. RESULTADOS cinematográficos ═══
  console.log("\n— C. resultados: confete + payout contado + recorde —");
  await pg.evaluate(() => window.__kart?.tpProgresso(0.985)).catch(() => {});
  await pg.evaluate(() => window.__kart?.dirigirAuto(true)).catch(() => {});
  let fim = false;
  for (let i = 0; i < 60 && !fim; i++) {
    await dormir(1000);
    fim = (await pg.evaluate(() => window.__kart?.estado().fase === "fim").catch(() => false));
  }
  assert(fim, "C1 CHEGADA real (fase fim pelo núcleo)");
  await pg.waitForSelector('[data-testid="kart-resultados"]', { timeout: 15_000 });

  const posicao = (await pg.evaluate(() => window.__kart?.estado()?.posicao ?? 99).catch(() => 99)) || 99;
  const confeteN = await pg.locator('[data-testid="kart-confete"] .kart-confete').count();
  assert(posicao <= 3 && confeteN >= 20, `C2 CONFETE com gatilho REAL (${confeteN} flocos — posição ${posicao}º ≤ 3)`);

  // payout CONTADO assenta no valor EXATO do core
  let payoutOk = false, payoutTxt = "", payoutReal = -1;
  for (let i = 0; i < 30 && !payoutOk; i++) {
    const fimAttr = (await pg.locator('[data-testid="kart-payout-num"]').getAttribute("data-fim").catch(() => "")) || "";
    if (fimAttr === "1") {
      payoutTxt = ((await pg.locator('[data-testid="kart-payout-num"]').innerText().catch(() => "")) || "").trim();
      payoutReal = (await pg.evaluate(() => window.__kart?.estado()?.payout?.moedas ?? -1).catch(() => -1)) ?? -1;
      // v96: o «+» vive DENTRO do span (contrato v65 do innerText /\+\d+/ — comentário do
      // ContagemPayout no BateuKart.tsx) — o alvo EXATO é «+N». A comparação antiga
      // String(payoutReal) sem o «+» falhava SEMPRE neste sandbox COM BASE LIMPA v95
      // (stash → 33/1 com a MESMA linha: «+400 = payout.moedas 400» — prova de baseline,
      // diferença de build do chromium no innerText de nós de texto contíguos, NÃO é
      // regressão da v96).
      if (payoutTxt === `+${payoutReal}`) payoutOk = true;
    }
    await dormir(300);
  }
  assert(payoutOk, `C3 payout CONTADO assenta no valor EXATO do core (${payoutTxt} = payout.moedas ${payoutReal})`);

  const recorde = (await pg.evaluate(() => window.__kart?.estado()?.payout?.recorde ?? false).catch(() => false)) || false;
  const seloN = await pg.locator('[data-testid="kart-recorde"]').count();
  assert(recorde === true && seloN === 1, `C4 selo de recorde REAL (payout.recode=${recorde} com recorde semeado 600s · selo ×${seloN})`);
  const seloTxt = (await pg.locator('[data-testid="kart-recorde"]').innerText().catch(() => "")) || "";
  assert(/NOVO RECORDE/i.test(seloTxt), `C5 selo em PT («${seloTxt.trim()}»)`);

  assert((await pg.locator('[data-testid="kart-podio"]').count()) === 1, "C6 pódio v94 INTACTO");
  assert((await pg.locator('[data-testid="kart-resultados"] table tbody tr').count()) === 12, "C7 tabela de 12 posições INTACTA (v65)");
  const larguraModal = await pg.locator('[data-testid="kart-resultados"] > div:not([data-testid])').first().evaluate((el) => Math.round(el.getBoundingClientRect().width)).catch(() => 0);
  assert(larguraModal >= 500, `C8 resultados mais largos no desktop (${larguraModal}px ≥ 500)`);
  await pg.screenshot({ path: `${OUT}/v95-kart-podio-1600.png` }).catch(() => {});

  // ═══ E. responsivo EM VIVO: encolher para 390 → minimapa 140 (mesma página) ═══
  console.log("\n— E. minimapa responsivo em vivo —");
  await pg.setViewportSize({ width: 390, height: 844 });
  let ladoM = "";
  for (let i = 0; i < 20 && ladoM !== "140"; i++) {
    ladoM = (await pg.locator('[data-testid="kart-minimapa"]').getAttribute("data-lado").catch(() => "")) || "";
    if (ladoM !== "140") await dormir(300);
  }
  assert(ladoM === "140", `E1 minimapa VOLTA a 140 quando o viewport encolhe (data-lado=${ladoM})`);
  await pg.setViewportSize({ width: 1600, height: 900 });
  let ladoD = "";
  for (let i = 0; i < 20 && ladoD !== "176"; i++) {
    ladoD = (await pg.locator('[data-testid="kart-minimapa"]').getAttribute("data-lado").catch(() => "")) || "";
    if (ladoD !== "176") await dormir(300);
  }
  assert(ladoD === "176", `E2 minimapa VOLTA a 176 no desktop (data-lado=${ladoD})`);
  await pg.close();

  // ═══ D. i18n ×6 + EN vivo (2.ª corrida com recorde batido em EN) ═══
  console.log("\n— D. i18n ×6 + EN vivo —");
  const linhas = fs.readFileSync("src/contexts/LanguageContext.tsx", "utf8");
  assert((linhas.match(/"kart.cena.titulo"/g) || []).length === 6, "D1 chave kart.cena.titulo ×6 dicionários (script idempotente)");
  assert((linhas.match(/"kart.resultado.recorde"/g) || []).length === 6, "D2 chave kart.resultado.recorde ×6 dicionários");

  const pen = await browser.newPage({ viewport: { width: 1600, height: 900 } });
  pen.on("pageerror", (e) => erros.push("en: " + String(e)));
  await pen.addInitScript((s) => {
    localStorage.setItem("bateu_kart_save", s);
    localStorage.setItem("bateu_lang", "en");
    localStorage.setItem("bateu_lang_explicit", "1");
  }, SEED);
  await navegar(pen, "/lives?game=kart", 5000);
  const cenaEn = (await pen.locator('[data-testid="kart-cena-titulo"]').innerText().catch(() => "")) || "";
  assert(/your race/i.test(cenaEn), `D3 cena em EN («${cenaEn.trim()}» = Your race)`);

  // corrida rápida EN: recorde 600 s batido → selo «NEW TRACK RECORD!»
  await pen.locator('[data-testid="kart-pista-praia"]').click();
  await pen.locator('[data-testid="kart-volta-3"]').click();
  await pen.locator('[data-testid="kart-entrar"]').click();
  await pen.waitForSelector('[data-testid="kart-jogo"]', { timeout: 30_000 });
  let faseEn = "";
  for (let i = 0; i < 40 && faseEn !== "corrida"; i++) {
    faseEn = (await pen.evaluate(() => window.__kart?.estado()?.fase).catch(() => "")) || "";
    if (faseEn !== "corrida") await dormir(500);
  }
  await pen.evaluate(() => window.__kart?.tpProgresso(0.985)).catch(() => {});
  await pen.evaluate(() => window.__kart?.dirigirAuto(true)).catch(() => {});
  let fimEn = false;
  for (let i = 0; i < 60 && !fimEn; i++) {
    await dormir(1000);
    fimEn = (await pen.evaluate(() => window.__kart?.estado().fase === "fim").catch(() => false));
  }
  assert(fimEn, "D4 chegada EN real");
  await pen.waitForSelector('[data-testid="kart-resultados"]', { timeout: 15_000 });
  let recordeEn = "";
  for (let i = 0; i < 20; i++) {
    recordeEn = (await pen.locator('[data-testid="kart-recorde"]').innerText().catch(() => "")) || "";
    if (recordeEn) break;
    await dormir(300);
  }
  assert(/NEW TRACK RECORD/i.test(recordeEn), `D4b selo de recorde em EN («${recordeEn.trim()}»)`);

  let payoutEnOk = false;
  for (let i = 0; i < 30 && !payoutEnOk; i++) {
    const fimAttr = (await pen.locator('[data-testid="kart-payout-num"]').getAttribute("data-fim").catch(() => "")) || "";
    if (fimAttr === "1") {
      const linha = (await pen.locator('[data-testid="kart-payout"]').innerText().catch(() => "")) || "";
      payoutEnOk = /coins/i.test(linha);
    }
    await dormir(300);
  }
  assert(payoutEnOk, "D5 payout em EN («coins» vivo — chaves ×6 vivas)");
  const confeteEn = await pen.locator('[data-testid="kart-confete"]').count();
  const posEn = (await pen.evaluate(() => window.__kart?.estado()?.posicao ?? 99).catch(() => 99)) || 99;
  assert(confeteEn === 1 && posEn <= 3, `D6 confete em EN igualmente real (posição ${posEn}º)`);
  await pen.screenshot({ path: `${OUT}/v95-kart-podio-en-1600.png` }).catch(() => {});
  await pen.close();

  // ═══ F. MOBILE 390 ═══
  console.log("\n— F. mobile 390 —");
  const pm = await browser.newPage({ viewport: { width: 390, height: 844 } });
  pm.on("pageerror", (e) => erros.push("mobile: " + String(e)));
  await navegar(pm, "/lives?game=kart", 5000);
  const cenaM = pm.locator('[data-testid="kart-cena"]');
  assert((await cenaM.count()) === 1 && (await cenaM.isVisible()), "F1 cena da corrida presente no telemóvel");
  const caixaM = await cenaM.boundingBox().catch(() => null);
  assert(!!caixaM && caixaM.width <= 372, `F2 cena sem transbordar a 390 (largura ${Math.round(caixaM?.width ?? 0)}px ≤ 372)`);
  const menuTxt = (await pm.locator('[data-testid="kart-menu"]').innerText().catch(() => "")) || "";
  assert(!menuTxt.includes("kart.cena.") && !menuTxt.includes("kart.xp."), "F3 ZERO chaves i18n cruas no menu móvel");
  const overM = await pm.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  assert(overM <= 1, `F4 sem overflow horizontal a 390 (sobra ${overM}px)`);
  await pm.screenshot({ path: `${OUT}/v95-kart-menu-390.png` }).catch(() => {});
  await pm.close();

  // ═══ G. ZERO pageerror global ═══
  console.log("\n— G. zero pageerror —");
  assert(erros.length === 0, "G1 ZERO pageerror em todas as superfícies", `\n${erros.slice(0, 4).join("\n")}`);

  await browser.close();
  console.log(`\nRESULTADO: ${verdes} verdes · ${falhas} falhas`);
  process.exit(falhas > 0 ? 1 : 0);
})().catch((e) => { console.error("ERRO FATAL:", e); process.exit(1); });
