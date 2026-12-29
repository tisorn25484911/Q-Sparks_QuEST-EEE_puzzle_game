# The inspector build: every room opens, every button of the desk works, and the props are printed from the game's own words.
# Run: python3 tests/inspector.py            the props go to tests/shots/props.pdf. The ones for the players are set in LaTeX, in players/props/
#      python3 tests/inspector.py desk       or a part by itself: desk, replays or props. They can run side by side
# Needs Playwright, pypdf and a browser with WebGL 2. Set CHROME to use an installed browser, and HTML to test a build in another folder.
import asyncio, os, pathlib, sys
from playwright.async_api import async_playwright
HERE = pathlib.Path(__file__).resolve().parent; PAGE = pathlib.Path(os.environ.get('HTML') or HERE.parents[3] / 'html') / 'cabinet-of-light-ii-inspector.html'
(HERE / 'shots').mkdir(exist_ok=True); OUT = str(HERE / 'shots') + '/desk-'; PROPS = HERE / 'shots' / 'props.pdf'
FAIL = []
def check(cond, msg):
    print(('ok   ' if cond else 'FAIL ') + msg, flush=True)
    if not cond: FAIL.append(msg)

async def fresh(b, q=''):
    ctx = await b.new_context(viewport={'width': 1640, 'height': 900}); pg = await ctx.new_page(); pg.logs = []
    pg.on('console', lambda m: pg.logs.append(f'{m.type}: {m.text}') if m.type in ('error', 'warning') else None)
    pg.on('pageerror', lambda e: pg.logs.append(f'pageerror: {e}')); pg.on('dialog', lambda d: asyncio.ensure_future(d.accept()))
    await pg.goto(PAGE.as_uri() + q); await pg.wait_for_function('typeof GAME !== "undefined" && GAME.ready === true', timeout=120000); return pg
async def press(pg, act, wait=300, **data):
    sel = f'#director [data-d="{act}"]' + ''.join(f'[data-{k}="{v}"]' for k, v in data.items()); await pg.locator(sel).first.click(); await pg.wait_for_timeout(wait)

async def desk(b):
    pg = await fresh(b, '?no3d'); js = pg.evaluate
    check(await pg.locator('#director').is_visible() and await js('GAME.S.answers'), 'the desk is open and the answers are shown')
    answers = {'dg': 'Answer 5', 'helium': 'Answer 6', 'photo': 'Answer A, upside down', 'lens': 'Answer S', 'cabinet': 'Answer 5 6 A S'}
    for v in ('letter', 'hall', 'dg', 'helium', 'photo', 'lens', 'cabinet', 'opened', 'morning', 'end', 'title'):
        await press(pg, 'jump', 500, v=v); notes = await pg.locator('.dnotes li').count(); on = await pg.locator('#director [data-d="jump"].on').get_attribute('data-v')
        text = await pg.locator('#page').inner_text() if v in answers else ''
        check(await js('GAME.S.scene') == v and on == v and notes >= 1 and answers.get(v, '') in text, f'{v} opens with {notes} notes for the organiser' + (' and its answer' if v in answers else ''))
    await press(pg, 'jump', 400, v='morning'); check(not await js('GAME.S.named') and 'T. Maes' in await pg.locator('#label').inner_text(), 'the morning begins with the label of the printer'); await press(pg, 'jump', 400, v='end'); check(await js('GAME.S.named'), 'and the ending has her name on it')
    await press(pg, 'jump', 500, v='dg'); await press(pg, 'answers'); check(await pg.locator('.answer').count() == 0, 'the answers can be hidden'); await press(pg, 'answers')
    await press(pg, 'freeze'); a = await js('GAME.S.remaining'); await pg.wait_for_timeout(900); check(await js('GAME.S.remaining') == a, 'the clock can be frozen'); await press(pg, 'freeze')
    for s, lamps in ((2400, 0), (604, 0), (304, 1), (124, 2), (4, 3)):
        await press(pg, 'clock', 200, s=s); left = await js('GAME.S.remaining'); check(s - 1.5 < left <= s and await js('GAME.S.lampsOut') == lamps, f'the clock can be set to {s // 60}:{s % 60:02d}, with {lamps} lamps out')
    await press(pg, 'reset', 500); check(await js('GAME.S.scene === "title" && GAME.S.penalty === 0'), 'the desk can be reset')
    # every moment stands on the page it is about, with the evidence it promises
    for act, data, code in (('swing', {'loose': 1}, 'GAME.S.scene === "dg.close" && !GAME.S.dg.seen && GAME.S.dg.trace[80] != null'), ('swing', {}, 'GAME.S.dg.seen && ENGINE.steady(GAME.S.dg.swept) >= ENGINE.NEED'),
                            ('tube', {'ring': 25}, 'GAME.S.scene === "helium.close" && GAME.S.helium.looked && !GAME.S.helium.seen'), ('tube', {'ring': 63}, 'GAME.S.helium.seen'),
                            ('bulb', {'light': 'lamp'}, 'GAME.S.scene === "photo.close" && ENGINE.blind(GAME.S.photo) === 0'), ('bulb', {'light': 'yard'}, 'ENGINE.blind(GAME.S.photo) === .25 && ENGINE.stepAt(GAME.S, "photo") === "photo.more"'), ('bulb', {'light': 'spark'}, 'ENGINE.blind(GAME.S.photo) === 1 && ENGINE.stepAt(GAME.S, "photo") === "photo.read"'),
                            ('glass', {'glass': 'upright'}, 'GAME.S.scene === "lens.close" && GAME.S.lens.lit && !ENGINE.glows(GAME.S) && document.querySelectorAll(".tests .off").length === 3'), ('glass', {'glass': 'first'}, 'ENGINE.glows(GAME.S) && document.querySelectorAll(".tests .fits").length === 3'),
                            ('glass', {'glass': 'second'}, 'ENGINE.glows(GAME.S) && GAME.S.lens.tests.length === 2')):
        await press(pg, act, 600, **data); check(await js(code), f'a moment is set up, {act} {data}')
        if act in ('swing', 'glass'): await pg.screenshot(path=OUT + act + '-' + '-'.join(map(str, data.values())) + '.png')
    await press(pg, 'jump', 500, v='photo'); await press(pg, 'wrong', 400); check(await js('GAME.S.penalty') == 15 and 'stays shut' in await pg.locator('#plate-status').inner_text(), 'a wrong mark can be shown'); await pg.screenshot(path=OUT + 'wrong.png')
    await press(pg, 'drawer', 400); check(await js('GAME.S.drawers.photo.open') and 'hairpin' in await pg.locator('#note').inner_text(), 'this drawer can be opened')
    await press(pg, 'three', 300); check(await js('ENGINE.found(GAME.S).length === 3 && !ENGINE.allFound(GAME.S)'), 'three drawers can be opened'); await press(pg, 'all', 300); check(await js('ENGINE.allFound(GAME.S)'), 'and all four')
    await press(pg, 'dials', 500); check(await js('GAME.S.scene === "cabinet" && GAME.S.cabinet.dials.map((d, i) => ENGINE.face(ENGINE.BENCHES[i], d)).join("") === "56AS"'), 'the right marks can be set'); await pg.screenshot(path=OUT + 'cabinet.png')
    await press(pg, 'wrong', 400); check(await js('GAME.S.cabinet.caught') == 0, 'and wrong ones tried')
    await pg.locator('#director .dhead [data-d="toggle"]').click(); check(not await pg.locator('#director').is_visible(), 'the desk can be put away'); await pg.locator('#director-tab').click(); check(await pg.locator('#director').is_visible(), 'and opened again')
    check(not pg.logs, f'no errors in the console ({pg.logs[:3]})')

async def replays(b):
    pg = await fresh(b); js = pg.evaluate; check(await js('GAME.live'), 'the picture is drawn live beside the desk')
    for act, ms, mid, lands in (('walk', 15500, 7000, 'letter'), ('opening', 10500, 5000, 'opened'), ('dawn', 5000, 1600, 'morning'), ('walk', 15500, 7000, 'letter')):
        await press(pg, act, mid); check(await js('GAME.moving'), f'{act} plays'); await pg.screenshot(path=OUT + act + '.png'); await pg.wait_for_timeout(ms - mid)
        check(await js('GAME.S.scene') == lands and not await js('GAME.moving') and await js('CABINET3D.picture().dark') < .01, f'{act} lands on {lands}')
    await press(pg, 'label', 4000); check(await js('GAME.S.named && GAME.S.scene === "morning"') and 'Élise Maes' in await pg.locator('#label').inner_text(), 'the label is changed'); await pg.screenshot(path=OUT + 'label.png')
    await press(pg, 'jump', 1500, v='end'); await press(pg, 'jump', 1500, v='hall'); await pg.wait_for_timeout(2500); check(await js('CABINET3D.name()') == 'hall' and await js('GAME.S.done') is False, 'from the morning the desk leads back into the night')
    await press(pg, 'walk', 1800); await press(pg, 'jump', 3500, v='photo'); check(await js('GAME.S.scene === "photo" && !GAME.moving && CABINET3D.name() === "photo"'), 'a passage can be left in the middle')
    check(not pg.logs, f'no errors in the console ({pg.logs[:3]})')

async def props(b):
    from pypdf import PdfReader
    pg = await fresh(b, '?no3d'); await pg.evaluate('DIRECTOR.buildPrint()'); await pg.wait_for_timeout(500)
    await pg.pdf(path=str(PROPS), format='A4', print_background=True, prefer_css_page_size=True); pages = [(p.extract_text() or '').replace('\n', ' ') for p in PdfReader(str(PROPS)).pages]
    want = ['letter from Élise Maes', 'label from the printer', 'Pages from her notebook', 'new strip']
    check(len(pages) == 4 and all(w in p for w, p in zip(want, pages)), f'four props on four pages ({len(pages)})'); body = ' '.join(pages)
    check(not any(w in body for w in ('Answer', '5 6 A S', 'mark 5', 'mark 6')), 'no page gives a mark away'); check(all(w in pages[2] for w in ('pencil', 'three times', 'hairpin', 'crossed out')), 'the four pages of her notebook are on the sheet for the organiser')
    check('T. Maes' in pages[1] and 'Élise' not in pages[1], 'the label still names T. Maes'); check(not pg.logs, f'no errors in the console ({pg.logs[:3]})')

PARTS = {'desk': desk, 'replays': replays, 'props': props}
async def main(names):
    async with async_playwright() as pw:
        b = await pw.chromium.launch(executable_path=os.environ.get('CHROME') or None, args=['--use-angle=metal'] if sys.platform == 'darwin' else [])
        for n in names: print(f'--- {n}'); await PARTS[n](b)
        await b.close()
    print(f'{len(FAIL)} failed' if FAIL else 'all passed'); sys.exit(1 if FAIL else 0)
asyncio.run(main(sys.argv[1:] or list(PARTS)))
