#!/usr/bin/env python3
"""Desenha a identidade do PQP Pisa no Freio Zé (disco de freio, pinça vermelha e a sigla) e gera todos os ícones.
Precisa de fontTools, Pillow e do Google Chrome (ou outro Chromium em CHROME)."""
import math, os, pathlib, shutil, subprocess, tempfile
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.boundsPen import BoundsPen
from PIL import Image

raiz = pathlib.Path(__file__).resolve().parent.parent
sai = raiz / 'icons'
sai.mkdir(exist_ok=True)
fonte = TTFont(str(raiz / 'fontes' / 'disp.woff'))
glifos, mapa = fonte.getGlyphSet(), fonte.getBestCmap()

PRETO, VERM, VERM_ESC, VERM_CLA, BRANCO = '#0b0d10', '#e0121d', '#7d050c', '#ff5a52', '#ffffff'


def texto(t, cx, base, largura=None, altura=None, extra=''):
    """Texto convertido em contornos, inclinado como o título do jogo e centrado em cx."""
    x, pecas, caixa = 0, [], [1e9, 1e9, -1e9, -1e9]
    for c in t:
        g = glifos[mapa[ord(c)]]
        p = SVGPathPen(glifos)
        g.draw(p)
        b = BoundsPen(glifos)
        g.draw(b)
        if b.bounds:
            x0, y0, x1, y1 = b.bounds
            caixa = [min(caixa[0], x + x0), min(caixa[1], y0), max(caixa[2], x + x1), max(caixa[3], y1)]
        pecas.append(f'<path transform="translate({x} 0)" d="{p.getCommands()}"/>')
        x += g.width
    inc = math.tan(math.radians(11))
    w = caixa[2] - caixa[0] + inc * caixa[3]
    s = largura / w if largura else altura / caixa[3]
    esq = cx - w * s / 2
    return f'<g transform="translate({esq - caixa[0] * s:.2f} {base}) skewX(-11) scale({s:.5f} {-s:.5f})" {extra}>{"".join(pecas)}</g>', s


def polar(cx, cy, r, g):
    a = math.radians(g)
    return cx + r * math.cos(a), cy + r * math.sin(a)


def setor(cx, cy, r0, r1, a0, a1):
    g = 1 if a1 - a0 > 180 else 0
    p = [polar(cx, cy, r1, a0), polar(cx, cy, r1, a1), polar(cx, cy, r0, a1), polar(cx, cy, r0, a0)]
    return (f'M{p[0][0]:.1f} {p[0][1]:.1f}A{r1} {r1} 0 {g} 1 {p[1][0]:.1f} {p[1][1]:.1f}'
            f'L{p[2][0]:.1f} {p[2][1]:.1f}A{r0} {r0} 0 {g} 0 {p[3][0]:.1f} {p[3][1]:.1f}Z')


def metal(cx, cy, r0, r1, base=150, amp=78, passos=180):
    """Reflexo cônico de aço torneado, feito de fatias (SVG não tem gradiente cônico)."""
    o = []
    for i in range(passos):
        a = i * 360 / passos
        t = math.radians(a)
        v = base + amp * math.cos(2 * (t - 0.75)) + 16 * math.cos(6 * t + 1.3)
        v = max(40, min(245, v))
        o.append(f'<path d="{setor(cx, cy, r0, r1, a, a + 360 / passos + 0.7)}" fill="rgb({v - 4:.0f},{v:.0f},{v + 7:.0f})"/>')
    return ''.join(o)


def disco(cx, cy, R, furos=True):
    k = R / 352
    o = [f'<circle cx="{cx}" cy="{cy + 14 * k:.1f}" r="{R + 8 * k:.1f}" fill="#000" opacity=".55"/>',
         metal(cx, cy, 196 * k, R)]
    for r in range(214, 345, 13):
        o.append(f'<circle cx="{cx}" cy="{cy}" r="{r * k:.1f}" fill="none" stroke="{"#fff" if r % 2 else "#000"}" stroke-width="{2 * k:.1f}" opacity=".14"/>')
    o.append(f'<circle cx="{cx}" cy="{cy}" r="{R}" fill="none" stroke="#eef2f7" stroke-width="{6 * k:.1f}"/>')
    if furos:
        for i in range(12):
            a = i * 30 + 6
            p0, p1, p2 = polar(cx, cy, 218 * k, a), polar(cx, cy, 275 * k, a + 4), polar(cx, cy, 330 * k, a + 15)
            o.append(f'<path d="M{p0[0]:.1f} {p0[1]:.1f}Q{p1[0]:.1f} {p1[1]:.1f} {p2[0]:.1f} {p2[1]:.1f}" fill="none" stroke="#16191e" stroke-width="{10 * k:.1f}" stroke-linecap="round"/>')
            for r, d in ((248, 19), (303, 25)):
                x, y = polar(cx, cy, r * k, a + d)
                o.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{14 * k:.1f}" fill="#15181d" stroke="#e4e9ef" stroke-width="{3.5 * k:.1f}"/>')
    o.append(f'<circle cx="{cx}" cy="{cy}" r="{198 * k:.1f}" fill="url(#cubo)" stroke="#0a0c0f" stroke-width="{12 * k:.1f}"/>')
    o.append(f'<circle cx="{cx}" cy="{cy}" r="{184 * k:.1f}" fill="none" stroke="#9ba3ad" stroke-width="{4 * k:.1f}" opacity=".7"/>')
    for i in range(5):
        x, y = polar(cx, cy, 118 * k, -90 + i * 72)
        o.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{31 * k:.1f}" fill="url(#aco)" stroke="#07080a" stroke-width="{7 * k:.1f}"/><circle cx="{x:.1f}" cy="{y:.1f}" r="{12 * k:.1f}" fill="#2a2f36"/>')
    o.append(f'<circle cx="{cx}" cy="{cy}" r="{62 * k:.1f}" fill="url(#verm)" stroke="url(#aco)" stroke-width="{12 * k:.1f}"/>')
    return ''.join(o)


def pinca(cx, cy, k, a0, a1, r0, r1):
    """Pinça: um arco grosso com cantos arredondados por um traço da mesma cor."""
    d = setor(cx, cy, r0 * k, r1 * k, a0, a1)
    o = [f'<path d="{d}" transform="translate({-8 * k:.1f} {16 * k:.1f})" fill="#000" opacity=".5" stroke="#000" stroke-width="{44 * k:.1f}" stroke-linejoin="round"/>',
         f'<path d="{d}" fill="{PRETO}" stroke="{PRETO}" stroke-width="{58 * k:.1f}" stroke-linejoin="round"/>',
         f'<path d="{d}" fill="url(#verm)" stroke="url(#verm)" stroke-width="{34 * k:.1f}" stroke-linejoin="round"/>']
    for r, cor, w, op in ((r1 - 4, VERM_CLA, 9, .95), (r0 + 6, VERM_ESC, 12, .9)):
        p0, p1 = polar(cx, cy, r * k, a0 + 4), polar(cx, cy, r * k, a1 - 4)
        o.append(f'<path d="M{p0[0]:.1f} {p0[1]:.1f}A{r * k:.1f} {r * k:.1f} 0 0 1 {p1[0]:.1f} {p1[1]:.1f}" fill="none" stroke="{cor}" stroke-width="{w * k:.1f}" stroke-linecap="round" opacity="{op}"/>')
    for a in (a0 + 7, a1 - 7):
        x, y = polar(cx, cy, (r0 + r1) / 2 * k, a)
        o.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{19 * k:.1f}" fill="url(#aco)" stroke="{VERM_ESC}" stroke-width="{6 * k:.1f}"/><circle cx="{x:.1f}" cy="{y:.1f}" r="{6.5 * k:.1f}" fill="#31363d"/>')
    return ''.join(o)


DEFS = f'''<defs>
<radialGradient id="fundo" cx=".5" cy=".38" r=".75"><stop offset="0" stop-color="#363c46"/><stop offset=".55" stop-color="#14171c"/><stop offset="1" stop-color="#050607"/></radialGradient>
<radialGradient id="cubo" cx=".38" cy=".3" r=".85"><stop offset="0" stop-color="#4a515b"/><stop offset=".6" stop-color="#1d2127"/><stop offset="1" stop-color="#0c0e11"/></radialGradient>
<linearGradient id="aco" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".45" stop-color="#a9b1bb"/><stop offset=".62" stop-color="#5d646e"/><stop offset="1" stop-color="#d8dde4"/></linearGradient>
<linearGradient id="verm" x1="0" y1="0" x2=".7" y2="1"><stop offset="0" stop-color="#ff3b36"/><stop offset=".5" stop-color="{VERM}"/><stop offset="1" stop-color="#8f0710"/></linearGradient>
<linearGradient id="letra" gradientUnits="userSpaceOnUse" x1="0" y1="1750" x2="0" y2="0"><stop offset="0" stop-color="#ffffff"/><stop offset=".48" stop-color="#ffffff"/><stop offset=".52" stop-color="#b9c1cc"/><stop offset=".8" stop-color="#eef1f5"/><stop offset="1" stop-color="#ffffff"/></linearGradient>
<pattern id="carbono" width="48" height="48" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="24" height="24" fill="#fff" opacity=".035"/><rect x="24" y="24" width="24" height="24" fill="#fff" opacity=".035"/><rect x="24" width="24" height="24" fill="#000" opacity=".16"/><rect y="24" width="24" height="24" fill="#000" opacity=".16"/></pattern>
</defs>'''


def fundo():
    o = ['<rect width="1024" height="1024" fill="url(#fundo)"/><rect width="1024" height="1024" fill="url(#carbono)"/>',
         f'<path d="M-20 700L1044 492V600L-20 808Z" fill="url(#verm)"/><path d="M-20 828L1044 620V646L-20 854Z" fill="{BRANCO}"/>']
    # bandeira quadriculada no rodapé, na mesma inclinação das faixas
    q = 52
    cel = [f'<rect x="{i * q}" y="{j * q}" width="{q}" height="{q}" fill="{BRANCO if (i + j) % 2 == 0 else PRETO}"/>' for i in range(-4, 26) for j in range(2)]
    o.append(f'<g transform="translate(0 952) rotate(-4 512 52) skewX(-11)">{"".join(cel)}</g>')
    return ''.join(o)


def emblema():
    cx, cy = 506, 414
    o = [disco(cx, cy, 352), pinca(cx, cy, 1, -58, 24, 214, 386)]
    px, py = polar(cx, cy, 300, -17)
    ze, s = texto('ZÉ', px, py + 56, altura=108, extra=f'fill="{BRANCO}" stroke="{VERM_ESC}" stroke-width="9" paint-order="stroke" vector-effect="non-scaling-stroke"')
    o.append(f'<g transform="rotate(-9 {px:.0f} {py:.0f})">{ze}</g>')
    sombra, s = texto('PQP', 530, 922, largura=846, extra=f'fill="url(#verm)" stroke="{PRETO}" stroke-width="46" stroke-linejoin="round" paint-order="stroke" vector-effect="non-scaling-stroke"')
    frente, _ = texto('PQP', 508, 902, largura=846, extra=f'fill="url(#letra)" stroke="{PRETO}" stroke-width="40" stroke-linejoin="round" paint-order="stroke" vector-effect="non-scaling-stroke"')
    o += [sombra, frente]
    return ''.join(o)


def svg(corpo, lado=1024, vista='0 0 1024 1024'):
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="{lado}" height="{lado}" viewBox="{vista}">{DEFS}{corpo}</svg>\n'


completo = svg(fundo() + emblema())
# versão para máscara (Android): o desenho cabe no círculo central de segurança
mascara = svg(fundo() + f'<g transform="translate(512 512) scale(.74) translate(-512 -506)">{emblema()}</g>')
# favicon: só as formas grandes, legíveis em 16 px
fav = svg(f'<rect width="1024" height="1024" rx="190" fill="{PRETO}"/>'
          + metal(492, 512, 232, 436, base=185, amp=60, passos=72)
          + f'<circle cx="492" cy="512" r="236" fill="#14171c"/><circle cx="492" cy="512" r="105" fill="url(#verm)" stroke="#fff" stroke-width="30"/>'
          + pinca(492, 512, 1, -58, 42, 238, 450))

(sai / 'icone.svg').write_text(completo, encoding='utf-8')
(sai / 'icone-maskable.svg').write_text(mascara, encoding='utf-8')
(sai / 'favicon.svg').write_text(fav, encoding='utf-8')

chrome = os.environ.get('CHROME') or shutil.which('google-chrome') or shutil.which('chromium') or shutil.which('chrome')


def render(nome):
    with tempfile.TemporaryDirectory() as d:
        png = pathlib.Path(d) / 'r.png'
        subprocess.run([chrome, '--headless=new', '--no-sandbox', '--disable-gpu', '--hide-scrollbars', '--default-background-color=00000000',
                        '--force-device-scale-factor=1', '--window-size=1024,1024', f'--screenshot={png}', (sai / nome).as_uri()],
                       check=True, capture_output=True, timeout=90)
        return Image.open(png).convert('RGBA').copy()


def grava(img, nome, lado, opaco=True):
    i = img.resize((lado, lado), Image.LANCZOS)
    if opaco:
        i = i.convert('RGB')
    i.save(sai / nome, optimize=True)


a, m, f = render('icone.svg'), render('icone-maskable.svg'), render('favicon.svg')
assert a.size == (1024, 1024), a.size
for lado in (1024, 512, 192):
    grava(a, f'icon-{lado}.png', lado)
for lado in (512, 192):
    grava(m, f'maskable-{lado}.png', lado)
grava(a, 'apple-touch-icon.png', 180)  # o iPhone arredonda os cantos sozinho: sem transparência
grava(f, 'marca-192.png', 192, opaco=False)  # só disco e pinça, usada ao lado do nome no jogo
for lado in (48, 32, 16):
    grava(f, f'favicon-{lado}.png', lado, opaco=False)
f.resize((48, 48), Image.LANCZOS).save(raiz / 'favicon.ico', sizes=[(16, 16), (32, 32), (48, 48)])
shutil.copy(sai / 'apple-touch-icon.png', raiz / 'apple-touch-icon.png')  # o iOS também procura na raiz
print(sorted(p.name for p in sai.iterdir()))
