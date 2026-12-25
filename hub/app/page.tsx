import Link from 'next/link';
import { GAMES, LOGO } from '@/lib/stories';
export default function Landing() {
  return (
    <main id="main" className="landing">
      <div className="triptych" aria-hidden="true">{GAMES.map(g => <div key={g.id} data-era={g.id}><img src={g.scene.tall} alt="" /></div>)}</div>
      <header><img src={LOGO} alt="QuEST@EEE" width="142" height="80" /><Link href="/host" className="quiet">Host sign-in</Link></header>
      <div className="landing-words">
        <h1 className="name">QSparks</h1>
        <p className="story">Three nights, one question.<br />Can you trust the answer?</p>
        <nav><Link className="btn primary" href="/join">Join a room</Link><Link className="btn" href="/explore">Explore freely</Link></nav>
        <p className="fine">One device per team</p>
      </div>
      <footer className="fine"><Link href="/table">Play at a table</Link><Link href="/credits">Credits</Link></footer>
    </main>
  );
}
