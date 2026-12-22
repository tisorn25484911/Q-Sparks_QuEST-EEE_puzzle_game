"""Screen captures for the edition 3.1 decks.

Player captures give no answers: couplings unset or all intact, lamps dark, no trial energy shown, no record, an empty
alphabet, and job titles stripped of anything that would hint at a code. Coordinator captures come from the inspector.
"""
import asyncio, os, json, pathlib
from playwright.async_api import async_playwright
from PIL import Image

DIST = (pathlib.Path(__file__).resolve().parents[5] / 'html').as_uri() + '/'
OUT = pathlib.Path(__file__).resolve().parent / 'img'
MODAL = "(()=>{const bs=[...document.querySelectorAll('#job-list button')];let best=null,bn=-1;bs.forEach(b=>{const n=+b.textContent.split(', ').pop();if(n>bn){bn=n;best=b}});best.click();})()"
BOX = json.loads((OUT / 'boxes.json').read_text())


async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=os.environ.get('CHROME') or None, args=['--no-sandbox', '--use-angle=vulkan', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        pg = await b.new_page(viewport={'width': 1440, 'height': 900}, device_scale_factor=2)
        pg.set_default_timeout(180000)
        await pg.goto(DIST + 'marble-gate.html?still3d'); await pg.evaluate('localStorage.clear()'); await pg.reload(); await pg.wait_for_timeout(500)
        await pg.add_style_tag(content='*{transition:none!important;animation:none!important} html{scroll-behavior:auto!important}')
        await pg.evaluate('window.__rng = () => 0.5')

        async def ev(js, wait=250, page=None):
            await (page or pg).evaluate(js); await (page or pg).wait_for_timeout(wait)

        async def el(sel, name, parts=None, page=None):
            page = page or pg
            await page.evaluate('document.activeElement && document.activeElement.blur()'); await page.wait_for_timeout(80)
            await page.locator(sel).first.screenshot(path=str(OUT / f'{name}.png'))
            if parts is not None:
                BOX[name] = await page.evaluate('''([sel, parts]) => {
                  const root = document.querySelector(sel).getBoundingClientRect(), out = {W: root.width, H: root.height};
                  for (const [k, q] of Object.entries(parts)) {
                    const [css, idx] = Array.isArray(q) ? q : [q, 0];
                    const n = document.querySelectorAll(css)[idx]; if (!n) { out[k] = null; continue; }
                    const r = n.getBoundingClientRect(); out[k] = [r.left - root.left, r.top - root.top, r.width, r.height];
                    if (n.tagName === 'svg' && n.viewBox && n.viewBox.baseVal) out[k + '_vb'] = [n.viewBox.baseVal.width, n.viewBox.baseVal.height];
                  }
                  return out; }''', [sel, parts])

        async def full(name, parts=None, page=None):
            page = page or pg
            await page.evaluate('document.activeElement && document.activeElement.blur()'); await page.wait_for_timeout(80)
            await page.screenshot(path=str(OUT / f'{name}.png'))
            if parts is not None:
                BOX[name] = await page.evaluate('''(parts) => {
                  const out = {W: innerWidth, H: innerHeight};
                  for (const [k, q] of Object.entries(parts)) {
                    const [css, idx] = Array.isArray(q) ? q : [q, 0];
                    const n = document.querySelectorAll(css)[idx]; if (!n) { out[k] = null; continue; }
                    const r = n.getBoundingClientRect(); out[k] = [r.left, r.top, r.width, r.height];
                  }
                  return out; }''', parts)

        # dispatch: Earth from orbit in 3D, once its imagery has loaded
        await pg.wait_for_function('MG3D.active === "orbit" && MG3D.debug.scene() && MG3D.debug.scene().ready', timeout=180000)
        await ev('MG3D.debug.renderAt(1.1, 1/30, 2)', 600)
        await full('p_dispatch')
        # the lab, top of the screen
        await ev('GAME.ACT.begin()', 1200); await ev('window.scrollTo(0, 0)'); await ev('MG3D.debug.renderAt(4, 1/30, 60)', 600)
        await full('p_lab_top', {'rooms': '.rooms', 'hint': '[data-act="hint"]', 'pause': '[data-act="pause"]', 'clock': '#clock', 'trays': '.trays', 'survey': '.film', 'bench': '.instrument'})
        await pg.set_viewport_size({'width': 1440, 'height': 1400}); await pg.wait_for_timeout(200)
        await el('.film', 'p_survey', {'head': '.film-head', 'note': '.film-note', 'scan': '.film .scan', 'verse': '.verse-line'})
        # bench, estimator locked: lamps dark
        await ev('GAME.S.fw[0] = "A"; GAME.S.cpl[0] = [0,0,0,0,0,0]; GAME.S.svc[0] = "quantum"; GAME.render()')
        await el('.instrument', 'p_bench_locked', {'fw': ['.instrument fieldset', 0], 'cpl': ['.instrument fieldset', 1], 'svc': ['.instrument fieldset', 2], 'gate': '.instrument .gate', 'lamps': '.lamps', 'open': '[data-act="gate"]', 'run': '[data-act="run"]'})
        # bench, estimator open but this sample not prepared
        await ev('GAME.S.qpe = true; GAME.render()')
        await el('.instrument', 'p_bench_open', {'svc': ['.instrument fieldset', 2], 'prep': '.instrument .prep', 'trial': '.trial', 'prepare': '[data-act="prep"]', 'run': '[data-act="run"]'})
        # optimiser: three runs on A (every team sees the same runs), the window after the third
        await ev('GAME.S.qpe = false; GAME.S.svc[0] = "classical"; GAME.render()')
        for r in range(3):
            await ev('GAME.ACT.run()', 300); await ev('GAME.JOB.end()', 300)
            if r < 2: await ev('document.querySelector(\'#job [data-j="cancel"]\').click()', 200)
        await el('#job .job', 'p_job_optimiser', {'scan': '#job-plot .scan', 'chart': '#job-plot > div:nth-child(2) svg', 'cap': '#job-cap', 'file': '#job-actions [data-j="file"]', 'discard': '#job-actions [data-j="cancel"]'})
        await ev('document.querySelector(\'#job [data-j="cancel"]\').click()', 200)
        await el('.results', 'p_results')
        # estimator: circuit mid-run and the readout at 16 qubits, titles without the prepared energy
        await ev('GAME.S.qpe = true; GAME.S.prep[0] = DATA.encoding.samples.A.average; GAME.S.svc[0] = "quantum"; GAME.S.qubits[0] = 8; GAME.render()')
        await ev('GAME.ACT.run()', 200)
        await ev("document.querySelector('#job .job-sub').textContent = 'Sample A, 8 phase qubits'; GAME.JOB.run.hold = true; GAME.JOB.run.pos = 0.61; GAME.JOB.run.draw(0.61)", 300)
        await el('#job .job', 'p_job_sampling', {'svg': '#job-plot svg', 'hold': '[data-j="hold"]', 'scrub': '#job-scrub', 'speeds': '.speeds', 'cancel': '#job-transport [data-j="cancel"]'})
        await ev('GAME.JOB.stop(); GAME.S.qubits[0] = 16; GAME.render()')
        await ev('GAME.ACT.run()', 200); await ev('GAME.JOB.end()', 400)
        await ev(MODAL, 400); await ev("document.querySelector('#job .job-sub').textContent = 'Sample A, 16 phase qubits'", 100)
        await el('#job .job', 'p_job_readout', {'over': ['#job-plot svg', 0], 'close': ['#job-plot svg', 1], 'list': '#job-list', 'cap': '#job-cap', 'file': '#job-file button', 'stepper': '#job .job-qubits .stepper', 'again': '[data-j="again"]', 'cost': '#job-qcost', 'discard': '#job-actions [data-j="cancel"]'})
        await ev('GAME.JOB.stop(); GAME.render()')
        # lock with two optimiser certificates, and the night log
        await ev('GAME.S.certs = {0: {E: -288.4, dp: 1, svc: "classical", fw: "A", mask: [0,0,0,0,0,0], run: 1}, 1: {E: -280.4, dp: 1, svc: "classical", fw: "B", mask: [0,0,0,0,0,0], run: 1}}; GAME.render()')
        await el('.lockplate', 'p_lock', {'plate': '.lockplate .plate', 'shelf': '.shelf', 'dials': '.dials', 'pull': '[data-act="pull"]'})
        await el('.nightlog', 'p_nightlog')
        # the chamber in 3D, after the way in: the resting view with its scanner tabs, then a close look at wall A
        PIECES = ['wallA', 'wallB', 'copyC', 'copyD', 'notebook', 'manual', 'terminal']
        await ev('GAME.S.certs = {}; GAME.S.gate = true; GAME.S.hall.seen = true; GAME.go("chamber")', 500)
        await pg.wait_for_function('MG3D.active === "hall" && MG3D.debug.scene() && MG3D.debug.scene().ready', timeout=240000)
        await ev('window.scrollTo(0, 0)'); await ev('MG3D.debug.renderAt(3, 1/30, 90)', 600)
        await el('.hall-stage', 'p_hall3d', dict({k: f'[data-key="scan-{k}"] .scan-card' for k in PIECES}, note='.scan-note'))
        await ev('document.querySelector(\'[data-key="scan-wallA"]\').click()', 300); await ev('MG3D.debug.renderAt(6, 1/30, 120)', 600)
        await el('.hall-stage', 'p_hall3d_close', {'panel': '.scan-panel', 'name': '.scan-panel .scan-top', 'read': '.scan-panel .scan-read', 'say': '.scan-panel .scan-say', 'full': '[data-act="hallFull"]', 'back': '[data-act="hallBack"]'})
        await ev('GAME.ACT.hallBack()', 300)
        # papers, then the archive terminal asleep, asking for the walls' words
        await el('.papers', 'p_papers')
        await el('.archive', 'p_archive', {'story': '.arch-story', 'prompt': '.screen-line', 'wallA': ['.word-field', 0], 'wallB': ['.word-field', 1], 'pairs': '.pairs', 'wake': '[data-act="wake"]'})
        # the terminal awake, its words strip blank: the briefing must not show what the signs are, nor the keeper's page
        await ev('GAME.S.arch.woke = true; GAME.render()', 300)
        await pg.add_style_tag(content='.archive.awake .seal-box { display: none !important; }')
        await el('.archive', 'p_awake', {'story': '.arch-story', 'shelves': '.shelf-stage', 'kept': '.words-kept', 'pass': ['.mode', 0], 'cost': '.cost-line', 'grover': '.grover-mode', 'lock': '.sealed-note'})
        await pg.add_style_tag(content='.archive.awake .seal-box { display: block !important; }')
        await ev('GAME.S.arch.woke = false; GAME.render()', 200)
        # the classical pass ticker, title stripped of the hall's size
        await ev('GAME.S.arch.in = {a: "", b: "", c: ["", "", ""], d: ["", "", "", ""]}; GAME.S.arch.woke = true; GAME.render()')
        await ev('GAME.ACT.pass()', 200)
        await ev("document.querySelector('#job .job-sub').textContent = ''; GAME.JOB.run.hold = true; GAME.JOB.run.pos = 0.45; GAME.JOB.run.draw(0.45)", 300)
        await el('#job .job', 'p_job_pass', {'count': '.pass-count', 'rows': '.pass-rows'})
        await ev('GAME.JOB.stop(); GAME.S.arch.sized = false; GAME.S.arch.woke = false; GAME.S.searches = 0; GAME.render()')
        # a Grover run mid-way: every condition left out, 30 register qubits, 6,000 turns (still rising, no answer shown)
        await ev('GAME.S.arch.sized = true; GAME.S.arch.reg = 30; GAME.S.arch.turns = 6000; GAME.render()')
        await ev('GAME.JOB.grover(30, 6000)', 200)
        await ev('GAME.JOB.run.hold = true; GAME.JOB.run.pos = 0.62; GAME.JOB.run.draw(0.62)', 300)
        await el('#job .job', 'p_job_grover', {'circuit': '.grover-circuit', 'lean': '.lean', 'chance': '.chance', 'transport': '#job-transport'})
        await ev('GAME.JOB.stop(); GAME.render()')

        # coordinator captures from the inspector
        ip = await b.new_page(viewport={'width': 1600, 'height': 900}, device_scale_factor=2)
        ip.set_default_timeout(180000)
        await ip.goto(DIST + 'marble-gate-inspector.html?still3d'); await ip.evaluate('localStorage.clear()'); await ip.reload(); await ip.wait_for_timeout(500)
        await ip.add_style_tag(content='*{transition:none!important;animation:none!important}')
        await ip.evaluate('window.__rng = () => 0.5')
        await ev('document.querySelector(\'[data-d="jump"][data-v="lab"][data-tray="0"]\').click()', 500, ip)
        await ev('document.querySelector(\'[data-d="answers"]\').click()', 400, ip)
        await ev('GAME.S.svc[0] = "quantum"; GAME.render(); window.scrollTo(0, 0)', 300, ip)
        await ev('MG3D.debug.renderAt(4, 1/30, 60)', 600, ip)
        await full('c_desk_lab', {'goto': ['#director h3', 0], 'view': ['#director h3', 1], 'moment': ['#director h3', 2], 'run': ['#director h3', 3], 'archive': ['#director h3', 5], 'desk': '#director'}, page=ip)
        await el('.instrument', 'c_bench_gate', {'gate': '.instrument .gate'}, page=ip)
        # estimator at 25 qubits on A with the true couplings
        await ev('const S = GAME.S; S.fw[0] = "A"; S.cpl[0] = DATA.molecules[0].mask.slice(); S.svc[0] = "quantum"; S.qpe = true; S.prep[0] = DATA.encoding.samples.A.average; S.qubits[0] = 25; GAME.render(); GAME.ACT.run()', 300, ip)
        await ev('GAME.JOB.end()', 400, ip); await ip.evaluate(MODAL); await ip.wait_for_timeout(400)
        await el('#job .job', 'c_estimator_25', {'over': ['#job-plot svg', 0], 'close': ['#job-plot svg', 1], 'list': '#job-list', 'cap': '#job-cap', 'file': '#job-file button', 'stepper': '#job .job-qubits .stepper'}, page=ip)
        await ev('GAME.JOB.stop(); GAME.render()', 200, ip)
        # the archive with the answers and the best run
        # the keeper's seal with the answers: the seven words struck and the roll halved down to the keeper
        await ev('GAME.S.gate = true; GAME.S.hall.seen = true; GAME.S.arch.in = GAME.E.archiveTruth(); GAME.S.arch.woke = true; GAME.S.arch.sized = true; GAME.go("chamber")', 500, ip)
        strike = await ip.evaluate('''() => { const SE = DATA.seal, B = SE.board.map(r => [...r]), n = B.length, key = {a: 'Η', b: 'Λ', c: 'Ι', d: 'Ο', e: 'Σ', f: 'Υ', g: 'Δ', h: 'Ω', i: 'Ρ'}, hit = new Set();
          for (const w of SE.words) { const word = [...w].map(x => key[x]);
            for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) for (const [dr, dc] of [[0,1],[0,-1],[1,0],[-1,0],[1,1],[-1,-1],[1,-1],[-1,1]])
              if (word.every((ch, k) => { const a = r + dr * k, b = c + dc * k; return a >= 0 && b >= 0 && a < n && b < n && B[a][b] === ch; })) word.forEach((_, k) => hit.add((r + dr * k) * n + c + dc * k)); }
          return [...hit]; }''')
        await ev(f'GAME.S.seal.strike = {json.dumps(strike)}; GAME.S.seal.looks = [500, 250, 375, 312, 281, 296, 288, 292, 290, 289]; GAME.S.seal.last = 289; GAME.S.seal.box = true; GAME.render()', 300, ip)
        await ip.set_viewport_size({'width': 1600, 'height': 1200}); await ev("document.querySelector('.seal-box').scrollIntoView({block: 'center'})", 300, ip)
        await ip.set_viewport_size({'width': 1600, 'height': 2900}); await ev("document.querySelector('.seal-box').scrollIntoView({block: 'center'})", 300, ip)
        await ev("(() => { const ol = document.querySelector('#folders'), f = ol.querySelector('[data-n=\"289\"]').parentNode; ol.scrollTop = f.offsetTop - ol.clientHeight / 2; })()", 200, ip)
        await el('.seal-box', 'c_seal', {'note': '.keeper-note', 'words': '.seal-words', 'tiles': '.seal-board', 'left': '.seal-left', 'list': '.roll-list', 'seal': '.seal-seal'}, page=ip)
        await ip.set_viewport_size({'width': 1600, 'height': 1700})
        await el('.seal-roll', 'c_seal_roll', {'drawer': '.roll-drawer', 'list': '.roll-list', 'ask': '.roll-ask'}, page=ip)
        await ev('GAME.S.seal.broken = true; GAME.S.arch.reg = 40; GAME.S.arch.turns = 823549; GAME.render()', 300, ip)
        # the terminal is taller than the 900 px window: capture it in a taller one, centred below the fixed top bar
        await ip.set_viewport_size({'width': 1600, 'height': 1400}); await ev("document.querySelector('.archive').scrollIntoView({block: 'center'})", 300, ip)
        await el('.archive', 'c_archive', {'kept': '.words-kept', 'sample1': ['.copy-field', 0], 'sample2': ['.copy-field', 1], 'grover': '.grover-mode'}, page=ip)
        await ip.set_viewport_size({'width': 1600, 'height': 900}); await ip.wait_for_timeout(200)
        await ev('GAME.ACT.pass()', 200, ip); await ev('GAME.JOB.end()', 400, ip)
        await el('#job .job', 'c_pass', {'table': '.forecast'}, page=ip)
        await ev('GAME.JOB.stop(); GAME.render()', 200, ip)
        # the search window is taller than a 900 px window: capture it whole in a taller one
        await ip.set_viewport_size({'width': 1600, 'height': 1200}); await ip.wait_for_timeout(200)
        await ev('GAME.ACT.grover()', 200, ip); await ev('GAME.JOB.end()', 400, ip)
        await el('#job .job', 'c_grover_best', {'circuit': '.grover-circuit', 'lean': '.lean', 'chance': '.chance', 'cap': '#job-cap'}, page=ip)
        await ev('GAME.JOB.stop(); GAME.render()', 200, ip)
        await ip.set_viewport_size({'width': 1600, 'height': 900}); await ip.wait_for_timeout(200)
        await el('.archive .slip', 'c_record', page=ip)
        (OUT / 'boxes.json').write_text(json.dumps(BOX, indent=1))
        await b.close()

    dims = json.loads((OUT / 'dims.json').read_text())
    for f in sorted(OUT.glob('*.png')):
        im = Image.open(f)
        if f.stat().st_size > 900_000 and f.stem not in ('logo',):
            rgb = im.convert('RGB'); rgb.save(f.with_suffix('.jpg'), quality=90); f.unlink(); dims[f.stem + '.jpg'] = list(rgb.size); dims.pop(f.name, None)
        else:
            dims[f.name] = list(im.size)
    (OUT / 'dims.json').write_text(json.dumps(dims, indent=1))
    print('captured', len(dims), 'images')

asyncio.run(main())
