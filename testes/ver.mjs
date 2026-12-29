// Fotos de conferência: node testes/ver.mjs pasta [largura] [passo...]   (URL_BASE padrão http://localhost:3400)
import { chromium } from "playwright-core";
const [pasta, larg = "1440", ...so] = process.argv.slice(2), W = +larg, movel = W < 700;
const b = await chromium.launch({ channel: "chrome", args: ["--use-angle=d3d11", "--enable-gpu"] });
const p = await b.newPage({ viewport: { width: W, height: movel ? 844 : 900 }, isMobile: movel, hasTouch: movel, deviceScaleFactor: 1 });
p.on("console", (m) => { if (m.type() === "error") console.log("console:", m.text()); }); p.on("pageerror", (e) => console.log("erro:", e.message));
await p.goto(process.env.URL_BASE ?? "http://localhost:3400"); await p.waitForSelector(".pronto"); await p.waitForTimeout(900);
const f = async (n) => { if (!so.length || so.some((s) => n.startsWith(s))) await p.screenshot({ path: `${pasta}/${W}-${n}.jpg`, type: "jpeg", quality: 80 }); };
const ir = async (sel, frac = 0) => { await p.evaluate(([s, k]) => { const e = document.querySelector(s), r = e.getBoundingClientRect(); window.scrollTo({ top: scrollY + r.top + (r.height - innerHeight) * k, behavior: "instant" }); }, [sel, frac]); await p.waitForTimeout(1300); };
await f("01-inicio");
const bt = p.locator("#inicio .segurar"); await bt.dispatchEvent("pointerdown", { pointerId: 1 }).catch(() => {}); 
const c = await bt.boundingBox(); await p.mouse.move(c.x + 30, c.y + 20); await p.mouse.down(); await p.waitForTimeout(600); await f("02-meio"); await p.waitForTimeout(900); await f("03-alto"); await p.mouse.up(); await p.waitForTimeout(900); await f("04-depois");
for (const [i, k] of [0, 0.35, 0.95].entries()) { await ir("#foco", k); await f(`05-foco${i}`); }
for (const [i, k] of [0.02, 0.3, 0.55, 0.97].entries()) { await ir("#carga", k); await f(`06-carga${i}`); }
await ir("#sabores"); await f("07-sabor0"); await p.locator(".sabor-lista button").nth(4).click(); await p.waitForTimeout(350); await f("07-sabor1"); await p.waitForTimeout(1500); await f("07-sabor2");
await ir("#madrugada", 0.35); await f("07-z-mad0"); await ir("#madrugada", 1); await f("07-z-mad1"); await ir("#ficha"); await p.locator(".papel li button").nth(1).click(); await p.waitForTimeout(400); await f("08-ficha"); await ir("#descanso", 0.5); await f("09-descanso"); await ir("#ultima"); await f("10-ultima");
console.log("rolagem lateral:", await p.evaluate(() => document.documentElement.scrollWidth - innerWidth));
await b.close();
