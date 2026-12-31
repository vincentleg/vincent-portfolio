// The first picture of the site: stills of our own scene, shown before the 3D is ready and whenever it cannot run.
// Usage: npm run build, then: node scripts/capture-posters.mjs
import fs from 'node:fs';
import { chromium } from '@playwright/test';
import sharp from 'sharp';
import { attach, site } from './disk.mjs';
const base = process.env.BASE_URL ?? site, out = 'public/universe', css = 'src/app/mission.css';
const browser = await chromium.launch({ channel: 'chromium', args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] }); let sheet = fs.readFileSync(css, 'utf8');
for (const [size, width, height] of [['wide', 1920, 1080], ['tall', 900, 1800]]) for (const [name, hash] of [['ship', '/'], ['galaxy', '/#galaxy']]) {
  const page = await browser.newPage({ viewport: { width, height } }); if (base === site) await attach(page); await page.addInitScript(() => { Object.assign(window, { __tier: 'cinematic' }); }); await page.goto(base + hash); await page.addStyleTag({ content: 'header,main,footer{visibility:hidden!important}.universe:after{display:none!important}' });
  await page.waitForFunction(() => window.__universe?.modelled && window.__universe.stats.worlds >= window.__universe.destinations.length && document.documentElement.dataset.universe === 'ready', null, { timeout: 60000 });
  // The ship is held at the first moment of its film, so the moving scene takes over from exactly this picture.
  if (name === 'ship') await page.evaluate(() => { const u = window.__universe; Object.defineProperty(u, 'cruising', { get: () => 0, set() {} }); });
  // So are its blades: at the angle every visit begins with.
  await page.evaluate(() => { Object.defineProperty(window.__universe.spin, 'angle', { get: () => 4.25, set() {} }); });
  await page.waitForTimeout(name === 'ship' ? 2600 : 3200); const shot = await page.screenshot(); await page.close();
  await sharp(shot).webp({ quality: size === 'wide' ? 74 : 68, effort: 6, smartSubsample: true }).toFile(`${out}/poster-${name}-${size}.webp`);
  // A few hundred bytes of the same picture travel inside the stylesheet, so not even the first frame is black.
  const tiny = (await sharp(shot).resize(size === 'wide' ? 32 : 18).blur(.6).webp({ quality: 40, alphaQuality: 0 }).toBuffer()).toString('base64'), key = `${name === 'ship' ? 'SHIP' : 'GALAXY'}${size.toUpperCase()}`;
  const before = `url(/universe/poster-${name}-${size}.webp),url(data:image/webp;base64,`, at = sheet.indexOf(before) + before.length; if (at < before.length) throw new Error(key); sheet = sheet.slice(0, at) + tiny + sheet.slice(sheet.indexOf(')', at)); console.log(key, Math.round(fs.statSync(`${out}/poster-${name}-${size}.webp`).size / 1024) + ' KB', tiny.length);
}
await browser.close(); fs.writeFileSync(css, sheet);
