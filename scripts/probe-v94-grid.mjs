// probe-v94-grid — prova computada do grid do menu kart (bug de classe malformada?)
import { chromium } from "playwright";
const EXE = process.env.PW_CHROME;
const browser = await chromium.launch({ executablePath: EXE, args: ["--no-sandbox"] });
const ctx = await browser.newContext({ viewport: { width: 1600, height: 900 } });
const page = await ctx.newPage();
await page.goto("http://localhost:8099/lives?game=kart", { waitUntil: "domcontentloaded", timeout: 30000 });
await page.waitForTimeout(4000);
const info = await page.evaluate(() => {
  const menu = document.querySelector('[data-testid="kart-menu"]');
  const grid = menu?.querySelector(".lg\\:grid");
  if (!grid) return { achou: false };
  const cs = getComputedStyle(grid);
  return {
    achou: true,
    className: grid.className.slice(0, 140),
    display: cs.display,
    gridTemplateColumns: cs.gridTemplateColumns,
    nFilhos: grid.children.length,
    yPistas: document.querySelector('[data-testid="kart-pista-praia"]')?.getBoundingClientRect().y,
    yOnline: document.querySelector('[data-testid="kart-online-painel"]')?.getBoundingClientRect().y,
  };
});
// modal de resultados (classe w-in(92vw,480px) — existe no HTML? aplica largura?)
const resInfo = await page.evaluate(() => {
  const el = document.querySelector('[data-testid="kart-resultados"]');
  return { resultadosAberto: !!el };
});
console.log(JSON.stringify({ ...info, ...resInfo }, null, 2));
await browser.close();
