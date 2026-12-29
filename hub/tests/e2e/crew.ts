import { existsSync, readFileSync } from 'node:fs';
import { expect, type Browser, type BrowserContextOptions, type FrameLocator, type Page } from '@playwright/test';
export const settings = () => JSON.parse(readFileSync('.local/settings.json', 'utf8')) as { code: string };
/** A host at the desk. The session is kept for the next test. */
export async function hostPage(browser: Browser, more: BrowserContextOptions = {}) {
  const kept = '.local/host-session.json', code = process.env.HUB_HOST_CODE ?? settings().code, ctx = await browser.newContext({ ...(existsSync(kept) ? { storageState: kept } : {}), ...more }), h = await ctx.newPage();
  await h.goto('/host'); await h.getByRole('button', { name: /Open a new room|Go in/ }).waitFor();
  if (await h.getByLabel('Hosting code').count()) { await h.getByLabel('Hosting code').fill(code); await h.getByRole('button', { name: 'Go in' }).click(); await h.getByRole('button', { name: 'Open a new room' }).waitFor(); await ctx.storageState({ path: kept }); }
  return h;
}
/** A laptop without 3D. The page shows its pictures instead. */
export const FLAT = () => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, k: string, ...a: unknown[]) { return /webgl/.test(k) ? null : (g as any).call(this, k, ...a); } as never; };
export const ERA = { 'cabinet-of-light': 'The Cabinet of Light I', 'cabinet-of-light-ii': 'The Cabinet of Light II', decoherence: 'Decoherence', 'lost-city': 'The Lost City' };
export type Game = keyof typeof ERA;
/** A crew at one laptop. Every click is a real one. */
export class Crew {
  faults: string[] = []; f: FrameLocator;
  constructor(public p: Page) { this.f = p.frameLocator('iframe'); p.on('pageerror', e => this.faults.push(e.message)); }
  static async explore(b: Browser, name: string) { const c = new Crew(await (await b.newContext()).newPage()); await c.p.goto('/explore'); await c.p.getByLabel('What shall we call you?').fill(name); await c.p.getByRole('button', { name: 'Begin' }).click(); await c.p.waitForURL('**/terminal'); return c; }
  door(g: Game) { return this.p.locator(`.door[data-era="${g}"]`); }
  async enter(g: Game) { await this.door(g).locator('.btn.primary').click(); await this.p.waitForURL(`**/play/${g}`); const go = this.p.getByRole('button', { name: 'Go in' }); await go.click({ timeout: 60_000 }); await expect(this.p.locator('.briefing')).toHaveCount(0); }
  /** Leaves a story. Only one that is still open asks first, and the page may hear of its clock just as somebody presses the button, so what counts is what comes after the click. */
  async back() { await this.p.getByRole('button', { name: /Save and return|Back to the stories/ }).first().click(); const sure = this.p.locator('dialog.panel .btn.primary'); await Promise.race([sure.waitFor(), this.p.waitForURL(/\/(terminal|results\/)/)]); if (await sure.count()) await sure.click(); }
  async js<T>(fn: string): Promise<T> { const f = this.p.frames().find(x => x.url().includes('/scene/')); return f!.evaluate(fn) as Promise<T>; }
  async key(...ks: string[]) { for (const k of ks) await this.f.locator(`[data-key="${k}"]`).first().click({ timeout: 20_000 }); }
}
