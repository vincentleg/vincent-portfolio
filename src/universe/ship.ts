import * as THREE from 'three';
import { energyFragment, exhaustFragment, exhaustVertex, glowFragment, localVertex } from './glsl';
import { loadModel, shaded, TILE } from './models';

// The Odyssey, seen from outside. Modelled in scripts/forge/ship.mjs; this file gives it surfaces, moving decks and a drive.
// One unit is the length of the ship. The bow points to -Z.
const random = (seed: number) => () => { seed = seed * 16807 % 2147483647; return seed / 2147483647; };
const sheet = (size: number, fill: string) => { const c = document.createElement('canvas'); c.width = c.height = size; const x = c.getContext('2d')!; x.fillStyle = fill; x.fillRect(0, 0, size, size); return [c, x] as const; };
/** A repeating square of hull: irregular plates, each with its own tone, seams, fasteners and access hatches. */
function plating(size: number) {
  const [tone, t] = sheet(size, '#e8e8e8'), [relief, b] = sheet(size, '#909090'), rnd = random(77), unit = size / 32;
  const plate = (x: number, y: number, w: number, h: number) => {
    if (w + h > 6 && (rnd() < .82 || w + h > 20)) { if (w > h || (w === h && rnd() < .5)) { const k = Math.max(1, Math.round(w * (.3 + rnd() * .4))); plate(x, y, k, h); plate(x + k, y, w - k, h); } else { const k = Math.max(1, Math.round(h * (.3 + rnd() * .4))); plate(x, y, w, k); plate(x, y + k, w, h - k); } return; }
    const shade = 205 + rnd() * 42 | 0, px = x * unit, py = y * unit, pw = w * unit, ph = h * unit; t.fillStyle = `rgb(${shade},${shade},${shade + 2})`; t.fillRect(px, py, pw, ph); b.fillStyle = `hsl(0 0% ${54 + rnd() * 7}%)`; b.fillRect(px, py, pw, ph);
    t.strokeStyle = 'rgba(38,42,50,.5)'; t.lineWidth = size / 640; t.strokeRect(px, py, pw, ph); b.strokeStyle = '#2c2c2c'; b.lineWidth = size / 420; b.strokeRect(px, py, pw, ph);
    if (w * h >= 6 && rnd() < .5) { const i = unit * .5, r = [px + i, py + i, pw * (.3 + rnd() * .3), ph * (.25 + rnd() * .3)] as const; b.strokeStyle = '#5c5c5c'; b.lineWidth = size / 700; b.strokeRect(...r); t.strokeStyle = 'rgba(40,46,56,.28)'; t.lineWidth = size / 900; t.strokeRect(...r); if (rnd() < .3) { t.fillStyle = 'rgba(70,76,86,.35)'; t.fillRect(...r); } }
    if (w * h >= 4) for (let k = 0; k < 4; k++) { b.fillStyle = '#6a6a6a'; b.fillRect(px + (k & 1 ? pw - unit * .28 : unit * .2), py + (k & 2 ? ph - unit * .28 : unit * .2), size / 500, size / 500); }
  }; plate(0, 0, 32, 32);
  for (let i = 0; i < 260; i++) { t.fillStyle = `rgba(${rnd() < .5 ? '255,255,255' : '40,44,52'},${.02 + rnd() * .04})`; t.fillRect(rnd() * size, rnd() * size, 1 + rnd() * 2, size * (.02 + rnd() * .12)); }
  return [tone, relief].map((c, i) => { const m = new THREE.CanvasTexture(c); m.wrapS = m.wrapT = THREE.RepeatWrapping; m.repeat.setScalar(TILE); m.anisotropy = 8; if (!i) m.colorSpace = THREE.SRGBColorSpace; return m; });
}
/** Rooms behind the galleries: lit, dim, or dark. */
function rooms() { const [c, x] = sheet(256, '#05070a'), rnd = random(19); for (let i = 0; i < 32; i++) for (let j = 0; j < 8; j++) { if (rnd() < .22) continue; const g = x.createLinearGradient(0, j * 32, 0, j * 32 + 32), a = .25 + rnd() * .75, tone = rnd() < .8 ? '255,205,146' : '176,216,255'; g.addColorStop(0, `rgba(${tone},${a})`); g.addColorStop(1, `rgba(${tone},${a * .15})`); x.fillStyle = g; x.fillRect(i * 8 + 1, j * 32 + 3, 6, 26); } const m = new THREE.CanvasTexture(c); m.wrapS = m.wrapT = THREE.RepeatWrapping; m.repeat.setScalar(TILE); m.colorSpace = THREE.SRGBColorSpace; m.anisotropy = 8; return m; }

export function createShip(environment: THREE.Texture, detail: number, time: { value: number }) {
  const group = new THREE.Group(), model = new THREE.Group(), arcs = new THREE.Group(), petals: THREE.Group[] = [], maps = [...plating(detail > .9 ? 1024 : 512), rooms()], power = { value: 0 }, jump = { value: 0 }; model.scale.setScalar(.1); model.add(arcs); group.add(model);
  const env = { envMap: environment }, double = { side: THREE.DoubleSide };
  // Plates are read at two scales, so the hull holds up from afar and up close.
  const plates = (shader: THREE.WebGLProgramParametersWithUniforms) => { shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', 'vec3 near = texture2D(map, vMapUv).rgb, wide = texture2D(map, vMapUv * .23 + .37).rgb; float worn = near.g * wide.g; diffuseColor.rgb *= mix(vec3(1.), near * (.55 + .5 * wide), .85);').replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(roughness + (.82 - worn) * .55, .08, 1.);'); };
  const ceramic = shaded(new THREE.MeshPhysicalMaterial({ color: '#efebe3', map: maps[0], bumpMap: maps[1], bumpScale: .55, roughness: .4, metalness: .06, clearcoat: .35, clearcoatRoughness: .28, envMapIntensity: .75, ...env }), plates), graphite = shaded(new THREE.MeshStandardMaterial({ color: '#3a4049', map: maps[0], bumpMap: maps[1], bumpScale: .7, roughness: .46, metalness: .62, envMapIntensity: .9, ...env }), plates);
  const titanium = shaded(new THREE.MeshStandardMaterial({ color: '#a4abb4', metalness: .95, roughness: .34, ...env, ...double })), gold = shaded(new THREE.MeshStandardMaterial({ color: '#c79a5b', metalness: 1, roughness: .3, ...env })), glass = shaded(new THREE.MeshPhysicalMaterial({ color: '#04070c', metalness: .1, roughness: .05, clearcoat: 1, clearcoatRoughness: .02, envMapIntensity: 1.3, emissive: '#ffb877', emissiveIntensity: .035, ...env }));
  const window = shaded(new THREE.MeshStandardMaterial({ color: '#0a0d12', metalness: .2, roughness: .16, emissiveMap: maps[2], emissive: '#ffffff', emissiveIntensity: 1.7, envMapIntensity: .8, ...env })), radiator = shaded(new THREE.MeshStandardMaterial({ color: '#23272e', metalness: .5, roughness: .42, emissive: '#ff8f55', emissiveIntensity: 0, envMapIntensity: .9, ...env }));
  const light = new THREE.MeshBasicMaterial({ color: new THREE.Color('#cfeaff').multiplyScalar(2.2) }), lamp = new THREE.MeshBasicMaterial({ vertexColors: true, color: new THREE.Color(1.9, 1.9, 1.9), ...double }), coil = new THREE.MeshBasicMaterial({ color: '#8fd0ff' });
  const surfaces: Record<string, THREE.Material> = { ceramic, graphite, titanium, gold, glass, window, radiator, light, lamp, coil }, lit = [ceramic, graphite, titanium, gold, glass, window, radiator];

  // ---- The drive: a column of light inside the cage, five plumes, and the glow they throw back on the hull.
  const additive = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide } as const, uniforms = { uColor: { value: new THREE.Color('#79c6ff') }, uPower: power, uTime: time, uJump: jump };
  const add = (g: THREE.BufferGeometry, m: THREE.Material, p: [number, number, number], turn = 0) => { const mesh = new THREE.Mesh(g, m); mesh.position.set(...p); mesh.rotation.x = turn; model.add(mesh); return mesh; };
  const energy = new THREE.ShaderMaterial({ ...additive, vertexShader: exhaustVertex, fragmentShader: energyFragment, uniforms }); add(new THREE.CylinderGeometry(.17, .13, 1.1, 40, 24, true), energy, [0, 0, 4.02], Math.PI / 2); add(new THREE.CylinderGeometry(.075, .06, 1.12, 24, 12, true), energy, [0, 0, 4.02], Math.PI / 2);
  const exhaust = new THREE.ShaderMaterial({ ...additive, vertexShader: exhaustVertex, fragmentShader: exhaustFragment, uniforms }), plumes: [THREE.Mesh, number][] = [], jet = (r: number, l: number, x: number, y: number) => { const g = new THREE.CylinderGeometry(r * .28, r, 1, 28, 20, true); g.translate(0, .5, 0); plumes.push([add(g, exhaust, [x, y, 4.74], Math.PI / 2), l]); };
  const discs = new THREE.MeshBasicMaterial({ color: '#bfe4ff', ...double }); jet(.25, 3.6, 0, 0); jet(.13, 5, 0, 0); add(new THREE.CircleGeometry(.2, 32), discs, [0, 0, 4.66]); for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2, x = Math.cos(a) * .41, y = Math.sin(a) * .41; jet(.068, 1.5, x, y); add(new THREE.CircleGeometry(.052, 18), discs, [x, y, 4.62]); }
  const gain = { value: 0 }, glow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ ...additive, vertexShader: localVertex, fragmentShader: glowFragment, uniforms: { uInner: { value: new THREE.Color('#d8efff') }, uOuter: { value: new THREE.Color('#3f8fe8') }, uPower: { value: 3.4 }, uGain: gain } })); glow.position.z = 5.1; glow.scale.setScalar(4.6); model.add(glow);
  const wash = new THREE.PointLight('#7cc4ff', 0, .5, 1.6), inner = new THREE.PointLight('#9fd6ff', 0, .2, 1.4); wash.position.set(0, .12, .56); inner.position.set(0, 0, .4); group.add(wash, inner);
  const beacons = ([['#ff5a4a', -1], ['#74ffae', 1]] as const).map(([hex, s]) => { const material = new THREE.MeshBasicMaterial({ color: hex }); add(new THREE.SphereGeometry(.02, 10, 8), material, [s * .93, .12, -2.6]); return { material, base: new THREE.Color(hex).multiplyScalar(3) }; });

  let shown = 0, spin = .5; const fold = (k: number) => { shown = k; petals.forEach(h => { h.rotation.x = THREE.MathUtils.lerp(1.02, 1.44, k); }); };
  const load = async () => {
    const { pieces } = await loadModel(detail > .9 ? 'ship' : 'ship-low'), dress = (mesh: THREE.Mesh, surface: string) => { mesh.material = surfaces[surface]; mesh.castShadow = mesh.receiveShadow = !(mesh.material instanceof THREE.MeshBasicMaterial); return mesh; };
    pieces.filter(p => p.part !== 'petal').forEach(p => (p.part === 'arcs' ? arcs : model).add(dress(p.mesh, p.surface)));
    for (let i = 0; i < 4; i++) { const pivot = new THREE.Group(), hinge = new THREE.Group(), a = Math.PI / 4 + i * Math.PI / 2; pivot.rotation.z = a; pivot.position.set(-Math.sin(a) * .3, Math.cos(a) * .3, 2.96); pieces.filter(p => p.part === 'petal').forEach(p => hinge.add(dress(p.mesh.clone(), p.surface))); pivot.add(hinge); model.add(pivot); petals.push(hinge); } fold(shown);
  };
  return {
    group, textures: maps, load, /** Hides the hull but keeps its lamps in the scene, so no material has to recompile. */ show: (on: boolean) => { model.visible = on; if (!on) wash.intensity = inner.intensity = 0; }, setEnvironment: (map: THREE.Texture) => lit.forEach(m => { m.envMap = map; }),
    /** p: thrust, 0 to 1. j: how deep into the jump the ship is. */
    setPower: (p: number, j = 0) => {
      const flutter = 1 + Math.sin(time.value * 23) * .015 + Math.sin(time.value * 7.3) * .02; power.value = (.16 + p * 1.1) * flutter; jump.value = j; discs.color.set('#cfeaff').multiplyScalar(.5 + p * 3.2); coil.color.set('#86ccff').multiplyScalar(.45 + p * 3.4 * (1 + .12 * Math.sin(time.value * 9))); gain.value = (.12 + p * 1.15) * flutter; wash.intensity = p * .05; inner.intensity = .004 + p * .03; radiator.emissiveIntensity = .006 + p * p * .16;
      plumes.forEach(([mesh, l]) => mesh.scale.set(1, l * (.12 + p * .7 + j * 1.6), 1)); fold(j);
    },
    /** The decks turn a little faster under thrust, the petals of the drive breathe, and the light on the metal is never quite still. */
    update: (delta: number, camera: THREE.Camera, thrust = 0) => { spin += delta * (.08 + thrust * .06); arcs.rotation.z = spin; if (delta && !jump.value) fold(.06 + thrust * .16 + Math.sin(time.value * .37) * .035); const gleam = Math.sin(time.value * .083) * .4; lit.forEach(m => { m.envMapRotation.set(0, gleam, 0); }); window.emissiveIntensity = 1.7 + Math.sin(time.value * .5) * .12; glow.quaternion.copy(group.quaternion).invert().multiply(camera.quaternion); const beat = Math.max(0, Math.sin(time.value * 1.6)) ** 6; beacons.forEach(b => b.material.color.copy(b.base).multiplyScalar(.25 + beat)); },
    dispose: () => maps.forEach(m => m.dispose()),
  };
}
export type Ship = ReturnType<typeof createShip>;
