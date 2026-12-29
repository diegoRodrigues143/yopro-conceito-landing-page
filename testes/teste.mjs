// Teste de ponta a ponta. URL_BASE=http://localhost:3401 npm run teste
import { chromium } from "playwright-core";
const U = process.env.URL_BASE ?? "http://localhost:3401"; let falhas = 0;
const ok = (n, v, x = "") => { console.log(v ? "ok   " : "FALHA", n, v ? "" : x); if (!v) falhas++; };
const b = await chromium.launch({ channel: "chrome", args: ["--use-angle=d3d11", "--enable-gpu"] });
async function abrir(op) { const c = await b.newContext({ locale: "pt-BR", permissions: ["clipboard-read", "clipboard-write"], ...op }), p = await c.newPage(); p.erros = []; p.on("pageerror", (e) => p.erros.push(e.message)); p.on("console", (m) => { if (m.type() === "error") p.erros.push(m.text()); }); await p.goto(U); await p.waitForSelector(".pronto"); await p.waitForTimeout(700); return p; }
const ir = async (p, s, k = 0) => { await p.evaluate(([s, k]) => { const r = document.querySelector(s).getBoundingClientRect(); scrollTo({ top: scrollY + r.top + (r.height - innerHeight) * k, behavior: "instant" }); }, [s, k]); await p.waitForTimeout(700); };
const reps = (p) => p.locator("#reps").textContent();
{
  const p = await abrir({ viewport: { width: 1440, height: 900 } });
  const alt = () => p.locator("#inicio .peso").evaluate((e) => e.offsetHeight); const a0 = await alt(), c = await p.locator("#inicio .segurar").boundingBox();
  await p.mouse.move(c.x + 40, c.y + 20); await p.mouse.down(); await p.waitForFunction(() => document.querySelector("#reps").textContent === "1", null, { timeout: 6000 }).catch(() => {}); const a1 = await alt(); await p.mouse.up();
  ok("segurar levanta e conta 1 repetição", (await reps(p)) === "1"); ok("letras cresceram", a1 > a0 * 1.6, `${a0} -> ${a1}`);
  await p.waitForFunction(() => document.querySelector("#inicio .peso").textContent.trim() === "OUTRA", null, { timeout: 5000 }).catch(() => {}); ok("frase troca ao soltar", (await p.locator("#inicio .peso").textContent()) === "OUTRA");
  await p.evaluate(() => document.activeElement?.blur()); await p.keyboard.down("Space"); await p.waitForFunction(() => document.querySelector("#reps").textContent === "2", null, { timeout: 6000 }).catch(() => {}); await p.keyboard.up("Space"); ok("barra de espaço também levanta", (await reps(p)) === "2");
  await ir(p, "#foco", 0.95); ok("avisos somem", await p.evaluate(() => [...document.querySelectorAll(".avisos li")].every((l) => l.style.opacity === "0"))); ok("foco aparece", await p.evaluate(() => +document.querySelector("h2.foco").style.opacity > 0.95));
  await ir(p, "#carga", 0.55); await p.waitForTimeout(900); ok("carga chega a 15 g", (await p.locator("#gramas").textContent()) === "15", await p.locator("#gramas").textContent()); await ir(p, "#carga", 0.98); await p.waitForTimeout(900); ok("carga chega a 23 g", (await p.locator("#gramas").textContent()) === "23");
  await ir(p, "#sabores"); await p.waitForTimeout(1200); await p.locator(".sabor-lista button").nth(3).click(); ok("botão troca o sabor", (await p.locator("#sabor-nome").getAttribute("aria-label")).startsWith("Baunilha")); await p.waitForTimeout(1800);
  const g = await p.locator("[data-gira]").boundingBox(); await p.mouse.move(g.x + g.width / 2, g.y + 200); await p.mouse.down(); for (let i = 1; i <= 12; i++) { await p.mouse.move(g.x + g.width / 2 + i * 22, g.y + 200); await p.waitForTimeout(25); } await p.mouse.up(); await p.waitForTimeout(500); ok("arrastar troca o sabor", !(await p.locator("#sabor-nome").getAttribute("aria-label")).startsWith("Baunilha"));
  await ir(p, "#ficha"); await p.getByLabel("Terça").check({ force: true }); ok("ficha ganha o dia", (await p.locator("#papel section").count()) === 4); await p.getByLabel("Fôlego").check({ force: true }); ok("ficha troca o objetivo", (await p.locator("#papel").textContent()).includes("Tiro de 400 m"));
  await p.locator("#papel li button").first().click(); ok("marcar série", (await p.locator("#papel li button").first().getAttribute("aria-pressed")) === "true"); await p.click("#copiar"); ok("copiar ficha", (await p.evaluate(() => navigator.clipboard.readText())).includes("Terça"));
  for (const d of ["Segunda", "Terça", "Quarta", "Sexta"]) await p.getByLabel(d, { exact: true }).uncheck({ force: true }); ok("ficha vazia explica", (await p.locator("#papel .vazio").count()) === 1);
  await ir(p, "#descanso", .3); await p.getByLabel("45 s").check({ force: true }); await p.click("#iniciar"); await p.waitForTimeout(1400); ok("cronômetro desce", +(await p.locator("#tempo").textContent()) < 45);
  ok("fotos carregam", await p.evaluate(async () => { const r = await Promise.all([...document.images].map((i) => { i.loading = "eager"; return i.decode().then(() => 1, () => 0); })); return r.every(Boolean); })); ok("sem erros no console", !p.erros.length, p.erros.join(" | ")); 
}
for (const w of [320, 390, 768, 1920]) { const p = await abrir({ viewport: { width: w, height: 800 }, isMobile: w < 700, hasTouch: w < 700 }); ok(`sem rolagem lateral em ${w}`, (await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)) <= 0); await p.context().close(); }
{ const p = await abrir({ viewport: { width: 1280, height: 800 }, reducedMotion: "reduce" }); await ir(p, "#foco"); ok("movimento reduzido mostra o foco pronto", await p.evaluate(() => +document.querySelector("h2.foco").style.opacity > 0.95)); ok("movimento reduzido sem erros", !p.erros.length, p.erros.join()); }
await b.close(); console.log(falhas ? `${falhas} falha(s)` : "Tudo certo"); process.exit(falhas ? 1 : 0);
