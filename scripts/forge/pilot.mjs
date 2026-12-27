// The pilot: an original figure, sculpted as a distance field in the seated pose, then skinned to a small skeleton.
// Metres. The seat stands at the origin, the pilot faces -Z, the deck is y = 0.
import { clamp, lerp, occlude, save, smooth, v3 } from './kit.mjs';
import { fbm } from './rocks.mjs';

const len = (x, y, z) => Math.sqrt(x * x + y * y + z * z);
/** Smooth union: flesh and cloth blend instead of meeting at a line. */
const join = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25; };
const carve = (a, b, k) => -join(-a, b, k);
/** A limb whose radius changes from one end to the other. */
const limb = (p, a, b, ra, rb) => { const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], px = p[0] - a[0], py = p[1] - a[1], pz = p[2] - a[2], t = clamp((px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz), 0, 1); return len(px - bx * t, py - by * t, pz - bz * t) - lerp(ra, rb, t); };
const ball = (p, c, r) => { const x = (p[0] - c[0]) / r[0], y = (p[1] - c[1]) / r[1], z = (p[2] - c[2]) / r[2], k = len(x, y, z), g = len(x / r[0], y / r[1], z / r[2]); return g ? k * (k - 1) / g : -Math.min(...r); };
const mirror = p => [Math.abs(p[0]), p[1], p[2]];

// ---- Joints, shared by the sculpture, the skeleton and the animation ------------------------------------------------
const J = { hip: [0, .6, .07], waist: [0, .74, .1], chest: [0, .93, .105], neck: [0, 1.115, .075], head: [0, 1.19, .06], shoulder: [.178, 1.055, .085], elbow: [.262, .82, -.02], wrist: [.215, .846, -.262], knuckle: [.205, .838, -.352], tip: [.2, .815, -.43] };
const side = (p, s) => [p[0] * s, p[1], p[2]];
const bones = [['root', null, J.hip, J.waist], ['spine', 'root', J.waist, J.chest], ['chest', 'spine', J.chest, J.neck], ['neck', 'chest', J.neck, J.head], ['head', 'neck', J.head, [0, 1.36, .05]]];
for (const [n, s] of [['L', -1], ['R', 1]]) bones.push([`arm${n}`, 'chest', side(J.shoulder, s), side(J.elbow, s)], [`fore${n}`, `arm${n}`, side(J.elbow, s), side(J.wrist, s)], [`hand${n}`, `fore${n}`, side(J.wrist, s), side(J.knuckle, s)], [`fingers${n}`, `hand${n}`, side(J.knuckle, s), side(J.tip, s)]);

// ---- Sculpture ------------------------------------------------------------------------------------------------------
function suit(p) {
  const q = mirror(p); let d = ball(p, [0, .62, .075], [.172, .118, .135]);
  d = join(d, ball(p, [0, .77, .098], [.135, .15, .098]), .09); d = join(d, ball(p, [0, .95, .1], [.165, .165, .112]), .08);
  d = join(d, ball(q, [.085, .985, .135], [.095, .115, .07]), .05); d = join(d, limb(q, [.03, 1.095, .082], [.165, 1.062, .085], .05, .058), .055);
  d = join(d, ball(q, [.182, 1.045, .085], [.066, .07, .066]), .045);
  // Arms: deltoid, biceps, forearm tapering to the cuff.
  d = join(d, limb(q, J.shoulder, J.elbow, .056, .044), .035); d = join(d, ball(q, [.212, .955, .045], [.05, .075, .052]), .03); d = join(d, limb(q, J.elbow, [.236, .838, -.13], .046, .043), .03); d = join(d, limb(q, [.236, .838, -.13], [.219, .846, -.236], .043, .031), .03);
  // Legs, bent at the knee.
  d = join(d, limb(q, [.09, .59, .03], [.115, .605, -.38], .088, .062), .06); d = join(d, limb(q, [.115, .6, -.385], [.115, .17, -.43], .06, .042), .035);
  // Cloth: broad folds where the body bends, a tailored back, raised seams.
  const bend = Math.exp(-(((q[0] - .255) / .05) ** 2 + ((p[1] - .83) / .05) ** 2 + ((p[2] + .01) / .06) ** 2)) + .7 * Math.exp(-(((q[0] - .15) / .05) ** 2 + ((p[1] - .97) / .06) ** 2 + ((p[2] - .06) / .08) ** 2)) + .6 * Math.exp(-(((p[1] - .7) / .05) ** 2)) * (Math.abs(p[0]) < .2 ? 1 : 0);
  d += fbm(p[0] * 13, p[1] * 26 + p[2] * 8, p[2] * 13, 2) * .009 * bend + fbm(p[0] * 7, p[1] * 7, p[2] * 7, 2) * .0025;
  if (p[2] > .1 && q[0] < .15) { d += .0035 * Math.exp(-(((q[0] - .001) / .0055) ** 2)) + .003 * Math.exp(-(((p[1] - .985 - q[0] * .38) / .0055) ** 2)); d -= .006 * smooth(q[0], .055, .06) * (1 - smooth(q[0], .1, .105)) * smooth(p[1], .78, .8) * (1 - smooth(p[1], .94, .96)); }
  for (const y of [1.005, .905]) if (q[0] > .15 && p[2] > -.03) d -= .0028 * Math.exp(-((((p[1] - y) + (p[2] - .06) * .35) / .008) ** 4)); return d;
}
const collar = p => { const r = Math.hypot(p[0], (p[2] - .078) * 1.02), y = p[1] - (1.128 - (p[2] - .078) * -.16); return Math.max(Math.abs(r - .0635 - y * .06) - .0065, Math.abs(y) - .021) - .003; };
const boots = p => { const q = mirror(p); let d = limb(q, [.115, .21, -.43], [.115, .07, -.425], .05, .05); d = join(d, limb(q, [.115, .052, -.41], [.12, .042, -.56], .05, .037), .03); return Math.max(d, -p[1] + .004); };
function skinHead(p) {
  const q = mirror(p); let d = ball(p, [0, 1.312, .066], [.0745, .088, .094]); d = join(d, ball(p, [0, 1.262, .01], [.058, .07, .064]), .045); d = join(d, ball(p, [0, 1.217, -.012], [.034, .024, .036]), .035);
  // Jaw, cheekbones, brow, nose, mouth: enough to hold a three-quarter view.
  d = join(d, limb(q, [.05, 1.248, .038], [.018, 1.212, -.02], .019, .015), .025); d = join(d, ball(q, [.043, 1.281, -.024], [.02, .016, .02]), .025); d = join(d, limb(q, [.008, 1.317, -.05], [.043, 1.316, -.03], .009, .009), .018); d = join(d, limb(p, [0, 1.31, -.053], [0, 1.272, -.069], .007, .0098), .013); d = join(d, ball(q, [.009, 1.267, -.058], [.008, .0065, .009]), .008);
  d = carve(d, ball(q, [.031, 1.299, -.057], [.018, .0115, .014]), .012); d = join(d, ball(q, [.031, 1.299, -.0385], [.0125, .0115, .0125]), .004); d = join(d, ball(p, [0, 1.245, -.052], [.022, .0052, .011]), .007); d = join(d, ball(p, [0, 1.2375, -.0505], [.019, .0058, .011]), .006);
  // Ears.
  { const x = q[0] - .0745, y = p[1] - 1.291, z = p[2] - .062; let e = ball([x - (z + .01) * .35, y, z], [0, 0, 0], [.0085, .031, .0185]); e = carve(e, ball([x - .008 - (z + .01) * .35, y - .002, z + .002], [0, 0, 0], [.0065, .02, .0105]), .006); d = join(d, e, .008); }
  // Neck, with the two muscles that turn the head.
  d = join(d, limb(p, [0, 1.235, .064], [0, 1.09, .083], .047, .054), .03); d = join(d, limb(q, [.052, 1.262, .068], [.017, 1.118, .038], .012, .0125), .022); return d;
}
const knot = [0, 1.327, .184];
function hair(p) {
  const q = mirror(p), x = p[0], y = p[1] - 1.318, z = p[2] - .068; let d = ball(p, [0, 1.319, .07], [.0868, .0978, .1055]);
  // Hairline: above the brow, round the ears, down to the nape.
  const line = (-.03 - p[2]) + (1.352 - p[1]) * .55 - smooth(p[1], 1.36, 1.4) * .04, ear = ball(q, [.082, 1.284, .054], [.03, .04, .031]), nape = 1.238 + (p[2] < .1 ? (.1 - p[2]) * .55 : 0) - p[1]; d = carve(d, -line, .01); d = carve(d, ear, .012); d = Math.max(d, nape);
  // Strands drawn back to the knot, then coiled around it.
  const a = Math.atan2(y - .012, x), back = smooth(z, -.09, .1); d += (Math.sin(a * 46 + fbm(x * 22, y * 22, z * 14, 2) * 5) * .0009 + Math.sin(a * 17 + z * 9) * .0013) * (.35 + back * .65);
  const kx = p[0] - knot[0], ky = p[1] - knot[1], kz = p[2] - knot[2]; let bun = ball(p, knot, [.0385, .0375, .0335]); const turn = Math.atan2(ky, kx), r = Math.hypot(kx, ky); bun += Math.sin(turn * 2 + r * 330) * .0021 * smooth(r, .002, .012) + Math.sin(turn * 9 + r * 200 + kz * 120) * .0007; d = join(d, bun, .008); return d;
}
const band = p => { const y = p[1] - knot[1], x = p[0], r = Math.hypot(x, y); return Math.hypot(r - .0335, p[2] - .1625) - .0042; };
function hand(p) {
  // Works for the right hand; the left is its mirror. Palm down, resting on the glass.
  const q = [Math.abs(p[0]), p[1], p[2]]; let d = limb(q, [.217, .846, -.235], [.214, .844, -.285], .0255, .024); d = join(d, ball(q, [.209, .84, -.32], [.0395, .0165, .047]), .022);
  const roots = [[.18, .842, -.355], [.1985, .845, -.362], [.217, .843, -.359], [.2335, .839, -.35]], reach = [.036, .041, .038, .03], fan = [-.17, -.05, .06, .19];
  roots.forEach((r, i) => { const l = reach[i], a = [r[0] + Math.sin(fan[i]) * l, r[1] + .002, r[2] - Math.cos(fan[i]) * l], b = [a[0] + Math.sin(fan[i]) * l * .62, a[1] - .0115, a[2] - Math.cos(fan[i]) * l * .58], c = [b[0] + Math.sin(fan[i]) * l * .34, b[1] - .0125, b[2] - Math.cos(fan[i]) * l * .32], w = [.0091, .0095, .0089, .0079][i]; d = join(d, limb(q, [r[0], r[1] - .003, r[2] + .025], r, .012, w * 1.08), .012); let f = limb(q, r, a, w * 1.03, w * .97); f = join(f, limb(q, a, b, w * .97, w * .88), .004); f = join(f, limb(q, b, c, w * .88, w * .76), .003); d = join(d, f, .007); });
  let t = limb(q, [.188, .836, -.292], [.163, .834, -.325], .0165, .0118); t = join(t, limb(q, [.163, .834, -.325], [.1535, .824, -.357], .0112, .0092), .005); return join(d, t, .014);
}
const cuffs = p => { const q = mirror(p), a = [.2205, .8462, -.226], b = [.2175, .8462, -.246], t = (p[2] - a[2]) / (b[2] - a[2]), cx = lerp(a[0], b[0], t), r = Math.hypot(q[0] - cx, p[1] - .8462); return Math.max(Math.abs(r - .0325) - .004, Math.abs(p[2] + .236) - .011) - .0022; };
const piping = p => { const q = mirror(p); return Math.max(Math.abs(suit(p)) - .0028, Math.abs(p[1] - 1.0 - (q[0] - .02) * .52) - .0032, .14 - p[2] + (q[0] > .125 ? 1 : 0), .028 - q[0]); };

// ---- Surface nets: one vertex per crossed cell, placed where the surface really is ----------------------------------
function mesh(field, lo, hi, step) {
  const n = lo.map((v, a) => Math.ceil((hi[a] - v) / step) + 1), at = (i, j, k) => i + n[0] * (j + n[1] * k), value = new Float32Array(n[0] * n[1] * n[2]), p = [0, 0, 0];
  for (let k = 0; k < n[2]; k++) for (let j = 0; j < n[1]; j++) for (let i = 0; i < n[0]; i++) { p[0] = lo[0] + i * step; p[1] = lo[1] + j * step; p[2] = lo[2] + k * step; value[at(i, j, k)] = field(p); }
  const cell = new Int32Array(value.length).fill(-1), position = [], index = [], corners = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]], edges = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  for (let k = 0; k < n[2] - 1; k++) for (let j = 0; j < n[1] - 1; j++) for (let i = 0; i < n[0] - 1; i++) { const v = corners.map(c => value[at(i + c[0], j + c[1], k + c[2])]), inside = v.filter(x => x < 0).length; if (!inside || inside === 8) continue; let x = 0, y = 0, z = 0, c = 0; for (const [a, b] of edges) if (v[a] < 0 !== v[b] < 0) { const t = v[a] / (v[a] - v[b]); x += lerp(corners[a][0], corners[b][0], t); y += lerp(corners[a][1], corners[b][1], t); z += lerp(corners[a][2], corners[b][2], t); c++; } cell[at(i, j, k)] = position.length / 3; position.push(lo[0] + (i + x / c) * step, lo[1] + (j + y / c) * step, lo[2] + (k + z / c) * step); }
  const quad = (a, b, c, d, flip) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; flip ? index.push(a, c, b, a, d, c) : index.push(a, b, c, a, c, d); };
  for (let k = 1; k < n[2] - 1; k++) for (let j = 1; j < n[1] - 1; j++) for (let i = 1; i < n[0] - 1; i++) { const s = value[at(i, j, k)] < 0; if (s !== value[at(i + 1, j, k)] < 0) quad(cell[at(i, j - 1, k - 1)], cell[at(i, j, k - 1)], cell[at(i, j, k)], cell[at(i, j - 1, k)], !s); if (s !== value[at(i, j + 1, k)] < 0) quad(cell[at(i - 1, j, k - 1)], cell[at(i - 1, j, k)], cell[at(i, j, k)], cell[at(i, j, k - 1)], !s); if (s !== value[at(i, j, k + 1)] < 0) quad(cell[at(i - 1, j - 1, k)], cell[at(i, j - 1, k)], cell[at(i, j, k)], cell[at(i - 1, j, k)], !s); }
  const normal = new Float32Array(position.length), e = step * .35, g = v3(0, 0, 0); for (let i = 0; i < position.length; i += 3) { const q = position.slice(i, i + 3), d = a => { const u = [...q], w = [...q]; u[a] += e; w[a] -= e; return field(u) - field(w); }; g.set(d(0), d(1), d(2)).normalize(); normal.set([g.x, g.y, g.z], i); }
  return { position: Float32Array.from(position), normal, index: Uint32Array.from(index) };
}

// ---- Skinning -------------------------------------------------------------------------------------------------------
const id = n => bones.findIndex(b => b[0] === n);
function weigh(p, allowed) {
  const s = p[0] < 0 ? 'L' : 'R', near = allowed.map(n => n.endsWith('*') ? n.slice(0, -1) + s : n).map(n => { const [, , a, b] = bones[id(n)]; return [id(n), 1 / (Math.max(limb(p, a, b, 0, 0), .004) ** 4)]; }).sort((x, y) => y[1] - x[1]).slice(0, 4), sum = near.reduce((t, x) => t + x[1], 0); while (near.length < 4) near.push([0, 0]); return near.map(([b, w]) => [b, w / sum]);
}
const pieces = [
  ['suit', suit, [-.36, .1, -.56], [.36, 1.19, .3], .0088, ['root', 'spine', 'chest', 'arm*', 'fore*'], p => { const q = Math.abs(p[0]), yoke = p[2] > -.05 && p[1] > .985 + q * .38 && q < .2; return p[1] < .62 && p[2] < -.02 ? [.42, .45, .5] : yoke ? [.8, .83, .87] : q < .06 && p[2] > .12 && p[1] > .7 ? [.5, .54, .6] : [.62, .66, .72]; }],
  ['trim', collar, [-.09, 1.08, -.01], [.09, 1.17, .17], .004, ['chest'], () => [1, 1, 1]], ['trim', cuffs, [-.27, .8, -.26], [.27, .89, -.21], .004, ['fore*', 'hand*'], () => [1, 1, 1]], ['boot', boots, [-.2, 0, -.62], [.2, .27, -.35], .011, ['root'], () => [1, 1, 1]],
  ['skin', skinHead, [-.1, 1.08, -.09], [.1, 1.42, .18], .0036, ['neck', 'head'], p => { const lip = Math.exp(-(((p[1] - 1.241) / .0065) ** 2 + (p[0] / .021) ** 2)) * (p[2] < -.045 ? 1 : 0), ear = Math.abs(p[0]) > .074 ? .06 : 0; return [1, 1 - lip * .28 - ear, 1 - lip * .22 - ear]; }],
  ['skin', hand, [-.27, .79, -.46], [.27, .88, -.225], .0031, ['hand*', 'fingers*'], () => [1, .97, .95]],
  ['hair', hair, [-.1, 1.21, -.06], [.1, 1.43, .235], .0034, ['head'], () => [1, 1, 1]], ['trim', band, [-.045, 1.28, .15], [.045, 1.375, .175], .0024, ['head'], () => [.7, .7, .7]],
  ['light', piping, [-.14, .98, .12], [.14, 1.09, .23], .0028, ['chest'], () => [1, 1, 1]],
];
export default async function forgePilot() {
  for (const [name, coarse] of [['pilot', 1.3], ['pilot-low', 2]]) {
    const parts = new Map();
    for (const [material, field, lo, hi, step, allowed, tint] of pieces) {
      const g = mesh(field, lo, hi, step * (material === 'light' ? 1 : coarse)), count = g.position.length / 3, m = { part: 'body', material, ...g, uv: new Float32Array(count * 2), color: new Float32Array(count * 4), bones: new Uint8Array(count * 4), weights: new Float32Array(count * 4) };
      for (let i = 0; i < count; i++) { const p = [...g.position.subarray(i * 3, i * 3 + 3)]; m.uv.set([p[0] * 8 + p[2] * 8, p[1] * 8], i * 2); m.color.set([...tint(p), 1], i * 4); weigh(p, allowed).forEach(([b, w], k) => { m.bones[i * 4 + k] = b; m.weights[i * 4 + k] = w; }); }
      if (!count) throw new Error(`empty piece: ${material}`); const old = parts.get(material); if (!old) { parts.set(material, m); continue; } const base = old.position.length / 3, glue = (a, b, T) => { const r = new T(a.length + b.length); r.set(a); r.set(b, a.length); return r; };
      parts.set(material, { ...old, position: glue(old.position, m.position, Float32Array), normal: glue(old.normal, m.normal, Float32Array), uv: glue(old.uv, m.uv, Float32Array), color: glue(old.color, m.color, Float32Array), bones: glue(old.bones, m.bones, Uint8Array), weights: glue(old.weights, m.weights, Float32Array), index: glue(old.index, m.index.map(i => i + base), Uint32Array) });
    }
    const meshes = [...parts.values()]; occlude(meshes, { reach: .16, rays: coarse < 1.5 ? 32 : 24, lift: .002, skip: m => m.material === 'light' }); await save(name, meshes, bones.map(([n, parent, a]) => ({ name: n, parent: parent ? id(parent) : -1, at: a })));
  }
}
