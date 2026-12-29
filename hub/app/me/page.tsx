'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Top } from '@/components/bar';
import { MailCode } from '@/components/mail';
import { Figures, Journey, outcome } from '@/components/run';
import { Panel, Say } from '@/components/ui';
import { api, Trouble } from '@/lib/client';
import { among, clock } from '@/lib/stories';
import type { Run } from '@/server/reports';

type Mine = { name: string; kind: string; linked: boolean; mail: boolean; runs: Run[]; best: Record<string, number | null> };
export default function Me() {
  const router = useRouter(), [m, setM] = useState<Mine | null>(null), [e, setE] = useState<string | null>(null), [code, setCode] = useState<string | null>(null), [ask, setAsk] = useState<'' | 'move' | 'mail' | 'out'>('');
  const load = () => api<Mine>('/api/me/results').then(setM, x => ((x as Trouble).code === 'signed_out' ? router.replace('/') : setE((x as Trouble).message)));
  useEffect(() => { void load(); }, []); // eslint-disable-line
  const out = async () => { await api('/api/me/leave', {}).catch(() => {}); try { sessionStorage.clear(); localStorage.clear(); if ('caches' in window) for (const k of await caches.keys()) await caches.delete(k); } catch { /* nothing was kept */ } location.replace('/'); };
  if (!m) return <main id="main" className="middle">{e ? <div className="card-plain"><h1>My statistics</h1><p>{e}</p><Link className="btn primary" href="/">Back to the entrance</Link></div> : <p role="status">One moment</p>}</main>;
  const guest = m.kind === 'guest', events = m.runs.some(r => r.kind === 'official'), back = () => setAsk('');
  const move = () => { setAsk('move'); if (!code) api<{ code: string }>('/api/me/keep', {}).then(r => setCode(r.code), x => { back(); setE((x as Trouble).message); }); };
  return (
    <>
      <Top home="/terminal" links={[['/terminal', 'Stories'], ['/me', 'My statistics']]}><span className="who"><b>{m.name}</b></span></Top>
      <main id="main" className="mine">
        <div className="head"><h1>My statistics</h1><div className="row">{m.runs.length > 0 && <a className="btn small" href="/api/me/results?file=csv" download>Download</a>}{guest ? <button className="btn small" onClick={move}>Play on another device</button> : m.mail && !m.linked && <button className="btn small" onClick={() => setAsk('mail')}>Keep with my email</button>}<button className="btn small" onClick={() => setAsk('out')}>Sign out</button></div></div>
        <Say text={e} bad />
        <ul className="bests">{among(Object.keys(m.best)).map(g => <li key={g.id} data-era={g.id}><h2>{g.title}</h2>{m.best[g.id] != null ? <p><b>{clock(m.best[g.id]!)}</b> <span className="fine">best time</span></p> : <p className="fine">{m.runs.some(x => x.game === g.id) ? 'Not finished in time yet' : 'Not played yet'}</p>}</li>)}</ul>
        {['official', 'practice'].map(k => { const list = m.runs.filter(r => r.kind === k); return list.length > 0 && <section key={k}><h2>{k === 'official' ? 'At the event' : events ? 'For practice' : 'Your runs'}</h2>{list.map(r => <details key={r.id} className="run"><summary><b>{r.title}</b><span>{outcome(r)}</span><span className="fine">{r.startedAt && new Date(r.startedAt).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })}</span></summary><div className="two"><Journey r={r} /><Figures r={r} /></div></details>)}</section>; })}
      </main>
      {ask === 'move' && <Panel title="Play on another device" onClose={back}><p>Choose Explore freely there and enter this code.</p><p className="big-code" role="status">{code ?? '…'}</p><div className="row"><button className="btn primary" onClick={back}>Done</button>{m.mail && !m.linked && <button className="btn" onClick={() => setAsk('mail')}>Use my email instead</button>}</div></Panel>}
      {ask === 'mail' && <Panel title={guest ? 'Use my email' : 'Keep with my email'} onClose={back}><p>You will find these stories again wherever you sign in. We keep them for a year after your last visit.</p><MailCode label="Save" done={(email, c) => api('/api/me/link', { email, code: c }).then(() => { back(); void load(); })} /><div className="row"><button className="btn" onClick={back}>Back</button></div></Panel>}
      {ask === 'out' && <Panel title="Sign out" onClose={back}><p>{m.linked ? 'You can come back with your email.' : guest ? 'You can only come back with your code. It stands under Play on another device.' : 'Only your host can bring you back in.'}</p><div className="row"><button className="btn primary" onClick={() => void out()}>Sign out</button><button className="btn" onClick={back}>Stay</button></div></Panel>}
    </>
  );
}
