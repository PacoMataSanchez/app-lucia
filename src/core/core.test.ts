import { describe, expect, it } from 'vitest';
import { AGES, bandOf, sheetsFor } from './ages';
import { fromHsv, mix, PALETTE, toHsv } from './color';
import { SHEETS } from './sheets';
import { findZone } from './zone';

describe('perfiles por edad', () => {
  it('reparte las edades en tres franjas', () => {
    expect(AGES.map(bandOf).join('')).toBe('aaabbbcccc');
  });
  it('nunca esconde láminas, sea cual sea la edad', () => {
    for (const age of AGES) { const r = sheetsFor(age); expect(r.forYou.length).toBeGreaterThan(0); expect(new Set([...r.forYou, ...r.more].map(s => s.id)).size).toBe(SHEETS.filter(s => !s.retired).length); }
  });
  it('no ofrece las láminas sustituidas, pero las conserva para los dibujos guardados', () => {
    const r = sheetsFor(8), ids = [...r.forYou, ...r.more].map(s => s.id);
    for (const id of ['coche', 'globo']) { expect(ids).not.toContain(id); expect(SHEETS.some(s => s.id === id)).toBe(true); }
  });
  it('cada franja de edad tiene láminas propias en varias categorías', () => {
    for (const age of [4, 8, 11]) { const r = sheetsFor(age).forYou; expect(r.length).toBeGreaterThanOrEqual(7); expect(new Set(r.map(s => s.cat)).size).toBeGreaterThanOrEqual(3); }
  });
  it('filtra por categoría', () => {
    const r = sheetsFor(8, 'Mandalas'); expect([...r.forYou, ...r.more].every(s => s.cat === 'Mandalas')).toBe(true);
  });
});

describe('láminas', () => {
  it('tienen identificador único y un SVG sin valores rotos', () => {
    expect(new Set(SHEETS.map(s => s.id)).size).toBe(SHEETS.length);
    for (const s of SHEETS) { expect(s.svg).toMatch(/^<svg/); expect(s.svg).not.toMatch(/NaN|undefined/); }
  });
});

describe('color', () => {
  it('va y vuelve entre hexadecimal y HSV', () => { for (const c of PALETTE) expect(fromHsv(toHsv(c))).toBe(c); });
  it('mezcla', () => { expect(mix('#000000', '#ffffff', .5)).toBe('#808080'); });
});

describe('zonas de relleno', () => {
  const W = 40, H = 20, wall = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 18; x < 22; x++) wall[y * W + x] = 1; // pared vertical
  it('no atraviesa la línea', () => {
    const z = findZone(5, 5, W, H, wall)!; expect(z.mask[5 * W + 17]).toBe(1); expect(z.mask[5 * W + 22]).toBe(0); expect(z.mask[5 * W + 18]).toBe(2);
  });
  it('llega hasta los bordes del papel', () => { const z = findZone(5, 5, W, H, wall)!; expect([z.x, z.y, z.h]).toEqual([0, 0, H]); });
  it('si se toca la línea usa la zona más cercana', () => { expect(findZone(18, 5, W, H, wall)!.mask[5 * W + 3]).toBe(1); });
  it('fuera del papel no hace nada', () => { expect(findZone(-3, 5, W, H, wall)).toBeNull(); });
});
