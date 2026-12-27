/**
 * Captura uma "narrativa de rolagem" de cada seção do Nove Fios para o PDF.
 *
 * Para cada viewport (desktop 1440×900 e mobile 390×844) a página é rolada
 * primeiro até o fim para disparar revelações e imagens preguiçosas; depois
 * cada seção é fotografada em blocos (tiles) de aproximadamente uma tela,
 * respeitando o cabeçalho fixo. A seção "O ponto" no desktop é pinada, então
 * seus blocos mostram o zoom em frações do pin (início, 34%, 67%, fim).
 *
 * Uso (com `npm run preview` rodando):
 *   BASE_URL=http://127.0.0.1:4173 node scripts/capture-sections.mjs
 *
 * Gera:
 *   explicacao/prints/secao-<viewport>-<secao>-<n>.jpg
 *   explicacao/secoes-manifest.json
 */
import { chromium } from 'playwright';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

const BASE = process.env.BASE_URL || 'http://127.0.0.1:4173';
const CHROME = process.env.CHROMIUM_PATH || '/home/open/.nix-profile/bin/chromium';
const SHOTS = process.env.SHOTS_DIR || 'explicacao/prints';
const MANIFEST = process.env.SECTIONS_MANIFEST || 'explicacao/secoes-manifest.json';
const MAX_TILES = Number(process.env.MAX_TILES || 5);

const VIEWPORTS = [
  { name: 'desktop', width: 1440, height: 900 },
  { name: 'mobile', width: 390, height: 844 },
];

const SECTIONS = [
  { name: 'hero', selector: '#inicio', label: 'Hero' },
  { name: 'manifesto', selector: '#manifesto', label: 'Manifesto' },
  { name: 'colecao', selector: '#colecao', label: 'Coleção' },
  { name: 'ponto', selector: '#ponto', label: 'O ponto de perto', pinnedFractions: [0, 0.34, 0.67, 0.98] },
  { name: 'processo', selector: '#processo', label: 'Do fio à peça' },
  { name: 'lookbook', selector: '#lookbook', label: 'Lookbook' },
  { name: 'sobre', selector: '#sobre', label: 'Sobre' },
  { name: 'perguntas', selector: '#perguntas', label: 'Perguntas frequentes' },
  { name: 'contato', selector: '#contato', label: 'Contato' },
  { name: 'rodape', selector: '.site-footer', label: 'Rodapé' },
];

await mkdir(SHOTS, { recursive: true });
await mkdir(path.dirname(MANIFEST), { recursive: true });

const browser = await chromium.launch({
  executablePath: CHROME,
  args: ['--no-sandbox', '--disable-dev-shm-usage'],
});

const manifest = [];
const wait = (page, ms) => page.waitForTimeout(ms);

async function waitImages(page) {
  await page
    .evaluate(async () => {
      const imgs = [...document.images].filter((img) => {
        const r = img.getBoundingClientRect();
        return r.width > 0 && r.height > 0;
      });
      await Promise.all(
        imgs.map((img) =>
          img.complete
            ? Promise.resolve()
            : new Promise((resolve) => {
                img.addEventListener('load', resolve, { once: true });
                img.addEventListener('error', resolve, { once: true });
                setTimeout(resolve, 2500);
              }),
        ),
      );
      await Promise.allSettled(imgs.map((img) => (img.decode ? img.decode() : Promise.resolve())));
    })
    .catch(() => {});
}

for (const vp of VIEWPORTS) {
  const context = await browser.newContext({
    viewport: { width: vp.width, height: vp.height },
    deviceScaleFactor: 1,
    locale: 'pt-BR',
    reducedMotion: 'no-preference',
  });
  const page = await context.newPage();
  await page.goto(BASE, { waitUntil: 'load', timeout: 60000 });

  // Espera o carregador sair (sem pressa: o host pode estar sob carga).
  await page
    .waitForFunction(
      () => {
        const l = document.getElementById('loader');
        return !document.documentElement.classList.contains('js-loading') && (!l || l.hidden);
      },
      null,
      { timeout: 12000 },
    )
    .catch(() => {});

  // Varredura completa: dispara revelações (once: true) e imagens lazy.
  await page.evaluate(async () => {
    const step = Math.round(window.innerHeight * 0.6);
    const max = () => document.documentElement.scrollHeight;
    for (let y = 0; y <= max(); y += step) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 160));
    }
    window.scrollTo(0, max());
    await new Promise((r) => setTimeout(r, 300));
  });
  await wait(page, 1700);
  await waitImages(page);
  await wait(page, 300);

  // Metadados fixos da página.
  const meta = await page.evaluate(() => {
    const header = document.querySelector('[data-header]');
    return {
      headerH: header ? Math.round(header.getBoundingClientRect().height) : 0,
      vh: window.innerHeight,
      vw: window.innerWidth,
    };
  });

  for (const section of SECTIONS) {
    const geom = await page.evaluate((sel) => {
      const el = document.querySelector(sel);
      if (!el) return null;
      const r = el.getBoundingClientRect();
      const parent = el.parentElement;
      const pinned = Boolean(parent && parent.classList.contains('pin-spacer'));
      const total = pinned ? parent.getBoundingClientRect() : r;
      return {
        docTop: total.top + window.scrollY,
        height: total.height,
        pinned,
        maxScroll: document.documentElement.scrollHeight - window.innerHeight,
      };
    }, section.selector);
    if (!geom) {
      console.log(`  (seção ausente: ${section.selector})`);
      continue;
    }

    // Cálculo dos pontos de rolagem.
    const usable = meta.vh - meta.headerH;
    let targets;
    if (section.pinnedFractions && geom.pinned) {
      const pinDist = Math.max(0, geom.height - meta.vh);
      targets = section.pinnedFractions.map((f) => geom.docTop + f * pinDist);
    } else {
      const offsetTop = Math.max(0, geom.docTop - meta.headerH);
      const count = Math.max(1, Math.min(MAX_TILES, Math.ceil(geom.height / usable)));
      targets = Array.from({ length: count }, (_, i) => offsetTop + i * usable);
    }
    targets = targets.map((y) => Math.round(Math.max(0, Math.min(geom.maxScroll, y))));

    for (let i = 0; i < targets.length; i += 1) {
      await page.evaluate((y) => window.scrollTo(0, y), targets[i]);
      await wait(page, 550);
      await waitImages(page);
      await wait(page, 200);

      const done = await page.evaluate(() => ({
        y: Math.round(window.scrollY),
        max: document.documentElement.scrollHeight - window.innerHeight,
      }));
      // Não repete o último quadro se o alvo foi limitado ao fim da página.
      if (i > 0 && done.y === manifest[manifest.length - 1]?.y && manifest[manifest.length - 1]?.viewport === vp.name) {
        break;
      }

      const file = `secao-${vp.name}-${section.name}-${String(i + 1).padStart(2, '0')}.jpg`;
      await page.screenshot({ path: `${SHOTS}/${file}`, type: 'jpeg', quality: 82 });
      manifest.push({
        viewport: vp.name,
        viewportWidth: vp.width,
        viewportHeight: vp.height,
        section: section.name,
        label: section.label,
        tile: i + 1,
        tiles: targets.length,
        file,
        scrollY: done.y,
        docTop: Math.round(geom.docTop),
        sectionHeight: Math.round(geom.height),
        pinned: geom.pinned,
        at: new Date().toISOString(),
      });
      console.log(`${vp.name} ${section.name} ${i + 1}/${targets.length} y=${done.y} → ${file}`);
    }
  }

  await context.close();
}

await browser.close();
await writeFile(MANIFEST, JSON.stringify({ baseUrl: BASE, capturedAt: new Date().toISOString(), entries: manifest }, null, 2));
console.log(`\n${manifest.length} prints de seção → ${SHOTS}; manifesto → ${MANIFEST}`);
