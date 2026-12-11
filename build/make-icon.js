// Génère build/icon.png (512 × 512) à partir de build/icon.svg, avec Electron (déjà installé : aucune autre dépendance).
// Utilisation : npm run icon
const { app, BrowserWindow } = require('electron');
const fs = require('fs');
const path = require('path');

app.disableHardwareAcceleration();
app.whenReady().then(async () => {
  const svg = fs.readFileSync(path.join(__dirname, 'icon.svg'), 'utf8');
  const win = new BrowserWindow({ width: 512, height: 512, show: false, transparent: true, frame: false, useContentSize: true,
    webPreferences: { offscreen: true } });
  await win.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(
    '<style>html,body{margin:0;background:transparent;overflow:hidden}svg{display:block}</style>' + svg));
  await new Promise(r => setTimeout(r, 500));
  let img = await win.webContents.capturePage({ x: 0, y: 0, width: 512, height: 512 });
  if (img.getSize().width !== 512) img = img.resize({ width: 512, height: 512, quality: 'best' });   // écran à échelle > 100 %
  fs.writeFileSync(path.join(__dirname, 'icon.png'), img.toPNG());
  console.log('build/icon.png généré (' + img.getSize().width + ' × ' + img.getSize().height + ').');
  app.quit();
});
