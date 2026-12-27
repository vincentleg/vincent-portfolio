import * as THREE from 'three';
import { BlendFunction, BloomEffect, ClearPass, EffectComposer, EffectPass, NoiseEffect, RenderPass, ToneMappingEffect, ToneMappingMode, VignetteEffect } from 'postprocessing';
import { createCabin, type Cabin } from './cabin';
import { bakeReflections, createGalaxy, createPanels, createSky, createStreaks } from './environment';
import { identityOf, seedOf, type Identity } from './identities';
import { destinationPosition, galaxyExtent } from './layout';
import { isPainted, loadMaps, loadStrip } from './maps';
import type { Painter } from './painter';
import { createPlanet, disposeTree, SUN, type Maps, type Planet } from './planets';
import { FrameBudget, tiers, type TierSettings } from './quality';
import { createShip, type Ship } from './ship';
import { flightControl, getUniverse, labelElements, onScreen, placeKey, setUniverse, steering, type Place, type Tier } from './store';
import { covered, CUTS, headingOn, plot, pointOn, soft, speedAt, type Course, type Manner } from './voyage';

export type Destination = { slug: string; accent: string; category: string };
/** Where the ship is, what it faces, where that sits on screen (x, y), and where the visitor stands in the cabin (eye). */
type Pose = { position: THREE.Vector3; look: THREE.Vector3; fov: number; x: number; y: number; shiftX: number; shiftY: number; eye: number; outside: boolean };
type Site = { slug: string; at: THREE.Vector3; size: number; extent: number; identity: Identity; orbit: THREE.LineLoop<THREE.BufferGeometry, THREE.LineBasicMaterial>; planet: Planet | null; maps: Maps | null; near: Maps | null; light: number; slot: number; shown: number };
type Flight = { manner: Manner; from: Pose; to: Pose; fromTurn: THREE.Quaternion; toTurn: THREE.Quaternion; course: Course; t: number; seconds: number; side: number };

const UP = new THREE.Vector3(0, 1, 0), SHIP = .34, CABIN_LIMIT = -.45;
const pose = (): Pose => ({ position: new THREE.Vector3(), look: new THREE.Vector3(), fov: 38, x: 0, y: 0, shiftX: 0, shiftY: 0, eye: .3, outside: false });
const copyPose = (to: Pose, from: Pose) => { const { position, look } = to; Object.assign(to, from); to.position = position.copy(from.position); to.look = look.copy(from.look); return to; };
const lerp = THREE.MathUtils.lerp, clamp = THREE.MathUtils.clamp;

export class UniverseEngine {
  private renderer: THREE.WebGLRenderer; private scene = new THREE.Scene(); private camera = new THREE.PerspectiveCamera(38, 1, .02, 420); private cabinCamera = new THREE.PerspectiveCamera(38, 1, .03, 12);
  private composer: EffectComposer | null = null; private cabinPasses: (ClearPass | RenderPass)[] = []; private settings!: TierSettings; private budget!: FrameBudget; private time = { value: 0 };
  private painter: Painter | null = null; private weather: { textures: THREE.CubeTexture[]; dispose: () => void } | null = null; private sky!: ReturnType<typeof createSky>; private reflections!: THREE.WebGLRenderTarget; private live: THREE.WebGLRenderTarget | null = null; private pmrem: THREE.PMREMGenerator; private panels = createPanels();
  private galaxy!: ReturnType<typeof createGalaxy>; private streaks!: ReturnType<typeof createStreaks>; private ship!: Ship; private cabin!: Cabin; private sun = new THREE.DirectionalLight('#fff1e0', 3.4);
  private sites: Site[] = []; private place: Place = { kind: 'ambient' }; private requested = false; private current = pose(); private turn = new THREE.Quaternion(); private flight: Flight | null = null; private arrived = false;
  private width = 0; private height = 0; private portrait: boolean | null = null; private active = true; private still = false; private dirty = true; private outside = false; private dip = 0; private shownDip = -1; private speed = 0; private sway = new THREE.Vector2();
  private frameId = 0; private last = 0; private azimuth = 0; private tilt = 0; private headX = 0; private headY = 0; private disposed = false; private slotsAt = 0; private ready = false; private startedAt = performance.now(); private generation = 0; private waiting: ((ok: boolean) => void)[] = []; private reflectedFor = '';
  private labelSizes = new Map<string, [number, number]>(); private observer: ResizeObserver; private host: HTMLElement;
  /** Frame statistics, read by the performance test. */
  stats = { frames: 0, median: 0, calls: 0, triangles: 0, tier: 'balanced' as Tier, scale: 1, worlds: 0 };
  hover: string | null = null;
  /** Read by scripts/paint-planets.mjs. */
  get identities() { return new Map(this.destinations.map(d => [d.slug, { identity: identityOf(d), seed: seedOf(d.slug) }])); }

  constructor(private canvas: HTMLCanvasElement, private destinations: Destination[], private tier: Tier, private automatic: boolean, private onLost: () => void) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance', stencil: false }); this.renderer.info.autoReset = false; this.renderer.autoClear = true; this.pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.add(this.camera, this.sun, this.sun.target); this.sun.position.copy(SUN).multiplyScalar(60); this.host = canvas.parentElement!;
    canvas.addEventListener('webglcontextlost', this.lost); this.observer = new ResizeObserver(() => this.resize()); this.observer.observe(this.host);
    this.build(); this.resize(); flightControl.skip = () => this.skip(); this.frameId = requestAnimationFrame(this.frame);
  }
  private lost = (event: Event) => { event.preventDefault(); this.onLost(); };
  static gpuName(canvas = document.createElement('canvas')) {
    const gl = canvas.getContext('webgl2'); if (!gl) return null;
    const info = gl.getExtension('WEBGL_debug_renderer_info'), name = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER)); gl.getExtension('WEBGL_lose_context')?.loseContext(); return name;
  }

  // ---- construction -------------------------------------------------------------------------------------------
  private build() {
    this.settings = tiers[this.tier]; this.budget = new FrameBudget(this.tier, this.automatic); this.budget.pause(performance.now(), 3500); const s = this.settings;
    this.sky = createSky(s); this.scene.add(this.sky.group); this.reflections = bakeReflections(this.renderer);
    this.streaks = createStreaks(s.streaks); this.scene.add(this.streaks.lines); this.ship = createShip(this.reflections.texture, s.hull, this.time); this.ship.group.scale.setScalar(SHIP); this.ship.group.visible = false; this.scene.add(this.ship.group);
    if (s.bloom) {
      this.renderer.toneMapping = THREE.NoToneMapping; this.composer = new EffectComposer(this.renderer, { frameBufferType: THREE.HalfFloatType, multisampling: s.msaa }); this.composer.addPass(new RenderPass(this.scene, this.camera));
      const noise = new NoiseEffect({ blendFunction: BlendFunction.SOFT_LIGHT }); noise.blendMode.opacity.value = .12;
      this.composer.addPass(new EffectPass(this.camera, new BloomEffect({ mipmapBlur: true, luminanceThreshold: 1.35, luminanceSmoothing: .5, intensity: .55, radius: .74 }), new ToneMappingEffect({ mode: ToneMappingMode.ACES_FILMIC }), new VignetteEffect({ darkness: .42, offset: .3 }), noise));
    } else this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.stats.tier = this.tier; this.reflectedFor = ''; const generation = ++this.generation; void this.work(generation);
  }
  /** Compiles for the buffer that will really be drawn to; otherwise the driver compiles again at first sight. */
  private prepare(root: THREE.Object3D, camera: THREE.Camera, scene?: THREE.Scene) { this.renderer.setRenderTarget(this.composer?.inputBuffer ?? null); const done = this.renderer.compileAsync(root, camera, scene); this.renderer.setRenderTarget(null); return done.catch(() => {}); }
  /** Cabin proportions follow the orientation, so it is built with the layout. */
  private buildCabin(portrait: boolean) {
    if (this.cabin) { disposeTree(this.cabin.scene); this.cabin.dispose(); } this.cabin = createCabin((this.live ?? this.reflections).texture, this.time, portrait, this.settings.hull); this.cabinPasses.forEach(p => { this.composer?.removePass(p); p.dispose(); }); this.cabinPasses = [];
    if (this.composer) { const depth = new ClearPass(false, true, false), inside = new RenderPass(this.cabin.scene, this.cabinCamera); inside.clear = false; this.composer.addPass(depth, 1); this.composer.addPass(inside, 2); this.cabinPasses = [depth, inside]; }
    void this.prepare(this.cabin.scene, this.cabinCamera);
  }
  private teardown() {
    this.generation++; this.waiting.splice(0).forEach(w => w(false));
    this.sites.forEach(site => { if (site.planet) { this.scene.remove(site.planet.group); disposeTree(site.planet.group); } site.maps?.dispose(); site.near?.dispose(); this.scene.remove(site.orbit); disposeTree(site.orbit); }); this.sites = [];
    if (this.galaxy) { this.galaxy.map.dispose(); disposeTree(this.galaxy.group); this.scene.remove(this.galaxy.group); }
    for (const o of [this.sky.group, this.streaks.lines, this.ship.group]) { this.scene.remove(o); disposeTree(o); } this.sky.map.dispose(); this.ship.dispose(); disposeTree(this.cabin.scene); this.cabin.dispose(); this.cabin = undefined as unknown as Cabin; this.cabinPasses = [];
    this.painter?.dispose(); this.painter = null; this.weather?.dispose(); this.weather = null; this.reflections.dispose(); this.live?.dispose(); this.live = null; this.composer?.dispose(); this.composer = null; this.portrait = null;
  }
  setTier(tier: Tier, automatic = this.automatic) {
    this.automatic = automatic; if (tier === this.tier) { this.budget = new FrameBudget(tier, automatic); return; }
    this.tier = tier; if (this.cabin) this.teardown(); this.build(); this.resize(true); setUniverse({ tier });
  }
  /** Positions depend on the orientation only, never on a size that might not exist yet. */
  private arrange(portrait: boolean) {
    this.portrait = portrait; const count = this.destinations.length, old = new Map(this.sites.map(site => [site.slug, site])); this.buildCabin(portrait);
    if (this.galaxy) { this.galaxy.map.dispose(); disposeTree(this.galaxy.group); this.scene.remove(this.galaxy.group); }
    this.galaxy = createGalaxy(this.settings, galaxyExtent(count), portrait, this.time); this.scene.add(this.galaxy.group);
    this.sites = this.destinations.map((item, index) => {
      const at = new THREE.Vector3(...destinationPosition(index, count, portrait)), identity = identityOf({ ...item }), previous = old.get(item.slug); if (previous) { this.scene.remove(previous.orbit); disposeTree(previous.orbit); }
      const [sx, sz] = portrait ? [.52, 1.26] : [1.16, .92], radius = Math.hypot(at.x / sx, at.z / sz), points = Array.from({ length: 200 }, (_, i) => { const a = i / 200 * Math.PI * 2; return new THREE.Vector3(Math.cos(a) * radius * sx, at.y, Math.sin(a) * radius * sz); });
      const orbit = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(points), new THREE.LineBasicMaterial({ color: '#a9bdd6', transparent: true, opacity: .06, depthWrite: false, blending: THREE.AdditiveBlending })); this.scene.add(orbit);
      const site: Site = { slug: item.slug, at, size: identity.size, extent: identity.size * 1.2, identity, orbit, planet: previous?.planet ?? null, maps: previous?.maps ?? null, near: previous?.near ?? null, light: 0, slot: 0, shown: previous?.planet ? 1 : 0 };
      if (site.planet) { site.planet.group.position.copy(at); site.extent = identity.size * site.planet.extent; } return site;
    });
  }
  /** Resolves on a later frame, so painting never blocks one. */
  private turnToPaint = () => new Promise<boolean>(resolve => { this.waiting.push(resolve); });
  private wanted() { return 'slug' in this.place ? this.place.slug : this.place.kind === 'threshold' ? this.sites[0]?.slug : null; }
  /** Kept out of the main bundle; also used by scripts/paint-planets.mjs. */
  async openPainter() { const { Painter: Tool } = await import('./painter'); return this.painter ??= new Tool(this.renderer); }
  private async maps(slug: string, identity: Identity, size: number, step: () => Promise<boolean>): Promise<Maps | null> {
    if (isPainted(slug)) try { return await loadMaps(slug, size, this.renderer, step); } catch { /* No AVIF or no network: paint it here instead. */ }
    return (await this.openPainter()).paint(identity, seedOf(slug), Math.min(size, 512), step);
  }
  /** One long task: the weather, then every world (the wanted one first), then sharper ground where the visitor is. */
  private async work(generation: number) {
    const alive = () => !this.disposed && generation === this.generation, step = async () => await this.turnToPaint() && alive();
    void this.prepare(this.ship.group, this.camera, this.scene); void this.prepare(this.streaks.lines, this.camera, this.scene); this.ship.textures.forEach(t => this.renderer.initTexture(t));
    if (!await step()) return; const sky = isPainted('weather') ? await loadStrip('weather', this.settings.weather, 1, this.renderer, step).catch(() => null) : null; if (!alive()) return;
    if (sky) this.weather = sky; else { const painted = await (await this.openPainter()).paintWeather(256, step); if (!painted) return; this.weather = { textures: [painted.texture], dispose: () => painted.dispose() }; }
    while (alive()) {
      const wanted = this.wanted(), target = this.sites.find(s => s.slug === wanted && !s.planet) ?? ((this.settings.mapNear > this.settings.map && this.sites.find(s => s.slug === wanted && !s.near)) || this.sites.find(s => !s.planet));
      if (!target) { if (!await step()) return; continue; }
      const { slug, identity } = target, sharp = !!target.planet, maps = await this.maps(slug, identity, sharp ? this.settings.mapNear : this.settings.map, step); if (!maps) return; const site = this.sites.find(s => s.slug === slug); if (!site) { maps?.dispose(); continue; }
      if (sharp) { for (const other of this.sites) if (other !== site && other.near) { if (other.maps) other.planet?.setMaps(other.maps); other.near?.dispose(); other.near = null; } site.near = maps; site.planet!.setMaps(maps); this.reflectedFor = ''; this.invalidate(); continue; }
      const planet = createPlanet(identity, seedOf(slug), maps, { settings: this.settings, weather: this.weather!.textures[0], environment: this.reflections.texture, time: this.time }); planet.group.scale.setScalar(identity.size);
      // Compile off the main path so a new world never freezes the flight.
      await Promise.race([this.prepare(planet.group, this.camera, this.scene), new Promise(done => setTimeout(done, 1800))]);
      const now = alive() && this.sites.find(s => s.slug === slug); if (!now || now.planet) { disposeTree(planet.group); maps?.dispose(); if (!alive()) return; continue; }
      now.planet = planet; now.maps = maps; now.extent = identity.size * planet.extent; planet.group.position.copy(now.at); this.scene.add(planet.group); this.stats.worlds = this.sites.filter(s => s.planet).length; this.invalidate();
      if (slug === this.wanted()) now.shown = 1; if (slug === this.wanted() && !this.flight) { copyPose(this.current, this.goal(this.place)); this.face(this.current, this.turn); this.reflectedFor = ''; }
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
    return result;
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
    this.requested = true; if (placeKey(place) === placeKey(this.place) && this.arrived) return; const from = this.place, first = !this.arrived; this.place = place; if (!this.width) return;
    steering.azimuth = steering.tilt = 0; const to = this.goal(place), settle = () => { copyPose(this.current, to); this.face(this.current, this.turn); this.flight = null; this.dip = 0; setUniverse({ flying: false }); this.invalidate(); };
    if (first) { this.arrived = true; settle(); if (place.kind === 'threshold' && !this.still) { this.flight = this.plan('opening', this.current, to, this.portrait ? 3.6 : 4.8); this.outside = true; } return; }
    if (this.still) { settle(); return; }
    // An interrupted flight continues from where the ship is; if we were watching from outside, a short dip hides the return aboard.
    const wasOutside = this.outside; this.azimuth = this.tilt = 0; if (wasOutside) this.dip = 1; const same = 'slug' in from && 'slug' in place && from.slug === place.slug, far = (k: Place['kind']) => k === 'ambient';
    const manner: Manner = far(place.kind) || (far(from.kind) && place.kind !== 'focus') ? 'cut' : same || place.kind === 'galaxy' || place.kind === 'threshold' ? 'glide' : 'voyage', phone = this.portrait;
    if (manner === 'cut') { this.dip = 1; const start = copyPose(pose(), to); if (!to.outside) start.position.sub(to.look).multiplyScalar(1.16).add(to.look); copyPose(this.current, start); this.face(this.current, this.turn); this.flight = to.outside ? null : this.plan('cut', start, to, 1.8); setUniverse({ flying: false }); return; }
    const seconds = manner === 'voyage' ? (place.kind === 'world' ? (phone ? 2.9 : 3.6) : phone ? 4.3 : 6.4) : same ? 1.5 : from.kind === 'threshold' || place.kind === 'threshold' ? (phone ? 2.6 : 3.4) : phone ? 1.9 : 2.5;
    this.flight = this.plan(manner, this.current, to, seconds); setUniverse({ flying: true }); if (manner === 'voyage' && 'slug' in place && from.kind === 'galaxy') this.chosenAt = 0;
  }
  private plan(manner: Manner, start: Pose, to: Pose, seconds: number): Flight {
    const from = copyPose(pose(), start), toTurn = this.face(to, new THREE.Quaternion()), fromTurn = this.turn.clone(), span = to.position.clone().sub(from.position), length = span.length(), arriving = to.look.clone().sub(to.position).normalize();
    // Bank away from the world just visited before turning to the next one.
    const near = this.sites.find(s => s.at.distanceTo(from.position) < s.size * 7), leaving = span.clone().normalize(); if (near) leaving.addScaledVector(from.position.clone().sub(near.at).normalize(), .75); leaving.y += .1; leaving.normalize();
    const course = manner === 'voyage' ? plot(from.position, leaving, to.position, arriving, this.sites.map(s => ({ at: s.at, radius: s.size * 1.9 }))) : { points: [from.position.clone(), from.position.clone().lerp(to.position, .33).setY(lerp(from.position.y, to.position.y, .33) + (length > 12 ? length * .06 : 0)), from.position.clone().lerp(to.position, .66).setY(lerp(from.position.y, to.position.y, .66) + (length > 12 ? length * .06 : 0)), to.position.clone()] as Course['points'], length };
    const heading = headingOn(course, .3, new THREE.Vector3()), right = heading.clone().cross(UP).normalize(); return { manner, from, to, fromTurn, toTurn, course, t: 0, seconds, side: right.dot(SUN) >= 0 ? 1 : -1 };
  }
  skip() { if (this.flight) { this.flight.t = 1; this.dip = 0; this.invalidate(); } }
  setActive(active: boolean) { if (this.active === active) return; this.active = active; this.budget.pause(performance.now(), 600); if (active) { this.last = 0; this.invalidate(); if (!this.frameId) this.frameId = requestAnimationFrame(this.frame); } }
  setStill(still: boolean) { this.still = still; if (still) this.skip(); this.invalidate(); }
  invalidate() { this.dirty = true; }

  private resize(force = false) {
    const box = this.host.getBoundingClientRect(), width = Math.round(box.width), height = Math.round(box.height);
    // A hidden or not-yet-laid-out container has no size: keep waiting, place nothing.
    if (width < 2 || height < 2) return; if (!force && width === this.width && height === this.height) return;
    this.width = width; this.height = height; const portrait = width / height < .86; if (portrait !== this.portrait) this.arrange(portrait);
    this.applyResolution(); this.camera.aspect = this.cabinCamera.aspect = width / height; this.labelSizes.clear(); this.budget.pause(performance.now(), 800);
    if (this.arrived) { this.flight = null; this.dip = 0; setUniverse({ flying: false }); copyPose(this.current, this.goal(this.place)); this.face(this.current, this.turn); } else if (this.requested) this.go(this.place); this.invalidate();
  }
  private applyResolution() { const ratio = Math.min(devicePixelRatio || 1, this.settings.maxPixelRatio) * this.budget.scale; this.renderer.setPixelRatio(ratio); if (this.composer) this.composer.setSize(this.width, this.height, false); else this.renderer.setSize(this.width, this.height, false); this.stats.scale = this.budget.scale; }

  // ---- frame --------------------------------------------------------------------------------------------------
  private frame = (now: number) => {
    this.frameId = 0; if (this.disposed || !this.active) return; this.frameId = requestAnimationFrame(this.frame); if (!this.width || !this.arrived) return;
    this.waiting.splice(0, this.settings.paintsPerFrame).forEach(go => go(true));
    const elapsed = this.last ? now - this.last : 16; this.last = now; const delta = Math.min(elapsed / 1000, .05);
    if (!this.ready) { const wanted = this.wanted(), there = this.place.kind === 'ambient' || (wanted ? this.sites.some(s => s.slug === wanted && s.planet) : this.stats.worlds > 0); if (there || now - this.startedAt > 9000) { this.ready = true; this.budget.pause(now, 2500); setUniverse({ status: 'ready' }); } else if (!this.still) return; else this.dirty = true; }
    if (this.still && !this.dirty) return; this.dirty = false; if (!this.still) this.time.value += delta; this.step(this.still ? 0 : delta); this.reflect(); this.render();
    this.stats.frames++; this.stats.median = this.budget.lastMedian; this.placeLabels(now); if (this.still) return;
    const verdict = this.budget.sample(now, elapsed); if (!verdict) return; if ('scale' in verdict) this.applyResolution(); else if ('tier' in verdict) this.setTier(verdict.tier); else setUniverse({ still: true, settled: true });
  };
  /** Seconds since a world was chosen; past the end, the ring of light is hidden. */
  private chosenAt = 9; private halo = new THREE.Mesh(new THREE.RingGeometry(1, 1.014, 128), new THREE.MeshBasicMaterial({ color: '#dcecff', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
  /** Cabin lamps rise from dusk when the visitor comes aboard. */
  private dawn = 0;
  private v = new THREE.Vector3(); private w = new THREE.Vector3(); private q = new THREE.Quaternion(); private m = new THREE.Matrix4(); private one = new THREE.Vector3();
  private along(heading: THREE.Vector3, out: THREE.Quaternion) { return out.setFromRotationMatrix(this.m.lookAt(this.one.set(0, 0, 0), heading, UP)); }
  private step(delta: number) {
    const { current, camera, turn } = this, flight = this.flight; let speed = 0, outside = current.outside, shot = 0;
    if (flight) {
      if (this.ready) flight.t = Math.min(1, flight.t + delta / flight.seconds); const { t, manner, from, to, course } = flight, s = covered(t), window = CUTS[manner];
      pointOn(course, s, current.position); current.look.copy(to.look); speed = manner === 'voyage' ? speedAt(t) : 0;
      if (manner === 'voyage') {
        headingOn(course, s, this.v); this.along(this.v, this.q); const [out, back] = window!;
        if (t < back) turn.copy(flight.fromTurn).slerp(this.q, soft(t / (out + .05))); else turn.copy(this.q).slerp(flight.toTurn, soft((t - back) / (.94 - back)));
        current.eye = t < out ? lerp(from.eye, .34, soft(t / out)) : lerp(.42, to.eye, soft((t - back) / (1 - back))); current.fov = t < back ? lerp(from.fov, 40, soft(t / out)) : lerp(42, to.fov, soft((t - back) / (1 - back))); const k = t < back ? 1 - soft(t / out) : 0; current.shiftX = from.shiftX * k; current.shiftY = from.shiftY * k;
      } else {
        const k = soft(soft(t)); turn.copy(flight.fromTurn).slerp(flight.toTurn, k); current.fov = lerp(from.fov, to.fov, k); current.shiftX = lerp(from.shiftX, to.shiftX, k); current.shiftY = lerp(from.shiftY, to.shiftY, k);
        // Boarding and leaving: the visitor walks through the deck while the ship turns.
        current.eye = manner === 'opening' ? lerp(to.eye + .5, to.eye, soft((t - .5) / .5)) : lerp(from.eye, to.eye, from.eye > to.eye ? soft(t * 1.7) : soft(t * 1.3 - .3)); speed = manner === 'glide' && course.length > 12 ? speedAt(t) * .5 : 0;
      }
      if (window) { outside = t >= window[0] && t < window[1]; shot = (t - window[0]) / (window[1] - window[0]); const gap = Math.min(window[0] ? Math.abs(t - window[0]) : 1, Math.abs(t - window[1])) * flight.seconds; if (gap < .2) this.dip = Math.max(this.dip, 1 - gap / .2); }
      if (t >= 1) { copyPose(current, to); turn.copy(flight.toTurn); this.flight = null; speed = 0; outside = to.outside; this.reflectedFor = ''; setUniverse({ flying: false }); }
    }
    const rate = (r: number) => delta ? 1 - Math.exp(-delta * r) : 1; this.dip = this.dip < .004 || !delta ? 0 : this.dip * Math.exp(-delta * 7); this.outside = outside;
    this.azimuth += (steering.azimuth - this.azimuth) * rate(4.5); this.tilt += (steering.tilt - this.tilt) * rate(4.5); const free = this.still ? 0 : 1; this.headX += (steering.pointerX * free - this.headX) * rate(2.2); this.headY += (steering.pointerY * free - this.headY) * rate(2.2);
    // Inertia: the cabin answers acceleration and turns a little late.
    this.sway.x += ((speed - this.speed) * 6 - this.sway.x) * rate(3); this.speed += (speed - this.speed) * rate(5);
    const { v, w } = this;
    if (outside) this.film(shot, flight, delta);
    else {
      if (this.flight) { camera.position.copy(current.position); camera.quaternion.copy(turn); }
      else { // Holding position: dragging moves the ship around what it is looking at.
        const drift = this.still ? 0 : Math.sin(this.time.value * .07) * .03; v.copy(current.position).sub(current.look).applyAxisAngle(UP, this.azimuth + drift); const flat = Math.hypot(v.x, v.z), length = v.length(), raised = clamp(Math.atan2(v.y, flat) + this.tilt, -.35, 1.35); if (flat > .001) { const k = Math.cos(raised) * length / flat; v.set(v.x * k, Math.sin(raised) * length, v.z * k); }
        camera.position.copy(v).add(current.look); this.face(current, camera.quaternion, camera.position);
      }
      camera.fov = current.fov;
    }
    camera.updateProjectionMatrix(); if (!outside) { camera.projectionMatrix.elements[8] -= current.shiftX; camera.projectionMatrix.elements[9] -= current.shiftY; camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert(); } camera.updateMatrixWorld();
    // The cabin shares the camera's orientation; only the visitor's head moves inside it.
    const inside = !outside && current.eye > CABIN_LIMIT; this.cabinPasses.forEach(p => { p.enabled = inside; }); this.cabin.scene.visible = inside;
    if (inside) { const c = this.cabinCamera; c.fov = current.fov; c.updateProjectionMatrix(); this.cabin.group.quaternion.copy(camera.quaternion); c.quaternion.copy(camera.quaternion); c.position.set(this.headX * .035, .0 - this.headY * .02 + this.sway.x * .02, current.eye + this.speed * .05).applyQuaternion(camera.quaternion); this.cabin.setTravel(this.speed); }
    this.ship.group.visible = outside; this.ship.setPower(outside ? (current.outside ? .3 : flight?.manner === 'opening' ? .25 : .45 + this.speed * .75) : 0);
    this.streaks.lines.visible = this.speed > .03; if (this.streaks.lines.visible) { this.streaks.uniforms.uSpeed.value = this.speed * (outside ? .5 : .9) * (this.portrait ? .8 : 1); this.streaks.uniforms.uTravel.value += delta * this.speed * 42; this.streaks.lines.position.copy(camera.position); if (flight) this.along(headingOn(flight.course, covered(flight.t), v), this.streaks.lines.quaternion); }
    this.sky.follow(camera, this.renderer.getPixelRatio()); this.galaxy.setView(camera, this.height, this.renderer.getPixelRatio()); const place = this.place, wide = place.kind === 'galaxy'; this.galaxy.gain.value += ((wide ? 1 : place.kind === 'ambient' ? .5 : 0) - this.galaxy.gain.value) * rate(1.6); this.galaxy.group.visible = this.galaxy.gain.value > .01;
    const chosen = 'slug' in place ? place.slug : place.kind === 'threshold' ? this.sites[0]?.slug : null, near = this.sites.find(s => s.slug === chosen), aspect = this.width / this.height; let cx = 0, cy = 0; if (near) { w.copy(near.at).project(camera); cx = w.x; cy = w.y; }
    const travelling = !!this.flight && this.flight.manner !== 'cut' && (outside || this.flight.t < .8) && this.flight.manner !== 'opening';
    for (const site of this.sites) {
      const mine = site.slug === chosen, bright = place.kind === 'focus' && mine ? 1 : site.slug === this.hover ? .8 : wide && site.slug === getUniverse().last ? .3 : 0; site.light += (bright - site.light) * rate(6); site.orbit.material.opacity = wide ? .085 + site.light * .5 : 0; site.orbit.visible = wide && !this.flight;
      // Neighbours step aside when they would sit behind the text, or crowd the chosen world.
      let shown = 1; if (!travelling && !wide) { if (place.kind === 'ambient') shown = 0; else if (!mine) { w.copy(site.at).project(camera); if (w.z < 1 && ((this.portrait ? w.y < .02 : w.x < .1) || w.y > .7 || Math.hypot((w.x - cx) * aspect, w.y - cy) < 1.15)) shown = 0; } }
      if (site.planet) site.shown += (shown - site.shown) * rate(travelling || wide ? 5 : 8); if (site.planet) { site.planet.group.visible = site.shown > .02; if (site.planet.group.visible) { site.planet.group.scale.setScalar(site.size * Math.max(site.shown, .001) * (1 + (wide ? site.light * .06 : 0))); site.planet.update(this.time.value, delta, 1); } }
    }
    this.chosenAt = delta ? this.chosenAt + delta : 9; const opening = this.chosenAt / 1.1; this.halo.visible = opening < 1 && !!near; if (this.halo.visible) { if (!this.halo.parent) this.scene.add(this.halo); const grown = 1 - (1 - opening) ** 3; this.halo.position.copy(near!.at); this.halo.quaternion.copy(camera.quaternion); this.halo.scale.setScalar(near!.extent * (1.02 + grown * .62)); this.halo.material.opacity = .6 * (1 - opening) ** 1.5; }
    this.dawn = outside ? .15 : this.dawn + (1 - this.dawn) * rate(1.1); this.cabin.setDawn(this.dawn); this.cabin.light(near?.identity.air ?? '#b8d0ea', rate(2));
    if (this.dip !== this.shownDip) { this.shownDip = this.dip; this.host.style.setProperty('--dip', this.dip.toFixed(3)); }
  }
  /** The outside shots. The camera is placed in the ship's own frame, so hull, worlds and light stay in one space. */
  private film(shot: number, flight: Flight | null, delta: number) {
    const { camera, current, turn, v, w } = this, ship = this.ship.group, wide = this.portrait ? flight?.manner === 'voyage' ? 2.35 : 1.75 : 1, forward = new THREE.Vector3(), right = new THREE.Vector3(), k = soft(shot); ship.position.copy(current.position);
    if (flight?.manner === 'voyage') { headingOn(flight.course, covered(flight.t), forward); this.along(forward, ship.quaternion); headingOn(flight.course, Math.min(1, covered(flight.t) + .08), v); const bank = clamp(v.cross(forward).y * 1.8, -.4, .4); ship.quaternion.multiply(this.q.setFromAxisAngle(this.one.set(0, 0, 1), bank)); }
    else if (flight?.manner === 'opening') { ship.quaternion.copy(turn); forward.set(0, 0, -1).applyQuaternion(turn); }
    else { forward.copy(current.look).sub(current.position).normalize(); this.along(forward, ship.quaternion); }
    right.copy(forward).cross(UP).normalize(); const at = (a: number, s: number, u: number) => camera.position.copy(ship.position).addScaledVector(forward, a * SHIP * wide).addScaledVector(right, s * SHIP * wide).addScaledVector(UP, u * SHIP * wide);
    if (flight?.manner === 'voyage') { at(lerp(1.7, -2.5, k), lerp(1.55, .95, k) * flight.side, lerp(.2, .72, k)); w.copy(ship.position).addScaledVector(forward, SHIP * lerp(0, this.portrait ? .3 : 1.1, k)); camera.fov = 36; camera.up.copy(UP); camera.lookAt(w); }
    else if (flight?.manner === 'opening') { at(lerp(-2.7, -1.6, k), lerp(-1.5, -.95, k), lerp(.8, .5, k)); const p = pose(); p.look.copy(ship.position).addScaledVector(forward, SHIP * lerp(0, .3, k)); p.fov = camera.fov = 38; p.x = this.portrait ? 0 : .22; p.y = this.portrait ? .2 : .08; this.face(p, camera.quaternion, camera.position); }
    else { const a = (this.still ? 0 : Math.sin(this.time.value * .05) * .12) + this.azimuth + .5; v.copy(forward).multiplyScalar(Math.cos(a) * 2).addScaledVector(right, Math.sin(a) * -2.4); at(0, 0, .75); camera.position.addScaledVector(v, SHIP * wide); const p = pose(); p.look.copy(ship.position); p.fov = 34; p.x = current.x; p.y = current.y; camera.fov = 34; this.face(p, camera.quaternion, camera.position); }
    void delta;
  }
  /** Lets hull and cabin mirror the space around them: rendered once per stop, never per frame. */
  private reflect() {
    if (!this.settings.liveReflections || !this.ready || this.speed > .05) return; const id = `${placeKey(this.place)}:${this.outside}`; if (this.reflectedFor === id || (this.flight && this.flight.manner !== 'opening')) return; this.reflectedFor = id;
    const hidden = this.ship.group.visible; this.ship.group.visible = false; this.panels.position.copy(this.camera.position); this.panels.quaternion.copy(this.camera.quaternion); this.scene.add(this.panels); this.panels.visible = !this.outside;
    const next = this.pmrem.fromScene(this.scene, .01, .1, 400, { size: 256, position: this.camera.position }); this.scene.remove(this.panels); this.ship.group.visible = hidden; this.live?.dispose(); this.live = next; this.cabin.setEnvironment(next.texture); this.ship.setEnvironment(next.texture);
  }
  private render() {
    this.renderer.info.reset(); if (this.composer) this.composer.render(); else { this.renderer.autoClear = true; this.renderer.render(this.scene, this.camera); if (this.cabin.scene.visible) { this.renderer.autoClear = false; this.renderer.clearDepth(); this.renderer.render(this.cabin.scene, this.cabinCamera); this.renderer.autoClear = true; } }
    this.stats.calls = this.renderer.info.render.calls; this.stats.triangles = this.renderer.info.render.triangles;
  }
  /** Names are real links in the page; this keeps them beside their world without overlapping. */
  private placeLabels(now: number) {
    onScreen.clear(); if (this.place.kind !== 'galaxy' || this.outside) return; const v = new THREE.Vector3(), scale = this.height / 2 / Math.tan(this.camera.fov * Math.PI / 360), taken: [number, number, number, number][] = [];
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
    if (this.disposed) return; this.disposed = true; cancelAnimationFrame(this.frameId); this.observer.disconnect(); this.canvas.removeEventListener('webglcontextlost', this.lost); onScreen.clear(); labelElements.forEach(e => delete e.dataset.placed); if (this.cabin) this.teardown(); this.pmrem.dispose(); disposeTree(this.panels); this.renderer.dispose();
  }
}
