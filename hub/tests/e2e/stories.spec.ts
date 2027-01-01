import { expect, test, type Page } from '@playwright/test';
import { ERA, type Game } from './crew';
// A click on a story describes it. Two buttons on the first page lead into the games, and nothing else does.
const INTO = 'a:is([href^="/explore"], [href^="/join"], [href^="/play"], [href^="/terminal"], [href^="/lobby"])', GAMES = Object.entries(ERA) as [Game, string][];
const card = (p: Page, id: Game) => p.locator(`.landing li[data-era="${id}"] > a`), shot = (p: Page, n: string, fullPage = false) => p.screenshot({ path: `test-results/stories-${n}.png`, fullPage });

test('every story on the first page opens its description, and nothing there leads into a game', async ({ page: p }) => {
  const faults: string[] = []; p.on('pageerror', e => faults.push(e.message)); p.on('response', r => { if (r.status() >= 400) faults.push(`${r.status()} ${r.url()}`); });
  await p.goto('/'); expect(await p.locator(INTO).allInnerTexts()).toEqual(['Join a room', 'Explore freely']);
  for (const [id, title] of GAMES) {
    await p.goto('/'); await card(p, id).click(); await p.waitForURL(`**/stories/${id}`); await expect(p.getByRole('heading', { level: 1 })).toHaveText(title); await expect(p).toHaveTitle(new RegExp(title)); await expect(p.locator(INTO)).toHaveCount(0); await expect(p.locator('button')).toHaveText(['Watch the film', 'Close the film']);
    for (const h of ['What to expect', 'Two ways to play', 'The other three stories']) await expect(p.getByRole('heading', { name: h })).toBeVisible(); await expect(p.locator('.tale-ways h3')).toHaveText(['Join a room', 'Explore freely']); await expect(p.locator('.tale-ways li')).toHaveCount(6); await expect(p.locator('.tale-more li')).toHaveCount(3);
    // the clip of real play begins when it comes into sight, without a sound, and rests when it has gone
    const clip = p.locator('.tale-shots video'), runs = () => clip.evaluate((v: HTMLVideoElement) => !v.paused && v.currentTime > 0.1); expect(await runs()).toBe(false); await clip.scrollIntoViewIfNeeded(); await expect.poll(runs).toBe(true); expect(await clip.evaluate((v: HTMLVideoElement) => v.muted && v.loop && v.videoWidth === 1600)).toBe(true); await p.evaluate(() => scrollTo(0, 0)); await expect.poll(runs).toBe(false);
    for (const i of await p.locator('main img').all()) { await i.scrollIntoViewIfNeeded(); await expect.poll(() => i.evaluate((x: HTMLImageElement) => x.complete && x.naturalWidth > 100), { message: `${id} ${await i.getAttribute('src')}` }).toBe(true); }
    expect(await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0); await p.evaluate(() => scrollTo(0, 0)); await shot(p, id, true);
  }
  await p.getByRole('link', { name: 'Go to the first page' }).click(); await p.waitForURL(u => u.pathname === '/'); await expect(p.getByRole('link', { name: 'Explore freely' })).toBeVisible(); expect(faults).toEqual([]);
  // the address that used to go straight into a game leads to the stories now, and a story that nobody has written is not there
  await p.goto('/explore?story=decoherence'); await p.getByLabel('What shall we call you?').fill('Short cut'); await p.getByRole('button', { name: 'Begin' }).click(); await p.waitForURL('**/terminal'); await expect(p.locator('.door')).toHaveCount(4); await p.waitForTimeout(2500); expect(p.url()).toMatch(/\/terminal$/);
  expect((await p.goto('/stories/nothing'))!.status()).toBe(404);
});

test('the film opens in the place of the picture and gives it back', async ({ page: p }) => {
  await p.goto('/stories/lost-city'); const film = p.locator('.tale-film video'), runs = () => film.evaluate((v: HTMLVideoElement) => !v.paused && v.currentTime > 0.2), open = p.getByRole('button', { name: 'Watch the film' }), shut = p.getByRole('button', { name: 'Close the film' });
  await expect(film).toBeHidden(); await open.click(); await expect.poll(runs).toBe(true); await expect(film).toBeVisible(); await expect(film).toBeFocused(); expect(await film.evaluate((v: HTMLVideoElement) => [v.muted, v.videoWidth > 1000, Math.round(v.getBoundingClientRect().width) === innerWidth])).toEqual([false, true, true]); await p.waitForTimeout(600); await shot(p, 'film');
  await p.keyboard.press('Escape'); await expect(film).toBeHidden(); await expect(open).toBeFocused(); expect(await runs()).toBe(false);
  await p.keyboard.press('Enter'); await expect.poll(runs).toBe(true); await shut.click(); await expect(film).toBeHidden(); await open.click(); await expect.poll(runs).toBe(true); await film.evaluate((v: HTMLVideoElement) => { v.currentTime = v.duration - 0.4; }); await expect(film).toBeHidden(); await expect(open).toBeVisible();
});

test('the story under the cursor or the keyboard stands out from the others', async ({ page: p }) => {
  await p.goto('/'); const look = (id: Game) => card(p, id).evaluate(a => ({ dim: +getComputedStyle(a).opacity, frame: +getComputedStyle(a, '::after').opacity, light: +(/brightness\(([\d.]+)/.exec(getComputedStyle(a.querySelector('img')!).filter) ?? [0, 1])[1], ask: +getComputedStyle(a.querySelector('.ask')!).opacity }));
  const rest = await look('decoherence'); expect([rest.dim, rest.frame, rest.ask]).toEqual([1, 0, 0]);
  await card(p, 'decoherence').hover(); await expect.poll(() => look('decoherence')).toEqual({ dim: 1, frame: 1, light: +(rest.light * 1.5).toFixed(3), ask: 1 }); for (const id of ['cabinet-of-light', 'cabinet-of-light-ii', 'lost-city'] as Game[]) expect((await look(id)).dim).toBeLessThan(0.5);
  // the two buttons lie on top of the columns and light none of them
  await p.getByRole('link', { name: 'Explore freely' }).hover(); await expect.poll(() => Promise.all((['cabinet-of-light', 'cabinet-of-light-ii', 'decoherence', 'lost-city'] as Game[]).map(async id => { const l = await look(id); return [l.dim, l.frame]; }))).toEqual([[1, 0], [1, 0], [1, 0], [1, 0]]); await p.getByRole('link', { name: 'Explore freely' }).focus(); await p.keyboard.press('Tab'); await expect.poll(async () => (await look('cabinet-of-light')).light).toBeGreaterThan(1.4); expect((await look('lost-city')).dim).toBeLessThan(0.5); await p.keyboard.press('Enter'); await p.waitForURL('**/stories/cabinet-of-light');
  // the line under a title is small and thin
  await p.goto('/'); const line = await card(p, 'lost-city').locator('.story').evaluate(e => { const s = getComputedStyle(e), r = parseFloat(getComputedStyle(document.documentElement).fontSize); return [parseFloat(s.fontSize) / r, +s.fontWeight]; }); expect(line[0]).toBeLessThan(0.9); expect(line[1]).toBeLessThanOrEqual(300);
});

test('a visitor who wants less movement gets a still clip, and a phone gets one column', async ({ browser }) => {
  const c = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, reducedMotion: 'reduce' }), p = await c.newPage(); await p.goto('/'); expect(await p.locator('.ask').evaluateAll(l => l.map(e => getComputedStyle(e).opacity))).toEqual(['1', '1', '1', '1']);
  await p.goto('/stories/decoherence'); const clip = p.locator('.tale-shots video'); await clip.scrollIntoViewIfNeeded(); await p.waitForTimeout(1200); expect(await clip.evaluate((v: HTMLVideoElement) => [v.paused, v.controls, !!v.poster])).toEqual([true, true, true]); expect(await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0); await shot(p, 'phone', true); await c.close();
});
