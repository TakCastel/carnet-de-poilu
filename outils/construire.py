"""Construit index.html à partir de source/carnet.txt. Usage : python3 outils/construire.py"""
import re, html, datetime as D
from pathlib import Path
R = Path(__file__).resolve().parent.parent
L = [''] + (R/'source/carnet.txt').read_text('utf8').split('\n')   # L[n] = ligne n
W = ['lundi','mardi','mercredi','jeudi','vendredi','samedi','dimanche']
MO = ['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre']
MI = {m:i+1 for i,m in enumerate(MO)}; MI['aout'] = 8
A, Z = D.date(1914,7,31), D.date(1919,2,2)
wd, mo = '|'.join(W), '|'.join(MI)
J = D.timedelta(1)

# Ce que le texte ne dit pas par sa forme : souvenirs ajoutés après coup, historique du régiment, lettres, titres.
def plage(*r): return {n for a,b in r for n in range(a,b+1)}
SOUV = plage((339,339),(628,628),(785,787),(797,797),(929,930),(1093,1097),(1106,1109),(1795,1795),(1805,1807))
HIST = plage((1104,1104),(1124,1124))
LETTRES = [(1112,1119),(1565,1572),(1576,1582),(1704,1709),(2034,2044),(2045,2054),(2056,2067)]
LET = {n:i for i,(a,b) in enumerate(LETTRES) for n in range(a,b+1)}
TITRES = {124:'Marre',480:'Aux avant-postes (jumelles d’Ornes)',1496:'Retour de permission en Italie',1849:'Les derniers jours de la guerre'}
SAUT = {56,57,58,120,1110,1922,1924,2027,2028} 
FORCE = {47:D.date(1914,7,31),207:D.date(1914,11,14),359:D.date(1915,4,7),557:D.date(1915,9,29),971:D.date(1916,7,17),
         1126:D.date(1917,4,1),1129:D.date(1917,6,4),1475:D.date(1918,1,8),1477:None,1796:D.date(1918,6,4),1797:D.date(1918,6,6),1798:D.date(1918,6,9),
         1799:None,1803:D.date(1918,8,16),1809:D.date(1918,10,18),1812:D.date(1918,10,19),1858:None,1887:D.date(1918,11,11),1918:None,2000:None,2002:None,2019:None}
PERM = [(D.date(*a),D.date(*b)) for a,b in [((1915,11,21),(1915,12,1)),((1916,7,14),(1916,7,25)),((1917,7,8),(1917,7,20)),((1917,9,3),(1917,9,16)),
        ((1918,1,8),(1918,1,26)),((1918,10,18),(1918,10,29)),((1918,11,14),(1919,1,15))]]
perm = lambda d: any(a<=d<=b for a,b in PERM)

rx = re.compile(rf'^\s*(?:le\s+)?(?:({wd})\s*(?:le\s+)?(\d{{1,2}})(?:er)?(?!\d)|(\d{{1,2}})(?:er)?\s+(?={mo}))\s*(?:({mo})\b)?\.?\s*(19\d\d|19(?= on casse))?',re.I)
rl = re.compile(r'^\s*le (\d{1,2})(?:er)?\b(?!\s*h)',re.I)
rw = re.compile(rf'^\s*({wd})\b\.?',re.I)

def lire(n,cur):
    """(date, longueur du préfixe) si la ligne ouvre un nouveau jour."""
    l = L[n]; m = rx.match(l)
    if n in FORCE:
        return (FORCE[n], m.end() if m else 0) if FORCE[n] else None
    if m:
        w = W.index(m[1].lower()) if m[1] else None; j = int(m[2] or m[3])
        c = [d for k in range(-2,75) if (d:=cur+J*k).day==j and (w is None or d.weekday()==w)]
        if m[4]:
            bon = [d for d in c if d.month==MI[m[4].lower()]]
            c = bon or (c if w is not None else [])
        if c and (c[0]-cur).days<46: return max(c[0],cur), m.end()
        if m[4] and m[5] and len(m[5])==4:
            try: d = D.date(int(m[5]),MI[m[4].lower()],j)
            except ValueError: return None
            if d>=cur: return d, m.end()
        return None
    m = rl.match(l)
    if m and n>1918:
        for k in range(0,20):
            if (cur+J*k).day==int(m[1]): return cur+J*k, 0
    m = rw.match(l)
    if m and not re.match(r'\s*\d',l[m.end():]):
        return cur+J*((W.index(m[1].lower())-cur.weekday())%7), m.end()
    return None

def net(t):
    t = t.replace('\ufffc.','[…].').replace('\ufffc','')
    t = re.sub(r'\s+',' ',t).strip()
    t = re.sub(r'(?:\.\s?){4,}','…',t)
    t = re.sub(r'\s*!\s*!(?:\s*!)*',lambda m:'\u00a0'+'!'*m[0].count('!'),t)
    t = re.sub(r' ([!?:;»])','\u00a0\\1',t).replace('« ','«\u00a0').replace("'",'’')
    return html.escape(t,quote=False)

couverts, blocs, cur = set(), [], A
for n in range(47,len(L)):
    t = L[n]
    if not t.strip() or t.strip() in '…' or n in SAUT: continue
    if n==481: blocs.append(dict(k='sous',t=net(t))); continue
    if n==125 or n==1496 or n in TITRES:
        if n==1496: cur = D.date(1918,1,27); blocs.append(dict(k='jour',d=cur,p=[],n=0)); couverts.add(cur)
        blocs.append(dict(k='titre',t=TITRES.get(n,net(t)),s='6 septembre 1914 au 7 octobre 1914' if n==124 else ''))
        continue
    if n in LET:
        if n==1565: cur=D.date(1918,3,3)
        if not(blocs and blocs[-1]['k']=='lettre' and blocs[-1]['i']==LET[n]): blocs.append(dict(k='lettre',i=LET[n],p=[]))
        blocs[-1]['p'].append(net(t)); continue
    if n in SOUV or n in HIST:
        k = 'souvenir' if n in SOUV else 'histo'
        if blocs[-1]['k']!=k: blocs.append(dict(k=k,p=[]))
        blocs[-1]['p'].append(net(t)); continue
    r = lire(n,cur)
    if r:
        d,fin = r; reste = t[fin:]
        if re.match(rf'\s*(,|et\b|à lundi|au \d|{wd})',reste,re.I): reste = t
        reste = re.sub(r'^[\s.,:–-]+','',reste) if reste is not t else t
        if not(blocs and blocs[-1]['k']=='jour' and blocs[-1]['d']==d): blocs.append(dict(k='jour',d=d,p=[],n=0))
        cur = d; couverts.add(d)
    else:
        reste = t
        if blocs[-1]['k']!='jour': blocs.append(dict(k='jour',d=None,p=[],n=0))
    s = net(reste)
    if s: blocs[-1]['p'].append(s); blocs[-1]['n'] += len(s)
    # jours cités ensemble : « Mardi 23, mercredi 24 et jeudi 25 », « Du 14 au 21 »
    for m in re.finditer(rf'\b({wd}) (\d{{1,2}})\b',t[8:],re.I):
        for k in range(1,9):
            x = cur+J*k
            if x.day==int(m[2]) and x.weekday()==W.index(m[1].lower()):
                couverts.add(x)
                if m.start()>40: cur = x
    m = re.match(r'\s*(?:du|de lundi) (\d{1,2}) (?:au|à lundi) (\d{1,2})',t,re.I)
    if m and int(m[2])>int(m[1]):
        for q in range(int(m[1]),int(m[2])+1): couverts.add(cur.replace(day=q))

# Volume écrit par jour
vol = {}
last = A
for b in blocs:
    if b['k']=='jour':
        last = b['d'] or last; vol[last] = vol.get(last,0)+b['n']
for x in couverts: vol.setdefault(x,20)
total = (Z-A).days+1
muets = total-len([d for d in vol if A<=d<=Z])

def frise():
    out = []
    for y in range(1914,1920):
        k = b = ''
        for i in range(366):
            d = D.date(y,1,1)+J*i
            if d.year!=y or d not in vol or not A<=d<=Z: continue
            h = round(min(1,(max(vol[d],14)/800)**.55)*100)
            s = f'M{i*4} {100-h}h3v{h}h-3z'
            if perm(d): b += s
            else: k += s
        out.append(f'<div class="an" data-an="{y}"><span>{y}</span><svg viewBox="0 0 1464 100" preserveAspectRatio="none" aria-hidden="true"><path d="{k}"/><path class="p" d="{b}"/></svg></div>')
    return '\n'.join(out)

fr = lambda d: f'{W[d.weekday()]} {"1er" if d.day==1 else d.day} {MO[d.month-1]} {d.year}'
corps, seg = [], None
def ouvrir(d):
    global seg
    cle = (d.year,d.month,perm(d))
    if cle==seg: return
    if seg: corps.append('</div></section>')
    prem = not seg or seg[:2]!=cle[:2]
    tag = f'<h2 id="m{d.year}-{d.month:02d}">' if prem else '<h2 class="suite">'
    corps.append(f'<section class="mois{" perm" if cle[2] else ""}">{tag}{MO[d.month-1]} <small>{d.year}</small></h2><div class="jours">')
    seg = cle
def para(ps): return ''.join(f'<p>{p}</p>' for p in ps)
def vides(a,b):
    """jours sans texte, de a à b exclus"""
    while a<b:
        if a not in couverts:
            ouvrir(a); corps.append(f'<i class="vide" id="j{a}">{a.day}</i>')
        a += J
prev = A-J; vus = set(); fini = False
for no,b in enumerate(blocs):
    if b['k']=='jour':
        d = b['d']
        if d and d>prev: vides(prev+J,d)
        if d: ouvrir(d); prev = max(prev,d)
        ident = f' id="j{d}"' if d and d not in vus else ''
        if d: vus.add(d)
        lab = f'<h3><time datetime="{d}"><span>{W[d.weekday()]}</span> {'1er' if d.day==1 else d.day}</time></h3>' if d else ''
        corps.append(f'<article{ident}>{lab}<div>{para(b["p"])}</div></article>')
        if d==D.date(1915,8,28): corps.append('<figure><img src="img/carnet-aout-1915.jpg" width="1000" height="1542" loading="lazy" alt="Page manuscrite du carnet, à petits carreaux, écrite à l’encre du 24 au 28 août 1915."><figcaption>La page du carnet, du 24 au 28 août 1915.</figcaption></figure>')
    elif b['k']=='titre':
        d = next((x['d'] for x in blocs[no+1:] if x['k']=='jour' and x['d']),None)
        if d and d>prev: vides(prev+J,d); ouvrir(d); prev = d-J
        corps.append(f'<h3 class="titre">{b["t"]}'+(f'<small>{b["s"]}</small>' if b['s'] else '')+'</h3>')
    elif b['k']=='sous': corps.append(f'<p class="sous">{b["t"]}</p>')
    elif b['k']=='souvenir': corps.append(f'<aside class="souvenir">{para(b["p"])}</aside>')
    elif b['k']=='histo': corps.append(f'<aside class="histo">{para(b["p"])}</aside>')
    elif b['k']=='lettre':
        if b['i']==0:
            vides(prev+J,D.date(1916,12,11)); prev = D.date(1916,12,11); couverts.add(prev); vol[prev]=640
            corps.append('</div></section><section class="adieu" id="j1916-12-11"><div>'+para(b['p'])+'</div></section>'); seg = None
            continue
        if b['i']>=4 and not fini:
            fini = True; corps.append('</div></section><section class="fin"><h2>C’est fini&nbsp;!</h2><p>La guerre et le sale métier militaire ne sont plus qu’un mauvais rêve…</p></section><section class="lettres">'); seg = None
        corps.append('<blockquote class="lettre">'+para(b['p'])+'</blockquote>')
corps.append('</section>')
nav = ''.join(f'{min(100,round((max(vol[d],14)/800)**.55*100)) if d in vol else 0}{"p" if perm(d) and d in vol else ""},' for d in (A+J*i for i in range(total)))
page = (R/'outils/gabarit.html').read_text('utf8')
for k,v in dict(FRISE=frise(),CORPS='\n'.join(corps),NAV=nav.rstrip(',')).items(): page = page.replace('{{'+k+'}}',v)
(R/'index.html').write_text(page,'utf8')
print(total,'jours,',muets,'sans texte ;',len(vus),'jours datés ;',len(page)//1024,'Ko')
