"""Refait les images de partage img/partage-*.jpg (demande playwright)."""
import json
from pathlib import Path
from playwright.sync_api import sync_playwright
R=Path(__file__).resolve().parent.parent
L=json.loads((R/'outils/langues.json').read_text('utf8'))
css='''body{width:1200px;height:630px;overflow:hidden;position:relative}
h1{position:absolute;left:48px;top:46px;width:690px;font:400 170px/.88 var(--gothique);margin:0;text-wrap:balance}h1 span{width:max-content;white-space:nowrap}
img{position:absolute;object-fit:cover}
.a{right:0;top:0;width:452px;height:630px;object-position:50% 30%}
.c{left:0;bottom:0;width:748px;object-position:0 11%}'''
with sync_playwright() as p:
    b=p.chromium.launch()
    for l,U in L.items():
        f=R/f'_partage.html'
        f.write_text(f'<meta charset=utf-8><link rel=stylesheet href=style.css><style>{css}</style><h1><span>{U["titre"]}</span> <span>Alcide Déglisière</span></h1><img class=c src=img/carnet-aout-1915.jpg><img class=a src=img/portrait-alcide.jpg>','utf8')
        g=b.new_page(viewport=dict(width=1200,height=630));g.goto(f.as_uri());g.wait_for_timeout(500);g.evaluate('()=>{const h=document.querySelector("h1"),c=document.querySelector(".c");let f=170;while((h.offsetHeight>330||[...h.children].some(e=>e.offsetWidth>655))&&f>80)h.style.fontSize=--f+"px";c.style.height=630-h.offsetTop-h.offsetHeight-44+"px"}');g.screenshot(path=str(R/f'img/partage-{l}.jpg'),type='jpeg',quality=88);f.unlink()
