# Nove Fios — plano de imagens, prompts e status de execução

## 0. Status real (honesto)

- **Google Flow:** o MCP respondeu autenticado, mas está em modo **`--no-spend`**. A ferramenta de geração de imagem **não está registrada**; não houve geração pelo Flow. O CLI do host não foi usado para contornar essa política.
- **Gerador do ambiente:** uma tentativa com `generate_image` (`opencode/muse-image-2.0`, prompt P01) falhou com `Invalid credential`; nenhum arquivo foi salvo.
- **Consequência:** as imagens entregues no template são **fotografias reais de banco (Pexels)** usadas como stand-in editorial, com tratamento de cor local para variantes. Isso preserva a exigência de tricô real e permite avaliar o site, mas **não cumpre** a consistência de mesma modelo/peça gerada por IA nem substitui a produção no Flow.
- **O que fazer quando o Flow estiver disponível:** reiniciar o MCP sem `--no-spend`, gerar primeiro P01 (hero) como imagem-mestre de estilo, usar P01 como referência de estilo/modelo nas demais e P02/P05/P07/P09 como referência de peça nas variações de cor. Os prompts abaixo estão prontos para colar. Modelo sugerido: Nano Banana 3 (`BELUGA_THINKING_MED`) para closes e mãos; se o limite diário acabar, cair para Nano Banana 2.1 (`NARWHAL`, padrão). Registrar modelo por arquivo.
- **Modelos disponíveis no catálogo do Flow em 27/12/2026:** `NARWHAL` (Nano Banana 2.1, padrão), `GEM_PIX_2` (Nano Banana Pro, aposentadoria indicada em 2026-12-22), `HARBOR_SEAL` (Nano Banana 2 Lite) e `BELUGA_THINKING_MED` (Nano Banana 3).

## 1. DNA visual comum a todos os prompts

Fotografia editorial de moda com luz natural difusa de fim de tarde de inverno, suave e direcional, entrando por janela ampla; paleta terrosa de marfim, aveia, areia e mel, com pequeno acento de musgo profundo e barro; película 35 mm com grão fino, contraste baixo, sombras quentes, cor saturada de forma contida; ambiente de ateliê minimalista com parede de gesso quente e piso de madeira clara. Quando houver modelo: mulher asiática de cabelo bob castanho-escuro com franja, expressão serena, pele e mãos naturais. O tricô tem de parecer tricô de verdade: pontos visíveis, laçadas volumosas, nervuras suaves e caimento macio — nunca alfaiataria, cetim, couro ou tecido liso. Sem texto, logotipo, marca-d'água, padrões gráficos ou objetos de marca.

## 2. Tabela de plano

> As proporções são as do enquadramento final no layout. No Flow, usar a proporção mais próxima do menu (16:9, 4:5, 3:4, 1:1) e recortar no build. Os arquivos finais entregues hoje estão em `public/images/` em AVIF/WebP (480/960/1600 px).

| Arquivo final (base) | Seção | Posição | Desktop / mobile | Animação | Prompt |
| --- | --- | --- | --- | --- | --- |
| `hero` | Hero | Fundo full-bleed; modelo à direita, texto à esquerda | 16:9 (cover de retrato) / 2:3 | `scale(1.08→1)` na entrada; leve parallax; fio SVG por cima | **P01** |
| `serra-aveia` | Coleção, cartão 01 | Foto principal do Suéter Serra, cor Aveia | 4:5 / 4:5 | Revelação com máscara; hover `scale(1.03)` | **P02** |
| `serra-areia` | Coleção, cartão 01 | Variante de cor Areia | 4:5 / 4:5 | Crossfade de 0,55 s ao trocar a cor | **P03** |
| `serra-mel` | Coleção, cartão 01 | Variante de cor Mel | 4:5 / 4:5 | Crossfade de 0,55 s ao trocar a cor | **P04** |
| `orvalho-marfim` | Coleção, cartão 02 | Foto principal do Cardigã Orvalho, cor Marfim | 4:5 / 4:5 | Revelação com máscara; hover | **P05** |
| `orvalho-aveia` | Coleção, cartão 02 | Variante de cor Aveia | 4:5 / 4:5 | Crossfade ao trocar a cor | **P06** |
| `bruma-areia` | Coleção, cartão 03 | Foto principal do Cachecol Bruma, cor Areia | 4:5 / 4:5 | Revelação com máscara; hover | **P07** |
| `bruma-carvao` | Coleção, cartão 03 | Variante de cor Carvão | 4:5 / 4:5 | Crossfade ao trocar a cor | **P08** |
| `manta-aveia` | Coleção, cartão 04 | Manta Silêncio dobrada, cor Aveia | 4:5 / 4:5 | Revelação com máscara; hover | **P09** |
| `manta-musgo` | Coleção, cartão 04 | Variante de cor Musgo | 4:5 / 4:5 | Crossfade ao trocar a cor | **P10** |
| `manta-argila` | Coleção, cartão 04 | Variante de cor Argila | 4:5 / 4:5 | Crossfade ao trocar a cor | **P11** |
| `ponto-aveia` | O ponto de perto; Do fio à peça (etapa 03) | Macro central do tricô, cor Aveia | 3:4 / 4:5 | Zoom `scale(1→1.28)` com pin; crossfade de cor | **P12** |
| `ponto-musgo` | O ponto de perto | Macro, cor Musgo | 3:4 / 4:5 | Crossfade ao trocar a cor | **P13** |
| `ponto-argila` | O ponto de perto | Macro, cor Argila | 3:4 / 4:5 | Crossfade ao trocar a cor | **P14** |
| `fio-novelo` | Do fio à peça, etapa 01 | Imagem ativa à direita do trilho | 4:3 / 4:3 | Crossfade ao entrar na etapa; revelação | **P15** |
| `fio-detalhe` | Do fio à peça, etapa 02; detalhe na Coleção | Punho e agulhas em close | 3:4 / 4:5 | Revelação por clip-path; parallax curto | **P16** |
| `look-1` | Lookbook, bloco 01 | Coluna esquerda, alta | 3:4 / 4:5 | Parallax `yPercent -8→8` | **P17** |
| `look-2` | Lookbook, bloco 02 / etapa 04 | Coluna central, deslocada para baixo | 4:5 / 4:5 | Parallax oposto `+10→-10` | **P18** |
| `look-3` | Lookbook, bloco 03 | Coluna direita, costas em luz de janela | 4:5 / 4:5 | Parallax `yPercent -6→6` | **P19** |
| `look-4` | Lookbook, bloco 04 | Bloco horizontal menor | 1:1 / 4:5 | Revelação e parallax curto | **P20** |
| `sobre-retrato` | Sobre | Retrato em janela em arco, coluna esquerda | 3:4 / 4:5 | Revelação por clip-path | **P21** |

## 3. Prompts completos

> Todos começam com o DNA visual da seção 1. Os prompts estão em inglês porque os modelos de imagem respondem melhor assim. Para o Flow, usar “sem texto” também como negative prompt quando houver campo.

### P01 — `hero` (imagem-mestre de estilo e modelo)

```text
Wide 3:2 landscape editorial luxury knitwear campaign photograph. A woman in her early thirties, Asian, dark brown chin-length bob with soft fringe, serene expression, sits in three-quarter profile on a low sculptural oak stool beside a tall window in a quiet atelier with warm limewash plaster walls and pale oak floor. She wears an oversized oatmeal-beige chunky hand-knit mock-neck sweater with clearly visible ribbed stitches, generous soft drape and slightly long sleeves, with wide cream trousers. Late-afternoon winter daylight diffuses through sheer linen curtains, soft warm shadows. Subject on the right third, generous empty negative space on the left for typography. 50mm lens, shallow depth of field, subtle 35mm film grain, muted warm earthy palette of ivory, oatmeal and sand with a tiny deep olive accent, restrained luxury editorial mood. Realistic hands, skin texture and knit loops. The garment must read unmistakably as soft hand-knitted tricot, never tailored fabric, satin, leather or smooth jersey. No text, no logos, no watermark, no jewelry.
```

### P02 — `serra-aveia`

```text
Vertical 4:5 editorial knitwear look. The same Asian woman with dark brown bob and fringe from the master image stands against a warm oatmeal plaster studio wall, torso up, softly hugging herself with both arms so the sleeves bunch around her wrists. She wears an oversized oatmeal-beige chunky hand-knit mock-neck sweater with thick visible stitches and soft ribbing at collar and cuffs; the knit looks plush, tactile and relaxed. Soft late-afternoon window light from camera left, warm beige palette, fine 35mm film grain, 85mm lens, shallow depth of field, quiet luxury mood. Natural hands and skin. Unmistakably hand-knitted tricot, never tailoring, satin, leather or smooth fabric. No text, no logos, no watermark.
```

### P03 — `serra-areia`

```text
Vertical 4:5 editorial knitwear look. The same Asian woman with dark brown bob and fringe from the master image, in side profile facing left against a warm cream plaster wall, calm gaze lowered. She wears the same oversized chunky hand-knit mock-neck sweater, now in a warmer sand-beige yarn; clearly visible soft stitch structure, thick cuffs falling over her hands, generous drape. Late-afternoon window light from camera right, gentle warm shadows, fine 35mm film grain, 85mm lens, shallow depth of field, muted earthy palette. Natural profile, hands and skin. Unmistakably hand-knitted tricot, never tailoring, satin, leather or smooth fabric. No text, no logos, no watermark.
```

### P04 — `serra-mel`

```text
Vertical 4:5 editorial knitwear look. The same Asian woman with dark brown bob and fringe from the master image, leaning slightly toward the camera with one arm raised above her head, relaxed and quietly playful, standing against a warm honey-beige plaster wall. She wears the same oversized chunky hand-knit mock-neck sweater, now in a toast-honey yarn with clearly visible stitches, soft ribbed cuffs and loose drape around the raised arm. Late-afternoon window light, warm soft shadows, fine 35mm film grain, 85mm lens, shallow depth of field, restrained earthy palette. Natural face, hands and skin. Unmistakably hand-knitted tricot, never tailoring, satin, leather or smooth fabric. No text, no logos, no watermark.
```

### P05 — `orvalho-marfim`

```text
Vertical 4:5 editorial lifestyle photograph. A woman with voluminous natural curly light-brown hair sits curled in a deep forest-green velvet armchair beside a tall wooden-framed window, reading an open book, unaware of the camera. She wears a long ivory hand-knit cardigan with a soft ribbed collar, patch pockets, large textured stitches and a relaxed, enveloping fit, over a matching knit lounge set. Soft winter daylight through the window, pale linen curtains, warm ivory and sand palette with the green chair as the single deep accent. 50mm lens, shallow depth of field, subtle 35mm film grain, calm poetic mood. Natural hands and skin. The cardigan must clearly be chunky hand-knitted tricot with visible loops and soft drape, never a tailored coat, satin, leather or smooth fabric. No text, no logos, no watermark.
```

### P06 — `orvalho-aveia`

```text
Vertical 4:5 editorial lifestyle photograph. The same curly-haired woman from the previous image sits in the same forest-green armchair by the tall window, now facing the camera with a soft closed-mouth smile, holding a small cup and saucer. She wears the same long hand-knit cardigan with ribbed collar and big textured stitches, now in a pale oat-beige yarn, over a matching knit set. Soft winter daylight, pale linen curtains, warm ivory and sand palette with deep green accent. 50mm lens, shallow depth of field, subtle 35mm film grain. Natural face, hands and skin. Unmistakably chunky hand-knitted tricot, never tailoring, satin, leather or smooth fabric. No text, no logos, no watermark.
```

### P07 — `bruma-areia`

```text
Vertical 4:5 editorial detail portrait. An Asian woman with long dark hair, face mostly hidden by a voluminous hand-knit scarf in natural undyed beige-grey wool, wraps both hands around the scarf at her chest, wearing a crisp white shirt underneath. The scarf is wrapped high around the neck and shoulders, oversized, sculptural, with giant visible stockinette and rib stitches, fuzzy halo and soft folds. Soft late-afternoon window light from the left, dark grey-blue curtain background, warm neutral palette, 85mm lens, shallow depth of field, fine 35mm film grain, intimate quiet luxury mood. Natural hands, no rings, no nail art. Unmistakably soft hand-knitted tricot, never satin, leather or fleece. No text, no logos, no watermark.
```

### P08 — `bruma-carvao`

```text
Vertical 4:5 editorial detail portrait. The same composition as the previous image: a woman with long dark hair, face mostly hidden, wraps both hands around an oversized voluminous hand-knit scarf in deep charcoal wool, over a white shirt. Giant visible stitches, fuzzy halo, sculptural folds around neck and shoulders. Soft late-afternoon window light from the left, dark grey-blue curtain background, restrained palette of charcoal, white and warm grey, 85mm lens, shallow depth of field, fine 35mm film grain. Natural hands, no jewelry. Unmistakably soft hand-knitted tricot, never satin, leather or fleece. No text, no logos, no watermark.
```

### P09 — `manta-aveia`

```text
Vertical 4:5 still-life editorial photograph, slightly overhead. A thick hand-knit throw blanket in oatmeal-ivory wool, loosely folded and twisted into soft sculptural folds on a bed of rumpled ivory linen sheets. Oversized chunky rib stitches and cable relief are clearly visible, with plush yarn loops, a soft fuzzy halo and natural drape. Soft late-afternoon window light from the upper left, gentle shadows, warm ivory and sand palette, 50mm lens, shallow depth of field, fine 35mm film grain. The object must read unmistakably as hand-knitted tricot, never a woven blanket, satin, leather or smooth fabric. No props with text, no labels, no logos, no watermark.
```

### P10 — `manta-musgo`

```text
Vertical 4:5 still-life editorial photograph, slightly overhead. The same composition as the oatmeal throw: a thick hand-knit throw blanket loosely folded and twisted into soft sculptural folds on rumpled ivory linen. This version is in a muted deep moss-green wool; oversized chunky rib stitches and cable relief, plush loops, soft fuzzy halo and natural drape. Soft late-afternoon window light from the upper left, gentle shadows, muted earthy palette, 50mm lens, shallow depth of field, fine 35mm film grain. Unmistakably hand-knitted tricot, never a woven blanket, satin, leather or smooth fabric. No labels, no logos, no watermark.
```

### P11 — `manta-argila`

```text
Vertical 4:5 still-life editorial photograph, slightly overhead. The same composition: a thick hand-knit throw blanket loosely folded and twisted into sculptural folds on rumpled ivory linen. This version is in warm clay-terracotta wool; oversized chunky rib stitches and cable relief, plush loops, soft fuzzy halo and natural drape. Soft late-afternoon window light from the upper left, gentle shadows, warm earthy palette, 50mm lens, shallow depth of field, fine 35mm film grain. Unmistakably hand-knitted tricot, never a woven blanket, satin, leather or smooth fabric. No labels, no logos, no watermark.
```

### P12 — `ponto-aveia` (close do ponto)

```text
Extreme macro editorial still-life photograph of real hand-knitted wool fabric in natural oatmeal-ivory, filling the entire vertical 3:4 frame. Intricate cable-knit relief with visible individual V-shaped stitches, braided crossings and ribbed valleys, plush yarn fibers and a soft fuzzy halo, gentle folds creating light and shadow. Raking late-afternoon window light from the upper left reveals the texture; soft falloff into the corners; warm neutral palette. 100mm macro lens, focus plane on the central cable, shallow depth of field at the edges, fine 35mm film grain, high-end textile catalog quality. Unmistakably knitted yarn, not woven fabric, lace, satin, leather or printed texture. No needles, no labels, no text, no logos.
```

### P13 — `ponto-musgo` (close do ponto)

```text
Extreme macro editorial still-life photograph of the same real hand-knitted cable fabric and composition as the oatmeal version, filling the vertical 3:4 frame, now in muted deep moss-green wool. Visible V-shaped stitches, braided cable crossings, ribbed valleys, plush yarn fibers and fuzzy halo, gentle folds. Raking late-afternoon window light from upper left reveals the relief; warm soft shadows; 100mm macro lens, focus on central cable, shallow edge falloff, fine 35mm film grain. Unmistakably knitted yarn, never woven fabric, satin, leather or printed texture. No labels, no text, no logos.
```

### P14 — `ponto-argila` (close do ponto)

```text
Extreme macro editorial still-life photograph of the same real hand-knitted cable fabric and composition, filling the vertical 3:4 frame, now in warm clay-terracotta wool. Visible V-shaped stitches, braided cable crossings, ribbed valleys, plush fibers and fuzzy halo, gentle folds. Raking late-afternoon window light from upper left; warm soft shadows; 100mm macro lens, focus on central cable, shallow edge falloff, fine 35mm film grain. Unmistakably knitted yarn, never woven fabric, satin, leather or printed texture. No labels, no text, no logos.
```

### P15 — `fio-novelo` (do fio à peça)

```text
Horizontal 4:3 editorial still-life photograph, top-down view. On a cream waffle-textured linen cloth, a round rustic wooden board holds two hand-wound balls of natural undyed wool yarn in oatmeal and taupe; a pair of natural hands enters from the right, holding wooden knitting needles and a small knitted swatch in progress, with a loose strand of yarn curling across the cloth. Soft late-afternoon window light from the left, gentle natural shadows, warm earthy palette, 50mm lens, shallow depth of field, fine 35mm film grain. Realistic hands with natural skin and short nails. Unmistakably soft hand-knitted tricot and real yarn, never satin, leather or synthetic look. No labels, no text, no logos, no watermark.
```

### P16 — `fio-detalhe` (detalhe de punho e ponto)

```text
Vertical 3:4 editorial detail photograph, cropped from shoulder to hip, no face. The same Asian woman from the master image wears an oversized oatmeal-beige chunky hand-knit sweater and a fluid champagne satin skirt. Focus on the long sleeve falling over her hand and the ribbed cuff, with individual knit stitches, plush yarn and soft folds clearly visible; one hand lightly pinches the cuff. Warm honey-beige plaster wall behind. Soft late-afternoon window light from the right, gentle shadow, 85mm lens, shallow depth of field, fine 35mm film grain. Natural hand and skin. Sweater must read unmistakably as hand-knitted tricot, never satin, leather, tailoring or smooth jersey. No text, no logos, no watermark.
```

### P17 — `look-1`

```text
Vertical 3:4 editorial fashion photograph. The same Asian woman with dark brown bob and fringe from the master image stands against a warm honey-beige plaster wall, both arms lifted gracefully above her head, elbows framing her face, eyes looking calmly into the lens. She wears the oversized chunky hand-knit mock-neck sweater in toast-beige with soft ribbed cuffs and clearly visible loops. Soft late-afternoon window light from the left, warm muted palette, 85mm lens, subtle 35mm film grain, shallow depth of field, serene sculptural mood. Natural hands, face and skin. Unmistakably hand-knitted tricot, never tailoring, satin, leather or smooth fabric. No text, no logos, no watermark.
```

### P18 — `look-2`

```text
Vertical 4:5 editorial fashion photograph. The same Asian woman with dark brown bob and fringe from the master image sits on the floor against a warm sand plaster wall, one knee raised, torso leaning gently sideways, head tilted down in a quiet introspective pose. She wears the oversized chunky hand-knit mock-neck sweater in oatmeal-beige with clearly visible ribbed stitches and soft cuffs, with ivory wide-leg trousers. Late-afternoon window light from the right creates a soft elongated shadow on the wall, warm neutral palette, 50mm lens, subtle 35mm film grain, shallow depth of field. Natural hands, face and skin. Unmistakably hand-knitted tricot, never tailoring, satin, leather or smooth fabric. No text, no logos, no watermark.
```

### P19 — `look-3`

```text
Vertical 4:5 editorial fashion photograph, view from behind. A woman with a short blonde bob stands at a window in an old apartment, seen from the back, one arm raised above her head as she rests her hand on the window frame. She wears an oversized hand-knit cardigan in warm oatmeal wool that falls open across her bare upper back, its chunky ribbed knit and long sleeves clearly visible, soft and enveloping. Strong but diffused winter sunlight from the window sculpts the knit texture and the wall, warm beige and shadow palette with a deep blue-grey accent at right, 50mm lens, subtle 35mm film grain, intimate poetic editorial mood. No face visible. Unmistakably chunky hand-knitted tricot, never tailoring, satin, leather or smooth fabric. No text, no logos, no watermark.
```

### P20 — `look-4`

```text
Square 1:1 editorial fashion detail photograph, cropped from waist to mid-thigh, no face. The same Asian woman with dark brown bob from the master image stands in three-quarter view against a warm honey-beige plaster wall, wearing the oversized chunky hand-knit mock-neck sweater in oatmeal-beige with white wide-leg denim trousers. The image focuses on the soft ribbed hem of the sweater, the thick knit texture and the relaxed drape over the waistband; one hand rests in the pocket. Late-afternoon window light from the left, gentle shadows, warm neutral palette, 85mm lens, fine 35mm film grain, shallow depth of field. Unmistakably hand-knitted tricot, never tailoring, satin, leather or smooth fabric. No text, no logos, no watermark.
```

### P21 — `sobre-retrato`

```text
Vertical 3:4 editorial portrait. A woman with a short light-brown bob and calm, direct gaze stands in three-quarter profile inside a historic arched window alcove with weathered pale plaster walls, wearing a chunky hand-knit sweater in mushroom-beige with clearly visible stitches around the high collar and shoulder. Cool soft winter daylight from the arched window wraps her face and the knit; muted warm-grey and beige palette, 85mm lens, shallow depth of field, subtle 35mm film grain, contemplative quiet-luxury mood. Natural eyes, skin and hair, no retouching plastic look. Unmistakably hand-knitted tricot, never tailored fabric, satin or leather. No text, no logos, no watermark.
```

## 4. O que foi entregue no lugar (stand-in de banco)

As imagens abaixo são fotos reais do Pexels, licença Pexels (uso gratuito, sem atribuição obrigatória; crédito mantido por cortesia), baixadas em 27/12/2026 e otimizadas localmente. As variantes de cor (`serra-*` são fotos distintas da mesma série; `bruma-carvao`, `manta-aveia`, `manta-musgo`, `ponto-aveia`, `ponto-musgo`, `ponto-argila`) foram tratadas com mapa de tons no ImageMagick para simular a troca de cor do fio.

| Arquivo final | Origem Pexels | Página |
| --- | --- | --- |
| `hero`, `serra-areia` | Pexels #7760234 — “A Woman Wearing a Beige Knitted Sweater” | https://www.pexels.com/photo/7760234/ |
| `serra-aveia` | Pexels #7760233 | https://www.pexels.com/photo/7760233/ |
| `serra-mel`, `look-1` | Pexels #7760239 — “A Woman in Beige Knit Sweater” | https://www.pexels.com/photo/7760239/ |
| `orvalho-marfim` | Pexels #6968198 — “Woman in Beige Sweater and Pants Sitting on Gray Couch while Reading a Book” | https://www.pexels.com/photo/6968198/ |
| `orvalho-aveia` | Pexels #6968191 | https://www.pexels.com/photo/6968191/ |
| `bruma-areia` | Pexels #5709931 — “A Woman in White Dress and Beige Knitted Sweater” (descrição da página: mulher envolta em cachecol de tricô) | https://www.pexels.com/photo/5709931/ |
| `bruma-carvao` | Derivado de #5709931 (tratamento P&B quente) | — |
| `manta-argila` | Pexels #14641423 — “A Close-Up Shot of a Knitted Sweater” | https://www.pexels.com/photo/14641423/ |
| `manta-aveia`, `manta-musgo` | Derivados de #14641423 (mapa de tons) | — |
| `fio-novelo` | Pexels #5709866 — “Person Holding Knitting Needles with Yarn” | https://www.pexels.com/photo/5709866/ |
| `fio-detalhe` | Pexels #7760231 — “Side View of a Person in a Knitted Sweater” | https://www.pexels.com/photo/7760231/ |
| `look-2` | Pexels #7760237 | https://www.pexels.com/photo/7760237/ |
| `look-3` | Pexels #9311992 — “Back View of Person Wearing Beige Knitted Cardigan” | https://www.pexels.com/photo/9311992/ |
| `look-4` | Pexels #7760232 | https://www.pexels.com/photo/7760232/ |
| `sobre-retrato` | Pexels #6317838 — “Woman Wearing Beige Knitted Sweater” | https://www.pexels.com/photo/6317838/ |
| `ponto-aveia` | Pexels #6757412 — “Close-up of a Sweater Fabric” | https://www.pexels.com/photo/6757412/ |
| `ponto-musgo`, `ponto-argila` | Derivados de #6757412 (mapa de tons) | — |

**Inconsistências conhecidas do stand-in:** há duas modelos diferentes (a modelo de bob escuro na série 77602xx e a mulher de cabelo cacheado na série 69681xx; a modelo de perfil em `sobre-retrato` e a modelo de costas em `look-3` são outras). As peças de cor variam por tratamento de imagem, não são a mesma peça fotografada em cores diferentes. Isso é aceitável como demonstração visual, mas deve ser substituído na produção final.
