/* ---------- Plan électrique 2D (vue de dessus, éditable, imprimable) ---------- */
const ELEC_TYPES={
  socket:{n:'Prise 2P+T 16 A',h:0.30},
  socket20:{n:'Prise 20 A (plan de travail, spécialisée)',h:1.10},
  light:{n:'Point lumineux (plafond)',h:2.50},
  spot:{n:'Spot encastré',h:2.50},
  wall:{n:'Applique murale',h:1.80},
  app:{n:'Appareil (alimentation dédiée)',h:0.50},
  rj45:{n:'Prise RJ45 / TV',h:0.30},
  sw1:{n:'Interrupteur simple allumage',h:1.10},
  sw2:{n:'Interrupteur va-et-vient',h:1.10},
  bp:{n:'Bouton poussoir',h:1.10},
  var:{n:'Variateur',h:1.10},
  daaf:{n:'Détecteur de fumée (DAAF)',h:2.50},
};
// libellés courts de la palette, rangés par famille
const ELEC_GROUPS=[
  ['Prises',[['socket','Prise 2P+T'],['socket20','Prise 20 A'],['rj45','RJ45 / TV']]],
  ['Commandes',[['sw1','Interrupteur'],['sw2','Va-et-vient'],['bp','Poussoir'],['var','Variateur']]],
  ['Éclairage',[['light','Plafonnier'],['spot','Spot'],['wall','Applique']]],
  ['Autres',[['daaf','Détecteur fumée'],['app','Appareil dédié']]],
];
// Équipements dessinés à leur taille réelle sur le plan (largeur w × profondeur d, en m ; h = hauteur de l'alimentation)
const ELEC_EQUIP={
  cumulus:{n:'Cumulus (chauffe-eau)',w:0.20,d:0.20,h:1.80,round:1},
  plaque:{n:'Plaque de cuisson',w:0.20,d:0.20,h:0.90},
  four:{n:'Four',w:0.20,d:0.20,h:0.90},
  hotte:{n:'Hotte',w:0.20,d:0.20,h:1.90},
  frigo:{n:'Réfrigérateur',w:0.20,d:0.20,h:0.30},
  lvaisselle:{n:'Lave-vaisselle',w:0.20,d:0.20,h:0.30},
  micro:{n:'Micro-ondes',w:0.20,d:0.20,h:1.20},
  radiateur:{n:'Radiateur / sèche-serviettes',w:0.30,d:0.10,h:0.30},
  vmc:{n:'VMC / extracteur',w:0.20,d:0.20,h:2.30,round:1},
  box:{n:'Box internet / baie',w:0.20,d:0.20,h:1.20},
  tv:{n:'Télévision',w:0.30,d:0.08,h:0.90},
  tableau:{n:'Tableau électrique',w:0.40,d:0.15,h:1.60},
  libre:{n:'Élément libre',w:0.20,d:0.20,h:0.50}
};
const elec={pts:[]};
let elecUid=1;
const elecId=()=>'e'+(elecUid++)+Math.random().toString(36).slice(2,5);
function elecLoad(s){
  elec.pts=[];
  if(s&&typeof s==='object'){
    if(Array.isArray(s.pts))elec.pts=s.pts.filter(p=>(ELEC_TYPES[p.t]||p.t==='equip'||p.t==='note')&&isFinite(p.x)&&isFinite(p.z)).map(p=>{
      const o={id:String(p.id||elecId()),t:p.t,x:+p.x,z:+p.z,h:isFinite(p.h)?+p.h:(ELEC_TYPES[p.t]?ELEC_TYPES[p.t].h:0.5),n:String(p.n||'')};
      if(isFinite(p.r))o.r=+p.r;if(p.ra===false)o.ra=false;if(p.fi)o.fi=String(p.fi).slice(0,60);
      if(p.t==='note'){o.s=isFinite(p.s)&&p.s>0?+p.s:0.09;o.r=isFinite(p.r)?+p.r:0;o.n=String(p.n||'').slice(0,500);}
      if(p.t==='equip'){o.k=String(p.k||'libre');o.w=isFinite(p.w)&&p.w>0?+p.w:0.5;o.d=isFinite(p.d)&&p.d>0?+p.d:0.5;o.r=isFinite(p.r)?+p.r:0;if(p.round)o.round=1;}
      return o;
    });
  }
  if(typeof elecRender==='function')elecRender();
}
function elecSave(){try{save();}catch(e){}}

(function(){
const NS='http://www.w3.org/2000/svg';
const st={tool:'select',sel:null,view:null,snap:true,items:true};
const ce=(tag,attrs,parent,txt)=>{const e=document.createElementNS(NS,tag);for(const k in attrs)e.setAttribute(k,attrs[k]);if(txt!=null)e.textContent=txt;if(parent)parent.appendChild(e);return e;};
const he=(tag,attrs,parent,txt)=>{const e=document.createElement(tag);for(const k in attrs){if(k==='class')e.className=attrs[k];else e.setAttribute(k,attrs[k]);}if(txt!=null)e.textContent=txt;if(parent)parent.appendChild(e);return e;};
const fm=v=>String(Math.round(v*100)/100).replace('.',',');

const css=document.createElement('style');css.textContent=`
#elecOv{position:fixed;inset:0;z-index:900;background:#e9edee;color:#1f2a2e;display:none;flex-direction:column;font:14px/1.35 system-ui,Segoe UI,sans-serif}
#elecOv.on{display:flex}
#elecOv button,#elecOv select,#elecOv input{font:inherit;color:inherit}
#elecOv .eh{display:flex;align-items:center;gap:8px;padding:8px 12px;background:#fff;border-bottom:1px solid #c4cdd1;flex-wrap:wrap}
#elecOv .eh h2{margin:0 12px 0 0;font-size:16px}
#elecOv .eb{display:flex;flex:1;min-height:0}
#elecOv .tools{width:210px;overflow:auto;padding:8px;background:#fff;border-right:1px solid #c4cdd1;display:flex;flex-direction:column;gap:4px}
#elecOv .side{width:300px;overflow:auto;padding:8px;background:#fff;border-left:1px solid #c4cdd1}
#elecOv .tb{display:flex;align-items:center;gap:8px;text-align:left;padding:6px 8px;border:1px solid #c4cdd1;background:#f6f8f8;border-radius:8px;cursor:pointer}
#elecOv .tb[aria-pressed=true]{background:#2f6f73;color:#fff;border-color:#2f6f73}
#elecOv .tb svg{width:26px;height:26px;flex:none;background:#fff;border-radius:5px}
#elecOv .hb{padding:6px 12px;border:1px solid #c4cdd1;background:#f6f8f8;border-radius:8px;cursor:pointer}
#elecOv .hb.pri{background:#2f6f73;color:#fff;border-color:#2f6f73}
#elecOv .cv{flex:1;min-width:0;position:relative;background:#cfd6d8}
#elecOv svg.plan{width:100%;height:100%;display:block;touch-action:none;user-select:none}
#elecOv h3{margin:12px 0 6px;font-size:13px;text-transform:uppercase;letter-spacing:.04em;color:#56666c}
#elecOv .crow{display:grid;grid-template-columns:20px 1fr;gap:6px;align-items:center;padding:6px;border:1px solid #c4cdd1;border-radius:8px;margin-bottom:6px}
#elecOv .crow.act{border-color:#2f6f73;box-shadow:0 0 0 2px #2f6f7355}
#elecOv .crow .f{grid-column:1/3;display:grid;grid-template-columns:1fr 1fr;gap:4px}
#elecOv .crow input[type=text]{width:100%}
#elecOv .crow input[type=color]{width:20px;height:20px;padding:0;border:0;background:none}
#elecOv input[type=text],#elecOv input[type=number],#elecOv select{padding:4px 6px;border:1px solid #c4cdd1;border-radius:6px;background:#fff;min-width:0;width:100%}
#elecOv label.l{display:block;margin:6px 0 2px;font-size:12px;color:#56666c}
#elecOv .hint{font-size:12px;color:#56666c;margin:6px 0}
#elecOv .tools{width:236px}
#elecOv .grid{display:grid;grid-template-columns:1fr 1fr;gap:6px}
#elecOv .tile{display:flex;flex-direction:column;align-items:center;gap:3px;padding:6px 4px;border:1px solid #c4cdd1;background:#f6f8f8;border-radius:8px;cursor:pointer;font-size:12px;line-height:1.15;text-align:center}
#elecOv .tile svg{width:34px;height:34px;background:#fff;border-radius:6px}
#elecOv .tile:hover{background:#eef3f3}
#elecOv .tile[aria-pressed=true]{background:#2f6f73;color:#fff;border-color:#2f6f73}
#elecOv .tools h3{margin:10px 0 4px}
#elecOv .tools select{margin-top:2px}
#elecOv .pop{position:relative}
#elecOv .popm{position:absolute;top:calc(100% + 4px);left:0;z-index:5;min-width:220px;background:#fff;border:1px solid #c4cdd1;border-radius:8px;box-shadow:0 6px 20px rgba(0,0,0,.18);padding:4px;display:none}
#elecOv .popm.on{display:block}
#elecOv .popm button,#elecOv .ectx button{display:block;width:100%;text-align:left;padding:7px 10px;border:0;background:none;border-radius:5px;cursor:pointer}
#elecOv .popm button:hover,#elecOv .ectx button:hover{background:#eef3f3}
#elecOv .ectx{position:fixed;z-index:950;min-width:210px;background:#fff;border:1px solid #c4cdd1;border-radius:8px;box-shadow:0 6px 20px rgba(0,0,0,.22);padding:4px;color:#1f2a2e}
#elecOv .ectx .mh{margin:0;padding:5px 10px 3px;font-size:11px;font-weight:600;text-transform:uppercase;letter-spacing:.04em;color:#56666c}
#elecOv .ectx hr{border:0;border-top:1px solid #dde3e5;margin:4px 2px}
#elecOv .ectx button.danger{color:#b3261e}
#elecOv .legend{display:flex;flex-wrap:wrap;gap:3px 14px;margin-top:2mm;font-size:10px}
#elecOv .legend span{display:inline-flex;align-items:center;gap:4px}
#elecOv .legend svg{width:6mm;height:6mm}
#elecOv .sheet{display:none}
@media print{
  @page{size:A4 landscape;margin:10mm}
  body.elec-print>*:not(#elecOv){display:none!important}
  body.elec-print{overflow:visible!important;background:#fff!important}
  #elecOv{position:static;display:block!important;background:#fff}
  #elecOv .eh,#elecOv .tools,#elecOv .side,#elecOv .cv{display:none!important}
  #elecOv .eb{display:block}
  #elecOv .sheet{display:block;color:#000;font-size:11px}
  #elecOv .sheet h1{font-size:18px;margin:0 0 2mm}
  #elecOv .sheet svg.pl{width:100%;height:150mm;display:block;border:1px solid #000}
  #elecOv .sheet .legend svg{border:0}
  #elecOv .sheet table{border-collapse:collapse;margin-top:3mm;width:100%}
  #elecOv .sheet td,#elecOv .sheet th{border:1px solid #666;padding:1.5px 5px;text-align:left}
  #elecOv .sheet .cols{display:grid;grid-template-columns:1fr 1fr;gap:6mm}
  #elecOv .sheet p{margin:2mm 0;font-size:10px}
}`;
document.head.appendChild(css);

const ov=he('div',{id:'elecOv',role:'dialog','aria-label':'Plan électrique 2D'},document.body);
const head=he('div',{class:'eh'},ov);
he('h2',{},head,'Plan électrique 2D');
const mk=(txt,fn,cls)=>{const b=he('button',{class:'hb '+(cls||''),type:'button'},head,txt);b.addEventListener('click',fn);return b;};
const popW=he('div',{class:'pop'},head);
const popB=he('button',{class:'hb',type:'button','aria-haspopup':'menu'},popW,'Options ▾');
const popM=he('div',{class:'popm',role:'menu'},popW);
const closePop=()=>popM.classList.remove('on');
popB.addEventListener('click',e=>{e.stopPropagation();popM.classList.toggle('on');});
document.addEventListener('pointerdown',e=>{if(!popW.contains(e.target))closePop();},true);
const pm=(txt,fn)=>{const b=he('button',{type:'button',role:'menuitem'},popM,txt);b.addEventListener('click',()=>{closePop();fn(b);});return b;};
pm('Ajouter les appareils du studio',()=>autoApps());
pm('Pré-remplir : pièces, meubles et luminaires',()=>autoHouse());
const snapB=pm('Aimantation 5 cm : oui',()=>{st.snap=!st.snap;snapB.textContent='Aimantation 5 cm : '+(st.snap?'oui':'non');});
const itemsB=pm('Meubles : affichés',()=>{st.items=!st.items;itemsB.textContent='Meubles : '+(st.items?'affichés':'masqués');render();});
pm('Recentrer la vue',()=>{fit();});
pm('Tout effacer',()=>{if(!elec.pts.length)return;if(confirm('Effacer tous les éléments du plan électrique ?')){elec.pts=[];st.sel=null;render();elecSave();}});
mk('Imprimer / PDF',()=>doPrint(),'pri');
const sp=he('span',{style:'flex:1'},head);
mk('Fermer',()=>close());
const body=he('div',{class:'eb'},ov);
const tools=he('div',{class:'tools'},body);
const cv=he('div',{class:'cv'},body);
const side=he('div',{class:'side'},body);
const sheet=he('div',{class:'sheet'},body);
const svg=ce('svg',{class:'plan'},cv);
const gMain=ce('g',{},svg);

/* ---- symboles ---- */
// Éléments muraux (prises, appliques) : le dos du symbole est tourné vers le mur le plus proche
const ORI={socket:1,socket20:1,rj45:1,wall:1,sw1:1,sw2:1,bp:1,var:1};
const wallRects=[];
function autoOrient(p,force){
  if(!ORI[p.t]||(p.ra===false&&!force))return;
  let best=null,bd=0.6;
  wallRects.forEach(([x0,x1,z0,z1])=>{
    const cx=Math.min(x1,Math.max(x0,p.x)),cz=Math.min(z1,Math.max(z0,p.z));
    let dx=cx-p.x,dz=cz-p.z,d=Math.hypot(dx,dz);
    if(d<1e-6){   // le point est dans l'épaisseur du mur : le mur est derrière, côté opposé au bord le plus proche
      const e=[[p.x-x0,-1,0],[x1-p.x,1,0],[p.z-z0,0,-1],[z1-p.z,0,1]].sort((a,b)=>a[0]-b[0])[0];
      dx=-e[1];dz=-e[2];d=0;
    }
    if(d<bd){bd=d;best=[dx,dz];}
  });
  if(!best)return;
  const n=Math.hypot(best[0],best[1])||1;
  const a=Math.atan2(-best[0]/n,best[1]/n)*180/Math.PI;
  p.r=((Math.round(a/90)*90)%360+360)%360;
}
function symbol(t,g,col,rot){
  const ct=rot?{transform:`rotate(${-rot})`}:{};
  const w=0.012,lw=w*1.5;
  const base=(h)=>ce('path',{d:'M-.11 0H.11',stroke:col,'stroke-width':lw},h||g);
  const semi=(r,fill)=>ce('path',{d:`M${-r} 0A${r} ${r} 0 0 1 ${r} 0Z`,fill:fill||'#fff',stroke:col,'stroke-width':lw},g);
  const txt=(s,x,y,fs)=>ce('text',Object.assign({x,y,'text-anchor':'middle','font-size':fs||.06,fill:col,'font-weight':700},ct),g,s);
  // inverseur : pastille, tige à 45° et traits (1 trait = simple allumage, 2 = va-et-vient)
  const sw=(ticks)=>{
    ce('circle',{cx:0,cy:-.03,r:.04,fill:'#fff',stroke:col,'stroke-width':lw},g);
    ce('path',{d:'M.028 -.058L.115 -.145',stroke:col,'stroke-width':lw,fill:'none'},g);
    for(let i=0;i<ticks;i++){const px=.115-i*.032,py=-.145+i*.032;ce('path',{d:`M${px-.017} ${py-.017}L${px+.017} ${py+.017}`,stroke:col,'stroke-width':lw},g);}
  };
  if(t==='socket'){   // prise de courant 2P+T : demi-cercle sur le mur, trait de terre vers l'intérieur
    semi(.08);base();ce('path',{d:'M0 0V-.08',stroke:col,'stroke-width':lw},g);
  }
  else if(t==='socket20'){   // prise spécialisée 20 A : même symbole, demi-cercle plein
    semi(.08,col);base();ce('path',{d:'M0 0V-.08',stroke:'#fff','stroke-width':lw},g);txt('20 A',0,-.115,.055);
  }
  else if(t==='rj45'){   // prise de communication (RJ45 / TV) : triangle sur le mur
    ce('path',{d:'M-.075 0L0 -.13L.075 0Z',fill:'#fff',stroke:col,'stroke-width':lw},g);base();
  }
  else if(t==='light'){   // point lumineux : cercle barré d'une croix
    ce('circle',{r:.1,fill:'#fff',stroke:col,'stroke-width':lw},g);ce('path',{d:'M-.07 -.07L.07 .07M.07 -.07L-.07 .07',stroke:col,'stroke-width':lw},g);
  }
  else if(t==='spot'){   // spot encastré : cercle et point, rayons
    ce('circle',{r:.055,fill:'#fff',stroke:col,'stroke-width':lw},g);ce('circle',{r:.02,fill:col},g);
    ce('path',{d:'M0 -.075V-.105M0 .075V.105M-.075 0H-.105M.075 0H.105',stroke:col,'stroke-width':lw},g);
  }
  else if(t==='wall'){   // applique : demi-cercle croisé sur le mur
    semi(.09);base();ce('path',{d:'M-.064 -.064L.064 -.002M.064 -.064L-.064 -.002',stroke:col,'stroke-width':lw*.8},g);
  }
  else if(t==='sw1')sw(1);
  else if(t==='sw2')sw(2);
  else if(t==='bp'){   // bouton poussoir : pastille cerclée
    ce('circle',{r:.06,fill:'#fff',stroke:col,'stroke-width':lw},g);ce('circle',{r:.03,fill:col},g);txt('BP',0,-.095,.05);
  }
  else if(t==='var'){   // variateur : inverseur et flèche
    sw(1);ce('path',{d:'M-.06 .03L.03 -.08M.03 -.08L.0 -.065M.03 -.08L.035 -.045',stroke:col,'stroke-width':lw*.8,fill:'none'},g);
  }
  else if(t==='daaf'){   // détecteur de fumée
    ce('circle',{r:.09,fill:'#fff',stroke:col,'stroke-width':lw},g);ce('circle',{r:.05,fill:'none',stroke:col,'stroke-width':w*.8,'stroke-dasharray':'.03 .02'},g);txt('D',0,.02,.07);
  }
  else if(t==='app'){ce('rect',{x:-.1,y:-.1,width:.2,height:.2,rx:.02,fill:'#fff',stroke:col,'stroke-width':w*1.6},g);ce('path',{d:'M.02 -.08L-.05 .01H0L-.02 .08L.05 -.02H0Z',fill:col},g);}
}
function iconSvg(t,parent){
  const sv=document.createElementNS(NS,'svg');sv.setAttribute('viewBox','-.17 -.2 .34 .34');parent.appendChild(sv);
  symbol(t,ce('g',{},sv),colOf({t}));return sv;
}
const KCOL={socket:'#2f6f9f',socket20:'#2f6f9f',rj45:'#2f6f9f',sw1:'#6b4fa3',sw2:'#6b4fa3',bp:'#6b4fa3',var:'#6b4fa3',daaf:'#c0392b',light:'#d98a00',spot:'#d98a00',wall:'#d98a00',app:'#1f9d6b',equip:'#1f9d6b'};   // prises en bleu, luminaires en orange, appareils en vert
const colOf=p=>KCOL[p.t]||'#555';

/* ---- décor : murs, ouvertures, meubles (en mètres ; x vers la droite, z vers le bas) ---- */
// plan personnalisé : sols, murs et ouvertures viennent des pièces dessinées
function drawHouseBg(g){
  wallRects.length=0;
  ce('rect',{x:-60,y:-60,width:220,height:220,fill:'#fff'},g);
  house.rooms.forEach(r=>ce('polygon',{points:r.pts.map(p=>p.join(',')).join(' '),fill:'#f4f1ea',stroke:'none'},g));
  furnPull();
  house.furn.forEach(q=>{   // mobilier : contour clair, dos en trait épais
    const gg=ce('g',{transform:`translate(${q.x} ${q.z}) rotate(${-q.r*180/Math.PI})`},g);
    ce('rect',{x:-q.w/2,y:-q.d/2,width:q.w,height:q.d,fill:'#fff',stroke:'#aab3b7','stroke-width':0.012,rx:0.02},gg);
    ce('line',{x1:-q.w/2,y1:-q.d/2,x2:q.w/2,y2:-q.d/2,stroke:'#8d979b','stroke-width':0.03},gg);
  });
  house.walls.forEach(w=>{
    const dx=w.x2-w.x1,dz=w.z2-w.z1,L=Math.hypot(dx,dz);if(L<0.02)return;
    const e=w.t/2,ux=dx/L,uz=dz/L,nx=-uz*e,nz=ux*e,ax=w.x1-ux*e,az=w.z1-uz*e,bx=w.x2+ux*e,bz=w.z2+uz*e;
    ce('polygon',{points:[[ax+nx,az+nz],[bx+nx,bz+nz],[bx-nx,bz-nz],[ax-nx,az-nz]].map(p=>p.join(',')).join(' '),fill:'#222',stroke:'#222','stroke-width':0.024},g);
    if(Math.abs(dz)<1e-6)wallRects.push([Math.min(w.x1,w.x2),Math.max(w.x1,w.x2),w.z1-w.t/2,w.z1+w.t/2]);
    else if(Math.abs(dx)<1e-6)wallRects.push([w.x1-w.t/2,w.x1+w.t/2,Math.min(w.z1,w.z2),Math.max(w.z1,w.z2)]);
  });
  house.walls.forEach(w=>{   // remplissage par-dessus les contours : les angles sont propres
    const dx=w.x2-w.x1,dz=w.z2-w.z1,L=Math.hypot(dx,dz);if(L<0.02)return;
    const e=w.t/2,ux=dx/L,uz=dz/L,nx=-uz*e,nz=ux*e,ax=w.x1-ux*e,az=w.z1-uz*e,bx=w.x2+ux*e,bz=w.z2+uz*e;
    ce('polygon',{points:[[ax+nx,az+nz],[bx+nx,bz+nz],[bx-nx,bz-nz],[ax-nx,az-nz]].map(p=>p.join(',')).join(' '),fill:'#8d979b',stroke:'none'},g);
  });
  house.ops.forEach(o=>{
    const w=house.walls.find(q=>q.id===o.w);if(!w)return;
    const ang=Math.atan2(w.z2-w.z1,w.x2-w.x1)*180/Math.PI,a=o.d-o.ow/2,b=o.d+o.ow/2;
    const gg=ce('g',{transform:`translate(${w.x1} ${w.z1}) rotate(${ang})`},g);
    ce('rect',{x:a,y:-w.t/2-0.005,width:o.ow,height:w.t+0.01,fill:'#fff'},gg);
    if(o.k==='door'){const s=o.fl?-1:1,hx=o.hg?b:a,ox=o.hg?a:b,sw=((s>0)===!o.hg)?0:1;ce('line',{x1:hx,y1:0,x2:hx,y2:s*o.ow,stroke:'#a07a45','stroke-width':0.012},gg);ce('path',{d:`M${hx} ${s*o.ow}A${o.ow} ${o.ow} 0 0 ${sw} ${ox} 0`,fill:'none',stroke:'#a07a45','stroke-width':0.008,'stroke-dasharray':'0.03 0.03'},gg);}
    else[-w.t/3,0,w.t/3].forEach(y=>ce('line',{x1:a,y1:y,x2:b,y2:y,stroke:'#6fa8c9','stroke-width':0.012},gg));
  });
  house.rooms.forEach(r=>{
    let cx=0,cz=0;r.pts.forEach(p=>{cx+=p[0];cz+=p[1];});cx/=r.pts.length;cz/=r.pts.length;
    ce('text',{x:cx,y:cz,'font-size':0.13,fill:'#999','text-anchor':'middle','pointer-events':'none'},g,r.n);
  });
}
function drawBackground(g,opts){
  if(house.on){drawHouseBg(g);return;}
  wallRects.length=0;
  const R=(x0,x1,z0,z1,att,par)=>ce('rect',Object.assign({x:Math.min(x0,x1),y:Math.min(z0,z1),width:Math.abs(x1-x0),height:Math.abs(z1-z0)},att),par||g);
  ce('rect',{x:-12,y:-8,width:28,height:28,fill:'#fff'},g);
  // sol des pièces
  const floorA={fill:'#f4f1ea',stroke:'none'};
  R(0,W,0,D,floorA);R(KX1,KX0,KZ0,KZ1,floorA);R(SBX0,SBX1,SBZ0,SBZ1,{fill:'#eaf1f3',stroke:'none'});
  R(KX1-NICHED,KX1,NICHEZ0,NICHEZ1,floorA);
  // murs
  const wa={fill:'#8d979b',stroke:'#222','stroke-width':0.012};
  const wl=(x0,x1,z0,z1)=>{wallRects.push([Math.min(x0,x1),Math.max(x0,x1),Math.min(z0,z1),Math.max(z0,z1)]);return R(x0,x1,z0,z1,wa);};
  wl(-TL,0,-T,0.48);wl(-TL,0,1.48,2.64);wl(-TL,0,3.64,D+T);   // façade (entre les portes-fenêtres)
  wl(0,W,-T,0);wl(W,W+T,-T,D+T);                                // fond et droite
  wl(0,doorX0,D,D+T);wl(doorX1,W,D,D+T);wl(0.77,1.89,D,D+T);      // mur de l'entrée (la niche de l'armoire est dessinée en meuble)
  wl(KX1-KFT,KX1,KZ0-KT,WINZ0);wl(KX1-KFT,KX1,WINZ1,KZ1+KT);      // mur du fond de la cuisine
  wl(KX1-KFT,KX0,KZ0-KT,KZ0);                                      // mur du haut de la cuisine
  wl(KX1,BDX0,KZ1,KZ1+KT);wl(BDX1,KX0,KZ1,KZ1+KT);                 // cuisine / salle de bain
  wl(SBX0-KT,SBX0,SBZ0,SBZ1+KT);wl(SBX1,SBX1+KT,KZ1,SBZ1+KT);wl(SBX0-KT,SBX1+KT,SBZ1,SBZ1+KT);
  // renfoncement du lave-linge : fond du mur (creux)
  R(KX1-NICHED,KX1,NICHEZ0,NICHEZ1,{fill:'#f4f1ea',stroke:'#222','stroke-width':0.012});
  // ouvertures : fenêtres et portes-fenêtres (double trait) ; porte de la salle de bain ; porte d'entrée
  const line=(x0,z0,x1,z1,sw,col)=>ce('line',{x1:x0,y1:z0,x2:x1,y2:z1,stroke:col||'#222','stroke-width':sw||0.012},g);
  [[0.48,1.48],[2.64,3.64]].forEach(([a,b])=>{line(FX,a,FX,b,0.03,'#6fa8c9');line(-TL,a,-TL,b,0.012);line(0,a,0,b,0.012);});
  line(KX1-0.04,WINZ0,KX1-0.04,WINZ1,0.03,'#6fa8c9');
  const kw=kWin2;line(kw.x-kw.w/2,KZ0-KT/2,kw.x+kw.w/2,KZ0-KT/2,0.03,'#6fa8c9');
  line(BDX0,KZ1+KT/2,BDX1,KZ1+KT/2,0.025,'#a07a45');
  line(doorX0,D+T/2,doorX1,D+T/2,0.04,'#a07a45');
  ce('path',{d:`M${doorX0} ${D} A0.8 0.8 0 0 1 ${doorX1} ${D-0.8}`,fill:'none',stroke:'#a07a45','stroke-width':0.008,'stroke-dasharray':'0.03 0.03'},g);
  // armoire encastrée
  R(0.77,1.89,D,D+0.30,{fill:'#f1e6d3',stroke:'#555','stroke-width':0.01});
  const T0=(x,z,s,txt,extra)=>ce('text',Object.assign({x,y:z,'font-size':s||0.09,fill:'#555','text-anchor':'middle'},extra||{}),g,txt);
  T0(W/2,D/2,0.13,'Salle',{fill:'#999'});
  T0((KX0+KX1)/2,KZ0+0.22,0.1,'Cuisine',{fill:'#999'});
  T0((SBX0+SBX1)/2,SBZ0+0.55,0.1,'Salle de bain',{fill:'#999'});
  T0(1.33,D+0.17,0.065,'Armoire',{});
  T0(doorX0+0.4,D+T+0.11,0.07,"Porte d'entrée");
  T0(FX-0.18,0.98,0.07,'P.-fenêtre',{transform:`rotate(-90 ${FX-0.18} 0.98)`});
  T0(FX-0.18,3.14,0.07,'P.-fenêtre',{transform:`rotate(-90 ${FX-0.18} 3.14)`});
  // cotes générales
  const dim=(x0,z0,x1,z1,txt,vert)=>{line(x0,z0,x1,z1,0.006,'#c0392b');const mx=(x0+x1)/2,mz=(z0+z1)/2;ce('text',{x:mx,y:mz,'font-size':0.085,fill:'#c0392b','text-anchor':'middle',transform:vert?`rotate(-90 ${mx} ${mz}) translate(0 -0.03)`:'translate(0 -0.03)'},g,txt);};
  dim(0,-0.27,W,-0.27,fm(W)+' m');dim(W+0.3,0,W+0.3,D,fm(D)+' m',true);
  dim(KX1,KZ0-0.3,KX0,KZ0-0.3,fm(KD)+' m');
  // meubles
  if(opts&&opts.items===false)return;
  const skip=/^(chair|plant|art|mirror|shelf|cshelf)/;
  items.forEach(it=>{
    if(skip.test(it.id)||removed.has(it.id)||!shown(it.obj))return;
    const o=it.obj,ang=-o.rotation.y*180/Math.PI;
    const gg=ce('g',{transform:`translate(${o.position.x} ${o.position.z}) rotate(${ang})`},g);
    const w=it.w,d=it.d;
    if(it.id==='fan'){ce('circle',{r:w/2,fill:'none',stroke:'#777','stroke-width':0.008,'stroke-dasharray':'0.04 0.03'},gg);return;}
    const ceil=it.id==='bed'&&false;
    const fp=it.wallSnap?[-w/2,w/2,0,d]:footprint(it),fw=fp[1]-fp[0],fd=fp[3]-fp[2],fcz=(fp[2]+fp[3])/2;   // meubles collés au mur (lit, table) : origine sur le mur
    ce('rect',{x:fp[0],y:fp[2],width:fw,height:fd,fill:'#e7e9ea',stroke:'#777','stroke-width':0.008,opacity:0.95},gg);
    const lab=(it.name||'').replace(/ \(.*\)/,'').replace('Grande armoire rustique','Armoire').replace('Table murale rabattable','Table').replace('Lit élévateur','Lit');
    const small=Math.min(fw,fd)<0.16;
    const tx=ce('text',{'font-size':0.06,fill:'#666','text-anchor':'middle',y:fcz+0.02,transform:(fd>fw*1.5&&!small)?`rotate(90 0 ${fcz})`:''},gg,lab);
    tx.setAttribute('pointer-events','none');
  });
}

/* ---- rendu ---- */
function render(){renderPlan();renderTools();renderSide();svg.style.cursor=drag&&drag.mode==='pt'?'grabbing':(st.tool==='select'?'':'crosshair');}
function renderPlan(){
  while(gMain.firstChild)gMain.removeChild(gMain.firstChild);
  drawBackground(gMain,{items:st.items});
  const gP=ce('g',{},gMain);
  elec.pts.forEach(p=>{
    const col=colOf(p);
    if(p.t==='note'){
      const g=ce('g',{transform:`translate(${p.x} ${p.z}) rotate(${p.r||0})`,'data-p':p.id,style:'cursor:'+(st.tool==='select'?'grab':'default')},gP);
      const s=p.s||0.09,lines=String(p.n||'').split('\n');
      const tx=ce('text',{'font-size':s,fill:'#111','text-anchor':'start'},g);
      lines.forEach((ln,i)=>ce('tspan',{x:0,dy:i?s*1.2:0},tx,ln||' '));
      try{
        const bb=tx.getBBox(),pad=0.03;
        const bg=ce('rect',{x:bb.x-pad,y:bb.y-pad,width:bb.width+2*pad,height:bb.height+2*pad,rx:0.015,fill:st.sel===p.id?'#2f6f7322':'transparent'},g);
        if(st.sel===p.id){bg.setAttribute('stroke','#2f6f73');bg.setAttribute('stroke-width','.012');bg.setAttribute('stroke-dasharray','.04 .03');}
        g.insertBefore(bg,tx);
      }catch(e){}
      return;
    }
    if(p.t==='equip'){
      const g=ce('g',{transform:`translate(${p.x} ${p.z}) rotate(${p.r||0})`,'data-p':p.id,style:'cursor:'+(st.tool==='select'?'grab':'default')},gP);
      const eq=ELEC_EQUIP[p.k]||{};
      const rd=eq.round||p.round;
      const sh=rd?'ellipse':'rect';
      const geo=rd?{rx:p.w/2,ry:p.d/2}:{x:-p.w/2,y:-p.d/2,width:p.w,height:p.d,rx:0.015};
      if(st.sel===p.id)ce(sh,Object.assign({},geo,{fill:'none',stroke:'#2f6f73','stroke-width':.05,opacity:.35}),g);
      ce(sh,Object.assign({},geo,{fill:col,'fill-opacity':.14,stroke:col,'stroke-width':.016}),g);
      if(Math.min(p.w,p.d)>=0.15)ce('path',{d:'M.03 -.09L-.04 .01H.01L-.01 .09L.06 -.02H.01Z',fill:col,transform:`scale(${Math.min(1,Math.min(p.w,p.d)/0.2)})`},g);
      const gl=ce('g',{transform:`translate(${p.x} ${p.z})`,'pointer-events':'none'},gP);
      const nm=p.n||eq.n||'Équipement',fs=0.06;
      const vert=p.d>p.w*2.2&&(((p.r||0)%180)===0);   // équipement très allongé : le texte reste lisible
      [nm].forEach((tx,i)=>ce('text',{x:0,y:Math.max(p.w,p.d)/2+fs*1.1,'font-size':i?fs*0.85:fs,'text-anchor':'middle',fill:'#111',stroke:'#fff','stroke-width':.02,'paint-order':'stroke'},gl,tx));
      return;
    }
    const g=ce('g',{transform:`translate(${p.x} ${p.z})`,'data-p':p.id,style:'cursor:'+(st.tool==='select'?'grab':'default')},gP);
    if(st.sel===p.id)ce('circle',{r:.2,fill:'#2f6f7322',stroke:'#2f6f73','stroke-width':.012,'stroke-dasharray':'.04 .03'},g);
    ce('circle',{r:.2,fill:'transparent'},g);
    symbol(p.t,ORI[p.t]?ce('g',{transform:`rotate(${p.r||0})`},g):g,col,ORI[p.t]?(p.r||0):0);
    const lines=[];
    if(p.n)lines.push(p.n);
    lines.forEach((tx,i)=>{const t=ce('text',{x:0,y:.2+i*.075,'font-size':.065,'text-anchor':'middle',fill:'#111',stroke:'#fff','stroke-width':.02,'paint-order':'stroke'},g,tx);t.setAttribute('pointer-events','none');});
  });
}
function renderTools(){
  tools.textContent='';
  const pick=key=>{st.tool=st.tool===key?'select':key;if(st.tool!=='select')st.sel=null;render();};
  const tile=(parent,key,label,icon)=>{
    const b=he('button',{class:'tile',type:'button','aria-pressed':String(st.tool===key),title:(ELEC_TYPES[key]||{}).n||label},parent);
    if(icon)iconSvg(icon,b);
    he('span',{},b,label);
    b.addEventListener('click',()=>pick(key));
  };
  ELEC_GROUPS.forEach(([title,list])=>{
    he('h3',{},tools,title);
    const gr=he('div',{class:'grid'},tools);
    list.forEach(([k,lab])=>tile(gr,k,lab,k));
  });
  he('h3',{},tools,'Appareils');
  const sel=he('select',{'aria-label':'Ajouter un appareil'},tools);
  he('option',{value:''},sel,'Ajouter un appareil…');
  Object.keys(ELEC_EQUIP).forEach(k=>{const o=he('option',{value:'eq:'+k},sel,k==='libre'?'Élément libre (nom, forme, taille)':ELEC_EQUIP[k].n);if(st.tool==='eq:'+k)o.selected=true;});
  sel.addEventListener('change',()=>{if(sel.value){st.tool=sel.value;st.sel=null;render();}});
  he('h3',{},tools,'Texte');
  const nb=he('div',{class:'grid'},tools);
  const nt=he('button',{class:'tile',type:'button','aria-pressed':String(st.tool==='note')},nb);
  nt.innerHTML='<svg viewBox="0 0 24 24" style="background:#fff;border-radius:6px"><path d="M5 6h14M12 6v12M9 18h6" stroke="#2f6f73" stroke-width="1.8" fill="none" stroke-linecap="round"/></svg>';
  he('span',{},nt,'Annotation');
  nt.addEventListener('click',()=>pick('note'));
  he('p',{class:'hint'},tools,st.tool==='select'
    ?'Choisis un symbole puis clique sur le plan pour le poser. Ensuite la main permet de le déplacer. Clic droit sur un élément : modifier, pivoter, supprimer.'
    :'Clique sur le plan pour poser (Maj : en poser plusieurs). Échap : annuler.');
}
function renderSide(){
  side.textContent='';
  const sel=elec.pts.find(p=>p.id===st.sel);
  if(sel&&sel.t==='note'){
    he('h3',{},side,'Annotation');
    he('label',{class:'l'},side,'Texte (Entrée = nouvelle ligne)');
    const ta=he('textarea',{rows:4,maxlength:500,style:'width:100%;padding:4px 6px;border:1px solid #c4cdd1;border-radius:6px;font:inherit;resize:vertical'},side);
    ta.value=sel.n;
    ta.addEventListener('input',()=>{sel.n=ta.value;elecSave();renderPlan();});
    if(st.focusName){st.focusName=false;setTimeout(()=>{ta.focus();ta.select();},0);}
    const row=he('div',{style:'display:grid;grid-template-columns:1fr 1fr;gap:6px'},side);
    const fld=(lab,val,min,max,set)=>{const w=he('div',{},row);he('label',{class:'l'},w,lab);const i=he('input',{type:'number',min,max,step:1,value:val},w);i.addEventListener('input',()=>{if(i.value!==''){set(+i.value);elecSave();renderPlan();}});};
    fld('Taille lettres cm',Math.round(sel.s*100),2,60,v=>sel.s=Math.max(0.02,v/100));
    fld('Angle °',Math.round(sel.r||0),0,359,v=>sel.r=((v%360)+360)%360);
    const rb=he('button',{class:'hb',type:'button',style:'margin-top:6px'},side,'Pivoter de 90° (touche R)');
    rb.addEventListener('click',()=>{sel.r=((sel.r||0)+90)%360;render();elecSave();});
    const del=he('button',{class:'hb',type:'button',style:'margin:6px 0 0 6px'},side,'Supprimer');del.addEventListener('click',()=>{elec.pts=elec.pts.filter(p=>p!==sel);st.sel=null;render();elecSave();});
  }else if(sel){
    he('h3',{},side,'Élément sélectionné');
    he('div',{},side,(ELEC_TYPES[sel.t]||{n:'Équipement'}).n);
    if(ORI[sel.t]){
      const rb=he('button',{class:'hb',type:'button',style:'margin-top:6px'},side,'Pivoter de 90° (touche R)');
      rb.addEventListener('click',()=>{sel.r=((sel.r||0)+90)%360;sel.ra=false;render();elecSave();});
      const ab=he('button',{class:'hb',type:'button',style:'margin:6px 0 0 6px'},side,'Vers le mur le plus proche');
      ab.addEventListener('click',()=>{delete sel.ra;autoOrient(sel,true);render();elecSave();});
    }
    if(sel.t==='equip'){
      const row=he('div',{style:'display:grid;grid-template-columns:1fr 1fr 1fr;gap:6px'},side);
      const fld=(lab,val,min,max,set)=>{const w=he('div',{},row);he('label',{class:'l'},w,lab);const i=he('input',{type:'number',min,max,step:5,value:val},w);i.addEventListener('input',()=>{if(i.value!==''){set(+i.value);elecSave();renderKeep();}});};
      fld('Largeur cm',Math.round(sel.w*100),2,500,v=>sel.w=Math.max(0.02,v/100));
      fld('Profond. cm',Math.round(sel.d*100),2,500,v=>sel.d=Math.max(0.02,v/100));
      fld('Angle °',Math.round(sel.r||0),0,359,v=>sel.r=((v%360)+360)%360);
      if(sel.k==='libre'){
        const lab=he('label',{class:'l',style:'display:flex;gap:6px;align-items:center'},side);
        const cb=he('input',{type:'checkbox',style:'width:auto'},lab);cb.checked=!!sel.round;lab.appendChild(document.createTextNode('Forme ronde'));
        cb.addEventListener('change',()=>{if(cb.checked)sel.round=1;else delete sel.round;render();elecSave();});
      }
      const rb=he('button',{class:'hb',type:'button',style:'margin-top:6px'},side,'Pivoter de 90° (touche R)');
      rb.addEventListener('click',()=>{sel.r=((sel.r||0)+90)%360;render();elecSave();});
    }
    he('label',{class:'l'},side,'Repère / nom (ex. lave-linge)');
    const n=he('input',{type:'text',value:sel.n,maxlength:30},side);n.addEventListener('input',()=>{sel.n=n.value;elecSave();rerenderKeep(n);});
    if(st.focusName){st.focusName=false;setTimeout(()=>{n.focus();n.select();},0);}
    he('label',{class:'l'},side,'Hauteur de pose (cm, au sol)');
    const h=he('input',{type:'number',min:0,max:294,step:5,value:Math.round(sel.h*100)},side);h.addEventListener('input',()=>{if(h.value!==''){sel.h=Math.max(0,Math.min(2.94,+h.value/100));elecSave();rerenderKeep(h);}});
    const del=he('button',{class:'hb',type:'button',style:'margin-top:8px'},side,'Supprimer');del.addEventListener('click',()=>{elec.pts=elec.pts.filter(p=>p!==sel);st.sel=null;render();elecSave();});
  }
  if(!sel&&house.on&&house.rooms.length){
    if(st.msg){he('p',{class:'hint',style:'color:#2f6f73;font-weight:600'},side,st.msg);}
    he('h3',{},side,'Bilan par pièce');
    statsRows(side);
    const ab=he('button',{class:'hb pri',type:'button',style:'margin:2px 0 8px'},side,'Pré-remplir depuis les meubles');
    ab.addEventListener('click',()=>autoHouse());
  }
  he('p',{class:'hint'},side,'Plan d’implantation indicatif, à faire valider par un électricien (règles NF C 15-100 : nombre de prises par pièce, protections différentielles, sections).');
}
function rerenderKeep(){renderPlan();}   // redessine le plan sans reconstruire le panneau (garde le focus)
function renderKeep(){renderPlan();}

/* ---- coordonnées, vue ---- */
function pt(e){const m=svg.getScreenCTM().inverse();const p=svg.createSVGPoint();p.x=e.clientX;p.y=e.clientY;const q=p.matrixTransform(m);return [q.x,q.y];}
function sn(v){return st.snap?Math.round(v/0.05)*0.05:v;}
function fit(){
  const r=cv.getBoundingClientRect();
  let x0=KX1-KFT-0.3,x1=W+T+0.6,z0=-0.5,z1=SBZ1+KT+0.2;
  if(house.on){const b=houseBounds();x0=b.x0-0.5;x1=b.x1+0.5;z0=b.z0-0.5;z1=b.z1+0.5;}
  st.view={x:x0,y:z0,w:x1-x0,h:z1-z0};
  const ar=(r.width||800)/(r.height||600);
  if(st.view.w/st.view.h<ar){const nw=st.view.h*ar;st.view.x-=(nw-st.view.w)/2;st.view.w=nw;}else{const nh=st.view.w/ar;st.view.y-=(nh-st.view.h)/2;st.view.h=nh;}
  applyView();
}
function applyView(){const v=st.view;svg.setAttribute('viewBox',`${v.x} ${v.y} ${v.w} ${v.h}`);}
svg.addEventListener('wheel',e=>{e.preventDefault();if(!st.view)return;const [x,z]=pt(e);const f=e.deltaY>0?1.15:1/1.15;const v=st.view;v.x=x-(x-v.x)*f;v.y=z-(z-v.y)*f;v.w*=f;v.h*=f;applyView();},{passive:false});

/* ---- interactions ---- */
let drag=null;
svg.addEventListener('pointerdown',e=>{
  if(e.button===2)return;
  const [x,z]=pt(e);
  const tp=e.target.closest&&e.target.closest('[data-p]');
  if(e.button===1||(st.tool==='select'&&!tp)){ // déplacer la vue
    if(st.tool==='select'&&!tp){st.sel=null;}
    drag={mode:'pan',sx:e.clientX,sy:e.clientY,v:Object.assign({},st.view),moved:false};svg.setPointerCapture(e.pointerId);return;
  }
  if(st.tool==='select'){
    if(tp){const p=elec.pts.find(q=>q.id===tp.dataset.p);st.sel=p.id;drag={mode:'pt',p,dx:p.x-x,dz:p.z-z,moved:false};svg.setPointerCapture(e.pointerId);svg.style.cursor='grabbing';render();}
    return;
  }
  if(st.tool==='note'){
    const p={id:elecId(),t:'note',x:Math.round(x*100)/100,z:Math.round(z*100)/100,h:0,n:'Annotation',s:0.09,r:0};
    elec.pts.push(p);st.sel=p.id;st.focusName=true;st.tool='select';render();elecSave();return;   // après la pose : la main pour déplacer
  }
  if(st.tool.indexOf('eq:')===0){
    const q=ELEC_EQUIP[st.tool.slice(3)];
    const p={id:elecId(),t:'equip',k:st.tool.slice(3),x:sn(x),z:sn(z),w:q.w,d:q.d,r:0,h:q.h,n:q.n};
    elec.pts.push(p);st.sel=p.id;if(p.k==='libre')st.focusName=true;if(!e.shiftKey)st.tool='select';render();elecSave();return;
  }
  if(ELEC_TYPES[st.tool]){
    const T0=ELEC_TYPES[st.tool];
    const p={id:elecId(),t:st.tool,x:sn(x),z:sn(z),h:T0.h,n:''};autoOrient(p);
    elec.pts.push(p);st.sel=p.id;if(!e.shiftKey)st.tool='select';render();elecSave();
  }
});
svg.addEventListener('pointermove',e=>{
  if(drag){
    if(drag.mode==='pan'){const r=svg.getBoundingClientRect();const k=drag.v.w/r.width;st.view.x=drag.v.x-(e.clientX-drag.sx)*k;st.view.y=drag.v.y-(e.clientY-drag.sy)*k;applyView();}
    else if(drag.mode==='pt'){const [x,z]=pt(e);drag.p.x=sn(x+drag.dx);drag.p.z=sn(z+drag.dz);autoOrient(drag.p);drag.moved=true;render();}
    return;
  }
});
const endDrag=()=>{st.msg='';if(drag){if(drag.mode==='pt'&&drag.moved)elecSave();drag=null;svg.style.cursor='';renderSide();}};
svg.addEventListener('pointerup',endDrag);svg.addEventListener('pointercancel',endDrag);
const ectx=he('div',{class:'ectx',role:'menu',style:'display:none'},ov);
const closeEctx=()=>{ectx.style.display='none';};
function openEctx(cx,cy,rows){
  ectx.textContent='';
  rows.forEach(r=>{
    if(r==='-'){he('hr',{},ectx);return;}
    if(r.head){he('p',{class:'mh'},ectx,r.head);return;}
    const b=he('button',{type:'button',role:'menuitem',class:r.danger?'danger':''},ectx,r.label);
    b.addEventListener('click',()=>{closeEctx();r.run();});
  });
  ectx.style.display='block';
  const w=ectx.offsetWidth,h=ectx.offsetHeight;
  ectx.style.left=Math.max(4,Math.min(cx,innerWidth-w-4))+'px';ectx.style.top=Math.max(4,Math.min(cy,innerHeight-h-4))+'px';
}
const elecDel=p=>{elec.pts=elec.pts.filter(q=>q!==p);if(st.sel===p.id)st.sel=null;render();elecSave();};
const elecRot=(p,d)=>{if(p.t!=='equip'&&p.t!=='note')p.ra=false;p.r=((p.r||0)+d)%360;render();elecSave();};
const elecDup=p=>{const c=JSON.parse(JSON.stringify(p));c.id=elecId();c.x=Math.round((p.x+0.2)*100)/100;c.z=Math.round((p.z+0.2)*100)/100;elec.pts.push(c);st.sel=c.id;render();elecSave();};
svg.addEventListener('contextmenu',e=>{
  e.preventDefault();
  if(drag)return;
  const tp=e.target.closest&&e.target.closest('[data-p]');
  if(tp){
    const p=elec.pts.find(q=>q.id===tp.dataset.p);if(!p)return;
    st.tool='select';st.sel=p.id;render();
    const name=p.t==='note'?'Annotation':p.t==='equip'?(p.n||(ELEC_EQUIP[p.k]||{}).n||'Équipement'):ELEC_TYPES[p.t].n;
    const rows=[{head:name},{label:'Modifier (nom, hauteur, taille)…',run:()=>{st.focusName=true;renderSide();}}];
    if(ORI[p.t]||p.t==='equip'||p.t==='note')rows.push({label:'Pivoter de 90°',run:()=>elecRot(p,90)});
    if(ORI[p.t])rows.push({label:'Tourner vers le mur le plus proche',run:()=>{delete p.ra;autoOrient(p,true);render();elecSave();}});
    rows.push({label:'Dupliquer',run:()=>elecDup(p)},'-',{label:'Supprimer',danger:true,run:()=>elecDel(p)});
    openEctx(e.clientX,e.clientY,rows);
  }else{
    const [x,z]=pt(e);
    openEctx(e.clientX,e.clientY,[{head:'Plan électrique'},
      {label:'Ajouter une annotation ici',run:()=>{const p={id:elecId(),t:'note',x:Math.round(x*100)/100,z:Math.round(z*100)/100,h:0,n:'Annotation',s:0.09,r:0};elec.pts.push(p);st.sel=p.id;st.focusName=true;st.tool='select';render();elecSave();}},
      {label:'Recentrer la vue',run:()=>fit()}]);
  }
});
document.addEventListener('pointerdown',e=>{if(ectx.style.display!=='none'&&!ectx.contains(e.target))closeEctx();},true);
ov.addEventListener('wheel',closeEctx,{passive:true});

/* ---- appareils du studio ---- */
function autoApps(){
  const defs=[['washer','Lave-linge',0.50,'lavelinge'],['ac','Climatiseur',2.20,'clim'],['fire','Cheminée électrique',0.40,'chauffage'],['fan','Ventilateur plafonnier',2.60,'eclairage']];
  let n=0;
  defs.forEach(([id,name,h,c])=>{
    const it=items.find(i=>i.id===id);if(!it||removed.has(id)||elec.pts.some(p=>p.t==='app'&&p.n===name))return;
    elec.pts.push({id:elecId(),t:'app',x:Math.round(it.obj.position.x*100)/100,z:Math.round(it.obj.position.z*100)/100,h,n:name});n++;
  });
  if(n===0)alert('Les appareils sont déjà sur le plan.');
  render();elecSave();
}

/* ---- plan personnalisé : pré-remplissage et bilan par pièce (règles NF C 15-100, à titre indicatif) ---- */
const nrm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
function roomKind(r){
  const n=nrm(r.n);
  if(/cuisine/.test(n))return 'cuisine';
  if(/bain|douche|sdb|sde/.test(n))return 'bain';
  if(/\bwc\b|toilet/.test(n))return 'wc';
  if(/chambre|bureau|dressing/.test(n))return 'chambre';
  if(/salon|sejour|salle|living|studio/.test(n))return 'sejour';
  if(/entree|couloir|degagement|hall/.test(n))return 'passage';
  return 'autre';
}
function roomArea(r){let a=0;const P=r.pts;for(let i=0;i<P.length;i++){const q=P[(i+1)%P.length];a+=P[i][0]*q[1]-q[0]*P[i][1];}return Math.abs(a)/2;}
function roomNeed(r){
  const a=roomArea(r),k=roomKind(r);
  return {cuisine:6,bain:2,wc:1,chambre:3,sejour:Math.max(5,Math.min(8,Math.ceil(a/4))),passage:1}[k]||Math.max(1,Math.min(4,Math.ceil(a/6)));
}
const segDist=(x,z,a,b)=>{const dx=b[0]-a[0],dz=b[1]-a[1],L2=dx*dx+dz*dz||1e-9,t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/L2));return Math.hypot(x-(a[0]+t*dx),z-(a[1]+t*dz));};
function roomOfPt(x,z){
  let r=house.rooms.find(q=>houseInPoly(x,z,q.pts));if(r)return r;
  let best=null,bd=0.15;
  house.rooms.forEach(q=>q.pts.forEach((p,i)=>{const d=segDist(x,z,p,q.pts[(i+1)%q.pts.length]);if(d<bd){bd=d;best=q;}}));
  return best;
}
function elecStats(){
  const m=new Map();house.rooms.forEach(r=>m.set(r.id,{s:0,l:0,c:0,r:0}));
  elec.pts.forEach(p=>{
    if(p.t==='equip'||p.t==='note')return;
    const r=roomOfPt(p.x,p.z);if(!r)return;const c=m.get(r.id);
    if(p.t==='socket'||p.t==='socket20')c.s++;
    else if(p.t==='light'||p.t==='spot'||p.t==='wall')c.l++;
    else if(p.t==='sw1'||p.t==='sw2'||p.t==='bp'||p.t==='var')c.c++;
    else if(p.t==='rj45')c.r++;
  });
  return m;
}
const wallThick=(x,z)=>{let t=0.1,bd=0.08;house.walls.forEach(w=>{const d=segDist(x,z,[w.x1,w.z1],[w.x2,w.z2]);if(d<bd){bd=d;t=w.t;}});return t;};
// direction vers le mur (dx,dz) -> angle de pose du symbole
const wallAngle=(dx,dz)=>((Math.round(Math.atan2(-dx,dz)*180/Math.PI)%360)+360)%360;
function nearestEdge(r,x,z){
  const P=r.pts;let A=0;for(let i=0;i<P.length;i++){const q=P[(i+1)%P.length];A+=P[i][0]*q[1]-q[0]*P[i][1];}
  const sg=A>0?1:-1;let best=null;
  P.forEach((a,i)=>{const b=P[(i+1)%P.length],L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L<0.05)return;const d=segDist(x,z,a,b);if(!best||d<best.d){const ux=(b[0]-a[0])/L,uz=(b[1]-a[1])/L;best={d,L,a,ux,uz,nx:-uz*sg,nz:ux*sg};}});
  return best;
}
function autoHouse(){
  if(!house.on||!house.rooms.length){st.msg='Dessine d’abord des pièces dans « Plan 2D ».';renderSide();return;}
  furnPull();
  const cnt={f:0,r:0};
  const add=o=>{elec.pts.push(Object.assign({id:elecId(),n:'',h:(ELEC_TYPES[o.t]||{h:0.5}).h},o));};
  const has=k=>elec.pts.some(p=>p.fi===k);
  // meubles -> points électriques (une seule fois par meuble : on retrouve le lien par fi)
  house.furn.forEach(q=>{
    const c=Math.cos(q.r),s=Math.sin(q.r);
    const W=(lx,lz)=>[Math.round((q.x+lx*c+lz*s)*100)/100,Math.round((q.z-lx*s+lz*c)*100)/100];
    const back=Math.round(Math.atan2(s,-c)*180/Math.PI);const ang=((back%360)+360)%360;
    const put=(tag,o)=>{const k=q.id+':'+tag;if(has(k))return;add(Object.assign({fi:k},o));cnt.f++;};
    const bk=(lx)=>W(lx||0,-q.d/2);
    const nm=q.n||'';
    if(q.k==='ceil'||q.k==='pend'){put('a',{t:'light',x:q.x,z:q.z,n:''});}
    else if(q.k==='spots'){put('a',{t:'spot',x:q.x,z:q.z,n:''});}
    else if(q.k==='wlamp'){const p=bk();put('a',{t:'wall',x:p[0],z:p[1],r:ang,h:q.y||1.8});}
    else if(q.k==='tvunit'){const a=bk(-0.25),b=bk(0.25);put('a',{t:'rj45',x:a[0],z:a[1],r:ang});put('b',{t:'socket',x:b[0],z:b[1],r:ang});}
    else if(q.k==='bedside'||q.k==='desk'){const p=bk();put('a',{t:'socket',x:p[0],z:p[1],r:ang,h:q.k==='desk'?0.3:0.5});}
    else if(q.k==='counter'){const p=bk();put('a',{t:'socket20',x:p[0],z:p[1],r:ang});}
    else if(q.k==='fridge'){const p=bk();put('a',{t:'socket',x:p[0],z:p[1],r:ang,n:'Frigo'});}
    else if(q.k==='washer'){const p=bk();put('a',{t:'socket20',x:p[0],z:p[1],r:ang,h:0.5,n:'Lave-linge'});}
    else if(q.k==='basin'){const p=bk();put('a',{t:'socket',x:p[0],z:p[1],r:ang,h:1.1});}
  });
  // pièces : le minimum utile (prises, commande, point lumineux) s'il manque
  const open=house.ops.filter(o=>o.k==='door'||o.k==='french').map(o=>{const w=house.walls.find(q=>q.id===o.w);if(!w)return null;const L=Math.hypot(w.x2-w.x1,w.z2-w.z1)||1;return{x:w.x1+(w.x2-w.x1)/L*o.d,z:w.z1+(w.z2-w.z1)/L*o.d,r:o.ow/2+0.25,o,ux:(w.x2-w.x1)/L,uz:(w.z2-w.z1)/L};}).filter(Boolean);
  house.rooms.forEach(r=>{
    const sts=elecStats().get(r.id);
    // point lumineux
    if(!sts.l){
      let cx=0,cz=0;r.pts.forEach(p=>{cx+=p[0];cz+=p[1];});cx/=r.pts.length;cz/=r.pts.length;
      let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;r.pts.forEach(p=>{x0=Math.min(x0,p[0]);x1=Math.max(x1,p[0]);z0=Math.min(z0,p[1]);z1=Math.max(z1,p[1]);});
      if(houseInPoly((x0+x1)/2,(z0+z1)/2,r.pts)){cx=(x0+x1)/2;cz=(z0+z1)/2;}
      add({t:'light',x:Math.round(cx*100)/100,z:Math.round(cz*100)/100});cnt.r++;
    }
    // interrupteur à côté de la porte principale
    if(!sts.c){
      const d=open.filter(q=>q.o.k==='door').find(q=>nearestEdge(r,q.x,q.z)&&nearestEdge(r,q.x,q.z).d<0.15)||open.find(q=>nearestEdge(r,q.x,q.z)&&nearestEdge(r,q.x,q.z).d<0.15);
      if(d){
        const e=nearestEdge(r,d.x,d.z),t=wallThick(d.x,d.z),ux=e.ux,uz=e.uz;
        for(const sd of [1,-1]){
          const x=d.x+ux*sd*(d.o.ow/2+0.15)+e.nx*t/2,z=d.z+uz*sd*(d.o.ow/2+0.15)+e.nz*t/2;
          if(houseInPoly(x,z,r.pts)&&!open.some(q=>q!==d&&Math.hypot(q.x-x,q.z-z)<q.r)){add({t:'sw1',x:Math.round(x*100)/100,z:Math.round(z*100)/100,r:wallAngle(-e.nx,-e.nz),h:1.1});cnt.r++;break;}
        }
      }
    }
    // prises : réparties le long des murs, loin des portes et des angles
    const need=roomNeed(r)-sts.s;
    if(need>0){
      const P=r.pts,cands=[];let off=0;let A=0;for(let i=0;i<P.length;i++){const q=P[(i+1)%P.length];A+=P[i][0]*q[1]-q[0]*P[i][1];}
      const sg=A>0?1:-1;
      P.forEach((a,i)=>{
        const b=P[(i+1)%P.length],Ln=Math.hypot(b[0]-a[0],b[1]-a[1]);if(Ln<0.01)return;
        const ux=(b[0]-a[0])/Ln,uz=(b[1]-a[1])/Ln,nx=-uz*sg,nz=ux*sg;
        for(let s=0.4;s<=Ln-0.4+1e-6;s+=0.1){
          const mx=a[0]+ux*s,mz=a[1]+uz*s,t=wallThick(mx,mz),x=mx+nx*t/2,z=mz+nz*t/2;
          if(open.some(q=>Math.hypot(q.x-x,q.z-z)<q.r))continue;
          if(elec.pts.some(p=>p.t!=='note'&&p.t!=='equip'&&Math.hypot(p.x-x,p.z-z)<0.5))continue;
          cands.push({u:off+s,x:Math.round(x*100)/100,z:Math.round(z*100)/100,r:wallAngle(-nx,-nz)});
        }
        off+=Ln;
      });
      const tot=off,used=new Set();
      for(let i=0;i<need&&cands.length;i++){
        const tg=(i+0.5)/need*tot;let bi=-1,bd=1e9;
        cands.forEach((c,j)=>{if(used.has(j))return;const d=Math.abs(c.u-tg);if(d<bd){bd=d;bi=j;}});
        if(bi<0)break;used.add(bi);const c=cands[bi];
        // pas deux prises à moins de 50 cm
        cands.forEach((o,j)=>{if(Math.hypot(o.x-c.x,o.z-c.z)<0.5)used.add(j);});
        add({t:'socket',x:c.x,z:c.z,r:c.r,h:roomKind(r)==='cuisine'?1.1:0.3});cnt.r++;
      }
    }
  });
  const n=cnt.f+cnt.r;
  st.msg=n?n+' élément'+(n>1?'s':'')+' ajouté'+(n>1?'s':'')+' ('+cnt.f+' depuis les meubles, '+cnt.r+' pour compléter les pièces). Tu peux tout déplacer ou supprimer.':'Rien à ajouter : les pièces et les meubles sont déjà équipés.';
  render();elecSave();
}
function statsRows(parent,light){
  const m=elecStats();
  house.rooms.forEach(r=>{
    const c=m.get(r.id),need=roomNeed(r),ok=c.s>=need,sw=c.c>0,lt=c.l>0;
    const row=he('div',{class:'crow',style:'display:block'},parent);
    he('div',{style:'font-weight:600'},row,r.n+' · '+fm(roomArea(r))+' m²');
    const ln=he('div',{style:'font-size:12px;margin-top:2px'},row);
    const bad=(t,good)=>{const s=he('span',{style:'margin-right:8px;color:'+(good?'#1f7a4d':'#b3261e')},ln,(good?'✓ ':'✗ ')+t);return s;};
    bad(c.s+' prise'+(c.s>1?'s':'')+' (min. '+need+')',ok);
    bad(c.l+' lumière'+(c.l>1?'s':''),lt);
    bad(c.c+' commande'+(c.c>1?'s':''),sw);
    if(c.r)he('span',{style:'color:#56666c'},ln,c.r+' RJ45/TV');
  });
}

/* ---- impression ---- */
function doPrint(){
  st.sel=null;render();   // pas de sélection sur la feuille imprimée
  buildSheet();
  document.body.classList.add('elec-print');
  const done=()=>{document.body.classList.remove('elec-print');window.removeEventListener('afterprint',done);};
  window.addEventListener('afterprint',done);
  setTimeout(()=>{window.print();setTimeout(done,500);},50);
}
function buildSheet(){
  sheet.textContent='';
  he('h1',{},sheet,house.on?'Plan électrique':'Studio Monaccia');
  he('p',{},sheet,new Date().toLocaleDateString('fr-FR',{day:'numeric',month:'long',year:'numeric'}));
  let vx0=KX1-KFT-0.3,vz0=-0.5,vx1=W+T+0.6,vz1=SBZ1+KT+0.7;
  if(house.on){const b=houseBounds();vx0=b.x0-0.5;vx1=b.x1+0.5;vz0=b.z0-0.5;vz1=b.z1+0.7;}
  elec.pts.filter(p=>p.t==='note').forEach(p=>{
    const ls=String(p.n||'').split('\n'),s=p.s||0.09,R=Math.max(Math.max(...ls.map(l=>l.length))*s*0.6,ls.length*s*1.2)+0.1;
    vx0=Math.min(vx0,p.x-R);vx1=Math.max(vx1,p.x+R);vz0=Math.min(vz0,p.z-R);vz1=Math.max(vz1,p.z+R);
  });
  const s2=ce('svg',{class:'pl',viewBox:`${vx0} ${vz0} ${vx1-vx0} ${vz1-vz0}`,preserveAspectRatio:'xMidYMid meet'});
  sheet.appendChild(s2);
  // copie du plan courant
  const cl=gMain.cloneNode(true);cl.querySelectorAll('[data-p]').forEach(n=>n.removeAttribute('style'));
  cl.querySelectorAll('circle[stroke-dasharray],path[stroke-dasharray=".05 .03"]').forEach(n=>{if(n.getAttribute('fill')==='#2f6f7322')n.remove();});
  // à l’impression le plan est réduit (~26 mm par mètre) : les textes sont agrandis pour rester lisibles
  const TXT=1.8;
  cl.querySelectorAll('text').forEach(t=>{const fs=parseFloat(t.getAttribute('font-size'));if(fs)t.setAttribute('font-size',fs*TXT);});
  cl.querySelectorAll('tspan[dy]').forEach(t=>t.setAttribute('dy',parseFloat(t.getAttribute('dy'))*TXT));
  cl.querySelectorAll('text[stroke-width]').forEach(t=>t.setAttribute('stroke-width',parseFloat(t.getAttribute('stroke-width'))*TXT));
  s2.appendChild(cl);
  if(house.on&&house.rooms.length){
    const m=elecStats(),tb=he('table',{},sheet);
    const hr=he('tr',{},tb);['Pièce','Surface','Prises','Points lumineux','Commandes','RJ45 / TV'].forEach(t=>he('th',{},hr,t));
    house.rooms.forEach(r=>{const c=m.get(r.id),tr=he('tr',{},tb);[r.n,fm(roomArea(r))+' m²',c.s+' (min. '+roomNeed(r)+')',c.l,c.c,c.r].forEach(t=>he('td',{},tr,String(t)));});
  }
  // légende : les symboles utilisés sur le plan
  const used=[...new Set(elec.pts.map(p=>p.t).filter(t=>ELEC_TYPES[t]))];
  if(used.length){
    const lg=he('div',{class:'legend'},sheet);
    used.forEach(t=>{const sp=he('span',{},lg);const sv=iconSvg(t,sp);sv.setAttribute('viewBox','-.17 -.2 .34 .34');sp.appendChild(document.createTextNode(ELEC_TYPES[t].n));});
  }
}

/* ---- ouverture / fermeture ---- */
function open(){
  ov.classList.add('on');
  render();
  let ch=false;elec.pts.forEach(p=>{if(ORI[p.t]&&p.r==null){autoOrient(p);ch=true;}});   // éléments posés avant cette fonction
  if(ch){render();elecSave();}
  requestAnimationFrame(()=>{fit();});
}
function close(){ov.classList.remove('on');}
window.elecRender=function(){if(ov.classList.contains('on'))render();};
window.addEventListener('resize',()=>{if(ov.classList.contains('on')&&st.view)fit();});
window.addEventListener('keydown',e=>{
  if(!ov.classList.contains('on'))return;
  if(e.ctrlKey||e.metaKey)return;   // Ctrl+S, Ctrl+O : enregistrer / ouvrir un plan, comme d’habitude
  if(document.querySelector('dialog[open]'))return;   // fenêtre ouverte par-dessus : les touches ne touchent pas au plan derrière
  const typing=/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName);
  e.stopImmediatePropagation();
  if(typing){if(e.key==='Escape')document.activeElement.blur();return;}
  if(e.key==='Escape'){if(ectx.style.display!=='none')closeEctx();else if(st.tool!=='select'){st.tool='select';render();}else close();}
  else if((e.key==='r'||e.key==='R')&&st.sel){const q=elec.pts.find(p=>p.id===st.sel);if(q&&(q.t==='equip'||q.t==='note'||ORI[q.t])){if(q.t!=='equip')q.ra=false;q.r=((q.r||0)+(e.shiftKey?15:90))%360;render();elecSave();}}
  else if((e.key==='Delete'||e.key==='Backspace')&&st.sel){elec.pts=elec.pts.filter(p=>p.id!==st.sel);st.sel=null;render();elecSave();}
},true);

const btn=he('button',{id:'elecBtn',class:'ib',title:'Plan électrique 2D','aria-label':'Plan électrique 2D'});
btn.className='';btn.setAttribute('aria-pressed','false');btn.removeAttribute('aria-label');
btn.innerHTML='<svg class="i" viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M13 6l-4 6h3l-1 6 4-7h-3z"/></svg><span>Plan électrique</span>';
btn.addEventListener('click',open);
document.getElementById('elecSlot').replaceWith(btn);
window.elecOpen=open;window.elecClose=close;window.elecIsOpen=()=>ov.classList.contains('on');
})();

