#!/usr/bin/env python3
"""Make the pictures for the solution book with screenshots: the game's own screens, with the clue words highlighted and numbered.

    python3 developer/behind-the-scenes/tools/solution_screens.py [name ...]      (every picture if none is named)

The words come from the \\key{number}{words} marks in marble-gate-solution-book.tex and are looked up on the screen of the
player build. If a word is not there exactly once, or a mark has no picture, this stops with an error, so the book, the
pictures and the game always agree. Run it after changing any of them, then build_papers.sh. Takes about half a minute.
Needs Playwright, Pillow and a graphics card. Set CHROME to use an installed browser.
"""
import io, os, pathlib, re, sys
from concurrent.futures import ProcessPoolExecutor
from PIL import Image
from playwright.sync_api import sync_playwright

TOP = pathlib.Path(__file__).resolve().parents[3]
GAME = (TOP / 'developer/html/marble-gate.html').as_uri()
BOOK = TOP / 'organiser/solution-book/latex/marble-gate-solution-book.tex'
OUT = TOP / 'organiser/solution-book/latex/screenshots'
DPI, CHIP, SHARP = 330, 3.3, 3      # most dots per inch; printed size of a number, in millimetres; screen pixels for each page pixel
YELLOW = '#FFD55E'                  # the same as \definecolor{mark} in screenshots/layout.tex

# ---------------------------------------------------------------- the pictures
# clue: the box in the book it belongs to. mm: its printed width. window: how wide the browser is; a narrow one gives larger words.
# state: what the crew has done. area: what to photograph, from the first of these to the last. wide: its width, if not all of it. pad: room around it, or (around, below).
# marks: {number: where its words are}, or (where, words) if the screen words it differently from the book. live: with its 3D scene.
# signs: {number: drawn signs}, each as the row they stand in, the first, the last, and the side with room for the number.
# do: what happens on the screen before the picture, in order.
LAB = 'GAME.go("lab");'
HALL = 'S.gate=S.hall.seen=true;'
AWAKE = HALL + 'S.arch.woke=S.hall.survey=true;S.arch.in=GAME.E.archiveTruth();'
OPEN = AWAKE + 'S.seal.box=S.seal.broken=S.shift.seen=true;'
SHIFT = 'GAME.go("shift");'
RESTORE = OPEN + 'Object.assign(S.shift,{pick:GAME.E.suspects(),view:"restore"});'
ACCOUNT = RESTORE + 'Object.assign(S.shift,{flip:{c:true,d:false},fault:"mira"});'      # the right reconstruction, not submitted yet
RESTORED = ACCOUNT + 'S.shift.restored=true;'
# one early estimate and one that brings the needle upright, at the prices the game itself asks
TUNED = RESTORED + '''{const m=GAME.E.groverModel(GAME.E.archiveQuery(S.arch.in),40),t=(id,k)=>({id,kind:'test',reg:40,turns:k,angle:GAME.E.lean(m,k)*180/Math.PI,fee:GAME.E.estimateCost()});
  S.arch.sized=true;S.shift.trials=[t(1,1e5),t(2,8.2e5)];Object.assign(S.arch,{reg:40,turns:8.2e5,samples:8});S.shift.view='tune';}''' + SHIFT
# a run as the game's own engine draws it, from a fixed list of random numbers, then an aisle chosen
run = lambda turns, n, seed: RESTORED + '''{const k=%d,n=%d;let z=%d;const r=GAME.E.sampleRun(GAME.E.archiveQuery(S.arch.in),40,k,n,()=>(z=z*16807%%2147483647)/2147483647),fee=GAME.E.runCost(40,k,n).total;
  S.arch.sized=true;S.shift.view='tune';Object.assign(S.arch,{reg:40,turns:k,samples:n});S.shift.run={id:1,reg:40,turns:k,n,fee,wrong:[],...r};S.shift.trials=[{id:1,kind:'run',reg:40,turns:k,n,fee,none:r.none,miss:[]}];}''' % (turns, n, seed) + SHIFT
BACK = 'document.querySelector(\'[data-act="tuneBack"]\').click()'
CHOOSE = 'document.querySelector(\'#job-list [data-bin="12"]\').click()'      # the record's aisle, with the labels behind its bar
WHOLE = '#job-list{max-height:none!important}'      # the list of aisles without its scroll bar
FOUND = RESTORED + 'S.arch.sized=S.shift.farewell=true;S.shift.view="record";S.slip={ok:true,kind:"found",via:"grover",address:GAME.E.ADDRESS,words:GAME.E.trueWords(),reg:40,turns:820000,samples:8};'
# certificates as the estimator itself reads them, at the fewest qubits that prove each dial
SHELF = '''GAME.M.forEach((f,i)=>{const t=DATA.encoding.samples[f.id].qubits,e=GAME.E.floorEnergy(i),r=GAME.E.readings(i,f.mask,"warm",t).reduce((a,b)=>Math.abs(b.E-e)<Math.abs(a.E-e)?b:a);
  S.certs[i]={E:r.E,dp:GAME.E.dpFor(1024/2**t),svc:"quantum",qubits:t,fw:f.id,mask:f.mask.slice()};S.dials[i]=String(f.digit);if(!GAME.E.certSound(i,S.certs[i]))throw Error("certificate "+f.id+" does not prove its dial")});S.gate=true;'''
# his seven words crossed out, and the ten looks that halve the roll
CROSSED = '''S.seal.box=true;{const B=DATA.seal.board.map(r=>[...r]),n=B.length,key=GAME.E.trueKey(),hit=new Set();for(const w of DATA.seal.words){const L=[...w].map(s=>key[s]);
  for(let r=0;r<n;r++)for(let c=0;c<n;c++)for(const[y,x]of[[0,1],[0,-1],[1,0],[-1,0],[1,1],[-1,-1],[1,-1],[-1,1]])if(L.every((l,k)=>(B[r+y*k]||[])[c+x*k]===l))L.forEach((_,k)=>hit.add((r+y*k)*n+c+x*k));}S.seal.strike=[...hit];}
  S.seal.looks=[500,250,375,312,281,296,288,292,290,289];S.seal.last=289;'''
LIT = FOUND + 'S.notebook=GAME.E.trueKey();S.lit=GAME.E.lintelLit(S.notebook);S.pin=DATA.codes[1];GAME.go("door");'
SCREENS = {
    **{f'survey-{k.lower()}': dict(clue='surveys', mm=79.3, window=540, state=LAB + f'S.tray={i};', area=['.film'], marks={n: '.verse-line' for n in m}, look='.coupling path:first-child{stroke:%s;stroke-width:21;stroke-linecap:round}' % YELLOW)
       for i, (k, m) in enumerate({'A': [1], 'B': [2], 'C': [3, 4], 'D': [5]}.items())},
    'lamps': dict(mm=80, window=1440, state=LAB + 'S.tray=0;S.svc[0]="quantum";S.lamps=[...GAME.E.gateCode()].map(Number);', area=['.gate'], wide=462, pad=14),
    'night-log': dict(clue='nightlog', mm=80, window=1440, state=LAB, area=['.nightlog'], marks={n: '.nightlog' for n in (1, 2, 3, 4)}),
    'plate': dict(clue='plate', mm=74.2, window=1440, state=LAB, area=['.lockplate'], marks={5: '.lockplate .plate', 6: '.lockplate .plate'}),
    'shelf': dict(mm=75, window=1440, state=LAB + SHELF, area=['.lockplate .shelf'], pad=8),
    'dials': dict(mm=75, window=1440, state=LAB + SHELF, area=['.lockplate .dials', '#lock-status'], pad=8),
    'terminal': dict(clue='terminal', mm=84.6, window=520, state=HALL + 'GAME.go("chamber");', area=['.screen-line', '.arch-help', '#word-a'], pad=14, marks={6: '.arch-help'}),
    'words': dict(mm=118, window=1440, state=OPEN + 'GAME.go("chamber");', area=['.words-kept'], wide=752),
    'keeper-page': dict(clue='keeper', mm=134, window=1440, state=AWAKE + 'S.seal.box=true;GAME.go("chamber");', area=['.keeper-note'], marks={n: '.keeper-note' for n in (1, 2, 3, 4, 5)}),
    'square': dict(mm=54, window=1440, state=AWAKE + CROSSED + 'GAME.go("chamber");', area=['.seal-tile', '.seal-tile:last-child'], pad=3, look='.seal-tile:not(.struck){background:%s!important}' % YELLOW),
    'roll': dict(mm=80, window=1440, state=AWAKE + CROSSED + 'GAME.go("chamber");', area=['.roll-list li', '.roll-list li:nth-child(6)'], pad=5, look='.roll-list li:nth-child(n+7){visibility:hidden}', wash='.roll-list .last'),
    'recordings': dict(clue='recordings', live=True, mm=161, window=1180, state=OPEN + SHIFT, area=['.shift-stage', '.wcards'], look='.hall-stage.shift-stage{height:300px}', marks={1: '.wcard[data-who="arun"] .mk-edge', 2: '.wcard[data-who="mira"] .mk-edge'}),
    'note': dict(clue='notebook', mm=104, window=800, state=RESTORE + SHIFT, area=['.conservator-wrap'], marks={3: '.conservator'}),
    'sweep': dict(clue='sweep', mm=50, window=800, state=RESTORE + SHIFT, area=['.cl-scan[data-who="sol"]'], pad=14, marks={4: '.cl-scan[data-who="sol"] .mk-join'}),
    'walls': dict(clue='copies', mm=70, window=800, state=RESTORE + SHIFT, area=['.wall-rows li:nth-child(2)'], pad=14, wide=330, look='.wall-rows li:first-child{visibility:hidden}', signs={5: [('.wall-rows li:nth-child(2)', 1, 1, 'left'), ('.wall-rows li:nth-child(2)', 4, 4, 'right')]}),
    'copies': dict(clue='copies', mm=80, window=800, state=RESTORE + SHIFT, area=['.told[data-part="c"]', '.told[data-part="d"]'], pad=10, signs={5: [('.told[data-part="c"]', 1, 2, 'left')]}),
    'restored': dict(mm=158, window=800, state=ACCOUNT + SHIFT, area=['.told-panel']),
    'manual': dict(clue='manual', mm=118, window=800, state=TUNED, area=['.manual'], marks={n: '.manual' for n in (6, 7, 8, 9, 10)}),
    'coil': dict(clue='stabiliser', mm=118, window=980, state=TUNED, area=['.t-stab'], pad=12, marks={11: '.t-stab'}),
    'desk': dict(mm=90, window=980, state=TUNED, area=['.tune-desk']),
    'needle': dict(live=True, mm=64, window=980, state=TUNED, area=['.tune-view .shift-stage', '.dial-side'], pad=(0, 6)),
    'bars-near': dict(mm=74, window=760, state=run(820000, 8, 11448811), do=[BACK, CHOOSE], area=['.job-head', '#job-shelves'], pad=14, look=WHOLE),
    'bars-far': dict(mm=74, window=760, state=run(100000, 64, 11448860), do=[BACK, CHOOSE], area=['.job-head', '#job-shelves'], pad=14, look=WHOLE),
    'record': dict(clue='record', mm=80, window=560, state=FOUND + SHIFT, area=['.maker-page'], marks={1: '.rc-rows'}),
    'lintel': dict(clue='lintel', mm=74.2, window=430, state=FOUND + 'GAME.go("door");', area=['.lintel']),
    'plaque': dict(clue='lintel', mm=74.2, window=430, state=FOUND + 'GAME.go("door");', area=['.keypad', '.keys .key'], pad=(0, 5), marks={2: '.plaque', 3: '.plaque'}),
    'lintel-lit': dict(mm=74, window=430, state=LIT, area=['.lintel']),
    'keypad': dict(mm=50, window=430, state=LIT, area=['.keypad .pin', '.keypad .keys'], pad=10)}
# In the 3D hall. crop: left, top, right and bottom, as shares of the piece's face.
PIECES = {
    'hall': dict(mm=166),
    'door-first': dict(mm=166, focus='door', state='S.arch.woke=S.hall.survey=true;S.arch.in=GAME.E.archiveTruth();'),
    'notebook-1': dict(clue='terminal', mm=74, piece='notebook', crop=(0, 0, 1, .86), marks=(5,)),
    'wall-a': dict(clue='walla', mm=77.1, piece='wallA', crop=(.085, .06, .915, .68), marks=(1, 2)),
    'wall-b': dict(clue='wallb', mm=77.1, piece='wallB', crop=(.085, .06, .915, .68), marks=(3, 4))}

# ---------------------------------------------------------------- the marks
STYLE = '''*{transition:none!important;animation:none!important} html{scroll-behavior:auto!important} .scan svg{min-width:0!important} :focus-visible{outline:none!important}
::highlight(book){background-color:%s;color:#1B232B}
book-keep{white-space:nowrap} book-word{background:%s;color:#1B232B;padding-right:.08em;text-shadow:none} book-chip{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;min-width:var(--s);padding:0 calc(var(--s) * .12);height:var(--s);margin:calc(var(--s) * -1) 0 calc(var(--s) * -1) .05em;vertical-align:middle;border-radius:calc(var(--s) * .14);
  background:#22313F;color:#fff;box-shadow:0 0 0 calc(var(--s) * .06) %s;font:700 calc(var(--s) * .74)/1 Commissioner,sans-serif;letter-spacing:0;text-shadow:none}
svg.wash{position:absolute;inset:0;width:100%%;height:100%%;z-index:8;mix-blend-mode:multiply} svg.lift{mix-blend-mode:color-dodge}
book-chip.at{position:absolute;margin:0;z-index:9;transform:translate(-50%%,-50%%)}''' % (YELLOW, YELLOW, YELLOW)
HELP = r'''window.BOOK={seen:[],
  need(ok,what){if(!ok)throw Error(what)},
  find(where,words){const el=document.querySelector(where);this.need(el,where+' is not on the screen');const w=document.createTreeWalker(el,NodeFilter.SHOW_TEXT),at=[];let all='';while(w.nextNode())for(let i=0;i<w.currentNode.data.length;i++){at.push([w.currentNode,i]);all+=w.currentNode.data[i];}
    const a=all.indexOf(words);this.need(a>=0&&all.indexOf(words,a+1)<0,`"${words}" is ${a<0?'not':'more than once'} on the screen, in ${where}`);const r=new Range(),z=at[a+words.length-1];r.setStart(...at[a]);r.setEnd(z[0],z[1]+1);return r},
  chip(n,size){const c=document.createElement('book-chip');c.textContent=n;c.style.setProperty('--s',size+'px');return c},
  paint(r){this.seen.push(r);CSS.highlights.set('book',new Highlight(...this.seen))},
  // the last word gets a background of its own, so that a slanting last letter is not cut off, and stays on one line with its number
  mark(where,words,n,size){const r=this.find(where,words),e=r.cloneRange(),t=r.endContainer,k=document.createElement('book-keep'),w=document.createElement('book-word');e.setStart(t,Math.max(t===r.startContainer?r.startOffset+1:0,t.data.lastIndexOf(' ',r.endOffset-1)+1));e.surroundContents(w);
    w.replaceWith(k);k.append(w,this.chip(n,size));r.setEndBefore(k);this.paint(r)},
  wash(where){const el=document.querySelector(where);this.need(el,where+' is not on the screen');for(const e of el.children){const r=new Range();r.selectNodeContents(e);this.paint(r)}},
  // signs drawn on the page: dark on yellow, with one number for neighbours, on the side where no other sign stands
  sign(row,from,to,side,n,size){const all=[...document.querySelectorAll(row+' .sign')].slice(from-1,to);this.need(all.length===to-from+1,`row ${row} has no sign ${to}`);
    for(const e of all)e.style.cssText+=';color:#1B232B;background:YELLOW;box-shadow:0 0 0 4px YELLOW';
    const a=all[0].getBoundingClientRect(),z=all.at(-1).getBoundingClientRect(),c=this.chip(n,size);c.className='at';c.style.left=(side==='left'?a.left-6:z.right+6)+scrollX+'px';c.style.top=a.top+scrollY-2+'px';document.body.append(c)},
  area(list,pad,wide,below=pad){const b=list.map(s=>{const e=document.querySelector(s);this.need(e,s+' is not on the screen');return e.getBoundingClientRect()}),x=b[0].left-pad,y=b[0].top-pad;return{x,y,width:wide?wide+2*pad:Math.max(...b.map(r=>r.right))-x+pad,height:b.at(-1).bottom-y+below}},
  // the hall: from a place on a piece's face, as shares across and down, to a place on the stage
  place(key){const s=MG3D.debug.scene(),p=s.pieces[key],m=p.mesh,st=document.querySelector('.hall-stage').getBoundingClientRect();m.updateWorldMatrix(true,false);
    return(u,v)=>{const q=p.centre.clone().set((u-.5)*p.w,(.5-v)*p.h,0);m.localToWorld(q).project(s.camera);return[(q.x+1)/2*st.width,(1-q.y)/2*st.height]}},
  // carved words: every letter was noted as the game drew it, first its lit edge and then the cut itself
  carved(key,words){
    const paper=(MG3D.debug.scene().papers||{})[key];if(paper)return this.written(paper.mat.map.image,key,words);
    const c=MG3D.debug.scene().panels[key].mat.map.image,runs=[];for(const q of __ink.get(c)){const l=runs.at(-1);if(!l||Math.abs(l.y-q.y)>1||q.x<l.x){runs.push({y:q.y,x:q.x,q:[q]})}else{l.x=q.x;l.q.push(q)}}
    const say=r=>r.q.map(q=>q.t).join(''),cut=runs.filter((r,i)=>i%2);this.need(cut.every((r,i)=>say(r)===say(runs[2*i])),'the wall is no longer drawn letter by letter, edge first');
    const at=cut.flatMap((r,i)=>r.q.filter(q=>q.t.trim()).map(q=>({...q,i}))),all=at.map(q=>q.t).join(''),w=words.toUpperCase().replace(/\s/g,''),a=all.indexOf(w);this.need(a>=0&&all.indexOf(w,a+1)<0,`"${words}" is not on ${key} exactly once`);
    const out=[];for(const q of at.slice(a,a+w.length)){const l=out.at(-1),f=parseFloat(q.f.match(/([\d.]+)px/)[1]);if(l&&l.i===q.i)l.r=q.x+q.w;else out.push({i:q.i,l:q.x,r:q.x+q.w,t:q.y-.92*f,b:q.y+.3*f});}
    const z=at[a+w.length];return{more:!!z&&z.i===out.at(-1).i,boxes:out.map(o=>[(o.l-12)/c.width,o.t/c.height,(o.r+12)/c.width,o.b/c.height])}},
  // words written on a page: the game draws whole lines there, so the place in the line is measured in its own hand
  written(c,key,words){const hit=__ink.get(c).filter(q=>q.t.includes(words));this.need(hit.length===1,`"${words}" is not on one line of ${key} exactly once`);const q=hit[0],k=document.createElement('canvas').getContext('2d');k.font=q.f;
    const l=q.x+k.measureText(q.t.slice(0,q.t.indexOf(words))).width,r=l+k.measureText(words).width,f=parseFloat(q.f.match(/([\d.]+)px/)[1]);return{more:!q.t.endsWith(words),boxes:[[(l-10)/c.width,(q.y-.78*f)/c.height,(r+10)/c.width,(q.y+.3*f)/c.height]]}},
  draw(key,boxes,n,size){const st=document.querySelector('.hall-stage'),to=this.place(key),S='http://www.w3.org/2000/svg';
    for(const[c,f]of[['wash lift','#3A3A3A'],['wash',YELLOW]]){const o=document.createElementNS(S,'svg');o.setAttribute('class',c);st.append(o);boxes.forEach(b=>{const p=document.createElementNS(S,'polygon');p.setAttribute('points',[[b[0],b[1]],[b[2],b[1]],[b[2],b[3]],[b[0],b[3]]].map(q=>to(...q).join()).join(' '));p.setAttribute('fill',f);o.append(p)})}
    return(u,v)=>{const c=this.chip(n,size),q=to(u,v);c.className='at';c.style.left=q[0]+'px';c.style.top=q[1]+'px';st.append(c)}}};'''.replace(',YELLOW]', f",'{YELLOW}']").replace('YELLOW', YELLOW)
# Notes every letter the game draws on a canvas, so that carved words can be found again.
INK = '''(()=>{const P=CanvasRenderingContext2D.prototype,f=P.fillText;window.__ink=new Map();P.fillText=function(t,x,y,...a){if(!__ink.has(this.canvas))__ink.set(this.canvas,[]);__ink.get(this.canvas).push({t,x,y,w:this.measureText(t).width,f:this.font});return f.call(this,t,x,y,...a)}})()'''


def book():
    """{clue: {number: words}} from the book. A mark with no words of its own, \\mk{4}, has None."""
    out = {}
    for name, body in re.findall(r'\\begin\{clue\}\[(\w+)\](.*?)\\end\{clue\}', BOOK.read_text(), re.S):
        out[name] = {int(n): None for n in re.findall(r'\\mk\{(\d+)\}', body)}
        out[name].update({int(n): t.replace(r'\textbackslash ', '\\') for n, t in re.findall(r'\\key\{(\d+)\}\{([^{}]*)\}', body)})
    return out


def browser(p):
    return p.chromium.launch(executable_path=os.environ.get('CHROME') or None, args=['--allow-file-access-from-files', '--ignore-gpu-blocklist'] + (['--use-angle=metal'] if sys.platform == 'darwin' else []))


def start(b, where, window, height, sharp, ink=False):
    g = b.new_page(viewport={'width': window, 'height': height}, device_scale_factor=sharp)
    if ink: g.add_init_script(INK)
    g.goto(GAME + where); g.evaluate('localStorage.clear()'); g.reload(); g.evaluate('document.fonts.ready'); g.wait_for_timeout(250)
    g.add_style_tag(content=STYLE); g.evaluate(HELP); return g


def save(name, g, clip, mm):
    """Photograph, bring to the printed size, and note that size in the file: LaTeX prints it as it is."""
    im = Image.open(io.BytesIO(g.screenshot(clip=clip))).convert('RGB'); dpi = min(DPI, int(im.width / mm * 25.4)); w = round(mm / 25.4 * dpi)
    im.resize((w, round(im.height * w / im.width)), Image.LANCZOS).save(OUT / f'{name}.jpg', quality=90, subsampling=0, optimize=True, dpi=(dpi, dpi))
    return f'{name}: {mm:g} x {im.height / im.width * mm:.0f} mm, {dpi} dpi'


def screens(names):
    """The pages of the game. Returns what was made and which marks it shows."""
    said, shown, words = [], [], book()
    with sync_playwright() as p:
        b = browser(p)
        for name in names:
            s = SCREENS[name]; live = s.get('live'); g = start(b, '?still3d' if live else '?no3d', s['window'], 1500, SHARP); pad = s.get('pad', 0); pad, below = pad if isinstance(pad, tuple) else (pad, pad); box = [s['area'], pad, s.get('wide'), below]
            g.evaluate('()=>{const S=GAME.S;S.started=S.frozen=true;S.remaining=2400;%s GAME.render()}' % s['state']); g.add_style_tag(content=s.get('look', 'a{}')); g.evaluate('document.fonts.ready'); g.wait_for_timeout(120)
            if live: g.wait_for_function('window.MG3D&&MG3D.debug.scene()&&MG3D.debug.scene().ready&&MG3D.debug.scene().shift.built'); g.evaluate('MG3D.debug.renderAt(4,1/30,120)'); g.wait_for_timeout(250)
            for js in s.get('do', ()): g.evaluate(js); g.wait_for_timeout(450)
            size = CHIP * g.evaluate('a=>BOOK.area(...a).width', box) / s['mm']
            for n, where in s.get('marks', {}).items():
                text = words[s['clue']][n]; where, on = where if isinstance(where, tuple) else (where, text)
                if on not in text: raise SystemExit(f'{name}: the book marks "{text}", the picture "{on}"')
                g.evaluate('a=>BOOK.mark(...a)', [where, on, n, size]); shown.append((s['clue'], n))
            for n, which in s.get('signs', {}).items():
                for some in which: g.evaluate('a=>BOOK.sign(...a)', [*some, n, size])
                shown.append((s['clue'], n))
            if 'wash' in s: g.evaluate('w=>BOOK.wash(w)', s['wash'])
            g.evaluate('a=>window.scrollTo(0,BOOK.area(...a).y+scrollY-220)', box); g.wait_for_timeout(80)
            said.append(save(name, g, g.evaluate('a=>BOOK.area(...a)', box), s['mm'])); g.close()
    return said, shown


def pieces(names):
    """The hall in 3D, and close looks at what is in it."""
    said, shown, words = [], [], book()
    with sync_playwright() as p:
        b = browser(p)
        for name in names:
            s = PIECES[name]; key = s.get('piece'); g = start(b, '?still3d', 2480 if key else 1180, 1300, 1 if key else 2, True)
            if key: g.add_style_tag(content='.hall-stage{width:2400px!important;height:1000px!important;max-width:none!important} .hall-stage::after,.scan-layer{display:none!important}')
            g.evaluate('()=>{const S=GAME.S;S.started=S.frozen=S.gate=S.hall.seen=true;S.remaining=2400;%s GAME.go("chamber")}' % s.get('state', ''))
            g.wait_for_function('window.MG3D&&MG3D.active==="hall"&&MG3D.debug.scene()&&MG3D.debug.scene().ready'); g.evaluate('window.scrollTo(0,0)'); g.evaluate('MG3D.debug.renderAt(3,1/30,90)'); g.wait_for_timeout(200)
            if key or 'focus' in s: g.evaluate(f'document.querySelector(\'[data-key="scan-{key or s["focus"]}"]\').click()'); g.wait_for_timeout(100); g.evaluate('MG3D.debug.renderAt(6,1/30,120)'); g.wait_for_timeout(250)
            g.evaluate("document.querySelector('.hall-stage').scrollIntoView()"); g.evaluate('window.scrollBy(0,-80)')
            clip = st = g.evaluate("(r=>({x:r.x,y:r.y,width:r.width,height:r.height}))(document.querySelector('.hall-stage').getBoundingClientRect())")
            if key:
                c = s['crop']; q = g.evaluate('([k,c])=>{const t=BOOK.place(k);return[t(c[0],c[1]),t(c[2],c[1]),t(c[2],c[3]),t(c[0],c[3])]}', [key, c]); xs, ys = [x for x, _ in q], [y for _, y in q]
                x0, y0, x1, y1 = max(0, min(xs)), max(0, min(ys)), min(st['width'], max(xs)), min(st['height'], max(ys)); clip = dict(x=st['x'] + x0, y=st['y'] + y0, width=x1 - x0, height=y1 - y0)
                size = CHIP * (x1 - x0) / s['mm']; one = [size / (x1 - x0) * (c[2] - c[0]), size / (y1 - y0) * (c[3] - c[1])]
                for n in s.get('marks', ()): g.evaluate('([k,t,n,z,x,y])=>{const{more,boxes}=BOOK.carved(k,t),l=boxes.at(-1),c=BOOK.draw(k,boxes,n,z);more?c(l[2]-x*.7,k==="notebook"?l[3]+y*.45:l[1]-y*.62):c(l[2]+x*.72,(l[1]+l[3])/2)}', [key, words[s['clue']][n], n, size, *one]); shown.append((s['clue'], n))
            said.append(save(name, g, clip, s['mm'])); g.close()
    return said, shown


if __name__ == '__main__':
    OUT.mkdir(exist_ok=True); names = sys.argv[1:] or [*SCREENS, *PIECES]; flat, deep = [n for n in names if n in SCREENS], [n for n in names if n in PIECES]
    if len(flat) + len(deep) < len(names): sys.exit('No such picture. The names are: ' + ', '.join([*SCREENS, *PIECES]))
    with ProcessPoolExecutor(6) as pool: done = [f.result() for f in [pool.submit(screens, flat[k::4]) for k in range(4) if flat[k::4]] + [pool.submit(pieces, deep[k::2]) for k in range(2) if deep[k::2]]]
    print('\n'.join(sorted(line for said, _ in done for line in said)))
    if not sys.argv[1:]:
        want, have = {(c, n) for c, m in book().items() for n in m}, {m for _, shown in done for m in shown}
        if want != have: sys.exit(f'Marks without a picture: {sorted(want - have)}; pictures without a mark: {sorted(have - want)}')
        print(f'{len(names)} pictures. All {len(want)} marks in the book are on them, word for word.')
