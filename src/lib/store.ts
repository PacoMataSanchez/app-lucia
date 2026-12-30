// Todo se guarda en este dispositivo (IndexedDB). Si el navegador no lo permite, queda en memoria hasta cerrar.
export interface Kid { id: string; name: string; age: number; av: string; mine?: string[] }
export interface Work { id: string; pid: string; sheet: string; t: number; thumb: string }
interface Schema { kids: Kid[]; works: Work[]; [px: `px:${string}`]: ArrayBuffer }

const DB = 'pintar', VERSION = 1; // al cambiar el formato: subir VERSION y migrar en onupgradeneeded
const memory = new Map<string, unknown>();
let opening: Promise<IDBDatabase | null> | null = null;
let persistent = true;

const open = () => opening ??= new Promise(ok => {
  const fail = () => { persistent = false; ok(null); };
  try {
    const r = indexedDB.open(DB, VERSION);
    r.onupgradeneeded = e => { if (e.oldVersion < 1) r.result.createObjectStore('kv'); };
    r.onsuccess = () => ok(r.result); r.onerror = fail; r.onblocked = fail;
  } catch { fail(); }
});
const run = async <T>(mode: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest<T>): Promise<T | undefined> => {
  const db = await open(); if (!db) return undefined;
  return new Promise((ok, no) => { const t = db.transaction('kv', mode), r = f(t.objectStore('kv')); t.oncomplete = () => ok(r.result); t.onerror = t.onabort = () => no(t.error); });
};
export const isPersistent = () => persistent;
export async function get<K extends keyof Schema>(k: K): Promise<Schema[K] | undefined> {
  if (memory.has(k as string)) return memory.get(k as string) as Schema[K];
  try { return await run('readonly', s => s.get(k as string)) as Schema[K] | undefined; } catch { return undefined; }
}
export async function set<K extends keyof Schema>(k: K, v: Schema[K]) {
  memory.set(k as string, v);
  try { await run('readwrite', s => s.put(v, k as string)); if (persistent) memory.delete(k as string); } catch { persistent = false; }
}
export async function del(k: keyof Schema) { memory.delete(k as string); try { await run('readwrite', s => s.delete(k as string) as IDBRequest<undefined>); } catch { /* ya no estaba */ } }
export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
