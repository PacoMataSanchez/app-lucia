import { SHEETS, type Level, type Sheet } from './sheets';

/** La edad cambia lo que se ve primero. Nunca quita colores, herramientas ni láminas. */
export type Band = 'a' | 'b' | 'c';
export const AGES = [3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
export const bandOf = (age: number): Band => (age <= 5 ? 'a' : age <= 8 ? 'b' : 'c');
export const levelOf = (age: number): Level => ({ a: 1, b: 2, c: 3 } as const)[bandOf(age)];
export const startOf = (age: number) => ({ a: { tool: 'cubo', help: true }, b: { tool: 'rotulador', help: true }, c: { tool: 'lapiz', help: false } } as const)[bandOf(age)];
export const CATEGORIES = [...new Set(SHEETS.map(s => s.cat))];

export function sheetsFor(age: number, cat?: string): { forYou: Sheet[]; more: Sheet[] } {
  const lv = levelOf(age), all = SHEETS.filter(s => !s.retired && (!cat || s.cat === cat));
  return { forYou: all.filter(s => s.lv === lv), more: all.filter(s => s.lv !== lv).sort((a, b) => Math.abs(a.lv - lv) - Math.abs(b.lv - lv)) };
}
