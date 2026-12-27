"""Prépare source/villages.json : ce qu'on dessine sur la carte vue de près (script de travail : attend
communes.geojson et villes_tout.json dans le dossier courant).
Une ligne par lieu : nom, longitude et latitude en millièmes, dessin, échelle d'apparition (en dixièmes), 1 si le carnet le cite."""
import json, math, re
from pathlib import Path
R = Path(__file__).resolve().parent.parent
L = json.loads((R/'source/lieux.json').read_text('utf8'))
FORT = {'Fort du Rozelier','Fort de Marre','Fort de Tavannes','Souville','Regret'}
CASERNE = {'Caserne Miribel','Caserne Marceau','Caserne Chevert'}
COTE = {'Mort-Homme','Cote 304','Cote 242'}
BOIS = {'Bois Bourrus','Grand Chênas'}
FERME = {'Ferme Sébastopol','Hauts Chemins','Pozzo Moretto','Lochères'}
RIEN = {'Camargue'}
VILLES = json.loads(Path('villes_tout.json').read_text())
norm = lambda s: re.sub('[^a-z]','',s.lower().translate(str.maketrans('éèêëàâîïôûùçœ','eeeeaaiiouuco')))
km = lambda a,b,c,d: math.hypot((a-c)*111.3*math.cos(math.radians((b+d)/2)),(b-d)*111.3)
par = {}
for n,x,y,p,_ in VILLES: par.setdefault(norm(n),[]).append((x,y,p))
def cherche(n,x,y,r):
    c=[(km(x,y,a,b),a,b,p) for a,b,p in par.get(norm(n),[])]
    c=[q for q in c if q[0]<r]
    return min(c) if c else None
# dessin : 0 village, 1 bourg, 2 ville, 3 grande ville, 4 fort, 5 caserne, 6 hauteur, 7 bois, 8 ferme
def genre(n,x,y):
    for s,g in((FORT,4),(CASERNE,5),(COTE,6),(BOIS,7),(FERME,8)):
        if n in s: return g
    c=cherche(n,x,y,6); p=c[3] if c else 0
    return 3 if p>90000 or n=='Verdun' else 2 if p>14000 else 1 if p>2500 else 0
tous=[[n,x,y,genre(n,x,y),1] for n,(x,y) in L.items() if n not in RIEN]
cites=[(t[1],t[2]) for t in tous]
def ajoute(n,x,y,p):
    if p<2500: return          # seulement des bourgs et des villes, comme repères
    d=min(km(x,y,a,b) for a,b in cites)
    front=4.3<x<6.4 and 48.6<y<49.95 or 1.9<x<2.8 and 49.4<y<50
    if .9<d<(32 if front else 9): tous.append([n,x,y,2 if p>14000 else 1 if p>2500 else 0,0])
for f in json.load(open('fr/communes-version-simplifiee.geojson'))['features']:
    g=f['geometry']
    if not g: continue
    r=max((g['coordinates'] if g['type']=='MultiPolygon' else [g['coordinates']]),key=lambda q:len(q[0]))[0]
    x=sum(q[0] for q in r)/len(r);y=sum(q[1] for q in r)/len(r);n=f['properties']['nom']
    if n in L: continue
    c=cherche(n,x,y,5); ajoute(n,*(c[1:] if c else (x,y,0)))
for n,x,y,p,pays in VILLES:
    if pays!='FR' and n not in L: ajoute(n,x,y,p)
# Chacun apparaît quand il a la place : on compare aux lieux plus importants déjà posés
X=lambda x:x*73; Y=lambda y:-math.log(math.tan(math.pi/4+y*math.pi/360))*4183
RANG={3:0,2:1,4:2,5:3,1:4,0:5,8:5,6:3,7:3}
tous.sort(key=lambda t:(-t[4],RANG[t[3]]));LARG=[26,32,40,50,22,26,26,26,18];poses=[];out=[]
for n,x,y,g,c in tous:
    a,b=X(x),Y(y);k=3.2 if g==3 else 4 if g==2 else 5
    if not c:
        k=max(k,8)
        if any(math.hypot(a-u,b-v)<9 for u,v,h in poses): continue
    for u,v,h in poses:
        d=max(abs(a-u)*1,abs(b-v)*1.35)
        if d<8: k=max(k,(LARG[g]+LARG[h])/2*1.25/max(d,.05))
    if k>75: continue
    poses.append((a,b,g));out.append([n,round(x*1000),round(y*1000),g,round(k*10),c])
(R/'source/villages.json').write_text('[\n'+',\n'.join(json.dumps(o,ensure_ascii=False,separators=(',',':')) for o in out)+'\n]\n','utf8')
print(len(out),'lieux dessinés, dont',sum(o[5] for o in out),'du carnet', [sum(o[3]==i for o in out) for i in range(9)])
