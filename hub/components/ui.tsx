'use client';
import { useEffect, useId, useRef, type ReactNode } from 'react';
import { clock } from '@/lib/stories';

/** A window over the page. Escape closes it, unless there is something that has to be answered. */
export function Panel({ title, children, onClose, firm = false, wide = false }: { title: string; children: ReactNode; onClose?: () => void; firm?: boolean; wide?: boolean }) {
  const d = useRef<HTMLDialogElement>(null), id = useId();
  // the first key goes to a field for words if there is one, and otherwise to the main button, never to whatever happens to stand first
  useEffect(() => { const x = d.current!; if (!x.open) x.showModal(); if (!x.querySelector('input, textarea')) x.querySelector<HTMLElement>('.btn.primary:not(:disabled)')?.focus({ focusVisible: false } as FocusOptions); return () => x.close(); }, []);
  return <dialog ref={d} className={`panel${wide ? ' wide' : ''}`} aria-labelledby={id} onCancel={e => { e.preventDefault(); if (!firm) onClose?.(); }}><h2 id={id}>{title}</h2>{children}</dialog>;
}
export function Clock({ label, ms, tone }: { label: string; ms: number | null; tone?: 'low' | 'past' | 'still' }) {
  return <div className="clock" data-tone={tone}><span>{label}</span><b suppressHydrationWarning>{ms == null ? '–' : clock(ms)}</b></div>;
}
export function Field({ label, note, error, children }: { label: string; note?: string; error?: string; children: (p: { id: string; 'aria-describedby'?: string; 'aria-invalid'?: boolean }) => ReactNode }) {
  const id = useId();
  return <div className="field"><label htmlFor={id}>{label}</label>{children({ id, 'aria-describedby': note || error ? `${id}-n` : undefined, 'aria-invalid': error ? true : undefined })}{(note || error) && <p id={`${id}-n`} className={error ? 'wrong' : 'fine'}>{error ?? note}</p>}</div>;
}
export const Say = ({ text, bad }: { text: string | null; bad?: boolean }) => <p className={`say${bad ? ' wrong' : ''}`} role="status">{text}</p>;
