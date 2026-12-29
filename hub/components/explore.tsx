'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { MailCode } from './mail';
import { Field, Say } from './ui';
import { api, Trouble } from '@/lib/client';

export function Explore({ here, before, mail, story }: { here: { name: string; room: string | null } | null; before: string | null; mail: boolean; story?: string }) {
  const router = useRouter(), on = story ? `/terminal?story=${story}` : '/terminal', [name, setName] = useState(''), [keep, setKeep] = useState(''), [way, setWay] = useState<'new' | 'keep' | 'mail'>('new'), [seated, setSeated] = useState(!!here?.room), [e, setE] = useState<Trouble | null>(null), [busy, setBusy] = useState(false);
  const go = async (body: unknown) => { setBusy(true); setE(null); try { await api('/api/guest', body); router.push(on); } catch (x) { setE(x as Trouble); setBusy(false); } }, turn = (w: typeof way) => { setWay(w); setE(null); }, known = !!here || !!before;
  if (seated) return <main id="main" className="middle"><div className="card-plain"><h1>You have a seat</h1><p>{here!.name} is still in {here!.room}.</p><div className="row"><Link className="btn primary" href="/terminal">Back to the room</Link><button className="btn" onClick={() => setSeated(false)}>Explore instead</button></div></div></main>;
  return (
    <main id="main" className="middle">
      <div className="card-plain">
        <h1>Explore freely</h1>
        {known && way === 'new' && <div className="again">{here && <button className="btn primary" onClick={() => router.push(on)}>Continue as {here.name}</button>}{before && <button className={here ? 'btn' : 'btn primary'} disabled={busy} onClick={() => void go({ back: true })}>Continue as {before}</button>}</div>}
        {way === 'new' && <form onSubmit={x => { x.preventDefault(); void go({ name }); }}><Field label={known ? 'Or play under a new name' : 'What shall we call you?'} error={e?.code === 'name_bad' ? e.message : undefined}>{p => <input {...p} value={name} onChange={x => setName(x.target.value)} maxLength={40} autoComplete="nickname" autoFocus={!known} required />}</Field><button className={known ? 'btn' : 'btn primary'} disabled={busy}>Begin</button></form>}
        {way === 'keep' && <form onSubmit={x => { x.preventDefault(); void go({ keep }); }}><Field label="Your code" note="It stands under My statistics on your other device." error={e?.code === 'keep_bad' ? e.message : undefined}>{p => <input {...p} className="code" value={keep} onChange={x => setKeep(x.target.value)} maxLength={20} autoComplete="off" autoFocus required />}</Field><button className="btn primary" disabled={busy}>Continue</button></form>}
        {way === 'mail' && <MailCode label="Continue" done={(email, code) => api('/api/guest', { email, code }).then(() => router.push(on))} />}
        <Say text={e && !['name_bad', 'keep_bad'].includes(e.code) ? e.message : null} bad />
        {way === 'new' && <p className="fine">Your progress stays in this browser for 30 days after your last visit, or until you clear its data.</p>}
        <p className="links">{way !== 'new' && <button className="link" onClick={() => turn('new')}>I am new here</button>}{way !== 'keep' && <button className="link" onClick={() => turn('keep')}>I have a code</button>}{mail && way !== 'mail' && <button className="link" onClick={() => turn('mail')}>Use my email</button>}<Link href="/">Back</Link></p>
      </div>
    </main>
  );
}
