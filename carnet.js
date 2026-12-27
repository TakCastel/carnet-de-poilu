const J=864e5,DEB=Date.UTC(1914,6,31),V=NAV.split(',').map(s=>[parseInt(s),s.endsWith('p')]);
const LG=document.documentElement.lang;
const iso=i=>new Date(DEB+i*J).toISOString().slice(0,10);
const dire=i=>new Date(DEB+i*J).toLocaleDateString(LG==='en'?'en-GB':LG,{timeZone:'UTC',weekday:'long',day:'numeric',month:'long',year:'numeric'}).replace(/ 1 /,LG==='fr'?' 1er ':' 1 ');
const el=i=>document.getElementById('j'+iso(i));
const cible=i=>{for(let k=i;k>=0;k--){const e=el(k);if(e)return e}};
/* Le jour visé passe en rouge */
const viser=e=>{document.querySelector('.vise')?.classList.remove('vise');e?.classList.add('vise')};
const aller=(i,adresse=true)=>{const e=cible(i);if(!e)return;viser(e);e.scrollIntoView({block:'start'});if(adresse)history.replaceState(null,'','#'+e.id)};
const depuisAdresse=()=>viser(/^#j\d/.test(location.hash)?document.getElementById(location.hash.slice(1)):null);
depuisAdresse();addEventListener('hashchange',depuisAdresse);

/* Couverture : survoler un jour le fait lire, cliquer y mène */
const lu=document.querySelector('.lu');
function montrer(i){
  const e=el(i);let t=e&&e.matches('article,.adieu')?[...e.querySelectorAll('p')].map(p=>p.textContent).join(' '):'';
  if(t.length>260)t=t.slice(0,260).replace(/[\s.,;:!?…]*\s\S*$/,'')+'…';
  lu.replaceChildren(Object.assign(document.createElement('strong'),{textContent:dire(i)}),V[i][0]?t:RIEN);
}
document.querySelectorAll('.an').forEach(an=>{
  const svg=an.querySelector('svg'),y=+an.dataset.an,ns='http://www.w3.org/2000/svg';
  const jour=ev=>{const r=svg.getBoundingClientRect(),n=Math.floor((ev.clientX-r.left)/r.width*366);
    const i=Math.round((Date.UTC(y,0,1)-DEB)/J)+n;return ev.clientX>=r.left&&i>=0&&i<V.length?[i,n]:null};
  const trait=document.createElementNS(ns,'path');trait.setAttribute('class','vu');
  an.addEventListener('pointermove',ev=>{const j=jour(ev);if(!j)return;
    document.querySelectorAll('.vu').forEach(v=>v!==trait&&v.remove());
    trait.setAttribute('d',`M${j[1]*4+1.5} 0V100`);svg.append(trait);montrer(j[0])});
  an.addEventListener('click',ev=>{const j=jour(ev);if(j&&ev.pointerType!=='touch')aller(j[0])});
});
montrer(Math.round((Date.UTC(1914,8,8)-DEB)/J));

/* Règle */
const haut=document.querySelector('.haut'),regle=document.querySelector('.regle'),parcours=document.querySelector('.parcours'),cv=regle.querySelector('canvas'),out=regle.querySelector('output'),cx=cv.getContext('2d');
const large=matchMedia('(min-width:901px)');
/* Ligne de lecture : juste sous la date affichée en haut de l'écran */
const LIGNE=()=>large.matches?90:140;
let ici=0,rep=[];
function reperes(){rep=[...document.querySelectorAll('[id^=j19]')].map(e=>[e.getBoundingClientRect().top+scrollY,Math.round((Date.parse(e.id.slice(1))-DEB)/J)])}
function dessiner(){
  const d=devicePixelRatio||1,w=cv.clientWidth,h=cv.clientHeight;cv.width=w*d;cv.height=h*d;cx.scale(d,d);
  const v=large.matches,L=v?h:w,E=v?w-14:h-8,pas=L/V.length;
  V.forEach(([n,p],i)=>{if(!n)return;cx.fillStyle=p?'#1d3fa6':'#0c0d10';const q=Math.max(1.5,n/100*E);
    v?cx.fillRect(0,i*pas,q,Math.max(pas,.6)):cx.fillRect(i*pas,h-q,Math.max(pas,.4),q)});
  cx.fillStyle='#d8232a';v?cx.fillRect(0,ici*pas-1,w,3):cx.fillRect(ici*pas-1,0,3,h);
}
function suivre(){
  /* La frise s'efface devant la grande carte, qui a la sienne */
  regle.classList.toggle('on',scrollY>innerHeight*.6&&parcours.getBoundingClientRect().top>innerHeight*.5);
  haut.classList.toggle('on',scrollY>innerHeight*.6);
  const y=scrollY+LIGNE();let a=0,b=rep.length-1;
  while(a<b){const m=(a+b+1)>>1;rep[m][0]<=y?a=m:b=m-1}
  const i=rep[a]?rep[a][1]:0;if(i!==ici){ici=i;dessiner()}
}
const pos=ev=>{const r=cv.getBoundingClientRect(),f=large.matches?(ev.clientY-r.top)/r.height:(ev.clientX-r.left)/r.width;return Math.max(0,Math.min(V.length-1,Math.floor(f*V.length)))};
let tient=false;
cv.addEventListener('pointerdown',ev=>{tient=true;cv.setPointerCapture(ev.pointerId);aller(pos(ev),false)});
cv.addEventListener('pointermove',ev=>{const i=pos(ev);out.textContent=dire(i);
  if(large.matches){out.style.left='';out.style.top=Math.max(20,Math.min(innerHeight-20,ev.clientY))+'px'}
  else{out.style.top='';out.style.left=Math.max(90,Math.min(innerWidth-90,ev.clientX))+'px'}
  if(tient)aller(i,false)});
cv.addEventListener('pointerup',ev=>aller(pos(ev)));
addEventListener('pointerup',()=>{tient=false;if(!large.matches)out.textContent=''});
cv.addEventListener('pointerleave',()=>{if(!tient)out.textContent=''});
const sel=regle.querySelector('select');
document.querySelectorAll('.mois>h2[id]').forEach(h=>sel.add(new Option(h.textContent,h.id)));
sel.addEventListener('change',()=>{document.getElementById(sel.value).parentElement.scrollIntoView()});
let f;addEventListener('scroll',()=>{cancelAnimationFrame(f);f=requestAnimationFrame(suivre)},{passive:true});
const tout=()=>{reperes();dessiner();suivre()};
addEventListener('resize',tout);addEventListener('load',tout);document.fonts.ready.then(tout);
new ResizeObserver(reperes).observe(document.querySelector('main'));

/* Changer de langue garde le jour déjà ouvert dans l'adresse */
document.querySelectorAll('.langues a').forEach(a=>a.addEventListener('click',()=>{if(location.hash)a.hash=location.hash}));

/* « Lire le carnet » descend jusqu'au papier */
document.querySelector('.lire').addEventListener('click',ev=>{ev.preventDefault();
  document.getElementById('carnet').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'})});

/* Cliquer une date copie le lien vers ce jour */
document.getElementById('carnet').addEventListener('click',ev=>{
  const a=ev.target.closest('h3>a');if(!a||ev.metaKey||ev.ctrlKey||ev.shiftKey)return;
  ev.preventDefault();history.replaceState(null,'',a.hash);viser(a.closest('article'));
  navigator.clipboard?.writeText(location.href).then(()=>{a.dataset.ok=COPIE;setTimeout(()=>delete a.dataset.ok,1600)},()=>{});
});

/* Retour en haut : la page est trop longue pour un défilement animé */
haut.addEventListener('click',()=>{history.replaceState(null,'',location.pathname);viser(null);scrollTo(0,0);document.querySelector('.lire').focus({preventScroll:true})});

/* La carte se charge sur grand écran, ou quand on approche de la grande carte de fin */
const lecture=()=>{const y=scrollY+LIGNE();let a=0,b=rep.length-1;while(a<b){const m=(a+b+1)>>1;rep[m][0]<=y?a=m:b=m-1}
  const h=rep[a],s=rep[a+1];return h?{jour:h[1],part:Math.max(0,s?(y-h[0])/(s[0]-h[0]):1)}:{jour:0,part:0}};
const placeCarte=matchMedia('(min-width:1180px)');
let chargee=false;
const charger=force=>{if(chargee||(force!==true&&!placeCarte.matches))return;chargee=true;
  document.body.append(Object.assign(document.createElement('script'),{src:document.querySelector('.carte').dataset.js}))};
placeCarte.addEventListener('change',charger);charger();
new IntersectionObserver((v,o)=>{if(v[0].isIntersecting){o.disconnect();charger(true)}},{rootMargin:'1500px'}).observe(document.querySelector('.parcours'));
