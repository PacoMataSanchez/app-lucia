import { fromHsv, hex, luma, mix } from '../core/color';
import type { Sheet } from '../core/sheets';
import { canvas, ctx, H, lineLayer, loadImage, W, zoneAt, type Ctx, type Zone } from './canvas';
import { flowerP, heartP, starP, STICKERS, TOOLS, type ToolId } from './tools';

export interface Settings { tool: ToolId; color: string; size: number; alpha: number; help: boolean; mirror: number; fill: number; pattern: number; sticker: string }
export interface Events { history(undo: boolean, redo: boolean): void; pick(color: string): void; used(color: string): void; save(): void }
interface Pt { x: number; y: number; p: number }
type Box = [number, number, number, number];
interface Step { b: Box; before: ImageData; after: ImageData }

const noise = (seed: number, lo: number, hi: number) => { const c = canvas(256, 256), x = ctx(c), d = x.createImageData(256, 256); let s = seed; for (let i = 3; i < d.data.length; i += 4) { s = (s * 16807) % 2147483647; const v = s / 2147483647; d.data[i] = v < lo ? 255 : v < hi ? 120 : 0; } x.putImageData(d, 0, 0); return c; };
let grains: { wax: HTMLCanvasElement; lead: HTMLCanvasElement } | null = null;
const pattern = (x: Ctx, c: string, k: number, s = 74) => {
  const p = canvas(s, s), y = ctx(p); y.fillStyle = luma(c) > .82 ? mix(c, '#7a5cff', .35) : mix(c, '#ffffff', .62); y.fillRect(0, 0, s, s); y.fillStyle = c;
  if (k === 3) y.fillRect(0, 0, s, s / 2);
  else for (const u of [.25, .75]) { y.save(); y.translate(u * s, u * s); y.scale(s / 190, s / 190); if (k === 0) { y.beginPath(); y.arc(0, 0, 32, 0, 7); y.fill(); } else y.fill(new Path2D(k === 1 ? heartP : k === 2 ? starP : flowerP)); y.restore(); }
  return x.createPattern(p, 'repeat')!;
};
const grow = (r: Box | null, x: number, y: number, p: number): Box => { const a = r ?? [W, H, 0, 0]; return [Math.min(a[0], x - p), Math.min(a[1], y - p), Math.max(a[2], x + p), Math.max(a[3], y + p)]; };
const clip = (r: Box): Box | null => { const x = Math.max(0, Math.floor(r[0])), y = Math.max(0, Math.floor(r[1])), a = Math.min(W, Math.ceil(r[2])), b = Math.min(H, Math.ceil(r[3])); return a > x && b > y ? [x, y, a - x, b - y] : null; };
const TAPS: ToolId[] = ['cubo', 'pegatina', 'gota'];
const HISTORY_BYTES = 16e7;

/** Motor de pintura. No sabe nada de React: recibe los ajustes en `settings` y avisa con `events`. */
export class Engine {
  settings!: Settings;
  private P: Ctx; private LN: Ctx; private base = canvas(); private B = ctx(this.base, true); private tmp = canvas(); private X = ctx(this.tmp, true);
  private wall = new Uint8Array(W * H); private sheet: Sheet | null = null;
  private past: Step[] = []; private future: Step[] = []; private dirty: Box | null = null;
  private stroke: { len: number; last: Pt[]; pts: Pt[][]; masks: (Zone | null)[]; pat: CanvasPattern | null } | null = null;
  private view = { x: 0, y: 0, s: 1 }; private fitS = 1;
  private abort = new AbortController(); private ro: ResizeObserver; private soft: { k: string; c: HTMLCanvasElement } | null = null;

  constructor(private stage: HTMLElement, private paper: HTMLElement, private paint: HTMLCanvasElement, private lines: HTMLCanvasElement, private events: Events) {
    this.P = ctx(paint, true); this.LN = ctx(lines); grains ??= { wax: noise(7, .22, .5), lead: noise(91, .3, .62) };
    this.ro = new ResizeObserver(() => this.fit()); this.ro.observe(stage); this.listen();
  }
  destroy() { this.abort.abort(); this.ro.disconnect(); }

  async load(sheet: Sheet | null, png?: ArrayBuffer) {
    const l = await lineLayer(sheet); let img: HTMLImageElement | null = null;
    if (png) { const u = URL.createObjectURL(new Blob([png], { type: 'image/png' })); try { img = await loadImage(u); } finally { URL.revokeObjectURL(u); } }
    if (this.abort.signal.aborted) return;
    this.sheet = sheet; this.wall = l.wall; this.P.clearRect(0, 0, W, H); if (img) this.P.drawImage(img, 0, 0);
    this.LN.clearRect(0, 0, W, H); this.LN.drawImage(l.c, 0, 0); this.fit(); this.notify();
  }
  flatten(w = W, h = H) { const c = canvas(w, h), x = ctx(c); x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.imageSmoothingQuality = 'high'; x.drawImage(this.paint, 0, 0, w, h); x.drawImage(this.lines, 0, 0, w, h); return c; }
  png() { return new Promise<ArrayBuffer>((ok, no) => this.paint.toBlob(b => b ? b.arrayBuffer().then(ok, no) : no(new Error('Sin imagen')), 'image/png')); }

  /* historial: solo se guarda el rectángulo que cambia */
  private notify() { this.events.history(this.past.length > 0, this.future.length > 0); }
  private begin() { this.B.clearRect(0, 0, W, H); this.B.drawImage(this.paint, 0, 0); this.dirty = null; }
  private commit() {
    const b = this.dirty && clip(this.dirty); this.dirty = null; if (!b) return;
    this.past.push({ b, before: this.B.getImageData(...b), after: this.P.getImageData(...b) }); this.future = [];
    let sum = 0; for (let i = this.past.length - 1; i >= 0; i--) { sum += this.past[i].b[2] * this.past[i].b[3] * 8; if (sum > HISTORY_BYTES && i < this.past.length - 3) { this.past.splice(0, i + 1); break; } }
    this.notify(); this.events.save();
  }
  private cancel() { this.stroke = null; this.P.clearRect(0, 0, W, H); this.P.drawImage(this.base, 0, 0); this.dirty = null; }
  undo() { const s = this.past.pop(); if (s) { this.P.putImageData(s.before, s.b[0], s.b[1]); this.future.push(s); this.notify(); this.events.save(); } }
  redo() { const s = this.future.pop(); if (s) { this.P.putImageData(s.after, s.b[0], s.b[1]); this.past.push(s); this.notify(); this.events.save(); } }
  clear() { this.begin(); this.P.clearRect(0, 0, W, H); this.dirty = [0, 0, W, H]; this.commit(); }

  /* trazo */
  private spots(p: Pt): Pt[] {
    const m = this.settings.mirror; if (m === 1) return [p, { ...p, x: W - p.x }]; if (m !== 2) return [p];
    const dx = p.x - W / 2, dy = p.y - H / 2; return Array.from({ length: 8 }, (_, i) => { const a = i * Math.PI / 4, c = Math.cos(a), s = Math.sin(a); return { ...p, x: W / 2 + dx * c - dy * s, y: H / 2 + dx * s + dy * c }; });
  }
  private line(a: Pt, b: Pt, w: number, st: string | CanvasPattern) { const X = this.X; X.strokeStyle = st; X.lineWidth = w; X.lineCap = X.lineJoin = 'round'; X.beginPath(); X.moveTo(a.x, a.y); X.lineTo(b.x + .01, b.y); X.stroke(); }
  private grain(g: HTMLCanvasElement, q: Box) { const X = this.X; X.globalCompositeOperation = 'destination-out'; X.fillStyle = X.createPattern(g, 'repeat')!; X.fillRect(...q); X.globalCompositeOperation = 'source-over'; }
  private dab(c: string, r: number) { const k = c + Math.round(r); if (this.soft?.k !== k) { const n = Math.max(4, Math.ceil(r * 2)), s = canvas(n, n), x = ctx(s), g = x.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2); g.addColorStop(0, c + 'ff'); g.addColorStop(.6, c + 'b0'); g.addColorStop(1, c + '00'); x.fillStyle = g; x.fillRect(0, 0, n, n); this.soft = { k, c: s }; } return this.soft.c; }
  private cut(m: Zone | null | undefined, q: Box) { if (!m) return; const X = this.X; X.save(); X.beginPath(); X.rect(...q); X.clip(); X.globalCompositeOperation = 'destination-in'; X.drawImage(m.c, m.x, m.y); X.restore(); }
  /** Un tramo: se pinta aparte, se recorta a la zona y se pasa al papel. */
  private seg(a: Pt, b: Pt, i: number) {
    const { tool, color: col, size, alpha } = this.settings, { X, P } = this, S = this.stroke!, w = size * b.p, d = Math.hypot(b.x - a.x, b.y - a.y), pad = w * (tool === 'neon' ? 2.4 : .75) + 6;
    const r = grow(grow(null, a.x, a.y, pad), b.x, b.y, pad), q = clip(r); if (!q) return;
    X.clearRect(...q); X.globalAlpha = 1; const n = (f: number) => Math.max(1, Math.ceil(d / f)), at = (t: number) => [a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t];
    switch (tool) {
      case 'lapiz': this.line(a, b, w * .5, col); this.grain(grains!.lead, q); break;
      case 'cera': this.line(a, b, w, col); this.grain(grains!.wax, q); break;
      case 'rotulador': case 'goma': this.line(a, b, w, col); break;
      case 'arcoiris': this.line(a, b, w, fromHsv([S.len * .6 % 360, .72, 1])); break;
      case 'patron': this.line(a, b, w, S.pat ??= pattern(X, col, this.settings.pattern)); break;
      case 'pincel': { const s = this.dab(col, w / 2), k = n(w * .12); X.globalAlpha = .07; for (let j = 0; j < k; j++) { const [x, y] = at(j / k); X.drawImage(s, x - w / 2, y - w / 2, w, w); } break; }
      case 'spray': X.fillStyle = col; for (let j = 0, k = Math.min(260, 14 + n(3) * 5); j < k; j++) { const [x, y] = at(Math.random()), A = Math.random() * 6.283, R = w / 2 * Math.sqrt(Math.random()) * (.5 + Math.random() * .5); X.globalAlpha = .35 + Math.random() * .5; X.beginPath(); X.arc(x + R * Math.cos(A), y + R * Math.sin(A), .8 + Math.random() * 2, 0, 7); X.fill(); } break;
      case 'brillo': {
        this.line(a, b, w, mix(col, '#ffffff', .25)); const cs = ['#ffffff', mix(col, '#ffffff', .7), mix(col, '#2a1a4f', .3), col, '#fff3b0'];
        for (let j = 0, k = Math.ceil(2 + d * w / 50); j < k; j++) { const [u, v] = at(Math.random()), A = Math.random() * 6.283, R = w / 2 * Math.sqrt(Math.random()) * .92, x = u + R * Math.cos(A), y = v + R * Math.sin(A), z = 1 + Math.random() * 2.6; X.fillStyle = cs[Math.floor(Math.random() * 5)]; if (Math.random() < .1) { X.save(); X.translate(x, y); X.scale(z / 13, z / 13); X.fillStyle = '#fff'; X.fill(new Path2D(STICKERS.Destello)); X.restore(); } else X.fillRect(x - z / 2, y - z / 2, z, z); } break;
      }
      case 'neon': X.shadowColor = col; X.shadowBlur = w * 1.3; this.line(a, b, w, col); X.shadowBlur = 0; break;
    }
    this.cut(S.masks[i], q); P.globalAlpha = tool === 'goma' ? 1 : tool === 'neon' ? .5 * alpha : alpha; P.globalCompositeOperation = tool === 'goma' ? 'destination-out' : 'source-over';
    P.drawImage(this.tmp, ...q, ...q); P.globalAlpha = 1; P.globalCompositeOperation = 'source-over';
    this.dirty = grow(grow(this.dirty, r[0], r[1], 0), r[2], r[3], 0);
  }
  /** Centro blanco del neón, siempre por encima del resplandor. */
  private core(i: number) {
    const { X } = this, S = this.stroke!, w = this.settings.size * .42, l = S.pts[i].slice(-10); let r: Box | null = null; for (const p of l) r = grow(r, p.x, p.y, w + 3); const q = r && clip(r); if (!q) return;
    X.clearRect(...q); X.globalAlpha = 1; X.strokeStyle = '#fff'; X.lineWidth = w; X.lineCap = X.lineJoin = 'round'; X.beginPath(); X.moveTo(l[0].x, l[0].y); for (const p of l) X.lineTo(p.x + .01, p.y); X.stroke();
    this.cut(S.masks[i], q); this.P.drawImage(this.tmp, ...q, ...q);
  }
  private colorAt(p: Pt) { const d = this.P.getImageData(Math.max(0, Math.min(W - 1, Math.round(p.x))), Math.max(0, Math.min(H - 1, Math.round(p.y))), 1, 1).data, a = d[3] / 255, f = (i: number) => d[i] * a + 255 * (1 - a); return hex(f(0), f(1), f(2)); }
  private fill(p: Pt) {
    const { color: c, fill, alpha } = this.settings; let same: ((i: number) => boolean) | undefined;
    if (!this.sheet) { // hoja en blanco: rellena la mancha del mismo color
      const D = this.P.getImageData(0, 0, W, H).data, k = (Math.round(p.y) * W + Math.round(p.x)) * 4, z = [D[k], D[k + 1], D[k + 2], D[k + 3]];
      same = j => { const i = j * 4; return Math.abs(D[i + 3] - z[3]) < 60 && (z[3] < 40 || Math.abs(D[i] - z[0]) + Math.abs(D[i + 1] - z[1]) + Math.abs(D[i + 2] - z[2]) < 90); };
    }
    const m = zoneAt(p.x, p.y, this.wall, same); if (!m) return; const t = canvas(m.w, m.h), x = ctx(t);
    if (fill === 1) { const g = x.createLinearGradient(0, 0, 0, m.h), light = luma(c) > .8; g.addColorStop(0, mix(c, '#ffffff', light ? 0 : .7)); g.addColorStop(1, light ? mix(c, '#ff6fc2', .45) : c); x.fillStyle = g; } else x.fillStyle = fill === 2 ? pattern(x, c, this.settings.pattern) : c;
    x.fillRect(0, 0, m.w, m.h); x.globalCompositeOperation = 'destination-in'; x.drawImage(m.c, 0, 0); this.P.globalAlpha = alpha; this.P.drawImage(t, m.x, m.y); this.P.globalAlpha = 1;
    this.dirty = grow(grow(this.dirty, m.x, m.y, 0), m.x + m.w, m.y + m.h, 0);
  }
  private stamp(p: Pt) { const { size, sticker, color } = this.settings, { P } = this, z = size / 90, q = new Path2D(STICKERS[sticker]); P.save(); P.translate(p.x, p.y); P.scale(z, z); P.rotate((Math.random() - .5) * .5); P.lineJoin = 'round'; P.lineWidth = 16; P.strokeStyle = '#fff'; P.shadowColor = '#2a1a4f55'; P.shadowBlur = 8; P.stroke(q); P.shadowColor = '#0000'; P.fillStyle = color; P.fill(q); P.restore(); this.dirty = grow(this.dirty, p.x, p.y, size * .8 + 14); }
  private down(p: Pt) {
    const { tool, help, color } = this.settings; if (tool === 'gota') { this.events.pick(this.colorAt(p)); return; }
    if (tool !== 'goma') this.events.used(color); this.begin(); const s = this.spots(p);
    if (tool === 'cubo' || tool === 'pegatina') { for (const q of s) if (tool === 'cubo') this.fill(q); else this.stamp(q); this.commit(); return; }
    const masks: (Zone | null)[] = [];
    if (help && this.sheet && tool !== 'goma') for (const q of s) { const i = Math.round(q.y) * W + Math.round(q.x); masks.push(masks.find(m => m?.mask[i] === 1) ?? zoneAt(q.x, q.y, this.wall)); }
    this.stroke = { len: 0, last: s, pts: s.map(q => [q]), masks, pat: null }; s.forEach((q, i) => { this.seg(q, q, i); if (tool === 'neon') this.core(i); });
  }
  private move(p: Pt) { const S = this.stroke; if (!S) return; const s = this.spots(p), d = Math.hypot(s[0].x - S.last[0].x, s[0].y - S.last[0].y); if (d < 2) return; S.len += d; s.forEach((q, i) => { this.seg(S.last[i], q, i); if (this.settings.tool === 'neon') { S.pts[i].push(q); this.core(i); } }); S.last = s; }
  finish() { if (this.stroke) { this.stroke = null; this.commit(); } }

  /* vista */
  private place() { const v = this.view; this.paper.style.transform = `translate(${v.x}px,${v.y}px) scale(${v.s})`; }
  fit() { const w = this.stage.clientWidth, h = this.stage.clientHeight; if (!w) return; const m = Math.min(28, w * .05, h * .06), s = this.fitS = Math.min((w - m) / W, (h - m) / H); this.view = { s, x: (w - W * s) / 2, y: (h - H * s) / 2 }; this.place(); }
  private zoom(k: number, x: number, y: number) { const v = this.view, s = Math.max(this.fitS * .8, Math.min(this.fitS * 10, v.s * k)); v.x = x - (x - v.x) * s / v.s; v.y = y - (y - v.y) * s / v.s; v.s = s; this.place(); }
  /** Al soltar, la lámina vuelve a encajar: no hay botones, así que nunca debe quedar perdida fuera de la pantalla. */
  private settle() {
    const v = this.view, w = this.stage.clientWidth, h = this.stage.clientHeight; if (v.s < this.fitS * 1.08) { this.fit(); return; }
    const hold = (p: number, paper: number, room: number) => paper <= room ? (room - paper) / 2 : Math.min(14, Math.max(room - paper - 14, p));
    v.x = hold(v.x, W * v.s, w); v.y = hold(v.y, H * v.s, h); this.place();
  }
  private listen() {
    type S = { x: number; y: number }; const on = new Map<number, S>(), stage = this.stage, o = { signal: this.abort.signal };
    let pinch: (S & { d: number }) | null = null, drawing: number | null = null, pan = false, pen = false, tap: { id: number; p: Pt; a: S } | null = null;
    const at = (e: MouseEvent): S => { const r = stage.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
    const map = (e: PointerEvent): Pt => { const a = at(e), v = this.view; return { x: (a.x - v.x) / v.s, y: (a.y - v.y) / v.s, p: e.pointerType === 'pen' && e.pressure ? .45 + e.pressure * .9 : 1 }; };
    const two = () => { const [a, b] = [...on.values()]; return { d: Math.hypot(a.x - b.x, a.y - b.y), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; };
    stage.addEventListener('pointerdown', e => {
      e.preventDefault(); try { stage.setPointerCapture(e.pointerId); } catch { /* evento simulado */ }
      on.set(e.pointerId, at(e)); if (e.pointerType === 'pen') pen = true;
      if (on.size === 2) { if (this.stroke) this.cancel(); drawing = null; tap = null; pinch = two(); return; } if (on.size > 2) return;
      if (e.button === 1 || (e.pointerType === 'touch' && pen)) { pan = true; return; } if (e.button) return;
      const p = map(e); if (e.pointerType === 'touch' && TAPS.includes(this.settings.tool)) tap = { id: e.pointerId, p, a: at(e) }; else { drawing = e.pointerId; this.down(p); }
    }, o);
    stage.addEventListener('pointermove', e => {
      const was = on.get(e.pointerId); if (!was) return; const now = at(e); on.set(e.pointerId, now);
      if (pinch && on.size >= 2) { const t = two(); this.view.x += t.x - pinch.x; this.view.y += t.y - pinch.y; this.zoom(t.d / (pinch.d || 1), t.x, t.y); pinch = t; return; }
      if (pan) { this.view.x += now.x - was.x; this.view.y += now.y - was.y; this.place(); return; }
      if (drawing === e.pointerId) { const l = e.getCoalescedEvents?.() ?? []; for (const c of l.length ? l : [e]) this.move(map(c)); }
    }, o);
    const end = (e: PointerEvent) => { if (tap?.id === e.pointerId) { const a = at(e); if (e.type === 'pointerup' && Math.hypot(a.x - tap.a.x, a.y - tap.a.y) < 24) this.down(tap.p); tap = null; } on.delete(e.pointerId); if (drawing === e.pointerId) { drawing = null; this.finish(); } if (!on.size) { if (pinch || pan) this.settle(); pinch = null; pan = false; } };
    stage.addEventListener('pointerup', end, o); stage.addEventListener('pointercancel', end, o);
    stage.addEventListener('wheel', e => { e.preventDefault(); const a = at(e); this.zoom(Math.exp(-e.deltaY * .0016), a.x, a.y); this.settle(); }, { passive: false, signal: this.abort.signal });
    stage.addEventListener('contextmenu', e => e.preventDefault(), o);
  }
}
export const defaultSize = (t: ToolId) => TOOLS[t].size;
