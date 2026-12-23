import { readdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import sharp from 'sharp';
import { editorialFile, editorialWidths } from '../src/lib/editorial-images.mjs';

// SSR pages cannot use Astro's prerender-time Picture transformations. Generate
// the responsive files alongside the fingerprinted originals before packaging.
export default {
  name: 'swastik-editorial-images',
  hooks: {
    async 'astro:build:done'({ dir, logger }) {
      const folder = fileURLToPath(new URL('_astro/', dir));
      const photos = (await readdir(folder)).filter(name => name.endsWith('.png'));
      if (!photos.length) throw new Error("Missing editorial assets in " + folder);
      for (const name of photos) {
        const src = join(folder, name);
        const { width } = await sharp(src).metadata();
        for (const size of editorialWidths(width)) {
          const resized = sharp(src).resize(size);
          await Promise.all([
            resized.clone().avif({ quality: 60, effort: 3 }).toFile(editorialFile(src, size, 'avif')),
            resized.webp({ quality: 82 }).toFile(editorialFile(src, size, 'webp')),
          ]);
        }
      }
      logger.info(`Prepared ${photos.length} responsive photographs`);
    },
  },
};
