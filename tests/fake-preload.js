// Faux pont window.studioApp pour les tests : même forme que preload.js, mais sans fichiers ni réseau.
// Les appels reçus sont gardés (__calls) et les commandes du menu peuvent être simulées (__trigger).
const { contextBridge } = require('electron');

const calls = [];
const menuCallbacks = [];
const ok = async () => true;
const PLACES = [{ k: 'pc', label: 'Documents (sur ce PC)', dir: 'C:/faux/Plans' }, { k: 'onedrive', label: 'OneDrive', dir: 'C:/faux/OneDrive/Vision 3D/Plans' }];
const store = { store: 'pc', dir: PLACES[0].dir };
// plans et copie de récupération gardés dans sessionStorage : ils survivent à un rechargement de la page (redémarrage simulé)
const keep = (k, v) => { try { v === undefined ? sessionStorage.removeItem('fake-' + k) : sessionStorage.setItem('fake-' + k, JSON.stringify(v)); } catch (e) {} };
const kept = k => { try { return JSON.parse(sessionStorage.getItem('fake-' + k) || 'null'); } catch (e) { return null; } };
const files = new Proxy(kept('files') || {}, {
  set(o, k, v) { o[k] = v; keep('files', o); return true; },
  deleteProperty(o, k) { delete o[k]; keep('files', o); return true; },
});

contextBridge.exposeInMainWorld('studioApp', {
  onMenu: cb => { menuCallbacks.push(cb); },
  ready: () => { calls.push(['ready']); },
  writeFile: async (p) => { calls.push(['writeFile', p]); return { path: p }; },
  target: async name => ({ path: 'C:/faux/' + name + '.json', exists: false, dir: 'C:/faux', fallback: false }),
  setDocument: doc => { calls.push(['setDocument', doc]); },
  recoveryWrite: async rec => { calls.push(['recoveryWrite']); keep('rec', rec); return true; },
  recoveryGet: async () => kept('rec'),
  recoveryClear: async () => { calls.push(['recoveryClear']); keep('rec'); return true; },
  saveImage: async (name, data) => { calls.push(['saveImage', name, String(data).slice(0, 22), String(data).length]); return { path: 'C:/faux/' + name + '.png' }; },
  alert: msg => { calls.push(['alert', String(msg)]); },
  log: () => {},
  // dossier des plans simulé, en mémoire
  storeGet: async () => ({ store: store.store, dir: store.dir, custom: store.dir === PLACES[0].dir ? '' : store.dir, def: PLACES[0].dir, places: PLACES }),
  storeSet: async v => { calls.push(['storeSet', v]); store.store = v.store === 'github' ? 'github' : 'pc'; store.dir = v.dir || PLACES[0].dir; return { store: store.store, dir: store.dir }; },
  planList: async () => ({ dir: store.dir, files: Object.keys(files).map(f => ({ file: f, name: f.replace(/\.json$/, ''), size: files[f].length, mtime: Date.now() })) }),
  planRead: async f => { if (!(f in files)) throw new Error('introuvable'); return files[f]; },
  planExists: async name => (name + '.json') in files,
  planSave: async (name, data) => { calls.push(['planSave', name]); files[name + '.json'] = String(data); return { path: store.dir + '/' + name + '.json', file: name + '.json' }; },
  planDelete: async f => { delete files[f]; return true; },
  planRename: async (f, name) => { files[name + '.json'] = files[f]; delete files[f]; return { file: name + '.json' }; },
  appInfo: async () => ({ version: '1.0.0-test', canUpdate: true, autoUpdate: true }),
  setAutoUpdate: async on => { calls.push(['setAutoUpdate', !!on]); return { autoUpdate: !!on }; },
  checkUpdates: () => { calls.push(['checkUpdates']); },
  planFolder: async () => { calls.push(['planFolder']); return { dir: store.dir }; },
  secretGet: async () => null,
  secretSet: ok,
  // réservé aux tests
  __trigger: (cmd, arg) => { menuCallbacks.forEach(cb => cb(cmd, arg)); },
  __calls: () => JSON.parse(JSON.stringify(calls)),
});
