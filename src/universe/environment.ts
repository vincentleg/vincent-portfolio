import * as THREE from 'three';
import { dustFragment, dustVertex, farStarFragment, farStarVertex, glowFragment, localVertex, skyFragment, starFragment, starVertex, streakFragment, streakVertex } from './glsl';
import { disposeTree, SUN } from './planets';
import type { TierSettings } from './quality';

const additive = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending } as const;
const random = (seed: number) => () => { seed = seed + 0x6d2b79f5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

/** The real Milky Way (NASA, Deep Star Maps 2020), graded down, with sharp stars in front of it. Both stay infinitely far away. */
export function createSky(settings: TierSettings) {
  const group = new THREE.Group(), ready = { value: 0 }, map = new THREE.TextureLoader().load(`/universe/milky-way-${settings.wideTextures ? 4096 : 2048}.webp`, () => { ready.value = 1; }); map.wrapS = THREE.RepeatWrapping; map.minFilter = THREE.LinearFilter; map.generateMipmaps = false;
  const dome = new THREE.Mesh(new THREE.SphereGeometry(250, 48, 32), new THREE.ShaderMaterial({ vertexShader: localVertex, fragmentShader: skyFragment, side: THREE.BackSide, depthWrite: false, depthTest: false, uniforms: { uMap: { value: map }, uGain: { value: .25 }, uReady: ready } })); dome.renderOrder = -10; dome.frustumCulled = false; group.add(dome);
  const rnd = random(5), n = settings.farStars, position = new Float32Array(n * 3), tint = new Float32Array(n * 3), size = new Float32Array(n), c = new THREE.Color(), hues = ['#9dbcff', '#c9dbff', '#ffffff', '#fff1dc', '#ffd2a1'];
  for (let i = 0; i < n; i++) { const z = rnd() * 2 - 1, a = rnd() * 6.2832, r = Math.sqrt(1 - z * z), m = Math.pow(rnd(), 14); position.set([Math.cos(a) * r, z, Math.sin(a) * r], i * 3); c.set(hues[Math.floor(rnd() * 5)]).multiplyScalar(.12 + Math.pow(rnd(), 3) * .5 + m * 2.4); tint.set([c.r, c.g, c.b], i * 3); size[i] = 1.25 + m * 2.6 + rnd() * .5; }
  const geometry = new THREE.BufferGeometry(); geometry.setAttribute('position', new THREE.BufferAttribute(position, 3)); geometry.setAttribute('aColor', new THREE.BufferAttribute(tint, 3)); geometry.setAttribute('aSize', new THREE.BufferAttribute(size, 1)); const pixel = { value: 1 };
  const stars = new THREE.Points(geometry, new THREE.ShaderMaterial({ ...additive, depthTest: true, vertexShader: farStarVertex, fragmentShader: farStarFragment, uniforms: { uPixel: pixel } })); stars.frustumCulled = false; stars.renderOrder = -9; group.add(stars);
  const flare = (scale: number, inner: string, outer: string, power: number, gain: number) => { const mesh = new THREE.Mesh(plane(), new THREE.ShaderMaterial({ ...additive, vertexShader: localVertex, fragmentShader: glowFragment, uniforms: { uInner: { value: new THREE.Color(inner) }, uOuter: { value: new THREE.Color(outer) }, uPower: { value: power }, uGain: { value: gain } } })); mesh.position.copy(SUN).multiplyScalar(200); mesh.scale.setScalar(scale); group.add(mesh); return mesh; }, sun = [flare(9, '#ffffff', '#ffe9cc', 2.2, 7), flare(80, '#ffdcb0', '#6d8fc4', 4.5, .4)];
  return { group, map, follow: (camera: THREE.Camera, ratio: number) => { group.position.copy(camera.position); pixel.value = ratio; sun.forEach(s => s.quaternion.copy(camera.quaternion)); } };
}
/** Lamps of the ship, for its metals to reflect. */
export function createPanels() {
  const group = new THREE.Group(), panel = (hex: string, power: number, size: [number, number], at: [number, number, number]) => { const mesh = new THREE.Mesh(new THREE.PlaneGeometry(...size), new THREE.MeshBasicMaterial({ color: new THREE.Color(hex).multiplyScalar(power), side: THREE.DoubleSide })); mesh.position.set(...at); mesh.lookAt(0, 0, 0); group.add(mesh); };
  panel('#e4eefc', 3.2, [7, 1.1], [0, 6, -3]); panel('#ffe2c0', 1.6, [8, .7], [0, 5, 4]); panel('#dbe8f8', 1.5, [.5, 7], [7, 1, 2]); panel('#dbe8f8', 1.2, [.5, 7], [-7, 1, 2]); return group;
}
export function bakeReflections(renderer: THREE.WebGLRenderer) {
  const scene = new THREE.Scene(), generator = new THREE.PMREMGenerator(renderer), panels = createPanels(); scene.background = new THREE.Color('#05080e'); scene.add(panels); const target = generator.fromScene(scene, .02); generator.dispose(); disposeTree(panels); return target;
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

/** Fine dust along the ship's velocity. Invisible at rest. */
export function createStreaks(count: number) {
  const rnd = random(77), position = new Float32Array(count * 6), end = new Float32Array(count * 2);
  for (let i = 0; i < count; i++) { const a = rnd() * 6.283, r = .9 + Math.pow(rnd(), .6) * 13, z = rnd() * 60, x = Math.cos(a) * r, y = Math.sin(a) * r; position.set([x, y, z, x, y, z], i * 6); end[i * 2 + 1] = 1; }
  const geometry = new THREE.BufferGeometry(); geometry.setAttribute('position', new THREE.BufferAttribute(position, 3)); geometry.setAttribute('aEnd', new THREE.BufferAttribute(end, 1));
  const uniforms = { uTravel: { value: 0 }, uSpeed: { value: 0 } }, lines = new THREE.LineSegments(geometry, new THREE.ShaderMaterial({ ...additive, vertexShader: streakVertex, fragmentShader: streakFragment, uniforms })); lines.frustumCulled = false; lines.visible = false; return { lines, uniforms };
}
