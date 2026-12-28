// Modelling kit for the Odyssey: lofts, sweeps, ray-traced ambient occlusion, and compressed GLB export.
// Everything here runs offline (node scripts/forge/index.mjs); the site only downloads the result.
import * as THREE from 'three';
import { mergeVertices, toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';
import { writeFileSync } from 'node:fs';

export { THREE };
export const lerp = THREE.MathUtils.lerp, clamp = THREE.MathUtils.clamp, smooth = THREE.MathUtils.smoothstep;
export const random = seed => () => { seed = seed + 0x6d2b79f5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

/** Skins closed sections placed along a path. `at(t)` gives { p, x, y, w, h, n }: centre, two axes, half sizes, squareness. */
export function skin(stops, around, at, { tile = 1, caps = true } = {}) {
  const position = [], uv = [], index = []; let run = 0, last = null;
  stops.forEach((t, i) => {
    const s = at(t), n = s.n ?? 2; if (last) run += last.distanceTo(s.p); last = s.p.clone(); let girth = 0, before = null;
    for (let j = 0; j <= around; j++) { const a = j / around * Math.PI * 2, c = Math.cos(a), k = Math.sin(a), u = Math.sign(c) * Math.abs(c) ** (2 / n) * s.w, v = Math.sign(k) * Math.abs(k) ** (2 / n) * (k < 0 && s.low !== undefined ? s.low : s.h), q = s.p.clone().addScaledVector(s.x, u).addScaledVector(s.y, v); if (before) girth += before.distanceTo(q); before = q; position.push(q.x, q.y, q.z); uv.push(girth / tile, run / tile); }
    if (i) for (let j = 0; j < around; j++) { const a = (i - 1) * (around + 1) + j, b = a + around + 1; index.push(a, a + 1, b, b, a + 1, b + 1); }
  });
  if (caps) for (const [row, flip] of [[0, true], [stops.length - 1, false]]) { const s = at(stops[row]), c = position.length / 3; position.push(s.p.x, s.p.y, s.p.z); uv.push(0, 0); for (let j = 0; j < around; j++) { const a = row * (around + 1) + j; flip ? index.push(c, a + 1, a) : index.push(c, a, a + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(index);
  // Wind outwards whatever the axes given.
  const m = at(stops[stops.length >> 1]), z = at(stops[Math.min(stops.length - 1, (stops.length >> 1) + 1)]).p.clone().sub(m.p); if (m.x.clone().cross(m.y).dot(z) < 0) flipFaces(g); return g;
}
export function flipFaces(g) { const i = g.index.array; for (let k = 0; k < i.length; k += 3) { const a = i[k]; i[k] = i[k + 1]; i[k + 1] = a; } return g; }
export const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1), v3 = (x, y, z) => new THREE.Vector3(x, y, z);
/** Straight hull along z. */
export const hull = (stops, around, at, o) => skin(stops, around, t => { const s = at(t); return { ...s, p: v3(s.cx ?? 0, s.cy ?? 0, s.z), x: X, y: Y }; }, o);
/** Evenly spaced stops with machined grooves: at each groove the skin dips by `depth`. */
export function grooved(from, to, steps, grooves, width) { const list = Array.from({ length: steps + 1 }, (_, i) => lerp(from, to, i / steps)); grooves.forEach(g => list.push(g - width, g - width * .6, g + width * .6, g + width)); return [...new Set(list.filter(t => t >= from && t <= to))].sort((a, b) => a - b); }
export const dip = (t, grooves, width, depth) => grooves.some(g => Math.abs(t - g) < width * .8) ? depth : 0;
export const box = (w, h, d, bevel = 0) => { if (!bevel) return new THREE.BoxGeometry(w, h, d); const s = new THREE.Shape(), a = w / 2 - bevel, b = h / 2 - bevel; s.moveTo(-a, -b); s.lineTo(a, -b); s.lineTo(a, b); s.lineTo(-a, b); s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: d - bevel * 2, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 1 }); g.translate(0, 0, -(d - bevel * 2) / 2); return g; };
export const tube = (points, radius, along = 40, around = 6, closed = false) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points, closed), along, radius, around, closed);
export const strut = (a, b, r, around = 6) => { const g = new THREE.CylinderGeometry(r, r, a.distanceTo(b), around, 1), m = new THREE.Matrix4().compose(a.clone().lerp(b, .5), new THREE.Quaternion().setFromUnitVectors(Y, b.clone().sub(a).normalize()), v3(1, 1, 1)); return g.applyMatrix4(m); };
export const place = (g, p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1]) => g.applyMatrix4(new THREE.Matrix4().compose(v3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), v3(...s)));

export class Model {
  parts = new Map();
  /** part = moving group, material = surface; tint multiplies the surface colour. */
  add(part, material, geometry, { tint = [1, 1, 1], crease = .6, smooth: keep = false } = {}) {
    let g = geometry; if (!g.getAttribute('uv')) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.getAttribute('position').count * 2), 2));
    for (const name of Object.keys(g.attributes)) if (!['position', 'uv', 'normal'].includes(name)) g.deleteAttribute(name);
    if (!keep) { g.deleteAttribute('normal'); if (!g.index) g = mergeVertices(g, 1e-5); g = mergeVertices(toCreasedNormals(g, crease), 1e-5); }
    const key = `${part}/${material}`; if (!this.parts.has(key)) this.parts.set(key, []); this.parts.get(key).push({ g, tint }); return this;
  }
  merged() {
    return [...this.parts].map(([key, list]) => { const position = [], normal = [], uv = [], color = [], index = []; let base = 0;
      for (const { g, tint } of list) { const p = g.getAttribute('position'), n = g.getAttribute('normal'), u = g.getAttribute('uv'), i = g.index.array; for (let k = 0; k < p.count; k++) { position.push(p.getX(k), p.getY(k), p.getZ(k)); normal.push(n.getX(k), n.getY(k), n.getZ(k)); uv.push(u.getX(k), u.getY(k)); tint.each ? color.push(tint.each[k * 3], tint.each[k * 3 + 1], tint.each[k * 3 + 2], 1) : color.push(...tint, 1); } for (let k = 0; k < i.length; k++) index.push(i[k] + base); base += p.count; }
      const [part, material] = key.split('/'); return { part, material, position: Float32Array.from(position), normal: Float32Array.from(normal), uv: Float32Array.from(uv), color: Float32Array.from(color), index: Uint32Array.from(index) }; });
  }
}

/** Spends triangles where the shape needs them: `keep` is the share wanted, `error` the largest drift allowed, in model units. */
export async function simplify(meshes, only, keep, error) {
  await MeshoptSimplifier.ready; for (const m of meshes) { if (!only.includes(m.material) || m.index.length < 3000) continue; const n = m.position.length / 3, extra = new Float32Array(n * 6); for (let i = 0; i < n; i++) { extra.set(m.normal.subarray(i * 3, i * 3 + 3), i * 6); extra.set(m.color.subarray(i * 4, i * 4 + 3), i * 6 + 3); }
    const size = MeshoptSimplifier.getScale(m.position, 3), [index] = MeshoptSimplifier.simplifyWithAttributes(m.index, m.position, 3, extra, 6, [.35, .35, .35, .4, .4, .4], null, Math.floor(m.index.length / 3 * keep) * 3, error / size, ['Prune']); const used = new Int32Array(n).fill(-1); let count = 0; for (const i of index) if (used[i] < 0) used[i] = count++;
    for (const [name, width] of [['position', 3], ['normal', 3], ['uv', 2], ['color', 4]]) { const from = m[name], to = new Float32Array(count * width); for (let i = 0; i < n; i++) if (used[i] >= 0) for (let k = 0; k < width; k++) to[used[i] * width + k] = from[i * width + k]; m[name] = to; } m.index = Uint32Array.from(index, i => used[i]); }
}

// ---- Ambient occlusion ----------------------------------------------------------------------------------------------
export function buildTree(tris) {
  const n = tris.length / 9, order = Uint32Array.from({ length: n }, (_, i) => i), centre = new Float32Array(n * 3); for (let i = 0; i < n; i++) for (let a = 0; a < 3; a++) centre[i * 3 + a] = (tris[i * 9 + a] + tris[i * 9 + 3 + a] + tris[i * 9 + 6 + a]) / 3;
  const nodes = []; const make = (from, to) => { const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let k = from; k < to; k++) for (let c = 0; c < 9; c++) { const v = tris[order[k] * 9 + c], a = c % 3; if (v < lo[a]) lo[a] = v; if (v > hi[a]) hi[a] = v; } const id = nodes.length; nodes.push({ lo, hi, from, to, left: -1, right: -1 }); if (to - from > 6) { const d = [0, 1, 2].map(a => hi[a] - lo[a]), axis = d.indexOf(Math.max(...d)), sorted = order.slice(from, to).sort((x, y) => centre[x * 3 + axis] - centre[y * 3 + axis]); order.set(sorted, from); const mid = (from + to) >> 1; nodes[id].left = make(from, mid); nodes[id].right = make(mid, to); } return id; }; make(0, n);
  const packed = new Float32Array(nodes.length * 6), links = new Int32Array(nodes.length * 4); nodes.forEach((k, i) => { packed.set([...k.lo, ...k.hi], i * 6); links.set([k.left, k.right, k.from, k.to], i * 4); }); return { packed, links, order, tris };
}
const stack = new Int32Array(128);
/** Distance to the first surface hit, or `far`. */
export function cast({ packed, links, order, tris }, ox, oy, oz, dx, dy, dz, far) {
  const ix = 1 / dx, iy = 1 / dy, iz = 1 / dz; let top = 0, best = far; stack[top++] = 0;
  while (top) { const id = stack[--top], b = id * 6; let t1 = (packed[b] - ox) * ix, t2 = (packed[b + 3] - ox) * ix, lo = Math.min(t1, t2), hi = Math.max(t1, t2); t1 = (packed[b + 1] - oy) * iy; t2 = (packed[b + 4] - oy) * iy; lo = Math.max(lo, Math.min(t1, t2)); hi = Math.min(hi, Math.max(t1, t2)); t1 = (packed[b + 2] - oz) * iz; t2 = (packed[b + 5] - oz) * iz; lo = Math.max(lo, Math.min(t1, t2)); hi = Math.min(hi, Math.max(t1, t2)); if (hi < 0 || lo > hi || lo > best) continue;
    const l = id * 4; if (links[l] >= 0) { stack[top++] = links[l]; stack[top++] = links[l + 1]; continue; }
    for (let k = links[l + 2]; k < links[l + 3]; k++) { const t = order[k] * 9, ax = tris[t], ay = tris[t + 1], az = tris[t + 2], ex = tris[t + 3] - ax, ey = tris[t + 4] - ay, ez = tris[t + 5] - az, fx = tris[t + 6] - ax, fy = tris[t + 7] - ay, fz = tris[t + 8] - az, px = dy * fz - dz * fy, py = dz * fx - dx * fz, pz = dx * fy - dy * fx, det = ex * px + ey * py + ez * pz; if (Math.abs(det) < 1e-12) continue; const inv = 1 / det, sx = ox - ax, sy = oy - ay, sz = oz - az, u = (sx * px + sy * py + sz * pz) * inv; if (u < 0 || u > 1) continue; const qx = sy * ez - sz * ey, qy = sz * ex - sx * ez, qz = sx * ey - sy * ex, v = (dx * qx + dy * qy + dz * qz) * inv; if (v < 0 || u + v > 1) continue; const d = (fx * qx + fy * qy + fz * qz) * inv; if (d > 1e-5 && d < best) best = d; } }
  return best;
}
/** Writes occlusion into colour alpha. `group` returns which parts can shade each other. */
export function occlude(meshes, { reach, rays = 40, lift = reach * .004, group = () => 0, skip = () => false, extra = [] }) {
  const sets = new Map(); meshes.forEach(m => { const g = group(m); if (!sets.has(g)) sets.set(g, []); sets.get(g).push(m); }); const golden = Math.PI * (3 - Math.sqrt(5));
  for (const [, list] of sets) { const soup = []; for (const m of [...list, ...extra]) if (!skip(m)) for (const i of m.index) soup.push(m.position[i * 3], m.position[i * 3 + 1], m.position[i * 3 + 2]); const tree = buildTree(Float32Array.from(soup)), t = v3(0, 0, 0), b = v3(0, 0, 0), n = v3(0, 0, 0);
    for (const m of list) { if (skip(m)) continue; for (let i = 0; i < m.position.length / 3; i++) { n.set(m.normal[i * 3], m.normal[i * 3 + 1], m.normal[i * 3 + 2]); t.set(Math.abs(n.y) < .9 ? 0 : 1, Math.abs(n.y) < .9 ? 1 : 0, 0).cross(n).normalize(); b.copy(n).cross(t); let open = 0; const spin = (i * .61803) % 1 * 6.283; for (let k = 0; k < rays; k++) { const r = Math.sqrt((k + .5) / rays), a = k * golden + spin, h = Math.sqrt(1 - r * r), c = Math.cos(a) * r, s = Math.sin(a) * r, d = cast(tree, m.position[i * 3] + n.x * lift, m.position[i * 3 + 1] + n.y * lift, m.position[i * 3 + 2] + n.z * lift, t.x * c + b.x * s + n.x * h + 1e-7, t.y * c + b.y * s + n.y * h + 1e-7, t.z * c + b.z * s + n.z * h + 1e-7, reach); open += d >= reach ? 1 : (d / reach) ** .8; } m.color[i * 4 + 3] = open / rays; } } }
}

// ---- GLB ------------------------------------------------------------------------------------------------------------
/** Standard glTF: 16-bit positions, 8-bit normals, occlusion in colour alpha, Meshopt compression. UVs are integers, 1024 to a tile. */
export async function save(name, meshes, rig) {
  await MeshoptEncoder.ready; const chunks = [], views = [], accessors = [], nodes = [], list = [], materials = []; let offset = 0, raw = 0;
  const view = (array, count, stride, mode) => { const source = new Uint8Array(array.buffer, array.byteOffset, count * stride), packed = MeshoptEncoder.encodeGltfBuffer(source, count, stride, mode); raw += source.length; views.push({ buffer: 1, byteOffset: raw - source.length, byteLength: source.length, ...(mode === 'ATTRIBUTES' ? { byteStride: stride } : {}), extensions: { EXT_meshopt_compression: { buffer: 0, byteOffset: offset, byteLength: packed.length, byteStride: stride, mode, count } } }); const pad = (4 - packed.length % 4) % 4; chunks.push(Buffer.from(packed), Buffer.alloc(pad)); offset += packed.length + pad; raw += (4 - raw % 4) % 4; return views.length - 1; };
  const accessor = a => accessors.push(a) - 1, frames = new Map();
  for (const m of meshes) {
    const count = m.position.length / 3, lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; m.position.forEach((v, i) => { const a = i % 3; lo[a] = Math.min(lo[a], v); hi[a] = Math.max(hi[a], v); }); const size = Math.max(...hi.map((h, a) => h - lo[a])) || 1;
    const index = m.index.slice(), [remap, used] = MeshoptEncoder.reorderMesh(index, true, true), put = (T, width, fill) => { const out = new T(used * width); for (let i = 0; i < count; i++) if (remap[i] !== 0xffffffff) fill(out, remap[i] * width, i); return out; };
    const p = put(Uint16Array, 4, (o, k, i) => { for (let a = 0; a < 3; a++) o[k + a] = Math.round((m.position[i * 3 + a] - lo[a]) / size * 65535); }), n = put(Int8Array, 4, (o, k, i) => { for (let a = 0; a < 3; a++) o[k + a] = Math.round(m.normal[i * 3 + a] * 127); }), c = put(Uint8Array, 4, (o, k, i) => { for (let a = 0; a < 4; a++) o[k + a] = Math.round(clamp(m.color[i * 4 + a], 0, 1) * 255); }), u = put(Int16Array, 2, (o, k, i) => { for (let a = 0; a < 2; a++) o[k + a] = clamp(Math.round(m.uv[i * 2 + a] * 1024), -32768, 32767); });
    const top = [0, 0, 0]; for (let i = 0; i < used; i++) for (let a = 0; a < 3; a++) top[a] = Math.max(top[a], p[i * 4 + a]);
    const attributes = { POSITION: accessor({ bufferView: view(p, used, 8, 'ATTRIBUTES'), componentType: 5123, normalized: true, count: used, type: 'VEC3', min: [0, 0, 0], max: top }), NORMAL: accessor({ bufferView: view(n, used, 4, 'ATTRIBUTES'), componentType: 5120, normalized: true, count: used, type: 'VEC3' }), COLOR_0: accessor({ bufferView: view(c, used, 4, 'ATTRIBUTES'), componentType: 5121, normalized: true, count: used, type: 'VEC4' }), TEXCOORD_0: accessor({ bufferView: view(u, used, 4, 'ATTRIBUTES'), componentType: 5122, count: used, type: 'VEC2' }) };
    if (m.bones) { attributes.JOINTS_0 = accessor({ bufferView: view(put(Uint8Array, 4, (o, k, i) => { for (let a = 0; a < 4; a++) o[k + a] = m.bones[i * 4 + a]; }), used, 4, 'ATTRIBUTES'), componentType: 5121, count: used, type: 'VEC4' }); attributes.WEIGHTS_0 = accessor({ bufferView: view(put(Uint8Array, 4, (o, k, i) => { let left = 255; for (let a = 3; a > 0; a--) { o[k + a] = Math.round(m.weights[i * 4 + a] * 255); left -= o[k + a]; } o[k] = left; }), used, 4, 'ATTRIBUTES'), componentType: 5121, normalized: true, count: used, type: 'VEC4' }); }
    const wide = used > 65535, ids = wide ? index : Uint16Array.from(index), indices = accessor({ bufferView: view(ids, ids.length, wide ? 4 : 2, 'TRIANGLES'), componentType: wide ? 5125 : 5123, count: ids.length, type: 'SCALAR' });
    let material = materials.findIndex(x => x.name === m.material); if (material < 0) material = materials.push({ name: m.material }) - 1; list.push({ name: `${m.part}/${m.material}`, primitives: [{ attributes, indices, material }] }); frames.set(list.length - 1, { lo, size });
  }
  const document = { asset: { version: '2.0', generator: 'scripts/forge' }, extensionsUsed: ['KHR_mesh_quantization', 'EXT_meshopt_compression'], extensionsRequired: ['KHR_mesh_quantization', 'EXT_meshopt_compression'], scene: 0, scenes: [{ nodes: [] }], nodes, meshes: list, materials, accessors, bufferViews: views, skins: [] };
  // Skinned meshes ignore their node, so the packing scale goes into the inverse bind matrices instead.
  if (rig) { rig.forEach(({ name: bone, parent, at }) => { const from = parent < 0 ? [0, 0, 0] : rig[parent].at; nodes.push({ name: bone, translation: at.map((v, a) => v - from[a]) }); if (parent >= 0) (nodes[parent].children ??= []).push(nodes.length - 1); }); document.scenes[0].nodes.push(0); }
  list.forEach((mesh, i) => { const { lo, size } = frames.get(i), node = { name: mesh.name, mesh: i }; if (rig) { const m = new Float32Array(rig.length * 16); rig.forEach(({ at }, b) => m.set([size, 0, 0, 0, 0, size, 0, 0, 0, 0, size, 0, lo[0] - at[0], lo[1] - at[1], lo[2] - at[2], 1], b * 16)); document.skins.push({ joints: rig.map((_, b) => b), inverseBindMatrices: accessor({ bufferView: view(m, rig.length, 64, 'ATTRIBUTES'), componentType: 5126, count: rig.length, type: 'MAT4' }) }); delete views.at(-1).byteStride; node.skin = i; } else { node.translation = lo; node.scale = [size, size, size]; } document.scenes[0].nodes.push(nodes.push(node) - 1); });
  if (!rig) delete document.skins; const bin = Buffer.concat(chunks); document.buffers = [{ byteLength: bin.length }, { byteLength: raw, extensions: { EXT_meshopt_compression: { fallback: true } } }];
  let json = Buffer.from(JSON.stringify(document)); json = Buffer.concat([json, Buffer.alloc((4 - json.length % 4) % 4, 32)]); const head = Buffer.alloc(20), mid = Buffer.alloc(8); head.write('glTF'); head.writeUInt32LE(2, 4); head.writeUInt32LE(28 + json.length + bin.length, 8); head.writeUInt32LE(json.length, 12); head.write('JSON', 16); mid.writeUInt32LE(bin.length, 0); mid.write('BIN\0', 4);
  const file = Buffer.concat([head, json, mid, bin]); writeFileSync(`public/universe/models/${name}.glb`, file); console.log(`${name}.glb: ${meshes.reduce((s, m) => s + m.index.length / 3, 0) | 0} triangles, ${(file.length / 1024).toFixed(0)} KB (${(raw / 1024).toFixed(0)} KB unpacked)`);
}
