'use client';
// The host's desk. Whoever needs a person stands first, then whoever has lost the line, then whoever has been a long time in one place.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Top } from './bar';
import { HintPanel, type Target } from './deskhints';
import { Report } from './report';
import { TeamPanel } from './deskteam';
import { Clock, Field, Panel, Say } from './ui';
import { api, left, newId, Trouble, useNow, wait } from '@/lib/client';
import { among, clock, inline, minutes, MODES, sameAs } from '@/lib/stories';
import type { overview } from '@/server/host';

export type Over = Awaited<ReturnType<typeof overview>>;
export type Row = Omit<Over['teams'][number], 'lastSeen' | 'requestedAt' | 'lastProgressAt' | 'help'> & { lastSeen: string | null; requestedAt: string; lastProgressAt: string | null; help: { status: string; since: string } | null };
type View = Omit<Over, 'teams'> & { teams: Row[]; got: number };
const FILTERS = [['all', 'Everybody'], ['help', 'Hands up'], ['slow', 'Taking long'], ['offline', 'Offline']] as const;
const rank = (r: Row) => (r.help?.status === 'open' ? 0 : r.help ? 1 : r.status === 'admitted' && !r.online ? 2 : r.suggest ? 3 : 4);
export const ago = (iso: string | null, server: string) => { if (!iso) return 'never'; const s = Math.max(0, (Date.parse(server) - Date.parse(iso)) / 1000); return s < 60 ? `${Math.round(s)} s ago` : `${Math.round(s / 60)} min ago`; };

export function Desk({ id }: { id: string }) {
  const [v, setV] = useState<View | null>(null), [offline, setOffline] = useState(0), [e, setE] = useState<string | null>(null), [said, setSaid] = useState<string | null>(null), [filter, setFilter] = useState<string>('all'), [game, setGame] = useState(''), [picked, setPicked] = useState<string[]>([]), [team, setTeam] = useState<string | null>(null), [ask, setAsk] = useState<'' | 'start' | 'pause' | 'end' | 'extend' | 'say' | 'code' | 'outage' | 'seats' | 'report'>(''), [hint, setHint] = useState<Target | null>(null), [codes, setCodes] = useState<{ name: string; code: string }[]>([]), [screen, setScreen] = useState<string | null>(null), [wish, setWish] = useState<string | null>(null), order = useRef<string[]>([]), now = useNow();
  const load = useCallback(async () => { try { const d = await api(`/api/host/${id}/overview`); setV({ ...d, got: performance.now() }); setOffline(0); return true; } catch (x) { const t = x as Trouble; if (t.code === 'offline' || t.code === 'server') setOffline(n => n + 1); else setE(t.message); return false; } }, [id]);
  useEffect(() => { let stop = false, bad = 0; void (async () => { while (!stop) { bad = (await load()) ? 0 : bad + 1; await wait(bad ? Math.min(6000, 1500 * bad) : 2000 * (0.92 + Math.random() * 0.16)); } })(); return () => { stop = true; }; }, [load]);
  useEffect(() => { if (!said) return; const t = setTimeout(() => setSaid(null), 7000); return () => clearTimeout(t); }, [said]);
  const busy = !!team || !!hint || picked.length > 0;
  const rows = useMemo(() => {
    const all = (v?.teams ?? []).filter(r => r.status === 'admitted'), sorted = [...all].sort((a, b) => rank(a) - rank(b) || b.stageMs - a.stageMs || a.name.localeCompare(b.name));
    // while somebody is being looked at or chosen, nobody changes places
    const list = busy && order.current.length ? [...all].sort((a, b) => (order.current.indexOf(a.seat) + 1 || 99) - (order.current.indexOf(b.seat) + 1 || 99)) : sorted;
    order.current = list.map(r => r.seat);
    return list.filter(r => (filter === 'all' || (filter === 'help' && r.help) || (filter === 'slow' && r.suggest) || (filter === 'offline' && !r.online)) && (!game || r.game === game || `${r.game}/${r.stageId}` === game));
  }, [v, filter, game, busy]);
  // one letter for each of the buttons that are used most. They can be turned off, and they are silent while somebody types
  const [keys, setKeys] = useState(true), press = useRef<Record<string, () => void>>({}), key = (k: string) => (keys ? { 'aria-keyshortcuts': k } : {}), cap = (k: string) => keys && <kbd aria-hidden="true">{k}</kbd>;
  useEffect(() => { try { setKeys(localStorage.getItem('qs-keys') !== 'off'); } catch { /* the usual */ } }, []);
  useEffect(() => { if (!keys) return; const f = (x: KeyboardEvent) => { if (x.ctrlKey || x.metaKey || x.altKey || x.repeat || document.querySelector('dialog[open]') || (x.target as HTMLElement).closest?.('input:not([type=checkbox]), textarea, select')) return; const go = press.current[x.key.toLowerCase()]; if (go) { x.preventDefault(); go(); } }; addEventListener('keydown', f); return () => removeEventListener('keydown', f); }, [keys]);
  const act = async (what: () => Promise<any>, done?: string) => { setE(null); setSaid(null); try { const r = await what(); if (done) setSaid(done); await load(); return r ?? {}; } catch (x) { setE((x as Trouble).message); await load(); return null; } };
  const roster = (b: object, done?: string) => act(() => api(`/api/rooms/${id}/roster`, b), done), order_ = (b: object, done?: string) => act(() => api(`/api/rooms/${id}/control`, { revision: v!.room.revision, ...b }), done);
  if (!v) return <main id="main" className="middle"><Say text={e ?? (offline ? 'We cannot reach the server. We keep trying.' : 'One moment')} /></main>;
  // the window opens at once and gets its address a moment later, because a browser stops a window that comes late
  const wall = async () => { const w = window.open('', 'qs-wall', 'popup,width=1280,height=720'), x = await act(() => api(`/api/rooms/${id}/display`, { on: true })); if (!x?.key) return w?.close(); setScreen(x.key); if (!w) return setAsk('code'); w.location.href = `/display?${Date.now()}#key=${x.key}`; w.focus(); };
  const everybody = async () => { for (const t of v.teams.filter(x => x.status === 'pending')) if (!(await roster({ do: 'admit', seat: t.seat }))) break; };
  const r = v.room, live = r.status === 'live', over = r.status === 'ended' || r.status === 'archived', inside = v.teams.filter(t => t.status === 'admitted'), waiting = v.teams.filter(t => t.status === 'pending'), kept = v.teams.filter(t => t.status === 'reserved'), hands = inside.filter(t => t.help).length, ms = left(r.leftMs, live, v.got, now), close = () => setAsk(''), next = () => setHint({ seats: picked.length ? picked : 'all' }), goOn = () => void order_({ do: 'resume' }, 'The clock runs again.');
  press.current = over ? {} : { s: () => setAsk('say'), c: () => setAsk('code'), escape: () => setTeam(null), ...(live ? { p: () => setAsk('pause') } : r.status === 'paused' ? { p: goOn } : {}), ...(live && inside.length ? { n: next } : {}), ...(r.status !== 'lobby' ? { t: () => setAsk('extend') } : {}) };
  return (
    <div className="desk">
      <Top home="/host" title={r.label} tag={MODES[r.mode].name} links={[['/host', 'Your rooms']]}>
        <span className="fine" role="status">{offline > 1 ? 'Reconnecting' : inside.length > 0 && `${inside.filter(t => t.online).length} of ${inside.length} connected`}</span>
        {!over && <Clock label={r.status === 'lobby' ? 'Length' : r.status === 'paused' ? 'Stopped at' : 'Room'} ms={ms} tone={r.status === 'paused' ? 'still' : live && ms < 300_000 ? 'low' : undefined} />}
      </Top>
      {!over && <nav className="controls" aria-label="The room">
        {r.status === 'lobby' && <button className="btn primary" disabled={!inside.length} onClick={() => setAsk('start')}>Start the clock</button>}
        {live && <button className="btn" {...key('p')} onClick={() => setAsk('pause')}>Pause{cap('P')}</button>}{r.status === 'paused' && <button className="btn primary" {...key('p')} onClick={goOn}>Go on{cap('P')}</button>}
        {live && inside.length > 0 && <button className="btn primary" {...key('n')} onClick={next}>{picked.length ? `Next hint for ${picked.length}` : 'Next hint for all'}{cap('N')}</button>}
        {live && hands > 0 && <button className="btn" onClick={() => setHint({ seats: 'help' })}>Next hint for hands up</button>}
        {!over && <button className="btn" {...key('s')} onClick={() => setAsk('say')}>Say something{cap('S')}</button>}
        {!over && r.status !== 'lobby' && <button className="btn" {...key('t')} onClick={() => setAsk('extend')}>Add time{cap('T')}</button>}
        {!over && <button className="btn" {...key('c')} onClick={() => setAsk('code')}>Code and doors{cap('C')}</button>}
        {(live || r.status === 'paused') && <button className="btn" onClick={() => setAsk('report')}>Reports</button>}
        {(live || r.status === 'paused') && <button className="btn quiet-danger" onClick={() => setAsk('end')}>End</button>}
        <span className="spring" /><button className="link keys" aria-pressed={keys} onClick={() => setKeys(k => { try { localStorage.setItem('qs-keys', k ? 'off' : 'on'); } catch { /* it holds for this visit */ } return !k; })}>{keys ? 'Keys are on' : 'Keys are off'}</button>
      </nav>}
      <main id="main" className={team ? 'with-side' : undefined}>
        <div className="desk-list">
          <Say text={e} bad /><Say text={said} />
          {r.status === 'paused' && <p className="banner">Every clock stands still.</p>}
          {r.changed && <p className="banner">The stories on the server were changed while this room is open. Whoever did it should take it back.</p>}
          {r.status === 'lobby' && r.code && <section className="door-sign"><Code code={r.code}><p>{inside.length} of {r.capacity} teams are in, {inside.filter(t => t.ready).length} ready</p></Code><div className="row">{r.approval === 'seat_code' && <button className="btn" onClick={() => setAsk('seats')}>Set seats aside</button>}<button className="btn" onClick={() => void wall()}>Show it on the projector</button></div></section>}
          {(waiting.length > 0 || kept.length > 0) && <section className="waiting"><div className="head"><h2>At the door</h2>{waiting.length > 1 && <button className="btn small" onClick={() => void everybody()}>Let everybody in</button>}</div><ul>{waiting.map(t => <li key={t.seat}><b>{t.name}</b>{t.size && <span className="fine">{t.size} people</span>}<span className="spring" /><button className="btn small primary" onClick={() => void roster({ do: 'admit', seat: t.seat })}>Let in<span className="sr"> {t.name}</span></button><button className="btn small" onClick={() => void roster({ do: 'deny', seat: t.seat })}>Say no<span className="sr"> to {t.name}</span></button></li>)}{kept.map(t => <li key={t.seat}><b>{t.name}</b><span className="fine">Seat set aside{codes.find(c => c.name === t.name) && <>, code <b>{codes.find(c => c.name === t.name)!.code}</b></>}</span><span className="spring" /><button className="btn small" onClick={() => void roster({ do: 'remove', seat: t.seat })}>Release<span className="sr"> the seat of {t.name}</span></button></li>)}</ul></section>}
          {inside.length > 0 && !over && <div className="filters"><div className="tabs" role="group" aria-label="Which teams">{FILTERS.map(([k, t]) => <button key={k} aria-pressed={filter === k} onClick={() => setFilter(k)}>{t}{k === 'help' && hands > 0 && ` ${hands}`}</button>)}</div><label><span className="sr">Which story, or which part of it</span><select value={game} onChange={x => setGame(x.target.value)}><option value="">Every story</option>{among(v.games).map(g => <optgroup key={g.id} label={g.short}><option value={g.id}>All of {g.short}</option>{g.stages.map(s => <option key={s.id} value={`${g.id}/${s.id}`}>{s.title}</option>)}</optgroup>)}</select></label>{picked.length > 0 && <button className="link" onClick={() => setPicked([])}>Choose nobody</button>}</div>}
          {!over && <ul className="teams" data-hands={hands > 0 || undefined}>
            {rows.map(t => (
              <li key={t.seat} data-tone={t.help ? 'help' : !t.online ? 'lost' : t.suggest ? 'slow' : undefined} data-on={team === t.seat}>
                {live && <input type="checkbox" aria-label={`Choose ${t.name}`} checked={picked.includes(t.seat)} onChange={x => setPicked(x.target.checked ? [...picked, t.seat] : picked.filter(p => p !== t.seat))} />}
                <button className="team-open" onClick={() => setTeam(team === t.seat ? null : t.seat)} aria-expanded={team === t.seat}>
                  <span className="t-name"><b>{t.name}</b><span className="fine">{t.help ? (t.help.status === 'open' ? 'Hand up' : 'You said you are coming') : !t.online ? `Offline, seen ${ago(t.lastSeen, v.serverTime)}` : t.suggest ? 'Taking long' : r.status === 'lobby' ? (t.ready ? 'Ready' : 'Not ready yet') : t.doing}</span></span>
                  <span className="t-where">{t.gameTitle ? <><b>{t.gameTitle}</b><span className="fine">{t.stage ? [t.stage, ...(t.task && !sameAs(t.task, t.stage) ? [inline(t.task)] : [])].join(', ') : t.doing}</span></> : null}</span>
                  <span className="t-num">{t.gameTitle && !!t.stageMs && <><b>{clock(t.stageMs)}</b><span className="fine">here</span></>}</span>
                  <span className="t-num">{t.clock && <><b>{clock(left(t.clock.leftMs, t.clock.running, v.got, now))}</b><span className="fine">{t.clock.leftMs < 0 ? 'over' : 'left'}</span></>}</span>
                  <span className="t-num">{t.clock && <><b>{t.stepFails}</b><span className="fine">{t.stepFails === 1 ? 'miss' : 'misses'}</span></>}</span>
                  <span className="t-num">{t.clock && <><b>{t.hintsTeam + t.hintsHost}</b><span className="fine">{t.hintsTeam + t.hintsHost === 1 ? 'hint' : 'hints'}{t.hintsHost > 0 && `, ${t.hintsHost} sent`}</span></>}</span>
                  <span className="t-games">{among(v.games).map(g => { const x = t.games.find(y => y.game === g.id); return <i key={g.id} data-era={g.id} title={`${g.short}, ${x ? `${x.done} of ${g.stages.length}` : 'not opened'}`} style={{ '--k': x ? x.done / g.stages.length : 0 } as React.CSSProperties} data-over={x?.over} />; })}</span>
                </button>
                {t.help?.status === 'open' && <button className="btn small primary" onClick={() => void act(() => api(`/api/host/${id}/requests`, { seat: t.seat, do: 'acknowledge' }))}>I am coming<span className="sr"> to {t.name}</span></button>}
                {t.help?.status === 'acknowledged' && <button className="btn small" onClick={() => void act(() => api(`/api/host/${id}/requests`, { seat: t.seat, do: 'resolve' }))}>Done<span className="sr"> with {t.name}</span></button>}
              </li>
            ))}
            {inside.length === 0 && <li className="empty">Nobody is in yet. Give out the code.</li>}
          </ul>}
          {over && <Report id={id} />}
        </div>
        {team && <TeamPanel key={team} id={id} seat={team} live={live} over={over} serverTime={v.serverTime} onClose={() => setTeam(null)} onHint={focus => setHint({ seats: [team], focus })} roster={roster} />}
      </main>
      {hint && <HintPanel id={id} target={hint} onClose={x => { setHint(null); if (x) { setPicked([]); setSaid(x); } void load(); }} />}
      {ask === 'start' && <Panel title="Start the clock for everybody" onClose={close}><p>{inside.length} {inside.length === 1 ? 'team begins' : 'teams begin'} together, with {minutes(r.windowMs)}.</p>{inside.some(t => !t.ready) && <p className="banner">{inside.filter(t => !t.ready).map(t => t.name).join(', ')} {inside.filter(t => !t.ready).length === 1 ? 'has' : 'have'} not said that they are ready.</p>}{waiting.length > 0 && <p className="banner">{waiting.length} more at the door.</p>}<div className="row"><button className="btn primary" onClick={() => void order_({ do: 'start' }, 'The clock runs.').then(close)}>Start</button><button className="btn" onClick={close}>Not yet</button></div></Panel>}
      {ask === 'pause' && <Panel title="Pause the room" onClose={close}><p>Every clock stops, and nobody can play until you go on.</p><div className="row"><button className="btn primary" onClick={() => void order_({ do: 'pause' }, 'Every clock stands still.').then(close)}>Pause</button><button className="btn" onClick={close}>Back</button></div></Panel>}
      {ask === 'end' && <Panel title="End the event" firm onClose={close}><p>{inside.filter(t => t.games.some(g => !g.over)).length} teams have a story open. They stop where they are, and what they have is kept.</p><p><b>This cannot be undone.</b></p><div className="row"><button className="btn danger" onClick={() => void order_({ do: 'end' }, 'The event is over.').then(close)}>End it for everybody</button><button className="btn primary" onClick={close}>Keep playing</button></div></Panel>}
      {ask === 'extend' && <Ask title="Add time to the room" text="The room gets longer. The stories keep their own clocks." fields={[['minutes', 'Minutes', 'number'], ['reason', 'Why?', 'text']]} go="Add it" onClose={close} onGo={f => order_({ do: 'extend', minutes: Number(f.minutes), reason: f.reason }, 'The room has more time.')} more={<button className="link" onClick={() => setAsk('outage')}>The venue lost its connection</button>} />}
      {ask === 'outage' && <Ask title="Give back an outage" text="The room gets these minutes back once. The runs they touched are marked for you." fields={[['from', 'From', 'time'], ['to', 'Until', 'time'], ['reason', 'What happened?', 'text']]} go="Give it back" onClose={close} onGo={f => { const at = (t: string) => { const d = new Date(); const [h, m] = t.split(':').map(Number); d.setHours(h, m, 0, 0); return d.toISOString(); }; return order_({ do: 'outage', from: at(f.from), to: at(f.to), reason: f.reason }, 'The minutes are given back.'); }} />}
      {ask === 'say' && <Ask title={picked.length === 1 ? `To ${inside.find(t => t.seat === picked[0])?.name}` : 'To everybody'} text={picked.length === 1 ? 'Only this team reads it.' : 'Every team reads it, so keep clues out.'} fields={[['text', 'Your words', 'area']]} go="Send" onClose={close} onGo={f => { const commandId = newId(); return act(() => api(`/api/host/${id}/messages`, { commandId, seat: picked.length === 1 ? picked[0] : null, text: f.text }), 'Sent.'); }} />}
      {ask === 'seats' && <Ask title="Set seats aside" text="One name on each line. Each team gets its own code." fields={[['names', 'Names of teams', 'area']]} go="Set aside" onClose={close} onGo={async f => { const x = await roster({ do: 'reserve', names: f.names.split('\n').map(s => s.trim()).filter(Boolean) }); if (x?.seats) setCodes(c => [...c, ...x.seats]); return x; }} />}
      {ask === 'code' && <Panel title="Code and doors" onClose={close}><Code code={r.code}><p className="fine">Works until {new Date(r.codeExpiresAt as unknown as string).toLocaleTimeString('en-GB', { timeStyle: 'short' })}</p></Code><div className="row"><button className="btn" onClick={() => void roster({ do: 'rotate' })}>Make a new code</button><button className="btn" onClick={() => void roster({ do: 'admissions', open: !r.open })}>{r.open ? 'Close the doors' : 'Open the doors'}</button><button className="btn" onClick={() => void roster({ do: 'lock', on: !r.locked })}>{r.locked ? 'Unlock the list' : 'Lock the list'}</button><button className="btn" onClick={() => setAsk('seats')}>Set seats aside</button></div><p className="fine">{r.locked ? 'The list is locked.' : r.open ? (r.approval === 'approval' ? 'New teams can knock.' : 'New teams can come in.') : 'The doors are closed.'} Teams that are in stay in.</p>
        {r.suggested !== undefined && <Field label="Suggest a story">{p => <select {...p} value={wish ?? r.suggested ?? ''} onChange={x => { setWish(x.target.value); void order_({ do: 'suggest', game: x.target.value || null }).then(() => setWish(null)); }}><option value="">None</option>{among(v.games).map(g => <option key={g.id} value={g.id}>{g.title}</option>)}</select>}</Field>}
        <h3>Projector</h3><p className="fine">{r.projector ? 'It is on.' : 'It shows the clock and nothing private.'}</p>{screen && <p className="secret"><a href={`/display#key=${screen}`} target="_blank" rel="noopener">Open the projector page</a> and drag it to the other screen.</p>}<div className="row"><button className="btn" onClick={() => void act(() => api(`/api/rooms/${id}/display`, { on: true })).then(x => x?.key && setScreen(x.key))}>{r.projector ? 'New projector link' : 'Turn the projector on'}</button>{r.projector && <button className="btn" onClick={() => void act(() => api(`/api/rooms/${id}/display`, { on: false })).then(() => setScreen(null))}>Turn it off</button>}</div><div className="row"><button className="btn primary" onClick={close}>Back</button></div></Panel>}
      {ask === 'report' && <Panel title="How it went" wide onClose={close}><Report id={id} /><div className="row"><button className="btn primary" onClick={close}>Back</button></div></Panel>}
    </div>
  );
}
function Code({ code, children }: { code: string | null; children: React.ReactNode }) {
  const [svg, setSvg] = useState('');
  useEffect(() => { if (code) void import('qrcode').then(q => q.toString(`${location.origin}/join#room=${code}`, { type: 'svg', margin: 1, color: { dark: '#12181d', light: '#eef0ec' } })).then(setSvg); }, [code]);
  return code ? <div className="qr"><div dangerouslySetInnerHTML={{ __html: svg }} aria-label="A picture that opens the room on a phone or laptop" role="img" /><div><p>Join at <b>{location.host}</b></p><p className="big-code">{code}</p>{children}</div></div> : <p>There is no code at the moment.</p>;
}
function Ask({ title, text, fields, go, onGo, onClose, more }: { title: string; text: string; fields: [string, string, 'text' | 'number' | 'time' | 'area'][]; go: string; onGo: (f: Record<string, string>) => Promise<unknown>; onClose: () => void; more?: React.ReactNode }) {
  const [f, set] = useState<Record<string, string>>({}), [busy, setBusy] = useState(false);
  return <Panel title={title} onClose={onClose}><p>{text}</p><form onSubmit={async x => { x.preventDefault(); setBusy(true); if (await onGo(f)) onClose(); setBusy(false); }}>{fields.map(([k, l, t], i) => <Field key={k} label={l}>{p => (t === 'area' ? <textarea {...p} rows={4} maxLength={400} value={f[k] ?? ''} onChange={x => set({ ...f, [k]: x.target.value })} autoFocus={!i} required /> : <input {...p} type={t} min={t === 'number' ? 1 : undefined} max={t === 'number' ? 60 : undefined} maxLength={200} className={t === 'text' ? undefined : 'short'} value={f[k] ?? ''} onChange={x => set({ ...f, [k]: x.target.value })} autoFocus={!i} required />)}</Field>)}<div className="row"><button className="btn primary" disabled={busy}>{go}</button><button type="button" className="btn" onClick={onClose}>Back</button>{more}</div></form></Panel>;
}
