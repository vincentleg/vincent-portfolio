import * as THREE from 'three';
import { loadModel, shaded } from './models';
import { pointOn, type Course } from './voyage';

const random = (seed: number) => () => { seed = seed + 0x6d2b79f5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
/** A field of rock laid along the last leg of a voyage. Never on the ship's path, never between the visitor and the world. */
export function createAsteroids(environment: THREE.Texture, count: number, sharp: boolean, time: { value: number }) {
  const group = new THREE.Group(); group.visible = false;
  // Each rock turns on its own axis, in the vertex shader: nothing to update per frame.
  const material = shaded(new THREE.MeshStandardMaterial({ color: '#8d8379', roughness: .94, metalness: .04, envMap: environment, envMapIntensity: .3 }), shader => {
    shader.uniforms.uTime = time; shader.vertexShader = shader.vertexShader.replace('#include <common>', `#include <common>
uniform float uTime; varying vec3 vRock; mat3 turning(vec3 seed){ vec3 a = normalize(fract(seed * vec3(7.13, 5.71, 9.37)) - .5 + 1e-3); float w = uTime * (.04 + .16 * fract(seed.x * 13.7 + seed.z)) , c = cos(w), s = sin(w), t = 1. - c; return mat3(t*a.x*a.x+c, t*a.x*a.y+s*a.z, t*a.x*a.z-s*a.y, t*a.x*a.y-s*a.z, t*a.y*a.y+c, t*a.y*a.z+s*a.x, t*a.x*a.z+s*a.y, t*a.y*a.z-s*a.x, t*a.z*a.z+c); }`)
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nmat3 spinning = turning(instanceMatrix[3].xyz); objectNormal = spinning * objectNormal;').replace('#include <begin_vertex>', 'vRock = position; vec3 transformed = spinning * position;');
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vRock; float rk(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5); } float grit(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(mix(rk(i), rk(i+vec3(1,0,0)), f.x), mix(rk(i+vec3(0,1,0)), rk(i+vec3(1,1,0)), f.x), f.y), mix(mix(rk(i+vec3(0,0,1)), rk(i+vec3(1,0,1)), f.x), mix(rk(i+vec3(0,1,1)), rk(i+1.), f.x), f.y), f.z); }`)
      .replace('#include <map_fragment>', 'float coarse = grit(vRock * 7.), dusty = grit(vRock * 31.); diffuseColor.rgb *= mix(vec3(.62, .6, .6), vec3(1.16, 1.08, .98), coarse) * (.78 + dusty * .4);').replace('#include <normal_fragment_maps>', `vec3 gx = dFdx(-vViewPosition), gy = dFdy(-vViewPosition); float gh = coarse * .012 + dusty * .006; vec3 r1 = cross(gy, normal), r2 = cross(normal, gx); float gd = dot(gx, r1); normal = normalize(abs(gd) * normal - sign(gd) * (dFdx(gh) * r1 + dFdy(gh) * r2) * .3);`);
  });
  const lots: THREE.InstancedMesh[][] = [], per = Math.ceil(count / 3), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3(), v = new THREE.Vector3(), w = new THREE.Vector3(), line = new THREE.Line3(), sight = new THREE.Line3(); let ready = false;
  const load = async () => { const { pieces } = await loadModel('rocks'); for (let kind = 0; kind < 3; kind++) lots.push([0, 1, 2].map(level => { const mesh = pieces.find(k => k.part === `${kind}-${level}`)!.mesh, frame = new THREE.Matrix4().compose(mesh.position, mesh.quaternion, mesh.scale), geometry = mesh.geometry.clone(), from = geometry.getAttribute('position'), plain = new Float32Array(from.count * 3); for (let i = 0; i < from.count; i++) { v.fromBufferAttribute(from, i).applyMatrix4(frame); plain.set([v.x, v.y, v.z], i * 3); } geometry.setAttribute('position', new THREE.BufferAttribute(plain, 3)); mesh.geometry.dispose(); const lot = new THREE.InstancedMesh(geometry, material, per); lot.count = 0; lot.frustumCulled = false; group.add(lot); return lot; })); ready = true; };
  return {
    group, load, material,
    lay: (course: Course, target: THREE.Vector3, size: number, seed: number) => {
      if (!ready) return; const rnd = random(seed), end = course.points[3], ahead = target.clone().sub(end).normalize(), fill = lots.map(l => l.map(() => 0)); line.set(end, target); sight.set(pointOn(course, .84, p), target);
      for (let i = 0; i < count; i++) {
        // Two thirds line the approach; the rest drift in a loose sheet beside the world.
        const beside = i % 3 === 0, t = beside ? 1 : .6 + rnd() * .4; pointOn(course, t, p); const a = rnd() * 6.2832, away = beside ? size * (2.1 + rnd() * 3.2) : .5 + rnd() ** 1.7 * 5.5; v.set(0, 1, 0).cross(ahead).normalize(); w.copy(ahead).cross(v); if (beside) p.copy(target).addScaledVector(v, Math.cos(a) * away).addScaledVector(ahead, Math.sin(a) * away * .7).addScaledVector(w, (rnd() - .5) * .9 + Math.cos(a) * away * .22); else p.addScaledVector(v, Math.cos(a) * away).addScaledVector(w, Math.sin(a) * away * .55);
        const scale = .008 + rnd() ** 7 * (beside ? .2 : .26) + rnd() * .022; line.closestPointToPoint(p, true, v); const clear = v.distanceTo(end) / Math.max(.01, end.distanceTo(target)) * size * 1.35 + .28 + scale * 1.4; if (v.distanceTo(p) < clear) continue; sight.closestPointToPoint(p, true, v); if (v.distanceTo(p) < v.distanceTo(sight.start) / sight.distance() * size * 1.1 + .2 + scale) continue; let near = 9; for (let k = 0; k <= 8; k++) near = Math.min(near, pointOn(course, .55 + k / 8 * .45, w).distanceTo(p)); if (near < .34 + scale * 1.8) continue;
        const kind = i % 3, level = sharp && scale / near > .07 ? 0 : scale / near > .018 ? 1 : 2, lot = lots[kind][level], k = fill[kind][level]; if (k >= per) continue; fill[kind][level]++; lot.setMatrixAt(k, m.compose(p, q.setFromEuler(e.set(rnd() * 6, rnd() * 6, rnd() * 6)), s.set(scale, scale * (.75 + rnd() * .4), scale * (.8 + rnd() * .4))));
      }
      lots.forEach((l, k) => l.forEach((lot, j) => { lot.count = fill[k][j]; lot.visible = lot.count > 0; lot.instanceMatrix.needsUpdate = true; }));
    },
  };
}
