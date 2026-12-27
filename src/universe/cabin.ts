import * as THREE from 'three';
import { flowFragment, localVertex } from './glsl';

// The observation deck. The visitor stands on -Z facing a bow window; everything is swept around one arc, as a shipwright would.
const RADIUS = 1.5, CENTRE = .5, SILL = -.34, HEAD = .4, FLOOR = -.64;
type Point = [inward: number, y: number];
function sweep(profile: Point[], reach = 1.75, steps = 72) {
  const position: number[] = [], uv: number[] = [], index: number[] = []; let v = 0;
  // Each facet keeps its own normals, so edges stay machined rather than melted.
  for (let k = 0; k < profile.length - 1; k++) { const base = position.length / 3, length = Math.hypot(profile[k + 1][0] - profile[k][0], profile[k + 1][1] - profile[k][1]); for (let i = 0; i <= steps; i++) { const a = -reach + i / steps * reach * 2; for (const [end, [d, y]] of [profile[k], profile[k + 1]].entries()) { const r = RADIUS - d; position.push(Math.sin(a) * r, y, CENTRE - Math.cos(a) * r); uv.push(i / steps * 12, v + end * length); } } v += length; for (let i = 0; i < steps; i++) { const a = base + i * 2; index.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(index); g.computeVertexNormals(); return g;
}
function brushed() { const c = document.createElement('canvas'); c.width = 256; c.height = 256; const x = c.getContext('2d')!; x.fillStyle = '#8a8a8a'; x.fillRect(0, 0, 256, 256); let s = 11; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 1500; i++) { x.fillStyle = `rgba(${rnd() < .5 ? '255,255,255' : '0,0,0'},${.03 + rnd() * .07})`; x.fillRect(rnd() * 256 - 60, rnd() * 256, 60 + rnd() * 200, 1); } const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, 6); t.anisotropy = 8; return t; }

export function createCabin(environment: THREE.Texture, time: { value: number }, portrait: boolean, detail: number) {
  const scene = new THREE.Scene(), group = new THREE.Group(), grain = brushed(); scene.add(group);
  const standard = (color: string, metalness: number, roughness: number, env = 1) => new THREE.MeshStandardMaterial({ color, metalness, roughness, envMap: environment, envMapIntensity: env, side: THREE.DoubleSide });
  const titanium = standard('#9ba2ab', .95, .42, 1); titanium.roughnessMap = grain; const ceramic = standard('#d3d2ce', 0, .78, .5), graphite = standard('#20242b', .25, .42, 1), floor = standard('#14171c', .5, .24, 1.1), leather = standard('#4a4038', 0, .62, .75);
  const lineColor = new THREE.Color('#d8ecff'), line = new THREE.MeshBasicMaterial({ color: lineColor.clone().multiplyScalar(1.15), side: THREE.DoubleSide }), warmColor = new THREE.Color('#ffd3a1'), warm = new THREE.MeshBasicMaterial({ color: warmColor.clone().multiplyScalar(.95), side: THREE.DoubleSide });
  const running = { uColor: { value: new THREE.Color('#9fd8ff') }, uTime: time, uRepeat: { value: 3 }, uSpeed: { value: .35 }, uBase: { value: 0 } }, run = new THREE.ShaderMaterial({ vertexShader: localVertex, fragmentShader: flowFragment, uniforms: running, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const materials = [titanium, ceramic, graphite, floor, leather], add = (g: THREE.BufferGeometry, m: THREE.Material, parent: THREE.Object3D = group) => { const mesh = new THREE.Mesh(g, m); parent.add(mesh); return mesh; }, steps = Math.round(96 * detail + 24);
  // Sill: lip, light groove, leather-dark desk, metal nose, plinth.
  add(sweep([[-.02, SILL - .012], [.0, SILL], [.02, SILL - .002], [.034, SILL - .014], [.034, SILL - .022]], 1.75, steps), titanium); add(sweep([[.036, SILL - .021], [.044, SILL - .0212]], 1.75, steps), line);
  add(sweep([[.046, SILL - .022], [.05, SILL - .018], [.3, SILL - .062], [.31, SILL - .07]], 1.75, steps), graphite); add(sweep([[.31, SILL - .07], [.324, SILL - .072], [.33, SILL - .08], [.324, SILL - .094], [.3, SILL - .1]], 1.75, steps), titanium); add(sweep([[.3, SILL - .1], [.2, SILL - .14], [.2, FLOOR + .02]], 1.75, steps), graphite); add(sweep([[.201, FLOOR + .03], [.206, FLOOR + .022]], 1.75, steps), warm);
  const pulse = add(sweep([[.17, SILL - .0385], [.174, SILL - .0392]], 1.2, steps), run); pulse.position.y = .0012;
  // Head: a deep reveal, a cove of light, then a pale vaulted ceiling with metal inlays.
  add(sweep([[-.02, HEAD + .012], [0, HEAD], [.03, HEAD + .002], [.05, HEAD + .022]], 1.75, steps), titanium); add(sweep([[.052, HEAD + .026], [.066, HEAD + .034]], 1.75, steps), line);
  add(sweep([[.07, HEAD + .024], [.3, HEAD + .052], [.62, HEAD + .1]], 1.75, steps), ceramic); add(sweep([[.62, HEAD + .1], [.63, HEAD + .094], [.65, HEAD + .097], [.66, HEAD + .105]], 1.75, steps), titanium); add(sweep([[.66, HEAD + .125], [.7, HEAD + .13]], 1.75, steps), warm); add(sweep([[.66, HEAD + .105], [.66, HEAD + .14], [1.05, HEAD + .16], [1.45, HEAD + .17]], 1.75, steps), graphite);
  // Ribs carry the vault from each frame to the crown.
  for (let i = -9; i <= 9; i++) { const a = i * 12.25 * Math.PI / 180, rib = add(new THREE.BoxGeometry(.006, .012, .56), titanium), r = RADIUS - .35; rib.position.set(Math.sin(a) * r, HEAD + .058, CENTRE - Math.cos(a) * r); rib.rotation.set(-.142, -a, 0, 'YXZ'); }
  // Slender frames between the panes, deeper than they are wide.
  const fin = new THREE.Shape(); fin.moveTo(-.007, .045); fin.lineTo(-.0045, -.05); fin.quadraticCurveTo(0, -.056, .0045, -.05); fin.lineTo(.007, .045); const mullion = new THREE.ExtrudeGeometry(fin, { depth: HEAD - SILL + .03, bevelEnabled: false, curveSegments: 5 });
  for (const degrees of portrait ? [-26, 26, -58, 58] : [-24.5, 24.5, -56, 56, -86, 86]) { const a = degrees * Math.PI / 180, m = add(mullion, titanium); m.rotation.set(-Math.PI / 2, 0, 0); const holder = new THREE.Group(); holder.add(m); holder.position.set(Math.sin(a) * RADIUS, SILL - .015, CENTRE - Math.cos(a) * RADIUS); holder.rotation.y = -a; group.add(holder); }
  // Floor: polished, with one inlaid arc of light.
  const deck = add(new THREE.CircleGeometry(3, 64), floor); deck.rotation.x = -Math.PI / 2; deck.position.set(0, FLOOR, CENTRE); const inlay = add(new THREE.RingGeometry(.92, .926, 128), warm); inlay.rotation.x = -Math.PI / 2; inlay.position.set(0, FLOOR + .002, CENTRE);
  // Two lounge chairs turned to the view.
  const side = new THREE.Shape(); side.moveTo(-.16, .15); side.bezierCurveTo(-.05, .115, .04, .1, .1, .13); side.bezierCurveTo(.15, .17, .185, .28, .215, .4); side.lineTo(.243, .392); side.bezierCurveTo(.215, .25, .18, .135, .12, .092); side.bezierCurveTo(.04, .06, -.06, .075, -.165, .118); side.closePath();
  const chair = new THREE.ExtrudeGeometry(side, { depth: .2, bevelEnabled: true, bevelSize: .014, bevelThickness: .03, bevelSegments: 5, curveSegments: 18 }); chair.translate(0, 0, -.1); chair.computeVertexNormals();
  if (!portrait) for (const [x, z, turn] of [[-.78, .02, .3], [.78, .02, -.3]]) { const seat = new THREE.Group(); add(chair, leather, seat).rotation.y = -Math.PI / 2; const stem = add(new THREE.CylinderGeometry(.012, .012, .1, 16), titanium, seat); stem.position.y = .05; const foot = add(new THREE.CylinderGeometry(.09, .095, .008, 40), titanium, seat); foot.position.y = .004; seat.position.set(x, FLOOR, z); seat.rotation.y = turn; group.add(seat); }
  // The planet outside is the main lamp of the room.
  const room = new THREE.PointLight('#ffe3c4', 1.5, 6, 1.3), outside = new THREE.PointLight('#9fc8ff', .32, 4, 1.4), fill = new THREE.HemisphereLight('#c8d8ea', '#2a221a', .75); room.position.set(0, .3, .95); group.add(room); outside.position.set(.4, .02, -1.3); group.add(outside); scene.add(fill);
  const tint = new THREE.Color(), sunlight = new THREE.Color('#ffe6c4');
  return { scene, group, setEnvironment: (map: THREE.Texture) => materials.forEach(m => { m.envMap = map; }), light: (hex: string, rate: number) => { outside.color.lerp(tint.set(hex), rate); }, /** 0 while the star is hidden behind the world, 1 once it is clear of the horizon. */
    setSun: (k: number) => { outside.intensity = .32 + k * 2.6; outside.color.lerp(sunlight, k * .85); outside.position.set(.4 - k * .1, .02 + k * .16, -1.3); fill.intensity = .75 * (1 - k * .15); }, setDawn: (k: number) => { line.color.copy(lineColor).multiplyScalar(1.15 * (.12 + .88 * k)); warm.color.copy(warmColor).multiplyScalar(.95 * (.3 + .7 * k)); room.intensity = 1.5 * (.4 + .6 * k); }, setTravel: (speed: number) => { running.uBase.value = speed * .25; running.uSpeed.value = .35; pulse.visible = speed > .01; run.opacity = speed; }, dispose: () => grain.dispose() };
}
export type Cabin = ReturnType<typeof createCabin>;
