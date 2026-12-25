'use client';
import { useEffect, useState } from 'react';
import { Say } from './ui';
import { api, Trouble } from '@/lib/client';
import { clock, GAMES, OUTCOME } from '@/lib/stories';
import type { report } from '@/server/reports';
type R = Awaited<ReturnType<typeof report>>;
export function Report({ id }: { id: string }) {
  const [r, setR] = useState<R | null>(null), [e, setE] = useState<string | null>(null), [game, setGame] = useState('');
  useEffect(() => { api<R>(`/api/host/${id}/reports`).then(setR, x => setE((x as Trouble).message)); }, [id]);
  if (!r) return <Say text={e ?? 'One moment'} />;
  const parts = r.stages.filter(s => s.entered > 0), hard = [...r.stages].filter(s => s.entered > 0 && s.solved < s.entered && s.entered > 1).sort((a, b) => a.solved / a.entered - b.solved / b.entered)[0];
  return (
    <div className="report">
      <div className="row"><a className="btn" href={`/api/host/${id}/reports?file=team-results`} download>Download results</a><a className="btn" href={`/api/host/${id}/reports?file=stage-visits`} download>Download details</a></div>
      <div className="scroll"><table className="even"><caption>Teams</caption><thead><tr><th scope="col"><span className="sr">Team</span></th>{GAMES.map(g => <th key={g.id} scope="col">{g.title}</th>)}</tr></thead><tbody>{r.grid.map(t => <tr key={t.seat}><th scope="row">{t.name}</th>{t.games.map(g => <td key={g.game}>{g.status === 'unplayed' ? <><span className="sr">Not played</span><span className="fine" aria-hidden="true">–</span></> : <><b>{g.result ? OUTCOME[g.result.outcome] : 'Still open'}</b><span className="fine">{g.done} of {g.stages} parts{g.result && `, ${clock(g.result.usedMs)}`}{g.hintsTeam + g.hintsHost > 0 && `, ${g.hintsTeam + g.hintsHost} ${g.hintsTeam + g.hintsHost === 1 ? 'hint' : 'hints'}`}{g.provisional && ', look at it again'}</span></>}</td>)}</tr>)}</tbody></table></div>
      {parts.length > 0 && <><div className="filters"><h2 id="parts">Parts</h2><label><span className="sr">Which story</span><select value={game} onChange={x => setGame(x.target.value)}><option value="">Every story</option>{GAMES.map(g => <option key={g.id} value={g.id}>{g.title}</option>)}</select></label></div>
      <div className="scroll"><table aria-labelledby="parts"><thead><tr>{['', 'Solved', 'Usual time, solved', 'Usual time, not solved', 'Misses', 'After a hint'].map(h => <th key={h} scope="col">{h || <span className="sr">Part</span>}</th>)}</tr></thead><tbody>{parts.filter(s => !game || s.game === game).map(s => <tr key={s.game + s.stage}><th scope="row">{s.stage}<span className="fine">{s.title}</span></th><td>{s.entered ? `${s.solved} of ${s.entered}` : '–'}</td><td>{s.medianSolvedMs != null ? <>{clock(s.medianSolvedMs)} <span className="fine">{s.solved} {s.solved === 1 ? 'team' : 'teams'}</span></> : '–'}</td><td>{s.medianOpenMs != null ? <>{clock(s.medianOpenMs)} <span className="fine">{s.entered - s.solved} {s.entered - s.solved === 1 ? 'team' : 'teams'}</span></> : '–'}</td><td>{s.fails}</td><td>{s.helped ? `${s.helpedSolved} of ${s.helped} went on` : '–'}</td></tr>)}</tbody></table></div>
      <details><summary>How to read this</summary><p className="fine">Solved counts only the teams that came to a part. The usual time is the median. A team that went on after a hint may have done so without it.</p></details></>}
      {hard && <p>The hardest place tonight was <b>{hard.stage}</b> in {hard.title}. {hard.solved} of {hard.entered} got through.</p>}
      {r.standings.map(s => <div key={s.game} className="scroll"><table><caption>{GAMES.find(g => g.id === s.game)?.title}, best times</caption><thead><tr><th scope="col">Place</th><th scope="col">Team</th><th scope="col">Time</th><th scope="col">With a clue</th></tr></thead><tbody>{s.places.map(p => <tr key={p.name}><td>{p.place}</td><th scope="row">{p.name}</th><td>{clock(p.usedMs)}</td><td>{p.assisted ? 'Yes' : 'No'}</td></tr>)}</tbody></table></div>)}
    </div>
  );
}
