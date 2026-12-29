#!/usr/bin/env python3
"""Puts the two builds of The Cabinet of Light II together, edition 1.0.

    python3 build.py [folder]

Writes cabinet-of-light-ii.html (players) and cabinet-of-light-ii-inspector.html (organisers) into developer/html/, or into the folder
you name. Needs only the Python standard library. src/art3d.js is the built 3D picture. To change the picture, edit art3d/src and run `node build-art.mjs` in art3d/
first (needs Node and one `npm install`). Letters, models, surfaces and stills are written into the page, so both files run offline.
"""
import base64, json, pathlib, sys

ROOT = pathlib.Path(__file__).resolve().parent
SRC, FONTS, ASSETS = ROOT / 'src', ROOT / 'fonts', ROOT / 'assets'
OUT = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT.parents[2] / 'html'
BRIDGE = ROOT.parents[1] / 'shared' / 'bridge' / 'quest-bridge.js'   # the same file as in the other games
GAME = json.loads((ROOT / 'game.json').read_text())
FACES = [('Commissioner', 'commissioner-latin-full-normal', '100 900', 'normal'), ('Cardo', 'cardo-latin-400-normal', '400', 'normal'), ('Cardo', 'cardo-latin-400-italic', '400', 'italic'), ('Cardo', 'cardo-latin-700-normal', '700', 'normal'), ('Caveat', 'caveat-latin-600-normal', '500 700', 'normal')]


def b64(path):
    return base64.b64encode(path.read_bytes()).decode('ascii')


def fonts():
    return '\n'.join(f'@font-face{{font-family:"{n}";src:url(data:font/woff2;base64,{b64(FONTS / (f + ".woff2"))}) format("woff2");font-weight:{w};font-style:{s};font-display:block}}' for n, f, w, s in FACES)


def stills():
    """The pictures for a browser without WebGL 2, each with its size and the places of the tags in it."""
    folder, pins = ASSETS / 'stills', ASSETS / 'stills' / 'pins.json'
    if not pins.exists():
        return '{}'
    pages = json.loads(pins.read_text())
    return json.dumps({'pins': pages, 'shots': {n: 'data:image/jpeg;base64,' + b64(folder / f'{n}.jpg') for n in pages}}, separators=(',', ':'))


def script(name, text=None):
    body = (text if text is not None else (SRC / name).read_text()).replace('</script', '<\\/script')
    return f'<script>\n{body}\n</script>'


def build(inspect):
    shell = (SRC / 'shell.html').read_text()
    art = {'models': {p.stem: b64(p) for p in sorted((ASSETS / 'models').glob('*.glb'))}, 'textures': {p.stem: b64(p) for p in sorted((ASSETS / 'textures').glob('*.webp'))}}
    logo = 'data:image/svg+xml;base64,' + b64(ASSETS / 'logo.svg') if (ASSETS / 'logo.svg').exists() else 'data:image/png;base64,' + b64(ASSETS / 'logo.png')
    parts = [script('engine.js'), script('content.js'), script('charts.js'), script('frame.js'), script('stills', f'window.STILLS = {stills()};'), script('art3d.js'), script('game.js', (SRC / 'game.js').read_text().replace('__LOGO__', logo))]
    css = (SRC / 'style.css').read_text()
    if inspect:
        css += (SRC / 'director.css').read_text() if (SRC / 'director.css').exists() else ''
        if (SRC / 'director.js').exists():
            parts.append(script('director.js'))
    elif BRIDGE.exists():
        parts += [script('quest-bridge.js', BRIDGE.read_text()), script('bridge.js')]
    title = GAME['title'] + (', director’s desk' if inspect else '')
    for key, value in {'__TITLE__': title, '__FONTS__': fonts(), '__CSS__': css, '__FLAGS__': json.dumps({'inspect': inspect, 'edition': GAME['edition']}), '__ART__': json.dumps(art, separators=(',', ':')), '__SCRIPTS__': '\n'.join(parts)}.items():
        shell = shell.replace(key, value)
    return shell


if __name__ == '__main__':
    OUT.mkdir(parents=True, exist_ok=True)
    for name, inspect in ((GAME['play'], False), (GAME['inspector'], True)):
        (OUT / name).write_text(build(inspect))
        print(f'{name}: {(OUT / name).stat().st_size / 1e6:.1f} MB')
