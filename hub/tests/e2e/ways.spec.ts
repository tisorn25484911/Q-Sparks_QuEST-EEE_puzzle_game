import { expect, test, type Browser, type Locator, type Page } from '@playwright/test';
import { Crew, hostPage } from './crew';
import { Slow } from './walk';
// The ways that an ordinary evening does not take
const b = (p: Page | Locator, name: string | RegExp) => p.getByRole('button', { name }), panel = (p: Page) => p.locator('dialog.panel').last(), shot = (p: Page, n: string, fullPage = false) => p.screenshot({ path: `test-results/ways-${n}.png`, fullPage });
const seconds = (t: string) => t.trim().split(':').reduce((n, x) => n * 60 + Number(x), 0);
async function desk(browser: Browser, name: string, more: (h: Page) => Promise<unknown> = async () => {}) {
  const h = await hostPage(browser); await b(h, 'Open a new room').click(); await h.getByLabel('Name of the room').fill(name); await more(h); await b(h, 'Open the room').click(); await h.waitForURL('**/host/rooms/**');
  return { h, code: (await h.locator('.big-code').first().innerText()).trim() };
}
const fresh = async (browser: Browser) => (await browser.newContext()).newPage();
const knock = async (browser: Browser, code: string, name: string) => { const p = await fresh(browser); await p.goto(`/join#room=${code}`); await expect(p.getByLabel('Room code')).toHaveValue(code); await p.getByLabel('Team name').fill(name); await b(p, 'Join').click(); return p; };

test('a competition with seat codes, run from the keyboard', async ({ browser }) => {
  const { h, code } = await desk(browser, 'Finals', async h => {
    await expect(h.getByText('The answers can be found online.')).toHaveCount(0); await h.getByRole('radio', { name: /Its clock runs on/ }).check(); await expect(h.getByText('The answers can be found online.')).toBeVisible(); await h.getByText('More settings').click(); await h.getByRole('radio', { name: /Each team has a seat code/ }).check(); await h.getByRole('checkbox', { name: /The best times/ }).check(); await shot(h, 'settings', true);
    await expect(h.locator('.plain')).toHaveText('Up to 10 teams for 75 minutes. Each one needs its seat code. Printed kits on the tables. Only you send hints. The best times are shown at the end.');
  });
  await b(h, 'Set seats aside').click(); await panel(h).getByLabel('Names of teams').fill('Kestrel\nHeron'); await b(panel(h), 'Set aside').click();
  const seat = async (n: string) => (await h.locator('.waiting li', { hasText: n }).locator('b').nth(1).innerText()).trim(); await expect(h.locator('.waiting li')).toHaveCount(2); const codes = { Kestrel: await seat('Kestrel'), Heron: await seat('Heron') };
  // a name and the room code are not enough here
  const p = await knock(browser, code, 'Kestrel'); await expect(p.getByLabel('Seat code')).toBeVisible(); await shot(p, 'seat'); expect(p.url()).toContain('/join'); await p.getByLabel('Seat code').fill(codes.Kestrel); await b(p, 'Join').click(); await p.waitForURL('**/lobby'); await expect(p.locator('.facts')).toContainText('and its clock runs on'); await expect(p.locator('.facts')).toContainText('Your first run counts');
  const again = await knock(browser, code, 'Kestrel'); await again.getByLabel('Seat code').fill(codes.Kestrel); await b(again, 'Join').click(); await expect(again.getByText('That seat code does not work')).toBeVisible(); expect(again.url()).toContain('/join');
  const q = await fresh(browser); await q.goto('/join'); await b(q, 'I have a seat code').click(); await q.getByLabel('Room code').fill(code.toLowerCase()); await q.getByLabel('Seat code').fill(codes.Heron); await b(q, 'Join').click(); await q.waitForURL('**/lobby');
  // letters open windows, are silent while somebody writes, and can be turned off
  await expect(h.locator('.teams > li')).toHaveCount(2, { timeout: 8000 }); await h.locator('body').press('s'); await expect(panel(h)).toContainText('To everybody'); await h.keyboard.type('stop, please'); await expect(h.locator('dialog.panel')).toHaveCount(1); await expect(panel(h).getByLabel('Your words')).toHaveValue('stop, please'); await h.keyboard.press('Escape'); await expect(h.locator('dialog.panel')).toHaveCount(0);
  await h.keyboard.press('c'); await expect(panel(h)).toContainText('Code and doors'); await expect(b(panel(h), 'Back')).toBeFocused(); await h.keyboard.press('Enter'); await expect(h.locator('dialog.panel')).toHaveCount(0); expect((await h.locator('.big-code').first().innerText()).trim()).toBe(code);
  await b(h, 'Keys are on').click(); await h.keyboard.press('s'); await expect(h.locator('dialog.panel')).toHaveCount(0); await b(h, 'Keys are off').click();
  await b(h, 'Start the clock').click(); await b(panel(h), 'Start').click(); await p.waitForURL('**/terminal', { timeout: 10_000 }); await q.waitForURL('**/terminal', { timeout: 10_000 });
  // in a competition nobody can rest the clock by leaving
  const k = new Crew(p); await k.enter('decoherence'); await k.key('take'); await p.waitForTimeout(800); await b(p, 'Save and return').click(); await expect(panel(p)).toContainText('Its clock runs on while you are away.'); await b(panel(p), 'Save and return').click(); await p.waitForURL('**/terminal');
  const state = k.door('decoherence').locator('.fine'); await expect(state).toContainText('left'); const before = seconds((await state.innerText()).replace('left', '')); await p.waitForTimeout(7000); const after = seconds((await state.innerText()).replace('left', '')); expect(before - after).toBeGreaterThanOrEqual(4); expect(before - after).toBeLessThanOrEqual(10);
  // five more minutes for the room, and none for the story
  const room = () => h.locator('.bar .clock b').innerText().then(seconds), was = await room(); await h.locator('body').press('t'); await panel(h).getByLabel('Minutes').fill('5'); await panel(h).getByLabel('Why?').fill('We began late'); await b(panel(h), 'Add it').click(); await expect(h.locator('dialog.panel')).toHaveCount(0); await expect.poll(room).toBeGreaterThan(was + 280);
  // one team has to go
  await h.locator('.teams > li', { hasText: 'Heron' }).locator('.team-open').click(); await b(h.locator('.side'), 'Take them out').click(); await expect(panel(h)).toContainText('Take Heron out'); await b(panel(h), 'Take them out').click(); await expect(q.getByRole('heading', { name: 'This seat is closed' })).toBeVisible({ timeout: 8000 }); await shot(q, 'closed'); await expect(h.locator('.teams > li')).toHaveCount(1);
  await h.locator('body').press('p'); await expect(panel(h)).toContainText('Pause the room'); await h.keyboard.press('Enter'); await expect(h.locator('.banner')).toContainText('Every clock stands still.'); await h.locator('body').press('p'); await expect(h.locator('.banner')).toHaveCount(0);
  await b(h, 'End').click(); await b(panel(h), 'End it for everybody').click(); await p.waitForURL('**/terminal'); await expect(p.getByRole('heading', { name: 'The event is over' })).toBeVisible({ timeout: 8000 }); await shot(p, 'over');
});

test('an open door, with the code on the wall and a host who waits', async ({ browser }) => {
  // a stranger is asked for the hosting code, and what they type stays hidden until they want to see it
  const s = await fresh(browser); await s.goto('/'); await s.getByRole('link', { name: 'Host a room' }).click(); const box = s.getByLabel('Hosting code'); await expect(box).toBeFocused(); await expect(box).toHaveAttribute('type', 'password'); await box.fill('let me in'); await s.getByText('Show it').click(); await expect(box).toHaveAttribute('type', 'text'); await shot(s, 'host'); await b(s, 'Go in').click(); await expect(s.getByText('That is not the hosting code.')).toBeVisible(); await expect(b(s, 'Open a new room')).toHaveCount(0); expect(await s.getByText(/mail/i).count()).toBe(0);
  const { h, code } = await desk(browser, 'Quiz night'), [wall] = await Promise.all([h.waitForEvent('popup'), b(h, 'Show it on the projector').click()]); await expect(wall.locator('.big-code')).toHaveText(code, { timeout: 8000 }); await expect(wall.locator('.wall-join')).toContainText(`Join at ${new URL(h.url()).host}`); expect(wall.url()).toMatch(/\/display$/); await expect(b(h, 'Start the clock')).toBeDisabled();
  // nobody has to be let in. A second click brings the code back into the same window
  const [a, c] = [await knock(browser, code, 'Rook'), await knock(browser, code, 'Wrn')]; for (const p of [a, c]) await expect(p.getByRole('heading', { name: 'Your host starts the clock' })).toBeVisible({ timeout: 8000 }); await expect(h.locator('.door-sign')).toContainText('2 of 10 teams are in, 0 ready', { timeout: 8000 }); await expect(h.getByRole('heading', { name: 'At the door' })).toHaveCount(0); await expect(wall.locator('.wall-teams > li')).toHaveCount(2, { timeout: 8000 }); await b(h, 'Show it on the projector').click(); await expect(wall.locator('.big-code')).toHaveText(code, { timeout: 8000 }); await wall.waitForTimeout(3000); await expect(wall.locator('.wall-teams > li')).toHaveCount(2); expect(h.context().pages()).toHaveLength(2);
  // a name with a mistake in it is put right by joining again
  await c.goto(`/join#room=${code}`); await c.getByLabel('Team name').fill('Wren'); await b(c, 'Join').click(); await expect(c.getByRole('heading', { name: 'Your host starts the clock' })).toBeVisible({ timeout: 8000 }); await expect(h.locator('.teams .t-name b')).toHaveText(['Rook', 'Wren'], { timeout: 8000 }); await b(a, 'We are ready').click(); await expect(h.locator('.door-sign')).toContainText('2 of 10 teams are in, 1 ready', { timeout: 8000 }); await shot(h, 'open-desk'); await shot(wall, 'open-wall'); await shot(c, 'open-team');
  await b(h, 'Start the clock').click(); await b(panel(h), 'Start').click(); for (const p of [a, c]) await p.waitForURL('**/terminal', { timeout: 8000 }); const late = await knock(browser, code, 'Late'); await late.waitForURL('**/terminal', { timeout: 8000 }); await expect(h.locator('.teams > li')).toHaveCount(3, { timeout: 8000 });
});

test('a door with a host at it', async ({ browser }) => {
  const { h, code } = await desk(browser, 'Open evening', async h => { await h.getByText('More settings').click(); await h.getByRole('radio', { name: 'You let each team in' }).check(); await expect(h.locator('.plain')).toContainText('You let each one in.'); }), [a, c, d] = [await knock(browser, code, 'Rook'), await knock(browser, code, 'Wren'), await knock(browser, code, 'Not a team')];
  for (const p of [a, c, d]) await p.waitForURL('**/lobby'); await expect(b(h, /^Let in/)).toHaveCount(3, { timeout: 8000 });
  await b(h, 'Say no to Not a team').click(); await expect(d.getByRole('heading', { name: 'Your host said no' })).toBeVisible({ timeout: 8000 }); await shot(d, 'no');
  await b(h, 'Let everybody in').click(); for (const p of [a, c]) await expect(p.getByRole('heading', { name: 'Your host starts the clock' })).toBeVisible({ timeout: 8000 }); await expect(h.locator('.teams > li')).toHaveCount(2);
  await shot(a, 'lobby'); await b(a, 'We are ready').click(); await expect(h.locator('.teams > li', { hasText: 'Rook' })).toContainText('Ready', { timeout: 8000 });
});

test('an explorer goes on at another device, and keeps the place while the laptop sits in a room', async ({ browser }) => {
  const c = await Crew.explore(browser, 'Magpie'), p = c.p; await c.enter('cabinet-of-light'); await c.key('begin'); await p.waitForTimeout(900); await c.key('skip').catch(() => {}); await expect.poll(() => c.js('GAME.moving'), { timeout: 30_000 }).toBe(false); await c.key('enter'); await p.waitForTimeout(3000); await c.back(); await p.waitForURL('**/terminal'); await expect(c.door('cabinet-of-light')).toContainText('left');
  const code = async () => { await p.goto('/me'); await b(p, 'Play on another device').click(); await expect(panel(p).locator('.big-code')).toHaveText(/^[A-Z0-9]{4} [A-Z0-9]{4} [A-Z0-9]{4}$/); return (await panel(p).locator('.big-code').innerText()).trim(); }, one = await code(); expect(await code()).toBe(one);
  const q = await fresh(browser); await q.goto('/explore'); await b(q, 'I have a code').click(); await q.getByLabel('Your code').fill('AAAA AAAA AAAA'); await b(q, 'Continue').click(); await expect(q.getByText('We know no team by that code')).toBeVisible(); await q.getByLabel('Your code').fill(one.toLowerCase()); await b(q, 'Continue').click(); await q.waitForURL('**/terminal'); await expect(q.locator('.door[data-era="cabinet-of-light"]')).toContainText('left'); await expect(q.locator('.who')).toContainText('Magpie');
  // two places at once, and one of them leads
  await p.goto('/terminal'); await expect(p.getByRole('heading', { name: 'Your team is open somewhere else' })).toBeVisible({ timeout: 8000 }); await shot(p, 'two'); await b(p, 'Play here instead').click(); await expect(p.locator('dialog.panel')).toHaveCount(0); await expect(q.getByRole('heading', { name: 'Your team is open somewhere else' })).toBeVisible({ timeout: 8000 });
  // the same laptop joins a room, and goes back to being Magpie afterwards
  const { h, code: room } = await desk(browser, 'Visitors'); await p.goto(`/join#room=${room}`); await p.getByLabel('Team name').fill('Jays'); await b(p, 'Join').click(); await p.waitForURL('**/lobby'); await expect(p.getByRole('heading', { name: 'Your host starts the clock' })).toBeVisible({ timeout: 8000 });
  await p.goto('/explore'); await expect(p.getByRole('heading', { name: 'You have a seat' })).toBeVisible(); await shot(p, 'seated'); await p.goto('/me'); await b(p, 'Sign out').click(); await b(panel(p), 'Sign out').click(); await p.waitForURL('**/'); await p.goto('/explore'); await b(p, 'Continue as Magpie').click(); await p.waitForURL('**/terminal'); await expect(c.door('cabinet-of-light')).toContainText('left');
  expect(c.faults).toEqual([]);
});

test('from the entrance into a story without a mouse, and without movement', async ({ browser }) => {
  const p = await (await browser.newContext({ reducedMotion: 'reduce' })).newPage(), faults: string[] = []; p.on('pageerror', e => faults.push(e.message)); p.on('console', m => { if (m.type() === 'error') faults.push(m.text()); });
  const to = async (name: string | RegExp, role: 'link' | 'button' = 'button') => { for (let i = 0; i < 40; i++) { if (await p.getByRole(role, { name }).first().evaluate(x => x === document.activeElement).catch(() => false)) return; await p.keyboard.press('Tab'); } throw new Error(`the Tab key never came to ${name}`); };
  await p.goto('/'); await p.keyboard.press('Tab'); await expect(p.getByRole('link', { name: 'Skip to the page' })).toBeFocused(); await to('Explore freely', 'link'); await shot(p, 'focus'); await p.keyboard.press('Enter'); await p.waitForURL('**/explore'); await expect(p.getByLabel('What shall we call you?')).toBeFocused(); await p.keyboard.type('Nobody’s mouse'); await p.keyboard.press('Enter'); await p.waitForURL('**/terminal'); await p.locator('.door').first().waitFor();
  // every door says how long its story is and how hard, in bars for the eye and in words for a screen reader
  for (const [g, time, hard] of [['cabinet-of-light', 'About 15 minutes', 2], ['cabinet-of-light-ii', 'About 40 minutes', 4], ['decoherence', 'About 20 minutes', 3], ['lost-city', 'About an hour', 5]] as const) { const line = p.locator(`.door[data-era="${g}"] .door-line`); await expect(line).toContainText(time); await expect(line).toContainText('Difficulty'); await expect(line.getByRole('img', { name: `${hard} of 5` })).toBeVisible(); await expect(line.locator('i[data-on=true]')).toHaveCount(hard); }
  await to('Begin Decoherence'); await shot(p, 'focus-card'); await p.keyboard.press('Enter'); await p.waitForURL('**/play/decoherence'); await expect(p.getByRole('button', { name: 'Go in' })).toBeEnabled({ timeout: 60_000 }); await to('Go in'); await p.keyboard.press('Enter'); await expect(p.locator('iframe')).toBeFocused();
  const f = p.frames().find(x => x.url().includes('/scene/'))!; expect(await f.evaluate('matchMedia("(prefers-reduced-motion: reduce)").matches')).toBe(true); for (let i = 0; i < 12 && (await f.evaluate('document.activeElement && document.activeElement.dataset.key')) !== 'take'; i++) await p.keyboard.press('Tab'); expect(await f.evaluate('document.activeElement.dataset.key')).toBe('take'); await p.keyboard.press('Enter'); await expect.poll(() => f.evaluate('GAME.S.phase')).toBe('play');
  await b(p, 'Save and return').focus(); await p.keyboard.press('Enter'); await expect(b(panel(p), 'Save and return')).toBeFocused(); await p.keyboard.press('Escape'); await expect(p.locator('dialog.panel')).toHaveCount(0); expect(faults).toEqual([]);
});

test('the best times stand on the wall when a competition is over, and not a moment before', async ({ browser }) => {
  const { h, code } = await desk(browser, 'Cup', async h => { await h.getByRole('radio', { name: /Its clock runs on/ }).check(); await h.getByText('More settings').click(); await h.getByRole('checkbox', { name: /The best times/ }).check(); });
  await b(h, 'Code and doors').click(); await b(h, 'Turn the projector on').click(); const href = await h.getByRole('link', { name: 'Open the projector page' }).getAttribute('href'); await b(panel(h), 'Back').click();
  const wall = await (await browser.newContext({ viewport: { width: 1920, height: 1080 } })).newPage(); await wall.goto(href!); await expect(wall.locator('.big-code')).toHaveText(code);
  const crews: Slow[] = []; for (const [i, n] of ['Osprey', 'Merlin', 'Harrier'].entries()) { const p = await knock(browser, code, n); await p.waitForURL('**/lobby'); await p.addInitScript(() => localStorage.setItem('qs-still', '1')); crews.push(new Slow(p, i * 120)); }
  await expect(h.locator('.teams > li')).toHaveCount(3, { timeout: 8000 }); await b(h, 'Start the clock').click(); await b(panel(h), 'Start').click();
  // two of them finish, and the third one only begins
  await Promise.all(crews.map(async (c, i) => { await c.p.waitForURL('**/terminal', { timeout: 10_000 }); await c.ready(); if (i < 2) await c.play('decoherence'); else { await c.enter('decoherence'); await c.key('take'); } }));
  await expect(wall.locator('.wall-teams')).toContainText('Osprey'); await expect(wall.locator('.wall-places')).toHaveCount(0); await expect(wall.locator('.wall-teams')).not.toContainText(/\d/);
  await b(h, 'End').click(); await b(panel(h), 'End it for everybody').click(); await expect(wall.getByRole('heading', { name: 'Thank you for playing' })).toBeVisible({ timeout: 10_000 });
  const places = wall.locator('.wall-places li'); await expect(places).toHaveCount(2); const seen = await places.allInnerTexts(); await shot(wall, 'wall-places');
  expect(seen.map(t => t.replace(/[\d:.\s]+/g, '')).sort()).toEqual(['Merlin', 'Osprey']); const t = seen.map(x => seconds(x.match(/\d+:\d\d/)![0])); expect(t[0]).toBeLessThanOrEqual(t[1]); expect(t[0]).toBeGreaterThan(5);
  // the host reads the same table
  const rows = h.locator('table', { hasText: 'best times' }).locator('tbody tr'); await expect(rows).toHaveCount(2, { timeout: 10_000 }); for (const [i, r] of (await rows.allInnerTexts()).entries()) expect(r).toContain(seen[i].match(/\d+:\d\d/)![0]); await shot(h, 'report', true);
});

test('a room that sends the next hint by itself, and tells the crew where it comes from', async ({ browser }) => {
  const { h, code } = await desk(browser, 'Quiet evening', async h => { await h.getByText('More settings').click(); await h.getByRole('radio', { name: /Send the next hint/ }).check(); await h.getByLabel('Minutes between two hints').fill('1'); await expect(h.locator('.plain')).toContainText('Slow teams get hints by themselves.'); });
  const p = await knock(browser, code, 'Dipper'); await p.waitForURL('**/lobby'); await b(h, 'Start the clock').click(); await b(panel(h), 'Start').click(); await p.waitForURL('**/terminal', { timeout: 10_000 });
  await p.evaluate(() => localStorage.setItem('qs-still', '1')); await p.reload(); const c = new Slow(p, 0); await c.enter('cabinet-of-light'); await c.key('begin'); await c.skip(); await c.calm(); await c.key('enter'); await c.calm(); await c.key('room-filters'); await c.skip('skip', 700); await c.calm(); const from = Date.now();
  // the dark window is due after two minutes, and the next step of the same hint a minute later
  const slip = p.locator('.slip').first(); await expect(slip).toBeVisible({ timeout: 150_000 }); const waited = (Date.now() - from) / 1000; expect(waited).toBeGreaterThan(100); const first = await slip.innerText(); expect(first).toContain('A free clue'); expect(first).not.toContain('host'); await p.waitForTimeout(500); await shot(p, 'by-itself'); await slip.getByRole('button', { name: 'Put away' }).click();
  await expect(slip).toBeHidden(); await expect(slip).toBeVisible({ timeout: 80_000 }); expect(await slip.innerText()).not.toBe(first); expect((Date.now() - from) / 1000).toBeGreaterThan(160);
  // nothing was taken off the clock for either of them
  expect(await c.js('GAME.S.penalty')).toBe(0);
  await h.locator('.teams > li', { hasText: 'Dipper' }).locator('.team-open').click(); await expect(h.locator('.side')).toContainText('Dark window'); await expect(h.locator('.teams > li', { hasText: 'Dipper' })).toContainText('2hints, 2 sent'); await shot(h, 'by-itself-desk', true); await h.getByRole('button', { name: 'End', exact: true }).click(); await b(panel(h), 'End it for everybody').click();
});

test('an explorer keeps the stories with an email address', async ({ browser }) => {
  const look = await fresh(browser); await look.goto('/explore'); await b(look, 'I have a code').waitFor(); test.skip(!(await b(look, 'Use my email').count()), 'this hub has no mails');
  const c = await Crew.explore(browser, 'Siskin'), p = c.p, mail = `siskin-${Date.now()}@example.test`; await c.enter('decoherence'); await c.key('take'); await p.waitForTimeout(1500); await c.back(); await p.waitForURL('**/terminal'); await expect(c.door('decoherence')).toContainText('left');
  await p.goto('/me'); await b(p, 'Play on another device').click(); await b(panel(p), 'Use my email instead').click(); await panel(p).getByLabel('Email address').fill(mail); await b(panel(p), 'Send me a code').click(); await panel(p).getByLabel('The code we sent').fill('000000'); await b(panel(p), 'Save').click(); await expect(panel(p).getByText('That code is not right')).toBeVisible(); await shot(p, 'mail');
  await panel(p).getByLabel('The code we sent').fill('424242'); await b(panel(p), 'Save').click(); await expect(p.locator('dialog.panel')).toHaveCount(0); expect(p.url()).not.toContain(mail);
  // a browser that has never been here
  const q = await fresh(browser); await q.goto('/explore'); await b(q, 'Use my email').click(); await q.getByLabel('Email address').fill(mail.toUpperCase()); await b(q, 'Send me a code').click(); await q.getByLabel('The code we sent').fill('424242'); await b(q, 'Continue').click(); await q.waitForURL('**/terminal'); await expect(q.locator('.door[data-era="decoherence"]')).toContainText('left'); await expect(q.locator('.who')).toContainText('Siskin');
  await q.goto('/me'); await expect(b(q, 'Keep with my email')).toHaveCount(0); await b(q, 'Sign out').click(); await expect(panel(q)).toContainText('You can come back with your email.'); await b(panel(q), 'Sign out').click(); await q.waitForURL('**/'); expect(c.faults).toEqual([]);
});
