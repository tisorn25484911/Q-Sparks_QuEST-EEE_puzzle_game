// Pictures and short films that show something a crew has to find out first. They are files beside the rules and never in public/.
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import type { GameId } from './rules/types';
import cl from './rules/generated/cabinet-of-light.packs.js';
import ct from './rules/generated/cabinet-of-light-ii.packs.js';
import dc from './rules/generated/decoherence.packs.js';
import lc from './rules/generated/lost-city.packs.js';

type Packs = { names: string[]; media(name: string): string[]; file(name: string): string | undefined };
const PACKS: Record<GameId, Packs> = { 'cabinet-of-light': cl, 'cabinet-of-light-ii': ct, decoherence: dc, 'lost-city': lc };
const TYPE: Record<string, string> = { '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.mp4': 'video/mp4' };
export const mediaOf = (game: GameId, pack: string) => PACKS[game].media(pack);
export const packOf = (game: GameId, still: string) => PACKS[game].names.find(n => PACKS[game].media(n).includes(still));
export async function mediaFile(game: GameId, still: string) {
  const f = PACKS[game].file(still);
  return f ? { body: await readFile(path.join(process.cwd(), 'server/rules/generated/media', game, f)), type: TYPE[path.extname(f)] ?? 'application/octet-stream' } : null;
}
