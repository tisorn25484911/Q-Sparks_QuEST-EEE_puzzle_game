'use client';
import { among, GAMES, LEVELS, nights, type GameId } from '@/lib/stories';
import { begun, button, state } from '@/lib/words';
import type { Card } from '@/server/play';
/** How hard it is, in five small bars that rise. */
const Level = ({ of }: { of: number }) => <p className="level">Difficulty<span role="img" aria-label={`${of} of ${LEVELS}`}>{Array.from({ length: LEVELS }, (_, i) => <i key={i} data-on={i < of} />)}</span></p>;
/** Doors of the same size, under the three nights and in the order of the story. None of them is ever locked by another one. The server says which there are. */
export function Cards({ cards, show, open, look, busy }: { cards?: Card[]; show?: string[]; open?: (c: Card) => void; look?: (id: GameId) => void; busy?: string }) {
  const list = among(show ?? cards?.map(c => c.game) ?? []);
  return (
    <div className="nights doors" data-n={list.length}>
      {nights(list).map(n => (
        <section key={n.era} data-night={n.era}>
          <h2>{n.name}</h2>
          <ul>
            {n.games.map(g => {
              const c = cards?.find(x => x.game === g.id);
              return (
                <li key={g.id} className="door" data-era={g.id}>
                  <img src={g.scene.wide} alt="" />
                  <div className="door-words">
                    <p className="when">{g.where}</p>
                    <h3>{g.title}</h3>
                    <p className="story">{g.line}</p>
                    <div className="door-foot">
                      {begun(c) && <div className="steps" role="img" aria-label={`${c!.stagesDone} of ${g.stages.length} parts solved`}>{g.stages.map((s, i) => <i key={s.id} data-on={i < c!.stagesDone} />)}</div>}
                      <div className="door-line"><p className="fine">{state(g, c)}</p><Level of={g.level} /></div>
                      {open && <button className="btn primary" disabled={!!busy || !c?.can.length} onClick={() => open(c!)}>{busy === g.id ? 'One moment' : button(c)}<span className="sr"> {g.title}</span></button>}
                      {look && <button className="btn" onClick={() => look(g.id)}>The story<span className="sr"> of {g.title}</span></button>}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}
/** One quiet line above the doors, for as long as the story is not over. It never closes another door. */
export function Suggested({ game, cards }: { game?: GameId | null; cards?: Card[] }) {
  const g = GAMES.find(x => x.id === game), c = cards?.find(x => x.game === game);
  return g && !(c && ['finished', 'timed_out', 'frozen'].includes(c.status)) ? <p className="fine">Your host suggests {g.title}.</p> : null;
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
