import sharp from 'sharp';
import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = fileURLToPath(new URL('../', import.meta.url));
const output = path.join(root, 'public/images');
await mkdir(output, { recursive: true });
const scenes = { hero: { desktop: [], mobile: [], mobileLandscape: [] }, courtyard: { desktop: [], mobile: [] } };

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
    const avifQuality = scene === 'hero' ? 89 : 82;
    const [result] = await Promise.all([
      resized.clone().avif({ quality: avifQuality, effort: 5 }).toFile(path.join(output, `${name}-${width}.avif`)),
      resized.clone().webp({ quality: 94 }).toFile(path.join(output, `${name}-${width}.webp`)),
    ]);
    scenes[scene][format].push({ width: result.width, height: result.height, avif: `/images/${name}-${width}.avif`, webp: `/images/${name}-${width}.webp` });
  }
  if (scene === 'hero' && format === 'mobile') {
    // Match the 1.6:1 mobile hero frame and the existing 93% vertical focal point.
    const height = Math.min(metadata.height, Math.round(metadata.width / 1.6));
    const crop = { left: 0, top: Math.round((metadata.height - height) * .93), width: metadata.width, height };
    const cropWidths = [480, 800].filter((width) => width < metadata.width).concat(metadata.width);
    for (const width of cropWidths) {
      const resized = sharp(source).extract(crop).resize({ width, withoutEnlargement: true });
      const filename = `hero-mobile-landscape-${width}`;
      const [result] = await Promise.all([
        resized.clone().avif({ quality: 84, effort: 5 }).toFile(path.join(output, `${filename}.avif`)),
        resized.webp({ quality: 90 }).toFile(path.join(output, `${filename}.webp`)),
      ]);
      scenes.hero.mobileLandscape.push({ width: result.width, height: result.height, avif: `/images/${filename}.avif`, webp: `/images/${filename}.webp` });
    }
  }
  process.stdout.write(`Prepared independent ${scene} ${format} image\n`);
}

await writeFile(path.join(root, 'src/data/opening-scenes.json'), JSON.stringify(scenes, null, 2) + '\n');
