// What the description pages say. Strangers read them before they play.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { REVIEWS, type Review } from '../lib/reviews';
import { GAMES, type GameId } from '../lib/stories';

/** Every word of one review, with the place it stands in. */
const words = (r: Review) => { const out: [string, string][] = [], go = (v: unknown, at: string) => { if (typeof v === 'string') out.push([at, v]); else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) go(x, at ? `${at}.${k}` : k); }; go(r, ''); return out; };
const all = Object.entries(REVIEWS) as [GameId, Review][], said = (id: GameId) => words(REVIEWS[id]).map(([, t]) => t).join('\n');

describe('the descriptions of the stories', () => {
  it('tell every story in the same shape', () => {
    expect(all.map(([id]) => id)).toEqual(GAMES.map(g => g.id));
    for (const [id, r] of all) { expect([r.from.text.length, r.ideas.text.length, r.ideas.list.length, r.shots.length], id).toEqual([2, 2, 4, 3]); expect(new Set(r.ideas.list.map(([, n]) => n)).size, id).toBe(4); for (const [at, t] of words(r)) expect(t.trim().length, `${id} ${at}`).toBeGreaterThan(3); }
  });
  it('are short enough for the place they stand in', () => { for (const [id, r] of all) { expect(r.intro.length, id).toBeLessThan(320); for (const x of [r.play, ...r.shots]) expect(x.line.length, x.line).toBeLessThan(75); for (const [plain] of r.ideas.list) expect(plain.length, plain).toBeLessThan(55); } });
  it('speak like the games, in plain sentences', () => { for (const [id, r] of all) for (const [at, t] of words(r)) { expect(t, `${id} ${at}`).not.toMatch(/[—–·;:!'"]|\.\.\.|…|  /); if (/text|intro|alt|line$|table/.test(at)) expect(t, `${id} ${at}`).toMatch(/[.?]”?$/); } });
  it('give nothing away', async () => {
    for (const [id] of all) { const { never } = (await import(`../games/${id}/gates.mjs`)).default as { never: string[] }; for (const s of never) expect(said(id).includes(s), `${id} says “${s}”`).toBe(false); }
    // the fourth bench of the first Cabinet stays under its sheet, and nobody hears how the last story is solved
    expect(said('cabinet-of-light')).not.toMatch(/slit|interfer|observ|which way|photograph on the plate/i); expect(said('lost-city')).not.toMatch(/Greek|Grover|qubit|sample|how many|aisle|slips/i);
  });
  it('praise nothing that has not happened', () => { for (const [id] of all) expect(said(id), id).not.toMatch(/stars?\b(?! that)|critics|crews? (love|loved|said)|award/i); expect(readFileSync('lib/reviews.ts', 'utf8')).toContain('The voice is made up, and the facts are not.'); });
});
