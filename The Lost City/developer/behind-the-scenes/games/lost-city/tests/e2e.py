# End-to-end playthrough of the player build (edition 3.1) with screenshots, without live 3D.
# Run: python3 tests/e2e.py             one crew from the dispatch to the ending, then the hints and the overtime, then what one press costs
#      python3 tests/e2e.py lab         or a part by itself: lab, hall (from the open doorway to the broken seal), shift (from there to
#                                       the accepted reconstruction), search (from the scan to the ending), hints, press or save. The seven do not
#                                       depend on each other and can run side by side
import asyncio, json, os, pathlib, re, sys
from playwright.async_api import async_playwright
HERE = pathlib.Path(__file__).resolve().parent; ROOT = str(HERE.parents[3] / 'html') + '/'; (HERE / 'shots').mkdir(exist_ok=True); OUT = str(HERE / 'shots') + '/v31_'
FAIL = []
def check(cond, msg):
    print(('ok   ' if cond else 'FAIL ') + msg, flush=True)
    if not cond: FAIL.append(msg)

class Crew:
    """One browser page with one crew's game, and the few moves every part of the test makes."""
    def __init__(self, pg):
        self.pg = pg; self.logs = []
        pg.on('console', lambda m: self.logs.append(f'{m.type}: {m.text}') if m.type in ('error', 'warning') else None)
        pg.on('pageerror', lambda e: self.logs.append(f'pageerror: {e}'))
        pg.on('dialog', lambda d: asyncio.ensure_future(d.accept()))
    # after a hint it waits 600 ms, because a second press within half a second counts as the same one
    async def jc(self, sel, wait=120): await self.pg.locator(sel).first.evaluate('e=>e.click()'); await self.pg.wait_for_timeout(wait)
    async def finish(self, wait=250): await self.pg.evaluate('GAME.JOB.end()'); await self.pg.wait_for_timeout(wait)   # the run window has no skip button; end the run directly
    # a full-page picture taken while one page changes into the next comes out stretched, so it waits until the change is over
    async def shot(self, name, full=True):
        await self.pg.wait_for_function("!document.getAnimations().some(a => ((a.effect || {}).pseudoElement || '').startsWith('::view-transition'))")
        await self.pg.screenshot(path=OUT + name + '.png', full_page=full)
    async def text(self, sel): return await self.pg.locator(sel).first.inner_text()
    async def pen(self): return await self.pg.evaluate('GAME.S.penalty')
    def moves(self): return self.pg, self.jc, self.finish, self.shot, self.text, self.pen

async def lab(crew):
    pg, jc, finish, shot, text, pen = crew.moves()
    modal_js = "(()=>{const bs=[...document.querySelectorAll('#job-list button')];let best=null,bn=-1;bs.forEach(b=>{const n=+b.textContent.split(', ').pop();if(n>bn){bn=n;best=b}});best.click();return best.textContent})()"
    await jc('[data-act="begin"]', 1500)
    down = await pg.evaluate("({line: document.querySelector('.passage .stage-line').textContent, scene: GAME.S.scene, started: GAME.S.started})")
    check('through the cloud' in down['line'] and down['scene'] == 'dispatch' and not down['started'], f'the lander goes down first, with a line of the story, and the clock waits (got {down})')
    await shot('descent', False)
    await pg.wait_for_function('GAME.S.scene === "lab"', timeout=9000); await pg.wait_for_timeout(300)
    check(abs(await pg.evaluate('GAME.S.remaining') - 3600) < 2 and await pg.locator('.passage').count() == 0, 'the crew arrives in the laboratory and the mission clock starts at 60 minutes')
    masks = await pg.evaluate('DATA.molecules.map(m=>m.mask)'); ids = 'ABCD'
    async def setup(i):
        await jc(f'[data-act="tray"][data-i="{i}"]')
        await jc(f'[data-act="fw"][data-v="{ids[i]}"]')
        for j, w in enumerate(masks[i]):
            await jc(f'[data-act="cpl"][data-j="{j}"][data-v="{w}"]', 30)
    # 1. Classical runs on every sample
    reports = {}
    for i in range(4):
        await setup(i)
        await jc('[data-act="svc"][data-v="classical"]')
        for r in range(4):
            await jc('[data-act="run"]', 300)
            if i == 0 and r == 0:
                t = await pg.evaluate('''() => ({speeds: [...document.querySelectorAll('#job .speeds button')].map(b => b.textContent), on: (document.querySelector('#job .speeds .on') || {}).textContent, skip: !!document.querySelector('#job [data-j="skip"]')})''')
                check(t['speeds'] == ['0.25×', '0.5×', '1×'] and t['on'] == '1×' and not t['skip'], f'the run window offers 0.25×, 0.5× and 1×, starts at 1× and has no skip button (got {t})')
                pace = await pg.evaluate('''async () => { const st = GAME.JOB.run, p0 = st.pos, t0 = performance.now(); await new Promise(r => setTimeout(r, 600)); return (st.pos - p0) / ((performance.now() - t0) / 1000) * st.seconds; }''')
                check(abs(pace - 2) < 0.4, f'1× plays a run at twice the old pace (got {pace:.2f})')
                # the slider can rewind a run but never move past the furthest point it has played
                box = await pg.locator('#job-scrub').bounding_box()
                await pg.mouse.move(box['x'] + 4, box['y'] + box['height'] / 2); await pg.mouse.down()
                await pg.mouse.move(box['x'] + box['width'] - 2, box['y'] + box['height'] / 2, steps=8); await pg.mouse.up(); await pg.wait_for_timeout(100)
                sl = await pg.evaluate('() => ({pos: GAME.JOB.run.pos, max: GAME.JOB.run.max, done: GAME.JOB.run.done, val: +document.querySelector("#job-scrub").value})')
                await pg.focus('#job-scrub'); await pg.keyboard.press('End'); await pg.wait_for_timeout(100)
                kb = await pg.evaluate('() => ({pos: GAME.JOB.run.pos, max: GAME.JOB.run.max, done: GAME.JOB.run.done})')
                check(not sl['done'] and not kb['done'] and sl['pos'] <= sl['max'] + 1e-9 and kb['pos'] <= kb['max'] + 1e-9 and sl['max'] < 0.95 and sl['val'] <= round(sl['max'] * 1000) + 1,
                      f'dragging the slider to the end or pressing End cannot skip a run (drag {sl}, key {kb})')
                await pg.keyboard.press('Home'); await pg.wait_for_timeout(100)
                rw = await pg.evaluate('() => ({pos: GAME.JOB.run.pos, hold: GAME.JOB.run.hold})')
                check(rw['pos'] == 0 and rw['hold'], f'the slider rewinds a run to replay it (got {rw})')
                await jc('[data-j="hold"]', 600)
                pl = await pg.evaluate('() => ({pos: GAME.JOB.run.pos, done: GAME.JOB.run.done})')
                check(0 < pl['pos'] < 0.95 and not pl['done'], f'Play resumes from the rewound point (got {pl})')
                await shot('job_optimiser_mid', False)
            await finish(250)
            await jc('[data-j="cancel"]', 150)
        reports[i] = await pg.evaluate(f'GAME.S.optLog[{i}].map(r=>r.report)')
    await jc('[data-act="tray"][data-i="0"]'); await shot('lab_A_results')
    check(len(reports[0]) == 4 and abs(await pen() - 80) < 1, f'sixteen optimiser runs add 80 s (got {await pen()})')
    check((await pg.locator('.runs li').count()) == 4, 'the bench lists the four results for sample A')
    # 2. The six lamps
    await jc('[data-act="svc"][data-v="quantum"]')
    check((await pg.locator('.lamp').count()) == 6, 'choosing the estimator shows six lamps while it is locked')
    check(await pg.locator('[data-act="run"]').is_disabled(), 'the estimator cannot run while locked')
    await shot('lab_gate_locked')
    for k, v in enumerate('100010'):
        if v == '1': await jc(f'[data-act="lamp"][data-k="{k}"]', 60)
    p0 = await pen(); await jc('[data-act="gate"]', 200)
    check(not await pg.evaluate('GAME.S.qpe') and await pen() - p0 == 15, 'the first six digits (100010) are refused for 15 s: ' + await text('#gate-status'))
    # a hint now: the lamps are wrong, so the hint says so in red and points to the verse line behind the slip
    p0 = await pen(); await jc('[data-act="hint"]', 300)
    h0 = await pg.evaluate("({step: document.querySelector('#modal .hint-step-name').textContent, cost: document.querySelector('#modal .cost-warn').textContent})")
    check(h0['step'] == 'The six lamps' and h0['cost'].startswith('A hint uses 2 minutes'), f'the hint window follows progress to the six lamps and says a hint costs 2 minutes (got {h0})')
    await jc('#modal [data-h="take"]', 600)
    hw = await pg.evaluate('''(() => { const w = document.querySelector('#modal .hint-warn .warn-line'), cs = w && getComputedStyle(w); return {text: w && w.textContent, clue: w && w.nextElementSibling.textContent, color: cs && cs.color, font: cs && cs.fontFamily}; })()''')
    check(hw['text'] == 'These lamps will not open the estimator.' and 'counts its six lamps from the right' in hw['clue'] and hw['color'] == 'rgb(242, 139, 130)' and 'GFS Neohellenic' in hw['font'] and await pen() - p0 == 120,
          f'with 100010 on the lamps, a 2-minute hint warns in red Greek-style letters and points to the last verse line (got {hw})')
    await shot('hint_warning', False)
    await jc('#modal [data-h="close"]', 200)
    for k in range(6):
        on = await pg.evaluate(f'GAME.S.lamps[{k}]')
        if on != int('001001'[k]): await jc(f'[data-act="lamp"][data-k="{k}"]', 60)
    await shot('lab_gate_set')
    await jc('[data-act="gate"]', 300)
    check(await pg.evaluate('GAME.S.qpe'), 'the last six digits (001001) open the estimator')
    # 3. State preparation: the mean of three runs fails, the mean of four opens it
    avg3 = sum(reports[0][:3]) / 3; avg4 = sum(reports[0]) / 4
    await pg.locator('.trial').fill(f'{avg3:.2f}'); p0 = await pen(); await jc('[data-act="prep"]', 200)
    check(await pg.evaluate('GAME.S.prep[0]') is None and await pen() - p0 == 15, f'a three-run mean ({avg3:.2f}) is refused for 15 s: ' + await text('#prep-status'))
    await shot('lab_prep_refused')
    p0 = await pen(); await jc('[data-act="hint"]', 250); await jc('#modal [data-h="take"]', 600)
    hp = await pg.evaluate("[document.querySelector('#modal .hint-step-name').textContent, document.querySelector('#modal .hint-warn:last-child .warn-line').textContent, document.querySelector('#modal .hint-warn:last-child .warn-line').nextElementSibling.textContent]")
    check(hp[0] == 'A start state for sample A' and hp[1] == 'The trial energy typed for sample A is too far from where the runs settle.' and hp[2].startswith('Take the average of every run') and await pen() - p0 == 120,
          f'the refused three-run mean is the first wrong entry, and the warning points to all four runs (got {hp})')
    await jc('#modal [data-h="close"]', 200)
    await pg.locator('.trial').fill(f'{avg4:.2f}'.replace('-', '−')); await jc('[data-act="prep"]', 250)
    check(await pg.evaluate('GAME.S.prep[0]') is not None, f'a four-run mean ({avg4:.2f}, typed with a true minus sign) prepares sample A')
    for i in range(1, 4):
        await jc(f'[data-act="tray"][data-i="{i}"]'); await jc('[data-act="svc"][data-v="quantum"]')
        await pg.locator('.trial').fill(f'{sum(reports[i]) / 4:.2f}'); await jc('[data-act="prep"]', 200)
    check(await pg.evaluate('GAME.S.prep.every(v=>v!==null)'), 'all four samples prepared from their four-run means')
    # 4. Estimator runs. B is filed first at 26 qubits (a false 8), then at 29.
    need = {0: 25, 1: 29, 2: 26, 3: 28}
    async def estimate(i, t, name=None):
        await jc(f'[data-act="tray"][data-i="{i}"]'); await jc('[data-act="svc"][data-v="quantum"]')
        await pg.locator('[data-qin="act"]').first.fill(str(t)); await pg.wait_for_timeout(120)
        await jc('[data-act="run"]', 300)
        if name: await pg.wait_for_timeout(2200); await shot(name, False)
        await finish(350)
        await pg.evaluate(modal_js); await pg.wait_for_timeout(250)
        if name: await shot(name + '_readout', False)
        await jc('[data-j="file"]', 250)
    await estimate(0, 25, 'job_estimator_A25')
    await estimate(1, 26)
    await estimate(2, 26); await estimate(3, 28)
    await jc('[data-act="tray"][data-i="0"]'); await shot('lab_A_prepared')
    for j, d in enumerate('3725'):
        await pg.locator(f'[data-dial="{j}"]').fill(d)
    await jc('[data-act="pull"]', 250)
    check(not await pg.evaluate('GAME.S.gate'), 'right digits with B filed at 26 qubits do not open the marble doorway: ' + await text('#lock-status'))
    await estimate(1, 29)
    await jc('[data-act="pull"]', 1800)
    check(await pg.evaluate('GAME.S.gate'), 'with B refiled at 29 qubits, 3725 opens the marble doorway')

async def hall(crew):
    pg, jc, finish, shot, text, pen = crew.moves()
    # 5. The hall. The room is the picture, and nothing it holds is repeated below it
    await pg.evaluate('GAME.go("chamber")'); await pg.wait_for_timeout(300)
    if await pg.locator('.scan-skip:visible').count(): await jc('.scan-skip', 300)
    tabs = lambda: pg.evaluate("[...document.querySelectorAll('.hall-stage .scan-tab')].map(t => t.dataset.k)")
    below = await pg.evaluate("[...document.querySelectorAll('.scene.chamber > *')].filter(e => !e.querySelector('.hall-stage') && !e.matches('.hall-stage')).map(e => e.textContent).join(' ')")
    check(await tabs() == ['wallA', 'wallB', 'copyC', 'copyD', 'notebook', 'terminal'], f'six pieces wait in the room, and the inner door is not yet one of them (got {await tabs()})')
    check(not any(x in below for x in ('At dawn I lift', 'Each sign stands for one letter', 'quarter of a circle', 'Copy C, three signs')), 'the walls, the copies and the notebook stand only in the room, and the manual page is nowhere in the hall')
    check(await pg.locator('.room[data-go="door"]:not([disabled])').count() == 0, 'the inner door is not open before the archive has returned the record')
    looks = {}
    for k in ('wallA', 'copyC', 'notebook'):
        await jc(f'[data-act="piece"][data-k="{k}"]', 250); looks[k] = await pg.evaluate("document.querySelector('.scan-panel .scan-words').textContent"); await jc('[data-act="hallBack"]', 200)
    check('At dawn I lift the harbour out of darkness.' in looks['wallA'] and 'hook, mirrored, waves, mirrored and torch' in looks['copyC'] and 'The third word ends as the second ends.' in looks['notebook'], 'a click on a piece reads it closely, and a screen reader hears what a player sees')
    check(await pg.locator('.archive.asleep').count() == 1 and await pg.locator('[data-act="pass"], [data-act="grover"], .seal-box').count() == 0, 'the terminal sleeps: no search and no seal until the walls are named')
    check('name what the two walls name' in await text('.archive'), 'asleep, the terminal asks for the two walls’ words')
    # 5a. The walls' riddles wake the terminal: a wrong word is named, the right pair wakes it
    await pg.click('#word-a'); await pg.keyboard.type('\\Lambda \\Iota \\Theta OΣ', delay=15)
    await pg.click('#word-b'); await pg.keyboard.type('/Upsilon /Delta /Omega /Rho ', delay=15)
    p0 = await pen(); await jc('[data-act="wake"]', 200)
    check('not the one for wall A' in await text('#arch-status') and await pen() == p0 and await pg.locator('.archive.asleep').count() == 1, 'a wrong word for wall A keeps the terminal asleep, says which word, and costs nothing: ' + await text('#arch-status'))
    await pg.fill('#word-a', ''); await pg.click('#word-a'); await pg.keyboard.type('H\\Lambda IO\\Sigma ', delay=15)
    typed = await pg.evaluate('[document.querySelector("#word-a").value, document.querySelector("#word-b").value, [...document.querySelectorAll("[data-pairs=a] .let")].map(e => e.textContent).join(""), [...document.querySelectorAll("[data-pairs=b] .let")].map(e => e.textContent).join("")]')
    check(typed[0] == 'HΛIOΣ' and typed[1] == 'ΥΔΩΡ' and typed[2] == 'ΗΛΙΟΣ' and typed[3] == 'ΥΔΩΡ', f'LaTeX names turn into letters at the space, and each letter lines up under its sign (got {typed})')
    check(await pg.locator('.shelves').count() == 0, 'asleep, the terminal shows nothing of the archive')
    await shot('chamber_asleep')
    # the terminal wakes, and the crew is walked up to the inner door, where it learns what the search is for
    await pg.press('#word-b', 'Enter'); said = set()
    for _ in range(26):
        said.add(await text('.passage .stage-line') if await pg.locator('.passage').count() else ''); await pg.wait_for_timeout(300)
        if len(said) > 2 and any('Five signs' in x for x in said): break
    check(len([x for x in said if x]) == 3 and any('a light comes on' in x for x in said) and any('ends at a marble door' in x for x in said), f'the walk to the inner door tells its story in three lines (got {sorted(said)})')
    await shot('chamber_survey', False); await jc('[data-act="passageSkip"]', 400)
    goal = await text('.scan-panel[data-k="door"]')
    check('the word above it will open it' in goal and 'The eye and the torch are on neither' in goal and 'the city archive has it' in goal and (await tabs())[-1] == 'door', 'at the door the crew reads its goal, and the door stays in the room as a piece of its own: ' + goal.replace('\n', ' | ')[-220:])
    check(await pg.locator('.scan-tab').count() == 7 and await pg.evaluate('GAME.S.hall.survey'), 'the door joins the six pieces of the hall'); await jc('[data-act="hallUse"]', 500)
    check(await pg.locator('.archive.awake').count() == 1 and 'wakes' in await text('.archive .arch-story') and 'sets every sign beside its letter' in await text('.archive .arch-story'), 'the way back leads to the terminal, which is awake and says what is on its shelves')
    check(await pg.locator('[data-act="pass"]').count() == 1 and await pg.locator('.grover-mode.locked').count() == 1 and await pg.locator('[data-act="grover"]').count() == 0 and await pg.locator('.slot').count() == 0, 'awake, a pass is offered, Grover’s machine is locked, and no sample words are asked for yet')
    sh = await text('.shelves')
    check('record by record' in sh and 'Reading' in sh and '1,099,511,627,776' not in sh, 'awake, the archive is pictured as a scroll of records read one at a time, without giving its size')
    p_shelf = await pen(); c0 = await pg.evaluate("document.querySelector('.shelf-count').textContent"); await pg.wait_for_timeout(1300)
    c1 = await pg.evaluate("document.querySelector('.shelf-count').textContent")
    check(c0 != c1 and await pen() == p_shelf, 'the scroll reads on by itself and costs nothing: ' + c1)
    await pg.click('.shelf-pause'); c2 = await pg.evaluate("document.querySelector('.shelf-count').textContent"); await pg.wait_for_timeout(1300)
    c3 = await pg.evaluate("document.querySelector('.shelf-count').textContent"); lab = await text('.shelf-pause')
    check(c2 == c3 and lab == 'Play the scroll' and await pg.get_attribute('.shelf-pause', 'aria-pressed') == 'true', f'Pause the scroll holds it still ({c3}), and the button offers to play it again')
    await pg.click('.shelf-pause'); await pg.wait_for_timeout(1300)
    check(await pg.evaluate("document.querySelector('.shelf-count').textContent") != c3 and await text('.shelf-pause') == 'Pause the scroll', 'Play the scroll lets the search read on')
    check(await pg.locator('.seal-box').count() == 0 and 'Try to open' in await text('.grover-mode.locked'), 'awake, Grover’s machine is locked and its lock box stays shut until the crew tries it')
    await jc('[data-act="tryGrover"]', 1700)
    lb = await text('.lockbox-head')
    check(await pg.locator('.lockbox .lock-step').count() == 3 and 'Part of Grover’s machine' in lb and 'lock box' in await text('.grover-mode.locked') and await pg.locator('#folders .folder').count() == 1000, 'trying the machine opens the keeper’s lock box below it: three steps, the roll as a drawer of 1,000 folders')
    await shot('chamber_lockbox', False)
    note = await text('.keeper-note')
    check('square of letters' in note and 'belong to no word' in note and 'spell my name' in note and 'share a letter' in note and 'keepers’ roll' in note and 'my seal' in note, 'the keeper’s notebook page says what to do: cross out his words, read his name, find his seal in the roll')
    p0 = await pen(); await jc('[data-act="pass"]', 300)
    await pg.wait_for_timeout(1500); await shot('job_pass_mid', False)
    await finish(400); await shot('job_pass_forecast', False)
    rows = await pg.locator('.forecast tr').count()
    check(rows == 5 and await pen() - p0 == 30, 'the pass costs 30 s and forecasts in five rows: ' + (await text('.forecast')).replace('\n', ' | '))
    await jc('[data-j="close"]', 300)
    check(await pg.locator('.grover-mode.locked').count() == 1, 'after the pass Grover’s machine is still locked')
    # 5b. The keeper's seal: cross his words out of the square by hand, then halve the roll
    SE = await pg.evaluate('({words: DATA.seal.words, board: DATA.seal.board, order: DATA.seal.order})')
    key = dict(zip('abcdefghi', 'ΗΛΙΟΣΥΔΩΡ')); B = [list(r) for r in SE['board']]; n6 = len(B); hit = set()
    for w in SE['words']:
        word = ''.join(key[x] for x in w); found = []
        for r in range(n6):
            for c in range(n6):
                for dr, dc in [(0, 1), (0, -1), (1, 0), (-1, 0), (1, 1), (-1, -1), (1, -1), (-1, 1)]:
                    cells = [(r + dr * k, c + dc * k) for k in range(len(word))]
                    if all(0 <= a < n6 and 0 <= b < n6 and B[a][b] == ch for (a, b), ch in zip(cells, word)): found.append(cells)
        check(len(found) == 1, f'the keeper’s word {word} lies in his square exactly once')
        hit |= {a * n6 + b for a, b in found[0]}
    await pg.evaluate("document.querySelector('.seal-box').scrollIntoView()"); await shot('chamber_seal_fresh', False)
    for i in sorted(hit): await jc(f'[data-act="strike"][data-i="{i}"]', 40)
    left = await text('#seal-left')
    check(left == 'ΔΙΟΔΩΡΟΣ', f'with his seven words crossed out, the letters left over spell the keeper (got {left})')
    check('8 of 36 letters are still standing' in await text('.seal-count'), 'the square counts the letters left over')
    await jc(f'[data-act="strike"][data-i="{min(hit)}"]', 40)
    check(await pg.locator('.seal-tile.struck').count() == len(hit) - 1 and len(await text('#seal-left')) == 9, 'tapping a crossed-out letter brings it back, and the letters left over follow')
    await jc(f'[data-act="strike"][data-i="{min(hit)}"]', 40)
    rank = {ch: i for i, ch in enumerate(SE['order'])}; before = lambda x, y: [rank[c] for c in x] < [rank[c] for c in y]
    lo, hi, looks, place = 1, 1000, 0, None; p0 = await pen()
    while lo <= hi:
        mid = (lo + hi) // 2; looks += 1
        await pg.locator('#roll-n').fill(str(mid)); await jc('[data-act="look"]', 120)
        name = await text('.roll-list li.last .roll-name')
        if name == left: place = mid; break
        if before(name, left): lo = mid + 1
        else: hi = mid - 1
    seal = await text('.roll-list li.last .roll-seal')
    check(place == 289 and looks <= 10 and abs(await pen() - p0 - 5 * looks) < 0.01, f'halving the roll finds the keeper at entry {place} in {looks} looks, at 5 s a look')
    p1 = await pen(); await pg.evaluate("document.querySelector('#folders [data-n=\"291\"]').scrollIntoView({block: 'center'})"); await jc('#folders [data-n="291"]', 200)
    f = await text('#folders .folder.last')
    check('291' in f and await pen() - p1 == 5 and await pg.locator('#folders .folder.open').count() == looks + 1, 'clicking a closed folder in the drawer opens that entry for 5 s, and it stays open: ' + f.replace('\n', ' '))
    p1 = await pen(); await jc(f'#folders [data-n="{place}"]', 200)
    check(await pen() == p1 and await pg.evaluate('GAME.S.seal.last') == place, 'clicking an open folder only shows it again, at no cost')
    await shot('chamber_seal_found', False)
    p0 = await pen(); await pg.locator('#seal-in').fill('1234'); await jc('[data-act="breakSeal"]', 200)
    check(not await pg.evaluate('GAME.S.seal.broken') and await pen() - p0 == 10 and 'stays locked' in await text('#seal-status'), 'a wrong seal costs 10 s and leaves Grover’s machine locked: ' + await text('#seal-status'))
    await pg.locator('#seal-in').fill(seal); await jc('[data-act="breakSeal"]', 300); await pg.wait_for_selector('.scene.chamber.quiet', timeout=4000)
    check(await pg.evaluate("GAME.S.scene === 'chamber' && !!document.querySelector('.hall-stage') && !document.querySelector('.archive')"), 'the seal gives way, and the picture of the room takes the page to itself before the scene changes')
    await pg.wait_for_function('GAME.S.scene === "shift"', timeout=6000)
    check(await pg.evaluate('GAME.S.seal.broken'), f'the keeper’s seal {seal} unlocks Grover’s machine, and the last shift begins')

async def shift(crew):
    pg, jc, finish, shot, text, pen = crew.moves()
    # 5c. The last shift. First the opening: five lines of story, with a way past it
    said = set()
    for _ in range(20):
        said.add(await text('#stage-line')); await pg.wait_for_timeout(200)
        if any('all four inscriptions' in x for x in said): break
    check('The keeper’s seal turns, and Grover’s machine wakes.' in said and 'It asks for all four inscriptions, and you can read only two.' in said and await pg.locator('.shift[data-beat]').count() == 1, f'the opening tells the story line by line (got {sorted(said)})')
    await shot('shift_opening', False); await jc('[data-act="shiftSkip"]', 600)
    st = lambda: pg.evaluate('GAME.S.shift'); view = lambda: pg.evaluate('GAME.LS.view()')
    head = await text('.shift-head')
    check((await st())['seen'] and await pg.locator('.shift[data-beat]').count() == 0 and 'exactly what was carved in this hall' in head and 'plaster copies C and D' in head and 'back to front' in head and 'scanned the real stones in 2097' in head, 'skipped, the opening gives way to the reason for this room: what the machine must be told, and why the copies cannot be trusted')
    # step 1: every word and mark is on the cards, and choosing two of them is a choice that nobody judges yet
    p0 = await pen()
    cards = await pg.evaluate("[...document.querySelectorAll('.wcard')].map(c => c.innerText.replace(/\\s+/g, ' '))")
    check(len(cards) == 3 and 'I marked the fork beside the crack.' in cards[0] and 'Left edge' in cards[0] and 'two eyes on the fourth stone.' in cards[1] and 'Left edge' in cards[1] and 'both at the same end.' in cards[2] and 'Same end' in cards[2], 'the three cards hold every word and mark before anything is played')
    await jc('[data-act="scanPlay"][data-w="sol"]', 500); check(await pg.locator('.wcard.playing').count() == 1, 'Play lights a recording up word by word')
    choose = lambda w, act='scanPick': jc(f'[data-act="{act}"][data-w="{w}"]', 60)
    check(await text('#pick-count') == '0 of 2 chosen', 'the page counts the scans that are chosen'); await choose('arun'); check(await text('#pick-count') == '1 of 2 chosen' and 'Chosen' in await text('.wcard[data-who="arun"] .wc-pick'), 'one is chosen, and its card says so')
    await choose('sol'); check((await st())['pick'] == ['arun', 'sol'], 'then a second'); await choose('mira')
    check((await st())['pick'] == ['sol', 'mira'] and await pg.locator('.wcard.on').count() == 2, 'a third choice takes the place of the older one')
    said = await text('.scene.shift'); check(not re.search(r'disagree with each other|cannot stand|well done|correct|wrong pair|can both be true', said, re.I) and await pen() == p0, 'and nothing on the page says whether the choice is right')
    await shot('shift_pair', False)
    # step 2: one reconstruction in four parts, with all the evidence beside it. The machine takes the whole of it or none of it
    await jc('[data-key="toStones"]', 400); check(await view() == 'restore', 'the recordings lead to the reconstruction')
    status = lambda: text('#shift-status'); price_ = lambda: text('.sub-price')
    parts = await pg.evaluate("[...document.querySelectorAll('.told')].map(r => r.dataset.part)"); chosen = lambda: pg.evaluate("[...document.querySelectorAll('.chip[aria-pressed=true]')].map(c => c.dataset.key)")
    check(parts == ['pair', 'c', 'd', 'who'] and await pg.locator('[data-act="submit"]').count() == 1 and await chosen() == ['scanPick-mira', 'scanPick-sol'], f'the four conclusions stand together over one button, and the two scans chosen before are already there (got {parts}, {await chosen()})')
    ev = await text('.clues'); check('The third word ends as the second ends.' in ev and await pg.locator('.wall-rows .sign').count() == 9 and await pg.locator('.three-scans .mark').count() == 3 and 'Back to the recordings' in ev, 'and the notebook, both walls and all three scans lie beside them')
    signs = lambda sel: pg.evaluate("s => [...document.querySelectorAll(s + ' svg.sign')].map(x => x.classList.contains('mirrored'))", sel)
    check(await signs('.told[data-part="c"]') == [True, True, False] and not any(await signs('.wall-rows') + await signs('.told[data-part="d"]')), f'copy C lies as a mirror image, its hook and waves flipped, and the walls and copy D do not (got {await signs(".told[data-part=c]")})')
    hook = await pg.evaluate("""() => { const d = q => q.querySelector('path').getAttribute('d'); return [d(document.querySelectorAll('.wall-rows li:last-child svg.sign')[3]), d(document.querySelector('.told[data-part="c"] svg.sign'))]; }""")
    flip = lambda d: ' '.join(('M' if t.startswith('M') else '') + f"{20 - float(t.lstrip('M').split(',')[0]):g},{t.split(',')[1]}" for t in d.split())
    check(flip(hook[0]) == hook[1], f"copy C's first sign is wall B's hook flipped left to right ({hook[1]} against {hook[0]})")
    names = lambda: pg.get_attribute('.told[data-part="c"] .td-signs', 'aria-label')
    first = await names(); await jc('[data-key="flip-c"]', 500)
    check(first == 'Hook, waves and torch' and await names() == 'Torch, waves and hook' and await signs('.told[data-part="c"]') == [False] * 3 and await pg.get_attribute('[data-key="flip-c"]', 'aria-pressed') == 'true' and await text('[data-key="flip-c"]') == 'Turn over', 'turning copy C over turns its order round and every sign with it'); await jc('[data-key="flip-c"]', 400)
    # what is missing is asked for, at no cost
    await choose('mira'); await jc('[data-act="submit"]', 150); check('First choose the two scans' in await status(), 'a reconstruction without two scans is not taken'); await choose('mira')
    await jc('[data-act="submit"]', 150); check('First say whose scanner' in await status() and await pen() == p0 and not (await st())['refused'], 'nor one without a scanner, and neither counts as a mistake')
    async def account(pair, c, d, who):
        s = await st()
        for w in 'arun', 'mira', 'sol':
            if (w in (await st())['pick']) and w not in pair: await choose(w)
        for w in pair:
            if w not in (await st())['pick']: await choose(w)
        for k, v in ('c', c), ('d', d):
            if s['flip'][k] != v: await jc(f'[data-key="flip-{k}"]', 60)
        if s['fault'] != who: await choose(who, 'scanFault')
    async def submit(skip=True):
        await jc('[data-act="submit"]', 350)
        if skip: await pg.evaluate('GAME.LS.ACT.shiftSkip()'); await pg.wait_for_timeout(250)
    # the first refusal, watched to its end: three scans land on the stones, and then one sentence that names no part
    check('The first mistake costs nothing' in await price_() and '15 seconds' in await price_(), 'the page says what a mistake costs before anything is submitted')
    await account(('sol', 'mira'), False, False, 'sol'); before = await st(); await submit(False)
    g = await pg.evaluate("[...document.querySelectorAll('.ghost')].map(x => x.dataset.who + ' ' + x.closest('.told').dataset.part)"); check(sorted(g) == ['arun d', 'mira d', 'sol c', 'sol d'] and await pg.evaluate('GAME.LS.opening()') and 'shine on the stones' in await status(), f'each scan is thrown onto the stone it was taken from (got {g})')
    await choose('arun'); await jc('[data-key="flip-c"]', 60); check((await st())['pick'] == before['pick'] and (await st())['flip'] == before['flip'], 'and nothing can be changed meanwhile'); await shot('shift_proof', False)
    await pg.wait_for_function('!GAME.LS.opening()', timeout=9000); await pg.wait_for_timeout(200); after, no = await st(), await status()
    check(not after['restored'] and [after[k] for k in ('pick', 'flip', 'fault')] == [before[k] for k in ('pick', 'flip', 'fault')] and await pg.locator('.ghost').count() == 0, 'a wrong reconstruction is turned down, and every choice stays as the crew set it')
    check(no == 'This reconstruction does not fit all of the evidence. Look again at what stays the same when a scan is reversed.' and await pen() == p0 and 'Another mistake will cost 15 seconds' in await price_(), 'the machine does not say what is wrong, and the first mistake is free: ' + no)
    await shot('shift_refused')
    # every other kind of mistake gets the same sentence, for 15 seconds each, and the same account is never paid for twice
    said = {}
    for n, a in enumerate(((('arun', 'mira'), False, False, 'mira'), (('arun', 'mira'), True, True, 'mira'), (('mira', 'arun'), True, False, 'arun'), (('arun', 'sol'), True, False, 'mira')), 1):
        await account(*a); await submit(); said[a] = await status(); check(not (await st())['restored'] and abs(await pen() - p0 - 15 * n) < 0.01, f'{a} is turned down for 15 seconds')
    check(set(said.values()) == {no}, f'always in the same words (got {set(said.values())})')
    await submit(); check('already turned this one down' in await status() and abs(await pen() - p0 - 60) < 0.01 and len((await st())['refused']) == 5, 'the same reconstruction submitted again is only pointed out, at no cost')
    await jc('[data-key="toScans"]', 400); check(await view() == 'compare' and (await st())['pick'] == ['arun', 'sol'], 'the crew can go back to the recordings with its choices kept'); await jc('[data-key="toStones"]', 400)
    # the one account that fits all of the evidence
    await account(('mira', 'arun'), True, False, 'mira'); await jc('[data-act="submit"]', 200); s = await st()
    check(s['restored'] and await pg.locator('.told.held').count() == 0, 'the right one is kept at once, while the page still shows the proof'); await pg.wait_for_function('!GAME.LS.opening()', timeout=9000); await pg.wait_for_timeout(700)
    ask_ = await text('.shift-ask'); check(await pg.locator('.told.held').count() == 4 and 'told the truth' in ask_ and 'no scan was enough to trust by itself' in ask_ and abs(await pen() - p0 - 60) < 0.01 and await pg.evaluate("GAME.S.arch.in.c.join('') + ' ' + GAME.S.arch.in.d.join('')") == 'jfi klcl', 'all four parts are accepted together, the page clears all three workers of lying, and the machine holds the four inscriptions')
    check(await pg.locator('.righted .mark.turned[data-who="mira"]').count() == 1 and 'Right edge' in await text('.righted [data-who="mira"]') and await pg.locator('[data-act="submit"]').count() == 0, 'Mira’s scan stands the right way round now, and nothing is left to submit')
    await shot('shift_restored')

async def search(crew):
    pg, jc, finish, shot, text, pen = crew.moves()
    st = lambda: pg.evaluate('GAME.S.shift'); view = lambda: pg.evaluate('GAME.LS.view()'); p0 = await pen()
    # step 3: the pass from the hall counts, and its forecast can be looked at again for nothing
    await jc('[data-key="toSearch"]', 400); rows = (await text('.forecast')).replace('\n', ' | ')
    check(await view() == 'scan' and '1,099,511,627,776' in rows and '15 hours 16 minutes' in rows and await pg.locator('[data-act="pass"]').count() == 0, 'a crew that ran the pass in the hall is not asked to pay again: ' + rows)
    await jc('[data-act="passAgain"]', 900); await finish(300); await jc('[data-j="close"]', 300); check(await pen() == p0, 'watching the scan again costs nothing')
    # step 4: Grover's machine, from its smallest setting
    await jc('[data-key="toTune"]', 400)
    arch = lambda: pg.evaluate('[GAME.S.arch.reg, GAME.S.arch.turns, GAME.S.arch.samples]'); price = lambda box, k: text(f'#{box}-block [data-price="{k}"]')
    async def put(f, v): await pg.locator('#t-' + f).fill(str(v)); await pg.wait_for_timeout(60)
    check(await view() == 'tune' and await arch() == [5, 10000, 1] and await text('#t-places') == '32' and await pg.locator('#run-go').is_disabled() and 'cannot reach every shelf' in await text('#run-short'), f'the machine starts at 5 qubits, 10,000 turns and one sample, with 32 places, and cannot be run (got {await arch()})')
    page = await text('.shift')
    check('A shelf without a place can never answer.' in page and 'quarter of a circle' in page and 'We returned to the same aisle three times yesterday. Three different shelves. Sol told me to write down the shelf numbers next time.' in page and 'Do' not in await text('#t-places') and not re.search(r'too (small|big|few|many)|%', page), 'the whole manual page stands beside the settings, with the handwritten note about shelf numbers, and nothing says that a setting is too small or too big')
    await shot('shift_fresh', False); await jc('#est-go', 1200); check(await pen() == p0 and await text('#t-angle') == 'At rest' and not (await st())['trials'], 'below 40 qubits the needle does not move, and seeing that costs nothing')
    await put('reg', 40); check(await text('#t-places') == '1,099,511,627,776' and await pg.locator('#run-go').is_enabled() and await text('#t-angle') == 'No estimate yet', 'with 40 qubits the register has a place for every record, and a run can be bought')
    check(await price('est', 'cost') == '01:00' and await price('run', 'total') == '00:32', 'both prices stand beside their buttons before anything is paid')
    await jc('#est-go', 2000); check(await text('#t-angle') == '1.09°' and abs(await pen() - p0 - 60) < 0.01, f'one estimate at 10,000 turns costs 60 s and stops the needle at 1.09° (got {await text("#t-angle")})')
    await jc('#est-go', 1900); check(abs(await pen() - p0 - 60) < 0.01 and await text('#est-go') == 'Review estimate', 'watching the same estimate again costs nothing')
    await put('turns', 800000); check(await text('#t-angle') == 'No estimate yet' and await price('est', 'cost') == '01:00', 'other turns need an estimate of their own before the page shows an angle, and it costs the same')
    await put('samples', 64); many = await price('run', 'samples'), await price('run', 'total'); await put('samples', 8); few = await price('run', 'total')
    check(many == ('05:20', '05:50') and few == '01:10' and await pen() - p0 == 60, f'the price follows the samples: 64 cost 05:50 and 8 cost 01:10 (got {many}, {few})')
    check('slip on any turn' in await text('.t-stab') and 'if nothing slips' in await text('#est-block'), 'the page says what is wrong with the machine, and that the estimate leaves it out')
    await shot('shift_settings', False); await put('samples', 4)
    # a run that misses: every sample falls in one wrong aisle, each on another shelf, and it has to be paid for again
    plates = lambda: pg.evaluate("[...document.querySelectorAll('#job-shelves .plate-tag')].map(x => x.textContent)")
    await pg.evaluate('window.__rng = () => 0.9999'); await jc('#run-go', 900); await shot('shift_circuit', False); await finish(400)
    bars = await pg.evaluate("[...document.querySelectorAll('#job-list button')].map(b => b.textContent)")
    check(bars == ['Aisle 16, 4 samples'] and 'Which aisle would you check?' in await text('#job-cap') and 'two checks' in await text('#job-cap') and await pg.locator('[data-j="do"]').count() == 0 and abs(await pen() - p0 - 110) < 0.01, f'the run costs 50 s, and its bars wait for the crew to choose (got {bars})')
    check('Choose a bar to read the shelf labels' in await text('#job-shelves') and await plates() == [], 'the labels wait until a bar is chosen')
    await jc('#job-list [data-bin="16"]', 150); tags = await plates()
    check(len(tags) == 4 and len(set(tags)) == 4 and all(re.fullmatch(r'[A-HJ-NP-Z]\d\d', x) for x in tags) and 'Shelves seen in aisle 16' in await text('#job-shelves') and abs(await pen() - p0 - 110) < 0.01, f'a tall bar can be four different shelves, and looking at their labels is free (got {tags})')
    await jc('[data-j="do"]', 1300)
    check('No other aisle came up' in await text('#job-cap') and tags[0] in await text('#job-cap') and not await pg.evaluate('GAME.S.slip') and (await st())['run'] is None, 'a run can miss: ' + await text('#job-cap')); await jc('[data-j="close"]', 300)
    # a run that finds it: the samples pile up in aisle 12, which nothing on the page points at
    await pg.evaluate('(() => { let n = 0; window.__rng = () => (n++ % 7 === 5 ? 0.9985 : 0.2); })()'); await put('samples', 16); await jc('#run-go', 400); await finish(400); await shot('shift_bars', False)
    look = lambda: pg.evaluate("[...document.querySelectorAll('#job-list button')].map(b => [b.textContent, b.className])"); each = await look(); total = lambda rows: sum(int(t.split(', ')[1].split()[0]) for t, c in rows)
    check(len(each) >= 2 and all(c == '' for t, c in each) and total(each) == 16, f'every bar looks alike, and they add up to the sixteen samples paid for (got {each})')
    other = [t.split(',')[0].split()[1] for t, c in each if not t.startswith('Aisle 12,')][0]
    # what a chosen bar is made of: one label for each sample, and a shelf that was read again brings its label again
    await jc('#job-list [data-bin="12"]', 150); mine = await plates(); await jc(f'#job-list [data-bin="{other}"]', 150); rest = await plates()
    check(len(mine) == sum(int(t.split(', ')[1].split()[0]) for t, c in each if t.startswith('Aisle 12,')) and len(set(mine)) == 1 and len(set(rest)) == len(rest) and mine[0] not in rest, f'in aisle 12 one label comes back in every sample, and elsewhere no label does (got {mine[:3]}…, {rest})')
    check(await text('[data-j="do"]') == f'Check aisle {other}' and '12' not in await text('#job-shelves header'), 'choosing a bar names its aisle on the button')
    # four more samples before the first check: the old ones stay, the new ones join them, and the page says what they cost
    more = await text('[data-j="more"]'); p1 = await pen(); kept = await pg.evaluate('JSON.stringify(GAME.S.shift.run.seen)'); check('Take four more samples' in more and '+0:30' in more and 'Only before you open a shelf' in await text('#job-actions'), 'the window offers four more samples and says what they cost: ' + more.replace('\n', ' '))
    await jc('[data-j="more"]', 700); check(await pen() - p1 == 30 and await pg.evaluate('GAME.S.shift.run.n') == 20 and total(await look()) == 16, 'they are drawn and paid for at once, and the list keeps the old numbers until they have come in'); await shot('shift_more', False)
    await finish(400); s = (await st())['run']
    check(s['seen'][:16] == json.loads(kept) and total(await look()) == 20 and await pg.locator('#job-plot path.was').count() >= 1 and 'You have 20 samples now' in await text('#job-cap') and '20 samples' in await text('#job-sub'), 'the sixteen samples are still there, four have joined them, and bronze lines mark the old heights')
    await jc(f'#job-list [data-bin="{other}"]', 150); await jc('[data-j="do"]', 1300)
    check('one check left' in await text('#job-cap') and await pg.locator(f'#job-list [data-bin="{other}"]').is_disabled() and await pg.locator('[data-j="more"]').count() == 0, 'a wrong aisle is crossed out, one check is left, and no more samples can be added'); await shot('shift_wrong', False)
    p1 = await pen(); await jc('[data-j="cancel"]', 300); check('one check left' in await text('#run-block') and await text('[data-act="tuneBack"]') == 'See the samples', 'the samples can wait while the crew goes back to the settings'); await jc('[data-act="tuneBack"]', 300)
    await jc('#job-list [data-bin="12"]', 150); await jc('[data-j="do"]', 1300); check('holds the maker’s record' in await text('#job-cap') and mine[0] in await text('#job-cap') and await pg.locator('.plate-tag.open').count() >= 1 and await pen() == p1, 'coming back is free, and the shelf that kept coming back holds the maker’s record'); await shot('shift_found', False)
    log = await pg.evaluate("GAME.S.shift.trials.map(t => [t.kind, t.n || 0, t.fee, t.found || 0])"); check(log == [['test', 0, 60, 0], ['run', 4, 50, 0], ['run', 20, 140, 12]] and abs(await pen() - p0 - 250) < 0.01, f'the log holds one paid estimate and two paid runs, the second with its four extra samples, and nothing else was charged (got {log})')
    await jc('[data-j="close"]', 500); await pg.wait_for_function('GAME.LS.view() === "record"', timeout=6000); await pg.wait_for_timeout(500)
    # step 5: the record, and Sol's last recording
    page = await text('.maker-page'); words = ''.join(c for c in page if '\u0370' <= c <= '\u03ff')
    check(words == 'ΗΛΙΟΣΥΔΩΡΠΥΡΓΑΙΑ' and await pg.locator('.rc-pair.want').count() == 4 and not any(m in page.lower() for m in ['sun', 'water', 'fire', 'earth', 'greek']), f'the record sets every sign above its letter, frames those no wall could teach and gives no English (got {words})')
    check('Three suits in the lift.' in await text('#bye') and 'The torch and the eye are among them' in await text('.shift-ask'), 'Sol’s last words are on the page, and the goal says that the word above the door can be read')
    await shot('shift_record')
    # 6. The door
    await jc('[data-act="shiftDoor"]', 700); check('the signal is stronger than ever' in await text('.passage .stage-line') and await pg.evaluate('GAME.S.scene') == 'shift', 'the crew walks through the arch towards the signal')
    await jc('[data-act="passageSkip"]', 400)
    check(await pg.evaluate('GAME.S.scene') == 'door', 'Skip goes straight to the inner door')
    rubs = await pg.evaluate('''() => [...document.querySelectorAll('.signs.ink')].map(r => [...r.querySelectorAll('svg.sign')].every(s => s.classList.contains('mirrored')))''')
    check(rubs == [False, False, True, False], f"the door's rubbing of copy C is mirrored like the copy (got {rubs})")
    check(await pg.evaluate("!document.querySelector('.tablet') && !/tongue|greek|english|translat/i.test(document.querySelector('.door').textContent)"), 'the door room has no tablet and names no language')
    key = await pg.evaluate('GAME.E.trueKey()')
    for s in sorted(set('lejce')):
        await pg.evaluate(f'GAME.ACT.tile({{s: "{s}"}})'); await pg.wait_for_timeout(150)
        await pg.locator(f'#modal [data-l="{key[s]}"]').first.evaluate('e=>e.click()'); await pg.wait_for_timeout(150)
    check(await pg.evaluate('GAME.S.lit'), 'the lintel glows with the eye, lyre, torch and spindle set')
    await shot('door_lit')
    p0 = await pen(); await jc('[data-act="hint"]', 300)
    hint_txt = await pg.evaluate("document.querySelector('#modal').textContent")
    check('The word above the door' in hint_txt and await pen() == p0, 'at the keypad the Hint button names the last step, and opening it costs nothing')
    for n in range(3): await jc('#modal [data-h="take"]', 600)
    said = await pg.evaluate("[...document.querySelectorAll('#modal .hint-list > li')].map(l => l.textContent)")
    check(len(said) == 3 and 'Sparta' in said[1] and 'WHItehall 1212' in said[2] and abs(await pen() - p0 - 360) < 0.01 and not re.search('shield|aspis|greek|744', ' '.join(said), re.I), f'the keypad has three hints of its own, 2 minutes each, and none says the word or names its language (got {said})')
    await jc('#modal [data-h="take"]', 600); last = await pg.evaluate("document.querySelector('#modal .hint-progress').textContent")
    check('The word above the door is complete' in last and not re.search('shield|744', last, re.I), 'and after them the hint still says where the crew stands: ' + last)
    await jc('#modal [data-h="close"]', 200)
    p0 = await pen()
    for k in '27747': await jc(f'[data-act="key"][data-v="{k}"]', 40)
    await jc('[data-act="restore"]', 300)
    check(await pg.evaluate('GAME.S.scene') == 'door' and abs(await pen() - p0 - 15) < 0.01, 'ASPIS spelt on the keys is refused and costs 15 s')
    for k in '744353': await jc(f'[data-act="key"][data-v="{k}"]', 40)
    await jc('[data-act="restore"]', 600)
    check(await pg.evaluate('GAME.S.done') and 'The word holds.' in await text('.passage .stage-line'), 'SHIELD on the keypad stops the clock, and the inner door opens')
    await pg.wait_for_function('GAME.S.scene === "dawn"', timeout=6000); await pg.wait_for_timeout(400)
    await shot('dawn')
    used = await pg.evaluate('GAME.S.finished.used'); print(f'mission time used in this scripted run: {used/60:.1f} min, of which penalties {await pen()/60:.1f} min')

async def hints(crew):
    pg, jc, finish, shot, text, pen = crew.moves()
    # 7. Hints follow progress, and timed runs go ahead past zero with a warning and a note in the final report
    await jc('[data-act="begin"]', 300); await jc('[data-act="passageSkip"]', 300)
    p0 = await pen(); await jc('[data-act="hint"]', 250)
    h = await pg.evaluate("({step: document.querySelector('#modal .hint-step-name').textContent, red: !!document.querySelector('#modal .warn-line'), take: document.querySelector('#modal [data-h=take]').textContent})")
    check(h == {'step': 'Reading survey A', 'red': False, 'take': 'Take a hint'}, f'a fresh crew’s hint window is about survey A, with no red text (got {h})')
    await jc('#modal [data-h="take"]', 600)
    t1 = await pg.evaluate("[...document.querySelectorAll('#modal .hint-list > li')].map(l => l.textContent)")
    check(len(t1) == 1 and t1[0].startswith('Survey A shows the molecule as it was built') and await pen() - p0 == 120 and not await pg.evaluate("!!document.querySelector('#modal .warn-line')"), f'with nothing entered, the hint is the first hint for the survey, in plain text, for 2 minutes (got {t1})')
    await shot('hint_first', False)
    await jc('#modal [data-h="close"]', 150)
    await jc('[data-act="tray"][data-i="1"]', 150); await jc('[data-act="hint"]', 250)
    t2 = await pg.evaluate("({step: document.querySelector('#modal .hint-step-name').textContent, list: [...document.querySelectorAll('#modal .hint-list > li')].map(l => l.textContent), take: document.querySelector('#modal [data-h=take]').textContent})")
    check(t2['step'] == 'Reading survey B' and t2['list'][0].startswith('Survey B shows the molecule as it was built') and t2['take'] == 'Take another hint', f'selecting tray B moves the hint to survey B, keeping the hint already read (got {t2})')
    await jc('#modal [data-h="close"]', 150)
    await pg.evaluate('(()=>{const S=GAME.S; GAME.M.forEach((f,i)=>{S.fw[i]=f.id; S.cpl[i]=f.mask.slice();}); GAME.render();})()'); await pg.wait_for_timeout(150)
    await jc('[data-act="hint"]', 250)
    t3 = await pg.evaluate("({step: document.querySelector('#modal .hint-step-name').textContent, n: document.querySelectorAll('#modal .hint-list > li').length})")
    check(t3 == {'step': 'The six lamps', 'n': 0}, f'once the surveys are read, their hints drop away and the step is the six lamps (got {t3})')
    await jc('#modal [data-h="close"]', 150)
    # the hints that follow progress: in the keeper's square, once its three hints are read
    await pg.evaluate('''(()=>{const S=GAME.S, cells=GAME.E.wordCells(); S.gate=true; S.hall.seen=true; S.arch.in.a='ΗΛΙΟΣ'; S.arch.in.b='ΥΔΩΡ'; S.arch.woke=true; S.seal.box=true; S.seal.strike=[...cells[0], ...cells[1]]; S.hints.tiles=3; GAME.go('chamber');})()'''); await pg.wait_for_timeout(300)
    p0 = await pen(); await jc('[data-act="hint"]', 250)
    btn = await text('#modal [data-h="take"]'); await jc('#modal [data-h="take"]', 600)
    pr = await pg.evaluate("(() => { const p = document.querySelector('#modal .hint-progress'); return p && {head: p.querySelector('.progress-head').textContent, text: p.textContent}; })()")
    check(btn == 'Where do we stand?' and pr and pr['head'] == 'Where you stand' and 'two are crossed out in full' in pr['text'] and 'You have not touched' in pr['text'] and await pen() - p0 == 120, f'once the square’s hints are read, a hint says where the crew stands in it, for 2 minutes (got {pr})')
    await shot('hint_progress', False)
    await jc('#modal [data-h="close"]', 150)
    await pg.evaluate('(()=>{const S=GAME.S, used=new Set(GAME.E.wordCells().flat()); S.seal.strike.push([...Array(36).keys()].find(i=>!used.has(i))); GAME.render();})()')
    await jc('[data-act="hint"]', 250); await jc('#modal [data-h="take"]', 600)
    wl = await pg.evaluate("[...document.querySelectorAll('#modal .hint-warn .warn-line')].map(e => e.textContent).pop() || ''")
    check('belongs to none of his seven words' in wl, 'a letter crossed out that belongs to no word is warned about first: ' + wl)
    await jc('#modal [data-h="close"]', 150)
    await pg.evaluate("(()=>{const S=GAME.S; S.seal.strike=[...new Set(GAME.E.wordCells().flat())]; S.seal.looks=[500,250,375]; S.hints.roll=3; GAME.render();})()")
    await jc('[data-act="hint"]', 250); await jc('#modal [data-h="take"]', 600)
    rr = await pg.evaluate("document.querySelector('#modal .hint-list > li:last-child').textContent")
    check('after entry 250' in rr and 'before entry 375' in rr and '124 of the 1,000 entries' in rr, 'in the roll, the progress hint brackets the name between the entries opened: ' + rr)
    await jc('#modal [data-h="close"]', 150)
    await pg.evaluate("(()=>{const S=GAME.S; S.seal.strike=[]; S.seal.looks=[]; S.seal.box=false; S.arch.woke=false; S.gate=false; S.hints={}; GAME.go('lab');})()"); await pg.wait_for_timeout(200)
    # time as a resource: a run that would pass zero warns in red, asks, then goes ahead
    await pg.evaluate('GAME.S.frozen = true; GAME.S.remaining = 3; GAME.S.tray = 0; GAME.S.svc[0] = "classical"; GAME.render()'); await pg.wait_for_timeout(200)
    cl = await pg.evaluate("(() => { const c = document.querySelector('.instrument .cost-line'); return {warn: c.querySelector('.cost-warn').textContent, over: (c.querySelector('.overrun') || {}).textContent || ''}; })()")
    check(cl['warn'].startswith('A run uses 5 seconds') and 'Past the landing window' in cl['over'] and 'final report' in cl['over'], f'with 3 seconds left, the optimiser’s cost line warns in red that the run passes zero (got {cl})')
    await jc('[data-act="run"]', 250)
    conf = await pg.evaluate("(document.querySelector('#modal[open] .warn-head') || {}).textContent")
    check(conf == 'Past the landing window', f'the run asks first (got {conf})')
    await shot('confirm_past_zero', False)
    await jc('#modal [data-c="yes"]', 300); await finish(300)
    ov = await pg.evaluate('JSON.stringify(GAME.S.overruns)')
    check(await pg.evaluate('GAME.S.remaining') < 0 and 'An optimiser run on sample A' in ov, f'the run goes ahead into overtime and is logged (got {ov})')
    await jc('[data-j="cancel"]', 200)
    check(await pg.evaluate("document.querySelector('#clock').textContent.startsWith('Overtime')"), 'the clock shows overtime')
    await pg.evaluate("(()=>{const G=GAME,S=G.S; S.gate=true; S.slip={ok:true,kind:'found',words:G.E.trueWords(),address:G.E.ADDRESS}; S.lit=true; S.done=true; S.finished={used:G.SHIFT-S.remaining,at:Date.now()}; G.go('dawn');})()"); await pg.wait_for_timeout(500)
    rep = await pg.evaluate("({stat: [...document.querySelectorAll('.stats .over dt, .stats .over dd')].map(e => e.textContent), note: (document.querySelector('.overrun-note') || {}).textContent, runs: [...document.querySelectorAll('.overrun-report li')].map(l => l.textContent)})")
    check(rep['stat'] == ['Past the landing window', '+0:02'] and 'after the landing window closed' in rep['note'] and rep['runs'] == ['An optimiser run on sample A, 5 seconds, begun with 0:03 left'], f'the final report notes the overtime and the run that caused it (got {rep})')
    await shot('dawn_overtime')

# what a crew has when it walks through the marble doorway, for a run that starts there
AT_DOORWAY = """(() => { const S = GAME.S; S.started = S.qpe = S.gate = true; S.last = Date.now(); S.lamps = [0, 0, 1, 0, 0, 1]; S.dials = [...DATA.codes[0]];
  GAME.M.forEach((f, i) => { S.fw[i] = f.id; S.cpl[i] = f.mask.slice(); S.svc[i] = 'quantum'; S.prep[i] = GAME.E.average(i); S.certs[i] = {E: GAME.E.floorEnergy(i), dp: 9, svc: 'quantum', qubits: 32, fw: f.id, mask: f.mask.slice()}; }); GAME.render(); })()"""
# and what it has when the keeper's seal breaks, with the archive already counted in the hall
AT_SEAL = AT_DOORWAY.replace('GAME.render(); })()', """const t = GAME.E.archiveTruth(); Object.assign(S.arch.in, {a: t.a, b: t.b}); S.arch.woke = S.arch.sized = S.hall.seen = S.hall.survey = S.seal.box = S.seal.broken = true; GAME.go('shift'); })()""")
# A crew at every place where a wrong try costs time: its price, the way there, the button, the field, and another wrong try made at once
AT_TERMINAL = "const t = E.archiveTruth(); S.gate = S.arch.woke = S.seal.box = S.hall.seen = S.hall.survey = true; Object.assign(S.arch.in, {a: t.a, b: t.b, c: [...t.c], d: [...t.d]}); "
AT_ESTIMATOR = "const f = GAME.M[0]; S.fw[0] = f.id; S.cpl[0] = f.mask.slice(); S.svc[0] = 'quantum'; S.qpe = true; S.prep[0] = E.average(0); while (E.qpeCost(S.qubits[0]) < 120) S.qubits[0]++; GAME.go('lab');"
TRIES = [
    ('lever', 15, "for (let j = 0; j < 4; j++) S.certs[j] = {}; S.dials = ['0', '0', '0', '0']; GAME.go('lab');", '[data-act="pull"]', '[data-dial]', "A.pull(); S.dials[0] = '1'; A.pull();"),
    ('lamps', 15, "S.svc[0] = 'quantum'; GAME.go('lab');", '[data-act="gate"]', None, "A.gate(); A.lamp({k: 0}); A.gate();"),
    ('trial energy', 15, "S.svc[0] = 'quantum'; S.qpe = true; S.trial[0] = '1'; GAME.go('lab');", '[data-act="prep"]', '.trial', "A.prep(); document.querySelector('.trial').value = '2'; A.prep();"),
    ('seal', 10, AT_TERMINAL + "S.seal.sealDraft = '1'; GAME.go('chamber');", '[data-act="breakSeal"]', '#seal-in', "A.breakSeal(); document.querySelector('#seal-in').value = '2'; A.breakSeal();"),
    ('keypad', 15, AT_TERMINAL + "S.seal.broken = S.lit = true; S.slip = {ok: true, kind: 'found', via: 'grover', address: E.ADDRESS, words: E.trueWords(), reg: 40, turns: 820000}; GAME.go('door');", '[data-act="restore"]', None, "A.restore(); A.key({v: '2'}); A.restore();")]
async def press(crew):
    # one press is one try, however long the key is held and however fast the mouse clicks. The same try again a little later is a new one
    pg, jc, finish, shot, text, pen = crew.moves()
    async def at(state): await pg.evaluate('(() => { const S = GAME.S = GAME.fresh(), E = GAME.E; S.started = S.frozen = true; S.last = Date.now(); %s GAME.render(); })()' % state); await pg.wait_for_timeout(900)
    async def cost(act): was = await pen(); await act(); await pg.wait_for_timeout(800); return round(await pen() - was)
    async def once(sel): await pg.locator(sel).first.focus(); await pg.keyboard.press('Enter')
    async def held(sel):   # as a keyboard does it: a pause longer than half a second, then the repeats
        await pg.locator(sel).first.focus(); await pg.keyboard.down('Enter'); await pg.wait_for_timeout(600)
        for _ in range(10): await pg.keyboard.down('Enter'); await pg.wait_for_timeout(30)
        await pg.keyboard.up('Enter')
    async def double(sel): await pg.locator(sel).first.dblclick()
    async def later(sel): await once(sel); await pg.wait_for_timeout(700); await once(sel)
    for name, price, state, go, field, other in TRIES:
        await at(state)
        async def ready():
            if name == 'keypad': await jc('[data-act="key"][data-v="clear"]', 40); await jc('[data-act="key"][data-v="1"]', 40)
        for how, act in [('one press of Enter', lambda: once(go)), ('Enter held for ten repeats', lambda: held(go)), ('a double click', lambda: double(go))] + ([('Enter held in the field', lambda: held(field))] if field else []):
            await ready(); s = await cost(act); check(s == price, f'{name}, {how}: {price} seconds ({s})')
        await ready(); s = await cost(lambda: later(go)); check(s == 2 * price, f'{name}, the same try again on purpose, a little later: {2 * price} seconds ({s})')
        await ready(); s = await cost(lambda: pg.evaluate('(() => { const S = GAME.S, A = GAME.ACT; %s })()' % other)); check(s == 2 * price, f'{name}, another try at once: {2 * price} seconds ({s})')
    # the hint window: opening it is free, and taking a hint needs a press of its own
    hint, take, n = '[data-act="hint"]', '#modal[open] [data-h="take"]', lambda: pg.evaluate('GAME.S.hintCount')
    async def paid(act): was = await n(); s = await cost(act); return s, await n() - was
    await at("GAME.go('lab');")
    for how, act in (('one press of Enter', lambda: once(hint)), ('Enter held for ten repeats', lambda: held(hint)), ('a double click', lambda: double(hint))):
        got = await paid(act); check(got == (0, 0) and await pg.locator(take).count() == 1, f'on Hint, {how} opens the window and nothing more {got}'); await jc('#modal [data-h="close"]', 700)
    await jc(hint, 700)
    async def two(): await pg.evaluate("sel => { for (let i = 0; i < 2; i++) document.querySelector(sel).click(); }", take)
    for how, act in (('one press of Enter', lambda: once(take)), ('Enter held for ten repeats', lambda: held(take)), ('a double click', lambda: double(take)), ('two clicks that both meet the button', two)):
        got = await paid(act); check(got == (120, 1), f'on the button in the window, {how}: one hint for two minutes {got}')
    got = await paid(lambda: later(take)); check(got == (240, 2), f'two presses, one a little after the other, take two hints {got}'); await jc('#modal [data-h="close"]', 700)
    # a long run of the estimator asks first, and only a press of its own answers. On a tablet the answer stands where the button was
    run, yes = '[data-key="run"]', '#modal[open] [data-c="yes"]'; asks = lambda: pg.locator(yes).count()
    async def no():   # Not now. If a run has started by itself, the page is loaded again, so that the next check begins at the button
        if await asks(): await jc('#modal [data-c="no"]', 700)
        else: await pg.reload(); await pg.wait_for_timeout(1500); await at(AT_ESTIMATOR)
    await at(AT_ESTIMATOR); price = await pg.evaluate('Math.round(GAME.E.qpeCost(GAME.S.qubits[0]))')
    for how, act in (('one press of Enter', lambda: once(run)), ('Enter held for ten repeats', lambda: held(run)), ('a double click', lambda: double(run))):
        s = await cost(act); check(s == 0 and await asks() == 1, f'a long run, {how}: the question stays open and nothing is paid ({s})'); await no()
    await pg.set_viewport_size({'width': 820, 'height': 1180}); await pg.wait_for_timeout(500); await pg.locator(run).first.scroll_into_view_if_needed(); a = await pg.locator(run).first.bounding_box(); await jc(run, 600); b = await pg.locator(yes).bounding_box(); await no()
    x, y = [(max(a[p], b[p]) + min(a[p] + a[q], b[p] + b[q])) / 2 for p, q in (('x', 'width'), ('y', 'height'))]
    async def both(): await pg.mouse.dblclick(x, y)
    over = a['x'] < x < a['x'] + a['width'] and b['x'] < x < b['x'] + b['width'] and a['y'] < y < a['y'] + a['height'] and b['y'] < y < b['y'] + b['height']
    s = await cost(both); check(over and s == 0 and await asks() == 1, f'on a tablet, a double click where the answer appears under the finger: the question stays open ({s})')
    await no(); await jc(run, 600); s = await cost(lambda: held(yes)); check(price >= 120 and s == price, f'a press of its own on Run it pays once, also when the key is held ({s} of {price})'); await finish()

# and what it has when the machine has taken its reconstruction
AT_SEARCH = AT_SEAL.replace("GAME.go('shift'); })()", """Object.assign(S.arch.in, {c: t.c, d: t.d}); Object.assign(S.shift, {seen: true, view: 'restore', pick: ['arun', 'mira'], flip: {c: true, d: false}, fault: 'mira', restored: true}); GAME.go('shift'); })()""")

async def saved_tabs(crew):
    pg = crew.pg
    await pg.evaluate("GAME.S.started = GAME.S.frozen = true; GAME.go('lab');")
    other = await pg.context.new_page(); await other.goto(pg.url); await other.wait_for_timeout(600)
    saved = lambda: pg.evaluate("JSON.parse(localStorage.getItem('lost-city-31-player')).tray")
    await pg.evaluate('GAME.ACT.tray({i: 1})'); await pg.wait_for_timeout(2600)
    check(await saved() == 1 and await other.evaluate('GAME.S.tray') == 0, 'an idle tab cannot overwrite a newer save on its clock tick')
    await other.evaluate("window.dispatchEvent(new Event('beforeunload'))")
    check(await saved() == 1, 'closing the idle tab cannot overwrite the newer save')
    await other.evaluate('GAME.ACT.tray({i: 2})'); await pg.wait_for_timeout(2600)
    check(await saved() == 2 and await pg.evaluate('GAME.S.tray') == 1, 'a move in the other tab takes the lead and the first tab keeps quiet')
    await other.close(run_before_unload=False); await pg.wait_for_timeout(2600)
    check(await saved() == 2, 'the newer save survives when its tab vanishes without saving on exit')
    await pg.reload(); await pg.wait_for_timeout(700)
    check(await pg.evaluate('GAME.S.tray') == 2, 'reloading the old tab opens the latest saved progress')

async def main(parts):
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=os.environ.get('CHROME') or None, args=['--no-sandbox', '--disable-background-networking', '--disable-component-update', '--no-first-run', '--disable-sync'])
        async def crew():
            c = Crew(await (await b.new_context(viewport={'width': 1440, 'height': 900})).new_page()); await c.pg.goto('file://' + ROOT + 'lost-city.html?no3d'); await c.pg.wait_for_timeout(500); return c
        c = None
        for name in parts:
            if name == 'play': c = await crew(); await lab(c); await hall(c); await shift(c); await search(c)
            elif name == 'lab': c = await crew(); await lab(c)
            elif name == 'hall': c = await crew(); await c.pg.evaluate(AT_DOORWAY); await hall(c)
            elif name == 'shift': c = await crew(); await c.pg.evaluate(AT_SEAL); await shift(c)
            elif name == 'search': c = await crew(); await c.pg.evaluate(AT_SEARCH); await search(c)
            elif name == 'hints': c = await crew(); await hints(c)
            elif name == 'press': c = await crew(); await press(c)
            elif name == 'save': c = await crew(); await saved_tabs(c)
            else: raise SystemExit(f'no part called {name}')
            check(not c.logs, f'{name}: no console errors or warnings: ' + '; '.join(c.logs[:5])); await c.pg.context.close()
        await b.close()
    print('ALL PASSED' if not FAIL else f'{len(FAIL)} FAILED'); raise SystemExit(1 if FAIL else 0)

asyncio.run(main(sys.argv[1:] or ['play', 'hints', 'press', 'save']))
