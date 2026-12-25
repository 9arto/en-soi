// Reprise d'un historique d'humeurs (js/historique.js) : rien de perdu, rien d'écrasé, tout s'annule. Données inventées.
// Lancer : node tests/historique_test.js
const path = require('path'), charger = require(path.join(__dirname, 'load.js'));
let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.log('ÉCHEC :', m); } };
const J = JSON.stringify, clone = (x) => JSON.parse(J(x));
const neuf = (d) => {
  const App = charger(['js/icons.js', 'js/storage.js', 'js/ui.js', 'js/donnees.js', 'js/historique.js', 'js/voix.js', 'js/accueil.js', 'js/data/affirmations.js', 'js/data/humeur.js', 'js/stats.js', 'js/tabs/journal.js', 'js/tabs/humeur.js', 'js/tabs/mois.js', 'js/sante.js']);
  App.db.data = App.db.normalize(d || null); App.db.save(true); App.render = () => {}; App.toasts = []; App.ui.toast = (t) => App.toasts.push(t);
  App.envois = []; App.nuage = { noter: () => App.envois.push('noter'), retirer: (x) => App.envois.push(x) };
  return App;
};
const F = (jours, plus) => Object.assign({ format: 'en-soi-historique', version: 1, source: 'Santé', jours }, plus);
const T = 1700000000000;
// Un journal existant : humeur notée, journal seul, ancien champ inconnu, pas déjà enregistrés
const ANCIEN = { profile: { name: 'Test' }, days: {
  '2025-03-01': { humeur: { niveau: 4, emotions: ['fier'], aspects: ['travail'], sommeil: 3, energie: 2, savedAt: T, pas: 4000, futur: 'x' } },
  '2025-03-02': { journal: { fun: 'gardé', savedAt: T } } },
  moodDrafts: { '2025-03-03': { niveau: 8, emotions: [], aspects: [], sommeil: 0, energie: 0 }, '2025-03-04': { niveau: null, emotions: [], aspects: [], sommeil: 0, energie: 0 } } };
const H = F({ '2025-03-01': 9, '2025-03-02': 7, '2025-03-03': 2, '2025-03-04': 3, '2024-02-29': 1 });

let A = neuf(ANCIEN), X = A.historique, avant = clone(A.db.data);
let r = X.lire(H);
ok(r.n === 3 && r.gardees === 2 && r.du === '2024-02-29' && r.au === '2025-03-04' && J(A.db.data) === J(avant), 'lecture : compte juste, rien ne change');
ok(X.ajouter(H) === 3 && A.envois.join() === 'noter', 'ajout : 3 humeurs, copie en ligne prévenue');
let D = A.db.data.days;
ok(J(D['2025-03-01']) === J(avant.days['2025-03-01']), 'humeur déjà notée intacte');
ok(D['2025-03-02'].humeur.niveau === 7 && J(D['2025-03-02'].journal) === J(avant.days['2025-03-02'].journal), 'journal du même jour gardé');
ok(!D['2025-03-03'] && A.db.data.moodDrafts['2025-03-03'].niveau === 8, 'saisie en cours respectée');
const h = D['2025-03-04'].humeur;
ok(h.niveau === 3 && !h.emotions.length && !h.aspects.length && !h.sommeil && !h.energie && h.reprise.source === 'Santé' && new Date(h.savedAt).getHours() === 21 && new Date(h.savedAt).getDate() === 4, 'humeur ajoutée : la note seule, le bon jour');
const relu = A.db.normalize(JSON.parse(A._bac.localStorage.getItem(A.db.KEY)));
ok(J(relu.days) === J(D), 'écrit et relu à l\'identique (marque comprise)');
ok(X.ajouter(H) === 0 && X.lire(H).n === 0, 'deuxième ouverture : rien en double');

// Annuler
A._bac.localStorage.setItem(A.db.KEY + '_avant_import', J(A.db.data));
ok(X.retirer() === 3 && J(A.db.data) === J(avant) && A.envois.pop() === 'reprise', 'retrait : retour exact à l\'état d\'avant');
ok(!/reprise/.test(A._bac.localStorage.getItem(A.db.KEY)) && !/reprise/.test(A._bac.localStorage.getItem(A.db.KEY + '_avant_import')), 'plus aucune trace dans le téléphone');
ok(X.retirer() === 0 && X.ajouter(H) === 3, 'retrait à vide sans effet ; reprise possible à nouveau');

// Modifier une humeur reprise en fait une humeur à soi
A.db.saveHumeur('2025-03-04', Object.assign(clone(A.db.data.days['2025-03-04'].humeur), { niveau: 6 }));
ok(!A.db.data.days['2025-03-04'].humeur.reprise && X.retirer() === 2 && A.db.data.days['2025-03-04'].humeur.niveau === 6, 'humeur modifiée gardée au retrait');

// Mémoire pleine : rien ne bouge
['ajouter', 'retirer'].forEach((quoi) => {
  A = neuf(ANCIEN); X = A.historique; if (quoi === 'retirer') X.ajouter(H);
  const d = J(A.db.data), s = A.db.save; A.db.save = () => false;
  ok(X[quoi](H) === -2 && J(A.db.data) === d, 'mémoire pleine : ' + quoi + ' ne change rien'); A.db.save = s;
});

// Fichiers abîmés ou étrangers : refusés en entier
A = neuf(ANCIEN); X = A.historique; avant = J(A.db.data);
[F({}), F([5]), F(null), F({ '2025-02-30': 5 }), F({ '2025-3-1': 5 }), F({ '2999-01-01': 5 }), F({ '2025-01-01': 0 }), F({ '2025-01-01': 11 }), F({ '2025-01-01': 5.5 }), F({ '2025-01-01': '5' }), F({ '2025-01-01': 5, '__proto__x': 5 }), F({ '2025-01-01': 5 }, { version: 2 }),
  JSON.parse('{"format":"en-soi-historique","version":1,"jours":{"__proto__":5}}'), { days: {} }, null, 'x', []].forEach((x, i) => ok(X.lire(x) === null && X.ajouter(x) === -1, 'fichier refusé n° ' + i));
ok(J(A.db.data) === avant && !X.est(ANCIEN), 'aucun effet, une sauvegarde normale n\'est pas prise pour un historique');
let vu = ''; A.ui.openSheet = (html) => { vu = html; };
X.demander(F({ '2025-01-01': 5 }, { source: '<img src=x onerror=1>' }));
ok(!/<img/.test(vu) && /&lt;img/.test(vu) && /1 humeur de/.test(vu), 'source affichée sans danger, singulier');
X.demander(H); ok(/3 humeurs de Santé/.test(vu) && /2 journées déjà remplies restent/.test(vu), 'confirmation : ce qui est ajouté, ce qui reste');

// Fusion : une humeur notée à la main passe toujours avant une reprise
const rep = { days: { '2025-03-01': { humeur: { niveau: 9, savedAt: Date.now(), reprise: { source: 'Santé' } } } } }, main = { days: { '2025-03-01': { humeur: { niveau: 2, savedAt: 1 } } } };
A = neuf(main); A.db.fusion(clone(rep)); ok(A.db.data.days['2025-03-01'].humeur.niveau === 2, 'restauration : la reprise n\'écrase pas');
A = neuf(rep); A.db.fusion(clone(main)); ok(A.db.data.days['2025-03-01'].humeur.niveau === 2, 'restauration : l\'humeur notée remplace la reprise');
A = neuf({ days: { '2025-03-01': { humeur: { niveau: 9, reprise: { source: 'Santé' } } } } }); A.db.fusion({ profile: { name: 'Zoé' }, days: main.days });
ok(A.db.data.profile.name === 'Zoé', 'téléphone avec seulement un historique : traité comme neuf à la restauration');

// Statistiques : la note compte, jamais « aucun sujet »
const notes = {}, plus = {};
for (let i = 1; i <= 8; i++) notes['2025-04-0' + i] = { humeur: { niveau: i % 2 ? 8 : 4, emotions: [], aspects: i % 2 ? ['famille'] : ['travail'], savedAt: T } };
for (let i = 10; i <= 28; i++) plus['2025-04-' + i] = 1;
A = neuf({ days: notes }); const s1 = A.stats.month(A.db.data.days, 2025, 3); A.historique.ajouter(F(plus)); const s2 = A.stats.month(A.db.data.days, 2025, 3);
ok(s1.liens.length && J(s1.liens) === J(s2.liens) && J(s1.aspects) === J(s2.aspects), 'sujets et liens inchangés par la reprise');
ok(s2.n === 27 && s2.moyenne < s1.moyenne && s2.courbe.length === 27, 'moyenne et courbe avec tous les jours');
A = neuf(null); A.historique.ajouter(F(plus)); const s3 = A.stats.month(A.db.data.days, 2025, 3);
ok(!s3.aspects.length && !s3.liens.length && s3.n === 19, 'mois entièrement repris : pas de division par zéro');

// Volume réel : 800 journées
const gros = {}; for (let i = 0; i < 800; i++) { const d = new Date(2024, 0, 1 + i, 12); gros[d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0')] = 1 + i % 9; }
A = neuf(ANCIEN); avant = J(A.db.data); const t0 = Date.now(), n = A.historique.ajouter(F(gros));
ok(n === 798 && Date.now() - t0 < 1000 && A.historique.retirer() === 798 && J(A.db.data) === avant, '800 journées ajoutées puis retirées (' + n + ')');

console.log(fails ? fails + ' échec(s)' : 'historique : tout est bon');
process.exitCode = fails ? 1 : 0;
