# V16: exploration and discovery

Branch `feature/v16-odyssey-discovery`, from V15.2 (`ea29cb6`, tag `backup/v15-2-production-2026-12-31`). The ship, its blades, its hull and its drive are unchanged. Voyages keep their durations.

## Content
- `profile.ts`: `pillars` holds the three areas of work, used on the home page, the profile and /about.
- `credits.ts`: for each project, what was done personally, with AI tools and by others, what works and what is experimental. The AI line appears only where a repository's commit history records it.
- `making.ts` and `/odyssey`: the site as a project. It is linked from the footer and /about, and is not a world.
- `field-notes.ts`: the role at each event (exhibitor, speaker, sponsor representative, attendee, participant).

## Choosing the articles
Edit `src/lib/notebook-selection.json` (`home`, then `themes`), then run `npm run notebook`. Titles, dates and descriptions come from the publication's feed. An unknown address stops the script. The site no longer reads the feed by itself.

## Adding a project
Add its entry in `projects.ts`. `layout.ts` finds the starting angle of the galaxy for any count; 11 keeps the arrangement settled by eye. Texts go in `stories.ts`, `blueprints.ts`, `credits.ts` and `lore.ts`; the look in `identities.ts`. Then see "Adding or changing a planet" in V12-ODYSSEY.md and run `scripts/bundle-worlds.mjs`. Until it is approved, give it `paused: true`.

## Scene
All of it reuses existing lamps, shaders and cameras: no new light, texture, model or draw call.
- `shine`: near a world, the shaded side of the hull takes the colour of its air.
- `daybreak`: after the jump, the star lights the hull gradually.
- `REVERSE` and `STANDS`: the order of the cameras in orbit and the angle of the outside view change from world to world.
- Polar lights on ESCAPE ROOM, PLOT TWIST and Intent Firewall.

## Tests
`PORT` lets parts of the suite run side by side. Without a graphics card, "the camera changes place by itself" may fail, in V15.2 as in V16, because the scene settles into still frames during the flight. It passes with `playwright.gpu.config.ts`.
