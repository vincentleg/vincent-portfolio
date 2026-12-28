import * as THREE from 'three';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { patiently } from './fetching';

/** Models forged by scripts/forge. Meshes are named "part/surface"; surfaces are created here, not in the file. */
export type Piece = { part: string; surface: string; mesh: THREE.Mesh | THREE.SkinnedMesh };
const loaded = async (name: string) => { const url = `/universe/models/${name}.glb`; return new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(await (await patiently(url)).arrayBuffer(), ''); };
/** The full model, or its light version if that one cannot be had. */
export async function loadModel(name: string): Promise<{ root: THREE.Group; pieces: Piece[] }> {
  const { scene } = await loaded(name).catch(error => { if (name.endsWith('-low') || name === 'rocks') throw error; return loaded(`${name}-low`); }), pieces: Piece[] = [];
  scene.traverse(o => { if (o instanceof THREE.Mesh) { const [part, surface] = (o.userData.name as string ?? o.name).split('/'); (o.material as THREE.Material).dispose(); pieces.push({ part, surface: surface ?? (o.material as THREE.Material).name, mesh: o }); } }); return { root: scene, pieces };
}
/** Model UVs are integers, 1024 to a tile. */
export const TILE = 1 / 1024;
type Shader = THREE.WebGLProgramParametersWithUniforms;
/** Uses the occlusion baked in vertex alpha: full strength on ambient light, a touch on direct light. */
export function shaded<T extends THREE.MeshStandardMaterial>(material: T, extra?: (shader: Shader) => void): T {
  material.vertexColors = true; material.onBeforeCompile = shader => { shader.fragmentShader = shader.fragmentShader.replace('#include <aomap_fragment>', `#include <aomap_fragment>
float ao = vColor.a; reflectedLight.indirectDiffuse *= ao; reflectedLight.indirectSpecular *= ao * ao; reflectedLight.directDiffuse *= mix(.45, 1., ao); reflectedLight.directSpecular *= mix(.3, 1., ao);`); extra?.(shader); }; material.customProgramCacheKey = () => extra ? extra.toString() : 'ao'; return material;
}
