// Puts a small version of every visible world, and of the weather, in one picture, so that the whole galaxy can appear at once.
// Run after paint-planets, with the site running: node scripts/bundle-worlds.mjs
import fs from 'node:fs';
import sharp from 'sharp';
const base = process.env.BASE_URL ?? 'http://127.0.0.1:3112', dir = 'public/universe/planets', size = 96, painted = JSON.parse(fs.readFileSync('src/universe/painted.json', 'utf8'));
const map = await (await fetch(`${base}/sitemap.xml`)).text(), slugs = [...map.matchAll(/\/work\/([^<]+)</g)].map(m => m[1]).filter(s => painted.includes(s));
const parts = await Promise.all([...slugs, 'weather'].map(async (slug, i) => ({ input: await sharp(`${dir}/${slug}-512.avif`).resize(size * 6, slug === 'weather' ? size : size * 3, { kernel: 'lanczos3' }).png().toBuffer(), left: 0, top: i * size * 3 })));
const sheet = await sharp({ create: { width: size * 6, height: (slugs.length * 3 + 1) * size, channels: 3, background: '#000' } }).composite(parts).png().toBuffer();
const { size: bytes } = await sharp(sheet).avif({ quality: 48, effort: 7, chromaSubsampling: '4:4:4' }).toFile(`${dir}/all-${size}.avif`);
await sharp('public/universe/milky-way-4096.webp').resize(1024).webp({ quality: 66 }).toFile('public/universe/milky-way-1024.webp');
fs.writeFileSync('src/universe/bundle.json', JSON.stringify({ size, slugs }) + '\n'); console.log(slugs.length, 'worlds', Math.round(bytes / 1024), 'KB');
