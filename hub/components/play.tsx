'use client';
// The stage. The game plays inside a frame of its own and asks this page for everything, and this page asks the server.
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import { StoryPanel } from './cards';
import { Hand, Link_, useClocks, Voice } from './team';
import { Clock, Panel } from './ui';
import { api, insist, newId, Trouble, useTeamed } from '@/lib/client';
import { about, clock, inline, MODES, story, type GameId } from '@/lib/stories';
import type { Snapshot } from '@/server/attempts';
import type { Moved } from '@/server/play';

type FromGame = { quest: number; game: string; type: string; id?: number; kind?: string; input?: unknown; draft?: Record<string, unknown>; quote?: unknown; share?: number; on?: boolean };
export function Play({ game }: { game: GameId }) {
  const team = useTeamed(), b = team.beat, router = useRouter(), g = story(game)!, frame = useRef<HTMLIFrameElement>(null);
  const snap = useRef<Snapshot | null>(null), packs = useRef(new Set<string>()), draft = useRef<Record<string, unknown> | undefined>(undefined), opened = useRef(false), sure = useRef(false), going = useRef(false);
  const [inside, setInside] = useState(false), [share, setShare] = useState(0), [trying, setTrying] = useState(0), [ask, setAsk] = useState<'' | 'leave' | 'story'>(''), [e, setE] = useState<string | null>(null), [busy, setBusy] = useState(false), [slow, setSlow] = useState(false), [st, setSt] = useState<{ status: string; id: string; kind: string } | null>(null), c = useClocks(team);
  const [still, setStill] = useState<boolean | null>(null), go = useRef(() => {});
  // still pictures are remembered on this laptop. The frame loads again, and the crew finds its place as it left it
  useEffect(() => { let was = false; try { was = !!localStorage.getItem('qs-still'); } catch { /* a laptop that keeps nothing */ } setStill(was); }, []);
  const pictures = (on: boolean) => { try { if (on) localStorage.setItem('qs-still', '1'); else localStorage.removeItem('qs-still'); } catch { /* it holds for this visit */ } opened.current = false; setShare(0); setSlow(false); setStill(on); setAsk(''); };
  const post = useCallback((type: string, body: object = {}) => frame.current?.contentWindow?.postMessage({ quest: 2, game, type, ...body }, location.origin), [game]);
  const gen = useRef(0); gen.current = b?.hand.generation ?? gen.current;
  const hand = () => ({ tab: team.tab, generation: gen.current });

  const keep = useCallback((s: Snapshot) => { snap.current = s; s.packs.forEach(p => packs.current.add(p)); setSt(x => (x?.status === s.status && x.id === s.attemptId ? x : { status: s.status, id: s.attemptId, kind: s.kind })); }, []);
  // ---- what the server says between two moves
  team.ask.current = () => ({ have: snap.current && opened.current ? { attemptId: snap.current.attemptId, revision: snap.current.revision, hintSeq: snap.current.hintSeq, packs: [...packs.current] } : null, draft: draft.current, after: 0 });
  team.heard.current = beat => {
    draft.current = undefined;
    // the next page is on its way, and no update may send the crew anywhere else
    if (going.current) return;
    if (beat.active && beat.active.game !== game) { router.replace(`/play/${beat.active.game}`); return; }
    if (!beat.active) { router.replace('/terminal'); return; }
    const s = beat.attempt;
    if (s && !team.quiet.current && (!snap.current || snap.current.attemptId !== s.attemptId || s.revision >= snap.current.revision)) {
      const why = snap.current?.attemptId === s.attemptId && snap.current.revision === s.revision ? 'hint' : 'moved', first = !snap.current; keep(s);
      if (first || (!opened.current && s.status !== 'ready')) setInside(s.status !== 'ready');
      if (opened.current) post('view', { why, snapshot: s });
    }
    if (snap.current) { snap.current.readOnly = !beat.hand.mine; snap.current.clock = beat.active.clock; }
    if (opened.current) { post('clock', { clock: beat.active.clock }); post('hold', { on: beat.active.clock.running === false && beat.room?.status === 'paused' }); }
  };

  // ---- what the game asks
  useEffect(() => {
    const fresh = (s: Snapshot) => { keep(s); return s; };
    /** Sends one move and does not give up while the line is down. The same id goes out every time, so it can only count once. */
    const move = async (m: FromGame, url: string, body: () => object) => {
      team.quiet.current = true; sure.current = false;
      try { const r = await insist<Moved>(url, body(), setTrying); draft.current = undefined; post('result', { id: m.id, outcome: r.outcome, text: r.text, out: r.out, costMs: r.costMs, snapshot: fresh(r.attempt) }); setSt({ status: r.attempt.status, id: r.attempt.attemptId, kind: r.attempt.kind }); }
      catch (x) {
        const t = x as Trouble; post('result', { id: m.id, failed: true });
        if (t.data?.attempt) post('view', { why: 'moved', snapshot: fresh(t.data.attempt as Snapshot) });
        setE(t.code === 'room_paused' ? null : t.message);
      } finally { team.quiet.current = false; }
    };
    const again = async (m: FromGame, what: object) => {
      team.quiet.current = true;
      try { const r = await api<{ attempt: Snapshot | null }>('/api/me/play', { ...hand(), what }); if (r.attempt) { post('result', { id: m.id, outcome: 'done', snapshot: fresh(r.attempt) }); setInside(true); } }
      catch (x) { post('result', { id: m.id, failed: true }); setE((x as Trouble).message); } finally { team.quiet.current = false; }
    };
    const on = async (ev: MessageEvent) => {
      const m = ev.data as FromGame;
      if (ev.source !== frame.current?.contentWindow || ev.origin !== location.origin || !m || m.quest !== 2 || m.game !== game) return;
      setE(null);
      switch (m.type) {
        case 'loading': setShare(m.share ?? 0); break;
        case 'hello': { opened.current = false; const r = await team.sync() ?? await team.sync(); const s = r?.attempt ?? snap.current; if (s) { packs.current.clear(); post('open', { snapshot: fresh(s) }); opened.current = true; } else post('open', { snapshot: null }); break; }
        case 'act': {
          const s = snap.current; if (!s || !m.kind) { post('result', { id: m.id, failed: true }); break; }
          if (m.kind === '@practise') { await again(m, { do: 'continue', attempt: s.attemptId }); break; }
          if (m.kind === '@restart') { await again(m, { do: 'restart' }); break; }
          const actionId = newId(), body = { schemaVersion: 1, actionId, expectedRevision: s.revision, kind: m.kind, input: m.input, draft: m.draft, known: [...packs.current] };
          await move(m, `/api/attempts/${s.attemptId}/actions`, () => ({ ...body, tab: team.tab, controllerGeneration: gen.current })); break;
        }
        case 'ask': { const s = snap.current; if (!s) break; const body = { attemptId: s.attemptId, actionId: newId(), quote: m.quote ?? null, draft: m.draft, known: [...packs.current] }; await move(m, '/api/me/hints', () => ({ ...hand(), ...body })); break; }
        case 'refresh': { const r = await team.sync() ?? await team.sync(); post('result', { id: m.id, outcome: 'done', failed: !r, snapshot: r ? snap.current : undefined }); break; }
        case 'slow': setSlow(true); break;
        case 'draft': draft.current = m.draft; break;
        case 'leave': draft.current = m.draft; go.current(); break;
        case 'pause': { try { await api('/api/me/play', { ...hand(), what: { do: 'pause', on: !!m.on }, draft: draft.current }); await team.sync(); } catch (x) { setE((x as Trouble).message); } break; }
      }
    };
    addEventListener('message', on); return () => removeEventListener('message', on);
    // eslint-disable-next-line
  }, [game, team.tab, keep, post]);
  // Leaving by the browser's own buttons is not the same as saving, so the browser asks first
  useEffect(() => { const f = (x: BeforeUnloadEvent) => { if (!sure.current && draft.current) x.preventDefault(); }; addEventListener('beforeunload', f); return () => removeEventListener('beforeunload', f); }, []);

  const over = !!st && ['finished', 'timed_out', 'frozen'].includes(st.status), room = b?.room && b.room.status !== 'ended' ? b.room : null, runs = room?.mode === 'competition' && st?.kind === 'official';
  const leave = async () => { setBusy(true); setE(null); going.current = true; try { await api('/api/me/play', { ...hand(), what: { do: 'save' }, draft: draft.current }); sure.current = true; router.push(over ? `/results/${st!.id}` : '/terminal'); } catch (x) { going.current = false; setE((x as Trouble).message); setBusy(false); } };
  // nothing can be lost by leaving a story that is over or has not begun, so nobody is asked
  go.current = () => { if (over || c.mission == null) void leave(); else setAsk('leave'); };
  const showing = inside || (!!st && st.status !== 'ready');
  useEffect(() => { if (showing) frame.current?.focus(); }, [showing]);   // the room gets the keyboard as soon as it is on show
  useEffect(() => { if (b?.room?.status === 'ended' && st?.kind === 'official' && b.active) { sure.current = going.current = true; router.replace(`/results/${b.active.id}`); } }, [b, st, router]);
  return (
    <main id="main" className="play" data-era={game}>
      <header className="bar slim">
        <button className="btn small" onClick={() => go.current()}>{over || c.mission == null ? 'Back to the stories' : 'Save and return'}</button>
        <span className="bar-room"><b>{g.title}</b> {room && st?.kind === 'practice' && <span className="fine">Practice</span>}</span><Hand />
        {showing && <button className="bar-link" onClick={() => setAsk('story')}>The story</button>}
        <span className="spring" />
        <a className="bar-link" href="/me" target="_blank" rel="noopener">My statistics</a>
        <span className="who"><b>{b?.team.name}</b><Link_ offline={team.offline || trying} /></span>
        {c.room != null && <Clock label="Room" ms={c.room} tone={room?.status === 'paused' ? 'still' : c.room < 300_000 ? 'low' : undefined} />}
      </header>
      <iframe ref={frame} src={still == null ? undefined : `/scene/${game}${still ? '?still' : ''}`} title={g.title} allow="fullscreen" inert={!showing || undefined} />
      {!showing && <section className="briefing"><div><p className="when">{g.where}</p><h1>{g.title}</h1><StoryPanel id={game} paper={!!room && room.paper === 'printed'} />
        {c.room != null && g.clockMinutes * 60_000 > c.room && <p className="fine">This story takes {inline(about(g))}, and the room has {clock(c.room)} left. You can still begin.</p>}
        <div className="row"><button className="btn primary" disabled={share < 1} onClick={() => setInside(true)}>{share < 1 ? 'One moment' : 'Go in'}</button><span className="load" aria-hidden="true"><i style={{ transform: `scaleX(${share})` }} /></span></div></div></section>}
      {(trying > 1 || (team.offline > 1 && !!team.savedAt)) && <p className="banner float" role="status">Reconnecting. {team.savedAt ? `Saved at ${new Date(team.savedAt).toLocaleTimeString('en-GB')}.` : ''}</p>}
      {e && <p className="banner float" role="alert">{e} <button className="link" onClick={() => setE(null)}>Close</button></p>}
      <Voice>{slow && showing && <div className="slip"><h3>The room moves slowly here</h3><div className="row"><button className="btn small" onClick={() => pictures(true)}>Use still pictures</button><button className="btn small" onClick={() => setSlow(false)}>Leave it</button></div></div>}</Voice>
      {ask === 'story' && <Panel title={g.title} wide onClose={() => setAsk('')}><StoryPanel id={game} paper={!!room && room.paper === 'printed'} /><div className="row"><button className="btn primary" onClick={() => setAsk('')}>Back</button><button className="btn" onClick={() => pictures(!still)}>{still ? 'Use the moving room' : 'Use still pictures'}</button></div></Panel>}
      {ask === 'leave' && <Panel title="Save and return" onClose={() => setAsk('')}>
        <div className="row clocks">{c.mission != null && <Clock label={g.title} ms={c.mission} tone={c.mission < 0 ? 'past' : undefined} />}{c.room != null && <Clock label="Room" ms={c.room} />}</div>
        <p>{runs ? MODES.competition.away : room ? MODES.festival.away : 'Its clock waits for you.'}</p>
        {e && <p className="wrong" role="alert">{e}</p>}
        <div className="row"><button className="btn primary" disabled={busy} onClick={() => void leave()}>{busy ? 'Saving' : e ? 'Try again' : 'Save and return'}</button><button className="btn" onClick={() => { setAsk(''); setE(null); }}>Stay here</button></div></Panel>}
    </main>
  );
}
