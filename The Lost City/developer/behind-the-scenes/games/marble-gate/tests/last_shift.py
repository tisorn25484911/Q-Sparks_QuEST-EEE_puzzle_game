# The last shift away from the main route: the reconstruction and what its mistakes cost, saving and resuming at every step, saves
# from earlier builds, the samples with their labels and two checks, four more samples, the controls by hand, the hints, the keyboard
# alone, reduced motion, a new mission after the ending, and a lucky scan.
# Run: python3 tests/last_shift.py [account] [resume] [saves] [bars] [more] [hands] [keys] [calm] [luck]     all without a name
# The parts do not depend on each other and can run side by side. Set CHROME to use an installed browser.
import json, os, pathlib, re, sys
from playwright.sync_api import sync_playwright
GAME = (pathlib.Path(__file__).resolve().parents[4] / 'html' / 'marble-gate.html').as_uri() + '?no3d'
SEALED = """const S=GAME.S; S.started=S.gate=S.arch.woke=S.hall.seen=S.hall.survey=true; S.last=Date.now(); S.seal.box=S.seal.broken=true; S.seal.looks=[500,250,375,312,289]; S.arch.in.a='ΗΛΙΟΣ'; S.arch.in.b='ΥΔΩΡ';"""
# everything before Grover's machine is done, and the crew stands at its first settings
READY = SEALED + """S.arch.in.c=['j','f','i']; S.arch.in.d=['k','l','c','l']; S.arch.sized=true; Object.assign(S.shift,{seen:true,pick:['arun','mira'],flip:{c:true,d:false},fault:'mira',restored:true,view:'tune'});"""
fails = []
def check(ok, msg):
    print(('ok   ' if ok else 'FAIL ') + msg, flush=True)
    if not ok: fails.append(msg)

def page(b, **kw):
    c = b.new_context(viewport={'width': 1366, 'height': 768}, **kw); pg = c.new_page(); pg.errs = []; pg.set_default_timeout(15000)
    pg.on('pageerror', lambda e: pg.errs.append(str(e))); pg.on('console', lambda m: pg.errs.append(m.text) if m.type in ('error', 'warning') else None); pg.on('dialog', lambda d: d.accept())
    pg.goto(GAME); pg.wait_for_function('typeof GAME !== "undefined"'); return pg
click = lambda pg, s, w=120: (pg.locator(s).first.evaluate('e => e.click()'), pg.wait_for_timeout(w))
at = lambda pg: pg.evaluate('[GAME.S.scene, GAME.LS.view()]')
pen = lambda pg: pg.evaluate('GAME.S.penalty')
arch = lambda pg: pg.evaluate('[GAME.S.arch.reg, GAME.S.arch.turns, GAME.S.arch.samples]')
clean = lambda pg: check(not pg.errs, 'no errors: ' + '; '.join(pg.errs[:4]))
def again(pg):   # closes the page the way a browser does, and opens it again on the saved game
    pg.reload(); pg.wait_for_function('typeof GAME !== "undefined"'); pg.wait_for_timeout(150); return pg.evaluate('GAME.S.shift')
def put(pg, **v):
    for f, x in v.items(): pg.locator('#t-' + f).fill(str(x)); pg.wait_for_timeout(50)
def end(pg, w=250): pg.evaluate('GAME.JOB.end()'); pg.wait_for_timeout(w)

def account(b):   # the reconstruction: one judgement for four conclusions, what a mistake costs, and when it is paid
    pg = page(b); pg.evaluate('()=>{' + SEALED + 'S.shift.seen=true;S.frozen=true;S.remaining=1800;GAME.go("shift")}'); pg.wait_for_timeout(200)
    click(pg, '[data-key="toStones"]', 300); check(at(pg) == ['shift', 'restore'] and pg.locator('.chip[aria-pressed="true"]').count() == 0, 'the crew may go on without having chosen, and choose there')
    left = lambda: round(pg.evaluate('GAME.S.remaining')); s = lambda: pg.evaluate('GAME.S.shift'); said = lambda: pg.locator('#shift-status').inner_text(); chip = lambda act, w: click(pg, f'[data-key="{act}-{w}"]', 40)
    chip('scanPick', 'arun'); chip('scanPick', 'sol'); chip('scanPick', 'mira'); check(s()['pick'] == ['sol', 'mira'], 'a third name takes the place of the older of the two'); chip('scanPick', 'sol'); chip('scanPick', 'arun')
    chip('scanFault', 'sol'); chip('scanFault', 'mira'); check(s()['fault'] == 'mira' and pg.locator('[data-for="scanFault"] [aria-pressed="true"]').count() == 1, 'only one scanner can be named'); chip('scanFault', 'mira'); check(s()['fault'] == '', 'and it can be taken back'); chip('scanFault', 'arun')
    # the first mistake is free, and the clock says nothing during the show
    click(pg, '[data-act="submit"]', 300); mid = left(); check(pg.evaluate('GAME.LS.opening()') and len(s()['refused']) == 1 and mid == 1800, 'the machine judges and keeps the account at once, while the show runs')
    pg.keyboard.press('Escape'); pg.wait_for_timeout(150); check(not pg.evaluate('GAME.LS.opening()') and 'does not fit all of the evidence' in said() and left() == 1800, 'Escape ends the show, and the first mistake costs nothing')
    click(pg, '[data-act="submit"]', 200); check('already turned this one down' in said() and left() == 1800 and len(s()['refused']) == 1, 'the same account again is only pointed out')
    # a later mistake costs 15 seconds. They are paid when the show is over, so that the clock does not give the answer away
    click(pg, '[data-key="flip-c"]', 60); click(pg, '[data-act="submit"]', 1200); check(left() == 1800 and s()['owed'] == 15, 'while the marks fall on the stones, the clock does not betray what the answer will be')
    pg.wait_for_function('!GAME.LS.opening()', timeout=9000); pg.wait_for_timeout(100); check(left() == 1785 and s()['owed'] == 0 and pen(pg) == 15, 'then the second mistake takes its 15 seconds')
    # closing the page or leaving the room during the show does not get round it, and does not pay twice
    click(pg, '[data-key="flip-d"]', 60); click(pg, '[data-act="submit"]', 500); s1 = again(pg); check(not pg.evaluate('GAME.LS.opening()') and pen(pg) == 30 and s1['owed'] == 0 and len(s1['refused']) == 3 and s1['flip'] == {'c': True, 'd': True}, 'a page closed during the show has paid when it opens again, with every choice kept')
    again(pg); check(pen(pg) == 30, 'and pays only once'); click(pg, '[data-key="flip-c"]', 60); click(pg, '[data-act="submit"]', 400); click(pg, '.room[data-go="chamber"]', 500); check(at(pg)[0] == 'chamber' and pen(pg) == 45 and not pg.evaluate('GAME.LS.opening()'), 'a crew that walks out of the room pays as well'); click(pg, '.room[data-go="shift"]', 500)
    check(at(pg) == ['shift', 'restore'] and s()['flip'] == {'c': False, 'd': True}, 'and finds its account as it left it')
    # two quick presses are one submission
    click(pg, '[data-key="flip-d"]', 60); chip('scanFault', 'mira'); pg.evaluate("(() => { const b = document.querySelector('[data-act=\"submit\"]'); b.click(); b.click(); })()"); pg.wait_for_timeout(100); pg.keyboard.press('Escape'); pg.wait_for_timeout(150); check(pen(pg) == 60 and len(s()['refused']) == 5, 'a double press on Submit reconstruction is one mistake')
    # past the landing window the machine still judges, and the report notes the mistake
    pg.evaluate('GAME.S.remaining = 5'); click(pg, '[data-key="flip-d"]', 60); click(pg, '[data-act="submit"]', 200); pg.keyboard.press('Escape'); pg.wait_for_timeout(150); check(left() == -10 and pg.evaluate('GAME.S.overruns.map(o => o.what).join()') == 'A reconstruction the machine turned down', 'a mistake that runs past the landing window is noted for the final report')
    # the right one, submitted at last, and a page closed while it is still being shown
    pg.evaluate('GAME.S.remaining = 900'); click(pg, '[data-key="flip-c"]', 60); click(pg, '[data-key="flip-d"]', 60); p0 = pen(pg); click(pg, '[data-act="submit"]', 400); s1 = again(pg)
    check(s1['restored'] and pen(pg) == p0 and pg.locator('.told.held').count() == 4 and pg.evaluate("GAME.S.arch.in.c.join('') + ' ' + GAME.S.arch.in.d.join('')") == 'jfi klcl', 'a page closed while the right account is being shown opens on the accepted one, at no cost'); clean(pg)

def resume(b):
    pg = page(b); pg.evaluate('()=>{' + SEALED + 'GAME.go("shift")}'); pg.wait_for_timeout(1200); again(pg)
    check(pg.evaluate('GAME.LS.opening() && !GAME.S.shift.seen'), 'a page closed during the opening plays it again'); click(pg, '[data-act="shiftSkip"]')
    click(pg, '[data-act="scanPick"][data-w="mira"]'); s = again(pg); check(s['pick'] == ['mira'] and s['seen'] and pg.locator('.wcard.on').count() == 1, 'a chosen scan stays chosen after a reload')
    click(pg, '[data-act="scanPick"][data-w="arun"]'); click(pg, '[data-key="toStones"]', 250); s = again(pg); check(s['pick'] == ['mira', 'arun'] and at(pg) == ['shift', 'restore'] and pg.locator('[data-for="scanPick"] [aria-pressed="true"]').count() == 2, 'so do both, on the page where they are submitted')
    click(pg, '[data-key="flip-c"]', 300); click(pg, '[data-key="scanFault-mira"]'); s = again(pg)
    check(s['flip'] == {'c': True, 'd': False} and s['fault'] == 'mira' and pg.get_attribute('.told[data-part="c"] .td-signs', 'aria-label') == 'Torch, waves and hook', 'a copy that was turned over and a scanner that was named stay as they are')
    click(pg, '[data-act="submit"]', 200); pg.keyboard.press('Escape'); pg.wait_for_timeout(300); again(pg); check(at(pg) == ['shift', 'restore'] and pg.locator('.righted').count() == 1 and pg.locator('.told.held').count() == 4, 'and so does the answer to the whole account')
    # no pass was run in the hall, so this one is paid for, once
    click(pg, '[data-key="toSearch"]', 250); p0 = pen(pg); click(pg, '[data-act="pass"]', 300); end(pg, 200); click(pg, '[data-j="close"]', 250)
    check(pen(pg) - p0 == 30 and '15 hours 16 minutes' in pg.locator('.shift .forecast').inner_text() and 'You do not have 15 hours' in pg.locator('#shift-ask').inner_text(), 'the classical scan costs its 30 s, and its forecast answers the question')
    click(pg, '[data-act="passAgain"]', 300); end(pg, 200); click(pg, '[data-j="close"]', 200); again(pg); check(pen(pg) - p0 == 30 and pg.locator('[data-act="pass"]').count() == 0, 'nobody pays for it twice, not after a reload either')
    a = pg.locator('[data-live="3"]').inner_text(); pg.wait_for_timeout(1700); check(pg.locator('[data-live="3"]').inner_text() != a, 'the time left on the slip follows the mission clock')
    # Grover's machine: a paid estimate belongs to its register and turns, whatever the samples, and is never charged for again
    click(pg, '[data-key="toTune"]', 250); check(arch(pg) == [5, 10000, 1] and pg.locator('#t-places').inner_text() == '32' and pg.locator('[data-key="samplesminus"]').is_disabled(), 'a fresh crew finds 5 qubits, 10,000 turns, a single sample and 32 places')
    p0 = pen(pg); put(pg, reg=40); click(pg, '#est-go', 1800); check(pen(pg) - p0 == 60 and pg.locator('#t-angle').inner_text() == '1.09°', 'the first estimate costs 60 s')
    put(pg, samples=32); check(pg.locator('#est-go').inner_text() == 'Review estimate' and pg.locator('#t-angle').inner_text() == '1.09°', 'more samples do not move the needle, and the estimate still counts')
    put(pg, turns=100000); check(pg.locator('#est-go').inner_text() == 'Estimate the probability' and pg.locator('#t-angle').inner_text() == 'No estimate yet', 'other turns need a new estimate'); click(pg, '#est-go', 1800)
    put(pg, turns=10000); check(pg.locator('#t-angle').inner_text() == '1.09°' and pen(pg) - p0 == 120, 'back at the first turns, the first estimate is still there'); click(pg, '#est-go', 1700)
    s = again(pg); click(pg, '#est-go', 1700); check(pen(pg) - p0 == 120 and len(s['trials']) == 2 and [t['fee'] for t in s['trials']] == [60, 60] and pg.locator('#t-angle').inner_text() == '1.09°' and arch(pg) == [40, 10000, 32], 'after a reload too: two different estimates, two equal fees, and every review free')
    put(pg, reg=41); check(pg.locator('#t-angle').inner_text() == 'No estimate yet', 'another register needs a new estimate as well'); put(pg, reg=40)
    # a page closed while the machine runs keeps the samples it drew
    pg.evaluate('window.__rng = () => 0.2'); put(pg, turns=800000, samples=8); click(pg, '#run-go', 700); s = again(pg)
    check(pen(pg) - p0 == 190 and s['run']['counts'][11] == 8 and s['run']['fee'] == 70 and pg.locator('[data-act="tuneBack"]').count() == 1, 'a page closed during a run keeps its samples, already paid for')
    put(pg, reg=43, turns=20000, samples=64); click(pg, '[data-act="tuneBack"]', 300); check('40 qubits, 800,000 turns, 8 samples' in pg.locator('#job').inner_text() and pen(pg) - p0 == 190, 'they come back for nothing, under the settings they were drawn with')
    click(pg, '#job-list [data-bin="12"]', 100); click(pg, '[data-j="do"]', 100); again(pg); check(pg.evaluate('GAME.S.slip.ok') and at(pg)[1] == 'record', 'a page closed while a shelf is being opened keeps the record'); clean(pg)
    # hints: the step they are about, a warning only for what was tried, and the crew's page untouched
    pg = page(b); pg.evaluate('()=>{' + SEALED + 'S.shift.seen=true;GAME.go("shift")}'); pg.wait_for_timeout(300); click(pg, '[data-act="scanPick"][data-w="sol"]'); click(pg, '[data-act="scanPick"][data-w="mira"]'); click(pg, '[data-key="toStones"]', 250); click(pg, '[data-key="scanFault-sol"]'); click(pg, '[data-act="submit"]', 200); pg.keyboard.press('Escape'); pg.wait_for_timeout(200)
    click(pg, '[data-act="hint"]', 200); name = pg.locator('#modal .hint-step-name').inner_text(); click(pg, '#modal [data-h="take"]', 250); w = pg.locator('#modal').inner_text(); click(pg, '#modal [data-h="close"]')
    check(name == 'The reversed scanner' and 'do not disagree' in w.lower() and at(pg)[1] == 'restore' and pg.evaluate('GAME.S.shift.pick.join()') == 'sol,mira', f'a hint names the step, says what was wrong first in the account the machine turned down, and changes nothing on the page (got {name})')
    click(pg, '[data-key="scanPick-sol"]'); click(pg, '[data-key="scanPick-arun"]'); pg.evaluate('GAME.S.hints = {}; GAME.S.hintLog = []; GAME.render()'); click(pg, '[data-act="hint"]', 200); click(pg, '#modal [data-h="take"]', 250); check(pg.locator('#modal .hint-warn .warn-line').count() == 1 and 'do not disagree' not in pg.locator('#modal').inner_text().lower(), 'once the crew has changed that part, the hint goes on to the next one'); clean(pg)

def saves(b):   # missions saved by earlier builds, opened in this one
    pg = page(b); store = lambda js: (pg.evaluate('()=>{' + js + '; GAME.save(true)}'), again(pg))[1]
    old = 'delete S.clock; delete S.arch.samples; delete S.shift.refused; delete S.shift.owed; S.remaining = 1200;'   # those builds had a 45-minute mission and no samples
    store(SEALED + old + 'delete S.shift; delete S.hall.survey; S.scene="chamber"; S.arch.reg=20; S.arch.turns=1000; S.arch.edit={reg:false,turns:false}; S.arch.in.c=["i~","f~","j"]; S.arch.in.d=["k","","",""];')
    check(pg.evaluate('GAME.S.arch.in.c.join("") + GAME.S.arch.in.d.join("")') == '' and pg.evaluate('GAME.S.shift.time === 0') and pg.evaluate('GAME.E.hintStep(GAME.S).key') == 'compare' and arch(pg) == [5, 10000, 1], 'a save from before the last shift opens with the seal broken, the recordings still to come and the machine at its first settings')
    left = pg.evaluate('GAME.S.remaining'); check(abs(left - 2100) < 3, f'its clock gains the fifteen minutes the mission has gained (got {left:.0f} s)')
    for _ in range(3): again(pg)
    check(2080 < pg.evaluate('GAME.S.remaining') < 2100.5, 'and gains them only once, however often the page is loaded'); click(pg, '[data-go="shift"]', 400); check(at(pg) == ['shift', 'compare'], 'its hall leads to the last shift')
    pg.evaluate('GAME.S = GAME.fresh()')
    s = store(READY + old + 'S.arch.reg=40; S.arch.turns=800000; S.arch.edit={reg:true,turns:true}; S.shift.trials=[{kind:"test",reg:38,turns:100000,angle:0,chance:0},{kind:"test",reg:40,turns:800000,angle:87.43,chance:0.998},{kind:"search",reg:40,turns:800000}]; S.scene="shift"')
    check(arch(pg) == [40, 800000, 1] and s['restored'] and [t['kind'] for t in s['trials']] == ['test', 'test'] and pg.locator('#t-angle').inner_text() == '87.43°' and pg.locator('#est-go').inner_text() == 'Review estimate', 'a save from the build before keeps its settings and the estimates it had made')
    check(pg.locator('.trials').count() == 1 and 'NaN' not in pg.locator('.shift').inner_text() and 'undefined' not in pg.locator('.shift').inner_text(), 'and shows them without a price, because they had none')
    pg.evaluate('GAME.S = GAME.fresh()')
    s = store(READY + 'S.arch.reg=40; S.arch.turns=820000; S.arch.samples=4096; S.shift.run={id:1,reg:40,turns:820000,n:1024,fee:50,u:0.5,wrong:[3],counts:[0,0,1,0,0,0,0,0,0,0,0,1023,0,0,0,0],none:0,hits:1023}; S.shift.trials=[{id:1,kind:"run",q:"1.2.C.24",reg:40,turns:820000,n:1024,fee:50,none:0,miss:[3]}]; S.scene="shift"')
    check(arch(pg)[2] == 128 and s['run']['n'] == 1024 and sum(s['run']['counts']) == 1024 and s['trials'][0]['fee'] == 50, 'a sample setting above 128 comes down to 128, while samples already paid for keep their number and their price')
    click(pg, '[data-act="tuneBack"]', 300); check('1,024 samples' in pg.locator('#job').inner_text() and 'one check' in pg.locator('#job-cap').inner_text() and pg.locator('#job-list [data-bin="3"]').is_disabled(), 'and the check that is left')
    click(pg, '#job-list [data-bin="12"]', 150); tags = pg.evaluate("[...document.querySelectorAll('#job-shelves .plate-tag')].map(x => x.textContent)"); check(len(tags) == 1023 and len(set(tags)) == 1 and pg.locator('[data-j="more"]').count() == 0, f'its samples have been given shelf labels, and the record’s own comes back in all of them (got {len(tags)} labels, {len(set(tags))} different)')
    click(pg, '[data-j="cancel"]')
    # a reconstruction half done in the build before, where each part was judged by itself
    pg.evaluate('GAME.S = GAME.fresh()')
    s = store(SEALED + 'Object.assign(S.shift,{seen:true,pick:["arun","mira"],tried:"arun+mira",fits:["arun+sol"],pairs:2,conflict:true,flip:{c:true,d:true},tries:3,rows:false,fault:""}); delete S.shift.refused; delete S.shift.owed; S.scene="shift"')
    check(s['refused'] == [] and s['owed'] == 0 and not any(k in s for k in ('tried', 'fits', 'pairs', 'conflict', 'tries', 'rows')) and s['pick'] == ['arun', 'mira'] and s['flip'] == {'c': True, 'd': True} and pg.locator('[data-act="submit"]').count() == 1, 'a reconstruction from the build that judged each part by itself keeps its choices, and its next mistake is its first')
    check('The first mistake costs nothing' in pg.locator('.sub-price').inner_text() and 'undefined' not in pg.locator('.shift').inner_text(), 'and the page says so'); clean(pg)

# a run with the samples given: each is [aisle, label], H37 is the maker's record, and [0, ''] reached no shelf
RUN = '(seen)=>{' + READY + 'S.arch.reg=40;S.arch.turns=400000;S.slip=null;const c=Array(16).fill(0);let none=0;for(const [a] of seen)if(a)c[a-1]++;else none++;const n=seen.length,id=S.shift.trials.length+1;S.shift.trials.push({id,kind:"run",q:"1.2.C.24",reg:40,turns:400000,n,fee:42,none,miss:[]});S.shift.run={id,reg:40,turns:400000,n,fee:42,wrong:[],own:"H37",seen,counts:c,none,hits:seen.filter(x=>x[1]==="H37").length};GAME.go("shift")}'
REC = [12, 'H37']
def scatter(none=0, first=None, **k):   # a3=2 stands for two samples in aisle 3, on two different shelves
    seen, n = list(first or []), 10
    for a, m in k.items():
        for _ in range(m): seen.append([int(a[1:]), f'B{n}']); n += 1
    return seen + [[0, '']] * none
plates = lambda pg: pg.evaluate("[...document.querySelectorAll('#job-shelves .plate-tag')].map(x => x.textContent)")

def bars(b):   # what a crew can meet in its samples
    pg = page(b); run = lambda seen: pg.evaluate(RUN, seen)
    look = lambda: pg.evaluate("[...document.querySelectorAll('#job-list button')].map(x => [+x.dataset.bin, x.className.trim(), x.disabled])"); cap = lambda: pg.locator('#job-cap').inner_text()
    def open_(): click(pg, '[data-act="tuneBack"]', 200)
    def pick(a, w=1300): click(pg, f'#job-list [data-bin="{a}"]', 80); click(pg, '[data-j="do"]', w)
    # a tied chart: nothing breaks the tie for the crew
    run([[7, 'K17'], REC, [3, 'A56'], [15, 'R13']]); p0 = pen(pg); open_(); check(look() == [[3, '', False], [7, '', False], [12, '', False], [15, '', False]] and pg.locator('[data-j="do"]').count() == 0, 'four equal bars look exactly alike, in the order of the aisles, and nothing is chosen for the crew')
    tied = pg.evaluate("""() => { const s = [...document.querySelectorAll('#job-plot svg rect, #job-plot svg path')].map(e => e.getAttribute('fill')).filter(f => f && f !== 'none'); const t = document.querySelector('#job').innerHTML; return [new Set(s).size, /12\\D{0,12}(record|maker)|best|winner|likely|chance/i.test(t)]; }"""); check(tied[0] <= 3 and not tied[1], f'no colour, label or hidden text marks one of them (got {tied})')
    click(pg, '#job-list [data-bin="7"]', 80); one = plates(pg); click(pg, '#job-list [data-bin="12"]', 80); check(one == ['K17'] and plates(pg) == ['H37'] and pen(pg) == p0 and not re.search(r'record|maker|again|twice', pg.locator('#job-shelves').inner_text(), re.I), 'looking behind one bar after another is free, and four labels seen once each say nothing')
    pick(3); check('one check left' in cap() and look()[0][1:] == ['out', True], 'the first wrong aisle is crossed out and cannot be opened twice'); again(pg); check(pg.evaluate('GAME.S.shift.run.wrong') == [3] and pen(pg) == p0, 'a reload gives no check back and takes no time')
    open_(); check('one check' in cap() and look()[0][1:] == ['out', True], 'and the page still says that one check is left'); pick(12); check(pg.evaluate('GAME.S.slip.ok === true') and 'holds the maker’s record' in cap(), 'read once in its aisle, the record is found there, after one wrong aisle'); click(pg, '[data-j="close"]', 300); check(at(pg)[1] == 'record', 'and the crew goes on to read it')
    # the record read once among three other shelves of its aisle: the tie was settled when the run was paid for
    run([[12, 'B41'], REC, [12, 'F29'], [12, 'D82']]); open_(); pick(12); check(not pg.evaluate('!!GAME.S.slip') and pg.evaluate('GAME.S.shift.run') is None and 'No other aisle came up' in cap(), 'a shelf read once among others in its aisle may not be the one that is opened, and the crew has to run again'); click(pg, '[data-j="close"]', 200)
    # two wrong checks use the samples up, even with the right aisle still standing
    run(scatter(a1=2, a5=2, first=[REC, REC, REC])); open_(); pick(1); pick(5); check('Both checks are used' in cap() and pg.evaluate('GAME.S.shift.run') is None and all(x[2] for x in look()), 'two wrong checks use the samples up'); click(pg, '[data-j="close"]', 200)
    check(pg.locator('[data-act="tuneBack"]').count() == 0 and pg.evaluate('GAME.S.shift.trials[GAME.S.shift.trials.length-1].miss.join()') == '1,5' and 'Not in aisle 1 or 5' in pg.locator('#t-log').inner_text(), 'the machine has to run again, and the log keeps what was tried')
    hint = lambda: (pg.evaluate("GAME.S.hints = {}; GAME.S.hintLog = []; GAME.render()"), click(pg, '[data-act="hint"]', 200), click(pg, '#modal [data-h="take"]', 250), pg.locator('#modal').inner_text(), click(pg, '#modal [data-h="close"]'))[3]
    h = hint(); check('leave the needle' not in h.lower() and 'How many samples' in h and 'Yours slips' in h, 'a crew that lost its samples at 400,000 turns is not told that its turns were wrong. It is asked what one sample is worth')
    pg.evaluate(RUN.replace('400000', '200000'), scatter(a1=1, a5=1, a7=1, a8=1)); open_(); pick(1); pick(5); click(pg, '[data-j="close"]', 200)
    h = hint(); check('leave the needle well short of upright' in h.lower() and not re.search(r'\d%|aisle 12|820,000|823,549', h), 'only after a run at 200,000 turns that was paid for and lost does a hint call the turns too few')
    # the plan's own example: the tallest bar is three different shelves, and a shorter one is the same shelf twice
    run([[3, 'K17'], [6, 'B41'], REC, [6, 'F29'], [9, 'R13'], REC, [6, 'D82'], [15, 'A56']]); open_(); p0 = pen(pg); click(pg, '#job-list [data-bin="6"]', 80); six = plates(pg); click(pg, '#job-list [data-bin="12"]', 80); twelve = plates(pg)
    check(six == ['B41', 'F29', 'D82'] and twelve == ['H37', 'H37'] and pg.evaluate("new Set([...document.querySelectorAll('#job-shelves .plate-tag')].map(x => x.className)).size") == 1, f'the labels stand in the order they came in, and nothing but the label itself says that one has come back (got {six}, {twelve})')
    pick(6); check('Shelf B41 in aisle 6' in cap() and 'opens only one shelf in an aisle' in cap() and 'one check left' in cap(), 'checking the tall bar opens one of its three shelves: ' + cap()); pick(12); check(pg.evaluate('GAME.S.slip.ok') and 'Shelf H37 in aisle 12' in cap() and pen(pg) == p0, 'and the shelf that came back holds the record'); click(pg, '[data-j="close"]', 300)
    # unused addresses, and no address at all
    run(scatter(a2=1, a9=1, none=6)); open_(); check('6 of 8 samples reached no shelf' in pg.locator('#job-plot').inner_html(), 'samples that reached no shelf are counted under the bars'); click(pg, '[data-j="cancel"]', 200)
    pg.evaluate('()=>{window.__rng=()=>0.9999;' + READY + 'S.arch.reg=44;S.arch.turns=10000;S.arch.samples=4;S.slip=null;S.shift.run=null;GAME.go("shift")}'); p0 = pen(pg); click(pg, '#run-go', 400); end(pg)
    check(pen(pg) - p0 == 95 and 'No sample reached a shelf' in cap() and pg.locator('#job-list button').count() == 0 and pg.evaluate('GAME.S.shift.run') is None, 'a run whose samples all miss the archive says so, at its full price'); click(pg, '[data-j="close"]', 200)
    check('Compare the register size with the archive' in pg.locator('#run-block').inner_text() and 'No sample reached a shelf' in pg.locator('#t-log').inner_text(), 'and the settings say what to compare')
    # a new run over one that still waits: the crew is asked, and Not now keeps the old samples
    run(scatter(a4=2, first=[REC, REC])); p0 = pen(pg); put(pg, turns=600000, samples=4); click(pg, '#run-go', 450); q = pg.locator('#modal #ask').inner_text(); check('will replace its samples' in q and 'Run it again?' in q, 'a second run asks first, because it would replace samples that can still be read: ' + q.replace('\n', ' '))
    click(pg, '#modal [data-c="no"]', 200); check(pen(pg) == p0 and pg.evaluate('GAME.S.shift.run.counts[3]') == 2, 'Not now keeps them and costs nothing')
    # a double tap buys one run, and the window behind it does not take the second tap as a yes
    pg.evaluate('window.__rng = () => 0.2; GAME.S.shift.run = null; GAME.S.remaining = 60; GAME.S.frozen = true; GAME.render()'); n = pg.evaluate('GAME.S.shift.trials.length'); pg.evaluate("(() => { document.querySelector('#run-go').click(); document.querySelector('#modal [data-c=\"yes\"]').click(); })()"); pg.wait_for_timeout(200)
    check(pen(pg) == p0 and pg.locator('#modal[open]').count() == 1, 'a double tap on the button buys nothing by itself'); pg.wait_for_timeout(300); pg.evaluate("(() => { const y = document.querySelector('#modal [data-c=\"yes\"]'); y.click(); y.click(); })()"); pg.wait_for_timeout(300)
    check(pg.evaluate('GAME.S.shift.trials.length') == n + 1 and pen(pg) - p0 == 46, 'and pressing Run it twice buys one run'); clean(pg)

def more(b):   # four more samples for a run nobody has checked an aisle of yet
    pg = page(b); st = lambda: pg.evaluate('GAME.S.shift.run'); cap = lambda: pg.locator('#job-cap').inner_text(); total = lambda: pg.evaluate("[...document.querySelectorAll('#job-list button')].reduce((n, b) => n + +b.textContent.split(', ')[1].split(' ')[0], 0)")
    first = [[3, 'K17'], [6, 'B41'], REC, [9, 'R13']]; begin = lambda left=1800: (pg.evaluate(RUN, first), pg.evaluate(f'window.__rng = () => 0.2; GAME.S.remaining = {left}; GAME.S.frozen = true; GAME.render()'), click(pg, '[data-act="tuneBack"]', 200))
    begin(); p0 = pen(pg); button = pg.locator('[data-j="more"]').inner_text().replace('\n', ' '); check('Take four more samples' in button and '+0:22' in button, 'at 400,000 turns four more samples cost 22 seconds: ' + button)
    click(pg, '#job-list [data-bin="6"]', 80); click(pg, '[data-j="more"]', 500); r = st(); check(r['seen'][:4] == first and r['n'] == 8 and sum(r['counts']) == 8 and pen(pg) - p0 == 22 and r['before'] == [0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0], f'they join the four that were there, and the run remembers how high its bars stood (got {r["seen"]})')
    check(total() == 4 and pg.locator('#job-actions button').count() == 0, 'until they have come in, the list keeps the old numbers and nothing can be pressed'); end(pg)
    check(total() == 8 and 'You have 8 samples now' in cap() and 'Which aisle would you check?' in cap() and pg.locator('#job-plot path.was').count() == 4 and '8 samples' in pg.locator('#job-sub').inner_text() and pg.locator('#job-list .on').count() == 0, 'then the bars have grown over four bronze lines, and the crew chooses again')
    row = pg.evaluate('GAME.S.shift.trials[GAME.S.shift.trials.length - 1]'); check(row['n'] == 8 and row['fee'] == 64, 'the log shows one run with eight samples at 64 seconds')
    # they can be taken again, and a page closed meanwhile keeps them, paid for once
    click(pg, '[data-j="more"]', 200); again(pg); r = st(); check(r['n'] == 12 and len(r['seen']) == 12 and pen(pg) - p0 == 44, 'a page closed while they come in keeps them, already paid for'); click(pg, '[data-act="tuneBack"]', 200); check(total() == 12 and pg.locator('[data-j="more"]').count() == 1, 'and four more can be had after that')
    # an aisle checked ends it, for good
    click(pg, '#job-list [data-bin="3"]', 80); click(pg, '[data-j="do"]', 1300); check(pg.locator('[data-j="more"]').count() == 0 and pg.locator('.job-until').count() == 0, 'once a shelf has been opened, no samples can be added'); n = st()['n']; pg.evaluate('GAME.LS.addSamples(() => {})'); check(st()['n'] == n and pen(pg) - p0 == 44, 'not by code either')
    click(pg, '[data-j="cancel"]', 200); pg.evaluate('GAME.S.shift.run = null; GAME.render()')
    # short of time the crew is asked first, and Not now changes nothing
    begin(40); p0 = pen(pg); click(pg, '[data-j="more"]', 500); q = pg.locator('#modal').inner_text(); check(pg.locator('#modal[open]').count() == 1 and pen(pg) == p0 and st()['n'] == 4 and re.search('four more samples', q, re.I), 'when they would take more than half of the time that is left, the crew is asked: ' + q.replace('\n', ' ')[:150])
    click(pg, '#modal [data-c="no"]', 250); check(st()['n'] == 4 and pen(pg) == p0 and pg.locator('#job[open]').count() == 1 and pg.locator('[data-j="more"]').is_enabled(), 'Not now leaves the samples as they are, with the window still open')
    click(pg, '[data-j="more"]', 500); pg.evaluate("(() => { const y = document.querySelector('#modal [data-c=\"yes\"]'); y.click(); y.click(); })()"); pg.wait_for_timeout(250); end(pg); check(st()['n'] == 8 and pen(pg) - p0 == 22, 'and a double press on Run it buys four, not eight'); click(pg, '[data-j="cancel"]', 200)
    # two quick presses on the button itself, without a question in between
    begin(); p0 = pen(pg); pg.evaluate("(() => { const b = document.querySelector('[data-j=\"more\"]'); b.click(); b.click(); })()"); pg.wait_for_timeout(250); end(pg); check(st()['n'] == 8 and pen(pg) - p0 == 22, 'a double press on the button buys four, not eight'); click(pg, '[data-j="cancel"]', 200)
    # 128 samples are as many as a run can have
    pg.evaluate('window.__rng = null'); pg.evaluate('()=>{' + READY + 'S.arch.reg=40;S.arch.turns=800000;S.arch.samples=128;S.slip=null;S.shift.run=null;S.frozen=true;S.remaining=3000;GAME.go("shift")}'); click(pg, '#run-go', 450); click(pg, '#modal [data-c="yes"]', 250); end(pg)
    check(st()['n'] == 128 and pg.locator('[data-j="more"]').count() == 0, 'a run of 128 samples takes no more'); clean(pg)

def slips(b):   # the machine that was damaged in the war, and the crew that starts with a single sample
    pg = page(b); cap = lambda: pg.locator('#job-cap').inner_text(); plot = lambda: pg.locator('#job-plot').inner_html(); st = lambda: pg.evaluate('GAME.S.shift.run')
    pg.evaluate('()=>{' + SEALED + 'Object.assign(S.shift,{seen:true,pick:["arun","mira"],flip:{c:true,d:false},fault:"mira",restored:true,view:"scan"});S.arch.in.c=["j","f","i"];S.arch.in.d=["k","l","c","l"];S.arch.sized=true;GAME.go("shift")}'); pg.wait_for_timeout(300)
    check('The war damaged it, but it still runs.' in pg.locator('.shift-ask').inner_text(), 'the crew hears of the damage before it sets up the machine'); click(pg, '[data-key="toTune"]', 300)
    note = pg.locator('.t-stab'); say = note.inner_text(); check(note.count() == 1 and 'One coil of the stabiliser broke in the war' in say and 'names any shelf at all' in say and not re.search(r'\d|%|several|more than one', say), 'beside the controls stands what the broken coil does, and neither a number nor advice: ' + say)
    lamp = "getComputedStyle(document.querySelector('.stab-lamp')).animationName"; check(pg.evaluate(lamp) == 'stab-lamp', 'with a lamp that flickers')
    # the needle knows nothing about slips, and the page says so
    put(pg, reg=40, turns=820000); click(pg, '#est-go', 1900); check(pg.locator('#t-angle').inner_text() == '89.61°' and 'if nothing slips' in pg.locator('#est-block').inner_text() and not re.search(r'%|chance|odds', pg.locator('.tune-grid').inner_text(), re.I), 'the needle stands upright, the estimator says that it leaves the slips out, and no chance is given anywhere')
    # one sample, and it slipped
    pg.evaluate('window.__rng = () => 0.95'); p0 = pen(pg); check('1 sample' in pg.locator('#run-block').inner_text() and '1 samples' not in pg.locator('.shift').inner_text(), 'a single sample is priced as one sample'); click(pg, '#run-go', 1500)
    check('The stabiliser flickers, but the machine keeps turning.' in cap() and '>Stabiliser<' in plot(), 'while the machine turns, the crew sees the stabiliser flicker'); end(pg)
    r = st(); check(r['n'] == 1 and r['hits'] == 0 and pen(pg) - p0 == 36 and pg.locator('#job-list button').count() == 1 and '1 sample' in pg.locator('#job-sub').inner_text(), f'one sample costs 36 seconds at 820,000 turns, and with the needle upright it can still name a wrong shelf (got {r["seen"]})')
    a = r['seen'][0][0]; click(pg, f'#job-list [data-bin="{a}"]', 100); check(f'Aisle {a} came up in your only sample.' in cap() and not re.search('slip', pg.locator('#job').inner_text(), re.I), 'nothing in the window says that this sample slipped')
    # four more, and a label comes back
    pg.evaluate('(() => { let n = 0; window.__rng = () => [0.2, 0.2, 0.7, 0.2][n++ % 4]; })()'); click(pg, '[data-j="more"]', 300); end(pg); r = st(); check(r['n'] == 5 and r['hits'] >= 2 and 'The bronze line shows where the first bar stood.' in cap() and pg.locator('#job-plot path.was').count() == 1, f'four more samples join it, and a label comes back (got {r["seen"]})')
    click(pg, '#job-list [data-bin="12"]', 80); click(pg, '[data-j="do"]', 1300); check(pg.evaluate('GAME.S.slip.ok') and pen(pg) - p0 == 67, 'which is the maker’s record, for 1:07 in all'); click(pg, '[data-j="close"]', 200)
    # a crew that trusts its only sample and is wrong
    pg.evaluate(RUN, [[16, 'P39']]); click(pg, '[data-act="tuneBack"]', 200); click(pg, '#job-list [data-bin="16"]', 80); click(pg, '[data-j="do"]', 1300); check('That was your only sample, so the machine has to run again.' in cap() and st() is None and pg.locator('[data-j="more"]').count() == 0, 'a crew that opens the shelf of its only sample and is wrong has to pay for a new run'); click(pg, '[data-j="close"]', 200)
    # one sample that names no shelf at all
    pg.evaluate('()=>{window.__rng=()=>0.9999;' + READY + 'S.arch.reg=44;S.arch.turns=10000;S.arch.samples=1;S.slip=null;S.shift.run=null;GAME.go("shift")}'); click(pg, '#run-go', 400); end(pg); check('No sample reached a shelf' in cap() and 'The sample reached no shelf' in plot(), 'a single sample that falls outside the archive is counted as one'); click(pg, '[data-j="close"]', 200); clean(pg)
    pg = page(b, reduced_motion='reduce'); pg.evaluate('()=>{' + READY + 'GAME.go("shift")}'); pg.wait_for_timeout(200); check(pg.evaluate("getComputedStyle(document.querySelector('.stab-lamp')).animationName") == 'none', 'with reduced motion the lamp is still'); clean(pg)

def hands(b):   # the settings by hand: holding a button, typing, the slider, and what the machine will not take
    pg = page(b); pg.evaluate('()=>{' + READY + 'GAME.go("shift")}'); pg.wait_for_timeout(300)
    def hold(key, ms): box = pg.locator(f'[data-key="{key}"]').bounding_box(); pg.mouse.move(box['x'] + box['width'] / 2, box['y'] + box['height'] / 2); pg.mouse.down(); pg.wait_for_timeout(ms); pg.mouse.up(); pg.wait_for_timeout(100)
    seen = []; pg.expose_function('seenReg', lambda x: seen.append(x)); pg.evaluate("new MutationObserver(() => window.seenReg(document.querySelector('#t-places').textContent)).observe(document.querySelector('#t-places'), {childList: true, characterData: true, subtree: true})")
    hold('regplus', 90); check(arch(pg)[0] == 6 and pg.locator('#t-places').inner_text() == '64', 'one press adds one qubit, and the places double')
    hold('regplus', 2200); r = arch(pg)[0]; check(r >= 18 and seen[:4] == ['64', '128', '256', '512'], f'a button held down goes on stepping, one doubling at a time (reached {r} qubits in about two seconds)'); hold('regplus', 4200)
    check(arch(pg)[0] == 44 and pg.locator('[data-key="regplus"]').is_disabled(), 'and it stops at the largest register'); hold('regminus', 90); check(arch(pg)[0] == 43, 'the other button goes back one')
    put(pg, reg=40); hold('turnsplus', 90); check(arch(pg)[1] == 20000, 'turns go in steps of 10,000'); hold('samplesplus', 90); check(arch(pg)[2] == 2, 'one press makes two samples of one'); hold('samplesplus', 90); hold('samplesplus', 90); check(arch(pg)[2] == 8, 'and they go on doubling'); hold('samplesminus', 90); hold('samplesminus', 90); hold('samplesminus', 90); check(arch(pg)[2] == 1 and pg.locator('[data-key="samplesminus"]').is_disabled(), 'halved again they stop at one'); put(pg, samples=8)
    pg.locator('#t-slide').evaluate('e => { e.value = 900000; e.dispatchEvent(new Event("input", {bubbles: true})); }'); check(arch(pg)[1] == 900000 and pg.locator('#t-turns').input_value() == '900,000', 'the slider and the box show the same turns')
    # typing: a number counts as soon as the machine can take it, and is put right when the crew leaves the box
    for f, typed, stays, want in (('reg', '3', 40, 5), ('reg', '99', 5, 44), ('turns', '823549', 900000, 820000), ('turns', '9,999,999', 820000, 3000000), ('samples', '100', 8, 128), ('samples', '5000', 128, 128), ('samples', '', 128, 128), ('samples', '0', 128, 1), ('samples', '1', 1, 1)):
        i = {'reg': 0, 'turns': 1, 'samples': 2}[f]; pg.locator('#t-' + f).fill(typed); now = arch(pg)[i]; pg.locator('#t-' + f).blur(); pg.wait_for_timeout(60); check(now == stays and arch(pg)[i] == want and pg.locator('#t-' + f).input_value() == f'{want:,}', f'“{typed}” typed for {f} becomes {want:,}')
    pg.locator('#t-reg').focus(); pg.keyboard.press('ArrowDown'); pg.keyboard.press('ArrowDown'); check(arch(pg)[0] == 42 and pg.evaluate('document.activeElement.id') == 't-reg', 'the arrow keys step a box and leave the focus in it')
    # the page follows the clock without losing the crew's place
    pg.evaluate('window.mark = document.querySelector("#run-block"); window.scrollTo(0, 60)'); y = pg.evaluate('scrollY'); a = pg.locator('#run-block [data-price="left"]').inner_text(); pg.wait_for_timeout(2100)
    check(pg.locator('#run-block [data-price="left"]').inner_text() != a and pg.evaluate('window.mark.isConnected && document.activeElement.id === "t-reg"') and pg.evaluate('scrollY') == y, 'the prices follow the clock, while the page, its focus and its scroll stay where they are')
    check(pg.locator('#run-block [role="status"], #run-block [aria-live]').count() == 0, 'and a screen reader is not told about every second')
    # below the archive's size nothing can be bought, by mouse, keyboard or code
    put(pg, reg=39); n = pen(pg); pg.evaluate('GAME.LS.ACT.tuneRun()'); pg.locator('#run-go').evaluate('e => e.click()'); pg.wait_for_timeout(200); click(pg, '#est-go', 1200)
    check(pen(pg) == n and not pg.evaluate('GAME.S.shift.trials.length') and pg.locator('#job[open]').count() == 0 and pg.locator('#t-angle').inner_text() == 'At rest' and pg.locator('#t-places').inner_text() == '549,755,813,888', 'with 39 qubits no run can be bought in any way, and the estimate that shows it is free')
    clean(pg)

def keys(b):   # the whole last shift with Tab, Enter, Space, Escape and the arrows
    pg = page(b); pg.evaluate('()=>{window.__rng=()=>0.2;' + SEALED + 'GAME.go("shift")}'); pg.wait_for_timeout(700)
    pg.keyboard.press('Escape'); pg.wait_for_timeout(700); check(not pg.evaluate('GAME.LS.opening()'), 'Escape skips the opening')
    def to(key, press='Enter', w=150):
        for _ in range(70):
            if pg.evaluate('(document.activeElement || {}).dataset && document.activeElement.dataset.key') == key: break
            pg.keyboard.press('Tab')
        else: return check(False, f'Tab never reaches {key}')
        if press: pg.keyboard.press(press); pg.wait_for_timeout(w)
    on = lambda: pg.evaluate('document.activeElement.dataset.key')
    to('pick-arun', 'Space'); to('pick-mira', 'Space'); to('toStones', w=500); check(pg.evaluate('GAME.S.shift.pick.join()') == 'arun,mira' and at(pg)[1] == 'restore', 'two scans chosen by keyboard')
    to('flip-c', 'Space', 300); to('scanFault-mira', 'Space'); check(on() == 'scanFault-mira', 'a choice leaves the focus where it was'); to('submit', w=300); pg.keyboard.press('Escape'); pg.wait_for_timeout(700)
    check(pg.evaluate('GAME.S.shift.restored') and pg.evaluate("document.activeElement.id") == 'shift-ask', 'the whole account is submitted by keyboard, and the focus waits on the answer'); to('toSearch', None)
    pg.keyboard.press('Enter'); pg.wait_for_timeout(500); to('pass', w=400); end(pg); pg.keyboard.press('Escape'); pg.wait_for_timeout(250)
    if pg.locator('#job[open]').count(): click(pg, '[data-j="close"]', 250)
    to('toTune', w=500); to('regin', None)
    for _ in range(35): pg.keyboard.press('ArrowUp')
    to('slide', None)
    for _ in range(79): pg.keyboard.press('ArrowRight')
    check(arch(pg)[:2] == [40, 800000], f'the register and the turns move by keyboard (got {arch(pg)})'); to('samplesplus'); check(arch(pg)[2] == 2, 'and so do the samples'); to('tuneTest', w=1900); to('tuneRun', w=400); end(pg)
    for _ in range(12):
        if pg.evaluate('(document.activeElement || {}).dataset && document.activeElement.dataset.bin') == '12': break
        pg.keyboard.press('Tab')
    pg.keyboard.press('Enter'); pg.wait_for_timeout(150)
    for _ in range(12):
        if pg.evaluate('(document.activeElement || {}).dataset && document.activeElement.dataset.j') == 'do': break
        pg.keyboard.press('Tab')
    pg.keyboard.press('Enter'); pg.wait_for_timeout(1300); check(pg.evaluate('!!GAME.S.slip'), 'a bar is chosen and its aisle checked by keyboard')
    if pg.locator('#job[open]').count(): click(pg, '[data-j="close"]', 400)
    pg.wait_for_function('GAME.LS.view() === "record"'); pg.wait_for_timeout(300); to('shiftDoor', w=300); check(on() == 'passageSkip', 'on the way to the door the focus is on Skip')
    pg.keyboard.press('Escape'); pg.wait_for_timeout(600); check(at(pg)[0] == 'door' and pg.evaluate('document.querySelector(".passage") === null'), 'Escape goes on to the door'); clean(pg)

def calm(b):   # reduced motion: nothing moves by itself and nothing makes the crew wait; then a new mission
    pg = page(b, reduced_motion='reduce'); click(pg, '[data-act="begin"]'); check(at(pg)[0] == 'lab', 'with reduced motion the mission starts in the laboratory at once')
    pg.evaluate("()=>{const S=GAME.S; S.gate=true; GAME.go('chamber')}"); pg.wait_for_timeout(200); pg.fill('#word-a', 'ΗΛΙΟΣ'); pg.fill('#word-b', 'ΥΔΩΡ'); click(pg, '[data-act="wake"]', 200); check(pg.locator('.scan-panel[data-k="door"]').count() == 1 and pg.locator('.passage').count() == 0 and pg.evaluate('GAME.S.hall.survey'), 'the crew stands before the inner door at once, without the walk')
    pg.evaluate('()=>{window.__rng=()=>0.2;' + SEALED + 'S.arch.sized=true;GAME.go("shift")}'); pg.wait_for_timeout(150)
    check(not pg.evaluate('GAME.LS.opening()') and pg.evaluate('GAME.S.shift.seen') and pg.locator('.wcard').first.is_visible(), 'the last shift opens on its first question, without the opening')
    moving = 'document.getAnimations().filter(a => a.playState === "running" && a.effect.getComputedTiming().duration > 50).length'; check(pg.evaluate(moving) == 0, f'nothing on the page moves (got {pg.evaluate(moving)})')
    for s in ('[data-act="scanPick"][data-w="arun"]', '[data-act="scanPick"][data-w="mira"]', '[data-key="toStones"]', '[data-key="flip-c"]', '[data-act="scanFault"][data-w="mira"]', '[data-act="submit"]', '[data-key="toSearch"]', '[data-key="toTune"]'): click(pg, s, 90)
    put(pg, reg=40, turns=800000); click(pg, '#est-go', 200); check(pg.locator('#t-angle').inner_text() == '87.43°', 'submitting the reconstruction and asking for an estimate answer at once'); click(pg, '#run-go', 300); end(pg); click(pg, '#job-list [data-bin="12"]', 80); click(pg, '[data-j="do"]', 200); click(pg, '[data-j="close"]', 300)
    check(at(pg)[1] == 'record' and 'Take us up.' in pg.locator('#bye').inner_text(), 'the record and Sol’s last words are there to read'); click(pg, '[data-act="shiftDoor"]', 200); check(at(pg)[0] == 'door', 'the door follows at once')
    pg.evaluate('()=>{GAME.S.notebook={...GAME.E.trueKey()};GAME.S.lit=true;GAME.S.pin=DATA.codes[1];GAME.render()}'); click(pg, '[data-act="restore"]', 300); check(at(pg)[0] == 'dawn', 'and so does the ending')
    click(pg, '[data-act="again"]', 300); s = pg.evaluate('({s: GAME.S.shift, f: GAME.fresh().shift, a: GAME.S.arch, g: GAME.fresh().arch, scene: GAME.S.scene, slip: GAME.S.slip})'); check(s['s'] == s['f'] and s['a'] == s['g'] and s['scene'] == 'dispatch' and s['slip'] is None and pg.locator('.room[data-go="shift"]:not([disabled])').count() == 0, 'a new mission starts with the last shift untouched and locked, without the estimates, runs and checks of the one before')
    clean(pg)

def luck(b):   # about one classical scan in 3,700 meets the record by chance, in either room; that crew must still reach the inner door
    for room, state, back in (('chamber', 'S.seal.box=S.seal.broken=false;', 'Back to the terminal'), ('shift', 'Object.assign(S.shift,{seen:true,pick:["arun","mira"],restored:true,flip:{c:true,d:false},fault:"mira",view:"scan"});', 'Back to the search')):
        pg = page(b, reduced_motion='reduce'); pg.evaluate('()=>{window.__rng=()=>0;' + SEALED + state + f'GAME.go("{room}")' + '}'); pg.wait_for_timeout(150)
        click(pg, '[data-act="pass"]', 300); done = pg.locator('[data-j="close"].primary')
        check('Against all odds' in pg.locator('#job-cap').inner_text() and done.inner_text() == back, f'a lucky scan says so, and its button reads "{back}"')
        done.click(); pg.wait_for_timeout(150); click(pg, '.room[data-go="door"]:not([disabled])', 200)
        check(pg.evaluate('GAME.S.slip.via') == 'pass' and at(pg)[0] == 'door' and not pg.errs, 'and that crew can go on to the inner door, without a second search' + ''.join('; ' + e for e in pg.errs[:4]))

PARTS = {'account': account, 'resume': resume, 'saves': saves, 'bars': bars, 'more': more, 'slips': slips, 'hands': hands, 'keys': keys, 'calm': calm, 'luck': luck}
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get('CHROME') or None)
    for name in sys.argv[1:] or PARTS: PARTS[name](b)
    b.close()
print('ALL PASSED' if not fails else f'{len(fails)} FAILED'); raise SystemExit(1 if fails else 0)
