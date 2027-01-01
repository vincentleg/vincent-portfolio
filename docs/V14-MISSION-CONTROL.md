# V14 — The Odyssey: Mission Control

Branch `feature/v14-mission-control`, started from production commit `44cf0fa` (V13, tag `backup/v13-production-2026-12-27`).

## Audit of V13, and what was done
| Found | Priority | Done |
| --- | --- | --- |
| Almost black screen for about 11 s on a slow phone, until every 3D model had arrived | High | First picture from our own scene, visible before any script; models no longer hold the view |
| `/#galaxy` and `/#project-…` first painted the home title | High | The address is read before the first paint (`src/universe/locate.ts`) |
| Without a graphics card, unseen frames and a shader rehearsal froze the page | High | Nothing is drawn before the scene is ready; no rehearsal on software renderers |
| A disposed material could throw while compiling (WebKit) | Medium | Pending compilations forget disposed materials |
| "Explore" lit on the home page; arrival subtitle after Skip; camera and sound buttons over planets on phones | Medium | Fixed |
| Star chart was a plain list | Medium | Mission Control |
| Generic workflow diagrams | Medium | Who-does-what blueprints for every project |
| Structured data on the home page only, text-only share images, fixed article counters, old sitemap date | Medium | Fixed |
| Case-study links overflowed beyond 3000 px | Low | Fixed |
| No Content-Security-Policy | Low | Added |

## Where things live
- `src/lib/blueprints.ts`: goal, steps with their actor (person, model, code, data), choices and limits of each project; guided courses. A project without a blueprint still works, with its simple flow.
- `src/components/star-chart.tsx`: Mission Control. Opens anywhere with the `universe:chart` event, optionally with a course id.
- `src/app/profile`: the two-minute profile. It reuses `profile.ts`, `expertise.ts` and `projects.ts`; there is no second copy of the biography. It prints cleanly.
- `src/lib/field-notes.ts`: events, always with the role held.
- `src/lib/latest.ts`: three recent articles, refreshed daily from the publication's feed, with the reviewed list as fallback. Author fields of the feed are never read.
- `src/lib/schema.ts`: Person, WebSite, ProfilePage, BreadcrumbList, CreativeWork and Blog. Client work names Vincent as contributor. SoftwareApplication is not used: the prototypes are not commercial applications.
- `src/app/mission.css`: V14 styles.

After changing a planet or the number of projects: build, start on port 3112, then run `scripts/paint-planets.mjs <slug>`, `scripts/capture-worlds.mjs <slug>`, `scripts/capture-posters.mjs` and `scripts/social-images.mjs`. All accept `BASE_URL`.

## Studied and rejected
- **Recorded voice.** macOS voices do not come with a clear right to redistribute, and good synthetic voices need a paid or external service. The device voice stays; each world gained its own chord.
- **Map of events.** Almost every place is in the Bay Area or Las Vegas; a map would add decoration, not information. Two lists with roles read better.
- **Lightning and storms.** Rapid flashes are uncomfortable and sometimes dangerous.
- **Slow zoom on the first picture.** Tested, then removed: it consumed the processor exactly when the 3D needed it.
- **Contact form.** It needs an approved address, a sending service and spam protection.
- **Downloadable CV.** Waits for a version approved by Vincent.
- **SoftwareApplication markup, ratings, skill percentages.** Nothing verifiable to put in them.
- **Description of the new Notebook site.** Its redesign is not officially published yet.

## Audience measurement: prepared, switched off
`src/components/signals.tsx` can report pages, voyages, skips, camera and quality changes, outbound hosts and 3D start time, without cookies or identifiers, and leaves out visitors who ask not to be tracked. It is not loaded unless `NEXT_PUBLIC_SIGNALS_URL` is set at build time. It needs an address on this site that receives the reports (the security policy blocks other hosts). Vercel Web Analytics is the simplest alternative; it must be enabled in the dashboard, and its plan limits checked first.

## Search engines
1. Google Search Console: add a **Domain** property for `vincentleguide.com`. It asks for a TXT record in the Hostinger DNS; add it without touching the existing records.
2. Submit `https://vincentleguide.com/sitemap.xml`.
3. Inspect `/`, `/profile`, `/about` and `/work/core`, then request indexing.
4. Bing Webmaster Tools: use "Import from Google Search Console".
5. After publication, check `/about` and `/work/core` in the Rich Results Test and the Schema.org validator.
No ranking can be promised.

## Final pass (December 27, 2026)
- **Loading order** (`engine.ts`, `work()`): the world being visited, then every world at once from one small picture (`planets/all-96.avif`, 160 KB, with the weather), then ship and bridge, full sky, and sharper maps world by world. The galaxy is shown only when all worlds are there. Without that picture, worlds load one by one as before.
- After repainting a world, or showing or hiding a project, run `scripts/bundle-worlds.mjs` with the site running.
- **Mission Control before hydration**: the panel is server-rendered; `missionScript` in `locate.ts` opens and closes it until React takes over.
- **Waiting picture**: it was drawn at its natural size, cropped to a corner; it now fills the screen.
- **Notebook feed**: parsed entries only are stored. The raw feed names its author by email address; it is never cached, and addresses are stripped from any text.
- **Events**: Google I/O and Dell Technologies World removed until documented (see `CONTENT-SOURCES.md`).
