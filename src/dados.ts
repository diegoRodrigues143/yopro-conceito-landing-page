// Sabores e gramas conferidos em yopro.com.br/produtos (bebida láctea UHT, dezembro de 2026). As cores são deste conceito.
export type Sabor = { id: string; nome: string; g: 15 | 23; cor: string; linhas: string[] };
export const SABORES: Sabor[] = [
  { id: "morango", nome: "Morango", g: 15, cor: "#f0566a", linhas: ["Morango"] },
  { id: "chocolate", nome: "Chocolate", g: 15, cor: "#b9764a", linhas: ["Choco", "late"] },
  { id: "coco", nome: "Coco com batata-doce", g: 15, cor: "#f08f4d", linhas: ["Coco com", "batata-doce"] },
  { id: "baunilha", nome: "Baunilha", g: 15, cor: "#f1d58a", linhas: ["Baunilha"] },
  { id: "cheesecake", nome: "Cheesecake de frutas vermelhas", g: 15, cor: "#dd6a9c", linhas: ["Cheesecake", "frutas vermelhas"] },
  { id: "doce", nome: "Doce de leite", g: 15, cor: "#d99a4e", linhas: ["Doce", "de leite"] },
  { id: "milkshake", nome: "Milkshake de baunilha", g: 23, cor: "#e9dfc6", linhas: ["Milkshake", "baunilha"] },
  { id: "chocolate23", nome: "Chocolate", g: 23, cor: "#a5694a", linhas: ["Choco", "late"] },
];

export const AVISOS: [string, string, number, number][] = [
  // origem, texto, x% e y% do centro da tela
  ["Família", "47 mensagens novas", 17, 24], ["Trabalho", "Reunião adiantada para as 7h", 80, 20],
  ["Você, 6h02", "Só mais cinco minutos", 24, 52], ["Tempo", "Chuva até as 9h", 84, 47],
  ["Série", "Novo episódio disponível", 14, 76], ["Você, 6h07", "Segunda eu começo", 74, 72],
  ["Bateria", "12% restantes", 42, 14], ["Vizinho", "Bora um café?", 48, 84], ["Academia", "O supino está ocupado", 62, 33],
];

type Treino = { nome: string; ex: [string, string][] };
export const TREINOS: Record<string, Treino[]> = {
  "Força": [
    { nome: "Pernas", ex: [["Agachamento", "4 × 6"], ["Terra romeno", "3 × 8"], ["Panturrilha", "4 × 12"]] },
    { nome: "Empurrar", ex: [["Supino", "4 × 6"], ["Desenvolvimento", "3 × 8"], ["Tríceps na polia", "3 × 12"]] },
    { nome: "Puxar", ex: [["Remada curvada", "4 × 6"], ["Barra fixa", "3 × 8"], ["Rosca direta", "3 × 10"]] },
  ],
  "Fôlego": [
    { nome: "Tiros", ex: [["Aquecimento", "10 min"], ["Tiro de 400 m", "6 ×"], ["Volta à calma", "8 min"]] },
    { nome: "Circuito", ex: [["Corda", "4 × 1 min"], ["Remo", "4 × 250 m"], ["Burpee", "4 × 10"]] },
    { nome: "Rodagem", ex: [["Corrida leve", "35 min"], ["Prancha", "3 × 40 s"], ["Alongamento", "10 min"]] },
  ],
  "Mobilidade": [
    { nome: "Quadril", ex: [["Agachamento profundo", "3 × 40 s"], ["Avanço com giro", "3 × 8"], ["Ponte", "3 × 12"]] },
    { nome: "Ombros", ex: [["Bastão", "3 × 12"], ["Escápula na parede", "3 × 10"], ["Suspensão na barra", "3 × 30 s"]] },
    { nome: "Coluna", ex: [["Gato e camelo", "3 × 10"], ["Pássaro e cachorro", "3 × 8"], ["Rotação torácica", "3 × 8"]] },
  ],
};
export const DIAS = ["Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado", "Domingo"];
export const HORAS = ["Antes do trabalho", "No almoço", "Depois das 18h"];
