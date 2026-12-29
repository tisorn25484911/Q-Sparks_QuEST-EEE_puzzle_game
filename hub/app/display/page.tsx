'use client';
import { useEffect, useState } from 'react';
import { api, left, Trouble, useNow, wait } from '@/lib/client';
import { among, clock, LOGO, story } from '@/lib/stories';
import type { display } from '@/server/reports';
type D = Awaited<ReturnType<typeof display>> & { got: number };
/** For the wall. It knows nothing that a team should not see. */
export default function Display() {
  const [d, setD] = useState<D | null>(null), [off, setOff] = useState(false), [qr, setQr] = useState(''), now = useNow(250);
  useEffect(() => {
    let stop = false;
    void (async () => {
      const key = new URLSearchParams(location.hash.slice(1)).get('key');
      if (key) { history.replaceState(null, '', '/display'); await api('/api/display', { key }).catch(() => {}); }
      while (!stop) { try { const x = await api('/api/display'); setD({ ...x, got: performance.now() }); setOff(false); } catch (e) { if ((e as Trouble).code !== 'offline') { setD(null); setOff(true); } } await wait(2500); }
    })();
    return () => { stop = true; };
  }, []);
  useEffect(() => { if (d?.code) void import('qrcode').then(q => q.toString(`${location.origin}/join#room=${d.code}`, { type: 'svg', margin: 1, color: { dark: '#12181d', light: '#eef0ec' } })).then(setQr); }, [d?.code]);
  if (!d) return <main id="main" className="wall neutral"><img src={LOGO} alt="QSparks" /><span className="sr">{off ? 'This projector is off' : 'One moment'}</span></main>;
  const games = among(d.games), lobby = d.status === 'lobby', over = d.status === 'ended', ms = left(d.leftMs, d.status === 'live', d.got, now);
  return (
    <main id="main" className="wall" data-status={d.status}>
      <div className="triptych" aria-hidden="true" data-n={games.length}>{games.map(g => <div key={g.id} data-era={g.id}><img src={g.scene.tall} alt="" /></div>)}</div>
      <header><img src={LOGO} alt="" /><h1>{d.label}</h1></header>
      {lobby ? <section className="wall-join">{d.code ? <><div className="wall-qr" dangerouslySetInnerHTML={{ __html: qr }} /><div><p className="wall-at">Join at <b>{location.host}</b></p><p className="big-code">{d.code}</p><p>One device per team</p></div></> : <p>The doors are closed. We begin soon.</p>}</section>
        : over ? <section className="wall-over"><h2>Thank you for playing</h2><p className="story">When did you have enough evidence?</p></section>
        : <section className="wall-clock"><p className="huge">{clock(ms)}</p>{d.status === 'paused' && <p>The clock stands still</p>}</section>}
      {d.announcement && <p className="wall-say">{d.announcement}</p>}
      {d.standings.length > 0 ? <div className="wall-places" data-n={games.length}>{d.standings.map(s => <section key={s.game} data-era={s.game} style={{ gridColumn: games.findIndex(g => g.id === s.game) + 1 }}><h2>{story(s.game)?.title}</h2><ol>{s.places.slice(0, 5).map(p => <li key={p.name} value={p.place}><span aria-hidden="true">{p.place}</span> <b>{p.name}</b> <span>{clock(p.usedMs)}</span></li>)}</ol></section>)}</div>
        : <ul className="wall-teams">{d.teams.map(t => <li key={t.name}><b>{t.name}</b>{!lobby && t.games.length > 0 && <span className="wall-games">{t.games.map(g => <i key={g.game} data-era={g.game} data-over={g.done} style={{ '--k': g.share } as React.CSSProperties} title={story(g.game)?.title} />)}</span>}</li>)}</ul>}
      {!lobby && !d.standings.length && d.teams.some(t => t.games.length) && <p className="wall-key">{games.map(g => <span key={g.id}><i data-era={g.id} />{g.title}</span>)}</p>}
      {lobby && !d.teams.length && <p className="wall-key">{d.joined} teams are in</p>}
    </main>
  );
}
