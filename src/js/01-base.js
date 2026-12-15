(function(){
if(!window.THREE || !THREE.OrbitControls){document.getElementById('err').style.display='grid';return;}

/* ---------- Dimensions (m) ---------- */
const W=3.73, D=4.04, H=2.94, T=0.12;
// Mur de façade (gauche) : maçonnerie ancienne épaisse, portes-fenêtres posées au fond d'un ébrasement
const TL=0.60, FX=-0.375, OH=2.40, LH=1.95;   // face intérieure du dormant à 34 cm du nu intérieur du mur   // épaisseur, position du dormant, hauteur de baie, hauteur des vantaux
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const KEY='studio3d-layout-v4';
/* ---------- Préférences (fenêtre Paramètres) ---------- */
const PREFS_KEY='studio3d-prefs';
const PREFS_DEF={unit:'m',cotes:'axe',text:1,theme:'auto',lang:'fr',snap:true,snapCm:5,grid:true,gridCm:0,wallT:10,wallH:0,doorW:90,doorH:204,winW:120,winH:120,winSill:90,detect:'normale',scale:'auto',auto:0,keep:0,nameDate:false,quality:'haute',walk:1,mouse:1};
const PREFS=Object.assign({},PREFS_DEF,(()=>{try{return JSON.parse(localStorage.getItem(PREFS_KEY))||{};}catch(e){return{};}})());
const PREFS_HOOKS=[];   // fonctions rappelées quand un réglage change
function prefsSet(o){Object.assign(PREFS,o);try{localStorage.setItem(PREFS_KEY,JSON.stringify(PREFS));}catch(e){}PREFS_HOOKS.forEach(f=>{try{f();}catch(e){}});}
window.studioPrefs={get:()=>PREFS,set:prefsSet,reset:()=>prefsSet(PREFS_DEF)};

/* ---------- Renderer / scène ---------- */
const host=document.getElementById('scene');
let renderer;
try{ renderer=new THREE.WebGLRenderer({antialias:true}); }
catch(e){ document.getElementById('err').style.display='grid'; return; }
renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.outputEncoding=THREE.sRGBEncoding;
renderer.toneMapping=THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure=1.05;
host.appendChild(renderer.domElement);
const canvas=renderer.domElement;

const scene=new THREE.Scene();
let ambiance='jour';
let dayLevel=100;   // intensité de la lumière du jour, en % (5 à 160)
function syncBg(){
  const c=getComputedStyle(document.documentElement).getPropertyValue('--bg').trim()||'#dfe4e6';
  // le soir et la nuit, le fond s'assombrit pour que les lampes se voient
  scene.background=new THREE.Color(ambiance==='nuit'?'#12171a':ambiance==='soir'?'#3a3f4a':c);
}
syncBg();
const mq=window.matchMedia('(prefers-color-scheme: dark)');
if(mq.addEventListener)mq.addEventListener('change',syncBg);

const camera=new THREE.PerspectiveCamera(42,1,0.05,100);

/* ---------- Déplacement des meubles (enregistré avant OrbitControls pour passer en premier) ---------- */
const ray=new THREE.Raycaster(),ndc=new THREE.Vector2(),hitP=new THREE.Vector3();
let drag=null,down=null,selected=null,frozen=false;
// Variateurs d'intensité (5 à 100 %) de chaque luminaire, et état des luminaires de la cuisine
const dim={spots:100,bed:100,fan:100,kCeil:100,kUnder:100,bath:100};
const dimF=k=>dim[k]/100;
let kCeilOn=false,kUnderOn=false,bathOn=false;
const removed=new Set();   // identifiants des éléments supprimés (décor, plante, chaises)
const hiddenIds=new Set();   // éléments masqués un par un (liste des objets)
const lockedIds=new Set();   // éléments verrouillés : ni déplacés, ni pivotés, ni supprimés
const isLocked=it=>!!it&&lockedIds.has(it.id);
function setRay(e){
  const r=canvas.getBoundingClientRect();
  ndc.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);
  ray.setFromCamera(ndc,camera);
}
// porte sous le pointeur (la plus proche, pas cachée par un mur ou un meuble)
const shown=o=>{for(;o;o=o.parent)if(!o.visible)return false;return true;};
function pickOpenable(){
  const targets=[];
  openables.forEach(o=>o.objs().forEach(ob=>{if(shown(ob))targets.push(ob);}));
  items.forEach(i=>{if(shown(i.obj))targets.push(i.obj);});targets.push(arm);
  walls.forEach(w=>{if(w.op>0.98&&shown(w.g))targets.push(w.g);});
  const hits=ray.intersectObjects(targets,true).filter(h=>shown(h.object));
  if(!hits.length)return null;
  for(let o=hits[0].object;o;o=o.parent)if(o.userData.openable)return o.userData.openable;
  return null;
}
function toggleOpenable(o){if(o.custom){o.custom();return;}o.target=o.target>0.5?0:1;syncBedDoorBtns();save();}
function pickItem(force){
  if(frozen&&!force)return null;   // éléments figés : un clic ne sélectionne plus rien, la vue tourne librement
  if(house.on){   // plan personnalisé : seul le mobilier dessiné se sélectionne
    const hs=ray.intersectObjects(furnItems.filter(i=>i.obj.visible&&i.lv===house.cur).map(i=>i.obj),true).filter(h=>shown(h.object));
    if(!hs.length)return null;
    let o=hs[0].object;while(o&&!o.userData.item)o=o.parent;return o?o.userData.item:null;
  }
  const targets=items.filter(i=>i.obj.visible).map(i=>i.obj);targets.push(arm);
  if(gardenG.visible)decor.forEach(d=>{if(d.obj.visible)targets.push(d.obj);});
  targets.push(bathDoorG,showerItem.obj,kWin2G);
  walls.forEach(w=>{if(w.op>0.98&&w.g.visible)targets.push(w.g);});
  const hits=ray.intersectObjects(targets,true).filter(h=>shown(h.object));
  if(!hits.length)return null;
  let o=hits[0].object;
  while(o&&!o.userData.item)o=o.parent;
  return o?o.userData.item:null;
}
canvas.addEventListener('pointerdown',e=>{
  if(e.button!==0)return;
  if(walk.on){walk.look={x:e.clientX,y:e.clientY};walk.down={x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId);e.stopImmediatePropagation();e.preventDefault();return;}
  down={x:e.clientX,y:e.clientY,door:null,pick:null};
  setRay(e);
  down.door=pickOpenable();   // un clic sans glisser sur une porte l'ouvre ou la ferme
  const it=pickItem();
  down.pick=it;   // un clic (sans glisser) sélectionne l'élément au relâchement
  // seul l'élément déjà sélectionné se déplace : ailleurs, glisser fait toujours tourner la vue
  if(!it||it!==selected||it.fixed||isLocked(it))return;
  // plan horizontal à la hauteur du point saisi : un objet au-dessus des yeux (climatiseur) se déplace aussi
  const h=ray.intersectObject(it.obj,true)[0],plane=new THREE.Plane(new THREE.Vector3(0,1,0),-(h?h.point.y:0));
  if(!ray.ray.intersectPlane(plane,hitP)){plane.constant=0;ray.ray.intersectPlane(plane,hitP);}
  drag={it,plane,dx:it.obj.position.x-hitP.x,dz:it.obj.position.z-hitP.z};
  controls.enabled=false;
  canvas.setPointerCapture(e.pointerId);
  e.stopImmediatePropagation();e.preventDefault();
});
canvas.addEventListener('pointermove',e=>{
  if(walk.on&&walk.look){walk.yaw-=(e.clientX-walk.look.x)*0.005*PREFS.mouse;walk.pitch=Math.max(-1.2,Math.min(1.2,walk.pitch-(e.clientY-walk.look.y)*0.005*PREFS.mouse));walk.look={x:e.clientX,y:e.clientY};return;}
  if(!drag)return;
  setRay(e);
  if(!ray.ray.intersectPlane(drag.plane,hitP))return;
  drag.it.obj.position.x=hitP.x+drag.dx;
  drag.it.obj.position.z=hitP.z+drag.dz;
  clampItem(drag.it);
  if(drag.it.gen){furnSnap(drag.it);furnClamp(drag.it);}
});
let openingPick=null,openingPanelOpen=null;   // branchés par le plan personnalisé (05-maison.js)
function endDrag(e){
  if(walk.on){
    walk.look=null;
    // un clic (sans glisser) sur une porte l'ouvre ou la ferme, même en promenade
    if(e&&walk.down&&Math.hypot(e.clientX-walk.down.x,e.clientY-walk.down.y)<4){setRay(e);const d=pickOpenable();if(d)toggleOpenable(d);}
    walk.down=null;return;
  }
  const click=!!(down&&e&&Math.hypot(e.clientX-down.x,e.clientY-down.y)<4);
  if(click&&down.door)toggleOpenable(down.door);
  if(drag){drag=null;controls.enabled=true;save();down=null;return;}
  if(click&&down.pick){select(down.pick);if(window.opPanelClose)window.opPanelClose();}
  else if(click&&!down.door){
    const op=openingPick?openingPick():null;   // porte ou fenêtre d'un plan personnalisé
    select(null);
    if(op)openingPanelOpen(op);else if(window.opPanelClose)window.opPanelClose();
  }
  down=null;
}
canvas.addEventListener('pointerup',endDrag);
canvas.addEventListener('pointercancel',()=>{if(drag){drag=null;controls.enabled=true;save();}});

/* ---------- Promenade à hauteur d'yeux : une personne de 1,75 m par défaut (yeux 12 cm plus bas), taille réglable de 5 en 5 cm ----------
   Flèches ↑↓ pour avancer / reculer, ←→ pour tourner (Maj + ←→ : pas de côté), souris pour regarder autour.
   On marche dans le studio, la cuisine, la salle de bain et le jardin, en passant par les ouvertures. */
const walk={on:false,lv:0,gy:0,visSaved:false,yaw:0,pitch:0,look:null,down:null,keys:{},saved:null,h:1.75,eye:1.63};
// infobulle et nom accessible des boutons à icône
function tip(b,t){b.title=t;b.setAttribute('aria-label',t);}
const fmtH=()=>(walk.h.toFixed(2)).replace('.',',')+' m';
function setWalkHeight(cm){
  cm=Math.round(Math.min(220,Math.max(100,cm||175))/5)*5;
  walk.h=cm/100;walk.eye=walk.h-0.12;
  document.getElementById('walkH').value=cm;document.getElementById('walkHTxt').textContent=fmtH();
  if(!walk.on)tip(document.getElementById('walkBtn'),'Se promener à hauteur d\u2019yeux ('+fmtH()+')');
}
function validateWalkH(){
  const i=document.getElementById('walkH'),ok=document.getElementById('walkHOk');
  setWalkHeight(parseFloat(i.value));save();
  ok.classList.add('done');tip(ok,'Taille validée : '+fmtH());clearTimeout(validateWalkH.t);
  validateWalkH.t=setTimeout(()=>{ok.classList.remove('done');tip(ok,'Valider la taille');},1500);
}
document.getElementById('walkH').addEventListener('change',validateWalkH);
// recul en promenade : élargit le champ de vision, de 65° (0 %) à 115° (100 %)
walk.recul=0;
const walkFovDeg=()=>65+walk.recul*0.5;
function setWalkRecul(v){
  walk.recul=Math.max(0,Math.min(100,Math.round(+v||0)));
  document.getElementById('walkFov').value=walk.recul;document.getElementById('walkFovTxt').textContent=walk.recul+' %';
  if(walk.on){camera.fov=walkFovDeg();camera.updateProjectionMatrix();}
}
document.getElementById('walkFov').addEventListener('input',e=>setWalkRecul(e.target.value));
document.getElementById('walkFov').addEventListener('change',e=>{save();e.target.blur();});
document.getElementById('walkH').addEventListener('keydown',e=>{if(e.key==='Enter'){validateWalkH();e.target.blur();}});
document.getElementById('walkHOk').addEventListener('click',e=>{validateWalkH();e.currentTarget.blur();});
setWalkHeight(175);
function walkZones(){
  const r=0.2;   // demi-largeur d'une personne
  return[
    [r,W-r,r,D-r],                                   // studio
    [KX1+r,KX0-r,KZ0+r,KZ1-r],                       // cuisine
    [-TL-r-0.05,r+0.05,2.64+0.12,3.64-0.12],         // porte-fenêtre studio ↔ cuisine (recouvre la cuisine et le studio)
    [SBX0+r,SBX1-r,SBZ0+r,SBZ1-r],                   // salle de bain
    [BDX0+0.06,BDX1-0.06,KZ1-r-0.05,SBZ0+r+0.05],    // porte de la salle de bain
    [-4.0,-TL-r,-0.9,KZ0-0.22-r],                    // jardin
    [-TL-r-0.05,r+0.05,0.48+0.12,1.48-0.12],         // porte-fenêtre studio ↔ jardin
  ];
}
const canWalk=(x,z)=>house.on?(houseCanWalk(x,z,walk.lv)&&houseGround(x,z,walk.lv,walk.gy)!==null):walkZones().some(([x0,x1,z0,z1])=>x>=x0&&x<=x1&&z>=z0&&z<=z1);
const controls=new THREE.OrbitControls(camera,canvas);
controls.enableDamping=true;
controls.maxPolarAngle=Math.PI/2-0.04;
controls.minDistance=1.2;
controls.maxDistance=16;
// thème, qualité 3D, sensibilité de la souris
function prefsApply3D(){
  const de=document.documentElement;
  if(PREFS.theme==='dark'||PREFS.theme==='light')de.setAttribute('data-theme',PREFS.theme);else de.removeAttribute('data-theme');
  try{syncBg();}catch(e){}
  const q=PREFS.quality,dpr=window.devicePixelRatio||1,sh=q!=='basse',ty=q==='haute'?THREE.PCFSoftShadowMap:THREE.PCFShadowMap;
  renderer.setPixelRatio(Math.min(dpr,q==='haute'?2:q==='moyenne'?1.5:1));
  if(renderer.shadowMap.enabled!==sh||renderer.shadowMap.type!==ty){
    renderer.shadowMap.enabled=sh;renderer.shadowMap.type=ty;
    scene.traverse(o=>{if(o.material)[].concat(o.material).forEach(m=>{m.needsUpdate=true;});});
  }
  controls.rotateSpeed=PREFS.mouse;
}
PREFS_HOOKS.push(prefsApply3D);prefsApply3D();
function resetView(){
  camera.position.set(W+2.4,5.0,D+4.4);
  controls.target.set(W/2,0.8,D/2);
  controls.update();
}
resetView();
function setWalk(on){
  if(on===walk.on)return;
  walk.on=on;walk.keys={};walk.look=null;
  const b=document.getElementById('walkBtn');
  b.setAttribute('aria-pressed',String(on));tip(b,on?'Quitter la promenade':'Se promener à hauteur d\u2019yeux ('+fmtH()+')');
  document.getElementById('walkHelp').hidden=!on;
  if(on){
    walk.saved={cam:camera.position.clone(),tgt:controls.target.clone(),fov:camera.fov};
    select(null);controls.enabled=false;
    if(house.on){walk.lv=house.cur;walk.gy=elevOf(walk.lv);walk.visSaved=house.vis;if(!house.vis){house.vis=true;houseApply(false);furnVis();}}   // on peut monter : tous les niveaux sont affichés
    // départ : au point que l'on regardait (s'il est accessible), sinon près de l'entrée du studio ;
    // on garde la direction du regard
    const dir=new THREE.Vector3().subVectors(controls.target,camera.position);
    let x=controls.target.x,z=controls.target.z;
    if(!canWalk(x,z)){const q=house.on&&houseSpawn();x=q?q.x:W-0.9;z=q?q.z:D-0.6;}
    camera.position.set(x,walk.gy+walk.eye,z);walk.yaw=Math.atan2(-dir.x,-dir.z);walk.pitch=0;
    camera.fov=walkFovDeg();camera.updateProjectionMatrix();
  }else{
    camera.position.copy(walk.saved.cam);controls.target.copy(walk.saved.tgt);camera.fov=walk.saved.fov;camera.updateProjectionMatrix();
    controls.enabled=true;controls.update();
    if(house.on&&house.vis!==walk.visSaved){house.vis=walk.visSaved;houseApply(false);furnVis();if(window.lvRefresh)window.lvRefresh();}
  }
}
document.getElementById('walkBtn').addEventListener('click',e=>{setWalk(!walk.on);e.currentTarget.blur();});
window.addEventListener('keydown',e=>{
  if(!walk.on||/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName))return;
  if(e.key==='Escape'){setWalk(false);return;}
  if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key)){walk.keys[e.key]=true;walk.keys.shift=e.shiftKey;e.preventDefault();}
});
window.addEventListener('keyup',e=>{delete walk.keys[e.key];walk.keys.shift=e.shiftKey;});
window.addEventListener('blur',()=>{walk.keys={};});
// Si le pas est bloqué, cherche un passage (porte) juste à côté, perpendiculairement à la marche, dans les 40 cm :
// on glisse vers lui, ce qui évite d'avoir à viser la porte au centimètre près.
function alignDoor(p,mx,mz,step){
  const n=Math.hypot(mx,mz),px=-mz/n,pz=mx/n,ahead=0.35/n;
  for(let d=0.04;d<=0.40;d+=0.04)for(const sd of[1,-1]){
    const ox=px*d*sd,oz=pz*d*sd;
    if(canWalk(p.x+ox,p.z+oz)&&canWalk(p.x+ox+mx*ahead,p.z+oz+mz*ahead)){
      const k=Math.min(step,d)/d;p.x+=ox*k;p.z+=oz*k;return true;
    }
  }
  return false;
}
function stepWalk(dt){
  const k=walk.keys,speed=1.3*PREFS.walk,turn=1.6;
  let fwd=(k.ArrowUp?1:0)-(k.ArrowDown?1:0),side=0;
  if(k.shift)side=(k.ArrowRight?1:0)-(k.ArrowLeft?1:0);
  else walk.yaw+=((k.ArrowLeft?1:0)-(k.ArrowRight?1:0))*turn*dt;
  // direction du regard : yaw = 0 → vers −z
  const dx=-Math.sin(walk.yaw),dz=-Math.cos(walk.yaw);
  const mx=(dx*fwd-dz*side)*speed*dt,mz=(dz*fwd+dx*side)*speed*dt;
  const p=camera.position;
  if(mx||mz){
    if(canWalk(p.x+mx,p.z+mz)){p.x+=mx;p.z+=mz;}
    else if(fwd&&!side&&alignDoor(p,mx,mz,speed*dt)){}   // devant une porte un peu de biais : on se recale vers le passage
    else if(canWalk(p.x+mx,p.z))p.x+=mx;       // glisse le long des murs
    else if(canWalk(p.x,p.z+mz))p.z+=mz;
  }
  if(house.on){   // altitude : sol du niveau ou marche d'un escalier ; changement de niveau en haut / en bas de l'escalier
    const g=houseGround(p.x,p.z,walk.lv,walk.gy);if(g!==null)walk.gy=g;
    if(walk.lv+1<house.levels.length&&walk.gy>=elevOf(walk.lv+1)-0.3&&houseCanWalk(p.x,p.z,walk.lv+1))walk.lv++;
    else if(walk.lv>0&&walk.gy<elevOf(walk.lv)-0.3)walk.lv--;
    p.y+=(walk.gy+walk.eye-p.y)*Math.min(1,dt*12);
  }else p.y=walk.eye;
  const cp=Math.cos(walk.pitch);
  camera.lookAt(p.x+dx*cp,p.y+Math.sin(walk.pitch),p.z+dz*cp);
}

/* ---------- Lumières ---------- */
const hemi=new THREE.HemisphereLight(0xffffff,0xbdb6aa,0.6);scene.add(hemi);
const sun=new THREE.DirectionalLight(0xfff1dc,1.15);
sun.position.set(-5,4.2,1.2);
sun.target.position.set(W/2,0,D/2);
sun.castShadow=true;
sun.shadow.mapSize.set(2048,2048);
Object.assign(sun.shadow.camera,{left:-6,right:6,top:6,bottom:-6,near:0.5,far:25});
sun.shadow.bias=-0.0004;
scene.add(sun,sun.target);
const fill=new THREE.DirectionalLight(0xe8f0ff,0.35);
fill.position.set(4,6,6);
scene.add(fill);

/* ---------- Aléatoire reproductible ---------- */
function rng(seed){return function(){seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}

/* ---------- Texture granito clair ---------- */
function hexRgb(h){const n=parseInt(h.slice(1),16);return[(n>>16)&255,(n>>8)&255,n&255];}
function shade(h,f){const c=hexRgb(h).map(v=>Math.round(f<0?v*(1+f):v+(255-v)*f));return'#'+c.map(v=>Math.max(0,Math.min(255,v)).toString(16).padStart(2,'0')).join('');}
const GRANITO_BEIGE=['#c9a773','#bf9a63','#d4b584','#b58c58','#a67c4c','#dcc398','#e2cfa8','#cfae7c','#9c7447','#efe3c8','#f3ead6','#8d6a42'];
function granito(base='#e9dcc0',palette){
  const S=1024,c=document.createElement('canvas');c.width=c.height=S;
  const g=c.getContext('2d'),r=rng(7);
  g.fillStyle=base;g.fillRect(0,0,S,S);   // liant
  function wrapDraw(x,y,rad,fn){
    for(const dx of [-S,0,S])for(const dy of [-S,0,S]){
      if(x+dx>-rad-2&&x+dx<S+rad+2&&y+dy>-rad-2&&y+dy<S+rad+2)fn(x+dx,y+dy);
    }
  }
  for(let i=0;i<220;i++){
    const x=r()*S,y=r()*S,rad=30+r()*90,v=r()<.5?0:255;
    wrapDraw(x,y,rad,(px,py)=>{g.fillStyle=`rgba(${v},${v},${v},0.035)`;g.beginPath();g.arc(px,py,rad,0,6.3);g.fill();});
  }
  // éclats : palette fournie, sinon nuances tirées de la couleur de fond
  const cols=palette||[-0.10,-0.16,-0.22,-0.28,-0.34,-0.42,-0.52,-0.62,0.25,0.45,0.6,-0.06].map(f=>shade(base,f));
  for(let i=0;i<16000;i++){
    const x=r()*S,y=r()*S,rad=1.2+Math.pow(r(),2.2)*8;
    const col=cols[Math.floor(r()*cols.length)],n=4+Math.floor(r()*4),rot=r()*6.3;
    const pts=[];for(let k=0;k<n;k++){const a=rot+k/n*6.283,rr=rad*(0.55+r()*0.6);pts.push([Math.cos(a)*rr,Math.sin(a)*rr]);}
    wrapDraw(x,y,rad*1.2,(px,py)=>{
      g.fillStyle=col;g.beginPath();g.moveTo(px+pts[0][0],py+pts[0][1]);
      for(let k=1;k<n;k++)g.lineTo(px+pts[k][0],py+pts[k][1]);g.closePath();g.fill();
    });
  }
  const tex=new THREE.CanvasTexture(c);
  tex.wrapS=tex.wrapT=THREE.RepeatWrapping;
  tex.repeat.set(W/1.3,D/1.3);
  tex.anisotropy=renderer.capabilities.getMaxAnisotropy();
  tex.encoding=THREE.sRGBEncoding;
  return tex;
}
// Parquet à lames (14 cm), posé dans la longueur de la pièce
function parquet(base){
  const S=1024,N=8,pw=S/N,c=document.createElement('canvas');c.width=c.height=S;
  const g=c.getContext('2d'),r=rng(5);
  for(let i=0;i<N;i++){
    let y=-r()*S*0.8;
    while(y<S){
      const len=S*(0.35+r()*0.55),tone=shade(base,(r()-0.5)*0.22);
      for(const oy of [0,-S,S]){
        const y0=y+oy;if(y0>S||y0+len<0)continue;
        g.fillStyle=tone;g.fillRect(i*pw,y0,pw,len);
        const rr=rng(Math.floor(y*7+i*131));
        for(let k=0;k<14;k++){
          const x0=i*pw+rr()*pw,amp=1+rr()*3,fr=0.01+rr()*0.03,ph=rr()*6;
          g.strokeStyle=rr()<0.7?`rgba(60,35,15,${0.06+rr()*0.14})`:`rgba(255,240,215,${0.05+rr()*0.1})`;
          g.lineWidth=0.6+rr()*1.8;g.beginPath();
          for(let yy=0;yy<=len;yy+=8){const x=Math.min(i*pw+pw-1,Math.max(i*pw+1,x0+Math.sin(yy*fr+ph)*amp));yy?g.lineTo(x,y0+yy):g.moveTo(x,y0);}
          g.stroke();
        }
        g.fillStyle='rgba(40,25,12,0.45)';g.fillRect(i*pw,y0,pw,2);   // joint de bout
      }
      y+=len;
    }
    g.fillStyle='rgba(40,25,12,0.5)';g.fillRect(i*pw,0,2,S);         // joint entre lames
  }
  const tex=new THREE.CanvasTexture(c);
  tex.wrapS=tex.wrapT=THREE.RepeatWrapping;
  tex.repeat.set(W/1.12,D/1.12);
  tex.anisotropy=renderer.capabilities.getMaxAnisotropy();
  tex.encoding=THREE.sRGBEncoding;
  return tex;
}

/* ---------- Verre martelé (relief en cuvettes) ---------- */
function hammered(){
  const S=256,c=document.createElement('canvas');c.width=c.height=S;
  const g=c.getContext('2d'),r=rng(3);
  g.fillStyle='#808080';g.fillRect(0,0,S,S);
  for(let i=0;i<260;i++){
    const x=r()*S,y=r()*S,rad=8+r()*14;
    for(const dx of [-S,0,S])for(const dy of [-S,0,S]){
      const gr=g.createRadialGradient(x+dx,y+dy,0,x+dx,y+dy,rad);
      gr.addColorStop(0,'rgba(40,40,40,0.55)');gr.addColorStop(0.7,'rgba(128,128,128,0.15)');gr.addColorStop(1,'rgba(200,200,200,0)');
      g.fillStyle=gr;g.beginPath();g.arc(x+dx,y+dy,rad,0,6.3);g.fill();
    }
  }
  const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(2,2);
  return t;
}
