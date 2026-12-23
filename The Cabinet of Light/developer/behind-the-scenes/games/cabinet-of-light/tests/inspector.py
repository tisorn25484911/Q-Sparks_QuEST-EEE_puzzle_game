# The inspector build: every room opens, every button of the desk works, and the props are printed from the game's own data.
# Run: python3 tests/inspector.py            writes players/props/cabinet-of-light-props.pdf as well
#      python3 tests/inspector.py desk       or a part by itself: desk, replays or props. They can run side by side
# Needs Playwright, pypdf and a browser with WebGL 2. Set CHROME to use an installed browser.
import asyncio, os, pathlib, sys
from playwright.async_api import async_playwright
HERE = pathlib.Path(__file__).resolve().parent; PAGE = HERE.parents[3] / 'html' / 'cabinet-of-light-inspector.html'; PROPS = HERE.parents[4] / 'players' / 'props' / 'cabinet-of-light-props.pdf'
(HERE / 'shots').mkdir(exist_ok=True); OUT = str(HERE / 'shots') + '/v10_desk-'
FAIL = []
def check(cond, msg):
    print(('ok   ' if cond else 'FAIL ') + msg, flush=True)
    if not cond: FAIL.append(msg)

async def fresh(b, q=''):
    ctx = await b.new_context(viewport={'width': 1640, 'height': 900}); pg = await ctx.new_page(); pg.logs = []
    pg.on('console', lambda m: pg.logs.append(f'{m.type}: {m.text}') if m.type in ('error', 'warning') else None)
    pg.on('pageerror', lambda e: pg.logs.append(f'pageerror: {e}')); pg.on('dialog', lambda d: asyncio.ensure_future(d.accept()))
    await pg.goto(PAGE.as_uri() + q); await pg.wait_for_function('typeof GAME !== "undefined" && GAME.ready === true', timeout=60000); return pg
async def press(pg, act, wait=300, **data):
    sel = f'#director [data-d="{act}"]' + ''.join(f'[data-{k}="{v}"]' for k, v in data.items()); await pg.locator(sel).first.click(); await pg.wait_for_timeout(wait)

async def desk(b):
    pg = await fresh(b, '?no3d'); js = pg.evaluate
    check(await pg.locator('#director').is_visible() and await js('GAME.S.answers'), 'the desk is open and the answers are shown')
    answers = {'tubes': '2, helium', 'filters': 'Answer 8', 'plate': 'Answer 4, the green frame', 'slits': 'Answer 5', 'cabinet': 'Answer 4 2 8 5'}
    for v in ('letter', 'hall', 'tubes', 'filters', 'plate', 'slits', 'cabinet', 'opened', 'morning', 'end', 'title'):
        await press(pg, 'jump', 500, v=v); notes = await pg.locator('.dnotes li').count(); on = await pg.locator(f'#director [data-d="jump"].on').get_attribute('data-v')
        text = await pg.locator('#page').inner_text() if v in answers else ''
        check(await js('GAME.S.scene') == v and on == v and notes >= 1 and answers.get(v, '') in text, f'{v} opens with {notes} notes for the organiser' + (' and its answer' if v in answers else ''))
    await press(pg, 'jump', 500, v='tubes'); await press(pg, 'answers'); check(await pg.locator('.answer').count() == 0, 'the answers can be hidden'); await press(pg, 'answers')
    await press(pg, 'freeze'); a = await js('GAME.S.remaining'); await pg.wait_for_timeout(900); check(await js('GAME.S.remaining') == a, 'the clock can be frozen'); await press(pg, 'freeze')
    for s, lamps in ((900, 0), (604, 0), (304, 1), (124, 2), (4, 3)):
        await press(pg, 'clock', 200, s=s); left = await js('GAME.S.remaining'); check(s - 1.5 < left <= s and await js('GAME.S.lampsOut') == lamps, f'the clock can be set to {s // 60}:{s % 60:02d}, with {lamps} lamps out')
    await press(pg, 'reset', 500); check(await js('GAME.S.scene === "title" && GAME.S.penalty === 0'), 'the desk can be reset')
    # every moment stands on the page it is about, with the evidence it promises
    for act, data, code in (('tube', {'open': 8}, 'GAME.S.scene === "tubes.close" && GAME.S.tubes.looked && !GAME.S.tubes.seen'), ('tube', {'open': 2}, 'GAME.S.tubes.seen'), ('window', {'turn': 15}, 'GAME.S.scene === "filters.close" && GAME.S.filters.best < .5'),
                            ('window', {'turn': 45}, 'GAME.S.filters.best > .99'), ('plate', {'filter': 'green', 'bright': 5}, 'GAME.S.scene === "plate.close" && ENGINE.current(GAME.S.plate) < .2'), ('plate', {'filter': 'green', 'bright': 100}, 'ENGINE.current(GAME.S.plate) === 2.4'),
                            ('plate', {'filter': 'yellow'}, 'ENGINE.current(GAME.S.plate) === 0 && GAME.S.plate.seen')):
        await press(pg, act, 500, **data); check(await js(code), f'a moment is set up, {act} {data}')
    for lamp, low, high in ((0, .7, 1.1), (1, .4, .85), (2, .2, .6), (3, -.1, .2)):
        await press(pg, 'bands', 3200, lamp=lamp); c = await js('GAME.screen.contrast'); check(low < c < high and await js('GAME.S.scene') == 'slits.close', f'the slits with the lamp at {lamp}, contrast {c:.2f}')
    await press(pg, 'bands', 3200, one=1); check(await js('GAME.screen.contrast') < .3 and not await js('GAME.S.slits.b'), 'one slit alone draws no bands')
    await press(pg, 'jump', 500, v='plate'); await press(pg, 'wrong', 400); check(await js('GAME.S.penalty') == 15 and 'stays shut' in await pg.locator('#plate-status').inner_text(), 'a wrong number can be shown'); await pg.screenshot(path=OUT + 'wrong.png')
    await press(pg, 'drawer', 400); check(await js('GAME.S.drawers.plate.open') and 'cradle' in await pg.locator('#note').inner_text(), 'this drawer can be opened')
    await press(pg, 'three', 300); check(await js('ENGINE.threeFound(GAME.S) && !ENGINE.allFound(GAME.S)'), 'three drawers can be opened'); await press(pg, 'all', 300); check(await js('ENGINE.allFound(GAME.S)'), 'and all four')
    await press(pg, 'dials', 500); check(await js('GAME.S.scene === "cabinet" && GAME.S.cabinet.dials.join("") === "4285"'), 'the right order can be set'); await pg.screenshot(path=OUT + 'cabinet.png')
    await press(pg, 'wrong', 400); check(await js('GAME.S.cabinet.caught') == 1, 'and a wrong one tried')
    await pg.locator('#director .dhead [data-d="toggle"]').click(); check(not await pg.locator('#director').is_visible(), 'the desk can be put away'); await pg.locator('#director-tab').click(); check(await pg.locator('#director').is_visible(), 'and opened again')
    check(not pg.logs, f'no errors in the console ({pg.logs[:3]})')

async def replays(b):
    pg = await fresh(b); js = pg.evaluate; check(await js('GAME.live'), 'the picture is drawn live beside the desk')
    for act, ms, mid, lands in (('walk', 15500, 7000, 'letter'), ('sheet', 8500, 4000, 'slits'), ('opening', 10500, 5000, 'opened'), ('dawn', 5000, 1600, 'morning'), ('sheet', 8500, 4000, 'slits'), ('walk', 15500, 7000, 'letter')):
        await press(pg, act, mid); check(await js('GAME.moving'), f'{act} plays'); await pg.screenshot(path=OUT + act + '.png'); await pg.wait_for_timeout(ms - mid)
        check(await js('GAME.S.scene') == lands and not await js('GAME.moving') and await js('CABINET3D.picture().dark') < .01, f'{act} lands on {lands}')
    await press(pg, 'jump', 1500, v='end'); await press(pg, 'jump', 1500, v='hall'); await pg.wait_for_timeout(2500); check(await js('CABINET3D.name()') == 'hall' and await js('GAME.S.done') is False, 'from the morning the desk leads back into the night')
    await press(pg, 'walk', 1800); await press(pg, 'jump', 3500, v='plate'); check(await js('GAME.S.scene === "plate" && !GAME.moving && CABINET3D.name() === "plate"'), 'a passage can be left in the middle')
    check(not pg.logs, f'no errors in the console ({pg.logs[:3]})')

async def props(b):
    from pypdf import PdfReader
    pg = await fresh(b, '?no3d'); await pg.evaluate('DIRECTOR.buildPrint()'); PROPS.parent.mkdir(parents=True, exist_ok=True); await pg.wait_for_timeout(500)
    await pg.pdf(path=str(PROPS), format='A4', print_background=True, prefer_css_page_size=True); pages = [(p.extract_text() or '').replace('\n', ' ') for p in PdfReader(str(PROPS)).pages]
    want = ['letter from Theo Maes', 'atlas', 'measurements', 'customer from Ghent', 'His week', 'Pages from his notebook']
    check(len(pages) == 6 and all(w in p for w, p in zip(want, pages)), f'six props on six pages ({len(pages)})'); body = ' '.join(pages[:5])
    check(not any(w in body for w in ('Answer', '4 2 8 5', 'cradle', 'prism')), 'the first five pages give no answer away'); check(all(w in pages[5] for w in ('cradle', 'prism', 'my right hand'.capitalize()[:8], 'articles')), 'the four pages of his notebook are on the sheet for the organiser')
    check(not pg.logs, f'no errors in the console ({pg.logs[:3]})')

PARTS = {'desk': desk, 'replays': replays, 'props': props}
async def main(names):
    async with async_playwright() as pw:
        b = await pw.chromium.launch(executable_path=os.environ.get('CHROME') or None, args=['--use-angle=metal'] if sys.platform == 'darwin' else [])
        for n in names: print(f'--- {n}'); await PARTS[n](b)
        await b.close()
    print(f'{len(FAIL)} failed' if FAIL else 'all passed'); sys.exit(1 if FAIL else 0)
asyncio.run(main(sys.argv[1:] or list(PARTS)))
