# V11 — Enter the Galaxy

Branch `feature/v11-enter-the-galaxy`, from `main` at `700aebd`. V10 is untouched.

## Principles
- The page is HTML first. The universe is one WebGL canvas in the root layout (`src/universe/canvas.tsx`), behind the content, `aria-hidden`.
- The URL is the state. `/` threshold, `/#galaxy`, `/#project-<slug>` arrival, `/work/<slug>` world. Back, reload and shared links need no special case.
- `src/lib/projects.ts` stays the only source of facts. `src/universe/identities.ts` holds looks only; an unknown slug gets a generated planet.
- Positions depend on project count and orientation (`layout.ts`), never on a size. The engine places nothing until a ResizeObserver reports real dimensions.

## Modules
| File | Role |
| --- | --- |
| `engine.ts` | Renderer, camera flights, labels, frame loop, disposal |
| `worlds.ts` | Twelve constructions and a generic planet, all procedural |
| `environment.ts` | Baked nebula, reflections, galaxy, gate, star streaks |
| `glsl.ts` | Original shaders |
| `quality.ts` | Three tiers and the frame budget |
| `store.ts` | Shared state, URL reading, label registry |
| `stage.tsx` | Homepage interface: threshold, galaxy, arrival |

## Choices
- three.js directly, without React Three Fiber: the scene has one owner and one loop, and React never renders per frame. `postprocessing` (Zlib) handles bloom and tone mapping. GSAP only drives page scroll. Theatre.js is not used: its last release is from 2024 and flights are computed.
- Quality is guessed from the device, then corrected by measured frame times: resolution first, then tier, then still frames.
- No WebGL, a lost context or "No 3D": still images and the same links. A lost context is rebuilt up to twice.

## References studied
space-portfolio, threejs-portfolio, inner-system and velocity-studio have no licence: read for technique, no code copied. Codrops Camera Fly Through is MIT. The measured quality ladder is the idea most worth keeping from threejs-portfolio.

## Measures (26 December 2026, production build, local server, MacBook M1 Max)
| Measure | Conditions | Result |
| --- | --- | --- |
| Frame time over 8 flights | Chromium GPU, 1920x1080@2 Cinematic and 390x844@3 Balanced | median 16.7 ms, p99 16.8 ms |
| LCP | Phone viewport, CPU slowed 4x, 1.6 Mbps, 150 ms | 1.7 to 1.9 s; `/work` 2.5 s |
| CLS | Same | under 0.001 |
| Interaction to paint | CPU slowed 4x, worlds loaded | about 80 ms; 416 ms was seen once while worlds were still loading |
| JS heap over the 8 flights | Chromium | +1 MB |

Emulation, not a real phone. Headless WebKit ran at about 30 fps in Lite.

## Going live
1. Approve the Preview. 2. Merge `feature/v11-enter-the-galaxy` into `main` and push. 3. `vercel deploy --prod` from the clean checkout (Vercel is not linked to Git). To go back: `vercel rollback`, or redeploy `700aebd`.
