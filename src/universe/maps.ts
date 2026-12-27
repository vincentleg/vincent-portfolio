import * as THREE from 'three';
import painted from './painted.json';
import type { Maps } from './planets';

/** Worlds painted ahead of time: six cube faces across, one row per map. */
export const isPainted = (name: string) => (painted as string[]).includes(name);
const decode = async (url: string) => { const response = await fetch(url); if (!response.ok) throw new Error(url); return createImageBitmap(await response.blob(), { colorSpaceConversion: 'none' }); };
// Firefox refuses to upload a bitmap cut out of another bitmap; a canvas holds the same pixels and is accepted.
const cut = (sheet: ImageBitmap, x: number, y: number, size: number) => { if (!/firefox/i.test(navigator.userAgent)) return createImageBitmap(sheet, x, y, size, size); const c = document.createElement('canvas'); c.width = c.height = size; c.getContext('2d')!.drawImage(sheet, x, y, size, size, 0, 0, size, size); return c; };
export async function loadStrip(name: string, size: number, rows: number, renderer: THREE.WebGLRenderer, step: () => Promise<boolean>): Promise<{ textures: THREE.CubeTexture[]; dispose: () => void } | null> {
  const sheet = await decode(`/universe/planets/${name}-${size}.avif`), textures: THREE.CubeTexture[] = [], dispose = () => textures.forEach(t => { (t.image as ImageBitmap[]).forEach(i => i.close?.()); t.dispose(); });
  for (let row = 0; row < rows; row++) {
    const faces = await Promise.all(Array.from({ length: 6 }, (_, i) => cut(sheet, i * size, row * size, size))), texture = new THREE.CubeTexture(faces as unknown as HTMLImageElement[]);
    texture.colorSpace = THREE.NoColorSpace; texture.generateMipmaps = true; texture.minFilter = THREE.LinearMipmapLinearFilter; texture.anisotropy = 4; texture.needsUpdate = true; textures.push(texture);
    // One upload per frame.
    if (!await step()) { sheet.close(); dispose(); return null; } renderer.initTexture(texture);
  }
  sheet.close(); return { textures, dispose };
}
export const loadMaps = (slug: string, size: number, renderer: THREE.WebGLRenderer, step: () => Promise<boolean>) => loadStrip(slug, size, 3, renderer, step) as Promise<Maps | null>;
