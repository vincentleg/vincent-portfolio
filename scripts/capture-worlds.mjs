// Renders the still images from the live engine: world portraits, and the views shown when 3D is off.
// Usage: npm run build, then: node scripts/capture-worlds.mjs [slug…]
import fs from 'node:fs';
import { chromium } from '@playwright/test';
import sharp from 'sharp';
import { attach, site } from './disk.mjs';
const base = process.env.BASE_URL ?? site, out = 'public/universe/worlds'; fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ channel: 'chromium', args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] }), wanted = process.argv.slice(2);
const open = async (width, height, hash) => { const page = await browser.newPage({ viewport: { width, height } }); if (base === site) await attach(page); await page.addInitScript(() => { Object.assign(window, { __tier: 'cinematic' }); }); await page.goto(base + hash); await page.addStyleTag({ content: 'header,main,footer{visibility:hidden!important}' }); await page.waitForFunction(() => window.__universe && window.__universe.stats.worlds >= window.__universe.destinations.length, null, { timeout: 40000 }); return page; };
const go = (page, hash) => page.evaluate(h => { history.pushState(history.state, '', h); dispatchEvent(new Event('universe:travel')); window.__universe.skip(); }, hash);
if (!wanted.length) for (const [name, width, height] of [['wide', 1920, 1080], ['tall', 900, 1600]]) {
  const page = await open(width, height, '/#project-core'); await go(page, '/'); await page.waitForTimeout(3500); await sharp(await page.screenshot()).webp({ quality: 78 }).toFile(`public/universe/deck-${name}.webp`);
  await go(page, '/#galaxy'); await page.waitForTimeout(3500); await page.evaluate(() => { const u = window.__universe; u.sites.forEach(s => { s.planet.group.removeFromParent(); s.orbit.removeFromParent(); }); }); await page.waitForTimeout(400); await sharp(await page.screenshot()).modulate({ brightness: .7 }).webp({ quality: 72 }).toFile(`public/universe/space-${name}.webp`); await page.close();
}
const page = await open(1600, 1000, '/#project-core'); await page.evaluate(() => { const u = window.__universe; u.sky.group.visible = false; u.galaxy.group.removeFromParent(); const step = u.step.bind(u); u.step = d => { step(d); u.cabinPasses.forEach(p => { p.enabled = false; }); u.streaks.lines.visible = false; }; });
for (const slug of wanted.length ? wanted : await page.evaluate(() => window.__universe.destinations.map(d => d.slug))) {
  await go(page, `/#project-${slug}`); await page.waitForFunction(s => { const x = window.__universe.sites.find(a => a.slug === s); window.__universe.sites.forEach(o => { if (o !== x) o.planet.group.position.y = 900; else o.planet.group.position.copy(o.at); }); return x.near && !window.__universe.flight; }, slug); await page.waitForTimeout(900);
  const at = await page.evaluate(s => { const u = window.__universe, x = u.sites.find(a => a.slug === s), v = x.at.clone().project(u.camera); return [(v.x + 1) * 800, (1 - v.y) * 500]; }, slug), side = 860, left = Math.min(1600 - side, Math.round(at[0] - side / 2)), top = Math.max(0, Math.min(1000 - side, Math.round(at[1] - side / 2)));
  const { size } = await sharp(await page.screenshot()).extract({ left, top, width: side, height: side }).resize(720, 720).webp({ quality: 82 }).toFile(`${out}/${slug}.webp`); console.log(slug, Math.round(size / 1024) + ' KB');
}
await browser.close(); fs.writeFileSync('src/universe/stills.json', JSON.stringify(fs.readdirSync(out).filter(f => f.endsWith('.webp')).map(f => f.slice(0, -5)).sort()) + '\n');
