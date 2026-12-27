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
- **GitHub (MCP):** chamadas `get_me` e `create_repository` ao MCP abortaram repetidamente (`Tool execution interrupted`). Em vez de insistir, usei o `gh` do host via `flatpak-spawn`, autenticado como `Openheimer-dev`. Repositório privado `MIGUEL487/nove-fios-malharia` criado.
- **Cloudflare (MCP):** `accounts_list` respondeu; conta `Mi.c.openheimer@gmail.com's Account`, ID `3e8203b631fdf79386ff88d3170b97ff`.
- **Decisão de contingência para imagens:** como o Flow está bloqueado para geração e o gerador do ambiente falhou, o site usará fotografias reais de banco (licenças Unsplash/Pexels) como stand-in, escolhidas por coerência de luz, paleta e tema. Os prompts completos e o plano de direção de arte ficam documentados em `docs/imagens.md` para que a produção no Flow possa ser feita quando o servidor for reiniciado sem `--no-spend`. Isso será declarado no README e no PDF.

## Fase 1 — Direção e plano

- Pesquisa de referência: homepages e páginas de Loro Piana, Brunello Cucinelli e Louis Vuitton (resultados de busca e conteúdo público), além do artigo "10 Minimalist Luxury Websites" (Typza). A home da Loro Piana expirou no fetch direto; a da Brunello retornou 403; usei os trechos públicos indexados e os princípios de editoração de luxo, sem copiar layout, textos, imagens ou padrões.
- Direção definida: ver `docs/direcao.md`.
- Plano de imagens e prompts: ver `docs/imagens.md`.

