// The Odyssey, Orion class. The form is built in Blender (scripts/forge/orion); this step takes its raw meshes, bakes occlusion and compresses them.
// BLENDER=/path/to/Blender node scripts/forge/index.mjs ship       Set RAW=<folder> to reuse meshes already built.
import { execFile } from 'node:child_process';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { THREE, Model, occlude, save } from './kit.mjs';
const blender = process.env.BLENDER ?? '/Applications/Blender.app/Contents/MacOS/Blender', here = path.dirname(fileURLToPath(import.meta.url)), font = path.join(here, '../../src/fonts/archivo-latin-standard-normal.woff2');
/** Quality of the forms, rays of occlusion. */
export const LEVELS = { ship: [1, 40], 'ship-low': [.4, 28] };

export async function forgeShip(name) {
  const [quality, rays] = LEVELS[name], raw = process.env.RAW ?? mkdtempSync(path.join(tmpdir(), 'orion-')); if (!process.env.RAW) { const { stdout } = await promisify(execFile)(blender, ['-b', '--factory-startup', '--python-exit-code', '1', '-P', path.join(here, 'orion/build.py'), '--', raw, name, quality, font].map(String), { maxBuffer: 1e8 }); console.log(stdout.split('\n').filter(l => /^x |triangles/.test(l)).join('\n')); }
  const { meshes: list } = JSON.parse(readFileSync(path.join(raw, `${name}.json`))), bin = readFileSync(path.join(raw, `${name}.bin`)), bytes = bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.length), model = new Model(); let at = 0; const take = (T, n) => { const a = new T(bytes, at, n); at += n * 4; return a.slice(); };
  for (const m of list) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(take(Float32Array, m.vertices * 3), 3)); g.setAttribute('uv', new THREE.BufferAttribute(take(Float32Array, m.vertices * 2), 2)); const tint = take(Float32Array, m.vertices * 3); g.setIndex(new THREE.BufferAttribute(take(Uint32Array, m.triangles * 3), 1));
    // Lamps carry a tint per vertex and are kept as they are; the others get creased normals.
    const varied = m.material === 'lamp'; if (varied) g.computeVertexNormals(); model.add(m.part, m.material, g, { smooth: varied, crease: m.crease, tint: varied ? { each: tint } : [1, 1, 1] });
  }
  // One blade is shaded alone: its two sisters are too far away to darken it, and it is drawn three times.
  const meshes = model.merged(), bare = ['light', 'lamp', 'coil', 'flow', 'ink']; occlude(meshes, { reach: .8, rays, lift: .004, group: k => k.part === 'blade' ? 1 : 0, skip: k => bare.includes(k.material) }); await save(name, meshes);
}
