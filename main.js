// Vision Plan 3D : application Windows (Electron) autour de studio-3d.html.
//
// Le code affiché est toujours celui livré avec l'application (mis à jour par les Releases GitHub).
const { app, BrowserWindow, Menu, shell, dialog, ipcMain, safeStorage } = require('electron');
const path = require('path');
const fs = require('fs');
const { autoUpdater } = require('electron-updater');

const BUNDLED_DIR = __dirname;
const HTML = 'studio-3d.html';
// Les données gardent le dossier d'origine « Studio 3D » (plans, réglages, jeton) : le renommage ne doit rien faire perdre.
app.setPath('userData', path.join(app.getPath('appData'), 'Studio 3D'));
const USER_DIR = path.join(app.getPath('documents'), 'Studio 3D');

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
// Les plans s'enregistrent en fichiers .json, par défaut dans « Documents\Studio 3D\Plans ».
// Si ce dossier ne répond pas ou refuse l'écriture, ils vont dans un dossier de secours de l'application.
const PLANS_DIR = path.join(USER_DIR, 'Plans');
const FALLBACK_DIR = path.join(app.getPath('userData'), 'Plans');
let plansDir = PLANS_DIR;
async function ensurePlansDir() {
  try {
    await withTimeout(fsp.mkdir(plansDir, { recursive: true }), 5000, 'Création du dossier ' + plansDir);
  } catch (e) {
    log('dossier des plans indisponible :', e.message);
    if (plansDir === FALLBACK_DIR) throw e;
    plansDir = FALLBACK_DIR;
    await withTimeout(fsp.mkdir(plansDir, { recursive: true }), 5000, 'Création du dossier ' + plansDir);
    log('dossier de secours :', plansDir);
  }
  return plansDir;
}
const exists = f => withTimeout(fsp.access(f).then(() => true, () => false), 5000, 'Accès à ' + f).catch(() => false);
const RECENT_FILE = path.join(app.getPath('userData'), 'plans-recents.json');
let doc = { name: '', path: null, dirty: false };   // plan ouvert, pour le titre de la fenêtre
let appPlans = [];                                   // plans gardés dans l'application (ancienne liste « Mes plans »)
let recent = [];
try { recent = JSON.parse(fs.readFileSync(RECENT_FILE, 'utf8')).filter(f => typeof f === 'string'); } catch (e) { recent = []; }

function addRecent(file) {
  recent = [file, ...recent.filter(f => f !== file)].slice(0, 8);
  fsp.writeFile(RECENT_FILE, JSON.stringify(recent)).catch(() => { /* liste non gardée */ });
  refreshMenu();
}

function updateTitle() {
  if (!win) return;
  const name = doc.name ? doc.name + (doc.dirty ? ' •' : '') + ' — ' : '';
  win.setTitle(name + 'Vision Plan 3D');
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
    sendMenu('githubSave');
    return saved;
  }
  return false;
}

const sendMenu = (cmd, arg) => { if (win) win.webContents.send('menu', cmd, arg); };

// Une seule boîte de fichiers de Windows à la fois ; la barre de menus n'est pas reconstruite pendant
// qu'elle est ouverte (sous Windows, ces deux situations peuvent figer l'application).
let dialogOpen = false;
// la barre de menus n'est reconstruite qu'une fois les boîtes de dialogue fermées
let menuPending = false, menuTimer = null;
function refreshMenu() {
  if (dialogOpen) { menuPending = true; return; }
  menuPending = false;
  clearTimeout(menuTimer);
  menuTimer = setTimeout(buildMenu, 50);
}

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
const planDir = () => (doc.path ? path.dirname(doc.path) : plansDir);

async function openPlanFile(file) {
  if (!checkPage()) return;
  log('ouvrir récent', file);
  try {
    const data = await withTimeout(fsp.readFile(file, 'utf8'), 10000, 'Lecture de ' + file);
    sendMenu('opened', { path: file, data });
    addRecent(file);
  } catch (e) {
    log('erreur', e.message);
    recent = recent.filter(f => f !== file); refreshMenu();
    dialog.showErrorBox('Vision Plan 3D', 'Impossible d’ouvrir ce plan :\n' + e.message);
  }
}

// « Ouvrir », « Enregistrer sous » et « Nouveau plan » s'affichent dans la page (fenêtres intégrées) :
// les boîtes de dialogue de fichiers de Windows peuvent figer l'application sur certains PC.
function openPlan() { log('menu : Ouvrir'); if (checkPage()) sendMenu('openDialog'); }
function saveAs() { log('menu : Enregistrer sous'); if (checkPage()) sendMenu('saveAsDialog'); }
function save() {
  log('menu : Enregistrer', doc.path || '(pas encore de fichier)');
  if (!checkPage()) return;
  if (doc.path) sendMenu('saveTo', doc.path);
  else sendMenu('saveAsDialog');
}
function newPlan() { log('menu : Nouveau plan'); if (checkPage()) sendMenu('newDialog'); }

// fichier de plan correspondant à un nom, dans le dossier des plans
ipcMain.handle('plan:target', async (_, name) => {
  log('cible', name);
  if (!doc.path) await ensurePlansDir();
  const file = path.join(planDir(), safeName(name) + '.json');
  const r = { path: file, exists: await exists(file), dir: planDir(), fallback: plansDir === FALLBACK_DIR };
  log('cible prête', r);
  return r;
});
// plans du dossier, les plus récents d'abord
ipcMain.handle('plan:files', async () => {
  log('liste des plans');
  await ensurePlansDir().catch(() => {});
  const dirs = [...new Set([PLANS_DIR, FALLBACK_DIR, planDir()])];
  const out = [];
  const add = async p => {
    if (out.some(o => o.path === p)) return;
    try { const st = await withTimeout(fsp.stat(p), 3000, 'Accès à ' + p); out.push({ name: path.basename(p).replace(/\.json$/i, ''), path: p, mtime: st.mtimeMs }); } catch (e) { /* absent */ }
  };
  for (const d of dirs) {
    try {
      const names = await withTimeout(fsp.readdir(d), 5000, 'Lecture du dossier ' + d);
      for (const f of names) if (/\.json$/i.test(f)) await add(path.join(d, f));
    } catch (e) { log('dossier illisible :', e.message); }
  }
  for (const p of recent) await add(p);
  log('liste prête :', out.length, 'plan(s)');
  return out.sort((x, y) => y.mtime - x.mtime);
});
ipcMain.handle('plan:read', async (_, file) => {
  log('lecture', file);
  const data = await withTimeout(fsp.readFile(file, 'utf8'), 10000, 'Lecture de ' + file);
  addRecent(file);
  return data;
});
ipcMain.on('app:log', (_, msg) => log('page :', String(msg).slice(0, 300)));
// dernier recours : boîte de fichiers de Windows, sans fenêtre parente (elle ne peut pas bloquer la fenêtre principale)
ipcMain.handle('plan:browse', async (_, { mode, name }) => {
  if (dialogOpen) return null;
  dialogOpen = true;
  try {
    const filters = [{ name: 'Plans du studio', extensions: ['json'] }];
    if (mode === 'save') {
      const r = await dialog.showSaveDialog({ title: 'Enregistrer le plan sous', defaultPath: path.join(planDir(), safeName(name) + '.json'), filters });
      return r.canceled ? null : r.filePath;
    }
    const r = await dialog.showOpenDialog({ title: 'Ouvrir un plan', defaultPath: planDir(), filters, properties: ['openFile'] });
    return r.canceled ? null : r.filePaths[0];
  } finally {
    dialogOpen = false;
    if (menuPending) refreshMenu();
  }
});

// Écriture sûre : le contenu va d'abord dans un fichier temporaire (vidé sur le disque), puis il remplace le plan d'un coup.
// Une coupure de courant en cours d'écriture laisse donc l'ancien plan intact.
async function writeAtomic(file, data) {
  const tmp = file + '.tmp';
  const fh = await fsp.open(tmp, 'w');
  try { await fh.writeFile(data); await fh.sync(); } finally { await fh.close(); }
  await fsp.rename(tmp, file);
}

// Image de la vue 3D : enregistrée en PNG dans « Documents\Studio 3D\Images » (dossier de secours si Documents ne répond pas)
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
    addRecent(file);
    log('écrit');
    return { path: file };
  } catch (e) {
    log('erreur', e.message);
    dialog.showErrorBox('Vision Plan 3D', 'Impossible d’enregistrer le plan :\n' + e.message);
    return null;
  }
});
ipcMain.on('plan:document', (_, d) => {
  doc = { name: String(d.name || ''), path: d.path || null, dirty: !!d.dirty }; updateTitle();
  if (!doc.dirty) savedWaiters.splice(0).forEach(res => res(true));
});
ipcMain.on('plan:list', (_, list) => { appPlans = Array.isArray(list) ? list.slice(0, 50) : []; refreshMenu(); });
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
   Seule la version installée (Vision-Plan-3D-Setup) peut se mettre à jour ; la version portable non. */
const canUpdate = () => app.isPackaged && !process.env.PORTABLE_EXECUTABLE_DIR;
let manualCheck = false;

function setupUpdater() {
  if (!canUpdate()) return;
  autoUpdater.autoDownload = true;
  autoUpdater.autoInstallOnAppQuit = true;
  autoUpdater.on('update-not-available', () => {
    if (manualCheck) dialog.showMessageBox(win, { type: 'info', message: 'Vision Plan 3D est à jour (version ' + app.getVersion() + ').' });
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
      message: 'La version ' + info.version + ' de Vision Plan 3D est prête.',
      detail: 'Elle sera installée au redémarrage de l’application (sinon, à la prochaine fermeture). Tes plans sont conservés.',
    });
    if (r.response === 0 && await confirmDiscard()) { forceClose = true; autoUpdater.quitAndInstall(); }
  });
  autoUpdater.checkForUpdates().catch(() => {});
  setInterval(() => autoUpdater.checkForUpdates().catch(() => {}), 4 * 60 * 60 * 1000);
}

function checkUpdatesNow() {
  if (!canUpdate()) {
    dialog.showMessageBox(win, {
      type: 'info',
      message: 'Mise à jour automatique indisponible',
      detail: 'Seule la version installée (Vision-Plan-3D-Setup) se met à jour toute seule. Pour la version portable, télécharge la dernière version sur GitHub.',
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
        // les plans ne s'enregistrent que sur GitHub (dépôt privé) : plus d'enregistrement en fichier sur le PC
        { label: 'Nouveau plan', accelerator: 'CmdOrCtrl+N', click: newPlan },
        { label: 'Ouvrir…', accelerator: 'CmdOrCtrl+O', click: () => { if (checkPage()) sendMenu('githubOpen'); } },
        { label: 'Enregistrer', accelerator: 'CmdOrCtrl+S', click: () => { if (checkPage()) sendMenu('githubSave'); } },
        { label: 'Enregistrer sous…', accelerator: 'CmdOrCtrl+Shift+S', click: () => { if (checkPage()) sendMenu('githubSaveAs'); } },
        { type: 'separator' },
        { label: 'Exporter une image de la vue 3D', accelerator: 'CmdOrCtrl+Shift+P', click: () => { if (checkPage()) sendMenu('shot'); } },
        { label: 'Ouvrir le dossier GitHub', click: () => { if (checkPage()) sendMenu('githubFolder'); } },
        { type: 'separator' },
        { label: 'Recharger', accelerator: 'CmdOrCtrl+R', click: load },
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
  app.whenReady().then(() => { log('démarrage, version', app.getVersion()); buildMenu(); createWindow(); setupUpdater(); });
  app.on('window-all-closed', () => app.quit());
}
