import { expect, test } from '@playwright/test';
import { Crew } from './crew';
for (const flat of [false, true]) test(`an explorer plays The Cabinet of Light to the end${flat ? ' on a laptop without 3D' : ''}`, async ({ browser }) => {
  const c = await Crew.explore(browser, flat ? 'Paper Moon' : 'Lamplighters'), shot = (n: string) => c.p.screenshot({ path: `test-results/cl-${flat ? 'flat-' : ''}${n}.png` });
  if (flat) await c.p.addInitScript(() => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, k: string, ...a: unknown[]) { return /webgl/.test(k) ? null : (g as any).call(this, k, ...a); } as never; });
  const still = async () => { await c.p.waitForTimeout(500); await expect.poll(() => c.js('GAME.moving'), { timeout: 30_000 }).toBe(false); await c.p.waitForTimeout(300); }, at = (s: string) => expect.poll(() => c.js('GAME.S.scene'), { timeout: 20_000 }).toBe(s), set = (k: string, v: number) => c.f.locator(`[data-slide="${k}"]`).fill(String(v));
  const dial = async (n: number) => { await c.f.locator('[data-dial="drawer"]').fill(String(n)); await c.key('try'); }, seen = (what: string) => expect.poll(() => c.js(`GAME.S.${what}`), { timeout: 15_000 }).toBe(true);
  const skip = async () => { await c.p.waitForTimeout(500); const b = c.f.locator('[data-key="skip"]'); if (await b.count()) await b.click().catch(() => {}); };
  await c.enter('cabinet-of-light'); await c.key('begin'); await skip(); await still(); await c.key('enter'); await still(); await shot('hall');
  await expect(c.f.locator('#clock')).toContainText('1');
  // I: a wrong number costs fifteen seconds, a fast drawer costs nothing
  await c.key('room-tubes'); await still(); await dial(3); await expect(c.f.locator('#plate-status')).toContainText('held fast');
  if (flat) await c.key('coil-true', 'held-third').catch(async () => { await c.key('pin-coil', 'pin-tube:third'); }); else await c.key('pin-tube:third', 'pin-coil');
  await c.key('pin-eye'); await still(); await set('open', 2); await seen('tubes.seen'); await c.p.waitForTimeout(400); await shot('spectrum');
  const before = await c.js<number>('GAME.S.remaining'); await dial(3); await expect(c.f.locator('#plate-status')).toContainText('stays shut'); expect(await c.js<number>('GAME.S.remaining')).toBeLessThan(before - 14);
  await dial(2); await seen('drawers.tubes.open'); await still(); await shot('page'); await c.key('try'); await still();
  // II
  await c.key('room-filters'); await still(); await c.key('pin-place:middle-f'); await set('turn', 20); await c.p.waitForTimeout(700); await shot('window-faint'); await set('turn', 45); await expect.poll(() => c.js<number>('GAME.S.filters.best')).toBeGreaterThan(0.9); await c.p.waitForTimeout(900); await shot('window');
  await c.p.reload(); await expect.poll(() => c.js('typeof GAME === "undefined" ? "" : GAME.ready && GAME.S.scene').catch(() => ''), { timeout: 40_000 }).toBe('filters'); expect(await c.js('GAME.S.filters.turn')).toBe(45); await still(); await dial(8); await seen('drawers.filters.open'); await still(); await c.key('try'); await still();
  // III, with a hint, a break in the middle and the price on the button
  await c.key('room-plate'); await still(); await set('bright', 100); await expect.poll(() => c.js<string[]>('GAME.S.plate.dead')).toContain('red');
  await c.key('hint'); await c.f.locator('[data-h="take"]').click(); await expect(c.f.locator('.hint-tier')).toHaveCount(1); await c.f.locator('[data-h="close"]').click();
  await c.back(); await c.p.waitForURL('**/terminal'); await c.door('cabinet-of-light').getByRole('button', { name: /Continue/ }).click(); await expect.poll(() => c.js('typeof GAME === "undefined" ? "" : GAME.ready && GAME.S.scene').catch(() => ''), { timeout: 40_000 }).toBe('plate'); await still();
  for (const k of ['yellow', 'green']) { await c.key(`pin-filter:${k}-f`); await c.p.waitForTimeout(500); } expect(await c.js<string[]>('GAME.S.plate.live')).toContain('green'); await shot('plate'); await dial(4); await seen('drawers.plate.open'); await still(); await c.key('try'); await still();
  // IV
  await c.key('room-slits'); await skip(); await still(); await at('slits'); await c.key('pin-b'); await c.key('pin-gun'); await c.key('pin-gun'); await c.p.waitForTimeout(1500); await shot('friday'); await c.key('pin-watch', 'pin-wipe-f'); await seen('slits.seen'); await c.key('pin-screen'); await still(); await c.p.waitForTimeout(2500); await shot('thursday');
  await dial(5); await seen('drawers.slits.open'); await still(); await c.key('try'); await still();
  // the lock
  await c.key('room-cabinet'); await still(); for (const [i, n] of [4, 2, 8, 5].entries()) { if (flat) await c.f.locator(`[data-dial="dial${i}"]`).fill(String(n)); else { await c.f.locator(`[data-key="pin-dial:${i}"]`).focus(); await c.p.keyboard.press(String(n)); } } await shot('lock');
  await c.key(flat ? 'pull' : 'pin-pull-f'); await at('opened'); await skip(); await still(); await shot('opened'); await c.key('morning'); await still(); await at('morning'); await c.key('reply-dirt'); await expect(c.f.locator('#wire')).toContainText('CLEANED IT TWICE'); await c.key('reply-nothing'); await c.key('end'); await still(); await expect(c.f.locator('.dawn')).toContainText('What became of his benches'); await shot('end');
  await c.back(); await c.p.waitForURL('**/results/**'); await expect(c.p.locator('.verdict')).toContainText('Finished on time'); await c.p.screenshot({ path: `test-results/cl-${flat ? 'flat-' : ''}result.png`, fullPage: true });
  expect(c.faults).toEqual([]);
});
