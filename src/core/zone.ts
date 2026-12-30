export interface ZoneData { x: number; y: number; w: number; h: number; mask: Uint8Array }

/**
 * Zona conectada desde (sx, sy), limitada por `wall`. `same(i)` decide qué píxeles pertenecen.
 * Devuelve una máscara del lienzo entero: 1 = interior, 2..5 = borde que crece bajo la línea para no dejar huecos.
 */
export function findZone(sx: number, sy: number, W: number, H: number, wall: Uint8Array, same: (i: number) => boolean = () => true): ZoneData | null {
  sx = Math.round(sx); sy = Math.round(sy);
  if (sx < 0 || sy < 0 || sx >= W || sy >= H) return null;
  if (wall[sy * W + sx]) { // se ha tocado una línea: busca el hueco más cercano
    let best: [number, number] | null = null, bd = Infinity;
    for (let y = -16; y <= 16; y++) for (let x = -16; x <= 16; x++) {
      const X = sx + x, Y = sy + y, q = x * x + y * y;
      if (q < bd && X >= 0 && Y >= 0 && X < W && Y < H && !wall[Y * W + X]) { bd = q; best = [X, Y]; }
    }
    if (!best) return null;
    [sx, sy] = best;
  }
  const m = new Uint8Array(W * H), stack = [sx, sy], ok = (i: number) => !m[i] && !wall[i] && same(i);
  let x0 = W, x1 = -1, y0 = H, y1 = -1;
  while (stack.length) {
    const y = stack.pop()!, r = y * W; let x = stack.pop()!;
    if (!ok(r + x)) continue;
    while (x > 0 && ok(r + x - 1)) x--;
    x0 = Math.min(x0, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
    let up = false, dn = false;
    for (; x < W && ok(r + x); x++) {
      m[r + x] = 1;
      if (y > 0) { const o = ok(r + x - W); if (o && !up) stack.push(x, y - 1); up = o; }
      if (y < H - 1) { const o = ok(r + x + W); if (o && !dn) stack.push(x, y + 1); dn = o; }
    }
    x1 = Math.max(x1, x - 1);
  }
  if (x1 < 0) return null;
  for (let k = 2; k < 6; k++) {
    x0 = Math.max(0, x0 - 1); y0 = Math.max(0, y0 - 1); x1 = Math.min(W - 1, x1 + 1); y1 = Math.min(H - 1, y1 + 1);
    const near = (v: number) => v > 0 && v < k;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const i = y * W + x;
      if (!m[i] && wall[i] && ((x > 0 && near(m[i - 1])) || (x < W - 1 && near(m[i + 1])) || (y > 0 && near(m[i - W])) || (y < H - 1 && near(m[i + W])))) m[i] = k;
    }
  }
  return { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1, mask: m };
}
