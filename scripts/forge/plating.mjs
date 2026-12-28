// The skin of the hull as two small repeating pictures: relief (a normal map) and wear (R tone, G roughness, B rooms behind the glass).
import sharp from 'sharp';
import { random } from './kit.mjs';
export default async function forgePlating() {
  const N = 1024, U = N / 32, rnd = random(77), tone = new Float32Array(N * N).fill(.9), rough = new Float32Array(N * N).fill(.4), high = new Float32Array(N * N).fill(.5), fill = (a, x, y, w, h, v, mix = 1) => { for (let j = Math.max(0, y | 0); j < Math.min(N, y + h); j++) for (let i = Math.max(0, x | 0); i < Math.min(N, x + w); i++) a[j * N + i] += (v - a[j * N + i]) * mix; };
  const seam = (x, y, w, h, depth, t = 2) => { for (const r of [[x, y, w, t], [x, y + h - t, w, t], [x, y, t, h], [x + w - t, y, t, h]]) { fill(high, ...r, depth); fill(tone, ...r, .34, .85); fill(rough, ...r, .7); } };
  const plate = (x, y, w, h) => {
    if (w + h > 7 && (rnd() < .84 || w + h > 20)) { const along = h > w * .7 ? rnd() < .75 : false; if (!along && w > 2) { const k = Math.max(1, Math.round(w * (.3 + rnd() * .4))); plate(x, y, k, h); plate(x + k, y, w - k, h); } else if (h > 2) { const k = Math.max(1, Math.round(h * (.3 + rnd() * .4))); plate(x, y, w, k); plate(x, y + k, w, h - k); } return; }
    const X = x * U, Y = y * U, W = w * U, H = h * U; fill(tone, X, Y, W, H, .70 + rnd() ** .7 * .30); fill(rough, X, Y, W, H, .26 + rnd() * .22); fill(high, X, Y, W, H, .5 + (rnd() - .5) * .07); seam(X, Y, W, H, .16);
    if (w * h >= 6 && rnd() < .55) { const i = U * .55, W2 = W * (.28 + rnd() * .34), H2 = H * (.22 + rnd() * .34); seam(X + i, Y + i, W2, H2, .34, 1.5); if (rnd() < .35) { fill(tone, X + i, Y + i, W2, H2, .62, .6); fill(rough, X + i, Y + i, W2, H2, .5); fill(high, X + i, Y + i, W2, H2, .42); } if (rnd() < .3) for (let k = 0; k < 6; k++) fill(high, X + W - i - U * .9, Y + i + k * 7, U * .8, 3, .3); }
    if (w * h >= 4) for (let k = 0; k < 4; k++) { fill(high, X + (k & 1 ? W - 9 : 6), Y + (k & 2 ? H - 9 : 6), 3, 3, .3); }
  }; plate(0, 0, 32, 32);
  for (let i = 0; i < 420; i++) { const x = rnd() * N, y = rnd() * N, w = 1 + rnd() * 2, h = N * (.02 + rnd() * .12), v = rnd() < .5; fill(tone, x, y, w, h, v ? 1 : .6, .06 + rnd() * .08); fill(rough, x, y, w, h, v ? .3 : .6, .25); }
  // Rooms: tall panes of one cabin each, lit from the ceiling, some dim, some dark, with people-sized furniture against the light.
  const rooms = new Float32Array(N * N); for (let i = 0; i < 32; i++) for (let j = 0; j < 12; j++) { const lit = rnd(); if (lit < .28) continue; const a = .1 + lit ** 2.4 * .9, h = N / 12; for (let y = 5; y < h - 5; y++) for (let x = 2; x < U - 2; x++) rooms[((j * h + y) | 0) * N + i * U + x | 0] = a * (.22 + .78 * (1 - y / h) ** 1.5); if (rnd() < .6) fill(rooms, i * U + 3 + rnd() * 14, j * h + h * .55, 5 + rnd() * 9, h * .45 - 5, .06); }
  const normal = Buffer.alloc(N * N * 3), wear = Buffer.alloc(N * N * 3), at = (x, y) => high[((y + N) % N) * N + (x + N) % N];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x, dx = (at(x - 1, y) - at(x + 1, y)) * 1.5, dy = (at(x, y - 1) - at(x, y + 1)) * 1.5, l = Math.hypot(dx, dy, 1); normal[i * 3] = (dx / l * .5 + .5) * 255; normal[i * 3 + 1] = (dy / l * .5 + .5) * 255; normal[i * 3 + 2] = (1 / l * .5 + .5) * 255; wear[i * 3] = tone[i] * 255; wear[i * 3 + 1] = rough[i] * 255; wear[i * 3 + 2] = rooms[i] * 255; }
  for (const size of [1024, 512]) for (const [name, data] of [['relief', normal], ['wear', wear]]) { const { size: bytes } = await sharp(data, { raw: { width: N, height: N, channels: 3 } }).resize(size).webp({ quality: name === 'relief' ? 88 : 80, effort: 6, smartSubsample: true }).toFile(`public/universe/hull-${name}-${size}.webp`); console.log(`hull-${name}-${size}.webp ${Math.round(bytes / 1024)} KB`); }
}
