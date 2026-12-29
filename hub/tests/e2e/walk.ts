import { isDeepStrictEqual } from 'node:util';
import { expect, type Page } from '@playwright/test';
import { Crew, type Game } from './crew';
import { GLASS } from '../lib/ways.mjs';
const LONG = { timeout: 300_000 };   // a pause or a hint may come in between, and then a crew simply waits
const MASKS = ['000101', '100111', '010000', '110111'], STARTS = ['-287.7', '-281.6', '-289.4', '-284.2'], QUBITS = [25, 29, 26, 28];

/** The clock of a story that stops at zero has reached it. */
class Late extends Error {}
/** A crew that thinks before it touches anything, reads what its host sends, and puts it away. Every click is a real one, on still pictures. */
export class Slow extends Crew {
  solved: Partial<Record<Game, number>> = {}; late: Game[] = []; clicks = 0; over = false;
  constructor(p: Page, public pace: number) { super(p); }
  async ready() { await this.p.addLocatorHandler(this.p.locator('.slip').first(), async l => { await this.p.waitForTimeout(Math.min(6000, 1200 + this.pace * 0.4)); await l.getByRole('button', { name: 'Put away' }).first().click({ timeout: 3000 }).catch(() => {}); }, { noWaitAfter: true }); }
  /** Only Decoherence stops at zero. The others let a crew finish late. */
  async inTime() { if (this.over) throw new Error('the evening is over'); if ((await this.js<string>('GAME.S.phase').catch(() => '')) === 'timeout') throw new Late(); }
  async think() { await this.inTime(); await this.p.waitForTimeout(this.pace * (0.3 + Math.random() * 1.4)); await this.inTime(); }
  async key(...ks: string[]) { for (const k of ks) { await this.think(); for (let n = 1; ; n++) { try { await this.f.locator(`[data-key="${k}"]`).first().click({ timeout: 20_000 }); break; } catch (e) { await this.inTime(); if (n === 15) throw e; } } this.clicks++; } }
  async fill(k: string, v: string) { await this.think(); const b = this.f.locator(`[data-key="${k}"]`); await b.fill(v, LONG); await b.blur(); this.clicks++; }
  async until(what: string, want: unknown) { for (let end = Date.now() + LONG.timeout, got: unknown; ; await this.p.waitForTimeout(250)) { got = await this.js(what).catch(() => undefined); if (isDeepStrictEqual(got, want)) return; await this.inTime(); if (Date.now() > end) throw new Error(`${what} is ${JSON.stringify(got)} and not ${JSON.stringify(want)}`); } }
  async skip(k = 'skip', ms = 1500) { const b = this.f.locator(`[data-key="${k}"]`); await b.waitFor({ timeout: ms }).catch(() => {}); if (await b.isVisible()) await b.click({ timeout: 5000 }).catch(() => {}); }
  async calm() { await this.p.waitForTimeout(500); await this.until('GAME.moving', false); await this.p.waitForTimeout(300); }
  done(g: Game) { this.solved[g] = (this.solved[g] ?? 0) + 1; }
  /** From the doors into a story, and out of it again. */
  async play(g: Game) {
    await this.think(); await this.door(g).locator('.btn.primary').click(LONG); await this.p.waitForURL(`**/play/${g}`, LONG);
    await this.p.getByRole('button', { name: 'Go in' }).click(LONG); await this.p.waitForTimeout(1200);
    try { if (g === 'decoherence') await this.decoherence(); else if (g === 'cabinet-of-light') await this.cabinet(); else if (g === 'cabinet-of-light-ii') await this.workshop(); else await this.city(); } catch (e) { if (!(e instanceof Late)) throw e; this.late.push(g); }
    await this.p.waitForTimeout(this.pace); await this.p.getByRole('button', { name: 'Back to the stories' }).first().click(LONG).catch(() => {}); await this.p.waitForURL('**/results/**', LONG);
    await this.p.waitForTimeout(this.pace); await this.p.goto('/terminal');
  }
  async decoherence() {
    const idle = async () => { await this.until('GAME.ui.beat ? "beat" : GAME.ui.busy || "free"', 'free'); await this.p.waitForTimeout(700); }, step = (s: string) => this.until('GAME.S.step', s), esc = async () => { await this.f.locator('body').press('Escape'); await idle(); }, f = (k: string) => this.key(k);
    await f('take'); await step('store'); await this.p.waitForTimeout(600); await esc();
    for (const [j, s] of [[28, 4], [29, 8], [30, 16], [31, 32], [32, 64]]) await this.key(`job${j}`, `stop${s}`);
    await this.key('limit30', 'request16384', 'testStore'); await idle(); await this.key('big', 'recipeplus', 'prepare'); await idle(); await f('go'); await step('predict'); this.done('decoherence'); await this.p.waitForTimeout(600); await esc();
    await this.key('g1AB', 'g0EA', 'show'); await idle(); await f('go'); await step('bridge'); await this.p.waitForTimeout(500); await this.key('f01', 'f10', 'f21', 'f31', 'f40', 'testBridge'); await idle(); await f('go'); await step('measure'); this.done('decoherence'); await this.p.waitForTimeout(600); await esc();
    await this.key('seeY', 'seeP'); await this.p.waitForTimeout(500); await f('go'); await step('explain'); await this.p.waitForTimeout(500); await this.key('saynoise', 'sayjoint', 'sayisolate', 'commit'); await step('fresh'); await idle(); await this.key('again', 'freshTest'); await idle(); await f('go'); await step('run'); this.done('decoherence'); await this.p.waitForTimeout(600); await esc();
    await f('runR17'); await step('count'); await this.p.waitForTimeout(600); await esc();
    for (const [i, n] of [6, 6, 5, 7, 5].entries()) { await this.think(); await this.f.locator(`[data-key="more${i}"]`).focus(LONG); await this.p.keyboard.press(String(n)); }
    await this.key('bookingalternating', 'sign'); await this.until('GAME.S.phase', 'success'); this.done('decoherence'); await this.key('debrief');
  }
  async cabinet() {
    const dial = async (n: number) => { await this.think(); await this.f.locator('[data-dial="drawer"]').fill(String(n), LONG); await this.key('try'); }, set = async (k: string, v: number) => { await this.think(); await this.f.locator(`[data-slide="${k}"]`).fill(String(v), LONG); }, yes = (what: string) => this.until(`GAME.S.${what}`, true);
    const shut = async (b: string) => { await yes(`drawers.${b}.open`); this.done('cabinet-of-light'); await this.calm(); await this.key('try'); await this.calm(); }, into = async (b: string) => { await this.key(`room-${b}`); await this.skip('skip', 700); await this.calm(); };
    await this.key('begin'); await this.skip(); await this.calm(); await this.key('enter'); await this.calm();
    await into('tubes'); await this.key('pin-tube:third', 'pin-coil', 'pin-eye'); await this.calm(); await set('open', 2); await yes('tubes.seen'); await dial(2); await shut('tubes');
    await into('filters'); await this.key('pin-place:middle-f'); await set('turn', 45); await this.until('GAME.S.filters.best > 0.9', true); await dial(8); await shut('filters');
    await into('plate'); await set('bright', 100); await this.key('pin-filter:yellow-f', 'pin-filter:green-f'); await this.p.waitForTimeout(500); await dial(4); await shut('plate');
    await into('slits'); await this.until('GAME.S.scene', 'slits'); await this.key('pin-b', 'pin-gun', 'pin-gun'); await this.p.waitForTimeout(1500); await this.key('pin-watch', 'pin-wipe-f'); await yes('slits.seen'); await this.key('pin-screen'); await this.calm(); await this.p.waitForTimeout(2500); await dial(5); await shut('slits');
    await into('cabinet'); for (const [i, n] of [4, 2, 8, 5].entries()) { await this.think(); await this.f.locator(`[data-dial="dial${i}"]`).fill(String(n), LONG); }
    await this.key('pull'); await this.until('GAME.S.scene', 'opened'); this.done('cabinet-of-light'); await this.skip(); await this.calm(); await this.key('morning'); await this.calm(); await this.until('GAME.S.scene', 'morning'); await this.key('reply-dirt', 'reply-nothing', 'end'); await this.calm();
  }
  async workshop() {
    const g: Game = 'cabinet-of-light-ii', slide = (k: string) => this.f.locator(`[data-slide="${k}"]`), set = async (k: string, v: number) => { await this.think(); await slide(k).fill(String(v), LONG); }, mark = async (v: string) => { await this.think(); await this.f.locator('[data-dial="drawer"]').fill(v, LONG); await this.key('try'); }, seen = (b: string) => this.until(`GAME.S.${b}.seen`, true);
    const into = async (b: string) => { await this.key(`room-${b}`); await this.skip('skip', 700); await this.calm(); }, shut = async (b: string) => { await this.until(`GAME.S.drawers.${b}.open`, true); this.done(g); await this.calm(); await this.key('try'); await this.calm(); };
    await this.key('begin'); await this.skip(); await this.calm(); await this.key('enter'); await this.calm();
    await into('dg'); await this.key('gun-true'); await set('angle', 50); await this.key('tab-strip'); for (let n = 0; n < 12 && !(await this.js('GAME.S.dg.seen')); n++) { await slide('angle').focus(LONG); for (let k = 0; k < 10; k++) await this.p.keyboard.press('ArrowLeft'); } await seen('dg'); await mark('5'); await shut('dg');
    await into('helium'); await this.key('coil-true'); await set('ring', 63); await seen('helium'); await mark('6'); await shut('helium');
    await into('photo'); await this.key('lamp-true', 'contacts-true'); await set('x', 1.6); for (let x = 1.7; x < 2.65; x += 0.1) { await slide('x').fill(x.toFixed(1), LONG); await this.p.waitForTimeout(60); } await seen('photo'); await this.p.waitForTimeout(1500); await mark('A'); await shut('photo');
    await into('lens'); await this.key('tab-corners', 'new'); for (let n = 4; n < GLASS.length; n++) await this.key('a0');
    for (const [i, q] of GLASS.entries()) for (const k of [0, 1]) { const b = this.f.locator(`[data-key="c0,${i},${k}"]`); await b.fill((q[k] * 0.2).toFixed(1), LONG); await b.press('Tab'); } await this.key('light'); await seen('lens'); await this.p.waitForTimeout(2000); await mark('S'); await shut('lens');
    await into('cabinet'); for (const [i, v] of [...'56AS'].entries()) { await this.think(); await this.f.locator(`[data-dial="dial${i}"]`).fill(v, LONG); }
    await this.key('pull'); await this.until('GAME.S.scene', 'opened'); this.done(g); await this.skip(); await this.calm(); await this.key('morning'); await this.calm(); await this.until('GAME.S.scene', 'morning'); await this.key('name'); await this.p.waitForTimeout(1500); await this.key('end'); await this.calm();
  }
  async city() {
    const S = <T = any>(what: string) => this.js<T>(`GAME.S.${what}`), j = async (k: string) => { await this.think(); await this.f.locator(`#job [data-j="${k}"]:visible`).first().click(LONG); }, g: Game = 'lost-city', at = (s: string) => this.until('GAME.S.scene', s);
    await this.key('begin'); await this.skip('passageSkip', 6000); await at('lab'); await this.p.waitForTimeout(2000);
    await this.key('svcquantum', 'lamp2', 'lamp5', 'gate'); await this.until('GAME.S.qpe', true); this.done(g);
    for (let i = 0; i < 4; i++) {
      await this.key(`tray${i}`, `fw${'ABCD'[i]}`); for (const [k, v] of [...MASKS[i]].entries()) await this.key(`cpl${k}${v}`);
      await this.key('svcquantum'); await this.fill('trial', STARTS[i]); await this.key('prep'); await this.until(`GAME.S.prep[${i}] != null`, true); await this.fill('qactin', String(QUBITS[i])); await this.key('run');
      const bars = this.f.locator('#job-list button'); await bars.first().waitFor(LONG); const most = (await bars.allInnerTexts()).map((t, n) => [+t.split(', ')[1].replace(/\D/g, ''), n]).sort((a, b) => b[0] - a[0])[0][1]; await this.think(); await bars.nth(most).click(LONG); await j('file'); await expect(this.f.locator('#job')).toBeHidden(LONG);
    }
    for (const [i, d] of [...'3725'].entries()) { await this.think(); await this.f.locator(`[data-key="dial${i}"]`).fill(d, LONG); } await this.key('pull'); await at('chamber'); this.done(g); await this.skip('hallSkip', 6000); await this.p.waitForTimeout(1200);
    await this.fill('worda', 'ΗΛΙΟΣ'); await this.fill('wordb', 'ΥΔΩΡ'); await this.key('wake'); await this.until('GAME.S.arch.woke', true); this.done(g); await this.p.waitForTimeout(1500); await this.skip('passageSkip', 4000); await this.p.waitForTimeout(1500); await this.key('hallUse', 'tryGrover'); await this.p.waitForTimeout(1500);
    await this.key('st0', 'st1'); await this.fill('rolln', '289'); await this.key('look'); await expect(this.f.locator('#roll-status')).toContainText('3436', LONG); await this.fill('sealin', '3436'); await this.key('breakSeal'); await at('shift'); this.done(g);
    await this.p.waitForTimeout(3500); await this.skip('shiftSkip', 6000); await this.until('GAME.S.shift.seen', true); await this.p.waitForTimeout(1500); await this.key('pick-arun', 'pick-mira', 'toStones', 'flip-c', 'scanFault-mira'); await this.p.waitForTimeout(900); await this.key('submit'); await this.skip('shiftSkip', 6000); await this.f.locator('.righted').waitFor(LONG); await this.p.waitForTimeout(1200);
    await this.key('toSearch', 'pass'); await j('close'); await this.key('toTune'); await this.fill('regin', '40'); await this.fill('turnsin', '820000'); await this.fill('samplesin', '16'); await this.key('tuneTest'); await expect(this.f.locator('#t-angle')).toContainText('°', LONG); await this.p.waitForTimeout(2200);
    for (let n = 0; n < 12 && !(await S('slip')); n++) {
      await this.key('tuneRun'); const yes = this.f.locator('#modal [data-c="yes"]'); await this.p.waitForTimeout(700); if (await yes.isVisible()) await yes.click(LONG); await this.f.locator('#job-list button').first().waitFor(LONG);
      const aisle = await this.js<number>(`(() => { const n = {}; for (const [a, x] of GAME.S.shift.run.seen) if (a) (n[a + ' ' + x] ||= [0, a])[0]++; const b = Object.values(n).sort((x, y) => y[0] - x[0])[0]; return b && b[0] > 1 ? b[1] : 0; })()`);
      if (!aisle) { await j('cancel'); continue; } await this.think(); await this.f.locator(`#job-list button[data-bin="${aisle}"]`).click(LONG); await this.p.waitForTimeout(500); await j('do'); await this.until('!!GAME.S.slip', true); await j('close');
    }
    this.done(g); await this.f.locator('.maker-page').waitFor(LONG); await this.p.waitForTimeout(2500); await this.key('shiftDoor'); await this.skip('passageSkip', 5000); await at('door'); await this.p.waitForTimeout(1500);
    for (const [s, l] of [['l', 'Α'], ['e', 'Σ'], ['j', 'Π'], ['c', 'Ι']]) { await this.key(`tile${s}`); await this.think(); await this.f.locator(`.letters [data-l="${l}"]`).click(LONG); } await this.until('GAME.S.lit', true); await this.p.waitForTimeout(900);
    for (const d of '744353') await this.key(`key${d}`); await this.key('restore'); await this.until('GAME.S.done', true); this.done(g); await this.p.waitForTimeout(1200); await this.skip('passageSkip', 5000); await at('dawn'); await this.p.waitForTimeout(3000);
  }
}
