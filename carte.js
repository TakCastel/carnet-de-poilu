/* La carte qui suit la lecture. Chargée seulement sur grand écran. */
(async()=>{
const boite=document.querySelector('.carte'),cv=boite.querySelector('canvas'),cx=cv.getContext('2d'),nom=boite.querySelector('strong');
const D=await(await fetch(boite.dataset.src)).json();
const calme=matchMedia('(prefers-reduced-motion: reduce)'),large=matchMedia('(min-width:1180px)');
await document.fonts.load('16px "League Gothic"');
/* Projection de Mercator, en « kilomètres » vers 49° nord */
const X=l=>l*73,Y=l=>-Math.log(Math.tan(Math.PI/4+l*Math.PI/360))*4183;
const trace=L=>{const p=new Path2D();L.forEach(P=>{for(let i=0;i<P.length;i+=2)p[i?'lineTo':'moveTo'](X(P[i]/1000),Y(P[i+1]/1000))});return p};
const ferme=L=>{const p=trace([]);L.forEach(P=>{const q=trace([P]);q.closePath();p.addPath(q)});return p};
const terre=ferme(D.fond.terre),eau=trace(D.fond.eau),lac=ferme(D.fond.lac);
const lieux=D.lieux.map(([n,a,b])=>({n,x:X(a),y:Y(b)}));
const E=D.etapes.map(([j,i])=>({j,...lieux[i],bleu:V[j]&&V[j][1]})),N=E.length-1;
/* Tracé de chaque étape : le long des rails quand on les connaît, tout droit sinon */
E.forEach((e,i)=>{if(!i)return;const a=D.etapes[i-1][1],b=D.etapes[i][1],v=D.voies[a+'-'+b],w=v||D.voies[b+'-'+a],m=[];
  if(w){for(let k=0;k<w.length;k+=2)m.push({x:X(w[k]/1000),y:Y(w[k+1]/1000)});if(!v)m.reverse()}
  e.p=[E[i-1],...m,e];e.l=[0];for(let k=1;k<e.p.length;k++)e.l.push(e.l[k-1]+Math.hypot(e.p[k].x-e.p[k-1].x,e.p[k].y-e.p[k-1].y))});
const surVoie=(e,f)=>{const s=f*e.l[e.l.length-1];let k=1;while(k<e.l.length-1&&e.l[k]<s)k++;const q=(s-e.l[k-1])/(e.l[k]-e.l[k-1]||1),a=e.p[k-1],b=e.p[k];return{k,x:a.x+(b.x-a.x)*q,y:a.y+(b.y-a.y)*q}};
const finDuJour=j=>{let a=0,b=N;while(a<b){const m=(a+b+1)>>1;E[m].j<=j?a=m:b=m-1}return a};

let u=0,but=0,cam=null,av=0,larg=0,haut=0;
function taille(){const d=devicePixelRatio||1;larg=cv.clientWidth;haut=cv.clientHeight;cv.width=larg*d;cv.height=haut*d}
const tete=()=>{const i=Math.min(N,Math.floor(u)),f=u-i;return i<N&&f>0?surVoie(E[i+1],f):{k:0,x:E[i].x,y:E[i].y}};
/* Ce que la caméra doit montrer : les étapes voisines, et le coin où il vit en ce moment */
function cadre(){
  const t=tete(),n=Math.floor(u),P=[t];
  for(let i=Math.max(0,n-14);i<=Math.min(N,n+6);i++)if((i>=n-1&&i<=n+2)||Math.hypot(E[i].x-t.x,E[i].y-t.y)<45)P.push(E[i]);
  const xs=P.map(p=>p.x),ys=P.map(p=>p.y),x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);
  const m=Math.max((x1-x0)/(larg-70),(y1-y0)/(haut-70),34/larg);
  return{x:(x0+x1)/2,y:(y0+y1)/2,k:1/m};
}
function peindre(){
  const d=devicePixelRatio||1,{k}=cam,tx=larg/2-cam.x*k,ty=haut/2-cam.y*k,sx=x=>x*k+tx,sy=y=>y*k+ty;
  cx.setTransform(d,0,0,d,0,0);cx.fillStyle='#2b2f35';cx.fillRect(0,0,larg,haut);
  cx.setTransform(d*k,0,0,d*k,d*tx,d*ty);
  cx.fillStyle='#0c0d10';cx.fill(terre);cx.lineJoin=cx.lineCap='round';
  cx.strokeStyle='#8b939b';cx.lineWidth=.8/k;cx.stroke(terre);
  cx.strokeStyle='#454c55';cx.lineWidth=(k>4?1.6:.7)/k;cx.stroke(eau);cx.fillStyle='#2b2f35';cx.fill(lac);
  cx.setTransform(d,0,0,d,0,0);
  /* Le chemin parcouru : l'ancien s'efface, le récent est net */
  const n=Math.floor(u),t=tete();
  const lot=(de,a,al,w)=>{for(const bleu of[false,true]){cx.beginPath();for(let i=Math.max(1,de);i<=a;i++)if(!!E[i].bleu===bleu)E[i].p.forEach((q,k)=>cx[k?'lineTo':'moveTo'](sx(q.x),sy(q.y)));
    cx.strokeStyle=bleu?'#7f9cff':'#fff';cx.globalAlpha=al;cx.lineWidth=w;cx.stroke()}cx.globalAlpha=1};
  const r=Math.max(0,n-10);lot(1,r,.32,1);lot(r+1,n,.95,2);
  if(n<N&&u>n){cx.beginPath();for(let k=0;k<t.k;k++){const q=E[n+1].p[k];cx[k?'lineTo':'moveTo'](sx(q.x),sy(q.y))}cx.lineTo(sx(t.x),sy(t.y));cx.strokeStyle=E[n+1].bleu?'#7f9cff':'#fff';cx.lineWidth=2;cx.stroke()}
  /* Noms : le plus récent d'abord, jamais deux l'un sur l'autre */
  cx.font='15px "League Gothic"';cx.textBaseline='middle';const pris=[],vus=new Set();
  const ecrire=(p,c)=>{if(vus.has(p.n))return;vus.add(p.n);const a=sx(p.x),b=sy(p.y);if(a<4||a>larg-4||b<10||b>haut-10)return;const w=cx.measureText(p.n).width;
    for(const x of[a+9,a-9-w]){if(x<4||x+w>larg-4)continue;if(pris.some(q=>x<q[2]+4&&x+w>q[0]-4&&b-8<q[3]&&b+8>q[1]))continue;pris.push([x,b-8,x+w,b+8]);cx.lineWidth=4;cx.strokeStyle='#0c0d10';cx.strokeText(p.n,x,b);cx.fillStyle=c;cx.fillText(p.n,x,b);break}
    cx.fillStyle=c;cx.beginPath();cx.arc(a,b,2,0,7);cx.fill()};
  pris.push([sx(t.x)-7,sy(t.y)-7,sx(t.x)+7,sy(t.y)+7]);
  ecrire(E[Math.round(u)],'#fff');for(let i=n;i>=Math.max(0,n-24);i--)ecrire(E[i],'#c3c9ce');
  cx.fillStyle='#ff3b3b';cx.beginPath();cx.arc(sx(t.x),sy(t.y),5,0,7);cx.fill();cx.lineWidth=2;cx.strokeStyle='#0c0d10';cx.stroke();
  const e=E[Math.round(u)];if(nom.textContent!==e.n)nom.textContent=e.n;
}
let af=0;
function image(h){
  const dt=Math.max(0,Math.min(50,h-av));av=h;
  const doux=v=>calme.matches?1:1-Math.exp(-dt/v);
  u=Math.abs(but-u)<.004?but:u+(but-u)*doux(90);
  const c=cadre(),g=doux(320);
  if(!cam)cam=c;else{cam.x+=(c.x-cam.x)*g;cam.y+=(c.y-cam.y)*g;cam.k*=Math.pow(c.k/cam.k,g)}
  peindre();
  const pose=u===but&&Math.abs(c.k/cam.k-1)<.004&&Math.hypot(c.x-cam.x,c.y-cam.y)*cam.k<.4;
  af=pose||!visible()?0:requestAnimationFrame(image);
}
const visible=()=>boite.classList.contains('on')&&large.matches;
const relancer=()=>{if(!af&&visible()){av=performance.now();af=requestAnimationFrame(image)}};
/* Le trajet d'un jour avance avec la lecture de ce jour, et recule si on remonte */
function suivreLecture(){
  const {jour,part}=lecture(),a=jour?finDuJour(jour-1):0,b=finDuJour(jour);
  but=a+(b-a)*Math.min(1,part/.8);
  if(Math.abs(but-u)>30){u=but;cam=null}
  relancer();
}
/* Rien à côté de la lettre de 1916 ni après la fin */
const tranquilles=[...document.querySelectorAll('.adieu,.fin,.lettres,.note')];
function placer(){
  const b=boite.offsetTop+boite.offsetHeight+30,on=document.getElementById('carnet').getBoundingClientRect().top<boite.offsetTop&&!tranquilles.some(e=>{const r=e.getBoundingClientRect();return r.top<b&&r.bottom>0});
  if(on!==boite.classList.contains('on')){boite.classList.toggle('on',on);if(on)taille()}
  suivreLecture();
}
addEventListener('scroll',placer,{passive:true});addEventListener('resize',()=>{placer();taille();relancer()});
taille();placer();u=but;
})();
