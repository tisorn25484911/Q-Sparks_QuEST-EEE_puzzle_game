import { gameId, get, host, limit, post, words, z } from '@/server/http';
import { listRooms } from '@/server/host';
import { createRoom } from '@/server/rooms';
import { honourSystem, open } from '@/server/rules';
export const GET = get(async a => { const h = await host(a); return { name: h.name, honour: honourSystem(), games: open(), rooms: await listRooms(h) }; });
export const POST = post(z.object({
  label: words(60), mode: z.enum(['festival', 'competition']), capacity: z.number().int().min(1).max(10), minutes: z.number().int().min(5).max(240), approval: z.enum(['open', 'approval', 'seat_code']), paper: z.enum(['printed', 'digital']), ranking: z.boolean(),
  display: z.object({ names: z.boolean(), progress: z.boolean() }).strict(), hints: z.object({ scheduled: z.enum(['off', 'suggest', 'automatic']), cooldownSeconds: z.number().int().min(30).max(1800) }).strict(), retentionDays: z.number().int().min(1).max(365), suggest: gameId.nullable().default(null)
}).strict(), async a => { const h = await host(a); await limit('rooms', h.hostId, 30, 3600); return createRoom(h, a.body); });
