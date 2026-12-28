// The Odyssey, Aurora class. The form is sculpted in Blender (scripts/forge/aurora); this step takes its raw meshes, bakes occlusion and compresses them.
// BLENDER=/path/to/Blender node scripts/forge/index.mjs ship       Set RAW=<folder> to reuse meshes already built.
import { execFile } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { THREE, Model, occlude, save, simplify } from './kit.mjs';
const blender = process.env.BLENDER ?? '/Applications/Blender.app/Contents/MacOS/Blender', here = path.dirname(fileURLToPath(import.meta.url));
/** Name, quality, voxel, triangles of the bare hull, rays of occlusion, share of triangles kept, drift allowed. */
export const LEVELS = { ship: [1, .022, 20000, 32, .5, .004], 'ship-low': [.4, .034, 7000, 24, .22, .014] };

export async function forgeShip(name) {
  const [quality, voxel, triangles, rays, keep, drift] = LEVELS[name], raw = process.env.RAW ?? mkdtempSync(path.join(tmpdir(), 'aurora-')); if (!process.env.RAW) await promisify(execFile)(blender, ['-b', '--factory-startup', '-P', path.join(here, 'aurora/build.py'), '--', raw, name, quality, voxel, triangles].map(String), { maxBuffer: 1e8 });
  const { meshes: list, mounts } = JSON.parse(readFileSync(path.join(raw, `${name}.json`))), bin = readFileSync(path.join(raw, `${name}.bin`)), bytes = bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.length), model = new Model(); let at = 0; const take = (T, n) => { const a = new T(bytes, at, n); at += n * 4; return a.slice(); };
  for (const m of list) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(take(Float32Array, m.vertices * 3), 3)); g.setAttribute('uv', new THREE.BufferAttribute(take(Float32Array, m.vertices * 2), 2)); const tint = take(Float32Array, m.vertices * 3); if (m.normals) g.setAttribute('normal', new THREE.BufferAttribute(take(Float32Array, m.vertices * 3), 3)); g.setIndex(new THREE.BufferAttribute(take(Uint32Array, m.triangles * 3), 1));
    // Meshes that bring their own normals or a tint per vertex are kept as they are; the others get creased normals.
    const varied = m.material === 'lamp'; if (varied && !m.normals) g.computeVertexNormals(); model.add(m.part, m.material, g, { smooth: m.normals || varied, crease: m.crease, tint: m.normals || varied ? { each: tint } : [1, 1, 1] });
  }
  const meshes = model.merged(), bare = ['light', 'lamp', 'coil', 'flow'], group = k => k.part === 'fin' ? 1 : k.part === 'heart' ? 2 : 0; await simplify(meshes, ['graphite', 'titanium', 'ceramic', 'gold', 'window', 'glass'], keep, drift); occlude(meshes, { reach: .5, rays, lift: .003, group, skip: k => bare.includes(k.material) }); await save(name, meshes);
  if (name === 'ship') writeFileSync('src/universe/aurora.json', JSON.stringify(mounts));
}
