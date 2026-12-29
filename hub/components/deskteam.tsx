'use client';
import { useEffect, useState } from 'react';
import { Field, Panel, Say } from './ui';
import { api, newId, Trouble, wait } from '@/lib/client';
import { clock, minutes, OUTCOME, sameAs } from '@/lib/stories';
import type { detail } from '@/server/host';
type D = Awaited<ReturnType<typeof detail>>;
const time = (d: unknown) => (d ? new Date(d as string).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit' }) : '–');
const WHAT: Record<string, string> = { right: 'Got it', wrong: 'Did not work', open: 'Something was still empty' };
const HINT: Record<string, string> = { team: 'They asked', host: 'From you', scheduled: 'By the clock' };
/** One team, from what the server has checked. It never shows what they typed, and it cannot see their table. */
export function TeamPanel({ id, seat, live, over, onClose, onHint, roster }: { id: string; seat: string; live: boolean; over: boolean; serverTime: string; onClose: () => void; onHint: (focus?: Record<string, string>) => void; roster: (b: object, done?: string) => Promise<any> }) {
  const [d, setD] = useState<D | null>(null), [e, setE] = useState<string | null>(null), [note, setNote] = useState(''), [said, setSaid] = useState<string | null>(null), [code, setCode] = useState<string | null>(null), [ask, setAsk] = useState(false);
  useEffect(() => { let stop = false; void (async () => { while (!stop) { try { const x = await api<D>(`/api/host/${id}/teams/${seat}`); if (!stop) setD(x); } catch (x) { if ((x as Trouble).code !== 'offline') setE((x as Trouble).message); } await wait(3000); } })(); return () => { stop = true; }; }, [id, seat]);
  const send = async (x: React.FormEvent) => { x.preventDefault(); try { await api(`/api/host/${id}/messages`, { commandId: newId(), seat, text: note }); setNote(''); setSaid('Sent.'); } catch (t) { setE((t as Trouble).message); } };
  return (
    <aside className="side" aria-label={d?.name ?? 'Team'}>
      <div className="side-head"><h2>{d?.name ?? 'One moment'}</h2><button className="btn small" onClick={onClose}>Close</button></div><Say text={e} bad />
      {d && <>
        <p className="fine">{d.doing}, {d.online ? 'connected' : `last seen at ${time(d.lastSeen)}`}{d.size && `, ${d.size} people`}</p>
        {d.now && <section><h3>{d.now.title}</h3><p><b>{d.now.stage ?? 'At the end'}</b>{d.now.stage && !sameAs(d.now.task, d.now.stage) && <> {d.now.task}</>}</p>{d.now.standing.map((s, i) => <p key={i}>{s}</p>)}</section>}
        {live && d.tasks.length > 0 && <section>{d.hint.ok ? <><h3>Next hint</h3><p className="fine">{d.hint.ladder.name}, {d.hint.tier + 1} of {d.hint.ladder.size}</p><p>{d.hint.text}</p><button className="btn primary" onClick={() => onHint()}>Look at it and send</button></> : d.hint.why === 'Choose a task' ? <><h3>Which task needs a hint?</h3><div className="row">{d.tasks.map(t => <button key={t.scope} className="btn small" onClick={() => onHint({ [seat]: t.scope })}>{t.name}</button>)}</div></> : <><h3>No hint now</h3><p>{d.hint.why}</p></>}</section>}
        {!over && <form onSubmit={send}><Field label="A note to this team">{p => <textarea {...p} rows={2} maxLength={400} value={note} onChange={x => { setNote(x.target.value); setSaid(null); }} required />}</Field><Say text={said} /><button className="btn small">Send note</button></form>}
        <section><h3>The way so far</h3>{d.runs.map(r => <details key={r.id} open={d.now?.game === r.game && !r.result}><summary><b>{r.title}</b> {r.kind === 'practice' ? 'Practice' : r.result ? OUTCOME[r.result.outcome] : ''} <span className="fine">{clock(r.usedMs)} used{r.debitMs ? `, ${clock(r.debitMs)} of it charged` : ''}</span></summary><ol className="visits">{r.visits.map((v, i) => <li key={i}><b>{v.stage}</b> <span className="fine">{time(v.enteredAt)}, {minutes(v.activeMs)}{v.solved ? ', solved' : ''}{v.fails ? `, ${v.fails} did not work` : ''}</span></li>)}</ol></details>)}{!d.runs.length && <p className="fine">Nothing played yet.</p>}</section>
        {d.moves.length > 0 && <details><summary>Latest tries</summary><ul className="visits">{d.moves.slice(0, 12).map((m, i) => <li key={i}>{WHAT[m.outcome] ?? m.outcome} <span className="fine">{m.stage}, {time(m.at)}</span></li>)}</ul></details>}
        {d.hints.length > 0 && <details><summary>Hints and clues</summary><ul className="visits">{d.hints.map(h => <li key={h.id}>{(h.text as string[]).join(' ')} <span className="fine">{HINT[h.source]}{h.cost_ms ? ` for ${clock(h.cost_ms)}` : ''}, {time(h.created_at)}. {h.expired_at ? 'Came too late and was not shown' : h.acknowledged_at ? 'Put away' : h.displayed_at ? 'On their screen' : 'On its way'}</span></li>)}</ul></details>}
        {!over && <section><h3>Their laptop</h3>{code ? <p className="secret"><b>{code}</b> Enter it under Join a room on the new laptop. It works for ten minutes.</p> : <button className="btn small" onClick={() => void roster({ do: 'transfer', seat }).then(x => x?.code && setCode(x.code))}>Move them to another laptop</button>} <button className="btn small quiet-danger" onClick={() => setAsk(true)}>Take them out</button></section>}
      </>}
      {ask && <Panel title={`Take ${d?.name} out`} onClose={() => setAsk(false)}><p>Their seat is free again. What they did stays in the report.</p><div className="row"><button className="btn danger" onClick={() => void roster({ do: 'remove', seat }, `${d?.name} is out of the room.`).then(() => { setAsk(false); onClose(); })}>Take them out</button><button className="btn primary" onClick={() => setAsk(false)}>Back</button></div></Panel>}
    </aside>
  );
}
