import { expect, test, type Page } from '@playwright/test';
import { projects } from '../src/lib/projects';
import { announcement, sayable } from '../src/universe/comms';

type Universe = { ready: boolean; still: boolean; shot: string; flight: { t: number; seconds: number } | null; place: { kind: string; slug?: string }; stats: { tier: string; worlds: number }; sites: { slug: string }[]; ship: { group: { visible: boolean } }; rocks: { group: { visible: boolean } }; skip(): void };
type Lab = Window & { __universe: Universe; __said: string[]; __cancelled: number };
const live = (page: Page) => page.waitForFunction(() => (window as unknown as Lab).__universe?.ready, null, { timeout: 40000 });
const travel = (page: Page, hash: string) => page.evaluate(h => { history.pushState(history.state, '', h); dispatchEvent(new Event('universe:travel')); }, hash);
const setup = async (page: Page, quality = 'balanced') => { await page.addInitScript(q => localStorage.setItem('universe-quality', q), quality); await page.goto('/#galaxy'); await live(page); };
test.describe.configure({ timeout: 90000 });

test('every project is announced by its own name, and capitals are read as words', () => {
  for (const { name } of projects) { expect(announcement('plot', name)).toBe(`Setting course for ${name}.`); expect(announcement('approach', name)).toBe(`Approaching ${name}.`); expect(announcement('arrived', name)).toBe(`We've reached ${name}. Welcome aboard.`); }
  expect(sayable('RED QUEEN')).toBe('Red Queen'); expect(sayable('Wines Horizon')).toBe('Wines Horizon'); expect(announcement('idle', 'CORE')).toBeNull();
});

test('changing camera never restarts the voyage', async ({ page }) => {
  const errors: string[] = []; page.on('pageerror', e => errors.push(e.message)); await setup(page); await travel(page, `/#project-${projects[1].slug}`);
  await page.waitForFunction(() => (window as unknown as Lab).__universe.flight || (window as unknown as Lab).__universe.still); test.skip(await page.evaluate(() => (window as unknown as Lab).__universe.still), 'This machine settled into still frames');
  let last = 0; for (const [label, shot] of [['Chase', 'chase'], ['Exterior', 'exterior'], ['Observation deck', 'deck'], ['Bridge', 'bridge']]) {
    await page.locator('.helm-camera summary').click(); await page.locator('.helm-camera button', { hasText: label }).click(); await page.waitForFunction(s => (window as unknown as Lab).__universe.shot === s, shot);
    const t = await page.evaluate(() => (window as unknown as Lab).__universe.flight?.t ?? 1); expect(t).toBeGreaterThanOrEqual(last); last = t;
  }
  await page.waitForFunction(() => !(window as unknown as Lab).__universe.flight, null, { timeout: 30000 }); await expect(page).toHaveURL(new RegExp(`#project-${projects[1].slug}$`)); await expect(page.locator('.arrival h2')).toHaveText(projects[1].name); expect(errors).toEqual([]);
});

test('all worlds can be reached, with rocks near the world and none in the galaxy', async ({ page }) => {
  await setup(page, 'lite'); for (const { slug, name } of projects) { await travel(page, `/#project-${slug}`); await page.evaluate(() => (window as unknown as Lab).__universe.skip()); await expect(page.locator('.arrival h2')).toHaveText(name); expect(await page.evaluate(() => (window as unknown as Lab).__universe.place.slug)).toBe(slug); }
  await page.waitForFunction(() => (window as unknown as Lab).__universe.rocks.group.visible); await travel(page, '/#galaxy'); await page.evaluate(() => (window as unknown as Lab).__universe.skip()); await page.waitForFunction(() => !(window as unknown as Lab).__universe.rocks.group.visible);
});

test('a direct link to a world finds its rocks in place', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('universe-quality', 'lite')); await page.goto(`/#project-${projects[0].slug}`); await live(page);
  await expect.poll(() => page.evaluate(() => ((window as unknown as { __universe: { rocks: { group: { children: { count: number }[] } } } }).__universe.rocks.group.children).reduce((n, c) => n + c.count, 0)), { timeout: 20000 }).toBeGreaterThan(10);
});

test('sound is off until asked for, names the real destination, and stops at once', async ({ page }) => {
  await page.addInitScript(() => { const w = window as unknown as Lab; w.__said = []; w.__cancelled = 0; Object.defineProperty(window, 'speechSynthesis', { value: { getVoices: () => [], speak: (u: SpeechSynthesisUtterance) => { w.__said.push(u.text); }, cancel: () => { w.__cancelled++; } } }); });
  await setup(page); const said = () => page.evaluate(() => (window as unknown as Lab).__said); const target = projects.find(p => p.slug === 'red-queen')!;
  await travel(page, `/#project-${projects[0].slug}`); await page.waitForTimeout(600); expect(await said()).toEqual([]); await page.evaluate(() => (window as unknown as Lab).__universe.skip());
  const button = page.locator('.helm-sound'); await expect(button).toHaveAttribute('aria-pressed', 'false'); await button.click(); await expect(button).toHaveAttribute('aria-pressed', 'true'); await page.waitForTimeout(500);
  await travel(page, `/#project-${target.slug}`); if (await page.evaluate(() => !(window as unknown as Lab).__universe.still)) { await expect(page.locator('.comms')).toHaveText(`Setting course for ${target.name}.`); await expect.poll(said).toContain('Setting course for Red Queen.'); }
  // A machine too slow for motion arrives at once, so there is no announcement to interrupt.
  const moving = await page.evaluate(() => !!(window as unknown as Lab).__universe.flight), before = await page.evaluate(() => (window as unknown as Lab).__cancelled); await page.evaluate(() => (window as unknown as Lab).__universe.skip()); await expect.poll(said).toContain("We've reached Red Queen. Welcome aboard."); if (moving) expect(await page.evaluate(() => (window as unknown as Lab).__cancelled)).toBeGreaterThan(before);
  const all = await said(); expect(new Set(all).size).toBe(all.length); await button.click(); await expect(button).toHaveAttribute('aria-pressed', 'false'); await travel(page, `/#project-${projects[2].slug}`); await page.waitForTimeout(700); expect((await said()).length).toBe(all.length);
});

test('a voyage stays short: five seconds on a computer, four on a phone', async ({ page, isMobile }) => {
  await setup(page, 'lite'); const seconds = await page.evaluate(slug => { history.pushState(history.state, '', `/#project-${slug}`); dispatchEvent(new Event('universe:travel')); const u = (window as unknown as Lab).__universe; return u.still ? null : u.flight?.seconds ?? 0; }, projects[1].slug); if (seconds !== null) { expect(seconds).toBeGreaterThan(3); expect(seconds).toBeLessThanOrEqual(isMobile ? 4 : 5); }
});

test('with reduced motion there is no flight and no distortion, in any view', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }); await setup(page); for (const { slug } of projects.slice(0, 3)) { await travel(page, `/#project-${slug}`); expect(await page.evaluate(async () => { const u = (window as unknown as Lab & { __universe: { jump: number } }).__universe; await new Promise(r => setTimeout(r, 150)); return [!!u.flight, u.jump]; })).toEqual([false, 0]); }
});

test('the picture is never black: every view shows light', async ({ page }) => {
  await setup(page); await travel(page, '/#project-core'); await page.evaluate(() => (window as unknown as Lab).__universe.skip());
  for (const label of ['Bridge', 'Chase', 'Exterior', 'Observation deck']) { await page.locator('.helm-camera summary').click(); await page.locator('.helm-camera button', { hasText: label }).click(); await page.waitForTimeout(900); const box = await page.locator('.universe canvas').first().screenshot(); const bright = await page.evaluate(async data => { const i = new Image(); i.src = `data:image/png;base64,${data}`; await i.decode(); const c = document.createElement('canvas'); c.width = 64; c.height = 64; const x = c.getContext('2d')!; x.drawImage(i, 0, 0, 64, 64); const d = x.getImageData(0, 0, 64, 64).data; let n = 0; for (let k = 0; k < d.length; k += 4) if (d[k] + d[k + 1] + d[k + 2] > 150) n++; return n; }, box.toString('base64')); expect(bright, label).toBeGreaterThan(80); }
});

test('without motion, each new world is still announced once, with its subtitle', async ({ page }) => {
  await page.addInitScript(() => { const w = window as unknown as Lab; w.__said = []; Object.defineProperty(window, 'speechSynthesis', { value: { getVoices: () => [], speak: (u: SpeechSynthesisUtterance) => { w.__said.push(u.text); setTimeout(() => u.onend?.(new Event('end') as SpeechSynthesisEvent), 50); }, cancel: () => {} } }); });
  await page.emulateMedia({ reducedMotion: 'reduce' }); await setup(page, 'lite'); await travel(page, `/#project-${projects[0].slug}`); await page.locator('.helm-sound').click(); const said = () => page.evaluate(() => (window as unknown as Lab).__said);
  for (const p of projects.slice(1, 4)) { await travel(page, `/#project-${p.slug}`); await expect.poll(said).toContain(`We've reached ${sayable(p.name)}. Welcome aboard.`); await expect(page.locator('.comms')).toHaveText(`We've reached ${p.name}. Welcome aboard.`); } expect(new Set(await said()).size).toBe((await said()).length);
});
