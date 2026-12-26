// Paints the still galaxy shown when 3D is unavailable. Usage: node scripts/bake-fallback.mjs
import sharp from 'sharp';
let seed = 42; const rnd = () => { seed = seed + 0x6d2b79f5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const gauss = () => (rnd() + rnd() + rnd() - 1.5) / 1.5, mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * Math.min(1, Math.max(0, t)));
async function paint(file, W, H, squash, reach) {
  const light = new Float32Array(W * H * 3), put = (x, y, c, p) => { x |= 0; y |= 0; if (x < 0 || y < 0 || x >= W || y >= H) return; const i = (y * W + x) * 3; for (let k = 0; k < 3; k++) light[i + k] += c[k] * p; };
  for (let n = 0; n < 2600; n++) { const p = rnd() ** 6; put(rnd() * W, rnd() * H, [.75, .86, 1], .2 + p); }
  for (let n = 0; n < 420000; n++) { const bulge = n % 6 === 0, t = bulge ? Math.abs(gauss()) * .2 : rnd() ** .72, a = bulge ? rnd() * 6.283 : (n % 2) * Math.PI + Math.log(1 + t * 9) * 2.35 + gauss() * (.5 - t * .16), c = mix(mix([1, .82, .62], [.55, .74, 1], (t - .08) * 3.4), [.4, .32, .85], (t - .55) * 2); put(W / 2 + Math.cos(a) * t * reach, H * .46 + Math.sin(a) * t * reach * squash + gauss() * 14 * (1 - t), c, (.05 + rnd() ** 7) * (1 - t * .5) * .5); }
  const glow = (x, y) => Math.exp(-Math.hypot((x - W / 2) / reach, (y - H * .46) / (reach * squash)) * 5.5), data = Buffer.alloc(W * H * 3);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const g = glow(x, y), i = (y * W + x) * 3, base = [.012 + g * .5, .02 + g * .4, .04 + g * .36]; for (let k = 0; k < 3; k++) data[i + k] = 255 * (1 - Math.exp(-(light[i + k] + base[k]) * 1.25)); }
  const sharpLayer = sharp(data, { raw: { width: W, height: H, channels: 3 } }), soft = await sharpLayer.clone().blur(7).raw().toBuffer(); console.log(file, (await sharpLayer.composite([{ input: soft, raw: { width: W, height: H, channels: 3 }, blend: 'screen' }]).webp({ quality: 66 }).toFile(`public/universe/${file}`)).size);
}
await Promise.all([paint('galaxy-wide.webp', 1920, 1080, .42, 1020), paint('galaxy-tall.webp', 900, 1600, 1.35, 520)]);
