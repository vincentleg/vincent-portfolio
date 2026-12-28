# V14.2: Odyssey, Aurora class

Only the ship changes: its model, its materials, its drive, and the path of the home camera around it. Text, pages, URLs, voyages and their durations are those of V14.1.

## The form
`scripts/forge/aurora` sculpts the ship with Blender's Python API. It is original; the reference images were studied, not traced or copied into the repository.
- `form.py`: eight swept volumes and five pairs of sinews, blended into one continuous body. Openings are carved through the neck and the shroud.
- `surface.py`: meshes that body once, on its exact surface, and cuts lines through it.
- `zones.py`: where the carapace, the galleries and the smoked glass lie, as distances on the surface. Plates always stop short of a junction.
- `build.py`: raises the plates, sets windows on decks three metres apart, adds conduits, docking ports, radiators, the nested drive, the heart and one feather.
- `scripts/forge/ship.mjs` then simplifies, bakes occlusion and compresses. `scripts/forge/plating.mjs` paints the relief and wear textures.

Rebuild (Blender 4.5 LTS): `BLENDER=/path/to/Blender node scripts/forge/index.mjs ship plating`, then `npm run build`, then `node scripts/capture-posters.mjs`.

## On the site
`src/universe/ship.ts` loads `ship.glb` or `ship-low.glb` by quality level. The 26 feathers are one instanced mesh per material, placed by `aurora.json`. If the hull textures fail, the hull is plainer; if the model fails, the existing fallback applies.
