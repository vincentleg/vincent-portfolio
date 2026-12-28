# V14.1: cinematic refinement

Branch `feature/v14-1-cinematic-refinement`, from `4ecbc94`.

## Fluidity: causes and fixes
| Cause | Fix |
| --- | --- |
| three.js asked the driver for shader logs, which waits for the compilation | `checkShaderErrors` off in production; nothing is drawn before `compileAsync` has finished (`engine.ts`, `prepare`) |
| Bloom, final and shadow shaders were never prepared | `finish()` finds them and draws each once, tiny and unseen |
| Hiding the ship also hid two lamps during rehearsals, so every material compiled twice | The number of lamps is constant |
| The cockpit's shaders were sent in one batch right after the first picture | `gently()` compiles one material at a time |
| The first full picture is the heaviest | `dress()` draws it behind the still picture |
| Up to 7 million pixels with 4x smoothing on dense screens | A pixel budget per quality level |
| Large pictures decoded on the main thread | `fetching.ts` decodes them in the background |
| 3D ran behind pages that cover it | It does not start or draw behind /about |

`quality.ts` steps resolution, smoothing and rhythm down and back up, and remembers the result for a week.

## Recovery
Downloads that go silent are dropped and retried. A model falls back to its light version, then to the bridge. A texture falls back to a smaller one, then to a painted surface. Repeated drawing errors or a lost graphics context restart the scene, lighter from the second time.

## No display controls, no sound
- The View menu, the camera menu and the motion switch are gone. Quality is measured; motion follows the system's reduced-motion setting; without WebGL the still pictures stay. Choices saved by earlier versions are deleted on arrival.
- The cameras alternate by themselves: bridge, outside pass, bridge, chase, bridge during a voyage; then bridge, exterior and observation deck in orbit (`PASS`, `TRAIL`, `ORBIT` in `engine.ts`).
- No audio code is shipped. The subtitles of a voyage are text only.
- Tests fix a level with `window.__tier`, which visitors cannot reach from the page.
- The home title is a plain colour. A gradient clipped to the text of the `h1` does not reach animated letters in Safari, which left the name invisible.
- V14-MISSION-CONTROL.md and V13-DEEP-SPACE.md describe the former menu and sound; this section replaces them.

## Tools (no server needed, they read the build from disk)
- `node scripts/measure.mjs LABEL laptop,phone`: fluidity. `BUILD=<other .next>` measures another version. Do not compare `laptop-cost` across versions: V14.1 may skip frames, which inflates it.
- `node scripts/failures.mjs`: every graphics mode and breakdown.
- `node scripts/capture-posters.mjs`: opening pictures, taken from the first moment of the ship's film.

## Pictures on /about
- `vincent-cutout.webp` is the authentic portrait without its background (`scripts/portrait/`). Face and body are not altered.
- The cooling loop, the bridge and the Bay map are drawings, captioned as such.
