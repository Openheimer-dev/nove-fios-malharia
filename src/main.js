import './styles/fonts.css';
import './styles/tokens.css';
import './styles/base.css';
import './styles/chrome.css';
import './styles/sections.css';

import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { site } from './data/site.js';

gsap.registerPlugin(ScrollTrigger);

const root = document.documentElement;
const state = window.__nf || { shown: false, reduce: false, start: performance.now() };
const motionOK = !state.reduce;
const $ = (selector, scope = document) => scope.querySelector(selector);
const $$ = (selector, scope = document) => Array.from(scope.querySelectorAll(selector));

let lenis = null;
let heroTl = null;
let heroPlayed = false;

/* ==========================================================================
   Carregador
   ========================================================================== */

function releaseLoader() {
  const loader = document.getElementById('loader');
  if (!loader) return;
  root.classList.remove('js-loading');
  root.classList.add('loader-out');
  loader.classList.add('is-done');
  try {
    sessionStorage.setItem('nf-loader-seen', '1');
  } catch (e) {
    /* modo privado / storage bloqueado */
  }
  window.setTimeout(() => {
    loader.hidden = true;
    root.classList.remove('loader-out');
    state.loaderDone = true;
  }, 620);
}

/**
 * Progresso real do carregador: fontes + imagem crítica + evento load.
 * Duração mínima para o fio ser visto (1,2 s) e teto rígido bem abaixo de 4 s
 * (o failsafe inline em index.html esconde tudo aos 4 s, sem depender daqui).
 */
function initLoader() {
  return new Promise((resolve) => {
    const loader = document.getElementById('loader');
    // Se o failsafe inline já resolveu (JS chegou tarde), só libera a animação do hero.
    if (!loader || !state.shown || state.forced) {
      resolve();
      return;
    }

    const fill = $('[data-loader-bar]', loader);
    const pct = $('[data-loader-progress]', loader);
    const wordEl = $('[data-loader-word]', loader);
    const words = site.loader.words;
    let wordIndex = 0;
    const wordTimer = window.setInterval(() => {
      wordIndex = (wordIndex + 1) % words.length;
      if (wordEl) wordEl.textContent = words[wordIndex];
    }, 430);

    const steps = { fonts: false, hero: false, load: false };
    const mark = (key) => {
      steps[key] = true;
    };

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => mark('fonts')).catch(() => mark('fonts'));
    } else {
      mark('fonts');
    }

    const heroImg = $('.hero__media img');
    if (heroImg) {
      if (heroImg.complete) mark('hero');
      else {
        heroImg.addEventListener('load', () => mark('hero'), { once: true });
        heroImg.addEventListener('error', () => mark('hero'), { once: true });
      }
    } else {
      mark('hero');
    }

    if (document.readyState === 'complete') mark('load');
    else window.addEventListener('load', () => mark('load'), { once: true });

    // Teto rígido de 1,9 s + 0,62 s de saída = no máximo ~2,5 s (bem abaixo dos 4 s;
    // o failsafe inline em index.html esconde tudo aos 2,8 s, sem depender daqui).
    const MIN_MS = 1000;
    const MAX_MS = 1800;
    const HARD_MS = 1900;
    let shown = 0;
    let released = false;
    let rafId = 0;

    const release = () => {
      if (released) return;
      released = true;
      window.cancelAnimationFrame(rafId);
      window.clearInterval(wordTimer);
      if (fill) fill.style.transform = 'scaleX(1)';
      if (pct) pct.textContent = '100%';
      loader.style.setProperty('--loader-progress', '1');
      releaseLoader();
      resolve();
    };

    const frame = (now) => {
      const elapsed = now - state.start;
      const actual =
        (steps.fonts ? 0.35 : 0) + (steps.hero ? 0.4 : 0) + (steps.load ? 0.25 : 0);
      const complete = actual >= 0.999 && elapsed >= MIN_MS;
      const timedOut = elapsed >= MAX_MS;
      const target = complete || timedOut ? 1 : 0.05 + actual * 0.95;
      shown += (target - shown) * (timedOut ? 0.4 : 0.13);
      if (target === 1 && 1 - shown < 0.008) shown = 1;

      if (fill) fill.style.transform = `scaleX(${shown.toFixed(3)})`;
      loader.style.setProperty('--loader-progress', shown.toFixed(3));
      if (pct) pct.textContent = `${Math.round(shown * 100)}%`;

      if ((complete || timedOut) && (shown >= 0.995 || elapsed >= HARD_MS)) {
        release();
        return;
      }
      rafId = window.requestAnimationFrame(frame);
    };
    rafId = window.requestAnimationFrame(frame);
  });
}

/* ==========================================================================
   Interface (sem dependência de animação)
   ========================================================================== */

function initHeaderAndMenu() {
  const header = $('[data-header]');
  const menu = $('[data-menu]');
  const toggle = $('[data-menu-toggle]');
  const label = toggle ? $('[data-menu-label]', toggle) : null;
  if (!header || !menu || !toggle) return;

  let open = false;

  const setMenu = (next, restoreFocus = false) => {
    open = next;
    toggle.setAttribute('aria-expanded', String(open));
    if (label) label.textContent = open ? 'Fechar' : 'Menu';
    menu.classList.toggle('is-open', open);
    menu.setAttribute('aria-hidden', String(!open));
    if (open) menu.removeAttribute('inert');
    else menu.setAttribute('inert', '');
    document.body.classList.toggle('menu-open', open);
    if (lenis) {
      if (open) lenis.stop();
      else lenis.start();
    }
    if (open) {
      window.requestAnimationFrame(() => {
        const first = $('a[href]', menu);
        if (first) first.focus({ preventScroll: true });
      });
    } else if (restoreFocus) {
      toggle.focus({ preventScroll: true });
    }
  };

  window.__nfMenu = { isOpen: () => open, close: () => open && setMenu(false) };

  toggle.addEventListener('click', () => setMenu(!open, !open));

  document.addEventListener('keydown', (event) => {
    if (!open) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      setMenu(false, true);
      return;
    }
    if (event.key !== 'Tab') return;
    const focusables = [toggle, ...$$('a[href], button', menu)].filter(
      (el) => !el.hasAttribute('disabled') && el.offsetParent !== null,
    );
    if (!focusables.length) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    const active = document.activeElement;
    if (event.shiftKey && (active === first || !menu.contains(active) && active !== toggle)) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && active === last) {
      event.preventDefault();
      first.focus();
    }
  });

  window.addEventListener('resize', () => {
    if (open && window.innerWidth >= 1024) setMenu(false);
  });

  // Estado do header ao rolar (funciona com ou sem ScrollTrigger).
  const onScroll = () => header.classList.toggle('is-scrolled', window.scrollY > 24);
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
}

function initAnchors() {
  document.addEventListener('click', (event) => {
    const link = event.target.closest ? event.target.closest('a[href^="#"]') : null;
    if (!link) return;
    const hash = link.getAttribute('href');
    if (!hash || hash === '#') return;
    const id = decodeURIComponent(hash.slice(1));
    const target = document.getElementById(id);
    if (!target) return;

    if (window.__nfMenu && window.__nfMenu.isOpen()) window.__nfMenu.close();

    if (!lenis) return; // reduced motion: navegação nativa com scroll-margin-top

    event.preventDefault();
    const header = $('[data-header]');
    const headerH = header ? header.offsetHeight : 76;
    const offset = id === 'inicio' || id === 'ponto' ? 0 : headerH + 8;
    const top = target.getBoundingClientRect().top + window.scrollY - offset;
    lenis.scrollTo(Math.max(0, top), {
      duration: 1.25,
      easing: (t) => 1 - Math.pow(1 - t, 4),
    });
    if (window.history && window.history.replaceState) {
      window.history.replaceState(null, '', hash);
    }
  });
}

function initProducts() {
  $$('[data-product]').forEach((product) => {
    const base = product.getAttribute('data-buy-base') || '';
    const slides = $$('[data-color-slide]', product);
    const colorButtons = $$('[data-color-btn]', product);
    const sizeButtons = $$('[data-size-btn]', product);
    const colorLabel = $('[data-color-label]', product);
    const sizeLabel = $('[data-size-label]', product);
    const buy = $('[data-buy-link]', product);
    let color = colorButtons[0] ? colorButtons[0].getAttribute('data-color-btn') : '';
    let colorName = colorLabel ? colorLabel.textContent.trim() : '';
    let size = sizeButtons[0] ? sizeButtons[0].getAttribute('data-size-btn') : '';

    const syncBuy = () => {
      if (!buy) return;
      buy.setAttribute('href', `${base}?cor=${encodeURIComponent(color)}&tamanho=${encodeURIComponent(size)}`);
      buy.setAttribute('aria-label', `Comprar ${product.getAttribute('data-product-id') || 'peça'}, cor ${colorName}, tamanho ${size} (link de exemplo)`);
    };

    colorButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        color = btn.getAttribute('data-color-btn');
        colorName = btn.getAttribute('aria-label').replace(/^Cor\s+/i, '');
        colorButtons.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
        slides.forEach((slide) => {
          const active = slide.getAttribute('data-color-slide') === color;
          slide.classList.toggle('is-active', active);
          if (active) slide.removeAttribute('aria-hidden');
          else slide.setAttribute('aria-hidden', 'true');
        });
        if (colorLabel) colorLabel.textContent = colorName;
        syncBuy();
      });
    });

    sizeButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        size = btn.getAttribute('data-size-btn');
        sizeButtons.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
        if (sizeLabel) sizeLabel.textContent = size;
        syncBuy();
      });
    });

    syncBuy();
  });
}

function initStitchColors() {
  const stitch = $('[data-stitch]');
  if (!stitch) return;
  const slides = $$('[data-stitch-slide]', stitch);
  const buttons = $$('[data-stitch-color-btn]', stitch);
  const note = $('[data-stitch-note]', stitch);
  buttons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-stitch-color-btn');
      buttons.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
      slides.forEach((slide) => {
        const active = slide.getAttribute('data-stitch-slide') === id;
        slide.classList.toggle('is-active', active);
        if (active) slide.removeAttribute('aria-hidden');
        else slide.setAttribute('aria-hidden', 'true');
      });
      const data = site.stitch.colors.find((c) => c.id === id);
      if (data && note) note.textContent = data.note;
    });
  });
}

function initProcessSteps() {
  const steps = $$('[data-process-step]');
  const slides = $$('[data-process-slide]');
  const count = $('[data-process-count]');
  const label = $('[data-process-label]');
  if (!steps.length) return;

  const activate = (index) => {
    steps.forEach((el, i) => el.classList.toggle('is-active', i === index));
    slides.forEach((el, i) => el.classList.toggle('is-active', i === index));
    if (count) count.textContent = String(index + 1).padStart(2, '0');
    if (label) label.textContent = site.process.steps[index].label;
  };

  steps.forEach((el, i) => {
    if (i === 0) return;
    el.addEventListener('click', () => activate(i));
    el.addEventListener('focusin', () => activate(i));
  });

  window.__nfProcess = { activate, steps };
}

function initFaq() {
  const items = $$('[data-faq-item]');
  if (!items.length) return;
  const entries = items.map((item) => ({
    item,
    btn: $('[data-faq-trigger]', item),
    panel: $('[data-faq-panel]', item),
  }));

  const openItem = (entry, instant = false) => {
    const { btn, panel } = entry;
    btn.setAttribute('aria-expanded', 'true');
    panel.hidden = false;
    if (!motionOK) return;
    if (instant) {
      gsap.set(panel, { height: 'auto', clearProps: 'height' });
      return;
    }
    gsap.fromTo(
      panel,
      { height: 0 },
      {
        height: 'auto',
        duration: 0.5,
        ease: 'power3.out',
        onComplete: () => gsap.set(panel, { clearProps: 'height' }),
      },
    );
    gsap.fromTo(
      $('.faq__panel-inner', panel),
      { y: 10, autoAlpha: 0 },
      { y: 0, autoAlpha: 1, duration: 0.5, ease: 'power2.out', delay: 0.05, clearProps: 'all' },
    );
  };

  const closeItem = (entry) => {
    const { btn, panel } = entry;
    btn.setAttribute('aria-expanded', 'false');
    if (!motionOK) {
      panel.hidden = true;
      return;
    }
    gsap.to(panel, {
      height: 0,
      duration: 0.34,
      ease: 'power2.inOut',
      onComplete: () => {
        panel.hidden = true;
        gsap.set(panel, { clearProps: 'height' });
      },
    });
  };

  entries.forEach((entry) => {
    entry.btn.addEventListener('click', () => {
      const isOpen = entry.btn.getAttribute('aria-expanded') === 'true';
      if (isOpen) {
        closeItem(entry);
      } else {
        entries.forEach((other) => {
          if (other !== entry && other.btn.getAttribute('aria-expanded') === 'true') closeItem(other);
        });
        openItem(entry);
      }
    });
  });
}

function initContactForm() {
  const form = $('[data-contact-form]');
  if (!form) return;
  const status = $('[data-form-status]', form);

  const setStatus = (message, kind) => {
    if (!status) return;
    status.textContent = message;
    status.classList.remove('is-error', 'is-ok');
    if (kind) status.classList.add(kind);
  };

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    form.classList.add('was-submitted');
    if (!form.checkValidity()) {
      setStatus(
        'Confira os campos destacados: nome (mínimo 2 letras), e-mail válido, assunto e mensagem (mínimo 10 caracteres).',
        'is-error',
      );
      const firstInvalid = form.querySelector(':invalid');
      if (firstInvalid) firstInvalid.focus();
      return;
    }
    const data = new FormData(form);
    const nome = String(data.get('nome') || '').trim();
    const email = String(data.get('email') || '').trim();
    const assunto = String(data.get('assunto') || '').trim();
    const mensagem = String(data.get('mensagem') || '').trim();
    const subject = `[${site.brand.name}] ${assunto} — ${nome}`;
    const body = `Olá, equipe ${site.brand.name}.\n\nNome: ${nome}\nE-mail: ${email}\nAssunto: ${assunto}\n\n${mensagem}\n`;
    setStatus(
      'Tudo certo. Abrimos seu aplicativo de e-mail com a mensagem pronta — confira o destinatário e toque em enviar.',
      'is-ok',
    );
    window.location.href = `mailto:${site.contact.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  });

  form.addEventListener('input', (event) => {
    if (form.classList.contains('was-submitted') && event.target.matches(':invalid')) return;
  });
}

/* ==========================================================================
   Movimento (GSAP + ScrollTrigger + Lenis)
   ========================================================================== */

function initMotion() {
  if (!motionOK) return;

  lenis = new Lenis({
    duration: 1.15,
    smoothWheel: true,
    wheelMultiplier: 0.95,
    touchMultiplier: 1.4,
    easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
  });
  lenis.on('scroll', ScrollTrigger.update);
  lenis.stop();
  gsap.ticker.add((time) => lenis.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);

  const header = $('[data-header]');
  const hero = $('[data-hero]');

  // Header muda de estado depois dos primeiros pixels.
  ScrollTrigger.create({
    start: 24,
    end: 'max',
    onToggle: (self) => header && header.classList.toggle('is-scrolled', self.isActive),
    onRefresh: (self) => header && header.classList.toggle('is-scrolled', self.scroll() > 24),
  });

  // Hero: linhas sobem, imagem assenta, textos aparecem.
  if (hero) {
    const heroImg = $('.hero__media img', hero);
    const lines = $$('[data-hero-line]', hero);
    const fades = $$('[data-hero-fade]', hero);
    heroTl = gsap.timeline({ paused: true, defaults: { ease: 'power3.out' } });
    if (heroImg) {
      heroTl.fromTo(
        heroImg,
        { scale: 1.14 },
        { scale: 1, duration: 2.6, ease: 'power2.out' },
        0,
      );
    }
    if (lines.length) {
      heroTl.fromTo(
        lines,
        { yPercent: 112 },
        { yPercent: 0, duration: 1.35, stagger: 0.11, ease: 'expo.out' },
        0.1,
      );
    }
    if (fades.length) {
      heroTl.fromTo(
        fades,
        { y: 24, opacity: 0 },
        { y: 0, opacity: 1, duration: 1, stagger: 0.085 },
        0.5,
      );
    }
  }

  // Revelações discretas ao entrar na viewport.
  $$('[data-reveal]').forEach((el) => {
    gsap.fromTo(
      el,
      /* opacity (e não autoAlpha) para o conteúdo continuar na árvore de acessibilidade antes do reveal */
      { y: 26, opacity: 0 },
      {
        y: 0,
        opacity: 1,
        duration: 1.05,
        ease: 'power3.out',
        scrollTrigger: { trigger: el, start: 'top 90%', once: true },
      },
    );
  });

  // Imagens reveladas por recorte (cortina de baixo para cima).
  $$('[data-reveal-img]').forEach((el) => {
    gsap.fromTo(
      el,
      { clipPath: 'inset(0 0 100% 0)' },
      {
        clipPath: 'inset(0 0 0% 0)',
        duration: 1.35,
        ease: 'power3.inOut',
        scrollTrigger: { trigger: el, start: 'top 88%', once: true },
        onComplete: () => {
          el.style.clipPath = 'none';
        },
      },
    );
  });

  const mm = gsap.matchMedia();

  // Fio fixo que se desenha com o scroll (somente desktop).
  mm.add('(min-width: 1024px)', () => {
    const path = $('[data-thread-path]');
    const dot = $('[data-thread-dot]');
    const layer = $('.thread-layer');
    if (!path || !dot || !layer) return;
    const total = path.getTotalLength();
    if (!total) return;

    const trigger = ScrollTrigger.create({
      trigger: document.documentElement,
      start: 'top top',
      end: 'bottom bottom',
      scrub: 0.5,
      onUpdate: (self) => {
        const p = self.progress;
        path.style.strokeDashoffset = String(1 - p);
        const point = path.getPointAtLength(total * p);
        dot.setAttribute('cx', point.x.toFixed(2));
        dot.setAttribute('cy', point.y.toFixed(2));
        dot.style.opacity = p > 0.004 && p < 0.996 ? '0.95' : '0';
        layer.style.opacity = p > 0.01 && p < 0.995 ? '0.58' : '0';
      },
    });

    return () => {
      trigger.kill();
      path.style.removeProperty('stroke-dashoffset');
      dot.style.removeProperty('opacity');
      dot.setAttribute('cx', '0');
      dot.setAttribute('cy', '0');
      layer.style.removeProperty('opacity');
    };
  });

  // O ponto de perto: pin + zoom + etapas (somente desktop).
  mm.add('(min-width: 1024px)', () => {
    const section = $('[data-stitch]');
    const stage = $('[data-stitch-stage]');
    const zoomEl = $('[data-stitch-zoom]');
    const steps = $$('[data-stitch-step]');
    const readout = $('[data-zoom-readout]');
    const cue = $('[data-stitch-cue]');
    if (!section || !stage || !zoomEl) return;

    const ZOOM = 0.42; // escala final = 1 + ZOOM
    let current = -1;
    const setStep = (index) => {
      if (index === current) return;
      current = index;
      steps.forEach((step, i) => step.classList.toggle('is-active', i === index));
    };
    setStep(0);

    const tl = gsap.timeline({
      scrollTrigger: {
        trigger: section,
        start: 'top top',
        end: '+=260%',
        pin: stage,
        pinSpacing: true,
        scrub: 0.7,
        anticipatePin: 1,
        invalidateOnRefresh: true,
        onUpdate: (self) => {
          const p = self.progress;
          if (readout) readout.textContent = `×${(1 + ZOOM * p).toFixed(1)}`;
          const index = p < 0.34 ? 0 : p < 0.67 ? 1 : 2;
          setStep(Math.min(steps.length - 1, index));
        },
        onRefresh: (self) => {
          const p = self.progress;
          const index = p < 0.34 ? 0 : p < 0.67 ? 1 : 2;
          setStep(Math.min(steps.length - 1, index));
          if (readout) readout.textContent = `×${(1 + ZOOM * p).toFixed(1)}`;
        },
      },
    });

    tl.fromTo(zoomEl, { scale: 1 }, { scale: 1 + ZOOM, ease: 'none', duration: 1 }, 0);
    if (cue) tl.to(cue, { autoAlpha: 0, duration: 0.08 }, 0.06);

    return () => {
      current = -1;
      setStep(0);
      if (readout) readout.textContent = '×1.0';
    };
  });

  // Do fio à peça: etapas ativas e trilho que se desenha.
  mm.add('(min-width: 1024px)', () => {
    const api = window.__nfProcess;
    if (!api) return;
    const triggers = api.steps.map((el, i) =>
      ScrollTrigger.create({
        trigger: el,
        start: 'top 55%',
        end: 'bottom 55%',
        onToggle: (self) => {
          if (self.isActive) api.activate(i);
        },
        onLeaveBack: () => {
          if (i === 0) api.activate(0);
        },
      }),
    );
    // Garante o primeiro passo ativo no topo da seção.
    const first = ScrollTrigger.create({
      trigger: $('[data-process-steps]'),
      start: 'top 90%',
      end: 'top 55%',
      onLeave: () => api.activate(0),
    });
    return () => {
      triggers.forEach((t) => t.kill());
      first.kill();
    };
  });

  // Trilho do processo (desenha no scroll em qualquer largura).
  const rail = $('[data-process-line]');
  if (rail) {
    gsap.fromTo(
      rail,
      { strokeDashoffset: 1 },
      {
        strokeDashoffset: 0,
        ease: 'none',
        scrollTrigger: {
          trigger: $('[data-process-steps]'),
          start: 'top 72%',
          end: 'bottom 78%',
          scrub: 0.5,
        },
      },
    );
  }

  // Parallax do lookbook (tablet e desktop).
  mm.add('(min-width: 768px)', () => {
    const tweens = $$('[data-parallax]').map((el) => {
      const speed = Number(el.getAttribute('data-speed')) || 6;
      const shift = speed * 0.55;
      return gsap.fromTo(
        el,
        { yPercent: shift },
        {
          yPercent: -shift,
          ease: 'none',
          scrollTrigger: {
            trigger: el.closest('figure') || el,
            start: 'top bottom',
            end: 'bottom top',
            scrub: true,
          },
        },
      );
    });
    return () => tweens.forEach((tween) => tween.kill());
  });

  // Recalcula posições uma única vez depois que fontes e imagens assentam
  // (evita vários ScrollTrigger.refresh() em sequência durante o carregamento).
  let refreshTimer = 0;
  const scheduleRefresh = (delay = 180) => {
    window.clearTimeout(refreshTimer);
    refreshTimer = window.setTimeout(() => ScrollTrigger.refresh(), delay);
  };
  window.__nfRefresh = scheduleRefresh;
  window.addEventListener('load', () => scheduleRefresh());
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => scheduleRefresh()).catch(() => {});
  }
}

/* ==========================================================================
   Boot
   ========================================================================== */

function boot() {
  try {
    initHeaderAndMenu();
    initAnchors();
    initProducts();
    initStitchColors();
    initProcessSteps();
    initFaq();
    initContactForm();
  } catch (error) {
    console.warn('[Nove Fios] Falha em um componente de interface.', error);
  }

  try {
    initMotion();
  } catch (error) {
    console.warn('[Nove Fios] Animações indisponíveis; site segue estático.', error);
    root.classList.remove('js-anim');
    root.classList.add('is-fallback');
    lenis = null;
  }

  state.ready = true;

  initLoader().then(() => {
    root.classList.remove('js-loading');
    if (lenis) lenis.start();
    if (heroTl && !heroPlayed) {
      heroPlayed = true;
      heroTl.play();
    }
    // Em navegadores sem IntersectionObserver/ScrollTrigger saudável, nada fica oculto.
    if (window.__nfRefresh) window.__nfRefresh(60);
  });
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot, { once: true });
else boot();
