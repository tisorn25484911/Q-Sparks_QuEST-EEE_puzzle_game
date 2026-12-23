"""What every browser test of Decoherence shares: one page, one crew, and the moves a crew can make."""
import json, os, pathlib, subprocess, sys, time
from playwright.sync_api import sync_playwright

HERE = pathlib.Path(__file__).resolve().parent
HTML = HERE.parents[3] / 'html'
SHOTS = HERE / 'shots'; SHOTS.mkdir(exist_ok=True)
ARGS = ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] if sys.platform == 'darwin' else []
# The game is silent, so nobody mistakes a noise for a clue. This counts every try to make a sound.
EARS = """(() => { window.__sounds = 0; for (const k of ['AudioContext', 'webkitAudioContext', 'Audio']) if (window[k]) window[k] = new Proxy(window[k], {construct(T, a) { window.__sounds++; return new T(...a); }});
  const play = HTMLMediaElement.prototype.play; HTMLMediaElement.prototype.play = function () { window.__sounds++; return play.call(this); }; if (window.speechSynthesis) { const s = speechSynthesis.speak.bind(speechSynthesis); speechSynthesis.speak = u => { window.__sounds++; s(u); }; } })()"""
# a game that an honest crew has brought as far as the named step
REACH = """step => { const E = ENGINE, S = E.fresh(), D = {
  store: () => { const s = S.store; E.STORE.jobs.forEach(n => { s.place[n] = E.gib(n); }); s.limit = 30; s.request = 16384; s.tests.push({place: {...s.place}, limit: 30, request: 16384, why: null}); s.passed = true; }, recipe: () => { S.store.recipe = 'plus'; S.store.tries.push('plus'); S.store.prepared = true; },
  predict: () => { S.bridge.guess = {AB: true, EA: false}; S.bridge.shown = true; }, bridge: () => { const f = [1, 0, 1, 1, 0], r = E.bridge(f); S.bridge.flips = f; S.bridge.tests.push({flips: [...f], bright: r.bright, house: r.house, agree: r.agree}); S.bridge.passed = true; },
  measure: () => { S.contrast.seen = ['x', 'y', 'p']; }, explain: () => { Object.assign(S.contrast, E.CASE.key, {isolated: true}); S.contrast.tries.push({...E.CASE.key}); }, fresh: () => { S.contrast.prepared = S.contrast.passed = true; }, run: () => { S.report.run = true; }};
  for (const k of E.STEPS) { if (k === step) break; D[k](); } S.beats = Object.keys(CONTENT.beats); S.step = step; S.phase = 'play'; S.startedAt = Date.now() - 6e5; S.left = 700; S.deadline = Date.now() + 7e5; S.freshAt = Date.now(); GAME.S = S; }"""


class Crew:
    def __init__(self, p, query='?still3d', page='decoherence.html', size=(1920, 1080), wait=True, **ctx):
        kind = self.kind = os.environ.get('BROWSER', 'chrome')   # or firefox, or webkit, which is Safari's engine. Neither has a graphics card in a test, so they play without the 3D room
        self.browser = p.chromium.launch(channel='chrome', args=ARGS) if kind == 'chrome' else getattr(p, kind).launch()
        if kind != 'chrome': query = '?no3d'
        self.ctx = self.browser.new_context(viewport={'width': size[0], 'height': size[1]}, **ctx)
        self.ctx.add_init_script(EARS); self.pg = self.ctx.new_page(); self.pg.set_default_timeout(8000); self.logs, self.net, self.fail, self.n = [], [], [], 0
        self.pg.on('console', lambda m: self.logs.append(m.text) if m.type == 'error' else None); self.pg.on('pageerror', lambda e: self.logs.append('pageerror ' + str(e)))
        self.pg.on('request', lambda r: self.net.append(r.url) if not r.url.startswith(('file:', 'data:', 'blob:')) else None)
        self.url = (HTML / page).as_uri() + query; self.pg.goto(self.url, timeout=30000)
        if wait: self.ready()

    def ready(self): self.pg.wait_for_function('typeof GAME === "object"' if 'no3d' in self.url else 'DC3D.active && DC3D.loaded', timeout=30000)
    def hear(self, words, ms=16000): self.pg.wait_for_function('w => { const c = document.querySelector("#caption"); return c && c.textContent.includes(w); }', arg=words, timeout=ms)
    def check(self, ok, what, got=None):
        self.n += 1
        if not ok: self.fail.append(what)
        print(('ok    ' if ok else 'FAIL  ') + what + ('' if ok or got is None else f'  got {got!r}'), flush=True)
    def js(self, s, a=None): return self.pg.evaluate(s, a)
    def key(self, k, **o): self.pg.click(f'[data-key="{k}"]', **o)
    def keys(self, *ks): [self.key(k) for k in ks]
    def has(self, k): return self.pg.locator(f'[data-key="{k}"]').count() > 0
    def box(self, s): self.pg.click(f'dialog[open] {s}')
    def rest(self, ms=300): self.pg.wait_for_timeout(ms)
    def until(self, s, ms=12000): self.pg.wait_for_function(s, timeout=ms)
    def esc(self): self.pg.keyboard.press('Escape'); self.rest(350)
    def text(self, s): return ' '.join(self.pg.locator(s).first.inner_text().split())
    def status(self): return self.text('#status')
    def ferry(self):
        """Is the picture on the ferry? The live scene knows. Without 3D the still that stands in for it does."""
        return self.js("DC3D.active || Object.keys(ART_MEDIA.stills).find(k => ART_MEDIA.stills[k] === (document.querySelector('#art .still:not(.off)') || {}).src)") in ('ferry', 'shore', 'face', 'dock', 'label')
    def step(self): return self.js('GAME.S.phase === "play" ? GAME.S.step : GAME.S.phase')
    def reach(self, step): self.js(f'({REACH})({json.dumps(step)})'); self.rest(500)
    def idle(self): self.until('!GAME.ui.busy && !GAME.ui.beat')
    def shot(self, name): self.pg.screenshot(path=SHOTS / f'{name}.jpg', type='jpeg', quality=85)
    def overflow(self): return self.js('[document.documentElement.scrollHeight - innerHeight, document.documentElement.scrollWidth - innerWidth]')
    def end(self):
        bad = [l for l in self.logs if 'GPU stall' not in l]; self.check(not bad, 'the page reports no errors', bad[:3]); self.check(not self.net, 'and asks the network for nothing', self.net[:3])
        self.check(self.js('window.__sounds') == 0 and self.js("document.querySelectorAll('audio, video').length") == 0, 'and makes no sound', self.js('window.__sounds'))
        self.browser.close(); print(f'{self.n - len(self.fail)} of {self.n} passed', flush=True); return len(self.fail)


def main(parts, file):
    """No argument runs every part side by side. A name runs that part alone."""
    want = [a for a in sys.argv[1:] if a in parts]
    if len(want) == 1:
        with sync_playwright() as p: sys.exit(1 if parts[want[0]](p) else 0)
    live, bad = [], 0
    for name in want or parts:
        live.append((name, time.time(), subprocess.Popen([sys.executable, file, name], stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True))); time.sleep(.5)
    for name, t, q in live:
        out = q.communicate()[0]; lines = out.strip().splitlines(); bad += q.returncode != 0
        print(f'{name}: {lines[-1] if lines else "no output"}'); show = [l for l in lines if not l.startswith('ok ')][:-1] if q.returncode else []
        print('\n'.join('   ' + l for l in show[-25:])) if show else None
    sys.exit(1 if bad else 0)
