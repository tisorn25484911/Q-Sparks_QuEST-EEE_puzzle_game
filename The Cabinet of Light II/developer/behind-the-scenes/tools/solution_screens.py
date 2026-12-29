#!/usr/bin/env python3
"""Make the pictures for the solution book with screenshots: the game's own screens, with the clue words highlighted and numbered.

    python3 developer/behind-the-scenes/tools/solution_screens.py [name ...]      (every picture if none is named)

The words come from the \\key{number}{words} marks in cabinet-of-light-ii-solution-book.tex and are looked up on the screen of the
player build. If a word is not there exactly once, or a mark has no picture, this stops with an error, so the book, the
pictures and the game always agree. Run it after changing any of them, then build_papers.sh. Takes about half a minute.
Needs Playwright, Pillow and a graphics card. Set CHROME to use an installed browser, and BUILD to photograph another file than
the player build in developer/html.
"""
import io, os, pathlib, re, sys
from concurrent.futures import ProcessPoolExecutor
from PIL import Image
from playwright.sync_api import sync_playwright

TOP = pathlib.Path(__file__).resolve().parents[3]
GAME = pathlib.Path(os.environ.get('BUILD') or TOP / 'developer/html/cabinet-of-light-ii.html').resolve().as_uri()
BOOK = TOP / 'organiser/solution-book/latex/cabinet-of-light-ii-solution-book.tex'
OUT = TOP / 'organiser/solution-book/latex/screenshots'
DPI, CHIP, SHARP = 330, 3.3, 2      # most dots per inch; printed size of a number, in millimetres; screen pixels for each page pixel
YELLOW = '#FFD55E'                  # the same as \definecolor{mark} in screenshots/layout.tex

# ---------------------------------------------------------------- the pictures
# clue: the box in the book it belongs to. mm: its printed width. window: how large the browser is. scene: the page of the game.
# state: what the crew has done. area: what to photograph, from the first of these to the last. crop: which part of that, as shares
# (left, top, right, bottom). pad: room around it. marks: {number: where its words are}. wash: something to highlight without a number.
WIDE, NOTE, HALF = (1440, 900), (760, 1700), (560, 1700)      # in a narrow window the papers lie under the picture, and their words come out larger
IN = 'S.started=S.told.gate=S.told.door=S.told.hall=true;'
ALL = "for(const b of ENGINE.BENCHES)Object.assign(S.drawers[b],{open:true,taken:true});"
DAY = ALL + "S.done=S.cabinet.open=S.told.opened=true;S.cabinet.dials=[...ENGINE.CODE];S.finished={left:300,penalty:0,hints:0};CABINET3D.cue('day',1);"
SWUNG = "Object.assign(S.dg,{gun:true,reach:3,angle:4});for(let a=4;a<=176;a+=.5)GAME.TOUCH.drag('cup',{reach:3,angle:a});"      # one slow swing at a steady distance
SPARKS = "Object.assign(S.photo,{lamp:true,apart:true,x:(700-250)/150-1.6});"                                                    # the bulb at 250 nanometres
GLASS = "S.lens.shapes=[[%s]];" % ','.join('[%d,%d]' % p for p in [(110, 0), (125, 0), (146, 67), (160, 122), (162, 157), (150, 178), (110, 178)])      # the first of the six glasses in the book
BURNING = "S.lens.shapes=[[%s]];" % ','.join('[%d,%d]' % p for p in [(110, 0), (170, 0), (160, 60), (145, 110), (120, 170), (110, 170)])              # the fourth
LIT = "GAME.rays=ENGINE.light(S).rays;"
SCREENS = {
    'bench-dg': dict(mm=170, scene='dg', state="Object.assign(S.dg,{gun:true,reach:3,angle:38});", area=['#frame'], crop=(0, .01, 1, .86)),
    'dg-note': dict(clue='dg', mm=79, window=HALF, scene='dg', area=['#note'], marks={n: '#note' for n in (1, 2, 3, 4)}),
    'dg-slate': dict(clue='slate', mm=79, window=HALF, scene='dg', do="GAME.ACT.tab({tab:'slate'})", area=['#note'], marks={5: '#note'}),
    'strip': dict(mm=84, window=NOTE, scene='dg', do=SWUNG + "GAME.ACT.tab({tab:'strip'})", area=['#note canvas']),
    'bench-helium': dict(mm=170, scene='helium', state="Object.assign(S.helium,{coil:true,ring:ENGINE.FOCUS});", area=['#frame'], crop=(0, .14, 1, .92)),
    'helium-note': dict(clue='helium', mm=79, window=HALF, scene='helium', area=['#note'], marks={n: '#note' for n in (1, 2, 3, 4)}),
    'helium-sum': dict(clue='sum', mm=79, window=HALF, scene='helium', do="GAME.ACT.tab({tab:'sum'})", area=['#note'], marks={5: '#note'}),
    'board-sharp': dict(mm=74, scene='helium.close', state="Object.assign(S.helium,{coil:true,ring:ENGINE.FOCUS});", area=['#frame']),
    'board-smear': dict(mm=74, scene='helium.close', state="Object.assign(S.helium,{coil:true,ring:25});", area=['#frame']),
    'bench-photo': dict(mm=170, scene='photo', state="Object.assign(S.photo,{lamp:true,x:(700-540)/150-1.6});", area=['#frame'], crop=(0, .14, 1, .92)),
    'photo-note': dict(clue='photo', mm=118, window=NOTE, scene='photo', area=['#note'], marks={n: '#note' for n in (1, 2, 3, 4, 5)}),
    'card-up': dict(mm=74, scene='photo.close', state=SPARKS, area=['#frame']),
    'card-little': dict(mm=74, scene='photo.close', state="Object.assign(S.photo,{curtain:true,x:(700-300)/150-1.6});", area=['#frame']),
    'bench-lens': dict(mm=170, scene='lens', state=GLASS + LIT, area=['#frame'], crop=(0, .14, 1, .92)),
    'lens-note': dict(clue='lens', mm=118, window=NOTE, scene='lens', area=['#note'], marks={n: '#note' for n in (1, 2, 3, 4, 5)}),
    'frame-ring': dict(mm=74, scene='lens.close', state=GLASS + LIT, area=['#frame']),
    'frame-point': dict(mm=74, scene='lens.close', state=BURNING + LIT, area=['#frame']),
    'readings': dict(mm=100, window=NOTE, scene='lens', state=GLASS + LIT, do="GAME.ACT.tab({tab:'tests'})", area=['.tests'], pad=8),
    'cabinet': dict(mm=170, scene='letter', area=['#frame'], crop=(0, .16, 1, .67)),
    'letter': dict(clue='letter', mm=100, scene='letter', area=['.letter p:nth-of-type(4)'], pad=12, marks={1: '.letter p:nth-of-type(4)'}),
    'lock': dict(mm=80, scene='cabinet', state=ALL + 'S.cabinet.dials=[...ENGINE.CODE];', area=['#frame'], crop=(0, .2, 1, .78)),
    'morning': dict(mm=100, scene='morning', state=DAY + 'S.named=true;', area=['#frame'], crop=(0, .1, 1, .8))}

# ---------------------------------------------------------------- the marks
STYLE = '''*{transition:none!important;animation:none!important} html{scroll-behavior:auto!important} :focus-visible{outline:none!important} .letter,.leaves li,.wire{transform:none!important}
::highlight(book){background-color:%s;color:#1B232B}
book-keep{white-space:nowrap} book-word{background:%s;color:#1B232B;padding-right:.08em;text-shadow:none} book-chip{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;min-width:var(--s);padding:0 calc(var(--s) * .12);height:var(--s);margin:calc(var(--s) * -1) 0 calc(var(--s) * -1) .05em;vertical-align:middle;border-radius:calc(var(--s) * .14);
  background:#22313F;color:#fff;box-shadow:0 0 0 calc(var(--s) * .06) %s;font:700 calc(var(--s) * .74)/1 Commissioner,sans-serif;letter-spacing:0;text-shadow:none}''' % (YELLOW, YELLOW, YELLOW)
HELP = r'''window.BOOK={seen:[],
  need(ok,what){if(!ok)throw Error(what)},
  find(where,words){const el=document.querySelector(where);this.need(el,where+' is not on the screen');const w=document.createTreeWalker(el,NodeFilter.SHOW_TEXT),at=[];let all='';while(w.nextNode())for(let i=0;i<w.currentNode.data.length;i++){at.push([w.currentNode,i]);all+=w.currentNode.data[i];}
    const a=all.indexOf(words);this.need(a>=0&&all.indexOf(words,a+1)<0,`"${words}" is ${a<0?'not':'more than once'} on the screen, in ${where}`);const r=new Range(),z=at[a+words.length-1];r.setStart(...at[a]);r.setEnd(z[0],z[1]+1);return r},
  chip(n,size){const c=document.createElement('book-chip');c.textContent=n;c.style.setProperty('--s',size+'px');return c},
  paint(r){this.seen.push(r);CSS.highlights.set('book',new Highlight(...this.seen))},
  // the last word gets a background of its own, so that a slanting last letter is not cut off, and stays on one line with its number
  mark(where,words,n,size){const r=this.find(where,words),e=r.cloneRange(),t=r.endContainer,k=document.createElement('book-keep'),w=document.createElement('book-word');e.setStart(t,Math.max(t===r.startContainer?r.startOffset+1:0,t.data.lastIndexOf(' ',r.endOffset-1)+1));e.surroundContents(w);
    w.replaceWith(k);k.append(w,this.chip(n,size));r.setEndBefore(k);this.paint(r)},
  wash(where){const el=document.querySelector(where);this.need(el,where+' is not on the screen');for(const e of el.children.length?el.children:[el]){const r=new Range();r.selectNodeContents(e);this.paint(r)}},
  area(list,pad){const b=list.map(s=>{const e=document.querySelector(s);this.need(e,s+' is not on the screen');return e.getBoundingClientRect()}),x=Math.min(...b.map(r=>r.left))-pad,y=Math.min(...b.map(r=>r.top))-pad;return{x,y,width:Math.max(...b.map(r=>r.right))-x+pad,height:Math.max(...b.map(r=>r.bottom))-y+pad}}};'''


def book():
    """{clue: {number: words}} from the book."""
    return {name: {int(n): t for n, t in re.findall(r'\\key\{(\d+)\}\{([^{}]*)\}', body)} for name, body in re.findall(r'\\begin\{clue\}\[(\w+)\](.*?)\\end\{clue\}', BOOK.read_text(), re.S)}


def save(name, g, clip, mm):
    """Photograph, bring to the printed size, and note that size in the file: LaTeX prints it as it is."""
    im = Image.open(io.BytesIO(g.screenshot(clip=clip))).convert('RGB'); dpi = min(DPI, int(im.width / mm * 25.4)); w = round(mm / 25.4 * dpi)
    im.resize((w, round(im.height * w / im.width)), Image.LANCZOS).save(OUT / f'{name}.jpg', quality=90, subsampling=0, optimize=True, dpi=(dpi, dpi))
    return f'{name}: {mm:g} x {im.height / im.width * mm:.0f} mm, {dpi} dpi'


def screens(names):
    """Returns what was made and which marks it shows."""
    said, shown, words = [], [], book()
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=os.environ.get('CHROME') or None, args=['--ignore-gpu-blocklist'] + (['--use-angle=metal'] if sys.platform == 'darwin' else []))
        for name in names:
            s = SCREENS[name]; w, h = s.get('window', WIDE); box = [s['area'], s.get('pad', 0)]; g = b.new_page(viewport={'width': w, 'height': h}, device_scale_factor=SHARP)
            g.goto(GAME); g.wait_for_function('typeof GAME !== "undefined" && GAME.ready === true', timeout=60000); g.add_style_tag(content=STYLE); g.evaluate(HELP)
            g.evaluate('()=>{GAME.halt();const S=GAME.S;S.frozen=true;%s%s GAME.paintAll();GAME.tell();GAME.go("%s",{cut:true,force:true});CABINET3D.redraw()}' % (IN, s.get('state', ''), s['scene'])); g.wait_for_timeout(1800)
            if 'do' in s: g.evaluate('()=>{const S=GAME.S;%s}' % s['do']); g.wait_for_timeout(200)
            size = CHIP * g.evaluate('a=>BOOK.area(...a).width', box) / s['mm']
            for n, where in s.get('marks', {}).items(): g.evaluate('a=>BOOK.mark(...a)', [where, words[s['clue']][n], n, size]); shown.append((s['clue'], n))
            if 'wash' in s: g.evaluate('w=>BOOK.wash(w)', s['wash'])
            g.wait_for_timeout(80); a = g.evaluate('a=>BOOK.area(...a)', box); l, t, r, d = s.get('crop', (0, 0, 1, 1))
            if a['y'] < 0 or a['y'] + a['height'] > h: raise SystemExit(f'{name} does not fit into its window')
            said.append(save(name, g, dict(x=a['x'] + l * a['width'], y=a['y'] + t * a['height'], width=(r - l) * a['width'], height=(d - t) * a['height']), s['mm'])); g.close()
    return said, shown


if __name__ == '__main__':
    OUT.mkdir(exist_ok=True); names = sys.argv[1:] or [*SCREENS]
    if set(names) - set(SCREENS): sys.exit('No such picture. The names are: ' + ', '.join(SCREENS))
    with ProcessPoolExecutor(4) as pool: done = list(pool.map(screens, [names[k::4] for k in range(4) if names[k::4]]))
    print('\n'.join(sorted(line for said, _ in done for line in said)))
    if not sys.argv[1:]:
        want, have = {(c, n) for c, m in book().items() for n in m}, {m for _, shown in done for m in shown}
        if want != have: sys.exit(f'Marks without a picture: {sorted(want - have)}; pictures without a mark: {sorted(have - want)}')
        print(f'{len(names)} pictures. All {len(want)} marks in the book are on them, word for word.')
