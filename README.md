# YoPRO: mais uma · conceito de landing page

> **Projeto demonstrativo de portfólio, independente e não oficial.** Sem vínculo com a YoPRO ou a Danone.
> O nome pertence aos seus donos. Nada é vendido e nenhum dado é enviado. Site oficial: [yopro.com.br](https://www.yopro.com.br).

**Demonstração online:** https://yopro-conceito-landing-page.vercel.app

A página é um treino. Cada animação tem o motivo de um exercício:

| Momento | O que acontece |
| --- | --- |
| **Levantar** | Segure o botão (ou o espaço): as letras se esticam, tremem no ponto difícil e empurram a embalagem 3D para cima |
| **Foco** | Os avisos do celular somem um a um com a rolagem, até sobrar a palavra e o produto |
| **Carga** | A embalagem sustenta uma barra que recebe anilhas de 5 g até 15 g e 23 g, e verga com o peso |
| **Sabores** | Arraste para girar: a troca de rótulo acontece na face escondida |
| **Madrugada** | A foto abre como um olho que acorda |
| **Ficha** | Monte a semana, marque as séries à caneta e copie |
| **Descanso** | Cronômetro de verdade: o número perde largura enquanto o tempo acaba |

## Como foi feito
- Vite, TypeScript, Three.js e Lenis, sem framework. Fonte variável Anybody (eixo de largura de 50 a 150).
- A embalagem e a barra são modeladas em código. Uma unidade 3D vale um pixel, e o objeto persegue elementos `data-caixa` da página: o layout continua sendo CSS.
- Com "reduzir movimento" ligado, as seções presas viram páginas comuns. Sem WebGL, a página continua legível.

## O que é da marca e o que foi criado
Nome, sabores e gramas vêm das páginas públicas da marca (dezembro de 2026). Embalagem, cores dos sabores, textos, ficha e fotos (geradas por computador) foram criados para este estudo. Logo, embalagem real e fotos da marca não foram usados.

## Rodar
```bash
npm ci
npm run dev                      # http://localhost:3400
npm run build && npm run preview # http://localhost:3401
npm run teste
```
Concepção e desenvolvimento: **DR Digital Studio**.
