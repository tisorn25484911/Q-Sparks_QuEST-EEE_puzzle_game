import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Clip } from '@/components/clip';
import { Level } from '@/components/level';
import { Opening } from '@/components/opening';
import { REVIEWS } from '@/lib/reviews';
import { count, GAMES, LOGO, story } from '@/lib/stories';
import { heldBack } from '@/server/env';
// A story told to somebody who has not played it. This page only describes. The two ways into a game stand on the first page and nowhere else.
// Which stories are open is a setting of the server, so it is written anew for everybody
export const dynamic = 'force-dynamic';
type Props = { params: Promise<{ game: string }> };
const find = async ({ params }: Props) => { const g = story((await params).game); return g && !heldBack(g.id) ? g : notFound(); };
export async function generateMetadata(p: Props): Promise<Metadata> { const g = await find(p); return { title: g.title, description: g.line }; }
export default async function Page(p: Props) {
  const g = await find(p), r = REVIEWS[g.id], [back, one, two, ...three] = g.scene.look ?? [], rest = GAMES.filter(x => x.id !== g.id && !heldBack(x.id));
  const picture = (src: string | null | undefined, alt: string) => src && <img src={src} alt={alt} width="1440" height="810" loading="lazy" decoding="async" />;
  return (
    <main id="main" className="tale" data-era={g.id}>
      <header><Link href="/"><img src={LOGO} alt="QuEST@EEE" width="142" height="80" /></Link><nav aria-label="Pages"><Link href="/">All the stories</Link></nav></header>
      <Opening title={g.title} picture={back ?? g.scene.wide} alt={r.alt} film={g.scene.film} poster={g.scene.poster ?? undefined}>
        <p className="when">{g.where}</p>
        <h1>{g.title}</h1>
        <p className="story">{r.intro}</p>
        <div className="tale-facts"><p>{g.clockMinutes} minutes</p><p>{g.players.min} to {g.players.max} players</p><Level of={g.level} /></div>
      </Opening>
      <section className="tale-part">
        {picture(one, r.from.alt)}
        <div><h2>{r.from.head}</h2>{r.from.text.map(t => <p key={t} className="story">{t}</p>)}</div>
      </section>
      <section className="tale-part turned">
        {picture(two, r.ideas.alt)}
        <div><h2>{r.ideas.head}</h2>{r.ideas.text.map(t => <p key={t} className="story">{t}</p>)}</div>
        <dl>{r.ideas.list.map(([plain, name]) => <div key={name}><dt>{plain}</dt><dd>{name}</dd></div>)}</dl>
      </section>
      <section className="tale-shots">
        <div><h2>What to expect</h2><p className="fine">This is the game itself. We left the answers out.</p></div>
        {g.scene.play && <figure className="wide"><Clip src={g.scene.play} still={g.scene.playStill ?? undefined} alt={r.play.alt} /><figcaption>{r.play.line}</figcaption></figure>}
        {r.shots.map((s, i) => <figure key={s.line}>{picture(three[i], s.alt)}<figcaption>{s.line}</figcaption></figure>)}
      </section>
      <section className="tale-ways">
        <h2>Two ways to play</h2>
        <div>
          <h3>Join a room</h3><p className="fine">When you have a host.</p>
          <ol><li>Your host puts a room code on the big screen.</li><li>Press <b>Join a room</b>, type the code and give your team a name.</li><li>Press <b>We are ready</b>. The stories open when your host starts the clock.</li></ol>
        </div>
        <div>
          <h3>Explore freely</h3><p className="fine">When you want to play on your own.</p>
          <ol><li>Press <b>Explore freely</b> and choose a name. You need no account.</li><li>Find {g.title} among the stories and press <b>Begin</b>.</li><li>Take a break whenever you like. Your progress stays in this browser for 30 days.</li></ol>
        </div>
        <p className="tale-table">{r.table}</p>
        <p className="row"><Link className="btn primary" href="/">Go to the first page</Link><span className="fine">Both buttons are there.</span></p>
      </section>
      <section className="tale-more">
        <h2>The other {count(rest.length)} stories</h2>
        <ul>{rest.map(x => <li key={x.id} data-era={x.id}><Link href={`/stories/${x.id}`}><img src={x.scene.look?.[0] ?? x.scene.wide} alt="" width="1440" height="810" loading="lazy" decoding="async" /><p className="when">{x.where}</p><h3>{x.title}</h3></Link></li>)}</ul>
      </section>
      <footer><Link href="/credits">Credits</Link></footer>
    </main>
  );
}
