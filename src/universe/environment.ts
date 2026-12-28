import * as THREE from 'three';
import { cometFragment, driftVertex, moteFragment, moteVertex, dustFragment, dustVertex, farStarFragment, farStarVertex, glowFragment, localVertex, meteorFragment, skyFragment, starFragment, starVertex, streakFragment, streakVertex, tunnelFragment } from './glsl';
import { picture } from './fetching';
import { disposeTree, SUN } from './planets';
import type { TierSettings } from './quality';

const additive = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending } as const;
const random = (seed: number) => () => { seed = seed + 0x6d2b79f5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

/** The real Milky Way (NASA, Deep Star Maps 2020), graded down, with nebulae, sharp stars, a comet and the odd meteor in front of it. All of it stays infinitely far away. */
export function createSky(settings: TierSettings, time: { value: number }) {
  const group = new THREE.Group(), ready = { value: 0 }, dim = { value: 1 }, dress = (t: THREE.Texture) => { t.wrapS = THREE.RepeatWrapping; t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; return t; }, map = dress(new THREE.Texture()), film = async (width: number, t: THREE.Texture) => { t.image = await picture(`/universe/milky-way-${width}.webp`, { imageOrientation: 'flipY', premultiplyAlpha: 'none' }); t.flipY = false; t.needsUpdate = true; return t; };
  const first = film(1024, map).then(() => { ready.value = 1; }, () => {});
  const dome = new THREE.Mesh(new THREE.SphereGeometry(250, 48, 32), new THREE.ShaderMaterial({ vertexShader: localVertex, fragmentShader: skyFragment, side: THREE.BackSide, depthWrite: false, depthTest: false, uniforms: { uMap: { value: map }, uGain: { value: .25 }, uReady: ready, uNebula: { value: null as THREE.CubeTexture | null }, uMist: { value: 0 }, uDim: dim, uShift: { value: new THREE.Vector3() }, uHueA: { value: new THREE.Color('#1c3f66') }, uHueB: { value: new THREE.Color('#6a4a7c') } } })); dome.renderOrder = -10; dome.frustumCulled = false; group.add(dome);
  const rnd = random(5), n = settings.farStars, clusters = Array.from({ length: 7 }, () => { const z = rnd() * 1.2 - .6, a = rnd() * 6.2832, r = Math.sqrt(1 - z * z); return [Math.cos(a) * r, z, Math.sin(a) * r, .05 + rnd() * .16]; }), position = new Float32Array(n * 3), tint = new Float32Array(n * 3), size = new Float32Array(n), c = new THREE.Color(), hues = ['#9dbcff', '#c9dbff', '#ffffff', '#fff1dc', '#ffd2a1'];
  for (let i = 0; i < n; i++) { const z = rnd() * 2 - 1, a = rnd() * 6.2832, r = Math.sqrt(1 - z * z), m = Math.pow(rnd(), 14); let at = [Math.cos(a) * r, z, Math.sin(a) * r];
    // One star in six belongs to a cluster.
    if (i % 6 === 0) { const k = clusters[i / 6 % clusters.length], wide = k[3] * Math.pow(rnd(), 1.6), b = rnd() * 6.2832, up = rnd() * 2 - 1; at = [k[0] + Math.cos(b) * wide, k[1] + up * wide * .8, k[2] + Math.sin(b) * wide]; const l = Math.hypot(...at); at = at.map(x => x / l); } position.set(at, i * 3); c.set(hues[Math.floor(rnd() * 5)]).multiplyScalar(.12 + Math.pow(rnd(), 3) * .5 + m * 2.4); tint.set([c.r, c.g, c.b], i * 3); size[i] = 1.25 + m * 2.6 + rnd() * .5; }
  const geometry = new THREE.BufferGeometry(); geometry.setAttribute('position', new THREE.BufferAttribute(position, 3)); geometry.setAttribute('aColor', new THREE.BufferAttribute(tint, 3)); geometry.setAttribute('aSize', new THREE.BufferAttribute(size, 1)); const pixel = { value: 1 };
  const stars = new THREE.Points(geometry, new THREE.ShaderMaterial({ ...additive, depthTest: true, vertexShader: farStarVertex, fragmentShader: farStarFragment, uniforms: { uPixel: pixel, uTime: time, uDim: dim } })); stars.frustumCulled = false; stars.renderOrder = -9; group.add(stars);
  const flare = (scale: number, inner: string, outer: string, power: number, gain: number) => { const mesh = new THREE.Mesh(plane(), new THREE.ShaderMaterial({ ...additive, vertexShader: localVertex, fragmentShader: glowFragment, uniforms: { uInner: { value: new THREE.Color(inner) }, uOuter: { value: new THREE.Color(outer) }, uPower: { value: power }, uGain: { value: gain } } })); mesh.position.copy(SUN).multiplyScalar(200); mesh.scale.setScalar(scale); group.add(mesh); return mesh; }, sun = [flare(9, '#ffffff', '#ffe9cc', 2.2, 7), flare(80, '#ffdcb0', '#6d8fc4', 4.5, .4)];
  // Near stars slide past the far ones when the ship moves.
  const drifters = settings.drift, dp = new Float32Array(drifters * 3), dt = new Float32Array(drifters * 3), ds = new Float32Array(drifters), from = { value: new THREE.Vector3() }; for (let i = 0; i < drifters; i++) { dp.set([rnd() * 70, rnd() * 70, rnd() * 70], i * 3); c.set(hues[Math.floor(rnd() * 5)]).multiplyScalar(.2 + Math.pow(rnd(), 3) * .8); dt.set([c.r, c.g, c.b], i * 3); ds[i] = .8 + rnd() * 1.6; }
  const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(dp, 3)); dg.setAttribute('aColor', new THREE.BufferAttribute(dt, 3)); dg.setAttribute('aSize', new THREE.BufferAttribute(ds, 1)); const drift = new THREE.Points(dg, new THREE.ShaderMaterial({ ...additive, vertexShader: driftVertex, fragmentShader: farStarFragment, uniforms: { uFrom: from, uPixel: pixel } })); drift.frustumCulled = false; group.add(drift);
  // A comet, far off, its two tails turned away from the sun.
  const face = (mesh: THREE.Mesh, at: THREE.Vector3, along: THREE.Vector3) => { const z = at.clone().negate().normalize(), x = along.clone().addScaledVector(z, -along.dot(z)).normalize(), y = z.clone().cross(x); mesh.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)); mesh.position.copy(at); };
  const comet = new THREE.Mesh(plane(), new THREE.ShaderMaterial({ ...additive, vertexShader: localVertex, fragmentShader: cometFragment, uniforms: { uTime: time } })); comet.scale.set(46, 20, 1); face(comet, new THREE.Vector3(.78, .34, -.52).normalize().multiplyScalar(210), SUN); group.add(comet);
  // Meteors: three at most, seconds apart, crossing whatever the visitor is looking at.
  const meteors = Array.from({ length: 3 }, () => { const gain = { value: 0 }, mesh = new THREE.Mesh(plane(), new THREE.ShaderMaterial({ ...additive, vertexShader: localVertex, fragmentShader: meteorFragment, uniforms: { uGain: gain, uColor: { value: new THREE.Color('#bcdcff') } } })); mesh.visible = false; group.add(mesh); return { mesh, gain, t: 1, seconds: 1, power: 1, reach: 50, at: new THREE.Vector3(), way: new THREE.Vector3() }; }); let wait = 4;
  // Once or twice a minute something rarer: a brief shower from one point of the sky, or a distant star that swells and fades.
  const nova = flare(17, '#ffffff', '#b9c8ff', 3.4, 0), novaGain = (nova.material as THREE.ShaderMaterial).uniforms.uGain, novaHue = (nova.material as THREE.ShaderMaterial).uniforms.uOuter.value as THREE.Color; nova.visible = false; let swell = 1, rare = 26, shower = 0, slant = 0, rarely = 0;
  const launch = (camera: THREE.Camera) => { const m = meteors.find(x => x.t >= 1); if (!m) return; const u = Math.random, together = shower > 0, right = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion), up = new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion), a = together ? slant + (u() - .5) * .08 : -.25 - u() * .55 + (u() < .4 ? Math.PI + .5 : 0); m.at.set(0, 0, -1).applyQuaternion(camera.quaternion).addScaledVector(right, (u() - .5) * .9).addScaledVector(up, .06 + u() * .3).normalize().multiplyScalar(205); m.way.copy(right).multiplyScalar(Math.cos(a)).addScaledVector(up, Math.sin(a)); m.t = 0; m.seconds = .8 + u() * 1.1; m.power = .5 + u() * u() * 1.2; m.reach = 45 + u() * 70; m.mesh.scale.set(14 + u() * 34, .55 + u() * .5, 1); m.mesh.visible = true; };
  const uniforms = dome.material.uniforms as Record<string, { value: unknown }>, hueA = uniforms.uHueA.value as THREE.Color, hueB = uniforms.uHueB.value as THREE.Color, wantA = hueA.clone(), wantB = hueB.clone(), probe = new THREE.Vector3(); let mist = .5, sharp: THREE.Texture | null = null;
  return { group, map, dim, launch, first, setNebula: (cube: THREE.CubeTexture) => { uniforms.uNebula.value = cube; },
    /** The first sky is small; the full one takes its place when the worlds are there. */
    sharpen: async (keep: () => boolean, upload: (t: THREE.Texture) => void) => { const full = await film(settings.wideTextures ? 4096 : 2048, dress(new THREE.Texture())).catch(() => null); if (!full) return; if (!keep()) { (full.image as ImageBitmap).close(); full.dispose(); return; } upload(full); (full.image as ImageBitmap).close(); uniforms.uMap.value = full; ready.value = 1; map.dispose(); sharp = full; }, dispose: () => { map.dispose(); sharp?.dispose(); },
    /** Each destination tints the gas around it. */
    setMood: (a: string, b: string, amount: number, at: THREE.Vector3) => { wantA.set(a).multiplyScalar(.36); wantB.set(b).multiplyScalar(.42); mist = amount; void at; },
    follow: (camera: THREE.Camera, ratio: number, at: THREE.Vector3) => { group.position.copy(camera.position); (uniforms.uShift.value as THREE.Vector3).copy(camera.position).multiplyScalar(2.2); pixel.value = ratio; from.value.copy(at); sun.forEach(s => s.quaternion.copy(camera.quaternion)); },
    update: (delta: number, camera: THREE.Camera, quiet: boolean) => { const k = delta ? 1 - Math.exp(-delta * .9) : 1; hueA.lerp(wantA, k); hueB.lerp(wantB, k); const have = uniforms.uNebula.value ? mist : 0; (uniforms.uMist.value as number) += (have - (uniforms.uMist.value as number)) * k; if (!delta) return;
      rare -= delta; if (rare < 0) { rare = 34 + Math.random() * 40; if (!quiet) { if (rarely++ % 2) { shower = 6; slant = -.35 - Math.random() * .4; wait = 0; } else { swell = 0; nova.visible = true; novaHue.copy(wantA).lerp(c.set('#ffffff'), .35); nova.position.set(0, 0, -1).applyQuaternion(camera.quaternion).addScaledVector(probe.set(1, 0, 0).applyQuaternion(camera.quaternion), .1 + Math.random() * .4).addScaledVector(probe.set(0, 1, 0).applyQuaternion(camera.quaternion), .1 + Math.random() * .22).normalize().multiplyScalar(215); } } }
      if (swell < 1) { swell = Math.min(1, swell + delta / 11); novaGain.value = Math.sin(Math.PI * Math.pow(swell, .55)) ** 2 * 1.6 * dim.value; nova.visible = swell < 1; nova.quaternion.copy(camera.quaternion); }
      wait -= delta; if (wait < 0) { wait = shower > 0 ? .3 + Math.random() * .35 : 5 + Math.random() * 9; if (shower > 0) shower--; if (!quiet) launch(camera); } meteors.forEach(m => { if (m.t >= 1) return; m.t += delta / m.seconds; probe.copy(m.at).addScaledVector(m.way, (m.t - .5) * m.reach); face(m.mesh, probe, m.way); m.gain.value = m.power * Math.sin(Math.min(1, m.t) * Math.PI) ** .8 * dim.value; m.mesh.visible = m.t < 1; }); } };
}
/** Lamps of the ship, for its metals to reflect. */
export function createPanels() {
  const group = new THREE.Group(), panel = (hex: string, power: number, size: [number, number], at: [number, number, number]) => { const mesh = new THREE.Mesh(new THREE.PlaneGeometry(...size), new THREE.MeshBasicMaterial({ color: new THREE.Color(hex).multiplyScalar(power), side: THREE.DoubleSide })); mesh.position.set(...at); mesh.lookAt(0, 0, 0); group.add(mesh); };
  panel('#e4eefc', 3.2, [7, 1.1], [0, 6, -3]); panel('#ffe2c0', 1.6, [8, .7], [0, 5, 4]); panel('#dbe8f8', 1.5, [.5, 7], [7, 1, 2]); panel('#dbe8f8', 1.2, [.5, 7], [-7, 1, 2]); return group;
}
export function bakeReflections(renderer: THREE.WebGLRenderer, generator = new THREE.PMREMGenerator(renderer)) {
  const scene = new THREE.Scene(), panels = createPanels(); scene.background = new THREE.Color('#05080e'); scene.add(panels); const target = generator.fromScene(scene, .02); disposeTree(panels); return target;
}

function cloudTexture() {
  const size = 128, canvas = document.createElement('canvas'); canvas.width = canvas.height = size; const context = canvas.getContext('2d')!, rnd = random(9); context.fillStyle = '#000'; context.fillRect(0, 0, size, size);
  for (let i = 0; i < 46; i++) { const a = rnd() * 6.28, d = rnd() * rnd() * 38, r = 9 + rnd() * 20, x = 64 + Math.cos(a) * d, y = 64 + Math.sin(a) * d * .8, g = context.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(255,255,255,${.05 + rnd() * .08})`); g.addColorStop(1, 'rgba(255,255,255,0)'); context.fillStyle = g; context.fillRect(0, 0, size, size); }
  return new THREE.CanvasTexture(canvas);
}
const plane = () => new THREE.PlaneGeometry(1, 1);

export function createGalaxy(settings: TierSettings, extent: number, portrait: boolean, time: { value: number }) {
  const group = new THREE.Group(), rnd = random(42), gauss = () => (rnd() + rnd() + rnd() - 1.5) / 1.5, reach = extent * 1.5, stretch = portrait ? [.78, 1.2] : [1.12, .95];
  const position = new Float32Array(settings.stars * 3), tint = new Float32Array(settings.stars * 3), size = new Float32Array(settings.stars), c = new THREE.Color();
  const core = new THREE.Color('#ffe2c2'), inner = new THREE.Color('#f1f0ee'), arm = new THREE.Color('#a9c3e6'), edge = new THREE.Color('#7f93b8'), birth = new THREE.Color('#ffd2a6');
  for (let i = 0; i < settings.stars; i++) {
    const bulge = i % 6 === 0, t = bulge ? Math.abs(gauss()) * .22 : Math.pow(rnd(), .72), r = t * reach, a = bulge ? rnd() * 6.283 : (i % 2) * Math.PI + (i % 5 === 0 ? 1.4 : 0) + Math.log(1 + t * 9) * 2.35 + gauss() * (.42 - t * .16) * (i % 7 === 0 ? 3 : 1);
    position.set([Math.cos(a) * r * stretch[0], gauss() * (bulge ? 3.2 * (1 - t * 2.5) : .5 + t * .9), Math.sin(a) * r * stretch[1]], i * 3);
    c.copy(core).lerp(inner, THREE.MathUtils.smoothstep(t, .04, .22)).lerp(arm, THREE.MathUtils.smoothstep(t, .2, .55)).lerp(edge, THREE.MathUtils.smoothstep(t, .55, 1)); if (rnd() < .018 && t > .2) c.copy(birth); const bright = (.25 + Math.pow(rnd(), 5) * 1.6) * (1 - t * .45); tint.set([c.r * bright, c.g * bright, c.b * bright], i * 3); size[i] = .035 + Math.pow(rnd(), 9) * .16;
  }
  const geometry = new THREE.BufferGeometry(); geometry.setAttribute('position', new THREE.BufferAttribute(position, 3)); geometry.setAttribute('aColor', new THREE.BufferAttribute(tint, 3)); geometry.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
  const scale = { value: 800 }, max = { value: 6 }, gain = { value: 1 }; const stars = new THREE.Points(geometry, new THREE.ShaderMaterial({ ...additive, vertexShader: starVertex, fragmentShader: starFragment, uniforms: { uTime: time, uScale: scale, uMax: max, uGain: gain } })); stars.frustumCulled = false; group.add(stars);
  const map = cloudTexture();
  if (settings.dust) {
    const quad = plane(), dust = new THREE.InstancedBufferGeometry(); dust.index = quad.index; dust.setAttribute('position', quad.getAttribute('position')); dust.setAttribute('uv', quad.getAttribute('uv')); const at = new Float32Array(settings.dust * 4), hue = new Float32Array(settings.dust * 4);
    for (let i = 0; i < settings.dust; i++) { const t = .12 + rnd() * .75, a = (i % 2) * Math.PI + Math.log(1 + t * 9) * 2.35 + gauss() * .3, r = t * reach; at.set([Math.cos(a) * r * stretch[0], gauss() * .8 - .6, Math.sin(a) * r * stretch[1], 11 + rnd() * 13], i * 4); c.set(['#33506f', '#3a4668', '#4d4c55', '#2f5566'][i % 4]).multiplyScalar(.12 + rnd() * .1); hue.set([c.r, c.g, c.b, rnd()], i * 4); }
    dust.setAttribute('aPlace', new THREE.InstancedBufferAttribute(at, 4)); dust.setAttribute('aTint', new THREE.InstancedBufferAttribute(hue, 4)); dust.instanceCount = settings.dust; const clouds = new THREE.Mesh(dust, new THREE.ShaderMaterial({ ...additive, vertexShader: dustVertex, fragmentShader: dustFragment, uniforms: { uMap: { value: map }, uGain: gain } })); clouds.frustumCulled = false; group.add(clouds);
  }
  const glow = (size: number, inside: string, outside: string, power: number, by: number) => { const mesh = new THREE.Mesh(plane(), new THREE.ShaderMaterial({ ...additive, vertexShader: localVertex, fragmentShader: glowFragment, uniforms: { uInner: { value: new THREE.Color(inside).multiplyScalar(by) }, uOuter: { value: new THREE.Color(outside).multiplyScalar(by) }, uPower: { value: power }, uGain: gain } })); mesh.scale.setScalar(size); group.add(mesh); return mesh; };
  const glows = [glow(24, '#ffe0bd', '#51688f', 3.6, .34), glow(5, '#fff6ea', '#ffd0a0', 3.6, 1.5)];
  return { group, map, gain, setView: (camera: THREE.PerspectiveCamera, height: number, pixelRatio: number) => { scale.value = height * pixelRatio / (2 * Math.tan(camera.fov * Math.PI / 360)); max.value = 5.5 * pixelRatio; glows.forEach(g => g.quaternion.copy(camera.quaternion)); } };
}

/** Stars streaming past along the ship's course: a ribbon each, invisible at rest. */
export function createStreaks(count: number) {
  const rnd = random(77), quad = new THREE.InstancedBufferGeometry(), star = new Float32Array(count * 4), hue = new Float32Array(count * 3), c = new THREE.Color(), hues = ['#8fb8ff', '#c4dcff', '#ffffff', '#bfe8ff', '#ffe0b8'];
  quad.setAttribute('position', new THREE.Float32BufferAttribute([0, -.5, 0, 1, -.5, 0, 1, .5, 0, 0, .5, 0], 3)); quad.setIndex([0, 1, 2, 0, 2, 3]);
  for (let i = 0; i < count; i++) { const a = rnd() * 6.283, r = 1 + Math.pow(rnd(), .62) * 20; star.set([Math.cos(a) * r, Math.sin(a) * r, rnd() * 90, Math.pow(rnd(), 2.2)], i * 4); c.set(hues[Math.floor(rnd() * 5)]); hue.set([c.r, c.g, c.b], i * 3); }
  quad.setAttribute('aStar', new THREE.InstancedBufferAttribute(star, 4)); quad.setAttribute('aHue', new THREE.InstancedBufferAttribute(hue, 3)); quad.instanceCount = count;
  const uniforms = { uTravel: { value: 0 }, uSpeed: { value: 0 }, uLength: { value: 1 }, uPixel: { value: .001 } }, lines = new THREE.Mesh(quad, new THREE.ShaderMaterial({ ...additive, side: THREE.DoubleSide, vertexShader: streakVertex, fragmentShader: streakFragment, uniforms })); lines.frustumCulled = false; lines.visible = false; return { lines, uniforms };
}
/** Fine dust close to the hull, passing at the ship's own pace. This is what makes a slow voyage visible. */
export function createMotes(count: number, time: { value: number }) {
  const rnd = random(31), at = new Float32Array(count * 3), kind = new Float32Array(count), g = new THREE.BufferGeometry(); for (let i = 0; i < count; i++) { at.set([rnd(), rnd(), rnd()], i * 3); kind[i] = rnd(); } g.setAttribute('position', new THREE.BufferAttribute(at, 3)); g.setAttribute('aKind', new THREE.BufferAttribute(kind, 1));
  const uniforms = { uFrom: { value: new THREE.Vector3() }, uSpan: { value: 2.2 }, uPixel: { value: 1 }, uGain: { value: 0 }, uTime: time }, points = new THREE.Points(g, new THREE.ShaderMaterial({ ...additive, vertexShader: moteVertex, fragmentShader: moteFragment, uniforms })); points.frustumCulled = false; points.visible = false; return { points, uniforms };
}
/** The wall of the jump, a sphere around the ship turned along its course. */
export function createTunnel(time: { value: number }) {
  const uniforms = { uTime: time, uGain: { value: 0 }, uTint: { value: new THREE.Color('#7f8cff') } }, mesh = new THREE.Mesh(new THREE.SphereGeometry(160, 64, 40), new THREE.ShaderMaterial({ ...additive, side: THREE.BackSide, vertexShader: localVertex, fragmentShader: tunnelFragment, uniforms })); mesh.frustumCulled = false; mesh.visible = false; mesh.renderOrder = -5; return { mesh, uniforms };
}
