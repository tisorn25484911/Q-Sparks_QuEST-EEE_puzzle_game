#!/usr/bin/env python3
"""Make the opening film for the briefing slides, and the pictures that the papers and the slides use.

    python3 make_media.py             the film and all that belongs to it, into organiser/briefing-slides/ (about ten minutes)
    python3 make_media.py pictures    single pictures without words, into shared/latex/img/, all or only the ones named after it
Needs Playwright and ffmpeg, and the game's 3D tools: run npm install once in games/cabinet-of-light-ii/art3d.
Set CHROME to use an installed browser. The film is taken in the game's own workshop. The game's page is built as always, and the film's code
takes the place of its 3D picture. Several browsers draw their own stretch at once, on the graphics card.
"""
import base64, json, os, pathlib, subprocess, sys, tempfile
from concurrent.futures import ProcessPoolExecutor
from playwright.sync_api import sync_playwright
HERE = pathlib.Path(__file__).resolve().parent
ROOT, FPS, WORKERS, LONG = HERE.parent.parent, 24, 4, 60
GAME, SOUND, PICTURES = ROOT / 'games/cabinet-of-light-ii', HERE / 'story/sound', ROOT / 'shared/latex/img'
MODULES = pathlib.Path(os.environ.get('ART3D_MODULES') or GAME / 'art3d/node_modules')
SLIDES = ROOT.parent.parent / 'organiser/briefing-slides'
FILM, SILENT, CUES, SCRIPT = (SLIDES / f'story-film{x}' for x in ('.mp4', '-silent.mp4', '.en.vtt', '-transcript.txt'))
POSTER, BOARD, STILL = HERE / 'media/story-poster.jpg', HERE / 'media/storyboard.jpg', 5.0
# Colours labelled for HD, more care for dark pictures, and a ceiling on the data rate so that PowerPoint plays it smoothly.
COLOURS = 'scale={}out_color_matrix=bt709:out_range=tv,setparams=colorspace=bt709:color_primaries=bt709:color_trc=bt709'
VIDEO = ['-c:v', 'libx264', '-preset', 'slow', '-maxrate', '14M', '-bufsize', '24M', '-g', '48', '-x264-params', 'aq-mode=3', '-pix_fmt', 'yuv420p']
# Taken for the papers and the slides, see PLATES in story/rooms.js, and moments of the film without its words: the second, and how bright
PLATES = ['street', 'title', 'workshop', 'nickel', 'helium', 'quartz', 'lens', 'lock', 'cabinet', 'morning']
STILLS = {'label': (31.3, 1.5), 'pencil': (51.6, 1.5)}

# The music is the end of the same recording as in the first film. A loud chord is dying away where it begins, so the rain comes first and the piano is up after three seconds. The last bars
# are fuller than the rest and come down a little.
# Everything else is so quiet that it only colours the silence: name, from where in its file, how long, at which second of the film, loudness in dB, filter
MUSIC = "volume='pow(10,(7.2-16*clip((3-t)/3,0,1)-2.7*clip((t-38)/5,0,1))/20)':eval=frame,afade=t=in:d=0.6,afade=t=out:st=58.4:d=1.4"
FAR = 'highpass=f=280,lowpass=f=1500,aecho=0.8:0.6:190|370:0.35|0.2'
NOISES = [
    ('rain', 0, 60, 0, "volume='pow(10,(-25-7*clip((t-6)/3,0,1))/20)':eval=frame,highpass=f=140,lowpass=f=7000,afade=t=in:d=1.4,afade=t=out:st=57.6:d=2.2"),
    ('train', 0, 6, 2.9, FAR + ',volume=-19dB'),
    ('paper', 13.5, 0.9, 14.25, 'lowpass=f=2600,volume=-15dB'),   # the coat goes over the desk
    ('paper', 10.3, 0.6, 14.75, 'volume=-2dB'), ('paper', 2.5, 0.75, 15.2, 'volume=-9dB'),   # and leaves the label behind, open
    ('paper', 19.9, 0.8, 17.9, 'volume=-2dB'),   # she presses it flat
    ('page', 0, 1.8, 30.75, 'volume=-17dB'),   # he turns it over
    ('stairs', 0, 6.4, 33.9, 'lowpass=f=3200,aecho=0.8:0.5:45|90:0.25|0.15,volume=-3dB,afade=t=out:st=2.2:d=4.2'),   # and goes down the stairs
    ('switch', 0.15, 0.4, 36.51, 'volume=-13dB'), ('switch', 3.05, 0.4, 38.36, 'volume=-12dB'), ('switch', 6.22, 0.4, 40.21, 'volume=-12dB'), ('switch', 9.42, 0.4, 42.06, 'volume=-12dB'),
    ('paper', 6.25, 0.4, 44.75, 'volume=-2dB'),   # the empty label comes to lie beside the notebook
]
# What is heard but not written in the picture, for the captions: from, to, words
HEARD = [(0, 2.1, '[Rain on the window. A quiet piano.]'), (3.1, 6.4, '[A train whistles far away.]'), (34.0, 36.2, '[Steps go down the stairs.]')]
# What is seen, for the transcript: one line for each shot
SEEN = ['Rain runs down a tall window at night. A man’s hands struggle with the button of a cuff. On the sill lies a damp telegram.',
        'The caretaker’s hand comes to help and pushes the button through.',
        'A coat is pulled across a desk. A printed sheet slides out and falls open, and a hand presses it flat.',
        'It is a label for a lens. It says Projection lens, T. Maes. A thumb comes to rest on the T. Beside it lies a page of sums in another hand.',
        'He turns the label face down. Behind the glass doors of a tall cabinet stand four plates in green felt.',
        'Four switches, four benches. A crystal and a brass cup, a projector, a glass bulb on a rail, an empty clamp in front of a lantern. On each bench lies a folded note under a brass weight.',
        'A label without a name comes to lie beside a notebook. The notebook says Élise Maes, workshop, 1927.',
        'A hand holds out a pencil, blunt end first.',
        'Her cabinet at the end of the workshop. The title stands in two lines on the bare wall above it. The lamps go out one after the other, and the hanging lamp beside the title goes last.']


def page(folder):
    """The game's page, with the film's code where its 3D picture was."""
    code = pathlib.Path(folder) / 'film.js'
    subprocess.run([str(MODULES / '.bin/esbuild'), str(HERE / 'story/story.js'), '--bundle', '--minify', '--format=iife', '--loader:.ttf=dataurl', '--loader:.webp=dataurl', '--log-level=warning', f'--outfile={code}'], check=True, env={**os.environ, 'NODE_PATH': str(MODULES)})
    sys.path.insert(0, str(GAME)); import build
    old, whole = build.script('art3d.js'), build.build(False)
    if whole.count(old) != 1: raise SystemExit('The page of the game has changed. Its 3D picture is not where the film expects it.')
    out = pathlib.Path(folder) / 'film.html'; out.write_text(whole.replace(old, build.script('film', code.read_text()))); return out


def draw(job):
    """Draw one stretch of the film, or a list of single pictures, into the folder. Gives back the shots with their words."""
    html, jobs, points = job
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=os.environ.get('CHROME') or None, args=['--ignore-gpu-blocklist'] + (['--use-angle=metal'] if sys.platform == 'darwin' else []))
        pg = b.new_page(viewport={'width': 960, 'height': 600}); pg.set_default_timeout(400000); pg.goto(html.as_uri() + f'?still3d&n={points}'); pg.wait_for_function('window.FILM && FILM.ready')
        for call, file in jobs: pathlib.Path(file).write_bytes(base64.b64decode(pg.evaluate(call).split(',')[1]))
        shots = pg.evaluate('FILM.shots'); b.close(); return shots


def mix(out):
    """The sound: the music, and under it the noises of the room."""
    files, graph = ['-i', str(SOUND / 'prelude.ogg')], [f'[0:a]{MUSIC},aresample=48000[a0]']
    for k, (name, start, long, at, filters) in enumerate(NOISES, 1):
        files += ['-i', str(SOUND / f'{name}.ogg')]
        soft = '' if name == 'rain' else f'afade=t=in:d=0.02,afade=t=out:st={long - 0.08:g}:d=0.08,'
        graph.append(f'[{k}:a]atrim=start={start}:duration={long},asetpts=PTS-STARTPTS,aresample=48000,{soft}{filters},aformat=channel_layouts=stereo,adelay={round(at * 1000)}:all=1[a{k}]')
    graph.append(''.join(f'[a{k}]' for k in range(len(NOISES) + 1)) + f'amix=inputs={len(NOISES) + 1}:duration=first:normalize=0,alimiter=limit=0.8:attack=8:release=350:level=0[out]')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', *files, '-filter_complex', ';'.join(graph), '-map', '[out]', '-t', str(LONG), '-c:a', 'pcm_s16le', str(out)], check=True)


def words(shots):
    """Captions and transcript, from the list of shots that the film itself is made from. The words already stand in the picture: never burn the captions in."""
    clock = lambda s: f'00:{int(s) // 60:02d}:{s % 60:06.3f}'
    cues = [(a, b, w) for a, b, w in HEARD]
    for s in shots:
        rows = [(s['from'] + at + 0.2, who, w) for who, w, at in s['lines']]; ends = [r[0] - 0.1 for r in rows[1:]] + [s['to'] - 0.3]; said = None
        if s.get('title') == '1927': rows[0] = (rows[0][0], None, rows[0][2].replace('Brussels.', 'Brussels, 1927.'))
        if s.get('end'): rows[0] = (rows[0][0], None, f'{s["title"].capitalize()}. {rows[0][2]}')
        for (a, who, w), b in zip(rows, ends): said = who or said; cues.append((a, b, f'{said}: {w}' if said else w))
    cues.sort(); assert all(sum(a <= t < b for a, b, _ in cues) <= 2 for t, _, _ in cues), 'more than two captions at once'
    CUES.write_text('WEBVTT\n\n' + '\n'.join(f'{clock(a)} --> {clock(b)}\n{w}\n' for a, b, w in cues))
    out = ['The Cabinet of Light II: the opening film, in words', '', f'{LONG} seconds. Nobody speaks. A quiet piano plays. The words already stand in the picture, so do not burn the captions in as well. They are for screen readers and for people who cannot hear the sound.', '']
    for s, seen in zip(shots, SEEN, strict=True):
        out += [f'{int(s["from"]) // 60}:{int(s["from"]) % 60:02d}', seen] + ([f'    {s["title"].capitalize()}'] if s.get('title') else []); said = None
        for who, w, _ in s['lines']: said = who or said; out.append(f'    {said}: {w}' if said else f'    {w}')
        out += [f'    {w}' for a, b, w in HEARD if s['from'] <= a < s['to']] + ['']
    SCRIPT.write_text('\n'.join(out))


def film(html, folder, points=64):
    n, d = round(LONG * FPS), pathlib.Path(folder)
    with ProcessPoolExecutor(WORKERS) as pool: shots = list(pool.map(draw, [(html, [(f'FILM.frame({i})', f'{d}/{i:05d}.jpg') for i in range(k * n // WORKERS, (k + 1) * n // WORKERS)], points) for k in range(WORKERS)]))[0]
    SLIDES.mkdir(parents=True, exist_ok=True); POSTER.parent.mkdir(exist_ok=True); mix(d / 'sound.wav'); words(shots)
    pictures = ['ffmpeg', '-v', 'error', '-y', '-framerate', str(FPS), '-i', f'{d}/%05d.jpg']
    subprocess.run([*pictures, '-i', str(d / 'sound.wav'), '-vf', COLOURS.format(''), *VIDEO, '-crf', '22', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-t', str(LONG), '-movflags', '+faststart', str(FILM)], check=True)
    # a lighter copy without a sound track, for a room without a loudspeaker or a slow machine
    subprocess.run([*pictures, '-vf', COLOURS.format('1280:720:'), *VIDEO, '-crf', '24', '-an', '-t', str(LONG), '-movflags', '+faststart', str(SILENT)], check=True)
    POSTER.write_bytes((d / f'{round(STILL * FPS):05d}.jpg').read_bytes())
    # the storyboard: one picture for every line, late enough for its words to stand
    late = [round(min(s['from'] + at + 1.6, s['to'] - 0.6) * FPS) for s in shots for _, _, at in s['lines']]; small = ''.join(f'[{k}:v]scale=640:-2[s{k}];' for k in range(len(late)))
    subprocess.run(['ffmpeg', '-v', 'error', '-y', *[x for i in late for x in ('-i', f'{d}/{i:05d}.jpg')], '-filter_complex', small + ''.join(f'[s{k}]' for k in range(len(late))) + f'xstack=inputs={len(late)}:fill=black:layout=' + '|'.join(f'{k % 3 * 648}_{k // 3 * 368}' for k in range(len(late))), '-frames:v', '1', '-q:v', '3', str(BOARD)], check=True)
    print(f'{FILM.name}: {LONG} s, {FILM.stat().st_size / 1e6:.1f} MB. {SILENT.name}: {SILENT.stat().st_size / 1e6:.1f} MB')


if __name__ == '__main__':
    sys.dont_write_bytecode = True
    with tempfile.TemporaryDirectory() as d:
        html = page(d)
        if sys.argv[1:2] == ['pictures']:
            PICTURES.mkdir(parents=True, exist_ok=True); some = sys.argv[2:]
            jobs = [(f"'{n}'", n) for n in PLATES] + [(f'{t}, {k}', n) for n, (t, k) in STILLS.items()]
            jobs = [(f'FILM.plate({what})', PICTURES / f'{n}.jpg') for what, n in jobs if not some or n in some]
            draw((html, jobs, 64)); print(f'{len(jobs)} pictures in {PICTURES.relative_to(ROOT)}')
        else:
            film(html, d)
