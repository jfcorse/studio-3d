/* ---------- Langue : français (par défaut) ou anglais ----------
   L'interface est écrite en français. En anglais, les textes connus (barres, menus, outils du plan 2D,
   fenêtres Paramètres et Aide) sont remplacés d'après ce dictionnaire ; ce qui n'y figure pas reste en français.
   Pour traduire un texte de plus : ajouter une ligne « 'texte français':'English text' ».
   Chaque texte anglais doit être unique (le retour au français se fait par la table inverse). */
const EN={
  /* barres du haut */
  'Fichier':'File','Nouveau plan':'New plan','Nouveau plan (Ctrl+N)':'New plan (Ctrl+N)','Ouvrir un plan':'Open a plan','Ouvrir un plan (Ctrl+O)':'Open a plan (Ctrl+O)',
  'Enregistrer':'Save','Enregistrer (Ctrl+S)':'Save (Ctrl+S)','Enregistrer sous…':'Save as…','Ouvrir le dossier des plans':'Open the plans folder','Paramètres…':'Settings…','Paramètres':'Settings',
  'Plus d\'options de fichier':'More file options','Annuler':'Cancel','Annuler (Ctrl+Z)':'Undo (Ctrl+Z)','Rétablir':'Redo','Rétablir (Ctrl+Y)':'Redo (Ctrl+Y)',
  'Vue 3D':'3D view','Plan 2D':'2D plan','Plan':'Plan','Promenade':'Walk','Se promener à hauteur d\'yeux':'Walk at eye level','Mode d\'affichage':'Display mode',
  'Aide':'Help','Aide et raccourcis clavier':'Help and keyboard shortcuts','Aide et raccourcis clavier (F1)':'Help and keyboard shortcuts (F1)','Fermer':'Close','Quitter':'Quit',
  'Plan sans titre':'Untitled plan','· modifié':'· modified','Affichage':'Display','Vue':'View','Navigation':'Navigation','Actions':'Actions','Historique':'History',
  'Masquer les cotes (distances aux murs)':'Hide dimensions (distances to walls)','Vue de dessus':'Top view','Vue de dessus (T)':'Top view (T)','Vue en coupe':'Section view',
  'Zoomer':'Zoom in','Zoomer (+)':'Zoom in (+)','Dézoomer':'Zoom out','Dézoomer (−)':'Zoom out (−)','Tout l\'appartement':'Whole flat','Tout':'All',
  'Panneaux':'Panels','Objets':'Objects','Éclairage':'Lighting','Finitions':'Finishes','Structure':'Structure','Propriétés':'Properties',
  'Rechercher un objet':'Search for an object','Aucun élément sélectionné':'Nothing selected','Supprimer':'Delete','Supprimer (Suppr)':'Delete (Del)','Verrouiller':'Lock','Désélectionner':'Deselect',
  'Couleur':'Colour','Dimensions':'Dimensions','Nom':'Name','Taille':'Size','Disposition':'Layout','Luminaires':'Light fittings','Lumière du jour':'Daylight','Intensité':'Intensity',
  'Jour':'Day','Soir':'Evening','Nuit':'Night','Chaude':'Warm','Neutre':'Neutral','Froide':'Cool','Sol':'Floor','Murs':'Walls','Salle de bain':'Bathroom','Cuisine':'Kitchen','Entrée':'Entrance',
  'Terminer':'Finish','Terminer (Échap)':'Finish (Esc)','Valider la taille':'Confirm size','Recul':'Pull-back',
  /* plan 2D */
  'Sélection':'Select','Mesurer':'Measure','Pièce rectangulaire':'Rectangular room','Pièce (contour libre)':'Room (free outline)','Mur':'Wall','Zone rectangulaire (sans mur)':'Rectangular zone (no wall)',
  'Zone libre (sans mur)':'Free zone (no wall)','Mise à l’échelle':'Set scale','Déplacer l’image':'Move the image','Porte':'Door','Fenêtre':'Window','Porte-fenêtre':'French window','Texte':'Text',
  'Aimantation':'Snapping','Cotes':'Dimensions','Recentrer':'Re-centre','Niveaux':'Levels',
  /* fenêtre Paramètres */
  'Enregistrement des plans':'Saving plans','Affichage et cotes':'Display and dimensions','Plan 2D (nouveaux éléments)':'2D plan (new elements)','Détection des murs':'Wall detection','Sauvegarde et versions':'Saving and versions',
  'Vue 3D et performances':'3D view and performance','Mises à jour et version':'Updates and version','Langue':'Language','Thème':'Theme','Unité des longueurs':'Length unit',
  'Cotes et longueurs écrites sur le plan 2D.':'Dimensions and lengths written on the 2D plan.','Cotes des murs (bouton Cotes)':'Wall dimensions (Dimensions button)',
  'Ce que mesure la cote écrite à l’extérieur de chaque mur.':'What the dimension written outside each wall measures.','Taille du texte des cotes':'Size of dimension text',
  'Cotes, longueurs et étiquettes du plan 2D.':'Dimensions, lengths and labels on the 2D plan.','Apparence de l’interface':'Look of the interface',
  'automatique (comme Windows)':'automatic (like Windows)','clair':'light','sombre':'dark','français':'French','anglais':'English',
  'Les textes connus passent en anglais ; les autres restent en français.':'Known texts switch to English; the others stay in French.',
  'mètres (3,45 m)':'metres (3.45 m)','centimètres (345 cm)':'centimetres (345 cm)','pieds et pouces (11\'-4")':'feet and inches (11\'-4")',
  'sur l’axe du mur':'on the wall axis','nu intérieur':'inside face','hors tout':'overall','petit':'small','normal':'regular','grand':'large','très grand':'very large',
  'Aimantation au démarrage':'Snapping on start-up','Pas de l’aimantation':'Snapping step','Les éléments se calent sur ce pas (Alt la désactive pendant un geste).':'Elements snap to this step (Alt turns it off during a gesture).',
  'Afficher la grille':'Show the grid','Pas de la grille':'Grid step','automatique selon le zoom':'automatic, depending on zoom','Épaisseur des nouveaux murs (cm)':'Thickness of new walls (cm)',
  'Hauteur des nouveaux murs (cm)':'Height of new walls (cm)','0 = hauteur du plafond du niveau.':'0 = the level\'s ceiling height.','Porte : largeur × hauteur (cm)':'Door: width × height (cm)',
  'Fenêtre : largeur × hauteur × allège (cm)':'Window: width × height × sill (cm)','Valeurs proposées à la pose ; chaque élément se règle ensuite.':'Suggested when placing; each element can be adjusted afterwards.',
  'Sensibilité':'Sensitivity','prudente':'cautious','normale':'standard','sensible':'sensitive','Échelle du plan importé':'Scale of an imported plan','lue automatiquement sur les cotes':'read automatically from dimensions','demandée à chaque fois':'asked every time',
  'Enregistrer le plan tout seul':'Save the plan automatically','Seulement pour un plan déjà enregistré et modifié.':'Only for a plan that already has a name and unsaved changes.',
  'jamais':'never','toutes les 2 minutes':'every 2 minutes','toutes les 5 minutes':'every 5 minutes','toutes les 10 minutes':'every 10 minutes',
  'Garder les anciennes versions':'Keep earlier versions','Avant chaque enregistrement, l’ancienne version est mise de côté (dossier Versions).':'Before each save, the previous version is set aside (Versions folder).',
  'aucune':'none','les 5 dernières':'the last 5','les 10 dernières':'the last 10','Ajouter la date au nom proposé':'Add the date to the suggested name','Pour « Enregistrer sous » : « Plan du studio 2026-12-15 ».':'For “Save as”: “Plan du studio 2026-12-15”.',
  'Qualité':'Quality','Ombres, résolution : à baisser sur un PC modeste.':'Shadows, resolution: lower it on a modest PC.','haute':'high','moyenne':'medium','basse (sans ombres)':'low (no shadows)',
  'Vitesse de déplacement (promenade)':'Walking speed','lente':'slow','rapide':'fast','très rapide':'very fast','Sensibilité de la souris':'Mouse sensitivity','Rotation de la vue et regard en promenade.':'View rotation and looking around when walking.','faible':'low','forte':'strong','très forte':'very strong',
  'Mises à jour automatiques':'Automatic updates','Vérifie les nouvelles versions au démarrage et toutes les 4 heures.':'Checks for new versions at start-up and every 4 hours.',
  'Rechercher une mise à jour':'Check for updates','Voir les nouveautés':'See what\'s new','Version installée':'Installed version','Réinitialiser les réglages':'Reset settings',
  'Remet les réglages de cette fenêtre à leur valeur d’origine (le dossier des plans ne change pas).':'Puts this window\'s settings back to their original values (the plans folder is unchanged).',
  'Nouveautés':'What\'s new','Archives':'Archive','Ouvrir':'Open','Renommer':'Rename'
};
const EN_REV={};Object.keys(EN).forEach(k=>{EN_REV[EN[k]]=k;});
const EN_ATTR={'Annuler':'Undo'},EN_ATTR_REV={'Undo':'Annuler'};   // dans une infobulle, « Annuler » est le bouton d'annulation
function trStr(s,en,attr){
  const t=s.trim();if(!t)return s;
  const r=((attr&&(en?EN_ATTR:EN_ATTR_REV))||{})[t]||(en?EN:EN_REV)[t];
  return r===undefined?s:s.replace(t,r);
}
function trAttrs(n,en){
  ['title','aria-label','placeholder'].forEach(a=>{const v=n.getAttribute(a);if(v){const w=trStr(v,en,true);if(w!==v)n.setAttribute(a,w);}});
}
function trNode(n,en){
  if(n.nodeType===3){const v=trStr(n.nodeValue,en);if(v!==n.nodeValue)n.nodeValue=v;return;}
  if(n.nodeType!==1||/^(SCRIPT|STYLE|TEXTAREA)$/.test(n.tagName))return;
  trAttrs(n,en);
  for(let c=n.firstChild;c;c=c.nextSibling)trNode(c,en);
}
let langObs=null;
function langApply(){
  const en=PREFS.lang==='en';
  document.documentElement.lang=en?'en':'fr';
  if(langObs){langObs.disconnect();langObs=null;}
  trNode(document.body,en);
  if(!en)return;
  langObs=new MutationObserver(ms=>{
    langObs.disconnect();
    ms.forEach(m=>{
      if(m.type==='childList')m.addedNodes.forEach(x=>trNode(x,true));
      else if(m.type==='characterData')trNode(m.target,true);
      else if(m.type==='attributes')trAttrs(m.target,true);
    });
    langObs.observe(document.body,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['title','aria-label','placeholder']});
  });
  langObs.observe(document.body,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['title','aria-label','placeholder']});
}
PREFS_HOOKS.push(langApply);
if(PREFS.lang==='en')langApply();
