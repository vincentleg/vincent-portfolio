# Content and verification policy

Reviewed October 8, 2026. Project descriptions were checked against these primary sources:

- ORQO: https://github.com/vincentleg/ORQO — README, architecture, integration status and simulation disclosures.
- Intent Firewall: https://github.com/vincentleg/intent-firewall-hackathon — README, architecture and scope. Public demo: https://intent-firewall-hackathon.vercel.app.
- Steward: https://github.com/vincentleg/steward — README, real versus sandboxed behavior, signed approvals and AgentMail configuration.
- Handshake: https://handshake-six-murex.vercel.app — public page reachable. Supplied screenshots support interface claims. No public repository supplied; no authenticated actions performed.
- Supplied creative-strategy document: used for context, never as proof of production integrations. Its older visual direction is superseded by the user's cinematic brief.
- Personal background: user-provided five years in sustainable AI infrastructure and a business-development role for a French technology integrator. No employer endorsement, awards, client outcomes or numerical impact claimed.

The product repositories' test suites were not run. “Reported working” and “documented implementation” deliberately distinguish source statements from independent runtime verification. No emails, provider writes, restaurant orders, real bookings or money movements were performed for this portfolio review.

Each case study has a Verification Ledger in `src/lib/projects.ts`; preserve these evidence distinctions when updating copy. Project names, status, media, links, workflow and ledgers are data-driven. The constellation computes its node positions from that same array, so adding a project does not require adding a hard-coded node.

## CORE (added October 17, 2026)

- Read-only review of the public `vincentleg/core` main branch: `README.md`, `PROJECT_STATE.md`, `ROADMAP.md`, `docs/CONSTITUTION_V1.md`, `docs/PRODUCT_VISION.md`, `docs/ARCHITECTURE.md` and `docs/product/CORE_AVATAR_VISION.md`. The architecture document describes historical layers; the current state and README establish the later laboratory and investigation capabilities.
- The founder's supplied wider vision defines the World / Civilization, Intelligence / Knowledge, Business and Genesis presentation. These layers are explicitly presented as the wider vision. Genesis is a future organizational concept, not a deployed company.
- Public agent activity is recorded replay. Some local workflows use model-assisted agents. The presentation claims neither live autonomous public execution nor scientifically validated field impact. Independent validation and human authorization remain prerequisites for real-world infrastructure changes.
- `https://creationofrebornearth.com` was inspected in an isolated browser and visually verified as CORE, with its branding, interactive Earth, cinematic interface and local-prototype disclosure. It was used directly for the screenshot and live actions. No fallback deployment or generated interface was needed.
- No CORE repository files were changed, no private datasets were copied and no CORE workflows or infrastructure actions were executed.
- The checkout already contained Wines Horizon, in addition to the eight projects listed in the V9 brief. It is preserved after those projects: CORE is first, then the requested eight, then Wines Horizon. This yields 10 real planets and 11 future placeholders, retaining 21 total. The original eight keep their inner-ring positions; CORE has its own visible orbit. Wines Horizon's pre-existing URLs returned HTTP 401 (site) and 404 (public GitHub); they were preserved rather than substituted.

## Notebook from the Valley (added October 8, 2026)

- Official URL verified: https://notebookfromthevalley.com (HTTP 200; WordPress author account belongs to Vincent Leguide; founding essay written in the first person).
- `src/lib/notebook.ts`: 25 article titles, dates and opening lines copied verbatim from the site's public WordPress feed and checked programmatically against it. One post containing placeholder (lorem ipsum) text is excluded.
- `public/media/notebook-home.webp`, `notebook-essay.webp`: unedited screenshots of the live publication, captured with `scripts/capture-notebook.mjs`.
- Article feature images are not reused: several depict third parties or may be third-party photography.
- Not claimed: readership, subscriber counts, awards, press credentials, partnerships.

## Project signature diagrams (added October 8, 2026)

`src/components/signature.tsx` draws one conceptual SVG per project from that project's documented workflow (the `flow` steps and ledger in `src/lib/projects.ts`). Each is captioned "Conceptual diagram · documented workflow". They are illustrations, not product screenshots, and imply no additional runtime capability.

## AMIDONIA (added December 26, 2026)

- Read-only review of the private local repository and of the public site. The repository is private: the case study shows no GitHub link.
- Vincent’s role is the design and development of the website. The universe, lore, rules and illustrations belong to the game's author, who is deliberately not named.
- Counts come from the build and the live pages: 181 pages per language, 10 places, 13 peoples, 13 elements, 52 creatures, 10 creator steps, 111 passing tests.
- Limits kept visible: provisional map borders, English translation not yet approved by the author. Not claimed: audience, results or testimonials.

## V12.1: stories and profile (added December 27, 2026)

`src/lib/stories.ts` holds the editorial layer of each project, `src/lib/profile.ts` the biography, journey and recognition. Evidence rows remain in `src/lib/projects.ts`.

| Statement | Basis |
| --- | --- |
| CES Innovation Awards 2027 judge | Name found on the official judges gallery (cta.secure-platform.com, round 82014) on December 27, 2026 |
| Globee Awards 2026 judge | Vincent's statement. Not found on the 21 public judge pages checked. The figure of more than 50 submissions was confirmed by Vincent on December 28, 2026 |
| Climatebase Fellow, 2026 | Vincent's statement. September 2026, confirmed by Vincent on December 28, 2026 |
| Model United Nations, Paris, 2024 | Vincent's statement. Presented as a simulation |
| US Representative and Business Developer for a French technology integrator, August 2025 to December 2026 | Vincent's statement. The company is deliberately not named |
| Nearly five years in sustainable computing and immersion cooling: tank concepts, 2D and 3D visualization, marketing, partnerships | Vincent's statement; the start year comes from the résumé. Presented as contributions, not as lead engineering or invention |
| MBA at MyDigitalSchool | Diploma seen. Its wording and date differ from the brief, so no date is shown |
| About six years of experience, data-center work from 2021 | Vincent's statement and résumé. The employer is not named |
| CORE: 11 missions, 19 findings, 12 gaps, 4 scenarios, 0 verified improvement | creationofrebornearth.com/progress.html, December 27, 2026 |
| Wines Horizon: 13 estates, 5 regions, 79 wines | wineshorizon.com/en, December 27, 2026 |
| ORQO, Steward, ESCAPE ROOM demos | Public addresses opened on December 27, 2026 |
| Handshake | Public preview and supplied screenshots only; the repository holds a short README |

Never published: private application documents, addresses, phone numbers, salaries, client or revenue figures.

## Pausing a project

Set `paused: true` on its entry in `src/lib/projects.ts`. It leaves the galaxy, the star chart, every list, previous and next links, its page (404) and the sitemap; counts and planet positions are recomputed. Its texts, media, planet and diagram stay in the code. Remove the line to restore it. Paused since December 27, 2026: Responsive Utility.

## V14 (December 27, 2026)
- Blueprints: public READMEs of ORQO, RED QUEEN, PLOT TWIST, ESCAPE ROOM, Steward and Intent Firewall; for CORE, AMIDONIA, Wines Horizon, Handshake, Notebook and Responsive Utility, the facts already reviewed in this file.
- Field notes: NVIDIA GTC, attendance stated in the first person in the articles of April 3 and May 30, 2026. CES, stated in the article of April 3, 2026. Apple Park, article of April 15, 2026. Hackathons, project repositories. Google I/O and Dell Technologies World were removed on December 27, 2026: the same April article mentions both, but it already describes Google I/O 2026, so its dates do not hold together. They can return with a badge, an invitation or a dated photograph.
- Notebook from the Valley: the public feed holds 26 entries, one with placeholder text. The site no longer states a count.
- Globee Awards, Climatebase, MBA: unchanged, based on Vincent's statements.

## V14.2: judging and contributions (December 28, 2026)

All of it comes from Vincent's brief of that day: CES Innovation Awards® 2027 (selected August 2026, approximately 30 innovations reviewed in September 2026), Globee® Awards for Innovation 2026 (more than 50 submissions, 312 of 887 judge applications approved across the program, certificate in October 2026), Climatebase Fellow since September 2026. The Experts in Sustainability profile was opened on that date.

- Vincent judged these programs, and is never presented as a winner of either.
- Fields of expertise are labelled as his own, not as official judging categories.
- Nothing about entries, companies, scores or private judging platforms is published.
- Experts in Sustainability is a professional listing, not an award, a certification or a competitive selection.
- No logos: CTA requires written permission for its marks, and no Globee policy for judges was found.


## V16 (December 31, 2026)
- MBA "Expert Marketing et Chef de Projet", officially awarded in February 2025: Vincent's statement in the V16 brief. This replaces the earlier decision to show no date.
- Roles at CES 2026 (exhibitor), AI Talks in San Francisco (sponsor representative) and Palo Alto (speaker), HumanX and Cerebras Supernova (attendee), and the Climatebase Fellowship (program, admission, final project): Vincent's own articles on notebookfromthevalley.com, read on this date. Judging methods: "From CES exhibitor to innovation judge" and "Judging innovation beyond the pitch".
- Google I/O 2026 is described in a recent article but still not listed, pending Vincent's confirmation.
- AI assistance: co-author lines in the commit history of CORE, ORQO, PLOT TWIST, RED QUEEN, ESCAPE ROOM, AMIDONIA, the Notebook site and this portfolio. None is recorded for Steward and Intent Firewall; Handshake and Wines Horizon could not be checked. Nothing is said about these four.
- The former ORQO capture showed an email address and company names from a real workspace. It is replaced by the public homepage.
- No event photograph is published: the pictures of the Notebook come from other photographers, and no confirmed photograph by Vincent was found.

## FORGE (January 1, 2027)
- Read in the project (version 0.4.0) without changing it, then compared with the public site https://forge-research-lab.vercel.app the same day.
- 68 publications, 10 departments, 9 numerical studies, 53 models of parts and 23 locations on the body: counted in the code. 52 publications read by abstract, none in full: shown on the public overview.
- 191 research records in total, 184 published.
- Sections: the brief said 16. The public menu lists 23 and all of them answered, so 23 is published.
- Hypotheses: 2 supported, 3 refuted, 1 inconclusive, 3 to study.
- Creation date, founder role, civil and non-commercial status: Vincent's brief of that day.
- AI assistance: co-author lines in the commit history.
- The repository is private and is not linked.
