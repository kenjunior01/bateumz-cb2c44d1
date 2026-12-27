// test-navegacao-v102 — navegação por dispositivo: barra inferior (telemóvel), rail (tablet), barra lateral (desktop)
// Requisito: vite dev em :8080. Grava vídeo das passagens desktop e telemóvel em $OUT/video.
import fs from "node:fs";

const BASE = process.env.BASE || "http://localhost:8080";
const OUT = process.env.OUT || "/tmp/nav-v102";
fs.mkdirSync(`${OUT}/video`, { recursive: true });
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));
let verdes = 0, falhas = 0;
const assert = (c, nome, extra = "") => { if (c) { verdes++; console.log("  ✓", nome); } else { falhas++; console.log("  ✗", nome, extra); } };

const CURSOR = () => {
  const c = document.createElement("div");
  c.id = "__cursor";
  Object.assign(c.style, { position: "fixed", width: "18px", height: "18px", borderRadius: "50%", background: "rgba(255,80,80,.85)", border: "2px solid #fff", zIndex: 2147483647, pointerEvents: "none", transform: "translate(-50%,-50%)", left: "-40px", top: "-40px", transition: "left .12s, top .12s" });
  const pronto = () => document.body.appendChild(c);
  if (document.body) pronto(); else document.addEventListener("DOMContentLoaded", pronto);
  window.addEventListener("mousemove", (e) => { c.style.left = e.clientX + "px"; c.style.top = e.clientY + "px"; }, true);
  window.addEventListener("touchstart", (e) => { const t = e.touches[0]; if (t) { c.style.left = t.clientX + "px"; c.style.top = t.clientY + "px"; } }, true);
  window.addEventListener("keydown", (e) => {
    if (e.key.length === 1) return;
    const l = document.createElement("div");
    l.textContent = e.key === "Escape" ? "Esc" : e.key;
    Object.assign(l.style, { position: "fixed", bottom: "24px", left: "50%", transform: "translateX(-50%)", background: "rgba(0,0,0,.8)", color: "#fff", padding: "6px 14px", borderRadius: "10px", font: "600 16px system-ui", zIndex: 2147483647, pointerEvents: "none" });
    document.body.appendChild(l);
    setTimeout(() => l.remove(), 1000);
  }, true);
};

async function clicar(page, sel) {
  const loc = page.locator(sel).first();
  await loc.scrollIntoViewIfNeeded().catch(() => {});
  const b = await loc.boundingBox();
  if (b) { await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 8 }); await dormir(250); }
  await loc.click();
}

const caixa = (page, sel) => page.locator(sel).first().evaluate((el) => { const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return { x: Math.round(r.x), w: Math.round(r.width), h: Math.round(r.height), visivel: cs.display !== "none" && cs.visibility !== "hidden" && r.width > 0 }; }).catch(() => null);
const overflow = (page) => page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);

(async () => {
  const { chromium } = await import("playwright");
  const browser = await chromium.launch({ args: ["--no-sandbox", "--disable-dev-shm-usage"] });
  const erros = [];

  // ═══ TELEMÓVEL 390 ═══
  console.log("\n— telemóvel 390×844 —");
  const cm = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, recordVideo: { dir: `${OUT}/video/mobile`, size: { width: 390, height: 844 } } });
  await cm.addInitScript(CURSOR);
  const pm = await cm.newPage();
  pm.on("pageerror", (e) => erros.push("mobile: " + e));
  await pm.goto(BASE + "/", { waitUntil: "domcontentloaded" });
  await dormir(4000);
  const tabs = await pm.locator(".mob-bottom-bar [data-testid^='mob-tab-']").count();
  assert(tabs === 5, `M1 barra inferior com 5 destinos (${tabs})`);
  assert(!(await caixa(pm, "[data-testid='nav-lateral']"))?.visivel, "M2 sem barra lateral no telemóvel");
  assert(!(await overflow(pm)), "M3 sem scroll horizontal na página inicial");
  await pm.screenshot({ path: `${OUT}/mobile-inicio.png` });
  await clicar(pm, "[data-testid='mob-tab-jogos']");
  await dormir(2500);
  assert(pm.url().endsWith("/jogos"), "M4 separador Jogos navega");
  await clicar(pm, "[data-testid='mob-tab-menu']");
  await dormir(1200);
  const drawerTxt = await pm.locator("body").innerText();
  assert(/Leilões ao vivo|Live auctions/.test(drawerTxt), "M5 Menu abre o catálogo a partir de uma área com nav própria (Jogos), com Leilões");
  assert(/E-sports/.test(drawerTxt) && /Suporte|Support/.test(drawerTxt), "M6 catálogo inclui E-sports e Suporte");
  assert(!/Criar sorteio|Create Raffle/.test(drawerTxt), "M7 convidado não vê «Criar sorteio»");
  await pm.screenshot({ path: `${OUT}/mobile-menu.png` });
  const menuTab = await caixa(pm, "[data-testid='mob-tab-menu']");
  assert(menuTab?.visivel, "M8 separador Menu continua visível com o catálogo aberto (fecha com o mesmo toque)");
  await pm.locator("button", { hasText: /Leilões ao vivo|Live auctions/ }).first().scrollIntoViewIfNeeded();
  await dormir(400);
  await clicar(pm, "button:has-text('Leilões ao vivo'), button:has-text('Live auctions')");
  await dormir(3000);
  assert(pm.url().includes("/leiloes"), `M9 «Leilões» leva a /leiloes (${pm.url()})`);
  assert(!(await overflow(pm)), "M10 sem scroll horizontal em /leiloes");
  await pm.screenshot({ path: `${OUT}/mobile-leiloes.png` });
  const videoMobile = await pm.video()?.path();
  await cm.close();

  // ═══ TABLET 820 ═══
  console.log("\n— tablet 820×1180 —");
  const ct = await browser.newContext({ viewport: { width: 820, height: 1180 }, hasTouch: true });
  const pt = await ct.newPage();
  pt.on("pageerror", (e) => erros.push("tablet: " + e));
  await pt.goto(BASE + "/marketplace", { waitUntil: "domcontentloaded" });
  await dormir(4000);
  const rail = await caixa(pt, "[data-testid='nav-lateral']");
  assert(rail?.visivel && rail.w === 76, `T1 rail de 76 px no tablet (${rail?.w})`);
  assert(!(await caixa(pt, ".mob-bottom-bar"))?.visivel, "T2 sem barra inferior no tablet");
  const pad = await pt.evaluate(() => getComputedStyle(document.getElementById("conteudo-principal").firstElementChild).paddingLeft);
  assert(pad === "76px", `T3 conteúdo afastado do rail (${pad})`);
  const cab = await pt.evaluate(() => { const n = [...document.querySelectorAll("nav, header")].find((e) => getComputedStyle(e).position === "fixed" && e.getBoundingClientRect().top === 0 && e.getBoundingClientRect().width > 0); return n ? Math.round(n.getBoundingClientRect().left) : -1; });
  assert(cab === 76, `T4 cabeçalho da área começa depois do rail (${cab})`);
  const ativo = await pt.locator("[data-testid='nav-rail-marketplace'][aria-current='page']").count();
  assert(ativo === 1, "T5 «Mercado» aceso no rail em /marketplace");
  await pt.screenshot({ path: `${OUT}/tablet-rail.png` });
  await pt.locator("[data-testid='nav-lateral-mais']").click();
  await dormir(700);
  const aberto = await caixa(pt, "[data-testid='nav-lateral']");
  assert(aberto?.w === 288, `T6 «Menu» abre o catálogo completo por cima (${aberto?.w})`);
  assert((await pt.locator("[data-testid^='nav-lateral-grupo-']").count()) >= 4, "T7 catálogo com os grupos Comprar/Ganhar/Jogar/Ajuda");
  await pt.screenshot({ path: `${OUT}/tablet-catalogo.png` });
  await pt.keyboard.press("Escape");
  await dormir(500);
  assert((await caixa(pt, "[data-testid='nav-lateral']"))?.w === 76, "T8 Esc fecha o catálogo");
  assert(!(await overflow(pt)), "T9 sem scroll horizontal no tablet");
  await ct.close();

  // ═══ PORTÁTIL 1024 ═══
  console.log("\n— portátil 1024×768 —");
  const cl = await browser.newContext({ viewport: { width: 1024, height: 768 } });
  const pl = await cl.newPage();
  pl.on("pageerror", (e) => erros.push("1024: " + e));
  await pl.goto(BASE + "/", { waitUntil: "domcontentloaded" });
  await dormir(4000);
  assert((await caixa(pl, "[data-testid='nav-lateral']"))?.w === 76, "L1 rail a 1024");
  const nav = await caixa(pl, ".navbar-shell");
  assert(nav?.x === 76, `L2 cabeçalho global ao lado do rail (${nav?.x})`);
  assert(!(await overflow(pl)), "L3 sem scroll horizontal a 1024");
  await pl.screenshot({ path: `${OUT}/portatil-1024.png` });
  await cl.close();

  // ═══ DESKTOP 1440 ═══
  console.log("\n— desktop 1440×900 —");
  const cd = await browser.newContext({ viewport: { width: 1440, height: 900 }, recordVideo: { dir: `${OUT}/video/desktop`, size: { width: 1440, height: 900 } } });
  await cd.addInitScript(CURSOR);
  const pd = await cd.newPage();
  pd.on("pageerror", (e) => erros.push("desktop: " + e));
  await pd.goto(BASE + "/", { waitUntil: "domcontentloaded" });
  await dormir(4500);
  const lat = await caixa(pd, "[data-testid='nav-lateral']");
  assert(lat?.w === 248, `D1 barra lateral persistente de 248 px (${lat?.w})`);
  assert((await caixa(pd, ".navbar-shell"))?.x === 248, "D2 cabeçalho começa depois da barra lateral");
  assert((await pd.locator(".navbar-principal").first().evaluate((e) => getComputedStyle(e).display)) === "none", "D3 links duplicados do cabeçalho escondidos (estão na lateral)");
  for (const g of ["comprar", "ganhar", "jogar", "ajuda"]) assert((await pd.locator(`[data-testid='nav-lateral-grupo-${g}']`).count()) === 1, `D4 grupo ${g} visível`);
  assert((await pd.locator("[data-testid='nav-lateral-sessao']").count()) === 1, "D5 convidado vê Entrar/Criar conta na lateral");
  await pd.screenshot({ path: `${OUT}/desktop-inicio.png` });
  await clicar(pd, "[data-testid='nav-lateral-leiloes']");
  await dormir(3000);
  assert(pd.url().endsWith("/leiloes"), "D6 Leilões abre /leiloes");
  assert((await caixa(pd, "[data-testid='nav-lateral']"))?.visivel, "D7 lateral continua presente em /leiloes (antes não havia navegação)");
  await clicar(pd, "[data-testid='nav-lateral-esports']");
  await dormir(3000);
  assert(pd.url().endsWith("/esports"), "D8 E-sports abre /esports");
  const cabE = await pd.evaluate(() => { const n = [...document.querySelectorAll("nav, header")].find((e) => getComputedStyle(e).position === "fixed" && e.getBoundingClientRect().top === 0 && e.getBoundingClientRect().width > 0); return n ? Math.round(n.getBoundingClientRect().left) : -1; });
  assert(cabE === 248, `D9 cabeçalho da área E-sports ao lado da lateral (${cabE})`);
  assert((await pd.locator("[data-testid='nav-lateral-esports'][aria-current='page']").count()) === 1, "D10 E-sports aceso na lateral");
  await pd.screenshot({ path: `${OUT}/desktop-esports.png` });
  await clicar(pd, "[data-testid='nav-lateral-alternar']");
  await dormir(700);
  assert((await caixa(pd, "[data-testid='nav-lateral']"))?.w === 76, "D11 recolhe para rail");
  await pd.reload({ waitUntil: "domcontentloaded" });
  await dormir(4000);
  assert((await caixa(pd, "[data-testid='nav-lateral']"))?.w === 76, "D12 escolha recolhida guardada após recarregar");
  await clicar(pd, "[data-testid='nav-lateral-alternar']");
  await dormir(700);
  assert((await caixa(pd, "[data-testid='nav-lateral']"))?.w === 248, "D13 volta a expandir");
  assert(!(await overflow(pd)), "D14 sem scroll horizontal no desktop");
  await pd.goto(BASE + "/login", { waitUntil: "domcontentloaded" });
  await dormir(3000);
  assert((await pd.locator("[data-testid='nav-lateral']").count()) === 0, "D15 sem lateral no login (navegação própria)");
  const pad0 = await pd.evaluate(() => getComputedStyle(document.getElementById("conteudo-principal").firstElementChild).paddingLeft);
  assert(pad0 === "0px", `D16 conteúdo sem recuo quando não há lateral (${pad0})`);
  const videoDesktop = await pd.video()?.path();
  await cd.close();
  await browser.close();

  assert(erros.length === 0, "Z1 zero erros de página", JSON.stringify(erros.slice(0, 3)));
  if (videoMobile) fs.copyFileSync(videoMobile, `${OUT}/navegacao-telemovel.webm`);
  if (videoDesktop) fs.copyFileSync(videoDesktop, `${OUT}/navegacao-desktop.webm`);
  console.log(`\nRESULTADO: ${verdes} verdes / ${falhas} falhas`);
  process.exit(falhas === 0 ? 0 : 1);
})();
