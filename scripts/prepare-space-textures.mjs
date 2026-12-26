// Turns the public NASA source files into web textures. Usage: node scripts/prepare-space-textures.mjs <folder with sources>
// day.jpg       Blue Marble Next Generation, December, topography and bathymetry (NASA Earth Observatory)
// gibs_night.jpg Black Marble 2016 (NASA GIBS, VIIRS_Black_Marble)
// milky.exr     Deep Star Maps 2020, diffuse Milky Way (NASA Scientific Visualization Studio, 4851)
import fs from 'node:fs';
import sharp from 'sharp';
import { EXRLoader } from 'three/examples/jsm/loaders/EXRLoader.js';
import { FloatType } from 'three';
const from = process.argv[2], out = 'public/universe';
const size = f => Math.round(fs.statSync(f).size / 1024) + ' KB';
for (const [w, q] of [[4096, 74]]) {
  await sharp(`${from}/day.jpg`).resize(w, w / 2).webp({ quality: q }).toFile(`${out}/source/earth-day.webp`);
  // Only the lights: the blue land glow of the source is removed.
  await sharp(`${from}/gibs_night.jpg`).resize(w, w / 2).greyscale().linear(1.5, -62).webp({ quality: 60 }).toFile(`${out}/source/earth-night.webp`);
  console.log(w, size(`${out}/source/earth-day.webp`), size(`${out}/source/earth-night.webp`));
}
const file = fs.readFileSync(`${from}/milky.exr`), exr = new EXRLoader().setDataType(FloatType).parse(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength));
const { width, height, data } = exr, channels = data.length / (width * height), rgb = Buffer.alloc(width * height * 3), all = [];
for (let i = 0; i < data.length; i += channels * 97) all.push(data[i + 1] || 0); all.sort((a, b) => a - b); const top = all[Math.floor(all.length * .9995)];
for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) { const s = ((height - 1 - y) * width + x) * channels, d = (y * width + x) * 3; for (let c = 0; c < 3; c++) rgb[d + c] = Math.round(255 * Math.min(1, Math.pow(Math.max(0, data[s + c] || 0) / top, 1 / 2.4))); }
for (const [w, q] of [[4096, 42], [2048, 70]]) { await sharp(rgb, { raw: { width, height, channels: 3 } }).resize(w, w / 2).webp({ quality: q }).toFile(`${out}/milky-way-${w}.webp`); console.log('milky', w, size(`${out}/milky-way-${w}.webp`)); }
