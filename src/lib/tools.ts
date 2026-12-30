// Herramientas: nombre visible, dibujo y tamaño inicial. Los SVG son constantes propias, nunca texto de fuera.
const pen = (body: string, tip: string, extra = '') => `<svg viewBox="0 0 50 104" aria-hidden="true"><path d="${tip}" fill="var(--c)"/>${body}${extra}</svg>`;
const bar = (c: string, y = 36, x = 12, w = 26) => `<rect x="${x}" y="${y}" width="${w}" height="${110 - y}" rx="4" fill="${c}"/><rect x="${x}" y="${y}" width="7" height="${110 - y}" rx="3" fill="#fff" opacity=".28"/>`;
const RAW: Record<'cubo' | 'lapiz' | 'cera' | 'rotulador' | 'pincel' | 'spray' | 'brillo' | 'neon' | 'arcoiris' | 'patron' | 'pegatina' | 'goma' | 'gota', [string, string, number?]> = {
  cubo: ['Relleno', '<svg viewBox="0 0 50 104" aria-hidden="true"><path d="M8 40a17 17 0 0 1 34 0" fill="none" stroke="#2a1a4f" stroke-width="3"/><path d="M4 42H46L42 104H8Z" fill="#8f86ad"/><path d="M4 42H46L45 54C38 66 34 50 28 58S16 74 5 56Z" fill="var(--c)"/><ellipse cx="25" cy="42" rx="21" ry="6" fill="var(--c)" stroke="#fff" stroke-width="2"/></svg>'],
  lapiz: ['Lápiz', pen('<path d="M12 40 20 20H30L38 40Z" fill="#f3d3a4"/>' + bar('#ff8a3d', 40), 'M19 22 25 6 31 22Z'), 14],
  cera: ['Cera', pen(bar('var(--c)', 32, 10, 30) + '<path d="M10 48H40V60H10Z" fill="#2a1a4f" opacity=".75"/>', 'M16 34 19 10Q25 5 31 10L34 34Z'), 34],
  rotulador: ['Rotulador', pen('<path d="M14 34 18 22H32L36 34Z" fill="#cfc5e6"/>' + bar('#fff', 34) + '<rect x="12" y="52" width="26" height="14" fill="var(--c)"/>', 'M18 24V12Q25 4 32 10V24Z'), 26],
  pincel: ['Acuarela', pen('<rect x="15" y="38" width="20" height="16" fill="#b9b4c7"/>' + bar('#2aa9e8', 54, 17, 16), 'M15 40C8 24 22 18 25 3 28 18 42 24 35 40Z'), 70],
  spray: ['Espray', pen('<rect x="18" y="20" width="14" height="10" rx="3" fill="#2a1a4f"/><path d="M10 44Q10 30 25 30T40 44Z" fill="#b9b4c7"/>' + bar('var(--c)', 42, 9, 32), 'M4 8a4 4 0 1 1 8 0 4 4 0 1 1-8 0M12 18a3 3 0 1 1 6 0 3 3 0 1 1-6 0M0 22a3 3 0 1 1 6 0 3 3 0 1 1-6 0'), 90],
  brillo: ['Purpurina', pen('<path d="M16 36 21 18H29L34 36Z" fill="#fff"/>' + bar('var(--c)', 36, 10, 30), 'M22 20V8h6v12Z', '<g fill="#fff"><path d="M25 48l2 6 6 2-6 2-2 6-2-6-6-2 6-2ZM17 72l1.500 4 4 1.500-4 1.500-1.500 4-1.500-4-4-1.500 4-1.500ZM33 76l1.500 4 4 1.500-4 1.500-1.500 4-1.500-4-4-1.500 4-1.500Z"/></g>'), 34],
  neon: ['Neón', pen(bar('#2a1a4f', 44), 'M15 46V18a10 10 0 0 1 20 0V46Z', '<path d="M22 42V20a3 3 0 0 1 6 0V42Z" fill="#fff"/>'), 18],
  arcoiris: ['Arcoíris', pen('<path d="M12 40 20 20H30L38 40Z" fill="#f3d3a4"/><path d="M12 40h26v12H12Z" fill="#ff4f5e"/><path d="M12 52h26v12H12Z" fill="#ffc62e"/><path d="M12 64h26v12H12Z" fill="#57c95b"/><path d="M12 76h26v12H12Z" fill="#2aa9e8"/><path d="M12 88h26v16H12Z" fill="#7a5cff"/>', 'M19 22 25 6 31 22Z'), 28],
  patron: ['Dibujitos', pen('<rect x="6" y="12" width="38" height="24" rx="8" fill="#fff"/><g fill="var(--c)"><circle cx="15" cy="20" r="3.500"/><circle cx="26" cy="28" r="3.500"/><circle cx="36" cy="19" r="3.500"/></g><path d="M25 36V48" stroke="#2a1a4f" stroke-width="4"/>' + bar('#ff6fc2', 48, 17, 16), ''), 60],
  pegatina: ['Pegatinas', '<svg viewBox="0 0 50 104" aria-hidden="true"><rect x="3" y="14" width="44" height="100" rx="6" fill="#fff"/><path d="M25 26l5 11 12 1-9 8 3 12-11-6-11 6 3-12-9-8 12-1Z" fill="var(--c)"/><path d="M25 96C2 82 14 66 25 76 36 66 48 82 25 96Z" fill="#ff6fc2"/></svg>', 120],
  goma: ['Goma', '<svg viewBox="0 0 50 104" aria-hidden="true"><path d="M8 24Q8 12 20 12H30Q42 12 42 24V50H8Z" fill="#ff9fc0"/><path d="M8 44H42V110H8Z" fill="#4c7dff"/><path d="M8 44H16V110H8Z" fill="#fff" opacity=".3"/></svg>', 50],
  gota: ['Copiar', pen('<path d="M20 40H30V78L25 90 20 78Z" fill="#fff"/><rect x="13" y="32" width="24" height="9" rx="4" fill="#2a1a4f"/><path d="M20 60H30V78L25 90 20 78Z" fill="var(--c)"/><rect x="17" y="8" width="16" height="26" rx="8" fill="#2a1a4f"/>', '')]
};

export type ToolId = keyof typeof RAW;
export const TOOL_IDS = Object.keys(RAW) as ToolId[];
export const TOOLS = Object.fromEntries(TOOL_IDS.map(k => [k, { name: RAW[k][0] as string, icon: RAW[k][1] as string, size: (RAW[k][2] ?? 30) as number }])) as Record<ToolId, { name: string; icon: string; size: number }>;
export const EASY: ToolId[] = ['cubo', 'cera', 'rotulador', 'brillo', 'arcoiris', 'pegatina', 'goma'];
export const FILLS = ['Liso', 'Degradado', 'Dibujitos'];
export const PATTERNS = ['Lunares', 'Corazones', 'Estrellas', 'Rayas', 'Flores'];
export const MIRRORS = ['Sin espejo', 'Espejo', 'Mandala'];
export const heartP = 'M0 34C-62 -6 -30 -46 0 -18 30 -46 62 -6 0 34Z', starP = 'M0 -40 11 -13 40 -11 18 8 25 36 0 21 -25 36 -18 8 -40 -11 -11 -13Z';
export const flowerP = [0, 72, 144, 216, 288].map(a => { const r = a * Math.PI / 180, x = 21 * Math.cos(r), y = 21 * Math.sin(r); return `M${x - 16} ${y}a16 16 0 1 0 32 0 16 16 0 1 0-32 0Z`; }).join('');
export const STICKERS: Record<string, string> = { Corazón: heartP, Estrella: starP, Flor: flowerP, Luna: 'M12 -38A38 38 0 1 0 12 38 30 30 0 1 1 12 -38Z', Nube: 'M-26 24a18 18 0 0 1-2-36 24 24 0 0 1 44-6 20 20 0 0 1 12 42Z', Huella: 'M0 2C16 2 28 34 12 36 4 36 4 32 0 32S-4 36-12 36C-28 34-16 2 0 2ZM-34 0a8 11 0 1 0 16 0 8 11 0 1 0-16 0ZM18 0a8 11 0 1 0 16 0 8 11 0 1 0-16 0ZM-19-22a8 11 0 1 0 16 0 8 11 0 1 0-16 0ZM3-22a8 11 0 1 0 16 0 8 11 0 1 0-16 0Z', Mariposa: 'M0 -14C-10 -44 -44 -40 -38 -12 -36 2 -20 4 -8 4 -30 6 -32 34 -14 34 -4 34 0 18 0 10 0 18 4 34 14 34 32 34 30 6 8 4 20 4 36 2 38 -12 44 -40 10 -44 0 -14Z', Destello: 'M0 -42Q5 -5 42 0 5 5 0 42 -5 5 -42 0 -5 -5 0 -42Z' };
