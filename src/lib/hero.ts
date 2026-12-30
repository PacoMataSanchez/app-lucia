import { SHEETS } from '../core/sheets';
import { canvas, ctx, H, lineLayer, W, zoneAt } from './canvas';

const COLORS: [number, number, string][] = [[20, 20, '#7a5cff'], [700, 90, '#ffb3d9'], [700, 320, '#ff9d4d'], [560, 180, '#ff9d4d'], [840, 180, '#ff9d4d'], [540, 220, '#ffd0ec'], [860, 220, '#ffd0ec'], [700, 240, '#d95a00'], [630, 240, '#d95a00'], [770, 240, '#d95a00'], [520, 482, '#ff6f8f'], [880, 482, '#ff6f8f'], [700, 464, '#ff4f5e'], [535, 545, '#ffc08a'], [865, 545, '#ffc08a'], [450, 605, '#ffffff'], [480, 680, '#2ab8c9'], [480, 820, '#fff0a3'], [1190, 690, '#2ab8c9'], [700, 700, '#ff4f5e'], [560, 700, '#fff'], [840, 700, '#fff'], [620, 830, '#ff8a3d'], [780, 830, '#ff8a3d'], [700, 868, '#ff4f5e'], [180, 190, '#ffc62e'], [1220, 200, '#ffc62e'], [150, 480, '#ff6fc2'], [1250, 480, '#ff6fc2'], [400, 960, '#b5e3fb'], [500, 925, '#8fd0f2'], [275, 910, '#ff4f5e'], [258, 858, '#57c95b'], [294, 858, '#57c95b'], [1155, 930, '#d99a5b'], [1112, 898, '#5a3420'], [1146, 902, '#5a3420'], [1128, 930, '#5a3420']];

/** Portada: el gatito coloreado con el mismo motor de relleno que usa la app. */
export async function drawHero(out: HTMLCanvasElement) {
  const l = await lineLayer(SHEETS[0]), c = canvas(), x = ctx(c); x.fillStyle = '#fff'; x.fillRect(0, 0, W, H);
  for (const [px, py, color] of COLORS) {
    const z = zoneAt(px, py, l.wall); if (!z) continue;
    const t = canvas(z.w, z.h), y = ctx(t); y.fillStyle = color; y.fillRect(0, 0, z.w, z.h); y.globalCompositeOperation = 'destination-in'; y.drawImage(z.c, 0, 0); x.drawImage(t, z.x, z.y);
  }
  x.drawImage(l.c, 0, 0); const o = ctx(out); o.imageSmoothingQuality = 'high'; o.drawImage(c, 0, 0, out.width, out.height);
}
