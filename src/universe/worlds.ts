import * as THREE from 'three';
import type { Identity } from './identities';
import { airFragment, flowFragment, localVertex, ringFragment, shieldFragment, surfaceFragment, surfaceVertex } from './glsl';
import type { TierSettings } from './quality';

export type World = {
  group: THREE.Group;
  /** Radius that contains the whole construction, used to frame it. */
  extent: number;
  update: (time: number, delta: number, glow: number) => void;
};
export type Kit = { key: THREE.Vector3; settings: TierSettings; earth: THREE.Texture; environment: THREE.Texture; time: { value: number } };

const color = (hex: string) => new THREE.Color(hex);
const boosted = (hex: string, by: number) => new THREE.Color(hex).multiplyScalar(by);
const matrix = new THREE.Matrix4(), quaternion = new THREE.Quaternion(), position = new THREE.Vector3(), scaling = new THREE.Vector3(), euler = new THREE.Euler();
const place = (mesh: THREE.InstancedMesh, i: number, p: [number, number, number], r: [number, number, number], s: [number, number, number]) =>
  mesh.setMatrixAt(i, matrix.compose(position.set(...p), quaternion.setFromEuler(euler.set(...r)), scaling.set(...s)));

type Surface = 0 | 1 | 2 | 3 | 4 | 5;
export function createWorld(identity: Identity, seed: number, kit: Kit): World {
  const { palette: [low, mid, high, light, rim] } = identity, { settings, time } = kit;
  const group = new THREE.Group(), spinners: { object: THREE.Object3D; speed: [number, number, number] }[] = [], glows: { value: number }[] = [];
  const spin = <T extends THREE.Object3D>(object: T, x: number, y: number, z = 0) => { spinners.push({ object, speed: [x, y, z] }); return object; };
  const add = <T extends THREE.Object3D>(object: T, parent: THREE.Object3D = group) => { parent.add(object); return object; };
  let extent = 1.3;

  const surface = (kind: Surface, radius = 1, options: { low?: string; mid?: string; high?: string; light?: string; rim?: string; seed?: number } = {}) => {
    const glow = { value: 0 }; glows.push(glow);
    const material = new THREE.ShaderMaterial({
      defines: { SURFACE: kind, OCTAVES: settings.octaves }, vertexShader: surfaceVertex, fragmentShader: surfaceFragment,
      uniforms: { uTime: time, uSeed: { value: options.seed ?? seed }, uGlow: glow, uMap: { value: kit.earth }, uKey: { value: kit.key }, uLow: { value: color(options.low ?? low) }, uMid: { value: color(options.mid ?? mid) }, uHigh: { value: color(options.high ?? high) }, uLight: { value: color(options.light ?? light) }, uRim: { value: color(options.rim ?? rim) } },
    });
    return new THREE.Mesh(new THREE.SphereGeometry(radius, settings.segments, Math.round(settings.segments * .66)), material);
  };
  const air = (radius = 1, thickness = .17, strength = .9, tint = rim) => new THREE.Mesh(new THREE.SphereGeometry(radius * (1 + thickness), 48, 32), new THREE.ShaderMaterial({
    vertexShader: surfaceVertex, fragmentShader: airFragment, side: THREE.BackSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uColor: { value: color(tint) }, uKey: { value: kit.key }, uStrength: { value: strength * .72 }, uLimb: { value: Math.sqrt(1 - 1 / (1 + thickness) ** 2) } },
  }));
  const metal = (hex = '#8e99aa', roughness = .3) => new THREE.MeshStandardMaterial({ color: hex, metalness: .94, roughness, envMap: kit.environment, envMapIntensity: 1.15 });
  const lamp = (hex = light, by = 2.2) => new THREE.MeshBasicMaterial({ color: boosted(hex, by) });
  const flow = (hex = light, repeat = 3, speed = .22, base = .16) => new THREE.ShaderMaterial({ vertexShader: localVertex, fragmentShader: flowFragment, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uColor: { value: color(hex) }, uTime: time, uRepeat: { value: repeat }, uSpeed: { value: speed }, uBase: { value: base } } });
  const hoop = (radius: number, tube: number, material: THREE.Material) => new THREE.Mesh(new THREE.TorusGeometry(radius, tube, 6, 128), material);
  const bandRing = (inner: number, outer: number, a: string, b: string, opacity = .8) => new THREE.Mesh(new THREE.RingGeometry(inner, outer, 128, 1), new THREE.ShaderMaterial({ defines: { OCTAVES: Math.min(4, settings.octaves) }, vertexShader: localVertex, fragmentShader: ringFragment, side: THREE.DoubleSide, transparent: true, depthWrite: false, uniforms: { uColor: { value: color(a) }, uTint: { value: color(b) }, uInner: { value: inner }, uOuter: { value: outer }, uSeed: { value: seed }, uOpacity: { value: opacity } } }));
  const curve = (points: THREE.Vector3[], tube: number, material: THREE.Material, closed = false, segments = 64) => new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points, closed), segments, tube, 5, closed), material);
  const turn = (n: number, count: number) => n / count * Math.PI * 2;

  switch (identity.form) {
    case 'earth': {
      const globe = add(spin(new THREE.Group(), 0, .035)); globe.rotation.set(.32, 1.1, 0); globe.add(surface(4)); add(air(1, .2, 1.15));
      const cities: [number, number][] = [[37.8, -122.4], [48.9, 2.35], [40.7, -74], [51.5, -.1], [35.7, 139.7], [1.35, 103.8], [13, 77.6], [-23.5, -46.6], [-1.3, 36.8], [-33.9, 151.2], [25.2, 55.3], [19.4, -99.1]];
      const at = ([lat, lon]: [number, number], r = 1) => { const phi = lat * Math.PI / 180, l = lon * Math.PI / 180; return new THREE.Vector3(r * Math.cos(phi) * Math.cos(l), r * Math.sin(phi), -r * Math.cos(phi) * Math.sin(l)); };
      const arc = flow('#9fe6ff', 1.4, .3, .1);
      [[0, 1], [0, 2], [0, 4], [1, 3], [1, 8], [2, 7], [2, 11], [4, 5], [5, 6], [5, 9], [6, 10], [10, 1], [0, 7], [8, 6]].forEach(([a, b]) => {
        const from = at(cities[a]), to = at(cities[b]), lift = 1 + from.distanceTo(to) * .26, middle = from.clone().add(to).normalize();
        globe.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CubicBezierCurve3(from, from.clone().lerp(middle, .55).normalize().multiplyScalar(lift), to.clone().lerp(middle, .55).normalize().multiplyScalar(lift), to), 40, .0045, 4), arc));
      });
      const pins = new THREE.InstancedMesh(new THREE.SphereGeometry(.013, 8, 6), lamp('#ffe2b0', 2.6), cities.length); cities.forEach((c, i) => place(pins, i, at(c, 1.004).toArray(), [0, 0, 0], [1, 1, 1])); globe.add(pins);
      [[1.42, .5, .3], [1.6, -.75, .9]].forEach(([r, x, z], i) => {
        const orbit = add(new THREE.Group()); orbit.rotation.set(Math.PI / 2 + x, 0, z); orbit.add(hoop(r, .0022, new THREE.MeshBasicMaterial({ color: boosted(rim, .55) })));
        const craft = spin(new THREE.Group(), 0, 0, .12 - i * .2); orbit.add(craft);
        for (let k = 0; k < 3; k++) { const a = turn(k, 3); const body = new THREE.Mesh(new THREE.BoxGeometry(.035, .02, .02), metal('#c6d0de')); body.position.set(Math.cos(a) * r, Math.sin(a) * r, 0); const wing = new THREE.Mesh(new THREE.BoxGeometry(.012, .13, .003), metal('#3a4c73', .2)); wing.position.copy(body.position); craft.add(body, wing); }
      });
      extent = 1.62; break;
    }
    case 'energy': {
      add(spin(surface(5, .82), 0, .06)); add(air(.82, .16, .8));
      const station = add(new THREE.Group()); station.rotation.set(.42, 0, -.2); const ring = spin(new THREE.Group(), 0, .07); station.add(ring);
      const deck = new THREE.Mesh(new THREE.TorusGeometry(1.5, .075, 4, 160), metal('#76828f', .38)); deck.rotation.x = Math.PI / 2; deck.scale.set(1, 1, .32); ring.add(deck);
      const count = 132, towers = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), metal('#a9b6c2', .34), count), windows = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), lamp(light, 1.7), count);
      for (let i = 0; i < count; i++) { const a = turn(i, count) + (i % 3) * .008, r = 1.5 + ((i * 7) % 5 - 2) * .024, h = .04 + Math.abs(Math.sin(i * 12.9)) * .16 * (i % 11 ? 1 : 1.9), w = .022 + (i % 4) * .007; const side = i % 5 === 0 ? -1 : 1;
        place(towers, i, [Math.cos(a) * r, side * (h / 2 + .02), Math.sin(a) * r], [0, -a, 0], [w, h, w]); place(windows, i, [Math.cos(a) * r, side * (h * .72 + .02), Math.sin(a) * r], [0, -a, 0], [w * 1.06, h * .05, w * 1.06]); }
      ring.add(towers, windows);
      [[1.44, 5], [1.56, -4]].forEach(([r, repeat]) => { const line = hoop(r, .006, flow(light, Math.abs(repeat), repeat > 0 ? .3 : -.24, .3)); line.rotation.x = Math.PI / 2; line.position.y = .026; ring.add(line); });
      for (let i = 0; i < 6; i++) { const a = turn(i, 6), beam = new THREE.Mesh(new THREE.CylinderGeometry(.007, .012, .62, 6), metal()); beam.position.set(Math.cos(a) * 1.15, 0, Math.sin(a) * 1.15); beam.rotation.set(0, -a, Math.PI / 2); ring.add(beam); const feed = curve([new THREE.Vector3(Math.cos(a) * .84, 0, Math.sin(a) * .84), new THREE.Vector3(Math.cos(a) * 1.45, 0, Math.sin(a) * 1.45)], .014, flow(light, 1, .7, .12), false, 8); ring.add(feed); }
      extent = 1.68; break;
    }
    case 'myth': {
      add(spin(surface(2), 0, .03)); add(air(1, .3, 1.05)); add(air(1, .55, .28, '#ffd58a'));
      const circles = add(new THREE.Group()); circles.rotation.set(1.18, .22, 0); const gold = new THREE.MeshStandardMaterial({ color: '#d9ad62', metalness: 1, roughness: .22, envMap: kit.environment, envMapIntensity: 1.6 });
      [1.3, 1.5, 1.72].forEach((r, level) => {
        const circle = spin(new THREE.Group(), 0, 0, [.09, -.06, .04][level]); circles.add(circle); circle.add(hoop(r, .006, gold), hoop(r + .028, .0022, gold));
        const marks = new THREE.InstancedMesh(new THREE.BoxGeometry(.004, .03, .004), gold, 48); for (let i = 0; i < 48; i++) { const a = turn(i, 48); place(marks, i, [Math.cos(a) * (r + .014), Math.sin(a) * (r + .014), 0], [0, 0, a - Math.PI / 2], [1, i % 4 ? .5 : 1.3, 1]); } circle.add(marks);
        const hues = [['#ff8a5c', '#6fc4ff', '#c9a06a', '#e8f4ff'], ['#ff5a3c', '#b9a4ff', '#9ff0ff', '#7fe08f'], ['#fff1b8', '#8b6cff', '#c7d2e0', '#b7e05a']][level];
        hues.forEach((hue, i) => { const a = turn(i, 4) + level * .4, orb = new THREE.Mesh(new THREE.SphereGeometry(.034, 16, 12), lamp(hue, 1.9)); orb.position.set(Math.cos(a) * (r + .014), Math.sin(a) * (r + .014), 0); const setting = hoop(.052, .004, gold); setting.position.copy(orb.position); circle.add(orb, setting); });
      });
      const shards = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: '#4b4168', roughness: .85, metalness: .1, envMap: kit.environment, flatShading: true }), 46);
      for (let i = 0; i < 46; i++) { const a = i * 2.4, r = 1.24 + (i % 7) * .08, s = .009 + (i * 13 % 10) * .0042; place(shards, i, [Math.cos(a) * r, Math.sin(i * 3.1) * .42, Math.sin(a) * r], [i, i * 2, 0], [s, s * 1.7, s]); } add(spin(shards, 0, .025));
      extent = 1.8; break;
    }
    case 'helix': {
      const helix = add(spin(new THREE.Group(), 0, .22)); const holder = new THREE.Group(); holder.rotation.set(.12, 0, -.42); group.remove(helix); group.add(holder); holder.add(helix);
      const turns = 2.35, height = 3.1, r = .56, strand = (phase: number) => Array.from({ length: 90 }, (_, i) => { const t = i / 89, a = t * turns * Math.PI * 2 + phase, taper = .72 + .28 * Math.sin(t * Math.PI); return new THREE.Vector3(Math.cos(a) * r * taper, (t - .5) * height, Math.sin(a) * r * taper); });
      const a = strand(0), b = strand(Math.PI); [a, b].forEach((points, k) => { helix.add(curve(points, .036, metal(k ? '#8a1d30' : '#c4c9d3', .24), false, 220)); helix.add(curve(points.map(p => p.clone().multiply(new THREE.Vector3(1.11, 1, 1.11))), .005, flow(light, 4, k ? .2 : -.26, .24), false, 160)); });
      const rungs = new THREE.InstancedMesh(new THREE.CylinderGeometry(.014, .014, 1, 6), metal('#7c2636', .4), 30), beads = new THREE.InstancedMesh(new THREE.SphereGeometry(.05, 16, 12), metal('#d8dde6', .18), 60), faults = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.072, 1), lamp(light, 2.4), 5); let fault = 0;
      for (let i = 0; i < 30; i++) { const k = Math.round(i / 29 * 89), p = a[k], q = b[k], centre = p.clone().add(q).multiplyScalar(.5), direction = q.clone().sub(p), length = direction.length(); quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize()); rungs.setMatrixAt(i, matrix.compose(centre, quaternion, scaling.set(1, length, 1))); place(beads, i * 2, p.toArray(), [0, 0, 0], [1, 1, 1]); place(beads, i * 2 + 1, q.toArray(), [0, 0, 0], [1, 1, 1]); if (i % 6 === 3) place(faults, fault++, centre.toArray(), [i, 0, 0], [1, 1, 1]); }
      helix.add(rungs, beads, faults); const halo = add(hoop(1.18, .0035, new THREE.MeshBasicMaterial({ color: boosted(rim, .8) }))); halo.rotation.set(1.3, .3, 0);
      extent = 1.62; break;
    }
    case 'twist': {
      const ribbon = add(spin(new THREE.Group(), .05, .16)); ribbon.rotation.set(.95, 0, .3); const count = 108, r = 1.08;
      const plates = new THREE.InstancedMesh(new THREE.BoxGeometry(.05, .56, .016), metal('#93a4ab', .22), count), edges = new THREE.InstancedMesh(new THREE.BoxGeometry(.05, .011, .02), lamp(light, 1.9), count * 2);
      for (let i = 0; i < count; i++) { const a = turn(i, count), basis = new THREE.Matrix4(), tangent = new THREE.Vector3(-Math.sin(a), Math.cos(a), 0), radial = new THREE.Vector3(Math.cos(a), Math.sin(a), 0), up = radial.clone().multiplyScalar(Math.cos(a / 2)).add(new THREE.Vector3(0, 0, Math.sin(a / 2))), normal = new THREE.Vector3().crossVectors(tangent, up); basis.makeBasis(tangent, up, normal); quaternion.setFromRotationMatrix(basis); const at = radial.clone().multiplyScalar(r);
        plates.setMatrixAt(i, matrix.compose(at, quaternion, scaling.set(1, 1, 1))); [1, -1].forEach((side, k) => edges.setMatrixAt(i * 2 + k, matrix.compose(at.clone().addScaledVector(up, side * .285), quaternion, scaling.set(1.12, 1, 1)))); }
      ribbon.add(plates, edges);
      const heart = add(spin(new THREE.Group(), .1, -.2)); heart.add(new THREE.Mesh(new THREE.DodecahedronGeometry(.3, 0), new THREE.MeshStandardMaterial({ color: '#0c1a1c', metalness: .9, roughness: .15, envMap: kit.environment, flatShading: true })), new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.DodecahedronGeometry(.305, 0)), new THREE.LineBasicMaterial({ color: boosted(light, 1.7) })));
      extent = 1.45; break;
    }
    case 'cage': {
      const frame = (size: number, bar: number, material: THREE.Material) => { const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), material, 12); let i = 0; for (const axis of [0, 1, 2]) for (const u of [-1, 1]) for (const w of [-1, 1]) { const p: [number, number, number] = [0, 0, 0], s: [number, number, number] = [bar, bar, bar]; s[axis] = size + bar; p[(axis + 1) % 3] = u * size / 2; p[(axis + 2) % 3] = w * size / 2; place(mesh, i++, p, [0, 0, 0], s); } return mesh; };
      const outer = add(spin(new THREE.Group(), .03, .08)); outer.rotation.set(.5, .6, .1); outer.add(frame(1.62, .045, metal('#a4b2c4', .25)), frame(1.7, .006, lamp(light, 1.3)));
      const middle = add(spin(new THREE.Group(), -.09, .05, .04)); middle.add(frame(1.08, .024, metal('#6d7f95', .3))); const inner = add(spin(new THREE.Group(), .13, -.12, .03)); inner.add(frame(.7, .014, lamp(light, 1.1)));
      add(spin(surface(0, .3, { low: '#0b2a3d', mid: '#2c84a8', high: '#c7f6ff', light: '#d6fbff' }), .1, .3)); add(air(.3, .8, 1.5));
      const corners = new THREE.InstancedMesh(new THREE.BoxGeometry(.12, .12, .12), metal('#c9d4e2', .2), 8); for (let i = 0; i < 8; i++) place(corners, i, [(i & 1 ? 1 : -1) * .81, (i & 2 ? 1 : -1) * .81, (i & 4 ? 1 : -1) * .81], [0, 0, 0], [1, 1, 1]); outer.add(corners);
      extent = 1.5; break;
    }
    case 'binary': {
      const pair = add(spin(new THREE.Group(), 0, .09)); pair.rotation.set(.35, 0, .12); const first = spin(surface(0, .62), 0, .08), second = spin(surface(1, .42, { low: '#141b2b', mid: '#4d6486', high: '#cbd9ec', light: '#dfeaff', rim: '#9fc3f2' }), 0, -.1); first.position.x = -.82; second.position.x = .98;
      const airA = air(.62, .18, .85), airB = air(.42, .2, .8, '#9fc3f2'); airA.position.copy(first.position); airB.position.copy(second.position); pair.add(first, second, airA, airB);
      for (let i = 0; i < 9; i++) { const o = turn(i, 9), w = .1 + (i % 3) * .05; pair.add(curve([new THREE.Vector3(-.24, Math.sin(o) * .3, Math.cos(o) * .3), new THREE.Vector3(.12, Math.sin(o + .8) * w, Math.cos(o + .8) * w), new THREE.Vector3(.36, Math.sin(o + 1.5) * w, Math.cos(o + 1.5) * w), new THREE.Vector3(.62, Math.sin(o + 2.2) * .2, Math.cos(o + 2.2) * .2)], .006, flow(i % 2 ? light : '#bcd6ff', 1.6, i % 2 ? .35 : -.3, .2), false, 40)); }
      const orbit = add(hoop(1.5, .003, new THREE.MeshBasicMaterial({ color: boosted(rim, .5) }))); orbit.rotation.set(Math.PI / 2 + .35, 0, 0); extent = 1.55; break;
    }
    case 'shield': {
      add(spin(surface(0, .8), 0, .05)); add(air(.8, .14, .7)); const glow = { value: 0 }; glows.push(glow);
      add(spin(new THREE.Mesh(new THREE.SphereGeometry(1.12, 64, 48), new THREE.ShaderMaterial({ defines: { OCTAVES: 3 }, vertexShader: surfaceVertex, fragmentShader: shieldFragment, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uColor: { value: color(light) }, uTime: time, uGlow: glow } })), 0, -.03));
      const gate = add(new THREE.Group()); gate.rotation.set(Math.PI / 2 - .28, .16, 0); gate.add(hoop(1.3, .028, metal('#9aa58f', .28)), hoop(1.3, .034, flow(light, 6, .14, .05)));
      const locks = spin(new THREE.InstancedMesh(new THREE.BoxGeometry(.1, .17, .09), metal('#c3cbbd', .3), 9), 0, 0, .05); for (let i = 0; i < 9; i++) { const a = turn(i, 9); place(locks, i, [Math.cos(a) * 1.3, Math.sin(a) * 1.3, 0], [0, 0, a], [1, 1, 1]); } gate.add(locks);
      extent = 1.42; break;
    }
    case 'link': {
      const knot = add(spin(new THREE.Group(), .04, .13)); knot.rotation.set(.3, .4, .5);
      [['#d7d3e4', -.36, 0], ['#8f7fb2', .36, Math.PI / 2]].forEach(([hex, x, r], i) => { const loop = new THREE.Group(); loop.position.x = x as number; loop.rotation.x = r as number; loop.add(new THREE.Mesh(new THREE.TorusGeometry(.72, .115, 24, 120), metal(hex as string, .14)), hoop(.72, .119, flow(light, 2, i ? .16 : -.16, 0)), hoop(.86, .004, lamp(light, 1.2))); knot.add(loop); });
      const sparks = new THREE.InstancedMesh(new THREE.SphereGeometry(.014, 8, 6), lamp(light, 2.2), 26); for (let i = 0; i < 26; i++) { const a = i * 2.4; place(sparks, i, [Math.cos(a) * (1.1 + (i % 5) * .06), Math.sin(i * 4.3) * .5, Math.sin(a) * 1.15], [0, 0, 0], [1, 1, 1]); } add(spin(sparks, 0, .06)); extent = 1.4; break;
    }
    case 'orbits': {
      const tilt = add(new THREE.Group()); tilt.rotation.set(.38, 0, .3); tilt.add(spin(surface(1, .86), 0, .07), air(.86, .15, .8)); const rings = bandRing(1.12, 1.95, '#6f8fb8', '#e2eefc', .85); rings.rotation.x = Math.PI / 2; tilt.add(rings);
      [[1.24, .7], [1.36, -.5], [1.5, 1.15]].forEach(([r, x], i) => { const path = add(new THREE.Group()); path.rotation.set(x + Math.PI / 2, i * .7, 0); path.add(hoop(r, .0035, flow(light, 2, .1 + i * .04, .22))); const guide = spin(new THREE.Group(), 0, 0, .25 - i * .06); const moon = surface(0, .045 + i * .012, { low: '#1c2636', mid: '#5b6f8c', high: '#c4d4ea' }); moon.position.x = r; guide.add(moon); path.add(guide); });
      extent = 1.85; break;
    }
    case 'pages': {
      const book = add(spin(new THREE.Group(), 0, .1)); book.rotation.set(.28, 0, .18); const layers = 34, paper = new THREE.MeshStandardMaterial({ color: '#e9dcbc', roughness: .82, metalness: 0, envMap: kit.environment, envMapIntensity: .55 }), sheets = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 1, 72), paper, layers);
      for (let i = 0; i < layers; i++) { const y = (i + .5) / layers * 2 - 1, r = Math.sqrt(1 - y * y) * (1 + Math.sin(i * 5.1) * .022); place(sheets, i, [Math.sin(i * 2.7) * .014, y, Math.cos(i * 1.9) * .014], [Math.sin(i * 7) * .012, i, 0], [r, 2 / layers * .62, r]); } book.add(sheets);
      const spine = new THREE.Mesh(new THREE.SphereGeometry(.93, 48, 32), new THREE.MeshBasicMaterial({ color: boosted('#c98a34', .85) })); book.add(spine); const line = hoop(1.035, .007, lamp(light, 1.5)); line.rotation.x = Math.PI / 2; book.add(line);
      const leaves = new THREE.InstancedMesh(new THREE.PlaneGeometry(.13, .18), new THREE.MeshStandardMaterial({ color: '#f3e8cc', roughness: .8, side: THREE.DoubleSide, envMap: kit.environment, envMapIntensity: .8 }), 38); for (let i = 0; i < 38; i++) { const a = i * 2.4, r = 1.22 + (i % 6) * .065; place(leaves, i, [Math.cos(a) * r, Math.sin(i * 2.2) * .3, Math.sin(a) * r], [i * .7, -a, i * 1.3], [1, 1, 1]); } add(spin(leaves, 0, -.05)); add(air(1.02, .16, .45)); extent = 1.55; break;
    }
    case 'terroir': {
      const land = add(new THREE.Group()); land.rotation.z = .24; land.add(spin(surface(3), 0, .03)); add(air(1, .2, 1.05)); const moon = add(spin(new THREE.Group(), 0, .05)); moon.rotation.x = .3; const body = surface(0, .13, { low: '#33251a', mid: '#8a6a4a', high: '#e2c49c', light: '#000000' }); body.position.set(1.6, .25, 0); moon.add(body);
      const ring = add(hoop(1.45, .0028, new THREE.MeshBasicMaterial({ color: boosted('#d9a65c', .7) }))); ring.rotation.set(Math.PI / 2 - .25, .1, 0); extent = 1.6; break;
    }
    default: {
      const kind = (Math.floor(seed * 7) % 3) as 0 | 1 | 2; add(spin(surface(kind), 0, .05)); add(air(1, .18, .85)); if (Math.floor(seed * 13) % 2) { const ring = add(bandRing(1.35, 1.95, mid, high, .7)); ring.rotation.set(1.25, .25, 0); extent = 1.85; }
    }
  }
  return { group, extent, update: (_, delta, glow) => { spinners.forEach(({ object, speed }) => { object.rotation.x += speed[0] * delta; object.rotation.y += speed[1] * delta; object.rotation.z += speed[2] * delta; }); glows.forEach(g => { g.value = glow; }); } };
}

export function disposeTree(root: THREE.Object3D) {
  root.traverse(object => {
    const mesh = object as THREE.Mesh; mesh.geometry?.dispose();
    (Array.isArray(mesh.material) ? mesh.material : mesh.material ? [mesh.material] : []).forEach(material => material.dispose());
    if (object instanceof THREE.InstancedMesh) object.dispose();
  });
}
