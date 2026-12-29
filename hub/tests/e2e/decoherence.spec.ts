import { expect, test } from '@playwright/test';
import { Crew } from './crew';
test('an explorer plays Decoherence to the end, with a reload, a hint and a break', async ({ browser }) => {
  const c = await Crew.explore(browser, 'Night Owls'), idle = async () => { await expect.poll(() => c.js('GAME.ui.beat ? "beat" : GAME.ui.busy || "free"'), { timeout: 30_000 }).toBe('free'); await c.p.waitForTimeout(700); }, step = (s: string) => expect.poll(() => c.js('GAME.S.step'), { timeout: 20_000 }).toBe(s), esc = async () => { await c.f.locator('body').press('Escape'); await idle(); };
  await c.enter('decoherence'); await c.key('take'); await step('store'); await c.p.waitForTimeout(600); await esc();
  for (const [j, s] of [[28, 4], [29, 8], [30, 16], [31, 32], [32, 32]]) await c.key(`job${j}`, `stop${s}`);
  await c.key('limit30', 'request16384', 'testStore'); await expect(c.f.locator('#work')).toContainText(/./); expect(await c.js('GAME.S.store.passed')).toBe(false);
  await c.p.waitForTimeout(800); await c.p.reload(); await expect.poll(() => c.js('typeof GAME === "undefined" ? 0 : GAME.S.store.place[30]').catch(() => 0), { timeout: 30_000 }).toBe(16);
  await c.key('hint'); await c.f.locator('[data-x="take"]').click(); await expect(c.f.locator('.hint-list li')).toHaveCount(1); await c.f.locator('[data-x="close"]').click();
  await c.key('job32', 'stop64', 'testStore'); await idle(); await expect(c.f.locator('#work')).toContainText('stops at 30 spins'); await c.key('big', 'recipeplus', 'prepare'); await idle(); await c.key('go'); await step('predict'); await c.p.waitForTimeout(600); await esc();
  await c.back(); await c.p.waitForURL('**/terminal'); await expect(c.door('decoherence')).toContainText('left'); await c.door('decoherence').getByRole('button', { name: /Continue/ }).click(); await expect.poll(() => c.js('typeof GAME === "undefined" ? 0 : GAME.S.step').catch(() => 0), { timeout: 30_000 }).toBe('predict'); await c.p.waitForTimeout(600); await esc();
  await c.key('g1AB', 'g0EA', 'show'); await idle(); await c.key('go'); await step('bridge'); await c.p.waitForTimeout(500); await c.key('f01', 'f10', 'f21', 'f31', 'f40', 'testBridge'); await idle(); await c.key('go'); await step('measure'); await c.p.waitForTimeout(600); await esc();
  await c.key('seeY', 'seeP'); await c.p.waitForTimeout(500); await c.key('go'); await step('explain'); await c.p.waitForTimeout(500); await c.key('saynoise', 'sayjoint', 'sayisolate', 'commit'); await step('fresh'); await idle();
  await c.key('again', 'freshTest'); await idle(); await expect(c.f.locator('#work')).toContainText('0.82'); await c.key('go'); await step('run'); await c.p.waitForTimeout(600); await esc();
  await c.key('runR17'); await step('count'); await c.p.waitForTimeout(600); await esc();
  for (const [i, n] of [6, 6, 5, 7, 5].entries()) { await c.f.locator(`[data-key="more${i}"]`).focus(); await c.p.keyboard.press(String(n)); }
  await c.key('bookingalternating', 'sign'); await expect.poll(() => c.js('GAME.S.phase')).toBe('success'); await expect(c.f.locator('#work')).toContainText('An experiment still to do', { timeout: 45_000 }); await c.key('debrief'); await expect(c.f.locator('.front h1')).toBeVisible();
  await c.p.screenshot({ path: 'test-results/dc-debrief.png' });
  // the result page comes slowly, and a regular update arrives before it. The crew lands on its result all the same
  await c.p.route(u => u.pathname.startsWith('/results/'), async r => { await c.p.waitForTimeout(6000); await r.continue(); });
  await c.back(); await c.p.waitForURL('**/results/**', { timeout: 30_000 }); await expect(c.p.locator('.verdict')).toContainText('Finished on time'); await c.p.screenshot({ path: 'test-results/dc-result.png', fullPage: true });
  expect(c.faults).toEqual([]);
});
