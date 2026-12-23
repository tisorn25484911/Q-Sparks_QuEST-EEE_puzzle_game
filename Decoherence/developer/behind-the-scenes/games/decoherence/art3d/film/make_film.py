#!/usr/bin/env python3
"""Make the film for the briefing slides, from the rooms of the game.

    node ../build-art.mjs                            first, whenever a scene or film.js has changed
    python3 make_film.py --look 1 sheet.jpg 6 22     one picture a second from 6 to 22, to check a change
    python3 make_film.py work-folder                 the whole film, a minute or two on an M3 laptop
    python3 make_film.py work-folder --only 31 38    draw those seconds again and join them with the pictures from before
    python3 make_film.py --sound                     give the finished film its sound again, a few seconds. The pictures stay as they are

Needs Playwright with Google Chrome, Pillow and ffmpeg. Nobody speaks in the film. Its words are in the picture, and they come from
words.json, which the facilitator's guide and the tests read as well. What is heard is in SOUND, below, and where each recording comes
from is in sound/SOURCES.md. The film is written to organiser/briefing-slides/story-film.mp4.
tools/briefing/make_deck.py puts it into the slides, with three pictures taken here without captions: the ferry in the window, Nok's notebook and the whole room.
--pictures makes only those three.
"""
import base64, json, pathlib, subprocess, sys, tempfile
from playwright.sync_api import sync_playwright

HERE = pathlib.Path(__file__).resolve().parent
GAME = HERE.parents[1]
sys.path.insert(0, str(GAME)); sys.dont_write_bytecode = True
import build

SLIDES, MEDIA = GAME.parents[3] / 'organiser' / 'briefing-slides', GAME.parents[1] / 'tools' / 'briefing' / 'media'
FPS, LEN, BARE = 24, 60, {'film-poster': 2.5, 'notebook': 21.6, 'room': 56.95}
WORDS = json.loads((HERE / 'words.json').read_text(encoding='utf-8'))
GROUPS = [[(6, 22), (38, 41)], [(0, 6), (22, 31), (41, 46)], [(31, 38), (46, 60)]]   # three browsers share the work, and each starts at a cut
# What is heard. The numbers in a row are the second in the film, the second in the file, the length, the level in dB, the fade in, the
# fade out, and the lowest and highest tone let through in Hz, or 0 for no limit. The music starts where it does because its chords then
# come with the pictures: the lid at 9.6, the writing at 18.3, the workstation at 21.7, the lit window at 42.6, Nok at 46.1 and the
# title at 57.6. Every small sound starts when something in the picture touches, and stays below the music.
SOUND = [
    ('lifewave-2k.mp3', 0, 4.7, 60, -2.6, 0.15, 1.6, 0, 0),
    ('beach-small-waves.ogg', 0, 7.6, 6.2, -8, 0.8, 0.6, 250, 3500),     # the harbour, through the window
    ('plastic-suitcase.ogg', 9.79, 0.85, 0.42, -5, 0.02, 0.1, 0, 0),     # the lid of the green case
    ('pencil-signature-1.ogg', 15.00, 0.81, 0.78, -15, 0.01, 0.05, 0, 0), ('pencil-signature-1.ogg', 15.93, 0.23, 0.46, -15, 0.01, 0.05, 0, 0),   # an arrow up
    ('pencil-signature-1.ogg', 16.62, 2.23, 0.78, -15, 0.01, 0.05, 0, 0), ('pencil-signature-1.ogg', 17.55, 1.38, 0.45, -15, 0.01, 0.05, 0, 0),   # an arrow down
    ('pencil-4.ogg', 18.50, 1.27, 1.2, -8, 0.01, 0.05, 0, 0), ('pencil-4.ogg', 19.94, 2.51, 1.3, -8, 0.01, 0.05, 0, 0),                           # two lines of writing
    ('beach-small-waves.ogg', 40.9, 0.5, 10.3, -7, 0.4, 0.8, 250, 6000)]  # the water beside the ferry


def page(p, folder):
    b = p.chromium.launch(channel='chrome', args=['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'])
    pg = b.new_page(viewport={'width': 960, 'height': 540}); pg.set_default_timeout(90000); pg.on('pageerror', lambda e: print('page error:', e, flush=True)); pg.on('console', lambda m: print(m.type + ':', m.text[:300], flush=True) if m.type in ('error', 'warning') and 'GPU stall' not in m.text else None)
    html = folder / 'film.html'; html.write_text(f'<!doctype html><meta charset="utf-8"><style>{build.fonts()}canvas{{width:100%}}</style>{build.media()}<script src="{(HERE / "film3d.js").as_uri()}"></script>', encoding='utf-8')
    pg.goto(html.as_uri()); pg.evaluate("Promise.all(['500 40px Commissioner','700 40px Commissioner','italic 400 40px Cardo','600 40px Caveat'].map(f=>document.fonts.load(f))).then(() => FILM.init())"); return b, pg


def shoot(times, out, warm=8, words=WORDS):
    with sync_playwright() as p, tempfile.TemporaryDirectory() as d:
        b, pg = page(p, pathlib.Path(d)); last = None
        for t in times:
            if last is None or t - last > 1.5 / FPS: pg.evaluate('([t,n,w])=>FILM.warm(t,n,w)', [t, warm, words])
            (out / f'{round(t * FPS):05d}.jpg').write_bytes(base64.b64decode(pg.evaluate('([t,w])=>FILM.frame(t,w)', [t, words]).split(',')[1])); last = t
        b.close()


def pictures():
    MEDIA.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory() as d:
        shoot(list(BARE.values()), pathlib.Path(d), words={**WORDS, 'tags': [], 'cues': []})
        for name, t in BARE.items(): (MEDIA / f'{name}.jpg').write_bytes((pathlib.Path(d) / f'{round(t * FPS):05d}.jpg').read_bytes())


def mix(first=0):
    """The sounds of SOUND as input files for ffmpeg, and the filter that lays them over each other. first counts the inputs that come before."""
    files, lay = [], []
    for i, (name, at, start, long, level, up, down, low, high) in enumerate(SOUND):
        files += ['-i', str(HERE / 'sound' / name)]
        lay.append(f'[{first + i}:a]atrim={start}:{start + long},asetpts=PTS-STARTPTS,aresample=48000,aformat=channel_layouts=stereo,{f"highpass={low}," if low else ""}{f"lowpass={high}," if high else ""}volume={level}dB,afade=t=in:d={up},afade=t=out:st={long - down}:d={down},adelay={round(at * 1000)}:all=1[s{i}]')
    return files, ';'.join(lay) + ';' + ''.join(f'[s{i}]' for i in range(len(SOUND))) + f'amix={len(SOUND)}:normalize=0,alimiter=limit=0.8:attack=5:release=200:level=0,apad,atrim=0:{LEN}[heard]'


def join(film, how):
    """Pictures and sound become one file."""
    out = SLIDES / 'story-film.mp4'; files, lay = mix(1)
    with tempfile.TemporaryDirectory() as d:
        new = pathlib.Path(d) / out.name; subprocess.run(['ffmpeg', '-y', '-v', 'error', *film, *files, '-filter_complex', lay, '-map', '0:v', '-map', '[heard]', *how, '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', '-t', str(LEN), str(new)], check=True); out.write_bytes(new.read_bytes())
    print(out.name, round(out.stat().st_size / 1e6, 1), 'MB')


def main(work):
    frames = work / 'frames'; frames.mkdir(parents=True, exist_ok=True)
    if '--group' in sys.argv: return [shoot([i / FPS for i in range(a * FPS, z * FPS)], frames) for a, z in GROUPS[int(sys.argv[sys.argv.index('--group') + 1])]]
    if '--only' in sys.argv:
        only = [float(v) for v in sys.argv[sys.argv.index('--only') + 1:]]
        for a, z in zip(only[::2], only[1::2]): shoot([i / FPS for i in range(round(a * FPS), round(z * FPS))], frames)
    elif '--join' not in sys.argv:
        live = [subprocess.Popen([sys.executable, __file__, str(work), '--group', str(k)]) for k in range(len(GROUPS))]; assert not any(q.wait() for q in live)
    missing = [i for i in range(FPS * LEN) if not (frames / f'{i:05d}.jpg').exists()]; assert not missing, f'pictures are missing: {missing[:5]}'
    SLIDES.mkdir(parents=True, exist_ok=True); join(['-framerate', str(FPS), '-i', str(frames / '%05d.jpg')], ['-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '23', '-preset', 'medium']); pictures()


if __name__ == '__main__':
    if sys.argv[1] == '--pictures': pictures()
    elif sys.argv[1] == '--sound': join(['-i', str(SLIDES / 'story-film.mp4')], ['-c:v', 'copy'])
    elif sys.argv[1] == '--look':
        from PIL import Image
        every, out = float(sys.argv[2]), pathlib.Path(sys.argv[3]); a, z = (float(v) for v in sys.argv[4:6]) if len(sys.argv) > 5 else (0.5, 60)
        with tempfile.TemporaryDirectory() as d:
            d = pathlib.Path(d); n = int((z - a) / every + 0.999); shoot([round((a + i * every) * FPS) / FPS for i in range(n)], d); I = [Image.open(f).resize((660, 371), Image.LANCZOS) for f in sorted(d.glob('*.jpg'))]; S = Image.new('RGB', (3 * 666, -(-len(I) // 3) * 377), '#f0f')
            for i, m in enumerate(I): S.paste(m, (i % 3 * 666, i // 3 * 377))
            S.save(out, quality=88)
    else: main(pathlib.Path(sys.argv[1]))
