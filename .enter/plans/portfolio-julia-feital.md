# Plano — Estrelas arrastáveis no Hero, favicon e confirmação do marquee

## Contexto

No portfólio da Julia Feital, a seção hero (a "seção 2", depois do header) tem hoje 2 estrelas brancas inline (à direita de "FURIOSAS" e de "LETAL"). O usuário quer:

1. Adicionar uma **terceira estrela** ao hero.
2. As **3 estrelas sobrepondo o título** "ILUSTRAS FURIOSAS & DESIGN LETAL".
3. Estrelas **interativas**: clicar/segurar com o mouse e **arrastar para qualquer canto da seção**, com **desaceleração (inércia) ao soltar**.
4. Definir a **cabeça da menina** (`public/images/ativo1-6.png`) como **favicon** (ícone da aba).
5. O marquee da faixa azul ("ID VISUAL BRANDING ILUSTRAÇÃO STORYTELLING...") já é um loop infinito contínuo — **sem alteração de código**, apenas verificação.

Decisões:
- A 3ª estrela **reusa** um dos dois assets existentes (`ativo6.png`), com tamanho/rotação diferentes para dar variedade (o usuário não enviou um terceiro arquivo).
- Usar **framer-motion** (já instalado, v12) para o arrasto com inércia: `drag`, `dragMomentum` e `dragTransition` provêm exatamente a desaceleração pedida ao soltar; `whileTap`/`whileHover` dão a resposta ao clique/hover.

## Arquivos críticos

- `src/components/portfolio/Hero.tsx` — seção hero; remover estrelas inline e renderizar as 3 estrelas arrastáveis.
- `src/components/portfolio/DraggableStar.tsx` — **novo** componente de estrela arrastável (`motion.img`).
- `index.html` — favicon.
- `src/components/portfolio/Marquee.tsx` + `tailwind.config.ts` — marquee já correto (sem mudança).

## Abordagem

### 1. Novo componente `DraggableStar.tsx`
`motion.img` (de `framer-motion`) com:
- `drag`, `dragMomentum` (inércia ao soltar — comportamento padrão do framer-motion), `dragTransition={{ power: 0.25, timeConstant: 500 }}` para uma desaceleração suave.
- `dragConstraints={constraintsRef}` limitando o arrasto à seção hero; `dragElastic={0.15}`.
- `whileHover={{ scale: 1.15 }}`, `whileTap={{ scale: 0.85 }}` (resposta ao clique).
- Classes: `absolute touch-none select-none cursor-grab` + `[&:active]:cursor-grabbing`, `z-10`, tamanho via `className`.
- Props: `src`, `className` (tamanho), `style` (posição inicial `left`/`top` em %, `rotate`), `constraintsRef`.

### 2. `Hero.tsx`
- Adicionar `useRef<HTMLElement>(null)` na `<section>` (ref de restrição do arrasto).
- **Remover** as 2 estrelas inline de dentro do `<h1>` e do `<p>` serifado.
- Renderizar **3 estrelas** absolutas sobrepondo o texto do título (posições iniciais ajustadas via screenshot):
  - Estrela 1: `ativo6.png` — sobre a área de "ILUSTRAS" (esquerda/topo).
  - Estrela 2: `ativo5.png` — sobre "FURIOSAS"/"& DESIGN" (centro).
  - Estrela 3: `ativo6.png` reusada, com `rotate` diferente — sobre "LETAL" (direita).
- Manter personagem + bio no canto inferior direito, título e estrelas com `z-10` acima do texto.

### 3. Favicon em `index.html`
- Trocar `<link href="/favicon.ico" rel="icon shortcut">` por `<link href="/images/ativo1-6.png" rel="icon" type="image/png" />` (mantendo o `.ico` como fallback logo depois, se desejado).

### 4. Marquee (faixa azul)
- **Sem mudança de código**: já usa dois grupos idênticos com `translateX(0 → -50%)`, `56s linear infinite` — loop perfeito. Só verificar no preview.

## Implementation checklist

- [ ] Criar `src/components/portfolio/DraggableStar.tsx` com `motion.img` (`drag`, `dragMomentum`, `dragTransition`, `dragConstraints`, `dragElastic`, `whileHover`, `whileTap`, `touch-none`, `cursor-grab`).
- [ ] Em `Hero.tsx`: adicionar `useRef` e vincular `ref` na `<section>`.
- [ ] Remover os `<img>` de estrela inline do `<h1>` e do `<p>` serifado.
- [ ] Renderizar as 3 estrelas absolutas sobre o título, com `z-10` e posições iniciais que sobreponham o texto.
- [ ] Atualizar `index.html` para usar `/images/ativo1-6.png` como favicon.
- [ ] (Sem mudança) Confirmar que `Marquee.tsx`/`tailwind.config.ts` mantêm o loop infinito sem salto.

## Verification checklist

- [ ] `npx tsc --noEmit`, `npx eslint src --ext .ts,.tsx` e `pnpm run build` sem erros.
- [ ] Screenshot desktop `1280`: 3 estrelas visíveis sobrepondo o título, personagem + bio à direita, nada sobreposto além do desejado.
- [ ] Arrastar uma estrela com o mouse no preview: ela segue o ponteiro dentro da seção e, ao soltar, **desacelera** até parar (inércia), sem ultrapassar a seção.
- [ ] Clique rápido na estrela: feedback de escala (não inicia rolagem de página em touch).
- [ ] Screenshot mobile `390`: título cabe na tela, estrelas não causam overflow horizontal; arrastar em touch não rola a página (`touch-none`).
- [ ] Aba do navegador mostra o ícone da cabeça da menina (favicon `/images/ativo1-6.png`).
- [ ] Faixa azul continua deslizando em loop contínuo e sem salto (comparar 2 capturas consecutivas).
