import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Avatar, AVATARS } from '../components/Avatar';
import { Dialog } from '../components/ui';
import { AGES } from '../core/ages';
import { drawHero } from '../lib/hero';
import { isPersistent, newId, type Kid } from '../lib/store';

interface Props { kids: Kid[]; onEnter: (k: Kid) => void; onCreate: (k: Kid) => void; onUpdate: (k: Kid) => void; onDelete: (k: Kid) => void }

export function Profiles(p: Props) {
  const hero = useRef<HTMLCanvasElement>(null), [adding, setAdding] = useState(false), [adult, setAdult] = useState<'gate' | 'open' | null>(null);
  useEffect(() => { drawHero(hero.current!).catch(() => { /* la portada es solo decorativa */ }); }, []);
  return <main id="who" className="view"><div>
    <canvas id="hero" ref={hero} width={840} height={630} role="img" aria-label="Un gatito coloreado dentro de una taza" />
    {!p.kids.length || adding ? <NewProfile first={!p.kids.length} suggested={AVATARS[p.kids.length % AVATARS.length]} onCreate={p.onCreate} onCancel={() => setAdding(false)} /> : <div>
      <h1>¿Quién pinta hoy?</h1>
      <div className="kids">{p.kids.map(k => <button className="kid" key={k.id} onClick={() => p.onEnter(k)}><Avatar id={k.av} />{k.name}<small>{k.age} años</small></button>)}</div>
      <div className="row"><button className="btn" id="add" onClick={() => setAdding(true)}>Nuevo perfil</button><button className="btn alt" id="adult" onClick={() => setAdult('gate')}>Zona de adultos</button></div>
    </div>}
  </div>
    {adult === 'gate' && <Gate onOk={() => setAdult('open')} onClose={() => setAdult(null)} />}
    {adult === 'open' && <Adults {...p} onClose={() => setAdult(null)} />}
  </main>;
}

function NewProfile({ first, suggested, onCreate, onCancel }: { first: boolean; suggested: string; onCreate: (k: Kid) => void; onCancel: () => void }) {
  const [name, setName] = useState(''), [age, setAge] = useState(8), [av, setAv] = useState(suggested);
  const submit = (e: FormEvent) => { e.preventDefault(); onCreate({ id: newId(), name: name.trim() || 'Artista', age, av }); };
  return <div><h1>Crea tu perfil</h1><form onSubmit={submit}>
    <label htmlFor="nm">Tu apodo<input type="text" id="nm" maxLength={14} autoComplete="off" value={name} onChange={e => setName(e.target.value)} /></label>
    <div role="group" aria-label="Edad"><b>¿Cuántos años tienes?</b><div className="ages">{AGES.map(n => <button type="button" key={n} data-n={n} aria-pressed={n === age} onClick={() => setAge(n)}>{n}</button>)}</div></div>
    <div role="group" aria-label="Avatar"><b>Elige tu personaje</b><div className="avs">{AVATARS.map(a => <button type="button" key={a} aria-label={a} aria-pressed={a === av} onClick={() => setAv(a)}><Avatar id={a} /></button>)}</div></div>
    <div className="row flat"><button className="btn">A pintar</button>{!first && <button type="button" className="btn alt" onClick={onCancel}>Cancelar</button>}</div>
  </form></div>;
}

/** Control parental: la App Store lo exige antes de compras y enlaces externos. */
export function Gate({ onOk, onClose }: { onOk: () => void; onClose: () => void }) {
  const [[a, b]] = useState(() => [12 + Math.floor(Math.random() * 7), 6 + Math.floor(Math.random() * 4)]), [v, setV] = useState(''), [bad, setBad] = useState(false);
  return <Dialog title="Zona de adultos" onClose={onClose}><form id="gate" onSubmit={e => { e.preventDefault(); if (+v === a * b) onOk(); else setBad(true); }}>
    <label htmlFor="gateA">Para entrar, resuelve {a} × {b}<input type="number" id="gateA" inputMode="numeric" autoComplete="off" value={v} onChange={e => setV(e.target.value)} /></label>
    <p role="alert">{bad && 'No es correcto. Prueba otra vez.'}</p>
    <div className="row flat"><button className="btn">Entrar</button><button className="btn alt soft" type="button" onClick={onClose}>Cancelar</button></div>
  </form></Dialog>;
}

function Adults({ kids, onUpdate, onDelete, onClose }: Props & { onClose: () => void }) {
  const [sure, setSure] = useState<Kid | null>(null);
  if (sure) return <Dialog key="sure" title={`¿Borrar el perfil de ${sure.name}?`} onClose={() => setSure(null)}><p>También se borran todos sus dibujos. No se puede deshacer.</p><div className="row"><button className="btn bad" onClick={() => { onDelete(sure); setSure(null); }}>Sí, borrar</button><button className="btn alt soft" onClick={() => setSure(null)}>No</button></div></Dialog>;
  return <Dialog key="adults" title="Zona de adultos" onClose={onClose}>
    <div id="adList">{kids.map(k => <div className="line" key={k.id}><b>{k.name}</b><select aria-label={`Edad de ${k.name}`} value={k.age} onChange={e => onUpdate({ ...k, age: +e.target.value })}>{AGES.map(n => <option key={n} value={n}>{n} años</option>)}</select><button className="btn bad" onClick={() => setSure(k)}>Borrar</button></div>)}</div>
    <p>{isPersistent() ? 'Los perfiles y dibujos se guardan solo en este dispositivo. Si borras los datos del navegador, se pierden.' : 'Este navegador no permite guardar. Los dibujos se perderán al cerrar.'}</p>
    <div className="row"><button className="btn" id="adX" onClick={onClose}>Cerrar</button></div>
  </Dialog>;
}
