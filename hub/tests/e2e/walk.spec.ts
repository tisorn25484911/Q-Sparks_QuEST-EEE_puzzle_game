import { test } from '@playwright/test';
import { Crew, type Game } from './crew';
import { Slow } from './walk';
// The walkers of the long evening, at full speed and alone. WALK=1, because the three stories have tests of their own
for (const g of ['decoherence', 'cabinet-of-light', 'lost-city'] as Game[]) test(`a walker finds its way through ${g}`, async ({ browser }) => {
  test.skip(!process.env.WALK); test.setTimeout(400_000);
  const c = await Crew.explore(browser, 'Walker'), w = new Slow(c.p, Number(process.env.PACE ?? 0)); await c.p.addInitScript(() => localStorage.setItem('qs-still', '1')); await c.p.reload(); await w.ready(); await w.play(g); console.log(g, w.clicks, w.solved[g], w.late);
});
