// Letras que fazem força: a frase ocupa sempre a largura toda; a altura muda e o eixo de largura da fonte
// (Anybody, 50 a 150) compensa. Agachada = larga e baixa; de pé = estreita e alta. Sem distorcer o desenho.
const PASSOS = [50, 60, 70, 80, 90, 100, 110, 120, 130, 140, 150];
const CAIXA_ALTA = 0.7; // altura das maiúsculas em relação ao corpo (medida depois que a fonte carrega)
type Linha = { el: HTMLElement; larg: number[] };

export class Peso {
  frases: string[]; i = 0; linhas: Linha[] = []; cap = CAIXA_ALTA; altura = 0;
  constructor(public el: HTMLElement) { this.frases = el.dataset.frases!.split("|"); }
  /** Monta a frase atual e mede cada linha em cada largura da fonte. */
  montar() {
    const estreito = innerWidth < 700, f = this.frases[this.i % this.frases.length];
    this.el.innerHTML = "";
    this.linhas = (estreito ? f.split(" ") : [f]).map((t) => {
      const el = document.createElement("div"); el.className = "peso-linha";
      const s = document.createElement("span"); s.textContent = t; el.append(s); this.el.append(el);
      s.style.fontSize = "100px"; s.style.transform = "none";
      const larg = PASSOS.map((p) => { s.style.fontVariationSettings = `"wght" 900, "wdth" ${p}`; return s.getBoundingClientRect().width / 100; });
      return { el, larg };
    });
    const c = document.createElement("canvas").getContext("2d")!; c.font = "900 200px 'Anybody Variable'";
    this.cap = c.measureText("H").actualBoundingBoxAscent / 200 || CAIXA_ALTA;
  }
  /** h = altura total em px (todas as linhas). */
  altar(h: number) {
    this.altura = h;
    const vao = this.linhas.length > 1 ? 8 : 0, hl = (h - vao * (this.linhas.length - 1)) / this.linhas.length;
    const W = this.el.clientWidth;
    for (const { el, larg } of this.linhas) {
      const fs = hl / this.cap, alvo = W / fs; // largura desejada em "em"
      let k = larg.findIndex((v) => v >= alvo), wd: number;
      if (k === 0) wd = 50; else if (k < 0) wd = 150;
      else { const a = larg[k - 1], b = larg[k]; wd = PASSOS[k - 1] + ((alvo - a) / (b - a)) * 10; }
      const real = k === 0 ? larg[0] : k < 0 ? larg[larg.length - 1] : alvo;
      const s = el.firstElementChild as HTMLElement;
      el.style.height = hl + "px";
      s.style.fontSize = fs + "px"; s.style.fontVariationSettings = `"wght" 900, "wdth" ${wd.toFixed(1)}`;
      s.style.lineHeight = hl + "px"; s.style.transform = `translateY(${(0.5 - 0.5).toFixed(2)}px) scaleX(${(alvo / real).toFixed(4)})`;
    }
  }
}
