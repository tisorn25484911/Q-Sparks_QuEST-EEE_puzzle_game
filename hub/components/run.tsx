import { clock, OUTCOME } from '@/lib/stories';
import type { Run } from '@/server/reports';
/** What one run cost and where the time went. Every figure is said once. */
export const outcome = (r: Pick<Run, 'kind' | 'result' | 'status' | 'continued'>) => (r.continued ? (r.result?.complete ? 'Finished in practice' : 'Practice') : r.result ? OUTCOME[r.result.outcome] : r.status === 'abandoned' ? 'Left behind' : 'Still open');
export function Figures({ r }: { r: Run }) {
  const x = r.result, rows: [string, string][] = [];
  if (x) rows.push(['Time on the clock', `${clock(x.usedMs)} of ${clock(r.limitMs)}`], ['Time you played', clock(x.activeMs)]);
  rows.push(['Time paid for hints and tries', clock(r.debitMs)], ['Wrong tries', String(r.fails)], ['Experiments', String(r.experiments)], ['Hints', String(r.hintsTeam)]);
  if (r.hintsHost) rows.push(['Clues from the host', String(r.hintsHost)]);
  if (r.hintsScheduled) rows.push(['Free clues', String(r.hintsScheduled)]);
  return <dl className="figures">{rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>;
}
export function Journey({ r }: { r: Run }) {
  const most = Math.max(1, ...r.stages.map(s => r.visits.filter(v => v.stage === s.title).reduce((n, v) => n + v.activeMs, 0)));
  return (
    <ol className="journey">
      {r.stages.map(s => { const v = r.visits.filter(x => x.stage === s.title), ms = v.reduce((n, x) => n + x.activeMs, 0); return <li key={s.id} data-done={s.done}><b>{s.title}</b><span className="track"><i style={{ width: `${(100 * ms) / most}%` }} /></span><span>{v.length ? clock(ms) : <><span className="sr">Not reached</span><span aria-hidden="true">–</span></>}</span>{v.length > 0 && <span className="fine">{s.done ? 'Solved' : 'Reached'}{v.length > 1 ? `, ${v.length} visits` : ''}</span>}</li>; })}
    </ol>
  );
}
