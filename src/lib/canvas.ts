import type { Sheet } from '../core/sheets';
import { findZone } from '../core/zone';

export const W = 1400, H = 1050;
const INK = [42, 26, 79];
export type Ctx = CanvasRenderingContext2D;
export interface Zone { c: HTMLCanvasElement; x: number; y: number; w: number; h: number; mask: Uint8Array }

export const canvas = (w = W, h = H) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
export const ctx = (c: HTMLCanvasElement, read = false): Ctx => c.getContext('2d', { willReadFrequently: read })!;
export const sheetUrl = (s: Sheet) => 'data:image/svg+xml,' + encodeURIComponent(s.svg);
export const loadImage = (src: string) => new Promise<HTMLImageElement>((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('No se pudo cargar la imagen')); i.src = src; });

/** Convierte la lámina en capa de línea (negro a tinta, blanco a transparente) y en paredes para el relleno. */
export async function lineLayer(s: Sheet | null) {
  const c = canvas(), x = ctx(c, true), wall = new Uint8Array(W * H);
  if (!s) return { c, wall };
  x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); x.drawImage(await loadImage(sheetUrl(s)), 0, 0, W, H);
  const d = x.getImageData(0, 0, W, H), p = d.data;
  for (let i = 0, j = 0; i < p.length; i += 4, j++) { const a = 255 - p[i]; p[i] = INK[0]; p[i + 1] = INK[1]; p[i + 2] = INK[2]; p[i + 3] = a; if (a > 100) wall[j] = 1; }
  x.putImageData(d, 0, 0);
  return { c, wall };
}

export function zoneAt(px: number, py: number, wall: Uint8Array, same?: (i: number) => boolean): Zone | null {
  const z = findZone(px, py, W, H, wall, same); if (!z) return null;
  const d = new ImageData(z.w, z.h);
  for (let y = 0; y < z.h; y++) for (let x = 0; x < z.w; x++) if (z.mask[(y + z.y) * W + x + z.x]) d.data[(y * z.w + x) * 4 + 3] = 255;
  const c = canvas(z.w, z.h); ctx(c).putImageData(d, 0, 0);
  return { c, ...z };
}
