#!/usr/bin/env python3
"""Make the story film for the briefing slides, and the pictures that the papers and the slides use.

    python3 make_media.py             the film, into organiser/briefing-slides/story-film.mp4 (a few minutes)
    python3 make_media.py pictures    single pictures without words, into shared/latex/img/
Needs Playwright and ffmpeg, and the game's 3D tools: run npm install once in games/cabinet-of-light/art3d.
Set CHROME to use an installed browser. The film is taken in the game's own rooms. The game's page is built as always, and the film's code
takes the place of its 3D picture. Several browsers draw their own stretch at once, on the graphics card.
"""
import base64, os, pathlib, subprocess, sys, tempfile
from concurrent.futures import ProcessPoolExecutor
from playwright.sync_api import sync_playwright
HERE = pathlib.Path(__file__).resolve().parent
ROOT, FPS, WORKERS = HERE.parent.parent, 24, 4
GAME = ROOT / 'games/cabinet-of-light'
MODULES = pathlib.Path(os.environ.get('ART3D_MODULES') or GAME / 'art3d/node_modules')
FILM, POSTER, PICTURES = ROOT.parent.parent / 'organiser/briefing-slides/story-film.mp4', HERE / 'media/story-poster.jpg', ROOT / 'shared/latex/img'
LONG, STILL = 55.5, 7.4   # seconds, and the second that stands on the slide before the film is started
# The music is one unbroken stretch of the recording, and the cuts fall on its bars (see SHOTS in story.js). It begins very quietly and grows
# to its loudest chord at 41.8 s, so the volume starts 4 dB higher and ends 5.5 dB lower. The last chord has died away when the film ends.
MUSIC = ['-i', str(HERE / 'story/raindrop.ogg'), '-af', "volume='pow(10,(4-9.5*clip((t-26)/18,0,1))/20)':eval=frame,alimiter=limit=0.8:attack=8:release=350:level=0,afade=t=in:d=0.6,afade=t=out:st=54.4:d=1.1", '-c:a', 'aac', '-b:a', '192k', '-ar', '48000']
# Colours labelled for HD, more care for dark pictures, and a ceiling on the data rate so that PowerPoint plays it smoothly.
VIDEO = ['-vf', 'scale=out_color_matrix=bt709:out_range=tv,setparams=colorspace=bt709:color_primaries=bt709:color_trc=bt709', '-c:v', 'libx264', '-preset', 'slow', '-crf', '22', '-maxrate', '14M', '-bufsize', '24M', '-g', '48', '-x264-params', 'aq-mode=3', '-pix_fmt', 'yuv420p']
# The pictures for paper and slides: name, second of the film, how bright. Paper swallows light, so they are brighter than the film
STILLS = {'street': (7.8, 3.4), 'chairs': (11.4, 2.0), 'tubes': (18.2, 2.6), 'train': (24.9, 1.9), 'lock': (32.2, 2.2), 'sheet': (37.4, 1.7), 'filters': (44.6, 2.0), 'plate': (46.4, 2.2), 'slits': (48.0, 1.9), 'cabinet': (50.2, 2.6)}


def page(folder):
    """The game's page, with the film's code where its 3D picture was."""
    code = pathlib.Path(folder) / 'film.js'
    subprocess.run([str(MODULES / '.bin/esbuild'), str(HERE / 'story/story.js'), '--bundle', '--minify', '--format=iife', '--loader:.ttf=dataurl', '--log-level=warning', f'--outfile={code}'], check=True, env={**os.environ, 'NODE_PATH': str(MODULES)})
    sys.path.insert(0, str(GAME)); import build
    old, whole = build.script('art3d.js'), build.build(False)
    if whole.count(old) != 1: raise SystemExit('The page of the game has changed. Its 3D picture is not where the film expects it.')
    out = pathlib.Path(folder) / 'film.html'; out.write_text(whole.replace(old, build.script('film', code.read_text()))); return out


def draw(job):
    """Draw one stretch of the film, or a list of single pictures, into the folder."""
    html, jobs = job
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=os.environ.get('CHROME') or None, args=['--ignore-gpu-blocklist'] + (['--use-angle=metal'] if sys.platform == 'darwin' else []))
        pg = b.new_page(viewport={'width': 960, 'height': 600}); pg.goto(html.as_uri() + '?still3d'); pg.wait_for_function('window.FILM && FILM.ready', timeout=90000)
        for call, file in jobs: pathlib.Path(file).write_bytes(base64.b64decode(pg.evaluate(call).split(',')[1]))
        b.close()


if __name__ == '__main__':
    sys.dont_write_bytecode = True
    with tempfile.TemporaryDirectory() as d:
        html, n = page(d), round(LONG * FPS)
        if sys.argv[1:] == ['pictures']:
            PICTURES.mkdir(exist_ok=True); draw((html, [(f'FILM.plate({round(t * FPS)}, {light})', PICTURES / f'{name}.jpg') for name, (t, light) in STILLS.items()]))
            raise SystemExit(f'{len(STILLS)} pictures in {PICTURES.relative_to(ROOT)}')
        with ProcessPoolExecutor(WORKERS) as pool: list(pool.map(draw, [(html, [(f'FILM.frame({i})', f'{d}/{i:05d}.jpg') for i in range(k * n // WORKERS, (k + 1) * n // WORKERS)]) for k in range(WORKERS)]))
        FILM.parent.mkdir(parents=True, exist_ok=True); POSTER.parent.mkdir(exist_ok=True)
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-framerate', str(FPS), '-i', f'{d}/%05d.jpg', *MUSIC, *VIDEO, '-t', str(LONG), '-movflags', '+faststart', str(FILM)], check=True)
        POSTER.write_bytes((pathlib.Path(d) / f'{round(STILL * FPS):05d}.jpg').read_bytes())
        print(f'{FILM.name}: {LONG} s, {FILM.stat().st_size / 1e6:.1f} MB')
