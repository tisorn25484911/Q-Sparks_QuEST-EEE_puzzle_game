'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Field, Say } from '@/components/ui';
import { api, Trouble } from '@/lib/client';

const WHERE: Record<string, string> = { code_unknown: 'code', code_expired: 'code', room_closed: 'code', room_locked: 'code', room_full: 'code', room_ended: 'code', name_taken: 'name', name_bad: 'name', seat_code_needed: 'seat', seat_code_bad: 'seat', transfer_bad: 'move' };
export default function Join() {
  const [f, set] = useState({ code: '', name: '', size: '', seat: '', move: '' }), [way, setWay] = useState<'room' | 'seat' | 'move'>('room'), [e, setE] = useState<Trouble | null>(null), [busy, setBusy] = useState(false), router = useRouter();
  // The code from a QR link stands behind the hash, so it never reaches a server log
  useEffect(() => { const c = new URLSearchParams(location.hash.slice(1)).get('room'); if (c) { set(x => ({ ...x, code: c.slice(0, 12) })); history.replaceState(null, '', '/join'); } }, []);
  const on = (k: keyof typeof f) => ({ value: f[k], onChange: (x: React.ChangeEvent<HTMLInputElement>) => { set({ ...f, [k]: x.target.value }); if (e) setE(null); } }), at = (k: string) => (e && WHERE[e.code] === k ? e.message : undefined);
  const go = async (ev: React.FormEvent) => {
    ev.preventDefault(); setBusy(true); setE(null);
    try { if (way === 'move') await api('/api/seat/claim', { code: f.move }); else await api('/api/join', { code: f.code, name: way === 'seat' ? '' : f.name, size: Number(f.size) || null, seatCode: way === 'seat' ? f.seat : null }); router.push('/lobby'); }
    catch (x) { const t = x as Trouble; if (t.code === 'seat_code_needed') setWay('seat'); setE(t); setBusy(false); }
  };
  return (
    <main id="main" className="middle">
      <form className="card-plain" onSubmit={go}>
        <h1>{way === 'move' ? 'Move your seat here' : 'Join a room'}</h1>
        {way !== 'move' && <Field label="Room code" error={at('code')}>{p => <input {...p} {...on('code')} className="code" autoFocus autoComplete="off" autoCapitalize="characters" spellCheck={false} maxLength={12} required />}</Field>}
        {way === 'room' && <Field label="Team name" error={at('name')}>{p => <input {...p} {...on('name')} autoComplete="off" maxLength={40} required />}</Field>}
        {way === 'seat' && <Field label="Seat code" error={at('seat')} note="Your host has it.">{p => <input {...p} {...on('seat')} className="code" autoComplete="off" maxLength={12} required />}</Field>}
        {way === 'move' && <Field label="Moving code" error={at('move')} note="Your host has it. The old laptop stops at once.">{p => <input {...p} {...on('move')} className="code" autoFocus autoComplete="off" maxLength={12} required />}</Field>}
        {way !== 'move' && <Field label="How many of you?">{p => <input {...p} {...on('size')} type="number" min={1} max={30} inputMode="numeric" className="short" placeholder="Optional" />}</Field>}
        <Say text={e && !WHERE[e.code] ? e.message : null} bad />
        <button className="btn primary" disabled={busy}>{busy ? 'One moment' : way === 'move' ? 'Move here' : 'Join'}</button>
        <p className="fine">We keep your team name and results, usually for 30 days, and no personal names.</p>
        <p className="links">{way !== 'room' && <button type="button" className="link" onClick={() => setWay('room')}>I have a room code</button>}{way === 'room' && <button type="button" className="link" onClick={() => setWay('seat')}>I have a seat code</button>}{way !== 'move' && <button type="button" className="link" onClick={() => setWay('move')}>We are changing laptops</button>}<Link href="/">Back</Link></p>
      </form>
    </main>
  );
}
