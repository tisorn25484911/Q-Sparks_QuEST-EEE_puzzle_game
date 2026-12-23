"""Writes test/harness.html: the 3D scenes on their own, for filming and stills.
   python3 make_harness.py   (then node ../build-art.mjs test/art3d.js to put the bundle beside it)
   Set MG_KIT to the folder that holds assets/ and src/ if it is not the folder above art3d/."""
import base64, json, os, pathlib, subprocess
HERE = pathlib.Path(__file__).resolve().parent
KIT = pathlib.Path(os.environ.get('MG_KIT') or HERE.parent.parent)
uri = lambda p, m: f'data:{m};base64,' + base64.b64encode((KIT / 'assets' / p).read_bytes()).decode()
data = json.loads((KIT / 'src' / 'fixture-data.json').read_text())
# the hall's words come from the game's own content.js, as the game passes them
hall = json.loads(subprocess.run(['node', '-e', (KIT / 'src' / 'content.js').read_text() + """
const C = CONTENT.chamber, A = C.archive, mirror = 'C', rows = """ + json.dumps(data['archive']['rows']) + """;
console.log(JSON.stringify({walls: C.walls.slice(0, 2).map(w => ({verse: w.verse})), notebook: C.notebook,
  screen: Object.assign({title: A.title, prompt: A.prompt, walls: [A.walls.a, A.walls.b], pass: A.pass.name, grover: A.grover.name, rows: CONTENT.shift.restore.names, signs: rows.map((r, k) => 'ABCD'[k] === mirror ? [...r].reverse().join('') : r)}, A.screen), mirror}));"""], capture_output=True, text=True, check=True).stdout)
# the game's fonts, so the painted walls and papers use the same letters as the page
F = KIT / 'fonts'
face = lambda fam, f, w, st: f'@font-face{{font-family:"{fam}";src:url(data:font/woff2;base64,{base64.b64encode((F / f).read_bytes()).decode()}) format("woff2");font-weight:{w};font-style:{st}}}'
fonts = ''
if F.exists():
    faces = [('Commissioner', 'commissioner-latin-full-normal.woff2', '100 900', 'normal'), ('Caveat', 'caveat-latin-400-normal.woff2', 400, 'normal'), ('Caveat', 'caveat-latin-600-normal.woff2', 600, 'normal')]
    for name, w, st in [('400-normal', 400, 'normal'), ('400-italic', 400, 'italic'), ('700-normal', 700, 'normal')]:
        faces.append(('Cardo', f'cardo-latin-{name}.woff2', w, st))
    fonts = ''.join(face(*f) for f in faces if (F / f[1]).exists())
earth = {}
E = KIT / 'assets' / 'earth'
if E.exists():
    for key in ['day', 'clouds', 'night', 'land', 'moon']:
        if (E / f'{key}.jpg').exists():
            earth[key] = uri(f'earth/{key}.jpg', 'image/jpeg')
    if (E / 'crop.json').exists():
        earth['crop'] = json.loads((E / 'crop.json').read_text())
html = f'''<!doctype html><html><head><meta charset="utf-8"><style>{fonts}
:root{{--img-marble:url("{uri('marble.jpg', 'image/jpeg')}");--img-meander:url("{uri('meander.jpg', 'image/jpeg')}")}}
body{{margin:0;background:#22313F}} #h{{width:1360px;height:360px;position:relative;margin:20px 40px;overflow:hidden;border-radius:4px}}
canvas.mg3d-canvas{{position:absolute;inset:0;width:100%;height:100%;display:block}}
</style></head><body><div id="h"></div>
<script>window.DATA = {json.dumps({'molecules': data['molecules'], 'archive': data['archive']})}; window.ART_EARTH = {json.dumps(earth)}; window.HALL = {json.dumps(hall)};</script>
<script src="art3d.js"></script>
<script>
const q = new URLSearchParams(location.search), kind = q.get('k') || 'lab', host = document.getElementById('h');
if (q.get('w')) host.style.width = q.get('w') + 'px'; if (q.get('h')) host.style.height = q.get('h') + 'px'; else if (kind === 'finale') host.style.height = '500px'; else if (kind === 'hall') {{ host.style.width = '1280px'; host.style.height = '600px'; }} else if (kind === 'orbit') {{ host.style.width = '1120px'; host.style.height = '1080px'; }}
window.__ok = MG3D.attach(kind, host, {{data: DATA, media: ART_EARTH, hall: HALL, intro: q.has('intro'), focus: q.get('focus') || null, door: q.has('door'), filed: [false, true, false, false], sel: +(q.get('sel') || 1), gate: q.has('gate'), screen: q.get('screen') || 'asleep'}});
if (q.get('shift')) MG3D.debug.frameShift(+q.get('shift'));
if (q.has('nomoon') && MG3D.debug.scene().moon) MG3D.debug.scene().moon.visible = false;
</script></body></html>'''
(HERE / 'harness.html').write_text(html)
print('wrote', HERE / 'harness.html', 'with', len(earth), 'earth entries')
