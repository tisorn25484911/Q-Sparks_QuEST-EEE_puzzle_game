import type { Metadata } from 'next';
import { Top } from '@/components/bar';
import { Print } from '@/components/print';
import { GAMES } from '@/lib/stories';
import { heldBack } from '@/server/env';
export const metadata: Metadata = { title: 'Play at a table' };
export const dynamic = 'force-dynamic';
export default function Table() {
  return (
    <>
      <Top home="/" links={[]} />
      <main id="main" className="page">
        <div className="head"><h1>Play at a table</h1><Print /></div>
        <p className="story">Every story works on the screen alone. On paper, everybody has something in their hands.</p>
        <ol className="lay">{GAMES.filter(g => !heldBack(g.id)).map(g => <li key={g.id} data-era={g.id}><h2>{g.title}</h2><p>{g.print}</p><p>{g.table}</p></li>)}</ol>
        <p>Each team needs one laptop, one kit and a few pencils. The kits come from QuEST@EEE.</p>
      </main>
    </>
  );
}
