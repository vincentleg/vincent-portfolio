// The skin of the hull as two small repeating pictures: relief (a normal map) and wear (R tone, G roughness, B the finest grain).
// One tile is 2.4 model units, about as wide as a blade. V runs along the blade: long plates in staggered rows, as on a real hull.
import sharp from 'sharp';
import { random } from './kit.mjs';
export default async function forgePlating() {
  const N = 1024, rnd = random(150), tone = new Float32Array(N * N).fill(.95), rough = new Float32Array(N * N).fill(.36), high = new Float32Array(N * N).fill(.5), wrap = v => ((v % N) + N) % N;
  const fill = (a, x, y, w, h, v, mix = 1) => { for (let j = Math.round(y); j < Math.round(y + h); j++) for (let i = Math.round(x); i < Math.round(x + w); i++) { const k = wrap(j) * N + wrap(i); a[k] += (v - a[k]) * mix; } };
  const seam = (x, y, w, h, depth, t, dark) => { for (const r of [[x, y, w, t], [x, y, t, h]]) { fill(high, ...r, depth); fill(tone, ...r, dark, .9); fill(rough, ...r, .62); } }, frame = (x, y, w, h, depth, t, dark) => { seam(x, y, w, h, depth, t, dark); fill(high, x, y + h, w + t, t, depth); fill(tone, x, y + h, w + t, t, dark, .9); fill(high, x + w, y, t, h, depth); fill(tone, x + w, y, t, h, dark, .9); };
  // Rows of plates. Each row has its own width and its own offset, so joints never line up across the hull.
  let x = 0; const rows = [168, 122, 204, 146, 176, 208].map((w, i, all) => { const at = x; x += w; return [at, i === all.length - 1 ? N - at : w]; });
  for (const [X, W] of rows) { let y = Math.floor(rnd() * N); const from = y; while (y < from + N - 1) { let H = 150 + rnd() * 250; if (from + N - y - H < 130) H = from + N - y; const v = rnd();
    fill(tone, X, y, W, H, .915 + v * .085); fill(rough, X, y, W, H, .27 + rnd() * .17); fill(high, X, y, W, H, .5 + (rnd() - .5) * .035); seam(X, y, W, H, .2, 3.4, .50);
    // A few plates carry a hatch, a service panel or a line of markings.
    const kind = rnd(), w = W * (.26 + rnd() * .2), h = Math.min(H * .4, 40 + rnd() * 60), px = X + 18 + rnd() * (W - w - 36), py = y + 20 + rnd() * (H - h - 40); if (kind < .22) { frame(px, py, w, h, .34, 2, .66); fill(rough, px + 3, py + 3, w - 4, h - 4, .46); } else if (kind < .32) for (let k = 0; k < 5; k++) { fill(high, px, py + k * 7, w * .7, 3, .3); fill(tone, px, py + k * 7, w * .7, 3, .7); } else if (kind < .42) { for (let k = 0; k < 4; k++) fill(tone, px + k * 9, py, 5, 10 + (k % 2) * 6, .56, .8); fill(tone, px, py + 24, 46, 2, .6, .8); }
    y += H; } }
  // Handling and dust: long faint streaks that follow the flow, nothing that reads as dirt from afar.
  for (let i = 0; i < 320; i++) { const v = rnd() < .5; const px = rnd() * N, py = rnd() * N, w = 1 + rnd() * 2, h = N * (.03 + rnd() * .14); fill(tone, px, py, w, h, v ? 1 : .82, .05 + rnd() * .08); fill(rough, px, py, w, h, v ? .24 : .52, .2); }
  const cloud = new Float32Array(N * N); for (const [cells, gain] of [[5, .5], [11, .3], [23, .2]]) { const g = Array.from({ length: cells * cells }, rnd), s = t => t * t * (3 - 2 * t); for (let y = 0; y < N; y++) for (let i = 0; i < N; i++) { const a = i / N * cells, b = y / N * cells, X = a | 0, Y = b | 0, u = s(a - X), v = s(b - Y), G = (p, q) => g[(q % cells) * cells + p % cells]; cloud[y * N + i] += gain * ((G(X, Y) * (1 - u) + G(X + 1, Y) * u) * (1 - v) + (G(X, Y + 1) * (1 - u) + G(X + 1, Y + 1) * u) * v); } }
  const normal = Buffer.alloc(N * N * 3), wear = Buffer.alloc(N * N * 3), at = (i, y) => high[wrap(y) * N + wrap(i)], byte = v => Math.max(0, Math.min(255, v * 255));
  for (let y = 0; y < N; y++) for (let i = 0; i < N; i++) { const k = y * N + i, dx = (at(i - 1, y) - at(i + 1, y)) * 1.7, dy = (at(i, y - 1) - at(i, y + 1)) * 1.7, l = Math.hypot(dx, dy, 1); normal[k * 3] = byte(dx / l * .5 + .5); normal[k * 3 + 1] = byte(dy / l * .5 + .5); normal[k * 3 + 2] = byte(1 / l * .5 + .5); wear[k * 3] = byte(tone[k] * (.95 + cloud[k] * .07)); wear[k * 3 + 1] = byte(rough[k] + (cloud[k] - .5) * .22); wear[k * 3 + 2] = byte(cloud[k]); }
  for (const size of [1024, 512]) for (const [name, data] of [['relief', normal], ['wear', wear]]) { const { size: bytes } = await sharp(data, { raw: { width: N, height: N, channels: 3 } }).resize(size).webp({ quality: name === 'relief' ? 88 : 80, effort: 6, smartSubsample: true }).toFile(`public/universe/hull-${name}-${size}.webp`); console.log(`hull-${name}-${size}.webp ${Math.round(bytes / 1024)} KB`); }
}
