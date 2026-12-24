#!/usr/bin/env python3
"""Make the two briefing films: the story film into organiser/briefing-slides/, the clock clip into media/.

    python3 make_media.py [story] [clock]     (both if none is named; the story film takes a minute or two)
Needs Playwright and ffmpeg. The story film also needs the game's 3D tools: run npm install once in games/lost-city/art3d.
Set CHROME to use an installed browser. The frames are drawn by several browsers at once, on the graphics card.
"""
import base64, os, pathlib, subprocess, sys, tempfile
from concurrent.futures import ProcessPoolExecutor
from playwright.sync_api import sync_playwright
HERE = pathlib.Path(__file__).resolve().parent
ROOT, OUT, FPS, WORKERS = HERE.parent.parent, HERE / 'media', 24, 4
MODULES = pathlib.Path(os.environ.get('ART3D_MODULES') or ROOT / 'games/lost-city/art3d/node_modules')
STORY = ROOT.parent.parent / 'organiser/briefing-slides/story-film.mp4'
CLIPS = {'story': (61.8, 20.8, HERE / 'story/story.html', STORY), 'clock': (12, 10.5, HERE / 'clock.html', OUT / 'clock.mp4')}   # seconds, poster at, page, file
# The music plays from the start of the track, so that its deep notes fall on the cuts at 24.0, 30.9, 37.9, 44.8 and 51.5 s (see SHOTS in story.js).
# The track begins very quietly: the first volume filter lifts its opening by 14 dB and eases that off by 6 s.
MUSIC = ['-i', str(HERE / 'story/observing-the-star.ogg'), '-af', "volume='pow(10,(3+14*(1-clip((t-1.2)/4.8,0,1)))/20)':eval=frame,alimiter=limit=0.8:attack=8:release=350:level=0,afade=t=in:d=0.8,afade=t=out:st=59:d=2.8", '-c:a', 'aac', '-b:a', '160k', '-ar', '48000']
# Colours labelled for HD, more care for dark pictures, and a ceiling on the data rate so that PowerPoint plays it smoothly.
FILM = ['-vf', 'scale=out_color_matrix=bt709:out_range=tv', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-preset', 'slow', '-crf', '25', '-maxrate', '9M', '-bufsize', '18M', '-g', '48', '-x264-params', 'aq-mode=3']


def bundle(d):
    """The story film's own code, three.js and the game's scenes in one script, kept out of the repository."""
    out = pathlib.Path(d) / 'story.js'
    subprocess.run([str(MODULES / '.bin/esbuild'), str(HERE / 'story/story.js'), '--bundle', '--minify', '--format=iife', '--log-level=warning', f'--outfile={out}'], check=True, env={**os.environ, 'NODE_PATH': str(MODULES)})
    return out


def draw(job):
    """Draw one stretch of a clip into the folder d."""
    clip, d, first, end, script = job
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=os.environ.get('CHROME') or None, args=['--allow-file-access-from-files', '--ignore-gpu-blocklist'] + (['--use-angle=metal'] if sys.platform == 'darwin' else []))
        pg = b.new_page(); pg.goto(CLIPS[clip][2].as_uri() + '?k=2')   # k: drawn twice as large, then shrunk, so that fine detail holds still
        if script: pg.add_script_tag(path=script)
        pg.wait_for_function('window.done')
        for i in range(first, end): (pathlib.Path(d) / f'{clip}{i:04d}.jpg').write_bytes(base64.b64decode(pg.evaluate(f'frame({i})').split(',')[1]))
        b.close()


if __name__ == '__main__':
    OUT.mkdir(exist_ok=True)
    with tempfile.TemporaryDirectory() as d, ProcessPoolExecutor(WORKERS) as pool:
        for clip in sys.argv[1:] or CLIPS:
            seconds, poster, _, file = CLIPS[clip]; n = round(seconds * FPS); story = clip == 'story'; script = bundle(d) if story else None
            list(pool.map(draw, [(clip, d, k * n // WORKERS, (k + 1) * n // WORKERS, script) for k in range(WORKERS)]))
            subprocess.run(['ffmpeg', '-v', 'error', '-y', '-framerate', str(FPS), '-i', f'{d}/{clip}%04d.jpg', *(MUSIC if story else []), '-c:v', 'libx264', *(FILM if story else ['-preset', 'veryfast', '-crf', '21']),
                            '-pix_fmt', 'yuv420p', '-t', str(seconds), '-movflags', '+faststart', str(file)], check=True)
            (OUT / f'{clip}-poster.jpg').write_bytes((pathlib.Path(d) / f'{clip}{round(poster * FPS):04d}.jpg').read_bytes())
            print(f'{file.name}: {seconds} s, {file.stat().st_size / 1e6:.1f} MB')
