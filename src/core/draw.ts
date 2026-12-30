// Piezas para dibujar láminas en un lienzo de 1400 x 1050. Relleno blanco y borde negro, de atrás a delante.
type Circle = [number, number, number];

export const P = (d: string, a = '') => `<path d="${d}" ${a}/>`;
export const L = (d: string, w?: number) => `<path d="${d}" fill="none" ${w ? `stroke-width="${w}"` : ''}/>`;
export const C = (x: number, y: number, r: number, a = '') => `<circle cx="${x}" cy="${y}" r="${r}" ${a}/>`;
export const E = (x: number, y: number, rx: number, ry: number, t = 0) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" transform="rotate(${t} ${x} ${y})"/>`;
export const G = (s: string, t: string) => `<g transform="${t}">${s}</g>`;
export const M = (s: string) => s + G(s, 'translate(1400 0) scale(-1 1)');
export const K = 'fill="#000" stroke="none"', W = 'fill="#fff" stroke="none"';
export const eye = (x: number, y: number, r: number) => C(x, y, r, K) + C(x - r * .3, y - r * .35, r * .36, W) + C(x + r * .35, y + r * .35, r * .17, W);
export const smile = (x: number, y: number, r: number) => L(`M${x - r} ${y} Q${x - r / 2} ${y + r * .9} ${x} ${y} Q${x + r / 2} ${y + r * .9} ${x + r} ${y}`);
export const U = (cs: Circle[], w = 14) => cs.map(c => C(c[0], c[1], c[2], `stroke-width="${w}"`)).join('') + cs.map(c => C(c[0], c[1], c[2], W)).join('');
export const cloud = (x: number, y: number, s: number, w?: number) => U([[x - 95 * s, y, 50 * s], [x - 30 * s, y - 38 * s, 66 * s], [x + 50 * s, y - 20 * s, 58 * s], [x + 110 * s, y + 6 * s, 42 * s], [x + 10 * s, y + 18 * s, 52 * s]], w);
export const star = (x: number, y: number, r: number, k = .48, n = 5, t = -90) => P(Array.from({ length: n * 2 }, (_, i) => { const a = (t + i * 180 / n) * Math.PI / 180, q = i % 2 ? r * k : r; return `${i ? 'L' : 'M'}${(x + q * Math.cos(a)).toFixed(1)} ${(y + q * Math.sin(a)).toFixed(1)}`; }).join('') + 'Z');
export const heart = (x: number, y: number, s: number, t = 0) => G(P('M0 30 C-60 -10 -40 -50 -14 -46 Q-3 -44 0 -28 Q3 -44 14 -46 C40 -50 60 -10 0 30Z', `stroke-width="${7 / s}"`), `translate(${x} ${y}) rotate(${t}) scale(${s})`);
export const ring = (n: number, f: (i: number) => string, off = 0) => Array.from({ length: n }, (_, i) => G(f(i), `rotate(${off + i * 360 / n} 700 525)`)).join('');
export const flower = (x: number, y: number, r: number, n = 6, t = 0) => Array.from({ length: n }, (_, i) => G(E(0, -r * .62, r * .34, r * .46), `translate(${x} ${y}) rotate(${t + i * 360 / n})`)).join('') + C(x, y, r * .3);
export const stem = (x: number, y: number, h: number) => L(`M${x} ${y} V${y + h}`) + P(`M${x} ${y + h * .75} q-50 -10 -58 -52 q50 4 58 52Z`) + P(`M${x} ${y + h * .85} q50 -10 58 -52 q-50 4 -58 52Z`);
export const drop = (x: number, y: number, s: number, t = 0) => G(P('M0 -40 C24 -6 30 8 30 22 A30 30 0 0 1 -30 22 C-30 8 -24 -6 0 -40Z', `stroke-width="${7 / s}"`), `translate(${x} ${y}) rotate(${t}) scale(${s})`);
export const R = (x: number, y: number, w: number, h: number, r = 0, a = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" ${a}/>`;
export const turn = (s: string, t: number, x: number, y: number) => G(s, `rotate(${t} ${x} ${y})`);
