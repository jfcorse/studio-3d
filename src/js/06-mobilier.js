/* ---------- Mobilier générique des plans personnalisés ----------
   house.furn : meubles {id,k (modèle),n (nom choisi),x,z (centre au sol),r (rotation, rad),w,d,h (m),c,c2 (couleurs)}.
   Repère local d'un meuble : l'origine est au centre, au sol ; le dos est côté -z, la face avant côté +z.
   Chaque meuble est un « élément » (it.gen) : il se sélectionne, se glisse, pivote, se verrouille et se masque comme les autres. */
const FURN_GROUPS=['Salon','Chambre','Repas et bureau','Rangement','Cuisine','Salle de bain','Escaliers','Luminaires','Décoration','Divers'];
const fk=(g,n,w,d,h,lim,c,c2,l1,l2,o)=>Object.assign({g,n,w,d,h,lim,c,c2,l1,l2,wall:true},o||{});
const STAIR_OPTS=sh=>[
  {k:'sh',label:'Forme',t:'sel',ch:['Droit','Quart tournant','Demi-tournant','Hélicoïdal'],def:sh},
  {k:'dr',label:'Sens du virage',t:'sel',ch:['À gauche','À droite'],def:0,when:{sh:[1,2,3]}},
  {k:'sw',label:'Largeur des volées',t:'num',min:60,max:140,step:5,def:90,u:'cm',when:{sh:[1,2]}},
  {k:'cr',label:'Contremarches',t:'bool',def:true},
  {k:'rl',label:'Rampe',t:'bool',def:true}];
const FURN_KINDS={
  sofa:fk('Salon','Canapé',1.8,0.9,0.8,[0.8,3.5,0.6,1.3,0.5,1.1],'#6b7b8c','#3b3b3b','Tissu','Pieds'),
  armchair:fk('Salon','Fauteuil',0.85,0.85,0.8,[0.5,1.4,0.5,1.2,0.5,1.1],'#8b6f5a','#3b3b3b','Tissu','Pieds'),
  coffee:fk('Salon','Table basse',1,0.55,0.4,[0.4,2,0.3,1.2,0.2,0.6],'#a97c50','#3b3b3b','Plateau','Pieds',{wall:false}),
  tvunit:fk('Salon','Meuble TV',1.5,0.4,0.5,[0.6,3,0.25,0.7,0.3,0.9],'#8a6a4a','#2b2b2b','Corps','Poignées et pieds'),
  shelf:fk('Salon','Bibliothèque',0.9,0.3,1.8,[0.3,2.5,0.2,0.6,0.6,2.6],'#b08a5a','#7a5a3a','Structure','Fond'),
  rug:fk('Salon','Tapis',2,1.4,0.02,[0.5,5,0.5,5,0.01,0.05],'#b9b2a3','#8d8576','Centre','Bordure',{wall:false}),
  bed2:fk('Chambre','Lit double',1.6,2,1,[1.2,2.2,1.8,2.2,0.5,1.4],'#e8e4dc','#8a6a4a','Linge','Structure et tête de lit'),
  bed1:fk('Chambre','Lit simple',0.9,2,0.9,[0.7,1.3,1.8,2.2,0.4,1.4],'#dfe6ea','#8a6a4a','Linge','Structure et tête de lit'),
  bedside:fk('Chambre','Table de chevet',0.4,0.4,0.5,[0.25,0.8,0.25,0.6,0.3,0.8],'#a97c50','#2b2b2b','Corps','Poignée'),
  wardrobe:fk('Chambre','Armoire',1.2,0.6,2.1,[0.5,3.5,0.4,0.9,1.2,2.7],'#d8d2c6','#6b6b6b','Façades','Poignées'),
  dresser:fk('Chambre','Commode',1,0.5,0.85,[0.5,2,0.3,0.7,0.5,1.2],'#b08a5a','#2b2b2b','Corps','Poignées'),
  table:fk('Repas et bureau','Table rectangulaire',1.6,0.9,0.75,[0.5,3.5,0.5,1.5,0.4,1.1],'#a97c50','#3b3b3b','Plateau','Pieds',{wall:false}),
  rtable:fk('Repas et bureau','Table ronde',1,1,0.75,[0.5,2,0.5,2,0.4,1.1],'#a97c50','#3b3b3b','Plateau','Pied',{wall:false}),
  chair:fk('Repas et bureau','Chaise',0.45,0.48,0.9,[0.3,0.7,0.3,0.7,0.5,1.2],'#a97c50','#3b3b3b','Assise et dossier','Pieds',{wall:false}),
  desk:fk('Repas et bureau','Bureau',1.4,0.7,0.75,[0.6,2.5,0.4,1,0.6,1],'#c9b08a','#3b3b3b','Plateau','Structure'),
  kitchen:fk('Cuisine','Cuisine modulaire',3,0.6,0.9,[1.2,6,0.5,0.8,0.8,1],'#d8d2c6','#2f2f2f','Façades','Plan de travail et poignées',{opts:[
    {k:'wt',label:'Épaisseur du plan de travail',t:'num',min:2,max:6,step:1,def:4,u:'cm'},
    {k:'sk',label:'Position de l\u2019évier (0 = à gauche)',t:'num',min:0,max:100,step:5,def:25,u:'%'},
    {k:'hb',label:'Position de la plaque et du four',t:'num',min:0,max:100,step:5,def:75,u:'%'},
    {k:'cr',label:'Crédence',t:'bool',def:true},
    {k:'up',label:'Meubles hauts',t:'bool',def:true},
    {k:'uh',label:'Hauteur des meubles hauts',t:'num',min:30,max:100,step:5,def:70,u:'cm',dep:'up'},
    {k:'uy',label:'Pose des meubles hauts (bas du meuble)',t:'num',min:120,max:190,step:5,def:140,u:'cm',dep:'up'},
    {k:'ud',label:'Profondeur des meubles hauts',t:'num',min:25,max:45,step:5,def:35,u:'cm',dep:'up'},
    {k:'hd',label:'Hotte au-dessus de la plaque',t:'bool',def:true,dep:'up'}]}),
  stairs:fk('Escaliers','Escalier droit',0.9,3.6,2.7,[0.6,1.8,1.5,6,2,3.6],'#a97c50','#3b3b3b','Marches','Limons et rampe',{opts:STAIR_OPTS(0)}),
  stairsl:fk('Escaliers','Escalier quart tournant',2.6,2.6,2.7,[1.4,4,1.4,4,2,3.6],'#a97c50','#3b3b3b','Marches','Limons et rampe',{opts:STAIR_OPTS(1)}),
  stairsu:fk('Escaliers','Escalier demi-tournant',2.1,2.8,2.7,[1.4,4,1.8,5,2,3.6],'#a97c50','#3b3b3b','Marches','Limons et rampe',{opts:STAIR_OPTS(2)}),
  stairsh:fk('Escaliers','Escalier hélicoïdal',1.6,1.6,2.7,[1,2.6,1,2.6,2,3.6],'#a97c50','#3b3b3b','Marches','Colonne et rampe',{opts:STAIR_OPTS(3)}),
  counter:fk('Cuisine','Meuble bas',0.6,0.6,0.9,[0.3,1.5,0.3,0.8,0.6,1.1],'#d8d2c6','#2f2f2f','Façades','Plan de travail'),
  fridge:fk('Cuisine','Réfrigérateur',0.6,0.65,1.8,[0.45,0.95,0.5,0.8,0.8,2.1],'#e6e8ea','#9aa0a6','Corps','Poignées'),
  washer:fk('Cuisine','Lave-linge',0.6,0.6,0.85,[0.5,0.7,0.5,0.7,0.8,0.9],'#e6e8ea','#4a5560','Corps','Hublot'),
  bathtub:fk('Salle de bain','Baignoire',1.7,0.75,0.55,[1,2.2,0.6,1,0.4,0.7],'#f3f5f6','#9aa0a6','Cuve','Robinetterie'),
  shower:fk('Salle de bain','Douche',0.9,0.9,2,[0.6,1.6,0.6,1.6,1.6,2.4],'#e8eaeb','#9fc3d3','Receveur','Verre'),
  basin:fk('Salle de bain','Meuble vasque',0.8,0.5,0.85,[0.4,1.6,0.35,0.7,0.7,1],'#d8d2c6','#f3f5f6','Meuble','Vasque'),
  wc:fk('Salle de bain','WC',0.38,0.7,0.8,[0.3,0.5,0.5,0.85,0.6,1],'#f3f5f6','#9aa0a6','Céramique','Chasse'),
  ceil:fk('Luminaires','Plafonnier',0.4,0.4,0.12,[0.2,1.5,0.2,1.5,0.05,0.4],'#f4f1ea','#c8ccd0','Diffuseur','Platine',{wall:false,ceil:true,li:{p:2.4,d:7}}),
  spots:fk('Luminaires','Spots encastrés',1.6,1.6,0.03,[0.4,6,0.4,6,0.02,0.06],'#f4f1ea','#cfd3d6','Spots','Collerette',{wall:false,ceil:true,li:{p:1.8,d:6},opts:[{k:'n',label:'Nombre de spots',t:'num',min:1,max:24,step:1,def:4}]}),
  pend:fk('Luminaires','Suspension',0.45,0.45,0.8,[0.25,1.2,0.25,1.2,0.3,1.8],'#e9d7b0','#2b2b2b','Abat-jour','Câble',{wall:false,ceil:true,li:{p:2,d:6.5}}),
  lamp:fk('Luminaires','Lampadaire',0.38,0.38,1.6,[0.2,0.8,0.2,0.8,1,2],'#f1e6cf','#2b2b2b','Abat-jour','Pied',{wall:false,li:{p:1.6,d:5.5}}),
  tlamp:fk('Luminaires','Lampe de table',0.28,0.28,0.4,[0.15,0.6,0.15,0.6,0.2,0.8],'#f1e6cf','#8a6a4a','Abat-jour','Pied',{wall:false,y:0.75,li:{p:0.9,d:4}}),
  wlamp:fk('Luminaires','Applique murale',0.22,0.14,0.25,[0.1,0.6,0.08,0.3,0.1,0.8],'#f1e6cf','#2b2b2b','Diffuseur','Support',{y:1.8,li:{p:0.8,d:4}}),
  plant:fk('Divers','Plante',0.45,0.45,1.2,[0.2,1.2,0.2,1.2,0.3,2.5],'#4d7c3a','#8a6a4a','Feuillage','Pot',{wall:false}),
  block:fk('Divers','Meuble libre',0.6,0.6,0.8,[0.1,4,0.1,4,0.02,2.8],'#c9c2b4','#8d8576','Corps','Dessus'),
  sofal:fk('Salon','Canapé d\u2019angle',2.5,1.7,0.85,[1.8,4,1.3,2.4,0.6,1.1],'#6b7b8c','#3b3b3b','Tissu','Pieds'),
  pouf:fk('Salon','Pouf',0.5,0.5,0.4,[0.3,1,0.3,1,0.25,0.6],'#b08a5a','#3b3b3b','Tissu','Dessus',{wall:false}),
  sidetable:fk('Salon','Bout de canapé',0.45,0.45,0.5,[0.3,0.8,0.3,0.8,0.3,0.7],'#a97c50','#3b3b3b','Plateau','Pieds',{wall:false}),
  tv:fk('Salon','Télévision',1.2,0.06,0.7,[0.6,2,0.04,0.12,0.4,1.2],'#1b1b1b','#3b3b3b','Cadre','Détails',{y:1}),
  bench:fk('Chambre','Banc',1.2,0.4,0.45,[0.6,2,0.3,0.6,0.3,0.6],'#a97c50','#3b3b3b','Assise','Pieds'),
  vanity:fk('Chambre','Coiffeuse',1,0.45,0.75,[0.6,1.6,0.35,0.6,0.6,0.9],'#e8e4dc','#8a6a4a','Plateau et tiroirs','Structure'),
  stool:fk('Repas et bureau','Tabouret',0.35,0.35,0.65,[0.25,0.5,0.25,0.5,0.4,0.85],'#a97c50','#3b3b3b','Assise','Pieds',{wall:false}),
  bar:fk('Repas et bureau','Table haute',1.2,0.6,1.05,[0.6,3,0.4,1,0.9,1.2],'#a97c50','#3b3b3b','Plateau','Pieds',{wall:false}),
  offchair:fk('Repas et bureau','Chaise de bureau',0.6,0.6,0.95,[0.5,0.8,0.5,0.8,0.8,1.2],'#3b3b3b','#9aa0a6','Assise','Piétement',{wall:false}),
  buffet:fk('Rangement','Buffet',1.6,0.45,0.85,[0.8,3,0.3,0.6,0.5,1.2],'#d8d2c6','#6b6b6b','Corps','Poignées'),
  console:fk('Rangement','Console',1.1,0.35,0.8,[0.5,2,0.2,0.5,0.6,1],'#a97c50','#2b2b2b','Plateau','Pieds'),
  shoes:fk('Rangement','Meuble à chaussures',0.8,0.3,0.8,[0.4,1.6,0.2,0.4,0.5,1.4],'#d8d2c6','#2b2b2b','Corps','Poignées'),
  wallshelf:fk('Rangement','Étagère murale',0.8,0.22,0.15,[0.3,2,0.1,0.4,0.05,0.4],'#a97c50','#2b2b2b','Planche','Équerres',{y:1.4}),
  showcase:fk('Rangement','Vitrine',0.9,0.4,1.8,[0.5,1.6,0.25,0.6,0.8,2.4],'#b08a5a','#7a5a3a','Structure','Fond'),
  upper:fk('Cuisine','Meuble haut',0.6,0.35,0.7,[0.3,1.2,0.25,0.5,0.3,1.2],'#d8d2c6','#2f2f2f','Façades','Poignées',{y:1.4}),
  sink:fk('Cuisine','Évier',1.2,0.6,0.9,[0.6,2,0.4,0.8,0.6,1.1],'#d8d2c6','#2f2f2f','Façades','Plan de travail'),
  cooker:fk('Cuisine','Cuisinière',0.6,0.6,0.9,[0.5,1,0.5,0.7,0.8,1],'#d9dcde','#2b2b2b','Corps','Plaque'),
  hood:fk('Cuisine','Hotte',0.6,0.5,0.9,[0.4,1.2,0.3,0.7,0.3,1.4],'#d9dcde','#9aa0a6','Corps','Détails',{y:1.5}),
  dishw:fk('Cuisine','Lave-vaisselle',0.6,0.6,0.85,[0.4,0.7,0.5,0.7,0.8,0.9],'#e6e8ea','#4a5560','Corps','Poignée'),
  island:fk('Cuisine','Îlot central',1.8,0.9,0.9,[0.9,4,0.6,1.5,0.8,1.1],'#d8d2c6','#2f2f2f','Façades','Plan de travail',{wall:false}),
  tallcab:fk('Cuisine','Colonne four',0.6,0.6,2.1,[0.5,0.8,0.5,0.7,1.8,2.4],'#d8d2c6','#2f2f2f','Façades','Poignées et four'),
  sink2:fk('Salle de bain','Double vasque',1.4,0.5,0.85,[1,2.2,0.4,0.7,0.7,1],'#d8d2c6','#f3f5f6','Meuble','Vasques'),
  towelr:fk('Salle de bain','Sèche-serviettes',0.5,0.1,1.2,[0.3,0.8,0.05,0.2,0.5,1.8],'#f3f5f6','#9aa0a6','Corps','Détails',{y:0.3}),
  bidet:fk('Salle de bain','Bidet',0.38,0.55,0.4,[0.3,0.5,0.4,0.7,0.3,0.5],'#f3f5f6','#9aa0a6','Céramique','Robinet'),
  mirror:fk('Décoration','Miroir',0.8,0.04,0.9,[0.3,2,0.02,0.1,0.3,2.2],'#c9c2b4','#8a6a4a','Cadre','Support',{y:0.9}),
  painting:fk('Décoration','Tableau',0.9,0.04,0.6,[0.2,2.5,0.02,0.1,0.2,2],'#c9b08a','#3b3b3b','Toile','Cadre',{y:1.3}),
  radiator:fk('Divers','Radiateur',0.8,0.1,0.6,[0.4,2,0.05,0.2,0.3,1.8],'#f3f5f6','#9aa0a6','Corps','Détails',{y:0.15}),
};
const FURN_RE=/^#[0-9a-f]{6}$/i;
// Options propres à un modèle (K.opts) : {k:clé, label, t:'bool'|'num', min, max, step, def, u:unité, dep:clé d'une option booléenne dont elle dépend}.
// Elles sont rangées dans f.o ; furnOpts donne toutes les valeurs (défauts compris), cleanOpts les contrôle au chargement.
const furnOpts=f=>{const K=FURN_KINDS[f.k],r={};(K.opts||[]).forEach(d=>{const v=f.o&&f.o[d.k];r[d.k]=v===undefined?d.def:v;});return r;};
// d.t==='sel' : liste de choix (d.ch), la valeur est l'indice ; d.when={clé:[valeurs]} : option affichée seulement pour ces valeurs d'une autre option
const optShow=(d,O)=>(!d.dep||O[d.dep])&&(!d.when||Object.keys(d.when).every(k=>d.when[k].includes(O[k])));
const cleanOpts=(K,o)=>{const r={};(K.opts||[]).forEach(d=>{let v=o?o[d.k]:undefined;if(v===null)v=undefined;if(d.t==='bool')v=v===undefined?d.def:!!v;else if(d.t==='sel'){v=v===undefined?d.def:Math.round(+v);if(!isFinite(v)||v<0||v>=d.ch.length)v=d.def;}else{v=v===undefined?d.def:+v;if(!isFinite(v))v=d.def;if(d.step>=1)v=Math.round(v);v=Math.min(d.max,Math.max(d.min,v));}r[d.k]=v;});return r;};
const FLT=['#ffe2b8','#fff2e0','#e6efff'];   // teintes : chaude, neutre, froide
const fEsc=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
// constructeurs 3D : (groupe, largeur, profondeur, hauteur, matériaux {A,B,W,G}, meuble)
const FB={
  sofa(g,w,d,h,M,f,n){
    const sh=Math.min(0.46,h*0.56),aw=Math.min(0.15,w*0.14),ly=0.08,bk=Math.min(0.24,d*0.28);
    [-1,1].forEach(sx=>[-1,1].forEach(sz=>box(g,M.B,sx*(w/2-0.07)-0.02,sx*(w/2-0.07)+0.02,0,ly,sz*(d/2-0.07)-0.02,sz*(d/2-0.07)+0.02)));
    box(g,M.A,-w/2,w/2,ly,sh-0.12,-d/2,d/2);
    const ah=Math.min(h-0.06,sh+0.2);
    [-1,1].forEach(s=>box(g,M.A,s<0?-w/2:w/2-aw,s<0?-w/2+aw:w/2,ly,ah,-d/2,d/2));
    box(g,M.A,-w/2+aw,w/2-aw,sh-0.12,h,-d/2,-d/2+bk);
    const inner=w-2*aw,k=n||Math.max(1,Math.round(inner/0.65)),cw=inner/k;
    for(let i=0;i<k;i++){
      const x0=-w/2+aw+i*cw;
      box(g,M.A2,x0+0.006,x0+cw-0.006,sh-0.12,sh,-d/2+bk,d/2-0.01);
      box(g,M.A2,x0+0.01,x0+cw-0.01,sh,Math.max(sh+0.2,h-0.05),-d/2+bk,-d/2+bk+0.16);
    }
  },
  bed(g,w,d,h,M,f){
    const ly=0.14,fr=0.32,hb=Math.max(h,0.55);
    [-1,1].forEach(sx=>[-1,1].forEach(sz=>box(g,M.B,sx*(w/2-0.05)-0.03,sx*(w/2-0.05)+0.03,0,ly,sz*(d/2-0.05)-0.03,sz*(d/2-0.05)+0.03)));
    box(g,M.B,-w/2,w/2,ly,fr,-d/2,d/2);
    box(g,M.B,-w/2,w/2,ly,hb,-d/2,-d/2+0.07);
    box(g,M.A,-w/2+0.03,w/2-0.03,fr,fr+0.22,-d/2+0.07,d/2-0.02);
    const np=w>1.1?2:1,pw=(w-0.12)/np;
    for(let i=0;i<np;i++){const x0=-w/2+0.06+i*pw;box(g,M.W,x0+0.03,x0+pw-0.03,fr+0.22,fr+0.30,-d/2+0.12,-d/2+0.42);}
    box(g,M.A2,-w/2+0.01,w/2-0.01,fr+0.22,fr+0.26,-d/2+0.55,d/2-0.005);
  },
  tableLegs(g,M,w,d,h,th,ins,sz){
    [-1,1].forEach(sx=>[-1,1].forEach(sz2=>box(g,M.B,sx*(w/2-ins)-sz/2,sx*(w/2-ins)+sz/2,0,h-th,sz2*(d/2-ins)-sz/2,sz2*(d/2-ins)+sz/2)));
  },
  table(g,w,d,h,M){
    const th=Math.min(0.04,h*0.1);box(g,M.A,-w/2,w/2,h-th,h,-d/2,d/2);
    FB.tableLegs(g,M,w,d,h,th,Math.min(0.07,w*0.1),0.05);
  },
  coffee(g,w,d,h,M){
    const th=Math.min(0.035,h*0.12);box(g,M.A,-w/2,w/2,h-th,h,-d/2,d/2);
    FB.tableLegs(g,M,w,d,h,th,0.05,0.04);
    box(g,M.A2,-w/2+0.08,w/2-0.08,h*0.22,h*0.22+0.02,-d/2+0.08,d/2-0.08);
  },
  rtable(g,w,d,h,M){
    const th=Math.min(0.04,h*0.1),top=new THREE.Mesh(new THREE.CylinderGeometry(0.5,0.5,th,40),M.A);
    top.scale.set(w,1,d);top.position.y=h-th/2;top.castShadow=top.receiveShadow=true;g.add(top);
    const col=new THREE.Mesh(new THREE.CylinderGeometry(0.05,0.06,h-th,14),M.B);col.position.y=(h-th)/2;col.castShadow=true;g.add(col);
    const base=new THREE.Mesh(new THREE.CylinderGeometry(0.5,0.5,0.03,28),M.B);base.scale.set(Math.min(w,d)*0.4,1,Math.min(w,d)*0.4);base.position.y=0.015;base.castShadow=true;g.add(base);
  },
  chair(g,w,d,h,M){
    const sh=h*0.5,s=0.03;
    [-1,1].forEach(sx=>[-1,1].forEach(sz=>box(g,M.B,sx*(w/2-0.03)-s/2,sx*(w/2-0.03)+s/2,0,sh,sz*(d/2-0.03)-s/2,sz*(d/2-0.03)+s/2)));
    box(g,M.A,-w/2,w/2,sh-0.035,sh,-d/2,d/2);
    [-1,1].forEach(sx=>box(g,M.B,sx*(w/2-0.03)-s/2,sx*(w/2-0.03)+s/2,sh,h,-d/2+0.0,-d/2+0.03));
    box(g,M.A,-w/2+0.04,w/2-0.04,h-0.2,h-0.03,-d/2,-d/2+0.025);
  },
  desk(g,w,d,h,M){
    const th=0.03;box(g,M.A,-w/2,w/2,h-th,h,-d/2,d/2);
    [-1,1].forEach(s=>box(g,M.B,s<0?-w/2+0.03:w/2-0.06,s<0?-w/2+0.06:w/2-0.03,0,h-th,-d/2+0.03,d/2-0.03));
    box(g,M.B,-w/2+0.06,w/2-0.06,h*0.45,h-th,-d/2+0.03,-d/2+0.05);
    const dw=Math.min(0.45,w*0.3);box(g,M.B,w/2-0.06-dw,w/2-0.06,h-th-0.45*Math.min(1,h/0.75),h-th,-d/2+0.05,d/2-0.04);
    [0,1,2].forEach(i=>box(g,M.A2,w/2-0.06-dw+0.01,w/2-0.07,h-th-0.15*(i+1)+0.01,h-th-0.15*i-0.01,d/2-0.045,d/2-0.04));
  },
  wardrobe(g,w,d,h,M){
    const pl=0.06;box(g,M.B,-w/2+0.02,w/2-0.02,0,pl,-d/2+0.02,d/2-0.04);
    box(g,M.A,-w/2,w/2,pl,h,-d/2,d/2);
    const n=Math.max(2,Math.round(w/0.6)),cw=w/n;
    for(let i=1;i<n;i++)box(g,M.B,-w/2+i*cw-0.004,-w/2+i*cw+0.004,pl,h,d/2,d/2+0.003,false);
    for(let i=0;i<n;i++){const x=-w/2+i*cw+(i%2?0.05:cw-0.05);box(g,M.B,x-0.008,x+0.008,h*0.42,h*0.58,d/2,d/2+0.025);}
    box(g,M.B,-w/2,w/2,h-0.01,h,-d/2,d/2,false);
  },
  dresser(g,w,d,h,M){
    const ly=0.08;[-1,1].forEach(sx=>[-1,1].forEach(sz=>box(g,M.B,sx*(w/2-0.05)-0.02,sx*(w/2-0.05)+0.02,0,ly,sz*(d/2-0.05)-0.02,sz*(d/2-0.05)+0.02)));
    box(g,M.A,-w/2,w/2,ly,h,-d/2,d/2);
    const n=Math.max(2,Math.round((h-ly)/0.25)),dh=(h-ly)/n;
    for(let i=0;i<n;i++){
      if(i)box(g,M.B,-w/2,w/2,ly+i*dh-0.004,ly+i*dh+0.004,d/2,d/2+0.003,false);
      box(g,M.B,-0.07,0.07,ly+i*dh+dh/2-0.008,ly+i*dh+dh/2+0.008,d/2,d/2+0.025);
    }
  },
  bedside(g,w,d,h,M){
    const ly=0.06;[-1,1].forEach(sx=>[-1,1].forEach(sz=>box(g,M.A,sx*(w/2-0.03)-0.015,sx*(w/2-0.03)+0.015,0,ly,sz*(d/2-0.03)-0.015,sz*(d/2-0.03)+0.015)));
    box(g,M.A,-w/2,w/2,ly,h,-d/2,d/2);
    box(g,M.B,-w/2,w/2,ly+(h-ly)*0.5-0.004,ly+(h-ly)*0.5+0.004,d/2,d/2+0.003,false);
    box(g,M.B,-0.025,0.025,ly+(h-ly)*0.75-0.01,ly+(h-ly)*0.75+0.01,d/2,d/2+0.02);box(g,M.B,-0.025,0.025,ly+(h-ly)*0.25-0.01,ly+(h-ly)*0.25+0.01,d/2,d/2+0.02);
  },
  tvunit(g,w,d,h,M){
    const ly=0.1;[-1,1].forEach(sx=>[-1,1].forEach(sz=>box(g,M.B,sx*(w/2-0.06)-0.02,sx*(w/2-0.06)+0.02,0,ly,sz*(d/2-0.05)-0.02,sz*(d/2-0.05)+0.02)));
    box(g,M.A,-w/2,w/2,ly,h,-d/2,d/2);
    const n=Math.max(2,Math.round(w/0.5)),cw=w/n;
    for(let i=1;i<n;i++)box(g,M.B,-w/2+i*cw-0.004,-w/2+i*cw+0.004,ly,h,d/2,d/2+0.003,false);
    for(let i=0;i<n;i++){const x=-w/2+i*cw+cw/2;box(g,M.B,x-0.05,x+0.05,h-0.07,h-0.055,d/2,d/2+0.02);}
  },
  shelf(g,w,d,h,M,f){
    const t=0.025,n=Math.max(2,Math.round(h/0.36));
    box(g,M.A,-w/2,-w/2+t,0,h,-d/2,d/2);box(g,M.A,w/2-t,w/2,0,h,-d/2,d/2);
    box(g,M.B,-w/2+t,w/2-t,0,h,-d/2,-d/2+0.01);
    const R=rng(Math.round(w*100+h*10));
    for(let i=0;i<=n;i++){
      const y=i*(h-t)/n;box(g,M.A,-w/2+t,w/2-t,y,y+t,-d/2+0.01,d/2);
      if(i<n){
        const room=(h-t)/n-t-0.03;let x=-w/2+t+0.02;
        while(x<w/2-t-0.06&&room>0.12){
          const bw=0.02+R()*0.025,bh=Math.min(room,0.16+R()*0.14),bm=new THREE.MeshStandardMaterial({color:new THREE.Color().setHSL(R(),0.35+R()*0.3,0.35+R()*0.25),roughness:0.8});
          if(R()<0.18){x+=0.12;continue;}
          box(g,bm,x,x+bw,y+t,y+t+bh,-d/2+0.03,d/2-0.04);x+=bw+0.003;
        }
      }
    }
  },
  rug(g,w,d,h,M){
    box(g,M.B,-w/2,w/2,0,h,-d/2,d/2,false);
    const b=Math.min(0.1,w*0.12,d*0.12);box(g,M.A,-w/2+b,w/2-b,0,h+0.003,-d/2+b,d/2-b,false);
  },
  counter(g,w,d,h,M){
    const pl=0.1,th=0.04;box(g,M.B,-w/2+0.04,w/2-0.04,0,pl,-d/2+0.03,d/2-0.05);
    box(g,M.A,-w/2,w/2,pl,h-th,-d/2,d/2);
    box(g,M.B,-w/2-0.005,w/2+0.005,h-th,h,-d/2,d/2+0.02);
    const n=Math.max(1,Math.round(w/0.6)),cw=w/n;
    for(let i=1;i<n;i++)box(g,M.B,-w/2+i*cw-0.004,-w/2+i*cw+0.004,pl,h-th,d/2,d/2+0.003,false);
    for(let i=0;i<n;i++){const x=-w/2+i*cw+cw/2;box(g,M.B,x-0.08,x+0.08,h-th-0.09,h-th-0.075,d/2,d/2+0.025);}
  },
  fridge(g,w,d,h,M){
    box(g,M.A,-w/2,w/2,0.03,h,-d/2,d/2);box(g,M.B,-w/2+0.03,w/2-0.03,0,0.03,-d/2+0.03,d/2-0.03);
    const ly=h*0.66;box(g,M.B,-w/2,w/2,ly-0.004,ly+0.004,d/2,d/2+0.003,false);
    box(g,M.B,w/2-0.07,w/2-0.055,ly+0.08,ly+0.45,d/2,d/2+0.03);box(g,M.B,w/2-0.07,w/2-0.055,ly-0.38,ly-0.06,d/2,d/2+0.03);
  },
  washer(g,w,d,h,M){
    box(g,M.A,-w/2,w/2,0,h,-d/2,d/2);
    box(g,M.B,-w/2,w/2,h-0.1,h-0.099,d/2,d/2+0.004,false);
    const r=Math.min(w,h)*0.32,dr=new THREE.Mesh(new THREE.CylinderGeometry(r,r,0.04,28),M.B);dr.rotation.x=Math.PI/2;dr.position.set(0,h*0.44,d/2+0.01);g.add(dr);
    const dd=new THREE.Mesh(new THREE.CylinderGeometry(r*0.7,r*0.7,0.05,28),M.G);dd.rotation.x=Math.PI/2;dd.position.set(0,h*0.44,d/2+0.012);g.add(dd);
  },
  bathtub(g,w,d,h,M){
    const t=0.07;
    box(g,M.A,-w/2,w/2,0,0.1,-d/2,d/2);
    box(g,M.A,-w/2,-w/2+t,0,h,-d/2,d/2);box(g,M.A,w/2-t,w/2,0,h,-d/2,d/2);
    box(g,M.A,-w/2+t,w/2-t,0,h,-d/2,-d/2+t);box(g,M.A,-w/2+t,w/2-t,0,h,d/2-t,d/2);
    box(g,M.W,-w/2+t,w/2-t,0.1,0.11,-d/2+t,d/2-t,false);
    cyl(g,M.B,0,h,h+0.14,-d/2+0.03,0.012);box(g,M.B,-0.015,0.015,h+0.12,h+0.14,-d/2+0.03,-d/2+0.12);
  },
  shower(g,w,d,h,M){
    box(g,M.A,-w/2,w/2,0,0.06,-d/2,d/2);
    box(g,M.G,w/2-0.012,w/2,0.06,h,-d/2,d/2,false);box(g,M.G,-w/2,w/2,0.06,h,d/2-0.012,d/2,false);
    [[w/2-0.01,d/2-0.01]].forEach(([x,z])=>box(g,M.B,x-0.01,x+0.01,0.06,h,z-0.01,z+0.01));
    box(g,M.B,w/2-0.02,w/2,h-0.02,h,-d/2,d/2);box(g,M.B,-w/2,w/2,h-0.02,h,d/2-0.02,d/2);
    cyl(g,M.B,-w/2+0.12,0.9,h-0.2,-d/2+0.05,0.012);
    const hd=new THREE.Mesh(new THREE.CylinderGeometry(0.09,0.09,0.015,18),M.B);hd.position.set(-w/2+0.12,h-0.2,-d/2+0.14);hd.rotation.x=Math.PI/8;g.add(hd);
  },
  basin(g,w,d,h,M){
    const pl=0.08,th=0.04;box(g,M.A,-w/2+0.03,w/2-0.03,0,pl,-d/2+0.03,d/2-0.04);
    box(g,M.A,-w/2,w/2,pl,h-th,-d/2,d/2);
    box(g,M.W,-w/2-0.005,w/2+0.005,h-th,h,-d/2,d/2+0.015);
    const rr=Math.min(0.22,w*0.3,d*0.38),bow=new THREE.Mesh(new THREE.CylinderGeometry(rr,rr*0.85,0.012,24),new THREE.MeshStandardMaterial({color:0xdfe5e8,roughness:0.3}));bow.position.set(0,h+0.001,0.02);g.add(bow);
    cyl(g,M.B,0,h,h+0.16,-d/2+0.07,0.012);box(g,M.B,-0.012,0.012,h+0.14,h+0.16,-d/2+0.07,-d/2+0.16+0.0);
  },
  wc(g,w,d,h,M){
    const bd=d-0.22,bow=new THREE.Mesh(new THREE.CylinderGeometry(0.5,0.38,0.4,24),M.A);bow.scale.set(w*0.92,1,bd*0.98);bow.position.set(0,0.2,-d/2+0.22+bd/2*0.98);bow.castShadow=true;g.add(bow);
    box(g,M.A,-w/2+0.02,w/2-0.02,0.4,h,-d/2,-d/2+0.2);
    const seat=new THREE.Mesh(new THREE.CylinderGeometry(0.5,0.5,0.03,24),M.W);seat.scale.set(w*0.96,1,bd*0.99);seat.position.set(0,0.415,-d/2+0.22+bd/2*0.98);seat.castShadow=true;g.add(seat);
    box(g,M.B,-0.03,0.03,h,h+0.01,-d/2+0.07,-d/2+0.13);
  },
  plant(g,w,d,h,M){
    const pot=Math.min(0.35,h*0.28),r=Math.min(w,d)/2*0.9,p=new THREE.Mesh(new THREE.CylinderGeometry(r*0.85,r*0.65,pot,18),M.B);p.scale.set(w/Math.min(w,d),1,d/Math.min(w,d));p.position.y=pot/2;p.castShadow=true;g.add(p);
    const ph=h-pot;
    [[0,0.5,1,0],[0.18,0.62,0.7,0.2],[-0.2,0.7,0.65,-0.15]].forEach(([dx,ty,s,dz])=>{
      const l=new THREE.Mesh(new THREE.SphereGeometry(1,12,9),M.A);l.scale.set(w/2*0.95*s,ph*0.5*s*0.85,d/2*0.95*s);l.position.set(dx*w/2,pot+ph*ty*0.8,dz*d/2);l.castShadow=true;g.add(l);
    });
  },
  ceil(g,w,d,h,M){
    const pl=Math.min(0.02,h*0.3),base=new THREE.Mesh(new THREE.CylinderGeometry(0.5,0.5,pl,32),M.B);base.scale.set(w*1.04,1,d*1.04);base.position.y=h-pl/2;g.add(base);
    const dif=new THREE.Mesh(new THREE.CylinderGeometry(0.5,0.46,h-pl,32),M.L);dif.scale.set(w,1,d);dif.position.y=(h-pl)/2;g.add(dif);
  },
  spots(g,w,d,h,M,f){
    const n=Math.round(furnOpts(f).n),r=0.05;
    // répartition en rangées selon les proportions de la zone ; la dernière rangée peut être moins remplie
    const nx=Math.max(1,Math.min(n,Math.round(Math.sqrt(n*w/d)))),nz=Math.ceil(n/nx);
    for(let k=0;k<n;k++){
      const j=Math.floor(k/nx),cnt=j<nz-1?nx:n-nx*(nz-1),i=k-j*nx;
      const x=-w/2+(i+0.5)*w/cnt,z=-d/2+(j+0.5)*d/nz;
      const ring=new THREE.Mesh(new THREE.CylinderGeometry(r*1.25,r*1.25,h,18),M.B);ring.position.set(x,h/2,z);g.add(ring);
      const lens=new THREE.Mesh(new THREE.CylinderGeometry(r*0.85,r*0.85,0.006,18),M.U);lens.position.set(x,-0.001,z);g.add(lens);
    }
  },
  pend(g,w,d,h,M){
    const s=Math.min(w,d),sh=Math.min(0.28,h*0.45);
    cyl(g,M.B,0,sh,h,0,0.006);
    const cp=new THREE.Mesh(new THREE.CylinderGeometry(0.05,0.05,0.02,16),M.B);cp.position.y=h-0.01;g.add(cp);
    const shade=new THREE.Mesh(new THREE.CylinderGeometry(s*0.2,s*0.5,sh,30,1,true),M.L);shade.position.y=sh/2;g.add(shade);
    const bulb=new THREE.Mesh(new THREE.SphereGeometry(0.045,14,10),M.U);bulb.position.y=sh*0.35;g.add(bulb);
  },
  lamp(g,w,d,h,M){
    const sh=Math.min(0.34,h*0.22),base=new THREE.Mesh(new THREE.CylinderGeometry(w*0.34,w*0.38,0.025,24),M.B);base.position.y=0.0125;g.add(base);
    cyl(g,M.B,0,0.02,h-sh,0,0.012);
    const shade=new THREE.Mesh(new THREE.CylinderGeometry(w*0.3,w*0.5,sh,28,1,true),M.L);shade.position.y=h-sh/2;g.add(shade);
    const bulb=new THREE.Mesh(new THREE.SphereGeometry(0.05,14,10),M.U);bulb.position.y=h-sh*0.55;g.add(bulb);
  },
  tlamp(g,w,d,h,M){
    const bh=h*0.5,sh=h*0.5,body=new THREE.Mesh(new THREE.CylinderGeometry(w*0.2,w*0.3,bh,20),M.B);body.position.y=bh/2;g.add(body);
    const shade=new THREE.Mesh(new THREE.CylinderGeometry(w*0.3,w*0.5,sh,26,1,true),M.L);shade.position.y=bh+sh/2;g.add(shade);
    const bulb=new THREE.Mesh(new THREE.SphereGeometry(0.035,12,9),M.U);bulb.position.y=bh+sh*0.35;g.add(bulb);
  },
  wlamp(g,w,d,h,M){
    box(g,M.B,-w/2,w/2,0,h,-d/2,-d/2+0.015);
    box(g,M.L,-w*0.4,w*0.4,h*0.12,h*0.88,-d/2+0.015,d/2);
    box(g,M.B,-w*0.4,w*0.4,h*0.88,h*0.9,-d/2+0.015,d/2);box(g,M.B,-w*0.4,w*0.4,h*0.1,h*0.12,-d/2+0.015,d/2);
  },
  block(g,w,d,h,M){
    box(g,M.A,-w/2,w/2,0,Math.max(0.005,h-0.02),-d/2,d/2);box(g,M.B,-w/2,w/2,Math.max(0.005,h-0.02),h,-d/2,d/2);
  },
  kitchen(g,w,d,h,M,f){   // cuisine linéaire : modules de 60 cm, plan de travail continu, évier, plaque + four, meubles hauts, hotte, crédence
    const O=furnOpts(f),th=O.wt/100,pl=0.1,n=Math.max(2,Math.round(w/0.6)),cw=w/n;
    const is=Math.round(O.sk/100*(n-1));let ih=Math.round(O.hb/100*(n-1));
    if(ih===is)ih=is<n-1?is+1:is-1;   // l'évier et la plaque ne partagent pas un module
    const steel=new THREE.MeshStandardMaterial({color:0xb8bec2,metalness:0.7,roughness:0.3}),dark=new THREE.MeshStandardMaterial({color:0x222426,roughness:0.5});
    box(g,M.B,-w/2+0.03,w/2-0.03,0,pl,-d/2+0.03,d/2-0.05);
    box(g,M.A,-w/2,w/2,pl,h-th,-d/2,d/2);
    box(g,M.B,-w/2-0.003,w/2+0.003,h-th,h,-d/2,d/2+0.02);
    for(let i=0;i<n;i++){
      const x0=-w/2+i*cw,xc=x0+cw/2;
      if(i)box(g,M.B,x0-0.004,x0+0.004,pl,h-th,d/2,d/2+0.003,false);
      if(i===ih){   // four sous la plaque
        box(g,M.G,x0+0.05,x0+cw-0.05,pl+0.08,h-th-0.1,d/2,d/2+0.005,false);
        box(g,M.B,x0+0.07,x0+cw-0.07,h-th-0.08,h-th-0.065,d/2+0.01,d/2+0.03);
        [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([sx,sz])=>{const b=new THREE.Mesh(new THREE.CylinderGeometry(cw*0.11,cw*0.11,0.008,20),dark);b.position.set(xc+sx*cw*0.2,h+0.004,sz*Math.min(d*0.17,0.12));g.add(b);});
      }else box(g,M.B,xc-0.08,xc+0.08,h-th-0.09,h-th-0.075,d/2,d/2+0.025);
      if(i===is){   // évier
        box(g,steel,xc-cw*0.4,xc+cw*0.4,h-0.005,h+0.004,-d*0.32,d*0.28);
        box(g,dark,xc-cw*0.36,xc+cw*0.36,h+0.004,h+0.006,-d*0.28,d*0.24,false);
        cyl(g,steel,xc,h,h+0.22,-d*0.38,0.012);box(g,steel,xc-0.012,xc+0.012,h+0.2,h+0.22,-d*0.38,-d*0.2);
      }
    }
    const uy=O.uy/100,uh=O.uh/100,ud=O.ud/100;
    if(O.cr)box(g,M.A2,-w/2,w/2,h,O.up?uy:h+0.45,-d/2,-d/2+0.012,false);
    if(!O.up)return;
    for(let i=0;i<n;i++){
      const x0=-w/2+i*cw,xc=x0+cw/2;
      if(O.hd&&i===ih){   // hotte : auvent et cheminée
        box(g,steel,x0+0.02,x0+cw-0.02,uy,uy+0.12,-d/2,-d/2+ud+0.05);
        box(g,steel,xc-0.15,xc+0.15,uy+0.12,Math.min(2.6,uy+uh+0.3),-d/2,-d/2+0.28);
        continue;
      }
      box(g,M.A,x0,x0+cw,uy,uy+uh,-d/2,-d/2+ud);
      if(i)box(g,M.B,x0-0.004,x0+0.004,uy,uy+uh,-d/2+ud,-d/2+ud+0.003,false);
      box(g,M.B,xc-0.08,xc+0.08,uy+0.04,uy+0.055,-d/2+ud,-d/2+ud+0.02);
    }
  },
  stairs(g,w,d,h,M,f){   // escalier droit, quart tournant, demi-tournant ou hélicoïdal ; le haut est côté « dos » (−z)
    const O=furnOpts(f),sh=O.sh,mir=O.dr===1,n=Math.max(4,Math.round(h/0.18)),r=h/n,tt=0.04,rt=0.02,rh=0.9;
    const sw=sh===0?w:Math.min(O.sw/100,sh===2?w*0.45:w*0.6,d*0.6);
    const mx=(a,b)=>mir?[-b,-a]:[a,b],mn=Math.min,mxx=Math.max;
    const bx=(mat,x0,x1,y0,y1,z0,z1,cast)=>{const [a,b]=mx(mn(x0,x1),mxx(x0,x1));box(g,mat,a,b,y0,y1,mn(z0,z1),mxx(z0,z1),cast);};
    const P=(x,y,z)=>new THREE.Vector3(mir?-x:x,y,z);
    const rod=(mat,p,q,t)=>{const v=new THREE.Vector3().subVectors(q,p),L=v.length();if(L<1e-4)return;const m=new THREE.Mesh(new THREE.BoxGeometry(L,t,t),mat);m.position.copy(p).add(q).multiplyScalar(0.5);m.quaternion.setFromUnitVectors(new THREE.Vector3(1,0,0),v.normalize());m.castShadow=true;g.add(m);};
    const post=(mat,p,hh)=>rod(mat,p,new THREE.Vector3(p.x,p.y+hh,p.z),0.035);
    // une volée : axe 'z' ou 'x', de a0 vers a1, entre l0 et l1 ; cnt marches ; yb = hauteur de départ
    const flight=(ax,a0,a1,l0,l1,cnt,yb)=>{
      const pos=(a,l)=>ax==='z'?[l,a]:[a,l];
      for(let i=0;i<cnt;i++){
        const s0=a0+(a1-a0)*i/cnt,s1=a0+(a1-a0)*(i+1)/cnt,top=yb+(i+1)*r;
        const seg=(mat,y0,y1,aa,bb,ll0,ll1)=>{const p=pos(aa,ll0),q=pos(bb,ll1);bx(mat,p[0],q[0],y0,y1,p[1],q[1]);};
        seg(M.A,top-tt,top,s0,s1,l0,l1);
        if(O.cr)seg(M.A2,top-r,top-tt,s0,s0+(a1>a0?rt:-rt),l0,l1);
        seg(M.B,0,top-tt,s0,s1,l0,l0+0.04);seg(M.B,0,top-tt,s0,s1,l1-0.04,l1);
      }
      if(O.rl)[l0+0.02,l1-0.02].forEach(l=>{
        const p=pos(a0,l),q=pos(a1,l),y0=yb+r+rh,y1=yb+cnt*r+rh;
        rod(M.B,P(p[0],y0,p[1]),P(q[0],y1,q[1]),0.04);post(M.B,P(p[0],yb+r,p[1]),rh);post(M.B,P(q[0],yb+cnt*r,q[1]),rh);
      });
    };
    const landing=(x0,x1,z0,z1,top)=>{bx(M.A,x0,x1,top-tt,top,z0,z1);bx(M.A2,x0+0.02,x1-0.02,0,top-tt,z0+0.02,z1-0.02);};
    if(sh===0)flight('z',d/2,-d/2,-w/2,w/2,n,0);
    else if(sh===1){
      const nt=n-1,L1=d-sw,L2=w-sw,n1=mxx(1,mn(nt-1,Math.round(nt*L1/(L1+L2)))),n2=nt-n1,top=(n1+1)*r;
      flight('z',d/2,-d/2+sw,w/2-sw,w/2,n1,0);
      landing(w/2-sw,w/2,-d/2,-d/2+sw,top);
      flight('x',w/2-sw,-w/2,-d/2,-d/2+sw,n2,top);
    }else if(sh===2){
      const nt=n-1,n1=Math.ceil(nt/2),n2=nt-n1,top=(n1+1)*r;
      flight('z',d/2,-d/2+sw,w/2-sw,w/2,n1,0);
      landing(-w/2,w/2,-d/2,-d/2+sw,top);
      flight('z',-d/2+sw,d/2,-w/2,-w/2+sw,n2,top);
    }else{
      const R=mn(w,d)/2,da=Math.PI/6,col=mxx(0.06,R*0.1);
      const colm=new THREE.Mesh(new THREE.CylinderGeometry(col,col,h,16),M.B);colm.position.y=h/2;colm.castShadow=true;g.add(colm);
      for(let i=0;i<n;i++){
        const a=i*da,top=(i+1)*r,t0=mir?-(a+da):a,gm=new THREE.CylinderGeometry(R,R,tt,10,1,false,t0,da);
        const w1=new THREE.Mesh(gm,M.A);w1.position.y=top-tt/2;w1.castShadow=true;g.add(w1);
        const am=a+da/2,sg=mir?-1:1,px=sg*Math.sin(am)*(R-0.02),pz=Math.cos(am)*(R-0.02);
        if(O.rl){post(M.B,new THREE.Vector3(px,top,pz),rh);
          if(i>0){const b=a-da/2;rod(M.B,new THREE.Vector3(sg*Math.sin(b)*(R-0.02),top-r+rh,Math.cos(b)*(R-0.02)),new THREE.Vector3(px,top+rh,pz),0.04);}}
      }
    }
  },
  sofal(g,w,d,h,M){   // canapé d'angle : assise sur toute la largeur, chaise longue à droite
    const sh=Math.min(0.46,h*0.56),aw=Math.min(0.14,w*0.08),ly=0.08,bk=Math.min(0.22,d*0.2),sd=Math.min(0.95,d*0.55),cw=Math.min(1,w*0.4),ah=Math.min(h-0.06,sh+0.2);
    [-1,1].forEach(sx=>[-1,1].forEach(sz=>box(g,M.B,sx*(w/2-0.07)-0.02,sx*(w/2-0.07)+0.02,0,ly,sz*(d/2-0.07)-0.02,sz*(d/2-0.07)+0.02)));
    box(g,M.A,-w/2,w/2,ly,sh-0.12,-d/2,-d/2+sd);
    box(g,M.A,w/2-cw,w/2,ly,sh-0.12,-d/2+sd,d/2);
    box(g,M.A,-w/2,-w/2+aw,ly,ah,-d/2,-d/2+sd);
    box(g,M.A,w/2-aw,w/2,ly,ah,-d/2,d/2);
    box(g,M.A,-w/2+aw,w/2-aw,sh-0.12,h,-d/2,-d/2+bk);
    const mw=w-aw-cw,k=Math.max(1,Math.round(mw/0.65)),cwd=mw/k;
    for(let i=0;i<k;i++){const x0=-w/2+aw+i*cwd;box(g,M.A2,x0+0.006,x0+cwd-0.006,sh-0.12,sh,-d/2+bk,-d/2+sd-0.01);}
    box(g,M.A2,w/2-cw+0.006,w/2-aw-0.006,sh-0.12,sh,-d/2+bk,d/2-0.01);
    box(g,M.A2,-w/2+aw+0.01,w/2-aw-0.01,sh,Math.max(sh+0.2,h-0.05),-d/2+bk,-d/2+bk+0.16);
  },
  pouf(g,w,d,h,M){
    const b=new THREE.Mesh(new THREE.CylinderGeometry(0.5,0.5,h,28),M.A);b.scale.set(w,1,d);b.position.y=h/2;b.castShadow=b.receiveShadow=true;g.add(b);
    const t=new THREE.Mesh(new THREE.CylinderGeometry(0.5,0.5,0.01,28),M.A2);t.scale.set(w*0.94,1,d*0.94);t.position.y=h+0.001;g.add(t);
  },
  stool(g,w,d,h,M){
    const th=0.04,s=0.03;
    [-1,1].forEach(sx=>[-1,1].forEach(sz=>box(g,M.B,sx*(w/2-0.05)-s/2,sx*(w/2-0.05)+s/2,0,h-th,sz*(d/2-0.05)-s/2,sz*(d/2-0.05)+s/2)));
    const seat=new THREE.Mesh(new THREE.CylinderGeometry(0.5,0.5,th,28),M.A);seat.scale.set(w,1,d);seat.position.y=h-th/2;seat.castShadow=true;g.add(seat);
    box(g,M.B,-w/2+0.05,w/2-0.05,h*0.35,h*0.35+0.02,-d/2+0.05,d/2-0.05,false);
  },
  vanity(g,w,d,h,M){
    FB.desk(g,w,d,h,M);
    const gl=new THREE.MeshStandardMaterial({color:0xd5dde2,metalness:0.9,roughness:0.06});
    box(g,M.B,-w*0.3-0.02,w*0.3+0.02,h+0.1,h+0.86,-d/2,-d/2+0.02);box(g,gl,-w*0.3,w*0.3,h+0.12,h+0.84,-d/2+0.02,-d/2+0.026,false);
  },
  offchair(g,w,d,h,M){
    const sh=h*0.5;
    cyl(g,M.B,0,0.05,sh-0.07,0,0.02);
    const base=new THREE.Mesh(new THREE.CylinderGeometry(0.5,0.5,0.03,5),M.B);base.scale.set(w*0.95,1,d*0.95);base.position.y=0.04;base.castShadow=true;g.add(base);
    box(g,M.A,-w/2,w/2,sh-0.07,sh,-d/2+0.04,d/2);
    box(g,M.A,-w/2+0.03,w/2-0.03,sh+0.05,h,-d/2,-d/2+0.07);
    [-1,1].forEach(s=>box(g,M.B,s*(w/2-0.02)-0.01,s*(w/2-0.02)+0.01,sh,sh+0.2,-d/2+0.1,d/2-0.1));
  },
  wallshelf(g,w,d,h,M){
    box(g,M.A,-w/2,w/2,h-0.03,h,-d/2,d/2);
    [-1,1].forEach(s=>box(g,M.B,s*(w/2-0.08)-0.01,s*(w/2-0.08)+0.01,0,h-0.03,-d/2,-d/2+0.015));
  },
  showcase(g,w,d,h,M){
    const t=0.025,n=Math.max(2,Math.round(h/0.4));
    box(g,M.A,-w/2,-w/2+t,0,h,-d/2,d/2);box(g,M.A,w/2-t,w/2,0,h,-d/2,d/2);
    box(g,M.B,-w/2+t,w/2-t,0,h,-d/2,-d/2+0.01);
    for(let i=0;i<=n;i++){const y=i*(h-t)/n;box(g,M.A,-w/2+t,w/2-t,y,y+t,-d/2+0.01,d/2);}
    box(g,M.G,-w/2+t,w/2-t,0.12,h-0.02,d/2-0.012,d/2-0.004,false);
    box(g,M.B,w/2-t-0.06,w/2-t-0.045,h*0.45,h*0.58,d/2-0.014,d/2+0.01);
  },
  upper(g,w,d,h,M){
    box(g,M.A,-w/2,w/2,0,h,-d/2,d/2);
    const n=Math.max(1,Math.round(w/0.6)),cw=w/n;
    for(let i=1;i<n;i++)box(g,M.B,-w/2+i*cw-0.004,-w/2+i*cw+0.004,0,h,d/2,d/2+0.003,false);
    for(let i=0;i<n;i++){const x=-w/2+i*cw+cw/2;box(g,M.B,x-0.08,x+0.08,0.04,0.055,d/2,d/2+0.02);}
  },
  sink(g,w,d,h,M){
    FB.counter(g,w,d,h,M);
    const steel=new THREE.MeshStandardMaterial({color:0xb8bec2,metalness:0.7,roughness:0.3});
    box(g,steel,-w*0.38,w*0.38,h-0.005,h+0.004,-d*0.34,d*0.3);
    box(g,M.B,-w*0.34,w*0.34,h+0.004,h+0.006,-d*0.28,d*0.24,false);
    cyl(g,steel,0,h,h+0.22,-d*0.38,0.012);box(g,steel,-0.012,0.012,h+0.2,h+0.22,-d*0.38,-d*0.2);
  },
  cooker(g,w,d,h,M){
    box(g,M.A,-w/2,w/2,0,h-0.02,-d/2,d/2);box(g,M.B,-w/2,w/2,h-0.02,h,-d/2,d/2);
    [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([sx,sz])=>{const b=new THREE.Mesh(new THREE.CylinderGeometry(w*0.11,w*0.11,0.008,20),M.A2);b.position.set(sx*w*0.22,h+0.004,sz*d*0.2);g.add(b);});
    box(g,M.G,-w/2+0.06,w/2-0.06,0.15,h-0.2,d/2,d/2+0.006,false);
    box(g,M.B,-w/2+0.08,w/2-0.08,h-0.17,h-0.155,d/2+0.01,d/2+0.03);
  },
  hood(g,w,d,h,M){
    box(g,M.A,-w/2,w/2,0,0.12,-d/2,d/2);
    box(g,M.A,-w*0.2,w*0.2,0.12,h,-d/2,-d/2+Math.min(0.3,d*0.6));
  },
  dishw(g,w,d,h,M){
    box(g,M.A,-w/2,w/2,0,h,-d/2,d/2);
    box(g,M.B,-w/2,w/2,h-0.1,h-0.099,d/2,d/2+0.004,false);
    box(g,M.B,-w/2+0.05,w/2-0.05,h-0.17,h-0.15,d/2,d/2+0.03);
  },
  tallcab(g,w,d,h,M){
    box(g,M.B,-w/2+0.03,w/2-0.03,0,0.1,-d/2+0.03,d/2-0.04);
    box(g,M.A,-w/2,w/2,0.1,h,-d/2,d/2);
    const y1=h*0.28,y2=h*0.72;
    [y1,y2].forEach(y=>box(g,M.B,-w/2,w/2,y-0.004,y+0.004,d/2,d/2+0.003,false));
    box(g,M.G,-w/2+0.06,w/2-0.06,y1+0.06,y2-0.1,d/2,d/2+0.004,false);
    box(g,M.B,-w/2+0.08,w/2-0.08,y2-0.08,y2-0.065,d/2+0.01,d/2+0.03);
    box(g,M.B,w/2-0.06,w/2-0.045,y2+0.08,y2+0.5,d/2,d/2+0.03);box(g,M.B,w/2-0.06,w/2-0.045,y1-0.4,y1-0.08,d/2,d/2+0.03);
  },
  sink2(g,w,d,h,M){
    const pl=0.08,th=0.04;box(g,M.A,-w/2+0.03,w/2-0.03,0,pl,-d/2+0.03,d/2-0.04);
    box(g,M.A,-w/2,w/2,pl,h-th,-d/2,d/2);
    box(g,M.W,-w/2-0.005,w/2+0.005,h-th,h,-d/2,d/2+0.015);
    const rr=Math.min(0.22,w*0.17,d*0.38);
    [-1,1].forEach(s=>{
      const x=s*w*0.25,bow=new THREE.Mesh(new THREE.CylinderGeometry(rr,rr*0.85,0.012,24),new THREE.MeshStandardMaterial({color:0xdfe5e8,roughness:0.3}));bow.position.set(x,h+0.001,0.02);g.add(bow);
      cyl(g,M.B,x,h,h+0.16,-d/2+0.07,0.012);box(g,M.B,x-0.012,x+0.012,h+0.14,h+0.16,-d/2+0.07,-d/2+0.16);
    });
  },
  towelr(g,w,d,h,M){
    [-1,1].forEach(s=>box(g,M.A,s*(w/2-0.015)-0.015,s*(w/2-0.015)+0.015,0,h,-d/2,-d/2+0.04));
    const n=Math.max(3,Math.round(h/0.1));
    for(let i=0;i<n;i++){const y=0.05+i*(h-0.1)/(n-1);box(g,M.A,-w/2+0.03,w/2-0.03,y-0.01,y+0.01,-d/2,-d/2+0.04);}
  },
  bidet(g,w,d,h,M){
    const bow=new THREE.Mesh(new THREE.CylinderGeometry(0.5,0.38,h,24),M.A);bow.scale.set(w*0.92,1,d*0.98);bow.position.y=h/2;bow.castShadow=true;g.add(bow);
    cyl(g,M.B,0,h,h+0.1,-d/2+0.06,0.012);
  },
  mirror(g,w,d,h,M){
    box(g,M.A,-w/2,w/2,0,h,-d/2+0.01,d/2);box(g,M.B,-w/2+0.01,w/2-0.01,0.01,h-0.01,-d/2,-d/2+0.01,false);
    const gl=new THREE.MeshStandardMaterial({color:0xd5dde2,metalness:0.9,roughness:0.06});
    box(g,gl,-w/2+0.03,w/2-0.03,0.03,h-0.03,d/2-0.004,d/2+0.001,false);
  },
  painting(g,w,d,h,M){
    box(g,M.B,-w/2,w/2,0,h,-d/2,d/2);
    box(g,M.A,-w/2+0.03,w/2-0.03,0.03,h-0.03,d/2-0.004,d/2+0.001,false);
    box(g,M.A2,-w/2+0.03,0,0.03,(h-0.06)*0.55+0.03,d/2-0.004,d/2+0.002,false);
    box(g,M.W,w*0.05,w/2-0.03,(h-0.06)*0.45+0.03,h-0.03,d/2-0.004,d/2+0.002,false);
  },
  radiator(g,w,d,h,M){
    const n=Math.max(4,Math.round(w/0.09)),fw=w/n;
    for(let i=0;i<n;i++)box(g,M.A,-w/2+i*fw+0.006,-w/2+(i+1)*fw-0.006,0,h,-d/2,d/2);
    box(g,M.A,-w/2,w/2,h-0.03,h,-d/2,d/2);box(g,M.A,-w/2,w/2,0,0.03,-d/2,d/2);
  },
  tv(g,w,d,h,M){
    box(g,M.A,-w/2,w/2,0,h,-d/2,d/2);
    const sc=new THREE.MeshStandardMaterial({color:0x0b0d10,roughness:0.15,metalness:0.3});
    box(g,sc,-w/2+0.012,w/2-0.012,0.012,h-0.012,d/2-0.003,d/2+0.001,false);
  },
};
FB.armchair=(g,w,d,h,M,f)=>FB.sofa(g,w,d,h,M,f,1);
// modèles qui réutilisent un constructeur existant
FB.sidetable=(...a)=>FB.coffee(...a);FB.bench=(...a)=>FB.table(...a);FB.bar=(...a)=>FB.table(...a);FB.buffet=(...a)=>FB.tvunit(...a);
FB.console=(...a)=>FB.coffee(...a);FB.shoes=(...a)=>FB.dresser(...a);FB.island=(...a)=>FB.counter(...a);
const FURN_BUILD={sofa:FB.sofa,armchair:FB.armchair,coffee:FB.coffee,tvunit:FB.tvunit,shelf:FB.shelf,rug:FB.rug,bed2:FB.bed,bed1:FB.bed,bedside:FB.bedside,wardrobe:FB.wardrobe,dresser:FB.dresser,table:FB.table,rtable:FB.rtable,chair:FB.chair,desk:FB.desk,counter:FB.counter,fridge:FB.fridge,washer:FB.washer,bathtub:FB.bathtub,shower:FB.shower,basin:FB.basin,wc:FB.wc,plant:FB.plant,block:FB.block,ceil:FB.ceil,spots:FB.spots,pend:FB.pend,lamp:FB.lamp,tlamp:FB.tlamp,wlamp:FB.wlamp,
  sofal:FB.sofal,pouf:FB.pouf,sidetable:FB.sidetable,tv:FB.tv,bench:FB.bench,vanity:FB.vanity,stool:FB.stool,bar:FB.bar,offchair:FB.offchair,buffet:FB.buffet,console:FB.console,shoes:FB.shoes,wallshelf:FB.wallshelf,showcase:FB.showcase,
  upper:FB.upper,sink:FB.sink,cooker:FB.cooker,hood:FB.hood,dishw:FB.dishw,island:FB.island,tallcab:FB.tallcab,sink2:FB.sink2,towelr:FB.towelr,bidet:FB.bidet,mirror:FB.mirror,painting:FB.painting,radiator:FB.radiator,kitchen:FB.kitchen,stairs:FB.stairs,stairsl:FB.stairs,stairsu:FB.stairs,stairsh:FB.stairs};
const furnName=f=>{
  if(f.n)return f.n;
  const K=FURN_KINDS[f.k],same=(house.levels.find(L=>L.furn.includes(f))||house).furn.filter(q=>q.k===f.k&&!q.n);
  return K.n+(same.length>1?' '+(same.indexOf(f)+1):'');
};
const cmv=v=>Math.round(v*100);
function furnClear(o){
  while(o.children.length){const c=o.children.pop();c.traverse(m=>{if(m.geometry)m.geometry.dispose();if(m.material)m.material.dispose();});}
}
function furnBuild(it){
  const f=it.f,K=FURN_KINDS[f.k],o=it.obj;furnClear(o);
  const A=new THREE.MeshStandardMaterial({color:f.c,roughness:0.78}),B=new THREE.MeshStandardMaterial({color:f.c2,roughness:0.6}),
    A2=new THREE.MeshStandardMaterial({color:new THREE.Color(f.c).multiplyScalar(0.88),roughness:0.85}),
    W=new THREE.MeshStandardMaterial({color:0xf4f4f2,roughness:0.5}),
    G=new THREE.MeshStandardMaterial({color:f.k==='shower'?f.c2:0x9bb3bd,roughness:0.1,transparent:true,opacity:f.k==='shower'?0.28:0.6,depthWrite:false,side:THREE.DoubleSide}),
    Lm=new THREE.MeshStandardMaterial({color:f.c,roughness:0.55,emissive:new THREE.Color(f.c),emissiveIntensity:0,side:THREE.DoubleSide}),
    Um=new THREE.MeshStandardMaterial({color:0xfff8e8,roughness:0.4,emissive:new THREE.Color(0xfff0c0),emissiveIntensity:0});
  it.lms=[Lm,Um];furnLightApply(it);
  FURN_BUILD[f.k](o,f.w,f.d,f.h,{A,B,A2,W,G,L:Lm,U:Um},f);
  o.traverse(m=>{if(m.isMesh)m.receiveShadow=true;});
  it.w=f.w;it.d=f.d;
  it.name=furnName(f);it.nameH=fEsc(it.name);
  it.info=' · '+cmv(f.w)+' × '+cmv(f.d)+' cm, hauteur '+cmv(f.h)+' cm';
  furnLift(it);
}
const furnItem=id=>furnItems.find(i=>i.id===id);
// hauteur sous plafond à l'endroit du meuble : la plus haute des cloisons de sa pièce
function ceilH(it){
  return withLevel(it.lv||0,()=>{
    const p=it.obj.position,r=house.rooms.find(q=>houseInPoly(p.x,p.z,q.pts));
    if(!r)return house.ceil;
    const hs=house.walls.filter(w=>w.rm.includes(r.id)).map(w=>w.h);
    return hs.length?Math.max(...hs):house.ceil;
  });
}
// altitude du meuble : au sol, posé à une hauteur choisie, ou accroché au plafond (la hauteur du meuble est alors sa descente)
function furnLift(it){
  const f=it.f,K=FURN_KINDS[f.k];
  it.obj.position.y=elevOf(it.lv||0)+(K.ceil?Math.max(0,ceilH(it)-f.h):Math.max(0,f.y||0));
}
function furnLightApply(it){
  const f=it.f;if(!it.lms)return;
  const on=f.on!==false,I=(f.i||100)/100;
  it.lms[0].emissiveIntensity=on?0.3+0.9*I:0;it.lms[1].emissiveIntensity=on?0.4+1.2*I:0;
}
// éclairage réel : un petit nombre de lampes partagées (pas de recompilation des matériaux) vont aux luminaires allumés les plus proches de la vue
const furnPool=[];for(let i=0;i<10;i++){const L=new THREE.PointLight(0xffe2b8,0,6,2);furnG.add(L);furnPool.push(L);}
const fcand=[];
function furnLightTick(){
  fcand.length=0;
  furnItems.forEach(it=>{
    const f=it.f,K=FURN_KINDS[f.k];if(!K.li||f.on===false||!it.obj.visible)return;
    const o=it.obj.position,r=it.obj.rotation.y;let ly=f.h*0.5,lz=0;
    if(f.k==='ceil'||f.k==='spots')ly=-0.06;else if(f.k==='pend')ly=Math.min(0.2,f.h*0.3);else if(f.k==='lamp')ly=f.h*0.88;else if(f.k==='tlamp')ly=f.h*0.8;else if(f.k==='wlamp'){ly=f.h*0.5;lz=f.d/2+0.08;}
    const x=o.x+lz*Math.sin(r),z=o.z+lz*Math.cos(r),dx=x-controls.target.x,dz=z-controls.target.z;
    fcand.push({it,x,y:o.y+ly,z,d:dx*dx+dz*dz});
  });
  fcand.sort((a,b)=>a.d-b.d);
  furnPool.forEach((L,i)=>{
    const c=fcand[i];if(!c){if(L.intensity!==0)L.intensity=0;return;}
    const f=c.it.f,K=FURN_KINDS[f.k];let n=1;
    if(f.k==='spots')n=Math.min(3,Math.sqrt(Math.round(furnOpts(f).n)));
    L.position.set(c.x,c.y,c.z);L.color.set(FLT[f.lt||0]);L.intensity=K.li.p*(f.i||100)/100*n;L.distance=K.li.d;
  });
}
function furnSync(){
  const ids=new Set(house.levels.flatMap(L=>L.furn.map(f=>f.id)));
  for(let i=furnItems.length-1;i>=0;i--){
    const it=furnItems[i];
    if(!ids.has(it.id)){if(selected===it)select(null);furnClear(it.obj);furnG.remove(it.obj);furnItems.splice(i,1);}
  }
  house.levels.forEach((L,li)=>L.furn.forEach(f=>{
    let it=furnItem(f.id);
    if(!it){
      const obj=new THREE.Group();it={id:f.id,name:'',obj,w:f.w,d:f.d,def:{x:f.x,z:f.z,r:f.r},info:'',gen:true,f};
      obj.userData.item=it;furnG.add(obj);furnItems.push(it);
    }
    it.f=f;it.lv=li;it.obj.position.set(f.x,0,f.z);it.obj.rotation.y=f.r;
    furnBuild(it);
  }));
  furnVis();
  if(selected&&selected.gen){selBox.setFromObject(selected.obj);showSel(selected);}
  if(window.furnChanged)furnChanged();
}
function furnVis(){
  furnItems.forEach(it=>{const v=!hiddenIds.has(it.id)&&(it.lv<=house.cur||house.vis);it.obj.visible=v;if(!v&&selected===it)select(null);});
}
function furnPull(){
  furnItems.forEach(it=>{const f=it.f,o=it.obj;if(!house.furn.includes(f))return;f.x=Math.round(o.position.x*1000)/1000;f.z=Math.round(o.position.z*1000)/1000;f.r=Math.round(o.rotation.y*10000)/10000;});
}
// pièce dont le centre contient le meuble : sert aux cotes et à la liste des objets
function furnRoomOf(it){
  const p=it.obj.position;
  return house.rooms.find(r=>houseInPoly(p.x,p.z,r.pts))||null;
}
function furnRoomBox(it){
  const r=furnRoomOf(it);if(!r)return null;
  let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;r.pts.forEach(p=>{x0=Math.min(x0,p[0]);x1=Math.max(x1,p[0]);z0=Math.min(z0,p[1]);z1=Math.max(z1,p[1]);});
  return{x0,x1,z0,z1,n:['mur de gauche','mur de droite','mur du haut','mur du bas']};
}
// demi-étendue du meuble le long d'une direction (nx,nz) du plan
const furnExt=(it,nx,nz)=>{const r=it.obj.rotation.y,c=Math.cos(r),s=Math.sin(r);return it.w/2*Math.abs(nx*c-nz*s)+it.d/2*Math.abs(nx*s+nz*c);};
function furnBound(it){
  const b=houseBounds(),o=it.obj.position,r=it.obj.rotation.y,c=Math.abs(Math.cos(r)),s=Math.abs(Math.sin(r));
  const ex=it.w/2*c+it.d/2*s,ez=it.w/2*s+it.d/2*c;
  o.x=b.x1-b.x0<2*ex?(b.x0+b.x1)/2:Math.min(b.x1-ex,Math.max(b.x0+ex,o.x));
  o.z=b.z1-b.z0<2*ez?(b.z0+b.z1)/2:Math.min(b.z1-ez,Math.max(b.z0+ez,o.z));
  furnLift(it);
}
// Les meubles ne s'imbriquent pas : deux emprises (rectangles tournés) qui se recouvrent à la même hauteur se repoussent.
// Ne comptent pas : les luminaires de plafond et les tapis (on marche et on pose dessus).
const furnSolid=it=>{const K=FURN_KINDS[it.f.k];return !K.ceil&&it.f.h>0.06;};
// les sièges (chaises, tabourets) peuvent rentrer sous une table, un bureau, un îlot ou une coiffeuse
const SEATS=new Set(['chair','stool','offchair','pouf']),TOPS=new Set(['table','rtable','desk','bar','island','vanity']);
const furnTuck=(a,b)=>(SEATS.has(a.f.k)&&TOPS.has(b.f.k))||(SEATS.has(b.f.k)&&TOPS.has(a.f.k));
function furnOverlap(a,b){   // vecteur minimal pour sortir a de b, ou null
  if(furnTuck(a,b))return null;
  const pa=a.obj.position,pb=b.obj.position;
  if(pa.y>=pb.y+b.f.h-0.02||pb.y>=pa.y+a.f.h-0.02)return null;   // l'un est au-dessus de l'autre
  const dx=pa.x-pb.x,dz=pa.z-pb.z;let best=null;
  for(const it of [a,b]){
    const r=it.obj.rotation.y,c=Math.cos(r),s=Math.sin(r);
    for(const [nx,nz] of [[c,-s],[s,c]]){
      const ov=furnExt(a,nx,nz)+furnExt(b,nx,nz)-Math.abs(dx*nx+dz*nz);
      if(ov<=0.004)return null;
      if(!best||ov<best.ov){const sg=dx*nx+dz*nz>=0?1:-1;best={ov,x:nx*sg,z:nz*sg};}
    }
  }
  return best;
}
function furnHits(it){return furnSolid(it)?furnItems.filter(o=>o!==it&&o.lv===it.lv&&o.obj.visible&&furnSolid(o)&&furnOverlap(it,o)):[];}
// un meuble posé au sol ne traverse pas un mur : il est repoussé du côté où se trouve son centre
function furnWallPush(it){
  if(it.lv!==house.cur||(it.f.y||0)>=0.25)return false;
  let moved=false;const o=it.obj.position;
  house.walls.forEach(w=>{
    const dx=w.x2-w.x1,dz=w.z2-w.z1,L=Math.hypot(dx,dz);if(L<0.05)return;
    const ux=dx/L,uz=dz/L,px=o.x-w.x1,pz=o.z-w.z1,u=px*ux+pz*uz,sd=-px*uz+pz*ux;
    const sg=sd>=0?1:-1,nx=-uz*sg,nz=ux*sg,eu=furnExt(it,ux,uz),en=furnExt(it,nx,nz);
    if(u+eu<=0.01||u-eu>=L-0.01)return;
    const depth=w.t/2+en-Math.abs(sd);
    if(depth>0.004){o.x+=nx*(depth+0.002);o.z+=nz*(depth+0.002);moved=true;}
  });
  return moved;
}
function furnClamp(it){
  furnBound(it);
  if(!furnSolid(it))return;
  for(let k=0;k<8;k++){
    let moved=furnWallPush(it);
    for(const o of furnItems){
      if(o===it||o.lv!==it.lv||!o.obj.visible||!furnSolid(o))continue;
      const v=furnOverlap(it,o);if(!v)continue;
      it.obj.position.x+=v.x*(v.ov+0.002);it.obj.position.z+=v.z*(v.ov+0.002);moved=true;
    }
    if(!moved)break;
    furnBound(it);
  }
}
// écart entre le meuble et le mur le plus proche (négatif : il le chevauche)
function furnWallGap(it,lim=0.07){
  const o=it.obj.position;let best=null;
  house.walls.forEach(w=>{
    const dx=w.x2-w.x1,dz=w.z2-w.z1,L=Math.hypot(dx,dz);if(L<0.05)return;
    const ux=dx/L,uz=dz/L,px=o.x-w.x1,pz=o.z-w.z1,u=px*ux+pz*uz,sd=-px*uz+pz*ux;
    if(u<-0.05||u>L+0.05)return;
    const sg=sd>=0?1:-1,nx=-uz*sg,nz=ux*sg,gap=Math.abs(sd)-w.t/2-furnExt(it,nx,nz);
    if(gap>-0.06&&gap<lim&&(!best||Math.abs(gap)<Math.abs(best.gap)))best={gap,nx,nz};
  });
  return best;
}
// pendant le glisser : le meuble se colle contre un mur proche et s'y adosse
function furnSnap(it){
  if(FURN_KINDS[it.f.k].ceil)return;   // les luminaires de plafond ne se collent pas aux murs
  let b=furnWallGap(it);if(!b)return;
  if(FURN_KINDS[it.f.k].wall){
    const tx=-b.nx,tz=-b.nz;
    it.obj.rotation.y=Math.atan2(-tx,-tz);   // dos du meuble toujours tourné vers le mur
  }
  b=furnWallGap(it,0.2);   // la rotation a changé l’étendue : on recolle au mur
  if(b){it.obj.position.x-=b.nx*b.gap;it.obj.position.z-=b.nz*b.gap;}
}
function furnAdd(k,at){
  if(!house.on||!FURN_KINDS[k])return null;
  const K=FURN_KINDS[k];furnPull();
  let x,z;
  if(at){x=at.x;z=at.z;}
  else{
    const t=controls.target;x=t.x;z=t.z;
    if(!house.rooms.some(r=>houseInPoly(x,z,r.pts))){
      const r=house.rooms[0];if(r){x=0;z=0;r.pts.forEach(p=>{x+=p[0];z+=p[1];});x/=r.pts.length;z/=r.pts.length;}
      else{const b=houseBounds();x=(b.x0+b.x1)/2;z=(b.z0+b.z1)/2;}
    }
    for(let i=0;i<30&&house.furn.some(q=>Math.hypot(q.x-x,q.z-z)<0.25);i++){x+=0.3;z+=0.3;}
  }
  const f={id:'f'+(house.seq++),k,n:'',x,z,r:0,w:K.w,d:K.d,h:K.h,c:K.c,c2:K.c2,y:K.y||0,on:true,i:100,lt:0};
  if(K.opts)f.o=cleanOpts(K,null);
  if(K.g==='Escaliers')f.h=Math.min(K.lim[5],Math.max(K.lim[4],Math.round((house.ceil+SLAB)*100)/100));   // monte exactement jusqu'au niveau suivant
  house.furn.push(f);furnSync();
  const it=furnItem(f.id);furnBound(it);
  if(!at&&furnHits(it).length){   // le centre de la vue est occupé : on cherche la place libre la plus proche
    const x0=it.obj.position.x,z0=it.obj.position.z;let ok=false;
    for(let R=0.3;R<=5&&!ok;R+=0.3)for(let a=0;a<16&&!ok;a++){
      it.obj.position.x=x0+R*Math.cos(a*Math.PI/8);it.obj.position.z=z0+R*Math.sin(a*Math.PI/8);furnBound(it);
      if(furnHits(it).length===0&&house.rooms.some(r=>houseInPoly(it.obj.position.x,it.obj.position.z,r.pts)))ok=true;
    }
    if(!ok){it.obj.position.x=x0;it.obj.position.z=z0;furnBound(it);}
  }
  furnClamp(it);furnPull();
  select(it);save();return it;
}
function furnDup(it){
  furnPull();
  const f=Object.assign({},it.f,{id:'f'+(house.seq++),n:it.f.n?it.f.n+' (copie)':'',x:it.f.x+0.4,z:it.f.z+0.4});
  if(it.f.o)f.o=Object.assign({},it.f.o);   // les options ne sont pas partagées avec l'original
  house.furn.push(f);furnSync();const n=furnItem(f.id);furnClamp(n);furnPull();select(n);save();return n;
}
function furnRemove(it){
  if(!it||!it.gen)return;
  furnPull();const i=house.furn.indexOf(it.f);if(i<0)return;
  house.furn.splice(i,1);hiddenIds.delete(it.id);lockedIds.delete(it.id);
  if(selected===it)select(null);
  furnSync();save();
}

// Version du format des plans. Pour changer le format : augmenter PLAN_VERSION et ajouter dans migratePlan
// la conversion des plans de la version précédente (les anciens plans restent ainsi ouvrables).
const PLAN_VERSION=1;
function planError(m){const e=new Error(m);e.plan=true;return e;}
function migratePlan(st){return st;}   // version 1 : rien à convertir
// lit et contrôle un plan (fichier, GitHub, import) avant de l'appliquer ; renvoie {st,name} ou lève une erreur lisible
function readPlan(text){
  let j;try{j=JSON.parse(text);}catch(e){throw planError('Ce fichier est abîmé : il ne peut pas être lu. Essaie une version précédente du plan.');}
  const st=j&&j.state?j.state:j;
  if(!st||typeof st!=='object'||!st.items||typeof st.items!=='object')throw planError('Ce fichier n\u2019est pas un plan du studio.');
  const v=st.v===undefined?1:st.v;
  if(typeof v!=='number'||v>PLAN_VERSION)throw planError('Ce plan a été enregistré avec une version plus récente de l\u2019application. Mets l\u2019application à jour pour l\u2019ouvrir.');
  const h=st.house;
  if(h&&(typeof h!=='object'||['walls','ops','rooms'].some(k=>h[k]!==undefined&&!Array.isArray(h[k]))||(h.levels!==undefined&&(!Array.isArray(h.levels)||h.levels.some(L=>!L||typeof L!=='object'||['walls','ops','rooms','furn'].some(k=>L[k]!==undefined&&!Array.isArray(L[k])))))))throw planError('Ce plan est incomplet ou abîmé (pièces illisibles). Essaie une version précédente.');
  return{st:migratePlan(st),name:j&&j.name};
}
function getState(){
  furnPull();
  const o={v:PLAN_VERSION,bedSpotsOn,bedUp:bedTarget,doorsOpen:Object.fromEntries(openables.map(o=>[o.id,o.target])),view:{cam:camera.position.toArray(),tgt:controls.target.toArray()},ambiance,fanLampOn,spotsOn,spotCount,fanOn,fanSize,pillowSide,colors,floor:floorState,wardColor,entryCup,sofaBack:sofaBackTarget,tableOpen:tableTarget,sofa:sofaSize,table:tableSize,shelf:Object.assign({},shelfSize),cshelf:Object.assign({},cshelf),mirror:Object.assign({},mirror),kwin2:{w:kWin2.w,h:kWin2.h,y:kWin2.y},ward:wardSize,show:showState,removed:[...removed],frozen,kCeilOn,kUnderOn,bathOn,showerType,bathTiles:Object.assign({},bathTiles),bathFloorTiles:Object.assign({},bathFloorTiles),tileTone,dayLevel,bathDoorStyle,sitter:sitterOn,dimsOn,wcCorner,walkRecul:walk.recul,walkH:Math.round(walk.h*100),dim:Object.assign({},dim),hidden:[...hiddenIds],locked:[...lockedIds],items:{}};
  items.forEach(it=>o.items[it.id]={x:it.obj.position.x,z:it.obj.position.z,r:it.obj.rotation.y});
  o.combiSet={on:combiOn,u:combiAt.u,v:combiAt.v,q:combiQ,fs:combiOn==='free'?combiFree:undefined};o.elec=elec;o.house=house;o.fauxCeil=fauxCeil;o.ac={y:ac.y};o.fire=fire;o.fireOn=fireOn;o.arts=arts;o.coffee=ct;
  return JSON.parse(JSON.stringify(o));
}
// Sauvegarde automatique : chaque changement (déplacement, taille, couleur, état, vue) est gardé aussitôt.
let save=function(){
  try{
    localStorage.setItem(KEY,JSON.stringify(getState()));
    const el=document.getElementById('autosave');
    if(el)el.textContent='Agencement sauvegardé automatiquement à '+new Date().toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit',second:'2-digit'});
  }catch(e){
    const el=document.getElementById('autosave');if(el)el.textContent='L\u2019enregistrement automatique n\u2019est pas disponible dans ce navigateur : utilise « Mes plans ».';
  }
}
function syncBedDoorBtns(){if(window.actsReady)renderActs(true);}
function toggleBed(){bedTarget=bedTarget>0.5?0:1;syncBedDoorBtns();save();}
const allDoors=()=>openables.filter(o=>o.id!=='shelfFlap'&&o.id!=='coffeeLift'&&o.id!=='combiDoor'&&o.id!=='tableFold');   // le rabat de la tablette n'est pas une porte
function toggleAllDoors(){const doors=allDoors(),open=doors.every(o=>o.target>0.5)?0:1;doors.forEach(o=>o.target=open);syncBedDoorBtns();save();}
// canapé : en baissant le dossier il recule ou avance pour rester dans la pièce ; en le relevant, il reprend sa place d'origine
// (sauf si on l'a déplacé entre-temps)
let sofaHome=null,sofaLast=null;
function toggleSofaBack(){
  if(sofaBackTarget<0.5){sofaBackTarget=1;if(!sofaHome)sofaHome={x:sofaItem.obj.position.x,z:sofaItem.obj.position.z};}
  else sofaBackTarget=0;
  syncSofaBackBtn();save();
}
applyDefaults();
const DEFAULT_STATE=getState();
// anciens réglages : une seule couleur pour tous les murs de la cuisine (wallKitchen) ou de la salle de bain (wallBath)
function migrateColors(src){
  const c=Object.assign({},src);
  if(c.wallKitchen)['wallKFar','wallKRight','wallKDoor','wallKStudio'].forEach(k=>{if(!c[k])c[k]=c.wallKitchen;});
  if(c.wallBath)['wallBShower','wallBBack','wallBBasin','wallBDoor'].forEach(k=>{if(!c[k])c[k]=c.wallBath;});
  delete c.wallKitchen;delete c.wallBath;return c;
}
function loadInto(s){
  if(!s)return;
  elecLoad(s.elec);
  houseLoad(s.house);
  if(typeof s.wcCorner==='boolean')setWcCorner(s.wcCorner);
  if(s.bedUp===0||s.bedUp===1){bedTarget=bedT=s.bedUp;}
  if(s.doorsOpen===0||s.doorsOpen===1)openables.forEach(o=>{o.target=o.t=s.doorsOpen;});
  else if(s.doorsOpen&&typeof s.doorsOpen==='object')openables.forEach(o=>{const v=s.doorsOpen[o.id];if(v===0||v===1)o.target=o.t=v;});
  if(s.view&&Array.isArray(s.view.cam)&&Array.isArray(s.view.tgt)){camera.position.fromArray(s.view.cam);controls.target.fromArray(s.view.tgt);controls.update();}
  if(s&&s.ward&&s.ward.w){Object.assign(wardSize,s.ward);buildWardrobe();wardInfo();}
  if(s&&s.sofa&&s.sofa.w){Object.assign(sofaSize,s.sofa);buildSofa();sofaInfo();}
  if(s&&s.table&&s.table.w){Object.assign(tableSize,s.table);buildTable();tableInfo();}
  if(s&&s.shelf&&s.shelf.w){shelfSize.w=Math.min(2,Math.max(0.3,+s.shelf.w));shelfSize.d=Math.min(0.8,Math.max(0.2,+s.shelf.d||0.6));shelfSize.y=typeof s.shelf.y==='number'?Math.min(2.2,Math.max(0.4,s.shelf.y)):0.86;shelfSize.f=typeof s.shelf.f==='number'?Math.min(0.7,Math.max(0,s.shelf.f)):0.30;shelfItem.w=shelfSize.w;shelfItem.d=shelfSize.d;buildShelf();shelfInfo();syncShelfInputs();}
  if(s&&s.cshelf&&s.cshelf.w){cshelf.w=Math.min(1,Math.max(0.3,+s.cshelf.w));cshelf.d=Math.min(0.5,Math.max(0.15,+s.cshelf.d||0.3));cshelf.h=Math.min(2.2,Math.max(0.6,+s.cshelf.h||1.8));cshelf.n=Math.min(8,Math.max(2,Math.round(+s.cshelf.n||5)));cshelf.back=s.cshelf.back!==false;cshelf.side=!!s.cshelf.side;cshelf.turn=!!s.cshelf.turn;cshelfItem.w=cshelf.w;cshelfItem.d=cshelf.d;buildCShelf();cshelfInfo();syncCShelfInputs();}
  if(s&&s.combiSet&&typeof s.combiSet==='object'){
    const fs=s.combiSet.fs;
    if(s.combiSet.on==='free'&&fs&&COMBI_SUPPORTS.some(d=>d.id===fs.sid)&&isFinite(fs.lx)&&isFinite(fs.lz)){combiOn='free';combiFree={sid:fs.sid,lx:+fs.lx,lz:+fs.lz,lr:+fs.lr||0};}
    else combiOn=s.combiSet.on==='counter'?'counter':'cshelf';
    if(isFinite(s.combiSet.u)&&isFinite(s.combiSet.v))combiAt={u:+s.combiSet.u,v:+s.combiSet.v};
    combiQ=[0,1,2,3].includes(s.combiSet.q)?s.combiSet.q:0;
  }else if(s){combiOn=COMBI_DEF_ON;combiAt=Object.assign({},COMBI_DEF);combiQ=0;fitShelfForCombi();}   // plan d'avant le multicuiseur : il arrive sur l'étagère d'angle
  if(s&&s.mirror&&s.mirror.w){mirror.w=Math.min(1.5,Math.max(0.2,+s.mirror.w));mirror.h=Math.min(1.5,Math.max(0.2,+s.mirror.h||0.6));mirror.y=Math.min(H-0.05-mirror.h,Math.max(0.4,+s.mirror.y||1.1));mirrorItem.d=mirror.w;buildMirror();mirrorInfo();syncMirrorInputs();}
  if(s&&s.kwin2&&s.kwin2.w){kWin2.w=Math.min(0.8,Math.max(0.2,+s.kwin2.w));kWin2.h=Math.min(0.65,Math.max(0.2,+s.kwin2.h||0.35));kWin2.y=Math.min(H-0.05-kWin2.h,Math.max(0.95,+s.kwin2.y||1.60));buildKitchenRight();syncKWin2Inputs();}
  if(s&&s.tableOpen===0){tableTarget=0;tableT=0;}
  if(s&&s.show){
    Object.assign(showState,s.show);
    if(!('bath' in s.show))showState.bath=s.show.kitchen!==false;   // anciens plans : la salle de bain suivait la cuisine
    if('art' in s.show){['art1','art2','art3'].forEach(k=>{if(!(k in s.show))showState[k]=s.show.art;});}   // ancien réglage commun aux 3 tableaux
    delete showState.art;
  }
  if(s&&Array.isArray(s.removed)){removed.clear();s.removed.forEach(id=>removed.add(id));}
  if(s&&Array.isArray(s.hidden)){hiddenIds.clear();s.hidden.forEach(id=>hiddenIds.add(String(id)));}
  if(s&&Array.isArray(s.locked)){lockedIds.clear();s.locked.forEach(id=>lockedIds.add(String(id)));}
  if(s&&typeof s.frozen==='boolean')frozen=s.frozen;
  if(s&&s.fire&&s.fire.w){fire.w=Math.min(1.8,Math.max(0.5,+s.fire.w));fire.h=Math.min(1,Math.max(0.3,+s.fire.h||0.5));fire.y=Math.min(H-0.1-fire.h,Math.max(0,+s.fire.y||0));buildFire();fireInfo();syncFireInputs();}
  if(s&&s.coffee&&s.coffee.w){ct.w=Math.min(1.6,Math.max(0.6,+s.coffee.w));ct.d=Math.min(0.9,Math.max(0.4,+s.coffee.d||0.6));ct.h=Math.min(0.55,Math.max(0.35,+s.coffee.h||0.45));ct.hh=Math.min(0.76,Math.max(0.6,+s.coffee.hh||0.72));buildCoffee();coffeeInfo();syncCoffeeInputs();}
  if(s&&typeof s.fireOn==='boolean'){fireOn=s.fireOn;applyFire();}
  if(s&&Array.isArray(s.arts))s.arts.forEach((a,i)=>{if(arts[i]&&a&&a.w){arts[i].w=Math.min(2,Math.max(0.2,+a.w));arts[i].h=Math.min(2,Math.max(0.2,+a.h||0.5));arts[i].y=Math.min(H-0.05-arts[i].h,Math.max(0.3,+a.y||1.2));artInfo(i);}});
  if(s&&s.ac&&typeof s.ac.y==='number'){ac.y=Math.min(2.70,Math.max(1.50,s.ac.y));buildAC();acInfo();syncAcInputs();}
  if(s&&s.fauxCeil){
    ['studio','kitchen','bath'].forEach(k=>{const f=s.fauxCeil[k];if(f){fauxCeil[k].on=!!f.on;if(typeof f.h==='number')setFauxH(k,f.h*100);}});
    fauxCeil.bedBox=!!s.fauxCeil.bedBox;
  }
  if(s&&typeof s.kCeilOn==='boolean')kCeilOn=s.kCeilOn;
  if(s&&typeof s.kUnderOn==='boolean')kUnderOn=s.kUnderOn;
  if(s&&typeof s.bathOn==='boolean')bathOn=s.bathOn;
  if(s&&['one','two','swing','swing2'].includes(s.showerType))showerType=s.showerType;
  if(s&&s.bathTiles)Object.keys(bathTiles).forEach(k=>{bathTiles[k]=!!s.bathTiles[k];});
  if(s&&s.bathFloorTiles)Object.keys(bathFloorTiles).forEach(k=>{bathFloorTiles[k]=!!s.bathFloorTiles[k];});
  if(s&&typeof s.tileTone==='number')tileTone=Math.max(-50,Math.min(50,s.tileTone));
  if(s&&typeof s.dayLevel==='number')dayLevel=Math.max(5,Math.min(160,s.dayLevel));
  if(s&&typeof s.walkH==='number')setWalkHeight(s.walkH);
  if(s&&typeof s.walkRecul==='number')setWalkRecul(s.walkRecul);
  if(s&&typeof s.sitter==='boolean')sitterOn=s.sitter;
  if(s&&['paint','wood','glass'].includes(s.bathDoorStyle))bathDoorStyle=s.bathDoorStyle;
  if(s&&typeof s.dimsOn==='boolean')dimsOn=s.dimsOn;
  if(s&&s.dim)Object.keys(dim).forEach(k=>{const v=+s.dim[k];if(v>=5&&v<=100)dim[k]=v;});
  if(s&&s.entryCup)entryCup=true;
  if(s&&s.floor&&s.floor.color)Object.assign(floorState,s.floor);
  if(s&&s.wardColor)wardColor=s.wardColor;
  if(s&&s.colors){const c=migrateColors(s.colors);Object.keys(c).forEach(k=>{if(k in colors)colors[k]=c[k];});}   // clés inconnues ignorées
  if(s&&(s.pillowSide===1||s.pillowSide===-1))pillowSide=s.pillowSide;
  if(s&&typeof s.spotsOn==='boolean')spotsOn=s.spotsOn;
  if(s&&[4,6,8].includes(s.spotCount))spotCount=s.spotCount;
  if(s&&typeof s.fanOn==='boolean')fanOn=s.fanOn;
  if(s&&typeof s.fanLampOn==='boolean')fanLampOn=s.fanLampOn;
  if(s&&typeof s.bedSpotsOn==='boolean')bedSpotsOn=s.bedSpotsOn;
  if(s&&['jour','soir','nuit'].includes(s.ambiance))ambiance=s.ambiance;
  if(s&&s.fanSize&&s.fanSize.d){fanSize.d=s.fanSize.d;buildFan();fanItem.w=fanItem.d=fanSize.d;}
  if(s&&s.items){
    items.forEach(it=>{const p=s.items[it.id];if(p){it.obj.position.set(p.x,0,p.z);it.obj.rotation.y=p.r;}});
    items.forEach(it=>{if(it.wallSnap)snapWall(it);});
    [kitchenItem,wcItem,basinItem,washerItem,shelfItem,showerColItem,cshelfItem,mirrorItem,acItem].forEach(clampItem);   // la cuisine et la salle de bain ont pu changer depuis l'enregistrement
    if(s.tableOpen===0){tableTarget=0;tableT=0;}
    if(s.sofaBack===1){sofaBackTarget=1;sofaBackT=1;sofaBack.rotation.x=-Math.PI/2;clampItem(sofaItem);}
  }
}
try{loadInto(JSON.parse(localStorage.getItem(KEY)||'null'));}catch(e){}

applyShow();syncFreeze();
applySitter();syncDimsBtn();applyBathDoorStyle();applyFloor();applyWardColor();Object.keys(colors).forEach(applyColor);applyPillows();buildSpots();applyFan();
document.getElementById('spotBtn').addEventListener('click',()=>{spotsOn=!spotsOn;applySpots();save();});
document.getElementById('spotCountBtn').addEventListener('click',()=>{spotCount=spotCount===4?6:spotCount===6?8:4;buildSpots();save();});
document.getElementById('fanBtn').addEventListener('click',()=>{fanOn=!fanOn;applyFan();save();});
document.getElementById('fanLampBtn').addEventListener('click',()=>{fanLampOn=!fanLampOn;applyFanLamp();save();});
document.getElementById('bedSpotBtn').addEventListener('click',()=>{bedSpotsOn=!bedSpotsOn;applyBedSpots();save();});
document.getElementById('kCeilBtn').addEventListener('click',()=>{kCeilOn=!kCeilOn;applyKitchenLights();save();});
document.getElementById('kUnderBtn').addEventListener('click',()=>{kUnderOn=!kUnderOn;applyKitchenLights();save();});
document.getElementById('bathBtn').addEventListener('click',()=>{bathOn=!bathOn;applyKitchenLights();save();});
applyKitchenLights();syncDims();applyShowerType();applyBathTiles();applyBathFloorTiles();applyTileTone();
applyBedSpots();
document.querySelectorAll('[data-amb]').forEach(b=>b.addEventListener('click',()=>{ambiance=b.dataset.amb;applyAmbiance();save();}));
document.getElementById('dayLevel').addEventListener('input',e=>{dayLevel=Math.max(5,Math.min(160,+e.target.value||100));applyAmbiance();});
document.getElementById('dayLevel').addEventListener('change',()=>save());
applyFanLamp();applyAmbiance();
const fanIn=document.getElementById('fanD');fanIn.value=Math.round(fanSize.d*100);
fanIn.addEventListener('change',()=>{
  let v=parseFloat(fanIn.value);if(isNaN(v))v=fanSize.d*100;v=Math.min(132,Math.max(76,v));fanIn.value=Math.round(v);
  fanSize.d=v/100;fanItem.w=fanItem.d=fanSize.d;buildFan();clampItem(fanItem);
  if(selected===fanItem){selBox.setFromObject(fan);showSel(fanItem);}
  save();
});
applyEntry();
document.getElementById('entryBtn').addEventListener('click',()=>{
  entryCup=!entryCup;applyEntry();
  if(selected&&selected.wallSnap)showSel(selected);
  save();
});
