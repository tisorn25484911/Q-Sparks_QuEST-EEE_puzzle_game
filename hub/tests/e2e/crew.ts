import { existsSync, readFileSync } from 'node:fs';
import { expect, type Browser, type BrowserContextOptions, type FrameLocator, type Page } from '@playwright/test';
export const settings = () => JSON.parse(readFileSync('.local/settings.json', 'utf8')) as { code: string; host: string };
/** A host who is signed in. The session is kept for the next test, because the server sends only a few codes in ten minutes. */
export async function hostPage(browser: Browser, more: BrowserContextOptions = {}) {
  const kept = '.local/host-session.json', { code, host } = settings(), ctx = await browser.newContext({ ...(existsSync(kept) ? { storageState: kept } : {}), ...more }), h = await ctx.newPage();
  await h.goto('/host'); await h.getByRole('button', { name: /Open a new room|Send me a code/ }).waitFor();
  if (await h.getByLabel('Email address').count()) { await h.getByLabel('Email address').fill(host); await h.getByRole('button', { name: 'Send me a code' }).click(); await h.getByLabel('The code we sent').fill(code); await h.getByRole('button', { name: 'Sign in' }).click(); await h.getByRole('button', { name: 'Open a new room' }).waitFor(); await ctx.storageState({ path: kept }); }
  return h;
}
export const ERA = { 'cabinet-of-light': 'The Cabinet of Light', decoherence: 'Decoherence', 'lost-city': 'The Lost City' };
export type Game = keyof typeof ERA;
/** A crew at one laptop. Every click is a real one. */
export class Crew {
  faults: string[] = []; f: FrameLocator;
  constructor(public p: Page) { this.f = p.frameLocator('iframe'); p.on('pageerror', e => this.faults.push(e.message)); }
  static async explore(b: Browser, name: string) { const c = new Crew(await (await b.newContext()).newPage()); await c.p.goto('/explore'); await c.p.getByLabel('What shall we call you?').fill(name); await c.p.getByRole('button', { name: 'Begin' }).click(); await c.p.waitForURL('**/terminal'); return c; }
  door(g: Game) { return this.p.locator(`.door[data-era="${g}"]`); }
  async enter(g: Game) { await this.door(g).locator('.btn.primary').click(); await this.p.waitForURL(`**/play/${g}`); const go = this.p.getByRole('button', { name: 'Go in' }); await go.click({ timeout: 60_000 }); await expect(this.p.locator('.briefing')).toHaveCount(0); }
  /** Leaves a story. Only one that is still open asks first. */
  async back() { const b = this.p.getByRole('button', { name: /Save and return|Back to the stories/ }).first(), over = /Back to the/.test(await b.innerText()); await b.click(); if (!over) await this.p.locator('dialog.panel .btn.primary').click(); }
  async js<T>(fn: string): Promise<T> { const f = this.p.frames().find(x => x.url().includes('/scene/')); return f!.evaluate(fn) as Promise<T>; }
  async key(...ks: string[]) { for (const k of ks) await this.f.locator(`[data-key="${k}"]`).first().click({ timeout: 20_000 }); }
}
