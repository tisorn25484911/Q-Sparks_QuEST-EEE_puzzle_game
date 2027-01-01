'use client';
import { useEffect, useRef, useState, type ReactNode } from 'react';
/** The top of a description page. The film opens in the place of the picture, and the picture comes back when it is over. */
export function Opening({ title, picture, alt, film, poster, children }: { title: string; picture?: string; alt: string; film: string; poster?: string; children: ReactNode }) {
  const [on, setOn] = useState(false), video = useRef<HTMLVideoElement>(null), door = useRef<HTMLButtonElement>(null), top = useRef<HTMLElement>(null);
  // the film starts inside the click itself, because some browsers allow no sound after it
  const open = () => { setOn(true); top.current?.scrollIntoView({ block: 'start' }); video.current?.play().catch(() => {}); };
  const close = () => { video.current?.pause(); if (document.fullscreenElement) void document.exitFullscreen(); setOn(false); };
  const was = useRef(false);
  useEffect(() => { if (on) video.current?.focus({ preventScroll: true }); else if (was.current) door.current?.focus({ preventScroll: true }); was.current = on; }, [on]);
  useEffect(() => { if (!on) return; const key = (e: KeyboardEvent) => { if (e.key === 'Escape') close(); }; addEventListener('keydown', key); return () => removeEventListener('keydown', key); }, [on]);
  return (
    <section className="tale-top" data-film={on} ref={top}>
      {picture && <img src={picture} alt={alt} fetchPriority="high" />}
      <div className="tale-words" inert={on}>{children}<div className="row"><button className="btn primary watch" ref={door} onClick={open}>Watch the film</button><span className="fine">One minute, with music</span></div></div>
      <div className="tale-film" inert={!on}><video ref={video} controls preload="none" playsInline poster={poster} src={film} onEnded={close} aria-label={`The film of ${title}. Its words are written on the picture.`} /><button className="btn small" onClick={close}>Close the film</button></div>
    </section>
  );
}
