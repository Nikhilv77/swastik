import sharp from 'sharp';
import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = fileURLToPath(new URL('../', import.meta.url));
const artifactDir = 'C:/Users/adityaraj singh/.gemini/antigravity/brain/034882a2-2171-4500-bafb-b374005a6342';

const brandDir = path.join(root, 'assets/brand');
const redesignAssetsDir = path.join(root, 'assets/redesign');
const publicBrandDir = path.join(root, 'public/brand');
const publicImagesDir = path.join(root, 'public/images/redesign');

await Promise.all([
  mkdir(brandDir, { recursive: true }),
  mkdir(redesignAssetsDir, { recursive: true }),
  mkdir(publicBrandDir, { recursive: true }),
  mkdir(publicImagesDir, { recursive: true }),
]);

// 1. Copy / convert Nano Banana 3 logo masters into assets/brand
await sharp(path.join(artifactDir, 'swastik_logo_recreated_1797426962713.jpg'))
  .png()
  .toFile(path.join(brandDir, 'swastik-logo-recreated.png'));

await sharp(path.join(artifactDir, 'swastik_symbol_dark_1797427002527.jpg'))
  .png()
  .toFile(path.join(brandDir, 'swastik-symbol-dark.png'));

// 2. Flood-fill alpha extraction for the 3D ribbon S symbol so interior bronze shadows stay 100% solid
const { data: rawData, info } = await sharp(path.join(brandDir, 'swastik-symbol-dark.png'))
  .ensureAlpha()
  .raw()
  .toBuffer({ resolveWithObject: true });

const { width, height } = info;
const total = width * height;
const isBg = new Uint8Array(total);
const queue = new Int32Array(total);
let head = 0;
let tail = 0;

const pushIfDark = (idx) => {
  if (isBg[idx]) return;
  const o = idx * 4;
  const mx = Math.max(rawData[o], rawData[o + 1], rawData[o + 2]);
  if (mx <= 24) {
    isBg[idx] = 1;
    queue[tail++] = idx;
  }
};

for (let x = 0; x < width; x++) {
  pushIfDark(x);
  pushIfDark((height - 1) * width + x);
}
for (let y = 0; y < height; y++) {
  pushIfDark(y * width);
  pushIfDark(y * width + (width - 1));
}

while (head < tail) {
  const idx = queue[head++];
  const x = idx % width;
  const y = (idx - x) / width;
  if (x > 0) pushIfDark(idx - 1);
  if (x < width - 1) pushIfDark(idx + 1);
  if (y > 0) pushIfDark(idx - width);
  if (y < height - 1) pushIfDark(idx + width);
}

for (let i = 0; i < total; i++) {
  if (isBg[i]) rawData[i * 4 + 3] = 0;
}

// Soft anti-aliased de-fringing along the outer perimeter of the ribbon
for (let pass = 0; pass < 2; pass++) {
  const toSoften = [];
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const idx = y * width + x;
      if (rawData[idx * 4 + 3] === 0) continue;
      const touchesTransparent =
        rawData[(idx - 1) * 4 + 3] === 0 ||
        rawData[(idx + 1) * 4 + 3] === 0 ||
        rawData[(idx - width) * 4 + 3] === 0 ||
        rawData[(idx + width) * 4 + 3] === 0;
      if (!touchesTransparent) continue;
      const o = idx * 4;
      const mx = Math.max(rawData[o], rawData[o + 1], rawData[o + 2]);
      if (mx < 96) {
        toSoften.push([o, mx]);
      }
    }
  }
  for (const [o, mx] of toSoften) {
    const t = Math.max(0, Math.min(1, (mx - 14) / (96 - 14)));
    rawData[o + 3] = Math.round(t * 255);
    if (t > 0.08) {
      rawData[o] = Math.min(255, Math.round(rawData[o] / t));
      rawData[o + 1] = Math.min(255, Math.round(rawData[o + 1] / t));
      rawData[o + 2] = Math.min(255, Math.round(rawData[o + 2] / t));
    }
  }
}

const trimmedMark = await sharp(rawData, { raw: { width, height, channels: 4 } })
  .trim({ threshold: 4 })
  .png()
  .toBuffer();

const markMeta = await sharp(trimmedMark).metadata();
await sharp(trimmedMark).resize({ height: 320, withoutEnlargement: true }).png().toFile(path.join(publicBrandDir, 'swastik-mark.png'));
await sharp(trimmedMark).resize({ height: 320, withoutEnlargement: true }).webp({ quality: 94, alphaQuality: 100 }).toFile(path.join(publicBrandDir, 'swastik-mark.webp'));
process.stdout.write(`Prepared transparent ribbon S mark (${markMeta.width}x${markMeta.height})\n`);

// Update favicons to feature the new sculpted S mark cleanly on dark #191b1b
const icon180 = await sharp({
  create: { width: 180, height: 180, channels: 4, background: '#191b1b' },
})
  .composite([
    {
      input: await sharp(trimmedMark).resize({ width: 124, height: 124, fit: 'inside' }).png().toBuffer(),
      gravity: 'center',
    },
  ])
  .png()
  .toBuffer();

await sharp(icon180).resize(96, 96).png().toFile(path.join(root, 'public/favicon-96.png'));
await sharp(icon180).png().toFile(path.join(root, 'public/apple-touch-icon.png'));

const icoSizes = [16, 32, 48];
const icoBuffers = await Promise.all(icoSizes.map((size) => sharp(icon180).resize(size, size).png().toBuffer()));
const directory = Buffer.alloc(6 + icoSizes.length * 16);
directory.writeUInt16LE(1, 2);
directory.writeUInt16LE(icoSizes.length, 4);
let offset = directory.length;
icoBuffers.forEach((icon, index) => {
  const entry = 6 + index * 16;
  directory[entry] = icoSizes[index];
  directory[entry + 1] = icoSizes[index];
  directory.writeUInt16LE(1, entry + 4);
  directory.writeUInt16LE(32, entry + 6);
  directory.writeUInt32LE(icon.length, entry + 8);
  directory.writeUInt32LE(offset, entry + 12);
  offset += icon.length;
});
await writeFile(path.join(root, 'public/favicon.ico'), Buffer.concat([directory, ...icoBuffers]));

// 3. Process and 4K-upscale all architectural scenes
const sceneSources = {
  hero: path.join(redesignAssetsDir, 'hero-source-clean.png'),
  why: path.join(artifactDir, 'why_underhang_1797426981757.jpg'),
  services: path.join(artifactDir, 'services_oculus_v2_1797427007004.jpg'),
  process: path.join(artifactDir, 'process_spiral_stair_4k_1797483732596.jpg'),
  projects: path.join(artifactDir, 'projects_living_main_1797483728879.jpg'),
  projectsAngle2: path.join(artifactDir, 'projects_living_angle2_1797483741733.jpg'),
  closing: path.join(artifactDir, 'closing_glow_arc_4k_1797483745396.jpg'),
};

const manifest = {};
const exportWidths = [960, 1440, 1920, 2560, 3840];

for (const [key, inputPath] of Object.entries(sceneSources)) {
  const masterPath = path.join(redesignAssetsDir, `${key}.png`);
  let pipeline = sharp(inputPath).resize({
    width: 3840,
    height: 2160,
    fit: 'cover',
    kernel: sharp.kernel.lanczos3,
  }).sharpen({ sigma: 0.72, m1: 0.5, m2: 1.4 });

  if (key === 'why') {
    pipeline = pipeline.modulate({ brightness: 0.78, saturation: 0.92 });
  }
  await pipeline.png().toFile(masterPath);

  const meta = await sharp(masterPath).metadata();
  manifest[key] = exportWidths.map((w) => ({
    width: w,
    height: Math.round((w * meta.height) / meta.width),
    avif: `/images/redesign/${key}-${w}.avif`,
    webp: `/images/redesign/${key}-${w}.webp`,
  }));

  for (const w of exportWidths) {
    const resized = sharp(masterPath).resize({ width: w, kernel: sharp.kernel.lanczos3 });
    await Promise.all([
      resized
        .clone()
        .avif({ quality: w >= 1920 ? 86 : 82, effort: 4 })
        .toFile(path.join(publicImagesDir, `${key}-${w}.avif`)),
      resized
        .clone()
        .webp({ quality: w >= 1920 ? 93 : 89 })
        .toFile(path.join(publicImagesDir, `${key}-${w}.webp`)),
    ]);
  }
  process.stdout.write(`Prepared 4K scene ${key} (${meta.width}x${meta.height})\n`);
}

// 4. Export dedicated vertical 1120x2400 mobile hero portrait sets
const mobileHeroInput = path.join(redesignAssetsDir, 'hero-mobile-source.png');
const mobileWidths = [560, 840, 1120];
const mobileMeta = await sharp(mobileHeroInput).metadata();
manifest.heroMobile = mobileWidths.map((w) => ({
  width: w,
  height: Math.round((w * mobileMeta.height) / mobileMeta.width),
  avif: `/images/redesign/hero-mobile-${w}.avif`,
  webp: `/images/redesign/hero-mobile-${w}.webp`,
}));

for (const w of mobileWidths) {
  const resized = sharp(mobileHeroInput)
    .resize({ width: w, kernel: sharp.kernel.lanczos3 })
    .sharpen({ sigma: 0.65, m1: 0.5, m2: 1.3 });
  await Promise.all([
    resized
      .clone()
      .avif({ quality: w >= 840 ? 86 : 82, effort: 4 })
      .toFile(path.join(publicImagesDir, `hero-mobile-${w}.avif`)),
    resized
      .clone()
      .webp({ quality: w >= 840 ? 92 : 88 })
      .toFile(path.join(publicImagesDir, `hero-mobile-${w}.webp`)),
  ]);
}
process.stdout.write(`Prepared mobile portrait hero (${mobileMeta.width}x${mobileMeta.height})\n`);

await writeFile(path.join(root, 'src/data/redesign-images.json'), JSON.stringify(manifest, null, 2) + '\n');
process.stdout.write('Done preparing redesign brand and scene assets.\n');
