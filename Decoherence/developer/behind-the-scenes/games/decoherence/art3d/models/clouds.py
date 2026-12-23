"""Takes the shapes of the clouds, and nothing else, out of the photographed sky. The harbour's own colours are painted over them.
    python3 models/clouds.py work-folder        writes ../assets/textures/clouds.webp (needs NumPy and Pillow)"""
import pathlib, sys
import numpy as np
from PIL import Image


def radiance(f, k):
    """A Radiance picture, with every block of k by k points kept as one."""
    b = f.read_bytes(); i = b.index(b'\n\n') + 2; j = b.index(b'\n', i); h, w = [int(v) for v in b[i:j].split()[1::2]]; p = j + 1; R = np.zeros((h // k, w // k, 3), 'f4'); row = np.zeros((4, w), 'u1')
    for y in range(h // k * k):
        assert b[p] == 2 and b[p + 1] == 2; p += 4
        for c in range(4):
            x = 0; r = row[c]
            while x < w:
                n = b[p]
                if n > 128: n -= 128; r[x:x + n] = b[p + 1]; p += 2
                else: r[x:x + n] = np.frombuffer(b, 'u1', n, p + 1); p += n + 1
                x += n
        R[y // k] += (row[:3].astype('f4') * np.ldexp(1.0, row[3].astype(int) - 136)[None]).T.reshape(w // k, k, 3).mean(1) / k
    return R


def blur(a, r):
    k = np.exp(-.5 * (np.arange(-3 * r, 3 * r + 1) / r) ** 2); k /= k.sum()
    a = np.apply_along_axis(lambda v: np.convolve(np.pad(v, 3 * r, 'wrap'), k, 'valid'), 1, a); return np.apply_along_axis(lambda v: np.convolve(np.pad(v, 3 * r, 'edge'), k, 'valid'), 0, a)


work = pathlib.Path(sys.argv[1]); out = pathlib.Path(sys.argv[2]) if len(sys.argv) > 2 else pathlib.Path(__file__).resolve().parents[2] / 'assets/textures'
sky = np.roll(radiance(next((work / 'haven/sky').glob('*.hdr')), 4)[200:516], -443, 1)      # from the horizon up, with the sun in the middle
light = np.log(sky.mean(-1) + 1e-3); shape = np.clip((light - blur(light, 40)) * 2.5, -1, 1); out.mkdir(parents=True, exist_ok=True)
Image.fromarray(((shape * .5 + .5) * 255).astype('u1')).convert('RGB').save(out / 'clouds.webp', quality=80, method=6); print('clouds.webp')
