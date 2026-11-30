// probe-v94-eyebrow2 — qual nav contém o lockup, rect exato
import { chromium } from "playwright";
const EXE = process.env.PW_CHROME;
const browser = await chromium.launch({ executablePath: EXE, args: ["--no-sandbox"] });
const ctx = await browser.newContext({ viewport: { width: 1600, height: 900 } });
const page = await ctx.newPage();
await page.goto("http://localhost:8099/lives", { waitUntil: "domcontentloaded", timeout: 30000 });
await page.waitForTimeout(4000);
const r = await page.evaluate(() => {
  const el = [...document.querySelectorAll("*")].find((e) => e.childElementCount === 0 && (e.textContent || "").trim() === "JOGOS ONLINE");
  const nav = el?.closest("nav");
  const col = el?.closest(".flex-col");
  const navRect = nav?.getBoundingClientRect();
  const colRect = col?.getBoundingClientRect();
  const orb = col?.querySelector("[class*='absolute']");
  const orbRect = orb?.getBoundingClientRect();
  // lista de todos os nav
  const navs = [...document.querySelectorAll("nav")].map((n) => {
    const rect = n.getBoundingClientRect();
    return { h: Math.round(rect.height), y: Math.round(rect.y), classe: n.className.slice(0, 60), fixa: getComputedStyle(n).position };
  });
  return {
    lockupY: Math.round(el?.getBoundingClientRect().y ?? -1),
    navDoLockup: navRect ? { y: Math.round(navRect.y), h: Math.round(navRect.height), pos: getComputedStyle(nav).position, classe: nav.className.slice(0, 80) } : null,
    coluna: colRect ? { y: Math.round(colRect.y), h: Math.round(colRect.height) } : null,
    orb: orbRect ? { y: Math.round(orbRect.y), h: Math.round(orbRect.height) } : null,
    todosNavs: navs,
  };
});
console.log(JSON.stringify(r, null, 1));
await browser.close();
