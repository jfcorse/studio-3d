/* ---------- Plans personnalisés : pièces dessinées (murs, portes, fenêtres, sols) ----------
   Un plan « vierge » ne contient rien de l'appartement d'origine : tout vient de ces données.
   - walls : murs {id,x1,z1,x2,z2,t (épaisseur),h (hauteur),rm (pièces qui l'utilisent)} ; l'axe du mur suit le tracé
   - ops   : ouvertures {id,w (mur),d (distance du centre depuis le début du mur),ow,oh,sill,k:'door'|'window'|'french'}
   - rooms : pièces {id,n,c (couleur du sol),pts:[[x,z],…]}
   Le studio d'origine reste intact : on le masque (legacyRoot) quand un plan personnalisé est actif. */
const SLAB=0.2;   // épaisseur du plancher entre deux niveaux (m)
const LV_COLS=['#2f6f73','#c0783a','#6a5fb0','#3f8f4f','#b04a6a','#8a7a2a'];   // une couleur par niveau : pastilles, fond du plan 2D, tranche des planchers
const lvCol=i=>LV_COLS[i%LV_COLS.length];
// image de plan importée (calque de décalque du plan 2D, propre à chaque niveau) : {src (data URL), cx,cz (centre, m), w (largeur, m), ar (hauteur/largeur), rot (°), op, top, on}
function cleanBg(b){
  if(!b||typeof b!=='object'||typeof b.src!=='string'||b.src.length>6e6||!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+\/=]+$/.test(b.src))return null;
  const cl=(v,a,c,d)=>isFinite(v)?Math.min(c,Math.max(a,+v)):d;
  return{src:b.src,cx:cl(b.cx,-500,500,0),cz:cl(b.cz,-500,500,0),w:cl(b.w,0.5,300,10),ar:cl(b.ar,0.05,20,1),rot:cl(b.rot,-360,360,0),op:cl(b.op,0.05,1,0.5),top:b.top!==false,on:b.on!==false,cal:b.cal?1:0};
}
const mkLevel=(n,ceil)=>({n,ceil:ceil||2.5,walls:[],ops:[],rooms:[],furn:[],tx:[]});
// Un plan a un ou plusieurs niveaux (étages). house.walls, .ops, .rooms, .furn et .ceil désignent toujours ceux du niveau actif (house.cur) :
// tout le code d'édition reste donc inchangé. house.vis : afficher aussi les niveaux au-dessus du niveau actif.
const house={on:false,seq:1,levels:[mkLevel('Rez-de-chaussée')],cur:0,vis:false,
  get walls(){return this.levels[this.cur].walls;},set walls(v){this.levels[this.cur].walls=v;},
  get ops(){return this.levels[this.cur].ops;},set ops(v){this.levels[this.cur].ops=v;},
  get rooms(){return this.levels[this.cur].rooms;},set rooms(v){this.levels[this.cur].rooms=v;},
  get furn(){return this.levels[this.cur].furn;},set furn(v){this.levels[this.cur].furn=v;},
  get tx(){const L=this.levels[this.cur];return L.tx||(L.tx=[]);},set tx(v){this.levels[this.cur].tx=v;},
  get ceil(){return this.levels[this.cur].ceil;},set ceil(v){this.levels[this.cur].ceil=v;},
  toJSON(){return{on:this.on,seq:this.seq,cur:this.cur,levels:this.levels};}};
const elevOf=i=>{let e=0;for(let j=0;j<i&&j<house.levels.length;j++)e+=house.levels[j].ceil+SLAB;return e;};   // altitude du sol du niveau i
const houseTop=()=>elevOf(house.levels.length-1)+house.levels[house.levels.length-1].ceil;
function withLevel(i,fn){const c=house.cur;house.cur=i;try{return fn();}finally{house.cur=c;}}
const houseId=()=>'h'+(house.seq++);
function houseLoad(h){
  house.on=false;house.seq=1;house.levels=[];house.cur=0;house.vis=false;
  if(h&&typeof h==='object'){
    const cl=(v,a,b,d)=>isFinite(v)?Math.min(b,Math.max(a,+v)):d;
    house.on=!!h.on;house.seq=Math.max(1,Math.floor(+h.seq)||1);
    const srcs=Array.isArray(h.levels)&&h.levels.length?h.levels.slice(0,6):[h];   // ancien format : un seul niveau à la racine
    srcs.forEach((s,li)=>{
    if(!s||typeof s!=='object')s={};
    house.levels.push(mkLevel(String(s.n||(li?'Étage '+li:'Rez-de-chaussée')).slice(0,40),cl(s.ceil,2,5,2.5)));house.cur=li;
    {const bgc=cleanBg(s.bg);if(bgc)house.levels[li].bg=bgc;}
    (Array.isArray(s.tx)?s.tx:[]).forEach(q=>{   // textes posés sur le plan
      if(q&&typeof q.s==='string'&&q.s.trim()&&[q.x,q.z].every(isFinite))house.levels[li].tx.push({id:String(q.id),s:q.s.slice(0,300),x:+q.x,z:+q.z,h:cl(q.h,0.05,2,0.25),c:/^#[0-9a-f]{6}$/i.test(q.c)?q.c:'#1f2a2e',r:cl(q.r,0,359,0),b:!!q.b});
    });
    (s.walls||[]).forEach(w=>{if(w&&[w.x1,w.z1,w.x2,w.z2].every(isFinite))house.walls.push({id:String(w.id),x1:+w.x1,z1:+w.z1,x2:+w.x2,z2:+w.z2,t:cl(w.t,0.03,0.6,0.1),h:cl(w.h,0.5,6,2.5),rm:Array.isArray(w.rm)?w.rm.map(String):[]});});
    (s.ops||[]).forEach(o=>{if(o&&house.walls.some(w=>w.id===String(o.w)))house.ops.push({id:String(o.id),w:String(o.w),d:cl(o.d,0,50,1),ow:cl(o.ow,0.3,5,0.9),oh:cl(o.oh,0.3,3,2.04),sill:cl(o.sill,0,2.5,0),k:['door','window','french'].includes(o.k)?o.k:'door',n:String(o.n||'').slice(0,40),fl:o.fl?1:0,hg:o.hg?1:0,c:/^#[0-9a-f]{6}$/i.test(String(o.c))?String(o.c):''});});
    (s.furn||[]).forEach(q=>{
      const K=q&&FURN_KINDS[q.k];if(!K||![q.x,q.z].every(isFinite))return;
      const Lm=K.lim;
      house.furn.push({id:String(q.id),k:q.k,n:String(q.n||'').slice(0,40),x:+q.x,z:+q.z,r:isFinite(q.r)?+q.r:0,w:cl(q.w,Lm[0],Lm[1],K.w),d:cl(q.d,Lm[2],Lm[3],K.d),h:cl(q.h,Lm[4],Lm[5],K.h),c:FURN_RE.test(q.c)?q.c:K.c,c2:FURN_RE.test(q.c2)?q.c2:K.c2,y:cl(q.y,0,2.8,K.y||0),on:q.on!==false,i:cl(q.i,5,100,100),lt:[0,1,2].includes(q.lt)?q.lt:0,o:K.opts?cleanOpts(K,q.o):undefined});
    });
    (s.rooms||[]).forEach(r=>{if(r&&Array.isArray(r.pts)&&r.pts.length>=3&&r.pts.every(p=>Array.isArray(p)&&isFinite(p[0])&&isFinite(p[1])))house.rooms.push({id:String(r.id),n:String(r.n||'Pièce').slice(0,40),c:/^#[0-9a-f]{6}$/i.test(r.c)?r.c:'#dcd5c6',wc:/^#[0-9a-f]{6}$/i.test(r.wc)?r.wc:'#f2eee6',f:['plain','wood','tile'].includes(r.f)?r.f:'plain',wm:['paint','brick','wood','tile'].includes(r.wm)?r.wm:'paint',z:r.z?1:0,pb:/^#[0-9a-f]{6}$/i.test(r.pb)?r.pb:'',pbc:/^#[0-9a-f]{6}$/i.test(r.pbc)?r.pbc:'#ffffff',ww:(()=>{const o={};if(r.ww&&typeof r.ww==='object')Object.keys(r.ww).forEach(k=>{if(/^#[0-9a-f]{6}$/i.test(r.ww[k]))o[String(k)]=r.ww[k];});return o;})(),wmw:(()=>{const o={};if(r.wmw&&typeof r.wmw==='object')Object.keys(r.wmw).forEach(k=>{if(['paint','brick','wood','tile'].includes(r.wmw[k]))o[String(k)]=r.wmw[k];});return o;})(),pbw:(()=>{const o={};if(r.pbw&&typeof r.pbw==='object')Object.keys(r.pbw).forEach(k=>{if(r.pbw[k]==='-'||/^#[0-9a-f]{6}$/i.test(r.pbw[k]))o[String(k)]=r.pbw[k];});return o;})(),pts:r.pts.map(p=>[+p[0],+p[1]])});});
    });
    house.levels.forEach((L,i)=>{if(i<house.levels.length-1)L.walls.forEach(w=>{if(w.h<L.ceil-0.005&&w.h>=L.ceil-0.6)w.h=L.ceil;});});   // sous un étage, un mur à peine plus bas que le plafond le rejoint (plus de vide)
    house.cur=Math.max(0,Math.min(house.levels.length-1,Math.floor(+h.cur)||0));
  }
  if(!house.levels.length){house.levels=[mkLevel('Rez-de-chaussée')];house.cur=0;}
  houseApply(false);furnSync();
  if(window.lvRefresh)window.lvRefresh();
  if(window.heRender)window.heRender();
}
/* ---- niveaux ---- */
function lvGo(i,force){
  i=Math.max(0,Math.min(house.levels.length-1,i));if(i===house.cur&&!force)return;
  furnPull();house.cur=i;select(null);
  houseApply(false);furnSync();
  if(window.heRender)window.heRender();
  if(window.lvRefresh)window.lvRefresh();
  save();
}
function lvAdd(copy){
  if(house.levels.length>=6)return false;
  furnPull();
  const base=house.levels[house.cur],L=mkLevel('Étage '+house.levels.length,base.ceil);
  if(copy){   // murs, pièces et ouvertures du niveau actif (identifiants renouvelés) ; pas le mobilier
    const map=new Map(),nid=o=>{if(!map.has(o))map.set(o,houseId());return map.get(o);};
    base.walls.forEach(w=>L.walls.push(Object.assign({},w,{id:nid(w.id),rm:w.rm.map(nid)})));
    base.rooms.forEach(r=>{const c=JSON.parse(JSON.stringify(r));c.id=nid(r.id);['ww','wmw','pbw'].forEach(f=>{if(c[f]){const n={};Object.keys(c[f]).forEach(k=>{n[nid(k)]=c[f][k];});c[f]=n;}});L.rooms.push(c);});
    base.ops.forEach(o=>L.ops.push(Object.assign({},o,{id:nid(o.id),w:nid(o.w)})));
  }
  house.levels.push(L);lvGo(house.levels.length-1,true);return true;
}
function lvDel(i){
  if(house.levels.length<2||!house.levels[i])return false;
  if(!window.confirm('Supprimer « '+house.levels[i].n+' » avec ses murs, pièces et meubles ?'))return false;
  furnPull();house.levels.splice(i,1);
  house.cur=Math.max(0,Math.min(house.levels.length-1,i<house.cur?house.cur-1:house.cur));
  lvGo(house.cur,true);return true;
}
// change la hauteur sous plafond d'un niveau : les murs qui l'atteignaient la suivent, les escaliers montant à l'étage aussi
function lvSetCeil(i,nw){
  const L=house.levels[i];if(!L)return;const old=L.ceil;
  L.walls.forEach(w=>{if(w.h<=old+0.005&&w.h>=old-0.6)w.h=nw;});
  L.furn.forEach(f=>{const K=FURN_KINDS[f.k];if(K&&K.g==='Escaliers'&&Math.abs(f.h-(old+SLAB))<0.005)f.h=Math.min(K.lim[5],Math.max(K.lim[4],Math.round((nw+SLAB)*100)/100));});
  L.ceil=nw;
}
function lvVis(v){house.vis=!!v;houseApply(false);if(window.lvRefresh)window.lvRefresh();}
// pastilles de choix du niveau (barre 3D et en-tête du plan 2D)
const lvBoxes=[];
// petit dessin d'immeuble : n niveaux empilés, le niveau i (0 = rez-de-chaussée) est plein
function lvIcon(i,n){
  const rows=Math.max(1,n),h=12/rows;let r='';
  for(let k=0;k<rows;k++){const y=21-(k+1)*h;r+='<rect x="5" y="'+y.toFixed(2)+'" width="14" height="'+h.toFixed(2)+'"'+(k===i?' fill="currentColor" fill-opacity=".85"':'')+'/>';}
  return '<svg class="i" viewBox="0 0 24 24"><path d="M3.5 9.5 12 3.5l8.5 6"/>'+r+'</svg>';
}
const PLUS_ICON='<svg class="i" viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>';
const EYE_ICON='<svg class="i" viewBox="0 0 24 24"><path d="M2.5 12s3.5-6.5 9.5-6.5S21.5 12 21.5 12s-3.5 6.5-9.5 6.5S2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/></svg>';
function lvChips(box){
  box.innerHTML='';
  const mkb=(txt,cls,fn,title,ic)=>{const b=document.createElement('button');b.type='button';b.className='lvchip '+(cls||'');if(ic)b.innerHTML=ic;const sp=document.createElement('span');sp.textContent=txt;b.appendChild(sp);if(title)b.title=title;b.addEventListener('click',fn);box.appendChild(b);return b;};
  house.levels.forEach((L,i)=>{const b=mkb(L.n,'',()=>lvGo(i),null,lvIcon(i,house.levels.length));b.style.setProperty('--lvc',lvCol(i));b.style.borderBottom='3px solid '+lvCol(i);b.setAttribute('aria-pressed',String(i===house.cur));});
  if(house.levels.length<6)mkb('Étage','add',()=>lvAdd(true),'Ajouter un étage au-dessus : murs, pièces (dalle) et ouvertures copiés du niveau actif',PLUS_ICON);
  if(house.levels.length>1){const b=mkb(house.vis?'Tout voir':'Niveau actif','vis',()=>lvVis(!house.vis),'Afficher ou masquer les niveaux au-dessus du niveau actif',EYE_ICON);b.setAttribute('aria-pressed',String(house.vis));}
}
window.lvRegister=box=>{lvBoxes.push(box);lvChips(box);};
window.lvRefresh=()=>lvBoxes.forEach(lvChips);
const houseG=new THREE.Group();houseG.visible=false;scene.add(houseG);
const legacyRoot=new THREE.Group();scene.add(legacyRoot);
scene.children.slice().forEach(c=>{if(c===legacyRoot||c===houseG||c===selBox||c===dimG||c.isLight||c===sun.target)return;legacyRoot.add(c);});
const furnG=new THREE.Group();furnG.visible=false;scene.add(furnG);const furnItems=[];   // mobilier générique des plans personnalisés
const HM={
  wall:new THREE.MeshStandardMaterial({color:0xf2eee6,roughness:0.95}),
  frame:new THREE.MeshStandardMaterial({color:0xf6f6f4,roughness:0.6}),
  door:new THREE.MeshStandardMaterial({color:0xb08a5a,roughness:0.7}),
  glass:new THREE.MeshStandardMaterial({color:0xcfe6ee,roughness:0.05,metalness:0.1,transparent:true,opacity:0.3,depthWrite:false,side:THREE.DoubleSide}),
};
const houseRT=[];   // murs à faire fondre quand ils sont entre la caméra et la pièce
let hBounds={x0:0,x1:4,z0:0,z1:4};
function houseBounds(){
  let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;
  const add=(x,z)=>{x0=Math.min(x0,x);x1=Math.max(x1,x);z0=Math.min(z0,z);z1=Math.max(z1,z);};
  house.walls.forEach(w=>{add(w.x1,w.z1);add(w.x2,w.z2);});house.rooms.forEach(r=>r.pts.forEach(p=>add(p[0],p[1])));
  if(x0>x1){x0=0;x1=4;z0=0;z1=4;}
  hBounds={x0,x1,z0,z1};return hBounds;
}
// ouvertures qui coupent ce mur : les siennes, et celles d'un mur superposé (deux pièces voisines partageant une cloison)
function houseOpsOf(w){
  const L=Math.hypot(w.x2-w.x1,w.z2-w.z1),ux=(w.x2-w.x1)/L,uz=(w.z2-w.z1)/L,out=[];
  house.ops.forEach(o=>{
    const ow=house.walls.find(q=>q.id===o.w);if(!ow)return;
    if(ow===w){out.push(o);return;}
    const l2=Math.hypot(ow.x2-ow.x1,ow.z2-ow.z1);if(l2<0.02)return;
    const cx=ow.x1+(ow.x2-ow.x1)/l2*o.d,cz=ow.z1+(ow.z2-ow.z1)/l2*o.d;
    const dx=cx-w.x1,dz=cz-w.z1,d=dx*ux+dz*uz,s=-dx*uz+dz*ux;
    if(Math.abs(s)<0.04&&d>0&&d<L)out.push(Object.assign({},o,{d}));
  });
  return out;
}
const floorTexCache={};
function floorTex(kind){
  if(kind!=='wood'&&kind!=='tile')return null;
  if(floorTexCache[kind])return floorTexCache[kind];
  const S=512,c=document.createElement('canvas');c.width=c.height=S;const g=c.getContext('2d'),R=rng(kind==='wood'?7:3);
  let size;
  if(kind==='wood'){   // lames de 14 cm sur 84 cm, joints décalés
    size=0.84;g.fillStyle='#e4e4e4';g.fillRect(0,0,S,S);
    const rows=6,rh=S/rows;
    for(let r=0;r<rows;r++){
      const j=((r*0.37+0.11)%1)*S;
      [[0,j],[j,S]].forEach(([a,b])=>{
        const v=205+Math.floor(R()*45);g.fillStyle='rgb('+v+','+v+','+v+')';g.fillRect(a,r*rh,b-a,rh);
        g.strokeStyle='rgba(0,0,0,0.05)';g.lineWidth=1;
        for(let k=0;k<5;k++){const y=r*rh+R()*rh;g.beginPath();g.moveTo(a,y);g.lineTo(b,y+R()*3-1.5);g.stroke();}
      });
      g.fillStyle='rgba(90,90,90,0.8)';g.fillRect(0,r*rh,S,2);g.fillRect(j-1,r*rh,2,rh);
    }
  }else{   // carreaux de 60 cm, joints clairs
    size=1.2;g.fillStyle='#f4f4f4';g.fillRect(0,0,S,S);
    for(let i=0;i<2;i++)for(let j=0;j<2;j++){const v=236+Math.floor(R()*16);g.fillStyle='rgb('+v+','+v+','+v+')';g.fillRect(i*S/2+3,j*S/2+3,S/2-6,S/2-6);}
    g.fillStyle='rgba(120,120,120,0.9)';g.fillRect(0,0,S,3);g.fillRect(0,S/2-2,S,4);g.fillRect(0,0,3,S);g.fillRect(S/2-2,0,4,S);
  }
  const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(1/size,1/size);t.anisotropy=4;
  return floorTexCache[kind]=t;
}
// textures de murs (en niveaux de gris : la couleur choisie les teinte) ; userData.size = taille d'un motif en mètres
const wallTexCache={};
function wallTex(kind){
  if(kind!=='brick'&&kind!=='wood'&&kind!=='tile')return null;
  if(wallTexCache[kind])return wallTexCache[kind];
  const S=512,c=document.createElement('canvas');c.width=c.height=S;const g=c.getContext('2d'),R=rng(kind==='brick'?11:kind==='wood'?5:9);
  let size;
  if(kind==='brick'){   // briques de 25 × 6 cm, joints décalés
    size=1;g.fillStyle='#b4b4b4';g.fillRect(0,0,S,S);
    const rows=16,rh=S/rows,bl=S/4;
    for(let r=0;r<rows;r++)for(let k=-1;k<5;k++){const x=k*bl+(r%2)*bl/2,v=205+Math.floor(R()*50);g.fillStyle='rgb('+v+','+v+','+v+')';g.fillRect(x+2,r*rh+2,bl-4,rh-4);}
  }else if(kind==='wood'){   // lambris vertical : lames de 12 cm
    size=0.96;g.fillStyle='#e6e6e6';g.fillRect(0,0,S,S);
    const n=8,w=S/n;
    for(let i=0;i<n;i++){
      const v=205+Math.floor(R()*40);g.fillStyle='rgb('+v+','+v+','+v+')';g.fillRect(i*w,0,w,S);
      g.strokeStyle='rgba(0,0,0,0.06)';g.lineWidth=1;
      for(let k=0;k<6;k++){const x=i*w+6+R()*(w-12);g.beginPath();g.moveTo(x,0);g.lineTo(x+R()*4-2,S);g.stroke();}
      g.fillStyle='rgba(60,60,60,0.75)';g.fillRect(i*w,0,3,S);
    }
  }else{   // faïence : carreaux de 30 cm
    size=1.2;g.fillStyle='#a8a8a8';g.fillRect(0,0,S,S);
    const n=4,w=S/n;
    for(let i=0;i<n;i++)for(let j=0;j<n;j++){const v=238+Math.floor(R()*14);g.fillStyle='rgb('+v+','+v+','+v+')';g.fillRect(i*w+2,j*w+2,w-4,w-4);}
  }
  const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=4;t.userData={size};
  return wallTexCache[kind]=t;
}
// empreinte réelle des marches d'un escalier (polygone en coordonnées locales) : le trou du plancher d'étage et la promenade s'y règlent
function stairFoot(f){
  const O=furnOpts(f),sh=O.sh,w=f.w,d=f.d,a=w/2,b=d/2;
  const sw=Math.min(O.sw/100,sh===2?w*0.45:w*0.6,d*0.6);
  let P;
  if(sh===1)P=[[a-sw,b],[a,b],[a,-b],[-a,-b],[-a,-b+sw],[a-sw,-b+sw]];   // en L
  else if(sh===2)P=[[-a,b],[-a+sw,b],[-a+sw,-b+sw],[a-sw,-b+sw],[a-sw,b],[a,b],[a,-b],[-a,-b]];   // en U
  else if(sh===3){const R=Math.min(w,d)/2;P=[];for(let i=0;i<24;i++){const t=i/24*2*Math.PI;P.push([R*Math.cos(t),R*Math.sin(t)]);}}
  else P=[[-a,-b],[a,-b],[a,b],[-a,b]];
  return O.dr===1&&sh!==0?P.map(([x,z])=>[-x,z]).reverse():P;
}
// emprises des escaliers du niveau d'en dessous qui montent jusqu'à ce niveau : le plancher y est ouvert
function stairHoles(li){
  if(li<1)return[];
  const lo=house.levels[li-1],need=lo.ceil+SLAB-0.2,out=[];
  lo.furn.forEach(f=>{
    const K=FURN_KINDS[f.k];if(!K||K.g!=='Escaliers'||f.h<need)return;
    const c=Math.cos(f.r),s=Math.sin(f.r);
    out.push(stairFoot(f).map(([lx,lz])=>[f.x+lx*c+lz*s,f.z-lx*s+lz*c]));
  });
  return out;
}
function houseBuild(){
  while(houseG.children.length){const c=houseG.children.pop();c.traverse(m=>{if(m.geometry)m.geometry.dispose();});}
  houseRT.length=0;
  const b=houseBounds(),cx=(b.x0+b.x1)/2,cz=(b.z0+b.z1)/2;
  house.levels.forEach((L,li)=>{if(li>house.cur&&!house.vis)return;const lg=new THREE.Group();lg.position.y=elevOf(li);houseG.add(lg);withLevel(li,()=>houseBuildLevel(li,lg,cx,cz));});
  furnItems.forEach(furnLift);   // la hauteur des murs a pu changer : les luminaires de plafond suivent
  sun.target.position.set(cx,0,cz);
  const R=Math.max(b.x1-b.x0,b.z1-b.z0)*0.75+2;
  Object.assign(sun.shadow.camera,{left:-R,right:R,top:R,bottom:-R});sun.shadow.camera.updateProjectionMatrix();
}
function houseBuildLevel(li,lg,cx,cz){
  const holes=stairHoles(li);
  house.rooms.forEach(r=>{
    const shape=new THREE.Shape(r.pts.map(p=>new THREE.Vector2(p[0],p[1])));
    if(li>0)holes.forEach(h=>{if(h.every(p=>houseInPoly(p[0],p[1],r.pts)))shape.holes.push(new THREE.Path(h.map(p=>new THREE.Vector2(p[0],p[1]))));});
    const fm=new THREE.MeshStandardMaterial({color:r.c,roughness:r.f==='tile'?0.45:r.f==='wood'?0.6:0.85,side:THREE.DoubleSide,map:floorTex(r.f)});
    let m;
    if(li>0){   // plancher d'étage : une dalle épaisse
      const g=new THREE.ExtrudeGeometry(shape,{depth:SLAB,bevelEnabled:false});g.rotateX(Math.PI/2);
      m=new THREE.Mesh(g,[fm,new THREE.MeshStandardMaterial({color:new THREE.Color(0xe9e4da).lerp(new THREE.Color(lvCol(li)),0.45),roughness:0.9,side:THREE.DoubleSide})]);m.castShadow=true;
    }else m=new THREE.Mesh(new THREE.ShapeGeometry(shape).rotateX(Math.PI/2),fm);
    m.position.y=0.002+(r.z?0.006:0);m.receiveShadow=true;m.userData.room=r.id;lg.add(m);
    if(r.z){   // zone sans mur : un liseré au sol marque son contour
      const ln=new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(r.pts.map(p=>new THREE.Vector3(p[0],0.014,p[1]))),new THREE.LineBasicMaterial({color:0x59656a}));
      ln.raycast=()=>{};lg.add(ln);
    }
  });
  house.walls.forEach(w=>{
    const dx=w.x2-w.x1,dz=w.z2-w.z1,L=Math.hypot(dx,dz);if(L<0.02)return;
    const g=new THREE.Group();g.position.set(w.x1,0,w.z1);g.rotation.y=-Math.atan2(dz,dx);g.userData.wall=w.id;lg.add(g);
    const mf=HM.frame.clone(),md=HM.door.clone(),mg=HM.glass.clone(),extraM=[];
    const tint=(m,c)=>{const x=m.clone();x.color.set(c);extraM.push(x);return x;};   // couleur propre à une ouverture
    const bx=(m,u0,u1,v0,v1,z0,z1)=>{
      if(u1-u0<1e-4||v1-v0<1e-4)return;
      const me=new THREE.Mesh(new THREE.BoxGeometry(u1-u0,v1-v0,z1-z0),m);
      me.position.set((u0+u1)/2,(v0+v1)/2,(z0+z1)/2);me.castShadow=me.receiveShadow=true;g.add(me);
      if(Array.isArray(m))[4,5].forEach(f=>{   // faces vues dans les pièces : motif en taille réelle, continu d'un tronçon à l'autre
        const mt=m[f];if(!mt||!mt.map)return;
        const sz=mt.map.userData.size,pos=me.geometry.attributes.position,uv=me.geometry.attributes.uv;
        for(let i=f*4;i<f*4+4;i++)uv.setXY(i,(me.position.x+pos.getX(i))/sz,(me.position.y+pos.getY(i))/sz);
      });
    };
    const t=w.t,h=w.h,e=t/2,fr=0.05,ft=t*0.8;
    // peinture : chaque face du mur prend la couleur de la pièce qu'elle regarde (changement de teinte au fil du mur)
    // une face de mur est décrite par « couleur|matière|couleur de plinthe » (matière et plinthe peuvent être vides)
    const DEFC='#f2eee6',DEFD=DEFC+'||',wmats=new Map();
    const wmat=d=>{let m=wmats.get(d);if(!m){const[c,k]=d.split('|');m=HM.wall.clone();m.color.set(c);if(k){m.map=wallTex(k);if(k==='tile')m.roughness=0.35;}wmats.set(d,m);}return m;};
    const pmat=c=>{const key='P'+c;let m=wmats.get(key);if(!m){m=HM.wall.clone();m.color.set(c);wmats.set(key,m);}return m;};
    const faceCol=(sg,u)=>{
      const uu=Math.min(L,Math.max(0,u)),nx=-dz/L*sg,nz=dx/L*sg,px=w.x1+dx/L*uu+nx*(t/2+0.12),pz=w.z1+dz/L*uu+nz*(t/2+0.12);
      const r=house.rooms.find(q=>!q.z&&houseInPoly(px,pz,q.pts))||house.rooms.find(q=>houseInPoly(px,pz,q.pts));if(!r)return DEFD;
      const mat=(r.wmw&&r.wmw[w.id])||r.wm,pw=r.pbw&&r.pbw[w.id],pb=pw!==undefined?(pw==='-'?'':pw):(r.pb||'');   // couleur, matière et plinthe : propres au mur, sinon ceux de la pièce
      return ((r.ww&&r.ww[w.id])||r.wc||DEFC)+'|'+(mat&&mat!=='paint'?mat:'')+'|'+pb;
    };
    const spans=[];
    for(let u=-e;u<L+e-1e-6;u+=0.05){
      const u1=Math.min(L+e,u+0.05),mid=(u+u1)/2,a=faceCol(1,mid),b=faceCol(-1,mid),last=spans[spans.length-1];
      if(last&&last.a===a&&last.b===b)last.u1=u1;else spans.push({u0:u,u1,a,b});
    }
    const arrs=new Map(),arrOf=s=>{const k=s.a+s.b;let r=arrs.get(k);if(!r){const ne=wmat(DEFD);r=[ne,ne,ne,ne,wmat(s.a),wmat(s.b)];arrs.set(k,r);}return r;};
    const bw=(u0,u1,v0,v1)=>spans.forEach(s=>{
      const a=Math.max(u0,s.u0),b=Math.min(u1,s.u1);if(b-a<=1e-4)return;
      bx(arrOf(s),a,b,v0,v1,-e,e);
      if(v0<1e-6){   // plinthes : bas du mur, de chaque côté qui en a une (interrompues par les portes)
        const pa=s.a.split('|')[2],pb=s.b.split('|')[2],ph=Math.min(0.1,v1);
        if(pa)bx(pmat(pa),a,b,0,ph,e,e+0.012);
        if(pb)bx(pmat(pb),a,b,0,ph,-e-0.012,-e);
      }
    });
    const ops=houseOpsOf(w).map(o=>({o,a:Math.max(0.02,o.d-o.ow/2),b:Math.min(L-0.02,o.d+o.ow/2)})).filter(q=>q.b-q.a>0.1).sort((p,q)=>p.a-q.a);
    let u=-e;
    ops.forEach(q=>{
      if(q.a<u)return;   // chevauchement : on garde la première
      bw(u,q.a,0,h);u=q.b;
      const o=q.o,sill=Math.max(0,Math.min(o.sill,h-0.3)),top=Math.min(h,sill+o.oh);
      bw(q.a,q.b,top,h);bw(q.a,q.b,0,sill);
      const n0=g.children.length,mfo=o.c?tint(mf,o.c):mf,mdo=o.c?tint(md,o.c):md;
      bx(mfo,q.a,q.a+fr,sill,top,-ft/2,ft/2);bx(mfo,q.b-fr,q.b,sill,top,-ft/2,ft/2);bx(mfo,q.a,q.b,top-fr,top,-ft/2,ft/2);
      if(o.k==='door'){
        const lw=q.b-q.a-fr*2,s=o.fl?-1:1,hgB=!!o.hg,leaf=new THREE.Group();leaf.position.set(hgB?q.b-fr:q.a+fr,0,0);leaf.rotation.y=hgB?Math.PI+s*1.309:-s*1.309;g.add(leaf);
        const m=new THREE.Mesh(new THREE.BoxGeometry(lw,top-fr,0.04),mdo);m.position.set(lw/2,(top-fr)/2,0);m.castShadow=true;leaf.add(m);   // le vantail part de la charnière vers l'autre bout
      }else{
        if(sill>0.01)bx(mfo,q.a,q.b,sill,sill+fr,-ft/2,ft/2);
        const y0=sill>0.01?sill+fr:0,gh=top-fr-y0;
        if(gh>0.05){const gl=new THREE.Mesh(new THREE.PlaneGeometry(q.b-q.a-2*fr,gh),mg);gl.position.set((q.a+q.b)/2,y0+gh/2,0);g.add(gl);}
        if(o.k==='french')bx(mfo,(q.a+q.b)/2-0.015,(q.a+q.b)/2+0.015,y0,top-fr,-ft/2,ft/2);   // montant central
      }
      for(let i=n0;i<g.children.length;i++)g.children[i].traverse(x=>{x.userData.op=o;});   // repère pour la sélection en 3D
    });
    bw(u,L+e,0,h);
    // normale sortante (côté opposé au centre du plan) : sert au fondu des murs entre la caméra et la pièce
    let nx=-dz/L,nz=dx/L;if(nx*((w.x1+w.x2)/2-cx)+nz*((w.z1+w.z2)/2-cz)<0){nx=-nx;nz=-nz;}
    houseRT.push({mats:[...wmats.values(),mf,md,...extraM],gl:mg,n:new THREE.Vector2(nx,nz),op:1});
  });
}
const hDir=new THREE.Vector2();
function houseTick(dt){
  if(!house.on)return;
  furnLightTick();
  hDir.set(camera.position.x-controls.target.x,camera.position.z-controls.target.z).normalize();
  houseRT.forEach(w=>{
    const want=walk.on?1:(hDir.dot(w.n)>0.2?0.12:1);
    w.op=reduceMotion?want:w.op+(want-w.op)*Math.min(1,dt*8);
    const solid=w.op>0.98;
    w.mats.forEach(m=>{m.opacity=w.op;m.transparent=!solid;m.depthWrite=solid;});
    w.gl.opacity=Math.min(0.3,w.op);
  });
}
function houseNav(){const b=hBounds;return{x0:b.x0-1.5,x1:b.x1+1.5,y0:0,y1:Math.max(4,houseTop()+1.5),z0:b.z0-1.5,z1:b.z1+1.5};}
function houseFrame(){
  const b=houseBounds(),size=Math.max(b.x1-b.x0,b.z1-b.z0);
  controls.maxDistance=Math.max(16,size*3);
  flyTo(new THREE.Vector3((b.x0+b.x1)/2,0.4,(b.z0+b.z1)/2),{dist:Math.max(4.5,size*1.5+2),phi:0.95,theta:0.59});
}
function houseApply(frameView){
  legacyRoot.visible=!house.on;houseG.visible=house.on;furnG.visible=house.on;
  document.body.classList.toggle('custom',house.on);
  if(house.on){houseBuild();if(frameView)houseFrame();}
  else controls.maxDistance=16;
  if(window.furnChanged)furnChanged();
}
// promenade : on marche dans les pièces dessinées, sans traverser les murs (sauf par les portes)
function houseInPoly(x,z,pts){
  let c=false;
  for(let i=0,j=pts.length-1;i<pts.length;j=i++){
    const[xi,zi]=pts[i],[xj,zj]=pts[j];
    if((zi>z)!==(zj>z)&&x<(xj-xi)*(z-zi)/(zj-zi)+xi)c=!c;
  }
  return c;
}
// altitude (au-dessus du pied de l'escalier) en un point local (lx,lz) d'un escalier, selon sa forme ; null hors des marches.
// cy : altitude actuelle de qui marche, pour choisir le bon tour d'un escalier hélicoïdal.
function stairY(f,lx,lz,cy){
  const O=furnOpts(f),sh=O.sh,mir=O.dr===1,w=f.w,d=f.d,h=f.h,n=Math.max(4,Math.round(h/0.18)),r=h/n;
  if(Math.abs(lx)>w/2||Math.abs(lz)>d/2)return null;
  if(sh===0)return(d/2-lz)/d*h;
  if(sh===3){
    const R=Math.min(w,d)/2,rho=Math.hypot(lx,lz),da=Math.PI/6;
    if(rho>R||rho<Math.max(0.06,R*0.1))return null;
    const th=((Math.atan2((mir?-1:1)*lx,lz)%(2*Math.PI))+2*Math.PI)%(2*Math.PI);let best=null;
    for(let k=0;k<3;k++){const i=Math.floor((th+2*Math.PI*k)/da);if(i>=n)break;const y=(i+1)*r;if(best===null||Math.abs(y-cy)<Math.abs(best-cy))best=y;}
    return best;
  }
  const sw=Math.min(O.sw/100,sh===2?w*0.45:w*0.6,d*0.6),nt=n-1;
  if(mir)lx=-lx;
  if(sh===1){
    const L1=d-sw,L2=w-sw,n1=Math.max(1,Math.min(nt-1,Math.round(nt*L1/(L1+L2)))),n2=nt-n1,top=(n1+1)*r;
    if(lx>=w/2-sw){return lz>-d/2+sw?(d/2-lz)/L1*n1*r:top;}
    return lz<=-d/2+sw?top+(w/2-sw-lx)/L2*n2*r:null;
  }
  const n1=Math.ceil(nt/2),n2=nt-n1,top=(n1+1)*r,L=d-sw;
  if(lz<=-d/2+sw)return top;
  if(lx>=w/2-sw)return(d/2-lz)/L*n1*r;
  if(lx<=-w/2+sw)return top+(lz+d/2-sw)/L*n2*r;
  return null;
}
const stairsAt=(lv,x,z)=>{
  const out=[];
  house.levels[lv].furn.forEach(f=>{
    const K=FURN_KINDS[f.k];if(!K||K.g!=='Escaliers')return;
    const c=Math.cos(f.r),s=Math.sin(f.r),dx=x-f.x,dz=z-f.z,lx=dx*c-dz*s,lz=dx*s+dz*c;
    if(Math.abs(lx)<=f.w/2&&Math.abs(lz)<=f.d/2)out.push({f,lx,lz});
  });
  return out;
};
// altitude du sol en (x,z) pour qui marche au niveau lv, actuellement à l'altitude cy ; null : on ne peut pas y aller
// (une marche de plus de 45 cm, ou le vide d'une trémie, bloque)
function houseGround(x,z,lv,cy){
  const el=elevOf(lv),cands=[];let hole=false;
  stairsAt(lv,x,z).forEach(q=>{const y=stairY(q.f,q.lx,q.lz,cy-el);if(y!==null)cands.push(el+y);});
  if(lv>0){
    const lo=elevOf(lv-1),need=house.levels[lv-1].ceil+SLAB-0.2;
    stairsAt(lv-1,x,z).forEach(q=>{if(q.f.h<need)return;if(houseInPoly(q.lx,q.lz,stairFoot(q.f)))hole=true;const y=stairY(q.f,q.lx,q.lz,cy-lo);if(y!==null)cands.push(lo+y);});
  }
  if(!hole)cands.push(el);
  let best=null;
  cands.forEach(y=>{if(Math.abs(y-cy)<=0.45&&(best===null||Math.abs(y-cy)<Math.abs(best-cy)))best=y;});
  return best;
}
function houseCanWalk(x,z,lv){
  if(lv!==undefined&&lv!==house.cur)return withLevel(lv,()=>houseCanWalk(x,z));
  if(!house.rooms.some(r=>houseInPoly(x,z,r.pts)))return false;
  const r=0.18;
  for(const w of house.walls){
    const dx=w.x2-w.x1,dz=w.z2-w.z1,L=Math.hypot(dx,dz);if(L<0.02)continue;
    const ux=dx/L,uz=dz/L,px=x-w.x1,pz=z-w.z1,u=px*ux+pz*uz,s=-px*uz+pz*ux;
    if(u<-r||u>L+r||Math.abs(s)>w.t/2+r)continue;
    const pass=houseOpsOf(w).some(o=>o.k!=='window'&&o.sill<0.05&&u>o.d-o.ow/2+0.08&&u<o.d+o.ow/2-0.08);
    if(!pass)return false;
  }
  return true;
}
function houseSpawn(){
  const r=house.rooms[0];if(!r)return null;
  let sx=0,sz=0;r.pts.forEach(p=>{sx+=p[0];sz+=p[1];});sx/=r.pts.length;sz/=r.pts.length;
  return houseCanWalk(sx,sz)?{x:sx,z:sz}:null;
}

/* ---------- Plan 2D : tracer les pièces et les murs, poser portes, fenêtres et meubles, régler les hauteurs ---------- */
(function(){
const NS='http://www.w3.org/2000/svg';
const ce=(tag,attrs,parent,txt)=>{const e=document.createElementNS(NS,tag);for(const k in attrs)e.setAttribute(k,attrs[k]);if(txt!=null)e.textContent=txt;if(parent)parent.appendChild(e);return e;};
const he=(tag,attrs,parent,txt)=>{const e=document.createElement(tag);for(const k in attrs){if(k==='class')e.className=attrs[k];else e.setAttribute(k,attrs[k]);}if(txt!=null)e.textContent=txt;if(parent)parent.appendChild(e);return e;};
const fm=v=>String(Math.round(v*100)/100).replace('.',',');
const r3=v=>Math.round(v*1000)/1000;
const ZONE_COLORS=['#d6bf9a','#b9cca6','#c9bbdc','#e3c874'];   // zones sans mur : teintes distinctes des pièces
const ROOM_COLORS=['#e8dfcc','#d9e6e4','#e9d9d4','#dfe4d0','#e0d9ea','#efe6c8'];
const KINDS={door:{n:'Porte',get ow(){return PREFS.doorW/100;},get oh(){return PREFS.doorH/100;},sill:0},window:{n:'Fenêtre',get ow(){return PREFS.winW/100;},get oh(){return PREFS.winH/100;},get sill(){return PREFS.winSill/100;}},french:{n:'Porte-fenêtre',ow:1.4,oh:2.2,sill:0}};
/* ---- préférences : voir 01-base.js ---- */
const SN=()=>(PREFS.snapCm||5)/100;   // pas de l'aimantation
// longueur affichée selon l'unité choisie : m, cm ou pieds-pouces
function fmu(v){
  if(PREFS.unit==='cm')return Math.round(v*100)+' cm';
  if(PREFS.unit==='ft'){const n=Math.round(v/0.0254);return Math.floor(n/12)+"'-"+(n%12)+'"';}
  return fm(v)+' m';
}
const st={tool:'select',sel:null,view:null,snap:PREFS.snap!==false,draft:null,mouse:null,drag:null,wasEmpty:false,focus:false,calib:null,meas:null,pdf:null,det:null,msg:'',note:'',tab:'sel',selKey:'',fopen:new Set(['Salon'])};
const save2=()=>{try{save();}catch(e){}};

const css=document.createElement('style');css.textContent=`
#hOv{position:fixed;inset:0;z-index:900;background:#e9edee;color:#1f2a2e;display:none;flex-direction:column;font:14px/1.35 system-ui,Segoe UI,sans-serif}
#hOv.on{display:flex}
#hOv button,#hOv select,#hOv input{font:inherit;color:inherit}
#hOv .eh{display:flex;align-items:center;gap:6px;height:var(--top);flex:none;padding:0 10px 0 0;background:var(--chrome);color:var(--ink);border-bottom:1px solid var(--line);min-width:0}
#hOv .eh .doc .ctx{font-size:11px;color:var(--accent);font-weight:600}
#hOv .eh .modes button{display:flex;align-items:center;gap:6px;font-size:13px;cursor:pointer}
#hOv .eh .modes button svg.i{width:18px;height:18px}
#hOv .eh .ib,#hOv .eh .modes button{color:var(--muted)}
#hOv .eh .ib:hover,#hOv .eh .modes button:hover,#hOv .eh .modes button[aria-pressed=true]{color:var(--ink)}
#hOv .eh .ib[aria-pressed=true]{background:var(--accent-soft);color:var(--accent)}
#hOv .eh .ib:disabled{opacity:.42}
#hOv .cotes{display:grid;grid-template-columns:1fr auto;gap:4px 10px;font-size:13px;margin:2px 0 4px}#hOv .cotes span{color:#56666c}#hOv .cotes b{font-weight:600;text-align:right;white-space:nowrap}
#hOv .eh .tbhalf:last-child{min-width:0}
#hOv .eh .lvbox.modes{flex:0 1 auto;min-width:0;overflow-x:auto;scrollbar-width:none}
@media (max-width:1180px){#viewSel button span,#hOv .eh>.modes button span{display:none}#hOv .eh .doc{max-width:150px}}
#hOv .eh .lvbox.modes{gap:2px;flex-wrap:nowrap}
#hOv .eh .lvbox.modes .lvchip{border:0;border-radius:6px;background:transparent;color:var(--muted);min-height:30px;padding:4px 12px;border-bottom:0!important}
#hOv .eh .lvbox.modes .lvchip svg.i{color:var(--lvc,currentColor)}
#hOv .eh .lvbox.modes .lvchip[aria-pressed=true]:not(.vis){background:var(--surface);color:var(--ink);border:0;box-shadow:0 1px 2px rgba(0,0,0,.12)}
#hOv .eh .lvbox.modes .lvchip.add,#hOv .eh .lvbox.modes .lvchip.vis{border:0;color:var(--muted)}
#hOv .eh .lvbox.modes .lvchip.vis[aria-pressed=true]{color:var(--accent)}
.lvchip{display:inline-flex;align-items:center;gap:6px}.lvchip svg.i{width:16px;height:16px}
#hOv .eb{display:flex;flex:1;min-height:0;position:relative}
#hOv .tools{width:68px;flex:none;overflow:auto;padding:6px 0;background:#fff;border-right:1px solid #c4cdd1;display:flex;flex-direction:column;align-items:center;gap:3px}
#hOv .side{width:300px;overflow:auto;padding:10px;background:#fff;border-left:1px solid #c4cdd1}
#hOv .tb{display:flex;align-items:center;gap:8px;text-align:left;padding:8px 10px;border:1px solid #c4cdd1;background:#f6f8f8;border-radius:8px;cursor:pointer}
#hOv .tb:hover{background:#eef3f3}
#hOv .tb[aria-pressed=true]{background:#2f6f73;color:#fff;border-color:#2f6f73}
#hOv .tb svg{width:22px;height:22px;flex:none;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}
#hOv .tools>*{flex:none}
#hOv .rb{width:56px;min-height:48px;padding:4px 2px 3px;border:1px solid transparent;background:none;border-radius:10px;cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;font-size:10px;line-height:1.05;text-align:center;color:#3b4a50;position:relative}
#hOv .rb:hover{background:#eef3f3}#hOv .rb[aria-pressed=true]{background:#2f6f73;color:#fff}
#hOv .rb svg{width:22px;height:22px;flex:none;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}
#hOv .rb .tri{position:absolute;right:4px;top:3px;font-size:7px;opacity:.65}
#hOv .tools hr{width:36px;border:0;border-top:1px solid #dde3e5;margin:3px 0}
#hOv .rpop{position:fixed;z-index:950;min-width:230px;background:#fff;border:1px solid #c4cdd1;border-radius:10px;box-shadow:0 8px 24px rgba(0,0,0,.25);padding:6px}
#hOv .rpop .mh{font-size:11px;font-weight:600;text-transform:uppercase;letter-spacing:.04em;color:#56666c;padding:4px 8px}
#hOv .rpop button{display:flex;gap:10px;align-items:center;justify-content:flex-start;width:100%;text-align:left;padding:7px 8px;border:0;background:none;border-radius:6px;cursor:pointer}
#hOv .rpop button:hover{background:#eef3f3}#hOv .rpop button[aria-pressed=true]{background:#e1eeee;font-weight:600}
#hOv .rpop button svg{width:20px;height:20px;flex:none;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}
#hOv .fdrawer{position:absolute;left:68px;top:0;bottom:0;z-index:30;width:310px;background:#fff;border-right:1px solid #c4cdd1;box-shadow:6px 0 18px rgba(0,0,0,.16);display:flex;flex-direction:column}
#hOv .fdrawer header{display:flex;align-items:center;gap:8px;padding:10px 12px;border-bottom:1px solid #c4cdd1;font-weight:600}
#hOv .fdrawer header button{margin-left:auto;border:0;background:none;font-size:18px;cursor:pointer;color:#56666c}
#hOv .fdrawer .srch{padding:10px 12px;border-bottom:1px solid #e3e8ea}
#hOv .fdrawer .flist{overflow:auto;padding:4px 12px 14px;flex:1}
#hOv .fdrawer .fg{margin:10px 0 4px;font-size:11px;font-weight:600;text-transform:uppercase;letter-spacing:.04em;color:#56666c}
#hOv .fdrawer .fgrid{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}
#hOv .fdrawer .fitem{border:1px solid #c4cdd1;border-radius:8px;background:#f6f8f8;padding:6px 3px 5px;text-align:center;font-size:11.5px;cursor:pointer;line-height:1.15;display:flex;flex-direction:column;align-items:center;gap:4px;justify-content:flex-end;min-height:62px}
#hOv .fdrawer .fitem:hover{background:#eef3f3;border-color:#8fb5b8}#hOv .fdrawer .fitem[aria-pressed=true]{background:#2f6f73;color:#fff;border-color:#2f6f73}
#hOv .fdrawer .fitem svg{width:44px;height:32px;fill:none;opacity:.8}#hOv .fdrawer .fitem svg [fill=currentColor]{fill-opacity:.25}
#hOv .fdrawer .none{color:#56666c;padding:14px 2px;font-size:13px}
#hOv .hnotice{position:absolute;inset:0;z-index:960;background:rgba(20,30,34,.35);display:flex;align-items:center;justify-content:center;padding:20px}
#hOv .hnotice .card{background:#fff;border-radius:12px;box-shadow:0 12px 40px rgba(0,0,0,.35);max-width:460px;width:100%;padding:18px 20px 16px;border-top:5px solid #2f6f73}
#hOv .hnotice .card.err{border-top-color:#a63a2e}#hOv .hnotice h3{margin:0 0 10px;text-transform:none;letter-spacing:0;font-size:16px;color:#1f2a2e}
#hOv .hnotice p{margin:0 0 8px;line-height:1.45;font-size:14px}#hOv .hnotice .row{display:flex;justify-content:flex-end;margin-top:14px}
#hOv .hintbar{position:absolute;left:44px;bottom:12px;z-index:5;max-width:min(70%,640px);background:rgba(255,255,255,.94);border:1px solid #c4cdd1;border-radius:8px;padding:6px 10px;font-size:12px;color:#56666c;pointer-events:none}
#hOv .hintbar:empty{display:none}#hOv .hintbar b{color:#1f2a2e}
#hOv .stabs{display:flex;margin:-10px -10px 10px;border-bottom:1px solid #c4cdd1;background:#fafbfb;position:sticky;top:-10px;z-index:2}
#hOv .stabs button{flex:1;padding:9px 4px;border:0;background:none;cursor:pointer;color:#56666c;border-bottom:3px solid transparent}
#hOv .stabs button[aria-selected=true]{color:#2f6f73;border-bottom-color:#2f6f73;font-weight:600}
#hOv .tools details{border:1px solid #dde3e5;border-radius:8px;padding:0 6px}
#hOv .tools summary{cursor:pointer;font-weight:600;font-size:13px;padding:6px 2px;color:#3b4a50}
#hOv .tb.sm{padding:5px 8px;font-size:13px;margin-bottom:4px;width:100%}
#hOv .hb{padding:6px 12px;border:1px solid #c4cdd1;background:#f6f8f8;border-radius:8px;cursor:pointer}
#hOv .hb.pri{background:#2f6f73;color:#fff;border-color:#2f6f73}
#hOv .hb.danger{color:#b3261e}
#hOv .cv{flex:1;min-width:0;position:relative;background:#f7f8f8}
#hOv svg.plan{width:100%;height:100%;display:block;touch-action:none;user-select:none}
#hOv h3{margin:12px 0 6px;font-size:13px;text-transform:uppercase;letter-spacing:.04em;color:#56666c}
#hOv .tools h3{margin:8px 0 2px}
#hOv label.l{display:block;margin:8px 0 2px;font-size:12px;color:#56666c}
#hOv input[type=text],#hOv input[type=number],#hOv select{padding:5px 7px;border:1px solid #c4cdd1;border-radius:6px;background:#fff;min-width:0;width:100%}
#hOv input[type=color]{width:100%;height:32px;padding:2px;border:1px solid #c4cdd1;border-radius:6px;background:#fff}
#hOv .two{display:grid;grid-template-columns:1fr 1fr;gap:8px}
#hOv .hint{font-size:12px;color:#56666c;margin:8px 0}
#hOv .ectx{position:fixed;z-index:950;min-width:220px;background:#fff;border:1px solid #c4cdd1;border-radius:8px;box-shadow:0 6px 20px rgba(0,0,0,.22);padding:4px}
#hOv .ectx button{display:block;width:100%;text-align:left;padding:7px 10px;border:0;background:none;border-radius:5px;cursor:pointer}
#hOv .ectx button:hover{background:#eef3f3}
#hOv .ectx button.danger{color:#b3261e}
#hOv .ectx .mh{margin:0;padding:5px 10px 3px;font-size:11px;font-weight:600;text-transform:uppercase;letter-spacing:.04em;color:#56666c}
#hOv .ectx hr{border:0;border-top:1px solid #dde3e5;margin:4px 2px}
#houseBtn{display:none}body.custom #houseBtn{display:inline-flex}
body.custom #frameSeg,body.custom .projcard{display:none}
body.custom .pane .pbody{display:none}
body.custom .pane[data-pane=objects] .pbody{display:block}
body.custom .pane[data-pane=objects] .pbody>.group,body.custom .pane[data-pane=objects] .customnote{display:none}
.customnote{display:none}
#furnCat{display:none;padding:6px 12px 2px}body.custom #furnCat{display:block}
#furnCat summary{cursor:pointer;font-weight:600;padding:6px 0;color:var(--ink)}
#furnCat .fchint{margin:4px 0 8px;font-size:12px;color:var(--muted);line-height:1.4}
#furnCat .fcgrp{margin:2px 0;border-top:1px solid var(--line)}#furnCat .fcgrp summary{cursor:pointer;font-size:12px;font-weight:700;letter-spacing:.05em;text-transform:uppercase;color:var(--accent);padding:7px 0}#furnCat .fcgrp summary small{font-weight:400;color:var(--muted);letter-spacing:0;margin-left:4px}#furnCat .fcgrp .fcgrid{margin:0 0 8px}
#furnCat .fcgrid{display:grid;grid-template-columns:1fr 1fr;gap:6px}
#furnCat .fcgrid button{justify-content:flex-start;text-align:left;font-size:13px;padding:6px 8px;min-height:32px}
.furncol{width:100%;height:34px;padding:2px;border:1px solid var(--line-strong);border-radius:6px;background:var(--surface)}
body.custom .pane[data-pane=lights] .pbody,body.custom .pane[data-pane=finish] .pbody{display:block}
body.custom .pane[data-pane=lights] .pbody>.group:not(:last-child),body.custom .pane[data-pane=finish] .pbody>.group{display:none}
body.custom .pane[data-pane=lights] .customnote,body.custom .pane[data-pane=finish] .customnote{display:none}
#cLights,#cFinish{display:none}body.custom #cLights,body.custom #cFinish{display:block}
#cLights{padding:6px 16px 4px}#cLights h3{margin:10px 0 6px}
#cLights .lrow{margin:0 0 6px}
#cLights .lh{margin:12px 0 4px;font-size:11px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:var(--accent)}
#cLights .lact{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0}
#cLights .lact button{font-size:12.5px;padding:5px 9px;min-height:30px}
#cFinish{padding:10px 14px}
.cfroom{margin:0 0 14px;padding:10px 12px;border:1px solid var(--line);border-radius:8px}
.cfroom h4{margin:0 0 8px;font-size:13px}.cfroom h4 small{font-weight:400;color:var(--muted)}
.appdlg.news{max-height:calc(100vh - 60px);overflow:auto}.news h4{margin:12px 0 4px;font-size:13px}.news h4 small{font-weight:400;color:var(--muted)}.appdlg.news ul{list-style:disc;display:block;max-height:none;overflow:visible;margin:0 0 6px;padding-left:20px;color:var(--muted);line-height:1.5}.appdlg.news li{display:list-item;margin:0 0 4px}.appdlg.news li::marker{color:var(--accent)}
.cfw{margin:2px 0 4px}.cfw summary{cursor:pointer;font-size:12px;color:var(--muted);margin:0 0 6px}.cfw .swlabel{margin:6px 0 0}
.cfsw{display:flex;flex-wrap:wrap;gap:6px;margin:4px 0 8px;align-items:center}
.cfsw button{width:24px;height:24px;min-height:0;padding:0;border-radius:50%;border:1px solid var(--line-strong)}
.cfsw input[type=color]{width:34px;height:26px;padding:0;border:1px solid var(--line-strong);border-radius:6px;background:transparent;cursor:pointer}
body.custom .pane[data-pane=build] .pbody{display:block}body.custom .pane[data-pane=build] .pbody>.group,body.custom .pane[data-pane=build] .customnote{display:none}
#cStruct{display:none;padding:10px 14px}body.custom #cStruct{display:block}
#cStruct h3{margin:4px 0 6px}#cStruct .lvname{font:inherit;font-weight:600;color:var(--ink);background:transparent;border:1px solid transparent;border-radius:5px;padding:2px 4px;width:60%}#cStruct .lvname:focus{border-color:var(--line-strong);background:var(--surface)}
#cStruct .lvh{display:flex;flex-direction:column;gap:4px;font-size:12px;color:var(--muted);margin:0 0 8px}#cStruct .lvh input{font:inherit;color:var(--ink);background:var(--surface);border:1px solid var(--line-strong);border-radius:6px;padding:5px 8px}
#cStruct .lact{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0}#cStruct .lact button{font-size:12.5px;padding:5px 9px;min-height:30px}
.lvbar{position:absolute;left:12px;bottom:12px;z-index:6;display:none;flex-wrap:wrap;gap:6px;max-width:calc(100% - 24px)}body.custom .lvbar{display:flex}
.lvchip{font:inherit;font-size:12.5px;padding:5px 11px;min-height:30px;border-radius:15px;border:1px solid var(--line-strong);background:var(--surface);color:var(--ink);cursor:pointer}
.lvchip[aria-pressed=true]:not(.vis){background:var(--accent);border-color:var(--accent);color:#fff}.lvchip.add,.lvchip.vis{border-style:dashed;color:var(--muted)}
#hOv .eh .lvchip{min-height:28px;background:#fff;color:#2b3a40;border-color:#c3ccd0}#hOv .eh .lvchip[aria-pressed=true]:not(.vis){background:#2f6f73;border-color:#2f6f73;color:#fff}#hOv .eh .lvchip.add,#hOv .eh .lvchip.vis{color:#5a6b71}#surfPop{position:fixed;z-index:60;width:244px;background:var(--surface);color:var(--ink);border:1px solid var(--line-strong);border-radius:10px;padding:10px 12px 12px;box-shadow:0 8px 24px rgba(0,0,0,.35);font-size:13px}#surfPop[hidden]{display:none}#surfPop h4{margin:0 22px 4px 0;font-size:13px}#surfPop label{display:block;margin:9px 0 3px;color:var(--muted)}#surfPop select,#surfPop input[type=color]{width:100%;box-sizing:border-box;font:inherit}#surfPop input[type=color]{height:30px;padding:2px}#surfPop .x{position:absolute;right:6px;top:4px;border:0;background:none;color:var(--muted);font-size:18px;cursor:pointer}#surfPop .row{display:flex;gap:8px;align-items:center}#surfPop .row input[type=color]{flex:1}
#hOv .lvcard{border:1px solid #c4cdd1;border-radius:8px;padding:8px 10px;margin-bottom:8px;background:#fafbfb}#hOv .lvcard.on{background:#eef4f4}#hOv .lvcard input[type=text]{font-weight:600}#hOv .lvcard small{color:#5a6b71;display:block;margin:2px 0 4px}#hOv .lvcard .acts{display:flex;gap:6px;flex-wrap:wrap;margin-top:8px}#hOv .lvtag{position:absolute;left:44px;top:26px;padding:3px 11px;border-radius:12px;color:#fff;font-size:12.5px;font-weight:600;pointer-events:none;opacity:.92}#hOv .lvbox{display:flex;gap:6px;flex-wrap:wrap}
body.custom .pane .customnote{display:block;margin:16px;padding:12px 14px;border:1px dashed var(--line-strong);border-radius:8px;color:var(--muted);font-size:13px;line-height:1.45}
`;
document.head.appendChild(css);

const ov=he('div',{id:'hOv',role:'dialog','aria-label':'Plan 2D'},document.body);
const head=he('div',{class:'eh'},ov);
// barre du haut rangée comme celle de la vue 3D : identité, fichier, annuler | sélecteur Vue 3D | Plan 2D | niveaux, réglages, aide
const IC={
  plan:'<svg class="i" viewBox="0 0 24 24"><path d="M3 11.5 12 4l9 7.5M5.5 10v10h13V10M10 20v-5h4v5"/></svg>',
  cube:'<svg class="i" viewBox="0 0 24 24"><path d="M12 3 4 7.5v9L12 21l8-4.5v-9z"/><path d="M4 7.5 12 12l8-4.5M12 12v9"/></svg>',
  save:'<svg class="i" viewBox="0 0 24 24"><path d="M5 4h11l4 4v11a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1z"/><path d="M8 4v5h7V4M7.5 20v-6h9v6"/></svg>',
  more:'<svg class="i" viewBox="0 0 24 24"><path d="m7 10 5 5 5-5"/></svg>',
  undo:'<svg class="i" viewBox="0 0 24 24"><path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/></svg>',
  redo:'<svg class="i" viewBox="0 0 24 24"><path d="m15 14 5-5-5-5"/><path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H13"/></svg>',
  magnet:'<svg class="i" viewBox="0 0 24 24"><path d="M6 4v8a6 6 0 0 0 12 0V4"/><path d="M6 8h4M14 8h4"/><path d="M10 4v8a2 2 0 0 0 4 0V4"/></svg>',
  cotes:'<svg class="i" viewBox="0 0 24 24"><path d="M3 8v8M21 8v8M3 12h18"/><path d="m6 9.5-3 2.5 3 2.5M18 9.5l3 2.5-3 2.5"/></svg>',
  fit:'<svg class="i" viewBox="0 0 24 24"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/><circle cx="12" cy="12" r="2.5"/></svg>',
  help:'<svg class="i" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M9.6 9.3a2.5 2.5 0 0 1 4.8.9c0 1.7-2.4 2.2-2.4 3.8"/><circle cx="12" cy="17" r=".6"/></svg>'};
// bouton à icône seule (le nom reste dans l'infobulle et pour les lecteurs d'écran)
const ehIb=(parent,label,ic,fn,title)=>{const b=he('button',{type:'button',class:'ib',title:title||label,'aria-label':label},parent);b.innerHTML=ic;b.addEventListener('click',fn);return b;};
const ehBtn=(parent,txt,ic,fn,title)=>{const b=he('button',{type:'button',title:title||txt},parent);b.innerHTML=ic;he('span',{},b,txt);b.addEventListener('click',fn);return b;};
const $3=id=>document.getElementById(id);
const hL=he('div',{class:'tbhalf'},head);
he('div',{class:'brand'},hL).innerHTML='<div class="logo" aria-hidden="true">'+IC.plan+'</div>';
const hDoc=he('div',{class:'doc'},hL);he('span',{class:'ctx'},hDoc,'Plan 2D');
const hName=he('span',{class:'name'},hDoc),hNameT=he('span',{},hName),hState=he('span',{class:'state'},hName);
// nom du plan et « modifié » : repris de la barre 3D
const syncName=()=>{const n=$3('docName'),d=$3('docState');hNameT.textContent=n?n.textContent:'';hState.textContent=d?d.textContent:'';hState.classList.toggle('dirty',!!(d&&d.classList.contains('dirty')));};
he('span',{class:'tsep'},hL);
const hFile=he('div',{class:'tgroup',role:'group','aria-label':'Fichier'},hL);
ehIb(hFile,'Enregistrer',IC.save,()=>{const b=$3('fSave');if(b)b.click();},'Enregistrer (Ctrl+S)');
const hMore=ehIb(hFile,'Plus d\u2019options de fichier',IC.more,e=>{e.stopPropagation();if(window.fileMenuAt)window.fileMenuAt(hMore);});hMore.setAttribute('aria-haspopup','menu');
he('span',{class:'tsep'},hL);
const hHist=he('div',{class:'tgroup',role:'group','aria-label':'Historique'},hL);
const hUndo=ehIb(hHist,'Annuler',IC.undo,()=>{const b=$3('undoBtn');if(b)b.click();},'Annuler (Ctrl+Z)');
const hRedo=ehIb(hHist,'Rétablir',IC.redo,()=>{const b=$3('redoBtn');if(b)b.click();},'Rétablir (Ctrl+Y)');
const syncHist2=()=>{const u=$3('undoBtn'),r=$3('redoBtn');hUndo.disabled=!!(u&&u.disabled);hRedo.disabled=!!(r&&r.disabled);};
{ // on suit le nom du plan et l'historique de la barre 3D
  const mo=new MutationObserver(()=>{syncName();syncHist2();});
  ['docName','docState'].forEach(id=>{const n=$3(id);if(n)mo.observe(n,{childList:true,characterData:true,subtree:true,attributes:true});});
  ['undoBtn','redoBtn'].forEach(id=>{const n=$3(id);if(n)mo.observe(n,{attributes:true,attributeFilter:['disabled']});});
  syncName();syncHist2();
}
const hSel=he('div',{class:'modes',role:'group','aria-label':'Vue'},head);
ehBtn(hSel,'Vue 3D',IC.cube,()=>close(),'Vue 3D : revenir à la maquette en 3D').setAttribute('aria-pressed','false');
ehBtn(hSel,'Plan 2D',IC.plan,()=>{},'Plan 2D (affiché)').setAttribute('aria-pressed','true');
const hR=he('div',{class:'tbhalf'},head);
he('span',{class:'tsep csep'},hR);
const lv2=he('div',{class:'lvbox modes',role:'group','aria-label':'Niveaux'},hR);lvRegister(lv2);
he('div',{class:'spacer'},hR);
const tools2=he('div',{class:'tgroup',role:'group','aria-label':'Outils du plan'},hR);
const snapB=ehIb(tools2,'Aimantation',IC.magnet,()=>{st.snap=!st.snap;snapB.setAttribute('aria-pressed',String(st.snap));},
  'Aimantation : les points se calent sur une grille de 5 cm (et sur les murs et angles existants). Maintenir Alt pendant le geste : positionnement libre.');
snapB.setAttribute('aria-pressed','true');
st.dims=(()=>{try{return localStorage.getItem('studio3d-2d-cotes')==='1';}catch(e){return false;}})();
const dimsB=ehIb(tools2,'Cotes',IC.cotes,()=>{st.dims=!st.dims;dimsB.setAttribute('aria-pressed',String(st.dims));try{localStorage.setItem('studio3d-2d-cotes',st.dims?'1':'0');}catch(e){}renderMain();},
  'Cotes : afficher ou masquer la longueur de tous les murs');
dimsB.setAttribute('aria-pressed',String(st.dims));
ehIb(tools2,'Recentrer',IC.fit,()=>fit(),'Recentrer la vue sur le plan');
he('span',{class:'tsep'},hR);
ehIb(hR,'Aide',IC.help,()=>{const b=$3('helpBtn');if(b)b.click();},'Aide et raccourcis clavier (F1)');
const body=he('div',{class:'eb'},ov);
const bgFile=he('input',{type:'file',id:'bgFile',accept:'image/png,image/jpeg,image/webp,application/pdf,.pdf',style:'display:none'},ov);
// image (ou page de PDF déjà dessinée) -> calque du niveau affiché, réduit pour rester léger dans le fichier du plan
function bgPlace(src,nw,nh){
  try{
    let sc=Math.min(1,1600/Math.max(nw,nh)),q=0.82,out='';
    for(let k=0;k<4;k++){
      const c=document.createElement('canvas');c.width=Math.max(1,Math.round(nw*sc));c.height=Math.max(1,Math.round(nh*sc));
      const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.drawImage(src,0,0,c.width,c.height);
      out=c.toDataURL('image/jpeg',q);if(out.length<1.2e6)break;sc*=0.75;q=0.7;
    }
    const v=st.view||{x:0,y:0,w:8,h:6};
    house.levels[house.cur].bg={src:out,cx:v.x+v.w/2,cz:v.y+v.h/2,w:Math.max(2,Math.round(v.w*6)/10),ar:nh/nw,rot:0,op:0.5,top:true,on:true};
    st.msg='';st.note='';st.pdf=null;st.tool='calib';st.calib=null;st.sel=null;commit();
    ocrAuto();   // cotes et textes du plan : mise à l'échelle automatique si elles sont lisibles
  }catch(err){st.msg='Image illisible.';st.pdf=null;render();}
}
// pdf.js (dossier vendor/) n'est chargé qu'à la première importation d'un PDF
let pdfLoading=null;
function pdfLib(){
  if(window.pdfjsLib)return Promise.resolve(window.pdfjsLib);
  if(!pdfLoading)pdfLoading=new Promise((ok,ko)=>{
    const s=document.createElement('script');s.src='vendor/pdf.min.js';
    s.onload=()=>{window.pdfjsLib.GlobalWorkerOptions.workerSrc='vendor/pdf.worker.min.js';ok(window.pdfjsLib);};
    s.onerror=()=>{pdfLoading=null;ko(new Error('pdf.js introuvable'));};
    document.head.appendChild(s);
  });
  return pdfLoading;
}
async function pdfPageCanvas(doc,n,maxSide){
  const page=await doc.getPage(n),v1=page.getViewport({scale:1}),vp=page.getViewport({scale:maxSide/Math.max(v1.width,v1.height)});
  const c=document.createElement('canvas');c.width=Math.max(1,Math.round(vp.width));c.height=Math.max(1,Math.round(vp.height));
  const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);
  await page.render({canvasContext:g,viewport:vp}).promise;
  return c;
}
async function pdfImport(doc,n){
  prog('Lecture du PDF…',null);await progTick();
  try{const c=await pdfPageCanvas(doc,n,1600);bgPlace(c,c.width,c.height);}
  catch(err){st.msg='Page du PDF illisible.';st.pdf=null;render();}
  finally{progEnd();}
}
/* ---- lecture du texte du plan : cotes, noms de pièces, surfaces (reconnaissance de caractères hors ligne, vendor/ocr/) ---- */
let ocrLoading=null,ocrTok=0,ocrLast=null,ocrNote='',ocrPass=0;   // ocrPass : 1 = échelle provisoire, à corriger d'après les surfaces imprimées
function ocrLib(){
  if(window.Tesseract)return Promise.resolve(window.Tesseract);
  if(!ocrLoading)ocrLoading=new Promise((ok,ko)=>{
    const s=document.createElement('script');s.src='vendor/ocr/tesseract.min.js';
    s.onload=()=>ok(window.Tesseract);
    s.onerror=()=>{ocrLoading=null;ko(new Error('lecture de texte introuvable'));};
    document.head.appendChild(s);
  });
  return ocrLoading;
}
// échelle : chaque cote lue (ex. « 14,39 ») est mise en regard de la ligne de cote voisine ; on garde l'échelle sur laquelle plusieurs cotes s'accordent
// cote en pieds et pouces (plans américains) : 57'-5", 12'6", 12' ; renvoie des mètres, ou null
function ocrFeet(t){
  const m=/^(\d{1,3})['\u2032\u2019](?:-?(\d{1,2})(?:["\u2033\u201d]|'')?)?$/.exec(t);if(!m)return null;
  const inch=m[2]?+m[2]:0;if(inch>11)return null;
  return(+m[1]*12+inch)*0.0254;
}
// la lecture sépare souvent « 12' » et « 6" » : on les recolle quand ils se suivent sur la même ligne
function ocrJoinFeet(words){
  const out=[],used=new Set();
  words.forEach((w,i)=>{
    if(used.has(i))return;
    if(/^\d{1,3}['\u2032\u2019]-?$/.test(w[0])){
      const th=w[5]-w[3],cy=(w[3]+w[5])/2;
      const j=words.findIndex((v,k)=>k!==i&&!used.has(k)&&/^-?\d{1,2}["\u2033\u201d]$/.test(v[0])&&v[2]>=w[4]-2&&v[2]-w[4]<th*0.8&&Math.abs((v[3]+v[5])/2-cy)<th*0.5);
      if(j>=0){const v=words[j];used.add(j);out.push([w[0].replace(/-$/,'')+'-'+v[0].replace(/^-/,''),Math.min(w[1],v[1]),w[2],Math.min(w[3],v[3]),v[4],Math.max(w[5],v[5])]);return;}
    }
    out.push(w);
  });
  return out;
}
function ocrScale(W,H,data,words){
  const ink=(x,y)=>x>=0&&y>=0&&x<W&&y<H&&(data[(y*W+x)*4]*0.3+data[(y*W+x)*4+1]*0.59+data[(y*W+x)*4+2]*0.11)<190;
  const est=[];
  ocrJoinFeet(words).forEach(w=>{
    if(w[1]<60)return;
    const m=/^(\d{1,2})[,.](\d{2})$/.exec(w[0]),ft=m?null:ocrFeet(w[0]);if(!m&&ft===null)return;
    const val=m?parseFloat(m[1]+'.'+m[2]):ft;if(val<0.6||val>40)return;
    const y0=w[3],y1=w[5],cx=(w[2]+w[4])/2,tw=w[4]-w[2],th=y1-y0;
    if(tw<th*1.5||th<4)return;   // texte horizontal seulement
    let best=null,bm=0;
    for(let y=Math.max(0,y0-th-6);y<=Math.min(H-1,y1+th+6);y++){
      if(y>=y0-1&&y<=y1+1)continue;
      const run=dir=>{let x=Math.round(cx),gap=0,last=x;for(;x>=0&&x<W;x+=dir){if(ink(x,y)){last=x;gap=0;}else if(++gap>3)break;}return last;};
      const a=run(-1),b=run(1),L=b-a;
      if(L>tw*2.2&&Math.abs(cx-(a+b)/2)<L*0.2&&(!best||L>best)){best=L;}
    }
    if(best)est.push({val,mpp:val/best,t:m?w[0]+' m':w[0]});
  });
  let top=null;
  est.forEach(e=>{const g=est.filter(f=>Math.abs(f.mpp/e.mpp-1)<0.03);if(!top||g.length>top.length)top=g;});
  if(!top||top.length<2)return null;
  const s=top.map(e=>e.mpp).sort((a,b)=>a-b);
  return{mpp:s[s.length>>1],cotes:top.map(e=>e.t)};
}
const OCR_ROOM=/^(chambre|suite|salon|s[ée]jour|cuisine|entr[ée]e|garage|wc|toilettes?|sdb|salle( de bains?| d.eau| [àa] manger)?|bureau|cellier|buanderie|dressing|couloir|d[ée]gagement|palier|terrasse|balcon|cave|placard|lingerie|escalier|mezzanine|loggia|hall|pi[èe]ce|rangement|local technique|v[ée]randa|studio)( \d)?$/i;
// noms de pièces et surfaces imprimées (« 14,6 m² »), avec leur position dans l'image
function ocrLabels(words){
  const out={names:[],areas:[]};
  const ws=words.filter(w=>w[1]>=50&&w[5]-w[3]>=4).sort((a,b)=>a[3]-b[3]);
  const used=new Set();
  ws.forEach((w,i)=>{
    if(used.has(i))return;
    const th=w[5]-w[3],cy=(w[3]+w[5])/2;
    let text=w[0],x0=w[2],x1=w[4],y0=w[3],y1=w[5],conf=w[1];
    const line=ws.map((v,j)=>({v,j})).filter(o=>o.j!==i&&!used.has(o.j)&&o.v[2]>=w[2]&&Math.abs((o.v[3]+o.v[5])/2-cy)<th*0.6).sort((a,b)=>a.v[2]-b.v[2]);
    const area=/^(\d{1,3})[,.](\d{1,2})$/.exec(w[0]);
    if(area){
      const nx=line.find(o=>o.v[2]-x1<th*1.5&&o.v[2]>=x1-2&&/^m/i.test(o.v[0]));
      const v=parseFloat(area[1]+'.'+area[2]);
      if(nx&&v>=1&&v<=300){out.areas.push({v,x:(x0+nx.v[4])/2,y:cy});used.add(i);used.add(nx.j);return;}
    }
    // surfaces en pieds carrés (plans américains) : « 174 sq ft », « 174 sq.ft. », « 174 SF », « 174 ft² »
    const sq=/^(\d{1,4}(?:[,.]\d{3})?(?:\.\d{1,2})?)(sq\.?ft\.?|sf|ft²)?$/i.exec(w[0]);
    if(sq){
      const v=parseFloat(sq[1].replace(/,(?=\d{3})/,''))*0.092903;
      const nb=line.filter(o=>o.v[2]-x1<th*4).slice(0,2);
      let end=sq[2]?x1:null,take=[];
      if(!sq[2]&&nb[0]){
        const a=nb[0].v[0].toLowerCase().replace(/\.$/,'');
        if(/^(sq\.?ft|sf|ft²|sqft)$/.test(a)){end=nb[0].v[4];take=[nb[0].j];}
        else if(/^sq\.?$/.test(a)&&nb[1]&&/^(ft|feet)\.?$/i.test(nb[1].v[0])){end=nb[1].v[4];take=[nb[0].j,nb[1].j];}
      }
      if(end!==null&&v>=1&&v<=300){out.areas.push({v,x:(x0+end)/2,y:cy});used.add(i);take.forEach(j=>used.add(j));}
      return;
    }
    if(area)return;
    if(!/^[A-Za-zÀ-ÿ'\-]{2,}$/.test(w[0]))return;
    // mots voisins sur la même ligne (« Salle de bain », « Chambre 1 »)
    let k=i;for(const o of line){if(o.v[2]-x1>th*1.6)break;if(!/^[A-Za-zÀ-ÿ'\d\-]{1,}$/.test(o.v[0])||o.v[1]<50)break;text+=' '+o.v[0];x1=o.v[4];conf=Math.min(conf,o.v[1]);used.add(o.j);}
    const m=OCR_ROOM.exec(text.trim());
    if(m&&conf>=80)out.names.push({n:text.trim().replace(/^./,c=>c.toUpperCase()),x:(x0+x1)/2,y:cy});
  });
  return out;
}
async function ocrRead(img,live,bar){
  const lib=await ocrLib();
  const base=new URL('vendor/ocr',document.baseURI).href;
  let phase=[0.05,0.4,'Lecture du texte du plan…'];   // part de la barre et libellé de la lecture en cours
  bar=bar||((t,p)=>{if(live())prog(t,p);});   // une lecture abandonnée (autre image, image retirée, autre niveau) ne touche plus la barre
  const w=await lib.createWorker('fra',1,{workerPath:base+'/worker.min.js',corePath:base,langPath:base,workerBlobURL:false,gzip:true,logger:m=>{if(m&&m.status==='recognizing text'&&typeof m.progress==='number')bar(phase[2],phase[0]+(phase[1]-phase[0])*m.progress);}});
  try{
    const c=document.createElement('canvas');c.width=img.W;c.height=img.H;
    c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(img.data),img.W,img.H),0,0);
    const grab=(res,S)=>{const a=[];(res.data.blocks||[]).forEach(b=>b.paragraphs.forEach(p=>p.lines.forEach(l=>l.words.forEach(x=>a.push([x.text,Math.round(x.confidence),Math.round(x.bbox.x0/S),Math.round(x.bbox.y0/S),Math.round(x.bbox.x1/S),Math.round(x.bbox.y1/S)])))));return a;};
    bar(phase[2],phase[0]);
    const text=grab(await w.recognize(c,{},{blocks:true}),1);
    if(!live())return null;   // abandonnée : inutile de lire les cotes
    phase=[0.4,0.8,'Lecture des cotes (chiffres)…'];bar(phase[2],0.4);
    // cotes : petits chiffres, lus sur une image agrandie
    const S=2.5,c2=document.createElement('canvas');c2.width=Math.round(img.W*S);c2.height=Math.round(img.H*S);
    const g2=c2.getContext('2d');g2.imageSmoothingQuality='high';g2.drawImage(c,0,0,c2.width,c2.height);
    await w.setParameters({tessedit_char_whitelist:'0123456789,.m²\'"-',tessedit_pageseg_mode:'11'});
    const nums=grab(await w.recognize(c2,{},{blocks:true}),S);
    return Object.assign({scale:ocrScale(img.W,img.H,img.data,nums)},ocrLabels(text));
  }finally{try{await w.terminate();}catch(e){}}
}
// lancée à l'import : lit les cotes, met l'image à l'échelle toute seule, puis détecte les murs
async function ocrAuto(){
  const tok=++ocrTok,bg=house.levels[house.cur].bg;if(!bg)return;
  const live=()=>tok===ocrTok&&house.levels[house.cur].bg===bg;   // faux si une autre image est importée, l'image retirée ou le niveau changé
  ocrLast=null;ocrNote='';ocrPass=0;
  st.note='Lecture des cotes et du texte du plan… (quelques secondes)';render();prog('Lecture du plan…',0.02);await progTick();
  let res=null,img=null;
  // échelle faite à la main ou détection des murs lancée pendant la lecture : la lecture continue (noms, surfaces) mais la barre ne lui appartient plus
  const bar=(t,p)=>{if(!live())return;if(!bg.cal&&!st.det)prog(t,p);else if(!st.det)progEnd();};
  try{img=await wdImage(bg);res=await ocrRead(img,live,bar);}catch(e){res=null;}
  if(!live()){if(tok===ocrTok)progEnd();return;}   // abandonnée sans nouvelle lecture : la barre ne doit pas rester affichée
  if(res)ocrLast={src:bg.src,W:img.W,H:img.H,names:res.names,areas:res.areas};
  if(bg.cal){st.note='';if(!st.det)progEnd();render();return;}   // mise à l'échelle déjà faite à la main (la détection éventuelle retire elle-même sa barre)
  // échelle à faire à la main : l'outil revient de lui-même si on était simplement en « Choisir » (plan déplacé pendant la lecture…)
  const backToCalib=()=>{if(st.tool==='select'&&!st.sel&&!st.drag&&!st.det){st.tool='calib';st.calib=null;}};
  if(PREFS.scale==='ask'){backToCalib();st.note='Fais la mise à l\u2019échelle (2 points) avec une cote connue, puis lance la détection des murs (réglage Paramètres : échelle demandée).';progEnd();render();return;}
  const sc=res&&res.scale,w=sc?img.W*sc.mpp:0;
  if(sc&&w>=2&&w<=300){
    bg.w=w;bg.cal=1;
    ocrNote='Échelle lue sur les cotes du plan ('+sc.cotes.slice(0,3).join(', ')+'). ';
    st.tool='select';ocrPass=house.walls.length||house.rooms.length?0:3;commit();detAuto();return;   // 3 = échelle lue sur les cotes, à contrôler avec les surfaces
  }
  if(res&&res.areas.length&&!house.walls.length&&!house.rooms.length){   // pas de cotes : échelle provisoire, corrigée ensuite d'après les surfaces écrites dans les pièces
    bg.w=Math.max(4,12*Math.min(1,img.W/img.H));bg.cal=1;ocrPass=1;st.tool='select';commit();detAuto();return;
  }
  backToCalib();st.note='Les cotes du plan n\u2019ont pas pu être lues : fais la mise à l\u2019échelle (2 points) avec une cote connue.';progEnd();render();
}
// rapport surface imprimée / surface dessinée de chaque pièce qui porte une surface lisible
function ocrRatios(bg){
  const o=ocrLast;if(!o||o.src!==bg.src)return[];
  const mpp=bg.w/o.W,r=bg.rot*Math.PI/180,cr=Math.cos(r),sr=Math.sin(r);
  const toPx=(x,z)=>{const dx=x-bg.cx,dz=z-bg.cz;return[o.W/2+(dx*cr+dz*sr)/mpp,o.H/2+(-dx*sr+dz*cr)/mpp];};
  const inside=(rm,px,py)=>{let c=false;const P=rm.pts.map(p=>toPx(p[0],p[1]));for(let i=0,j=P.length-1;i<P.length;j=i++){if((P[i][1]>py)!==(P[j][1]>py)&&px<(P[j][0]-P[i][0])*(py-P[i][1])/(P[j][1]-P[i][1])+P[i][0])c=!c;}return c;};
  const out=[];
  house.rooms.forEach(rm=>{if(rm.z)return;const ar=o.areas.find(q=>inside(rm,q.x,q.y));if(ar)out.push({rm,printed:ar.v,mine:roomArea(rm),inside});});
  return out;
}
// après la création des murs : noms lus sur le plan, et contrôle des surfaces imprimées
function ocrRooms(bg){
  const o=ocrLast;if(!o||o.src!==bg.src)return'';
  const mpp=bg.w/o.W,r=bg.rot*Math.PI/180,cr=Math.cos(r),sr=Math.sin(r);
  const toPx=(x,z)=>{const dx=x-bg.cx,dz=z-bg.cz;return[o.W/2+(dx*cr+dz*sr)/mpp,o.H/2+(-dx*sr+dz*cr)/mpp];};
  const inside=(rm,px,py)=>{let c=false;const P=rm.pts.map(p=>toPx(p[0],p[1]));for(let i=0,j=P.length-1;i<P.length;j=i++){if((P[i][1]>py)!==(P[j][1]>py)&&px<(P[j][0]-P[i][0])*(py-P[i][1])/(P[j][1]-P[i][1])+P[i][0])c=!c;}return c;};
  let named=0,ok=0;const bad=[];
  house.rooms.forEach(rm=>{
    if(rm.z)return;
    if(/^Pièce \d+$/.test(rm.n)){const nm=o.names.find(q=>inside(rm,q.x,q.y));if(nm){rm.n=nm.n;named++;}}
    const ar=o.areas.find(q=>inside(rm,q.x,q.y));
    if(ar){const mine=roomArea(rm);if(Math.abs(mine-ar.v)/ar.v<=0.1)ok++;else bad.push(rm.n+' : '+String(ar.v).replace('.',',')+' m² sur le plan, '+(Math.round(mine*10)/10+'').replace('.',',')+' m² ici');}
  });
  let t='';
  if(named)t+=named+' nom(s) de pièce lu(s). ';
  if(ok||bad.length)t+='Surfaces contrôlées : '+ok+' conforme(s)'+(bad.length?', '+bad.length+' à vérifier ('+bad.join(' ; ')+')':'')+'. ';
  return t;
}
bgFile.addEventListener('change',async()=>{
  const f=bgFile.files&&bgFile.files[0];bgFile.value='';
  if(!f)return;
  st.msg='';
  if(f.type==='application/pdf'||/\.pdf$/i.test(f.name)){
    try{
      const lib=await pdfLib(),doc=await lib.getDocument({data:new Uint8Array(await f.arrayBuffer())}).promise;
      if(doc.numPages===1)await pdfImport(doc,1);
      else{st.pdf={doc,n:doc.numPages,page:1,name:f.name};st.tool='select';st.sel=null;render();}   // plusieurs pages : on choisit à droite
    }catch(err){st.msg=err&&err.name==='PasswordException'?'PDF protégé par un mot de passe : non pris en charge.':'PDF illisible.';render();}
    return;
  }
  if(!/^image\/(png|jpeg|webp)$/.test(f.type)){st.msg='Format non pris en charge : utilise une image PNG, JPG ou WebP, ou un PDF.';render();return;}
  const url=URL.createObjectURL(f),img=new Image();
  img.onload=()=>{URL.revokeObjectURL(url);bgPlace(img,img.naturalWidth,img.naturalHeight);};
  img.onerror=()=>{URL.revokeObjectURL(url);st.msg='Image illisible.';render();};
  img.src=url;
});
const tools=he('div',{class:'tools'},body);
const cv=he('div',{class:'cv'},body);
const side=he('div',{class:'side'},body);
const svg=ce('svg',{class:'plan'},cv);
const hintBar=he('div',{class:'hintbar'},cv);
const lvTag=he('div',{class:'lvtag'});
const gGrid=ce('g',{},svg),gMain=ce('g',{},svg),gOver=ce('g',{},svg),gRule=ce('g',{class:'rule','pointer-events':'none'},svg);   // règles graduées : au-dessus de tout, sans gêner les clics

/* ---- géométrie ---- */
const wallLen=w=>Math.hypot(w.x2-w.x1,w.z2-w.z1);
const wallById=id=>house.walls.find(w=>w.id===id);
/* ---- cotes de l'élément sélectionné (colonne de droite) ---- */
// ce qui touche un bout de mur (end 0 = début, 1 = fin) : angle avec un autre mur, mur traversant (T) ou rien ; h = demi-épaisseur de l'autre mur
function wallEnd(w,end){
  const p=end?[w.x2,w.z2]:[w.x1,w.z1];let r={k:'free',h:0};
  house.walls.forEach(q=>{
    if(q===w)return;
    if(near([q.x1,q.z1],p)||near([q.x2,q.z2],p)){if(r.k!=='T'&&q.t/2>r.h)r={k:'corner',h:q.t/2};return;}
    const Lq=wallLen(q);if(Lq<0.05)return;const ux=(q.x2-q.x1)/Lq,uz=(q.z2-q.z1)/Lq,px=p[0]-q.x1,pz=p[1]-q.z1,t=px*ux+pz*uz;
    if(t>0&&t<Lq&&Math.abs(-px*uz+pz*ux)<0.03)r={k:'T',h:q.t/2};
  });
  return r;
}
// nom à l'écran du côté d'un bout de mur : gauche/droite pour un mur plutôt horizontal, haut/bas sinon
function wallEndSide(w,end){
  const hz=Math.abs(w.x2-w.x1)>=Math.abs(w.z2-w.z1),a=end?(hz?w.x2:w.z2):(hz?w.x1:w.z1),b=end?(hz?w.x1:w.z1):(hz?w.x2:w.z2);
  return hz?(a<=b?'gauche':'droite'):(a<=b?'haut':'bas');
}
const SIDE_DE={gauche:'de gauche',droite:'de droite',haut:'du haut',bas:'du bas'};
// distance libre d'un point jusqu'à la face du premier mur rencontré dans la direction (dx,dz) (un axe) ; null si aucun mur
function wallGap(ox,oz,dx,dz,skip){
  let best=null;
  house.walls.forEach(w=>{
    if(w===skip)return;const L=wallLen(w);if(L<0.05)return;
    const ux=(w.x2-w.x1)/L,uz=(w.z2-w.z1)/L;let d,s;
    if(dx){if((w.z1-oz)*(w.z2-oz)>0||Math.abs(uz)<1e-6)return;const x=w.x1+(oz-w.z1)/(w.z2-w.z1)*(w.x2-w.x1);d=(x-ox)*dx;s=Math.abs(uz);}
    else{if((w.x1-ox)*(w.x2-ox)>0||Math.abs(ux)<1e-6)return;const z=w.z1+(ox-w.x1)/(w.x2-w.x1)*(w.z2-w.z1);d=(z-oz)*dz;s=Math.abs(ux);}
    d-=w.t/2/s;if(d>-0.01&&(best===null||d<best))best=Math.max(0,d);
  });
  return best;
}
const roomArea=r=>{let a=0;r.pts.forEach((p,i)=>{const q=r.pts[(i+1)%r.pts.length];a+=p[0]*q[1]-q[0]*p[1];});return Math.abs(a)/2;};
const roomCenter=r=>{let x=0,z=0;r.pts.forEach(p=>{x+=p[0];z+=p[1];});return[x/r.pts.length,z/r.pts.length];};
const near=(a,b,t=0.012)=>Math.abs(a[0]-b[0])<t&&Math.abs(a[1]-b[1])<t;
function vertices(){const v=[];house.walls.forEach(w=>{v.push([w.x1,w.z1],[w.x2,w.z2]);});house.rooms.forEach(r=>r.pts.forEach(p=>v.push(p)));return v;}
function pt(e){const m=svg.getScreenCTM().inverse();const p=svg.createSVGPoint();p.x=e.clientX;p.y=e.clientY;const q=p.matrixTransform(m);return[q.x,q.y];}
const pxm=()=>{const r=svg.getBoundingClientRect();return st.view.w/Math.max(1,r.width);};
// point aimanté : sommets existants, puis grille de 5 cm, puis axes (horizontal / vertical) à partir du point précédent
// écart d'un mur à l'horizontale ou à la verticale la plus proche, en degrés (0 = parfaitement droit)
function wallTilt(w){const a=Math.atan2(w.z2-w.z1,w.x2-w.x1)*180/Math.PI,m=((a%90)+90)%90;return{dev:Math.min(m,90-m),hz:Math.abs(Math.cos(a*Math.PI/180))>=Math.abs(Math.sin(a*Math.PI/180))};}
const tiltTxt=(t,L)=>t.dev<0.01?(t.hz?'horizontal':'vertical')+' ✓':'penché de '+(t.dev<1?String(Math.round(t.dev*100)/100).replace('.',','):fm(Math.round(t.dev*10)/10))+'°'+(L?' (écart '+fm(Math.round(L*Math.sin(t.dev*Math.PI/180)*1000)/10)+' cm)':'');
// skip : sommet en cours de déplacement (ni lui ni les murs qui y sont attachés ne servent d'aimant)
function snapPt(e,from,skip){
  let[x,z]=pt(e);const tol=10*pxm();let best=null,bd=tol;
  const own=v=>skip&&near(v,skip);
  st.join=null;
  if(!e.altKey)vertices().forEach(v=>{if(own(v))return;const d=Math.hypot(v[0]-x,v[1]-z);if(d<bd){bd=d;best=v;}});
  // un sommet qui pencherait le mur de quelques degrés : on le rejoint quand même, en le faisant glisser le long de son mur
  // jusqu'à l'axe (horizontal ou vertical) du mur tiré ; ainsi l'angle se referme et les deux murs restent droits.
  // S'il ne peut pas glisser (autre mur dans le même sens, ou plus de 10 cm), l'alignement horizontal / vertical passe avant.
  if(best&&from){const dx=Math.abs(best[0]-from[0]),dz=Math.abs(best[1]-from[1]),a=Math.atan2(Math.min(dx,dz),Math.max(dx,dz))*180/Math.PI;
    if(a>0.01&&a<4){
      const hz=dx>=dz,q=hz?[best[0],from[1]]:[from[0],best[1]],off=Math.hypot(q[0]-best[0],q[1]-best[1]);
      const at=house.walls.filter(w=>(near([w.x1,w.z1],best)||near([w.x2,w.z2],best))&&!(skip&&(near([w.x1,w.z1],skip)||near([w.x2,w.z2],skip))));
      const slides=at.length&&at.every(w=>{const t=wallTilt(w);return t.dev<4&&t.hz!==hz;});   // ses murs sont perpendiculaires : il glisse sur leur axe
      if(slides&&off<=0.1){st.join={v:[best[0],best[1]],q:[r3(q[0]),r3(q[1])]};return st.join.q.slice();}
      best=null;
    }}
  if(best)return[best[0],best[1]];
  if(e.altKey)return[r3(x),r3(z)];
  // alignement horizontal / vertical sur le point précédent (ou l'autre bout du mur)
  let ax=null;
  if(from){const dx=x-from[0],dz=z-from[1];
    if(Math.hypot(dx,dz)>0.05){const a=Math.atan2(dz,dx)*180/Math.PI;
      for(const t of[0,90,180,-90,-180])if(Math.abs(a-t)<4){ax=(t===0||Math.abs(t)===180)?'h':'v';break;}}}
  // sur un mur existant, pour que les murs se rejoignent en T ; avec un alignement, au croisement de l'axe et du mur
  let wb=null,wd=tol;
  house.walls.forEach(w=>{
    if(skip&&(near([w.x1,w.z1],skip)||near([w.x2,w.z2],skip)))return;
    const L=wallLen(w);if(L<0.05)return;const ux=(w.x2-w.x1)/L,uz=(w.z2-w.z1)/L,px=x-w.x1,pz=z-w.z1,t=px*ux+pz*uz,s=Math.abs(-px*uz+pz*ux);
    if(t<=0||t>=L||s>=wd)return;
    let q=[w.x1+ux*t,w.z1+uz*t];
    if(ax==='h'&&Math.abs(uz)>0.05){const k=(from[1]-w.z1)/uz;if(k>0&&k<L)q=[w.x1+ux*k,from[1]];}
    else if(ax==='v'&&Math.abs(ux)>0.05){const k=(from[0]-w.x1)/ux;if(k>0&&k<L)q=[from[0],w.z1+uz*k];}
    wd=s;wb=q;
  });
  if(wb)return[r3(wb[0]),r3(wb[1])];
  if(st.snap){x=Math.round(x/SN())*SN();z=Math.round(z/SN())*SN();}
  if(ax==='h')z=from[1];else if(ax==='v')x=from[0];
  return[r3(x),r3(z)];
}
function wallAt(x,z,maxd){
  let best=null;
  house.walls.forEach(w=>{
    const L=wallLen(w);if(L<0.05)return;
    const ux=(w.x2-w.x1)/L,uz=(w.z2-w.z1)/L,px=x-w.x1,pz=z-w.z1,t=px*ux+pz*uz,s=Math.abs(-px*uz+pz*ux);
    if(t<0||t>L||s>maxd+w.t/2)return;
    if(!best||s<best.s)best={w,t,s,L};
  });
  return best;
}

/* ---- modèle : pièces, murs, ouvertures ---- */
function addRoom(pts,name,zone){
  const clean=pts.filter((p,i)=>!near(p,pts[(i+1)%pts.length],0.005));
  if(clean.length<3)return null;
  const r={id:houseId(),n:name||((zone?'Zone ':'Pièce ')+(house.rooms.length+1)),c:(zone?ZONE_COLORS:ROOM_COLORS)[house.rooms.length%(zone?ZONE_COLORS:ROOM_COLORS).length],pts:clean};
  if(zone)r.z=1;   // zone sans mur (cuisine ouverte…) : un sol et un nom, aucun mur créé
  house.rooms.push(r);
  if(zone)return r;
  clean.forEach((a,i)=>{
    const b=clean[(i+1)%clean.length];
    const w=house.walls.find(q=>(near([q.x1,q.z1],a)&&near([q.x2,q.z2],b))||(near([q.x1,q.z1],b)&&near([q.x2,q.z2],a)));
    if(w){if(!w.rm.includes(r.id))w.rm.push(r.id);}
    else house.walls.push({id:houseId(),x1:a[0],z1:a[1],x2:b[0],z2:b[1],t:PREFS.wallT/100,h:PREFS.wallH>0?PREFS.wallH/100:house.ceil,rm:[r.id]});
  });
  return r;
}
function removeWall(w){house.ops=house.ops.filter(o=>o.w!==w.id);house.walls=house.walls.filter(q=>q!==w);}
function removeRoom(r){
  house.rooms=house.rooms.filter(q=>q!==r);
  house.walls.slice().forEach(w=>{if(w.rm.includes(r.id)){w.rm=w.rm.filter(id=>id!==r.id);if(!w.rm.length)removeWall(w);}});
}
// Pièces créées automatiquement : tout contour fermé par des murs devient une pièce (sol, surface)
function autoRooms(){
  // géométrie de travail : les murs ne sont pas modifiés. Une extrémité posée à moins de 12 cm d'un autre mur
  // (la moitié de l'épaisseur y est déjà) est recollée sur son axe ; les murs qui se croisent sont coupés au croisement.
  const TOL=0.12,V=[];
  const vtx=p=>{let v=V.find(q=>Math.hypot(q.p[0]-p[0],q.p[1]-p[1])<0.02);if(!v){v={p:[p[0],p[1]],out:[]};V.push(v);}return v;};
  const segs=house.walls.filter(w=>wallLen(w)>=0.02).map(w=>({w,a:[w.x1,w.z1],b:[w.x2,w.z2]}));
  const proj=(s,p)=>{const dx=s.b[0]-s.a[0],dz=s.b[1]-s.a[1],L2=dx*dx+dz*dz,t=((p[0]-s.a[0])*dx+(p[1]-s.a[1])*dz)/L2,tc=Math.max(0,Math.min(1,t)),q=[s.a[0]+dx*tc,s.a[1]+dz*tc];return{q,d:Math.hypot(p[0]-q[0],p[1]-q[1]),t};};
  segs.forEach(s=>['a','b'].forEach(k=>{
    const p=s[k];let best=null;
    segs.forEach(o=>{
      if(o===s)return;
      const da=Math.hypot(p[0]-o.a[0],p[1]-o.a[1]),db=Math.hypot(p[0]-o.b[0],p[1]-o.b[1]);
      if(Math.min(da,db)<=0.05){best={q:(da<=db?o.a:o.b).slice(),d:0};return;}
      if(best&&best.d===0)return;
      const r=proj(o,p);if(r.d<=TOL&&(!best||r.d<best.d))best={q:r.q,d:r.d};
    });
    if(best)s[k]=best.q;
  }));
  // bouts restés libres (mur qui s'arrête avant le mur voisin, plan importé ou tracé approximatif) : le mur est prolongé en ligne droite
  // jusqu'au premier mur rencontré (au plus GAP), ou rejoint un autre bout libre dans son prolongement. Un vide plus large reste un passage.
  const GAP=0.4;
  const free=(s,k)=>!segs.some(o=>o!==s&&proj(o,s[k]).d<=0.05);
  const moves=[];
  segs.forEach(s=>['a','b'].forEach(k=>{
    if(!free(s,k))return;
    const p=s[k],q0=s[k==='a'?'b':'a'],L=Math.hypot(p[0]-q0[0],p[1]-q0[1]);if(L<0.05)return;
    const ux=(p[0]-q0[0])/L,uz=(p[1]-q0[1])/L;let best=null;
    segs.forEach(o=>{
      if(o===s)return;
      const od=[o.b[0]-o.a[0],o.b[1]-o.a[1]],den=ux*od[1]-uz*od[0],c=[o.a[0]-p[0],o.a[1]-p[1]];
      if(Math.abs(den)>1e-6){   // le prolongement coupe le mur voisin
        const t=(c[0]*od[1]-c[1]*od[0])/den,v=(c[0]*uz-c[1]*ux)/den;
        if(t>=0&&t<=GAP&&v>=-0.03&&v<=1.03&&(!best||t<best.t))best={t,q:[p[0]+ux*t,p[1]+uz*t]};
      }
      [['a','b'],['b','a']].forEach(([m,n])=>{   // ou un bout libre dans l'axe : les deux bouts se rejoignent à mi-chemin
        if(!free(o,m))return;const r=o[m],dx=r[0]-p[0],dz=r[1]-p[1],t=dx*ux+dz*uz,perp=Math.abs(-dx*uz+dz*ux);
        if(t>0&&t<=GAP&&perp<=0.12&&(!best||t<best.t))best={t,q:[(p[0]+r[0])/2,(p[1]+r[1])/2]};
      });
    });
    if(best)moves.push([s,k,best.q]);
  }));
  moves.forEach(([s,k,q])=>{s[k]=q;});
  const len=s=>Math.hypot(s.b[0]-s.a[0],s.b[1]-s.a[1]);
  const cuts=segs.map(()=>[]);
  for(let i=0;i<segs.length;i++)for(let j=i+1;j<segs.length;j++){   // croisements francs
    const s=segs[i],o=segs[j],r=[s.b[0]-s.a[0],s.b[1]-s.a[1]],q=[o.b[0]-o.a[0],o.b[1]-o.a[1]],den=r[0]*q[1]-r[1]*q[0];
    if(Math.abs(den)<1e-9)continue;
    const c=[o.a[0]-s.a[0],o.a[1]-s.a[1]],t=(c[0]*q[1]-c[1]*q[0])/den,u=(c[0]*r[1]-c[1]*r[0])/den,Ls=len(s),Lo=len(o);
    if(t*Ls>0.02&&(1-t)*Ls>0.02&&u*Lo>0.02&&(1-u)*Lo>0.02){const P=[s.a[0]+r[0]*t,s.a[1]+r[1]*t];cuts[i].push({t:t*Ls,p:P});cuts[j].push({t:u*Lo,p:P});}
  }
  segs.forEach((s,i)=>{   // sommets posés sur un mur (jonctions en T)
    const Ls=len(s);
    segs.forEach(o=>{if(o===s)return;[o.a,o.b].forEach(p=>{const r=proj(s,p);if(r.d<0.02&&r.t*Ls>0.02&&r.t*Ls<Ls-0.02)cuts[i].push({t:r.t*Ls,p:r.q});});});
  });
  const all=[];
  segs.forEach((s,i)=>{
    const on=[{t:0,v:vtx(s.a)},{t:len(s),v:vtx(s.b)}];
    cuts[i].forEach(c=>on.push({t:c.t,v:vtx(c.p)}));
    on.sort((a,b)=>a.t-b.t);
    for(let k=0;k+1<on.length;k++)if(on[k].v!==on[k+1].v)all.push({a:on[k].v,b:on[k+1].v,w:s.w});
  });
  // murs superposés (deux pièces voisines qui partagent une cloison) : un seul trait dans le graphe
  const edges=[],seenE=new Map();
  all.forEach(e=>{
    const ia=V.indexOf(e.a),ib=V.indexOf(e.b),k=ia<ib?ia+'_'+ib:ib+'_'+ia,o=seenE.get(k);
    if(o){if(!o.ws.includes(e.w))o.ws.push(e.w);}else{e.ws=[e.w];seenE.set(k,e);edges.push(e);}
  });
  // murs sans issue (bouts qui dépassent à l'intérieur d'une pièce) : écartés, ils n'empêchent pas la pièce
  for(let again=true;again;){
    again=false;const deg=new Map();
    edges.forEach(e=>{deg.set(e.a,(deg.get(e.a)||0)+1);deg.set(e.b,(deg.get(e.b)||0)+1);});
    for(let i=edges.length-1;i>=0;i--)if(deg.get(edges[i].a)<2||deg.get(edges[i].b)<2){edges.splice(i,1);again=true;}
  }
  const hes=[];
  edges.forEach(e=>{
    const a=e.a,b=e.b,w=e.w;
    const ws=e.ws,h1={from:a,to:b,w,ws,ang:Math.atan2(b.p[1]-a.p[1],b.p[0]-a.p[0])},h2={from:b,to:a,w,ws,ang:Math.atan2(a.p[1]-b.p[1],a.p[0]-b.p[0])};
    h1.tw=h2;h2.tw=h1;hes.push(h1,h2);a.out.push(h1);b.out.push(h2);
  });
  V.forEach(v=>v.out.sort((a,b)=>a.ang-b.ang));
  hes.forEach(h=>{const o=h.to.out,i=o.indexOf(h.tw);h.next=o[(i-1+o.length)%o.length];});
  const seen=new Set(),faces=[];
  hes.forEach(h0=>{
    if(seen.has(h0))return;
    const loop=[];let h=h0,ok=true;
    do{if(seen.has(h)||loop.length>3000){ok=false;break;}seen.add(h);loop.push(h);h=h.next;}while(h!==h0);
    if(!ok||loop.some(x=>loop.includes(x.tw)))return;   // cul-de-sac : pas une pièce
    const pts=loop.map(x=>x.from.p);let a=0;
    pts.forEach((p,i)=>{const q=pts[(i+1)%pts.length];a+=p[0]*q[1]-q[0]*p[1];});a/=2;
    if(a>0.05)faces.push({pts,a,loop});   // aire négative : le contour extérieur
  });
  const bb=p=>{const xs=p.map(q=>q[0]),zs=p.map(q=>q[1]);return[Math.min(...xs),Math.max(...xs),Math.min(...zs),Math.max(...zs)];};
  const same=(r,fc)=>{const A=bb(r.pts),B=bb(fc.pts);return Math.abs(roomArea(r)-fc.a)<Math.max(0.05,fc.a*0.03)&&A.every((v,i)=>Math.abs(v-B[i])<0.03);};
  const fresh=faces.filter(fc=>!house.rooms.some(r=>!r.z&&same(r,fc)));
  if(!fresh.length)return 0;
  // une pièce coupée en deux par un mur : ses morceaux reprennent son nom et sa couleur
  const gone=new Map();
  house.rooms.slice().forEach(r=>{
    if(r.z||faces.some(fc=>same(r,fc)))return;
    const inside=fresh.filter(fc=>{let cx=0,cz=0;fc.pts.forEach(p=>{cx+=p[0];cz+=p[1];});return houseInPoly(cx/fc.pts.length,cz/fc.pts.length,r.pts);});
    if(inside.length){gone.set(r,inside);house.rooms=house.rooms.filter(q=>q!==r);house.walls.forEach(w=>{w.rm=w.rm.filter(id=>id!==r.id);});}
  });
  // deux pièces réunies par la suppression d'un mur : un seul contour les contient, elles fusionnent (la plus grande donne son nom et sa couleur)
  const merged=new Map();
  house.rooms.slice().forEach(r=>{
    if(r.z||gone.has(r)||faces.some(fc=>same(r,fc)))return;
    const c=roomCenter(r),fc=fresh.find(f=>houseInPoly(c[0],c[1],f.pts));
    if(!fc)return;
    (merged.get(fc)||merged.set(fc,[]).get(fc)).push(r);
    house.rooms=house.rooms.filter(q=>q!==r);house.walls.forEach(w=>{w.rm=w.rm.filter(id=>id!==r.id);});
  });
  fresh.forEach(fc=>{
    let src=null;gone.forEach((list,r)=>{if(list[0]===fc)src=r;});
    if(!src&&merged.has(fc))src=merged.get(fc).sort((a,b)=>roomArea(b)-roomArea(a))[0];
    const r={id:houseId(),n:src?src.n:'Pièce '+(house.rooms.length+1),c:src?src.c:ROOM_COLORS[house.rooms.length%ROOM_COLORS.length],pts:fc.pts.map(p=>p.slice())};
    if(src)['f','wc','wm','pb','pbc'].forEach(k=>{if(src[k]!==undefined)r[k]=src[k];});   // finitions conservées (sol, murs, plinthes)
    if(src)['ww','wmw','pbw'].forEach(f=>{if(src[f])r[f]=Object.assign({},src[f]);});   // couleurs mur par mur : les murs gardent leur identifiant
    house.rooms.push(r);new Set(fc.loop.flatMap(x=>x.ws)).forEach(w=>{if(!w.rm.includes(r.id))w.rm.push(r.id);});
  });
  return fresh.length;
}
function clampOps(){house.ops.forEach(o=>{const w=wallById(o.w);if(!w)return;const L=wallLen(w);o.ow=Math.min(o.ow,Math.max(0.3,L-0.1));o.d=Math.min(L-o.ow/2-0.02,Math.max(o.ow/2+0.02,o.d));});}
/* ---- ouvertures sélectionnables en 3D : clic sur une porte ou une fenêtre → couleur et taille ---- */
openingPick=()=>{
  if(!house.on)return null;
  for(const h of ray.intersectObject(houseG,true)){
    let o=h.object,op=null;while(o&&!op){op=o.userData&&o.userData.op;o=o.parent;}
    if(op)return op;
    const m=h.object.material,op1=Array.isArray(m)?m[0].opacity:(m?m.opacity:1);
    if(op1>=0.5)return null;   // un mur plein est devant : on ne traverse pas ; un mur estompé laisse passer le clic
  }
  return null;
};
let opPanel=null,opSel=null;
const OP_COL=['#f4f1ea','#ffffff','#c9a777','#8a6f55','#444b50','#8fa3b5','#b7c4b0'];
function opPanelClose(){if(opPanel){opPanel.remove();opPanel=null;}opSel=null;}
window.opPanelClose=opPanelClose;
function opPanelOpen(o){
  opPanelClose();opSel=o;
  const w=wallById(o.w);if(!w)return;
  const d=document.createElement('div');d.className='oppanel';d.setAttribute('role','dialog');d.setAttribute('aria-label','Ouverture');opPanel=d;document.body.appendChild(d);
  const apply=()=>{clampOps();houseBuild();save();};
  const row=(t,node)=>{const l=document.createElement('label');l.className='oprow';const s=document.createElement('span');s.textContent=t;l.appendChild(s);l.appendChild(node);d.appendChild(l);return node;};
  const hd=document.createElement('div');hd.className='ophd';const h=document.createElement('b');h.textContent=KINDS[o.k].n;hd.appendChild(h);
  const x=document.createElement('button');x.type='button';x.className='ib';x.setAttribute('aria-label','Fermer');x.textContent='✕';x.onclick=opPanelClose;hd.appendChild(x);d.appendChild(hd);
  const ks=document.createElement('select');Object.keys(KINDS).forEach(k=>{const op=document.createElement('option');op.value=k;op.textContent=KINDS[k].n;if(k===o.k)op.selected=true;ks.appendChild(op);});
  row('Type',ks).onchange=()=>{o.k=ks.value;if(o.k==='door')o.sill=0;h.textContent=KINDS[o.k].n;apply();opPanelOpen(o);};
  const num=(t,v,lo,hi,set)=>{const i=document.createElement('input');i.type='number';i.min=lo;i.max=hi;i.step=1;i.value=Math.round(v*100);row(t+' (cm)',i).onchange=()=>{const n=parseFloat(i.value);if(!isFinite(n))return;set(Math.min(hi,Math.max(lo,n))/100);apply();opPanelOpen(o);};};
  num('Largeur',o.ow,30,500,v=>{o.ow=v;});
  num('Hauteur',o.oh,30,300,v=>{o.oh=Math.min(v,Math.max(0.3,w.h-o.sill-0.05));});
  if(o.k!=='door')num('Allège',o.sill,0,200,v=>{o.sill=v;o.oh=Math.min(o.oh,Math.max(0.3,w.h-v-0.05));});
  const cw=document.createElement('div');cw.className='opsw';
  const sw=c=>{const b=document.createElement('button');b.type='button';b.style.background=c;b.title=c;b.setAttribute('aria-label','Couleur '+c);if((o.c||'').toLowerCase()===c)b.className='on';b.onclick=()=>{o.c=c;apply();opPanelOpen(o);};cw.appendChild(b);};
  OP_COL.forEach(sw);
  const ci=document.createElement('input');ci.type='color';ci.value=o.c||'#f4f1ea';ci.setAttribute('aria-label','Autre couleur');ci.oninput=()=>{o.c=ci.value;clampOps();houseBuild();};ci.onchange=()=>{apply();};cw.appendChild(ci);
  row('Couleur',cw);
  const rb=document.createElement('button');rb.type='button';rb.className='ghost';rb.textContent='Couleur d’origine';rb.onclick=()=>{o.c='';apply();opPanelOpen(o);};d.appendChild(rb);
}
openingPanelOpen=opPanelOpen;
// déplace un sommet : tous les murs et pièces qui y sont attachés le suivent
function moveVertex(ox,oz,nx,nz){
  const o=[ox,oz];
  house.walls.forEach(w=>{if(near([w.x1,w.z1],o)){w.x1=nx;w.z1=nz;}if(near([w.x2,w.z2],o)){w.x2=nx;w.z2=nz;}});
  house.rooms.forEach(r=>r.pts.forEach(p=>{if(near(p,o)){p[0]=nx;p[1]=nz;}}));
  clampOps();
}
function addOp(kind,w,t){
  const k=KINDS[kind],L=wallLen(w);if(L<0.5)return null;
  const ow=Math.min(k.ow,L-0.1),o={id:houseId(),w:w.id,d:Math.min(L-ow/2-0.02,Math.max(ow/2+0.02,t)),ow,oh:Math.min(k.oh,w.h-k.sill-0.05),sill:k.sill,k:kind};
  house.ops.push(o);return o;
}
function selObj(){
  if(!st.sel)return null;
  if(st.sel.k==='w')return wallById(st.sel.id);
  if(st.sel.k==='o')return house.ops.find(o=>o.id===st.sel.id);
  if(st.sel.k==='f')return house.furn.find(q=>q.id===st.sel.id);
  if(st.sel.k==='x')return house.tx.find(q=>q.id===st.sel.id);
  return house.rooms.find(r=>r.id===st.sel.id);
}
function deleteSel(){
  const o=selObj();if(!o)return;
  if(st.sel.k==='w'){removeWall(o);autoRooms();}else if(st.sel.k==='o')house.ops=house.ops.filter(q=>q!==o);else if(st.sel.k==='f')furnRemove(furnItem(o.id));else if(st.sel.k==='x')house.tx=house.tx.filter(q=>q!==o);else removeRoom(o);
  st.sel=null;commit();
}
function commit(){render();save2();}

/* ---- dessin ---- */
function wallPoly(w){
  const L=wallLen(w)||1,ux=(w.x2-w.x1)/L,uz=(w.z2-w.z1)/L,e=w.t/2,nx=-uz*e,nz=ux*e;
  const ax=w.x1-ux*e,az=w.z1-uz*e,bx=w.x2+ux*e,bz=w.z2+uz*e;   // prolongé de t/2 à chaque bout : les angles se referment
  return[[ax+nx,az+nz],[bx+nx,bz+nz],[bx-nx,bz-nz],[ax-nx,az-nz]].map(p=>p.join(',')).join(' ');
}
function render(){
  const c=lvCol(house.cur);cv.style.background='color-mix(in srgb,'+c+' 9%,#f7f8f8)';
  if(!lvTag.parentNode)cv.appendChild(lvTag);lvTag.textContent=house.levels[house.cur].n;lvTag.style.background=c;lvTag.hidden=house.levels.length<2;
  renderMain();renderOver();renderTools();renderSide();showNotice();
}
// grille adaptée au zoom (de 5 cm à 10 m) et règles graduées en mètres en haut et à gauche
const GRID_STEPS=[0.05,0.1,0.25,0.5,1,2,5,10,25,50];
const isMul=(a,b)=>Math.abs(a/b-Math.round(a/b))<1e-6;
function gridSteps(){
  const ppm=1/pxm(),g=PREFS.gridCm/100,minor=g>0&&g*ppm>=4?g:GRID_STEPS.find(s=>s*ppm>=12)||50;   // pas choisi dans Paramètres, sinon automatique
  const major=GRID_STEPS.find(s=>s>minor&&s*ppm>=64&&isMul(s,minor))||minor*10;
  return[minor,major];
}
function drawGrid(){
  while(gGrid.firstChild)gGrid.removeChild(gGrid.firstChild);
  while(gRule.firstChild)gRule.removeChild(gRule.firstChild);
  const v=st.view,sw=pxm(),[mi,ma]=gridSteps(),X1=v.x+v.w,Z1=v.y+v.h;
  const at=(a,b,f)=>{for(let i=Math.ceil(a/mi);i*mi<=b;i++){const t=Math.round(i*mi*1000)/1000;f(t,isMul(t,ma),isMul(t,1));}};
  const col=(M,m)=>M?'#b9c4c9':m?'#d3dbde':'#e3e8ea';
  if(PREFS.grid!==false)at(v.x,X1,(x,M,m)=>ce('line',{x1:x,y1:v.y,x2:x,y2:Z1,stroke:col(M,m),'stroke-width':sw*(M?1.2:1)},gGrid));
  if(PREFS.grid!==false)at(v.y,Z1,(z,M,m)=>ce('line',{x1:v.x,y1:z,x2:X1,y2:z,stroke:col(M,m),'stroke-width':sw*(M?1.2:1)},gGrid));
  // règles : bandeau clair, petites graduations, chiffres aux traits principaux
  const H=18*sw,W=34*sw,fs=11*sw,lab=t=>fm(t);
  ce('rect',{x:v.x,y:v.y,width:v.w,height:H,fill:'rgba(255,255,255,.88)'},gRule);
  ce('rect',{x:v.x,y:v.y,width:W,height:v.h,fill:'rgba(255,255,255,.88)'},gRule);
  ce('line',{x1:v.x,y1:v.y+H,x2:X1,y2:v.y+H,stroke:'#c4cdd1','stroke-width':sw},gRule);
  ce('line',{x1:v.x+W,y1:v.y,x2:v.x+W,y2:Z1,stroke:'#c4cdd1','stroke-width':sw},gRule);
  const txt=(x,y,s,anchor)=>ce('text',{x,y,'font-size':fs,fill:'#56666c','text-anchor':anchor||'start'},gRule,s);
  at(v.x,X1,(x,M)=>{if(x<v.x+W)return;ce('line',{x1:x,y1:v.y+H,x2:x,y2:v.y+H-(M?8:4)*sw,stroke:'#8a979c','stroke-width':sw},gRule);if(M)txt(x+3*sw,v.y+11*sw,lab(x));});
  at(v.y,Z1,(z,M)=>{if(z<v.y+H)return;ce('line',{x1:v.x+W,y1:z,x2:v.x+W-(M?8:4)*sw,y2:z,stroke:'#8a979c','stroke-width':sw},gRule);if(M)txt(v.x+3*sw,z+11*sw,lab(z));});
  ce('rect',{x:v.x,y:v.y,width:W,height:H,fill:'#fff'},gRule);
  txt(v.x+W/2,v.y+12.5*sw,'m','middle');
}
let bgEl=null,bgSrc='';
function bgDraw(g,top){   // l'élément image est gardé d'un dessin à l'autre : l'image n'est pas rechargée à chaque déplacement de la vue
  const b=house.levels[house.cur].bg;if(!b||!b.on||!!b.top!==top)return;
  if(!bgEl)bgEl=ce('image',{});
  if(bgSrc!==b.src){bgEl.setAttribute('href',b.src);bgSrc=b.src;}
  const h=b.w*b.ar;
  [['x',-b.w/2],['y',-h/2],['width',b.w],['height',h],['opacity',b.op],['transform','translate('+b.cx+' '+b.cz+') rotate('+b.rot+')'],['preserveAspectRatio','none'],['pointer-events','none']].forEach(([k,v])=>bgEl.setAttribute(k,v));
  g.appendChild(bgEl);
}
function renderMain(){
  while(gMain.firstChild)gMain.removeChild(gMain.firstChild);
  if(!st.view)return;
  drawGrid();bgDraw(gMain,false);
  const fs=pxm()*13;
  if(house.cur>0)withLevel(house.cur-1,()=>{   // niveau du dessous en filigrane : murs et escaliers, pour s'aligner
    house.walls.forEach(w=>ce('polygon',{points:wallPoly(w),fill:'#b7c2c6','fill-opacity':0.55,stroke:'none','pointer-events':'none'},gMain));
    house.furn.forEach(q=>{const K=FURN_KINDS[q.k];if(!K||K.g!=='Escaliers')return;const c=Math.cos(q.r),s=Math.sin(q.r);
      ce('polygon',{points:[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>[q.x+a*q.w/2*c+b*q.d/2*s,q.z-a*q.w/2*s+b*q.d/2*c].join(',')).join(' '),fill:'none',stroke:'#7a8a90','stroke-width':pxm()*1.6,'stroke-dasharray':pxm()*6+' '+pxm()*4,'pointer-events':'none'},gMain);});
  });
  house.rooms.forEach(r=>{
    const sel=st.sel&&st.sel.k==='r'&&st.sel.id===r.id;
    const p=ce('polygon',{points:r.pts.map(q=>q.join(',')).join(' '),fill:r.c,'fill-opacity':0.85,stroke:sel?'#2f6f73':(r.z?'#59656a':'none'),'stroke-width':pxm()*(sel?2:1.4),'stroke-dasharray':r.z&&!sel?pxm()*7+' '+pxm()*4:'none','data-k':'r','data-id':r.id,style:'cursor:pointer'},gMain);
    const[cx,cz]=roomCenter(r);
    const t=ce('text',{x:cx,y:cz,'text-anchor':'middle','font-size':fs*1.15,fill:'#3b4a50','pointer-events':'none','font-weight':600},gMain,r.n);
    ce('text',{x:cx,y:cz+fs*1.3,'text-anchor':'middle','font-size':fs,fill:'#6a7b81','pointer-events':'none'},gMain,fm(roomArea(r))+' m²');
  });
  house.furn.forEach(q=>furnDraw(q));
  // 1re passe : contours épais ; 2e passe : remplissage par-dessus, ce qui efface les traits aux jonctions
  house.walls.forEach(w=>ce('polygon',{points:wallPoly(w),fill:'#222',stroke:'#222','stroke-width':pxm()*2.4,'stroke-linejoin':'miter','pointer-events':'none'},gMain));
  house.walls.forEach(w=>{
    const sel=st.sel&&st.sel.k==='w'&&st.sel.id===w.id;
    ce('polygon',{points:wallPoly(w),fill:sel?'#2f6f73':'#8d979b',stroke:'none','data-k':'w','data-id':w.id,style:'cursor:pointer'},gMain);
  });
  house.ops.forEach(o=>{
    const w=wallById(o.w);if(!w)return;
    const L=wallLen(w);if(L<0.05)return;
    const sel=st.sel&&st.sel.k==='o'&&st.sel.id===o.id;
    const a=o.d-o.ow/2,b=o.d+o.ow/2,ang=Math.atan2(w.z2-w.z1,w.x2-w.x1)*180/Math.PI;
    const g=ce('g',{transform:`translate(${w.x1} ${w.z1}) rotate(${ang})`,'data-k':'o','data-id':o.id,style:'cursor:ew-resize'},gMain);
    ce('rect',{x:a,y:-w.t/2-0.005,width:o.ow,height:w.t+0.01,fill:'#fff',stroke:sel?'#2f6f73':'none','stroke-width':pxm()*2},g);
    const lw=pxm()*1.2;
    if(o.k==='door'){
      const s=o.fl?-1:1,hx=o.hg?b:a,ox=o.hg?a:b,sweep=((s>0)===!o.hg)?0:1;
      ce('line',{x1:hx,y1:0,x2:hx,y2:s*o.ow,stroke:'#a07a45','stroke-width':lw*1.5},g);
      ce('path',{d:`M${hx} ${s*o.ow}A${o.ow} ${o.ow} 0 0 ${sweep} ${ox} 0`,fill:'none',stroke:'#a07a45','stroke-width':lw,'stroke-dasharray':`${pxm()*4} ${pxm()*3}`},g);
    }else{
      [-w.t/3,0,w.t/3].forEach(y=>ce('line',{x1:a,y1:y,x2:b,y2:y,stroke:'#4f8fb3','stroke-width':lw*(o.k==='french'?1.5:1)},g));
      if(o.k==='french')ce('line',{x1:o.d,y1:-w.t/2,x2:o.d,y2:w.t/2,stroke:'#4f8fb3','stroke-width':lw*1.5},g);
    }
    ce('rect',{x:a,y:-w.t/2-0.01,width:o.ow,height:w.t+0.02,fill:'transparent'},g);
    if(o.n){   // nom : côté opposé à l'ouverture de la porte
      const ux=(w.x2-w.x1)/L,uz=(w.z2-w.z1)/L,sd=o.k==='door'?(o.fl?1:-1):-1,off=(w.t/2+pxm()*10)*sd;
      ce('text',{x:w.x1+ux*o.d-uz*off,y:w.z1+uz*o.d+ux*off,'text-anchor':'middle','dominant-baseline':'middle','font-size':pxm()*12,fill:'#2c5d7a','font-weight':600,stroke:'#fff','stroke-width':pxm()*3,'paint-order':'stroke','pointer-events':'none'},gMain,o.n);
    }
  });
  house.tx.forEach(q=>txtDraw(q));
  if(st.dims)drawDims();
}
// texte libre posé sur le plan : taille en mètres (il grandit avec le zoom, comme le dessin), plusieurs lignes possibles
function txtDraw(q){
  const sel=st.sel&&st.sel.k==='x'&&st.sel.id===q.id,lines=q.s.split('\n');
  const g=ce('g',{transform:`rotate(${q.r||0} ${q.x} ${q.z})`,'data-k':'x','data-id':q.id,style:'cursor:move'},gMain);
  const t=ce('text',{x:q.x,y:q.z-(lines.length-1)*q.h*0.6,'text-anchor':'middle','dominant-baseline':'middle','font-size':q.h,fill:q.c,'font-weight':q.b?700:400,stroke:'#fff','stroke-width':q.h*0.12,'paint-order':'stroke','stroke-linejoin':'round'},g);
  lines.forEach((l,i)=>ce('tspan',{x:q.x,dy:i?q.h*1.2:0},t,l||' '));
  let bb=null;try{bb=t.getBBox();}catch(e){}
  if(bb&&bb.width){const m=q.h*0.15;
    g.insertBefore(ce('rect',{x:bb.x-m,y:bb.y-m,width:bb.width+2*m,height:bb.height+2*m,rx:q.h*0.12,fill:sel?'rgba(47,111,115,.08)':'transparent',stroke:sel?'#2f6f73':'none','stroke-width':pxm()*1.5,'stroke-dasharray':pxm()*5+' '+pxm()*3}),t);}
}
// cotes : longueur de chaque mur écrite le long du mur, côté extérieur de la pièce quand on le connaît
function drawDims(){
  const fs=pxm()*11*PREFS.text,cx=[0,0];let n=0;house.walls.forEach(w=>{cx[0]+=w.x1+w.x2;cx[1]+=w.z1+w.z2;n+=2;});if(n){cx[0]/=n;cx[1]/=n;}
  house.walls.forEach(w=>{
    const L=wallLen(w);if(L<0.2)return;
    const ux=(w.x2-w.x1)/L,uz=(w.z2-w.z1)/L,mx=(w.x1+w.x2)/2,mz=(w.z1+w.z2)/2;
    let nx=-uz,nz=ux;if((mx-cx[0])*nx+(mz-cx[1])*nz<0){nx=-nx;nz=-nz;}   // du côté opposé au centre du plan
    const e0=wallEnd(w,0),e1=wallEnd(w,1),Ld=PREFS.cotes==='int'?L-e0.h-e1.h:PREFS.cotes==='hors'?L+(e0.k==='corner'?e0.h:-e0.h)+(e1.k==='corner'?e1.h:-e1.h):L;   // axe, nu intérieur ou hors tout (réglage Paramètres)
    const off=w.t/2+fs*0.9;let a=Math.atan2(uz,ux)*180/Math.PI;if(a>90.5)a-=180;else if(a<=-89.5)a+=180;
    ce('text',{x:0,y:0,transform:`translate(${mx+nx*off} ${mz+nz*off}) rotate(${a})`,'text-anchor':'middle','dominant-baseline':'middle','font-size':fs,fill:'#24526e','font-weight':600,stroke:'#fff','stroke-width':fs*0.3,'paint-order':'stroke','pointer-events':'none',class:'dim'},gMain,fmu(Ld));
  });
}
// symbole d'un meuble vu de dessus, comme sur un plan d'architecte (repère local : centre au milieu, dos côté -z).
// S : {s couleur du trait, u épaisseur d'un trait fin, f remplissage du corps, d remplissage des parties sombres}
function furnSym(k,w,d,O,g,S){
  const u=S.u,X=-w/2,Y=-d/2,np={'pointer-events':'none'};
  const ln={stroke:S.s,'stroke-width':u,fill:'none'};
  const R=(x,y,ww,hh,a)=>ce('rect',Object.assign({x,y,width:Math.max(0,ww),height:Math.max(0,hh)},ln,np,a||{}),g);
  const E=(cx,cy,rx,ry,a)=>ce('ellipse',Object.assign({cx,cy,rx:Math.max(0,rx),ry:Math.max(0,ry)},ln,np,a||{}),g);
  const Ln=(x1,y1,x2,y2,a)=>ce('line',Object.assign({x1,y1,x2,y2},ln,np,a||{}),g);
  const P=(pts,a)=>ce('polygon',Object.assign({points:pts.map(p=>p.join(',')).join(' ')},ln,np,a||{}),g);
  const dark={fill:S.d,stroke:S.s};
  const body=(a)=>ce('rect',Object.assign({x:X,y:Y,width:w,height:d,rx:Math.min(0.03,w/6,d/6),fill:S.f,stroke:S.s,'stroke-width':u*1.2},a||{}),g);
  const oval=()=>ce('ellipse',{cx:0,cy:0,rx:w/2,ry:d/2,fill:S.f,stroke:S.s,'stroke-width':u*1.2},g);
  const backLine=()=>Ln(X,Y,X+w,Y,{'stroke-width':u*2.6});
  const inset=m=>R(X+m,Y+m,w-2*m,d-2*m,{rx:Math.min(0.02,w/8)});
  const vdiv=(n,y0,y1)=>{for(let i=1;i<n;i++)Ln(X+i*w/n,y0,X+i*w/n,y1);};
  const sofaPart=(x0,y0,ww,dd,n,arms)=>{   // dossier au fond, accoudoirs, coussins d'assise
    const bk=Math.min(0.24,dd*0.28),aw=arms?Math.min(0.15,ww*0.14):0;
    R(x0,y0,ww,bk,dark);
    if(arms){R(x0,y0,aw,dd,dark);R(x0+ww-aw,y0,aw,dd,dark);}
    const iw=ww-2*aw,k=n||Math.max(1,Math.round(iw/0.65)),cw=iw/k;
    for(let i=0;i<k;i++)R(x0+aw+i*cw+0.01,y0+bk+0.01,cw-0.02,dd-bk-0.03,{rx:0.04});
  };
  switch(k){
    case 'sofa':body();sofaPart(X,Y,w,d,0,true);break;
    case 'armchair':body();sofaPart(X,Y,w,d,1,true);break;
    case 'sofal':{   // canapé d'angle : assise le long du fond et méridienne à gauche
      const sd=Math.min(0.95,d*0.6,w*0.5);
      ce('polygon',{points:[[X,Y],[X+w,Y],[X+w,Y+sd],[X+sd,Y+sd],[X+sd,Y+d],[X,Y+d]].map(p=>p.join(',')).join(' '),fill:S.f,stroke:S.s,'stroke-width':u*1.2},g);
      const bk=Math.min(0.24,sd*0.28);
      R(X,Y,w,bk,dark);R(X,Y,bk,d,dark);R(X+w-0.14,Y,0.14,sd,dark);
      const iw=w-bk-0.14,k=Math.max(1,Math.round(iw/0.65)),cw=iw/k;
      for(let i=0;i<k;i++)R(X+bk+i*cw+0.01,Y+bk+0.01,cw-0.02,sd-bk-0.03,{rx:0.04});
      R(X+bk+0.01,Y+sd+0.01,sd-bk-0.02,d-sd-0.03,{rx:0.04});
      break;}
    case 'pouf':ce('rect',{x:X,y:Y,width:w,height:d,rx:Math.min(w,d)*0.3,fill:S.f,stroke:S.s,'stroke-width':u*1.2},g);E(0,0,w*0.12,d*0.12);break;
    case 'coffee':case 'table':case 'bar':case 'island':body();inset(Math.min(0.05,w*0.08,d*0.08));break;
    case 'sidetable':case 'bedside':body();E(0,0,Math.min(w,d)*0.22,Math.min(w,d)*0.22);if(k==='bedside')backLine();break;
    case 'rtable':oval();E(0,0,w/2-Math.min(0.05,w*0.08),d/2-Math.min(0.05,d*0.08));break;
    case 'stool':oval();E(0,0,w*0.3,d*0.3);break;
    case 'tvunit':body();backLine();vdiv(Math.max(2,Math.round(w/0.5)),Y,Y+d);break;
    case 'shelf':case 'showcase':body();backLine();vdiv(Math.max(2,Math.round(w/0.4)),Y,Y+d);if(k==='showcase')Ln(X,Y+d-0.03,X+w,Y+d-0.03);break;
    case 'rug':{ce('rect',{x:X,y:Y,width:w,height:d,fill:S.f,'fill-opacity':S.f==='none'?1:0.6,stroke:S.s,'stroke-width':u*1.2},g);const m=Math.min(0.12,w*0.08,d*0.08);inset(m);
      const n=Math.max(3,Math.round(d/0.08));for(let i=0;i<=n;i++){const y=Y+i*d/n;Ln(X-0.05,y,X,y);Ln(X+w,y,X+w+0.05,y);}break;}
    case 'bed1':case 'bed2':{
      body();R(X,Y,w,0.08,dark);
      const n=w>1.1?2:1,pw=(w-0.12)/n;
      for(let i=0;i<n;i++)R(X+0.06+i*pw+0.04,Y+0.12,pw-0.08,0.3,{rx:0.05,fill:S.f==='none'?'none':'#fff'});
      const fy=Y+0.5;Ln(X+0.03,fy,X+w-0.03,fy);   // bord du drap rabattu
      P([[X+w-0.03,Y+d-0.4],[X+w-0.03,Y+d-0.03],[X+w-0.4,Y+d-0.03]],{fill:S.d});   // coin du drap
      break;}
    case 'wardrobe':body();backLine();Ln(X+0.04,0,X+w-0.04,0);   // tringle
      for(let i=1;i<6;i++){const x=X+i*w/6;Ln(x,-Math.min(0.1,d*0.2),x,Math.min(0.1,d*0.2));}
      vdiv(Math.max(2,Math.round(w/0.5)),Y+d-0.04,Y+d);break;
    case 'dresser':case 'buffet':case 'console':case 'shoes':case 'vanity':
      body();backLine();vdiv(Math.max(2,Math.round(w/0.45)),Y+d*0.55,Y+d);
      if(k==='vanity')E(0,Y+0.07,w*0.25,0.04);break;
    case 'bench':body();for(let i=1;i<4;i++)Ln(X+0.03,Y+i*d/4,X+w-0.03,Y+i*d/4);break;
    case 'chair':{const bk=Math.min(0.08,d*0.18);ce('rect',{x:X,y:Y+bk*0.6,width:w,height:d-bk*0.6,rx:0.04,fill:S.f,stroke:S.s,'stroke-width':u*1.2},g);R(X,Y,w,bk,Object.assign({rx:0.02},dark));break;}
    case 'offchair':{const r=Math.min(w,d)/2;
      for(let i=0;i<5;i++){const a=-Math.PI/2+i*2*Math.PI/5;Ln(0,0,Math.cos(a)*r,Math.sin(a)*r);E(Math.cos(a)*r,Math.sin(a)*r,0.025,0.025);}
      ce('rect',{x:-r*0.7,y:-r*0.55,width:r*1.4,height:r*1.3,rx:r*0.3,fill:S.f,stroke:S.s,'stroke-width':u*1.2},g);
      R(-r*0.75,-r,r*1.5,r*0.35,Object.assign({rx:r*0.15},dark));break;}
    case 'desk':body();backLine();R(X+w-Math.min(0.45,w*0.35),Y,Math.min(0.45,w*0.35),d);break;
    case 'counter':case 'upper':case 'tallcab':body();backLine();Ln(X,Y+d-0.04,X+w,Y+d-0.04);
      if(k==='upper')body({fill:'none','stroke-dasharray':u*4+' '+u*3});
      if(k==='tallcab')R(X+w*0.15,Y+d*0.25,w*0.7,d*0.5);break;
    case 'sink':case 'kitchen':{
      body();backLine();Ln(X,Y+d-0.04,X+w,Y+d-0.04);
      const skx=k==='sink'?0:X+w*(O.sk!=null?O.sk:25)/100,bw=Math.min(0.5,w*(k==='sink'?0.45:0.2)),bd=Math.min(0.4,d*0.65);
      const sx=Math.max(X+bw/2+0.02,Math.min(X+w-bw/2-0.02,skx));
      R(sx-bw/2,-bd/2,bw,bd,{rx:0.05});E(sx,0,0.025,0.025);
      if(k==='kitchen'){const hx=Math.max(X+0.32,Math.min(X+w-0.32,X+w*(O.hb!=null?O.hb:75)/100)),r=Math.min(0.09,d*0.14);
        [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([a,b])=>E(hx+a*0.13,b*0.12,r,r));}
      break;}
    case 'cooker':{body();backLine();const r=Math.min(0.09,w*0.15,d*0.15);[[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([a,b])=>E(a*w*0.22,b*d*0.2,r,r));break;}
    case 'hood':body({fill:'none','stroke-dasharray':u*4+' '+u*3});Ln(X,Y,X+w,Y+d);Ln(X+w,Y,X,Y+d);break;
    case 'fridge':body();backLine();Ln(X,Y+d-0.04,X+w,Y+d-0.04);Ln(X+0.04,Y+0.04,X+w-0.04,Y+d-0.08);break;
    case 'washer':body();backLine();E(0,0.03,Math.min(w,d)*0.32,Math.min(w,d)*0.32);break;
    case 'dishw':body();backLine();inset(Math.min(0.06,w*0.1));Ln(X+0.06,Y+d*0.5,X+w-0.06,Y+d*0.5);break;
    case 'bathtub':{body();const m=Math.min(0.07,w*0.08,d*0.12);ce('rect',{x:X+m,y:Y+m,width:w-2*m,height:d-2*m,rx:Math.min(d,w)*0.3,fill:'none',stroke:S.s,'stroke-width':u,'pointer-events':'none'},g);E(X+w-m-0.12,0,0.025,0.025);break;}
    case 'shower':body();Ln(X,Y,X+w,Y+d);Ln(X+w,Y,X,Y+d);E(0,0,0.03,0.03,{fill:S.f==='none'?'none':'#fff'});break;
    case 'basin':body();backLine();E(0,0.02,w*0.3,d*0.3);E(0,0.02,0.02,0.02);break;
    case 'sink2':body();backLine();[-1,1].forEach(s=>{E(s*w/4,0.02,w*0.17,d*0.3);E(s*w/4,0.02,0.02,0.02);});break;
    case 'wc':case 'bidet':{
      const tk=k==='wc'?Math.min(0.2,d*0.3):0;
      if(tk)ce('rect',{x:X,y:Y,width:w,height:tk,rx:0.02,fill:S.f,stroke:S.s,'stroke-width':u*1.2},g);
      const by=Y+tk,bd=d-tk;ce('ellipse',{cx:0,cy:by+bd/2,rx:w/2*0.92,ry:bd/2,fill:S.f,stroke:S.s,'stroke-width':u*1.2},g);
      E(0,by+bd*0.55,w*0.28,bd*0.3);if(!tk)E(0,Y+0.07,0.02,0.02);break;}
    case 'towelr':case 'radiator':body();for(let i=1;i<Math.max(3,Math.round(w/0.06));i++){const x=X+i*w/Math.max(3,Math.round(w/0.06));Ln(x,Y,x,Y+d,{'stroke-width':u*0.7});}break;
    case 'tv':case 'mirror':case 'painting':body({fill:k==='tv'?(S.f==='none'?S.s:'#1b1b1b'):S.f});break;
    case 'plant':{const r=Math.min(w,d)/2;for(let i=0;i<7;i++){const a=i*2*Math.PI/7,cx=Math.cos(a)*r*0.55,cy=Math.sin(a)*r*0.55;
        ce('ellipse',{cx,cy,rx:r*0.42,ry:r*0.22,transform:`rotate(${a*180/Math.PI} ${cx} ${cy})`,fill:S.f,stroke:S.s,'stroke-width':u},g);}
      E(0,0,r*0.22,r*0.22,{fill:S.d});break;}
    case 'stairs':case 'stairsl':case 'stairsu':case 'stairsh':stairSym(w,d,O,g,S,{R,Ln,E,P});break;
    default:body();backLine();
  }
}
// escalier vu de dessus : marches, palier, flèche de montée (forme selon l'option « Forme »)
function stairSym(w,d,O,g,S,F){
  const X=-w/2,Y=-d/2,sh=O.sh||0,left=O.dr!==1,fw=Math.min((O.sw||90)/100,w/2,d/2),arrow={stroke:S.s,'stroke-width':S.u*1.1};
  ce('rect',{x:X,y:Y,width:w,height:d,fill:S.f,stroke:S.s,'stroke-width':S.u*1.2},g);
  const steps=(x0,y0,x1,y1,n,vert)=>{for(let i=1;i<n;i++){const t=i/n;if(vert){const y=y0+(y1-y0)*t;F.Ln(x0,y,x1,y);}else{const x=x0+(x1-x0)*t;F.Ln(x,y0,x,y1);}}};
  if(sh===3){   // hélicoïdal : marches rayonnantes autour du noyau
    const r=Math.min(w,d)/2;ce('circle',{cx:0,cy:0,r,fill:S.f,stroke:S.s,'stroke-width':S.u*1.2},g);F.E(0,0,r*0.12,r*0.12,{fill:S.d});
    for(let i=0;i<14;i++){const a=i*2*Math.PI/16-Math.PI/2;F.Ln(Math.cos(a)*r*0.12,Math.sin(a)*r*0.12,Math.cos(a)*r,Math.sin(a)*r);}
    return;
  }
  if(sh===0){steps(X,Y+d,X+w,Y,Math.max(3,Math.round(d/0.25)),true);F.Ln(0,Y+d-0.1,0,Y+0.15,arrow);F.P([[0,Y+0.08],[-0.06,Y+0.2],[0.06,Y+0.2]],{fill:S.s});return;}
  // quart tournant : volée le long d'un côté puis palier et volée au fond ; demi-tournant : deux volées côte à côte
  const xa=left?X:X+w-fw;
  if(sh===1){
    F.R(xa,Y,fw,fw);   // palier
    steps(xa,Y+d,xa+fw,Y+fw,Math.max(3,Math.round((d-fw)/0.25)),true);
    const xb0=left?X+fw:X,xb1=left?X+w:X+w-fw;F.R(xb0,Y,xb1-xb0,fw,{fill:'none'});steps(xb0,Y,xb1,Y+fw,Math.max(2,Math.round((w-fw)/0.25)),false);
    const cx=xa+fw/2;F.Ln(cx,Y+d-0.1,cx,Y+fw/2,arrow);F.Ln(cx,Y+fw/2,left?X+w-0.15:X+0.15,Y+fw/2,arrow);
  }else{
    F.R(X,Y,w,fw);   // palier au fond
    const xb=left?X+w-fw:X;
    steps(xa,Y+d,xa+fw,Y+fw,Math.max(3,Math.round((d-fw)/0.25)),true);steps(xb,Y+fw,xb+fw,Y+d,Math.max(3,Math.round((d-fw)/0.25)),true);
    const c1=xa+fw/2,c2=xb+fw/2;F.Ln(c1,Y+d-0.1,c1,Y+fw/2,arrow);F.Ln(c1,Y+fw/2,c2,Y+fw/2,arrow);F.Ln(c2,Y+fw/2,c2,Y+d-0.2,arrow);
  }
}
// meuble vu de dessus : symbole du meuble et nom
function furnDraw(q){
  const sel=st.sel&&st.sel.k==='f'&&st.sel.id===q.id,pm=pxm(),K=FURN_KINDS[q.k];
  const g=ce('g',{transform:`translate(${q.x} ${q.z}) rotate(${-q.r*180/Math.PI})`,'data-k':'f','data-id':q.id,style:'cursor:'+(lockedIds.has(q.id)?'not-allowed':'move')},gMain);
  const att={fill:q.c,'fill-opacity':q.k==='rug'?0.6:0.92,stroke:sel?'#2f6f73':'#59656a','stroke-width':pm*(sel?2.4:1.2)};
  if(K.li){   // luminaire : symbole selon le type, jaune quand il est allumé
    const on=q.on!==false;att.fill=on?'#ffe9a8':'#ffffff';att['fill-opacity']=1;
    if(q.k==='spots'){
      ce('rect',Object.assign({x:-q.w/2,y:-q.d/2,width:q.w,height:q.d,rx:0.02,'stroke-dasharray':pm*5+' '+pm*3},att,{fill:'none'}),g);
      const nx=Math.max(1,Math.round(q.w/0.8)),nz=Math.max(1,Math.round(q.d/0.8));
      for(let i=0;i<nx;i++)for(let j=0;j<nz;j++)ce('circle',{cx:-q.w/2+(i+0.5)*q.w/nx,cy:-q.d/2+(j+0.5)*q.d/nz,r:0.07,fill:att.fill,stroke:att.stroke,'stroke-width':att['stroke-width']},g);
    }else if(q.k==='wlamp')ce('rect',Object.assign({x:-q.w/2,y:-q.d/2,width:q.w,height:q.d},att),g);
    else{
      ce('ellipse',Object.assign({cx:0,cy:0,rx:q.w/2,ry:q.d/2},att),g);
      const r=Math.min(q.w,q.d)/2;
      for(let a=0;a<4;a++){const t=a*Math.PI/2+Math.PI/4;ce('line',{x1:Math.cos(t)*r*0.35,y1:Math.sin(t)*r*0.35,x2:Math.cos(t)*r*0.85,y2:Math.sin(t)*r*0.85,stroke:att.stroke,'stroke-width':pm*1,'pointer-events':'none'},g);}
    }
  }else furnSym(q.k,q.w,q.d,furnOpts(q),g,{s:att.stroke,u:pm*(sel?1.6:1),f:q.c,d:'rgba(0,0,0,.16)'});
  const fs=pm*11,nm=furnName(q),ext=Math.abs(Math.cos(q.r))*q.w+Math.abs(Math.sin(q.r))*q.d;
  if(nm.length*fs*0.55<ext*0.95)ce('text',{x:q.x,y:q.z,'text-anchor':'middle','dominant-baseline':'middle','font-size':fs,fill:'#222','pointer-events':'none',stroke:'#fff','stroke-width':fs*0.25,'paint-order':'stroke'},gMain,nm);
}
function lenLabel(g,x1,z1,x2,z2){
  const L=Math.hypot(x2-x1,z2-z1);if(L<0.02)return;
  const fs=pxm()*13*PREFS.text,mx=(x1+x2)/2,mz=(z1+z2)/2;
  const t=ce('text',{x:mx,y:mz-fs*0.7,'text-anchor':'middle','font-size':fs,fill:'#b0261e','font-weight':600,stroke:'#fff','stroke-width':fs*0.3,'paint-order':'stroke','pointer-events':'none'},g,fmu(L));
}
// sous la longueur d'un segment : droit (vert) ou penché de combien (orange), mis à jour pendant le geste
function tiltLabel(x1,z1,x2,z2){
  const L=Math.hypot(x2-x1,z2-z1);if(L<0.05)return;const t=wallTilt({x1,z1,x2,z2}),fs=pxm()*11.5*PREFS.text;if(t.dev>=20)return;
  ce('text',{x:(x1+x2)/2,y:(z1+z2)/2+fs*1.5,'text-anchor':'middle','font-size':fs,fill:t.dev<0.01?'#2c7a3f':'#c25a00','font-weight':600,stroke:'#fff','stroke-width':fs*0.3,'paint-order':'stroke','pointer-events':'none'},gOver,tiltTxt(t,L));
}
// étiquette écrite le long d'un mur, côté intérieur du plan (les cotes générales sont de l'autre côté) : longueur et droiture
function planCenter(){const c=[0,0];let n=0;house.walls.forEach(w=>{c[0]+=w.x1+w.x2;c[1]+=w.z1+w.z2;n+=2;});return n?[c[0]/n,c[1]/n]:c;}
function wallBadge(x1,z1,x2,z2,o){
  const L=Math.hypot(x2-x1,z2-z1);if(L<0.05)return;
  const t=wallTilt({x1,z1,x2,z2}),fs=pxm()*(o.len?12:11)*PREFS.text,ux=(x2-x1)/L,uz=(z2-z1)/L,mx=(x1+x2)/2,mz=(z1+z2)/2,c=planCenter();
  let nx=-uz,nz=ux;if((mx-c[0])*nx+(mz-c[1])*nz>0){nx=-nx;nz=-nz;}
  const off=(o.t||0.1)/2+fs*0.95;let a=Math.atan2(uz,ux)*180/Math.PI;if(a>90.5)a-=180;else if(a<=-89.5)a+=180;
  const tx=ce('text',{x:0,y:0,transform:`translate(${mx+nx*off} ${mz+nz*off}) rotate(${a})`,'text-anchor':'middle','dominant-baseline':'middle','font-size':fs,'font-weight':600,stroke:'#fff','stroke-width':fs*0.32,'paint-order':'stroke','pointer-events':'none'},gOver);
  if(o.len)ce('tspan',{fill:'#b0261e'},tx,fmu(L)+(t.dev<20?'   ':''));
  if(t.dev<20)ce('tspan',{fill:t.dev<0.01?'#2c7a3f':'#c25a00'},tx,t.dev<0.01?(t.hz?'horizontal ✓':'vertical ✓'):'penché de '+fm(Math.round(t.dev*100)/100)+'°');
}
// murs qui partent d'un point (angle commun ou bout posé)
const wallsAt=p=>house.walls.filter(w=>near([w.x1,w.z1],p)||near([w.x2,w.z2],p));
function renderOver(){
  while(gOver.firstChild)gOver.removeChild(gOver.firstChild);
  if(!st.view)return;
  const sw=pxm(),hr=sw*6;
  bgDraw(gOver,true);
  if(st.tool==='calib'&&st.calib){   // mise à l'échelle : les deux points de référence
    const pts=st.calib.concat(st.calib.length===1&&st.mouse?[st.mouse]:[]);
    if(pts.length>=2){ce('line',{x1:pts[0][0],y1:pts[0][1],x2:pts[1][0],y2:pts[1][1],stroke:'#d2541d','stroke-width':sw*2,'stroke-dasharray':sw*6+' '+sw*4},gOver);lenLabel(gOver,pts[0][0],pts[0][1],pts[1][0],pts[1][1]);}
    st.calib.forEach(p=>ce('circle',{cx:p[0],cy:p[1],r:hr*0.8,fill:'#d2541d',stroke:'#fff','stroke-width':sw*2},gOver));
  }
  if(st.tool==='measure'&&st.meas){
    const pts=st.meas.concat(st.meas.length===1&&st.mouse?[st.mouse]:[]);
    if(pts.length>=2){ce('line',{x1:pts[0][0],y1:pts[0][1],x2:pts[1][0],y2:pts[1][1],stroke:'#1f6fb5','stroke-width':sw*2},gOver);lenLabel(gOver,pts[0][0],pts[0][1],pts[1][0],pts[1][1]);}
    st.meas.forEach(p=>ce('circle',{cx:p[0],cy:p[1],r:hr*0.8,fill:'#1f6fb5',stroke:'#fff','stroke-width':sw*2},gOver));
  }
  if(st.det&&st.det.res){
    st.det.res.walls.forEach(w=>ce('polygon',{points:wallPoly(w),fill:'rgba(230,110,20,.55)',stroke:'#d2541d','stroke-width':sw*1.2,'pointer-events':'none'},gOver));
    if(st.det.ops)st.det.res.ops.forEach(o=>{const w=st.det.res.walls[o.w],L=Math.hypot(w.x2-w.x1,w.z2-w.z1)||1,ang=Math.atan2(w.z2-w.z1,w.x2-w.x1)*180/Math.PI;
      ce('rect',{x:o.d-o.ow/2,y:-w.t/2-0.01,width:o.ow,height:w.t+0.02,fill:o.k==='door'?'#7fd18b':'#7fb8e6',stroke:'#2b3a40','stroke-width':sw,transform:'translate('+w.x1+' '+w.z1+') rotate('+ang+')','pointer-events':'none'},gOver);});
  }
  const sel=selObj();
  // murs touchés : ceux du point tiré et du coin visé (pendant le geste), sinon les voisins du mur sélectionné
  const dg=st.drag&&st.drag.mode==='vtx'?st.drag:null,shown=new Set();
  if(dg){
    const ws=wallsAt([dg.ox,dg.oz]);if(dg.join)wallsAt(dg.join.v).forEach(w=>{if(!ws.includes(w))ws.push(w);});
    ws.forEach(w=>{shown.add(w);wallBadge(w.x1,w.z1,w.x2,w.z2,{len:true,t:w.t});});
    if(dg.join){const[a,b]=[dg.join.v,dg.join.q];ce('line',{x1:a[0],y1:a[1],x2:b[0],y2:b[1],stroke:'#2c7a3f','stroke-width':sw*2,'stroke-dasharray':sw*3+' '+sw*2,'pointer-events':'none'},gOver);
      ce('circle',{cx:b[0],cy:b[1],r:hr*0.7,fill:'none',stroke:'#2c7a3f','stroke-width':sw*2,'pointer-events':'none'},gOver);}
  }
  if(sel&&st.sel.k==='w'){
    if(!shown.has(sel))wallBadge(sel.x1,sel.z1,sel.x2,sel.z2,{len:true,t:sel.t});
    if(!dg)[[sel.x1,sel.z1],[sel.x2,sel.z2]].forEach(p=>wallsAt(p).forEach(w=>{if(w!==sel&&!shown.has(w)){shown.add(w);wallBadge(w.x1,w.z1,w.x2,w.z2,{t:w.t});}}));
    [[sel.x1,sel.z1,1],[sel.x2,sel.z2,2]].forEach(([x,z,n])=>ce('circle',{cx:x,cy:z,r:hr,fill:'#fff',stroke:'#2f6f73','stroke-width':sw*2,'data-h':n,'data-id':sel.id,style:'cursor:move'},gOver));
  }
  if(sel&&st.sel.k==='r'){
    sel.pts.forEach((p,i)=>{ce('circle',{cx:p[0],cy:p[1],r:hr,fill:'#fff',stroke:'#2f6f73','stroke-width':sw*2,'data-hr':sel.id,'data-i':i,style:'cursor:move'},gOver);
      const q=sel.pts[(i+1)%sel.pts.length];lenLabel(gOver,p[0],p[1],q[0],q[1]);});
  }
  if(sel&&st.sel.k==='f'){   // poignée de rotation au-delà du dos du meuble
    const hy=-(sel.d/2+0.3),g=ce('g',{transform:`translate(${sel.x} ${sel.z}) rotate(${-sel.r*180/Math.PI})`},gOver);
    ce('line',{x1:0,y1:-sel.d/2,x2:0,y2:hy,stroke:'#2f6f73','stroke-width':sw*1.5,'pointer-events':'none'},g);
    ce('circle',{cx:0,cy:hy,r:hr,fill:'#fff',stroke:'#2f6f73','stroke-width':sw*2,'data-fr':sel.id,style:'cursor:grab'},g);
  }
  const d=st.draft,m=st.mouse;
  if(d&&d.type==='poly'){
    const pts=d.pts.concat(m?[m]:[]);
    if(pts.length>=2)ce('polyline',{points:pts.map(p=>p.join(',')).join(' '),fill:d.room?'rgba(47,111,115,.12)':'none',stroke:'#2f6f73','stroke-width':sw*2,'stroke-dasharray':`${sw*6} ${sw*4}`},gOver);
    for(let i=0;i+1<pts.length;i++)lenLabel(gOver,pts[i][0],pts[i][1],pts[i+1][0],pts[i+1][1]);
    if(pts.length>=2){const n=pts.length;tiltLabel(pts[n-2][0],pts[n-2][1],pts[n-1][0],pts[n-1][1]);}
    d.pts.forEach((p,i)=>ce('circle',{cx:p[0],cy:p[1],r:hr*(i===0&&d.room&&d.pts.length>=3?1.4:0.9),fill:i===0?'#2f6f73':'#fff',stroke:'#2f6f73','stroke-width':sw*2},gOver));
  }else if(d&&d.type==='rect'&&m){
    const x0=Math.min(d.a[0],m[0]),z0=Math.min(d.a[1],m[1]),w=Math.abs(m[0]-d.a[0]),h=Math.abs(m[1]-d.a[1]);
    ce('rect',{x:x0,y:z0,width:w,height:h,fill:'rgba(47,111,115,.12)',stroke:'#2f6f73','stroke-width':sw*2,'stroke-dasharray':`${sw*6} ${sw*4}`},gOver);
    lenLabel(gOver,x0,z0,x0+w,z0);lenLabel(gOver,x0+w,z0,x0+w,z0+h);
  }else if(m&&['door','window','french'].includes(st.tool)){
    const h=wallAt(m[0],m[1],0.3);
    if(h){const k=KINDS[st.tool],ow=Math.min(k.ow,h.L-0.1),w=h.w,ang=Math.atan2(w.z2-w.z1,w.x2-w.x1)*180/Math.PI,t=Math.min(h.L-ow/2-0.02,Math.max(ow/2+0.02,h.t));
      ce('rect',{x:t-ow/2,y:-w.t/2,width:ow,height:w.t,fill:'rgba(47,111,115,.5)',transform:`translate(${w.x1} ${w.z1}) rotate(${ang})`},gOver);}
  }else if(m&&st.tool.startsWith('furn:')){
    const K=FURN_KINDS[st.tool.slice(5)];if(K)ce('rect',{x:m[0]-K.w/2,y:m[1]-K.d/2,width:K.w,height:K.d,fill:'rgba(47,111,115,.25)',stroke:'#2f6f73','stroke-width':sw*2,'stroke-dasharray':`${sw*6} ${sw*4}`},gOver);
  }else if(m&&st.tool!=='select'){ce('circle',{cx:m[0],cy:m[1],r:hr*0.7,fill:'none',stroke:'#2f6f73','stroke-width':sw*2},gOver);}
}
/* ---- colonne de gauche : rail d'icônes, menus volants (pièces, zones, ouvertures, plan importé) et tiroir des meubles ---- */
let flyEl=null;
function closeFly(){if(flyEl){flyEl.remove();flyEl=null;}}
function setTool(key){st.tool=key;st.draft=null;st.calib=null;st.meas=null;st.pdf=null;st.det=null;if(key!=='select')st.sel=null;render();}
function startDetect(){st.tool='select';st.sel=null;st.calib=null;st.meas=null;st.det={minT:8,hollow:false,ops:true,clear:false,res:null,busy:false,err:''};detRun();}
const iconSvg=p=>'<svg viewBox="0 0 24 24"><path d="'+p+'"/></svg>';
const TOOL_ICON={select:'M5 3l12 9-5 1-3 5z',measure:'M3 17h18M3 13v8M21 13v8M8 17v-3M13 17v-3M18 17v-3',rect:'M4 6h16v12H4z',room:'M4 18V7l6-3 10 4v10z',wall:'M3 19L21 5',zrect:'M4 6h16v12H4z',zone:'M4 18V7l6-3 10 4v10z',
  door:'M6 21V4h12v17M6 4l9 3v14',window:'M4 6h16v12H4zM12 6v12M4 12h16',french:'M5 21V3h14v18M12 3v18M5 14h14',calib:'M3 17h18M3 13v8M21 13v8M8 17v-3M13 17v-3M18 17v-3',
  bgmove:'M12 3v18M3 12h18M12 3l-3 3M12 3l3 3M12 21l-3-3M12 21l3-3M3 12l3-3M3 12l3 3M21 12l-3-3M21 12l-3 3',import:'M4 5h16v14H4zM4 15l5-5 4 4 3-3 4 4',detect:'M4 4h16v16H4zM4 12h8M12 4v16M16 12h4',
  furn:'M4 12v5h16v-5M6 12V9a2 2 0 012-2h8a2 2 0 012 2v3M4 12a2 2 0 014 0M16 12a2 2 0 014 0',text:'M5 6V4h14v2M12 4v16M9 20h6'};
const TOOL_NAME={select:'Sélection',measure:'Mesurer',rect:'Pièce rectangulaire',room:'Pièce (contour libre)',wall:'Mur',zrect:'Zone rectangulaire (sans mur)',zone:'Zone libre (sans mur)',calib:'Mise à l\u2019échelle',bgmove:'Déplacer l\u2019image',door:'Porte',window:'Fenêtre',french:'Porte-fenêtre',text:'Texte'};
function openMenu(btn,title,items){
  const same=flyEl&&flyEl.dataset.owner===title;closeFly();if(same)return;
  const m=he('div',{class:'rpop','data-owner':title},ov);flyEl=m;
  he('div',{class:'mh'},m,title);
  items.forEach(it=>{
    const b=he('button',{type:'button','data-t':it.k,'aria-pressed':String(!!it.on)},m);b.innerHTML=iconSvg(TOOL_ICON[it.k]);b.appendChild(document.createTextNode(it.l));
    b.addEventListener('click',()=>{closeFly();if(it.fn)it.fn();else setTool(it.k);});
  });
  const r=btn.getBoundingClientRect();m.style.left=(r.right+6)+'px';m.style.top=Math.max(4,Math.min(r.top,innerHeight-m.offsetHeight-8))+'px';
}
const normTxt=s=>String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
// vignette d'un meuble : son symbole vu de dessus, en traits
function furnThumb(k){
  const K=FURN_KINDS[k],w=Math.max(K.w,0.12),d=Math.max(K.d,0.12),m=Math.max(w,d)*0.08+0.06,vw=w+2*m,vh=d+2*m;
  const sv=ce('svg',{viewBox:`${-vw/2} ${-vh/2} ${vw} ${vh}`}),px=Math.max(vw/44,vh/32);   // px : taille d'un pixel de la vignette
  const O={};(K.opts||[]).forEach(o=>{O[o.k]=o.def;});
  if(K.li){const r=Math.min(w,d)/2;ce('circle',{cx:0,cy:0,r,fill:'none',stroke:'currentColor','stroke-width':px*1.3},sv);
    if(k!=='spots')for(let a=0;a<4;a++){const t=a*Math.PI/2+Math.PI/4;ce('line',{x1:Math.cos(t)*r*0.35,y1:Math.sin(t)*r*0.35,x2:Math.cos(t)*r*0.85,y2:Math.sin(t)*r*0.85,stroke:'currentColor','stroke-width':px},sv);}}
  else furnSym(k,w,d,O,sv,{s:'currentColor',u:px,f:'none',d:'currentColor'});
  return sv;
}
function openFurn(){
  const same=flyEl&&flyEl.dataset.owner==='Meubles';closeFly();if(same)return;
  const d=he('div',{class:'fdrawer','data-owner':'Meubles'},body);flyEl=d;
  const hd=he('header',{},d);hd.innerHTML=iconSvg(TOOL_ICON.furn).replace('<svg','<svg style="width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:1.7"');hd.appendChild(document.createTextNode('Meubles'));
  he('button',{type:'button',title:'Fermer','aria-label':'Fermer'},hd,'✕').addEventListener('click',closeFly);
  const q=he('input',{type:'text',placeholder:'Rechercher un meuble (lit, table, évier…)','aria-label':'Rechercher un meuble'},he('div',{class:'srch'},d));
  const list=he('div',{class:'flist'},d);
  const fill=()=>{
    list.textContent='';const f=normTxt(q.value.trim());let n=0;
    FURN_GROUPS.forEach(g=>{
      const ks=Object.keys(FURN_KINDS).filter(k=>FURN_KINDS[k].g===g&&(!f||normTxt(FURN_KINDS[k].n).includes(f)||normTxt(g).includes(f)));
      if(!ks.length)return;n+=ks.length;he('div',{class:'fg'},list,g);const gr=he('div',{class:'fgrid'},list);
      ks.forEach(k=>{
        const K=FURN_KINDS[k],b=he('button',{class:'fitem',type:'button','aria-pressed':String(st.tool==='furn:'+k),'data-furn':k,title:K.n+' ('+Math.round(K.w*100)+' × '+Math.round(K.d*100)+' cm)'},gr);
        b.appendChild(furnThumb(k));
        b.appendChild(document.createTextNode(K.n));
        b.addEventListener('click',()=>{closeFly();st.tool='furn:'+k;st.draft=null;st.sel=null;render();});
      });
    });
    if(!n)he('div',{class:'none'},list,'Aucun meuble ne correspond.');
  };
  q.addEventListener('input',fill);fill();q.focus();
}
document.addEventListener('pointerdown',e=>{if(flyEl&&!(e.target.closest&&e.target.closest('.rpop,.fdrawer,#hOv .tools')))closeFly();},true);
/* ---- fenêtre d'information : erreurs d'import, cotes illisibles, murs créés… (bouton Fermer) ---- */
/* ---- barre de progression : import d'un plan, lecture du texte, détection des murs et ouvertures ---- */
let progEl=null;
function prog(label,p){   // p : 0 à 1, ou null si la durée est inconnue
  if(!progEl){
    progEl=document.createElement('div');progEl.className='progbar';progEl.setAttribute('role','progressbar');progEl.setAttribute('aria-valuemin','0');progEl.setAttribute('aria-valuemax','100');
    progEl.innerHTML='<div class="pt"><span></span><b></b></div><div class="pb"><i></i></div>';document.body.appendChild(progEl);
  }
  const t=progEl.querySelector('.pt span'),b=progEl.querySelector('.pt b'),bar=progEl.querySelector('.pb i');
  t.textContent=label;
  if(p===null||p===undefined){progEl.classList.add('ind');b.textContent='';bar.style.width='';progEl.removeAttribute('aria-valuenow');}
  else{p=Math.max(0,Math.min(1,p));progEl.classList.remove('ind');b.textContent=Math.round(p*100)+' %';bar.style.width=(p*100)+'%';progEl.setAttribute('aria-valuenow',String(Math.round(p*100)));}
}
function progEnd(){if(progEl){progEl.remove();progEl=null;}}
const progTick=()=>new Promise(r=>setTimeout(r,25));   // laisse le navigateur redessiner la barre
const PROGRESS=/^Lecture des cotes/;
let noticeEl=null;
function closeNotice(){if(noticeEl){noticeEl.remove();noticeEl=null;}st.msg='';if(st.note&&!PROGRESS.test(st.note))st.note='';renderSide();}
function showNotice(){
  const items=[];
  if(st.msg)items.push([st.msg,true]);
  if(st.note&&!PROGRESS.test(st.note))items.push([st.note,false]);
  if(!items.length){if(noticeEl){noticeEl.remove();noticeEl=null;}return;}
  const key=JSON.stringify(items);
  if(noticeEl&&noticeEl.dataset.key===key)return;
  if(noticeEl)noticeEl.remove();
  const err=items.some(i=>i[1]);
  noticeEl=he('div',{class:'hnotice',role:'alertdialog','aria-modal':'true','aria-label':'Information'},ov);noticeEl.dataset.key=key;
  const card=he('div',{class:'card'+(err?' err':'')},noticeEl);
  he('h3',{},card,err?'Attention':'Information');
  items.forEach(i=>he('p',{},card,i[0]));
  const b=he('button',{class:'hb pri',type:'button','data-a':'close'},he('div',{class:'row'},card),'Fermer');
  b.addEventListener('click',closeNotice);b.focus();
}
function renderTools(){
  closeFly();tools.textContent='';
  const bgc=house.levels[house.cur].bg,T=st.tool;
  const rb=(label,icon,o)=>{
    const keys=o.keys||[o.k],on=o.on!==undefined?o.on:keys.includes(T);
    const b=he('button',{class:'rb',type:'button',title:o.title||label,'aria-pressed':String(!!on),'data-t':o.k||o.m,'data-keys':keys.join(' ')},tools);
    b.innerHTML=iconSvg(TOOL_ICON[icon]);b.appendChild(document.createTextNode(label));
    if(o.m){const tri=he('span',{class:'tri'},b,'▶');b.addEventListener('click',()=>o.m(b));}
    else b.addEventListener('click',()=>setTool(o.k));
    return b;
  };
  const items=(arr)=>arr.map(([k,l])=>({k,l,on:T===k}));
  rb('Choisir','select',{k:'select',title:'Sélectionner / modifier'});
  rb('Mesurer','measure',{k:'measure',title:'Mesurer une distance'});
  he('hr',{},tools);
  rb('Mur','wall',{k:'wall',title:'Tracer un mur seul'});
  rb('Pièces','rect',{k:'rooms',keys:['rect','room'],m:b=>openMenu(b,'Pièces',items([['rect','Pièce rectangulaire'],['room','Pièce (contour libre)']])),title:'Tracer une pièce'});
  rb('Zones','zrect',{k:'zones',keys:['zrect','zone'],m:b=>openMenu(b,'Zones sans mur',items([['zrect','Zone rectangulaire'],['zone','Zone libre']])),title:'Zones sans mur'});
  he('hr',{},tools);
  rb('Ouvertures','door',{k:'open',keys:['door','window','french'],m:b=>openMenu(b,'Poser sur un mur',items([['door','Porte'],['window','Fenêtre'],['french','Porte-fenêtre']])),title:'Poser une porte ou une fenêtre sur un mur'});
  rb('Meubles','furn',{k:'furn',on:T.startsWith('furn:'),m:()=>openFurn(),title:'Catalogue de meubles'});
  rb('Texte','text',{k:'text',title:'Écrire un texte sur le plan (nom, remarque, mesure…)'});
  he('hr',{},tools);
  rb('Plan importé','import',{k:'plan',keys:['calib','bgmove','import','detect'],on:T==='calib'||T==='bgmove'||!!st.det||!!st.pdf,title:'Image ou PDF de plan à décalquer',m:b=>openMenu(b,'Plan importé',[
    {k:'import',l:bgc?'Remplacer l\u2019image ou le PDF…':'Importer une image ou un PDF…',fn:()=>bgFile.click()}].concat(bgc?[
    {k:'detect',l:'Détecter les murs',fn:startDetect,on:!!st.det},{k:'calib',l:'Mettre à l\u2019échelle (2 points)',on:T==='calib'},{k:'bgmove',l:'Déplacer l\u2019image',on:T==='bgmove'}]:[]))});
  const hints={select:'Clique un mur, une porte, une pièce ou un meuble pour le modifier ; glisse un meuble pour le déplacer ; glisse les poignées pour changer la forme. Clic droit : menu.',
    rect:'Glisse sur le plan pour dessiner une pièce rectangulaire, puis règle ses dimensions à droite.',
    room:'Clique chaque angle de la pièce. Clique le premier point ou appuie sur Entrée pour fermer ; Retour arrière efface le dernier point ; Échap annule.',
    zrect:'Glisse sur le plan pour délimiter une zone sans mur (cuisine ouverte, coin repas…) : un sol, un nom, une surface, mais aucune cloison.',
    zone:'Clique chaque angle de la zone sans mur. Clique le premier point ou appuie sur Entrée pour fermer ; Échap annule.',
    wall:'Clique pour poser chaque extrémité du mur ; double-clic ou Échap pour finir.',
    measure:'Clique deux points (sur l\u2019image, un mur, un meuble…) : la distance s\u2019affiche à droite. Un nouveau clic recommence ; Échap pour quitter.',
    calib:'Clique deux points de l\u2019image dont tu connais la distance réelle (un mur coté, une porte…), puis saisis cette distance à droite.',
    bgmove:'Glisse l\u2019image pour la placer sous le plan (rotation et taille à droite).',
    text:'Clique sur le plan à l\u2019endroit du texte, puis écris-le dans la colonne de droite.',
    door:'Clique sur un mur pour poser une porte.',window:'Clique sur un mur pour poser une fenêtre.',french:'Clique sur un mur pour poser une porte-fenêtre.'};
  // aide de l'outil actif, en bas à gauche du plan
  hintBar.textContent='';
  const K=T.startsWith('furn:')?FURN_KINDS[T.slice(5)]:null,nm=K?K.n:TOOL_NAME[T];
  if(nm)he('b',{},hintBar,nm);
  const tx=hints[T]||(K?'Clique sur le plan pour poser le meuble (Maj : en poser plusieurs). Il se colle contre les murs ; Alt : sans aimantation.':'');
  if(tx)hintBar.appendChild(document.createTextNode((nm?' — ':'')+tx));
}
function renderSide(){
  side.textContent='';
  const o=selObj();
  {const sk=o?JSON.stringify(st.sel):'';if(sk!==st.selKey){st.selKey=sk;if(o)st.tab='sel';}}
  const sideTabs=()=>{
    const bar=he('div',{class:'stabs',role:'tablist'},side);
    [['sel','Sélection'],['plan','Plan'],['niv','Niveaux']].forEach(([k,l])=>{
      const b=he('button',{type:'button',role:'tab','data-tab':k,'aria-selected':String((st.tab||'sel')===k)},bar,l);
      b.addEventListener('click',()=>{st.tab=k;renderSide();});
    });
  };
  const num=(parent,label,val,min,max,step,set)=>{
    const w=he('div',{},parent);he('label',{class:'l'},w,label);
    const i=he('input',{type:'number',min,max,step,value:val},w);
    i.addEventListener('change',()=>{if(i.value===''||!isFinite(+i.value))return;set(Math.min(max,Math.max(min,+i.value)));commit();});
    return i;
  };
  if(!o&&st.det){   // détection des murs de l'image : réglages, résultat, validation
    const D=st.det,bg0=house.levels[house.cur].bg;
    he('h3',{},side,'Détecter les murs');
    if(bg0&&!bg0.cal)he('p',{class:'hint',style:'color:#a63a2e'},side,'L\u2019image n\u2019a pas encore été mise à l\u2019échelle : les murs auront de fausses dimensions. Annule, puis utilise « Mettre à l\u2019échelle (2 points) ».');
    he('p',{class:'hint'},side,'Les traits épais et longs deviennent des murs (en orange) ; les cotes, textes et meubles, plus fins, sont ignorés. Les murs sont reliés à leurs axes et les vides de 30 cm à 3 m deviennent des portes ou fenêtres.');
    const nrow=he('div',{},side);he('label',{class:'l'},nrow,'Épaisseur minimale d\u2019un mur sur le plan (cm)');
    const ti=he('input',{type:'number',min:3,max:40,step:1,value:D.minT},nrow);ti.addEventListener('change',()=>{D.minT=Math.min(40,Math.max(3,+ti.value||8));detRun();});
    const chk=(txt,key,onch)=>{const l=he('label',{class:'l',style:'display:flex;gap:8px;align-items:center'},side),c=he('input',{type:'checkbox'},l);c.checked=!!D[key];he('span',{},l,txt);c.addEventListener('change',()=>{D[key]=c.checked;onch();});};
    {const l=he('label',{class:'l',style:'display:flex;gap:8px;align-items:center'},side),c=he('input',{type:'checkbox'},l);c.checked=mlOn(D);he('span',{},l,'Détection par modèle appris (recommandé)');c.addEventListener('change',()=>{D.ml=c.checked;detRun();});}
    if(mlOn(D)&&mlErr)he('p',{class:'hint',style:'color:#a63a2e'},side,'Modèle appris indisponible ('+mlErr+') : détection classique utilisée.');
    if(D.res&&mlOn(D)&&!mlErr)he('p',{class:'hint'},side,D.usedMl?'Lecture du plan par le modèle appris.':'Lecture classique (plus fiable sur ce plan que le modèle appris).');
    chk('Murs dessinés en double trait ou hachurés','hollow',detRun);
    chk('Créer les portes et fenêtres dans les vides','ops',()=>renderOver());
    if(house.walls.length||house.rooms.length)chk('Effacer d\u2019abord les murs et pièces de ce niveau','clear',()=>{});
    if(D.busy)he('p',{class:'hint'},side,'Analyse en cours…');
    else if(D.err)he('p',{class:'hint',style:'color:#a63a2e'},side,D.err);
    else if(D.res){const tot=D.res.walls.reduce((s,w)=>s+Math.hypot(w.x2-w.x1,w.z2-w.z1),0);he('p',{style:'font-weight:600;margin:8px 0'},side,D.res.walls.length+' mur(s), '+fm(tot)+' m au total'+(D.ops?', '+D.res.ops.length+' ouverture(s)':'')+'.');if(!D.res.walls.length)he('p',{class:'hint'},side,'Aucun mur trouvé : essaie une épaisseur minimale plus petite, ou coche « double trait ».');}
    const row=he('div',{style:'margin-top:10px;display:flex;gap:6px;flex-wrap:wrap'},side);
    const ok=he('button',{class:'hb pri',type:'button'},row,'Créer les murs');ok.disabled=!D.res||!D.res.walls.length||D.busy;ok.addEventListener('click',detCreate);
    const no=he('button',{class:'hb',type:'button'},row,'Annuler');no.addEventListener('click',()=>{st.det=null;render();});
    return;
  }
  if(!o&&st.pdf){   // PDF de plusieurs pages : choix de la page à importer
    const P=st.pdf;
    he('h3',{},side,'Importer un PDF');
    he('p',{class:'hint'},side,P.name+' — '+P.n+' pages. Choisis la page du plan.');
    const pi=he('input',{type:'number',min:1,max:P.n,step:1,value:P.page},side);
    pi.addEventListener('change',()=>{P.page=Math.min(P.n,Math.max(1,Math.round(+pi.value)||1));render();});
    const cvs=he('canvas',{style:'width:100%;border:1px solid #c4cdd1;margin-top:8px;background:#fff'},side);
    pdfPageCanvas(P.doc,P.page,280).then(c=>{if(st.pdf!==P||!cvs.isConnected)return;cvs.width=c.width;cvs.height=c.height;cvs.getContext('2d').drawImage(c,0,0);}).catch(()=>{});
    const row=he('div',{style:'margin-top:10px;display:flex;gap:6px'},side);
    const ok=he('button',{class:'hb pri',type:'button'},row,'Importer la page '+P.page);ok.addEventListener('click',()=>pdfImport(P.doc,P.page));
    const no=he('button',{class:'hb',type:'button'},row,'Annuler');no.addEventListener('click',()=>{st.pdf=null;render();});
    return;
  }
  if(!o&&st.tool==='measure'){
    he('h3',{},side,'Mesurer');
    if(st.meas&&st.meas.length===2){
      const[A,B]=st.meas,d=Math.hypot(B[0]-A[0],B[1]-A[1]);
      he('p',{style:'font-size:22px;font-weight:700;margin:6px 0'},side,fm(d)+' m');
      he('p',{class:'hint'},side,Math.round(d*100)+' cm — écart horizontal '+Math.round(Math.abs(B[0]-A[0])*100)+' cm, vertical '+Math.round(Math.abs(B[1]-A[1])*100)+' cm.');
      he('p',{class:'hint'},side,'Compare avec la cote écrite sur le plan : un écart important signale une mauvaise mise à l\u2019échelle.');
    }else he('p',{class:'hint'},side,st.meas&&st.meas.length===1?'Clique le deuxième point.':'Clique le premier point.');
    return;
  }
  if(!o&&st.tool==='calib'&&st.calib&&st.calib.length===2){   // distance réelle entre les deux points cliqués
    const[A,B]=st.calib,meas=Math.hypot(B[0]-A[0],B[1]-A[1]);
    he('h3',{},side,'Mise à l\u2019échelle');
    he('p',{class:'hint'},side,'Distance mesurée actuellement : '+fm(meas)+' m.');
    he('label',{class:'l'},side,'Distance réelle entre les deux points (cm)');
    const di=he('input',{type:'number',min:10,max:50000,step:1,placeholder:'ex. 404'},side);
    const go=()=>{
      const real=parseFloat(di.value)/100;if(!isFinite(real)||real<=0||meas<1e-6)return;
      const b=house.levels[house.cur].bg;if(!b)return;
      const k=real/meas;b.w=Math.min(300,b.w*k);b.cx=A[0]+(b.cx-A[0])*k;b.cz=A[1]+(b.cz-A[1])*k;b.cal=1;   // l'image grandit autour du premier point
      st.calib=null;st.tool='select';commit();detAuto();   // les murs de l'image sont ensuite détectés automatiquement
    };
    di.addEventListener('change',go);   // Entrée ou sortie du champ
    const row=he('div',{style:'margin-top:10px;display:flex;gap:6px'},side);
    const ok=he('button',{class:'hb pri',type:'button'},row,'Appliquer et détecter les murs');ok.addEventListener('click',go);
    const rs=he('button',{class:'hb',type:'button'},row,'Recommencer');rs.addEventListener('click',()=>{st.calib=null;render();});
    setTimeout(()=>di.focus(),0);
    return;
  }
  sideTabs();
  const TAB=st.tab||'sel';
  if(!o&&st.tool==='calib'&&TAB==='sel'){   // mise à l'échelle : premier ou deuxième point à cliquer (l'onglet Plan reste accessible : largeur de l'image)
    if(st.note&&PROGRESS.test(st.note))he('p',{class:'hint',style:'color:#1f6b3a;font-weight:600'},side,st.note);
    he('h3',{style:'margin-top:2px'},side,'Mise à l’échelle');
    he('p',{style:'font-weight:600;margin:6px 0'},side,st.calib&&st.calib.length===1?'Clique le deuxième point de la cote.':'Clique le premier point d’une cote connue (un mur coté, une porte…).');
    he('p',{class:'hint'},side,'Pour déplacer le plan, fais-le glisser ; pour zoomer, utilise la molette. Ça ne pose pas de point.');
    const row=he('div',{style:'margin-top:10px;display:flex;gap:6px'},side);
    if(st.calib&&st.calib.length){const rs=he('button',{class:'hb',type:'button'},row,'Recommencer');rs.addEventListener('click',()=>{st.calib=null;render();});}
    const no=he('button',{class:'hb',type:'button'},row,'Plus tard');no.addEventListener('click',()=>setTool('select'));
    return;
  }
  if(!o||TAB!=='sel'){   // rien de sélectionné, ou onglet Plan / Niveaux demandé
    if(st.note&&PROGRESS.test(st.note))he('p',{class:'hint',style:'color:#1f6b3a;font-weight:600'},side,st.note);   // progression : s'efface seule ; les autres messages sont dans la fenêtre d'information
    {const b=house.levels[house.cur].bg;   // image pas encore à l'échelle : on peut y revenir à tout moment (après avoir déplacé le plan, changé d'outil…)
      if(b&&!b.cal&&st.tool!=='calib'&&!(st.note&&PROGRESS.test(st.note))){
        const box=he('div',{class:'calbox',style:'border:1px solid var(--danger,#b4533c);background:var(--surface-2,#f1f3f4);border-radius:8px;padding:8px 10px;margin:4px 0 10px'},side);
        he('p',{class:'hint',style:'color:var(--danger,#b4533c);margin:0 0 6px'},box,'L’image de plan n’est pas encore à l’échelle : les murs auraient de fausses dimensions.');
        const cb=he('button',{class:'hb pri',type:'button'},box,'Mettre à l’échelle (2 points)');cb.addEventListener('click',()=>{st.tab='sel';setTool('calib');});
      }}
    const summary=house.rooms.length?house.rooms.length+' pièce(s), '+house.walls.length+' mur(s), '+house.ops.length+' ouverture(s).':'Plan vide : commence par « Pièce rectangulaire » ou « Pièce (contour libre) ».';
    if(TAB==='sel'){
      he('h3',{style:'margin-top:2px'},side,'Sélection');
      he('p',{class:'hint'},side,'Aucun élément sélectionné. Clique un mur, une porte, une pièce ou un meuble pour le modifier.');
      he('p',{class:'hint'},side,summary);
      return;
    }
    if(TAB==='plan'){
    he('h3',{style:'margin-top:2px'},side,'Plan');
    he('p',{class:'hint'},side,summary);
    {
      const b=house.levels[house.cur].bg;
      if(b){
        he('h3',{style:'margin-top:14px'},side,'Image de plan'+(house.levels.length>1?' — '+house.levels[house.cur].n:''));
        const vl=he('label',{class:'l',style:'display:flex;gap:8px;align-items:center'},side),vc=he('input',{type:'checkbox'},vl);vc.checked=b.on;he('span',{},vl,'Afficher l\u2019image');
        vc.addEventListener('change',()=>{b.on=vc.checked;commit();});
        he('label',{class:'l'},side,'Opacité : '+Math.round(b.op*100)+' %');
        const ro=he('input',{type:'range',min:5,max:100,step:5,value:Math.round(b.op*100),style:'width:100%'},side);
        ro.addEventListener('input',()=>{b.op=ro.value/100;ro.previousSibling.textContent='Opacité : '+ro.value+' %';renderMain();renderOver();});
        ro.addEventListener('change',()=>{save2();});
        he('label',{class:'l'},side,'Position par rapport aux pièces');
        const ps=he('select',{},side);[['1','Au-dessus (transparente)'],['0','Sous les pièces']].forEach(([v,t])=>{const op=he('option',{value:v},ps,t);if(String(+b.top)===v)op.selected=true;});
        ps.addEventListener('change',()=>{b.top=ps.value==='1';commit();});
        const rw=he('div',{class:'two'},side);
        num(rw,'Largeur (cm)',Math.round(b.w*100),50,30000,10,v=>{b.w=v/100;b.cal=1;});
        num(rw,'Rotation (°)',Math.round(b.rot*10)/10,-180,180,1,v=>{b.rot=v;});
        const rm=he('button',{class:'hb danger',type:'button',style:'margin-top:8px'},side,'Retirer l\u2019image');
        rm.addEventListener('click',()=>{if(!window.confirm('Retirer l\u2019image de plan de « '+house.levels[house.cur].n+' » ? Les murs et pièces dessinés restent.'))return;delete house.levels[house.cur].bg;st.det=null;if(st.tool==='calib'||st.tool==='bgmove')st.tool='select';commit();});
        he('p',{class:'hint'},side,'L\u2019image sert de modèle à décalquer : elle n\u2019apparaît pas dans la vue 3D.');
      }
    }
    if(!house.levels[house.cur].bg)he('p',{class:'hint'},side,'Aucune image de plan. Utilise « Plan importé » dans la colonne de gauche pour en importer une (image ou PDF).');
    return;
    }
    he('h3',{style:'margin-top:2px'},side,'Niveaux');
    house.levels.forEach((L,i)=>{
      const card=he('div',{class:'lvcard'+(i===house.cur?' on':''),style:'border-left:5px solid '+lvCol(i)},side);
      const nm=he('input',{type:'text',maxlength:40,value:L.n,'aria-label':'Nom du niveau'},card);
      nm.addEventListener('change',()=>{L.n=nm.value.trim().slice(0,40)||('Étage '+i);window.lvRefresh();render();save2();});
      he('small',{},card,'altitude '+Math.round(elevOf(i)*100)+' cm'+(i===house.cur?' · niveau affiché':''));
      he('label',{class:'l'},card,'Hauteur sous plafond (cm)');
      const ci=he('input',{type:'number',min:200,max:500,step:5,value:Math.round(L.ceil*100)},card);
      ci.addEventListener('change',()=>{const v=parseFloat(ci.value);if(!isFinite(v))return;lvSetCeil(i,Math.min(5,Math.max(2,v/100)));houseApply(false);furnSync();commit();});
      const ac=he('div',{class:'acts'},card);
      if(i!==house.cur){const b=he('button',{class:'hb',type:'button'},ac,'Afficher');b.addEventListener('click',()=>lvGo(i));}
      if(house.levels.length>1){const b=he('button',{class:'hb danger',type:'button'},ac,'Supprimer');b.addEventListener('click',()=>lvDel(i));}
    });
    const la=he('div',{style:'display:flex;gap:6px;flex-wrap:wrap'},side);
    [['Ajouter un étage vide',false],['Ajouter un étage (copie des murs)',true]].forEach(([t,cp])=>{const b=he('button',{class:'hb',type:'button'},la,t);b.disabled=house.levels.length>=6;b.addEventListener('click',()=>lvAdd(cp));});
    he('p',{class:'hint'},side,'La hauteur sous plafond d\u2019un niveau entraîne les murs qui l\u2019atteignaient : ils rejoignent toujours le plancher du dessus. Chaque mur ou chaque pièce peut ensuite avoir sa hauteur. Les murs sont tracés sur leur axe.');
    return;
  }
  if(st.sel.k==='w'){
    const L=wallLen(o);
    he('h3',{},side,'Mur');
    num(side,'Longueur (cm)',Math.round(L*100),10,3000,1,v=>{const k=v/100/(L||1);moveVertex(o.x2,o.z2,r3(o.x1+(o.x2-o.x1)*k),r3(o.z1+(o.z2-o.z1)*k));});
    const row=he('div',{class:'two'},side);
    num(row,'Hauteur (cm)',Math.round(o.h*100),50,600,5,v=>{o.h=v/100;});
    num(row,'Épaisseur (cm)',Math.round(o.t*100),3,60,1,v=>{o.t=v/100;});
    {const t=wallTilt(o);he('p',{class:'hint',style:'margin:6px 0 0;color:'+(t.dev<0.01?'#2c7a3f':'#c25a00')},side,'Orientation : '+tiltTxt(t,L));}
    {const e0=wallEnd(o,0),e1=wallEnd(o,1),cm=v=>Math.round(v*100)+' cm';
      const inn=L-e0.h-e1.h,out=L+(e0.k==='corner'?e0.h:-e0.h)+(e1.k==='corner'?e1.h:-e1.h);   // à un angle, l'extérieur dépasse ; contre un mur traversant, non
      he('h3',{},side,'Cotes');
      const t=he('div',{class:'cotes'},side);
      const li=(a,b)=>{he('span',{},t,a);he('b',{},t,b);};
      li('Sur l\u2019axe',cm(L));
      li('Nu intérieur (entre les murs voisins)',cm(inn));
      if(Math.abs(out-inn)>0.005)li('Hors tout',cm(out));
      li('Épaisseur × hauteur',Math.round(o.t*100)+' × '+Math.round(o.h*100)+' cm');
      const ops=house.ops.filter(q=>q.w===o.id);
      if(ops.length)li('Ouvertures',ops.length+' ('+ops.map(q=>Math.round(q.ow*100)).join(', ')+' cm de large)');
    }
    {const t=wallTilt(o);if(t.dev<0.01){   // mur droit : sa position (axe) se règle au centimètre, les deux bouts se déplacent ensemble
      const hz=t.hz,v=hz?(o.z1+o.z2)/2:(o.x1+o.x2)/2;
      num(side,hz?'Position Z de l\u2019axe (cm)':'Position X de l\u2019axe (cm)',Math.round(v*100),-100000,100000,1,nv=>{
        const dlt=nv/100-v,a=[o.x1,o.z1],b=[o.x2,o.z2];
        moveVertex(a[0],a[1],r3(a[0]+(hz?0:dlt)),r3(a[1]+(hz?dlt:0)));moveVertex(b[0],b[1],r3(b[0]+(hz?0:dlt)),r3(b[1]+(hz?dlt:0)));autoRooms();});
    }}
    const ang=Math.atan2(o.z2-o.z1,o.x2-o.x1)*180/Math.PI,hz=Math.abs(Math.sin(ang*Math.PI/180))<Math.abs(Math.cos(ang*Math.PI/180)),dev=hz?Math.abs(o.z2-o.z1):Math.abs(o.x2-o.x1);
    if(wallTilt(o).dev>=0.01&&dev<L*0.36){   // presque droit : un clic le rend horizontal (ou vertical)
      const s=he('button',{class:'hb',type:'button',style:'margin-top:10px',title:'Le second bout se place à la hauteur du premier ; s’il touche un autre mur, il glisse le long de ce mur.'},side,'Redresser le mur ('+(hz?'horizontal':'vertical')+')');
      s.addEventListener('click',()=>{
        const p=[o.x2,o.z2];let q=hz?[o.x2,o.z1]:[o.x1,o.z2];
        house.walls.forEach(w=>{   // bout posé sur un autre mur (jonction en T) : il reste sur ce mur
          if(w===o||near([w.x1,w.z1],p)||near([w.x2,w.z2],p))return;
          const Lw=wallLen(w);if(Lw<0.05)return;const ux=(w.x2-w.x1)/Lw,uz=(w.z2-w.z1)/Lw,px=p[0]-w.x1,pz=p[1]-w.z1,t=px*ux+pz*uz;
          if(t<=0||t>=Lw||Math.abs(-px*uz+pz*ux)>0.02)return;
          if(hz&&Math.abs(uz)>0.05){const k=(o.z1-w.z1)/uz;q=[w.x1+ux*k,o.z1];}
          else if(!hz&&Math.abs(ux)>0.05){const k=(o.x1-w.x1)/ux;q=[o.x1,w.z1+uz*k];}
        });
        moveVertex(p[0],p[1],r3(q[0]),r3(q[1]));autoRooms();commit();
      });
    }
    const b=he('div',{style:'margin-top:10px;display:flex;gap:6px;flex-wrap:wrap'},side);
    ['door','window','french'].forEach(k=>{const x=he('button',{class:'hb',type:'button'},b,'+ '+KINDS[k].n);x.addEventListener('click',()=>{const q=addOp(k,o,L/2);if(q){st.sel={k:'o',id:q.id};commit();}});});
  }else if(st.sel.k==='f'){
    const it=furnItem(o.id),K=FURN_KINDS[o.k],Lm=K.lim;
    he('h3',{},side,K.n);
    he('label',{class:'l'},side,'Nom');
    const nm=he('input',{type:'text',maxlength:40,value:o.n||'',placeholder:K.n},side);
    const upd=()=>{if(!it)return;it.obj.position.set(o.x,0,o.z);it.obj.rotation.y=o.r;furnBuild(it);furnClamp(it);furnPull();};
    nm.addEventListener('change',()=>{o.n=nm.value.trim().slice(0,40);upd();commit();});
    const row=he('div',{class:'two'},side),stp=K.h<0.1?1:5;
    num(row,'Largeur (cm)',cmv(o.w),Math.round(Lm[0]*100),Math.round(Lm[1]*100),5,v=>{o.w=v/100;upd();});
    num(row,'Profondeur (cm)',cmv(o.d),Math.round(Lm[2]*100),Math.round(Lm[3]*100),5,v=>{o.d=v/100;upd();});
    num(row,'Hauteur (cm)',cmv(o.h),Math.round(Lm[4]*100),Math.round(Lm[5]*100),stp,v=>{o.h=v/100;upd();});
    num(row,'Rotation (°)',Math.round(((o.r*180/Math.PI)%360+360)%360),0,359,15,v=>{o.r=v*Math.PI/180;upd();});
    if(!K.ceil)num(row,'Hauteur de pose (cm)',cmv(o.y||0),0,280,5,v=>{o.y=v/100;upd();});
    num(row,'Position X (cm)',cmv(o.x),-5000,5000,5,v=>{o.x=v/100;upd();});
    num(row,'Position Z (cm)',cmv(o.z),-5000,5000,5,v=>{o.z=v/100;upd();});
    {// distance libre jusqu'au mur le plus proche de chaque côté (contour du meuble, même tourné), modifiable
      const c=Math.abs(Math.cos(o.r)),sn=Math.abs(Math.sin(o.r)),ex=c*o.w/2+sn*o.d/2,ez=sn*o.w/2+c*o.d/2;
      const dirs=[['gauche',-1,0],['droite',1,0],['haut',0,-1],['bas',0,1]].map(([n,dx,dz])=>({n,dx,dz,g:wallGap(o.x+dx*ex,o.z+dz*ez,dx,dz)})).filter(d=>d.g!==null);
      if(dirs.length){
        he('h3',{},side,'Cotes');
        const r2=he('div',{class:'two'},side);
        dirs.forEach(d=>num(r2,'Au mur '+SIDE_DE[d.n]+' (cm)',Math.round(d.g*100),0,5000,1,v=>{const m=v/100-d.g;o.x-=d.dx*m;o.z-=d.dz*m;upd();}));
      }
    }
    if(K.opts){
      he('h3',{},side,'Options');
      const O=furnOpts(o);
      let brow=null;   // les cases à cocher voisines se placent côte à côte
      K.opts.forEach(d=>{
        if(!optShow(d,O))return;
        if(d.t!=='bool')brow=null;
        if(d.t==='sel'){
          const lb=he('label',{class:'l'},side,d.label),sl=he('select',{},lb);
          d.ch.forEach((c,i)=>{const op=he('option',{value:String(i)},sl,c);if(i===O[d.k])op.selected=true;});
          sl.addEventListener('change',()=>{(o.o=o.o||{})[d.k]=+sl.value;upd();commit();});
        }else if(d.t==='bool'){
          if(!brow)brow=he('div',{class:'two'},side);
          const lb=he('label',{class:'l',style:'display:flex;gap:8px;align-items:center'},brow),cb=he('input',{type:'checkbox'},lb);
          cb.checked=!!O[d.k];he('span',{},lb,d.label);
          cb.addEventListener('change',()=>{(o.o=o.o||{})[d.k]=cb.checked;upd();commit();});
        }else num(side,d.label+(d.u?' ('+d.u+')':''),O[d.k],d.min,d.max,d.step,v=>{(o.o=o.o||{})[d.k]=v;upd();});
      });
    }
    if(K.li){
      he('h3',{},side,'Éclairage');
      const lr=he('div',{class:'two'},side);
      const ob=he('button',{class:'hb'+(o.on!==false?' pri':''),type:'button'},lr,o.on!==false?'Allumé':'Éteint');ob.addEventListener('click',()=>{o.on=o.on===false;upd();commit();});
      num(lr,'Intensité (%)',o.i||100,5,100,5,v=>{o.i=v;upd();});
      he('label',{class:'l'},side,'Teinte');
      const ts=he('select',{},side);[[0,'Chaude'],[1,'Neutre'],[2,'Froide']].forEach(([v,t])=>{const op=he('option',{value:v},ts,t);if((o.lt||0)===v)op.selected=true;});
      ts.addEventListener('change',()=>{o.lt=+ts.value;upd();commit();});
    }
    he('label',{class:'l'},side,K.l1);
    const c1=he('input',{type:'color',value:o.c},side);c1.addEventListener('change',()=>{o.c=c1.value;upd();commit();});
    he('label',{class:'l'},side,K.l2);
    const c2=he('input',{type:'color',value:o.c2},side);c2.addEventListener('change',()=>{o.c2=c2.value;upd();commit();});
    const bb=he('div',{style:'margin-top:10px;display:flex;gap:6px;flex-wrap:wrap'},side);
    const b1=he('button',{class:'hb',type:'button'},bb,'Pivoter de 90°');b1.addEventListener('click',()=>furnRot(it,90));
    const b2=he('button',{class:'hb',type:'button'},bb,'Dupliquer');b2.addEventListener('click',()=>furnCopy(it));
    he('p',{class:'hint'},side,'Le trait épais du contour marque le dos du meuble. Glisse la poignée ronde pour le faire pivoter.');
  }else if(st.sel.k==='o'){
    const w=wallById(o.w),L=w?wallLen(w):1;
    he('h3',{},side,KINDS[o.k].n);
    he('label',{class:'l'},side,'Nom (affiché sur le plan)');
    const nm=he('input',{type:'text',maxlength:40,value:o.n||'',placeholder:'ex. '+KINDS[o.k].n+' du salon'},side);
    nm.addEventListener('change',()=>{o.n=nm.value.trim();commit();});
    he('label',{class:'l'},side,'Type');
    const sel=he('select',{},side);Object.keys(KINDS).forEach(k=>{const op=he('option',{value:k},sel,KINDS[k].n);if(k===o.k)op.selected=true;});
    sel.addEventListener('change',()=>{o.k=sel.value;const k=KINDS[o.k];o.ow=Math.min(k.ow,L-0.1);o.oh=Math.min(k.oh,(w?w.h:2.5)-k.sill-0.05);o.sill=k.sill;clampOps();commit();});
    if(o.k==='door'){
      he('label',{class:'l'},side,'Sens d\u2019ouverture');
      const sb=he('div',{style:'display:flex;gap:6px;flex-wrap:wrap'},side);
      const b1=he('button',{class:'hb',type:'button'},sb,'⇅ Ouvrir de l\u2019autre côté');b1.addEventListener('click',()=>{o.fl=o.fl?0:1;commit();});
      const b2=he('button',{class:'hb',type:'button'},sb,'⇄ Charnière de l\u2019autre côté');b2.addEventListener('click',()=>{o.hg=o.hg?0:1;commit();});
    }
    const row=he('div',{class:'two'},side);
    num(row,'Largeur (cm)',Math.round(o.ow*100),30,500,5,v=>{o.ow=v/100;clampOps();});
    num(row,'Hauteur (cm)',Math.round(o.oh*100),30,300,5,v=>{o.oh=v/100;});
    num(row,'Allège (cm du sol)',Math.round(o.sill*100),0,250,5,v=>{o.sill=v/100;});
    num(row,'Position (cm du début)',Math.round(o.d*100),0,Math.round(L*100),5,v=>{o.d=v/100;clampOps();});
    if(w){   // écarts de chaque côté jusqu'au mur voisin (nu du mur), modifiables
      he('h3',{},side,'Cotes');
      const r2=he('div',{class:'two'},side);
      [0,1].forEach(end=>{
        const e=wallEnd(w,end),g=(end?L-o.d-o.ow/2:o.d-o.ow/2)-e.h;
        const sd=wallEndSide(w,end),lab=(e.k==='free'?'Jusqu\u2019au bout du mur, à '+sd:'Jusqu\u2019au mur '+SIDE_DE[sd])+' (cm)';
        num(r2,lab,Math.round(g*100),0,Math.round(L*100),1,v=>{const off=v/100+e.h+o.ow/2;o.d=end?L-off:off;clampOps();});
      });
      he('p',{class:'hint',style:'margin:4px 0 0'},side,'Ouverture '+Math.round(o.ow*100)+' × '+Math.round(o.oh*100)+' cm, à '+Math.round(o.sill*100)+' cm du sol (haut à '+Math.round((o.sill+o.oh)*100)+' cm).');
    }
  }else if(st.sel.k==='x'){
    he('h3',{},side,'Texte');
    he('label',{class:'l'},side,'Texte (Entrée : nouvelle ligne)');
    const ta=he('textarea',{rows:3,maxlength:300,style:'width:100%;box-sizing:border-box;font:inherit;resize:vertical'},side);ta.value=o.s;
    ta.addEventListener('input',()=>{if(ta.value.trim()){o.s=ta.value;renderMain();}});
    ta.addEventListener('change',()=>{if(ta.value.trim())o.s=ta.value.slice(0,300);else ta.value=o.s;commit();});
    if(st.focus){st.focus=false;setTimeout(()=>{ta.focus();ta.select();},0);}
    const row=he('div',{class:'two'},side);
    num(row,'Taille des lettres (cm)',Math.round(o.h*100),5,200,5,v=>{o.h=v/100;});
    num(row,'Rotation (°)',Math.round(o.r||0),0,359,15,v=>{o.r=v;});
    he('label',{class:'l'},side,'Couleur');
    const c=he('input',{type:'color',value:o.c},side);c.addEventListener('change',()=>{o.c=c.value;commit();});
    const lb=he('label',{class:'l',style:'display:flex;gap:8px;align-items:center'},side),cb=he('input',{type:'checkbox'},lb);cb.checked=!!o.b;he('span',{},lb,'Gras');
    cb.addEventListener('change',()=>{o.b=cb.checked;commit();});
    he('p',{class:'hint'},side,'Glisse le texte sur le plan pour le déplacer. Il apparaît sur le plan 2D, pas dans la vue 3D.');
  }else{
    he('h3',{},side,o.z?'Zone (sans mur)':'Pièce');
    he('label',{class:'l'},side,'Nom');
    const n=he('input',{type:'text',maxlength:40,value:o.n},side);
    n.addEventListener('change',()=>{o.n=n.value.trim()||(o.z?'Zone':'Pièce');commit();});
    if(st.focus){st.focus=false;setTimeout(()=>{n.focus();n.select();},0);}
    he('label',{class:'l'},side,'Couleur du sol');
    const c=he('input',{type:'color',value:o.c},side);
    c.addEventListener('change',()=>{o.c=c.value;commit();});
    he('label',{class:'l'},side,'Revêtement du sol');
    const fsl=he('select',{},side);[['plain','Uni'],['wood','Parquet'],['tile','Carrelage']].forEach(([v,t])=>{const op=he('option',{value:v},fsl,t);if((o.f||'plain')===v)op.selected=true;});
    fsl.addEventListener('change',()=>{o.f=fsl.value;commit();});
    if(!o.z)he('label',{class:'l'},side,'Couleur des murs');
    const wcl=he('input',{type:'color',value:o.wc||'#f2eee6'},side);
    wcl.addEventListener('change',()=>{o.wc=wcl.value;commit();});if(o.z)wcl.remove();
    // pièce rectangulaire : dimensions réglables
    const xs=[...new Set(o.pts.map(p=>p[0]))],zs=[...new Set(o.pts.map(p=>p[1]))];
    if(o.pts.length===4&&xs.length===2&&zs.length===2){
      const x0=Math.min(...xs),x1=Math.max(...xs),z0=Math.min(...zs),z1=Math.max(...zs);
      const row=he('div',{class:'two'},side);
      num(row,'Largeur (cm)',Math.round((x1-x0)*100),50,3000,5,v=>{moveSide('x',x1,r3(x0+v/100));});
      num(row,'Profondeur (cm)',Math.round((z1-z0)*100),50,3000,5,v=>{moveSide('z',z1,r3(z0+v/100));});
    }
    const wh=house.walls.filter(w=>w.rm.includes(o.id));
    if(!o.z)num(side,'Hauteur des murs de la pièce (cm)',wh.length?Math.round(wh[0].h*100):Math.round(house.ceil*100),50,600,5,v=>{wh.forEach(w=>{w.h=v/100;});});
    he('p',{class:'hint'},side,'Surface : '+fm(roomArea(o))+' m² · périmètre : '+fm(Math.round(o.pts.reduce((a,p,i)=>{const q=o.pts[(i+1)%o.pts.length];return a+Math.hypot(q[0]-p[0],q[1]-p[1]);},0)*100)/100)+' m');
  }
  const del=he('button',{class:'hb danger',type:'button',style:'margin-top:12px'},side,'Supprimer');
  del.addEventListener('click',deleteSel);
}
function furnRot(it,deg){if(!it)return;it.obj.rotation.y+=deg*Math.PI/180;furnClamp(it);furnPull();commit();}
function furnCopy(it){if(!it)return;const n=furnDup(it);if(n){st.sel={k:'f',id:n.id};commit();}}
// déplace le côté d'une pièce rectangulaire (axe 'x' ou 'z') de l'ancienne valeur vers la nouvelle
function moveSide(ax,from,to){
  const o=selObj(),i=ax==='x'?0:1,olds=o.pts.filter(p=>Math.abs(p[i]-from)<1e-6).map(p=>p.slice());
  olds.forEach(p=>{const nx=ax==='x'?to:p[0],nz=ax==='z'?to:p[1];moveVertex(p[0],p[1],nx,nz);});
}

/* ---- vue ---- */
function fit(){
  const b=houseBounds(),r=cv.getBoundingClientRect();
  let x0=b.x0-1,x1=b.x1+1,z0=b.z0-1,z1=b.z1+1;
  if(!house.walls.length&&!house.rooms.length){x0=-1;x1=7;z0=-1;z1=6;}
  st.view={x:x0,y:z0,w:x1-x0,h:z1-z0};
  const ar=(r.width||800)/(r.height||600);
  if(st.view.w/st.view.h<ar){const nw=st.view.h*ar;st.view.x-=(nw-st.view.w)/2;st.view.w=nw;}else{const nh=st.view.w/ar;st.view.y-=(nh-st.view.h)/2;st.view.h=nh;}
  applyView();render();
}
function applyView(){const v=st.view;svg.setAttribute('viewBox',`${v.x} ${v.y} ${v.w} ${v.h}`);}
svg.addEventListener('wheel',e=>{
  e.preventDefault();if(!st.view)return;closeCtx();
  const[x,z]=pt(e),f=e.deltaY>0?1.15:1/1.15,v=st.view;
  v.x=x-(x-v.x)*f;v.y=z-(z-v.y)*f;v.w*=f;v.h*=f;applyView();renderMain();renderOver();
},{passive:false});

/* ---- interactions ---- */
function finishPoly(){
  const d=st.draft;if(!d||d.type!=='poly')return;
  if(d.room){
    if(d.pts.length>=3){const r=addRoom(d.pts,null,d.zone);if(r){st.sel={k:'r',id:r.id};st.focus=true;}}
    st.draft=null;st.tool='select';commit();
  }else{
    st.draft=null;st.tool='select';commit();
  }
}
svg.addEventListener('pointerdown',e=>{
  closeCtx();
  if(e.button===2)return;
  const tg=e.target,hfr=tg.closest&&tg.closest('[data-fr]'),hit=tg.closest&&tg.closest('[data-k]'),hdl=tg.closest&&tg.closest('[data-h]'),hrm=tg.closest&&tg.closest('[data-hr]');
  const startPan=()=>{st.drag={mode:'pan',sx:e.clientX,sy:e.clientY,v:Object.assign({},st.view)};try{svg.setPointerCapture(e.pointerId);}catch(err){}};
  if(e.button===1){startPan();return;}
  const tool=st.tool;
  if(tool==='select'){
    if(hdl){const w=wallById(hdl.dataset.id),n=hdl.dataset.h==='1';st.drag={mode:'vtx',ox:n?w.x1:w.x2,oz:n?w.z1:w.z2,from:n?[w.x2,w.z2]:[w.x1,w.z1],moved:false};svg.setPointerCapture(e.pointerId);return;}
    if(hrm){const r=house.rooms.find(q=>q.id===hrm.dataset.hr),p=r.pts[+hrm.dataset.i];st.drag={mode:'vtx',ox:p[0],oz:p[1],moved:false};svg.setPointerCapture(e.pointerId);return;}
    if(hfr){const it=furnItem(hfr.dataset.fr);if(it&&!lockedIds.has(it.id)){st.drag={mode:'frot',it,moved:false};svg.setPointerCapture(e.pointerId);}return;}
    if(hit){
      st.sel={k:hit.dataset.k,id:hit.dataset.id};
      if(st.sel.k==='f'){const it=furnItem(st.sel.id);if(it&&!lockedIds.has(it.id)){const[x,z]=pt(e);st.drag={mode:'furn',it,dx:it.f.x-x,dz:it.f.z-z,moved:false};svg.setPointerCapture(e.pointerId);}}
      if(st.sel.k==='o'){const o=selObj();st.drag={mode:'op',o,moved:false};svg.setPointerCapture(e.pointerId);}
      if(st.sel.k==='x'){const o=selObj();if(o){const[x,z]=pt(e);st.drag={mode:'txt',o,dx:o.x-x,dz:o.z-z,moved:false};svg.setPointerCapture(e.pointerId);}}
      render();return;
    }
    st.sel=null;render();startPan();return;
  }
  if(tool.startsWith('furn:')){   // pose d'un meuble
    let[x,z]=pt(e);const grid=st.snap&&!e.altKey;if(grid){x=Math.round(x/SN())*SN();z=Math.round(z/SN())*SN();}
    const it=furnAdd(tool.slice(5),{x,z});
    if(it){furnClamp(it);if(grid){furnSnap(it);furnClamp(it);}furnPull();st.sel={k:'f',id:it.id};if(!e.shiftKey)st.tool='select';commit();}
    return;
  }
  if(tool==='text'){   // nouveau texte, à écrire tout de suite dans la colonne de droite
    let[x,z]=pt(e);if(st.snap&&!e.altKey){x=Math.round(x/SN())*SN();z=Math.round(z/SN())*SN();}
    const q={id:houseId(),s:'Texte',x:r3(x),z:r3(z),h:0.15,c:'#1f2a2e',r:0,b:false};house.tx.push(q);
    st.sel={k:'x',id:q.id};st.tool='select';st.focus=true;commit();return;
  }
  if(tool==='bgmove'){const b=house.levels[house.cur].bg;if(b){const q=pt(e);st.drag={mode:'bg',b,px:q[0],pz:q[1],cx:b.cx,cz:b.cz,moved:false};svg.setPointerCapture(e.pointerId);}return;}
  // Mesurer, Mise à l'échelle : un clic pose un point ; glisser déplace le plan sans poser de point (voir endDrag)
  if(tool==='measure'||tool==='calib'){const q=pt(e);startPan();st.drag.pick=q;return;}
  const p=snapPt(e,st.draft&&st.draft.type==='poly'?st.draft.pts[st.draft.pts.length-1]:null);
  if(tool==='rect'||tool==='zrect'){st.draft={type:'rect',a:p,zone:tool==='zrect'};st.mouse=p;svg.setPointerCapture(e.pointerId);st.drag={mode:'rect'};renderOver();return;}
  if(tool==='room'||tool==='zone'||tool==='wall'){
    if(!st.draft)st.draft={type:'poly',room:tool!=='wall',zone:tool==='zone',pts:[]};
    const d=st.draft;
    if(tool!=='wall'&&d.pts.length>=3&&near(p,d.pts[0],pxm()*10)){finishPoly();return;}
    if(d.pts.length&&near(p,d.pts[d.pts.length-1],0.01)){if(tool==='wall'){finishPoly();}return;}
    const jn=st.join;if(jn&&d.pts.length&&near(p,jn.q))moveVertex(jn.v[0],jn.v[1],jn.q[0],jn.q[1]);   // coin visé presque aligné : il glisse jusqu'à l'axe
    if(tool==='wall'&&d.pts.length){
      const a=d.pts[d.pts.length-1];house.walls.push({id:houseId(),x1:a[0],z1:a[1],x2:p[0],z2:p[1],t:PREFS.wallT/100,h:PREFS.wallH>0?PREFS.wallH/100:house.ceil,rm:[]});
      if(autoRooms()){st.draft=null;render();save2();return;}   // contour fermé : la pièce est créée, le tracé s'arrête
      save2();
    }
    d.pts.push(p);renderMain();renderOver();return;
  }
  if(['door','window','french'].includes(tool)){
    const[x,z]=pt(e),h=wallAt(x,z,0.3);
    if(h){const o=addOp(tool,h.w,h.t);if(o){st.sel={k:'o',id:o.id};st.tool='select';commit();}}
  }
});
svg.addEventListener('pointermove',e=>{
  if(!st.view)return;
  const d=st.drag;
  if(d){
    if(d.mode==='pan'){if(!d.moved&&Math.hypot(e.clientX-d.sx,e.clientY-d.sy)<4)return;   // petit tremblement d'un clic : pas de déplacement
      d.moved=true;const k=pxm();st.view.x=d.v.x-(e.clientX-d.sx)*k;st.view.y=d.v.y-(e.clientY-d.sy)*k;applyView();renderMain();renderOver();}
    else if(d.mode==='vtx'){const p=snapPt(e,d.from,[d.ox,d.oz]);d.join=st.join;if(Math.abs(p[0]-d.ox)>1e-6||Math.abs(p[1]-d.oz)>1e-6){moveVertex(d.ox,d.oz,p[0],p[1]);d.ox=p[0];d.oz=p[1];d.moved=true;renderMain();renderOver();}}
    else if(d.mode==='op'){
      const[x,z]=pt(e);let w=wallById(d.o.w),t=null;
      if(w){const L0=wallLen(w),ux=(w.x2-w.x1)/L0,uz=(w.z2-w.z1)/L0,px=x-w.x1,pz=z-w.z1,tt=px*ux+pz*uz,s=Math.abs(-px*uz+pz*ux);
        if(tt>=0&&tt<=L0&&s<=w.t/2+0.2)t=tt;}   // tant que le pointeur reste près du mur actuel, on glisse dessus
      if(t===null){const h=wallAt(x,z,0.4);if(h&&h.L>0.5){w=h.w;t=h.t;d.o.w=w.id;}}   // sinon l'ouverture passe sur le mur visé
      if(t!==null&&w){const L=wallLen(w);d.o.ow=Math.min(d.o.ow,Math.max(0.3,L-0.1));d.o.d=Math.min(L-d.o.ow/2-0.02,Math.max(d.o.ow/2+0.02,st.snap?Math.round(t*20)/20:t));d.moved=true;renderMain();renderOver();}
    }
    else if(d.mode==='furn'){
      const[x,z]=pt(e),grid=st.snap&&!e.altKey;let nx=x+d.dx,nz=z+d.dz;
      if(grid){nx=Math.round(nx/SN())*SN();nz=Math.round(nz/SN())*SN();}
      const o=d.it.obj.position;o.x=nx;o.z=nz;furnClamp(d.it);if(grid){furnSnap(d.it);furnClamp(d.it);}
      d.it.f.x=o.x;d.it.f.z=o.z;d.it.f.r=d.it.obj.rotation.y;d.moved=true;renderMain();renderOver();
    }
    else if(d.mode==='frot'){
      const[x,z]=pt(e),q=d.it.f;let r=Math.atan2(-(x-q.x),-(z-q.z));
      if(!e.altKey){const s=Math.PI/12,n=Math.round(r/s)*s;if(Math.abs(r-n)<0.09)r=n;}
      d.it.obj.rotation.y=r;q.r=r;furnClamp(d.it);d.moved=true;renderMain();renderOver();
    }
    else if(d.mode==='rect'){st.mouse=snapPt(e,null);renderOver();}
    else if(d.mode==='txt'){const[x,z]=pt(e);let nx=x+d.dx,nz=z+d.dz;if(st.snap&&!e.altKey){nx=Math.round(nx/SN())*SN();nz=Math.round(nz/SN())*SN();}d.o.x=r3(nx);d.o.z=r3(nz);d.moved=true;renderMain();renderOver();}
    else if(d.mode==='bg'){const q=pt(e);d.b.cx=d.cx+q[0]-d.px;d.b.cz=d.cz+q[1]-d.pz;d.moved=true;renderMain();renderOver();}
    return;
  }
  st.mouse=snapPt(e,st.draft&&st.draft.type==='poly'?st.draft.pts[st.draft.pts.length-1]:null);
  if(st.tool.startsWith('furn:')){let[x,z]=pt(e);if(st.snap&&!e.altKey){x=Math.round(x/SN())*SN();z=Math.round(z/SN())*SN();}st.mouse=[x,z];}
  if(st.tool==='measure'||st.tool==='calib')st.mouse=pt(e);   // ces deux outils prennent le point exact, sans aimantation
  if(st.tool!=='select')renderOver();
});
// point de Mesurer ou de la mise à l'échelle (deux points ; un troisième clic recommence)
function pickPoint(q){
  const k=st.tool==='calib'?'calib':st.tool==='measure'?'meas':null;if(!k)return;
  st[k]=st[k]&&st[k].length===1?st[k].concat([q]):[q];if(st[k].length===2)render();else{renderOver();renderSide();}
}
const endDrag=e=>{
  const d=st.drag;if(!d)return;st.drag=null;
  if(d.mode==='pan'&&d.pick){if(!d.moved&&e&&e.type==='pointerup')pickPoint(d.pick);return;}   // clic sans glisser : le point est posé
  if(d.mode==='rect'&&st.draft&&st.draft.type==='rect'){
    const a=st.draft.a,m=st.mouse||a;st.draft0zone=st.draft.zone;st.draft=null;
    if(Math.abs(m[0]-a[0])>=0.3&&Math.abs(m[1]-a[1])>=0.3){
      const x0=Math.min(a[0],m[0]),x1=Math.max(a[0],m[0]),z0=Math.min(a[1],m[1]),z1=Math.max(a[1],m[1]);
      const r=addRoom([[x0,z0],[x1,z0],[x1,z1],[x0,z1]],null,st.draft0zone);if(r){st.sel={k:'r',id:r.id};st.focus=true;}
      st.tool='select';commit();
    }else renderOver();
    return;
  }
  if(d.mode==='vtx'&&d.moved&&d.join&&near([d.ox,d.oz],d.join.q)){moveVertex(d.join.v[0],d.join.v[1],d.join.q[0],d.join.q[1]);autoRooms();render();}   // le coin visé glisse et rejoint le bout tiré
  else if(d.mode==='vtx'&&d.moved&&autoRooms()){render();}
  if((d.mode==='vtx'||d.mode==='op'||d.mode==='furn'||d.mode==='frot'||d.mode==='bg'||d.mode==='txt')&&d.moved)save2();
  renderSide();
};
svg.addEventListener('pointerup',endDrag);svg.addEventListener('pointercancel',endDrag);
svg.addEventListener('dblclick',e=>{if(st.draft&&st.draft.type==='poly'){e.preventDefault();if(st.draft.room&&st.draft.pts.length>=3)finishPoly();else if(!st.draft.room)finishPoly();}});

/* ---- clic droit ---- */
const ectx=he('div',{class:'ectx',role:'menu',style:'display:none'},ov);
function closeCtx(){ectx.style.display='none';}
function openCtx(cx,cy,rows){
  ectx.textContent='';
  rows.forEach(r=>{
    if(r==='-'){he('hr',{},ectx);return;}
    if(r.head){he('p',{class:'mh'},ectx,r.head);return;}
    const b=he('button',{type:'button',role:'menuitem',class:r.danger?'danger':''},ectx,r.label);
    b.addEventListener('click',()=>{closeCtx();r.run();});
  });
  ectx.style.display='block';
  const w=ectx.offsetWidth,h=ectx.offsetHeight;
  ectx.style.left=Math.max(4,Math.min(cx,innerWidth-w-4))+'px';ectx.style.top=Math.max(4,Math.min(cy,innerHeight-h-4))+'px';
}
svg.addEventListener('contextmenu',e=>{
  e.preventDefault();
  if(st.draft){if(st.draft.type==='poly'){finishPoly();}else{st.draft=null;renderOver();}return;}
  const hit=e.target.closest&&e.target.closest('[data-k]');
  if(!hit){openCtx(e.clientX,e.clientY,[{head:'Plan'},{label:'Recentrer la vue',run:fit}]);return;}
  st.tool='select';st.sel={k:hit.dataset.k,id:hit.dataset.id};render();
  const o=selObj();if(!o)return;
  const rows=[];
  const[x,z]=pt(e);
  if(st.sel.k==='w'){
    rows.push({head:'Mur'},{label:'Modifier (longueur, hauteur, épaisseur)…',run:()=>{const i=side.querySelector('input');if(i){i.focus();i.select();}}});
    const h=wallAt(x,z,0.3);
    Object.keys(KINDS).forEach(k=>rows.push({label:'Poser ici : '+KINDS[k].n.toLowerCase(),run:()=>{const q=h&&addOp(k,h.w,h.t);if(q){st.sel={k:'o',id:q.id};commit();}}}));
  }else if(st.sel.k==='o'){
    rows.push({head:KINDS[o.k].n},{label:'Modifier (type, taille, position)…',run:()=>{const i=side.querySelector('select,input');if(i)i.focus();}});
    rows.push({label:'Dupliquer',run:()=>{const w=wallById(o.w),L=w?wallLen(w):1,c=Object.assign({},o,{id:houseId(),d:Math.min(L-o.ow/2-0.02,o.d+o.ow+0.2)});house.ops.push(c);st.sel={k:'o',id:c.id};commit();}});
  }else if(st.sel.k==='f'){
    const it=furnItem(o.id);
    rows.push({head:furnName(o)},{label:'Modifier (nom, taille, couleurs)…',run:()=>{const i=side.querySelector('input');if(i){i.focus();i.select();}}},{label:'Pivoter de 90°',run:()=>furnRot(it,90)},{label:'Dupliquer',run:()=>furnCopy(it)});
  }else if(st.sel.k==='x'){
    rows.push({head:'Texte'},{label:'Modifier le texte…',run:()=>{st.focus=true;renderSide();}},
      {label:'Dupliquer',run:()=>{const c=Object.assign({},o,{id:houseId(),z:r3(o.z+o.h*2)});house.tx.push(c);st.sel={k:'x',id:c.id};commit();}});
  }else{
    rows.push({head:o.n},{label:'Modifier (nom, couleur, hauteur)…',run:()=>{st.focus=true;renderSide();}});
  }
  rows.push('-',{label:'Supprimer',danger:true,run:deleteSel});
  openCtx(e.clientX,e.clientY,rows);
});
document.addEventListener('pointerdown',e=>{if(ectx.style.display!=='none'&&!ectx.contains(e.target))closeCtx();},true);

/* ---- clavier ---- */
window.addEventListener('keydown',e=>{
  if(!ov.classList.contains('on'))return;
  if(e.ctrlKey||e.metaKey)return;   // Ctrl+Z, Ctrl+S… : comme d'habitude
  if(document.querySelector('dialog[open]'))return;   // fenêtre ouverte par-dessus (Paramètres, Enregistrer…) : Suppr ou Échap ne touchent pas au plan derrière
  const typing=/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName);
  e.stopImmediatePropagation();
  if(typing){if(e.key==='Escape'){document.activeElement.blur();closeFly();}return;}
  if(noticeEl&&(e.key==='Escape'||e.key==='Enter')){closeNotice();return;}
  if(e.key==='Escape'){
    if(flyEl)closeFly();
    else if(ectx.style.display!=='none')closeCtx();
    else if(st.det){st.det=null;render();}
    else if(st.draft){st.draft=null;renderOver();}
    else if(st.tool!=='select'){st.tool='select';render();}
    else if(st.sel){st.sel=null;render();}
    else close();
  }
  else if(e.key==='Enter'&&st.draft&&st.draft.type==='poly')finishPoly();
  else if(e.key==='Backspace'&&st.draft&&st.draft.type==='poly'){st.draft.pts.pop();if(!st.draft.pts.length)st.draft=null;renderOver();}
  else if((e.key==='r'||e.key==='R')&&st.sel&&st.sel.k==='f')furnRot(furnItem(st.sel.id),e.shiftKey?15:90);
  else if((e.key==='Delete'||e.key==='Backspace')&&st.sel)deleteSel();
},true);

/* ---- détection des murs d'une image de plan ----
   Principe : seuillage (Otsu), puis on ne garde que les traits assez épais pour être des murs (les cotes, textes et meubles
   sont fins) : un trait épais et long, horizontal ou vertical, devient un mur ; les murs se rejoignent à leurs axes ; deux murs
   alignés séparés par un vide de 30 cm à 3 m ne font qu'un, avec une porte ou une fenêtre dans le vide. L'échelle vient du calque. */
const wdCache={src:'',W:0,H:0,data:null,ml:null};
function wdImage(bg){   // pixels de l'image du calque (décodés une fois)
  if(wdCache.src===bg.src&&wdCache.data)return Promise.resolve(wdCache);
  return new Promise((ok,ko)=>{
    const im=new Image();
    im.onload=()=>{const c=document.createElement('canvas');c.width=im.naturalWidth;c.height=im.naturalHeight;const g=c.getContext('2d');g.drawImage(im,0,0);
      wdCache.src=bg.src;wdCache.ml=null;wdCache.W=c.width;wdCache.H=c.height;wdCache.data=g.getImageData(0,0,c.width,c.height).data;ok(wdCache);};
    im.onerror=()=>ko(new Error('image illisible'));
    im.src=bg.src;
  });
}
/* ---- modèle appris (vendor/model/murs.onnx, exécuté hors ligne par onnxruntime-web dans vendor/ort/) ----
   Réseau U-Net (version 2) entraîné sur CubiCasa5k et des plans synthétiques. Comme à l'entraînement, le plan (marges blanches
   retirées) est réduit sans déformation pour que son grand côté fasse 640 px, puis centré sur un fond blanc de 640×640 ;
   pixels RVB 0..255. Sortie : 3 masques de probabilité (murs, portes/fenêtres, intérieur).
   Le masque des murs, privé des ouvertures, remplace le seuillage ; le reste de la détection (axes, jonctions, vides) est inchangé.
   Si le modèle ne se charge pas (page ouverte dans un navigateur, fichier absent), la détection classique prend le relais. */
let mlLoading=null,mlErr='';
// interrupteur de secours : localStorage['studio3d-ml']='0' désactive le modèle appris (détection classique seule)
function mlOn(D){let off=false;try{off=localStorage.getItem('studio3d-ml')==='0';}catch(e){}return D.ml!==false&&!off;}
// réglages : seuils de probabilité (d'après le tableau de l'entraînement : murs 0,4, ouvertures 0,6), fermeture (m), épaisseur minimale (cm), remplissage minimal d'un trait
const ML={S:640,wall:0.4,open:0.6,close:0.1,minT:4,cnt:0.4};
const ML_SENS={prudente:[0.5,0.7],normale:[0.4,0.6],sensible:[0.3,0.45]};   // seuils murs / ouvertures
function mlApply(){const v=ML_SENS[PREFS.detect]||ML_SENS.normale;ML.wall=v[0];ML.open=v[1];}
mlApply();
PREFS_HOOKS.push(()=>{st.snap=PREFS.snap!==false;mlApply();try{render();}catch(e){}});
function mlSession(){
  if(!mlLoading)mlLoading=(async()=>{
    if(!window.ort)await new Promise((ok,ko)=>{const s=document.createElement('script');s.src='vendor/ort/ort.wasm.min.js';s.onload=ok;s.onerror=()=>ko(new Error('onnxruntime introuvable'));document.head.appendChild(s);});
    ort.env.wasm.wasmPaths=new URL('vendor/ort/',location.href).href;ort.env.wasm.numThreads=1;ort.env.wasm.proxy=false;
    const r=await fetch('vendor/model/murs.onnx');if(!r.ok)throw new Error('modèle introuvable');
    return ort.InferenceSession.create(new Uint8Array(await r.arrayBuffer()),{executionProviders:['wasm']});
  })().catch(e=>{mlLoading=null;throw e;});
  return mlLoading;
}
// cadre du dessin : pixels pas presque blancs (les marges blanches sont retirées), avec une petite marge
function mlFrame(data,W,H){
  let x0=W,y0=H,x1=-1,y1=-1;
  for(let y=0;y<H;y++)for(let x=0,p=y*W*4;x<W;x++,p+=4){
    if(data[p+3]<16)continue;   // transparent : fond
    if(data[p]*0.299+data[p+1]*0.587+data[p+2]*0.114<235){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;}
  }
  if(x1<0)return{x:0,y:0,w:W,h:H};
  const m=Math.round(Math.max(x1-x0,y1-y0)*0.02)+2;
  x0=Math.max(0,x0-m);y0=Math.max(0,y0-m);x1=Math.min(W-1,x1+m);y1=Math.min(H-1,y1+m);
  return{x:x0,y:y0,w:x1-x0+1,h:y1-y0+1};
}
// retourne le masque binaire des murs (Uint8Array W*H) ou null si le modèle est indisponible
async function mlWalls(img){
  if(img.ml!==null&&img.ml!==undefined)return img.ml||null;
  try{
    const sess=await mlSession(),S=ML.S,W=img.W,H=img.H,fr=mlFrame(img.data,W,H);
    const k=S/Math.max(fr.w,fr.h),nw=Math.max(1,Math.round(fr.w*k)),nh=Math.max(1,Math.round(fr.h*k)),ox=Math.floor((S-nw)/2),oy=Math.floor((S-nh)/2);
    const src=document.createElement('canvas');src.width=W;src.height=H;src.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(img.data),W,H),0,0);
    const c=document.createElement('canvas');c.width=S;c.height=S;const g=c.getContext('2d');
    g.fillStyle='#fff';g.fillRect(0,0,S,S);g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
    g.drawImage(src,fr.x,fr.y,fr.w,fr.h,ox,oy,nw,nh);   // fond blanc autour et sous les zones transparentes
    const px=g.getImageData(0,0,S,S).data,n=S*S,inp=new Float32Array(3*n);
    for(let i=0;i<n;i++){inp[i]=px[i*4];inp[n+i]=px[i*4+1];inp[2*n+i]=px[i*4+2];}
    const out=(await sess.run({input:new ort.Tensor('float32',inp,[1,3,S,S])})).output.data;
    const b=new Uint8Array(W*H);
    for(let y=fr.y;y<fr.y+fr.h;y++){   // hors du cadre : pas de mur
      const fy=Math.min(S-1,Math.max(0,oy+(y-fr.y+0.5)*k-0.5)),y0=Math.floor(fy),y1=Math.min(S-1,y0+1),ty=fy-y0;
      for(let x=fr.x;x<fr.x+fr.w;x++){
        const fx=Math.min(S-1,Math.max(0,ox+(x-fr.x+0.5)*k-0.5)),x0=Math.floor(fx),x1=Math.min(S-1,x0+1),tx=fx-x0;
        const bl=ch=>{const o=ch*n;return(out[o+y0*S+x0]*(1-tx)+out[o+y0*S+x1]*tx)*(1-ty)+(out[o+y1*S+x0]*(1-tx)+out[o+y1*S+x1]*tx)*ty;};
        b[y*W+x]=bl(0)>ML.wall&&bl(1)<=ML.open?1:0;   // mur, sauf là où le modèle voit une porte ou une fenêtre
      }
    }
    img.ml=b;mlErr='';return b;
  }catch(e){mlErr=String(e&&e.message||e);img.ml=false;return null;}
}
function wdBinary(data,W,H){
  const n=W*H,g=new Uint8Array(n),hist=new Float64Array(256);
  for(let i=0,p=0;i<n;i++,p+=4){const v=(data[p]*0.299+data[p+1]*0.587+data[p+2]*0.114)|0;g[i]=v;hist[v]++;}
  let sum=0;for(let t=0;t<256;t++)sum+=t*hist[t];
  let wB=0,sB=0,best=-1,thr=128;
  for(let t=0;t<256;t++){wB+=hist[t];if(!wB)continue;const wF=n-wB;if(!wF)break;sB+=t*hist[t];const mB=sB/wB,mF=(sum-sB)/wF,v=wB*wF*(mB-mF)*(mB-mF);if(v>best){best=v;thr=t;}}
  thr=Math.min(thr,190);
  const b=new Uint8Array(n);for(let i=0;i<n;i++)b[i]=g[i]<=thr?1:0;
  return b;
}
// filtre glissant sur les lignes (horiz) ou les colonnes : dilatation (au moins un pixel dans la fenêtre) ou érosion (tous)
function wdSlide(src,W,H,r,horiz,erode){
  const out=new Uint8Array(W*H),len=horiz?W:H,lines=horiz?H:W,ps=new Int32Array(len+1);
  for(let l=0;l<lines;l++){
    for(let i=0;i<len;i++)ps[i+1]=ps[i]+src[horiz?l*W+i:i*W+l];
    for(let i=0;i<len;i++){
      const a=Math.max(0,i-r),b=Math.min(len,i+r+1),c=ps[b]-ps[a];
      out[horiz?l*W+i:i*W+l]=(erode?c===b-a:c>0)?1:0;
    }
  }
  return out;
}
const wdClose=(b,W,H,r)=>wdSlide(wdSlide(wdSlide(wdSlide(b,W,H,r,true,false),W,H,r,false,false),W,H,r,true,true),W,H,r,false,true);
// pixels appartenant à une suite continue d'au moins minLen pixels (le long d'une ligne ou d'une colonne)
function wdKeep(m,W,H,vertical,minLen){
  const out=new Uint8Array(W*H),len=vertical?H:W,lines=vertical?W:H;
  for(let l=0;l<lines;l++){
    let s=-1;
    for(let i=0;i<=len;i++){
      const on=i<len&&m[vertical?i*W+l:l*W+i];
      if(on){if(s<0)s=i;}
      else if(s>=0){if(i-s>=minLen)for(let k=s;k<i;k++)out[vertical?k*W+l:l*W+k]=1;s=-1;}
    }
  }
  return out;
}
// composantes connexes : rectangles englobants
function wdBoxes(m,W,H){
  const seen=new Uint8Array(W*H),st2=new Int32Array(W*H),out=[];
  for(let s=0;s<W*H;s++){
    if(!m[s]||seen[s])continue;
    let sp=0,x0=W,x1=0,y0=H,y1=0,cnt=0;st2[sp++]=s;seen[s]=1;
    while(sp){
      const p=st2[--sp],x=p%W,y=(p-x)/W;cnt++;
      if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;
      if(x>0&&m[p-1]&&!seen[p-1]){seen[p-1]=1;st2[sp++]=p-1;}
      if(x<W-1&&m[p+1]&&!seen[p+1]){seen[p+1]=1;st2[sp++]=p+1;}
      if(y>0&&m[p-W]&&!seen[p-W]){seen[p-W]=1;st2[sp++]=p-W;}
      if(y<H-1&&m[p+W]&&!seen[p+W]){seen[p+W]=1;st2[sp++]=p+W;}
    }
    out.push({x0,x1:x1+1,y0,y1:y1+1,cnt});
  }
  return out;
}
// plans en couleur (pièces en aplats, murs gris) : les murs sont ce qui reste entre les pièces, à l'intérieur de l'enveloppe grise
function wdFlats(data,W,H,tol){
  const n=W*H,lab=new Int32Array(n),area=new Int32Array(n+2),stack=new Int32Array(n),col=[0];
  let id=0;
  for(let s=0;s<n;s++){
    if(lab[s])continue;
    id++;const r0=data[s*4],g0=data[s*4+1],b0=data[s*4+2];let sp=0,a=0;lab[s]=id;stack[sp++]=s;
    while(sp){
      const p=stack[--sp];a++;const x=p%W;
      const t=(q)=>{if(lab[q])return;const o=q*4;if(Math.abs(data[o]-r0)+Math.abs(data[o+1]-g0)+Math.abs(data[o+2]-b0)<=tol){lab[q]=id;stack[sp++]=q;}};
      if(x>0)t(p-1);if(x<W-1)t(p+1);if(p>=W)t(p-W);if(p+W<n)t(p+W);
    }
    area[id]=a;col[id]=[r0,g0,b0];
  }
  return{lab,area,col};
}
function wdStructure(data,W,H,mpp,log){
  const n=W*H,fl=wdFlats(data,W,H,24);
  const minRoom=Math.round(0.8/(mpp*mpp)),minBand=Math.round(0.25/(mpp*mpp));
  const F=new Uint8Array(n),G=new Uint8Array(n),Fid=new Int32Array(n);
  let nr=0,ng=0;
  const kind=new Int8Array(fl.col.length);   // 1 pièce, 2 mur gris
  for(let id=1;id<fl.col.length;id++){
    const a=fl.area[id];if(a<minBand)continue;
    const[r,g,b]=fl.col[id],mx=Math.max(r,g,b),mn=Math.min(r,g,b),lum=0.299*r+0.587*g+0.114*b;
    if(mn>=243)continue;   // blanc
    const gray=(mx-mn)<=26&&lum>=185&&lum<=218;
    if(gray&&a<minRoom*40){kind[id]=2;ng++;}
    else if(a>=minRoom){kind[id]=1;nr++;}
  }
  for(let i=0;i<n;i++){const k=kind[fl.lab[i]];if(k===1){F[i]=1;Fid[i]=fl.lab[i];}else if(k===2)G[i]=1;}
  log&&log('pièces (aplats) '+nr+', aplats gris '+ng);
  return{F,G,Fid};
}
function wdInside(G,W,H){
  const n=W*H,cnt=new Uint8Array(n);
  for(let y=0;y<H;y++){let seen=false;for(let x=0;x<W;x++){if(G[y*W+x])seen=true;else if(seen)cnt[y*W+x]++;}
    seen=false;for(let x=W-1;x>=0;x--){if(G[y*W+x])seen=true;else if(seen)cnt[y*W+x]++;}}
  for(let x=0;x<W;x++){let seen=false;for(let y=0;y<H;y++){if(G[y*W+x])seen=true;else if(seen)cnt[y*W+x]++;}
    seen=false;for(let y=H-1;y>=0;y--){if(G[y*W+x])seen=true;else if(seen)cnt[y*W+x]++;}}
  const ins=new Uint8Array(n);for(let i=0;i<n;i++)ins[i]=cnt[i]>=3?1:0;
  return ins;
}
function wdMask(data,W,H,mpp,log){
  const{F,G,Fid}=wdStructure(data,W,H,mpp,log),n=W*H,ins=wdInside(G,W,H);
  const S0=new Uint8Array(n);
  for(let i=0;i<n;i++)S0[i]=(G[i]||(ins[i]&&!F[i]))?1:0;
  const r=Math.round(0.3/mpp);
  const core=wdSlide(wdSlide(S0,W,H,r,true,true),W,H,r,false,true),blobs=wdSlide(wdSlide(core,W,H,r,true,false),W,H,r,false,false);
  const S=new Uint8Array(n);for(let i=0;i<n;i++)S[i]=((S0[i]&&!blobs[i])||G[i])?1:0;
  return{S,F,G,Fid,ins};
}
function wdRects(S,W,H,mpp,Fid,G,INS){
  const key=(x,y)=>{if(x<0||y<0||x>=W||y>=H)return 0;const i=y*W+x;return Fid[i]?Fid[i]:(G[i]?-1:(INS[i]?-2:0));};
  // un mur sépare deux zones différentes (deux pièces, ou une pièce et l'extérieur) : sinon c'est un meuble ou un texte
  const sep=(c,horiz)=>{let ok=0,tot=0;const d=3;
    for(let k=1;k<=6;k++){
      const t=k/7;let a,b;
      if(horiz){const x=Math.round(c.x0+(c.x1-c.x0)*t);a=key(x,c.y0-d);b=key(x,c.y1+d);}else{const y=Math.round(c.y0+(c.y1-c.y0)*t);a=key(c.x0-d,y);b=key(c.x1+d,y);}
      tot++;if(a!==b&&(a||b))ok++;}
    return ok>=tot*0.5;};
  const tmin=Math.max(2,Math.round(0.06/mpp)),lmin=Math.round(0.45/mpp),tmax=Math.round(0.6/mpp),hs=[],vs=[];
  // une composante trop épaisse (mur collé à un meuble) est resserrée sur sa bande la plus dense
  const trim=(M,c,horiz)=>{
    const n0=horiz?c.y0:c.x0,n1=horiz?c.y1:c.x1,len=horiz?c.x1-c.x0:c.y1-c.y0;let best=null,s=-1;
    for(let k=n0;k<=n1;k++){
      let cov=0;if(k<n1)for(let j=0;j<len;j++)cov+=horiz?M[k*W+c.x0+j]:M[(c.y0+j)*W+k];
      const ok=k<n1&&cov>=0.6*len;
      if(ok){if(s<0)s=k;}else if(s>=0){if(!best||k-s>best[1]-best[0])best=[s,k];s=-1;}
    }
    if(!best)return null;
    return horiz?{x0:c.x0,x1:c.x1,y0:best[0],y1:best[1],cnt:(best[1]-best[0])*len}:{x0:best[0],x1:best[1],y0:c.y0,y1:c.y1,cnt:(best[1]-best[0])*len};
  };
  const MH=wdKeep(wdKeep(S,W,H,true,tmin),W,H,false,lmin),MV=wdKeep(wdKeep(S,W,H,false,tmin),W,H,true,lmin);
  wdBoxes(MH,W,H).forEach(c0=>{let c=c0;if(c.y1-c.y0>tmax){c=trim(MH,c,true);if(!c)return;}const w=c.x1-c.x0,h=c.y1-c.y0;if(w>=lmin&&w>=1.6*h&&h<=tmax&&c.cnt>=0.4*w*h&&sep(c,true))hs.push(c);});
  wdBoxes(MV,W,H).forEach(c0=>{let c=c0;if(c.x1-c.x0>tmax){c=trim(MV,c,false);if(!c)return;}const w=c.x1-c.x0,h=c.y1-c.y0;if(h>=lmin&&h>=1.6*w&&w<=tmax&&c.cnt>=0.4*w*h&&sep(c,false))vs.push(c);});
  return{hs,vs};
}
function wdColorRects(data,W,H,mpp){
  const M=wdMask(data,W,H,mpp,null),n=W*H;let g=0;for(let i=0;i<n;i++)g+=M.G[i];
  if(g<n*0.003)return null;   // pas de murs gris reconnaissables : ce n'est pas un plan de ce style
  const R=wdRects(M.S,W,H,mpp,M.Fid,M.G,M.ins);
  return{hs:R.hs.map(c=>({a:c.x0,b:c.x1,c:(c.y0+c.y1)/2,t:c.y1-c.y0})),vs:R.vs.map(c=>({a:c.y0,b:c.y1,c:(c.x0+c.x1)/2,t:c.x1-c.x0}))};
}
// P = {minT (cm), hollow, ops} ; bg : calque (échelle, position, rotation) ; retourne {walls:[{x1,z1,x2,z2,t}], ops:[{w,d,ow,oh,sill,k}]} en mètres
// porte ou fenêtre ? d'après le dessin de l'image : une porte a son arc de battant (et son vantail), une fenêtre des traits fins dans l'épaisseur du mur
function gapKind(img,w,g){
  const W=img.W,H=img.H,d=img.data,R=g.to-g.from;if(R<4)return null;
  const ink=(x,y,r,th)=>{th=th||170;x=Math.round(x);y=Math.round(y);for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++){const X=x+dx,Y=y+dy;if(X>=0&&Y>=0&&X<W&&Y<H){const i=(Y*W+X)*4;if(d[i]*0.3+d[i+1]*0.59+d[i+2]*0.11<th)return true;}}return false;};
  const at=(u,v,r,th)=>w.h?ink(u,w.c+v,r,th):ink(w.c+v,u,r,th);
  let best=0;
  [R,R*0.9,R/2,R*1.15,R*1.3,R*1.4].forEach(rad=>[g.from,g.to].forEach((hu,hi)=>{
    const dir=hi===0?1:-1;
    [1,-1].forEach(sd=>{
      let n=0,m=0,l=0,lm=0;
      for(let a=0;a<=90;a+=6){m++;const r=a*Math.PI/180;if(at(hu+dir*rad*Math.cos(r),sd*(w.t/2+rad*Math.sin(r)),1))n++;}   // arc du battant
      for(let t=0.2;t<=1.001;t+=0.1){lm++;if(at(hu,sd*(w.t/2+rad*t),1))l++;}   // vantail ouvert à 90°
      best=Math.max(best,Math.max(n/m,(n/m)*0.7+(l/lm)*0.3));
    });
  }));
  if(best>=0.6)return'door';
  const band=Math.max(1,Math.round(w.t/2));let lines=0,prev=false;   // traits qui traversent toute l'ouverture dans l'épaisseur du mur
  for(let v=-band;v<=band;v++){
    let n=0,m=0;for(let u=g.from+2;u<=g.to-2;u+=2){m++;if(at(u,v,0))n++;}
    const on=m>0&&n/m>=0.85;if(on&&!prev)lines++;prev=on;
  }
  if(lines>=1)return'window';
  // traits fins et clairs (vitrage gris pâle, fenêtre à 2 vantaux dessinée sans arc) : on baisse le seuil d'encre
  let l2=0;prev=false;
  for(let v=-band;v<=band;v++){
    let n=0,m=0;for(let u=g.from+2;u<=g.to-2;u+=2){m++;if(at(u,v,0,225))n++;}
    const on=m>0&&n/m>=0.85;if(on&&!prev)l2++;prev=on;
  }
  return l2>=1?'window':null;
}
function wdDetect(img,bg,P){
  const W=img.W,H=img.H,mpp=bg.w/W;
  let hs=[],vs=[];
  if(!P.hollow&&!img.ml){const C=wdColorRects(img.data,W,H,mpp);if(C){hs=C.hs;vs=C.vs;}}
  if(!hs.length&&!vs.length){   // plan noir et blanc : traits noirs épais
    let b=img.ml||wdBinary(img.data,W,H);
    if(P.hollow)b=wdClose(b,W,H,Math.max(1,Math.round(0.15/mpp)));
    else if(img.ml&&ML.close)b=wdClose(b,W,H,Math.max(1,Math.round(ML.close/mpp)));
    const tmin=Math.max(2,Math.round((img.ml?Math.min(P.minT,ML.minT):P.minT)/100/mpp)),lmin=Math.max(tmin*2,Math.round(0.45/mpp)),tmax=Math.round(0.6/mpp);
    wdBoxes(wdKeep(wdKeep(b,W,H,true,tmin),W,H,false,lmin),W,H).forEach(c=>{
      const w=c.x1-c.x0,h=c.y1-c.y0;
      if(w>=lmin&&w>=1.6*h&&h<=tmax&&c.cnt>=(img.ml?ML.cnt:0.6)*w*h)hs.push({a:c.x0,b:c.x1,c:(c.y0+c.y1)/2,t:h});
    });
    wdBoxes(wdKeep(wdKeep(b,W,H,false,tmin),W,H,true,lmin),W,H).forEach(c=>{
      const w=c.x1-c.x0,h=c.y1-c.y0;
      if(h>=lmin&&h>=1.6*w&&w<=tmax&&c.cnt>=(img.ml?ML.cnt:0.6)*w*h)vs.push({a:c.y0,b:c.y1,c:(c.x0+c.x1)/2,t:w});
    });
  }
  // extrémités : un mur qui bute sur un autre s'arrête sur l'axe de celui-ci (les angles se referment)
  const snap=(A,B)=>A.forEach(w=>['a','b'].forEach(k=>{
    const e=w[k];let best=null,bd=1e9;
    B.forEach(v=>{
      const tol=Math.max(3,v.t*0.3);
      if(w.c<v.a-tol||w.c>v.b+tol)return;
      const d=Math.min(Math.abs(e-(v.c-v.t/2)),Math.abs(e-(v.c+v.t/2)),Math.abs(e-v.c));
      if(d<=Math.max(tol,v.t*0.6)&&d<bd){bd=d;best=v.c;}
    });
    if(best!==null)w[k]=best;
  }));
  snap(hs,vs);snap(vs,hs);
  // alignés : réunis, avec une ouverture dans le vide
  const gapOps=[];
  const joinLine=(arr,dirH)=>{
    const out=[];arr.slice().sort((p,q)=>p.c-q.c).forEach(w=>{
      const last=out.length?out[out.length-1]:null;
      if(last&&Math.abs(last.c-w.c)<=Math.max(last.t,w.t)/2+1){last.list.push(w);last.c=(last.c*last.n+w.c)/(last.n+1);last.n++;last.t=Math.max(last.t,w.t);}
      else out.push({c:w.c,t:w.t,n:1,list:[w]});
    });
    const res=[];
    out.forEach(g=>{
      const l=g.list.sort((p,q)=>p.a-q.a);let cur=null;
      l.forEach(w=>{
        if(cur){
          const gap=(w.a-cur.b)*mpp;
          if(gap<0.3){cur.b=Math.max(cur.b,w.b);cur.t=Math.max(cur.t,w.t);return;}
          if(gap<=3){cur.gaps.push({from:cur.b,to:w.a});cur.b=w.b;cur.t=Math.max(cur.t,w.t);return;}
          res.push(cur);
        }
        cur={a:w.a,b:w.b,c:g.c,t:Math.max(g.t,w.t),gaps:[]};
      });
      if(cur)res.push(cur);
    });
    return res.map(w=>Object.assign(w,{h:dirH}));
  };
  let all=joinLine(hs,true).concat(joinLine(vs,false));
  {   // seuls les murs reliés au réseau principal comptent : un trait isolé (contour de meuble, texte souligné) n'est pas un mur
    const seg=w=>w.h?[w.a,w.c,w.b,w.c]:[w.c,w.a,w.c,w.b];
    const dist=(px,py,s)=>{const dx=s[2]-s[0],dy=s[3]-s[1],L2=dx*dx+dy*dy||1,t=Math.max(0,Math.min(1,((px-s[0])*dx+(py-s[1])*dy)/L2));return Math.hypot(px-(s[0]+dx*t),py-(s[1]+dy*t));};
    const par=all.map((_,i)=>i),find=i=>{while(par[i]!==i){par[i]=par[par[i]];i=par[i];}return i;};
    all.forEach((w,i)=>{const s=seg(w);all.forEach((o,j)=>{if(j<=i)return;const q=seg(o),tol=Math.max(w.t,o.t)/2+4;
      if(dist(s[0],s[1],q)<=tol||dist(s[2],s[3],q)<=tol||dist(q[0],q[1],s)<=tol||dist(q[2],q[3],s)<=tol)par[find(i)]=find(j);});});
    const tot=new Map();all.forEach((w,i)=>{const r=find(i);tot.set(r,(tot.get(r)||0)+(w.b-w.a));});
    const best=Math.max(...tot.values());
    all=all.filter((w,i)=>tot.get(find(i))>=best*0.25);
  }
  const rot=bg.rot*Math.PI/180,cr=Math.cos(rot),sr=Math.sin(rot);
  const wp=(x,y)=>{const lx=(x-W/2)*mpp,lz=(y-H/2)*mpp;return[bg.cx+lx*cr-lz*sr,bg.cz+lx*sr+lz*cr];};
  const r3x=v=>Math.round(v*1000)/1000;
  const walls=[],ops=[];
  all.forEach(w=>{
    const p1=w.h?wp(w.a,w.c):wp(w.c,w.a),p2=w.h?wp(w.b,w.c):wp(w.c,w.b),idx=walls.length;
    walls.push({x1:r3x(p1[0]),z1:r3x(p1[1]),x2:r3x(p2[0]),z2:r3x(p2[1]),t:Math.min(0.5,Math.max(0.05,Math.round(w.t*mpp*100)/100))});
    w.gaps.forEach(g=>{
      const ow=(g.to-g.from)*mpp,k=gapKind(img,w,g)||(ow>=0.7&&ow<=1.0?'door':'window'),K=KINDS[k];   // sans indice dans l'image : largeur d'une porte simple, sinon fenêtre
      ops.push({w:idx,d:r3x(((g.from+g.to)/2-w.a)*mpp),ow:Math.round(ow*100)/100,oh:K.oh,sill:K.sill,k});
    });
  });
  return{walls,ops};
}
let detTok=0;
function detRun(){
  const D=st.det;if(!D)return;
  const bg=house.levels[house.cur].bg;if(!bg){st.det=null;render();return;}
  const tok=++detTok;D.busy=true;D.err='';render();
  const lo=D.auto?0.8:0,pp=async(f,t)=>{prog(t||'Détection des murs, portes et fenêtres…',lo+(1-lo)*f);await progTick();};   // à la suite de la lecture du texte : dernière part de la barre
  const gone=()=>{if(tok!==detTok||st.det!==D){if(tok===detTok)progEnd();return true;}return false;};   // annulée (Annuler, Échap, autre outil) : plus de barre
  setTimeout(async()=>{
    try{
      await pp(0.05,'Préparation de l’image…');
      const img=await wdImage(bg);if(gone())return;
      if(mlOn(D)){await pp(0.2,'Chargement du modèle de détection…');await mlSession().catch(()=>{});if(gone())return;await pp(0.4,'Analyse du plan par le modèle…');await mlWalls(img);}
      if(gone())return;
      await pp(0.8,'Recherche des murs, portes et fenêtres…');
      // les deux détections sont calculées ; la classique l'emporte quand elle trouve nettement plus de murs (plan net, que le modèle lit mal) ou autant de murs et plus d'ouvertures
      const useMl=mlOn(D)&&!!img.ml;
      D.res=wdDetect(Object.assign({},img,{ml:useMl?img.ml:null}),bg,D);D.usedMl=useMl;
      if(useMl){
        const c=wdDetect(Object.assign({},img,{ml:null}),bg,D),m=D.res;
        if(c.walls.length>=1.5*m.walls.length||(c.walls.length>=m.walls.length&&c.ops.length>m.ops.length)){D.res=c;D.usedMl=false;}
      }
      D.busy=false;await pp(0.95,'Création des murs…');
      if(D.auto&&D.res.walls.length&&!house.walls.length&&!house.rooms.length){progEnd();detCreate();return;}   // niveau vide : les murs sont créés directement
    }catch(e){D.res=null;D.busy=false;D.err='Analyse impossible : '+(e&&e.message||e);}
    if(tok===detTok)progEnd();
    if(st.det===D)render();
  },30);
}
// lancée après la mise à l'échelle : détection et création des murs sans autre clic
function detAuto(){
  const bg=house.levels[house.cur].bg;if(!bg)return;
  st.note='';st.det={minT:8,hollow:false,ops:true,clear:false,res:null,busy:false,err:'',auto:true};detRun();
}
function detCreate(){
  const D=st.det,r=D&&D.res;if(!r)return;
  const L=house.levels[house.cur];
  if(D.clear){L.walls=[];L.ops=[];L.rooms=[];}
  const ids=r.walls.map(w=>{const id=houseId();house.walls.push({id,x1:w.x1,z1:w.z1,x2:w.x2,z2:w.z2,t:w.t,h:house.ceil,rm:[]});return id;});
  if(D.ops)r.ops.forEach(o=>{const w=house.walls.find(q=>q.id===ids[o.w]);if(!w)return;house.ops.push({id:houseId(),w:w.id,d:o.d,ow:o.ow,oh:Math.min(o.oh,w.h-o.sill-0.05),sill:o.sill,k:o.k,n:'',fl:0,hg:0});});
  clampOps();autoRooms();
  const bgc=house.levels[house.cur].bg;
  if((ocrPass===1||ocrPass===3)&&bgc){   // échelle déduite des surfaces : k = racine du rapport médian surface imprimée / surface dessinée
    const lue=ocrPass===3;ocrPass=2;
    const rt=ocrRatios(bgc).map(q=>q.printed/q.mine).filter(x=>isFinite(x)&&x>0).sort((a,b)=>a-b);
    if(rt.length){
      const med=rt[rt.length>>1],k=Math.sqrt(med),w=bgc.w*k;
      if(lue&&(rt.length<2||Math.abs(k-1)<=0.15)){}   // cotes confirmées par les surfaces (ou rien pour les contredire)
      else if(rt.length>=2&&rt[rt.length-1]/rt[0]>1.8){}   // surfaces incohérentes : on ne corrige pas
      else if(w>=2&&w<=300){
        L.walls=[];L.ops=[];L.rooms=[];bgc.w=w;
        ocrNote=(lue?'Les surfaces écrites contredisent les cotes lues : ':'')+'échelle estimée d\u2019après les surfaces des pièces (à ±5 %), à vérifier avec l\u2019outil Mesurer. ';ocrNote=ocrNote.replace(/^./,c=>c.toUpperCase());
        st.det=null;commit();detAuto();return;
      }
    }
  }
  ocrPass=0;
  st.note=ocrNote+r.walls.length+' mur(s) et '+(D.ops?r.ops.length:0)+' ouverture(s) créés d\u2019après l\u2019image. '+(bgc?ocrRooms(bgc):'')+'Vérifie le résultat ; Ctrl+Z pour annuler.';ocrNote='';
  st.det=null;st.tool='select';st.sel=null;commit();
}

/* ---- ouverture / fermeture ---- */
function open(){
  furnPull();
  if(autoRooms())save2();   // contours déjà fermés par des murs : ils deviennent des pièces
  st.wasEmpty=!house.walls.length;st.tool=house.walls.length||house.rooms.length?'select':'rect';st.sel=null;st.draft=null;st.drag=null;
  ov.classList.add('on');
  requestAnimationFrame(()=>fit());
}
function close(){
  closeCtx();st.draft=null;autoRooms();   // un contour fermé en cours de route devient une pièce avant de quitter
  ov.classList.remove('on');
  houseApply(st.wasEmpty&&house.walls.length>0);
  save2();
}
/* ---- apparence d'un sol ou d'un mur : clic droit dans la vue 3D ---- */
const surf=he('div',{id:'surfPop',role:'dialog','aria-label':'Apparence'},document.body);surf.hidden=true;
let surfRaf=0,surfCur=null,surfHiObj=null;
function surfHi(){   // contour orange du mur en cours de réglage
  if(surfHiObj){if(surfHiObj.parent)surfHiObj.parent.remove(surfHiObj);surfHiObj.geometry.dispose();surfHiObj=null;}
  if(!surfCur||!surfCur.wall||surf.hidden)return;
  const lg=houseG.children[surfCur.lv],L=house.levels[surfCur.lv],w=L&&L.walls.find(q=>q.id===surfCur.wall);if(!lg||!w)return;
  const g=lg.children.find(c=>c.userData.wall===w.id);if(!g)return;
  const len=Math.hypot(w.x2-w.x1,w.z2-w.z1);
  const ln=new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(len+w.t+0.02,w.h+0.02,w.t+0.02)),new THREE.LineBasicMaterial({color:0xff8a00,depthTest:false}));
  ln.position.set(len/2,w.h/2,0);ln.renderOrder=20;ln.raycast=()=>{};g.add(ln);surfHiObj=ln;
}
const surfClose=()=>{surf.hidden=true;surfHi();};
const surfApply=()=>{if(surfRaf)return;surfRaf=requestAnimationFrame(()=>{surfRaf=0;houseApply(false);furnSync();surfHi();save();});};
function surfOpen(kind,lv,roomId,wallId,e){
  const room=()=>{const L=house.levels[lv];return L&&L.rooms.find(q=>q.id===roomId);};
  const r0=room();if(!r0)return;
  surfCur={kind,lv,room:roomId,wall:kind==='wall'?wallId:null};
  surf.textContent='';
  const x=he('button',{class:'x',type:'button','aria-label':'Fermer'},surf,'×');x.addEventListener('click',surfClose);
  const lab=t=>he('label',{},surf,t);
  const color=(parent,get,set)=>{const i=he('input',{type:'color',value:get()},parent);i.addEventListener('input',()=>{set(i.value);surfApply();});return i;};
  const sel=(opts,get,set)=>{const s=he('select',{},surf);opts.forEach(([v,t])=>{const o=he('option',{value:v},s,t);if(get()===v)o.selected=true;});s.addEventListener('change',()=>{set(s.value);surfApply();});return s;};
  const btn=(parent,t,fn)=>{const b=he('button',{class:'lvchip',type:'button'},parent,t);b.addEventListener('click',fn);return b;};
  if(kind==='floor'){
    he('h4',{},surf,'Sol — '+r0.n);
    lab('Couleur');color(surf,()=>room().c,v=>{room().c=v;});
    lab('Revêtement');sel([['plain','Uni'],['wood','Parquet'],['tile','Carrelage']],()=>room().f||'plain',v=>{room().f=v;});
  }else{
    const w=house.levels[lv].walls.find(q=>q.id===wallId),map=(f)=>{const q=room();return q[f]||(q[f]={});};
    he('h4',{},surf,'Ce mur — '+r0.n+(w?' ('+Math.round(Math.hypot(w.x2-w.x1,w.z2-w.z1)*100)/100+' m)':''));
    he('p',{style:'margin:0;color:var(--muted);font-size:12px'},surf,'Seul ce mur (côté de cette pièce) change ; il est cerclé d’orange.');
    lab('Couleur');color(surf,()=>(room().ww&&room().ww[wallId])||room().wc||'#f2eee6',v=>{map('ww')[wallId]=v;});
    lab('Matière');sel([['paint','Peinture'],['brick','Brique'],['wood','Bois'],['tile','Carrelage']],()=>(room().wmw&&room().wmw[wallId])||room().wm||'paint',v=>{map('wmw')[wallId]=v;});
    lab('Plinthe');
    const pr=he('div',{class:'row'},surf);
    color(pr,()=>{const p=room().pbw&&room().pbw[wallId];return p&&p!=='-'?p:(room().pb||'#ffffff');},v=>{map('pbw')[wallId]=v;});
    btn(pr,'Sans',()=>{map('pbw')[wallId]='-';surfApply();});
    lab('Réglages');
    const ar=he('div',{class:'row',style:'flex-wrap:wrap'},surf);
    btn(ar,'Appliquer à toute la pièce',()=>{
      const q=room(),col=(q.ww&&q.ww[wallId])||q.wc||'#f2eee6',mat=(q.wmw&&q.wmw[wallId])||q.wm||'paint',pw=q.pbw&&q.pbw[wallId],pb=pw!==undefined?(pw==='-'?'':pw):(q.pb||'');
      q.wc=col;q.wm=mat;q.pb=pb;q.ww={};q.wmw={};q.pbw={};surfApply();surfOpen(kind,lv,roomId,wallId,e);});
    btn(ar,'Revenir à la pièce',()=>{const q=room();[q.ww,q.wmw,q.pbw].forEach(m=>{if(m)delete m[wallId];});surfApply();surfOpen(kind,lv,roomId,wallId,e);});
  }
  surf.hidden=false;
  surf.style.left=Math.max(8,Math.min(e.clientX+14,innerWidth-surf.offsetWidth-8))+'px';
  surf.style.top=Math.max(8,Math.min(e.clientY+14,innerHeight-surf.offsetHeight-8))+'px';
  surfHi();
}
// ce qu'il y a sous le pointeur : un sol (pièce) ou un mur, avec le niveau, la pièce et le mur visé
window.surfPick=function(e){
  if(!house.on||walk.on||ov.classList.contains('on'))return null;
  setRay(e);
  for(const h of ray.intersectObjects(houseG.children,true)){
    const ms=Array.isArray(h.object.material)?h.object.material:[h.object.material],mt=ms[(h.face&&h.face.materialIndex)||0]||ms[0];
    if(mt&&mt.transparent&&mt.opacity<0.6)continue;   // mur fondu ou vitre : on vise ce qui est derrière
    let room=null,wall=null,lg=null;
    for(let o=h.object;o&&o!==houseG;o=o.parent){if(o.userData.room)room=o.userData.room;if(o.userData.wall)wall=o.userData.wall;if(o.parent===houseG)lg=o;}
    const lv=houseG.children.indexOf(lg);if(lv<0)continue;
    const L=house.levels[lv];
    if(room){if(ray.ray.direction.y>=0)continue;const r=L.rooms.find(q=>q.id===room);return r?{kind:'floor',lv,room,wall:null,title:'Sol — '+r.n}:null;}   // sol vu de dessus seulement
    if(wall){
      const n=h.face.normal.clone().transformDirection(h.object.matrixWorld);if(n.dot(ray.ray.direction)>0)n.negate();
      if(Math.abs(n.y)>0.5)continue;   // dessus d'un mur : rien à régler
      const px=h.point.x+n.x*0.12,pz=h.point.z+n.z*0.12;
      const r=L.rooms.find(q=>!q.z&&houseInPoly(px,pz,q.pts))||L.rooms.find(q=>houseInPoly(px,pz,q.pts));
      return r?{kind:'wall',lv,room:r.id,wall,title:'Mur — '+r.n}:null;
    }
    return null;
  }
  return null;
};
window.surfOpen=surfOpen;
document.addEventListener('pointerdown',e=>{if(!surf.hidden&&!surf.contains(e.target))surfClose();},true);
window.addEventListener('keydown',e=>{if(e.key==='Escape'&&!surf.hidden){surfClose();e.stopImmediatePropagation();}},true);
window.heAuto=autoRooms;window.heOpen=open;window.heClose=close;window.heIsOpen=()=>ov.classList.contains('on');
window.heRender=()=>{if(ov.classList.contains('on')){st.sel=null;st.det=null;st.note='';render();}};
window.addEventListener('resize',()=>{if(ov.classList.contains('on')&&st.view)fit();});

// bouton de la barre du haut (visible seulement pour un plan personnalisé)
const btn=he('button',{id:'houseBtn',title:'Plan 2D : dessiner les pièces, poser portes, fenêtres et meubles','aria-pressed':'false'});
btn.innerHTML='<svg class="i" viewBox="0 0 24 24"><path d="M3 11.5 12 4l9 7.5M5.5 10v10h13V10M10 20v-5h4v5"/></svg><span>Plan 2D</span>';
btn.addEventListener('click',open);
const mo=document.getElementById('modeOrbit');if(mo)mo.after(btn);   // sélecteur Vue 3D | Plan 2D, au milieu de la barre
// panneaux latéraux : message pour les plans personnalisés
document.querySelectorAll('.pane').forEach(p=>{
  const n=he('div',{class:'customnote'},p);
  n.innerHTML='<b>Plan personnalisé</b><br>Dessine tes pièces avec le bouton « Plan 2D » de la barre du haut. Cette section n’est pas disponible pour les plans dessinés : les murs, les sols et les lumières se règlent dans les onglets Finitions et Éclairage, les meubles dans Objets.';
});
})();

