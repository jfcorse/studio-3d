/* ---------- Matériaux ---------- */
const M={
  floor:new THREE.MeshStandardMaterial({map:granito('#e9dcc0',GRANITO_BEIGE),roughness:0.38,metalness:0.02}),
  slab:new THREE.MeshStandardMaterial({color:0x8e9699,roughness:1}),
  paint:new THREE.MeshStandardMaterial({color:0xf6f5f1,roughness:0.6}),
  frame:new THREE.MeshStandardMaterial({color:0xf3f3f0,roughness:0.45}),
  amber:(()=>{const b=hammered();return new THREE.MeshStandardMaterial({color:0xf0a43a,roughness:0.25,metalness:0.05,bumpMap:b,bumpScale:0.012,transparent:true,opacity:0.72,emissive:0x5a2c00,emissiveIntensity:0.25});})(),
  glass:new THREE.MeshStandardMaterial({color:0xcfe6ee,roughness:0.05,metalness:0.1,transparent:true,opacity:0.28,depthWrite:false}),
  door:new THREE.MeshStandardMaterial({color:0xeeebe4,roughness:0.55}),
  doorPanel:new THREE.MeshStandardMaterial({color:0xe4e0d7,roughness:0.6}),
  oak:new THREE.MeshStandardMaterial({color:0xcfae80,roughness:0.7}),
  oakIn:new THREE.MeshStandardMaterial({color:0xdcc4a0,roughness:0.8}),
  metal:new THREE.MeshStandardMaterial({color:0x8c9094,roughness:0.3,metalness:0.8}),
  dark:new THREE.MeshStandardMaterial({color:0x3a3f43,roughness:0.5,metalness:0.4}),
  bedGrey:new THREE.MeshStandardMaterial({color:0xc9ccd0,roughness:0.5}),
  bedWhite:new THREE.MeshStandardMaterial({color:0xf4f4f1,roughness:0.5,emissive:0x222222}),
  yellow:new THREE.MeshStandardMaterial({color:0xe6c65a,roughness:0.55}),
  mattress:new THREE.MeshStandardMaterial({color:0xf7f6f2,roughness:1}),
  duvet:new THREE.MeshStandardMaterial({color:0xd9dde3,roughness:0.95}),
  pillow:new THREE.MeshStandardMaterial({color:0xfbfaf6,roughness:1}),
  sofa:new THREE.MeshStandardMaterial({color:0x8f9c98,roughness:0.95}),
  sofaDark:new THREE.MeshStandardMaterial({color:0x76837f,roughness:0.95}),
};

function box(parent,mat,x0,x1,y0,y1,z0,z1,cast=true){
  const m=new THREE.Mesh(new THREE.BoxGeometry(x1-x0,y1-y0,z1-z0),mat);
  m.position.set((x0+x1)/2,(y0+y1)/2,(z0+z1)/2);
  m.castShadow=cast;m.receiveShadow=true;parent.add(m);return m;
}
function cyl(parent,mat,x,y0,y1,z,r=0.015){
  const m=new THREE.Mesh(new THREE.CylinderGeometry(r,r,y1-y0,10),mat);
  m.position.set(x,(y0+y1)/2,z);m.castShadow=true;parent.add(m);return m;
}

/* ---------- Sol ---------- */
box(scene,M.slab,-TL,W+T,-0.08,0,-T,D+T,false);
const floor=new THREE.Mesh(new THREE.PlaneGeometry(W,D),M.floor);
floor.rotation.x=-Math.PI/2;floor.position.set(W/2,0.001,D/2);floor.receiveShadow=true;
scene.add(floor);

/* ---------- Murs ---------- */
const walls=[];
function wall(nx,nz,build,extra){
  const g=new THREE.Group(),mat=M.paint.clone();build(g,mat);scene.add(g);
  walls.push({g,mat,n:new THREE.Vector2(nx,nz),op:1,extra:extra||[]});
  return g;
}
M.tableWood=M.oak.clone();M.chairWood=M.oak.clone();M.chairFrame=M.dark.clone();
M.reveal=new THREE.MeshStandardMaterial({color:0xf6f5f1,roughness:0.6});   // ébrasements des portes-fenêtres
wall(-1,0,(g,m)=>{
  // habillage des ébrasements (joues + tableau haut), teinte indépendante du mur
  [0.48,2.64].forEach(z0=>{
    const z1=z0+1.00;
    box(g,M.reveal,-TL,0.001,0,OH,z0,z0+0.004,false);
    box(g,M.reveal,-TL,0.001,0,OH,z1-0.004,z1,false);
    box(g,M.reveal,-TL,0.001,OH-0.004,OH,z0,z1,false);
  });
  box(g,m,-TL,0,0,H,-T,0.48);
  box(g,m,-TL,0,OH,H,0.48,1.48);
  box(g,m,-TL,0,0,H,1.48,2.64);
  box(g,m,-TL,0,OH,H,2.64,3.64);
  box(g,m,-TL,0,0,H,3.64,D+T);
},[M.reveal]);
wall(0,-1,(g,m)=>{ box(g,m,0,W,0,H,-T,0); });
wall(1,0,(g,m)=>{ box(g,m,W,W+T,0,H,-T,D+T); });
const doorX0=W-0.145-0.80, doorX1=W-0.145;
wall(0,1,(g,m)=>{
  box(g,m,0,0.77,0,H,D,D+T);
  box(g,m,0.77,1.89,1.27,H,D,D+T);
  box(g,m,1.89,doorX0,0,H,D,D+T);
  box(g,m,doorX0,doorX1,2.04,H,D,D+T);
  box(g,m,doorX1,W,0,H,D,D+T);
});

/* ---------- Armoire encastrée ---------- */
const arm=new THREE.Group();scene.add(arm);
box(arm,M.oakIn,0.77,1.89,0,0.03,D,D+0.30);
box(arm,M.oakIn,0.77,1.89,1.24,1.27,D,D+0.30);
box(arm,M.oakIn,0.77,0.79,0,1.27,D,D+0.30);
box(arm,M.oakIn,1.87,1.89,0,1.27,D,D+0.30);
box(arm,M.oakIn,0.77,1.89,0,1.27,D+0.28,D+0.30);
box(arm,M.oakIn,0.79,1.87,0.62,0.64,D+0.01,D+0.28);
M.armWood=M.oak.clone();
box(arm,M.armWood,0.77,0.83,0,1.27,D-0.005,D+0.02);
box(arm,M.armWood,1.83,1.89,0,1.27,D-0.005,D+0.02);

/* ---------- Battants ---------- */
function leaf({w,h,t=0.045,glass=false,halfGlass=false,mat=M.door,handleY=1.02}){
  const g=new THREE.Group();
  if(halfGlass){
    // partie basse pleine, partie haute vitrée en verre martelé ambré
    const f=0.055,mid=h/2;
    box(g,mat,0.005,w,0,mid,-t/2,t/2);
    box(g,mat,0.005,w,mid,mid+0.04,-t/2,t/2);
    box(g,mat,0.005,w,h-f,h,-t/2,t/2);
    box(g,mat,0.005,0.005+f,mid,h,-t/2,t/2);
    box(g,mat,w-f,w,mid,h,-t/2,t/2);
    box(g,M.amber,0.005+f,w-f,mid+0.04,h-f,-0.004,0.004,false);
  }else if(glass){
    const f=0.075;
    box(g,M.frame,0.005,w,0,f+0.07,-t/2,t/2);
    box(g,M.frame,0.005,w,h-f,h,-t/2,t/2);
    box(g,M.frame,0.005,f,0,h,-t/2,t/2);
    box(g,M.frame,w-f,w,0,h,-t/2,t/2);
    box(g,M.glass,f,w-f,f+0.07,h-f,-0.006,0.006,false);
  }else{
    box(g,mat,0.005,w,0,h,-t/2,t/2);
    if(mat===M.door){
      box(g,M.doorPanel,0.11,w-0.11,0.16,h*0.46,-t/2-0.004,t/2+0.004);
      box(g,M.doorPanel,0.11,w-0.11,h*0.52,h-0.14,-t/2-0.004,t/2+0.004);
    }
  }
  const hy=Math.min(handleY,h*0.55);
  box(g,M.metal,w-0.10,w-0.07,hy-0.08,hy+0.08,-t/2-0.035,t/2+0.035);
  return g;
}
// Éléments ouvrables : chaque porte (ou paire de vantaux) a son propre état d'ouverture.
// Un clic dessus l'ouvre ou la ferme ; « Ouvrir les portes » les ouvre ou les ferme toutes.
const openables=[];
function openable(id,apply,objs,speed=1.1){
  const o={id,t:0,target:0,apply,objs,speed};openables.push(o);return o;
}
const swing=ps=>e=>ps.forEach(p=>{const h=p.userData.hinge;p.rotation.y=h.closed+(h.open-h.closed)*e;});
function hinge(lf,x,y,z,closed,open){
  const p=new THREE.Group();p.position.set(x,y,z);p.add(lf);p.rotation.y=closed;scene.add(p);
  p.userData.hinge={closed,open};
  return p;
}
function markOpenable(o,...objs){objs.forEach(ob=>ob.userData.openable=o);return o;}
// Portes-fenêtres anciennes : dormant au fond de l'ébrasement, imposte vitrée à 2 carreaux,
// 2 vantaux avec soubassement plein, grand vitrage et voilage ; ils s'ouvrent dans l'ébrasement.
M.sill=new THREE.MeshStandardMaterial({color:0xd9d3c7,roughness:0.6});
M.voile=new THREE.MeshStandardMaterial({color:0xffffff,roughness:1,transparent:true,opacity:0.55,side:THREE.DoubleSide,depthWrite:false});
function frenchLeaf(w,h,side){   // side : signe de la face côté pièce en z local
  const g=new THREE.Group(),t=0.045,f=0.065,pb=0.42;
  box(g,M.frame,0.005,w,0,pb,-t/2,t/2);                    // soubassement plein
  box(g,M.doorPanel,0.07,w-0.06,0.08,pb-0.07,-t/2-0.004,t/2+0.004);
  box(g,M.frame,0.005,w,h-f,h,-t/2,t/2);
  box(g,M.frame,0.005,0.005+f,pb,h,-t/2,t/2);
  box(g,M.frame,w-f,w,pb,h,-t/2,t/2);
  box(g,M.glass,0.005+f,w-f,pb,h-f,-0.005,0.005,false);
  // voilage froncé côté pièce, tenu par deux tringles
  const vz=side*(t/2+0.012);
  const v=new THREE.Mesh(new THREE.PlaneGeometry(w-2*f+0.02,h-f-pb-0.06,8,1),M.voile);
  const pos=v.geometry.attributes.position;
  for(let i=0;i<pos.count;i++)pos.setZ(i,Math.sin(pos.getX(i)*60)*0.006);
  v.geometry.computeVertexNormals();
  v.position.set(w/2,(pb+h-f)/2,vz);g.add(v);
  [pb+0.03,h-f-0.03].forEach(y=>box(g,M.metal,0.005+f-0.01,w-f+0.01,y-0.005,y+0.005,vz-0.004,vz+0.004,false));
  box(g,M.metal,w-0.05,w-0.03,1.02,1.18,-t/2-0.03,t/2+0.03);   // crémone
  return g;
}
function frenchWindow(z0,tiledSill){
  const z1=z0+1.00,fw=0.06,ft=0.07,fx0=FX-ft/2,fx1=FX+ft/2;
  if(!tiledSill)box(scene,M.sill,-TL,0.005,0,0.015,z0,z1,false);          // seuil (côté cuisine : carrelé, posé avec le sol de la cuisine)
  box(scene,M.frame,fx0,fx1,0,OH,z0,z0+fw);                // dormant
  box(scene,M.frame,fx0,fx1,0,OH,z1-fw,z1);
  box(scene,M.frame,fx0,fx1,OH-fw,OH,z0,z1);
  box(scene,M.frame,fx0,fx1,LH,LH+0.07,z0,z1);             // traverse d'imposte
  const zm=(z0+z1)/2;
  box(scene,M.frame,fx0,fx1,LH+0.07,OH-fw,zm-0.025,zm+0.025);
  box(scene,M.glass,FX-0.005,FX+0.005,LH+0.07,OH-fw,z0+fw,z1-fw,false);
  const lw=(1.00-2*fw)/2-0.003;
  const a=hinge(frenchLeaf(lw,LH-0.03,-1),FX,0.02,z0+fw,-Math.PI/2,-0.06);
  const b=hinge(frenchLeaf(lw,LH-0.03,1),FX,0.02,z1-fw, Math.PI/2, 0.06);
  markOpenable(openable('fw'+z0,swing([a,b]),()=>[a,b]),a,b);
}
frenchWindow(0.48);
frenchWindow(2.64,true);

/* ---------- Pièce voisine : la cuisine, derrière la porte-fenêtre de gauche (près de l'entrée) ---------- */
// En entrant par la porte-fenêtre : mur de droite 1,65 m (profondeur), mur d'en face 2,00 m (largeur).
// Le mur du fond de la cuisine est supposé dans le prolongement du mur d'entrée du studio (z = D).
const KD=1.65,KZ1=D,KZ0=KZ1-2.00,KX0=-TL,KX1=-TL-KD,KT=0.20;
const kitchenG=new THREE.Group();scene.add(kitchenG);
const kitchenWalls=[];
// salle de bain : groupe à part, pour l'afficher ou la masquer indépendamment de la cuisine
const bathG=new THREE.Group();scene.add(bathG);
const bathWalls=[];
/* Carrelage de 120 × 120 cm (cuisine et salle de bain) : la texture contient 2 × 2 carreaux et joints fins.
   Calepinage centré sur la pièce : on centre un joint ou un carreau, selon ce qui laisse les coupes les plus larges. */
function tileLayout(L){   // renvoie [repeat, offset] pour une longueur de pièce L (m)
  const T=1.2,cutJ=(L/2)%T||T,cutT=(L/2+T/2)%T||T,rep=L/(2*T);
  return[rep,cutJ>=cutT?0.5-rep/2:0.25-rep/2];   // joint au centre (u ≡ 0 mod ½) ou carreau au centre (u ≡ ¼ mod ½)
}
function floorTiles(base,Lx,Lz,seed){
  const S=512,c=document.createElement('canvas');c.width=c.height=S;
  const g=c.getContext('2d'),r=rng(seed||19);
  g.fillStyle=shade(base,-0.25);g.fillRect(0,0,S,S);   // joints
  for(let i=0;i<2;i++)for(let j=0;j<2;j++){
    const x=i*256,y=j*256;
    g.fillStyle=shade(base,(r()-0.5)*0.10);g.fillRect(x+1,y+1,254,254);
    for(let k=0;k<260;k++){g.fillStyle=shade(base,(r()-0.5)*0.16);g.globalAlpha=0.35;g.fillRect(x+1+r()*252,y+1+r()*252,1+r()*2,1+r()*2);}
    g.globalAlpha=1;
  }
  const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;
  const[rx,ox]=tileLayout(Lx),[rz,oz]=tileLayout(Lz);
  t.repeat.set(rx,rz);t.offset.set(ox,oz);t.anisotropy=renderer.capabilities.getMaxAnisotropy();t.encoding=THREE.sRGBEncoding;
  return t;
}
const tomette=base=>{const t=floorTiles(base,KD,KZ1-KZ0,19);t.repeat.set(1,1);t.offset.set(0,0);return t;};   // sol de la cuisine (couleur réglable)
const bathFloorTex=base=>{const t=floorTiles(base,KD,1.02,23);t.repeat.set(1,1);t.offset.set(0,0);return t;};   // sol de la salle de bain (couleur réglable)
/* Pose continue : cuisine, seuils et salle de bain partagent la même grille de carreaux de 120 cm,
   calée sur un joint au centre de la cuisine. Chaque morceau de sol reçoit des UV en coordonnées du monde. */
const TILE_GX=(KX0+KX1)/2,TILE_GZ=(KZ0+KZ1)/2;
function tiledFloor(parent,mat,x0,x1,z0,z1,y){
  const geo=new THREE.PlaneGeometry(x1-x0,z1-z0),uv=geo.attributes.uv,pos=geo.attributes.position;
  for(let i=0;i<uv.count;i++){
    const wx=(x0+x1)/2+pos.getX(i),wz=(z0+z1)/2-pos.getY(i);   // le plan est couché : y local → −z
    uv.setXY(i,(wx-TILE_GX)/2.4,-(wz-TILE_GZ)/2.4);            // la texture contient 2 × 2 carreaux
  }
  const m=new THREE.Mesh(geo,mat);m.rotation.x=-Math.PI/2;m.position.set((x0+x1)/2,y,(z0+z1)/2);m.receiveShadow=true;parent.add(m);return m;
}
M.kitchenFloor=new THREE.MeshStandardMaterial({map:tomette('#8a4a33'),roughness:0.55});
tiledFloor(kitchenG,M.kitchenFloor,KX1,KX0,KZ0,KZ1,0.001);
tiledFloor(kitchenG,M.kitchenFloor,-TL,0,2.64,3.64,0.002);   // seuil de la porte-fenêtre pièce principale ↔ cuisine, pose continue
// murs de la cuisine (ils s'effacent eux aussi côté caméra)
/* Mur de la cuisine en face de la porte : fenêtre 92 × 129 cm (4 cm de mur à sa gauche en entrant) et, dessous,
   un renfoncement de 65 × 86 cm sur 25 cm de profondeur (pour le lave-linge). Mur de 45 cm d'épaisseur ;
   la fenêtre est posée juste au-dessus du renfoncement (86 cm), il reste environ 79 cm de mur au-dessus. */
const KFT=0.45;                                        // épaisseur de ce mur (45 cm)
const WINZ1=KZ1-0.04,WINZ0=WINZ1-0.92,WINY0=0.86,WINY1=WINY0+1.29;   // fenêtre
const NICHEW=0.65,NICHED=0.25,NICHEH=0.86,NICHEZ1=KZ1,NICHEZ0=NICHEZ1-NICHEW;   // renfoncement, collé au mur de gauche de la cuisine
const kitchenFarG=wall(-1,0,(g,m)=>{
  const x0=KX1-KFT,x1=KX1;
  box(g,m,x0,x1,0,H,KZ0-KT,WINZ0);                      // à droite de la fenêtre
  box(g,m,x0,x1,NICHEH,H,WINZ1,KZ1+KT);                 // les 4 cm à gauche de la fenêtre (au-dessus du renfoncement)
  box(g,m,x0,x1,0,NICHEH,KZ1,KZ1+KT);                   // angle, sous les 4 cm
  box(g,m,x0,x1,WINY1,H,WINZ0,WINZ1);                   // au-dessus de la fenêtre
  box(g,m,x0,x1,0,WINY0,WINZ0,NICHEZ0);                 // sous la fenêtre, à droite du renfoncement
  box(g,m,x0,x1-NICHED,0,NICHEH,NICHEZ0,NICHEZ1);       // fond du renfoncement
  box(g,m,x0,x1-NICHED,0,NICHEH,NICHEZ1,KZ1+KT);
});
kitchenWalls.push(kitchenFarG);
box(kitchenG,M.slab,KX1-KFT,KX0,-0.08,0,KZ0-KT,KZ1+KT,false);
tiledFloor(kitchenG,M.kitchenFloor,KX1-NICHED,KX1,NICHEZ0,NICHEZ1,0.001);   // sol du renfoncement
/* Mur de droite en entrant : petite fenêtre (45 × 35 cm par défaut) entre les deux meubles hauts de la cuisine,
   taille et couleur du cadre réglables (clic sur la fenêtre). Le mur est reconstruit autour de l'ouverture. */
const kWin2={w:0.45,h:0.35,y:1.60,x:(KX0+KX1)/2+0.0125};   // x : milieu de l'espace entre les meubles hauts (cuisine à sa place d'origine)
M.kWin2=new THREE.MeshStandardMaterial({color:0xf4f3ef,roughness:0.4});
const kWin2Glass=new THREE.MeshStandardMaterial({color:0xcfe3ea,roughness:0.05,transparent:true,opacity:0.3,depthWrite:false});
const kWin2G=new THREE.Group();
let kRightMat;
const kitchenRightG=wall(0,-1,(g,m)=>{kRightMat=m;},[M.kWin2]);kitchenWalls.push(kitchenRightG);
kitchenG.add(kWin2G);
function buildKitchenRight(){
  [kitchenRightG,kWin2G].forEach(gr=>{while(gr.children.length){const c=gr.children.pop();c.geometry&&c.geometry.dispose();}});
  const g=kitchenRightG,m=kRightMat,z0=KZ0-KT,z1=KZ0;
  const x0=kWin2.x-kWin2.w/2,x1=kWin2.x+kWin2.w/2,y0=kWin2.y,y1=Math.min(H-0.05,kWin2.y+kWin2.h);
  box(g,m,KX1,x0,0,H,z0,z1);box(g,m,x1,KX0,0,H,z0,z1);
  box(g,m,x0,x1,0,y0,z0,z1);box(g,m,x0,x1,y1,H,z0,z1);
  // dormant de 4 cm au ras du mur intérieur, et la vitre
  const f=0.04,fz=z1-0.06;
  box(kWin2G,M.kWin2,x0,x1,y0,y0+f,fz,z1);box(kWin2G,M.kWin2,x0,x1,y1-f,y1,fz,z1);
  box(kWin2G,M.kWin2,x0,x0+f,y0+f,y1-f,fz,z1);box(kWin2G,M.kWin2,x1-f,x1,y0+f,y1-f,fz,z1);
  box(kWin2G,kWin2Glass,x0+f,x1-f,y0+f,y1-f,z1-0.035,z1-0.028,false);
  kWin2Item.info=Math.round(kWin2.w*100)+' × '+Math.round(kWin2.h*100)+' cm, bas à '+Math.round(kWin2.y*100)+' cm du sol, entre les deux meubles hauts';
}
const kWin2Item={id:'kwin2',name:'Petite fenêtre de la cuisine',obj:kWin2G,fixed:true,noRotate:true,info:''};
kWin2G.userData.item=kWin2Item;
buildKitchenRight();
/* ---------- Salle de bain : derrière le mur gauche de la cuisine (en entrant depuis le studio) ----------
   Profondeur 1,02 m, même largeur que la cuisine. Porte coulissante de 60 cm : à gauche en entrant,
   un mur de 70 cm va jusqu'à la paroi vitrée de la douche.
   En entrant : douche 100 × 70 cm à gauche (bac blanc, colonne, porte coulissante en verre),
   WC suspendu blanc en face à droite, lave-main 30 × 30 cm dans l'angle à droite (meuble rouge, lavabo blanc).
   Deux spots au plafond. */
const SBZ0=KZ1+KT,SBZ1=SBZ0+1.02,SBX0=KX1,SBX1=KX0;
const SHW=0.70;   // largeur de la douche = mur de 70 cm à gauche de la porte en entrant
const BDW=0.60,BDX1=SBX1-SHW,BDX0=BDX1-BDW,BDH=2.04,SBC=(SBX0+SBX1)/2;
const bathWallG={
  z0:wall(0,1,(g,m)=>{
    box(g,m,KX1,BDX0,0,H,KZ1,KZ1+KT);box(g,m,BDX1,KX0,0,H,KZ1,KZ1+KT);box(g,m,BDX0,BDX1,BDH,H,KZ1,KZ1+KT);
  }),
  x0:wall(-1,0,(g,m)=>box(g,m,SBX0-KT,SBX0,0,H,SBZ0,SBZ1+KT)),
  x1:wall(1,0,(g,m)=>box(g,m,SBX1,SBX1+KT,0,H,KZ1,SBZ1+KT)),
  z1:wall(0,1,(g,m)=>box(g,m,SBX0-KT,SBX1+KT,0,H,SBZ1,SBZ1+KT)),
};
// le mur de la porte (z0) sépare la cuisine de la salle de bain : il suit la cuisine
kitchenWalls.push(bathWallG.z0);[bathWallG.x0,bathWallG.x1,bathWallG.z1].forEach(g=>bathWalls.push(g));
// Plafonds blancs (pièce principale, cuisine, salle de bain) : plans tournés vers le bas, donc visibles
// seulement depuis l'intérieur ; vus de dessus (vue d'ensemble), ils disparaissent d'eux-mêmes.
M.ceiling=new THREE.MeshStandardMaterial({color:0xfbfbf9,roughness:0.9,emissive:0x2a2a2a});   // légère auto-illumination : reste blanc même peu éclairé
[[scene,0,W,0,D],[kitchenG,KX1-0.01,KX0,KZ0,KZ1],[bathG,SBX0,SBX1,SBZ0,SBZ1]].forEach(([par,x0,x1,z0,z1])=>{
  const m=new THREE.Mesh(new THREE.PlaneGeometry(x1-x0,z1-z0),M.ceiling);
  m.rotation.x=Math.PI/2;m.position.set((x0+x1)/2,H-0.001,(z0+z1)/2);m.receiveShadow=true;par.add(m);
});

/* ---------- Faïence murale de la salle de bain : brèche de marbre blanc veiné de rouge ----------
   Une plaque de 120 cm puis une plaque coupée à 2,02 m (hauteur de la paroi de douche), seulement dans la douche,
   sur les murs choisis dans la carte de la douche (côté studio, fond, entrée).
   Le motif garde ses proportions (une plaque ≈ 93 cm de large sur la photo) et se prolonge en miroir. */
const MARBLE_SRC='data:image/jpeg;base64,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';
const TILE_TOP=2.02;   // faïence coupée à la hauteur de la paroi de douche (rail haut)
const TILE_H=1.20,TILE_W=TILE_H*477/616,TILE_OFF=0.004;
const marbleTex=new THREE.TextureLoader().load(MARBLE_SRC);
marbleTex.encoding=THREE.sRGBEncoding;marbleTex.wrapS=THREE.MirroredRepeatWrapping;marbleTex.anisotropy=renderer.capabilities.getMaxAnisotropy();
const bathTiles={z0:false,z1:false,x1:false};   // faïence posée sur chacun des trois murs de la douche
const bathTileG={};
const bathTileMats=[];
let tileTone=0;   // faïence : −50 (plus foncée) à +50 (plus claire)
const BATH_WALLS={
  // a0,a1 : étendue le long du mur ; face : repère du plan ; trous : zones sans faïence [a0,a1,y0,y1]
  z0:{name:'Mur d\u2019entrée de la douche (70 cm)',a0:BDX1,a1:SBX1,holes:[]},
  z1:{name:'Mur du fond de la douche',a0:SBX1-SHW,a1:SBX1,holes:[]},
  x1:{name:'Mur de la douche côté salle',a0:SBZ0,a1:SBZ1,holes:[]},
};
function tileRect(g,mat,k,a0,a1,y0,y1,lower){
  const W=a1-a0,Hh=y1-y0,geo=new THREE.PlaneGeometry(W,Hh);
  const w=BATH_WALLS[k],sy0=lower?0:TILE_H;
  // sens de l'axe x local du plan par rapport à l'axe « a » du mur
  const sign=(k==='z0'||k==='x1')?1:-1;
  const uv=geo.attributes.uv;
  for(let i=0;i<uv.count;i++){
    const lx=uv.getX(i),ly=uv.getY(i);   // 0/1 aux coins
    const a=sign>0?a0+lx*W:a1-lx*W,y=y0+ly*Hh;
    let u=(a-w.a0)/TILE_W,v=(y-sy0)/TILE_H;
    if(lower){u=3.3-u;v=1-v;}   // plaque du bas tournée d'un demi-tour : motif différent
    uv.setXY(i,u,v);
  }
  const m=new THREE.Mesh(geo,mat);m.receiveShadow=true;
  const am=(a0+a1)/2,ym=(y0+y1)/2;
  if(k==='z0'){m.position.set(am,ym,SBZ0+TILE_OFF);}
  else if(k==='z1'){m.position.set(am,ym,SBZ1-TILE_OFF);m.rotation.y=Math.PI;}
  else if(k==='x0'){m.position.set(SBX0+TILE_OFF,ym,am);m.rotation.y=Math.PI/2;}
  else{m.position.set(SBX1-TILE_OFF,ym,am);m.rotation.y=-Math.PI/2;}
  g.add(m);
}
Object.keys(BATH_WALLS).forEach(k=>{
  const w=BATH_WALLS[k],wg=bathWallG[k];
  const mat=new THREE.MeshStandardMaterial({map:marbleTex,roughness:0.22,emissive:0xffffff,emissiveMap:marbleTex,emissiveIntensity:0});
  bathTileMats.push(mat);
  const entry=walls.find(x=>x.g===wg);entry.extra.push(mat);   // la faïence s'efface avec son mur
  const tg=new THREE.Group();tg.visible=false;wg.add(tg);bathTileG[k]=tg;
  // deux plaques (joint de 3 mm), en contournant les ouvertures
  [[0,TILE_H-0.0015,true],[TILE_H+0.0015,TILE_TOP,false]].forEach(([y0,y1,lower])=>{
    // découpe de la bande en rectangles pleins autour des trous
    const cuts=[w.a0,w.a1];w.holes.forEach(h=>cuts.push(h[0],h[1]));cuts.sort((p,q)=>p-q);
    for(let i=0;i<cuts.length-1;i++){
      const a0=cuts[i],a1=cuts[i+1];if(a1-a0<0.005)continue;
      const hole=w.holes.find(h=>a0>=h[0]-1e-6&&a1<=h[1]+1e-6);
      if(!hole){tileRect(tg,mat,k,a0,a1,y0,y1,lower);continue;}
      const top=Math.max(y0,hole[3]);if(top<y1-0.005)tileRect(tg,mat,k,a0,a1,top,y1,lower);
    }
  });
});
// mur mitoyen cuisine / salle de bain : une couche de peinture côté salle de bain, pour que chaque pièce ait sa couleur
const bathSidePaint=M.paint.clone();
{
  const wg=bathWallG.z0;walls.find(x=>x.g===wg).extra.push(bathSidePaint);
  [[SBX0,BDX0,0,H],[BDX1,SBX1,0,H],[BDX0,BDX1,BDH,H]].forEach(([a0,a1,y0,y1])=>{
    const m=new THREE.Mesh(new THREE.PlaneGeometry(a1-a0,y1-y0),bathSidePaint);
    m.position.set((a0+a1)/2,(y0+y1)/2,SBZ0+0.002);m.receiveShadow=true;wg.add(m);
  });
}
const wallMat=g=>walls.find(x=>x.g===g).mat;
/* Carrelage mural identique au sol (120 × 120 cm), posable sur chacun des 4 murs de la salle de bain,
   du sol jusqu'à 2,02 m (hauteur de la paroi de douche) : un carreau entier en bas, calepinage centré en largeur. */
const bathFloorTiles={x0:false,x1:false,z0:false,z1:false};
const bathFloorTileG={};
{
  const Hh=TILE_TOP,off=0.003;   // sous la faïence marbre (4 mm) quand les deux sont posées dans la douche
  const WALLS={
    x0:{a0:SBZ0,a1:SBZ1,holes:[]},x1:{a0:SBZ0,a1:SBZ1,holes:[]},
    z0:{a0:SBX0,a1:SBX1,holes:[[BDX0,BDX1]]},z1:{a0:SBX0,a1:SBX1,holes:[]},
  };
  Object.keys(WALLS).forEach(k=>{
    const w=WALLS[k],L=w.a1-w.a0,t=floorTiles('#e6e5e0',L,Hh,23);
    t.offset.y=0;t.repeat.set(L/2.4,Hh/2.4);t.offset.x=tileLayout(L)[1];   // joint au sol, centré en largeur
    const mat=new THREE.MeshStandardMaterial({map:t,roughness:0.35});
    const wg=bathWallG[k];walls.find(x=>x.g===wg).extra.push(mat);
    const g=new THREE.Group();g.visible=false;wg.add(g);bathFloorTileG[k]=g;
    const cuts=[w.a0,w.a1];w.holes.forEach(h=>cuts.push(h[0],h[1]));cuts.sort((p,q)=>p-q);
    for(let i=0;i<cuts.length-1;i++){
      const a0=cuts[i],a1=cuts[i+1];if(a1-a0<0.005||w.holes.some(h=>a0>=h[0]-1e-6&&a1<=h[1]+1e-6))continue;
      const geo=new THREE.PlaneGeometry(a1-a0,Hh),uv=geo.attributes.uv,sign=(k==='z0'||k==='x1')?1:-1;
      for(let j=0;j<uv.count;j++){const lx=uv.getX(j),a=sign>0?a0+lx*(a1-a0):a1-lx*(a1-a0);uv.setX(j,(a-w.a0)/L);}
      const m=new THREE.Mesh(geo,mat);m.receiveShadow=true;
      const am=(a0+a1)/2,ym=Hh/2;
      if(k==='z0')m.position.set(am,ym,SBZ0+off);
      else if(k==='z1'){m.position.set(am,ym,SBZ1-off);m.rotation.y=Math.PI;}
      else if(k==='x0'){m.position.set(SBX0+off,ym,am);m.rotation.y=Math.PI/2;}
      else{m.position.set(SBX1-off,ym,am);m.rotation.y=-Math.PI/2;}
      g.add(m);
    }
  });
}
function applyBathFloorTiles(){
  Object.keys(bathFloorTileG).forEach(k=>bathFloorTileG[k].visible=!!bathFloorTiles[k]);
  document.querySelectorAll('[data-ftile]').forEach(b=>b.setAttribute('aria-pressed',String(!!bathFloorTiles[b.dataset.ftile])));
}
document.querySelectorAll('[data-ftile]').forEach(b=>b.addEventListener('click',()=>{const k=b.dataset.ftile;bathFloorTiles[k]=!bathFloorTiles[k];applyBathFloorTiles();save();}));
// mur du studio côté cuisine (porte-fenêtre) : une couche de peinture pour qu'il ait la couleur choisie pour la cuisine
const kitchenStudioPaint=M.paint.clone();
{
  const w0=walls[0];w0.extra.push(kitchenStudioPaint);
  [[KZ0,2.64,0,H],[3.64,KZ1,0,H],[2.64,3.64,OH,H]].forEach(([a0,a1,y0,y1])=>{
    const m=new THREE.Mesh(new THREE.PlaneGeometry(a1-a0,y1-y0),kitchenStudioPaint);
    m.rotation.y=-Math.PI/2;m.position.set(-TL-0.002,(y0+y1)/2,(a0+a1)/2);m.receiveShadow=true;w0.g.add(m);
  });
}
function applyTileTone(){
  const v=tileTone/100;
  bathTileMats.forEach(m=>{m.color.setScalar(v<0?1+v:1);m.emissiveIntensity=v>0?v*0.9:0;});
  const r=document.getElementById('tileTone');if(r)r.value=tileTone;
  const t=document.getElementById('tileTonePct');if(t)t.textContent=tileTone===0?'normal':(tileTone>0?'+':'')+tileTone+' %';
}
function applyBathTiles(){
  Object.keys(bathTileG).forEach(k=>bathTileG[k].visible=!!bathTiles[k]);
  document.querySelectorAll('[data-stile]').forEach(b=>b.setAttribute('aria-pressed',String(!!bathTiles[b.dataset.stile])));
}
M.ceramic=new THREE.MeshStandardMaterial({color:0xf7f7f5,roughness:0.18});
M.chrome=new THREE.MeshStandardMaterial({color:0xdfe2e5,roughness:0.2,metalness:0.35});
M.chromeFix=M.chrome.clone();   // bonde, boutons du WC, hublot et bouton du lave-linge : ne suivent pas la couleur de la robinetterie
M.bathDoor=new THREE.MeshStandardMaterial({color:0xf1f0ec,roughness:0.45});
M.showerFrame=new THREE.MeshStandardMaterial({color:0xc8ccd0,roughness:0.3,metalness:0.3});
M.showerGlass=new THREE.MeshStandardMaterial({color:0xdcebee,roughness:0.05,transparent:true,opacity:0.22,depthWrite:false});
M.basinRed=new THREE.MeshStandardMaterial({color:0xb3262e,roughness:0.18});   // porte laquée brillante
M.basinWood=new THREE.MeshStandardMaterial({map:woodTex('#5a4d44'),roughness:0.7});   // caisson et plateaux : bois foncé veiné
M.bathSpotLens=new THREE.MeshStandardMaterial({color:0xfafafa,emissive:0xffe8c4,emissiveIntensity:0});
const bathSpots=[];
const bathCeilG=new THREE.Group();bathG.add(bathCeilG);   // spots de la salle de bain : descendent avec le faux plafond
let bathDoorG,bathDoorItem,showerItem,showerModels;
/* Porte coulissante : peinte, en bois, ou en bois avec un panneau de verre martelé au centre */
let bathDoorStyle='paint';
M.hammered=(()=>{
  const S=256,c=document.createElement('canvas');c.width=c.height=S;const g=c.getContext('2d'),r=rng(41);
  g.fillStyle='#b7c2c0';g.fillRect(0,0,S,S);
  for(let i=0;i<420;i++){   // petites cuvettes du verre martelé
    const x=r()*S,y=r()*S,rad=6+r()*12,gr=g.createRadialGradient(x-rad*0.3,y-rad*0.3,1,x,y,rad);
    gr.addColorStop(0,'rgba(255,255,255,0.55)');gr.addColorStop(0.6,'rgba(170,180,178,0.25)');gr.addColorStop(1,'rgba(60,70,70,0.25)');
    g.fillStyle=gr;g.beginPath();g.arc(x,y,rad,0,6.3);g.fill();
  }
  const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(2,6);t.encoding=THREE.sRGBEncoding;
  return new THREE.MeshStandardMaterial({color:0xeef3f2,map:t,bumpMap:t,bumpScale:0.004,roughness:0.3,metalness:0.05,transparent:true,opacity:0.82});
})();
function buildBathDoor(){
  while(bathDoorG.children.length){const c=bathDoorG.children.pop();c.geometry&&c.geometry.dispose();}
  const x0=BDX0-0.03,x1=BDX1+0.03,y0=0.01,y1=BDH+0.02,z0=KZ1-0.038,z1=KZ1-0.008;
  if(bathDoorStyle==='glass'){
    const st=0.13,gy0=0.42,gy1=1.86;   // montants de 13 cm, verre de 40 × 144 cm environ
    box(bathDoorG,M.bathDoor,x0,x0+st,y0,y1,z0,z1);box(bathDoorG,M.bathDoor,x1-st,x1,y0,y1,z0,z1);
    box(bathDoorG,M.bathDoor,x0+st,x1-st,y0,gy0,z0,z1);box(bathDoorG,M.bathDoor,x0+st,x1-st,gy1,y1,z0,z1);
    box(bathDoorG,M.hammered,x0+st,x1-st,gy0,gy1,(z0+z1)/2-0.003,(z0+z1)/2+0.003,false);
  }else box(bathDoorG,M.bathDoor,x0,x1,y0,y1,z0,z1);
  box(bathDoorG,M.metal,BDX0+0.02,BDX0+0.035,0.95,1.15,KZ1-0.045,KZ1-0.038,false);   // poignée cuvette
}
function applyBathDoorStyle(){
  const old=M.bathDoor.map;
  if(bathDoorStyle==='paint'){M.bathDoor.map=null;M.bathDoor.color.set(colors.bathDoor);}
  else{M.bathDoor.map=woodTex(colors.bathDoor);M.bathDoor.color.set(0xffffff);}   // le veinage prend la teinte choisie
  M.bathDoor.needsUpdate=true;if(old&&old!==M.bathDoor.map)old.dispose();
  if(bathDoorG)buildBathDoor();
  document.querySelectorAll('[data-bdstyle]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.bdstyle===bathDoorStyle)));
  if(bathDoorItem)bathDoorItem.info='60 × 204 cm, '+(bathDoorStyle==='paint'?'peinte':bathDoorStyle==='wood'?'en bois':'en bois avec verre martelé au centre')+', coulisse le long du mur (clique dessus pour l\u2019ouvrir ou la fermer)';
}
let showerType='two';   // porte de douche : 'two' (2 vantaux, passage 60 cm), 'one' (1 vitre, passage 46 cm) ou 'swing' (porte battante de 60 cm)
const wcG=new THREE.Group(),basinG=new THREE.Group(),showerColG=new THREE.Group();   // WC et lave-main, déplaçables dans la salle de bain
{
  // sol carrelé
  // carrelage 120 × 120 cm, grille continue avec la cuisine ; couleur réglable (menu Sol)
  M.bathFloor=new THREE.MeshStandardMaterial({map:bathFloorTex('#e6e5e0'),roughness:0.35});
  tiledFloor(bathG,M.bathFloor,SBX0,SBX1,SBZ0,SBZ1,0.001);
  box(bathG,M.slab,SBX0-KT,SBX1+KT,-0.08,0,KZ1+KT,SBZ1+KT,false);
  // seuil de la porte
  tiledFloor(kitchenG,M.kitchenFloor,BDX0,BDX1,KZ1,SBZ0,0.002);   // seuil : même carrelage que la cuisine, pose continue

  // porte coulissante (côté cuisine) sur rail ; elle glisse devant le mur de 70 cm
  box(kitchenG,M.metal,BDX0-0.04,BDX1+0.66,BDH+0.03,BDH+0.07,KZ1-0.045,KZ1,false);
  bathDoorG=new THREE.Group();kitchenG.add(bathDoorG);
  buildBathDoor();
  bathDoorItem={id:'bathdoor',name:'Porte coulissante de la salle de bain',obj:bathDoorG,fixed:true,noRotate:true,info:'60 × 204 cm, coulisse le long du mur (clique dessus pour l\u2019ouvrir ou la fermer)'};
  bathDoorG.userData.item=bathDoorItem;
  markOpenable(openable('bath',e=>{bathDoorG.position.x=0.63*e;},()=>[bathDoorG]),bathDoorG);

  // douche 100 × 70 cm, dans l'angle à gauche en entrant (contre le mur du côté du studio et le mur du fond)
  const showerG=new THREE.Group();bathG.add(showerG);
  const SX0=SBX1-SHW,SZ0=SBZ1-1.00,SZ1=SBZ1;
  box(showerG,M.ceramic,SX0,SBX1,0,0.05,SZ0,SZ1);
  box(showerG,M.chromeFix,SBX1-0.40,SBX1-0.30,0.051,0.053,(SZ0+SZ1)/2-0.05,(SZ0+SZ1)/2+0.05,false);   // bonde
  // colonne de douche : déplaçable le long des murs de la douche (enregistrée plus bas comme meuble)
  // repère local : mur en x=0, la colonne avance vers −x
  cyl(showerColG,M.chrome,-0.05,0.95,2.08,0,0.013);
  box(showerColG,M.chrome,-0.05,-0.005,1.00,1.12,-0.09,0.09);   // mitigeur
  const arm=new THREE.Mesh(new THREE.CylinderGeometry(0.011,0.011,0.30,10),M.chrome);arm.rotation.z=Math.PI/2;arm.position.set(-0.20,2.08,0);showerColG.add(arm);
  cyl(showerColG,M.chrome,-0.33,2.05,2.07,0,0.12);   // pomme de douche
  cyl(showerColG,M.chrome,-0.12,1.35,1.55,-0.14,0.012);   // douchette
  // Paroi vitrée, deux modèles au choix (dans la carte de la douche) :
  //  - 2 vantaux de 30 cm qui coulissent l'un derrière l'autre devant une partie fixe de 40 cm : passage 60 cm ;
  //  - 1 vitre coulissante devant une partie fixe de même largeur (~49 cm chacune) : passage 46 cm.
  const gx=SX0+0.008,DZ=SZ0+0.60;
  const twoG=new THREE.Group(),oneG=new THREE.Group();showerG.add(twoG,oneG);
  box(twoG,M.showerGlass,gx+0.034,gx+0.042,0.07,1.98,DZ-0.02,SZ1-0.025,false);   // partie fixe
  box(twoG,M.showerFrame,gx+0.030,gx+0.046,0.07,1.98,DZ-0.03,DZ-0.015,false);
  const leafA=new THREE.Group(),leafB=new THREE.Group();twoG.add(leafA,leafB);
  box(leafA,M.showerGlass,gx,gx+0.008,0.075,1.975,SZ0+0.025,SZ0+0.32,false);
  box(leafA,M.showerFrame,gx-0.004,gx+0.012,0.075,1.975,SZ0+0.025,SZ0+0.045,false);
  box(leafA,M.showerFrame,gx-0.02,gx-0.004,0.95,1.25,SZ0+0.05,SZ0+0.065,false);   // poignée
  box(leafB,M.showerGlass,gx+0.017,gx+0.025,0.075,1.975,SZ0+0.29,DZ,false);
  box(leafB,M.showerFrame,gx+0.013,gx+0.029,0.075,1.975,SZ0+0.29,SZ0+0.31,false);
  const FZ=SZ0+0.485;   // début de la partie fixe du modèle à une vitre
  box(oneG,M.showerGlass,gx+0.025,gx+0.033,0.07,1.98,FZ,SZ1-0.025,false);   // partie fixe
  box(oneG,M.showerFrame,gx+0.021,gx+0.037,0.07,1.98,FZ,FZ+0.015,false);
  const leafC=new THREE.Group();oneG.add(leafC);
  box(leafC,M.showerGlass,gx,gx+0.008,0.075,1.975,SZ0+0.025,SZ0+0.515,false);
  box(leafC,M.showerFrame,gx-0.004,gx+0.012,0.075,1.975,SZ0+0.025,SZ0+0.045,false);
  box(leafC,M.showerFrame,gx-0.02,gx-0.004,0.95,1.25,SZ0+0.05,SZ0+0.065,false);   // poignée
  //  - 1 porte battante de 60 cm, charnières côté mur, qui s'ouvre vers l'intérieur de la douche, et une partie fixe de 40 cm.
  const swingG=new THREE.Group();showerG.add(swingG);
  const SWZ=SZ0+0.60;   // début de la partie fixe du modèle battant
  box(swingG,M.showerGlass,gx+0.020,gx+0.028,0.07,1.98,SWZ,SZ1-0.025,false);   // partie fixe
  box(swingG,M.showerFrame,gx+0.016,gx+0.032,0.07,1.98,SWZ,SWZ+0.015,false);
  // porte : repère local, charnière en z=0 contre le montant mural, la porte s'étend vers +z
  const leafD=new THREE.Group();leafD.position.set(gx+0.004,0,SZ0+0.03);swingG.add(leafD);
  const LW=SWZ-SZ0-0.035;
  box(leafD,M.showerGlass,-0.004,0.004,0.075,1.975,0,LW,false);
  box(leafD,M.showerFrame,-0.008,0.008,0.10,0.20,0,0.03,false);   // charnières
  box(leafD,M.showerFrame,-0.008,0.008,1.80,1.90,0,0.03,false);
  box(leafD,M.showerFrame,-0.024,0.024,0.95,1.25,LW-0.06,LW-0.045,false);   // poignée des deux côtés
  //  - 2 portes battantes sur toute la largeur (2 × 47 cm environ, charnières contre les deux murs),
  //    qui s'ouvrent vers l'intérieur de la douche ; pas de partie fixe.
  const swing2G=new THREE.Group();showerG.add(swing2G);
  const LW2=(SZ1-SZ0-0.065)/2;
  const leaf2=dir=>{   // repère local : charnière en z=0, le vantail s'étend vers +z (dir=1) ou −z (dir=−1)
    const g=new THREE.Group(),za=Math.min(0,dir*LW2),zb=Math.max(0,dir*LW2);
    box(g,M.showerGlass,-0.004,0.004,0.075,1.975,za,zb,false);
    box(g,M.showerFrame,-0.008,0.008,0.10,0.20,dir>0?za:zb-0.03,dir>0?za+0.03:zb,false);   // charnières
    box(g,M.showerFrame,-0.008,0.008,1.80,1.90,dir>0?za:zb-0.03,dir>0?za+0.03:zb,false);
    box(g,M.showerFrame,-0.024,0.024,0.95,1.25,dir*(LW2-0.05)-0.008,dir*(LW2-0.05)+0.008,false);   // poignée
    return g;
  };
  const leafE=leaf2(1),leafF=leaf2(-1);
  leafE.position.set(gx+0.004,0,SZ0+0.03);leafF.position.set(gx+0.004,0,SZ1-0.03);swing2G.add(leafE,leafF);
  box(showerG,M.showerFrame,SX0,SX0+0.05,1.98,2.02,SZ0,SZ1,false);   // rail haut
  box(showerG,M.showerFrame,SX0,SX0+0.05,0.05,0.07,SZ0,SZ1,false);   // rail bas
  box(showerG,M.showerFrame,SX0,SX0+0.05,0.05,2.02,SZ0,SZ0+0.025,false);   // montants muraux
  box(showerG,M.showerFrame,SX0,SX0+0.05,0.05,2.02,SZ1-0.025,SZ1,false);
  markOpenable(openable('shower',e=>{leafA.position.z=0.56*e;leafB.position.z=0.28*e;leafC.position.z=0.46*e;leafD.rotation.y=Math.PI/2*0.9*e;leafE.rotation.y=Math.PI/2*0.9*e;leafF.rotation.y=-Math.PI/2*0.9*e;},()=>[leafA,leafB,leafC,leafD,leafE,leafF]),leafA,leafB,leafC,leafD,leafE,leafF);
  showerModels={two:twoG,one:oneG,swing:swingG,swing2:swing2G};
  showerItem={id:'shower',name:'Douche',obj:showerG,fixed:true,noRotate:true,info:'100 × 70 cm, bac blanc, colonne de douche, porte coulissante en verre de 2 × 30 cm (clique sur la porte pour l\u2019ouvrir)'};
  showerG.userData.item=showerItem;

  // WC suspendu blanc, en face de la porte, à droite — déplaçable (enregistré plus bas comme meuble)
  // repère local : centre du WC, dos (plaque de commande) du côté +z
  box(wcG,M.ceramic,-0.17,0.17,0.20,0.40,0.01,0.27);
  const bowl=new THREE.Mesh(new THREE.CylinderGeometry(0.17,0.14,0.20,24),M.ceramic);bowl.scale.z=1.05;bowl.position.set(0,0.30,-0.03);bowl.castShadow=true;wcG.add(bowl);
  const seat=new THREE.Mesh(new THREE.CylinderGeometry(0.18,0.18,0.025,24),M.ceramic);seat.scale.z=1.05;seat.position.set(0,0.415,-0.03);wcG.add(seat);
  box(wcG,M.ceramic,-0.17,0.17,0.40,0.43,0.13,0.25);
  box(wcG,M.ceramic,-0.12,0.12,1.00,1.16,0.258,0.27,false);   // plaque de commande
  box(wcG,M.chromeFix,-0.09,-0.005,1.04,1.12,0.254,0.258,false);
  box(wcG,M.chromeFix,0.005,0.09,1.04,1.12,0.254,0.258,false);
  wcG.children.forEach(c=>c.position.z-=0.025);   // 36 × 49 cm depuis le mur : repère centré (−24,5 → +24,5 cm)

  // lave-main 30 × 30 cm dans l'angle à droite en entrant : meuble rouge, lavabo blanc encastré, robinet — déplaçable
  // repère local : centre du meuble, robinet dans l'angle arrière (−x, −z) ; façade en +x (face au lave-main, gauche = +z)
  // caisson ouvert en bois foncé : côtés pleine hauteur (le gauche derrière le volet rouge), fond seulement jusqu'au plateau, plateau à mi-hauteur
  // et fond du meuble arrondis à l'avant côté charnière ; porte accordéon laquée rouge (côté gauche + façade), poignée porte-serviette
  {
    const Y0=0.03,Y1=0.80,FX=0.132,T=0.016,IZ=0.15-T,TH0=0.018;
    box(basinG,M.basinWood,-0.15,FX,Y0,Y1,-0.15,-IZ);            // côté droit
    box(basinG,M.basinWood,-0.15+T,FX,Y0,Y1,IZ-TH0,0.15-TH0);     // côté gauche, derrière le volet rouge
    box(basinG,M.basinWood,-0.15,-0.15+T,Y0,0.50,-IZ,IZ);        // fond bas
    const plank=y=>{   // planche à l'angle avant gauche arrondi (repère de la forme : x, −z)
      const R=0.08,x0=-0.15+T,x1=FX-0.004,sh=new THREE.Shape();
      sh.moveTo(x0,IZ);sh.lineTo(x1,IZ);sh.lineTo(x1,-IZ+R);sh.absarc(x1-R,-IZ+R,R,0,-Math.PI/2,true);sh.lineTo(x0,-IZ);sh.closePath();
      const m=new THREE.Mesh(new THREE.ExtrudeGeometry(sh,{depth:T,bevelEnabled:false,curveSegments:12}),M.basinWood);
      m.rotation.x=-Math.PI/2;m.position.y=y;m.castShadow=m.receiveShadow=true;basinG.add(m);
    };
    plank(Y0);plank(0.42);
    cyl(basinG,M.chrome,0.02,0.62,0.815,0.02,0.016);                              // bonde et siphon
    box(basinG,M.chrome,-0.15+T,0.035,0.60,0.625,0.008,0.032,false);             // évacuation vers le mur
    // porte accordéon (comme sur les photos) : deux volets rouges de 30 cm. Le volet de côté (à gauche) est articulé
    // sur l'arête arrière, le volet de façade lui est articulé dans l'angle avant gauche, et son bout libre glisse le
    // long de la façade vers la gauche : l'angle sort en V sur le côté gauche (26 cm au plus) et le devant se dégage
    // entièrement, sans rien avancer au-delà de la façade.
    const P=0.30,TH=0.018,pS=new THREE.Group(),pF=new THREE.Group();basinG.add(pS,pF);
    box(pS,M.basinRed,0.001,P-0.001,Y0+0.005,Y1-0.005,-TH,0);             // volet de côté
    box(pF,M.basinRed,-TH,0,Y0+0.005,Y1-0.005,-P+0.001,-0.001);           // volet de façade
    [-0.08,-0.26].forEach(z=>box(pF,M.chrome,0,0.03,0.69,0.71,z-0.006,z+0.006,false));   // pieds de la poignée
    box(pF,M.chrome,0.026,0.036,0.688,0.712,-0.275,-0.065,false);                        // poignée porte-serviette
    const poseBasinDoor=e=>{
      const bx=-0.15,bz=0.15,rx=0.15,rz=-0.15+0.29*e;                      // charnière arrière et bout libre (sur la façade)
      const dx=rx-bx,dz=rz-bz,d=Math.hypot(dx,dz),h=Math.sqrt(Math.max(0,P*P-d*d/4));
      const fx=(bx+rx)/2-dz/d*h,fz=(bz+rz)/2+dx/d*h;                      // angle des deux volets
      pS.position.set(bx,0,bz);pS.rotation.y=Math.atan2(-(fz-bz),fx-bx);
      pF.position.set(fx,0,fz);pF.rotation.y=Math.atan2(-(rx-fx),-(rz-fz));
    };
    poseBasinDoor(0);
    markOpenable(openable('basinDoor',poseBasinDoor,()=>[pS,pF]),pS,pF);
  }
  box(basinG,M.ceramic,-0.15,0.15,0.80,0.84,-0.15,0.15);
  const sink=new THREE.Mesh(new THREE.CylinderGeometry(0.105,0.09,0.03,24),new THREE.MeshStandardMaterial({color:0xe4e4e2,roughness:0.2}));
  sink.position.set(0.02,0.83,0.02);basinG.add(sink);
  cyl(basinG,M.chrome,-0.10,0.84,0.99,-0.10,0.011);
  const spout=new THREE.Mesh(new THREE.CylinderGeometry(0.009,0.009,0.10,10),M.chrome);spout.rotation.set(-Math.PI/4,0,Math.PI/4);spout.position.set(-0.065,0.97,-0.065);basinG.add(spout);

  // deux spots au plafond
  [SBC-0.40,SBC+0.40].forEach(x=>{
    const z=(SBZ0+SBZ1)/2;
    box(bathCeilG,M.frame,x-0.045,x+0.045,H-0.008,H,z-0.045,z+0.045,false);
    const lens=new THREE.Mesh(new THREE.CylinderGeometry(0.03,0.03,0.004,20),M.bathSpotLens);lens.position.set(x,H-0.01,z);bathCeilG.add(lens);
    const L=new THREE.SpotLight(0xffe2b8,0,5,0.8,0.8,2);L.position.set(x,H-0.02,z);L.target.position.set(x,0,z);bathCeilG.add(L,L.target);bathSpots.push(L);
  });
}
// fenêtre de la cuisine, au ras du mur intérieur : appui, dormant blanc, deux vantaux vitrés qui s'ouvrent
// vers l'intérieur de la pièce (clic dessus)
{
  const fx=KX1-0.065,y0=WINY0+0.03;   // dormant dans l'épaisseur, face intérieure au nu du mur
  box(kitchenG,M.frame,KX1-KFT,KX1,WINY0,y0,WINZ0,WINZ1);                 // appui (ferme le haut du renfoncement)
  box(kitchenG,M.frame,fx,KX1,y0,y0+0.05,WINZ0,WINZ1);
  box(kitchenG,M.frame,fx,KX1,WINY1-0.05,WINY1,WINZ0,WINZ1);
  box(kitchenG,M.frame,fx,KX1,y0,WINY1,WINZ0,WINZ0+0.05);
  box(kitchenG,M.frame,fx,KX1,y0,WINY1,WINZ1-0.05,WINZ1);
  const glassM=new THREE.MeshStandardMaterial({color:0xcfe3ea,roughness:0.05,transparent:true,opacity:0.3,depthWrite:false});
  const zm=(WINZ0+WINZ1)/2,lw=zm-(WINZ0+0.05),ly0=y0+0.05,ly1=WINY1-0.05;
  // vantail : repère local, charnière en z=0, s'étend vers +z (ou −z pour le vantail droit)
  const leafWin=dir=>{
    const g=new THREE.Group(),z1=dir*lw;
    const za=Math.min(0,z1),zb=Math.max(0,z1);
    box(g,M.frame,-0.05,0,ly0,ly0+0.06,za,zb);box(g,M.frame,-0.05,0,ly1-0.06,ly1,za,zb);
    box(g,M.frame,-0.05,0,ly0,ly1,za,za+0.06);box(g,M.frame,-0.05,0,ly0,ly1,zb-0.06,zb);
    box(g,glassM,-0.03,-0.02,ly0+0.06,ly1-0.06,za+0.06,zb-0.06,false);
    box(g,M.metal,0,0.015,1.40,1.48,z1-dir*0.05-0.01,z1-dir*0.05+0.01,false);   // poignée
    return g;
  };
  const wa=leafWin(1),wb=leafWin(-1);
  wa.position.set(KX1,0,WINZ0+0.05);wb.position.set(KX1,0,WINZ1-0.05);
  wa.userData.hinge={closed:0,open:Math.PI/2*0.95};wb.userData.hinge={closed:0,open:-Math.PI/2*0.95};
  kitchenG.add(wa,wb);
  markOpenable(openable('kwin',swing([wa,wb]),()=>[wa,wb]),wa,wb);
}
// plafonnier central de la cuisine (disque opalin de 36 cm)
M.kCeilLamp=new THREE.MeshStandardMaterial({color:0xf7f4ec,roughness:0.3,emissive:0xffe6c4,emissiveIntensity:0});
let kCeilLight;
const kCeilG=new THREE.Group();kitchenG.add(kCeilG);   // descend avec le faux plafond de la cuisine
{
  const kcx=(KX0+KX1)/2,kcz=(KZ0+KZ1)/2;
  cyl(kCeilG,new THREE.MeshStandardMaterial({color:0xf2f1ec,roughness:0.4}),kcx,H-0.02,H,kcz,0.19);
  const shade=new THREE.Mesh(new THREE.SphereGeometry(0.18,28,10,0,Math.PI*2,Math.PI/2,Math.PI/2),M.kCeilLamp);
  shade.scale.y=0.35;shade.position.set(kcx,H-0.02,kcz);kCeilG.add(shade);
  kCeilLight=new THREE.PointLight(0xffe6c4,0,5,2);kCeilLight.position.set(kcx,H-0.2,kcz);kCeilG.add(kCeilLight);
}

/* ---------- Vue jardin devant la porte-fenêtre face au lit (z 0,48 → 1,48) ---------- */
// Petit jardin corse à l'extérieur du mur de façade : terrasse en dalles, pelouse, olivier,
// cyprès, lauriers et bougainvillier, lavandes, muret en pierre sèche et montagnes au loin.
const gardenG=new THREE.Group();scene.add(gardenG);
// Éléments du décor : sélectionnables et supprimables, mais ni déplaçables ni pivotables.
const decor=[];
let gardenBack=null;   // toile de fond : ciel, montagnes et maquis (affichable à part)
function addDecor(id,name,obj,info){
  const d={id,name,obj,info:info||'élément du jardin',deco:true,fixed:true,noRotate:true};
  obj.userData.item=d;gardenG.add(obj);decor.push(d);return d;
}
{
  const X0=-TL,X1=-4.2,Z0=-1.0,Z1=KZ0-0.22,rg=rng(77);   // s'arrête au mur de la cuisine voisine
  const lam=c=>new THREE.MeshLambertMaterial({color:c});
  // pelouse
  const gc=document.createElement('canvas');gc.width=gc.height=256;const gx=gc.getContext('2d');
  gx.fillStyle='#6f8f4a';gx.fillRect(0,0,256,256);
  for(let i=0;i<5000;i++){const x=rg()*256,y=rg()*256,l=2+rg()*5;gx.strokeStyle=['#5f7f3d','#7fa055','#8aa860','#566f36'][Math.floor(rg()*4)];gx.lineWidth=1;gx.beginPath();gx.moveTo(x,y);gx.lineTo(x+rg()*2-1,y-l);gx.stroke();}
  const gt=new THREE.CanvasTexture(gc);gt.wrapS=gt.wrapT=THREE.RepeatWrapping;gt.repeat.set(4,4);gt.encoding=THREE.sRGBEncoding;
  const grass=new THREE.Mesh(new THREE.PlaneGeometry(X0-X1,Z1-Z0),new THREE.MeshLambertMaterial({map:gt}));
  grass.rotation.x=-Math.PI/2;grass.position.set((X0+X1)/2,-0.02,(Z0+Z1)/2);grass.receiveShadow=true;gardenG.add(grass);
  // terrasse en dalles devant la porte-fenêtre
  const stoneM=[lam(0xcfc6b6),lam(0xbfb4a2),lam(0xd8d0c2)];
  for(let x=X0-0.02;x>X0-1.25;x-=0.42)for(let z=0.40;z<1.56;z+=0.40)
    box(gardenG,stoneM[Math.floor(rg()*3)],x-0.40,x,-0.02,0.0,z,z+0.38,false);
  // muret en pierre sèche au fond du jardin
  const wallM=[lam(0xa8a091),lam(0x968d7e),lam(0xb7ae9e),lam(0x8a8173)];
  const muret=new THREE.Group();addDecor('muret','Muret en pierre sèche',muret);
  for(let z=Z0;z<Z1-0.01;z+=0.26)for(let y=0;y<0.62;y+=0.16){
    const off=(Math.round(y/0.16)%2)*0.13;const zz=Math.min(Z1,z+off);if(zz>=Z1-0.02)continue;
    box(muret,wallM[Math.floor(rg()*4)],X1+0.02,X1+0.36,y,y+0.15,zz,Math.min(Z1,zz+0.25));
  }
  // olivier
  const olive=new THREE.Group();olive.position.set(-2.55,0,0.05);addDecor('olive','Olivier',olive);
  const trunkM=lam(0x6b5a48),oliveM=lam(0x8c9a6b),oliveM2=lam(0x7b8a5e);
  const t1=new THREE.Mesh(new THREE.CylinderGeometry(0.07,0.13,1.3,8),trunkM);t1.position.set(0,0.65,0);t1.rotation.z=0.12;t1.castShadow=true;olive.add(t1);
  const t2=new THREE.Mesh(new THREE.CylinderGeometry(0.05,0.07,0.7,7),trunkM);t2.position.set(0.12,1.35,0.08);t2.rotation.set(0.3,0,-0.4);t2.castShadow=true;olive.add(t2);
  [[0,1.75,0,0.55],[0.45,1.6,0.25,0.42],[-0.4,1.65,-0.2,0.45],[0.15,2.05,-0.3,0.4],[-0.2,1.5,0.4,0.38],[0.35,1.95,0.35,0.35]].forEach(([x,y,z,r],i)=>{
    const m=new THREE.Mesh(new THREE.IcosahedronGeometry(r,1),i%2?oliveM:oliveM2);m.position.set(x,y,z);m.scale.y=0.7;m.castShadow=true;olive.add(m);
  });
  // cyprès
  const cyp=new THREE.Mesh(new THREE.ConeGeometry(0.34,3.0,10),lam(0x3e5a3a));cyp.position.set(-3.55,1.6,1.62);cyp.castShadow=true;addDecor('cypress1','Grand cyprès',cyp);
  const cyp2=new THREE.Mesh(new THREE.ConeGeometry(0.28,2.4,10),lam(0x46633f));cyp2.position.set(-3.6,1.3,-0.6);cyp2.castShadow=true;addDecor('cypress2','Petit cyprès',cyp2);
  // bougainvillier, lauriers-roses et buissons
  [[-3.4,0.5,0.6,0.42,0xc2458a,'bush1','Bougainvillier'],[-3.25,0.45,1.15,0.36,0xd0579a,'bush2','Bougainvillier'],[-3.5,0.4,0.05,0.34,0xe39bb4,'bush3','Laurier-rose'],[-1.9,0.3,-0.55,0.3,0x6f8f4e,'bush4','Buisson'],[-2.9,0.35,1.55,0.3,0xe7a9c0,'bush5','Laurier-rose'],[-1.7,0.28,1.72,0.2,0x7a9a52,'bush6','Petit buisson']].forEach(([x,y,z,r,c,id,name])=>{
    const m=new THREE.Mesh(new THREE.IcosahedronGeometry(r,1),lam(c));m.position.set(x,y,z);m.scale.y=0.85;m.castShadow=true;addDecor(id,name,m);
  });
  // rangée de lavandes le long de la terrasse
  const lavM=lam(0x8f7fc0),lavG=lam(0x7d8f6a),lav=new THREE.Group();addDecor('lavender','Rangée de lavandes',lav);
  for(let z=0.35;z<1.65;z+=0.26){
    const b=new THREE.Mesh(new THREE.SphereGeometry(0.13,10,8),lavG);b.position.set(-2.05,0.1,z);b.scale.y=0.7;lav.add(b);
    const f=new THREE.Mesh(new THREE.SphereGeometry(0.12,10,8),lavM);f.position.set(-2.05,0.24,z);f.scale.y=0.55;lav.add(f);
  }
  // pot en terre cuite avec citronnier près de la terrasse
  const lemonTree=new THREE.Group();addDecor('lemon','Citronnier en pot',lemonTree);
  const pot=new THREE.Mesh(new THREE.CylinderGeometry(0.2,0.15,0.35,14),lam(0xb8674a));pot.position.set(-1.45,0.17,1.85);pot.castShadow=true;lemonTree.add(pot);
  const lem=new THREE.Mesh(new THREE.IcosahedronGeometry(0.3,1),lam(0x55793f));lem.position.set(-1.45,0.75,1.85);lem.castShadow=true;lemonTree.add(lem);
  [[0.15,0.8,0.2],[-0.18,0.7,0.1],[0.05,0.9,-0.22]].forEach(([dx,y,dz])=>{const l=new THREE.Mesh(new THREE.SphereGeometry(0.04,8,6),lam(0xf2d23c));l.position.set(-1.45+dx,y,1.85+dz);lemonTree.add(l);});
  // toile de fond : ciel, montagnes et maquis
  const bc=document.createElement('canvas');bc.width=1024;bc.height=512;const bx=bc.getContext('2d');
  const sky=bx.createLinearGradient(0,0,0,512);sky.addColorStop(0,'#8fbde3');sky.addColorStop(0.65,'#dcebf3');sky.addColorStop(1,'#eef3f0');
  bx.fillStyle=sky;bx.fillRect(0,0,1024,512);
  function ridge(base,amp,col,seed){const r2=rng(seed);bx.fillStyle=col;bx.beginPath();bx.moveTo(0,512);let y=base;for(let x=0;x<=1024;x+=16){y+=(r2()-0.5)*amp;y=Math.max(base-amp*2,Math.min(base+amp*1.5,y));bx.lineTo(x,y);}bx.lineTo(1024,512);bx.closePath();bx.fill();}
  ridge(250,26,'#a9b8c8',3);ridge(300,22,'#8ea3b5',5);ridge(360,16,'#6f8a5c',9);ridge(410,10,'#5d7a4c',13);
  const bt=new THREE.CanvasTexture(bc);bt.encoding=THREE.sRGBEncoding;
  const back=new THREE.Mesh(new THREE.PlaneGeometry(Z1-Z0+1.2,3.4),new THREE.MeshLambertMaterial({map:bt}));
  back.rotation.y=Math.PI/2;back.position.set(X1-0.05,1.2,(Z0+Z1)/2);gardenG.add(back);gardenBack=back;
}
const mainDoorP=hinge(leaf({w:0.79,h:2.02}),doorX1-0.005,0.01,D+0.03,Math.PI,Math.PI/2);
markOpenable(openable('main',swing([mainDoorP]),()=>[mainDoorP]),mainDoorP);

/* ---------- Option : étagères encastrées à la place de la porte principale (niche de 50 cm) ---------- */
// Encastrée dans la baie de la porte (0,80 × 2,04 m), façade au nu du mur, caisson de 50 cm derrière.
const mainCup=new THREE.Group();scene.add(mainCup);
{
  const x0=doorX0,x1=doorX1,CH=2.04,CD=0.50,z0=D,z1=D+CD;
  box(mainCup,M.frame,x0,x1,0,0.03,z0,z1);
  box(mainCup,M.frame,x0,x1,CH-0.02,CH,z0,z1);
  box(mainCup,M.frame,x0,x0+0.02,0,CH,z0,z1);
  box(mainCup,M.frame,x1-0.02,x1,0,CH,z0,z1);
  box(mainCup,M.frame,x0,x1,0,CH,z1-0.02,z1);
  // niche ouverte : 5 étagères avec quelques livres, boîtes et linge
  const r=rng(42),bookCols=[0x8a4b3a,0x3f5a6e,0x6b7d4f,0xc9a55c,0x5a4a6a,0xa8a39a];
  const bookMats=bookCols.map(c=>new THREE.MeshStandardMaterial({color:c,roughness:0.8}));
  const ys=[0.03,0.40,0.76,1.12,1.48,1.84];
  ys.slice(1).forEach(y=>box(mainCup,M.frame,x0+0.02,x1-0.02,y-0.025,y,z0+0.01,z1-0.02));
  ys.slice(0,-1).forEach((y,i)=>{
    const kind=i%3;
    if(kind===0){   // rangée de livres
      let x=x0+0.05;
      while(x<x1-0.25){const bw=0.02+r()*0.025,bh=0.20+r()*0.08;box(mainCup,bookMats[Math.floor(r()*bookMats.length)],x,x+bw,y,y+bh,z0+0.12,z0+0.12+0.16+r()*0.05);x+=bw+0.003;}
    }else if(kind===1){   // piles de linge
      box(mainCup,M.linen,x0+0.05,x0+0.36,y,y+0.10,z0+0.08,z1-0.08);
      box(mainCup,M.linen2,x0+0.42,x1-0.05,y,y+0.14,z0+0.08,z1-0.08);
    }else{   // boîtes de rangement
      box(mainCup,M.oak,x0+0.05,x0+0.36,y,y+0.22,z0+0.06,z1-0.06);
      box(mainCup,M.rusticIn,x0+0.40,x1-0.05,y,y+0.18,z0+0.06,z1-0.06);
    }
  });
  // chambranle côté pièce
  box(mainCup,M.frame,x0-0.06,x0,0,CH+0.06,D-0.015,D);
  box(mainCup,M.frame,x1,x1+0.06,0,CH+0.06,D-0.015,D);
  box(mainCup,M.frame,x0-0.06,x1+0.06,CH,CH+0.06,D-0.015,D);
}
mainCup.visible=false;
{
  const armDoors=[hinge(leaf({w:0.495,h:1.21,t:0.022,mat:M.armWood,halfGlass:true,handleY:0.54}),0.83,0.03,D+0.012,0,Math.PI/2-0.1),
    hinge(leaf({w:0.495,h:1.21,t:0.022,mat:M.armWood,halfGlass:true,handleY:0.54}),1.83,0.03,D+0.012,Math.PI,Math.PI/2+0.1)];
  armDoors.forEach(p=>{scene.remove(p);arm.add(p);});
  markOpenable(openable('arm',swing(armDoors),()=>armDoors),...armDoors);
}
// la petite armoire se sélectionne (pour sa couleur) mais ne se déplace pas
const armItem={id:'arm',name:'Petite armoire encastrée',obj:arm,fixed:true,info:'112 × 30 cm, hauteur 127 cm, dans le mur'};
arm.userData.item=armItem;

/* ---------- Lit élévateur (reste à plat, monte le long du bâti mural) ---------- */
// Bâti contre le mur du fond, x 1,73 → 3,73 ; lit 2,00 le long du mur, 1,60 de profondeur
const BX0=-1.00,BX1=1.00,BZ=1.60,LOW=0.30,HIGH=2.20;
const bedUnit=new THREE.Group();
const frameG=new THREE.Group();bedUnit.add(frameG);
box(frameG,M.bedGrey,BX0,BX0+0.05,0,2.80,0,0.10);
box(frameG,M.bedGrey,BX1-0.05,BX1,0,2.80,0,0.10);
box(frameG,M.bedGrey,BX0,BX1,2.74,2.80,0,0.10);
box(frameG,M.bedGrey,BX0,BX1,0,0.06,0,0.10);
box(frameG,M.bedWhite,BX0+0.05,BX1-0.05,0.06,2.74,0,0.02);
box(frameG,M.yellow,BX1-0.62,BX1-0.08,0.10,2.10,0.02,0.04);
box(frameG,M.bedGrey,BX1-0.66,BX1-0.62,0.06,2.74,0.02,0.08);
box(frameG,M.yellow,BX0+0.08,BX1-0.68,1.30,1.33,0.02,0.24);
box(frameG,M.yellow,BX0+0.08,BX1-0.68,1.80,1.83,0.02,0.24);
// petits objets sur les étagères
box(frameG,M.dark,BX0+0.15,BX0+0.19,1.33,1.55,0.05,0.21);
box(frameG,M.oak,BX0+0.20,BX0+0.23,1.33,1.52,0.05,0.21);
box(frameG,M.pillow,BX0+0.70,BX0+0.78,1.83,1.97,0.08,0.16);

const bedGroup=new THREE.Group();bedUnit.add(bedGroup);
const bx0=BX0+0.06,bx1=BX1-0.06,bz0=0.10,bz1=BZ;
box(bedGroup,M.bedWhite,bx0,bx1,0,0.02,bz0,bz1);                 // sous-face claire
box(bedGroup,M.bedGrey,bx0,bx1,0.02,0.16,bz0,bz0+0.04);          // cadre
box(bedGroup,M.bedGrey,bx0,bx1,0.02,0.16,bz1-0.04,bz1);
box(bedGroup,M.bedGrey,bx0,bx0+0.04,0.02,0.16,bz0,bz1);
box(bedGroup,M.bedGrey,bx1-0.04,bx1,0.02,0.16,bz0,bz1);
box(bedGroup,M.bedGrey,bx0,bx0+0.05,0.02,0.30,bz0,bz0+0.35);     // ferrures côté bâti
box(bedGroup,M.bedGrey,bx1-0.05,bx1,0.02,0.30,bz0,bz0+0.35);
box(bedGroup,M.mattress,bx0+0.04,bx1-0.04,0.08,0.30,bz0+0.04,bz1-0.04);
// literie regroupée : un miroir en x (centre du lit) place les oreillers à l'autre extrémité
const bedding=new THREE.Group();bedGroup.add(bedding);
box(bedding,M.duvet,bx0+0.03,bx1-0.50,0.30,0.37,bz0+0.03,bz1-0.02);
box(bedding,M.pillow,bx1-0.48,bx1-0.10,0.30,0.40,bz0+0.12,bz0+0.72);
box(bedding,M.pillow,bx1-0.48,bx1-0.10,0.30,0.40,bz0+0.80,bz1-0.14);
let pillowSide=1;   // 1 : côté droit face au lit, -1 : côté gauche
const bedLegs=new THREE.Group();bedGroup.add(bedLegs);
box(bedLegs,M.bedGrey,bx0+0.08,bx0+0.13,-LOW,0,bz1-0.12,bz1-0.07);
box(bedLegs,M.bedGrey,bx1-0.13,bx1-0.08,-LOW,0,bz1-0.12,bz1-0.07);
bedGroup.position.y=HIGH;

// 4 spots encastrés sous le lit, en carré de 80 cm centré sous le sommier ; ils suivent le lit
M.bedSpotTrim=new THREE.MeshStandardMaterial({color:0xf0f0ee,roughness:0.35,metalness:0.4});
M.bedSpotLens=new THREE.MeshStandardMaterial({color:0xfafafa,emissive:0xffe8c4,emissiveIntensity:0});
const bedSpots=[];let bedSpotsOn=false;
{
  const cz=(bz0+bz1)/2;
  [[-0.4,cz-0.4],[0.4,cz-0.4],[-0.4,cz+0.4],[0.4,cz+0.4]].forEach(([x,z])=>{
    const trim=new THREE.Mesh(new THREE.CylinderGeometry(0.04,0.04,0.006,20),M.bedSpotTrim);trim.position.set(x,-0.003,z);bedGroup.add(trim);
    const lens=new THREE.Mesh(new THREE.CylinderGeometry(0.026,0.026,0.004,20),M.bedSpotLens);lens.position.set(x,-0.007,z);bedGroup.add(lens);
    const L=new THREE.SpotLight(0xffe2b8,0,5,0.8,0.8,2);L.position.set(x,-0.02,z);
    L.target.position.set(x,-2,z);bedGroup.add(L,L.target);bedSpots.push(L);
  });
}
function applyBedSpots(){
  bedSpots.forEach(l=>l.intensity=bedSpotsOn?1.6*dimF('bed'):0);
  M.bedSpotLens.emissiveIntensity=bedSpotsOn?0.3+0.9*dimF('bed'):0;
  const b=document.getElementById('bedSpotBtn');
  if(b){b.setAttribute('aria-pressed',String(bedSpotsOn));b.title=bedSpotsOn?'Éteindre les spots sous le lit':'Allumer les spots sous le lit';}
}

/* ---------- Meubles déplaçables ---------- */
const items=[];
function addItem(id,name,obj,w,d,def,info){
  const it={id,name,obj,w,d,def,info};
  obj.userData.item=it;
  obj.traverse(m=>{if(m.isMesh){m.castShadow=true;m.receiveShadow=true;}});
  scene.add(obj);items.push(it);return it;
}

// Table repliable à abattants (plateau 120 × 80, replié 30 × 80)
// Table murale rabattable : plateau articulé sur un tasseau fixé au mur,
// soutenu dépliée par une console pivotante ; repliée, le plateau pend contre le mur.
const tableSize={w:0.80,d:0.70,h:0.75};
const table=new THREE.Group();
let tTop=null,tArm=null;
function buildTable(){
  while(table.children.length){const c=table.children.pop();c.traverse(m=>m.geometry&&m.geometry.dispose());}
  const w=tableSize.w,d=tableSize.d,h=tableSize.h,th=0.025;
  // tasseau mural et charnières
  box(table,M.tableWood,-w/2,w/2,h-th-0.02,h-th,0,0.02);
  [-1,1].forEach(sx=>box(table,M.metal,sx*(w/2-0.10)-0.04,sx*(w/2-0.10)+0.04,h-th-0.006,h-th+0.004,0.02,0.07));
  // plateau (pivot sur l'arête côté mur)
  tTop=new THREE.Group();tTop.position.set(0,h,0.065);table.add(tTop);
  box(tTop,M.tableWood,-w/2,w/2,-th,0,0,d);
  box(tTop,M.tableWood,-w/2+0.03,w/2-0.03,-th-0.02,-th,d-0.05,d-0.03);   // ceinture avant
  // console pivotante (bras + jambe de force), rangée à plat contre le mur
  const L=Math.min(d*0.75,w-0.10);
  tArm=new THREE.Group();tArm.position.set(-L/2,h-th,0.03);table.add(tArm);
  box(tArm,M.dark,0,L,-0.04,0,-0.01,0.01);
  box(tArm,M.dark,-0.012,0.012,-0.40,0,-0.01,0.01);
  const bx=L*0.8,by=0.34,len=Math.hypot(bx,by);
  const brace=box(tArm,M.dark,-len/2,len/2,-0.012,0.012,-0.008,0.008);
  brace.position.set(bx/2,-0.40+by/2,0);brace.rotation.z=Math.atan2(by,bx);
}
buildTable();
const tableItem=addItem('table','Table murale rabattable',table,tableSize.w,tableSize.d,{x:0,z:2.06,r:Math.PI/2},'');
tableItem.wallSnap=true;
// un clic sur la table (sans la glisser) la replie ou la déplie, comme une porte
table.userData.openable={id:'tableFold',objs:()=>[table],custom:()=>{tableTarget=tableTarget>0.5?0:1;syncTableBtn();save();}};
function tableInfo(){
  const cm=v=>Math.round(v*100);
  tableItem.w=tableSize.w;tableItem.d=tableSize.d;
  tableItem.info=cm(tableSize.w)+' × '+cm(tableSize.d)+' cm dépliée, hauteur '+cm(tableSize.h)+' cm, repliée elle dépasse de 7 cm du mur';
}
tableInfo();
function poseTable(t){
  // dépliage : le plateau monte d'abord, puis la console pivote dessous (et l'inverse au repliage)
  const a=ease(Math.min(1,t/0.5)),b=ease(Math.max(0,(t-0.5)/0.5));
  if(tTop)tTop.rotation.x=Math.PI/2*(1-a);
  if(tArm)tArm.rotation.y=-Math.PI/2*b;
}

// Chaises
function chair(){
  const c=new THREE.Group();
  box(c,M.chairWood,-0.21,0.21,0.43,0.46,-0.20,0.21);
  box(c,M.chairWood,-0.20,0.20,0.66,0.84,-0.23,-0.20);
  [-0.18,0.18].forEach(x=>{
    cyl(c,M.chairFrame,x,0,0.43,0.18);
    cyl(c,M.chairFrame,x,0,0.86,-0.21);
  });
  return c;
}
const chairDefs=[
  {x:0.66,z:1.50,r:0},
  {x:0.66,z:2.62,r:Math.PI}
];
chairDefs.forEach((d,i)=>addItem('chair'+i,'Chaise '+(i+1),chair(),0.44,0.46,d,'44 × 46 cm, assise à 45 cm'));

// Canapé (dimensions réglables)
const sofa=new THREE.Group();
const sofaSize={w:1.60,d:0.88,h:0.80};
let sofaBack=null,sofaBackT=0,sofaBackTarget=0;
function sofaBackLen(){return sofaSize.h-(0.44-0.16);}
function buildSofa(){
  while(sofa.children.length){const c=sofa.children.pop();c.traverse(m=>m.geometry&&m.geometry.dispose());}
  const SW=sofaSize.w,SD=sofaSize.d,SH=sofaSize.h,ARM=0,BK=0.18,SEAT=0.44,CUSH=0.16,AH=Math.max(SEAT+0.08,SH-0.18);
  [-1,1].forEach(sx=>[-1,1].forEach(sz=>box(sofa,M.dark,sx*(SW/2-0.08)-0.02,sx*(SW/2-0.08)+0.02,0,0.10,sz*(SD/2-0.08)-0.02,sz*(SD/2-0.08)+0.02)));
  box(sofa,M.sofaDark,-SW/2,SW/2,0.10,0.30,-SD/2,SD/2);
  const inner=SW-0.02,n=Math.max(1,Math.min(4,Math.round(inner/0.65))),cw=inner/n;
  // Dossier articulé : charnière au ras de l'assise, il bascule vers l'arrière à plat (couchage)
  sofaBack=new THREE.Group();
  sofaBack.position.set(0,SEAT-CUSH,-SD/2+BK);
  sofa.add(sofaBack);
  const len=SH-(SEAT-CUSH);
  box(sofaBack,M.sofaDark,-SW/2+ARM,SW/2-ARM,0,len,-BK,0);
  for(let i=0;i<n;i++){
    const x0=-SW/2+ARM+0.01+i*cw;
    box(sofa,M.sofa,x0+0.005,x0+cw-0.005,0.30,SEAT,-SD/2+BK+0.01,SD/2-0.02);
    box(sofaBack,M.sofa,x0+0.01,x0+cw-0.01,CUSH,Math.max(CUSH+0.12,len-0.04),0,CUSH);
  }
  sofaBack.rotation.x=-Math.PI/2*ease(sofaBackT);
}
buildSofa();
const sofaItem=addItem('sofa','Canapé',sofa,sofaSize.w,sofaSize.d,{x:2.73,z:0.58,r:0},'');
function sofaInfo(){
  const cm=v=>Math.round(v*100);
  sofaItem.w=sofaSize.w;sofaItem.d=sofaSize.d;
  sofaItem.info=cm(sofaSize.w)+' × '+cm(sofaSize.d)+' cm, hauteur '+cm(sofaSize.h)+' cm';
}
sofaInfo();
const bedItem=addItem('bed','Lit élévateur',bedUnit,2.00,BZ,{x:2.73,z:0,r:0},'160 × 200 cm, fixé contre un mur');
bedItem.wallSnap=true;

// Ouvertures et zones à laisser libres, par mur (le lit ne peut que les signaler)
let entryCup=false;
let bedT=1,bedTarget=1;   // lit monté (1)
const OPEN={
  back:[],
  left:[[0.48,1.48,'la porte-fenêtre'],[2.64,3.64,'la porte cuisine']],
  front:[[0.77,1.89,"l'armoire"],[2.785,3.585,'la porte principale']],
  right:[[3.24,4.04,'le débattement de la porte principale']]
};
function applyEntry(){
  mainDoorP.visible=!entryCup;mainCup.visible=entryCup;
  OPEN.front[1][2]=entryCup?'les étagères':'la porte principale';
  OPEN.right=entryCup?[]:[[3.24,4.04,'le débattement de la porte principale']];
  const b=document.getElementById('entryBtn');
  if(b){b.setAttribute('aria-pressed',String(entryCup));tip(b,entryCup?"Remettre la porte d'entrée":"Étagères à la place de l'entrée");}
}
const WALLNAME={back:'mur du fond',left:'mur de gauche',right:'mur de droite',front:"mur d'entrée"};
function snapWall(it){
  const o=it.obj,x=o.position.x,z=o.position.z,hw=it.w/2;
  const d={back:z,right:W-x,left:x,front:D-z};
  const k=Object.keys(d).reduce((a,b)=>d[a]<=d[b]?a:b);
  const cl=(v,a,b)=>Math.min(b,Math.max(a,v));
  if(k==='back'){o.position.set(cl(x,hw,W-hw),0,0);o.rotation.y=0;}
  if(k==='front'){o.position.set(cl(x,hw,W-hw),0,D);o.rotation.y=Math.PI;}
  if(k==='left'){o.position.set(0,0,cl(z,hw,D-hw));o.rotation.y=Math.PI/2;}
  if(k==='right'){o.position.set(W,0,cl(z,hw,D-hw));o.rotation.y=-Math.PI/2;}
  it.wall=k;
}
function wallInfo(it){
  const c=(it.wall==='left'||it.wall==='right')?it.obj.position.z:it.obj.position.x;
  const a=c-it.w/2,b=c+it.w/2;
  const hits=OPEN[it.wall].filter(o=>o[0]<b-0.005&&o[1]>a+0.005).map(o=>o[2]);
  let t=it.info+', '+WALLNAME[it.wall];
  if(hits.length)t+='. <strong>Attention</strong> : chevauche '+hits.join(' et ');
  return t;
}

/* ---------- Grande armoire rustique : une porte à miroir, un tiroir en bas ---------- */
function woodTex(base='#7b4b2a'){
  const S=512,c=document.createElement('canvas');c.width=c.height=S;
  const g=c.getContext('2d'),r=rng(11);
  g.fillStyle=base;g.fillRect(0,0,S,S);
  for(let i=0;i<150;i++){
    const x0=r()*S,amp=2+r()*6,fr=0.01+r()*0.02,ph=r()*6,w=0.6+r()*2.4,dark=r()<0.6;
    g.strokeStyle=dark?`rgba(45,24,10,${0.12+r()*0.25})`:`rgba(255,225,185,${0.06+r()*0.14})`;
    g.lineWidth=w;g.beginPath();
    for(let y=0;y<=S;y+=8){const x=x0+Math.sin(y*fr+ph)*amp;y?g.lineTo(x,y):g.moveTo(x,y);}
    g.stroke();
  }
  for(let i=0;i<6;i++){ // quelques nœuds
    const x=r()*S,y=r()*S,rx=4+r()*6;
    g.fillStyle='rgba(40,20,8,0.45)';g.beginPath();g.ellipse(x,y,rx,rx*2.2,0,0,6.3);g.fill();
  }
  const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.encoding=THREE.sRGBEncoding;
  return t;
}
M.rustic=new THREE.MeshStandardMaterial({map:woodTex(),roughness:0.75});
M.rusticIn=new THREE.MeshStandardMaterial({color:0xb8875a,roughness:0.85});
M.iron=new THREE.MeshStandardMaterial({color:0x2b2926,roughness:0.6,metalness:0.6});
M.linen=new THREE.MeshStandardMaterial({color:0xe9e2d3,roughness:1});
M.linen2=new THREE.MeshStandardMaterial({color:0xc9b89a,roughness:1});

const ward=new THREE.Group();
const wardSize={w:0.90,d:0.55,h:2.10};
const wardDoors=[];
let wardDrawer=null,wardDrawerTravel=0.3;
const wardOpen=openable('ward',e=>{
  for(const d of wardDoors)d.p.rotation.y=d.closed+(d.open-d.closed)*e;
  if(wardDrawer)wardDrawer.position.z=wardDrawerTravel*e;
},()=>[...wardDoors.map(d=>d.p),wardDrawer].filter(Boolean));
function buildWardrobe(){
  while(ward.children.length){const c=ward.children.pop();c.traverse(m=>{m.geometry&&m.geometry.dispose();if(m.getRenderTarget)m.getRenderTarget().dispose();});}
  wardDoors.length=0;
  const w=wardSize.w,d=wardSize.d,h=wardSize.h,hw=w/2,hd=d/2;
  const PL=0.20,CO=0.14,ST=0.07,S=0.03;         // plinthe, corniche, montants de façade, épaisseur des côtés
  // pieds et plinthe moulurée
  [-1,1].forEach(sx=>[-1,1].forEach(sz=>box(ward,M.rustic,sx*(hw-0.06)-0.04,sx*(hw-0.06)+0.04,0,0.08,sz*(hd-0.06)-0.04,sz*(hd-0.06)+0.04)));
  box(ward,M.rustic,-hw-0.012,hw+0.012,0.08,PL,-hd,hd+0.012);
  box(ward,M.rustic,-hw-0.02,hw+0.02,PL-0.03,PL,-hd,hd+0.02);
  // caisson
  box(ward,M.rustic,-hw,-hw+S,PL,h-CO,-hd,hd);
  box(ward,M.rustic,hw-S,hw,PL,h-CO,-hd,hd);
  box(ward,M.rusticIn,-hw+S,hw-S,PL,h-CO,-hd,-hd+0.015);
  box(ward,M.rusticIn,-hw+S,hw-S,PL,PL+0.02,-hd+0.015,hd-0.03);
  // corniche à ressauts
  box(ward,M.rustic,-hw-0.015,hw+0.015,h-CO,h-CO+0.05,-hd,hd+0.015);
  box(ward,M.rustic,-hw-0.035,hw+0.035,h-CO+0.05,h-0.04,-hd,hd+0.035);
  box(ward,M.rustic,-hw-0.05,hw+0.05,h-0.04,h,-hd,hd+0.05);
  // façade : montants et traverses
  const fz0=hd-0.03,fz1=hd;
  box(ward,M.rustic,-hw,-hw+ST,PL,h-CO,fz0,fz1);
  box(ward,M.rustic,hw-ST,hw,PL,h-CO,fz0,fz1);
  box(ward,M.rustic,-hw+ST,hw-ST,h-CO-0.08,h-CO,fz0,fz1);
  // tiroir en bas : traverse basse, ouverture du tiroir, traverse intermédiaire
  const DR=0.20,dy0=PL+0.03,dy1=dy0+DR,doorY0=dy1+0.04;
  box(ward,M.rustic,-hw+ST,hw-ST,PL,dy0,fz0,fz1);
  box(ward,M.rustic,-hw+ST,hw-ST,dy1,doorY0,fz0,fz1);
  box(ward,M.rusticIn,-hw+S,hw-S,dy1+0.01,doorY0,-hd+0.015,fz0);
  wardDrawer=new THREE.Group();ward.add(wardDrawer);wardDrawer.userData.openable=wardOpen;
  const dxw=(hw-ST)-0.004,ddep=Math.max(0.2,d-0.10);
  box(wardDrawer,M.rustic,-dxw,dxw,dy0+0.004,dy1-0.004,hd-0.03,hd-0.005);            // façade
  box(wardDrawer,M.rustic,-dxw+0.03,dxw-0.03,dy0+0.03,dy1-0.03,hd-0.005,hd+0.005);  // panneau en relief
  box(wardDrawer,M.rusticIn,-dxw+0.01,-dxw+0.025,dy0+0.01,dy1-0.03,hd-0.03-ddep,hd-0.03);
  box(wardDrawer,M.rusticIn,dxw-0.025,dxw-0.01,dy0+0.01,dy1-0.03,hd-0.03-ddep,hd-0.03);
  box(wardDrawer,M.rusticIn,-dxw+0.01,dxw-0.01,dy0+0.01,dy0+0.02,hd-0.03-ddep,hd-0.03);
  box(wardDrawer,M.rusticIn,-dxw+0.01,dxw-0.01,dy0+0.01,dy1-0.03,hd-0.03-ddep,hd-0.03-ddep+0.015);
  box(wardDrawer,M.linen2,-dxw+0.05,dxw-0.05,dy0+0.02,dy0+0.09,hd-0.03-ddep+0.03,hd-0.08);
  const hx2=Math.min(0.25,dxw*0.55),hy=(dy0+dy1)/2;
  [-1,1].forEach(sx=>{
    box(wardDrawer,M.iron,sx*hx2-0.05,sx*hx2+0.05,hy-0.025,hy+0.025,hd+0.005,hd+0.009);
    box(wardDrawer,M.iron,sx*hx2-0.035,sx*hx2+0.035,hy-0.012,hy+0.004,hd+0.009,hd+0.03);
  });
  wardDrawerTravel=Math.min(0.35,ddep*0.7);
  // étagères et linge
  const y0=doorY0,y1=h-CO-0.08,n=Math.max(2,Math.round((y1-y0)/0.40));
  for(let i=1;i<n;i++){
    const y=y0+(y1-y0)*i/n;
    box(ward,M.rusticIn,-hw+S,hw-S,y-0.02,y,-hd+0.015,fz0-0.02);
    const r=rng(20+i);
    for(let k=0;k<3;k++){
      const bw=0.22+r()*0.12,x=-hw+S+0.05+k*(w-2*S-0.1)/3;
      if(x+bw>hw-S-0.03||r()<0.25)continue;
      const bh=0.08+r()*0.14;
      box(ward,r()<0.5?M.linen:M.linen2,x,x+bw,y,y+bh,-hd+0.06,Math.min(fz0-0.06,-hd+0.06+Math.min(0.36,d-0.14)));
    }
  }
  // porte unique à miroir
  const ox0=-hw+ST,ox1=hw-ST,oy0=doorY0,oy1=h-CO-0.08,nd=1,dw=(ox1-ox0)/nd,dh=oy1-oy0,t=0.025;
  for(let i=0;i<nd;i++){
    const left=nd===1?false:i===0,g=new THREE.Group(),f=0.07,dwl=dw-0.004;   // porte unique : charnières à droite
    box(g,M.rustic,0,dwl,0,f+0.03,-t/2,t/2);                // traverse basse
    box(g,M.rustic,0,dwl,dh-f,dh,-t/2,t/2);                 // traverse haute
    box(g,M.rustic,0,f,0,dh,-t/2,t/2);                      // montant charnière
    box(g,M.rustic,dwl-f,dwl,0,dh,-t/2,t/2);                // montant de battement
    const gx0=f,gx1=dwl-f,gy0=f+0.03,gy1=dh-f;
    // panneau plein + miroir encadré d'une moulure, sur la face avant du battant
    const fs=left?1:-1;
    box(g,M.rustic,gx0,gx1,gy0,gy1,-t/2+0.004,t/2-0.004);
    const mw=gx1-gx0-0.03,mh=gy1-gy0-0.03,mx=(gx0+gx1)/2,my=(gy0+gy1)/2,mz=fs*(t/2-0.002);
    let mirror;
    if(THREE.Reflector){
      mirror=new THREE.Reflector(new THREE.PlaneGeometry(mw,mh),{
        textureWidth:Math.round(512*Math.min(2,window.devicePixelRatio||1)*mw/0.5),
        textureHeight:Math.round(512*Math.min(2,window.devicePixelRatio||1)*mh/0.5),
        color:0x9aa3a3,clipBias:0.003
      });
    }else{
      mirror=new THREE.Mesh(new THREE.PlaneGeometry(mw,mh),new THREE.MeshStandardMaterial({color:0xcfd6d8,metalness:1,roughness:0.08}));
    }
    mirror.position.set(mx,my,mz);if(!left)mirror.rotation.y=Math.PI;
    g.add(mirror);
    const mo=0.028,mz0=fs>0?t/2-0.004:-t/2-0.008,mz1=fs>0?t/2+0.008:-t/2+0.004;
    box(g,M.rustic,gx0,gx1,gy0,gy0+mo,mz0,mz1);
    box(g,M.rustic,gx0,gx1,gy1-mo,gy1,mz0,mz1);
    box(g,M.rustic,gx0,gx0+mo,gy0,gy1,mz0,mz1);
    box(g,M.rustic,gx1-mo,gx1,gy0,gy1,mz0,mz1);
    // entrée de serrure et bouton en fer forgé sur le battant
    if(nd===1||i===0){
      const a0=fs>0?t/2:-t/2-0.004,a1=fs>0?t/2+0.004:-t/2,b0=fs>0?t/2:-t/2-0.03,b1=fs>0?t/2+0.03:-t/2;
      box(g,M.iron,dwl-0.045,dwl-0.025,dh/2-0.05,dh/2+0.05,a0,a1);
      box(g,M.iron,dwl-0.042,dwl-0.028,dh/2+0.07,dh/2+0.09,b0,b1);
    }
    // charnières apparentes
    const sg=left?1:-1;   // la porte droite est retournée : sa face avant est côté -z local
    [0.12,dh-0.12].forEach(y=>box(g,M.iron,-0.01,0.035,y-0.04,y+0.04,sg>0?t/2:-t/2-0.004,sg>0?t/2+0.004:-t/2));
    const p=new THREE.Group();
    const hx=left?ox0:ox1;
    p.position.set(hx,oy0,hd-0.03+t/2);
    p.add(g);
    const closed=left?0:Math.PI,open=left?-Math.PI/2*0.95:Math.PI*1.5-0.08;
    p.rotation.y=closed;ward.add(p);
    wardDoors.push({p,closed,open});p.userData.openable=wardOpen;
  }
}
buildWardrobe();
const wardItem=addItem('wardrobe','Grande armoire rustique',ward,wardSize.w,wardSize.d,{x:W-0.30,z:2.40,r:-Math.PI/2},'');
function wardInfo(){
  const cm=v=>Math.round(v*100);
  wardItem.w=wardSize.w;wardItem.d=wardSize.d;
  wardItem.info=cm(wardSize.w)+' × '+cm(wardSize.d)+' cm, hauteur '+cm(wardSize.h)+' cm, une porte à miroir et un tiroir';
}
wardInfo();

/* ---------- Faux plafonds : un par pièce, hauteur réglable ; coffrage optionnel autour du lit ---------- */
const fauxCeil={studio:{on:false,h:2.50},kitchen:{on:false,h:2.40},bath:{on:false,h:2.30},bedBox:false};
const FC_MIN={studio:2.40,kitchen:2.00,bath:2.00},FC_MAX=2.90;
const ceilY=k=>fauxCeil[k].on?fauxCeil[k].h:H;   // hauteur du plafond visible de la pièce
const bedHigh=()=>Math.min(HIGH,ceilY('studio')-0.42);   // lit monté : s'arrête sous le (faux) plafond, literie comprise
/* ---------- Plafond : spots encastrés et ventilateur ---------- */
const ceil=new THREE.Mesh(new THREE.PlaneGeometry(W,D),new THREE.MeshStandardMaterial({color:0xffffff,transparent:true,opacity:0.05,depthWrite:false,side:THREE.DoubleSide}));
ceil.rotation.x=Math.PI/2;ceil.position.set(W/2,H,D/2);scene.add(ceil);
M.spotTrim=new THREE.MeshStandardMaterial({color:0xf0f0ee,roughness:0.35,metalness:0.4});
M.spotLens=new THREE.MeshStandardMaterial({color:0xfafafa,emissive:0xffe8c4,emissiveIntensity:0});
const spotsG=new THREE.Group();scene.add(spotsG);
let spotLights=[],spotsOn=false,spotCount=6;
function spotPositions(n){
  if(n===4)return[[0.95,1.00],[2.80,1.00],[0.95,3.30],[2.80,3.30]];
  if(n===8)return[[0.60,0.80],[1.45,0.80],[2.30,0.80],[3.15,0.80],[0.60,3.40],[1.45,3.40],[2.30,3.40],[3.15,3.40]];
  return[[0.70,0.90],[1.87,0.90],[3.00,0.90],[0.70,3.35],[1.87,3.35],[3.00,3.35]];
}
function buildSpots(){
  while(spotsG.children.length){const c=spotsG.children.pop();c.geometry&&c.geometry.dispose();}
  spotLights=[];
  spotPositions(spotCount).forEach(([x,z])=>{
    const trim=new THREE.Mesh(new THREE.CylinderGeometry(0.045,0.045,0.008,20),M.spotTrim);trim.position.set(x,H-0.004,z);spotsG.add(trim);
    const lens=new THREE.Mesh(new THREE.CylinderGeometry(0.03,0.03,0.004,20),M.spotLens);lens.position.set(x,H-0.009,z);spotsG.add(lens);
    const L=new THREE.SpotLight(0xffe2b8,0,7,0.75,0.8,2);
    L.position.set(x,H-0.02,z);L.target.position.set(x,0,z);spotsG.add(L,L.target);spotLights.push(L);   // dans le groupe : descendent avec le faux plafond
  });
  applySpots();
}
function applySpots(){
  spotLights.forEach(l=>l.intensity=spotsOn?2.2*dimF('spots'):0);
  M.spotLens.emissiveIntensity=spotsOn?0.3+0.9*dimF('spots'):0;
  const b=document.getElementById('spotBtn');
  b.setAttribute('aria-pressed',String(spotsOn));b.title=spotsOn?'Éteindre les spots du plafond':'Allumer les spots du plafond';
  document.getElementById('spotCountBtn').textContent=spotCount+' spots';
}
buildSpots();

// Ventilateur plafonnier : platine, tige de 25 cm, moteur, 5 pales (pales à ~2,58 m du sol)
const fan=new THREE.Group();
const fanSize={d:1.07};
let fanRotor=null,fanOn=false,fanSpeed=0,fanLight=null,fanLampOn=false;
M.fanLamp=new THREE.MeshStandardMaterial({color:0xf7f3ea,roughness:0.3,transparent:true,opacity:0.92,emissive:0xffe2b4,emissiveIntensity:0});
let BLADE_Y=H-0.21;   // suit le plafond de la pièce (faux plafond compris)
M.fanBody=new THREE.MeshStandardMaterial({color:0xf2f1ec,roughness:0.4});
M.fanBlade=new THREE.MeshStandardMaterial({color:0xb8894f,roughness:0.6});
function buildFan(){
  while(fan.children.length){const c=fan.children.pop();c.traverse(m=>m.geometry&&m.geometry.dispose());}
  const R=fanSize.d/2,top=ceilY('studio');BLADE_Y=top-0.21;
  cyl(fan,M.fanBody,0,top-0.05,top,0,0.075);
  cyl(fan,M.metal,0,top-0.15,top-0.05,0,0.012);   // tige courte (10 cm)
  fanRotor=new THREE.Group();fanRotor.position.set(0,BLADE_Y,0);fan.add(fanRotor);
  cyl(fanRotor,M.fanBody,0,-0.06,0.06,0,0.10);
  // lampe sous le moteur (fixe, ne tourne pas avec les pales)
  const lamp=new THREE.Mesh(new THREE.SphereGeometry(0.085,24,12,0,Math.PI*2,Math.PI/2,Math.PI/2),M.fanLamp);
  lamp.position.set(0,BLADE_Y-0.075,0);fan.add(lamp);
  cyl(fan,M.fanBody,0,BLADE_Y-0.08,BLADE_Y-0.06,0,0.09);
  fanLight=new THREE.PointLight(0xffe0b0,fanLampOn?1.6*dimF('fan'):0,6,2);fanLight.position.set(0,BLADE_Y-0.2,0);fan.add(fanLight);
  for(let i=0;i<5;i++){
    const arm=new THREE.Group();arm.rotation.y=i*Math.PI*2/5;fanRotor.add(arm);
    box(arm,M.metal,0.08,0.20,-0.012,0.004,-0.015,0.015);
    const bl=box(arm,M.fanBlade,0.16,R,-0.006,0.006,-0.065,0.065);
    bl.rotation.x=0.18;
  }
}
buildFan();
const fanItem=addItem('fan','Ventilateur plafonnier',fan,fanSize.d,fanSize.d,{x:1.87,z:2.62,r:0},'');
function fanInfo(){
  let t='Ø '+Math.round(fanSize.d*100)+' cm, pales à '+Math.round(BLADE_Y*100)+' cm du sol';
  if(showState.bed&&bedItem.wall){
    const c=(bedItem.wall==='left'||bedItem.wall==='right')?bedItem.obj.position.z:bedItem.obj.position.x;
    const r=wrect(bedItem.wall,c-1,c+1,0,BZ),fx=fan.position.x,fz=fan.position.z;
    const dx=Math.max(r[0]-fx,0,fx-r[1]),dz=Math.max(r[2]-fz,0,fz-r[3]);
    if(Math.hypot(dx,dz)<fanSize.d/2+0.05)t+='. <strong>Attention</strong> : les pales passent au-dessus de la zone du lit, qui monte jusqu\u2019à environ 2,60 m : elles le toucheraient';
  }
  return t;
}
function applyFanLamp(){
  // un ventilateur masqué n'éclaire pas : ses lumières enfants ne sont pas rendues
  if(fanLight)fanLight.intensity=fanLampOn?1.6*dimF('fan'):0;
  M.fanLamp.emissiveIntensity=fanLampOn?0.3+0.8*dimF('fan'):0;
  const b=document.getElementById('fanLampBtn');
  if(b){b.setAttribute('aria-pressed',String(fanLampOn));b.title=fanLampOn?'Éteindre la lampe du ventilateur':'Allumer la lampe du ventilateur';}
}
// Faux plafonds : plans tournés vers le bas (invisibles vus de dessus, comme les plafonds). Ils couvrent toute la pièce ;
// le lit monté s'arrête dessous et le coffrage (lié au lit) cache son pourtour.
const fauxG={studio:new THREE.Group(),kitchen:new THREE.Group(),bath:new THREE.Group()};
scene.add(fauxG.studio);kitchenG.add(fauxG.kitchen);bathG.add(fauxG.bath);
const bedBoxG=new THREE.Group();bedUnit.add(bedBoxG);
const BB=0.025;   // épaisseur du coffrage
// une teinte par face du coffrage (blanc plafond par défaut)
['bedBoxFront','bedBoxLeft','bedBoxRight'].forEach(k=>M[k]=new THREE.MeshStandardMaterial({color:0xfbfbf9,roughness:0.9,emissive:0x1a1a1a}));
function ceilPlane(g,x0,x1,z0,z1,y){
  if(x1-x0<0.005||z1-z0<0.005)return;
  const m=new THREE.Mesh(new THREE.PlaneGeometry(x1-x0,z1-z0),M.ceiling);
  m.rotation.x=Math.PI/2;m.position.set((x0+x1)/2,y,(z0+z1)/2);m.receiveShadow=true;g.add(m);
}
let fauxSig='',fauxTop=H;
function buildFaux(){
  Object.values(fauxG).forEach(g=>{while(g.children.length){const c=g.children.pop();c.geometry.dispose();}});
  while(bedBoxG.children.length){const c=bedBoxG.children.pop();c.geometry.dispose();}
  if(fauxCeil.studio.on)ceilPlane(fauxG.studio,0,W,0,D,fauxCeil.studio.h);   // toute la pièce, lit compris
  if(fauxCeil.kitchen.on)ceilPlane(fauxG.kitchen,KX1-0.01,KX0,KZ0,KZ1,fauxCeil.kitchen.h);
  if(fauxCeil.bath.on)ceilPlane(fauxG.bath,SBX0,SBX1,SBZ0,SBZ1,fauxCeil.bath.h);
  if(fauxCeil.bedBox){   // coffrage : devant et deux côtés, du plafond jusqu'au dessous du lit monté
    const top=ceilY('studio'),y0=bedHigh();
    box(bedBoxG,M.bedBoxFront,BX0-BB,BX1+BB,y0,top,BZ+0.005,BZ+BB);   // devant
    box(bedBoxG,M.bedBoxLeft,BX0-BB,BX0-0.003,y0,top,0,BZ+0.005);     // côté gauche vu depuis la pièce (x < 0)
    box(bedBoxG,M.bedBoxRight,BX1+0.003,BX1+BB,y0,top,0,BZ+0.005);    // côté droit
  }
  spotsG.position.y=ceilY('studio')-H;
  kCeilG.position.y=ceilY('kitchen')-H;
  buildAC();acInfo();   // le climatiseur reste sous le plafond de la cuisine
  bathCeilG.position.y=ceilY('bath')-H;
  if(fauxTop!==ceilY('studio')){   // le ventilateur reste accroché au plafond
    fauxTop=ceilY('studio');buildFan();fan.traverse(m=>{if(m.isMesh){m.castShadow=true;m.receiveShadow=true;}});
  }
  syncFauxInputs();
}
// reconstruit dès qu'un réglage change (appelé à chaque image, ne coûte qu'une comparaison)
function syncFaux(){
  const s=JSON.stringify(fauxCeil);
  if(s!==fauxSig){fauxSig=s;buildFaux();}
}
function syncFauxInputs(){
  ['studio','kitchen','bath'].forEach(k=>{
    const b=document.querySelector('[data-fc="'+k+'"]'),i=document.querySelector('[data-fch="'+k+'"]');
    b.setAttribute('aria-pressed',String(fauxCeil[k].on));
    if(document.activeElement!==i)i.value=fauxDrop(k);
    i.disabled=!fauxCeil[k].on;
    document.querySelector('[data-fcr="'+k+'"]').textContent='reste '+fauxCeil[k].h.toFixed(2).replace('.',',')+' m';
  });
  document.getElementById('bedBoxBtn').setAttribute('aria-pressed',String(fauxCeil.bedBox));
}
const fauxDrop=k=>Math.round((H-fauxCeil[k].h)*100);   // hauteur du faux plafond : sous le plafond d'origine, en cm
function setFauxH(k,cm){
  if(isNaN(cm))return;
  fauxCeil[k].h=Math.min(FC_MAX,Math.max(FC_MIN[k],Math.round(cm)/100));
}
document.querySelectorAll('[data-fc]').forEach(b=>b.addEventListener('click',()=>{const k=b.dataset.fc;fauxCeil[k].on=!fauxCeil[k].on;syncFaux();save();}));
document.querySelectorAll('[data-fch]').forEach(i=>{
  i.addEventListener('change',()=>{const k=i.dataset.fch;setFauxH(k,H*100-parseFloat(i.value));i.value=fauxDrop(k);syncFaux();save();});
});
document.getElementById('bedBoxBtn').addEventListener('click',()=>{fauxCeil.bedBox=!fauxCeil.bedBox;syncFaux();save();});
// dimensions de la petite fenêtre de la cuisine
{
  const iw=document.getElementById('kwin2W'),ih=document.getElementById('kwin2H'),iy=document.getElementById('kwin2Y');
  window.syncKWin2Inputs=()=>{iw.value=Math.round(kWin2.w*100);ih.value=Math.round(kWin2.h*100);iy.value=Math.round(kWin2.y*100);};
  const upd=()=>{
    let w=parseFloat(iw.value),h=parseFloat(ih.value),y=parseFloat(iy.value);
    w=isNaN(w)?kWin2.w*100:Math.min(80,Math.max(20,w));h=isNaN(h)?kWin2.h*100:Math.min(65,Math.max(20,h));
    y=isNaN(y)?kWin2.y*100:Math.min(H*100-5-h,Math.max(95,y));   // au-dessus du plan de travail, sous le plafond
    kWin2.w=w/100;kWin2.h=h/100;kWin2.y=y/100;buildKitchenRight();syncKWin2Inputs();
    if(selected===kWin2Item){selBox.setFromObject(kWin2G);showSel(kWin2Item);}
    save();
  };
  iw.addEventListener('change',upd);ih.addEventListener('change',upd);iy.addEventListener('change',upd);
  syncKWin2Inputs();
}
function applyShowerType(){
  Object.keys(showerModels).forEach(k=>showerModels[k].visible=showerType===k);
  showerItem.info='100 × 70 cm, bac blanc, colonne de douche, '+
    (showerType==='one'?'porte coulissante en verre à une vitre (passage 46 cm)':showerType==='swing'?'porte battante en verre de 60 cm qui s\u2019ouvre vers l\u2019intérieur de la douche':showerType==='swing2'?'2 portes battantes en verre sur toute la largeur, qui s\u2019ouvrent vers l\u2019intérieur (sans partie fixe)':'porte coulissante en verre de 2 × 30 cm (passage 60 cm)')+' ; clique sur la porte pour l\u2019ouvrir';
  document.querySelectorAll('[data-shower]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.shower===showerType)));
  if(selected===showerItem)showSel(showerItem);
}
document.querySelectorAll('[data-shower]').forEach(b=>b.addEventListener('click',()=>{showerType=b.dataset.shower;applyShowerType();save();}));
document.getElementById('tileTone').addEventListener('input',e=>{tileTone=Math.max(-50,Math.min(50,+e.target.value||0));applyTileTone();});
document.getElementById('tileTone').addEventListener('change',()=>save());
document.querySelectorAll('[data-stile]').forEach(b=>b.addEventListener('click',()=>{const k=b.dataset.stile;bathTiles[k]=!bathTiles[k];applyBathTiles();save();}));
function applyKitchenLights(){
  if(kCeilLight)kCeilLight.intensity=kCeilOn?1.5*dimF('kCeil'):0;
  M.kCeilLamp.emissiveIntensity=kCeilOn?0.3+0.9*dimF('kCeil'):0;
  kUnderLights.forEach(l=>l.intensity=kUnderOn?1.3*dimF('kUnder'):0);
  M.kLed.emissiveIntensity=kUnderOn?0.4+1.0*dimF('kUnder'):0;
  bathSpots.forEach(l=>l.intensity=bathOn?1.8*dimF('bath'):0);
  M.bathSpotLens.emissiveIntensity=bathOn?0.3+0.9*dimF('bath'):0;
  const b3=document.getElementById('bathBtn');
  b3.setAttribute('aria-pressed',String(bathOn));b3.title=bathOn?'Éteindre les spots de la salle de bain':'Allumer les spots de la salle de bain';
  const b1=document.getElementById('kCeilBtn'),b2=document.getElementById('kUnderBtn');
  b1.setAttribute('aria-pressed',String(kCeilOn));b1.title=kCeilOn?'Éteindre le plafonnier de la cuisine':'Allumer le plafonnier de la cuisine';
  b2.setAttribute('aria-pressed',String(kUnderOn));b2.title=kUnderOn?'Éteindre les lumières sous les meubles hauts':'Allumer les lumières sous les meubles hauts';
}
// variateurs : chaque curseur règle l'intensité de son luminaire
const DIM_APPLY={spots:()=>applySpots(),bed:()=>applyBedSpots(),fan:()=>applyFanLamp(),kCeil:()=>applyKitchenLights(),kUnder:()=>applyKitchenLights(),bath:()=>applyKitchenLights()};
function syncDims(){
  document.querySelectorAll('[data-dim]').forEach(r=>{r.value=dim[r.dataset.dim];});
  document.querySelectorAll('[data-pct]').forEach(e=>{e.textContent=dim[e.dataset.pct]+' %';});
}
document.querySelectorAll('[data-dim]').forEach(r=>{
  r.addEventListener('input',()=>{const k=r.dataset.dim;dim[k]=Math.min(100,Math.max(5,+r.value||100));syncDims();DIM_APPLY[k]();});
  r.addEventListener('change',()=>save());
});
function applyAmbiance(){
  const A={jour:[1.15,0.6,0.35,0xfff1dc,1.05],soir:[0.45,0.28,0.12,0xffa866,0.95],nuit:[0,0.05,0.02,0xffffff,1.1]}[ambiance];
  const f=ambiance==='jour'?dayLevel/100:1;   // intensité du jour réglable
  sun.intensity=A[0]*f;hemi.intensity=A[1]*f;fill.intensity=A[2]*f;
  document.getElementById('dayRow').hidden=ambiance!=='jour';
  document.getElementById('dayLevel').value=dayLevel;document.getElementById('dayPct').textContent=dayLevel+' %';sun.color.set(A[3]);renderer.toneMappingExposure=A[4];
  sun.castShadow=A[0]>0;
  syncBg();
  document.querySelectorAll('[data-amb]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.amb===ambiance)));
}
function applyFan(){
  const b=document.getElementById('fanBtn');
  b.setAttribute('aria-pressed',String(fanOn));b.textContent=fanOn?'Arrêter le ventilateur':'Mettre en marche le ventilateur';
}

/* ---------- Grande plante verte en pot (déplaçable) ---------- */
// Figuier lyre d'environ 1,70 m dans un grand pot en céramique.
const plant=new THREE.Group();
{
  const r=rng(31);
  const potM=new THREE.MeshStandardMaterial({color:0xe9e4da,roughness:0.5});
  const pot=new THREE.Mesh(new THREE.CylinderGeometry(0.22,0.17,0.42,24),potM);pot.position.y=0.21;pot.castShadow=true;pot.receiveShadow=true;plant.add(pot);
  const rim=new THREE.Mesh(new THREE.TorusGeometry(0.215,0.015,8,28),potM);rim.rotation.x=Math.PI/2;rim.position.y=0.42;plant.add(rim);
  const soil=new THREE.Mesh(new THREE.CylinderGeometry(0.2,0.2,0.02,20),new THREE.MeshStandardMaterial({color:0x4a3526,roughness:1}));soil.position.y=0.4;plant.add(soil);
  const stemM=new THREE.MeshStandardMaterial({color:0x6d5a43,roughness:0.9});
  const leafMs=[0x3f6b35,0x4b7a3c,0x36602f,0x578a44].map(c=>new THREE.MeshStandardMaterial({color:c,roughness:0.55,side:THREE.DoubleSide}));
  const leafGeo=new THREE.SphereGeometry(1,12,8);
  // trois tiges légèrement inclinées, garnies de grandes feuilles
  [[0,0,1.62],[0.07,0.05,1.35],[-0.06,-0.05,1.15]].forEach(([sx,sz,top],si)=>{
    const lean=new THREE.Vector3((r()-0.5)*0.25,1,(r()-0.5)*0.25).normalize();
    const len=top-0.4;
    const stem=new THREE.Mesh(new THREE.CylinderGeometry(0.012,0.02,len,6),stemM);
    stem.position.set(sx+lean.x*len/2,0.4+lean.y*len/2,sz+lean.z*len/2);
    stem.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),lean);stem.castShadow=true;plant.add(stem);
    const n=10+si*2;
    for(let i=0;i<n;i++){
      const t=0.3+0.7*(i/n)+r()*0.04,h=0.4+lean.y*len*t;
      const px=sx+lean.x*len*t,pz=sz+lean.z*len*t;
      const ang=r()*Math.PI*2,out=0.10+r()*0.08;
      const leaf=new THREE.Mesh(leafGeo,leafMs[Math.floor(r()*leafMs.length)]);
      const L=0.13+r()*0.07;
      leaf.scale.set(L*0.62,0.012,L);
      leaf.position.set(px+Math.cos(ang)*out,h,pz+Math.sin(ang)*out);
      leaf.rotation.set(-0.5-r()*0.5,-ang+Math.PI/2,0,'YXZ');
      leaf.castShadow=true;plant.add(leaf);
    }
  });
}
const plantItem=addItem('plant','Grande plante verte',plant,0.5,0.5,{x:0.30,z:3.78,r:0},'figuier lyre d\u2019environ 1,70 m en pot de 44 cm');

/* ---------- Mobilier de cuisine — plan de travail (bois clair, plan de travail et évier noirs,
   micro-ondes encastré, lave-vaisselle) et réfrigérateur : UN SEUL bloc déplaçable et pivotable,
   pour que tous les éléments de la cuisine se déplacent ensemble plutôt que un par un. ---------- */
// façades en chêne clair naturel (fil droit, sans nœuds), plan de travail noir mat grainé, poignées profilées noires
function paleOakTex(){
  const S=512,c=document.createElement('canvas');c.width=c.height=S;
  const g=c.getContext('2d'),r=rng(31);
  g.fillStyle='#dcc5a0';g.fillRect(0,0,S,S);
  for(let i=0;i<220;i++){
    const x0=r()*S,amp=0.5+r()*2.5,fr=0.004+r()*0.01,ph=r()*6,dark=r()<0.7;
    g.strokeStyle=dark?`rgba(120,92,60,${0.06+r()*0.16})`:`rgba(250,240,222,${0.08+r()*0.16})`;
    g.lineWidth=0.5+r()*1.8;g.beginPath();
    for(let y=0;y<=S;y+=8){const x=x0+Math.sin(y*fr+ph)*amp;y?g.lineTo(x,y):g.moveTo(x,y);}
    g.stroke();
  }
  const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.encoding=THREE.sRGBEncoding;return t;
}
function matteBlackTex(){
  const S=256,c=document.createElement('canvas');c.width=c.height=S;
  const g=c.getContext('2d'),r=rng(37);
  g.fillStyle='#262626';g.fillRect(0,0,S,S);
  for(let i=0;i<5000;i++){const v=28+Math.floor(r()*34);g.fillStyle=`rgb(${v},${v},${v})`;g.fillRect(r()*S,r()*S,1,1);}
  const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(3,3);t.encoding=THREE.sRGBEncoding;return t;
}
M.kWood=new THREE.MeshStandardMaterial({map:paleOakTex(),roughness:0.6});
M.kTop=new THREE.MeshStandardMaterial({map:matteBlackTex(),roughness:0.85});
M.kHandle=new THREE.MeshStandardMaterial({color:0x141414,roughness:0.45,metalness:0.4});
M.kSink=new THREE.MeshStandardMaterial({color:0x0c0c0c,roughness:0.18});
M.kTap=new THREE.MeshStandardMaterial({color:0x141414,roughness:0.3,metalness:0.7});
M.kAppliance=new THREE.MeshStandardMaterial({color:0x18181a,roughness:0.32});
M.kApplianceLine=new THREE.MeshStandardMaterial({color:0x35363a,roughness:0.4,metalness:0.5});
M.kMicroGlass=new THREE.MeshStandardMaterial({color:0x0a0a0a,roughness:0.15,metalness:0.3});
M.kShelfBlack=new THREE.MeshStandardMaterial({map:woodTex('#2a2623'),roughness:0.45});
M.kLed=new THREE.MeshStandardMaterial({color:0xf4f4f0,roughness:0.4,emissive:0xfff0d8,emissiveIntensity:0});
const kUnderLights=[];
let kitchenItem,kGeo;
{
  // Bâti le long d'un mur imaginaire en x=0..0.62, longueur en z=0..1.66 ; pivot au centre du bâti.
  const CW=0.62,CL=1.66,cpx=KX1+CW/2,cpz=KZ0+0.02+CL/2;
  const counter=new THREE.Group();
  const cx0=-CW/2,cx1=CW/2,cz0=-CL/2,cz1=CL/2;
  // trois segments bas : bois | lave-vaisselle intégré (façade bois) | évier (bois)
  const segA=cz0+0.55,segB=segA+0.55;
  box(counter,M.kWood,cx0,cx1-0.02,0.10,0.88,cz0,segA-0.01);
  box(counter,M.kWood,cx0,cx1-0.02,0.10,0.88,segA,segB-0.01);   // lave-vaisselle intégré, façade bois
  box(counter,M.kWood,cx0,cx1-0.02,0.10,0.88,segB,cz1);
  // poignées profilées noires en haut des façades basses
  [[cz0,segA-0.01],[segA,segB-0.01],[segB,cz1]].forEach(([a,b])=>box(counter,M.kHandle,cx1-0.02,cx1-0.006,0.835,0.855,a+0.04,b-0.04,false));
  box(counter,M.dark,cx0,cx1-0.07,0,0.10,cz0,cz1);
  box(counter,M.kTop,cx0,cx1,0.88,0.93,cz0,cz1);
  // évier noir intégré, côté gauche (sous le meuble haut de 60 cm)
  const sz=cz1-0.28;
  box(counter,M.kSink,cx0+0.10,cx0+0.50,0.855,0.885,sz-0.24,sz+0.24,false);
  const tap=new THREE.Mesh(new THREE.CylinderGeometry(0.014,0.016,0.26,10),M.kTap);tap.position.set(cx0+0.06,1.03,sz+0.20);counter.add(tap);
  const tapArm=new THREE.Mesh(new THREE.CylinderGeometry(0.012,0.012,0.14,10),M.kTap);tapArm.position.set(cx0+0.06,1.15,sz+0.13);tapArm.rotation.x=-Math.PI/2.3;counter.add(tapArm);
  // meubles hauts de 72 cm (1,48 → 2,20 m) : à droite 57,5 cm avec le micro-ondes en bas,
  // à gauche 60 cm plein ; entre les deux, en haut, une tablette en bois noir (la petite fenêtre est dans le mur)
  const r0=cz0,r1=cz0+0.575,l0=cz1-0.60,l1=cz1,UY0=1.48,UY1=2.20;
  box(counter,M.kWood,cx0,cx0+0.34,UY0,UY1,l0,l1);
  box(counter,M.kWood,cx0,cx0+0.34,1.85,UY1,r0,r1);
  box(counter,M.kAppliance,cx0+0.01,cx0+0.33,UY0,1.85,r0+0.01,r1-0.01);
  box(counter,M.kMicroGlass,cx0+0.33,cx0+0.336,UY0+0.035,1.815,r0+0.05,r1-0.13,false);   // porte vitrée, face à la pièce
  box(counter,M.kApplianceLine,cx0+0.33,cx0+0.338,UY0+0.06,1.79,r1-0.11,r1-0.04,false);   // panneau de commande
  box(counter,M.kShelfBlack,cx0,cx0+0.34,UY1-0.03,UY1,r1,l0);   // tablette en bois noir, même profondeur que les meubles hauts (34 cm)
  // repères du plan de travail (repère du bloc : profondeur en x, longueur en z), pour les appareils posés dessus
  kGeo={top:0.93,uy0:UY0,shelfY:UY1-0.03,cabs:[[r0,r1],[l0,l1]],sink:[sz-0.24,sz+0.24],cx0,cx1,cz0,cz1,gapMid:(r1+l0)/2};
  // poignées profilées noires en bas des portes hautes
  box(counter,M.kHandle,cx0+0.34,cx0+0.354,UY0+0.012,UY0+0.03,l0+0.04,l1-0.04,false);
  box(counter,M.kHandle,cx0+0.34,cx0+0.354,1.862,1.88,r0+0.04,r1-0.04,false);   // tablette en bois noir, en haut, au niveau du dessus des meubles
  // réglette lumineuse sous chaque meuble haut, éclairant le plan de travail
  [[r0,r1],[l0,l1]].forEach(([za,zb])=>{
    box(counter,M.kLed,cx0+0.26,cx0+0.30,UY0-0.012,UY0,za+0.04,zb-0.04,false);
    const L=new THREE.SpotLight(0xfff0d8,0,2.2,1.2,0.8,2);L.position.set(cx0+0.28,UY0-0.03,(za+zb)/2);
    L.target.position.set(cx0+0.36,0.9,(za+zb)/2);counter.add(L,L.target);kUnderLights.push(L);
  });

  // Bloc unique (pas de réfrigérateur) : pivot au centre du plan de travail.
  counter.position.set(0,0,0);
  const kitchen=new THREE.Group();kitchen.position.set(cpx,0,cpz);kitchen.add(counter);
  // par défaut contre le mur de droite en entrant (1,65 m) : le mur d'en face a la fenêtre et le renfoncement
  kitchenItem=addItem('kfurn','Cuisine (plan de travail)',kitchen,CW,CL,{x:(KX0+KX1)/2,z:KZ0+CW/2,r:-Math.PI/2},'plan de travail avec évier et micro-ondes');
  kitchenItem.bounds={x0:KX1,x1:KX0,z0:KZ0,z1:KZ1};
}
// Lave-linge 60 × 48 cm, 85 cm de haut : déplaçable et pivotable dans la cuisine, il peut entrer dans le renfoncement
M.washer=new THREE.MeshStandardMaterial({color:0xf2f2f0,roughness:0.35});
M.washerRing=new THREE.MeshStandardMaterial({color:0xdfe2e5,roughness:0.2,metalness:0.35});   // contour du hublot
M.washerPort=new THREE.MeshStandardMaterial({color:0x1d2327,roughness:0.08,metalness:0.2});    // vitre du hublot
const washerG=new THREE.Group();
{
  // repère local : largeur en x (60 cm), profondeur en z (48 cm), façade du côté +z
  const w=0.30,d=0.24;
  box(washerG,M.washer,-w,w,0.02,0.85,-d,d);
  box(washerG,M.dark,-w+0.01,w-0.01,0,0.02,-d+0.01,d-0.02);                       // socle
  box(washerG,M.kAppliance,-w+0.02,w-0.02,0.73,0.83,d,d+0.004,false);              // bandeau de commandes
  box(washerG,M.washer,-w+0.03,-w+0.18,0.75,0.81,d+0.004,d+0.012,false);           // tiroir à lessive
  const knob=new THREE.Mesh(new THREE.CylinderGeometry(0.03,0.03,0.02,24),M.chromeFix);knob.rotation.x=Math.PI/2;knob.position.set(w-0.08,0.78,d+0.012);washerG.add(knob);
  const ring=new THREE.Mesh(new THREE.TorusGeometry(0.17,0.022,12,40),M.washerRing);ring.position.set(0,0.42,d+0.012);washerG.add(ring);
  const port=new THREE.Mesh(new THREE.CircleGeometry(0.155,40),M.washerPort);port.position.set(0,0.42,d+0.006);washerG.add(port);
}
const washerItem=addItem('washer','Lave-linge',washerG,0.60,0.48,{x:KX1-NICHED+0.24,z:(NICHEZ0+NICHEZ1)/2,r:Math.PI/2},'60 × 48 cm, 85 cm de haut ; il se glisse dans le renfoncement sous la fenêtre');
washerItem.bounds={x0:KX1,x1:KX0,z0:KZ0,z1:KZ1};
washerItem.niche={x0:KX1-NICHED,z0:NICHEZ0,z1:NICHEZ1,h:NICHEH};   // peut entrer dans le renfoncement s'il y tient en largeur
// Tablette au-dessus du lave-linge : longueur, profondeur et couleur réglables ; elle peut entrer dans le renfoncement
M.shelf=new THREE.MeshStandardMaterial({color:0xcfae80,roughness:0.45});
const shelfSize={w:0.65,d:0.60,y:0.86,f:0.30};   // y : dessous de la tablette (m) ; f : longueur du rabat côté pièce (0 = pas de rabat)
const shelfG=new THREE.Group();
// rabat : bout de la longueur articulé qui se rabat vers le bas (clic dessus ou bouton « Rabattre »)
const shelfFlap=new THREE.Group();
const shelfFlapLen=()=>Math.max(0,Math.min(shelfSize.f,0.70,shelfSize.w-0.10));   // au bout de la longueur, 10 cm de partie fixe au moins
function buildShelf(){
  while(shelfG.children.length){const c=shelfG.children.pop();if(c!==shelfFlap)c.geometry&&c.geometry.dispose();}
  while(shelfFlap.children.length){const c=shelfFlap.children.pop();c.geometry&&c.geometry.dispose();}
  // repère local : longueur en x, profondeur en z (mur en −z, pièce en +z) ; 2,5 cm d'épaisseur, par défaut juste au-dessus du lave-linge (85 cm)
  // rabat : dernier morceau de la longueur (côté +x, à l'opposé du mur de gauche), articulé dessous ; il se rabat vers le bas
  const w=shelfSize.w/2,z0=-shelfSize.d/2,z1=shelfSize.d/2,f=shelfFlapLen(),xh=w-f,y0=shelfSize.y,y1=y0+0.025;
  box(shelfG,M.shelf,-w,f>0?xh-0.001:w,y0,y1,z0,z1);   // partie fixe
  if(f>0){
    shelfFlap.position.set(xh,y0,0);   // charnière sous la tablette, en travers
    box(shelfFlap,M.shelf,0,f,0,0.025,z0,z1);
    box(shelfFlap,M.metal,-0.012,0.012,-0.002,0,z0+0.04,z0+0.10,false);box(shelfFlap,M.metal,-0.012,0.012,-0.002,0,z1-0.10,z1-0.04,false);   // charnières
    shelfG.add(shelfFlap);
  }
}
buildShelf();
// angle maximal du rabat : il pend à la verticale, ou s'appuie sur le lave-linge s'il est juste dessous
const _fb=new THREE.Box3(),_wb=new THREE.Box3(),_v3=new THREE.Vector3();
function shelfFlapMax(){
  const f=shelfFlapLen();if(!f)return 0;
  let below=0;
  if(washerG.visible&&shelfG.visible){
    shelfG.updateMatrixWorld();_fb.makeEmpty();
    const w=shelfSize.w/2,d=shelfSize.d/2;
    [[w-f,-d],[w,-d],[w-f,d],[w,d]].forEach(([x,z])=>_fb.expandByPoint(_v3.set(x,0,z).applyMatrix4(shelfG.matrixWorld)));
    _wb.setFromObject(washerG);
    if(_fb.max.x>_wb.min.x&&_fb.min.x<_wb.max.x&&_fb.max.z>_wb.min.z&&_fb.min.z<_wb.max.z&&_wb.max.y<shelfSize.y)below=_wb.max.y;
  }
  const drop=shelfSize.y-below-0.005;
  return drop>=f?Math.PI/2:Math.asin(Math.max(0,drop)/f);
}
markOpenable(openable('shelfFlap',e=>{shelfFlap.rotation.z=e>0?-shelfFlapMax()*e:0;},()=>shelfFlapLen()>0?[shelfFlap]:[]),shelfFlap);
const shelfItem=addItem('shelf','Tablette au-dessus du lave-linge',shelfG,shelfSize.w,shelfSize.d,{x:KX1-NICHED+shelfSize.d/2,z:(NICHEZ0+NICHEZ1)/2,r:Math.PI/2},'');
shelfItem.bounds={x0:KX1,x1:KX0,z0:KZ0,z1:KZ1};
shelfItem.niche={x0:KX1-NICHED,z0:NICHEZ0,z1:NICHEZ1,h:NICHEH};
function shelfInfo(){shelfItem.info=Math.round(shelfSize.w*100)+' × '+Math.round(shelfSize.d*100)+' cm, dessus à '+Math.round((shelfSize.y+0.025)*100)+' cm du sol'+(shelfFlapLen()>0?', rabat de '+Math.round(shelfFlapLen()*100)+' cm au bout (clique dessus pour le rabattre ou le relever)'+(shelfFlapMax()<Math.PI/2-0.01?' ; rabattu, il s\u2019appuie sur le lave-linge : remonte la tablette pour qu\u2019il pende':''):'');}
shelfInfo();
/* Étagère ouverte d'angle : étagères rectangulaires, adossées au mur du fond de l'angle, tenues à gauche par un
   panneau contre l'autre mur et fixées au mur ; côté droit libre, sans montant. Dans l'angle de la cuisine devant
   la porte coulissante ouverte (6 cm de recul pour la porte). Longueur, profondeur, hauteur, nombre d'étagères et
   couleur réglables ; elle se cale dans l'angle de la cuisine le plus proche et peut être supprimée (touche Suppr). */
M.cshelf=new THREE.MeshStandardMaterial({color:0xf1efe9,roughness:0.5});
const cshelf={w:0.50,d:0.30,h:1.80,n:3,back:true,side:false,turn:false};   // back / side : planche du fond (contre le mur) / côté libre ; turn : pivotée dans l'angle
M.cshelfBoard=new THREE.MeshStandardMaterial({color:0x6f4a30,roughness:0.55});
const cshelfG=new THREE.Group();
const boxM=box;   // box « normal », pour la version en miroir ci-dessous
function buildCShelf(){
  while(cshelfG.children.length){const c=cshelfG.children.pop();c.geometry&&c.geometry.dispose();}
  // repère centré : dos le long de z = +d/2 (mur), panneau de gauche contre x = +w/2 (autre mur), côté droit (x = −w/2) libre ;
  // pivotée (dos contre l'autre mur de l'angle), elle est construite en miroir : panneau en x = −w/2, côté libre en x = +w/2
  const W=cshelf.w,Dp=cshelf.d,z0=-Dp/2,z1=Dp/2,sg=cshelf.turn?-1:1;
  const box=(g,m,a,b,y0,y1,c,d,cast)=>boxM(g,m,Math.min(sg*a,sg*b),Math.max(sg*a,sg*b),y0,y1,c,d,cast);
  const x0=-W/2,x1=W/2;
  box(cshelfG,M.cshelf,x1-0.018,x1,0,cshelf.h,z0,z1);   // panneau de gauche
  const zb=cshelf.back?z1-0.012:z1,xs=cshelf.side?x0+0.018:x0;
  if(cshelf.back)box(cshelfG,M.cshelfBoard,x0,x1-0.018,0,cshelf.h,z1-0.012,z1);   // planche du fond, contre le mur
  if(cshelf.side)box(cshelfG,M.cshelfBoard,x0,x0+0.018,0,cshelf.h,z0,zb);         // planche du côté libre
  for(let i=0;i<cshelf.n;i++){
    const y=0.10+i*(cshelf.h-0.12)/(cshelf.n-1);
    box(cshelfG,M.cshelf,xs,x1-0.018,y-0.011,y+0.011,z0,zb);
    if(!cshelf.side)box(cshelfG,M.kHandle,x0+0.03,x0+0.05,y-0.06,y-0.011,zb-0.02,zb,false);   // équerre discrète côté libre
  }
}
buildCShelf();
const CSHELF_GAP=0.06;   // recul devant la porte coulissante
const cshelfItem=addItem('cshelf','Étagère d\u2019angle',cshelfG,cshelf.w,cshelf.d,{x:KX0-cshelf.w/2,z:KZ1-CSHELF_GAP-cshelf.d/2,r:0},'');
// « Pivoter de 90° » (touche R) : dans son angle, le dos passe contre l'autre mur
cshelfItem.onRotate=()=>{
  cshelf.turn=!cshelf.turn;buildCShelf();cshelfInfo();clampItem(cshelfItem);
  if(selected===cshelfItem){selBox.setFromObject(cshelfG);showSel(cshelfItem);}
};
cshelfItem.snapFn=it=>{
  const p=it.obj.position,mx=(KX0+KX1)/2,mz=(KZ0+KZ1)/2;
  const dx=p.x<mx?1:-1,dz=p.z<mz?1:-1,cx=dx>0?KX1:KX0,cz=dz>0?KZ0:KZ1;
  const r=(dx<0&&dz<0?0:dx<0?Math.PI/2:dz>0?Math.PI:-Math.PI/2)+(cshelf.turn?Math.PI/2:0),side=Math.abs(Math.sin(r))>0.5;   // pivotée : dos contre l'autre mur
  const hx=(side?cshelf.d:cshelf.w)/2,hz=(side?cshelf.w:cshelf.d)/2;
  const gap=(cx===KX0&&cz===KZ1)?CSHELF_GAP:0;   // angle de la porte coulissante
  p.set(cx+dx*hx,0,cz+dz*(hz+gap));it.obj.rotation.y=r;
};
function cshelfInfo(){cshelfItem.info=Math.round(cshelf.w*100)+' × '+Math.round(cshelf.d*100)+' cm, hauteur '+Math.round(cshelf.h*100)+' cm, '+cshelf.n+' étagères'+(cshelf.back?', planche du fond':'')+(cshelf.side?', planche du côté libre':', côté libre sans montant')+' ; glisse-la vers un autre angle, « Pivoter de 90° » (touche R) pour mettre son dos contre l\u2019autre mur, touche Suppr pour l\u2019enlever';}
cshelfInfo();
{
  const iw=document.getElementById('cshelfW'),id_=document.getElementById('cshelfD'),ih=document.getElementById('cshelfH'),inn=document.getElementById('cshelfN');
  window.syncCShelfInputs=()=>{iw.value=Math.round(cshelf.w*100);id_.value=Math.round(cshelf.d*100);ih.value=Math.round(cshelf.h*100);inn.value=cshelf.n;
    document.querySelectorAll('[data-cboard]').forEach(b=>b.setAttribute('aria-pressed',String(!!cshelf[b.dataset.cboard])));};
  const upd=()=>{
    const w=parseFloat(iw.value),d=parseFloat(id_.value),h=parseFloat(ih.value),n=parseInt(inn.value,10);
    if(!isNaN(w))cshelf.w=Math.min(1.0,Math.max(0.3,w/100));if(!isNaN(d))cshelf.d=Math.min(0.5,Math.max(0.15,d/100));
    if(!isNaN(h))cshelf.h=Math.min(2.2,Math.max(0.6,h/100));if(!isNaN(n))cshelf.n=Math.min(8,Math.max(2,n));
    cshelfItem.w=cshelf.w;cshelfItem.d=cshelf.d;buildCShelf();cshelfInfo();clampItem(cshelfItem);syncCShelfInputs();
    if(selected===cshelfItem){selBox.setFromObject(cshelfG);showSel(cshelfItem);}
    save();
  };
  [iw,id_,ih,inn].forEach(i=>i.addEventListener('change',upd));
  document.querySelectorAll('[data-cboard]').forEach(b=>b.addEventListener('click',()=>{cshelf[b.dataset.cboard]=!cshelf[b.dataset.cboard];upd();}));
  syncCShelfInputs();
}
// dimensions de la tablette
{
  const iw=document.getElementById('shelfW'),id_=document.getElementById('shelfD'),iy=document.getElementById('shelfY'),iff=document.getElementById('shelfF');
  window.syncShelfInputs=()=>{iw.value=Math.round(shelfSize.w*100);id_.value=Math.round(shelfSize.d*100);iy.value=Math.round((shelfSize.y+0.025)*100);iff.value=Math.round(shelfSize.f*100);
    const b=document.getElementById('shelfFoldBtn');if(b)b.hidden=!(shelfFlapLen()>0);};
  const upd=()=>{
    let w=parseFloat(iw.value),d=parseFloat(id_.value),y=parseFloat(iy.value),f=parseFloat(iff.value);
    w=isNaN(w)?shelfSize.w*100:Math.min(200,Math.max(30,w));d=isNaN(d)?shelfSize.d*100:Math.min(80,Math.max(20,d));
    y=isNaN(y)?(shelfSize.y+0.025)*100:Math.min(220,Math.max(40,y));   // hauteur du dessus, en cm
    f=isNaN(f)?shelfSize.f*100:Math.min(70,Math.max(0,f));
    shelfSize.w=w/100;shelfSize.d=d/100;shelfSize.y=y/100-0.025;shelfSize.f=f/100;shelfItem.w=shelfSize.w;shelfItem.d=shelfSize.d;
    buildShelf();shelfInfo();clampItem(shelfItem);syncShelfInputs();
    if(selected===shelfItem){selBox.setFromObject(shelfG);showSel(shelfItem);}
    save();
  };
  iw.addEventListener('change',upd);id_.addEventListener('change',upd);iy.addEventListener('change',upd);iff.addEventListener('change',upd);
  document.getElementById('shelfFoldBtn').addEventListener('click',()=>{const o=openables.find(x=>x.id==='shelfFlap');if(o)toggleOpenable(o);});
  syncShelfInputs();
}
// WC et lave-main : déplaçables et pivotables (touche R) dans la salle de bain, hors de la douche
const BATH_FREE={x0:SBX0,x1:SBX1-SHW,z0:SBZ0,z1:SBZ1};
/* Mannequin assis sur le WC (1,80 m, 100 kg, corpulence forte) pour vérifier la place autour des toilettes.
   Repère du WC : dos (plaque) côté +z, la personne regarde vers −z ; il suit le WC quand on le déplace. */
M.dummy=new THREE.MeshStandardMaterial({color:0x8fa3b3,roughness:0.6});
const sitterG=new THREE.Group();sitterG.visible=false;wcG.add(sitterG);
let sitterOn=false;
{
  // mesures d'un homme de 1,80 m, 100 kg : épaules 46 cm, bassin assis 42 cm, fesse-genou 62 cm,
  // hauteur du genou assis 56 cm, assise-sommet de la tête 93 cm, pied 27 cm
  const V=(x,y,z)=>new THREE.Vector3(x,y,z);
  const ell=(c,rx,ry,rz)=>{const m=new THREE.Mesh(new THREE.SphereGeometry(1,24,16),M.dummy);m.scale.set(rx,ry,rz);m.position.copy(c);m.castShadow=true;sitterG.add(m);};
  const limb=(a,b,ra,rb)=>{   // segment de membre (rayon ra à l'articulation a, rb à l'articulation b), arrondi aux bouts
    const d=new THREE.Vector3().subVectors(b,a),m=new THREE.Mesh(new THREE.CylinderGeometry(rb,ra,d.length(),16),M.dummy);
    m.position.copy(a).addScaledVector(d,0.5);m.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());m.castShadow=true;sitterG.add(m);
    ell(a,ra,ra,ra);ell(b,rb,rb,rb);
  };
  // tronc d'une seule pièce (profil tourné, aplati d'avant en arrière), du bassin posé sur l'assise (43 cm) aux épaules
  const prof=[[0,0.44],[0.15,0.445],[0.205,0.49],[0.215,0.55],[0.20,0.64],[0.19,0.74],[0.185,0.84],[0.19,0.93],[0.19,0.99],[0.16,1.035],[0.09,1.06],[0,1.065]];
  const trunk=new THREE.Mesh(new THREE.LatheGeometry(prof.map(([r,y])=>new THREE.Vector2(r,y)),32),M.dummy);
  trunk.scale.z=0.75;trunk.position.z=0.05;trunk.castShadow=true;sitterG.add(trunk);
  ell(V(0,0.68,-0.03),0.165,0.14,0.13);  // ventre (100 kg)
  limb(V(0,1.05,0.06),V(0,1.13,0.05),0.065,0.06);   // cou
  ell(V(0,1.25,0.04),0.085,0.11,0.10);   // tête : sommet à 1,36 m, soit 93 cm au-dessus de l'assise
  ell(V(0,1.23,-0.05),0.025,0.03,0.03);  // nez, pour voir où regarde la personne
  [-1,1].forEach(sd=>{
    const hip=V(sd*0.10,0.52,0.02),knee=V(sd*0.11,0.50,-0.43),ankle=V(sd*0.12,0.08,-0.44);
    limb(hip,knee,0.095,0.06);             // cuisse
    limb(knee,ankle,0.055,0.035);          // jambe
    box(sitterG,M.dummy,sd*0.12-0.05,sd*0.12+0.05,0,0.06,-0.66,-0.39);   // pied (27 cm)
    const sh=V(sd*0.21,1.01,0.06),el=V(sd*0.24,0.72,0.00),wr=V(sd*0.16,0.60,-0.24);
    limb(sh,el,0.05,0.042);                // bras
    limb(el,wr,0.04,0.03);                 // avant-bras, posé sur la cuisse
    ell(V(sd*0.15,0.585,-0.31),0.04,0.02,0.08);   // main
  });
}
function syncDimsBtn(){
  const b=document.getElementById('dimsBtn');b.setAttribute('aria-pressed',String(dimsOn));
  tip(b,dimsOn?'Masquer les cotes (distances aux murs)':'Afficher les cotes : distances entre l\u2019élément sélectionné et les murs');
}
document.getElementById('dimsBtn').addEventListener('click',()=>{dimsOn=!dimsOn;syncDimsBtn();dimTxt='';save();});
function applySitter(){
  sitterG.visible=sitterOn;
  const b=document.getElementById('sitterBtn');
  b.setAttribute('aria-pressed',String(sitterOn));
  tip(b,sitterOn?'Enlever la personne assise sur les WC':'Personne assise sur les WC (1,80 m, 100 kg) : genoux à 80 cm et pieds à 91 cm du mur du WC, 58 cm de large aux coudes');
}
document.getElementById('sitterBtn').addEventListener('click',()=>{sitterOn=!sitterOn;applySitter();save();});
// colonne de douche : glisse le long des trois murs de la douche et se retourne face à la douche
const SHZ0=SBZ1-1.00,SHX0=SBX1-SHW,COLM=0.18;   // COLM : écart minimal avec les angles
const showerColItem=addItem('showercol','Colonne de douche',showerColG,0.10,0.36,{x:SBX1,z:(SHZ0+SBZ1)/2+0.15,r:0},
  'mitigeur, pomme de douche et douchette ; glisse-la le long des murs de la douche');
showerColItem.noRotate=true;
showerColItem.snapFn=it=>{
  const p=it.obj.position,x=Math.min(SBX1,Math.max(SHX0,p.x)),z=Math.min(SBZ1,Math.max(SBZ0,p.z));
  const d={x1:SBX1-x,z1:SBZ1-z,z0:z-SBZ0},k=Object.keys(d).reduce((a,b)=>d[a]<=d[b]?a:b);
  if(k==='x1'){p.set(SBX1,0,Math.min(SBZ1-COLM,Math.max(SHZ0+COLM,z)));it.obj.rotation.y=0;}
  else{p.set(Math.min(SBX1-COLM,Math.max(SHX0+COLM,x)),0,k==='z1'?SBZ1:SBZ0);it.obj.rotation.y=k==='z1'?-Math.PI/2:Math.PI/2;}
};
/* Miroir de la salle de bain : largeur, hauteur et hauteur du bas réglables ; il glisse le long des murs de la
   partie libre (mur du lave-main, mur du fond, mur de la porte à côté de la porte) et se colle au mur le plus proche. */
M.mirrorFrame=new THREE.MeshStandardMaterial({color:0x2b2b2b,roughness:0.4,metalness:0.3});
M.mirrorGlass=(()=>{   // reflet suggéré : dégradé clair-foncé, légèrement métallique
  const c=document.createElement('canvas');c.width=64;c.height=256;const g=c.getContext('2d');
  const gr=g.createLinearGradient(0,0,64,256);gr.addColorStop(0,'#e9eef0');gr.addColorStop(0.45,'#b9c4c9');gr.addColorStop(0.55,'#cfd8dc');gr.addColorStop(1,'#8e9aa0');
  g.fillStyle=gr;g.fillRect(0,0,64,256);const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;
  return new THREE.MeshStandardMaterial({map:t,roughness:0.08,metalness:0.6});
})();
const mirror={w:0.45,h:0.60,y:1.10};
const mirrorG=new THREE.Group();
function buildMirror(){
  while(mirrorG.children.length){
    const c=mirrorG.children.pop();c.geometry&&c.geometry.dispose();
    if(c.getRenderTarget){c.getRenderTarget().dispose();c.material.dispose();}   // ancien miroir réfléchissant
  }
  // repère local : mur en x=0, le miroir avance vers −x ; largeur le long de z
  const w=mirror.w/2,y0=mirror.y,y1=mirror.y+mirror.h,f=0.02,gw=mirror.w-2*f,gh=mirror.h-2*f;
  box(mirrorG,M.mirrorFrame,-0.02,0,y0,y1,-w,w,false);
  // vrai reflet, comme la porte de l'armoire (sinon, verre argenté)
  let glass;
  if(THREE.Reflector){
    const px=Math.min(2,window.devicePixelRatio||1);
    glass=new THREE.Reflector(new THREE.PlaneGeometry(gw,gh),{textureWidth:Math.round(512*px*gw/0.5),textureHeight:Math.round(512*px*gh/0.5),color:0x9aa3a3,clipBias:0.003});
  }else glass=new THREE.Mesh(new THREE.PlaneGeometry(gw,gh),M.mirrorGlass);
  glass.rotation.y=-Math.PI/2;glass.position.set(-0.021,(y0+y1)/2,0);mirrorG.add(glass);
}
buildMirror();
const MIR_WALLS=[   // [axe, position du mur, début, fin, rotation]
  ['x',SBX0,SBZ0,SBZ1,Math.PI],             // mur du lave-main (miroir tourné vers +x)
  ['z',SBZ1,SBX0,SBX1-SHW,-Math.PI/2],      // mur du fond
  ['z',SBZ0,SBX0,BDX0,Math.PI/2],           // mur de la porte, à gauche de la porte
];
const mirrorItem=addItem('mirror','Miroir',mirrorG,0.03,mirror.w,{x:SBX0,z:SBZ0+0.27,r:Math.PI},'');
mirrorItem.noRotate=true;
mirrorItem.snapFn=it=>{
  const p=it.obj.position,hw=mirror.w/2;let best=null;
  MIR_WALLS.forEach(([ax,pos,a0,a1,r])=>{
    const along=ax==='x'?p.z:p.x,dist=Math.abs((ax==='x'?p.x:p.z)-pos);
    if(a1-a0<mirror.w)return;
    const a=Math.min(a1-hw,Math.max(a0+hw,along)),d=dist+Math.abs(a-along);
    if(!best||d<best.d)best={d,ax,pos,a,r};
  });
  if(!best)return;
  if(best.ax==='x')p.set(best.pos,0,best.a);else p.set(best.a,0,best.pos);
  it.obj.rotation.y=best.r;
};
function mirrorInfo(){mirrorItem.info=Math.round(mirror.w*100)+' × '+Math.round(mirror.h*100)+' cm, bas à '+Math.round(mirror.y*100)+' cm du sol ; glisse-le le long des murs';}
mirrorInfo();
{
  const iw=document.getElementById('mirrorW'),ih=document.getElementById('mirrorH'),iy=document.getElementById('mirrorY');
  window.syncMirrorInputs=()=>{iw.value=Math.round(mirror.w*100);ih.value=Math.round(mirror.h*100);iy.value=Math.round(mirror.y*100);};
  const upd=()=>{
    const w=parseFloat(iw.value),h=parseFloat(ih.value),y=parseFloat(iy.value);
    if(!isNaN(w))mirror.w=Math.min(1.5,Math.max(0.2,w/100));if(!isNaN(h))mirror.h=Math.min(1.5,Math.max(0.2,h/100));
    if(!isNaN(y))mirror.y=Math.min(H-0.05-mirror.h,Math.max(0.4,y/100));
    mirrorItem.d=mirror.w;buildMirror();mirrorInfo();clampItem(mirrorItem);syncMirrorInputs();
    if(selected===mirrorItem){selBox.setFromObject(mirrorG);showSel(mirrorItem);}
    save();
  };
  [iw,ih,iy].forEach(i=>i.addEventListener('change',upd));
  syncMirrorInputs();
}
/* Climatiseur mural (split) : 77 × 28,8 × 22,5 cm, au-dessus de la fenêtre de la cuisine ; il glisse le long des
   murs de la cuisine, hauteur du bas réglable (il reste sous le plafond ou le faux plafond). */
M.acBody=new THREE.MeshStandardMaterial({color:0xf5f5f3,roughness:0.35});
M.acGrey=new THREE.MeshStandardMaterial({color:0xd9dad8,roughness:0.4});
M.acVent=new THREE.MeshStandardMaterial({color:0x4a4d50,roughness:0.6});
M.acLed=new THREE.MeshStandardMaterial({color:0x9fd4ff,emissive:0x3b8fd6,emissiveIntensity:0.8});
const ac={y:WINY1+0.10};
const AC_W=0.77,AC_H=0.288,AC_D=0.225;
const acG=new THREE.Group();
const acBottom=()=>Math.max(1.5,Math.min(ac.y,ceilY('kitchen')-AC_H-0.02));
function buildAC(){
  while(acG.children.length){const c=acG.children.pop();c.geometry.dispose();}
  // repère local : mur en x=0, l'appareil avance vers −x ; longueur le long de z
  const w=AC_W/2,y0=acBottom(),y1=y0+AC_H,d=AC_D;
  box(acG,M.acBody,-d+0.02,0,y0+0.02,y1,-w,w);                           // caisson
  box(acG,M.acBody,-d,-d+0.02,y0+0.07,y1-0.01,-w+0.005,w-0.005);           // façade
  box(acG,M.acGrey,-d-0.001,-d+0.02,y0+0.066,y0+0.07,-w+0.005,w-0.005,false);   // joint de façade
  box(acG,M.acVent,-d+0.02,-0.03,y0,y0+0.02,-w+0.03,w-0.03,false);         // sortie d'air, dessous
  box(acG,M.acGrey,-d,-d+0.06,y0+0.02,y0+0.066,-w+0.02,w-0.02);            // volet orientable
  box(acG,M.acLed,-d-0.002,-d,y0+0.085,y0+0.093,w-0.09,w-0.05,false);      // voyant
}
buildAC();
const AC_WALLS=[   // [axe, position du mur, début, fin, rotation]
  ['x',KX1,KZ0,KZ1,Math.PI],        // mur de la fenêtre
  ['x',KX0,KZ0,KZ1,0],              // mur côté pièce principale
  ['z',KZ0,KX1,KX0,Math.PI/2],
  ['z',KZ1,KX1,KX0,-Math.PI/2],
];
const acItem=addItem('ac','Climatiseur',acG,AC_D,AC_W,{x:KX1,z:(WINZ0+WINZ1)/2,r:Math.PI},'');
acItem.noRotate=true;
acItem.snapFn=it=>{
  const p=it.obj.position,hw=AC_W/2;let best=null;
  AC_WALLS.forEach(([ax,pos,a0,a1,r])=>{
    const along=ax==='x'?p.z:p.x,dist=Math.abs((ax==='x'?p.x:p.z)-pos);
    const a=Math.min(a1-hw,Math.max(a0+hw,along)),d=dist+Math.abs(a-along);
    if(!best||d<best.d)best={d,ax,pos,a,r};
  });
  if(best.ax==='x')p.set(best.pos,0,best.a);else p.set(best.a,0,best.pos);
  it.obj.rotation.y=best.r;
};
function acInfo(){acItem.info='77 × 28,8 cm, 22,5 cm de profondeur, bas à '+Math.round(acBottom()*100)+' cm du sol ; glisse-le le long des murs de la cuisine';}
acInfo();
{
  const iy=document.getElementById('acY');
  window.syncAcInputs=()=>{iy.value=Math.round(ac.y*100);};
  iy.addEventListener('change',()=>{
    const y=parseFloat(iy.value);if(!isNaN(y))ac.y=Math.min(2.70,Math.max(1.50,y/100));
    buildAC();acInfo();syncAcInputs();
    if(selected===acItem){selBox.setFromObject(acG);showSel(acItem);}
    save();
  });
  syncAcInputs();
}
/* ---------- Multicuiseur Ninja Combi (38 × 30,99 cm, 40,01 cm de haut) ----------
   Deux supports possibles : l'étagère d'angle (par défaut, en face du lave-linge) ou le plan de travail.
   - Sur l'étagère d'angle : posé sur la planche la plus proche de 93 cm (hauteur du plan de travail) où il tient
     en hauteur, dos contre le panneau du fond ; il suit l'étagère quand on la déplace, la pivote ou la redimensionne.
   - Sur le plan de travail : il y glisse (jamais sur l'évier) et suit la cuisine quand on la déplace ou la pivote.
   On le fait passer d'un support à l'autre en le faisant glisser. Si l'étagère est supprimée ou masquée,
   il retourne sur le plan de travail.
   Porte vitrée abattante à gauche (clic dessus pour l'abaisser), bandeau de commandes noir à droite. */
M.combiSteel=new THREE.MeshStandardMaterial({color:0xb4b8bc,roughness:0.32,metalness:0.55});
M.combiLid=new THREE.MeshStandardMaterial({color:0x9ea3a8,roughness:0.38,metalness:0.5});
M.combiDark=new THREE.MeshStandardMaterial({color:0x2a2c2f,roughness:0.55});
M.combiPanel=new THREE.MeshStandardMaterial({color:0x0e0f10,roughness:0.25});
M.combiGlass=new THREE.MeshStandardMaterial({color:0x15181b,roughness:0.08,metalness:0.2,transparent:true,opacity:0.85});
M.combiInside=new THREE.MeshStandardMaterial({color:0x3a3d40,roughness:0.6,metalness:0.3});
M.combiScreen=new THREE.MeshStandardMaterial({color:0x10161c,roughness:0.3,emissive:0x5fb4ff,emissiveIntensity:0.35});
const COMBI={w:0.38,d:0.3099,h:0.4001};   // dimensions du fabricant
const COMBI_DEF_ON='cshelf';   // support par défaut : l'étagère d'angle
let combiOn=COMBI_DEF_ON;
// position sur le plan de travail : u le long du plan, v en profondeur (repère du bloc cuisine)
const COMBI_DEF={u:kGeo.gapMid,v:kGeo.cx0+0.05+COMBI.d/2};
let combiAt=Object.assign({},COMBI_DEF);
// 3e support, « free » : une surface plane d'un autre meuble (table murale dépliée, table basse, lave-linge, tablette).
// Position mémorisée dans le repère du meuble (lx, lz) avec l'angle relatif lr, pour qu'il le suive.
let combiFree={sid:'',lx:0,lz:0,lr:0};
const COMBI_SUPPORTS=[
  {id:'table',iid:'table',name:'la table murale',obj:()=>table,ok:()=>tableT>0.9&&tableTarget>0.5},
  {id:'coffee',iid:'coffee',name:'la table basse',obj:()=>ctTopG,ok:()=>true},
  {id:'washer',iid:'washer',name:'le lave-linge',obj:()=>washerG,ok:()=>true},
  {id:'shelf',iid:'shelf',name:'la tablette',obj:()=>shelfG,ok:()=>true},
];
const supItem=d=>items.find(i=>i.id===d.iid);
const supValid=d=>{const it=supItem(d);return!!it&&shown(it.obj)&&!removed.has(it.id)&&!hiddenIds.has(it.id)&&d.ok();};
// emprise de la surface dans le repère du meuble (sans rotation) et hauteur du dessus
function supBox(d){
  const it=supItem(d),o=it.obj,r=o.rotation.y;
  o.rotation.y=0;o.updateMatrixWorld(true);
  const b=new THREE.Box3().setFromObject(d.obj());
  o.rotation.y=r;o.updateMatrixWorld(true);
  return{x0:b.min.x-o.position.x,x1:b.max.x-o.position.x,z0:b.min.z-o.position.z,z1:b.max.z-o.position.z,top:b.max.y};
}
// surface plane (la plus haute) sous le point (x, z) du monde
function combiSupportAt(px,pz){
  let best=null;
  COMBI_SUPPORTS.forEach(d=>{
    if(!supValid(d))return;
    const o=supItem(d).obj,r=o.rotation.y,c=Math.cos(r),s=Math.sin(r),dx=px-o.position.x,dz=pz-o.position.z;
    const lx=dx*c-dz*s,lz=dx*s+dz*c,b=supBox(d),m=0.02;
    if(lx>=b.x0-m&&lx<=b.x1+m&&lz>=b.z0-m&&lz<=b.z1+m&&(!best||b.top>best.top))best={d,lx,lz,top:b.top,rot:r};
  });
  return best;
}
const combiG=new THREE.Group(),combiBody=new THREE.Group(),combiDoor=new THREE.Group();
combiBody.position.y=kGeo.top;combiG.add(combiBody);
{
  const g=combiBody,w=COMBI.w/2,d=COMBI.d/2,zf=d-0.012;   // largeur en x, profondeur en z, façade du côté +z
  box(g,M.combiDark,-w+0.004,w-0.004,0,0.045,-d+0.004,d-0.004);              // socle gris foncé
  box(g,M.combiSteel,-w,w,0.045,0.375,-d,zf);                                 // caisson inox
  box(g,M.combiLid,-w+0.004,w-0.004,0.375,COMBI.h,-d+0.004,d-0.004);          // couvercle plat
  for(let i=0;i<9;i++){const x=-w+0.05+i*(2*w-0.10)/8;box(g,M.combiDark,x-0.006,x+0.006,COMBI.h-0.001,COMBI.h+0.002,-d+0.03,-d+0.10,false);}   // ouïes du couvercle, à l'arrière
  [-1,1].forEach(sx=>{for(let i=0;i<6;i++){const z=-d+0.05+i*0.035;box(g,M.combiDark,sx*w-0.002,sx*w+0.002,0.30,0.355,z-0.007,z+0.007,false);}});   // ouïes latérales
  // cavité, visible porte ouverte
  const dx0=-w+0.02,dx1=w-0.115,dy0=0.065,dy1=0.315;
  box(g,M.combiInside,dx0+0.012,dx1-0.012,dy0+0.012,dy1-0.012,zf-0.004,zf+0.001,false);
  // porte abattante : charnière en bas de la façade
  combiDoor.position.set((dx0+dx1)/2,dy0,zf);g.add(combiDoor);
  const dw=(dx1-dx0)/2,dh=dy1-dy0;
  box(combiDoor,M.combiSteel,-dw,dw,0,dh,0,0.012);                                    // cadre
  box(combiDoor,M.combiGlass,-dw+0.018,dw-0.018,0.018,dh-0.032,0.012,0.014,false);    // vitre fumée
  box(combiDoor,M.combiPanel,-dw+0.03,dw-0.03,dh-0.024,dh-0.008,0.012,0.024,false);   // prise de la porte, en haut
  // bandeau de commandes noir : écran, molette et touches
  const px0=w-0.105,px1=w-0.012;
  box(g,M.combiPanel,px0,px1,0.06,0.36,zf,zf+0.012);
  box(g,M.combiScreen,px0+0.015,px1-0.015,0.29,0.325,zf+0.012,zf+0.014,false);
  const dial=new THREE.Mesh(new THREE.CylinderGeometry(0.026,0.028,0.02,28),M.combiSteel);
  dial.rotation.x=Math.PI/2;dial.position.set((px0+px1)/2,0.20,zf+0.022);g.add(dial);
  [0.13,0.10].forEach(y=>box(g,M.combiLid,px0+0.02,px1-0.02,y-0.008,y+0.008,zf+0.012,zf+0.016,false));
}
markOpenable(openable('combiDoor',e=>{combiDoor.rotation.x=Math.PI/2*e;},()=>[combiDoor],0.9),combiDoor);
// repère du bloc cuisine ↔ monde
function combiWorld(kx,kz,r,u,v){const c=Math.cos(r),s=Math.sin(r);return{x:kx+v*c+u*s,z:kz-v*s+u*c};}
const combiItem=(()=>{
  const k=kitchenItem.def,p=combiWorld(k.x,k.z,k.r,COMBI_DEF.u,COMBI_DEF.v);
  return addItem('combi','Multicuiseur Ninja Combi',combiG,COMBI.w,COMBI.d,{x:p.x,z:p.z,r:k.r+Math.PI/2},'');
})();
// rotation par quarts de tour sur son support (bouton 90° ou touche R) ; combiQ : nombre de quarts de tour
let combiQ=0;
const shelfOk=()=>!removed.has('cshelf')&&!hiddenIds.has('cshelf');
// planches de l'étagère d'angle : hauteur du dessus et hauteur libre jusqu'à la planche suivante
function cshelfBoards(){
  const T=0.022,out=[];
  for(let i=0;i<cshelf.n;i++){
    const y=0.10+i*(cshelf.h-0.12)/(cshelf.n-1);
    out.push({top:y+T/2,free:i<cshelf.n-1?(0.10+(i+1)*(cshelf.h-0.12)/(cshelf.n-1)-T/2)-(y+T/2):H-(y+T/2)});
  }
  return out;
}
// planche choisie : la plus proche de 93 cm parmi celles où il tient en hauteur, à 1,40 m du sol au plus ;
// s'il ne tient nulle part, la planche la plus proche de 93 cm (et un avertissement)
function combiBoard(){
  const b=cshelfBoards(),fit=b.filter(x=>x.free>=COMBI.h&&x.top<=1.40),near=(a,x)=>Math.abs(x.top-0.93)<Math.abs(a.top-0.93)?x:a;
  return(fit.length?fit:b).reduce(near);
}
// premier ajout du multicuiseur à un plan : on enlève des planches à l'étagère d'angle (sans changer ses dimensions)
// jusqu'à ce qu'il tienne sur une planche entre 75 et 115 cm du sol
function fitShelfForCombi(){
  const n0=cshelf.n;
  for(let n=n0;n>=2;n--){
    cshelf.n=n;
    if(cshelfBoards().some(x=>x.free>=COMBI.h+0.01&&x.top>=0.75&&x.top<=1.15))break;
  }
  if(cshelf.n!==n0){buildCShelf();cshelfInfo();if(window.syncCShelfInputs)syncCShelfInputs();}
}
// pose (position, hauteur) sur la surface plane choisie ; sans l'information du texte, pour pouvoir suivre une table qui bouge
function placeFree(d){
  const it=supItem(d),o=it.obj,r=o.rotation.y,c=Math.cos(r),s=Math.sin(r),b=supBox(d),m=0.12;
  const cl=(v,a,z)=>z-a<2*m?(a+z)/2:Math.min(z-m,Math.max(a+m,v));
  combiFree.lx=cl(combiFree.lx,b.x0,b.x1);combiFree.lz=cl(combiFree.lz,b.z0,b.z1);
  combiG.position.set(o.position.x+combiFree.lx*c+combiFree.lz*s,0,o.position.z-combiFree.lx*s+combiFree.lz*c);
  combiG.rotation.y=r+combiFree.lr;combiBody.position.y=b.top;
  return b.top;
}
function combiCm(v){return String(Math.round(v*1000)/10).replace('.',',');}
let combiBoardNow=null;
// demi-encombrement du multicuiseur dans le repère de son support : [en x, en z] selon le quart de tour
const combiHalf=()=>combiQ%2?[COMBI.w/2,COMBI.d/2]:[COMBI.d/2,COMBI.w/2];
let combiShelfFit=null;   // calculé par placeCombi sur l'étagère : dépassement à l'avant, côté de la porte
function combiInfo(onShelf,fd){
  const tail=' ; « Pivoter de 90° » (touche R) pour le tourner, glisse-le sur n\u2019importe quelle surface plane (plan de travail, étagère d\u2019angle, tablette, table, lave-linge…) pour l\u2019y poser, clic sur sa porte pour l\u2019abaisser';
  if(fd){combiItem.info='38 × 31 cm, 40 cm de haut, posé sur '+fd.name+' à '+Math.round(combiBody.position.y*100)+' cm du sol'+tail;return;}
  if(onShelf){
    const b=combiBoardNow,f=combiShelfFit,warn=[];
    if(b.free<COMBI.h)warn.push('il ne tient pas en hauteur : '+combiCm(b.free)+' cm entre deux planches pour 40 cm, enlève une planche');
    if(f.width<f.need)warn.push('l\u2019étagère est trop étroite ('+combiCm(f.width)+' cm utiles pour '+combiCm(f.need)+' cm)');
    if(f.door==='back'||f.door==='panel')warn.push('sa porte est contre '+(f.door==='back'?'le fond':'le panneau')+' de l\u2019étagère, elle ne peut pas s\u2019ouvrir');
    combiItem.info='38 × 31 cm, 40 cm de haut, posé sur l\u2019étagère d\u2019angle à '+Math.round(b.top*100)+' cm du sol'
      +(f.door==='front'?', porte vers l\u2019avant':f.door==='side'?', porte du côté ouvert de l\u2019étagère':'')
      +(b.free>=COMBI.h?' ; '+Math.round((b.free-COMBI.h)*100)+' cm de libre au-dessus pour la vapeur':'')
      +(f.over>0.001?' ; il dépasse de '+combiCm(f.over)+' cm à l\u2019avant de la planche':'')
      +(warn.length?' ; attention : '+warn.join(' ; '):'')+tail;
    return;
  }
  const hu=combiHalf()[1],a=combiAt.u-hu,b=combiAt.u+hu,under=kGeo.cabs.some(([c0,c1])=>a<c1-0.005&&b>c0+0.005);
  const free=Math.round(((under?kGeo.uy0:kGeo.shelfY)-kGeo.top-COMBI.h)*100);
  combiItem.info='38 × 31 cm, 40 cm de haut, posé sur le plan de travail'+['',', porte de côté',' ; attention : sa porte est contre le mur, elle ne peut pas s\u2019ouvrir',', porte de côté'][combiQ]+' ; '+(under
    ?'sous un meuble haut : '+free+' cm seulement au-dessus, la vapeur et la chaleur montent dans le meuble'
    :'entre les meubles hauts : '+free+' cm de libre au-dessus pour la vapeur')+tail;
}
// position sur le plan de travail ramenée dans ses limites (le long du plan sans aller sur l'évier, en profondeur)
function clampCombiAt(){
  const[hv,hu]=combiHalf(),cl=(x,a,b)=>Math.min(b,Math.max(a,x));
  combiAt={u:cl(combiAt.u,kGeo.cz0+hu+0.01,kGeo.sink[0]-hu-0.02),v:cl(combiAt.v,kGeo.cx0+hv+0.02,kGeo.cx1-hv)};
}
// pose le multicuiseur sur son support (appelé aussi quand la cuisine ou l'étagère d'angle bouge ou change)
function placeCombi(){
  const onShelf=combiOn==='cshelf'&&shelfOk(),q=combiQ*Math.PI/2;
  let fd=null;
  if(combiOn==='free'){fd=COMBI_SUPPORTS.find(d=>d.id===combiFree.sid);if(!fd||!supValid(fd)){fd=null;combiOn='counter';}}
  if(fd){placeFree(fd);}
  else if(onShelf){
    const o=cshelfG,r=o.rotation.y,sg=cshelf.turn?-1:1,b=combiBoardNow=combiBoard(),[hz,hx]=combiHalf();   // l'étagère est tournée d'un quart de tour par rapport au plan de travail
    // repère de l'étagère : dos en z = +d/2, ouverte vers −z ; planches entre le côté libre (−sg) et le panneau (+sg)
    const xa=cshelf.side?-cshelf.w/2+0.018:-cshelf.w/2,xb=cshelf.w/2-0.018,zb=cshelf.d/2-(cshelf.back?0.012:0);
    // porte : quart de tour 0 → avant (−z), 1 → −x, 2 → fond, 3 → +x ; vers le côté libre, il s'adosse au panneau
    const dirX=combiQ===1?-1:combiQ===3?1:0,door=combiQ===0?'front':combiQ===2?'back':dirX===-sg?'side':'panel';
    const ux=door==='side'?xb-0.003-hx:(xa+xb)/2,lx=sg*ux,lz=zb-0.003-hz;
    combiShelfFit={door,over:-cshelf.d/2-(lz-hz),width:xb-xa,need:2*hx};
    const p=combiWorld(o.position.x,o.position.z,r,lz,lx);
    combiG.position.set(p.x,0,p.z);combiG.rotation.y=r+Math.PI+q;combiBody.position.y=b.top;
  }else{
    clampCombiAt();
    const k=kitchenItem.obj,r=k.rotation.y,p=combiWorld(k.position.x,k.position.z,r,combiAt.u,combiAt.v);
    combiG.position.set(p.x,0,p.z);combiG.rotation.y=r+Math.PI/2+q;combiBody.position.y=kGeo.top;
  }
  combiInfo(onShelf,fd);
  if(selected===combiItem){selBox.setFromObject(combiG);showSel(combiItem);}
}
function combiTick(){
  if(combiOn!=='free')return;
  const d=COMBI_SUPPORTS.find(x=>x.id===combiFree.sid);
  if(!d||!supValid(d)){placeCombi();return;}   // la table se replie : il retourne sur le plan de travail
  if(d.id==='table'||d.id==='coffee')placeFree(d);
}
combiItem.onRotate=()=>{
  if(combiOn==='free'){combiFree.lr+=Math.PI/2;placeCombi();return;}
  combiQ=(combiQ+1)%4;placeCombi();
};
combiItem.snapFn=it=>{
  const px=it.obj.position.x,pz=it.obj.position.z;
  if(shelfOk()){
    const[x0,x1,z0,z1]=itemBox(cshelfItem),m=0.15;
    if(px>x0-m&&px<x1+m&&pz>z0-m&&pz<z1+m){combiOn='cshelf';placeCombi();return;}
  }
  const sup=combiSupportAt(px,pz);
  if(sup){combiOn='free';combiFree={sid:sup.d.id,lx:sup.lx,lz:sup.lz,lr:combiG.rotation.y-sup.rot};placeCombi();return;}
  const k=kitchenItem.obj,r=k.rotation.y,c=Math.cos(r),s=Math.sin(r),dx=px-k.position.x,dz=pz-k.position.z;
  combiAt={u:dx*s+dz*c,v:dx*c-dz*s};
  if(shelfOk())combiOn='counter';   // étagère supprimée ou masquée : il y retournera quand elle reviendra
  placeCombi();
};
// le multicuiseur suit son support : cuisine ou étagère d'angle déplacée, pivotée, redimensionnée, supprimée ou masquée
{
  const clamp0=clampItem;
  clampItem=function(it){clamp0(it);if(it===kitchenItem||it===cshelfItem||(combiOn==='free'&&COMBI_SUPPORTS.some(d=>d.iid===it.id)))placeCombi();};
  const show0=applyShow;
  applyShow=function(){const r=show0.apply(this,arguments);placeCombi();return r;};
}
placeCombi();
/* ---------- Pièce principale : cheminée électrique encastrée et trois tableaux ----------
   Objets muraux : ils glissent le long des murs de la pièce et se collent au mur le plus proche.
   Repère local commun : mur en x = 0, l'objet avance vers −x, largeur le long de z. */
const STUDIO_WALLS=[   // [axe, position du mur, début, fin, rotation]
  ['x',0,0,D,Math.PI],['x',W,0,D,0],['z',0,0,W,Math.PI/2],['z',D,0,W,-Math.PI/2],
];
function studioWallSnap(half){
  return it=>{
    const p=it.obj.position,hw=half();let best=null;
    STUDIO_WALLS.forEach(([ax,pos,a0,a1,r])=>{
      if(a1-a0<2*hw)return;
      const along=ax==='x'?p.z:p.x,dist=Math.abs((ax==='x'?p.x:p.z)-pos);
      const a=Math.min(a1-hw,Math.max(a0+hw,along)),d=dist+Math.abs(a-along);
      if(!best||d<best.d)best={d,ax,pos,a,r};
    });
    if(!best)return;
    if(best.ax==='x')p.set(best.pos,0,best.a);else p.set(best.a,0,best.pos);
    it.obj.rotation.y=best.r;
  };
}
// Cheminée électrique : insert affleurant (cadre, vitre sombre, flammes animées sur un lit de braises)
M.fireFrame=new THREE.MeshStandardMaterial({color:0x1f2124,roughness:0.35,metalness:0.3});
M.fireBack=new THREE.MeshStandardMaterial({color:0x0b0b0c,roughness:0.9});
M.fireGlass=new THREE.MeshStandardMaterial({color:0x111214,roughness:0.05,metalness:0.2,transparent:true,opacity:0.35,depthWrite:false});
const flameTex=(()=>{
  const c=document.createElement('canvas');c.width=512;c.height=128;const g=c.getContext('2d'),r=rng(71);
  g.globalCompositeOperation='lighter';
  for(let i=0;i<46;i++){
    const x=r()*512,w=14+r()*30,h=40+r()*80;
    const gr=g.createLinearGradient(0,128,0,128-h);
    gr.addColorStop(0,'rgba(255,140,30,0.9)');gr.addColorStop(0.45,'rgba(255,90,10,0.55)');gr.addColorStop(1,'rgba(255,200,80,0)');
    g.fillStyle=gr;g.beginPath();g.moveTo(x-w/2,128);g.quadraticCurveTo(x-w*0.4,128-h*0.5,x+(r()-0.5)*w*0.6,128-h);g.quadraticCurveTo(x+w*0.4,128-h*0.5,x+w/2,128);g.fill();
  }
  const t=new THREE.CanvasTexture(c);t.wrapS=THREE.RepeatWrapping;t.encoding=THREE.sRGBEncoding;return t;
})();
M.flame=new THREE.MeshBasicMaterial({map:flameTex,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide});
M.embers=new THREE.MeshBasicMaterial({color:0xff5a1a});
const fire={w:0.90,h:0.50,y:0.35};
let fireOn=true,fireLight=null,flameMeshes=[];
const fireG=new THREE.Group();
function buildFire(){
  while(fireG.children.length){const c=fireG.children.pop();c.geometry&&c.geometry.dispose();}
  const w=fire.w/2,y0=fire.y,y1=fire.y+fire.h,f=0.035;
  box(fireG,M.fireFrame,-0.025,0,y0,y1,-w,w,false);                            // cadre
  box(fireG,M.fireBack,-0.026,-0.024,y0+f,y1-f,-w+f,w-f,false);                // fond noir (foyer)
  box(fireG,M.embers,-0.034,-0.026,y0+f,y0+f+0.025,-w+f+0.02,w-f-0.02,false);  // lit de braises
  flameMeshes=[0,1].map(i=>{
    const m=new THREE.Mesh(new THREE.PlaneGeometry(fire.w-2*f-0.04,(fire.h-2*f)*0.62),M.flame.clone());
    m.material.map=flameTex.clone();m.material.map.needsUpdate=true;m.material.map.repeat.set(i?0.8:1,1);
    m.rotation.y=-Math.PI/2;m.position.set(-0.036-i*0.003,y0+f+0.02+(fire.h-2*f)*0.31,0);fireG.add(m);return m;
  });
  const glass=new THREE.Mesh(new THREE.PlaneGeometry(fire.w-2*f,fire.h-2*f),M.fireGlass);
  glass.rotation.y=-Math.PI/2;glass.position.set(-0.042,(y0+y1)/2,0);fireG.add(glass);
  box(fireG,M.fireFrame,-0.045,-0.025,y0,y0+f,-w,w,false);box(fireG,M.fireFrame,-0.045,-0.025,y1-f,y1,-w,w,false);   // cadre avant
  box(fireG,M.fireFrame,-0.045,-0.025,y0+f,y1-f,-w,-w+f,false);box(fireG,M.fireFrame,-0.045,-0.025,y0+f,y1-f,w-f,w,false);
  fireLight=new THREE.PointLight(0xff8a3a,0,3.5,2);fireLight.position.set(-0.35,y0+fire.h*0.4,0);fireG.add(fireLight);
  applyFire();
}
function applyFire(){
  flameMeshes.forEach(m=>m.visible=fireOn);M.embers.color.set(fireOn?0xff5a1a:0x2a2220);
  if(fireLight)fireLight.intensity=fireOn?0.9:0;
  const b=document.getElementById('fireBtn');if(b){b.textContent=fireOn?'Éteindre le feu':'Allumer le feu';b.setAttribute('aria-pressed',String(fireOn));}
}
function animateFire(t){   // flammes qui ondulent et lumière qui vacille
  if(!fireOn||!fireG.visible)return;
  flameMeshes.forEach((m,i)=>{m.material.map.offset.x=(t*(0.05+i*0.03))%1;m.scale.y=0.9+0.12*Math.sin(t*(7+i*3))*Math.sin(t*(2.3+i));});
  if(fireLight)fireLight.intensity=0.8+0.25*Math.sin(t*9)*Math.sin(t*3.7);
}
buildFire();
const fireItem=addItem('fire','Cheminée électrique',fireG,0.045,fire.w,{x:W,z:1.45,r:0},'');
fireItem.noRotate=true;fireItem.snapFn=studioWallSnap(()=>fire.w/2);
function fireInfo(){fireItem.d=fire.w;fireItem.info='cheminée électrique encastrée '+Math.round(fire.w*100)+' × '+Math.round(fire.h*100)+' cm, bas à '+Math.round(fire.y*100)+' cm du sol ; glisse-la le long des murs';}
fireInfo();
{
  const iw=document.getElementById('fireW'),ih=document.getElementById('fireH'),iy=document.getElementById('fireY');
  window.syncFireInputs=()=>{iw.value=Math.round(fire.w*100);ih.value=Math.round(fire.h*100);iy.value=Math.round(fire.y*100);};
  const upd=()=>{
    const w=parseFloat(iw.value),h=parseFloat(ih.value),y=parseFloat(iy.value);
    if(!isNaN(w))fire.w=Math.min(1.8,Math.max(0.5,w/100));if(!isNaN(h))fire.h=Math.min(1.0,Math.max(0.3,h/100));
    if(!isNaN(y))fire.y=Math.min(H-0.1-fire.h,Math.max(0,y/100));
    buildFire();fireInfo();clampItem(fireItem);syncFireInputs();
    if(selected===fireItem){selBox.setFromObject(fireG);showSel(fireItem);}
    save();
  };
  [iw,ih,iy].forEach(i=>i.addEventListener('change',upd));
  document.getElementById('fireBtn').addEventListener('click',()=>{fireOn=!fireOn;applyFire();save();});
  syncFireInputs();
}
// Tableaux : toile abstraite générée à partir d'une couleur dominante (trois compositions différentes), cadre fin noir
M.artFrame=new THREE.MeshStandardMaterial({color:0x1d1d1f,roughness:0.5});
const arts=[{w:0.60,h:0.80,y:1.15},{w:0.70,h:0.50,y:1.45},{w:0.50,h:0.70,y:1.25}];
function artTex(base,style,w,h){
  const cw=256,ch=Math.max(64,Math.min(768,Math.round(256*h/w))),c=document.createElement('canvas');c.width=cw;c.height=ch;
  const g=c.getContext('2d'),r=rng(101+style*17),inv='#'+(0xffffff^parseInt(base.slice(1),16)).toString(16).padStart(6,'0');
  const pal=[base,shade(base,-0.35),shade(base,0.35),inv,shade(inv,0.4),'#f3efe6','#1f1f22'];
  if(style===0){   // grands aplats superposés
    g.fillStyle=shade(base,0.55);g.fillRect(0,0,cw,ch);
    [[0.08,0.06,0.84,0.46,pal[0]],[0.08,0.56,0.84,0.34,pal[1]],[0.2,0.2,0.3,0.18,pal[3]]].forEach(([x,y,ww,hh,col])=>{g.globalAlpha=0.9;g.fillStyle=col;g.fillRect(x*cw,y*ch,ww*cw,hh*ch);});
  }else if(style===1){   // cercles
    g.fillStyle=shade(base,0.6);g.fillRect(0,0,cw,ch);
    for(let i=0;i<9;i++){g.globalAlpha=0.55+r()*0.4;g.fillStyle=pal[i%5];g.beginPath();g.arc(r()*cw,r()*ch,12+r()*Math.min(cw,ch)*0.35,0,6.3);g.fill();}
  }else{   // traits diagonaux
    g.fillStyle=shade(base,-0.55);g.fillRect(0,0,cw,ch);
    for(let i=0;i<26;i++){g.globalAlpha=0.5+r()*0.5;g.strokeStyle=pal[[0,2,3,5,0,2][i%6]];g.lineWidth=3+r()*14;g.beginPath();const x=r()*cw,y=r()*ch,l=40+r()*160,a=-0.9+r()*0.4;g.moveTo(x,y);g.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l);g.stroke();}
  }
  g.globalAlpha=1;
  const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;return t;
}
const artGs=[],artItems=[],artMats=[];
function buildArt(i){
  const g=artGs[i],a=arts[i];
  while(g.children.length){const c=g.children.pop();c.geometry&&c.geometry.dispose();}
  const w=a.w/2,y0=a.y,y1=a.y+a.h,f=0.025;
  box(g,M.artFrame,-0.03,0,y0,y1,-w,w,false);
  const old=artMats[i].map;artMats[i].map=artTex(colors['art'+(i+1)]||'#c4553a',i,a.w,a.h);artMats[i].needsUpdate=true;if(old)old.dispose();
  const cv=new THREE.Mesh(new THREE.PlaneGeometry(a.w-2*f,a.h-2*f),artMats[i]);cv.rotation.y=-Math.PI/2;cv.position.set(-0.031,(y0+y1)/2,0);g.add(cv);
  artInfo(i);
}
const ART_DEF=[{x:0.85,z:0,r:Math.PI/2},{x:W,z:1.45,r:0},{x:W,z:3.35,r:0}];
arts.forEach((a,i)=>{
  artGs[i]=new THREE.Group();artMats[i]=new THREE.MeshStandardMaterial({roughness:0.8});
  const it=addItem('art'+(i+1),'Tableau '+(i+1),artGs[i],0.03,a.w,ART_DEF[i],'');
  it.noRotate=true;it.snapFn=studioWallSnap(()=>arts[i].w/2);artItems.push(it);
});
function artInfo(i){const a=arts[i],it=artItems[i];it.d=a.w;it.info='tableau '+Math.round(a.w*100)+' × '+Math.round(a.h*100)+' cm, bas à '+Math.round(a.y*100)+' cm du sol ; glisse-le le long des murs';}
{
  const iw=document.getElementById('artW'),ih=document.getElementById('artH'),iy=document.getElementById('artY');
  const cur=()=>artItems.indexOf(selected);
  window.syncArtInputs=()=>{const i=cur();if(i<0)return;const a=arts[i];iw.value=Math.round(a.w*100);ih.value=Math.round(a.h*100);iy.value=Math.round(a.y*100);};
  const upd=()=>{
    const i=cur();if(i<0)return;const a=arts[i];
    const w=parseFloat(iw.value),h=parseFloat(ih.value),y=parseFloat(iy.value);
    if(!isNaN(w))a.w=Math.min(2,Math.max(0.2,w/100));if(!isNaN(h))a.h=Math.min(2,Math.max(0.2,h/100));
    if(!isNaN(y))a.y=Math.min(H-0.05-a.h,Math.max(0.3,y/100));
    buildArt(i);artInfo(i);clampItem(artItems[i]);syncArtInputs();
    selBox.setFromObject(artGs[i]);showSel(artItems[i]);save();
  };
  [iw,ih,iy].forEach(el=>el.addEventListener('change',upd));
}
/* Table basse relevable à mécanisme « cigogne » : le plateau monte sur deux paires de bras articulés (un côté
   de chaque bout) et avance vers le canapé ; table basse → table de repas. Clic sur le plateau ou bouton. */
M.ctTop=new THREE.MeshStandardMaterial({color:0xcfae80,roughness:0.5});
M.ctLegs=new THREE.MeshStandardMaterial({color:0x2b2d30,roughness:0.4,metalness:0.5});
const ct={w:1.10,d:0.60,h:0.45,hh:0.72};
const CT_A=0.60,CT_B=0.12;   // longueur des bras, hauteur de l'axe au-dessus du sol
const coffeeG=new THREE.Group(),ctTopG=new THREE.Group();let ctArms=[];
const ctAng=h=>Math.asin(Math.min(0.99,Math.max(0.05,(h-CT_B-0.05)/CT_A)));   // angle des bras pour une hauteur de plateau
function buildCoffee(){
  coffeeG.traverse(o=>{if(o.geometry)o.geometry.dispose();});
  while(coffeeG.children.length)coffeeG.remove(coffeeG.children[0]);
  while(ctTopG.children.length)ctTopG.remove(ctTopG.children[0]);
  const w=ct.w/2,d=ct.d/2,xe=w-0.12,pz=-Math.min(0.25,d-0.05);
  box(ctTopG,M.ctTop,-w,w,0.02,0.05,-d,d);                                     // plateau
  [-xe,xe].forEach(x=>box(ctTopG,M.ctLegs,x-0.03,x+0.03,0,0.02,-0.16,0.16));   // platines sous le plateau
  coffeeG.add(ctTopG);ctArms=[];
  [-xe,xe].forEach(x=>{
    box(coffeeG,M.ctLegs,x-0.035,x+0.035,0,0.035,-d+0.04,d-0.04);                // pied au sol
    box(coffeeG,M.ctLegs,x-0.03,x+0.03,0.035,CT_B+0.015,pz-0.04,pz+0.04);        // support de l'axe
    [-0.022,0.022].forEach(dx=>{
      const g=new THREE.Group();g.position.set(x+dx,CT_B,pz);coffeeG.add(g);
      box(g,M.ctLegs,-0.009,0.009,-0.014,0.014,-0.01,CT_A);ctArms.push(g);        // bras
    });
  });
  coffeeG.userData.pz=pz;
  const o=openables.find(q=>q.id==='coffeeLift');poseCoffee(o?ease(o.t):0);
}
function poseCoffee(e){
  const tl=ctAng(ct.h),th=ctAng(ct.hh),t=tl+(th-tl)*e;
  ctArms.forEach(g=>g.rotation.x=-t);
  ctTopG.position.set(0,CT_B+CT_A*Math.sin(t),CT_A*(Math.cos(t)-Math.cos(tl)));
  const b=document.getElementById('ctLiftBtn');if(b)b.textContent=e>0.5?'Abaisser le plateau':'Relever le plateau';
}
buildCoffee();
const ctLift=openable('coffeeLift',poseCoffee,()=>[ctTopG],0.6);markOpenable(ctLift,ctTopG);
const coffeeItem=addItem('coffee','Table basse relevable (cigogne)',coffeeG,ct.w,ct.d,{x:2.73,z:1.62,r:0},'');
function coffeeInfo(){coffeeItem.w=ct.w;coffeeItem.d=ct.d;coffeeItem.info='table basse relevable '+Math.round(ct.w*100)+' × '+Math.round(ct.d*100)+' cm, '+Math.round(ct.h*100)+' cm de haut, relevée à '+Math.round(ct.hh*100)+' cm (clique sur le plateau pour la relever ou l’abaisser)';}
coffeeInfo();
{
  const iw=document.getElementById('ctW'),id_=document.getElementById('ctD'),ih=document.getElementById('ctH'),ihh=document.getElementById('ctHH');
  window.syncCoffeeInputs=()=>{iw.value=Math.round(ct.w*100);id_.value=Math.round(ct.d*100);ih.value=Math.round(ct.h*100);ihh.value=Math.round(ct.hh*100);};
  const upd=()=>{
    const w=parseFloat(iw.value),d=parseFloat(id_.value),h=parseFloat(ih.value),hh=parseFloat(ihh.value);
    if(!isNaN(w))ct.w=Math.min(1.6,Math.max(0.6,w/100));if(!isNaN(d))ct.d=Math.min(0.9,Math.max(0.4,d/100));
    if(!isNaN(h))ct.h=Math.min(0.55,Math.max(0.35,h/100));if(!isNaN(hh))ct.hh=Math.min(0.76,Math.max(0.6,hh/100));
    buildCoffee();coffeeInfo();clampItem(coffeeItem);syncCoffeeInputs();
    if(selected===coffeeItem){selBox.setFromObject(coffeeG);showSel(coffeeItem);}
    save();
  };
  [iw,id_,ih,ihh].forEach(i=>i.addEventListener('change',upd));
  document.getElementById('ctLiftBtn').addEventListener('click',()=>toggleOpenable(ctLift));
  syncCoffeeInputs();
}
const wcItem=addItem('wc','WC suspendu',wcG,0.36,0.49,{x:(SBX0+SBX1-SHW)/2-0.02,z:SBZ1-0.245,r:0},'36 × 49 cm depuis le mur, blanc, avec plaque de commande');
wcItem.bounds=BATH_FREE;
/* WC en angle : bâti d'angle triangulaire (côtés de 45 cm le long des murs), WC à 45°, dos contre le bâti.
   Il se cale dans l'angle le plus proche parmi les deux vrais angles de la salle de bain (mur du lave-main avec
   le mur de la porte ou avec le mur du fond) ; de l'autre côté, ce sont la porte et la paroi de la douche. */
const WC_LEG=0.45,WC_TRI=WC_LEG/Math.SQRT2;   // distance de l'angle à la face avant du bâti ≈ 39 cm
let wcCorner=false;
const wcFrameG=new THREE.Group();wcFrameG.visible=false;wcG.add(wcFrameG);
{
  const sh=new THREE.Shape();sh.moveTo(-WC_TRI,0);sh.lineTo(0,-WC_TRI);sh.lineTo(WC_TRI,0);sh.closePath();
  const geo=new THREE.ExtrudeGeometry(sh,{depth:1.20,bevelEnabled:false});
  const m=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({color:0xf3f2ee,roughness:0.6}));
  m.rotation.x=-Math.PI/2;m.position.z=0.245;   // la forme (x, y) devient (x, −z) : la pointe (y < 0) part derrière le WC
  m.castShadow=m.receiveShadow=true;wcFrameG.add(m);
}
function snapWcCorner(it){
  const p=it.obj.position,B=BATH_FREE;
  const cx=B.x0,cz=p.z-B.z0<B.z1-p.z?B.z0:B.z1;
  const dx=Math.sign(cx-(B.x0+B.x1)/2),dz=Math.sign(cz-(B.z0+B.z1)/2),k=(WC_TRI+0.245)/Math.SQRT2;
  p.set(cx-dx*k,0,cz-dz*k);it.obj.rotation.y=Math.atan2(dx,dz);
}
function setWcCorner(on){
  wcCorner=on;wcFrameG.visible=on;wcItem.snapFn=on?snapWcCorner:null;wcItem.noRotate=on;
  if(!on&&Math.abs(Math.round(wcItem.obj.rotation.y/(Math.PI/2))*(Math.PI/2)-wcItem.obj.rotation.y)>0.01)
    wcItem.obj.rotation.y=Math.round(wcItem.obj.rotation.y/(Math.PI/2))*(Math.PI/2);   // retour contre un mur : angle droit le plus proche
  wcItem.info=on?'36 × 49 cm, posé en angle à 45° sur un bâti d\u2019angle (côtés de 45 cm), blanc':'36 × 49 cm depuis le mur, blanc, avec plaque de commande';
  clampItem(wcItem);
  document.querySelectorAll('[data-wcmode]').forEach(b=>b.setAttribute('aria-pressed',String((b.dataset.wcmode==='corner')===on)));
  if(selected===wcItem){selBox.setFromObject(wcG);showSel(wcItem);}
}
document.querySelectorAll('[data-wcmode]').forEach(b=>b.addEventListener('click',()=>{setWcCorner(b.dataset.wcmode==='corner');save();}));
const basinItem=addItem('basin','Lave-main',basinG,0.30,0.30,{x:SBX0+0.15,z:SBZ0+0.15,r:0},'30 × 30 cm, lavabo blanc, meuble à porte accordéon rouge (clique dessus pour l\u2019ouvrir), plateau à mi-hauteur');
basinItem.bounds=BATH_FREE;

/* ---------- Couleurs : sol et grande armoire ---------- */
const FLOOR_PRESETS={
  granito:[['Beige','#e9dcc0',GRANITO_BEIGE],['Gris clair','#e6e4df'],['Rosé','#ead3c3'],['Blanc','#f2f0ea'],['Anthracite','#8f8d89']],
  parquet:[['Chêne blanchi','#e2d3bb'],['Chêne clair','#d6b687'],['Chêne naturel','#c1935c'],['Merisier','#a8603c'],['Noyer','#6f4a30'],['Gris','#a8a198']]
};
const WARD_PRESETS=[['Noyer foncé','#7b4b2a'],['Châtaignier','#9a6a40'],['Chêne clair','#c9a36d'],['Merisier','#98492b'],['Blanc patiné','#e7e0d0'],['Vert sauge patiné','#a7b39a'],['Bleu gris patiné','#8d9ea8']];
const floorState={type:'granito',color:'#e9dcc0'};
let wardColor='#7b4b2a';
function applyFloor(){
  const pre=FLOOR_PRESETS[floorState.type].find(p=>p[1]===floorState.color);
  const old=M.floor.map;
  M.floor.map=floorState.type==='parquet'?parquet(floorState.color):granito(floorState.color,pre&&pre[2]);
  M.floor.roughness=floorState.type==='parquet'?0.55:0.38;
  M.floor.needsUpdate=true;if(old)old.dispose();
  document.getElementById('floorGranito').setAttribute('aria-pressed',String(floorState.type==='granito'));
  document.getElementById('floorParquet').setAttribute('aria-pressed',String(floorState.type==='parquet'));
  document.getElementById('dims').textContent='3,73 × 4,04 m, plafond 2,94 m, sol '+(floorState.type==='parquet'?'parquet':'granito')+(pre?' '+pre[0].toLowerCase():'');
  renderSwatches('floorSwatches',FLOOR_PRESETS[floorState.type],floorState.color,c=>{floorState.color=c;applyFloor();save();});
}
function applyWardColor(){
  const old=M.rustic.map;M.rustic.map=woodTex(wardColor);M.rustic.needsUpdate=true;if(old)old.dispose();
  M.rusticIn.color.set(shade(wardColor,0.3));
  renderSwatches('wardSwatches',WARD_PRESETS,wardColor,c=>{wardColor=c;applyWardColor();save();});
}
const WORKTOP_HEX='#262626';   // teinte « comme le plan de travail » : reprend sa texture noire grainée
const COLOR_PRESETS={
  bedFrame:[['Gris clair','#c9ccd0'],['Blanc','#f1f0ec'],['Anthracite','#4a4f55'],['Noir','#26282b'],['Chêne','#c9a36d'],['Noyer','#6f4a30']],
  bedPanel:[['Jaune','#e6c65a'],['Blanc','#f1f0ec'],['Vert sauge','#a7b39a'],['Bleu','#7fa3bf'],['Terracotta','#c9775a'],['Gris','#9aa0a6'],['Chêne','#c9a36d']],
  bedLinen:[['Gris perle','#d9dde3'],['Blanc','#f7f6f2'],['Lin','#d8cbb3'],['Bleu','#9fb6c9'],['Vert','#a9b89c'],['Rose poudré','#e2c1bd'],['Anthracite','#5b6066']],
  sofaFabric:[['Vert de gris','#8f9c98'],['Gris clair','#b9bcbd'],['Anthracite','#4f5458'],['Beige lin','#cdbfa6'],['Bleu canard','#2f6a73'],['Terracotta','#b8674a'],['Moutarde','#c9a13f'],['Vert olive','#7d8356']],
  tableWood:[['Chêne clair','#cfae80'],['Chêne naturel','#b8894f'],['Noyer','#6f4a30'],['Blanc','#f1efe9'],['Gris','#9aa0a6'],['Noir','#2b2b2b'],['Vert sauge','#a7b39a']],
  chairWood:[['Chêne clair','#cfae80'],['Chêne naturel','#b8894f'],['Noyer','#6f4a30'],['Blanc','#f1efe9'],['Gris','#9aa0a6'],['Noir','#2b2b2b'],['Terracotta','#c27a55'],['Bleu','#6e8fa8']],
  chairFrame:[['Anthracite','#3a3f43'],['Noir','#1f1f1f'],['Blanc','#f1efe9'],['Laiton','#b89455'],['Chromé','#c8ccd0'],['Bois','#b8894f']],
  bathFloor:[['Gris très clair','#e6e5e0'],['Blanc','#f2f1ee'],['Beige','#d9ccb4'],['Gris clair','#c7c4bd'],['Gris moyen','#9c9994'],['Anthracite','#3f3f3f'],['Terre cuite','#8a4a33'],['Bleu gris','#7a8b95']],
  kitchenFloor:[['Terre cuite','#8a4a33'],['Terre cuite claire','#a8674a'],['Gris clair','#c7c4bd'],['Blanc cassé','#e4e0d6'],['Anthracite','#3f3f3f'],['Bleu gris','#7a8b95']],
  wall:[['Blanc cassé','#f6f5f1'],['Blanc pur','#ffffff'],['Crème','#efe4cc'],['Sable','#e3d3b3'],['Ocre','#d9a55b'],['Terracotta','#c27a55'],['Vert sauge','#b4bfa4'],['Bleu','#9fb6c9'],['Gris perle','#d4d4d0'],['Anthracite','#5b6066']],
  reveal:[['Blanc cassé','#f6f5f1'],['Crème','#efe4cc'],['Ocre','#d9a55b'],['Terracotta','#c27a55'],['Vert olive','#8f9a6a'],['Bleu','#6e8fa8'],['Gris pierre','#b7b1a6']],
  bathDoor:[['Blanc','#f1f0ec'],['Chêne naturel','#b8894f'],['Gris clair','#c9ccd0'],['Anthracite','#4a4f55'],['Noir','#26282b'],['Chêne clair','#cfae80'],['Noyer','#6f4a30'],['Vert sauge','#a7b39a'],['Bleu','#7fa3bf'],['Terracotta','#c27a55']],
  showerFrame:[['Chromé','#c8ccd0'],['Noir mat','#1f1f1f'],['Blanc','#f1f0ec'],['Laiton','#b89455'],['Doré','#d4af37'],['Anthracite','#4a4f55']],
  bathTaps:[['Chromé','#dfe2e5'],['Noir mat','#1f1f1f'],['Laiton brossé','#b89455'],['Doré','#d4af37'],['Cuivre','#b87333'],['Inox brossé','#a9adb1'],['Blanc','#f1f0ec'],['Gris canon de fusil','#55585c']],
  mirrorFrame:[['Noir','#2b2b2b'],['Blanc','#f1efe9'],['Chromé','#dfe2e5'],['Doré','#c9a44c'],['Chêne clair','#cfae80'],['Noyer','#6f4a30']],
  cshelfBoard:[['Noyer','#6f4a30'],['Chêne clair','#cfae80'],['Chêne naturel','#b8894f'],['Blanc','#f1efe9'],['Gris béton','#9a9a95'],['Anthracite','#4a4f55'],['Noir','#1f2124'],['Vert sauge','#a7b39a']],
  cshelf:[['Blanc','#f1efe9'],['Chêne clair','#cfae80'],['Chêne naturel','#b8894f'],['Noyer','#6f4a30'],['Gris béton','#9a9a95'],['Anthracite','#4a4f55'],['Noir','#1f2124'],['Vert sauge','#a7b39a']],
  bedBox:[['Blanc plafond','#fbfbf9'],['Blanc cassé','#f1efe9'],['Gris perle','#d9dad8'],['Beige','#dccfb8'],['Chêne clair','#cfae80'],['Noyer','#6f4a30'],['Gris anthracite','#4a4f55'],['Vert sauge','#a7b39a'],['Bleu gris','#7a8b95'],['Jaune du lit','#e6c65a']],
  ctTop:[['Chêne clair','#cfae80'],['Chêne naturel','#b8894f'],['Noyer','#6f4a30'],['Blanc','#f1efe9'],['Gris béton','#9a9a95'],['Anthracite','#4a4f55'],['Noir','#1f2124'],['Marbre blanc','#e9e6e0']],
  ctLegs:[['Noir mat','#2b2d30'],['Anthracite','#4a4f55'],['Gris acier','#8d9399'],['Blanc','#f1efe9'],['Laiton','#b89a5a'],['Chêne clair','#cfae80']],
  fireFrame:[['Noir','#1f2124'],['Anthracite','#4a4f55'],['Gris acier','#8d9399'],['Blanc','#f1efe9'],['Chêne clair','#cfae80'],['Noyer','#6f4a30']],
  art1:[['Terre cuite','#c4553a'],['Bleu canard','#2f6f8f'],['Ocre','#d9a93a'],['Vert sauge','#7f9a72'],['Rose poudré','#d8a3a0'],['Bleu nuit','#27335a'],['Gris','#8c8c8c'],['Bordeaux','#7a2331']],
  shelf:[['Comme le plan de travail (noir mat grainé)',WORKTOP_HEX],['Chêne clair','#cfae80'],['Chêne naturel','#b8894f'],['Noyer','#6f4a30'],['Blanc','#f1efe9'],['Gris béton','#9a9a95'],['Anthracite','#4a4f55'],['Noir','#1f2124'],['Vert sauge','#a7b39a']],
  basin:[['Rouge','#b3262e'],['Blanc','#f1efe9'],['Gris clair','#c9ccd0'],['Anthracite','#4a4f55'],['Noir','#1f2124'],['Chêne clair','#cfae80'],['Bleu','#5d7fa3'],['Vert sauge','#a7b39a']],
  kwin2:[['Blanc','#f4f3ef'],['Gris clair','#c9ccd0'],['Anthracite','#4a4f55'],['Noir','#1f2124'],['Chêne clair','#cfae80'],['Noyer','#6f4a30']],
  washerRing:[['Chromé','#dfe2e5'],['Blanc','#f2f2f0'],['Gris','#9a9ea3'],['Anthracite','#4a4f55'],['Noir','#1f2124'],['Doré','#c9a44c'],['Cuivre','#b87333'],['Rouge','#b3262e']],
  washerPort:[['Fumé foncé','#1d2327'],['Fumé gris','#4a545b'],['Bleuté','#3d5a6e'],['Transparent clair','#b9c9cf'],['Noir','#0d0f10'],['Ambré','#6b4a2a']],
  washer:[['Blanc','#f2f2f0'],['Gris clair','#c9ccd0'],['Inox','#b5b9bc'],['Anthracite','#4a4f55'],['Noir','#1f2124'],['Rouge','#b3262e'],['Bleu','#5d7fa3'],['Vert sauge','#a7b39a']],
  armWood:[['Chêne','#cfae80'],['Châtaignier','#9a6a40'],['Noyer','#6f4a30'],['Merisier','#98492b'],['Blanc','#f1efe9'],['Vert d\'eau','#b9cbbf'],['Bleu gris','#8d9ea8']]
};
const colors={ctTop:'#cfae80',ctLegs:'#2b2d30',bedBoxFront:'#fbfbf9',bedBoxLeft:'#fbfbf9',bedBoxRight:'#fbfbf9',fireFrame:'#1f2124',art1:'#c4553a',art2:'#2f6f8f',art3:'#d9a93a',bedFrame:'#c9ccd0',bedPanel:'#e6c65a',bedLinen:'#d9dde3',armWood:'#cfae80',sofaFabric:'#8f9c98',tableWood:'#cfae80',chairWood:'#cfae80',chairFrame:'#3a3f43',reveal:'#f6f5f1',wallBack:'#f6f5f1',wallLeft:'#f6f5f1',wallRight:'#f6f5f1',wallFront:'#f6f5f1',kitchenFloor:'#8a4a33',bathFloor:'#e6e5e0',bathDoor:'#f1f0ec',showerFrame:'#c8ccd0',washer:'#f2f2f0',washerRing:'#dfe2e5',washerPort:'#1d2327',shelf:'#cfae80',cshelf:'#f1efe9',cshelfBoard:'#6f4a30',mirrorFrame:'#2b2b2b',basin:'#b3262e',kwin2:'#f4f3ef',wallKFar:'#f6f5f1',wallKRight:'#f6f5f1',wallKDoor:'#f6f5f1',wallKStudio:'#f6f5f1',wallBShower:'#f6f5f1',wallBBack:'#f6f5f1',wallBBasin:'#f6f5f1',wallBDoor:'#f6f5f1',bathTaps:'#dfe2e5'};
const COLOR_TARGETS={
  bedFrame:[()=>M.bedGrey,'bedFrameSw'],bedPanel:[()=>M.yellow,'bedPanelSw'],
  bedLinen:[()=>M.duvet,'bedLinenSw'],armWood:[()=>M.armWood,'armWoodSw'],
  sofaFabric:[()=>M.sofa,'sofaFabricSw'],tableWood:[()=>M.tableWood,'tableWoodSw'],chairWood:[()=>M.chairWood,'chairWoodSw'],
  chairFrame:[()=>M.chairFrame,'chairFrameSw'],reveal:[()=>M.reveal,'revealSw'],
  // murs, dans l'ordre de création : gauche, fond, droite, entrée
  wallLeft:[()=>walls[0].mat,'wallLeftSw'],wallBack:[()=>walls[1].mat,'wallBackSw'],
  wallRight:[()=>walls[2].mat,'wallRightSw'],wallFront:[()=>walls[3].mat,'wallFrontSw'],
  kitchenFloor:[()=>M.kitchenFloor,'kitchenFloorSw'],fireFrame:[()=>M.fireFrame,'fireFrameSw'],ctTop:[()=>M.ctTop,'ctTopSw'],ctLegs:[()=>M.ctLegs,'ctLegsSw'],bedBoxFront:[()=>M.bedBoxFront,'bedBoxFrontSw'],bedBoxLeft:[()=>M.bedBoxLeft,'bedBoxLeftSw'],bedBoxRight:[()=>M.bedBoxRight,'bedBoxRightSw'],art1:[()=>artMats[0],'art1Sw'],art2:[()=>artMats[1],'art2Sw'],art3:[()=>artMats[2],'art3Sw'],bathFloor:[()=>M.bathFloor,'bathFloorSw'],
  bathDoor:[()=>M.bathDoor,'bathDoorSw'],showerFrame:[()=>M.showerFrame,'showerFrameSw'],washer:[()=>M.washer,'washerSw'],washerRing:[()=>M.washerRing,'washerRingSw'],washerPort:[()=>M.washerPort,'washerPortSw'],shelf:[()=>M.shelf,'shelfSw'],cshelf:[()=>M.cshelf,'cshelfSw'],cshelfBoard:[()=>M.cshelfBoard,'cshelfBoardSw'],mirrorFrame:[()=>M.mirrorFrame,'mirrorFrameSw'],basin:[()=>M.basinRed,'basinSw'],kwin2:[()=>M.kWin2,'kwin2Sw'],bathTaps:[()=>M.chrome,'bathTapsSw'],
  wallKFar:[()=>wallMat(kitchenFarG),'wallKFarSw'],wallKRight:[()=>wallMat(kitchenRightG),'wallKRightSw'],
  wallKDoor:[()=>wallMat(bathWallG.z0),'wallKDoorSw'],wallKStudio:[()=>kitchenStudioPaint,'wallKStudioSw'],
  wallBShower:[()=>wallMat(bathWallG.x1),'wallBShowerSw'],wallBBack:[()=>wallMat(bathWallG.z1),'wallBBackSw'],
  wallBBasin:[()=>wallMat(bathWallG.x0),'wallBBasinSw'],wallBDoor:[()=>bathSidePaint,'wallBDoorSw']
};
function applyPillows(){
  bedding.scale.x=pillowSide;
  document.getElementById('pillowBtn').textContent=pillowSide>0?'Oreillers à gauche':'Oreillers à droite';
}
document.getElementById('pillowBtn').addEventListener('click',()=>{pillowSide=-pillowSide;applyPillows();save();});
function applyColor(k){
  const[mat,sw]=COLOR_TARGETS[k];
  if(k==='bathFloor'){
    const old=M.bathFloor.map;M.bathFloor.map=bathFloorTex(colors[k]);M.bathFloor.needsUpdate=true;if(old)old.dispose();
  }else if(/^art\d$/.test(k)){
    buildArt(+k[3]-1);   // nouvelle toile générée dans la couleur choisie
  }else if(k==='kitchenFloor'){
    const old=M.kitchenFloor.map;M.kitchenFloor.map=tomette(colors[k]);M.kitchenFloor.needsUpdate=true;if(old)old.dispose();
  }else{
    const mm=mat();(Array.isArray(mm)?mm:[mm]).forEach(m=>m.color.set(colors[k]));
    if(k==='armWood')M.oakIn.color.set(shade(colors[k],0.25));
    if(k==='sofaFabric')M.sofaDark.color.set(shade(colors[k],-0.15));
    if(k.startsWith('bedBox'))M[k].emissive.set(colors[k]).multiplyScalar(0.12);   // reste lumineux sans délaver la teinte
    if(k==='bathDoor'&&bathDoorStyle!=='paint')applyBathDoorStyle();
    if(k==='shelf'){
      const top=colors[k].toLowerCase()===WORKTOP_HEX;
      M.shelf.map=top?M.kTop.map:null;M.shelf.roughness=top?M.kTop.roughness:0.45;if(top)M.shelf.color.set('#ffffff');M.shelf.needsUpdate=true;
    }
  }
  renderSwatches(sw,COLOR_PRESETS[k]||COLOR_PRESETS[k.startsWith('wall')?'wall':/^art\d$/.test(k)?'art1':k.startsWith('bedBox')?'bedBox':k],colors[k],c=>{colors[k]=c;applyColor(k);save();});
  const room=Object.keys(WALL_ROOMS).find(r=>WALL_ROOMS[r].keys.includes(k));
  if(room)renderWallAll(room);
}
// couleurs des murs : une pièce à la fois (onglets), avec une ligne « tous les murs de la pièce »
const WALL_ROOMS={
  studio:{sw:'wallAllStudioSw',keys:['wallBack','wallLeft','wallRight','wallFront']},
  kitchen:{sw:'wallAllKitchenSw',keys:['wallKFar','wallKRight','wallKDoor','wallKStudio']},
  bath:{sw:'wallAllBathSw',keys:['wallBShower','wallBBack','wallBBasin','wallBDoor']},
};
function renderWallAll(room){
  const R=WALL_ROOMS[room],c0=colors[R.keys[0]],same=R.keys.every(k=>colors[k].toLowerCase()===c0.toLowerCase());
  renderSwatches(R.sw,COLOR_PRESETS.wall,same?c0:null,c=>{R.keys.forEach(k=>{colors[k]=c;applyColor(k);});save();});
}
// Finitions et Éclairage : seule la pièce choisie est affichée (sol, murs, luminaires). Elle change avec le sélecteur Salle / Cuisine / Salle de bain
// du panneau, ou avec les boutons de cadrage de la vue (Tout ne change rien).
function setFinishRoom(r){
  document.querySelectorAll('#wallRoomSeg [data-wroom]').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.wroom===r)));
  document.querySelectorAll('.wroom').forEach(d=>d.hidden=d.dataset.wroom!==r);
  document.querySelectorAll('.froom').forEach(d=>d.hidden=d.dataset.froom!==r);
  document.querySelectorAll('[data-lroom]').forEach(d=>d.hidden=d.dataset.lroom!==r);
  document.querySelectorAll('#lightRoomSeg [data-lr]').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.lr===r)));
}
document.querySelectorAll('#lightRoomSeg [data-lr]').forEach(b=>b.addEventListener('click',()=>setFinishRoom(b.dataset.lr)));
setFinishRoom('studio');
document.querySelectorAll('#wallRoomSeg [data-wroom]').forEach(b=>b.addEventListener('click',()=>setFinishRoom(b.dataset.wroom)));
function renderSwatches(id,presets,current,onPick){
  const el=document.getElementById(id);el.innerHTML='';
  let matched=false;
  presets.forEach(([name,hex])=>{
    const b=document.createElement('button');b.className='sw';b.style.setProperty('--c',hex);
    b.title=name;b.setAttribute('aria-label',name);
    const on=!!current&&hex.toLowerCase()===current.toLowerCase();matched=matched||on;
    b.setAttribute('aria-pressed',String(on));
    b.addEventListener('click',()=>onPick(hex));el.appendChild(b);
  });
  const inp=document.createElement('input');inp.type='color';inp.value=current||'#f6f5f1';   // current null : couleurs différentes (ligne « tous les murs »)
  inp.title='Autre couleur';inp.setAttribute('aria-label','Autre couleur');
  if(!matched&&current)inp.style.outline='2px solid var(--accent)';
  inp.addEventListener('change',()=>onPick(inp.value));el.appendChild(inp);
}
document.querySelectorAll('[data-bdstyle]').forEach(b=>b.addEventListener('click',()=>{
  const wasPaint=bathDoorStyle==='paint';bathDoorStyle=b.dataset.bdstyle;
  // passage au bois depuis une peinture non boisée : teinte chêne clair par défaut
  if(wasPaint&&bathDoorStyle!=='paint'&&!['#cfae80','#6f4a30','#b8894f','#c9a36d'].includes(colors.bathDoor.toLowerCase())){colors.bathDoor='#cfae80';applyColor('bathDoor');}
  applyBathDoorStyle();if(selected===bathDoorItem)showSel(bathDoorItem);save();
}));
document.getElementById('floorGranito').addEventListener('click',()=>{if(floorState.type!=='granito'){floorState.type='granito';floorState.color=FLOOR_PRESETS.granito[0][1];applyFloor();save();}});
document.getElementById('floorParquet').addEventListener('click',()=>{if(floorState.type!=='parquet'){floorState.type='parquet';floorState.color=FLOOR_PRESETS.parquet[2][1];applyFloor();save();}});

