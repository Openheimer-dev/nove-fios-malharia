import { site } from '../data/site.js';
import images from '../generated/images.json';

const WIDTHS = [480, 960, 1600];

const esc = (value = '') =>
  String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');

const srcset = (name, ext) => WIDTHS.map((w) => `/images/${name}-${w}.${ext} ${w}w`).join(', ');

/**
 * <picture> com AVIF, WebP, fallback JPEG, dimensões intrínsecas e LQIP.
 */
export function picture(name, options = {}) {
  const {
    alt = '',
    sizes = '100vw',
    className = '',
    loading = 'lazy',
    fetchpriority = '',
    position = '',
  } = options;
  const meta = images[name];
  if (!meta) throw new Error(`Imagem não encontrada no manifesto: ${name}`);

  const style = `--lqip:url("${meta.lqip}");--dominant:${meta.color};${position ? `object-position:${position};` : ''}`;
  const imgStyle = position ? ` style="object-position:${position}"` : '';

  return `<picture class="media ${className}" style="${style}">
    <source type="image/avif" srcset="${srcset(name, 'avif')}" sizes="${sizes}" />
    <source type="image/webp" srcset="${srcset(name, 'webp')}" sizes="${sizes}" />
    <img src="/images/${name}-960.jpg" sizes="${sizes}" width="${meta.width}" height="${meta.height}" alt="${esc(alt)}" loading="${loading}" decoding="async"${fetchpriority ? ` fetchpriority="${fetchpriority}"` : ''}${loading === 'lazy' ? '' : ' data-critical'}${imgStyle} />
  </picture>`;
}

export function monogram(className = '') {
  return `<svg class="monogram ${className}" viewBox="0 0 30 30" fill="none" aria-hidden="true" focusable="false">
    <path d="M4 25V6l11 19V4M18 4h9M18 14h7M18 26h9" stroke="currentColor" stroke-width="1.5" stroke-linecap="square" stroke-linejoin="miter"/>
  </svg>`;
}

const icon = {
  arrowRight: `<svg viewBox="0 0 20 20" fill="none" aria-hidden="true" focusable="false"><path d="M3 10h13M11 5l5 5-5 5" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  arrowUpRight: `<svg viewBox="0 0 20 20" fill="none" aria-hidden="true" focusable="false"><path d="M5 15 15 5M7 5h8v8" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  arrowDown: `<svg viewBox="0 0 20 20" fill="none" aria-hidden="true" focusable="false"><path d="M10 3v13M5 11l5 5 5-5" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  close: `<svg viewBox="0 0 20 20" fill="none" aria-hidden="true" focusable="false"><path d="m4 4 12 12M16 4 4 16" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/></svg>`,
};

function brand(extraClass = '') {
  return `<a class="brand ${extraClass}" href="#inicio" aria-label="${esc(site.brand.name)} — voltar ao início">
    ${monogram('brand__mark')}
    <span class="brand__word">${esc(site.brand.wordmark)}</span>
  </a>`;
}

function renderHeader() {
  return `<header class="site-header" data-header>
    <div class="site-header__inner container">
      ${brand()}
      <nav class="site-nav" aria-label="Navegação principal">
        <ul>
          ${site.nav.map((item) => `<li><a class="nav-link" href="${item.href}">${esc(item.label)}</a></li>`).join('')}
        </ul>
      </nav>
      <div class="site-header__actions">
        <a class="header-cta" href="#colecao">Comprar ${icon.arrowRight}</a>
        <button class="menu-toggle" type="button" data-menu-toggle aria-controls="mobile-menu" aria-expanded="false">
          <span class="menu-toggle__label" data-menu-label>Menu</span>
          <span class="menu-toggle__icon" aria-hidden="true"><span></span><span></span></span>
        </button>
      </div>
    </div>
  </header>
  <div class="mobile-menu" id="mobile-menu" data-menu aria-hidden="true" inert>
    <div class="mobile-menu__inner container">
      <p class="eyebrow">Navegue pelo caderno</p>
      <nav aria-label="Navegação móvel">
        <ol class="mobile-menu__list">
          ${site.nav
            .map(
              (item, i) => `<li style="--i:${i}"><a href="${item.href}" data-menu-link><span>0${i + 1}</span>${esc(item.label)}</a></li>`,
            )
            .join('')}
        </ol>
      </nav>
      <div class="mobile-menu__foot">
        <p>${esc(site.contact.city)}</p>
        <a href="mailto:${esc(site.contact.email)}">${esc(site.contact.email)}</a>
      </div>
    </div>
  </div>`;
}

function renderHero() {
  const { hero } = site;
  return `<section class="hero" id="inicio" aria-labelledby="hero-title" data-hero>
    <div class="hero__media">
      ${picture(hero.image, {
        alt: hero.imageAlt,
        sizes: '100vw',
        loading: 'eager',
        fetchpriority: 'high',
        position: '68% 36%',
      })}
      <div class="hero__wash" aria-hidden="true"></div>
    </div>
    <div class="hero__content container">
      <p class="eyebrow hero__eyebrow" data-hero-fade><span class="eyebrow__dot" aria-hidden="true"></span>${esc(hero.eyebrow)}</p>
      <h1 class="hero__title" id="hero-title">
        ${hero.titleLines.map((line) => `<span class="hero__line"><span data-hero-line>${line}</span></span>`).join('')}
      </h1>
      <p class="hero__lead" data-hero-fade>${esc(hero.description)}</p>
      <div class="hero__actions" data-hero-fade>
        <a class="btn btn--dark" href="${hero.primaryCta.href}">${esc(hero.primaryCta.label)} ${icon.arrowDown}</a>
        <a class="text-link" href="${hero.secondaryCta.href}">${esc(hero.secondaryCta.label)} <span aria-hidden="true">↘</span></a>
      </div>
    </div>
    <div class="hero__foot container" data-hero-fade>
      <span class="hero__issue">${esc(hero.issue)}</span>
      <a class="hero__scroll" href="#manifesto" aria-label="Descer para o manifesto">
        <span class="hero__scroll-line" aria-hidden="true"></span>
        <span>${esc(hero.scrollLabel)}</span>
      </a>
      <span class="hero__edition">${esc(site.brand.foundedLabel)} — Nove Fios</span>
    </div>
  </section>`;
}

function renderMarquee() {
  const sequence = [...site.marquee, ...site.marquee];
  return `<div class="marquee" aria-label="${esc(site.marquee.join(', '))}">
    <div class="marquee__track" data-marquee>
      ${[0, 1].map((group) =>
        sequence
          .map(
            (word, i) =>
              `<span class="marquee__item ${i % 2 ? 'marquee__item--italic' : ''}" ${group === 1 ? 'aria-hidden="true"' : ''}>${esc(word)}<i aria-hidden="true">✦</i></span>`,
          )
          .join(''),
      )}
    </div>
  </div>`;
}

function renderManifesto() {
  const { manifesto } = site;
  return `<section class="manifesto section" id="manifesto" aria-labelledby="manifesto-title">
    <div class="container manifesto__grid">
      <p class="eyebrow" data-reveal><span class="eyebrow__num">00</span> ${esc(manifesto.eyebrow)}</p>
      <div class="manifesto__body">
        <h2 class="manifesto__quote display" id="manifesto-title" data-reveal>${manifesto.quote}</h2>
        <div class="manifesto__aside">
          <p data-reveal>${esc(manifesto.text)}</p>
          <p class="signature" data-reveal>${esc(site.brand.tagline)} · ${esc(site.brand.foundedLabel)}</p>
        </div>
      </div>
    </div>
  </section>`;
}

function renderProduct(product, index) {
  const firstColor = product.colors[0];
  const firstSize = product.sizes[0];
  const sizesAttr = '(max-width: 767px) 92vw, (max-width: 1100px) 48vw, 40vw';

  return `<article class="product product--${index + 1}" data-product data-product-id="${product.id}" data-buy-base="${product.buyUrl}" aria-labelledby="produto-${product.id}">
    <div class="product__frame" data-reveal-img>
      <div class="product__slides">
        ${product.colors
          .map(
            (color, i) => `<div class="product__slide ${i === 0 ? 'is-active' : ''}" data-color-slide="${color.id}"${i === 0 ? '' : ' aria-hidden="true"'}>
              ${picture(color.image, { alt: color.alt, sizes: sizesAttr })}
            </div>`,
          )
          .join('')}
      </div>
      <span class="product__index" aria-hidden="true">${product.index}</span>
      <span class="product__count">${product.colors.length} ${product.colors.length > 1 ? 'cores' : 'cor'}</span>
    </div>
    <div class="product__body">
      <div class="product__head">
        <div>
          <p class="product__category">${esc(product.category)}</p>
          <h3 class="product__name" id="produto-${product.id}">${esc(product.name)}</h3>
        </div>
        <p class="product__price" aria-label="Preço: placeholder">${esc(product.price)}</p>
      </div>
      <p class="product__tagline">${esc(product.tagline)}</p>
      <p class="product__desc">${esc(product.description)}</p>
      <div class="product__options">
        <div class="option">
          <span class="option__label" id="cor-${product.id}">Cor — <strong data-color-label aria-live="polite">${esc(firstColor.name)}</strong></span>
          <div class="swatches" role="group" aria-labelledby="cor-${product.id}">
            ${product.colors
              .map(
                (color, i) => `<button class="swatch" type="button" data-color-btn="${color.id}" aria-pressed="${i === 0}" aria-label="Cor ${esc(color.name)}" style="--swatch:${color.hex}"><span></span></button>`,
              )
              .join('')}
          </div>
        </div>
        <div class="option">
          <span class="option__label" id="tam-${product.id}">Tamanho — <strong data-size-label aria-live="polite">${esc(firstSize)}</strong></span>
          <div class="chips" role="group" aria-labelledby="tam-${product.id}">
            ${product.sizes
              .map(
                (size, i) => `<button class="chip" type="button" data-size-btn="${esc(size)}" aria-pressed="${i === 0}">${esc(size)}</button>`,
              )
              .join('')}
          </div>
        </div>
      </div>
      <dl class="product__specs">
        <div><dt>Composição</dt><dd>${esc(product.composition)}</dd></div>
        <div><dt>Cuidados</dt><dd>${esc(product.care)}</dd></div>
      </dl>
      <a class="btn btn--dark product__buy" href="${product.buyUrl}?cor=${firstColor.id}&tamanho=${encodeURIComponent(firstSize)}" data-buy-link target="_blank" rel="noopener noreferrer">
        <span>Comprar</span> ${icon.arrowUpRight}
      </a>
    </div>
  </article>`;
}

function renderCollection() {
  const { collection } = site;
  return `<section class="collection section" id="colecao" aria-labelledby="colecao-title">
    <div class="container">
      <header class="section-head collection__head">
        <div>
          <p class="eyebrow" data-reveal><span class="eyebrow__num">01</span> ${esc(collection.eyebrow.replace(/^01 — /, ''))}</p>
          <h2 class="section-title display" id="colecao-title" data-reveal>${collection.title}</h2>
        </div>
        <div class="section-head__side" data-reveal>
          <p>${esc(collection.description)}</p>
        </div>
      </header>
      <div class="collection__grid">
        ${collection.products.map(renderProduct).join('')}
      </div>
      <p class="fineprint collection__note" data-reveal>${esc(collection.note)}</p>
    </div>
  </section>`;
}

function renderStitch() {
  const { stitch } = site;
  const first = stitch.colors[0];
  return `<section class="stitch" id="ponto" aria-labelledby="ponto-title" data-stitch>
    <div class="stitch__stage" data-stitch-stage>
      <div class="stitch__media" data-stitch-media>
        <div class="stitch__zoom" data-stitch-zoom>
          <div class="stitch__slides">
            ${stitch.colors
              .map(
                (color, i) => `<div class="stitch__slide ${i === 0 ? 'is-active' : ''}" data-stitch-slide="${color.id}"${i === 0 ? '' : ' aria-hidden="true"'}>
                  ${picture(color.image, { alt: color.alt, sizes: '(max-width: 767px) 100vw, 100vw' })}
                </div>`,
              )
              .join('')}
          </div>
        </div>
        <div class="stitch__scrim" aria-hidden="true"></div>
        <div class="stitch__zoom-tag" aria-hidden="true"><span data-zoom-readout>×1.0</span> — aproximação</div>
      </div>
      <div class="stitch__overlay container">
        <div class="stitch__intro">
          <p class="eyebrow eyebrow--light" data-reveal><span class="eyebrow__num">02</span> ${esc(stitch.eyebrow.replace(/^02 — /, ''))}</p>
          <h2 class="display stitch__title" id="ponto-title" data-reveal>${stitch.titleLines.map((line) => `<span>${line}</span>`).join('')}</h2>
          <p class="stitch__lead" data-reveal>${esc(stitch.intro)}</p>
        </div>
        <div class="stitch__steps">
          ${stitch.steps
            .map(
              (step, i) => `<article class="stitch__step ${i === 0 ? 'is-active' : ''}" data-stitch-step="${i}">
                <p class="stitch__step-label">${esc(step.index)} — ${esc(step.label)}</p>
                <h3>${esc(step.title)}</h3>
                <p>${esc(step.text)}</p>
              </article>`,
            )
            .join('')}
        </div>
        <p class="stitch__cue" data-stitch-cue aria-hidden="true"><span></span>Role para chegar mais perto</p>
      </div>
    </div>
    <div class="stitch__color" data-stitch-color>
      <div class="container stitch__color-inner">
        <div class="stitch__color-copy">
          <p class="eyebrow eyebrow--light">O mesmo ponto, outros tons</p>
          <h3 class="display">Escolha a cor do <em>fio</em>.</h3>
          <p data-stitch-note aria-live="polite">${esc(first.note)}</p>
        </div>
        <div class="stitch__swatches" role="group" aria-label="Cor do fio no detalhe">
          ${stitch.colors
            .map(
              (color, i) => `<button class="swatch swatch--lg" type="button" data-stitch-color-btn="${color.id}" aria-pressed="${i === 0}" aria-label="Fio ${esc(color.name)}" style="--swatch:${color.hex}"><span></span></button>`,
            )
            .join('')}
        </div>
        <p class="stitch__caption">${esc(stitch.caption)}</p>
      </div>
    </div>
  </section>`;
}

function renderProcess() {
  const { process } = site;
  const sizesAttr = '(max-width: 767px) 92vw, (max-width: 1023px) 60vw, 38vw';
  return `<section class="process section" id="processo" aria-labelledby="processo-title">
    <div class="container">
      <header class="section-head process__head">
        <div>
          <p class="eyebrow" data-reveal><span class="eyebrow__num">03</span> ${esc(process.eyebrow.replace(/^03 — /, ''))}</p>
          <h2 class="section-title display" id="processo-title" data-reveal>${process.title}</h2>
        </div>
        <div class="section-head__side" data-reveal>
          <p>${esc(process.description)}</p>
          <a class="text-link" href="${process.cta.href}">${esc(process.cta.label)} ${icon.arrowDown}</a>
        </div>
      </header>

      <div class="process__layout">
        <div class="process__steps" data-process-steps>
          <svg class="process__rail" viewBox="0 0 20 1000" preserveAspectRatio="none" aria-hidden="true" focusable="false">
            <line x1="10" y1="0" x2="10" y2="1000" class="process__rail-bg" />
            <line x1="10" y1="0" x2="10" y2="1000" class="process__rail-line" pathLength="1" data-process-line />
          </svg>
          ${process.steps
            .map(
              (step, i) => `<article class="process__step ${i === 0 ? 'is-active' : ''}" data-process-step="${i}">
                <div class="process__step-copy">
                  <p class="process__step-index"><span>${esc(step.index)}</span>${esc(step.label)}</p>
                  <h3 class="display">${esc(step.title)}</h3>
                  <p>${esc(step.text)}</p>
                  <p class="process__note">${esc(step.note)}</p>
                </div>
                <div class="process__step-media" data-reveal-img>
                  ${picture(step.image, { alt: step.alt, sizes: '92vw' })}
                </div>
              </article>`,
            )
            .join('')}
        </div>

        <aside class="process__sticky" aria-hidden="true">
          <div class="process__sticky-inner">
            <div class="process__stage" data-reveal-img>
              ${process.steps
                .map(
                  (step, i) => `<div class="process__slide ${i === 0 ? 'is-active' : ''}" data-process-slide="${i}">
                    ${picture(step.image, { alt: '', sizes: sizesAttr })}
                  </div>`,
                )
                .join('')}
              <span class="process__stage-tag"><span data-process-count>01</span> / 0${process.steps.length}</span>
            </div>
            <div class="process__stage-foot">
              <span data-process-label>${esc(process.steps[0].label)}</span>
              <span>${esc(site.brand.wordmark)} — caderno de ateliê</span>
            </div>
          </div>
        </aside>
      </div>
    </div>
  </section>`;
}

function renderLookbook() {
  const { lookbook } = site;
  const sizesAttr = '(max-width: 767px) 92vw, (max-width: 1100px) 46vw, 34vw';
  return `<section class="lookbook section" id="lookbook" aria-labelledby="lookbook-title">
    <div class="container">
      <header class="section-head lookbook__head">
        <div>
          <p class="eyebrow" data-reveal><span class="eyebrow__num">04</span> ${esc(lookbook.eyebrow.replace(/^04 — /, ''))}</p>
          <h2 class="section-title display" id="lookbook-title" data-reveal>${esc(lookbook.title)}</h2>
        </div>
        <div class="section-head__side" data-reveal>
          <p>${esc(lookbook.subtitle)}</p>
        </div>
      </header>
      <div class="lookbook__grid">
        ${lookbook.items
          .map(
            (item, i) => `<figure class="look look--${item.size} look--${i + 1}" data-reveal-img>
              <div class="look__frame">
                <div class="look__media" data-parallax data-speed="${item.speed}">
                  ${picture(item.image, { alt: item.alt, sizes: sizesAttr })}
                </div>
              </div>
              <figcaption class="look__caption">
                <span class="look__num">${esc(item.index)}</span>
                <span class="look__copy"><strong>${esc(item.caption)}</strong><small>${esc(item.meta)}</small></span>
              </figcaption>
            </figure>`,
          )
          .join('')}
      </div>
    </div>
  </section>`;
}

function renderAbout() {
  const { about } = site;
  return `<section class="about section" id="sobre" aria-labelledby="sobre-title">
    <div class="container about__grid">
      <figure class="about__figure" data-reveal-img>
        <div class="about__frame">
          ${picture(about.image, { alt: about.imageAlt, sizes: '(max-width: 767px) 92vw, (max-width: 1100px) 46vw, 38vw' })}
        </div>
        <figcaption>
          <span>Caderno de ateliê</span>
          <span>${esc(site.contact.city)}</span>
        </figcaption>
      </figure>
      <div class="about__body">
        <p class="eyebrow" data-reveal><span class="eyebrow__num">05</span> ${esc(about.eyebrow.replace(/^05 — /, ''))}</p>
        <h2 class="section-title display" id="sobre-title" data-reveal>${about.title}</h2>
        <p class="about__history" data-reveal>${esc(about.history)}</p>
        ${about.paragraphs.map((p) => `<p class="about__text" data-reveal>${esc(p)}</p>`).join('')}
        <ul class="about__values">
          ${about.values
            .map(
              (value, i) => `<li data-reveal><span class="about__value-index">0${i + 1}</span><h3>${esc(value.title)}</h3><p>${esc(value.text)}</p></li>`,
            )
            .join('')}
        </ul>
        <a class="text-link" href="#contato" data-reveal>Falar com a Nove Fios ${icon.arrowRight}</a>
      </div>
    </div>
  </section>`;
}

function renderFaq() {
  const { faq } = site;
  return `<section class="faq section" id="perguntas" aria-labelledby="faq-title">
    <div class="container faq__grid">
      <div class="faq__head">
        <p class="eyebrow" data-reveal><span class="eyebrow__num">06</span> ${esc(faq.eyebrow.replace(/^06 — /, ''))}</p>
        <h2 class="section-title display" id="faq-title" data-reveal>${faq.title}</h2>
        <p class="faq__intro" data-reveal>Respostas objetivas, sem letra miúda. Onde falta informação real da marca, o texto mostra o placeholder.</p>
      </div>
      <div class="faq__list" data-faq>
        ${faq.items
          .map(
            (item, i) => `<div class="faq__item" data-faq-item>
              <h3 class="faq__question">
                <button class="faq__trigger" type="button" id="faq-trigger-${i}" aria-expanded="false" aria-controls="faq-panel-${i}" data-faq-trigger>
                  <span class="faq__number" aria-hidden="true">0${i + 1}</span>
                  <span class="faq__question-text">${esc(item.question)}</span>
                  <span class="faq__icon" aria-hidden="true"><span></span><span></span></span>
                </button>
              </h3>
              <div class="faq__panel" id="faq-panel-${i}" role="region" aria-labelledby="faq-trigger-${i}" data-faq-panel hidden>
                <div class="faq__panel-inner"><p>${esc(item.answer)}</p></div>
              </div>
            </div>`,
          )
          .join('')}
      </div>
    </div>
  </section>`;
}

function renderContact() {
  const { contactSection, contact } = site;
  return `<section class="contact section" id="contato" aria-labelledby="contato-title">
    <div class="container contact__grid">
      <div class="contact__copy">
        <p class="eyebrow eyebrow--light" data-reveal><span class="eyebrow__num">07</span> ${esc(contactSection.eyebrow.replace(/^07 — /, ''))}</p>
        <h2 class="section-title display" id="contato-title" data-reveal>${contactSection.title}</h2>
        <p class="contact__lead" data-reveal>${esc(contactSection.text)}</p>
        <ul class="contact__channels" data-reveal>
          <li><span>E-mail</span><a href="mailto:${esc(contact.email)}">${esc(contact.email)} ${icon.arrowUpRight}</a></li>
          <li><span>WhatsApp</span><a href="${esc(contact.whatsappUrl)}" target="_blank" rel="noopener noreferrer">${esc(contact.whatsappLabel)} ${icon.arrowUpRight}</a></li>
          <li><span>Instagram</span><a href="${esc(contact.instagramUrl)}" target="_blank" rel="noopener noreferrer">${esc(contact.instagramLabel)} ${icon.arrowUpRight}</a></li>
          <li><span>Ateliê</span><p>${esc(contact.city)}</p></li>
        </ul>
      </div>
      <div class="contact__form-wrap" data-reveal>
        <form class="contact-form" data-contact-form novalidate>
          <h3 class="display contact-form__title">${esc(contactSection.formTitle)}</h3>
          <div class="field">
            <label for="nome">Nome</label>
            <input id="nome" name="nome" type="text" autocomplete="name" placeholder="Como podemos chamar você?" required minlength="2" />
          </div>
          <div class="field">
            <label for="email">E-mail</label>
            <input id="email" name="email" type="email" autocomplete="email" inputmode="email" placeholder="voce@exemplo.com" required />
          </div>
          <div class="field">
            <label for="assunto">Assunto</label>
            <div class="select-wrap">
              <select id="assunto" name="assunto" required>
                ${contactSection.subjects.map((subject) => `<option value="${esc(subject)}">${esc(subject)}</option>`).join('')}
              </select>
            </div>
          </div>
          <div class="field">
            <label for="mensagem">Mensagem</label>
            <textarea id="mensagem" name="mensagem" rows="4" placeholder="Conte um pouco sobre o que procura." required minlength="10"></textarea>
          </div>
          <button class="btn btn--light contact-form__submit" type="submit"><span>${esc(contactSection.submitLabel)}</span> ${icon.arrowUpRight}</button>
          <p class="contact-form__status" data-form-status role="status" aria-live="polite"></p>
          <p class="contact-form__note">${esc(contact.formNote)}</p>
        </form>
      </div>
    </div>
  </section>`;
}

function renderFooter() {
  const { footer, contact } = site;
  return `<footer class="site-footer">
    <div class="container">
      <div class="site-footer__top">
        <div class="site-footer__brand">
          ${brand('brand--light')}
          <p>${esc(site.brand.tagline)}. Tricô para ser sentido antes de ser visto.</p>
        </div>
        <nav class="site-footer__nav" aria-label="Navegação do rodapé">
          <p class="eyebrow eyebrow--light">Navegar</p>
          <ul>
            ${site.nav.map((item) => `<li><a href="${item.href}">${esc(item.label)}</a></li>`).join('')}
          </ul>
        </nav>
        <div class="site-footer__contact">
          <p class="eyebrow eyebrow--light">Contato</p>
          <a href="mailto:${esc(contact.email)}">${esc(contact.email)}</a>
          <p>${esc(contact.city)}</p>
          <p>${esc(contact.whatsappLabel)}</p>
          <p>${esc(contact.instagramLabel)}</p>
        </div>
      </div>
      <div class="site-footer__giant" aria-hidden="true"><svg viewBox="0 0 1000 210" preserveAspectRatio="xMidYMid meet" focusable="false"><text x="500" y="178" text-anchor="middle">${esc(site.brand.wordmark)}</text></svg></div>
      <div class="site-footer__bottom">
        <p>© ${new Date().getFullYear()} ${esc(site.brand.name)}. ${esc(footer.note)}</p>
        <ul class="site-footer__legal">
          ${footer.legal.map((item) => `<li>${esc(item)}</li>`).join('')}
        </ul>
        <a class="site-footer__top-link" href="#inicio">Voltar ao topo <span aria-hidden="true">↑</span></a>
      </div>
    </div>
  </footer>`;
}

export function renderApp() {
  return {
    header: renderHeader(),
    main: `<main id="conteudo" tabindex="-1">
      ${renderHero()}
      ${renderMarquee()}
      ${renderManifesto()}
      ${renderCollection()}
      ${renderStitch()}
      ${renderProcess()}
      ${renderLookbook()}
      ${renderAbout()}
      ${renderFaq()}
      ${renderContact()}
    </main>`,
    footer: renderFooter(),
  };
}

export function renderThreadLayer() {
  return `<div class="thread-layer" aria-hidden="true">
    <svg class="thread-layer__svg" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" focusable="false">
      <path class="thread-layer__path" data-thread-path pathLength="1" d="M1322 -40 C 1190 110, 1438 238, 1304 392 S 1152 612, 1318 752 S 1404 882, 1248 1040" />
      <circle class="thread-layer__dot" data-thread-dot r="4" cx="0" cy="0" />
    </svg>
  </div>`;
}
