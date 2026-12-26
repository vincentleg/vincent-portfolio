import * as THREE from 'three';
import { paintFragment, paintVertex, weatherFragment } from './glsl';
import type { Identity, Kind } from './identities';
import type { Maps } from './planets';

// Paints planets on the GPU. The published worlds are painted ahead of time by scripts/paint-planets.mjs;
// in the browser this module is only fetched for a project that has no painted map yet.
const kinds: Record<Kind, number> = { earth: 0, terra: 1, arid: 2, ice: 3, gas: 4, grid: 5 };
const cube = (size: number) => new THREE.WebGLCubeRenderTarget(size, { type: THREE.UnsignedByteType, colorSpace: THREE.NoColorSpace, generateMipmaps: false, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, anisotropy: 4 });
type Step = () => Promise<boolean>;
/** Paints planet maps a face at a time, so no frame carries more than a small share of the work. */
export class Painter {
  private scene = new THREE.Scene(); private camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); private quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); 
  private materials = new Map<string, THREE.ShaderMaterial>(); private compiled = new Map<THREE.Material, Promise<unknown>>(); private day: THREE.Texture | null = null; private night: THREE.Texture | null = null; private earthReady: Promise<unknown> | null = null;
  constructor(private renderer: THREE.WebGLRenderer) { this.quad.frustumCulled = false; this.scene.add(this.quad); }
  private earth() {
    const loader = new THREE.TextureLoader(), load = (url: string) => { let done = () => {}; const wait = new Promise<void>(resolve => { done = resolve; }); const t = loader.load(url, () => done(), undefined, () => done()); t.wrapS = THREE.RepeatWrapping; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; return [t, wait] as const; };
    const [day, a] = load('/universe/source/earth-day.webp'), [night, b] = load('/universe/source/earth-night.webp'); this.day = day; this.night = night; return Promise.all([a, b]);
  }
  private material(key: string, make: () => THREE.ShaderMaterial) { let m = this.materials.get(key); if (!m) { m = make(); this.materials.set(key, m); } return m; }
  private paintMaterial(identity: Identity, pass: number) { return this.material(`${identity.kind}:${identity.variant ?? ''}:${pass}`, () => new THREE.ShaderMaterial({ defines: { KIND: kinds[identity.kind], PASS: pass, ...(identity.variant ? { [identity.variant]: 1 } : {}) }, vertexShader: paintVertex, fragmentShader: paintFragment, depthTest: false, depthWrite: false, uniforms: { uFace: { value: 0 }, uSeed: { value: 0 }, uSea: { value: 0 }, uRelief: { value: 0 }, uTexel: { value: 0 }, uC0: { value: new THREE.Color() }, uC1: { value: new THREE.Color() }, uC2: { value: new THREE.Color() }, uC3: { value: new THREE.Color() }, uC4: { value: new THREE.Color() }, uDay: { value: this.day }, uNight: { value: this.night } } })); }
  private async compile(material: THREE.Material) { let wait = this.compiled.get(material); if (!wait) { this.quad.material = material; wait = this.renderer.compileAsync(this.scene, this.camera).catch(() => {}); this.compiled.set(material, wait); } await Promise.race([wait, new Promise(done => setTimeout(done, 5000))]); }
  private face(target: THREE.WebGLCubeRenderTarget, face: number, material: THREE.ShaderMaterial) {
    material.uniforms.uFace.value = face; this.quad.material = material; const before = this.renderer.getRenderTarget(); target.texture.generateMipmaps = face === 5; this.renderer.setRenderTarget(target, face); this.renderer.render(this.scene, this.camera); this.renderer.setRenderTarget(before);
  }
  /** Each step paints one face. The engine calls the steps between frames. */
  async paintWeather(size: number, step: Step) { const target = cube(size); const m = this.material('weather', () => new THREE.ShaderMaterial({ vertexShader: paintVertex, fragmentShader: weatherFragment, uniforms: { uFace: { value: 0 } }, depthTest: false, depthWrite: false })); await this.compile(m); for (let f = 0; f < 6; f++) { if (!await step()) { target.dispose(); return null; } this.face(target, f, m); } return target; }
  async paint(identity: Identity, seed: number, size: number, step: Step): Promise<(Maps & { targets: THREE.WebGLCubeRenderTarget[] }) | null> {
    if (identity.kind === 'earth') await (this.earthReady ??= this.earth()); const targets = [cube(size), cube(size), cube(size)], dispose = () => targets.forEach(t => t.dispose());
    for (const pass of [0, 1, 2]) {
      const m = this.paintMaterial(identity, pass);
      await this.compile(m); for (let f = 0; f < 6; f++) { if (!await step()) { dispose(); return null; } const u = m.uniforms; u.uSeed.value = seed; u.uSea.value = identity.sea; u.uRelief.value = identity.relief * 2.2; u.uTexel.value = 2 / size; identity.colors.forEach((c, i) => u[`uC${i}`].value.set(c)); this.face(targets[pass], f, m); }
    }
    return { textures: targets.map(t => t.texture) as Maps['textures'], targets, dispose };
  }
  dispose() { this.materials.forEach(m => m.dispose()); this.quad.geometry.dispose(); this.day?.dispose(); this.night?.dispose(); }
}

