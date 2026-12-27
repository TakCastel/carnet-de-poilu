"""Prépare source/lieux.json et source/fond.json (script de travail : attend ne/, communes.json et trajets.txt dans le dossier courant)."""
import json,re,unicodedata,math
n=lambda s:re.sub('[^a-z0-9]','',unicodedata.normalize('NFD',s.lower().replace('œ','oe')).encode('ascii','ignore').decode())
C=json.load(open('communes.json'))
M={'Le Chesne':(4.765,49.517),'Hauts Chemins':(4.665,49.612),'Jardin-Fontaine':(5.352,49.166),'Fort du Rozelier':(5.483,49.118),'Fort de Marre':(5.300,49.212),'Bois Bourrus':(5.283,49.208),'Mort-Homme':(5.251,49.228),'Cote 304':(5.204,49.224),'Champlon':(5.62,49.085),'Saint-Maurice':(5.638,49.163),'Souville':(5.437,49.187),'Fort de Tavannes':(5.470,49.181),'Caserne Marceau':(5.424,49.170),'Caserne Miribel':(5.392,49.166),'Caserne Chevert':(5.418,49.150),'Cote 242':(5.50,49.24),'Grand Chênas':(5.505,49.252),'Regret':(5.325,49.144),'Nixéville':(5.262,49.115),'Blercourt':(5.236,49.112),'Lempire-aux-Bois':(5.299,49.104),'Landrecourt':(5.339,49.089),'Rignaucourt':(5.23,48.95),'Sommaisne':(5.184,48.919),'Beauzée':(5.184,48.967),'La Grange-aux-Bois':(4.955,49.079),'Lochères':(5.047,49.112),'Normée':(4.057,48.797),'La Chapelle-sous-Orbais':(3.753,48.91),'Senard':(5.045,49.003),'Mareuil-sur-Ay':(4.036,49.049),'Lawarde':(2.325,49.702),'Berny-sur-Noye':(2.352,49.771),'Ferme Sébastopol':(2.432,49.76),'Terron-lès-Vendresse':(4.765,49.615),'Monaco':(7.4246,43.7384),'Camargue':(4.55,43.52),
'Rezzato':(10.3173,45.5118),'Gavardo':(10.4408,45.5877),'Vobarno':(10.4987,45.6415),'Sabbio Chiese':(10.4219,45.6559),'Barghe':(10.4078,45.6783),'Nozza':(10.388,45.70),'Vestone':(10.3961,45.7078),'Lavenone':(10.4393,45.7385),'Idro':(10.4734,45.7361),'Peschiera':(10.6861,45.4391),'Castelnovo':(11.4594,45.6156),'Caldogno':(11.503,45.612),'San Pietro in Gu':(11.6736,45.6088),'Cittadella':(11.7845,45.6452),'Rossano Veneto':(11.8037,45.7031),'Riese':(11.918,45.7286),'Altivole':(11.9562,45.7537),'Caerano di San Marco':(11.9985,45.7816),'Onigo di Piave':(11.972,45.858),'Cornuda':(12.006,45.8315),'Coste di Maser':(11.963,45.80),'Crespignaga':(11.935,45.795),'Castelfranco Veneto':(11.9276,45.6715),'Santhià':(8.1701,45.368),'Vercelli':(8.4199,45.3216),'Mazzano':(10.3539,45.5201),'Nuvolera':(10.3692,45.5322),'Paitone':(10.4023,45.5521),'Lonato':(10.4773,45.4608),'Soave':(11.2459,45.4196),'Montebello Vicentino':(11.3827,45.4592),'Montorso':(11.3602,45.4909),'Caldiero':(11.1774,45.4144),'Sommacampagna':(10.8438,45.4053),'Santa Lucia di Valeggio':(10.775,45.365),'Pozzo Moretto':(10.815,45.355),'Ponti sul Mincio':(10.6851,45.4121),'Sirmione':(10.6051,45.4974),'Desenzano':(10.5356,45.4713),'Rivoltella':(10.562,45.461),'San Martino della Battaglia':(10.598,45.443),'Salionze':(10.7226,45.4049),'Custoza':(10.795,45.377),'Vintimille':(7.6087,43.7896),'Vicence':(11.5475,45.5467),'Vérone':(10.9844,45.4299),'Milan':(9.19,45.4642),'Turin':(7.6868,45.0705),'Gênes':(8.9444,44.4048)}
D={'Arques':'62','Breteuil':'60','Chagny':'08','Chaumont':'52','Chelles':'77','Clermont':'60','Damery':'51','Gondreville':'54','Grandville':'10','Marre':'55','Remicourt':'51','Saint-Denis':'93','Saint-Nazaire':'44','Saint-Omer':'62','Valence':'26','Verdun':'55'}
L={}
for l in open('trajets.txt'):
    for p in l[11:].strip().split('>'):
        if p in L: continue
        if p in M: L[p]=M[p];continue
        c=C.get(n(p)) or C.get(n(re.sub(r"^(Le|La|Les) ",'',p)))
        if not c: print('??',p);continue
        if len(c)>1:
            d=[x for x in c if x[2].startswith(D.get(p,'zz'))]
            if len(d)!=1: print('double',p,c)
            c=d or c
        L[p]=(round(c[0][0],3),round(c[0][1],3))
json.dump(L,open('lieux.json','w'),ensure_ascii=False,indent=0)
# contrôle : étapes trop longues dans la même journée
pr=None
for l in open('trajets.txt'):
    for p in l[11:].strip().split('>'):
        if pr and p in L:
            a,b=L[pr],L[p];k=math.hypot((a[0]-b[0])*73,(a[1]-b[1])*111)
            if k>150: print(l[:10],pr,'>',p,round(k),'km')
        pr=p
# fond : terres et rivières dans la fenêtre utile, simplifiées
X0,Y0,X1,Y1=-22,33,36,61
R0=(-6,41.5,16,52.5)
def simp(P,e):
    if len(P)<3: return P
    keep=[0,len(P)-1];st=[(0,len(P)-1)]
    while st:
        i,j=st.pop();(ax,ay),(bx,by)=P[i],P[j];dx,dy=bx-ax,by-ay;q=math.hypot(dx,dy) or 1e-9;m=0;k=0
        for t in range(i+1,j):
            d=abs(dx*(P[t][1]-ay)-dy*(P[t][0]-ax))/q if q>1e-8 else math.hypot(P[t][0]-ax,P[t][1]-ay)
            if d>m:m,k=d,t
        if m>e: keep.append(k);st+=[(i,k),(k,j)]
    return [P[k] for k in sorted(keep)]
def clip(P):
    for ax,v,s in((0,X0,1),(0,X1,-1),(1,Y0,1),(1,Y1,-1)):
        o=[]
        for a,b in zip(P,P[1:]+P[:1]):
            ia,ib=(a[ax]-v)*s>=0,(b[ax]-v)*s>=0
            if ia:o.append(a)
            if ia!=ib:
                t=(v-a[ax])/(b[ax]-a[ax]);o.append([a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])])
        P=o
        if not P:break
    return P
flat=lambda P:[round(v*1000) for p in P for v in p[:2]]
def alleger(P):
    """côtes lointaines : bien plus grossières, sans toucher à la zone utile"""
    loin=lambda p:not(R0[0]<p[0]<R0[2] and R0[1]<p[1]<R0[3]);o=[];run=[]
    for p in P:
        if loin(p): run.append(p)
        else:
            if run: o+=simp(run,.05);run=[]
            o.append(p)
    return o+(simp(run,.05) if run else [])
terre=[]
for f in json.load(open('ne/geojson/ne_10m_land.geojson'))['features']:
    g=f['geometry']
    for poly in(g['coordinates'] if g['type']=='MultiPolygon' else [g['coordinates']]):
        r=[p[:2] for p in poly[0]];h=len(r)//2
        c=clip(r[:-1])
        if c:
            xs=[p[0] for p in c];ys=[p[1] for p in c];dedans=max(xs)>R0[0] and min(xs)<R0[2] and max(ys)>R0[1] and min(ys)<R0[3]
            if not dedans and (max(xs)-min(xs))*(max(ys)-min(ys))<.15: continue
        if len(c)>8: h=len(c)//2;s=simp(c[:h+1],.006)[:-1]+simp(c[h:]+c[:1],.006);terre.append(flat(alleger(s)))
eau=[];rivieres=[];vus=set()
for fn in('ne_10m_rivers_lake_centerlines','ne_10m_rivers_europe'):
    for f in json.load(open(f'ne/geojson/{fn}.geojson'))['features']:
        g=f['geometry']
        if not g: continue
        for ln in(g['coordinates'] if g['type']=='MultiLineString' else [g['coordinates']]):
            P=[p[:2] for p in ln if -11<p[0]<24 and 37<p[1]<56]
            if len(P)>3:
                q={k.lower():v for k,v in f['properties'].items()};b=q.get('name_fr') or q.get('name') or ''
                eau.append(flat(simp(P,.004 if any(R0[0]<p[0]<R0[2] and R0[1]<p[1]<R0[3] for p in P) else .04)));rivieres.append([b]+[q.get('name_'+l) or b for l in('en','de','it','es')] if b else 0)
lac=[]
for fn in('ne_10m_lakes','ne_10m_lakes_europe'):
    for f in json.load(open(f'ne/geojson/{fn}.geojson'))['features']:
        g=f['geometry']
        if not g: continue
        for poly in(g['coordinates'] if g['type']=='MultiPolygon' else [g['coordinates']]):
            P=[p[:2] for p in poly[0]]
            if all(-11<p[0]<24 and 37<p[1]<56 for p in P) and (max(p[0] for p in P)-min(p[0] for p in P)>.12 or all(R0[0]<p[0]<R0[2] and R0[1]<p[1]<R0[3] for p in P)): 
                s=simp(P[:len(P)//2+1],.003)[:-1]+simp(P[len(P)//2:],.003)
                if len(s)>5:lac.append(flat(s))
# montagnes : petits reliefs semés au hasard, sans se toucher, dans chaque massif
import random
random.seed(1914);monts=[]
def dedans(x,y,r):
    c=False
    for (a,b),(d,e) in zip(r,r[1:]+r[:1]):
        if (b>y)!=(e>y) and x<(d-a)*(y-b)/(e-b)+a:c=not c
    return c
GR={'ALPS':(3,.30),'PYRENEES':(3,.24),'Massif Central':(1,.36),'Jura':(2,.20),'Vosges':(2,.17),'APPENNINI':(2,.30),'Ardennes':(0,.26),'Cord. Cantábrica':(2,.3),'Corse':(2,.3),'Cambrian Mts.':(1,.3),'Dinaric Alps':(2,.34)}
for f in json.load(open('ne/geojson/ne_10m_geography_regions_polys.geojson'))['features']:
    p={k.lower():v for k,v in f['properties'].items()};g=f['geometry']
    if p.get('name') not in GR: continue
    t,ec=GR[p['name']];r=[q[:2] for q in max((g['coordinates'] if g['type']=='MultiPolygon' else [g['coordinates']]),key=lambda q:len(q[0]))[0]]
    xs=[q[0] for q in r];ys=[q[1] for q in r];ici=[]
    for _ in range(6000):
        x,y=random.uniform(min(xs),max(xs)),random.uniform(min(ys),max(ys))
        if x<22 and dedans(x,y,r) and all(((x-a)*.7)**2+((y-b)*1.25)**2>ec*ec*.55 for a,b,_ in ici): ici.append((x,y,t))
    monts+=ici
monts.sort(key=lambda m:-m[1])
print(len(monts),'reliefs')
# noms des grands fleuves : la source mélange les langues
T={'Meuse':'Meuse Meuse Maas Mosa Mosa','Moselle':'Moselle Moselle Mosel Mosella Mosela','Rhin':'Rhin Rhine Rhein Reno Rin','Rhône':'Rhône Rhône Rhône Rodano Ródano','Danube':'Danube Danube Donau Danubio Danubio',
'Escaut':'Escaut Scheldt Schelde Schelda Escalda','Pô':'Pô Po Po Po Po','Loire':'Loire Loire Loire Loira Loira','Seine':'Seine Seine Seine Senna Sena','Garonne':'Garonne Garonne Garonne Garonna Garona','Marne':'Marne Marne Marne Marna Marne',
'Saône':'Saône Saône Saône Saona Saona','Dordogne':'Dordogne Dordogne Dordogne Dordogna Dordoña','Tamise':'Tamise Thames Themse Tamigi Támesis','Tibre':'Tibre Tiber Tiber Tevere Tíber','Tage':'Tage Tagus Tajo Tago Tajo','Èbre':'Èbre Ebro Ebro Ebro Ebro','Adige':'Adige Adige Etsch Adige Adigio',
'Adour':'Adour Adour Adour Adour Adour','Aar':'Aar Aare Aare Aar Aar','Durance':'Durance Durance Durance Durance Durance','Tessin':'Tessin Ticino Tessin Ticino Tesino','Drave':'Drave Drava Drau Drava Drava','Save':'Save Sava Save Sava Sava'}
AUTRES={'Maas':'Meuse','Mosel':'Moselle','Rhein':'Rhin','Rhine':'Rhin','Rhne':'Rhône','Donau':'Danube','Schelde':'Escaut','Po':'Pô','Thames':'Tamise','Tevere':'Tibre','Tejo':'Tage','Tajo':'Tage','Ebro':'Èbre','Ticino':'Tessin','Drau':'Drave','Sava':'Save'}
for i,q in enumerate(rivieres):
    if q:
        n=AUTRES.get(q[0],q[0])
        if n in T: rivieres[i]=T[n].split()
json.dump(dict(terre=terre,eau=eau,rivieres=rivieres,lac=lac,monts=[v for m in monts for v in(round(m[0]*1000),round(m[1]*1000),m[2])]),open('fond.json','w'),ensure_ascii=False,separators=(',',':'))
