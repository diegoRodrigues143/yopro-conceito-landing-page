import "@fontsource-variable/anybody/standard.css";
import "@fontsource-variable/albert-sans/index.css";
import "@fontsource-variable/jost/index.css";
import "./estilo.css";
import Lenis from "lenis";
import { SABORES, AVISOS, TREINOS, DIAS, HORAS } from "./dados";
import { Peso } from "./peso";
import * as palco from "./palco";

const $ = <E extends HTMLElement>(s: string, r: ParentNode = document) => r.querySelector<E>(s)!;
const $$ = <E extends HTMLElement>(s: string, r: ParentNode = document) => [...r.querySelectorAll<E>(s)];
const lim = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const suave = (t: number) => { t = lim(t); return t * t * (3 - 2 * t); };
const calmoQ = matchMedia("(prefers-reduced-motion: reduce)");
let calmo = calmoQ.matches; calmoQ.addEventListener("change", () => location.reload());
document.documentElement.classList.toggle("calmo", calmo);

// ---------- placar ----------
let reps = 0;
function contar() {
  reps++; $("#reps").textContent = String(reps); $("#reps-nome").textContent = reps === 1 ? "repetição" : "repetições";
  if (!calmo) $(".placar").animate([{ transform: "scale(1.25)" }, { transform: "none" }], { duration: 320, easing: "cubic-bezier(.2,.9,.3,1)" });
}

// ---------- levantar: segurar o botão estica as letras, que empurram a embalagem ----------
class Levanta {
  peso: Peso; caixa: HTMLElement; bt: HTMLButtonElement; f = 0; v = 0; preso = false; pronto = false; trocar = false;
  constructor(public sec: HTMLElement, public rep: number) {
    this.peso = new Peso($(".peso", sec)); this.caixa = $(".caixa", sec); this.bt = $(".segurar", sec);
    const prender = (e: Event) => { e.preventDefault(); this.preso = true; this.bt.classList.add("ativo"); };
    this.bt.addEventListener("pointerdown", (e) => { this.bt.setPointerCapture(e.pointerId); prender(e); });
    for (const ev of ["pointerup", "pointercancel", "blur"]) this.bt.addEventListener(ev, () => this.soltar());
    this.bt.addEventListener("contextmenu", (e) => e.preventDefault());
    this.bt.addEventListener("keydown", (e) => { if (e.code === "Space" || e.code === "Enter") prender(e); });
    this.bt.addEventListener("keyup", () => this.soltar());
    // toque de leitor de tela gera clique sem ponteiro: faz a repetição sozinho
    this.bt.addEventListener("click", (e) => { if (e.detail === 0 && !this.preso) this.sozinho(); });
  }
  soltar() { this.preso = false; this.bt.classList.remove("ativo"); }
  sozinho() { this.preso = true; this.bt.classList.add("ativo"); setTimeout(() => this.soltar(), 1500); }
  get visivel() { const r = this.sec.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; }
  montar() { this.peso.montar(); this.desenhar(); }
  quadro(dt: number) {
    if (!this.visivel) return;
    // sobe devagar no meio (o ponto difícil) e cai com peso
    if (this.preso && !this.trocar) this.v += ((1.02 - this.f) * 22 + 3.2 - this.v * 6.5) * dt * (this.f > 0.5 && this.f < 0.8 ? 0.6 : 1);
    else this.v += (-this.f * 95 - this.v * 11) * dt;
    this.f += this.v * dt;
    if (this.f > 1) { this.f = 1; this.v = Math.min(0, this.v); }
    if (calmo) this.f = this.preso ? 1 : 0;
    const esforco = this.preso ? lim((this.f - 0.25) * 1.6) * (this.f < 0.99 ? 1 : 0.35) : 0;
    palco.estado.tremor += ((calmo ? 0 : esforco) - palco.estado.tremor) * lim(dt * 10);
    this.bt.style.setProperty("--f", lim(this.f).toFixed(3));
    if (this.f > 0.985 && !this.pronto) {
      this.pronto = true; contar();
      const q = this.caixa.getBoundingClientRect();
      if (!calmo) palco.magnesio(q.left + q.width / 2, q.bottom, Math.min(innerWidth * 0.42, 620));
      navigator.vibrate?.(30);
    }
    if (this.pronto && !this.preso) this.trocar = true;
    if (this.trocar && this.f < 0.04) {
      this.trocar = this.pronto = false; this.peso.i++;
      if (this.rep && this.peso.i >= this.peso.frases.length) this.peso.i = this.peso.frases.length - 1;
      this.peso.montar();
      $("span", this.bt).textContent = this.rep ? "De novo?" : ["Segure para levantar", "Mais uma", "Só mais uma", "A última, juro"][reps % 4];
    }
    this.desenhar();
  }
  desenhar() {
    const H = this.sec.clientHeight, m = innerWidth < 700;
    const alto = Math.max(m ? H * 0.17 : H * 0.15, H * ((m ? 0.19 : 0.17) + this.f * (m ? 0.17 : 0.2)));
    this.peso.altar(alto);
    this.sec.style.setProperty("--peso", alto + "px");
  }
}
const levantas = [new Levanta($("#inicio"), 0), new Levanta($("#ultima"), 1)];
let espaco = false;
addEventListener("keydown", (e) => {
  const alvo = e.target as HTMLElement;
  if (e.code !== "Space" || alvo.closest("button,a,input,summary")) return;
  const l = levantas.find((x) => { const r = x.sec.getBoundingClientRect(); return Math.abs(r.top) < innerHeight * 0.4; });
  if (l) { e.preventDefault(); espaco = true; l.preso = true; l.bt.classList.add("ativo"); }
});
addEventListener("keyup", (e) => { if (e.code === "Space" && espaco) { espaco = false; levantas.forEach((l) => l.soltar()); } });
addEventListener("blur", () => levantas.forEach((l) => l.soltar()));

// ---------- foco: cada aviso é silenciado pela rolagem ----------
const lista = $(".avisos");
const avisos = AVISOS.map(([de, txt, x, y], i) => {
  const li = document.createElement("li"); li.innerHTML = `<b></b><span></span>`;
  li.children[0].textContent = de; li.children[1].textContent = txt;
  li.style.left = (innerWidth < 700 ? 50 + (x - 50) * 0.55 : x) + "%"; li.style.top = y + "%"; li.style.setProperty("--g", `${((i * 37) % 9) - 4}deg`); lista.append(li); return li;
});
const secFoco = $("#foco"), pal = $(".barulho"), pfoco = $("h2.foco"), ptxt = $(".foco-texto");
const prog = (s: HTMLElement) => { const r = s.getBoundingClientRect(); return lim(-r.top / Math.max(1, r.height - innerHeight), -0.2, 1.2); };
function foco(t: number) {
  const p = calmo ? 1 : prog(secFoco);
  avisos.forEach((li, i) => {
    const ini = 0.04 + i * 0.062, k = calmo ? 0 : lim((p - ini) / 0.05);
    const treme = (1 - p) * 5, a = i * 1.7;
    li.style.transform = `translate(-50%,-50%) translate(${Math.sin(t * 7 + a) * treme}px,${Math.cos(t * 9 + a) * treme}px) rotate(calc(var(--g) * ${1 - k})) scale(${1 - k * 0.1},${Math.max(0.02, 1 - k)})`;
    li.style.opacity = String(k >= 1 ? 0 : 1);
  });
  const some = lim((p - 0.2) / 0.42), vem = suave((p - 0.6) / 0.22);
  pal.style.opacity = String((1 - some) * 0.95); pal.style.filter = some > 0.01 ? `blur(${some * 26}px)` : "none";
  pfoco.style.opacity = String(vem); pfoco.style.filter = vem < 0.99 ? `blur(${(1 - vem) * 30}px)` : "none";
  pfoco.style.letterSpacing = `${(1 - vem) * 0.3}em`; ptxt.style.opacity = String(suave((p - 0.78) / 0.1));
}

// ---------- madrugada: a foto abre como um olho que acorda ----------
const secMad = $("#madrugada"), olho = $(".olho");
function madrugada() {
  const r = secMad.getBoundingClientRect(); if (r.top > innerHeight || r.bottom < 0) return;
  const k = calmo ? 1 : suave((innerHeight * 0.75 - r.top) / (innerHeight * 1.15)), f = (1 - k) * 49, l = (1 - k) * 16;
  olho.style.clipPath = `inset(${f}% ${l}% ${f}% ${l}% round ${(1 - k) * 60}px)`;
  olho.style.setProperty("--z", String(1.25 - k * 0.25)); secMad.classList.toggle("aberta", k > 0.86);
}

// ---------- carga ----------
const secCarga = $("#carga"), passos = $$(".carga-textos > div"), nGramas = $("#gramas");
let cargaVista = 0;
function carga(dt: number) {
  const p = prog(secCarga);
  const alvo = p < 0.06 ? 0 : p < 0.48 ? lim((p - 0.06) / 0.4) * 3 : p < 0.66 ? 3 : 3 + lim((p - 0.66) / 0.22) * 2;
  // trava em anilhas inteiras: o valor persegue o degrau mais próximo
  const degrau = Math.floor(alvo + 0.6); cargaVista += (degrau - cargaVista) * (1 - Math.exp(-dt * (calmo ? 60 : 6.5)));
  palco.estado.carga = cargaVista;
  const n = Math.round(cargaVista + 0.15), g = [0, 5, 10, 15, 20, 23][Math.min(5, n)];
  if (nGramas.textContent !== String(g)) {
    nGramas.textContent = String(g);
    if (!calmo) nGramas.parentElement!.animate([{ transform: "translate(-50%,-50%) translateY(16px)" }, { transform: "translate(-50%,-50%)" }], { duration: 380, easing: "cubic-bezier(.2,1.6,.4,1)" });
  }
  // no dia pesado a embalagem gira e volta com o rótulo de 23 g
  const quer = p > 0.7 && p < 1.03 ? 7 : sab;
  if (quer !== vestido && alvoGiro === null) {
    const vf = palco.frenteVisivel(); vestido = quer; palco.vestir(SABORES[quer], vf ? "verso" : "frente");
    const s = SABORES[quer]; setTimeout(() => { if (vestido === quer) palco.vestir(s, "ambos"); }, calmo ? 0 : 480); alvoGiro = palco.estado.giroExtra + Math.PI * 2;
  }
  for (const d of passos) d.classList.toggle("ativo", p >= +d.dataset.de! - (d === passos[0] ? 1 : 0) && p < +d.dataset.ate!);
}

// ---------- sabores: a troca acontece na face escondida da embalagem ----------
const secSab = $("#sabores"), nomeEl = $("#sabor-nome"), infoEl = $("#sabor-info"), listaEl = $("#sabor-lista"), giraEl = $("[data-gira]");
let sab = 0, vestido = 0, alvoGiro: number | null = null, velGiro = 0, arrasta = false, ultX = 0, ladoAnt = true;
listaEl.innerHTML = "";
const botoes = SABORES.map((s, i) => {
  const b = document.createElement("button"); b.type = "button"; b.style.setProperty("--cor", s.cor);
  b.innerHTML = `<i></i><span></span><em>${s.g} g</em>`; b.children[1].textContent = s.nome;
  b.addEventListener("click", () => irPara(i)); listaEl.append(b); return b;
});
function mostrar(i: number, animar = true) {
  sab = vestido = (i + SABORES.length) % SABORES.length; const s = SABORES[sab];
  secSab.dataset.fundo = s.cor; document.documentElement.style.setProperty("--sabor", s.cor);
  nomeEl.innerHTML = ""; nomeEl.setAttribute("aria-label", `${s.nome}, ${s.g} gramas`);
  s.linhas.forEach((l, k) => { const e = document.createElement("span"); e.textContent = l; e.setAttribute("aria-hidden", "true"); nomeEl.append(e); if (animar && !calmo) e.animate([{ fontVariationSettings: '"wght" 900, "wdth" 50', transform: `translateX(${k ? 30 : -30}%)`, opacity: 0 }, { fontVariationSettings: '"wght" 900, "wdth" 100', transform: "none", opacity: 1 }], { duration: 620, easing: "cubic-bezier(.16,1,.3,1)" }); });
  const m = Math.max(...s.linhas.map((l) => l.length)); nomeEl.style.setProperty("--n", String(Math.max(m, 9)));
  infoEl.textContent = `Bebida láctea UHT de 250 ml, com ${s.g} g de proteína. Zero lactose.`;
  botoes.forEach((b, k) => b.setAttribute("aria-pressed", String(k === sab)));
}
function irPara(i: number) {
  if (i === sab) return;
  const vf = palco.frenteVisivel();
  palco.vestir(SABORES[i], vf ? "verso" : "frente"); mostrar(i);
  alvoGiro = (alvoGiro ?? palco.estado.giroExtra) + Math.PI * (calmo ? 1 : 3); velGiro = 0; ladoAnt = vf;
}
giraEl.addEventListener("pointerdown", (e) => { arrasta = true; alvoGiro = null; ultX = e.clientX; velGiro = 0; ladoAnt = palco.frenteVisivel(); giraEl.setPointerCapture(e.pointerId); $(".dica-girar").classList.add("some"); });
giraEl.addEventListener("pointermove", (e) => { if (!arrasta) return; const d = (e.clientX - ultX) * 0.011; ultX = e.clientX; palco.estado.giroExtra += d; velGiro = velGiro * 0.6 + d * 60 * 0.4; });
for (const ev of ["pointerup", "pointercancel"]) giraEl.addEventListener(ev, () => (arrasta = false));
let saida = true;
function girar(dt: number) {
  const e = palco.estado;
  if (alvoGiro !== null) {
    e.giroExtra += (alvoGiro - e.giroExtra) * (1 - Math.exp(-dt * (calmo ? 60 : 4.6)));
    if (Math.abs(alvoGiro - e.giroExtra) < 0.002) { e.giroExtra = alvoGiro; alvoGiro = null; palco.vestir(SABORES[vestido], "ambos"); }
  } else if (!arrasta && !saida) {
    e.giroExtra += velGiro * dt; velGiro *= Math.exp(-dt * 1.5);
    if (Math.abs(velGiro) < 2.4) { // assenta na face mais próxima
      const face = Math.round((palco.giroAtual()) / Math.PI) * Math.PI - (palco.giroAtual() - e.giroExtra);
      e.giroExtra += (face - e.giroExtra) * (1 - Math.exp(-dt * 5)); velGiro *= 0.9;
    }
  }
  // arrastando: cada vez que a face vira, a de trás recebe o próximo sabor
  const r = secSab.getBoundingClientRect(); saida = r.bottom < innerHeight * 0.3 || r.top > innerHeight * 0.7;
  if (alvoGiro === null && !saida) {
    const f = palco.frenteVisivel();
    if (f !== ladoAnt) { ladoAnt = f; if (arrasta || Math.abs(velGiro) > 1) { const s = velGiro < 0 ? -1 : 1; mostrar(sab + s); palco.vestir(SABORES[sab], f ? "frente" : "verso"); } }
  }
}

// ---------- ficha ----------
const esc = { foco: "Força", dias: new Set([0, 2, 4]), hora: 2 };
const feitos = new Set<string>();
function opcoes(id: string, itens: string[], tipo: "radio" | "checkbox", marcado: (i: number) => boolean, mudar: (i: number) => void, curto = false) {
  const d = $(id);
  itens.forEach((t, i) => {
    const l = document.createElement("label"), n = document.createElement("input"), s = document.createElement("span");
    n.type = tipo; n.name = id.slice(1); n.checked = marcado(i); n.setAttribute("aria-label", t); s.textContent = curto ? t.slice(0, 3) : t;
    n.addEventListener("change", () => mudar(i)); l.append(n, s); d.append(l);
  });
}
function semana() {
  const ts = TREINOS[esc.foco]; let k = 0;
  return DIAS.flatMap((d, i) => (esc.dias.has(i) ? [{ d, ...ts[k++ % ts.length] }] : []));
}
function ficha(animar = true) {
  const s = semana(), p = $("#papel");
  p.innerHTML = `<header><h3>Ficha de treino</h3><p><span>Objetivo</span> ${esc.foco}</p><p><span>Horário</span> ${HORAS[esc.hora]}</p><p><span>Frequência</span> ${s.length}× por semana</p></header>` +
    (s.length ? s.map((t, j) => `<section style="--j:${j}"><h4>${t.d}<small>${t.nome}</small></h4><ul>${t.ex.map(([a, b]) => { const id = `${t.d}-${a}`; return `<li><button type="button" data-id="${id}" aria-pressed="${feitos.has(id)}"><i><svg viewBox="0 0 24 24"><path d="M4 13l5 6L21 3"/></svg></i>${a}</button><span>${b}</span></li>`; }).join("")}</ul></section>`).join("")
      : `<p class="vazio">Escolha pelo menos um dia. Descansar sete é férias.</p>`) +
    `<footer>YoPRO na mochila: ${s.length || "nenhum"}${s.length ? (s.length > 1 ? " por semana" : " na semana") : ""}<small>Exemplo ilustrativo. Procure um profissional de educação física.</small></footer>`;
  p.classList.toggle("imprime", animar && !calmo); void p.offsetWidth;
  if (animar && !calmo) p.animate([{ transform: "rotate(-1.2deg) translateY(-26px)" }, { transform: "rotate(-1.2deg)" }], { duration: 480, easing: "steps(7)" });
}
$("#papel").addEventListener("click", (e) => {
  const b = (e.target as HTMLElement).closest("button"); if (!b) return;
  const id = b.dataset.id!, on = !feitos.has(id); if (on) { feitos.add(id); contar(); } else feitos.delete(id); b.setAttribute("aria-pressed", String(on));
});
opcoes("#op-foco", Object.keys(TREINOS), "radio", (i) => i === 0, (i) => { esc.foco = Object.keys(TREINOS)[i]; ficha(); });
opcoes("#op-dias", DIAS, "checkbox", (i) => esc.dias.has(i), (i) => { if (esc.dias.has(i)) esc.dias.delete(i); else esc.dias.add(i); ficha(); }, true);
opcoes("#op-hora", HORAS, "radio", (i) => i === 2, (i) => { esc.hora = i; ficha(); });
$("#copiar").addEventListener("click", async (e) => {
  const b = e.currentTarget as HTMLButtonElement;
  const txt = `Ficha de treino: ${esc.foco} (${HORAS[esc.hora].toLowerCase()})\n\n` + semana().map((t) => `${t.d}: ${t.nome}\n${t.ex.map(([a, q]) => `- ${a}, ${q}`).join("\n")}`).join("\n\n");
  try { await navigator.clipboard.writeText(txt); b.textContent = "Ficha copiada"; } catch { b.textContent = "Não deu para copiar"; }
  setTimeout(() => (b.textContent = "Copiar ficha"), 2200);
});

// ---------- descanso: o número perde largura enquanto o tempo acaba ----------
let total = 60, fim = 0, rel = 0; const tempoEl = $("#tempo"), bIni = $("#iniciar");
opcoes("#op-tempo", ["45 s", "60 s", "90 s"], "radio", (i) => i === 1, (i) => { total = [45, 60, 90][i]; parar(); });
function pintar(s: number) { tempoEl.textContent = String(Math.ceil(s)); tempoEl.style.fontVariationSettings = `"wght" 900, "wdth" ${(50 + 100 * lim(s / total)).toFixed(1)}`; }
function parar() { fim = 0; clearInterval(rel); pintar(total); bIni.textContent = "Começar descanso"; }
bIni.addEventListener("click", () => {
  if (fim) return parar();
  fim = performance.now() + total * 1000; bIni.textContent = "Parar";
  rel = window.setInterval(() => { const s = (fim - performance.now()) / 1000; if (s <= 0) { fim = 0; clearInterval(rel); tempoEl.style.fontVariationSettings = '"wght" 900, "wdth" 70'; tempoEl.textContent = "Bora"; bIni.textContent = "Descansar de novo"; navigator.vibrate?.([80, 60, 80]); } else pintar(s); }, 60);
});

// ---------- cor de fundo por seção ----------
const secoes = $$("[data-fundo]"); let fundoAnt = "";
function fundo() {
  const s = secoes.findLast((x) => x.getBoundingClientRect().top < innerHeight * 0.55) ?? secoes[0];
  $(".topo").classList.toggle("coberto", ["ficha", "descanso"].includes(s.id));
  const k = s.dataset.fundo! + s.dataset.tinta; if (k === fundoAnt) return; fundoAnt = k;
  document.body.style.setProperty("--fundo", s.dataset.fundo!); document.body.style.setProperty("--tinta", s.dataset.tinta!);
}

// ---------- partida ----------
if (!calmo) addEventListener("pointermove", (e) => { if (e.pointerType === "mouse") { mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5; } });
let mx = 0, my = 0, ant = performance.now();
const lenis = calmo ? null : new Lenis({ lerp: 0.12, anchors: true });
let largAnt = innerWidth;
function medir() { palco.medir(); if (innerWidth !== largAnt) { largAnt = innerWidth; levantas.forEach((l) => l.montar()); } else levantas.forEach((l) => l.desenhar()); }
function quadro(agora: number) {
  const dt = Math.min(0.04, (agora - ant) / 1000), t = agora / 1000; ant = agora;
  lenis?.raf(agora);
  palco.estado.mx += (mx - palco.estado.mx) * lim(dt * 5); palco.estado.my += (my - palco.estado.my) * lim(dt * 5);
  levantas.forEach((l) => l.quadro(dt)); foco(t); carga(dt); madrugada(); girar(dt); fundo(); palco.quadro(dt, t, calmo);
  requestAnimationFrame(quadro);
}
mostrar(0, false); ficha(false); pintar(total);
Promise.all([document.fonts.load("900 40px 'Anybody Variable'"), document.fonts.load("800 40px 'Jost Variable'")]).then(() => {
  levantas.forEach((l) => l.montar()); palco.iniciar(SABORES[0]);
  addEventListener("resize", medir); document.documentElement.classList.add("pronto"); requestAnimationFrame(quadro);
});
