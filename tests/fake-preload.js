// Faux pont window.studioApp pour les tests : même forme que preload.js, mais sans fichiers ni réseau.
// Les appels reçus sont gardés (__calls) et les commandes du menu peuvent être simulées (__trigger).
const { contextBridge } = require('electron');

const calls = [];
const menuCallbacks = [];
const ok = async () => true;

contextBridge.exposeInMainWorld('studioApp', {
  onMenu: cb => { menuCallbacks.push(cb); },
  ready: () => { calls.push(['ready']); },
  writeFile: async (p) => { calls.push(['writeFile', p]); return { path: p }; },
  target: async name => ({ path: 'C:/faux/' + name + '.json', exists: false, dir: 'C:/faux', fallback: false }),
  setDocument: doc => { calls.push(['setDocument', doc]); },
  recoveryWrite: async () => { calls.push(['recoveryWrite']); return true; },
  recoveryGet: async () => null,
  recoveryClear: ok,
  saveImage: async (name, data) => { calls.push(['saveImage', name, String(data).slice(0, 22), String(data).length]); return { path: 'C:/faux/' + name + '.png' }; },
  alert: msg => { calls.push(['alert', String(msg)]); },
  log: () => {},
  secretGet: async () => null,
  secretSet: ok,
  // réservé aux tests
  __trigger: (cmd, arg) => { menuCallbacks.forEach(cb => cb(cmd, arg)); },
  __calls: () => JSON.parse(JSON.stringify(calls)),
});
