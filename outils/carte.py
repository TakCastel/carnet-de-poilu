"""Construit carte.json (étapes, lieux, fond) à partir de source/trajets.txt, lieux.json et fond.json.
trajets.txt : une ligne par jour de déplacement, les étapes séparées par « > ». lieux.json : longitude, latitude."""
import json, datetime as D
from pathlib import Path
R = Path(__file__).resolve().parent.parent
L = json.loads((R/'source/lieux.json').read_text('utf8'))
NOM = {'Châlons-en-Champagne':'Châlons-sur-Marne','Charleville-Mézières':'Mézières','Mareuil-sur-Ay':'Mareuil'}   # noms de l'époque
noms, etapes = list(L), []
for l in (R/'source/trajets.txt').read_text('utf8').splitlines():
    if not l.strip(): continue
    j = (D.date.fromisoformat(l[:10])-D.date(1914,7,31)).days
    for p in l[11:].strip().split('>'):
        i = noms.index(p)
        if not etapes or etapes[-1][1]!=i: etapes.append([j,i])
V = json.loads((R/'source/voies.json').read_text('utf8'))
voies = {}                       # « lieu-lieu » : tracé le long des rails
for k,p in V.items():
    a,b = k.split('>'); voies[f'{noms.index(a)}-{noms.index(b)}'] = p
G = json.loads((R/'source/villages.json').read_text('utf8'))
for g in G: g[0] = NOM.get(g[0],g[0])
d = dict(voies=voies,villages=G,lieux=[[NOM.get(n,n),*L[n]] for n in noms],etapes=etapes,fond=json.loads((R/'source/fond.json').read_text('utf8')))
(R/'carte.json').write_text(json.dumps(d,ensure_ascii=False,separators=(',',':')),'utf8')
print(len(noms),'lieux,',len(etapes),'étapes')
