import Link from 'next/link';
import { GAMES, LOGO, nights } from '@/lib/stories';
import { heldBack } from '@/server/env';
// Two buttons lead into the games, and nothing else does. A click on a story opens its description.
// Which stories are open is a setting of the server, so this page is written anew for everybody
export const dynamic = 'force-dynamic';
export default function Landing() {
  const shown = GAMES.filter(g => !heldBack(g.id));
  return (
    <main id="main" className="landing">
      <header><img src={LOGO} alt="QuEST@EEE" width="142" height="80" /><nav aria-label="For the table and for hosts"><Link href="/table">Play at a table</Link><Link href="/credits">Credits</Link><Link href="/host">Host a room</Link></nav></header>
      <div className="landing-words">
        <div><h1 className="name">QSparks</h1><p className="story">Three nights, one question.<br />Can you trust the answer?</p></div>
        <div className="ways"><Link className="btn primary" href="/join">Join a room</Link><Link className="btn" href="/explore">Explore freely</Link><p className="fine">One device per team</p></div>
      </div>
      <div className="nights" data-n={shown.length}>
        {nights(shown).map(n => (
          <section key={n.era} data-night={n.era}>
            <h2>{n.name}</h2>
            <ul>{n.games.map(g => <li key={g.id} data-era={g.id}><Link href={`/stories/${g.id}`}><img src={g.scene.tall} alt="" /><div><p className="when">{g.where}</p><h3>{g.title}</h3><p className="story">{g.line}</p><p className="foot"><span className="time">{g.clockMinutes} minutes</span> <span className="ask">About this story</span></p></div></Link></li>)}</ul>
          </section>
        ))}
      </div>
    </main>
  );
}
