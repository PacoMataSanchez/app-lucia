export type Hsv = [number, number, number];
export const hex = (r: number, g: number, b: number) => '#' + [r, g, b].map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
export const rgb = (h: string) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
export const mix = (a: string, b: string, t: number) => { const [A, B] = [rgb(a), rgb(b)]; return hex(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t); };
export const fromHsv = ([h, s, v]: Hsv) => { const f = (n: number) => { const k = (n + h / 60) % 6; return 255 * (v - v * s * Math.max(0, Math.min(k, 4 - k, 1))); }; return hex(f(5), f(3), f(1)); };
export const toHsv = (c: string): Hsv => { const [r, g, b] = rgb(c).map(v => v / 255), M = Math.max(r, g, b), d = M - Math.min(r, g, b); return [d ? 60 * (M === r ? ((g - b) / d + 6) % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4) : 0, M ? d / M : 0, M]; };
export const luma = (c: string) => { const [r, g, b] = rgb(c); return (r * .3 + g * .59 + b * .11) / 255; };
export const PALETTE = '#ff4f5e #ff8a3d #ffc62e #57c95b #2aa9e8 #7a5cff #ff6fc2 #8a5a3c #ffffff #1d1d29 #ffb3ba #ffd3a8 #fff0a3 #bdeebc #b5e3fb #d3c6ff #ffd0ec #e3bd96 #c9c9d6 #7b7b8c #b3122a #d95a00 #d99a00 #1f8a3d #0d5fa8 #4326b8 #c2248a #5a3420 #00b8a9 #f9d9c4 #e8a47c #a8683f'.split(' ');
