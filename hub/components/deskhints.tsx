'use client';
import { useEffect, useRef, useState } from 'react';
import { Panel, Say } from './ui';
import { api, insist, newId, Trouble } from '@/lib/client';
import { inline } from '@/lib/stories';
import type { preview, Sent } from '@/server/host';
const group = <T,>(a: T[], k: (x: T) => string) => { const m = new Map<string, T[]>(); for (const x of a) m.set(k(x), [...(m.get(k(x)) ?? []), x]); return [...m]; };
export type Target = { seats: string[] | 'all' | 'help'; focus?: Record<string, string> };
type P = Awaited<ReturnType<typeof preview>>;
/** First the host reads what would go out, then sends it once. Teams that would get the same words stand together. */
export function HintPanel({ id, target, onClose }: { id: string; target: Target; onClose: (said?: string) => void }) {
  const [p, setP] = useState<P | null>(null), [focus, setFocus] = useState(target.focus ?? {}), [seats, setSeats] = useState(target.seats), [sent, setSent] = useState<{ sent: number; results: Sent[] } | null>(null), [e, setE] = useState<string | null>(null), [busy, setBusy] = useState(false), command = useRef(newId());
  const look = async (f = focus, s = seats) => { setE(null); setSent(null); setP(null); command.current = newId(); try { setP(await api(`/api/host/${id}/hints/preview`, { seats: s, focus: f })); } catch (x) { setE((x as Trouble).message); } };
  useEffect(() => { void look(); }, []); // eslint-disable-line
  const go = async () => { setBusy(true); try { setSent(await insist(`/api/host/${id}/hints/send`, { commandId: command.current, previewId: p!.id })); } catch (x) { setE((x as Trouble).message); } setBusy(false); };
  const ok = p?.items.filter(i => i.ok) ?? [], no = p?.items.filter(i => !i.ok) ?? [], groups = group(ok, i => (i.ok ? `${i.game} ${i.scope} ${i.tier}` : '')).map(([, g]) => g);
  const count = (s: typeof sent) => { const by = group(s!.results.filter(r => r.outcome !== 'Sent'), r => r.outcome).map(([k, v]) => `${v.length} ${inline(k)}`); return [`${s!.sent} sent`, ...by].join(', '); };
  return (
    <Panel title={sent ? 'Sent' : 'The next hint'} wide onClose={() => onClose(sent ? count(sent) : undefined)}>
      <Say text={e} bad />{!p && !e && <p role="status">Looking where everybody is</p>}
      {sent ? <><p role="status"><b>{count(sent)}</b></p>{sent.results.some(r => r.outcome !== 'Sent') && <ul className="skipped">{group(sent.results.filter(r => r.outcome !== 'Sent'), r => r.outcome).map(([why, a]) => <li key={why}><b>{a.map(r => r.name).join(', ')}</b> {why}</li>)}</ul>}<div className="row"><button className="btn primary" onClick={() => onClose(count(sent))}>Back to the room</button>{sent.results.some(r => r.outcome !== 'Sent') && <button className="btn" onClick={() => { const s = sent.results.filter(r => r.outcome !== 'Sent').map(r => r.seat); setSeats(s); void look(focus, s); }}>Look again at the others</button>}</div></>
        : p && <>
          {groups.map(g => { const i = g[0] as Extract<P['items'][number], { ok: true }>; return <article key={`${i.scope}${i.tier}${i.game}`} className="would"><h3>{g.map(x => x.name).join(', ')}</h3><p className="fine">{i.game}, {i.stage}, {inline(i.task)}. Hint {i.tier + 1} of {i.size}</p><p>{i.text}</p></article>; })}
          {no.length > 0 && <><h3>{ok.length ? 'These get nothing' : 'Nobody can get a hint now'}</h3><ul className="skipped">{group(no, i => (!i.ok && i.tasks ? i.seat : !i.ok ? i.why : '')).map(([k, a]) => { const i = a[0]; return !i.ok && <li key={k}><b>{a.map(x => x.name).join(', ')}</b> {i.why}{i.tasks && <span className="row">{i.tasks.map(t => <button key={t.scope} className="btn small" onClick={() => { const f = { ...focus, [i.seat]: t.scope }; setFocus(f); void look(f); }}>{t.name}</button>)}</span>}</li>; })}</ul></>}
          {ok.length > 0 && <p className="fine">It costs them nothing.</p>}
          <div className="row"><button className="btn primary" disabled={!ok.length || busy} onClick={() => void go()}>{ok.length > 1 ? `Send to ${ok.length} teams` : 'Send it'}</button><button className="btn" onClick={() => void look()}>Look again</button><button className="btn" onClick={() => onClose()}>Back</button></div></>}
    </Panel>
  );
}
