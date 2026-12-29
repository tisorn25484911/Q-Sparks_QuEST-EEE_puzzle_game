'use client';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Figures, Journey, outcome } from '@/components/run';
import { TeamShell } from '@/components/team';
import { Say } from '@/components/ui';
import { api, tabName, Trouble, useTeamed } from '@/lib/client';
import { story } from '@/lib/stories';
import type { Run } from '@/server/reports';

export default function Page() { return <TeamShell cards><Result /></TeamShell>; }
function Result() {
  const { attempt } = useParams<{ attempt: string }>(), team = useTeamed(), router = useRouter(), [r, setR] = useState<Run | null>(null), [e, setE] = useState<string | null>(null);
  useEffect(() => { api<{ runs: Run[] }>('/api/me/results').then(m => { const x = m.runs.find(y => y.id === attempt); if (x) setR(x); else setE('There is no result by that name.'); }, x => setE((x as Trouble).message)); }, [attempt]);
  if (!r) return <main id="main" className="middle"><Say text={e ?? 'One moment'} /></main>;
  const g = story(r.game)!, again = async (what: object, to: string = r.game) => { try { await api('/api/me/play', { tab: await tabName(), generation: team.beat!.hand.generation, what }); router.push(`/play/${to}`); } catch (x) { setE((x as Trouble).message); } };
  // the next story that this crew has not begun yet. It is a suggestion, and every other one is as near as the button beside it
  const next = r.result?.complete ? team.beat?.cards?.find(c => c.can.includes('start')) : undefined;
  // a different question each time somebody looks at another run, and the same one for the same run
  const ask = g.reflect[parseInt(r.id.slice(0, 6), 16) % g.reflect.length];
  return (
    <main id="main" className="result" data-era={r.game}>
      <img className="band" src={g.scene.wide} alt="" />
      <p className="when">{g.where}</p>
      <h1>{g.title}</h1>
      <p className="verdict">{outcome(r)}{r.kind === 'practice' && !r.continued && team.beat?.room && ', for practice'}</p>
      {r.provisional && <p className="fine">Your host will look at this result again, because the venue lost its connection.</p>}
      <div className="two"><section><h2>Your way through</h2><Journey r={r} /></section><section><h2>What it took</h2><Figures r={r} /></section></div>
      <blockquote><h2>Talk about it</h2><p className="story">{ask}</p></blockquote>
      <Say text={e} bad />
      <div className="row"><Link className="btn primary" href="/terminal">Back to the stories</Link>{next && team.beat?.hand.mine && <button className="btn" onClick={() => void again({ do: 'open', game: next.game }, next.game)}>Go on to {next.title}</button>}{r.result && team.beat?.hand.mine && <button className="btn" onClick={() => void again({ do: 'replay', game: r.game })}>Play again</button>}{(r.status === 'timed_out' || r.status === 'frozen') && team.beat?.hand.mine && <button className="btn" onClick={() => void again({ do: 'continue', attempt: r.id })}>Continue where it stopped</button>}</div>
    </main>
  );
}
