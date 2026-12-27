import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { socialImage } from './social-image';
/** The picture composed by scripts/social-images.mjs; a new project without one gets a text card until the script is run. */
export async function socialPicture(name: string, title: string, subtitle: string) {
  try { return new Response(new Uint8Array(await readFile(path.join(process.cwd(), 'public/social', `${name}.jpg`))), { headers: { 'Content-Type': 'image/jpeg' } }); } catch { return socialImage(title, subtitle); }
}
