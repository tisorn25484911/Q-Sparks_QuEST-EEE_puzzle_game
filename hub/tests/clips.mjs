// Records the silent clips of real play that stand on the description pages.
//
//   HUB_URL=http://localhost:3100 node tests/clips.mjs [story ...]
//
// It needs a hub that runs on this computer, Google Chrome and ffmpeg. A real browser plays, and a drawn pointer shows where the hand is.
// Each clip goes to media/play as an mp4 and a still, and npm run games takes them from there.
//
//   Strangers see these clips before they play. A crew in a clip may try things and go wrong, and it must never find anything out.
//   What has to be solved on the way to a scene is solved while nothing is recorded.
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const HUB = process.env.HUB_URL ?? 'http://localhost:3100', OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), '../media/play'), W = 1280, H = 720, BAR = 51, SHARP = 1.5, FPS = 30, WIDE = 1600, MIX = 0.35;
const sleep = ms => new Promise(r => setTimeout(r, ms)), soft = t => t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2;
const run = (...a) => { const r = spawnSync('ffmpeg', ['-v', 'error', '-y', ...a], { encoding: 'utf8' }); if (r.status) throw new Error(r.stderr || 'ffmpeg is missing'); };
const ARROW = '<svg width="27" height="40" viewBox="0 0 27 40"><path d="M2 2v29.5l7.2-6.6 4.9 11.6 5-2.1-4.9-11.4h9.8z" fill="#fff" stroke="#11161a" stroke-width="2.2" stroke-linejoin="round"/></svg>';

/** One browser in one story, with a hand that moves like a hand. */
class Take {
  static async open(browser, game) {
    const t = new Take(), c = await browser.newContext({ viewport: { width: W * SHARP, height: Math.ceil((H + BAR) * SHARP) } }), p = await c.newPage(); Object.assign(t, { c, p, game, at: [W * 0.55, H * 0.62], parts: [], dir: mkdtempSync(path.join(tmpdir(), 'clip-')) });
    await p.goto(`${HUB}/explore`); await p.getByLabel('What shall we call you?').fill('Camera'); await p.getByRole('button', { name: 'Begin' }).click(); await p.waitForURL('**/terminal');
    await p.locator(`.door[data-era="${game}"] .btn.primary`).click(); await p.waitForURL('**/play/**');
    // the game lays itself out for a small laptop and is drawn larger, so that its letters stay sharp. The mouse has to count in the larger size
    await (await c.newCDPSession(p)).send('Emulation.setDeviceMetricsOverride', { width: W, height: H + BAR, deviceScaleFactor: SHARP, mobile: false, scale: SHARP, dontSetVisibleSize: true });
    const go = p.getByRole('button', { name: 'Go in' }); await go.waitFor({ timeout: 60_000 }); await go.evaluate(b => b.click()); await p.locator('.briefing').waitFor({ state: 'detached' });
    t.f = p.frameLocator('iframe'); const box = await p.locator('iframe').boundingBox(); if (Math.round(box.y) !== BAR) throw new Error(`the bar over the game is ${box.y} high and not ${BAR}`);
    await p.addStyleTag({ content: 'nextjs-portal { display: none; } #hand { position: fixed; z-index: 2147483647; left: -2px; top: -2px; pointer-events: none; filter: drop-shadow(0 2px 3px rgba(0, 0, 0, .45)); } #hand svg { transition: scale .09s; transform-origin: 0 0; } #hand.down svg { scale: .84; }' });
    await p.evaluate(arrow => {
      const h = document.createElement('div'), f = document.querySelector('iframe'); h.id = 'hand'; h.innerHTML = arrow; document.body.append(h);
      for (const [w, from] of [[window, () => ({ left: 0, top: 0 })], [f.contentWindow, () => f.getBoundingClientRect()]]) { w.addEventListener('pointermove', e => { const b = from(); h.style.transform = `translate(${e.clientX + b.left}px, ${e.clientY + b.top}px)`; }, true); w.addEventListener('pointerdown', () => h.classList.add('down'), true); w.addEventListener('pointerup', () => h.classList.remove('down'), true); }
    }, ARROW);
    await p.mouse.move(t.at[0] * SHARP, t.at[1] * SHARP); return t;
  }
  js(what) { return this.p.frames().find(x => x.url().includes('/scene/')).evaluate(what); }
  key(k) { return this.f.locator(`[data-key="${k}"]`).first(); }
  async middle(what, dx = 0.5, dy = 0.5) { if (Array.isArray(what)) return what; const b = await (typeof what === 'string' ? this.key(what) : what).boundingBox(); return [b.x + b.width * dx, b.y + b.height * dy]; }
  async to(what, ms = 620, dx, dy) { const [x0, y0] = this.at, [x, y] = await this.middle(what, dx, dy), from = Date.now(); for (let t = 0; t < 1;) { t = Math.min(1, (Date.now() - from) / ms); const k = soft(t); await this.p.mouse.move((x0 + (x - x0) * k) * SHARP, (y0 + (y - y0) * k - Math.sin(Math.PI * k) * 9) * SHARP); await sleep(7); } this.at = [x, y]; }
  async click(what, ms) { await this.to(what, ms); await sleep(110); await this.p.mouse.down(); await sleep(90); await this.p.mouse.up(); }
  async drag(from, to, ms = 900) { await this.to(from, 560); await sleep(90); await this.p.mouse.down(); await sleep(90); await this.to(to, ms); await sleep(90); await this.p.mouse.up(); }
  /** Moves a slider by its knob. */
  async slide(k, to, ms = 1500) { const s = this.f.locator(`[data-slide="${k}"]`), [lo, hi, v] = await s.evaluate(e => [+e.min, +e.max, +e.value]), b = await s.boundingBox(), knob = 20, x = n => b.x + knob / 2 + (b.width - knob) * (n - lo) / (hi - lo), y = b.y + b.height / 2; await this.drag([x(v), y], [x(to), y], ms); }
  /** Presses without a hand, while nothing is recorded. */
  async quick(...ks) { for (const k of ks) { await this.key(k).waitFor({ timeout: 20_000 }); await this.key(k).evaluate(b => b.click()); await sleep(250); } }
  async skip() { await sleep(700); if (await this.key('skip').count()) await this.quick('skip'); await this.still(); }
  async until(what, want = true, ms = 30_000) { for (const end = Date.now() + ms; ;) { if (await this.js(what).catch(() => undefined) === want) return; if (Date.now() > end) throw new Error(`${what} never became ${want}`); await sleep(120); } }
  async still() { await sleep(400); await this.until('!!GAME.moving', false); }
  /** Everything that happens inside is part of the clip. */
  async film(what) {
    const s = await this.c.newCDPSession(this.p), got = []; s.on('Page.screencastFrame', e => { got.push([e.metadata.timestamp, e.data]); s.send('Page.screencastFrameAck', { sessionId: e.sessionId }).catch(() => {}); });
    await s.send('Page.startScreencast', { format: 'jpeg', quality: 95, maxWidth: W * SHARP, maxHeight: Math.ceil((H + BAR) * SHARP) }); await what(); await sleep(60); const end = Date.now() / 1000; await s.send('Page.stopScreencast'); await s.detach();
    const n = this.parts.length, list = []; got.forEach(([, d], i) => writeFileSync(path.join(this.dir, `${n}-${i}.jpg`), Buffer.from(d, 'base64')));
    got.forEach(([t], i) => list.push(`file '${n}-${i}.jpg'`, `duration ${Math.max(0.001, (got[i + 1]?.[0] ?? end) - t).toFixed(4)}`)); list.push(`file '${n}-${got.length - 1}.jpg'`); writeFileSync(path.join(this.dir, `${n}.txt`), list.join('\n'));
    const out = path.join(this.dir, `${n}.mkv`); run('-f', 'concat', '-safe', '0', '-i', path.join(this.dir, `${n}.txt`), '-vf', `fps=${FPS},crop=${W * SHARP}:${H * SHARP}:0:${Math.round(BAR * SHARP)},scale=${WIDE}:-2:flags=lanczos,format=yuv420p`, '-c:v', 'libx264', '-crf', '8', '-preset', 'veryfast', out);
    const length = +spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', out], { encoding: 'utf8' }).stdout; this.parts.push({ out, length }); console.log(`  ${got.length} pictures in ${length.toFixed(1)} s`);
  }
  /** Joins the parts, each one melting into the next, and begins and ends in the dark so that the clip can go round. */
  async done(still) {
    mkdirSync(OUT, { recursive: true }); const to = path.join(OUT, `${this.game}.mp4`), files = this.parts.flatMap(x => ['-i', x.out]); let from = '[0:v]', at = 0, g = '';
    this.parts.forEach((x, i) => { if (i) { at -= MIX; g += `${from}[${i}:v]xfade=transition=fade:duration=${MIX}:offset=${at.toFixed(3)}[m${i}];`; from = `[m${i}]`; } at += x.length; });
    run(...files, '-filter_complex', `${g}${from}fade=t=in:st=0:d=0.3,fade=t=out:st=${(at - 0.5).toFixed(3)}:d=0.5[v]`, '-map', '[v]', '-c:v', 'libx264', '-profile:v', 'high', '-preset', 'slow', '-crf', '25', '-tune', 'animation', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-map_metadata', '-1', '-an', to);
    run('-ss', String(still), '-i', to, '-frames:v', '1', '-q:v', '3', '-map_metadata', '-1', path.join(OUT, `${this.game}.jpg`)); console.log(`${this.game}: ${at.toFixed(1)} s`); rmSync(this.dir, { recursive: true, force: true }); await this.c.close();
  }
}

const WAYS = {
  // a tube is lit, and then a lamp is turned up that does nothing at all
  async 'cabinet-of-light'(t) {
    await t.quick('begin'); await t.skip(); await t.quick('enter'); await sleep(900); await t.still(); await sleep(900);
    await t.film(async () => { await sleep(900); await t.click('pin-tubes', 800); await sleep(300); await t.still(); await sleep(500); await t.click('pin-coil', 700); await sleep(1700); });
    await t.quick('room-plate'); await t.still(); await t.to([W * 0.5, H * 0.72], 50);
    await t.film(async () => { await sleep(700); await t.slide('bright', 92, 1900); await sleep(500); await t.to('pin-meter', 700, 0.5, 1.6); await sleep(1500); }); return 5.9;
  },
  // somebody draws a glass, lights the lantern, and the window stays dark
  async 'cabinet-of-light-ii'(t) {
    await t.quick('begin'); await t.skip(); await t.quick('enter'); await sleep(900); await t.still(); await sleep(900);
    await t.film(async () => { await sleep(900); await t.click('pin-lens', 800); await sleep(300); await t.still(); await sleep(600); });
    await t.film(async () => { await t.click('tab-corners', 600); await sleep(500); await t.click('new', 600); await sleep(900); await t.click('light', 700); await sleep(4200); }); return 9.6;
  },
  // the laboratory, two guesses about its memory, and the five switches of the bridge
  async decoherence(t) {
    const idle = async () => { await t.until('GAME.ui.beat ? "beat" : GAME.ui.busy || "free"', 'free'); await sleep(700); }, esc = async () => { await t.p.keyboard.press('Escape'); await idle(); };
    await sleep(1500); await t.film(async () => { await sleep(900); await t.click('take', 800); await sleep(4600); }); await esc();
    await t.film(async () => { await sleep(500); await t.drag('job28', 'stop4', 800); await sleep(300); await t.drag('job31', 'stop16', 900); await sleep(900); });
    for (const [j, s] of [[28, 4], [29, 8], [30, 16], [31, 32], [32, 64]]) await t.quick(`job${j}`, `stop${s}`);
    await t.quick('limit30', 'request16384', 'testStore'); await idle(); await t.quick('big', 'recipeplus', 'prepare'); await idle(); await t.quick('go'); await sleep(600); await esc(); await t.quick('g1AB', 'g0EA', 'show'); await idle(); await t.quick('go'); await sleep(900); await t.to([W * 0.5, H * 0.9], 50);
    await t.film(async () => { await sleep(500); await t.click('f11', 600); await sleep(350); await t.click('f30', 600); await sleep(350); await t.click('f41', 500); await sleep(400); await t.to('testBridge', 700); await sleep(900); }); return 1;
  },
  // down through the cloud, and then four molecules under the city
  async 'lost-city'(t) {
    await sleep(1200); await t.film(async () => { await sleep(500); await t.quick('begin'); await t.to([W * 0.62, H * 0.7], 900); await sleep(3600); });
    await t.until('GAME.S.scene', 'lab', 40_000); await sleep(3500);
    await t.film(async () => { await sleep(700); await t.click('tray1', 700); await sleep(900); await t.click('tray2', 600); await sleep(900); }); return 1;
  }
};

const which = process.argv.slice(2), browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal', '--enable-gpu', '--hide-scrollbars'] });
try { for (const [game, way] of Object.entries(WAYS)) if (!which.length || which.includes(game)) { const t = await Take.open(browser, game); await t.done(await way(t)); } } finally { await browser.close(); }
