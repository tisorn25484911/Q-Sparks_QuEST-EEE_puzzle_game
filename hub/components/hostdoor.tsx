'use client';
import Link from 'next/link';
import { useEffect, useState, type ReactNode } from 'react';
import { MailCode } from './mail';
import { api, Trouble } from '@/lib/client';
export function HostDoor({ children }: { children: ReactNode }) {
  const [st, setSt] = useState<'?' | 'in' | 'out' | string>('?'), look = () => api('/api/rooms').then(() => setSt('in'), x => setSt((x as Trouble).code === 'signed_out' ? 'out' : (x as Trouble).message));
  useEffect(() => { void look(); }, []);
  if (st === 'in') return children;
  return <main id="main" className="middle">{st === 'out' ? <div className="card-plain"><h1>Host sign-in</h1><MailCode host label="Sign in" done={(email, code) => api('/api/host/signin', { email, code }).then(look)} /><p className="links"><Link href="/">Back</Link></p></div> : <p role="status">{st === '?' ? 'One moment' : st}</p>}</main>;
}
