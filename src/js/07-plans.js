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
// texte d'un plan lu sur GitHub : au-delà de 1 Mo (plan avec image importée), « content » arrive vide et il faut passer par le blob
async function ghText(cfg,f){
  if(f&&f.content&&f.encoding!=='none')return b64dec(f.content);
  if(f&&f.sha){const b=await ghCall(cfg,'/git/blobs/'+f.sha);if(b&&b.content)return b64dec(b.content);}
  throw new Error('plan introuvable');
}
const histReset=()=>{if(window.histReset)window.histReset();};   // plan ouvert, créé ou fermé : plus d'annulation vers le plan précédent
// nom d'un plan ouvert : celui du fichier fait foi (un fichier copié ou renommé dans l'explorateur garde l'ancien nom à l'intérieur ;
// le reprendre ferait écraser l'autre plan au prochain Ctrl+S). Le nom intérieur ne sert que s'il donne bien ce fichier.
const pcFileName=n=>(String(n||'').replace(/[<>:"/\\|?*\u0000-\u001f]+/g,' ').replace(/\s+/g,' ').trim()||'Plan du studio').slice(0,80);   // = safeName de main.js
function openedName(inner,fileBase,toFile){return inner&&toFile(inner).toLowerCase()===toFile(fileBase).toLowerCase()?inner:fileBase;}
async function ghSave(cfg,name){
  const path='plans/'+encodeURIComponent(ghFileName(name));
  const old=await ghCall(cfg,path);
  const body={message:'Plan « '+name+' »',content:b64enc(JSON.stringify({app:'studio-3d',name,savedAt:Date.now(),state:getState()},null,2))};
  if(old&&old.sha)body.sha=old.sha;
  await ghCall(cfg,path,{method:'PUT',body:JSON.stringify(body)});
}
async function ghOpen(cfg,file){
  const f=await ghCall(cfg,'plans/'+encodeURIComponent(file.name));
  const j=readPlan(await ghText(cfg,f));
  applyPlan(j.st);histReset();
  const name=openedName(j.name,file.name.replace(/\.json$/i,''),n=>ghFileName(n));setCurPlan(name);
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
      const j=readPlan(await ghText(cfg,f));
      applyPlan(j.st);histReset();setCurPlan(name);if(window.onPlanOpened)window.onPlanOpened(name);
      if(window.markPlanDirty)window.markPlanDirty();
      ghDlg.close();
      const el=document.getElementById('autosave');if(el)el.textContent='Version du '+fmt(c.commit.author.date)+' de « '+name+' » rouverte : enregistre pour la garder.';
    }catch(e){b.disabled=false;warn.hidden=false;warn.textContent='Problème : '+(e&&e.message||e);}
  });
}
const ghDlg=document.createElement('dialog');ghDlg.className='appdlg';document.body.appendChild(ghDlg);
const ghEsc=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
function ghShow(html){ghDlg.classList.remove('setwide');ghDlg.innerHTML=html;if(!ghDlg.open)ghDlg.showModal();ghDlg.querySelectorAll('[data-a=cancel]').forEach(b=>b.onclick=()=>ghDlg.close());}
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
  const txt=await ghText(cfg,old);
  let j;try{j=JSON.parse(txt);}catch(e){throw new Error('plan illisible (fichier abîmé)');}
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
    const def=planDefName();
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
document.getElementById('planGithub').addEventListener('click',()=>planOpenDlg());
document.getElementById('planGithubSaveAs').addEventListener('click',()=>planSaveAsDlg());
document.getElementById('planGithubSave').addEventListener('click',()=>planSaveQuick());
async function githubFolder(){   // ouvre le dossier des plans du dépôt dans le navigateur
  const cfg=await ghStore.get();
  if(!cfg||!cfg.repo){ghSetup();return;}
  window.open('https://github.com/'+cfg.repo+'/tree/HEAD/plans','_blank');
}
document.getElementById('planGithubFolder').addEventListener('click',()=>planFolder());

/* ---------- Où enregistrer les plans (Paramètres) : un dossier sur ce PC, ou GitHub ----------
   Application : un dossier au choix (Documents par défaut, ou celui de OneDrive, Google Drive, Dropbox… que leur application
   synchronise). Navigateur : le plan est téléchargé en fichier .json, et « Ouvrir » relit un fichier choisi. */
const APP=window.studioApp&&window.studioApp.planList?window.studioApp:null;
const STORE_KEY='studio3d-store';
let storeMode='pc';try{if(!APP&&localStorage.getItem(STORE_KEY)==='github')storeMode='github';}catch(e){}
async function storeGet(){
  if(APP){try{const r=await APP.storeGet();storeMode=r.store;return r;}catch(e){}}
  return{store:storeMode,dir:'',places:[]};
}
async function storeSet(v){
  if(APP){const r=await APP.storeSet(v);if(r&&r.error)throw new Error(r.error);storeMode=r.store;return r;}
  storeMode=v.store==='github'?'github':'pc';try{localStorage.setItem(STORE_KEY,storeMode);}catch(e){}
  return{store:storeMode};
}
const storeReady=storeGet();   // le mode est connu avant le premier « Enregistrer »
const planJson=name=>JSON.stringify({app:'studio-3d',name,savedAt:Date.now(),state:getState()},null,2);
const autoNote=t=>{const el=document.getElementById('autosave');if(el)el.textContent=t;};
const planDate=ms=>new Date(ms).toLocaleString('fr-FR',{day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'});
function planOpened(name,how){setCurPlan(name);if(window.onPlanOpened)window.onPlanOpened(name);else if(window.setDocTitle)window.setDocTitle(name,false);autoNote(how);}
// navigateur : téléchargement d'un fichier .json, et lecture d'un fichier choisi
function dlPlan(name){
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([planJson(name)],{type:'application/json'}));a.download=ghFileName(name);
  document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000);
}
function pickPlanFile(){
  const inp=document.createElement('input');inp.type='file';inp.accept='.json,application/json';
  inp.onchange=()=>{const f=inp.files&&inp.files[0];if(!f)return;const rd=new FileReader();
    rd.onload=()=>{try{const j=readPlan(String(rd.result));applyPlan(j.st);histReset();planOpened(j.name||f.name.replace(/\.json$/i,''),'Plan « '+f.name+' » ouvert.');}catch(e){ghShow('<h3>Ouvrir un plan</h3><p class="warn">'+ghEsc(e&&e.message||e)+'</p><div class="dlgbtns"><button class="ghost" data-a="cancel">Fermer</button></div>');}};
    rd.readAsText(f);};
  inp.click();
}
// nom proposé à « Enregistrer sous » (avec la date du jour si le réglage est activé)
function planDefName(){
  const b=ghPlanName()||'Plan du studio';if(!PREFS.nameDate)return b;
  const d=new Date(),p=n=>String(n).padStart(2,'0'),t=d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate());
  return/\d{4}-\d{2}-\d{2}$/.test(b)?b.replace(/\d{4}-\d{2}-\d{2}$/,t):b+' '+t;
}
async function pcSave(name){
  if(!APP){dlPlan(name);planOpened(name,'Plan « '+name+' » téléchargé (dossier Téléchargements).');return;}
  const r=await APP.planSave(name,planJson(name),PREFS.keep);
  planOpened(name,'Plan « '+name+' » enregistré dans '+r.path+'.');
}
async function pcSaveQuick(){
  const name=ghPlanName();if(!name){pcDialog('save');return;}
  try{autoNote('Enregistrement du plan « '+name+' »…');await pcSave(name);}
  catch(e){autoNote('Enregistrement impossible : '+(e&&e.message||e));pcDialog('save',String(e&&e.message||e));}
}
async function pcOpen(f){
  const j=readPlan(await APP.planRead(f.file));applyPlan(j.st);histReset();
  const name=openedName(j.name,f.name,pcFileName);
  planOpened(name,'Plan « '+name+' » ouvert.');
}
// fenêtre « Ouvrir » (liste des plans du dossier) ou « Enregistrer sous » (nom du plan)
async function pcDialog(mode,err){
  if(!APP){if(mode==='save'){const def=planDefName();
      ghShow('<h3>Enregistrer le plan sous</h3><input type="text" id="pcName" maxlength="80" aria-label="Nom du plan" value="'+ghEsc(def)+'"><p class="note" style="margin:0">Dans le navigateur, le plan est téléchargé en fichier .json : pour le rouvrir, Ouvrir › choisis ce fichier.</p><div class="dlgbtns"><button class="ghost" data-a="cancel">Annuler</button><button id="pcGo" aria-pressed="true">Télécharger</button></div>');
      const inp=ghDlg.querySelector('#pcName'),go=ghDlg.querySelector('#pcGo');inp.focus();inp.select();
      inp.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();go.click();}});
      go.onclick=()=>{const n=inp.value.trim();if(!n){inp.focus();return;}ghDlg.close();pcSave(n);};
    }else pickPlanFile();
    return;}
  const title=mode==='save'?'Enregistrer le plan sous':'Ouvrir un plan';
  ghShow('<h3>'+title+'</h3><p>Lecture du dossier des plans…</p><div class="dlgbtns"><button class="ghost" data-a="cancel">Fermer</button></div>');
  let L;try{L=await APP.planList();}catch(e){ghShow('<h3>'+title+'</h3><p class="warn">Le dossier des plans ne répond pas : '+ghEsc(e&&e.message||e)+'</p><div class="dlgbtns"><button class="ghost left" data-a="set">Paramètres…</button><button class="ghost" data-a="cancel">Fermer</button></div>');ghDlg.querySelector('[data-a=set]').onclick=()=>openSettings();return;}
  if(!ghDlg.open)return;
  const files=L.files,gh=await ghStore.get();
  const foot='<p class="note" style="margin:10px 0 0">Dossier des plans : '+ghEsc(L.dir)+'</p>'+
    '<div class="dlgbtns"><button class="ghost left" data-a="folder">Ouvrir le dossier</button><button class="ghost" data-a="set">Paramètres…</button>'+(mode==='save'?'<button class="ghost" data-a="cancel">Annuler</button><button id="pcGo" aria-pressed="true">Enregistrer</button>':'<button class="ghost" data-a="cancel">Fermer</button>')+'</div>';
  if(mode==='save'){
    const def=planDefName();
    ghShow('<h3>'+title+'</h3><input type="text" id="pcName" maxlength="80" aria-label="Nom du plan" value="'+ghEsc(def)+'">'+
      '<p class="warn" id="pcWarn"'+(err?'':' hidden')+'>'+ghEsc(err?'Problème : '+err:'')+'</p>'+
      (files.length?'<p class="note" style="margin:0 0 4px">Plans existants : '+files.map(f=>ghEsc(f.name)).join(' · ')+'</p>':'')+foot);
    const inp=ghDlg.querySelector('#pcName'),warn=ghDlg.querySelector('#pcWarn'),go=ghDlg.querySelector('#pcGo');
    let confirmFor=null;inp.focus();inp.select();
    inp.addEventListener('input',()=>{confirmFor=null;warn.hidden=true;go.textContent='Enregistrer';});
    inp.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();go.click();}});
    go.onclick=async()=>{
      const name=inp.value.trim();if(!name){inp.focus();return;}
      if(confirmFor!==name&&await APP.planExists(name)){confirmFor=name;warn.hidden=false;warn.textContent='Un plan « '+name+' » existe déjà : clique encore sur « Remplacer » pour l’écraser.';go.textContent='Remplacer';return;}
      go.disabled=true;go.textContent='Enregistrement…';
      try{await pcSave(name);ghDlg.close();}
      catch(e){warn.hidden=false;warn.textContent='Problème : '+(e&&e.message||e);go.disabled=false;go.textContent='Enregistrer';}
    };
  }else{
    ghShow('<h3>'+title+'</h3>'+(files.length
      ?'<ul class="ghlist">'+files.map((f,i)=>'<li><button class="open" data-i="'+i+'"><span>'+ghEsc(f.name)+'</span><span class="d">'+planDate(f.mtime)+'</span></button><button class="hist" data-i="'+i+'" title="Renommer ce plan">Renommer</button><button class="del" data-i="'+i+'" title="Supprimer ce plan" aria-label="Supprimer ce plan">Supprimer</button></li>').join('')+'</ul>'
      :'<p>Aucun plan dans ce dossier pour l’instant. Utilise « Enregistrer sous » pour en créer un.</p>')+
      (gh&&gh.repo&&gh.token?'<p class="note" style="margin:8px 0 0">Tes plans sur GitHub : <a href="#" data-a="gh">les ouvrir</a> ou les copier ici depuis Paramètres.</p>':'')+
      '<p class="warn" id="pcWarn" hidden></p>'+foot);
    const warn=ghDlg.querySelector('#pcWarn'),fail=e=>{warn.hidden=false;warn.textContent='Problème : '+(e&&e.message||e);};
    ghDlg.querySelectorAll('button.open').forEach(b=>b.onclick=async()=>{b.disabled=true;try{await pcOpen(files[+b.dataset.i]);ghDlg.close();}catch(e){b.disabled=false;fail(e);}});
    ghDlg.querySelectorAll('button.hist').forEach(b=>b.onclick=()=>pcRenameDlg(files[+b.dataset.i]));
    ghDlg.querySelectorAll('button.del').forEach(b=>b.onclick=async()=>{
      const f=files[+b.dataset.i];
      if(b.dataset.c!=='1'){ghDlg.querySelectorAll('button.del').forEach(x=>{x.dataset.c='';x.textContent='Supprimer';});
        b.dataset.c='1';b.textContent='Confirmer';warn.hidden=false;warn.textContent='Supprimer définitivement le plan « '+f.name+' » ? Clique sur « Confirmer ».';return;}
      b.disabled=true;b.textContent='…';
      try{await APP.planDelete(f.file);if(ghPlanName()===f.name){setCurPlan('');if(window.onPlanOpened)window.onPlanOpened('');}autoNote('Plan « '+f.name+' » supprimé.');pcDialog('open');}
      catch(e){b.disabled=false;b.textContent='Supprimer';fail(e);}
    });
    const g=ghDlg.querySelector('[data-a=gh]');if(g)g.onclick=e=>{e.preventDefault();githubDialog('open');};
  }
  ghDlg.querySelector('[data-a=folder]').onclick=()=>APP.planFolder();
  ghDlg.querySelector('[data-a=set]').onclick=()=>openSettings();
}
function pcRenameDlg(f){
  ghShow('<h3>Renommer « '+ghEsc(f.name)+' »</h3><input type="text" id="pcNew" maxlength="80" aria-label="Nouveau nom" value="'+ghEsc(f.name)+'"><p class="warn" id="pcWarn" hidden></p>'+
    '<div class="dlgbtns"><button class="ghost left" data-a="back">Retour</button><button class="ghost" data-a="cancel">Annuler</button><button id="pcGo" aria-pressed="true">Renommer</button></div>');
  const inp=ghDlg.querySelector('#pcNew'),warn=ghDlg.querySelector('#pcWarn'),go=ghDlg.querySelector('#pcGo');
  inp.focus();inp.select();inp.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();go.click();}});
  ghDlg.querySelector('[data-a=back]').onclick=()=>pcDialog('open');
  go.onclick=async()=>{
    const nn=inp.value.trim();if(!nn){inp.focus();return;}
    go.disabled=true;
    try{await APP.planRename(f.file,nn);if(ghPlanName()===f.name){setCurPlan(nn);if(window.renameCurrentPlan)window.renameCurrentPlan(nn);}pcDialog('open');}
    catch(e){warn.hidden=false;warn.textContent='Problème : '+(e&&e.message||e);go.disabled=false;}
  };
}
// commandes du menu Fichier et des boutons de la barre du haut : vers le dossier ou vers GitHub selon les Paramètres
async function planOpenDlg(){await storeReady;return storeMode==='github'?githubDialog('open'):pcDialog('open');}
async function planSaveQuick(){await storeReady;return storeMode==='github'?githubSaveQuick():pcSaveQuick();}
async function planSaveAsDlg(){await storeReady;return storeMode==='github'?githubDialog('save'):pcDialog('save');}
async function planFolder(){
  await storeReady;if(storeMode==='github')return githubFolder();
  if(APP){const r=await APP.planFolder();if(r&&r.error)autoNote('Dossier des plans : '+r.error);}
  else autoNote('Dans le navigateur, les plans enregistrés sont dans le dossier Téléchargements.');
}
// un plan de ce nom existe-t-il déjà là où l'on enregistre ? (pour ne pas l'écraser sans le vouloir)
async function planNameTaken(name){
  await storeReady;
  try{
    if(storeMode!=='github')return APP?await APP.planExists(name):false;
    const cfg=await ghStore.get();if(!cfg||!cfg.repo||!cfg.token)return false;const fn=ghFileName(name);return(await ghList(cfg)).some(f=>f.name===fn);
  }catch(e){return false;}
}
// rouvre la version enregistrée d'un plan (fenêtre « Plan non enregistré retrouvé ») ; false si elle n'existe pas
async function reopenSaved(name){
  await storeReady;
  if(storeMode==='github'){
    const cfg=await ghStore.get();if(!cfg||!cfg.repo||!cfg.token)return false;
    const fn=ghFileName(name);if(!(await ghList(cfg)).some(f=>f.name===fn))return false;
    await ghOpen(cfg,{name:fn});return true;
  }
  if(!APP)return false;
  const fn=pcFileName(name).toLowerCase(),f=(await APP.planList()).files.find(x=>x.name.toLowerCase()===fn);
  if(!f)return false;
  await pcOpen(f);return true;
}
// copie des plans GitHub dans le dossier (ceux qui y sont déjà ne sont pas remplacés)
async function ghCopyToFolder(cfg,report){
  const list=await ghList(cfg);let n=0,kept=0;
  for(const f of list){
    const name=f.name.replace(/\.json$/i,'');
    report('Copie de « '+name+' » ('+(n+kept+1)+'/'+list.length+')…');
    if(await APP.planExists(name)){kept++;continue;}
    const c=await ghCall(cfg,'plans/'+encodeURIComponent(f.name));
    await APP.planSave(name,await ghText(cfg,c));n++;   // jamais un fichier vide (plan de plus de 1 Mo)
  }
  return{n,kept,total:list.length};
}
/* ---- fenêtre Paramètres ---- */
async function openSettings(){
  ghShow('<h3>Paramètres</h3><p>Lecture des réglages…</p><div class="dlgbtns"><button class="ghost" data-a="cancel">Fermer</button></div>');
  const cur=await storeGet(),gh=await ghStore.get(),ghOk=!!(gh&&gh.repo&&gh.token);
  if(!ghDlg.open)return;
  const opts=[];let sel;
  if(APP){
    cur.places.forEach(p=>opts.push({v:'dir:'+p.dir,t:p.label,d:p.dir}));
    const other=!cur.places.some(p=>p.dir.toLowerCase()===cur.dir.toLowerCase());   // dossier choisi à la main
    opts.push({v:'other',t:'Autre dossier',d:'',other:true});
    sel=cur.store==='github'?'github':other?'other':'dir:'+cur.dir;
  }else{
    opts.push({v:'pc',t:'Sur ce PC',d:'le plan est téléchargé en fichier .json (dossier Téléchargements)'});
    sel=cur.store==='github'?'github':'pc';
  }
  opts.push({v:'github',t:'GitHub (dépôt privé)',d:ghOk?'connecté : '+gh.repo+' ; chaque enregistrement garde une version':'pas encore connecté'});
  const info=APP&&APP.appInfo?await APP.appInfo().catch(()=>null):null;
  const SEL=(id,v,L)=>'<select id="'+id+'">'+L.map(o=>'<option value="'+o[0]+'"'+(String(o[0])===String(v)?' selected':'')+'>'+o[1]+'</option>').join('')+'</select>';
  const NUM=(id,v,lo,hi)=>'<input type="number" id="'+id+'" min="'+lo+'" max="'+hi+'" value="'+v+'" style="width:64px">';
  const CHK=(id,on)=>'<input type="checkbox" id="'+id+'"'+(on?' checked':'')+'>';
  const ROW=(t,h,c)=>'<div class="setrow"><span><b>'+t+'</b>'+(h?'<small>'+h+'</small>':'')+'</span><span class="setctl">'+c+'</span></div>';
  const SPID={'Affichage et cotes':'disp','Plan 2D (nouveaux éléments)':'plan','Détection des murs':'det','Sauvegarde et versions':'save2','Vue 3D et performances':'v3d','Mises à jour et version':'upd'};
  const SEC=t=>'\u0001'+SPID[t]+'\u0001';   // repère de début de page (découpé plus bas)
  const prefsHtml=SEC('Affichage et cotes')+
    ROW('Langue','Les textes connus passent en anglais ; les autres restent en français.',SEL('pfLang',PREFS.lang,[['fr','français'],['en','anglais']]))+
    ROW('Thème','Apparence de l’interface',SEL('pfTheme',PREFS.theme,[['auto','automatique (comme Windows)'],['light','clair'],['dark','sombre']]))+
    ROW('Unité des longueurs','Cotes et longueurs écrites sur le plan 2D.',SEL('pfUnit',PREFS.unit,[['m','mètres (3,45 m)'],['cm','centimètres (345 cm)'],['ft','pieds et pouces (11\'-4")']]))+
    ROW('Cotes des murs (bouton Cotes)','Ce que mesure la cote écrite à l’extérieur de chaque mur.',SEL('pfCotes',PREFS.cotes,[['axe','sur l’axe du mur'],['int','nu intérieur'],['hors','hors tout']]))+
    ROW('Taille du texte des cotes','Cotes, longueurs et étiquettes du plan 2D.',SEL('pfText',PREFS.text,[[0.8,'petit'],[1,'normal'],[1.3,'grand'],[1.6,'très grand']]))+
    SEC('Plan 2D (nouveaux éléments)')+
    ROW('Aimantation au démarrage','',CHK('pfSnap',PREFS.snap!==false))+
    ROW('Pas de l’aimantation','Les éléments se calent sur ce pas (Alt la désactive pendant un geste).',SEL('pfSnapCm',PREFS.snapCm,[[1,'1 cm'],[2,'2 cm'],[5,'5 cm'],[10,'10 cm'],[25,'25 cm']]))+
    ROW('Afficher la grille','',CHK('pfGrid',PREFS.grid!==false))+
    ROW('Pas de la grille','',SEL('pfGridCm',PREFS.gridCm,[[0,'automatique selon le zoom'],[5,'5 cm'],[10,'10 cm'],[25,'25 cm'],[50,'50 cm']]))+
    ROW('Épaisseur des nouveaux murs (cm)','',NUM('pfWallT',PREFS.wallT,3,60))+
    ROW('Hauteur des nouveaux murs (cm)','0 = hauteur du plafond du niveau.',NUM('pfWallH',PREFS.wallH,0,600))+
    ROW('Porte : largeur × hauteur (cm)','Valeurs proposées à la pose ; chaque élément se règle ensuite.',NUM('pfDoorW',PREFS.doorW,50,300)+' × '+NUM('pfDoorH',PREFS.doorH,150,300))+
    ROW('Fenêtre : largeur × hauteur × allège (cm)','',NUM('pfWinW',PREFS.winW,30,400)+' × '+NUM('pfWinH',PREFS.winH,30,300)+' × '+NUM('pfWinSill',PREFS.winSill,0,200))+
    SEC('Détection des murs')+
    ROW('Sensibilité','« Prudente » évite les faux murs, « sensible » retrouve plus de cloisons fines.',SEL('pfDetect',PREFS.detect,[['prudente','prudente'],['normale','normale'],['sensible','sensible']]))+
    ROW('Échelle du plan importé','',SEL('pfScale',PREFS.scale,[['auto','lue automatiquement sur les cotes'],['ask','demandée à chaque fois']]))+
    SEC('Sauvegarde et versions')+
    ROW('Enregistrer le plan tout seul','Seulement pour un plan déjà enregistré et modifié.',SEL('pfAuto',PREFS.auto,[[0,'jamais'],[2,'toutes les 2 minutes'],[5,'toutes les 5 minutes'],[10,'toutes les 10 minutes']]))+
    (APP?ROW('Garder les anciennes versions','Avant chaque enregistrement, l’ancienne version est mise de côté (dossier Versions).',SEL('pfKeep',PREFS.keep,[[0,'aucune'],[5,'les 5 dernières'],[10,'les 10 dernières']])):'')+
    ROW('Ajouter la date au nom proposé','Pour « Enregistrer sous » : « Plan du studio 2026-12-15 ».',CHK('pfNameDate',!!PREFS.nameDate))+
    SEC('Vue 3D et performances')+
    ROW('Qualité','Ombres, résolution : à baisser sur un PC modeste.',SEL('pfQuality',PREFS.quality,[['haute','haute'],['moyenne','moyenne'],['basse','basse (sans ombres)']]))+
    ROW('Vitesse de déplacement (promenade)','',SEL('pfWalk',PREFS.walk,[[0.6,'lente'],[1,'normale'],[1.5,'rapide'],[2,'très rapide']]))+
    ROW('Sensibilité de la souris','Rotation de la vue et regard en promenade.',SEL('pfMouse',PREFS.mouse,[[0.5,'faible'],[1,'normale'],[1.5,'forte'],[2,'très forte']]))+
    SEC('Mises à jour et version')+
    ROW('Version installée',info?'':'Dans un navigateur : pas de mise à jour automatique.',info?'<b>'+ghEsc(info.version)+'</b>':'')+
    (info&&info.canUpdate?ROW('Mises à jour automatiques','Vérifie les nouvelles versions au démarrage et toutes les 4 heures.',CHK('pfUpd',info.autoUpdate!==false))+
      '<div class="setrow"><button type="button" class="ghost" data-a="upd">Rechercher une mise à jour</button><button type="button" class="ghost" data-a="news">Voir les nouveautés</button></div>':
      '<div class="setrow"><button type="button" class="ghost" data-a="news">Voir les nouveautés</button>'+(info?'<button type="button" class="ghost" data-a="upd">Rechercher une mise à jour</button>':'')+'</div>')+
    '';
  const storeHtml=    '<p class="note" style="margin:0 0 8px">Où vont les plans quand tu cliques sur Enregistrer (Ctrl+S), et où « Ouvrir » les cherche.</p>'+
    '<div class="setlist">'+opts.map(o=>'<label class="setopt"><input type="radio" name="store" value="'+ghEsc(o.v)+'"'+(o.v===sel?' checked':'')+'><span><b>'+ghEsc(o.t)+'</b>'+(o.d?'<small>'+ghEsc(o.d)+'</small>':'')+
      (o.other?'<input type="text" id="setDir" placeholder="Chemin du dossier, ex. D:\\Plans" value="'+ghEsc(sel==='other'?cur.dir:'')+'" spellcheck="false">':'')+
      (o.v==='github'?'<button type="button" class="ghost" data-a="ghsetup" style="margin-top:4px">'+(ghOk?'Changer de dépôt ou de jeton':'Se connecter à GitHub')+'</button>':'')+'</span></label>').join('')+'</div>'+
    (APP?'<p class="note" style="margin:8px 0 0">Avec OneDrive, Google Drive ou Dropbox, leur application synchronise ce dossier : tes plans sont sauvegardés en ligne et se retrouvent sur tes autres PC. Ces dossiers ne sont proposés que si l’application du drive est installée sur ce PC.</p>':'')+
    (APP&&ghOk?'<p style="margin:10px 0 0"><button type="button" class="ghost" data-a="ghcopy">Copier mes plans GitHub dans le dossier choisi</button></p>':'')+'';
  const pg={};{const a=prefsHtml.split('\u0001');for(let i=1;i<a.length;i+=2)pg[a[i]]=a[i+1];}
  // pages : [id, titre dans le menu, titre de la page, icône, contenu]
  const IC_=d=>'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true">'+d+'</svg>';
  const PAGES=[
    ['disp','Affichage et cotes','Apparence de l’application et façon d’écrire les longueurs sur le plan.',IC_('<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21h8M12 17v4"/>'),pg.disp],
    ['plan','Plan 2D','Valeurs proposées quand tu dessines : aimantation, grille, murs, portes et fenêtres.',IC_('<path d="M4 20 20 4M4 20h6M4 20v-6"/>'),pg.plan],
    ['det','Détection des murs','Lecture d’un plan importé (image ou PDF).',IC_('<path d="M4 4h16v16H4zM4 12h16M12 4v16"/>'),pg.det],
    ['store','Enregistrement','Où vont les plans, sauvegarde automatique et anciennes versions.',IC_('<path d="M5 3h11l3 3v15H5zM8 3v6h7V3M8 21v-7h8v7"/>'),storeHtml+pg.save2],
    ['v3d','Vue 3D','Qualité, vitesse de promenade et souris.',IC_('<path d="M12 3 3 8l9 5 9-5zM3 13l9 5 9-5"/>'),pg.v3d],
    ['upd','Mises à jour','Version installée et nouveautés.',IC_('<path d="M4 12a8 8 0 0 1 14-5l2-2v6h-6l2.3-2.3A5.5 5.5 0 1 0 17.5 14"/>'),pg.upd]
  ];
  ghShow('<div class="setdlg"><nav class="setnav" aria-label="Catégories"><h3>Paramètres</h3>'+
    PAGES.map((q,i)=>'<button type="button" class="snav" data-sn="'+q[0]+'" aria-pressed="'+(i===0)+'">'+q[3]+q[1]+'</button>').join('')+
    '<span class="grow"></span><button type="button" class="snav danger" data-a="reset">'+IC_('<path d="M4 12a8 8 0 1 0 3-6.2M4 4v5h5"/>')+'Réinitialiser…</button></nav>'+
    '<section class="setmain"><div class="setscroll">'+
    PAGES.map((q,i)=>'<div class="setpane" data-sp="'+q[0]+'"'+(i?' hidden':'')+'><h2>'+q[1]+'</h2><p class="sdesc">'+q[2]+'</p>'+q[4]+'</div>').join('')+'</div>'+
    '<p class="warn" id="setWarn" hidden></p>'+
    '<div class="dlgbtns"><span class="setver">'+(info?'Version '+ghEsc(info.version):'')+'</span><button class="ghost" data-a="cancel">Annuler</button><button data-a="ok" aria-pressed="true">Enregistrer</button></div></section></div>');
  ghDlg.classList.add('setwide');
  ghDlg.querySelectorAll('[data-sn]').forEach(b=>b.onclick=()=>{
    ghDlg.querySelectorAll('[data-sn]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));
    ghDlg.querySelectorAll('.setpane').forEach(d=>d.hidden=d.dataset.sp!==b.dataset.sn);
    ghDlg.querySelector('.setscroll').scrollTop=0;
  });
  const warn=ghDlg.querySelector('#setWarn'),dirIn=ghDlg.querySelector('#setDir');
  const say=(t,bad)=>{warn.hidden=false;warn.textContent=t;warn.style.color=bad?'':'var(--muted)';};
  if(dirIn)dirIn.addEventListener('focus',()=>{ghDlg.querySelector('input[value=other]').checked=true;});
  const choice=()=>{const r=ghDlg.querySelector('input[name=store]:checked');const v=r?r.value:'pc';
    if(v==='github')return{store:'github',dir:cur.custom||''};
    if(v==='other')return{store:'pc',dir:dirIn.value.trim()};
    if(v.startsWith('dir:'))return{store:'pc',dir:v.slice(4)};
    return{store:'pc'};};
  const gs=ghDlg.querySelector('[data-a=ghsetup]');if(gs)gs.onclick=()=>ghSetup(gh,'','open');
  const ok=ghDlg.querySelector('[data-a=ok]');
  ok.onclick=async()=>{
    const c=choice();
    if(c.store==='pc'&&APP&&!c.dir){say('Indique le chemin du dossier.',true);if(dirIn)dirIn.focus();return;}
    const q=id=>ghDlg.querySelector('#'+id);
    const nv=(id,d,lo,hi)=>{const v=parseFloat(q(id).value);return isFinite(v)?Math.min(hi,Math.max(lo,v)):d;};
    const keepEl=q('pfKeep');
    prefsSet({lang:q('pfLang').value,theme:q('pfTheme').value,unit:q('pfUnit').value,cotes:q('pfCotes').value,text:+q('pfText').value,
      snap:q('pfSnap').checked,snapCm:+q('pfSnapCm').value,grid:q('pfGrid').checked,gridCm:+q('pfGridCm').value,
      wallT:nv('pfWallT',10,3,60),wallH:nv('pfWallH',0,0,600),doorW:nv('pfDoorW',90,50,300),doorH:nv('pfDoorH',204,150,300),winW:nv('pfWinW',120,30,400),winH:nv('pfWinH',120,30,300),winSill:nv('pfWinSill',90,0,200),
      detect:q('pfDetect').value,scale:q('pfScale').value,auto:+q('pfAuto').value,keep:keepEl?+keepEl.value:PREFS.keep,nameDate:q('pfNameDate').checked,
      quality:q('pfQuality').value,walk:+q('pfWalk').value,mouse:+q('pfMouse').value});
    const upd=q('pfUpd');if(upd&&info&&upd.checked!==(info.autoUpdate!==false))APP.setAutoUpdate(upd.checked).catch(()=>{});
    autoSaveStart();
    if(c.store==='github'&&!ghOk){ghSetup(gh,'','open');await storeSet(c).catch(()=>{});return;}
    ok.disabled=true;
    try{const r=await storeSet(c);ghDlg.close();autoNote(r.store==='github'?'Les plans s’enregistrent maintenant sur GitHub.':'Les plans s’enregistrent maintenant '+(r.dir?'dans '+r.dir:'sur ce PC')+'.');}
    catch(e){say('Problème : '+(e&&e.message||e),true);ok.disabled=false;}
  };
  const bt=a=>ghDlg.querySelector('[data-a='+a+']');
  if(bt('upd'))bt('upd').onclick=()=>{APP.checkUpdates();say('Recherche d’une mise à jour… (une fenêtre indiquera le résultat)');};
  if(bt('news'))bt('news').onclick=()=>{ghDlg.close();showNews(true);};
  if(bt('reset'))bt('reset').onclick=()=>{
    const b=bt('reset');
    if(!b.dataset.sure){b.dataset.sure='1';b.lastChild.textContent='Confirmer ? (clique encore)';setTimeout(()=>{if(b.isConnected){delete b.dataset.sure;b.lastChild.textContent='Réinitialiser…';}},4000);return;}
    prefsSet(PREFS_DEF);autoSaveStart();openSettings();
  };
  const cp=ghDlg.querySelector('[data-a=ghcopy]');
  if(cp)cp.onclick=async()=>{
    const c=choice();if(c.store!=='pc'||!c.dir){say('Choisis d’abord un dossier (pas GitHub).',true);return;}
    cp.disabled=ok.disabled=true;
    try{await storeSet(c);const r=await ghCopyToFolder(gh,t=>say(t));
      say(r.n+' plan(s) copié(s) dans le dossier'+(r.kept?', '+r.kept+' déjà présent(s) gardé(s) tel(s) quel(s)':'')+'.');}
    catch(e){say('Copie interrompue : '+(e instanceof TypeError?'connexion indisponible':(e&&e.message||e)),true);}
    cp.disabled=ok.disabled=false;
  };
}
window.openSettings=openSettings;
PREFS_HOOKS.push(()=>autoSaveStart());
// sauvegarde automatique : toutes les N minutes, si le plan a un nom et des modifications non enregistrées
let autoSaveT=null,autoSaveLast=Date.now();
function autoSaveStart(){
  clearInterval(autoSaveT);autoSaveT=null;autoSaveLast=Date.now();
  const mins=PREFS.auto;if(!(mins>0))return;
  autoSaveT=setInterval(()=>{
    if(Date.now()-autoSaveLast<mins*60000-1000)return;
    const ds=document.getElementById('docState');
    if(ds&&ds.classList.contains('dirty')&&ghPlanName()&&!document.querySelector('dialog[open]')){autoSaveLast=Date.now();planSaveQuick();}
  },20000);
}
autoSaveStart();
// navigateur : Ctrl+S / Ctrl+O (dans l'application, c'est le menu Fichier)
if(!window.studioApp)window.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&!e.shiftKey&&(e.key==='s'||e.key==='o')){e.preventDefault();(e.key==='s'?planSaveQuick:planOpenDlg)();}});

/* ---------- Application Windows : les plans passent par le menu Fichier ----------
   Fichier > Nouveau plan, Ouvrir, Enregistrer (Ctrl+S) et Enregistrer sous utilisent le dossier des plans ou GitHub (Paramètres, voir plus haut).
   Ici : titre de la fenêtre, état « modifié », copie de récupération, copie de secours sur ce PC. */
const desktop=window.studioApp||null;
if(desktop){
  let curPath=null,curName='',dirty=false;
  let recTimer=null,recWritten=false;   // copie de récupération (voir plus bas)
  // « modifié » = l'agencement diffère du dernier état ouvert ou enregistré (la vue seule ne compte pas)
  const viewless=()=>{const s=getState();delete s.view;return JSON.stringify(s);};
  // l'empreinte du dernier état enregistré est gardée d'une séance à l'autre : au lancement suivant (après une coupure de courant,
  // « Fermer sans enregistrer » ou Recharger), l'agencement repris de la sauvegarde automatique est comparé à cette empreinte
  const CLEAN_KEY='studio3d-clean';
  const fp=s=>{let h=0x811c9dc5;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return(h>>>0).toString(36)+'.'+s.length;};
  let clean=null,cleanFp=null;   // clean : état enregistré (texte) ; s'il est inconnu (lancement), seule son empreinte sert
  const markClean=()=>{clean=viewless();cleanFp=fp(clean);try{localStorage.setItem(CLEAN_KEY,cleanFp);}catch(e){}};
  const isDirty=()=>{const v=viewless();return clean!==null?v!==clean:cleanFp?fp(v)!==cleanFp:true;};
  const syncTitle=()=>{if(!dirty)dropRecovery();desktop.setDocument({name:curName,path:curPath,dirty});if(window.setDocTitle)window.setDocTitle(curName,dirty);};
  const planData=name=>JSON.stringify({app:'studio-3d',name,savedAt:Date.now(),state:getState()},null,2);
  const showMsg=t=>{const el=document.getElementById('autosave');if(el)el.textContent=t;};
  /* fenêtres intégrées : pas de boîte de fichiers de Windows (elles figent l'application sur certains PC) */
  const dlg=document.createElement('dialog');dlg.className='appdlg';document.body.appendChild(dlg);
  const esc=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  function showDlg(html){dlg.innerHTML=html;if(!dlg.open)dlg.showModal();}
  function closeDlg(){if(dlg.open)dlg.close();}
  // le plan peut être nommé dès sa création : « Enregistrer » (Ctrl+S) l'enregistre alors sous ce nom
  function startPlan(name){histReset();setCurPlan(name||'');curPath=null;curName=name||'';dirty=false;markClean();syncTitle();}
  function newPlan(name){applyPlan(DEFAULT_STATE);startPlan(name);showMsg('Nouveau plan'+(name?' « '+name+' »':'')+' (agencement d\u2019origine).');}
  const blankState=()=>Object.assign({},DEFAULT_STATE,{house:{on:true,walls:[],ops:[],rooms:[],seq:1,ceil:2.5}});
  // Fermer le plan : plan vide, sans nom (pas de retour au studio d'origine ; la confirmation « modifications non enregistrées » est posée par le menu)
  function closePlan(){
    if(window.heIsOpen&&heIsOpen())heClose();
    applyPlan(blankState());startPlan('');showMsg('Plan fermé. Fichier › Nouveau plan ou Ouvrir pour continuer.');
  }
  function newBlank(name){
    applyPlan(blankState());
    startPlan(name);showMsg('Plan vierge'+(name?' « '+name+' »':'')+' : dessine tes pièces.');
    if(window.heOpen)heOpen();
  }
  const nameTaken=planNameTaken;   // un plan de ce nom existe-t-il déjà ? (pour ne pas l'écraser au premier Ctrl+S)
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
      if(taken){warn.hidden=false;warn.textContent='Un plan « '+name+' » existe déjà'+(storeMode==='github'?' sur GitHub':' dans le dossier des plans')+' : choisis un autre nom.';inp.focus();inp.select();return;}
      closeDlg();kind==='studio'?newPlan(name):newBlank(name);
    }
    inp.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();go('blank');}});
    dlg.querySelector('[data-a=cancel]').onclick=closeDlg;
    dlg.querySelector('[data-a=blank]').onclick=()=>go('blank');
    dlg.querySelector('[data-a=studio]').onclick=e=>{e.preventDefault();go('studio');};
  }
  // plan ouvert ou enregistré : il devient le plan courant
  window.onPlanOpened=name=>{curPath=null;curName=name;dirty=false;markClean();syncTitle();};
  window.currentPlanName=()=>curName;
  if(!curName&&ghCurName){curName=ghCurName;syncTitle();}   // dernier plan de la séance précédente
  desktop.onMenu(async(cmd,arg)=>{
    try{
      if(cmd==='newDialog')newDialog();
      else if(cmd==='planOpen'||cmd==='githubDialog'||cmd==='githubOpen')await planOpenDlg();
      else if(cmd==='planSaveAs'||cmd==='githubSaveAs')await planSaveAsDlg();
      else if(cmd==='planSave'||cmd==='githubSave')await planSaveQuick();
      else if(cmd==='planFolder'||cmd==='githubFolder')await planFolder();
      else if(cmd==='settings')await openSettings();
      else if(cmd==='closePlan')closePlan();
      else if(cmd==='new')newPlan();
      else if(cmd==='news')showNews(true);
      else if(cmd==='shot')await exportShot();
    }catch(e){desktop.alert(e&&e.plan?e.message:'L\u2019opération n\u2019a pas abouti : '+(e&&e.message||e));}
  });
  // chaque modification marque le plan comme non enregistré (l'agencement reste sauvegardé automatiquement)
  const _save=save;save=function(){_save();const d=isDirty();if(d!==dirty){dirty=d;syncTitle();}};
  // lancement : l'agencement affiché vient de la sauvegarde automatique ; il n'est « enregistré » que s'il correspond au dernier enregistrement
  {let was=null;try{was=localStorage.getItem(CLEAN_KEY);}catch(e){}
    if(was&&was!==fp(viewless())){cleanFp=was;dirty=true;}   // modifications non enregistrées de la séance précédente
    else markClean();}   // (sans empreinte : version d'avant cette vérification, l'état affiché sert de référence)
  // mode GitHub : copie de secours sur ce PC quand GitHub ne répond pas (le plan reste « non enregistré » : Ctrl+S réessaiera GitHub)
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
      '<p class="warn" id="dlgWarn" hidden></p>'+
      '<div class="dlgbtns"><button class="ghost" data-a="drop">'+(rec.name?'Revenir à la version enregistrée':'Ignorer (plan vide)')+'</button><button data-a="ok" aria-pressed="true">Reprendre cette copie</button></div>');
    // ignorer la copie : retour à la version enregistrée du plan (ou à un plan vide s'il n'a jamais été enregistré)
    dlg.querySelector('[data-a=drop]').onclick=async()=>{
      const btns=dlg.querySelectorAll('button'),warn=dlg.querySelector('#dlgWarn');
      if(!rec.name){closeDlg();desktop.recoveryClear();closePlan();return;}
      btns.forEach(b=>b.disabled=true);warn.hidden=false;warn.textContent='Ouverture de la version enregistrée…';
      let err=null;try{if(!await reopenSaved(rec.name))err='plan « '+rec.name+' » introuvable';}catch(e){err=e&&e.message||String(e);}
      if(!err){closeDlg();desktop.recoveryClear();return;}
      btns.forEach(b=>b.disabled=false);warn.textContent='Version enregistrée impossible à ouvrir : '+err+'. Tu peux reprendre la copie.';
    };
    dlg.querySelector('[data-a=ok]').onclick=()=>{
      closeDlg();applyPlan(rec.state);histReset();curPath=rec.path||null;curName=rec.name||'';
      dirty=true;recWritten=true;syncTitle();scheduleRecovery();
      showMsg('Copie reprise'+(curName?' (« '+curName+' »)':'')+' : enregistre pour la garder.');
    };
  })();
  syncTitle();
  window.studioNew=newDialog;   // bouton « Nouveau plan » de la barre du haut
  desktop.ready();
}

