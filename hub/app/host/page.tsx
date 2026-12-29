'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Top } from '@/components/bar';
import { Field, Say } from '@/components/ui';
import { api, Trouble } from '@/lib/client';
import { among, count, MODES } from '@/lib/stories';

const STATUS: Record<string, string> = { lobby: 'Not started', live: 'Running', paused: 'Paused', ended: 'Over', archived: 'Put away' };
/** Rooms that organisers often book: long enough for one of the shorter stories, an evening on which everybody plays what they like, and all of them. */
const lengths = (n: number) => (n > 3 ? [[55, 'One story'], [75, 'A festival'], [150, 'All four stories']] : [[45, 'One story'], [75, 'A festival'], [110, 'All three stories']]) as [number, string][];
const named = (l: string[]) => (l.length > 1 ? `${l.slice(0, -1).join(', ')} and ${l[l.length - 1]}` : l[0]);
type Room = { id: string; label: string; status: string; mode: string; seats: number; capacity: number; created_at: string };
export default function Host() {
  const router = useRouter(), [d, setD] = useState<{ name: string; honour: boolean; games: string[]; rooms: Room[] } | null>(null), [making, setMaking] = useState(false), [e, setE] = useState<string | null>(null), [busy, setBusy] = useState(false);
  const [f, set] = useState({ label: '', capacity: 10, minutes: 75, mode: 'festival' as 'festival' | 'competition', approval: 'open', paper: 'printed', ranking: false, names: true, progress: true, scheduled: 'suggest', cooldown: 2, days: 30, story: '' });
  useEffect(() => { api('/api/rooms').then(setD, () => {}); }, []);
  const up = (x: Partial<typeof f>) => set({ ...f, ...x }), games = among(d?.games ?? []), total = games.reduce((n, g) => n + g.clockMinutes, 0), tight = games.filter(g => f.minutes < g.clockMinutes + 10).map(g => g.title);
  const make = async (ev: React.FormEvent) => {
    ev.preventDefault(); setBusy(true); setE(null);
    try { const r = await api('/api/rooms', { label: f.label, mode: f.mode, capacity: f.capacity, minutes: f.minutes, approval: f.approval, paper: f.paper, ranking: f.ranking && f.mode === 'competition', display: { names: f.names, progress: f.progress }, hints: { scheduled: f.scheduled, cooldownSeconds: f.cooldown * 60 }, retentionDays: f.days, suggest: f.story || null }); router.push(`/host/rooms/${r.id}`); }
    catch (x) { setE((x as Trouble).message); setBusy(false); }
  };
  const pick = <K extends keyof typeof f>(k: K, name: string, opts: [(typeof f)[K], string, string?][]) => <fieldset><legend>{name}</legend>{opts.map(([v, t, n]) => <label key={String(v)} className="pick"><input type="radio" name={k} checked={f[k] === v} onChange={() => up({ [k]: v } as never)} /><span><b>{t}</b>{n && <span className="fine">{n}</span>}</span></label>)}</fieldset>;
  const number = (k: 'capacity' | 'minutes' | 'cooldown' | 'days', name: string, min: number, max: number) => <Field label={name}>{p => <input {...p} className="short" type="number" min={min} max={max} value={f[k]} onChange={x => up({ [k]: Number(x.target.value) } as never)} />}</Field>;
  return (
    <>
      <Top home="/host" links={[['/host', 'Your rooms']]}><span className="who"><b>{d?.name}</b></span><button className="bar-link" onClick={() => void api('/api/host/leave', {}).finally(() => location.replace('/'))}>Sign out</button></Top>
      <main id="main" className="mine">
        <div className="head"><h1>{making ? 'A new room' : 'Your rooms'}</h1>{!making && <button className="btn primary" onClick={() => setMaking(true)}>Open a new room</button>}</div>
        {!making && <ul className="rooms">{d?.rooms.map(r => <li key={r.id}><Link href={`/host/rooms/${r.id}`}><b>{r.label}</b><span>{STATUS[r.status]}</span><span className="fine">{r.seats} {r.seats === 1 ? 'team' : 'teams'}, {new Date(r.created_at).toLocaleDateString('en-GB', { dateStyle: 'medium' })}</span></Link></li>)}{d?.rooms.length === 0 && <li>There are none yet.</li>}</ul>}
        {making && <form className="maker" onSubmit={make}>
          <Field label="Name of the room">{p => <input {...p} value={f.label} onChange={x => up({ label: x.target.value })} maxLength={60} autoFocus required />}</Field>
          <div className="row">{number('capacity', 'Teams', 1, 10)}{number('minutes', 'Minutes', 5, 240)}<div className="presets">{lengths(games.length).map(([m, t]) => <button type="button" key={m} className="btn small" aria-pressed={f.minutes === m} onClick={() => up({ minutes: m })}>{t}</button>)}</div></div>
          {tight.length > 0 ? <p className="fine note">{f.minutes} minutes are too short for {named(tight)}.</p> : f.minutes < total + 10 && <p className="fine note">The {count(games.length)} stories take {total} minutes together. Most teams will not finish them all.</p>}
          {pick('mode', 'When a team leaves a story', [['festival', 'Its clock waits', MODES.festival.name], ['competition', 'Its clock runs on', MODES.competition.name]])}
          {f.mode === 'competition' && d?.honour && <p className="fine note">The answers can be found online. Change the puzzles before you give prizes.</p>}
          <details><summary>More settings</summary>
            {pick('approval', 'At the door', [['open', 'Teams come straight in'], ['approval', 'You let each team in'], ['seat_code', 'Each team has a seat code']])}
            {pick('paper', 'Papers', [['printed', 'Printed, on the tables'], ['digital', 'On the screen']])}{f.paper === 'printed' && <p className="links under"><Link href="/table" target="_blank">How to lay the tables</Link></p>}
            <Field label="Suggest a story">{p => <select {...p} value={f.story} onChange={x => up({ story: x.target.value })}><option value="">None</option>{games.map(g => <option key={g.id} value={g.id}>{g.title}</option>)}</select>}</Field>
            {pick('scheduled', 'When a team is slow', [['suggest', 'Tell me'], ['off', 'Say nothing'], ['automatic', 'Send the next hint', 'Never in Decoherence.']])}
            {f.scheduled === 'automatic' && number('cooldown', 'Minutes between two hints', 1, 30)}
            <fieldset><legend>On the projector</legend><label className="pick"><input type="checkbox" checked={f.names} onChange={x => up({ names: x.target.checked })} /><span><b>Names of teams</b></span></label><label className="pick"><input type="checkbox" checked={f.progress} onChange={x => up({ progress: x.target.checked })} disabled={!f.names} /><span><b>How far each one is</b></span></label>{f.mode === 'competition' && <label className="pick"><input type="checkbox" checked={f.ranking} onChange={x => up({ ranking: x.target.checked })} /><span><b>The best times, once it is over</b></span></label>}</fieldset>
            {number('days', 'Days until everything is deleted', 1, 365)}
          </details>
          <p className="plain">Up to {f.capacity} {f.capacity === 1 ? 'team' : 'teams'} for {f.minutes} minutes. {f.approval === 'open' ? 'They come straight in.' : f.approval === 'approval' ? 'You let each one in.' : 'Each one needs its seat code.'} {f.paper === 'printed' ? 'Printed kits on the tables.' : 'No paper.'} {f.scheduled === 'automatic' ? 'Slow teams get hints by themselves.' : 'Only you send hints.'} {f.ranking && f.mode === 'competition' ? 'The best times are shown at the end.' : 'No ranking.'}</p>
          <Say text={e} bad /><div className="row"><button className="btn primary" disabled={busy}>Open the room</button><button type="button" className="btn" onClick={() => setMaking(false)}>Back</button></div>
        </form>}
      </main>
    </>
  );
}
