# V12.1: Beyond the Galaxy

Branch `feature/v12-1-beyond-the-galaxy`, from V12 (`3e3b04d`, local tag `backup/v12-production-2026-12-27`).

- **Content:** `stories.ts` (pitch 8 to 15 words, summary 40 to 70, overview 100 to 180, role, solution, results, SEO) and `profile.ts`. A project without a story still renders from its basic data.
- **About:** introduction, journey at a glance, then five chapters (infrastructure, Silicon Valley, CORE, recognition, convictions). Former employers are described, never named.
- **Arrival panel:** complete on wide screens; on phones the summary opens on request so the planet stays visible.
- **Project page:** overview, challenge, role, solution, images, design and development, results, evidence (folded), links, ways back, neighbours.
- **Navigation:** `Out` marks every link that leaves the site (arrow, new tab, `noopener`). Each project page offers planet, galaxy and home. The store keeps `last`, so the galaxy marks the world just visited.
- **Removed:** the bottom progress bar, its styles, the `--voyage` property, and the `leg` and `origin` states. A small Skip button remains.
- **Scene:** airglow above the atmospheres, a ring of light when a world is chosen, cabin lamps that rise on boarding, different cloud position over CORE.
- **Motion:** `motion.tsx` handles headings (`data-lines`), blocks (`data-rise`), images, and the About timeline. Elements already on screen are never hidden; scrolling is never altered; reduced motion turns it off.

Publishing: merge into `main`, push, then `vercel deploy --prod` from that commit. Approved by Vincent on December 27, 2026.

Names that must stay off the site are not written in the repository. To check for them, run the tests with `PRIVATE_TERMS="name one,name two"`.
