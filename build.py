#!/usr/bin/env python3
"""Junta os arquivos de src/ e as fontes em um único index.html."""
import base64, json, pathlib
raiz = pathlib.Path(__file__).parent
ler = lambda n: (raiz / 'src' / n).read_text(encoding='utf-8')
b64 = lambda n: base64.b64encode((raiz / 'fontes' / n).read_bytes()).decode()
fotos = {p.stem: base64.b64encode(p.read_bytes()).decode() for p in sorted((raiz / 'arte').glob('*.jpg'))}
js = 'const ARTE=' + json.dumps(fotos, separators=(',', ':')) + ';\n' + '\n'.join(ler(n) for n in ['dados.js', 'track.js', 'cars.js', 'phys.js', 'arrancada.js', 'gfx.js', 'models.js', 'render.js', 'audio.js', 'garage.js', 'net.js', 'carreira.js', 'volante.js', 'app.js'])
img = lambda n: base64.b64encode((raiz / 'icons' / n).read_bytes()).decode()
html = ler('shell.html').replace('%DISP%', b64('disp.woff')).replace('%UI%', b64('ui.woff')).replace('%MARCA%', img('marca-192.png')).replace('%ICONE%', img('icon-192.png')).replace('%JS%', js)
(raiz / 'index.html').write_text(html, encoding='utf-8')
print(len(html) // 1024, 'KB')
