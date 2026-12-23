#!/usr/bin/env python3
"""Put together the two standalone pages of Decoherence.

    python3 build.py

Writes decoherence.html (players) and decoherence-inspector.html (the director's desk) into developer/html/. It needs only
Python's own library. Fonts, pictures, models and the 3D bundle are all inside the pages, so they open with a double click and
never ask for a network. src/art3d.js is built beforehand: to change the 3D scenes, edit art3d/src and run `node build-art.mjs`
in art3d/ (that needs Node and `npm install` there).
"""
import base64, json, pathlib

ROOT = pathlib.Path(__file__).resolve().parent
SRC, FONTS, ASSETS, DIST = ROOT / 'src', ROOT / 'fonts', ROOT / 'assets', ROOT.parents[2] / 'html'
BRIDGE = ROOT.parents[1] / 'shared' / 'bridge' / 'quest-bridge.js'


def data_uri(path, mime):
    return f'data:{mime};base64,{base64.b64encode(path.read_bytes()).decode("ascii")}'


def fonts():
    faces = [('Commissioner', 'commissioner-latin-full-normal', '100 900', 'normal'), ('Cardo', 'cardo-latin-400-normal', 400, 'normal'), ('Cardo', 'cardo-latin-400-italic', 400, 'italic'), ('Cardo', 'cardo-latin-700-normal', 700, 'normal'),
             ('Caveat', 'caveat-latin-400-normal', 400, 'normal'), ('Caveat', 'caveat-latin-600-normal', 600, 'normal')]
    return '\n'.join(f'@font-face{{font-family:"{f}";src:url({data_uri(FONTS / (n + ".woff2"), "font/woff2")}) format("woff2");font-weight:{w};font-style:{s};font-display:swap}}' for f, n, w, s in faces)


def media():
    """A still of every place for computers that cannot draw the room in 3D, and the models and surfaces for those that can."""
    text = lambda p: base64.b64encode(p.read_bytes()).decode('ascii')
    stills = {p.stem[6:]: data_uri(p, 'image/webp') for p in sorted((ASSETS / 'media').glob('still-*.webp'))}
    art = {'models': {p.stem: text(p) for p in sorted((ASSETS / 'models').glob('*.glb'))}, 'textures': {p.stem: text(p) for p in sorted((ASSETS / 'textures').glob('*.webp'))}}
    return f'<script>const ART_MEDIA = {json.dumps({"stills": stills}, separators=(",", ":"))}, ART_FILES = {json.dumps(art, separators=(",", ":"))};</script>'


def build(inspect):
    shell, css = ((SRC / n).read_text(encoding='utf-8') for n in ('shell.html', 'style.css'))
    files = [SRC / n for n in ['content.js', 'engine.js', 'charts.js', 'sound.js', 'art3d.js', 'game.js'] + (['director.js'] if inspect else [])]
    if not inspect:   # the players' page tells the event hub how far it has come, when a hub embeds it
        files += [BRIDGE, SRC / 'bridge.js']
    scripts = (media() + '\n' + '\n'.join(f'<script>\n{f.read_text(encoding="utf-8")}\n</script>' for f in files)).replace('__LOGO__', data_uri(ASSETS / 'quest-logo-clear.png', 'image/png'))
    out = (shell.replace('__TITLE__', 'Decoherence, director’s desk' if inspect else 'Decoherence').replace('__FONTS__', fonts()).replace('__CSS__', css)
           .replace('__FLAGS__', json.dumps({'inspect': inspect})).replace('__SCRIPTS__', scripts))
    name = 'decoherence-inspector.html' if inspect else 'decoherence.html'
    DIST.mkdir(exist_ok=True)
    (DIST / name).write_text(out, encoding='utf-8')
    return name, len(out.encode('utf-8'))


if __name__ == '__main__':
    for flag in (False, True):
        name, size = build(flag)
        print(f'{name}: {size / 1e6:.2f} MB')
