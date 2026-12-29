'use client';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { Cards, Suggested } from '@/components/cards';
import { Hand, TeamShell, useClocks } from '@/components/team';
import { Panel, Say } from '@/components/ui';
import { api, tabName, Trouble, useTeamed } from '@/lib/client';
import { clock, story, type GameId } from '@/lib/stories';
import type { Card } from '@/server/play';

export default function Page() { return <TeamShell cards><Terminal /></TeamShell>; }
function Terminal() {
  const team = useTeamed(), b = team.beat, router = useRouter(), [again, setAgain] = useState<Card | null>(null), [busy, setBusy] = useState(''), [e, setE] = useState<string | null>(null), c = useClocks(team), room = b?.room ?? null, live = !!room && ['live', 'paused'].includes(room.status), ended = room?.status === 'ended';
  useEffect(() => { if (room?.status === 'lobby' || b?.seat?.status === 'pending') router.replace('/lobby'); }, [room?.status, b?.seat?.status, router]);
  const play = async (what: Record<string, unknown>, id: GameId) => { setBusy(id); setE(null); try { await api('/api/me/play', { tab: await tabName(), generation: b!.hand.generation, what }); router.push(`/play/${id}`); } catch (x) { setE((x as Trouble).message); setBusy(''); } };
  // somebody who chose a story at the entrance goes on to that story. The address forgets it at once, so that going back does not open it again
  const wanted = useRef<string | null>(null), cards = b?.cards;
  useEffect(() => { const w = new URLSearchParams(location.search).get('story'); if (w) { wanted.current = w; history.replaceState(null, '', '/terminal'); } }, []);
  useEffect(() => { const c = cards?.find(x => x.game === wanted.current); if (!cards || !b?.hand.mine) return; wanted.current = null; if (c && !c.can.includes('replay') && c.can.length) void play({ do: 'open', game: c.game }, c.game); }, [cards, b?.hand.mine]); // eslint-disable-line
  if (!b) return <main id="main" className="middle"><p role="status">{team.offline > 1 ? 'We cannot reach the server. We keep trying.' : 'One moment'}</p></main>;
  return (
    <main id="main" className="terminal">
      <div className="head"><h1>{ended ? 'The event is over' : 'Choose your story'}</h1><Hand /></div>
      {ended && <p className="fine">Your results are kept. You can play on for fun.</p>}
      {room?.status === 'paused' && <p className="banner">The host has stopped the clock.</p>}
      {live && c.room != null && !!b.cards?.length && Math.min(...b.cards.map(g => g.clockMinutes)) * 60_000 > c.room && <p className="fine">{clock(c.room)} left in the room. You can still begin.</p>}
      {live && <Suggested game={room.suggested} cards={b.cards} />}
      <Say text={e} bad />
      <Cards cards={b.cards} open={x => (x.can.includes('replay') ? setAgain(x) : void play({ do: 'open', game: x.game }, x.game))} busy={busy} />
      {again && <Panel title={story(again.game)!.title} onClose={() => setAgain(null)}>
        {live && <p>Your result stands. This time it is for fun.</p>}
        <div className="row"><button className="btn primary" onClick={() => void play({ do: 'replay', game: again.game }, again.game)}>Play again</button>{again.can.includes('continue') && <button className="btn" onClick={() => void play({ do: 'continue', attempt: again.attemptId! }, again.game)}>Continue where it stopped</button>}<button className="btn" onClick={() => router.push(`/results/${again.attemptId}`)}>See the result</button><button className="btn" onClick={() => setAgain(null)}>Back</button></div></Panel>}
    </main>
  );
}
