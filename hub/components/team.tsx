'use client';
// What stands around every page of a team: the bar at the top, the words of the host, and the three things that stop the page.
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState, type ReactNode } from 'react';
import { api, left, Teamed, useNow, useTeam, useTeamed, type Team } from '@/lib/client';
import { MODES } from '@/lib/stories';
import { Top } from './bar';
import { Clock, Panel } from './ui';

export function TeamShell({ children, cards, playing }: { children: ReactNode; cards?: boolean; playing?: boolean }) {
  const team = useTeam({ cards }), { beat, gone } = team, router = useRouter(), room = beat?.room;
  useEffect(() => { if (gone?.code === 'signed_out') router.replace('/'); }, [gone, router]);
  if (gone && gone.code !== 'signed_out') return <main id="main" className="middle"><div className="card-plain"><h1>{gone.code === 'seat_moved' ? 'Your team has moved' : 'This seat is closed'}</h1><p>{gone.message}</p><Link className="btn primary" href="/">Back to the entrance</Link></div></main>;
  return (
    <Teamed.Provider value={team}>
      {!playing && <Bar />}
      {children}
      {!playing && <Voice />}
      {beat && !beat.hand.mine && beat.seat?.status !== 'pending' && <Panel title="Your team is open somewhere else" firm><div className="row"><button className="btn primary" onClick={() => void team.sync({ takeOver: true })}>Play here instead</button></div></Panel>}
      {room?.status === 'paused' && beat?.active && playing && <div className="curtain" role="alertdialog" aria-label="The clock has stopped"><div><h2>The host has stopped the clock</h2><p>Nothing is lost.</p></div></div>}
    </Teamed.Provider>
  );
}
export function useClocks(team: Team) {
  const now = useNow(), b = team.beat, room = b?.room ?? null;
  return { room: room && ['live', 'paused'].includes(room.status) ? left(room.leftMs, room.status === 'live', b!.got, now) : null, mission: b?.active && b.active.status !== 'ready' ? left(b.active.clock.leftMs, b.active.clock.running, b!.got, now) : null };
}
export function Bar() {
  const team = useTeamed(), { beat, offline } = team, c = useClocks(team), room = beat?.room, home = room?.status === 'lobby' ? '/lobby' : '/terminal';
  return (
    <Top home={home} title={room?.label} tag={room && room.status !== 'ended' ? MODES[room.mode as 'festival'].name : undefined} links={[[home, 'Stories'], ['/me', 'My statistics']]}>
      <span className="who"><b>{beat?.team.name ?? ''}</b><Link_ offline={offline} /></span>
      {c.room != null && <Clock label="Room" ms={c.room} tone={room?.status === 'paused' ? 'still' : c.room < 300_000 ? 'low' : undefined} />}
    </Top>
  );
}
export const Link_ = ({ offline }: { offline: number }) => <span className="fine" role="status">{offline > 1 ? 'Reconnecting' : 'Connected'}</span>;

export function Hand() {
  const team = useTeamed(), h = team.beat?.help, [busy, setBusy] = useState(false);
  if (!team.beat?.room || team.beat.room.status === 'ended') return null;
  const go = async (up: boolean) => { setBusy(true); try { await api('/api/me/help', { up }); await team.sync(); } catch { /* the beat shows it */ } setBusy(false); };
  return h ? <button className="btn small up" disabled={busy} onClick={() => void go(false)}>{h.status === 'acknowledged' ? 'Your host is coming' : 'Hand is up'} <span className="fine">Take it down</span></button> : <button className="btn small" disabled={busy} onClick={() => void go(true)}>Ask for your host</button>;
}
/** Clues and words from the host. They stand in a corner, they never take the keyboard, and they stay until somebody puts them away. */
export function Voice({ children }: { children?: ReactNode }) {
  const team = useTeamed(), b = team.beat, [away, setAway] = useState<string[]>([]);
  const put = (id: string) => { setAway(a => [...a, id]); void api('/api/me/receipts', { ids: [id] }).catch(() => {}); };
  const clues = (b?.clues ?? []).filter(c => !away.includes(c.id)), notes = (b?.notes ?? []).filter(n => !n.read && !away.includes(n.id));
  return (
    <aside className="voice" aria-live="polite" aria-label="From your host">
      {children}
      {notes.slice(-2).map(n => <div key={n.id} className="slip"><h3>{n.kind === 'note' ? 'For your team' : 'For everybody'}</h3><p>{n.text}</p><button className="btn small" onClick={() => put(n.id)}>Put away</button></div>)}
      {clues.slice(-1).map(c => <div key={c.id} className="slip clue"><h3>{c.source === 'host' ? 'A clue from your host' : 'A free clue'}</h3><p className="fine">{c.title}</p>{c.text.map((t, i) => <p key={i}>{t}</p>)}<button className="btn small" onClick={() => put(c.id)}>Put away</button></div>)}
    </aside>
  );
}
