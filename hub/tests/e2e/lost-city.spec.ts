import { expect, test } from '@playwright/test';
import { Crew } from './crew';
const FRAMES = 'ABCD', MASKS = ['000101', '100111', '010000', '110111'], STARTS = ['-287.7', '-281.6', '−289.4', '-284.2'], QUBITS = [25, 29, 26, 28];
for (const flat of [false, true]) test(`an explorer plays The Lost City to the end${flat ? ' on a laptop without 3D' : ''}`, async ({ browser }) => {
  test.setTimeout(420_000);
  const c = await Crew.explore(browser, flat ? 'Paper Lander' : 'Wayfarers'), shot = (n: string) => c.p.screenshot({ path: `test-results/lc-${flat ? 'flat-' : ''}${n}.png` });
  const at = (s: string) => expect.poll(() => c.js('GAME.S.scene').catch(() => ''), { timeout: 30_000 }).toBe(s), S = <T = any>(what: string) => c.js<T>(`GAME.S.${what}`), says = (id: string, t: string) => expect(c.f.locator(`#${id}`)).toContainText(t, { timeout: 15_000 }), fill = async (k: string, v: string) => { const b = c.f.locator(`[data-key="${k}"]`); await b.fill(v); await b.blur(); };
  const skip = async (k: string) => { const b = c.f.locator(`[data-key="${k}"]`); await b.waitFor({ timeout: 8000 }).catch(() => {}); if (await b.isVisible()) await b.click().catch(() => {}); }, j = (k: string) => c.f.locator(`#job [data-j="${k}"]:visible`).first().click({ timeout: 40_000 });
  const sample = async (i: number) => { await c.key(`tray${i}`, `fw${FRAMES[i]}`); for (const [k, v] of [...MASKS[i]].entries()) await c.key(`cpl${k}${v}`); };
  const opened = () => expect.poll(() => c.js('typeof GAME === "undefined" ? "" : GAME.S.scene').catch(() => ''), { timeout: 40_000 });

  await c.enter('lost-city');
  if (flat) { await c.p.getByRole('button', { name: 'The story' }).click(); await c.p.getByRole('button', { name: 'Use still pictures' }).click(); await expect.poll(() => c.p.frames().some(f => f.url().endsWith('?still')), { timeout: 15_000 }).toBe(true); await c.f.locator('[data-key="begin"]').waitFor({ timeout: 60_000 }); }
  await expect(c.f.locator('.crew')).toHaveCount(0); await c.p.waitForTimeout(1500); await shot('orbit'); await c.key('begin'); await skip('passageSkip'); await at('lab'); await c.p.waitForTimeout(2500); await shot('lab');
  // a run that is on the bench is still there after the page was loaded again
  await sample(0); await c.key('svcclassical', 'run'); await expect(c.f.locator('#job [data-j="file"]')).toBeVisible({ timeout: 20_000 }); const run = await c.f.locator('#job [data-j="file"]').innerText(); await shot('optimiser');
  await c.p.reload(); await opened().toBe('lab'); await expect(c.f.locator('#job [data-j="file"]')).toHaveText(run, { timeout: 20_000 }); await j('cancel'); expect(await S('optLog[0].length')).toBe(1); await c.key('run'); await j('cancel'); await expect.poll(() => S('optLog[0].length')).toBe(2);
  // six lamps, with a wrong try and its price
  await c.key('svcquantum', 'lamp0'); let left = await S<number>('remaining'); await c.key('gate'); await says('gate-status', 'flicker'); expect(await S<number>('remaining')).toBeLessThan(left - 14); await c.key('lamp0', 'lamp2', 'lamp5', 'gate'); await says('lab-status', 'wakes');
  for (let i = 0; i < 4; i++) {
    if (i) await sample(i); await c.key('svcquantum'); await fill('trial', STARTS[i]); await c.key('prep'); await says('lab-status', 'Prepared from'); await fill('qactin', String(QUBITS[i])); await c.key('run');
    const bars = c.f.locator('#job-list button'); await bars.first().waitFor({ timeout: 30_000 }); const most = (await bars.allInnerTexts()).map((t, n) => [+t.split(', ')[1].replace(/\D/g, ''), n]).sort((a, b) => b[0] - a[0])[0][1]; await bars.nth(most).click(); if (i === 1) { await c.p.waitForTimeout(300); await shot('estimator'); } await j('file'); await expect(c.f.locator('#job')).toBeHidden();
  }
  for (const [i, d] of [...'3724'].entries()) await c.f.locator(`[data-key="dial${i}"]`).fill(d); await c.key('pull'); await says('lock-status', '3 of 4 dials'); await c.f.locator('[data-key="dial3"]').fill('5'); await shot('dials'); await c.key('pull'); await at('chamber');
  await c.p.waitForTimeout(1200); await shot('hall-in'); await skip('hallSkip'); await c.p.waitForTimeout(flat ? 1200 : 3000); await shot('hall');
  // a hint about the walls, with its price, and a break in the middle
  await fill('worda', 'ΑΝΘΟΣ'); await c.key('hint'); await expect(c.f.locator('#modal .cost-line')).toContainText('2 minutes'); await c.f.locator('[data-h="take"]').click(); await expect(c.f.locator('.hint-warn')).toHaveCount(1); await c.p.waitForTimeout(600); await c.f.locator('[data-h="take"]').click(); await expect(c.f.locator('.hint-tier')).toHaveCount(1); await shot('hint'); await c.f.locator('[data-h="close"]').click();
  await c.back(); await c.p.waitForURL('**/terminal'); await expect(c.door('lost-city')).toContainText('left'); await c.door('lost-city').getByRole('button', { name: /Continue/ }).click(); await opened().toBe('chamber'); expect(await S('arch.in.a')).toBe('ΑΝΘΟΣ');
  await fill('worda', '\\Eta\\Lambda\\Iota\\Omicron\\Sigma'); await fill('wordb', 'ΥΔΩΡ'); await c.key('wake'); await expect.poll(() => S('arch.woke')).toBe(true); await c.p.waitForTimeout(1500); await shot('survey'); await skip('passageSkip'); await c.p.waitForTimeout(1500); await shot('door-far'); await c.key('hallUse');
  // the keeper's lock box
  await c.key('tryGrover'); await c.p.waitForTimeout(1800); await shot('lockbox'); await c.key('st0', 'st1'); await fill('rolln', '500'); await c.key('look'); await says('roll-status', '500'); await fill('rolln', '289'); await c.key('look'); await says('roll-status', '3436'); await fill('sealin', '1111'); await c.key('breakSeal'); await says('seal-status', 'Wrong seal'); await fill('sealin', '3436'); await c.key('breakSeal'); await at('shift');
  // the last shift
  await c.p.waitForTimeout(3500); await shot('shift-opening'); await skip('shiftSkip'); await expect.poll(() => S('shift.seen')).toBe(true); await c.p.waitForTimeout(1500); await c.key('pick-arun', 'pick-mira'); await shot('compare'); await c.key('toStones', 'scanFault-arun', 'submit'); await expect.poll(() => S('shift.refused.length')).toBe(1); await c.p.waitForTimeout(1200); await shot('proof'); await skip('shiftSkip'); await says('shift-status', 'does not fit');
  await c.key('flip-c', 'scanFault-mira'); await c.p.waitForTimeout(900); await shot('stones'); await c.key('submit'); await skip('shiftSkip'); await expect(c.f.locator('.righted')).toBeVisible({ timeout: 20_000 }); await expect(c.f.locator('.shift-ask')).toContainText('Mira’s scanner'); await c.p.waitForTimeout(1200); await shot('restored');
  await c.key('toSearch', 'pass'); await j('close'); await expect(c.f.locator('.forecast:visible')).toContainText('1,099,511,627,776'); await shot('scan'); await c.key('toTune');
  await fill('regin', '40'); await fill('turnsin', '820000'); await fill('samplesin', '16'); await c.key('tuneTest'); await expect(c.f.locator('#t-angle')).toContainText('°', { timeout: 15_000 }); await c.p.waitForTimeout(2200); await shot('tune'); left = await S<number>('remaining');
  for (let n = 0; n < 8 && !(await S('slip')); n++) {
    await c.key('tuneRun'); const yes = c.f.locator('#modal [data-c="yes"]'); await c.p.waitForTimeout(500); if (await yes.isVisible()) await yes.click(); await c.f.locator('#job-list button').first().waitFor({ timeout: 40_000 });
    const aisle = await c.js<number>(`(() => { const n = {}; for (const [a, x] of GAME.S.shift.run.seen) if (a) (n[a + ' ' + x] ||= [0, a])[0]++; const b = Object.values(n).sort((x, y) => y[0] - x[0])[0]; return b[0] > 1 ? b[1] : 0; })()`);
    if (!aisle) { await j('cancel'); continue; } await c.f.locator(`#job-list button[data-bin="${aisle}"]`).click(); await c.p.waitForTimeout(500); await shot('bars'); await j('do'); await expect.poll(() => S('slip && slip.ok'.replace('slip.ok', 'GAME.S.slip.ok'))).toBe(true); await shot('found'); await j('close');
  }
  expect(await S<number>('remaining')).toBeLessThan(left - 60); await expect(c.f.locator('.maker-page')).toBeVisible({ timeout: 15_000 }); await c.p.waitForTimeout(2500); await shot('record'); await c.key('shiftDoor'); await skip('passageSkip'); await at('door'); await c.p.waitForTimeout(1500);
  // the inner door
  for (const [s, l] of [['l', 'Α'], ['e', 'Σ'], ['j', 'Π'], ['c', 'Ι']]) { await c.key(`tile${s}`); await c.f.locator(`.letters [data-l="${l}"]`).click(); } await expect.poll(() => S('lit'), { timeout: 15_000 }).toBe(true); await c.p.waitForTimeout(900); await shot('lintel');
  await c.key('key1', 'restore'); await says('pad-status', 'hold'); for (const d of '744353') await c.key(`key${d}`); await c.key('restore'); await expect.poll(() => S('done')).toBe(true); await c.p.waitForTimeout(1200); await shot('opening'); await skip('passageSkip'); await at('dawn'); await c.p.waitForTimeout(4000); await shot('dawn'); await expect(c.f.locator('.stats')).toContainText('Hints taken');
  await c.key('again'); await c.p.waitForURL('**/results/**'); await expect(c.p.locator('.verdict')).toContainText('Finished on time'); await c.p.screenshot({ path: `test-results/lc-${flat ? 'flat-' : ''}result.png`, fullPage: true });
  expect(c.faults).toEqual([]);
});
