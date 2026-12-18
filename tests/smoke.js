// Test de démarrage : charge studio-3d.html dans Electron (fenêtre invisible), avec un faux window.studioApp,
// et vérifie que la page démarre sans erreur et que les fonctions principales du menu répondent.
//   npx electron tests/smoke.js        (ou : npm test)
const { app, BrowserWindow } = require('electron');
const path = require('path');

app.disableHardwareAcceleration();   // WebGL logiciel : même comportement sur un PC et sur le serveur de publication

const problems = [];
const checks = [];
const sleep = ms => new Promise(r => setTimeout(r, ms));
const check = (name, ok, detail) => { checks.push({ name, ok: !!ok }); if (!ok) problems.push(name + (detail ? ' : ' + detail : '')); };

app.whenReady().then(async () => {
  const win = new BrowserWindow({
    show: false, width: 1280, height: 800,
    webPreferences: { contextIsolation: true, sandbox: true, preload: path.join(__dirname, 'fake-preload.js'), partition: 'test-' + Date.now() },
  });
  const wc = win.webContents;
  // Electron 33 : arguments séparés ; versions récentes : un objet événement
  wc.on('console-message', (...a) => {
    const e = a[0], d = e && e.message !== undefined ? e : { level: a[1], message: a[2], lineNumber: a[3] };
    const lvl = typeof d.level === 'string' ? { error: 3, warning: 2 }[d.level] || 0 : d.level;
    if (lvl >= 3) problems.push('erreur dans la page : ' + String(d.message).slice(0, 300) + (d.lineNumber ? ' (ligne ' + d.lineNumber + ')' : ''));
  });
  wc.on('render-process-gone', (_, d) => problems.push('page arrêtée : ' + d.reason));
  wc.on('did-fail-load', (_, code, desc) => problems.push('chargement impossible : ' + desc));

  const run = code => wc.executeJavaScript(code, true);
  const timer = setTimeout(() => { console.error('Délai dépassé (240 s) après ' + checks.length + ' vérifications ; dernière : ' + (checks.length ? checks[checks.length - 1].name : 'aucune')); app.exit(2); }, 240000);

  try {
    await win.loadFile(path.join(__dirname, '..', 'studio-3d.html'));
    await sleep(3000);   // la fenêtre « Nouveautés » s'ouvre après 1,5 s

    check('la page affiche la vue 3D (canvas)', await run("!!document.querySelector('canvas')"));
    check('pas de message d’erreur WebGL / bibliothèques', await run("getComputedStyle(document.getElementById('err')).display!=='grid'"));
    check('le pont application est branché (ready)', (await run('studioApp.__calls()')).some(c => c[0] === 'ready'));

    // Nouveautés : s'ouvre au premier lancement, avec une puce par nouveauté
    const news = await run("(()=>{const d=document.querySelector('dialog.news[open]');if(!d)return null;const ul=d.querySelector('ul');return{li:d.querySelectorAll('li').length,style:getComputedStyle(ul).listStyleType,display:getComputedStyle(ul).display}})()");
    check('la fenêtre Nouveautés s’ouvre au premier lancement', !!news);
    check('chaque nouveauté a une puce', news && news.li >= 1 && news.style === 'disc' && news.display === 'block', JSON.stringify(news));
    await run("document.querySelector('dialog.news [data-a=ok]').click()");
    check('la fenêtre Nouveautés se ferme', await run("!document.querySelector('dialog.news[open]')"));

    // Fichier > Nouveau plan : le nom est obligatoire
    await run("studioApp.__trigger('newDialog')");
    await sleep(200);
    check('« Nouveau plan » ouvre sa fenêtre avec un champ de nom', await run("!!document.querySelector('dialog[open] #dlgName')"));
    await run("document.querySelector('dialog[open] [data-a=blank]').click()");
    await sleep(300);
    check('un nom vide est refusé', await run("(()=>{const w=document.querySelector('dialog[open] #dlgWarn');return !!w&&!w.hidden&&/nom/i.test(w.textContent)})()"));
    await run("document.querySelector('dialog[open] [data-a=cancel]').click()");

    // plan de maison : le catalogue de meubles se construit, et chaque modèle s'ajoute sans erreur 3D
    await run("studioApp.__trigger('newDialog')");
    await sleep(200);
    await run("document.querySelector('dialog[open] #dlgName').value='Plan de test';document.querySelector('dialog[open] [data-a=blank]').click()");
    await sleep(800);
    check('un plan vierge nommé est créé', await run("document.body.classList.contains('custom')"));
    const cat = await run("(()=>{const c=document.getElementById('furnCat');const g=c.querySelectorAll('details.fcgrp');return{groups:g.length,buttons:c.querySelectorAll('[data-fk]').length,openAtStart:c.querySelectorAll('details.fcgrp[open]').length}})()");
    check('le catalogue 3D est en groupes repliables, fermés au départ', cat.groups >= 9 && cat.openAtStart === 0, JSON.stringify(cat));
    check('le catalogue propose au moins 50 meubles', cat.buttons >= 50, String(cat.buttons));
    const before = problems.length;
    const added = await run("(()=>{const b=[...document.querySelectorAll('#furnCat [data-fk]')];b.forEach(x=>x.click());return b.length})()");
    await sleep(1500);
    check('chaque meuble du catalogue s’ajoute sans erreur (' + added + ' modèles)', problems.length === before, problems.slice(before).join(' | '));
    await run("document.querySelectorAll('dialog[open]').forEach(d=>d.close())");

    // niveaux : on ajoute un étage, on y revient, on supprime
    check('la barre des niveaux propose un seul niveau au départ', await run("document.querySelectorAll('.lvbar .lvchip:not(.add):not(.vis):not(.del)').length") === 1);
    await run("document.querySelector('.lvbar .add').click()");
    await sleep(600);
    check('« + Étage » crée un deuxième niveau et l’affiche', await run("(()=>{const c=[...document.querySelectorAll('.lvbar .lvchip:not(.add):not(.vis):not(.del)')];return c.length===2&&c[1].getAttribute('aria-pressed')==='true'})()"));
    await run("document.querySelector('.lvbar .lvchip').click()");
    await sleep(400);
    check('on revient au rez-de-chaussée', await run("document.querySelector('.lvbar .lvchip').getAttribute('aria-pressed')==='true'"));
    // plan 2D : gestion des niveaux dans la colonne de droite, outils « zone sans mur »
    const bef2 = problems.length;
    await run('heOpen()');
    await sleep(500);
    // assistants de test : outils du rail de gauche (menus volants) et onglets du panneau de droite
    await run(`window.__ui={
      tool(k){let b=document.querySelector('#hOv .tools [data-t="'+k+'"]');
        if(!b){const g=[...document.querySelectorAll('#hOv .tools .rb')].find(x=>(x.dataset.keys||'').split(' ').includes(k));g.click();b=document.querySelector('#hOv .rpop [data-t="'+k+'"]');}
        b.click();},
      tab(n){document.querySelector('#hOv .stabs [data-tab="'+n+'"]').click();}};0`);
    check('le plan 2D a un rail d’outils à gauche et trois onglets à droite (Sélection, Plan, Niveaux)', await run("document.querySelectorAll('#hOv .tools .rb').length>=8&&[...document.querySelectorAll('#hOv .stabs button')].map(b=>b.textContent).join('|')==='Sélection|Plan|Niveaux'"));
    const rule = await run(`(()=>{const t=[...document.querySelectorAll('#hOv g.rule text')].map(e=>e.textContent);return{n:t.length,m:t.includes('m'),t:t.slice(0,6)}})()`);
    check('le plan 2D affiche des règles graduées en mètres', rule.n > 6 && rule.m, JSON.stringify(rule));
    await run('__ui.tab("niv")');
    check('le plan 2D gère les niveaux dans l’onglet Niveaux', await run("document.querySelectorAll('#hOv .side .lvcard').length") === 2);
    await run('__ui.tab("sel")');
    check('le plan 2D propose les zones sans mur (menu Zones)', await run("(()=>{[...document.querySelectorAll('#hOv .tools .rb')].find(b=>/^Zones/.test(b.textContent)).click();const n=document.querySelectorAll('#hOv .rpop button').length;document.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));return n})()") === 2);
    await run('__ui.tool("zrect")');
    // image de plan importée : réduite, affichée, mise à l'échelle, enregistrée avec le plan
    const bg = await run(`(async()=>{
      const c=document.createElement('canvas');c.width=400;c.height=200;const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,400,200);g.strokeRect(20,20,360,160);
      const blob=await new Promise(r=>c.toBlob(r,'image/png')),dt=new DataTransfer();dt.items.add(new File([blob],'plan.png',{type:'image/png'}));
      const inp=document.getElementById('bgFile');inp.files=dt.files;inp.dispatchEvent(new Event('change'));
      await new Promise(r=>setTimeout(r,600));
      const im=document.querySelector('#hOv svg.plan image'),svg=document.querySelector('#hOv svg.plan'),ctm=svg.getScreenCTM();
      const ev=(t,x,y)=>{const p=svg.createSVGPoint();p.x=x;p.y=y;const q=p.matrixTransform(ctm);svg.dispatchEvent(new PointerEvent(t,{bubbles:true,clientX:q.x,clientY:q.y,button:0,pointerId:1}));};
      const w0=+im.getAttribute('width'),tr=im.getAttribute('transform').match(/translate\\(([-\\d.e]+) ([-\\d.e]+)\\)/),cx=+tr[1],cz=+tr[2];
      ev('pointerdown',cx-1,cz);ev('pointerup',cx-1,cz);ev('pointerdown',cx+1,cz);ev('pointerup',cx+1,cz);   // deux points distants de 2 m sur le plan
      const di=document.querySelector('#hOv .side input[type=number]');di.value='400';di.dispatchEvent(new Event('change'));
      const w1=+document.querySelector('#hOv svg.plan image').getAttribute('width');
      return{shown:!!im,ratio:Math.round(w1/w0*100)/100,saved:/"bg":\\{"src":"data:image\\/jpeg/.test(JSON.stringify(JSON.parse(localStorage.getItem(Object.keys(localStorage).find(k=>/^studio3d-/.test(k)&&localStorage.getItem(k).indexOf('"bg"')>=0)||'studio3d')||'null')||{}))};
    })()`);
    check('une image de plan importée s’affiche dans le plan 2D', bg.shown === true, JSON.stringify(bg));
    check('la mise à l’échelle (2 m mesurés = 4 m réels) double la taille de l’image', bg.ratio === 2, JSON.stringify(bg));
    check('l’image de plan est enregistrée avec le plan', bg.saved === true, JSON.stringify(bg));
    // outil Mesurer : deux points à 3 m l'un de l'autre ; glisser entre les deux déplace le plan sans poser de point
    const ms = await run(`(()=>{
      const svg=document.querySelector('#hOv svg.plan');
      const at=(x,y)=>{const p=svg.createSVGPoint();p.x=x;p.y=y;return p.matrixTransform(svg.getScreenCTM());};
      const fire=(t,q)=>svg.dispatchEvent(new PointerEvent(t,{bubbles:true,clientX:q.x,clientY:q.y,button:0,buttons:t==='pointerup'?0:1,pointerId:1}));
      const ev=(x,y)=>{const q=at(x,y);fire('pointerdown',q);fire('pointerup',q);};
      __ui.tool('measure');
      ev(0,0);
      const q=at(1,1),vb0=svg.getAttribute('viewBox');fire('pointerdown',q);fire('pointermove',{x:q.x+60,y:q.y+30});fire('pointerup',{x:q.x+60,y:q.y+30});
      const panned=svg.getAttribute('viewBox')!==vb0,still=document.querySelector('#hOv .side').textContent;
      ev(3,0);
      return{panned,still,txt:document.querySelector('#hOv .side').textContent};
    })()`);
    check('l’outil Mesurer affiche la distance entre deux points', /3 m/.test(ms.txt) && /300 cm/.test(ms.txt), JSON.stringify(ms));
    check('Mesurer : glisser déplace le plan sans poser de point', ms.panned && /deuxième point/.test(ms.still), JSON.stringify(ms));
    // plan sans cotes lisibles : on déplace l'image pendant la lecture, puis on revient à la mise à l'échelle par le bouton du panneau
    const cal2 = await run(`(async()=>{
      const wait=ms=>new Promise(r=>setTimeout(r,ms)),svg=document.querySelector('#hOv svg.plan'),side=()=>document.querySelector('#hOv .side');
      const at=(x,y)=>{const p=svg.createSVGPoint();p.x=x;p.y=y;return p.matrixTransform(svg.getScreenCTM());};
      const fire=(t,q)=>svg.dispatchEvent(new PointerEvent(t,{bubbles:true,clientX:q.x,clientY:q.y,button:0,buttons:t==='pointerup'?0:1,pointerId:1}));
      const click=(x,y)=>{const q=at(x,y);fire('pointerdown',q);fire('pointerup',q);};
      const drag=(x,y,dx,dy)=>{const q=at(x,y),e={x:q.x+dx,y:q.y+dy};fire('pointerdown',q);fire('pointermove',e);fire('pointerup',e);};
      const img=()=>{const im=document.querySelector('#hOv svg.plan image'),tr=im.getAttribute('transform').match(/translate\\(([-\\d.e]+) ([-\\d.e]+)\\)/);return{w:+im.getAttribute('width'),cx:+tr[1],cz:+tr[2]};};
      const c=document.createElement('canvas');c.width=800;c.height=600;const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,800,600);g.fillStyle='#000';
      g.fillRect(100,100,600,20);g.fillRect(100,480,600,20);g.fillRect(100,100,20,400);g.fillRect(680,100,20,400);
      const blob=await new Promise(r=>c.toBlob(r,'image/png')),dt=new DataTransfer();dt.items.add(new File([blob],'sans-cotes.png',{type:'image/png'}));
      const inp=document.getElementById('bgFile');inp.files=dt.files;inp.dispatchEvent(new Event('change'));
      await wait(600);
      const first=/premier point/.test(side().textContent);   // l'outil de mise à l'échelle est prêt, avec ses consignes
      __ui.tool('bgmove');const i0=img();drag(i0.cx,i0.cz,50,20);await wait(100);
      for(let k=0;k<120&&document.querySelector('.progbar');k++)await wait(500);   // fin de la lecture des cotes (sans résultat)
      const n=document.querySelector('#hOv .hnotice [data-a=close]');if(n)n.click();await wait(100);
      const btn=[...side().querySelectorAll('button')].find(b=>/Mettre à l.échelle/.test(b.textContent));
      if(!btn)return{first,err:'pas de bouton Mettre à l’échelle',side:side().textContent.slice(0,200)};
      btn.click();await wait(100);
      const i=img();drag(i.cx,i.cz,-40,10);   // déplacer le plan : aucun point posé
      const afterPan=side().textContent;
      const j=img();click(j.cx-1,j.cz);click(j.cx+1,j.cz);await wait(100);
      const di=side().querySelector('input[type=number]');if(!di)return{first,afterPan,err:'pas de champ de distance',side:side().textContent.slice(0,200)};
      di.value='400';di.dispatchEvent(new Event('change'));await wait(200);
      const ratio=Math.round(img().w/j.w*100)/100;
      const no=[...side().querySelectorAll('button')].find(b=>b.textContent==='Annuler');if(no)no.click();   // détection lancée après la mise à l'échelle : pas utile ici
      return{first,moved:Math.abs(j.cx-i0.cx)>0.01,afterPan:/premier point/.test(afterPan),ratio};
    })()`).catch(e => ({ err: String(e) }));
    check('mise à l’échelle : l’outil s’ouvre avec ses consignes après l’import', cal2.first === true, JSON.stringify(cal2));
    check('mise à l’échelle : après avoir déplacé l’image, un bouton y ramène ; glisser ne pose pas de point ; l’échelle s’applique', cal2.moved && cal2.afterPan && cal2.ratio === 2, JSON.stringify(cal2));
    // import d'un PDF (une page) : dessiné en image et placé comme une image
    const pdf = await run(`(async()=>{
      const txt='%PDF-1.4\\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\\n2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\\n3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 400 300]/Contents 4 0 R>>endobj\\n4 0 obj<</Length 22>>stream\\n10 10 380 180 re S\\nendstream endobj\\ntrailer<</Root 1 0 R>>\\n%%EOF';
      const dt=new DataTransfer();dt.items.add(new File([txt],'plan.pdf',{type:'application/pdf'}));
      const inp=document.getElementById('bgFile');inp.files=dt.files;inp.dispatchEvent(new Event('change'));
      for(let i=0;i<40;i++){await new Promise(r=>setTimeout(r,250));const im=document.querySelector('#hOv svg.plan image');if(im&&Math.abs(+im.getAttribute('height')/+im.getAttribute('width')-0.75)<0.01)return{ok:true};}
      return{ok:false,msg:document.querySelector('#hOv .side').textContent};
    })()`);
    check('un PDF importé devient une image de plan (proportions de la page)', pdf.ok === true, JSON.stringify(pdf));
    // deux pièces voisines : supprimer le mur commun les fusionne ; une zone sans mur ne crée aucun mur
    const sim = `(()=>{
      const svg=document.querySelector('#hOv svg.plan'),ctm=svg.getScreenCTM();
      const cl=(x,z)=>{const p=svg.createSVGPoint();p.x=x;p.y=z;const q=p.matrixTransform(ctm);return[q.x,q.y];};
      const down=(x,z,el)=>{const[cx,cy]=cl(x,z);(el||document.elementFromPoint(cx,cy)||svg).dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,clientX:cx,clientY:cy,button:0,pointerId:1}));};
      const key=k=>window.dispatchEvent(new KeyboardEvent('keydown',{key:k,bubbles:true}));
      const tool=t=>__ui.tool(t);
      const poly=(t,pts)=>{tool(t);pts.forEach(p=>down(p[0],p[1],svg));key('Enter');};
      poly('room',[[0,0],[3,0],[3,3],[0,3]]);
      poly('room',[[3,0],[6,0],[6,3],[3,3]]);
      const rooms=()=>[...svg.querySelectorAll('text')].filter(t=>/m²$/.test(t.textContent)).map(t=>t.textContent);
      const n1=rooms().length;
      poly('zone',[[1,1],[2,1],[2,2],[1,2]]);
      const n2=rooms().length,walls=svg.querySelectorAll('[data-k=w]').length;
      tool('select');down(3,0.8);key('Delete');
      return{n1,n2,walls,after:rooms()};
    })()`;
    const r2 = await run(sim);
    check('deux pièces voisines puis une zone sans mur', r2.n1 === 2 && r2.n2 === 3, JSON.stringify(r2));
    check('supprimer le mur commun fusionne les deux pièces (la zone reste)', r2.after.length === 2 && r2.after.some(t => /^18 /.test(t)), JSON.stringify(r2.after));
    // une cloison qui s'arrête à 35 cm du mur d'en face est prolongée : les deux pièces sont reconnues ; à 60 cm, c'est un passage : une seule pièce
    const gap = await run(`(()=>{
      const svg=document.querySelector('#hOv svg.plan'),ctm=svg.getScreenCTM();
      const cl=(x,z)=>{const p=svg.createSVGPoint();p.x=x;p.y=z;const q=p.matrixTransform(ctm);return[q.x,q.y];};
      const down=(x,z)=>{const[cx,cy]=cl(x,z);svg.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,clientX:cx,clientY:cy,button:0,pointerId:1}));};
      const key=k=>window.dispatchEvent(new KeyboardEvent('keydown',{key:k,bubbles:true}));
      const poly=(t,pts)=>{__ui.tool(t);pts.forEach(p=>down(p[0],p[1]));key('Enter');};
      const rooms=()=>[...svg.querySelectorAll('text')].filter(t=>/m²$/.test(t.textContent)).map(t=>t.textContent);
      poly('room',[[10,0],[16,0],[16,3],[10,3]]);poly('room',[[20,0],[26,0],[26,3],[20,3]]);
      const a0=rooms().filter(t=>/^18 /.test(t)).length;   // la pièce de 18 m² d'avant + les deux nouvelles
      poly('wall',[[13,0],[13,2.65]]);poly('wall',[[23,0],[23,2.4]]);
      const r=rooms();return{a0,eighteen:r.filter(t=>/^18 /.test(t)).length,nine:r.filter(t=>/^(8|9)[ ,]/.test(t)).length,r};
    })()`);
    const dims = await run(`(()=>{const b=[...document.querySelectorAll('#hOv .eh button')].find(b=>b.getAttribute('aria-label')==='Cotes');if(!b)return{b:false};
      const n0=document.querySelectorAll('#hOv svg.plan text.dim').length;b.click();const n1=document.querySelectorAll('#hOv svg.plan text.dim').length;b.click();
      return{b:true,n0,n1,n2:document.querySelectorAll('#hOv svg.plan text.dim').length};})()`);
    check('le bouton « Cotes » affiche puis masque la longueur de tous les murs', dims.b && dims.n0 === 0 && dims.n1 >= 8 && dims.n2 === 0, JSON.stringify(dims));
    check('une cloison trop courte de 35 cm est prolongée : deux pièces reconnues', gap.a0 === 3 && gap.nine === 2 && gap.eighteen === 2, JSON.stringify(gap));
    // un mur presque horizontal se redresse d'un clic (bouton du panneau)
    const straight = await run(`(()=>{
      const svg=document.querySelector('#hOv svg.plan');
      const cl=(x,z)=>{const p=svg.createSVGPoint();p.x=x;p.y=z;const q=p.matrixTransform(svg.getScreenCTM());return[q.x,q.y];};
      const down=(x,z)=>{const[cx,cy]=cl(x,z);(document.elementFromPoint(cx,cy)||svg).dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,clientX:cx,clientY:cy,button:0,pointerId:1}));};
      const key=k=>window.dispatchEvent(new KeyboardEvent('keydown',{key:k,bubbles:true}));
      __ui.tool('wall');down(30,6);down(33,6.25);key('Enter');
      __ui.tool('select');[...document.querySelectorAll('#hOv button')].find(b=>b.getAttribute('aria-label')==='Recentrer').click();down(31.5,6.125);
      const btn=()=>[...document.querySelectorAll('#hOv .side button')].find(b=>/^Redresser le mur/.test(b.textContent));
      const had=!!btn();if(had)btn().click();
      const len=[...document.querySelectorAll('#hOv .side label')].find(l=>l.textContent==='Longueur (cm)');
      const ori=()=>{const p=[...document.querySelectorAll('#hOv .side p')].find(p=>/^Orientation/.test(p.textContent));return p&&p.textContent;};
      const o1=ori();
      // poignée tirée vers un sommet décalé de 8 mm : le mur reste horizontal au lieu de s'y accrocher
      __ui.tool('wall');down(33.5,6.008);down(33.5,7);key('Enter');__ui.tool('select');down(31.5,6);
      const h=document.querySelector('#hOv svg.plan [data-h="2"]'),[hx,hy]=cl(33,6),[tx,ty]=cl(33.5,6.008);
      h.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,clientX:hx,clientY:hy,button:0,pointerId:1}));
      svg.dispatchEvent(new PointerEvent('pointermove',{bubbles:true,clientX:tx,clientY:ty,button:0,pointerId:1}));
      svg.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,clientX:tx,clientY:ty,button:0,pointerId:1}));
      return{had,after:!!btn(),len:len&&len.nextSibling.value,o1,o2:ori()};
    })()`);
    check('un mur presque horizontal se redresse avec « Redresser le mur »', straight.had && !straight.after && /horizontal ✓/.test(straight.o1||''), JSON.stringify(straight));
    check('en tirant le bout d’un mur droit, il reste horizontal (sommet presque aligné ignoré)', /horizontal ✓/.test(straight.o2||''), JSON.stringify(straight));
    // coin presque aligné (8 mm plus haut) : le mur tiré le rejoint, le coin glisse sur son mur ; les deux murs restent droits
    const corner = await run(`(async()=>{
      const svg=document.querySelector('#hOv svg.plan'),wait=ms=>new Promise(r=>setTimeout(r,ms));
      const cl=(x,z)=>{const p=svg.createSVGPoint();p.x=x;p.y=z;const q=p.matrixTransform(svg.getScreenCTM());return[q.x,q.y];};
      const down=(x,z)=>{const[cx,cy]=cl(x,z);(document.elementFromPoint(cx,cy)||svg).dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,clientX:cx,clientY:cy,button:0,pointerId:1}));};
      const key=k=>window.dispatchEvent(new KeyboardEvent('keydown',{key:k,bubbles:true}));
      const walls=()=>{for(const k of Object.keys(localStorage)){const v=localStorage.getItem(k)||'';if(/^studio3d-/.test(k)&&v.includes('"levels"')){const h=JSON.parse(v).house;if(h)return h.levels[h.cur].walls;}}return[];};
      __ui.tool('wall');down(70,0);down(70,3);key('Escape');
      __ui.tool('wall');down(74,0.008);down(74,3);key('Escape');
      __ui.tool('select');[...document.querySelectorAll('#hOv button')].find(b=>b.getAttribute('aria-label')==='Recentrer').click();await wait(100);
      __ui.tool('wall');down(70,0);down(74,0.008);key('Escape');await wait(400);
      const ws=walls(),h=ws.find(w=>Math.abs(w.z1-w.z2)<0.02&&Math.abs(Math.abs(w.x2-w.x1)-4)<0.02&&w.x1>=69.9),b=ws.find(w=>Math.abs(w.x1-74)<0.02&&Math.abs(w.x2-74)<0.02);
      return{h:h&&[h.x1,h.z1,h.x2,h.z2],b:b&&[b.x1,b.z1,b.x2,b.z2]};
    })()`).catch(e => ({ err: String(e) }));
    check('un coin presque aligné est rejoint : il glisse sur son mur, les deux murs restent droits', corner.h && corner.b && corner.h[1] === 0 && corner.h[3] === 0 && Math.min(corner.b[1], corner.b[3]) === 0 && corner.b[0] === corner.b[2], JSON.stringify(corner));
    // cotes de l'élément sélectionné : pièce de 4 x 3 m (murs de 10 cm), une porte, un meuble
    const cotes = await run(`(async()=>{
      const svg=document.querySelector('#hOv svg.plan'),wait=ms=>new Promise(r=>setTimeout(r,ms));
      const cl=(x,z)=>{const p=svg.createSVGPoint();p.x=x;p.y=z;const q=p.matrixTransform(svg.getScreenCTM());return[q.x,q.y];};
      const down=(x,z)=>{const[cx,cy]=cl(x,z);(document.elementFromPoint(cx,cy)||svg).dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,clientX:cx,clientY:cy,button:0,pointerId:1}));};
      const key=k=>window.dispatchEvent(new KeyboardEvent('keydown',{key:k,bubbles:true}));
      const field=re=>{const l=[...document.querySelectorAll('#hOv .side label')].find(l=>re.test(l.textContent));return l&&l.nextSibling;};
      const val=re=>{const i=field(re);return i?+i.value:null;};
      __ui.tool('wall');down(60,20);down(64,20);down(64,23);down(60,23);down(60,20);key('Escape');
      __ui.tool('select');[...document.querySelectorAll('#hOv button')].find(b=>b.getAttribute('aria-label')==='Recentrer').click();await wait(100);
      down(62,20);await wait(100);
      const wall=[...document.querySelectorAll('#hOv .side .cotes b')].map(b=>b.textContent);
      const pb=[...document.querySelectorAll('#hOv .side button')].find(b=>/^\\+ Porte$/.test(b.textContent));
      if(!pb){key('Escape');return{wall,side:document.querySelector('#hOv .side').textContent.slice(0,300)};}
      pb.click();await wait(100);
      const g0=[val(/^Jusqu.au mur de gauche/),val(/^Jusqu.au mur de droite/)];
      const gi=field(/^Jusqu.au mur de gauche/);gi.value='50';gi.dispatchEvent(new Event('change'));await wait(100);
      const door={g0,g1:[val(/^Jusqu.au mur de gauche/),val(/^Jusqu.au mur de droite/)],pos:val(/^Position \\(cm du début/)};
      // meuble posé dans la pièce : distance aux quatre murs ; la somme gauche + largeur + droite fait le nu intérieur
      [...document.querySelectorAll('#hOv .tools .rb')].find(b=>/^Meubles/.test(b.textContent)).click();
      document.querySelector('#hOv .fdrawer [data-furn="sofa"]').click();down(61.5,21.5);await wait(100);
      __ui.tool('select');down(61.5,21.5);await wait(100);
      const furn={g:[val(/^Au mur de gauche/),val(/^Au mur de droite/),val(/^Au mur du haut/),val(/^Au mur du bas/)],w:val(/^Largeur/),d:val(/^Profondeur/),r:val(/^Rotation/)};
      const fi=field(/^Au mur de gauche/);if(fi){fi.value='20';fi.dispatchEvent(new Event('change'));await wait(100);}
      furn.g1=val(/^Au mur de gauche/);
      return{wall,door,furn};
    })()`).catch(e => ({ err: String(e) }));
    check('cotes d’un mur sélectionné : axe, nu intérieur et hors tout', JSON.stringify(cotes.wall) === JSON.stringify(['400 cm', '390 cm', '410 cm', '10 × 250 cm']), JSON.stringify(cotes));
    check('cotes d’une porte : écart à chaque mur voisin, modifiable', cotes.door && cotes.door.g0[0] + cotes.door.g0[1] === 300 && cotes.door.g1[0] === 50 && cotes.door.g1[1] === 250 && cotes.door.pos === 100, JSON.stringify(cotes));
    { const f = cotes.furn || {}, g = f.g || [], sw = f.r % 180 ? f.d : f.w, sd = f.r % 180 ? f.w : f.d;
      check('cotes d’un meuble : distance aux quatre murs, modifiable', g.every(v => v !== null) && Math.abs(g[0] + sw + g[1] - 390) <= 1 && Math.abs(g[2] + sd + g[3] - 290) <= 1 && f.g1 === 20, JSON.stringify(cotes)); }
    // texte libre sur le plan : posé, écrit sur deux lignes, gardé dans le plan, supprimé
    const txt = await run(`(async()=>{
      const svg=document.querySelector('#hOv svg.plan'),wait=ms=>new Promise(r=>setTimeout(r,ms));
      const cl=(x,z)=>{const p=svg.createSVGPoint();p.x=x;p.y=z;const q=p.matrixTransform(svg.getScreenCTM());return[q.x,q.y];};
      const down=(x,z)=>{const[cx,cy]=cl(x,z);(document.elementFromPoint(cx,cy)||svg).dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,clientX:cx,clientY:cy,button:0,pointerId:1}));};
      __ui.tool('text');down(62,22);await wait(100);
      const ta=document.querySelector('#hOv .side textarea');const foc=document.activeElement===ta;
      ta.value='Séjour\\nparquet';ta.dispatchEvent(new Event('change'));await wait(100);
      const lines=[...document.querySelectorAll('#hOv svg.plan [data-k=x] tspan')].map(e=>e.textContent);
      const kept=Object.keys(localStorage).some(k=>/^studio3d-/.test(k)&&(localStorage.getItem(k)||'').includes('Séjour\\\\nparquet'));   // sauvegarde automatique du plan
      [...document.querySelectorAll('#hOv .side button')].find(b=>b.textContent==='Supprimer').click();await wait(100);
      return{foc,lines,kept,left:document.querySelectorAll('#hOv svg.plan [data-k=x]').length};
    })()`).catch(e => ({ err: String(e) }));
    check('le plan 2D accepte un texte libre (deux lignes, enregistré, supprimable)', txt.foc && JSON.stringify(txt.lines) === '["Séjour","parquet"]' && txt.kept && txt.left === 0, JSON.stringify(txt));
    // détection des murs d'une image : plan de 6 x 4 m (1 pixel = 1 cm), murs de 20 cm, cloison de 10 cm avec une porte de 90 cm, une cote et du texte
    const det = await run(`(async()=>{
      const c=document.createElement('canvas');c.width=800;c.height=600;const g=c.getContext('2d');
      g.fillStyle='#fff';g.fillRect(0,0,800,600);g.fillStyle='#000';
      g.fillRect(100,100,600,20);g.fillRect(100,480,600,20);g.fillRect(100,100,20,400);g.fillRect(680,100,20,400);   // murs extérieurs
      g.fillRect(400,120,10,135);g.fillRect(400,345,10,135);   // cloison, porte de 90 cm entre y=255 et y=345
      g.fillRect(100,60,600,1);g.font='14px sans-serif';g.fillText('6,00 m',380,52);g.fillRect(100,540,600,1);   // cotes
      const blob=await new Promise(r=>c.toBlob(r,'image/png')),dt=new DataTransfer();dt.items.add(new File([blob],'plan.png',{type:'image/png'}));
      const inp=document.getElementById('bgFile');inp.files=dt.files;inp.dispatchEvent(new Event('change'));
      await new Promise(r=>setTimeout(r,800));
      __ui.tab('plan');const wi=[...document.querySelectorAll('#hOv .side label')].find(l=>l.textContent==='Largeur (cm)').nextSibling;wi.value='800';wi.dispatchEvent(new Event('change'));
      await new Promise(r=>setTimeout(r,300));
      __ui.tool('detect');
      let txt='',sawBar=!!document.querySelector('.progbar');for(let i=0;i<30;i++){await new Promise(r=>setTimeout(r,300));sawBar=sawBar||!!document.querySelector('.progbar');txt=document.querySelector('#hOv .side').textContent;if(/mur\\(s\\), /.test(txt))break;}
      const clear=[...document.querySelectorAll('#hOv .side label')].find(l=>/Effacer d/.test(l.textContent));if(clear){const cb=clear.querySelector('input');cb.checked=true;cb.dispatchEvent(new Event('change'));}
      [...document.querySelectorAll('#hOv .side button')].find(b=>b.textContent==='Créer les murs').click();
      await new Promise(r=>setTimeout(r,500));
      const areas=[...document.querySelectorAll('#hOv svg.plan text')].map(t=>t.textContent).filter(t=>/m²$/.test(t)).map(t=>parseFloat(t.replace(',','.')));
      const barLeft=!!document.querySelector('.progbar');return{sawBar,barLeft,txt:(txt.match(/\\d+ mur\\(s\\)[^.]*\\./)||[txt.slice(0,200)])[0],areas,mlOff:/Modèle appris indisponible/.test(txt),how:(txt.match(/(Lecture [^.]*)\\./)||[''])[1],doors:document.querySelectorAll('#hOv svg.plan [data-k=o]').length,walls:document.querySelectorAll('#hOv svg.plan [data-k=w]').length};
    })()`);
    check('la barre de progression apparaît pendant la détection puis disparaît', det.sawBar === true && det.barLeft === false, JSON.stringify(det));
    check('la détection trouve les 5 murs et la porte du plan de test', /5 mur\(s\)/.test(det.txt) && /1 ouverture/.test(det.txt), JSON.stringify(det));
    check('le modèle appris (onnxruntime + murs.onnx) se charge dans l’application', det.mlOff === false && /^Lecture/.test(det.how), JSON.stringify(det));
    check('le modèle et son moteur sont embarqués dans vendor/', await run(`(async()=>{const a=await fetch('vendor/model/murs.onnx'),b=await fetch('vendor/ort/ort-wasm-simd-threaded.wasm');return a.ok&&b.ok&&(await a.arrayBuffer()).byteLength>5e6&&(await b.arrayBuffer()).byteLength>5e6})()`));
    check('les murs créés respectent les cotes : 2 pièces, 22 m² au total (axes des murs)', det.areas.length === 2 && Math.abs(det.areas[0] + det.areas[1] - 22.04) < 0.8 && det.doors === 1, JSON.stringify(det));
    const dw = await run(`(async()=>{
      const c=document.createElement('canvas');c.width=800;c.height=600;const g=c.getContext('2d');
      g.fillStyle='#fff';g.fillRect(0,0,800,600);g.fillStyle='#000';
      g.fillRect(100,100,200,20);g.fillRect(390,100,310,20);g.fillRect(100,480,600,20);g.fillRect(100,100,20,400);   // mur du haut avec une porte de 90 cm (x=300 à 390)
      g.fillRect(680,100,20,150);g.fillRect(680,370,20,130);   // mur de droite avec une fenêtre de 120 cm (y=250 à 370)
      g.lineWidth=1.5;g.strokeStyle='#000';g.beginPath();g.arc(300,120,90,0,Math.PI/2);g.stroke();g.fillRect(300,120,1.5,90);   // battant de la porte
      g.fillRect(685,250,1,120);g.fillRect(690,250,1,120);g.fillRect(695,250,1,120);   // vitrage de la fenêtre
      g.fillRect(100,60,600,1);g.font='14px sans-serif';g.fillText('6,00 m',380,52);g.fillRect(100,540,600,1);
      const blob=await new Promise(r=>c.toBlob(r,'image/png')),dt=new DataTransfer();dt.items.add(new File([blob],'plan.png',{type:'image/png'}));
      const inp=document.getElementById('bgFile');inp.files=dt.files;inp.dispatchEvent(new Event('change'));
      await new Promise(r=>setTimeout(r,800));
      __ui.tab('plan');const wi=[...document.querySelectorAll('#hOv .side label')].find(l=>l.textContent==='Largeur (cm)').nextSibling;wi.value='800';wi.dispatchEvent(new Event('change'));
      await new Promise(r=>setTimeout(r,300));
      __ui.tool('detect');
      let txt='',sawBar=!!document.querySelector('.progbar');for(let i=0;i<30;i++){await new Promise(r=>setTimeout(r,300));sawBar=sawBar||!!document.querySelector('.progbar');txt=document.querySelector('#hOv .side').textContent;if(/mur\\(s\\), /.test(txt))break;}
      const clear=[...document.querySelectorAll('#hOv .side label')].find(l=>/Effacer d/.test(l.textContent));if(clear){const cb=clear.querySelector('input');cb.checked=true;cb.dispatchEvent(new Event('change'));}
      [...document.querySelectorAll('#hOv .side button')].find(b=>b.textContent==='Créer les murs').click();
      await new Promise(r=>setTimeout(r,500));
      const areas=[...document.querySelectorAll('#hOv svg.plan text')].map(t=>t.textContent).filter(t=>/m²$/.test(t)).map(t=>parseFloat(t.replace(',','.')));
            const saved=Object.keys(localStorage).filter(k=>/^studio3d-/.test(k)).map(k=>localStorage.getItem(k)||'').join('|');return{txt:(txt.match(/\\d+ mur\\(s\\)[^.]*\\./)||[txt.slice(0,200)])[0],doors:[...document.querySelectorAll('#hOv svg.plan [data-k=o]')].filter(e=>!!e.querySelector('path')).length,windows:[...document.querySelectorAll('#hOv svg.plan [data-k=o]')].filter(e=>!e.querySelector('path')).length,all:document.querySelectorAll('#hOv svg.plan [data-k=o]').length};
    })()`);
    check('la barre de progression apparaît pendant la détection puis disparaît', det.sawBar === true && det.barLeft === false, JSON.stringify(det));
    check('porte reconnue à son arc de battant, fenêtre à ses traits de vitrage', dw.doors === 1 && dw.windows === 1, JSON.stringify(dw));
    // plan en couleur (comme les plans d'agence) : murs gris, pièces en aplats, cloison en double trait ; 6 x 4 m, 1 pixel = 1 cm
    const col = await run(`(async()=>{
      const c=document.createElement('canvas');c.width=800;c.height=600;const g=c.getContext('2d');
      g.fillStyle='#fff';g.fillRect(0,0,800,600);
      g.fillStyle='#c8d0d6';g.fillRect(100,100,600,400);   // enveloppe grise
      g.fillStyle='#dcecf8';g.fillRect(120,120,275,360);g.fillStyle='#fbe6cc';g.fillRect(405,120,275,360);   // deux pièces
      g.fillStyle='#fff';g.fillRect(395,120,10,360);g.fillStyle='#808894';g.fillRect(395,120,1,360);g.fillRect(404,120,1,360);   // cloison de 10 cm
      g.fillStyle='#333';g.font='bold 18px sans-serif';g.fillText('Salon 11 m2',180,300);g.fillRect(100,60,600,1);   // texte et cote
      const blob=await new Promise(r=>c.toBlob(r,'image/png')),dt=new DataTransfer();dt.items.add(new File([blob],'plan-couleur.png',{type:'image/png'}));
      const inp=document.getElementById('bgFile');inp.files=dt.files;inp.dispatchEvent(new Event('change'));
      await new Promise(r=>setTimeout(r,800));
      __ui.tab('plan');const wi=[...document.querySelectorAll('#hOv .side label')].find(l=>l.textContent==='Largeur (cm)').nextSibling;wi.value='800';wi.dispatchEvent(new Event('change'));
      await new Promise(r=>setTimeout(r,300));
      __ui.tool('detect');
      let txt='';for(let i=0;i<30;i++){await new Promise(r=>setTimeout(r,300));txt=document.querySelector('#hOv .side').textContent;if(/mur\\(s\\), /.test(txt))break;}
      const clear=[...document.querySelectorAll('#hOv .side label')].find(l=>/Effacer d/.test(l.textContent));if(clear){const cb=clear.querySelector('input');cb.checked=true;cb.dispatchEvent(new Event('change'));}
      [...document.querySelectorAll('#hOv .side button')].find(b=>b.textContent==='Créer les murs').click();
      await new Promise(r=>setTimeout(r,500));
      const areas=[...document.querySelectorAll('#hOv svg.plan text')].map(t=>t.textContent).filter(t=>/m²$/.test(t)).map(t=>parseFloat(t.replace(',','.')));
      return{txt:(txt.match(/\\d+ mur\\(s\\)[^.]*\\./)||[txt.slice(0,200)])[0],areas};
    })()`);
    check('plan en couleur : 5 murs détectés (enveloppe grise + cloison en double trait)', /5 mur\(s\)/.test(col.txt), JSON.stringify(col));
    check('plan en couleur : 2 pièces, 22 m² au total', col.areas.length === 2 && Math.abs(col.areas[0] + col.areas[1] - 22.04) < 0.8, JSON.stringify(col));
    // « Annuler » pendant la détection : la barre de progression ne reste pas affichée
    const cancelDet = await run(`(async()=>{
      __ui.tool('detect');
      let ok=null;for(let i=0;i<100;i++){await new Promise(r=>setTimeout(r,20));ok=[...document.querySelectorAll('#hOv .side button')].find(b=>b.textContent==='Créer les murs');if(ok&&ok.disabled&&document.querySelector('.progbar'))break;ok=null;}
      if(!ok)return{err:'détection en cours jamais vue'};
      const no=[...ok.parentNode.querySelectorAll('button')].find(b=>b.textContent==='Annuler');if(!no)return{err:'bouton Annuler introuvable'};
      const busy=(document.querySelector('.progbar .pt span')||{}).textContent;no.click();
      await new Promise(r=>setTimeout(r,4000));
      return{busy,left:!!document.querySelector('.progbar')};
    })()`);
    check('Annuler pendant la détection des murs retire la barre de progression', cancelDet.left === false && !cancelDet.err, JSON.stringify(cancelDet));
    // les tests de lecture des cotes et des surfaces qui suivent portent sur l'échelle et les noms, pas sur le modèle : détection classique seule
    await run("localStorage.setItem('studio3d-ml','0')");
    // import sans aucune mise à l'échelle manuelle : les cotes écrites sur le plan sont lues, l'échelle est posée seule, les murs créés, la pièce nommée
    const ocr = await run(`(async()=>{
      const c=document.createElement('canvas');c.width=800;c.height=600;const g=c.getContext('2d');
      g.fillStyle='#fff';g.fillRect(0,0,800,600);g.fillStyle='#000';
      g.fillRect(100,100,600,20);g.fillRect(100,480,600,20);g.fillRect(100,100,20,400);g.fillRect(680,100,20,400);   // 6 x 4 m, 1 pixel = 1 cm
      g.fillRect(100,60,600,1);g.fillRect(100,54,1,13);g.fillRect(700,54,1,13);g.fillRect(100,540,600,1);g.fillRect(100,534,1,13);g.fillRect(700,534,1,13);
      g.font='bold 22px sans-serif';g.fillText('6,00',372,48);g.fillText('6,00',372,578);
      g.font='bold 26px sans-serif';g.fillText('Séjour',330,290);g.font='22px sans-serif';g.fillText('21,6 m²',330,325);
      const blob=await new Promise(r=>c.toBlob(r,'image/png')),dt=new DataTransfer();dt.items.add(new File([blob],'plan-cotes.png',{type:'image/png'}));
      const inp=document.getElementById('bgFile');inp.files=dt.files;inp.dispatchEvent(new Event('change'));
      let txt='';
      for(let i=0;i<150;i++){
        await new Promise(r=>setTimeout(r,400));txt=(((document.querySelector('#hOv .hnotice')||{}).textContent||'')+' '+document.querySelector('#hOv .side').textContent);
        const go=[...document.querySelectorAll('#hOv .side button')].find(b=>b.textContent==='Créer les murs'&&!b.disabled);   // grisé tant que la détection tourne
        if(go){const clear=[...document.querySelectorAll('#hOv .side label')].find(l=>/Effacer d/.test(l.textContent));if(clear){const cb=clear.querySelector('input');cb.checked=true;cb.dispatchEvent(new Event('change'));}go.click();await new Promise(r=>setTimeout(r,500));txt=(((document.querySelector('#hOv .hnotice')||{}).textContent||'')+' '+document.querySelector('#hOv .side').textContent);break;}
        if(/créés d/.test(txt)||/n’ont pas pu/.test(txt))break;
      }
      const names=[...document.querySelectorAll('#hOv svg.plan text')].map(t=>t.textContent);
      const pop=document.querySelector('#hOv .hnotice'),hadPop=!!pop&&!!pop.querySelector('[data-a=close]'),inSide=/créés d/.test(document.querySelector('#hOv .side').textContent);
      if(hadPop)pop.querySelector('[data-a=close]').click();
      await new Promise(r=>setTimeout(r,200));
      return{txt:txt.slice(0,420),names:names.join('|'),hadPop,inSide,popGone:!document.querySelector('#hOv .hnotice')};
    })()`);
    check('plan avec cotes : échelle lue automatiquement, murs créés', /Échelle lue/.test(ocr.txt) && /mur\(s\)/.test(ocr.txt), JSON.stringify(ocr));
    check('les messages d’information s’affichent dans une fenêtre avec un bouton Fermer (plus dans le panneau)', ocr.hadPop === true && ocr.inSide === false && ocr.popGone === true, JSON.stringify(ocr));
    check('plan avec cotes : la pièce prend le nom écrit sur le plan', /Séjour/.test(ocr.names), JSON.stringify(ocr));
    // sans aucune cote : l'échelle se déduit de la surface écrite dans la pièce (plan réel 6 x 4 m, intérieur 21,6 m²) ; étage vide ajouté pour l'occasion
    const sur = await run(`(async()=>{
      __ui.tab('niv');const add=[...document.querySelectorAll('#hOv .side button')].find(b=>/^Ajouter un étage vide/.test(b.textContent));
      if(!add)return{err:'bouton étage vide introuvable'};
      add.click();await new Promise(r=>setTimeout(r,400));
      const c=document.createElement('canvas');c.width=800;c.height=600;const g=c.getContext('2d');
      g.fillStyle='#fff';g.fillRect(0,0,800,600);g.fillStyle='#000';
      g.fillRect(100,100,600,20);g.fillRect(100,480,600,20);g.fillRect(100,100,20,400);g.fillRect(680,100,20,400);
      g.font='bold 26px sans-serif';g.fillText('Séjour',330,290);g.font='22px sans-serif';g.fillText('21,6 m²',330,325);
      const blob=await new Promise(r=>c.toBlob(r,'image/png')),dt=new DataTransfer();dt.items.add(new File([blob],'plan-surfaces.png',{type:'image/png'}));
      const inp=document.getElementById('bgFile');inp.files=dt.files;inp.dispatchEvent(new Event('change'));
      let txt='';for(let i=0;i<200;i++){await new Promise(r=>setTimeout(r,400));txt=(((document.querySelector('#hOv .hnotice')||{}).textContent||'')+' '+document.querySelector('#hOv .side').textContent);if(/créés d/.test(txt)||/n’ont pas pu/.test(txt))break;}
      const areas=[...document.querySelectorAll('#hOv svg.plan text')].map(t=>t.textContent).filter(t=>/m²$/.test(t)).map(t=>parseFloat(t.replace(',','.')));
      return{txt:txt.slice(0,300),areas};
    })()`);
    check('sans cote : échelle estimée d’après la surface écrite, pièce de la bonne taille', /Échelle estimée/.test(sur.txt) && sur.areas.length === 1 && Math.abs(sur.areas[0] - 21.6) < 2.5, JSON.stringify(sur));
    await run("localStorage.removeItem('studio3d-ml')");
    await run('heClose()');
    await sleep(300);
    // clic droit sur un sol ou un mur de la vue 3D : la fenêtre d'apparence s'ouvre et change la couleur
    // le cadrage de la caméra est animé : on réessaie (machine lente) jusqu'à ce qu'un sol ou un mur soit sous le pointeur
    await sleep(600);
    let clk = {open:false};
    for (let essai = 0; essai < 20 && !clk.open; essai++) {
      if (essai) await sleep(600);
      clk = await run(`(()=>{
      const cv=document.getElementById('canvas')||document.querySelector('#viewport canvas'),r=cv.getBoundingClientRect();
      for(let j=1;j<20;j++)for(let i=1;i<20;i++){
        const x=r.left+r.width*i/20,y=r.top+r.height*j/20,o={bubbles:true,clientX:x,clientY:y,button:0,pointerId:1};
        const rc=Object.assign({},o,{button:2});
        cv.dispatchEvent(new PointerEvent('pointerdown',rc));cv.dispatchEvent(new MouseEvent('contextmenu',rc));
        const it=[...document.querySelectorAll('#ctxMenu button')].find(b=>/^Modifier ce (sol|mur)/.test(b.textContent));
        if(it){it.click();const p=document.getElementById('surfPop');if(p&&!p.hidden)return{open:true,title:p.querySelector('h4').textContent,inputs:p.querySelectorAll('input,select').length,wall:/^Ce mur/.test(p.querySelector('h4').textContent)};}
        document.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));
      }
      return{open:false,canvas:[Math.round(r.width),Math.round(r.height)],customBody:document.body.classList.contains('custom')};
    })()`);
    }
    check('un clic droit sur un sol ou un mur en 3D ouvre la fenêtre d’apparence', clk.open && clk.inputs >= 2, JSON.stringify(clk));
    await run("document.querySelector('#surfPop .x')&&document.querySelector('#surfPop .x').click()");
    check('ouvrir et fermer le plan 2D ne produit pas d’erreur', problems.length === bef2, problems.slice(bef2).join(' | '));
    const errs = problems.length;
    await run("[...document.querySelectorAll('#furnCat [data-fk]')].slice(0,5).forEach(x=>x.click())");
    await sleep(500);
    check('ajouter des meubles après un changement de niveau ne produit pas d’erreur', problems.length === errs, problems.slice(errs).join(' | '));

    // Aide > Nouveautés
    await run("studioApp.__trigger('news')");
    await sleep(200);
    check('Aide > Nouveautés rouvre la fenêtre', await run("!!document.querySelector('dialog.news[open]')"));
    await run("document.querySelector('dialog.news [data-a=ok]').click()");

    // Fichier > Exporter une image de la vue 3D
    await run("studioApp.__trigger('shot')");
    await sleep(1500);
    const shot = (await run('studioApp.__calls()')).find(c => c[0] === 'saveImage');
    check('l’export d’image envoie un PNG', shot && shot[2] === 'data:image/png;base64,' && shot[3] > 2000, JSON.stringify(shot && shot.slice(0, 3)));

    // plans enregistrés dans un dossier (sur ce PC, OneDrive…) : Enregistrer, Enregistrer sous, Ouvrir, Paramètres
    const pc = await run(`(async()=>{
      const wait=ms=>new Promise(r=>setTimeout(r,ms)),dlg=()=>[...document.querySelectorAll('dialog.appdlg')].find(d=>d.open);
      const saves=async()=>(await studioApp.__calls()).filter(c=>c[0]==='planSave').map(c=>c[1]);
      const name=document.getElementById('docName').textContent;
      studioApp.__trigger('planSave');await wait(400);
      const s1=await saves(),quiet=!dlg();
      studioApp.__trigger('planSaveAs');await wait(400);
      let d=dlg();if(!d)return{s1,err:'pas de fenêtre Enregistrer sous'};
      d.querySelector('#pcName').value='Copie test';d.querySelector('#pcGo').click();await wait(400);
      const s2=await saves(),title=document.getElementById('docName').textContent;
      studioApp.__trigger('planOpen');await wait(400);
      d=dlg();if(!d)return{s1,s2,err:'pas de fenêtre Ouvrir'};
      const listed=[...d.querySelectorAll('ul.ghlist button.open span:first-child')].map(e=>e.textContent);
      d.querySelector('ul.ghlist button.open').click();await wait(400);
      const opened=!dlg(),noUndo=document.getElementById('undoBtn').disabled;   // juste après l'ouverture : rien à annuler (pas de retour au plan précédent)
      studioApp.__trigger('settings');await wait(500);
      d=dlg();if(!d)return{s1,s2,listed,err:'pas de fenêtre Paramètres'};
      const opts=[...d.querySelectorAll('.setopt b')].map(e=>e.textContent);
      const od=[...d.querySelectorAll('input[name=store]')].find(r=>/OneDrive/.test(r.value));if(od)od.checked=true;
      const pf=d.querySelector('#pfUnit');if(pf){pf.value='cm';d.querySelector('#pfDetect').value='sensible';d.querySelector('#pfAuto').value='5';}
      d.querySelector('[data-a=ok]').click();await wait(400);
      const set=(await studioApp.__calls()).filter(c=>c[0]==='storeSet').pop();
      let prefs=null;try{prefs=JSON.parse(localStorage.getItem('studio3d-prefs'));}catch(e){}
      return{name,s1,quiet,s2,title,listed,opened,noUndo,opts,set,prefs,hasGear:!!document.getElementById('settingsBtn'),closed:!dlg()};
    })()`).catch(e => ({ err: String(e) }));
    check('Enregistrer (Ctrl+S) écrit le plan nommé dans le dossier des plans, sans fenêtre', pc.s1 && pc.s1.includes(pc.name) && pc.quiet, JSON.stringify(pc));
    check('Enregistrer sous : le plan est écrit sous le nouveau nom, qui devient le titre', pc.s2 && pc.s2.includes('Copie test') && pc.title === 'Copie test', JSON.stringify(pc));
    check('Ouvrir : la liste montre les plans du dossier et en ouvre un', pc.listed && pc.listed.includes('Copie test') && pc.opened, JSON.stringify(pc));
    check('Ouvrir : Ctrl+Z ne ramène pas le plan précédent (historique remis à zéro)', pc.noUndo === true, JSON.stringify(pc));
    check('Paramètres : unité, sensibilité et sauvegarde automatique sont retenues ; plus de roue dentée', pc.prefs && pc.prefs.unit === 'cm' && pc.prefs.detect === 'sensible' && pc.prefs.auto === 5 && !pc.hasGear, JSON.stringify(pc));
    // thème, langue, qualité 3D, valeurs par défaut, retour aux réglages d'origine
    const pf2 = await run(`(async()=>{
      const wait=ms=>new Promise(r=>setTimeout(r,ms)),P=window.studioPrefs,de=document.documentElement;
      P.set({theme:'dark',quality:'basse',wallT:20,snapCm:10,lang:'en'});await wait(300);
      const dark=de.getAttribute('data-theme'),en=[...document.querySelectorAll('.menu button')].map(b=>b.textContent).join('|');
      const enAria=document.getElementById('undoBtn').getAttribute('title');
      P.set({lang:'fr'});await wait(300);
      const fr=[...document.querySelectorAll('.menu button')].map(b=>b.textContent).join('|'),frAria=document.getElementById('undoBtn').getAttribute('title');
      P.reset();await wait(200);
      return{dark,en,enAria,fr,frAria,after:de.getAttribute('data-theme'),p:JSON.stringify(P.get())};
    })()`).catch(e => ({ err: String(e) }));
    check('Réglages : thème sombre, anglais puis retour au français, réinitialisation', pf2.dark === 'dark' && /Settings/.test(pf2.en) && /Save as/.test(pf2.en) && pf2.enAria === 'Undo (Ctrl+Z)' && /Paramètres/.test(pf2.fr) && pf2.frAria === 'Annuler (Ctrl+Z)' && pf2.after === null && /"wallT":10/.test(pf2.p), JSON.stringify(pf2));
    check('Paramètres : choisir OneDrive comme dossier des plans', pc.opts && pc.opts.includes('OneDrive') && pc.opts.includes('GitHub (dépôt privé)') && pc.set && /OneDrive/.test(pc.set[1].dir) && pc.closed, JSON.stringify(pc));

    // Fichier > Fermer le plan : plan vide, sans nom (pas de retour au studio d'origine)
    check('avant la fermeture, le plan de test est ouvert (plan vierge nommé)', await run("document.body.classList.contains('custom')"));
    await run("studioApp.__trigger('closePlan')");
    await sleep(800);
    const docs = (await run('studioApp.__calls()')).filter(c => c[0] === 'setDocument');
    const closed = await run("(()=>{const s=JSON.parse(localStorage.getItem('studio3d-layout-v4')||'{}');return{custom:document.body.classList.contains('custom'),on:!!(s.house&&s.house.on),walls:s.house&&s.house.levels?s.house.levels.reduce((n,L)=>n+(L.walls||[]).length,0):-1,editor:!!(window.heIsOpen&&heIsOpen())};})()");
    check('Fichier > Fermer le plan : un plan vide s’affiche (pas le studio d’origine), sans ouvrir le plan 2D', closed.custom && closed.on && closed.walls === 0 && !closed.editor, JSON.stringify(closed));
    check('Fichier > Fermer le plan : le document n’a plus de nom ni de modifications', docs.length && docs[docs.length - 1][1].name === '' && docs[docs.length - 1][1].dirty === false, JSON.stringify(docs.slice(-1)));

    // le titre de la fenêtre est tenu à jour (setDocument)
    check('le titre de la fenêtre est tenu à jour', (await run('studioApp.__calls()')).some(c => c[0] === 'setDocument'));

    // redémarrage (coupure de courant) avec des modifications non enregistrées : le plan reste « modifié »,
    // et « Revenir à la version enregistrée » rouvre bien le plan enregistré
    const nItems = "((JSON.parse(localStorage.getItem('studio3d-layout-v4')||'{}').house||{}).levels||[]).reduce((n,L)=>n+(L.furn||[]).length,0)";   // meubles du plan
    const lastDoc = async () => { const d = (await run('studioApp.__calls()')).filter(c => c[0] === 'setDocument').pop(); return d && d[1]; };
    const restart = async () => { await wc.reload(); await sleep(3500); await run("document.querySelectorAll('dialog.news[open]').forEach(d=>d.close())"); };
    await run("(async()=>{studioApp.__trigger('planSaveAs');await new Promise(r=>setTimeout(r,400));const d=[...document.querySelectorAll('dialog.appdlg')].find(d=>d.open);d.querySelector('#pcName').value='Reprise';d.querySelector('#pcGo').click();})()");
    await sleep(600);
    const savedN = await run(nItems);
    await run("document.querySelector('#furnCat [data-fk]').click()");
    await sleep(4800);   // la copie de récupération est écrite 4 s après la modification
    const changedN = await run(nItems);
    await restart();
    const rs = await run("(()=>{const d=[...document.querySelectorAll('dialog.appdlg')].find(d=>d.open);return{dlg:!!d,btn:d&&(d.querySelector('[data-a=drop]')||{}).textContent}})()");
    const docAfter = await lastDoc();
    check('redémarrage : la copie non enregistrée est proposée', changedN === savedN + 1 && rs.dlg && /version enregistrée/.test(rs.btn), JSON.stringify({ savedN, changedN, rs }));
    check('redémarrage : le plan repris de la sauvegarde automatique reste « modifié »', docAfter && docAfter.name === 'Reprise' && docAfter.dirty === true, JSON.stringify(docAfter));
    await run("[...document.querySelectorAll('dialog.appdlg')].find(d=>d.open).querySelector('[data-a=drop]').click()");
    await sleep(800);
    const backN = await run(nItems), docBack = await lastDoc(), dlgGone = await run("![...document.querySelectorAll('dialog.appdlg')].some(d=>d.open)");
    check('« Revenir à la version enregistrée » rouvre le plan enregistré', backN === savedN && dlgGone && docBack && docBack.name === 'Reprise' && docBack.dirty === false, JSON.stringify({ savedN, backN, dlgGone, docBack }));
    await restart();
    const docClean = await lastDoc(), noRec = await run("![...document.querySelectorAll('dialog.appdlg')].some(d=>d.open)");
    check('redémarrage sans modification : le plan est « enregistré » et rien n’est proposé', docClean && docClean.name === 'Reprise' && docClean.dirty === false && noRec, JSON.stringify({ docClean, noRec }));
  } catch (e) {
    problems.push('exception du test : ' + (e && e.stack || e));
  }

  clearTimeout(timer);
  checks.forEach(c => console.log((c.ok ? '  OK   ' : '  ÉCHEC ') + c.name));
  if (problems.length) {
    console.error('\n' + problems.length + ' problème(s) :');
    problems.forEach(p => console.error(' - ' + p));
    app.exit(1);
  } else {
    console.log('\nTest de démarrage : ' + checks.length + ' vérifications réussies.');
    app.exit(0);
  }
});
