// Palco 3D: a embalagem persegue elementos da página ([data-caixa]); 1 unidade do mundo = 1 px na tela em z=0.
import * as T from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import type { Sabor } from "./dados";

const FOV = 24;
export const PROPORCAO = 0.47; // largura / altura da embalagem
const canvas = document.getElementById("palco") as HTMLCanvasElement;

export const estado = { giroExtra: 0, mx: 0, my: 0, tremor: 0, carga: 0, tombo: 0 };

let r: T.WebGLRenderer, cena: T.Scene, cam: T.PerspectiveCamera;
let caixa: T.Group, barra: T.Group, contra: T.DirectionalLight;
let frente: T.MeshPhysicalMaterial, verso: T.MeshPhysicalMaterial, lateral: T.MeshPhysicalMaterial;
let W = 1, H = 1;
let ligado = false;

function rotulo(s: Sabor) {
  const c = document.createElement("canvas"); c.width = 768; c.height = 1634;
  const x = c.getContext("2d")!;
  x.fillStyle = "#0b0a0a"; x.fillRect(0, 0, 768, 1634);
  // faixa do sabor: anilhas empilhadas, uma para cada 5 g (a última é a sobra)
  const n = Math.ceil(s.g / 5), base = 1330, alt = 74;
  for (let i = 0; i < n; i++) {
    const inteiro = (i + 1) * 5 <= s.g, l = inteiro ? 560 - i * 44 : 230;
    x.fillStyle = s.cor; x.beginPath(); x.roundRect(384 - l / 2, base - i * (alt + 12), l, alt, 20); x.fill();
  }
  x.textAlign = "center"; x.fillStyle = "#fff";
  x.font = "800 196px 'Jost Variable'"; x.fillText("YoPRO", 384, 300);
  x.font = "900 330px 'Anybody Variable'"; x.fillStyle = s.cor; x.fillText(`${s.g}g`, 384, 650, 640);
  x.fillStyle = "#fff"; x.font = "600 50px 'Jost Variable'"; x.fillText("de proteína", 384, 740);
  x.font = "700 54px 'Jost Variable'"; x.fillText(s.nome, 384, 1482, 660);
  x.font = "500 34px 'Jost Variable'"; x.fillStyle = "#b9b4b4"; x.fillText("250 ml · embalagem conceito", 384, 1550);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8;
  return t;
}
const cache = new Map<string, T.Texture>();
const textura = (s: Sabor) => { let t = cache.get(s.id); if (!t) cache.set(s.id, (t = rotulo(s))); return t; };

/** Troca o rótulo só do lado que está escondido (ou dos dois). */
export function vestir(s: Sabor, lado: "frente" | "verso" | "ambos") {
  if (!ligado) return;
  if (lado !== "verso") { frente.map = textura(s); frente.needsUpdate = true; }
  if (lado !== "frente") { verso.map = textura(s); verso.needsUpdate = true; }
  contra.color.set(s.cor);
}
/** true quando a face da frente está virada para a câmera. */
export const frenteVisivel = () => !ligado || Math.cos(caixa.rotation.y) > 0;

function criarCaixa() {
  const g = new T.Group(), l = PROPORCAO, p = 0.3, ch = 0.045;
  const f = new T.Shape();
  f.moveTo(-l / 2 + ch, -p / 2); f.lineTo(l / 2 - ch, -p / 2); f.lineTo(l / 2, -p / 2 + ch); f.lineTo(l / 2, p / 2 - ch);
  f.lineTo(l / 2 - ch, p / 2); f.lineTo(-l / 2 + ch, p / 2); f.lineTo(-l / 2, p / 2 - ch); f.lineTo(-l / 2, -p / 2 + ch); f.closePath();
  const geo = new T.ExtrudeGeometry(f, { depth: 0.976, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.012, bevelSegments: 3, bevelOffset: -0.008 });
  geo.rotateX(-Math.PI / 2); geo.translate(0, -0.488, 0);
  const base = { roughness: 0.34, metalness: 0.05, clearcoat: 0.55, clearcoatRoughness: 0.28 };
  lateral = new T.MeshPhysicalMaterial({ color: "#0d0c0c", ...base });
  g.add(new T.Mesh(geo, lateral));
  frente = new T.MeshPhysicalMaterial({ color: "#fff", ...base });
  verso = frente.clone();
  const face = new T.PlaneGeometry(l - ch * 2, 0.97);
  const a = new T.Mesh(face, frente); a.position.z = p / 2 + 0.0015; g.add(a);
  const b = new T.Mesh(face, verso); b.position.z = -p / 2 - 0.0015; b.rotation.y = Math.PI; g.add(b);
  const tampa = new T.Mesh(new T.CylinderGeometry(0.062, 0.066, 0.05, 40), new T.MeshPhysicalMaterial({ color: "#c4151f", roughness: 0.4, clearcoat: 0.4 }));
  tampa.position.set(0.07, 0.52, 0); g.add(tampa);
  return g;
}

// ---------- barra: comprimento 2 (de -1 a 1); as anilhas entram pelas pontas e a barra verga ----------
const DISCOS = [
  { g: 5, r: 0.25, e: 0.052, cor: "#b5121b" }, { g: 5, r: 0.25, e: 0.052, cor: "#ececee" }, { g: 5, r: 0.25, e: 0.052, cor: "#b5121b" },
  { g: 5, r: 0.25, e: 0.052, cor: "#ececee" }, { g: 3, r: 0.17, e: 0.04, cor: "#77716f" },
];
let ferro: T.Mesh, ferroBase: Float32Array; const discos: { m: T.Group; x: number; lado: number; i: number }[] = [];

function criarBarra() {
  const g = new T.Group();
  const aco = new T.MeshStandardMaterial({ color: "#c9c9cc", metalness: 1, roughness: 0.28 });
  // torneada numa peça só: haste fina, batente e manga mais grossa
  const perfil: T.Vector2[] = [];
  for (let i = 0; i <= 120; i++) { const x = -1 + i / 60, a = Math.abs(x); perfil.push(new T.Vector2(a > 0.585 && a < 0.61 ? 0.04 : a >= 0.61 ? 0.024 : 0.0145, x)); }
  perfil.unshift(new T.Vector2(0, -1)); perfil.push(new T.Vector2(0, 1));
  const geo = new T.LatheGeometry(perfil, 24); geo.rotateZ(-Math.PI / 2);
  ferro = new T.Mesh(geo, aco); ferroBase = (geo.attributes.position.array as Float32Array).slice(); g.add(ferro);
  const gravar = (d: (typeof DISCOS)[number]) => {
    const c = document.createElement("canvas"); c.width = c.height = 512; const x = c.getContext("2d")!;
    x.fillStyle = d.cor; x.fillRect(0, 0, 512, 512); x.fillStyle = d.cor === "#ececee" ? "#120c0c" : "#fff";
    x.textAlign = "center"; x.textBaseline = "middle"; x.font = "900 92px 'Anybody Variable'";
    x.fillText(`${d.g}g`, 256, 92); x.translate(256, 256); x.rotate(Math.PI); x.fillText(`${d.g}g`, 0, -164);
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t;
  };
  let x0 = 0.64;
  DISCOS.forEach((d, i) => {
    const x = x0 + d.e / 2; x0 += d.e + 0.006;
    const borracha = new T.MeshStandardMaterial({ color: d.cor, roughness: 0.6 });
    const faceM = new T.MeshStandardMaterial({ map: gravar(d), roughness: 0.55 });
    for (const lado of [-1, 1]) {
      const m = new T.Group();
      const pf = [[0.026, -d.e / 2], [d.r * 0.96, -d.e / 2], [d.r, -d.e / 2 + 0.008], [d.r, d.e / 2 - 0.008], [d.r * 0.96, d.e / 2], [0.026, d.e / 2]].map((q) => new T.Vector2(q[0], q[1]));
      const c = new T.Mesh(new T.LatheGeometry(pf, 56), borracha); c.rotation.z = -Math.PI / 2; m.add(c);
      for (const s of [-1, 1]) {
        const f = new T.Mesh(new T.RingGeometry(0.05, d.r * 0.93, 56), faceM); f.position.x = s * (d.e / 2 + 0.001); f.rotation.y = (s * Math.PI) / 2; m.add(f);
        const cubo = new T.Mesh(new T.RingGeometry(0.026, 0.05, 32), aco); cubo.position.x = s * (d.e / 2 + 0.0015); cubo.rotation.y = (s * Math.PI) / 2; m.add(cubo);
      }
      m.rotation.x = i * 0.7; g.add(m); discos.push({ m, x, lado, i });
    }
  });
  return g;
}
const suave = (t: number) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };
/** carga de 0 a 5 = quantas anilhas de cada lado já entraram. Devolve os gramas. */
function carregar(carga: number, balanco: number) {
  const k = 0.012 + carga * 0.019 + balanco;
  const p = ferro.geometry.attributes.position as T.BufferAttribute, a = p.array as Float32Array;
  for (let i = 0; i < a.length; i += 3) { const x = ferroBase[i]; a[i + 1] = ferroBase[i + 1] - k * x * x; }
  p.needsUpdate = true;
  for (const d of discos) {
    const t = Math.min(1, Math.max(0, carga - d.i)), e = 1 - Math.pow(1 - t, 3);
    const x = d.x + (1 - e) * 1.6;
    d.m.visible = t > 0.001;
    d.m.position.set(x * d.lado, -k * Math.min(x, 1.1) ** 2, 0); d.m.rotation.z = -Math.atan(2 * k * Math.min(x, 1)) * d.lado;
    d.m.rotation.x = d.i * 0.7 + (1 - e) * 4;
  }
}

// ---------- nuvem de magnésio ----------
const N = 420; let po: T.Points, poMat: T.ShaderMaterial, poT = 9, poY = 0;
function criarPo() {
  const g = new T.BufferGeometry(), v = new Float32Array(N * 3), s = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const a = Math.random() * Math.PI * 2, f = Math.pow(Math.random(), 0.6);
    v.set([Math.cos(a) * f * 1.25, Math.sin(a) * f * 0.45 + Math.random() * 0.35, (Math.random() - 0.5) * 0.8], i * 3); s[i] = 0.3 + Math.random() ** 2;
  }
  g.setAttribute("position", new T.BufferAttribute(v, 3)); g.setAttribute("s", new T.BufferAttribute(s, 1));
  poMat = new T.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { t: { value: 9 }, e: { value: 300 }, d: { value: 1 } },
    vertexShader: `attribute float s; uniform float t,e,d; varying float a;
      void main(){ float k = 1.-exp(-3.2*t); vec3 p = position*k*e; p.y -= t*t*e*.10*s;
        a = smoothstep(1.3*s+.45,.0,t)*smoothstep(0.,.05,t);
        vec4 m = modelViewMatrix*vec4(p,1.); gl_Position = projectionMatrix*m; gl_PointSize = e*d*(.05+.42*k*s*s)+3.*d; }`,
    fragmentShader: `varying float a; void main(){ float r = length(gl_PointCoord-.5)*2.; float f = exp(-r*r*4.)-.018; if(f<=0.) discard; gl_FragColor = vec4(.96,.95,.95,f*a*.2); }`,
  });
  po = new T.Points(g, poMat); po.frustumCulled = false; return po;
}
export function magnesio(x: number, y: number, tam: number) {
  if (!ligado) return;
  po.position.set(x - W / 2, H / 2 - y, 60); poMat.uniforms.e.value = tam; poT = 0; poY = po.position.y - scrollY;
}

export function iniciar(sabor: Sabor) {
  try { r = new T.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "high-performance" }); } catch { document.documentElement.classList.add("sem-3d"); return false; }
  r.toneMapping = T.NeutralToneMapping; r.toneMappingExposure = 1;
  cena = new T.Scene(); cam = new T.PerspectiveCamera(FOV, 1, 10, 20000);
  cena.environment = new T.PMREMGenerator(r).fromScene(new RoomEnvironment(), 0.03).texture; cena.environmentIntensity = 0.42;
  const chave = new T.DirectionalLight("#fff", 2.6); chave.position.set(-0.7, 0.9, 1); cena.add(chave);
  contra = new T.DirectionalLight(sabor.cor, 5); contra.position.set(1, 0.35, -0.55); cena.add(contra);
  caixa = criarCaixa(); barra = criarBarra(); cena.add(caixa, barra, criarPo());
  ligado = true; vestir(sabor, "ambos"); medir(); return true;
}
export function medir() {
  if (!ligado) return;
  W = document.documentElement.clientWidth; H = window.innerHeight;
  r.setPixelRatio(Math.min(devicePixelRatio, 1.75)); r.setSize(W, H, false);
  cam.aspect = W / H; cam.position.z = H / 2 / Math.tan((FOV * Math.PI) / 360); cam.near = cam.position.z * 0.2; cam.far = cam.position.z * 4; cam.updateProjectionMatrix();
  poMat.uniforms.d.value = r.getPixelRatio();
}

const ancoras = [...document.querySelectorAll<HTMLElement>("[data-caixa]")];
const pose = { x: 0, y: 0, h: 100, giro: 0 }; let primeira = true, limpo = false;
let bal = 0, balV = 0, cargaAnt = 0;

/** Posição e tamanho da embalagem agora: mistura das duas âncoras vizinhas do centro da tela. */
export function quadro(dt: number, t: number, calmo: boolean) {
  if (!ligado) return;
  const rs = ancoras.map((a) => a.getBoundingClientRect());
  const cs = rs.map((q) => q.top + q.height / 2 - H / 2);
  let i = cs.findIndex((c) => c > 0); if (i < 0) i = cs.length; // primeira âncora abaixo do centro
  const A = Math.max(0, i - 1), B = Math.min(cs.length - 1, i);
  const da = Math.abs(cs[A]), db = Math.abs(cs[B]);
  // só atravessa quando as duas estão perto; em seções sem âncora (ficha, descanso) ela sai junto com a página
  const longe = A !== B && cs[B] - cs[A] > H * 1.9;
  const m = A === B ? 0 : longe ? (da < db ? 0 : 1) : suave((da / (da + db || 1) - 0.18) / 0.64);
  const mis = (f: (q: DOMRect) => number) => f(rs[A]) * (1 - m) + f(rs[B]) * m;
  pose.x = mis((q) => q.left + q.width / 2); pose.y = mis((q) => q.top + q.height / 2); pose.h = mis((q) => q.height);
  const giro = +ancoras[A].dataset.giro! * (1 - m) + +ancoras[B].dataset.giro! * m + (calmo ? 0 : volta(A, m));
  const visivel = pose.y + pose.h > -80 && pose.y - pose.h < H + 80;
  if (!visivel && poT > 4) { if (!limpo) { r.clear(); limpo = true; } primeira = true; return; }
  limpo = false;
  pose.giro = primeira ? giro : pose.giro + (giro - pose.giro) * (1 - Math.exp(-dt * 14)); primeira = false;

  const ar = calmo ? 0 : 1, tr = estado.tremor * pose.h * 0.006;
  caixa.position.set(pose.x - W / 2 + Math.sin(t * 61) * tr, H / 2 - pose.y + pose.h * 0.035 + Math.cos(t * 73) * tr * 0.6, 0);
  caixa.scale.setScalar(pose.h);
  caixa.rotation.set(ar * estado.my * 0.12, pose.giro + estado.giroExtra + ar * estado.mx * 0.28, estado.tombo + Math.sin(t * 47) * estado.tremor * 0.012);

  const iB = ancoras.findIndex((a) => "barra" in a.dataset), pB = iB === A ? 1 - m : iB === B ? m : 0;
  barra.visible = pB > 0.02;
  if (barra.visible) {
    // mola do balanço da barra: cada anilha que entra sacode
    const v = (estado.carga - cargaAnt) / Math.max(dt, 0.001); cargaAnt = estado.carga;
    balV += (-bal * 190 - balV * 7 + Math.max(-3, Math.min(3, v)) * 1.6) * dt; bal += balV * dt; if (calmo) bal = 0;
    carregar(estado.carga, bal);
    const larg = Math.min(W * (W < 700 ? 1.15 : 0.8), H * 1.35) / 2;
    barra.scale.setScalar(larg);
    // apoiada no topo da embalagem; chega de cima
    barra.position.set(caixa.position.x, caixa.position.y + pose.h * 0.555 + larg * 0.0145 + (1 - suave(pB)) * H, 0);
    barra.rotation.set(0.08, -0.5 + ar * estado.mx * 0.12, 0);
  }
  poT += dt; po.position.y = poY + scrollY; poMat.uniforms.t.value = poT; po.visible = poT < 4;
  r.render(cena, cam);
}
// uma volta completa entre uma seção e outra (acumula para não desenrolar)
const volta = (A: number, m: number) => (A + m) * Math.PI * 2;
export const giroAtual = () => pose.giro + estado.giroExtra;
