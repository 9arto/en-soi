// Tests du lot 6 : texte du Raccourci « En soi » (sommeil, pas), données, affichage. Lancer : node tests/sante_test.js
const path = require('path');
const App = require(path.join(__dirname, 'load.js'))(['js/icons.js', 'js/storage.js', 'js/ui.js', 'js/donnees.js', 'js/voix.js', 'js/accueil.js', 'js/data/affirmations.js', 'js/data/humeur.js', 'js/stats.js', 'js/tabs/journal.js', 'js/tabs/humeur.js', 'js/tabs/mois.js', 'js/tabs/soin.js', 'js/sante.js', 'js/mots.js', 'js/recul.js', 'js/pots.js', 'js/tabs/moi.js']);
let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.log('ÉCHEC :', m); } };
const S = App.sante, eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
App.db.load();

// Lecture du texte copié (formats possibles selon l'iPhone)
ok(eq(S.lire('EN SOI;sommeil=7,4;pas=8123'), { sommeilH: 7.4, pas: 8123 }), 'format de base, virgule');
ok(eq(S.lire('EN SOI;sommeil=7.4;pas=8 123'), { sommeilH: 7.4, pas: 8123 }), 'point, espace fine dans les milliers');
ok(eq(S.lire('EN SOI;sommeil=444;pas=8 123,0'), { sommeilH: 7.4, pas: 8123 }), 'sommeil en minutes');
ok(eq(S.lire('EN SOI;sommeil=26640;pas=0'), { sommeilH: 7.4, pas: 0 }), 'sommeil en secondes, 0 pas');
ok(eq(S.lire('en soi; sommeil = 7:24 ; pas = 512'), { sommeilH: 7.4, pas: 512 }), 'heures:minutes et espaces');
ok(eq(S.lire('EN SOI;sommeil=;pas=4000'), { sommeilH: null, pas: 4000 }), 'sommeil vide (pas de montre)');
ok(S.lire('sommeil=7;pas=10') === null, 'texte sans « EN SOI » refusé');
ok(S.lire('Liste de courses') === null && S.lire('') === null && S.lire(null) === null, 'autre texte refusé');
ok(S.lire('EN SOI;sommeil=abc;pas=-5') === null, 'valeurs absurdes refusées');
ok(S.note(4.5) === 1 && S.note(5.5) === 2 && S.note(6.9) === 3 && S.note(7.4) === 4 && S.note(8.2) === 5, 'note de sommeil');
ok(S.heures(7.4) === '7 h 24' && S.heures(6) === '6 h 00', 'affichage des heures');
ok(S.pas(8123) === '8 123 pas', 'affichage des pas (' + S.pas(8123) + ')');

// Données : champs gardés s'ils sont valides, rien d'autre ne bouge
const h = App.db.humeur({ niveau: 7, sommeilH: 7.4, pas: 8123, sommeil: 4 });
ok(h.sommeilH === 7.4 && h.pas === 8123 && h.sommeil === 4, 'sommeilH et pas gardés');
const h2 = App.db.humeur({ niveau: 7, sommeilH: 'x', pas: 3.5 });
ok(!('sommeilH' in h2) && !('pas' in h2) && h2.niveau === 7, 'valeurs invalides retirées, le reste intact');
ok(App.db.normalize({ days: { '2026-12-01': { humeur: { niveau: 6 } } } }).days['2026-12-01'].humeur.niveau === 6, 'anciennes humeurs sans Santé intactes');

// Application au brouillon : sommeil pré-rempli seulement s'il n'est pas déjà choisi
App.render = () => {}; App.ui.toast = () => {};
App.tabs.journal.date = '2026-12-06';
App.db.data.moodDrafts = {}; App.db.data.days = {};
S.appliquer({ sommeilH: 5.5, pas: 3000 });
const m = App.tabs.humeur.draft();
ok(m.sommeil === 2 && m.sommeilH === 5.5 && m.pas === 3000 && App.db.data.profile.sante === true, 'brouillon rempli, bouton Santé activé');
m.sommeil = 5; S.appliquer({ sommeilH: 4, pas: null });
ok(m.sommeil === 5 && m.sommeilH === 4 && m.pas === 3000, 'note choisie à la main gardée');
App.db.saveHumeur('2026-12-06', Object.assign(m, { niveau: 6 }));
ok(App.db.day('2026-12-06').humeur.pas === 3000, 'pas enregistrés avec l\'humeur');
let r = App.tabs.humeur.render();
ok(/4 h 00/.test(r) && /3 000 pas/.test(r), 'carte : heures et pas');
App.tabs.humeur.editing = true; r = App.tabs.humeur.render();
ok(/sante.coller/.test(r) && /de sommeil/.test(r), 'formulaire : bouton et valeurs');
App.db.data.profile.sante = false; App.db.data.moodDrafts = {}; App.db.data.days = {};
ok(!/sante.coller/.test(App.tabs.humeur.render()), 'bouton masqué sans Raccourci');
App.tabs.humeur.editing = false;

// Stats : pas ↔ humeur
const days = {};
[[2000, 4], [3000, 5], [9000, 8], [11000, 7], [6000, 6]].forEach(([p, n], i) => { days['2026-11-0' + (i + 1)] = { humeur: App.db.humeur({ niveau: n, pas: p }) }; });
const st = App.stats.month(days, 2026, 10);
ok(st.pas && st.pas.haut === 7.5 && st.pas.bas === 4.5 && st.pas.seuil === 9000, 'pas : actifs 7,5 / moins actifs 4,5');
ok(App.stats.month({ '2026-11-01': days['2026-11-01'] }, 2026, 10).pas === null, 'trop peu de jours : rien');
App.db.data.days = days; App.tabs.mois.annee = 2026; App.tabs.mois.mois = 10;
ok(/les moins actifs/.test(App.tabs.mois.render()), 'Mois : ligne des pas');

console.log(fails ? fails + ' échec(s)' : 'sante : tout est bon');
process.exitCode = fails ? 1 : 0;
