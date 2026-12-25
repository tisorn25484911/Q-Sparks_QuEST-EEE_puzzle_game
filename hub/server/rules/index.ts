import registry from '../../lib/generated/registry.json';
import type { Adapter, GameId } from './types';
import { decoherence } from './decoherence';
import { cabinet } from './cabinet-of-light';
import { city } from './lost-city';
import { SOURCE as CL } from './generated/cabinet-of-light.source.js';
import { SOURCE as DC } from './generated/decoherence.source.js';
import { SOURCE as LC } from './generated/lost-city.source.js';

export const GAMES: Partial<Record<GameId, { adapter: Adapter; source: { rules: string; edition: string; variant: string } }>> = {
  'cabinet-of-light': { adapter: cabinet, source: CL },
  decoherence: { adapter: decoherence, source: DC },
  'lost-city': { adapter: city, source: LC }
};
export const ids = registry.games.map(g => g.id) as GameId[];
export const info = (id: string) => registry.games.find(g => g.id === id)!;
export const adapterOf = (id: string): Adapter => { const g = GAMES[id as GameId]; if (!g) throw new Error(`${id} has no rules on this server`); return g.adapter; };
/** What a stage is called, for people. Null when the story is at its end. */
export const stageTitle = (game: string, stage: string): string | null => info(game).stages.find(s => s.id === stage)?.title ?? GAMES[game as GameId]?.adapter.between?.[stage] ?? null;
export const sourceOf = (id: string) => GAMES[id as GameId]!.source;
/** What a room is pinned to when it is made. */
export const edition = () => ids.filter(i => GAMES[i]).map(i => `${i}@${sourceOf(i).edition}/${sourceOf(i).variant}`).join(' ');
export const honourSystem = () => ids.some(i => GAMES[i] && sourceOf(i).variant === 'public');
