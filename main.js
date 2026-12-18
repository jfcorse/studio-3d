// Vision 3D : application Windows (Electron) autour de studio-3d.html.
//
// Le code affiché est toujours celui livré avec l'application (mis à jour par les Releases GitHub).
const { app, BrowserWindow, Menu, shell, dialog, ipcMain, safeStorage } = require('electron');
const path = require('path');
const fs = require('fs');
const { autoUpdater } = require('electron-updater');

const BUNDLED_DIR = __dirname;
const HTML = 'studio-3d.html';
// Les réglages, le jeton et les données de la page gardent le dossier d'origine « Studio 3D » dans AppData : le renommage du logiciel ne doit rien faire perdre.
// Les plans et images, eux, sont dans « Vision 3D » (l'ancien dossier « Studio 3D » est renommé tout seul, voir renameIfOld).
app.setPath('userData', path.join(app.getPath('appData'), 'Studio 3D'));
const USER_DIR = path.join(app.getPath('documents'), 'Vision 3D');
const OLD_USER_DIR = path.join(app.getPath('documents'), 'Studio 3D');

let win = null;

/* ---------- Journal de l'application (Aide > Ouvrir le journal) ----------
   Chaque étape des opérations sur les fichiers y est notée : si l'application se fige, le journal dit où. */
const fsp = fs.promises;
const LOG_FILE = path.join(app.getPath('userData'), 'journal.txt');
function log(...a) {
  const line = new Date().toISOString().replace('T', ' ').slice(0, 23) + '  ' + a.map(x => (typeof x === 'string' ? x : JSON.stringify(x))).join(' ') + '\n';
  fsp.appendFile(LOG_FILE, line).catch(() => {});
}
// une opération sur un fichier qui ne répond pas (dossier synchronisé, antivirus…) ne doit jamais figer l'application
const withTimeout = (p, ms, what) => Promise.race([
  p, new Promise((_, rej) => setTimeout(() => rej(new Error(what + ' : pas de réponse après ' + ms / 1000 + ' s')), ms)),
]);

/* ---------- Plans (menu Fichier) ---------- */
// Les plans s'enregistrent en fichiers .json, par défaut dans « Documents\Vision 3D\Plans ».
// Paramètres : un autre dossier (OneDrive, Google Drive, Dropbox… : leur application le synchronise), ou GitHub (géré par la page).
// Si le dossier par défaut ne répond pas ou refuse l'écriture, les plans vont dans un dossier de secours de l'application.
const PLANS_DIR = path.join(USER_DIR, 'Plans');
const FALLBACK_DIR = path.join(app.getPath('userData'), 'Plans');
const SETTINGS_FILE = path.join(app.getPath('userData'), 'reglages.json');
let settings = { store: 'pc', dir: '', autoUpdate: true };   // store : 'pc' (un dossier) ou 'github' ; dir vide = dossier par défaut
let plansDir = PLANS_DIR;
// ancien dossier « Studio 3D » → « Vision 3D » (le contenu est gardé : le dossier est simplement renommé)
async function renameIfOld(oldP, newP) {
  try {
    if (!(await exists(oldP)) || await exists(newP)) return false;
    await fsp.rename(oldP, newP);
    log('dossier renommé', oldP, '→', newP);
    return true;
  } catch (e) { log('renommage impossible', oldP, e.message); return false; }
}
async function loadSettings() {
  try {
    const s = JSON.parse(await fsp.readFile(SETTINGS_FILE, 'utf8'));
    if (s && typeof s === 'object') {
      settings.store = s.store === 'github' ? 'github' : 'pc';
      settings.dir = typeof s.dir === 'string' && path.isAbsolute(s.dir) ? s.dir : '';
      settings.autoUpdate = s.autoUpdate !== false;
    }
  } catch (e) { /* pas encore de réglages */ }
  await renameIfOld(OLD_USER_DIR, USER_DIR);
  const m = /^(.*)[\\/]Studio 3D([\\/]Plans[\\/]?)$/i.exec(settings.dir);   // dossier choisi dans un drive : …\Studio 3D\Plans
  if (m && await renameIfOld(path.join(m[1], 'Studio 3D'), path.join(m[1], 'Vision 3D'))) {
    settings.dir = path.join(m[1], 'Vision 3D', 'Plans');
    try { await writeAtomic(SETTINGS_FILE, JSON.stringify(settings, null, 2)); } catch (e) { log('réglages', e.message); }
  }
  plansDir = settings.dir || PLANS_DIR;
}
async function ensurePlansDir() {
  try {
    await withTimeout(fsp.mkdir(plansDir, { recursive: true }), 5000, 'Création du dossier ' + plansDir);
  } catch (e) {
    log('dossier des plans indisponible :', e.message);
    if (settings.dir) throw new Error('le dossier des plans « ' + plansDir + ' » ne répond pas (' + e.message + '). Choisis-en un autre dans Paramètres.');
    if (plansDir === FALLBACK_DIR) throw e;
    plansDir = FALLBACK_DIR;
    await withTimeout(fsp.mkdir(plansDir, { recursive: true }), 5000, 'Création du dossier ' + plansDir);
    log('dossier de secours :', plansDir);
  }
  return plansDir;
}
// dossiers proposés dans Paramètres : Documents, et ceux des applications de synchronisation installées
async function detectPlaces() {
  const home = app.getPath('home'), cands = [];
  ['OneDrive', 'OneDriveConsumer', 'OneDriveCommercial'].forEach(v => { if (process.env[v]) cands.push({ k: 'onedrive', base: process.env[v] }); });
  cands.push({ k: 'onedrive', base: path.join(home, 'OneDrive') });
  if (process.platform === 'win32') for (const L of 'DEFGHIJKLMNOPQRSTUVWXYZ') for (const n of ['Mon Drive', 'My Drive']) cands.push({ k: 'gdrive', base: L + ':\\' + n });
  ['Google Drive', 'Mon Drive', 'My Drive'].forEach(n => cands.push({ k: 'gdrive', base: path.join(home, n) }));
  cands.push({ k: 'dropbox', base: path.join(home, 'Dropbox') });
  const ok = await Promise.all(cands.map(c => withTimeout(fsp.stat(c.base).then(st => st.isDirectory(), () => false), 1500, c.base).catch(() => false)));
  const out = [{ k: 'pc', label: 'Documents (sur ce PC)', dir: PLANS_DIR }], seen = new Set(), await_pending = [];
  cands.forEach((c, i) => {
    const key = c.base.toLowerCase();
    if (!ok[i] || seen.has(key)) return;
    seen.add(key);
    await_pending.push(renameIfOld(path.join(c.base, 'Studio 3D'), path.join(c.base, 'Vision 3D')));
    const label = c.k === 'onedrive' ? path.basename(c.base).replace(/^OneDrive\s*-\s*/, 'OneDrive (') + (/ - /.test(path.basename(c.base)) ? ')' : '') : c.k === 'gdrive' ? 'Google Drive' : 'Dropbox';
    out.push({ k: c.k, label, dir: path.join(c.base, 'Vision 3D', 'Plans') });
  });
  await Promise.all(await_pending);
  return out;
}
// fichier d'un plan du dossier : seulement un nom de fichier .json (jamais un chemin qui sortirait du dossier)
const planFile = f => { const b = path.basename(String(f || '')); if (!/\.json$/i.test(b)) throw new Error('fichier de plan invalide'); return path.join(plansDir, b); };
const exists = f => withTimeout(fsp.access(f).then(() => true, () => false), 5000, 'Accès à ' + f).catch(() => false);
let doc = { name: '', path: null, dirty: false };   // plan ouvert, pour le titre de la fenêtre
function updateTitle() {
  if (!win) return;
  const name = doc.name ? doc.name + (doc.dirty ? ' •' : '') + ' — ' : '';
  win.setTitle(name + 'Vision 3D');
}

// Fermeture avec des modifications non enregistrées : on demande confirmation.
// (Une copie de récupération du plan est de toute façon gardée et proposée au prochain lancement.)
let forceClose = false;
const savedWaiters = [];   // résolus quand la page signale que le plan est enregistré
const waitSaved = ms => new Promise(res => { savedWaiters.push(res); setTimeout(() => res(false), ms); });
async function confirmDiscard() {
  if (!doc.dirty) return true;
  const r = await dialog.showMessageBox(win, {
    type: 'warning', buttons: ['Annuler', 'Enregistrer', 'Fermer sans enregistrer'], defaultId: 1, cancelId: 0,
    message: 'Le plan' + (doc.name ? ' « ' + doc.name + ' »' : '') + ' a des modifications non enregistrées.',
    detail: 'Si tu fermes sans enregistrer, une copie de récupération te sera proposée au prochain lancement.',
  });
  if (r.response === 2) return true;
  if (r.response === 1) {   // enregistre comme Ctrl+S ; l'application se ferme seulement si l'enregistrement réussit
    const saved = waitSaved(60000);
    sendMenu('planSave');
    return saved;
  }
  return false;
}

const sendMenu = (cmd, arg) => { if (win) win.webContents.send('menu', cmd, arg); };

// La page doit savoir gérer le menu Fichier ; une ancienne copie modifiée du code (menu Code) ne le sait pas.
let pageReady = false;
ipcMain.on('plan:ready', () => { pageReady = true; });
function checkPage() {
  if (pageReady) return true;
  dialog.showMessageBox(win, {
    type: 'warning', message: 'Cette version du code ne gère pas encore le menu Fichier.',
    detail: 'Recharge la page (Ctrl+R) puis réessaie.',
  });
  return false;
}

const safeName = n => (String(n || '').replace(/[<>:"/\\|?*\u0000-\u001f]+/g, ' ').replace(/\s+/g, ' ').trim() || 'Plan du studio').slice(0, 80);
const planDir = () => plansDir;

function newPlan() { log('menu : Nouveau plan'); if (checkPage()) sendMenu('newDialog'); }
// Fermer le plan : même question que pour quitter s'il y a des modifications non enregistrées, puis retour à l'agencement d'origine sans nom
async function closePlan() { log('menu : Fermer le plan'); if (checkPage() && await confirmDiscard()) sendMenu('closePlan'); }

// fichier de plan correspondant à un nom, dans le dossier des plans
ipcMain.handle('plan:target', async (_, name) => {
  log('cible', name);
  await ensurePlansDir();
  const file = path.join(planDir(), safeName(name) + '.json');
  const r = { path: file, exists: await exists(file), dir: planDir(), fallback: plansDir === FALLBACK_DIR };
  log('cible prête', r);
  return r;
});
ipcMain.on('app:log', (_, msg) => log('page :', String(msg).slice(0, 300)));
// Écriture sûre : le contenu va d'abord dans un fichier temporaire (vidé sur le disque), puis il remplace le plan d'un coup.
// Une coupure de courant en cours d'écriture laisse donc l'ancien plan intact.
async function writeAtomic(file, data) {
  const tmp = file + '.tmp';
  const fh = await fsp.open(tmp, 'w');
  try { await fh.writeFile(data); await fh.sync(); } finally { await fh.close(); }
  await fsp.rename(tmp, file);
}

// Image de la vue 3D : enregistrée en PNG dans « Documents\Vision 3D\Images » (dossier de secours si Documents ne répond pas)
ipcMain.handle('image:save', async (_, { name, data }) => {
  const m = /^data:image\/png;base64,([A-Za-z0-9+/=]+)$/.exec(String(data || ''));
  if (!m || m[1].length > 60e6) throw new Error('Image invalide');
  const stamp = new Date().toISOString().replace(/[:T]/g, '-').slice(0, 19);
  const file = (dir) => path.join(dir, safeName(name) + ' ' + stamp + '.png');
  let target = file(path.join(USER_DIR, 'Images'));
  try {
    await withTimeout(fsp.mkdir(path.dirname(target), { recursive: true }), 5000, 'Création du dossier des images');
  } catch (e) {
    log('dossier des images indisponible :', e.message);
    target = file(path.join(app.getPath('userData'), 'Images'));
    await fsp.mkdir(path.dirname(target), { recursive: true });
  }
  await withTimeout(writeAtomic(target, Buffer.from(m[1], 'base64')), 15000, 'Écriture de ' + target);
  shell.showItemInFolder(target);
  return { path: target };
});

// Copie de récupération : l'état non enregistré est gardé à part, pour être proposé après un arrêt brutal.
const RECOVERY_FILE = path.join(app.getPath('userData'), 'recuperation.json');
ipcMain.handle('recovery:write', async (_, rec) => {
  try { await writeAtomic(RECOVERY_FILE, JSON.stringify(rec)); return true; } catch (e) { log('récupération : erreur', e.message); return false; }
});
ipcMain.handle('recovery:get', async () => {
  try { return JSON.parse(await fsp.readFile(RECOVERY_FILE, 'utf8')); } catch (e) { return null; }
});
ipcMain.handle('recovery:clear', async () => { await fsp.unlink(RECOVERY_FILE).catch(() => {}); return true; });

// la page envoie le contenu du plan : on l'écrit dans le fichier choisi
ipcMain.handle('plan:write', async (_, { path: file, data }) => {
  log('écriture', file);
  try {
    await withTimeout(fsp.mkdir(path.dirname(file), { recursive: true }), 5000, 'Création du dossier ' + path.dirname(file));
    await withTimeout(writeAtomic(file, data), 10000, 'Écriture de ' + file);

    return { path: file };
  } catch (e) {
    log('erreur', e.message);
    dialog.showErrorBox('Vision 3D', 'Impossible d’enregistrer le plan :\n' + e.message);
    return null;
  }
});
// Paramètres : où enregistrer les plans
ipcMain.handle('store:get', async () => ({ store: settings.store, dir: plansDir, custom: settings.dir, def: PLANS_DIR, places: await detectPlaces() }));
ipcMain.handle('store:set', async (_, s) => {
  const store = s && s.store === 'github' ? 'github' : 'pc';
  let dir = s && typeof s.dir === 'string' ? s.dir.trim().replace(/^"|"$/g, '') : '';
  if (dir && !path.isAbsolute(dir)) return { error: 'indique un chemin complet, par exemple C:\\Users\\…\\OneDrive\\Vision 3D\\Plans' };
  if (dir && path.resolve(dir) === path.resolve(PLANS_DIR)) dir = '';
  if (store === 'pc') {
    const target = dir || PLANS_DIR;
    try { await withTimeout(fsp.mkdir(target, { recursive: true }), 8000, 'Création du dossier ' + target); }
    catch (e) { log('store:set', e.message); return { error: 'impossible d’utiliser ce dossier (' + e.message + ')' }; }
  }
  settings = { store, dir, autoUpdate: settings.autoUpdate };
  plansDir = dir || PLANS_DIR;
  try { await writeAtomic(SETTINGS_FILE, JSON.stringify(settings, null, 2)); } catch (e) { log('réglages', e.message); return { error: 'réglages non enregistrés (' + e.message + ')' }; }
  log('réglages', settings);
  return { store, dir: plansDir };
});
// plans du dossier : liste, lecture, enregistrement, renommage, suppression
ipcMain.handle('plan:list', async () => {
  const dir = await ensurePlansDir();
  const names = (await withTimeout(fsp.readdir(dir), 8000, 'Lecture du dossier ' + dir)).filter(n => /\.json$/i.test(n));
  const list = await Promise.all(names.map(async n => {
    try { const st = await fsp.stat(path.join(dir, n)); return { file: n, name: n.replace(/\.json$/i, ''), size: st.size, mtime: st.mtimeMs }; } catch (e) { return null; }
  }));
  return { dir, files: list.filter(Boolean).sort((a, b) => b.mtime - a.mtime) };
});
ipcMain.handle('plan:read', async (_, file) => withTimeout(fsp.readFile(planFile(file), 'utf8'), 10000, 'Lecture de ' + file));
ipcMain.handle('plan:exists', async (_, name) => { await ensurePlansDir(); return exists(path.join(plansDir, safeName(name) + '.json')); });
// garde les n dernières versions d'un plan (dossier Versions/<nom>/) avant de l'écraser
async function keepVersion(dir, file, base, n) {
  const vdir = path.join(dir, 'Versions', base);
  await fsp.mkdir(vdir, { recursive: true });
  const d = new Date(), p = x => String(x).padStart(2, '0');
  const stamp = d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + 'h' + p(d.getMinutes()) + 'm' + p(d.getSeconds()) + 's' + String(d.getMilliseconds()).padStart(3, '0');
  await fsp.copyFile(file, path.join(vdir, base + ' ' + stamp + '.json'));
  const all = (await fsp.readdir(vdir)).filter(f => /\.json$/i.test(f)).sort();
  for (const f of all.slice(0, Math.max(0, all.length - n))) await fsp.unlink(path.join(vdir, f)).catch(() => {});
}
ipcMain.handle('plan:save', async (_, { name, data, keep }) => {
  const dir = await ensurePlansDir(), file = path.join(dir, safeName(name) + '.json');
  log('enregistrement', file);
  const n = Math.max(0, Math.min(50, parseInt(keep, 10) || 0));
  if (n && await exists(file)) { try { await keepVersion(dir, file, safeName(name), n); } catch (e) { log('versions', e.message); } }
  await withTimeout(writeAtomic(file, String(data)), 10000, 'Écriture de ' + file);
  return { path: file, file: path.basename(file) };
});
ipcMain.handle('plan:delete', async (_, file) => { const f = planFile(file); log('suppression', f); await fsp.unlink(f); return true; });
ipcMain.handle('plan:rename', async (_, { file, name }) => {
  const from = planFile(file), to = path.join(plansDir, safeName(name) + '.json');
  if (path.resolve(from).toLowerCase() === path.resolve(to).toLowerCase()) throw new Error('c’est déjà le nom actuel');
  if (await exists(to)) throw new Error('un plan « ' + name + ' » existe déjà');
  const j = JSON.parse(await fsp.readFile(from, 'utf8'));
  j.name = String(name);
  await writeAtomic(to, JSON.stringify(j, null, 2));
  await fsp.unlink(from);
  log('renommage', from, '->', to);
  return { file: path.basename(to) };
});
ipcMain.handle('plan:folder', async () => { const dir = await ensurePlansDir(); const err = await shell.openPath(dir); return err ? { error: err } : { dir }; });
ipcMain.on('plan:document', (_, d) => {
  doc = { name: String(d.name || ''), path: d.path || null, dirty: !!d.dirty }; updateTitle();
  if (!doc.dirty) savedWaiters.splice(0).forEach(res => res(true));
});
// Connexion GitHub des plans (dépôt et jeton) : gardée chiffrée par Windows dans le dossier de l'application
const SECRET_FILE = path.join(app.getPath('userData'), 'github.bin');
ipcMain.handle('secret:get', async () => {
  try {
    const buf = await fsp.readFile(SECRET_FILE);
    return safeStorage.isEncryptionAvailable() ? safeStorage.decryptString(buf) : null;
  } catch (e) { return null; }
});
ipcMain.handle('secret:set', async (_, value) => {
  try {
    if (!value) { await fsp.unlink(SECRET_FILE).catch(() => {}); return true; }
    if (!safeStorage.isEncryptionAvailable()) return false;
    await fsp.writeFile(SECRET_FILE, safeStorage.encryptString(String(value)));
    return true;
  } catch (e) { log('secret:set', e.message); return false; }
});
ipcMain.on('app:alert', (_, msg) => { if (win) dialog.showMessageBox(win, { type: 'warning', message: String(msg) }); });

// L'application affiche toujours le code livré avec elle (plus de copie modifiable).
function load() {
  if (!win) return;
  pageReady = false;
  const file = path.join(BUNDLED_DIR, HTML);
  log('chargement', file);
  win.loadFile(file);
  updateTitle();
}

/* ---------- Mises à jour automatiques (depuis les Releases GitHub) ----------
   Seule la version installée (Vision-3D-Setup) peut se mettre à jour ; la version portable non. */
const canUpdate = () => app.isPackaged && !process.env.PORTABLE_EXECUTABLE_DIR;
let manualCheck = false;

function setupUpdater() {
  if (!canUpdate()) return;
  autoUpdater.autoDownload = true;
  autoUpdater.autoInstallOnAppQuit = true;
  autoUpdater.on('update-not-available', () => {
    if (manualCheck) dialog.showMessageBox(win, { type: 'info', message: 'Vision 3D est à jour (version ' + app.getVersion() + ').' });
    manualCheck = false;
  });
  autoUpdater.on('error', e => {
    if (manualCheck) dialog.showMessageBox(win, { type: 'warning', message: 'Impossible de vérifier les mises à jour.', detail: String(e && e.message || e) });
    manualCheck = false;
  });
  autoUpdater.on('update-downloaded', async info => {
    manualCheck = false;
    const r = await dialog.showMessageBox(win, {
      type: 'info',
      buttons: ['Redémarrer maintenant', 'Plus tard'],
      defaultId: 0, cancelId: 1,
      message: 'La version ' + info.version + ' de Vision 3D est prête.',
      detail: 'Elle sera installée au redémarrage de l’application (sinon, à la prochaine fermeture). Tes plans sont conservés.',
    });
    if (r.response === 0 && await confirmDiscard()) { forceClose = true; autoUpdater.quitAndInstall(); }
  });
  if (settings.autoUpdate) autoUpdater.checkForUpdates().catch(() => {});
  setInterval(() => { if (settings.autoUpdate) autoUpdater.checkForUpdates().catch(() => {}); }, 4 * 60 * 60 * 1000);
}
ipcMain.handle('app:info', () => ({ version: app.getVersion(), canUpdate: canUpdate(), autoUpdate: settings.autoUpdate }));
ipcMain.handle('app:auto-update', async (_, on) => {
  settings.autoUpdate = !!on;
  try { await writeAtomic(SETTINGS_FILE, JSON.stringify(settings, null, 2)); } catch (e) { log('réglages', e.message); return { error: e.message }; }
  return { autoUpdate: settings.autoUpdate };
});
ipcMain.on('app:check-updates', () => checkUpdatesNow());

function checkUpdatesNow() {
  if (!canUpdate()) {
    dialog.showMessageBox(win, {
      type: 'info',
      message: 'Mise à jour automatique indisponible',
      detail: 'Seule la version installée (Vision-3D-Setup) se met à jour toute seule. Pour la version portable, télécharge la dernière version sur GitHub.',
      buttons: ['Ouvrir la page des versions', 'Fermer'], cancelId: 1,
    }).then(r => { if (r.response === 0) shell.openExternal(RELEASES_URL); });
    return;
  }
  manualCheck = true;
  autoUpdater.checkForUpdates().catch(() => {});
}

const RELEASES_URL = 'https://github.com/jfcorse/studio-3d/releases/latest';

function buildMenu() {
  const template = [
    {
      label: 'Fichier',
      submenu: [
        // les plans vont dans le dossier choisi dans Paramètres (sur ce PC, OneDrive, Google Drive…) ou sur GitHub
        { label: 'Nouveau plan', accelerator: 'CmdOrCtrl+N', click: newPlan },
        { label: 'Ouvrir…', accelerator: 'CmdOrCtrl+O', click: () => { if (checkPage()) sendMenu('planOpen'); } },
        { label: 'Enregistrer', accelerator: 'CmdOrCtrl+S', click: () => { if (checkPage()) sendMenu('planSave'); } },
        { label: 'Enregistrer sous…', accelerator: 'CmdOrCtrl+Shift+S', click: () => { if (checkPage()) sendMenu('planSaveAs'); } },
        { label: 'Fermer le plan', accelerator: 'CmdOrCtrl+W', click: closePlan },
        { type: 'separator' },
        { label: 'Exporter une image de la vue 3D', accelerator: 'CmdOrCtrl+Shift+P', click: () => { if (checkPage()) sendMenu('shot'); } },
        { label: 'Ouvrir le dossier des plans', click: () => { if (checkPage()) sendMenu('planFolder'); } },
        { label: 'Paramètres…', click: () => { if (checkPage()) sendMenu('settings'); } },
        { type: 'separator' },
        // recharger oublierait que le plan a des modifications non enregistrées : même question que pour fermer
        { label: 'Recharger', accelerator: 'CmdOrCtrl+R', click: async () => { if (await confirmDiscard()) load(); } },
        { type: 'separator' },
        { label: 'Quitter', role: 'quit' },
      ],
    },
    {
      label: 'Édition',
      submenu: [
        // la page annule la dernière modification du studio (ou la saisie en cours dans un champ)
        { label: 'Annuler', accelerator: 'CmdOrCtrl+Z', click: () => { if (checkPage()) sendMenu('undo'); } },
        { label: 'Rétablir', accelerator: 'CmdOrCtrl+Y', click: () => { if (checkPage()) sendMenu('redo'); } },
        { label: 'Rétablir', accelerator: 'CmdOrCtrl+Shift+Z', visible: false, acceleratorWorksWhenHidden: true, click: () => { if (checkPage()) sendMenu('redo'); } },
        { type: 'separator' },
        { label: 'Couper', role: 'cut' },
        { label: 'Copier', role: 'copy' },
        { label: 'Coller', role: 'paste' },
        { label: 'Tout sélectionner', role: 'selectAll' },
      ],
    },
    {
      label: 'Affichage',
      submenu: [
        { label: 'Plein écran', role: 'togglefullscreen' },
        { label: 'Zoom avant', role: 'zoomIn' },
        { label: 'Zoom arrière', role: 'zoomOut' },
        { label: 'Taille réelle', role: 'resetZoom' },
      ],
    },
    {
      label: 'Aide',
      submenu: [
        { label: 'Nouveautés', click: () => { if (checkPage()) sendMenu('news'); } },
        { label: 'Rechercher les mises à jour…', click: checkUpdatesNow },
        { label: 'Toutes les versions sur GitHub', click: () => shell.openExternal(RELEASES_URL) },
        { label: 'Ouvrir le journal de l’application', click: () => shell.openPath(LOG_FILE) },
        { type: 'separator' },
        { label: 'Version ' + app.getVersion(), enabled: false },
      ],
    },
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

function createWindow() {
  win = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 480,
    minHeight: 400,
    backgroundColor: '#dfe4e6',
    icon: path.join(BUNDLED_DIR, 'build', 'icon.png'),
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true, preload: path.join(BUNDLED_DIR, 'preload.js') },
  });
  // les liens externes s'ouvrent dans le navigateur
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:/.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', (e, url) => {
    if (/^https?:/.test(url)) { e.preventDefault(); shell.openExternal(url); }
  });
  win.on('page-title-updated', e => e.preventDefault());
  win.on('unresponsive', () => log('la page ne répond plus'));
  win.on('responsive', () => log('la page répond de nouveau'));
  win.webContents.on('render-process-gone', (_, d) => log('page arrêtée :', d.reason));
  win.on('close', e => {
    if (forceClose || !doc.dirty) return;
    e.preventDefault();
    confirmDiscard().then(ok => { if (ok && win) { forceClose = true; win.close(); } });
  });
  win.on('closed', () => { win = null; });
  load();
}

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
  app.whenReady().then(async () => { log('démarrage, version', app.getVersion()); await loadSettings(); buildMenu(); createWindow(); setupUpdater(); });
  app.on('window-all-closed', () => app.quit());
}
