import * as THREE from 'three';
import { airFragment, bodyFragment, bodyVertex, flowFragment, localVertex, ringFragment, ringVertex } from './glsl';
import type { Identity } from './identities';
import type { TierSettings } from './quality';

/** One sun for the whole scene, far away. Every planet, hull and ring is lit from here. */
export const SUN = new THREE.Vector3(-.62, .3, .72).normalize();
const color = (hex: string) => new THREE.Color(hex), boosted = (hex: string, by: number) => color(hex).multiplyScalar(by);
/** Three cube maps: colour, surface normal, then gloss and emitted light. */
export type Maps = { textures: [THREE.CubeTexture, THREE.CubeTexture, THREE.CubeTexture]; dispose: () => void };

export type Planet = { group: THREE.Group; /** Radius that holds rings and companions, in planet radii. */ extent: number; setMaps: (maps: Maps) => void; setWeather: (weather: THREE.CubeTexture) => void; update: (time: number, delta: number, shown: number) => void };
type Kit = { settings: TierSettings; weather: THREE.CubeTexture; environment: THREE.Texture; time: { value: number } };

export function createPlanet(identity: Identity, seed: number, maps: Maps, kit: Kit): Planet {
  const { settings, time } = kit, group = new THREE.Group(), body = new THREE.Group(), shown = { value: 1 }, key = { value: SUN }, spin: [THREE.Object3D, number, number][] = [], turning: [THREE.Mesh, THREE.Matrix3][] = [];
  group.add(body); body.rotation.set(0, 0, identity.tilt); let extent = 1.12; const surfaces: THREE.ShaderMaterial[] = [], ringNormal = new THREE.Vector3(0, 1, 0);
  const sphere = new THREE.SphereGeometry(1, settings.segments, Math.round(settings.segments * .7));
  const surface = (cloud = 1, haze = identity.haze) => {
    const turn = new THREE.Matrix3(), mask = new THREE.Vector3(...identity.clouds);
    const material = new THREE.ShaderMaterial({ defines: settings.detail ? { DETAIL: 1 } : {}, vertexShader: bodyVertex, fragmentShader: bodyFragment, uniforms: { uColor: { value: maps.textures[0] }, uNormal: { value: maps.textures[1] }, uExtra: { value: maps.textures[2] }, uWeather: { value: kit.weather }, uCloudMask: { value: mask }, uClouds: { value: cloud }, uCloudTurn: { value: seed + (identity.kind === 'earth' ? 2.1 : 0) }, uHaze: { value: haze }, uNight: { value: identity.night }, uAlways: { value: identity.always }, uDetail: { value: identity.kind === 'gas' ? .12 : identity.kind === 'earth' ? .55 : .9 }, uTime: time, uShown: shown, uCloudTint: { value: color(identity.cloudTint) }, uAir: { value: color(identity.air) }, uLight: { value: color(identity.light) }, uKey: key, uTurn: { value: turn }, uRing: { value: new THREE.Vector4() }, uRingNormal: { value: ringNormal } } });
    const mesh = new THREE.Mesh(sphere, material); surfaces.push(material); turning.push([mesh, turn]); return mesh;
  };
  const air = (thick = .16, strength = identity.airStrength) => new THREE.Mesh(new THREE.SphereGeometry(1 + thick, 64, 44), new THREE.ShaderMaterial({ vertexShader: bodyVertex, fragmentShader: airFragment, side: THREE.BackSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uAir: { value: color(identity.air) }, uKey: key, uThick: { value: thick }, uStrength: { value: strength }, uShown: shown, uTime: time, uAurora: { value: identity.aurora ?? 0 }, uAxis: { value: new THREE.Vector3(0, 1, 0).applyEuler(body.rotation) } } }));
  const globe = surface(); globe.rotation.y = identity.turn; body.add(globe); spin.push([globe, .012, 0]); if (identity.airStrength > .1) group.add(air());
  const metal = (hex = '#aeb6c0', roughness = .36) => new THREE.MeshStandardMaterial({ color: hex, metalness: .9, roughness, envMap: kit.environment, envMapIntensity: .55 }), lamp = (hex: string, by = 2.4) => new THREE.MeshBasicMaterial({ color: boosted(hex, by) });
  const flow = (hex: string, repeat = 2, speed = .2, base = .12) => new THREE.ShaderMaterial({ vertexShader: localVertex, fragmentShader: flowFragment, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uColor: { value: color(hex) }, uTime: time, uRepeat: { value: repeat }, uSpeed: { value: speed }, uBase: { value: base } } });
  const matrix = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), at = new THREE.Vector3(), s = new THREE.Vector3();
  const put = (mesh: THREE.InstancedMesh, i: number, p: [number, number, number], r: [number, number, number], k: [number, number, number]) => mesh.setMatrixAt(i, matrix.compose(at.set(...p), q.setFromEuler(e.set(...r)), s.set(...k)));
  const rand = (n: number) => { const x = Math.sin(n * 127.1 + seed * 3.3) * 43758.5453; return x - Math.floor(x); };
  const ring = (inner: number, outer: number, a: string, b: string, opacity: number, grain = 0) => new THREE.Mesh(new THREE.RingGeometry(inner, outer, 160, 1), new THREE.ShaderMaterial({ vertexShader: ringVertex, fragmentShader: ringFragment, side: THREE.DoubleSide, transparent: true, depthWrite: false, uniforms: { uA: { value: color(a) }, uB: { value: color(b) }, uKey: key, uInner: { value: inner }, uOuter: { value: outer }, uSeed: { value: seed }, uOpacity: { value: opacity }, uShown: shown, uGrain: { value: grain } } }));
  if (identity.ring) {
    const { inner, outer, a, b, opacity, tilt, grain } = identity.ring, plane = new THREE.Group(); plane.rotation.set(tilt[0], 0, tilt[1]); const disc = ring(inner, outer, a, b, opacity, grain); disc.rotation.x = -Math.PI / 2; plane.add(disc); group.add(plane);
    ringNormal.set(0, 1, 0).applyEuler(plane.rotation); if (ringNormal.dot(SUN) < 0) ringNormal.negate(); surfaces.forEach(m => m.uniforms.uRing.value.set(inner, outer, opacity * .8, 0)); extent = Math.max(extent, outer * .8);
  }
  /** A small body that shares its parent's painted ground, so companions belong to the same system. */
  const moon = (radius: number, distance: number, phase: number, speed: number, tilt = 0, haze = .05) => { const orbit = new THREE.Group(), m = surface(0, haze); m.scale.setScalar(radius); m.position.set(Math.cos(phase) * distance, 0, Math.sin(phase) * distance); m.rotation.set(phase, phase * 2, 0); orbit.rotation.set(tilt, 0, tilt * .6); const arm = new THREE.Group(); arm.add(m); orbit.add(arm); group.add(orbit); spin.push([arm, speed, 0]); return m; };

  switch (identity.companion) {
    case 'cities': {
      const place = ([lat, lon]: number[], r = 1) => { const phi = lat * Math.PI / 180, l = lon * Math.PI / 180; return new THREE.Vector3(r * Math.cos(phi) * Math.cos(l), r * Math.sin(phi), -r * Math.cos(phi) * Math.sin(l)); };
      const cities = [[37.8, -122.4], [48.9, 2.35], [40.7, -74], [51.5, -.1], [35.7, 139.7], [1.35, 103.8], [13, 77.6], [-23.5, -46.6], [-1.3, 36.8], [-33.9, 151.2], [25.2, 55.3], [19.4, -99.1]], line = flow('#9fdcff', 1.2, .22, .16);
      [[0, 1], [0, 2], [0, 4], [1, 3], [1, 8], [2, 7], [2, 11], [4, 5], [5, 6], [5, 9], [6, 10], [10, 1], [0, 7], [8, 6]].forEach(([i, j]) => { const from = place(cities[i]), to = place(cities[j]), lift = 1 + from.distanceTo(to) * .09, middle = from.clone().add(to).normalize(); globe.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CubicBezierCurve3(from, from.clone().lerp(middle, .55).normalize().multiplyScalar(lift), to.clone().lerp(middle, .55).normalize().multiplyScalar(lift), to), 48, .0014, 4), line)); });
      const relay = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), metal(), 9), orbit = new THREE.Group(); for (let i = 0; i < 3; i++) { const a = i * 2.09; put(relay, i * 3, [Math.cos(a) * 1.3, 0, Math.sin(a) * 1.3], [0, -a, 0], [.02, .012, .012]); put(relay, i * 3 + 1, [Math.cos(a) * 1.3, 0, Math.sin(a) * 1.3], [0, -a, 0], [.004, .006, .075]); put(relay, i * 3 + 2, [Math.cos(a) * 1.3, .012, Math.sin(a) * 1.3], [0, -a, 0], [.006, .02, .006]); } orbit.rotation.set(.5, 0, .3); const arm = new THREE.Group(); arm.add(relay); orbit.add(arm); group.add(orbit); spin.push([arm, .05, 0]); extent = 1.2; break;
    }
    case 'collector': {
      // A slender energy collector: real structure, seen edge-on it is only a line.
      const deck = new THREE.Group(), arm = new THREE.Group(); deck.rotation.set(.34, 0, -.26); const count = 168, segments = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), metal('#8f9aa3', .4), count), panels = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), metal('#1d3a46', .16), count);
      for (let i = 0; i < count; i++) { const a = i / count * Math.PI * 2, r = 1.46; put(segments, i, [Math.cos(a) * r, 0, Math.sin(a) * r], [0, -a, 0], [.012 + (i % 14 === 0 ? .03 : 0), .012 + (i % 14 === 0 ? .03 : 0), .05]); put(panels, i, [Math.cos(a) * (r + .05), 0, Math.sin(a) * (r + .05)], [0, -a, 0], [i % 14 === 0 ? .001 : .062, .0025, .044]); }
      const line = new THREE.Mesh(new THREE.TorusGeometry(1.449, .0024, 5, 200), flow(identity.light, 6, .16, .3)); line.rotation.x = Math.PI / 2; arm.add(segments, panels, line); deck.add(arm); group.add(deck); spin.push([arm, .02, 0]); extent = 1.42; break;
    }
    case 'fragments': {
      const belt = new THREE.Group(), arm = new THREE.Group(), count = 150, rocks = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshStandardMaterial({ color: '#8a7a9a', roughness: .85, metalness: .1, envMap: kit.environment, envMapIntensity: .25, flatShading: true }), count), motes = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), lamp(identity.light, 2.6), 9);
      for (let i = 0; i < count; i++) { const a = rand(i) * 6.283, r = 1.5 + (rand(i + 200) + rand(i + 400) - 1) * .16, k = .004 + rand(i + 600) ** 5 * .03; put(rocks, i, [Math.cos(a) * r, (rand(i + 800) - .5) * .05, Math.sin(a) * r], [a * 3, a, 0], [k, k * .7, k * .85]); } for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; put(motes, i, [Math.cos(a) * 1.5, 0, Math.sin(a) * 1.5], [0, 0, 0], [.008, .008, .008]); }
      const veil = ring(1.4, 1.62, '#6d5f94', '#e9d5a4', .4, 1); veil.rotation.x = -Math.PI / 2; arm.add(rocks, motes); belt.add(arm, veil); belt.rotation.set(.3, 0, .34); group.add(belt); spin.push([arm, .018, 0]); extent = 1.36; break;
    }
    case 'chase': moon(.09, 1.55, .5, .11, .24); moon(.062, 1.68, 2.1, .13, .24); extent = 1.4; break;
    case 'twin': { const m = surface(1, .4); m.scale.setScalar(.42); m.position.set(1.72, .16, .1); const arm = new THREE.Group(); arm.add(m); arm.rotation.z = .16; group.add(arm); const line = flow('#ffd2a6', 1.5, .16, .12); for (const lift of [.2, .32, .46]) { const from = new THREE.Vector3(1.02, 0, 0), to = new THREE.Vector3(1.32, .14, .08); arm.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(from.clone().setY(lift * 1.1).setX(Math.sqrt(1 - (lift * 1.1) ** 2)), new THREE.Vector3(1.2, lift * 1.5, .04), to.clone().setY(.16 + lift * .55).setX(1.4)), 40, .0024, 4), line)); } spin.push([arm, .035, 0]); extent = 1.55; break; }
    case 'pair': { [[.62, .3], [.44, .5]].forEach(([x, z], i) => { const plane = new THREE.Group(), disc = ring(1.42 + i * .14, 1.52 + i * .14, i ? '#8d7ba8' : '#cbb7cf', '#fff4ea', .85); disc.rotation.x = -Math.PI / 2; plane.rotation.set(x, 0, z); plane.add(disc); group.add(plane); }); extent = 1.44; break; }
    case 'archive': {
      // Loose pages, filed along three slow arcs.
      const count = 132, pages = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshStandardMaterial({ color: '#efe6d2', roughness: .8, metalness: 0, side: THREE.DoubleSide, envMap: kit.environment, envMapIntensity: .5 }), count), arm = new THREE.Group(), tilted = new THREE.Group();
      for (let i = 0; i < count; i++) { const row = i % 3, a = (i / count + (rand(i) - .5) * .012) * 6.283, r = 1.33 + row * .055, k = .016 + rand(i + 70) * .012; put(pages, i, [Math.cos(a) * r, (rand(i + 9) - .5) * .05 + (row - 1) * .03, Math.sin(a) * r], [rand(i + 3) * .7 - .35, -a + (rand(i + 5) - .5) * .8, rand(i + 6) * .4 - .2], [k, k * 1.4, 1]); }
      arm.add(pages); tilted.add(arm); tilted.rotation.set(.24, 0, -.3); group.add(tilted); spin.push([arm, .016, 0]); extent = 1.36; break;
    }
    case 'armour': {
      // Plates waiting on a titanium rail, some already lifted off it: the suit being put together.
      const deck = new THREE.Group(), arm = new THREE.Group(), count = 40, shells = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), metal('#ffffff', .3), count), ribs = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), metal('#8d9299', .38), count), tints = ['#a3161a', '#a3161a', '#d29a35', '#a3161a', '#a9adb4'].map(color);
      for (let i = 0; i < count; i++) { const a = i / count * Math.PI * 2, free = i % 8 === 5 ? .09 : 0, r = 1.43 + free; put(shells, i, [Math.cos(a) * r, free * .3, Math.sin(a) * r], [free * 2, -a, free * 3], [.014, .07 + (i % 5 === 2 ? .035 : 0), .19]); shells.setColorAt(i, tints[i % 5]); put(ribs, i, [Math.cos(a + .078) * 1.4, 0, Math.sin(a + .078) * 1.4], [0, -a - .078, 0], [.04, .03, .012]); }
      const rail = new THREE.Mesh(new THREE.TorusGeometry(1.395, .008, 8, 200), metal('#9aa0a8', .3)), line = new THREE.Mesh(new THREE.TorusGeometry(1.38, .0028, 5, 200), flow(identity.light, 5, .14, .3)); rail.rotation.x = line.rotation.x = Math.PI / 2; arm.add(shells, ribs, rail, line); deck.add(arm); deck.rotation.set(.36, 0, -.3); group.add(deck); spin.push([arm, .022, 0]); extent = 1.42; break;
    }
    case 'moons': moon(.05, 1.62, .4, .05, .3); moon(.032, 1.95, 2.4, .035, .3); moon(.024, 1.48, 4.2, .08, .3); extent = Math.max(extent, 1.34); break;
    case 'buoys': { const orbit = new THREE.Group(), arm = new THREE.Group(), hulls = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1, 0), metal('#cfd6dc', .3), 8), lamps = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), lamp(identity.light, 3), 8); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283, y = i % 2 ? .24 : -.24; put(hulls, i, [Math.cos(a) * 1.32, y, Math.sin(a) * 1.32], [0, -a, 0], [.012, .034, .012]); put(lamps, i, [Math.cos(a) * 1.32, y + .038, Math.sin(a) * 1.32], [0, 0, 0], [.0045, .0045, .0045]); } arm.add(hulls, lamps); orbit.add(arm); orbit.rotation.x = .2; group.add(orbit); spin.push([arm, .03, 0]); extent = 1.24; break; }
    case 'halo': { const veil = new THREE.Mesh(new THREE.SphereGeometry(1.2, 72, 48), new THREE.ShaderMaterial({ vertexShader: bodyVertex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uColor: { value: color('#c6e8c4') }, uTime: time, uShown: shown, uKey: key }, fragmentShader: `precision highp float; varying vec3 vObject, vWorld, vNormalW, vCentre; varying float vRadius; uniform vec3 uColor, uKey; uniform float uTime, uShown; void main(){ vec3 p = normalize(vObject), v = normalize(cameraPosition - vWorld), n = normalize(vNormalW); float rim = pow(clamp(1. - abs(dot(n, v)), 0., 1.), 3.4); float lon = atan(p.z, p.x), field = pow(.5001 + .5 * sin(lon * 16. + sin(p.y * 5. + uTime * .1) * .5), 18.) * (1. - p.y * p.y); float pole = smoothstep(.62, .95, abs(p.y)) * (.5 + .5 * sin(lon * 9. + uTime * .4 + p.y * 14.)); float sun = .35 + .65 * smoothstep(-.4, .7, dot(n, uKey)); gl_FragColor = vec4(uColor * (rim * .1 * sun + field * rim * .32 + pole * rim * .42) * uShown, 1.); #include <tonemapping_fragment>
#include <colorspace_fragment>
}`.replace('1.); #include', '1.);\n#include') })); group.add(veil); extent = 1.24; break; }
  }
  const m4 = new THREE.Matrix4(); let clock = 0;
  return { group, extent, setMaps: next => surfaces.forEach(m => { m.uniforms.uColor.value = next.textures[0]; m.uniforms.uNormal.value = next.textures[1]; m.uniforms.uExtra.value = next.textures[2]; }), setWeather: next => surfaces.forEach(m => { m.uniforms.uWeather.value = next; }),
    update: (_time, delta, visible) => { shown.value = visible; clock += delta; spin.forEach(([o, y, x]) => { o.rotation.y += y * delta; o.rotation.x += x * delta; }); surfaces[0].uniforms.uCloudTurn.value = seed + clock * .006; group.updateMatrixWorld(); turning.forEach(([mesh, turn]) => { turn.setFromMatrix4(m4.extractRotation(mesh.matrixWorld)); }); } };
}

export function disposeTree(root: THREE.Object3D) { root.traverse(o => { const mesh = o as THREE.Mesh; mesh.geometry?.dispose(); const m = mesh.material; if (Array.isArray(m)) m.forEach(x => x.dispose()); else m?.dispose(); if (o instanceof THREE.InstancedMesh) o.dispose(); }); }
