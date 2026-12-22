"""Screen captures from the end of the mission and the hint window, for the edition 3.1 decks.

Player captures: the hint window as a crew first opens it and with a red warning, a run's red warning when it would pass zero, the empty
alphabet, a letter being chosen, the lintel with no letters, and the dead keypad. Coordinator captures from the player
page: a hint window with one hint and one red warning, the question before a run past zero, and the final report with
its overtime. From the inspector: the keypad with 744353 and the
maker's record. Run after shots31.py; it updates boxes.json and dims.json.
"""
import asyncio, os, json, pathlib
from playwright.async_api import async_playwright
from PIL import Image
DIST = (pathlib.Path(__file__).resolve().parents[5] / 'html').as_uri() + '/'
OUT = pathlib.Path(__file__).resolve().parent / 'img'
BOX = json.loads((OUT / 'boxes.json').read_text())

PARTS = '''([sel, parts]) => {
  const root = document.querySelector(sel).getBoundingClientRect(), out = {W: root.width, H: root.height};
  for (const [k, q] of Object.entries(parts)) {
    const [css, idx] = Array.isArray(q) ? q : [q, 0];
    const n = document.querySelectorAll(css)[idx]; if (!n) { out[k] = null; continue; }
    const r = n.getBoundingClientRect(); out[k] = [r.left - root.left, r.top - root.top, r.width, r.height];
  }
  return out; }'''


async def shot(page, sel, name, parts=None):
    await page.evaluate('document.activeElement && document.activeElement.blur()'); await page.wait_for_timeout(80)
    await page.locator(sel).first.screenshot(path=str(OUT / f'{name}.png'))
    if parts is not None:
        BOX[name] = await page.evaluate(PARTS, [sel, parts])


async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=os.environ.get('CHROME') or None, args=['--no-sandbox'])
        pg = await b.new_page(viewport={'width': 1440, 'height': 900}, device_scale_factor=2)
        await pg.goto(DIST + 'marble-gate.html?no3d'); await pg.evaluate('localStorage.clear()'); await pg.reload(); await pg.wait_for_timeout(500)
        await pg.add_style_tag(content='*{transition:none!important;animation:none!important}')
        # the hint window, opened for the first time in the laboratory
        await pg.evaluate('GAME.S.started = true; GAME.go("lab")'); await pg.wait_for_timeout(400)
        await pg.evaluate('GAME.ACT.hint()'); await pg.wait_for_timeout(400)
        await shot(pg, '#modal', 'p_hint')
        await pg.keyboard.press('Escape'); await pg.wait_for_timeout(200)
        # for the crew deck, a red warning that gives nothing away: sample A set on the wrong framework
        await pg.evaluate('GAME.S.frozen = true; GAME.S.remaining = 2400; GAME.S.fw[0] = "B"; GAME.render()'); await pg.wait_for_timeout(300)
        await pg.evaluate('GAME.ACT.hint()'); await pg.wait_for_timeout(300)
        await pg.evaluate('document.querySelector(\'#modal [data-h="take"]\').click()'); await pg.wait_for_timeout(400)
        await shot(pg, '#modal', 'p_hint_warn')
        await pg.keyboard.press('Escape'); await pg.wait_for_timeout(200)
        await pg.evaluate('localStorage.clear(); GAME.S = GAME.fresh(); GAME.S.started = true; GAME.go("lab")'); await pg.wait_for_timeout(400)
        # a hint window that has given one hint and then a red warning: surveys read, then the lamps set to 100010
        await pg.evaluate('(() => { const S = GAME.S; S.frozen = true; S.remaining = 2400; GAME.M.forEach((f, i) => { S.fw[i] = f.id; S.cpl[i] = f.mask.slice(); }); S.svc[0] = "quantum"; GAME.render(); })()'); await pg.wait_for_timeout(300)
        await pg.evaluate('GAME.ACT.hint()'); await pg.wait_for_timeout(300)
        await pg.evaluate('document.querySelector(\'#modal [data-h="take"]\').click()'); await pg.wait_for_timeout(300)
        await pg.keyboard.press('Escape'); await pg.wait_for_timeout(200)
        await pg.evaluate('GAME.S.lamps = [1, 0, 0, 0, 1, 0]; GAME.render()'); await pg.wait_for_timeout(200)
        await pg.evaluate('GAME.ACT.hint()'); await pg.wait_for_timeout(300)
        await pg.evaluate('document.querySelector(\'#modal [data-h="take"]\').click()'); await pg.wait_for_timeout(400)
        await shot(pg, '#modal', 'c_hint_warn')
        await pg.keyboard.press('Escape'); await pg.wait_for_timeout(200)
        # time past zero: sample A on the estimator at 31 qubits (32 s) with 20 s left, its cost line, the question, the report
        await pg.evaluate('(() => { const S = GAME.S; S.lamps = [0, 0, 1, 0, 0, 1]; S.qpe = true; S.prep[0] = DATA.encoding.samples.A.average; S.qubits[0] = 31; S.tray = 0; S.remaining = 20; GAME.render(); })()'); await pg.wait_for_timeout(400)
        await shot(pg, '.instrument fieldset:has(#bench-qcost)', 'p_overrun')
        await pg.evaluate('document.querySelector(\'[data-act="run"]\').click()'); await pg.wait_for_timeout(400)
        await shot(pg, '#modal', 'c_confirm_past')
        await pg.evaluate('document.querySelector(\'#modal [data-c="yes"]\').click()'); await pg.wait_for_timeout(300)
        await pg.evaluate('GAME.JOB.end(); GAME.JOB.stop()'); await pg.wait_for_timeout(300)
        await pg.evaluate('(() => { const G = GAME, S = G.S; S.gate = true; S.slip = {ok: true, kind: "found", via: "grover", address: G.E.ADDRESS, words: G.E.trueWords(), reg: 40, turns: 823549}; S.lit = true; S.done = true; S.finished = {used: G.SHIFT - S.remaining, at: Date.now()}; G.go("dawn"); })()'); await pg.wait_for_timeout(700)
        await shot(pg, '.dawn .report', 'c_report_over')
        await pg.evaluate('localStorage.clear(); GAME.S = GAME.fresh(); GAME.S.started = true; GAME.go("lab")'); await pg.wait_for_timeout(400)
        # the inner door with the maker's record found: empty alphabet, dark lintel, dead keypad
        await pg.evaluate('GAME.S.gate = true; GAME.S.slip = {ok: true, kind: "found", via: "grover", address: GAME.E.ADDRESS, words: GAME.E.trueWords(), reg: 40, turns: 823549}; GAME.S.notebook = {}; GAME.S.lit = false; GAME.S.pin = ""; GAME.go("door")'); await pg.wait_for_timeout(500)
        await shot(pg, '.alphabet', 'p_alphabet', {'tiles': '.alphabet .tiles'})
        await shot(pg, '.lintel', 'p_lintel', {f's{k + 1}': ['.lintel-signs > *', k] for k in range(5)})
        await pg.evaluate('GAME.ACT.tile({s: "a"})'); await pg.wait_for_timeout(400)
        await shot(pg, '#modal', 'p_picker')
        await pg.keyboard.press('Escape'); await pg.wait_for_timeout(200)
        await pg.evaluate('document.querySelector(\'[data-act="key"][data-v="7"]\').click()'); await pg.wait_for_timeout(200)
        await shot(pg, '.keypad', 'p_keypad')
        ip = await b.new_page(viewport={'width': 1600, 'height': 900}, device_scale_factor=2)
        await ip.goto(DIST + 'marble-gate-inspector.html?no3d'); await ip.evaluate('localStorage.clear()'); await ip.reload(); await ip.wait_for_timeout(500)
        await ip.add_style_tag(content='*{transition:none!important;animation:none!important}')
        await ip.evaluate('document.querySelector(\'[data-d="jump"][data-v="door"]\').click()'); await ip.wait_for_timeout(400)
        await ip.evaluate('document.querySelector(\'[data-d="answers"]\').click()'); await ip.wait_for_timeout(300)
        for k in '744353':
            await ip.evaluate(f'document.querySelector(\'[data-act="key"][data-v="{k}"]\').click()'); await ip.wait_for_timeout(40)
        await shot(ip, '.keypad', 'c_keypad')
        # the maker's record, as the archive returns it
        await ip.evaluate('document.querySelector(\'[data-d="goodRecord"]\').click()'); await ip.wait_for_timeout(300)
        await ip.evaluate('GAME.go("chamber")'); await ip.wait_for_timeout(500)
        await shot(ip, '.archive .slip', 'c_record')
        await b.close()
    (OUT / 'boxes.json').write_text(json.dumps(BOX, indent=1))
    dims = json.loads((OUT / 'dims.json').read_text())
    for n in ['p_keypad', 'c_keypad', 'p_lintel']:
        im = Image.open(OUT / f'{n}.png').convert('RGB'); im.save(OUT / f'{n}.jpg', quality=90); (OUT / f'{n}.png').unlink()
        dims[f'{n}.jpg'] = list(im.size); print(n, im.size)
    for n in ['p_hint', 'p_hint_warn', 'p_alphabet', 'p_picker', 'c_record', 'c_hint_warn', 'p_overrun', 'c_confirm_past', 'c_report_over']:
        im = Image.open(OUT / f'{n}.png'); dims[f'{n}.png'] = list(im.size); print(n, im.size)
    (OUT / 'dims.json').write_text(json.dumps(dims, indent=1))
    lb = BOX['p_lintel']
    print('lintel sign centres', [round((lb[f's{k}'][0] + lb[f's{k}'][2] / 2) / lb['W'], 4) for k in range(1, 6)],
          'bottoms', [round((lb[f's{k}'][1] + lb[f's{k}'][3]) / lb['H'], 3) for k in range(1, 6)])
asyncio.run(main())
