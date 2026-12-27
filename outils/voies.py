"""Itinéraires le long des voies ferrées et routes, pour les étapes de plus de 12 km. À lancer depuis la racine du dépôt, avec
ne/geojson/ne_10m_railroads.geojson et ne_10m_roads.geojson (github.com/nvkelso/natural-earth-vector). Attention : écrase source/voies.json, où les trajets courts viennent
ensuite de routing.openstreetmap.de (profil à pied). Coordonnées en dix-millièmes de degré."""
import json,math,heapq,collections
L=json.load(open('source/lieux.json'))
B=(-3.2,42.9,12.6,51.3)
km=lambda a,b:math.hypot((a[0]-b[0])*111.3*math.cos(math.radians((a[1]+b[1])/2)),(a[1]-b[1])*111.2)
N=[];G=collections.defaultdict(list);idx={};lig=[]
def nd(p,l):
    k=(round(p[0],4),round(p[1],4))
    if k not in idx: idx[k]=len(N);N.append(k);lig.append(l)
    return idx[k]
c=0
for f,w in(('railroads',1),('roads',1.35)):
    for x in json.load(open(f'ne/geojson/ne_10m_{f}.geojson'))['features']:
        g=x['geometry']
        if not g or 'erry' in str(x['properties'].get('type','')): continue
        for l in(g['coordinates'] if g['type']=='MultiLineString' else [g['coordinates']]):
            c+=1;pr=None
            for p in l:
                if not(B[0]<p[0]<B[2] and B[1]<p[1]<B[3]): pr=None;continue
                n=nd(p,c)
                if pr is not None and pr!=n:
                    d=km(N[pr],N[n]);G[pr].append((n,d*w));G[n].append((pr,d*w))
                pr=n
gr=collections.defaultdict(list);S=.02
for i,p in enumerate(N): gr[int(p[0]//S),int(p[1]//S)].append(i)
def pres(p,r):
    a,b=int(p[0]//S),int(p[1]//S);q=int(r/1.4)+1
    return [(km(p,N[i]),i) for x in range(a-q,a+q+1) for y in range(b-q,b+q+1) for i in gr.get((x,y),()) if km(p,N[i])<=r]
for i,p in enumerate(N):                       # aiguillages : lignes voisines sans point commun
    for d,j in pres(p,1.2):
        if j>i and lig[i]!=lig[j]: G[i].append((j,d*2+.5));G[j].append((i,d*2+.5))
def route(a,b):
    A,Z=sorted(pres(a,7))[:12],dict((i,d) for d,i in sorted(pres(b,7))[:12])
    if not A or not Z: return None
    h=lambda i:km(N[i],b)
    D={};P={};Q=[]
    for d,i in A: D[i]=d*2.5;P[i]=None;heapq.heappush(Q,(D[i]+h(i),i))
    best=(1e9,None);lim=km(a,b)*1.75+15;vu=set()
    while Q:
        f,i=heapq.heappop(Q)
        if f>=min(best[0],lim): break
        if i in vu: continue
        vu.add(i)
        if i in Z and D[i]+Z[i]*2.5<best[0]: best=(D[i]+Z[i]*2.5,i)
        for j,w in G[i]:
            n=D[i]+w
            if n<D.get(j,1e9): D[j]=n;P[j]=i;heapq.heappush(Q,(n+h(j),j))
    if best[1] is None: return None
    o=[];i=best[1]
    while i is not None:o.append(N[i]);i=P[i]
    return o[::-1]
def simp(P,e):
    keep=[0,len(P)-1];st=[(0,len(P)-1)]
    while st:
        i,j=st.pop();(ax,ay),(bx,by)=P[i],P[j];dx,dy=bx-ax,by-ay;q=math.hypot(dx,dy) or 1e-9;m=k=0
        for t in range(i+1,j):
            d=abs(dx*(P[t][1]-ay)-dy*(P[t][0]-ax))/q
            if d>m:m,k=d,t
        if m>e: keep.append(k);st+=[(i,k),(k,j)]
    return [P[k] for k in sorted(set(keep))]
R={};pr=None;ok=ko=0
for l in open('source/trajets.txt'):
    for p in l[11:].strip().split('>'):
        if pr and pr!=p and km(L[pr],L[p])>12:
            k,inv=pr+'>'+p,p+'>'+pr
            if k not in R and inv not in R:
                r=route(L[pr],L[p])
                if r: R[k]=[round(v*10000) for q in simp(r,.003) for v in q];ok+=1
                else: ko+=1;print('droit :',k,round(km(L[pr],L[p])),'km')
        pr=p
json.dump(R,open('source/voies.json','w'),ensure_ascii=False,separators=(',',':'))
print(ok,'suivent les voies,',ko,'en ligne droite')
