import { file, get, host } from '@/server/http';
import { report, stageVisits, teamResults } from '@/server/reports';
export const GET = get(async a => {
  const h = await host(a), f = a.req.nextUrl.searchParams.get('file');
  if (f === 'team-results') return file(await teamResults(h, a.params.id), 'team-results.csv');
  if (f === 'stage-visits') return file(await stageVisits(h, a.params.id), 'stage-visits.csv');
  return report(h, a.params.id);
});
