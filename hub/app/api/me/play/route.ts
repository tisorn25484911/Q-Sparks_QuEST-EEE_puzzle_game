import { draft, gameId, hand, id, limit, post, team, z } from '@/server/http';
import { play } from '@/server/play';
const what = z.discriminatedUnion('do', [z.object({ do: z.literal('open'), game: gameId }), z.object({ do: z.literal('save') }), z.object({ do: z.literal('replay'), game: gameId }), z.object({ do: z.literal('continue'), attempt: id }), z.object({ do: z.literal('restart') }), z.object({ do: z.literal('pause'), on: z.boolean() })]);
export const POST = post(z.object({ ...hand, what, draft }).strict(), async a => { const who = await team(a), { tab, generation, what, draft } = a.body; await limit('play', who.teamId, 60, 60); return play(who, { tab, generation }, what, draft); });
