import sharp from 'sharp';
import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = fileURLToPath(new URL('../', import.meta.url));
const output = path.join(root, 'public/images');
await mkdir(output, { recursive: true });
for (const { sourceName, prefix, manifest } of [
  { sourceName: 'transition-refined', prefix: 'transition-refined', manifest: 'transition-image' },
  { sourceName: 'transition-footer', prefix: 'transition-footer', manifest: 'footer-transition-image' },
  { sourceName: 'stone', prefix: 'transition-stone', manifest: 'stone-image' },
]) {
const source = path.join(root, 'assets/foreground', `${sourceName}.png`);
const metadata = await sharp(source).metadata();
if (!metadata.hasAlpha) throw new Error('The foreground bridge needs a transparent source.');
const widths = [...new Set([Math.min(960, metadata.width), metadata.width])];
const variants = [];
for (const width of widths) {
  const filename = `${prefix}-${width}.webp`;
  const result = await sharp(source)
    .resize({ width, withoutEnlargement: true })
    .webp({ quality: 94, alphaQuality: 100, effort: 5 })
    .toFile(path.join(output, filename));
  variants.push({ width: result.width, height: result.height, src: `/images/${filename}` });
}
await writeFile(path.join(root, 'src/data', `${manifest}.json`), JSON.stringify(variants, null, 2) + '\n');
process.stdout.write(`Prepared ${sourceName} foreground layer\n`);
}
