/**
 * Auditoria de acessibilidade do Nove Fios com axe-core + Playwright.
 *
 * Uso (com `npm run preview` rodando):
 *   BASE_URL=http://127.0.0.1:4173 node scripts/test-a11y.mjs
 *
 * Gera:
 *   explicacao/acessibilidade-resultados.json
 *   explicacao/prints/a11y-desktop.png
 *   explicacao/prints/a11y-mobile.png
 */
import { chromium } from 'playwright';
import AxeBuilder from '@axe-core/playwright';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

const BASE = process.env.BASE_URL || 'http://127.0.0.1:4173';
const CHROME = process.env.CHROMIUM_PATH || '/home/open/.nix-profile/bin/chromium';
const SHOTS = process.env.SHOTS_DIR || 'explicacao/prints';
const RESULTS_FILE = process.env.A11Y_RESULTS_FILE || 'explicacao/acessibilidade-resultados.json';

const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22a', 'wcag22aa', 'best-practice'];

await mkdir(SHOTS, { recursive: true });
await mkdir(path.dirname(RESULTS_FILE), { recursive: true });

const browser = await chromium.launch({
  executablePath: CHROME,
  args: ['--no-sandbox', '--disable-dev-shm-usage'],
});

const report = [];
let totalViolations = 0;

async function manualChecks(page) {
  return page.evaluate(() => {
    const visible = (el) => {
      const cs = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      return cs.display !== 'none' && cs.visibility !== 'hidden' && r.width > 0 && r.height > 0;
    };
    const headings = [...document.querySelectorAll('h1,h2,h3,h4,h5,h6')].filter(visible).map((h) => ({
      level: Number(h.tagName[1]),
      text: h.textContent.replace(/\s+/g, ' ').trim().slice(0, 60),
    }));
    const skipped = [];
    for (let i = 1; i < headings.length; i += 1) {
      if (headings[i].level - headings[i - 1].level > 1) skipped.push(`${headings[i - 1].level}→${headings[i].level} em "${headings[i].text}"`);
    }
    const namelessControls = [...document.querySelectorAll('a[href], button, input, select, textarea')]
      .filter(visible)
      .filter((el) => {
        const name = (el.getAttribute('aria-label') || el.textContent || el.getAttribute('title') || '').trim();
        const labelled = el.id && document.querySelector(`label[for="${CSS.escape(el.id)}"]`);
        const wrapped = el.closest('label');
        return !name && !labelled && !wrapped && !el.getAttribute('aria-labelledby');
      })
      .map((el) => `${el.tagName.toLowerCase()}${el.id ? '#' + el.id : ''}.${el.className}`);

    // Alvos de toque (WCAG 2.2 – 24×24 CSS px), ignorando links no meio de texto corrido.
    const smallTargets = [];
    for (const el of document.querySelectorAll('a[href], button, select, input, textarea')) {
      if (!visible(el)) continue;
      const inlineInText = el.closest('p, li, .rich-text, .faq__answer, .product__desc, .legal') && el.tagName === 'A';
      if (inlineInText) continue;
      const r = el.getBoundingClientRect();
      if (r.width < 24 || r.height < 24) {
        smallTargets.push(`${el.tagName.toLowerCase()}${el.className ? '.' + String(el.className).trim().split(/\s+/).join('.') : ''} ${Math.round(r.width)}×${Math.round(r.height)}`);
      }
    }
    const inputs = [...document.querySelectorAll('.contact-form input, .contact-form select, .contact-form textarea')];
    return {
      lang: document.documentElement.lang,
      title: document.title,
      h1Count: headings.filter((h) => h.level === 1).length,
      headingCount: headings.length,
      skipped,
      namelessControls,
      smallTargets: [...new Set(smallTargets)].slice(0, 15),
      formLabels: inputs.map((el) => Boolean(el.id && document.querySelector(`label[for="${CSS.escape(el.id)}"]`))),
      imagesWithoutAlt: [...document.images].filter((img) => !img.hasAttribute('alt')).length,
      landmarks: {
        header: Boolean(document.querySelector('header')),
        main: Boolean(document.querySelector('main')),
        nav: document.querySelectorAll('nav').length,
        footer: Boolean(document.querySelector('footer')),
      },
      skipLink: Boolean(document.querySelector('a.skip-link[href="#conteudo"]')),
      reducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    };
  });
}

const cases = [
  { name: 'desktop-1366', viewport: { width: 1366, height: 768 }, reducedMotion: 'no-preference' },
  { name: 'desktop-1366-reduced', viewport: { width: 1366, height: 768 }, reducedMotion: 'reduce' },
  { name: 'mobile-390', viewport: { width: 390, height: 844 }, reducedMotion: 'no-preference' },
  { name: 'mobile-390-reduced', viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' },
];

for (const c of cases) {
  const context = await browser.newContext({
    viewport: c.viewport,
    deviceScaleFactor: 1,
    locale: 'pt-BR',
    reducedMotion: c.reducedMotion,
  });
  const page = await context.newPage();
  await page.goto(BASE, { waitUntil: 'load' });
  await page.waitForTimeout(c.reducedMotion === 'reduce' ? 500 : 300);
  if (c.reducedMotion !== 'reduce') {
    await page
      .waitForFunction(
        () => {
          const l = document.getElementById('loader');
          return !document.documentElement.classList.contains('js-loading') && (!l || l.hidden);
        },
        null,
        { timeout: 7000 },
      )
      .catch(() => {});
  }
  await page.waitForTimeout(400);

  // Abre a primeira pergunta do FAQ para auditar também o estado expandido.
  await page.evaluate(() => {
    const trigger = document.querySelector('[data-faq-trigger]');
    if (trigger) trigger.click();
  });
  await page.waitForTimeout(c.reducedMotion === 'reduce' ? 150 : 600);

  const manual = await manualChecks(page);
  const axe = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  const violations = axe.violations.map((v) => ({
    id: v.id,
    impact: v.impact,
    help: v.help,
    nodes: v.nodes.map((n) => ({ target: n.target.join(' '), summary: (n.failureSummary || '').split('\n').slice(0, 3).join(' / ') })),
  }));
  const entry = {
    name: c.name,
    viewport: c.viewport,
    reducedMotion: c.reducedMotion,
    url: BASE,
    violations,
    passesCount: axe.passes.length,
    incomplete: axe.incomplete.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.length })),
    manual,
  };
  report.push(entry);
  totalViolations += violations.length;

  console.log(`\n== ${c.name} — violações axe: ${violations.length} | passes: ${axe.passes.length} | incompletos: ${axe.incomplete.length}`);
  for (const v of violations) {
    console.log(`  ${v.impact} ${v.id} — ${v.help} (${v.nodes.length} nó(s))`);
    for (const n of v.nodes.slice(0, 5)) console.log(`     ${n.target} | ${n.summary}`);
  }
  console.log(`  h1: ${manual.h1Count} | headings: ${manual.headingCount} | saltos: ${manual.skipped.length} | sem nome: ${manual.namelessControls.length} | alvos <24px: ${manual.smallTargets.length} | imgs sem alt: ${manual.imagesWithoutAlt}`);
  if (manual.skipped.length) console.log('   saltos:', manual.skipped.join('; '));
  if (manual.namelessControls.length) console.log('   sem nome:', manual.namelessControls.join('; '));
  if (manual.smallTargets.length) console.log('   alvos pequenos:', manual.smallTargets.join('; '));

  if (c.name === 'desktop-1366' || c.name === 'mobile-390') {
    await page.screenshot({ path: `${SHOTS}/a11y-${c.name.startsWith('desktop') ? 'desktop' : 'mobile'}.png` });
  }
  await context.close();
}

await browser.close();

const summary = {
  ranAt: new Date().toISOString(),
  baseUrl: BASE,
  chromium: CHROME,
  axeTags: TAGS,
  cases: report.length,
  totalViolations,
  results: report,
};
await writeFile(RESULTS_FILE, JSON.stringify(summary, null, 2));
console.log(`\nRESUMO A11Y: ${report.length} execuções; ${totalViolations} violação(ões) axe no total. → ${RESULTS_FILE}`);
process.exit(totalViolations ? 1 : 0);
