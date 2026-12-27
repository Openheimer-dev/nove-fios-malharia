# Nove Fios — template de site para malharia

Template editorial de página única para uma malharia **fictícia** chamada **Nove Fios**. O projeto vende a sensação de toque, caimento e acabamento do tricô com fotografia grande, tipografia fina, bastante respiro e animações lentas.

> **Template privado e `noindex`.** Nove Fios é uma marca inventada para demonstração. Textos institucionais, composição, preços, prazos e contatos usam placeholders `[...]` onde não seria honesto inventar dados.

## O que está aqui

- Site estático (Vite + GSAP + ScrollTrigger + Lenis), sem backend.
- Conteúdo centralizado em `src/data/site.js` (marca, textos, catálogo, cores, tamanhos, links, contatos e perguntas frequentes).
- Imagens otimizadas em AVIF e WebP em `public/images/`.
- Documentação de direção de arte em `docs/direcao.md` e plano de imagens/prompts em `docs/imagens.md`.
- Diário de bordo em `explicacao/diario.md` e explicação final em `explicacao/explicacao.pdf`.

## Rodando localmente

Requer Node.js 20+.

```bash
npm install
npm run dev
```

Build de produção:

```bash
npm run build
npm run preview
```

## Publicação

O projeto é publicado na Cloudflare Workers com static assets (`wrangler.jsonc`). O deploy gera uma URL `*.workers.dev` com `X-Robots-Tag: noindex` e `robots.txt` bloqueando indexação.

```bash
npm run build
npx wrangler deploy
```

## Onde customizar

1. **Marca, textos, produtos e contatos:** `src/data/site.js`.
2. **Cores e fontes:** `src/styles/tokens.css`.
3. **Imagens:** coloque os masters em `public/images/raw/` (ignorado pelo git e removido do `dist`) com os nomes-base listados em `scripts/optimize-images.mjs` e rode `npm run images && npm run build`. O HTML usa os nomes-base de `site.js` e monta `<picture>` com AVIF/WebP + LQIP + fallback JPG.
4. **Links de compra:** troque `buyUrl` de cada produto em `src/data/site.js` (o placeholder atual aponta para `https://exemplo.com/comprar/...` e recebe `?cor=<id>&tamanho=<tamanho>`).
5. **Formulário:** o formulário é demonstrativo e abre o cliente de e-mail com a mensagem preenchida (`mailto:`). Não há backend nem envio transacional; para usar um endpoint real, substitua o trecho de `initForm()` em `src/main.js` que monta o `mailto:` por um `fetch` e ajuste `contact.formNote` em `src/data/site.js`.
6. **Dados legais:** razão social, CNPJ, endereço e políticas estão como placeholders no rodapé e nas perguntas frequentes.
7. **`noindex`:** está em três lugares — `index.html` (`<meta name="robots">`), `public/robots.txt` e `public/_headers` (`X-Robots-Tag`). Remova os três antes de publicar para um cliente.

## Verificações e documentação

```bash
npm run build
npm run preview                       # http://127.0.0.1:4173 (use BASE_URL se a porta estiver ocupada)
npm run test                          # 127 verificações Playwright → explicacao/testes-resultados.json
npm run test:a11y                     # axe-core em 4 contextos → explicacao/acessibilidade-resultados.json
npm run capture                       # 56 prints de seção → explicacao/secoes-manifest.json + explicacao/prints/
PUBLIC_URL=https://seu-dominio npm run test:public   # verifica o domínio publicado
npm run pdf                           # gera explicacao/explicacao.pdf a partir dos resultados acima
```

Os scripts de teste aceitam `CHROMIUM_PATH` (padrão `/home/open/.nix-profile/bin/chromium`), `BASE_URL` (padrão `http://127.0.0.1:4173`), `SHOTS_DIR` e `SKIP_WRITE=1` (não regrava o JSON).

## Imagens e créditos

As imagens deste template são fotografias de banco do **Pexels** (licença gratuita, sem atribuição obrigatória) usadas como stand-in — com variantes de cor geradas por tratamento local no ImageMagick — até a produção fotográfica da marca. Isso aconteceu porque o servidor Google Flow estava em modo `--no-spend` (ferramenta de geração não registrada) e o gerador de imagens do ambiente retornou `Invalid credential`. Créditos e origens estão em `docs/imagens.md` e `public/images/CREDITS.md`. **Substitua por fotografia própria (ou pelas imagens geradas com os prompts de `docs/imagens.md`) antes de vender o site a um cliente.**

## Limites conhecidos

- Nenhum pagamento, carrinho ou estoque real está integrado.
- O formulário usa `mailto:`; não há envio transacional.
- Testes automatizados rodaram apenas em Chromium headless (Linux); Safari/WebKit, Firefox, aparelhos físicos e leitores de tela reais não foram testados.
- O PDF explicativo (`explicacao/explicacao.pdf`) registra exatamente o que foi testado e o que não foi.
