import * as THREE from 'three';
import { BlendFunction, BloomEffect, ClearPass, EffectComposer, EffectPass, NoiseEffect, RenderPass, ShaderPass, ToneMappingEffect, ToneMappingMode, VignetteEffect } from 'postprocessing';
import { createAsteroids } from './asteroids';
import { createBridge, type Bridge } from './bridge';
import { createCabin, type Cabin } from './cabin';
import { bakeReflections, createGalaxy, createMotes, createPanels, createSky, createStreaks, createTunnel } from './environment';
import { lensFragment } from './glsl';
import { identityOf, seedOf, type Identity } from './identities';
import { destinationPosition, galaxyExtent } from './layout';
import { isPainted, loadBundle, loadMaps, loadStrip } from './maps';
import type { Painter } from './painter';
import { createPlanet, disposeTree, SUN, type Maps, type Planet } from './planets';
import { FrameBudget, remember, tiers, type TierSettings } from './quality';
import { createShip, spin, type Ship } from './ship';
import { flightControl, getUniverse, labelElements, onScreen, placeKey, setUniverse, steering, type Place, type Tier } from './store';
import { covered, CUTS, headingOn, jumpAt, phaseAt, plot, pointOn, sailed, soft, speedAt, thrustAt, type Course, type Manner, type Phase } from './voyage';

export type Destination = { slug: string; name: string; accent: string; category: string };
/** Where the ship is, what it faces, where that sits on screen (x, y), and where the visitor stands in the cabin (eye). */
type Pose = { position: THREE.Vector3; look: THREE.Vector3; fov: number; x: number; y: number; shiftX: number; shiftY: number; eye: number; outside: boolean };
type Site = { slug: string; at: THREE.Vector3; size: number; extent: number; identity: Identity; orbit: THREE.LineLoop<THREE.BufferGeometry, THREE.LineBasicMaterial>; planet: Planet | null; maps: Maps | null; near: Maps | null; /** Still wearing its small maps. */ coarse: boolean; light: number; slot: number; shown: number };
type Flight = { manner: Manner; from: Pose; to: Pose; fromTurn: THREE.Quaternion; toTurn: THREE.Quaternion; course: Course; t: number; seconds: number; side: number };

// One invalid pixel, spread by the bloom, would black out the screen. Every material ends with this clamp.
if (!THREE.ShaderChunk.colorspace_fragment.includes('SAFE')) THREE.ShaderChunk.colorspace_fragment = `/* SAFE */ gl_FragColor.rgb = min(max(gl_FragColor.rgb, vec3(0.)), vec3(200.));\n${THREE.ShaderChunk.colorspace_fragment}`;
/** What the camera shows now. "bare" is open space behind a page of text; the others are places on or around the ship. */
type Shot = 'bridge' | 'deck' | 'bare' | 'chase' | 'exterior' | 'pass' | 'opening' | 'moored' | 'cruise';
const INSIDE = new Set<Shot>(['bridge', 'deck', 'bare']), PASS = [.15, .5] as const,
  /** Leaving the jump, the camera falls in behind the ship before returning to the pilot. */ TRAIL = [.6, .85] as const,
  /** In orbit of a world the camera changes place by itself: seconds spent behind the pilot, around the turning hull, and at the panoramic window while the star rises. */ ORBIT = [['bridge', 8], ['exterior', 26], ['deck', 22]] as const, /** Every other world shows its star rising first, and the outside pass afterwards. */ REVERSE = [['bridge', 7], ['deck', 20], ['exterior', 29]] as const, ROUND = ORBIT.reduce((n, [, s]) => n + s, 0),
  /** Where the outside camera stands, world after world: [degrees around the hull, height], in radians. Close to one another, so the ship never leaves its side of the screen. */ STANDS = [[.86, .2], [.66, .32], [1.08, .12], [.76, .06], [.98, .3]] as const;
/** What the instruments of the bridge say at each movement of a voyage. */
const NAV: Partial<Record<Phase, string>> = { plot: 'Course plotted', burn: 'Under way', jump: 'Faster than light', cruise: 'Faster than light', slow: 'Slowing down', approach: 'On approach', arrived: 'In orbit' };
const UP = new THREE.Vector3(0, 1, 0), SHIP = .34, CABIN_LIMIT = -.45;
const pose = (): Pose => ({ position: new THREE.Vector3(), look: new THREE.Vector3(), fov: 38, x: 0, y: 0, shiftX: 0, shiftY: 0, eye: .3, outside: false });
const copyPose = (to: Pose, from: Pose) => { const { position, look } = to; Object.assign(to, from); to.position = position.copy(from.position); to.look = look.copy(from.look); return to; };
/** A connection that would keep the visitor waiting: the view comes first, the ship's fittings later. */
const slowNetwork = () => { const c = (navigator as Navigator & { connection?: { saveData?: boolean; downlink?: number } }).connection; if (c?.saveData || (c?.downlink ?? 10) < 2.5) return true; const heavy = (performance.getEntriesByType('resource') as PerformanceResourceTiming[]).filter(r => r.transferSize > 40000); return heavy.length > 0 && heavy.every(r => r.transferSize * 8 / Math.max(1, r.responseEnd - r.responseStart) < 3000); };
/** The home page's slow film of the ship: degrees around it from astern, degrees above it, distance and point of interest in ship lengths. One stop every CRUISE seconds, then round again. */
const CRUISE = 15, TRACK = [[132, 24, 1.92, .02], [153, 13, 2.0, .05], [116, 6, 1.8, .03], [82, 17, 1.85, 0], [44, 20, 1.92, -.05], [90, 34, 2.05, 0]] as const;
const onTrack = (clock: number, k: 0 | 1 | 2 | 3) => { const at = clock / CRUISE, i = Math.floor(at), t = at - i, p = (n: number) => TRACK[(i + n + TRACK.length) % TRACK.length][k], a = p(-1), b = p(0), c = p(1), d = p(2); return .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t); };
/** Waits for something, but never for ever. */
const within = <T>(work: Promise<T>, ms: number) => Promise.race([work, new Promise<void>(done => setTimeout(done, ms))]);
const lerp = THREE.MathUtils.lerp, clamp = THREE.MathUtils.clamp;

export class UniverseEngine {
  /** No graphics card: a rehearsal would hold the page for many seconds and save nothing. */
  private software = false;
  private renderer: THREE.WebGLRenderer; private scene = new THREE.Scene(); private camera = new THREE.PerspectiveCamera(38, 1, .02, 420); private cabinCamera = new THREE.PerspectiveCamera(38, 1, .03, 30);
  private composer: EffectComposer | null = null; private cabinPasses: (ClearPass | RenderPass)[] = []; private lens: ShaderPass | null = null;
  private bridge!: Bridge; private rocks!: ReturnType<typeof createAsteroids>; private tunnel!: ReturnType<typeof createTunnel>; private nebula: { textures: THREE.CubeTexture[]; dispose: () => void } | null = null; private modelled = false; private boarded = false; /** The construction whose ship could not be fetched: the bridge is shown instead, without waiting. */ private grounded = -1;
  /** Parts whose shaders have finished compiling. Nothing else is ever drawn: the driver would hold the page until it is done. */
  private prepared = new WeakSet<object>(); private finished = false; private dressed: '' | 'drawing' | 'done' = ''; private faults = 0; private tick = 0; private cruising = 0; private dwell = 0; /** Holds one camera in place, for tests only. */ private angle: Shot | null = null; private travelled = new THREE.Vector3(); private motes!: ReturnType<typeof createMotes>;
  private shot: Shot = 'bare'; private orbit = 0; private jump = 0; private thrust = 0; private helm = [0, 1.9, 2.5, 0, 0, 46]; private shipTurn = new THREE.Quaternion(); private settings!: TierSettings; private budget!: FrameBudget; private time = { value: 0 };
  private painter: Painter | null = null; private weather: { textures: THREE.CubeTexture[]; dispose: () => void } | null = null; private sky!: ReturnType<typeof createSky>; private reflections!: THREE.WebGLRenderTarget; private live: THREE.WebGLRenderTarget | null = null; private pmrem: THREE.PMREMGenerator; private panels = createPanels();
  private galaxy!: ReturnType<typeof createGalaxy>; private streaks!: ReturnType<typeof createStreaks>; private ship!: Ship; private cabin!: Cabin; private sun = new THREE.DirectionalLight('#fff1e0', 3.4); /** Starlight from behind the camera, for the side of the hull the sun does not reach: the name stays readable there. */ private fill = new THREE.DirectionalLight('#c9d8f2', 0);
  private sites: Site[] = []; private place: Place = { kind: 'ambient' }; private requested = false; private current = pose(); private turn = new THREE.Quaternion(); private flight: Flight | null = null; private arrived = false;
  private width = 0; private height = 0; private portrait: boolean | null = null; private active = true; private still = false; private dirty = true; private outside = false; private dip = 0; private shownDip = -1; private speed = 0; private sway = new THREE.Vector2();
  private frameId = 0; private last = 0; private azimuth = 0; private tilt = 0; private headX = 0; private headY = 0; private disposed = false; private slotsAt = 0; private ready = false; private startedAt = performance.now(); private generation = 0; private waiting: ((ok: boolean) => void)[] = []; private reflectedFor = '';
  private labelSizes = new Map<string, [number, number]>(); private observer: ResizeObserver; private host: HTMLElement;
  /** Frame statistics, read by the performance test. */
  stats = { frames: 0, median: 0, calls: 0, triangles: 0, tier: 'balanced' as Tier, scale: 1, ratio: 1, rung: 0, stride: 1, worlds: 0 };
  hover: string | null = null;
  /** The turning habitat, for tests and pictures. */
  readonly spin = spin;
  /** Read by scripts/paint-planets.mjs. */
  get identities() { return new Map(this.destinations.map(d => [d.slug, { identity: identityOf(d), seed: seedOf(d.slug) }])); }

  constructor(private canvas: HTMLCanvasElement, private destinations: Destination[], private tier: Tier, private automatic: boolean, private onLost: () => void, private rung = 0, private gpu = '') {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance', stencil: false }); this.renderer.info.autoReset = false; this.renderer.autoClear = true; this.renderer.shadowMap.type = THREE.PCFSoftShadowMap; this.renderer.shadowMap.autoUpdate = false; this.pmrem = new THREE.PMREMGenerator(this.renderer);
    // Asking the driver for a shader's error log waits for the compilation. That wait was the longest freeze of the site.
    this.renderer.debug.checkShaderErrors = process.env.NODE_ENV !== 'production';
    // three keeps polling a material that was disposed while compiling, and throws; forget it instead.
    const compile = this.renderer.compile.bind(this.renderer); this.renderer.compile = (...args) => { const pending = compile(...args); pending.forEach(m => m.addEventListener('dispose', () => pending.delete(m))); return pending; };
    const gl = this.renderer.getContext(), info = gl.getExtension('WEBGL_debug_renderer_info'); this.software = /swiftshader|llvmpipe|software|basic render/i.test(String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER)));
    this.scene.add(this.camera, this.sun, this.sun.target, this.fill, this.fill.target); this.sun.position.copy(SUN).multiplyScalar(60); this.host = canvas.parentElement!;
    canvas.addEventListener('webglcontextlost', this.lost); this.observer = new ResizeObserver(() => this.resize()); this.observer.observe(this.host);
    flightControl.skip = () => this.skip(); this.frameId = requestAnimationFrame(this.frame); void this.warm().then(() => { if (this.disposed) return; this.build(); this.resize(true); }).catch(() => { if (!this.disposed) this.onLost(); });
  }
  private lost = (event: Event) => { event.preventDefault(); this.onLost(); };
  static gpuName(canvas = document.createElement('canvas')) {
    const gl = canvas.getContext('webgl2'); if (!gl) return null;
    const info = gl.getExtension('WEBGL_debug_renderer_info'), name = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER)); gl.getExtension('WEBGL_lose_context')?.loseContext(); return name;
  }

  /** The first reflections are blurred by one heavy shader. It compiles while the page stays free. */
  private async warm() {
    const kit = this.pmrem as unknown as { _setSize?: (n: number) => void; _allocateTargets?: () => THREE.WebGLRenderTarget; _blurMaterial?: THREE.ShaderMaterial }; if (this.software || !kit._setSize || !kit._allocateTargets) return;
    kit._setSize(256); const target = kit._allocateTargets(), scene = new THREE.Scene(), shape = new THREE.PlaneGeometry(1, 1); if (kit._blurMaterial) scene.add(new THREE.Mesh(shape, kit._blurMaterial)); scene.add(new THREE.Mesh(shape, new THREE.MeshBasicMaterial({ side: THREE.BackSide })), new THREE.Mesh(shape, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })));
    this.renderer.setRenderTarget(target); const done = this.renderer.compileAsync(scene, this.camera); this.renderer.setRenderTarget(null); await within(done, 6000); shape.dispose(); target.dispose();
  }

  // ---- construction -------------------------------------------------------------------------------------------
  private build() {
    this.settings = tiers[this.tier]; this.budget = new FrameBudget(this.tier, this.automatic, this.rung, this.budget?.refresh); this.budget.pause(performance.now(), 3500); this.finished = false; this.dressed = ''; this.startedAt = performance.now(); const s = this.settings;
    this.sky = createSky(s, this.time); this.scene.add(this.sky.group); this.renderer.shadowMap.enabled = !!s.shadow; this.sun.castShadow = !!s.shadow; if (s.shadow) { const { shadow } = this.sun, reach = SHIP * .62; shadow.map?.dispose(); shadow.map = null; shadow.mapSize.set(s.shadow, s.shadow); Object.assign(shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: .1, far: 1.4 }); shadow.camera.updateProjectionMatrix(); shadow.bias = -.0005; shadow.normalBias = .0006; shadow.radius = 2; } this.reflections = bakeReflections(this.renderer, this.pmrem);
    this.streaks = createStreaks(s.streaks); this.tunnel = createTunnel(this.time); this.motes = createMotes(s.motes, this.time); this.scene.add(this.streaks.lines, this.tunnel.mesh, this.motes.points, this.halo); this.halo.visible = false; this.ship = createShip(this.reflections.texture, s.hull, this.time); this.ship.group.scale.setScalar(SHIP); this.ship.show(false); this.scene.add(this.ship.group); this.bridge = createBridge(this.reflections.texture, this.time, s.hull); this.rocks = createAsteroids(this.reflections.texture, s.rocks, s.hull > .9, this.time); this.scene.add(this.rocks.group);
    if (s.bloom) {
      this.renderer.toneMapping = THREE.NoToneMapping; this.composer = new EffectComposer(this.renderer, { frameBufferType: THREE.HalfFloatType, multisampling: s.msaa }); this.composer.addPass(new RenderPass(this.scene, this.camera)); this.lens = null; if (s.lens) { this.lens = new ShaderPass(new THREE.ShaderMaterial({ vertexShader: 'varying vec2 vUv; void main(){ vUv = position.xy * .5 + .5; gl_Position = vec4(position.xy, 1., 1.); }', fragmentShader: lensFragment, depthTest: false, depthWrite: false, uniforms: { inputBuffer: { value: null }, uCentre: { value: new THREE.Vector2(.5, .5) }, uPull: { value: 0 }, uWave: { value: 0 }, uRipple: { value: 0 }, uAspect: { value: 1 } } }), 'inputBuffer'); this.lens.enabled = false; this.composer.addPass(this.lens); }
      const noise = new NoiseEffect({ blendFunction: BlendFunction.SOFT_LIGHT }); noise.blendMode.opacity.value = .12;
      this.composer.addPass(new EffectPass(this.camera, new BloomEffect({ mipmapBlur: true, luminanceThreshold: 1.35, luminanceSmoothing: .5, intensity: .55, radius: .74 }), new ToneMappingEffect({ mode: ToneMappingMode.ACES_FILMIC }), new VignetteEffect({ darkness: .42, offset: .3 }), noise));
    } else this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.stats.tier = this.tier; this.reflectedFor = ''; const generation = ++this.generation; this.modelled = this.boarded = false; void this.finish(generation); void this.prepare(this.sky.group, this.camera, this.scene); void this.furnish(generation); void this.tend(generation);
  }
  /** The last passes over the picture have shaders of their own; they compile here, not at the first frame. */
  private async finish(generation: number) {
    const { composer } = this; if (composer && !this.software) {
      const seen = new Set<unknown>(), shape = new THREE.PlaneGeometry(2, 2), inner = new THREE.Scene(), last = new THREE.Scene(), final = composer.passes.at(-1);
      const collect = (o: unknown, depth: number) => { if (!o || typeof o !== 'object' || seen.has(o) || depth > 6) return; seen.add(o); if (o instanceof THREE.Material) { (final && o === final.fullscreenMaterial ? last : inner).add(new THREE.Mesh(shape, o)); return; } if (o instanceof THREE.Mesh) { collect(o.material, depth + 1); return; } if (o instanceof THREE.Object3D || o instanceof THREE.Texture || o instanceof THREE.WebGLRenderTarget || o instanceof THREE.WebGLRenderer || ArrayBuffer.isView(o)) return; (Array.isArray(o) ? o : o instanceof Map || o instanceof Set ? [...o.values()] : Object.values(o)).forEach(x => collect(x, depth + 1)); };
      composer.passes.filter(p => !(p instanceof RenderPass || p instanceof ClearPass)).forEach(p => collect(p, 0)); 
      // Shadows are drawn with a material of three.js's own; the same one, prepared here, shares its shader.
      if (this.settings.shadow) for (const side of [THREE.FrontSide, THREE.BackSide, THREE.DoubleSide]) for (const map of [null, new THREE.Texture()]) { const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side, map }); inner.add(new THREE.Mesh(shape, depth), new THREE.InstancedMesh(shape, depth.clone(), 1)); }
      await Promise.all([this.prepare(inner, this.camera), this.prepare(last, this.camera, undefined, null)]);
      // A graphics card finishes its work on a shader at the first drawing made with it. Each pass is therefore drawn once, tiny and unseen, one after the other.
      const small = new THREE.WebGLRenderTarget(8, 8, { type: THREE.HalfFloatType, depthBuffer: false }), r = this.renderer;
      for (const [scene, target] of [[inner, small], [last, null]] as const) for (const mesh of [...scene.children] as THREE.Mesh[]) { if (this.disposed || generation !== this.generation) break; if (mesh.material instanceof THREE.MeshDepthMaterial) continue; const only = new THREE.Scene(); only.add(mesh); mesh.frustumCulled = false; r.setRenderTarget(target); r.render(only, this.camera); r.setRenderTarget(null); await this.drained(); }
      small.dispose(); shape.dispose();
    } if (generation === this.generation) this.finished = true;
  }
  /** Resolves when the graphics card has really finished what it was given, without holding the page. */
  private drained(limit = 1500) { const gl = this.renderer.getContext() as WebGL2RenderingContext, fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0), began = performance.now(); gl.flush(); return new Promise<void>(done => { const look = () => { if (!fence || this.disposed || performance.now() - began > limit || gl.getSyncParameter(fence, gl.SYNC_STATUS) === gl.SIGNALED) { if (fence) gl.deleteSync(fence); done(); } else setTimeout(look, 8); }; setTimeout(look, 8); }); }
  /** Brings in what is modelled, the part being looked at first: the ship on the home page, the bridge in orbit of a world. */
  private async furnish(generation: number) {
    // Until a part has finished, step() leaves it out: drawing it unprepared would freeze the page.
    const { ship, bridge, rocks } = this, gone = () => this.disposed || generation !== this.generation; if (slowNetwork()) while (location.pathname === '/' && this.place.kind !== 'threshold' && !this.ready && !gone() && performance.now() - this.startedAt < 9000) await new Promise(done => setTimeout(done, 120));
    const hull = async () => { if (!await ship.load().then(() => true, () => false)) { this.grounded = generation; return; } if (gone()) { disposeTree(ship.group); return; } ship.show(false); await this.gently(ship.group, this.camera, this.scene); if (gone()) return; await this.prepare(this.scene, this.camera); if (gone()) return; await this.rehearse(generation, 'ship'); if (gone()) return; this.modelled = true; if (this.ready && this.place.kind === 'threshold') this.dip = .96; this.reflectedFor = ''; this.invalidate(); };
    const helm = async () => { const [room] = await Promise.all([bridge.load().then(() => true, () => false), rocks.load().catch(() => {})]); if (gone()) { [bridge.scene, rocks.group].forEach(disposeTree); return; } if (!room) return; rocks.group.visible = false; await this.gently(bridge.scene, this.cabinCamera, bridge.scene); await this.gently(rocks.group, this.camera, this.scene); if (gone()) return; await this.rehearse(generation, 'bridge'); if (gone()) return; this.boarded = true; if (this.ready && this.shot === 'bridge') this.dip = .96; if (!this.flight) this.field(this.place); this.reflectedFor = ''; this.invalidate(); };
    for (const part of this.place.kind === 'focus' ? [helm, hull] : [hull, helm]) { if (gone()) return; await part(); }
  }
  /** The same, one material at a time with a breath in between: once something is on screen, the graphics card must not disappear into a long batch. */
  private async gently(root: THREE.Object3D, camera: THREE.Camera, scene: THREE.Scene) {
    const generation = this.generation, seen = new Set<unknown>(), one: THREE.Mesh[] = []; root.traverse(o => { const m = o as THREE.Mesh; if (!m.material) return; const key = [m.material].flat().map(x => x.uuid).join() + (o as THREE.InstancedMesh).isInstancedMesh + m.receiveShadow + Object.keys(m.geometry.attributes).join(); if (!seen.has(key)) { seen.add(key); one.push(m); } });
    for (const mesh of one) { if (!this.ready) break; if (this.disposed || generation !== this.generation) return; const kept = mesh.children; mesh.children = []; const done = this.prepare(mesh, camera, scene); mesh.children = kept; await done; await new Promise(next => setTimeout(next, 50)); }
    await this.prepare(root, camera, scene);
  }
  /** Draws each piece once, off screen, always under the same number of lamps (one fewer and every material would compile again), so the first departure never stalls. It works in small bites and measures them, so the page stays free. */
  private async rehearse(generation: number, part: 'ship' | 'bridge') {
    const buffer = this.composer?.inputBuffer, r = this.renderer; if (!buffer || this.software) return; const rest = () => this.drained(400), began = performance.now(), alive = () => !this.disposed && generation === this.generation && !!this.composer && performance.now() - began < 4000, camera = new THREE.PerspectiveCamera(170, 1, .001, 500);
    const draw = (scene: THREE.Object3D, view: THREE.Camera, only?: THREE.Object3D) => { const was = r.getRenderTarget(), clear = r.autoClear, hidden: THREE.Object3D[] = []; if (only) scene.children.forEach(o => { if (o !== only && o !== this.ship.group && o.visible && !(o instanceof THREE.Light)) { o.visible = false; hidden.push(o); } }); const seen = only?.visible; if (only) only.visible = true; r.autoClear = true; r.setRenderTarget(buffer); r.render(scene, view); r.setRenderTarget(was); r.autoClear = clear; hidden.forEach(o => { o.visible = true; }); if (only) only.visible = seen!; };
    const each = async (root: THREE.Object3D, step: () => void) => { const all: THREE.Object3D[] = []; root.traverse(o => { if ((o as THREE.Mesh).isMesh || (o as THREE.Points).isPoints) all.push(o); }); const culled = all.map(o => o.frustumCulled), layers = all.map(o => o.layers.mask); let bite = 1; for (let i = 0; i < all.length; ) { if (!alive()) break; const from = i, to = i + bite, t = performance.now(); all.forEach((o, k) => { o.layers.mask = k >= from && k < to ? layers[k] : 0; o.frustumCulled = false; }); step(); all.forEach((o, k) => { o.layers.mask = layers[k]; o.frustumCulled = culled[k]; }); const took = performance.now() - t; bite = took < 5 ? Math.min(6, bite + 1) : 1; i = to; await rest(); } };
    try { const { ship, bridge } = this; if (part === 'ship') { camera.position.copy(ship.group.position); camera.updateMatrixWorld(); await each(ship.group, () => { ship.show(true); r.shadowMap.needsUpdate = !!this.settings.shadow; draw(this.scene, camera, ship.group); ship.show(this.outside && this.modelled); }); } else { await each(bridge.scene, () => draw(bridge.scene, camera)); for (const o of [this.rocks.group, this.tunnel.mesh, this.streaks.lines]) { if (!alive()) return; ship.show(false); draw(this.scene, camera, o); ship.show(this.outside && this.modelled); await rest(); } } } catch { /* A rehearsal is never worth an error. */ }
  }
  /** Compiles for the buffer that will really be drawn to; otherwise the driver compiles again at first sight. */
  private async prepare(root: THREE.Object3D, camera: THREE.Camera, scene?: THREE.Scene, target: THREE.WebGLRenderTarget | null = this.composer?.inputBuffer ?? null) { const generation = this.generation; try { this.renderer.setRenderTarget(target); const done = this.renderer.compileAsync(root, camera, scene); this.renderer.setRenderTarget(null); await within(done, 20000); } catch { this.renderer.setRenderTarget(null); } if (generation === this.generation && !this.disposed) { this.prepared.add(root); this.invalidate(); } }
  /** Cabin proportions follow the orientation, so it is built with the layout. */
  private buildCabin(portrait: boolean) {
    if (this.cabin) { disposeTree(this.cabin.scene); this.cabin.dispose(); } this.cabin = createCabin((this.live ?? this.reflections).texture, this.time, portrait, this.settings.hull); this.cabinPasses.forEach(p => { this.composer?.removePass(p); p.dispose(); }); this.cabinPasses = [];
    if (this.composer) { const depth = new ClearPass(false, true, false), inside = new RenderPass(this.cabin.scene, this.cabinCamera); inside.clear = false; const at = this.lens ? 2 : 1; this.composer.addPass(depth, at); this.composer.addPass(inside, at + 1); this.cabinPasses = [depth, inside]; }
    void this.prepare(this.cabin.scene, this.cabinCamera);
  }
  private teardown() {
    this.generation++; this.waiting.splice(0).forEach(w => w(false));
    this.sites.forEach(site => { if (site.planet) { this.scene.remove(site.planet.group); disposeTree(site.planet.group); } site.maps?.dispose(); site.near?.dispose(); this.scene.remove(site.orbit); disposeTree(site.orbit); }); this.sites = [];
    if (this.galaxy) { this.galaxy.map.dispose(); disposeTree(this.galaxy.group); this.scene.remove(this.galaxy.group); }
    this.scene.remove(this.halo); for (const o of [this.sky.group, this.streaks.lines, this.ship.group, this.tunnel.mesh, this.rocks.group, this.motes.points]) { this.scene.remove(o); disposeTree(o); } this.sky.dispose(); this.ship.dispose(); this.rocks.material.dispose(); disposeTree(this.bridge.scene); disposeTree(this.cabin.scene); this.nebula?.dispose(); this.nebula = null; this.cabin.dispose(); this.cabin = undefined as unknown as Cabin; this.cabinPasses = [];
    this.painter?.dispose(); this.painter = null; this.weather?.dispose(); this.weather = null; this.reflections.dispose(); this.live?.dispose(); this.live = null; this.composer?.dispose(); this.composer = null; this.lens = null; this.portrait = null;
  }
  setTier(tier: Tier, automatic = this.automatic, rung = 0) {
    this.automatic = automatic; this.rung = rung; if (!this.budget) { this.tier = tier; setUniverse({ tier }); return; } if (tier === this.tier) { this.budget = new FrameBudget(tier, automatic, rung, this.budget.refresh); this.applyResolution(); return; }
    // The still picture takes over while the scene is rebuilt, then hands it back.
    this.tier = tier; if (this.cabin) this.teardown(); this.ready = false; setUniverse({ tier, status: 'loading' }); this.build(); this.resize(true);
  }
  /** Positions depend on the orientation only, never on a size that might not exist yet. */
  private arrange(portrait: boolean) {
    this.portrait = portrait; const count = this.destinations.length, old = new Map(this.sites.map(site => [site.slug, site])); this.buildCabin(portrait);
    if (this.galaxy) { this.galaxy.map.dispose(); disposeTree(this.galaxy.group); this.scene.remove(this.galaxy.group); }
    this.galaxy = createGalaxy(this.settings, galaxyExtent(count), portrait, this.time); this.scene.add(this.galaxy.group); void this.prepare(this.galaxy.group, this.camera, this.scene);
    this.sites = this.destinations.map((item, index) => {
      const at = new THREE.Vector3(...destinationPosition(index, count, portrait)), identity = identityOf({ ...item }), previous = old.get(item.slug); if (previous) { this.scene.remove(previous.orbit); disposeTree(previous.orbit); }
      const [sx, sz] = portrait ? [.52, 1.26] : [1.16, .92], radius = Math.hypot(at.x / sx, at.z / sz), points = Array.from({ length: 200 }, (_, i) => { const a = i / 200 * Math.PI * 2; return new THREE.Vector3(Math.cos(a) * radius * sx, at.y, Math.sin(a) * radius * sz); });
      const orbit = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(points), new THREE.LineBasicMaterial({ color: '#a9bdd6', transparent: true, opacity: .06, depthWrite: false, blending: THREE.AdditiveBlending })); this.scene.add(orbit);
      const site: Site = { slug: item.slug, at, size: identity.size, extent: identity.size * 1.2, identity, orbit, planet: previous?.planet ?? null, maps: previous?.maps ?? null, near: previous?.near ?? null, coarse: previous?.coarse ?? false, light: 0, slot: 0, shown: previous?.planet ? 1 : 0 };
      if (site.planet) { site.planet.group.position.copy(at); site.extent = identity.size * site.planet.extent; } return site;
    });
  }
  /** Resolves on a later frame, so painting never blocks one. */
  private turnToPaint = () => new Promise<boolean>(resolve => { this.waiting.push(resolve); });
  private wanted() { return 'slug' in this.place ? this.place.slug : this.place.kind === 'threshold' ? this.sites[0]?.slug : null; }
  /** Kept out of the main bundle; also used by scripts/paint-planets.mjs. */
  async openPainter() { const { Painter: Tool } = await import('./painter'); return this.painter ??= new Tool(this.renderer); }
  private async maps(slug: string, identity: Identity, size: number, step: () => Promise<boolean>): Promise<Maps | null> {
    if (isPainted(slug)) for (let s = size; s >= 256; s /= 2) try { return await loadMaps(slug, s, this.renderer, step); } catch { /* A smaller picture may still get through. With no AVIF or no network, it is painted here instead. */ }
    return (await this.openPainter()).paint(identity, seedOf(slug), Math.min(size, 512), step);
  }
  /** One long task. The world being visited comes first, at full quality; then all the others at once, small; then the sky and sharper ground, one world at a time.
   *  The galaxy itself needs only the small picture, so it is complete within seconds, never half empty. */
  private async tend(generation: number) { for (let attempt = 0; attempt < 4; attempt++) { try { await this.work(generation); return; } catch { if (this.disposed || generation !== this.generation) return; await new Promise(done => setTimeout(done, 1500 * (attempt + 1))); } } }
  private async work(generation: number) {
    const alive = () => !this.disposed && generation === this.generation, step = async () => await this.turnToPaint() && alive(); let bundled = this.sites.length > 0 && this.sites.every(s => s.planet), clear = false, dressed = false;
    for (const o of [this.streaks.lines, this.tunnel.mesh, this.motes.points, this.halo]) void this.prepare(o, this.camera, this.scene); for (const t of this.ship.textures) { this.renderer.initTexture(t); if (!await step()) return; }
    const swapWeather = (next: NonNullable<typeof this.weather>) => { const old = this.weather; this.weather = next; this.sites.forEach(s => s.planet?.setWeather(next.textures[0])); old?.dispose(); };
    const clouds = async () => { clear = true; const sky = isPainted('weather') ? await loadStrip('weather', this.settings.weather, 1, this.renderer, step).catch(() => null) : null; if (!alive()) { sky?.dispose(); return; }
      if (sky) swapWeather(sky); else if (!this.weather) { const painted = await (await this.openPainter()).paintWeather(256, step); if (painted && alive()) swapWeather({ textures: [painted.texture], dispose: () => painted.dispose() }); else painted?.dispose(); } };
    const reveal = async (slug: string, identity: Identity, maps: Maps, coarse: boolean) => {
      const planet = createPlanet(identity, seedOf(slug), maps, { settings: this.settings, weather: this.weather!.textures[0], environment: this.reflections.texture, time: this.time }); planet.group.scale.setScalar(identity.size);
      // Compile off the main path so a new world never freezes the flight.
      await this.prepare(planet.group, this.camera, this.scene);
      const now = alive() && this.sites.find(s => s.slug === slug); if (!now || now.planet) { disposeTree(planet.group); maps.dispose(); return; }
      planet.setWeather(this.weather!.textures[0]); now.planet = planet; now.maps = maps; now.coarse = coarse; now.extent = identity.size * planet.extent; planet.group.position.copy(now.at); this.scene.add(planet.group); this.stats.worlds = this.sites.filter(s => s.planet).length; this.invalidate();
      if (slug === this.wanted()) now.shown = 1; if (slug === this.wanted() && !this.flight) { copyPose(this.current, this.goal(this.place)); this.face(this.current, this.turn); this.reflectedFor = ''; }
    };
    const together = async () => {
      bundled = true; const all = await loadBundle(this.renderer, step).catch(() => null); if (!all) return; if (!alive()) { all.worlds.forEach(m => m.dispose()); all.weather.dispose(); return; } if (this.weather) all.weather.dispose(); else swapWeather(all.weather);
      // One world per frame. A graphics card compiles them side by side; without one they must take turns, or the page would freeze.
      const pending: Promise<void>[] = []; for (const { slug, identity } of [...this.sites]) { const maps = all.worlds.get(slug); if (!maps) continue; if (!await step()) break; all.worlds.delete(slug); if (this.sites.find(s => s.slug === slug)?.planet) { maps.dispose(); continue; } const one = reveal(slug, identity, maps, true); if (this.software) await one; else pending.push(one); }
      await Promise.all(pending); all.worlds.forEach(m => m.dispose());
    };
    const dress = async () => {
      dressed = true; const { sky } = this, full = sky.sharpen(alive, t => this.renderer.initTexture(t)).then(() => this.invalidate()), gas = await loadStrip('nebula', this.settings.wideTextures ? 512 : 256, 1, this.renderer, step).catch(() => null);
      if (!alive()) { gas?.dispose(); return; } if (gas) { this.nebula = gas; sky.setNebula(gas.textures[0]); this.invalidate(); } await full;
    };
    if (!await step()) return;
    while (alive()) {
      const wanted = this.wanted(), here = this.sites.find(s => s.slug === wanted);
      if (!here && !bundled) { await together(); continue; }
      if (!this.weather || (here && !clear)) { await clouds(); if (!this.weather) return; continue; }
      if (here?.planet && !bundled) { await together(); continue; }
      const target = here && (!here.planet || here.coarse || (this.settings.mapNear > this.settings.map && !here.near)) ? here : this.sites.find(s => !s.planet);
      if (!target && !dressed) { await dress(); continue; } if (!target && !clear) { await clouds(); continue; }
      const next = target ?? (this.software ? undefined : this.sites.find(s => s.coarse)); if (!next) { if (!await step()) return; continue; }
      const { slug, identity } = next, near = !!next.planet && !next.coarse, maps = await this.maps(slug, identity, near ? this.settings.mapNear : this.settings.map, step); if (!maps) return; const site = this.sites.find(s => s.slug === slug); if (!site || !alive()) { maps.dispose(); continue; }
      if (near) { for (const other of this.sites) if (other !== site && other.near) { if (other.maps) other.planet?.setMaps(other.maps); other.near?.dispose(); other.near = null; } site.near = maps; site.planet!.setMaps(maps); this.reflectedFor = ''; this.invalidate(); continue; }
      if (site.planet) { const old = site.maps; site.maps = maps; site.coarse = false; if (!site.near) site.planet.setMaps(maps); old?.dispose(); if (slug === this.wanted()) this.reflectedFor = ''; this.invalidate(); continue; }
      await reveal(slug, identity, maps, false);
    }
  }

  // ---- where the ship goes ------------------------------------------------------------------------------------
  private galaxyPose() {
    const portrait = this.portrait!, elevation = portrait ? .98 : .46, fov = portrait ? 44 : 38, probe = new THREE.PerspectiveCamera(fov, 1, .1, 400);
    const side = portrait ? 50 : Math.min(110, this.width * .09), short = this.height < 500, tiny = portrait && this.width < 350, top = short ? 78 : tiny ? 92 : 112, bottom = portrait ? Math.max(tiny ? 124 : 150, this.height * .205) : short ? 70 : 138, room = [2 - side * 4 / this.width, 2 - (top + bottom) * 2 / this.height], centre = (bottom - top) / this.height;
    probe.aspect = this.width / this.height; const direction = new THREE.Vector3(0, Math.sin(elevation), Math.cos(elevation)), v = new THREE.Vector3(), result = pose(); result.fov = fov; result.eye = portrait ? .08 : .1;
    for (let distance = 18; distance < 400; distance *= 1.03) {
      probe.position.copy(direction).multiplyScalar(distance); probe.lookAt(0, 0, 0); probe.updateProjectionMatrix(); probe.updateMatrixWorld();
      let left = 9, right = -9, low = 9, high = -9; for (const site of this.sites) { v.copy(site.at).project(probe); const r = site.size * 1.2 / (distance * Math.tan(fov * Math.PI / 360)); left = Math.min(left, v.x - r / probe.aspect); right = Math.max(right, v.x + r / probe.aspect); low = Math.min(low, v.y - r); high = Math.max(high, v.y + r); if (v.z > 1) high = 9; }
      if (right - left <= room[0] && high - low <= room[1]) { result.position.copy(probe.position); result.shiftX = -(left + right) / 2; result.shiftY = centre - (low + high) / 2; break; }
    }
    this.moor(result); return result;
  }
  /** Where the ship waits in the galaxy, as a place on screen and a distance in ship lengths: the widest gap between the worlds, their names and the edges. */
  private berth = { x: .6, y: -.6, run: 5.4 };
  private moor(view: Pose) {
    const { width: W, height: H } = this, probe = new THREE.PerspectiveCamera(view.fov, W / H, .1, 400), v = new THREE.Vector3(), half = Math.tan(view.fov * Math.PI / 360); probe.position.copy(view.position); probe.lookAt(0, 0, 0); probe.updateMatrixWorld();
    const worlds = this.sites.map(s => { v.copy(s.at).project(probe); return { x: (v.x + view.shiftX + 1) / 2 * W, y: (1 - v.y - view.shiftY) / 2 * H, r: s.extent * H / 2 / half / probe.position.distanceTo(s.at) }; }), foot = H < 500 ? 56 : this.portrait ? 128 : 92, most = Math.min(H * .15, W * .2); let best = -1;
    for (let i = 1; i < 32; i++) for (let j = 8; j < 32; j++) { const x = i / 32 * W, y = j / 32 * H; let room = Math.min(x, W - x, (H - foot - y) * 1.15, most); for (const s of worlds) room = Math.min(room, Math.hypot(x - s.x, y - s.y) - s.r * .9, Math.hypot(Math.max(0, Math.abs(x - s.x) - 64), Math.max(0, Math.abs(y - s.y - s.r * .75 - 14) - 16))); const score = room + y / H * 9; if (score > best) { best = score; this.berth = { x: x / W * 2 - 1, y: 1 - y / H * 2, run: 1.4 * H / (4 * half * Math.max(14, room)) }; } }
  }
  /** Stands off a world at its own phase angle, so each arrival has its own light. */
  private standOff(site: Site, phase: number, height: number, sign: number) { return SUN.clone().setY(0).normalize().applyAxisAngle(UP, phase * Math.PI / 180 * sign).setY(height).normalize(); }
  private goal(place: Place): Pose {
    const out = pose(), portrait = this.portrait!, aspect = this.width / this.height; if (place.kind === 'galaxy') return this.galaxyPose();
    if (place.kind === 'ambient') { const reach = galaxyExtent(this.sites.length); out.position.set(reach * 1.5, 7, reach * .4); out.look.copy(out.position).add(new THREE.Vector3(-.95, .02, .42)); out.fov = 30; out.outside = true; out.x = portrait ? .1 : .6; out.y = portrait ? .62 : .42; return out; }
    const site = place.kind === 'threshold' ? this.sites[0] : this.sites.find(s => s.slug === place.slug); if (!site) return this.galaxyPose(); const index = this.sites.indexOf(site), sign = index % 2 ? 1 : -1;
    const stand = (share: number, phase: number, height: number) => { out.position.copy(site.at).addScaledVector(this.standOff(site, phase, height, sign), site.extent / (share * Math.tan(out.fov * Math.PI / 360))); out.look.copy(site.at); };
    if (place.kind === 'threshold') { out.fov = portrait ? 50 : 40; stand(portrait ? .3 : .5, 96, .1); out.x = portrait ? .16 : .3; out.y = portrait ? .17 : .15; out.eye = portrait ? .62 : 1.12; return out; }
    if (place.kind === 'world') { out.fov = 34; stand(portrait ? Math.min(.46, 1.02 * aspect) : Math.min(.98, .62 * aspect), site.identity.phase + 14, .1); out.x = portrait ? .1 : .5; out.y = portrait ? .34 : .04; out.eye = -.7; return out; }
    const small = portrait && this.height < 700; stand(portrait ? Math.min(small ? .27 : .4, .9 * aspect) : Math.min(.74, .52 * aspect), site.identity.phase, .16); out.x = portrait ? 0 : .38; out.y = small ? .52 : portrait ? .4 : .06; out.eye = portrait ? .3 : .32; return out;
  }
  /** Orientation of the view for a pose: face the subject, then move it to its place on screen. */
  private face(p: Pose, out: THREE.Quaternion, from = p.position) {
    const m = new THREE.Matrix4().lookAt(from, p.look, UP), half = Math.tan(p.fov * Math.PI / 360), aspect = this.width / Math.max(1, this.height); out.setFromRotationMatrix(m);
    return out.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.atan(p.y * half), Math.atan(p.x * half * aspect), 0, 'YXZ')));
  }
  go(place: Place) {
    this.requested = true; if (placeKey(place) === placeKey(this.place) && this.arrived) return; const from = this.place, first = !this.arrived; this.place = place; if (!this.width) return; if (place.kind === 'threshold') this.cruising = 0; this.dwell = 0;
    steering.azimuth = steering.tilt = 0; const to = this.goal(place), settle = () => { copyPose(this.current, to); this.face(this.current, this.turn); this.flight = null; this.dip = 0; setUniverse({ flying: false, phase: place.kind === 'focus' ? 'arrived' : 'idle', bound: place.kind === 'focus' ? place.slug : null }); this.field(place); this.invalidate(); };
    if (first) { this.arrived = true; settle(); return; }
    if (this.still) { settle(); return; }
    // An interrupted flight continues from where the ship is; if we were watching from outside, a short dip hides the return aboard.
    const wasOutside = this.outside; this.azimuth = this.tilt = 0; if (wasOutside) this.dip = 1; const same = 'slug' in from && 'slug' in place && from.slug === place.slug, far = (k: Place['kind']) => k === 'ambient';
    const manner: Manner = far(place.kind) || (far(from.kind) && place.kind !== 'focus') ? 'cut' : same || place.kind === 'galaxy' || place.kind === 'threshold' ? 'glide' : 'voyage', phone = this.portrait;
    // Coming home, the film of the ship starts at once, behind one short breath of darkness.
    if (place.kind === 'threshold') { settle(); this.dip = 1; return; }
    if (manner === 'cut') { this.dip = 1; const start = copyPose(pose(), to); if (!to.outside) start.position.sub(to.look).multiplyScalar(1.16).add(to.look); copyPose(this.current, start); this.face(this.current, this.turn); this.flight = to.outside ? null : this.plan('cut', start, to, 1.8); setUniverse({ flying: false, phase: 'idle', bound: null }); return; }
    const seconds = manner === 'voyage' ? (place.kind === 'world' ? (phone ? 2.5 : 3) : phone ? 3.9 : 4.9) : same ? 1.2 : from.kind === 'threshold' ? (phone ? 2 : 2.5) : phone ? 1.6 : 2;
    this.flight = this.plan(manner, this.current, to, seconds); this.field(place); const told = manner === 'voyage' && place.kind === 'focus'; setUniverse({ flying: true, phase: told ? 'plot' : 'idle', bound: told ? (place as { slug: string }).slug : null }); if (manner === 'voyage' && 'slug' in place && from.kind === 'galaxy') this.chosenAt = 0;
  }
  /** Lays the rocks for this leg, or clears them. */
  private field(place: Place) {
    const site = place.kind === 'focus' ? this.sites.find(s => s.slug === place.slug) : null; this.rocks.group.visible = !!site; if (!site) return; const to = this.flight?.to ?? this.goal(place), course = this.flight?.course ?? { points: [to.position, to.position, to.position, to.position].map(v => v.clone()) as Course['points'], length: 0 }; this.rocks.lay(course, site.at, site.size, seedOf(site.slug) * 1000 | 0);
  }
  /** The camera for this instant. It always chooses for itself; the voyage underneath never depends on it. */
  private choose(): Shot {
    const { flight, place } = this; if (place.kind === 'ambient') return 'moored'; if (flight?.manner === 'opening' && flight.t < CUTS.opening[1]) return 'opening';
    if (this.angle && place.kind !== 'world') return this.angle; if (flight?.manner === 'voyage' && flight.t >= PASS[0] && flight.t < PASS[1]) return 'pass'; if (place.kind === 'world') return 'bare';
    if (flight?.manner === 'voyage' && this.modelled && flight.t >= TRAIL[0] && flight.t < TRAIL[1]) return 'chase'; if (place.kind === 'focus' && !flight && !this.still && this.modelled && this.boarded) { let t = this.dwell % ROUND; for (const [shot, seconds] of this.rank() % 2 ? REVERSE : ORBIT) { if (t < seconds) return shot; t -= seconds; } } if (place.kind === 'threshold' && !flight && (this.modelled || !this.ready)) return 'cruise'; if (place.kind === 'galaxy' && this.modelled) return 'exterior'; return flight?.manner === 'voyage' || place.kind === 'focus' ? 'bridge' : 'deck';
  }
  private plan(manner: Manner, start: Pose, to: Pose, seconds: number): Flight {
    const from = copyPose(pose(), start), toTurn = this.face(to, new THREE.Quaternion()), fromTurn = this.turn.clone(), span = to.position.clone().sub(from.position), length = span.length(), arriving = to.look.clone().sub(to.position).normalize();
    // Bank away from the world just visited before turning to the next one.
    const near = this.sites.find(s => s.at.distanceTo(from.position) < s.size * 7), leaving = span.clone().normalize(); if (near) leaving.addScaledVector(from.position.clone().sub(near.at).normalize(), .75); leaving.y += .1; leaving.normalize();
    const course = manner === 'voyage' ? plot(from.position, leaving, to.position, arriving, this.sites.map(s => ({ at: s.at, radius: s.size * 1.9 }))) : { points: [from.position.clone(), from.position.clone().lerp(to.position, .33).setY(lerp(from.position.y, to.position.y, .33) + (length > 12 ? length * .06 : 0)), from.position.clone().lerp(to.position, .66).setY(lerp(from.position.y, to.position.y, .66) + (length > 12 ? length * .06 : 0)), to.position.clone()] as Course['points'], length };
    /* The passage is filmed from starboard, where the name on the hull reads the right way up. */ return { manner, from, to, fromTurn, toTurn, course, t: 0, seconds, side: 1 };
  }
  skip() { if (this.flight) { this.flight.t = 1; this.dip = 0; this.invalidate(); } }
  setActive(active: boolean) { if (this.active === active) return; this.active = active; this.budget?.pause(performance.now(), 600); if (active) { this.last = 0; this.invalidate(); if (!this.frameId) this.frameId = requestAnimationFrame(this.frame); } }
  setStill(still: boolean) { this.still = still; if (still) this.skip(); this.invalidate(); }
  invalidate() { this.dirty = true; }

  private resize(force = false) {
    const box = this.host.getBoundingClientRect(), width = Math.round(box.width), height = Math.round(box.height);
    // A hidden or not-yet-laid-out container has no size: keep waiting, place nothing.
    if (width < 2 || height < 2 || !this.budget) return; if (!force && width === this.width && height === this.height) return;
    this.width = width; this.height = height; const portrait = width / height < .86; if (portrait !== this.portrait) this.arrange(portrait);
    this.applyResolution(); this.camera.aspect = this.cabinCamera.aspect = width / height; this.labelSizes.clear(); this.budget.pause(performance.now(), 800);
    if (this.arrived) { this.flight = null; this.dip = 0; setUniverse({ flying: false }); copyPose(this.current, this.goal(this.place)); this.face(this.current, this.turn); this.field(this.place); } else if (this.requested) this.go(this.place); this.invalidate();
  }
  private applyResolution() {
    const { scale, msaa } = this.budget.rungs, dense = Math.min(devicePixelRatio || 1, this.settings.maxPixelRatio, Math.sqrt(this.settings.pixels / Math.max(1, this.width * this.height))), ratio = Math.max(.5, dense * scale), samples = Math.min(this.settings.msaa, msaa, ratio > 1.4 ? 2 : 4); this.renderer.setPixelRatio(ratio);
    if (this.composer) { if (this.composer.multisampling !== samples) this.composer.multisampling = samples; this.composer.setSize(this.width, this.height, false); } else this.renderer.setSize(this.width, this.height, false); Object.assign(this.stats, { scale, ratio, rung: this.budget.rung });
  }

  // ---- frame --------------------------------------------------------------------------------------------------
  private frame = (now: number) => {
    this.frameId = 0; if (this.disposed || !this.active) return; this.frameId = requestAnimationFrame(this.frame); if (!this.width || !this.arrived || !this.budget) return;
    if (this.ready && ++this.tick % this.budget.stride) return; this.waiting.splice(0, this.settings.paintsPerFrame).forEach(go => go(true));
    const elapsed = this.last ? now - this.last : 16; this.last = now; const delta = Math.min(elapsed / 1000, .05);
    if (!this.ready) { this.budget.listen(elapsed); if (!this.presentable(now)) return; if (this.dressed !== 'done') { this.dress(); return; } this.ready = true; if (this.flight?.manner === 'opening' && (!this.modelled || performance.now() > 7000)) this.skip(); this.budget.pause(now, 2500); setUniverse({ status: 'ready' }); this.dirty = true; }
    if (this.still && !this.dirty) return; this.dirty = false; if (!this.still) { this.time.value += delta; spin.advance(Math.min(elapsed, 500) / 1000); }
    try { this.step(this.still ? 0 : delta); this.reflect(); this.render(); this.faults = 0; } catch (error) { // One bad frame is dropped. Several in a row mean the scene is broken: start again, lighter.
      if (++this.faults > 4) { console.warn('The 3D scene was restarted.', error); this.onLost(); } return; }
    this.stats.frames++; this.stats.median = this.budget.lastMedian; this.placeLabels(now); if (this.still) return;
    const verdict = this.budget.sample(now, elapsed); this.stats.stride = this.budget.stride; if (!verdict) return; if (verdict === 'rung') { this.rung = this.budget.rung; this.applyResolution(); } else if (verdict !== 'pace') { if ('tier' in verdict) this.setTier(verdict.tier); else { setUniverse({ still: true, settled: true }); return; } }
    if (this.automatic && !this.software) remember(this.gpu, { tier: this.tier, rung: this.rung });
  };
  /** The very first full picture is the heaviest one. It is drawn behind the still, twice, and shown only when the graphics card has finished. */
  private dress() { if (this.dressed) return; this.dressed = 'drawing'; const generation = this.generation, once = () => { try { this.step(0); this.reflect(); this.render(); } catch { /* The visible frames have their own recovery. */ } return this.drained(2500); }; void once().then(() => { if (generation === this.generation && !this.disposed) return once(); }).then(() => { if (generation === this.generation) this.dressed = 'done'; }); }
  /** The scene replaces the still picture once its subject is there and can be drawn without a pause. When something is missing for too long, it opens with what it has. */
  private presentable(now: number) {
    const { kind } = this.place, waited = now - this.startedAt, wanted = this.wanted(), worlds = wanted ? this.sites.some(s => s.slug === wanted && s.planet && !s.coarse) : this.stats.worlds >= this.sites.length, shown = this.prepared.has(this.sky.group) && this.finished;
    if (!shown) return waited > 24000; const ship = this.modelled || this.grounded === this.generation || waited > 8000, crew = kind === 'threshold' || kind === 'ambient' ? ship : this.boarded || waited > (kind === 'galaxy' ? 1200 : 3200); return (crew && (kind === 'ambient' || worlds)) || waited > (kind === 'galaxy' ? 15000 : 11000);
  }
  /** Seconds since a world was chosen; past the end, the ring of light is hidden. */
  private chosenAt = 9; private halo = new THREE.Mesh(new THREE.RingGeometry(1, 1.014, 128), new THREE.MeshBasicMaterial({ color: '#dcecff', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
  /** The Observatory: seconds of star rise, and how far the star has cleared the horizon. */
  private rising = false; private risen = 0; private glare = 0;
  /** Cabin lamps rise from dusk when the visitor comes aboard. */
  private dawn = 0; private glow = 0; private readonly starlight = new THREE.Color('#c9d8f2'); private readonly shineOf = new THREE.Color();
  /** Planetshine: near a world, the shaded side of the hull takes the colour of its air. It tints a lamp that already exists, so no material changes and nothing is compiled. */
  private shine(rate: (r: number) => number) { const site = this.place.kind === 'focus' ? this.sites[this.rank()] : undefined, near = site && (!this.flight || this.flight.manner !== 'voyage' || this.flight.t > .72) ? 1 : 0; this.glow += (near - this.glow) * rate(1.4); if (site) this.shineOf.set(site.identity.air); this.fill.color.copy(this.starlight).lerp(this.shineOf, this.glow * .62); return this.glow; }
  /** Out of the jump the hull is still dark, and the star of the new world lights it little by little. */
  private daybreak() { const flight = this.flight; return flight?.manner === 'voyage' && flight.t > .62 ? .42 + .58 * soft((flight.t - .66) / .32) : 1; }
  private v = new THREE.Vector3(); private w = new THREE.Vector3(); private q = new THREE.Quaternion(); private m = new THREE.Matrix4(); private one = new THREE.Vector3();
  private along(heading: THREE.Vector3, out: THREE.Quaternion) { return out.setFromRotationMatrix(this.m.lookAt(this.one.set(0, 0, 0), heading, UP)); }
  private step(delta: number) {
    const { current, camera, turn } = this, flight = this.flight, rate = (r: number) => delta ? 1 - Math.exp(-delta * r) : 1; let speed = 0, jump = 0, thrust = this.place.kind === 'threshold' && !flight ? .4 + .1 * Math.sin(this.time.value * .23) + .05 * Math.sin(this.time.value * .61) : this.place.kind === 'ambient' ? .2 + .06 * Math.sin(this.time.value * .19) : .06, burn = 0;
    if (flight) {
      if (this.ready) flight.t = Math.min(1, flight.t + delta / flight.seconds); const { t, manner, from, to, course } = flight, voyage = manner === 'voyage', s = voyage ? sailed(t) : covered(t); pointOn(course, s, current.position); current.look.copy(to.look);
      if (voyage) {
        jump = jumpAt(t); thrust = thrustAt(t); burn = soft((t - .16) / .2) * (1 - soft((t - .64) / .1)); speed = Math.max(jump, burn * .35); headingOn(course, s, this.v); this.along(this.v, this.q);
        if (t < .62) turn.copy(flight.fromTurn).slerp(this.q, soft(soft(t / .32))); else turn.copy(this.q).slerp(flight.toTurn, soft((t - .62) / .32));
        // The lens opens with the acceleration and closes gently on arrival.
        const back = soft((t - .62) / .34), k = 1 - soft(t / .26); current.eye = t < .5 ? lerp(from.eye, .34, soft(t / .16)) : lerp(.34, to.eye, back); current.fov = lerp(lerp(from.fov, 40, soft(t / .28)) + jump * 9, to.fov, back); current.shiftX = from.shiftX * k; current.shiftY = from.shiftY * k; if (this.place.kind === 'focus' && t < 1) setUniverse({ phase: phaseAt(t) });
      } else {
        const k = soft(soft(t)); turn.copy(flight.fromTurn).slerp(flight.toTurn, k); current.fov = lerp(from.fov, to.fov, k); current.shiftX = lerp(from.shiftX, to.shiftX, k); current.shiftY = lerp(from.shiftY, to.shiftY, k); thrust = .06 + Math.sin(t * Math.PI) * .4;
        // Boarding and leaving: the visitor walks through the deck while the ship turns.
        current.eye = manner === 'opening' ? lerp(to.eye + .5, to.eye, soft((t - .5) / .5)) : lerp(from.eye, to.eye, from.eye > to.eye ? soft(t * 1.7) : soft(t * 1.3 - .3)); speed = manner === 'glide' && course.length > 12 ? speedAt(t) * .2 : 0;
      }
      // Cuts between inside and outside happen in a short breath of darkness, prepared in advance.
      const cuts = manner === 'opening' ? [CUTS.opening[1]] : voyage ? this.place.kind === 'world' || !this.modelled ? PASS : [...PASS, ...TRAIL] : []; for (const cut of cuts) { const gap = Math.abs(t - cut) * flight.seconds; if (gap < .16) this.dip = Math.max(this.dip, soft(1 - gap / .16)); }
      if (t >= 1) { copyPose(current, to); turn.copy(flight.toTurn); this.flight = null; speed = 0; this.reflectedFor = ''; setUniverse({ flying: false, ...(this.place.kind === 'focus' ? { phase: 'arrived' as const } : {}) }); }
    }
    if (this.place.kind === 'threshold' && !flight) this.cruising += delta; if (this.place.kind === 'focus' && !flight) this.dwell += delta; const shot = this.choose(), before = this.shot, rigs = shot === 'chase' || shot === 'exterior', fresh = shot !== before && !(rigs && (before === 'chase' || before === 'exterior')); if (fresh) { this.dip = Math.max(this.dip, this.still ? 0 : .96); this.orbit = shot === 'exterior' && this.place.kind !== 'galaxy' ? 1 : 0; this.helm = this.seat(); this.reflectedFor = ''; } this.shot = shot; const outside = this.outside = !INSIDE.has(shot);
    this.jump += (jump - this.jump) * rate(14); this.thrust += (thrust - this.thrust) * rate(5.5); this.dip = this.dip < .004 || !delta ? 0 : this.dip * Math.exp(-delta * 6);
    this.azimuth += (steering.azimuth - this.azimuth) * rate(4.5); this.tilt += (steering.tilt - this.tilt) * rate(4.5); const free = this.still ? 0 : 1; this.headX += (steering.pointerX * free - this.headX) * rate(2.2); this.headY += (steering.pointerY * free - this.headY) * rate(2.2);
    // Inertia: the cabin answers acceleration and turns a little late.
    this.sway.x += ((speed - this.speed) * 6 - this.sway.x) * rate(3); this.speed += (speed - this.speed) * rate(5);
    const { v, w } = this, place = this.place, wide = place.kind === 'galaxy'; let shift = 1;
    if (this.flight) { camera.position.copy(current.position); camera.quaternion.copy(turn); }
    else { // Holding position: dragging moves the ship around what it is looking at.
      const drift = this.still ? 0 : Math.sin(this.time.value * .07) * .03, swing = shot === 'exterior' && !wide ? 0 : this.azimuth; v.copy(current.position).sub(current.look).applyAxisAngle(UP, swing + drift); const flat = Math.hypot(v.x, v.z), length = v.length(), raised = clamp(Math.atan2(v.y, flat) + (shot === 'exterior' && !wide ? 0 : this.tilt), -.35, 1.35); if (flat > .001) { const k = Math.cos(raised) * length / flat; v.set(v.x * k, Math.sin(raised) * length, v.z * k); }
      const rise = shot === 'deck' && place.kind === 'focus'; if (rise) { // From the Observatory the ship drifts out of the world's shadow, and the star comes up over its edge.
        const site = this.sites.find(s => s.slug === (place as { slug: string }).slug)!; this.risen = this.still ? 15 : this.risen + delta; const far = site.size / ((this.portrait ? .46 : .66) * Math.tan(current.fov * Math.PI / 360)), edge = Math.asin(site.size / far), a = edge + lerp(-.05, .05, soft(this.risen / 24)) + this.tilt * .12;
        w.copy(SUN).cross(UP).normalize(); this.one.copy(w).cross(SUN).normalize(); w.multiplyScalar(-.8).addScaledVector(this.one, -.6).normalize(); v.copy(SUN).negate().applyAxisAngle(w, a).applyAxisAngle(SUN, this.azimuth * .5).multiplyScalar(far); this.glare = soft((a - edge + .02) / .05); } else this.glare = 0; camera.position.copy(v).add(current.look); this.face(current, camera.quaternion, camera.position);
    }
    const rise = !this.flight && shot === 'deck' && place.kind === 'focus'; if (rise !== this.rising) { this.rising = rise; this.risen = 0; this.reflectedFor = ''; if (!this.still) this.dip = .96; }
    camera.fov = current.fov; if (rigs) shift = this.follow(flight, fresh, rate, shot === 'exterior' && !wide); else if (outside) { shift = 0; this.film(flight ? shot === 'pass' ? (flight.t - PASS[0]) / (PASS[1] - PASS[0]) : flight.t / CUTS.opening[1] : 0, flight); }
    camera.updateProjectionMatrix(); camera.projectionMatrix.elements[8] -= current.shiftX * shift; camera.projectionMatrix.elements[9] -= current.shiftY * shift; camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert(); camera.updateMatrixWorld();

    const chosen = 'slug' in place ? place.slug : place.kind === 'threshold' ? this.sites[0]?.slug : null, near = this.sites.find(s => s.slug === chosen), aspect = this.width / this.height; let cx = 0, cy = 0, nearness = 0; if (near) { w.copy(near.at).project(camera); cx = clamp(w.x, -1, 1); cy = clamp(w.y, -1, 1); nearness = soft((near.size / camera.position.distanceTo(near.at) - .04) / .16) * (1 - this.jump); }
    // The room shares the camera's orientation; only the visitor's head moves inside it.
    const room = shot === 'bridge' ? this.bridge : this.cabin, inside = (shot === 'bridge' && this.boarded) || (shot === 'deck' && current.eye > CABIN_LIMIT && this.prepared.has(this.cabin.scene)); this.inner = inside ? room.scene : null; this.cabinPasses.forEach(p => { p.enabled = inside; }); if (this.cabinPasses[1]) (this.cabinPasses[1] as RenderPass).mainScene = room.scene;
    this.dawn = outside ? .15 : this.dawn + (1 - this.dawn) * rate(1.1); const c = this.cabinCamera;
    if (shot === 'bridge') {
      const seat = this.seat(), h = this.helm; seat.forEach((x, i) => { h[i] += (x - h[i]) * rate(2.6); }); c.fov = h[5] + this.jump * 5; c.position.set(h[0] + this.headX * .07, h[1] - this.headY * .035 + Math.sin(this.time.value * .5) * .004 * free, h[2] + this.sway.x * .05); c.rotation.set(h[3], h[4], 0, 'YXZ'); c.updateProjectionMatrix(); c.updateMatrixWorld();
      if (chosen && place.kind !== 'threshold') this.bridge.setNav(this.names.get(chosen) ?? '', flight ? NAV[getUniverse().phase] ?? 'Under way' : 'In orbit');
      this.bridge.setDawn(this.dawn); this.bridge.light(near?.identity.air ?? '#b8d0ea', rate(2), cx, cy); this.bridge.update({ delta, thrust: this.thrust, warp: this.jump, phase: flight?.manner === 'voyage' ? flight.t < .4 || flight.t > .6 ? 1 : .3 : 0, nearness: wide ? .25 : nearness });
    } else if (inside) { c.fov = current.fov; c.updateProjectionMatrix(); this.cabin.group.quaternion.copy(camera.quaternion); c.quaternion.copy(camera.quaternion); c.position.set(this.headX * .035, -this.headY * .02 + this.sway.x * .02, current.eye + this.speed * .05).applyQuaternion(camera.quaternion); this.cabin.setTravel(this.speed); this.cabin.setDawn(this.dawn); this.cabin.light(near?.identity.air ?? '#b8d0ea', rate(2)); this.cabin.setSun(this.glare); }

    this.ship.show(outside && this.modelled); this.ship.setPower(outside ? this.thrust : 0, this.jump); if (outside) { this.ship.update(camera); const { position } = this.ship.group; w.copy(camera.position).sub(position).normalize(); const lit = this.shine(rate); this.fill.intensity = (.15 + 1.75 * soft(.62 - w.dot(SUN) * .9)) * (1 + .35 * lit); this.fill.target.position.copy(position); this.fill.position.copy(position).add(w).addScaledVector(UP, .45); this.sun.target.position.copy(this.ship.group.position); this.sun.position.copy(SUN).multiplyScalar(.7).add(this.ship.group.position); this.renderer.shadowMap.needsUpdate = !!this.settings.shadow && ((shot !== 'cruise' && !wide) || this.still || this.stats.frames % 2 === 0); } this.sun.intensity = (3.4 + (shot === 'cruise' ? .35 * Math.sin(this.time.value * .13) : 0)) * (1 - this.jump * .7) * this.daybreak();
    this.sky.group.visible = this.prepared.has(this.sky.group); this.drift(delta, outside, shot === 'cruise' || shot === 'moored');
    // The jump: stars draw out, a tunnel opens around the course, and space bends towards its end.
    const { lines, uniforms } = this.streaks, { mesh, uniforms: wall } = this.tunnel, moving = !!flight && this.speed > .02; lines.visible = moving && this.prepared.has(lines); mesh.visible = moving && this.jump > .01 && this.prepared.has(mesh);
    if (moving) { this.along(headingOn(flight!.course, flight!.manner === 'voyage' ? sailed(flight!.t) : covered(flight!.t), v), lines.quaternion); mesh.quaternion.copy(lines.quaternion); lines.position.copy(camera.position); mesh.position.copy(camera.position); uniforms.uSpeed.value = Math.min(1, burn * .55 + this.jump * .8 + (flight!.manner === 'voyage' ? 0 : this.speed)); uniforms.uLength.value = .12 + burn * burn * 2.2 + this.jump * 24; uniforms.uTravel.value += delta * (2 + burn * 12 + this.jump * 64); uniforms.uPixel.value = 2 * Math.tan(camera.fov * Math.PI / 360) / (this.height * this.renderer.getPixelRatio()); wall.uGain.value = this.jump * this.jump * .85; if (near) wall.uTint.value.set(near.identity.air); }
    if (this.lens) { this.lens.enabled = moving && this.jump > .015 && this.budget.rungs.lens; if (this.lens.enabled) { const u = (this.lens.fullscreenMaterial as THREE.ShaderMaterial).uniforms, t = flight!.t; w.copy(camera.position).addScaledVector(v, 50).project(camera); if (w.z < 1) u.uCentre.value.set(clamp(w.x * .5 + .5, -1, 2), clamp(w.y * .5 + .5, -1, 2)); u.uAspect.value = aspect; u.uPull.value = this.jump * (shot === 'exterior' ? .07 : outside ? .22 : 1); const entering = (t - .37) / .1, leaving = (t - .6) / .11, wave = entering > 0 && entering < 1 ? entering : leaving > 0 && leaving < 1 ? 1 - leaving : -1; u.uWave.value = wave * 1.25; u.uRipple.value = wave < 0 ? 0 : Math.sin(wave * Math.PI); } }

    if (delta || this.still) { if (near && !wide) this.sky.setMood(near.identity.air, near.identity.light, place.kind === 'focus' ? .95 : .6, near.at); else this.sky.setMood('#3f78b8', '#8a63b0', .6, camera.position); } this.sky.dim.value = 1 - this.jump * .85; this.sky.follow(camera, this.renderer.getPixelRatio(), camera.position); this.sky.update(delta, camera, !!flight || place.kind === 'world'); this.galaxy.setView(camera, this.height, this.renderer.getPixelRatio()); this.galaxy.gain.value += ((wide ? 1 : place.kind === 'ambient' ? .5 : 0) - this.galaxy.gain.value) * rate(1.6); this.galaxy.group.visible = this.galaxy.gain.value > .01 && this.prepared.has(this.galaxy.group); /* Rocks keep clear of the course, not of a camera flying behind the ship. */ this.rocks.group.visible = this.boarded && !(shot === 'chase' && this.flight) && place.kind === 'focus' && (!flight || flight.t > .6);
    const travelling = !!this.flight && this.flight.manner !== 'cut' && (outside || this.flight.t < .8) && this.flight.manner !== 'opening';
    for (const site of this.sites) {
      const mine = site.slug === chosen, bright = place.kind === 'focus' && mine ? 1 : site.slug === this.hover ? .8 : wide && site.slug === getUniverse().last ? .3 : 0; site.light += (bright - site.light) * rate(6); site.orbit.material.opacity = wide ? .085 + site.light * .5 : 0; site.orbit.visible = wide && !this.flight;
      // Neighbours step aside when they would sit behind the text, or crowd the chosen world. In the jump there are no worlds at all.
      let shown = 1; if (this.jump > .3) shown = 0; else if (!travelling && !wide) { if (place.kind === 'ambient' || (shot === 'cruise' && !mine)) shown = 0; else if (!mine) { w.copy(site.at).project(camera); if (w.z < 1 && ((this.portrait ? w.y < .02 : w.x < .1) || w.y > .7 || Math.hypot((w.x - cx) * aspect, w.y - cy) < 1.15)) shown = 0; } }
      if (site.planet) site.shown += (shown - site.shown) * rate(travelling || wide ? 5 : 8); if (site.planet) { site.planet.group.visible = site.shown > .02; if (site.planet.group.visible) { site.planet.group.scale.setScalar(site.size * Math.max(site.shown, .001) * (1 + (wide ? site.light * .06 : 0))); site.planet.update(this.time.value, delta, 1); } }
    }
    this.chosenAt = delta ? this.chosenAt + delta : 9; const opening = this.chosenAt / 1.1; this.halo.visible = opening < 1 && !!near && this.prepared.has(this.halo); if (this.halo.visible) { const grown = 1 - (1 - opening) ** 3; this.halo.position.copy(near!.at); this.halo.quaternion.copy(camera.quaternion); this.halo.scale.setScalar(near!.extent * (1.02 + grown * .62)); this.halo.material.opacity = .6 * (1 - opening) ** 1.5; }
    if (this.dip !== this.shownDip) { this.shownDip = this.dip; this.host.style.setProperty('--dip', this.dip.toFixed(3)); }
  }
  /** Dust streams past the hull while the ship is under way at its cruising pace. */
  private drift(delta: number, outside: boolean, alone: boolean) {
    const { points, uniforms } = this.motes, want = outside && this.jump < .05 && !this.flight ? alone ? .55 : .3 : 0; uniforms.uGain.value += (want - uniforms.uGain.value) * (delta ? 1 - Math.exp(-delta * 1.4) : 1); points.visible = uniforms.uGain.value > .01 && this.prepared.has(points); if (!points.visible) return;
    this.travelled.addScaledVector(this.one.set(0, 0, -1).applyQuaternion(this.ship.group.quaternion), delta * (.03 + this.thrust * .16)); uniforms.uFrom.value.copy(this.travelled).add(this.camera.position); uniforms.uPixel.value = this.renderer.getPixelRatio();
  }
  private inner: THREE.Scene | null = null; private names = new Map(this.destinations.map(d => [d.slug, d.name]));
  /** Where the visitor stands on the bridge: behind the pilot, to one side, so the world stays in view. [x, y, z, pitch, yaw, lens] */
  private seat() { const { kind } = this.place, flying = this.flight?.manner === 'voyage' && this.flight.t < .8; if (this.portrait) return kind === 'focus' && !flying ? [.34, 1.98, 2.75, -.3, .03, 56] : kind === 'galaxy' ? [.3, 2.5, 3.1, -.02, 0, 56] : [.36, 1.86, 2.5, -.1, .06, 58]; return flying ? [.62, 1.8, 1.95, -.075, .1, 50] : kind === 'focus' ? [-.6, 1.84, 2.1, -.06, .02, 48] : kind === 'galaxy' ? [.3, 2.35, 2.9, .06, 0, 50] : [-.72, 1.86, 2.2, -.05, 0, 48]; }
  /** Place of the visited world in the list; each one is filmed a little differently. */
  private rank() { const slug = 'slug' in this.place ? this.place.slug : ''; return Math.max(0, this.sites.findIndex(s => s.slug === slug)); }
  /** Chase and exterior: one rig. The ship flies ahead of the navigating camera; the exterior view swings around it. Returns how much of the framing shift applies. */
  private follow(flight: Flight | null, fresh: boolean, rate: (r: number) => number, swing: boolean) {
    const { camera, current, v, w } = this, ship = this.ship.group, wide = this.portrait ? 1.7 : 1, forward = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion), right = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion), up = new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion), focus = this.place.kind === 'focus', voyage = flight?.manner === 'voyage';
    this.orbit += ((swing ? 1 : 0) - this.orbit) * rate(2.1); const swung = soft(this.orbit), aside = voyage ? 1 - soft(flight.t / .2) + soft((flight.t - .74) / .24) : 1; /* On the approach the camera stands off the quarter, where the blades are seen turning, then falls in line. */ const quarter = voyage ? .5 * (1 - soft((flight.t - .70) / .15)) : 0, k = Math.max(swung * (1 - aside), quarter);
    // In the galaxy the ship keeps company at the edge of the view, clear of every world and every name.
    const galaxy = this.place.kind === 'galaxy', half = Math.tan(camera.fov * Math.PI / 360), run = galaxy ? this.berth.run / wide : (focus && !voyage ? 3.1 : 2.7) + this.jump * .7, x = galaxy ? this.berth.x * half * this.width / this.height * run : this.portrait ? 0 : focus ? .46 * aside : 0, lift = galaxy ? this.berth.y * half * run : this.portrait ? focus && !voyage ? .1 : -.24 : -.3;
    ship.position.copy(camera.position).addScaledVector(forward, run * SHIP * wide).addScaledVector(right, x * SHIP * wide).addScaledVector(up, lift * SHIP * wide);
    // Under way the bow follows the course and banks into it; at rest the ship lies across the view.
    if (voyage && flight.t < .8) { const s = sailed(flight.t); headingOn(flight.course, s, w); this.along(w, this.q); headingOn(flight.course, Math.min(1, s + .08), v); this.q.multiply(new THREE.Quaternion().setFromAxisAngle(this.one.set(0, 0, 1), clamp(v.cross(w).y * 1.8, -.4, .4))); } else this.along(w.copy(forward).setY(forward.y * .4).normalize().applyAxisAngle(UP, focus ? lerp(-.5, -1.2, swung) - this.azimuth * 1.7 * swung : galaxy ? -1.1 : -.22), this.q); if (fresh) this.shipTurn.copy(this.q); else this.shipTurn.slerp(this.q, rate(1.9)); ship.quaternion.copy(this.shipTurn);
    if (k > .001) { const [round, high] = STANDS[this.rank() % STANDS.length], a = round + this.azimuth * 1.6 + (this.still ? 0 : Math.sin(this.time.value * .06) * .1), e = clamp(high + this.tilt, -.5, 1), far = (1.75 + this.jump * .3) * SHIP * wide, p = copyPose(pose(), current); w.copy(forward).multiplyScalar(-Math.cos(a) * Math.cos(e)).addScaledVector(right, Math.sin(a) * Math.cos(e)).addScaledVector(up, Math.sin(e)).multiplyScalar(far).add(ship.position); p.look.copy(ship.position); p.fov = 36; p.x = 0; p.y = this.portrait ? .05 : 0; this.face(p, this.q, w); camera.position.lerp(w, k); camera.quaternion.slerp(this.q, k); camera.fov = lerp(camera.fov, 36 + this.jump * 8, k); }
    return 1 - k;
  }
  /** Staged shots: the passage alongside the ship, the approach on arrival, and the ship at rest behind the inner pages. */
  private film(shot: number, flight: Flight | null) {
    if (this.shot === 'cruise') { this.cruise(); return; } const { camera, current, turn, v, w } = this, ship = this.ship.group, wide = this.portrait ? flight?.manner === 'voyage' ? 2.1 : 1.75 : 1, forward = new THREE.Vector3(), right = new THREE.Vector3(), k = soft(shot); ship.position.copy(current.position);
    if (flight?.manner === 'voyage') { const s = sailed(flight.t); headingOn(flight.course, s, forward); this.along(forward, ship.quaternion); headingOn(flight.course, Math.min(1, s + .08), v); const bank = clamp(v.cross(forward).y * 1.8, -.4, .4); ship.quaternion.multiply(this.q.setFromAxisAngle(this.one.set(0, 0, 1), bank)); }
    else if (flight?.manner === 'opening') { ship.quaternion.copy(turn); forward.set(0, 0, -1).applyQuaternion(turn); }
    else { forward.copy(current.look).sub(current.position).normalize(); this.along(forward, ship.quaternion); }
    right.copy(forward).cross(UP).normalize(); const at = (a: number, s: number, u: number) => camera.position.copy(ship.position).addScaledVector(forward, a * SHIP * wide).addScaledVector(right, s * SHIP * wide).addScaledVector(UP, u * SHIP * wide);
    if (flight?.manner === 'voyage') { at(lerp(1.05, -1.75, k), lerp(.92, .5, k) * flight.side, lerp(.14, .42, k)); w.copy(ship.position).addScaledVector(forward, SHIP * lerp(.08, this.portrait ? .15 : .55, k)); camera.fov = 38 + this.jump * 8; camera.up.copy(UP); camera.lookAt(w); }
    else if (flight?.manner === 'opening') { at(lerp(-1.75, -.55, k), lerp(-1.2, -.62, k), lerp(.62, .26, k)); const p = pose(); p.look.copy(ship.position).addScaledVector(forward, SHIP * lerp(0, .22, k)); p.fov = camera.fov = 38; p.x = this.portrait ? 0 : .24; p.y = this.portrait ? .2 : .08; this.face(p, camera.quaternion, camera.position); }
    else { const a = (this.still ? 0 : Math.sin(this.time.value * .05) * .12) + this.azimuth + .5; v.copy(forward).multiplyScalar(Math.cos(a) * 1.7).addScaledVector(right, Math.sin(a) * -2.05); at(0, 0, .62); camera.position.addScaledVector(v, SHIP * wide); const p = pose(); p.look.copy(ship.position); p.fov = 34; p.x = current.x; p.y = current.y; camera.fov = 34; this.face(p, camera.quaternion, camera.position); }
  }
  /** The home page: the ship is already under way, on a slow arc around the first world, and the camera passes along it without ever cutting. */
  private cruise() {
    const { camera, current, v, w } = this, ship = this.ship.group, site = this.sites[0], t = this.time.value, live = this.still ? 0 : 1, clock = this.cruising, forward = new THREE.Vector3(), right = new THREE.Vector3(); if (!site) return;
    ship.position.copy(current.position).sub(site.at).applyAxisAngle(UP, clock * .0016).add(site.at); ship.position.y += Math.sin(t * .21) * .008 * live; forward.copy(site.at).sub(ship.position).normalize().applyAxisAngle(UP, -.62); forward.y += .03; forward.normalize(); right.copy(forward).cross(UP).normalize();
    // The hull answers its own mass: a slow roll, a slower pitch, a trace of yaw.
    this.along(forward, ship.quaternion).multiply(this.q.setFromEuler(new THREE.Euler((Math.sin(t * .17) * .022 + Math.sin(t * .31) * .008) * live, Math.sin(t * .11) * .03 * live, -.07 + (Math.sin(t * .14) * .055 + Math.sin(t * .29) * .015) * live)));
    const /** On a short screen the name rises, so the ship moves up and away. */ low = this.portrait ? 0 : THREE.MathUtils.clamp((900 - this.height) / 300, 0, 1), near = this.portrait ? 2.35 : 1 + .5 * low, a = onTrack(clock, 0) * Math.PI / 180 + this.headX * .05, e = onTrack(clock, 1) * Math.PI / 180 - this.headY * .03, far = onTrack(clock, 2) * SHIP * near * (1 + .22 * Math.exp(-clock * .35));
    w.copy(forward).multiplyScalar(-Math.cos(a) * Math.cos(e)).addScaledVector(right, Math.sin(a) * Math.cos(e)).addScaledVector(UP, Math.sin(e)).multiplyScalar(far); camera.position.copy(ship.position).add(w);
    const p = pose(); p.look.copy(ship.position).addScaledVector(v.copy(forward), onTrack(clock, 3) * SHIP); p.fov = camera.fov = 36; p.x = this.portrait ? 0 : .2 + .22 * low; p.y = this.portrait ? .52 : .3 + .12 * low; this.face(p, camera.quaternion, camera.position);
  }
  /** Lets hull and cabin mirror the space around them: rendered once per stop, never per frame. */
  private reflect() {
    if (!this.settings.liveReflections || !this.ready || this.speed > .05) return; const id = `${placeKey(this.place)}:${this.outside}`; if (this.reflectedFor === id || (this.flight && this.flight.manner !== 'opening')) return; this.reflectedFor = id;
    this.ship.show(false); this.panels.position.copy(this.camera.position); this.panels.quaternion.copy(this.camera.quaternion); this.scene.add(this.panels); this.panels.visible = !this.outside;
    const next = this.pmrem.fromScene(this.scene, .01, .1, 400, { size: 256, position: this.camera.position }); this.scene.remove(this.panels); this.ship.show(this.outside && this.modelled); this.live?.dispose(); this.live = next; this.cabin.setEnvironment(next.texture); this.bridge.setEnvironment(next.texture); this.rocks.material.envMap = next.texture; this.ship.setEnvironment(next.texture);
  }
  private render() {
    this.renderer.info.reset(); if (this.composer) this.composer.render(); else { this.renderer.autoClear = true; this.renderer.render(this.scene, this.camera); if (this.inner) { this.renderer.autoClear = false; this.renderer.clearDepth(); this.renderer.render(this.inner, this.cabinCamera); this.renderer.autoClear = true; } }
    this.stats.calls = this.renderer.info.render.calls; this.stats.triangles = this.renderer.info.render.triangles;
  }
  /** Names are real links in the page; this keeps them beside their world without overlapping. */
  private placeLabels(now: number) {
    onScreen.clear(); if (this.place.kind !== 'galaxy') return; const v = new THREE.Vector3(), scale = this.height / 2 / Math.tan(this.camera.fov * Math.PI / 360), taken: [number, number, number, number][] = [];
    const spots = this.sites.map(site => { v.copy(site.at).applyMatrix4(this.camera.matrixWorldInverse); const depth = -v.z; v.copy(site.at).project(this.camera); return { site, x: (v.x + 1) / 2 * this.width, y: (1 - v.y) / 2 * this.height, r: site.extent * scale / Math.max(depth, .1), depth }; }).filter(s => s.depth > 0);
    spots.forEach(s => { onScreen.set(s.site.slug, { x: s.x, y: s.y, r: s.r, depth: s.depth }); const b = s.r * .62; taken.push([s.x - b, s.y - b, s.x + b, s.y + b]); });
    const decide = now - this.slotsAt > 300 || this.still; if (decide) this.slotsAt = now;
    const overlap = (a: number[], b: number[]) => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));
    const names = spots.flatMap(spot => {
      const element = labelElements.get(spot.site.slug); if (!element) return []; let size = this.labelSizes.get(spot.site.slug); if (!size) { size = [element.offsetWidth, element.offsetHeight]; if (size[0]) this.labelSizes.set(spot.site.slug, size); }
      const [w, h] = size, gap = spot.r * .72 + 3, offsets: [number, number][] = []; for (const push of [0, h * .8, h * 1.7]) for (const lean of [-.5, -.15, -.85]) offsets.push([w * lean, gap + push], [w * lean, -gap - h - push]); offsets.push([gap, -h / 2], [-gap - w, -h / 2]);
      const boxes = offsets.map(([dx, dy]) => { const x = THREE.MathUtils.clamp(spot.x + dx, 8, Math.max(8, this.width - w - 8)), y = THREE.MathUtils.clamp(spot.y + dy, 68, Math.max(68, this.height - h - 60)); return [x, y, x + w, y + h]; });
      return [{ site: spot.site, element, boxes }];
    });
    // Each pass lets every name react to where the others stand, so late names do not inherit bad places.
    if (decide) for (let pass = 0; pass < 4; pass++) names.forEach((name, index) => {
      let best = Infinity, slot = name.site.slot;
      name.boxes.forEach((box, k) => {
        let cost = Math.max(0, 80 - box[1]) * 80 + Math.max(0, box[3] - this.height + (this.height < 500 ? 56 : 100)) * 40 + k * 5 + Math.max(0, Math.hypot((box[0] + box[2]) / 2 - spots[index].x, (box[1] + box[3]) / 2 - spots[index].y) - spots[index].r) * 6 + (k === name.site.slot ? -14 : 0);
        taken.forEach(world => { cost += overlap(box, world); });
        // On the narrowest phones a name must also read as belonging to its own world, not to a neighbour.
        if (this.width < 350) { const reach = (s: typeof spots[number]) => Math.hypot(Math.max(box[0] - s.x, 0, s.x - box[2]), Math.max(box[1] - s.y, 0, s.y - box[3])) - s.r * .8, own = reach(spots[index]); spots.forEach((s, j) => { if (j !== index) cost += Math.max(0, own + 4 - reach(s)) * 22; }); } names.forEach((other, j) => { if (j !== index) cost += overlap(box, other.boxes[other.site.slot]) * 9; });
        if (cost < best) { best = cost; slot = k; }
      }); name.site.slot = slot;
    });
    names.forEach(({ site, element, boxes }) => { const [x, y] = boxes[site.slot]; element.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`; element.dataset.placed = 'true'; });
  }
  dispose() {
    if (this.disposed) return; this.disposed = true; cancelAnimationFrame(this.frameId); this.observer.disconnect(); this.canvas.removeEventListener('webglcontextlost', this.lost); onScreen.clear(); labelElements.forEach(e => delete e.dataset.placed); if (this.cabin) this.teardown(); this.halo.geometry.dispose(); this.halo.material.dispose(); this.pmrem.dispose(); disposeTree(this.panels); this.renderer.dispose();
  }
}
