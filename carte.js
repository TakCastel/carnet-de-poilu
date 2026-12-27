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
const surVoie=(e,f)=>{const s=f*e.km;let k=1;while(k<e.l.length-1&&e.l[k]<s)k++;const q=(s-e.l[k-1])/(e.l[k]-e.l[k-1]||1),a=e.p[k-1],b=e.p[k];return{k,x:a.x+(b.x-a.x)*q,y:a.y+(b.y-a.y)*q}};
const tete=u=>{const i=Math.min(N,Math.floor(u)),f=u-i;return i<N&&f>0?surVoie(E[i+1],f):{k:0,x:E[i].x,y:E[i].y}};
const finDuJour=j=>{let a=0,b=N;while(a<b){const m=(a+b+1)>>1;E[m].j<=j?a=m:b=m-1}return a};
const PAPIER='#fcfcfa',ENCRE='#0c0d10',TRAIT='#4a4e54',BLEU='#1d3fa6',ROUGE='#d0202a';

function toile(cv){
  const cx=cv.getContext('2d'),t={larg:0,haut:0,cam:null};
  t.taille=()=>{const d=devicePixelRatio||1;t.larg=cv.clientWidth;t.haut=cv.clientHeight;cv.width=t.larg*d;cv.height=t.haut*d};
  t.cadrer=(b,marge,min)=>({x:(b[0]+b[2])/2,y:(b[1]+b[3])/2,k:1/Math.max((b[2]-b[0])/(t.larg-marge),(b[3]-b[1])/(t.haut-marge),min/t.larg)});
  t.viser=(c,g)=>{if(!t.cam)t.cam=c;else{t.cam.x+=(c.x-t.cam.x)*g;t.cam.y+=(c.y-t.cam.y)*g;t.cam.k*=Math.pow(c.k/t.cam.k,g)}
    return Math.abs(c.k/t.cam.k-1)<.004&&Math.hypot(c.x-t.cam.x,c.y-t.cam.y)*t.cam.k<.4};
  /* Le point ne sort jamais du cadre, même quand la carte est encore en train d'arriver */
  t.garder=(p,m=.14)=>{const w=t.larg*(.5-m)/t.cam.k,h=t.haut*(.5-m)/t.cam.k;t.cam.x=Math.max(p.x-w,Math.min(p.x+w,t.cam.x));t.cam.y=Math.max(p.y-h,Math.min(p.y+h,t.cam.y))};
  /* o : u (avancement), vieux (opacité de l'ancien), recent (étapes nettes), noms (étapes à nommer), police, point, grand */
  t.peindre=o=>{
    const {larg,haut}=t,d=devicePixelRatio||1,{k}=t.cam,tx=larg/2-t.cam.x*k,ty=haut/2-t.cam.y*k,sx=x=>x*k+tx,sy=y=>y*k+ty;
    const X0=-tx/k,Y0=-ty/k,X1=X0+larg/k,Y1=Y0+haut/k,marge=26/k,voit=(b,m=0)=>b[0]<X1+m&&b[2]>X0-m&&b[1]<Y1+m&&b[3]>Y0-m;
    const ecran=()=>cx.setTransform(d,0,0,d,0,0),monde=()=>cx.setTransform(d*k,0,0,d*k,d*tx,d*ty);
    ecran();cx.globalAlpha=1;cx.fillStyle=PAPIER;cx.fillRect(0,0,larg,haut);cx.lineJoin=cx.lineCap='round';
    /* Parallèles et méridiens */
    const pas=k<1.2?2:k<4?1:k<12?.5:.25,lon=x=>x/73,lat=y=>(Math.atan(Math.exp(-y/4183))*2-Math.PI/2)*180/Math.PI;
    cx.strokeStyle=ENCRE;cx.globalAlpha=.13;cx.lineWidth=.7;cx.beginPath();
    for(let a=Math.ceil(lon(X0)/pas)*pas;a<lon(X1);a+=pas){cx.moveTo(sx(X(a)),0);cx.lineTo(sx(X(a)),haut)}
    for(let a=Math.ceil(lat(Y1)/pas)*pas;a<lat(Y0);a+=pas){cx.moveTo(0,sy(Y(a)));cx.lineTo(larg,sy(Y(a)))}cx.stroke();cx.globalAlpha=1;
    /* Lignes d'eau : la côte répétée vers le large, de plus en plus pâle */
    monde();const cotes=cote.filter(c=>voit(c.b,marge));
    [[21,'#d3d6d8'],[15.5,'#b9bdc1'],[10.5,'#9a9fa4'],[6,'#7b8086']].forEach(([w,c])=>{for(const[l,s]of[[w*2+1.3,c],[w*2-.3,PAPIER]]){cx.lineWidth=l/k;cx.strokeStyle=s;for(const q of cotes)cx.stroke(q.p)}});
    cx.fillStyle=PAPIER;for(const q of terre)if(voit(q.b))cx.fill(q.p);
    /* Rivières : un filet, puis deux rives quand on s'approche */
    const eaux=eau.filter(q=>voit(q.b));cx.strokeStyle=TRAIT;cx.lineWidth=(k>3?2.6:.7)/k;for(const q of eaux)cx.stroke(q.p);
    if(k>3){cx.strokeStyle=PAPIER;cx.lineWidth=1.3/k;for(const q of eaux)cx.stroke(q.p)}
    for(const q of lac)if(voit(q.b)){cx.fillStyle='#dcdfe1';cx.fill(q.p);cx.strokeStyle=TRAIT;cx.lineWidth=.8/k;cx.stroke(q.p)}
    cx.strokeStyle=ENCRE;cx.lineWidth=1.3/k;for(const q of cotes)cx.stroke(q.p);
    /* Montagnes */
    const g=Math.min(1.5,Math.max(.55,k*(larg>700?.95:1.1)));cx.lineWidth=.8;cx.strokeStyle='#5b5f65';cx.fillStyle=PAPIER;
    for(const[a,b,z]of monts){const x=sx(a),y=sy(b);if(x<-15||x>larg+15||y<-5||y>haut+15)continue;cx.setTransform(d*g,0,0,d*g,d*x,d*y);cx.fill(relief[z]);cx.stroke(relief[z])}
    /* Mers et pays */
    ecran();cx.textBaseline='middle';
    if(k<2.4){cx.globalAlpha=Math.min(1,(2.4-k)*1.4);for(const m of POSES){if(!m.n)continue;const x=sx(m.x),y=sy(m.y);if(x<-150||x>larg+150||y<-20||y>haut+20)continue;
      const pays=m.t===2,f=(larg>700?1:.72)*(m.t===1?21:pays?19:16);cx.font=(pays?'':'italic ')+f+'px "Old Standard"';cx.fillStyle=pays?'#6d7177':'#3b3f45';
      const mot=pays?m.n.toUpperCase():m.n,e=f*(pays?.42:.2),l=[...mot],w=l.reduce((z,c)=>z+cx.measureText(c).width+e,-e);
      cx.save();cx.translate(x,y);cx.rotate(m.g);let q=-w/2;for(const c of l){cx.lineWidth=4;cx.strokeStyle=PAPIER;cx.strokeText(c,q,0);cx.fillText(c,q,0);q+=cx.measureText(c).width+e}cx.restore()}cx.globalAlpha=1}
    /* Noms des rivières, couchés le long de l'eau */
    if(k>2.2){cx.font='italic '+(o.police-2)+'px "Old Standard"';cx.textAlign='center';
      for(const q of eaux)for(const[a,b,g,m]of q.a){if(k<m)continue;const x=sx(a),y=sy(b);if(x<-60||x>larg+60||y<-60||y>haut+60)continue;
        cx.globalAlpha=Math.min(1,(k/m-1)*8);cx.fillStyle='#3b3f45';cx.save();cx.translate(x,y);cx.rotate(g);cx.lineWidth=3;cx.strokeStyle=PAPIER;cx.strokeText(q.nom,0,-10);cx.fillText(q.nom,0,-10);cx.restore()}
      cx.globalAlpha=1;cx.textAlign='left'}
    /* Le chemin parcouru : l'ancien s'efface, le récent est net */
    monde();const n=Math.floor(o.u),p=tete(o.u),FONDU=o.recent?16:0,r=Math.max(0,n-o.recent-FONDU),net=Math.max(r,n-o.recent);
    const lot=(de,a,al,w)=>{cx.globalAlpha=al;const L=[];for(let i=Math.max(1,de);i<=a;i++)if(voit(E[i].b))L.push(E[i]);
      if(al>.8&&w>2){cx.globalAlpha=(al-.8)*5;cx.strokeStyle=PAPIER;cx.lineWidth=(w+2.4)/k;for(const e of L)cx.stroke(e.path);cx.globalAlpha=al}
      cx.lineWidth=w/k;for(const bleu of[false,true]){cx.strokeStyle=bleu?BLEU:ENCRE;for(const e of L)if(e.bleu===bleu)cx.stroke(e.path)}cx.globalAlpha=1};
    lot(1,r,o.vieux,o.grand&&!o.point?2.1:1.3);
    /* Entre les deux, chaque trajet pâlit et s'affine au fil du voyage */
    for(let i=r+1;i<=net;i++){const v=Math.max(0,Math.min(1,(o.u-o.recent-i)/FONDU)),f=v*v*(3-2*v);lot(i,i,1+(o.vieux-1)*f,2.8-1.5*f)}
    lot(net+1,n,1,2.8);
    if(n<N&&o.u>n){const e=E[n+1];cx.beginPath();for(let q=0;q<p.k;q++)cx[q?'lineTo':'moveTo'](e.p[q].x,e.p[q].y);cx.lineTo(p.x,p.y);cx.strokeStyle=e.bleu?BLEU:ENCRE;cx.lineWidth=2.8/k;cx.stroke()}
    ecran();
    /* Villages, villes et forts, du fond vers le devant */
    const ech=(o.grand?larg>700?1.15:.95:.82)*Math.min(1.5,.72+k/60),haie=o.grand?1:1.35,poses=[];
    for(const v of villages){const al=Math.min(1,(k/haie-v.k)/(v.k*.12));if(al<=0)continue;const x=sx(v.x),y=sy(v.y);if(x<-40||x>larg+40||y<-10||y>haut+40)continue;poses.push([v,x,y,al])}
    const pris=[],voisins=[];if(o.grand){const R=larg>700?46:26;pris.push([larg-2*R-46,0,larg,2*R+56],[0,haut-60,larg>700?200:130,haut])}
    if(poses.length){const V=poses.slice().sort((a,b)=>a[2]-b[2]),w=SX*ech,h=SY*ech;for(const[v,x,y,al]of V){cx.globalAlpha=al*(v.c?1:.62);cx.drawImage(dessins[v.t][v.g],x-w/2,y-SOL*ech+3*ech,w,h);const l=LARG[v.t]*ech/2;if(al>.5)(v.c?pris:voisins).push([x-l,y-13*ech,x+l,y+3*ech])}cx.globalAlpha=1}
    const pose=new Map(poses.filter(p=>p[3]>.5).map(p=>[p[0],p]));
    /* Noms des étapes : dans l'ordre donné, jamais deux l'un sur l'autre */
    cx.font=o.police+'px "Old Standard"';const h=o.police/2+1,bord=o.grand?20:14,vus=new Set();
    if(o.point)pris.push([sx(p.x)-7,sy(p.y)-7,sx(p.x)+7,sy(p.y)+7]);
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
    if(o.point){cx.fillStyle=ROUGE;cx.beginPath();cx.arc(sx(p.x),sy(p.y),5.5,0,7);cx.fill();cx.lineWidth=2;cx.strokeStyle=PAPIER;cx.stroke()}
    /* Cadre gradué */
    const c=o.grand?7:5,e=c-1;cx.fillStyle=PAPIER;cx.fillRect(0,0,larg,c);cx.fillRect(0,haut-c,larg,c);cx.fillRect(0,0,c,haut);cx.fillRect(larg-c,0,c,haut);cx.fillStyle=ENCRE;
    const q=pas/2;for(let i=Math.floor(lon(X0)/q);i*q<lon(X1);i++)if(i%2){const a=Math.max(0,sx(X(i*q))),b=Math.min(larg,sx(X((i+1)*q)));if(b>a){cx.fillRect(a,0,b-a,e);cx.fillRect(a,haut-e,b-a,e)}}
    for(let i=Math.floor(lat(Y1)/q);i*q<lat(Y0);i++)if(i%2){const b=Math.min(haut,sy(Y(i*q))),a=Math.max(0,sy(Y((i+1)*q)));if(b>a){cx.fillRect(0,a,e,b-a);cx.fillRect(larg-e,a,e,b-a)}}
    cx.strokeStyle=ENCRE;cx.lineWidth=1;cx.strokeRect(e+.5,e+.5,larg-2*e-1,haut-2*e-1);cx.fillRect(0,haut-1,larg,1);
    if(o.grand)ornements(k,larg,haut,c,lat(t.cam.y));
  };
  /* Rose des vents et échelle */
  const ornements=(k,larg,haut,c,la)=>{
    const R=larg>700?46:26,x=larg-c-R-24,y=c+R+30;cx.save();cx.translate(x,y);cx.fillStyle=PAPIER;cx.beginPath();cx.arc(0,0,R+14,0,7);cx.arc(0,-R-11,15,0,7);cx.fill();
    cx.strokeStyle=ENCRE;cx.lineWidth=.8;for(const z of[.62,.68]){cx.beginPath();cx.arc(0,0,R*z,0,7);cx.stroke()}
    for(let i=0;i<8;i++){cx.save();const a=i<4?i*Math.PI/2+Math.PI/4:(i-4)*Math.PI/2,l=i<4?R*.68:R;cx.rotate(a);for(const s of[-1,1]){cx.beginPath();cx.moveTo(0,0);cx.lineTo(s*R*.15,-R*.17);cx.lineTo(0,-l);cx.closePath();cx.fillStyle=s<0?PAPIER:ENCRE;cx.fill();cx.stroke()}cx.restore()}
    cx.font='17px "Old Standard"';cx.textAlign='center';cx.fillStyle=ENCRE;cx.fillText('N',0,-R-11);cx.restore();
    const v=k*Math.cos(49*Math.PI/180)/Math.cos(la*Math.PI/180),L=[2,5,10,20,50,100,200].find(z=>z*v>(larg>700?90:60))||200,w=L*v,ex=c+22,ey=haut-c-22;
    cx.fillStyle=PAPIER;cx.fillRect(ex-8,ey-24,w+54,36);cx.lineWidth=1;cx.strokeStyle=ENCRE;cx.strokeRect(ex+.5,ey+.5,w,4);cx.fillStyle=ENCRE;cx.fillRect(ex,ey,w/4,4);cx.fillRect(ex+w/2,ey,w/4,4);
    cx.font='14px "Old Standard"';cx.fillText('0',ex-2,ey-9);cx.textAlign='center';cx.fillText(L+' km',ex+w,ey-9);cx.textAlign='left';
  };
  return t;
}
/* Cadres fixes : le voyage est découpé en régions, et la carte ne change de cadre que d'une région à l'autre.
   Le découpage retenu est celui qui coûte le moins, entre changer souvent (prix) et regarder de trop loin (au-delà de mini km). */
const decouper=(ratio,mini,prix,poids=.16)=>{const C=[0],P=[0],G=[],T=[0];
  /* Une étape où il reste longtemps compte plus qu'une gare traversée */
  E.forEach((e,i)=>T.push(T[i]+1+Math.min(40,((E[i+1]||e).j-e.j))/5));
  for(let j=0;j<=N;j++){let b=[1e9,1e9,-1e9,-1e9],m=1e9;for(let i=j;i>=0;i--){const q=E[i].b||[E[i].x,E[i].y,E[i].x,E[i].y];b=[Math.min(b[0],q[0]),Math.min(b[1],q[1]),Math.max(b[2],q[2]),Math.max(b[3],q[3])];
    const v=C[i]+prix+(T[j+1]-T[i])*poids*Math.log(Math.max(1,Math.max((b[2]-b[0])*ratio,b[3]-b[1])/mini));if(v<m){m=v;P[j+1]=i;G[j]=b}}C[j+1]=m}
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

/* ---------- Grande carte : tout le parcours, à rejouer ---------- */
{
  const S=document.querySelector('.parcours'),cv=S.querySelector('canvas'),T=toile(cv),bouton=S.querySelector('button'),lieu=S.querySelector('strong'),quand=S.querySelector('time'),fr=S.querySelector('.viseur');
  const REPERES=['Verdun','Paris','Hauts Chemins','Bordeaux','Nice','Vicence','Calais','Nantes','Lyon','Toulouse','Arles','Milan','Biarritz','Amiens','Modane','Tours','Turin','Lourdes','Gênes','Troyes','Chaumont','Marseille','Poitiers','Saint-Omer','Reims','Orléans','Sedan','Toul'].map(n=>E.find(e=>e.n===n)).filter(Boolean);
  const tout=E.reduce((o,e)=>e.b?[Math.min(o[0],e.b[0]),Math.min(o[1],e.b[1]),Math.max(o[2],e.b[2]),Math.max(o[3],e.b[3])]:o,[1e9,1e9,-1e9,-1e9]);
  /* Durée de chaque étape : un long trajet prend plus de temps, sans traîner */
  const H=[0];for(let i=1;i<=N;i++)H.push(H[i-1]+.5+Math.sqrt(E[i].km)/5);
  const DUREE=100000,km=[0];for(let i=1;i<=N;i++)km.push(km[i-1]+E[i].km*Math.cos(Math.atan(Math.sinh(-E[i].y/4183)))/Math.cos(49*Math.PI/180));
  const nb=new Intl.NumberFormat(document.documentElement.lang);
  const MARGE=()=>Math.min(150,T.larg*.2,T.haut*.26);let R=null,forme=0;const regions=()=>{const f=Math.round(T.haut/T.larg*10)/10;if(!R||f!==forme){forme=f;R=decouper(f,26,6,.3)}return R};
  let joue=false,fige=-1,s=0,u=N,av=0,af=0,vu=false;const FIN=V.length-1;
  const avance=()=>{const c=s*H[N];let a=0,b=N;while(a<b){const m=(a+b+1)>>1;H[m]<=c?a=m:b=m-1}return a>=N?N:a+(c-H[a])/(H[a+1]-H[a])};
  const image=h=>{
    const dt=Math.max(0,Math.min(50,h-av));av=h;
    if(joue){/* il ralentit pendant que la carte change de cadre */
      const c=T.cam&&T.cadrer(regions()[Math.min(N,Math.ceil(u-.02))],MARGE(),62),e=c?Math.min(1,Math.abs(Math.log(c.k/T.cam.k))+Math.hypot(c.x-T.cam.x,c.y-T.cam.y)*c.k/T.larg):0;
      s=Math.min(1,s+dt/DUREE*(1-.75*e));u=avance();if(s>=1)arreter()}
    const pres=joue||fige>=0,pose=T.viser(joue||fige>=0?T.cadrer(regions()[Math.min(N,Math.ceil(u-.02))],MARGE(),62):T.cadrer(tout,Math.min(120,T.larg*.14),70),amorti(dt,650));if(joue||fige>=0)T.garder(tete(u),.07);
    T.peindre({u,vieux:pres?.38:1,recent:pres?12:0,noms:pres?recents(u,24):REPERES,police:T.larg>700?17:14,point:pres,grand:true});
    const e=E[Math.round(u)],n=Math.floor(u),a=pres?e.n:bouton.dataset.environ.replace('{}',nb.format(Math.round(km[N]/100)*100)),b=pres?dire(joue?e.j:fige)+', '+nb.format(Math.round(km[n]/10)*10)+' km':'';
    if(lieu.textContent!==a)lieu.textContent=a;if(quand.textContent!==b)quand.textContent=b;
    friser();
    af=(!joue&&pose)||!vu?0:requestAnimationFrame(image);
  };
  /* Frise : un trait par jour, comme au début ; on y vise un moment en cliquant ou en glissant */
  const fx=fr.getContext('2d');let survol=-1,tient=false,dessous=null,fl=0;
  const jourDe=e=>{const r=fr.getBoundingClientRect();return Math.max(0,Math.min(FIN,Math.round((e.clientX-r.left)/r.width*FIN)))};
  const friser=()=>{
    const d=devicePixelRatio||1,w=fr.clientWidth,h=fr.clientHeight,bas=h-24,haut=26,px=j=>j/FIN*(w-2)+1;
    if(!dessous||fl!==w){fl=w;fr.width=w*d;fr.height=h*d;dessous=document.createElement('canvas');dessous.width=w*d;dessous.height=h*d;const q=dessous.getContext('2d');q.scale(d,d);
      const l=Math.max(.6,w/FIN*.75);V.forEach(([v,b],j)=>{if(!v)return;q.fillStyle=b?BLEU:ENCRE;const z=v/100*(bas-haut);q.fillRect(px(j)-l/2,bas-z,l,z)});
      q.fillStyle=ENCRE;q.fillRect(0,bas,w,1);q.font='17px "League Gothic"';q.textBaseline='middle';
      for(let a=1914;a<1920;a++){const j=Math.max(0,(Date.UTC(a,0,1)-DEB)/J),x=px(j);if(j>FIN)break;q.fillRect(x-.5,bas,1,8);if(px(Math.min(FIN,(Date.UTC(a+1,0,1)-DEB)/J))-x>30)q.fillText(a,x+5,bas+14)}}
    fx.setTransform(1,0,0,1,0,0);fx.clearRect(0,0,fr.width,fr.height);fx.drawImage(dessous,0,0);fx.scale(d,d);
    const n=Math.floor(u),ici=joue?E[n].j+(n<N?(E[n+1].j-E[n].j)*(u-n):0):fige;
    if(ici>=0){fx.fillStyle='rgba(252,252,250,.72)';fx.fillRect(px(ici),0,w,bas);fx.fillStyle=ROUGE;fx.fillRect(px(ici)-1,haut-6,2,bas-haut+6);fx.beginPath();fx.arc(px(ici),haut-6,5,0,7);fx.fill()}
    const m=survol;if(m>=0){fx.fillStyle=ENCRE;if(m!==ici)fx.fillRect(px(m)-.5,haut-4,1,bas-haut+4);fx.font='17px "League Gothic"';fx.textBaseline='middle';const t=dire(m)+', '+E[finDuJour(m)].n,z=fx.measureText(t).width,x=Math.max(0,Math.min(w-z,px(m)-z/2));fx.fillText(t,x,9)}
    fr.setAttribute('aria-valuenow',Math.max(0,Math.round(ici<0?FIN:ici)));fr.setAttribute('aria-valuetext',dire(Math.max(0,Math.round(ici<0?FIN:ici))));
  };
  const aller=j=>{joue=false;fige=j;u=finDuJour(j);s=H[u]/H[N];bouton.textContent=bouton.dataset.suite;lancer()};
  fr.addEventListener('pointerdown',e=>{if(e.button)return;tient=true;fr.setPointerCapture(e.pointerId);survol=jourDe(e);aller(survol)});
  fr.addEventListener('pointermove',e=>{survol=jourDe(e);if(tient)aller(survol);else if(!af)friser()});
  for(const t of['pointerup','pointercancel'])fr.addEventListener(t,e=>{tient=false;if(e.pointerType!=='mouse')survol=-1;lancer()});
  fr.addEventListener('pointerleave',()=>{if(!tient){survol=-1;if(!af)friser()}});
  fr.addEventListener('keydown',e=>{const p={ArrowRight:1,ArrowUp:1,ArrowLeft:-1,ArrowDown:-1,PageUp:30,PageDown:-30,Home:-1e4,End:1e4}[e.key];if(!p)return;e.preventDefault();aller(Math.max(0,Math.min(FIN,(fige<0?joue?E[Math.floor(u)].j:FIN:fige)+p)))});
  fr.setAttribute('aria-valuemin',0);fr.setAttribute('aria-valuemax',FIN);
  const lancer=()=>{if(!af&&vu){av=performance.now();af=requestAnimationFrame(image)}};
  const arreter=()=>{joue=false;fige=-1;u=N;bouton.textContent=bouton.dataset.jouer;lancer()};
  bouton.addEventListener('click',()=>{if(joue)return arreter();if(fige<0||s>=1){s=0;u=0}joue=true;fige=-1;bouton.textContent=bouton.dataset.arreter;lancer()});
  new IntersectionObserver(v=>{vu=v[0].isIntersecting;if(vu){if(!T.larg)T.taille();lancer()}}).observe(cv);
  addEventListener('resize',()=>{if(cv.clientWidth!==T.larg||Math.abs(cv.clientHeight-T.haut)>120){T.taille();T.cam=null;lancer()}});
}
})();
