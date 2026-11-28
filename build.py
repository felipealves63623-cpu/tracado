#!/usr/bin/env python3
"""Junta os arquivos de src/ e as fontes em um único index.html."""
import base64, pathlib
raiz = pathlib.Path(__file__).parent
ler = lambda n: (raiz / 'src' / n).read_text(encoding='utf-8')
b64 = lambda n: base64.b64encode((raiz / 'fontes' / n).read_bytes()).decode()
js = '\n'.join(ler(n) for n in ['dados.js', 'track.js', 'cars.js', 'phys.js', 'gfx.js', 'models.js', 'render.js', 'audio.js', 'garage.js', 'net.js', 'app.js'])
html = ler('shell.html').replace('%DISP%', b64('disp.woff')).replace('%UI%', b64('ui.woff')).replace('%JS%', js)
(raiz / 'index.html').write_text(html, encoding='utf-8')
print(len(html) // 1024, 'KB')
