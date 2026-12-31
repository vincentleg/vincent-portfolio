import { test, expect, type Page } from '@playwright/test';
import { projects } from '../src/lib/projects';
import { storyOf } from '../src/lib/stories';
const fixtures = projects.some(p => p.slug.startsWith('fixture-project-'));
const lite = (page: Page, choice = 'lite') => page.addInitScript(value => { Object.assign(window, { __tier: value }); }, choice);
const ready = (page: Page) => expect(page.locator('html')).toHaveAttribute('data-universe', 'ready', { timeout: 25000 });
const stage = (page: Page) => page.locator('.stage');
const contained = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1);
function watch(page: Page) { const errors: string[] = []; page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); }); return errors; }

test('departure deck, galaxy, arrival, case study and the way back', async ({ page }) => {
  const errors = watch(page); await lite(page); await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Vincent Leguide'); await ready(page);
  await page.getByRole('link', { name: 'Explore the galaxy' }).click(); await expect(page).toHaveURL(/#galaxy$/);
  await page.getByRole('button', { name: 'Skip' }).click({ timeout: 4000 }).catch(() => {});
  await expect(stage(page)).toHaveAttribute('data-flying', 'false', { timeout: 20000 });
  const core = page.locator('.orbit-name').first(); await expect(core).toBeVisible(); await core.click();
  await expect(page).toHaveURL(/#project-core$/); await expect(page.locator('.arrival h2')).toHaveText(projects[0].name);
  await page.getByRole('link', { name: 'Discover the project' }).click(); await expect(page).toHaveURL(/\/work\/core$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(projects[0].name);
  await page.goBack(); await expect(page.locator('.arrival h2')).toHaveText(projects[0].name);
  await page.goBack(); await expect(stage(page)).toHaveAttribute('data-kind', 'galaxy');
  await page.goBack(); await expect(stage(page)).toHaveAttribute('data-kind', 'threshold');
  expect(errors).toEqual([]);
});

test('every destination can be reached by its own link', async ({ page }) => {
  test.setTimeout(20000 + projects.length * 6000);
  await lite(page); await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const p of projects) { await page.goto('/about'); await page.goto(`/#project-${p.slug}`); await expect(page.locator('.arrival h2')).toHaveText(p.name); await expect(page.getByRole('link', { name: 'Discover the project' })).toHaveAttribute('href', `/work/${p.slug}`); }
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
  await page.getByRole('link', { name: 'Explore the galaxy' }).focus(); await page.keyboard.press('Enter'); await expect(stage(page)).toHaveAttribute('data-kind', 'galaxy');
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
  await page.getByRole('link', { name: 'Discover the project' }).click(); await expect(page.getByRole('heading', { level: 1 })).toHaveText(projects[2].name); expect(errors).toEqual([]);
});

test('a lost graphics context recovers without losing the page', async ({ page }) => {
  await lite(page); await page.emulateMedia({ reducedMotion: 'reduce' }); await page.goto('/#galaxy'); await ready(page);
  await page.locator('.universe canvas').evaluate((c: HTMLCanvasElement) => c.getContext('webgl2')!.getExtension('WEBGL_lose_context')!.loseContext());
  await expect(page.locator('.orbit-name').first()).toBeVisible(); await ready(page); await expect(page.locator('.orbit-name[data-placed]')).toHaveCount(projects.length);
});

test('no display controls, and choices saved by earlier versions are forgotten', async ({ page }) => {
  await page.addInitScript(() => { if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); localStorage.setItem('universe-quality', 'off'); localStorage.setItem('universe-view', 'deck'); }); await page.goto('/'); await ready(page);
  expect(await page.evaluate(() => [localStorage.getItem('universe-quality'), localStorage.getItem('universe-view')])).toEqual([null, null]);
  for (const route of ['/', '/#galaxy', '/#project-core', '/work', '/about', '/profile']) { await page.goto(route); await expect(page.locator('input[type=radio],.quality,.helm,.helm-camera')).toHaveCount(0); await expect(page.locator('.site-header').getByText('View', { exact: true })).toHaveCount(0); }
});

test('home: the name stays, large and lit, after its entrance and after a reload', async ({ page }) => {
  await page.goto('/'); for (const turn of ['first visit', 'reload', 'back from another page']) {
    if (turn === 'reload') await page.reload(); if (turn === 'back from another page') { await page.goto('/profile'); await page.goBack(); } await page.waitForTimeout(5000);
    const seen = await page.locator('.threshold h1').evaluate(h => ({ letters: [...h.querySelectorAll('.glyph')].every(g => { const s = getComputedStyle(g), r = g.getBoundingClientRect(); return s.opacity === '1' && s.color === 'rgb(246, 246, 245)' && s.webkitTextFillColor === 'rgb(246, 246, 245)' && r.width > 4 && r.height > 20; }), count: h.querySelectorAll('.glyph').length, above: h.getBoundingClientRect().bottom <= document.querySelector('.threshold-fields')!.getBoundingClientRect().top + 2 }));
    expect(seen, turn).toEqual({ letters: true, count: 14, above: true });
  }
});

test('rotating the device rebuilds the layout', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'Phone only.'); await lite(page); await page.emulateMedia({ reducedMotion: 'reduce' }); await page.goto('/#galaxy'); await ready(page);
  for (const [width, height] of [[844, 390], [390, 844]]) { await page.setViewportSize({ width, height }); await page.waitForTimeout(700); const inside = await page.locator('.orbit-name').evaluateAll(all => all.every(e => { const r = e.getBoundingClientRect(); return r.x >= 0 && r.right <= innerWidth + 1; })); expect(inside).toBeTruthy(); expect(await contained(page)).toBeTruthy(); }
});

test('star chart: opens anywhere, marks the current world, sets a direct course', async ({ page }) => {
  await lite(page); await page.emulateMedia({ reducedMotion: 'reduce' }); await page.goto('/#project-core'); await ready(page);
  await page.locator('.arrival').getByRole('button', { name: 'Mission Control' }).click(); const chart = page.getByRole('dialog', { name: 'Mission Control' }); await expect(chart).toBeVisible(); await expect(chart.locator('li')).toHaveCount(projects.length); await expect(chart.locator('[aria-current]')).toContainText(projects[0].name); await expect(chart.locator('[aria-current]')).toContainText('You are here');
  await chart.locator(`[data-slug="${projects[4].slug}"]`).click(); await chart.getByRole('link', { name: 'Set course' }).click(); await expect(chart).toBeHidden(); await expect(page.locator('.arrival h2')).toHaveText(projects[4].name);
  await page.goto('/work/amidonia'); await page.locator('.case-explore').getByRole('button', { name: 'Mission Control' }).click(); await page.keyboard.press('Escape'); await expect(chart).toBeHidden(); await page.locator('.case-explore').getByRole('button', { name: 'Mission Control' }).click(); await chart.locator(`[data-slug="${projects[1].slug}"]`).click(); await chart.getByRole('link', { name: 'Set course' }).click(); await expect(page).toHaveURL(new RegExp(`/#project-${projects[1].slug}$`)); await expect(page.locator('.arrival h2')).toHaveText(projects[1].name); expect(await contained(page)).toBeTruthy();
});

test('home and galaxy are always one press away', async ({ page }) => {
  await lite(page); await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const from of ['/#galaxy', '/#project-core', '/work/core', '/about']) { await page.goto(from); await page.locator('.brand').click(); await expect(stage(page)).toHaveAttribute('data-kind', 'threshold'); await expect(page).toHaveURL(/\/$/); }
  for (const from of ['/', '/#project-core', '/work/core', '/work', '/about']) { await page.goto(from); await page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: 'Explore' }).click(); await expect(stage(page)).toHaveAttribute('data-kind', 'galaxy'); }
  await page.goto('/work/core'); await page.locator('.case-back').click(); await expect(stage(page)).toHaveAttribute('data-kind', 'galaxy');
});

test('a voyage shows no progress bar, can be redirected, and never holds the visitor', async ({ page }) => {
  test.setTimeout(90000); const errors = watch(page); await lite(page); await page.goto('/#project-core'); await ready(page);
  await page.getByRole('button', { name: 'Next destination' }).click(); await expect(stage(page)).toHaveAttribute('data-flying', 'true'); await expect(page.locator('.voyage,progress,[role=progressbar]')).toHaveCount(0); expect(await page.evaluate(() => document.documentElement.style.getPropertyValue('--voyage'))).toBe('');
  await page.evaluate(slug => { history.pushState(history.state, '', `#project-${slug}`); dispatchEvent(new Event('universe:travel')); }, projects[3].slug);
  // A machine too slow for motion settles into still frames and arrives at once. That is the only case where Skip may be missing.
  const skipped = await page.getByRole('button', { name: 'Skip' }).click({ timeout: 6000 }).then(() => true, () => false);
  if (!skipped) expect(await page.evaluate(() => (window as unknown as { __universe: { still: boolean } }).__universe.still), 'Skip was missing although motion was on').toBe(true);
  await expect(stage(page)).toHaveAttribute('data-flying', 'false'); await expect(page.locator('.arrival h2')).toHaveText(projects[3].name); await page.goBack(); await expect(page.locator('.arrival h2')).toHaveText(projects[1].name);
  await page.reload(); await expect(page.locator('.arrival h2')).toHaveText(projects[1].name); expect(errors).toEqual([]);
});

test('arrival tells the story, and fits beside the planet', async ({ page, isMobile }) => {
  test.setTimeout(20000 + projects.length * 4000); await lite(page); await page.emulateMedia({ reducedMotion: 'reduce' }); await page.goto('/#project-core');
  for (const p of projects) {
    await page.evaluate(hash => { history.pushState(history.state, '', hash); dispatchEvent(new Event('universe:travel')); }, `#project-${p.slug}`); const s = storyOf(p), panel = page.locator('.arrival'); await expect(panel.locator('h2')).toHaveText(p.name);
    if (isMobile) { const top = await panel.locator('h2').evaluate(e => e.getBoundingClientRect().top / innerHeight); expect(top, `${p.name} covers the planet`).toBeGreaterThan(.45); await panel.getByRole('button', { name: 'Read the briefing' }).click(); }
    for (const part of [s.pitch, s.brief, s.role, s.distinctive]) await expect(panel.locator('.arrival-hook,.arrival-story').getByText(part, { exact: true }).first()).toBeVisible();
    const box = await panel.evaluate(e => { const all = [...e.querySelectorAll('h2,.arrival-actions,.arrival-nav')].map(x => x.getBoundingClientRect()); return { top: Math.min(...all.map(r => r.top)), bottom: Math.max(...all.map(r => r.bottom)), height: innerHeight }; }); expect(box.top, p.name).toBeGreaterThan(56); expect(box.bottom, p.name).toBeLessThanOrEqual(box.height);
  }
});

test('from a project: planet, galaxy and home, and the galaxy remembers', async ({ page }) => {
  await lite(page); await page.emulateMedia({ reducedMotion: 'reduce' }); const slug = projects[2].slug, name = projects[2].name, open = async () => { await page.goto(`/work/${slug}`); }; const ways = page.locator('.case-hero .case-ways');
  await open(); await ways.getByRole('link', { name: 'Return to orbit' }).click(); await expect(page.locator('.arrival h2')).toHaveText(name);
  await open(); await ways.getByRole('link', { name: 'Back to galaxy' }).click(); await expect(stage(page)).toHaveAttribute('data-kind', 'galaxy'); await expect(page.locator('.orbit-name[data-last=true]')).toContainText(name);
  await page.goBack(); await expect(page.getByRole('heading', { level: 1 })).toHaveText(name); await ways.getByRole('link', { name: 'Home' }).click(); await expect(stage(page)).toHaveAttribute('data-kind', 'threshold');
});

test('home: identity, recognition, and two ways in', async ({ page }) => {
  await lite(page); await page.goto('/'); await expect(page.getByRole('heading', { level: 1 })).toHaveText('Vincent Leguide'); for (const text of ['CES Innovation Awards 2027, Judge', 'Globee Awards 2026, Innovation Judge', 'Climatebase Fellow']) await expect(page.locator('.threshold').getByText(text, { exact: true })).toBeInViewport();
  await expect(page.getByRole('link', { name: 'Explore the galaxy' })).toBeInViewport(); await page.locator('.threshold').getByRole('link', { name: 'About me' }).click(); await expect(page).toHaveURL(/\/about$/); await expect(page.locator('#recognition')).toBeAttached();
});

test('home: the first screen fits every format, clear of the header', async ({ page }) => {
  await lite(page); await page.goto('/');
  for (const [width, height] of [[1920, 1080], [1440, 900], [1024, 768], [768, 1024], [430, 932], [390, 844], [375, 667], [360, 640], [320, 568], [844, 390], [667, 375]]) {
    await page.setViewportSize({ width, height }); const size = `${width}x${height}`;
    await expect.poll(() => page.evaluate(() => {
      const header = document.querySelector('.site-header')!.getBoundingClientRect(), nav = document.querySelector('.site-header nav')!.getBoundingClientRect(), parts = [...document.querySelectorAll('.threshold h1,.threshold-fields,.threshold-line,.threshold-honours,.threshold .enter')].filter(el => /* On the smallest phones the sentence under the three fields gives way to the ship. */ !(el.matches('.threshold-line') && innerWidth <= 760 && innerHeight <= 700 && getComputedStyle(el).display === 'none')).map(el => el.getBoundingClientRect());
      const over = (a: DOMRect, b: DOMRect) => a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1;
      return { clear: parts[0].top >= Math.min(header.bottom, nav.bottom) - 2, inside: parts.every(r => r.bottom <= innerHeight + 1 && r.right <= innerWidth + 1 && r.width > 90), apart: parts.every((a, i) => parts.slice(i + 1).every(b => !over(a, b))), whole: (h => h.scrollWidth <= h.clientWidth + 1)(document.querySelector('.threshold h1')!), wide: document.documentElement.scrollWidth <= innerWidth + 1 };
    }), { message: size, timeout: 8000 }).toEqual({ clear: true, inside: true, apart: true, whole: true, wide: true });
  }
});
