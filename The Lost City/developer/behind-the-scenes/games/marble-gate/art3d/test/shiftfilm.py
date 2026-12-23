# Stills of the last shift and the inner door for browsers without live 3D. They are taken from the inspector build itself,
# so they show what the game shows. shift-pins.json says where the dial stands in its picture, for the needle the page draws.
#   python3 shiftfilm.py <outdir> [names]      then copy the pictures and shift-pins.json into assets/media/ and run build.py
#   python3 shiftfilm.py <outdir> hall3d crew3d door3d      the banners of three story pages: copy them into shared/latex/img/
import base64, json, os, pathlib, sys
from playwright.sync_api import sync_playwright
GAME = (pathlib.Path(__file__).resolve().parents[5] / 'html' / 'marble-gate-inspector.html').as_uri()
out = pathlib.Path(sys.argv[1]); out.mkdir(parents=True, exist_ok=True)
# name: the step to jump to, the stage's size, seconds of 3D time, and what to change first. Each is framed in the shape the
# page gives it at 1440 by 900; a flatter stage crops the top and bottom, and the dial, framed wide, is cropped at the sides.
SHOTS = {
    'needs': ('opening', 1360, 746, 1.7, ''), 'copies': ('opening', 1360, 746, 8, ''), 'cables': ('opening', 1360, 746, 10.1, ''), 'woken': ('opening', 1360, 746, 12.7, ''), 'compare': ('compare', 1360, 500, 4, ''),
    'restore': ('restore', 1360, 480, 4, 'GAME.S.shift.flip={c:false,d:false};GAME.render()'), 'turned': ('restore', 1360, 480, 4, 'GAME.S.shift.flip={c:true,d:true};GAME.render()'),
    'accepted': ('account', 1360, 480, 4, 'GAME.LS.ACT.submit();GAME.LS.ACT.shiftSkip()'),
    'scan': ('scan', 1360, 500, 5, ''), 'tune': ('tune', 690, 306, 5, 'MG3D.debug.scene().shift.hand.visible=false'),
    'record': ('record', 960, 560, 4, ''), 'gone': ('record', 960, 560, 6, 'GAME.S.shift.farewell=true;GAME.render()'), 'door': ('door', 1360, 560, 1.2, ''),
}
# for print: twice the size, and without the cards, so that the camera frames the figures alone
PAPER = {'hall3d': ('hall', 1360, 560, 3, ''), 'crew3d': ('compare', 1360, 500, 4, ''), 'door3d': ('door', 1360, 500, 1.2, 'GAME.S.notebook={...GAME.E.trueKey()};GAME.S.lit=false;GAME.render()')}
with sync_playwright() as p:
    chrome = os.environ.get('CHROME')
    b = p.chromium.launch(executable_path=chrome, args=['--use-angle=metal']) if chrome else p.chromium.launch(args=['--no-sandbox', '--use-angle=vulkan', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    pins = {}
    for name, (step, w, h, t, first) in {**SHOTS, **PAPER}.items():
        if name not in (sys.argv[2:] or SHOTS): continue
        paper = name in PAPER; path = out / (f'{name}.jpg' if paper else f'shift-{name}.jpg')
        pg = b.new_page(viewport={'width': 1900, 'height': 1000}, device_scale_factor=2 if paper else 1.5 if h < 380 else 1); pg.set_default_timeout(20000)
        pg.goto(GAME + '?still3d'); pg.wait_for_function('typeof DIRECTOR !== "undefined"')
        if step == 'door': pg.evaluate('()=>{ GAME.S.gate = GAME.S.started = true; GAME.go("door"); }')
        elif step == 'hall': pg.evaluate('()=>{ GAME.S.gate = GAME.S.started = GAME.S.hall.seen = true; GAME.go("chamber"); }')
        else: pg.locator(f'[data-d="shift"][data-v="{step}"]').first.evaluate('e => e.click()')
        # the stage alone, at the picture's size, with its cards and the banner's text in place, since the camera makes room for them
        pg.add_style_tag(content=f'.hall-stage, .door-head {{ position: fixed !important; left: 0; top: 0; width: {w}px !important; height: {h}px !important; min-height: 0 !important; max-height: none !important; border: 0 !important; z-index: 9999; }}' + ('[data-mg3d-foot], [data-mg3d-cover], .stage-note, .scan-tab, .scan-note { display: none !important; }' if paper else ''))
        pg.wait_for_function('MG3D.debug.scene() && MG3D.debug.scene().ready !== false' + ('' if step == 'hall' else ' && MG3D.debug.scene().shift.built'))
        try: pg.wait_for_function(f'MG3D.debug.info().w === {w} && MG3D.debug.info().h === {h}', timeout=5000)
        except Exception: sys.exit(f"{name}: the canvas is {pg.evaluate('JSON.stringify(MG3D.debug.info())')}, not {w} by {h}")
        if first: pg.evaluate('()=>{' + first + '}')
        pg.evaluate('MG3D.debug.grain(0.012)')
        uri = pg.evaluate(f'MG3D.debug.capture({t}, 1/30, {round(t * 30)}, "image/jpeg", 0.86)')
        path.write_bytes(base64.b64decode(uri.split(',', 1)[1]))
        if name == 'tune':
            pins = pg.evaluate('''()=>{ const s = MG3D.debug.scene(), h = s.shift.hand, at = o => { const v = h.position.clone().add(o ? new h.position.constructor(o, 0, 0) : new h.position.constructor(0, 0, 0)); h.parent.localToWorld(v); v.project(s.camera); return [v.x * 0.5 + 0.5, -v.y * 0.5 + 0.5]; };
              const c = at(0), e = at(0.5); return {dial: {x: +c[0].toFixed(4), y: +c[1].toFixed(4), r: +((e[0] - c[0]) / 0.5 * 0.56).toFixed(4)}}; }''')
        print(name, pg.evaluate('[document.querySelector(".mg3d-canvas").width, document.querySelector(".mg3d-canvas").height]'), path.stat().st_size, flush=True); pg.close()
    if pins: pins['frame'] = SHOTS['tune'][1:3]; (out / 'shift-pins.json').write_text(json.dumps(pins)); print(pins)
    b.close()
