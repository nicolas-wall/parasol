# Lo que se mueve en los dos mundos: color por vertice; la luz y los reflejos los pone la escena. Lo ejecuta build.py.
M['m'] = mat('m', (.5, .5, .5)); FREE = []
SUN, CORAL, CREAM = (1., .46, .010), (.86, .085, .012), (.80, .76, .66)
def weld(bm): bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=.00002); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)      # las cajas nacen de seis lados sueltos: hay que soldarlas para saber cual es el lado de afuera
def free(name, make): global P; keep = P; P = Part(); make(); o = P.obj(name); P = keep; bm = bmesh.new(); bm.from_mesh(o.data); weld(bm); bm.to_mesh(o.data); bm.free(); o.hide_render = True; FREE.append(o)
def tint(c): P.tint = c
def mixc(a, b, t): return tuple(lerp(p, q, clamp(t)) for p, q in zip(a, b))
def mold(balls, paint, voxel=.0024, soft=10, faces=2600):
    """funde elipsoides en una sola pieza lisa, como de molde; paint(p) da el color de cada punto"""
    bm = bmesh.new()
    for c, r, *rot in balls: bmesh.ops.create_icosphere(bm, subdivisions=4, radius=1, matrix=Matrix.Translation(c) @ (Euler(rot[0]).to_matrix().to_4x4() if rot else Matrix()) @ Matrix.Diagonal((*r, 1)))
    me = bpy.data.meshes.new('t'); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('t', me); sc.collection.objects.link(o); a = o.modifiers.new('r', 'REMESH'); a.mode = 'VOXEL'; a.voxel_size = voxel; b = o.modifiers.new('s', 'SMOOTH'); b.iterations = soft; b.factor = .5; d = o.modifiers.new('d', 'DECIMATE'); bpy.context.view_layer.update(); e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()); d.ratio = min(1, faces / max(1, len(e.data.polygons))); bpy.context.view_layer.update(); e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()); q = e.to_mesh(); vs = [v.co.copy() for v in q.vertices]; fs = [tuple(f.vertices) for f in q.polygons]; e.to_mesh_clear(); bpy.data.objects.remove(o); k = len(P.v)
    P.put(vs, fs, 'm', True); P.col[k:] = [paint(v) for v in vs]
def duck():      # patito de goma, de una pieza
    mold([((-.004, 0, .034), (.058, .041, .033)), ((.022, 0, .040), (.036, .036, .032)), ((-.046, 0, .054), (.021, .017, .016), (0, .75, 0)), ((-.060, 0, .069), (.010, .010, .012), (0, .5, 0)), ((.026, 0, .068), (.021, .022, .020)), ((.030, 0, .091), (.0325, .0315, .0310))] + [((-.008, s * .036, .042), (.031, .010, .019), (s * .12, .30, s * .10)) for s in (-1, 1)] + [((-.030, s * .036, .052), (.013, .007, .010), (0, .6, 0)) for s in (-1, 1)], lambda p: mixc(SUN, (.82, .30, .004), smooth(.030, .0, p.z) * .6), .0022, 5, 4200)
    mold([((.064, 0, .0865), (.016, .0165, .0042), (0, -.10, 0)), ((.062, 0, .0800), (.0125, .0140, .0036), (0, .16, 0)), ((.074, 0, .0885), (.008, .012, .0028), (0, -.35, 0))], lambda p: mixc(CORAL, (.40, .02, .004), smooth(.0840, .0825, abs(p.z - .0832) + .0815) * smooth(.060, .072, p.x)), .0013, 3, 900)
    for s in (-1, 1): tint((.96, .95, .92)); P.x = Matrix.Translation((.0500, s * .0215, .0985)) @ Euler((0, PI / 2 - .12, s * .82)).to_matrix().to_4x4(); [(tint(c), P.lathe('m', [(r * math.cos(a), h + r * .34 * math.sin(a)) for a in lin(0, PI / 2, 7)], seg=28)) for r, h, c in ((.0076, .0008, (.93, .92, .88)), (.0053, .0020, (.004, .004, .005)))]; tint((1, 1, 1)); P.lathe('m', [(.0014, .0036), (.0008, .0042), (0, .0043)], (-.0022, .0014, 0), 12); P.x = Matrix()
def cup():      # vaso de cafe para llevar
    tint((.88, .87, .84)); P.lathe('m', [(0, .003), (.024, .003), (.0245, 0), (.0262, 0), (.0355, .098)], seg=48); tint((.30, .165, .075)); P.lathe('m', [(.0292, .026), (.0302, .026), (.0350, .074), (.0340, .074)], seg=48); tint((.012, .012, .013)); P.lathe('m', [(.0355, .096), (.0390, .0965), (.0395, .0985), (.0385, .1035), (.0365, .1045), (.0350, .114), (.0335, .1155), (.0310, .1145), (.0300, .1115), (0, .1110)], seg=48)
def umbrella():      # paraguas cerrado, con la tela en pliegues y su cinta
    k = 64; prof = [(.004, .0), (.010, .03), (.017, .10), (.022, .18), (.0245, .25), (.022, .30), (.008, .318)]; o = len(P.v); P.put([(r * (1 + .22 * math.cos(8 * a + z * 14)) * math.cos(a), r * (1 + .22 * math.cos(8 * a + z * 14)) * math.sin(a), z) for r, z in prof for a in (i / k * 2 * PI for i in range(k))], [(j * k + i, j * k + (i + 1) % k, (j + 1) * k + (i + 1) % k, (j + 1) * k + i) for j in range(len(prof) - 1) for i in range(k)], 'm', True); P.col[o:] = [mixc((.004, .010, .035), (.018, .040, .11), .5 + .5 * math.cos(8 * i / k * 2 * PI + z * 14)) for r, z in prof for i in range(k)]
    tint((.02, .04, .11)); P.lathe('m', [(.026, .19), (.0275, .192), (.0278, .206), (.0263, .208)], seg=40); tint((.45, .46, .48)); path('m', [(0, 0, -.035), (0, 0, .40)], .0034, 12); tint((.13, .045, .014)); path('m', [(0, 0, .385), (0, 0, .43)] + [(.022 - .022 * math.cos(a), 0, .43 + .022 * math.sin(a)) for a in lin(.2, PI + .5, 16)], .0075, 14)
def ball():      # pelota de tenis
    o = len(P.v); P.lathe('m', [(.033 * math.sin(a), -.033 * math.cos(a)) for a in lin(0, PI, 28)], seg=48); P.col[o:] = [mixc((.42, .56, .03), (.70, .82, .10), .5 + .9 * noise.noise(Vector(v) * 190)) for v in P.v[o:]]; tint((.82, .82, .76)); path('m', [(.0333 * math.cos(a) * math.cos(b), .0333 * math.sin(a) * math.cos(b), .0333 * math.sin(b)) for a in lin(0, 2 * PI, 90) for b in (.55 * math.sin(2 * a),)], .0013, 8)
def pine():
    q = [(0, .0), (.030, -.040), (.019, -.040), (.044, -.076), (.029, -.076), (.056, -.118), (.012, -.118), (.012, -.140)]; q = q + [(-x, z) for x, z in q[::-1][:-1]]; k = len(q); tint((.010, .13, .055)); P.put([(x, y, z) for y in (-.0012, .0012) for x, z in q], [tuple(range(k)), tuple(range(2 * k - 1, k - 1, -1))] + [(i, (i + 1) % k, k + (i + 1) % k, k + i) for i in range(k)], 'm'); tint(CREAM); [rbox('m', (w, .0030, h), (0, 0, z), .0004, n_=2) for w, h, z in ((.036, .010, -.066), (.050, .005, -.096), (.034, .004, -.106))]; tint((.75, .74, .70)); path('m', [(0, 0, -.004), (0, 0, .055)], .0009, 6)
def bezier(t): return Vector((lerp(-.038, .038, t), 0, .004 * (1 - t) ** 2 - .024 * t * (1 - t) + .004 * t * t))
def chorizo():      # tripa brillante, con grasa, marcas de la parrilla y las puntas atadas
    L, k = 60, 36; o = len(P.v); vs = []; cs = []
    for i in range(L + 1):
        t = i / L; c = bezier(t); r = .0145 * (1 - abs(2 * t - 1) ** 7) ** .55 + .0012
        for j in range(k):
            a = j / k * 2 * PI; p = c + Vector((0, math.cos(a), math.sin(a))) * r; n_ = noise.noise(p * 95); r2 = r * (1 + .050 * n_ + .020 * noise.noise(p * 260)); p = c + Vector((0, math.cos(a), math.sin(a))) * r2; vs.append(p); f = noise.noise(p * 330 + Vector((3, 0, 0))); col = mixc((.21, .026, .008), (.40, .060, .014), .5 + n_); col = mixc(col, (.60, .24, .10), smooth(.28, .48, f) * .55); u = (c.x + .35 * p.y) / .0135; m_ = abs(u - round(u)); col = mixc(col, (.016, .007, .005), smooth(.20, .08, m_) * smooth(-.1, .6, abs(math.sin(a))) * .88); cs.append(mixc(col, (.05, .012, .006), smooth(.92, 1, abs(2 * t - 1))))
    P.put(vs, [(i * k + j, i * k + (j + 1) % k, (i + 1) * k + (j + 1) % k, (i + 1) * k + j) for i in range(L) for j in range(k)], 'm', True); P.col[o:] = cs
    for s in (-1, 1): e_ = bezier(.5 + s * .5); tint((.10, .022, .010)); path('m', [e_ + Vector((s * q, 0, .3 * q + .004 * math.sin(q * 300))) for q in lin(-.002, .012, 6)], .0022, 10); tint((.55, .44, .28)); path('m', [e_ + Vector((s * .0022, .0032 * math.cos(a), .0032 * math.sin(a) + .0005)) for a in lin(0, 2 * PI, 12)], .0008, 6)
def bread(top):      # media flauta: corteza dorada y desigual, miga con agujeros
    def make():
        A, B, H_ = .064, .031, (.029 if top else -.021); L, k = 26, 64; o = len(P.v); vs = []; cs = []
        for i in range(L + 1):
            e_ = i / L * PI / 2
            for j in range(k):
                a = j / k * 2 * PI; x = math.copysign(abs(math.cos(a)) ** .80, math.cos(a)) * math.cos(e_) ** .75; y = math.sin(a) * math.cos(e_) ** .75; z = math.sin(e_); p = Vector((A * x, B * y, H_ * z)); n_ = noise.noise(p * 60); cut = top * smooth(.0045, .0, abs(p.y - .10 * p.x - .002 * math.sin(p.x * 130))) * smooth(1, .72, abs(x)) * smooth(.5, .9, z); p *= 1 + .030 * n_; p.z -= .0035 * cut; vs.append(p); c = mixc((.62, .33, .10), (.36, .125, .022), smooth(.05, .95, z) + .45 * n_); c = mixc(c, (.78, .62, .36), smooth(.10, .0, z) * .8); cs.append(mixc(c, (.80, .60, .32), cut * .85))
        P.put(vs, [(i * k + j, i * k + (j + 1) % k, (i + 1) * k + (j + 1) % k, (i + 1) * k + j) for i in range(L) for j in range(k)], 'm', True); P.col[o:] = cs; o = len(P.v); vs = []; cs = []
        for i in range(13):
            for j in range(k): a = j / k * 2 * PI; q = i / 12; p = Vector((A * .985 * q * math.copysign(abs(math.cos(a)) ** .8, math.cos(a)), B * .985 * q * math.sin(a), 0)); h = noise.noise(p * 260); p.z = .0010 * h * (q < 1); vs.append(p); cs.append(mixc((.86, .74, .50), (.55, .38, .18), smooth(.15, .55, -h) * .7 + smooth(.9, 1, q) * .5))
        P.put(vs, [(i * k + j, i * k + (j + 1) % k, (i + 1) * k + (j + 1) % k, (i + 1) * k + j) for i in range(12) for j in range(k)], 'm', True); P.col[o:] = cs
    return make
def helmet():      # casco de bombero: cupula con nervios, ala mas larga atras y escudo adelante
    red, gold = (.50, .010, .012), (.86, .46, .055); k = 72; o = len(P.v); prof = [(.0530, -.0035), (.0535, -.0015), (.0520, .0005), (.0425, .0035), (.0385, .0055)] + [(.0378 * math.cos(a), .0055 + .0290 * math.sin(a)) for a in lin(.06, PI / 2, 14)]; vs = []
    for r, z in prof:
        for j in range(k): a = j / k * 2 * PI; w = smooth(.038, .053, r); back = smooth(.2, 1, -math.cos(a)); rr = r * (1 + .26 * w * back) * (1 + .030 * smooth(.012, .030, z) * smooth(.80, 1, abs(math.cos(a * 4))) * (r > .006)); vs.append((rr * math.cos(a) * 1.10, rr * math.sin(a) * .98, z - .012 * w * back))
    tint(red); P.put(vs, [(i * k + j, i * k + (j + 1) % k, (i + 1) * k + (j + 1) % k, (i + 1) * k + j) for i in range(len(prof) - 1) for j in range(k)], 'm', True); tint((.012, .012, .013)); path('m', [(.0400 * math.cos(a) * 1.10, .0400 * math.sin(a) * .98, .0062) for a in lin(0, 2 * PI, 50)], .0024, 10)
    tint(red); rbox('m', (.066, .0065, .013), (-.003, 0, .0330), .003, n_=12, fn=lambda p, q: (p.x, p.y, p.z - .012 * q.x ** 2)); P.x = Matrix.Translation((.0425, 0, .0190)) @ Euler((0, 1.28, 0)).to_matrix().to_4x4(); tint(gold); P.lathe('m', [(.0165, 0), (.0165, .0022), (.0150, .0034), (.0132, .0026), (0, .0026)], seg=6); tint(red); P.lathe('m', [(0, .0036), (.0075, .0036), (.0085, .0026)], seg=24); tint((.92, .90, .84)); [rbox('m', q, (0, 0, .0040), .0004, n_=2) for q in ((.0100, .0026, .0010), (.0026, .0100, .0010))]; P.x = Matrix()
def fins(shapes, col):      # aletas con rayos: finas, con el borde ondulado
    for q in shapes:
        c = Vector((sum(a for a, b in q) / len(q), sum(b for a, b in q) / len(q))); n_ = 60; edge = []; d = [0]; ring = [Vector(v) for v in q] + [Vector(q[0])]
        for a, b in zip(ring, ring[1:]): d.append(d[-1] + (b - a).length)
        for i in range(n_): s = i / n_ * d[-1]; j = max(k for k in range(len(q)) if d[k] <= s); edge.append(ring[j].lerp(ring[j + 1], (s - d[j]) / max(1e-9, d[j + 1] - d[j])))
        for _ in range(2): edge = [(edge[i - 1] + edge[i] * 2 + edge[(i + 1) % n_]) / 4 for i in range(n_)]
        for s in (-1, 1):
            o = len(P.v); vs = []; cs = []
            for r in (0, .5, .85, 1):
                for i, e_ in enumerate(edge): p = c.lerp(e_, r); vs.append((p.x, s * .0012 * (1 - r), p.y)); cs.append(mixc(mixc(col, (.95, .92, .80), .25 * (i % 2)), (.01, .01, .015), smooth(.86, 1, r) * .85))
            P.put(vs, [(j * n_ + i, j * n_ + (i + 1) % n_, (j + 1) * n_ + (i + 1) % n_, (j + 1) * n_ + i) for j in range(3) for i in range(n_)], 'm', True); P.col[o:] = cs
def body(R, wide_, tall, color, L=72, k=44):      # cuerpo de pez, mira a +x; color(t de cabeza a cola, altura -1..1)
    o = len(P.v); vs = []; cs = []
    cap = lambda t: math.sqrt(1 - (1 - min(1, t / .10)) ** 2)      # trompa redonda
    for i in range(L + 1):
        t = (i / L) ** 1.35
        for j in range(k): a = j / k * 2 * PI; p = Vector((.055 - .105 * t, wide_ * R(t) * cap(t) * math.cos(a), tall * R(t) * cap(t) * math.sin(a))); vs.append(p); c = color(t, math.sin(a)); sc_ = .5 + .5 * math.sin(p.x * 1500 + (j % 2) * PI) * smooth(.22, .34, t); c = mixc(c, tuple(q * .55 for q in c), sc_ * .35); g = smooth(.012, .0, abs(t - .235 - .05 * (1 - math.sin(a) ** 2))) * smooth(.95, .5, abs(math.sin(a))); c = mixc(c, tuple(q * .25 for q in c), g * .8); cs.append(mixc(c, tuple(min(1, q * 1.25 + .10) for q in c), smooth(-.1, -1, math.sin(a)) * .5))
    P.put(vs, [(i * k + j, i * k + (j + 1) % k, (i + 1) * k + (j + 1) % k, (i + 1) * k + j) for i in range(L) for j in range(k)], 'm', True); P.col[o:] = cs
def eyes(x, y, z):
    for s in (-1, 1):
        for r, d, c in ((.0052, 0, (.75, .42, .06)), (.0034, .0011, (.003, .003, .004)), (.0010, .0032, (1, 1, 1))): tint(c); P.x = Matrix.Translation((x + (.001 if d > .003 else 0), s * (y - .0012 + d), z + (.0012 if d > .003 else 0))) @ Euler((-s * PI / 2, 0, -s * .25)).to_matrix().to_4x4(); P.lathe('m', [(r * math.cos(a), .0021 * math.sin(a)) for a in lin(0, PI / 2, 6)], seg=20); P.x = Matrix()
BLACK = (.005, .006, .010)
def clown():      # pez payaso: naranja con tres franjas blancas de borde negro
    R = lambda t: .021 * math.sin(PI * clamp(t * .93 + .06) ** .72) ** .85
    def color(t, v): d = min(abs(t - c + .03 * v * v) - h for c, h in ((.31, .045), (.60, .045), (.90, .028))); return CREAM if d < 0 else BLACK if d < .024 else mixc((.92, .135, .006), (1, .30, .02), .5 - .5 * v)
    body(R, .66, 1.12, color); fins([[(-.046, .004), (-.064, .020), (-.080, .022), (-.084, .0), (-.080, -.022), (-.064, -.020), (-.046, -.004)], [(.022, .017), (.008, .034), (-.008, .028), (-.022, .031), (-.034, .012)], [(.004, -.018), (-.010, -.034), (-.026, -.013)]], (.95, .20, .012)); eyes(.037, .0104, .005)
def tang():      # pez cirujano azul: alto y chato, dibujo negro en el lomo, cola amarilla
    R = lambda t: .021 * math.sin(PI * clamp(t * .92 + .07) ** .80) ** .75
    def color(t, v): d = ((t - .60) / .37) ** 2 + ((v - .22) / .62) ** 2; return BLACK if .22 < d < 1 and not (t < .5 and v < .1) else mixc((.010, .085, .62), (.03, .20, .85), .5 - .5 * v)
    body(R, .46, 1.62, color); fins([[(-.044, .005), (-.060, .014), (-.086, .030), (-.076, .0), (-.086, -.030), (-.060, -.014), (-.044, -.005)]], (.95, .56, .012)); fins([[(.030, .022), (.012, .042), (-.020, .042), (-.042, .022), (-.040, .008)], [(.016, -.028), (-.004, -.042), (-.028, -.038), (-.042, -.020), (-.038, -.008)]], (.010, .06, .52)); eyes(.036, .0076, .008)
for a in (('pato', duck), ('vaso', cup), ('paraguas', umbrella), ('pelota', ball), ('pino', pine), ('payaso', clown), ('cirujano', tang), ('chorizo', chorizo), ('pan0', bread(0)), ('pan1', bread(1)), ('casco', helmet)): free(*a)

