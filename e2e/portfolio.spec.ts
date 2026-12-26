import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { groups, projects } from '../src/lib/projects';
const routes = ['/', '/work', '/about', ...projects.map(p => `/work/${p.slug}`)];
test.beforeEach(async ({ page }) => { await page.addInitScript(() => localStorage.setItem('universe-quality', 'off')); });

test('all routes: status, metadata, media and containment', async ({ page }) => {
  test.setTimeout(120000); const errors: string[] = []; page.on('pageerror', e => errors.push(e.message));
  for (const route of routes) {
    const response = await page.goto(route); expect(response?.status()).toBe(200); await expect(page.locator('h1')).toHaveCount(1); await expect(page).toHaveTitle(/Vincent Leguide/);
    await expect(page.locator('meta[property="og:image"]')).toHaveCount(1); await expect(page.locator('meta[property="og:url"]')).toHaveCount(1); await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', new RegExp(`${route === '/' ? '/?' : route}$`));
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), route).toBeTruthy();
    for (const img of await page.locator('main img:visible').all()) { await img.scrollIntoViewIfNeeded(); await expect.poll(() => img.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth > 0)).toBeTruthy(); }
  }
  expect(errors).toEqual([]);
});
test('case studies keep every authored word, link and neighbour', async ({ page }) => {
  test.setTimeout(120000);
  for (const [i, p] of projects.entries()) {
    await page.goto(`/work/${p.slug}`); const text = (await page.locator('main').innerText()).replace(/\s+/g, ' ');
    for (const part of [p.name, p.hook, p.summary, p.problem, p.decision, p.approach, p.next, p.status, p.category, ...p.stack, ...p.flow.map(f => f.title), ...(p.presentation ?? []).flatMap(s => [s.title, s.text]), ...(p.layers ?? []).flatMap(s => [s.title, s.text]), ...p.ledger.flatMap(l => [l.capability, l.status, l.evidence]), ...p.gallery.map(g => g.caption)]) expect(text, `${p.slug}: ${part.slice(0, 50)}`).toContain(part.replace(/\s+/g, ' '));
    for (const link of p.links) await expect(page.locator(`.case-links a[href="${link.href}"]`)).toHaveCount(1);
    await expect(page.locator('.case-neighbours a[rel=next]')).toHaveAttribute('href', `/work/${projects[(i + 1) % projects.length].slug}`); await expect(page.locator('.case-neighbours a[rel=prev]')).toHaveAttribute('href', `/work/${projects.at(i - 1)!.slug}`);
  }
});
test('homepage list and work index hold every project', async ({ page }) => {
  await page.goto('/'); await expect(page.locator('.atlas-list li')).toHaveCount(projects.length); await expect(page.locator('#contact a[href="https://github.com/vincentleg"]')).toBeVisible();
  await page.goto('/work'); await expect(page.locator('.work-tile')).toHaveCount(projects.length);
  for (const group of groups) { await page.getByRole('button', { name: new RegExp(`^${group}`) }).click(); await expect(page.locator('.work-tile')).toHaveCount(projects.filter(p => p.group === group).length); }
});
test('accessibility: no WCAG A/AA violations', async ({ page }) => {
  test.setTimeout(120000); await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const route of [...routes, '/#galaxy', '/#project-core']) { await page.goto('about:blank'); await page.goto(route); const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze(); expect(violations.map(v => `${route} ${v.id}: ${v.nodes.map(n => n.target).slice(0, 4).join(' | ')}`)).toEqual([]); }
});
test('workflow tabs answer the keyboard', async ({ page }) => {
  await page.goto('/work/orqo'); await page.getByRole('tab').first().focus(); await page.keyboard.press('ArrowRight'); await expect(page.getByRole('tab').nth(1)).toHaveAttribute('aria-selected', 'true'); await expect(page.getByRole('tabpanel')).toContainText('Reject weak ideas');
});
test('crawlers: content without JavaScript, cards, sitemap, robots, 404', async ({ request }) => {
  const html = await (await request.get('/')).text(); for (const p of projects) expect(html).toContain(`/work/${p.slug}`);
  for (const path of ['/opengraph-image', '/work/orqo/opengraph-image']) { const r = await request.get(path); expect(r.headers()['content-type']).toContain('image/png'); }
  const sitemap = await (await request.get('/sitemap.xml')).text(); for (const p of projects) expect(sitemap).toContain(`/work/${p.slug}<`); expect((await request.get('/robots.txt')).ok()).toBeTruthy(); expect((await request.get('/work/not-a-project')).status()).toBe(404);
});
test('fixtures appear only when explicitly enabled', async ({ page }) => { const expected = projects.filter(p => p.slug.startsWith('fixture-project-')).length; await page.goto('/work'); await expect(page.locator('.work-tile', { hasText: 'Fixture Project' })).toHaveCount(expected); });
