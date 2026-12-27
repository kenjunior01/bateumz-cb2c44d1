// test-kart-carros-v101 — karts redesenhados (arredondados + cel-shading): corrida monta, sem erros, capturas
// Requisito: vite dev em :8080.
import fs from "node:fs";

const BASE = process.env.BASE || "http://localhost:8080";
const OUT = process.env.OUT || "/tmp/kart-v101";
fs.mkdirSync(OUT, { recursive: true });
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));

async function captura(page, nome) {
  const cdp = await page.context().newCDPSession(page);
  const { data } = await cdp.send("Page.captureScreenshot", { format: "png" });
  fs.writeFileSync(`${OUT}/${nome}.png`, Buffer.from(data, "base64"));
}

async function corrida(browser, nome, viewport, extra = "") {
  const ctx = await browser.newContext({ viewport, hasTouch: viewport.width < 1024 });
  const page = await ctx.newPage();
  const erros = [];
  page.on("pageerror", (e) => erros.push(String(e)));
  await page.goto(`${BASE}/lives?game=kart${extra}`, { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForSelector('[data-testid="kart-entrar"]', { timeout: 60000 });
  await page.evaluate(() => document.querySelector('[data-testid="kart-entrar"]').click());
  const t0 = Date.now();
  let estado = null;
  while (Date.now() - t0 < 180000) {
    estado = await page.evaluate(() => window.__kart?.estado?.() ?? null).catch(() => null);
    if (estado) break;
    await dormir(2000);
  }
  await dormir(3500);
  await captura(page, `${nome}-grelha`);
  await page.keyboard.down("ArrowUp").catch(() => {});
  await dormir(6000);
  await captura(page, `${nome}-andar`);
  await page.keyboard.up("ArrowUp").catch(() => {});
  const gfx = await page.evaluate(() => window.__kart?.graficos?.() ?? null).catch(() => null);
  console.log(nome, "montou:", !!estado, "em", Math.round((Date.now() - t0) / 1000), "s", "gfx:", JSON.stringify(gfx), "erros:", erros.slice(0, 3));
  await ctx.close();
  return !!estado && erros.length === 0;
}

(async () => {
  const { chromium } = await import("playwright");
  const browser = await chromium.launch({ args: ["--no-sandbox", "--disable-dev-shm-usage", "--use-gl=swiftshader", "--enable-unsafe-swiftshader"] });
  const ok1 = await corrida(browser, "desktop-alta", { width: 1440, height: 900 });
  const ok2 = await corrida(browser, "mobile-leve", { width: 390, height: 844 }, "&kart-leve=1");
  await browser.close();
  console.log(ok1 && ok2 ? "RESULTADO: OK" : "RESULTADO: FALHA");
  process.exit(ok1 && ok2 ? 0 : 1);
})();
