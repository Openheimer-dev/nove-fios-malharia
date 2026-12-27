# Diário de bordo — Nove Fios

> Registro cronológico e honesto do que foi feito, testado e do que falhou. Horários em America/Sao_Paulo quando relevante.

## Fase 0 — Preparação

- **Ambiente encontrado:** diretório de trabalho `/home/open/Documents/Projeto Padrão/Malharia #1`, vazio. A pasta pedida como `Projeto Padrao/Malharia` corresponde, na prática, a este diretório de sessão (o pai se chama `Projeto Padrão`). O projeto foi criado aqui para não mover arquivos de outros projetos.
- **Sistema:** host NixOS acessado de dentro do sandbox Flatpak via `flatpak-spawn --host`. Dentro do sandbox não havia `node`, `npm`, `gh` nem `gflow` funcionais; no host há Node v22.23.5, npm 10.9.9, Chromium 159, `gh` autenticado como `Openheimer-dev` e `nix`.
- **Ferramentas:** `gflow` dentro do sandbox falha com `interpretador incorreto` (caminho do Python do ambiente virtual não existe no sandbox). O MCP do Google Flow, por outro lado, responde.
- **Google Flow (MCP):**
  - `gflow_auth_status` → `authenticated`, perfil `mi-c-openheimer`.
  - `gflow_list_models` → modelos de imagem disponíveis: `NARWHAL` (Nano Banana 2.1, padrão), `GEM_PIX_2` (Nano Banana Pro, aposentadoria indicada em 2026-12-22), `HARBOR_SEAL` (Nano Banana 2 Lite) e `BELUGA_THINKING_MED` (Nano Banana 3).
  - O servidor está em **NO-SPEND**: a ferramenta de geração `gflow_generate_image` **não está registrada**; não há como gerar imagem pelo MCP sem o operador reiniciar o servidor sem `--no-spend`. Não tentei contornar essa política pelo CLI do host.
  - Não houve geração pelo Flow, portanto não há distribuição de imagens "por modelo" a registrar.
- **Tentativa de imagem de teste:** `generate_image` do ambiente (modelo `opencode/muse-image-2.0`, prompt de hero) falhou com `Invalid credential`. Nenhum arquivo foi salvo.
- **GitHub (MCP):** chamadas `get_me` e `create_repository` ao MCP abortaram repetidamente (`Tool execution interrupted`). Em vez de insistir, usei o `gh` do host via `flatpak-spawn`, autenticado como `Openheimer-dev`. Repositório privado criado pelo `gh` do host (na Fase 5 confirmado como `Openheimer-dev/nove-fios-malharia`; a primeira anotação deste diário citou `MIGUEL487/…` por engano e foi corrigida).
- **Cloudflare (MCP):** `accounts_list` respondeu; conta `Mi.c.openheimer@gmail.com's Account`, ID `3e8203b631fdf79386ff88d3170b97ff`.
- **Decisão de contingência para imagens:** como o Flow está bloqueado para geração e o gerador do ambiente falhou, o site usará fotografias reais de banco como stand-in (na prática, só Pexels foi usado), escolhidas por coerência de luz, paleta e tema. Os prompts completos e o plano de direção de arte ficam documentados em `docs/imagens.md` para que a produção no Flow possa ser feita quando o servidor for reiniciado sem `--no-spend`. Isso será declarado no README e no PDF.

## Fase 1 — Direção e plano

- Pesquisa de referência: homepages e páginas de Loro Piana, Brunello Cucinelli e Louis Vuitton (resultados de busca e conteúdo público), além do artigo "10 Minimalist Luxury Websites" (Typza). A home da Loro Piana expirou no fetch direto; a da Brunello retornou 403; usei os trechos públicos indexados e os princípios de editoração de luxo, sem copiar layout, textos, imagens ou padrões.
- Direção definida: ver `docs/direcao.md`.
- Plano de imagens e prompts: ver `docs/imagens.md`.

## Fase 2 — Implementação do site

- **Stack e arquitetura:** Vite 7 + JavaScript estático (sem framework), GSAP 3 + ScrollTrigger + Lenis. HTML pré-renderizado no build por plugin próprio (`noveFiosPrerender` em `vite.config.js`): injeta `renderApp()` e `renderThreadLayer()` nos marcadores `<!--app-header-->`, `<!--app-main-->`, `<!--app-footer-->` e `<!--thread-layer-->`; com JS desligado o conteúdo continua no HTML e `public/noscript.css` o exibe. Plugin `noveFiosNoRaw` remove `dist/images/raw` no `closeBundle` para os masters (≈9 MB) não irem ao deploy.
- **Conteúdo central:** `src/data/site.js` — marca, SEO, contatos, navegação, hero, manifesto, coleção (4 peças, 10 cores fictícias, tamanhos, preço/composição/cuidados placeholder, `buyUrl` em `exemplo.com`), close do ponto (3 etapas, 3 cores), processo (4 etapas), lookbook (4 itens), sobre, FAQ (6 perguntas), formulário e rodapé. Nenhum preço, composição, prazo, certificação, depoimento ou fato histórico foi inventado; o que não existia ficou entre `[...]`.
- **Design system:** `src/styles/tokens.css` (paleta paper/ink/moss/clay/sand/night, escala `clamp()`, durações e easings), `fonts.css` (fontes auto-hospedadas), `base.css`, `chrome.css`, `sections.css`.
- **Fontes:** Fraunces Variable (normal + itálico) e Manrope Variable em woff2 (subset latin/latin-ext, licença OFL), copiadas para `public/fonts/`.
- **Seções entregues:** carregador (fio SVG que tece a marca + palavra rotativa + barra/% reais), hero, manifesto + marquee CSS, coleção com seletor de cor em radio e crossfade, “O ponto de perto” (pin de 260% no desktop + zoom ×1,0→×1,42 + 3 etapas + troca de cor do close), “Do fio à peça” (4 etapas com imagem fixa e linha de progresso), lookbook com parallax por coluna, sobre com retrato em arco, FAQ em acordeão, contato (canais + formulário `mailto:` validado), rodapé escuro com wordmark gigante em SVG `aria-hidden`.
- **Movimento:** fio SVG desenhado pelo scroll (`stroke-dashoffset` ligado ao ScrollTrigger), revelações lentas por `opacity` e `clip-path`, troca de cor com crossfade, parallax no lookbook, marquee. Three.js foi descartado de propósito (não agregava ao fio 2D e criaria risco/peso).
- **Carregador:** overlay só na 1ª visita da sessão (`sessionStorage.nf-loader-seen`), mínimo 1,0 s, teto 1,8 s, saída de 0,6 s e failsafe inline em 2,8 s (CSS crítico em `public/critical.css`, script inline no `<head>`, `initLoader` em `src/main.js`). Em `prefers-reduced-motion` não aparece.
- **Acessibilidade:** `lang="pt-BR"`, skip link, foco visível 2 px, alvos ≥ 24 px, menu mobile com `inert` + focus trap (incluindo o botão Fechar) + Esc devolvendo o foco, `aria-live` para cor/tamanho/status, alts descritivos, `prefers-reduced-motion` desliga Lenis/GSAP/pin/parallax/marquee/loader.
- **Imagens:** 27 imagens no HTML em AVIF + WebP (480/960/1600), fallback JPG 960 e LQIP, geradas por `scripts/optimize-images.mjs` a partir dos masters em `public/images/raw/`; `<picture>` montado em `src/js/template.js` (`picture()`).

### Correções durante a implementação

- **Build Vite quebrava por causa do `#` em `Malharia #1`:** imports de CSS de `node_modules/@fontsource-variable/*` falhavam (o `#` virava fragmento). Fontes copiadas para `public/fonts/` e declaradas em `src/styles/fonts.css`; build passou.
- **Fontes sem carregar / textos com contraste baixo:** troca para `@font-face` local e ajuste de contraste em `.contact-form__note` e placeholders do formulário (apontados pelo axe).
- **Hierarquia de headings (h1 → h3) apontada pelo axe:** revelações com `autoAlpha` deixavam blocos com `visibility:hidden`; troca para `opacity` manteve o conteúdo na árvore de acessibilidade (0 violações depois).
- **`.hero__scroll` sem nome acessível:** passou a ter `aria-label="Descer para o manifesto"` e linha decorativa `aria-hidden`.
- **Alvos de toque < 24 px:** padding vertical / `min-height: 24px` em `.text-link`, `.hero__scroll` e links do rodapé.
- **Wordmark gigante do rodapé:** virou SVG com `viewBox` e `aria-hidden` para não gerar overflow nem quebra imprevisível.
- **Focus trap do menu mobile:** corrigido para circular entre botão Fechar e links (Tab e Shift+Tab).
- **Zoom do close pouco evidente:** pin alongado para 260% da viewport e `ZOOM = 0,42` (escala final ≈1,42) com legenda ×N.
- **Refresh triplo do ScrollTrigger:** consolidado em `scheduleRefresh` com debounce.
- **Timings do carregador:** após runs 2–3 estourarem 4 s, reduzidos para mínimo 1,0 s, teto 1,8 s, saída 0,6 s e failsafe 2,8 s.
- **Captura do carregador durante a medição (run 4, 6200 ms em mobile-390):** print movido para contexto próprio com atraso artificial do hero; trace trocado de `requestAnimationFrame` para `MutationObserver`, que registra a linha do tempo mesmo com a thread principal ocupada.
- **Capturas:** `scripts/capture-sections.mjs` gera 56 prints (`explicacao/prints/secao-*.jpg`) + `explicacao/secoes-manifest.json` em 1440×900 (desktop) e 390×844 (mobile). Blocos quase idênticos do rodapé foram deduplicados no PDF.
- **Porta de preview:** 4173 estava ocupada por outro projeto no host; preview e testes rodaram em `http://127.0.0.1:4174`.

### Execuções da suíte Playwright (`scripts/test-site.mjs`)

- Run 1: 89 PASS / 2 FAIL (falso negativo de imagens `loading="lazy"` ainda não carregadas) → teste passou a rolar até cada imagem e aguardar até 4 s.
- Run 2: 122/127 (2 estouros do loader, teclado do produto, focus trap, skip link) → correções aplicadas.
- Run 3: 123/127 (trace por rAF perdia o estado do loader; 4915 ms no laptop) → `MutationObserver` e novos timings.
- Run 4: 126/127 (6200 ms em mobile-390 por causa do print dentro da medição) → print em contexto separado.
- Run 5: 127/127.
- Run 6 (final, `2026-12-27T02:34:14Z`): **127/127**, 0 falhas — tempos do loader: mobile-360 2590 ms, mobile-390 2049 ms, tablet 2200 ms, laptop 3238 ms, desktop 2665 ms, paisagem 3008 ms, hero atrasado 2703 ms, JS bloqueado/failsafe 2925 ms; 2ª visita sem loader.

## Fase 3 — Imagens

- **Google Flow (MCP em NO-SPEND):** `gflow_list_models` listou `NARWHAL` (Nano Banana 2.1), `GEM_PIX_2` (Nano Banana Pro), `HARBOR_SEAL` (Nano Banana 2 Lite) e `BELUGA_THINKING_MED` (Nano Banana 3); a ferramenta de geração não está registrada nesse modo e a política do servidor foi respeitada. A tentativa com o `generate_image` do ambiente falhou com `Invalid credential`. **Nenhuma imagem foi gerada por IA.**
- **Stand-in:** fotografias reais do Pexels (licença gratuita), escolhidas por coerência de luz e tema, com masters em `public/images/raw/` (fora do git e do dist). `scripts/optimize-images.mjs` gerou os formatos AVIF/WebP/JPG + LQIP; variantes de cor (`serra-areia`, `serra-mel`, `bruma-carvao`, `manta-musgo`, `manta-argila`, `ponto-musgo`, `ponto-argila`) foram criadas por tratamento local no ImageMagick (mapa de tons) — não é a mesma peça fotografada em outras cores. Créditos em `public/images/CREDITS.md` e `docs/imagens.md`.
- **Limitação declarada:** duas modelos diferentes na série de produtos (bob escuro em 77602xx; cacheada em 69681xx), outras modelos em `sobre-retrato` e `look-3`. Os 21 prompts completos (P01–P21) e o DNA visual ficaram em `docs/imagens.md`, prontos para gerar no Flow quando o MCP reiniciar sem `--no-spend` (Nano Banana 3 como preferido, fallback Nano Banana 2.1).

## Fase 4 — Testes e acessibilidade

- `scripts/test-site.mjs`: 127 verificações (matriz de 6 viewports 360×800, 390×844, 768×1024, 1366×768, 1920×1080 e paisagem 844×390; rede lenta com hero atrasado em 9 s; JS bloqueado; interações desktop; mobile 390; reduced-motion desktop e mobile; teclado; console limpo). Resultado final 127/127 em `explicacao/testes-resultados.json`.
- `scripts/test-a11y.mjs` (axe-core 4.10, tags WCAG 2.0/2.1/2.2 A+AA + best-practice + checagens manuais) em 4 contextos (desktop/mobile × animação/reduced, FAQ aberta), executado em `2026-12-27T02:31:34Z`: **0 violações**, 49–50 passes e 2 itens incompletos por contexto (`aria-prohibited-attr` e `color-contrast` — o axe não conclui sozinho sobre texto em imagens/gradientes); 1 h1, hierarquia sem saltos, 0 controles sem nome, 0 alvos < 24 px, 0 imagens sem `alt`. Salvo em `explicacao/acessibilidade-resultados.json` + prints `a11y-desktop.png` e `a11y-mobile.png`.
- Revisão visual dos 56 prints de seção (desktop e mobile), incluindo loader, hero, ponto com zoom, estados de interação e fallbacks.

## Fase 5 — Deploy, verificação pública e entrega

- **Deploy:** `wrangler@4.177.0` instalado como devDependency; `wrangler.jsonc` com `name: nove-fios-malharia`, `compatibility_date: 2026-12-27`, `assets.directory: ./dist`, `html_handling: auto-trailing-slash`, `not_found_handling: none`. `npx wrangler deploy` publicou 148 assets (Version ID `b41a7ebe-e103-40c7-8563-aa2dbb4c3c2c`) em **https://nove-fios-malharia.mi-c-openheimer.workers.dev**. A sessão OAuth do wrangler precisou ser renovada durante a sessão.
- **`noindex`:** `public/robots.txt` (`User-agent: * / Disallow: /`), `<meta name="robots">` em `index.html` e `public/_headers` (`X-Robots-Tag: noindex, nofollow, noarchive` + headers de segurança + cache imutável para `/images/*` e `/assets/*`).
- **Verificação HTTP (curl):** `/` 200 com `x-robots-tag`, headers de segurança e meta robots; `robots.txt` 200 com `Disallow: /`; JS/CSS com hash 200 e `cache-control: public, max-age=31536000, immutable`; `/images/hero-1600.avif` 200 `image/avif`; `/images/raw/hero.jpg`, `/_headers` e rota inexistente → 404 com noindex.
- **`scripts/test-public.mjs`:** primeira execução deu 27/31 por falha da própria instrumentação — o `addInitScript` de trace lia `document.documentElement` antes de o DOM existir e lançava `TypeError: Cannot read properties of null (reading 'classList')`, o que também explicava `sawLoading:false`. Corrigido o init script (retorna via rAF enquanto `documentElement` é nulo) e reexecutado em `2026-12-27T02:38:59Z`: **31/31** em `https://nove-fios-malharia.mi-c-openheimer.workers.dev` (Chromium headless 1366×768 e 390×844; fontes, 9 seções, 27 imagens carregadas, console limpo, 0 requisições a terceiros, 0 rolagem lateral, 2ª visita sem loader). Resultado em `explicacao/deploy-resultado.json`; prints `publico-laptop-1366-topo.jpg` e `publico-mobile-390-topo.jpg`.
- **PDF explicativo:** `scripts/build-pdf.mjs` gera `explicacao/explicacao.pdf` (A4, 65 páginas, ≈8,3 MB) lendo os JSONs de resultado, o manifesto de prints, `docs/imagens.md`, `src/data/site.js`, `src/styles/tokens.css` e os tamanhos de `dist/`. Capa, sumário, visão geral, prints desktop e mobile, customização, 21 prompts completos + stand-in Pexels, o que foi feito, o que falta, erros e correções, testes e limites, checklist antes de vender e apêndice com as 127 verificações. Revisão visual do PDF pelo `pdfjs-dist` (pré-visualização em `tmp/`) apontou e corrigiu: rótulos da capa ilegíveis (herdavam fundo claro de `th`), números da primeira coluna quebrando em duas linhas (`overflow-wrap: anywhere` em `td` → `break-word` + `white-space: nowrap`), títulos de seção órfãos no pé da página (`break-after: avoid` em `.sec-desc`) e detalhes JSON crus na tabela de tempos do loader (formatados em texto legível).
- **Documentação:** `README.md` corrigido (Pexels, `src/main.js`, scripts `capture`/`test:public`, instruções de imagens e noindex); este diário completado.
- **O que não foi testado:** Safari/WebKit, Firefox, Edge, iOS/Android físicos, leitores de tela reais (NVDA/JAWS/VoiceOver/TalkBack), rede 3G/4G real, Lighthouse/Core Web Vitals, domínio customizado. O formulário não envia e-mail de verdade (`mailto:`), os links de compra são placeholders e não há pagamento/estoque/analytics.
\n