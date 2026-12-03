import sharp from 'sharp';
import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = fileURLToPath(new URL('../', import.meta.url));
const output = path.join(root, 'public/images');
await mkdir(output, { recursive: true });
const scenes = { hero: { desktop: [], mobile: [] }, courtyard: { desktop: [], mobile: [] } };

for (const [scene, format, name] of [
  ['hero', 'desktop', 'hero-wide'],
  ['courtyard', 'desktop', 'courtyard-wide'],
  ['hero', 'mobile', 'hero-mobile'],
  ['courtyard', 'mobile', 'courtyard-mobile'],
]) {
  const source = path.join(root, 'assets/site-images', `${name}.png`);
  const metadata = await sharp(source).metadata();
  const widths = [...new Set([Math.min(format === 'mobile' ? 640 : 960, metadata.width), metadata.width])];
  for (const width of widths) {
    const resized = sharp(source).resize({ width, withoutEnlargement: true });
    const [result] = await Promise.all([
      resized.clone().avif({ quality: 82, effort: 5 }).toFile(path.join(output, `${name}-${width}.avif`)),
      resized.clone().webp({ quality: 94 }).toFile(path.join(output, `${name}-${width}.webp`)),
    ]);
    scenes[scene][format].push({ width: result.width, height: result.height, avif: `/images/${name}-${width}.avif`, webp: `/images/${name}-${width}.webp` });
  }
  process.stdout.write(`Prepared independent ${scene} ${format} image\n`);
}

await writeFile(path.join(root, 'src/data/opening-scenes.json'), JSON.stringify(scenes, null, 2) + '\n');
