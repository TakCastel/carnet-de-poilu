/* La carte qui suit la lecture. Chargée seulement sur grand écran. */
(async()=>{
const boite=document.querySelector('.carte'),cv=boite.querySelector('canvas'),cx=cv.getContext('2d'),nom=boite.querySelector('strong'),quand=boite.querySelector('time'),bouton=boite.querySelector('button');
const D=await(await fetch(boite.dataset.src)).json();
const calme=matchMedia('(prefers-reduced-motion: reduce)'),large=matchMedia('(min-width:1180px)');
await document.fonts.load('16px "League Gothic"');
/* Projection de Mercator, en « kilomètres » vers 49° nord */
const X=l=>l*73,Y=l=>-Math.log(Math.tan(Math.PI/4+l*Math.PI/360))*4183;
const trace=L=>{const p=new Path2D();L.forEach(P=>{for(let i=0;i<P.length;i+=2)p[i?'lineTo':'moveTo'](X(P[i]/1000),Y(P[i+1]/1000))});return p};
const ferme=L=>{const p=trace([]);L.forEach(P=>{const q=trace([P]);q.closePath();p.addPath(q)});return p};
const terre=ferme(D.fond.terre),eau=trace(D.fond.eau),lac=ferme(D.fond.lac);
const vil=[];for(let i=0;i<D.fond.villages.length;i+=2)vil.push([X(D.fond.villages[i]/1000),Y(D.fond.villages[i+1]/1000)]);
const lieux=D.lieux.map(([n,a,b])=>({n,x:X(a),y:Y(b)}));
const E=D.etapes.map(([j,i])=>({j,...lieux[i],bleu:V[j]&&V[j][1]})),N=E.length-1;
const finDuJour=j=>{let a=0,b=N;while(a<b){const m=(a+b+1)>>1;E[m].j<=j?a=m:b=m-1}return a};

let u=0,but=0,depart=0,cam=null,joue=false,av=0,larg=0,haut=0;
function taille(){const d=devicePixelRatio||1;larg=cv.clientWidth;haut=cv.clientHeight;cv.width=larg*d;cv.height=haut*d}
const tete=()=>{const i=Math.min(N,Math.floor(u)),f=u-i,a=E[i],b=E[Math.min(N,i+1)];return{x:a.x+(b.x-a.x)*f,y:a.y+(b.y-a.y)*f}};
/* Ce que la caméra doit montrer : tout le voyage en route, le coin où il vit une fois arrivé */
function cadre(){
  const t=tete();let P=[t];
  if(joue){for(let i=Math.max(0,Math.floor(u)-5);i<=Math.min(N,u+9);i++)P.push(E[i])}
  else if(Math.abs(but-u)>.02){for(let i=Math.floor(Math.min(depart,but));i<=Math.max(depart,but);i++)P.push(E[i])}
  else{const c=E[but];for(let i=Math.max(0,but-14);i<=Math.min(N,but+6);i++)if(Math.hypot(E[i].x-c.x,E[i].y-c.y)<45)P.push(E[i])}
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
  if(k>2){cx.fillStyle='#4d555e';cx.globalAlpha=Math.min(1,(k-2)/3);for(const[x,y]of vil){const a=sx(x),b=sy(y);if(a>0&&a<larg&&b>0&&b<haut)cx.fillRect(a-.8,b-.8,1.6,1.6)}cx.globalAlpha=1}
  /* Le chemin parcouru : l'ancien s'efface, le récent est net */
  const n=Math.floor(u),t=tete();
  const lot=(de,a,al,w)=>{for(const bleu of[false,true]){cx.beginPath();for(let i=Math.max(1,de);i<=a;i++)if(!!E[i].bleu===bleu){cx.moveTo(sx(E[i-1].x),sy(E[i-1].y));cx.lineTo(sx(E[i].x),sy(E[i].y))}
    cx.strokeStyle=bleu?'#7f9cff':'#fff';cx.globalAlpha=al;cx.lineWidth=w;cx.stroke()}cx.globalAlpha=1};
  const r=Math.max(0,n-10);lot(1,r,.32,1);lot(r+1,n,.95,2);
  if(n<N&&u>n){cx.beginPath();cx.moveTo(sx(E[n].x),sy(E[n].y));cx.lineTo(sx(t.x),sy(t.y));cx.strokeStyle=E[n+1].bleu?'#7f9cff':'#fff';cx.lineWidth=2;cx.stroke()}
  /* Noms : le plus récent d'abord, jamais deux l'un sur l'autre */
  cx.font='15px "League Gothic"';cx.textBaseline='middle';const pris=[],vus=new Set();
  const ecrire=(p,c)=>{if(vus.has(p.n))return;vus.add(p.n);const a=sx(p.x),b=sy(p.y);if(a<4||a>larg-4||b<10||b>haut-10)return;const w=cx.measureText(p.n).width;
    for(const x of[a+9,a-9-w]){if(x<4||x+w>larg-4)continue;if(pris.some(q=>x<q[2]+4&&x+w>q[0]-4&&b-8<q[3]&&b+8>q[1]))continue;pris.push([x,b-8,x+w,b+8]);cx.lineWidth=4;cx.strokeStyle='#0c0d10';cx.strokeText(p.n,x,b);cx.fillStyle=c;cx.fillText(p.n,x,b);break}
    cx.fillStyle=c;cx.beginPath();cx.arc(a,b,2,0,7);cx.fill()};
  pris.push([sx(t.x)-7,sy(t.y)-7,sx(t.x)+7,sy(t.y)+7]);
  ecrire(E[Math.round(u)],'#fff');for(let i=n;i>=Math.max(0,n-24);i--)ecrire(E[i],'#c3c9ce');
  cx.fillStyle='#ff3b3b';cx.beginPath();cx.arc(sx(t.x),sy(t.y),5,0,7);cx.fill();cx.lineWidth=2;cx.strokeStyle='#0c0d10';cx.stroke();
  const e=E[Math.round(u)];if(nom.textContent!==e.n)nom.textContent=e.n;
  const q=joue?dire(e.j):'';if(quand.textContent!==q)quand.textContent=q;
}
let af=0;
function image(h){
  const dt=Math.max(0,Math.min(50,h-av));av=h;
  if(joue){u=Math.min(N,u+dt*N/75000);if(u>=N){finir();return relancer()}}
  else if(calme.matches)u=but;
  else{const r=but-u;if(Math.abs(r)<.02)u=but;else{const v=Math.max(1.6,Math.abs(but-depart)/3.2)*dt/1000;u+=Math.sign(r)*Math.min(Math.abs(r),v)}}
  const c=cadre(),g=!cam||calme.matches&&!joue?1:1-Math.exp(-dt/(joue?900:420));
  if(!cam)cam=c;else{cam.x+=(c.x-cam.x)*g;cam.y+=(c.y-cam.y)*g;cam.k*=Math.pow(c.k/cam.k,g)}
  peindre();
  const pose=u===but&&!joue&&Math.abs(c.k/cam.k-1)<.004&&Math.hypot(c.x-cam.x,c.y-cam.y)*cam.k<.4;
  af=pose||!visible()?0:requestAnimationFrame(image);
}
const visible=()=>boite.classList.contains('on')&&large.matches;
const relancer=()=>{if(!af&&visible()){av=performance.now();af=requestAnimationFrame(image)}};
function viserJour(j){const b=finDuJour(j);if(b===but&&u===but)return;but=b;if(Math.abs(but-u)>40)u=Math.max(0,Math.min(N,but-Math.sign(but-u)*14));depart=u;relancer()}
function finir(){joue=false;af=0;bouton.textContent=bouton.dataset.jouer;but=-1;viserJour(jourLu())}
bouton.addEventListener('click',()=>{if(joue)return finir();joue=true;u=0;cam=null;bouton.textContent=bouton.dataset.arreter;relancer()});
addEventListener('jour',ev=>{if(joue)finir();else viserJour(ev.detail)});
/* Rien à côté de la lettre de 1916 ni après la fin */
const tranquilles=[...document.querySelectorAll('.adieu,.fin,.lettres,.note')];
function placer(){
  const b=boite.offsetTop+boite.offsetHeight+30,on=document.getElementById('carnet').getBoundingClientRect().top<boite.offsetTop&&!tranquilles.some(e=>{const r=e.getBoundingClientRect();return r.top<b&&r.bottom>0});
  if(on!==boite.classList.contains('on')){boite.classList.toggle('on',on);if(on){taille();relancer()}else if(joue)finir()}
}
addEventListener('scroll',placer,{passive:true});addEventListener('resize',()=>{placer();taille();relancer()});
bouton.textContent=bouton.dataset.jouer;but=u=depart=finDuJour(jourLu());taille();placer();relancer();
})();
