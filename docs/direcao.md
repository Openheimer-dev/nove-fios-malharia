# Nove Fios — direção de arte e experiência

## 1. Ideia central

**Nove Fios** é uma casa de malharia ficcional. O site não tenta parecer uma loja: parece um caderno de ateliê fotografado com calma. A promessa visual é sensorial — **o luxo mora no toque** — e aparece em três gestos: fotografia grande, tipografia fina e movimento lento.

O fio condutor é literal e discreto: uma linha de barro (`#B4694C`) desenhada em SVG atravessa a página conforme o scroll, entra e sai dos blocos sem competir com a fotografia. O nome, os textos, produtos e contatos vivem em `src/data/site.js`; trocar a marca é trocar um objeto.

## 2. Referências e o que foi extraído (sem copiar)

Pesquisa feita em 27/12/2026: homepages e páginas públicas de Loro Piana, Brunello Cucinelli e Louis Vuitton, além do artigo “10 Minimalist Luxury Websites” (Typza). As páginas da Loro Piana e da Brunello não abriram por completo no fetch direto (timeout / HTTP 403); foram usados os trechos públicos indexados e os princípios de editoração de luxo.

Princípios extraídos — e não layouts, textos, imagens, logos ou padronagens:

- **Respiro como sinal de confiança:** uma imagem forte por dobra, margens largas, seções que não competem entre si.
- **Menu discreto:** navegação curta, em sans pequena e espaçada; no celular, um menu em tela cheia.
- **Fotografia editorial:** enquadramento de revista, luz natural, recortes por vezes inesperados (detalhe de punho, costas, objeto dobrado).
- **Tipografia fina com contraste:** serifa de traço delicado para emoção; sans neutra para serviço.
- **Narrativa em capítulos:** cada seção tem uma função e um ritmo; nada de banners promocionais nem selos gritados.

O que **não** foi feito: copiar estrutura de navegação, textos, slogans, imagens, logotipos, monogramas, padronagens ou componentes das marcas citadas.

## 3. Paleta

| Token (em `tokens.css`) | Hex | Uso |
| --- | --- | --- |
| `--paper` | `#F3EFE7` | Fundo principal (marfim quente) |
| `--paper-2` | `#FAF7F1` | Superfícies claras, cartões, menu |
| `--paper-3` | `#EAE3D8` | Faixas de apoio e fundo do hero |
| `--ink` | `#1B1A17` | Texto principal (contraste > 14:1 sobre paper) |
| `--ink-soft` | `#4D483F` | Texto secundário (contraste > 7:1 sobre paper) |
| `--moss` | `#4D5643` | Acento principal: seções escuras, botões, links |
| `--moss-deep` | `#2B3126` | Fundo da seção “O ponto de perto” |
| `--moss-dark` | `#1F241C` | Variação escura de apoio |
| `--clay` | `#B4694C` | Fio desenhado, foco, detalhes (nunca texto pequeno sobre claro) |
| `--clay-deep` | `#8E4A31` | Texto de acento acessível sobre paper |
| `--clay-light` | `#E0A589` | Hover/acento sobre fundos escuros |
| `--sand` | `#D9D0C2` | Linhas, bordas, chips |
| `--sand-deep` | `#BDB3A4` | Texto auxiliar sobre fundo escuro |
| `--night` | `#141513` | Rodapé e contraste máximo |

Cores de catálogo (amostras de fio): Aveia `#D8C8B2`, Areia `#C8B295`, Marfim `#EBE1D2`, Mel `#B89366`, Argila `#A96548`, Musgo `#5E654B`, Cacau `#6B4A38`, Carvão `#3A3A38`.

Contraste: texto principal e secundário passam AA; textos pequenos nunca usam `--clay` sobre `--paper` (usa-se `--clay-deep`). Estados de foco usam contorno de 2px com offset.

## 4. Tipografia

- **Display:** *Fraunces Variable* (Google Fonts, auto-hospedada em `public/fonts/`, arquivos copiados de `@fontsource-variable/fraunces`), pesos 100–900, eixos óptico/`SOFT`/`WONK` e itálico. Traz calor artesanal e elegância sem parecer Didone de revista genérica. Títulos com `clamp()` em `--text-hero` (3.3rem até 9rem) e `--text-section` (2.55rem até 6.1rem), entrelinha 0.98–1.05, `letter-spacing: -0.03em`. Palavras-chave em itálico e cor barro.
- **Texto e interface:** *Manrope Variable* (auto-hospedada em `public/fonts/`, de `@fontsource-variable/manrope`), pesos 200–800. Corpo com `--text-base` (1rem a 1.1rem), entrelinha 1.65. Rótulos em caixa alta, 0.62–0.76rem, `letter-spacing: 0.16em`.
- **Escala fluida:** `--text-xs` a `--text-hero` definidos em `tokens.css` com `clamp()`.
- **Detalhes:** numerais de seção em Manrope; citações e legendas em Fraunces itálico; nenhum texto em imagem.

## 5. Grade, espaço e ritmo

- Container máximo `90rem` (1440px); gutter fluido `clamp(1.25rem, 5vw, 4.5rem)`; header 5.1rem no desktop e 4.35rem no mobile.
- Grade editorial de 12 colunas no desktop; blocos deslocados de propósito (imagem 7 colunas + texto 4 colunas com offset; lookbook em mosaico com alturas diferentes).
- Seções com `padding-block: clamp(5.5rem, 11vw, 10.5rem)`. Títulos de seção com número pequeno (`01 — Coleção`) e linha fina.
- Fundo alterna marfim → areia clara → musgo profundo (“O ponto de perto”) → marfim → noite (rodapé), criando capítulos.

## 6. Seções

1. **Carregador (primeira visita da sessão):** overlay `--paper`; um fio SVG (barro) se desenha enquanto a palavra `nove fios` ganha opacidade, com palavra rotativa (“Fio…”, “Ponto…”, “Caimento…”, “Acabamento…”), barra fina e porcentagem de progresso real (fontes + imagem do hero + `load`; mínimo 1,0 s; teto 1,8 s + 0,6 s de saída). Um failsafe inline no `<head>` esconde tudo aos 2,8 s se o JS principal falhar ou demorar; `sessionStorage` usa a chave `nf-loader-seen`. Com `prefers-reduced-motion` ou sem JS, o carregador nem aparece.
2. **Header:** wordmark à esquerda, links curtos (`Coleção`, `O ponto`, `Do fio à peça`, `Lookbook`, `Sobre`, `Contato`) no centro/direita, botão “Comprar” discreto. Transparente sobre o hero, ganha fundo translúcido com blur após 40px. No mobile, botão de menu acessível que abre overlay em tela cheia com foco preso e `Esc` para fechar.
3. **Hero:** imagem editorial ocupando a viewport (`100svh`), modelo à direita e respiro à esquerda para o título “O luxo mora no *toque*.” Rótulo superior “Malharia de autor — coleção contínua [TEMPORDADA]”, texto curto, dois links (Ver coleção / Conhecer o ponto) e indicador de scroll. Entrada lenta: imagem assenta de `scale(1.08)` para `1`, linhas do título sobem com máscara, fio SVG começa a se desenhar.
4. **Manifesto / faixa de palavras:** linha horizontal com `FIO · PONTO · CAIMENTO · ACABAMENTO · TEMPO`, em serifa grande e itálico, movimento infinito lento e pausável (desligado em reduced motion). Frase curta em destaque: “Há roupas que se vestem. Outras, se habitam.”
5. **Coleção (`#colecao`):** 4 peças em grade assimétrica de 2 colunas no desktop (Suéter Serra em destaque, Cardigã Orvalho, Cachecol Bruma, Manta Silêncio). Cada cartão: imagem em proporção 4:5, número, nome, linha de cor selecionada, amostras de cor clicáveis (trocam a foto com crossfade e atualizam o nome da cor), tamanhos disponíveis (chips estáticos, `P/M/G/GG` ou `Único`), `[COMPOSIÇÃO]`, `[PREÇO]` e botão “Comprar” com link placeholder (`https://exemplo.com/comprar/...`). Nenhum preço, composição ou estoque inventado.
6. **O ponto de perto (`#ponto`):** seção escura em musgo profundo, fixada (`pin`) no desktop. Um macro de tricô aumenta de escala até o ponto enquanto três blocos de texto entram e saem em tempos diferentes, com chamadas discretas (“O relevo que se vê”, “O macio que se sente”, “O tempo que fica”). Ao final do pin, um seletor de cor (Aveia, Musgo, Argila) troca o macro com crossfade, cumprindo a troca de cor também no detalhe. No mobile e em `prefers-reduced-motion`: sem pin, imagens e textos empilhados, zoom suave desativado.
7. **Do fio à peça (`#processo`):** fundo marfim, trilho de 4 etapas com linha vertical desenhada pelo scroll. Cada etapa tem rótulo, título, parágrafo curto e imagem (novelo/mãos, punho, macro, modelo sentada); a cada etapa, a imagem ativa troca em crossfade. Conteúdo sem afirmações de origem, certificação ou composição: onde seria necessário, usa `[ORIGEM DO FIO]`, `[PROCESSO ARTESANAL]`, `[TEMPO DE PRODUÇÃO]`.
8. **Lookbook (`#lookbook`):** mosaico editorial em 4 imagens com parallax vertical distinto por coluna (`data-speed`), legendas numeradas e um bloco de texto no meio. No mobile, coluna única com parallax reduzido.
9. **Sobre (`#sobre`):** retrato em janela em arco + texto em duas colunas. História da marca é explicitamente `[HISTÓRIA DA MARCA]`, com um parágrafo de tom de voz e três valores editorialmente escritos (toque, tempo, permanência) sem alegar certificações.
10. **Perguntas frequentes (`#perguntas`):** acordeão acessível (`button` + `aria-expanded` + região), 6 perguntas com respostas em placeholders quando envolvem composição, cuidados, entrega, troca, tamanhos e atacado.
11. **Contato e rodapé (`#contato`):** bloco escuro com convite “Vamos conversar sobre fio, forma e encomenda.”, formulário (nome, e-mail, assunto, mensagem) com validação e abertura do cliente de e-mail via `mailto:` para `[E-MAIL]`; links diretos de e-mail, WhatsApp e Instagram como placeholders; rodapé com navegação, aviso de template e placeholders legais.

## 7. Movimento

Bibliotecas: **GSAP 3 + ScrollTrigger** e **Lenis** para rolagem suave (desligada em toque, telas pequenas e reduced motion). Three.js foi avaliado e descartado: um fio 3D não acrescentaria à sensação de toque e custaria performance; o fio é SVG 2D desenhado por `stroke-dashoffset`, sem qualquer fallback de imagem ou desenho no lugar de 3D.

| Momento | Técnica | Duração / ease |
| --- | --- | --- |
| Carregador | SVG `stroke-dashoffset` + contador real | mín. 1,0 s; teto 1,8 s + 0,6 s de saída `ease-out`; failsafe 2,8 s |
| Entrada do hero | imagem `scale 1.14→1`; linhas do título em máscara `yPercent 112→0`; textos `y 24→0` + fade | 2,6 s / 1,35 s (stagger 0,11 s, `expo.out`) / 1,0 s (stagger 0,085 s) |
| Fio da página | SVG fixo com path longo; `strokeDashoffset` ligado ao progresso do documento | scrub, sem bounce |
| Revelações | títulos, parágrafos e imagens sobem 26px com fade (`opacity`, para seguir na árvore de acessibilidade) e imagens entram por `clip-path`; `once: true` | 1,05 s / 1,35 s, `power3.out` |
| Ponto de perto | pin de `+=260%` (2,6 viewports) no desktop; escala da imagem `1→1,42`; três etapas trocam em 34% / 67% do progresso; legenda × atualizada | scrub 0,7 s, sem bounce; sem pin em mobile/reduced |
| Troca de cor | crossfade de imagens (`opacity`) ao trocar a cor; `aria-pressed` e rótulo vivo | ~0,55 s (`--dur`) |
| Lookbook | `yPercent` de `+shift` a `−shift` por imagem (`speed` −7, 8, −5, 6 × 0,55) com `scrub` | parallax contínuo; só a partir de 768px |
| Acordeão | altura medida via JS + `opacity`/`y` do painel | abre 0,5 s `power3.out` (delay 0,05 s), fecha 0,34 s `power2.inOut` |
| Menu mobile | `clip-path` do overlay + stagger dos links | 0,72 s `ease-out`; links com atraso de 0,16 s + 0,055 s por item |
| Hover em links | sublinhado que encurta/desloca; imagens com leve `scale` | 0,4–0,5 s `power2.out` |
| Formulário | status entra com fade + subida | 0,5 s (`autoAlpha` + `y`), com `clearProps` |

O fio SVG é desligado abaixo de 1024px e em reduced motion.

`prefers-reduced-motion: reduce`: todo o conteúdo aparece imediatamente; sem pin, sem parallax, sem marquee, sem Lenis, sem transições longas; o carregador é substituído por uma saída imediata. O estado é detectado por `matchMedia` e reavaliado se mudar.

## 8. Acessibilidade e desempenho

- HTML semântico, `lang="pt-BR"`, skip link, foco visível (`outline` de 2px com offset), alvos de toque com no mínimo 24×24px (a maioria dos botões é maior), `aria-live` para cor selecionada e status do formulário; âncoras/FAQ/formulário funcionam por teclado.
- Imagens com `alt` descritivo em `site.js`, `width/height` para evitar layout shift (CLS), `loading="lazy"` e `decoding="async"` fora da primeira dobra; hero com `fetchpriority="high"` e preload (`imagesrcset`).
- AVIF + WebP em três larguras (480/960/1600), `srcset`/`sizes`, LQIP minúsculo como fundo enquanto a foto carrega e fallback JPG 960px.
- Fontes auto-hospedadas em `public/fonts/`, `font-display: swap`, subset latin/latin-ext.
- Mobile: Lenis e pin desligados, parallax desligado, imagens com recortes e `object-position` próprios, menu em tela cheia, tipografia e grade recompostas.
- `noindex`: `robots.txt` + `<meta name="robots" content="noindex, nofollow, noarchive">` + header HTTP `X-Robots-Tag: noindex, nofollow, noarchive` via `public/_headers`.

## 9. Conteúdo e honestidade

Nenhum depoimento, preço, composição de fio, certificação, prazo ou fato histórico foi inventado. O que seria específico da marca aparece entre colchetes: `[COMPOSIÇÃO]`, `[PREÇO]`, `[ORIGEM DO FIO]`, `[HISTÓRIA DA MARCA]`, `[PRAZO DE PRODUÇÃO]`, `[E-MAIL]`, `[WHATSAPP]`, `[INSTAGRAM]`, `[ENDEREÇO]`, `[CNPJ]`. O catálogo usa nomes, cores e tamanhos ficcionais de demonstração, com links de compra placeholder.
