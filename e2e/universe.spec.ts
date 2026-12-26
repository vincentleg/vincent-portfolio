import { test, expect, type Page } from '@playwright/test';
import { projects } from '../src/lib/projects';
const fixtures = projects.some(p => p.slug.startsWith('fixture-project-'));
const lite = (page: Page, choice = 'lite') => page.addInitScript(value => { if (!localStorage.getItem('universe-quality')) localStorage.setItem('universe-quality', value); }, choice);
const ready = (page: Page) => expect(page.locator('html')).toHaveAttribute('data-universe', 'ready', { timeout: 25000 });
const stage = (page: Page) => page.locator('.stage');
const contained = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1);
function watch(page: Page) { const errors: string[] = []; page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); }); return errors; }

test('departure deck, galaxy, arrival, case study and the way back', async ({ page }) => {
  const errors = watch(page); await lite(page); await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Vincent Leguide'); await ready(page);
  await page.getByRole('link', { name: 'Begin the journey' }).click(); await expect(page).toHaveURL(/#galaxy$/);
  await page.getByRole('button', { name: 'Skip' }).click({ timeout: 4000 }).catch(() => {});
  await expect(stage(page)).toHaveAttribute('data-flying', 'false', { timeout: 20000 });
  const core = page.locator('.orbit-name').first(); await expect(core).toBeVisible(); await core.click();
  await expect(page).toHaveURL(/#project-core$/); await expect(page.locator('.arrival h2')).toHaveText(projects[0].name);
  await page.getByRole('link', { name: 'Explore project' }).click(); await expect(page).toHaveURL(/\/work\/core$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(projects[0].name);
  await page.goBack(); await expect(page.locator('.arrival h2')).toHaveText(projects[0].name);
  await page.goBack(); await expect(stage(page)).toHaveAttribute('data-kind', 'galaxy');
  await page.goBack(); await expect(stage(page)).toHaveAttribute('data-kind', 'threshold');
  expect(errors).toEqual([]);
});

test('every destination can be reached by its own link', async ({ page }) => {
  test.setTimeout(20000 + projects.length * 6000);
  await lite(page); await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const p of projects) { await page.goto('/about'); await page.goto(`/#project-${p.slug}`); await expect(page.locator('.arrival h2')).toHaveText(p.name); await expect(page.getByRole('link', { name: 'Explore project' })).toHaveAttribute('href', `/work/${p.slug}`); }
});

test('names stay on screen and apart at every width, on arrival and on return', async ({ page }) => {
  test.setTimeout(100000); await lite(page); await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const [width, height] of [[1920, 1080], [1440, 900], [1024, 768], [768, 1024], [430, 932], [390, 844], [375, 667], [360, 740], [320, 640]]) {
    await page.setViewportSize({ width, height }); await page.goto('/work/amidonia'); await page.locator('.case-orbit').click(); await expect(page.locator('.arrival')).toBeVisible();
    await page.locator('.arrival-nav').getByRole('link', { name: 'Back to galaxy' }).click(); await ready(page);
    await expect(page.locator('.orbit-name[data-placed]')).toHaveCount(projects.length); await page.waitForTimeout(500);
    const boxes = await page.locator('.orbit-name').evaluateAll(all => all.map(e => { const r = e.getBoundingClientRect(); return { name: e.textContent, x: r.x, y: r.y, right: r.right, bottom: r.bottom }; }));
    for (const b of boxes) { expect(b.x, `${b.name} left at ${width}`).toBeGreaterThanOrEqual(0); expect(b.right, `${b.name} right at ${width}`).toBeLessThanOrEqual(width + 1); expect(b.y, `${b.name} top at ${width}`).toBeGreaterThan(50); expect(b.bottom, `${b.name} bottom at ${width}`).toBeLessThan(height); }
    if (!fixtures) for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) { const a = boxes[i], b = boxes[j]; const w = Math.min(a.right, b.right) - Math.max(a.x, b.x), h = Math.min(a.bottom, b.bottom) - Math.max(a.y, b.y); expect(w > 2 && h > 6, `${a.name} / ${b.name} at ${width}`).toBeFalsy(); }
    expect(await contained(page)).toBeTruthy();
  }
});

test('keyboard: enter, choose, step, escape', async ({ page }) => {
  await lite(page); await page.emulateMedia({ reducedMotion: 'reduce' }); await page.goto('/'); await ready(page);
  await page.getByRole('link', { name: 'Begin the journey' }).focus(); await page.keyboard.press('Enter'); await expect(stage(page)).toHaveAttribute('data-kind', 'galaxy');
  await page.locator('.orbit-name').first().focus(); await page.keyboard.press('Enter'); await expect(page.locator('.arrival')).toBeFocused();
  await page.keyboard.press('ArrowRight'); await expect(page.locator('.arrival h2')).toHaveText(projects[1].name);
  await page.keyboard.press('ArrowLeft'); await expect(page.locator('.arrival h2')).toHaveText(projects[0].name);
  await page.keyboard.press('Escape'); await expect(stage(page)).toHaveAttribute('data-kind', 'galaxy'); await expect(page.locator('.orbit-name').first()).toBeFocused();
});

test('without WebGL every project is still one click away', async ({ page }) => {
  const errors = watch(page);
  await page.addInitScript(() => { const original = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type: string, ...args: unknown[]) { return /webgl/.test(type) ? null : Reflect.apply(original, this, [type, ...args]); } as typeof original; });
  await page.goto('/#galaxy'); await expect(page.locator('html')).toHaveAttribute('data-universe', 'failed');
  await expect(page.locator('.orbit-name')).toHaveCount(projects.length); await page.locator('.orbit-name').nth(2).click(); await expect(page.locator('.arrival h2')).toHaveText(projects[2].name);
  await page.getByRole('link', { name: 'Explore project' }).click(); await expect(page.getByRole('heading', { level: 1 })).toHaveText(projects[2].name); expect(errors).toEqual([]);
});

test('a lost graphics context recovers without losing the page', async ({ page }) => {
  await lite(page); await page.emulateMedia({ reducedMotion: 'reduce' }); await page.goto('/#galaxy'); await ready(page);
  await page.locator('.universe canvas').evaluate((c: HTMLCanvasElement) => c.getContext('webgl2')!.getExtension('WEBGL_lose_context')!.loseContext());
  await expect(page.locator('.orbit-name').first()).toBeVisible(); await ready(page); await expect(page.locator('.orbit-name[data-placed]')).toHaveCount(projects.length);
});

test('view menu: 3D can be switched off, is remembered, and comes back', async ({ page }) => {
  await lite(page); await page.goto('/'); await ready(page); await page.locator('.quality summary').click(); await page.getByRole('radio', { name: /No 3D/ }).check();
  await expect(page.locator('html')).toHaveAttribute('data-universe', 'off'); await expect(page.locator('.universe canvas')).toHaveCount(0); await page.reload(); await expect(page.locator('html')).toHaveAttribute('data-universe', 'off');
  await page.locator('.quality summary').click(); await page.getByRole('radio', { name: /Lite/ }).check(); await ready(page);
});

test('rotating the device rebuilds the layout', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'Phone only.'); await lite(page); await page.emulateMedia({ reducedMotion: 'reduce' }); await page.goto('/#galaxy'); await ready(page);
  for (const [width, height] of [[844, 390], [390, 844]]) { await page.setViewportSize({ width, height }); await page.waitForTimeout(700); const inside = await page.locator('.orbit-name').evaluateAll(all => all.every(e => { const r = e.getBoundingClientRect(); return r.x >= 0 && r.right <= innerWidth + 1; })); expect(inside).toBeTruthy(); expect(await contained(page)).toBeTruthy(); }
});

test('star chart: opens anywhere, marks the current world, sets a direct course', async ({ page }) => {
  await lite(page); await page.emulateMedia({ reducedMotion: 'reduce' }); await page.goto('/#project-core'); await ready(page);
  await page.locator('.arrival').getByRole('button', { name: 'Star chart' }).click(); const chart = page.getByRole('dialog', { name: 'Star chart' }); await expect(chart).toBeVisible(); await expect(chart.locator('li')).toHaveCount(projects.length); await expect(chart.locator('[aria-current]')).toContainText(projects[0].name); await expect(chart.locator('[aria-current]')).toContainText('You are here');
  await chart.getByRole('link', { name: projects[4].name }).click(); await expect(chart).toBeHidden(); await expect(page.locator('.arrival h2')).toHaveText(projects[4].name);
  await page.goto('/work/amidonia'); await page.getByRole('button', { name: 'Star chart' }).click(); await page.keyboard.press('Escape'); await expect(chart).toBeHidden(); await page.getByRole('button', { name: 'Star chart' }).click(); await chart.getByRole('link', { name: projects[1].name }).click(); await expect(page).toHaveURL(new RegExp(`/#project-${projects[1].slug}$`)); await expect(page.locator('.arrival h2')).toHaveText(projects[1].name); expect(await contained(page)).toBeTruthy();
});

test('home and galaxy are always one press away', async ({ page }) => {
  await lite(page); await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const from of ['/#galaxy', '/#project-core', '/work/core', '/about']) { await page.goto(from); await page.locator('.brand').click(); await expect(stage(page)).toHaveAttribute('data-kind', 'threshold'); await expect(page).toHaveURL(/\/$/); }
  for (const from of ['/', '/#project-core', '/work/core', '/work', '/about']) { await page.goto(from); await page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: 'Explore' }).click(); await expect(stage(page)).toHaveAttribute('data-kind', 'galaxy'); }
  await page.goto('/work/core'); await page.locator('.case-back').click(); await expect(stage(page)).toHaveAttribute('data-kind', 'galaxy');
});

test('a voyage reports its progress, can be redirected, and never holds the visitor', async ({ page }) => {
  test.setTimeout(90000); const errors = watch(page); await lite(page); await page.goto('/#project-core'); await ready(page);
  await page.getByRole('button', { name: 'Next destination' }).click(); await expect(page.locator('.voyage')).toContainText(`${projects[0].name} to ${projects[1].name}`);
  await page.evaluate(slug => { history.pushState(history.state, '', `#project-${slug}`); dispatchEvent(new Event('universe:travel')); }, projects[3].slug); await expect(page.locator('.voyage')).toContainText(projects[3].name);
  await page.getByRole('button', { name: 'Skip' }).click(); await expect(stage(page)).toHaveAttribute('data-flying', 'false'); await expect(page.locator('.arrival h2')).toHaveText(projects[3].name); await page.goBack(); await expect(page.locator('.arrival h2')).toHaveText(projects[1].name);
  await page.reload(); await expect(page.locator('.arrival h2')).toHaveText(projects[1].name); expect(errors).toEqual([]);
});
