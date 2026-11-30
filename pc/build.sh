#!/usr/bin/env bash
# Gera o instalador do jogo para Windows (pc/dist/PQP-Pisa-no-Freio-Ze-Setup-<versão>.exe).
# Precisa de: Node 18+, Python 3 com Pillow e, para o volante, o compilador MinGW-w64 (x86_64-w64-mingw32-gcc).
# O instalador (nsis) precisa ser gerado no Windows ou com Wine; o GitHub Actions (.github/workflows/pc.yml) faz isso sozinho.
set -euo pipefail
cd "$(dirname "$0")"
PY=$(command -v python3 || command -v python)
ALVOS=${ALVOS:-"nsis zip"}   # no Linux sem Wine, use ALVOS=zip
"$PY" ../build.py                                   # gera ../index.html a partir de src/
rm -rf jogo && mkdir -p jogo
cp ../index.html ../manifest.json ../favicon.ico jogo/ && cp -r ../icons jogo/
"$PY" - <<'PY'
from PIL import Image
im = Image.open('../icons/icon-1024.png').convert('RGBA')
im.save('icone.ico', sizes=[(16,16),(24,24),(32,32),(48,48),(64,64),(128,128),(256,256)])
im.resize((512, 512), Image.LANCZOS).save('icone.png')
PY
if command -v x86_64-w64-mingw32-gcc >/dev/null; then
  x86_64-w64-mingw32-gcc -O2 -s -Wall -o volante/volante.exe volante/volante.c -ldinput8 -ldxguid -lole32 -luser32 -lwinmm -static
fi
test -f volante/volante.exe || { echo "volante/volante.exe não existe: instale o MinGW-w64"; exit 1; }
npm ci --no-audit --no-fund
npx electron-builder --win $ALVOS --x64 --publish never
ls -la dist/
