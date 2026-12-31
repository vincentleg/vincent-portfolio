// node scripts/forge/index.mjs [ship|hull|plating|rocks|bridge|pilot] — rebuilds public/universe/models.
import { existsSync } from 'node:fs';
const want = process.argv.slice(2), all = !want.length, run = n => all || want.includes(n);
if (run('ship')) { const { forgeShip, LEVELS } = await import('./ship.mjs'); for (const level of Object.keys(LEVELS)) if (!process.env.LEVEL || process.env.LEVEL === level) await forgeShip(level); }
if (run('hull')) { const { forgeHull, LEVELS } = await import('./hull.mjs'); for (const level of Object.keys(LEVELS)) await forgeHull(level); }
if (run('plating')) await (await import('./plating.mjs')).default();
if (run('rocks')) await (await import('./rocks.mjs')).forgeRocks();
for (const n of ['bridge', 'pilot']) if (run(n) && existsSync(new URL(`./${n}.mjs`, import.meta.url))) await (await import(`./${n}.mjs`)).default();
