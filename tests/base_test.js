// Tests de base : données gardées, nombres à la française, échappement. Lancer : node tests/base_test.js
const path = require('path');
const App = require(path.join(__dirname, 'load.js'))(['js/icons.js', 'js/storage.js', 'js/ui.js', 'js/donnees.js', 'js/stats.js', 'js/tabs/soin.js', 'js/sante.js', 'js/mots.js', 'js/recul.js', 'js/pots.js', 'js/tabs/moi.js']);
let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.log('ÉCHEC :', m); } };

// 1. Règle n° 1 : d'anciennes données passent par normalize() sans rien perdre.
const old = { profile: { name: 'Lucie', accord: 'f', inconnu: 1 }, days: { '2026-12-05': { journal: { victoires: ['A', 'B'], moi: 'x', extra: 42 }, autre: true } }, champInconnu: { garde: true } };
const n = App.db.normalize(JSON.parse(JSON.stringify(old)));
ok(n.days['2026-12-05'].journal.victoires[0] === 'A' && n.days['2026-12-05'].journal.victoires.length === 3 && n.days['2026-12-05'].journal.extra === 42, 'journal gardé avec ses champs');
ok(n.days['2026-12-05'].autre === true && n.profile.name === 'Lucie' && n.profile.inconnu === 1, 'champs inconnus du jour et du profil gardés');
ok(n.champInconnu && n.champInconnu.garde === true, 'champ inconnu gardé');
ok(n.schemaVersion === App.db.SCHEMA, 'numéro de schéma');
ok(JSON.stringify(App.db.normalize(n)) === JSON.stringify(n), 'normalize deux fois = même résultat');
ok(Object.keys(App.db.normalize(null).days).length === 0 && Object.keys(App.db.normalize('n importe quoi').days).length === 0, 'données absentes ou cassées');
App.db.load.call(App.db); // localStorage vide
ok(Object.keys(App.db.data.days).length === 0 && App.db.data.profile.adresse === 'vous' && App.db.data.profile.ton === 'chaleureux', 'premier lancement : vouvoiement + ton chaleureux');

// 2. Nombres tapés à la française.
ok(App.ui.num('1,25') === 1.25 && App.ui.num(' 80 ') === 80 && App.ui.num('') === null && App.ui.num('abc') === null, 'lecture des nombres');
ok(App.ui.fmtNum(1.25) === '1,25' && App.ui.fmtNum(2.5) === '2,5' && App.ui.fmtNum(1.239) === '1,24' && App.ui.fmtNum(null) === '–', 'affichage des nombres');

// 3. Échappement du texte de l'utilisateur.
ok(App.ui.esc('<img src=x onerror=alert(1)>') === '&lt;img src=x onerror=alert(1)&gt;', 'échappement HTML');

// 4. Export sans clé API.
App.db.data = App.db.normalize({ apiKey: 'secret' });
ok(!App.db.exportJSON().includes('secret'), 'export sans clé API');

// 5. Version affichée dans l'appli = VERSION du service worker (sinon les téléphones restent sur l'ancienne).
const fs = require('fs');
const sw = fs.readFileSync(path.join(__dirname, '..', 'app', 'sw.js'), 'utf8').match(/const VERSION = '[^']*-v([\d.]+)'/);
const ap = fs.readFileSync(path.join(__dirname, '..', 'app', 'js', 'app.js'), 'utf8').match(/App\.VERSION = '([\d.]+)'/);
ok(sw && ap && sw[1] === ap[1], 'version identique dans sw.js et app.js : ' + (sw && sw[1]) + ' / ' + (ap && ap[1]));

// 6. Sécurité (CSP) : la règle est là, et rien dans le code ne la contourne (sinon le bouton ne marcherait pas sur l'iPhone).
const appDir = path.join(__dirname, '..', 'app');
const files = [];
(function walk(d) { for (const f of fs.readdirSync(d)) { const p = path.join(d, f); if (f === '_apercu') continue; if (fs.statSync(p).isDirectory()) walk(p); else if (/\.(html|js)$/.test(f)) files.push(p); } })(appDir);
const src = files.map((p) => fs.readFileSync(p, 'utf8').replace(/\/\*[\s\S]*?\*\/|<!--[\s\S]*?-->/g, '')).join('\n'); // sans les commentaires
const html = fs.readFileSync(path.join(appDir, 'index.html'), 'utf8');
ok(/http-equiv="Content-Security-Policy"[^>]*script-src 'self';/.test(html) && !/unsafe-inline|unsafe-eval/.test(html), 'CSP stricte présente dans index.html');
ok(!/<script>/.test(html.replace(/<!--[\s\S]*?-->/g, '')), 'aucun script écrit dans le HTML');
const inl = src.match(/\son[a-z]+\s*=\s*["']/g);
ok(!inl, 'aucun onclick="…" (interdit par la CSP) : ' + (inl || []).join(' '));
const sty = src.match(/\sstyle\s*=\s*["\\]/g);
ok(!sty, 'aucun style="…" dans le HTML (utiliser une classe) : ' + (sty || []).length);
// Chaque data-act="nom" a son action enregistrée.
for (const m of new Set((src.match(/data-act="([a-zA-Z.]+)"/g) || []).map((x) => x.slice(10, -1)))) {
  const esc = m.replace(/\./g, '\\.');
  ok(new RegExp("App\\.actions(\\['" + esc + "'\\]|\\." + esc + ")\\s*=").test(src), 'action enregistrée : ' + m);
}

console.log(fails ? fails + ' échec(s)' : 'base : tout est bon');
process.exitCode = fails ? 1 : 0;
