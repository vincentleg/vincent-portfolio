import * as THREE from 'three';
import mounts from './aurora.json';
import { picture } from './fetching';
import { exhaustVertex, conduitFragment, glowFragment, localVertex, veilFragment } from './glsl';
import { loadModel, shaded, TILE } from './models';

// The Odyssey, Aurora class, seen from outside. Sculpted in scripts/forge/aurora; this file gives it surfaces, moving wings and a drive.
// One unit is the length of the ship. The bow points to -Z.
const plain = () => { const t = new THREE.Texture(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.setScalar(TILE); t.anisotropy = 8; return t; };
/** A tube of the shape of the drive, a rounded rectangle, one unit long. */
function sleeve(w: number, h: number, flare: number, around: number, along: number) {
  const g = new THREE.CylinderGeometry(1, 1, 1, around, along, true), p = g.getAttribute('position'); for (let i = 0; i < p.count; i++) { const y = p.getY(i) + .5, a = Math.atan2(p.getZ(i), p.getX(i)), c = Math.cos(a), s = Math.sin(a), k = 1 + (flare - 1) * y; p.setXYZ(i, Math.sign(c) * Math.abs(c) ** .8 * w * k, Math.sign(s) * Math.abs(s) ** .8 * h * k, y); } g.computeVertexNormals(); return g;
}

/** Unpacks a compressed part into plain coordinates, so it can be repeated. */
function solidify(mesh: THREE.Mesh) { mesh.updateMatrix(); const g = mesh.geometry.clone(), from = g.getAttribute('position'), to = new Float32Array(from.count * 3), v = new THREE.Vector3(); for (let i = 0; i < from.count; i++) v.fromBufferAttribute(from, i).applyMatrix4(mesh.matrix).toArray(to, i * 3); g.setAttribute('position', new THREE.BufferAttribute(to, 3)); return g; }

export function createShip(environment: THREE.Texture, detail: number, time: { value: number }) {
  const group = new THREE.Group(), model = new THREE.Group(), moving = { heart: new THREE.Group(), nesta: new THREE.Group(), nestb: new THREE.Group() }, relief = plain(), wear = plain(), maps = [relief, wear], power = { value: 0 }, jump = { value: 0 }, fine = detail > .9; model.scale.setScalar(.1); model.add(...Object.values(moving)); moving.heart.position.set(0, .01, .62); group.add(model);
  const env = { envMap: environment }, double = { side: THREE.DoubleSide }, skin = { map: wear, normalMap: relief };
  // Wear is read at two scales, so the hull holds up from afar and up close. Pearl: a tint that turns from rose to sea-green with the angle of view.
  const plates = (pearl: number) => (shader: THREE.WebGLProgramParametersWithUniforms) => { shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', 'vec3 near = texture2D(map, vMapUv).rgb, wide = texture2D(map, vMapUv * .23 + .37).rgb; diffuseColor.rgb *= mix(vec3(1.), vec3(near.r * (.45 + .55 * wide.r)), .9);').replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(roughness * (.55 + near.g * .8 + wide.g * .45), .07, 1.);').replace('#include <opaque_fragment>', pearl ? `float rim = 1. - abs(dot(normal, normalize(vViewPosition))); vec3 nacre = .5 + .5 * cos(6.2831 * (rim * .85 + wide.r * .35) + vec3(0., 2.2, 4.2)); outgoingLight *= mix(vec3(1.), .72 + .56 * nacre, ${pearl.toFixed(2)} * smoothstep(.08, .9, rim));\n#include <opaque_fragment>` : '#include <opaque_fragment>'); };
  const scale = (n: number) => ({ normalScale: new THREE.Vector2(n, n) }), pearl = plates(.85), dark = plates(0);
  const ceramic = shaded(new THREE.MeshPhysicalMaterial({ color: '#f1f3f7', ...skin, ...scale(.8), roughness: .3, metalness: .3, clearcoat: .6, clearcoatRoughness: .22, envMapIntensity: 1.1, ...env }), pearl), graphite = shaded(new THREE.MeshStandardMaterial({ color: '#30353d', ...skin, ...scale(1.1), roughness: .5, metalness: .68, envMapIntensity: .95, ...env }), dark);
  const titanium = shaded(new THREE.MeshStandardMaterial({ color: '#9aa1aa', metalness: .95, roughness: .33, ...env, ...double })), gold = shaded(new THREE.MeshStandardMaterial({ color: '#c0935a', metalness: 1, roughness: .28, ...env })), glass = shaded(new THREE.MeshPhysicalMaterial({ color: '#05080d', metalness: .1, roughness: .06, clearcoat: 1, clearcoatRoughness: .02, envMapIntensity: 1.35, emissive: '#ffb877', emissiveIntensity: .006, ...env }));
  const window = shaded(new THREE.MeshStandardMaterial({ color: '#0a0d12', metalness: .2, roughness: .14, emissiveMap: wear, emissive: '#ffcb98', emissiveIntensity: 1.55, envMapIntensity: .8, ...env }), shader => { shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance *= texture2D(emissiveMap, vEmissiveMapUv).b;'); }), radiator = shaded(new THREE.MeshStandardMaterial({ color: '#5d6875', metalness: .55, roughness: .38, emissive: '#ff8f55', emissiveIntensity: 0, envMapIntensity: 1, ...env, ...double }));
  const light = new THREE.MeshBasicMaterial({ color: new THREE.Color('#bfe6ff').multiplyScalar(1.5) }), lamp = new THREE.MeshBasicMaterial({ vertexColors: true, color: new THREE.Color(2.1, 2.1, 2.1) }), coils = [0, 1, 2].map(() => new THREE.MeshBasicMaterial({ color: '#8fd0ff', ...double })), flow = new THREE.ShaderMaterial({ vertexShader: exhaustVertex, fragmentShader: conduitFragment, uniforms: { uPower: power, uTime: time } });
  const surfaces: Record<string, THREE.Material> = { ceramic, graphite, titanium, gold, glass, window, radiator, light, lamp, flow, coil: coils[0] }, lit = [ceramic, graphite, titanium, gold, glass, window, radiator], unlit: THREE.Material[] = [light, lamp, flow, ...coils];

  // ---- The wake: three curtains inside one another, a white thread at the centre, and the glow they throw back on the hull.
  const additive = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide } as const, veils: [THREE.Mesh, number, { value: number }, number][] = [];
  for (const [w, h, flare, length, gain, phase, at] of [[.64, .42, 1.12, 3.4, .55, 0, 3.75], [.42, .27, .9, 4.6, .8, 2.1, 3.5], [.2, .13, .55, 6.4, 1.3, 4.4, 3.25]] as const) { const own = { value: 0 }, mesh = new THREE.Mesh(sleeve(w, h, flare, fine ? 64 : 36, 20), new THREE.ShaderMaterial({ ...additive, vertexShader: exhaustVertex, fragmentShader: veilFragment, uniforms: { uColor: { value: new THREE.Color('#5fc4ff') }, uEdge: { value: new THREE.Color(phase ? '#4f7dff' : '#5fe0c8') }, uPower: own, uTime: time, uJump: jump, uPhase: { value: phase } } })); mesh.position.set(0, .02, at); model.add(mesh); veils.push([mesh, length, own, gain]); }
  const gain = { value: 0 }, glow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ ...additive, vertexShader: localVertex, fragmentShader: glowFragment, uniforms: { uInner: { value: new THREE.Color('#d8efff') }, uOuter: { value: new THREE.Color('#3a86d8') }, uPower: { value: 3.6 }, uGain: gain } })); glow.position.set(0, .02, 4.5); glow.scale.setScalar(4.4); model.add(glow);
  const wash = new THREE.PointLight('#7cc4ff', 0, .5, 1.6), inner = new THREE.PointLight('#9fdcff', 0, .16, 1.4); wash.position.set(0, .1, .56); inner.position.set(0, .002, .37); group.add(wash, inner);
  const beacons = ([['#ff5a4a', -1], ['#74ffae', 1]] as const).map(([hex, s]) => { const material = new THREE.MeshBasicMaterial({ color: hex }), mesh = new THREE.Mesh(new THREE.SphereGeometry(.016, 10, 8), material); mesh.position.set(s * 1.93, .3, .5); model.add(mesh); return { material, base: new THREE.Color(hex).multiplyScalar(3) }; });

  // ---- The wings: thirteen feathers to a side, each on its own joint. A wave runs through them, never all at once.
  const feathers: THREE.InstancedMesh[] = [], seats = mounts.flatMap(m => [1, -1].map(side => { const c = Math.cos(m.roll), s = Math.sin(m.roll), x = new THREE.Vector3(c * side, s, 0), z = new THREE.Vector3(0, 0, 1); return { ...m, side, at: new THREE.Vector3(m.at[0] * side, m.at[1], m.at[2]), base: new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, z.clone().cross(x), z)) }; }));
  const matrix = new THREE.Matrix4(), turn = new THREE.Quaternion(), euler = new THREE.Euler(), size = new THREE.Vector3(); let open = .3;
  const spread = (k: number) => { open = k; const t = time.value; seats.forEach((m, i) => { const wave = Math.sin(t * .42 - m.step * 2.6 + (m.upper ? 0 : 1.3)), sweep = (m.upper ? THREE.MathUtils.lerp(.92, .52, m.step) : THREE.MathUtils.lerp(.95, .7, m.step)) + (.5 - k) * -.42 + wave * .035, lift = (m.upper ? .16 : -.2) * (1 - k * .7) + wave * .05; euler.set((m.upper ? .14 : -.14) * m.side, -sweep, lift * m.side, 'YXZ'); turn.setFromEuler(euler).premultiply(m.base); matrix.compose(m.at, turn, size.set(m.long, m.long, m.long)); feathers.forEach(f => f.setMatrixAt(i, matrix)); }); feathers.forEach(f => { f.instanceMatrix.needsUpdate = true; }); };
  let turned = 0;
  const load = async () => {
    // Without its textures the hull is plainer, not absent.
    const side = fine ? 1024 : 512, dressed = Promise.all(maps.map(async (m, i) => { m.image = await picture(`/universe/hull-${i ? 'wear' : 'relief'}-${side}.webp`); m.needsUpdate = true; })).catch(() => { const c = document.createElement('canvas'); c.width = c.height = 1; const x = c.getContext('2d')!; maps.forEach((m, i) => { if (m.version) return; x.fillStyle = i ? '#e86640' : '#8080ff'; x.fillRect(0, 0, 1, 1); m.image = x.getImageData(0, 0, 1, 1); m.needsUpdate = true; }); });
    const [{ pieces }] = await Promise.all([loadModel(fine ? 'ship' : 'ship-low'), dressed]);
    for (const { part, surface, mesh } of pieces) {
      const material = surface === 'coil' ? coils[part === 'nesta' ? 1 : part === 'nestb' ? 2 : 0] : surfaces[surface], solid = !unlit.includes(material);
      if (part === 'fin') { const g = solidify(mesh), many = new THREE.InstancedMesh(g, material, seats.length); many.castShadow = many.receiveShadow = solid; many.frustumCulled = false; feathers.push(many); model.add(many); continue; }
      mesh.material = material; mesh.castShadow = mesh.receiveShadow = solid; (moving[part as keyof typeof moving] ?? model).add(mesh);
    } spread(open);
  };
  return {
    group, textures: maps, load, /** Hides the hull but keeps its lamps in the scene, so no material has to recompile. */ show: (on: boolean) => { model.visible = on; if (!on) wash.intensity = inner.intensity = 0; }, setEnvironment: (map: THREE.Texture) => lit.forEach(m => { m.envMap = map; }),
    /** p: thrust, 0 to 1. j: how deep into the jump the ship is. */
    setPower: (p: number, j = 0) => {
      const t = time.value, flutter = 1 + Math.sin(t * 23) * .012 + Math.sin(t * 7.3) * .02; power.value = (.14 + p * .9) * flutter; jump.value = j; gain.value = (.10 + p * .75 + j * .3) * flutter;
      // Light gathers from frame to frame, aft to fore, faster as the thrust builds.
      coils.forEach((c, i) => { const beat = .5 + .5 * Math.sin(t * (.9 + p * 5) - i * 2.1); c.color.set(i ? '#6fc6ff' : '#a6dcff').multiplyScalar(.34 + beat * .3 + p * (1.5 + beat * 1.5) + j * 1.2); });
      wash.intensity = p * .05; inner.intensity = .005 + p * .03; radiator.emissiveIntensity = .004 + p * p * .05;
      veils.forEach(([mesh, l, own, g], i) => { own.value = g * (.07 + p * .95 + j * .7) * flutter; mesh.scale.set(1 - j * .35, 1 - j * .35, l * (.16 + p * .62 + j * (1.3 + i * .5))); });
      moving.nesta.position.z = .035 * Math.sin(t * .5) + p * .07; moving.nestb.position.z = -.03 * Math.sin(t * .5) - j * .06;
    },
    /** The feathers breathe, the heart turns, and the light on the metal is never quite still. */
    update: (delta: number, camera: THREE.Camera, thrust = 0) => { turned += delta * (.22 + thrust * 1.6); moving.heart.rotation.z = turned; spread(open + ((.3 + thrust * .45 + jump.value * .25) - open) * Math.min(1, delta * 1.4)); const gleam = Math.sin(time.value * .083) * .4; lit.forEach(m => { m.envMapRotation.set(0, gleam, 0); }); window.emissiveIntensity = 1.55 + Math.sin(time.value * .5) * .1; glow.quaternion.copy(group.quaternion).invert().multiply(camera.quaternion); const beat = Math.max(0, Math.sin(time.value * 1.6)) ** 6; beacons.forEach(b => b.material.color.copy(b.base).multiplyScalar(.25 + beat)); },
    dispose: () => { maps.forEach(m => m.dispose()); [...lit, ...unlit].forEach(m => m.dispose()); },
  };
}
export type Ship = ReturnType<typeof createShip>;
