/* Les deux cartes : la petite suit la lecture (grand écran), la grande rejoue tout le parcours en fin de page. */
(async()=>{
const boite=document.querySelector('.carte'),D=await(await fetch(boite.dataset.src)).json();
await Promise.all(['16px "Old Standard"','italic 16px "Old Standard"'].map(f=>document.fonts.load(f)));
const LG=document.documentElement.lang,rang=Math.max(0,['fr','en','de','it','es'].indexOf(LG));
const calme=matchMedia('(prefers-reduced-motion: reduce)'),large=matchMedia('(min-width:1180px)');
/* Projection de Mercator, en « kilomètres » vers 49° nord */
const X=l=>l*73,Y=l=>-Math.log(Math.tan(Math.PI/4+l*Math.PI/360))*4183;
/* Fond : chaque trait garde son cadre, pour ne dessiner que ce qui se voit */
const lire=P=>{const o=[];for(let i=0;i<P.length;i+=2)o.push([X(P[i]/1000),Y(P[i+1]/1000)]);return o};
const forme=(o,ferme,doux)=>{const p=new Path2D(),b=[1e9,1e9,-1e9,-1e9];o.forEach(([x,y],i)=>{if(doux&&i&&i<o.length-1)p.quadraticCurveTo(x,y,(x+o[i+1][0])/2,(y+o[i+1][1])/2);else p[i?'lineTo':'moveTo'](x,y);b[0]=Math.min(b[0],x);b[1]=Math.min(b[1],y);b[2]=Math.max(b[2],x);b[3]=Math.max(b[3],y)});if(ferme)p.closePath();return{p,b,o}};
const terre=D.fond.terre.map(P=>forme(lire(P),true)),lac=D.fond.lac.map(P=>forme(lire(P),true));
const cote=[];terre.forEach(t=>{const o=[...t.o,t.o[0]];for(let i=0;i<o.length-1;i+=40)cote.push(forme(o.slice(i,i+41)))});
const eau=D.fond.eau.map((P,i)=>({...forme(lire(P),false,true),nom:D.fond.rivieres[i]&&D.fond.rivieres[i][rang]}));
const monts=[];for(let i=0;i<D.fond.monts.length;i+=3)monts.push([X(D.fond.monts[i]/1000),Y(D.fond.monts[i+1]/1000),D.fond.monts[i+2]]);
/* Noms des rivières : des points fixes le long du cours (milieu, puis quarts, puis huitièmes…), pour qu'ils ne glissent pas */
eau.forEach(q=>{q.a=[];if(!q.nom)return;const o=q.o,l=[0];for(let i=1;i<o.length;i++)l.push(l[i-1]+Math.hypot(o[i][0]-o[i-1][0],o[i][1]-o[i-1][1]));const L=l[l.length-1];
  const en=s=>{s=Math.max(0,Math.min(L,s));let i=1;while(i<l.length-1&&l[i]<s)i++;const f=(s-l[i-1])/(l[i]-l[i-1]||1);return[o[i-1][0]+(o[i][0]-o[i-1][0])*f,o[i-1][1]+(o[i][1]-o[i-1][1])*f]};
  for(let n=1;L/2**n>7;n++){const e=L/2**n,k=Math.max(2.2,300/e);if(k>60)break;const m=32/k;
    for(let i=1;i<2**n;i+=2){const s=i*e,[x,y]=en(s),a=en(s-m),b=en(s+m);let g=Math.atan2(b[1]-a[1],b[0]-a[0]);if(g>Math.PI/2)g-=Math.PI;if(g<-Math.PI/2)g+=Math.PI;q.a.push([x,y,g,k])}}});
/* Un petit relief à l'ancienne : une crête et ses hachures à l'ombre */
const relief=[0,1,2,3].map(t=>{const h=[4,6,8.5,11][t],l=[7,8,8,8.5][t],p=new Path2D();
  p.moveTo(-l,0);p.quadraticCurveTo(-l*.45,-h*.35,-l*.12,-h);p.quadraticCurveTo(l*.35,-h*.55,l,0);
  for(let i=0;i<5;i++){const x=-l*.05+i*l*.19,y=-h*(.93-i*.19);p.moveTo(x,y);p.lineTo(x+l*(.02+i*.02),Math.min(0,y+h*(.62-i*.09)))}return p});
/* Dessins des lieux, à la plume : chacun est fait une fois, puis posé sur la carte */
const LARG=[26,32,40,50,22,26,26,26,18],SX=64,SY=48,SOL=36,FIN=4;
const dessin=(t,g)=>{
  const c=document.createElement('canvas');c.width=SX*FIN;c.height=SY*FIN;const q=c.getContext('2d');q.scale(FIN,FIN);q.translate(SX/2,SOL);
  q.lineWidth=.85;q.lineJoin=q.lineCap='round';q.strokeStyle='#0c0d10';let a=g*7919+t*104729+13;const h=()=>(a=(a*16807)%2147483647)/2147483647;
  const P=(p,f,ferme=true)=>{q.beginPath();p.forEach(([x,y],i)=>q[i?'lineTo':'moveTo'](x,y));if(ferme)q.closePath();if(f){q.fillStyle=f;q.fill()}q.stroke()};
  const B='#fcfcfa',N='#0c0d10',G='#8b8f94';
  const ombre=(x,y,l)=>{q.save();q.lineWidth=.6;q.strokeStyle='#5b5f65';for(let i=0;i<3;i++)P([[x+i*.8,y+.9+i*1.3],[x+l-i*1.4,y+.9+i*1.3]],0,false);q.restore()};
  /* Maison : pignon clair, long pan de toit hachuré */
  const maison=(x,y,l,m=3.4,p=l*.42)=>{const t=m*.95;P([[x,y],[x,y-m],[x+p/2,y-m-t],[x+p,y-m],[x+p,y]],B);P([[x+p,y],[x+p,y-m],[x+l,y-m],[x+l,y]],B);P([[x+p/2,y-m-t],[x+l-p/2,y-m-t],[x+l,y-m],[x+p,y-m]],B);
    q.save();q.lineWidth=.55;const z=l-p;for(let i=1;i<z/1.25;i++)P([[x+p/2+i*1.25,y-m-t],[x+p+i*1.25,y-m]].map(([u,v])=>[Math.min(u,x+l),v]),0,false);q.restore();
    q.fillStyle=N;q.fillRect(x+p+z*.4,y-m*.62,.9,1.1)};
  const eglise=(x,y,e=1)=>{const l=10*e,m=4*e,w=3.6*e,H=8.5*e,f=8*e;maison(x+w-.4,y,l,m,3*e);P([[x,y],[x,y-H],[x+w,y-H],[x+w,y]],B);q.fillStyle=G;q.fillRect(x+w*.62,y-H+.4,w*.32,H-.6);P([[x-.5,y-H],[x+w/2,y-H-f],[x+w+.5,y-H]],N);P([[x+w/2,y-H-f],[x+w/2,y-H-f-2.4]],0,false);P([[x+w/2-1,y-H-f-1.5],[x+w/2+1,y-H-f-1.5]],0,false);q.fillStyle=N;q.fillRect(x+w*.32,y-H+1.6,1,1.8)};
  const arbre=(x,y,e=1)=>{P([[x,y],[x,y-3*e]],0,false);q.beginPath();for(const[u,v,w]of[[-1.7,-4,1.9],[1.7,-4,1.9],[0,-6.2,2.2]]){q.moveTo(x+u*e+w*e,y+v*e);q.arc(x+u*e,y+v*e,w*e,0,7)}q.stroke();q.fillStyle=B;q.fill();q.save();q.lineWidth=.6;for(let i=0;i<4;i++)P([[x+.7*e+i*.75*e,y-6.6*e+i*1.1*e],[x+.2*e+i*.75*e,y-4.2*e+i*.7*e]],0,false);q.restore()};
  const tour=(x,y,w,H)=>{P([[x,y],[x,y-H],[x+w,y-H],[x+w,y]],B);q.fillStyle=G;q.fillRect(x+w*.6,y-H+.4,w*.34,H-.7);P([[x-.6,y-H],[x+w/2,y-H-w*1.3],[x+w+.6,y-H]],N)};
  if(t<4){
    const l=[13,17,22,28][t],n=[[1,2],[3,3],[5,4],[7,6]][t];ombre(-l*.8,0,l*1.9);
    const rang=(k,y,d)=>{for(let i=0;i<k;i++){const x=-l+d+i*(2*l-d*2-6)/Math.max(1,k-1);maison(x+(h()-.5)*2,y-h()*1.2,6+h()*2.6,2.9+h()*1.2)}};
    rang(n[0]+(t?0:g%2),-5.5,t?3:4);
    const o=t?(h()-.5)*l*.6-4:[-5,-9,0,-3][g%4];
    if(t===3){eglise(-12,-3,1.25);tour(8,-4,3.6,10);tour(-20,-4,3.2,7)}else eglise(o,-2,[.95,1.05,1.2][t]);
    if(t===2)tour(o>0?-13:12,-3,3.2,7);
    rang(n[1],0,0);if(t<2&&g!==1)arbre(g%2?l+1:-l-1,-.5,.8);
    if(t===3){/* remparts */P([[-l-2,3],[-l-2,-1],[l+2,-1],[l+2,3]],B);for(let x=-l;x<l;x+=3.4)P([[x,-1],[x,-2.3],[x+1.6,-2.3],[x+1.6,-1]],B);q.save();q.lineWidth=.5;for(let x=-l;x<l;x+=1.7)P([[x,.6],[x+.9,2.6]],0,false);q.restore();q.fillStyle=N;q.beginPath();q.arc(0,1.2,1.6,Math.PI,0);q.rect(-1.6,1.2,3.2,1.8);q.fill()}
  }else if(t===4){/* fort : plan bastionné */
    const F=(e,f)=>{const p=[];for(let i=0;i<5;i++){const z=-Math.PI/2+i*Math.PI*2/5;for(const[d,w]of[[-.17,.92],[0,1.18],[.17,.92],[.3,.66],[Math.PI*2/5-.3,.66]])p.push([Math.cos(z+d)*w*e,-5+Math.sin(z+d)*w*e])}P(p,f)};
    q.save();q.lineWidth=.5;for(let i=0;i<44;i++){const z=i*Math.PI/22;P([[Math.cos(z)*9,-5+Math.sin(z)*9],[Math.cos(z)*12.5,-5+Math.sin(z)*12.5]],0,false)}q.restore();F(9.4,N);F(6.6,B);q.fillStyle=N;q.fillRect(-2.4,-6.3,4.8,2.6);
  }else if(t===5){ombre(-11,0,24);maison(-12,-5,22,4.6,4);maison(-12,0,9,3.6);maison(3,0,9,3.6);P([[-1,-13],[-1,-19]],0,false);P([[-1,-19],[4,-17.8],[-1,-16.6]],N);
  }else if(t===6){/* hauteur : mamelon hachuré */
    q.save();q.lineWidth=.7;for(let i=0;i<34;i++){const z=i*Math.PI*2/34,j=1+h()*.12,o=Math.cos(z)>0||Math.sin(z)>.3;q.lineWidth=o?1:.55;P([[Math.cos(z)*4.6,-5+Math.sin(z)*2.6],[Math.cos(z)*13*j,-5+Math.sin(z)*7.6*j]],0,false)}q.restore();
  }else if(t===7){ombre(-11,1,24);for(const[x,y,e]of[[-8,-5,1],[-2,-6,1.1],[5,-5.5,1],[10,-3,.9],[-11,-1,1],[-5,0,1.1],[2,-.5,1.15],[8,1,1]])arbre(x,y,e);
  }else{ombre(-8,0,17);maison(-3,-3.5,9,3.6);maison(-8,0,8,3.2);arbre(8,0,.8)}
  return c;
};
const dessins=LARG.map((_,t)=>[0,1,2,3].map(g=>t<4||!g?dessin(t,g):null));
const villages=D.villages.map(([n,a,b,t,k,c],i)=>({n,x:X(a/1000),y:Y(b/1000),t,k:k/10,c,g:t<4?(i*7+Math.abs(a))%4:0})),parNom=new Map(villages.filter(v=>v.c).map(v=>[v.n,v]));
const MOTS={fr:['Océan Atlantique','Manche','Mer Méditerranée','Mer Adriatique','Mer du Nord','France','Italie','Suisse','Espagne','Allemagne','Autriche-Hongrie','Belgique','Angleterre'],
en:['Atlantic Ocean','English Channel','Mediterranean Sea','Adriatic Sea','North Sea','France','Italy','Switzerland','Spain','Germany','Austria-Hungary','Belgium','England'],
de:['Atlantischer Ozean','Ärmelkanal','Mittelmeer','Adria','Nordsee','Frankreich','Italien','Schweiz','Spanien','Deutschland','Österreich-Ungarn','Belgien','England'],
it:['Oceano Atlantico','La Manica','Mar Mediterraneo','Mare Adriatico','Mare del Nord','Francia','Italia','Svizzera','Spagna','Germania','Austria-Ungheria','Belgio','Inghilterra'],
es:['Océano Atlántico','Canal de la Mancha','Mar Mediterráneo','Mar Adriático','Mar del Norte','Francia','Italia','Suiza','España','Alemania','Austria-Hungría','Bélgica','Inglaterra']}[LG]||[];
const POSES=[[-7.2,46.3,1,-8],[-2.2,49.95,0,-12],[5.6,42.2,1,0],[14.1,43.7,0,38],[3.1,52.6,0,0],[2.9,46.35,2,0],[11.2,43.9,2,38],[7.9,46.95,2,0],[-2.2,42.1,2,0],[10,50.3,2,0],[13.8,47.3,2,0],[5.6,50.75,2,0],[-1.2,51.9,2,0]].map(([a,b,t,g],i)=>({n:MOTS[i],x:X(a),y:Y(b),t,g:g*Math.PI/180}));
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
/* Position au fil de l'avancement u ; o : objet à remplir, pour ne rien créer à chaque image */
const tete=(u,o={k:0,x:0,y:0})=>{const i=Math.min(N,Math.floor(u)),f=u-i;if(i>=N||f<=0){o.k=0;o.x=E[i].x;o.y=E[i].y;return o}
  const e=E[i+1],s=f*e.km;let a=1,b=e.l.length-1;while(a<b){const m=(a+b)>>1;e.l[m]<s?a=m+1:b=m}
  const q=(s-e.l[a-1])/(e.l[a]-e.l[a-1]||1),A=e.p[a-1],B=e.p[a];o.k=a;o.x=A.x+(B.x-A.x)*q;o.y=A.y+(B.y-A.y)*q;return o};
const finDuJour=j=>{let a=0,b=N;while(a<b){const m=(a+b+1)>>1;E[m].j<=j?a=m:b=m-1}return a};
const PAPIER='#fcfcfa',ENCRE='#0c0d10',TRAIT='#4a4e54',BLEU='#1d3fa6',ROUGE='#d0202a';

/* Deux points par pixel suffisent : au-delà, on ne voit plus la différence et chaque image coûte bien plus cher */
const finesse=()=>Math.min(2,devicePixelRatio||1);
const lon=x=>x/73,lat=y=>(Math.atan(Math.exp(-y/4183))*2-Math.PI/2)*180/Math.PI;
const pasDe=k=>k<1.2?2:k<4?1:k<12?.5:.25;
/* Une vue : ce que montre un cadre de larg × haut quand la caméra est en x, y au zoom k */
const vue=(c,larg,haut,o={})=>{o.k=c.k;o.larg=larg;o.haut=haut;o.tx=larg/2-c.x*c.k;o.ty=haut/2-c.y*c.k;o.X0=-o.tx/c.k;o.Y0=-o.ty/c.k;o.X1=o.X0+larg/c.k;o.Y1=o.Y0+haut/c.k;return o};
const voit=(v,b,m=0)=>b[0]<v.X1+m&&b[2]>v.X0-m&&b[1]<v.Y1+m&&b[3]>v.Y0-m;
const ecran=(q,d)=>q.setTransform(d,0,0,d,0,0),monde=(q,d,v)=>q.setTransform(d*v.k,0,0,d*v.k,d*v.tx,d*v.ty);

/* Le fond, en petites étapes à la suite : d'un trait pour la petite carte, réparties sur plusieurs images pour la grande */
const fond=(q,d,v,grande)=>{
  const {k,larg,haut}=v,sx=x=>x*k+v.tx,sy=y=>y*k+v.ty,cotes=cote.filter(c=>voit(v,c.b,26/k)),eaux=eau.filter(c=>voit(v,c.b)),o=[];
  /* Parallèles et méridiens */
  o.push(()=>{ecran(q,d);q.globalAlpha=1;q.fillStyle=PAPIER;q.fillRect(0,0,larg,haut);q.lineJoin=q.lineCap='round';
    const pas=pasDe(k);q.strokeStyle=ENCRE;q.globalAlpha=.13;q.lineWidth=.7;q.beginPath();
    for(let a=Math.ceil(lon(v.X0)/pas)*pas;a<lon(v.X1);a+=pas){q.moveTo(sx(X(a)),0);q.lineTo(sx(X(a)),haut)}
    for(let a=Math.ceil(lat(v.Y1)/pas)*pas;a<lat(v.Y0);a+=pas){q.moveTo(0,sy(Y(a)));q.lineTo(larg,sy(Y(a)))}q.stroke();q.globalAlpha=1});
  /* Lignes d'eau : la côte répétée vers le large, de plus en plus pâle */
  if(cotes.length)for(const[w,c]of[[21,'#d3d6d8'],[15.5,'#b9bdc1'],[10.5,'#9a9fa4'],[6,'#7b8086']])for(const[l,s]of[[w*2+1.3,c],[w*2-.3,PAPIER]])o.push(()=>{monde(q,d,v);q.lineWidth=l/k;q.strokeStyle=s;for(const c of cotes)q.stroke(c.p)});
  o.push(()=>{monde(q,d,v);q.fillStyle=PAPIER;for(const c of terre)if(voit(v,c.b))q.fill(c.p)});
  /* Rivières : un filet, puis deux rives quand on s'approche */
  o.push(()=>{monde(q,d,v);q.strokeStyle=TRAIT;q.lineWidth=(k>3?2.6:.7)/k;for(const c of eaux)q.stroke(c.p);
    if(k>3){q.strokeStyle=PAPIER;q.lineWidth=1.3/k;for(const c of eaux)q.stroke(c.p)}});
  o.push(()=>{monde(q,d,v);for(const c of lac)if(voit(v,c.b)){q.fillStyle='#dcdfe1';q.fill(c.p);q.strokeStyle=TRAIT;q.lineWidth=.8/k;q.stroke(c.p)}
    q.strokeStyle=ENCRE;q.lineWidth=1.3/k;for(const c of cotes)q.stroke(c.p)});
  /* Montagnes */
  const g=Math.min(1.5,Math.max(.55,k*(grande?.95:1.1))),M=monts.filter(([a,b])=>{const x=sx(a),y=sy(b);return x>=-15&&x<=larg+15&&y>=-5&&y<=haut+15});
  for(let i=0;i<M.length;i+=120)o.push(()=>{q.lineWidth=.8;q.strokeStyle='#5b5f65';q.fillStyle=PAPIER;for(const[a,b,z]of M.slice(i,i+120)){q.setTransform(d*g,0,0,d*g,d*sx(a),d*sy(b));q.fill(relief[z]);q.stroke(relief[z])}});
  return o;
};
/* Mers et pays : lettres espacées, chacune sur son liseré */
const ecrirePays=(q,m,grande)=>{const pays=m.t===2,f=(grande?1:.72)*(m.t===1?21:pays?19:16);q.font=(pays?'':'italic ')+f+'px "Old Standard"';q.fillStyle=pays?'#6d7177':'#3b3f45';
  const mot=pays?m.n.toUpperCase():m.n,e=f*(pays?.42:.2),l=[...mot],w=l.reduce((z,c)=>z+q.measureText(c).width+e,-e);
  return{w,h:f+12,tracer:()=>{let x=-w/2;for(const c of l){q.lineWidth=4;q.strokeStyle=PAPIER;q.strokeText(c,x,0);q.fillText(c,x,0);x+=q.measureText(c).width+e}}}};
const nommerPays=(q,v,al,grande)=>{q.textBaseline='middle';q.lineJoin='round';
  for(const m of POSES){if(!m.n)continue;const x=m.x*v.k+v.tx,y=m.y*v.k+v.ty;if(x<-150||x>v.larg+150||y<-20||y>v.haut+20)continue;
    q.globalAlpha=al;q.save();q.translate(x,y);q.rotate(m.g);ecrirePays(q,m,grande).tracer();q.restore()}q.globalAlpha=1};
/* Cadre gradué : cases noires et blanches d'un demi-pas */
const graduer=(q,v,pas,e)=>{const p=pas/2,{larg,haut,k}=v;q.beginPath();
  for(let i=Math.floor(lon(v.X0)/p);i*p<lon(v.X1);i++)if(i%2){const a=Math.max(0,X(i*p)*k+v.tx),b=Math.min(larg,X((i+1)*p)*k+v.tx);if(b>a){q.rect(a,0,b-a,e);q.rect(a,haut-e,b-a,e)}}
  for(let i=Math.floor(lat(v.Y1)/p);i*p<lat(v.Y0);i++)if(i%2){const b=Math.min(haut,Y(i*p)*k+v.ty),a=Math.max(0,Y((i+1)*p)*k+v.ty);if(b>a){q.rect(0,a,e,b-a);q.rect(larg-e,a,e,b-a)}}q.fill()};
const contour=(q,larg,haut,c)=>{q.fillStyle=PAPIER;q.fillRect(0,0,larg,c);q.fillRect(0,haut-c,larg,c);q.fillRect(0,0,c,haut);q.fillRect(larg-c,0,c,haut);q.fillStyle=ENCRE};
const filet=(q,larg,haut,e)=>{q.strokeStyle=ENCRE;q.lineWidth=1;q.strokeRect(e+.5,e+.5,larg-2*e-1,haut-2*e-1);q.fillStyle=ENCRE;q.fillRect(0,haut-1,larg,1)};

/* Petite carte : redessinée en entier à chaque image */
function toile(cv){
  const cx=cv.getContext('2d'),t={larg:0,haut:0,cam:null};
  t.taille=()=>{const d=finesse();t.larg=cv.clientWidth;t.haut=cv.clientHeight;cv.width=t.larg*d;cv.height=t.haut*d};
  t.cadrer=(b,marge,min)=>({x:(b[0]+b[2])/2,y:(b[1]+b[3])/2,k:1/Math.max((b[2]-b[0])/(t.larg-marge),(b[3]-b[1])/(t.haut-marge),min/t.larg)});
  t.viser=(c,g)=>{if(!t.cam)t.cam=c;else{t.cam.x+=(c.x-t.cam.x)*g;t.cam.y+=(c.y-t.cam.y)*g;t.cam.k*=Math.pow(c.k/t.cam.k,g)}
    return Math.abs(c.k/t.cam.k-1)<.004&&Math.hypot(c.x-t.cam.x,c.y-t.cam.y)*t.cam.k<.4};
  /* Le point ne sort jamais du cadre, même quand la carte est encore en train d'arriver */
  t.garder=(p,m=.14)=>{const w=t.larg*(.5-m)/t.cam.k,h=t.haut*(.5-m)/t.cam.k;t.cam.x=Math.max(p.x-w,Math.min(p.x+w,t.cam.x));t.cam.y=Math.max(p.y-h,Math.min(p.y+h,t.cam.y))};
  /* o : u (avancement), vieux (opacité de l'ancien), recent (étapes nettes), noms (étapes à nommer), police */
  t.peindre=o=>{
    const {larg,haut}=t,d=finesse(),v=vue(t.cam,larg,haut),{k,tx,ty}=v,sx=x=>x*k+tx,sy=y=>y*k+ty;
    for(const f of fond(cx,d,v,false))f();
    ecran(cx,d);cx.textBaseline='middle';if(k<2.4)nommerPays(cx,v,Math.min(1,(2.4-k)*1.4),false);
    /* Noms des rivières, couchés le long de l'eau */
    if(k>2.2){cx.font='italic '+(o.police-2)+'px "Old Standard"';cx.textAlign='center';
      for(const q of eau)if(voit(v,q.b))for(const[a,b,g,m]of q.a){if(k<m)continue;const x=sx(a),y=sy(b);if(x<-60||x>larg+60||y<-60||y>haut+60)continue;
        cx.globalAlpha=Math.min(1,(k/m-1)*8);cx.fillStyle='#3b3f45';cx.save();cx.translate(x,y);cx.rotate(g);cx.lineWidth=3;cx.strokeStyle=PAPIER;cx.strokeText(q.nom,0,-10);cx.fillText(q.nom,0,-10);cx.restore()}
      cx.globalAlpha=1;cx.textAlign='left'}
    /* Le chemin parcouru : l'ancien s'efface, le récent est net */
    monde(cx,d,v);const n=Math.floor(o.u),p=tete(o.u),FONDU=16,r=Math.max(0,n-o.recent-FONDU),net=Math.max(r,n-o.recent);
    const lot=(de,a,al,w)=>{cx.globalAlpha=al;const L=[];for(let i=Math.max(1,de);i<=a;i++)if(voit(v,E[i].b))L.push(E[i]);
      if(al>.8&&w>2){cx.globalAlpha=(al-.8)*5;cx.strokeStyle=PAPIER;cx.lineWidth=(w+2.4)/k;for(const e of L)cx.stroke(e.path);cx.globalAlpha=al}
      cx.lineWidth=w/k;for(const bleu of[false,true]){cx.strokeStyle=bleu?BLEU:ENCRE;for(const e of L)if(e.bleu===bleu)cx.stroke(e.path)}cx.globalAlpha=1};
    lot(1,r,o.vieux,1.3);
    /* Entre les deux, chaque trajet pâlit et s'affine au fil du voyage */
    for(let i=r+1;i<=net;i++){const v=Math.max(0,Math.min(1,(o.u-o.recent-i)/FONDU)),f=v*v*(3-2*v);lot(i,i,1+(o.vieux-1)*f,2.8-1.5*f)}
    lot(net+1,n,1,2.8);
    if(n<N&&o.u>n){const e=E[n+1];cx.beginPath();for(let q=0;q<p.k;q++)cx[q?'lineTo':'moveTo'](e.p[q].x,e.p[q].y);cx.lineTo(p.x,p.y);cx.strokeStyle=e.bleu?BLEU:ENCRE;cx.lineWidth=2.8/k;cx.stroke()}
    ecran(cx,d);
    /* Villages, villes et forts, du fond vers le devant */
    const ech=.82*Math.min(1.5,.72+k/60),haie=1.35,poses=[];
    for(const v of villages){const al=Math.min(1,(k/haie-v.k)/(v.k*.12));if(al<=0)continue;const x=sx(v.x),y=sy(v.y);if(x<-40||x>larg+40||y<-10||y>haut+40)continue;poses.push([v,x,y,al])}
    const pris=[],voisins=[];
    if(poses.length){const V=poses.slice().sort((a,b)=>a[2]-b[2]),w=SX*ech,h=SY*ech;for(const[v,x,y,al]of V){cx.globalAlpha=al*(v.c?1:.62);cx.drawImage(dessins[v.t][v.g],x-w/2,y-SOL*ech+3*ech,w,h);const l=LARG[v.t]*ech/2;if(al>.5)(v.c?pris:voisins).push([x-l,y-13*ech,x+l,y+3*ech])}cx.globalAlpha=1}
    const pose=new Map(poses.filter(p=>p[3]>.5).map(p=>[p[0],p]));
    /* Noms des étapes : dans l'ordre donné, jamais deux l'un sur l'autre */
    cx.font=o.police+'px "Old Standard"';const h=o.police/2+1,bord=14,vus=new Set();
    pris.push([sx(p.x)-7,sy(p.y)-7,sx(p.x)+7,sy(p.y)+7]);
    o.noms.forEach(e=>{if(vus.has(e.n))return;vus.add(e.n);const a=sx(e.x),b=sy(e.y);if(a<bord||a>larg-bord||b<bord+6||b>haut-bord-6)return;
      const w=cx.measureText(e.n).width;
      const vi=pose.get(parNom.get(e.n)),z=vi?LARG[vi[0].t]*ech/2+5:9;
      for(const[x,y]of[[a+z,b],[a-z-w,b],...(vi?[[a-w/2,b+h+5*ech],[a-w/2,b-h-14*ech]]:[])]){if(x<bord||x+w>larg-bord||pris.some(q=>x<q[2]+2&&x+w>q[0]-2&&y-h<q[3]&&y+h>q[1]))continue;
        pris.push([x,y-h,x+w,y+h]);cx.lineWidth=4.5;cx.strokeStyle=PAPIER;cx.strokeText(e.n,x,y);cx.fillStyle=ENCRE;cx.fillText(e.n,x,y);break}
      if(vi)return;cx.beginPath();cx.arc(a,b,2.6,0,7);cx.fillStyle=PAPIER;cx.fill();cx.lineWidth=1.3;cx.strokeStyle=ENCRE;cx.stroke()});
    /* Noms des lieux voisins, plus discrets */
    pris.push(...voisins);if(k>9*haie){const f=o.police-2,m=f/2+1;cx.font='italic '+f+'px "Old Standard"';for(const[v,x,y,al]of poses){if(vus.has(v.n)||al<.5)continue;vus.add(v.n);const w=cx.measureText(v.n).width,z=LARG[v.t]*ech/2+5;
      for(const[a,b]of[[x+z,y],[x-z-w,y],[x-w/2,y+m+5*ech],[x-w/2,y-m-(v.t===3?22:15)*ech]]){if(a<bord||a+w>larg-bord||b<bord+6||b>haut-bord-6||pris.some(q=>a<q[2]+2&&a+w>q[0]-2&&b-m<q[3]&&b+m>q[1]))continue;
        pris.push([a,b-m,a+w,b+m]);cx.lineWidth=3.5;cx.strokeStyle=PAPIER;cx.strokeText(v.n,a,b);cx.fillStyle=v.c?'#24282d':'#6d7177';cx.fillText(v.n,a,b);break}}}
    cx.fillStyle=ROUGE;cx.beginPath();cx.arc(sx(p.x),sy(p.y),5.5,0,7);cx.fill();cx.lineWidth=2;cx.strokeStyle=PAPIER;cx.stroke();
    /* Cadre gradué */
    contour(cx,larg,haut,5);graduer(cx,v,pasDe(k),4);filet(cx,larg,haut,4);
  };
  return t;
}
/* Cadres fixes : le voyage est découpé en régions, et la carte ne change de cadre que d'une région à l'autre.
   Le découpage retenu est celui qui coûte le moins, entre changer souvent (prix) et regarder de trop loin (au-delà de mini km). */
const decouper=(ratio,mini,prix,poids=.16)=>{const C=[0],P=[0],G=[],T=[0];
  /* Une étape où il reste longtemps compte plus qu'une gare traversée */
  E.forEach((e,i)=>T.push(T[i]+1+Math.min(40,((E[i+1]||e).j-e.j))/5));
  for(let j=0;j<=N;j++){let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9,m=1e9;for(let i=j;i>=0;i--){const q=E[i].b||[E[i].x,E[i].y,E[i].x,E[i].y];
    if(q[0]<x0)x0=q[0];if(q[1]<y0)y0=q[1];if(q[2]>x1)x1=q[2];if(q[3]>y1)y1=q[3];
    const v=C[i]+prix+(T[j+1]-T[i])*poids*Math.log(Math.max(1,Math.max((x1-x0)*ratio,y1-y0)/mini));if(v<m){m=v;P[j+1]=i;G[j]=[x0,y0,x1,y1]}}C[j+1]=m}
  const o=[];for(let j=N+1;j>0;j=P[j])for(let i=P[j];i<j;i++)o[i]=G[j-1];return o};
const recents=(u,q)=>{const n=Math.floor(u),o=[E[Math.round(u)]];for(let i=n;i>=Math.max(0,n-q);i--)o.push(E[i]);return o};
const amorti=(dt,v)=>calme.matches?1:1-Math.exp(-dt/v);

/* ---------- Petite carte : elle avance et recule avec la lecture ---------- */
{
  const T=toile(boite.querySelector('canvas')),nom=boite.querySelector('strong');let u=0,but=0,av=0,af=0;
  const cadres=decouper(1,30,6,.24);
  const visible=()=>boite.classList.contains('on')&&large.matches;
  const image=h=>{
    const dt=Math.max(0,Math.min(50,h-av));av=h;
    u=Math.abs(but-u)<.004?but:u+(but-u)*amorti(dt,90);
    const pose=T.viser(T.cadrer(cadres[Math.min(N,Math.ceil(u-.02))],64,48),amorti(dt,420));T.garder(tete(u),.05);
    T.peindre({u,vieux:.34,recent:10,noms:recents(u,24),police:14,point:true});
    const e=E[Math.round(u)];if(nom.textContent!==e.n)nom.textContent=e.n;
    af=(pose&&u===but)||!visible()?0:requestAnimationFrame(image);
  };
  const suivreLecture=()=>{
    const {jour,part}=lecture(),a=jour?finDuJour(jour-1):0,b=finDuJour(jour);
    but=a+(b-a)*Math.min(1,part/.8);
    if(Math.abs(but-u)>30){u=but;T.cam=null}
    if(!af&&visible()){av=performance.now();af=requestAnimationFrame(image)}
  };
  /* Elle s'efface seulement devant la grande carte */
  const tranquilles=[...document.querySelectorAll('.parcours,.note')];
  const placer=()=>{
    const b=boite.offsetTop+boite.offsetHeight+30,on=large.matches&&document.getElementById('carnet').getBoundingClientRect().top<boite.offsetTop&&!tranquilles.some(e=>{const r=e.getBoundingClientRect();return r.top<b&&r.bottom>0});
    if(on!==boite.classList.contains('on')){boite.classList.toggle('on',on);if(on)T.taille()}
    if(on)suivreLecture();
  };
  addEventListener('scroll',placer,{passive:true});addEventListener('resize',()=>{if(large.matches)T.taille();placer()});placer();
}

/* ---------- Grande carte : tout le parcours, à rejouer ----------
   Rien n'est décidé au fil de l'eau : le voyage étant toujours le même, le chemin de la caméra et l'allure du point sont
   calculés d'avance pour la taille du cadre. Le fond et l'ancien tracé sont dessinés sur des toiles à part, un peu avant
   qu'on en ait besoin et par petites étapes ; le navigateur n'a plus qu'à les glisser et les agrandir sous la grande toile,
   transparente, où l'on ne redessine que ce qui bouge. */
{
  const S=document.querySelector('.parcours'),cv=S.querySelector('canvas'),cx=cv.getContext('2d'),scene=document.createElement('div'),bouton=S.querySelector('button'),lieu=S.querySelector('strong'),quand=S.querySelector('time'),fr=S.querySelector('.viseur');
  const REPERES=['Verdun','Paris','Hauts Chemins','Bordeaux','Nice','Vicence','Calais','Nantes','Lyon','Toulouse','Arles','Milan','Biarritz','Amiens','Modane','Tours','Turin','Lourdes','Gênes','Troyes','Chaumont','Marseille','Poitiers','Saint-Omer','Reims','Orléans','Sedan','Toul'].map(n=>E.find(e=>e.n===n)).filter(Boolean);
  scene.className='scene';cv.before(scene);scene.append(cv);
  const GRANDS=new Set(REPERES.map(e=>e.n));
  const tout=E.reduce((o,e)=>e.b?[Math.min(o[0],e.b[0]),Math.min(o[1],e.b[1]),Math.max(o[2],e.b[2]),Math.max(o[3],e.b[3])]:o,[1e9,1e9,-1e9,-1e9]);
  const km=[0];for(let i=1;i<=N;i++)km.push(km[i-1]+E[i].km*Math.cos(Math.atan(Math.sinh(-E[i].y/4183)))/Math.cos(49*Math.PI/180));
  const nb=new Intl.NumberFormat(LG),FIN=V.length-1;
  const serrer=(x,a,b)=>x<a?a:x>b?b:x,doux=x=>x<=0?0:x>=1?1:x*x*(3-2*x),tresDoux=x=>x<=0?0:x>=1?1:x*x*x*(x*(6*x-15)+10);
  let larg=0,haut=0,d=1,grande=false,police=14;
  let joue=false,fige=-1,u=N,uTrace=N,av=0,af=0,vu=false;
  const cadrer=(b,marge,min)=>({x:(b[0]+b[2])/2,y:(b[1]+b[3])/2,k:1/Math.max((b[2]-b[0])/(larg-marge),(b[3]-b[1])/(haut-marge),min/larg)});

  /* ----- Le trajet : avancement et caméra, 30 repères par seconde ----- */
  const PAS=30,DUREE=150,n=DUREE*PAS;
  /* Trois moyennes glissantes de suite : presque une gaussienne, sans retard, et l'immobilité reste parfaite loin des changements */
  const lisser=(v,r)=>{let a=v;const l=2*r+1;for(let t=0;t<3;t++){const b=new Float64Array(n);let s=0;for(let i=-r;i<=r;i++)s+=a[serrer(i,0,n-1)];
    for(let i=0;i<n;i++){b[i]=s/l;s+=a[Math.min(n-1,i+r+1)]-a[Math.max(0,i-r)]}a=b}return a};
  function*calculer(){
    /* On lisse 1/k^.7 plutôt que k : ainsi, d'un cadre à l'autre, on voit toujours ce qui est commun aux deux */
    const R=decouper(Math.round(haut/larg*10)/10,26,6,.3),marge=Math.min(150,larg*.2,haut*.26),P=.7,r=calme.matches?0:Math.round(.85*PAS);yield;
    const C=R.map(b=>cadrer(b,marge,62)),kc=C.map(c=>c.k),zc=kc.map(k=>Math.pow(k,-P));
    const v=new Float64Array(n);let somme=0;for(let f=0;f<n;f++)somme+=v[f]=doux(Math.min(1,(f+1)/(1.2*PAS),(n-3-f)/(2*PAS)));
    let U,K,CX,CY;
    for(let tour=0;tour<3;tour++){
      /* Chemin parcouru à l'écran, plus un petit temps pour chaque étape : c'est lui qui avance à allure constante */
      const l=tour?n:N+1,w=new Float64Array(l);
      if(!tour)for(let i=1;i<=N;i++)w[i]=w[i-1]+E[i].km*kc[i]+3;
      else for(let f=1;f<n;f++){const a=Math.min(N-1,Math.floor(U[f-1])),b=Math.min(N-1,Math.floor(U[f])),p=U[f-1]-a,q=U[f]-b;let s=a===b?(q-p)*E[a+1].km:(1-p)*E[a+1].km+q*E[b+1].km;for(let i=a+2;i<=b;i++)s+=E[i].km;w[f]=w[f-1]+s*K[f]+3*(U[f]-U[f-1])}
      const u2=new Float64Array(n);let c=0,j=1;for(let f=0;f<n;f++){const but=c/somme*w[l-1];c+=v[f];while(j<l-1&&w[j]<but)j++;const q=Math.min(1,(but-w[j-1])/(w[j]-w[j-1]||1));u2[f]=tour?U[j-1]+(U[j]-U[j-1])*q:j-1+q}
      U=u2;U[n-1]=U[n-2]=U[n-3]=N;yield;
      CX=new Float64Array(n);CY=new Float64Array(n);K=new Float64Array(n);
      for(let f=0;f<n;f++){const i=Math.min(N,Math.ceil(U[f]-1e-4));CX[f]=C[i].x;CY[f]=C[i].y;K[f]=zc[i]}
      CX=lisser(CX,r);CY=lisser(CY,r);K=lisser(K,r);for(let f=0;f<n;f++)K[f]=Math.pow(K[f],-1/P);yield;
    }
    /* Le point reste dans le cadre : s'il en approche le bord, la caméra se décale, elle aussi en douceur */
    const m=Math.max(34,Math.min(larg,haut)*.09),lx=larg/2-m,ly=haut/2-m,p={k:0,x:0,y:0};
    if(r)for(let tour=0;tour<8;tour++){let pire=0;const dx=new Float64Array(n),dy=new Float64Array(n);
      for(let f=0;f<n;f++){tete(U[f],p);const x=(p.x-CX[f])*K[f],y=(p.y-CY[f])*K[f],a=x-serrer(x,-lx,lx),b=y-serrer(y,-ly,ly);dx[f]=a/K[f];dy[f]=b/K[f];pire=Math.max(pire,Math.abs(a),Math.abs(b))}
      if(pire<6)break;const a=lisser(dx,r>>1),b=lisser(dy,r>>1);for(let f=0;f<n;f++){CX[f]+=a[f]*1.6;CY[f]+=b[f]*1.6}yield}
    return{U,K,CX,CY};
  }
  let trajet=null,travail=null;
  const avancerCalcul=()=>{travail=travail||calculer();const e=travail.next();if(e.done){trajet=e.value;travail=null}};
  const obtenir=()=>{while(!trajet)avancerCalcul();return trajet};
  /* Calculé d'avance par petits bouts, pour que l'appui sur « lecture » réponde tout de suite */
  const preparer=()=>{if(!trajet&&vu){avancerCalcul();setTimeout(preparer,30)}};
  /* Lecture entre deux repères : courbe quadratique, donc sans cassure de vitesse */
  const entre=(T,q)=>{const i=Math.round(q),t=q-i;return.5*(.5-t)*(.5-t)*T[i?i-1:0]+(.75-t*t)*T[i]+.5*(.5+t)*(.5+t)*T[i<n-1?i+1:i]};
  const surTrajet=(q,o)=>{const T=trajet;if(calme.matches){q=Math.round(q);o.x=T.CX[q];o.y=T.CY[q];o.k=T.K[q]}else{o.x=entre(T.CX,q);o.y=entre(T.CY,q);o.k=entre(T.K,q)}return o};
  const quandAt=x=>{const T=obtenir().U;let a=0,b=n-1;while(a<b){const m=(a+b)>>1;T[m]<x?a=m+1:b=m}return a?a-1+(x-T[a-1])/(T[a]-T[a-1]||1):0};

  /* ----- Le film en cours : un passage de la vue présente vers un cadre fixe ou vers le trajet, puis le trajet ----- */
  const ELAN=.8*PAS;let film=null;const cam={x:0,y:0,k:1},_a={x:0,y:0,k:1},_b={x:0,y:0,k:1};
  const avancee=(F,f)=>{const g=f-F.attente;return g<=0?F.q0:Math.min(n-1,F.q0+(g<ELAN?g*g/(2*ELAN):g-ELAN/2))};
  const uDe=f=>film.voyage?entre(trajet.U,avancee(film,f)):u;
  const cadreDe=(F,f,o)=>{
    if(F.voyage)surTrajet(avancee(F,f),o);else{o.x=F.cible.x;o.y=F.cible.y;o.k=F.cible.k}
    if(f>=F.D)return o;
    /* L'élan de départ s'éteint pendant que la nouvelle visée prend le relais ; les deux cadres se fondent sans jamais perdre ce qu'ils ont en commun */
    const z=f/F.D,e=tresDoux(z),s=F.D/3*(1-(1-z)*(1-z)*(1-z)),ax=F.A.x+F.V.x*s,ay=F.A.y+F.V.y*s,la=Math.log(F.A.k)+F.V.k*s,lb=Math.log(o.k),k=Math.exp(la+(lb-la)*e);
    const g=Math.abs(la-lb)<.01?1-e:(1/k-1/o.k)/(Math.exp(-la)-1/o.k);o.x+=(ax-o.x)*g;o.y+=(ay-o.y)*g;o.k=k;return o};
  const filmer=(voyage,saut)=>{
    const F={f:0,voyage,tout:!voyage&&fige<0,D:0,attente:0,q0:0,A:null,V:{x:0,y:0,k:0},cible:null,fin:0};
    if(voyage){obtenir();F.q0=quandAt(u)}else F.cible=F.tout?cadrer(tout,Math.min(120,larg*.14),70):surTrajet((obtenir(),quandAt(u)),{});
    const avant=film;
    if(avant&&!saut&&!calme.matches){
      F.A={...cam};
      if(avant.f<avant.fin||avant.voyage){if(avant.f>=1){cadreDe(avant,avant.f-1,_a);cadreDe(avant,avant.f,_b);F.V={x:_b.x-_a.x,y:_b.y-_a.y,k:Math.log(_b.k/_a.k)}}else F.V=avant.V}
      /* Le point vient de changer de place : le cadre de départ glisse assez pour le contenir */
      if(!F.tout){const p=tete(u),w=(larg/2-34)/F.A.k,h=(haut/2-34)/F.A.k,x=serrer(F.A.x,p.x-w,p.x+w),y=serrer(F.A.y,p.y-h,p.y+h);if(x!==F.A.x||y!==F.A.y){F.A.x=x;F.A.y=y;F.V={x:0,y:0,k:0}}}
      const B=cadreDe(F,0,_a),e=Math.abs(Math.log(F.A.k/B.k))+Math.hypot(F.A.x-B.x,F.A.y-B.y)*Math.min(F.A.k,B.k)/larg,v=Math.hypot(F.V.x,F.V.y)*F.A.k+Math.abs(F.V.k)*larg;
      F.D=e<.002&&v<.05?0:Math.round(serrer(.9+.45*e,.9,2.4)*PAS);if(voyage)F.attente=Math.round(F.D*.55);
    }
    F.fin=voyage?Math.ceil(n-1-F.q0+ELAN/2+F.attente):F.D;
    film=F;F.de=avant&&!saut?avant.tout:F.tout;reprendre();if(!voyage)fixerNoms();tic=0;lancer();
  };

  /* ----- Les toiles de fond : une par palier de zoom (un tiers de plus à chaque fois), fondues l'une dans l'autre ----- */
  let cles=[],ici=0,libres=[];
  const liberer=l=>{if(!l.cv)return;l.cv.style.visibility='hidden';if(libres.length<3)libres.push(l.cv);else{l.cv.remove();l.cv.width=0}l.cv=null;l.etapes=null;l.pret=false};
  const toileLibre=(w,h)=>{let c=null;for(const q of libres)if(q.width>=w&&q.height>=h&&(!c||q.width*q.height<c.width*c.height))c=q;c=c||libres[0];
    if(!c){c=document.createElement('canvas');c.className='fond';c.setAttribute('aria-hidden','true');cv.before(c)}
    libres=libres.filter(q=>q!==c);if(c.width<w||c.height<h){c.width=Math.max(w,c.width);c.height=Math.max(h,c.height)}
    c.style.opacity=0;c.style.zIndex=0;c.style.visibility='visible';return c};
  const nouveau=(c,repos)=>({x:c.x,y:c.y,k:c.k,repos,cv:null,etapes:null,pret:false,depuis:0,vu:0,rang:0,r:0,tout:false,al:.38,ep:1.3});
  const boite=(b,c)=>{const w=larg/2/c.k,h=haut/2/c.k;b[0]=Math.min(b[0],c.x-w);b[1]=Math.min(b[1],c.y-h);b[2]=Math.max(b[2],c.x+w);b[3]=Math.max(b[3],c.y+h);return b};
  /* Dernier tracé ancien à inscrire sur les toiles, par paquets de six */
  const ancien=()=>film.tout?N:Math.max(0,Math.floor((Math.floor(u)-28)/6)*6);
  /* Nouveau film : on garde la toile affichée si elle convient */
  const reprendre=()=>{
    const c=cadreDe(film,0,{}),b=boite([1e9,1e9,-1e9,-1e9],c),e=.3/c.k,vieux=[...new Set(cles.map(q=>q.lot))].filter(l=>l.cv);let l=null;
    const change=film.tout!==film.de;
    for(const q of vieux){if(!q.pret||q.b[0]>b[0]+e||q.b[1]>b[1]+e||q.b[2]<b[2]-e||q.b[3]<b[3]-e)continue;
      const z=Math.abs(Math.log(q.k/c.k));if(z>.29)continue;
      if(!film.D&&(z>1e-4||change||q.tout!==film.tout||Math.hypot(q.x-c.x,q.y-c.y)*c.k>.05))continue;
      if(q.tout?!film.de&&!film.tout:!film.tout&&q.r>ancien())continue;
      if(!l||z<Math.abs(Math.log(l.k/c.k)))l=q}
    for(const q of vieux)if(q!==l)liberer(q);
    if(l){l.depuis=0;scene.querySelectorAll('.fond').forEach(c=>{if(c!==l.cv)c.style.visibility='hidden'})}else l=nouveau(c,!film.fin);
    cles=[{f:0,...c,lot:l,coupe:false,repris:l.pret}];ici=0};
  const egal=(a,b)=>Math.abs(a.x-b.x)*b.k<.02&&Math.abs(a.y-b.y)*b.k<.02&&Math.abs(a.k/b.k-1)<3e-5;
  const _c={x:0,y:0,k:1},_e={x:0,y:0,k:1},_u=[0,0,0,0];
  /* Palier suivant : le plus loin possible tant que la toile de départ suffit, sans enjamber le début d'une pause */
  const etendre=()=>{const L=cles[cles.length-1],f0=L.f,fin=film.fin;if(f0>=fin)return false;
    const F=film;let g=f0+1;cadreDe(F,g,_c);
    if(egal(_c,L)){while(g<fin&&egal(cadreDe(F,g+1,_c),L))g++;L.lot.repos=true;cles.push({f:g,x:L.x,y:L.y,k:L.k,lot:L.lot,coupe:false});return true}
    let bas=L.repris?L.lot.k:L.k,cime=bas,bon=f0,repos=false;_u[0]=_u[1]=1e9;_u[2]=_u[3]=-1e9;boite(_u,L);
    for(;g<=Math.min(fin,f0+45);g++){cadreDe(F,g,_c);bas=Math.min(bas,_c.k);cime=Math.max(cime,_c.k);boite(_u,_c);
      if(cime/bas>1.34||(_u[2]-_u[0])*bas>larg*1.45||(_u[3]-_u[1])*bas>haut*1.45)break;
      if(L.repris){const b=L.lot.b,e=.5/_c.k;if(b[0]>_u[0]+e||b[1]>_u[1]+e||b[2]<_u[2]-e||b[3]<_u[3]-e)break}
      bon=g;if(g===fin||egal(cadreDe(F,g+6,_e),_c)){repos=true;break}}
    const coupe=bon===f0;g=coupe?f0+1:bon;const c=cadreDe(F,g,{});cles.push({f:g,...c,lot:nouveau(c,repos||g===fin),coupe});return true};
  /* Étapes de dessin d'une toile, avec ce qu'il faut de marge pour les images où elle sert */
  const batir=j=>{const l=cles[j].lot;let a=j,z=j;while(a>0&&cles[a-1].lot===l)a--;while((cles[z+1]||z+1===cles.length&&etendre())&&cles[z+1]?.lot===l)z++;
    const b=[1e9,1e9,-1e9,-1e9],de=a&&!cles[a].coupe?cles[a-1].f:cles[a].f,suite=cles[z+1],jusqua=suite?suite.f:cles[z].f;
    for(let f=de;f<=jusqua;f++)boite(b,cadreDe(film,f,_c));boite(b,l);
    const dernier=!suite&&!film.voyage,m=dernier?.1:0,mx=(larg*m+2)/l.k,my=(haut*m+2)/l.k,dl=l.repos||!grande?d:Math.min(d,1.5),t=l.k*dl;
    const vx=l.x-larg/2/l.k,vy=l.y-haut/2/l.k,x0=vx-Math.ceil((vx-b[0]+mx)*t)/t,y0=vy-Math.ceil((vy-b[1]+my)*t)/t,w=Math.ceil((b[2]+mx-x0)*t),h=Math.ceil((b[3]+my-y0)*t);
    l.d=dl;l.w=w;l.h=h;l.b=[x0,y0,x0+w/t,y0+h/t];l.cv=toileLibre(w,h);const q=l.cv.getContext('2d',{alpha:false}),v=l.v={k:l.k,larg:w/dl,haut:h/dl,tx:-x0*l.k,ty:-y0*l.k,X0:x0,Y0:y0,X1:l.b[2],Y1:l.b[3]};
    l.q=q;l.etapes=fond(q,dl,v,grande);
    if(film.tout){const s=film.D?Math.min(1,cles[j].f/film.D):1;l.tout=true;l.al=.38+.62*s;l.ep=1.3+.8*s;l.r=N;const al=l.al,ep=l.ep,L=[];for(let i=1;i<=N;i++)if(voit(v,E[i].b))L.push(E[i]);
      if(l.pays=s===1&&l.k<2.4)l.etapes.push(()=>{ecran(q,dl);nommerPays(q,v,Math.min(1,(2.4-l.k)*1.4),grande)});
      const traits=(L,c,a,e)=>{for(let i=0;i<L.length;i+=60)l.etapes.push(()=>{monde(q,dl,v);q.globalAlpha=a;q.strokeStyle=c;q.lineWidth=e/l.k;for(const e of L.slice(i,i+60))q.stroke(e.path);q.globalAlpha=1})};
      if(al>.8&&ep>2)traits(L,PAPIER,(al-.8)*5,ep+2.4);traits(L.filter(e=>!e.bleu),ENCRE,al,ep);traits(L.filter(e=>e.bleu),BLEU,al,ep);
    }else{l.r=0;for(let i=0,r=ancien();i<r;i+=60)l.etapes.push(()=>inscrire(l,Math.min(r,i+60)))}
    l.i=0};
  const inscrire=(l,r)=>{const q=l.q;monde(q,l.d,l.v);q.globalAlpha=l.al;q.lineWidth=l.ep/l.k;q.lineCap=q.lineJoin='round';for(let i=l.r+1;i<=r;i++){const e=E[i];if(voit(l.v,e.b)){q.strokeStyle=e.bleu?BLEU:ENCRE;q.stroke(e.path)}}q.globalAlpha=1;l.r=r};
  /* Exécute x étapes ; vrai quand la toile est prête */
  const dessiner=(j,x)=>{const l=cles[j].lot;if(l.pret)return true;if(!l.cv)batir(j);while(x-->0&&l.i<l.etapes.length)l.etapes[l.i++]();if(l.i<l.etapes.length)return false;l.etapes=null;l.pret=true;l.depuis=film.f;return true};
  const poserToile=(l,v,al,z)=>{const e=v.k/l.k,net=Math.abs(e-1)<1e-4,t=l.cv.style;let x=(l.b[0]-v.X0)*v.k,y=(l.b[1]-v.Y0)*v.k;
    /* à l'arrêt, un point de la toile tombe juste sur un point de l'écran */
    if(net){const a=Math.round(x*d)/d,b=Math.round(y*d)/d;if(Math.abs(a-x)*d<.1)x=a;if(Math.abs(b-y)*d<.1)y=b}
    t.transform='translate('+x+'px,'+y+'px) scale('+(net?1:e)/l.d+')';if(l.vu!==al)t.opacity=l.vu=al;if(l.rang!==z)t.zIndex=l.rang=z};
  /* Pose le fond de l'image en cours et fait avancer les toiles à venir ; rend la part des noms de pays déjà inscrits dessus */
  let reste=false;
  const poserFond=v=>{
    const f=film.f;while(cles[ici+1]||etendre()){if(cles[ici+1].f>f)break;const l=cles[ici].lot;ici++;if(l!==cles[ici].lot)liberer(l)}
    const A=cles[ici],B=cles[ici+1],r=ancien();dessiner(ici,1e9);const a=A.lot;let s=0;
    if(!a.tout&&a.r<r)inscrire(a,r);
    if(B&&!B.coupe&&B.lot!==a&&B.lot.pret){const b=B.lot,t=Math.max(A.f+(B.f-A.f)*.35,b.depuis);if(!b.tout&&b.r<r)inscrire(b,r);s=t<B.f?doux((f-t)/(B.f-t)):0}
    poserToile(a,v,1,1);if(B&&B.lot!==a&&B.lot.pret&&!B.coupe)poserToile(B.lot,v,s,2);
    return(a.pays?1-s:0)+(s>0&&B.lot.pays?s:0)};
  const devancer=()=>{/* juste assez d'étapes par image pour être prêt à l'heure */
    reste=false;let x=0,j=ici,vus=0;const f=film.f;
    while(vus<2&&(cles[j+1]||j+1===cles.length&&etendre())){j++;const l=cles[j].lot;if(l===cles[j-1].lot)continue;vus++;if(l.pret)continue;reste=true;
      if(!l.cv)batir(j);const images=Math.max(1,(cles[j-1].f-f+(vus===1?.5*(cles[j].f-cles[j-1].f):0))*60/PAS-1),m=l.etapes.length-l.i;x=Math.max(1,Math.ceil(m/images));dessiner(j,Math.min(x,m));break}};

  /* ----- Petites images toutes prêtes : noms, dessins, point, rose des vents ----- */
  const images=new Map(),mesure=document.createElement('canvas').getContext('2d');
  const vignette=(cle,taille,peindre)=>{let i=images.get(cle);if(i)return i;const t=taille(mesure);i={cv:document.createElement('canvas'),W:Math.ceil(t.w+12),H:Math.ceil(t.h),w:t.w};i.cv.width=i.W*2;i.cv.height=i.H*2;
    const q=i.cv.getContext('2d');q.scale(2,2);q.translate(6,i.H/2);q.textBaseline='middle';q.lineJoin=q.lineCap='round';peindre(q,t);images.set(cle,i);return i};
  const mot=(t,p,ital,trait,couleur)=>{const F=(ital?'italic ':'')+p+'px "Old Standard"';return vignette(t+F+couleur,q=>{q.font=F;return{w:q.measureText(t).width,h:p*1.7+6}},q=>{q.font=F;q.lineWidth=trait;q.strokeStyle=PAPIER;q.strokeText(t,0,0);q.fillStyle=couleur;q.fillText(t,0,0)})};
  const poserMot=(i,x,y)=>cx.drawImage(i.cv,x-6,y-i.H/2,i.W,i.H);
  const paysage=m=>vignette('pays'+m.n,q=>ecrirePays(q,m,grande),(q,t)=>{q.translate(t.w/2,0);ecrirePays(q,m,grande).tracer()});
  /* Les dessins des lieux, réduits d'avance à peu près à leur taille : plus nets en mouvement que réduits à la volée */
  let planche=null;
  const reduire=()=>{const f=grande&&d>1?3:2;planche=document.createElement('canvas');planche.f=f;planche.width=SX*f*4;planche.height=SY*f*9;const q=planche.getContext('2d');q.imageSmoothingQuality='high';dessins.forEach((L,t)=>L.forEach((c,g)=>c&&q.drawImage(c,g*SX*f,t*SY*f,SX*f,SY*f)))};
  const halo=vignette('halo',()=>({w:28,h:40}),q=>{q.translate(14,0);const g=q.createRadialGradient(0,0,0,0,0,19);for(let i=0;i<=12;i++){const t=i/12,z=Math.max(0,(t-.25)/.75);g.addColorStop(t,'rgba(252,252,250,'+(.94*Math.pow(1-z*z*(3-2*z),1.5)).toFixed(3)+')')}
    q.fillStyle=g;q.fillRect(-20,-20,40,40);q.fillStyle=ROUGE;q.beginPath();q.arc(0,0,5.5,0,7);q.fill()});
  const rose=()=>{const R=grande?46:26;return vignette('rose'+R,()=>({w:2*R+30,h:2*R+66}),q=>{q.translate(R+15,13);q.fillStyle=PAPIER;q.beginPath();q.arc(0,0,R+14,0,7);q.arc(0,-R-11,15,0,7);q.fill();
    q.strokeStyle=ENCRE;q.lineWidth=.8;for(const z of[.62,.68]){q.beginPath();q.arc(0,0,R*z,0,7);q.stroke()}
    for(let i=0;i<8;i++){q.save();const a=i<4?i*Math.PI/2+Math.PI/4:(i-4)*Math.PI/2,l=i<4?R*.68:R;q.rotate(a);for(const s of[-1,1]){q.beginPath();q.moveTo(0,0);q.lineTo(s*R*.15,-R*.17);q.lineTo(0,-l);q.closePath();q.fillStyle=s<0?PAPIER:ENCRE;q.fill();q.stroke()}q.restore()}
    q.font='17px "Old Standard"';q.textAlign='center';q.fillStyle=ENCRE;q.fillText('N',0,-R-11)})};

  /* ----- Dessins des lieux : ils paraissent et s'effacent en quatre dixièmes de seconde, selon le zoom seul ----- */
  const rangs=new Map();for(const v of villages){if(!rangs.has(v.k))rangs.set(v.k,{k:v.k,on:false,a:0});v.r=rangs.get(v.k)}
  const lieux=villages.slice().sort((a,b)=>a.y-b.y),echelle=k=>(grande?1.15:.95)*Math.min(1.5,.72+k/60);
  const FONDU=400;let bouge=false;
  const glisser=(o,dt)=>{const b=o.on?1:0;if(o.a!==b){o.a=o.on?Math.min(1,o.a+dt/FONDU):Math.max(0,o.a-dt/FONDU);bouge=true}};
  const poserLieux=(v,dt)=>{
    const k=v.k,bientot=cadreDe(film,Math.min(film.fin,film.f+8),_c).k,apres=cadreDe(film,Math.min(film.fin,film.f+PAS),_c).k;
    for(const r of rangs.values()){if(!r.on)r.on=k>=r.k*1.01&&apres>=r.k;else if(k<r.k*.97||bientot<r.k*.97)r.on=false;glisser(r,dt)}
    const e=echelle(k),w=SX*e,h=SY*e,f=planche.f;
    for(const l of lieux){const a=l.r.a;if(!a)continue;const x=l.x*k+v.tx,y=l.y*k+v.ty;if(x<-40||x>larg+40||y<-10||y>haut+40)continue;
      cx.globalAlpha=doux(a)*(l.c?1:.62);cx.drawImage(planche,l.g*SX*f,l.t*SY*f,SX*f,SY*f,x-w/2,y-SOL*e+3*e,w,h)}cx.globalAlpha=1};

  /* ----- Noms : chacun garde son côté tant qu'il est là ----- */
  let noms=[],tic=0;const parti=new Map();
  const faire=(e,c,voisin)=>{const v=voisin?e:parNom.get(e.n),p=voisin?police-2:police;return{n:e.n,x:e.x,y:e.y,v,c,voisin,muet:false,on:true,a:0,age:0,p,i:voisin?mot(e.n,p,true,3.5,e.c?'#24282d':'#6d7177'):mot(e.n,p,false,4.5,ENCRE)}};
  const _p=[0,0,0,0];
  /* Place d'un nom sur l'écran, selon son côté : droite, gauche, dessous, dessus */
  const cote4=(l,c,w,o=_p)=>{const e=echelle(w.k),ic=l.v?doux(l.v.r.a):0,h=l.p/2+1,a=l.x*w.k+w.tx,b=l.y*w.k+w.ty,z=9+(l.v?(LARG[l.v.t]*e/2-4)*ic:0),L=l.i.w;
    const x=c===0?a+z:c===1?a-z-L:a-L/2,y=c<2?b:c===2?b+h+8+(5*e-8)*ic:b-h-8-((l.voisin?l.v.t===3?22:15:14)*e-8)*ic;o[0]=x;o[1]=y-h;o[2]=x+L;o[3]=y+h;o.a=a;o.b=b;return o};
  const touche=(p,q,m=2)=>p[0]<q[2]+m&&p[2]>q[0]-m&&p[1]<q[3]&&p[3]>q[1];
  const zones=()=>{const R=grande?46:26;return[[larg-2*R-46,0,larg,2*R+56],[0,haut-60,grande?200:130,haut]]};
  const dedans=(p,Z)=>p[0]>=20&&p[2]<=larg-20&&p.a>=20&&p.a<=larg-20&&p.b>=26&&p.b<=haut-26&&p[1]>=8&&p[3]<=haut-8&&!Z.some(z=>touche(p,z));
  /* Carte arrêtée : tout ce qui tient, dans l'ordre, puis les lieux voisins */
  const fixerNoms=()=>{
    const w=vue(film.cible,larg,haut),liste=film.tout?REPERES:recents(u,24),pris=zones(),vus=new Set(),garde=[],voisins=[],e=echelle(w.k),Z=pris.slice();
    /* les dessins comptent comme si leur fondu était fini */
    const avant=new Map();for(const r of rangs.values()){avant.set(r,r.a);r.a=w.k>=r.k?1:0}
    for(const l of lieux){if(!l.r.a)continue;const x=l.x*w.k+w.tx,y=l.y*w.k+w.ty;if(x<-40||x>larg+40||y<-10||y>haut+40)continue;const z=LARG[l.t]*e/2;(l.c?pris:voisins).push([x-z,y-13*e,x+z,y+3*e])}
    if(!film.tout){const p=tete(u),a=p.x*w.k+w.tx,b=p.y*w.k+w.ty;pris.push([a-7,b-7,a+7,b+7])}
    const essayer=(l,cotes)=>{for(const c of cotes){const p=cote4(l,c,w,[]);if(!dedans(p,Z)||pris.some(q=>touche(p,q)))continue;l.c=c;pris.push(p);return true}return false};
    for(const e of liste){if(vus.has(e.n))continue;vus.add(e.n);const deja=noms.find(l=>l.on&&l.n===e.n&&!l.voisin&&!l.muet),l=faire(e,0,false),ic=l.v&&l.v.r.a,cotes=ic?[0,1,2,3]:[0,1];
      const mis=essayer(l,deja?[deja.c,...cotes]:cotes);if(!mis){if(ic)continue;l.muet=true;const a=e.x*w.k+w.tx,b=e.y*w.k+w.ty;if(a<20||a>larg-20||b<26||b>haut-26)continue}
      if(deja&&mis&&deja.c===l.c){deja.garde=true;garde.push(deja)}else garde.push(l)}
    pris.push(...voisins);if(!film.tout&&w.k>9)for(const v of lieux){if(vus.has(v.n)||!v.r.a)continue;const a=v.x*w.k+w.tx,b=v.y*w.k+w.ty;if(a<0||a>larg||b<0||b>haut)continue;vus.add(v.n);const l=faire(v,0,true);if(essayer(l,[0,1,2,3]))garde.push(l)}
    for(const[r,a]of avant)r.a=a;
    for(const l of noms)if(!garde.includes(l))l.on=false;
    noms=noms.filter(l=>l.a>0&&!l.on).concat(garde);for(const l of garde)if(!l.a)l.attend=true};
  /* Carte en marche : on regarde deux secondes plus loin, pour ne nommer que ce qui restera lisible */
  const LOIN=[0,6,14,24,36,50,64],vues=LOIN.map(()=>({})),points=LOIN.map(()=>({x:0,y:0,k:0})),PLAFOND=7;
  const choisirNoms=()=>{
    const f=film.f,Z=zones();LOIN.forEach((g,i)=>{const h=Math.min(film.fin,f+g);vue(cadreDe(film,h,_c),larg,haut,vues[i]);const p=tete(uDe(h),points[i]);p.x=p.x*vues[i].k+vues[i].tx;p.y=p.y*vues[i].k+vues[i].ty});
    const n=Math.floor(uDe(Math.min(film.fin,f+12))+1e-6),rang=new Map();for(let i=n;i>=Math.max(0,n-24);i--)if(!rang.has(E[i].n))rang.set(E[i].n,i);
    const poids=l=>(rang.has(l)?rang.get(l):-99)+(GRANDS.has(l)?10:0),sortir=l=>{l.on=false;parti.set(l.n,f)};
    const lieuVu=(l,c,i)=>{const p=cote4(l,c,vues[i],[]);return dedans(p,Z)?p:null};
    for(const l of noms){l.age++;if(!l.on)continue;l.attend=false;if(l.voisin||l.muet||!lieuVu(l,l.c,0)||!lieuVu(l,l.c,1)||!lieuVu(l,l.c,2)||!rang.has(l.n)&&l.age>25)sortir(l)}
    const vifs=noms.filter(l=>l.on);
    for(const A of vifs)for(const B of vifs)if(A!==B&&A.on&&B.on)for(let i=0;i<3;i++)if(touche(cote4(A,A.c,vues[i],[]),cote4(B,B.c,vues[i]))){sortir(poids(A.n)<poids(B.n)?A:B);break}
    let place=PLAFOND-vifs.filter(l=>l.on).length;if(place<0){vifs.filter(l=>l.on).sort((a,b)=>poids(a.n)-poids(b.n)).slice(0,-place).forEach(sortir);place=0}
    for(const[nom,r]of rang){if(noms.some(l=>l.n===nom)||f-(parti.get(nom)??-999)<(n-r<2?20:45))continue;
      const l=faire(E[r],0,false);let mieux=99;
      for(const c of[0,1,2,3]){if(c>1&&!l.v)break;let p=[0,1,2.2,2.4][c],i=0;for(;i<LOIN.length;i++){const b=lieuVu(l,c,i);if(!b)break;
          if(i<6&&noms.some(o=>(o.on||i<3)&&touche(b,cote4(o,o.c,vues[i]),4))){i=0;break}
          if(points[i].x>b[0]-6&&points[i].x<b[2]+6&&points[i].y>b[1]-6&&points[i].y<b[3]+6)p+=.7;
          if(i===0||i===4){const e=echelle(vues[i].k);for(const s of lieux){if(!s.r.on||s.n===nom)continue;const x=s.x*vues[i].k+vues[i].tx,y=s.y*vues[i].k+vues[i].ty,z=LARG[s.t]*e/2;if(x+z>b[0]&&x-z<b[2]&&y+3*e>b[1]&&y-13*e<b[3])p+=s.t>1&&s.t<5?3:s.c?1.5:.6}}}
        if(i<5)continue;p+=(LOIN.length-i)*.8;if(p<mieux){mieux=p;l.c=c}}
      if(mieux>9)continue;
      if(!place){if(n-r>1)break;const m=noms.filter(o=>o.on&&o.age>25&&poids(o.n)<poids(nom)).sort((a,b)=>poids(a.n)-poids(b.n))[0];if(!m)continue;sortir(m)}
      noms.push(l);break}};
  const poserNoms=(v,dt)=>{
    if(film.voyage){if((tic-=dt)<=0){tic=100;choisirNoms()}}else if(film.f>=film.D*.75)for(const l of noms)if(l.attend&&!noms.some(o=>o!==l&&o.n===l.n&&o.a>0))l.attend=false;
    let vide=false;
    for(const l of noms){if(l.on&&l.attend)continue;glisser(l,dt);if(!l.on&&!l.a){vide=true;continue}if(!l.a)continue;const al=doux(l.a),ic=l.v?doux(l.v.r.a):0,p=cote4(l,l.c,v);
      if(ic<1&&!l.voisin){cx.globalAlpha=al*(1-ic);cx.beginPath();cx.arc(p.a,p.b,2.6,0,7);cx.fillStyle=PAPIER;cx.fill();cx.lineWidth=1.3;cx.strokeStyle=ENCRE;cx.stroke()}
      if(!l.muet){cx.globalAlpha=al;poserMot(l.i,p[0],(p[1]+p[3])/2)}}
    if(vide)noms=noms.filter(l=>l.on||l.a);cx.globalAlpha=1};

  /* ----- Ce qui se dessine à chaque image ----- */
  const traceVue=(v,al)=>{/* le chemin récent : d'abord les liserés, puis les traits, pour qu'aucun ne se recoupe d'un coup */
    const k=v.k,p=pt,x=uTrace,m=Math.floor(x),r=cles[ici].lot.tout?Math.max(0,m-28):cles[ici].lot.r;monde(cx,d,v);cx.lineJoin=cx.lineCap='round';
    for(const liser of[true,false]){for(let i=r+1;i<=m;i++){const e=E[i];if(!voit(v,e.b))continue;const f=doux((x-12-i)/16),a=1-.62*f,w=2.8-1.5*f;
        if(liser){if(a<=.8)continue;cx.globalAlpha=al*(a-.8)*5;cx.lineWidth=(w+2.4)/k;cx.strokeStyle=PAPIER}else{cx.globalAlpha=al*a;cx.lineWidth=w/k;cx.strokeStyle=e.bleu?BLEU:ENCRE}cx.stroke(e.path)}
      if(m<N&&x>m){const e=E[m+1];cx.beginPath();for(let q=0;q<p.k;q++)cx[q?'lineTo':'moveTo'](e.p[q].x,e.p[q].y);cx.lineTo(p.x,p.y);cx.globalAlpha=al;cx.lineWidth=(liser?5.2:2.8)/k;cx.strokeStyle=liser?PAPIER:e.bleu?BLEU:ENCRE;cx.stroke()}}
    cx.globalAlpha=1};
  /* Cadre et échelle : quand le pas change, l'ancien et le nouveau se fondent */
  const pas={v:0,avant:0,a:1,on:true},barre={v:0,avant:0,a:1,on:true};
  const change=(o,v,dt)=>{if(!o.v)o.v=v;if(o.v!==v&&o.a===1){o.avant=o.v;o.v=v;o.a=0}glisser(o,dt)};
  const habiller=(v,dt)=>{
    change(pas,pasDe(v.k),dt);contour(cx,larg,haut,7);if(pas.a<1){cx.globalAlpha=1-doux(pas.a);graduer(cx,v,pas.avant,6);cx.globalAlpha=doux(pas.a)}graduer(cx,v,pas.v,6);cx.globalAlpha=1;filet(cx,larg,haut,6);
    const R=rose();cx.drawImage(R.cv,larg-R.W-7-8,7+1,R.W,R.H);
    const t=v.k*Math.cos(49*Math.PI/180)/Math.cos(lat((v.Y0+v.Y1)/2)*Math.PI/180);change(barre,[2,5,10,20,50,100,200].find(z=>z*t>(grande?90:60))||200,dt);
    const L=barre.a<.5?barre.avant:barre.v,w=L*t,ex=29,ey=haut-29;cx.globalAlpha=Math.abs(2*barre.a-1);cx.fillStyle=PAPIER;cx.fillRect(ex-8,ey-24,w+54,36);cx.lineWidth=1;cx.strokeStyle=ENCRE;cx.strokeRect(ex+.5,ey+.5,w,4);cx.fillStyle=ENCRE;cx.fillRect(ex,ey,w/4,4);cx.fillRect(ex+w/2,ey,w/4,4);
    const a=mot('0',14,false,0,ENCRE),b=mot(L+' km',14,false,0,ENCRE);poserMot(a,ex-2,ey-9);poserMot(b,ex+w-b.w/2,ey-9);cx.globalAlpha=1};
  const v={},pt={k:0,x:0,y:0},present={on:false,a:0};let ecrit='',date='',cleDate='';
  const image=h=>{
    const dt=serrer(h-av,0,100);av=h;af=0;bouge=false;
    if(film.f<film.fin)film.f=Math.min(film.fin,film.f+dt*PAS/1000);
    if(joue){u=film.f>=film.fin?N:uDe(film.f);if(film.f>=film.fin)arreter()}
    if(!film.tout)uTrace=u;
    present.on=!film.tout;glisser(present,dt);vue(cadreDe(film,film.f,cam),larg,haut,v);tete(uTrace,pt);
    const inscrits=poserFond(v),k=v.k;ecran(cx,d);cx.clearRect(0,0,larg,haut);cx.textBaseline='middle';
    if(k<2.4&&inscrits<1)for(const m of POSES){if(!m.n)continue;const x=m.x*k+v.tx,y=m.y*k+v.ty;if(x<-150||x>larg+150||y<-20||y>haut+20)continue;const i=paysage(m);cx.globalAlpha=Math.min(1,(2.4-k)*1.4)*(1-inscrits);cx.translate(x,y);cx.rotate(m.g);cx.drawImage(i.cv,-i.W/2,-i.H/2,i.W,i.H);ecran(cx,d)}
    if(k>2.2)for(const q of eau){if(!q.a.length||!voit(v,q.b))continue;for(const[a,b,g,m]of q.a){if(k<m)continue;const x=a*k+v.tx,y=b*k+v.ty;if(x<-60||x>larg+60||y<-60||y>haut+60)continue;
      const i=mot(q.nom,police-2,true,3,'#3b3f45');cx.globalAlpha=Math.min(1,(k/m-1)*8);cx.translate(x,y);cx.rotate(g);cx.drawImage(i.cv,-i.W/2,-10-i.H/2,i.W,i.H);ecran(cx,d)}}
    cx.globalAlpha=1;
    if(present.a)traceVue(v,doux(present.a));ecran(cx,d);
    poserLieux(v,dt);poserNoms(v,dt);habiller(v,dt);
    /* Le point passe par-dessus tout, sur un halo blanc diffus */
    if(present.a){cx.globalAlpha=doux(present.a);cx.drawImage(halo.cv,pt.x*k+v.tx-halo.W/2,pt.y*k+v.ty-halo.H/2,halo.W,halo.H);cx.globalAlpha=1}
    devancer();ecrire();friser();
    if(vu&&!af&&(joue||film.f<film.fin||bouge||reste||noms.some(l=>l.on&&l.attend)))af=requestAnimationFrame(image);
  };
  const ecrire=()=>{const e=E[Math.round(u)],i=Math.floor(u),c=film.tout?'':(joue?e.j:fige)+'/'+i,a=film.tout?bouton.dataset.environ.replace('{}',nb.format(Math.round(km[N]/100)*100)):e.n;
    if(a!==ecrit)lieu.textContent=ecrit=a;if(c!==cleDate){cleDate=c;const b=c&&dire(joue?e.j:fige)+', '+nb.format(Math.round(km[i]/10)*10)+' km';if(b!==date)quand.textContent=date=b}};

  /* Frise : un trait par jour, comme au début ; on y vise un moment en cliquant ou en glissant */
  const fx=fr.getContext('2d');let survol=-1,tient=false,dessous=null,fl=0,fh=0,fait='',dit=-1;
  const jourDe=e=>{const r=fr.getBoundingClientRect();return Math.max(0,Math.min(FIN,Math.round((e.clientX-r.left)/r.width*FIN)))};
  const friser=()=>{
    if(!dessous){fl=fr.clientWidth;fh=fr.clientHeight}
    const w=fl,h=fh,bas=h-24,sommet=26,px=j=>j/FIN*(w-2)+1;
    if(!dessous){fait='';fr.width=w*d;fr.height=h*d;dessous=document.createElement('canvas');dessous.width=w*d;dessous.height=h*d;const q=dessous.getContext('2d');q.scale(d,d);
      const l=Math.max(.6,w/FIN*.75);V.forEach(([v,b],j)=>{if(!v)return;q.fillStyle=b?BLEU:ENCRE;const z=v/100*(bas-sommet);q.fillRect(px(j)-l/2,bas-z,l,z)});
      q.fillStyle=ENCRE;q.fillRect(0,bas,w,1);q.font='17px "League Gothic"';q.textBaseline='middle';
      for(let a=1914;a<1920;a++){const j=Math.max(0,(Date.UTC(a,0,1)-DEB)/J),x=px(j);if(j>FIN)break;q.fillRect(x-.5,bas,1,8);if(px(Math.min(FIN,(Date.UTC(a+1,0,1)-DEB)/J))-x>30)q.fillText(a,x+5,bas+14)}}
    const i=Math.floor(u),ici=joue?E[i].j+(i<N?(E[i+1].j-E[i].j)*(u-i):0):fige,m=survol,cle=(ici<0?-1:Math.round(px(ici)*2))+'/'+m;
    if(cle!==fait){fait=cle;
      fx.setTransform(1,0,0,1,0,0);fx.clearRect(0,0,fr.width,fr.height);fx.drawImage(dessous,0,0);fx.scale(d,d);
      if(ici>=0){fx.fillStyle='rgba(252,252,250,.72)';fx.fillRect(px(ici),0,w,bas);fx.fillStyle=ROUGE;fx.fillRect(px(ici)-1,sommet-6,2,bas-sommet+6);fx.beginPath();fx.arc(px(ici),sommet-6,5,0,7);fx.fill()}
      if(m>=0){fx.fillStyle=ENCRE;if(m!==ici)fx.fillRect(px(m)-.5,sommet-4,1,bas-sommet+4);fx.font='17px "League Gothic"';fx.textBaseline='middle';const t=dire(m)+', '+E[finDuJour(m)].n,z=fx.measureText(t).width,x=Math.max(0,Math.min(w-z,px(m)-z/2));fx.fillText(t,x,9)}}
    const j=Math.max(0,Math.round(ici<0?FIN:ici));if(j!==dit){dit=j;fr.setAttribute('aria-valuenow',j);fr.setAttribute('aria-valuetext',dire(j))}
  };
  const aller=j=>{joue=false;fige=j;u=finDuJour(j);bouton.textContent=bouton.dataset.suite;if(larg)filmer(false)};
  fr.addEventListener('pointerdown',e=>{if(e.button)return;tient=true;fr.setPointerCapture(e.pointerId);survol=jourDe(e);aller(survol)});
  fr.addEventListener('pointermove',e=>{const j=jourDe(e);if(j===survol)return;survol=j;if(tient)aller(survol);else if(!af)friser()});
  for(const t of['pointerup','pointercancel'])fr.addEventListener(t,e=>{tient=false;if(e.pointerType!=='mouse')survol=-1;lancer()});
  fr.addEventListener('pointerleave',()=>{if(!tient){survol=-1;if(!af)friser()}});
  fr.addEventListener('keydown',e=>{const p={ArrowRight:1,ArrowUp:1,ArrowLeft:-1,ArrowDown:-1,PageUp:30,PageDown:-30,Home:-1e4,End:1e4}[e.key];if(!p)return;e.preventDefault();aller(Math.max(0,Math.min(FIN,(fige<0?joue?E[Math.floor(u)].j:FIN:fige)+p)))});
  fr.setAttribute('aria-valuemin',0);fr.setAttribute('aria-valuemax',FIN);
  const lancer=()=>{if(!af&&vu&&film){av=performance.now();af=requestAnimationFrame(image)}};
  const arreter=()=>{joue=false;fige=-1;u=N;bouton.textContent=bouton.dataset.jouer;filmer(false)};
  bouton.addEventListener('click',()=>{if(joue)return arreter();if(fige<0||u>=N)u=0;joue=true;fige=-1;bouton.textContent=bouton.dataset.arreter;if(larg)filmer(true)});
  const installer=()=>{d=finesse();larg=cv.clientWidth;haut=cv.clientHeight;cv.width=larg*d;cv.height=haut*d;grande=larg>700;police=grande?17:14;trajet=travail=null;dessous=null;images.clear();images.set('halo',halo);noms=[];reduire();
    for(const c of cles)liberer(c.lot);cles=[];filmer(joue,true);preparer()};
  new IntersectionObserver(v=>{vu=v[0].isIntersecting;if(vu){if(!larg)installer();else preparer();lancer()}}).observe(cv);
  addEventListener('resize',()=>{if(larg&&(cv.clientWidth!==larg||Math.abs(cv.clientHeight-haut)>120))installer();else if(larg&&fr.clientWidth!==fl){dessous=null;lancer()}});
  calme.addEventListener('change',()=>{trajet=travail=null;if(larg&&!film.tout)filmer(joue,true);else preparer()});
}
})();
