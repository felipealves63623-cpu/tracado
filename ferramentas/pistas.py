#!/usr/bin/env python3
"""Converte os traçados abertos de dados/ em src/dados.js (pontos em decímetros)."""
import json, math, pathlib

raiz = pathlib.Path(__file__).resolve().parent.parent
dados = raiz / 'dados'


def tum(nome, passo):
    linhas = (dados / f'{nome}.csv').read_text().splitlines()
    p = [tuple(map(float, l.split(',')[:2])) for l in linhas if l and not l.startswith('#')]
    return p[::passo]


def geo(nome):
    c = json.loads((dados / f'{nome}.geojson').read_text())['features'][0]['geometry']['coordinates']
    lat = sum(p[1] for p in c) / len(c)
    k = 111320 * math.cos(math.radians(lat))
    p = [((q[0] - c[0][0]) * k, (q[1] - c[0][1]) * 110540) for q in c]
    if math.dist(p[0], p[-1]) < 1:
        p = p[:-1]
    return p


pistas = {
    'interlagos': tum('SaoPaulo', 2),
    'spielberg': tum('Spielberg', 2),
    'norisring': tum('Norisring', 2),
    'jacarepagua': geo('br-1977'),
    'monza': tum('Monza', 2),
    'spa': tum('Spa', 2),
    'silverstone': tum('Silverstone', 2),
    'nurburgring': tum('Nuerburgring', 2),
    'brands': tum('BrandsHatch', 2),
    'montreal': tum('Montreal', 2),
    'zandvoort': tum('Zandvoort', 2),
}
partes = []
for nome, p in pistas.items():
    nums = ','.join(f'{round(x * 10)},{round(y * 10)}' for x, y in p)
    partes.append(f'{nome}:[{nums}]')
cab = """/* Arquivo gerado por ferramentas/pistas.py. Não edite à mão.
   interlagos, spielberg, norisring, monza, spa, silverstone, nurburgring, brands, montreal, zandvoort: TUMFTM/racetrack-database (LGPL-3.0), derivado do OpenStreetMap (ODbL).
   jacarepagua: bacinger/f1-circuits (MIT, (c) Tomislav Bacinger). */
"""
(raiz / 'src' / 'dados.js').write_text(cab + 'const DADOS={' + ',\n'.join(partes) + '};\n', encoding='utf-8')
print({k: len(v) for k, v in pistas.items()})
