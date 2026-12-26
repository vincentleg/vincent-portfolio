import * as THREE from 'three';
import { localVertex, plumeFragment } from './glsl';

// The Odyssey, seen from outside. Original design: a long ceramic hull split by a dark glass band, carried by an open drive ring.
// One unit is the length of the ship. The bow points to -Z.
type Section = { w: number; h: number; y?: number; n?: number; x?: number };
const clamp = THREE.MathUtils.clamp, smooth = THREE.MathUtils.smoothstep;

/** Skins a series of super-ellipses, the way a real hull is drawn. */
function loft(from: number, to: number, steps: number, around: number, shape: (t: number, z: number) => Section) {
  const position: number[] = [], uv: number[] = [], index: number[] = [];
  for (let i = 0; i <= steps; i++) { const t = i / steps, z = from + (to - from) * t, s = shape(t, z), n = s.n ?? 2; for (let j = 0; j <= around; j++) { const a = j / around * Math.PI * 2, c = Math.cos(a), k = Math.sin(a); position.push((s.x ?? 0) + Math.sign(c) * Math.abs(c) ** (2 / n) * s.w, (s.y ?? 0) + Math.sign(k) * Math.abs(k) ** (2 / n) * s.h, z); uv.push(j / around, t); } }
  for (let i = 0; i < steps; i++) for (let j = 0; j < around; j++) { const a = i * (around + 1) + j, b = a + around + 1; index.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(index); g.computeVertexNormals();
  // Close the shading seam where the skin meets itself.
  const normal = g.getAttribute('normal'); for (let i = 0; i <= steps; i++) { const a = i * (around + 1), b = a + around, v = new THREE.Vector3(normal.getX(a) + normal.getX(b), normal.getY(a) + normal.getY(b), normal.getZ(a) + normal.getZ(b)).normalize(); normal.setXYZ(a, v.x, v.y, v.z); normal.setXYZ(b, v.x, v.y, v.z); } return g;
}
const random = (seed: number) => () => { seed = seed * 16807 % 2147483647; return seed / 2147483647; };
/** Plating, seams and lit cabins: the details that give the hull its real size. */
function plating(size: number) {
  const make = (w: number, h: number, fill: string) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d')!; x.fillStyle = fill; x.fillRect(0, 0, w, h); return [c, x] as const; };
  const w = size, h = size * 2, rnd = random(77), [tone, t] = make(w, h, '#e9ebec'), [bump, b] = make(w, h, '#808080'), [glow, g] = make(w, h, '#000'), rows = 72;
  for (let r = 0; r < rows; r++) { const y = r / rows * h, dy = h / rows; let x = 0; while (x < w) { const dx = w * (.02 + rnd() * .06), shade = 226 + rnd() * 16; t.fillStyle = `rgb(${shade},${shade + 1},${shade + 3})`; t.fillRect(x, y, dx, dy); b.fillStyle = `rgb(${124 + rnd() * 12 | 0},0,0)`; b.fillStyle = `hsl(0 0% ${48 + rnd() * 5}%)`; b.fillRect(x, y, dx, dy); b.strokeStyle = '#3a3a3a'; b.lineWidth = Math.max(1, size / 700); b.strokeRect(x, y, dx, dy); t.strokeStyle = 'rgba(80,88,100,.26)'; t.lineWidth = Math.max(.7, size / 1100); t.strokeRect(x, y, dx, dy); if (rnd() < .035) { t.fillStyle = 'rgba(62,70,82,.6)'; t.fillRect(x + dx * .2, y + dy * .3, dx * .5, dy * .3); } x += dx; } }
  // Cabins: rows of small windows along both flanks (u = 0 and .5 are the sides of the hull).
  [0, .5].forEach(side => [-.034, -.012, .02].forEach((off, k) => { const x = ((side + off + 1) % 1) * w; for (let y = h * .2; y < h * .8; y += size / 170) if (rnd() < .66) { g.fillStyle = rnd() < .8 ? `rgba(255,222,176,${.45 + rnd() * .55})` : 'rgba(190,225,255,.9)'; g.fillRect(x, y, size / (k === 1 ? 210 : 300), size / 330); } }));
  return [tone, bump, glow].map((c, i) => { const m = new THREE.CanvasTexture(c); m.wrapS = THREE.RepeatWrapping; m.anisotropy = 8; if (i !== 1) m.colorSpace = THREE.SRGBColorSpace; return m; });
}

export function createShip(environment: THREE.Texture, detail: number, time: { value: number }) {
  const group = new THREE.Group(), around = Math.round(72 * detail), steps = Math.round(150 * detail), maps = plating(detail > .9 ? 1024 : 512), power = { value: 0 };
  const ceramic = new THREE.MeshPhysicalMaterial({ map: maps[0], bumpMap: maps[1], bumpScale: .2, emissiveMap: maps[2], emissive: '#ffffff', emissiveIntensity: 1.5, roughness: .42, metalness: .08, clearcoat: .5, clearcoatRoughness: .3, envMap: environment, envMapIntensity: .55 });
  const titanium = new THREE.MeshStandardMaterial({ color: '#8b929b', metalness: .95, roughness: .34, envMap: environment, envMapIntensity: .8 }), graphite = new THREE.MeshStandardMaterial({ color: '#1a1e25', metalness: .6, roughness: .5, envMap: environment, envMapIntensity: .7 }), glass = new THREE.MeshPhysicalMaterial({ color: '#05080d', metalness: .2, roughness: .06, clearcoat: 1, clearcoatRoughness: .03, envMap: environment, envMapIntensity: .8, emissive: '#ffb977', emissiveIntensity: .012 }), light = new THREE.MeshBasicMaterial({ color: new THREE.Color('#cfeaff').multiplyScalar(2.6) }), gold = new THREE.MeshStandardMaterial({ color: '#b08d57', metalness: 1, roughness: .28, envMap: environment, envMapIntensity: .9 });
  const add = (g: THREE.BufferGeometry, m: THREE.Material, parent: THREE.Object3D = group) => { const mesh = new THREE.Mesh(g, m); parent.add(mesh); return mesh; };
  // Hull: a fine bow, full shoulders, a waist before the drive section.
  const width = (t: number) => .078 * Math.pow(smooth(t, -.02, .5), .8) * (1 - .5 * smooth(t, .55, 1)) + .0006, high = (t: number) => .042 * Math.pow(smooth(t, -.02, .42), .85) * (1 - .34 * smooth(t, .6, 1)) + .0005;
  add(loft(-.5, .42, steps, around, t => ({ w: width(t), h: high(t), y: .012 * smooth(t, .1, .6), n: 2.35 })), ceramic);
  // Keel and dorsal spine in bare metal, the observation deck in glass between them.
  add(loft(-.43, .4, steps, 40, t => ({ w: width(t * .9 + .07) * .56, h: .018 * Math.sin(Math.PI * Math.min(1, t * 1.05)) ** .6 + .0004, y: -high(t * .9 + .07) + .008 * smooth(t, .1, .6) + .002, n: 2.6 })), graphite);
  add(loft(-.33, .13, steps, 48, t => ({ w: width(t * .5 + .185) * (.5 + .1 * Math.sin(t * Math.PI)), h: .02 * Math.sin(Math.PI * clamp(t, .0001, .9999)) ** .55 + .0003, y: high(t * .5 + .185) + .001 + .008 * smooth(t, .1, .6), n: 2.2 })), glass);
  for (let i = 0; i < 9; i++) { const t = .12 + i * .095, r = width(t * .5 + .185) * (.5 + .1 * Math.sin(t * Math.PI)); const rib = add(new THREE.TorusGeometry(1, .02, 5, 28, Math.PI), titanium); rib.scale.set(r * 1.015, .0205 * Math.sin(Math.PI * t) ** .55, .06); rib.position.set(0, high(t * .5 + .185) + .001 + .008 * smooth(t, .1, .6), -.33 + .46 * t); }
  // A continuous line of light along each flank.
  for (const side of [-1, 1]) { const points = Array.from({ length: 40 }, (_, i) => { const t = .16 + i / 39 * .7; return new THREE.Vector3(side * width(t) * 1.003, .012 * smooth(t, .1, .6) - .002, -.5 + .92 * t); }); add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 80, .00085, 5), light); }
  // Drive ring: an aerofoil closed on itself, open at the centre.
  const ringRadius = .155, foil = new THREE.Shape(); foil.moveTo(-.052, 0); foil.bezierCurveTo(-.05, .012, -.01, .0125, .05, .0018); foil.lineTo(.05, -.0018); foil.bezierCurveTo(-.01, -.0085, -.05, -.009, -.052, 0);
  const profile = foil.getPoints(14).map(p => new THREE.Vector2(ringRadius + p.y, p.x)), ring = new THREE.Group(); ring.position.set(0, .006, .3); ring.scale.set(1.28, .84, 1); group.add(ring);
  const band = add(new THREE.LatheGeometry(profile, Math.round(140 * detail)), new THREE.MeshPhysicalMaterial({ color: '#dfe2e4', roughness: .38, metalness: .15, clearcoat: .5, side: THREE.DoubleSide, envMap: environment, envMapIntensity: .6 }), ring); band.rotation.x = Math.PI / 2;
  const seam = add(new THREE.TorusGeometry(ringRadius - .0045, .0011, 6, 160), light, ring); seam.position.z = -.02; const trim = add(new THREE.TorusGeometry(ringRadius + .0098, .0008, 6, 160), gold, ring); trim.position.z = -.022;
  const drive = new THREE.MeshBasicMaterial({ color: '#8fd0ff', side: THREE.DoubleSide }); const slit = add(new THREE.TorusGeometry(ringRadius, .0016, 6, 180), drive, ring); slit.position.z = .0505;
  // Three swept pylons carry the ring.
  for (const a of [.32, Math.PI - .32, -Math.PI / 2]) { const pylon = add(loft(0, 1, 12, 20, t => ({ w: .0042 + .003 * (1 - t), h: .05 - .016 * t, y: .03 * t, n: 2.3 })), titanium); const from = new THREE.Vector3(Math.cos(a) * .03, Math.sin(a) * .02 + .008, .22), to = new THREE.Vector3(Math.cos(a) * ringRadius * 1.27, .006 + Math.sin(a) * ringRadius * .83, .29); pylon.position.copy(from); const axis = to.clone().sub(from); pylon.scale.z = axis.length(); const z = axis.normalize(), y = new THREE.Vector3(0, 0, 1).addScaledVector(z, -z.z).normalize(), x = new THREE.Vector3().crossVectors(y, z); pylon.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)); }
  // Radiator blades: long, thin, swept back.
  for (const side of [-1, 1]) { const blade = new THREE.Shape(); blade.moveTo(0, 0); blade.lineTo(.17, .115); blade.lineTo(.178, .19); blade.lineTo(0, .13); const mesh = add(new THREE.ExtrudeGeometry(blade, { depth: .0022, bevelEnabled: true, bevelSize: .0012, bevelThickness: .0008, bevelSegments: 1 }), graphite); mesh.scale.x = side; mesh.rotation.x = Math.PI / 2; mesh.position.set(side * .058, .012, .02); if (side < 0) (mesh.material as THREE.Material).side = THREE.DoubleSide; const edge = add(new THREE.CylinderGeometry(.0009, .0009, .206, 5), gold); edge.position.set(side * (.058 + .085), .0105, .02 + .0575); edge.rotation.set(Math.PI / 2, 0, -side * Math.atan2(.17, .115), 'YXZ'); edge.rotation.set(0, 0, 0); edge.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(side * .17, 0, .115).normalize()); }
  // Main engines.
  const plume = new THREE.ShaderMaterial({ vertexShader: localVertex, fragmentShader: plumeFragment, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uColor: { value: new THREE.Color('#7cc4ff') }, uPower: power, uTime: time } }), core = new THREE.MeshBasicMaterial({ color: '#bfe4ff' });
  for (const x of [-.0165, .0165]) { const bell = add(new THREE.CylinderGeometry(.0125, .0165, .03, 28, 1, true), titanium); (bell.material as THREE.Material).side = THREE.DoubleSide; bell.rotation.x = -Math.PI / 2; bell.position.set(x, .012, .43); const disc = add(new THREE.CircleGeometry(.0118, 24), core); disc.position.set(x, .012, .421); const jet = add(new THREE.CylinderGeometry(.0128, .003, .2, 24, 1, true), plume); jet.rotation.x = -Math.PI / 2; jet.position.set(x, .012, .545); }
  const halo = add(new THREE.CylinderGeometry(ringRadius, ringRadius * .93, .11, 96, 1, true), plume, ring); halo.rotation.x = -Math.PI / 2; halo.position.z = .106;
  for (const [x, hex] of [[-.2, '#ff5b4d'], [.2, '#7dffb0']] as const) { const lamp = add(new THREE.SphereGeometry(.0022, 8, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(hex).multiplyScalar(3) })); lamp.position.set(x, .006, .28); }
  return { group, textures: maps, setEnvironment: (map: THREE.Texture) => [ceramic, titanium, graphite, glass, gold, band.material as THREE.MeshPhysicalMaterial].forEach(m => { m.envMap = map; }), setPower: (p: number) => { power.value = .12 + p * 1.05; core.color.set('#bfe4ff').multiplyScalar(.8 + p * 3.4); drive.color.set('#8fd0ff').multiplyScalar(.5 + p * 3.2); }, dispose: () => maps.forEach(m => m.dispose()) };
}
export type Ship = ReturnType<typeof createShip>;
