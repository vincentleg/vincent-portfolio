# V15: Odyssey, Orion class

A new ship whose inhabited blades really turn, and one quiet story that links the galaxy, the worlds, the bridge and Mission Control. Design, pages, navigation, professional texts, voyages and their durations are those of V14.2.

## The form
`scripts/forge/orion` builds the ship with Blender's Python API, from the validated prototype's geometry.
- `shape.py`: the path of a blade. Three of them, 120 degrees apart, each twisting 112 degrees along the core. They never meet.
- `parts.py`: blade, galleries, windows, supports and lettering; bearings; core; drive; bridge.
- `build.py`: assembles the parts and refuses to export if anything fixed could ever touch a blade.
- `scripts/forge/ship.mjs` bakes occlusion and compresses into `ship.glb` and `ship-low.glb`. `scripts/forge/plating.mjs` paints the plates and their wear.

Rebuild (made with Blender 5.3): `BLENDER=/path/to/Blender node scripts/forge/index.mjs ship plating`, then `npm run build`, then `node scripts/capture-posters.mjs`.

(Removed in V15.1, see `V15-1-SCULPTED-CORE.md`.) "LEGUIDE corporation" is lettering on a fictional ship. It is not a company and appears in no biography, title or structured data.

## The rotation
`spin` in `src/universe/ship.ts` holds one angle for the whole visit: a turn every 32 seconds, moved on by elapsed time. Nothing sets it back: not a camera, a voyage, a page or a change of quality. One blade is stored and drawn three times by instancing, on a rotor; the core, bridge and drive are outside it. With reduced motion it rests. `e2e/orion.spec.ts` checks all of this.

## The story
- `src/lib/lore.ts`: one line per world, shown on arrival. It explains why the world looks as it does; its facts come only from the goals in `blueprints.ts`. A project without a line shows none.
- `src/universe/comms.ts`: the few words said during a voyage.
- The instruments of the bridge show the ship, its blades at their true angle, the destination and the state of the voyage.
- In the galaxy the ship waits in the widest gap between the worlds (`moor` in `engine.ts`), so it covers neither a world nor a name.
