import sharp from 'sharp';
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = fileURLToPath(new URL('../', import.meta.url));
// Keep the existing cleaned logo geometry; recolor its luminance mask like the site logo.
const master = await readFile(path.join(root, 'assets/brand/favicon-master.png'));
const svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="180" height="180" viewBox="0 0 180 180"><defs><mask id="logo" maskUnits="userSpaceOnUse" x="0" y="0" width="180" height="180" style="mask-type:luminance"><image width="180" height="180" xlink:href="data:image/png;base64,${master.toString('base64')}"/></mask></defs><rect width="180" height="180" fill="#faf9f6"/><rect width="180" height="180" fill="#000" mask="url(#logo)"/></svg>`;
const source = Buffer.from(svg);
await writeFile(path.join(root, 'public/favicon.svg'), svg + '\n');
await sharp(source).resize(96, 96).png().toFile(path.join(root, 'public/favicon-96.png'));
await sharp(source).png().toFile(path.join(root, 'public/apple-touch-icon.png'));

const sizes = [16, 32, 48];
const icons = await Promise.all(sizes.map(size => sharp(source).resize(size, size).png().toBuffer()));
const directory = Buffer.alloc(6 + sizes.length * 16);
directory.writeUInt16LE(1, 2);
directory.writeUInt16LE(sizes.length, 4);
let offset = directory.length;
icons.forEach((icon, index) => {
  const entry = 6 + index * 16;
  directory[entry] = sizes[index];
  directory[entry + 1] = sizes[index];
  directory.writeUInt16LE(1, entry + 4);
  directory.writeUInt16LE(32, entry + 6);
  directory.writeUInt32LE(icon.length, entry + 8);
  directory.writeUInt32LE(offset, entry + 12);
  offset += icon.length;
});
await writeFile(path.join(root, 'public/favicon.ico'), Buffer.concat([directory, ...icons]));
process.stdout.write('Prepared black logo icons on the shared off-white background\n');
