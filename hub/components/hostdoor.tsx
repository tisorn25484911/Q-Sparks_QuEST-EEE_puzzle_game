'use client';
import Link from 'next/link';
import { useEffect, useState, type ReactNode } from 'react';
import { Field } from './ui';
import { api, Trouble } from '@/lib/client';
/** Whoever knows the hosting code may host. The organisers share it, and players never need it. */
export function HostDoor({ children }: { children: ReactNode }) {
  const [st, setSt] = useState<'?' | 'in' | 'out' | string>('?'), [code, setCode] = useState(''), [show, setShow] = useState(false), [e, setE] = useState<string>(), [busy, setBusy] = useState(false);
  const look = () => api('/api/rooms').then(() => setSt('in'), x => setSt((x as Trouble).code === 'signed_out' ? 'out' : (x as Trouble).message));
  useEffect(() => { void look(); }, []);
  const go = async (x: React.FormEvent) => { x.preventDefault(); setBusy(true); setE(undefined); try { await api('/api/host/signin', { code }); await look(); } catch (t) { setE((t as Trouble).message); } setBusy(false); };
  if (st === 'in') return children;
  if (st !== 'out') return <main id="main" className="middle"><p role="status">{st === '?' ? 'One moment' : st}</p></main>;
  return (
    <main id="main" className="middle">
      <form className="card-plain" onSubmit={go}>
        <h1>Host a room</h1>
        {/* hidden while it is typed, because this laptop may already be on the projector */}
        <Field label="Hosting code" note="The organisers have it. Capital letters count." error={e}>{p => <input {...p} type={show ? 'text' : 'password'} value={code} onChange={x => { setCode(x.target.value); setE(undefined); }} autoComplete="off" autoCapitalize="none" spellCheck={false} maxLength={80} autoFocus required />}</Field>
        <label className="pick"><input type="checkbox" checked={show} onChange={x => setShow(x.target.checked)} /><span>Show it</span></label>
        <button className="btn primary" disabled={busy}>{busy ? 'One moment' : 'Go in'}</button>
        <p className="links"><Link href="/join">I have a room code</Link><Link href="/">Back</Link></p>
      </form>
    </main>
  );
}
