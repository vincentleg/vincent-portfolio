import { expect, test, type Page } from '@playwright/test';
import { projects } from '../src/lib/projects';
import { subtitle } from '../src/universe/comms';

type Universe = { ready: boolean; still: boolean; shot: string; flight: { t: number; seconds: number } | null; place: { kind: string; slug?: string }; stats: { tier: string; worlds: number }; sites: { slug: string }[]; ship: { group: { visible: boolean } }; rocks: { group: { visible: boolean } }; skip(): void };
type Lab = Window & { __universe: Universe };
const live = (page: Page) => page.waitForFunction(() => (window as unknown as Lab).__universe?.ready, null, { timeout: 40000 });
const travel = (page: Page, hash: string) => page.evaluate(h => { history.pushState(history.state, '', h); dispatchEvent(new Event('universe:travel')); }, hash);
const setup = async (page: Page, quality = 'balanced') => { await page.addInitScript(q => { Object.assign(window, { __tier: q }); }, quality); await page.goto('/#galaxy'); await live(page); };
test.describe.configure({ timeout: 90000 });

test('the subtitles of a voyage name the real destination', () => {
  for (const { name } of projects) { expect(subtitle('plot', name)).toBe(`Setting course for ${name}.`); expect(subtitle('approach', name)).toBe(`Approaching ${name}.`); expect(subtitle('arrived', name)).toBe('Orbital insertion complete. Mission briefing available.'); } expect(subtitle('idle', 'CORE')).toBeNull();
});

test('the camera changes place by itself, in flight and in orbit', async ({ page }) => {
  const errors: string[] = []; page.on('pageerror', e => errors.push(e.message)); await setup(page); await page.waitForFunction(() => { const u = (window as unknown as { __universe: { modelled: boolean; boarded: boolean } }).__universe; return u.modelled && u.boarded; }, null, { timeout: 30000 });
  await page.evaluate(() => { const w = window as unknown as Lab & { __shots: string[] }; w.__shots = []; const look = () => { const s = w.__universe.shot; if (w.__universe.flight && w.__shots.at(-1) !== s) w.__shots.push(s); requestAnimationFrame(look); }; look(); }); await travel(page, `/#project-${projects[1].slug}`);
  await page.waitForFunction(() => (window as unknown as Lab).__universe.flight || (window as unknown as Lab).__universe.still); test.skip(await page.evaluate(() => (window as unknown as Lab).__universe.still), 'This machine settled into still frames');
  await page.waitForFunction(() => !(window as unknown as Lab).__universe.flight, null, { timeout: 30000 }); expect(await page.evaluate(() => (window as unknown as { __shots: string[] }).__shots)).toEqual(['bridge', 'pass', 'bridge', 'chase', 'bridge']);
  for (const [at, shot] of /* The second world shows its star rising before the outside pass; the first does the reverse. */ [[2, 'bridge'], [18, 'deck'], [34, 'exterior'], [57, 'bridge']] as const) { await page.evaluate(t => { (window as unknown as { __universe: { dwell: number } }).__universe.dwell = t; }, at); await page.waitForFunction(s => (window as unknown as Lab).__universe.shot === s, shot, { timeout: 5000 }); }
  await expect(page.locator('.arrival h2')).toHaveText(projects[1].name); expect(errors).toEqual([]);
});

test('all worlds can be reached, with rocks near the world and none in the galaxy', async ({ page }) => {
  await setup(page, 'lite'); for (const { slug, name } of projects) { await travel(page, `/#project-${slug}`); await page.evaluate(() => (window as unknown as Lab).__universe.skip()); await expect(page.locator('.arrival h2')).toHaveText(name); expect(await page.evaluate(() => (window as unknown as Lab).__universe.place.slug)).toBe(slug); }
  await page.waitForFunction(() => (window as unknown as Lab).__universe.rocks.group.visible); await travel(page, '/#galaxy'); await page.evaluate(() => (window as unknown as Lab).__universe.skip()); await page.waitForFunction(() => !(window as unknown as Lab).__universe.rocks.group.visible);
});

test('a direct link to a world finds its rocks in place', async ({ page }) => {
  await page.addInitScript(() => { Object.assign(window, { __tier: 'lite' }); }); await page.goto(`/#project-${projects[0].slug}`); await live(page);
  await expect.poll(() => page.evaluate(() => ((window as unknown as { __universe: { rocks: { group: { children: { count: number }[] } } } }).__universe.rocks.group.children).reduce((n, c) => n + c.count, 0)), { timeout: 20000 }).toBeGreaterThan(10);
});

test('the site is silent: nothing speaks, plays or is offered to play', async ({ page }) => {
  await page.addInitScript(() => { const w = window as unknown as { __noise: string[] }; w.__noise = []; const note = (what: string) => { w.__noise.push(what); }; for (const name of ['AudioContext', 'webkitAudioContext', 'OfflineAudioContext', 'Audio', 'SpeechSynthesisUtterance']) Object.defineProperty(window, name, { value: class { constructor() { note(name); } } }); Object.defineProperty(window, 'speechSynthesis', { get() { note('speech'); return undefined; } }); HTMLMediaElement.prototype.play = async () => { note('play'); }; });
  const files: string[] = []; page.on('request', r => files.push(r.url())); await setup(page); await travel(page, `/#project-${projects[1].slug}`); await page.waitForTimeout(6000); await page.mouse.click(300, 300); await page.waitForTimeout(300);
  expect(await page.evaluate(() => (window as unknown as { __noise: string[] }).__noise)).toEqual([]); await expect(page.locator('audio,video,.helm-sound')).toHaveCount(0); await expect(page.getByRole('button', { name: /sound|audio|voice|mute/i })).toHaveCount(0); expect(files.filter(f => /\.(mp3|ogg|wav|m4a|aac)|audio/.test(f))).toEqual([]);
});

test('a voyage stays short: five seconds on a computer, four on a phone', async ({ page, isMobile }) => {
  await setup(page, 'lite'); const seconds = await page.evaluate(slug => { history.pushState(history.state, '', `/#project-${slug}`); dispatchEvent(new Event('universe:travel')); const u = (window as unknown as Lab).__universe; return u.still ? null : u.flight?.seconds ?? 0; }, projects[1].slug); if (seconds !== null) { expect(seconds).toBeGreaterThan(3); expect(seconds).toBeLessThanOrEqual(isMobile ? 4 : 5); }
});

test('with reduced motion there is no flight and no distortion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }); await setup(page); for (const { slug } of projects.slice(0, 3)) { await travel(page, `/#project-${slug}`); expect(await page.evaluate(async () => { const u = (window as unknown as Lab & { __universe: { jump: number } }).__universe; await new Promise(r => setTimeout(r, 150)); return [!!u.flight, u.jump]; })).toEqual([false, 0]); }
});

test('the picture is never black: every view shows light', async ({ page }) => {
  await setup(page); await travel(page, '/#project-core'); await page.evaluate(() => (window as unknown as Lab).__universe.skip());
  for (const label of ['bridge', 'chase', 'exterior', 'deck']) { await page.evaluate(shot => { (window as unknown as { __universe: { angle: string } }).__universe.angle = shot; }, label); await page.waitForTimeout(900); const box = await page.locator('.universe canvas').first().screenshot(); const bright = await page.evaluate(async data => { const i = new Image(); i.src = `data:image/png;base64,${data}`; await i.decode(); const c = document.createElement('canvas'); c.width = 64; c.height = 64; const x = c.getContext('2d')!; x.drawImage(i, 0, 0, 64, 64); const d = x.getImageData(0, 0, 64, 64).data; let n = 0; for (let k = 0; k < d.length; k += 4) if (d[k] + d[k + 1] + d[k + 2] > 150) n++; return n; }, box.toString('base64')); expect(bright, label).toBeGreaterThan(80); }
});

