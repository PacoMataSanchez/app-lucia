import { useEffect, useRef, type ReactNode } from 'react';

const PATHS = { back: 'M14 5l-7 7 7 7', undo: 'M8 5L4 9l4 4M4 9h10a5 5 0 0 1 0 10h-4', redo: 'M16 5l4 4-4 4M20 9H10a5 5 0 0 0 0 10h4', clear: 'M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13', save: 'M12 4v11M7 11l5 5 5-5M5 20h14', zin: 'M12 5v14M5 12h14', zout: 'M5 12h14', zfit: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5' };

export function IconButton({ icon, label, onClick, disabled }: { icon: keyof typeof PATHS; label: string; onClick: () => void; disabled?: boolean }) {
  return <button className="ic" id={icon} aria-label={label} onClick={onClick} disabled={disabled}><svg viewBox="0 0 24 24" aria-hidden="true"><path d={PATHS[icon]} /></svg></button>;
}

export function Dialog({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { const d = ref.current!; if (!d.open) d.showModal(); return () => d.close(); }, []);
  return <dialog ref={ref} aria-label={title} onCancel={e => { e.preventDefault(); onClose(); }}><h2>{title}</h2>{children}</dialog>;
}

export function Swatches({ id, colors, current, onPick }: { id: string; colors: string[]; current?: string; onPick: (c: string) => void }) {
  return <div className="sw" id={id}>{colors.map((c, i) => <button key={i} data-c={c} style={{ background: c }} aria-label={`Color ${c}`} aria-pressed={c === current} onClick={() => onPick(c)} />)}</div>;
}
