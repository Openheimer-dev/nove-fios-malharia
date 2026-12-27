import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const root = process.cwd();
const rawDir = path.join(root, 'public/images/raw');
const outDir = path.join(root, 'public/images');
const generatedDir = path.join(root, 'src/generated');

const WIDTHS = [480, 960, 1600];
const images = [
  'hero',
  'serra-aveia',
  'serra-areia',
  'serra-mel',
  'orvalho-marfim',
  'orvalho-aveia',
  'bruma-areia',
  'bruma-carvao',
  'manta-argila',
  'manta-aveia',
  'manta-musgo',
  'ponto-aveia',
  'ponto-musgo',
  'ponto-argila',
  'fio-novelo',
  'fio-detalhe',
  'look-1',
  'look-2',
  'look-3',
  'look-4',
  'sobre-retrato',
];

const manifest = {};

await mkdir(outDir, { recursive: true });
await mkdir(generatedDir, { recursive: true });

for (const name of images) {
  const input = path.join(rawDir, `${name}.jpg`);
  const meta = await sharp(input).metadata();
  const base = sharp(input).rotate().flatten({ background: '#e9e2d5' });

  for (const width of WIDTHS) {
    const resized = base.clone().resize({ width, withoutEnlargement: true });
    await resized.clone().avif({ quality: 52, effort: 5 }).toFile(path.join(outDir, `${name}-${width}.avif`));
    await resized.clone().webp({ quality: 78, effort: 5 }).toFile(path.join(outDir, `${name}-${width}.webp`));
  }

  // Fallback JPEG para leitores antigos / compartilhamento.
  await base.clone().resize({ width: 960, withoutEnlargement: true }).jpeg({ quality: 82, mozjpeg: true }).toFile(path.join(outDir, `${name}-960.jpg`));

  // Placeholder minúsculo (LQIP) e cor dominante.
  const tiny = await base.clone().resize({ width: 24 }).webp({ quality: 35 }).toBuffer();
  const stats = await base.clone().resize({ width: 64 }).stats();
  const [r, g, b] = stats.channels.slice(0, 3).map((c) => Math.round(c.mean));
  manifest[name] = {
    width: meta.width,
    height: meta.height,
    lqip: `data:image/webp;base64,${tiny.toString('base64')}`,
    color: `rgb(${r} ${g} ${b})`,
  };
  console.log(`✓ ${name} (${meta.width}×${meta.height})`);
}

// Imagem de compartilhamento (não é usada como fallback visual do site).
await sharp(path.join(rawDir, 'hero.jpg'))
  .rotate()
  .resize(1200, 630, { fit: 'cover', position: 'attention' })
  .jpeg({ quality: 82, mozjpeg: true })
  .toFile(path.join(outDir, 'og-nove-fios.jpg'));

await writeFile(path.join(generatedDir, 'images.json'), JSON.stringify(manifest, null, 2));

// Checagem simples: todos os arquivos esperados existem?
const files = await readdir(outDir);
const missing = [];
for (const name of images) {
  for (const width of WIDTHS) {
    for (const ext of ['avif', 'webp']) {
      if (!files.includes(`${name}-${width}.${ext}`)) missing.push(`${name}-${width}.${ext}`);
    }
  }
}
if (missing.length) {
  throw new Error(`Arquivos ausentes: ${missing.join(', ')}`);
}

console.log(`OK — ${images.length} imagens, ${WIDTHS.length} larguras, AVIF + WebP + LQIP.`);
