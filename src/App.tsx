import { useCallback, useEffect, useRef, useState } from 'react';
import { Dialog } from './components/ui';
import type { Sheet } from './core/sheets';
import * as store from './lib/store';
import type { Kid, Work } from './lib/store';
import { Editor } from './screens/Editor';
import { Home } from './screens/Home';
import { Profiles } from './screens/Profiles';

export function App() {
  const [ready, setReady] = useState(false), [kids, setKids] = useState<Kid[]>([]), [works, setWorks] = useState<Work[]>([]);
  const [kidId, setKidId] = useState<string | null>(null), [tab, setTab] = useState('Todos'), [open, setOpen] = useState<{ sheet: Sheet | null; id: string } | null>(null), [again, setAgain] = useState<{ sheet: Sheet; work: Work } | null>(null);
  const latest = useRef<Work[]>([]), queue = useRef(Promise.resolve());
  useEffect(() => { void Promise.all([store.get('kids'), store.get('works')]).then(([k = [], w = []]) => { latest.current = w; setKids(k); setWorks(w); setReady(true); }); }, []);
  const kid = kids.find(k => k.id === kidId);
  const putKids = (k: Kid[]) => { setKids(k); void store.set('kids', k); };
  const putWorks = (w: Work[]) => { latest.current = w; setWorks(w); return store.set('works', w); };
  const enter = (k: Kid) => { setTab('Todos'); setKidId(k.id); void navigator.storage?.persist?.().catch(() => false); };

  const openId = open?.id, openSheet = open?.sheet?.id ?? '';
  const save = useCallback((thumb: string, png: Promise<ArrayBuffer>) => {
    if (!openId || !kidId) return; const w: Work = { id: openId, pid: kidId, sheet: openSheet, t: Date.now(), thumb };
    latest.current = [...latest.current.filter(x => x.id !== w.id), w]; setWorks(latest.current);
    queue.current = queue.current.then(async () => { await store.set(`px:${w.id}`, await png); await store.set('works', latest.current); }).catch(() => { /* se reintenta en el siguiente guardado */ });
  }, [openId, openSheet, kidId]);
  const start = async (sheet: Sheet | null, id = store.newId()) => { await queue.current; setAgain(null); setOpen({ sheet, id }); };
  const choose = (sheet: Sheet | null, w?: Work) => { if (w) return void start(sheet, w.id); const old = sheet && works.filter(x => x.pid === kidId && x.sheet === sheet.id).sort((a, b) => b.t - a.t)[0]; if (sheet && old) setAgain({ sheet, work: old }); else void start(sheet); };

  if (!ready) return null;
  if (!kid) return <Profiles kids={kids} onEnter={enter} onCreate={k => { putKids([...kids, k]); enter(k); }} onUpdate={k => putKids(kids.map(x => x.id === k.id ? k : x))}
    onDelete={k => { for (const w of works) if (w.pid === k.id) void store.del(`px:${w.id}`); void putWorks(works.filter(w => w.pid !== k.id)); putKids(kids.filter(x => x.id !== k.id)); }} />;
  if (open) return <Editor key={open.id} kid={kid} sheet={open.sheet} workId={open.id} onSave={save} onBack={() => setOpen(null)} onKeep={mine => putKids(kids.map(x => x.id === kid.id ? { ...kid, mine } : x))} />;
  return <><Home kid={kid} works={works.filter(w => w.pid === kid.id)} tab={tab} onTab={setTab} onOpen={choose} onSwitch={() => setKidId(null)} />
    {again && <Dialog title="Ya empezaste esta lámina" onClose={() => setAgain(null)}><p>¿Quieres seguir con la tuya o pintar otra desde cero?</p><div className="row"><button className="btn" onClick={() => void start(again.sheet, again.work.id)}>Seguir</button><button className="btn alt soft" onClick={() => void start(again.sheet)}>Pintar otra</button></div></Dialog>}</>;
}
