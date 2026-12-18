/* ---------- Image de la vue 3D (Fichier > Exporter une image, Ctrl+Maj+P) ---------- */
async function exportShot(){
  const el=document.getElementById('autosave'),say=t=>{if(el)el.textContent=t;};
  try{
    if(typeof renderer==='undefined'||!renderer)throw new Error('la vue 3D n\u2019est pas disponible');
    renderer.render(scene,camera);   // dessiné juste avant la lecture : sinon le canvas peut être vide
    const data=renderer.domElement.toDataURL('image/png'),name=(window.currentPlanName&&currentPlanName())||'Vision 3D';
    if(window.studioApp&&studioApp.saveImage){const r=await studioApp.saveImage(name,data);say('Image enregistrée : '+r.path);}
    else{const a=document.createElement('a');a.href=data;a.download=name.replace(/[\\/:*?"<>|]+/g,' ')+'.png';a.click();say('Image téléchargée.');}
  }catch(e){say('Export de l\u2019image impossible : '+(e&&e.message||e));}
}
if(!window.studioApp)window.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.shiftKey&&(e.key==='P'||e.key==='p')){e.preventDefault();exportShot();}});

/* ---------- Nouveautés : fenêtre affichée au premier lancement après une mise à jour (et dans Aide > Nouveautés) ----------
   À chaque livraison : ajouter une entrée EN TÊTE de NEWS, avec un id plus grand que le précédent. */
const NEWS=[
  {id:27,date:'18 décembre 2026',t:'Mise à l’échelle d’un plan importé',l:[
    'Mise à l’échelle (2 points) et Mesurer : faire glisser le plan le déplace sans poser de point ; seul un clic pose un point.',
    'Tant que l’image de plan n’est pas à l’échelle, un bouton « Mettre à l’échelle (2 points) » reste visible dans la colonne de droite : on peut y revenir après avoir déplacé l’image ou changé d’outil.',
    'Pendant la mise à l’échelle, la colonne de droite indique le point à cliquer (le premier, puis le deuxième), avec « Recommencer » et « Plus tard ».',
    'Corrigé : si l’image était mise à l’échelle à la main pendant la lecture des cotes, la barre « Lecture du texte du plan… » pouvait revenir après la détection des murs.']},
  {id:26,date:'18 décembre 2026',t:'Fermer le plan, choix de la pièce en 3D, corrections',l:[
    'Fichier › Fermer le plan (Ctrl+W) laisse maintenant un plan vide, sans nom, au lieu de réafficher le studio d’origine. Le modèle Studio Monaccia reste disponible dans Fichier › Nouveau plan.',
    'Panneaux Finitions et Éclairage ouverts : un clic sur un sol ou un mur de la vue 3D choisit la pièce.',
    'Import d’un plan : les fenêtres à deux vantaux dessinées en traits clairs sont reconnues comme des fenêtres.',
    'La barre de progression ne reste plus affichée quand on annule la détection des murs, ou qu’on change d’étage pendant la lecture du plan.',
    'Corrigé : juste après l’ouverture d’un plan, Ctrl+Z ramenait le plan précédent (et Ctrl+S pouvait alors écraser le plan ouvert). Ouvrir, créer ou fermer un plan remet maintenant l’historique à zéro.',
    'Corrigé : un plan copié ou renommé dans l’explorateur Windows s’ouvre sous le nom de son fichier ; Ctrl+S n’écrase plus le plan d’origine.',
    'Corrigé : Suppr et Échap n’agissent plus sur le plan 2D ou électrique quand une fenêtre (Paramètres, Enregistrer…) est ouverte par-dessus. Fichier › Recharger demande d’abord d’enregistrer les modifications.',
    'Corrigé : après une coupure de courant (ou une fermeture sans enregistrer), le plan rouvert garde son état « modifié » au lieu d’être marqué comme enregistré. Dans la fenêtre « Plan non enregistré retrouvé », « Revenir à la version enregistrée » rouvre vraiment le plan enregistré.',
    'GitHub : les plans de plus de 1 Mo (avec une image de plan importée) s’ouvrent, se renomment et se copient correctement.']},
  {id:25,date:'15 décembre 2026',t:'Barre de progression et choix de la pièce',l:[
    'Une barre de progression s’affiche pendant la lecture du PDF ou de l’image, la lecture des cotes et du texte, puis la détection des murs, portes et fenêtres.',
    'La fenêtre Paramètres a une navigation par catégories à gauche (Affichage, Plan 2D, Détection, Enregistrement, Vue 3D, Mises à jour).',
    'Éclairage : un bouton « Des spots dans cette pièce » ajoute des spots encastrés en plus du plafonnier.',
    'Portes et fenêtres : mieux distinguées à l’import d’un plan (arc de battant = porte). En 3D, un clic sur une porte ou une fenêtre ouvre un panneau : type, largeur, hauteur, allège et couleur.',
    'Mobilier : un meuble posé au sol ne peut plus traverser un mur.',
    'Plan personnalisé : les panneaux Finitions et Éclairage ont des boutons pour choisir la pièce, et n’affichent que celle-ci.']},
  {id:24,date:'15 décembre 2026',t:'Finitions et Éclairage : une pièce à la fois',l:[
    'Les panneaux Finitions et Éclairage n’affichent que la pièce choisie (Salle, Cuisine ou Salle de bain) : sols, murs et luminaires. Elle se choisit dans le panneau ou avec les boutons de cadrage en haut de la vue.',
    'Nouveautés : les trois dernières sont affichées (la plus récente en bas), les plus anciennes sont dans « Archives ».']},
  {id:23,date:'15 décembre 2026',t:'Le logiciel s’appelle Vision 3D',l:[
    'Vision Plan 3D devient Vision 3D (titre, menus, installateur, raccourci).',
    'Le dossier des plans passe de « Studio 3D\\Plans » à « Vision 3D\\Plans » (Documents, OneDrive, Google Drive, Dropbox). L’ancien dossier est renommé tout seul au démarrage : tes plans sont conservés.']},
  {id:22,date:'15 décembre 2026',t:'Paramètres complets',l:[
    'Affichage : thème clair, sombre ou automatique ; taille du texte des cotes ; langue (français ou anglais pour les textes principaux).',
    'Plan 2D : pas de l’aimantation, grille (affichage et pas), épaisseur et hauteur des nouveaux murs, dimensions proposées des portes et des fenêtres.',
    'Détection : échelle lue automatiquement ou demandée à chaque fois.',
    'Enregistrement : garder les 5 ou 10 dernières versions de chaque plan (dossier Versions), date dans le nom proposé.',
    'Vue 3D : qualité (ombres, résolution), vitesse de promenade, sensibilité de la souris.',
    'Mises à jour automatiques activables ou non, bouton « Rechercher une mise à jour », version installée, réinitialisation des réglages.']},
  {id:21,date:'15 décembre 2026',t:'Paramètres : unités, cotes, détection, sauvegarde automatique',l:[
    'La fenêtre Paramètres (menu Fichier › Paramètres…) regroupe maintenant plusieurs réglages : unité des longueurs (m, cm, pieds-pouces), ce que mesurent les cotes des murs (axe, nu intérieur, hors tout), aimantation au démarrage, sensibilité de la détection des murs et sauvegarde automatique du plan.',
    'La roue dentée de la barre du haut est retirée : les Paramètres se trouvent dans le menu Fichier.']},
  {id:20,date:'15 décembre 2026',t:'Murs bien droits, et plans en pieds',l:[
    'Pendant le déplacement d’un coin, chaque mur touché affiche sa longueur et son angle : « horizontal ✓ », « vertical ✓ » ou « penché de X° ».',
    'Un coin lâché presque en face d’un autre coin s’aligne tout seul : les murs restent bien horizontaux et verticaux, sans petit décrochement.',
    'Plans américains : les cotes en pieds et pouces (57\'-5") et les surfaces en pieds carrés (174 sq ft) sont lues et converties, l’échelle du plan importé est donc juste.']},
  {id:19,date:'15 décembre 2026',t:'Détection des murs : nouveau modèle appris',l:[
    'Plan importé › Détecter les murs utilise un nouveau modèle, entraîné plus longtemps sur des milliers de plans réels et de plans dessinés pour l’occasion : il reconnaît mieux les cloisons fines, les portes et les fenêtres.',
    'Le plan n’est plus déformé avant la détection : les marges blanches sont retirées et ses proportions sont gardées.']},
  {id:18,date:'15 décembre 2026',t:'Enregistrer sur ce PC ou sur un drive, et Paramètres',l:[
    'Les plans s’enregistrent maintenant sur ce PC (Documents › Vision 3D › Plans), sans passer par GitHub.',
    'Nouveau bouton Paramètres (roue dentée, en haut à droite, aussi dans le plan 2D) : choisis où enregistrer les plans. OneDrive, Google Drive et Dropbox sont proposés quand leur application est installée : elle synchronise le dossier, tes plans sont alors sauvegardés en ligne et se retrouvent sur tes autres PC.',
    'Fichier › Ouvrir liste les plans du dossier, avec Renommer et Supprimer ; « Ouvrir le dossier » l’affiche dans l’explorateur.',
    'GitHub reste possible dans Paramètres. Tes plans GitHub peuvent être copiés dans le dossier choisi en un clic (Paramètres › Copier mes plans GitHub).']},
  {id:17,date:'15 décembre 2026',t:'Plan 2D : cotes de l’élément choisi et textes sur le plan',l:[
    'En sélectionnant un élément, la colonne de droite donne ses cotes : pour un mur, sa longueur sur l’axe, entre les murs voisins et hors tout ; pour une porte ou une fenêtre, l’écart jusqu’au mur de chaque côté ; pour un meuble, la distance aux murs autour.',
    'Ces écarts se modifient directement : tape 50 cm et la porte (ou le meuble) se place à 50 cm du mur.',
    'Le nouvel outil « Texte » (rail de gauche) écrit un texte sur le plan : sur une ou plusieurs lignes, avec sa taille, sa couleur, sa rotation et le gras. Il se déplace à la souris.']},
  {id:16,date:'15 décembre 2026',t:'Barres du haut harmonisées, cotes et murs droits',l:[
    'La barre du plan 2D est rangée comme celle de la vue 3D : nom du plan, Enregistrer et Annuler à gauche, le sélecteur « Vue 3D | Plan 2D » au milieu, puis les niveaux, les outils et l’aide.',
    'On passe de la vue 3D au plan 2D (et inversement) avec ce sélecteur, au même endroit dans les deux barres ; on peut enregistrer sans quitter le plan 2D.',
    'Le bouton « Cotes » du plan 2D affiche la longueur de tous les murs.',
    'En tirant un mur, son angle s’affiche en direct (« horizontal ✓ » ou « penché de 0,3° ») ; un mur droit se place au centimètre (position de son axe).']},
  {id:15,date:'15 décembre 2026',t:'Plan 2D : grille, règles, meubles et barre du haut',l:[
    'La grille s’affine avec le zoom (de 5 cm à quelques mètres) et des règles graduées en mètres bordent le plan en haut et à gauche.',
    'Les meubles sont dessinés vus de dessus, comme sur un plan d’architecte (coussins, oreillers, cuvette, feux, marches d’escalier…), sur le plan comme dans le tiroir des meubles.',
    'La barre du haut prend le style de la vue 3D : Aimantation et Recentrer en icônes, les niveaux au centre avec un petit dessin d’immeuble par étage, et « Vue 3D » pour revenir.',
    'Les sous-menus (Ouvertures, Pièces…) sont alignés à gauche.']},
  {id:14,date:'15 décembre 2026',t:'Plan 2D : murs droits et pièces reconnues',l:[
    'Un mur sélectionné indique s’il est droit (« horizontal ✓ ») ou penché, et le bouton « Redresser le mur » le rend droit en un clic, en restant accroché au mur voisin.',
    'En déplaçant le bout d’un mur, il se cale à l’horizontale (ou à la verticale) de l’autre bout, même posé sur un mur voisin.',
    'Une pièce est reconnue même quand une cloison s’arrête un peu avant le mur d’en face (jusqu’à 40 cm), ce qui arrive souvent sur les plans importés.']},
  {id:13,date:'14 décembre 2026',t:'Plan 2D : messages dans une fenêtre',l:[
    'Les messages de l’import (cotes illisibles, erreurs, murs créés…) s’affichent maintenant dans une fenêtre avec un bouton Fermer, au lieu de rester dans le panneau de droite. Entrée ou Échap la ferme.']},
  {id:12,date:'14 décembre 2026',t:'Plan 2D : nouveaux menus',l:[
    'La colonne de gauche devient un rail d’icônes plus étroit (le plan est plus large) : Choisir, Mesurer, Mur, Pièces, Zones, Ouvertures, Meubles et Plan importé. Les groupes s’ouvrent en menu volant.',
    'Les meubles s’ouvrent dans un tiroir avec un champ de recherche (« lit », « table »…) et des vignettes à leurs proportions.',
    'Le panneau de droite est organisé en trois onglets : Sélection, Plan (image de plan) et Niveaux. Un élément cliqué ramène sur Sélection.',
    'L’aide de l’outil actif s’affiche en bas du plan, et l’info-bulle d’« Aimantation » explique la grille de 5 cm.']},
  {id:11,date:'14 décembre 2026',t:'Fichier : Fermer le plan',l:[
    'Nouvelle commande Fichier > Fermer le plan (Ctrl+W) : elle ferme le plan en cours et revient à l’agencement d’origine, sans nom.',
    'Si le plan a des modifications non enregistrées, l’application demande d’abord de l’enregistrer ou de fermer sans enregistrer.']},
  {id:10,date:'14 décembre 2026',t:'Murs détectés par un modèle appris',l:[
    'Plan 2D : la détection des murs s’appuie maintenant sur un petit réseau de neurones intégré à l’application (hors ligne, sans compte), entraîné sur 3 000 plans d’architecte. Il repère les murs, cloisons, portes et fenêtres même sur des plans peu contrastés ou chargés.',
    'L’application compare ce résultat à la détection classique et garde le meilleur ; le panneau « Détecter les murs » indique laquelle a servi, et une case permet de couper le modèle.',
    'Le modèle est réservé à un usage personnel (données d’entraînement CubiCasa5k, licence non commerciale).']},
  {id:9,date:'12 décembre 2026',t:'Plan importé : échelle, noms et surfaces lus automatiquement',l:[
    'Plan 2D : à l’import d’une image ou d’un PDF, l’application lit les cotes écrites sur le plan (ex. « 14,39 ») et met l’image à l’échelle toute seule, puis crée les murs. La mise à l’échelle à 2 points reste disponible si les cotes sont illisibles.',
    'Les pièces reprennent les noms écrits sur le plan (Séjour, Chambre, Entrée…), et la surface imprimée (« 14,6 m² ») est comparée à celle des pièces créées : un écart de plus de 10 % est signalé.',
    'Tout se fait hors ligne, sans clé ni compte : la lecture du texte est intégrée à l’application.']},
  {id:8,date:'12 décembre 2026',t:'Murs détectés automatiquement sur les plans en couleur',l:[
    'Plan 2D : après la mise à l’échelle d’une image ou d’un PDF, les murs, portes, fenêtres et pièces sont créés tout seuls (Ctrl+Z pour annuler).',
    'La détection reconnaît maintenant les plans d’agence en couleur : murs gris, pièces en aplats, cloisons en double trait ; elle ignore les cotes, textes, meubles et le cartouche.',
    'Les murs isolés (contours de meubles, textes soulignés) sont écartés ; si le niveau contient déjà des murs, rien n’est écrasé et un aperçu est proposé.']},
  {id:7,date:'12 décembre 2026',t:'Détection automatique des murs d’un plan importé',l:[
    'Plan 2D : « Détecter les murs de l’image » transforme les murs d’une image ou d’un PDF importé en vrais murs, aux dimensions du plan (après la mise à l’échelle).',
    'Aperçu en orange avant validation ; les cotes, textes et meubles (traits fins) sont ignorés, les angles se referment et les pièces se créent toutes seules.',
    'Les vides entre deux murs alignés (30 cm à 3 m) deviennent des portes ou des fenêtres, à vérifier ensuite.',
    'Réglages : épaisseur minimale des murs, murs en double trait ou hachurés.']},
  {id:6,date:'12 décembre 2026',t:'Plan importé, zones sans mur, réglage des murs en 3D',l:[
    'Plan 2D : importer une image (PNG, JPG, WebP) ou un PDF à décalquer ; mise à l’échelle en cliquant deux points d’une cote connue, opacité, rotation. L’image est propre à chaque niveau.',
    'Plan 2D : outil « Mesurer une distance » pour contrôler les cotes d’un plan importé.',
    'Plan 2D : zones sans mur (rectangulaires ou libres) pour une cuisine ouverte, un coin repas…',
    'Supprimer le mur entre deux pièces les fusionne en une seule.',
    'Étages : gestion des niveaux (nom, hauteur sous plafond, ajout, suppression) dans la colonne de droite du Plan 2D ; chaque niveau a sa couleur ; les murs rejoignent toujours le plancher du dessus.',
    'Vue 3D : clic droit sur un sol ou un mur pour changer sa couleur et sa matière ; les réglages d’un mur (couleur, matière, plinthe) ne concernent que ce mur.']},
  {id:5,date:'11 décembre 2026',t:'Plus de meubles, cuisine modulaire et escaliers',l:[
    'Une trentaine de meubles en plus, rangés en sections repliables (une seule ouverte à la fois, en 3D comme en 2D).',
    'Cuisine modulaire : longueur réglable, plan de travail continu, évier, plaque, meubles hauts, hotte et crédence.',
    'Escaliers droit, quart tournant, demi-tournant et hélicoïdal, avec hauteur, contremarches et rampe réglables.',
    'Spots encastrés : nombre de spots réglable.',
    'Les meubles se retournent dos au mur quand on les colle, ne s’imbriquent plus et les chaises rentrent sous les tables.',
    'Murs : les couleurs et finitions d’une pièce sont conservées quand un nouveau tracé la découpe.',
    'Étages : chaque niveau a ses murs, pièces, portes et meubles ; barre de niveaux dans la vue 3D et dans le Plan 2D, gestion dans l’onglet Structure (hauteur sous plafond par niveau, copie des murs).',
    'Le plancher de l’étage s’ouvre au-dessus d’un escalier, et la Promenade permet de monter et descendre les escaliers.']},
  {id:4,date:'11 décembre 2026',t:'Finitions des murs',l:[
    'Matière des murs de chaque pièce : peinture, brique, lambris ou faïence (teintées par la couleur choisie).',
    'Plinthes au bas des murs, avec leur couleur, interrompues par les portes.',
    'Fichier > Exporter une image de la vue 3D (Ctrl+Maj+P) : image PNG enregistrée dans Documents\\Vision 3D\\Images.',
    'Fichier > Ouvrir > Versions > Renommer : change le nom d\u2019un plan GitHub.']},
  {id:3,date:'11 décembre 2026',t:'Sauvegarde plus sûre, couleur de chaque mur',l:[
    'Finitions : la couleur de chaque mur d’une pièce se règle séparément (« Mur par mur »).',
    'Après une coupure de courant ou un arrêt brutal, l’application propose de reprendre le plan non enregistré.',
    'Fichier > Ouvrir : le bouton « Versions » rouvre une version précédente d’un plan.',
    'Si GitHub ne répond pas, une copie du plan est gardée sur ce PC ; Ctrl+S réessaie ensuite.',
    'À la fermeture avec des modifications non enregistrées, on peut enregistrer, annuler ou fermer.',
    'Un nouveau plan doit être nommé dès sa création ; le modèle Studio Monaccia reste proposé en lien discret.',
    'Un fichier de plan abîmé ou trop récent est signalé clairement à l’ouverture.']},
  {id:2,date:'11 décembre 2026',t:'Plans de maison',l:[
    'Plan électrique : appareils ajoutés automatiquement selon le type de pièce, avec statistiques.',
    'Sols différents selon la pièce ; luminaires liés aux meubles ; hauteur sous plafond ; nouveaux meubles.']},
];
const NEWS_KEY='studio3d-news-seen';
let newsDlg=null;
function showNews(all){
  let seen=null;try{const v=localStorage.getItem(NEWS_KEY);if(v!==null)seen=+v;}catch(e){}
  const list=all?NEWS:(seen===null?NEWS.slice(0,1):NEWS.filter(n=>n.id>seen));
  if(!list.length)return;
  if(!newsDlg){newsDlg=document.createElement('dialog');newsDlg.className='appdlg news';document.body.appendChild(newsDlg);}
  const e=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  // les 3 dernières nouveautés (la plus récente en bas) ; toutes les autres sont dans l'archive, repliée, en haut
  const recent=list.slice(0,3).reverse(),rest=NEWS.filter(n=>!recent.includes(n)&&n.id<recent[0].id).reverse();
  const block=n=>'<h4>'+e(n.t)+' <small>'+e(n.date)+'</small></h4><ul>'+n.l.map(x=>'<li>'+e(x)+'</li>').join('')+'</ul>';
  newsDlg.innerHTML='<h3>Nouveautés</h3>'+
    (rest.length?'<details class="newsarch"><summary>Archives ('+rest.length+')</summary>'+rest.map(block).join('')+'</details>':'')+
    recent.map(block).join('')+
    '<div class="dlgbtns"><button aria-pressed="true" data-a="ok">Compris</button></div>';
  newsDlg.querySelector('[data-a=ok]').onclick=()=>newsDlg.close();
  newsDlg.showModal();newsDlg.scrollTop=newsDlg.scrollHeight;   // la plus récente est en bas
  try{localStorage.setItem(NEWS_KEY,String(NEWS[0].id));}catch(x){}
}
// au lancement : seulement si rien d'autre n'est affiché (sinon ce sera pour la prochaine fois)
setTimeout(()=>{if(!document.querySelector('dialog[open]'))showNews(false);},1500);

document.getElementById('viewBtn').addEventListener('click',resetView);
/* ---------- Propositions d'agencement aléatoires ----------
   Règles : les meubles restent dans la pièce, ne se chevauchent pas, ne bloquent ni l'entrée,
   ni l'armoire encastrée, ni les deux portes-fenêtres ; la zone du lit reste libre au sol pour
   qu'il puisse descendre ; l'armoire et le canapé gardent un dégagement devant eux ; et un
   passage d'au moins 50 cm relie l'entrée à chaque meuble et à chaque ouverture. */
let KEEP=[];
function keepZones(){
  // 1re zone : entrée (porte + battant) ou dégagement devant l'armoire murale
  return[entryCup?[doorX0-0.05,doorX1+0.05,D-0.60,D]:[2.70,W,3.15,D],[0.77,1.89,3.50,D],[0,0.70,0.48,1.48],[0,0.80,2.64,3.64]];
}
const WALLS=['back','front','left','right'];
const wLen=k=>(k==='back'||k==='front')?W:D;
function wpt(k,al,dp){if(k==='back')return[al,dp];if(k==='front')return[al,D-dp];if(k==='left')return[dp,al];return[W-dp,al];}
const wrot=k=>({back:0,front:Math.PI,left:Math.PI/2,right:-Math.PI/2})[k];
function wrect(k,a0,a1,d0,d1){const p=wpt(k,a0,d0),q=wpt(k,a1,d1);return[Math.min(p[0],q[0]),Math.max(p[0],q[0]),Math.min(p[1],q[1]),Math.max(p[1],q[1])];}
const ovl=(a,b,m=0.02)=>a[0]<b[1]-m&&a[1]>b[0]+m&&a[2]<b[3]-m&&a[3]>b[2]+m;
const pick=a=>a[Math.floor(Math.random()*a.length)];
function randAlong(k,w){const L=wLen(k);if(w>L)return null;return Math.min(L-w/2,Math.max(w/2,Math.round((w/2+Math.random()*(L-w))*20)/20));}
const inRoom=r=>r[0]>=-0.001&&r[1]<=W+0.001&&r[2]>=-0.001&&r[3]<=D+0.001;
const sq=(p,h)=>[p[0]-h,p[0]+h,p[1]-h,p[1]+h];

function reachable(obst,targets){
  const S=0.05,nx=Math.ceil(W/S),nz=Math.ceil(D/S),R=5,idx=(i,j)=>i*nz+j;
  const blk=new Uint8Array(nx*nz);
  for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
    if(i<R||j<R||i>=nx-R||j>=nz-R){blk[idx(i,j)]=1;continue;}
    const x=(i+0.5)*S,z=(j+0.5)*S;
    if(obst.some(r=>x>r[0]-R*S&&x<r[1]+R*S&&z>r[2]-R*S&&z<r[3]+R*S))blk[idx(i,j)]=1;
  }
  // départ : devant la porte d'entrée, ou devant la porte côté cuisine si l'entrée est remplacée par l'armoire
  const si=Math.floor((entryCup?0.55:3.18)/S),sj=Math.floor((entryCup?3.14:3.72)/S);
  if(blk[idx(si,sj)])return false;
  const seen=new Uint8Array(nx*nz),q=[idx(si,sj)];seen[q[0]]=1;
  while(q.length){
    const c=q.pop(),i=Math.floor(c/nz),j=c%nz;
    [[1,0],[-1,0],[0,1],[0,-1]].forEach(([a,b])=>{const ii=i+a,jj=j+b;if(ii<0||jj<0||ii>=nx||jj>=nz)return;const n=idx(ii,jj);if(!seen[n]&&!blk[n]){seen[n]=1;q.push(n);}});
  }
  return targets.every(([tx,tz])=>{
    for(let i=Math.max(0,Math.floor((tx-0.3)/S));i<=Math.min(nx-1,Math.floor((tx+0.3)/S));i++)
      for(let j=Math.max(0,Math.floor((tz-0.3)/S));j<=Math.min(nz-1,Math.floor((tz+0.3)/S));j++)
        if(seen[idx(i,j)])return true;
    return false;
  });
}

function tryLayout(){
  KEEP=keepZones();
  const placed=[],plan={},targets=[[0.55,0.98],[0.55,3.14],[1.33,3.62],[(doorX0+doorX1)/2,3.62]],obst=[];
  const blocked=(r,keep)=>!inRoom(r)||(keep||KEEP).some(k=>ovl(r,k))||placed.some(p=>ovl(r,p.rect));
  const clearOk=r=>{const c=[Math.max(0,r[0]),Math.min(W,r[1]),Math.max(0,r[2]),Math.min(D,r[3])];return !placed.some(p=>!p.zone&&ovl(c,p.rect));};
  // toutes les positions valides le long des murs (pas de 5 cm), puis tirage au sort parmi elles
  function spot(w,d,clear,extra){
    const opts=[];
    for(const k of WALLS){
      const L=wLen(k);if(w>L)continue;
      for(let c=w/2;c<=L-w/2+1e-6;c+=0.05){
        const r=wrect(k,c-w/2,c+w/2,0,d);if(blocked(r))continue;
        if(clear&&!clearOk(wrect(k,c-w/2,c+w/2,d,d+clear)))continue;
        if(extra&&!extra(k,c))continue;
        opts.push({k,c,r});
      }
    }
    return opts.length?pick(opts):null;
  }
  const chairSets=(k,c)=>{
    const tw=tableSize.w,cd=0.065+tableSize.d,ax=(k==='back'||k==='front')?[1,0]:[0,1],sets=[];
    sets.push({pat:'ends',chairs:[-1,1].map(sn=>({p:wpt(k,c+sn*(tw/2+0.10),0.065+tableSize.d*0.5),r:Math.atan2(-sn*ax[0],-sn*ax[1])}))});
    if(tw>=0.80)sets.push({pat:'front',chairs:[-1,1].map(sn=>({p:wpt(k,c+sn*tw/4,cd+0.10),r:wrot(k)+Math.PI}))});
    return sets.filter(st=>st.chairs.every((ch,i)=>{
      const cr=sq(ch.p,0.23);
      if(blocked(cr,KEEP.slice(0,2)))return false;   // les chaises se déplacent : elles peuvent frôler les portes-fenêtres
      return !st.chairs.some((o,j)=>j<i&&ovl(cr,sq(o.p,0.23)));
    }));
  };
  // éléments verrouillés (ou chaises qu'on ne peut pas déplacer) : ils restent en place et deviennent des obstacles
  const use=(key,it)=>showState[key]&&!hiddenIds.has(it.id)&&!isLocked(it);
  const chairIts=items.filter(i=>i.id.startsWith('chair'));
  const chairsFree=showState.chairs&&chairIts.every(c=>!isLocked(c)&&!hiddenIds.has(c.id)&&!removed.has(c.id));
  [bedItem,sofaItem,wardItem,tableItem,plantItem,...chairIts].forEach(it=>{
    const stay=isLocked(it)||(it.id.startsWith('chair')&&!chairsFree);
    if(stay&&it.obj.visible){const r=itemBox(it);placed.push({rect:r});obst.push(r);}
  });
  if(use('bed',bedItem)){
    const o=spot(2.0,BZ,0);if(!o)return null;
    placed.push({rect:o.r,zone:true});obst.push(wrect(o.k,o.c-1,o.c+1,0,0.10));plan.bed=o;
  }
  const order=['sofa','wardrobe','table'].sort(()=>Math.random()-0.5);
  for(const it of order){
    if(it==='sofa'&&use('sofa',sofaItem)){
      const w=sofaSize.w,d=sofaSize.d,o=spot(w,d,0.50);if(!o)return null;
      placed.push({rect:o.r},{rect:wrect(o.k,o.c-w/2,o.c+w/2,d,d+0.50),zone:true});obst.push(o.r);targets.push(wpt(o.k,o.c,d+0.35));plan.sofa=o;
    }
    if(it==='wardrobe'&&use('wardrobe',wardItem)){
      const w=wardSize.w,d=wardSize.d,o=spot(w,d,0.60);if(!o)return null;
      placed.push({rect:o.r},{rect:wrect(o.k,o.c-w/2,o.c+w/2,d,d+0.60),zone:true});obst.push(o.r);targets.push(wpt(o.k,o.c,d+0.35));plan.wardrobe=o;
    }
    if(it==='table'&&use('table',tableItem)){
      const tw=tableSize.w,cd=0.065+tableSize.d;
      const o=spot(tw,cd,0,chairsFree?(k,c)=>chairSets(k,c).length>0:null);if(!o)return null;
      const st=chairsFree?pick(chairSets(o.k,o.c)):null;   // choisi avant de poser la table : les chaises se glissent dessous
      placed.push({rect:o.r});obst.push(o.r);plan.table={k:o.k,c:o.c,chairs:[]};
      if(st){
        st.chairs.forEach(ch=>{const cr=sq(ch.p,0.23);placed.push({rect:cr});obst.push(cr);});
        plan.table.chairs=st.chairs;plan.table.pat=st.pat;
      }
      targets.push(wpt(o.k,o.c,cd+0.65));
    }
  }
  if(use('plant',plantItem)){
    const o=spot(0.5,0.5,0);if(!o)return null;
    placed.push({rect:o.r});obst.push(o.r);plan.plant=o;
  }
  if(!reachable(obst,targets))return null;
  return plan;
}

let layoutCount=0;
function applyLayout(plan){
  const setW=(it,k,c,dp)=>{const p=wpt(k,c,dp);it.obj.position.set(p[0],0,p[1]);it.obj.rotation.y=wrot(k);};
  if(plan.bed){setW(bedItem,plan.bed.k,plan.bed.c,0);snapWall(bedItem);}
  if(plan.table){
    setW(tableItem,plan.table.k,plan.table.c,0);snapWall(tableItem);
    const chs=items.filter(i=>i.id.startsWith('chair'));
    plan.table.chairs.forEach((ch,i)=>{if(chs[i]){chs[i].obj.position.set(ch.p[0],0,ch.p[1]);chs[i].obj.rotation.y=ch.r;}});
  }
  if(plan.wardrobe)setW(wardItem,plan.wardrobe.k,plan.wardrobe.c,wardSize.d/2);
  if(plan.sofa)setW(sofaItem,plan.sofa.k,plan.sofa.c,sofaSize.d/2);
  if(plan.plant)setW(plantItem,plan.plant.k,plan.plant.c,0.25);
  select(null);save();
}
const layoutNote=document.getElementById('layoutNote');
document.getElementById('randBtn').addEventListener('click',()=>{
  let plan=null;
  for(let i=0;i<400&&!plan;i++)plan=tryLayout();
  layoutNote.hidden=false;
  if(!plan){layoutNote.textContent="Aucun agencement trouvé avec ces dimensions. Réduis un meuble ou masques-en un, puis réessaie.";return;}
  applyLayout(plan);layoutCount++;
  const parts=[];
  if(plan.bed)parts.push('lit sur le '+WALLNAME[plan.bed.k]);
  if(plan.table)parts.push('table sur le '+WALLNAME[plan.table.k]+(plan.table.pat?(plan.table.pat==='ends'?' (chaises aux extrémités)':' (chaises devant)'):''));
  if(plan.wardrobe)parts.push('armoire sur le '+WALLNAME[plan.wardrobe.k]);
  if(plan.sofa)parts.push('canapé sur le '+WALLNAME[plan.sofa.k]);
  if(plan.plant)parts.push('plante contre le '+WALLNAME[plan.plant.k]);
  layoutNote.textContent='Proposition '+layoutCount+' : '+parts.join(', ')+'. Clique encore pour une autre.';
});
document.getElementById('resetBtn').addEventListener('click',()=>{
  Object.assign(sofaSize,{w:1.60,d:0.88,h:0.80});buildSofa();sofaInfo();syncSofaInputs();
  Object.assign(wardSize,{w:0.90,d:0.55,h:2.10});buildWardrobe();wardInfo();syncWardInputs();
  Object.assign(tableSize,{w:0.80,d:0.70,h:0.75});buildTable();tableInfo();syncTableInputs();
  Object.assign(showState,{bed:true,sofa:true,table:true,chairs:true,wardrobe:true,fan:true,plant:true,garden:true,mountains:true,kitchen:true,bath:true,shelf:true,fire:true,coffee:true,art1:true,art2:true,art3:true});hiddenIds.clear();applyShow();
  sofaBackTarget=0;sofaBackT=0;syncSofaBackBtn();sofaBack.rotation.x=0;
  shelfSize.w=0.65;shelfSize.d=0.60;shelfSize.y=0.86;shelfSize.f=0.30;shelfItem.w=shelfSize.w;shelfItem.d=shelfSize.d;buildShelf();shelfInfo();syncShelfInputs();
  ac.y=WINY1+0.10;buildAC();acInfo();syncAcInputs();
  Object.assign(mirror,{w:0.45,h:0.60,y:1.10});mirrorItem.d=mirror.w;buildMirror();mirrorInfo();syncMirrorInputs();
  Object.assign(cshelf,{w:0.50,d:0.30,h:1.80,n:5,back:true,side:false,turn:false});cshelfItem.w=cshelf.w;cshelfItem.d=cshelf.d;buildCShelf();cshelfInfo();syncCShelfInputs();
  kWin2.w=0.45;kWin2.h=0.35;kWin2.y=1.60;buildKitchenRight();syncKWin2Inputs();
  applyDefaults();tableTarget=1;syncTableBtn();select(null);save();
});

function ease(t){return t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;}
function step(cur,target,dt,dur){
  if(reduceMotion)return target;
  const s=dt/dur;return cur<target?Math.min(target,cur+s):Math.max(target,cur-s);
}

/* ---------- Interface : barre du haut, liste des objets, annuler / rétablir, navigation, raccourcis, barre d'état ---------- */
let navStep=null;   // animation de la caméra (vols vers une pièce ou un objet), appelée à chaque image
{
const $=id=>document.getElementById(id);
const esc=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const typing=()=>{const a=document.activeElement;return!!a&&(/INPUT|TEXTAREA|SELECT/.test(a.tagName)||a.isContentEditable);};
const setP=(b,v)=>{if(b&&b.getAttribute('aria-pressed')!==String(v))b.setAttribute('aria-pressed',String(v));};

/* --- nom du plan dans la barre du haut --- */
const docName=$('docName'),docState=$('docState');
window.setDocTitle=(name,dirty)=>{
  docName.textContent=name||'Plan sans titre';
  docState.textContent=dirty?'· modifié':'';docState.classList.toggle('dirty',!!dirty);
};
if(desktop)window.setDocTitle(window.currentPlanName?window.currentPlanName():'',false);
else{
  const _setCurPlan=setCurPlan;
  setCurPlan=function(n){_setCurPlan(n);window.setDocTitle(ghCurName,false);};
  window.setDocTitle(ghCurName,false);
}

/* --- Fichier --- */
function fileNew(){
  if(window.studioNew){window.studioNew();return;}
  applyPlan(DEFAULT_STATE);setCurPlan('');
}
$('fNew').addEventListener('click',fileNew);
$('fOpen').addEventListener('click',()=>planOpenDlg());
$('fSave').addEventListener('click',()=>planSaveQuick());
const menu=document.createElement('div');menu.className='menu';menu.hidden=true;menu.setAttribute('role','menu');
menu.innerHTML='<button role="menuitem" data-m="saveas">Enregistrer sous…<kbd>Ctrl+Maj+S</kbd></button>'+
  '<hr><button role="menuitem" data-m="folder">Ouvrir le dossier des plans</button><button role="menuitem" data-m="settings">Paramètres…</button>';
document.body.appendChild(menu);
const fMore=$('fMore');let menuAt=fMore;
function closeMenu(){menu.hidden=true;menuAt.setAttribute('aria-expanded','false');}
// ouvre le menu sous le bouton cliqué (barre 3D, ou barre du plan 2D par-dessus laquelle il doit passer)
window.fileMenuAt=b=>{
  if(!menu.hidden){const same=b===menuAt;closeMenu();if(same)return;}
  menuAt=b;menu.style.zIndex=b===fMore?'':'1000';
  const r=b.getBoundingClientRect();menu.style.left=Math.max(8,r.left-8)+'px';menu.style.top=(r.bottom+4)+'px';
  menu.hidden=false;b.setAttribute('aria-expanded','true');menu.querySelector('button').focus();
};
fMore.addEventListener('click',e=>{e.stopPropagation();window.fileMenuAt(fMore);});
menu.addEventListener('click',e=>{
  const b=e.target.closest('[data-m]');if(!b)return;closeMenu();
  if(b.dataset.m==='saveas')planSaveAsDlg();else if(b.dataset.m==='settings')openSettings();else planFolder();
});
document.addEventListener('pointerdown',e=>{if(!menu.hidden&&!menu.contains(e.target)&&!menuAt.contains(e.target))closeMenu();});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!menu.hidden){closeMenu();menuAt.focus();}});

/* --- Annuler / Rétablir : chaque modification de l'agencement (hors vue) devient une étape --- */
const hist={past:[],future:[],cur:null,lock:false,t:0};
const snap=()=>{const s=getState();delete s.view;return JSON.stringify(s);};
hist.cur=snap();
const undoBtn=$('undoBtn'),redoBtn=$('redoBtn');
function syncHist(){undoBtn.disabled=!hist.past.length;redoBtn.disabled=!hist.future.length;}
function record(){
  clearTimeout(hist.t);hist.t=0;
  const s=snap();if(s===hist.cur)return;
  hist.past.push(hist.cur);if(hist.past.length>100)hist.past.shift();
  hist.cur=s;hist.future.length=0;syncHist();
}
const _saveHist=save;
save=function(){_saveHist.apply(this,arguments);if(hist.lock)return;clearTimeout(hist.t);hist.t=setTimeout(record,300);};
function restoreSnap(s){
  const keep=selected&&selected.id;
  hist.lock=true;
  try{const st=JSON.parse(s);st.view={cam:camera.position.toArray(),tgt:controls.target.toArray()};applyPlan(st);}
  finally{hist.lock=false;}
  hist.cur=s;syncHist();
  if(keep&&!frozen){const it=allItems().find(i=>i.id===keep);if(it&&shown(it.obj))select(it);}
}
function undo(){if(hist.t)record();if(!hist.past.length)return;hist.future.push(hist.cur);restoreSnap(hist.past.pop());}
function redo(){if(!hist.future.length)return;hist.past.push(hist.cur);restoreSnap(hist.future.pop());}
undoBtn.addEventListener('click',undo);redoBtn.addEventListener('click',redo);syncHist();
// plan ouvert, créé ou fermé : l'historique repart de zéro (sinon Ctrl+Z ramènerait le plan précédent sous le nom du nouveau, et Ctrl+S l'écraserait)
window.histReset=()=>{clearTimeout(hist.t);hist.t=0;hist.past.length=0;hist.future.length=0;hist.cur=snap();syncHist();};
// dans l'application, Ctrl+Z / Ctrl+Y passent par le menu Édition
if(desktop)desktop.onMenu(cmd=>{
  if(cmd!=='undo'&&cmd!=='redo')return;
  if(typing())document.execCommand(cmd);else(cmd==='undo'?undo:redo)();
});

/* --- Modes : vue 3D, promenade, plan électrique --- */
const modeOrbit=$('modeOrbit'),walkBtn=$('walkBtn'),elecBtn=$('elecBtn'),elecOv=$('elecOv');
function syncModes(){
  const el=!!(window.elecIsOpen&&window.elecIsOpen()),w=walk.on;
  setP(modeOrbit,!el&&!w);setP(walkBtn,w);setP(elecBtn,el);
  document.body.classList.toggle('walking',w);
  updateHint();
}
modeOrbit.addEventListener('click',()=>{if(window.elecIsOpen&&window.elecIsOpen())window.elecClose();if(walk.on)setWalk(false);syncModes();});
$('walkExit').addEventListener('click',()=>setWalk(false));
new MutationObserver(syncModes).observe(walkBtn,{attributes:true,attributeFilter:['aria-pressed']});
if(elecOv)new MutationObserver(syncModes).observe(elecOv,{attributes:true,attributeFilter:['class']});

/* --- Navigation : cadrage des pièces, vue de dessus, zoom vers le curseur, double-clic pour centrer --- */
const FRAMES={
  all:{c:[(KX1+W)/2,0.5,SBZ1/2],d:9.5,phi:1.0,theta:0.59},
  studio:{c:[W/2,0.8,D/2],d:6.2,phi:0.95},
  // petites pièces : vues plongeantes, avec la même orientation que « Tout »
  kitchen:{c:[(KX0+KX1)/2,0.4,(KZ0+KZ1)/2],d:5.4,phi:0.36,theta:-1.3},   // depuis le jardin : le mur de façade ne masque rien
  bath:{c:[(SBX0+SBX1)/2,0.5,(SBZ0+SBZ1)/2],d:4.6,phi:0.5,theta:0.59},
};
// centre de chaque pièce : la caméra arrive sur un objet depuis l'intérieur de sa pièce
const ROOM_C={main:[W/2,D/2],kitchen:[(KX0+KX1)/2,(KZ0+KZ1)/2],bath:[(SBX0+SBX1)/2,(SBZ0+SBZ1)/2]};
const NAV_BOX={x0:-4.2,x1:W+0.8,y0:0,y1:2.2,z0:-1.0,z1:SBZ1+0.6};   // la vue reste centrée sur l'appartement
const tmpV=new THREE.Vector3(),tmpS=new THREE.Spherical(),floorPl=new THREE.Plane(new THREE.Vector3(0,1,0),0),hitV=new THREE.Vector3();
let fly=null;
const curSph=()=>new THREE.Spherical().setFromVector3(tmpV.copy(camera.position).sub(controls.target));
// position visée : celle de fin du vol en cours (les commandes s'enchaînent depuis la destination), sinon la position actuelle
const endSph=()=>fly?new THREE.Spherical(fly.r1,fly.p1,fly.th0+fly.dth):curSph();
const endTarget=()=>fly?fly.t1.clone():controls.target.clone();
function flyTo(tgt,o={}){
  const s0=curSph(),se=endSph();
  const r1=Math.min(controls.maxDistance,Math.max(controls.minDistance,o.dist!=null?o.dist:se.radius));
  const p1=Math.min(controls.maxPolarAngle,Math.max(0.001,o.phi!=null?o.phi:se.phi));
  const th1=o.theta!=null?o.theta:se.theta,dth=Math.atan2(Math.sin(th1-s0.theta),Math.cos(th1-s0.theta));
  fly={t0:controls.target.clone(),t1:tgt.clone(),r0:s0.radius,r1,p0:s0.phi,p1,th0:s0.theta,dth,start:performance.now(),ms:reduceMotion?0:(o.ms!=null?o.ms:650)};
}
const frameSeg=$('frameSeg'),navTop=$('navTop');
function setFrame(name){frameSeg.querySelectorAll('[data-frame]').forEach(b=>setP(b,b.dataset.frame===name));}
function frameRoom(name){
  const f=FRAMES[name];if(!f)return;
  if(walk.on)setWalk(false);
  flyTo(new THREE.Vector3(...f.c),{dist:f.d,phi:f.phi,theta:f.theta});setFrame(name);
}
function focusItem(it){
  const box=new THREE.Box3().setFromObject(it.obj);if(box.isEmpty())return;
  const c=box.getCenter(new THREE.Vector3()),sz=box.getSize(new THREE.Vector3());
  c.y=Math.min(Math.max(c.y,0.4),1.6);
  const rc=it.gen?null:ROOM_C[roomOf(it)];let theta;
  if(rc){const dx=rc[0]-c.x,dz=rc[1]-c.z;if(Math.hypot(dx,dz)>0.3)theta=Math.atan2(dx,dz);}
  const small=roomOf(it)==='kitchen'||roomOf(it)==='bath';   // petites pièces : plus en plongée, pour passer au-dessus des murs
  flyTo(c,{dist:Math.max(small?3.2:2.0,Math.min(6,Math.max(sz.x,sz.z,sz.y*0.8)*1.8+1.2)),phi:small?0.6:0.85,theta});setFrame(null);
}
const isTop=()=>curSph().phi<0.08;
function toggleTop(){
  const s=endSph();
  if(s.phi<0.08)flyTo(endTarget(),{phi:0.95});
  else flyTo(endTarget(),{phi:0.001,dist:Math.max(s.radius,5.5)});
}
const rotateBy=a=>flyTo(endTarget(),{theta:endSph().theta+a,ms:350});
const zoomBy=f=>flyTo(endTarget(),{dist:endSph().radius*f,ms:250});
frameSeg.addEventListener('click',e=>{const b=e.target.closest('[data-frame]');if(b){frameRoom(b.dataset.frame);if(b.dataset.frame!=='all')setFinishRoom(b.dataset.frame);}});
navTop.addEventListener('click',toggleTop);
$('navRotL').addEventListener('click',()=>rotateBy(-Math.PI/4));
$('navRotR').addEventListener('click',()=>rotateBy(Math.PI/4));
$('navIn').addEventListener('click',()=>zoomBy(0.75));
$('navOut').addEventListener('click',()=>zoomBy(1/0.75));
controls.addEventListener('start',()=>{fly=null;setFrame(null);});   // la main reprend : le vol s'arrête
navStep=function(){
  if(fly){
    const k=fly.ms?Math.min(1,(performance.now()-fly.start)/fly.ms):1,e=ease(k);
    controls.target.lerpVectors(fly.t0,fly.t1,e);
    tmpS.set(fly.r0+(fly.r1-fly.r0)*e,fly.p0+(fly.p1-fly.p0)*e,fly.th0+fly.dth*e);
    camera.position.copy(controls.target).add(tmpV.setFromSpherical(tmpS));
    if(k>=1)fly=null;
  }
  const t=controls.target,B=house.on?houseNav():NAV_BOX;
  const cx=Math.min(B.x1,Math.max(B.x0,t.x)),cy=Math.min(B.y1,Math.max(B.y0,t.y)),cz=Math.min(B.z1,Math.max(B.z0,t.z));
  if(cx!==t.x||cy!==t.y||cz!==t.z){camera.position.x+=cx-t.x;camera.position.y+=cy-t.y;camera.position.z+=cz-t.z;t.set(cx,cy,cz);}
  setP(navTop,isTop());
};
// molette : zoom vers le point du sol sous le curseur
controls.enableZoom=false;
canvas.addEventListener('wheel',e=>{
  if(walk.on)return;
  e.preventDefault();fly=null;setFrame(null);
  const t=controls.target,dist=camera.position.distanceTo(t);
  const f=Math.exp(Math.max(-0.6,Math.min(0.6,e.deltaY*(e.deltaMode===1?0.05:0.0015))));
  const k=Math.min(controls.maxDistance,Math.max(controls.minDistance,dist*f))/dist;
  if(Math.abs(k-1)<1e-4)return;
  setRay(e);
  let p=ray.ray.intersectPlane(floorPl,hitV);
  if(!p||p.distanceTo(t)>12)p=t.clone();
  camera.position.sub(p).multiplyScalar(k).add(p);
  t.sub(p).multiplyScalar(k).add(p);
},{passive:false});
// double-clic : centre la vue sur l'objet ou le point du sol visé
canvas.addEventListener('dblclick',e=>{
  if(walk.on)return;
  setRay(e);
  const it=pickItem();
  if(it){focusItem(it);return;}
  if(ray.ray.intersectPlane(floorPl,hitV)){flyTo(hitV.clone().setY(0.6),{dist:Math.max(2.2,curSph().radius*0.7)});setFrame(null);}
});
// flèches : avec un objet sélectionné, le décaler de 1 cm (Maj : 10 cm) par rapport à la vue ; sinon tourner la vue
function nudge(dx,dz){
  const it=selected,f=new THREE.Vector3();camera.getWorldDirection(f);
  let fx=f.x,fz=f.z;if(Math.abs(fx)>Math.abs(fz)){fx=Math.sign(fx);fz=0;}else{fz=Math.sign(fz);fx=0;}
  it.obj.position.x+=-fz*dx+fx*dz;it.obj.position.z+=fx*dx+fz*dz;
  clampItem(it);save();
}

/* --- Liste des objets, par pièce : sélection, masquage et verrouillage un par un --- */
const ROOM_UI=[['main','Salle'],['kitchen','Cuisine'],['bath','Salle de bain'],['ext','Extérieur']];
const ROOM_LABEL=Object.assign(Object.fromEntries(ROOM_UI),{furn:'Mobilier'});
const KITCHEN=new Set(['kfurn','combi','washer','shelf','cshelf','ac','kwin2']),BATH=new Set(['bathdoor','shower','showercol','wc','basin','mirror']);
const roomOf=it=>it.gen?'furn':it.deco?'ext':KITCHEN.has(it.id)?'kitchen':BATH.has(it.id)?'bath':'main';
const SHOWABLE=new Set(['bed','sofa','table','wardrobe','fan','plant','fire','coffee','shelf','art1','art2','art3']);
const showKey=it=>it.id.startsWith('chair')?'chairs':SHOWABLE.has(it.id)?it.id:null;
function allItems(){if(house.on)return furnItems.filter(i=>i.lv===house.cur);return[...items,armItem,bathDoorItem,showerItem,kWin2Item,...decor].filter(Boolean);}
const norm=s=>String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
const EYE='<svg class="i" viewBox="0 0 24 24"><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/></svg>';
const EYE_OFF='<svg class="i" viewBox="0 0 24 24"><path d="M3 3l18 18M10.6 5.6c.5-.1.9-.1 1.4-.1 6 0 9.5 6.5 9.5 6.5a16 16 0 0 1-2.9 3.7M6.6 6.6C4 8.3 2.5 12 2.5 12S6 18.5 12 18.5c1.8 0 3.3-.5 4.6-1.2M9.9 9.9a2.8 2.8 0 0 0 4.2 4.2"/></svg>';
const LOCK='<svg class="i" viewBox="0 0 24 24"><rect x="5" y="10.5" width="14" height="10" rx="1.5"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/></svg>';
const UNLOCK='<svg class="i" viewBox="0 0 24 24"><rect x="5" y="10.5" width="14" height="10" rx="1.5"/><path d="M8 10.5V7.5a4 4 0 0 1 7.6-1.7"/></svg>';
// l'objet lui-même est-il affiché (sans tenir compte de sa pièce) ?
function itemOn(it){const k=showKey(it);return!hiddenIds.has(it.id)&&!(k&&!showState[k]);}
function eyeHtml(attr,on,what){
  const t=(on?'Masquer ':'Afficher ')+what;
  return'<button class="eye'+(on?'':' off')+'" '+attr+' title="'+esc(t)+'" aria-label="'+esc(t)+'" aria-pressed="'+(!on)+'">'+(on?EYE:EYE_OFF)+'</button>';
}
const ROOM_KEY={kitchen:'kitchen',bath:'bath',ext:'garden'};
const ROOM_WHAT={kitchen:'la cuisine',bath:'la salle de bain',ext:'le jardin'};
const list=$('objList'),search=$('objSearch');
function renderObjList(){
  const q=norm(search.value.trim());
  if(house.on){list.innerHTML=window.furnList(q);return;}
  let html='';
  ROOM_UI.forEach(([r,label])=>{
    const its=allItems().filter(it=>roomOf(it)===r&&(!q||norm(it.name).includes(q)));
    const extra=r==='ext'&&(!q||norm('montagnes toile de fond').includes(q));
    if(!its.length&&!extra)return;
    const hk=ROOM_KEY[r];
    html+='<div class="oroom"><span>'+label+'</span>'+(hk?eyeHtml('data-key="'+hk+'"',!!showState[hk],ROOM_WHAT[r]):'')+'</div>';
    its.forEach(it=>{
      const gone=removed.has(it.id),vis=!gone&&shown(it.obj),lk=isLocked(it);
      html+='<div class="orow'+(selected===it?' sel':'')+(vis?'':' off')+(gone?' gone':'')+'" data-id="'+esc(it.id)+'">'+
        '<button class="oname" data-id="'+esc(it.id)+'"'+(vis?'':' aria-disabled="true"')+' title="'+(vis?'Sélectionner et centrer la vue':gone?'Élément supprimé':'Élément masqué')+'"><span>'+esc(it.name)+'</span></button>'+
        (it.fixed||gone?'':'<button class="lock'+(lk?' on':'')+'" data-lock="'+esc(it.id)+'" title="'+(lk?'Déverrouiller':'Verrouiller la position')+'" aria-label="'+(lk?'Déverrouiller ':'Verrouiller ')+esc(it.name)+'" aria-pressed="'+lk+'">'+(lk?LOCK:UNLOCK)+'</button>')+
        (gone?'<button class="back" data-back="'+esc(it.id)+'">Remettre</button>':eyeHtml('data-item="'+esc(it.id)+'"',itemOn(it),it.name.toLowerCase()))+'</div>';
    });
    if(extra)html+='<div class="orow'+(showState.mountains?'':' off')+'"><button class="oname" aria-disabled="true"><span>Montagnes (toile de fond)</span></button>'+eyeHtml('data-key="mountains"',!!showState.mountains,'les montagnes')+'</div>';
  });
  list.innerHTML=html||'<p class="oempty">Aucun objet ne correspond à « '+esc(search.value.trim())+' ».</p>';
}
function toggleItem(it){
  const k=showKey(it);
  if(itemOn(it)){if(k&&k!=='chairs')showState[k]=false;else hiddenIds.add(it.id);}
  else{
    hiddenIds.delete(it.id);
    if(k==='chairs'&&!showState.chairs){   // les chaises étaient masquées ensemble : on n'affiche que celle-ci
      showState.chairs=true;items.forEach(c=>{if(c.id.startsWith('chair')&&c!==it)hiddenIds.add(c.id);});
    }else if(k)showState[k]=true;
  }
  applyShow();save();
}
function toggleLock(it){
  if(!it||it.fixed)return;
  if(lockedIds.has(it.id))lockedIds.delete(it.id);else lockedIds.add(it.id);
  if(drag&&drag.it===it){drag=null;controls.enabled=true;}
  if(selected===it)select(it);
  renderObjList();save();
}
search.addEventListener('input',renderObjList);
search.addEventListener('keydown',e=>{if(e.key==='Escape'){search.value='';renderObjList();search.blur();}});
list.addEventListener('click',e=>{
  const eye=e.target.closest('.eye');
  if(eye){
    if(eye.dataset.key){const k=eye.dataset.key;showState[k]=!showState[k];applyShow();save();}
    else{const it=allItems().find(i=>i.id===eye.dataset.item);if(it)toggleItem(it);}
    return;
  }
  const lk=e.target.closest('[data-lock]');
  if(lk){toggleLock(allItems().find(i=>i.id===lk.dataset.lock));return;}
  const back=e.target.closest('[data-back]');
  if(back){removed.delete(back.dataset.back);applyShow();save();return;}
  const b=e.target.closest('.oname');
  if(!b||b.getAttribute('aria-disabled')==='true')return;
  const it=allItems().find(i=>i.id===b.dataset.id);if(!it)return;
  if(frozen){frozen=false;syncFreeze();save();}   // choisir un élément dans la liste le rend modifiable
  if(walk.on)setWalk(false);
  select(it);focusItem(it);
  if(window.innerWidth<=960)setTab('');
});
// la liste suit l'affichage et les suppressions
const _applyShow=applyShow;
applyShow=function(){_applyShow.apply(this,arguments);renderObjList();};

/* --- Inspecteur et barre d'état suivent la sélection --- */
const selCardEl=$('selCard'),lockBtn=$('lockBtn');
lockBtn.addEventListener('click',()=>toggleLock(selected));
function onSel(){
  const has=!!selected&&selCardEl.classList.contains('active');
  document.body.classList.toggle('has-sel',has);
  $('inspKicker').textContent=has?ROOM_LABEL[roomOf(selected)]:'Propriétés';
  $('inspEmpty').hidden=has;
  $('secDims').hidden=!selCardEl.querySelector('.sizes.on');
  $('secFin').hidden=!selCardEl.querySelector('.colorset.on');
  const lk=isLocked(selected);
  lockBtn.disabled=!selected||!!selected.fixed;setP(lockBtn,lk);
  lockBtn.title=lk?'Déverrouiller (L)':'Verrouiller la position (L)';lockBtn.querySelector('span').textContent=lk?'Verrouillé':'Verrouiller';
  list.querySelectorAll('.orow[data-id]').forEach(r=>r.classList.toggle('sel',!!selected&&r.dataset.id===selected.id));
  updateHint();
  renderActs();
}
// (les rappels de l'observateur arrivent une fois la sélection terminée : un seul appel pour toutes les classes changées)
new MutationObserver(onSel).observe(selCardEl,{attributes:true,subtree:true,attributeFilter:['class']});
const _select=select;
select=function(){const r=_select.apply(this,arguments);onSel();return r;};
new MutationObserver(updateHint).observe(freezeBtn,{attributes:true,attributeFilter:['aria-pressed']});
function updateHint(){
  let h;
  if(house.on&&!walk.on&&!selected)h='<b>Plan personnalisé</b> · bouton « Plan 2D » pour dessiner murs, portes, fenêtres et meubles · onglet Objets : ajouter des meubles · clic : sélectionner · glisser : tourner la vue · molette : zoomer';
  else if(walk.on)h='<b>Promenade</b> · ↑ ↓ avancer / reculer · ← → tourner · Maj + flèches : pas de côté · glisser : regarder · Échap : quitter';
  else if(selected&&isLocked(selected))h='<b>'+esc(selected.name)+'</b> · verrouillé · L : déverrouiller · Échap : terminer';
  else if(selected)h='<b>'+esc(selected.name)+'</b> · '+(selected.fixed?'élément fixe':'glisser l’objet pour le déplacer · flèches : 1 cm (Maj : 10 cm)')+
    (rotBtn.disabled?'':' · R : pivoter')+(selected.fixed?'':' · L : verrouiller')+(delBtn.disabled?'':' · Suppr : supprimer')+' · Échap : terminer';
  else if(frozen)h='<b>Éléments figés</b> : la vue tourne librement. Onglet Objets › « Figer les éléments » pour les modifier.';
  else h='Clic : sélectionner · glisser : tourner · clic droit : menu de l’objet · Maj + glisser : déplacer la vue · molette : zoomer vers le curseur · double-clic : centrer · F1 : aide';
  $('hint').innerHTML=h;
}

/* --- Actions propres à chaque élément : section « Actions » de l'inspecteur et menu du clic droit --- */
const openableById=id=>openables.find(o=>o.id===id);
function actionsOf(it){
  const A=[],id=it.id;
  const add=(label,run,o)=>A.push(Object.assign({label,run},o));
  const door=(oid,what,o)=>{const d=openableById(oid);if(d)add((d.target>0.5?'Fermer ':'Ouvrir ')+what,()=>toggleOpenable(d),o);};
  const btn=bid=>()=>$(bid).click();
  const bathLight=()=>add(bathOn?'Éteindre les spots de la salle de bain':'Allumer les spots de la salle de bain',btn('bathBtn'));
  if(id==='bed'){
    add(bedTarget>0.5?'Descendre le lit':'Monter le lit',toggleBed);
    add(bedSpotsOn?'Éteindre les spots sous le lit':'Allumer les spots sous le lit',btn('bedSpotBtn'));
  }
  else if(id==='sofa')add(sofaBackTarget>0.5?'Relever le dossier':'Baisser le dossier',toggleSofaBack);
  else if(id==='table')add(tableTarget>0.5?'Replier la table':'Déplier la table',()=>{tableTarget=tableTarget>0.5?0:1;syncTableBtn();save();});
  else if(id==='fan'){
    add(fanOn?'Arrêter le ventilateur':'Mettre en marche le ventilateur',btn('fanBtn'));
    add(fanLampOn?'Éteindre la lampe du ventilateur':'Allumer la lampe du ventilateur',btn('fanLampBtn'));
    add(spotsOn?'Éteindre les spots du plafond':'Allumer les spots du plafond',btn('spotBtn'));
  }
  else if(id==='fire')add(fireOn?'Éteindre le feu':'Allumer le feu',btn('fireBtn'),{inPanel:true});
  else if(id==='coffee')add(openableById('coffeeLift')&&openableById('coffeeLift').target>0.5?'Abaisser le plateau':'Relever le plateau',btn('ctLiftBtn'),{inPanel:true});
  else if(id==='shelf')add('Rabattre / relever le rabat',btn('shelfFoldBtn'),{inPanel:true});
  else if(id==='wardrobe')door('ward','les portes de l\u2019armoire');
  else if(id==='arm')door('arm','les portes de la petite armoire');
  else if(id==='kwin2')door('kwin','la petite fenêtre');
  else if(id==='bathdoor'){door('bath','la porte coulissante');bathLight();}
  else if(id==='shower'){door('shower','la porte de douche');bathLight();}
  else if(id==='basin'){door('basinDoor','la porte du lave-main');bathLight();}
  else if(id==='wc'||id==='mirror'||id==='showercol')bathLight();
  else if(id==='kfurn'){
    add(kCeilOn?'Éteindre le plafonnier de la cuisine':'Allumer le plafonnier de la cuisine',btn('kCeilBtn'));
    add(kUnderOn?'Éteindre les lumières sous les meubles hauts':'Allumer les lumières sous les meubles hauts',btn('kUnderBtn'));
  }
  else if(id==='combi')door('combiDoor','la porte du multicuiseur');
  else if(it.gen){
    if(FURN_KINDS[it.f.k].li)add(it.f.on!==false?'Éteindre':'Allumer',()=>furnToggle(it));
    add('Dupliquer',()=>furnDup(it));
  }
  return A;
}
let actSig='';
function renderActs(force){
  const sec=$('secAct'),box=$('actList');
  const acts=selected&&selCardEl.classList.contains('active')?actionsOf(selected).filter(a=>!a.inPanel):[];
  sec.hidden=!acts.length;
  const sig=(selected?selected.id:'')+'|'+acts.map(a=>a.label).join('|');
  if(sig===actSig&&!force)return;
  actSig=sig;box.textContent='';
  acts.forEach(a=>{const b=document.createElement('button');b.textContent=a.label;b.addEventListener('click',()=>{a.run();renderActs(true);});box.appendChild(b);});
}
// les états changent aussi depuis ailleurs (panneau des lumières, barre du haut) : l'étiquette suit
setInterval(()=>{if(selected)renderActs();},400);
window.actsReady=true;

/* Menu du clic droit : s'ouvre sur n'importe quel objet (clic droit + glisser reste le déplacement de la vue) */
const ctxMenu=document.createElement('div');
ctxMenu.className='menu';ctxMenu.id='ctxMenu';ctxMenu.hidden=true;ctxMenu.setAttribute('role','menu');
document.body.appendChild(ctxMenu);
function closeCtx(){ctxMenu.hidden=true;}
function openCtx(x,y,entries){
  ctxMenu.textContent='';
  entries.forEach(e=>{
    if(e==='-'){ctxMenu.appendChild(document.createElement('hr'));return;}
    if(e.head){const p=document.createElement('p');p.className='mhead';p.textContent=e.head;ctxMenu.appendChild(p);return;}
    const b=document.createElement('button');b.setAttribute('role','menuitem');b.textContent=e.label;
    if(e.danger)b.className='danger';
    if(e.off)b.disabled=true;
    if(e.key){const k=document.createElement('span');k.className='mk';k.textContent=e.key;b.appendChild(k);}
    b.addEventListener('click',()=>{closeCtx();e.run();renderActs(true);});
    ctxMenu.appendChild(b);
  });
  ctxMenu.hidden=false;
  const r=ctxMenu.getBoundingClientRect();
  ctxMenu.style.left=Math.max(4,Math.min(x,innerWidth-r.width-4))+'px';
  ctxMenu.style.top=Math.max(4,Math.min(y,innerHeight-r.height-4))+'px';
  const first=ctxMenu.querySelector('button:not(:disabled)');if(first)first.focus({preventScroll:true});
}
function ctxEntriesFor(it){
  const E=[{head:it.name}],acts=actionsOf(it);
  acts.forEach(a=>E.push({label:a.label,run:a.run}));
  if(!frozen){
    if(acts.length)E.push('-');
    E.push({label:'Modifier les réglages',run:()=>{select(it);panelEl.scrollTo({top:0,behavior:reduceMotion?'auto':'smooth'});}});
    if(!it.fixed&&!it.noRotate&&!it.wallSnap&&!isLocked(it))E.push({label:'Pivoter de 90°',key:'R',run:()=>{select(it);rotate(90);}});
    E.push({label:'Centrer la vue',run:()=>focusItem(it)});
    E.push('-');
    if(!it.fixed)E.push({label:isLocked(it)?'Déverrouiller la position':'Verrouiller la position',key:'L',run:()=>toggleLock(it)});
    E.push({label:'Masquer',run:()=>toggleItem(it)});
    if(isRemovable(it))E.push({label:'Supprimer',key:'Suppr',danger:true,off:isLocked(it),run:()=>{select(it);removeSelected();}});
  }
  return E;
}
function ctxEntriesRoom(){
  const allOpen=allDoors().every(o=>o.target>0.5);
  return[
    {head:'Studio'},
    {label:spotsOn?'Éteindre les spots du plafond':'Allumer les spots du plafond',run:()=>$('spotBtn').click()},
    {label:allOpen?'Fermer toutes les portes':'Ouvrir toutes les portes',run:toggleAllDoors},
    '-',
    {label:'Vue d\u2019ensemble',run:()=>$('viewBtn').click()},
  ];
}
let rDown=null;
canvas.addEventListener('pointerdown',e=>{if(e.button===2)rDown={x:e.clientX,y:e.clientY};},true);
canvas.addEventListener('contextmenu',e=>{
  e.preventDefault();
  const moved=!rDown||Math.hypot(e.clientX-rDown.x,e.clientY-rDown.y)>4;rDown=null;
  if(moved||walk.on||drag)return;   // clic droit + glisser : on vient de déplacer la vue
  setRay(e);
  const it=pickItem(true);
  if(it&&!frozen&&it!==selected)select(it);
  const sp=!it&&window.surfPick?surfPick(e):null,ev={clientX:e.clientX,clientY:e.clientY};
  openCtx(e.clientX,e.clientY,sp?[{head:sp.title},{label:sp.kind==='floor'?'Modifier ce sol (couleur, revêtement)…':'Modifier ce mur (couleur, matière, plinthe)…',run:()=>surfOpen(sp.kind,sp.lv,sp.room,sp.wall,ev)},'-'].concat(ctxEntriesRoom()):it?ctxEntriesFor(it):ctxEntriesRoom());
});
document.addEventListener('pointerdown',e=>{if(!ctxMenu.hidden&&!ctxMenu.contains(e.target))closeCtx();},true);
window.addEventListener('keydown',e=>{if(e.key==='Escape'&&!ctxMenu.hidden){closeCtx();e.stopImmediatePropagation();}},true);
window.addEventListener('blur',closeCtx);window.addEventListener('resize',closeCtx);
canvas.addEventListener('wheel',closeCtx,{passive:true});

/* --- Aide --- */
const helpDlg=$('helpDlg');
function openHelp(){if(!helpDlg.open)helpDlg.showModal();}
$('helpBtn').addEventListener('click',openHelp);
$('helpClose').addEventListener('click',()=>helpDlg.close());

/* --- Raccourcis clavier --- */
const TABS=['objects','lights','finish','build'];
window.addEventListener('keydown',e=>{
  if(document.querySelector('dialog[open]'))return;
  const mod=e.ctrlKey||e.metaKey,k=e.key.toLowerCase();
  if(mod&&!desktop&&!e.altKey){   // navigateur (dans l'application, les menus s'en chargent)
    if(k==='z'&&!typing()){e.preventDefault();(e.shiftKey?redo:undo)();return;}
    if(k==='y'&&!typing()){e.preventDefault();redo();return;}
    if(k==='s'&&e.shiftKey){e.preventDefault();planSaveAsDlg();return;}
  }
  if(mod||e.altKey||typing())return;
  if(window.elecIsOpen&&window.elecIsOpen())return;
  if(e.key==='F1'){e.preventDefault();openHelp();return;}
  if(walk.on)return;
  if(e.key==='Escape'&&selected){select(null);return;}
  if(e.key==='Home'){e.preventDefault();frameRoom('all');return;}
  if(k==='t'){toggleTop();return;}
  if(k==='x'){toggleXray();return;}
  if(k==='l'&&selected&&!selected.fixed){toggleLock(selected);return;}
  if(e.key==='+'||e.key==='='){zoomBy(0.75);return;}
  if(e.key==='-'||e.key==='_'){zoomBy(1/0.75);return;}
  if(/^Arrow/.test(e.key)){
    e.preventDefault();
    const dx=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0,dz=e.key==='ArrowUp'?1:e.key==='ArrowDown'?-1:0;
    if(selected&&!selected.fixed&&!isLocked(selected)){const st=e.shiftKey?0.10:0.01;nudge(dx*st,dz*st);return;}
    if(dx)rotateBy(dx*Math.PI/12);
    else flyTo(endTarget(),{phi:endSph().phi-dz*0.15,ms:200});
    return;
  }
  if(/^[1-4]$/.test(e.key)){const t=TABS[+e.key-1],cur=document.querySelector('#rail [data-tab="'+t+'"]');setTab(cur&&cur.getAttribute('aria-selected')==='true'?'':t);}
});

/* --- Catalogue de meubles des plans personnalisés : modèles à ajouter, réglages de la sélection, liste --- */
{
  const pb=document.querySelector('[data-pane="objects"] .pbody');
  const cat=document.createElement('details');cat.id='furnCat';cat.open=false;
  let h='<summary>Ajouter un meuble</summary><p class="fchint">Choisis un modèle : il apparaît au centre de la vue. Glisse-le ensuite, pivote-le (R) et règle ses dimensions à droite.</p>';
  // groupes repliables, comme dans l'éditeur 2D ; ceux qu'on a ouverts le restent d'une séance à l'autre
  const FCAT_KEY='studio3d-fcat-open';let fopen=new Set();
  try{fopen=new Set(JSON.parse(localStorage.getItem(FCAT_KEY)||'[]'));}catch(e){}
  FURN_GROUPS.forEach(g=>{
    const ks=Object.keys(FURN_KINDS).filter(k=>FURN_KINDS[k].g===g);
    h+='<details class="fcgrp" data-g="'+esc(g)+'"'+(fopen.has(g)?' open':'')+'><summary>'+esc(g)+' <small>'+ks.length+'</small></summary><div class="fcgrid">'+ks.map(k=>'<button type="button" data-fk="'+k+'" title="Ajouter : '+esc(FURN_KINDS[k].n)+' ('+cmv(FURN_KINDS[k].w)+' × '+cmv(FURN_KINDS[k].d)+' cm)">'+esc(FURN_KINDS[k].n)+'</button>').join('')+'</div></details>';
  });
  cat.innerHTML=h;pb.prepend(cat);
  cat.addEventListener('toggle',e=>{
    const d=e.target.closest&&e.target.closest('.fcgrp');if(!d)return;
    if(d.open){fopen=new Set([d.dataset.g]);cat.querySelectorAll('.fcgrp').forEach(o=>{if(o!==d&&o.open)o.open=false;});}   // une seule section ouverte à la fois
    else fopen.delete(d.dataset.g);
    try{localStorage.setItem(FCAT_KEY,JSON.stringify([...fopen]));}catch(x){}
  },true);
  cat.addEventListener('click',e=>{
    const b=e.target.closest('[data-fk]');if(!b)return;
    if(!house.on)return;
    if(frozen){frozen=false;syncFreeze();}
    if(walk.on)setWalk(false);
    const it=furnAdd(b.dataset.fk);
    if(it&&window.innerWidth<=960)setTab('');
  });

  // réglages du meuble sélectionné
  const fi={w:$('furnW'),d:$('furnD'),h:$('furnH')},fn=$('furnN'),fc1=$('furnC1'),fc2=$('furnC2');
  window.furnUI=function(it){
    const f=it.f,K=FURN_KINDS[f.k],L=K.lim,step=K.h<0.1?1:5;
    [['w',0],['d',2],['h',4]].forEach(([k,i])=>{fi[k].min=Math.round(L[i]*100);fi[k].max=Math.round(L[i+1]*100);fi[k].step=k==='h'?step:5;fi[k].value=cmv(f[k]);});
    fn.value=f.n;fn.placeholder=K.n;fc1.value=f.c;fc2.value=f.c2;
    $('furnL1').textContent=K.l1;$('furnL2').textContent=K.l2;
  };
  const after=it=>{furnClamp(it);selBox.setFromObject(it.obj);showSel(it);};
  ['w','d','h'].forEach(k=>fi[k].addEventListener('change',()=>{
    const it=selected;if(!it||!it.gen)return;
    const f=it.f,L=FURN_KINDS[f.k].lim,i=k==='w'?0:k==='d'?2:4;
    let v=parseFloat(fi[k].value);if(isNaN(v))v=f[k]*100;
    f[k]=Math.min(L[i+1],Math.max(L[i],v/100));
    furnBuild(it);after(it);save();renderObjList();
  }));
  fn.addEventListener('change',()=>{
    const it=selected;if(!it||!it.gen)return;
    it.f.n=fn.value.trim().slice(0,40);furnBuild(it);showSel(it);save();renderObjList();
  });
  [[fc1,'c'],[fc2,'c2']].forEach(([el,k])=>{
    el.addEventListener('input',()=>{const it=selected;if(!it||!it.gen)return;it.f[k]=el.value;furnBuild(it);});
    el.addEventListener('change',()=>{const it=selected;if(!it||!it.gen)return;it.f[k]=el.value;furnBuild(it);save();});
  });

  // hauteur de pose et éclairage du meuble sélectionné
  const fy=$('furnY'),fon=$('furnOn'),fI=$('furnI'),fIp=$('furnIp'),fLT=$('furnLT'),fLight=$('furnLight');
  const _ui=window.furnUI;
  window.furnUI=function(it){
    _ui(it);
    const f=it.f,K=FURN_KINDS[f.k];
    $('furnYL').hidden=!!K.ceil;fy.value=cmv(f.y||0);
    fLight.hidden=!K.li;
    if(K.li){setP(fon,f.on!==false);fon.textContent=f.on!==false?'Allumé':'Éteint';fI.value=f.i||100;fIp.textContent=(f.i||100)+' %';fLT.querySelectorAll('[data-lt]').forEach(b=>setP(b,+b.dataset.lt===(f.lt||0)));}
  };
  fy.addEventListener('change',()=>{const it=selected;if(!it||!it.gen)return;let v=parseFloat(fy.value);if(isNaN(v))v=(it.f.y||0)*100;it.f.y=Math.min(2.8,Math.max(0,v/100));furnLift(it);selBox.setFromObject(it.obj);showSel(it);save();});
  fon.addEventListener('click',()=>{const it=selected;if(!it||!it.gen)return;it.f.on=it.f.on===false;furnLightApply(it);showSel(it);save();});
  fI.addEventListener('input',()=>{const it=selected;if(!it||!it.gen)return;it.f.i=+fI.value;fIp.textContent=fI.value+' %';furnLightApply(it);});
  fI.addEventListener('change',()=>save());
  fLT.addEventListener('click',e=>{const b=e.target.closest('[data-lt]'),it=selected;if(!b||!it||!it.gen)return;it.f.lt=+b.dataset.lt;showSel(it);save();});
  // niveaux : barre dans la vue 3D et gestion dans l'onglet Structure
  const lvBar=document.createElement('div');lvBar.className='lvbar';lvBar.setAttribute('role','group');lvBar.setAttribute('aria-label','Niveaux');
  document.getElementById('viewport').appendChild(lvBar);lvRegister(lvBar);
  const cStruct=document.createElement('div');cStruct.id='cStruct';
  document.querySelector('.pane[data-pane=build] .pbody').prepend(cStruct);
  function renderCStruct(){
    if(!house.on)return;
    let h='<h3>Niveaux</h3><p class="note">Chaque niveau a ses murs, ses pièces, ses portes et ses meubles. Les escaliers posés au niveau du dessous ouvrent le plancher du niveau suivant.</p>';
    h+=house.levels.map((L,i)=>'<div class="cfroom"><h4><input type="text" class="lvname" data-i="'+i+'" value="'+esc(L.n)+'" maxlength="40" aria-label="Nom du niveau"> <small>altitude '+Math.round(elevOf(i)*100)+' cm</small></h4>'+
      '<label class="lvh">Hauteur sous plafond (cm)<input type="number" data-lc="'+i+'" min="200" max="500" step="5" value="'+Math.round(L.ceil*100)+'" inputmode="numeric"></label>'+
      '<div class="lact"><button type="button" data-lg="'+i+'"'+(i===house.cur?' disabled':'')+'>'+(i===house.cur?'Niveau affiché':'Afficher ce niveau')+'</button>'+(house.levels.length>1?'<button type="button" data-ld="'+i+'">Supprimer</button>':'')+'</div></div>').join('');
    h+='<div class="lact"><button type="button" data-la="new"'+(house.levels.length>=6?' disabled':'')+'>Ajouter un étage vide</button><button type="button" data-la="copy"'+(house.levels.length>=6?' disabled':'')+'>Ajouter un étage (copie des murs du niveau affiché)</button></div>';
    h+='<p class="note">Épaisseur du plancher entre deux niveaux : '+Math.round(SLAB*100)+' cm. Les hauteurs des murs se règlent dans le Plan 2D.</p>';
    cStruct.innerHTML=h;
  }
  cStruct.addEventListener('click',e=>{
    const g=e.target.closest('[data-lg]'),d=e.target.closest('[data-ld]'),a=e.target.closest('[data-la]');
    if(g)lvGo(+g.dataset.lg);else if(d)lvDel(+d.dataset.ld);else if(a)lvAdd(a.dataset.la==='copy');
  });
  cStruct.addEventListener('change',e=>{
    const n=e.target.closest('.lvname'),c=e.target.closest('[data-lc]');
    if(n){const i=+n.dataset.i;house.levels[i].n=n.value.trim().slice(0,40)||('Étage '+i);save();window.lvRefresh();renderCStruct();}
    else if(c){const i=+c.dataset.lc;let v=parseFloat(c.value);if(isNaN(v))v=house.levels[i].ceil*100;lvSetCeil(i,Math.min(5,Math.max(2,v/100)));houseApply(false);furnSync();if(window.heRender)window.heRender();save();renderCStruct();}
  });
  const _lvr=window.lvRefresh;window.lvRefresh=function(){_lvr();renderCStruct();};
  renderCStruct();
  // options propres au modèle (ex. cuisine modulaire) : champs construits à la sélection
  const fOpts=document.createElement('div');fOpts.id='furnOpts';fOpts.className='sizes on';fOpts.style.marginTop='12px';fLight.before(fOpts);
  function renderFurnOpts(it){
    const K=FURN_KINDS[it.f.k];fOpts.hidden=!K.opts;fOpts.innerHTML='';if(!K.opts)return;
    const O=furnOpts(it.f);
    const set=(k,v)=>{const x=it.f.o||(it.f.o={});x[k]=v;it.f.o=cleanOpts(K,x);furnBuild(it);after(it);save();};
    K.opts.forEach(d=>{
      if(!optShow(d,O))return;
      const lb=document.createElement('label');
      if(d.t==='sel'){
        lb.style.gridColumn='1/-1';
        lb.innerHTML=esc(d.label)+'<select>'+d.ch.map((c,i)=>'<option value="'+i+'"'+(O[d.k]===i?' selected':'')+'>'+esc(c)+'</option>').join('')+'</select>';
        lb.querySelector('select').addEventListener('change',e=>{set(d.k,+e.target.value);renderFurnOpts(it);});
      }else if(d.t==='bool'){
        lb.style.cssText='display:flex;flex-direction:row;gap:8px;align-items:center';
        lb.innerHTML='<input type="checkbox"'+(O[d.k]?' checked':'')+'> <span>'+esc(d.label)+'</span>';
        lb.querySelector('input').addEventListener('change',e=>{set(d.k,e.target.checked);renderFurnOpts(it);});
      }else{
        lb.style.gridColumn='1/-1';
        lb.innerHTML=esc(d.label)+(d.u?' ('+d.u+')':'')+'<input type="number" min="'+d.min+'" max="'+d.max+'" step="'+d.step+'" value="'+O[d.k]+'" inputmode="numeric">';
        lb.querySelector('input').addEventListener('change',e=>{let v=parseFloat(e.target.value);if(isNaN(v))v=O[d.k];set(d.k,v);renderFurnOpts(it);});
      }
      fOpts.appendChild(lb);
    });
  }
  const _ui2=window.furnUI;
  window.furnUI=function(it){_ui2(it);renderFurnOpts(it);};
  window.furnToggle=it=>{it.f.on=it.f.on===false;furnLightApply(it);if(selected===it)showSel(it);save();};

  // liste des meubles, par pièce
  const objRow=it=>{
    const vis=shown(it.obj),lk=isLocked(it);
    return'<div class="orow'+(selected===it?' sel':'')+(vis?'':' off')+'" data-id="'+esc(it.id)+'">'+
      '<button class="oname" data-id="'+esc(it.id)+'" title="Sélectionner et centrer la vue"><span>'+esc(it.name)+'</span></button>'+
      '<button class="lock'+(lk?' on':'')+'" data-lock="'+esc(it.id)+'" title="'+(lk?'Déverrouiller':'Verrouiller la position')+'" aria-label="'+(lk?'Déverrouiller ':'Verrouiller ')+esc(it.name)+'" aria-pressed="'+lk+'">'+(lk?LOCK:UNLOCK)+'</button>'+
      eyeHtml('data-item="'+esc(it.id)+'"',itemOn(it),it.name.toLowerCase())+'</div>';
  };
  window.furnList=function(q){
    const by=new Map();
    furnItems.filter(it=>it.lv===house.cur&&(!q||norm(it.name).includes(q))).forEach(it=>{const r=furnRoomOf(it),k=r?r.n:'Hors des pièces';if(!by.has(k))by.set(k,[]);by.get(k).push(it);});
    let html='';
    by.forEach((its,label)=>{html+='<div class="oroom"><span>'+esc(label)+'</span></div>'+its.map(objRow).join('');});
    return html||'<p class="oempty">'+(q?'Aucun objet ne correspond à « '+esc(search.value.trim())+' ».':'Aucun meuble pour l’instant : choisis un modèle ci-dessus.')+'</p>';
  };
  // onglet Éclairage : tous les luminaires du plan, par pièce
  const pbL=document.querySelector('[data-pane="lights"] .pbody'),pbF=document.querySelector('[data-pane="finish"] .pbody');
  const cLights=document.createElement('div');cLights.id='cLights';pbL.prepend(cLights);
  const cFinish=document.createElement('div');cFinish.id='cFinish';pbF.prepend(cFinish);
  const roomName=it=>{const r=furnRoomOf(it);return r?r.n:'Hors des pièces';};
  // Finitions et Éclairage : une seule pièce à la fois, choisie avec les boutons du haut du panneau
  let curRoom=null;
  const chips=(sel,out)=>house.rooms.length?'<div class="rchips" role="group" aria-label="Pièce">'+house.rooms.map(r=>'<button type="button" data-rsel="'+esc(r.id)+'" aria-pressed="'+(r.id===sel)+'">'+esc(r.n)+'</button>').join('')+(out?'<button type="button" data-rsel="" aria-pressed="'+(sel==='')+'">Hors des pièces</button>':'')+'</div>':'';
  const finRoom=()=>house.rooms.find(r=>r.id===curRoom)||house.rooms[0];
  let lightSel='';
  // clic gauche (sans glisser) sur un sol ou un mur en 3D, panneau Finitions ou Éclairage ouvert : la pièce visée est choisie
  let lDown=null;
  canvas.addEventListener('pointerdown',e=>{lDown=e.button===0?{x:e.clientX,y:e.clientY}:null;},true);
  canvas.addEventListener('pointerup',e=>{
    const d=lDown;lDown=null;
    if(!d||e.button!==0||Math.hypot(e.clientX-d.x,e.clientY-d.y)>4||walk.on||drag||!house.on||!window.surfPick)return;
    const tab=document.querySelector('#rail [data-tab][aria-selected="true"]'),t=tab&&tab.dataset.tab;
    if(t!=='finish'&&t!=='lights')return;
    setRay(e);if(pickItem(true))return;   // un meuble sous le curseur garde son rôle habituel
    const sp=surfPick(e);if(!sp||!house.rooms.some(r=>r.id===sp.room))return;
    curRoom=sp.room;renderCLights();renderCFinish();
  });
  const pickRoomChip=e=>{const b=e.target.closest('[data-rsel]');if(!b)return false;curRoom=b.dataset.rsel;renderCLights();renderCFinish();return true;};
  function renderCLights(){
    const all=furnItems.filter(it=>it.lv===house.cur&&FURN_KINDS[it.f.k].li),out=all.some(it=>!furnRoomOf(it));
    lightSel=house.rooms.some(r=>r.id===curRoom)||(curRoom===''&&out)?curRoom:(house.rooms[0]?house.rooms[0].id:'');
    const fx=all.filter(it=>{const r=furnRoomOf(it);return(r?r.id:'')===lightSel;});
    let h='<h3>Luminaires du plan</h3>'+chips(lightSel,out);
    if(!fx.length)h+='<p class="note">Aucun luminaire pour l’instant. Ajoute-en depuis l’onglet Objets (catégorie Luminaires), ou place un plafonnier dans chaque pièce.</p>';
    else h+='<p class="note">Clique sur un luminaire pour l’allumer ou l’éteindre ; le curseur règle son intensité. Pour le jour et la nuit, utilise « Lumière du jour » plus bas.</p>';
    h+='<div class="lact"><button type="button" data-la="plaf">Un plafonnier dans cette pièce</button><button type="button" data-la="spots">Des spots dans cette pièce</button>'+(fx.length?'<button type="button" data-la="on">Tout allumer</button><button type="button" data-la="off">Tout éteindre</button>':'')+'</div>';
    const by=new Map();fx.forEach(it=>{const k=roomName(it);if(!by.has(k))by.set(k,[]);by.get(k).push(it);});
    by.forEach((its,room)=>{
      h+='<p class="lh">'+esc(room)+'</p>';
      its.forEach(it=>{const on=it.f.on!==false;h+='<div class="light lrow"><button type="button" data-lf="'+esc(it.id)+'" aria-pressed="'+on+'" title="Allumer / éteindre">'+esc(it.name)+'</button><input type="range" data-li="'+esc(it.id)+'" min="5" max="100" step="5" value="'+(it.f.i||100)+'" aria-label="Intensité : '+esc(it.name)+'"><span class="pct">'+(it.f.i||100)+' %</span></div>';});
    });
    cLights.innerHTML=h;
  }
  cLights.addEventListener('click',e=>{
    if(pickRoomChip(e))return;
    const b=e.target.closest('[data-lf]');
    if(b){const it=furnItem(b.dataset.lf);if(it)furnToggle(it);return;}
    const a=e.target.closest('[data-la]');if(!a)return;
    if(a.dataset.la==='plaf'){
      house.rooms.filter(r=>r.id===lightSel).forEach(r=>{
        if(furnItems.some(it=>it.lv===house.cur&&it.f.k==='ceil'&&furnRoomOf(it)===r))return;
        let cx=0,cz=0;r.pts.forEach(p=>{cx+=p[0];cz+=p[1];});cx/=r.pts.length;cz/=r.pts.length;
        if(!houseInPoly(cx,cz,r.pts)){const xs=r.pts.map(p=>p[0]),zs=r.pts.map(p=>p[1]);cx=(Math.min(...xs)+Math.max(...xs))/2;cz=(Math.min(...zs)+Math.max(...zs))/2;}
        furnAdd('ceil',{x:cx,z:cz});
      });
      select(null);
    }else if(a.dataset.la==='spots'){   // des spots encastrés répartis dans la pièce, en plus d'un éventuel plafonnier
      house.rooms.filter(r=>r.id===lightSel).forEach(r=>{
        if(furnItems.some(it=>it.lv===house.cur&&it.f.k==='spots'&&furnRoomOf(it)===r))return;
        const xs=r.pts.map(p=>p[0]),zs=r.pts.map(p=>p[1]),x0=Math.min(...xs),x1=Math.max(...xs),z0=Math.min(...zs),z1=Math.max(...zs);
        let cx=(x0+x1)/2,cz=(z0+z1)/2;
        if(!houseInPoly(cx,cz,r.pts)){cx=0;cz=0;r.pts.forEach(p=>{cx+=p[0];cz+=p[1];});cx/=r.pts.length;cz/=r.pts.length;}
        const it=furnAdd('spots',{x:cx,z:cz});if(!it)return;
        const f=it.f,cl=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
        f.w=Math.round(cl(x1-x0-0.8,0.4,6)*100)/100;f.d=Math.round(cl(z1-z0-0.8,0.4,6)*100)/100;
        f.o=Object.assign({},f.o,{n:cl(Math.round(areaOf(r.pts)/1.5),2,24)});   // environ un spot pour 1,5 m²
        furnSync();const it2=furnItem(f.id);if(it2){furnBound(it2);furnClamp(it2);}
      });
      select(null);save();
    }else{const on=a.dataset.la==='on';furnItems.forEach(it=>{if(it.lv===house.cur&&FURN_KINDS[it.f.k].li&&((furnRoomOf(it)||{id:''}).id)===lightSel){it.f.on=on;furnLightApply(it);}});save();renderCLights();}
  });
  cLights.addEventListener('input',e=>{
    const r=e.target.closest('[data-li]');if(!r)return;
    const it=furnItem(r.dataset.li);if(!it)return;it.f.i=+r.value;furnLightApply(it);r.nextElementSibling.textContent=r.value+' %';
  });
  cLights.addEventListener('change',e=>{if(e.target.closest('[data-li]'))save();});

  // onglet Finitions : sol et murs de chaque pièce
  const PBC=['#ffffff','#f2eee6','#8a6f55','#3f3f3f'];
  const WMAT_COL={brick:'#b5654a',wood:'#c9a777',tile:'#f1f1ee'};   // teinte proposée en changeant de matière
  const WALLC=['#f2eee6','#ffffff','#e9dfcf','#d9e2dc','#d7e1ea','#ead9d4','#c9c2b4','#b7c4b0','#8fa3b5','#444b50'];
  const FLOORC={plain:['#dcd5c6','#e8e4dc','#b9a88f','#8a6f55','#6b6b6b','#3f3f3f'],wood:['#d6b58a','#b88b5a','#8a5a36','#e8d3b0','#5a3b25','#9c9a94'],tile:['#e6e5e0','#cfcfcf','#9a9a9a','#d8c9b0','#2f2f2f','#8a4a33']};
  const areaOf=pts=>{let a=0;pts.forEach((p,i)=>{const q=pts[(i+1)%pts.length];a+=p[0]*q[1]-q[0]*p[1];});return Math.abs(a)/2;};
  const sw=(list,kind,cur)=>list.map(c=>'<button type="button" data-sw="'+kind+'" data-c="'+c+'" style="background:'+c+(c.toLowerCase()===String(cur).toLowerCase()?';outline:2px solid var(--accent);outline-offset:1px':'')+'" title="'+c+'" aria-label="Couleur '+c+'"></button>').join('');
  // murs d'une pièce, nommés d'après leur position (Nord = haut du plan 2D), dans l'ordre Nord, Est, Sud, Ouest
  const wdOpen=new Set();
  function roomWalls(r){
    let cx=0,cz=0;r.pts.forEach(p=>{cx+=p[0];cz+=p[1];});cx/=r.pts.length;cz/=r.pts.length;
    // un mur appartient à la pièce s'il longe l'un de ses côtés (le lien w.rm peut manquer sur d'anciens plans)
    const along=w=>{
      const wl=Math.hypot(w.x2-w.x1,w.z2-w.z1);if(wl<0.05)return false;
      const wx=(w.x2-w.x1)/wl,wz=(w.z2-w.z1)/wl;
      return r.pts.some((p,i)=>{
        const q=r.pts[(i+1)%r.pts.length],ex=q[0]-p[0],ez=q[1]-p[1],el=Math.hypot(ex,ez);
        if(el<0.05||Math.abs((ex*wz-ez*wx)/el)>0.05)return false;
        return[0.25,0.5,0.75].some(t=>{
          const mx=p[0]+ex*t,mz=p[1]+ez*t,u=Math.max(0,Math.min(wl,(mx-w.x1)*wx+(mz-w.z1)*wz));
          return Math.hypot(mx-(w.x1+wx*u),mz-(w.z1+wz*u))<=w.t/2+0.15;
        });
      });
    };
    const list=house.walls.filter(w=>w.rm.includes(r.id)||along(w)).map(w=>{
      const dx=(w.x1+w.x2)/2-cx,dz=(w.z1+w.z2)/2-cz;
      const side=Math.abs(dz)>=Math.abs(dx)?(dz<0?0:2):(dx>0?1:3);
      return{w,side,pos:side%2?(w.z1+w.z2)/2:(w.x1+w.x2)/2};
    }).sort((a,b)=>a.side-b.side||a.pos-b.pos);
    const names=['Nord','Est','Sud','Ouest'],cnt=[0,0,0,0];list.forEach(x=>cnt[x.side]++);
    const seq=[0,0,0,0];
    list.forEach(x=>{x.label='Mur '+names[x.side].toLowerCase()+(cnt[x.side]>1?' '+(++seq[x.side]):'');});
    return list;
  }
  function renderCFinish(){
    if(!house.rooms.length){cFinish.innerHTML='<p class="note">Dessine d’abord des pièces avec le bouton « Plan 2D ».</p>';return;}
    cFinish.innerHTML=chips(finRoom().id)+'<p class="note">Choisis la pièce, puis le revêtement du sol et la peinture de ses murs, tous ensemble ou mur par mur (le nord est en haut du plan 2D). Un mur mitoyen prend la couleur de la pièce qu’il regarde de chaque côté.</p>'+[finRoom()].map(r=>{
      const fin=r.f||'plain',wc=r.wc||WALLC[0];
      return'<div class="cfroom" data-r="'+esc(r.id)+'"><h4>'+esc(r.n)+' <small>'+String(Math.round(areaOf(r.pts)*100)/100).replace('.',',')+' m²</small></h4>'+
        '<p class="swlabel">Sol</p><div class="seg">'+[['plain','Uni'],['wood','Parquet'],['tile','Carrelage']].map(([k,t])=>'<button type="button" data-ff="'+k+'" aria-pressed="'+(fin===k)+'">'+t+'</button>').join('')+'</div>'+
        '<div class="cfsw">'+sw(FLOORC[fin],'floor',r.c)+'<input type="color" data-fc="floor" value="'+r.c+'" aria-label="Couleur du sol"></div>'+
        '<p class="swlabel">Matière des murs</p><div class="seg">'+[['paint','Peinture'],['brick','Brique'],['wood','Lambris'],['tile','Faïence']].map(([k,t])=>'<button type="button" data-wm="'+k+'" aria-pressed="'+((r.wm||'paint')===k)+'">'+t+'</button>').join('')+'</div>'+
        '<p class="swlabel">Tous les murs</p><div class="cfsw">'+sw(WALLC,'wall',wc)+'<input type="color" data-fc="wall" value="'+wc+'" aria-label="Couleur de tous les murs"></div>'+wallRows(r,wc)+
        '<p class="swlabel">Plinthes</p><div class="seg"><button type="button" data-pbt="1" aria-pressed="'+!!r.pb+'">'+(r.pb?'Avec plinthes':'Sans plinthes')+'</button></div>'+(r.pb?'<div class="cfsw">'+sw(PBC,'pb',r.pb)+'<input type="color" data-fc="pb" value="'+r.pb+'" aria-label="Couleur des plinthes"></div>':'')+'</div>';
    }).join('');
  }
  function wallRows(r,wc){
    const rw=roomWalls(r);if(!rw.length)return'';
    return'<details class="cfw" data-wd="'+esc(r.id)+'"'+(wdOpen.has(r.id)?' open':'')+'><summary>Mur par mur ('+rw.length+')</summary>'+rw.map(x=>{
      const c=(r.ww&&r.ww[x.w.id])||wc;
      return'<p class="swlabel">'+esc(x.label)+'</p><div class="cfsw">'+sw(WALLC,'w:'+x.w.id,c)+'<input type="color" data-fc="w:'+esc(x.w.id)+'" value="'+c+'" aria-label="Couleur du '+esc(x.label.toLowerCase())+'"></div>';
    }).join('')+'</details>';
  }
  // kind : 'floor' (sol), 'wall' (tous les murs : efface les couleurs par mur) ou 'w:<id du mur>'
  function setRoomCol(r,kind,v){
    if(kind==='floor')r.c=v;
    else if(kind==='wall'){r.wc=v;r.ww={};}
    else if(kind==='pb'){r.pb=v;r.pbc=v;}
    else if(kind.startsWith('w:')){(r.ww=r.ww||{})[kind.slice(2)]=v;}
  }
  cFinish.addEventListener('toggle',e=>{const d=e.target.closest&&e.target.closest('[data-wd]');if(d){if(d.open)wdOpen.add(d.dataset.wd);else wdOpen.delete(d.dataset.wd);}},true);
  let rb=0;const rebuild=()=>{if(rb)return;rb=requestAnimationFrame(()=>{rb=0;houseBuild();});};
  const roomOfEl=el=>{const d=el.closest('[data-r]');return d&&house.rooms.find(r=>r.id===d.dataset.r);};
  cFinish.addEventListener('click',e=>{
    if(pickRoomChip(e))return;
    const r=roomOfEl(e.target);if(!r)return;
    const wm=e.target.closest('[data-wm]'),pt=e.target.closest('[data-pbt]');
    if(wm){
      const k=wm.dataset.wm,cur=r.wc||WALLC[0],isPaintCol=WALLC.includes(cur)||Object.values(WMAT_COL).includes(cur);
      r.wm=k;if(isPaintCol)r.wc=k==='paint'?WALLC[0]:WMAT_COL[k];r.ww={};
      houseBuild();save();renderCFinish();return;
    }
    if(pt){r.pb=r.pb?'':(r.pbc||'#ffffff');houseBuild();save();renderCFinish();return;}
    const ff=e.target.closest('[data-ff]'),s=e.target.closest('[data-sw]');
    if(ff){r.f=ff.dataset.ff;const d=FLOORC[r.f];if(!d.includes(r.c)&&['#dcd5c6'].includes(r.c))r.c=d[0];houseBuild();save();renderCFinish();}
    else if(s){setRoomCol(r,s.dataset.sw,s.dataset.c);houseBuild();save();renderCFinish();}
  });
  cFinish.addEventListener('input',e=>{
    const c=e.target.closest('[data-fc]'),r=c&&roomOfEl(c);if(!r)return;
    setRoomCol(r,c.dataset.fc,c.value);rebuild();
  });
  cFinish.addEventListener('change',e=>{if(e.target.closest('[data-fc]')){save();renderCFinish();}});
  let fcT=0;
  window.furnChanged=function(){if(fcT)return;fcT=setTimeout(()=>{fcT=0;if(!house.on)return;renderCLights();renderCFinish();},60);};
  furnChanged();

  // la liste suit les déplacements (un meuble peut changer de pièce)
  let lt=0;const _sv=save;
  save=function(){const r=_sv.apply(this,arguments);if(house.on){clearTimeout(lt);lt=setTimeout(()=>{renderObjList();renderCLights();},250);}return r;};
}

renderObjList();onSel();syncModes();
}

/* ---------- Vue en coupe : on ne voit que le fond de la pièce en face de nous ----------
   Un plan de coupe vertical, perpendiculaire à la direction du regard et passant par le point visé,
   masque tout ce qui est entre la caméra et ce point (murs, portes, meubles du premier plan).
   Il suit la caméra : on tourne, le fond change. Le point visé se déplace avec le clic droit ou le cadrage d'une pièce.
   Réglage de cet appareil, hors promenade, non enregistré dans les plans. */
const cut={on:false,plane:new THREE.Plane(),dir:new THREE.Vector3()};
const CUT_KEY='studio3d-xray';
function updateCut(){
  const on=cut.on&&!walk.on;
  if(!on){if(renderer.clippingPlanes.length)renderer.clippingPlanes=[];return;}
  cut.dir.copy(controls.target).sub(camera.position);cut.dir.y=0;
  if(cut.dir.lengthSq()<1e-6)cut.dir.set(0,0,-1);   // vue de dessus : on garde le dernier sens
  cut.dir.normalize();
  cut.plane.setFromNormalAndCoplanarPoint(cut.dir,controls.target);   // garde ce qui est au-delà du point visé
  renderer.clippingPlanes=[cut.plane];
}
function setCut(on){
  cut.on=!!on;
  const b=document.getElementById('navXray');b.setAttribute('aria-pressed',String(cut.on));b.classList.toggle('on',cut.on);
  updateCut();
  try{localStorage.setItem(CUT_KEY,cut.on?'1':'0');}catch(e){}
}
const toggleXray=()=>setCut(!cut.on);
document.getElementById('navXray').addEventListener('click',toggleXray);
renderer.localClippingEnabled=false;
try{if(localStorage.getItem(CUT_KEY)==='1')setCut(true);}catch(e){}

/* ---------- Boucle ---------- */
function resize(){
  const w=host.clientWidth,h=host.clientHeight;
  renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();
}
window.addEventListener('resize',resize);resize();
// la vue 3D change aussi de taille quand un panneau s'ouvre ou se ferme
if(window.ResizeObserver)new ResizeObserver(()=>resize()).observe(host);

const clock=new THREE.Clock(),v=new THREE.Vector2();
function frame(){
  const dt=Math.min(clock.getDelta(),0.05);
  syncFaux();
  combiTick();
  houseTick(dt);
  bedT=step(bedT,bedTarget,dt,4.0);
  tableT=step(tableT,tableTarget,dt,0.9);
  const sbPrev=sofaBackT;sofaBackT=step(sofaBackT,sofaBackTarget,dt,1.0);
  if(sofaBack)sofaBack.rotation.x=-Math.PI/2*ease(sofaBackT);
  {
    const p=sofaItem.obj.position;
    if(sofaHome&&sofaLast&&(Math.abs(p.x-sofaLast.x)>1e-4||Math.abs(p.z-sofaLast.z)>1e-4))sofaHome=null;   // déplacé à la main : plus de retour
    if(sofaHome&&sofaBackTarget<0.5){p.x=sofaHome.x;p.z=sofaHome.z;}
    if(sbPrev!==sofaBackT||sofaHome)clampItem(sofaItem);
    if(sofaHome&&sofaBackTarget<0.5&&sofaBackT===0)sofaHome=null;
    sofaLast={x:p.x,z:p.z};
  }

  fanSpeed+=((fanOn&&showState.fan?9:0)-fanSpeed)*Math.min(1,dt*(fanOn?0.8:0.5));
  if(fanRotor)fanRotor.rotation.y+=fanSpeed*dt;
  animateFire(clock.elapsedTime);
  bedGroup.position.y=LOW+(bedHigh()-LOW)*ease(bedT);
  bedLegs.visible=bedT<0.02;

  for(const o of openables){o.t=step(o.t,o.target,dt,o.speed);o.apply(ease(o.t));}

  poseTable(tableT);

  v.set(camera.position.x-controls.target.x,camera.position.z-controls.target.z).normalize();
  for(const w of walls){
    const want=walk.on?1:(v.dot(w.n)>0.2?0.12:1);   // en promenade, tous les murs restent pleins
    w.op=reduceMotion?want:w.op+(want-w.op)*Math.min(1,dt*8);
    const solid=w.op>0.98;
    [w.mat,...w.extra].forEach(mt=>{mt.opacity=w.op;mt.transparent=!solid;mt.depthWrite=solid;});
    w.g.children.forEach(m=>m.castShadow=w.op>0.5);
  }
  if(selected)selBox.setFromObject(selected.obj);

  if(walk.on)stepWalk(dt);else{if(navStep)navStep();controls.update();}
  updateDims();
  if(cut.on)updateCut();
  renderer.render(scene,camera);
  requestAnimationFrame(frame);
}
frame();
})();
