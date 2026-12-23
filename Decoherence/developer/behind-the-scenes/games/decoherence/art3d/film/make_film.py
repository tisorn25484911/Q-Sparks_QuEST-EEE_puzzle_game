#!/usr/bin/env python3
"""Make the opening film, its captions and its transcript from the game's own rooms and words.

    node ../build-art.mjs                      first, whenever a scene has changed
    python3 make_film.py --look 2 sheet.jpg    one picture every 2 seconds, to check a change
    python3 make_film.py work-folder           the whole film (about four minutes on an M3 laptop)

Needs Playwright with Google Chrome, numpy, Pillow and ffmpeg. The words come from CONTENT.film in src/content.js, so the film,
the captions, the transcript and the page always say the same thing. If somebody records the lines, put them in assets/voices as
01.wav to 11.wav, in the order of CONTENT.film.cues, and they are laid under the captions at the right moment.
"""
import base64, json, pathlib, subprocess, sys, wave
import numpy as np
from playwright.sync_api import sync_playwright

HERE = pathlib.Path(__file__).resolve().parent
GAME = HERE.parents[1]
PLAYERS, MEDIA, FONTS, VOICES = GAME.parents[3] / 'players' / 'film', GAME / 'assets' / 'media', GAME / 'fonts', GAME / 'assets' / 'voices'
FPS, LEN = 24, 60
CUTS = [0, 6, 14, 22, 31, 41, 51, 60]
WORDS = json.loads(subprocess.run(['node', '-e', f'const C=require({json.dumps(str(GAME / "src/content.js"))});console.log(JSON.stringify({{title:C.title,subtitle:C.subtitle,film:C.film,people:C.PEOPLE}}))'], capture_output=True, text=True, check=True).stdout)
SAY = {'title': WORDS['title'], 'subtitle': WORDS['subtitle'], 'place': WORDS['film']['place'], 'tags': WORDS['film']['tags']}


def page(p):
    b = p.chromium.launch(channel='chrome', args=['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--allow-file-access-from-files'])
    pg = b.new_page(viewport={'width': 960, 'height': 540})
    html = HERE / 'film.html'
    html.write_text(f'<!doctype html><meta charset="utf-8"><style>@font-face{{font-family:Commissioner;src:url("{(FONTS / "commissioner-latin-full-normal.woff2").as_uri()}");font-weight:100 900}}@font-face{{font-family:Caveat;src:url("{(FONTS / "caveat-latin-600-normal.woff2").as_uri()}");font-weight:600}}canvas{{width:100%}}</style><script src="film3d.js"></script>')
    pg.goto(html.as_uri()); pg.evaluate("Promise.all(['400 40px Commissioner','600 40px Commissioner','600 40px Caveat'].map(f=>document.fonts.load(f)))"); return b, pg


def shoot(times, out, warm=6):
    with sync_playwright() as p:
        b, pg = page(p); last = None
        for i, t in enumerate(times):
            if last is None or t - last > 0.2:
                pg.evaluate('([t,n,w])=>FILM.warm(t,n,w)', [t, warm, SAY])
            (out / f'{round(t * FPS):05d}.jpg').write_bytes(base64.b64decode(pg.evaluate('([t,w])=>FILM.frame(t,w)', [t, SAY]).split(',')[1])); last = t
        b.close()


# ---------- sound: the harbour, the building, a latch, a pencil. No voice is invented. ----------
def sound(path):
    sr = 48000; n = sr * LEN; t = np.arange(n) / sr; rng = np.random.default_rng(17)
    def low(x, f):
        s = np.fft.rfft(x); q = np.fft.rfftfreq(len(x), 1 / sr); return np.fft.irfft(s / (1 + (q / f) ** 4), len(x))
    def band(x, a, b): return low(x, b) - low(x, a)
    def env(a, b, up=0.6, down=0.6): return np.clip((t - a) / up, 0, 1) * np.clip((b - t) / down, 0, 1)
    L, R = np.zeros(n), np.zeros(n)
    noise = lambda: rng.standard_normal(n)
    fan = low(noise(), 210); fan /= fan.std(); fan2 = low(noise(), 240); fan2 /= fan2.std(); room = 0.022 * (0.35 + 0.65 * (env(-1, 41, 1, 1.2) + env(50.6, 61, 1.2, 1))); hum = 0.010 * np.sin(2 * np.pi * 49 * t) + 0.004 * np.sin(2 * np.pi * 98.4 * t)
    L += fan * room + hum; R += fan2 * room + hum
    sea = band(noise(), 60, 620); sea /= sea.std(); sea *= 0.7 + 0.3 * np.sin(2 * np.pi * 0.13 * t); sea2 = np.roll(sea, 9000); e = env(40.6, 51.2, 0.7, 0.7); L += 0.040 * sea * e; R += 0.040 * sea2 * e
    diesel = sum(a * np.sin(2 * np.pi * f * t + p) for a, f, p in [(1, 27.5, 0), (0.6, 55.2, 1), (0.35, 82.4, 2)]) * (0.8 + 0.2 * np.sin(2 * np.pi * 5.5 * t)); pan = np.clip(t / 6, 0, 1); d = 0.028 * diesel * env(0, 6.6, 1.2, 1.4); L += d * (1 - 0.6 * pan) + 0.05 * diesel * e * 0.8; R += d * (0.4 + 0.6 * pan) + 0.05 * diesel * e * 0.8
    def hit(at, length, a, b, gain, pan=0.5):
        i, m = int(at * sr), int(length * sr); x = band(rng.standard_normal(m), a, b); x /= x.std() + 1e-9; x *= np.exp(-np.arange(m) / m * 7) * np.minimum(1, np.arange(m) / 60) * gain; L[i:i + m] += x[:n - i] * (1 - pan) * 1.4; R[i:i + m] += x[:n - i] * pan * 1.4
    for at in (1.3, 1.75): hit(at, 0.09, 700, 2400, 0.05, 0.65)                                   # the reader settles
    hit(9.38, 0.30, 80, 700, 0.17); hit(10.42, 0.07, 900, 4200, 0.16); hit(10.47, 0.10, 300, 1200, 0.12); hit(12.18, 0.05, 900, 4200, 0.11); hit(12.78, 0.05, 700, 3000, 0.08)   # lid, latch, the latch once more
    for a, b in ((14.8, 16.0), (16.25, 16.92), (17.3, 18.48), (18.72, 19.4)):                       # pencil on paper
        i, j = int(a * sr), int(b * sr); m = j - i; x = band(rng.standard_normal(m), 1800, 6800); x /= x.std(); x *= (0.6 + 0.4 * np.abs(np.sin(np.arange(m) / sr * 21))) * np.minimum(1, np.minimum(np.arange(m), m - np.arange(m)) / 1500) * 0.020; L[i:j] += x; R[i:j] += x * 0.8
    hit(20.4, 1.2, 500, 2600, 0.030)                                                              # the book turns
    for k in range(8): hit(23.4 + k * 0.5, 0.05, 1400, 3600, 0.018, 0.4)
    for f, g in ((311.1, 0.035), (233.1, 0.035)): m = env(27.8, 28.9, 0.02, 0.9); L += g * np.sin(2 * np.pi * f * t) * m; R += g * np.sin(2 * np.pi * f * t) * m   # out of memory
    hit(53.3, 1.2, 600, 3000, 0.028, 0.6); hit(54.72, 0.09, 200, 1600, 0.14, 0.6)                   # the notice in its rail
    for i, f in enumerate(sorted(VOICES.glob('[0-9][0-9].wav'))):
        with wave.open(str(f)) as w: v = np.frombuffer(w.readframes(w.getnframes()), np.int16).reshape(-1, w.getnchannels()).mean(1) / 32768; r = w.getframerate()
        v = np.interp(np.arange(int(len(v) * sr / r)) * r / sr, np.arange(len(v)), v); a = int(WORDS['film']['cues'][i][0] * sr); m = min(len(v), n - a); duck = np.clip(np.maximum(a / sr - t, t - (a + m) / sr) / 0.3, 0.35, 1); L *= duck; R *= duck; L[a:a + m] += v[:m] * 0.8; R[a:a + m] += v[:m] * 0.8
    out = np.stack([L, R], 1) * np.minimum(1, t / 0.6)[:, None]; out = np.tanh(out * 1.5); pcm = (np.clip(out, -0.98, 0.98) * 32767).astype('<i2')
    with wave.open(str(path), 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(sr); w.writeframes(pcm.tobytes())


# ---------- captions, transcript ----------
def stamp(s): return f'{int(s // 3600):02d}:{int(s % 3600 // 60):02d}:{s % 60:06.3f}'
def texts():
    F, P = WORDS['film'], WORDS['people']; PLAYERS.mkdir(parents=True, exist_ok=True)
    (PLAYERS / 'Decoherence-Intro.vtt').write_text('WEBVTT\n\n' + '\n'.join(f'{i}\n{stamp(a)} --> {stamp(b)}\n<v {P[w]["name"]}>{x}\n' for i, (a, b, w, x) in enumerate(F['cues'], 1)), encoding='utf-8')
    out = [f'{WORDS["title"]}\n{WORDS["subtitle"]}\n\nTranscript of the opening film. 60 seconds.\n']; ends = [s[0] for s in F['scenes'][1:]] + [99]
    for (a, scene), z in zip(F['scenes'], ends):
        out.append(f'\n{int(a) // 60}:{int(a) % 60:02d}   {scene}\n'); out += [f'       {P[w]["name"]}, {P[w]["where"]}. "{x}"\n' for s, _, w, x in F['cues'] if a <= s < z]
    out.append(f'\nThe same news in one paragraph\n\n{F["brief"]}\n'); (PLAYERS / 'Decoherence-Intro.txt').write_text(''.join(out), encoding='utf-8')
def caption_pictures(out):
    """Each caption as a transparent picture, for the version of the film that carries its words with it."""
    with sync_playwright() as p:
        b = p.chromium.launch(channel='chrome'); pg = b.new_page(viewport={'width': 1920, 'height': 1080}); names = []
        for i, (_, _, w, x) in enumerate(WORDS['film']['cues']):
            pg.set_content(f'<style>@font-face{{font-family:C;src:url(data:font/woff2;base64,{base64.b64encode((FONTS / "commissioner-latin-full-normal.woff2").read_bytes()).decode()});font-weight:100 900}}body{{margin:0;background:transparent}}p{{position:absolute;left:50%;bottom:64px;width:1240px;transform:translateX(-50%);margin:0;text-align:center;text-wrap:balance;font:480 34px/1.4 C;color:#F4F7F6;text-shadow:0 2px 4px #05090C,0 0 20px #05090C,0 0 40px rgba(5,9,12,.9)}}b{{font-weight:640;color:#F3D6A0;margin-right:10px}}</style><p><b>{WORDS["people"][w]["name"]}</b> {x}</p>')
            pg.evaluate('document.fonts.ready'); f = out / f'cap{i:02d}.png'; pg.screenshot(path=f, omit_background=True); names.append(f)
        b.close(); return names


def run(*a): subprocess.run(['ffmpeg', '-y', '-v', 'error', *map(str, a)], check=True)
def main(work):
    frames = work / 'frames'; frames.mkdir(parents=True, exist_ok=True)
    if '--join' not in sys.argv:
        parts = [int(a) for a in sys.argv[sys.argv.index('--parts') + 1].split(',')] if '--parts' in sys.argv else range(len(CUTS) - 1)
        for k in parts: shoot([i / FPS for i in range(CUTS[k] * FPS, CUTS[k + 1] * FPS)], frames); print('shot', k + 1, 'done', flush=True)
        if '--parts' in sys.argv: return
    texts(); sound(work / 'sound.wav'); caps = caption_pictures(work); MEDIA.mkdir(parents=True, exist_ok=True)
    src = ['-framerate', FPS, '-i', frames / '%05d.jpg', '-i', work / 'sound.wav']; end = ['-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-r', FPS, '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', '-t', LEN]
    chain, last = [], '0:v'
    for i, (a, b, _, _) in enumerate(WORDS['film']['cues']): chain.append(f'[{last}][{i + 2}:v]overlay=0:0:enable=\'between(t,{a},{b})\'[v{i}]'); last = f'v{i}'
    full = subprocess.Popen(['ffmpeg', '-y', '-v', 'error', *map(str, [*src, *[x for c in caps for x in ('-i', c)], '-filter_complex', ';'.join(chain), '-map', f'[{last}]', '-map', '1:a', '-crf', 24, '-preset', 'medium', *end, PLAYERS / 'Decoherence-Intro.mp4'])])
    run(*src, '-vf', 'scale=1280:720:flags=lanczos', '-crf', 26, '-preset', 'slow', *end, MEDIA / 'intro-720.mp4'); run('-i', frames / f'{round(4.9 * FPS):05d}.jpg', '-q:v', 3, MEDIA / 'film-poster.jpg'); assert full.wait() == 0
    for f in (PLAYERS / 'Decoherence-Intro.mp4', MEDIA / 'intro-720.mp4'): print(f.name, round(f.stat().st_size / 1e6, 1), 'MB')


if __name__ == '__main__':
    if sys.argv[1] == '--look':
        from PIL import Image
        import tempfile
        every, out = float(sys.argv[2]), pathlib.Path(sys.argv[3]); a, z = (float(v) for v in sys.argv[4:6]) if len(sys.argv) > 5 else (0.9, 60)
        with tempfile.TemporaryDirectory() as d:
            d = pathlib.Path(d); shoot(list(np.arange(a, z, every)), d); I = [Image.open(f).resize((640, 360)) for f in sorted(d.glob('*.jpg'))]; S = Image.new('RGB', (3 * 640 + 12, -(-len(I) // 3) * 366), '#000')
            for i, m in enumerate(I): S.paste(m, (i % 3 * 646, i // 3 * 366))
            S.save(out, quality=88)
    else: main(pathlib.Path(sys.argv[1]))
