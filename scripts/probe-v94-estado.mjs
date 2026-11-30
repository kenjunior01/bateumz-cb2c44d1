// probe-v94-estado — capturas do estado ATUAL (pós-v93) para diagnóstico visual
// Desktop 1600 + 1280: home, hub, kart menu, kart corrida, resultados, torneios, jogos
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";

const EXE = process.env.PW_CHROME;
const BASE = "http://localhost:8099";
mkdirSync("shots-v94-diag", { recursive: true });

async function cap(nome, rota, largura = 1600, altura = 900, extra = "") {
  const browser = await chromium.launch({ executablePath: EXE, args: ["--no-sandbox"] });
  const ctx = await browser.newContext({ viewport: { width: largura, height: altura } });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => console.log(`[pageerror ${nome}]`, String(e).slice(0, 120)));
  await page.goto(`${BASE}${rota}${extra}`, { waitUntil: "domcontentloaded", timeout: 30000 });
  await page.waitForTimeout(4500);
  await page.screenshot({ path: `shots-v94-diag/${nome}.png`, fullPage: false });
  console.log(`[ok] ${nome}`);
  await browser.close();
}

async function capKart(nome, largura = 1600, altura = 900) {
  const browser = await chromium.launch({ executablePath: EXE, args: ["--no-sandbox"] });
  const ctx = await browser.newContext({ viewport: { width: largura, height: altura } });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => console.log(`[pageerror ${nome}]`, String(e).slice(0, 120)));
  await page.goto(`${BASE}/lives?game=kart`, { waitUntil: "domcontentloaded", timeout: 30000 });
  await page.waitForTimeout(4000);
  await page.screenshot({ path: `shots-v94-diag/${nome}.png`, fullPage: false });
  console.log(`[ok] ${nome}`);
  await browser.close();
}

await cap("diag-home-1600", "/");
await cap("diag-hub-1600", "/lives");
await cap("diag-hub-1280", "/lives", 1280);
await cap("diag-jogos-1600", "/jogos");
await capKart("diag-kart-menu-1600");
await capKart("diag-kart-menu-390", 390, 844);
console.log("[fim] diagnóstico completo");
