// Assemble studio-3d.html à partir de src/page.html (HTML, styles) et src/js/*.js (le code, par ordre de nom).
//
//   node build/build-html.js          régénère studio-3d.html
//   node build/build-html.js --check  échoue si studio-3d.html n'est pas à jour (aucune écriture)
//
// Les fichiers de src/js/ sont recollés tels quels, dans l'ordre alphabétique, à l'emplacement de /*@@PARTS@@*/ :
// ce ne sont pas des modules, mais des morceaux d'un seul script (une seule fonction englobante, un seul espace de noms).
// studio-3d.html reste un fichier complet qui s'ouvre directement dans un navigateur.
//
// Protection : studio-3d.html porte une empreinte de son contenu. S'il a été modifié à la main, l'assemblage s'arrête
// au lieu d'effacer ces modifications : il faut alors les reporter dans src/.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'studio-3d.html');
const PAGE = path.join(ROOT, 'src', 'page.html');
const JS_DIR = path.join(ROOT, 'src', 'js');
const MARK = '/*@@PARTS@@*/\n';
const HEAD_RE = /^<!-- GÉNÉRÉ par build\/build-html\.js[^\n]*empreinte : ([0-9a-f]{40}) -->\n/m;
const sha = s => crypto.createHash('sha1').update(s).digest('hex');
// Toutes les lectures sont ramenées à des fins de ligne « \n » (git les convertit en CRLF sur Windows) :
// le résultat ne dépend pas du poste qui construit.
const read = f => fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n');

function assemble() {
  const page = read(PAGE);
  if (page.split(MARK).length !== 2) throw new Error('src/page.html doit contenir une seule ligne /*@@PARTS@@*/');
  const parts = fs.readdirSync(JS_DIR).filter(f => /\.js$/i.test(f)).sort().map(f => read(path.join(JS_DIR, f)));
  if (!parts.length) throw new Error('src/js est vide');
  const body = page.replace(MARK, () => parts.join(''));
  const first = body.indexOf('\n') + 1;   // l'en-tête vient juste après <!DOCTYPE html>
  const head = '<!-- GÉNÉRÉ par build/build-html.js à partir de src/ : ne pas modifier ce fichier, modifier src/. empreinte : ' + sha(body) + ' -->\n';
  return body.slice(0, first) + head + body.slice(first);
}

function currentIsPristine(cur) {
  const m = HEAD_RE.exec(cur);
  return !!m && sha(cur.replace(HEAD_RE, '')) === m[1];
}

const check = process.argv.includes('--check');
const full = assemble();
const cur = fs.existsSync(OUT) ? read(OUT) : null;
if (check) {
  if (cur !== full) { console.error('studio-3d.html n’est pas à jour : lancer « node build/build-html.js ».'); process.exit(1); }
  console.log('studio-3d.html est à jour.');
} else if (cur !== full) {
  if (cur !== null && !currentIsPristine(cur)) {
    console.error('studio-3d.html a été modifié à la main (ou n’a pas été généré par ce script) : rien n’a été écrasé.\n' +
      'Reporte ces modifications dans src/page.html ou src/js/*.js, puis supprime studio-3d.html et relance « node build/build-html.js ».');
    process.exit(1);
  }
  fs.writeFileSync(OUT, full);
  console.log('studio-3d.html régénéré.');
}
