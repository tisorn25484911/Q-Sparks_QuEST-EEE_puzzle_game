import { file, get, team } from '@/server/http';
import { csv, mine } from '@/server/reports';
export const GET = get(async a => {
  const m = await mine(await team(a));
  if (a.req.nextUrl.searchParams.get('file') !== 'csv') return m;
  const s = (ms?: number) => (ms == null ? '' : Math.round(ms / 1000));
  return file(csv(['game', 'type', 'edition', 'started_at', 'ended_at', 'outcome', 'stages_solved', 'mission_seconds_used', 'active_seconds', 'charged_seconds', 'wrong_answers', 'experiments', 'hints_asked', 'hints_host', 'hints_scheduled', 'time_zone'], m.runs.map(r => [r.title, r.kind === 'official' ? 'event' : 'practice', r.edition, r.startedAt?.toISOString(), r.finishedAt?.toISOString(), r.result?.outcome ?? r.status, r.stages.filter(x => x.done).length, s(r.result?.usedMs), s(r.result?.activeMs), s(r.debitMs), r.fails, r.experiments, r.hintsTeam, r.hintsHost, r.hintsScheduled, 'UTC'])), 'qsparks-my-statistics.csv');
});
