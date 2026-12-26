'use client';
// What every page needs to talk to the server: one way to ask, one name for this tab, and the heartbeat of a team.
import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import type { Synced } from '@/server/play';

export class Trouble extends Error { constructor(public code: string, text: string, public status: number, public data: Record<string, any> = {}) { super(text); } }
export const LOST = 'The connection dropped. Please try again.';
export async function api<T = any>(url: string, body?: unknown, o: { timeout?: number; keepalive?: boolean } = {}): Promise<T> {
  let r: Response;
  try { r = await fetch(url, { method: body === undefined ? 'GET' : 'POST', cache: 'no-store', keepalive: o.keepalive, signal: AbortSignal.timeout(o.timeout ?? 12_000), headers: body === undefined ? {} : { 'content-type': 'application/json', 'x-qsparks': '1' }, body: body === undefined ? undefined : JSON.stringify(body) }); }
  catch { throw new Trouble('offline', LOST, 0); }
  const d = await r.json().catch(() => null);
  if (!r.ok || !d) throw d?.error ? new Trouble(d.error.code, d.error.text, r.status, d.error) : new Trouble('offline', LOST, r.status >= 500 ? 0 : r.status);
  return d as T;
}
export const wait = (ms: number) => new Promise(r => setTimeout(r, ms));
/** Asks again, with the same id, until the server has answered. Only for requests that carry an id of their own. */
export async function insist<T>(url: string, body: unknown, trying: (n: number) => void = () => {}): Promise<T> {
  for (let n = 0; ; n++) { try { const r = await api<T>(url, body); trying(0); return r; } catch (e) { if (!(e instanceof Trouble) || e.code !== 'offline') { trying(0); throw e; } trying(n + 1); await wait(Math.min(5000, 600 * 2 ** n) * (0.7 + Math.random() * 0.6)); } }
}
/** Over plain http, as on a laptop that serves a hall by its own Wi-Fi, a browser keeps randomUUID to itself. */
export const newId = (): string => crypto.randomUUID?.() ?? [...crypto.getRandomValues(new Uint8Array(16))].map((b, i) => (i === 6 ? (b & 15) | 64 : i === 8 ? (b & 63) | 128 : b).toString(16).padStart(2, '0')).join('').replace(/^(.{8})(.{4})(.{4})(.{4})/, '$1-$2-$3-$4-');
export const useNow = (ms = 500) => { const [n, set] = useState(0); useEffect(() => { set(performance.now()); const t = setInterval(() => set(performance.now()), ms); return () => clearInterval(t); }, [ms]); return n; };

// A tab that was duplicated carries the same name as the first one. The lock tells them apart.
let tab: Promise<string> | null = null;
export const tabName = () => (tab ??= (async () => {
  let id = sessionStorage.getItem('qs-tab') ?? newId();
  if (navigator.locks) { const hold = (name: string) => new Promise<boolean>(ok => { void navigator.locks.request(`qs-${name}`, { ifAvailable: true }, l => { ok(!!l); return l ? new Promise(() => {}) : undefined; }); }); if (!(await hold(id))) { id = newId(); await hold(id); } }
  sessionStorage.setItem('qs-tab', id);
  return id;
})());

export type Beat = Synced & { got: number };
export type Team = {
  beat: Beat | null; tab: string; offline: number; gone: Trouble | null; savedAt: string | null;
  sync(o?: { takeOver?: boolean }): Promise<Beat | null>;
  /** Pages say what they have and what they still want before each beat. */
  ask: React.RefObject<() => Record<string, unknown>>; heard: React.RefObject<(b: Beat) => void>; quiet: React.RefObject<boolean>;
};
export function useTeam(o: { cards?: boolean; every?: number } = {}): Team {
  const [beat, setBeat] = useState<Beat | null>(null), [t, setTab] = useState(''), [offline, setOffline] = useState(0), [gone, setGone] = useState<Trouble | null>(null), [savedAt, setSaved] = useState<string | null>(null);
  const ask = useRef<() => Record<string, unknown>>(() => ({})), heard = useRef<(b: Beat) => void>(() => {}), quiet = useRef(false), shown = useRef(new Set<string>()), told = useRef(new Set<string>()), running = useRef<Promise<Beat | null> | null>(null), cards = !!o.cards;
  const sync = useCallback(async (w: { takeOver?: boolean } = {}): Promise<Beat | null> => {
    if (running.current) { await running.current; if (!w.takeOver) return null; }
    const go = (async () => {
      const id = await tabName(); setTab(id);
      const now = [...shown.current].filter(x => !told.current.has(x)).slice(0, 40);
      try {
        const b = { ...(await api<Synced>('/api/me/sync', { tab: id, cards, shown: now, ...w, ...ask.current() })), got: performance.now() };
        now.forEach(x => told.current.add(x));
        for (const x of [...b.clues, ...b.notes]) if (!document.hidden) shown.current.add(x.id);
        setBeat(b); setOffline(0); setGone(null); if (b.savedAt) setSaved(b.savedAt); heard.current(b); return b;
      } catch (e) { if (e instanceof Trouble && e.code !== 'offline' && e.code !== 'server' && e.code !== 'slow_down') setGone(e); else setOffline(n => n + 1); return null; }
    })();
    running.current = go;
    try { return await go; } finally { running.current = null; }
  }, [cards]);
  useEffect(() => {
    let stop = false, timer: ReturnType<typeof setTimeout>, bad = 0;
    const loop = async () => {
      if (stop) return;
      const b = quiet.current ? null : await sync(); bad = b || quiet.current ? 0 : bad + 1;
      const every = o.every ?? (b?.room && ['live', 'lobby', 'paused'].includes(b.room.status) ? 2000 : 4000);
      if (!stop) timer = setTimeout(loop, quiet.current ? 400 : bad ? Math.min(5000, 1000 * 2 ** bad) * (0.7 + Math.random() * 0.6) : every * (0.9 + Math.random() * 0.2));
    };
    void loop();
    const back = () => { if (!document.hidden) void sync(); };
    document.addEventListener('visibilitychange', back); addEventListener('online', back);
    return () => { stop = true; clearTimeout(timer); document.removeEventListener('visibilitychange', back); removeEventListener('online', back); };
  }, [sync, o.every]);
  return { beat, tab: t, offline, gone, savedAt, sync, ask, heard, quiet };
}
/** What is left now, counted on from the last beat. The server's figure always wins when it comes. */
export const left = (ms: number, running: boolean, got: number, now: number) => (running ? ms - Math.max(0, now - got) : ms);
export const Teamed = createContext<Team | null>(null);
export const useTeamed = () => useContext(Teamed)!;
