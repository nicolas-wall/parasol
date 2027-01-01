# Arte del parasol "Acá adentro está todo bien": cartón de 1300 x 600 mm. Los primeros 1000 x 600 son la imagen que sigue la cámara (y donde se abre el auto); la columna de la derecha lleva marca y QR y queda siempre a la vista.
# Tambien saca la tela de los asientos y los carteles que usa la escena. Uso: arte.py <dir_trabajo>. Necesita Chrome y conexion (tipografia de Google Fonts).
# Tres cartones con el mismo troquel: "auto" (agua), "fuego" y "lavado" (raspadita). "auto" y "fuego" son para la aseguradora y "lavado" para un lavadero, con su propio QR (?c=lavado). Las marcas se cambian aca abajo.
import sys, os, re, math, random, subprocess, pathlib, base64
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); WORK = os.path.abspath(sys.argv[1]); MUNDOS = os.path.abspath(os.path.join(HERE, '..', 'mundos')); DST = os.path.join(MUNDOS, 'auto'); os.makedirs(DST, exist_ok=True); os.makedirs(WORK, exist_ok=True)
MARCA, MAGENTA, PLUM, FUEGO = 'Sancor Seguros', '#BE0064', '#3B0722', '#FF7A1A'
LAVADERO, AZUL = ('Tu', 'lavadero'), '#0B63C5'      # cliente de la raspadita: dos renglones, y su color. Es un nombre de muestra
NAVY, CORAL, SUN, CREAM, AQUA = '#0C2238', '#FF4F2E', '#FFC021', '#FFF3DC', '#19B5B0'
CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe'
FONT = '<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wdth,wght@12..96,75..100,400..800&family=Gochi+Hand&display=block" rel="stylesheet">'
CSS = "*{margin:0}svg{display:block}text{font-family:'Bricolage Grotesque';font-weight:800;font-stretch:75%}"

def chrome(html, out, w, h, scale=1, alpha=False):
    src = os.path.join(WORK, pathlib.Path(out).stem + '.html'); open(src, 'w', encoding='utf-8').write(html); url = pathlib.Path(src).as_uri(); base = [CHROME, '--headless=new', '--disable-gpu', '--hide-scrollbars', '--virtual-time-budget=9000', f'--user-data-dir={WORK}/perfil']
    kind = [f'--print-to-pdf={out}', '--no-pdf-header-footer'] if out.endswith('.pdf') else [f'--screenshot={out}', f'--window-size={w},{h}', f'--force-device-scale-factor={scale}'] + (['--default-background-color=00000000'] if alpha else [])
    subprocess.run(base + kind + [url], check=True, capture_output=True); print(out, os.path.getsize(out))
page = lambda body, extra='': f'<!DOCTYPE html><meta charset="utf-8">{FONT}<style>{CSS}{extra}</style>{body}'

# ── tela de asiento de colectivo: figuras sueltas, ninguna igual a otra. Es lo que mas agarra el rastreador
def tela(rng, w, h, n, wrap=False, big=1.):
    pts = []; out = []; tries = 0
    while len(pts) < n and tries < 60000:
        tries += 1; x, y, r = rng.uniform(0, w), rng.uniform(0, h), rng.choice((13, 17, 22, 28)) * big
        dist = lambda a, b, c: math.hypot(min(abs(a - x), w - abs(a - x)) if wrap else a - x, min(abs(b - y), h - abs(b - y)) if wrap else b - y) > (c + r) * .93
        if all(dist(*p) for p in pts): pts.append((x, y, r))
    for i, (x, y, r) in enumerate(pts):
        c = rng.choice((CREAM, CREAM, CORAL, SUN, AQUA)); a = rng.uniform(0, 360); s = r / 20; k = rng.randrange(7); t = 5.5
        g = {0: f'<path d="M-19 0q5-14 10 0t10 0 10 0 8-4" fill="none" stroke="{c}" stroke-width="{t}" stroke-linecap="round"/>', 1: f'<path d="M-15 11L0-16 16 12z" fill="{c}"/>', 2: f'<circle r="11" fill="none" stroke="{c}" stroke-width="{t}"/>', 3: f'<path d="M-16-8H14M-10 1H18M-16 10H6" stroke="{c}" stroke-width="{t}"/>',
             4: f'<path d="M-14 0H14M0-14V14" stroke="{c}" stroke-width="{t + 1}"/>', 5: f'<path d="M-15 6A15 15 0 0 1 15 6z" fill="{c}"/>', 6: f'<path d="M-17 9L-8-9 1 9 10-9 18 7" fill="none" stroke="{c}" stroke-width="{t}" stroke-linejoin="round"/>'}[k]
        for dx in ((-w, 0, w) if wrap else (0,)):
            for dy in ((-h, 0, h) if wrap else (0,)):
                if not wrap or (-40 * big < x + dx < w + 40 * big and -40 * big < y + dy < h + 40 * big): out.append(f'<g transform="translate({x + dx:.1f} {y + dy:.1f}) rotate({a:.0f}) scale({s:.2f})">{g}</g>')
    return ''.join(out)

def pato(x, y, k, flip=1): return f'''<g transform="translate({x} {y}) scale({k * flip} {k})" stroke="{NAVY}" stroke-width="5" stroke-linejoin="round"><path d="M-52-14C-70-30-66-40-56-38-40-34-30-30-14-32-30-50-26-84 4-86 32-87 44-62 34-42 54-30 54 0 26 8H-26C-50 6-58-4-52-14z" fill="{SUN}"/><path d="M32-66c14-6 26-4 30 2-6 8-18 12-30 8z" fill="{CORAL}"/><circle cx="14" cy="-64" r="5" fill="{NAVY}" stroke="none"/><path d="M-32-14c12 10 32 8 38-8" fill="none"/></g>'''
def pino(x, y, k, rot): return f'''<g transform="translate({x} {y}) rotate({rot}) scale({k})" stroke="{NAVY}" stroke-width="5" stroke-linejoin="round"><path d="M0-96V0" fill="none" stroke-width="4"/><path d="M0-6L30 34H18L44 72H28L56 114H12V136H-12V114H-56L-28 72H-44L-18 34H-30z" fill="{AQUA}"/><circle cy="10" r="5" fill="{CREAM}"/><path d="M-22 96H22M-14 60H16" stroke="{CREAM}" stroke-width="6"/></g>'''
def simbolo(tinta, fondo):      # isotipo, en unidades de su radio (100)
    return f'<circle r="100" fill="{tinta}"/><path d="M.5-80L29.4-16.2H101V-7.6H-31.5zM.5 77.7L-29.4 17.8H-101V10.7H32.5z" fill="{fondo}"/><circle r="112" fill="none" stroke="{fondo}" stroke-width="24"/>'
def logo(x, y, ancho, tinta='#fff', fondo=MAGENTA):
    t = lambda w, by: f'<text x="545" y="{by}" font-size="230" textLength="{1690 - 545}" style="font-family:Verdana;font-weight:700;font-stretch:normal" fill="{tinta}">{w}</text>'
    return f'<g transform="translate({x} {y}) scale({ancho / 1650}) translate(-42 -42)"><g transform="translate(240 242) scale(1.97)">{simbolo(tinta, fondo)}</g>{t("SANCOR", 213)}{t("SEGUROS", 438)}</g>'

def logo_lavadero(x, y, ancho, tinta='#fff', fondo=AZUL):      # una gota con brillo y el nombre
    return f'<g transform="translate({x} {y})"><path d="M34-6C48 16 62 30 62 48A28 28 0 0 1 6 48C6 30 20 16 34-6z" fill="{tinta}"/><path d="M19 48A15 15 0 0 0 34 63" fill="none" stroke="{fondo}" stroke-width="7" stroke-linecap="round"/><text x="78" y="28" font-size="46" fill="{tinta}">{LAVADERO[0]}</text><text x="78" y="72" font-size="50" fill="{tinta}">{LAVADERO[1]}</text></g>'

def asiento(cx, top, w, seed, tilt):
    r = random.Random(seed); h = 640 - top; L, R = cx - w / 2, cx + w / 2; hw = w * .27; clip = f'as{seed}'
    back = f'M{L + 34} {top + 118}Q{L + 40} {top + 82} {L + 84} {top + 80}H{R - 84}Q{R - 40} {top + 82} {R - 34} {top + 118}Q{R - 6} {top + 230} {R + 4} 660H{L - 4}Q{L + 6} {top + 230} {L + 34} {top + 118}z'
    head = f'M{cx - hw} {top + 14}Q{cx - hw + 4} {top - 22} {cx - hw + 42} {top - 24}H{cx + hw - 42}Q{cx + hw - 4} {top - 22} {cx + hw} {top + 14}L{cx + hw + 7} {top + 46}Q{cx + hw + 4} {top + 66} {cx + hw - 20} {top + 66}H{cx - hw + 20}Q{cx - hw - 4} {top + 66} {cx - hw - 7} {top + 46}z'
    return f'''<g transform="rotate({tilt} {cx} 600)"><clipPath id="{clip}"><path d="{back}"/><path d="{head}"/></clipPath><path d="M{cx - 40} {top + 50}V{top + 96}M{cx + 40} {top + 50}V{top + 96}" stroke="{NAVY}" stroke-width="22"/><path d="M{cx - 40} {top + 60}V{top + 90}M{cx + 40} {top + 60}V{top + 90}" stroke="{CREAM}" stroke-width="9"/>
      <path d="{back}" fill="{NAVY}" stroke="{NAVY}" stroke-width="16"/><path d="{head}" fill="{NAVY}" stroke="{NAVY}" stroke-width="16"/><g clip-path="url(#{clip})"><g transform="translate({L - 10} {top - 30})">{tela(r, w + 20, h + 40, 150)}</g>
      <path d="M{L - 10} {top + 60}H{L + 62}Q{L + 40} {top + 260} {L + 58} 660H{L - 20}zM{R + 10} {top + 60}H{R - 62}Q{R - 40} {top + 260} {R - 58} 660H{R + 20}z" fill="{CORAL}" stroke="{NAVY}" stroke-width="9"/></g></g>'''

# ── troquel, en mm: cuatro panios de 325, muesca para el espejo, cuatro manijas y puntas redondeadas. Los mismos numeros estan en js/parasol.js (HOLES)
PLIEGUES, MANIJAS = (325, 650, 975), (150, 460, 840, 1150)
MUESCA = 'M572 -6V0Q590 0 590 22A60 60 0 0 0 710 22Q710 0 728 0V-6z'
calado = lambda st: f'<g {st}><path d="{MUESCA}"/>' + ''.join(f'<rect x="{x - 50}" y="38" width="100" height="26" rx="13"/>' for x in MANIJAS) + '</g>'
puntas = f'<path d="M0 0H50A50 50 0 0 0 0 50zM1300 0V50A50 50 0 0 0 1250 0zM1300 600H1250A50 50 0 0 0 1300 550zM0 600V550A50 50 0 0 0 50 600z" fill="{NAVY}"/>'
def huecos(tinta, columna): a, b = puntas.split('M1300 0V50', 1); b, c = b.split('M0 600V550', 1); return calado(f'fill="{tinta}"') + (a + '"/>').replace('"/>', f'" fill="{tinta}"/>') + f'<path d="M1300 0V50{b}" fill="{columna}"/><path d="M0 600V550{c}'.replace(NAVY, tinta)      # lo que se corta lleva el color de al lado
CORTE = '<path d="M50 0H572Q590 0 590 22A60 60 0 0 0 710 22Q710 0 728 0H1250A50 50 0 0 1 1300 50V550A50 50 0 0 1 1250 600H50A50 50 0 0 1 0 550V50A50 50 0 0 1 50 0z" fill="none" stroke="#E6007E" stroke-width="1.5"/>' + ''.join(f'<rect x="{x - 50}" y="38" width="100" height="26" rx="13" fill="none" stroke="#E6007E" stroke-width="1.5"/>' for x in MANIJAS)
TROQUEL = CORTE + ''.join(f'<path d="M{x} {82 if x == 650 else 0}V600" stroke="#009FE3" stroke-width="1.5" stroke-dasharray="12 8"/>' for x in PLIEGUES)

def ilustracion():
    r = random.Random(8); rays = ''; a = -8
    while a < 190:      # rayos de sol de anchos distintos, desde una esquina
        w = r.uniform(3, 9); p = lambda d: (1090 + 1700 * math.cos(math.radians(180 - d + 28)), -120 + 1700 * math.sin(math.radians(180 - d + 28))); (x0, y0), (x1, y1) = p(a), p(a + w); rays += f'<path d="M1090-120L{x0:.0f} {y0:.0f} {x1:.0f} {y1:.0f}z"/>'; a += w + r.uniform(4, 11)
    wheel = f'''<g transform="translate(772 468) rotate(-9)"><ellipse rx="132" ry="118" fill="none" stroke="{NAVY}" stroke-width="42"/><ellipse rx="132" ry="118" fill="none" stroke="{CREAM}" stroke-width="22"/><g stroke="{NAVY}" stroke-width="7">{''.join(f'<path d="M0-108V-129" transform="rotate({q}) scale(1.03 1)"/>' for q in (-64, -52, -40, 38, 50, 62, 74))}</g><path d="M-126 6Q-60-20-46-30H46Q60-20 126 6L120 34Q60 24 44 44L30 112H-30L-44 44Q-60 24-120 34z" fill="{SUN}" stroke="{NAVY}" stroke-width="10" stroke-linejoin="round"/><circle r="27" cy="8" fill="{NAVY}"/><circle r="15" cy="8" fill="none" stroke="{CREAM}" stroke-width="6"/></g>'''
    cup = f'<g transform="translate(486 508) rotate(3)" stroke="{NAVY}" stroke-width="7" stroke-linejoin="round"><path d="M-34-62H34L25 34H-25z" fill="{CREAM}"/><path d="M-31-28H31L28 8H-28z" fill="{CORAL}"/><path d="M-40-76H40V-60H-40z" fill="{AQUA}"/><path d="M-10-94q-14-14 0-26t0-26M14-94q-14-14 0-26" fill="none" stroke-linecap="round"/></g>'
    dash = f'''<path d="M-10 556Q250 510 480 530T1010 540V610H-10z" fill="{AQUA}" stroke="{NAVY}" stroke-width="12"/><path d="M40 566Q90 556 150 551L154 566Q96 571 44 581zM196 547Q240 542 296 540L298 555Q246 557 200 562z" fill="{NAVY}"/><g stroke="{CREAM}" stroke-width="4" stroke-dasharray="13 9" fill="none"><path d="M-10 592Q250 556 480 574T1010 584"/></g><path d="M560 556h86l-7 24h-74z" fill="{CREAM}" stroke="{NAVY}" stroke-width="7" stroke-linejoin="round"/><path d="M574 566h44M573 573h28" stroke="{NAVY}" stroke-width="3.5"/>'''
    gota = f'<g stroke="{NAVY}" stroke-width="6" stroke-linejoin="round"><path d="M0 452Q34 446 46 466T50 520Q50 538 38 538T27 520 14 494 0 498z" fill="#4FC3F7"/><path d="M38 556q-17 24-1 33 17 3 15-13-2-9-14-20z" fill="#4FC3F7"/></g>'
    return f'''<rect width="1000" height="600" fill="{SUN}"/><g fill="#FFD766">{rays}</g>
      <path d="M46 40Q500 8 954 40 976 200 986 420H14Q24 200 46 40z" fill="{CREAM}" stroke="{NAVY}" stroke-width="14"/><path d="M22 352Q500 326 978 352L986 430H14z" fill="{CORAL}" stroke="{NAVY}" stroke-width="10"/>
      {asiento(262, 356, 370, 3, -1.5)}{asiento(748, 344, 372, 5, 1.2)}{pino(838, 152, .92, 5)}
      <g fill="{NAVY}"><text x="76" y="183" font-size="151" letter-spacing="-3">Acá adentro</text><text x="74" y="307" font-size="151" letter-spacing="-3">está todo bien.</text></g>
      {wheel}{cup}{dash}{pato(362, 548, .92)}{gota}<rect x="4" y="4" width="992" height="592" fill="none" stroke="{NAVY}" stroke-width="8"/>'''

def llama(x, y, w, h, giro=0):      # una llama de historieta: tres capas, con la punta corrida
    f = lambda k: f'M{-.5 * w * k:.0f} 0C{-.66 * w * k:.0f} {-.34 * h * k:.0f} {-.20 * w * k:.0f} {-.42 * h * k:.0f} {-.26 * w * k:.0f} {-.74 * h * k:.0f}C{-.06 * w * k:.0f} {-.62 * h * k:.0f} {.02 * w * k:.0f} {-.80 * h * k:.0f} {.06 * w * k:.0f} {-h * k:.0f}C{.22 * w * k:.0f} {-.78 * h * k:.0f} {.14 * w * k:.0f} {-.60 * h * k:.0f} {.30 * w * k:.0f} {-.56 * h * k:.0f}C{.34 * w * k:.0f} {-.46 * h * k:.0f} {.30 * w * k:.0f} {-.40 * h * k:.0f} {.40 * w * k:.0f} {-.36 * h * k:.0f}C{.62 * w * k:.0f} {-.22 * h * k:.0f} {.56 * w * k:.0f} {-.08 * h * k:.0f} {.5 * w * k:.0f} 0z'
    return f'<g transform="translate({x} {y}) rotate({giro})"><path d="{f(1)}" fill="{FUEGO}" stroke="{NAVY}" stroke-width="9" stroke-linejoin="round"/><path d="{f(.68)}" fill="{SUN}"/><path d="{f(.38)}" fill="{CREAM}"/></g>'

def ilustracion_fuego():
    r = random.Random(21); calor = ''
    for k in range(17): x, y, n = r.uniform(-20, 960), r.uniform(20, 400), r.uniform(.6, 1.5); calor += f'<path d="M{x:.0f} {y:.0f}q{22 * n:.0f}-{26 * n:.0f} 0-{52 * n:.0f}t0-{52 * n:.0f}" stroke-width="{r.uniform(9, 20):.0f}"/>'
    ranuras = lambda x, y, w, h, n: f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="14" fill="{NAVY}" stroke="{CREAM}" stroke-width="7"/>' + ''.join(f'<path d="M{x + 14} {y + h * (i + 1) / (n + 1):.0f}H{x + w - 14}" stroke="{FUEGO if i % 2 else SUN}" stroke-width="6"/>' for i in range(n))
    redonda = f'<g transform="translate(98 520)"><circle r="62" fill="{NAVY}" stroke="{CREAM}" stroke-width="9"/><g stroke="{SUN}" stroke-width="7">{"".join(f'<path d="M0-18V-50" transform="rotate({q})"/>' for q in range(0, 360, 36))}</g><circle r="13" fill="{FUEGO}"/></g>'
    clima = f'<rect x="186" y="462" width="196" height="112" rx="16" fill="{NAVY}" stroke="{CREAM}" stroke-width="7"/><text x="202" y="551" font-size="100" fill="{SUN}">58°</text><path d="M330 492q-13 14 0 26t0 26M354 492q-13 14 0 26t0 26" fill="none" stroke="{FUEGO}" stroke-width="7" stroke-linecap="round"/>'
    perilla = f'<g transform="translate(474 522)"><g stroke-width="8">{"".join(f'<path d="M0-54V-{66 + (i > 5) * 8}" transform="rotate({-130 + i * 32.5})" stroke="{(AQUA, AQUA, CREAM, CREAM, SUN, SUN, FUEGO, FUEGO, FUEGO)[i]}"/>' for i in range(9))}</g><circle r="44" fill="{CREAM}" stroke="{NAVY}" stroke-width="8"/><path d="M0-6V-38" transform="rotate(130)" stroke="{MAGENTA}" stroke-width="13" stroke-linecap="round"/></g>'
    guantera = f'<clipPath id="gu"><path d="M742 478H1000V600H728z"/></clipPath><path d="M742 478H1010V610H728z" fill="{NAVY}" stroke="{CREAM}" stroke-width="7"/><g clip-path="url(#gu)"><g transform="translate(725 470)">{tela(random.Random(12), 285, 140, 60)}</g></g>'
    chori = f'<g stroke="{NAVY}" stroke-linecap="round"><path d="M452 402L640 350" stroke-width="13"/><path d="M452 402L640 350" stroke="{CREAM}" stroke-width="5"/></g><g transform="translate(628 351) rotate(-24)"><path d="M-46-6C-50 16-24 26 0 24S50 14 47-8C44-26 30-20 26-10 14 0-16 2-26-8-34-22-46-18-46-6z" fill="#B5331B" stroke="{NAVY}" stroke-width="7" stroke-linejoin="round"/><path d="M-22 8l6 9M-2 9l5 9M19 6l7 8" stroke="{NAVY}" stroke-width="5"/></g>'
    lentes = f'<g transform="translate(410 432)" stroke="{NAVY}" stroke-width="5" stroke-linejoin="round"><path d="M-24-66L4-65H38L36-52Q28-46 22-54L18-61 14-54Q4-44-3-56L-6-61-24-60z" fill="{NAVY}"/><path d="M4-60l6 1" stroke="{CREAM}" stroke-width="4"/></g><path d="M352 352q-9 14 0 18 9-4 0-18zM334 384q-8 12 0 16 8-4 0-16z" fill="#4FC3F7" stroke="{NAVY}" stroke-width="4"/>'
    quemado = f'<path d="M806 214L822 226 836 212 852 228 868 214 884 230 896 250H790z" fill="{NAVY}"/><path d="M804 214L822 226 836 212 852 228 868 214 880 226" fill="none" stroke="{SUN}" stroke-width="6"/>'
    return f'''<rect width="1000" height="600" fill="{MAGENTA}"/><g fill="none" stroke="#D93A8A" stroke-linecap="round">{calor}</g>
      {pino(840, 140, .80, -4)}{quemado}{llama(884, 474, 190, 214, 3)}{llama(792, 470, 104, 132, -8)}{llama(968, 470, 96, 118, 6)}{llama(628, 480, 118, 104, -3)}{llama(98, 470, 116, 92, -5)}{llama(26, 470, 70, 66, 4)}
      <path d="M-10 446Q240 408 500 424T1010 440V610H-10z" fill="{AQUA}" stroke="{NAVY}" stroke-width="12"/><path d="M-10 466Q240 430 500 444T1010 458" fill="none" stroke="{CREAM}" stroke-width="4" stroke-dasharray="13 9"/>
      {redonda}{clima}{perilla}{ranuras(560, 476, 144, 92, 4)}{guantera}{llama(628, 500, 96, 128, 4)}{chori}{pato(410, 432, 1)}{lentes}
      <g fill="{CREAM}" stroke="{NAVY}" stroke-width="16" paint-order="stroke" stroke-linejoin="round"><text x="58" y="196" font-size="146" letter-spacing="-3">Tranqui, es la</text><text x="58" y="322" font-size="146" letter-spacing="-3">calefacción.</text></g>
      <rect x="4" y="4" width="992" height="592" fill="none" stroke="{NAVY}" stroke-width="8"/>'''.replace(NAVY, PLUM)

def ilustracion_lavado():      # un parabrisas muy sucio, escrito con el dedo: por lo que se limpio se ve el interior de colores
    r = random.Random(33); TIERRA, TIERRA2, TIERRA3, SUCIO = '#E3B778', '#CF9C58', '#F0CF9B', '#9A6428'
    mano = lambda x, y, z, t, giro, largo: f'<text x="{x}" y="{y}" font-size="{z}" letter-spacing="{largo}" transform="rotate({giro} {x} {y})" style="font-family:\'Gochi Hand\';font-weight:400;font-stretch:normal" stroke-linejoin="round" stroke-linecap="round">{t}</text>'
    dedo = mano(50, 276, 262, 'Lavame,', -3, 8) + mano(66, 418, 150, 'hay premio.', -2, 7)
    corazon = '<path d="M930 380c-26-24-48-44-38-68 10-20 32-12 38 6 8-18 32-22 40-2 8 22-18 42-40 64z" fill="none"/>'
    redondel = '<path d="M640 610C610 520 650 420 742 436S1010 440 1004 530V620z" stroke="none"/><path d="M-10 486Q60 452 128 500T262 520L250 620H-10z" stroke="none"/>'
    manchas = ''
    for k in range(150): x, y, q = r.uniform(0, 1000), r.uniform(0, 600), r.choice((4, 6, 9, 14, 22)); manchas += f'<ellipse cx="{x:.0f}" cy="{y:.0f}" rx="{q * r.uniform(.8, 1.5):.0f}" ry="{q:.0f}" fill="{r.choice((TIERRA2, TIERRA2, TIERRA3))}" transform="rotate({r.uniform(0, 180):.0f} {x:.0f} {y:.0f})"/>'
    chorreo = ''.join(f'<path d="M{x} {y}q{a} {h / 2:.0f} 0 {h}" fill="none" stroke="{TIERRA3}" stroke-width="{w}" stroke-linecap="round"/>' for x, y, a, h, w in ((44, 300, 6, 120, 9), (590, 30, -8, 60, 8), (968, 250, 8, 140, 10), (700, 290, 6, 90, 7), (330, 455, -6, 90, 8)))
    pata = lambda x, y, g, k=1: f'<g transform="translate({x} {y}) rotate({g}) scale({k})" stroke="none"><path d="M-17 10Q-16-8 0-8T17 10Q16 24 0 18-16 24-17 10z"/><ellipse cx="-20" cy="-12" rx="6.5" ry="9"/><ellipse cx="-7" cy="-23" rx="6.5" ry="9.5"/><ellipse cx="8" cy="-23" rx="6.5" ry="9.5"/><ellipse cx="21" cy="-12" rx="6.5" ry="9"/></g>'
    patas = pata(300, 560, 62) + pata(372, 512, 74) + pata(438, 560, 66) + pata(514, 508, 78) + pata(580, 556, 60, 1.05)
    limpio = f'<g fill="#000" stroke="#000" stroke-width="1">{dedo}</g><g fill="#000" stroke="#000" stroke-width="17" stroke-linecap="round" stroke-linejoin="round">{corazon}</g><g fill="#000">{redondel}{patas}</g>'
    borde = f'<g fill="{SUCIO}" stroke="{SUCIO}" stroke-width="13" stroke-linejoin="round" stroke-linecap="round">{dedo}<g fill="none" stroke-width="31">{corazon}</g></g><g fill="none" stroke="{SUCIO}" stroke-width="16">{redondel.replace('stroke="none"', '')}</g>'
    caca = f'<g transform="translate(318 52) scale(.8)" stroke="{NAVY}" stroke-width="6" stroke-linejoin="round"><path d="M-44-4C-58-34-20-48-6-34 10-56 48-38 40-12 62 2 46 30 26 26V74Q20 90 13 74V30L-2 32V54Q-9 68-15 54V28C-42 34-56 14-44-4z" fill="#fff"/><path d="M-12-10q10-10 22 0 2 12-10 12T-12-10z" fill="{NAVY}" stroke="none"/></g>'
    espuma = lambda l: ''.join(f'<circle cx="{x}" cy="{y}" r="{q}" fill="#fff" stroke="{NAVY}" stroke-width="5"/><path d="M{x - q * .5:.0f} {y - q * .15:.0f}a{q * .5:.0f} {q * .5:.0f} 0 0 1 {q * .4:.0f}-{q * .4:.0f}" fill="none" stroke="{AQUA}" stroke-width="5" stroke-linecap="round"/>' for x, y, q in l)
    esponja = f'<g transform="translate(884 452) rotate(-18)" stroke="{NAVY}" stroke-width="7" stroke-linejoin="round"><path d="M-62-34Q0-44 62-34 70 0 62 36 0 44-62 36-70 0-62-34z" fill="{AZUL}"/><g fill="{NAVY}" stroke="none"><circle cx="-36" cy="-12" r="7"/><circle cx="-8" cy="12" r="9"/><circle cx="22" cy="-14" r="6"/><circle cx="42" cy="12" r="7"/><circle cx="-38" cy="20" r="5"/></g></g>'
    return f'''<rect width="1000" height="600" fill="{NAVY}"/><g opacity=".9">{tela(random.Random(14), 1000, 600, 330)}</g><path d="M0 0H1000V440H0z" fill="{NAVY}" opacity=".62"/>
      <mask id="mu"><rect width="1000" height="600" fill="#fff"/>{limpio}</mask><g mask="url(#mu)"><rect width="1000" height="600" fill="{TIERRA}"/>{manchas}{chorreo}{borde}</g>
      {caca}{pato(752, 590, 1.35)}{espuma(((722, 470, 24), (764, 458, 30), (806, 476, 22)))}{esponja}{espuma(((828, 424, 18), (852, 394, 24), (940, 420, 20), (968, 486, 30), (922, 510, 22), (880, 530, 30), (954, 556, 24), (60, 528, 26), (104, 560, 34), (164, 556, 20), (28, 574, 22)))}
      <rect x="4" y="4" width="992" height="592" fill="none" stroke="{NAVY}" stroke-width="8"/>'''

qr = lambda f: 'data:image/png;base64,' + base64.b64encode(open(os.path.join(MUNDOS, f), 'rb').read()).decode()
def columna(fondo, tinta, acento, marco='', grito='¿Seguro?', guia='Escaneá y apuntá al dibujo.', marca=logo, codigo='qr.png'): return f'''<g transform="translate(1000 0)"><rect width="300" height="600" fill="{fondo}"/>{marco}{marca(27, 96, 246, tinta, fondo)}
    <text x="27" y="240" font-size="62" fill="{acento}" letter-spacing="-1">{grito}</text><text x="28" y="283" font-size="25.5" fill="{tinta}" style="font-weight:600">{guia}</text>
    <rect x="26" y="306" width="248" height="248" rx="10" fill="#fff"/><image href="{qr(codigo)}" x="34" y="314" width="232" height="232" style="image-rendering:pixelated"/></g>'''
svg = lambda w, body, css: f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} 600" style="{css}">{body}</svg>'
def gris(s):      # cada color a su gris; el dibujo sigue siendo vectorial
    def uno(m): c = m[1] if len(m[1]) == 6 else ''.join(k * 2 for k in m[1]); y = round(.299 * int(c[:2], 16) + .587 * int(c[2:4], 16) + .114 * int(c[4:], 16)); return f'#{y:02x}{y:02x}{y:02x}'
    return re.sub(r'#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b(?=["\'])', uno, s)
if __name__ == '__main__':
    want = sys.argv[2:]; go = lambda k: not want or k in want; 
    for carpeta, base, dibujo, (fondo, tinta, acento), oscuro, textos in (('auto', 'parasol', ilustracion, (MAGENTA, '#fff', SUN), NAVY, ()), ('fuego', 'parasol-fuego', ilustracion_fuego, ('#fff', MAGENTA, PLUM), PLUM, ()), ('lavado', 'parasol-lavado', ilustracion_lavado, (AZUL, '#fff', SUN), NAVY, ('¿Raspás?', 'Escaneá y limpiá el vidrio.', logo_lavadero, 'lavado/qr.png'))):
        DST = os.path.join(MUNDOS, carpeta); os.makedirs(DST, exist_ok=True); H = huecos(oscuro, oscuro if fondo == '#fff' else fondo); ILU = dibujo(); FULL = ILU + columna(fondo, tinta, acento, f'<path d="M0 4H246A50 50 0 0 1 296 54V546A50 50 0 0 1 246 596H0" fill="none" stroke="{oscuro}" stroke-width="8"/>' if fondo == '#fff' else '', *textos) + H; ILU += H
        if any(c in want for c in ('auto', 'fuego', 'lavado')) and carpeta not in want: continue      # arte.py <trabajo> lavado marcador = solo ese carton
        if go('marcador'):
            chrome(page(svg(1000, ILU, 'width:1000px;height:600px')), f'{WORK}/marcador-{carpeta}.png', 1000, 600, 2); Image.open(f'{WORK}/marcador-{carpeta}.png').convert('RGB').quantize(128, dither=0).save(f'{DST}/marcador.png', optimize=True); print('marcador', os.path.getsize(f'{DST}/marcador.png'))
            chrome(page(svg(1300, FULL, 'width:1300px;height:600px')), f'{WORK}/{base}.png', 1300, 600, 1); Image.open(f'{WORK}/{base}.png').convert('RGB').quantize(128, dither=0).save(f'{DST}/carton.png', optimize=True)      # el carton entero, para plegarlo
        if go('pdf'):
            guia = '<text x="26" y="585" font-size="16" fill="#E6007E">Magenta: corte</text><text x="150" y="585" font-size="16" fill="#009FE3">Celeste: pliegue</text>'      # segunda hoja: el troquel solo
            chrome(page(svg(1300, FULL, 'width:1300mm;height:600mm') + svg(1300, TROQUEL + guia, 'width:1300mm;height:600mm;break-before:page'), '@page{size:1300mm 600mm;margin:0}'), f'{MUNDOS}/{base}-imprenta.pdf', 0, 0)
            halo = CORTE.replace('stroke="#E6007E" stroke-width="1.5"', 'stroke="#fff" stroke-width="8"'); color = halo + CORTE.replace('stroke-width="1.5"', 'stroke-width="3.5"')      # con borde blanco: el carton tambien tiene magenta
            # la de blanco y negro va en grises propios (no los que invente la impresora) y con el corte punteado, porque el magenta saldria gris sobre gris
            punteado = CORTE.replace('stroke="#E6007E" stroke-width="1.5"', 'stroke="#fff" stroke-width="5"') + CORTE.replace('stroke="#E6007E" stroke-width="1.5"', 'stroke="#000" stroke-width="3" stroke-dasharray="11 7"')
            for salida, arte, corte, tinta, linea in ((f'{base}-a4', FULL, color, '#E6007E', 'magenta'), (f'{base}-a4-byn', gris(FULL), punteado, '#000', 'punteada')):
                chrome(page(f'<div style="padding:26mm 8.5mm 0">{svg(1300, f'<svg width="1300" height="600">{arte}</svg>' + corte, "width:280mm;height:129.23mm;overflow:visible")}<p style="font:400 11pt/1.5 \'Bricolage Grotesque\';margin-top:7mm;color:#222">Muestra a escala del parasol (el real mide 130 × 60 cm). Escaneá el código, activá la cámara y apuntá al dibujo.<br><b style="color:{tinta}">Cortá por la línea {linea}:</b> el contorno, la muesca del espejo y las cuatro manijas.<br><span style="color:#777">Propuesta de demostración. {'El nombre y el premio son de muestra.' if carpeta == 'lavado' else f'No es una pieza oficial de {MARCA}.'}</span></p></div>', '@page{size:297mm 210mm;margin:0}'), f'{MUNDOS}/{salida}.pdf', 0, 0)
    if go('tela'): chrome(page(f'<svg width="1024" height="1024" viewBox="0 0 400 400"><rect width="400" height="400" fill="{NAVY}"/>{tela(random.Random(3), 400, 400, 170, True)}</svg>'), f'{WORK}/tela.png', 1024, 1024)
    if go('carteles'):      # tres renglones de 1024 x 256: pregunta, respuesta, y la chapa (solo fuego; en auto es geometria)
        T = lambda s, y, z, c: f'<text x="512" y="{y}" font-size="{z}" text-anchor="middle" fill="{c}" stroke="{NAVY}" stroke-width="26" stroke-linejoin="round" paint-order="stroke">{s}</text>'
        disco = f'<rect y="512" width="256" height="256" fill="{MAGENTA}"/><g transform="translate(128 640) scale(1.02)">{simbolo("#fff", MAGENTA)}</g>'      # la marca en una chapa
        for carpeta, tercero, borde in (('auto', '', NAVY), ('fuego', disco, PLUM)):
            R = lambda *a: T(*a).replace(NAVY, borde); chrome(page(f'<svg width="1024" height="768" viewBox="0 0 1024 768">{R("¿Tu seguro", 112, 138, CREAM)}{R("cubre esto?", 230, 138, CREAM)}{R(MARCA + ",", 366, 98, "#fff")}{R("sí.", 484, 140, SUN)}{tercero}</svg>'), f'{WORK}/carteles-{carpeta}.png', 1024, 768, 1, True); Image.open(f'{WORK}/carteles-{carpeta}.png').save(f'{MUNDOS}/{carpeta}/carteles.webp', quality=88, exact=True)
        chrome(page(f'<svg width="1024" height="256" viewBox="0 0 1024 256">{T("¡Te ganaste", 112, 138, "#fff")}{T("un lavado!", 230, 138, SUN)}</svg>'), f'{WORK}/carteles-lavado.png', 1024, 256, 1, True); Image.open(f'{WORK}/carteles-lavado.png').save(f'{MUNDOS}/lavado/carteles.webp', quality=88, exact=True)
