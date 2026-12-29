'use client';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Cards, StoryPanel, Suggested } from '@/components/cards';
import { TeamShell } from '@/components/team';
import { Panel } from '@/components/ui';
import { api, useTeamed } from '@/lib/client';
import { count, MODES, minutes, story, type GameId } from '@/lib/stories';

export default function Page() { return <TeamShell><Lobby /></TeamShell>; }
function Lobby() {
  const team = useTeamed(), b = team.beat, router = useRouter(), room = b?.room, [look, setLook] = useState<GameId | null>(null), [gl, setGl] = useState<boolean | null>(null), [ready, setReady] = useState<boolean | null>(null);
  useEffect(() => { try { setGl(!!document.createElement('canvas').getContext('webgl2')); } catch { setGl(false); } }, []);
  useEffect(() => { if (b && (!room || (b.seat?.status === 'admitted' && room.status !== 'lobby'))) router.replace('/terminal'); }, [b, room, router]);
  if (!b || !room) return <main id="main" className="middle"><p role="status">{team.offline > 1 ? 'We cannot reach the server. We keep trying.' : 'One moment'}</p></main>;
  const seat = b.seat!, set = async (r: boolean) => { setReady(r); try { await api('/api/me/ready', { ready: r }); await team.sync(); } finally { setReady(null); } };
  if (seat.status === 'pending') return <main id="main" className="middle"><div className="card-plain"><h1>Wait at the door</h1><p role="status">Your host can see <b>{seat.name}</b> and will let you in.</p></div></main>;
  if (seat.status !== 'admitted') return <main id="main" className="middle"><div className="card-plain"><h1>{seat.status === 'denied' ? 'Your host said no' : 'This seat is closed'}</h1><p>{seat.status === 'denied' ? 'Perhaps they expected another name.' : 'You can join again with the room code.'}</p><button className="btn primary" onClick={() => router.push('/join')}>Try again</button></div></main>;
  const is = ready ?? seat.ready, mode = MODES[room.mode as 'festival'], printed = room.paper === 'printed';
  return (
    <main id="main" className="terminal">
      <div className="head"><h1>Your host starts the clock</h1><button className={`btn ${is ? 'up' : 'primary'}`} aria-pressed={is} onClick={() => void set(!is)}>We are ready</button><p role="status">{room.ready} of {room.joined} teams are ready</p></div>
      <ul className="facts">
        <li><b>{minutes(room.windowMs)}</b> for all {count(room.stories.length)} stories</li>
        <li><b>Leave a story</b> {mode.leave}</li>
        <li><b>A hint costs time</b> asking your host does not</li>
        {room.ranking && <li><b>Your first run counts</b> in the list of times</li>}
        {printed && <li><b>Papers face down</b> until a story names the pages</li>}
      </ul>
      {team.offline > 0 && <p className="banner">The connection is weak.</p>}{gl === false && <p className="fine">This laptop shows still pictures. You can play everything.</p>}{room.honour && <p className="fine">These answers can be found online. Please do not look.</p>}
      <Suggested game={room.suggested} />
      <Cards show={room.stories} look={setLook} />
      {look && <Panel title={story(look)!.title} wide onClose={() => setLook(null)}><StoryPanel id={look} paper={printed} /><div className="row"><button className="btn primary" onClick={() => setLook(null)}>Back</button></div></Panel>}
    </main>
  );
}
