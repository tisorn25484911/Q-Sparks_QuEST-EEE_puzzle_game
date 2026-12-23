#!/usr/bin/env python3
"""Assemble the two standalone builds of The Marble Gate, edition 3.1.

    python3 build.py

Writes marble-gate.html (players) and marble-gate-inspector.html (facilitators) into developer/html/.
Needs only the Python standard library. src/art3d.js is the prebuilt 3D art bundle; to change the
3D scenes, edit art3d/src and run `node build-art.mjs` in art3d/ first (needs Node and npm install). Fonts, images and data are embedded, so the
outputs run offline from a local file.
"""
import base64, json, pathlib

ROOT = pathlib.Path(__file__).resolve().parent
SRC, FONTS, ASSETS, DIST = ROOT / 'src', ROOT / 'fonts', ROOT / 'assets', ROOT.parents[2] / 'html'
BRIDGE = ROOT.parents[1] / 'shared' / 'bridge' / 'quest-bridge.js'   # shared by every game in the event
LATIN = 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD'
GREEK = 'U+0370-0377,U+037A-037F,U+0384-038A,U+038C,U+038E-03A1,U+03A3-03FF'


def b64(path):
    return base64.b64encode(path.read_bytes()).decode('ascii')


def data_uri(path, mime):
    return f'data:{mime};base64,{b64(path)}'


def font_face(family, file, weight, style, rng):
    return (f'@font-face{{font-family:"{family}";src:url(data:font/woff2;base64,{b64(FONTS / file)}) format("woff2");'
            f'font-weight:{weight};font-style:{style};font-display:swap;unicode-range:{rng}}}')


def fonts():
    faces = [
        font_face('Commissioner', 'commissioner-latin-full-normal.woff2', '100 900', 'normal', LATIN),
        font_face('Commissioner', 'commissioner-greek-full-normal.woff2', '100 900', 'normal', GREEK),
    ]
    for weight, style, name in [(400, 'normal', '400-normal'), (400, 'italic', '400-italic'), (700, 'normal', '700-normal')]:
        faces.append(font_face('Cardo', f'cardo-latin-{name}.woff2', weight, style, LATIN))
        faces.append(font_face('Cardo', f'cardo-greek-{name}.woff2', weight, style, GREEK))
    # handwriting on the papers people left behind (the night log, the conservator's notebook)
    for weight in (400, 600):
        faces.append(font_face('Caveat', f'caveat-latin-{weight}-normal.woff2', weight, 'normal', LATIN))
    # red warnings, about a wrong entry or the landing window, in the Greek Font Society's Neohellenic
    faces.append(font_face('GFS Neohellenic', 'gfs-neohellenic-latin-700-normal.woff2', 700, 'normal', LATIN))
    faces.append(font_face('GFS Neohellenic', 'gfs-neohellenic-greek-700-normal.woff2', 700, 'normal', GREEK))
    return '\n'.join(faces)


def media():
    """Art for the 3D scenes: the Earth imagery for the dispatch, tray capsule icons, and films of the dispatch, the
    laboratory, the hall of signs and the ending for browsers without WebGL 2. Kept in assets/; see art3d/ for how they
    were made."""
    M = ASSETS / 'media'
    out = {'caps': {p.stem[4:]: data_uri(p, 'image/png') for p in sorted(M.glob('cap-*.png'))}}
    for key, name, mime in [('labVideo', 'lab-loop.mp4', 'video/mp4'), ('labPoster', 'lab-poster.jpg', 'image/jpeg'),
                            ('labOpenVideo', 'lab-open-loop.mp4', 'video/mp4'), ('labOpenPoster', 'lab-open-poster.jpg', 'image/jpeg'),
                            ('finaleVideo', 'ending.mp4', 'video/mp4'), ('finalePoster', 'ending-poster.jpg', 'image/jpeg'),
                            ('orbitVideo', 'orbit-loop.mp4', 'video/mp4'), ('orbitPoster', 'orbit-poster.jpg', 'image/jpeg')]:
        if (M / name).exists():
            out[key] = data_uri(M / name, mime)
    if (M / 'anchor.json').exists():
        out['anchor'] = json.loads((M / 'anchor.json').read_text())
    # the hall of signs: its filmed way in (first frame as the poster), the resting view, a close look at each piece,
    # and where each scanner tab is pinned on the resting view, as shares of the filmed frame
    for key, name, mime in [('hallVideo', 'hall-intro.mp4', 'video/mp4'), ('hallStart', 'hall-start.jpg', 'image/jpeg'), ('hallPoster', 'hall-poster.jpg', 'image/jpeg')]:
        if (M / name).exists():
            out[key] = data_uri(M / name, mime)
    shots = {p.stem[5:]: data_uri(p, 'image/jpeg') for p in sorted(M.glob('hall-*.jpg')) if p.stem[5:] not in ('poster', 'start')}
    if shots:
        out['hallShots'] = shots
    if (M / 'hall-pins.json').exists():
        pins = json.loads((M / 'hall-pins.json').read_text())
        out['hallFrame'], out['hallPins'] = pins['frame'], pins['pins']
    # the last shift and the inner door: a still of each view, and where the dial stands in its picture
    out['shiftShots'] = {p.stem[6:]: data_uri(p, 'image/jpeg') for p in sorted(M.glob('shift-*.jpg'))}
    if (M / 'shift-pins.json').exists():
        out['shiftPins'] = json.loads((M / 'shift-pins.json').read_text())
    # imagery for the dispatch's Earth, cropped to what the camera sees (Solar System Scope, CC BY 4.0)
    E = ASSETS / 'earth'
    if E.exists():
        out['earth'] = {k: data_uri(E / f'{k}.jpg', 'image/jpeg') for k in ['day', 'clouds', 'night', 'land', 'moon'] if (E / f'{k}.jpg').exists()}
        out['earth']['crop'] = json.loads((E / 'crop.json').read_text())
    return '<script>const ART_MEDIA = ' + json.dumps(out, separators=(',', ':')) + ';</script>'


def build(inspect):
    shell = (SRC / 'shell.html').read_text(encoding='utf-8')
    css = (SRC / 'style.css').read_text(encoding='utf-8')
    data = json.loads((SRC / 'fixture-data.json').read_text(encoding='utf-8'))
    data['encoding'] = json.loads((SRC / 'encoding.json').read_text(encoding='utf-8'))
    names = ['content.js', 'engine.js', 'charts.js', 'art3d.js', 'shift.js', 'game.js'] + (['director.js'] if inspect else [])
    files = [SRC / n for n in names]
    if not inspect:   # the player build reports its progress when the event hub embeds it
        files += [BRIDGE, SRC / 'bridge.js']
    scripts = media() + '\n' + '\n'.join(f'<script>\n{f.read_text(encoding="utf-8")}\n</script>' for f in files)
    marble = data_uri(ASSETS / 'marble.jpg', 'image/jpeg')
    logo = data_uri(ASSETS / 'quest-logo-clear.png', 'image/png')
    meander = data_uri(ASSETS / 'meander.jpg', 'image/jpeg')
    css = css.replace('__MARBLE__', marble).replace('__MEANDER__', meander)
    scripts = scripts.replace('__LOGO__', logo)
    out = (shell.replace('__TITLE__', 'The Marble Gate, director’s desk' if inspect else 'The Marble Gate')
           .replace('__FONTS__', fonts()).replace('__CSS__', css)
           .replace('__FLAGS__', json.dumps({'inspect': inspect}))
           .replace('__DATA__', json.dumps(data, ensure_ascii=False, separators=(',', ':')))
           .replace('__SCRIPTS__', scripts))
    name = 'marble-gate-inspector.html' if inspect else 'marble-gate.html'
    DIST.mkdir(exist_ok=True)
    (DIST / name).write_text(out, encoding='utf-8')
    return name, len(out.encode('utf-8'))


if __name__ == '__main__':
    for flag in (False, True):
        name, size = build(flag)
        print(f'{name}: {size / 1e6:.2f} MB')
