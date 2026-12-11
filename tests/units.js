// Tests sans fenêtre : contrôle des fichiers de plan (readPlan) et assemblage de studio-3d.html.
//   node tests/units.js
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const ROOT = path.join(__dirname, '..');
const failures = [];
let count = 0;
const test = (name, fn) => {
  count++;
  try { fn(); console.log('  OK   ' + name); }
  catch (e) { failures.push(name + ' : ' + e.message); console.log('  ÉCHEC ' + name + ' : ' + e.message); }
};
const eq = (a, b, msg) => { if (a !== b) throw new Error((msg || '') + ' attendu ' + JSON.stringify(b) + ', obtenu ' + JSON.stringify(a)); };

// readPlan vit dans le script de la page : on en extrait le bloc (de PLAN_VERSION jusqu'à getState) pour le tester seul
const src = fs.readdirSync(path.join(ROOT, 'src', 'js')).sort().map(f => fs.readFileSync(path.join(ROOT, 'src', 'js', f), 'utf8')).join('\n');
const a = src.indexOf('const PLAN_VERSION'), b = src.indexOf('function getState(){');
if (a < 0 || b < a) { console.error('Bloc readPlan introuvable dans src/js (PLAN_VERSION … getState)'); process.exit(1); }
const { readPlan, PLAN_VERSION } = new Function(src.slice(a, b) + '; return { readPlan, PLAN_VERSION };')();
const refuse = (text, re) => { try { readPlan(text); } catch (e) { if (!e.plan) throw new Error('erreur technique au lieu d’un message : ' + e.message); if (!re.test(e.message)) throw new Error('message inattendu : ' + e.message); return; } throw new Error('aurait dû être refusé'); };

test('un plan valide est accepté', () => { const r = readPlan(JSON.stringify({ name: 'a', state: { v: PLAN_VERSION, items: {} } })); eq(r.name, 'a'); });
test('un ancien plan sans numéro de version est accepté', () => { readPlan(JSON.stringify({ items: {} })); });
test('un plan de maison correct est accepté', () => { readPlan(JSON.stringify({ state: { v: 1, items: {}, house: { walls: [], ops: [], rooms: [] } } })); });
test('un fichier tronqué est signalé comme abîmé', () => refuse('{"state":{"v":1,"items":{', /abîmé/));
test('un autre type de fichier est refusé', () => refuse(JSON.stringify({ hello: 1 }), /pas un plan/));
test('null est refusé', () => refuse('null', /pas un plan/));
test('un plan d’une version plus récente est refusé avec un message clair', () => refuse(JSON.stringify({ state: { v: PLAN_VERSION + 1, items: {} } }), /plus récente/));
test('des pièces illisibles sont refusées', () => refuse(JSON.stringify({ state: { v: 1, items: {}, house: { walls: 5 } } }), /incomplet|abîmé/));

test('studio-3d.html est à jour par rapport à src/', () => {
  const r = spawnSync(process.execPath, [path.join(ROOT, 'build', 'build-html.js'), '--check'], { encoding: 'utf8' });
  if (r.status !== 0) throw new Error((r.stderr || r.stdout || '').trim());
});
test('la syntaxe du script de la page est valide', () => {
  const html = fs.readFileSync(path.join(ROOT, 'studio-3d.html'), 'utf8');
  const i = html.lastIndexOf('<script>'), j = html.lastIndexOf('</script>');
  new Function(html.slice(i + 8, j));
});
test('main.js et preload.js sont valides', () => {
  for (const f of ['main.js', 'preload.js']) {
    const r = spawnSync(process.execPath, ['--check', path.join(ROOT, f)], { encoding: 'utf8' });
    if (r.status !== 0) throw new Error(f + ' : ' + r.stderr.trim());
  }
});

if (failures.length) { console.error('\n' + failures.length + ' échec(s) sur ' + count + '.'); process.exit(1); }
console.log('\nTests unitaires : ' + count + ' réussis.');
