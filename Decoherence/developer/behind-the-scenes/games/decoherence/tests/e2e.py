#!/usr/bin/env python3
"""Play the player build of Decoherence as a crew would.

    python3 tests/e2e.py             all parts side by side, about a minute
    python3 tests/e2e.py whole       one part: whole, wrong, clock, safe, press or keys
Needs Playwright with Google Chrome. BROWSER=firefox or BROWSER=webkit (Safari's engine) plays the same parts there, without the 3D room.
"""
import json
from crew import Crew, main, HTML

RIGHT = ['f01', 'f10', 'f21', 'f31', 'f40']
# text that falls short of the contrast it needs: 4.5 to 1, or 3 to 1 when it is large
CON = """() => { const L = c => { const v = c.map(x => { x /= 255; return x <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4; }); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; }, P = s => (s.match(/[\\d.]+/g) || []).map(Number), bad = [];
      for (const e of document.querySelectorAll(document.querySelector('dialog[open]') ? 'dialog[open] *' : '#work *, #hud *')) { const t = [...e.childNodes].filter(n => n.nodeType === 3 && n.textContent.trim()).map(n => n.textContent.trim()).join(' '); if (!t || !e.offsetParent || e.closest('[disabled], svg, [aria-hidden=true], .old')) continue; let b = e, bg = P(getComputedStyle(document.body).backgroundColor); while (b) { const q = P(getComputedStyle(b).backgroundColor); if (q.length && (q[3] ?? 1) > .85) { bg = q; break; } b = b.parentElement; } const s = getComputedStyle(e), a = L(P(s.color)), z = L(bg), r = (Math.max(a, z) + .05) / (Math.min(a, z) + .05), big = parseFloat(s.fontSize) >= 24 || (parseFloat(s.fontSize) >= 18.6 && +s.fontWeight >= 700); if (r < (big ? 3 : 4.5)) bad.push([t.slice(0, 24), +r.toFixed(2)]); } return bad; }"""
# words that are wider than the box they stand in
CUT = "[...document.querySelectorAll('#work *, .words *')].filter(e => e.offsetParent && !e.closest('svg') && getComputedStyle(e).display !== 'inline' && e.scrollWidth > e.clientWidth + 2).map(e => e.textContent.trim().slice(0, 24))"
STEPS = ('store', 'recipe', 'predict', 'bridge', 'measure', 'explain', 'fresh', 'run', 'count')


def store(c, last=64, limit=30, request=16384):
    for n, g in [(28, 4), (29, 8), (30, 16), (31, 32), (32, last)]: c.keys(f'job{n}', f'stop{g}')
    c.keys(f'limit{limit}', f'request{request}', 'testStore')
def drops(c):   # jobs carried with the mouse to every size, and let go near both edges of its column
    off, slid, n, m = [], 0, 0, c.pg.mouse
    for g in (2, 4, 8, 16, 32, 64, 128):
        for dx in (.2, .8):
            job = 28 + n % 5; n += 1; a = c.pg.locator(f'.job[data-n="{job}"]').bounding_box(); col = c.pg.locator(f'.stop[data-stop="{g}"]'); s = col.bounding_box()
            m.move(a['x'] + a['width'] / 2, a['y'] + a['height'] / 2); m.down(); m.move(s['x'] + s['width'] * dx, s['y'] + s['height'] * .4, steps=12); slid += abs(col.bounding_box()['x'] - s['x']) > 2; m.up(); c.rest(250)
            if c.js(f'GAME.S.store.place[{job}]') != g: off.append((job, g))
    return off, slid
def pg_open(c): return c.pg.locator('dialog[open]').count()
def counts(c, v):
    for i, k in enumerate(v): c.pg.focus(f'[data-key="more{i}"]'); c.pg.keyboard.press(str(k))


def whole(p):   # from the letter to the debrief, with the live 3D room, every click a real one
    c = Crew(p, ''); pg = c.pg
    c.check('Find out why the signal faded' in c.text('.letter .mission'), 'the letter names the goal before anything starts'); c.check('opposite ways' in c.text('.letter') and 'one hour' in c.text('.letter'), 'and says what Nok has to choose')
    c.check(c.js('GAME.S.deadline') is None and c.js("document.querySelectorAll('video, audio').length") == 0, 'the clock waits, and the page holds no film and no sound'); c.check(pg.locator('#hud button').count() == 0, 'the first page has only the name of the game in its bar'); c.key('take'); c.rest(900)
    c.check(c.js("[...document.querySelectorAll('.tools > *')].map(e => e.dataset.key || e.id).join()") == 'hint,evidence,pause,clock' and c.text('.tool.hint') == 'Hint free', 'the bar holds the hint with its price, the evidence, the pause and the clock')
    c.check(abs(c.js('GAME.left()') - 1199) < 3, 'taking control starts the twenty minutes'); c.hear('I can see your window'); c.check(c.ferry(), 'the first call comes from the ferry'); c.hear('opposite ways?'); c.hear('Start there'); c.check(not c.ferry(), 'Nok asks her question, and Imani says where to begin'); c.until("GAME.S.step === 'store' && !GAME.ui.beat"); c.rest(700)
    store(c); c.idle(); c.check('stops at 30 spins' in c.text('#work'), 'the workstation stops at 30'); c.key('small'); c.check('Nok needs all forty' in c.status(), 'a smaller model does not answer Nok'); c.key('big'); c.rest(500)
    c.keys('recipeplus', 'prepare'); c.rest(700); c.check(c.js('GAME.S.store.prepared'), 'forty qubits are ready'); c.key('go'); c.rest(900); c.check(c.step() == 'predict', 'the picture travels to the rack'); c.esc(); c.idle()
    c.keys('g1AB', 'g0EA', 'show'); c.idle(); c.check('As you expected' in c.text('#work'), 'the crew sees what it predicted'); c.key('go'); c.rest(700)
    c.keys(*RIGHT, 'testBridge'); c.idle(); c.check('channel A matches the house signal' in c.text('#work'), 'five ports and the house agree'); c.key('go'); c.rest(900); c.esc(); c.idle()
    c.keys('seeY', 'seeP'); c.rest(500); c.key('go'); c.rest(700); c.keys('saynoise', 'sayjoint', 'sayisolate', 'commit'); c.until("GAME.S.step === 'fresh' && !GAME.ui.busy"); c.rest(500)
    c.keys('again', 'freshTest'); c.idle(); c.check('0.82' in c.text('#work') and '0.96' in c.text('#work'), 'the fresh test shows 0.82 and 0.96'); c.key('go'); c.hear('I can see the pier'); c.check(c.ferry(), 'Nok calls from the ferry'); c.esc(); c.idle()
    c.key('runR17'); c.until("GAME.S.step === 'count'"); c.idle(); c.rest(400); counts(c, [6, 6, 5, 7, 5]); c.check(c.text('.totals').startswith('Total 29'), 'five counts add up to 29'); c.check('Alternating scan recommended' not in c.text('#work'), 'the page recommends nothing itself')
    c.keys('bookingalternating', 'sign'); c.rest(1000); c.check(c.js('ENGINE.win(GAME.S)'), 'the report wins the game'); c.hear('Twenty-nine'); c.check(c.ferry(), 'Nok acts on the count'); c.hear('Thanks for checking'); c.until("GAME.S.phase === 'success' && !GAME.ui.end", 18000); c.rest(700)
    c.check('A prediction sent. An experiment still to do.' in c.text('#work'), 'the last words claim no more than was done'); c.key('debrief'); c.rest(500); heads = []
    for _ in range(4):
        heads.append(c.text('.front h1'))
        if c.has('card'): c.key('card'); c.rest(450)
    c.check(heads == ['What broke first?', 'A turning signal, or a fading one?', 'What could we tell Nok?', 'What would you measure next?'], 'the debrief asks its four questions', heads)
    c.key('clear'); c.check('Press again' in c.text('[data-key="clear"]') and c.step() == 'success', 'the last page resets for the next crew, and asks first'); c.key('clear'); c.rest(900); c.check(c.step() == 'ready' and c.js('GAME.S.left') == 1200, 'the second press clears the desk'); return c.end()


def wrong(p):   # every refusal, and the hints
    c = Crew(p); c.reach('store'); c.key('testStore'); c.check(c.status() == 'Place all five jobs and answer both questions first.', 'an unfinished answer is not a test')
    off, slid = drops(c); c.check(not off and not slid, 'a job lands on the size it is dropped on, and no column moves', (off, slid))
    store(c, 128); c.rest(200); c.check(c.status() == 'Follow the change from one spin count to the next.', 'a wrong size is refused in the plan’s words'); c.check(c.js('GAME.S.store.place[32]') == 128, 'and every choice stays on the desk')
    c.keys('job32', 'stop64', 'limit31', 'testStore'); c.check(c.status() == 'A job may fill the rack exactly.', '31 as the limit is refused'); c.keys('limit30', 'request1024', 'testStore'); c.check('Count doublings' in c.status(), 'a wrong size for forty is refused')
    c.keys('request16384', 'testStore'); c.idle(); c.check(c.js('GAME.S.store.passed && !GAME.S.store.prepared'), 'the right memory alone does not prepare the qubits')
    c.reach('recipe'); c.keys('recipeminus', 'prepare'); c.check('opposite sign' in c.status(), 'the wrong recipe says what it is')
    c.reach('bridge'); c.key('testBridge'); c.check(c.status() == 'Set all five switches first.', 'five switches or nothing'); c.keys('f00', 'f11', 'f20', 'f30', 'f41', 'testBridge'); c.idle(); c.check('The pairs agree.' in c.status() and 'OPPOSITE' in c.text('#work'), 'the complement fails on the house alone')
    c.keys('f01'); c.check('changed a switch' in c.status(), 'a changed switch marks the reading as old'); c.key('testBridge'); c.idle(); c.check(c.status().startswith('Trace which two readings'), 'broken links are refused without naming one')
    c.reach('explain'); c.keys('saynoise', 'sayjoint', 'saycool', 'commit'); c.rest(700); t = c.status(); c.check('temperature has not moved' in t and 'Which trace' in t, 'cooling changes nothing', t); c.key('commit'); c.check('exactly this already' in c.status(), 'the same explanation is not tested twice'); c.keys('partaction', 'sayretune', 'commit'); c.check('as short as it was' in c.status(), 'retuning turns the arrow and leaves it short')
    c.keys('partaction', 'sayisolate', 'commit'); c.until("GAME.S.step === 'fresh' && !GAME.ui.busy"); c.rest(400); c.key('freshTest'); c.check('Prepare it again first' in c.status() and not c.js('GAME.S.contrast.passed'), 'a repair without a new preparation does not pass'); c.keys('again', 'freshTest'); c.idle(); c.check(c.js('GAME.S.contrast.passed'), 'a proper retest does')
    c.reach('count'); counts(c, [7, 5, 5, 7, 5]); c.keys('bookingalternating', 'sign'); c.check(c.step() == 'count' and 'Eight sites give seven' in c.status(), '29 from two errors that cancel is refused'); counts(c, [6, 6, 5, 7, 5]); c.keys('bookingbroad', 'sign'); c.check('booking rule against your total' in c.status(), 'a booking against the rule is refused')
    # the hints: a warning about the tested answer, three hints, then a report, and never a warning about an untested one
    c.key('hint'); c.box('[data-x="take"]'); c.check('five counts are right' in c.text('dialog[open] .hint-list'), 'the first hint is about the answer just tested'); [c.box('[data-x="take"]') for _ in range(4)]; t = c.text('dialog[open]'); c.check('Vitruvius' in t and 'Where do we stand?' in t and 'your total is 29' in t, 'three hints, and then how far the crew has come'); c.box('[data-x="close"]'); c.check(c.js('GAME.S.left') is not None and c.js('GAME.left()') > 600, 'hints cost no time')
    c.reach('bridge'); c.keys('f00', 'hint'); c.box('[data-x="take"]'); c.check('does not depend on its neighbours' in c.text('dialog[open] .hint-list') and c.pg.locator('dialog[open] .warn-line').count() == 0, 'an untested answer gets the first hint and no warning'); c.box('[data-x="close"]')
    c.js("GAME.S.freshAt = Date.now() - 80000; GAME.tick()"); c.check(c.text('.tool.hint') == 'Hint ready' and pg_open(c) == 0, 'after a quiet while the bar says that a hint is ready, and opens nothing'); c.key('f11'); return c.end()


def clock(p):   # the clock, the end of it, and coming back
    c = Crew(p); pg = c.pg; c.reach('store'); a = c.js('GAME.left()'); c.js("(() => { const N = Date.now; Date.now = () => N() + 65000; })()"); b = c.js('GAME.left()'); c.check(64 < a - b < 67, 'a minute in a hidden tab costs a minute', a - b); pg.reload(); c.ready(); c.check(c.step() == 'store', 'a reload keeps the step')
    c.key('pause'); x = c.js('GAME.left()'); c.rest(1300); c.check(c.js('GAME.left()') == x and 'The clock is paused' in c.text('dialog[open]'), 'Pause stops the clock at once'); pg.reload(); c.ready(); c.rest(300); c.check(c.js('GAME.left()') == x and 'The clock is paused' in c.text('dialog[open]'), 'a reload leaves it stopped, and says so'); c.box('[data-p="go"]'); c.rest(1300); c.check(c.js('GAME.left()') < x - 1, 'Resume starts it again'); c.key('pause'); c.rest(200); c.esc(); c.check(c.js('ENGINE.running(GAME.S)') and pg_open(c) == 0, 'and so does closing the window')
    c.reach('count'); counts(c, [6, 6, 5, 7, 5]); c.key('bookingalternating'); c.js('GAME.clock = 1.6'); c.key('sign'); c.check(c.js("GAME.S.phase === 'success' && GAME.S.usedAtSign < 1200"), 'a report signed in the last second counts'); c.rest(2500); c.check(c.js("GAME.S.phase") == 'success', 'even if the ending runs past zero'); c.esc(); c.rest(500)
    c.reach('bridge'); c.keys(*RIGHT); c.key('testBridge'); c.rest(300); c.check(c.js("(GAME.S.deadline = Date.now() - 1, GAME.render(), GAME.S.phase)") == 'play', 'drawing the page never ends the game'); c.until("GAME.S.phase === 'timeout'"); c.check(c.js('GAME.S.bridge.passed'), 'time runs out during a reading, and the reading is kept'); c.hear('docked', 4000); c.rest(2300); c.check('docked' in c.text('#caption'), 'Nok says so, and nothing talks over it'); c.esc(); c.rest(600); c.check(c.text('#clock').replace(' ', '') == '00:00' and pg.locator('.tool.hint').count() == 0, 'the clock stands at zero while the crew decides'); c.key('practice'); c.rest(2300); c.check(c.step() == 'bridge' and c.text('#clock').startswith('Practice') and -5 < c.js('GAME.left()') < -2, 'the crew may go on in practice, and the clock counts on past zero', c.text('#clock')); c.key('pause'); x = c.js('GAME.left()'); c.rest(1200); c.check(c.js('GAME.left()') == x, 'which can be paused like any other time'); c.box('[data-p="go"]'); c.rest(200)
    c.key('go'); c.rest(700); c.esc(); c.idle(); c.check(c.step() == 'measure', 'and practice leads on through the game'); c.js("(() => { const S = GAME.S; S.contrast.seen = ['x', 'y', 'p']; Object.assign(S.contrast, ENGINE.CASE.key, {isolated: true, prepared: true, passed: true}); S.report.run = true; S.step = 'count'; GAME.render(); })()"); counts(c, [6, 6, 5, 7, 5]); c.keys('bookingalternating', 'sign'); c.rest(400); c.esc(); c.rest(600); c.check('after docking' in c.text('#work') and c.text('.stats dd').startswith('20:') and not c.js('ENGINE.win(GAME.S)'), 'a practice report is marked as such, with all the time it took', c.text('.stats'))
    c.reach('explain'); c.keys('saynoise', 'sayjoint', 'sayisolate', 'commit'); c.rest(200); pg.reload(); c.ready(); c.rest(400); c.check(c.step() == 'fresh' and c.js('!GAME.S.contrast.prepared') and 'are still bad' in c.text('#work'), 'a reload during the repair lands after it, and the old readings are still bad')
    c.js("GAME.clock = 301"); c.rest(1900); c.check('Five minutes left' in c.text('#hud'), 'five minutes are announced in words'); c.js("GAME.clock = 61.2"); c.rest(1900); c.check('One minute left' in c.text('#hud'), 'and one minute'); return c.end()


def safe(p):   # rapid clicks, a reset in the middle of a conversation, no network, no saving
    c = Crew(p, offline=True); pg = c.pg; c.key('take'); c.hear('I can see your window'); c.key('pause'); said = c.text('#caption'); c.rest(5200); c.check(c.text('#caption') == said, 'while the game is paused Nok waits too', said)
    c.box('[data-p="reset"]'); c.rest(200); c.check('Press again' in c.text('dialog[open]') and c.step() == 'store', 'the first press on Reset only asks'); c.box('[data-p="go"]'); c.hear('opposite ways?'); c.check('opposite ways?' in c.text('#caption'), 'after Resume she goes on from where she stopped'); c.key('pause'); c.check('Press again' not in c.text('dialog[open]'), 'and Reset has forgotten the first press')
    c.box('[data-p="reset"]'); c.box('[data-p="reset"]'); c.rest(900); s = c.js("[GAME.S.phase, GAME.S.left, GAME.S.log.length, GAME.S.hintLog.length, Object.keys(GAME.S.store.place).length, document.querySelectorAll('#caption').length]"); c.rest(4500); c.check(s == ['ready', 1200, 0, 0, 0, 0] and c.step() == 'ready' and pg.locator('#caption').count() == 0, 'a reset while Nok is speaking leaves a clean desk at 20:00, and nobody goes on talking', s)
    c.js("(() => { const b = document.querySelector('[data-key=take]'); for (let i = 0; i < 5; i++) b.click(); })()"); c.rest(500); c.check(c.js("GAME.S.beats.length") == 1, 'five quick clicks take control once'); c.hear('I can see your window'); c.key('skip'); c.idle(); c.rest(2500); c.check(c.step() == 'store' and c.has('testStore') and pg.locator('#caption').count() == 0, 'a call can be cut short, and nobody goes on talking')
    c.reach('fresh'); c.js("(() => { const q = k => document.querySelector(`[data-key=${k}]`); q('again').click(); q('again') && q('again').click(); for (let i = 0; i < 4; i++) { const b = q('freshTest'); b && b.click(); } })()"); c.idle(); c.check(c.js("GAME.S.log.filter(l => l.kind === 'fresh').length") == 1, 'four quick clicks run one test')
    c.reach('count'); counts(c, [6, 6, 5, 7, 5]); c.key('bookingalternating'); c.js("(() => { const b = document.querySelector('[data-key=sign]'); for (let i = 0; i < 4; i++) b.click(); })()"); c.rest(400); c.check(c.js("GAME.S.report.tries.length") == 1, 'and the report is signed once'); c.esc()
    c.reach('bridge'); c.keys('f01'); save = c.js("JSON.stringify({game: 'decoherence', state: GAME.S})"); c.js("GAME.reset()"); c.rest(300); c.js("s => GAME.restore(s)", save); c.rest(500); c.check(c.step() == 'bridge' and c.js('GAME.S.bridge.flips[0]') == 1 and c.js('GAME.S.deadline') is None and 'The checkpoint is open' in c.text('dialog[open]'), 'a checkpoint opens where it was saved, with the clock stopped'); c.box('[data-p="go"]'); c.rest(300); c.check(c.js('ENGINE.running(GAME.S)'), 'and Resume starts it')
    names = c.js("JSON.stringify(GAME.S.log)"); c.check(not any(w in names.lower() for w in ('name', 'mail', 'agent')), 'the log holds nothing about the players')
    c.js("(() => { Storage.prototype.setItem = () => { throw new Error('full'); }; })()"); c.key('f11'); c.key('pause'); c.check('not saving progress' in c.text('dialog[open]'), 'a browser that cannot save says so to the facilitator'); c.js("document.querySelector('dialog[open]').close()"); return c.end()


def press(p):   # one held key must never read ahead through the hints
    c = Crew(p, '?no3d', reduced_motion='reduce'); pg = c.pg; c.reach('store')
    def held(selector):
        pg.locator(selector).focus(); pg.keyboard.down('Enter'); c.rest(600)
        for _ in range(10): pg.keyboard.down('Enter'); c.rest(30)
        pg.keyboard.up('Enter')
    before = c.js('GAME.left()')
    held('[data-key="hint"]'); c.check(pg_open(c) == 1 and c.js('GAME.S.hintLog.length') == 0, 'holding Enter on Hint only opens the window')
    held('#modal [data-x="take"]'); c.check(c.js('GAME.S.hintLog.length') == 1, 'holding Enter on Take a hint reads exactly one hint')
    pg.keyboard.press('Enter'); c.check(c.js('GAME.S.hintLog.length') == 2, 'a fresh press reads the next hint')
    c.check(before - c.js('GAME.left()') < 5, 'the hints remain free'); return c.end()


def keys(p):   # the whole game by keyboard, without 3D or motion, on a small laptop
    c = Crew(p, '?no3d', size=(1366, 768), reduced_motion='reduce'); pg = c.pg; seen = []
    def to(k):
        for i in range(70):
            if c.js("document.activeElement.dataset.key || ''") == k: return True
            pg.keyboard.press('Alt+Tab' if c.kind == 'webkit' else 'Tab')   # Safari steps onto buttons with Option held, unless a setting is changed
        c.check(False, f'Tab reaches {k}'); raise SystemExit(c.end())
    def press(*ks):
        for k in ks: to(k); pg.keyboard.press('Enter'); pg.wait_for_timeout(60)
    def look(): o = c.overflow(); seen.append((c.step(), o)) if o[0] > 0 or o[1] > 0 else None
    c.check(c.js("getComputedStyle(document.querySelector('.still')).display") != 'none', 'a still picture stands in for the room'); low, small, nameless = c.js(CON), [], []; look(); press('take'); c.rest(500); c.esc(); c.idle(); look()
    for n, g in [(28, 4), (29, 8), (30, 16), (31, 32), (32, 64)]: press(f'job{n}', f'stop{g}')
    press('limit30', 'request16384', 'testStore'); c.idle(); c.rest(300); look(); press('big'); c.rest(500); press('recipeplus', 'prepare'); c.rest(400); look(); press('go'); c.rest(400); c.esc(); c.idle(); press('g1AB', 'g0EA', 'show'); c.idle(); look(); press('go'); c.rest(400); press(*RIGHT, 'testBridge'); c.idle(); c.rest(300); look(); press('go'); c.rest(400); c.esc(); c.idle()
    press('seeY', 'seeP'); c.rest(300); press('overlay'); look(); press('go'); c.rest(400); press('saynoise', 'sayjoint', 'sayisolate'); look(); press('commit'); c.until("GAME.S.step === 'fresh' && !GAME.ui.busy"); c.rest(300); press('again', 'freshTest'); c.idle(); c.rest(300); look(); press('go'); c.rest(400); c.esc(); c.idle(); press('runR17'); c.until("GAME.S.step === 'count'"); c.rest(400)
    for i, v in enumerate([6, 6, 5, 7, 5]): to(f'more{i}'); pg.keyboard.press(str(v))
    look(); press('bookingalternating', 'sign'); c.rest(300); c.check(c.js('ENGINE.win(GAME.S)'), 'the game can be won with the keyboard alone, in still pictures'); c.esc(); c.rest(400); look(); low += c.js(CON); press('debrief'); c.rest(300); look(); low += c.js(CON)
    for _ in range(3): press('card'); c.rest(250); look()
    low += c.js(CON)
    # reading: contrast, sizes and names
    press('back'); pg.set_viewport_size({'width': 1920, 'height': 1080})
    for s in STEPS:
        c.reach(s); look(); low += c.js(CON); small += c.js("[...document.querySelectorAll('#work button:not(.link), #work .ask, #work .sheet p, #work td')].filter(e => e.offsetParent && e.textContent.trim() && parseFloat(getComputedStyle(e).fontSize) < 20).map(e => e.textContent.trim().slice(0, 20) + ' ' + getComputedStyle(e).fontSize)"); nameless += c.js("[...document.querySelectorAll('button')].filter(e => e.offsetParent && !(e.textContent.trim() || e.getAttribute('aria-label'))).map(e => e.outerHTML.slice(0, 80))")
    c.reach('count')      # and every window that can be opened, with all the papers of every pair
    for tab in ["'found'", "'said'"] + [f"'papers', {k}" for k in range(4)]:
        for i in range(5 if 'papers' in tab else 1): c.js(f'GAME.DRAWER.pair = {i}; GAME.DRAWER.open({tab})'); low += c.js(CON)
    c.check(c.text('dialog[open] .leaf h2') != '' and c.js("document.querySelectorAll('dialog[open] .tab.on').length") == 3, 'the last paper of the last pair is open'); c.esc()
    for k in ('hint', 'pause'): c.key(k); c.rest(250); low += c.js(CON); c.esc()
    c.check(not seen, 'nothing runs off the screen at 1366 by 768 or 1920 by 1080', seen); c.check(not low, 'ordinary text has a contrast of at least 4.5 to 1', low[:6]); c.check(not small, 'controls, instructions and readings are at least 20 px high on a full HD screen', sorted(set(small))[:8]); c.check(not nameless, 'every button has a name', nameless); c.check(c.js("document.querySelector('#live').getAttribute('aria-live')") == 'polite', 'changes are announced politely')
    # a small window, which is also a magnified page, and an upright one. Every step as a crew finds it, as it leaves it, and with a refusal under it
    def every(then):
        c.js('GAME.reset()'); c.rest(200); then('ready')
        for s, after in zip(STEPS, STEPS[1:] + ('count',)): c.reach(s); then(s); c.reach(after); c.js('s => { GAME.S.step = s; GAME.render(); }', s); c.rest(150); then(s + ' done')
        c.reach('bridge'); c.keys('f00', 'f11', 'f21', 'f31', 'f40', 'testBridge'); c.idle(); c.rest(200); then('bridge refused'); c.reach('explain'); c.keys('saynoise', 'sayjoint', 'saycool', 'commit'); c.rest(300); then('explain refused'); c.reach('count'); counts(c, [6, 6, 5, 7, 5]); c.keys('bookingbroad', 'sign'); c.rest(300); then('count refused')
    tight, tall = [], []; pg.set_viewport_size({'width': 960, 'height': 600}); every(lambda s: (lambda o, cut: tight.append((s, o, cut[:3])) if max(o) > 0 or cut else None)(c.overflow(), c.js(CUT)))
    c.check(not tight, 'every step fits a window of 960 by 600, a full HD screen at double size', tight[:5])
    pg.set_viewport_size({'width': 800, 'height': 1100}); every(lambda s: (lambda side, cut, on: tall.append((s, side, cut[:3], on)) if side > 0 or cut or on else None)(c.overflow()[1], c.js(CUT), c.js("(() => { const w = document.querySelector('.words'); return !!w && w.getBoundingClientRect().top < document.querySelector('#art').getBoundingClientRect().bottom - 1; })()")))
    c.check(not tall, 'an upright window scrolls, cuts nothing, and keeps its words off the picture', tall[:5])
    return c.end()


if __name__ == '__main__': main({'whole': whole, 'wrong': wrong, 'clock': clock, 'safe': safe, 'press': press, 'keys': keys}, __file__)
