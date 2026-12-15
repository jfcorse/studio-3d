// Pont entre la page (studio-3d.html) et l'application : menu Fichier, fichiers de plans, titre de la fenêtre.
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('studioApp', {
  // commandes du menu (Fichier, Aide) : 'newDialog', 'planOpen', 'planSave', 'planSaveAs', 'planFolder', 'settings', 'closePlan', 'shot', 'news'
  onMenu: cb => ipcRenderer.on('menu', (_, cmd, arg) => cb(cmd, arg)),
  // la page sait gérer le menu Fichier
  ready: () => ipcRenderer.send('plan:ready'),
  // copie de secours du plan sur ce PC (quand GitHub ne répond pas) : écrit le fichier ; renvoie {path} ou null en cas d'erreur
  writeFile: (path, data) => ipcRenderer.invoke('plan:write', { path, data }),
  // chemin du fichier de secours d'un plan (dossier des plans de l'application)
  target: name => ipcRenderer.invoke('plan:target', name),
  // où enregistrer les plans (Paramètres) : {store:'pc'|'github', dir, def, places:[{k,label,dir}]}
  storeGet: () => ipcRenderer.invoke('store:get'),
  storeSet: s => ipcRenderer.invoke('store:set', s),
  // plans du dossier choisi
  planList: () => ipcRenderer.invoke('plan:list'),
  planRead: file => ipcRenderer.invoke('plan:read', file),
  planExists: name => ipcRenderer.invoke('plan:exists', name),
  planSave: (name, data, keep) => ipcRenderer.invoke('plan:save', { name, data, keep }),
  // version installée, mises à jour automatiques (activées ou non), recherche manuelle
  appInfo: () => ipcRenderer.invoke('app:info'),
  setAutoUpdate: on => ipcRenderer.invoke('app:auto-update', !!on),
  checkUpdates: () => ipcRenderer.send('app:check-updates'),
  planDelete: file => ipcRenderer.invoke('plan:delete', file),
  planRename: (file, name) => ipcRenderer.invoke('plan:rename', { file, name }),
  planFolder: () => ipcRenderer.invoke('plan:folder'),
  // nom du plan ouvert et modifications non enregistrées, pour le titre de la fenêtre
  setDocument: doc => ipcRenderer.send('plan:document', doc),
  // copie de récupération du plan non enregistré, proposée après un arrêt brutal
  recoveryWrite: rec => ipcRenderer.invoke('recovery:write', rec),
  recoveryGet: () => ipcRenderer.invoke('recovery:get'),
  recoveryClear: () => ipcRenderer.invoke('recovery:clear'),
  // image PNG de la vue 3D (data URL) ; renvoie {path}
  saveImage: (name, data) => ipcRenderer.invoke('image:save', { name, data }),
  alert: msg => ipcRenderer.send('app:alert', msg),
  log: msg => ipcRenderer.send('app:log', msg),
  // connexion GitHub des plans, chiffrée par Windows (null si indisponible)
  secretGet: () => ipcRenderer.invoke('secret:get'),
  secretSet: value => ipcRenderer.invoke('secret:set', value),
});
