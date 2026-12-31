# Pasa lo que salio de Blender a las texturas de la escena. Uso: texturas.py <dir_trabajo> [dia] [noche] [entorno] [calle] [fuego]
import sys, os
import numpy as np, cv2
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); WORK = sys.argv[1]; DO = sys.argv[2:] or ['dia', 'noche', 'entorno', 'calle', 'fuego']; DST = os.path.join(HERE, '..', 'mundos', 'auto'); FUEGO = os.path.join(HERE, '..', 'mundos', 'fuego')
def film(x): return np.clip(x * (2.51 * x + .03) / (x * (2.43 * x + .59) + .14), 0, 1) ** (1 / 2.2)
def save(c, path, q): Image.fromarray((np.clip(c, 0, 1) * 255 + .5).astype(np.uint8)).save(path, quality=q, method=6); print(os.path.basename(path), c.shape, os.path.getsize(path))
def hdr(f): return cv2.imread(f'{WORK}/{f}', cv2.IMREAD_UNCHANGED)[:, :, 2::-1]
EXPO = {'dia': .78, 'noche': 2.0}
for st in ('dia', 'noche'):
    if st in DO: a = np.load(f'{WORK}/horno_{st}.npy')[:, :, :3]; lum = a.mean(2); print(st, 'percentiles', np.round(np.percentile(lum[lum > 1e-5], (5, 50, 95)), 3)); save(film(a * EXPO[st]), f'{DST}/{st}.webp', 80)
    if 'entorno' in DO: a = hdr(f'entorno_{st}.hdr') * EXPO[st]; print('entorno', st, np.round(np.percentile(a, (5, 50, 95, 99)), 3)); save(np.sqrt(np.clip(cv2.resize(a, (256, 128), interpolation=cv2.INTER_AREA) / (7. if st == 'dia' else 1.6), 0, 1)), f'{DST}/entorno-{st}.webp', 88)
if 'calle' in DO:      # lo que se ve por las ventanas, fuera de foco: arboles de dia, luces de noche. Mitad de arriba, dia
    a = cv2.imread(f'{HERE}/cielo/gum_trees.hdr', cv2.IMREAD_UNCHANGED)[:, :, ::-1]; W, H = 1024, 256; el = (1 - (np.arange(H) + .5) / H) - .35; y = np.clip(((np.pi / 2 - el) / np.pi * 512), 0, 511).astype(int); d = a[y] * np.array([1.05, 1., .92]); w = np.clip((.02 - el) / .05, 0, 1)[:, None, None]; d = d * (1 - w) + np.array([.30, .30, .31]) * (.75 + .25 * np.clip(-el, 0, .35)[:, None, None] / .35) * w; d = np.minimum(d, 6)
    k = np.zeros((25, 25), np.float32); cv2.circle(k, (12, 12), 11, 1, -1); k /= k.sum(); d = np.concatenate([d[:, -40:], d, d[:, :40]], 1).astype(np.float32); d = cv2.GaussianBlur(cv2.filter2D(d, -1, k, borderType=cv2.BORDER_REPLICATE), (0, 0), 2)[:, 40:-40]
    rng = np.random.default_rng(5); n = np.zeros((H, W, 3), np.float32) + np.array([.010, .014, .030]) + np.array([.05, .030, .014]) * np.exp(-((el - .02) / .10) ** 2)[:, None, None]
    for _ in range(70):
        x, e = rng.integers(0, W), rng.normal(.05, .07); r = int(rng.integers(5, 13)); c = [(1, .55, .20), (1, .78, .50), (.55, .75, 1), (1, .14, .08)][rng.choice(4, p=[.45, .30, .12, .13])]; m = np.zeros((H, W), np.float32)
        for dx in (-W, 0, W): cv2.circle(m, (int(x + dx), int((.65 - e) * H)), r, 1, -1, cv2.LINE_AA)
        n += cv2.GaussianBlur(m, (0, 0), .8)[:, :, None] * np.array(c) * rng.uniform(.15, .7)
    save(np.vstack([film(d * .9), film(n * .9)]), f'{DST}/calle.webp', 80)
if 'fuego' in DO:      # 48 cuadros en 8 x 6; los ultimos 16 de la simulacion se funden con los primeros para que no se note la vuelta
    f = np.stack([hdr(f'llama/{i:03d}.hdr') for i in range(46, 110)]); a = f[:48].copy()
    for i in range(16): k = (i + .5) / 16; a[i] = f[48 + i] * (1 - k) + f[i] * k
    h, w = a.shape[1:3]; ex = np.clip(np.minimum(np.arange(w), np.arange(w)[::-1]) / 14, 0, 1); X, Y = np.meshgrid((np.arange(w) + .5) / w * 2 - 1, 1 - (np.arange(h) + .5) / h); foot = np.clip((Y - .015 - .10 * np.abs(X / .55) ** 2.5) / .09, 0, 1); foot = foot * foot * (3 - 2 * foot); ey = np.clip(np.arange(h) / 30, 0, 1); a = film(a * ex[None, None, :, None] * ey[None, :, None, None] * foot[None, :, :, None] * .9); a = np.stack([cv2.resize(q[int(h * .11):, int(w * .15):int(w * .85)], (192, 320), interpolation=cv2.INTER_AREA) for q in a]); save(np.vstack([np.hstack(a[r * 8:r * 8 + 8]) for r in range(6)]), f'{FUEGO}/llama.webp', 82)
