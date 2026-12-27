/**
 * Testes reais do site Nove Fios com Playwright + Chromium.
 *
 * Uso (com `npm run preview` rodando em outro terminal):
 *   BASE_URL=http://127.0.0.1:4173 node scripts/test-site.mjs
 *
 * Variáveis opcionais:
 *   CHROMIUM_PATH  caminho do Chromium/Chrome (padrão: /home/open/.nix-profile/bin/chromium)
 *   SHOTS_DIR      pasta de prints (padrão: explicacao/prints)
 *   RESULTS_FILE   JSON com o resultado (padrão: explicacao/testes-resultados.json)
 */
import { chromium } from 'playwright';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

const BASE = process.env.BASE_URL || 'http://127.0.0.1:4173';
const CHROME = process.env.CHROMIUM_PATH || '/home/open/.nix-profile/bin/chromium';
const SHOTS = process.env.SHOTS_DIR || 'explicacao/prints';
const RESULTS_FILE = process.env.RESULTS_FILE || 'explicacao/testes-resultados.json';

await mkdir(SHOTS, { recursive: true });
await mkdir(path.dirname(RESULTS_FILE), { recursive: true });

const results = [];
let failures = 0;

function check(name, ok, detail = '') {
  results.push({ name, ok: Boolean(ok), detail: String(detail) });
  if (!ok) failures += 1;
  console.log(`${ok ? 'PASS' : 'FAIL'} | ${name}${detail ? ` — ${detail}` : ''}`);
}

const browser = await chromium.launch({
  executablePath: CHROME,
  args: ['--no-sandbox', '--disable-dev-shm-usage'],
});

function track(page, bucket) {
  page.on('console', (msg) => {
    if (msg.type() === 'error') bucket.consoleErrors.push(msg.text());
  });
  page.on('pageerror', (error) => bucket.pageErrors.push(error.message));
  page.on('requestfailed', (req) => {
    const reason = req.failure()?.errorText || 'falhou';
    if (!/ERR_ABORTED/.test(reason)) bucket.requestFailures.push(`${req.url()} (${reason})`);
  });
}

/* Registra a linha do tempo real do carregador (apareceu? quando sumiu?), sem
   depender de amostragem por tempo — a thread principal pode estar ocupada. */
function nfLoaderTrace() {
  const trace = (window.__nfTrace = { sawLoading: false, loadingAt: null, releasedAt: null, hiddenAt: null });
  const check = () => {
    const html = document.documentElement;
    if (!html) return;
    const cls = html.classList;
    const loader = document.getElementById('loader');
    const now = Math.round(performance.now());
    if (cls.contains('js-loading') && !trace.sawLoading) {
      trace.sawLoading = true;
      trace.loadingAt = now;
    }
    if ((cls.contains('loader-out') || (loader && loader.classList.contains('is-done'))) && trace.releasedAt == null) {
      trace.releasedAt = now;
    }
    if (loader && loader.hidden && trace.hiddenAt == null) trace.hiddenAt = now;
  };
  const attach = () => {
    const html = document.documentElement;
    if (!html) return false;
    check();
    new MutationObserver(check).observe(html, { attributes: true, attributeFilter: ['class'] });
    const findLoader = () => {
      const loader = document.getElementById('loader');
      if (!loader) return false;
      check();
      new MutationObserver(check).observe(loader, { attributes: true, attributeFilter: ['class', 'hidden'] });
      return true;
    };
    if (!findLoader()) {
      const bodyObs = new MutationObserver(() => {
        if (findLoader()) bodyObs.disconnect();
      });
      bodyObs.observe(html, { childList: true, subtree: true });
    }
    return true;
  };
  if (!attach()) {
    const docObs = new MutationObserver(() => {
      if (attach()) docObs.disconnect();
    });
    docObs.observe(document, { childList: true, subtree: true });
  }
}

async function newContext(viewport, options = {}) {
  const context = await browser.newContext({
    viewport,
    deviceScaleFactor: 1,
    locale: 'pt-BR',
    ...options,
  });
  await context.addInitScript(nfLoaderTrace);
  const page = await context.newPage();
  const bucket = { consoleErrors: [], pageErrors: [], requestFailures: [] };
  track(page, bucket);
  return { context, page, bucket };
}

const traceInfo = (page) =>
  page.evaluate(() => ({ ...(window.__nfTrace || {}), now: Math.round(performance.now()) }));

const waitLoaderHidden = (page, timeout = 6500) =>
  page
    .waitForFunction(() => window.__nfTrace && window.__nfTrace.hiddenAt != null, null, { timeout, polling: 40 })
    .then(() => true)
    .catch(() => false);

const loaderGone = (page) =>
  page.waitForFunction(
    () => {
      const loader = document.getElementById('loader');
      if (document.documentElement.classList.contains('js-loading')) return false;
      if (!loader) return true;
      const cs = getComputedStyle(loader);
      return loader.hidden || cs.display === 'none' || cs.visibility === 'hidden';
    },
    null,
    { timeout: 6000 },
  );

const loaderInfo = (page) =>
  page.evaluate(() => {
    const loader = document.getElementById('loader');
    const cs = loader ? getComputedStyle(loader) : null;
    return {
      jsLoading: document.documentElement.classList.contains('js-loading'),
      display: cs ? cs.display : null,
      visibility: cs ? cs.visibility : null,
      hidden: loader ? loader.hidden : null,
      seen: (() => {
        try {
          return sessionStorage.getItem('nf-loader-seen');
        } catch (e) {
          return null;
        }
      })(),
    };
  });

async function overflowReport(page) {
  return page.evaluate(() => {
    const vw = window.innerWidth;
    const offenders = [];
    for (const el of document.querySelectorAll('body *')) {
      if (el.closest('.thread-layer, .loader, .mobile-menu, .skip-link, noscript, script, style')) continue;
      const cs = getComputedStyle(el);
      if (cs.display === 'none' || cs.visibility === 'hidden') continue;
      let clipped = false;
      let fixed = false;
      for (let p = el.parentElement; p && p !== document.documentElement; p = p.parentElement) {
        const pcs = getComputedStyle(p);
        if (/(hidden|clip|auto|scroll)/.test(pcs.overflowX)) {
          clipped = true;
          break;
        }
        if (pcs.position === 'fixed') {
          fixed = true;
          break;
        }
      }
      if (clipped || fixed) continue;
      const r = el.getBoundingClientRect();
      if (r.width < 1 || r.height < 1) continue;
      if (r.right > vw + 1 || r.left < -1) {
        offenders.push(`${el.tagName.toLowerCase()}${el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\s+/).join('.') : ''} [${Math.round(r.left)}..${Math.round(r.right)}]`);
      }
    }
    return {
      vw,
      scrollWidth: document.documentElement.scrollWidth,
      bodyScrollWidth: document.body.scrollWidth,
      offenders: offenders.slice(0, 10),
    };
  });
}

async function scrollTo(page, selector, offset = 0) {
  await page.evaluate(
    ([sel, off]) => {
      const el = document.querySelector(sel);
      if (!el) return;
      const top = el.getBoundingClientRect().top + window.scrollY + off;
      window.scrollTo(0, Math.max(0, top));
    },
    [selector, offset],
  );
}

async function scrollThrough(page) {
  await page.evaluate(async () => {
    const step = Math.round(window.innerHeight * 0.75);
    const max = document.documentElement.scrollHeight;
    for (let y = 0; y <= max; y += step) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 110));
    }
    window.scrollTo(0, max);
    await new Promise((r) => setTimeout(r, 250));
  });
}

const wait = (page, ms) => page.waitForTimeout(ms);

const SECTION_IDS = ['inicio', 'manifesto', 'colecao', 'ponto', 'processo', 'lookbook', 'sobre', 'perguntas', 'contato'];

/* --------------------------------------------------------------------------
   1. Matriz de viewports: abertura, carregador, overflow, imagens, fontes
   -------------------------------------------------------------------------- */
const MATRIX = [
  { name: 'mobile-360', width: 360, height: 800 },
  { name: 'mobile-390', width: 390, height: 844 },
  { name: 'tablet-768', width: 768, height: 1024 },
  { name: 'laptop-1366', width: 1366, height: 768 },
  { name: 'desktop-1920', width: 1920, height: 1080 },
  { name: 'landscape-844', width: 844, height: 390 },
];

for (const vp of MATRIX) {
  const tag = `[${vp.name} ${vp.width}x${vp.height}]`;
  const { context, page, bucket } = await newContext({ width: vp.width, height: vp.height });
  await page.goto(BASE, { waitUntil: 'domcontentloaded' });

  const hiddenOk = await waitLoaderHidden(page);
  const trace = await traceInfo(page);
  check(`${tag} 1ª visita da sessão mostra o carregador animado`, trace.sawLoading === true, JSON.stringify(trace));
  check(`${tag} carregador some em até 4 s`, hiddenOk && trace.hiddenAt != null && trace.hiddenAt <= 4000, `${trace.hiddenAt} ms desde o início da navegação`);

  const after = await loaderInfo(page);
  check(`${tag} carregador marcado como visto na sessão`, after.seen === '1' && after.hidden === true, JSON.stringify(after));

  await wait(page, 1950);
  const hero = await page.evaluate(() => {
    const h1 = document.getElementById('hero-title');
    const em = h1 ? h1.querySelector('em') : null;
    const line = document.querySelector('[data-hero-line]');
    const r = h1 ? h1.getBoundingClientRect() : null;
    const lr = line ? line.getBoundingClientRect() : null;
    return {
      text: h1 ? h1.textContent.replace(/\s+/g, ' ').trim() : '',
      heroVisible: Boolean(r && r.width > 100 && r.height > 40 && lr && lr.height > 30),
      emItalic: em ? getComputedStyle(em).fontStyle : '',
      heroFont: h1 ? getComputedStyle(h1).fontFamily : '',
      fontsReady: document.fonts.check('300 40px "Fraunces Variable"') && document.fonts.check('400 16px "Manrope Variable"'),
      loadedFonts: [...document.fonts].filter((f) => f.status === 'loaded').map((f) => `${f.family} ${f.style}`),
    };
  });
  check(`${tag} hero visível com título e itálico`, hero.heroVisible && /O luxo mora\s*no toque\./.test(hero.text) && hero.emItalic === 'italic', JSON.stringify(hero));
  check(`${tag} fontes auto-hospedadas carregadas`, hero.fontsReady, hero.loadedFonts.join(', '));

  const sections = await page.evaluate(
    (ids) => ids.map((id) => ({ id, exists: Boolean(document.getElementById(id)), h: document.getElementById(id)?.offsetHeight || 0 })),
    SECTION_IDS,
  );
  const missing = sections.filter((s) => !s.exists || s.h < 80).map((s) => s.id);
  check(`${tag} todas as seções presentes e com altura`, missing.length === 0, missing.length ? `faltando: ${missing.join(', ')}` : `${sections.length} seções`);
  const footerOk = await page.evaluate(() => {
    const f = document.querySelector('footer.site-footer');
    return Boolean(f && f.offsetHeight > 150);
  });
  check(`${tag} rodapé presente`, footerOk);

  if (['tablet-768', 'desktop-1920', 'landscape-844', 'mobile-360'].includes(vp.name)) {
    await page.screenshot({ path: `${SHOTS}/hero-${vp.name}.png` });
  }
  if (['laptop-1366', 'mobile-390'].includes(vp.name)) {
    await page.screenshot({ path: `${SHOTS}/hero-${vp.name}.png` });
  }

  const topOverflow = await overflowReport(page);
  check(`${tag} sem rolagem lateral no topo`, topOverflow.scrollWidth <= topOverflow.vw && topOverflow.offenders.length === 0, JSON.stringify(topOverflow));

  // Rola a página inteira para disparar reveals, lazy loading e parallax.
  await scrollThrough(page);
  // Garante que cada imagem visível (inclusive as que ficaram para trás no scroll) carregue.
  const images = await page.evaluate(async () => {
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    const all = [...document.images];
    const visible = all.filter((img) => img.checkVisibility({ opacityProperty: true, visibilityProperty: true }));
    for (const img of visible) {
      if (img.complete && img.naturalWidth > 0) continue;
      img.scrollIntoView({ block: 'center' });
      const started = performance.now();
      while (!img.complete && performance.now() - started < 4000) await sleep(80);
    }
    return {
      total: all.length,
      visible: visible.length,
      broken: visible.filter((img) => !img.complete || img.naturalWidth === 0).map((img) => img.currentSrc || img.src),
      missingAlt: all.filter((img) => !img.hasAttribute('alt')).length,
      missingDims: all.filter((img) => !img.getAttribute('width') || !img.getAttribute('height')).length,
      lazies: all.filter((img) => img.loading === 'lazy').length,
    };
  });
  check(`${tag} todas as imagens visíveis carregaram (0 quebradas)`, images.broken.length === 0, JSON.stringify(images));
  check(`${tag} imagens com alt e dimensões intrínsecas`, images.missingAlt === 0 && images.missingDims === 0, `sem alt: ${images.missingAlt}; sem width/height: ${images.missingDims}`);
  check(`${tag} lazy loading ativo nas imagens secundárias`, images.lazies > 10, `${images.lazies} imagens com loading=lazy`);

  const endOverflow = await overflowReport(page);
  check(`${tag} sem rolagem lateral após rolar tudo`, endOverflow.scrollWidth <= endOverflow.vw && endOverflow.offenders.length === 0, JSON.stringify(endOverflow));

  // 2ª visita na mesma sessão: carregador não aparece de novo.
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.reload({ waitUntil: 'domcontentloaded' });
  await wait(page, 450);
  const second = await page.evaluate(() => ({
    ...window.__nfTrace,
    jsLoading: document.documentElement.classList.contains('js-loading'),
    display: getComputedStyle(document.getElementById('loader')).display,
  }));
  check(`${tag} 2ª visita na mesma sessão não repete o carregador`, second.sawLoading === false && second.hiddenAt == null && !second.jsLoading && second.display === 'none', JSON.stringify(second));

  check(`${tag} console limpo (sem erros nem requisições falhas)`, bucket.consoleErrors.length === 0 && bucket.pageErrors.length === 0 && bucket.requestFailures.length === 0, JSON.stringify(bucket));
  await context.close();
}

/* Prints do carregador em contexto próprio, para a captura não interferir
   nas medições de tempo do bloco acima. O hero é atrasado de propósito. */
for (const shot of [
  { name: 'laptop-1366', width: 1366, height: 768 },
  { name: 'mobile-390', width: 390, height: 844 },
]) {
  const { context, page } = await newContext({ width: shot.width, height: shot.height });
  await page.route('**/images/hero-*', async (route) => {
    await new Promise((r) => setTimeout(r, 3000));
    route.continue().catch(() => {});
  });
  await page.goto(BASE, { waitUntil: 'domcontentloaded' });
  await page
    .waitForFunction(() => window.__nfTrace && window.__nfTrace.sawLoading && window.__nfTrace.hiddenAt == null, null, { timeout: 3000 })
    .catch(() => {});
  await wait(page, 380);
  await page.screenshot({ path: `${SHOTS}/loader-${shot.name}.png` });
  await context.close();
}

/* --------------------------------------------------------------------------
   2. Carregador sob rede lenta e falha de JavaScript
   -------------------------------------------------------------------------- */
{
  const tag = '[falhas]';
  const { context, page } = await newContext({ width: 1366, height: 768 });
  await page.route('**/images/hero-*', async (route) => {
    await new Promise((r) => setTimeout(r, 9000));
    route.continue().catch(() => {});
  });
  await page.goto(BASE, { waitUntil: 'domcontentloaded' });
  const hiddenOk = await waitLoaderHidden(page, 6500);
  const slowTrace = await traceInfo(page);
  check(`${tag} com hero atrasada em 9 s, carregador aparece e some em até 4 s`, slowTrace.sawLoading === true && hiddenOk && slowTrace.hiddenAt <= 4000, JSON.stringify(slowTrace));
  await wait(page, 1200);
  const slowState = await page.evaluate(() => ({
    fallback: document.documentElement.classList.contains('is-fallback'),
    line: getComputedStyle(document.querySelector('[data-hero-line]')).transform,
    loaderHidden: document.getElementById('loader').hidden,
    loading: document.documentElement.classList.contains('js-loading'),
  }));
  check(`${tag} site segue utilizável após liberar o loader sem a imagem`, !slowState.fallback && slowState.loaderHidden && !slowState.loading, JSON.stringify(slowState));
  await page.screenshot({ path: `${SHOTS}/teste-loader-hero-lenta.png` });
  await context.close();

  // JS principal bloqueado: o failsafe inline revela o conteúdo em até 4 s (medido a partir do início da navegação).
  const ctx2 = await newContext({ width: 1366, height: 768 });
  await ctx2.page.route('**/assets/*.js', (route) => route.abort());
  await ctx2.page.goto(BASE, { waitUntil: 'domcontentloaded' });
  const failHidden = await waitLoaderHidden(ctx2.page, 6500);
  const failTrace = await traceInfo(ctx2.page);
  await wait(ctx2.page, 300);
  const fallbackState = await ctx2.page.evaluate(() => {
    const h1 = document.getElementById('hero-title');
    const reveal = document.querySelector('[data-reveal]');
    const loader = document.getElementById('loader');
    return {
      isFallback: document.documentElement.classList.contains('is-fallback'),
      jsLoading: document.documentElement.classList.contains('js-loading'),
      loaderHidden: loader.hidden,
      h1Visible: Boolean(h1 && h1.getBoundingClientRect().height > 40),
      revealOpacity: reveal ? getComputedStyle(reveal).opacity : null,
      seen: sessionStorage.getItem('nf-loader-seen'),
      overflow: document.documentElement.scrollWidth <= window.innerWidth,
    };
  });
  await ctx2.page.screenshot({ path: `${SHOTS}/teste-fallback-sem-js.png` });
  check(`${tag} loader apareceu e ficou visível antes do failsafe`, failTrace.sawLoading === true && failTrace.loadingAt != null && failTrace.hiddenAt != null && failTrace.loadingAt < failTrace.hiddenAt, JSON.stringify(failTrace));
  check(
    `${tag} com JS bloqueado, failsafe revela o conteúdo em até 4 s`,
    failHidden && failTrace.hiddenAt > 0 && failTrace.hiddenAt <= 4000 && fallbackState.isFallback && fallbackState.seen === '1' && !fallbackState.jsLoading && fallbackState.loaderHidden && fallbackState.h1Visible && fallbackState.revealOpacity === '1' && fallbackState.overflow,
    `${failTrace.hiddenAt} ms desde o início da navegação — ${JSON.stringify({ failTrace, fallbackState })}`,
  );
  await ctx2.context.close();
}

/* --------------------------------------------------------------------------
   3. Interações e movimento — desktop 1366×768
   -------------------------------------------------------------------------- */
{
  const tag = '[desktop]';
  const { context, page, bucket } = await newContext({ width: 1366, height: 768 });
  await page.goto(BASE, { waitUntil: 'domcontentloaded' });
  await loaderGone(page);
  await wait(page, 2000);

  // Movimento ativo: Lenis + GSAP
  const motion = await page.evaluate(() => ({
    lenis: document.documentElement.classList.contains('lenis'),
    gsap: Boolean(window.gsap || document.querySelector('[data-hero-line]')?.style.transform),
    lineTransform: getComputedStyle(document.querySelector('[data-hero-line]')).transform,
  }));
  check(`${tag} Lenis e GSAP ativos`, motion.lenis && /matrix\(1, 0, 0, 1, 0, 0\)/.test(motion.lineTransform), JSON.stringify(motion));

  // Roda do mouse com Lenis
  await page.mouse.move(683, 420);
  await page.mouse.wheel(0, 700);
  await wait(page, 900);
  const afterWheel = await page.evaluate(() => ({ y: Math.round(window.scrollY), scrolled: document.querySelector('[data-header]').classList.contains('is-scrolled') }));
  check(`${tag} scroll suave do Lenis move a página e ativa header`, afterWheel.y > 200 && afterWheel.scrolled, JSON.stringify(afterWheel));

  // Navegação por âncora
  await page.click('.site-nav a[href="#colecao"]');
  await wait(page, 2300);
  const anchor = await page.evaluate(() => {
    const r = document.getElementById('colecao').getBoundingClientRect();
    return { top: Math.round(r.top), hash: location.hash };
  });
  check(`${tag} link do menu rola até a Coleção`, anchor.hash === '#colecao' && anchor.top > -20 && anchor.top < 150, JSON.stringify(anchor));

  // Hero scroll e fio desenhado (thread layer)
  const thread0 = await page.evaluate(() => ({
    layer: getComputedStyle(document.querySelector('.thread-layer')).display,
    offset: document.querySelector('[data-thread-path]').style.strokeDashoffset,
  }));
  await page.evaluate(() => window.scrollTo(0, window.scrollY + 500));
  await wait(page, 700);
  const thread1 = await page.evaluate(() => ({
    offset: document.querySelector('[data-thread-path]').style.strokeDashoffset,
    dotOpacity: document.querySelector('[data-thread-dot]').style.opacity,
  }));
  check(`${tag} fio SVG fixo é desenhado pelo scroll`, thread0.layer === 'block' && parseFloat(thread1.offset) < parseFloat(thread0.offset || '1') && parseFloat(thread1.dotOpacity) > 0.5, `${JSON.stringify(thread0)} → ${JSON.stringify(thread1)}`);

  // Produto: cor + tamanho + link + teclado
  await scrollTo(page, '[data-product-id="sueter-serra"] .product__frame', -120);
  await wait(page, 900);
  const prod = page.locator('[data-product-id="sueter-serra"]');
  await prod.locator('[data-color-btn="mel"]').click();
  await prod.locator('[data-size-btn="GG"]').click();
  await wait(page, 700);
  const afterClick = await page.evaluate(() => {
    const p = document.querySelector('[data-product-id="sueter-serra"]');
    const slide = p.querySelector('[data-color-slide="mel"]');
    return {
      pressed: p.querySelector('[data-color-btn="mel"]').getAttribute('aria-pressed'),
      active: slide.classList.contains('is-active'),
      hidden: slide.getAttribute('aria-hidden'),
      visibleOpacity: getComputedStyle(slide).opacity,
      colorLabel: p.querySelector('[data-color-label]').textContent,
      sizeLabel: p.querySelector('[data-size-label]').textContent,
      buy: p.querySelector('[data-buy-link]').getAttribute('href'),
    };
  });
  check(
    `${tag} troca de cor (Mel) e tamanho (GG) atualiza foto, rótulos e link de compra`,
    afterClick.pressed === 'true' && afterClick.active && afterClick.hidden === null && afterClick.colorLabel === 'Mel' && afterClick.sizeLabel === 'GG' && /cor=mel&tamanho=GG$/.test(afterClick.buy),
    JSON.stringify(afterClick),
  );
  await page.screenshot({ path: `${SHOTS}/teste-produto-mel.png` });

  // Teclado real: Enter no swatch de cor e Espaço no botão de tamanho.
  await prod.locator('[data-color-btn="areia"]').focus();
  await page.keyboard.press('Enter');
  await prod.locator('[data-size-btn="M"]').focus();
  await page.keyboard.press('Space');
  await wait(page, 600);
  const afterKeys = await page.evaluate(() => {
    const p = document.querySelector('[data-product-id="sueter-serra"]');
    return {
      color: p.querySelector('[data-color-label]').textContent,
      size: p.querySelector('[data-size-label]').textContent,
      buy: p.querySelector('[data-buy-link]').getAttribute('href'),
      activeSlide: p.querySelector('.product__slide.is-active')?.getAttribute('data-color-slide'),
    };
  });
  check(
    `${tag} seleção de cor e tamanho funciona por teclado`,
    afterKeys.color === 'Areia' && afterKeys.size === 'M' && afterKeys.activeSlide === 'areia' && /cor=areia&tamanho=M$/.test(afterKeys.buy),
    JSON.stringify(afterKeys),
  );

  // O ponto de perto: pin + zoom + etapas
  await scrollTo(page, '#ponto', 0);
  await wait(page, 900);
  const pin0 = await page.evaluate(() => {
    const stage = document.querySelector('[data-stitch-stage]');
    const zoom = document.querySelector('[data-stitch-zoom]');
    return {
      top: Math.round(stage.getBoundingClientRect().top),
      parent: stage.parentElement.className,
      scale: Number((getComputedStyle(zoom).transform.match(/matrix\(([^,]+)/) || [0, '1'])[1]),
      readout: document.querySelector('[data-zoom-readout]').textContent,
      activeStep: [...document.querySelectorAll('[data-stitch-step]')].findIndex((s) => s.classList.contains('is-active')),
    };
  });
  check(`${tag} O ponto fixa (pin) a cena no topo`, pin0.parent.includes('pin-spacer') && Math.abs(pin0.top) < 3, JSON.stringify(pin0));
  await page.screenshot({ path: `${SHOTS}/teste-ponto-inicio.png` });

  await page.evaluate(() => window.scrollBy(0, window.innerHeight * 1.3));
  await wait(page, 1200);
  const pin1 = await page.evaluate(() => {
    const zoom = document.querySelector('[data-stitch-zoom]');
    const m = getComputedStyle(zoom).transform.match(/matrix\(([^,]+)/);
    return {
      scale: m ? Number(m[1]) : 1,
      readout: document.querySelector('[data-zoom-readout]').textContent,
      activeStep: [...document.querySelectorAll('[data-stitch-step]')].findIndex((s) => s.classList.contains('is-active')),
    };
  });
  check(`${tag} scroll aproxima a câmera (zoom) e avança para a etapa 02`, pin1.scale > 1.15 && pin1.activeStep === 1, JSON.stringify(pin1));
  await page.screenshot({ path: `${SHOTS}/teste-ponto-zoom.png` });

  await page.evaluate(() => window.scrollBy(0, window.innerHeight * 1.05));
  await wait(page, 1200);
  const pin2 = await page.evaluate(() => {
    const zoom = document.querySelector('[data-stitch-zoom]');
    const m = getComputedStyle(zoom).transform.match(/matrix\(([^,]+)/);
    return {
      scale: m ? Number(m[1]) : 1,
      readout: document.querySelector('[data-zoom-readout]').textContent,
      activeStep: [...document.querySelectorAll('[data-stitch-step]')].findIndex((s) => s.classList.contains('is-active')),
    };
  });
  check(`${tag} zoom chega ao fim com a etapa 03 ativa`, pin2.scale > 1.3 && pin2.activeStep === 2 && pin2.readout.startsWith('×1.4'), JSON.stringify(pin2));
  await page.screenshot({ path: `${SHOTS}/teste-ponto-fim-zoom.png` });

  // Ainda fixado: troca de cor do fio
  const inPin = await page.evaluate(() => Math.abs(document.querySelector('[data-stitch-stage]').getBoundingClientRect().top) < 3);
  if (inPin) {
    await page.click('[data-stitch-color-btn="musgo"]');
    await wait(page, 900);
    const stitchColor = await page.evaluate(() => {
      const active = document.querySelector('[data-stitch-slide].is-active');
      const btn = document.querySelector('[data-stitch-color-btn="musgo"]');
      return {
        active: active?.getAttribute('data-stitch-slide'),
        opacity: active ? getComputedStyle(active).opacity : null,
        pressed: btn.getAttribute('aria-pressed'),
        note: document.querySelector('[data-stitch-note]').textContent,
      };
    });
    check(`${tag} botão de cor troca o close do ponto (Musgo) e a legenda`, stitchColor.active === 'musgo' && stitchColor.pressed === 'true' && /luz mais funda/.test(stitchColor.note), JSON.stringify(stitchColor));
    await page.screenshot({ path: `${SHOTS}/teste-ponto-cor.png` });
  } else {
    check(`${tag} cena ainda fixada para trocar a cor do ponto`, false, 'pin terminou antes do esperado');
  }

  // Do fio à peça
  await page.evaluate(() => {
    const step = document.querySelector('[data-process-step="2"]');
    const top = step.getBoundingClientRect().top + window.scrollY;
    window.scrollTo(0, top - window.innerHeight * 0.3);
  });
  await wait(page, 1000);
  const process = await page.evaluate(() => {
    const sticky = document.querySelector('.process__sticky').getBoundingClientRect();
    return {
      activeSlide: [...document.querySelectorAll('[data-process-slide]')].findIndex((s) => s.classList.contains('is-active')),
      count: document.querySelector('[data-process-count]').textContent,
      label: document.querySelector('[data-process-label]').textContent,
      stickyTop: Math.round(sticky.top),
      rail: document.querySelector('[data-process-line]').style.strokeDashoffset,
    };
  });
  check(
    `${tag} rolagem ativa a etapa 03 com imagem fixa correspondente`,
    process.activeSlide === 2 && process.count === '03' && process.label === 'O ponto' && process.stickyTop > 80 && process.stickyTop < 260 && parseFloat(process.rail || '1') < 0.9,
    JSON.stringify(process),
  );
  await page.screenshot({ path: `${SHOTS}/teste-processo-03.png` });

  // Lookbook: parallax
  await page.evaluate(() => {
    const el = document.querySelector('#lookbook .lookbook__grid');
    window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 100);
  });
  await wait(page, 1000);
  const parallax = await page.evaluate(() =>
    [...document.querySelectorAll('[data-parallax]')].map((el) => {
      const t = getComputedStyle(el).transform;
      const m = t.match(/matrix\(([^)]+)\)/);
      return { t, ty: m ? Number(m[1].split(',')[5]) : 0 };
    }),
  );
  check(`${tag} lookbook tem parallax ativo (deslocamentos diferentes por imagem)`, parallax.some((p) => Math.abs(p.ty) > 3) && new Set(parallax.map((p) => Math.round(p.ty))).size > 1, JSON.stringify(parallax));

  // FAQ
  await scrollTo(page, '#perguntas', -100);
  await wait(page, 900);
  await page.click('[data-faq-trigger]');
  await wait(page, 750);
  const faq1 = await page.evaluate(() => {
    const t = document.getElementById('faq-trigger-0');
    const p = document.getElementById('faq-panel-0');
    return { expanded: t.getAttribute('aria-expanded'), hidden: p.hidden, height: Math.round(p.getBoundingClientRect().height), opacity: getComputedStyle(p.querySelector('.faq__panel-inner')).opacity };
  });
  check(`${tag} FAQ abre a primeira resposta`, faq1.expanded === 'true' && !faq1.hidden && faq1.height > 40 && faq1.opacity === '1', JSON.stringify(faq1));
  await page.screenshot({ path: `${SHOTS}/teste-faq-aberta.png` });

  await page.click('#faq-trigger-1');
  await wait(page, 900);
  const faq2 = await page.evaluate(() => ({
    firstExpanded: document.getElementById('faq-trigger-0').getAttribute('aria-expanded'),
    firstHidden: document.getElementById('faq-panel-0').hidden,
    secondExpanded: document.getElementById('faq-trigger-1').getAttribute('aria-expanded'),
    secondHidden: document.getElementById('faq-panel-1').hidden,
  }));
  check(`${tag} abrir a 2ª pergunta fecha a 1ª (acordeão)`, faq2.firstExpanded === 'false' && faq2.firstHidden && faq2.secondExpanded === 'true' && !faq2.secondHidden, JSON.stringify(faq2));

  await page.focus('#faq-trigger-1');
  await page.keyboard.press('Enter');
  await wait(page, 700);
  const faq3 = await page.evaluate(() => ({
    expanded: document.getElementById('faq-trigger-1').getAttribute('aria-expanded'),
    hidden: document.getElementById('faq-panel-1').hidden,
  }));
  check(`${tag} FAQ fecha pelo teclado (Enter)`, faq3.expanded === 'false' && faq3.hidden, JSON.stringify(faq3));

  // Formulário
  await scrollTo(page, '.contact-form', -120);
  await wait(page, 800);
  await page.click('.contact-form__submit');
  await wait(page, 300);
  const formErr = await page.evaluate(() => ({
    status: document.querySelector('[data-form-status]').textContent,
    kind: document.querySelector('[data-form-status]').className,
    active: document.activeElement?.id,
  }));
  check(`${tag} formulário vazio mostra erro e foca o primeiro campo inválido`, /Confira os campos/.test(formErr.status) && formErr.kind.includes('is-error') && formErr.active === 'nome', JSON.stringify(formErr));
  await page.screenshot({ path: `${SHOTS}/teste-form-erro.png` });

  await page.fill('#nome', 'Ana Teste');
  await page.fill('#email', 'ana@exemplo.com');
  await page.selectOption('#assunto', 'Encomenda especial');
  await page.fill('#mensagem', 'Gostaria de conversar sobre uma encomenda especial para o inverno.');
  const mailtoAttempts = [];
  page.on('console', (msg) => {
    if (/mailto|external protocol|Failed to launch/i.test(msg.text())) mailtoAttempts.push(msg.text());
  });
  await page.click('.contact-form__submit');
  await wait(page, 600);
  const formOk = await page.evaluate(() => ({
    status: document.querySelector('[data-form-status]').textContent,
    kind: document.querySelector('[data-form-status]').className,
    stillHere: location.protocol === 'http:' || location.protocol === 'https:',
  }));
  check(`${tag} formulário válido prepara o e-mail (status de sucesso, sem backend)`, /Tudo certo/.test(formOk.status) && formOk.kind.includes('is-ok') && formOk.stillHere, `${JSON.stringify(formOk)} mailto: ${JSON.stringify(mailtoAttempts)}`);

  // Erros de console (ignorando apenas a tentativa de abrir o protocolo mailto)
  const relevantErrors = bucket.consoleErrors.filter((t) => !/mailto|external protocol|Failed to launch/i.test(t));
  check(`${tag} console limpo durante todas as interações`, relevantErrors.length === 0 && bucket.pageErrors.length === 0 && bucket.requestFailures.length === 0, JSON.stringify({ ...bucket, consoleErrors: relevantErrors, mailtoAttempts }));
  await context.close();
}

/* --------------------------------------------------------------------------
   4. Mobile 390×844: menu com foco preso, âncoras, versão sem pin
   -------------------------------------------------------------------------- */
{
  const tag = '[mobile-390]';
  const { context, page, bucket } = await newContext({ width: 390, height: 844 });
  await page.goto(BASE, { waitUntil: 'domcontentloaded' });
  await loaderGone(page);
  await wait(page, 1700);

  const base = await page.evaluate(() => ({
    navDisplay: getComputedStyle(document.querySelector('.site-nav')).display,
    toggleDisplay: getComputedStyle(document.querySelector('.menu-toggle')).display,
  }));
  check(`${tag} navegação desktop oculta e botão Menu visível`, base.navDisplay === 'none' && base.toggleDisplay !== 'none', JSON.stringify(base));

  await page.click('[data-menu-toggle]');
  await wait(page, 900);
  const opened = await page.evaluate(() => {
    const menu = document.querySelector('[data-menu]');
    const toggle = document.querySelector('[data-menu-toggle]');
    return {
      expanded: toggle.getAttribute('aria-expanded'),
      label: toggle.querySelector('[data-menu-label]').textContent,
      menuClass: menu.classList.contains('is-open'),
      ariaHidden: menu.getAttribute('aria-hidden'),
      inert: menu.hasAttribute('inert'),
      body: document.body.classList.contains('menu-open'),
      lenisStopped: document.documentElement.classList.contains('lenis-stopped'),
      focusInMenu: menu.contains(document.activeElement),
      focusTag: document.activeElement?.textContent?.trim().slice(0, 24),
    };
  });
  check(
    `${tag} menu mobile abre com foco no primeiro link e scroll travado`,
    opened.expanded === 'true' && opened.label === 'Fechar' && opened.menuClass && opened.ariaHidden === 'false' && !opened.inert && opened.body && opened.lenisStopped && opened.focusInMenu,
    JSON.stringify(opened),
  );
  await page.screenshot({ path: `${SHOTS}/teste-menu-mobile.png` });

  // Foco preso no conjunto botão + links: do último link (e-mail no rodapé do menu), Tab volta ao botão; do botão, Shift+Tab vai ao último link.
  const lastHref = await page.evaluate(() => {
    const links = [...document.querySelectorAll('[data-menu] a[href]')];
    const last = links[links.length - 1];
    last.focus();
    return last.getAttribute('href');
  });
  await page.keyboard.press('Tab');
  const wrapA = await page.evaluate(() => ({ onToggle: document.activeElement === document.querySelector('[data-menu-toggle]'), text: document.activeElement?.textContent?.trim() }));
  await page.keyboard.press('Tab');
  const wrapB = await page.evaluate(() => ({ inMenu: document.querySelector('[data-menu]').contains(document.activeElement), href: document.activeElement?.getAttribute('href') }));
  await page.keyboard.press('Shift+Tab');
  const wrapC = await page.evaluate(() => ({ onToggle: document.activeElement === document.querySelector('[data-menu-toggle]') }));
  await page.keyboard.press('Shift+Tab');
  const wrapD = await page.evaluate(() => ({ inMenu: document.querySelector('[data-menu]').contains(document.activeElement), href: document.activeElement?.getAttribute('href'), text: document.activeElement?.textContent?.trim().slice(0, 24) }));
  check(
    `${tag} foco preso no menu (Tab/Shift+Tab circulam entre botão e links)`,
    Boolean(lastHref) && wrapA.onToggle && wrapA.text === 'Fechar' && wrapB.inMenu && wrapB.href === '#colecao' && wrapC.onToggle && wrapD.inMenu && wrapD.href === lastHref,
    JSON.stringify({ lastHref, wrapA, wrapB, wrapC, wrapD }),
  );

  await page.keyboard.press('Escape');
  await wait(page, 900);
  const closed = await page.evaluate(() => {
    const menu = document.querySelector('[data-menu]');
    const toggle = document.querySelector('[data-menu-toggle]');
    return {
      expanded: toggle.getAttribute('aria-expanded'),
      menuOpen: menu.classList.contains('is-open'),
      inert: menu.hasAttribute('inert'),
      ariaHidden: menu.getAttribute('aria-hidden'),
      body: document.body.classList.contains('menu-open'),
      focusOnToggle: document.activeElement === toggle,
      lenisStopped: document.documentElement.classList.contains('lenis-stopped'),
    };
  });
  check(`${tag} Esc fecha o menu e devolve o foco ao botão`, closed.expanded === 'false' && !closed.menuOpen && closed.inert && closed.ariaHidden === 'true' && !closed.body && closed.focusOnToggle && !closed.lenisStopped, JSON.stringify(closed));

  // Abrir e navegar por uma âncora do menu
  await page.click('[data-menu-toggle]');
  await wait(page, 800);
  await page.click('[data-menu] a[href="#ponto"]');
  await wait(page, 2600);
  const navAfter = await page.evaluate(() => {
    const menu = document.querySelector('[data-menu]');
    const rect = document.getElementById('ponto').getBoundingClientRect();
    return { menuOpen: menu.classList.contains('is-open'), body: document.body.classList.contains('menu-open'), pontoTop: Math.round(rect.top), y: Math.round(window.scrollY) };
  });
  check(`${tag} link do menu mobile fecha o menu e rola até O ponto`, !navAfter.menuOpen && !navAfter.body && navAfter.pontoTop > -60 && navAfter.pontoTop < 40 && navAfter.y > 500, JSON.stringify(navAfter));

  // Sem pin e sem parallax no celular
  await scrollTo(page, '#ponto', 0);
  await wait(page, 900);
  const mobileLayout = await page.evaluate(() => {
    const stage = document.querySelector('[data-stitch-stage]');
    const zoom = document.querySelector('[data-stitch-zoom]');
    const sticky = document.querySelector('.process__sticky');
    const look = document.querySelector('[data-parallax]');
    const steps = [...document.querySelectorAll('[data-stitch-step]')];
    return {
      stageParent: stage.parentElement.id,
      zoomTransform: getComputedStyle(zoom).transform,
      stickyDisplay: getComputedStyle(sticky).display,
      lookTransform: getComputedStyle(look).transform,
      stepsVisible: steps.every((s) => getComputedStyle(s).visibility === 'visible' && getComputedStyle(s).opacity === '1'),
      stepMediaVisible: getComputedStyle(document.querySelector('.process__step-media')).display,
      threadDisplay: getComputedStyle(document.querySelector('.thread-layer')).display,
    };
  });
  check(
    `${tag} celular: sem pin, sem zoom, sem parallax, etapas e imagens em fluxo`,
    mobileLayout.stageParent === 'ponto' && (mobileLayout.zoomTransform === 'none' || mobileLayout.zoomTransform === 'matrix(1, 0, 0, 1, 0, 0)') && mobileLayout.stickyDisplay === 'none' && mobileLayout.lookTransform === 'none' && mobileLayout.stepsVisible && mobileLayout.stepMediaVisible === 'block' && mobileLayout.threadDisplay === 'none',
    JSON.stringify(mobileLayout),
  );

  // Troca de cor do ponto no celular
  await scrollTo(page, '.stitch__color', -100);
  await wait(page, 700);
  await page.click('[data-stitch-color-btn="argila"]');
  await wait(page, 800);
  const colorMobile = await page.evaluate(() => ({
    active: document.querySelector('[data-stitch-slide].is-active')?.getAttribute('data-stitch-slide'),
    note: document.querySelector('[data-stitch-note]').textContent,
  }));
  check(`${tag} troca de cor do ponto funciona no celular`, colorMobile.active === 'argila' && /temperatura/.test(colorMobile.note), JSON.stringify(colorMobile));

  check(`${tag} console limpo no fluxo mobile`, bucket.consoleErrors.length === 0 && bucket.pageErrors.length === 0 && bucket.requestFailures.length === 0, JSON.stringify(bucket));
  await context.close();
}

/* --------------------------------------------------------------------------
   5. prefers-reduced-motion
   -------------------------------------------------------------------------- */
for (const vp of [
  { name: 'desktop', width: 1366, height: 768 },
  { name: 'mobile', width: 390, height: 844 },
]) {
  const tag = `[reduced-motion ${vp.name}]`;
  const { context, page, bucket } = await newContext({ width: vp.width, height: vp.height }, { reducedMotion: 'reduce' });
  await page.goto(BASE, { waitUntil: 'domcontentloaded' });
  await wait(page, 500);
  const state = await page.evaluate(() => {
    const h1 = document.getElementById('hero-title');
    const reveal = document.querySelector('[data-reveal]');
    const loader = document.getElementById('loader');
    const marquee = document.querySelector('.marquee__track');
    const stage = document.querySelector('[data-stitch-stage]');
    const zoom = document.querySelector('[data-stitch-zoom]');
    return {
      jsAnim: document.documentElement.classList.contains('js-anim'),
      jsLoading: document.documentElement.classList.contains('js-loading'),
      lenis: document.documentElement.classList.contains('lenis'),
      loaderDisplay: getComputedStyle(loader).display,
      h1Height: Math.round(h1.getBoundingClientRect().height),
      h1LineTransform: getComputedStyle(document.querySelector('[data-hero-line]')).transform,
      revealOpacity: getComputedStyle(reveal).opacity,
      marqueeAnimation: getComputedStyle(marquee).animationName,
      stageParent: stage.parentElement.id,
      zoomTransform: getComputedStyle(zoom).transform,
      scrollBehavior: getComputedStyle(document.documentElement).scrollBehavior,
    };
  });
  check(
    `${tag} sem carregador animado, sem Lenis, conteúdo visível de imediato`,
    !state.jsAnim && !state.jsLoading && !state.lenis && state.loaderDisplay === 'none' && state.h1Height > 40 && state.h1LineTransform === 'none' && state.revealOpacity === '1',
    JSON.stringify(state),
  );
  check(
    `${tag} animações contínuas desligadas e O ponto sem pin`,
    state.marqueeAnimation === 'none' && state.stageParent === 'ponto' && state.zoomTransform === 'none' && state.scrollBehavior === 'auto',
    JSON.stringify({ marqueeAnimation: state.marqueeAnimation, stageParent: state.stageParent, zoom: state.zoomTransform, scroll: state.scrollBehavior }),
  );
  if (vp.name === 'desktop') await page.screenshot({ path: `${SHOTS}/teste-reduced-motion.png` });

  // Interações continuam funcionando
  await page.click('[data-faq-trigger]');
  await wait(page, 200);
  const faq = await page.evaluate(() => ({ hidden: document.getElementById('faq-panel-0').hidden, expanded: document.getElementById('faq-trigger-0').getAttribute('aria-expanded') }));
  check(`${tag} FAQ abre sem animação`, faq.expanded === 'true' && !faq.hidden, JSON.stringify(faq));
  await scrollTo(page, '[data-product-id="sueter-serra"] .product__frame', -100);
  await page.click('[data-product-id="sueter-serra"] [data-color-btn="mel"]');
  await wait(page, 300);
  const prod = await page.evaluate(() => document.querySelector('[data-product-id="sueter-serra"] .product__slide.is-active')?.getAttribute('data-color-slide'));
  check(`${tag} troca de cor funciona sem animação`, prod === 'mel', String(prod));
  check(`${tag} console limpo em reduced motion`, bucket.consoleErrors.length === 0 && bucket.pageErrors.length === 0 && bucket.requestFailures.length === 0, JSON.stringify(bucket));
  await context.close();
}

/* --------------------------------------------------------------------------
   6. Teclado: link "pular para o conteúdo" e foco visível
   -------------------------------------------------------------------------- */
{
  const tag = '[teclado]';
  const { context, page } = await newContext({ width: 1366, height: 768 }, { reducedMotion: 'reduce' });
  await page.goto(BASE, { waitUntil: 'load' });
  await page.keyboard.press('Tab');
  const first = await page.evaluate(() => ({ cls: document.activeElement.className, text: document.activeElement.textContent, top: Math.round(document.activeElement.getBoundingClientRect().top) }));
  check(`${tag} primeiro Tab foca o atalho "Pular para o conteúdo" visível`, first.cls === 'skip-link' && first.top >= 0, JSON.stringify(first));
  await page.keyboard.press('Enter');
  await wait(page, 300);
  const afterSkip = await page.evaluate(() => ({ hash: location.hash, active: document.activeElement.id }));
  check(`${tag} Enter no atalho leva ao conteúdo principal`, afterSkip.hash === '#conteudo' && afterSkip.active === 'conteudo', JSON.stringify(afterSkip));
  await page.keyboard.press('Tab');
  const focusStyle = await page.evaluate(() => {
    const el = document.activeElement;
    const cs = getComputedStyle(el);
    return { tag: el.tagName, text: el.textContent.trim().slice(0, 20), outlineStyle: cs.outlineStyle, outlineWidth: cs.outlineWidth };
  });
  check(`${tag} foco por teclado tem contorno visível`, focusStyle.outlineStyle !== 'none' && parseFloat(focusStyle.outlineWidth) >= 2, JSON.stringify(focusStyle));
  await context.close();
}

await browser.close();

const summary = {
  ranAt: new Date().toISOString(),
  baseUrl: BASE,
  chromium: CHROME,
  total: results.length,
  passed: results.filter((r) => r.ok).length,
  failed: failures,
  results,
};
await writeFile(RESULTS_FILE, JSON.stringify(summary, null, 2));
console.log(`\nRESUMO: ${summary.passed}/${summary.total} verificações passaram; ${failures} falharam. → ${RESULTS_FILE}`);
process.exit(failures ? 1 : 0);
