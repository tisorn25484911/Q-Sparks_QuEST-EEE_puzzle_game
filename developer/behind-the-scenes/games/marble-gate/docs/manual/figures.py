#!/usr/bin/env python3
"""Take the manual's pictures of the game again, from the two built files.

    python3 docs/manual/figures.py [name ...]      (every one of them if none is named)

Needs Playwright, Pillow and a graphics card. Set CHROME to use an installed browser. About half a minute. The pictures of the
orbit, the laboratory, the ending and the four capsules (orbit3d, lab3d, ending3d, capsules) come from the 3D source instead
and change only with it, and estimator25 was taken by hand.
"""
import io, json, os, pathlib, sys
from concurrent.futures import ProcessPoolExecutor
from PIL import Image
from playwright.sync_api import sync_playwright

HERE = pathlib.Path(__file__).resolve().parent
HTML = HERE.parents[4] / 'html'
HALL = 'S.gate=S.hall.seen=true;'
AWAKE = HALL + 'S.arch.woke=S.hall.survey=true;Object.assign(S.arch.in,{a:GAME.E.archiveTruth().a,b:GAME.E.archiveTruth().b});'
OPEN = AWAKE + 'S.seal.box=S.seal.broken=S.shift.seen=true;S.seal.looks=[500,250,375,312,281,296,288,292,290,289];'
CHOSEN = OPEN + 'Object.assign(S.shift,{pick:GAME.E.suspects(),view:"restore"});'
ACCOUNT = CHOSEN + 'Object.assign(S.shift,{flip:{c:true,d:false},fault:"mira"});'
BUILT = ACCOUNT + 'S.arch.in=GAME.E.archiveTruth();S.shift.restored=true;S.arch.sized=true;'
TEST = 'const m=GAME.E.groverModel(GAME.E.archiveQuery(S.arch.in),40),test=(id,k)=>({id,kind:"test",reg:40,turns:k,angle:GAME.E.lean(m,k)*180/Math.PI,fee:GAME.E.estimateCost()});'
TUNE = BUILT + TEST + 'Object.assign(S.shift,{view:"tune",trials:[test(1,1e5),test(2,8e5)]});Object.assign(S.arch,{reg:40,turns:8e5,samples:8});'
# a run at 400,000 turns with its samples given, each as an aisle and the label of a shelf. H37 is the maker's record. was: how many
# of them the crew had before it took more
def sampled(seen, was=0):
    return BUILT + TEST + '''const seen=%s,was=%d,count=l=>{const c=Array(16).fill(0);for(const[a]of l)c[a-1]++;return c;},fee=GAME.E.runCost(40,4e5,was||seen.length).total+(was?GAME.E.moreCost(4e5):0);
  Object.assign(S.arch,{reg:40,turns:4e5,samples:was||seen.length});S.shift.view="tune";S.shift.run={id:2,reg:40,turns:4e5,n:seen.length,fee,wrong:[],own:"H37",seen,counts:count(seen),none:0,hits:seen.filter(x=>x[1]==="H37").length,...(was?{before:count(seen.slice(0,was))}:{})};
  S.shift.trials=[test(1,1e5),{id:2,kind:"run",reg:40,turns:4e5,n:seen.length,fee,none:0,miss:[]}];''' % (json.dumps(seen), was)
# the tallest bar is three different shelves, and a shorter one is the same shelf twice
BARS = sampled([[3, 'K17'], [6, 'B41'], [12, 'H37'], [6, 'F29'], [9, 'R13'], [12, 'H37'], [6, 'D82'], [15, 'A56']])
# four samples from four aisles, and then four more
MORE = sampled([[3, 'K17'], [6, 'B41'], [12, 'H37'], [9, 'R13'], [12, 'H37'], [15, 'A56'], [12, 'H37'], [6, 'F29']], 4)
FOUND = 'S.slip={ok:true,kind:"found",via:"grover",address:GAME.E.ADDRESS,words:GAME.E.trueWords(),reg:40,turns:800000,samples:8};S.shift.view="record";'
READ = 'DATA.molecules.forEach((f,i)=>{S.fw[i]=f.id;S.cpl[i]=f.mask.slice();});'
OVER = 'S.done=true;Object.assign(S,{hintCount:3,penalty:868,searches:2,pulls:1});S.finished={used:4010,at:Date.now()};S.overruns=[{what:CONTENT.time.what.machine(64),cost:350,left:180}];'
press = lambda s: f"document.querySelector('{s}').click()"
# inspector: with the answers shown. desk: with the director's desk in the picture. size: the window. left: the mission clock, in seconds.
# state: what the crew has done. go: the room. do: what happens next, in order. area: what to photograph, or None for the whole window.
# at: how the 3D scene is moved on. The decks' own pictures, in decks/src/shots.py, are described the same way and may also give
# css: a change to the page. live: the scene plays by itself, and the picture is taken when this becomes true. parts: places on the picture that a slide points at, each a selector or a selector and its number.
FIG = {
    'survey': dict(size=(1440, 1000), state='', go='lab', area='.film', left=3420),
    'bench_gate': dict(inspector=True, size=(1440, 1000), state='S.svc[0]="quantum";', go='lab', area='.bench > *:last-child', left=3180),
    'lock': dict(size=(1440, 1000), state='S.fw=["A","B","",""];S.cpl[0]=DATA.molecules[0].mask.slice();S.cpl[1]=DATA.molecules[1].mask.slice();S.certs[0]={E:-288.4,dp:1,svc:"classical",fw:"A",mask:S.cpl[0],run:1};S.certs[1]={E:-280.4,dp:1,svc:"classical",fw:"B",mask:S.cpl[1],run:1};', go='lab', area='.lockplate', left=3000),
    'hall3d': dict(size=(1440, 1000), state=HALL, go='chamber', area='.hall-stage', at='3,1/30,90', left=2400),
    'hall_close': dict(size=(1440, 1000), state=HALL, go='chamber', do=[press('[data-key="scan-wallA"]')], area='.hall-stage', at='6,1/30,120', left=2380),
    'hall_door': dict(size=(1440, 1000), state=AWAKE + 'S.hall.focus="door";', go='chamber', area='.hall-stage', at='6,1/30,120', left=2220),
    'seal': dict(inspector=True, size=(1180, 1000), state=AWAKE + '''S.seal.box=true;S.seal.looks=[500,250,375,312,281,296,288,292,290,289];
      S.seal.strike=[...new Set(GAME.E.wordCells().flat())];''', go='chamber', area='.lockbox', left=2100,
                 do=["(()=>{const f=document.querySelector('#folders');f.scrollTop=f.children[288].offsetTop-f.children[0].offsetTop-f.clientHeight/2+16;})()"]),
    'hint_warning': dict(size=(1100, 900), state=READ, go='lab', area='#modal', left=2880, do=[press('[data-act="hint"]'), press('#modal [data-h="take"]'), press('#modal [data-h="close"]'), 'GAME.S.lamps=[1,0,0,0,1,0];GAME.render()', press('[data-act="hint"]'), press('#modal [data-h="take"]')]),
    'shift': dict(inspector=True, size=(1440, 950), state=OPEN + 'S.shift.pick=["arun"];', go='shift', area='.scene.shift', left=1560),
    'stones': dict(inspector=True, size=(1440, 1000), state=CHOSEN, go='shift', area='.scene.shift', left=1380),
    'proof': dict(size=(1440, 1000), state=ACCOUNT, go='shift', do=[press('[data-act="submit"]')], area='.shift-stage', left=1260, live='MG3D.debug.scene().shift.proofT>3.9'),
    'dial': dict(inspector=True, size=(1440, 930), state=TUNE, go='shift', area='.tune-grid', left=480),
    'worth': dict(size=(1100, 800), state=TUNE + 'S.arch.samples=64;', go='shift', do=[press('#run-go')], area='#modal', left=480),
    'bars': dict(size=(1200, 860), state=BARS, go='shift', do=[press('[data-act="tuneBack"]'), press('#job-list [data-bin="12"]')], area='#job', left=700),
    # the organiser manual's: the tallest bar looked behind, and the answer left out
    'labels': dict(size=(1200, 860), state=BARS, go='shift', do=[press('[data-act="tuneBack"]'), press('#job-list [data-bin="6"]')], area='#job', left=700),
    'more': dict(size=(1200, 860), state=MORE, go='shift', do=[press('[data-act="tuneBack"]'), press('#job-list [data-bin="12"]')], area='#job', left=690),
    'confirm_past': dict(size=(1100, 800), state=TUNE + 'S.arch.samples=64;', go='shift', do=[press('#run-go')], area='#modal', left=180),
    'record': dict(inspector=True, size=(1440, 900), state=BUILT + FOUND, go='shift', do=[press('[data-key="byeReplay"]')], area='.found-grid', at='1.2,1/30,36', left=640),
    'report_over': dict(size=(1440, 900), state=BUILT + FOUND + OVER, go='dawn', area='.report', left=-410, css='.report{padding:16px 20px}'),
    'desk': dict(inspector=True, desk=True, size=(1600, 900), state='', go='lab', area=None, at='4,1/30,60', left=3420)}


PARTS = """([area, parts]) => { const at = n => n.getBoundingClientRect(), o = area ? at(document.querySelector(area)) : {left: 0, top: 0, width: innerWidth, height: innerHeight}, out = {W: o.width, H: o.height};
  for (const [k, q] of Object.entries(parts)) { const [css, i] = Array.isArray(q) ? q : [q, 0], n = document.querySelectorAll(css)[i]; if (!n) throw Error('Nothing on the page is ' + css); const r = at(n); out[k] = [r.left - o.left, r.top - o.top, r.width, r.height]; }
  return out; }"""


def photograph(f, file):
    """One picture, saved as a JPEG. Returns its size on the page and where its parts are."""
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=os.environ.get('CHROME') or None, args=['--ignore-gpu-blocklist'] + (['--use-angle=metal'] if sys.platform == 'darwin' else []))
        g = b.new_page(viewport={'width': f['size'][0], 'height': f['size'][1]}, device_scale_factor=2)
        live = f.get('live'); g.goto((HTML / ('marble-gate-inspector.html' if f.get('inspector') else 'marble-gate.html')).as_uri() + ('' if live else '?still3d')); g.evaluate('localStorage.clear()'); g.reload(); g.evaluate('document.fonts.ready')
        g.add_style_tag(content='*{transition:none!important;animation:none!important}html{scroll-behavior:auto!important}:focus-visible{outline:none!important}#director-tab{display:none!important}' + ('' if f.get('desk') else '.hud,.instrument{position:static!important}') + f.get('css', ''))
        g.evaluate('()=>{const S=GAME.S;S.started=S.frozen=true;S.remaining=%d;%s%sGAME.go("%s")}' % (f['left'], f['state'], 'S.answers=true;' if f.get('inspector') else '', f['go']))
        if f.get('inspector') and not f.get('desk'): g.evaluate("document.body.classList.remove('director-open')")
        g.wait_for_function('window.MG3D&&MG3D.debug.scene()&&MG3D.debug.scene().ready!==false' + ('&&MG3D.debug.scene().shift.built' if f['go'] == 'shift' else ''), timeout=15000)
        g.evaluate('window.scrollTo(0,0)')
        if live: g.wait_for_timeout(2500)
        else: g.evaluate('MG3D.debug.renderAt(3,1/30,60)'); g.wait_for_timeout(200)
        for js in f.get('do', []): g.evaluate(js); g.wait_for_timeout(450)
        if live: g.wait_for_function(live)
        else: g.evaluate(f"MG3D.debug.renderAt({f.get('at', '4,1/30,120')})"); g.wait_for_timeout(300)
        g.evaluate('document.activeElement.blur()'); shot = g.locator(f['area']).first.screenshot() if f['area'] else g.screenshot()
        Image.open(io.BytesIO(shot)).convert('RGB').save(file, quality=88, optimize=True); box = g.evaluate(PARTS, [f['area'], f.get('parts', {})]); b.close()
    return box


def take(name): box = photograph(FIG[name], HERE / 'fig' / f'{name}.jpg'); return f"{name}: {2 * box['W']:.0f} x {2 * box['H']:.0f}"


if __name__ == '__main__':
    names = sys.argv[1:] or list(FIG); bad = [n for n in names if n not in FIG]
    if bad: sys.exit(f'No such picture: {", ".join(bad)}. The names are: {", ".join(FIG)}')
    with ProcessPoolExecutor(4) as pool: print('\n'.join(pool.map(take, names)))
