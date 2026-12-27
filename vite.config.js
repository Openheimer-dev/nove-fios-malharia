import { rmSync } from 'node:fs';
import { defineConfig } from 'vite';
import { renderApp, renderThreadLayer } from './src/js/template.js';

/**
 * Os masters em public/images/raw/ (usados só para gerar as variantes
 * otimizadas) são ignorados pelo git e não devem ir para o deploy.
 */
function noveFiosNoRaw() {
  return {
    name: 'nove-fios-no-raw',
    apply: 'build',
    closeBundle() {
      rmSync(new URL('./dist/images/raw', import.meta.url), { recursive: true, force: true });
    },
  };
}

/**
 * Pré-renderiza o HTML de todas as seções no build (e no dev), para que o
 * conteúdo exista antes do JavaScript: sem JS, o site ainda é legível.
 */
function noveFiosPrerender() {
  return {
    name: 'nove-fios-prerender',
    transformIndexHtml(html) {
      const app = renderApp();
      return html
        .replace('<!--app-header-->', app.header)
        .replace('<!--app-main-->', app.main)
        .replace('<!--app-footer-->', app.footer)
        .replace('<!--thread-layer-->', renderThreadLayer());
    },
  };
}

export default defineConfig({
  plugins: [noveFiosPrerender(), noveFiosNoRaw()],
  server: {
    host: '127.0.0.1',
    port: 4173,
  },
  preview: {
    host: '127.0.0.1',
    port: 4173,
  },
  build: {
    target: 'es2020',
    cssCodeSplit: false,
    assetsInlineLimit: 0,
  },
});
