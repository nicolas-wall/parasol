# Interior del auto en Blender: modela, hornea la luz (dia y noche) y exporta. Uso: blender -b -P build.py -- <dir_trabajo> [preview] [dia] [noche] [export]
# Unidades: ancho de la imagen de tracking = 1, que en el parasol real es 1 metro. El auto va centrado en el carton entero, que mide 1.3. x derecha, y hacia adentro del auto, z arriba. Se mira desde el capot: el volante queda a la derecha.
import sys, os; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from kit import *
A = sys.argv[sys.argv.index('--') + 1:]; WORK = A[0]; DO = A[1:]; DST = os.path.abspath(os.path.join(HERE, '..', 'mundos', 'auto')); J = lambda f: os.path.join(WORK, f)
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.render.engine = 'CYCLES'; pr = bpy.context.preferences.addons['cycles'].preferences; pr.compute_device_type = 'OPTIX'; pr.get_devices(); [setattr(d, 'use', d.type == 'OPTIX') for d in pr.devices]; sc.cycles.device = 'GPU'
TAN, NEGRO, GRIS = (.285, .118, .046), (.030, .031, .034), (.125, .130, .140)
def base(name, col, rough, metal=0., spec=.5): M[name] = mat(name, col, rough, metal=metal); M[name].node_tree.nodes['Principled BSDF'].inputs['Specular IOR Level'].default_value = spec; n = N(M[name]); n.rough = n.b.inputs['Roughness']; return n
def vary(n, col, k, a=.80, b=1.18, base=None): n.color(n.mix(n.rng(n.noise(k, 5), .30, .70), tuple(c * a for c in col), tuple(min(1, c * b) for c in col)))
def leather(name, col, rough=.42, k=300, st=.55):      # cuero: poro de celdas, arrugas suaves y brillo desparejo
    n = base(name, col, rough); vary(n, col, 7); cell = n.rng(n.voro(k), 0, .22); fold = n.noise(26, 4, .55, dist=.6); n.bump(n.math('ADD', n.math('MULTIPLY', cell, .32), n.math('MULTIPLY', fold, 1.6)), st, .0016); n.link(n.rng(n.noise(12, 4), .3, .7, rough - .08, rough + .12), n.rough)
def plastic(name, col, rough=.55, k=520, st=.30): n = base(name, col, rough); vary(n, col, 6, .88, 1.10); n.bump(n.voro(k, 'F1'), st, .0012); n.link(n.rng(n.noise(9, 4), .3, .7, rough - .06, rough + .08), n.rough)
def cloth(name, col, axis, pleat=0., k=900.):      # tejido: trama cruzada con hilos claros y oscuros; axis = las dos direcciones de la tela
    n = base(name, col, .92, spec=.25); p = n.sep(n.geo.outputs['Position']); u, v = p[axis[0]], p[axis[1]]; a = n.math('SINE', n.math('MULTIPLY', u, k)); b = n.math('SINE', n.math('MULTIPLY', v, k)); w = n.math('MULTIPLY', a, b); th = n.noise(420, 2, .5, n.pos((1, 1, .18))); f = n.math('ADD', n.math('MULTIPLY', w, .22), n.math('MULTIPLY', th, 1.0)); c = n.mix(n.rng(f, .25, .80), tuple(q * .42 for q in col), tuple(min(1, q * 1.9) for q in col)); hgt = n.math('MULTIPLY', w, .35)
    if pleat: g = n.math('ABSOLUTE', n.math('SINE', n.math('MULTIPLY', v, PI / pleat))); g = n.rng(g, 0, .55); c = n.mix(g, (.012, .012, .013), c); hgt = n.math('ADD', hgt, n.math('MULTIPLY', g, 5.))
    n.color(c); n.bump(n.math('ADD', hgt, n.math('MULTIPLY', n.noise(14, 3), 5.)), .55, .0016)
leather('cuero', TAN); leather('cuerito', NEGRO, .45, 340); leather('tablero', (.036, .037, .041), .50, 260, .5); cloth('telaR', GRIS, (0, 2), .078); cloth('telaC', GRIS, (0, 1), .078); cloth('telaF', GRIS, (0, 2));  cloth('cinta', (.040, .041, .045), (1, 2), 0, 1500)
plastic('negro', NEGRO); plastic('gris', (.060, .062, .067), .5); plastic('claro', (.46, .445, .415), .55); plastic('marfil', (.62, .60, .56), .45, 400, .1)
for k in ('forro', 'forroL'): n = base(k, (.64, .62, .58), .95, spec=.15); n.color(n.mix(n.noise(420, 3), (.52, .50, .465), (.76, .74, .70))); n.bump(n.noise(360, 3), .5, .0016)
n = base('puerta', (.030, .031, .034), .55); vary(n, (.030, .031, .034), 8); n.bump(n.voro(330), .4, .0014)
n = base('alfombra', (.030, .031, .034), 1., spec=.1); n.color(n.mix(n.noise(300, 3), (.010, .010, .011), (.085, .087, .093))); n.bump(n.noise(330, 3), 1., .004)
n = base('metal', (.60, .61, .63), .28, 1.); n.link(n.rng(n.noise(60, 4, .6, n.pos((1, 14, 14))), .3, .7, .20, .38), n.rough); base('cromo', (.78, .79, .80), .10, 1.); base('piano', (.006, .006, .007), .07); n = base('goma', (.010, .010, .011), .62, spec=.35); base('espejo', (.55, .60, .62), .03, 1.); base('hilo', (.52, .26, .12), .7); base('hiloG', (.30, .30, .31), .7); base('rojo', (.55, .012, .010), .3); base('hueco', (.003, .003, .003), .9)
n = base('rejilla', NEGRO, .45); p = n.sep(n.geo.outputs['Position']); q = [n.math('SUBTRACT', n.math('FRACT', n.math('MULTIPLY', p[i], 150)), .5) for i in (1, 2)]; n.color(n.mix(n.rng(n.math('SQRT', n.math('ADD', n.math('MULTIPLY', q[0], q[0]), n.math('MULTIPLY', q[1], q[1]))), .26, .34), (.001, .001, .001), (.050, .051, .055)))
M['luz'] = mat('luz', (.8, .8, .78), .3, (1, .80, .52), .0); M['pantalla'] = mat('pantalla', (.01, .01, .01), .1, (.35, .60, 1), .0)
for k in ('forro', 'forroL', 'puerta', 'alfombra', 'tablero'): M[k + '_'] = M[k]      # chapas de una sola cara

P = Part()
def path(m, p, r, seg=10): P.tube(m, p, r, seg)
def rbox(m, size, at, r, rot=(0, 0, 0), puff=0., n_=14, fn=None, part=None):
    """caja de esquinas redondas y caras infladas; fn deforma en coordenadas -1..1"""
    h = Vector(size) / 2; R = Euler(rot).to_matrix(); at = Vector(at)
    for ax in range(3):
        for s in (-1, 1):
            vs = []; u, v = (ax + 1) % 3, (ax + 2) % 3
            for i in range(n_ + 1):
                for j in range(n_ + 1):
                    c = [0, 0, 0]; c[ax] = s; f = lambda t: math.sin((t / n_ * 2 - 1) * PI / 2); c[u] = f(i); c[v] = f(j); q = Vector(c); p = Vector([a * b for a, b in zip(q, h)]); inn = Vector([clamp(p[k], -h[k] + r, h[k] - r) for k in range(3)]); d = p - inn; p = inn + (d.normalized() * r if d.length > 1e-9 else d)
                    w = (1 - q[u] ** 2) * (1 - q[v] ** 2); p[ax] += s * puff * w
                    if fn: p = Vector(fn(p, q))
                    vs.append(at + R @ p)
            k = n_ + 1; (part or P).put(vs, [(i * k + j, (i + 1) * k + j, (i + 1) * k + j + 1, i * k + j + 1) for i in range(n_) for j in range(n_)], m, True)
def rrect(cx, cy, w, h, r, seg=10):
    out = []
    for q, (sx, sy) in enumerate(((1, 1), (-1, 1), (-1, -1), (1, -1))):
        for i in range(seg + 1): a = (q + i / seg) * PI / 2; out.append((cx + sx * (w / 2 - r) + r * math.cos(a), cy + sy * (h / 2 - r) + r * math.sin(a)))
    return out
GLASS = Part(); GLASS.mats = []
def holed(F, m, box, win, r, seal=.008, skew=0.):
    """pared F(u, v) con una ventana de esquinas redondas"""
    (u0, u1, v0, v1), (cx, cy, w, h) = box, win; c = [(u + skew * (v - cy), v) for u, v in rrect(cx, cy, w, h, r, 12)]; k = len(c); out = []
    for u, v in c:
        dx, dy = u - cx, v - cy; t = min(((u1 if dx > 0 else u0) - cx) / dx if abs(dx) > 1e-6 else 9e9, ((v1 if dy > 0 else v0) - cy) / dy if abs(dy) > 1e-6 else 9e9); out.append((cx + dx * t, cy + dy * t))
    corners = [(u1, v1), (u0, v1), (u0, v0), (u1, v0)]
    for g in corners: i = min(range(k), key=lambda i: (out[i][0] - g[0]) ** 2 + (out[i][1] - g[1]) ** 2); out[i] = g
    rows = [[(lerp(a[0], b[0], t), lerp(a[1], b[1], t)) for a, b in zip(c, out)] for t in (0, .25, .5, .75, 1)]
    P.put([F(*q) for row in rows for q in row], [(i * k + j, i * k + (j + 1) % k, (i + 1) * k + (j + 1) % k, (i + 1) * k + j) for i in range(4) for j in range(k)], m + '_', True)
    path('goma', [F(*q) for q in c + c[:1]], seal, 8); GLASS.put([F(cx, cy)] + [F(*q) for q in c], [(0, i + 1, (i + 1) % k + 1) for i in range(k)], 'goma', True)
def sheet(F, m, us, vs): a, b = len(us), len(vs); P.put([F(u, v) for u in us for v in vs], [(i * b + j, (i + 1) * b + j, (i + 1) * b + j + 1, i * b + j + 1) for i in range(a - 1) for j in range(b - 1)], m + '_', True)
lin = lambda a, b, k: [lerp(a, b, i / k) for i in range(k + 1)]

def stitch(m, pts, step=.0125, r=.0013, off=0.):
    """costura: puntadas sueltas a lo largo de un recorrido"""
    pts = [Vector(p) for p in pts]; d = [0.]
    for a, b in zip(pts, pts[1:]): d.append(d[-1] + (b - a).length)
    def at(s):
        for i in range(len(pts) - 1):
            if s <= d[i + 1] or i == len(pts) - 2: return pts[i].lerp(pts[i + 1], (s - d[i]) / max(1e-9, d[i + 1] - d[i]))
    for i in range(int(d[-1] / step)): a, b = at((i + .16) * step), at((i + .84) * step); P.tube(m, [a, b], r * 1.1, 4)
def strap(m, pts, side, w=.047, t=.0022):      # cinta plana
    vs = []; fs = []; k = len(pts)
    for p, s_ in zip(pts, side): p, s_ = Vector(p), Vector(s_).normalized(); vs += [p - s_ * w / 2, p + s_ * w / 2]
    P.put(vs, [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(k - 1)], m, True); [P.tube('goma', [vs[2 * i + e] for i in range(k)], t * .6, 4) for e in (0, 1)]

# ── casco: puertas, ventanas, techo, luneta
BELT, TOP, FLOOR, BACK = -.015, .275, -.52, 1.72; wide = lambda y: 1 - .09 * smooth(.9, BACK, y) - .05 * smooth(.35, 0, y)
def sx(y, z): return wide(y) * (.860 - (.115 * ((z - BELT) / (TOP - BELT)) ** 1.25 if z > BELT else .02 * ((BELT - z) / .5) ** 2))
for s in (-1, 1):
    W_ = lambda y, z: (s * sx(y, z), y, z); S_ = lambda y, z, d=0.: (s * (sx(y, z) - d), y, z); side = PI / 2 * s
    sheet(W_, 'puerta', lin(-.02, BACK, 40), lin(FLOOR, BELT, 16)); holed(W_, 'forroL', (-.02, .90, BELT, TOP), (.475, .128, .66, .205), .045, skew=.25); holed(W_, 'forroL', (.90, BACK, BELT, TOP), (1.20, .128, .42, .200), .05, skew=-.15)
    # borde superior de la puerta: acolchado, con costura doble, y moldura metalica debajo
    path('tablero', [S_(y, BELT - .020, .006) for y in lin(0, 1.62, 30)], .026, 14); [stitch('hilo', [S_(y, BELT - .034 + q, .0315 - abs(q) * .3) for y in lin(.02, 1.55, 40)]) for q in (0, .010)]; path('metal', [S_(y, BELT - .058, .004) for y in lin(.02, 1.58, 30)], .0065, 8)
    path('hueco', [S_(.925, z, .0005) for z in lin(FLOOR, BELT, 8)], .0042, 6)
    for y, L in ((.46, .62), (1.24, .46)):      # panel de cuero, apoyabrazos, manija, levantavidrios y parlante
        rbox('cuero', (.020, L, .098), S_(y, -.128, .008), .009, puff=.007, n_=16); stitch('hilo', [S_(y + q * L / 2 * .94, -.128 + r, .0225 - .004 * abs(q)) for q, r in [(t, .040) for t in lin(-1, 1, 14)]]); stitch('hilo', [S_(y + q * L / 2 * .94, -.168, .0225 - .004 * abs(q)) for q in lin(-1, 1, 14)])
        rbox('cuerito', (.082, L * .86, .044), S_(y - .02, -.212, .040), .019, puff=.004, n_=16); stitch('hilo', [S_(y - .02 + q, -.196, .0815) for q in lin(-L * .37, L * .37, 16)]); rbox('piano', (.050, .115, .008), S_(y - L * .26, -.189, .046), .003, n_=8); [rbox('gris', (.015, .024, .009), S_(y - L * .26 + q, -.184, .040 + .016 * r), .003, (0, .12, 0), n_=6) for q in (-.030, .004) for r in (0, 1)]
        rbox('hueco', (.012, .120, .040), S_(y + L * .20, -.082, .000), .012, n_=8); path('cromo', [S_(y + L * .20 + q, -.082 + .004 * math.cos(q * 26), .012 + .010 * math.cos(q * 26)) for q in lin(-.050, .050, 12)], .0062, 10); rbox('rojo', (.006, .012, .005), S_(y + L * .20 - .075, -.082, .010), .002, n_=4)
        P.x = Matrix.Translation(S_(y + .03, -.345, .004)) @ Euler((0, -side, 0)).to_matrix().to_4x4(); P.lathe('gris', [(.071, .010), (.076, .013), (.083, .010), (.086, 0)], seg=48); P.lathe('rejilla', [(0, .017), (.040, .015), (.071, .010)], seg=48); P.lathe('metal', [(.0835, .0105), (.0850, .0085)], seg=48); P.x = Matrix(); rbox('negro', (.050, L * .8, .075), S_(y - .02, -.470, .022), .014)
    # parante, cinturon y manija del techo
    rbox('claro', (.030, .105, .300), S_(.925, .125, .012), .013, (0, s * -.36, 0), n_=12); strap('cinta', [S_(.905 + .02 * t, lerp(.222, -.40, t), .034 + .018 * math.sin(t * PI)) for t in lin(0, 1, 14)], [(0, 1, 0)] * 15); rbox('negro', (.022, .066, .046), S_(.905, .222, .030), .010, n_=8); rbox('cromo', (.010, .050, .010), S_(.905, .206, .038), .004, n_=6); rbox('negro', (.012, .026, .052), S_(.914, -.06, .052), .005, n_=6)
    path('claro', [(s * q[0], q[1], q[2]) for q in ((.700, .40, .262), (.682, .425, .246), (.672, .47, .238), (.670, .52, .236), (.672, .57, .238), (.682, .615, .246), (.700, .64, .262))], .0098, 12); [rbox('claro', (.022, .034, .018), (s * .700, y, .262), .006, n_=6) for y in (.395, .645)]
def roof(u, y): x = sx(min(y, BACK), TOP); d = smooth(1.40, 1.50, y); return (u * x, y, TOP + .070 * (1 - abs(u) ** 2.6) * (1 - .55 * d))
sheet(roof, 'forro', lin(-1, 1, 36), lin(-.02, 1.50, 28)); LZ_ = lambda v: lerp(1.68, 1.48, clamp((v + .02) / .32))
holed(lambda u, v: (u, LZ_(v), v), 'forro', (-.84, .84, -.03, .33), (0, .150, 1.32, .225), .07, .011); path('goma', [roof(u, .905) for u in lin(-.97, .97, 30)], .0016, 5)
sheet(lambda x, y: (x, y, -.022 + .004 * math.sin(x * 3)), 'alfombra', lin(-.83, .83, 12), lin(1.28, 1.70, 6)); sheet(lambda x, y: (x, y, FLOOR), 'alfombra', lin(-.86, .86, 8), lin(0, 1.4, 8))
rbox('claro', (.190, .120, .024), (0, .50, .336), .012, puff=.002); [rbox('luz', (.058, .044, .010), (s * .048, .50, .324), .005, n_=8) for s in (-1, 1)]; [rbox('gris', (.016, .012, .008), (q, .545, .323), .003, n_=5) for q in (-.03, 0, .03)]
for s in (-1, 1): rbox('forro', (.46, .135, .017), (s * .355, .115, .300), .008, (.12, 0, 0), .003, 18); rbox('claro', (.05, .02, .02), (s * .10, .060, .305), .006, n_=6); path('cromo', [(s * .565, .06, .30), (s * .59, .055, .318)], .005, 8)

# ── asientos: butaca de tela acanalada con laterales de cuero cosido
def seat(x, y, w):
    ln = lambda p: p.y + .10 * (p.z + .22); back = lambda p, q: (p.x * (1 - .16 * smooth(.1, 1, q.z)), ln(p) - .026 * abs(q.x) ** 3 - .018 * math.exp(-((q.z + .45) / .35) ** 2) * (q.y < 0), p.z)
    rbox('telaR', (w * .66, .135, .50), (x, y, -.140), .046, puff=.016, fn=back, n_=26); rbox('cuero', (w * .60, .115, .075), (x, y + .031, .112), .034, (-.06, 0, 0), .006, 18, lambda p, q: (p.x * (1 - .06 * q.z), p.y - .016 * abs(q.x) ** 3, p.z - .012 * q.x ** 2)); stitch('hilo', [(x + q, y - .030 - .014 * abs(q / (w * .30)) ** 3, .082 - .010 * (q / (w * .3)) ** 2) for q in lin(-w * .26, w * .26, 24)])
    for s in (-1, 1):
        bol = lambda p, q, s=s: (p.x - s * .060 * smooth(-.1, 1, q.z) - s * .008 * math.sin(q.z * 2.2), ln(p) - .012 * math.exp(-((q.z + .25) / .5) ** 2), p.z - .035 * smooth(.2, 1, q.x * s) * smooth(.4, 1, q.z)); rbox('cuero', (w * .20, .175, .500), (x + s * w * .400, y - .016, -.145), .046, (0, 0, s * .16), .011, 26, bol)
        edge = lambda z, d=0.: (x + s * (w * .322 + d - .046 * smooth(-.20, .13, z)), y - .101 + .10 * (z + .22) - .010 * math.exp(-((z + .25) / .13) ** 2), z); path('cuerito', [edge(z) for z in lin(-.37, .080, 20)], .0040, 8); stitch('hilo', [edge(z, .0135) for z in lin(-.36, .080, 26)])
        rbox('cuero', (w * .17, .43, .155), (x + s * w * .415, y - .235, -.365), .050, puff=.007, n_=18); stitch('hilo', [(x + s * w * .345, y - .235 + q, -.292) for q in lin(-.19, .15, 18)])
    rbox('marfil', (.003, .030, .018), (x + w * .497, y - .02, -.10), .001, n_=3)
    rbox('telaC', (w * .68, .42, .135), (x, y - .235, -.375), .050, puff=.014, n_=22); rbox('negro', (w * 1.0, .40, .10), (x, y - .20, -.47), .03)
    rbox('cuero', (.250, .092, .140), (x, y + .032, .206), .040, (-.10, 0, 0), .010, 22, lambda p, q: (p.x * (1 - .10 * q.z ** 2 - .05 * q.z), p.y - .014 * q.x ** 2, p.z)); rbox('telaF', (.170, .020, .096), (x, y - .018, .204), .010, (-.10, 0, 0), .005, 14); stitch('hilo', [(x + .090 * math.copysign(min(1, abs(1.35 * math.cos(a))), math.cos(a)), y - .0195 - .10 * (.05 * math.sin(a)), .204 + .053 * math.copysign(min(1, abs(1.35 * math.sin(a))), math.sin(a))) for a in lin(0, 2 * PI, 60)])
    for s in (-1, 1): path('cromo', [(x + s * .055, y + .034, .10), (x + s * .055, y + .036, .165)], .0066, 12); P.x = Matrix.Translation((x + s * .055, y + .033, .148)); P.lathe('negro', [(.006, .006), (.014, .004), (.016, -.004)], seg=20); P.x = Matrix()
seat(-.385, .80, .53); seat(.385, .80, .53)
rbox('telaF', (1.34, .13, .42), (0, 1.26, -.17), .05, (-.12, 0, 0), .012, 34); rbox('cuero', (1.36, .105, .070), (0, 1.285, .040), .030, (-.12, 0, 0), .004, 24); stitch('hilo', [(x, 1.216, .012) for x in lin(-.62, .62, 60)]); [path('cuerito', [(x, 1.19 + .12 * (z + .17), z) for z in lin(-.36, .01, 10)], .0045, 6) for x in (-.23, .23)]
for x in (-.45, 0, .45): rbox('cuero', (.215, .075, .105), (x, 1.31, .112), .034, (-.12, 0, 0), .007, 16); [path('cromo', [(x + s * .045, 1.305, .05), (x + s * .045, 1.31, .08)], .005, 8) for s in (-1, 1)]
rbox('telaC', (1.42, .42, .14), (0, 1.03, -.40), .05, puff=.01, n_=26); [strap('cinta', [(x + .10 * t, 1.205 - .025 * math.sin(t * PI), lerp(.03, -.30, t)) for t in lin(0, 1, 8)], [(1, 0, 0)] * 9, .042) for x in (-.52, .42)]

# ── consola, palanca con fuelle, freno de mano, posavasos
rbox('negro', (.185, .66, .20), (0, .56, -.42), .034, puff=.004, n_=16); rbox('piano', (.135, .30, .010), (0, .46, -.318), .004, n_=8); path('metal', [(q[0], .46 + q[1], -.3165) for q in rrect(0, 0, .137, .302, .012)] + [(.0685, .46, -.3165)], .0022, 6); rbox('cuero', (.165, .26, .055), (0, .80, -.300), .024, puff=.006, n_=16); stitch('hilo', [(x, .80 + q, -.277) for x in (-.062,) for q in lin(-.11, .11, 14)]); stitch('hilo', [(.062, .80 + q, -.277) for q in lin(-.11, .11, 14)])
P.x = Matrix.Translation((0, .390, -.316)); P.lathe('cuerito', [(.052 * (1 - t) + .011 * t + .0028 * math.sin(t * 24), .080 * t) for t in lin(0, 1, 26)], seg=32); P.lathe('metal', [(.0105, .078), (.0105, .100)], seg=20); P.lathe('cuerito', [(.011, .098), (.021, .106), (.0245, .124), (.0235, .142), (.017, .153), (0, .156)], seg=32); P.lathe('metal', [(.0125, .1545), (.0135, .1550), (.012, .1565), (0, .1572)], seg=24); P.lathe('metal', [(.054, 0), (.057, .004), (.054, .006)], seg=36); P.x = Matrix()
for y in (.53, .60): P.x = Matrix.Translation((0, y, -.313)); P.lathe('hueco', [(0, .0008), (.031, .0008)], seg=32); P.lathe('cromo', [(.031, 0), (.0335, .003), (.036, 0)], seg=36); P.x = Matrix()

# ── tablero visto desde el parabrisas: cuero cosido, salidas de aire, visera de instrumentos y pantalla
def dash(x, v): e = abs(x) / .84; y = lerp(.0, .235, v) ; z = -.305 + .030 * math.sin(PI * min(1, v * 1.15)) ** .7 + .020 * math.exp(-((x - .37) / .18) ** 2) * smooth(.25, .8, v) - .012 * e ** 4; return (x, y - .02 * e ** 2, z - (.05 * smooth(.88, 1, v)))
up = lambda x, v, d=0.: Vector(dash(x, v)) + Vector((0, 0, d))
sheet(dash, 'tablero', lin(-.86, .86, 96), lin(0, 1, 26)); sheet(lambda x, z: (x, .235 - .02 * (abs(x) / .84) ** 2, z), 'tablero', lin(-.86, .86, 38), lin(-.52, -.35, 3)); path('hueco', [up(x, .55, -.0012) for x in lin(-.84, .84, 90)], .0028, 6); [stitch('hilo', [up(x, v, .0008) for x in lin(-.82, .82, 110)]) for v in (.505, .595)]
for x0, x1 in ((-.62, -.03), (.03, .62)):      # desempaniador
    rbox('hueco', (x1 - x0, .021, .006), ((x0 + x1) / 2, .040, -.2835), .003, n_=8); path('gris', [(q[0], q[1], -.2805) for q in rrect((x0 + x1) / 2, .040, x1 - x0 + .006, .027, .012)] + [(x1 + .003, .040, -.2805)], .0028, 6); [rbox('gris', (.0030, .021, .006), (x, .040, -.2812), .001, (0, 0, .35), n_=2) for x in np.arange(x0 + .014, x1 - .008, .0150)]; rbox('gris', (x1 - x0 - .01, .0026, .005), ((x0 + x1) / 2, .040, -.2805), .001, n_=3)
for s in (-1, 1): P.x = Matrix.Translation(up(s * .735, .42, .003)); P.lathe('rejilla', [(0, .008), (.030, .006), (.040, .002)], seg=36); P.lathe('metal', [(.040, .001), (.0425, .004), (.045, 0)], seg=40); P.x = Matrix()      # tweeters
P.x = Matrix.Translation((0, .040, -.279)); P.lathe('piano', [(0, .010), (.007, .009), (.012, .004), (.013, 0)], seg=24); P.x = Matrix()
rbox('tablero', (.300, .125, .075), (.37, .190, -.258), .026, (.10, 0, 0), .004, 24, lambda p, q: (p.x * (1 - .10 * smooth(0, 1, q.z)), p.y, p.z + .020 * (1 - q.x ** 2) * smooth(0, 1, q.z))); stitch('hilo', [(.37 + q, .160, -.2215 + .020 * (1 - (q / .15) ** 2) - .0025 + .010 * (abs(q) / .13) ** 6 * -1) for q in lin(-.115, .115, 24)])
rbox('negro', (.205, .016, .074), (0, .222, -.250), .008, (-.10, 0, 0), .002, 14); path('metal', [(q[0], .222 + .10 * q[1] - .006, -.250 + q[1]) for q in rrect(0, 0, .204, .073, .010)] + [(.102, .216, -.250)], .0018, 6)
path('negro', [(.37, .20, -.300), (.37, .285, -.212)], .034, 24)
T_ = Matrix.Translation((.37, .305, -.180)) @ Euler((PI / 2 - .42, 0, 0)).to_matrix().to_4x4(); P.x = T_      # volante
ring = [(.168 * math.cos(a), .164 * math.sin(a), 0) for a in (i / 96 * 2 * PI for i in range(97))]; path('cuerito', ring, .0158, 20); [path('cuero', [(.168 * math.cos(a), .164 * math.sin(a), 0) for a in lin(c - .30, c + .30, 16)], .0170, 18) for c in (.42, PI - .42)]; stitch('hilo', [(.1525 * math.cos(a), .1485 * math.sin(a), .0035) for a in lin(0, 2 * PI, 90)], .0115, .0013); stitch('hilo', [(.168 * math.cos(a), .164 * math.sin(a), -.0163) for a in lin(0, 2 * PI, 90)], .0115, .0012)
for a in (-.05, PI + .05): c, s_ = math.cos(a), math.sin(a); [path('metal', [(.035 * c, .035 * s_ + o, .004), (.09 * c, .09 * s_ + o * .9, .004), (.160 * c, .160 * s_ + o * 1.2, 0)], .0085, 12) for o in (-.013, .013)]; rbox('piano', (.060, .030, .012), (.088 * c, .088 * s_, .004), .005, n_=8)
path('metal', [(0, -.03, .004), (0, -.09, .004), (0, -.158, 0)], .0105, 12)
P.lathe('negro', [(0, .030), (.034, .028), (.052, .016), (.055, -.010), (.050, -.026), (.040, -.034), (0, -.036)], seg=48); P.x = T_ @ Matrix.Translation((0, 0, -.05))
for s in (-1, 1): path('negro', [(s * .03, .012, 0), (s * .10, .030, .004), (s * .152, .044, .010)], .0070, 12); path('gris', [(s * .118, .0345, .0055), (s * .158, .0455, .0105)], .0098, 14)
P.x = Matrix()
# espejo: el vidrio mira al conductor, asi que desde el parabrisas se ve la carcasa, el brazo y la base pegada al vidrio
rbox('piano', (.262, .046, .076), (0, .10, .218), .026, (-.10, 0, 0), .007, 24); path('gris', [(q[0], .1205 - .10 * q[1], .216 + q[1]) for q in rrect(0, 0, .256, .070, .024)] + [(.128, .1205, .216)], .0030, 8); rbox('espejo', (.246, .006, .060), (0, .1225, .216), .004, (-.10, 0, 0)); rbox('negro', (.056, .020, .034), (0, .076, .222), .009, (-.10, 0, 0)); path('negro', [(0, .076, .226), (0, .058, .250), (0, .040, .276)], .0105, 14); rbox('negro', (.078, .030, .070), (0, .030, .292), .013, (-.35, 0, 0), .003)
CAR = P.obj('auto')
g = Part(); g.v, g.f, g.m, g.sm, g.mats, g.col = GLASS.v, GLASS.f, GLASS.m, GLASS.sm, GLASS.mats, GLASS.col; VID = g.obj('vidrio'); VID.hide_render = True
exec(open(os.path.join(HERE, 'cosas.py'), encoding='utf-8').read())      # pato, peces, chorizo, casco: lo que se mueve

# ── luces
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; nt = w.node_tree; bg = nt.nodes['Background']; tc = nt.nodes.new('ShaderNodeTexCoord'); mp = nt.nodes.new('ShaderNodeMapping'); sky = nt.nodes.new('ShaderNodeTexEnvironment'); nt.links.new(tc.outputs['Generated'], mp.inputs[0]); nt.links.new(mp.outputs[0], sky.inputs[0]); hs = nt.nodes.new('ShaderNodeHueSaturation'); hs.inputs['Saturation'].default_value = .55; nt.links.new(sky.outputs[0], hs.inputs['Color']); nt.links.new(hs.outputs[0], bg.inputs[0]); CIELO = {k: bpy.data.images.load(os.path.join(HERE, 'cielo', f)) for k, f in (('dia', 'gum_trees.hdr'), ('noche', 'dikhololo_night.hdr'))}      # Poly Haven, CC0
lamp = lambda n_, kind, col, at, rot=(0, 0, 0), **k: [setattr(l := bpy.data.lights.new(n_, kind), 'color', col), [setattr(l, a, b) for a, b in k.items()], o := bpy.data.objects.new(n_, l), setattr(o, 'location', at), setattr(o, 'rotation_euler', rot), sc.collection.objects.link(o), o][-1]
SOL = lamp('sol', 'SUN', (1, .88, .70), (0, 0, 3), (math.radians(48), 0, math.radians(-34)), energy=9, angle=.012); PLAF = lamp('plafon', 'AREA', (1, .72, .42), (0, .56, .312), (0, 0, 0), energy=2.6, size=.10); FAROL = lamp('farol', 'SPOT', (1, .55, .22), (2.2, .1, 1.6), (0, math.radians(55), 0), energy=90, spot_size=1.2, shadow_soft_size=.05); LUNA = lamp('frente', 'AREA', (.45, .65, 1), (-.5, -1.4, 1.0), (math.radians(58), 0, math.radians(-15)), energy=9, size=1.2)
def light(st):
    d = st == 'dia'; sky.image = CIELO[st]; mp.inputs['Rotation'].default_value = (0, 0, math.radians(100 if d else 0)); bg.inputs[1].default_value = 5.0 if d else .55; SOL.hide_render = not d; PLAF.hide_render = FAROL.hide_render = LUNA.hide_render = d
EXPO = {'dia': 1.0, 'noche': 1.55}; sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Punchy'
if 'preview' in DO:
    c = bpy.data.cameras.new('c'); cam = bpy.data.objects.new('c', c); sc.collection.objects.link(cam); sc.camera = cam; cam.location = (0, -1.75, .10); c.sensor_fit = 'HORIZONTAL'; c.lens = 36 * 1.75 / 1.3; c.shift_y = -.10 / 1.3; cam.rotation_euler = (PI / 2, 0, 0); c.clip_start = 1.7
    sc.render.resolution_x, sc.render.resolution_y = 1300, 600; sc.cycles.samples = 96; sc.cycles.use_denoising = True
    for st in ('dia', 'noche'): light(st); sc.view_settings.exposure = math.log2(EXPO[st]); sc.render.filepath = J(f'auto_{st}.png'); bpy.ops.render.render(write_still=True)

if 'cosas' in DO:      # lamina con todo lo que se mueve, para mirarlo
    CAR.hide_render = True; light('dia'); sc.view_settings.exposure = -.6; floor = Part(); floor.put([(-3, -3, 0), (3, -3, 0), (3, 3, 0), (-3, 3, 0)], [(0, 1, 2, 3)], 'claro'); floor.obj('piso').location = (0, 5, -.001); m_ = M['m']; q = m_.node_tree.nodes.new('ShaderNodeVertexColor'); q.layer_name = 'tint'; m_.node_tree.links.new(q.outputs[0], m_.node_tree.nodes['Principled BSDF'].inputs['Base Color']); m_.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = .3
    for i, o in enumerate(FREE): o.hide_render = False; o.location = (-.36 + (i % 6) * .145, 4.92 + .20 * (i // 6), {'payaso': .05, 'cirujano': .05, 'pino': .15, 'pelota': .034, 'chorizo': .03, 'pan0': .03, 'casco': .02}.get(o.name, .01)); o.rotation_euler = (0, 0, -.6) if o.name in ('pato', 'casco', 'payaso', 'cirujano') else (0, 0, 0)
    c = bpy.data.cameras.new('c'); cam = bpy.data.objects.new('c', c); sc.collection.objects.link(cam); sc.camera = cam; cam.location = (0, 4.0, .55); cam.rotation_euler = (math.radians(64), 0, 0); c.lens = 42; sc.render.resolution_x, sc.render.resolution_y = 1400, 700; sc.cycles.samples = 48; sc.cycles.use_denoising = True; sc.render.filepath = J('cosas.png'); bpy.ops.render.render(write_still=True)
if 'entorno' in DO:      # lo que rodea a los objetos, para sus reflejos
    c = bpy.data.cameras.new('p'); cam = bpy.data.objects.new('p', c); sc.collection.objects.link(cam); sc.camera = cam; c.type = 'PANO'; c.panorama_type = 'EQUIRECTANGULAR'; cam.location = (0, .12, -.10); cam.rotation_euler = (PI / 2, 0, 0); sc.render.resolution_x, sc.render.resolution_y = 512, 256; sc.cycles.samples = 256; sc.cycles.use_denoising = True; sc.view_settings.view_transform = 'Raw'; sc.render.image_settings.file_format = 'HDR'
    for st in ('dia', 'noche'): light(st); sc.render.filepath = J(f'entorno_{st}.hdr'); bpy.ops.render.render(write_still=True)

if {'dia', 'noche', 'export'} & set(DO):
    # solo lleva textura lo que se puede ver desde afuera; el resto queda dando sombra
    me = CAR.data; shell = {i for i, k in enumerate(P.mats) if k.endswith('_')}; mid = Vector((0, .75, -.05)); bm = bmesh.new(); bm.from_mesh(me); weld(bm)
    for f in bm.faces:      # las chapas miran hacia adentro (el tablero, hacia arriba)
        if f.material_index in shell and f.normal.dot((Vector((0, .1, 1)) if P.mats[f.material_index] == 'tablero_' else mid) - f.calc_center_median()) < 0: f.normal_flip()
    bm.to_mesh(me); bm.free(); eyes = [Vector((x, y, z)) for x in (-1.6, 0, 1.6) for z in (-.6, .1, 1.2) for y in (-.7, -2.2)]; hid = [all(p.normal.dot(q - p.center) < 0 for q in eyes) for p in me.polygons]
    from mathutils.bvhtree import BVHTree
    bm = bmesh.new(); bm.from_mesh(me); tree = BVHTree.FromBMesh(bm); spy = [Vector(q) for q in ((0, -1.6, .10), (-.9, -1.3, .15), (.9, -1.3, .15), (0, -1.1, .6), (0, -.7, 0), (-.5, -.5, .15), (.5, -.5, .15), (0, -1, -.35), (-.4, -.7, .5), (.4, -.7, .5))]
    def seen(f):
        c_ = f.calc_center_median(); n_ = f.normal * .0005; pts = [c_ + n_] + [v.co.lerp(c_, .15) + n_ for v in f.verts]
        for q in spy:
            if f.normal.dot(q - c_) > 0:
                for p_ in pts:
                    d = q - p_; D = d.length
                    if tree.ray_cast(p_, d / D, D)[0] is None: return True
        return False
    hid = [h or not seen(f) for h, f in zip(hid, bm.faces)]; bm.free()
    bm = bmesh.new(); bm.from_mesh(me); bm.faces.ensure_lookup_table(); bm2 = bm.copy(); bmesh.ops.delete(bm2, geom=[f for f in bm2.faces if hid[f.index]], context='FACES'); see = bpy.data.meshes.new('ve'); bm2.to_mesh(see); bmesh.ops.delete(bm, geom=[f for f in bm.faces if not hid[f.index]], context='FACES'); bm.to_mesh(me); print('CARAS', len(see.polygons), 'ocultas', sum(hid), flush=True)
    for m_ in CAR.data.materials: see.materials.append(m_)
    VE = bpy.data.objects.new('ve', see); sc.collection.objects.link(VE); bpy.ops.object.select_all(action='DESELECT'); VE.select_set(True); bpy.context.view_layer.objects.active = VE; see.uv_layers.new(name='uv')
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.remove_doubles(threshold=.00002); bpy.ops.mesh.quads_convert_to_tris(); bpy.ops.object.mode_set(mode='OBJECT'); T0 = len(see.polygons); dc = VE.modifiers.new('d', 'DECIMATE'); dc.ratio = min(1, 105000 / T0); dc.use_collapse_triangulate = True; bpy.ops.object.modifier_apply(modifier='d'); print('TRIANGULOS', T0, '->', len(see.polygons), flush=True); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=1.15, island_margin=.0015, area_weight=.3); bpy.ops.uv.average_islands_scale(); bpy.ops.object.mode_set(mode='OBJECT')
    # mas pixeles para lo que se ve de frente y cerca; casi nada para lo tapado
    bm = bmesh.new(); bm.from_mesh(see); bm.faces.ensure_lookup_table(); uv = bm.loops.layers.uv.active; tree = BVHTree.FromBMesh(bm); look = [Vector(q) for q in ((0, -1.75, .10), (-.7, -1.5, .15), (.7, -1.5, .15), (0, -1.3, .55), (0, -.8, 0), (-.35, -.6, .1), (.35, -.6, .1))]; share = np.zeros(len(bm.faces)); dad = list(range(len(bm.faces)))
    for f in bm.faces:
        c_ = f.calc_center_median() + f.normal * .0004
        for q in look:
            d = q - c_; D = d.length; d /= D; k = f.normal.dot(d)
            if k > 0 and tree.ray_cast(c_, d, D)[0] is None: share[f.index] = max(share[f.index], k * (1.75 / (1.75 + c_.y)) ** 2)
    def root(i):
        while dad[i] != i: dad[i] = dad[dad[i]]; i = dad[i]
        return i
    for e_ in bm.edges:
        if len(e_.link_faces) == 2:
            a, b = e_.link_loops; b2 = b.link_loop_next if b.vert != a.vert else b; a2 = a.link_loop_next; b3 = b if b2 is not b else b.link_loop_next
            if (a[uv].uv - b2[uv].uv).length < 1e-6 and (a2[uv].uv - b3[uv].uv).length < 1e-6: dad[root(a.face.index)] = root(b.face.index)
    isl = {}
    for f in bm.faces: isl.setdefault(root(f.index), []).append(f)
    for fs in isl.values():
        ar = np.array([f.calc_area() for f in fs]); sh = share[[f.index for f in fs]]; seen = sh > 0; k = math.sqrt(max((ar * sh)[seen].sum() / ar[seen].sum(), .06)) if seen.any() and ar[seen].sum() > .01 * ar.sum() else .10; c_ = sum((l[uv].uv for f in fs for l in f.loops), Vector((0, 0))) / sum(len(f.loops) for f in fs)
        for f in fs:
            for l in f.loops: l[uv].uv = c_ + (l[uv].uv - c_) * k
    import time; print('ISLAS', len(isl), 'caras que nadie ve', int((share == 0).sum()), flush=True); bm.to_mesh(see); bm.free()
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.pack_islands(rotate=True, scale=True, margin_method='FRACTION', margin=.0009, shape_method='CONCAVE'); bpy.ops.object.mode_set(mode='OBJECT')
    GLOSS = {'piano': 1, 'cromo': 1, 'espejo': 1, 'metal': .75, 'cuero': .22, 'cuerito': .20, 'tablero': .12, 'gris': .12, 'negro': .10, 'claro': .08, 'goma': .06}; gl = np.zeros((len(see.vertices), 4), np.float32); gl[:, 3] = 1
    for f in see.polygons: gl[list(f.vertices), :3] = GLOSS.get(P.mats[f.material_index].rstrip('_'), 0)
    [see.color_attributes.remove(q) for q in list(see.color_attributes)]; q = see.color_attributes.new('brillo', 'FLOAT_COLOR', 'POINT'); q.data.foreach_set('color', gl.ravel()); see.color_attributes.active_color = q
    a = np.empty(len(see.loops) * 2, np.float32); see.uv_layers.active.data.foreach_get('uv', a); np.save(J('uv.npy'), a)
    eye_ = bpy.data.objects.new('ojo', bpy.data.cameras.new('ojo')); eye_.location = (0, -1.75, .10); eye_.rotation_euler = (PI / 2, 0, 0); sc.collection.objects.link(eye_); sc.camera = eye_; sc.render.bake.view_from = 'ACTIVE_CAMERA'      # los brillos se hornean como se ven de frente
    SIZE = int(os.environ.get('LADO', 3072))
    for st in ('dia', 'noche'):
        if st not in DO: continue
        light(st); img = bpy.data.images.new(st, SIZE, SIZE, float_buffer=True); sc.cycles.samples = int(os.environ.get('MUESTRAS', 384)); sc.render.bake.margin = 8
        for m_ in set(see.materials): t = m_.node_tree.nodes.new('ShaderNodeTexImage'); t.image = img; m_.node_tree.nodes.active = t
        import time; t0 = time.time(); bpy.ops.object.bake(type='COMBINED'); print('HORNEADO', st, round(time.time() - t0), 's', flush=True); a = np.empty(SIZE * SIZE * 4, np.float32); img.pixels.foreach_get(a); np.save(J(f'horno_{st}.npy'), a.reshape(SIZE, SIZE, 4)[::-1])
if 'export' in DO:
    # sombra propia de lo que flota
    for o in (CAR, VE, VID, *FREE): o.hide_render = True
    sc.cycles.samples = 64; sc.world.light_settings.distance = .12
    for o in FREE:
        o.hide_render = False; d = o.data; a = d.color_attributes.new('ao', 'FLOAT_COLOR', 'POINT'); d.color_attributes.active_color = a; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.bake(type='AO', target='VERTEX_COLORS'); k = len(d.vertices); x, t = np.empty(k * 4, np.float32), np.empty(k * 4, np.float32); d.color_attributes['ao'].data.foreach_get('color', x); d.color_attributes['tint'].data.foreach_get('color', t); t = t.reshape(-1, 4); t[:, :3] *= .45 + .55 * np.clip(x.reshape(-1, 4)[:, :1], 0, 1); d.color_attributes['tint'].data.foreach_set('color', t.ravel()); d.color_attributes.remove(d.color_attributes['ao']); o.hide_render = True
    for o in (VID,): [o.data.color_attributes.remove(q) for q in list(o.data.color_attributes)]
    for o in (VE, VID, *FREE): o.data.materials.clear(); o.hide_render = False
    bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in (VE, VID, *FREE)]; out = os.path.join(DST, 'auto.glb')
    bpy.ops.export_scene.gltf(filepath=out, use_selection=True, export_format='GLB', export_normals=True, export_materials='NONE', export_yup=True, export_animations=False, export_vertex_color='ACTIVE', export_all_vertex_colors=True, export_active_vertex_color_when_no_material=True, export_draco_mesh_compression_enable=True, export_draco_mesh_compression_level=7, export_draco_position_quantization=13, export_draco_texcoord_quantization=13, export_draco_normal_quantization=8, export_draco_color_quantization=8)
    print('EXPORT', os.path.getsize(out), {o.name: len(o.data.vertices) for o in (VE, VID, *FREE)})
