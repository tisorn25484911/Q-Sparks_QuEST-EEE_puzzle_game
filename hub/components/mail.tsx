'use client';
import { useState } from 'react';
import { api, Trouble } from '@/lib/client';
import { Field, Say } from './ui';
export function MailCode({ host, label, done }: { host: boolean; label: string; done: (email: string, code: string) => Promise<unknown> }) {
  const [email, setEmail] = useState(''), [code, setCode] = useState(''), [sent, setSent] = useState(false), [e, setE] = useState<string | null>(null), [busy, setBusy] = useState(false);
  const go = async (x: React.FormEvent) => { x.preventDefault(); setBusy(true); setE(null); try { if (!sent) { await api('/api/code', { email, host }); setSent(true); } else await done(email, code); } catch (t) { setE((t as Trouble).message); } setBusy(false); };
  return (
    <form onSubmit={go}>
      <Field label="Email address">{p => <input {...p} type="email" value={email} onChange={x => { setEmail(x.target.value); setSent(false); }} autoComplete="email" required />}</Field>
      {sent && <Field label="The code we sent" note={host ? 'It arrives if you are on the list of hosts.' : 'It can take a minute.'}>{p => <input {...p} className="code" value={code} onChange={x => setCode(x.target.value)} inputMode="numeric" autoComplete="one-time-code" maxLength={10} autoFocus required />}</Field>}
      <Say text={e} bad /><button className="btn primary" disabled={busy}>{sent ? label : 'Send me a code'}</button>
    </form>
  );
}
