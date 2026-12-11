/* ---------- Boutons ---------- */
function syncTableBtn(){
  if(window.actsReady)renderActs(true);
}
syncTableBtn();
syncSofaInputs();
syncTableInputs();
syncWardInputs();
syncBedDoorBtns();
// la vue (angle et zoom) est aussi mémorisée, une fois la caméra immobile
let viewSaveT=null;
controls.addEventListener('change',()=>{clearTimeout(viewSaveT);viewSaveT=setTimeout(save,800);});
function syncSofaBackBtn(){if(window.actsReady)renderActs(true);}
syncSofaBackBtn();

/* ---------- Mes plans : enregistrer, rouvrir, exporter, importer ---------- */
// Ouvrir un plan : on repart des valeurs par défaut, on applique le plan, puis on resynchronise tout l'affichage.
function applyPlan(state){
  const s=Object.assign(JSON.parse(JSON.stringify(DEFAULT_STATE)),state);
  if(!state||!state.combiSet)delete s.combiSet;   // plan d'avant le multicuiseur : loadInto le pose sur l'étagère d'angle
  if(!state.view)delete s.view;
  s.colors=Object.assign({},DEFAULT_STATE.colors,migrateColors(state.colors||{}));
  s.show=Object.assign({},DEFAULT_STATE.show,state.show||{});
  entryCup=!!s.entryCup;tableTarget=tableT=s.tableOpen===0?0:1;
  sofaBackTarget=sofaBackT=0;sofaBack.rotation.x=0;
  loadInto(s);
  buildWardrobe();wardInfo();buildSofa();sofaInfo();buildTable();poseTable(tableT);tableInfo();buildFan();fanItem.w=fanItem.d=fanSize.d;
  if(s.sofaBack===1)sofaBack.rotation.x=-Math.PI/2;
  applyShow();applyFloor();applyWardColor();Object.keys(colors).forEach(applyColor);applyPillows();buildSpots();applyFan();applyFanLamp();applyBedSpots();applyAmbiance();applyEntry();
  syncFreeze();applyKitchenLights();syncDims();applyShowerType();applyBathTiles();applyBathFloorTiles();applyTileTone();syncShelfInputs();syncKWin2Inputs();syncCShelfInputs();syncMirrorInputs();applySitter();syncDimsBtn();applyBathDoorStyle();
  syncBedDoorBtns();syncTableBtn();syncSofaInputs();syncTableInputs();syncWardInputs();syncSofaBackBtn();fanIn.value=Math.round(fanSize.d*100);
  items.forEach(it=>clampItem(it));
  select(null);save();
}
const planNote=document.getElementById('planNote'),planList=document.getElementById('planList'),planName=document.getElementById('planName');
function note(t){planNote.hidden=!t;planNote.textContent=t||'';}
const LOCAL_PLANS='studio3d-plans';
let plansCol=null,plansCache=[];
function localPlans(){try{return JSON.parse(localStorage.getItem(LOCAL_PLANS)||'[]');}catch(e){return[];}}
function setLocalPlans(l){try{localStorage.setItem(LOCAL_PLANS,JSON.stringify(l));}catch(e){}}
function slug(n){return(n.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'plan').slice(0,60);}
let renderPlans=function(list){
  plansCache=list;planList.innerHTML='';
  if(!list.length){const li=document.createElement('li');li.className='empty';li.textContent='Aucun plan enregistré pour l\u2019instant.';planList.appendChild(li);return;}
  list.forEach(p=>{
    const li=document.createElement('li');
    const nm=document.createElement('span');nm.className='pname';nm.textContent=p.name||'Sans nom';
    const dt=document.createElement('span');dt.className='pdate';
    dt.textContent=p.savedAt?new Date(p.savedAt).toLocaleString('fr-FR',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}):'';
    nm.appendChild(dt);
    const open=document.createElement('button');open.textContent='Ouvrir';
    open.addEventListener('click',()=>{if(p.state){applyPlan(p.state);planName.value=p.name||'';note('Plan « '+(p.name||'Sans nom')+' » ouvert.');}});
    const del=document.createElement('button');del.textContent='Supprimer';del.className='ghost';
    del.addEventListener('click',async()=>{
      if(del.dataset.armed!=='1'){del.dataset.armed='1';del.textContent='Confirmer';del.className='danger';setTimeout(()=>{del.dataset.armed='';del.textContent='Supprimer';del.className='ghost';},6000);return;}
      try{
        if(plansCol)await plansCol.doc(p.id).delete();
        else{setLocalPlans(localPlans().filter(x=>x.id!==p.id));renderPlans(localPlans());}
        note('Plan « '+(p.name||'Sans nom')+' » supprimé.');
      }catch(e){note('Le plan n\u2019a pas pu être supprimé. Réessaie dans un instant.');}
    });
    li.append(nm,open,del);planList.appendChild(li);
  });
}
renderPlans(localPlans());
document.getElementById('planSave').addEventListener('click',async()=>{
  const name=planName.value.trim();
  if(!name){note('Donne un nom au plan avant de l\u2019enregistrer.');planName.focus();return;}
  const doc={name,savedAt:Date.now(),state:getState()},id=slug(name);
  const existed=plansCache.some(p=>p.id===id);
  try{
    if(plansCol)await plansCol.doc(id).set(doc);
    else{const l=localPlans().filter(x=>x.id!==id);l.unshift({id,...doc});setLocalPlans(l);renderPlans(l);}
    note(existed?'Plan « '+name+' » mis à jour.':'Plan « '+name+' » enregistré.');
  }catch(e){
    note(e&&e.code==='quota_exceeded'?'Trop de plans enregistrés : supprimes-en un avant d\u2019enregistrer.':'Le plan n\u2019a pas pu être enregistré. Réessaie dans un instant.');
  }
});
planName.addEventListener('keydown',e=>{if(e.key==='Enter')document.getElementById('planSave').click();});
// plans partagés entre appareils grâce au stockage de la page, sinon dans ce navigateur
(async()=>{
  try{
    if(!(window.claude&&window.claude.use))return;
    const db=await window.claude.use('db');
    if(!db)return;
    plansCol=db.collection('plans');
    plansCol.orderBy('savedAt','desc').onSnapshot(
      snap=>renderPlans(snap.docs.map(d=>Object.assign({id:d.id},d.data()))),
      ()=>{plansCol=null;renderPlans(localPlans());}
    );
  }catch(e){plansCol=null;}
})();
// export / import en fichier JSON
const exportBtn=document.getElementById('planExport');
let downloadsNs=null;
(async()=>{try{if(window.claude&&window.claude.use)downloadsNs=await window.claude.use('downloads');}catch(e){}})();
exportBtn.addEventListener('click',async()=>{
  const name=(planName.value.trim()||'plan-studio');
  const data=JSON.stringify({app:'studio-3d',name,savedAt:Date.now(),state:getState()},null,2);
  const filename=slug(name)+'.json';
  try{
    if(downloadsNs){await downloadsNs.save({filename,data});note('Fichier '+filename+' exporté.');}
    else{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data],{type:'application/json'}));a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);}
  }catch(e){if(e&&e.code!=='declined'&&e.code!=='cancelled')note('L\u2019export n\u2019a pas abouti.');}
});
const planFile=document.getElementById('planFile');
document.getElementById('planImport').addEventListener('click',()=>planFile.click());
planFile.addEventListener('change',async()=>{
  const f=planFile.files&&planFile.files[0];planFile.value='';
  if(!f)return;
  try{
    const j=readPlan(await f.text());
    applyPlan(j.st);if(j.name)planName.value=j.name;
    note('Plan importé depuis '+f.name+'. Pense à l\u2019enregistrer pour le garder dans la liste.');
  }catch(e){note(e&&e.plan?e.message:'Ce fichier n\u2019est pas un plan du studio. Choisis un fichier exporté depuis cette page.');}
});

/* ---------- Plans sur GitHub : enregistrer et ouvrir des plans dans un dépôt GitHub privé ----------
   L'accès se fait avec un jeton personnel (fine-grained, limité à ce dépôt, droit « Contents : Read and write »).
   Dans l'application Windows, le jeton est gardé chiffré par Windows ; dans un navigateur, dans ce navigateur seulement.
   Les plans sont des fichiers .json dans le dossier « plans » du dépôt. */
const ghStore={
  async get(){try{if(window.studioApp&&studioApp.secretGet){const v=await studioApp.secretGet();if(v)return JSON.parse(v);}}catch(e){}
    try{return JSON.parse(localStorage.getItem('studio3d-github')||'null');}catch(e){return null;}},
  async set(cfg){const v=cfg?JSON.stringify(cfg):'';let ok=false;
    try{if(window.studioApp&&studioApp.secretSet)ok=await studioApp.secretSet(v);}catch(e){}
    try{if(ok||!cfg)localStorage.removeItem('studio3d-github');else localStorage.setItem('studio3d-github',v);}catch(e){}}
};
const b64enc=str=>{const u=new TextEncoder().encode(str);let b='';for(let i=0;i<u.length;i+=0x8000)b+=String.fromCharCode.apply(null,u.subarray(i,i+0x8000));return btoa(b);};
const b64dec=b64=>new TextDecoder().decode(Uint8Array.from(atob(b64.replace(/\s/g,'')),c=>c.charCodeAt(0)));
async function ghCall(cfg,path,opt={}){
  const r=await fetch('https://api.github.com/repos/'+cfg.repo+(path[0]==='/'?path:'/contents/'+path),Object.assign({cache:'no-store'},opt,{headers:{   // no-store : jamais une liste périmée (après suppression ou enregistrement)
    Authorization:'Bearer '+cfg.token,Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28','Content-Type':'application/json'}}));
  if(r.status===404)return null;
  if(!r.ok){let m='';try{m=(await r.json()).message;}catch(e){}
    throw new Error(r.status===401?'jeton refusé (vérifie-le ou crée-en un nouveau)':r.status===403?'accès refusé : le jeton doit avoir le droit « Contents : Read and write » sur ce dépôt':'GitHub a répondu '+r.status+(m?' ('+m+')':''));}
  return r.json();
}
const ghList=async cfg=>((await ghCall(cfg,'plans'))||[]).filter(f=>f.type==='file'&&/\.json$/i.test(f.name));
const ghFileName=name=>name.replace(/[\\/:*?"<>|#%]+/g,'-').trim().slice(0,80)+'.json';
async function ghSave(cfg,name){
  const path='plans/'+encodeURIComponent(ghFileName(name));
  const old=await ghCall(cfg,path);
  const body={message:'Plan « '+name+' »',content:b64enc(JSON.stringify({app:'studio-3d',name,savedAt:Date.now(),state:getState()},null,2))};
  if(old&&old.sha)body.sha=old.sha;
  await ghCall(cfg,path,{method:'PUT',body:JSON.stringify(body)});
}
async function ghOpen(cfg,file){
  const f=await ghCall(cfg,'plans/'+encodeURIComponent(file.name));
  const j=readPlan(b64dec(f.content));
  applyPlan(j.st);
  const name=j.name||file.name.replace(/\.json$/i,'');setCurPlan(name);
  if(window.onPlanOpened)window.onPlanOpened(name);
  const el=document.getElementById('autosave');if(el)el.textContent='Plan « '+name+' » ouvert.';
  return name;
}
// historique : chaque enregistrement est un commit du dépôt ; on liste les dernières versions d'un plan et on peut en rouvrir une
async function ghHistory(cfg,file){
  const name=file.name.replace(/.json$/i,'');
  ghShow('<h3>Versions de « '+ghEsc(name)+' »</h3><p>Lecture de l’historique…</p><div class="dlgbtns"><button class="ghost" data-a="cancel">Fermer</button></div>');
  let list;
  try{list=(await ghCall(cfg,'/commits?per_page=20&path='+encodeURIComponent('plans/'+file.name)))||[];}
  catch(e){ghShow('<h3>Versions de « '+ghEsc(name)+' »</h3><p class="warn">Problème : '+ghEsc(e.message||e)+'</p><div class="dlgbtns"><button class="ghost" data-a="cancel">Fermer</button></div>');return;}
  const fmt=d=>new Date(d).toLocaleString('fr-FR',{day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'});
  ghShow('<h3>Versions de « '+ghEsc(name)+' »</h3>'+(list.length
    ?'<p>Choisis une version à rouvrir. Elle n’écrase rien tant que tu n’enregistres pas.</p><ul class="ghlist">'+list.map((c,i)=>'<li><button class="open" data-i="'+i+'"><span>'+fmt(c.commit.author.date)+(i===0?' (actuelle)':'')+'</span></button></li>').join('')+'</ul>'
    :'<p>Aucune version trouvée.</p>')+
    '<p class="warn" id="ghWarn" hidden></p><div class="dlgbtns"><button class="ghost left" data-a="back">Retour</button><button class="ghost" data-a="ren">Renommer ce plan</button><button class="ghost" data-a="cancel">Fermer</button></div>');
  ghDlg.querySelector('[data-a=back]').onclick=()=>githubDialog('open');
  ghDlg.querySelector('[data-a=ren]').onclick=()=>ghRenameDlg(cfg,file);
  const warn=ghDlg.querySelector('#ghWarn');
  ghDlg.querySelectorAll('button.open').forEach(b=>b.onclick=async()=>{
    b.disabled=true;
    try{
      const c=list[+b.dataset.i];
      const f=await ghCall(cfg,'plans/'+encodeURIComponent(file.name)+'?ref='+c.sha);
      const j=readPlan(b64dec(f.content));
      applyPlan(j.st);setCurPlan(name);if(window.onPlanOpened)window.onPlanOpened(name);
      if(window.markPlanDirty)window.markPlanDirty();
      ghDlg.close();
      const el=document.getElementById('autosave');if(el)el.textContent='Version du '+fmt(c.commit.author.date)+' de « '+name+' » rouverte : enregistre pour la garder.';
    }catch(e){b.disabled=false;warn.hidden=false;warn.textContent='Problème : '+(e&&e.message||e);}
  });
}
const ghDlg=document.createElement('dialog');ghDlg.className='appdlg';document.body.appendChild(ghDlg);
const ghEsc=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
function ghShow(html){ghDlg.innerHTML=html;if(!ghDlg.open)ghDlg.showModal();ghDlg.querySelectorAll('[data-a=cancel]').forEach(b=>b.onclick=()=>ghDlg.close());}
// plan GitHub en cours (dernier créé, enregistré ou ouvert) : gardé d'une séance à l'autre pour « Enregistrer »
const LAST_PLAN_KEY='studio3d-lastplan';
let ghCurName='';try{ghCurName=localStorage.getItem(LAST_PLAN_KEY)||'';}catch(e){}
function setCurPlan(name){ghCurName=name||'';try{name?localStorage.setItem(LAST_PLAN_KEY,name):localStorage.removeItem(LAST_PLAN_KEY);}catch(e){}}
const ghPlanName=()=>window.currentPlanName?window.currentPlanName():ghCurName;   // application : le plan affiché dans le titre fait foi
async function githubSaveQuick(){   // Ctrl+S : enregistre le plan en cours sur GitHub sous son nom, sinon ouvre la fenêtre
  const cfg=await ghStore.get(),name=ghPlanName();
  if(!cfg||!cfg.repo||!cfg.token||!name){githubDialog('save');return;}
  const el=document.getElementById('autosave');
  try{if(el)el.textContent='Enregistrement du plan « '+name+' »…';await ghSave(cfg,name);setCurPlan(name);if(window.onPlanOpened)window.onPlanOpened(name);
    if(el)el.textContent='Plan « '+name+' » enregistré.';}
  catch(e){
    const net=e instanceof TypeError;   // pas de réseau (ou GitHub injoignable) : inutile d'ouvrir la fenêtre de connexion
    const kept=window.saveLocalCopy?await window.saveLocalCopy(name):null;
    if(el)el.textContent='Enregistrement sur GitHub impossible : '+(net?'connexion indisponible':(e&&e.message||e))+'.'+(kept?' Une copie est gardée sur ce PC ('+kept+') : refais Ctrl+S quand la connexion est revenue.':'');
    if(!net)githubDialog('save');
  }
}
// GitHub ne sait pas renommer : on crée le plan sous le nouveau nom, puis on supprime l'ancien (l'historique reste attaché à l'ancien nom)
async function ghRename(cfg,file,newName){
  const fn=ghFileName(newName),oldName=file.name.replace(/\.json$/i,'');
  if(fn===file.name)throw new Error('c\u2019est déjà le nom actuel');
  if(await ghCall(cfg,'plans/'+encodeURIComponent(fn)))throw new Error('un plan « '+newName+' » existe déjà');
  const old=await ghCall(cfg,'plans/'+encodeURIComponent(file.name));
  if(!old)throw new Error('plan introuvable');
  let j;try{j=JSON.parse(b64dec(old.content));}catch(e){throw new Error('plan illisible (fichier abîmé)');}
  j.name=newName;
  await ghCall(cfg,'plans/'+encodeURIComponent(fn),{method:'PUT',body:JSON.stringify({message:'Plan « '+newName+' » (renommé depuis « '+oldName+' »)',content:b64enc(JSON.stringify(j,null,2))})});
  try{await ghDelete(cfg,{name:file.name,sha:old.sha});}
  catch(e){throw new Error('le plan a été copié sous le nouveau nom, mais l\u2019ancien n\u2019a pas pu être supprimé ('+(e&&e.message||e)+')');}
  if(ghPlanName()===oldName){setCurPlan(newName);if(window.renameCurrentPlan)window.renameCurrentPlan(newName);}
}
function ghRenameDlg(cfg,file){
  const name=file.name.replace(/\.json$/i,'');
  ghShow('<h3>Renommer « '+ghEsc(name)+' »</h3><input type="text" id="ghNew" maxlength="80" aria-label="Nouveau nom" value="'+ghEsc(name)+'">'+
    '<p class="warn" id="ghWarn" hidden></p><p class="note" style="margin:0">Les versions précédentes restent attachées à l\u2019ancien nom.</p>'+
    '<div class="dlgbtns"><button class="ghost" data-a="cancel">Annuler</button><button id="ghGo" aria-pressed="true">Renommer</button></div>');
  const inp=ghDlg.querySelector('#ghNew'),warn=ghDlg.querySelector('#ghWarn'),go=ghDlg.querySelector('#ghGo');
  inp.focus();inp.select();
  inp.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();go.click();}});
  go.onclick=async()=>{
    const nn=inp.value.trim();if(!nn){inp.focus();return;}
    go.disabled=true;go.textContent='Renommage…';
    try{await ghRename(cfg,file,nn);githubDialog('open');}
    catch(e){warn.hidden=false;warn.textContent='Problème : '+(e&&e.message||e);go.disabled=false;go.textContent='Renommer';}
  };
}
async function ghDelete(cfg,file){
  await ghCall(cfg,'plans/'+encodeURIComponent(file.name),{method:'DELETE',body:JSON.stringify({message:'Suppression du plan « '+file.name.replace(/\.json$/i,'')+' »',sha:file.sha})});
}
// fenêtre « Ouvrir » (liste des plans, ouvrir ou supprimer) ou « Enregistrer sous » (nom du plan)
async function githubDialog(mode,known){   // known : liste déjà connue (après une suppression)
  mode=mode==='save'?'save':'open';
  const cfg=await ghStore.get();
  if(!cfg||!cfg.repo||!cfg.token){ghSetup(null,'',mode);return;}
  const title=mode==='save'?'Enregistrer le plan sous':'Ouvrir un plan';
  ghShow('<h3>'+title+'</h3><p>Lecture des plans…</p><div class="dlgbtns"><button class="ghost" data-a="cancel">Fermer</button></div>');
  let files;
  try{files=known||await ghList(cfg);}catch(e){ghSetup(cfg,'Connexion impossible : '+e.message,mode);return;}
  if(!ghDlg.open)return;
  const foot='<p class="note" style="margin:10px 0 0">Plans enregistrés dans ton dépôt GitHub privé '+ghEsc(cfg.repo)+'.</p>'+
    '<div class="dlgbtns"><button class="ghost left" data-a="setup">Changer de dépôt ou de jeton</button><button class="ghost" data-a="cancel">Fermer</button></div>';
  const note=t=>{const el=document.getElementById('autosave');if(el)el.textContent=t;};
  if(mode==='save'){
    const def=ghPlanName()||'Plan du studio';
    ghShow('<h3>'+title+'</h3>'+
      '<input type="text" id="ghName" maxlength="80" aria-label="Nom du plan" value="'+ghEsc(def)+'">'+
      '<p class="warn" id="ghWarn" hidden></p>'+
      (files.length?'<p class="note" style="margin:0 0 4px">Plans existants : '+files.map(f=>ghEsc(f.name.replace(/\.json$/i,''))).join(' · ')+'</p>':'')+
      foot.replace('<button class="ghost" data-a="cancel">Fermer</button>','<button class="ghost" data-a="cancel">Annuler</button><button id="ghSave" aria-pressed="true">Enregistrer</button>'));
    const warn=ghDlg.querySelector('#ghWarn'),inp=ghDlg.querySelector('#ghName'),sv=ghDlg.querySelector('#ghSave');
    let confirmFor=null;
    inp.focus();inp.select();
    inp.addEventListener('input',()=>{confirmFor=null;warn.hidden=true;sv.textContent='Enregistrer';});
    inp.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();sv.click();}});
    sv.onclick=async()=>{
      const name=inp.value.trim();if(!name){inp.focus();return;}
      if(files.some(f=>f.name===ghFileName(name))&&confirmFor!==name){confirmFor=name;warn.hidden=false;warn.textContent='Un plan « '+name+' » existe déjà : clique encore sur « Remplacer » pour l’écraser.';sv.textContent='Remplacer';return;}
      sv.disabled=true;sv.textContent='Enregistrement…';
      try{await ghSave(cfg,name);setCurPlan(name);ghDlg.close();if(window.onPlanOpened)window.onPlanOpened(name);note('Plan « '+name+' » enregistré.');}
      catch(e){
        const kept=window.saveLocalCopy?await window.saveLocalCopy(name):null;
        warn.hidden=false;warn.textContent='Problème : '+(e instanceof TypeError?'connexion indisponible':(e&&e.message||e))+(kept?'. Une copie est gardée sur ce PC ('+kept+') ; réessaie quand la connexion est revenue.':'');
        sv.disabled=false;sv.textContent='Enregistrer';
      }
    };
  }else{
    ghShow('<h3>'+title+'</h3>'+(files.length
      ?'<ul class="ghlist">'+files.map((f,i)=>'<li><button class="open" data-i="'+i+'"><span>'+ghEsc(f.name.replace(/\.json$/i,''))+'</span><span class="d">'+Math.max(1,Math.round(f.size/1024))+' Ko</span></button><button class="hist" data-i="'+i+'" title="Voir les versions précédentes de ce plan">Versions</button><button class="del" data-i="'+i+'" title="Supprimer ce plan" aria-label="Supprimer ce plan">Supprimer</button></li>').join('')+'</ul>'
      :'<p>Aucun plan enregistré pour l’instant. Utilise « Enregistrer sous » pour en créer un.</p>')+
      '<p class="warn" id="ghWarn" hidden></p>'+foot);
    const warn=ghDlg.querySelector('#ghWarn'),fail=e=>{warn.hidden=false;warn.textContent='Problème : '+(e&&e.message||e);};
    ghDlg.querySelectorAll('button.open').forEach(b=>b.onclick=async()=>{
      b.disabled=true;
      try{await ghOpen(cfg,files[+b.dataset.i]);ghDlg.close();}catch(e){b.disabled=false;fail(e);}
    });
    ghDlg.querySelectorAll('button.hist').forEach(b=>b.onclick=()=>ghHistory(cfg,files[+b.dataset.i]));
    ghDlg.querySelectorAll('button.del').forEach(b=>b.onclick=async()=>{
      const f=files[+b.dataset.i],name=f.name.replace(/\.json$/i,'');
      if(b.dataset.c!=='1'){   // premier clic : demande de confirmation
        ghDlg.querySelectorAll('button.del').forEach(x=>{x.dataset.c='';x.textContent='Supprimer';});
        b.dataset.c='1';b.textContent='Confirmer';warn.hidden=false;warn.textContent='Supprimer définitivement le plan « '+name+' » ? Clique sur « Confirmer ».';return;
      }
      b.disabled=true;b.textContent='…';
      try{
        await ghDelete(cfg,f);
        if(ghPlanName()===name){setCurPlan('');if(window.onPlanOpened)window.onPlanOpened('');}   // plus de plan courant : « Enregistrer » redemandera un nom
        note('Plan « '+name+' » supprimé.');
        githubDialog('open',files.filter(x=>x!==f));   // retiré de la liste tout de suite
      }
      catch(e){b.disabled=false;b.textContent='Supprimer';fail(e);}
    });
  }
  ghDlg.querySelector('[data-a=setup]').onclick=()=>ghSetup(cfg,'',mode);
}
function ghSetup(cfg,err,mode){
  cfg=cfg||{};
  ghShow('<h3>Connexion à GitHub</h3>'+
    '<p>Les plans sont enregistrés dans un <strong>dépôt privé</strong> (dossier « plans »). À faire une seule fois sur GitHub :</p>'+
    '<p>1. Crée un dépôt privé, par exemple <em>studio-3d-plans</em> (coche « Add a README »).<br>'+
    '2. Settings › Developer settings › Personal access tokens › <em>Fine-grained tokens</em> › Generate new token : '+
    '« Only select repositories » → ce dépôt ; Permissions › Repository › <em>Contents : Read and write</em>.<br>'+
    '3. Colle ici le dépôt et le jeton (à refaire sur chaque PC).</p>'+
    '<input type="text" id="ghRepo" placeholder="compte/dépôt, ex. jfcorse/studio-3d-plans" value="'+ghEsc(cfg.repo||'')+'" aria-label="Dépôt GitHub">'+
    '<input type="text" id="ghTok" placeholder="Jeton github_pat_…" value="'+ghEsc(cfg.token||'')+'" aria-label="Jeton GitHub" autocomplete="off" spellcheck="false">'+
    '<p class="warn" id="ghWarn"'+(err?'':' hidden')+'>'+ghEsc(err||'')+'</p>'+
    '<div class="dlgbtns">'+(cfg.token?'<button class="ghost left" data-a="forget">Oublier sur ce PC</button>':'')+'<button class="ghost" data-a="cancel">Annuler</button><button data-a="ok" aria-pressed="true">Se connecter</button></div>');
  const warn=ghDlg.querySelector('#ghWarn'),ok=ghDlg.querySelector('[data-a=ok]');
  ok.onclick=async()=>{
    const repo=ghDlg.querySelector('#ghRepo').value.trim().replace(/^https?:\/\/github\.com\//,'').replace(/\.git$/,'').replace(/\/$/,'');
    const token=ghDlg.querySelector('#ghTok').value.trim();
    if(!/^[\w.-]+\/[\w.-]+$/.test(repo)){warn.hidden=false;warn.textContent='Le dépôt s\u2019écrit compte/nom, par exemple jfcorse/studio-3d-plans.';return;}
    if(!token){warn.hidden=false;warn.textContent='Colle le jeton créé sur GitHub.';return;}
    ok.disabled=true;ok.textContent='Vérification…';
    try{
      const r=await fetch('https://api.github.com/repos/'+repo,{headers:{Authorization:'Bearer '+token,Accept:'application/vnd.github+json'}});
      if(r.status===401)throw new Error('jeton refusé');
      if(r.status===404)throw new Error('dépôt introuvable (ou le jeton n\u2019y a pas accès)');
      if(!r.ok)throw new Error('GitHub a répondu '+r.status);
      const info=await r.json();
      await ghStore.set({repo,token});
      if(!info.private){warn.hidden=false;warn.textContent='Attention : ce dépôt est public, tes plans seront visibles par tous. Connexion enregistrée quand même.';}
      setTimeout(()=>githubDialog(mode),info.private?0:2500);
    }catch(e){warn.hidden=false;warn.textContent='Connexion impossible : '+e.message;ok.disabled=false;ok.textContent='Se connecter';}
  };
  const fg=ghDlg.querySelector('[data-a=forget]');
  if(fg)fg.onclick=async()=>{await ghStore.set(null);ghDlg.close();};
}
document.getElementById('planGithub').addEventListener('click',()=>githubDialog('open'));
document.getElementById('planGithubSaveAs').addEventListener('click',()=>githubDialog('save'));
document.getElementById('planGithubSave').addEventListener('click',githubSaveQuick);
async function githubFolder(){   // ouvre le dossier des plans du dépôt dans le navigateur
  const cfg=await ghStore.get();
  if(!cfg||!cfg.repo){ghSetup();return;}
  window.open('https://github.com/'+cfg.repo+'/tree/HEAD/plans','_blank');
}
document.getElementById('planGithubFolder').addEventListener('click',githubFolder);
// navigateur : Ctrl+S / Ctrl+O passent aussi par GitHub (dans l'application, c'est le menu Fichier)
if(!window.studioApp)window.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&!e.shiftKey&&(e.key==='s'||e.key==='o')){e.preventDefault();(e.key==='s'?githubSaveQuick:()=>githubDialog('open'))();}});

/* ---------- Application Windows : les plans passent par le menu Fichier ----------
   Dans l'application, « Mes plans » quitte le panneau : Fichier > Nouveau, Ouvrir, Ouvrir récent,
   Enregistrer (Ctrl+S) et Enregistrer sous enregistrent le plan dans un fichier .json.
   Les plans gardés dans l'application restent accessibles dans Fichier > Plans enregistrés dans l'application. */
const desktop=window.studioApp||null;
if(desktop){
  const plansAcc=document.querySelector('details.acc[data-acc="plans"]');
  if(plansAcc){plansAcc.open=false;plansAcc.hidden=true;}   // dans l'application : menu Fichier (Ctrl+O, Ctrl+S)
  let curPath=null,curName='',dirty=false;
  let recTimer=null,recWritten=false;   // copie de récupération (voir plus bas)
  // « modifié » = l'agencement diffère du dernier état ouvert ou enregistré (la vue seule ne compte pas)
  const viewless=()=>{const s=getState();delete s.view;return JSON.stringify(s);};
  let clean=null;const markClean=()=>{clean=viewless();};
  const baseName=p=>(p||'').split(/[\\/]/).pop().replace(/\.json$/i,'');
  const syncTitle=()=>{if(!dirty)dropRecovery();desktop.setDocument({name:curName,path:curPath,dirty});if(window.setDocTitle)window.setDocTitle(curName,dirty);};
  const planData=name=>JSON.stringify({app:'studio-3d',name,savedAt:Date.now(),state:getState()},null,2);
  const showMsg=t=>{const el=document.getElementById('autosave');if(el)el.textContent=t;};
  // l'application a choisi le fichier (Enregistrer / Enregistrer sous) : la page y écrit le plan
  async function saveTo(path){
    const name=baseName(path);
    const r=await desktop.writeFile(path,planData(name));
    if(!r||!r.path)return;
    curPath=r.path;curName=name;dirty=false;markClean();syncTitle();
    showMsg('Plan « '+curName+' » enregistré dans '+curPath);
  }
  /* fenêtres intégrées : pas de boîte de fichiers de Windows (elles figent l'application sur certains PC) */
  const dlg=document.createElement('dialog');dlg.className='appdlg';document.body.appendChild(dlg);
  const esc=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  function showDlg(html){dlg.innerHTML=html;if(!dlg.open)dlg.showModal();}
  function closeDlg(){if(dlg.open)dlg.close();}
  // le plan peut être nommé dès sa création : « Enregistrer » (Ctrl+S) l'enregistre alors sous ce nom
  function startPlan(name){setCurPlan(name||'');curPath=null;curName=name||'';dirty=false;markClean();syncTitle();}
  function newPlan(name){applyPlan(DEFAULT_STATE);startPlan(name);showMsg('Nouveau plan'+(name?' « '+name+' »':'')+' (agencement d\u2019origine).');}
  function newBlank(name){
    applyPlan(Object.assign({},DEFAULT_STATE,{house:{on:true,walls:[],ops:[],rooms:[],seq:1,ceil:2.5}}));
    startPlan(name);showMsg('Plan vierge'+(name?' « '+name+' »':'')+' : dessine tes pièces.');
    if(window.heOpen)heOpen();
  }
  // un plan GitHub de ce nom existe-t-il déjà ? (pour ne pas l'écraser sans le vouloir au premier Ctrl+S)
  async function nameTaken(name){
    try{const cfg=await ghStore.get();if(!cfg||!cfg.repo||!cfg.token)return false;const fn=ghFileName(name);return(await ghList(cfg)).some(f=>f.name===fn);}
    catch(e){return false;}
  }
  function newDialog(){
    showDlg('<h3>Nouveau plan</h3>'+(dirty?'<p>Les modifications'+(curName?' du plan « '+esc(curName)+' »':'')+' qui n’ont pas été enregistrées seront perdues.</p>':'')+
      '<input type="text" id="dlgName" maxlength="80" placeholder="Nom du plan" aria-label="Nom du plan">'+
      '<p class="warn" id="dlgWarn" hidden></p>'+
      '<div class="dlgbtns"><button class="ghost" data-a="cancel">Annuler</button><button data-a="blank" aria-pressed="true">Créer un plan vierge</button></div>'+
      '<p style="margin:14px 0 0;font-size:12px;text-align:right"><a href="#" data-a="studio" style="color:var(--muted);text-decoration:underline">ou partir du modèle Studio Monaccia</a></p>');
    const inp=dlg.querySelector('#dlgName'),warn=dlg.querySelector('#dlgWarn');
    inp.focus();inp.addEventListener('input',()=>{warn.hidden=true;});
    async function go(kind){
      const name=inp.value.trim();
      if(!name){warn.hidden=false;warn.textContent='Donne un nom au plan avant de continuer.';inp.focus();return;}
      dlg.querySelectorAll('button').forEach(x=>x.disabled=true);
      const taken=await nameTaken(name);
      dlg.querySelectorAll('button').forEach(x=>x.disabled=false);
      if(taken){warn.hidden=false;warn.textContent='Un plan « '+name+' » existe déjà sur GitHub : choisis un autre nom.';inp.focus();inp.select();return;}
      closeDlg();kind==='studio'?newPlan(name):newBlank(name);
    }
    inp.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();go('blank');}});
    dlg.querySelector('[data-a=cancel]').onclick=closeDlg;
    dlg.querySelector('[data-a=blank]').onclick=()=>go('blank');
    dlg.querySelector('[data-a=studio]').onclick=e=>{e.preventDefault();go('studio');};
  }
  // chaque étape est aussi notée dans le journal de l'application (Aide > Ouvrir le journal)
  const L=m=>{try{desktop.log&&desktop.log(m);}catch(e){}};
  function saveAsDialog(){
    L('Enregistrer sous : ouverture de la fenêtre');
    const def=curName||planName.value.trim()||'Plan du studio';
    showDlg('<h3>Enregistrer le plan sous</h3><p id="dlgDir">Recherche du dossier des plans…</p>'+
      '<input type="text" id="dlgName" maxlength="80" aria-label="Nom du plan" value="'+esc(def)+'">'+
      '<p class="warn" id="dlgWarn" hidden></p>'+
      '<div class="dlgbtns"><button class="ghost left" data-a="browse">Autre dossier…</button><button class="ghost" data-a="cancel">Annuler</button><button data-a="ok" aria-pressed="true">Enregistrer</button></div>');
    const inp=dlg.querySelector('#dlgName'),warn=dlg.querySelector('#dlgWarn'),ok=dlg.querySelector('[data-a=ok]'),dirEl=dlg.querySelector('#dlgDir');
    const fail=e=>{warn.hidden=false;warn.textContent='Problème : '+(e&&e.message||e);ok.disabled=false;L('Enregistrer sous : erreur '+(e&&e.message||e));};
    desktop.target(def).then(t=>{
      dirEl.innerHTML='Le plan est enregistré dans <strong>'+esc(t.dir)+'</strong>.'+(t.fallback?'<br>Le dossier Documents ne répond pas : dossier de secours de l\u2019application.':'');
    },fail);
    let confirmFor=null;
    inp.focus();inp.select();
    inp.addEventListener('input',()=>{confirmFor=null;warn.hidden=true;ok.textContent='Enregistrer';});
    inp.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();ok.click();}});
    dlg.querySelector('[data-a=cancel]').onclick=closeDlg;
    ok.onclick=async()=>{
      const name=inp.value.trim();if(!name){inp.focus();return;}
      ok.disabled=true;
      try{
        const t=await desktop.target(name);
        if(t.exists&&t.path!==curPath&&confirmFor!==t.path){
          confirmFor=t.path;warn.hidden=false;warn.textContent='Un plan « '+baseName(t.path)+' » existe déjà : clique encore sur « Remplacer » pour l\u2019écraser.';ok.textContent='Remplacer';ok.disabled=false;return;
        }
        closeDlg();await saveTo(t.path);
      }catch(e){fail(e);}
    };
    dlg.querySelector('[data-a=browse]').onclick=async()=>{
      closeDlg();const p=await desktop.browse('save',inp.value.trim()||def);if(p)await saveTo(p);
    };
  }
  async function openDialog(){
    L('Ouvrir : ouverture de la fenêtre');
    showDlg('<h3>Ouvrir un plan</h3><p>Recherche des plans…</p><div class="dlgbtns"><button class="ghost" data-a="cancel">Annuler</button></div>');
    dlg.querySelector('[data-a=cancel]').onclick=closeDlg;
    let files;
    try{files=await desktop.listFiles();}catch(e){files=[];L('Ouvrir : erreur '+(e&&e.message||e));}
    if(!dlg.open)return;
    const fmt=t=>new Date(t).toLocaleString('fr-FR',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});
    showDlg('<h3>Ouvrir un plan</h3>'+(files.length
      ?'<ul>'+files.map((f,i)=>'<li><button data-i="'+i+'" title="'+esc(f.path)+'"><span>'+esc(f.name)+'</span><span class="d">'+fmt(f.mtime)+'</span></button></li>').join('')+'</ul>'
      :'<p>Aucun plan enregistré pour l\u2019instant. Utilise Fichier > Enregistrer sous pour en créer un.</p>')+
      '<div class="dlgbtns"><button class="ghost left" data-a="browse">Autre dossier…</button><button class="ghost" data-a="cancel">Annuler</button></div>');
    dlg.querySelectorAll('li button').forEach(b=>b.onclick=async()=>{
      const f=files[+b.dataset.i];closeDlg();
      try{loadPlanJson(await desktop.readFile(f.path),f.path);}catch(e){desktop.alert(e&&e.plan?e.message:'Ce fichier n\u2019est pas un plan du studio.');}
    });
    const first=dlg.querySelector('li button');if(first)first.focus();
    dlg.querySelector('[data-a=cancel]').onclick=closeDlg;
    dlg.querySelector('[data-a=browse]').onclick=async()=>{
      closeDlg();const p=await desktop.browse('open');
      if(p){try{loadPlanJson(await desktop.readFile(p),p);}catch(e){desktop.alert(e&&e.plan?e.message:'Ce fichier n\u2019est pas un plan du studio.');}}
    };
  }
  // plan ouvert ou enregistré sur GitHub : il devient le plan courant (sans fichier sur le PC)
  window.onPlanOpened=name=>{curPath=null;curName=name;dirty=false;markClean();syncTitle();};
  window.currentPlanName=()=>curName;
  if(!curName&&ghCurName){curName=ghCurName;syncTitle();}   // dernier plan de la séance précédente
  function loadPlanJson(text,path){
    const j=readPlan(text);
    applyPlan(j.st);
    curPath=path||null;curName=path?baseName(path):(j.name||'');dirty=false;markClean();syncTitle();
    showMsg('Plan « '+curName+' » ouvert.');
  }
  desktop.onMenu(async(cmd,arg)=>{
    try{
      if(cmd==='saveTo')await saveTo(arg);
      else if(cmd==='saveAsDialog')await saveAsDialog();
      else if(cmd==='openDialog')await openDialog();
      else if(cmd==='newDialog')newDialog();
      else if(cmd==='githubDialog'||cmd==='githubOpen')await githubDialog('open');
      else if(cmd==='githubSaveAs')await githubDialog('save');
      else if(cmd==='githubSave')await githubSaveQuick();
      else if(cmd==='githubFolder')await githubFolder();
      else if(cmd==='new')newPlan();
      else if(cmd==='news')showNews(true);
      else if(cmd==='shot')await exportShot();
      else if(cmd==='opened')loadPlanJson(arg.data,arg.path);
      else if(cmd==='openPlan'){const p=plansCache.find(x=>x.id===arg);if(p&&p.state){applyPlan(p.state);curPath=null;curName=p.name||'';dirty=true;syncTitle();showMsg('Plan « '+curName+' » ouvert. Fichier > Enregistrer sous pour le garder dans un fichier.');}}
    }catch(e){desktop.alert(e&&e.plan?e.message:cmd==='opened'?'Ce fichier n\u2019est pas un plan du studio.':'L\u2019opération n\u2019a pas abouti : '+(e&&e.message||e));}
  });
  // chaque modification marque le plan comme non enregistré (l'agencement reste sauvegardé automatiquement)
  const _save=save;save=function(){_save();const d=clean===null||viewless()!==clean;if(d!==dirty){dirty=d;syncTitle();}};
  markClean();
  // copie de secours sur ce PC quand GitHub ne répond pas (le plan reste « non enregistré » : Ctrl+S réessaiera GitHub)
  window.saveLocalCopy=async name=>{try{const t=await desktop.target(name);const r=await desktop.writeFile(t.path,planData(name));return r&&r.path||null;}catch(e){return null;}};
  window.renameCurrentPlan=n=>{curName=n;syncTitle();};   // plan ouvert renommé sur GitHub : le titre suit, l'état « modifié » est conservé
  window.markPlanDirty=()=>{dirty=true;syncTitle();scheduleRecovery();};
  // Copie de récupération : tant que le plan n'est pas enregistré, son état est gardé à part toutes les quelques secondes.
  // Après une coupure de courant, l'application propose de le reprendre.
  function writeRecovery(){recTimer=null;try{desktop.recoveryWrite({name:curName,path:curPath,savedAt:Date.now(),state:getState()});recWritten=true;}catch(e){}}
  function scheduleRecovery(){if(!recTimer)recTimer=setTimeout(writeRecovery,4000);}
  function dropRecovery(){clearTimeout(recTimer);recTimer=null;if(recWritten){recWritten=false;try{desktop.recoveryClear();}catch(e){}}}
  const _save2=save;save=function(){_save2();if(dirty)scheduleRecovery();else dropRecovery();};
  (async()=>{
    let rec=null;try{rec=await desktop.recoveryGet();}catch(e){}
    if(!rec||!rec.state||!rec.state.items)return;
    const when=new Date(rec.savedAt).toLocaleString('fr-FR',{day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'});
    showDlg('<h3>Plan non enregistré retrouvé</h3><p>Une copie'+(rec.name?' du plan « '+esc(rec.name)+' »':'')+' a été gardée le '+esc(when)+', mais n’a pas été enregistrée (arrêt brutal ou fermeture sans enregistrer).</p>'+
      '<div class="dlgbtns"><button class="ghost" data-a="drop">Ignorer</button><button data-a="ok" aria-pressed="true">Reprendre cette copie</button></div>');
    dlg.querySelector('[data-a=drop]').onclick=()=>{closeDlg();desktop.recoveryClear();};
    dlg.querySelector('[data-a=ok]').onclick=()=>{
      closeDlg();applyPlan(rec.state);curPath=rec.path||null;curName=rec.name||'';
      dirty=true;recWritten=true;syncTitle();scheduleRecovery();
      showMsg('Copie reprise'+(curName?' (« '+curName+' »)':'')+' : enregistre pour la garder.');
    };
  })();
  // la liste des plans gardés dans l'application alimente le sous-menu du menu Fichier
  const _render=renderPlans;renderPlans=function(list){_render(list);desktop.setPlans(list.map(p=>({id:p.id,name:p.name||'Sans nom'})));};
  renderPlans(plansCache);
  syncTitle();
  window.studioNew=newDialog;   // bouton « Nouveau plan » de la barre du haut
  desktop.ready();
}

