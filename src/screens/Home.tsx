import type { ReactNode } from 'react';
import { Avatar } from '../components/Avatar';
import { CATEGORIES, sheetsFor } from '../core/ages';
import { SHEETS, type Sheet } from '../core/sheets';
import { sheetUrl } from '../lib/canvas';
import type { Kid, Work } from '../lib/store';

interface Props { kid: Kid; works: Work[]; tab: string; onTab: (t: string) => void; onOpen: (s: Sheet | null, w?: Work) => void; onSwitch: () => void }
const byId = new Map(SHEETS.map(s => [s.id, s])), urls = new Map(SHEETS.map(s => [s.id, sheetUrl(s)]));

export function Home({ kid, works, tab, onTab, onOpen, onSwitch }: Props) {
  const mine = [...works].sort((a, b) => b.t - a.t), all = tab === 'Todos', { forYou, more } = sheetsFor(kid.age, all ? undefined : tab);
  const card = (s: Sheet | null, w?: Work) => <button className="sheet" key={w?.id ?? s?.id ?? 'blanco'} data-s={s?.id ?? ''} data-w={w?.id} onClick={() => onOpen(s, w)}>
    {w ? <img src={w.thumb} alt="" /> : s ? <img src={urls.get(s.id)} alt="" loading="lazy" /> : <i />}{s?.name ?? 'Hoja en blanco'}
    <small>{w ? new Date(w.t).toLocaleDateString('es', { day: 'numeric', month: 'long' }) : s?.cat ?? 'Dibuja lo que quieras'}</small></button>;
  const work = (w: Work) => card(byId.get(w.sheet) ?? null, w);
  return <main id="home" className="view">
    <header><button id="me" aria-label="Cambiar de perfil" onClick={onSwitch}><Avatar id={kid.av} /></button><h1>Hola, {kid.name}</h1><button className="btn alt" id="toWho" onClick={onSwitch}>Cambiar de perfil</button></header>
    <nav className="tabs" aria-label="Categorías">{['Todos', 'Mis dibujos', ...CATEGORIES].map(t => <button key={t} aria-pressed={t === tab} onClick={() => onTab(t)}>{t}</button>)}</nav>
    <div id="list" key={tab}>{tab === 'Mis dibujos'
      ? mine.length ? <Section title="Mis dibujos">{mine.map(work)}</Section> : <p className="empty">Aquí aparecerán tus dibujos. Elige una lámina y empieza a pintar.</p>
      : <>{all && mine.length > 0 && <Section title="Sigue pintando">{mine.slice(0, 3).map(work)}</Section>}
        {(all || forYou.length > 0) && <Section title="Para ti">{all && card(null)}{forYou.map(s => card(s))}</Section>}
        {more.length > 0 && <Section title="Más láminas">{more.map(s => card(s))}</Section>}</>}</div>
  </main>;
}
const Section = ({ title, children }: { title: string; children: ReactNode }) => <section><h2>{title}</h2><div className="grid">{children}</div></section>;
