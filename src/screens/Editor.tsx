import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import { ColorPicker } from '../components/ColorPicker';
import { Dialog, IconButton, Swatches } from '../components/ui';
import { bandOf, startOf } from '../core/ages';
import { luma, PALETTE } from '../core/color';
import type { Sheet } from '../core/sheets';
import { H, W } from '../lib/canvas';
import { defaultSize, Engine, type Settings } from '../lib/engine';
import { get, type Kid } from '../lib/store';
import { EASY, FILLS, MIRRORS, PATTERNS, STICKERS, TOOL_IDS, TOOLS, type ToolId } from '../lib/tools';

interface Props { kid: Kid; sheet: Sheet | null; workId: string; onSave: (thumb: string, png: Promise<ArrayBuffer>) => void; onKeep: (colors: string[]) => void; onBack: () => void }

export function Editor({ kid, sheet, workId, onSave, onKeep, onBack }: Props) {
  const band = bandOf(kid.age), start = startOf(kid.age);
  const stage = useRef<HTMLDivElement>(null), paper = useRef<HTMLDivElement>(null), paint = useRef<HTMLCanvasElement>(null), lines = useRef<HTMLCanvasElement>(null), tray = useRef<HTMLDivElement>(null), engine = useRef<Engine>(null);
  const [set, setSet] = useState<Omit<Settings, 'size'>>({ tool: start.tool, color: PALETTE[0], alpha: 1, help: start.help, mirror: 0, fill: 0, pattern: 0, sticker: 'Corazón' });
  const [sizes, setSizes] = useState<Partial<Record<ToolId, number>>>({}), [recent, setRecent] = useState<string[]>([]), [hist, setHist] = useState([false, false]);
  const [more, setMore] = useState(band !== 'a'), [dialog, setDialog] = useState<'color' | 'clear' | null>(null), [msg, setMsg] = useState('');
  const prev = useRef<ToolId>(start.tool), save = useRef(onSave), { tool, color } = set, size = sizes[tool] ?? defaultSize(tool);
  const patch = (p: Partial<Settings>) => setSet(s => ({ ...s, ...p }));
  const choose = useCallback((t: ToolId) => setSet(s => { if (s.tool !== 'gota' && s.tool !== 'goma') prev.current = s.tool; return { ...s, tool: t }; }), []);
  useEffect(() => { save.current = onSave; }, [onSave]);

  const flush = useRef(() => { });
  useEffect(() => {
    let timer = 0, dirty = false; const ac = new AbortController();
    const e = engine.current = new Engine(stage.current!, paper.current!, paint.current!, lines.current!, {
      history: (u, r) => setHist([u, r]), used: c => setRecent(l => l[0] === c ? l : [c, ...l.filter(x => x !== c)].slice(0, 10)),
      pick: c => { setSet(s => ({ ...s, color: c, tool: prev.current })); setMsg('Color copiado'); }, save: () => { dirty = true; clearTimeout(timer); timer = window.setTimeout(() => flush.current(), 900); }
    });
    flush.current = () => { clearTimeout(timer); if (!dirty) return; dirty = false; save.current(e.flatten(480, 360).toDataURL('image/jpeg', .85), e.png()); };
    void get(`px:${workId}`).then(px => e.load(sheet, px)).catch(() => setMsg('No se ha podido abrir el dibujo'));
    document.addEventListener('visibilitychange', () => { if (document.hidden) { e.finish(); flush.current(); } }, { signal: ac.signal });
    window.addEventListener('pagehide', () => flush.current(), { signal: ac.signal });
    window.addEventListener('keydown', k => { if ((k.ctrlKey || k.metaKey) && k.key.toLowerCase() === 'z' && !document.querySelector('dialog[open]')) { k.preventDefault(); if (k.shiftKey) e.redo(); else e.undo(); } }, { signal: ac.signal });
    return () => { ac.abort(); e.finish(); flush.current(); e.destroy(); };
  }, [sheet, workId]);
  useEffect(() => { if (engine.current) engine.current.settings = { ...set, size }; }, [set, size, sheet, workId]);
  useEffect(() => { if (!msg) return; const t = setTimeout(() => setMsg(''), 2200); return () => clearTimeout(t); }, [msg]);

  const pick = (c: string) => patch({ color: c, ...(tool === 'goma' && { tool: prev.current }) });
  const download = () => engine.current!.flatten().toBlob(b => { if (!b) return setMsg('No se ha descargado');
    // En iPhone y iPad, «Guardar imagen» solo existe dentro de la hoja de compartir.
    const file = new File([b], `${sheet?.id ?? 'dibujo'}.png`, { type: 'image/png' }), ios = /iPhone|iPad/.test(navigator.userAgent) || (navigator.userAgent.includes('Macintosh') && navigator.maxTouchPoints > 1);
    if (ios && navigator.canShare?.({ files: [file] })) return void navigator.share({ files: [file] }).catch((e: Error) => { if (e.name !== 'AbortError') setMsg('No se ha guardado'); });
    const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = `${sheet?.id ?? 'dibujo'}.png`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9000); }, 'image/png');
  const chip = (label: string, on: boolean, act: () => void, svg?: string) => <button className="chip" key={label} aria-pressed={on} aria-label={label} onClick={act}>{svg ? <svg viewBox="-46 -46 92 92" aria-hidden="true"><path d={svg} fill="currentColor" /></svg> : label}</button>;
  const strokes = tool !== 'cubo' && tool !== 'gota', ids = more ? TOOL_IDS : EASY, mine = kid.mine ?? [];

  return <main id="edit" className={`view ${band}`} style={{ '--c': color, '--on': luma(color) > .55 ? '#2a1a4f' : '#fff' } as CSSProperties}>
    <div id="top"><IconButton icon="back" label="Volver" onClick={() => { engine.current?.finish(); flush.current(); onBack(); }} /><b>{sheet?.name ?? 'Hoja en blanco'}</b>
      <IconButton icon="undo" label="Deshacer" disabled={!hist[0]} onClick={() => engine.current?.undo()} /><IconButton icon="redo" label="Rehacer" disabled={!hist[1]} onClick={() => engine.current?.redo()} />
      <IconButton icon="clear" label="Empezar de nuevo" onClick={() => setDialog('clear')} /><IconButton icon="save" label="Descargar imagen" onClick={download} /></div>
    <div id="stage" ref={stage}><div id="paper" ref={paper}><canvas id="paint" ref={paint} width={W} height={H} /><canvas id="lines" ref={lines} width={W} height={H} /></div>
      <div id="zoom"><IconButton icon="zin" label="Acercar" onClick={() => engine.current?.zoom(1.5)} /><IconButton icon="zout" label="Alejar" onClick={() => engine.current?.zoom(1 / 1.5)} /><IconButton icon="zfit" label="Ver entero" onClick={() => engine.current?.fit()} /></div></div>
    <div id="opts" role="toolbar" aria-label="Opciones de la herramienta">
      {tool === 'cubo' && FILLS.map((n, i) => chip(n, set.fill === i, () => patch({ fill: i })))}
      {(tool === 'patron' || (tool === 'cubo' && set.fill === 2)) && PATTERNS.map((n, i) => chip(n, set.pattern === i, () => patch({ pattern: i })))}
      {tool === 'pegatina' && Object.entries(STICKERS).map(([n, d]) => chip(n, set.sticker === n, () => patch({ sticker: n }), d))}
      {strokes && <label htmlFor="sz">Tamaño<input id="sz" type="range" min={6} max={tool === 'pegatina' ? 320 : 180} value={size} onChange={e => setSizes({ ...sizes, [tool]: +e.target.value })} /></label>}
      {strokes && sheet && tool !== 'goma' && tool !== 'pegatina' && chip('No salirse', set.help, () => patch({ help: !set.help }))}
      {tool !== 'gota' && chip(MIRRORS[set.mirror], set.mirror > 0, () => patch({ mirror: (set.mirror + 1) % 3 }))}
      {more && !['goma', 'gota', 'pegatina', 'neon'].includes(tool) && <label htmlFor="al">Transparencia<input id="al" type="range" min={0} max={90} value={Math.round(100 - set.alpha * 100)} onChange={e => patch({ alpha: 1 - +e.target.value / 100 })} /></label>}
      {tool === 'gota' && <p>Toca un color del dibujo para usarlo</p>}
    </div>
    <aside id="side"><button id="now" onClick={() => setDialog('color')}>Más colores</button><Swatches id="pal" colors={[...mine.slice(0, 6), ...PALETTE]} current={color} onPick={pick} />{recent.length > 0 && <p>Usados hace poco</p>}<Swatches id="rec" colors={recent} current={color} onPick={pick} /></aside>
    <div id="tray" ref={tray} role="toolbar" aria-label="Herramientas">
      {ids.map(t => <button key={t} data-t={t} aria-pressed={t === tool} onClick={() => choose(t)}><span className="art" dangerouslySetInnerHTML={{ __html: TOOLS[t].icon }} /><span className="tag">{TOOLS[t].name}</span></button>)}
      {!more && <button data-t="mas" onClick={() => setMore(true)}><span className="art"><svg viewBox="0 0 50 104" aria-hidden="true"><circle cx="25" cy="46" r="22" fill="#fff" /><path d="M25 34V58M13 46H37" stroke="#2a1a4f" strokeWidth="5" strokeLinecap="round" /></svg></span><span className="tag">Más</span></button>}
    </div>
    {dialog === 'color' && <ColorPicker color={color} mine={mine} onClose={() => setDialog(null)} onUse={c => { pick(c); setDialog(null); }} onKeep={c => { onKeep([c, ...mine.filter(x => x !== c)].slice(0, 16)); setMsg('Color guardado'); }} />}
    {dialog === 'clear' && <Dialog title="¿Borrar los colores?" onClose={() => setDialog(null)}><p>La lámina vuelve a quedar en blanco. Puedes recuperarlos con la flecha de deshacer.</p><div className="row"><button className="btn bad" onClick={() => { engine.current?.clear(); setDialog(null); }}>Sí, borrar</button><button className="btn alt soft" onClick={() => setDialog(null)}>No</button></div></Dialog>}
    <div id="msg" role="status" className={msg ? 'on' : ''}>{msg}</div>
  </main>;
}
