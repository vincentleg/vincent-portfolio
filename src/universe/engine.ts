import * as THREE from 'three';
import { BlendFunction, BloomEffect, ChromaticAberrationEffect, EffectComposer, EffectPass, NoiseEffect, RenderPass, ToneMappingEffect, ToneMappingMode, VignetteEffect } from 'postprocessing';
import { bakeReflections, bakeSky, createGalaxy, createGate, createStreaks } from './environment';
import { flowFragment, localVertex } from './glsl';
import { identityOf, seedOf } from './identities';
import { destinationPosition, galaxyExtent } from './layout';
import { FrameBudget, tiers, type TierSettings } from './quality';
import { flightControl, labelElements, onScreen, placeKey, setUniverse, steering, type Place, type Tier } from './store';
import { createWorld, disposeTree, type World } from './worlds';

export type Destination = { slug: string; accent: string; category: string };
type Pose = { position: THREE.Vector3; look: THREE.Vector3; fov: number; x: number; y: number };
type Site = { slug: string; at: THREE.Vector3; size: number; extent: number; key: THREE.Vector3; focusKey: THREE.Vector3; orbit: THREE.LineLoop<THREE.BufferGeometry, THREE.LineBasicMaterial>; world: World | null; light: number; slot: number; shown: number };
type Flight = { from: Pose; to: Pose; control: THREE.Vector3; t: number; seconds: number; warp: number };

const UP = new THREE.Vector3(0, 1, 0), GALAXY_KEY = new THREE.Vector3(-.55, .62, .56).normalize();
const pose = (): Pose => ({ position: new THREE.Vector3(), look: new THREE.Vector3(), fov: 40, x: 0, y: 0 });
const copyPose = (to: Pose, from: Pose) => { to.position.copy(from.position); to.look.copy(from.look); to.fov = from.fov; to.x = from.x; to.y = from.y; return to; };
const ease = (t: number) => t < .5 ? 8 * t ** 4 : 1 - (-2 * t + 2) ** 4 / 2;
const easeOut = (t: number) => 1 - (1 - t) ** 3;

export class UniverseEngine {
  private renderer: THREE.WebGLRenderer; private scene = new THREE.Scene(); private camera = new THREE.PerspectiveCamera(40, 1, .1, 400);
  private composer: EffectComposer | null = null; private aberration: ChromaticAberrationEffect | null = null;
  private settings!: TierSettings; private budget!: FrameBudget; private time = { value: 0 };
  private sky!: THREE.WebGLCubeRenderTarget; private reflections!: THREE.WebGLRenderTarget; private earth: THREE.Texture;
  private galaxy!: ReturnType<typeof createGalaxy>; private gate!: ReturnType<typeof createGate>; private streaks!: ReturnType<typeof createStreaks>;
  private sun = new THREE.DirectionalLight('#dceaff', 2.6);
  private sites: Site[] = []; private place: Place = { kind: 'ambient' }; private requested = false; private current = pose(); private flight: Flight | null = null; private arrived = false;
  private width = 0; private height = 0; private portrait: boolean | null = null; private active = true; private still = false; private dirty = true;
  private frameId = 0; private last = 0; private azimuth = 0; private tilt = 0; private parallaxX = 0; private parallaxY = 0; private building = false; private disposed = false; private slotsAt = 0; private ready = false;
  private labelSizes = new Map<string, [number, number]>(); private observer: ResizeObserver;
  /** Frame statistics, read by the performance test. */
  stats = { frames: 0, median: 0, calls: 0, triangles: 0, tier: 'balanced' as Tier, scale: 1, worlds: 0 };

  constructor(private canvas: HTMLCanvasElement, private destinations: Destination[], private tier: Tier, private automatic: boolean, private onLost: () => void) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance', stencil: false });
    this.renderer.info.autoReset = false; this.scene.add(this.camera, this.sun, this.sun.target);
    this.earth = new THREE.TextureLoader().load('/universe/earth-land.png', () => this.invalidate()); this.earth.wrapS = THREE.RepeatWrapping; this.earth.minFilter = THREE.LinearMipmapLinearFilter; this.earth.anisotropy = 4;
    canvas.addEventListener('webglcontextlost', this.lost);
    this.observer = new ResizeObserver(() => this.resize()); this.observer.observe(canvas.parentElement!);
    this.build(); this.resize(); flightControl.skip = () => this.skip(); this.frameId = requestAnimationFrame(this.frame);
  }
  private lost = (event: Event) => { event.preventDefault(); this.onLost(); };
  static gpuName(canvas = document.createElement('canvas')) {
    const gl = canvas.getContext('webgl2'); if (!gl) return null;
    const info = gl.getExtension('WEBGL_debug_renderer_info'), name = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER)); gl.getExtension('WEBGL_lose_context')?.loseContext(); return name;
  }

  // ---- construction -------------------------------------------------------------------------------------------
  private build() {
    this.settings = tiers[this.tier]; this.budget = new FrameBudget(this.tier, this.automatic); this.budget.pause(performance.now(), 2500);
    this.sky = bakeSky(this.renderer, this.settings); this.reflections = bakeReflections(this.renderer); this.scene.background = this.sky.texture;
    this.streaks = createStreaks(this.settings.streaks); this.camera.add(this.streaks.lines);
    const flow = (hex: string, repeat: number, speed: number, base: number) => new THREE.ShaderMaterial({ vertexShader: localVertex, fragmentShader: flowFragment, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uColor: { value: new THREE.Color(hex) }, uTime: this.time, uRepeat: { value: repeat }, uSpeed: { value: speed }, uBase: { value: base } } });
    this.gate = createGate(this.reflections.texture, this.time, flow); this.scene.add(this.gate.group);
    if (this.settings.bloom) {
      this.renderer.toneMapping = THREE.NoToneMapping; this.composer = new EffectComposer(this.renderer, { frameBufferType: THREE.HalfFloatType, multisampling: this.settings.msaa });
      this.composer.addPass(new RenderPass(this.scene, this.camera)); const noise = new NoiseEffect({ blendFunction: BlendFunction.SOFT_LIGHT }); noise.blendMode.opacity.value = .16;
      const bloom = new BloomEffect({ mipmapBlur: true, luminanceThreshold: .72, luminanceSmoothing: .3, intensity: .85, radius: .72 }), vignette = new VignetteEffect({ darkness: .52, offset: .28 }), tone = new ToneMappingEffect({ mode: ToneMappingMode.ACES_FILMIC });
      this.composer.addPass(new EffectPass(this.camera, bloom, tone, vignette, noise));
      if (this.settings.aberration) { this.aberration = new ChromaticAberrationEffect({ offset: new THREE.Vector2(0, 0), radialModulation: true, modulationOffset: .2 }); this.composer.addPass(new EffectPass(this.camera, this.aberration)); }
    } else { this.renderer.toneMapping = THREE.ACESFilmicToneMapping; }
    this.stats.tier = this.tier;
  }
  private teardown() {
    this.sites.forEach(site => { if (site.world) disposeTree(site.world.group); disposeTree(site.orbit); }); this.sites = [];
    if (this.galaxy) { this.galaxy.map.dispose(); disposeTree(this.galaxy.group); this.scene.remove(this.galaxy.group); }
    disposeTree(this.gate.group); this.scene.remove(this.gate.group); disposeTree(this.streaks.lines); this.camera.remove(this.streaks.lines);
    this.sky.dispose(); this.reflections.dispose(); this.composer?.dispose(); this.composer = null; this.aberration = null; this.portrait = null;
    for (const child of [...this.scene.children]) if (child !== this.camera && child !== this.sun && child !== this.sun.target) this.scene.remove(child);
  }
  setTier(tier: Tier, automatic = this.automatic) {
    this.automatic = automatic; if (tier === this.tier) { this.budget = new FrameBudget(tier, automatic); return; }
    this.tier = tier; this.teardown(); this.build(); this.resize(true); setUniverse({ tier });
  }
  /** Positions depend on the orientation only, never on a size that might not exist yet. */
  private arrange(portrait: boolean) {
    this.portrait = portrait; const count = this.destinations.length, old = new Map(this.sites.map(site => [site.slug, site]));
    if (this.galaxy) { this.galaxy.map.dispose(); disposeTree(this.galaxy.group); this.scene.remove(this.galaxy.group); }
    this.galaxy = createGalaxy(this.settings, galaxyExtent(count), portrait, this.time); this.scene.add(this.galaxy.group);
    this.sites = this.destinations.map((item, index) => {
      const at = new THREE.Vector3(...destinationPosition(index, count, portrait)), identity = identityOf({ ...item }), previous = old.get(item.slug);
      if (previous) { this.scene.remove(previous.orbit); disposeTree(previous.orbit); }
      const [sx, sz] = portrait ? [.52, 1.26] : [1.16, .92], radius = Math.hypot(at.x / sx, at.z / sz), points = Array.from({ length: 160 }, (_, i) => { const a = i / 160 * Math.PI * 2; return new THREE.Vector3(Math.cos(a) * radius * sx, at.y, Math.sin(a) * radius * sz); });
      const orbit = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(points), new THREE.LineBasicMaterial({ color: item.accent, transparent: true, opacity: .06, depthWrite: false, blending: THREE.AdditiveBlending })); this.scene.add(orbit);
      const site: Site = { slug: item.slug, at, size: identity.size, extent: identity.size * 1.6, key: previous?.key ?? GALAXY_KEY.clone(), focusKey: new THREE.Vector3(), orbit, world: previous?.world ?? null, light: previous?.light ?? 0, slot: 0, shown: 1 };
      if (site.world) { site.world.group.position.copy(at); site.extent = identity.size * site.world.extent; }
      return site;
    });
  }
  private async buildNext() {
    if (this.building) return; const wanted = 'slug' in this.place ? this.place.slug : null, single = this.place.kind === 'world' && this.still;
    const site = this.sites.find(s => !s.world && s.slug === wanted) ?? (single ? undefined : this.sites.find(s => !s.world)); if (!site) return;
    this.building = true; const item = this.destinations.find(d => d.slug === site.slug)!, identity = identityOf(item);
    const world = createWorld(identity, seedOf(site.slug), { key: site.key, settings: this.settings, earth: this.earth, environment: this.reflections.texture, time: this.time });
    world.group.scale.setScalar(identity.size); world.group.position.copy(site.at); const tier = this.tier;
    // Compile off the main path so a new world never freezes the flight.
    this.renderer.setRenderTarget(this.composer?.inputBuffer ?? null); const compiled = this.renderer.compileAsync(world.group, this.camera, this.scene); this.renderer.setRenderTarget(null);
    await Promise.race([compiled, new Promise(done => setTimeout(done, 1500))]).catch(() => {});
    this.building = false; const target = this.sites.find(s => s.slug === site.slug);
    if (this.disposed || tier !== this.tier || !target || target.world) { disposeTree(world.group); return; }
    target.world = world; target.extent = identity.size * world.extent; world.group.position.copy(target.at); this.scene.add(world.group); this.stats.worlds = this.sites.filter(s => s.world).length; this.invalidate();
    if (target.slug === wanted && !this.flight) copyPose(this.current, this.goal(this.place));
  }

  // ---- camera -------------------------------------------------------------------------------------------------
  private galaxyPose() {
    const portrait = this.portrait!, elevation = portrait ? .98 : .5, fov = portrait ? 44 : 38, probe = new THREE.PerspectiveCamera(fov, 1, .1, 400);
    const side = portrait ? 50 : Math.min(110, this.width * .09), short = this.height < 500, top = short ? 78 : 104, bottom = portrait ? 138 : short ? 62 : 122;
    const room = [2 - side * 4 / this.width, 2 - (top + bottom) * 2 / this.height], centre = (bottom - top) / this.height;
    probe.fov = fov; probe.aspect = this.width / this.height; const direction = new THREE.Vector3(0, Math.sin(elevation), Math.cos(elevation)), v = new THREE.Vector3(), result = pose(); result.fov = fov;
    for (let distance = 18; distance < 400; distance *= 1.03) {
      probe.position.copy(direction).multiplyScalar(distance); probe.lookAt(0, 0, 0); probe.updateProjectionMatrix(); probe.updateMatrixWorld();
      let left = 9, right = -9, low = 9, high = -9; for (const site of this.sites) { v.copy(site.at).project(probe); const r = site.size * 1.2 / (distance * Math.tan(fov * Math.PI / 360)); left = Math.min(left, v.x - r / probe.aspect); right = Math.max(right, v.x + r / probe.aspect); low = Math.min(low, v.y - r); high = Math.max(high, v.y + r); if (v.z > 1) high = 9; }
      if (right - left <= room[0] && high - low <= room[1]) { result.position.copy(probe.position); result.x = -(left + right) / 2; result.y = centre - (low + high) / 2; break; }
    }
    return result;
  }
  private goal(place: Place): Pose {
    const galaxy = this.galaxyPose(), out = pose(), portrait = this.portrait!, aspect = this.width / this.height;
    if (place.kind === 'galaxy') return galaxy;
    const axis = galaxy.position.clone().normalize(), distance = galaxy.position.length();
    if (place.kind === 'threshold') { copyPose(out, galaxy); out.position.copy(axis).multiplyScalar(distance + 14 + (portrait ? 40 : 30)); out.fov = 40; out.x = 0; out.y = portrait ? .2 : .13; return out; }
    if (place.kind === 'ambient') { out.position.set(distance * .72, distance * .2, distance * .5); out.look.set(0, 0, 0); out.fov = 40; out.x = portrait ? .1 : .42; out.y = portrait ? .64 : .46; return out; }
    const site = this.sites.find(s => s.slug === place.slug); if (!site) return galaxy;
    const near = place.kind === 'world', outward = site.at.clone().setY(0).normalize().applyAxisAngle(UP, near ? -.5 : .62); outward.y = near ? .16 : .3; outward.normalize();
    out.fov = near ? 34 : 38; const share = portrait ? Math.min(near ? .4 : .34, .86 * aspect) : Math.min(near ? .8 : .66, .5 * aspect);
    out.position.copy(site.at).addScaledVector(outward, site.extent / (share * Math.tan(out.fov * Math.PI / 360)) + site.extent * .25); out.look.copy(site.at); out.x = portrait ? 0 : near ? .42 : .36; out.y = portrait ? (near ? .36 : .44) : .02;
    site.focusKey.copy(outward).applyAxisAngle(UP, -1.02); site.focusKey.y = .5; site.focusKey.normalize(); return out;
  }
  go(place: Place) {
    this.requested = true; if (placeKey(place) === placeKey(this.place) && this.arrived) return;
    const from = this.place, first = !this.arrived; this.place = place; if (!this.width) return;
    steering.azimuth = steering.tilt = 0; const to = this.goal(place);
    if (first) {
      this.arrived = true; copyPose(this.current, to);
      // The opening: drift in from far away. Skippable like any other flight.
      if (place.kind === 'threshold' && !this.still) { this.current.position.multiplyScalar(1.75); this.flight = { from: copyPose(pose(), this.current), to, control: this.current.position.clone().lerp(to.position, .5), t: 0, seconds: 4.2, warp: 0 }; }
      this.invalidate(); return;
    }
    if (this.still) { copyPose(this.current, to); this.flight = null; setUniverse({ flying: false }); this.invalidate(); return; }
    const start = copyPose(pose(), this.current), length = start.position.distanceTo(to.position), control = start.position.clone().lerp(to.position, .5), gate = from.kind === 'threshold' || place.kind === 'threshold';
    if (!gate) control.y += length * (length > 12 ? .22 : .04);
    this.flight = { from: start, to, control, t: 0, seconds: gate ? 3.3 : 1.15 + Math.min(1.75, length / 24), warp: Math.min(1, length / 34) * (this.portrait ? .75 : 1) }; this.azimuth = this.tilt = 0; setUniverse({ flying: true });
  }
  skip() { if (this.flight) { this.flight.t = 1; this.invalidate(); } }
  setActive(active: boolean) { if (this.active === active) return; this.active = active; this.budget.pause(performance.now(), 600); if (active) { this.last = 0; this.invalidate(); if (!this.frameId) this.frameId = requestAnimationFrame(this.frame); } }
  setStill(still: boolean) { this.still = still; if (still) this.skip(); this.invalidate(); }
  invalidate() { this.dirty = true; }

  private resize(force = false) {
    const box = this.canvas.parentElement!.getBoundingClientRect(), width = Math.round(box.width), height = Math.round(box.height);
    // A hidden or not-yet-laid-out container has no size: keep waiting, place nothing.
    if (width < 2 || height < 2) return; if (!force && width === this.width && height === this.height) return;
    this.width = width; this.height = height; const portrait = width / height < .86; if (portrait !== this.portrait) this.arrange(portrait);
    this.applyResolution(); this.camera.aspect = width / height; this.labelSizes.clear(); this.budget.pause(performance.now(), 800);
    if (this.arrived) { this.flight = null; setUniverse({ flying: false }); copyPose(this.current, this.goal(this.place)); } else if (this.requested) this.go(this.place); this.invalidate();
  }
  private applyResolution() { const ratio = Math.min(devicePixelRatio || 1, this.settings.maxPixelRatio) * this.budget.scale; this.renderer.setPixelRatio(ratio); if (this.composer) this.composer.setSize(this.width, this.height, false); else this.renderer.setSize(this.width, this.height, false); this.stats.scale = this.budget.scale; }

  // ---- frame --------------------------------------------------------------------------------------------------
  private frame = (now: number) => {
    this.frameId = 0; if (this.disposed) return; if (!this.active) return; this.frameId = requestAnimationFrame(this.frame);
    if (!this.width || !this.arrived) return; void this.buildNext();
    const elapsed = this.last ? now - this.last : 16; this.last = now; const delta = Math.min(elapsed / 1000, .05);
    if (this.still && !this.dirty) return; this.dirty = false;
    if (!this.still) this.time.value += delta; this.step(this.still ? 0 : delta); this.render();
    this.stats.frames++; this.stats.median = this.budget.lastMedian; this.placeLabels(now);
    if (!this.ready && (this.sites.some(s => s.world) || this.place.kind === 'threshold')) { this.ready = true; setUniverse({ status: 'ready' }); }
    if (this.still) return; const verdict = this.budget.sample(now, elapsed); if (!verdict) return;
    if ('scale' in verdict) this.applyResolution(); else if ('tier' in verdict) this.setTier(verdict.tier); else setUniverse({ still: true, settled: true });
  };
  private step(delta: number) {
    const flight = this.flight, { current, camera } = this; let warp = 0;
    if (flight) {
      flight.t = Math.min(1, flight.t + (delta || 0) / flight.seconds); const t = flight.t, k = flight.warp ? ease(t) : easeOut(t), turn = flight.warp ? ease(Math.min(1, t * 1.45)) : k, i = 1 - k;
      current.position.set(0, 0, 0).addScaledVector(flight.from.position, i * i).addScaledVector(flight.control, 2 * i * k).addScaledVector(flight.to.position, k * k);
      current.look.lerpVectors(flight.from.look, flight.to.look, turn); current.x = THREE.MathUtils.lerp(flight.from.x, flight.to.x, turn); current.y = THREE.MathUtils.lerp(flight.from.y, flight.to.y, turn);
      warp = Math.pow(Math.sin(Math.PI * Math.min(1, t)), 2.2) * flight.warp; current.fov = THREE.MathUtils.lerp(flight.from.fov, flight.to.fov, k) + warp * 17; if (t >= 1) { copyPose(current, flight.to); this.flight = null; setUniverse({ flying: false }); warp = 0; }
    }
    const damp = delta ? 1 - Math.exp(-delta * 4.5) : 1; this.azimuth += (steering.azimuth - this.azimuth) * damp; this.tilt += (steering.tilt - this.tilt) * damp; this.parallaxX += ((this.still ? 0 : steering.pointerX) - this.parallaxX) * damp * .5; this.parallaxY += ((this.still ? 0 : steering.pointerY) - this.parallaxY) * damp * .5;
    const drift = this.still || this.flight ? 0 : Math.sin(this.time.value * .09) * .035; const offset = camera.position.copy(current.position).sub(current.look);
    offset.applyAxisAngle(UP, this.azimuth + drift + this.parallaxX * -.035); const flat = Math.hypot(offset.x, offset.z), angle = Math.atan2(offset.y, flat), raised = THREE.MathUtils.clamp(angle + this.tilt + this.parallaxY * .02, -.35, 1.35), length = offset.length(); if (flat > .001) offset.multiply(new THREE.Vector3(Math.cos(raised) * length / flat, 0, Math.cos(raised) * length / flat)).setY(Math.sin(raised) * length); camera.position.add(current.look);
    camera.lookAt(current.look); camera.fov = current.fov; camera.updateProjectionMatrix(); camera.projectionMatrix.elements[8] -= current.x; camera.projectionMatrix.elements[9] -= current.y; camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert(); camera.updateMatrixWorld();
    this.streaks.lines.visible = warp > .01; this.streaks.uniforms.uWarp.value = warp; this.streaks.uniforms.uTravel.value += delta * warp * 95; this.aberration?.offset.set(warp * .0035, warp * .002);
    const gallery = this.goalAxis(); this.gate.group.position.copy(gallery); this.gate.group.lookAt(0, 0, 0); this.gate.update(delta); this.gate.group.visible = this.place.kind === 'threshold' || !!this.flight; this.galaxy.setView(camera, this.height, this.renderer.getPixelRatio());
    const chosen = 'slug' in this.place ? this.place.slug : null, hover = this.hover;
    for (const site of this.sites) {
      const wanted = site.slug === chosen ? 1 : 0, bright = wanted || (site.slug === hover ? .7 : 0); site.light += (bright - site.light) * (delta ? 1 - Math.exp(-delta * 6) : 1); site.key.lerpVectors(GALAXY_KEY, site.focusKey, wanted ? Math.min(1, site.light) : 0).normalize();
      site.orbit.material.opacity = chosen && !wanted ? .025 : .075 + site.light * .6; site.orbit.visible = this.place.kind !== 'world' && this.place.kind !== 'ambient'; site.world?.update(this.time.value, delta, site.light);
      // Neighbours step aside when they would sit behind the text of the chosen world.
      let shown = 1; if (chosen && !wanted) { const near = this.sites.find(other => other.slug === chosen)!; this.probe.copy(near.at).project(camera); const cx = this.probe.x, cy = this.probe.y, aspect = this.width / this.height; this.probe.copy(site.at).project(camera); if ((this.portrait ? this.probe.y < .02 : this.probe.x < .06) || this.probe.y > .74 || Math.hypot((this.probe.x - cx) * aspect, this.probe.y - cy) < .95) shown = 0; if (this.probe.z > 1) shown = 1; }
      if (this.place.kind === 'ambient') { this.probe.copy(site.at).project(camera); if (this.probe.y < (this.portrait ? .56 : .1) || this.probe.y > .82 || (!this.portrait && this.probe.x < .3)) shown = 0; }
      site.shown += (shown - site.shown) * (delta ? 1 - Math.exp(-delta * 7) : 1); if (site.world) { site.world.group.visible = site.shown > .02; site.world.group.scale.setScalar(site.size * Math.max(site.shown, .001)); }
    }
    const focus = this.sites.find(s => s.slug === chosen); this.sun.position.copy(focus ? focus.key : GALAXY_KEY).multiplyScalar(50); this.sun.target.position.set(0, 0, 0); if (focus) { this.sun.position.add(focus.at); this.sun.target.position.copy(focus.at); }
  }
  private gateAt: THREE.Vector3 | null = null; private gateFor = '';
  private goalAxis() { const id = `${this.width}x${this.height}`; if (this.gateFor !== id || !this.gateAt) { const p = this.galaxyPose().position; this.gateAt = p.clone().normalize().multiplyScalar(p.length() + 14); this.gateFor = id; } return this.gateAt; }
  private probe = new THREE.Vector3(); hover: string | null = null;
  private render() { this.renderer.info.reset(); if (this.composer) this.composer.render(); else this.renderer.render(this.scene, this.camera); this.stats.calls = this.renderer.info.render.calls; this.stats.triangles = this.renderer.info.render.triangles; }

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
        taken.forEach(world => { cost += overlap(box, world); }); names.forEach((other, j) => { if (j !== index) cost += overlap(box, other.boxes[other.site.slot]) * 9; });
        if (cost < best) { best = cost; slot = k; }
      }); name.site.slot = slot;
    });
    names.forEach(({ site, element, boxes }) => { const [x, y] = boxes[site.slot]; element.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`; element.dataset.placed = 'true'; });
  }
  dispose() {
    if (this.disposed) return; this.disposed = true; cancelAnimationFrame(this.frameId); this.observer.disconnect(); this.canvas.removeEventListener('webglcontextlost', this.lost); onScreen.clear(); labelElements.forEach(e => delete e.dataset.placed); this.teardown(); this.earth.dispose(); this.renderer.dispose();
  }
}
