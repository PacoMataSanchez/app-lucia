import { useState, type PointerEvent } from 'react';
import { fromHsv, toHsv, type Hsv } from '../core/color';
import { Dialog, Swatches } from './ui';

export function ColorPicker({ color, mine, onUse, onKeep, onClose }: { color: string; mine: string[]; onUse: (c: string) => void; onKeep: (c: string) => void; onClose: () => void }) {
  const [hsv, setHsv] = useState<Hsv>(() => toHsv(color)); const [h, s, v] = hsv, now = fromHsv(hsv), hue = fromHsv([h, 1, 1]);
  const drag = (f: (x: number, y: number) => Hsv) => {
    const go = (e: PointerEvent<HTMLDivElement>) => { const r = e.currentTarget.getBoundingClientRect(), c = (t: number) => Math.max(0, Math.min(1, t)); setHsv(f(c((e.clientX - r.left) / r.width), c((e.clientY - r.top) / r.height))); };
    return { onPointerDown: (e: PointerEvent<HTMLDivElement>) => { e.currentTarget.setPointerCapture(e.pointerId); go(e); }, onPointerMove: (e: PointerEvent<HTMLDivElement>) => { if (e.buttons) go(e); } };
  };
  return <Dialog title="Elige cualquier color" onClose={onClose}><div className="pick">
    <div id="sv" style={{ '--h': hue } as React.CSSProperties} {...drag((x, y) => [h, x, 1 - y])}><i style={{ left: `${s * 100}%`, top: `${(1 - v) * 100}%`, background: now }} /></div>
    <div id="hue" {...drag(x => [Math.min(359.9, x * 360), s, v])}><i style={{ left: `${h / 3.6}%`, background: hue }} /></div>
    <Swatches id="mine" colors={mine} onPick={c => setHsv(toHsv(c))} />
    <div className="row"><button className="btn" onClick={() => onUse(now)}>Usar este color</button><button className="btn alt soft" onClick={() => onKeep(now)}>Guardar color</button></div></div>
  </Dialog>;
}
