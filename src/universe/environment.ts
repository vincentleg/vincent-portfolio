import * as THREE from 'three';
import { dustFragment, dustVertex, glowFragment, localVertex, skyFragment, starFragment, starVertex, streakFragment, streakVertex } from './glsl';
import type { TierSettings } from './quality';

const additive = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending } as const;
const random = (seed: number) => () => { seed = seed + 0x6d2b79f5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

/** The nebula is expensive per pixel, so it is painted once into a cube and reused as a texture. */
export function bakeSky(renderer: THREE.WebGLRenderer, settings: TierSettings) {
  const scene = new THREE.Scene(), box = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2), new THREE.ShaderMaterial({ defines: { OCTAVES: 6 }, vertexShader: localVertex, fragmentShader: skyFragment, side: THREE.BackSide, depthWrite: false }));
  scene.add(box); const target = new THREE.WebGLCubeRenderTarget(settings.skySize, { type: THREE.HalfFloatType, generateMipmaps: false }); new THREE.CubeCamera(.1, 10, target).update(renderer, scene); box.geometry.dispose(); box.material.dispose(); return target;
}
/** Soft boxes for metal to reflect: a cold key, a violet fill, a warm galactic horizon. */
export function bakeReflections(renderer: THREE.WebGLRenderer) {
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#05070c');
  const panel = (hex: string, power: number, size: [number, number], at: [number, number, number]) => { const mesh = new THREE.Mesh(new THREE.PlaneGeometry(...size), new THREE.MeshBasicMaterial({ color: new THREE.Color(hex).multiplyScalar(power), side: THREE.DoubleSide })); mesh.position.set(...at); mesh.lookAt(0, 0, 0); scene.add(mesh); };
  panel('#dcebff', 9, [5, 2.4], [-5, 6, 5]); panel('#9fc9ff', 3.2, [.7, 8], [7, 1, 3]); panel('#8f7bff', 1.8, [6, 2], [4, -5, -4]); panel('#ffc792', 3.4, [7, .8], [0, .4, -8]); panel('#ffffff', 5, [.4, 6], [-7, 0, -2]);
  const generator = new THREE.PMREMGenerator(renderer), target = generator.fromScene(scene, .025); generator.dispose(); scene.traverse(o => { if (o instanceof THREE.Mesh) { o.geometry.dispose(); (o.material as THREE.Material).dispose(); } }); return target;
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
  const core = new THREE.Color('#ffd9ac'), inner = new THREE.Color('#e9efff'), arm = new THREE.Color('#6fa9ff'), edge = new THREE.Color('#7a63e6'), birth = new THREE.Color('#ff7fb0');
  for (let i = 0; i < settings.stars; i++) {
    const bulge = i % 6 === 0, t = bulge ? Math.abs(gauss()) * .22 : Math.pow(rnd(), .72), r = t * reach, a = bulge ? rnd() * 6.283 : (i % 2) * Math.PI + (i % 5 === 0 ? 1.4 : 0) + Math.log(1 + t * 9) * 2.35 + gauss() * (.42 - t * .16) * (i % 7 === 0 ? 3 : 1);
    position.set([Math.cos(a) * r * stretch[0], gauss() * (bulge ? 3.2 * (1 - t * 2.5) : .5 + t * .9), Math.sin(a) * r * stretch[1]], i * 3);
    c.copy(core).lerp(inner, THREE.MathUtils.smoothstep(t, .04, .22)).lerp(arm, THREE.MathUtils.smoothstep(t, .2, .55)).lerp(edge, THREE.MathUtils.smoothstep(t, .55, 1)); if (rnd() < .018 && t > .2) c.copy(birth); const bright = (.25 + Math.pow(rnd(), 5) * 1.6) * (1 - t * .45); tint.set([c.r * bright, c.g * bright, c.b * bright], i * 3); size[i] = .035 + Math.pow(rnd(), 9) * .16;
  }
  const geometry = new THREE.BufferGeometry(); geometry.setAttribute('position', new THREE.BufferAttribute(position, 3)); geometry.setAttribute('aColor', new THREE.BufferAttribute(tint, 3)); geometry.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
  const scale = { value: 800 }, max = { value: 6 }; const stars = new THREE.Points(geometry, new THREE.ShaderMaterial({ ...additive, vertexShader: starVertex, fragmentShader: starFragment, uniforms: { uTime: time, uScale: scale, uMax: max } })); stars.frustumCulled = false; group.add(stars);
  const map = cloudTexture();
  if (settings.dust) {
    const quad = plane(), dust = new THREE.InstancedBufferGeometry(); dust.index = quad.index; dust.setAttribute('position', quad.getAttribute('position')); dust.setAttribute('uv', quad.getAttribute('uv')); const at = new Float32Array(settings.dust * 4), hue = new Float32Array(settings.dust * 4);
    for (let i = 0; i < settings.dust; i++) { const t = .12 + rnd() * .75, a = (i % 2) * Math.PI + Math.log(1 + t * 9) * 2.35 + gauss() * .3, r = t * reach; at.set([Math.cos(a) * r * stretch[0], gauss() * .8 - .6, Math.sin(a) * r * stretch[1], 11 + rnd() * 13], i * 4); c.set(['#2c5fa8', '#4a3aa0', '#1d7f94', '#6a3a7c'][i % 4]).multiplyScalar(.15 + rnd() * .12); hue.set([c.r, c.g, c.b, rnd()], i * 4); }
    dust.setAttribute('aPlace', new THREE.InstancedBufferAttribute(at, 4)); dust.setAttribute('aTint', new THREE.InstancedBufferAttribute(hue, 4)); dust.instanceCount = settings.dust; const clouds = new THREE.Mesh(dust, new THREE.ShaderMaterial({ ...additive, vertexShader: dustVertex, fragmentShader: dustFragment, uniforms: { uMap: { value: map } } })); clouds.frustumCulled = false; group.add(clouds);
  }
  const glow = (size: number, inside: string, outside: string, power: number, by: number) => { const mesh = new THREE.Mesh(plane(), new THREE.ShaderMaterial({ ...additive, vertexShader: localVertex, fragmentShader: glowFragment, uniforms: { uInner: { value: new THREE.Color(inside).multiplyScalar(by) }, uOuter: { value: new THREE.Color(outside).multiplyScalar(by) }, uPower: { value: power } } })); mesh.scale.setScalar(size); group.add(mesh); return mesh; };
  const glows = [glow(26, '#ffd2a0', '#5a4bd0', 3.2, .62), glow(7, '#fff4e2', '#ffb877', 3.4, 2.1)];
  return { group, map, setView: (camera: THREE.PerspectiveCamera, height: number, pixelRatio: number) => { scale.value = height * pixelRatio / (2 * Math.tan(camera.fov * Math.PI / 360)); max.value = 5.5 * pixelRatio; glows.forEach(g => g.quaternion.copy(camera.quaternion)); } };
}

/** The threshold: an orbital ring the camera flies through. Built in the XY plane, facing Z. */
export function createGate(environment: THREE.Texture, time: { value: number }, flow: (hex: string, repeat: number, speed: number, base: number) => THREE.Material) {
  const group = new THREE.Group(), outer = new THREE.Group(), middle = new THREE.Group(); group.add(outer, middle);
  const metal = (hex: string, roughness: number) => new THREE.MeshStandardMaterial({ color: hex, metalness: .95, roughness, envMap: environment, envMapIntensity: 1.25 }), dark = metal('#56606f', .42), bright = metal('#b8c2d0', .24), lamp = new THREE.MeshBasicMaterial({ color: new THREE.Color('#bfeaff').multiplyScalar(1.9) }), amber = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffb765').multiplyScalar(2) });
  const matrix = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), at = new THREE.Vector3(), s = new THREE.Vector3();
  const array = (parent: THREE.Object3D, geometry: THREE.BufferGeometry, material: THREE.Material, count: number, put: (i: number, angle: number) => { r: number; z?: number; size: [number, number, number]; twist?: number }) => { const mesh = new THREE.InstancedMesh(geometry, material, count); for (let i = 0; i < count; i++) { const a = i / count * Math.PI * 2, p = put(i, a); mesh.setMatrixAt(i, matrix.compose(at.set(Math.cos(a) * p.r, Math.sin(a) * p.r, p.z ?? 0), q.setFromEuler(e.set(0, p.twist ?? 0, a)), s.set(...p.size))); } parent.add(mesh); };
  const box = () => new THREE.BoxGeometry(1, 1, 1), hoop = (r: number, t: number, m: THREE.Material, z = 0) => { const mesh = new THREE.Mesh(new THREE.TorusGeometry(r, t, 8, 220), m); mesh.position.z = z; return mesh; };
  // Fixed collar: overlapping plates with deliberate gaps, so the ring reads as built rather than drawn.
  array(group, box(), dark, 96, i => ({ r: 9.15 + (i % 4 === 0 ? .18 : 0), z: (i % 3 - 1) * .16, size: [.62 + (i % 5) * .07, .5, 1.5 - (i % 3) * .3] })); array(group, box(), bright, 48, i => ({ r: 8.78, z: i % 2 ? .52 : -.52, size: [.12, .92, .2] }));
  group.add(hoop(8.62, .022, lamp, .2), hoop(8.62, .012, lamp, -.35), hoop(8.62, .05, flow('#9fe2ff', 5, .16, .06), 0));
  array(outer, box(), bright, 24, i => ({ r: 10.55, z: 0, size: [i % 6 === 0 ? 2 : .9, .09, .5], twist: .32 })); outer.add(hoop(10.2, .05, dark), hoop(11.05, .028, bright)); array(outer, box(), amber, 8, () => ({ r: 11.08, z: .1, size: [.08, .16, .08] }));
  array(middle, box(), dark, 60, i => ({ r: 9.85, z: Math.sin(i * 1.3) * .22, size: [.16, .36 + (i % 4) * .09, .34] })); array(middle, box(), lamp, 20, () => ({ r: 9.86, z: .24, size: [.05, .3, .03] }));
  const spars = new THREE.InstancedMesh(new THREE.CylinderGeometry(.03, .09, 1, 6), bright, 6); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + .26; spars.setMatrixAt(i, matrix.compose(at.set(Math.cos(a) * 12.6, Math.sin(a) * 12.6, 0), q.setFromEuler(e.set(0, 0, a - Math.PI / 2)), s.set(1, 3.6, 1))); } outer.add(spars);
  return { group, update: (delta: number) => { outer.rotation.z += delta * .018; middle.rotation.z -= delta * .035; void time; } };
}

/** Star streaks in camera space. Invisible at rest. */
export function createStreaks(count: number) {
  const rnd = random(77), position = new Float32Array(count * 6), end = new Float32Array(count * 2);
  for (let i = 0; i < count; i++) { const a = rnd() * 6.283, r = 2.2 + Math.pow(rnd(), .7) * 26, z = -rnd() * 80, x = Math.cos(a) * r, y = Math.sin(a) * r; position.set([x, y, z, x, y, z], i * 6); end[i * 2 + 1] = 1; }
  const geometry = new THREE.BufferGeometry(); geometry.setAttribute('position', new THREE.BufferAttribute(position, 3)); geometry.setAttribute('aEnd', new THREE.BufferAttribute(end, 1));
  const uniforms = { uTravel: { value: 0 }, uWarp: { value: 0 } }, lines = new THREE.LineSegments(geometry, new THREE.ShaderMaterial({ ...additive, vertexShader: streakVertex, fragmentShader: streakFragment, uniforms })); lines.frustumCulled = false; lines.visible = false; return { lines, uniforms };
}
