# Living Galaxy (V10) — integration plan

V10 is not released. The stable site on `main` keeps the CSS galaxy.

## Where the work lives (local branches of the main checkout)

| Reference | Content |
| --- | --- |
| `feature/portfolio-v10-living-galaxy` (`195e043`) | The three original V10 commits, untouched. |
| `backup/v10-living-galaxy-2026-12-26` | Annotated tag on the same commit. |
| `integration/v10-living-galaxy` | V10 merged with the stable version: 12 projects, Next.js 16.5.3, private-repository links. |

## Differences from the stable version

V10 replaces the orbiting CSS planets with a perspective WebGL scene (`orbital-scene.tsx`, `galaxy-3d.ts`), a new hero with a focus panel, and its own tests. Project data, case studies and media are shared.

## Conflicts and how they were resolved

| File | Resolution |
| --- | --- |
| `src/components/hero.tsx` | V10 version. |
| `src/app/globals.css` | V10 block kept; the compact CSS ring and offset-path fix only concern the stable galaxy. |
| `e2e/galaxy-v7.spec.ts` | Deleted, as in V10. |
| `e2e/portfolio.spec.ts`, `e2e/scale.spec.ts` | V10 selectors, counts derived from the project data. |
| `src/lib/galaxy-3d.ts` | No Git conflict, but colors were assigned by list position: new projects would have recolored the others. Colors are now keyed by slug and placeholder orbits start after the last project. |

## Release path

1. On `integration/v10-living-galaxy`, run `git merge main`.
2. Run `npm ci`, `npm run build`, `npm run typecheck` and `npx playwright test`.
3. Review the scene at 1440, 390 and 360 px, on a real phone as well.
4. Publish a preview with `vercel deploy`, then merge into `main` and run `vercel deploy --prod`. Pushing to GitHub does not deploy.
