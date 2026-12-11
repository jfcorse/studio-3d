// Pont entre la page (studio-3d.html) et l'application : menu Fichier, fichiers de plans, titre de la fenêtre.
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('studioApp', {
  // commandes du menu (Fichier, Aide) : 'newDialog', 'githubOpen', 'githubSave', 'githubSaveAs', 'githubFolder', 'shot', 'news'
  onMenu: cb => ipcRenderer.on('menu', (_, cmd, arg) => cb(cmd, arg)),
  // la page sait gérer le menu Fichier
  ready: () => ipcRenderer.send('plan:ready'),
  // copie de secours du plan sur ce PC (quand GitHub ne répond pas) : écrit le fichier ; renvoie {path} ou null en cas d'erreur
  writeFile: (path, data) => ipcRenderer.invoke('plan:write', { path, data }),
  // chemin du fichier de secours d'un plan (dossier des plans de l'application)
  target: name => ipcRenderer.invoke('plan:target', name),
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
