import { draft, hand, id, known, limit, post, team, z } from '@/server/http';
import { act } from '@/server/play';
export const POST = post(z.object({ schemaVersion: z.literal(1), actionId: id, expectedRevision: z.number().int().min(0), tab: hand.tab, controllerGeneration: hand.generation, kind: z.string().regex(/^[a-zA-Z]{1,30}$/), input: z.record(z.string(), z.unknown()).optional(), draft, known }).strict(),
  async a => { const who = await team(a), b = a.body; await limit('act', who.teamId, 150, 60); return act(who, { tab: b.tab, generation: b.controllerGeneration }, a.params.id, b); });
