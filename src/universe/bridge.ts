import * as THREE from 'three';
import { exhaustVertex, localVertex, output } from './glsl';
import { loadModel, shaded } from './models';
import { spin } from './ship';

// The bridge and its pilot (scripts/forge/bridge.mjs, pilot.mjs), in metres: the helm seat stands at the origin, the ship travels towards -Z.
const soft = (t: number) => { const x = THREE.MathUtils.clamp(t, 0, 1); return x * x * (3 - 2 * x); };
/** Instruments: soft curves, dots and a course line. Nothing to read, so nothing false to read. */
const screenFragment = /* glsl */ `precision highp float; varying vec2 vUv; uniform float uTime, uThrust, uWarp, uDawn; uniform vec3 uTint;
float line(float d, float w){ return smoothstep(w, 0., abs(d)); }
void main(){ vec2 p = vUv; float g = 0., fade = smoothstep(0., .06, p.x) * smoothstep(1., .94, p.x) * smoothstep(0., .1, p.y) * smoothstep(1., .9, p.y);
  vec2 c = vec2((p.x - .5) * 3.2, p.y - .5); float r = length(c), a = atan(c.y, c.x); g += (line(r - .36, .012) * .7 + line(r - .25, .008) * .45 + line(r - .13, .008) * .5) * step(r, .4); g += line(r - .305, .03) * step(fract(a / 6.2831 + uTime * .02), .12 + uThrust * .5) * 1.1; g += smoothstep(.03, .0, length(c - vec2(cos(uTime * .22), sin(uTime * .22)) * .25)) * 1.6;
  float side = step(.42, abs(c.x)) * step(abs(c.x), 1.5); float bars = step(.45, fract(p.x * 46.)) * step(p.y, .2 + .32 * (.5 + .5 * sin(floor(p.x * 46.) * 2.1 + uTime * .5)) + uThrust * .16) * step(.16, p.y); g += bars * .3 * side; float wave = .74 + .06 * sin(p.x * 34. + uTime * 1.5) * (.4 + uThrust) + .03 * sin(p.x * 81. - uTime * 2.3) * uWarp; g += line(p.y - wave, .014) * .75 * side;
  g += step(.93, fract(p.x * 23.)) * step(.88, p.y) * .3; vec3 base = vec3(.006, .012, .02); gl_FragColor = vec4(base + uTint * g * fade * (.75 + uThrust * .5) * uDawn, 1.); ${output} }`;
/** The chart above the helm: the world ahead as a sphere of light, and the ship's course bending round it. */
const chartFragment = /* glsl */ `precision highp float; varying vec2 vUv; varying float vFacing; uniform vec3 uTint; uniform float uTime, uGain; void main(){ float rim = pow(clamp(1. - vFacing, 0., 1.), 2.2), lat = smoothstep(.06, 0., abs(fract(vUv.y * 9.) - .5) - .44) , lon = smoothstep(.08, 0., abs(fract(vUv.x * 16. + uTime * .015) - .5) - .45); gl_FragColor = vec4(uTint * (rim * .9 + (1. - lat) * .0 + smoothstep(.9, 1., 1. - min(abs(fract(vUv.y * 9.) - .5), abs(fract(vUv.x * 16. + uTime * .015) - .5)) * 14.) * .5 + lat * lon * .0) * uGain, 1.); ${output} }`;

export type BridgeState = { delta: number; thrust: number; warp: number; phase: number; nearness: number };
export function createBridge(environment: THREE.Texture, time: { value: number }, detail: number) {
  const scene = new THREE.Scene(), group = new THREE.Group(), env = { envMap: environment }; scene.add(group);
  const standard = (color: string, metalness: number, roughness: number, power = 1) => shaded(new THREE.MeshStandardMaterial({ color, metalness, roughness, envMapIntensity: power, side: THREE.DoubleSide, ...env }));
  const cloth = shaded(new THREE.MeshStandardMaterial({ color: '#5a6473', roughness: .78, metalness: 0, envMapIntensity: .8, ...env }), shader => { shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRest;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRest = vec3(uv, position.z) ;'); shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vRest;').replace('#include <roughnessmap_fragment>', 'float weave = sin(vRest.x * .42) * sin(vRest.y * .42); float roughnessFactor = roughness + weave * .06; diffuseColor.rgb *= 1. + weave * .05;'); });
  const surfaces: Record<string, THREE.Material> = {
    titanium: standard('#969da7', .92, .36), ceramic: standard('#d8d6d0', 0, .6, .7), panel: standard('#a9adb3', .15, .55, .8), graphite: standard('#262b33', .35, .4), floor: standard('#171b21', .55, .22, 1.2), leather: standard('#3b322c', 0, .55, .9), gold: standard('#c39a60', 1, .3),
    suit: cloth, trim: standard('#c9ccd1', .3, .4), boot: standard('#191b20', 0, .5), skin: shaded(new THREE.MeshPhysicalMaterial({ color: '#b98468', roughness: .56, sheen: .4, sheenColor: new THREE.Color('#ff9a72'), sheenRoughness: .6, envMapIntensity: .8, ...env })), hair: standard('#2b1a11', .15, .42, 1.1),
  };
  const lineColor = new THREE.Color('#d8ecff'), line = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), warmColor = new THREE.Color('#ffcf9a'), warm = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), tint = { value: new THREE.Color('#79cfff') }, thrust = { value: 0 }, warp = { value: 0 }, lit = { value: 0 };
  Object.assign(surfaces, { light: line, warm, screen: new THREE.ShaderMaterial({ vertexShader: localVertex, fragmentShader: screenFragment, side: THREE.DoubleSide, uniforms: { uTime: time, uThrust: thrust, uWarp: warp, uDawn: lit, uTint: tint } }) });

  // ---- Light: the world outside is the main lamp; consoles and coves fill the room.
  const key = new THREE.DirectionalLight('#b8d0ea', 1), fill = new THREE.HemisphereLight('#c3d3e6', '#241d17', .55), crown = new THREE.PointLight('#ffe0bd', 7, 7, 1.6), desk = new THREE.PointLight('#7fcfff', .55, 1.9, 1.7), rim = new THREE.PointLight('#bfe0ff', 1.6, 4.5, 1.7); key.position.set(1.4, 2.6, -5); key.target.position.set(0, 1, 0); crown.position.set(0, 3.55, 1.1); desk.position.set(0, .98, -.42); rim.position.set(1.5, 2.1, -1.5); group.add(key, key.target, crown, desk, rim); scene.add(fill);
  // ---- Chart
  const gain = { value: 0 }, holo = new THREE.Group(), ink = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending } as const, globe = new THREE.Mesh(new THREE.SphereGeometry(.075, 36, 24), new THREE.ShaderMaterial({ ...ink, vertexShader: exhaustVertex, fragmentShader: chartFragment, uniforms: { uTint: tint, uTime: time, uGain: gain } })), course = new THREE.LineBasicMaterial({ ...ink, color: '#9fdcff' });
  const orbits = new THREE.Group(); holo.add(orbits); globe.position.set(0, .09, 0); orbits.add(globe); for (const [r, x, z] of [[.13, .25, .1], [.18, -.12, .3], [.24, .06, -.15]]) { const ring = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(Array.from({ length: 80 }, (_, i) => new THREE.Vector3(Math.cos(i / 80 * 6.2832) * r, 0, Math.sin(i / 80 * 6.2832) * r))), course); ring.rotation.set(x, 0, z); ring.position.y = .09; orbits.add(ring); }
  const bead = new THREE.Mesh(new THREE.SphereGeometry(.006, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffe3b8').multiplyScalar(2) })); orbits.add(bead); holo.position.set(0, .985, -.92); group.add(holo);

  // The Odyssey itself, drawn beside its destination: a still core and three blades that turn exactly as the real ones do, above a line saying where it is going.
  const rib = (k: number, i: number, side: number) => { const t = i / 26, a = k * Math.PI * 2 / 3 + 1.96 * (t - .5) + side * .22, r = .062 + .012 * Math.sin(Math.PI * t); return new THREE.Vector3(.2 * (t - .5), r * Math.cos(a), r * Math.sin(a)); }, helix = [0, 1, 2].flatMap(k => [rib(k, 0, -1), rib(k, 0, 1), rib(k, 26, -1), rib(k, 26, 1), ...Array.from({ length: 26 }, (_, i) => [-1, 1].flatMap(side => [rib(k, i, side), rib(k, i + 1, side)])).flat()]), blades = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(helix), course), axle = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-.135, 0, 0), new THREE.Vector3(.13, 0, 0)]), course), twin = new THREE.Group(); twin.add(blades, axle); twin.position.set(-.46, .13, 0); twin.rotation.set(.1, .35, 0); holo.add(twin);
  const page = document.createElement('canvas'), pen = page.getContext('2d')!, sheet = new THREE.CanvasTexture(page), panel = new THREE.Mesh(new THREE.PlaneGeometry(.60, .15), new THREE.MeshBasicMaterial({ ...ink, map: sheet, color: '#bfe6ff' })); page.width = 704; page.height = 176; sheet.colorSpace = THREE.SRGBColorSpace; sheet.anisotropy = 4; panel.position.set(-.46, -.015, 0); group.add(panel); panel.position.add(new THREE.Vector3(0, .985, -.92)); let written = '';
  const setNav = (destination: string, state: string) => { const text = `${destination}|${state}`; if (text === written) return; written = text; const face = getComputedStyle(document.body).fontFamily; pen.fillStyle = '#000'; pen.fillRect(0, 0, 704, 176); pen.textAlign = 'center'; pen.fillStyle = '#fff'; let size = 62; do { pen.font = `500 ${size}px ${face}`; size -= 4; } while (pen.measureText(destination).width > 680 && size > 24); pen.fillText(destination, 352, 72); pen.fillStyle = 'rgba(255,255,255,.72)'; pen.font = `400 40px ${face}`; pen.fillText(state, 352, 136); sheet.needsUpdate = true; };

  // ---- Pilot
  const bones = new Map<string, THREE.Bone>(), rest = new Map<string, THREE.Quaternion>(), e = new THREE.Euler(), q = new THREE.Quaternion(); let clock = 0, act = 0, glance = 0, glanceTo = 0, glanceAt = 3, reach = 0;
  const pose = (name: string, x: number, y = 0, z = 0) => { const b = bones.get(name); if (b) b.quaternion.copy(rest.get(name)!).multiply(q.setFromEuler(e.set(x, y, z))); };
  const animate = ({ delta, thrust: power, warp: deep, phase }: BridgeState) => {
    clock += delta; const t = clock, breath = Math.sin(t * 1.35), slow = Math.sin(t * .31) * .5 + Math.sin(t * .173 + 1) * .5, rate = 1 - Math.exp(-delta * 2.6); act += (phase - act) * rate; if (t > glanceAt) { glanceTo = [0, -.28, .3, 0, .14, -.12][Math.floor(t * 7.7) % 6]; glanceAt = t + 3.2 + Math.abs(Math.sin(t * 3.1)) * 3.5; } glance += (glanceTo * (1 - deep * .8) - glance) * (1 - Math.exp(-delta * 3.2)); reach += ((phase > .5 ? 1 : 0) - reach) * (1 - Math.exp(-delta * 2.1));
    // Acceleration presses the pilot back; braking lets them lean in to look at the world ahead.
    const press = power * .045 + deep * .02; pose('spine', breath * .006 + press * .5, slow * .012); pose('chest', -breath * .011 + press * .4, slow * .016, slow * .006); pose('neck', breath * .006 - press * .5 - .02, glance * .4); pose('head', slow * .03 - press * .4 + (Math.abs(glance) > .2 ? -.05 : 0), glance * .75, -glance * .12);
    for (const [side, s] of [['L', 1], ['R', -1]] as const) { const work = Math.sin(t * (s > 0 ? .83 : .67) + s) * .5 + Math.sin(t * (s > 0 ? 1.9 : 1.6)) * .22, push = s < 0 ? soft(reach) : soft(reach) * .35; pose(`arm${side}`, push * .15 + work * .014, s * work * .05 + push * .02 * s, 0); pose(`fore${side}`, -push * .13 + breath * .004, s * work * .035); pose(`hand${side}`, work * .035 - push * .02, s * work * .06); pose(`fingers${side}`, -Math.max(0, Math.sin(t * (s > 0 ? 2.3 : 1.9) + s * 2) ** 3) * .16 - push * .06); }
  };
  const load = async () => {
    const low = detail < .9 ? '-low' : '', [room, figure] = await Promise.all([loadModel(`bridge${low}`), loadModel(`pilot${low}`)]); for (const { root, pieces } of [room, figure]) { pieces.forEach(p => { p.mesh.material = surfaces[p.surface]; p.mesh.frustumCulled = false; }); group.add(root); } figure.root.traverse(o => { if (o instanceof THREE.Bone) { bones.set(o.name, o); rest.set(o.name, o.quaternion.clone()); } });
  };
  const target = new THREE.Color(), sunlight = new THREE.Color('#fff1e0'), beam = new THREE.Color('#9cc4ff'), instrument = new THREE.Color('#79cfff'); let travel = 0;
  return {
    scene, group, load, setNav, setEnvironment: (map: THREE.Texture) => Object.values(surfaces).forEach(m => { if (m instanceof THREE.MeshStandardMaterial) m.envMap = map; }), setDawn: (k: number) => { lit.value = .25 + .75 * k; line.color.copy(lineColor).multiplyScalar(1.25 * (.12 + .88 * k)); warm.color.copy(warmColor).multiplyScalar(1.05 * (.3 + .7 * k)); crown.intensity = 7 * (.3 + .7 * k); },
    /** x, y: where the world stands in the bay. */
    light: (hex: string, rate: number, x: number, y: number) => { tint.value.lerp(target.set(hex).lerp(instrument, .55), rate); target.set(hex).lerp(sunlight, .45); key.color.lerp(target, rate); key.position.x += (x * 5 - key.position.x) * rate; key.position.y += (2 + y * 2.4 - key.position.y) * rate; },
    update: (s: BridgeState) => {
      thrust.value += (s.thrust - thrust.value) * (1 - Math.exp(-s.delta * 4)); warp.value = s.warp; travel += s.delta * (1 + s.warp * 7); animate(s);
      // In the jump, light streams past the bay in slow waves, never in flashes.
      const stream = .5 + .5 * Math.sin(travel * .9) * Math.sin(travel * .37 + 1); key.intensity = (.35 + s.nearness * 1.75) * (1 - s.warp) + s.warp * (1.3 + stream * .8); if (s.warp > .01) key.color.lerp(beam, Math.min(1, s.warp * s.delta * 5)); rim.intensity = 1.3 + s.warp * 2.6 + s.thrust * .7; rim.color.set('#bfe0ff'); desk.intensity = .5 + s.thrust * .35;
      gain.value += ((s.phase > .2 || s.nearness > .2 ? 1 : .55) - gain.value) * Math.min(1, s.delta * 2); course.opacity = .45 * gain.value; orbits.rotation.y = time.value * .06; blades.rotation.x = spin.angle; (panel.material as THREE.MeshBasicMaterial).opacity = .85 * gain.value; const a = time.value * .5; bead.position.set(Math.cos(a) * .18, .09 + Math.sin(a) * .05, Math.sin(a) * .18);
    },
  };
}
export type Bridge = ReturnType<typeof createBridge>;
