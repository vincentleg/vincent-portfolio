// Renders the still portraits in public/universe/worlds from the live engine.
// Usage: npm run build && npm run start -- --port 3111, then: node scripts/capture-worlds.mjs [slug…]
import fs from 'node:fs';
import { chromium } from '@playwright/test';
import sharp from 'sharp';
const base = process.env.BASE_URL ?? 'http://127.0.0.1:3111', out = 'public/universe/worlds'; fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ channel: 'chromium', args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1600, height: 1000 } }); await page.addInitScript(() => localStorage.setItem('universe-quality', 'cinematic')); await page.goto(base);
const wanted = process.argv.slice(2), slugs = wanted.length ? wanted : await page.locator('.orbit-name').evaluateAll(all => all.map(a => a.getAttribute('href').replace('#project-', '')));
await page.addStyleTag({ content: 'header,main,footer{visibility:hidden!important}' }); await page.waitForFunction(() => window.__universe?.stats.worlds >= document.querySelectorAll('.orbit-name').length, null, { timeout: 40000 });
await page.evaluate(() => { const u = window.__universe; u.scene.background = null; u.galaxy.group.visible = false; u.sites.forEach(s => { s.orbit.material.opacity = 0; s.orbit.removeFromParent(); }); });
for (const slug of slugs) {
  await page.evaluate(s => { history.pushState(history.state, '', `#project-${s}`); dispatchEvent(new Event('universe:travel')); window.__universe.skip(); window.__universe.sites.forEach(x => x.world.group[x.slug === s ? 'position' : 'position'].copy(x.at).add(x.slug === s ? { x: 0, y: 0, z: 0 } : { x: 0, y: 900, z: 0 })); }, slug);
  await page.waitForTimeout(900); const shot = await page.screenshot(); const side = 760, left = Math.round(1600 * .68 - side / 2), top = Math.round(1000 * .49 - side / 2);
  const { size } = await sharp(shot).extract({ left, top, width: side, height: side }).resize(720, 720).webp({ quality: 82 }).toFile(`${out}/${slug}.webp`); console.log(slug, Math.round(size / 1024) + ' KB');
}
await browser.close(); fs.writeFileSync('src/universe/stills.json', JSON.stringify(fs.readdirSync(out).filter(f => f.endsWith('.webp')).map(f => f.slice(0, -5)).sort()) + '\n');
