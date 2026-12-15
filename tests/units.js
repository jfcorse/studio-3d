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

// lecture du texte des plans (cotes, surfaces) : bloc ocrFeet … ocrRead, sans fenêtre
const o1 = src.indexOf('function ocrFeet('), o2 = src.indexOf('async function ocrRead(');
const OCR = new Function(src.slice(o1, o2) + '; return { ocrFeet, ocrJoinFeet, ocrLabels };')();
const W = (t, x0, x1, y0 = 100, y1 = 120) => [t, 95, x0, y0, x1, y1];
const near = (a, b, msg) => { if (Math.abs(a - b) > 0.005) throw new Error((msg || '') + ' attendu ' + b + ', obtenu ' + a); };
test('les cotes en pieds et pouces sont converties en mètres', () => {
  near(OCR.ocrFeet("57'-5\""), 17.501); near(OCR.ocrFeet("12'6\""), 3.81); near(OCR.ocrFeet("12'"), 3.658);
  eq(OCR.ocrFeet("12'-14\""), null, 'pouces > 11'); eq(OCR.ocrFeet('14,39'), null);
});
test('« 12\' » et « 6" » lus séparément sont recollés', () => {
  const r = OCR.ocrJoinFeet([W("12'-", 100, 130), W('6"', 134, 150)]);
  eq(r.length, 1); eq(r[0][0], "12'-6\"");
});
test('les surfaces en pieds carrés sont converties en m²', () => {
  const cases = [[W('174', 100, 140), W('sq', 146, 166), W('ft', 170, 186)], [W('174', 100, 140), W('SF', 146, 166)], [W('174', 100, 140), W('sq.ft.', 146, 186)]];
  cases.forEach((ws, i) => { const a = OCR.ocrLabels(ws).areas; eq(a.length, 1, 'cas ' + i); near(a[0].v, 16.165, 'cas ' + i); });
  const m = OCR.ocrLabels([W('14,6', 100, 140), W('m²', 146, 166)]).areas; eq(m.length, 1); near(m[0].v, 14.6);
  eq(OCR.ocrLabels([W('174', 100, 140)]).areas.length, 0, 'nombre seul');
});

// dictionnaire anglais : pas deux textes français pour le même texte anglais (le retour au français serait faux)
test('le dictionnaire anglais n’a pas de doublon', () => {
  const l1 = src.indexOf('const EN={'), l2 = src.indexOf('const EN_REV');
  const EN = new Function(src.slice(l1, l2) + '; return EN;')();
  const seen = {}; const dup = [];
  Object.keys(EN).forEach(k => { const v = EN[k].trim(); if (k.trim() === v) return; if (seen[v]) dup.push(seen[v] + ' / ' + k + ' → ' + v); seen[v] = k; });
  if (dup.length) throw new Error(dup.join(' ; '));
  if (Object.keys(EN).length < 100) throw new Error('dictionnaire trop court');
});

if (failures.length) { console.error('\n' + failures.length + ' échec(s) sur ' + count + '.'); process.exit(1); }
console.log('\nTests unitaires : ' + count + ' réussis.');
