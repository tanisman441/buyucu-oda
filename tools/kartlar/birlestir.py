"""Build kimim/kart/<deck>.jpg from single portraits.

Usage: python tools/kartlar/birlestir.py <folder with Meshy pictures> <folder with drawn pictures>
Meshy pictures (3:4) win over the ones drawn by tools/kartlar/index.html?kaydet.
"""
import os, re, sys
from PIL import Image
root = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
src = open(os.path.join(root, 'kimim', 'desteler.js'), encoding='utf8').read()
low = lambda s: s.replace('İ', 'i').replace('I', 'ı').lower().translate(str.maketrans('çğıöşü', 'cgiosu'))
os.makedirs(os.path.join(root, 'kimim', 'kart'), exist_ok=True)
for deck in ('insan', 'hayvan', 'kahraman'):
    names = [l.strip().split(',')[0] for l in re.search(rf'const {deck} = rows\(`(.*?)`', src, re.S).group(1).split('\n')]
    out = Image.new('RGB', (8 * 352, 3 * 392))
    for i, n in enumerate(names):
        a, b = os.path.join(sys.argv[1], f'{deck}_{low(n)}.png'), os.path.join(sys.argv[2], f'{deck}_{n}.png')
        if os.path.exists(a):
            m = Image.open(a).convert('RGB'); w, h = m.size; ch = round(w * 392 / 352); top = round((h - ch) * (.42 if deck == 'insan' else .75)); m = m.crop((0, top, w, top + ch))
        else:
            m = Image.open(b).convert('RGB')
        out.paste(m.resize((352, 392), Image.LANCZOS), (i % 8 * 352, i // 8 * 392))
    f = os.path.join(root, 'kimim', 'kart', deck + '.jpg'); out.save(f, quality=84, optimize=True, progressive=True); print(deck, os.path.getsize(f) // 1024, 'KB')
