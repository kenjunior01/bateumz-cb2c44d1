// probe-v94-eyebrow — diagnóstico do corte do «JOGOS ONLINE» no topo do hub/jogos ≥lg
import { chromium } from "playwright";
const EXE = process.env.PW_CHROME;
const browser = await chromium.launch({ executablePath: EXE, args: ["--no-sandbox"] });

async function medir(rota, largura) {
  const ctx = await browser.newContext({ viewport: { width: largura, height: 900 } });
  const page = await ctx.newPage();
  await page.goto(`http://localhost:8099${rota}`, { waitUntil: "domcontentloaded", timeout: 30000 });
  await page.waitForTimeout(4000);
  const r = await page.evaluate(() => {
    const nav = document.querySelector("nav");
    const navRect = nav?.getBoundingClientRect();
    const achados = [];
    // todos os elementos com texto JOGOS ONLINE / Conquista
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const t = walker.currentNode.textContent || "";
      if (t.includes("JOGOS ONLINE") || t.includes("Conquista")) {
        const el = walker.currentNode.parentElement;
        const rect = el.getBoundingClientRect();
        const cs = getComputedStyle(el);
        achados.push({
          texto: t.trim().slice(0, 30),
          y: Math.round(rect.y),
          h: Math.round(rect.height),
          clip: rect.y < (navRect?.height ?? 0) && rect.y + rect.height > (navRect?.height ?? 0),
          dentroNav: !!el.closest("nav"),
          overflowPai: (() => { let p = el.parentElement; while (p) { const o = getComputedStyle(p).overflow; if (o !== "visible") return `${p.tagName}.${o}`; p = p.parentElement; } return "none"; })(),
          cor: cs.color,
        });
      }
    }
    // primeiro heading do hero do conteúdo (h1/h2 visível)
    const h = [...document.querySelectorAll("main h1, main h2, main [class*='font-display']")].slice(0, 4).map((e) => {
      const rect = e.getBoundingClientRect();
      return { tag: e.tagName, texto: (e.textContent || "").trim().slice(0, 40), y: Math.round(rect.y) };
    });
    return { navH: Math.round(navRect?.height ?? 0), achados, primeirosHero: h };
  });
  console.log(`\n== ${rota} @${largura} ==`);
  console.log(JSON.stringify(r, null, 1));
  await ctx.close();
}

await medir("/lives", 1600);
await medir("/jogos", 1600);
await browser.close();
