import sharp from 'sharp';
import { mkdir, writeFile, copyFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = fileURLToPath(new URL('../', import.meta.url));
const output = path.join(root, 'public/images');
const selected = new Set(process.argv.slice(2));
await mkdir(output, { recursive: true });
await mkdir(path.join(root, 'public/brand'), { recursive: true });

const photographs = ['services', 'process', 'projects', 'contact'];
const revisedSources = { process: 'process-v2', contact: 'contact-v2' };
const sceneImages = {};
for (const name of photographs) {
  const sourceName = revisedSources[name] ?? name;
  const source = path.join(root, 'assets/site-images', `${sourceName}.png`);
  const metadata = await sharp(source).metadata();
  const widths = [640, 960, 1280].filter((width) => width < metadata.width).concat(metadata.width);
  sceneImages[name] = widths.map((width) => ({ width, height: Math.round(width * metadata.height / metadata.width), avif: `/images/${sourceName}-${width}.avif`, webp: `/images/${sourceName}-${width}.webp` }));
  if (selected.size && !selected.has(name)) continue;
  for (const width of widths) {
    const base = sharp(source).resize({ width, withoutEnlargement: true });
    await Promise.all([
      base.clone().avif({ quality: width === 960 || width === metadata.width ? 82 : 78, effort: 5 }).toFile(path.join(output, `${sourceName}-${width}.avif`)),
      base.clone().webp({ quality: width === 960 || width === metadata.width ? 94 : 89 }).toFile(path.join(output, `${sourceName}-${width}.webp`)),
    ]);
  }
  process.stdout.write(`Prepared ${name}\n`);
}
await writeFile(path.join(root, 'src/data/scene-images.json'), JSON.stringify(sceneImages, null, 2) + '\n');

if (!selected.size || selected.has('cards')) {
  const serviceCards = ['fit-outs', 'civil', 'mep', 'joinery'].map((name) => ({
    name: `service-${name}`,
    source: `service-${name}.webp`,
    widths: [320, 480, 720],
  }));
  const projectCards = ['pool', 'garden', 'stair-hall', 'pavilion'].map((name) => ({
    name: `courtyard-${name}`,
    source: `courtyard-${name}-1440.webp`,
    widths: [320, 640, 960, 1440],
  }));
  for (const { name, source, widths } of [...serviceCards, ...projectCards]) {
    // These cards use the highest-resolution WebP masters available in the project.
    for (const width of widths) {
      await sharp(path.join(output, source)).resize({ width, withoutEnlargement: true })
        .avif({ quality: 76, effort: 5 }).toFile(path.join(output, `${name}-${width}.avif`));
    }
  }
}

// The wordmark remains an image asset; SVG provides a clean transparent luminance mask.
if (!selected.size || selected.has('brand')) {
const { data, info } = await sharp(path.join(root, 'assets/brand/wordmark-mask.png'))
  .trim({ background: '#000000', threshold: 25 })
  .resize({ width: 960 })
  .greyscale()
  .png()
  .toBuffer({ resolveWithObject: true });
const svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${info.width}" height="${info.height}" viewBox="0 0 ${info.width} ${info.height}"><defs><filter id="clean-ink" color-interpolation-filters="sRGB"><feComponentTransfer><feFuncR type="linear" slope="1.2" intercept="-0.1"/><feFuncG type="linear" slope="1.2" intercept="-0.1"/><feFuncB type="linear" slope="1.2" intercept="-0.1"/></feComponentTransfer></filter><mask id="wordmark" maskUnits="userSpaceOnUse" x="0" y="0" width="${info.width}" height="${info.height}" style="mask-type:luminance"><image width="${info.width}" height="${info.height}" filter="url(#clean-ink)" xlink:href="data:image/png;base64,${data.toString('base64')}"/></mask></defs><rect width="${info.width}" height="${info.height}" fill="#f4e9d5" mask="url(#wordmark)"/></svg>`;
await writeFile(path.join(root, 'assets/brand/swastik-wordmark.svg'), svg);
await copyFile(path.join(root, 'assets/brand/swastik-wordmark.svg'), path.join(root, 'public/brand/swastik-wordmark.svg'));
await sharp(Buffer.from(svg)).png().toFile(path.join(root, 'public/brand/swastik-wordmark.png'));
process.stdout.write(`Prepared transparent wordmark (${info.width}×${info.height})\n`);
}

if (!selected.size || selected.has('opening')) await import('./prepare-opening-scenes.mjs');
if (!selected.size || selected.has('transition')) await import('./prepare-transition.mjs');
if (!selected.size || selected.has('brand') || selected.has('favicons')) await import('./prepare-favicons.mjs');
