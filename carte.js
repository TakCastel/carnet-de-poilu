/* Les deux cartes : la petite suit la lecture (grand écran), la grande rejoue tout le parcours en fin de page. */
(async()=>{
const boite=document.querySelector('.carte'),D=await(await fetch(boite.dataset.src)).json();
await document.fonts.load('16px "League Gothic"');
const calme=matchMedia('(prefers-reduced-motion: reduce)'),large=matchMedia('(min-width:1180px)');
/* Projection de Mercator, en « kilomètres » vers 49° nord */
const X=l=>l*73,Y=l=>-Math.log(Math.tan(Math.PI/4+l*Math.PI/360))*4183;
const trace=L=>{const p=new Path2D();L.forEach(P=>{for(let i=0;i<P.length;i+=2)p[i?'lineTo':'moveTo'](X(P[i]/1000),Y(P[i+1]/1000))});return p};
const ferme=L=>{const p=new Path2D();L.forEach(P=>{const q=trace([P]);q.closePath();p.addPath(q)});return p};
const terre=ferme(D.fond.terre),eau=trace(D.fond.eau),lac=ferme(D.fond.lac);
const E=D.etapes.map(([j,i])=>({j,n:D.lieux[i][0],x:X(D.lieux[i][1]),y:Y(D.lieux[i][2]),bleu:!!(V[j]&&V[j][1])})),N=E.length-1;
/* Tracé de chaque étape : le long des rails et des routes quand on les connaît, tout droit sinon */
let total=0;
E.forEach((e,i)=>{e.km=0;e.p=[e];e.l=[0];if(!i)return;
  const a=D.etapes[i-1][1],b=D.etapes[i][1],v=D.voies[a+'-'+b],w=v||D.voies[b+'-'+a],m=[];
  if(w){for(let k=0;k<w.length;k+=2)m.push({x:X(w[k]/1e4),y:Y(w[k+1]/1e4)});if(!v)m.reverse()}
  e.p=[E[i-1],...m,e];for(let k=1;k<e.p.length;k++)e.l.push(e.l[k-1]+Math.hypot(e.p[k].x-e.p[k-1].x,e.p[k].y-e.p[k-1].y));
  e.km=e.l[e.l.length-1];
  e.b=e.p.reduce((o,q)=>[Math.min(o[0],q.x),Math.min(o[1],q.y),Math.max(o[2],q.x),Math.max(o[3],q.y)],[1e9,1e9,-1e9,-1e9]);
  e.path=new Path2D();e.p.forEach((q,k)=>e.path[k?'lineTo':'moveTo'](q.x,q.y))});
const surVoie=(e,f)=>{const s=f*e.km;let k=1;while(k<e.l.length-1&&e.l[k]<s)k++;const q=(s-e.l[k-1])/(e.l[k]-e.l[k-1]||1),a=e.p[k-1],b=e.p[k];return{k,x:a.x+(b.x-a.x)*q,y:a.y+(b.y-a.y)*q}};
const tete=u=>{const i=Math.min(N,Math.floor(u)),f=u-i;return i<N&&f>0?surVoie(E[i+1],f):{k:0,x:E[i].x,y:E[i].y}};
const finDuJour=j=>{let a=0,b=N;while(a<b){const m=(a+b+1)>>1;E[m].j<=j?a=m:b=m-1}return a};
const BLANC='#fff',BLEU='#7f9cff',NOIR='#0c0d10',MER='#2b2f35';

function toile(cv){
  const cx=cv.getContext('2d'),t={larg:0,haut:0,cam:null};
  t.taille=()=>{const d=devicePixelRatio||1;t.larg=cv.clientWidth;t.haut=cv.clientHeight;cv.width=t.larg*d;cv.height=t.haut*d};
  t.cadrer=(b,marge,min)=>({x:(b[0]+b[2])/2,y:(b[1]+b[3])/2,k:1/Math.max((b[2]-b[0])/(t.larg-marge),(b[3]-b[1])/(t.haut-marge),min/t.larg)});
  t.viser=(c,g)=>{if(!t.cam)t.cam=c;else{t.cam.x+=(c.x-t.cam.x)*g;t.cam.y+=(c.y-t.cam.y)*g;t.cam.k*=Math.pow(c.k/t.cam.k,g)}
    return Math.abs(c.k/t.cam.k-1)<.004&&Math.hypot(c.x-t.cam.x,c.y-t.cam.y)*t.cam.k<.4};
  /* o : u (avancement), vieux (opacité de l'ancien), recent (étapes nettes), noms (étapes à nommer), police, point */
  t.peindre=o=>{
    const {larg,haut}=t,d=devicePixelRatio||1,{k}=t.cam,tx=larg/2-t.cam.x*k,ty=haut/2-t.cam.y*k,sx=x=>x*k+tx,sy=y=>y*k+ty;
    cx.setTransform(d,0,0,d,0,0);cx.fillStyle=MER;cx.fillRect(0,0,larg,haut);
    cx.setTransform(d*k,0,0,d*k,d*tx,d*ty);cx.lineJoin=cx.lineCap='round';
    cx.fillStyle=NOIR;cx.fill(terre);cx.strokeStyle='#8b939b';cx.lineWidth=.8/k;cx.stroke(terre);
    cx.strokeStyle='#454c55';cx.lineWidth=(k>4?1.6:.7)/k;cx.stroke(eau);cx.fillStyle=MER;cx.fill(lac);
    /* Le chemin parcouru : l'ancien s'efface, le récent est net */
    const n=Math.floor(o.u),p=tete(o.u),r=Math.max(0,n-o.recent),X0=-tx/k,Y0=-ty/k,X1=X0+larg/k,Y1=Y0+haut/k;
    const lot=(de,a,al,w)=>{cx.globalAlpha=al;cx.lineWidth=w/k;for(const bleu of[false,true]){cx.strokeStyle=bleu?BLEU:BLANC;for(let i=Math.max(1,de);i<=a;i++){const e=E[i];if(e.bleu===bleu&&e.b[0]<X1&&e.b[2]>X0&&e.b[1]<Y1&&e.b[3]>Y0)cx.stroke(e.path)}}cx.globalAlpha=1};
    lot(1,r,o.vieux,1.1);lot(r+1,n,.95,2);
    if(n<N&&o.u>n){const e=E[n+1];cx.beginPath();for(let q=0;q<p.k;q++)cx[q?'lineTo':'moveTo'](e.p[q].x,e.p[q].y);cx.lineTo(p.x,p.y);cx.strokeStyle=e.bleu?BLEU:BLANC;cx.lineWidth=2/k;cx.stroke()}
    cx.setTransform(d,0,0,d,0,0);
    /* Noms : dans l'ordre donné, jamais deux l'un sur l'autre */
    cx.font=o.police+'px "League Gothic"';cx.textBaseline='middle';const h=o.police/2+1,pris=[],vus=new Set();
    if(o.point)pris.push([sx(p.x)-7,sy(p.y)-7,sx(p.x)+7,sy(p.y)+7]);
    o.noms.forEach((e,z)=>{if(vus.has(e.n))return;vus.add(e.n);const a=sx(e.x),b=sy(e.y);if(a<4||a>larg-4||b<10||b>haut-10)return;
      const w=cx.measureText(e.n).width;cx.fillStyle=z?'#c3c9ce':BLANC;
      for(const x of[a+9,a-9-w]){if(x<4||x+w>larg-4||pris.some(q=>x<q[2]+4&&x+w>q[0]-4&&b-h<q[3]&&b+h>q[1]))continue;
        pris.push([x,b-h,x+w,b+h]);cx.lineWidth=4;cx.strokeStyle=NOIR;cx.strokeText(e.n,x,b);cx.fillText(e.n,x,b);break}
      cx.beginPath();cx.arc(a,b,2,0,7);cx.fill()});
    if(o.point){cx.fillStyle='#ff3b3b';cx.beginPath();cx.arc(sx(p.x),sy(p.y),5.5,0,7);cx.fill();cx.lineWidth=2;cx.strokeStyle=NOIR;cx.stroke()}
  };
  return t;
}
/* Étapes voisines, et le coin où il vit en ce moment */
function alentours(u,avant,apres,rayon){
  const t=tete(u),n=Math.floor(u),b=[t.x,t.y,t.x,t.y];
  for(let i=Math.max(0,n-14);i<=Math.min(N,n+6);i++)if((i>=n-avant&&i<=n+apres)||Math.hypot(E[i].x-t.x,E[i].y-t.y)<rayon){b[0]=Math.min(b[0],E[i].x);b[1]=Math.min(b[1],E[i].y);b[2]=Math.max(b[2],E[i].x);b[3]=Math.max(b[3],E[i].y)}
  return b;
}
const recents=(u,q)=>{const n=Math.floor(u),o=[E[Math.round(u)]];for(let i=n;i>=Math.max(0,n-q);i--)o.push(E[i]);return o};
const amorti=(dt,v)=>calme.matches?1:1-Math.exp(-dt/v);

/* ---------- Petite carte : elle avance et recule avec la lecture ---------- */
{
  const T=toile(boite.querySelector('canvas')),nom=boite.querySelector('strong');let u=0,but=0,av=0,af=0;
  const visible=()=>boite.classList.contains('on')&&large.matches;
  const image=h=>{
    const dt=Math.max(0,Math.min(50,h-av));av=h;
    u=Math.abs(but-u)<.004?but:u+(but-u)*amorti(dt,90);
    const pose=T.viser(T.cadrer(alentours(u,1,2,45),70,34),amorti(dt,320));
    T.peindre({u,vieux:.32,recent:10,noms:recents(u,24),police:15,point:true});
    const e=E[Math.round(u)];if(nom.textContent!==e.n)nom.textContent=e.n;
    af=(pose&&u===but)||!visible()?0:requestAnimationFrame(image);
  };
  const suivreLecture=()=>{
    const {jour,part}=lecture(),a=jour?finDuJour(jour-1):0,b=finDuJour(jour);
    but=a+(b-a)*Math.min(1,part/.8);
    if(Math.abs(but-u)>30){u=but;T.cam=null}
    if(!af&&visible()){av=performance.now();af=requestAnimationFrame(image)}
  };
  /* Rien à côté de la lettre de 1916 ni après la fin */
  const tranquilles=[...document.querySelectorAll('.adieu,.fin,.lettres,.parcours,.note')];
  const placer=()=>{
    const b=boite.offsetTop+boite.offsetHeight+30,on=large.matches&&document.getElementById('carnet').getBoundingClientRect().top<boite.offsetTop&&!tranquilles.some(e=>{const r=e.getBoundingClientRect();return r.top<b&&r.bottom>0});
    if(on!==boite.classList.contains('on')){boite.classList.toggle('on',on);if(on)T.taille()}
    if(on)suivreLecture();
  };
  addEventListener('scroll',placer,{passive:true});addEventListener('resize',()=>{if(large.matches)T.taille();placer()});placer();
}

/* ---------- Grande carte : tout le parcours, à rejouer ---------- */
{
  const S=document.querySelector('.parcours'),cv=S.querySelector('canvas'),T=toile(cv),bouton=S.querySelector('button'),lieu=S.querySelector('strong'),quand=S.querySelector('time');
  const REPERES=['Verdun','Paris','Hauts Chemins','Bordeaux','Nice','Vicence','Calais','Nantes','Lyon','Toulouse','Arles','Milan','Biarritz','Amiens','Modane','Tours','Turin','Lourdes','Gênes','Troyes','Chaumont','Marseille','Poitiers','Saint-Omer','Reims','Orléans','Sedan','Toul'].map(n=>E.find(e=>e.n===n)).filter(Boolean);
  const tout=E.reduce((o,e)=>e.b?[Math.min(o[0],e.b[0]),Math.min(o[1],e.b[1]),Math.max(o[2],e.b[2]),Math.max(o[3],e.b[3])]:o,[1e9,1e9,-1e9,-1e9]);
  /* Durée de chaque étape : un long trajet prend plus de temps, sans traîner */
  const H=[0];for(let i=1;i<=N;i++)H.push(H[i-1]+.5+Math.sqrt(E[i].km)/5);
  const DUREE=100000,km=[0];for(let i=1;i<=N;i++)km.push(km[i-1]+E[i].km*Math.cos(Math.atan(Math.sinh(-E[i].y/4183)))/Math.cos(49*Math.PI/180));
  const nb=new Intl.NumberFormat(document.documentElement.lang);
  let joue=false,s=0,u=N,av=0,af=0,vu=false;
  const avance=()=>{const c=s*H[N];let a=0,b=N;while(a<b){const m=(a+b+1)>>1;H[m]<=c?a=m:b=m-1}return a>=N?N:a+(c-H[a])/(H[a+1]-H[a])};
  const image=h=>{
    const dt=Math.max(0,Math.min(50,h-av));av=h;
    if(joue){s=Math.min(1,s+dt/DUREE);u=avance();if(s>=1)arreter()}
    const pose=T.viser(joue?T.cadrer(alentours(u,3,5,60),Math.min(260,T.larg*.34,T.haut*.4),70):T.cadrer(tout,Math.min(120,T.larg*.14),70),joue?amorti(dt,480):amorti(dt,700));
    T.peindre({u,vieux:joue?.4:.85,recent:joue?12:0,noms:joue?recents(u,24):REPERES,police:T.larg>700?19:15,point:joue});
    const e=E[Math.round(u)],n=Math.floor(u),a=joue?e.n:bouton.dataset.environ.replace('{}',nb.format(Math.round(km[N]/100)*100)),b=joue?dire(e.j)+', '+nb.format(Math.round(km[n]/10)*10)+' km':'';
    if(lieu.textContent!==a)lieu.textContent=a;if(quand.textContent!==b)quand.textContent=b;
    af=(!joue&&pose)||!vu?0:requestAnimationFrame(image);
  };
  const lancer=()=>{if(!af&&vu){av=performance.now();af=requestAnimationFrame(image)}};
  const arreter=()=>{joue=false;u=N;bouton.textContent=bouton.dataset.jouer;lancer()};
  bouton.addEventListener('click',()=>{if(joue)return arreter();joue=true;s=0;u=0;bouton.textContent=bouton.dataset.arreter;lancer()});
  new IntersectionObserver(v=>{vu=v[0].isIntersecting;if(vu){if(!T.larg)T.taille();lancer()}}).observe(cv);
  addEventListener('resize',()=>{if(cv.clientWidth!==T.larg||Math.abs(cv.clientHeight-T.haut)>120){T.taille();T.cam=null;lancer()}});
}
})();
