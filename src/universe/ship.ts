import * as THREE from 'three';
import { picture } from './fetching';
import { conduitFragment, conduitVertex, conduitVertices, exhaustVertex, glowFragment, jetsFragment, jetsVertex, localVertex, plasmaFragment, plumeFragment, plumeVertex, veilFragment } from './glsl';
import { loadModel, shaded, TILE } from './models';

// The Odyssey, Orion class, seen from outside. Built in scripts/forge/orion; this file gives it surfaces, a turning habitat and a drive.
// One unit is the length of the ship. The bow points to -Z, and everything turns, or does not, about that axis.
const SCALE = 1 / 17, SHIFT = -.24 * SCALE, BLADES = 3;
/** One turn in 32 seconds, 1.875 a minute: the pace at which the three blades would feel like home. */
export const TURN = 32;
/** The angle of the habitat. It belongs to no scene, so no camera, voyage, change of quality or restart ever sets it back. */
export const spin = { /** The first picture of the site, scripts/capture-posters.mjs, shows this angle. */ angle: 4.25, advance(seconds: number) { this.angle = (this.angle + seconds * Math.PI * 2 / TURN) % (Math.PI * 2); } };
const plain = () => { const t = new THREE.Texture(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.setScalar(TILE); t.anisotropy = 8; return t; };
/** An open tube along +Z, one unit long and one in radius; its shape is given in the shader. */
function sleeve(around: number, along: number) { const g = new THREE.CylinderGeometry(1, 1, 1, around, along, true); g.translate(0, .5, 0); g.rotateX(Math.PI / 2); return g; }
/** Unpacks a compressed part into plain coordinates, so it can be repeated. */
function solidify(mesh: THREE.Mesh) { mesh.updateMatrix(); const g = mesh.geometry.clone(), from = g.getAttribute('position'), to = new Float32Array(from.count * 3), v = new THREE.Vector3(); for (let i = 0; i < from.count; i++) v.fromBufferAttribute(from, i).applyMatrix4(mesh.matrix).toArray(to, i * 3); g.setAttribute('position', new THREE.BufferAttribute(to, 3)); return g; }

export function createShip(environment: THREE.Texture, detail: number, time: { value: number }) {
  const group = new THREE.Group(), model = new THREE.Group(), /** The three blades and the turning half of the bearings: one rigid body. */ rotor = new THREE.Group(), relief = plain(), wear = plain(), maps = [relief, wear], power = { value: 0 }, jump = { value: 0 }, fine = detail > .9; model.scale.setScalar(SCALE); model.position.z = SHIFT; model.add(rotor); group.add(model);
  const env = { envMap: environment }, double = { side: THREE.DoubleSide }, skin = { map: wear, normalMap: relief };
  // Wear is read at two scales, so the hull holds up from afar and up close. Pearl: a tint that turns from rose to sea-green with the angle of view.
  const plates = (pearl: number, contrast: number) => Object.assign((shader: THREE.WebGLProgramParametersWithUniforms) => { shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', `vec3 near = texture2D(map, vMapUv).rgb, wide = texture2D(map, vMapUv * .29 + .37).rgb; diffuseColor.rgb *= mix(vec3(1.), vec3(near.r * (.72 + .30 * wide.r)), ${contrast.toFixed(2)});`).replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(roughness * (.35 + near.g * 1.35 + (wide.b - .5) * .7), .06, 1.);').replace('#include <opaque_fragment>', pearl ? `float rim = 1. - abs(dot(normal, normalize(vViewPosition))); vec3 nacre = .5 + .5 * cos(6.2831 * (rim * .7 + wide.b * .3 - .1) + vec3(0., .7, 1.9)); outgoingLight *= mix(vec3(1.), .84 + .30 * nacre, ${pearl.toFixed(2)} * smoothstep(.05, .9, rim));\n#include <opaque_fragment>` : '#include <opaque_fragment>'); }, /* Tells the variants apart in the cache of shaders. */ { toString: () => `plates ${pearl} ${contrast}` });
  const scale = (n: number) => ({ normalScale: new THREE.Vector2(n, n) }), pearl = plates(.8, 1), dark = plates(0, .95), metal = plates(0, .7);
  const ceramic = shaded(new THREE.MeshPhysicalMaterial({ color: '#f3f0ec', ...skin, ...scale(.9), roughness: .42, metalness: .22, clearcoat: .55, clearcoatRoughness: .2, envMapIntensity: 1.15, ...env }), pearl), graphite = shaded(new THREE.MeshStandardMaterial({ color: '#343a43', ...skin, ...scale(1.2), roughness: .52, metalness: .72, envMapIntensity: 1.25, ...env }), dark);
  const titanium = shaded(new THREE.MeshStandardMaterial({ color: '#a3a7ad', ...skin, ...scale(.6), metalness: .95, roughness: .38, envMapIntensity: 1.1, ...env, ...double }), metal), gold = shaded(new THREE.MeshStandardMaterial({ color: '#c3925a', metalness: 1, roughness: .3, envMapIntensity: 1.1, ...env, ...double })), glass = shaded(new THREE.MeshPhysicalMaterial({ color: '#070a10', metalness: .2, roughness: .08, clearcoat: 1, clearcoatRoughness: .03, envMapIntensity: 1.5, emissive: '#ff9a4a', emissiveIntensity: .012, ...env }));
  const light = new THREE.MeshBasicMaterial({ color: new THREE.Color('#bfe6ff').multiplyScalar(.8) }), lamp = new THREE.MeshBasicMaterial({ vertexColors: true }), coils = [0, 1, 2, 3].map(() => new THREE.MeshBasicMaterial({ color: '#8fd0ff', ...double })), energy = { uPower: power, uTime: time }, flow = new THREE.ShaderMaterial({ vertexShader: conduitVertex, fragmentShader: conduitFragment, uniforms: energy }), flows = new THREE.ShaderMaterial({ vertexShader: conduitVertices, fragmentShader: conduitFragment.replace('uPower * .34)', 'uPower * .34) * .3'), uniforms: energy }), plasma = new THREE.ShaderMaterial({ vertexShader: conduitVertex, fragmentShader: plasmaFragment, uniforms: energy });
  const surfaces: Record<string, THREE.Material> = { ceramic, graphite, titanium, gold, glass, light, lamp, flow, plasma, coil: coils[0] }, lit = [ceramic, graphite, titanium, gold, glass], unlit: THREE.Material[] = [light, lamp, flow, flows, plasma, ...coils];

  // ---- On the lightest level, which draws without film exposure, the plasma is dimmed so that it never turns neon.
  // ---- The wake: a plume of plasma from each of the seven bells, a volume of light round them all (a plain veil on the lightest level), and the glow they throw back on the hull.
  const additive = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending } as const, reach = { value: 1 }, flame = { value: 0 }, bells = [[0, 0, .43], ...Array.from({ length: 6 }, (_, k) => { const a = k * Math.PI / 3; return [-1.02 * Math.cos(a), 1.02 * Math.sin(a), .30]; })], volume = detail >= .5;
  for (const [width, long, gain, phase] of [[.92, 1, volume ? .30 : .62, 0], [.42, .8, 1.15, 3.1]]) { const plumes = new THREE.InstancedMesh(sleeve(fine ? 28 : 16, 18), new THREE.ShaderMaterial({ ...additive, vertexShader: plumeVertex, fragmentShader: plumeFragment, uniforms: { uPower: flame, uTime: time, uJump: jump, uReach: reach, uGain: { value: detail < .5 ? gain * .42 : gain }, uPhase: { value: phase } } }), bells.length); bells.forEach(([x, y, r], i) => plumes.setMatrixAt(i, new THREE.Matrix4().makeScale(r * width, r * width, long * (i ? 1 : 1.35)).setPosition(x, y, 8.62))); plumes.frustumCulled = false; model.add(plumes); }
  const haze = { value: 0 }, veil = new THREE.Mesh(sleeve(fine ? 56 : 32, 18), new THREE.ShaderMaterial({ ...additive, side: THREE.DoubleSide, vertexShader: exhaustVertex, fragmentShader: veilFragment, uniforms: { uColor: { value: new THREE.Color('#7cc8ff') }, uEdge: { value: new THREE.Color('#3f6fe0') }, uPower: haze, uTime: time, uJump: jump, uPhase: { value: 1.3 } } })); veil.position.z = 8.7; veil.frustumCulled = false; if (!volume) model.add(veil);
  const jets = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 24, 1).translate(0, .5, 0).rotateX(Math.PI / 2), new THREE.ShaderMaterial({ ...additive, side: THREE.BackSide, defines: { STEPS: fine ? 22 : 12 }, vertexShader: jetsVertex, fragmentShader: jetsFragment, uniforms: { uPower: flame, uTime: time, uJump: jump, uWide: { value: 1.75 } } })); jets.position.z = 8.68; jets.frustumCulled = false; if (volume) model.add(jets);
  const gain = { value: 0 }, glow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ ...additive, side: THREE.DoubleSide, vertexShader: localVertex, fragmentShader: glowFragment, uniforms: { uInner: { value: new THREE.Color('#d8efff') }, uOuter: { value: new THREE.Color('#3a86d8') }, uPower: { value: 3.4 }, uGain: gain } })); glow.position.z = 9.1; glow.scale.setScalar(8.5); model.add(glow);
  // The drive lights the metal around it: one lamp behind the bells, one in the heart of the chamber, on the rings and the inside of the petals.
  const wash = new THREE.PointLight('#7cc4ff', 0, .42, 1.6), inner = new THREE.PointLight('#8fd2ff', 0, .12, 1.5); wash.position.set(0, .035, .60); inner.position.set(0, 0, .415); group.add(wash, inner);
  const beacon = new THREE.SphereGeometry(.024, 10, 8), beacons = ([['#ff5a4a', 1], ['#74ffae', -1]] as const).map(([hex, s]) => { const material = new THREE.MeshBasicMaterial({ color: hex }), mesh = new THREE.Mesh(beacon, material); mesh.position.set(s * .826, -.31, -6.184); model.add(mesh); return { material, base: new THREE.Color(hex).multiplyScalar(3) }; });

  const load = async () => {
    // Without its textures the hull is plainer, not absent.
    const side = fine ? 1024 : 512, dressed = Promise.all(maps.map(async (m, i) => { m.image = await picture(`/universe/hull-${i ? 'wear' : 'relief'}-${side}.webp`); m.needsUpdate = true; })).catch(() => { const c = document.createElement('canvas'); c.width = c.height = 1; const x = c.getContext('2d')!; maps.forEach((m, i) => { if (m.version) return; x.fillStyle = i ? '#f05c80' : '#8080ff'; x.fillRect(0, 0, 1, 1); m.image = x.getImageData(0, 0, 1, 1); m.needsUpdate = true; }); });
    const [{ pieces }] = await Promise.all([loadModel(fine ? 'ship' : 'ship-low'), dressed]), third = new THREE.Matrix4();
    for (const { part, surface, mesh } of pieces) {
      const material = surface === 'coil' ? coils[['body', 'nesta', 'nestb', 'nestc'].indexOf(part)] : surfaces[surface], solid = !unlit.includes(material);
      // One blade is stored and drawn three times, a third of a turn apart: three separate bodies that share nothing but the axis.
      if (part === 'blade') { const blades = new THREE.InstancedMesh(solidify(mesh), surface === 'flow' ? flows : material, BLADES); for (let i = 0; i < BLADES; i++) blades.setMatrixAt(i, third.makeRotationZ(i * Math.PI * 2 / BLADES)); blades.castShadow = blades.receiveShadow = solid; blades.frustumCulled = false; blades.name = `blade/${surface}`; rotor.add(blades); continue; }
      mesh.material = material; mesh.castShadow = mesh.receiveShadow = solid; (part === 'rotor' ? rotor : model).add(mesh);
    } rotor.rotation.z = spin.angle;
  };
  return {
    group, rotor, textures: maps, load, /** Hides the hull but keeps its lamps in the scene, so no material has to recompile. */ show: (on: boolean) => { model.visible = on; if (!on) wash.intensity = inner.intensity = 0; }, setEnvironment: (map: THREE.Texture) => lit.forEach(m => { m.envMap = map; }),
    /** p: thrust, 0 to 1. j: how deep into the jump the ship is. */
    setPower: (p: number, j = 0) => {
      const t = time.value, flutter = 1 + Math.sin(t * 23) * .012 + Math.sin(t * 7.3) * .02; power.value = (.14 + p * .9) * flutter; jump.value = j; gain.value = (.05 + p * .42 + j * .45) * flutter;
      // Light gathers in the magnetic rings one after the other, bow to stern, faster as the thrust builds; the bells follow.
      coils.forEach((c, i) => { const beat = .5 + .5 * Math.sin(t * (.9 + p * 4) - i * 1.9); c.color.set(i === 3 ? '#c4e8ff' : '#58b4ff').multiplyScalar(i === 3 ? .35 + p * 2.6 + j * 1.6 : .42 + beat * .25 + p * (1.05 + beat * .8) + j * 1.1); });
      wash.intensity = p * .036 + j * .04; inner.intensity = .004 + p * .02 + j * .02;
      flame.value = (.10 + p * .95 + j * .55) * flutter; reach.value = 1.1 + p * 5.2 + j * 15; haze.value = (p * .16 + j * .22) * flutter; jets.scale.set(1.75, 1.75, 2.8 + p * 6 + j * 17); veil.scale.set(1.45 - j * .2, 1.45 - j * .2, 3 + p * 5 + j * 16);
    },
    /** The habitat turns whatever the camera does; the light on the metal is never quite still. */
    update: (camera: THREE.Camera) => { rotor.rotation.z = spin.angle; const gleam = Math.sin(time.value * .083) * .4; lit.forEach(m => { m.envMapRotation.set(0, gleam, 0); }); lamp.color.setScalar(1.75 + Math.sin(time.value * .5) * .08); glow.quaternion.copy(group.quaternion).invert().multiply(camera.quaternion); const beat = Math.max(0, Math.sin(time.value * 1.6)) ** 6; beacons.forEach(b => b.material.color.copy(b.base).multiplyScalar(.25 + beat)); },
    dispose: () => { maps.forEach(m => m.dispose()); [...lit, ...unlit].forEach(m => m.dispose()); },
  };
}
export type Ship = ReturnType<typeof createShip>;
