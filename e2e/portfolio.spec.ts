import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { blueprints } from '../src/lib/blueprints';
import { groups, pausedProjects, projects } from '../src/lib/projects';
import { storyOf, wordCount } from '../src/lib/stories';
import { biography, chapters, convictions, fields, journey, positioning, recognition, contributions } from '../src/lib/profile';
const real = projects.filter(p => !p.slug.startsWith('fixture-project-'));
const routes = ['/', '/profile', '/work', '/about', '/odyssey', ...projects.map(p => `/work/${p.slug}`)];
test.beforeEach(async ({ page }) => { await page.addInitScript(() => { Object.assign(window, { __tier: 'off' }); }); });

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
    await page.goto(`/work/${p.slug}`); await page.locator('.evidence summary').click(); const text = (await page.locator('main').innerText()).replace(/\s+/g, ' ');
    for (const part of [p.name, p.hook, ...storyOf(p).overview, storyOf(p).role, storyOf(p).contribution, storyOf(p).results, storyOf(p).distinctive, ...storyOf(p).solution.flatMap(s => [s.title, s.text]), p.problem, p.decision, p.approach, p.next, p.status, p.category, ...p.stack, ...(blueprints[p.slug] ? blueprints[p.slug].parts.flatMap(x => [x.name, x.text]) : p.flow.map(f => f.title)), ...(p.layers ?? []).flatMap(s => [s.title, s.text]), ...p.ledger.flatMap(l => [l.capability, l.status, l.evidence]), ...p.gallery.map(g => g.caption)]) expect(text, `${p.slug}: ${part.slice(0, 50)}`).toContain(part.replace(/\s+/g, ' '));
    for (const link of p.links) { const found = page.locator(`.case-links a[href="${link.href}"]`); await expect(found).toHaveCount(2); await expect(found.first()).toHaveAttribute('target', '_blank'); await expect(found.first()).toHaveAttribute('rel', /noopener/); }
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
test('the who-does-what diagram answers the keyboard', async ({ page }) => {
  await page.goto('/work/orqo'); const steps = page.locator('.blueprint-parts button'); await steps.first().focus(); await page.keyboard.press('ArrowRight'); await expect(steps.nth(1)).toBeFocused(); await expect(steps.nth(1)).toHaveAttribute('aria-pressed', 'true'); await page.keyboard.press('End'); await expect(steps.last()).toBeFocused(); await page.keyboard.press('Home'); await expect(steps.first()).toHaveAttribute('aria-pressed', 'true');
});
test('crawlers: content without JavaScript, cards, sitemap, robots, 404', async ({ request }) => {
  const html = await (await request.get('/')).text(); for (const p of projects) expect(html).toContain(`/work/${p.slug}`);
  for (const path of ['/opengraph-image', '/work/orqo/opengraph-image']) { const r = await request.get(path); expect(r.headers()['content-type']).toContain('image/jpeg'); }
  const sitemap = await (await request.get('/sitemap.xml')).text(); for (const p of projects) expect(sitemap).toContain(`/work/${p.slug}<`); expect((await request.get('/robots.txt')).ok()).toBeTruthy(); expect((await request.get('/work/not-a-project')).status()).toBe(404);
});
test('fixtures appear only when explicitly enabled', async ({ page }) => { const expected = projects.filter(p => p.slug.startsWith('fixture-project-')).length; await page.goto('/work'); await expect(page.locator('.work-tile', { hasText: 'Fixture Project' })).toHaveCount(expected); });

test('editorial: every story is complete, distinct and within length', () => {
  const between = (text: string, low: number, high: number, what: string) => { const n = wordCount(text); expect(n >= low && n <= high, `${what}: ${n} words`).toBeTruthy(); };
  for (const p of real) { const s = storyOf(p); between(s.pitch, 8, 15, `${p.slug} pitch`); between(s.brief, 40, 70, `${p.slug} brief`); between(s.overview.join(' '), 100, 180, `${p.slug} overview`); expect(s.solution.length, p.slug).toBeGreaterThan(3); }
  for (const key of ['pitch', 'role', 'distinctive', 'contribution', 'results'] as const) expect(new Set(real.map(p => storyOf(p)[key])).size, key).toBeGreaterThanOrEqual(key === 'role' ? 9 : real.length);
  expect(new Set(real.map(p => storyOf(p).seo.title)).size).toBe(real.length); between(biography.join(' '), 100, 180, 'biography, introduction'); for (const c of chapters) between([c.lead, ...c.text, c.closing].join(' '), 130, 220, `biography, chapter ${c.number}`);
});
// Names that must stay off the site are passed at run time, never written here: PRIVATE_TERMS="name one,name two".
const privateTerms = (process.env.PRIVATE_TERMS ?? '').split(',').filter(Boolean).map(term => new RegExp(term.trim(), 'i'));
test('claims: only confirmed roles, nothing invented', async ({ page }) => {
  test.setTimeout(90000);
  for (const route of routes) { await page.goto(route); const text = await page.locator('body').evaluate(b => `${b.textContent} ${document.title} ${[...document.querySelectorAll('meta[content],[alt],[aria-label],[title]')].map(e => ['content', 'alt', 'aria-label', 'title'].map(k => e.getAttribute(k) ?? '').join(' ')).join(' ')}`); for (const wrong of [/\bTEDx?\b/, ...privateTerms, /(back (in|to)|return\w* to|moved (back )?to) France|from France\.|France · working/i, /Stanford (GSB|MBA)/i, /award[- ]winning/i, /groundbreaking|revolutionary|cutting-edge/i, /\bCEO\b/, /access code/i, /coral-owl/]) expect(wrong.test(text), `${route} ${wrong}`).toBeFalsy(); }
  await page.goto('/about'); const about = (await page.locator('main').innerText()).replace(/\s+/g, ' ');
  for (const part of [fields, positioning, ...biography, ...chapters.flatMap(c => [c.title, c.role, c.when, c.lead, ...c.text, ...c.areas.flatMap(a => [a.title, a.text]), c.closing]), ...journey.flatMap(m => [m.title, m.text]), ...[...recognition, ...contributions].flatMap(r => [r.name, r.role, r.text]), ...convictions.flatMap(c => [c.title, c.text])]) expect(about, part.slice(0, 40)).toContain(part.replace(/\s+/g, ' '));
});
test('links that leave the portfolio open a new tab and say so', async ({ page }) => {
  test.setTimeout(90000);
  for (const route of routes) { await page.goto(route); const faults = await page.locator('a[href^="http"]').evaluateAll(all => all.filter(a => { const link = a as HTMLAnchorElement; return new URL(link.href).origin !== location.origin && (link.target !== '_blank' || !/noopener/.test(link.rel) || !/new tab/.test((link.getAttribute('aria-label') ?? '') + link.textContent)); }).map(a => (a as HTMLAnchorElement).href)); expect(faults, route).toEqual([]); }
});
test('scrolling a page leaves nothing hidden', async ({ page }) => {
  for (const route of ['/', '/about', '/work/amidonia']) {
    await page.goto(route); await page.waitForTimeout(500); await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += innerHeight * .6) { scrollTo({ top: y, behavior: 'instant' }); await new Promise(r => setTimeout(r, 130)); } }); await page.waitForTimeout(1600);
    expect(await page.locator('[data-rise],[data-lines]').evaluateAll(all => all.filter(e => Number(getComputedStyle(e).opacity) < 1 || (getComputedStyle(e).clipPath !== 'none')).map(e => e.textContent?.slice(0, 40)))).toEqual([]);
  }
});

test('paused projects: absent everywhere, and their old links lead somewhere sensible', async ({ page, request }) => {
  test.skip(!pausedProjects.length, 'No project is paused.');
  const sitemap = await (await request.get('/sitemap.xml')).text(), scripts = new Set<string>();
  for (const p of pausedProjects) { expect((await request.get(`/work/${p.slug}`)).status()).toBe(404); expect(sitemap).not.toContain(p.slug); }
  for (const route of routes) {
    const html = await (await request.get(route)).text(); for (const [, src] of html.matchAll(/src="(\/_next\/[^"]+\.js)"/g)) scripts.add(src);
    for (const p of pausedProjects) { expect(html.includes(p.name), `${route} names ${p.name}`).toBeFalsy(); expect(html.includes(p.slug), `${route} links ${p.slug}`).toBeFalsy(); }
  }
  for (const src of scripts) { const code = await (await request.get(src)).text(); for (const p of pausedProjects) expect(code.includes(p.name) || code.includes(storyOf(p).pitch), `${src} carries ${p.name}`).toBeFalsy(); }
  for (const p of pausedProjects) { await page.goto('about:blank'); await page.goto(`/#project-${p.slug}`); await expect(page.locator('.stage')).toHaveAttribute('data-kind', 'threshold'); await expect(page.locator('.stage a[href^="#project-"]')).toHaveCount(projects.length); }
});
