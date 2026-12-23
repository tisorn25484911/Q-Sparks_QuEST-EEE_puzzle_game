# Inspector build: jump to every room without earning it, show answers, run every service, print the props.
import asyncio, os, pathlib
from playwright.async_api import async_playwright
HERE = pathlib.Path(__file__).resolve().parent; ROOT = str(HERE.parents[3] / 'html') + '/'; PROPS = str(HERE.parents[4] / 'players' / 'props' / 'marble-gate-props.pdf'); (HERE / 'shots').mkdir(exist_ok=True); OUT = str(HERE / 'shots') + '/v31_insp_'
FAIL = []
def check(cond, msg):
    print(('ok   ' if cond else 'FAIL ') + msg)
    if not cond: FAIL.append(msg)

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=os.environ.get('CHROME') or None, args=['--no-sandbox', '--disable-background-networking', '--disable-component-update', '--no-first-run', '--disable-sync'])
        pg = await b.new_page(viewport={'width': 1600, 'height': 960})
        logs = []; pg.on('console', lambda m: logs.append(f'{m.type}: {m.text}') if m.type in ('error', 'warning') else None); pg.on('pageerror', lambda e: logs.append(f'pageerror: {e}'))
        pg.on('dialog', lambda d: asyncio.ensure_future(d.accept()))
        await pg.goto('file://' + ROOT + 'marble-gate-inspector.html?no3d'); await pg.evaluate('localStorage.clear()'); await pg.reload(); await pg.wait_for_timeout(600)
        async def dc(sel, wait=250): await pg.locator(sel).first.evaluate('e=>e.click()'); await pg.wait_for_timeout(wait)
        async def finish(wait=250): await pg.evaluate('GAME.JOB.end()'); await pg.wait_for_timeout(wait)  # no skip button
        await pg.evaluate('window.__rng = () => 0.2')
        # the door and its keypad, with nothing earned
        await dc('[data-d="jump"][data-v="door"]', 400)
        check(await pg.evaluate('GAME.S.scene') == 'door', 'the door opens in the inspector without a record')
        for k in '744353': await dc(f'[data-act="key"][data-v="{k}"]', 30)
        await dc('[data-act="restore"]', 500); await dc('[data-act="passageSkip"]', 300)
        check(await pg.evaluate('GAME.S.scene') == 'dawn', 'the inspector keypad opens the inner door with the lintel dark')
        await pg.evaluate('GAME.S = GAME.fresh(); GAME.S.answers = true; GAME.render()'); await pg.wait_for_timeout(200)
        # the lab: answers, the desk's estimator run on B at 29 qubits, the optimiser
        await dc('[data-d="jump"][data-v="lab"][data-tray="1"]', 400)
        await pg.evaluate("GAME.S.fw[0] = 'A'; GAME.S.cpl[0] = DATA.molecules[0].mask.map(v => 1 - v); GAME.render()"); await pg.wait_for_timeout(200)
        ds = await pg.evaluate("document.querySelector('#director .dstate').innerText")
        check('Reading survey B' in ds and 'Sample A’s couplings do not match its survey.' in ds and 'Overtime' in ds, 'the desk shows the hint step, the first wrong entry and the overtime')
        check('Hall view' in ds and 'way in not yet seen' in ds, 'the desk shows whether the hall’s way in has been seen')
        await dc('[data-d="hallIntro"]', 400)
        hv = await pg.evaluate("({scene: GAME.S.scene, seen: GAME.S.hall.seen, phase: document.querySelector('.hall-stage').dataset.phase})")
        check(hv['scene'] == 'chamber' and not hv['seen'] and hv['phase'] == 'intro', 'Replay the way in takes the desk to the hall and starts the walk-in ' + str(hv))
        await dc('[data-act="hallSkip"]', 300)
        check(await pg.evaluate('GAME.S.hall.seen') and 'way in seen' in await pg.evaluate("document.querySelector('#director .dstate').innerText"), 'skipping it marks the way in seen on the desk')
        await pg.evaluate("GAME.S.fw[0] = ''; GAME.S.cpl[0] = Array(6).fill(null); GAME.render()"); await pg.wait_for_timeout(150)
        await dc('[data-d="estimate"]', 300); await finish(400)
        check(await pg.evaluate('GAME.S.qpe') and await pg.evaluate('GAME.S.prep[1]') is not None, 'the desk opens the estimator and prepares B before running it')
        await dc('#job [data-j="cancel"]', 200)
        await dc('[data-d="qubits"][data-v="29"]', 200)
        await dc('[data-d="estimate"]', 300); await finish(400)
        await pg.evaluate("(()=>{const bs=[...document.querySelectorAll('#job-list button')];let best=null,bn=-1;bs.forEach(b=>{const n=+b.textContent.split(', ').pop();if(n>bn){bn=n;best=b}});best.click();})()"); await pg.wait_for_timeout(300)
        print('estimator on B at 29 qubits:', await pg.locator('#job-cap').inner_text())
        await pg.screenshot(path=OUT + 'run_estimator_B_29.png')
        await dc('#job [data-j="cancel"]', 200)
        await dc('[data-d="optimise"]', 300); await finish(400)
        print('optimiser on B:', await pg.locator('#job-cap').inner_text()); await dc('#job [data-j="cancel"]', 200)
        await dc('[data-d="jump"][data-v="lab"][data-tray="0"]', 300)
        await pg.evaluate('GAME.S.svc[0] = "quantum"; GAME.S.qpe = false; GAME.render()'); await pg.wait_for_timeout(200)
        await pg.screenshot(path=OUT + 'desk_lab_gate.png', full_page=False)
        await dc('[data-d="openStair"]', 400)
        check(await pg.evaluate('GAME.S.gate') and await pg.evaluate('GAME.S.scene') == 'chamber', 'Open the doorway files four sound certificates and goes to the hall')
        # the archive from the desk
        ds = await pg.locator('#director').inner_text()
        check('asleep' in ds and await pg.locator('.archive.asleep').count() == 1 and await pg.locator('.seal-box').count() == 0, 'in the hall the terminal sleeps, the desk says so, and the keeper’s square stays hidden')
        await dc('[data-d="pass"]', 300); await finish(400)
        check(await pg.locator('.forecast tr').count() == 5 and await pg.evaluate('GAME.S.arch.woke'), 'the desk wakes the terminal with the walls’ words and runs a pass with its forecast')
        await dc('#job [data-j="close"]', 300)
        ds = await pg.locator('#director').inner_text()
        check('Grover’s machine locked' in ds and 'whole, 0 looks' in ds and await pg.locator('.grover-mode.locked').count() == 1, 'after the pass the desk shows Grover’s machine still locked')
        check(await pg.locator('.seal-box').count() == 0 and 'lock box shut' in ds, 'the lock box stays shut until it is opened')
        await dc('[data-d="openBox"]', 300)
        check('lock box open' in await pg.locator('#director').inner_text() and await pg.locator('.lockbox .lock-step').count() == 3, 'the desk opens the keeper’s lock box')
        check(await pg.evaluate("(document.querySelector('.seal-box .answer') || {}).textContent") == 'ΔΙΟΔΩΡΟΣ, entry 289, seal 3436', 'the inspector’s answers give the keeper, his entry and his seal beside the seal box')
        await dc('[data-d="breakSeal"]', 400)
        check(await pg.evaluate('GAME.S.seal.broken && GAME.S.scene === "shift"') and await pg.locator('.shift[data-beat]').count() == 1, 'Break the seal goes to the last shift and plays its opening')
        # the last shift from the desk: every step, set up so that everything before it is done
        desk = lambda: pg.evaluate("document.querySelector('#director .dstate').innerText.replace(/\\s+/g, ' ')")
        want = {'opening': ('compare', 'compare', 'opening not yet seen'), 'compare': ('compare', 'compare', 'opening seen, no scan chosen'), 'restore': ('restore', 'restore', 'Arun and Mira chosen third stone as found, fourth stone as found, scanner not named, 0 refusals'),
                'account': ('restore', 'fault', 'third stone turned over, fourth stone as found, scanner Mira, 0 refusals'), 'scan': ('scan', 'pass', 'scanner Mira, reconstruction accepted'), 'tune': ('tune', 'register', '5 qubits, 10,000 turns, 1 sample, 0 estimates and 0 runs in the log'), 'record': ('record', 'alphabet', 'record found')}
        for v, (view, hint, line) in want.items():
            await dc(f'[data-d="shift"][data-v="{v}"]', 250); ds = await desk()
            got = await pg.evaluate('[GAME.S.scene, GAME.LS.view(), GAME.E.hintStep(GAME.S).type, !!GAME.LS.opening()]')
            check(got == ['shift', view, hint, v == 'opening'] and line in ds, f'the desk sets up the last shift at “{v}”, with its hint step and state (got {got})')
        check(await pg.evaluate('GAME.S.shift.time') < 5 and 'in this room' in await desk(), 'the desk times this room on its own stopwatch')
        answers = lambda: pg.evaluate("[...document.querySelectorAll('.shift .answer')].map(a => a.textContent).join()")
        for v, says in ('compare', 'Arun and Mira'), ('restore', 'Arun and Mira,Turned over,As you found it,Mira'):
            await dc(f'[data-d="shift"][data-v="{v}"]', 250); check(await answers() == says, f'at “{v}” the inspector’s answer reads {says} (got {await answers()})')
        # the reconstruction filled in for the organiser is the right one, and one press shows the proof
        await dc('[data-d="shift"][data-v="account"]', 250); check(await pg.evaluate('GAME.E.surveyProblem(GAME.S.shift)') is None and await pg.locator('.chip[aria-pressed="true"]').count() == 3, 'the desk fills in the right reconstruction and leaves it to be submitted')
        await dc('[data-act="submit"]', 200); await pg.evaluate('GAME.LS.ACT.shiftSkip()'); await pg.wait_for_timeout(500); check(await pg.locator('.told.held').count() == 4 and 'reconstruction accepted' in await desk(), 'which the machine then accepts')
        # Grover's machine from the desk: estimates, runs, the odds only the desk may show, and the prices beside every shortcut
        await dc('[data-d="shift"][data-v="tune"]', 250); check(await answers() == '40,820,000,About 8, then aisle 12' and 'register out of reach, no run can be bought' in await desk(), f'at the machine the answers give a register, turns and samples that work (got {await answers()})')
        pen = lambda: pg.evaluate('GAME.S.penalty'); angle = lambda: pg.locator('#t-angle').inner_text()
        for turns, deg in (10000, '1.09°'), (100000, '10.93°'), (1500000, '163.92°'), (3000000, '327.85°\npast the end of the dial'):
            p0 = await pen()
            if turns == 3000000: await pg.evaluate('GAME.S.arch.turns = 3000000; GAME.render()'); await dc('#est-go', 1900)
            else: await dc(f'[data-d="grover"][data-turns="{turns}"]', 1900)
            check(await angle() == deg and await pen() - p0 == 60, f'an estimate at {turns:,} turns costs 60 s and reads {deg.split()[0]}, also where the dial ends (got {await angle()!r})')
        await pg.screenshot(path=OUT + 'run_grover_overshoot.png'); labels = await pg.evaluate("[...document.querySelectorAll('[data-d=\"search\"]')].map(b => b.textContent)")
        check([x.split(', ')[-1] for x in labels] == ['0:35', '1:10', '0:42', '2:06', '5:50', '1:04', '1:35'], f'every run on the desk is priced as the console prices it (got {labels})')
        # the mission clock, frozen at the balances the rules turn on
        ask = lambda: pg.evaluate("(document.querySelector('#modal[open] #ask') || {}).innerText || ''"); left = lambda: pg.evaluate('Math.round(GAME.S.remaining)')
        await dc('[data-d="shift"][data-v="tune"]', 250); await dc('[data-d="freeze"]', 150); await pg.evaluate('GAME.S.arch.reg = 40; GAME.S.arch.turns = 800000; GAME.render()')
        await dc('[data-d="clock"][data-s="480"]', 200); await pg.evaluate('GAME.S.arch.samples = 64; GAME.render()'); await pg.wait_for_timeout(150)
        table = await pg.evaluate("[...document.querySelectorAll('#run-block tr')].map(r => r.innerText.replace(/\\s+/g, ' ').trim())"); share = lambda: pg.locator('#run-block .price-share').inner_text()
        check(table == ['Mission time left 08:00', 'Preparation 00:30', 'Extra register time 00:00', '64 samples 05:20', 'Run Grover’s machine 05:50', 'Left after this run 02:10'] and await share() == 'Uses at least half', f'with 8:00 left, 64 samples read as the console should put them (got {table})')
        await pg.evaluate('GAME.S.arch.samples = 8; GAME.render()'); await pg.wait_for_timeout(150); check(await pg.locator('[data-price="total"]').inner_text() == '01:10' and await pg.locator('#run-block [data-price="after"]').inner_text() == '06:50' and await share() == 'Uses part of the window', 'eight samples cost 01:10 and leave 06:50')
        await pg.screenshot(path=OUT + 'desk_settings.png', full_page=False)
        await pg.evaluate('GAME.S.arch.samples = 4; GAME.render()'); await dc('[data-d="clock"][data-s="100"]', 200); check(await share() == 'Uses at least half', 'a run of 0:50 with 1:40 left takes exactly half')
        await dc('#run-go', 400); q = await ask(); check('Is it worth the time?' in q and '50 seconds' in q and 'at least half of what you have left' in q, 'so it asks first: ' + q.replace('\n', ' ')); await dc('#modal [data-c="no"]', 200)
        check(await left() == 100 and await pg.evaluate('GAME.S.shift.trials.length') == 0, 'Not now leaves 1:40 and buys nothing')
        await dc('#run-go', 450); await dc('#modal [data-c="yes"]', 300); check(await left() == 50 and await pg.evaluate('GAME.S.shift.run.fee') == 50, 'Run it leaves 0:50'); await finish(300); await dc('#job [data-j="cancel"]', 200)
        ds = await desk(); own = await pg.evaluate('GAME.S.shift.run.own'); check('waiting run' in ds and f'on label {own}, aisle 12 holds' in ds and f'would open {own}' in ds and 'one sample finds the record 39.61% of the time (99.80% if nothing slipped)' in ds, 'only the desk shows the odds, the label of the record and what the waiting run holds')
        check(await share() == 'Uses all remaining time' and await pg.locator('#run-block [data-price="after"]').inner_text() == '00:00', 'a price that takes the last second says so')
        await dc('[data-d="clock"][data-s="20"]', 200); check(await pg.locator('#run-block [data-price="after"]').inner_text() == '−00:30' and 'past the landing window' in (await share()).lower(), 'with 0:20 left the console projects 0:30 of overtime')
        await dc('#run-go', 450); q = await ask(); check(q.lower().count('past the landing window') == 1 and '0:30 into overtime' in q and 'will replace its samples' in q, 'one window warns of the overtime and of the samples that would be replaced: ' + q.replace('\n', ' ')); await dc('#modal [data-c="no"]', 200)
        check(await left() == 20 and await pg.evaluate('!!GAME.S.shift.run'), 'and Not now keeps both the time and the samples'); await dc('[data-d="freeze"]', 100); await dc('[data-d="clock"][data-s="3600"]', 150)
        # a run from the desk, read to the end
        await dc('[data-d="search"][data-turns="800000"][data-n="8"]', 400); await finish(300); await dc('#job-list [data-bin="12"]', 150); await dc('[data-j="do"]', 1300); await dc('[data-j="close"]', 400)
        await pg.wait_for_function('GAME.LS.view() === "record"', timeout=7000)
        check(await pg.evaluate('GAME.S.slip.ok') is True, 'a run from the desk, checked in aisle 12, returns the record')
        req = await pg.evaluate('[GAME.S.arch.in.a, GAME.S.arch.in.b, GAME.S.arch.in.c.join(""), GAME.S.arch.in.d.join("")]')
        check(req == ['ΗΛΙΟΣ', 'ΥΔΩΡ', 'jfi', 'klcl'], f'the desk fills the request with the true words and signs (got {req})')
        await pg.screenshot(path=OUT + 'desk_chamber.png', full_page=False)
        await dc('[data-d="jump"][data-v="dawn"]', 400)
        await pg.screenshot(path=OUT + 'dawn.png', full_page=False)
        # print the props to PDF
        await pg.evaluate('DIRECTOR.buildPrint()')
        await pg.emulate_media(media='print')
        props = await pg.evaluate("[...document.querySelectorAll('.pp')].map(p => p.innerText)")
        check(len(props) == 11 and all(w in props[9] for w in ('Arun', 'Mira', 'Sol', 'Same end', 'Your reconstruction', 'Two scans that disagree', 'Third stone', 'Fourth stone', 'The reversed scanner')) and 'quarter of a circle' in props[10] and 'write down the shelf numbers' in props[10] and 'One coil of the stabiliser broke in the war' in props[10] and 'What you have tried' in props[10] and not any('quarter of a circle' in p for p in props[:10]), 'the props have eleven pages, the recordings and the reconstruction to fill in on the tenth, and the manual page with its handwritten note and the word about the broken coil, with room for the crew’s trials, last')
        check(not any(a in ' '.join(props) for a in ('3725', '3436', '744353', 'ΔΙΟΔΩΡΟΣ', 'ΑΣΠΙΣ', 'SHIELD', '800,000', '820,000', '823,549', '40 qubits', 'aisle 12', 'H37')), 'no page of the props gives an answer')
        # at the width of an A4 page: nothing on a printed page may run into its neighbour, over the edge of its box or fade into the paper
        await pg.set_viewport_size({'width': 703, 'height': 1000}); await pg.wait_for_timeout(150)
        clash = await pg.evaluate('''() => { const bad = [], R = e => e.getBoundingClientRect(), name = e => (e.textContent || e.className.baseVal || e.className || e.tagName).trim().slice(0, 30);
          for (const box of document.querySelectorAll('.pp-scan, .pp-grid, .pp-rows p, .pp-words, .pp-key, .mark.joined')) { const k = [...box.children];
            k.forEach((a, i) => k.slice(i + 1).forEach(b => { const x = R(a), y = R(b); if (Math.min(x.right, y.right) - Math.max(x.left, y.left) > 1 && Math.min(x.bottom, y.bottom) - Math.max(x.top, y.top) > 1) bad.push(`${name(a)} over ${name(b)}`); })); }
          for (const e of document.querySelectorAll('.pp-scan > *, .pp-scan .mark *')) { const box = R(e.closest('.pp-scan > *')), r = R(e); if (r.right > box.right + 1 || e.scrollWidth > e.clientWidth + 1 && e.clientWidth) bad.push(`${name(e)} runs out of its column`); }
          for (const e of document.querySelectorAll('.pp *')) if (e.childNodes.length && [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) { const c = getComputedStyle(e).color.match(/[\\d.]+/g).map(Number); if (0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2] > 120) bad.push(`${name(e)} is too pale to print`); }
          return bad; }''')
        check(not clash, f'on the printed pages nothing overlaps, runs out of its box or prints too pale (got {clash[:6]})')
        await pg.pdf(path=PROPS, format='A4', print_background=True, margin={'top': '12mm', 'bottom': '12mm', 'left': '12mm', 'right': '12mm'})
        check(not logs, 'no console errors or warnings: ' + '; '.join(logs[:5]))
        await b.close()
    print('ALL PASSED' if not FAIL else f'{len(FAIL)} FAILED')

asyncio.run(main())
