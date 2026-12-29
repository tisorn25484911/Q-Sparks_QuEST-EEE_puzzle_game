import registry from '../../lib/generated/registry.json';
import { heldBack } from '../env';
import type { Adapter, GameId } from './types';
import { decoherence } from './decoherence';
import { cabinet } from './cabinet-of-light';
import { cabinetTwo } from './cabinet-of-light-ii';
import { city } from './lost-city';
import { SOURCE as CL } from './generated/cabinet-of-light.source.js';
import { SOURCE as CT } from './generated/cabinet-of-light-ii.source.js';
import { SOURCE as DC } from './generated/decoherence.source.js';
import { SOURCE as LC } from './generated/lost-city.source.js';

export const GAMES: Partial<Record<GameId, { adapter: Adapter; source: { rules: string; edition: string; variant: string } }>> = {
  'cabinet-of-light': { adapter: cabinet, source: CL },
  'cabinet-of-light-ii': { adapter: cabinetTwo, source: CT },
  decoherence: { adapter: decoherence, source: DC },
  'lost-city': { adapter: city, source: LC }
};
export const ids = registry.games.map(g => g.id) as GameId[];
export const info = (id: string) => registry.games.find(g => g.id === id)!;
export const adapterOf = (id: string): Adapter => { const g = GAMES[id as GameId]; if (!g) throw new Error(`${id} has no rules on this server`); return g.adapter; };
/** What a stage is called, for people. Null when the story is at its end. */
export const stageTitle = (game: string, stage: string): string | null => info(game).stages.find(s => s.id === stage)?.title ?? GAMES[game as GameId]?.adapter.between?.[stage] ?? null;
/** The same for the lists of a host, where one short line has to say which game and which part: Cabinet II, Helium tube. */
export const stageShort = (game: string, stage: string): string | null => stageTitle(game, stage)?.replace(/^The (.)/, (_, c: string) => c.toUpperCase()) ?? null;
export const sourceOf = (id: string) => GAMES[id as GameId]!.source;
/** Whether a team may begin this story here. One that is held back can still be read, resumed and counted, so nobody loses a run. */
export const released = (id: GameId) => !!GAMES[id] && !heldBack(id);
const pin = (id: GameId) => `${id}@${sourceOf(id).edition}/${sourceOf(id).variant}`;
/** What a room is pinned to when it is made. */
export const edition = () => open().map(pin).join(' ');
/** Whether the stories of a room are still the ones it was pinned to. A story that has come or gone since then changes none of them. */
export const unchanged = (pinned: string) => pinned.split(' ').filter(Boolean).every(p => ids.some(i => GAMES[i] && pin(i) === p));
/** The stories that belong to a room or to one team: whatever somebody has begun, and what can be begun, or could be while the room was open. */
export const listed = (o: { begun: string[]; pinned?: string | null }) => ids.filter(i => o.begun.includes(i) || (o.pinned == null ? released(i) : o.pinned.split(' ').some(p => p.startsWith(`${i}@`))));
/** The stories that a team can begin here today. */
export const open = () => ids.filter(released);
export const honourSystem = () => ids.some(i => released(i) && sourceOf(i).variant === 'public');
