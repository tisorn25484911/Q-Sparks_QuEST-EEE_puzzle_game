'use client';
import { GAMES, type GameId } from '@/lib/stories';
import { begun, button, state } from '@/lib/words';
import type { Card } from '@/server/play';
/** Three doors of the same size, in the order of the story. None of them is ever locked by another one. */
export function Cards({ cards, open, look, busy }: { cards?: Card[]; open?: (c: Card) => void; look?: (id: GameId) => void; busy?: string }) {
  return (
    <ul className="doors">
      {GAMES.map(g => {
        const c = cards?.find(x => x.game === g.id);
        return (
          <li key={g.id} className="door" data-era={g.id}>
            <img src={g.scene.wide} alt="" />
            <div className="door-words">
              <p className="when">{g.where}</p>
              <h2>{g.title}</h2>
              <p className="story">{g.line}</p>
              <div className="door-foot">
                {begun(c) && <div className="steps" role="img" aria-label={`${c!.stagesDone} of ${g.stages.length} parts solved`}>{g.stages.map((s, i) => <i key={s.id} data-on={i < c!.stagesDone} />)}</div>}
                <p className="fine">{state(g, c)}</p>
                {open && <button className="btn primary" disabled={!!busy || !c?.can.length} onClick={() => open(c!)}>{busy === g.id ? 'One moment' : button(c)}<span className="sr"> {g.title}</span></button>}
                {look && <button className="btn" onClick={() => look(g.id)}>The story<span className="sr"> of {g.title}</span></button>}
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
/** The film, one line and what there is to do. */
export function StoryPanel({ id, paper }: { id: GameId; paper: boolean }) {
  const g = GAMES.find(x => x.id === id)!;
  return (
    <div className="told">
      <video key={id} controls preload="none" playsInline poster={g.scene.poster ?? undefined} src={g.scene.film} aria-label={`The film of ${g.title}. Its words are written on the picture.`} />
      <div><p className="story">{g.line}</p><p className="story"><b>{g.goal}</b></p>{paper && <p className="fine">{g.table}</p>}</div>
    </div>
  );
}
