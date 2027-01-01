// Renders public/icon.svg (the mark of the navigation) as PNG and ICO. Run: node scripts/favicon.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import sharp from 'sharp';
const svg = readFileSync('public/icon.svg'), png = size => sharp(svg, { density: 72 * size / 64 * 4 }).resize(size, size).png().toBuffer();
for (const [name, size] of [['icon-96', 96], ['icon-192', 192], ['apple-touch-icon', 180]]) writeFileSync(`public/${name}.png`, await png(size));
const sizes = [16, 32, 48], images = await Promise.all(sizes.map(png)), head = Buffer.alloc(6 + 16 * sizes.length);
head.writeUInt16LE(1, 2); head.writeUInt16LE(sizes.length, 4);
let offset = head.length;
sizes.forEach((size, i) => { const at = 6 + 16 * i; head[at] = head[at + 1] = size; head.writeUInt16LE(1, at + 4); head.writeUInt16LE(32, at + 6); head.writeUInt32LE(images[i].length, at + 8); head.writeUInt32LE(offset, at + 12); offset += images[i].length; });
writeFileSync('public/favicon.ico', Buffer.concat([head, ...images]));
