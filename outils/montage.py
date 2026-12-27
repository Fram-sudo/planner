"""Assemble les captures (outils/captures.py) en images pour le README."""
import pathlib
from PIL import Image, ImageDraw, ImageFilter
T = pathlib.Path('/tmp/planner-captures'); O = pathlib.Path(__file__).resolve().parent.parent / 'docs'
def rond(im, r):
    m = Image.new('L', (im.width * 2, im.height * 2)); ImageDraw.Draw(m).rounded_rectangle((0, 0, m.width - 1, m.height - 1), r * 2, fill=255); im = im.convert('RGBA'); im.putalpha(m.resize(im.size, Image.LANCZOS)); return im
def ombre(c, im, x, y):
    s = Image.new('RGBA', c.size); s.paste((0, 0, 0, 150), (x, y + 18), im.getchannel('A')); c.alpha_composite(s.filter(ImageFilter.GaussianBlur(24))); c.alpha_composite(im, (x, y))
for s in ('', '-en'):
    c = Image.new('RGBA', (1800, 1120)); pc = Image.open(T / f'pc{s}.png').convert('RGB'); pc = rond(pc.resize((1600, 1000), Image.LANCZOS), 30); tel = Image.open(T / f'tel{s}.png').convert('RGB'); tel = tel.resize((360, 779), Image.LANCZOS)
    cad = Image.new('RGB', (380, 799), '#241a1e'); cad.paste(tel, (10, 10), rond(tel, 42).getchannel('A')); cad = rond(cad, 52)
    ombre(c, pc, 30, 30); ombre(c, cad, 1390, 270); c.save(O / f'planner{s}.webp', quality=88, method=6)
g = Image.new('RGBA', (1640, 740))
for i in range(4):
    a = Image.open(T / f'arbre{i}.png').convert('RGB'); a = a.crop((0, 0, a.width, int(a.height * .92))); h = 360; a = a.resize((int(a.width * h / a.height), h), Image.LANCZOS); x = max(0, a.width - 812); g.alpha_composite(rond(a.crop((x, 0, x + 812, h)), 24), (i % 2 * 828, i // 2 * 380))
g.save(O / 'annee.webp', quality=86, method=6)
for n in ('semaine', 'annee'):
    a = Image.open(T / f'{n}.png').convert('RGB'); rond(a.resize((1360, 850), Image.LANCZOS), 24).save(O / f'vue-{n}.webp', quality=86, method=6)
