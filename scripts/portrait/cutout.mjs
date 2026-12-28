// The portrait without its studio wall: node scripts/portrait/cutout.mjs matte.png
import sharp from 'sharp';
const photo = 'public/media/vincent-portrait.png', { width, height } = await sharp(photo).metadata();
// The edge is pulled in by about a pixel, so no grey of the wall remains around the hair.
const alpha = await sharp(process.argv[2]).resize(width, height).blur(.8).linear(1.5, -72).extractChannel(0).raw().toBuffer(), colour = await sharp(photo).removeAlpha().raw().toBuffer(), out = Buffer.alloc(width * height * 4);
for (let i = 0; i < width * height; i++) { colour.copy(out, i * 4, i * 3, i * 3 + 3); out[i * 4 + 3] = alpha[i]; }
await sharp(out, { raw: { width, height, channels: 4 } }).webp({ quality: 88, alphaQuality: 92, effort: 6 }).toFile('public/media/vincent-cutout.webp'); console.log(width, height);
