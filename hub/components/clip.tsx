'use client';
import { useEffect, useRef } from 'react';
/** A silent clip that goes round while it can be seen. It stays still for somebody who wants less movement, and when somebody has stopped it. */
export function Clip({ src, still, alt }: { src: string; still?: string; alt: string }) {
  const video = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const v = video.current!; if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let ours = false, stopped = false; v.muted = true;
    const halt = () => { if (!ours) stopped = true; ours = false; }, go = () => { stopped = false; };
    const seen = new IntersectionObserver(([e]) => { if (!e.isIntersecting) { if (!v.paused) { ours = true; v.pause(); } } else if (!stopped) v.play().catch(() => {}); }, { threshold: 0.5 });
    v.addEventListener('pause', halt); v.addEventListener('play', go); seen.observe(v);
    return () => { seen.disconnect(); v.removeEventListener('pause', halt); v.removeEventListener('play', go); };
  }, []);
  return <video ref={video} src={src} poster={still} aria-label={alt} width="1600" height="900" controls loop muted playsInline preload="none" />;
}
