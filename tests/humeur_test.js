// Tests du lot 2 : humeur (données, libellés accordés, affirmation douce). Lancer : node tests/humeur_test.js
const path = require('path');
const App = require(path.join(__dirname, 'load.js'))(['js/icons.js', 'js/storage.js', 'js/ui.js', 'js/donnees.js', 'js/voix.js', 'js/accueil.js', 'js/data/affirmations.js', 'js/data/humeur.js', 'js/tabs/journal.js', 'js/tabs/humeur.js', 'js/stats.js', 'js/tabs/soin.js', 'js/sante.js', 'js/mots.js', 'js/recul.js', 'js/pots.js', 'js/tabs/moi.js']);
let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.log('ÉCHEC :', m); } };
const H = App.HUMEUR;

// Listes : identifiants uniques, libellés propres dans les 3 accords
const allIds = [...H.EMOTIONS.flatMap((g) => g.items.map((x) => x[0])), ...H.ASPECTS.flat().map((x) => x[0])];
ok(new Set(allIds).size === allIds.length, 'identifiants uniques');
ok(H.EMOTIONS.flatMap((g) => g.items).length === 20 && H.ASPECTS.flat().length === 18, '20 émotions et 18 sujets (captures)');
App.db.load();
for (const accord of ['f', 'm', 'n']) {
  App.db.data.profile.accord = accord;
  for (const id of allIds) { const l = H.label(id); ok(l && !/[[\]|]/.test(l), 'libellé ' + id + ' / ' + accord + ' : ' + l); }
  for (let n = 1; n <= 10; n++) ok(!/[[\]|]/.test(App.voix.t(H.NIVEAUX[n][1])), 'niveau ' + n);
}
App.db.data.profile.accord = 'm'; ok(H.label('fier') === 'Fier' && H.label('anxieux') === 'Anxieux', 'accord masculin des émotions');
App.db.data.profile.accord = 'f'; ok(H.label('fier') === 'Fière', 'accord féminin');
ok(H.famille('triste') === 'desagreable' && H.famille('travail') === null, 'famille d\'émotion');

// Données : normalize garde tout, valeurs invalides neutralisées sans perte du reste
const n = App.db.normalize({ days: { '2026-12-06': { humeur: { niveau: 7, emotions: ['fier', 3], aspects: ['travail'], sommeil: 4, energie: 9, perso: 'x' }, journal: { moi: 'a' } } }, moodDrafts: { '2026-12-07': { niveau: 2 } } });
const h = n.days['2026-12-06'].humeur;
ok(h.niveau === 7 && h.emotions.join() === 'fier' && h.sommeil === 4 && h.energie === 0 && h.perso === 'x', 'humeur normalisée, champ inconnu gardé');
ok(n.days['2026-12-06'].journal.moi === 'a' && n.moodDrafts['2026-12-07'].niveau === 2, 'journal et brouillon d\'humeur gardés');
ok(JSON.stringify(App.db.normalize(n)) === JSON.stringify(n), 'normalize stable');

// Enregistrement : niveau obligatoire, journal du jour conservé
App.db.data = App.db.normalize({ days: { '2026-12-06': { journal: { victoires: ['Footing'] } } } });
ok(App.db.saveHumeur('2026-12-06', { emotions: ['fier'] }) === false, 'sans niveau : refusé');
App.db.data.moodDrafts['2026-12-06'] = { niveau: 2 };
ok(App.db.saveHumeur('2026-12-06', { niveau: 2, emotions: ['triste'], aspects: ['travail'] }) === true, 'avec niveau : enregistré');
ok(App.db.day('2026-12-06').journal.victoires[0] === 'Footing' && App.db.day('2026-12-06').humeur.niveau === 2, 'journal conservé');
ok(!App.db.data.moodDrafts['2026-12-06'], 'brouillon d\'humeur effacé');

// Affirmation douce : jour ou veille ≤ 3
ok(App.tabs.journal.douce('2026-12-06') === true && App.tabs.journal.douce('2026-12-07') === true && App.tabs.journal.douce('2026-12-08') === false, 'affirmation douce le jour même et le lendemain');
App.db.saveHumeur('2026-12-06', { niveau: 8 });
ok(App.tabs.journal.douce('2026-12-07') === false, 'pas de douce après une bonne journée');

console.log(fails ? fails + ' échec(s)' : 'humeur : tout est bon');
process.exitCode = fails ? 1 : 0;
