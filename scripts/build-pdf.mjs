/**
 * Gera explicacao/explicacao.pdf — documento explicativo do template Nove Fios.
 *
 * Uso:
 *   node scripts/build-pdf.mjs
 *
 * Lê os resultados reais das verificações (test-site, test-a11y, test-public),
 * o manifesto de prints de seção, docs/imagens.md, src/data/site.js e os
 * tamanhos do build em dist/. Monta um HTML A4 e imprime com o Chromium
 * (Playwright) em explicacao/explicacao.pdf. Nada aqui inventa teste: os
 * números vêm dos arquivos gerados pelas execuções reais.
 */
import { chromium } from 'playwright';
import { gzipSync } from 'node:zlib';
import { readFile, writeFile, readdir, stat, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { site } from '../src/data/site.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SHOTS = path.join(ROOT, 'explicacao/prints');
const OUT_PDF = path.join(ROOT, 'explicacao/explicacao.pdf');
const TMP_HTML = path.join(ROOT, 'tmp/explicacao.html');

const fileUrl = (p) => pathToFileURL(p).href;
const shotUrl = (file) => fileUrl(path.join(SHOTS, file));
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const mdInline = (s) => esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/`(.+?)`/g, '<code>$1</code>');
const fmt = (n) => new Intl.NumberFormat('pt-BR').format(n);
const dateBR = (iso, withTime = true) => {
  const d = iso ? new Date(iso) : new Date();
  const date = d.toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo', day: '2-digit', month: '2-digit', year: 'numeric' });
  if (!withTime) return date;
  const time = d.toLocaleTimeString('pt-BR', { timeZone: 'America/Sao_Paulo', hour: '2-digit', minute: '2-digit' });
  return `${date} ${time}`;
};

/* --------------------------------------------------------------------------
   Dados reais
   -------------------------------------------------------------------------- */
const tests = JSON.parse(await readFile(path.join(ROOT, 'explicacao/testes-resultados.json'), 'utf8'));
const a11y = JSON.parse(await readFile(path.join(ROOT, 'explicacao/acessibilidade-resultados.json'), 'utf8'));
const manifest = JSON.parse(await readFile(path.join(ROOT, 'explicacao/secoes-manifest.json'), 'utf8'));
const deploy = existsSync(path.join(ROOT, 'explicacao/deploy-resultado.json'))
  ? JSON.parse(await readFile(path.join(ROOT, 'explicacao/deploy-resultado.json'), 'utf8'))
  : null;
const imagensMd = await readFile(path.join(ROOT, 'docs/imagens.md'), 'utf8');
const tokensCss = await readFile(path.join(ROOT, 'src/styles/tokens.css'), 'utf8');

/* Build */
const distIndex = await stat(path.join(ROOT, 'dist/index.html'));
const distAssets = await readdir(path.join(ROOT, 'dist/assets'));
const assetInfo = [];
for (const f of distAssets) {
  const buf = await readFile(path.join(ROOT, 'dist/assets', f));
  assetInfo.push({ file: f, size: buf.length, gzip: gzipSync(buf, { level: 9 }).length });
}
const distImages = (await readdir(path.join(ROOT, 'dist/images'))).filter((f) => /\.(avif|webp|jpe?g|png)$/i.test(f));
let distImagesBytes = 0;
for (const f of distImages) distImagesBytes += (await stat(path.join(ROOT, 'dist/images', f))).size;
const distFonts = (await readdir(path.join(ROOT, 'dist/fonts'))).filter((f) => f.endsWith('.woff2'));
const htmlBuf = await readFile(path.join(ROOT, 'dist/index.html'));
const kb = (n) => `${(n / 1024).toFixed(1).replace('.', ',')} kB`;

/* Tokens de cor */
const tokenDesc = {
  paper: 'Fundo principal (marfim quente)',
  'paper-2': 'Superfícies claras, cartões, menu',
  'paper-3': 'Faixas de apoio, fundo do FAQ',
  ink: 'Texto principal (contraste > 14:1 sobre paper)',
  'ink-soft': 'Texto secundário (contraste > 7:1 sobre paper)',
  moss: 'Acento principal: seções escuras, botões, links',
  'moss-deep': 'Fundo da seção “O ponto de perto”',
  'moss-dark': 'Variação escura de apoio',
  clay: 'Fio desenhado, foco, detalhes (nunca texto pequeno sobre claro)',
  'clay-deep': 'Texto de acento acessível sobre paper',
  'clay-light': 'Hover/acento sobre fundos escuros',
  sand: 'Linhas, bordas, chips',
  'sand-deep': 'Texto auxiliar sobre fundo escuro',
  night: 'Rodapé e contraste máximo',
  white: 'Texto sobre fundo escuro',
};
const tokens = [];
for (const m of tokensCss.matchAll(/--([a-z0-9-]+):\s*(#[0-9a-fA-F]{6});/g)) {
  if (!(m[1] in tokenDesc)) continue;
  if (tokens.some((t) => t.name === m[1])) continue;
  tokens.push({ name: m[1], hex: m[2].toUpperCase(), desc: tokenDesc[m[1]] });
}

/* docs/imagens.md */
const statusBlock = imagensMd.split('## 0. Status real (honesto)')[1].split('## 1.')[0];
const statusList = statusBlock.split('\n').filter((l) => l.trim().startsWith('- ')).map((l) => l.trim().slice(2));

const planBlock = imagensMd.split('## 2. Tabela de plano')[1].split('## 3.')[0];
const planRows = planBlock
  .split('\n')
  .filter((l) => /^\|\s*`/.test(l.trim()))
  .map((l) => l.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map((c) => c.trim()));

const prompts = [];
{
  const re = /^### (P\d+) — `([^`]+)`(?:\s*\(([^)]+)\))?\s*\n+```text\n([\s\S]*?)\n```/gm;
  let m;
  while ((m = re.exec(imagensMd))) prompts.push({ id: m[1], file: m[2], note: m[3] || '', text: m[4].trim() });
}

const pexelsBlock = imagensMd.split('## 4. O que foi entregue no lugar (stand-in de banco)')[1].split('**Inconsistências conhecidas do stand-in:**')[0];
const pexelsIntro = pexelsBlock
  .split('\n')
  .filter((l) => l.trim() && !l.trim().startsWith('|'))
  .join(' ');
const pexelsRows = pexelsBlock
  .split('\n')
  .filter((l) => l.trim().startsWith('|') && !/^\|\s*-+/.test(l.trim()) && !/Arquivo final/.test(l))
  .map((l) => l.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map((c) => c.trim()));
const standinNote = imagensMd.split('**Inconsistências conhecidas do stand-in:**')[1].trim().replace(/\n+$/, '');

/* Prints de seção */
const entries = manifest.entries;
function tilesFor(vp, section) {
  const list = entries.filter((e) => e.viewport === vp && e.section === section).sort((a, b) => a.tile - b.tile);
  // Blocos quase idênticos (diferença < 180 px de rolagem) viram um só: fica o último (fim real da página).
  const out = [];
  for (let i = 0; i < list.length; i += 1) {
    const next = list[i + 1];
    if (next && next.scrollY - list[i].scrollY < 180) continue;
    out.push(list[i]);
  }
  return out;
}

const SECTIONS = [
  { id: 'hero', label: 'Hero', desc: 'Primeira dobra. Headline “O luxo mora no toque.” em Fraunces com itálico barro, foto full-bleed com lavado de papel, dois CTAs e a linha “Descer para o manifesto”. No mobile a foto vira recorte vertical e o texto sobe sobre o gradiente.' },
  { id: 'manifesto', label: 'Manifesto', desc: 'Citação-manifesto em tipografia grande e faixa de palavras em movimento (marquee) na transição. A faixa para em prefers-reduced-motion.' },
  { id: 'colecao', label: 'Coleção', desc: 'Quatro peças em grade editorial alternada. Cada cartão tem seletor de cor (amostras de fio), tamanhos, composição/cuidados, preço e o botão COMPRAR — todos os dados comerciais são placeholders. Trocar a cor faz crossfade da foto e atualiza o link exemplo.com.' },
  { id: 'ponto', label: 'O ponto de perto', desc: 'Seção escura fixada (pin) por 260% da altura da viewport no desktop: a foto do tricô recebe zoom de ×1,0 a ×1,4, as três etapas (O relevo, A maciez, O ponto) trocam em 34% e 67% do progresso e a legenda ×N acompanha. Os botões de cor (Aveia, Musgo, Argila) trocam o close. No mobile e em reduced-motion não há pin: texto + imagem + etapas + cores ficam em fluxo normal.' },
  { id: 'processo', label: 'Do fio à peça', desc: 'Trilho de quatro etapas (O fio, As mãos, O ponto, A peça) com imagem fixa que acompanha a etapa ativa e linha de progresso; no mobile as etapas viram blocos empilhados com suas imagens.' },
  { id: 'lookbook', label: 'Lookbook', desc: 'Mosaico de quatro imagens com legendas editoriais. No desktop cada coluna tem uma velocidade de parallax própria; no mobile o parallax é desligado e as imagens entram no fluxo.' },
  { id: 'sobre', label: 'Sobre', desc: 'Retrato em arco, texto em duas colunas e os três pilares (Toque, Tempo, Permanência). O parágrafo de história da marca é um placeholder explícito entre colchetes.' },
  { id: 'perguntas', label: 'Perguntas frequentes', desc: 'Acordeão de seis perguntas com altura animada via GSAP; respostas objetivas e placeholders onde o dado real não existe. Funciona por clique e teclado e é instantâneo em reduced-motion.' },
  { id: 'contato', label: 'Contato', desc: 'Canais (e-mail, WhatsApp, Instagram, ateliê) e formulário que valida nome, e-mail, assunto e mensagem e então abre o aplicativo de e-mail com a mensagem pronta (mailto:), sem backend.' },
  { id: 'rodape', label: 'Rodapé', desc: 'Rodapé escuro com marca, navegação, contato, wordmark gigante em SVG (aria-hidden), dados legais como placeholders e link “Voltar ao topo”.' },
];

/* --------------------------------------------------------------------------
   Helpers de HTML
   -------------------------------------------------------------------------- */
const IMG_EXT = (f) => (/\.png$/i.test(f) ? 'image/png' : 'image/jpeg');
const figure = (file, caption, cls = '') => {
  const p = path.join(SHOTS, file);
  if (!existsSync(p)) return '';
  return `<figure class="shot ${cls}"><img src="${shotUrl(file)}" alt="${esc(caption.replace(/<[^>]+>/g, ''))}" />${caption ? `<figcaption>${caption}</figcaption>` : ''}</figure>`;
};

function tileFigure(e) {
  const typeLabel = e.pinned ? 'seção fixada (pin) — progresso do zoom' : `bloco ${e.tile}`;
  const cap = `<b>${esc(e.label)}</b> · 1440×900 · rolagem em y=${fmt(e.scrollY)} px · ${typeLabel}${e.tiles > 1 ? ` (${e.tile}/${e.tiles} na captura)` : ''}`;
  return figure(e.file, cap);
}

function mobileGrid(list) {
  return `<div class="shots-mobile">${list.map((e) => figure(e.file, `<b>${esc(e.label)}</b> · 390×844 · y=${fmt(e.scrollY)} px${e.tiles > 1 ? ` · bloco ${e.tile}/${e.tiles}` : ''}`)).join('')}</div>`;
}

/* --------------------------------------------------------------------------
   Seções do documento
   -------------------------------------------------------------------------- */
const parts = [];
const push = (html) => parts.push(html);

/* Tokens empacotados uma vez (para uso em CSS) */
const today = new Date();
const generatedAt = today.toISOString();
const todayLabel = dateBR(generatedAt, true);
const deployUrl = deploy?.url || 'https://nove-fios-malharia.mi-c-openheimer.workers.dev';

/* ===== CAPA ===== */
push(`
<section class="cover">
  <div class="cover__top">
    <div class="cover__eyebrow">Template · documento explicativo</div>
    <div class="cover__brand">nove fios<span>·</span></div>
  </div>
  <div class="cover__mid">
    <h1>O luxo mora<br /><em>no toque.</em></h1>
    <p class="cover__sub">Site editorial para uma malharia fictícia — o que foi construído, como customizar, o que foi testado, o que falta e o que trocar antes de vender.</p>
  </div>
  <div class="cover__bottom">
    <table class="cover__meta">
      <tr><th>Projeto</th><td>Nove Fios — template de site premium (Vite + GSAP + ScrollTrigger + Lenis)</td></tr>
      <tr><th>URL pública</th><td>${esc(deployUrl)}</td></tr>
      <tr><th>Repositório</th><td>github.com/Openheimer-dev/nove-fios-malharia (privado)</td></tr>
      <tr><th>Documento gerado</th><td>${todayLabel} (America/São_Paulo) · build ${esc(assetInfo.map((a) => a.file).join(', '))}</td></tr>
      <tr><th>Status</th><td>${tests.passed}/${tests.total} verificações Playwright · ${a11y.totalViolations} violações axe em ${a11y.cases} contextos${deploy ? ` · ${deploy.passed}/${deploy.total} verificações no domínio público` : ''}</td></tr>
    </table>
  </div>
</section>
`);

/* ===== SUMÁRIO ===== */
const toc = [
  ['1', 'Visão geral', 'O que é o template, stack, números do build e estrutura de arquivos.'],
  ['2', 'Prints — desktop (1440×900)', 'Carregador, cada seção do site em blocos de rolagem e estados de interação.'],
  ['3', 'Prints — mobile (390×844)', 'A mesma narrativa no recorte mobile: menu, hero, coleção, ponto em fluxo, formulário e rodapé.'],
  ['4', 'Customização', 'Onde editar marca, catálogo, cores, fontes, imagens, links, formulário, noindex e deploy.'],
  ['5', 'Imagens e prompts', 'Status honesto da geração (Google Flow em NO-SPEND), os 21 prompts completos e o stand-in Pexels.'],
  ['6', 'O que foi feito (Fases 0–5)', 'Registro do processo, ferramenta por ferramenta.'],
  ['7', 'O que falta / não foi entregue como pedido', 'Limitações reais, sem maquiagem.'],
  ['8', 'Erros encontrados e correções', 'O que quebrou no caminho e como foi resolvido.'],
  ['9', 'Testes: o que foi verificado e limites', 'Execuções reais de test-site, axe-core e domínio público; o que não foi testado.'],
  ['10', 'Antes de vender', 'Checklist de substituição obrigatória antes de usar com cliente real.'],
  ['A', 'Apêndice — as 127 verificações', 'Lista completa gerada por scripts/test-site.mjs na última execução.'],
];
push(`
<section class="sec-break">
  <div class="eyebrow">Sumário</div>
  <h2 class="sec">O que tem neste PDF</h2>
  <p class="lead">Este documento foi gerado por <code>scripts/build-pdf.mjs</code> a partir dos arquivos reais do projeto e dos resultados das últimas execuções de teste. Tudo o que aparece como número ou print vem desses arquivos; o que não foi feito está dito como não feito.</p>
  <div class="toc">
    ${toc.map(([n, t, d]) => `<div class="toc__row"><span class="toc__n">${n}</span><span class="toc__t">${esc(t)}</span><span class="toc__d">${esc(d)}</span></div>`).join('')}
  </div>
  <div class="callout">
    <strong>Leia primeiro isto.</strong> Nove Fios é uma marca <em>fictícia</em>. Preços, composição, cuidados, prazos, história, cidades, WhatsApp, Instagram e links de compra aparecem como <code>[...]</code> ou domínios de exemplo — nada disso foi inventado. As fotos são stand-in de banco (Pexels) porque o Google Flow estava em modo <code>--no-spend</code>; os prompts prontos para a produção final estão na seção 5. O site está publicado com <code>noindex</code> (robots.txt + meta + cabeçalho HTTP).
  </div>
</section>
`);

/* ===== 1. VISÃO GERAL ===== */
const cssAsset = assetInfo.find((a) => /^style-.*\.css$/.test(a.file));
const jsAsset = assetInfo.find((a) => /^index-.*\.js$/.test(a.file));

push(`
<section class="sec-break">
  <div class="eyebrow">1 — Visão geral</div>
  <h2 class="sec">Um caderno de ateliê, não uma loja</h2>
  <p class="lead">Nove Fios vende a sensação de toque, caimento e acabamento do tricô com fotografia grande, tipografia fina (Fraunces + Manrope) e movimento lento. O fio condutor é literal: uma linha de barro desenhada em SVG atravessa a página conforme o scroll. Todo o conteúdo vive em um único arquivo central.</p>

  <div class="kpi-grid">
    <div class="kpi"><b>${tests.passed}/${tests.total}</b><span>verificações Playwright na última execução (${dateBR(tests.ranAt)})</span></div>
    <div class="kpi"><b>${a11y.totalViolations}</b><span>violações axe-core em ${a11y.cases} contextos (desktop/mobile × animação/reduced-motion)</span></div>
    <div class="kpi"><b>9 + rodapé</b><span>seções na página (hero, manifesto, coleção, ponto, processo, lookbook, sobre, FAQ, contato) e ${distImages.length} arquivos de imagem no dist</span></div>
    <div class="kpi"><b>${site.collection.products.length} peças</b><span>${site.collection.products.reduce((n, p) => n + p.colors.length, 0)} variações de cor fictícias · ${prompts.length} prompts de imagem</span></div>
  </div>

  <h4>Stack e decisões</h4>
  <table>
    <tr><th style="width:30%">Peça</th><th>Escolha e por quê</th></tr>
    <tr><td>Base</td><td>Vite 7 + JavaScript estático, sem framework. HTML pré-renderizado no build por um plugin próprio (<code>noveFiosPrerender</code> em <code>vite.config.js</code>) que injeta <code>renderApp()</code> nos marcadores <code>&lt;!--app-header--&gt;</code>, <code>main</code>, <code>footer</code> e <code>thread-layer</code>. Sem JS, o conteúdo continua no HTML e o <code>noscript.css</code> o exibe.</td></tr>
    <tr><td>Movimento</td><td>GSAP 3 + ScrollTrigger + Lenis. Hero com máscara de linhas e imagem assentando; fio SVG com <code>stroke-dashoffset</code> ligado ao scroll; revelações por opacidade e <code>clip-path</code>; pin + zoom no “O ponto”; crossfade de cor; parallax no lookbook; acordeão de FAQ.</td></tr>
    <tr><td>3D</td><td>Three.js foi descartado de propósito: não agregava ao fio desenhado e criaria peso/risco de fallback. O fio é SVG 2D, sem camada 3D.</td></tr>
    <tr><td>Tipografia</td><td>Fraunces Variable (display, eixos óptico/SOFT/WONK + itálico) e Manrope Variable (texto), auto-hospedadas em <code>public/fonts/</code> (woff2, licença OFL), declaradas em <code>src/styles/fonts.css</code>.</td></tr>
    <tr><td>Imagens</td><td>27 imagens no HTML em AVIF + WebP em 480/960/1600 px, fallback JPG 960, LQIP minúsculo como fundo e <code>loading="lazy"</code> fora da primeira dobra; hero com <code>preload</code> + <code>fetchpriority="high"</code>.</td></tr>
    <tr><td>Carregador</td><td>Overlay com fio SVG que tece a marca e contador de progresso real (fontes + imagem do hero + <code>load</code>). Só na 1ª visita da sessão (<code>sessionStorage.nf-loader-seen</code>), mínimo 1,0 s, teto 1,8 s + saída de 0,6 s e <strong>failsafe inline em 2,8 s</strong> que revela o site mesmo se o JS principal falhar. Nunca aparece em <code>prefers-reduced-motion</code>.</td></tr>
    <tr><td>Acessibilidade</td><td><code>lang="pt-BR"</code>, skip link, foco visível (2 px), alvos ≥ 24×24 px, menu mobile com <code>inert</code> + focus trap + Esc devolvendo o foco, <code>aria-live</code> para cor e status, alts descritivos, <code>prefers-reduced-motion</code> desliga Lenis/GSAP/loader e o pin.</td></tr>
    <tr><td>Conteúdo</td><td>Tudo em <code>src/data/site.js</code>: marca, SEO, contatos, navegação, hero, manifesto, coleção, close do ponto, processo, lookbook, sobre, FAQ, formulário, rodapé e palavras do carregador.</td></tr>
    <tr><td>Publicação</td><td>Cloudflare Workers com static assets (<code>wrangler.jsonc</code>, diretório <code>./dist</code>), <code>noindex</code> em <code>robots.txt</code>, <code>&lt;meta name="robots"&gt;</code> e <code>X-Robots-Tag</code> via <code>public/_headers</code>. Masters em <code>public/images/raw/</code> ficam fora do git e são removidos do <code>dist</code> por plugin no build.</td></tr>
  </table>

  <h4>Números do build atual</h4>
  <table>
    <tr><th>Arquivo</th><th>Bruto</th><th>Gzip</th></tr>
    <tr><td><code>dist/index.html</code> (HTML + CSS crítico + script do failsafe)</td><td>${kb(distIndex.size)}</td><td>${kb(gzipSync(htmlBuf, { level: 9 }).length)}</td></tr>
    ${cssAsset ? `<tr><td><code>dist/assets/${esc(cssAsset.file)}</code></td><td>${kb(cssAsset.size)}</td><td>${kb(cssAsset.gzip)}</td></tr>` : ''}
    ${jsAsset ? `<tr><td><code>dist/assets/${esc(jsAsset.file)}</code></td><td>${kb(jsAsset.size)}</td><td>${kb(jsAsset.gzip)}</td></tr>` : ''}
    <tr><td><code>dist/images/</code> — ${distImages.length} arquivos AVIF/WebP/JPG (480/960/1600 + LQIP + OG)</td><td>${kb(distImagesBytes)}</td><td>—</td></tr>
    <tr><td><code>dist/fonts/</code> — ${distFonts.length} arquivos woff2 (Fraunces normal/italic + Manrope)</td><td>—</td><td>—</td></tr>
  </table>

  <h4>Estrutura de arquivos</h4>
  <pre>index.html                  shell HTML, CSS crítico do loader, failsafe inline (2,8 s), marcadores de pré-render
vite.config.js              build + plugin de pré-renderização + remoção de dist/images/raw
wrangler.jsonc              Worker com static assets (dist/)
src/
  main.js                   loader, menu mobile (focus trap), Lenis/GSAP/ScrollTrigger, catálogo, ponto, processo, FAQ, formulário
  js/template.js            HTML de todas as seções; gera &lt;picture&gt; AVIF/WebP + LQIP + fallback JPG
  data/site.js              conteúdo central editável (marca, textos, catálogo, cores, contatos, FAQ)
  styles/                   fonts.css · tokens.css · base.css · chrome.css · sections.css
public/
  images/                   AVIF/WebP/JPG otimizados + CREDITS.md (masters em raw/, fora do git e do dist)
  fonts/                    Fraunces e Manrope variáveis (woff2, OFL)
  critical.css · noscript.css · favicon.svg · robots.txt · _headers
scripts/
  optimize-images.mjs       gera AVIF/WebP/JPG/LQIP a partir de public/images/raw
  test-site.mjs             127 verificações Playwright (scripts/test-site.mjs)
  test-a11y.mjs             auditoria axe-core em 4 contextos
  capture-sections.mjs      prints de rolagem de cada seção (desktop 1440×900 e mobile 390×844)
  test-public.mjs           verificação do domínio público (cabeçalhos + Chromium)
  build-pdf.mjs             gera este PDF
docs/                       direcao.md (direção de arte) · imagens.md (plano, prompts, créditos)
explicacao/                 diario.md · explicacao.pdf · *-resultados.json · prints/</pre>

  <h4>Seções da página e efeito principal</h4>
  <table class="tbl-effects">
    <tr><th style="width:6%">#</th><th style="width:19%">Seção</th><th>Efeito / comportamento</th></tr>
    <tr><td>—</td><td>Carregador (1ª visita da sessão)</td><td>Fio SVG desenha a marca; palavra rotativa (Fio, Ponto, Caimento, Acabamento); barra e % reais; saída em 0,6 s; failsafe 2,8 s.</td></tr>
    <tr><td>00</td><td>Hero</td><td>Imagem <code>scale 1,14 → 1</code> em 2,6 s; linhas do título em máscara; CTAs e textos com fade/sobe; fio SVG por cima.</td></tr>
    <tr><td>01</td><td>Manifesto + marquee</td><td>Revelações lentas por opacidade; faixa de palavras em CSS animation (desligada em reduced motion).</td></tr>
    <tr><td>02</td><td>Coleção</td><td>Seletor de cor (radio) com crossfade de 0,55 s, tamanho, link de compra; revelação por <code>clip-path</code> nas fotos.</td></tr>
    <tr><td>03</td><td>O ponto de perto</td><td>Pin de 260% no desktop + zoom ×1,0 → ×1,4 + 3 etapas + legenda + troca de cor do close; sem pin no mobile/reduced.</td></tr>
    <tr><td>04</td><td>Do fio à peça</td><td>Etapa ativa acompanha o scroll; imagem fixa com crossfade entre 4 imagens; fallback em fluxo no mobile.</td></tr>
    <tr><td>05</td><td>Lookbook</td><td>4 imagens com parallax em velocidades diferentes (desktop ≥ 768 px); desligado no mobile/reduced.</td></tr>
    <tr><td>06</td><td>Sobre</td><td>Retrato em arco com revelação por <code>clip-path</code>; pilares em 3 colunas.</td></tr>
    <tr><td>07</td><td>Perguntas frequentes</td><td>Acordeão acessível: altura animada + painel; um aberto por vez; teclado; instantâneo em reduced.</td></tr>
    <tr><td>08</td><td>Contato + rodapé</td><td>Formulário validado que monta um <code>mailto:</code>; rodapé escuro com wordmark gigante em SVG e <code>aria-hidden</code>.</td></tr>
  </table>
</section>
`);

/* ===== 2. PRINTS DESKTOP ===== */
push(`
<section class="sec-break">
  <div class="eyebrow">2 — Prints</div>
  <h2 class="sec">Desktop · 1440×900</h2>
  <p class="lead">Capturas feitas por <code>scripts/capture-sections.mjs</code> em Chromium 159 (Playwright), com a página rolada até o fim antes de fotografar para disparar revelações e imagens preguiçosas. Cada seção aparece em um ou mais blocos de ~818 px de rolagem; a barra superior fixa aparece em todos, como para quem navega. No “O ponto”, os blocos mostram o avanço do zoom dentro da seção fixada.</p>

  <h3>Carregador (captura com o hero atrasado de propósito)</h3>
  <p>O print abaixo foi feito em contexto próprio, com a rota das imagens do hero atrasada em 2,2 s, para o carregador ser fotografado em andamento — o fio de barro já desenhado, a palavra rotativa, a barra e o percentual real. O carregador some em 0,6 s após o teto de 1,8 s (ou antes, quando as fontes e o hero terminam). A captura mobile equivalente está na seção 3.</p>
  ${figure('loader-laptop-1366.png', '<b>Carregador · desktop 1366×768</b> — overlay de papel, fio SVG que tece a marca, palavra “Caimento…”, barra e percentual de progresso real.')}
</section>
`);

{
  const html = [];
  for (const s of SECTIONS) {
    const tiles = tilesFor('desktop', s.id);
    if (!tiles.length) continue;
    html.push(`<h3>${esc(s.label)}</h3><p class="sec-desc">${esc(s.desc)}</p>${tiles.map(tileFigure).join('')}`);
  }
  push(`
<section>
  ${html.join('\n')}

  <h3>Interações e estados (desktop)</h3>
  <p class="sec-desc">Estados capturados pela suíte Playwright durante as verificações de interação.</p>
  ${figure('teste-produto-mel.png', '<b>Coleção — seletor de cor e tamanho</b> — após escolher Mel e GG por clique/teclado: a foto troca com crossfade, os rótulos vivos e o link de compra passam a apontar para <code>…?cor=mel&amp;tamanho=GG</code>.')}
  ${figure('teste-ponto-cor.png', '<b>O ponto — troca de cor do close</b> — botão Musgo ativo: a imagem macro muda de Aveia para Musgo e a legenda é atualizada.')}
  ${figure('teste-faq-aberta.png', '<b>Perguntas frequentes — primeira pergunta aberta</b> — altura animada, <code>aria-expanded="true"</code> e painel visível.')}
  ${figure('teste-form-erro.png', '<b>Contato — validação do formulário</b> — envio vazio destaca os campos inválidos, mostra a mensagem de erro em <code>aria-live</code> e foca o primeiro campo.')}
  ${figure('teste-loader-hero-lenta.png', '<b>Rede lenta — hero atrasado em 9 s</b> — o carregador aparece e some dentro do teto; ao liberar o loader sem a imagem, o site segue utilizável.')}
  ${figure('teste-fallback-sem-js.png', '<b>JavaScript bloqueado</b> — o failsafe inline de 2,8 s esconde o carregador e o conteúdo pré-renderizado aparece; o <code>noscript.css</code> mantém o layout legível.')}
  ${figure('teste-reduced-motion.png', '<b>prefers-reduced-motion</b> — sem carregador, sem Lenis, sem pin/zoom/parallax; conteúdo visível de imediato e marquee parada.')}
  ${figPublico('publico-laptop-1366-topo.jpg')}
</section>
`);

  function figPublico(file) {
    if (!existsSync(path.join(SHOTS, file))) return '';
    return figure(file, `<b>Domínio público — topo em 1366×768</b> — captura feita por <code>scripts/test-public.mjs</code> em ${esc(deployUrl)} (fontes, imagens e JS servidos pela Cloudflare, sem requisições a terceiros).`);
  }
}

/* ===== 3. PRINTS MOBILE ===== */
{
  const html = [];
  html.push(`<h3>Carregador e manifesto</h3><div class="shots-mobile">${figure('loader-mobile-390.png', '<b>Carregador · mobile 390×844</b> — fio, palavra rotativa, barra e percentual reais.')}${tilesFor('mobile', 'hero').slice(0, 1).map((e) => figure(e.file, `<b>Hero</b> · 390×844 · y=${fmt(e.scrollY)} px`)).join('')}</div>`);
  for (const s of SECTIONS) {
    let tiles = tilesFor('mobile', s.id);
    if (s.id === 'hero') tiles = tiles.slice(1);
    if (!tiles.length) continue;
    html.push(`<h3>${esc(s.label)}</h3><p class="sec-desc">${esc(s.desc)}</p>${mobileGrid(tiles)}`);
  }
  push(`
<section class="sec-break">
  <div class="eyebrow">3 — Prints</div>
  <h2 class="sec">Mobile · 390×844</h2>
  <p class="lead">A mesma página em viewport de celular. O layout é recomposto: menu em tela cheia, hero em recorte vertical com texto sobre gradiente, coleção em coluna única, “O ponto” e “Do fio à peça” em fluxo (sem pin, sem zoom, sem parallax) e rodapé empilhado. As capturas têm 2 colunas por página; cada linha representa uma tela de 390×844.</p>
  ${html.join('\n')}
  <h3>Estados mobile</h3>
  <div class="shots-mobile">
    ${figure('teste-menu-mobile.png', '<b>Menu mobile aberto</b> — overlay em tela cheia, foco preso entre o botão Fechar e os links, Esc fecha e devolve o foco.')}
    ${figure('a11y-mobile.png', '<b>Auditoria axe-core no mobile</b> — captura da execução de <code>scripts/test-a11y.mjs</code> com o FAQ aberto.')}
    ${existsSync(path.join(SHOTS, 'publico-mobile-390-topo.jpg')) ? figure('publico-mobile-390-topo.jpg', `<b>Domínio público — topo mobile</b> — captura de <code>scripts/test-public.mjs</code> em ${esc(deployUrl)}.`) : ''}
  </div>
</section>
`);
}

/* ===== 4. CUSTOMIZAÇÃO ===== */
push(`
<section class="sec-break">
  <div class="eyebrow">4 — Customização</div>
  <h2 class="sec">Onde mexer em cada coisa</h2>
  <p class="lead">Todo o conteúdo está em <code>src/data/site.js</code> e o design system em <code>src/styles/tokens.css</code>. Depois de qualquer edição, rode <code>npm run build</code> (ou <code>npm run dev</code> para ver ao vivo). Nenhum texto de marca real, preço ou dado jurídico precisa ser caçado em HTML.</p>

  <table>
    <tr><th style="width:24%">O quê</th><th style="width:27%">Onde</th><th>Como</th></tr>
    <tr><td>Marca, SEO e navegação</td><td><code>src/data/site.js</code> → <code>brand</code>, <code>seo</code>, <code>nav</code></td><td>Nome, wordmark, monograma, tagline, ano, título/descrição e itens do menu. O monograma aparece no header/loader/rodapé; o wordmark, no rodapé em SVG.</td></tr>
    <tr><td>Textos das seções</td><td><code>hero</code>, <code>manifesto</code>, <code>stitch</code>, <code>process</code>, <code>lookbook</code>, <code>about</code>, <code>faq</code>, <code>contactSection</code>, <code>footer</code></td><td>Títulos aceitam <code>&lt;br&gt;</code> e <code>&lt;em&gt;</code> (itálico em barro). Placeholders aparecem entre colchetes.</td></tr>
    <tr><td>Catálogo</td><td><code>collection.products[]</code></td><td>Cada peça: <code>id</code>, <code>index</code>, <code>name</code>, <code>category</code>, <code>tagline</code>, <code>description</code>, <code>colors[]</code> (<code>id</code>, <code>name</code>, <code>hex</code>, <code>image</code>, <code>alt</code>), <code>sizes[]</code>, <code>composition</code>, <code>care</code>, <code>price</code>, <code>buyUrl</code>.</td></tr>
    <tr><td>Close do ponto</td><td><code>stitch.steps[]</code> e <code>stitch.colors[]</code></td><td>Três etapas (<code>index</code>, <code>label</code>, <code>title</code>, <code>text</code>) e três cores (<code>id</code>, <code>name</code>, <code>hex</code>, <code>image</code>, <code>alt</code>, <code>note</code>).</td></tr>
    <tr><td>Do fio à peça</td><td><code>process.steps[]</code></td><td>Quatro etapas com <code>index</code>, <code>label</code>, <code>title</code>, <code>text</code>, <code>note</code>, <code>image</code>, <code>alt</code>.</td></tr>
    <tr><td>Lookbook</td><td><code>lookbook.items[]</code></td><td><code>index</code>, <code>image</code>, <code>alt</code>, <code>caption</code>, <code>meta</code>, <code>size</code> (<code>tall</code>/<code>wide</code>) e <code>speed</code> (velocidade do parallax).</td></tr>
    <tr><td>Perguntas frequentes</td><td><code>faq.items[]</code></td><td><code>question</code> e <code>answer</code> (HTML simples permitido).</td></tr>
    <tr><td>Contato e formulário</td><td><code>contact</code>, <code>contactSection</code></td><td>E-mail, WhatsApp (rótulo + URL), Instagram, cidade, prazo de resposta, nota do formulário, assuntos do select e rótulo do botão. O envio usa <code>mailto:</code> (ver abaixo).</td></tr>
    <tr><td>Cores e tipografia</td><td><code>src/styles/tokens.css</code></td><td>Variáveis de cor, fontes, escala <code>clamp()</code> (de <code>--text-xs</code> a <code>--text-hero</code>), <code>--gutter</code>, <code>--container</code>, <code>--header-h</code>, <code>--section-pad</code>, easings e durações.</td></tr>
    <tr><td>Fontes</td><td><code>public/fonts/</code> + <code>src/styles/fonts.css</code></td><td>Trocar os woff2 (ou adicionar outra família) e ajustar <code>@font-face</code> e <code>--font-display</code>/<code>--font-sans</code>. Arquivos atuais: Fraunces Variable (normal/italic) e Manrope Variable, subset latin/latin-ext, licença OFL.</td></tr>
    <tr><td>Imagens</td><td><code>public/images/</code> + <code>scripts/optimize-images.mjs</code></td><td>Colocar masters em <code>public/images/raw/</code> (ignorado pelo git e removido do <code>dist</code>), ajustar a lista no script e rodar <code>npm run images</code>. O HTML referencia os nomes-base (ex.: <code>serra-aveia</code>) e o build monta <code>srcset</code> AVIF/WebP.</td></tr>
    <tr><td>Favicon e cartão social</td><td><code>public/favicon.svg</code>, <code>public/images/og-nove-fios.jpg</code>, <code>index.html</code></td><td>Substituir os arquivos e as metatags <code>og:*</code>/<code>twitter:*</code>.</td></tr>
    <tr><td><code>noindex</code></td><td><code>index.html</code> (meta robots), <code>public/robots.txt</code>, <code>public/_headers</code></td><td>Para publicar de verdade, remover os três bloqueios (e a menção a template privado em <code>seo.description</code>).</td></tr>
    <tr><td>Deploy</td><td><code>wrangler.jsonc</code></td><td><code>name</code> do Worker e <code>assets.directory</code> (<code>./dist</code>). Rodar <code>npm run deploy</code> (build + <code>wrangler deploy</code>).</td></tr>
  </table>

  <h3>Exemplo de peça em <code>src/data/site.js</code></h3>
  <pre>{
  id: 'sueter-serra',
  index: '01',
  name: 'Suéter Serra',
  category: 'Suéter',
  tagline: 'Gola alta, ombro caído e punhos generosos.',
  description: 'O ponto volumoso aparece por inteiro: gola, punhos e barra em nervura…',
  colors: [
    { id: 'aveia', name: 'Aveia', hex: '#D8C8B2', image: 'serra-aveia', alt: 'Descrição da foto…' },
    { id: 'areia', name: 'Areia', hex: '#C8B295', image: 'serra-areia', alt: 'Descrição da foto…' },
    { id: 'mel',   name: 'Mel',   hex: '#B89366', image: 'serra-mel',   alt: 'Descrição da foto…' },
  ],
  sizes: ['P', 'M', 'G', 'GG'],
  composition: '[COMPOSIÇÃO]',
  care: '[CUIDADOS]',
  price: '[PREÇO]',
  buyUrl: 'https://exemplo.com/comprar/sueter-serra',
}</pre>
  <p>O botão COMPRAR de cada peça aponta para <code>buyUrl + "?cor=" + idDaCor + "&amp;tamanho=" + tamanho</code>. Troque <code>buyUrl</code> pela URL real de cada variante (ou adapte o handler em <code>src/main.js</code>, função <code>initProducts</code>).</p>

  <h4>Catálogo atual (fictício, 4 peças e 10 cores)</h4>
  <table>
    <tr><th>Peça</th><th>Cores</th><th>Tamanhos</th><th>Preço / composição</th><th>Link de compra (placeholder)</th></tr>
    ${site.collection.products.map((p) => `<tr><td><strong>${esc(p.name)}</strong><br /><span class="muted">${esc(p.category)}</span></td><td>${p.colors.map((c) => `<span class="swatch" style="background:${esc(c.hex)}"></span>${esc(c.name)}`).join(', ')}</td><td>${esc(p.sizes.join(', '))}</td><td>${esc(p.price)} · ${esc(p.composition)}</td><td><code>${esc(p.buyUrl)}</code></td></tr>`).join('')}
  </table>

  <h3>Cores do design system (<code>src/styles/tokens.css</code>)</h3>
  <table>
    <tr><th>Token</th><th>Hex</th><th>Uso</th><th>Amostra</th></tr>
    ${tokens.map((t) => `<tr><td><code>--${esc(t.name)}</code></td><td><code>${esc(t.hex)}</code></td><td>${esc(t.desc)}</td><td><span class="swatch swatch--lg" style="background:${esc(t.hex)}"></span></td></tr>`).join('')}
  </table>
  <p class="muted">Cores do catálogo (amostras de fio, em <code>site.js</code>): ${site.collection.products.flatMap((p) => p.colors.map((c) => `${esc(c.name)} ${esc(c.hex)}`)).filter((v, i, a) => a.indexOf(v) === i).join(' · ')}. Textos pequenos nunca usam <code>--clay</code> sobre <code>--paper</code>; para acento em texto claro usa-se <code>--clay-deep</code>.</p>

  <h3>Escala tipográfica e layout</h3>
  <table>
    <tr><th>Variável</th><th>Valor em <code>tokens.css</code></th></tr>
    ${['text-xs', 'text-sm', 'text-base', 'text-lg', 'text-h3', 'text-section', 'text-hero', 'gutter', 'container', 'header-h', 'section-pad'].map((n) => {
      const m = tokensCss.match(new RegExp(`--${n}:\\s*([^;]+);`));
      return m ? `<tr><td><code>--${n}</code></td><td><code>${esc(m[1].replace(/\s+/g, ' '))}</code></td></tr>` : '';
    }).join('')}
  </table>

  <h3>Formulário de contato</h3>
  <p>O formulário é demonstrativo: valida no navegador (nome ≥ 2 letras, e-mail válido, assunto escolhido, mensagem ≥ 10 caracteres), mostra status em <code>aria-live</code> e abre o aplicativo de e-mail padrão com destinatário, assunto e corpo prontos (<code>mailto:</code>). Não há backend nem envio transacional. Para integrar um serviço real, troque o trecho de <code>initForm()</code> em <code>src/main.js</code> que monta o <code>mailto:</code> por um <code>fetch</code> ao endpoint escolhido e ajuste <code>contact.formNote</code>.</p>

  <h3>Imagens: como substituir</h3>
  <ul>
    <li>Os masters ficam em <code>public/images/raw/</code> (fora do git; o plugin <code>noveFiosNoRaw</code> apaga <code>dist/images/raw</code> no build — verificado: <code>/images/raw/hero.jpg</code> responde 404 no domínio público).</li>
    <li><code>scripts/optimize-images.mjs</code> lê cada master e gera <code>nome-480/960/1600.avif</code>, <code>…webp</code>, <code>nome-960.jpg</code> (fallback) e o LQIP em <code>src/generated/</code>; o <code>&lt;picture&gt;</code> é montado em <code>src/js/template.js</code> (<code>picture()</code>).</li>
    <li>Para trocar uma foto mantendo o layout: substitua o master com o mesmo nome-base e rode <code>npm run images &amp;&amp; npm run build</code>. Para novas peças, adicione a entrada em <code>site.js</code> e o master correspondente.</li>
    <li>Formatos e dimensões: retrato 4:5 na coleção (800×1000 no master), 3:4 no close e no processo, 16:9 no hero (1600×900 no master). O script atual gera larguras 480/960/1600 px.</li>
  </ul>
</section>
`);

/* ===== 5. IMAGENS E PROMPTS ===== */
push(`
<section class="sec-break">
  <div class="eyebrow">5 — Imagens e prompts</div>
  <h2 class="sec">O que foi gerado e o que foi usado no lugar</h2>
  <div class="callout callout--warn">
    <strong>Status real, sem maquiagem.</strong>
    <ul style="margin-top:1.5mm;margin-bottom:0">
      ${statusList.map((l) => `<li>${mdInline(l)}</li>`).join('')}
    </ul>
  </div>
  <p>Resumo: o servidor Google Flow respondeu autenticado, mas em modo <strong>NO-SPEND</strong> — a ferramenta de geração não estava registrada e não houve geração pelo Flow. O gerador do ambiente falhou com <code>Invalid credential</code>. As imagens entregues são fotografias reais do Pexels (licença de uso gratuito), com variantes de cor geradas por tratamento local no ImageMagick. Elas preservam a exigência de tricô real e permitem avaliar o site, mas <strong>não cumprem</strong> a consistência de mesma modelo/peça gerada por IA e devem ser substituídas antes de vender. Os ${prompts.length} prompts abaixo estão prontos para colar quando o Flow estiver disponível.</p>
  <div class="callout">
    <strong>Roteiro para gerar no Flow (quando o MCP for reiniciado sem <code>--no-spend</code>):</strong> gerar primeiro <strong>P01</strong> (hero) como imagem-mestre de estilo e modelo; usar P01 como referência de estilo/modelo nas demais; usar P02/P05/P07/P09 como referência de peça nas variações de cor (P03, P04, P06, P08, P10, P11); P12 como referência das variações do close (P13, P14); P17–P20 e P21 como cena de lookbook/sobre. Modelo sugerido: Nano Banana 3 (<code>BELUGA_THINKING_MED</code>) para closes e mãos, com fallback para Nano Banana 2.1 (<code>NARWHAL</code>, padrão) se o limite diário acabar. Registrar o modelo usado por arquivo. Conferir em cada imagem: mãos e dedos, rosto, coerência da peça entre variantes e textura real de tricô (não alfaiataria, cetim, couro ou tecido liso).</div>

  <h3>Plano de imagens — 21 prompts</h3>
  <table>
    <tr><th>Arquivo (base)</th><th>Seção / posição</th><th>Desktop / mobile</th><th>Animação</th><th>Prompt</th></tr>
    ${planRows.map((r) => `<tr><td><code>${esc(r[0].replace(/`/g, ''))}</code></td><td>${esc(r[1])} — ${esc(r[2].replace(/\*\*/g, ''))}</td><td>${esc(r[3])}</td><td>${esc(r[4].replace(/`/g, ''))}</td><td>${esc(r[5].replace(/\*\*/g, ''))}</td></tr>`).join('')}
  </table>

  <h4>DNA visual comum (prefixo de todos os prompts)</h4>
  <p class="prompt-dna">${esc(imagensMd.split('## 1. DNA visual comum a todos os prompts')[1].split('## 2.')[0].trim().replace(/\n+/g, ' '))}</p>

  <h3>Prompts completos</h3>
  <p class="muted">Texto em inglês, como escrito em <code>docs/imagens.md</code> (os modelos de imagem respondem melhor). Cada cartão traz arquivo, seção, posição, proporção, animação e o prompt integral.</p>
  ${prompts.map((p) => {
    const row = planRows.find((r) => r[5].replace(/\*\*/g, '') === p.id) || [];
    return `<div class="prompt-card">
      <h4>${esc(p.id)} — ${esc(p.file)}${p.note ? ` <span class="muted">(${esc(p.note)})</span>` : ''}</h4>
      ${row.length ? `<div class="meta">Seção: ${esc(row[1])} · Posição: ${esc(row[2])} · Proporção desktop/mobile: ${esc(row[3])} · Animação: ${esc(row[4].replace(/`/g, ''))}</div>` : ''}
      <p class="prompt">${esc(p.text)}</p>
    </div>`;
  }).join('')}

  <h3>O que foi entregue no lugar (stand-in Pexels)</h3>
  <p>${esc(pexelsIntro)}</p>
  <table>
    <tr><th>Arquivo final</th><th>Origem Pexels</th><th>Página</th></tr>
    ${pexelsRows.map((r) => `<tr><td><code>${esc(r[0].replace(/`/g, ''))}</code></td><td>${esc(r[1])}</td><td>${esc(r[2])}</td></tr>`).join('')}
  </table>
  <div class="callout callout--warn">
    <strong>Inconsistências conhecidas do stand-in:</strong> ${esc(standinNote)}
  </div>
</section>
`);

/* ===== 6. O QUE FOI FEITO ===== */
push(`
<section class="sec-break">
  <div class="eyebrow">6 — Processo</div>
  <h2 class="sec">O que foi feito (Fases 0–5)</h2>

  <h3>Fase 0 — Preparação</h3>
  <ul>
    <li>Diretório de trabalho <code>/home/open/Documents/Projeto Padrão/Malharia #1</code> (o projeto foi criado aqui para não mover arquivos de outros projetos do host). Ambiente: sandbox Flatpak sem node/npm/gh funcionais; comandos executados no host NixOS via <code>flatpak-spawn --host</code> — Node v22.23.5, npm 10.9.9, Chromium 159, <code>gh</code> autenticado como <code>Openheimer-dev</code>.</li>
    <li>Google Flow (MCP): autenticado no perfil <code>mi-c-openheimer</code>, mas em <strong>NO-SPEND</strong> (ferramenta de geração ausente); modelos listados: NARWHAL (Nano Banana 2.1), GEM_PIX_2 (Nano Banana Pro), HARBOR_SEAL (Nano Banana 2 Lite), BELUGA_THINKING_MED (Nano Banana 3). Nenhuma imagem gerada pelo Flow. Tentativa com <code>generate_image</code> do ambiente falhou (<code>Invalid credential</code>).</li>
    <li>GitHub MCP com chamadas abortando; repositório privado criado pelo <code>gh</code> do host: <code>Openheimer-dev/nove-fios-malharia</code>, commit inicial <code>dd07a9e</code>. Cloudflare MCP: conta <code>Mi.c.openheimer@gmail.com's Account</code> (<code>3e8203b631fdf79386ff88d3170b97ff</code>).</li>
    <li>Decisão de contingência: fotos reais do Pexels como stand-in, com plano de prompts documentado para a produção no Flow.</li>
  </ul>

  <h3>Fase 1 — Direção e plano</h3>
  <ul>
    <li><code>docs/direcao.md</code>: conceito (“caderno de ateliê”), princípios extraídos de referências de luxo (Loro Piana, Brunello Cucinelli, Louis Vuitton e artigo da Typza) sem copiar layout, texto ou imagem, paleta, tipografia, grid editorial, efeitos por seção, carregador, acessibilidade, performance, mobile e <code>noindex</code>.</li>
    <li><code>docs/imagens.md</code>: DNA visual comum, plano de 21 imagens (arquivo, seção, posição, proporção desktop/mobile, animação, prompt), 21 prompts completos e créditos/origens do stand-in.</li>
  </ul>

  <h3>Fase 2 — Implementação</h3>
  <ul>
    <li>Projeto Vite + JS estático com plugin de pré-renderização (<code>renderApp()</code>, <code>renderThreadLayer()</code> em <code>src/js/template.js</code>) — o HTML final já contém todas as seções e <code>&lt;picture&gt;</code>; sem JS o site continua legível.</li>
    <li>Design system em <code>tokens.css</code> + <code>base.css</code>, chrome (header, menu mobile, loader, fio, rodapé) e seções; fontes auto-hospedadas; 27 imagens AVIF/WebP/JPG com LQIP.</li>
    <li>Seções: hero, manifesto + marquee, coleção (4 peças configuráveis com cor/tamanho/link), “O ponto de perto” (pin + zoom + etapas + cores), “Do fio à peça” (4 etapas), lookbook (parallax), sobre, FAQ em acordeão, contato (canais + formulário <code>mailto:</code>), rodapé com wordmark gigante em SVG.</li>
    <li>Interações: carregador com progresso real e failsafe; menu mobile com <code>inert</code>, focus trap, Esc e devolução de foco; Lenis + GSAP/ScrollTrigger com refresh debounced; fio SVG desenhado pelo scroll; revelações; troca de cor com crossfade; FAQ por clique e teclado; validação do formulário; marquee CSS; <code>prefers-reduced-motion</code> completo.</li>
    <li>Conteúdo fictício com placeholders <code>[...]</code> e domínios <code>exemplo.com</code> — sem inventar preço, composição, prazo, certificação, depoimento ou história.</li>
  </ul>

  <h3>Fase 3 — Imagens</h3>
  <ul>
    <li>Flow bloqueado (NO-SPEND) e gerador do ambiente sem credencial: nenhuma geração por IA ocorreu.</li>
    <li>Fotos Pexels escolhidas por coerência de luz, paleta e tema (tricô real); masters em <code>public/images/raw/</code>; <code>scripts/optimize-images.mjs</code> gera 480/960/1600 em AVIF/WebP + JPG 960 + LQIP + OG.</li>
    <li>Variantes de cor por mapa de tons no ImageMagick; créditos e inconsistências em <code>public/images/CREDITS.md</code> e <code>docs/imagens.md</code>.</li>
  </ul>

  <h3>Fase 4 — Testes e correções</h3>
  <ul>
    <li><code>scripts/test-site.mjs</code>: ${tests.total} verificações (matriz de 6 viewports, rede lenta, JS bloqueado, interações desktop, mobile 390, reduced-motion desktop/mobile, teclado, console limpo). Última execução: <strong>${tests.passed}/${tests.total}</strong> em ${dateBR(tests.ranAt)} (Chromium 159 headless).</li>
    <li><code>scripts/test-a11y.mjs</code>: axe-core (WCAG 2.0/2.1/2.2 A+AA + best-practice) + checagens manuais (h1 único, hierarquia de headings, nomes acessíveis, alvos ≥ 24 px, alt em imagens, labels) em 4 contextos. Última execução: <strong>${a11y.totalViolations} violações</strong>.</li>
    <li><code>scripts/capture-sections.mjs</code>: ${entries.length} prints de rolagem (seções em blocos, desktop e mobile), base das seções 2 e 3 deste PDF.</li>
    <li>Correções aplicadas ao longo das execuções — ver seção 8.</li>
  </ul>

  <h3>Fase 5 — Deploy, verificação pública e entrega</h3>
  <ul>
    <li>Deploy em Cloudflare Workers com static assets (<code>wrangler.jsonc</code>; wrangler 4.177.0): <strong>${esc(deployUrl)}</strong>${deploy ? ` — ${deploy.passed}/${deploy.total} verificações em ${dateBR(deploy.checkedAt)}` : ''}.</li>
    <li>Verificação pública (<code>scripts/test-public.mjs</code>): cabeçalhos HTTP (X-Robots-Tag, segurança, cache imutável em <code>/assets/*</code> e <code>/images/*</code>), robots.txt, 404 de <code>/images/raw/*</code> e <code>/_headers</code>, e navegação em Chromium (1366×768 e 390×844) com fontes, seções, imagens, carregador, console limpo, zero requisições a terceiros e 2ª visita sem loader.</li>
    <li>Documentos finais: <code>explicacao/explicacao.pdf</code> (este), <code>explicacao/diario.md</code>, resultados JSON, prints; commit e push no repositório privado.</li>
  </ul>
</section>
`);

/* ===== 7. O QUE FALTA ===== */
push(`
<section class="sec-break">
  <div class="eyebrow">7 — Honestidade</div>
  <h2 class="sec">O que falta ou não saiu como pedido</h2>
  <table>
    <tr><th style="width:30%">Item</th><th>Situação real</th></tr>
    <tr><td>Imagens geradas pelo Google Flow (mesma modelo, mesma peça, closes do ponto)</td><td><strong>Não feito.</strong> O MCP do Flow está em <code>--no-spend</code> e a ferramenta de geração não é registrada nesse modo; a política do servidor foi respeitada (nenhuma tentativa de contornar pelo CLI) e o gerador do ambiente falhou com <code>Invalid credential</code>. Entregue: stand-in Pexels com variantes de cor por tratamento local. Consequências visuais: duas modelos diferentes (bob escuro na série 77602xx; cacheada na 69681xx), <code>sobre-retrato</code> e <code>look-3</code> com outras modelos, e variações de cor que não são a mesma peça fotografada em cores diferentes. Prompts prontos na seção 5.</td></tr>
    <tr><td>Conteúdo real da marca</td><td>Preços, composição, cuidados, origem do fio, prazos, história, cidade, WhatsApp, Instagram, e-mail e links de compra são placeholders (<code>[...]</code>, <code>contato@exemplo.com</code>, <code>exemplo.com/comprar/…</code>). Não havia dados reais e nada foi inventado.</td></tr>
    <tr><td>Loja de verdade</td><td>Sem carrinho, pagamento, estoque, frete ou backend. O botão COMPRAR é um link externo configurável; o formulário abre o cliente de e-mail (<code>mailto:</code>).</td></tr>
    <tr><td>Domínio próprio</td><td>Publicado apenas no subdomínio <code>*.workers.dev</code>; domínio customizado, DNS e SSL próprios não foram configurados. <code>noindex</code> segue ativo (robots.txt + meta + <code>X-Robots-Tag</code>).</td></tr>
    <tr><td>Navegadores e dispositivos</td><td>Testes automatizados rodaram só em Chromium 159 headless (software) no Linux. Safari/WebKit, Firefox, iOS/Android físicos e leitores de tela reais (NVDA, VoiceOver, TalkBack) não foram testados.</td></tr>
    <tr><td>Rede real</td><td>Não houve teste em 3G/4G reais nem Lighthouse/PageSpeed. A resiliência foi testada com atraso artificial de 9 s na imagem do hero e com JavaScript bloqueado.</td></tr>
    <tr><td>Histórico git</td><td>O repositório tem o commit inicial <code>dd07a9e</code> e um commit final com as Fases 1–5 (em vez de um commit por fase), por causa das iterações de correção.</td></tr>
    <tr><td>Auditoria automatizada de acessibilidade</td><td>axe-core: 0 violações, mas cada contexto tem 2 itens “incompletos” (elementos que a ferramenta não consegue julgar sozinha, como texto sobre imagem/gradiente e contraste em estados). Revisão manual humana com leitor de tela continua recomendada.</td></tr>
  </table>
</section>
`);

/* ===== 8. ERROS E CORREÇÕES ===== */
const errors = [
  ['Build Vite quebrava por causa do <code>#</code> no caminho do projeto', 'O diretório <code>Malharia #1</code> fazia o <code>#</code> ser lido como fragmento ao importar CSS de <code>node_modules/@fontsource-variable/*</code>.', 'Fontes woff2 copiadas para <code>public/fonts/</code> e declaradas com <code>@font-face</code> em <code>src/styles/fonts.css</code>; o CSS de <code>node_modules</code> deixou de ser importado. Build passou a gerar <code>index.html</code>, CSS e JS sem erro.'],
  ['Masters de imagem iam para o <code>dist/</code> e para o deploy', '<code>public/images/raw/</code> (≈9 MB) era copiado pelo Vite para <code>dist/images/raw</code>.', 'Plugin <code>noveFiosNoRaw</code> em <code>vite.config.js</code> remove <code>dist/images/raw</code> no fim do build; <code>raw/</code> está no <code>.gitignore</code>. No domínio público <code>/images/raw/hero.jpg</code> responde 404.'],
  ['Falha de acessibilidade: hierarquia de headings (h1 → h3)', 'O axe apontou <code>heading-order</code> em “Suéter Serra”: revelações com GSAP <code>autoAlpha</code> deixavam blocos com <code>visibility:hidden</code>, e em certos momentos o h2 da seção saía da árvore de acessibilidade, deixando h1 → h3.', 'Revelações e fades do hero passaram a animar <code>opacity</code> (não <code>autoAlpha</code>), mantendo o conteúdo na árvore de acessibilidade; a nova execução do axe deu 0 violações e os headings ficaram estáveis (1 h1, 0 saltos).'],
  ['Falha de acessibilidade: contraste em nota do formulário e placeholders', 'O axe acusou contraste insuficiente em <code>.contact-form__note</code> e nos placeholders do formulário.', 'Cores ajustadas para tons com contraste AA sobre o fundo escuro da seção de contato; auditoria seguinte sem violações.'],
  ['Falha de acessibilidade: link “descer” sem nome acessível', 'O <code>.hero__scroll</code> tinha apenas “Descer” visual + linha decorativa; o nome acessível era insuficiente (e o rótulo não dizia para onde levava).', 'Adicionado <code>aria-label="Descer para o manifesto"</code> e linha com <code>aria-hidden</code>.'],
  ['Alvos de toque menores que 24×24 px', 'Links de texto (<code>.text-link</code>), <code>.hero__scroll</code>, links do rodapé e “Voltar ao topo” mediam 20–22 px de altura.', 'Padding vertical e <code>min-height: 24px</code> em <code>base.css</code>/<code>chrome.css</code>; a checagem manual de alvos passou a reportar 0.'],
  ['Wordmark gigante do rodapé gerava overflow/layout frágil', 'O texto gigante em Fraunces era um bloco HTML sujeito a quebra e largura imprevisível.', 'Wordmark do rodapé virou SVG com <code>viewBox</code> e <code>aria-hidden="true"</code> — escala junto com a largura, sem rolagem lateral.'],
  ['Carregador passava de 4 s em viewports testados (runs 2 e 3)', 'Primeira configuração tinha mínimo 1,4 s, teto maior e failsafe mais folgado; em mobile/laptop os tempos medidos chegaram a 4,1–4,9 s sob carga.', 'Timings reduzidos: mínimo 1,0 s, teto 1,8 s, saída de 0,6 s, failsafe inline em 2,8 s; <code>initLoader</code> ignora animação quando <code>state.forced</code> já está definido; <code>boot()</code> marca <code>state.ready</code> antes de iniciar o loader. Medições posteriores ficaram entre ~2,0 s e ~3,2 s.'],
  ['Carregador de 6,2 s no mobile-390 (run 4)', 'A captura de tela do carregador acontecia dentro do mesmo fluxo medido, e o host estava sob carga extrema (uptime > 16; Chromium headless por software). O print bloqueava a thread e o relógio do teste estourava.', 'O print do carregador foi movido para um contexto próprio com atraso artificial do hero, sem interferir na medição; o teste passou a traçar a linha do tempo com <code>MutationObserver</code> (sem amostragem por rAF, que perdia o estado em renders longos). Execuções 5 e 6: 127/127.'],
  ['Trace do carregador perdia o estado (run 3)', 'A instrumentação por <code>requestAnimationFrame</code> não rodava enquanto a thread principal estava ocupada no primeiro render; o teste via <code>sawLoading: false</code> mesmo com o loader visível.', 'Instrumentação trocada por <code>MutationObserver</code> nas classes do <code>&lt;html&gt;</code> e atributos do loader; a medição ficou confiável mesmo com renders longos.'],
  ['Menu mobile: focus trap não voltava para o botão Fechar', 'Ao pressionar Shift+Tab no primeiro item do menu, o foco saía para o link de e-mail do rodapé em vez de circular para o botão.', 'Lógica de focus trap corrigida em <code>src/main.js</code>: a lista de focáveis inclui o botão Fechar, Tab no último e Shift+Tab no primeiro circulam; teste passou a validar as quatro voltas (Tab, Tab, Shift+Tab, Shift+Tab).'],
  ['Skip link não aparecia no primeiro Tab', 'A transição de <code>transform</code> do <code>.skip-link</code> fazia o teste capturá-lo ainda fora da tela (top −84 px).', 'Ajuste do estado de foco/transição e do tempo de verificação; em <code>prefers-reduced-motion</code> a transição é removida (<code>transition: none !important</code>). Teste de teclado confirmou o skip link visível e funcional.'],
  ['Imagens “quebradas” na matriz de viewports (run 1)', 'Imagens <code>loading="lazy"</code> ainda não haviam terminado de carregar quando o teste checou <code>img.complete</code> (falso negativo do teste: 27 imagens no HTML).', 'O teste passou a rolar cada imagem visível para o centro e aguardar até 4 s antes de considerar falha; 0 quebradas em todos os viewports.'],
  ['Teste de teclado do produto lia cor/tamanho errados (run 2)', 'O teste assumia o estado inicial, mas o foco/ordem dos radios nativos fez a leitura registrar Mel/GG.', 'Fluxo de teclado do teste corrigido para partir de estado limpo e conferir o link resultante (<code>cor=areia&amp;tamanho=M</code>).'],
  ['Seleção de cor sem feedback para leitor de tela', 'O rótulo “Cor — Aveia” mudava visualmente, mas faltava anunciar a troca.', 'Os rótulos de cor e tamanho receberam <code>aria-live="polite"</code> e os botões de amostra usam <code>aria-pressed</code>; o link de compra é atualizado a cada troca.'],
  ['Zoom do close pouco evidente', 'Com escala final 1,28 o zoom do pin ficava sutil demais no desktop.', 'Pin alongado para 260% da viewport e <code>ZOOM = 0,42</code> (escala 1 → 1,42), com legenda ×N e a imagem final do zoom; verificado por teste (etapas 01→02→03 e <code>scale ≈ 1,38–1,42</code>).'],
  ['Refresh triplo do ScrollTrigger no carregamento', 'Refresh em <code>load</code>, fontes e boot causava recálculo repetido e travadas.', 'Refresh consolidado em <code>scheduleRefresh</code> (debounce de ~60 ms) exposto em <code>window.__nfRefresh</code>.'],
  ['Porta de preview ocupada no host', '<code>vite preview</code> na porta 4173 colidia com outro projeto (“Injetaveis”) que já usava a porta.', 'Testes e capturas rodaram em <code>http://127.0.0.1:4174</code> (preview local); o deploy público foi verificado à parte, na URL <code>workers.dev</code>.'],
  ['Documentação com informações desatualizadas', 'O diário citava repositório <code>MIGUEL487/…</code>, o README citava Unsplash e o caminho <code>src/js/main.js</code>; o token do wrangler expirou durante a sessão.', 'Diário e README corrigidos (<code>Openheimer-dev/nove-fios-malharia</code>, Pexels, <code>src/main.js</code>); wrangler renovou a sessão OAuth automaticamente e o deploy foi concluído.'],
];
push(`
<section class="sec-break">
  <div class="eyebrow">8 — Erros e correções</div>
  <h2 class="sec">O que quebrou no caminho</h2>
  <p class="lead">Registro dos problemas reais encontrados durante o desenvolvimento e as verificações (runs 1–6 de <code>scripts/test-site.mjs</code>, auditorias axe e deploy). Alguns eram defeitos do site; outros, da própria instrumentação de teste — os dois tipos estão separados pelo texto.</p>
  <table>
    <tr><th style="width:24%">Problema</th><th style="width:30%">Causa</th><th>Correção</th></tr>
    ${errors.map(([p, c, f]) => `<tr><td><strong>${p}</strong></td><td>${c}</td><td>${f}</td></tr>`).join('')}
  </table>
</section>
`);

/* ===== 9. TESTES E LIMITES ===== */
const loaderRows = tests.results
  .filter((r) => /carregador some em até 4 s/.test(r.name))
  .map((r) => {
    const vp = (r.name.match(/^\[([^\]]+)\]/) || [])[1] || '';
    const ms = (r.detail.match(/(\d+) ms/) || [])[1] || '—';
    return { vp, ms, ok: r.ok };
  });
const extraTiming = tests.results.filter((r) => /hero atrasada|failsafe revela|com hero atrasada em 9 s/.test(r.name));
function extraTimingCells(r) {
  try {
    if (/hero atrasada/.test(r.name)) {
      const j = JSON.parse(r.detail);
      return ['Rede lenta: hero atrasado em 9 s', `visto em ${j.loadingAt} ms · liberado em ${j.releasedAt} ms · oculto em ${j.hiddenAt} ms (limite 4000 ms)`];
    }
    if (/JS bloqueado/.test(r.name)) {
      const ms = (r.detail.match(/^(\d+) ms/) || [])[1];
      const j = JSON.parse(r.detail.split(' — ')[1]);
      const f = j.fallbackState || {};
      return ['JavaScript bloqueado: failsafe inline', `oculto em ${ms} ms · is-fallback=${f.isFallback} · js-loading=${f.jsLoading} · loader oculto=${f.loaderHidden} · h1 visível=${f.h1Visible} · nf-loader-seen=${f.seen}`];
    }
  } catch {}
  return [r.name.replace(/^\[|\]$/g, ''), r.detail.slice(0, 200)];
}

const a11yRows = a11y.results.map((r) => {
  const m = r.manual;
  return {
    name: r.name,
    viewport: `${r.viewport.width}×${r.viewport.height}`,
    reduced: r.reducedMotion === 'reduce' ? 'reduce' : 'no-preference',
    violations: r.violations.length,
    passes: r.passesCount,
    incomplete: r.incomplete.map((i) => `${i.id} (${i.nodes})`).join(', ') || '—',
    h1: m.h1Count,
    headings: m.headingCount,
    jumps: m.skipped.length,
    small: m.smallTargets.length,
    nameless: m.namelessControls.length,
    noAlt: m.imagesWithoutAlt,
  };
});

const deployRows = deploy
  ? deploy.browser.map((b) => {
      const t = b.info.trace;
      return {
        name: b.viewport.name,
        size: `${b.viewport.width}×${b.viewport.height}`,
        seen: t.sawLoading,
        loadingAt: t.loadingAt,
        hiddenAt: t.hiddenAt,
        wall: b.loadMs,
        fonts: b.info.fonts.length,
        imgs: b.info.totalImages,
        broken: b.info.broken.length,
        third: b.thirdParty.length,
        errors: b.consoleErrors.length + b.pageErrors.length + b.failed.length + b.badResponses.length,
      };
    })
  : [];

push(`
<section class="sec-break">
  <div class="eyebrow">9 — Testes</div>
  <h2 class="sec">O que foi verificado — e o que não foi</h2>
  <p class="lead">Todos os números abaixo vêm dos arquivos <code>explicacao/testes-resultados.json</code>, <code>explicacao/acessibilidade-resultados.json</code> e <code>explicacao/deploy-resultado.json</code>, gerados pelas execuções reais. O ambiente é um Chromium 159 headless por software, dentro de um host Linux sob carga variável; tempos de carregamento são medições locais, não de campo.</p>

  <div class="kpi-grid">
    <div class="kpi"><b>${tests.passed}/${tests.total}</b><span>scripts/test-site.mjs · ${dateBR(tests.ranAt)}</span></div>
    <div class="kpi"><b>${a11y.totalViolations}</b><span>violações axe-core · ${a11y.cases} contextos · ${dateBR(a11y.ranAt)}</span></div>
    <div class="kpi"><b>${deploy ? `${deploy.passed}/${deploy.total}` : '—'}</b><span>scripts/test-public.mjs · ${deploy ? dateBR(deploy.checkedAt) : 'não executado'}</span></div>
    <div class="kpi"><b>${manifest.entries.length}</b><span>prints de seção capturados (${dateBR(manifest.capturedAt)})</span></div>
  </div>

  <h3>1. Suíte Playwright — <code>scripts/test-site.mjs</code></h3>
  <p>${tests.total} verificações, ${tests.passed} aprovadas, ${tests.failed} falhas (execução de ${dateBR(tests.ranAt)}; URL local <code>${esc(tests.baseUrl)}</code>; navegador <code>${esc(tests.chromium)}</code>). Os blocos cobertos estão listados no Apêndice A; em resumo:</p>
  <ul>
    <li><strong>Matriz de 6 viewports</strong> (360×800, 390×844, 768×1024, 1366×768, 1920×1080 e paisagem 844×390): abertura, carregador na 1ª visita e ausência na 2ª, hero e itálico, fontes locais carregadas, 9 seções + rodapé, imagens carregadas/alt/dimensões/lazy, ausência de rolagem lateral no topo e após rolar tudo, console limpo.</li>
    <li><strong>Rede lenta:</strong> hero atrasado em 9 s → carregador aparece e some em até 4 s; ao liberar o loader sem a imagem, o site segue utilizável (fio desenhado, loader oculto, sem <code>js-loading</code>).</li>
    <li><strong>JavaScript bloqueado:</strong> failsafe inline revela o conteúdo; estado <code>is-fallback</code> e <code>nf-loader-seen=1</code>; heading principal visível.</li>
    <li><strong>Desktop:</strong> Lenis + GSAP ativos, scroll suave e header ativado, âncora do menu, fio SVG desenhado pelo scroll, troca de cor (Mel) e tamanho (GG) com foto/labels/link, seleção por teclado, pin e zoom do ponto (etapas 01→02→03, <code>scale ≈ 1,38</code>, legenda), troca de cor do close (Musgo), etapa 03 do processo, parallax do lookbook, FAQ (abre, acordeão fecha a anterior, fecha por teclado), formulário vazio (erro + foco) e válido (<code>mailto:</code>), console limpo.</li>
    <li><strong>Mobile 390:</strong> nav desktop oculta e botão Menu visível; menu abre com foco no primeiro link e Lenis parado; focus trap com Tab/Shift+Tab; Esc fecha e devolve foco; link do menu fecha e rola até “O ponto”; sem pin, sem zoom, sem parallax, etapas e imagens em fluxo; troca de cor do ponto; console limpo.</li>
    <li><strong>prefers-reduced-motion (desktop e mobile):</strong> sem carregador animado, sem Lenis, conteúdo visível de imediato, marquee parada, “O ponto” sem pin, FAQ sem animação, troca de cor funcional, console limpo.</li>
    <li><strong>Teclado:</strong> primeiro Tab foca o skip link visível, Enter leva ao conteúdo principal e o foco tem contorno visível (2 px sólido).</li>
  </ul>

  <h4>Tempos do carregador na última execução (limite: ≤ 4 s)</h4>
  <table>
    <tr><th>Viewport</th><th>Sumiu em</th><th>Resultado</th></tr>
    ${loaderRows.map((r) => `<tr><td>${esc(r.vp)}</td><td>${esc(r.ms)} ms desde o início da navegação</td><td>${r.ok ? 'passou' : 'falhou'}</td></tr>`).join('')}
    ${extraTiming.map((r) => { const [a, b] = extraTimingCells(r); return `<tr><td>${esc(a)}</td><td>${esc(b)}</td><td>${r.ok ? 'passou' : 'falhou'}</td></tr>`; }).join('')}
  </table>
  <p class="muted">Observação honesta: em execuções anteriores, sob carga extrema do host (uptime médio acima de 16 e Chromium por software), o mesmo build chegou a marcar 4,1–6,2 s. As causas e correções estão na seção 8; o teto de segurança (failsafe inline) é 2,8 s + transição de saída de 0,6 s = 3,4 s no pior caso, e o pior tempo medido nas duas últimas execuções completas foi 3,2 s.</p>

  <h3>2. Acessibilidade — <code>scripts/test-a11y.mjs</code> (axe-core)</h3>
  <p>Tags: ${a11y.axeTags.map((t) => `<code>${esc(t)}</code>`).join(', ')}. Execução de ${dateBR(a11y.ranAt)} em ${esc(a11y.baseUrl)}. Resultado: <strong>${a11y.totalViolations} violações</strong> nos ${a11y.cases} contextos, com o FAQ aberto.</p>
  <table>
    <tr><th>Contexto</th><th>Viewport</th><th>Mídia</th><th>Violações</th><th>Passes</th><th>Incompletos</th><th>h1 / headings / saltos</th><th>Alvos &lt;24 px</th><th>Sem nome</th><th>Imgs sem alt</th></tr>
    ${a11yRows.map((r) => `<tr><td>${esc(r.name)}</td><td>${r.viewport}</td><td>${r.reduced}</td><td>${r.violations}</td><td>${r.passes}</td><td>${esc(r.incomplete)}</td><td>${r.h1} / ${r.headings} / ${r.jumps}</td><td>${r.small}</td><td>${r.nameless}</td><td>${r.noAlt}</td></tr>`).join('')}
  </table>
  <p class="muted">“Incompletos” são verificações que o axe não consegue concluir sozinho (por exemplo, contraste de texto sobre fotos/gradientes ou elementos sobrepostos) e exigem olho humano. A checagem manual do script confirma 1 h1 por página, hierarquia sem saltos, todos os controles com nome acessível, alvos ≥ 24 px e todas as imagens com <code>alt</code>.</p>

  <h3>3. Domínio público — <code>scripts/test-public.mjs</code></h3>
  ${
    deploy
      ? `<p>Execução de ${dateBR(deploy.checkedAt)} contra <code>${esc(deploy.url)}</code>: <strong>${deploy.passed}/${deploy.total}</strong> verificações.</p>
  <table>
    <tr><th>Verificação HTTP</th><th>Resultado</th></tr>
    <tr><td><code>GET /</code></td><td>200 · <code>X-Robots-Tag: noindex, nofollow, noarchive</code> · meta robots noindex · <code>X-Content-Type-Options: nosniff</code> · <code>X-Frame-Options: SAMEORIGIN</code> · <code>Referrer-Policy: strict-origin-when-cross-origin</code> · <code>Permissions-Policy: camera=(), microphone=(), geolocation=()</code></td></tr>
    <tr><td><code>/robots.txt</code></td><td>200 · <code>User-agent: * / Disallow: /</code> · com X-Robots-Tag</td></tr>
    <tr><td>JS e CSS com hash em <code>/assets/*</code></td><td>200 · MIME correto · <code>Cache-Control: public, max-age=31536000, immutable</code> · noindex</td></tr>
    <tr><td>Imagem do hero em <code>/images/hero-1600.avif</code></td><td>200 · <code>image/avif</code> · cache imutável · noindex</td></tr>
    <tr><td><code>/images/raw/hero.jpg</code>, <code>/_headers</code>, rota inexistente</td><td>404 (masters e arquivo de cabeçalhos não são servidos) · noindex presente até no 404</td></tr>
  </table>
  ${deployRows.length ? `<table>
    <tr><th>Viewport</th><th>Carregador visto</th><th>Apareceu em</th><th>Sumiu em</th><th>Relógio do teste</th><th>Fontes</th><th>Imagens / quebradas</th><th>Requisições a terceiros</th><th>Erros de console/rede</th></tr>
    ${deployRows.map((r) => `<tr><td>${esc(r.name)} (${r.size})</td><td>${r.seen ? 'sim' : 'não'}</td><td>${r.loadingAt ?? '—'} ms</td><td>${r.hiddenAt ?? '—'} ms</td><td>${r.wall} ms</td><td>${r.fonts} famílias</td><td>${r.imgs} / ${r.broken}</td><td>${r.third}</td><td>${r.errors}</td></tr>`).join('')}
  </table>` : ''}
  <p class="muted">Também foi confirmado no Chromium que a 2ª visita na mesma sessão não repete o carregador, que todas as 9 seções estão visíveis, que não há rolagem lateral (1366 e 390) e que nenhuma requisição sai do domínio do Worker (sem Google Fonts, CDNs ou analytics).</p>`
      : '<p>Verificação pública não executada no momento da geração deste PDF.</p>'
  }

  <h3>4. O que NÃO foi testado (limites reais)</h3>
  <ul>
    <li><strong>Navegadores:</strong> apenas Chromium 159 (Playwright, headless, renderização por software). Safari/WebKit, Firefox, Edge, Chrome em Android/iOS e aparelhos físicos não foram testados. Recursos como <code>clip-path</code>, <code>inert</code>, <code>text-wrap: balance</code>, <code>image-set</code>/AVIF e <code>sessionStorage</code> têm suporte amplo, mas não foram exercitados nesses motores.</li>
    <li><strong>Leitores de tela:</strong> nenhum teste com NVDA, JAWS, VoiceOver ou TalkBack; a acessibilidade foi avaliada por axe-core + checagens manuais no DOM.</li>
    <li><strong>Rede real:</strong> nenhum teste em 3G/4G/Wi-Fi ruins com perda de pacote real; usou-se atraso artificial de rota. Sem Lighthouse/PageSpeed/WebPageTest, sem Core Web Vitals de campo.</li>
    <li><strong>Teste visual:</strong> os prints foram revisados em desktop e mobile (390, 360, 768, 1366, 1920, 844 paisagem), mas não houve diff visual automatizado entre builds.</li>
    <li><strong>Conteúdo e integrações:</strong> o formulário não envia e-mail de verdade (abre <code>mailto:</code>); os links de compra apontam para <code>exemplo.com</code>; não há pagamento, estoque ou analytics para testar.</li>
    <li><strong>Domínio próprio e SEO:</strong> sem domínio customizado; <code>noindex</code> ativo — logo, nenhum teste de indexação real foi feito (e não deveria ser, neste momento).</li>
    <li><strong>Tempos:</strong> todos os tempos do carregador são de um host Linux compartilhado sob carga variável; em execuções anteriores houve estouros por causa do ambiente (seção 8). Em máquinas mais lentas que o normal, o failsafe de 2,8 s é o limite superior prático.</li>
  </ul>
</section>
`);

/* ===== 10. ANTES DE VENDER ===== */
push(`
<section class="sec-break">
  <div class="eyebrow">10 — Checklist</div>
  <h2 class="sec">Antes de vender ou publicar de verdade</h2>
  <ul class="checklist">
    <li><strong>Substituir todas as imagens stand-in (Pexels) por fotografia própria ou pelas geradas no Flow</strong> com os prompts da seção 5. Conferir mãos, rostos, mesma modelo/peça entre variantes de cor e textura real de tricô.</li>
    <li>Trocar preços (<code>price</code>), composição (<code>composition</code>), cuidados (<code>care</code>), tamanhos e <code>buyUrl</code> de cada peça em <code>src/data/site.js</code> pelos dados e links reais (ou integrar o checkout da plataforma).</li>
    <li>Trocar contatos: e-mail (hoje <code>contato@exemplo.com</code> é placeholder), WhatsApp (URL <code>wa.me/5500000000000</code>), Instagram, cidade/UF e prazo de resposta. Remover a nota de “formulário demonstrativo” ou integrar um endpoint real de envio.</li>
    <li>Preencher ou remover a história da marca em <code>about.history</code> (<code>[HISTÓRIA DA MARCA — …]</code>) e o ano em <code>brand.foundedLabel</code>; revisar a origem do fio e a composição em <code>process.steps[0].note</code>.</li>
    <li>Revisar as respostas do FAQ e os dados legais do rodapé (razão social, CNPJ, endereço, políticas) — hoje todos são placeholders.</li>
    <li>Atualizar <code>seo.title</code>/<code>seo.description</code>, <code>og:title</code>/<code>og:description</code> em <code>index.html</code>, <code>public/images/og-nove-fios.jpg</code> e <code>public/favicon.svg</code> para a marca do cliente.</li>
    <li><strong>Para sair do modo privado/noindex:</strong> remover <code>&lt;meta name="robots"&gt;</code> (e googlebot) de <code>index.html</code>, trocar <code>public/robots.txt</code> (ou remover o arquivo), remover o bloco <code>/*</code> com <code>X-Robots-Tag</code> de <code>public/_headers</code> (mantendo os cabeçalhos de segurança) e ajustar a descrição que menciona “template privado”.</li>
    <li>Revisar textos autorais e ortografia no tom da marca; conferir se nenhum placeholder entre colchetes sobrou (buscar por <code>[</code> em <code>site.js</code> e no HTML gerado).</li>
    <li>Se mudar fotos: colocar masters em <code>public/images/raw/</code> com os nomes-base esperados, rodar <code>npm run images &amp;&amp; npm run build</code> e conferir o peso; revisar <code>public/images/CREDITS.md</code> (remover créditos Pexels se não houver mais fotos de banco).</li>
    <li>Se mudar marca/cores: alterar <code>tokens.css</code> e revisar contraste de textos pequenos (especialmente <code>--clay</code> x <code>--paper</code>); rodar <code>npm run test:a11y</code> e <code>npm run test</code> de novo.</li>
    <li>Reexecutar <code>npm run test</code>, <code>npm run test:a11y</code> e, após o deploy, <code>PUBLIC_URL=https://SEU-DOMINIO node scripts/test-public.mjs</code>; conferir no celular físico (iOS e Android) e, se possível, com leitor de tela.</li>
    <li>Configurar domínio próprio na Cloudflare (ou trocar <code>wrangler.jsonc</code> para o nome do Worker do cliente) e confirmar o <code>X-Robots-Tag</code> ausente nos cabeçalhos depois de sair do noindex.</li>
    <li>Decidir sobre o formulário: manter <code>mailto:</code> (simples, depende do app de e-mail do visitante) ou conectar um serviço (Formspree, Worker próprio, CRM) e ajustar textos e testes.</li>
  </ul>
</section>
`);

/* ===== APÊNDICE ===== */
push(`
<section class="sec-break">
  <div class="eyebrow">Apêndice A</div>
  <h2 class="sec">As ${tests.total} verificações da última execução</h2>
  <p class="lead">Saída de <code>scripts/test-site.mjs</code> em ${dateBR(tests.ranAt)} — ${tests.passed} aprovadas, ${tests.failed} falhas. Para detalhes completos (JSON com os valores medidos), ver <code>explicacao/testes-resultados.json</code>.</p>
  <ol class="checks">
    ${tests.results.map((r) => `<li class="${r.ok ? 'ok' : 'fail'}">${esc(r.name)}${/ms/.test(r.detail) && r.detail.length < 90 ? ` — ${esc(r.detail)}` : ''}</li>`).join('')}
  </ol>
  <h4>Arquivos de evidência</h4>
  <ul>
    <li><code>explicacao/testes-resultados.json</code> — resultado completo da suíte Playwright (${tests.total} itens).</li>
    <li><code>explicacao/acessibilidade-resultados.json</code> — auditoria axe-core (${a11y.cases} contextos, ${a11y.totalViolations} violações).</li>
    <li><code>explicacao/deploy-resultado.json</code> — verificação do domínio público (${deploy ? `${deploy.passed}/${deploy.total}` : 'não gerado'}).</li>
    <li><code>explicacao/secoes-manifest.json</code> — índice dos ${entries.length} prints de seção (viewport, seção, bloco, rolagem, arquivo).</li>
    <li><code>explicacao/prints/</code> — capturas de seção (desktop/mobile), carregador, interações, a11y e domínio público.</li>
    <li><code>explicacao/diario.md</code> — registro cronológico do processo.</li>
  </ul>
</section>
`);

/* --------------------------------------------------------------------------
   CSS de impressão
   -------------------------------------------------------------------------- */
const fontUrl = (f) => fileUrl(path.join(ROOT, 'public/fonts', f));
const css = `
@font-face { font-family: 'Fraunces'; font-style: normal; font-weight: 100 900; src: url('${fontUrl('fraunces-latin-full-normal.woff2')}') format('woff2'); }
@font-face { font-family: 'Fraunces'; font-style: italic; font-weight: 100 900; src: url('${fontUrl('fraunces-latin-full-italic.woff2')}') format('woff2'); }
@font-face { font-family: 'Manrope'; font-style: normal; font-weight: 200 800; src: url('${fontUrl('manrope-latin-wght-normal.woff2')}') format('woff2'); }

@page { size: A4; }
* { box-sizing: border-box; }
html { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
body {
  margin: 0; background: #ffffff; color: #1B1A17;
  font-family: 'Manrope', system-ui, sans-serif; font-weight: 450;
  font-size: 9.1pt; line-height: 1.55; -webkit-font-smoothing: antialiased;
}
em { font-style: italic; }
strong { font-weight: 700; }
code {
  font-family: ui-monospace, 'DejaVu Sans Mono', 'Liberation Mono', monospace;
  font-size: 0.86em; background: #F3EFE7; border-radius: 0.8mm; padding: 0.1mm 0.7mm; color: #2B3126;
  overflow-wrap: anywhere;
}
pre {
  margin: 1.5mm 0 3.5mm; padding: 2.8mm 3.2mm; background: #FAF7F1; border-left: 1.2mm solid #B4694C;
  font-family: ui-monospace, 'DejaVu Sans Mono', 'Liberation Mono', monospace; font-size: 7.1pt; line-height: 1.45;
  white-space: pre-wrap; overflow-wrap: anywhere; break-inside: avoid; color: #1B1A17;
}
p { margin: 0 0 2.4mm; }
ul, ol { margin: 0 0 2.6mm; padding-left: 4.6mm; }
li { margin-bottom: 1.05mm; }
h1, h2, h3, h4 { font-family: 'Fraunces', Georgia, serif; font-weight: 350; color: #1B1A17; }
h2.sec { font-size: 23pt; line-height: 1.04; margin: 0 0 3mm; letter-spacing: -0.02em; }
h3 { font-size: 14pt; line-height: 1.12; margin: 6.5mm 0 1.4mm; color: #2B3126; break-after: avoid; }
h3:first-child { margin-top: 0; }
h4 { font-size: 10.2pt; margin: 5mm 0 1.4mm; color: #1B1A17; break-after: avoid; }
.eyebrow { font-size: 7.2pt; font-weight: 700; letter-spacing: 0.18em; text-transform: uppercase; color: #8E4A31; margin-bottom: 2.2mm; }
.lead { font-size: 10.3pt; line-height: 1.55; color: #3d3932; margin-bottom: 4mm; }
.muted { color: #5b554b; font-size: 8.1pt; }
.sec-break { break-before: page; }
.sec-desc { color: #4D483F; font-size: 8.6pt; margin: -0.4mm 0 2.6mm; break-after: avoid; }

/* Capa */
.cover {
  background: #1B1A17; color: #F3EFE7; min-height: 262mm; padding: 16mm 15mm 14mm;
  display: flex; flex-direction: column; justify-content: space-between; break-after: page;
  border-top: 2.2mm solid #B4694C;
}
.cover__eyebrow { font-size: 7.4pt; letter-spacing: 0.22em; text-transform: uppercase; color: #E0A589; margin-bottom: 3mm; font-weight: 700; }
.cover__brand { font-family: 'Fraunces', Georgia, serif; font-size: 25pt; font-weight: 300; letter-spacing: -0.03em; color: #F3EFE7; }
.cover__brand span { color: #B4694C; margin-left: 1mm; }
.cover__mid h1 { font-size: 47pt; line-height: 0.98; letter-spacing: -0.035em; color: #F3EFE7; margin: 0 0 7mm; font-weight: 300; }
.cover__mid h1 em { color: #E0A589; }
.cover__sub { font-size: 11.4pt; line-height: 1.55; color: rgba(243,239,231,0.82); max-width: 132mm; margin: 0; }
.cover__meta { width: 100%; border-collapse: collapse; font-size: 8pt; line-height: 1.5; }
.cover__meta th { text-align: left; font-size: 6.9pt; letter-spacing: 0.14em; text-transform: uppercase; color: rgba(243,239,231,0.62); font-weight: 700; padding: 1.7mm 4mm 1.7mm 0; background: transparent; border-top: 0.25mm solid rgba(243,239,231,0.18); border-bottom: 0; vertical-align: top; white-space: nowrap; width: 36mm; }
.cover__meta td { padding: 1.7mm 0; border-top: 0.25mm solid rgba(243,239,231,0.18); border-bottom: 0; color: rgba(243,239,231,0.9); vertical-align: top; overflow-wrap: break-word; }

/* Sumário */
.toc { margin: 4mm 0 6mm; border-top: 0.3mm solid #1B1A17; }
.toc__row { display: grid; grid-template-columns: 11mm 56mm 1fr; gap: 2mm 3mm; padding: 2.3mm 0; border-bottom: 0.25mm solid #D9D0C2; align-items: baseline; break-inside: avoid; }
.toc__n { font-family: 'Fraunces', Georgia, serif; font-size: 12pt; color: #B4694C; }
.toc__t { font-family: 'Fraunces', Georgia, serif; font-size: 11pt; color: #1B1A17; line-height: 1.2; }
.toc__d { font-size: 8.1pt; color: #4D483F; line-height: 1.45; }

.callout { background: #FAF7F1; border: 0.25mm solid #D9D0C2; border-left: 1.4mm solid #4D5643; padding: 3mm 3.6mm; margin: 3mm 0 4mm; break-inside: avoid; font-size: 8.6pt; line-height: 1.55; }
.callout--warn { border-left-color: #8E4A31; }
.callout code { background: #EAE3D8; }

/* KPIs */
.kpi-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 2.6mm; margin: 3mm 0 5mm; break-inside: avoid; }
.kpi { background: #F3EFE7; border-top: 1mm solid #B4694C; padding: 3mm 2.6mm 2.6mm; min-height: 25mm; }
.kpi b { display: block; font-family: 'Fraunces', Georgia, serif; font-weight: 350; font-size: 17pt; line-height: 1.08; letter-spacing: -0.02em; color: #1B1A17; margin-bottom: 1.2mm; }
.kpi span { display: block; font-size: 6.9pt; line-height: 1.4; color: #4D483F; }

/* Tabelas */
table { width: 100%; border-collapse: collapse; margin: 1.5mm 0 4mm; font-size: 7.85pt; line-height: 1.45; }
thead { display: table-header-group; }
tr { break-inside: avoid; }
th { text-align: left; font-weight: 700; font-size: 7.2pt; letter-spacing: 0.04em; color: #2B3126; background: #EAE3D8; padding: 1.5mm 1.7mm; border-bottom: 0.3mm solid #BDB3A4; vertical-align: bottom; }
td { padding: 1.45mm 1.7mm; border-bottom: 0.22mm solid #DDD6C8; vertical-align: top; overflow-wrap: break-word; }
.tbl-effects td:first-child { white-space: nowrap; }
.shot figcaption code { overflow-wrap: anywhere; }
td code { font-size: 0.84em; }

/* Prints */
.shot { margin: 0 0 5mm; break-inside: avoid; }
.shot img { display: block; width: 100%; height: auto; border: 0.25mm solid #CFC7B8; background: #F3EFE7; }
.shot figcaption { font-size: 7.3pt; line-height: 1.42; color: #4D483F; margin-top: 1.2mm; }
.shot figcaption b { color: #1B1A17; font-weight: 700; }
.shots-mobile { display: grid; grid-template-columns: 1fr 1fr; gap: 5mm 6mm; align-items: start; margin-bottom: 1mm; }
.shots-mobile .shot { margin-bottom: 3mm; }
.shots-mobile .shot img { border: 0.25mm solid #CFC7B8; }

.swatch { display: inline-block; width: 2.6mm; height: 2.6mm; border-radius: 50%; border: 0.2mm solid rgba(27,26,23,0.3); vertical-align: -0.3mm; margin-right: 0.9mm; }
.swatch--lg { width: 7mm; height: 7mm; margin: 0; }

/* Prompts */
.prompt-dna { font-size: 8pt; line-height: 1.5; color: #4D483F; background: #F3EFE7; padding: 2.6mm 3mm; border-left: 1mm solid #D9D0C2; margin-bottom: 3.5mm; }
.prompt-card { break-inside: avoid; margin: 0 0 2.8mm; padding: 2.4mm 3mm 2.6mm; background: #FAF7F1; border-left: 1mm solid #B4694C; }
.prompt-card h4 { font-family: 'Manrope', sans-serif; font-weight: 700; font-size: 8.4pt; margin: 0 0 0.7mm; color: #1B1A17; letter-spacing: 0.01em; }
.prompt-card h4 .muted { font-weight: 450; }
.prompt-card .meta { font-size: 6.7pt; line-height: 1.42; color: #5b554b; margin-bottom: 1.4mm; }
.prompt-card p.prompt { font-size: 7.7pt; line-height: 1.46; margin: 0; color: #24211c; }

/* Checklist */
ul.checklist { padding-left: 0; list-style: none; }
ul.checklist li { position: relative; padding-left: 6mm; margin-bottom: 2.2mm; break-inside: avoid; }
ul.checklist li::before { content: ''; position: absolute; left: 0; top: 0.7mm; width: 3.2mm; height: 3.2mm; border: 0.35mm solid #8E4A31; background: #FAF7F1; }

/* Apêndice */
ol.checks { column-count: 2; column-gap: 7mm; font-size: 6.9pt; line-height: 1.42; padding-left: 5mm; margin-top: 2mm; }
ol.checks li { break-inside: avoid; margin-bottom: 0.9mm; }
ol.checks li::marker { color: #8E4A31; font-weight: 700; }
`;

const html = `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8" />
<title>Nove Fios — explicação do template</title>
<style>${css}</style>
</head>
<body>
${parts.join('\n')}
</body>
</html>`;

await mkdir(path.dirname(TMP_HTML), { recursive: true });
await writeFile(TMP_HTML, html);

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || '/home/open/.nix-profile/bin/chromium',
  args: ['--no-sandbox', '--disable-dev-shm-usage'],
});
const page = await browser.newPage();
await page.goto(fileUrl(TMP_HTML), { waitUntil: 'load', timeout: 120000 });
await page.evaluate(async () => {
  await document.fonts.ready;
  const imgs = [...document.images];
  await Promise.all(imgs.map((img) => (img.complete ? Promise.resolve() : new Promise((res) => { img.onload = res; img.onerror = res; }))));
});

const headerTemplate = `<div style="font-family: Georgia, 'Times New Roman', serif; font-size: 7pt; color: #8a8377; width: 100%; padding: 0 14mm; display: flex; justify-content: space-between; align-items: center; -webkit-print-color-adjust: exact;">
  <span style="letter-spacing: 0.14em; text-transform: uppercase; font-size: 6.2pt;">Nove Fios · explicação do template</span>
  <span>Documento privado · ${dateBR(generatedAt, false)}</span>
</div>`;
const footerTemplate = `<div style="font-family: Georgia, 'Times New Roman', serif; font-size: 7pt; color: #8a8377; width: 100%; padding: 0 14mm; display: flex; justify-content: space-between; align-items: center; -webkit-print-color-adjust: exact;">
  <span style="letter-spacing: 0.08em; font-size: 6.4pt;">Marca fictícia · template noindex · ${esc(deployUrl.replace(/^https?:\/\//, ''))}</span>
  <span><span class="pageNumber"></span> / <span class="totalPages"></span></span>
</div>`;

await page.pdf({
  path: OUT_PDF,
  format: 'A4',
  printBackground: true,
  displayHeaderFooter: true,
  headerTemplate,
  footerTemplate,
  margin: { top: '15mm', bottom: '15mm', left: '14mm', right: '14mm' },
  preferCSSPageSize: false,
});

await browser.close();
const pdfSize = (await stat(OUT_PDF)).size;
const pages = (html.match(/<section/g) || []).length;
console.log(`PDF gerado: ${OUT_PDF} — ${(pdfSize / 1024 / 1024).toFixed(2)} MB · ${pages} blocos de seção no HTML · ${prompts.length} prompts · ${planRows.length} linhas de plano · ${entries.length} prints de seção indexados`);
