"""Refait les images de partage img/partage-*.jpg (demande playwright)."""
import json,re
from pathlib import Path
from playwright.sync_api import sync_playwright
R=Path(__file__).resolve().parent.parent
L=json.loads((R/'outils/langues.json').read_text('utf8'))
frise=re.search(r'<div class="frise">(.*?)</div>\s*<div class="pied">',(R/'index.html').read_text('utf8'),re.S)[1]
css='''body{width:1200px;height:630px;overflow:hidden;position:relative}
.g{position:absolute;inset:0 430px 0 0;padding:44px 40px 40px 48px;display:flex;flex-direction:column}
h1{font-size:106px;line-height:.9;margin:0 0 30px}.an span{width:58px;font-size:27px}.an svg{left:58px;width:calc(100% - 58px)}.frise{min-height:0;gap:4px}
img{position:absolute;right:0;top:0;width:430px;height:630px;object-fit:cover;object-position:50% 0}'''
with sync_playwright() as p:
    b=p.chromium.launch()
    for l,U in L.items():
        f=R/f'_partage.html'
        f.write_text(f'<meta charset=utf-8><link rel=stylesheet href=style.css><style>{css}</style><div class=g><h1><span>Alcide Déglisière</span> <span>{U["h1b"]}</span></h1><div class=frise>{frise}</div></div><img src=img/carnet-aout-1915.jpg>','utf8')
        g=b.new_page(viewport=dict(width=1200,height=630));g.goto(f.as_uri());g.wait_for_timeout(500);g.screenshot(path=str(R/f'img/partage-{l}.jpg'),type='jpeg',quality=88);f.unlink()
