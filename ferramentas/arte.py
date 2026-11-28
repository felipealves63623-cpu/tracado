#!/usr/bin/env python3
"""Prepara as texturas e os céus do Poly Haven (CC0) para o jogo.

Uso: python3 ferramentas/arte.py /caminho/da/pasta/baixada
A pasta deve ter os EXR dos céus e a subpasta textures/ (download "Blender", 4K).
Gera arquivos JPEG pequenos em arte/. Precisa de numpy, scipy, Pillow e ffmpeg.
"""
import io, json, pathlib, subprocess, sys
import numpy as np
from PIL import Image
from scipy import ndimage

ORIG = pathlib.Path(sys.argv[1])
SAIDA = pathlib.Path(__file__).resolve().parent.parent / 'arte'
SAIDA.mkdir(exist_ok=True)
Image.MAX_IMAGE_PIXELS = None


def exr(caminho, canais=3):
    """Decodifica EXR pelo ffmpeg e devolve float32 (altura, largura, canais)."""
    info = subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries',
                           'stream=width,height', '-of', 'csv=p=0', str(caminho)],
                          capture_output=True, text=True, check=True).stdout.strip().split(',')
    w, h = int(info[0]), int(info[1])
    bruto = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(caminho), '-pix_fmt', 'gbrpf32le',
                            '-f', 'rawvideo', '-'], capture_output=True, check=True).stdout
    p = np.frombuffer(bruto, np.float32)[:w * h * 3].reshape(3, h, w)
    return np.nan_to_num(np.stack([p[2], p[0], p[1]], -1), posinf=6e4, neginf=0)


def reduz(a, w, h):
    """Redução por área de uma imagem float."""
    return np.stack([np.asarray(Image.fromarray(a[..., k].astype(np.float32), 'F').resize((w, h), Image.BOX))
                     for k in range(a.shape[2])], -1)


para_linear = lambda s: np.where(s <= .04045, s / 12.92, ((s + .055) / 1.055) ** 2.4)
para_srgb = lambda l: np.where(l <= .0031308, l * 12.92, 1.055 * np.clip(l, 0, None) ** (1 / 2.4) - .055)
LUM = np.array([.2126, .7152, .0722], np.float32)


def foto(nome, lado):
    im = Image.open(ORIG / 'textures' / f'{nome}_diff_4k.jpg').convert('RGB').resize((lado, lado), Image.LANCZOS)
    return para_linear(np.asarray(im, np.float32) / 255)


def normal(nome, lado):
    return reduz(exr(ORIG / 'textures' / f'{nome}_nor_gl_4k.exr'), lado, lado)


def salva(nome, a, q=84, sub=2):
    u = (np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)
    Image.fromarray(u).save(SAIDA / f'{nome}.jpg', quality=q, subsampling=sub, optimize=True, progressive=False)
    print(f'{nome}.jpg', u.shape, (SAIDA / f'{nome}.jpg').stat().st_size // 1024, 'KB')


def remendo(mascara, camadas, passos):
    """Cobre a região marcada com trechos deslocados da própria textura (continua sem emendas)."""
    suave = np.clip(ndimage.gaussian_filter(mascara.astype(np.float32), 2.5, mode='wrap') * 1.7, 0, 1)
    ocupado = ndimage.binary_dilation(suave > .02, iterations=2)
    falta = suave > .001
    novas = [c.copy() for c in camadas]
    for dy, dx in passos:
        livre = falta & ~np.roll(ocupado, (dy, dx), (0, 1))
        for c, n in zip(camadas, novas):
            n[livre] = np.roll(c, (dy, dx), (0, 1))[livre]
        falta &= ~livre
    for n, c in zip(novas, camadas):
        if falta.any():
            n[falta] = ndimage.gaussian_filter(c, (9, 9, 0)[:c.ndim], mode='wrap')[falta]
    return [c * (1 - suave[..., None]) + n * suave[..., None] for c, n in zip(camadas, novas)]


def nivela(a, sigma, forca):
    """Tira manchas grandes de claro e escuro, que denunciam a repetição."""
    l = a @ LUM
    baixo = ndimage.gaussian_filter(l, sigma, mode='wrap')
    return a * ((l.mean() / np.maximum(baixo, 1e-4)) ** forca)[..., None]


def media(a, alvo):
    return a * (np.array(alvo, np.float32) / a.reshape(-1, 3).mean(0))


def tira_grandes(m, minimo):
    rot, n = ndimage.label(m)
    area = ndimage.sum(np.ones_like(rot), rot, np.arange(1, n + 1))
    return np.isin(rot, 1 + np.flatnonzero(area >= minimo))


def empacota(n, b):
    """R e G: inclinação da normal; B: dado extra (rugosidade)."""
    v = n * 2 - 1
    v /= np.maximum(np.linalg.norm(v, axis=2, keepdims=True), 1e-5)
    return np.dstack([v[..., 0] * .5 + .5, v[..., 1] * .5 + .5, b])


PASSOS = [(0, 330), (170, 610), (470, 210), (300, 820), (650, 470), (820, 120), (90, 160), (540, 740), (260, 440)]

# asfalto
d = foto('asphalt_02', 1024)
n = normal('asphalt_02', 1024)
r = np.asarray(Image.open(ORIG / 'textures' / 'asphalt_02_rough_4k.jpg').convert('L').resize((1024, 1024), Image.BOX),
               np.float32)[..., None] / 255
l = para_srgb(d) @ LUM
fenda = ndimage.gaussian_filter(l, 1.6, mode='wrap') < .74 * ndimage.gaussian_filter(l, 22, mode='wrap')
fenda = ndimage.binary_dilation(tira_grandes(fenda, 45), iterations=5)
print('asfalto: área remendada %.1f%%' % (100 * fenda.mean()))
d, n, r = remendo(fenda, [d, n, r], PASSOS)
d = media(nivela(d, 60, .8), [.083, .087, .095])
salva('asfalto', para_srgb(d), 80)
salva('asfalto_n', empacota(n, r[..., 0]), 82, 0)

# gramado (a foto tem pedras: viram grama)
d = foto('rocky_terrain_02', 1024)
n = normal('rocky_terrain_02', 1024)
s = para_srgb(d)
l = s @ LUM
pedra = ((s[..., 2] / (s[..., 1] + .02) > .60) & (l > .22)) | (ndimage.gaussian_filter(l, 1.2, mode='wrap') > 1.24 * ndimage.gaussian_filter(l, 30, mode='wrap'))
pedra = ndimage.binary_dilation(tira_grandes(pedra, 8), iterations=3)
print('grama: área remendada %.1f%%' % (100 * pedra.mean()))
d, n = remendo(pedra, [d, n], PASSOS + [(710, 930), (390, 60), (930, 560)])
d = media(nivela(d, 45, .75), [.098, .175, .021])
salva('grama', para_srgb(d), 80)
salva('grama_n', empacota(reduz(n, 512, 512), np.ones((512, 512))), 84, 0)

# concreto: só o grão, em tons de cinza com média 0,5
d = foto('granular_concrete', 512)
l = nivela(d, 30, .8) @ LUM
cinza = np.clip(.5 + (l / l.mean() - 1) * 1.05, 0, 1)
Image.fromarray((cinza * 255 + .5).astype(np.uint8), 'L').save(SAIDA / 'concreto.jpg', quality=80, optimize=True)
print('concreto.jpg', (SAIDA / 'concreto.jpg').stat().st_size // 1024, 'KB')

# céus: só a metade de cima, comprimida por t = c / (1 + c) e gravada em sRGB
dados = {}
for arq, nome, w, limpo in [('kloofendal_48d_partly_cloudy_4k', 'ceu_sol', 3072, 3.2), ('overcast_soil_4k', 'ceu_nublado', 2048, 11.5)]:
    a = exr(ORIG / f'{arq}.exr')
    h, W = a.shape[:2]
    cima = np.clip(a[:h // 2], 0, None)
    l = cima @ LUM
    info = {}
    if l.max() > 100:
        forte = np.where(l > l.max() * .2, l, 0)
        y, x = np.indices(l.shape)
        info['sol_u'] = float((forte * (x + .5)).sum() / forte.sum() / W)
        info['sol_el'] = float((1 - (forte * (y + .5)).sum() / forte.sum() / (h // 2)) * np.pi / 2)
    el = (1 - (np.arange(h // 2) + .5) / (h // 2)) * np.pi / 2
    sem_sol = np.minimum(cima, 6.0)
    peso = np.cos(el)[:, None, None] * np.ones((1, W, 1))
    faixa = lambda de, ate: [round(float(v), 3) for v in
                             (sem_sol * peso * ((el > np.radians(de)) & (el < np.radians(ate)))[:, None, None]).sum((0, 1))
                             / (peso * ((el > np.radians(de)) & (el < np.radians(ate)))[:, None, None]).sum((0, 1))]
    info['horizonte'] = faixa(4, 14)
    info['alto'] = faixa(45, 90)
    dom = np.cos(el)[:, None, None] * (np.pi / 2 / (h // 2)) * (2 * np.pi / W)
    info['luz_de_cima'] = [round(float(v), 3) for v in (sem_sol * np.sin(el)[:, None, None] * dom).sum((0, 1)) / np.pi]
    # abaixo de "limpo" graus a foto tem árvores e casas, que a pista já desenha: espelha o céu logo acima
    y0 = int((1 - limpo / 90) * (h // 2))
    y = np.arange(y0, h // 2)
    sem_arvores = cima.copy()
    peso_y = np.clip((y - y0) / 8, 0, 1)[:, None, None]
    sem_arvores[y] = cima[y] * (1 - peso_y) + cima[(y0 - (y - y0) * .7).astype(int)] * peso_y
    p = reduz(sem_arvores, w, w // 4)
    t = p / (1 + p)
    ruido = (np.random.default_rng(7).random(t.shape) - .5) / 255
    salva(nome, para_srgb(np.minimum(t, .99)) + ruido, 86)
    dados[nome] = info
print(json.dumps(dados, indent=1))
