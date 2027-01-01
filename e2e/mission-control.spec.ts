import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { blueprints, courseOf, courses } from '../src/lib/blueprints';
import { readFeed } from '../src/lib/feed';
import { articles, selected, themes } from '../src/lib/notebook';
import { creditsOf } from '../src/lib/credits';
import { destinationPosition } from '../src/universe/layout';
import bundle from '../src/universe/bundle.json';
import { projects, siteOrigin as origin } from '../src/lib/projects';


test('the first picture is there before any 3D, and stays when 3D cannot run', async ({ page }) => {
  await page.addInitScript(() => { HTMLCanvasElement.prototype.getContext = () => null; });
  for (const [route, picture] of [['/', 'poster-ship'], ['/#galaxy', 'poster-galaxy'], ['/#project-core', 'worlds/core'], ['/work/core', 'worlds/core'], ['/about', 'poster-ship']]) {
    await page.goto('about:blank'); await page.goto(route); const image = await page.locator('.universe').evaluate(e => getComputedStyle(e, '::after').backgroundImage); expect(image, route).toContain(picture);
    for (const [, url] of image.matchAll(/url\("(http[^"]+)"\)/g)) expect((await page.request.get(url)).status(), url).toBe(200);
  }
});
test('a link to the galaxy never flashes the home title, and Explore is not lit on the home page', async ({ page }) => {
  await page.addInitScript(() => { (window as unknown as { seen: string[] }).seen = []; new MutationObserver(() => { const h = document.querySelector('.threshold'); if (h && !document.documentElement.hasAttribute('data-live')) (window as unknown as { seen: string[] }).seen.push(getComputedStyle(h).visibility); }).observe(document, { childList: true, subtree: true }); });
  await page.goto('/#galaxy'); await expect(page.locator('html')).toHaveAttribute('data-at', 'galaxy'); await expect(page.locator('html')).toHaveAttribute('data-live', ''); expect(await page.evaluate(() => (window as unknown as { seen: string[] }).seen)).not.toContain('visible');
  await page.goto('about:blank'); await page.goto('/'); await expect(page.locator('html')).toHaveAttribute('data-live', ''); await expect(page.locator('.site-header nav a', { hasText: 'Explore' }).first()).not.toHaveAttribute('aria-current');
});
test('Mission Control: courses, search, keyboard and departure', async ({ page }) => {
  await page.goto('/#galaxy'); const open = (course?: string) => page.evaluate(c => dispatchEvent(new CustomEvent('universe:chart', { detail: c })), course), panel = page.getByRole('dialog', { name: 'Mission Control' }), worlds = panel.locator('.mission-list [data-slug]');
  await expect(page.locator('html')).toHaveAttribute('data-live', ''); await open(); await expect(panel).toBeVisible(); await expect(worlds).toHaveCount(projects.length); await expect(panel.locator('.chart-world')).toHaveCount(projects.length);
  for (const c of courses) { const members = projects.filter(p => courseOf(p) === c.id); await panel.getByRole('button', { name: c.title }).click(); await expect(worlds).toHaveCount(members.length); expect(await worlds.evaluateAll(all => all.map(e => (e as HTMLElement).dataset.slug))).toEqual(members.map(p => p.slug)); }
  await panel.getByRole('button', { name: /^All destinations/ }).click(); const search = panel.getByRole('searchbox'); await search.fill('mongodb'); await expect(worlds.first()).toHaveAttribute('data-slug', 'red-queen'); await search.fill('zzzz'); await expect(panel.getByText('No project matches this search.')).toBeVisible(); await panel.getByRole('button', { name: 'Show all destinations' }).click(); await expect(worlds).toHaveCount(projects.length);
  await search.fill('steward'); await expect(panel.locator('.mission-file h3')).toHaveText('Steward'); await expect(panel.getByRole('link', { name: 'Open the mission report' })).toHaveAttribute('href', '/work/steward'); await search.press('Enter'); await expect(panel).toBeHidden(); await expect(page).toHaveURL(/#project-steward$/); await expect(page.locator('.arrival h2')).toHaveText('Steward');
  await open(); await worlds.first().focus(); await page.keyboard.press('ArrowDown'); await expect(panel.locator('.mission-list [aria-pressed=true]')).toBeFocused(); expect(await page.evaluate(() => document.querySelector('.mission')!.scrollWidth <= document.querySelector('.mission')!.clientWidth + 1)).toBe(true);
  const { violations } = await new AxeBuilder({ page }).include('.mission').withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze(); expect(violations.map(v => `${v.id}: ${v.nodes[0].target}`)).toEqual([]);
});
test('every project explains who does what, its difficult choices and its limits', async ({ page }) => {
  for (const p of projects.filter(p => blueprints[p.slug])) { const plan = blueprints[p.slug]; await page.goto(`/work/${p.slug}`); await expect(page.locator('.blueprint-parts li')).toHaveCount(plan.parts.length); const text = await page.locator('article').innerText(); for (const part of [...plan.parts.map(x => x.text), ...plan.choices.flatMap(c => [c.problem, c.choice]), ...plan.limits]) expect(text, p.slug).toContain(part); }
});
test('structured data matches the pages', async ({ page }) => {
  const nodes = async (route: string) => { await page.goto(route); const raw = await page.locator('script[type="application/ld+json"]').allTextContents(); expect(raw, route).toHaveLength(1); return JSON.parse(raw[0])['@graph'] as Record<string, never>[]; }, type = (all: Record<string, unknown>[], t: string) => all.find(n => n['@type'] === t) as never as Record<string, string & Record<string, string> & Record<string, string>[]>;
  const home = await nodes('/'); expect(type(home, 'Person').name).toBe('Vincent Leguide'); expect(type(home, 'WebSite').url).toBe(origin); for (const r of ['/about', '/profile']) expect(type(await nodes(r), 'ProfilePage').mainEntity.name).toBe('Vincent Leguide');
  for (const p of projects.slice(0, 12)) { const all = await nodes(`/work/${p.slug}`), work = type(all, p.kind === 'media' ? 'Blog' : 'CreativeWork'); expect(work.name).toBe(p.name); expect(type(all, 'BreadcrumbList').itemListElement).toHaveLength(3); if (p.group === 'Web & commerce') { expect(work.creator, p.slug).toBeUndefined(); expect(work.author, p.slug).toBeUndefined(); } expect(JSON.stringify(all)).not.toMatch(/aggregateRating|"review"|"offers"|"award"/); }
});
test('share pictures are distinct, complete and the right size', async ({ page }) => {
  const seen = new Set<string>(); for (const route of ['/', '/about', '/profile', ...projects.filter(p => blueprints[p.slug]).map(p => `/work/${p.slug}`)]) { await page.goto(route); const url = await page.locator('meta[property="og:image"]').first().getAttribute('content'); expect(url, route).toContain(origin); await expect(page.locator('meta[property="og:image:width"]').first(), route).toHaveAttribute('content', '1200'); const answer = await page.request.get(url!.replace(origin, '')); expect(answer.status(), route).toBe(200); const body = await answer.body(); expect(body.length).toBeGreaterThan(30000); seen.add(body.subarray(2000, 2400).toString('hex') + body.length); }
  expect(seen.size).toBe(2 + projects.filter(p => blueprints[p.slug]).length);
});
test('the publication feed gives titles, dates and links, and never the author', () => {
  const xml = `<rss><channel>${[1, 2, 3].map(i => `<item><title>Note &#8217;${i}&#8217; &amp; more</title><link>https://notebookfromthevalley.com/note-${i}/</link><dc:creator><![CDATA[someone@example.test]]></dc:creator><pubDate>Mon, 0${i} Jun 2026 08:00:00 +0000</pubDate><description><![CDATA[<p>Text ${i} ${'word '.repeat(60)}</p>]]></description></item>`).join('')}<item><title>Elsewhere</title><link>https://example.test/x</link><pubDate>Mon, 08 Jun 2026 08:00:00 +0000</pubDate></item></channel></rss>`, found = readFeed(xml, 5);
  expect(found.map(f => f.title)).toEqual(['Note ’3’ & more', 'Note ’2’ & more', 'Note ’1’ & more']); expect(found[0].date).toBe('2026-06-03'); expect(found[0].excerpt.length).toBeLessThan(155); expect(JSON.stringify(found)).not.toContain('@');
});
test('pages read without JavaScript', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false }), page = await context.newPage();
  for (const route of ['/', '/profile', '/about', '/work', '/work/core', '/odyssey']) { await page.goto(route); await expect(page.locator('h1').first(), route).toBeVisible(); const hidden = await page.locator('main p, main h2, main h3').evaluateAll(all => all.filter(e => !e.closest('.stage') && getComputedStyle(e).opacity === '0').length); expect(hidden, route).toBe(0); } await context.close();
});
test('the profile answers the essential questions on one page', async ({ page }) => {
  await page.goto('/profile'); for (const name of ['Three areas of work', 'Experience', 'Expertise, and where it comes from', 'Selected projects', 'Judging, fellowship and education']) await expect(page.getByRole('heading', { name })).toBeVisible(); for (const href of await page.locator('.brief a[href^="/"]').evaluateAll(all => all.map(a => a.getAttribute('href')!))) { const [path, id] = href.split('#'), answer = await page.request.get(path); expect(answer.status(), href).toBe(200); if (id) expect(await answer.text(), href).toContain(`id="${id}"`); }
});
test('the galaxy is complete before its details have arrived, and still completes without the shared picture', async ({ page }) => {
  test.setTimeout(120000);
  // Everything heavy is held back, as on a poor connection: only the small picture of all the worlds gets through.
  await page.addInitScript(() => { Object.assign(window, { __tier: 'lite' }); }); let held = true; const waiting: (() => void)[] = [];
  await page.route(/planets\/(?!all-).*\.avif|\.glb|milky-way-(2048|4096)/, async route => { if (held) await new Promise<void>(done => waiting.push(done)); await route.continue().catch(() => {}); });
  type Lab = { __universe?: { ready: boolean; sites: { slug: string; planet: unknown; coarse: boolean }[] } }; const worlds = (fine = false) => page.evaluate(fine => { const u = (window as unknown as Lab).__universe; return u?.ready ? u.sites.filter(s => s.planet && (!fine || !s.coarse)).length : -1; }, fine);
  const drawn = projects.filter(p => bundle.slugs.includes(p.slug)).length; test.skip(drawn !== projects.length, 'Fixture projects have no painted world.');
  await page.goto('/#galaxy'); await expect.poll(() => worlds(), { timeout: 30000 }).toBe(projects.length); expect(await worlds(true)).toBe(0); await expect(page.locator('.orbit-name[data-placed]')).toHaveCount(projects.length);
  held = false; waiting.forEach(go => go()); const software = await page.evaluate(() => (window as unknown as { __universe: { software: boolean } }).__universe.software);
  // Without a graphics card only the world being visited is sharpened; with one, all of them are.
  if (software) { const { slug } = projects[1]; await page.evaluate(s => { history.pushState(history.state, '', `/#project-${s}`); dispatchEvent(new Event('universe:travel')); }, slug); await expect.poll(() => page.evaluate(s => (window as unknown as Lab).__universe!.sites.find(x => x.slug === s)!.coarse, slug), { timeout: 45000 }).toBe(false); } else await expect.poll(() => worlds(true), { timeout: 45000 }).toBe(projects.length);
  await page.goto('about:blank'); await page.route(/planets\/all-/, route => route.abort()); await page.goto('/#galaxy'); await expect.poll(() => worlds(), { timeout: 45000 }).toBe(projects.length);
});
test('Mission Control opens from plain HTML, before any script has arrived', async ({ page }) => {
  let held = true; const waiting: (() => void)[] = []; await page.route(/_next\/static\/chunks/, async route => { if (held) await new Promise<void>(done => waiting.push(done)); await route.continue().catch(() => {}); });
  await page.goto('/#galaxy', { waitUntil: 'commit' }); const button = page.locator('[data-mission]:visible').first(), panel = page.locator('dialog.mission'); await button.click(); await expect(panel).toBeVisible(); await expect(panel.locator('.mission-list [data-slug]')).toHaveCount(projects.length); await expect(panel.locator('.mission-actions a')).toHaveCount(2);
  await panel.locator('[data-mission-close]').click(); await expect(panel).toBeHidden(); await button.click(); const third = projects[2]; await panel.locator(`[data-slug="${third.slug}"]`).click();
  held = false; waiting.forEach(go => go()); await expect(panel.locator('.mission-file h3')).toHaveText(third.name); await expect(panel).toBeVisible(); await panel.locator('[data-mission-close]').click(); await expect(panel).toBeHidden();
});
test('the waiting picture fills the screen, and no page or feed text carries an email address', async ({ page, request }) => {
  await page.addInitScript(() => { HTMLCanvasElement.prototype.getContext = () => null; }); for (const route of ['/', '/#galaxy']) { await page.goto('about:blank'); await page.goto(route); const style = await page.locator('.universe').evaluate(e => { const s = getComputedStyle(e, '::after'); return [s.backgroundSize, s.backgroundPosition, s.backgroundImage.split('url(').length - 1]; }); expect(style).toEqual(['cover, cover', '50% 50%, 50% 50%', 2]); }
  const pages = [...(await (await request.get('/sitemap.xml')).text()).matchAll(/<loc>([^<]+)/g)].map(m => new URL(m[1]).pathname); expect(pages.length).toBe(projects.length + 4); expect(pages).not.toContain('/profile');
  for (const path of [...pages, '/sitemap.xml', '/robots.txt']) for (const headers of [undefined, { RSC: '1' }]) expect((await (await request.get(path, { headers })).text()).match(/[\w.+-]+@[\w-]+\.(com|net|org|fr|io|test)\b/g), path).toBeNull();
  const item = '<item><title>By someone@example.test</title><link>https://notebookfromthevalley.com/a/</link><dc:creator>someone@example.test</dc:creator><pubDate>Mon, 01 Jun 2026 08:00:00 +0000</pubDate><description>Write to someone@example.test today</description></item>'; expect(JSON.stringify(readFeed(item, 1))).not.toContain('@');
});
test('field notes list only attendance that is documented', async ({ page }) => {
  await page.goto('/about'); const notes = page.locator('#field-notes'); await expect(notes).toContainText('NVIDIA GTC'); await expect(notes.locator('li', { hasText: 'CES 2026' })).toContainText('Exhibitor'); await expect(notes.locator('li', { hasText: 'Palo Alto' })).toContainText('Speaker'); await expect(notes).not.toContainText(/Google I\/O|Dell Technologies/);
});

test('the home page shows the chosen articles, and every selected article has been fetched', async ({ page }) => {
  await page.goto('/'); const shown = page.locator('.writing-list a'); await expect(shown).toHaveCount(selected.length); expect(await shown.evaluateAll(all => all.map(a => new URL((a as HTMLAnchorElement).href).pathname))).toEqual(selected.map(a => `/${a.slug}/`));
  expect(themes.flatMap(t => t.articles).every(a => articles.includes(a) && a.title && /^\d{4}-\d\d-\d\d$/.test(a.date))).toBe(true);
});
test('every project says who did what, and what is still experimental', async ({ page }) => {
  for (const p of projects.filter(p => blueprints[p.slug])) { const c = creditsOf(p.slug)!; expect(c, p.slug).toBeTruthy(); await page.goto(`/work/${p.slug}`); const text = await page.locator('.credits').innerText(); for (const part of [c.mine, c.works, c.experimental, c.assisted, c.others].filter(Boolean)) expect(text, p.slug).toContain(part!); }
});
test('a new project finds its place: no galaxy needs manual positions', () => {
  const closest = (count: number, portrait: boolean) => { const all = Array.from({ length: count }, (_, i) => destinationPosition(i, count, portrait)); return Math.min(...all.flatMap((a, i) => all.slice(0, i).map(b => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])))); };
  for (const portrait of [false, true]) for (const count of [5, 10, 12, 13, 14, 16, 20]) expect(closest(count, portrait), `${count} ${portrait}`).toBeGreaterThan(5.2);
});
test('the page about the site is reachable from every footer, and is not a world', async ({ page }) => {
  await page.goto('/'); await page.locator('.footer-bottom').getByRole('link', { name: 'How this site was made' }).click(); await expect(page).toHaveURL(/\/odyssey$/); await expect(page.getByRole('heading', { level: 1 })).toHaveText('The Odyssey, from the inside.'); await expect(page.locator('.making-ships img')).toHaveCount(4); expect(projects.some(p => p.slug === 'odyssey')).toBe(false);
});
