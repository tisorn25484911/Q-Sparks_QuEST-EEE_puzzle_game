'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import { LOGO } from '@/lib/stories';
/** The event's name, set the way it is on the event's own website. */
export const Name = () => <span className="name">QSparks</span>;
/** The same bar on every page: where you are, where you can go, and who you are. */
export function Top({ home, title, tag, links, children }: { home: string; title?: string; tag?: string; links: [string, string][]; children?: ReactNode }) {
  const at = usePathname();
  return (
    <header className="bar">
      <Link href={home} className="mark"><img src={LOGO} alt="QuEST@EEE" width="64" height="36" /></Link>
      <span className="bar-room">{title ? <b>{title}</b> : <Name />}{tag && <span className="fine">{tag}</span>}</span>
      <span className="spring" />
      <nav className="bar-links" aria-label="Pages">{links.map(([to, name]) => <Link key={to} href={to} aria-current={at === to ? 'page' : undefined}>{name}</Link>)}</nav>
      {children}
    </header>
  );
}
