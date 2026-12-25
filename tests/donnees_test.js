// Tests de la v0.15 : sauvegarde protégée, effacer un jour ou tout, nouveaux réglages, liste des lettres du mois.
// Lancer : node tests/donnees_test.js
const path = require('path');
const App = require(path.join(__dirname, 'load.js'))(['js/icons.js', 'js/storage.js', 'js/ui.js', 'js/donnees.js', 'js/voix.js', 'js/data/humeur.js', 'js/stats.js', 'js/recul.js', 'js/tabs/moi.js']);
let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.log('ÉCHEC :', m); } };
const db = App.db, LS = App._bac.localStorage;
(async () => {
  // Anciennes données : rien ne change, les nouveaux réglages ont la valeur « comme avant »
  const vieux = { profile: { name: 'Zoé', inconnu: 1 }, days: { '2026-12-01': { journal: { fun: 'é😀 ligne' }, humeur: { niveau: 7 }, autre: 2 }, '2026-12-02': { humeur: { niveau: 3 } } }, drafts: { '2026-12-01': { fun: 'b' } }, bienfait: { '2026-12-01': { id: 'x', r: 'oui' } } };
  db.data = db.normalize(vieux);
  ok(db.data.profile.texte === 'normal' && db.data.profile.notes === false && db.data.profile.inconnu === 1 && db.data.days['2026-12-01'].autre === 2, 'réglages par défaut, champs inconnus gardés');
  ok(db.normalize({ profile: { texte: 'grand', notes: true } }).profile.texte === 'grand' && db.normalize({ profile: { texte: 'x"' } }).profile.texte === 'normal', 'taille du texte filtrée');

  // Sauvegarde protégée : aller-retour, mauvais mot de passe, fichier abîmé, rien en clair
  const json = db.exportJSON(), f = JSON.parse(await App.donnees.chiffrer(json, 'pâte à crêpes')), g = JSON.parse(await App.donnees.chiffrer(json, 'pâte à crêpes'));
  ok(App.donnees.estChiffre(f) && !App.donnees.estChiffre(JSON.parse(json)) && !App.donnees.estChiffre(null), 'fichier protégé reconnu');
  ok(!/"profile"|2026-12|gratitude|"days"/.test(JSON.stringify(f)) && f.contenu !== g.contenu && f.sel !== g.sel, 'rien de lisible, deux exports différents');
  ok(JSON.stringify(await App.donnees.dechiffrer(f, 'pâte à crêpes'.normalize('NFD'))) === JSON.stringify(JSON.parse(json)), 'aller-retour identique');
  ok(await App.donnees.dechiffrer(f, 'pate a crepes') === null && await App.donnees.dechiffrer(Object.assign({}, f, { contenu: 'AAAA' + f.contenu.slice(4) }), 'pâte à crêpes') === null, 'mauvais mot de passe ou fichier abîmé : refusé');
  ok(await App.donnees.dechiffrer(Object.assign({}, f, { tours: 1e12 }), 'pâte à crêpes') === null, 'nombre de tours absurde refusé');
  ok(db.fusion(f) === -1, 'un fichier protégé ne passe jamais pour une sauvegarde lisible');

  // Effacer un jour : lui seul, copie d'avant restauration comprise ; échec = rien ne change
  LS.setItem(db.KEY + '_avant_import', JSON.stringify(vieux));
  const set = LS.setItem, contenu = () => JSON.stringify(Object.keys(db.data.days).sort().map((k) => [k, db.data.days[k]])), avant = contenu();
  LS.setItem = () => { throw new Error('quota'); };
  ok(db.effacerJour('2026-12-01') === false && contenu() === avant && db.data.drafts['2026-12-01'] && db.data.bienfait['2026-12-01'], 'échec : tout est encore là');
  LS.setItem = set;
  ok(db.effacerJour('2026-12-01') === true, 'effacement réussi');
  ok(!db.data.days['2026-12-01'] && !db.data.drafts['2026-12-01'] && !db.data.bienfait['2026-12-01'] && db.data.days['2026-12-02'].humeur.niveau === 3, 'ce jour seulement');
  ok(!/é😀/.test(LS.getItem(db.KEY) + LS.getItem(db.KEY + '_avant_import')) && /2026-12-02/.test(LS.getItem(db.KEY + '_avant_import')), 'copie nettoyée');

  // Tout effacer : seulement les clés d'En soi
  const M = { 'en-soi_data': '1', 'en-soi_data_illisible_5': '1', 'en-soi_theme': 'dark', kinetiks_data: 'précieux' };
  Object.defineProperty(M, 'removeItem', { value(k) { delete M[k]; } }); Object.defineProperty(M, 'getItem', { value: (k) => M[k] || null });
  App._bac.localStorage = M;
  db.toutEffacer();
  ok(JSON.stringify(M) === '{"kinetiks_data":"précieux"}' && !Object.keys(db.data.days).length && !db.data.profile.name, 'tout effacé, autres applis intactes');
  App._bac.localStorage = LS;

  // Lettres du mois : la liste rapide donne exactement les mêmes mois que les vraies lettres
  const days = {};
  for (let i = 0; i < 400; i += (i % 90 < 30 ? 9 : 2)) { const d = new Date(2025, 9, 1 + i, 12); days[d.toISOString().slice(0, 10)] = i % 7 ? { humeur: { niveau: 1 + i % 10 } } : { journal: { fun: 'x' } }; }
  db.data = db.normalize({ profile: {}, days });
  const mois = [...new Set(Object.keys(days).map((k) => k.slice(0, 7)))].filter((m) => m < App.ui.today().slice(0, 7)).sort().reverse();
  const vraies = mois.map((m) => App.recul.lettre(+m.slice(0, 4), +m.slice(5) - 1)).filter(Boolean).map((l) => l.cle + l.titre), L = App.tabs.moi.lettresMois().map((l) => l.cle + l.titre);
  ok(L.length > 3 && L.length < mois.length && L.join() === vraies.join(), 'lettres du mois : même liste ' + L.length + '/' + mois.length);

  console.log(fails ? fails + ' échec(s)' : 'donnees : tout est bon'); process.exit(fails ? 1 : 0);
})();
