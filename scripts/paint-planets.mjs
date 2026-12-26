// Paints every world once and stores its maps in public/universe/planets.
// Usage: npm run build && npm run start -- --port 3112, then: node scripts/paint-planets.mjs [slug…]
import fs from 'node:fs';
import { chromium } from '@playwright/test';
import sharp from 'sharp';
const base = process.env.BASE_URL ?? 'http://127.0.0.1:3112', out = 'public/universe/planets', master = 1024; fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ channel: 'chromium', args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] }), page = await browser.newPage({ viewport: { width: 640, height: 400 } }); page.setDefaultTimeout(120000);
page.on('console', m => m.type() === 'error' && console.log(m.text().slice(0, 600)));
await page.addInitScript(() => localStorage.setItem('universe-quality', 'lite')); await page.goto(`${base}/about`); await page.waitForFunction(() => window.__universe);
const wanted = process.argv.slice(2), slugs = wanted.length ? wanted : ['weather', ...await page.evaluate(() => window.__universe.destinations.map(d => d.slug))];
const write = async (name, rows, sizes) => { for (const size of sizes) { const { size: bytes } = await sharp(rows, { raw: { width: master * 6, height: rows.length / (master * 6 * 3), channels: 3 } }).resize(size * 6, null, { kernel: 'lanczos3' }).avif({ quality: size > 600 ? 50 : 58, effort: 4, chromaSubsampling: '4:4:4' }).toFile(`${out}/${name}-${size}.avif`); console.log(name, size, Math.round(bytes / 1024) + ' KB'); } };
const jobs = [];
for (const slug of slugs) {
  const rows = [], count = slug === 'weather' ? 1 : 3;
  await page.evaluate(async ([name, size]) => { const u = window.__universe, painter = await u.openPainter(), step = async () => true; if (name === 'weather') { window.__t = [await painter.paintWeather(size, step)]; return; } const site = u.identities.get(name); window.__t = (await painter.paint(site.identity, site.seed, size, step)).targets; }, [slug, master]);
  for (let row = 0; row < count; row++) { const strip = Buffer.alloc(master * 6 * master * 3); for (let face = 0; face < 6; face++) { const text = await page.evaluate(([row, face, size]) => { const u = window.__universe, a = new Uint8Array(size * size * 4); u.renderer.readRenderTargetPixels(window.__t[row], 0, 0, size, size, a, face); const b = new Uint8Array(size * size * 3); for (let i = 0; i < size * size; i++) { b[i * 3] = a[i * 4]; b[i * 3 + 1] = a[i * 4 + 1]; b[i * 3 + 2] = a[i * 4 + 2]; } let s = ''; for (let i = 0; i < b.length; i += 32768) s += String.fromCharCode(...b.subarray(i, i + 32768)); return btoa(s); }, [row, face, master]); const pixels = Buffer.from(text, 'base64'); for (let y = 0; y < master; y++) pixels.copy(strip, (y * master * 6 + face * master) * 3, y * master * 3, (y + 1) * master * 3); } rows.push(strip); }
  await page.evaluate(() => { window.__t.forEach(t => t.dispose()); }); jobs.push(write(slug, Buffer.concat(rows), slug === 'weather' ? [1024, 512] : [1024, 512, 256])); if (jobs.length % 3 === 0) await Promise.all(jobs);
}
await Promise.all(jobs); await browser.close();
fs.writeFileSync('src/universe/painted.json', JSON.stringify([...new Set(fs.readdirSync(out).map(f => f.replace(/-\d+\.avif$/, '')))].sort()) + '\n');
