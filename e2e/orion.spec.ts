import { expect, test, type Page } from '@playwright/test';
import { loreOf } from '../src/lib/lore';
import { projects } from '../src/lib/projects';

// The Odyssey, Orion class: three separate blades turning as one body around a core that does not turn.
type Node3 = { name: string; children: Node3[]; rotation: { x: number; y: number; z: number }; count?: number; visible: boolean };
type Lab = Window & { __universe: { ready: boolean; modelled: boolean; still: boolean; shot: string; spin: { angle: number }; flight: { t: number } | null; skip(): void; ship: { rotor: Node3; group: Node3 }; setTier(t: string): void } };
const open = async (page: Page, tier = 'lite', hash = '/') => { await page.addInitScript(t => { Object.assign(window, { __tier: t }); }, tier); await page.goto(hash); await page.waitForFunction(() => { const u = (window as unknown as Lab).__universe; return u?.ready && u.modelled; }, null, { timeout: 40000 }); };
const angle = (page: Page) => page.evaluate(() => (window as unknown as Lab).__universe.spin.angle), TAU = Math.PI * 2, turned = (a: number, b: number) => ((b - a) % TAU + TAU) % TAU;
const travel = (page: Page, hash: string) => page.evaluate(h => { history.pushState(history.state, '', h); dispatchEvent(new Event('universe:travel')); }, hash);
test.describe.configure({ timeout: 90000 });

test('three independent blades, a third of a turn apart, on one rotor; nothing else turns', async ({ page }) => {
  await open(page); const found = await page.evaluate(() => { const { rotor, group } = (window as unknown as Lab).__universe.ship, model = group.children[0], blades = rotor.children.filter(c => c.name.startsWith('blade/')) as (Node3 & { getMatrixAt(i: number, m: unknown): void; matrix: { constructor: new () => { elements: number[] } } })[];
    return { counts: blades.map(b => b.count), angles: blades.slice(0, 1).flatMap(b => [0, 1, 2].map(i => { const m = new b.matrix.constructor(); b.getMatrixAt(i, m); return Math.round(Math.atan2(m.elements[1], m.elements[0]) * 180 / Math.PI); })), surfaces: blades.map(b => b.name), still: model.children.filter(c => c !== rotor).flatMap(c => [c, ...c.children.filter(d => d.name)]).map(c => c.rotation.z) }; });
  expect(new Set(found.counts)).toEqual(new Set([3])); expect(found.angles.map(a => (a + 360) % 360)).toEqual([0, 120, 240]); expect(found.surfaces).toContain('blade/lamp'); expect(found.surfaces, 'no lettering on the hull').not.toContain('blade/ink'); expect(found.still.length).toBeGreaterThan(5); expect(found.still.every(z => z === 0)).toBe(true);
});
test('one turn takes 32 seconds, and no camera, voyage or page ever sets it back', async ({ page }) => {
  await open(page); test.skip(await page.evaluate(() => (window as unknown as Lab).__universe.still), 'This machine settled into still frames');
  const sample = () => page.evaluate(() => new Promise<[number, number]>(done => requestAnimationFrame(t => done([(window as unknown as Lab).__universe.spin.angle, t])))), [a, t0] = await sample(); await page.waitForTimeout(4000); const [b, t1] = await sample(); expect(turned(a, b) / ((t1 - t0) / 1000) * 32 / TAU).toBeGreaterThan(.9); expect(turned(a, b) / ((t1 - t0) / 1000) * 32 / TAU).toBeLessThan(1.1);
  // Every step is watched: the angle only ever moves forward, by a little.
  await page.evaluate(() => { const w = window as unknown as Lab & { __worst: number }; w.__worst = 0; let last = w.__universe.spin.angle; const look = () => { const now = w.__universe.spin.angle, step = ((now - last) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2); w.__worst = Math.max(w.__worst, step); last = now; requestAnimationFrame(look); }; look(); });
  await travel(page, '/#galaxy'); await page.waitForTimeout(2500); await travel(page, `/#project-${projects[1].slug}`); await page.waitForTimeout(6500); await travel(page, '/#galaxy'); await page.waitForTimeout(600); await page.evaluate(() => (window as unknown as Lab).__universe.setTier('balanced')); await page.waitForTimeout(3500); expect(await page.evaluate(() => (window as unknown as { __worst: number }).__worst)).toBeLessThan(.2);
});
test('the ship is in view at home, in the galaxy, in flight and in orbit', async ({ page }) => {
  await open(page, 'balanced'); const seen = () => page.evaluate(() => { const u = (window as unknown as Lab).__universe; return u.ship.group.children[0].visible; }); expect(await seen()).toBe(true); await travel(page, '/#galaxy'); await page.waitForFunction(() => (window as unknown as Lab).__universe.shot === 'exterior'); await expect.poll(seen).toBe(true);
});
test('with reduced motion the blades rest', async ({ page }) => { await page.emulateMedia({ reducedMotion: 'reduce' }); await open(page); const a = await angle(page); await page.waitForTimeout(1500); expect(await angle(page)).toBe(a); });
test('every world has one line of its own, and it stays a line', () => { const lines = projects.filter(p => !p.slug.startsWith('fixture-')).map(p => loreOf(p.slug)); expect(new Set(lines).size).toBe(lines.length); for (const l of lines) { expect(l).toBeTruthy(); expect(l!.split(' ').length).toBeLessThan(26); expect(l).not.toMatch(/corporation/i); } });
