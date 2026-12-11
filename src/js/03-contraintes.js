/* ---------- Contraintes, sélection, sauvegarde ---------- */
let tableT=1,tableTarget=1;
/* ---------- Cotes : distances entre l'élément sélectionné et les murs de sa pièce, mises à jour pendant qu'on le déplace ---------- */
const ROOMS=[
  {x0:0,x1:W,z0:0,z1:D,n:['mur de gauche','mur de droite','mur du fond',"mur d'entrée"]},
  {x0:KX1,x1:KX0,z0:KZ0,z1:KZ1,n:['mur de la fenêtre','mur de la salle','mur des meubles hauts','mur de la salle de bain']},
  // salle de bain : la paroi vitrée de la douche compte comme un mur ; la douche est une « pièce » à part (colonne de douche)
  {x0:SBX1-SHW,x1:SBX1,z0:SBZ0,z1:SBZ1,n:['porte de la douche','mur côté salle','mur d\u2019entrée','mur du fond']},
  {x0:SBX0,x1:SBX1-SHW,z0:SBZ0,z1:SBZ1,n:['mur du lave-main','porte de la douche','mur de la porte','mur du fond']},
];
let dimsOn=true,dimTxt='';
const dimG=new THREE.Group();dimG.visible=false;dimG.renderOrder=10;scene.add(dimG);
const dimParts=[0,1,2,3].map(()=>{
  const lm=new THREE.LineBasicMaterial({color:0x2f6f73,depthTest:false,transparent:true});
  const line=new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(),new THREE.Vector3()]),lm);
  const c=document.createElement('canvas');c.width=160;c.height=56;
  const tex=new THREE.CanvasTexture(c);
  const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,depthTest:false,transparent:true}));sp.scale.set(0.44,0.155,1);
  line.renderOrder=sp.renderOrder=10;dimG.add(line,sp);
  return{line,sp,c,tex,val:null};
});
function dimLabel(p,cm){
  if(p.val===cm)return;p.val=cm;
  const g=p.c.getContext('2d');g.clearRect(0,0,160,56);
  g.fillStyle='rgba(255,255,255,0.92)';g.strokeStyle='#2f6f73';g.lineWidth=3;
  g.beginPath();g.roundRect(3,3,154,50,14);g.fill();g.stroke();
  g.fillStyle='#1f2a2e';g.font='600 30px system-ui,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(cm+' cm',80,29);
  p.tex.needsUpdate=true;
}
function itemBox(it){
  const[x0,x1,z0,z1]=footprint(it),r=it.obj.rotation.y,c=Math.cos(r),s=Math.sin(r),o=it.obj.position;
  let a=1e9,b=-1e9,e=1e9,f=-1e9;
  [[x0,z0],[x1,z0],[x0,z1],[x1,z1]].forEach(([lx,lz])=>{const wx=lx*c+lz*s,wz=-lx*s+lz*c;a=Math.min(a,wx);b=Math.max(b,wx);e=Math.min(e,wz);f=Math.max(f,wz);});
  return[o.x+a,o.x+b,o.z+e,o.z+f];
}
function updateDims(){
  const it=selected;
  const room=it&&dimsOn&&!it.fixed&&it.obj.visible&&!walk.on&&it.w&&(it.gen?furnRoomBox(it):ROOMS.find(R=>{const o=it.obj.position;return o.x>=R.x0-0.01&&o.x<=R.x1+0.01&&o.z>=R.z0-0.01&&o.z<=R.z1+0.01;}));
  dimG.visible=!!room;
  const el=document.getElementById('selDist');
  if(!room){if(el&&dimTxt){el.textContent='';dimTxt='';}return;}
  const[bx0,bx1,bz0,bz1]=itemBox(it),cx=(bx0+bx1)/2,cz=(bz0+bz1)/2,y=0.03;
  const segs=[[room.x0,cz,bx0,cz],[bx1,cz,room.x1,cz],[cx,room.z0,cx,bz0],[cx,bz1,cx,room.z1]];
  const txt=[];
  segs.forEach(([ax,az,bx,bz],i)=>{
    const p=dimParts[i],d=Math.max(0,Math.round(Math.hypot(bx-ax,bz-az)*100*Math.sign((bx-ax)+(bz-az)||1)));
    txt.push(room.n[i]+' '+d+' cm');
    const show=d>=1;p.line.visible=p.sp.visible=show;if(!show)return;
    const pos=p.line.geometry.attributes.position;pos.setXYZ(0,ax,y,az);pos.setXYZ(1,bx,y,bz);pos.needsUpdate=true;p.line.geometry.computeBoundingSphere();
    p.sp.position.set((ax+bx)/2,0.12,(az+bz)/2);dimLabel(p,d);
  });
  const t='Distances aux murs : '+txt.join(' · ');
  if(el&&t!==dimTxt){el.textContent=t;dimTxt=t;}
}
function footprint(it){
  if(it===sofaItem){const extra=Math.max(0,sofaBackLen()-0.18)*ease(sofaBackT);return[-it.w/2,it.w/2,-it.d/2-extra,it.d/2];}
  return[-it.w/2,it.w/2,-it.d/2,it.d/2];
}
function clampItem(it){
  if(it.gen){furnClamp(it);return;}
  if(it.wallSnap){snapWall(it);if(selected===it)showSel(it);return;}
  if(it.snapFn){it.snapFn(it);return;}
  if(it.id==='fan'){const R=fanSize.d/2;it.obj.position.x=Math.min(W-R,Math.max(R,it.obj.position.x));it.obj.position.z=Math.min(D-R,Math.max(R,it.obj.position.z));if(selected===it)showSel(it);return;}
  const bx0=it.bounds?it.bounds.x0:0,bx1=it.bounds?it.bounds.x1:W,bz0=it.bounds?it.bounds.z0:0,bz1=it.bounds?it.bounds.z1:D;
  const[x0,x1,z0,z1]=footprint(it),r=it.obj.rotation.y,c=Math.cos(r),s=Math.sin(r);
  let mnx=1e9,mxx=-1e9,mnz=1e9,mxz=-1e9;
  [[x0,z0],[x1,z0],[x0,z1],[x1,z1]].forEach(([lx,lz])=>{
    const wx=lx*c+lz*s,wz=-lx*s+lz*c;
    mnx=Math.min(mnx,wx);mxx=Math.max(mxx,wx);mnz=Math.min(mnz,wz);mxz=Math.max(mxz,wz);
  });
  let ex0=bx0;
  // renfoncement : l'objet peut y entrer s'il tient dans sa largeur (et sa hauteur)
  if(it.niche){const n=it.niche,pz=it.obj.position.z;if(pz+mnz>=n.z0-0.005&&pz+mxz<=n.z1+0.005)ex0=n.x0;}
  it.obj.position.x=Math.min(bx1-mxx,Math.max(ex0-mnx,it.obj.position.x));
  it.obj.position.z=Math.min(bz1-mxz,Math.max(bz0-mnz,it.obj.position.z));
}
const selBox=new THREE.BoxHelper(undefined,0x2f8f93);selBox.visible=false;scene.add(selBox);
const selEl=document.getElementById('sel'),rotBtn=document.getElementById('rotBtn'),rot15Btn=document.getElementById('rot15Btn');
const delBtn=document.getElementById('delBtn'),restoreBtn=document.getElementById('restoreBtn'),freezeBtn=document.getElementById('freezeBtn');
// Supprimables : le décor du jardin, la grande plante et les chaises (les meubles se masquent avec « Afficher »).
const isRemovable=it=>!!it.gen||!!it.deco||it.id==='plant'||it.id==='cshelf'||it.id==='mirror'||it.id==='ac'||it.id==='combi'||it.id.startsWith('chair');
function removeSelected(){
  if(!selected||!isRemovable(selected)||isLocked(selected))return;
  if(selected.gen){const n=selected.nameH;furnRemove(selected);selEl.innerHTML='<strong>'+n+'</strong> supprimé (Ctrl+Z pour annuler).';return;}
  const name=selected.name;removed.add(selected.id);select(null);applyShow();save();
  selEl.innerHTML='<strong>'+name+'</strong> supprimé. « Remettre les éléments supprimés » le fait revenir.';
}
delBtn.addEventListener('click',removeSelected);
document.getElementById('deselBtn').addEventListener('click',()=>select(null));
// onglets de la barre latérale : un clic ouvre le panneau, un second clic sur le même onglet le referme ;
// l'onglet ouvert est mémorisé sur cet appareil
const TAB_KEY='studio3d-tab';
function setTab(name){
  const tabs=[...document.querySelectorAll('#rail [data-tab]')];
  if(!tabs.some(t=>t.dataset.tab===name))name='';
  tabs.forEach(t=>t.setAttribute('aria-selected',String(t.dataset.tab===name)));
  document.querySelectorAll('#side .pane').forEach(p=>p.classList.toggle('on',p.dataset.pane===name));
  document.body.classList.toggle('side-closed',!name);
  try{localStorage.setItem(TAB_KEY,name);}catch(e){}
}
document.querySelectorAll('#rail [data-tab]').forEach(t=>t.addEventListener('click',()=>{
  setTab(t.getAttribute('aria-selected')==='true'?'':t.dataset.tab);
}));
document.querySelectorAll('#side [data-close]').forEach(b=>b.addEventListener('click',()=>setTab('')));
{
  let v='objects';
  try{const s=localStorage.getItem(TAB_KEY);if(s!==null)v=s;}catch(e){}
  if(window.innerWidth<=960)v='';   // petit écran : la vue 3D d'abord
  setTab(v);
}
restoreBtn.addEventListener('click',()=>{removed.clear();applyShow();save();});
function syncFreeze(){
  tip(freezeBtn,frozen?'Défiger les éléments':'Figer les éléments');freezeBtn.classList.toggle('barred',frozen);
  freezeBtn.setAttribute('aria-pressed',String(frozen));
  if(frozen||!selected)select(null);
}
freezeBtn.addEventListener('click',()=>{frozen=!frozen;syncFreeze();save();});
window.addEventListener('keydown',e=>{
  if((e.key==='Delete'||e.key==='Backspace')&&selected&&!/INPUT|TEXTAREA/.test(document.activeElement.tagName)){e.preventDefault();removeSelected();}
});
const selCard=document.getElementById('selCard'),panelEl=document.getElementById('panel');
function select(it){
  const was=selected;selected=it;
  selCard.classList.toggle('active',!!it);
  if(it&&it!==was)panelEl.scrollTo({top:0,behavior:reduceMotion?'auto':'smooth'});
  selBox.visible=!!it;
  if(it){selBox.setFromObject(it.obj);showSel(it);}
  else{selEl.textContent=frozen?'Éléments figés : plus rien n\u2019est sélectionnable. Clique sur « Défiger les éléments » pour les modifier.':'Clique sur un meuble pour le sélectionner.';document.getElementById('sofaSizes').classList.remove('on');document.getElementById('wardSizes').classList.remove('on');document.getElementById('wardColors').classList.remove('on');document.getElementById('bedColors').classList.remove('on');document.getElementById('armColors').classList.remove('on');['tableColors','chairColors','fanSizes','sofaColors','bathDoorColors','showerColors','washerColors','tapColors','shelfSizes','shelfColors','basinColors','wcSet','cshelfSizes','cshelfColors','mirrorSizes','mirrorColors','acSizes','acColors','fireSizes','fireColors','ctSizes','ctColors','artSizes','art1Colors','art2Colors','art3Colors','kwin2Sizes','kwin2Colors','furnSizes','furnColors'].forEach(i=>document.getElementById(i).classList.remove('on'));document.getElementById('tableSizes').classList.remove('on');document.getElementById('tableNote').hidden=true;}
  rotBtn.disabled=rot15Btn.disabled=!it||!!it.wallSnap||!!it.fixed||!!it.noRotate||isLocked(it);
  if(it&&it.onRotate)rot15Btn.disabled=true;
  delBtn.disabled=!it||!isRemovable(it)||isLocked(it);
}
function showSel(it){
  document.getElementById('sofaSizes').classList.toggle('on',it===sofaItem);
  document.getElementById('wardSizes').classList.toggle('on',it===wardItem);
  document.getElementById('wardColors').classList.toggle('on',it===wardItem);
  document.getElementById('bedColors').classList.toggle('on',it===bedItem);
  document.getElementById('armColors').classList.toggle('on',it===armItem);
  document.getElementById('tableSizes').classList.toggle('on',it===tableItem);
  document.getElementById('tableColors').classList.toggle('on',it===tableItem);
  document.getElementById('sofaColors').classList.toggle('on',it===sofaItem);
  document.getElementById('chairColors').classList.toggle('on',it.id.startsWith('chair'));
  document.getElementById('fanSizes').classList.toggle('on',it.id==='fan');
  document.getElementById('bathDoorColors').classList.toggle('on',it.id==='bathdoor');
  document.getElementById('showerColors').classList.toggle('on',it.id==='shower');
  document.getElementById('washerColors').classList.toggle('on',it.id==='washer');
  document.getElementById('basinColors').classList.toggle('on',it.id==='basin');
  document.getElementById('wcSet').classList.toggle('on',it.id==='wc');
  document.getElementById('kwin2Sizes').classList.toggle('on',it.id==='kwin2');
  document.getElementById('furnSizes').classList.toggle('on',!!it.gen);
  document.getElementById('furnColors').classList.toggle('on',!!it.gen);
  if(it.gen&&window.furnUI)window.furnUI(it);
  document.getElementById('kwin2Colors').classList.toggle('on',it.id==='kwin2');
  document.getElementById('shelfSizes').classList.toggle('on',it.id==='shelf');
  document.getElementById('shelfColors').classList.toggle('on',it.id==='shelf');
  document.getElementById('cshelfSizes').classList.toggle('on',it.id==='cshelf');
  document.getElementById('mirrorSizes').classList.toggle('on',it.id==='mirror');
  document.getElementById('mirrorColors').classList.toggle('on',it.id==='mirror');
  document.getElementById('acSizes').classList.toggle('on',it.id==='ac');
  document.getElementById('fireSizes').classList.toggle('on',it.id==='fire');
  document.getElementById('ctSizes').classList.toggle('on',it.id==='coffee');
  document.getElementById('ctColors').classList.toggle('on',it.id==='coffee');
  document.getElementById('fireColors').classList.toggle('on',it.id==='fire');
  document.getElementById('artSizes').classList.toggle('on',/^art\d$/.test(it.id));
  ['art1','art2','art3'].forEach(k=>document.getElementById(k+'Colors').classList.toggle('on',it.id===k));
  if(/^art\d$/.test(it.id))syncArtInputs();
  document.getElementById('acColors').classList.toggle('on',it.id==='ac');
  document.getElementById('cshelfColors').classList.toggle('on',it.id==='cshelf');
  document.getElementById('tapColors').classList.toggle('on',it.id==='shower'||it.id==='basin'||it.id==='showercol');
  if(it!==tableItem)document.getElementById('tableNote').hidden=true;
  selEl.innerHTML='<strong>'+(it.gen?it.nameH:it.name)+'</strong>'+(it.wallSnap?wallInfo(it):it.id==='fan'?fanInfo():it.info)+'<span class="seldist" id="selDist"></span>';dimTxt='';
}
function rotate(deg){
  if(!selected||selected.wallSnap||selected.fixed||selected.noRotate||isLocked(selected))return;
  if(selected.onRotate){if(Math.abs(deg)>=90){selected.onRotate();save();}return;}   // pivot propre à l'élément (étagère d'angle)
  selected.obj.rotation.y+=deg*Math.PI/180;
  clampItem(selected);save();
}
const sIn={w:document.getElementById('sofaW'),d:document.getElementById('sofaD'),h:document.getElementById('sofaH')};
const sLim={w:[100,300],d:[60,120],h:[60,110]};
function syncSofaInputs(){for(const k in sIn)sIn[k].value=Math.round(sofaSize[k]*100);}
for(const k in sIn){
  sIn[k].addEventListener('change',()=>{
    let v=parseFloat(sIn[k].value);
    if(isNaN(v))v=sofaSize[k]*100;
    v=Math.min(sLim[k][1],Math.max(sLim[k][0],v));
    sofaSize[k]=v/100;sIn[k].value=Math.round(v);
    buildSofa();sofaInfo();clampItem(sofaItem);
    if(selected===sofaItem){selBox.setFromObject(sofa);showSel(sofaItem);}
    save();
  });
}
const tIn={w:document.getElementById('tableW'),d:document.getElementById('tableD'),h:document.getElementById('tableH')};
const tLim={w:[40,160],d:[30,90],h:[60,110]};
const tNote=document.getElementById('tableNote');
function syncTableInputs(){for(const k in tIn)tIn[k].value=Math.round(tableSize[k]*100);}
for(const k in tIn){
  tIn[k].addEventListener('change',()=>{
    let v=parseFloat(tIn[k].value);
    if(isNaN(v))v=tableSize[k]*100;
    v=Math.min(tLim[k][1],Math.max(tLim[k][0],v));
    tableSize[k]=v/100;
    const msg=[];
    // repliée, le plateau pend contre le mur : il ne doit pas toucher le sol
    const maxD=Math.floor((tableSize.h-0.05)*20)/20;
    if(tableSize.d>maxD){tableSize.d=maxD;msg.push('profondeur limitée à '+Math.round(maxD*100)+' cm, sinon le plateau replié toucherait le sol');}
    tNote.hidden=!msg.length;tNote.textContent=msg.length?'Ajusté : '+msg.join(', ')+'.':'';
    syncTableInputs();
    buildTable();poseTable(tableT);tableInfo();clampItem(tableItem);
    if(selected===tableItem){selBox.setFromObject(table);showSel(tableItem);}
    save();
  });
}
const wIn={w:document.getElementById('wardW'),d:document.getElementById('wardD'),h:document.getElementById('wardH')};
const wLim={w:[50,130],d:[35,75],h:[120,260]};
function syncWardInputs(){for(const k in wIn)wIn[k].value=Math.round(wardSize[k]*100);}
for(const k in wIn){
  wIn[k].addEventListener('change',()=>{
    let v=parseFloat(wIn[k].value);
    if(isNaN(v))v=wardSize[k]*100;
    v=Math.min(wLim[k][1],Math.max(wLim[k][0],v));
    wardSize[k]=v/100;wIn[k].value=Math.round(v);
    buildWardrobe();wardInfo();clampItem(wardItem);
    if(selected===wardItem){selBox.setFromObject(ward);showSel(wardItem);}
    save();
  });
}
rotBtn.addEventListener('click',()=>rotate(90));
rot15Btn.addEventListener('click',()=>rotate(15));
window.addEventListener('keydown',e=>{if((e.key==='r'||e.key==='R')&&selected&&!/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)){rotate(e.shiftKey?15:90);}});

function applyDefaults(){
  items.forEach(it=>{if(isLocked(it))return;it.obj.position.set(it.def.x,0,it.def.z);it.obj.rotation.y=it.def.r;});
  items.forEach(it=>{if(it.wallSnap&&!isLocked(it))snapWall(it);});
  if(!isLocked(combiItem)){combiOn=COMBI_DEF_ON;combiFree={sid:'',lx:0,lz:0,lr:0};combiAt=Object.assign({},COMBI_DEF);combiQ=0;}
  placeCombi();
}
const showState={bed:true,sofa:true,table:true,chairs:true,wardrobe:true,fan:true,plant:true,garden:true,mountains:true,kitchen:true,bath:true,shelf:true,fire:true,coffee:true,art1:true,art2:true,art3:true};
function groupItems(k){
  if(k==='bed')return[bedItem];
  if(k==='sofa')return[sofaItem];
  if(k==='table')return[tableItem];
  if(k==='wardrobe')return[wardItem];
  if(k==='fan')return[fanItem];
  if(k==='garden'||k==='mountains')return[];
  if(k==='shelf')return[shelfItem];
  if(k==='fire')return[fireItem];
  if(k==='coffee')return[coffeeItem];
  if(/^art\d$/.test(k))return[artItems[+k[3]-1]];
  if(k==='kitchen')return[kitchenItem,combiItem,washerItem,cshelfItem,acItem];
  if(k==='bath')return[wcItem,basinItem,showerColItem,mirrorItem];
  if(k==='plant')return[plantItem];
  return items.filter(i=>i.id.startsWith('chair'));
}
function applyShow(){
  for(const k in showState){
    groupItems(k).forEach(it=>{it.obj.visible=showState[k]&&!removed.has(it.id)&&!hiddenIds.has(it.id);if(!it.obj.visible&&selected===it)select(null);});
    if(k==='garden')gardenG.visible=showState[k];
    if(k==='mountains'&&gardenBack)gardenBack.visible=showState[k];
    if(k==='kitchen'){kitchenG.visible=showState[k];kitchenWalls.forEach(g=>g.visible=showState[k]);}
    if(k==='bath'){bathG.visible=showState[k];bathWalls.forEach(g=>g.visible=showState[k]);}
    const b=document.querySelector('[data-show="'+k+'"]');
    if(b)b.setAttribute('aria-pressed',String(showState[k]));
  }
  decor.forEach(d=>{d.obj.visible=!removed.has(d.id)&&!hiddenIds.has(d.id);if(!d.obj.visible&&selected===d)select(null);});
  // éléments fixes sans groupe d'affichage : masquables un par un
  [armItem,bathDoorItem,showerItem,kWin2Item].forEach(it=>{if(!it)return;it.obj.visible=!hiddenIds.has(it.id);if(!it.obj.visible&&selected===it)select(null);});
  items.forEach(it=>{if(hiddenIds.has(it.id)&&it.obj.visible){it.obj.visible=false;if(selected===it)select(null);}});
  if(!showState.kitchen)shelfItem.obj.visible=false;   // la tablette suit la cuisine
  furnVis();
  const nRemoved=[...removed].filter(id=>decor.some(d=>d.id===id)||items.some(i=>i.id===id&&isRemovable(i))).length;
  restoreBtn.hidden=!nRemoved;tip(restoreBtn,'Remettre les éléments supprimés ('+nRemoved+')');document.getElementById('restoreN').textContent=nRemoved;
  document.getElementById('fanBtn').disabled=!showState.fan;
  document.getElementById('fanLampBtn').disabled=!showState.fan;
  document.getElementById('bedSpotBtn').disabled=!showState.bed;
  document.getElementById('kCeilBtn').disabled=!showState.kitchen;
  document.getElementById('kUnderBtn').disabled=!showState.kitchen;
  document.getElementById('bathBtn').disabled=!showState.bath;
  [['bed','bed'],['fan','fan'],['kCeil','kitchen'],['kUnder','kitchen'],['bath','bath']].forEach(([d,k])=>{const r=document.querySelector('[data-dim="'+d+'"]');if(r)r.disabled=!showState[k];});
}
document.querySelectorAll('[data-show]').forEach(b=>b.addEventListener('click',()=>{
  const k=b.dataset.show;showState[k]=!showState[k];applyShow();save();
}));
