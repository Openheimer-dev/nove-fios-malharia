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
3. **Imagens:** substitua os arquivos em `public/images/` mantendo os nomes ou atualize os caminhos no catálogo.
4. **Links de compra:** troque `buyUrl` de cada produto e variante em `src/data/site.js` (o placeholder atual aponta para `https://exemplo.com/comprar/...`).
5. **Formulário:** o formulário abre o cliente de e-mail com a mensagem preenchida (`mailto:`). Para usar um endpoint real, altere `contact.formEndpoint` em `src/data/site.js` e o handler em `src/js/main.js`.
6. **Dados legais:** razão social, CNPJ, endereço e políticas estão como placeholders no rodapé e nas perguntas frequentes.

## Imagens e créditos

As imagens deste template são fotografias de banco (Unsplash/Pexels) usadas como stand-in até a produção fotográfica da marca, porque o servidor Google Flow estava em modo `--no-spend` e o gerador de imagens do ambiente retornou `Invalid credential`. Créditos e origens estão em `docs/imagens.md` e `public/images/CREDITS.md`. **Substitua por fotografia própria antes de vender o site a um cliente.**

## Limites conhecidos

- Nenhum pagamento, carrinho ou estoque real está integrado.
- O formulário usa `mailto:`; não há envio transacional.
- O PDF explicativo registra exatamente o que foi testado e o que não foi.
