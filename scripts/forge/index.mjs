// node scripts/forge/index.mjs [ship|rocks|bridge|pilot] — rebuilds public/universe/models.
import { existsSync } from 'node:fs';
const want = process.argv.slice(2), all = !want.length, run = n => all || want.includes(n);
if (run('ship')) { const { forgeShip } = await import('./ship.mjs'); await forgeShip('ship', 1); await forgeShip('ship-low', .42); }
if (run('rocks')) await (await import('./rocks.mjs')).forgeRocks();
for (const n of ['bridge', 'pilot']) if (run(n) && existsSync(new URL(`./${n}.mjs`, import.meta.url))) await (await import(`./${n}.mjs`)).default();
