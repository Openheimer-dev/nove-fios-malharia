/**
 * Verificação do deploy público do Nove Fios (Cloudflare Workers static assets).
 *
 * Uso:
 *   PUBLIC_URL=https://nove-fios-malharia.mi-c-openheimer.workers.dev node scripts/test-public.mjs
 *
 * Confere cabeçalhos HTTP (noindex, cache, segurança), robots.txt, 404 de
 * arquivos que não devem ser servidos e, em Chromium real (desktop 1366 e
 * mobile 390), carregador, fontes, seções, imagens, overflow, console e
 * ausência de requisições a terceiros. Grava explicacao/deploy-resultado.json.
 */
import { chromium } from 'playwright';
import { readFile, writeFile } from 'node:fs/promises';

const BASE = (process.env.PUBLIC_URL || 'https://nove-fios-malharia.mi-c-openheimer.workers.dev').replace(/\/$/, '');
const CHROME = process.env.CHROMIUM_PATH || '/home/open/.nix-profile/bin/chromium';
const OUT = process.env.DEPLOY_RESULTS_FILE || 'explicacao/deploy-resultado.json';
const SECTIONS = ['inicio', 'manifesto', 'colecao', 'ponto', 'processo', 'lookbook', 'sobre', 'perguntas', 'contato'];

const checks = [];
const check = (name, ok, detail = '') => {
  checks.push({ name, ok: Boolean(ok), detail });
  console.log(`${ok ? 'PASS' : 'FAIL'} | ${name}${detail ? ` — ${typeof detail === 'string' ? detail : JSON.stringify(detail)}` : ''}`);
};

/* 1. Cabeçalhos HTTP */
async function head(pathname) {
  const res = await fetch(`${BASE}${pathname}`, { redirect: 'manual' });
  const headers = Object.fromEntries([...res.headers.entries()].map(([k, v]) => [k.toLowerCase(), v]));
  const body = pathname === '/' || pathname === '/robots.txt' ? await res.text() : '';
  return { status: res.status, headers, body };
}

const home = await head('/');
check('GET / responde 200', home.status === 200, `status ${home.status}`);
check('X-Robots-Tag: noindex, nofollow, noarchive', home.headers['x-robots-tag'] === 'noindex, nofollow, noarchive', home.headers['x-robots-tag']);
check('HTML contém meta robots noindex', /<meta name="robots" content="noindex, nofollow, noarchive"/.test(home.body));
check('HTML contém título e lang pt-BR', /<html lang="pt-BR">/.test(home.body) && /<title>Nove Fios/.test(home.body));
check(
  'Cabeçalhos de segurança presentes',
  home.headers['x-content-type-options'] === 'nosniff' &&
    home.headers['x-frame-options'] === 'SAMEORIGIN' &&
    home.headers['referrer-policy'] === 'strict-origin-when-cross-origin' &&
    (home.headers['permissions-policy'] || '').includes('camera=()'),
  {
    xcto: home.headers['x-content-type-options'],
    xfo: home.headers['x-frame-options'],
    referrer: home.headers['referrer-policy'],
    permissions: home.headers['permissions-policy'],
  },
);

const robots = await head('/robots.txt');
check('robots.txt bloqueia indexação', robots.status === 200 && /User-agent: \*/.test(robots.body) && /Disallow: \//.test(robots.body) && robots.headers['x-robots-tag'] === 'noindex, nofollow, noarchive', { status: robots.status, body: robots.body.trim().replace(/\n/g, ' | '), tag: robots.headers['x-robots-tag'] });

const jsMatch = home.body.match(/\/assets\/index-[A-Za-z0-9_-]+\.js/);
const cssMatch = home.body.match(/\/assets\/style-[A-Za-z0-9_-]+\.css/);
check('Build referenciado no HTML (JS e CSS com hash)', Boolean(jsMatch && cssMatch), { js: jsMatch && jsMatch[0], css: cssMatch && cssMatch[0] });

if (jsMatch) {
  const js = await head(jsMatch[0]);
  check('JS com hash: 200, immutable, noindex, MIME correto', js.status === 200 && js.headers['cache-control'] === 'public, max-age=31536000, immutable' && js.headers['x-robots-tag'] === 'noindex, nofollow, noarchive' && /javascript/.test(js.headers['content-type'] || ''), { status: js.status, cache: js.headers['cache-control'], type: js.headers['content-type'] });
}
if (cssMatch) {
  const css = await head(cssMatch[0]);
  check('CSS com hash: 200, immutable, noindex, MIME correto', css.status === 200 && css.headers['cache-control'] === 'public, max-age=31536000, immutable' && css.headers['x-robots-tag'] === 'noindex, nofollow, noarchive' && /text\/css/.test(css.headers['content-type'] || ''), { status: css.status, cache: css.headers['cache-control'], type: css.headers['content-type'] });
}

const hero = await head('/images/hero-1600.avif');
check('Imagem do hero: 200, image/avif, cache imutável, noindex', hero.status === 200 && hero.headers['content-type'] === 'image/avif' && hero.headers['cache-control'] === 'public, max-age=31536000, immutable' && hero.headers['x-robots-tag'] === 'noindex, nofollow, noarchive', { status: hero.status, type: hero.headers['content-type'], cache: hero.headers['cache-control'] });

const raw = await head('/images/raw/hero.jpg');
check('Masters em /images/raw/ não são servidos (404)', raw.status === 404, `status ${raw.status}`);
const headersFile = await head('/_headers');
check('_headers não é servido como arquivo (404)', headersFile.status === 404, `status ${headersFile.status}`);
const missing = await head('/pagina-que-nao-existe');
check('Rota inexistente responde 404 com noindex', missing.status === 404 && missing.headers['x-robots-tag'] === 'noindex, nofollow, noarchive', `status ${missing.status}`);

/* 2. Navegador real no domínio público */
const browser = await chromium.launch({ executablePath: CHROME, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
const browserResults = [];

for (const vp of [
  { name: 'laptop-1366', width: 1366, height: 768 },
  { name: 'mobile-390', width: 390, height: 844 },
]) {
  const context = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, deviceScaleFactor: 1, locale: 'pt-BR', reducedMotion: 'no-preference' });
  const page = await context.newPage();
  const consoleErrors = [];
  const pageErrors = [];
  const failed = [];
  const thirdParty = [];
  const badResponses = [];
  page.on('console', (m) => m.type() === 'error' && consoleErrors.push(m.text()));
  page.on('pageerror', (e) => pageErrors.push(String(e)));
  page.on('requestfailed', (r) => failed.push(`${r.url()} ${r.failure()?.errorText || ''}`));
  page.on('request', (r) => {
    const u = r.url();
    if (/^https?:/.test(u) && !u.startsWith(BASE)) thirdParty.push(u);
  });
  page.on('response', (r) => {
    if (r.status() >= 400) badResponses.push(`${r.status()} ${r.url()}`);
  });
  await context.addInitScript(() => {
    window.__nfTrace = { sawLoading: false, loadingAt: null, releasedAt: null, hiddenAt: null };
    const t0 = performance.now();
    const tick = () => {
      const root = document.documentElement;
      if (!root) {
        requestAnimationFrame(tick);
        return;
      }
      const tr = window.__nfTrace;
      const l = document.getElementById('loader');
      if (!tr.sawLoading && (root.classList.contains('js-loading') || (l && getComputedStyle(l).display !== 'none'))) {
        tr.sawLoading = true;
        tr.loadingAt = Math.round(performance.now() - t0);
      }
      if (tr.sawLoading && tr.releasedAt == null && !root.classList.contains('js-loading')) tr.releasedAt = Math.round(performance.now() - t0);
      if (tr.sawLoading && tr.releasedAt != null && tr.hiddenAt == null) {
        if (!l || l.hidden || getComputedStyle(l).display === 'none' || getComputedStyle(l).visibility === 'hidden') tr.hiddenAt = Math.round(performance.now() - t0);
      }
      if (tr.hiddenAt == null) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });

  const t0 = Date.now();
  await page.goto(BASE, { waitUntil: 'load', timeout: 60000 });
  await page.waitForFunction(() => { const l = document.getElementById('loader'); return !document.documentElement.classList.contains('js-loading') && (!l || l.hidden); }, null, { timeout: 9000 }).catch(() => {});
  const loadMs = Date.now() - t0;

  const info = await page.evaluate(async () => {
    const trace = window.__nfTrace;
    const root = document.documentElement;
    const l = document.getElementById('loader');
    await document.fonts.ready;
    const fonts = [...document.fonts].filter((f) => f.status === 'loaded').map((f) => `${f.family} ${f.style}`);
    const imgs = [...document.images];
    const broken = imgs.filter((i) => i.complete && i.naturalWidth === 0).map((i) => i.currentSrc || i.src);
    const visible = (el) => { const cs = getComputedStyle(el); const r = el.getBoundingClientRect(); return cs.display !== 'none' && cs.visibility !== 'hidden' && r.width > 1 && r.height > 1; };
    const sections = Object.fromEntries(['inicio', 'manifesto', 'colecao', 'ponto', 'processo', 'lookbook', 'sobre', 'perguntas', 'contato'].map((id) => [id, Boolean(document.getElementById(id) && visible(document.getElementById(id)))]));
    const h1 = document.querySelector('h1');
    return {
      trace,
      loaderHidden: Boolean(l && l.hidden) && !root.classList.contains('js-loading'),
      seen: (() => { try { return sessionStorage.getItem('nf-loader-seen'); } catch { return null; } })(),
      fonts: [...new Set(fonts)],
      heroFont: h1 ? getComputedStyle(h1).fontFamily : '',
      sections,
      totalImages: imgs.length,
      broken,
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
      metaRobots: document.querySelector('meta[name="robots"]')?.content || '',
      title: document.title,
      h1: h1 ? h1.textContent.replace(/\s+/g, ' ').trim() : '',
      jsLoading: root.classList.contains('js-loading'),
      lenis: root.classList.contains('lenis'),
    };
  });

  check(`[${vp.name}] página pública abre e o carregador some em até 4 s`, info.trace.sawLoading && info.trace.hiddenAt != null && info.trace.hiddenAt <= 4000, { ...info.trace, wallMs: loadMs, detail: info.trace.hiddenAt != null ? `${info.trace.hiddenAt} ms (trace) / ${loadMs} ms (relógio do teste)` : 'não escondeu' });
  check(`[${vp.name}] fontes auto-hospedadas carregaram do domínio público`, info.fonts.some((f) => /Fraunces/.test(f)) && info.fonts.some((f) => /Manrope/.test(f)), info.fonts);
  check(`[${vp.name}] 9 seções presentes e visíveis`, SECTIONS.every((id) => info.sections[id]), info.sections);
  check(`[${vp.name}] nenhuma imagem quebrada (${info.totalImages} imagens no HTML)`, info.broken.length === 0, { total: info.totalImages, broken: info.broken });
  check(`[${vp.name}] sem rolagem lateral`, info.scrollWidth <= info.innerWidth, { scrollWidth: info.scrollWidth, innerWidth: info.innerWidth });
  check(`[${vp.name}] meta robots e título corretos`, info.metaRobots === 'noindex, nofollow, noarchive' && /Nove Fios/.test(info.title), { metaRobots: info.metaRobots, title: info.title, h1: info.h1.slice(0, 60) });
  check(`[${vp.name}] console limpo e todas as requisições 2xx/3xx`, consoleErrors.length === 0 && pageErrors.length === 0 && failed.length === 0 && badResponses.length === 0, { consoleErrors, pageErrors, failed, badResponses });
  check(`[${vp.name}] nenhuma requisição a terceiros (sem Google Fonts, CDNs ou analytics)`, thirdParty.length === 0, thirdParty.slice(0, 5));

  // 2ª visita na mesma sessão: carregador não reaparece.
  await page.reload({ waitUntil: 'load', timeout: 60000 });
  await page.waitForTimeout(500);
  const second = await page.evaluate(() => {
    const root = document.documentElement;
    const l = document.getElementById('loader');
    return { jsLoading: root.classList.contains('js-loading'), display: l ? getComputedStyle(l).display : null, hidden: l ? l.hidden : null, trace: window.__nfTrace };
  });
  check(`[${vp.name}] 2ª visita na sessão não repete o carregador`, !second.jsLoading && (second.display === 'none' || second.hidden === true), second);

  // prints públicos
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(500);
  await page.screenshot({ path: `explicacao/prints/publico-${vp.name}-topo.jpg`, type: 'jpeg', quality: 80 });

  browserResults.push({ viewport: vp, loadMs, info, consoleErrors, pageErrors, failed, thirdParty, badResponses, second });
  await context.close();
}

await browser.close();

const failedCount = checks.filter((c) => !c.ok).length;
const result = {
  checkedAt: new Date().toISOString(),
  url: BASE,
  passed: checks.length - failedCount,
  total: checks.length,
  failed: failedCount,
  checks,
  headers: { home: home.headers, robots: robots.headers, hero: hero.headers },
  browser: browserResults,
};

if (process.env.SKIP_WRITE !== '1') await writeFile(OUT, JSON.stringify(result, null, 2));
console.log(`\nRESUMO DEPLOY: ${checks.length - failedCount}/${checks.length} verificações passaram no domínio público. → ${OUT}`);
process.exit(failedCount ? 1 : 0);
