import { test, expect, type Page } from '@playwright/test';
import { projects } from '../src/lib/projects';
// Expectations come from the same data as the build: the authored projects, or N with NEXT_PUBLIC_PORTFOLIO_FIXTURES=N.
const total = projects.length;
const fixtures = projects.some(p => p.slug.startsWith('fixture-project-'));
type Box = { x: number; y: number; width: number; height: number };
const overlap = (a: Box, b: Box) => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
const noOverflow = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1);

/** Visible pieces of each project in the galaxy: its planet and its label. */
const galaxyPieces = (page: Page) => page.locator('.galaxy-project').evaluateAll(els => els.map(e => ({
  name: e.getAttribute('aria-label') ?? '',
  boxes: [...e.children].map(child => { const r = child.getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; }),
})));
async function expectNoCollision(page: Page, context: string) {
  const nodes = await galaxyPieces(page);
  for (let i = 0; i < nodes.length; i++) for (let j = i + 1; j < nodes.length; j++)
    expect(nodes[i].boxes.some(a => nodes[j].boxes.some(b => overlap(a, b))), `${nodes[i].name} and ${nodes[j].name} collide (${context})`).toBeFalsy();
}

test('scale: every project renders without overlap or overflow', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/work'); expect(await noOverflow(page)).toBeTruthy(); await expect(page.locator('.work-tile')).toHaveCount(total);
  await page.goto('/'); expect(await noOverflow(page)).toBeTruthy(); await expect(page.locator('.project-chapter')).toHaveCount(total);
  await expect(page.locator('.galaxy-project')).toHaveCount(total);
  await expectNoCollision(page, 'static');
});

test('phone galaxy: planets stay apart, in view and usable at 390 and 360 px', async ({ page, isMobile }) => {
  test.skip(!isMobile || fixtures, 'Phone layout of the authored projects.');
  for (const width of [390, 360]) {
    await page.setViewportSize({ width, height: 844 });
    await page.goto('/');
    await expectNoCollision(page, `${width}px`);
    await page.locator('.galaxy-viewport').scrollIntoViewIfNeeded();
    for (const name of ['CORE', 'Responsive Utility', 'AMIDONIA']) {
      const node = page.locator(`.galaxy-project[aria-label="${name}"]`);
      const area = (await page.locator('.galaxy-viewport').boundingBox())!, box = (await node.boundingBox())!;
      expect(box.x).toBeGreaterThanOrEqual(0); expect(box.x + box.width).toBeLessThanOrEqual(width);
      expect(box.y).toBeGreaterThanOrEqual(area.y - 1); expect(box.y + box.height).toBeLessThanOrEqual(area.y + area.height + 1);
      await node.tap();
      await expect(page.locator('.galaxy-preview')).toContainText(name);
      await page.keyboard.press('Escape');
    }
  }
});

test('moving galaxy: planets never meet during a full orbit', async ({ page, isMobile }) => {
  test.skip(isMobile || fixtures, 'The galaxy only orbits on wide layouts.');
  await page.goto('/');
  for (let step = 0; step < 24; step++) {
    await page.locator('.galaxy-project').evaluateAll((els, fraction) => els.forEach(e => { const a = e.getAnimations()[0]; a.pause(); a.currentTime = fraction * Number(a.effect!.getTiming().duration); }), step / 24);
    await expectNoCollision(page, `orbit ${step}/24`);
  }
});

test('keyboard: index rows drive the preview stage; filters narrow the work grid', async ({ page, isMobile }) => {
  await page.goto('/');
  const rows = page.locator('.pindex-row'); await rows.first().focus(); await page.keyboard.press('Tab');
  await expect(rows.nth(1)).toBeFocused();
  if (!isMobile) await expect(rows.nth(1)).toHaveClass(/on/);
  await page.goto('/work');
  const chips = page.locator('.work-tools .chips button'); const n = await chips.count();
  for (let i = 1; i < n; i++) { await chips.nth(i).focus(); await page.keyboard.press('Enter'); await expect(chips.nth(i)).toHaveAttribute('aria-pressed', 'true'); const count = Number(await chips.nth(i).locator('span').innerText()); await expect(page.locator('.work-tile')).toHaveCount(count); }
  await page.locator('.work-order select').selectOption('oldest'); await expect(page.locator('.work-tile').first()).toBeVisible();
});

test('fixtures are present only when explicitly enabled', async ({ page }) => {
  for (const route of ['/', '/work']) { await page.goto(route); await expect(page.getByText(/Fixture Project/).first()).toHaveCount(fixtures ? 1 : 0); }
  if (fixtures) { const r = await page.goto(`/work/${projects[total - 1].slug}`); expect(r?.status()).toBe(200); await expect(page.locator('.case-hero .signature svg')).toBeVisible(); }
});
